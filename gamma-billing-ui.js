import {BILLING_COPY} from './stage-i18n.billing.js';
const t=BILLING_COPY[document.documentElement.lang]||BILLING_COPY.ja,$=id=>document.getElementById(id);
const mockForm=$('billing-form'),portalHelp=$('billing-portal-help');
let csrf='',ref=null,busy=false;
function status(key){$('billing-status').hidden=false;$('billing-status').textContent=t[key];}
async function call(path,body) {
  const response=await fetch(path,{credentials:'same-origin',cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json','X-Gamma-CSRF':csrf},body:JSON.stringify(body)}:{})});
  if(!response.ok)throw Error('billing-response');return response.json();
}
async function action(fn){if(busy)return;busy=true;try{await fn();}catch{status('error');}finally{busy=false;}}
if(mockForm){
  $('edition').addEventListener('change',()=>{ref=null;$('terms').hidden=true;});
  mockForm.addEventListener('submit',event=>{
    event.preventDefault();
    if($('quote').disabled)return;
    void action(async()=>{
      ref=null;$('terms').hidden=true;
      const result=await call('/billing/mock/purchase-intent',{edition:$('edition').value,coupon:false});
      if(result.state!=='ready'){status('pending');return;}
      ref=result.ref;$('first').textContent=result.firstAmount+' '+t.currency;$('normal').textContent=result.amount+' '+t.currency;
      $('date').textContent=result.nextBillingDate+' (UTC)';$('terms').hidden=false;
    });
  });
  $('confirm').addEventListener('click',()=>void action(async()=>{
    if(!ref)return;await call('/billing/purchase-confirm',{ref});ref=null;$('terms').hidden=true;status('ready');
  }));
}
async function openPortal(){
  const result=await call('/billing/portal',{});
  if(result.state==='mock'){status('mock');return;}
  // Check the raw authority because URL normalizes away an explicit HTTPS default port.
  if(typeof result.url!=='string'||!/^https:\/\/billing\.stripe\.com\//i.test(result.url))throw Error('billing-portal');
  let url;
  try{url=new URL(result.url);}catch{throw Error('billing-portal');}
  const validPath=url.pathname==='/p/session'?/^\?secret=[A-Za-z0-9_-]+$/.test(url.search):
    /^\/p\/session\/[A-Za-z0-9_-]+$/.test(url.pathname)&&url.search==='';
  if(url.href.includes('#')||!validPath)throw Error('billing-portal');
  window.location.assign(url.href);
}
$('portal').addEventListener('click',()=>void action(openPortal));
void action(async()=>{
  const context=await call('/billing/context');csrf=context.csrf;
  if(context.entitlement){$('billing-period').hidden=false;$('billing-period').textContent=t.until+': '+context.entitlement.until+' (UTC)';
    if(context.entitlement.cancelAtPeriodEnd)status('ending');
  }
  $('portal').hidden=!context.canManageBilling;
  if(portalHelp)portalHelp.hidden=!context.canManageBilling;
  if(!context.canManageBilling&&context.entitlement)status('contactOwner');
  if(context.matching&&!context.entitlement)status('pending');
  if(context.provider==='stripe'&&!context.canManageBilling&&!context.entitlement)status('none');
  if(mockForm)$('quote').disabled=context.provider!=='mock'||Boolean(context.entitlement);
});
