(function(root){
  'use strict';
  if(!root.document||!root.GAMMA_LICENSE_MODEL)return;
  // Recovery loads edition policy only to isolate a Pages preview before any
  // storage access. It is not an editor and must not register a license device.
  if(/\/storage-recovery\.html$/.test(root.location?.pathname||''))return;
  const config=root.GAMMA_LICENSE_CONFIG||{required:false,keys:{},issuer:''};
  const configurationReady=config.required===true&&Boolean(config.issuer)&&Object.keys(config.keys||{}).length>0;
  // Mac only: the bundled licence setting could not be read. Licence required,
  // not verified, never editable, decided in memory before any device setup:
  // no device or licence storage, no Web Locks/IndexedDB, no bridge, no network.
  // Any other or missing state keeps the existing path.
  const unreadable=config.state==='unreadable';
  const nativeLogoutGen=typeof config.loggedOut==='boolean'&&Number.isSafeInteger(config.logoutGen)?config.logoutGen:null;
  const injectedLogout=nativeLogoutGen>0&&config.loggedOut;
  const inertState=Object.freeze({state:'unverified',error:'config-unreadable',plan:null,user:'',until:null,nextRenewalAt:null,paymentIssue:null,paymentEnded:null,device:''});
  const inertAccess=()=>Object.freeze({read:()=>inertState,device:'',accept:async()=>false,deny:()=>false,restore:async()=>inertState,
    storageChanged(){},checkpoint(){},decision:()=>({allowed:false,reason:'config-unreadable'}),remaining:()=>null,needsCheck:()=>false,networkFailure(){}});
  const store={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)};
  let access=null;
  const notifyChange=()=>root.dispatchEvent(new Event('gamma-license-change'));
  const makeAccess=device=>root.GAMMA_LICENSE_MODEL.createAccess({storage:store,config:device?{...config,device}:config,
    locks:root.navigator?.locks,changed:notifyChange});
  // Serialize first-tab registration without hardware fingerprints. Native uses
  // its Keychain UUID. Web Locks is preferred; the dedicated IDB transaction is
  // the fallback for supported engines without that API.
  const deviceReady=unreadable?Promise.resolve(access=inertAccess()):(async()=>{
    if(config.device){access=makeAccess(config.device);return;}
    if(root.navigator?.locks?.request){await root.navigator.locks.request('gamma-license-device-v1',()=>{access=makeAccess();});return;}
    if(root.indexedDB){
      const device=await new Promise((resolve,reject)=>{
        const open=root.indexedDB.open('gamma-license-v1',1);
        open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains('identity'))open.result.createObjectStore('identity');};
        open.onerror=()=>reject(Error('storage'));open.onblocked=()=>reject(Error('storage'));
        open.onsuccess=()=>{
          const db=open.result,txn=db.transaction('identity','readwrite'),object=txn.objectStore('identity');let value;
          txn.oncomplete=()=>{db.close();resolve(value);};txn.onerror=txn.onabort=()=>{db.close();reject(Error('storage'));};
          const read=object.get('device');read.onsuccess=()=>{value=read.result;if(!root.GAMMA_LICENSE_MODEL.DEVICE.test(value||'')){value=crypto.randomUUID();object.put(value,'device');}};
        };
      });access=makeAccess(device);return;
    }
    access=makeAccess();if(config.required)access.deny('license-unavailable');
  })().catch(()=>{access=makeAccess();if(config.required)access.deny('storage');});
  const read=()=>access?.read()||{state:config.required?'unverified':'legacy',plan:null};

  const tx=s=>root.SHOSAI_STAGE_I18N_MODEL?.text(document.documentElement.lang||'ja',s)||s;
  const dateAtMinute=value=>new Date(value).toLocaleString(document.documentElement.lang||'ja',{
    year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit',
  });
  const renewalRejected=Symbol('renewal-required-confirmed');
  const messages={
    'device-limit':'端末の登録上限に達しました。不要な端末を解除して、もう一度確認してください。',
    'device-release-limit':'端末の登録解除は30日間に3回までです。しばらくたってからもう一度お試しください。',
    'license-rate-limit':'確認の回数が多すぎます。少し待ってからもう一度お試しください。',
    'license-unavailable':'ライセンスの設定が未完了です。管理者に連絡してください。閲覧と書き出しは使えます。',
    'license-not-introduced':'この環境にはライセンスが導入されていません。',
    'legacy':'この環境にはライセンスが導入されていません。',
    'licensed':'次回の月額更新日まで、オフラインでも編集できます。',
    'authentication':'もう一度ログインして契約を確認してください。',
    'admin':'この設定は管理者だけが変更できます。',
    'revoked':'この端末の登録を解除しました。閲覧と書き出しは使えます。',
    // Provisional wording pending the owner's review.
    'invalid-license':'契約を確認できませんでした。ページを再読み込みしても変わらない場合は、support@stagesketch.app までご連絡ください。閲覧・書き出しと入力済みの内容は保持しています。',
    // stream S: provisional copy pending the owner's wording review.
    [renewalRejected]:'この契約は停止しています（返金・解約・期限切れのいずれか）。閲覧と書き出しは使えます。編集を再開するには、お申し込みページから申し込み直してください。心当たりがない場合は support@stagesketch.app へ。',
    'default':'更新確認が必要です。オンラインで契約を確認してください。閲覧・書き出しと入力済みの内容は保持しています。',
  };
  const translated=new Map();
  function text(el,source){translated.set(el,source);el.textContent=tx(source);return el;}
  new MutationObserver(()=>{for(const [el,source] of translated)el.textContent=tx(source);render();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  let pending=null,initialization=null,ui=null,lastError='';
  let sessionUser, settingsUser='', signedOut=false, logoutFailed=false, setupIncomplete=false, loginError='';
  let accountSettingsCheck=null;
  // The logout mark id read when a form sign-in succeeded (see loggedOutElsewhere).
  let loginMark;
  const signedInAccount=(fallback=settingsUser)=>sessionUser ?? (read().user || fallback);
  const loginErrors={
    'invalid-credentials':'アカウント名かパスワードが違います。現在のパスワードを確認してください。',
    'saved-password-rejected':'保存したパスワードでログインできませんでした。保存を消しました。',
    'saved-password-rejected-removal-failed':'保存したパスワードでログインできず、保存も消せませんでした。現在のパスワードを入力してください。',
    'rate-limit':'試す回数の上限に達しました。1分待ってからお試しください。',
    'network':'サーバーにつながりませんでした。少し待って、もう一度お試しください。',
    'authentication':messages.authentication,
    'default':messages.default,
  };
  const passwordStorageMessages={
    read:'保存したパスワードを読み出せませんでした。パスワードを入力してログインしてください。',
    save:'ログインしましたが、この Mac にパスワードを保存できませんでした。次回はパスワードを入力してください。',
    remove:'保存したパスワードを消せませんでした。設定の「保存したパスワードを消す」から、もう一度お試しください。',
  };
  async function request(action,body={}){
    if(unreadable)throw Error('license-unavailable');
    const native=root.stageSketchBridge?.licenseRequest;
    if(typeof native==='function'){
      const result=await native({action,...body});
      if(result?.error&&action!=='cached') {
        const error=Error(result.error);
        // Only the native explicit mark is a confirmed expiry; a 503 body never is.
        error.confirmedExpiry=action==='activate'&&result.error==='renewal-required'&&result.confirmedExpiry===true;
        error.account=result.account;
        throw error;
      }
      return result;
    }
    // Browser licensing is same-origin. Pages never sends credentials elsewhere.
    if(action==='login'){
      let res;
      try {
        res=await fetch('/sign-in',{method:'POST',mode:'same-origin',credentials:'same-origin',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({user:body.user,pass:body.pass,next:'/whoami'})});
      }catch(_){throw Error('network');}
      if(res.status===401||res.status===403)throw Error('invalid-credentials');
      if(res.status===429)throw Error('rate-limit');
      if(!res.ok)throw Error('default');
      const identity=await res.json().catch(()=>null);
      return {ok:true,user:identity?.user};
    }
    if(action==='logout'){
      const res=await fetch('/sign-out',{method:'POST',mode:'same-origin',credentials:'same-origin'});
      if(!res.ok)throw Error('default');
      return {ok:true};
    }
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    try{
      const res=await fetch('/license/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(body),signal:controller.signal});
      const value=await res.json();
      if(!res.ok||value.error) {
        const error=Error(value.error||'license-unavailable');
        error.confirmedExpiry=action==='activate'&&res.status===403&&value.error==='renewal-required';error.account=value.account;error.mode=value.mode;throw error;
      }
      return value;
    }finally{clearTimeout(timer);}
  }
  async function renew({explicit=false,background=false,afterLogin=false}={}){
    if(unreadable){render();return false;}
    await deviceReady;
    if(config.required!==true){
      lastError=access.read().state==='legacy'?'license-not-introduced':'license-unavailable';
      if(access.read().state!=='legacy')access.deny('license-unavailable');
      render();return false;
    }
    if(pending){
      if(!afterLogin)return pending;
      // The earlier request may have used the old session. Let its result
      // settle before checking the account that just signed in.
      await pending;
      if(pending)return pending;
    }
    if(!explicit&&!access.needsCheck())return true;
    pending=(async()=>{
      // The logout mark id as this check starts: a logout during it voids the result,
      // a success and a failure alike.
      const start=access.requestState();
      const logoutMark=start.id;
      try{
        const nonce=crypto.randomUUID();
        // Browser only: declare the renewal grace. The Mac bridge keeps its own rule (no grace).
        const result=await request('activate',{device:access.device,nonce,label:root.STAGE_RUNTIME?.isMac?.()?'Mac':'Web',
          ...(typeof root.stageSketchBridge?.licenseRequest==='function'?{}:{renewalGrace:true})});
        if(!result?.token)throw Error(result?.error||'license-unavailable');
        lastError='';
        const ok=await access.accept(result,{nonce,logoutMark,start,signIn:afterLogin});lastError=ok?'':access.read().error;
        if(ok)setupIncomplete=false;
        return ok;
      }catch(error){
        // A logout since this check started: its failure is not recorded either.
        const now=access.logoutMark();
        if(now.failed||now.id!==logoutMark)return false;
        // Persist the denial only on the cached grant of the same account.
        const own=error.confirmedExpiry&&(!read().user||error.account===read().user);
        if(background&&!own)return false;
        if(own&&!await access.denyIfCurrent('renewal-required',start))return false;
        if(error.mode==='unavailable'||error.mode==='legacy')setupIncomplete=true;
        lastError=own?renewalRejected:messages[error.message]?error.message:'default';
        // The denial notified listeners before the stopped state was set. Notify
        // again so the page notice shows the stopped state, not the check prompt.
        if(own)notifyChange();
        if(!own)await access.networkFailure(start);return false;}
      finally{pending=null;render();}
    })();return pending;
  }
  async function initialize(){
    if(unreadable)return read();
    if(initialization)return initialization;
    initialization=(async()=>{
      await deviceReady;
      // Mac: Swift is the source of truth. Every page load (also a reload in the same run) asks its
      // current state once, before the Web receipt is restored. A document-start logout is
      // already authoritative if the bridge or Web storage fails.
      const native=typeof root.stageSketchBridge?.licenseRequest==='function';
      let swift=null,failed=false;
      if(injectedLogout)await access.recordNativeLogout(nativeLogoutGen);
      // Logged out when the request started: its answer is not taken as a restore, even if a new
      // sign-in closes the mark meanwhile.
      const start=native?access.requestState():undefined;
      if(native){try{swift=await request('cached');}catch(_){failed=true;}}
      // Swift's logout mark stands: place the Web mark (no text), unless one is already open.
      if(swift?.loggedOut===true&&(!injectedLogout||swift.logoutGen!==nativeLogoutGen)){
        if(nativeLogoutGen!==null&&swift.logoutGen>0)await access.recordNativeLogout(swift.logoutGen,start);
        else if(!start.open&&!start.failed)await access.clear(start);
      }
      await access.restore();
      if(native){
        if(failed)await access.networkFailure();
        else if(swift?.token&&!injectedLogout&&(nativeLogoutGen===null||swift.logoutGen===nativeLogoutGen)){
          if(!start?.open)await access.accept(swift,{restoring:true,logoutMark:start?.id});
          // The Web mark is open but Swift says it is not logged out and holds a grant: Swift saved it
          // after this logout (a new activate). Take it through the same verified path a new online
          // check uses to close the mark. Only an explicit loggedOut:false from the bridge does this.
          else if(swift.loggedOut===false&&!swift.denied&&start.id)await access.accept(swift,{logoutMark:start.id,carryTime:true});
        }
        else if(swift?.mode==='unavailable'&&swift.error==='license-unavailable')setupIncomplete=true;
      }
      if(!config.required||root.navigator?.onLine===false)return access.read();
      if(access.decision().allowed)void renew({explicit:true,background:true});
      else await renew();
      return access.read();
    })();return initialization;
  }
  function observeIdentity(identity,{recheck=true}={}){
    if(unreadable)return;
    const mode=identity?.license?.mode;
    if(recheck&&config.required&&mode==='required'&&(read().paymentIssue||read().paymentEnded)&&identity.user===read().user)void renew({explicit:true});
    // A stopped grant can have a still-valid offline signature. Recheck it
    // through the licence endpoint rather than trusting an old whoami reply.
    if(recheck&&config.required&&mode==='required'&&identity.state==='expired'&&identity.user===read().user)
      void renew({explicit:true});
    // Provider/config outages cannot revoke a previously verified offline grant.
    // A client without the required trust configuration still fails closed.
    if(mode==='unavailable'){
      if(!read().user){setupIncomplete=true;lastError='license-unavailable';}
      if(config.required)access.networkFailure();else access.deny('license-unavailable');
    }
    if(mode==='required'&&!config.required){lastError='license-unavailable';access.deny(lastError);}
  }
  function signInRequired(r=read(),{confirmedLogoutOnly=false}={}){
    if(!configurationReady||unreadable||setupIncomplete||logoutFailed||r.user||sessionUser
      ||r.state==='licensed'||r.state==='legacy'||r.paymentIssue||r.paymentEnded||lastError===renewalRejected)return false;
    const reason=messages[lastError] ? lastError : r.error;
    if(messages[reason]&&reason!=='default'&&reason!=='authentication')return false;
    if(signedOut||access?.confirmedLogout?.())return true;
    return !confirmedLogoutOnly&&r.state==='unverified'&&!r.error&&!lastError&&!settingsUser&&access?.hasNoCachedReceipt?.()===true;
  }
  function message(){
    // Existing setup-incomplete copy: true for an unreadable setting, and what this state showed before.
    if(unreadable)return tx(messages['license-unavailable']);
    const r=read();
    if(lastError===renewalRejected)return tx(messages[renewalRejected]);
    if(r.paymentIssue)return tx('支払いが失敗しています。カードを更新してください。');
    if(r.paymentEnded)return tx('支払いが確認できなかったため、閲覧と書き出しだけになっています。カードを更新すると編集に戻れます。');
    if(signInRequired(r))return tx('ログインして続けてください。');
    return tx(messages[lastError]||messages[r.error]||messages[r.state]||messages.default);
  }
  function paymentRecovery(value){
    const stopped=lastError===renewalRejected;
    const issue=value.paymentIssue||value.paymentEnded;
    if((!stopped&&!issue)||root.top!==root||root.GAMMA_BROWSER_PREVIEW?.active)return null;
    if(stopped)return {date:'',href:root.GAMMA_EDITIONS?.PREVIEW_PRICING_URL||'',stopped,label:'お申し込みページ'};
    const date=tx(value.paymentEnded?'猶予は {date} に終わりました':'猶予の終了: {date}').replace('{date}',dateAtMinute(issue.graceUntil));
    // Use the authenticated billing entry with no credentials in the URL.
    let href='';
    try {
      const url=new URL('/billing',config.issuer);
      if(url.protocol==='https:'&&!url.username&&!url.password){
        url.searchParams.set('lang',document.documentElement.lang||'ja');
        url.searchParams.set('portal','1');
        href=url.href;
      }
    }catch(_){}
    return {date,href,stopped,label:'カードを更新'};
  }
  function render(){
    if(!ui)return;
    const r=read(), account=signedInAccount();
    // A previously verified account can still use the recovery controls after an outage and expiry.
    const unavailable=!configurationReady||r.state==='legacy'||r.error==='license-unavailable'||(setupIncomplete&&!r.user);
    const signedIn=!unavailable&&Boolean(account);
    ui.login.hidden=unavailable||signedIn;
    ui.actions.hidden=!signedIn;
    ui.details.hidden=!signedIn||((r.state!=='licensed'||Boolean(r.paymentIssue))&&lastError!=='device-limit');
    const status=unavailable ? (r.state==='legacy'||lastError==='license-not-introduced'?messages.legacy:messages['license-unavailable'])
      // Provisional wording pending the owner's review.
      : signedOut ? 'ログアウトしました。この端末では閲覧と書き出しだけ使えます。編集や相談を使うときは、もう一度ログインしてください。' : 'ログインしていません';
    if(signedIn){
      const template=tx('{{user}} でログイン中'), slot=template.indexOf('{{user}}');
      const name=document.createElement('span');
      name.className='stage-session-whoami-name';name.textContent=account;
      if(slot<0)ui.status.textContent=template;
      else ui.status.replaceChildren(template.slice(0,slot),name,template.slice(slot+'{{user}}'.length));
      ui.status.title=template.replace('{{user}}',()=>account);
    }else{
      ui.status.textContent=tx(status);ui.status.removeAttribute('title');
    }
    if(ui.accountSettings){
      ui.accountSettings.textContent=document.documentElement.lang==='en'?'Open account settings':'アカウントの設定を開く';
      if(root.STAGE_RUNTIME?.isMac?.())ui.accountSettings.hidden=!signedIn;
      else if(!signedIn){accountSettingsCheck=null;ui.accountSettings.hidden=true;}
      else if(!accountSettingsCheck&&root.navigator?.onLine!==false){
        const check=(async()=>{
          const path='/account/context';
          const response=await fetch(path,{mode:'same-origin',credentials:'same-origin',cache:'no-store'});
          if(response.status!==200||response.redirected||new URL(response.url).pathname!==path)return false;
          const mediaType=(response.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase();
          return mediaType==='application/json';
        })().catch(()=>false);
        accountSettingsCheck=check;
        void check.then(enabled=>{if(accountSettingsCheck===check)ui.accountSettings.hidden=!enabled;});
      }
    }
    ui.date.textContent=signedIn&&r.nextRenewalAt?tx('次回更新: {date}').replace('{date}',dateAtMinute(r.nextRenewalAt)):'';
    ui.date.hidden=!ui.date.textContent;
    ui.operationStatus.textContent=(signedIn||logoutFailed)&&lastError?tx(messages[lastError]||messages.default):'';
    ui.operationStatus.hidden=!ui.operationStatus.textContent;
    const loginNotice=loginError?tx(loginErrors[loginError]):'';
    ui.alert.textContent=loginError&&loginError!=='saved-password-rejected-removal-failed'
      ?loginNotice+' '+tx('アカウント名は残っています。パスワードをもう一度入力してください。')
      :loginNotice;
    ui.alert.hidden=ui.login.hidden||!loginError;
    const payment=signedIn?paymentRecovery(r):null;
    ui.card.hidden=!payment?.href;
    if(payment?.href){ui.card.href=payment.href;ui.card.textContent=tx(payment.label);}
    ui.eye.setAttribute('aria-label',tx(ui.password.type==='password'?'パスワードを表示':'パスワードを隠す'));
    ui.renderSavedPassword?.(unavailable);
  }
  function mount(userName=''){
    if(root.GAMMA_BROWSER_PREVIEW?.active)return;
    settingsUser=userName;
    const parent=document.querySelector('#stage-prefs-main');if(!parent||ui)return;
    const box=document.createElement('section');box.id='stage-license-settings';box.className='stage-pref-group';box.setAttribute('data-contract-recovery','');box.setAttribute('data-no-i18n','');
    box.tabIndex=-1;box.setAttribute('aria-labelledby','stage-license-title');
    const heading=document.createElement('h3');heading.id='stage-license-title';heading.className='stage-pref-group-title';text(heading,'アカウントとライセンス');
    const statusRow=document.createElement('p'),status=document.createElement('span');
    status.id='stage-license-status';status.setAttribute('role','status');statusRow.append(status);
    const isMac=root.STAGE_RUNTIME?.isMac?.();
    let accountSettingsHref=isMac?'':'/account-settings';
    if(isMac&&config.issuer){
      try {
        const url=new URL('/sign-in?next=%2Faccount-settings',config.issuer);
        if(url.protocol==='https:'&&!url.username&&!url.password)accountSettingsHref=url.href;
      }catch(_){}
    }
    const accountSettings=accountSettingsHref?document.createElement('a'):null;
    if(accountSettings){
      accountSettings.href=accountSettingsHref;accountSettings.target='_blank';
      accountSettings.rel=isMac?'noopener noreferrer':'noopener';
      accountSettings.className='stage-minor-action';accountSettings.hidden=true;
    }
    const date=document.createElement('p');date.id='stage-license-renewal-date';
    const operationStatus=document.createElement('p');operationStatus.id='stage-license-operation-status';operationStatus.setAttribute('role','status');
    const details=document.createElement('details'),summary=document.createElement('summary');text(summary,'端末の管理');details.append(summary);
    summary.className='stage-minor-action';
    const explanation=document.createElement('p');text(explanation,'端末登録は既定3台です。保存領域を消去すると再ログインが必要です。端末を解除してもショーは消えません。');const releaseNote=document.createElement('p');text(releaseNote,'端末登録の解除は、30日間に3回までです。');details.append(explanation,releaseNote);
    details.append(text(document.createElement('p'),'パスワードを忘れたときのために、アカウントのページで復旧用メールを設定してください。'));
    const sharedDevice=document.createElement('ul');
    for(const line of [
      '席の交代（ログアウト）：共用の端末で次の人に交代するときは、ログアウトしてください。',
      'この端末に残る作品：次の人がログインしても、前の人の作品はこの端末に残ります。',
      '書き出したファイル：ログアウト後も、書き出したファイルは保存先に残ります。',
    ]) sharedDevice.append(text(document.createElement('li'),line));
    details.append(sharedDevice);
    const login=document.createElement('form');login.autocomplete='on';
    function field(source,type,name){const label=document.createElement('label');label.append(text(document.createElement('span'),source));const el=document.createElement('input');el.type=type;el.name=name;label.append(el);return {label,el};}
    const user=field('アカウント名','text','username'),pass=field('パスワード','password','password');user.el.autocomplete='username';pass.el.autocomplete='current-password';
    function button(source,handler){const el=document.createElement('button');el.type='button';el.className='stage-minor-action';text(el,source);if(handler)el.addEventListener('click',handler);return el;}
    const signIn=button('ログイン');signIn.type='submit';signIn.classList.add('is-primary');
    const alert=document.createElement('p');alert.id='stage-license-login-error';alert.setAttribute('role','alert');
    function setPasswordVisibility(visible){
      pass.el.type=visible?'text':'password';
      eye.setAttribute('aria-pressed',String(visible));eye.setAttribute('aria-label',tx(visible?'パスワードを隠す':'パスワードを表示'));
    }
    const eye=button('',()=>{
      if(!eye.disabled)setPasswordVisibility(pass.el.type==='password');
    });
    translated.delete(eye);eye.setAttribute('aria-label',tx('パスワードを表示'));eye.setAttribute('aria-pressed','false');
    eye.classList.add('stage-license-password-eye');
    eye.innerHTML='<svg class="stage-square-glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    const passwordRow=document.createElement('span');passwordRow.className='stage-license-password-row';
    passwordRow.append(pass.el,eye);pass.label.append(passwordRow);
    const loginActions=document.createElement('div');loginActions.className='stage-license-actions';
    loginActions.append(signIn);login.append(user.label,pass.label,loginActions);
    let forgetPassword, passwordStatus, renderSavedPassword, refreshSavedPassword, prepareSavedPasswordLogin;
    let passwordStorageFailure='';
    if(isMac&&configurationReady&&!unreadable&&config.savedPassword===true&&typeof root.stageSketchBridge?.licenseRequest==='function'){
      login.autocomplete=user.el.autocomplete=pass.el.autocomplete='off';
      const rememberField=field('この Mac にパスワードを保存する','checkbox','rememberPassword');
      const remember=rememberField.el;remember.checked=false;
      rememberField.label.className='stage-license-remember-password';
      rememberField.label.replaceChildren(remember,rememberField.label.children[0]);
      login.replaceChildren(user.label,pass.label,rememberField.label,loginActions);
      passwordStatus=document.createElement('p');passwordStatus.setAttribute('role','status');passwordStatus.hidden=true;
      const dialog=document.querySelector('#stage-prefs-modal');
      const settingsVisible=()=>!dialog?.hidden&&!parent.hidden;
      let mode=0, savedAccount='', formVersion=0, metadataRequest;
      let inputVersion=0, usePending=false, forgetPending=false;
      let savedPasswordTicket;

      function setSavedPasswordTicket(ticket){
        savedPasswordTicket=ticket;
        eye.disabled=Boolean(ticket);
      }
      function clearFilledPassword(){
        pass.el.value='';
        setPasswordVisibility(false);
        setSavedPasswordTicket(undefined);
      }
      refreshSavedPassword=async({prefill=false}={})=>{
        if(!mode)return;
        const readVersion=inputVersion;
        const current=metadataRequest=Symbol();
        try {
          const result=await request('saved-password-account');
          if(current!==metadataRequest||!settingsVisible())return;
          savedAccount=typeof result?.account==='string'?result.account:null;
          if(prefill&&mode===2&&savedAccount&&inputVersion===readVersion)user.el.value=savedAccount;
        } catch(_){
          if(current!==metadataRequest||!settingsVisible())return;
          savedAccount=null;
        }
        render();
      };
      const usePassword=button('保存したパスワードを使う',async()=>{
        if(usePending||signIn.disabled||usePassword.hidden||!settingsVisible())return;
        const version=formVersion, edit=inputVersion, account=savedAccount;
        if(savedPasswordTicket)clearFilledPassword();
        passwordStorageFailure='';
        usePending=true;render();
        try{
          const result=await request('read-saved-password',{account});
          if(version!==formVersion||edit!==inputVersion||account!==user.el.value||login.hidden||!settingsVisible())return;
          if(typeof result?.password==='string'&&result.password&&typeof result.ticket==='string'&&result.ticket){
            clearFilledPassword();
            pass.el.value=result.password;
            setSavedPasswordTicket(result.ticket);
            remember.checked=true;
          }
        }catch(_){
          if(version===formVersion&&edit===inputVersion&&account===user.el.value&&settingsVisible())passwordStorageFailure='read';
        }finally{
          usePending=false;render();
        }
      });
      usePassword.hidden=true;loginActions.append(usePassword);
      forgetPassword=button('保存したパスワードを消す',async()=>{
        if(forgetPassword.disabled||forgetPassword.hidden||!settingsVisible())return;
        forgetPending=true;formVersion++;metadataRequest=undefined;passwordStorageFailure='';
        if(savedPasswordTicket)clearFilledPassword();
        render();
        try{
          await request('forget-saved-password');
          savedAccount='';
        }catch(_){
          if(settingsVisible())passwordStorageFailure='remove';
        }finally{
          forgetPending=false;render();
          void refreshSavedPassword();
        }
      });
      forgetPassword.id='stage-license-forget-password';forgetPassword.hidden=true;
      user.el.addEventListener('input',()=>{
        inputVersion++;if(savedPasswordTicket)clearFilledPassword();render();
      });
      pass.el.addEventListener('input',()=>{inputVersion++;setSavedPasswordTicket(undefined);});
      prepareSavedPasswordLogin=credentials=>{
        inputVersion++;
        credentials.rememberPassword=remember.checked;
        if(savedPasswordTicket)credentials.savedPasswordTicket=savedPasswordTicket;
        setSavedPasswordTicket(undefined);
        passwordStorageFailure='';
      };
      renderSavedPassword=unavailable=>{
        const nextMode=!unavailable&&settingsVisible()?(login.hidden?1:2):0;
        if(nextMode!==mode){
          mode=nextMode;formVersion++;metadataRequest=undefined;
          remember.checked=false;clearFilledPassword();
          if(mode)void refreshSavedPassword({prefill:mode===2});
          else {savedAccount='';passwordStorageFailure='';}
        }
        usePassword.hidden=mode!==2||!savedAccount||user.el.value!==savedAccount;
        usePassword.disabled=usePending||signIn.disabled||forgetPending;
        forgetPassword.hidden=!mode||savedAccount==='';
        forgetPassword.disabled=forgetPending||signIn.disabled;
        let storageNotice='';
        if(passwordStorageFailure)storageNotice=tx(passwordStorageMessages[passwordStorageFailure]);
        else if(savedAccount===null){
          const metadataNoticeKey='assist.draftStorage';
          const metadataNotice=tx(metadataNoticeKey);
          storageNotice=metadataNotice===metadataNoticeKey?'保存の問題を解決してから、もう一度お試しください。':metadataNotice;
        }
        passwordStatus.textContent=storageNotice;
        passwordStatus.hidden=!storageNotice;
      };
      const visibility=new MutationObserver(render);
      const options={attributes:true,attributeFilter:['hidden']};
      if(dialog)visibility.observe(dialog,options);
      visibility.observe(parent,options);
    }
    login.addEventListener('submit',async event=>{
      event.preventDefault();
      if(signIn.disabled||login.hidden||forgetPassword?.disabled)return;
      const credentials={user:user.el.value,pass:pass.el.value};
      prepareSavedPasswordLogin?.(credentials);
      pass.el.value='';signIn.disabled=true;loginError='';render();
      text(signIn,'確認しています…');
      try{
        const result=await request('login',credentials);
        if(prepareSavedPasswordLogin&&result.passwordStorageFailed===true){
          passwordStorageFailure=credentials.rememberPassword?'save':'remove';
        }
        sessionUser=result.user||credentials.user;signedOut=false;logoutFailed=false;lastError='';
        loginMark=access?.logoutMark?.()?.id;
        credentials.pass='';
        await renew({explicit:true,afterLogin:true});
        root.dispatchEvent(new Event('gamma-license-change'));
        if(!box.hidden&&!check.hidden&&document.activeElement===signIn)check.focus();
      }catch(error){
        const native=typeof root.stageSketchBridge?.licenseRequest==='function';
        loginError=Object.hasOwn(loginErrors,error?.message)?error.message:(native?'authentication':'default');
        render();pass.el.focus();
      }finally{
        credentials.pass='';signIn.disabled=false;text(signIn,'ログイン');
        if(refreshSavedPassword){render();void refreshSavedPassword();}
      }
    });
    const check=button('契約を再確認',async()=>{check.disabled=true;await renew({explicit:true});check.disabled=false;});
    check.id='stage-license-recheck';
    const devices=document.createElement('div');devices.id='stage-license-devices';
    const admin=document.createElement('form');admin.hidden=true;
    const account=field('アカウント名','text','account'),limit=field('端末数の上限','number','limit');limit.el.min='1';limit.el.max='100';limit.el.value='3';
    const save=button('上限を変更',()=>admin.requestSubmit());admin.append(account.label,limit.label,save);
    admin.addEventListener('submit',async event=>{event.preventDefault();try{await request('limit',{account:account.el.value,limit:Number(limit.el.value)});await list();}catch(e){lastError=messages[e.message]?e.message:'default';render();}});
    async function list(){
      const account=signedInAccount();
      try{const value=await request('devices');if(account!==signedInAccount())return;devices.replaceChildren();admin.hidden=value.admin!==true;
        const count=document.createElement('p');count.textContent=tx('登録端末: {count} / {limit}').replace('{count}',value.devices.length).replace('{limit}',value.limit);devices.append(count);
        for(const item of value.devices){const row=document.createElement('p'),name=document.createElement('span');name.textContent=(item.label||tx('端末'))+' · '+dateAtMinute(item.registeredAt);
          const remove=button('この端末登録を解除',async()=>{try{
            const start=access.requestState();
            await request('revoke',{device:item.id});
            if(item.id===access.device&&await access.denyIfCurrent('revoked',start))lastError='revoked';
            await list();render();}catch(e){lastError=messages[e.message]?e.message:'default';render();}});row.append(name,remove);devices.append(row);}
      }catch(e){lastError=messages[e.message]?e.message:'default';render();}
    }
    // A fixed external HTTPS entry, without a token, Cookie or credentials in
    // its URL. The existing Mac navigation policy opens HTTPS in the browser.
    try {
      const url=new URL(config.issuer);
      if(url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&['','/'].includes(url.pathname)&&(!url.port||url.port==='443')
        && !['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&!url.hostname.endsWith('.localhost')){
        url.pathname='/account-forgot';
        const forgot=text(document.createElement('a'),'パスワードを忘れた方');forgot.href=url.href;forgot.target='_blank';forgot.rel='noopener noreferrer';
        forgot.className='stage-minor-action';loginActions.append(forgot);
      }
    }catch(_){/* No unconfigured or loopback recovery destination. */}
    const signOut=button('ログアウト',async()=>{
      signOut.disabled=true;logoutFailed=false;
      try{
        await deviceReady;
        const start=access.requestState?.();
        const result=await request('logout');
        // The Mac generation fences off an older check before waiting for it.
        // Web and older Mac replies clear the session the request started with, renewed or not.
        const nativeClear=nativeLogoutGen!==null?await access.recordNativeLogout(result?.logoutGen):undefined;
        if(pending)await pending;
        const cleared=nativeClear??await access.clear(start);
        if(cleared.superseded)return;
        // The logout mark could not be written and read back: memory is dropped
        // (view only here), but the logout is reported as failed, not signed in.
        if(cleared?.marked!==true){sessionUser='';signedOut=false;logoutFailed=true;lastError='default';return;}
        sessionUser='';signedOut=true;lastError='';loginError='';
        details.open=false;devices.replaceChildren();admin.hidden=true;
        root.dispatchEvent(new Event('gamma-license-change'));
        if(!login.hidden)user.el.focus();
      }catch(_){lastError='default';}
      finally{signOut.disabled=false;render();}
    });
    signOut.id='stage-license-signout';
    const card=text(document.createElement('a'),'カードを更新');card.setAttribute('data-contract-recovery','');
    card.className='stage-minor-action';card.target='_blank';card.rel='noopener noreferrer';
    const actions=document.createElement('div');actions.className='stage-license-account-actions';actions.append(signOut,check);
    if(accountSettings)actions.append(accountSettings);
    actions.append(details);
    details.append(button('登録端末を確認',list),devices,admin);
    const state=document.createElement('div');state.append(statusRow,date);
    const frame=document.createElement('div');frame.className='stage-license-account-frame';
    frame.append(state,actions,card,operationStatus,login,alert);
    if(forgetPassword)frame.append(forgetPassword,passwordStatus);
    box.append(heading,frame);
    const languageRow=parent.querySelector('.stage-pref-row.stage-pref-lang-row');
    if(languageRow)languageRow.after(box);else parent.append(box);
    ui={status,accountSettings,date,login,actions,card,details,operationStatus,alert,eye,password:pass.el,renderSavedPassword};render();
  }
  root.GAMMA_LICENSE=Object.freeze({read,decision:()=>access?.decision()||{allowed:!config.required},remaining:()=>access?.remaining()??null,needsCheck:()=>access?.needsCheck()??true,initialize,renew,observeIdentity,message,signInRequired,paymentRecovery,signedInAccount,mount});
  document.addEventListener('DOMContentLoaded',render,{once:true});
  // Logged out by another tab: the signed-in name goes too, so the login form shows.
  // After a form sign-in, only a logout placed later (a different mark id) does so.
  function loggedOutElsewhere(dropped){
    if(!dropped)return;
    if(loginMark!==undefined&&access?.logoutMark?.()?.id===loginMark)return;
    sessionUser='';loginMark=undefined;render();
  }
  root.addEventListener('focus',()=>{loggedOutElsewhere(access?.revisit?.());if(read().paymentIssue||read().paymentEnded)void renew({explicit:true});});
  root.addEventListener('pagehide',()=>access?.checkpoint());
  // A page restored from the back/forward cache missed storage events meanwhile.
  root.addEventListener('pageshow',event=>{if(event.persisted)loggedOutElsewhere(access?.revisit?.());});
  root.addEventListener('storage',event=>{
    // Unreadable setting: return before reading the event or localStorage.
    if(unreadable)return;
    if(event.storageArea===root.localStorage)loggedOutElsewhere(access?.storageChanged(event.key,event.newValue));
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)access?.checkpoint();else {loggedOutElsewhere(access?.revisit?.());render();if(read().paymentIssue||read().paymentEnded)void renew({explicit:true});}});
  root.addEventListener('gamma-license-change',render);
})(globalThis);
