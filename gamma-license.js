/* Signed monthly local-edit rights. No show data, credentials or private keys. */
(function(root) {
  'use strict';
  // Single policy bound, shared by the reducer, issuer and signed client.
  const PAST_DUE_GRACE_MS = 21 * 86400000;
  function validPaymentIssue(issue) {
    return !!issue && typeof issue === 'object' && !Array.isArray(issue)
      && Number.isSafeInteger(issue.since) && issue.since >= 0
      && Number.isSafeInteger(issue.graceUntil) && issue.graceUntil > issue.since
      && issue.graceUntil - issue.since <= PAST_DUE_GRACE_MS;
  }
  function paymentIssueFor(grant) {
    if(grant?.grantSource !== 'stripe' || grant.status !== 'past_due' || grant.ended || grant.hold)return null;
    const since=Date.parse(grant.pastDueSince), graceUntil=Date.parse(grant.graceUntil);
    const issue={since,graceUntil};return validPaymentIssue(issue)?issue:null;
  }
  const accessUntil = claims => Math.max(claims.until, claims.paymentIssue?.graceUntil || 0);
  const AUDIENCE = 'gamma-local-edit-v1';
  const DEVICE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  function decode(text) {
    if (typeof text !== 'string' || !/^[A-Za-z0-9_-]+$/.test(text)) throw Error('encoding');
    const bytes=Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-text.length%4)%4)),x=>x.charCodeAt(0));
    if(encode(bytes)!==text)throw Error('encoding');return bytes;
  }
  const utf8 = new TextEncoder(), json = value => encode(utf8.encode(JSON.stringify(value)));
  async function sign(claims, privateJwk, kid) {
    const key=await crypto.subtle.importKey('jwk',privateJwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
    const input=json({alg:'ES256',typ:'GAMMA-LICENSE',kid})+'.'+json(claims);
    return input+'.'+encode(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,utf8.encode(input)));
  }
  async function verify(token, {keys,issuer,device,account,minimumSequence=0,nonce}={}) {
    try {
      if(typeof token!=='string'||token.length>8192)throw Error('token');
      const parts=token.split('.');if(parts.length!==3)throw Error('token');
      const header=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(parts[0])));
      if(header.alg!=='ES256'||header.typ!=='GAMMA-LICENSE'||typeof header.kid!=='string'||!Object.hasOwn(keys||{},header.kid))throw Error('key');
      const key=await crypto.subtle.importKey('jwk',keys[header.kid],{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
      if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,decode(parts[2]),utf8.encode(parts[0]+'.'+parts[1])))throw Error('signature');
      const c=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(parts[1])));
      if(c.v!==1||c.aud!==AUDIENCE||!issuer||c.iss!==issuer||!DEVICE.test(c.device)||c.device!==device||typeof c.sub!=='string'||!c.sub||c.sub!==account
        ||!['lite','studio','company'].includes(c.plan)||![c.iat,c.nextRenewalAt,c.until,c.seq].every(Number.isSafeInteger)
        ||!DEVICE.test(c.nonce||'')||(nonce!==undefined&&c.nonce!==nonce)||c.seq<1||c.seq<minimumSequence||c.iat<0||c.nextRenewalAt<=0||c.until<=0||c.until>c.nextRenewalAt
        ||(c.paymentIssue!==undefined&&(!validPaymentIssue(c.paymentIssue)||c.paymentIssue.since>c.iat))
        ||accessUntil(c)<=c.iat)throw Error('claims');
      if(c.paymentIssue)Object.freeze(c.paymentIssue);
      return {ok:true,claims:Object.freeze(c)};
    }catch(_){return {ok:false,error:'invalid-license'};}
  }
  function createAccess({storage,config,wallNow=()=>Date.now(),elapsedNow=()=>performance.now(),changed=()=>{}}) {
    const key='gamma:license:v1', deviceKey='gamma:license:device:v1', markKey='gamma:license:logout:v1';
    let cache=null,claims=null,state=config.required?'unverified':'legacy',error='',wall=wallNow(),elapsed=elapsedNow(),anchor=0,locked=false;
    let device; try{device=config.device||storage.getItem(deviceKey);if(!DEVICE.test(device||'')){device=crypto.randomUUID();storage.setItem(deviceKey,device);}}
    catch(_){error='storage';state=config.required?'unverified':'legacy';}
    const now=()=>Math.max(wallNow(),anchor+Math.max(0,wallNow()-wall,elapsedNow()-elapsed));
    function readStored(raw=storage.getItem(key)){return raw?JSON.parse(raw):null;}
    // Logout mark: its own key, so a tab that predates it cannot overwrite it with a receipt.
    // It is never removed: a logout writes a new id with open:true, a new online check
    // lifts it by writing open:false under the same id. The id tells a check whether a
    // logout happened while it was waiting, even after a later sign-in.
    // An unreadable value is an open mark. Storage that cannot be read gives
    // failed:true: restore and clear treat it as no mark, every comparison changes nothing.
    function readLogoutMark(){
      let raw;try{raw=storage.getItem(markKey);}catch(_){return {id:'',open:false,failed:true};}
      if(raw===null||raw===undefined)return {id:'',open:false};
      try{const mark=JSON.parse(raw);if(mark&&mark.v===1&&typeof mark.id==='string'&&mark.id)return {id:mark.id,open:typeof mark.open==='boolean'?mark.open:true};}catch(_){}
      return {id:'?',open:true};
    }
    function writeLogoutMark(id,open){
      try{storage.setItem(markKey,JSON.stringify({v:1,id,at:Date.now(),open}));}catch(_){return false;}
      const mark=readLogoutMark();return !mark.failed&&mark.id===id&&mark.open===open;
    }
    const newMarkId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    // memoryMark: the mark id when the grant in memory was taken. confirmedAfter: the
    // logout id after which this tab passed a new online check. Both live in memory only.
    let memoryMark='',confirmedAfter=null;
    // A logout since the memory was taken (a new id, even if a sign-in closed it since),
    // or an open mark this tab was not confirmed after. An unreadable mark proves nothing.
    const loggedOutSinceMemory=mark=>!mark.failed&&(mark.id!==memoryMark||(mark.open&&mark.id!==confirmedAfter));
    function adoptStoredDenial(raw){
      if(!claims||!cache||cache.denied)return false;
      let stored;
      try{stored=readStored(raw);}catch(_){return false;}
      // Exact token and account match reuse the locally verified grant.
      if(stored?.token!==cache.token||stored.account!==cache.account||typeof stored.denied!=='string'||!stored.denied)return false;
      cache.denied=error=stored.denied;
      locked=true;
      state='renewal-required';
      return true;
    }
    // Returns the text written, or undefined when nothing was written.
    function persist(fresh=false,unmarking=false){
      if(!cache)return;
      // While this device is logged out, or when the memory is from before a later
      // logout (even one closed by a new sign-in), nothing writes a receipt. The one
      // exception is a new online check closing the mark (internal only).
      if(!unmarking){const mark=readLogoutMark();if(mark.failed||mark.open||mark.id!==memoryMark)return;}
      // Only a newly accepted grant may create the receipt. A checkpoint or denial
      // never writes back one that a logout removed or another account replaced.
      if(!fresh){
        const raw=storage.getItem(key);if(raw===null)return;
        let stored;try{stored=JSON.parse(raw);}catch(_){/* Unreadable: overwrite as before. */}
        if(stored&&typeof stored==='object'&&stored.account!==cache.account)return;
      }
      const adopted=adoptStoredDenial();
      cache.observed=Math.max(cache.observed||0,now());
      cache.wall=Math.max(cache.wall||0,wallNow());
      const text=JSON.stringify(cache);
      storage.setItem(key,text);
      if(adopted)changed();
      return text;
    }
    function read(){
      if(claims&&!locked&&now()>=accessUntil(claims)){locked=true;state='renewal-required';error='renewal-required';changed();}
      return Object.freeze({state,error,plan:claims?.plan??null,user:claims?.sub??cache?.account??'',until:claims?new Date(claims.until).toISOString():null,nextRenewalAt:claims?.nextRenewalAt??null,paymentIssue:claims&&!locked&&now()<claims.paymentIssue?.graceUntil?claims.paymentIssue:null,
        // Grace over and the grant locked: keep the card-update entry visible.
        paymentEnded:claims&&locked&&error==='renewal-required'&&claims.paymentIssue&&now()>=claims.paymentIssue.graceUntil?claims.paymentIssue:null,device});
    }
    function deny(reason){locked=true;state='renewal-required';error=reason;if(cache){cache.denied=reason;try{persist();}catch(_){/* Retain the last signed grant. */}}changed();return false;}
    // Take a verified grant into memory.
    // carryTime: keep the observed/wall times a restored receipt keeps (the Mac grant that closes a mark).
    function take(value,c,restoring,markId,carryTime=false){
      const account=value.account,carry=restoring||carryTime;memoryMark=markId;
      claims=c;anchor=carry?Math.max(c.iat,Number(value.observed)||c.iat):c.iat;
      wall=wallNow();elapsed=elapsedNow();locked=false;state='licensed';error='';confirmedAfter=null;
      cache={account,token:value.token,seq:c.seq,observed:anchor,wall};
      if(carry){
        if(value.denied)return deny(value.denied);
        if(!Number.isFinite(value.wall)||wall<value.wall)return deny('clock-rollback');
        anchor+=Math.max(0,wall-value.wall);
      }
      return true;
    }
    // logoutMark: the mark id read when the check started (renew and the Mac cached
    // request pass it). Only an online check that passes one may lift an open mark.
    async function accept(value,{restoring=false,nonce,logoutMark,carryTime=false}={}) {
      if(config.required!==true)return deny('license-unavailable');
      const m0=readLogoutMark(),given=typeof logoutMark==='string';
      // Logged out: a restored receipt (Web or the Mac cached one) or a direct call is not taken in.
      if(m0.open&&(restoring||!given))return false;
      const idStart=given?logoutMark:m0.id;
      const account=value?.account;
      if(!m0.open&&cache&&account===cache.account&&value?.token===cache.token&&claims&&!restoring){read();return !locked;}
      const checked=await verify(value?.token,{...config,device,account,nonce,minimumSequence:cache?.account===account?cache.seq:0});
      const m1=readLogoutMark();
      // The mark cannot be read now: nothing changes.
      if(m1.failed)return false;
      // A logout happened while this was waiting (even if a sign-in followed): drop
      // the late result. Memory goes only when it is itself from an older logout.
      if(m1.id!==idStart||(m1.open&&(restoring||!given))){if(cache&&memoryMark!==m1.id){forget();changed();}return false;}
      if(!checked.ok)return deny('invalid-license');
      const c=checked.claims;
      if(!restoring&&cache?.account===account&&c.seq<=cache.seq)return deny('replay');
      // While the mark is open, an expired grant is not taken into memory.
      if(m1.open&&Math.max(wallNow(),c.iat)>=accessUntil(c))return false;
      // The memory and confirmation as they were, kept in case the mark cannot be read while lifting.
      const before={cache,claims,state,error,wall,elapsed,anchor,locked,memoryMark,confirmedAfter};
      if(take({...value,account},c,restoring,m1.id,carryTime===true)!==true)return false;
      if(m1.open)return liftLogoutMark(m1.id,before);
      try{persist(true);}catch(_){return deny('storage');}read();changed();return !locked;
    }
    // A new online check that started after the logout passed every check: write
    // the receipt, confirm it, and only then close the same mark it started under.
    function liftLogoutMark(id,before){
      // An expired grant never lifts the mark.
      read();if(locked){changed();return false;}
      // The mark cannot be read: skip this grant. The earlier memory and confirmation
      // come back only if they belong to the generation last read here (id); an earlier
      // memory from another generation is dropped, since a different id was read.
      const keep=()=>{
        if(before.cache&&before.memoryMark!==id&&before.confirmedAfter!==id){forget();changed();return false;}
        ({cache,claims,state,error,wall,elapsed,anchor,locked,memoryMark,confirmedAfter}=before);changed();return false;
      };
      let mark=readLogoutMark();
      if(mark.failed)return keep();
      if(mark.id!==id){forget();changed();return false;}
      let written;
      try{written=persist(true,true);if(written!==undefined&&storage.getItem(key)!==written)written=undefined;}catch(_){written=undefined;}
      mark=readLogoutMark();
      if(mark.failed)return keep();
      if(mark.id!==id){
        // Logged out again meanwhile: remove only the receipt this tab wrote.
        if(written!==undefined){try{if(storage.getItem(key)===written)storage.removeItem(key);}catch(_){/* The open mark still stops every restore. */}}
        forget();changed();return false;
      }
      // Written: close the mark, then use what reading it back shows.
      if(written!==undefined)writeLogoutMark(id,false);
      const after=readLogoutMark();
      if(after.failed)return keep();
      if(after.id!==id){
        // Another logout: no editing on this result.
        if(written!==undefined){try{if(storage.getItem(key)===written)storage.removeItem(key);}catch(_){/* An open mark still stops every restore. */}}
        forget();changed();return false;
      }
      // Still open under the same id (not written, or not closed): this tab passed the
      // check after this logout and stays editable (confirmedAfter), as in L10.
      confirmedAfter=id;
      read();changed();return !locked;
    }
    function forget(){cache=null;claims=null;locked=false;state=config.required?'unverified':'legacy';error='';confirmedAfter=null;}
    async function restore(){
      // Roll-forward build with no trust at all (required:false, no issuer, no keys): never read a paid grant cached by an earlier required build; it stays on disk untouched.
      if(config.required!==true&&!config.issuer&&!Object.keys(config.keys||{}).length)return read();
      // Logged out on this device: no receipt is read or checked.
      const mark=readLogoutMark();if(mark.open)return read();
      let hadGrant=false;
      try{const raw=storage.getItem(key);hadGrant=Boolean(raw);if(raw){memoryMark=mark.id;cache=readStored(raw);await accept(cache,{restoring:true});}}
      catch(_){if(config.required||hadGrant||cache)deny('invalid-license');}return read();
    }
    // A logout since the memory was taken drops the memory at once. Returns true
    // when this tab is now logged out by another tab.
    function dropIfLoggedOut(){
      const mark=readLogoutMark();
      if(!cache){if(mark.open&&!mark.failed)changed();return mark.open&&!mark.failed;}
      if(!loggedOutSinceMemory(mark))return false;
      forget();changed();return true;
    }
    return Object.freeze({read,device,accept,deny,restore,
      // Logout: mark the device as logged out (a new id), drop the memory and remove
      // the receipt. Success means the mark was written and read back.
      clear(){
        let marked=writeLogoutMark(newMarkId(),true);
        forget();
        try{storage.removeItem(key);}catch(_){/* Checked below. */}
        // A full storage may accept the mark once the receipt is gone.
        if(!marked)marked=writeLogoutMark(newMarkId(),true);
        let removed=false;try{removed=storage.getItem(key)===null;}catch(_){removed=false;}
        changed();return {marked,removed};
      },
      // The mark as it stands now ({id,open}); renew passes its id back to accept.
      logoutMark:readLogoutMark,
      // Returns true when another tab's logout dropped this tab to view only.
      storageChanged(changedKey,raw){
        // Another tab logged out: stop editing here as well (the value is read again).
        if(changedKey===markKey)return raw!==null&&raw!==undefined&&dropIfLoggedOut();
        if(changedKey!==key)return false;
        if(cache&&dropIfLoggedOut())return true;
        // A removed receipt alone (for example a settings reset) keeps a valid memory.
        // Another account's receipt is not taken in either (until a reload, as before).
        if(raw===null||raw===undefined)return false;
        if(adoptStoredDenial(raw))changed();
        return false;
      },
      // Back/forward cache and a tab shown again: check the mark. Returns true as above.
      revisit(){return Boolean(cache)&&dropIfLoggedOut();},
      checkpoint(){try{persist();}catch(_){deny('storage');}},
      decision(){return {allowed:read().state==='licensed'||state==='legacy',reason:error||'license-required'};},
      remaining(){read();return claims&&!locked?Math.max(0,accessUntil(claims)-now()):null;},
      needsCheck(){return !!claims?.paymentIssue||!claims||locked||read().state!=='licensed';},
      // A failed online request never replaces a valid monthly grant.
      networkFailure(){if(!claims||read().state!=='licensed')deny('renewal-required');},
    });
  }
  const api=Object.freeze({PAST_DUE_GRACE_MS,validPaymentIssue,paymentIssueFor,AUDIENCE,DEVICE,encode,decode,sign,verify,createAccess});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.GAMMA_LICENSE_MODEL=api;
})(typeof globalThis!=='undefined'?globalThis:this);
