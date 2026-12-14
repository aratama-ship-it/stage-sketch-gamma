// BEGIN GENERATED BROWSER PREVIEW (node tools/build-browser-preview.mjs)
/* Pages-only, volatile preview. It never reads, migrates or clears stored shows.
 * Derived from account candidate d453ba4e; output controls remain clickable. */
(function(root){
  'use strict';
  const LABEL='体験版（保存なし）';
  const TITLE='保存と書き出しは有料版で使えます';
  const MESSAGE='体験版のままでも、この窓を閉じれば続けて試せます。ブラウザを閉じると、いまの作品は消えます。';
  const NOTICE='{date} から、ブラウザの体験版では保存できなくなります。いま保存している作品は、それまでに『書き出し』で控えを残してください。';
  const PRICING='https://stagesketch.app/#start';
  function applies({enabled,hostname,pathname,native=false,study=false}={}) {
    return enabled===true&&!native&&!study&&hostname==='aratama-ship-it.github.io'
      && /^\/stage-sketch-gamma\/(?:stage|run|company)\.html$/.test(pathname||'');
  }
  function memoryStorage() {
    const values=new Map();
    const api={getItem:key=>values.get(String(key))??null,setItem:(key,value)=>{values.set(String(key),String(value));},
      removeItem:key=>{values.delete(String(key));},clear:()=>values.clear(),key:index=>[...values.keys()][index]??null};
    Object.defineProperty(api,'length',{configurable:true,get:()=>values.size});
    return new Proxy(api,{
      ownKeys:()=>[...values.keys()],getOwnPropertyDescriptor:(_o,key)=>values.has(key)?{configurable:true,enumerable:true,value:values.get(key),writable:true}:Reflect.getOwnPropertyDescriptor(api,key),
      get:(o,key)=>key in o?Reflect.get(o,key):typeof key==='string'?values.get(key):undefined,
      set:(_o,key,value)=>{values.set(String(key),String(value));return true;},
      deleteProperty:(_o,key)=>{values.delete(String(key));return true;},
    });
  }
  const tx=(win,s)=>win.SHOSAI_STAGE_I18N_MODEL?.text(win.document.documentElement.lang||'ja',s)||s;
  function ready(win,fn){if(win.document.readyState==='loading')win.document.addEventListener('DOMContentLoaded',fn,{once:true});else fn();}
  function element(doc,tag,attrs={},text=''){
    const el=doc.createElement(tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);el.textContent=text;return el;
  }
  // Explicit output intent plus a fallback for dynamically created controls.
  // Local editing commits (cue/audio details, presets) remain usable in memory.
  function outputControl(el){
    if(!el)return false;
    if(el.closest?.('[data-preview-ui]'))return false;
    if(el.closest?.('#stage-drive-backup,#stage-work-folder,#stage-file-autosave'))return true;
    const id=el.id||'';
    if(id==='stage-storage-band-backup'||id==='study-replies-open'||id==='study-reply-open')return true;
    if(id==='tc-save')return false; // Commit a timecode edit in the current in-memory show.
    if(/(?:close|cancel|backdrop|tab|scope|view|include|name|detail-save|rig-save|recovery)/.test(id))return false;
    return /(?:^|-)(?:save|export|print|pdf|download)(?:-|$)/.test(id)
      || /(?:^|\s)(?:export|print|download)(?:-|\s|$)/.test(el.getAttribute?.('data-action')||'');
  }
  function createSession({pricingUrl=PRICING}={}){
    const storage=memoryStorage(),sessionStorage=memoryStorage(),installed=new WeakSet(),cleanups=new Set();
    const manualDownloads=new WeakSet();
    let dirty=false,interacted=false,owner=null,ui=null,returnFocus=null,closed=false;
    function closeGuide(){if(!ui)return;ui.modal.close();ui.modal.hidden=true;ui.backdrop.hidden=true;owner.GAMMA_UI?.layers.sync();returnFocus?.focus?.();}
    function render(){
      if(!owner)return;
      const doc=owner.document,label=doc.getElementById('gamma-browser-preview-label');
      if(label)label.textContent=tx(owner,LABEL);
      if(!ui)return;
      ui.title.textContent=tx(owner,TITLE);ui.body.textContent=tx(owner,MESSAGE);
      ui.pricing.textContent=tx(owner,'料金を見る');ui.resume.textContent=tx(owner,'体験を続ける');
    }
    function showGuide(){
      if(closed||!owner?.document.body)return false;
      const doc=owner.document;
      if(!ui){
        // The common layer manager treats .stage-modal-backdrop as a sibling
        // of a div dialog; this backdrop belongs inside the native dialog.
        const backdrop=element(doc,'div',{id:'gamma-preview-backdrop',class:'gamma-preview-backdrop','data-preview-ui':''});
        const modal=element(doc,'dialog',{id:'gamma-preview-guide',role:'dialog','aria-modal':'true','aria-labelledby':'gamma-preview-title','aria-describedby':'gamma-preview-body','data-no-i18n':'','data-preview-ui':''});
        const panel=element(doc,'section',{class:'gamma-preview-panel gamma-preview-guide'});
        const head=element(doc,'header',{class:'stage-modal-head'}),title=element(doc,'h2',{id:'gamma-preview-title'});
        const bodyWrap=element(doc,'div',{class:'stage-modal-body'}),body=element(doc,'p',{id:'gamma-preview-body'}),actions=element(doc,'div',{class:'gamma-preview-actions'});
        const pricing=element(doc,'a',{href:pricingUrl,target:'_blank',rel:'noopener',class:'btn-quiet'});
        const resume=element(doc,'button',{type:'button',class:'btn-quiet',id:'gamma-preview-continue'});
        head.append(title);actions.append(pricing,resume);bodyWrap.append(body,actions);panel.append(head,bodyWrap);modal.append(backdrop,panel);doc.body.append(modal);
        ui={backdrop,modal,title,body,pricing,resume};
        resume.addEventListener('click',closeGuide);backdrop.addEventListener('click',closeGuide);
        modal.addEventListener('cancel',event=>{event.preventDefault();closeGuide();});
        doc.addEventListener('keydown',event=>{
          if(modal.hidden)return;
          if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closeGuide();}
          if(event.key==='Tab'){
            if(event.shiftKey&&doc.activeElement===pricing){event.preventDefault();resume.focus();}
            else if(!event.shiftKey&&doc.activeElement===resume){event.preventDefault();pricing.focus();}
          }
        },true);
      }
      if(!ui.modal.hidden&&ui.modal.dataset.previewOpened==='true')return false;
      returnFocus=doc.activeElement;render();ui.modal.hidden=false;ui.backdrop.hidden=false;ui.modal.showModal();ui.modal.dataset.previewOpened='true';owner.GAMMA_UI?.layers.sync();ui.resume.focus();return true;
    }
    const session={active:true,ready:true,storage,sessionStorage,message:LABEL,label:LABEL,
      markChanged:()=>{if(interacted&&!closed)dirty=true;},dirty:()=>dirty,showGuide,closeGuide,
      clickAiDraftManualDownload(link){
        if(link.download!=='stage-sketch-ai-manual.md'||!link.href.startsWith('blob:'))throw Error('Invalid AI manual download');
        manualDownloads.add(link);
        try{link.click();}finally{manualDownloads.delete(link);}
      },
      onDispose:fn=>cleanups.add(fn),
      decision:(feature='edit')=>({allowed:['edit','view'].includes(feature),reason:'preview-no-save'}),
      install(win){
        if(installed.has(win))return session;
        for(const name of ['localStorage','sessionStorage','indexedDB','showSaveFilePicker','showDirectoryPicker','print']){
          const d=Object.getOwnPropertyDescriptor(win,name);if(d&&d.configurable===false)throw Error('preview-isolation-unavailable');
        }
        Object.defineProperties(win,{
          localStorage:{configurable:true,value:storage},sessionStorage:{configurable:true,value:sessionStorage},
          indexedDB:{configurable:true,value:undefined},showSaveFilePicker:{configurable:true,value:undefined},
          showDirectoryPicker:{configurable:true,value:undefined},print:{configurable:true,value:()=>{showGuide();return false;}},
        });
        installed.add(win);win.GAMMA_BROWSER_PREVIEW=session;
        // Browser-menu printing does not invoke window.print or a keyboard
        // listener. Keep show content out of its print rendering too.
        win.document.documentElement.setAttribute('data-gamma-browser-preview','true');
        const printStyle=element(win.document,'style',{id:'gamma-preview-print-guard'},
          '@media print { html[data-gamma-browser-preview="true"] body { display:none !important; } }');
        win.document.head.append(printStyle);
        const recovery=url=>/(?:^|\/)storage-recovery\.html(?:[?#]|$)/.test(String(url||''));
        const blocked=link=>!manualDownloads.has(link)&&(link?.hasAttribute?.('download')||/^(?:blob:|data:)/.test(link?.href||'')||recovery(link?.href));
        const anchor=win.HTMLAnchorElement?.prototype;
        if(anchor){const click=anchor.click;anchor.click=function(){if(blocked(this)){showGuide();return;}return click.call(this);};}
        const stop=event=>{event.preventDefault();event.stopImmediatePropagation();showGuide();};
        win.document.addEventListener('click',event=>{
          if(blocked(event.target?.closest?.('a'))||outputControl(event.target?.closest?.('button,input,a,summary')))stop(event);
        },true);
        win.document.addEventListener('submit',event=>{if(outputControl(event.target))stop(event);},true);
        win.document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&['s','p'].includes(event.key?.toLowerCase()))stop(event);},true);
        if(typeof win.open==='function'){
          const open=win.open;
          win.open=function(url,...args){
            // Ordinary documentation links remain available. Empty/Blob/data
            // print windows and generated output never reach the native API.
            if(recovery(url)||!/^(?:https?:\/\/|(?:\.\/)?manual(?:-gamma)?\/)/i.test(String(url||''))){showGuide();return null;}
            return open.call(win,url,...args);
          };
        }
        for(const type of ['input','change','pointerdown','keydown'])win.document.addEventListener(type,()=>{interacted=true;},true);
        if(win.top===win){
          owner=win;
          win.addEventListener?.('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
          win.addEventListener?.('pagehide',()=>{closed=true;dirty=false;storage.clear();sessionStorage.clear();for(const fn of cleanups)fn();});
          win.addEventListener?.('pageshow',event=>{if(event.persisted)win.location.reload();});
          ready(win,()=>{
            const parent=win.document.body;
            if(parent&&!win.document.getElementById('gamma-browser-preview-label'))parent.append(element(win.document,'span',{id:'gamma-browser-preview-label',class:'gamma-preview-label','data-no-i18n':''},tx(win,LABEL)));
            if(win.MutationObserver)new win.MutationObserver(render).observe(win.document.documentElement,{attributes:true,attributeFilter:['lang']});
          });
        }
        return session;
      },
    };
    return Object.freeze(session);
  }
  function mountNotice(win,{id='gamma-preview-notice',messageKey=NOTICE,date,storageKey,parent,dismissIcon=false}){
    if(storageKey)try{if(win.localStorage.getItem(storageKey)==='1')return;}catch(_){}
    ready(win,()=>{
      const doc=win.document;if(doc.getElementById(id))return;
      const notice=element(doc,'div',{id,class:'gamma-preview-notice','data-no-i18n':''}),message=element(doc,'span'),close=element(doc,'button',{type:'button',class:'btn-quiet'});
      if(dismissIcon)close.setAttribute('data-contract-view','');
      const render=()=>{
        const copy=tx(win,messageKey),closeLabel=tx(win,'この知らせを閉じる');
        message.textContent=date?copy.replace('{date}',date):copy;
        close.textContent=dismissIcon?'×':closeLabel;
        if(dismissIcon)close.setAttribute('aria-label',closeLabel);
      };
      render();notice.append(message,close);(parent??doc.body).prepend(notice);
      close.addEventListener('click',()=>{notice.hidden=true;if(storageKey)try{win.localStorage.setItem(storageKey,'1');}catch(_){}});
      if(win.MutationObserver)new win.MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
    });
  }
  function initialize(win){
    if(!win.document)return;
    const config=win.GAMMA_EDITIONS;
    const target={enabled:true,hostname:win.location?.hostname,pathname:win.location?.pathname,
      native:Boolean(win.STAGE_RUNTIME?.isMac?.()||win.webkit?.messageHandlers?.gammaProject||win.stageSketchBridge||win.stageSketchNative),
      study:win.document.documentElement?.hasAttribute?.('data-study-renderer')===true};
    // Recovery is another entry into the same Pages storage. Isolate it before
    // the language loader or recovery UI can read any persistent store.
    const recovery=target.pathname==='/stage-sketch-gamma/storage-recovery.html';
    if(recovery)target.pathname='/stage-sketch-gamma/stage.html';
    if(!applies(target))return;
    if(config?.RELEASE_FEATURES.browserPreview===true){
      if(!win.GAMMA_BROWSER_PREVIEW?.active)createSession({pricingUrl:config.PREVIEW_PRICING_URL||PRICING}).install(win);
    }else if(!recovery&&config?.PREVIEW_NOTICE_FROM&&!win.GAMMA_BROWSER_PREVIEW?.active){
      const date=config.PREVIEW_NOTICE_FROM;
      mountNotice(win,{date,storageKey:'gamma:preview-notice-dismissed:'+date});
    }
  }
  const api=Object.freeze({LABEL,TITLE,MESSAGE,NOTICE,applies,memoryStorage,createSession,initialize,mountNotice,outputControl});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.GAMMA_BROWSER_PREVIEW_MODEL=api;
})(globalThis);
// END GENERATED BROWSER PREVIEW
/* Edition scope shared by the builder and browser. */
(function (root) {
  "use strict";
  const PLANS = Object.freeze(['lite', 'studio', 'company']);
  const PLAN_ALIASES = Object.freeze({run:'lite', standard:'studio', team:'company'});
  const PLAN_RIGHTS = Object.freeze({
    lite:Object.freeze({assist:true, session:false, studyLinks:false, distributionLinks:false}),
    studio:Object.freeze({assist:true, session:true, studyLinks:true, distributionLinks:false}),
    company:Object.freeze({assist:true, session:true, studyLinks:true, distributionLinks:true}),
  });
  function normalizePlan(value) {
    if (typeof value !== 'string') return null;
    return PLANS.includes(value) ? value : Object.hasOwn(PLAN_ALIASES, value) ? PLAN_ALIASES[value] : null;
  }
  // 暫定: 日付だけの until は日本時間の翌日 00:00 に失効する。本人未決の境界。
  const UNTIL_DATE_UTC_OFFSET_MS = 9 * 3600 * 1000;
  function parseUntil(value) {
    if (value === undefined || value === null) return {ok:true, until:null, untilMs:null};
    if (typeof value !== 'string') return {ok:false};
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?Z)?$/.exec(value);
    if (!match || match[0] !== value) return {ok:false};
    const [, ys, ms, ds, hs, mins, ss, mss] = match;
    const y = Number(ys), m = Number(ms), d = Number(ds);
    if (y < 2020 || y > 2100 || m < 1 || m > 12 || d < 1) return {ok:false};
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return {ok:false};
    if (hs === undefined) return {ok:true, until:value, untilMs:Date.UTC(y, m - 1, d + 1) - UNTIL_DATE_UTC_OFFSET_MS};
    const h = Number(hs), min = Number(mins), s = Number(ss), milli = Number(mss || 0);
    if (h > 23 || min > 59 || s > 59) return {ok:false};
    return {ok:true, until:value, untilMs:Date.UTC(y, m - 1, d, h, min, s, milli)};
  }
  function entitlementState(entitlement, nowMs) {
    if (entitlement?.blocked === true) return 'invalid';
    return entitlement?.untilMs != null && nowMs >= Math.max(entitlement.untilMs,entitlement.graceUntilMs||0) ? 'expired' : 'active';
  }
  function featureDecision(entitlement, feature, nowMs) {
    const plan = normalizePlan(entitlement?.plan);
    if (Object.hasOwn(PLAN_RIGHTS.company, feature) && entitlement?.blocked === true) {
      return {allowed:false, reason:'roster-entry-invalid', feature, plan:null, until:null, issues:entitlement.issues};
    }
    const reason = entitlementState(entitlement, nowMs) === 'expired' ? 'plan-expired' : 'plan-required';
    if (reason !== 'plan-expired' && plan && Object.hasOwn(PLAN_RIGHTS[plan], feature) && PLAN_RIGHTS[plan][feature]) return {allowed:true};
    return {allowed:false, reason, feature, plan, until:entitlement?.until ?? null};
  }
  // Runtime paid contract evidence. Signed
  // monthly licences still take priority at the existing GAMMA_CONTRACT facade.
  // Legacy whoami and a failed request never manufacture an expired contract.
  function createContractAccess({wallNow = () => Date.now(), elapsedNow = () => globalThis.performance?.now?.() ?? Date.now(), changed = () => {}} = {}) {
    let identity = null, wall = 0, elapsed = 0, server = 0, expired = false, sharingDenied = false;
    const now = () => server + Math.max(0, wallNow() - wall, elapsedNow() - elapsed);
    const read = () => {
      const wasExpired = expired;
      if (identity?.untilMs != null && now() >= Math.max(identity.untilMs,identity.graceUntilMs||0)) expired = true;
      const value = Object.freeze({plan:identity?.displayPlan ?? null, until:identity?.until ?? null,
        untilMs:identity?.untilMs ?? null, state:expired ? 'expired' : identity ? 'active' : 'unknown',
        ...(identity?.billingPending ? {billingPending:true} : {}), ...(identity?.billingProblem ? {billingProblem:true} : {})});
      if (!wasExpired && expired) changed(value);
      return value;
    };
    return Object.freeze({
      read,
      update(value) {
        if (!value || typeof value.user !== 'string' || !value.user.trim()) return false;
        // A legacy response cannot erase a deadline already learned for this user.
        if (identity?.user === value.user && value.plan === undefined) return false;
        const plan = value.plan === undefined ? 'company' : normalizePlan(value.plan);
        // Payment still being confirmed (or its binding failed): view only on every page until a
        // later reply shows the contract. An older reply for the same user is ignored, as below.
        if (value.billingPending === true || value.billingProblem === true) {
          if (!plan) return false;
          const seen = typeof value.serverTime === 'string' ? Date.parse(value.serverTime) : NaN;
          if (identity?.user === value.user && Number.isFinite(seen) && seen < server) return false;
          identity = {until:null, untilMs:0, graceUntilMs:null, plan, displayPlan:null, user:value.user,
            ...(value.billingProblem === true ? {billingProblem:true} : {billingPending:true})};
          wall = wallNow(); elapsed = elapsedNow(); sharingDenied = false;
          server = typeof value.serverTime === 'string' && Number.isFinite(Date.parse(value.serverTime)) ? Date.parse(value.serverTime) : wall;
          expired = true; changed(read()); return true;
        }
        const until = parseUntil(value.until);
        if (!plan || !until.ok) return false;
        const observed = typeof value.serverTime === 'string' ? Date.parse(value.serverTime) : NaN;
        if (identity?.user === value.user && Number.isFinite(observed) && observed < server) return false;
        const grace=parseUntil(value.graceUntil);
        if(!grace.ok)return false;
        identity = {...until, graceUntilMs:grace.untilMs, plan, displayPlan:value.plan === undefined ? null : plan, user:value.user}; wall = wallNow(); elapsed = elapsedNow(); sharingDenied = false;
        server = typeof value.serverTime === 'string' && Number.isFinite(Date.parse(value.serverTime)) ? Date.parse(value.serverTime) : wall;
        expired = value.state === 'expired' || entitlementState(identity, now()) === 'expired';
        changed(read()); return true;
      },
      expire() { if (!expired) { expired = true; changed(read()); } },
      restrictSharing() { sharingDenied = true; changed(read()); },
      decision(feature = 'edit') {
        const value = read();
        if (expired) return {allowed:false, reason:'plan-expired'};
        if (value.state === 'expired') return {allowed:false, reason:'plan-expired'};
        if (feature !== 'edit' && sharingDenied) return {allowed:false, reason:'plan-required'};
        // Unknown means the pre-contract editor (Pages, old Worker or old Mac).
        // Network failure is not a licensing policy. Server APIs still enforce rights.
        if (!identity || feature === 'edit') return {allowed:true};
        return featureDecision(identity, feature, now());
      },
      remaining() { read(); return expired || identity?.untilMs == null ? null : Math.max(0, Math.max(identity.untilMs,identity.graceUntilMs||0) - now()); },
    });
  }
  // 2026-10-15: count-based timeline UI is held for release. Restore this one
  // flag to true to expose the retained switch, count ruler and editing tools.
  // This is presentation policy; never use it to normalize saved show values.
  // POLICY_CURRENT §2: enable only with the first paid release, on Pages only.
  const RELEASE_FEATURES = Object.freeze({countTimeline:false,browserPreview:true,assistTrial:false,rehearsal:false});
  const PREVIEW_NOTICE_FROM = '';
  const PREVIEW_PRICING_URL = 'https://stagesketch.app/#start';
  const PRODUCT_GUIDE_URL = 'https://app.stagesketch.app/product/';
  // The embedded preview uses its original copy key for this one action.
  function previewGuideText(lang, source) {
    if (source !== '料金を見る') return null;
    return lang === 'en' ? 'Stage Sketch Gamma' : '舞台スケッチγ';
  }
  const ALL_TABS = Object.freeze(["normal","venue-setup","light-placement","light-design","script","3d","run-of-show","rehearsal"]);
  const ALL_ON = Object.freeze({idleAreas:true,arrowTool:true,memoTool:true,penTool:true,lightRender:true,fpv:true,timeline:true,audio:true,cues:true,share:true,cueSheet:true,venueLighting:true,scriptEditor:true,formations:true,sceneAlternatives:true,routeTool:true,machinery:true});
  const common = {tabs:ALL_TABS,dropScripts:[],dropStyles:[],features:ALL_ON,hiddenPanels:[]};
  const edition = (key,file,label,scope={}) => Object.freeze({...common,file,label,title:`舞台スケッチ γ ${label} | Stage Sketch Gamma ${label}`,h1:`舞台スケッチ γ ${label}`,...scope});
  const EDITIONS = Object.freeze({studio:edition("studio","stage.html","Studio",{title:"舞台スケッチ γ | Stage Sketch Gamma",h1:"舞台スケッチ γ"}),company:edition("company","company.html","Company"),lite:edition("lite","run.html","Lite",{
    tabs:["normal","venue-setup","run-of-show"],
    dropScripts:["stage-first-person-loader.js", "stage-fixture-body.js", "stage-lighting-plans.js", "stage-lighting-plan-overlay.js", "light-design/rig-engine.js", "light-design/laser-effects.js", "stage-light-eval.js", "stage-light-receiver.js", "stage-light-render.js", "gamma-light-cue-overlay.js", "stage-cue-sheet.js", "stage-vox-panel.js", "stage-script-editor.js", "stage-timeline.js", "stage-session.js", "stage-study-owner.js", "stage-usage.js", "gamma-formation.js", "gamma-formation-model.js", "gamma-formation-presets.js", "stage-scene-alternatives-ui.js"],
    dropStyles:["stage-script-editor.css","stage-vox-panel.css","gamma-formation.css"],
    features:Object.freeze(Object.fromEntries(Object.keys(ALL_ON).map(k=>[k,false]))),hiddenPanels:["music","light","vox","alternatives","machinery","rigs"]})});
  const TAB_BUTTON_IDS = Object.freeze({normal:"stage-workspace-normal","venue-setup":"gamma-venue","light-placement":"gamma-placement","light-design":"gamma-design",script:"gamma-script","3d":"stage-freecam-open",cuesheet:"gamma-cuesheet","run-of-show":"gamma-run-of-show",rehearsal:"gamma-rehearsal"});
  function contractEdition(contract) {
    const plan = normalizePlan(contract?.plan);
    return contract?.state === 'active' || (contract?.state === 'expired' && plan === 'lite')
      ? EDITIONS[plan] : undefined;
  }
  function editionAllows(key, pageEdition, pageFeatures, contract) {
    const pageAllows = pageEdition === 'lite' ? pageFeatures?.[key] === true : pageFeatures?.[key] !== false;
    const scope = contractEdition(contract);
    return pageAllows && (!scope || scope.features[key] === true);
  }
  const api = Object.freeze({PLANS,PLAN_ALIASES,PLAN_RIGHTS,normalizePlan,parseUntil,entitlementState,featureDecision,createContractAccess,EDITIONS,TAB_BUTTON_IDS,ALL_TABS,RELEASE_FEATURES,PREVIEW_NOTICE_FROM,PREVIEW_PRICING_URL,previewGuideText,contractEdition,editionAllows,detect(doc){const key=doc?.querySelector('meta[name="gamma-edition"]')?.content;return EDITIONS[key]?key:"studio";}});
  if(typeof module!=="undefined" && module.exports) module.exports=api;
  root.GAMMA_EDITIONS=api;
  if(root.document){
    root.document.documentElement.dataset.rehearsalHidden = String(!RELEASE_FEATURES.rehearsal);
    // The preview bootstrap consumes this URL at initialization; contract recovery keeps its own destination.
    root.GAMMA_EDITIONS = {...api, PREVIEW_PRICING_URL: PRODUCT_GUIDE_URL};
    try { root.GAMMA_BROWSER_PREVIEW_MODEL?.initialize(root); }
    finally { root.GAMMA_EDITIONS = api; }
    const key=api.detect(root.document);
    if(key === "lite" && !root.GAMMA_BROWSER_PREVIEW?.active) { try { if(!localStorage.getItem("gamma:shosai-stage-lang")) { const lang=localStorage.getItem("gamma:run:language"); if(["ja","en"].includes(lang)) localStorage.setItem("gamma:shosai-stage-lang",lang); } } catch (_) {} }
    root.GAMMA_EDITION=key;root.GAMMA_EDITION_FEATURES=EDITIONS[key].features;root.document.documentElement.dataset.gammaEdition=key;}
})(typeof globalThis!=="undefined"?globalThis:this);
// BEGIN GENERATED MONTHLY LICENSE (node tools/build-license-browser.mjs)
(function(){
  if (typeof window === "undefined" || window.document?.defaultView !== window) return;

// Source: gamma-license-config.js
/* Public trust configuration only. Deployment must pin issuer + ES256 public JWKs
   here AND in the Mac bundle (GammaLicenseConfiguration). No production defaults.
   Never put a private JWK, password or Cookie in this asset. */
if (!globalThis.GAMMA_LICENSE_CONFIG) globalThis.GAMMA_LICENSE_CONFIG = Object.freeze({
  required: true,
  issuer: 'https://app.stagesketch.app',
  keys: Object.freeze({
    'gamma-lic-2026-11': Object.freeze({
      kty: 'EC', crv: 'P-256',
      x: '4N1Q9HV5tcPgOeJYSZQFHv7Uz6Wj5_JNjzht317aBns',
      y: 'wjQQYdu7yURAsuDgi809pr-ql7TSngQLgr1F94CVP6c'
    })
  })
});

// Source: gamma-license.js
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
  // Stripe renewal confirmation (owner decision 2026-12-12): at most 24 hours after the paid period,
  // signed only into tokens issued after it ends. A missing or invalid value is ignored (today's rule).
  const RENEWAL_GRACE_MS = 86400000;
  const renewalGraceUntil = c => Number.isSafeInteger(c.renewalGraceUntil) && c.renewalGraceUntil > c.until
    && c.renewalGraceUntil - c.until <= RENEWAL_GRACE_MS && c.iat >= c.until && c.paymentIssue === undefined ? c.renewalGraceUntil : 0;
  const accessUntil = claims => Math.max(claims.until, claims.paymentIssue?.graceUntil || 0, renewalGraceUntil(claims));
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
  function withReceiptLock(locks, change) {
    if(!locks?.request||typeof AbortController!=='function')return change();
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),1000);
    return (async()=>{
      let entered=false;
      try{
        return await locks.request('gamma-license-receipt-v1',{signal:controller.signal},()=>{
          entered=true;
          clearTimeout(timer);
          return change();
        });
      }catch(error){
        if(entered)throw error;
        // An unavailable lock or an expired wait uses the same comparisons without it.
        return change();
      }finally{clearTimeout(timer);}
    })();
  }
  function createAccess({storage,config,locks,wallNow=()=>Date.now(),elapsedNow=()=>performance.now(),changed=()=>{}}) {
    const key='gamma:license:v1', deviceKey='gamma:license:device:v1', markKey='gamma:license:logout:v1', signInKey='gamma:license:signin:v1';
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
    function readStoredLogoutMark({explicitOpen=false}={}){
      let raw;try{raw=storage.getItem(markKey);}catch(_){return {id:'',open:false,failed:true};}
      if(raw===null||raw===undefined)return {id:'',open:false};
      try{const mark=JSON.parse(raw);if(mark&&mark.v===1&&typeof mark.id==='string'&&mark.id)return {id:mark.id,open:typeof mark.open==='boolean'?mark.open:!explicitOpen};}catch(_){}
      return {id:'?',open:!explicitOpen};
    }
    function receiptToken(){
      let raw;
      try{raw=storage.getItem(key);}catch(_){return undefined;}
      try{return readStored(raw)?.token||raw;}catch(_){return raw;}
    }
    function receiptAccount(){
      let raw;
      try{raw=storage.getItem(key);}catch(_){return undefined;}
      try{return readStored(raw)?.account;}catch(_){return undefined;}
    }
    // A new id on each form sign-in (never on a renewal). An unreadable value is undefined.
    function readSignIn(){try{return storage.getItem(signInKey);}catch(_){return undefined;}}
    const requestState=()=>({...readLogoutMark(),token:receiptToken(),memoryToken:cache?.token,
      account:receiptAccount(),memoryAccount:cache?.account,signIn:readSignIn()});
    function sameRequest(start){
      const mark=readLogoutMark();
      return !mark.failed&&!start.failed&&mark.id===start.id&&mark.open===start.open
        &&cache?.token===start.memoryToken&&start.token!==undefined&&receiptToken()===start.token;
    }
    // Logout compares the session, not its tokens: a renewal of the same session (this
    // tab or another) changes the tokens but must still be logged out. Only a logout
    // or sign-in that moved the mark, a form sign-in since (a new sign-in id), or
    // another account in the receipt or memory means a newer session to keep.
    // A value that cannot be read, or is gone, counts as unchanged: the logout clears.
    function sameSession(start){
      const mark=readLogoutMark(),signIn=readSignIn();
      const another=(was,now)=>typeof was==='string'&&was!==''&&typeof now==='string'&&now!==''&&was!==now;
      return !mark.failed&&!start.failed&&mark.id===start.id&&mark.open===start.open
        &&!another(start.account,receiptAccount())&&!another(start.memoryAccount,cache?.account)
        &&!(typeof signIn==='string'&&signIn!==start.signIn);
    }
    function writeLogoutMark(id,open){
      try{storage.setItem(markKey,JSON.stringify({v:1,id,at:Date.now(),open}));}catch(_){return false;}
      const mark=readStoredLogoutMark();return !mark.failed&&mark.id===id&&mark.open===open;
    }
    const newMarkId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    const nativeMarkId=gen=>`mac:${gen}`;
    let nativeGeneration=typeof config.loggedOut==='boolean'&&Number.isSafeInteger(config.logoutGen)?config.logoutGen:0;
    let nativeFence=null;
    let nativeLogoutConfirmed=config.loggedOut===true&&nativeGeneration>0;
    let noCachedReceipt=false;
    if(nativeGeneration>0){
      const mark=readStoredLogoutMark();
      // A closed mark binds the Web receipt to this generation. If the Web writes
      // failed before a reload, only a verified grant from Swift can be taken.
      if(config.loggedOut||mark.open||mark.id!==nativeMarkId(nativeGeneration))nativeFence=nativeGeneration;
    }
    function readLogoutMark(){
      return nativeFence===null?readStoredLogoutMark():{id:nativeMarkId(nativeFence),open:true};
    }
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
      const raw=storage.getItem(key);
      let stored;try{stored=readStored(raw);}catch(_){/* Unreadable: overwrite as before. */}
      if(!fresh&&(raw===null||(stored&&typeof stored==='object'&&stored.account!==cache.account)
        ||(stored?.account===cache.account&&Number.isSafeInteger(stored.seq)&&stored.seq>cache.seq)))return;
      const adopted=adoptStoredDenial(raw);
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
    function persistDenial(reason){
      if(!cache)return;
      cache.denied=reason;
      try{persist();}catch(_){/* Retain the last signed grant. */}
    }
    function deny(reason,save=true){
      locked=true;
      state='renewal-required';
      error=reason;
      if(save)persistDenial(reason);
      changed();
      return false;
    }
    function denyCurrent(reason,start){
      const target=cache?.token;
      // Callers can ask for the edit decision before the receipt lock is granted.
      deny(reason,false);
      if(!cache)return false;
      return withReceiptLock(locks,()=>{
        if(cache?.token===target&&locked&&error===reason
          &&(start?start.token===target&&sameRequest(start):receiptToken()===target))persistDenial(reason);
        return false;
      });
    }
    // A confirmed denial (this device released, or the contract stopped) belongs to the
    // session the request started in, not to one token: a renewal of the same session
    // while the answer was on its way is stopped too. A logout, a form sign-in or
    // another account since then keeps the newer session. Memory stops at once, before
    // the receipt lock; the lock only decides whether the receipt records the denial
    // (persist keeps a newer same-account or another account's receipt as it is).
    function denyIfCurrent(reason,start){
      if(!sameSession(start))return false;
      deny(reason,false);
      if(!cache)return true;
      const target=cache.token;
      return withReceiptLock(locks,()=>{
        if(!sameSession(start))return false;
        if(cache?.token===target&&locked&&error===reason)persistDenial(reason);
        return true;
      });
    }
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
    async function accept(value,{restoring=false,nonce,logoutMark,carryTime=false,start,signIn=false}={}) {
      if(config.required!==true)return denyCurrent('license-unavailable');
      const m0=readLogoutMark(),given=typeof logoutMark==='string';
      const fence=nativeFence;
      if(fence!==null&&(value?.logoutGen!==fence||value.loggedOut!==false||(!nonce&&!carryTime)))return false;
      const storedMarkAtStart=fence===null?null:readStoredLogoutMark();
      // Logged out: a restored receipt (Web or the Mac cached one) or a direct call is not taken in.
      if(m0.open&&(restoring||!given))return false;
      const idStart=given?logoutMark:m0.id;
      const account=value?.account;
      if(!m0.open&&cache&&account===cache.account&&value?.token===cache.token&&claims&&!restoring){read();return !locked;}
      const checked=await verify(value?.token,{...config,device,account,nonce,minimumSequence:cache?.account===account?cache.seq:0});
      return withReceiptLock(locks,()=>acceptChecked(value,checked,
        {account,idStart,restoring,given,carryTime,start,fence,storedMarkAtStart,signIn}));
    }
    function acceptChecked(value,checked,{account,idStart,restoring,given,carryTime,start,fence,storedMarkAtStart,signIn}){
      const m1=readLogoutMark();
      if(nativeFence!==fence)return false;
      // The mark cannot be read now: nothing changes.
      if(m1.failed)return false;
      // A logout happened while this was waiting (even if a sign-in followed): drop
      // the late result. Memory goes only when it is itself from an older logout.
      if(m1.id!==idStart||(m1.open&&(restoring||!given))){if(cache&&memoryMark!==m1.id){forget();changed();}return false;}
      if(!checked.ok)return start&&!sameRequest(start)?false:deny('invalid-license');
      const c=checked.claims;
      if(!m1.open){
        let stored;
        try{stored=readStored();}catch(_){/* Retain the existing handling of unreadable receipts. */}
        if(stored?.account===account&&Number.isSafeInteger(stored.seq)&&stored.seq>c.seq)return false;
      }
      if(!restoring&&cache?.account===account&&c.seq<=cache.seq)return start&&!sameRequest(start)?false:deny('replay');
      // While the mark is open, an expired grant is not taken into memory.
      if(m1.open&&Math.max(wallNow(),c.iat)>=accessUntil(c))return false;
      const storedMark=fence===null?null:readStoredLogoutMark();
      if(storedMark&&!storedMark.failed&&!storedMarkAtStart.failed&&storedMark.id!==storedMarkAtStart.id)return false;
      // The memory and confirmation as they were, kept in case the mark cannot be read while lifting.
      const before={cache,claims,state,error,wall,elapsed,anchor,locked,memoryMark,confirmedAfter};
      if(take({...value,account},c,restoring,m1.id,carryTime===true)!==true)return false;
      if(fence!==null)return liftNativeLogoutMark(m1.id,storedMark);
      if(m1.open)return liftLogoutMark(m1.id,before);
      try{persist(true);}catch(_){return deny('storage');}
      // A form sign-in: a new sign-in id once its receipt is saved, so a slower logout
      // started before it keeps it. (A sign-in that closes an open mark moves the mark.)
      // Not written: that logout clears this sign-in too (fail closed).
      if(signIn===true){try{storage.setItem(signInKey,newMarkId());}catch(_){/* See above. */}}
      read();changed();return !locked;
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
        removeCancelledReceipt(written,mark);
        forget();changed();return false;
      }
      // Written: close the mark, then use what reading it back shows.
      if(written!==undefined)writeLogoutMark(id,false);
      const after=readLogoutMark();
      if(after.failed)return keep();
      if(after.id!==id){
        // Another logout: no editing on this result.
        removeCancelledReceipt(written,after);
        forget();changed();return false;
      }
      // Still open under the same id (not written, or not closed): this tab passed the
      // check after this logout and stays editable (confirmedAfter), as in L10.
      confirmedAfter=id;
      read();changed();return !locked;
    }
    function liftNativeLogoutMark(id,mark){
      read();if(locked){changed();return false;}
      // Close only after writing and confirming a fresh receipt under this generation.
      if((mark.id===id&&mark.open)||writeLogoutMark(id,true)){
        let written;
        try{written=persist(true,true);if(storage.getItem(key)!==written)written=undefined;}catch(_){written=undefined;}
        const current=readStoredLogoutMark();
        if(!current.failed&&current.id!==id){
          removeCancelledReceipt(written,current);
          forget();changed();return false;
        }
        if(written!==undefined&&!current.failed&&current.id===id&&current.open&&writeLogoutMark(id,false))nativeFence=null;
      }
      confirmedAfter=id;
      read();changed();return !locked;
    }
    function removeCancelledReceipt(written,mark){
      if(written===undefined||!mark.open)return;
      try{
        if(storage.getItem(key)!==written)return;
        const current=readStoredLogoutMark();
        if(!current.failed&&current.open&&current.id===mark.id)storage.removeItem(key);
      }catch(_){/* The open mark still stops every restore. */}
    }
    function forget(){cache=null;claims=null;locked=false;state=config.required?'unverified':'legacy';error='';confirmedAfter=null;}
    function clearReceipt(start,nativeId){
      const id=nativeId??newMarkId(),before=readStoredLogoutMark(),token=start?start.token:receiptToken();
      let marked=writeLogoutMark(id,true);
      forget();
      const interrupted=mark=>!mark.failed&&(marked?(mark.id!==id||!mark.open)
        :(mark.id!==before.id||mark.open!==before.open));
      // A replacement visible after opening the mark belongs to another operation.
      if((!marked&&interrupted(readStoredLogoutMark()))||(!start&&token!==undefined&&receiptToken()!==token)){
        changed();return {superseded:true};
      }
      let removed=false;
      try{storage.removeItem(key);removed=true;}catch(_){/* The open mark still prevents restore. */}
      if(interrupted(readStoredLogoutMark())){changed();return {superseded:true};}
      // A full storage may accept the mark once the receipt is gone.
      if(!marked)marked=writeLogoutMark(nativeId??newMarkId(),true);
      if(!start){try{removed=storage.getItem(key)===null;}catch(_){removed=false;}}
      changed();return {marked,removed};
    }
    async function restore(){
      // Roll-forward build with no trust at all (required:false, no issuer, no keys): never read a paid grant cached by an earlier required build; it stays on disk untouched.
      if(config.required!==true&&!config.issuer&&!Object.keys(config.keys||{}).length)return read();
      // Logged out on this device: no receipt is read or checked.
      const mark=readLogoutMark();if(mark.open)return read();
      let hadGrant=false;
      try{const raw=storage.getItem(key);hadGrant=Boolean(raw);noCachedReceipt=raw===null;if(raw){memoryMark=mark.id;cache=readStored(raw);await accept(cache,{restoring:true});}}
      catch(_){if(config.required||hadGrant||cache)await denyCurrent('invalid-license');}return read();
    }
    // A logout since the memory was taken drops the memory at once. Returns true
    // when this tab is now logged out by another tab.
    function dropIfLoggedOut(){
      const mark=readLogoutMark();
      if(!cache){if(mark.open&&!mark.failed)changed();return mark.open&&!mark.failed;}
      if(!loggedOutSinceMemory(mark))return false;
      forget();changed();return true;
    }
    return Object.freeze({read,device,accept,deny:denyCurrent,restore,requestState,denyIfCurrent,
      // Logout: mark the device as logged out (a new id), drop the memory and remove
      // the receipt. Success means the mark was written and read back.
      clear(start){
        return withReceiptLock(locks,()=>start&&!sameSession(start)?{superseded:true}:clearReceipt(start));
      },
      recordNativeLogout(gen,start){
        if(!Number.isSafeInteger(gen)||gen<=0)return;
        if(gen<nativeGeneration)return {superseded:true};
        // A document-start or direct logout is authoritative even before storage is available.
        if(!start)nativeGeneration=nativeFence=gen;
        return withReceiptLock(locks,()=>{
          if(gen<nativeGeneration||(start?!sameRequest(start):nativeFence!==gen))return {superseded:true};
          nativeGeneration=nativeFence=gen;
          nativeLogoutConfirmed=true;
          const id=nativeMarkId(gen),mark=readStoredLogoutMark();
          if(mark.id!==id||!mark.open)return clearReceipt(undefined,id);
          forget();changed();return {marked:true};
        });
      },
      // The mark as it stands now ({id,open}); renew passes its id back to accept.
      logoutMark:readLogoutMark,
      hasNoCachedReceipt:()=>noCachedReceipt,
      confirmedLogout(){
        if(nativeFence!==null&&nativeLogoutConfirmed)return true;
        const mark=readStoredLogoutMark({explicitOpen:true});
        return mark.open&&mark.id!=='?';
      },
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
      // closing (pagehide, hidden): the lock's callback may never run before the page
      // goes, so the time anchor is written at once, but only over the receipt of this
      // very grant (same account, token and sequence). The locked write follows as before.
      checkpoint({closing=false}={}){
        if(closing&&cache){
          try{
            const stored=readStored();
            if(stored?.account===cache.account&&stored.token===cache.token&&stored.seq===cache.seq)persist();
          }catch(_){/* The locked write below handles storage failures. */}
        }
        return withReceiptLock(locks,()=>{try{persist();}catch(_){deny('storage');}});
      },
      decision(){return {allowed:read().state==='licensed'||state==='legacy',reason:error||'license-required'};},
      remaining(){read();return claims&&!locked?Math.max(0,accessUntil(claims)-now()):null;},
      needsCheck(){return !!claims?.paymentIssue||!!(claims&&renewalGraceUntil(claims))||!claims||locked||read().state!=='licensed';},
      // A failed online request never replaces a valid monthly grant.
      networkFailure(start){
        if((!start||sameRequest(start))&&(!claims||read().state!=='licensed'))return denyCurrent('renewal-required',start);
      },
    });
  }
  const api=Object.freeze({PAST_DUE_GRACE_MS,RENEWAL_GRACE_MS,validPaymentIssue,paymentIssueFor,AUDIENCE,DEVICE,encode,decode,sign,verify,createAccess});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.GAMMA_LICENSE_MODEL=api;
})(typeof globalThis!=='undefined'?globalThis:this);

// Source: gamma-license-client.js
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
    // Provisional wording (owner choice B 2026-12-13; the copy itself is still 案).
    'billing-pending':'お支払いを確認しています。確認が済むまで閲覧のみです。確認後に編集できます。データはそのまま残ります。',
    // Provisional wording: the account binding failed and needs support (not a pending payment).
    'billing-problem':'お支払いの手続きに問題があります。閲覧と書き出しは使えます。データはそのまま残ります。support@stagesketch.app までお問い合わせください。',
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
    // whoami says the payment is still being confirmed: say so instead of a stopped contract.
    if(config.required===true&&(identity?.billingPending===true||identity?.billingProblem===true)&&identity.user&&!access?.decision().allowed
      &&lastError!==renewalRejected){lastError=identity.billingProblem===true?'billing-problem':'billing-pending';render();notifyChange();}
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
      let mode=0, savedAccount='', metadataRequest;
      let inputVersion=0, forgetPending=false;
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
      forgetPassword=button('保存したパスワードを消す',async()=>{
        if(forgetPassword.disabled||forgetPassword.hidden||!settingsVisible())return;
        forgetPending=true;metadataRequest=undefined;passwordStorageFailure='';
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
      user.el.addEventListener('input',()=>{inputVersion++;});
      pass.el.addEventListener('input',()=>{inputVersion++;});
      prepareSavedPasswordLogin=credentials=>{
        inputVersion++;
        if(credentials.pass)credentials.rememberPassword=remember.checked;
        passwordStorageFailure='';
      };
      renderSavedPassword=unavailable=>{
        const nextMode=!unavailable&&settingsVisible()?(login.hidden?1:2):0;
        if(nextMode!==mode){
          mode=nextMode;metadataRequest=undefined;
          remember.checked=false;pass.el.value='';setPasswordVisibility(false);
          if(mode)void refreshSavedPassword({prefill:mode===2});
          else {savedAccount='';passwordStorageFailure='';}
        }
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
        if(prepareSavedPasswordLogin&&error?.message==='saved-password-read')passwordStorageFailure='read';
        else {
          const native=typeof root.stageSketchBridge?.licenseRequest==='function';
          loginError=Object.hasOwn(loginErrors,error?.message)?error.message:(native?'authentication':'default');
        }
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
  root.GAMMA_LICENSE=Object.freeze({read,billingPending:()=>lastError==='billing-pending',billingProblem:()=>lastError==='billing-problem',decision:()=>access?.decision()||{allowed:!config.required},remaining:()=>access?.remaining()??null,needsCheck:()=>access?.needsCheck()??true,initialize,renew,observeIdentity,message,signInRequired,paymentRecovery,signedInAccount,mount});
  document.addEventListener('DOMContentLoaded',render,{once:true});
  // Logged out by another tab: the signed-in name goes too, so the login form shows.
  // After a form sign-in, only a logout placed later (a different mark id) does so.
  function loggedOutElsewhere(dropped){
    if(!dropped)return;
    if(loginMark!==undefined&&access?.logoutMark?.()?.id===loginMark)return;
    sessionUser='';loginMark=undefined;render();
  }
  root.addEventListener('focus',()=>{loggedOutElsewhere(access?.revisit?.());if(read().paymentIssue||read().paymentEnded)void renew({explicit:true});});
  root.addEventListener('pagehide',()=>access?.checkpoint({closing:true}));
  // A page restored from the back/forward cache missed storage events meanwhile.
  root.addEventListener('pageshow',event=>{if(event.persisted)loggedOutElsewhere(access?.revisit?.());});
  root.addEventListener('storage',event=>{
    // Unreadable setting: return before reading the event or localStorage.
    if(unreadable)return;
    if(event.storageArea===root.localStorage)loggedOutElsewhere(access?.storageChanged(event.key,event.newValue));
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)access?.checkpoint({closing:true});else {loggedOutElsewhere(access?.revisit?.());render();if(read().paymentIssue||read().paymentEnded)void renew({explicit:true});}});
  root.addEventListener('gamma-license-change',render);
})(globalThis);

})();
// END GENERATED MONTHLY LICENSE
