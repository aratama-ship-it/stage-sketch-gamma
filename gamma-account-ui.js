import {ACCOUNT_COPY, ACCOUNT_KDF_UNREADABLE, BILLING_HOLD_COPY, BILLING_NOTICE_COPY, accountLocale} from './stage-i18n.account.js';

// Capture exactly once; never place the fragment in DOM, storage, a query,
// diagnostic, an exception string or another navigation entry.
const view = document.body.dataset.accountView;
let link = null;
if (['invite','reset','claim'].includes(view)) {
  const fragment = location.hash.slice(1);
  history.replaceState(null,'',location.pathname + location.search);
  const match = /^([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(fragment);
  if (match) link = {selector:match[1],verifier:match[2]};
}
let locale = accountLocale(document.documentElement.lang), meta = null, csrf = null, busy = false, invitation = null;
let settingsSummary;
let insiderAccounts=[], insiderOperation=null, insiderRows=null;
let intakeRows=[], holdItems=[], intakeReview=null, intakeAttempt=null, intakeResult=null;
const intakePath='/account-admin/intake', intakeSelect=document.getElementById('intake-subscription');
const intakeForm=document.querySelector('form[data-action="intake"]');
function copy(key) {
  if(key==='intakeLegacyRefund')return (BILLING_HOLD_COPY[locale]??BILLING_HOLD_COPY.en).codes['legacy-grant-active'];
  return ACCOUNT_COPY[locale][key]??ACCOUNT_COPY.en[key]??BILLING_NOTICE_COPY[locale]?.[key]??BILLING_NOTICE_COPY.en[key];
}
const pageStatus = document.getElementById('page-status');
function message(node,key,error=false) {
  delete node.dataset.resultCode;
  node.hidden = false; node.textContent = copy(key); node.dataset.messageKey = key;
  node.classList.toggle('error',error); node.setAttribute('role',error?'alert':'status');
}
function translate() {
  document.documentElement.lang = locale;
  document.querySelectorAll('[data-copy]').forEach(node => {node.textContent = copy(node.dataset.copy);});
  document.querySelectorAll('[data-message-key]').forEach(node => {
    node.textContent = [copy(node.dataset.messageKey),node.dataset.resultCode].filter(Boolean).join(' · ');
  });
  document.querySelectorAll('[data-toggle]').forEach(node => node.setAttribute('aria-label',copy(node.getAttribute('aria-pressed')==='true'?'hidePassword':'showPassword')));
  document.getElementById('language').setAttribute('aria-label',copy('language'));
  const h = document.querySelector('h1'); document.title = h.textContent + ' · ' + copy('brand');
  document.querySelectorAll('nav a, #expired-resend').forEach(a => {const url = new URL(a.href);url.searchParams.set('lang',locale);a.href=url.pathname+url.search+url.hash;});
  if (meta) showDeadline();
  if (view==='claim' && claimTarget) showClaimTarget();
  if (view==='settings') showSettingsSummary();
  if(view==='admin') {showInsider();showInsiderAudit();showIntake();showBillingHolds();}
}
function showDeadline() {
  const node = document.getElementById('deadline');
  const {expiresAt} = meta;
  const date = new Date(Number.isFinite(expiresAt) ? expiresAt : NaN);
  node.hidden = Number.isNaN(date.getTime());
  if (node.hidden) {
    node.textContent = '';
    return;
  }
  const formatted = new Intl.DateTimeFormat(locale, {
    year:'numeric', month:'numeric', day:'numeric',
    hour:'numeric', minute:'2-digit', timeZoneName:'short',
  }).format(date);
  node.textContent = copy('deadline') + ': ' + formatted;
}
document.getElementById('language').addEventListener('change',event => {locale = accountLocale(event.target.value);translate();});
document.querySelectorAll('[data-toggle]').forEach(button => button.addEventListener('click',() => {
  const input = document.getElementById(button.dataset.toggle), show = input.type === 'password';
  input.type = show?'text':'password'; button.setAttribute('aria-pressed',String(show));
  button.setAttribute('aria-label',copy(show?'hidePassword':'showPassword'));
}));
function errorKey(code,status) {
  if (code === 'purchase-claim-unavailable') return 'claimUnavailable';
  if (code === 'billing-notice-input') return 'noticeInput';
  if (code?.startsWith('billing-notice-')) return 'noticeChanged';
  const intakeError={
    'billing-intake-customer':'intakeCustomerError','account-intake-target':'intakeTargetError',
    'billing-intake-target':'intakeTargetError','billing-intake-refund':'intakeRefundError','billing-intake-ended':'intakeEndedError',
    'legacy-grant-active':'intakeLegacyRefund',
    'billing-intake-auto':'intakeAutoInvited','billing-intake-review':'intakeReviewError','billing-intake-reopen-state':'intakeReviewError',
    'billing-intake-email':'intakeEmailError','billing-intake-unpaid':'intakeUnpaidError',
    'billing-intake-customer-changed':'intakeChangedError','billing-intake-input':'intakeIdError',
  }[code];
  if (intakeError) return intakeError;
  if (code === 'account-password-confirmation') return 'mismatch';
  if (code === 'account-password-policy') return 'passwordInvalid';
  if (code === 'account-password-context') return 'weakContext';
  if (code === 'account-password-weak-v1') return 'weak';
  if (code === 'account-id-unavailable') return 'userIdUnavailable';
  if (code === 'account-address') return 'emailInvalid';
  if (status === 429) return 'rate';
  if (status === 401 || status === 403) return 'auth';
  if (status === 409) return 'conflict';
  if (status >= 500) return 'unavailable';
  return ['invite','reset'].includes(view) ? 'invalidLink' : 'unavailable';
}
async function api(path,body,method='POST') {
  let response;
  try {
    response = await fetch(path,{method,credentials:'same-origin',cache:'no-store',referrerPolicy:'no-referrer',
      ...(path==='/account/purchase-claim'?{redirect:'manual'}:{}),
      headers:{...(method==='POST'?{'Content-Type':'application/json'}:{}),...(csrf?{'X-Gamma-CSRF':csrf}:{})},
      ...(method==='POST'?{body:JSON.stringify(body)}:{})});
  } catch {throw {key:'uncertain'};}
  if (path==='/account/purchase-claim' && (response.type==='opaqueredirect'||response.status===303)) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw {key:errorKey(data?.code,response.status),code:data?.code,status:response.status};
  return data;
}
async function context() {const data = await api('/account/context',null,'GET');csrf=data.csrf;return data;}
function showSettingsSummary(data=settingsSummary) {
  const billing=document.getElementById('account-billing');
  if(!billing)return;
  settingsSummary=data;
  const {maskedEmail,entitlement,canManageBilling}=data??{};
  const plan={lite:'Lite',studio:'Studio',company:'Company'}[entitlement?.plan];
  const state={active:'summaryActive',expired:'summaryExpired',ending:'summaryEnding',grace:'summaryGrace'}[entitlement?.status];
  const until=entitlement?.until?.replace('T',' ').replace(/(?:\.000)?Z$/,' UTC');
  const unknown=copy('summaryUnknown');
  for(const [key,value] of Object.entries({email:maskedEmail??(maskedEmail===null?copy('summaryUnregistered'):unknown),
    summaryPlan:plan??unknown,summaryState:state?copy(state):unknown,summaryUntil:until??unknown})) {
    document.getElementById('account-summary-'+key).textContent=value;
  }
  billing.hidden=canManageBilling!==true;
  if(!billing.hidden)billing.href='/billing?lang='+locale;
  else billing.removeAttribute('href');
}
function intakeText(id,value) {
  const node=document.getElementById(id);
  node.textContent=value;
  node.hidden=!value;
}
function noticeResolutionForm(item) {
  const form=document.createElement('form');
  form.method='POST';
  form.dataset.noticeEvent=item.id;
  const field=(name,key,control)=>{
    const label=document.createElement('label');
    label.className='field';
    const text=document.createElement('span');text.dataset.copy=key;
    control.name=name;control.required=true;
    label.append(text,control);
    form.append(label);
  };
  const decision=document.createElement('select');
  for(const code of ['',...item.decisions]) {
    const option=document.createElement('option');option.value=code;option.dataset.copy=code?'notice-'+code:'noticeChoose';
    decision.append(option);
  }
  field('decision','noticeDecision',decision);
  const note=document.createElement('input');note.type='text';note.maxLength=160;note.autocomplete='off';
  field('note','noticeNote',note);
  const button=document.createElement('button');button.type='submit';button.className='primary';button.dataset.copy='noticeResolve';
  const status=document.createElement('p');status.className='form-status';status.hidden=true;
  form.append(button,status);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy)return;
    busy=true;button.disabled=true;decision.disabled=true;note.disabled=true;
    showIntake();showInsider();message(status,'processing');
    try {
      const result=await api('/account-admin/billing-notice-resolve',{eventId:item.id,decision:decision.value,note:note.value});
      if(result.state!=='resolved')throw {key:'unavailable'};
      holdItems=holdItems.filter(hold=>hold.kind!=='event'||hold.id!==item.id);
      showBillingHolds();
      const feedback=document.getElementById('billing-hold-status');
      message(feedback,'noticeResolved');feedback.focus();
    } catch(error) {
      intakeFailure(status,error.key==='uncertain'?{...error,key:'noticeUncertain'}:error);
    } finally {
      busy=false;button.disabled=false;decision.disabled=false;note.disabled=false;showIntake();showInsider();
    }
  });
  return form;
}
function showBillingHolds() {
  const list=document.getElementById('billing-holds');
  if(!list)return;
  const t=BILLING_HOLD_COPY[locale]??BILLING_HOLD_COPY.en;
  const forms=new Map([...list.querySelectorAll('form[data-notice-event]')].map(form=>[form.dataset.noticeEvent,form]));
  document.getElementById('intake-heading').textContent=t.title;
  list.replaceChildren(...holdItems.map(item=>{
    const row=document.createElement('li');
    const reason=item.code===null?null:Object.hasOwn(t.codes,item.code)
      ? `${t.codes[item.code]} (${item.code})` : t.other.replace('{code}',()=>item.code);
    const state=({pending:t.pending,quarantined:t.quarantined,'needs-refund':t.needsRefund,
      'auto-invited':copy('intakeAutoInvited'),bindFailed:t.bindFailed})[item.state];
    const dispute=item.type?.startsWith('charge.dispute.');
    const help=dispute?'G / I':item.resolutionKind==='refund'?'I':
      item.code==='billing-refund-unmatched'?'C / E':
      item.state==='needs-refund'?(item.code==='legacy-grant-active'?'H':'F'):null;
    row.textContent=[
      item.id,state,reason,
      dispute?t.dispute:null,item.state==='quarantined'?item.type:null,item.firstSeenAt,
      item.autoIntake==='needs-admin'?t.autoFailed.replace('{code}',()=>item.autoIntakeCode??t.noCode):null,
      help?t.refundGuide.replace('{section}',help):item.state==='bindFailed'?t.reopenGuide:null,
    ].filter(Boolean).join(' · ');
    if(item.intakeScope) {
      const {subscriptionId,invoiceId,chargeId}=item.intakeScope;
      const scope=document.createElement('p');
      scope.textContent=subscriptionId?copy('noticeScopeSubscription').replace('{id}',()=>subscriptionId):
        invoiceId?copy('noticeScopeInvoice').replace('{id}',()=>invoiceId):
          chargeId?copy('noticeScopeCharge').replace('{id}',()=>chargeId):copy('noticeScopeNone');
      row.append(scope);
    }
    if(item.resolutionKind) {
      const form=forms.get(item.id)??noticeResolutionForm(item);
      form.querySelectorAll('[data-copy]').forEach(node=>{node.textContent=copy(node.dataset.copy);});
      row.append(form);
    }
    return row;
  }));
  list.hidden=holdItems.length===0;
}
function showIntake() {
  if(!intakeSelect)return;
  const subscriptionId=intakeSelect.value, row=intakeRows.find(r=>r.subscriptionId===subscriptionId);
  const preview=intakeReview?.subscriptionId===subscriptionId?intakeReview:null;
  const retry=intakeAttempt?.subscriptionId===subscriptionId&&!intakeResult;
  const legacyRefund=row?.reason==='legacy-grant-active';
  const label=(key,value)=>copy(key)+' · '+value;
  intakeSelect.disabled=busy||!intakeRows.length;
  document.getElementById('intake-preview').disabled=busy||legacyRefund||row?.state!=='needs-refund';
  const reopen=document.getElementById('intake-reopen');
  reopen.hidden=!row?.reopenable;
  reopen.disabled=busy||reopen.hidden;
  const end=document.getElementById('intake-end');
  end.hidden=!row?.endable;
  end.disabled=busy||end.hidden;
  document.getElementById('intake-reload').disabled=busy;
  intakeForm.hidden=legacyRefund||!(preview||retry)||Boolean(intakeResult);
  intakeForm.querySelector('button').disabled=busy||intakeForm.hidden;
  intakeText('intake-row',row?[
    copy(row.autoIntake==='ended'?'intakeEndState':
      ({intake:'intakeAccepted','auto-invited':'intakeAutoInvited',refunded:'intakeRefunded'})[row.state]||'intakeWaiting'),row.edition,
    // stream S
    legacyRefund&&row.state==='needs-refund'?copy('intakeLegacyRefund'):
      row.autoIntake==='claim-pending'?copy('intakeClaimPending'):
      row.autoIntakeCode==='contact-ambiguous'?copy('intakeContactAmbiguous'):'',
    label('intakeFirstSeen',row.firstSeenAt),label('intakeInvoices',row.invoiceCount),
  ].filter(Boolean).join(' · '):'');
  intakeText('intake-detail',preview?[
    label('intakeEdition',preview.edition),label('intakeUntil',preview.until),
    (BILLING_HOLD_COPY[locale]??BILLING_HOLD_COPY.en).checkStripe,
    preview.beta?copy('intakeBetaOwner'):'',
  ].filter(Boolean).join(' · '):'');
  intakeText('intake-result',intakeResult?
    [copy(intakeResult.invite==='issued'?'intakeDone':'intakeReopenBound'),intakeResult.canonicalUser,label('intakeUntil',intakeResult.until)].join(' · '):'');
}
async function loadIntake() {
  if(!intakeSelect)return;
  const value=intakeSelect.value;
  const {rows,holds}=await api(intakePath,null,'GET');
  intakeRows=rows;
  holdItems=holds?.items??[];
  showBillingHolds();
  const blank=document.createElement('option');blank.value='';
  blank.dataset.copy=intakeRows.length?'intakeChoose':'intakeEmpty';
  blank.textContent=copy(blank.dataset.copy);
  intakeSelect.replaceChildren(blank,...intakeRows.map(row=>{
    const option=document.createElement('option');option.value=row.subscriptionId;option.textContent=row.subscriptionId;return option;
  }));
  intakeSelect.value=intakeRows.some(row=>row.subscriptionId===value)?value:'';
  if(intakeSelect.value!==value)intakeReview=null;
  showIntake();
}
function intakeFailure(status,error) {
  message(status,error.key||'unavailable',true);
  if(error.status===401||error.status===403) {
    intakeReview=null;
    showIntake();
    document.getElementById('admin-actions').hidden=true;
    message(pageStatus,'auth',true);
  }
}
intakeSelect?.addEventListener('change',()=>{
  intakeReview=null;intakeResult=null;
  clearErrors(intakeForm);
  const status=document.getElementById('intake-preview-status');status.hidden=true;delete status.dataset.messageKey;
  document.getElementById('intake-target').value=intakeAttempt?.subscriptionId===intakeSelect.value?intakeAttempt.target:'';
  showIntake();
});
for(const [id,action] of [['intake-reload',loadIntake],['intake-preview',async()=>{
  const subscriptionId=intakeSelect.value;
  const preview=await api(intakePath,{subscriptionId,dryRun:true});
  intakeReview={...preview,subscriptionId};intakeResult=null;
}]])document.getElementById(id)?.addEventListener('click',async()=>{
  if(busy)return;
  const status=document.getElementById('intake-preview-status');
  intakeReview=null;busy=true;showIntake();showInsider();message(status,'processing');
  try {await action();status.hidden=true;delete status.dataset.messageKey;}
  catch(error){intakeFailure(status,error);}
  finally {
    busy=false;showIntake();showInsider();
    if(id==='intake-preview'&&intakeReview)document.getElementById('intake-target').focus();
  }
});
for(const [action,flag] of [['reopen','reopenable'],['end','endable']])document.getElementById('intake-'+action)?.addEventListener('click',async()=>{
  const subscriptionId=intakeSelect.value;
  const reopen=action==='reopen';
  if(busy||!intakeRows.some(r=>r.subscriptionId===subscriptionId&&r[flag])||
      (reopen&&!window.confirm(copy('intakeReopenConfirm')+'\n'+subscriptionId)))return;
  const status=document.getElementById('intake-preview-status');
  intakeReview=null;intakeResult=null;busy=true;showIntake();showInsider();message(status,'processing');
  try {
    const result=await api(intakePath+'-'+action,{subscriptionId,...(reopen?{idempotencyKey:crypto.randomUUID()}:{})});
    const key={ended:'intakeEndDone',bound:'intakeReopenBound',retrying:'intakeReopenRetrying',reinvited:'intakeReopenReinvited'}[result.state];
    if(!key)throw {key:'unavailable'};
    intakeRows=intakeRows.map(row=>row.subscriptionId===subscriptionId?{...row,
      state:({ended:'needs-refund',bound:'intake'})[result.state]??'auto-invited',
      autoIntake:result.state==='ended'?'ended':null,endable:false,reopenable:result.state==='ended'?row.reopenable:result.state==='retrying'}:row);
    await loadIntake().catch(()=>{}); // Keep the confirmed action result if the refresh fails.
    message(status,key);
    status.dataset.resultCode=result.state;
  } catch(error) {
    intakeFailure(status,error);
    if(error.code)status.dataset.resultCode=error.code;
  } finally {
    if(status.dataset.resultCode)status.textContent+=' · '+status.dataset.resultCode;
    busy=false;showIntake();showInsider();
  }
});
function showInsider() {
  const select=document.getElementById('insider-target');if(!select)return;
  const selected=insiderAccounts.find(a=>a.canonicalUser===select.value), node=document.getElementById('insider-detail');
  node.hidden=!selected;
  if(selected) node.textContent=selected.canonicalUser+' · '+
    (selected.until ? copy(selected.stopped?'insiderStopped':'insiderUntil')+': '+selected.until : copy('insiderNone'))+
    (selected.effective?' · '+copy('insiderEffective')+': '+selected.effective.plan+' / '+copy(selected.effective.grantSource==='insider'?'insiderTitle':'insiderPaid')+' / '+selected.effective.until:'');
  select.disabled=busy||!insiderAccounts.length;
  document.querySelectorAll('[data-insider-action]').forEach(button=>{
    const action=button.dataset.insiderAction;
    button.disabled=busy||!selected||(action==='issue' ? !!selected.until&&!selected.stopped&&Date.parse(selected.until)>Date.now() : !selected.until||selected.stopped);
  });
}
async function loadInsiders() {
  const select=document.getElementById('insider-target'), value=select.value;
  const result=await api('/account-admin/insider/accounts',null,'GET');
  insiderAccounts=result.accounts;
  select.replaceChildren();
  const blank=document.createElement('option');blank.value='';blank.dataset.copy=insiderAccounts.length?'insiderChoose':'insiderEmpty';blank.textContent=copy(blank.dataset.copy);select.append(blank);
  for(const row of insiderAccounts) {const option=document.createElement('option');option.value=row.canonicalUser;option.textContent=row.canonicalUser;select.append(option);}
  select.value=insiderAccounts.some(row=>row.canonicalUser===value)?value:'';
  showInsider();
}
function showInsiderAudit() {
  if(!insiderRows)return;
  const node=document.getElementById('insider-audit-result');node.hidden=false;
  node.textContent=insiderRows.map(row=>[row.at,row.actor,row.target,copy('insider'+row.action),row.previousUntil||'—',row.until].join(' · ')).join('\n')||copy('insiderNoAudit');
}
document.getElementById('insider-target')?.addEventListener('change',()=>{insiderOperation=null;showInsider();});
document.getElementById('insider-refresh')?.addEventListener('click',async()=>{
  if(busy)return;busy=true;showInsider();
  try {await loadInsiders();insiderOperation=null;}catch(error){message(pageStatus,error.key||'unavailable',true);}
  finally{busy=false;showInsider();}
});
document.getElementById('insider-audit')?.addEventListener('click',async()=>{
  try{insiderRows=(await api('/account-admin/insider/audit',null,'GET')).rows;showInsiderAudit();}
  catch(error){message(pageStatus,error.key||'unavailable',true);}
});
function fieldError(input,key) {
  input.setAttribute('aria-invalid','true'); const node = document.getElementById(input.id+'-error');
  if (node) message(node,key,true);
}
function clearErrors(form) {
  const status = form.querySelector('.form-status');status.hidden=true;delete status.dataset.messageKey;
  form.querySelectorAll('[aria-invalid]').forEach(n=>n.removeAttribute('aria-invalid'));
  form.querySelectorAll('.field-error').forEach(n=>{n.hidden=true;delete n.dataset.messageKey;});
}
function validate(form) {
  let first = null;
  const entries = [...form.querySelectorAll('input:not(:disabled)')];
  for (const input of entries) {
    let key;
    if (!input.value) key='required';
    else if (input.name === 'userId' && !/^[a-z][a-z0-9_]{2,63}$/.test(input.value)) key='userIdUnavailable';
    else if (input.type === 'email' && !['invite-resend','id-reminder'].includes(form.dataset.action) && (!/^[\x21-\x7e]+@[^@]+$/.test(input.value.replace(/^ +| +$/g,'')) || input.value.includes('\n'))) key='emailInvalid';
    else if (input.name === 'password' || input.name === 'change-password') {
      const n = [...input.value].length;
      if (n<15 || n>128 || new TextEncoder().encode(input.value).length>512 || /[\p{Cc}\p{Cs}]/u.test(input.value)) key='passwordInvalid';
    } else if (input.type === 'number' && (!Number.isSafeInteger(Number(input.value)) || Number(input.value)<1)) key='required';
    if (key) {fieldError(input,key);first ||= input;}
  }
  const password = entries.find(n=>['password','change-password'].includes(n.name)), confirmation = entries.find(n=>['confirmation','change-confirmation'].includes(n.name));
  if (password && confirmation && password.value !== confirmation.value) {fieldError(confirmation,'mismatch');first ||= confirmation;}
  first?.focus(); return !first;
}
function invalidate(key='invalidLink') {
  link=null; meta=null; document.getElementById('link-actions')?.setAttribute('hidden','');
  document.getElementById('retry-link')?.setAttribute('hidden','');
  const resend = document.getElementById('expired-resend');
  if (resend && key === 'invalidLink') resend.hidden = false;
  message(pageStatus,key,true);
}
async function inspect() {
  if (!link) return invalidate();
  const retry = document.getElementById('retry-link');retry.hidden=true;retry.disabled=true;
  message(pageStatus,'checking');
  try {
    meta = await api('/account/inspect',{...link,flow:view}); showDeadline();
    document.getElementById('link-actions').hidden=false;
    const chooseId = document.getElementById('choose-user-id');
    if (chooseId) {
      chooseId.hidden = meta.needsUserId !== true;
      chooseId.querySelector('input').disabled = chooseId.hidden;
    }
    const confirm = meta.purpose === 'verify-email';
    document.querySelector('[data-action="redeem"]').hidden=confirm;
    document.querySelector('[data-action="email-confirm"]').hidden=!confirm;
    if (confirm) {document.querySelector('h1').dataset.copy='emailConfirm';translate();}
    pageStatus.hidden=true;
  } catch (error) {
    if (error.key==='invalidLink') invalidate(); else {message(pageStatus,error.key||'unavailable',true);retry.hidden=false;}
  } finally {retry.disabled=false;}
}
document.getElementById('retry-link')?.addEventListener('click',()=>void inspect());
let claimTarget = null;
function showClaimTarget() {
  const node=document.getElementById('claim-target');
  const {canonicalUser,edition,buyerEmailMatches}=claimTarget;
  const editionName={lite:'Lite',studio:'Studio',company:'Company'};
  node.textContent=[
    copy('claimTarget').replace('{id}',()=>canonicalUser),
    Object.hasOwn(editionName,edition)?copy('claimEdition').replace('{edition}',editionName[edition]):'',
    typeof buyerEmailMatches==='boolean'?copy(buyerEmailMatches?'claimEmailMatches':'claimEmailDiffers'):'',
  ].filter(Boolean).join(' ');
  node.hidden=false;
}
async function inspectClaim() {
  if (!link) return message(pageStatus,'claimUnavailable',true);
  message(pageStatus,'checking');
  try {
    claimTarget=await api('/account/purchase-claim/inspect',link);
    showClaimTarget();
    document.getElementById('link-actions').hidden=false;
    pageStatus.hidden=true;
  } catch (error) {message(pageStatus,error.key||'claimUnavailable',true);}
}
document.querySelectorAll('form').forEach(form => form.addEventListener('submit',async event => {
  event.preventDefault(); if (busy) return; clearErrors(form); if (!validate(form)) return;
  const action = form.dataset.action, data = Object.fromEntries(new FormData(form));
  let path, body, success;
  if (action === 'redeem' || action === 'email-confirm') {
    if (!link || !meta) return invalidate();
    if (Date.now()>=meta.expiresAt) return invalidate();
    path = action==='email-confirm'?'/account/email-confirm':view==='reset'?'/account/reset':'/account/setup';
    body = {...link,generation:meta.generation,...(action==='redeem'?{password:data.password,confirmation:data.confirmation}:{})};
    if (meta.needsUserId && action === 'redeem') body.userId = data.userId;
    success = action==='email-confirm'?'emailChanged':view==='reset'?'changed':'setupDone';
  } else if (action === 'purchase-claim') {
    if (!link || !claimTarget) return message(pageStatus,'claimUnavailable',true);
    path='/account/purchase-claim';body=link;
  } else if (action === 'reset-request') {path='/account/reset-request';body=data;success='accepted';}
  else if (['invite-resend','id-reminder'].includes(action)) {path='/account/'+action;body={email:data[action+'-email']};success='recoveryAccepted';}
  else if (action === 'change-password') {path='/account/change-password';body={currentPassword:data.currentPassword,password:data['change-password'],confirmation:data['change-confirmation']};success='passwordChanged';}
  else if (action === 'email-change-request') {path='/account/email-change-request';body={currentPassword:data['email-currentPassword'],address:data.address};success='emailPending';}
  else if (action === 'reauth') {path='/account-admin/reauth';body={currentPassword:data['admin-password']};success='reauthed';}
  else if(action==='intake') {
    const subscriptionId=intakeSelect.value, target=data['intake-target'];
    const sameAttempt=intakeAttempt?.subscriptionId===subscriptionId&&intakeAttempt.target===target;
    if(!sameAttempt&&!intakeReview?.beta&&!/^[a-z][a-z0-9_]{2,63}$/.test(target)) {
      const input=document.getElementById('intake-target');fieldError(input,'intakeIdError');input.focus();return;
    }
    if(!sameAttempt&&intakeReview?.subscriptionId!==subscriptionId)return;
    if(!sameAttempt)intakeAttempt={subscriptionId,target,idempotencyKey:crypto.randomUUID()};
    path=intakePath;body=intakeAttempt;
  }
  else if (action === 'invites') {
    path='/account-admin/invites'; body={target:data.target,purpose:data.purpose,expectedRevision:Number(data.expectedRevision)};
    const fingerprint=JSON.stringify(body);
    if (invitation?.fingerprint!==fingerprint) invitation={fingerprint,key:crypto.randomUUID()};
    body.idempotencyKey=invitation.key;success='queued';
  } else if (action === 'cancel') {path='/account-admin/invites/cancel';body={target:data['cancel-target'],purpose:data.purpose,expectedGeneration:Number(data.expectedGeneration)};success='done';}
  else if (action === 'session-revoke') {path='/account-admin/session-revoke';body={target:data['revoke-target'],expectedCredentialVersion:Number(data.expectedCredentialVersion)};success='done';}
  else if(action==='insider') {
    const selected=insiderAccounts.find(a=>a.canonicalUser===data.target), operation=event.submitter?.dataset.insiderAction;
    if(!selected||!['issue','extend','stop'].includes(operation)) {fieldError(document.getElementById('insider-target'),'required');return;}
    path='/account-admin/insider';body={target:selected.canonicalUser,action:operation,expectedGrantRevision:selected.revision};
    const fingerprint=JSON.stringify(body);
    if(insiderOperation?.fingerprint!==fingerprint)insiderOperation={fingerprint,key:crypto.randomUUID()};
    body.idempotencyKey=insiderOperation.key;success='insiderDone';
  }
  else return;
  const status=form.querySelector('.form-status'); busy=true;form.setAttribute('aria-busy','true');
  if(view==='admin'){showInsider();showIntake();}
  document.querySelectorAll('button[type="submit"]').forEach(n=>n.disabled=true);message(status,'processing');
  try {
    if(view==='settings'&&!csrf) {
      const response=await fetch('/account-settings',{method:'HEAD',cache:'no-store'});
      csrf=response.headers.get('X-Gamma-CSRF');
      if(!csrf)throw {key:response.ok?'needSetup':errorKey(null,response.status)};
    }
    const result=await api(path,body);
    if (action==='purchase-claim') {
      link=null;
      location.replace('/sign-in');
      return;
    }
    message(status,action==='intake'?(result.invite==='issued'?'intakeDone':'intakeReopenBound'):success);
    if(action==='insider') {
      insiderAccounts=insiderAccounts.map(row=>row.canonicalUser===result.canonicalUser?result:row);
      insiderOperation=null;insiderRows=null;document.getElementById('insider-audit-result').hidden=true;
    }
    if (action==='invites') invitation=null;
    if (action==='intake') {
      intakeRows=intakeRows.map(row=>row.subscriptionId===body.subscriptionId?{...row,state:'intake'}:row);
      intakeReview=null;intakeAttempt=null;intakeResult=result;
      await loadIntake().catch(()=>{});
      showIntake();document.getElementById('intake-result').focus();
    }
    if (action==='reauth') {
      document.getElementById('admin-actions').hidden=false;
      await Promise.all([
        loadInsiders().catch(error=>message(document.querySelector('form[data-action="insider"] .form-status'),error.key||'unavailable',true)),
        loadIntake().catch(error=>intakeFailure(document.getElementById('intake-preview-status'),error)),
      ]);
    }
    if (action==='change-password') csrf=null;
    form.querySelectorAll('input').forEach(n=>{if(n.type==='password'||n.autocomplete.includes('password')) n.value='';});
    if (['redeem','email-confirm'].includes(action)) {
      link=null;meta=null;message(pageStatus,success);document.getElementById('link-actions').hidden=true;
      document.querySelector('nav a').focus();
    }
  } catch (error) {
    const key=action==='insider'&&error.key==='uncertain'?'insiderUncertain':error.key||'unavailable';
    const field = key==='userIdUnavailable' ? document.getElementById('userId') : key==='mismatch' ? form.querySelector('[name$="confirmation"]') : ['passwordInvalid','weak','weakContext'].includes(key) ? form.querySelector('[name="password"],[name="change-password"]') : key==='emailInvalid' ? form.querySelector('input[type="email"]') : null;
    if (field) {status.hidden=true;delete status.dataset.messageKey;fieldError(field,key);field.focus();}
    else message(status,key,true);
    if (key==='invalidLink') invalidate();
    if(action==='intake'&&error.key==='intakeChangedError')intakeReview=null;
    if(action==='intake'&&error.key==='intakeLegacyRefund') {
      intakeReview=null;intakeAttempt=null;
      await loadIntake().catch(()=>{});
    }
    if (error.status===401||error.status===403) {
      intakeReview=null;
      document.getElementById('admin-actions')?.setAttribute('hidden','');
      if(action==='intake')message(pageStatus,'auth',true);
    }
  } finally {busy=false;form.removeAttribute('aria-busy');document.querySelectorAll('button[type="submit"]').forEach(n=>n.disabled=false);if(view==='admin'){showInsider();showIntake();}}
}));
document.getElementById('operations')?.addEventListener('click',async () => {
  try {
    const {operations,kdfCounts}=await api('/account-admin/operations?limit=50',null,'GET');
    const node=document.getElementById('operation-result');
    const unreadable=ACCOUNT_KDF_UNREADABLE[locale] ?? ACCOUNT_KDF_UNREADABLE.en;
    const counts=kdfCounts ? `PBKDF2 ${kdfCounts.pbkdf2} · Argon2id ${kdfCounts.argon2id} · ${unreadable} ${kdfCounts.unreadable}\n` : '';
    node.textContent=counts+JSON.stringify({operations},null,2);
    node.hidden=false;
  }
  catch(error) {message(pageStatus,error.key||'unavailable',true);}
});
window.addEventListener('pagehide',() => {
  link=null;meta=null;csrf=null;
  if(view==='settings')showSettingsSummary(null);
  if (view==='claim') {
    claimTarget=null;
    const target=document.getElementById('claim-target');
    target.textContent='';target.hidden=true;
    document.getElementById('link-actions').hidden=true;
  }
  insiderAccounts=[];insiderOperation=null;insiderRows=null;
  intakeRows=[];holdItems=[];intakeReview=null;intakeAttempt=null;intakeResult=null;
  intakeSelect?.replaceChildren();showIntake();showBillingHolds();
  document.getElementById('insider-target')?.replaceChildren();
  for(const id of ['insider-detail','insider-audit-result']) {const node=document.getElementById(id);if(node){node.textContent='';node.hidden=true;}}
  document.getElementById('admin-actions')?.setAttribute('hidden','');
  document.querySelectorAll('input').forEach(n=>{n.value='';});
});
window.addEventListener('pageshow',event=>{
  if(event.persisted&&view==='settings')context().then(showSettingsSummary).catch(()=>{});
  if(event.persisted && ['invite','reset'].includes(view)) invalidate();
  if(event.persisted && view==='claim') message(pageStatus,'claimUnavailable',true);
});
translate();
if (['invite','reset'].includes(view)) void inspect();
if (view==='claim') void inspectClaim();
if (['settings','admin'].includes(view)) {
  document.querySelectorAll('button[type="submit"]').forEach(n=>n.disabled=true);
  void context().then(data=>{
    if(view==='settings')showSettingsSummary(data);
    if(view==='settings' && !data.managed) return message(pageStatus,'needSetup');
    document.querySelectorAll('button[type="submit"]').forEach(n=>n.disabled=false);
    if(view==='admin'){showInsider();showIntake();}
  })
    .catch(error=>{
      if(view==='settings')document.querySelectorAll('button[type="submit"]').forEach(n=>n.disabled=false);
      message(pageStatus,error.key||'unavailable',true);
    });
}
