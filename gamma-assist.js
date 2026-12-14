/* Model context stays in memory; an optional local archive is separate from request history. */
(function(root) {
  'use strict';
  // Insert the approved SVG here later; an empty value omits the figure entirely.
  const ASSIST_FIGURE_SVG = '';
  const COLLAPSED_KEY = 'gamma.assist.collapsed';
  const STATES = ['idle','listening','thinking','talking','off'];
  function nativeSessionBridge() {
    const b = root.stageSketchBridge;
    return b && ['sessionConnect','sessionSend','sessionDisconnect','onSessionEvent'].every(k => typeof b[k] === 'function') ? b : null;
  }
  function isNative() {
    // Display gating only. Metadata never grants authentication or edit rights.
    return root.STAGE_RUNTIME?.isMac?.() === true || !!nativeSessionBridge();
  }
  // Mac consultation (owner decision 2026-11-13 Q1=A): Swift relays the licence login to the
  // Worker's existing /whoami and /assist/chat. Only the three fixed actions count as a transport;
  // metadata, the legacy session bridge or licenseRequest alone keep the consultation closed.
  function nativeAssistBridge() {
    const b = root.stageSketchBridge;
    return b && ['assistIdentity','assistChat','assistCancel'].every(k => typeof b[k] === 'function') ? b : null;
  }
  // The Mac app is paid-only: a licensed (not read-only) grant is required before asking Swift.
  function nativeLicensed() {
    try { return root.GAMMA_LICENSE?.read?.().state === 'licensed'; } catch { return false; }
  }
  function eligible(identity, native = false, nativeTransport = false) {
    const plan = root.GAMMA_EDITIONS?.normalizePlan(identity?.plan);
    return (!native || nativeTransport) && !!identity?.user && identity.state === 'active' && root.GAMMA_EDITIONS?.PLAN_RIGHTS[plan]?.assist === true;
  }
  // Mac transport failures are fixed codes from Swift; map them onto the page's status copy.
  function nativeStatusKey(code) {
    return {offline:'offline',authentication:'authExpired',license:'auth',stale:'auth'}[code] || 'unavailable';
  }
  // Mac: one relayed request. A transport error is reported, never re-sent (the Worker counts
  // before the model call). The page aborts at 25 s and asks Swift to cancel the same id.
  async function nativeChat(bridge, payload, signal) {
    if (root.navigator?.onLine === false) return {ok:false,status:0,data:{},native:'offline'};
    const id = crypto.randomUUID();
    const cancel = () => { try { bridge.assistCancel(id); } catch {} };
    signal?.addEventListener('abort', cancel, {once:true});
    try {
      const result = await bridge.assistChat(id, JSON.parse(JSON.stringify(payload)));
      if (signal?.aborted) return {ok:false,status:0,data:{},native:'cancelled'};
      if (!result || typeof result !== 'object' || typeof result.error === 'string' || !Number.isInteger(result.status))
        return {ok:false,status:0,data:{},native:typeof result?.error === 'string' ? result.error : 'unavailable'};
      const data = result.body && typeof result.body === 'object' && !Array.isArray(result.body) ? result.body : {};
      return {ok:result.status >= 200 && result.status < 300,status:result.status,data};
    } catch { return {ok:false,status:0,data:{},native:'unavailable'}; }
    finally { signal?.removeEventListener('abort', cancel); }
  }
  // P3A owns preview eligibility; require its active session and the independent OFF switch.
  function trialEligible() {
    return !isNative() && root.GAMMA_BROWSER_PREVIEW?.active === true
      && root.GAMMA_EDITIONS?.RELEASE_FEATURES.assistTrial === true
      && root.location?.origin === 'https://aratama-ship-it.github.io';
  }
  function assistTransport() {
    return trialEligible()
      ? {url:'https://app.stagesketch.app/assist/trial',credentials:'omit'}
      : {url:'/assist/chat',credentials:'same-origin'};
  }
  function requestHistory(history, text) {
    const messages = history.slice(-12).map(m => ({role:m.role,text:[...m.text].slice(0,400).join('')}));
    messages.push({role:'user',text});
    while (messages.reduce((n,m) => n+[...m.text].length,0) > 4000) messages.splice(0,2);
    return messages;
  }
  // Explicit scene-check snapshots only. Original IDs, notes, cues and the show body never leave here.
  const clip = (value, max) => [...String(value || '')].slice(0,max).join('');
  function buildSceneSnapshot(documentString, activeId, adjacent = 'both', target) {
    const project=JSON.parse(documentString).project;
    const scenes=project?.scenes;
    if(!Array.isArray(scenes))throw new Error('scene unavailable');
    const index=scenes.findIndex(s=>s.id===activeId && s.kind!=='section');
    if(index<0)throw new Error('scene unavailable');
    if(target&&(project.id!==target.showId||activeId!==target.sceneId||
      (scenes[index].adoptedSceneAlternativeLabel||'A案')!==target.label||clip(scenes[index].title,80)!==target.title))
      throw Error('targetChanged');
    const actual=scenes.filter(s=>s.kind!=='section');
    const pos=actual.indexOf(scenes[index]);
    const cast=new Map((project.cast||[]).map(p=>[p.id,p.name]));
    const identities=new Map();
    function compact(s,limit) {
      const pieces=Array.isArray(s.pieces)?s.pieces:[];
      const counts=Object.create(null),occurrences=new Map(),title=clip(s.title,80);
      if(pieces.length>100000)throw new Error('scene unavailable');
      for(const p of pieces) {
        if(typeof p.type!=='string'||!/^[a-z][a-z0-9_-]{0,39}$/.test(p.type))throw new Error('scene unavailable');
        counts[p.type]=(counts[p.type]||0)+1;
      }
      if(Object.keys(counts).length>120)throw new Error('scene unavailable');
      if(pieces.length>limit)return {title,pieces:[],counts,truncated:true};
      const list=pieces.map((p,i)=>{
        const identity=JSON.stringify([p.type,p.type==='performer'?(p.castId||p.originId||p.id):(p.originId||p.setId||p.id),
          !(p.castId||p.originId||p.id||p.setId)?s.id+':'+i:'']);
        const occurrence=occurrences.get(identity)||0;occurrences.set(identity,occurrence+1);
        const key=identity+':'+occurrence;
        if(!identities.has(key))identities.set(key,'p'+(identities.size+1));
        const row={k:identities.get(key),type:p.type};
        // Performer names come exclusively from cast, never an unrelated piece label.
        const name=clip(p.type==='performer'?cast.get(p.castId):p.name,40).trim();
        if(name)row.name=name;
        for(const axis of ['u','v']) {
          if(typeof p[axis]!=='number'||!Number.isFinite(p[axis])||p[axis]<-0.5||p[axis]>1.5)throw new Error('scene unavailable');
          row[axis]=Math.round(p[axis]*100)/100;
        }
        if(typeof p.facing==='number'&&Number.isFinite(p.facing))row.facing=p.facing;
        return row;
      });
      return {title,pieces:list};
    }
    const scene=compact(actual[pos],120);
    if(pos>0&&adjacent!=='next')scene.prev=compact(actual[pos-1],80);
    if(pos+1<actual.length&&adjacent!=='prev')scene.next=compact(actual[pos+1],80);
    function summarize(s) {
      if(!s||s.truncated)return;
      const counts=Object.create(null);
      for(const p of s.pieces)counts[p.type]=(counts[p.type]||0)+1;
      s.pieces=[];s.counts=counts;s.truncated=true;
    }
    // Retain the current positions longest; never silently drop individual pieces.
    for(const s of [scene.prev,scene.next,scene])if(JSON.stringify(scene).length>8000)summarize(s);
    if(JSON.stringify(scene).length>8000)throw new Error('scene unavailable');
    return scene;
  }
  function chatIntent(value, language) {
    const text=value.normalize('NFKC').trim().replace(/\s+/g,' ');
    if (language==='ja') {
      if (/^このシーン(?:の点検をしてください|を点検して(?:ください)?)[。.]?$/.test(text)) return 'check';
      if (/^点検のやり方を教えて(?:ください)?[。?]?$/.test(text)) return 'normal';
      if (/^この点検結果について、対処の案を教えて: /.test(text)) return 'normal'; // the panel's own Ask AI follow-up
      if (/点検|チェック/.test(text)) return 'clarify';
    }
    if (language==='en') {
      if (/^(?:please )?check this scene[.!]?$/i.test(text)) return 'check';
      if (/^how do i check a scene\??$/i.test(text)) return 'normal';
      if (/\b(?:check(?:s|ing|ed)?|inspect(?:ion|ing|ed|s)?)\b/i.test(text)) return 'clarify';
    }
    return 'normal';
  }
  function questionScene(payload, bridge, lightingSceneId) {
    if (payload.scene?.title) return payload.scene.title;
    try {
      if (lightingSceneId) {
        const title = bridge?.sceneOverviewById?.(lightingSceneId)?.name;
        if (title) return title;
      }
      return payload.context?.sceneTitle || bridge?.sceneOverviewById?.(bridge?.getActiveSceneId?.())?.name || '';
    } catch {
      return payload.context?.sceneTitle || '';
    }
  }
  function buildEditSnapshot(context, title = context?.title, target) {
    if (!context?.editable || !Array.isArray(context.pieces) || context.pieces.length>80) throw Error('blocked');
    if(target&&(context.projectId!==target.showId||context.sceneId!==target.sceneId||context.alternativeId!==target.id||
      clip(context.title,80)!==target.title))throw Error('targetChanged');
    const expected=Object.fromEntries(['projectId','sceneId','alternativeId','generation','basis'].map(k=>[k,context[k]]));
    const cast=new Map(context.cast.map(p=>[p.castId,p.name])),sets=new Map(context.sets.map(p=>[p.setId,p.name]));
    const scene={title:clip(title,80),pieces:context.pieces.map((p,i)=>{
      const name=clip(p.castId?cast.get(p.castId):sets.get(p.setId)||p.name,40);
      return {k:'p'+(i+1),type:p.type,...(name?{name}:{}),u:Math.round(p.u*100)/100,v:Math.round(p.v*100)/100,...(Number.isFinite(p.facing)?{facing:p.facing}:{})};
    })};
    if(JSON.stringify(scene).length>8000)throw Error('scene too large');
    const edit={cast:context.cast.map(p=>({name:clip(p.name,40)})),sets:context.sets.map(p=>({name:clip(p.name,40),kind:p.kind}))};
    return {expected,scene,edit,bindings:context.pieces.map(p=>({pieceId:p.id,name:p.castId?cast.get(p.castId):sets.get(p.setId)||p.name})),cast:context.cast,sets:context.sets};
  }
  function planTarget(context,mode) {
    if(!context?.showId||!context.sceneId)return null;
    const data=context.data;
    const id=data?(mode==='check'?data.adoptedId:context.currentId):null;
    const item=id&&Array.isArray(data?.items)?data.items.find(row=>row?.id===id):null;
    if(data&&!item)return null;
    return {showId:context.showId,sceneId:context.sceneId,id,label:item?.label||'A案',title:clip(context.title,80)};
  }
  function resolveEditOps(ops, draft) {
    if(!Array.isArray(ops)||!ops.length||ops.length>80)throw Error('invalid ops');
    return ops.map(op=>{
      if(!op||!['place','move','face','remove'].includes(op.op))throw Error('unsupported');
      const allowed=op.op==='place'?['op','name','setName','u','v','facing']:op.op==='move'?['op','k','u','v']:op.op==='face'?['op','k','facing']:['op','k'];
      if(Object.keys(op).some(k=>!allowed.includes(k)))throw Error('invalid ops');
      if(['place','move'].includes(op.op)&&(![op.u,op.v].every(n=>typeof n==='number'&&Number.isFinite(n))||op.u<-.5||op.u>1.5||op.v<-.5||op.v>1))throw Error('invalid position');
      if((op.op==='face'||Object.hasOwn(op,'facing'))&&(typeof op.facing!=='number'||!Number.isFinite(op.facing)||op.facing<0||op.facing>359))throw Error('invalid facing');
      if(op.op==='place') {
        const cast=Object.hasOwn(op,'name');if(cast===Object.hasOwn(op,'setName'))throw Error('ambiguous');
        const found=(cast?draft.cast:draft.sets).filter(p=>p.name===(cast?op.name:op.setName));
        if(found.length!==1||found[0].kind==='light'||found[0].kind==='route')throw Error('unknown name');
        return {op:'place',ref:cast?{castId:found[0].castId}:{setId:found[0].setId},u:op.u,v:op.v,...(Object.hasOwn(op,'facing')?{facing:op.facing}:{})};
      }
      if(typeof op.k!=='string'||!/^p[1-9]\d*$/.test(op.k))throw Error('unknown piece');
      const binding=draft.bindings[Number(op.k.slice(1))-1];if(!binding)throw Error('unknown piece');
      return {op:op.op,pieceId:binding.pieceId,...(op.op==='move'?{u:op.u,v:op.v}:op.op==='face'?{facing:op.facing}:{})};
    });
  }
  // γ facing: 0 faces the house, 90 上手 (stage left), 180 upstage, 270 下手 (stage right).
  const facingWord=(d,t)=>[
    ['faceHouse'],['faceHouse','stageLeft'],['stageLeft'],['backStage','stageLeft'],
    ['faceBack'],['backStage','stageRight'],['stageRight'],['faceHouse','stageRight']
  ][Math.round((((d%360)+360)%360)/45)%8].map(key=>t(key)).join(' / ');
  function editOpText(op,draft,t) {
    const name=op.op==='place'?(op.name||op.setName):(draft.bindings[Number(op.k.slice(1))-1]?.name||op.k);
    if(op.op==='remove')return t('opRemove',{name});
    if(op.op==='face')return t('opFace',{name,n:op.facing,dir:facingWord(op.facing,t)});
    const side=t(op.u<.4?'stageRight':op.u>.6?'stageLeft':'center'),depth=t(op.v<.4?'backStage':op.v>.6?'frontStage':'middleStage');
    return t(op.op==='place'?'opPlace':'opMove',{name,where:t('position',{side,depth,x:Math.round(op.u*100),y:Math.round(op.v*100)})})+(Object.hasOwn(op,'facing')?' '+t('opFace',{name,n:op.facing,dir:facingWord(op.facing,t)}):'');
  }
  function buildLightingSnapshot(c, owner) {
    if(!c?.ready||c.fixtures.length>256||c.performers.length>80)throw Error('blocked');
    const single=c.light2?.scope==='single';
    const lighting={...(!single?{simple:{available:c.simple.available,...(c.simple.reason?{reason:c.simple.reason}:{}),presets:c.simple.presets.map(p=>({id:p.id,spots:p.spots}))}}:{}),
      fixtures:c.fixtures.map((f,i)=>({k:'f'+(i+1),name:clip(f.name,40),type:clip(f.type,40),mount:clip(Object.entries(f.mount||{}).filter(([k])=>['type','side','u','v','h','ahead'].includes(k)).map(([k,v])=>k+':'+v).join(' '),200),fixed:f.fixed,level:f.level,color:f.color})),
      performers:c.performers.map((p,i)=>({k:'p'+(i+1),name:clip(p.name,40),u:Math.round(p.u*100)/100,v:Math.round(p.v*100)/100}))};
    if(c.light2){
      lighting.v2={scope:c.light2.scope,layers:c.light2.layers.map((l,i)=>({k:'l'+(i+1),name:clip(l.name,40),function:l.function,level:l.level,color:l.color,adjusted:l.adjusted})),
        cues:c.light2.cues.map((q,i)=>({k:'q'+(i+1),no:clip(q.no,30),name:clip(q.name,80),scene:clip(q.scene,80),timing:Object.fromEntries(Object.entries(q.timing).filter(([k])=>['fadeInSec','fadeOutSec','delayInSec','delayOutSec'].includes(k)))})),
        current:c.cueId?'q'+(c.light2.cues.findIndex(q=>q.id===c.cueId&&q.sceneId===c.sceneId)+1):null};
    }
    if(JSON.stringify(lighting).length>(c.light2?48000:24000))throw Error('too-large');
    return {lighting,context:c,owner};
  }
  function resolveLightingOps(ops,draft) {
    if(!Array.isArray(ops)||!ops.length||ops.length>80)throw Error('invalid');
    const target=x=>{
      if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==1)throw Error('target');
      if(Object.hasOwn(x,'place')&&['left','center','right','back','front'].includes(x.place))return {place:x.place};
      const p=draft.lighting.performers.find(p=>p.k===x.person),index=draft.lighting.performers.indexOf(p);
      if(!p||Object.keys(x)[0]!=='person')throw Error('person');return {personId:draft.context.performers[index].id};
    };
    if(ops[0]?.op==='preset') {
      const op=ops[0];if(ops.length!==1||Object.keys(op).some(k=>!['op','presetId','targets','color','level','sizeM','fadeSec'].includes(k))||!Array.isArray(op.targets))throw Error('invalid');
      return {kind:'simple',input:{...Object.fromEntries(Object.entries(op).filter(([k])=>!['op','targets'].includes(k))),targets:op.targets.map(target)}};
    }
    return {kind:'detail',input:{ops:ops.map(op=>{
      if(!op||op.op!=='set'||Object.keys(op).some(k=>!['op','fixture','level','color','aim'].includes(k)))throw Error('invalid');
      const f=draft.lighting.fixtures.find(f=>f.k===op.fixture),i=draft.lighting.fixtures.indexOf(f);if(!f)throw Error('fixture');
      return {fid:draft.context.fixtures[i].fid,...(Object.hasOwn(op,'level')?{level:op.level}:{}),...(Object.hasOwn(op,'color')?{color:op.color}:{}),...(Object.hasOwn(op,'aim')?{aim:target(op.aim)}:{})};
    })}};
  }
  function resolveLight2Op(ops,draft){
    if(!draft.lighting.v2||!Array.isArray(ops)||ops.length!==1)throw Error('invalid');
    const op=ops[0],own=(o,fields)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>fields.includes(k));
    if(draft.lighting.v2.scope==='single'&&op?.op!=='one')throw Error('scope');
    if(op?.op==='layer'&&own(op,['op','layer','function','level','color'])){
      const i=draft.lighting.v2.layers.findIndex(l=>l.k===op.layer);if(i<0)throw Error('layer');
      return {kind:'layer',id:draft.context.light2.layers[i].id,function:op.function,...(Object.hasOwn(op,'level')?{level:op.level}:{}),...(Object.hasOwn(op,'color')?{color:op.color}:{})};
    }
    if(op?.op==='one'&&own(op,['op','fixture','level','color'])){
      const i=draft.lighting.fixtures.findIndex(f=>f.k===op.fixture);if(i<0)throw Error('fixture');
      return {kind:'detail',fid:draft.context.fixtures[i].fid,...(Object.hasOwn(op,'level')?{level:op.level}:{}),...(Object.hasOwn(op,'color')?{color:op.color}:{})};
    }
    if(op?.op==='cues'&&own(op,['op','cues','prefix','start','fadeInSec','fadeOutSec'])&&Array.isArray(op.cues))return {kind:'cues',ids:op.cues.map(k=>{const i=draft.lighting.v2.cues.findIndex(q=>q.k===k);if(i<0)throw Error('cue');return draft.context.light2.cues[i].id;}),...Object.fromEntries(Object.entries(op).filter(([k])=>!['op','cues'].includes(k)))};
    throw Error('invalid');
  }
  function referenceHref(ref) {
    if (ref.kind === 'manual' && /^manual-gamma\/index\.html\?lang=(ja|en)#[A-Za-z0-9_%.-]+$/.test(ref.href || '')) return root?.GAMMA_MANUAL_SCOPE ? root.GAMMA_MANUAL_SCOPE.withEdition(ref.href) : ref.href;
    if (ref.kind === 'work') {
      try { const url = new URL(ref.href); if (['http:','https:'].includes(url.protocol)) return url.href; } catch {}
    }
    return '';
  }
  // Only a single terminal marker can trigger navigation. All marker-looking strings
  // disappear from the displayed reply and subsequent history, including malformed ones.
  function splitGuidance(text, refs) {
    const marks=[...text.matchAll(/\[GO:[^\]\n]*\]/g)];
    const tag=marks.length===1&&/(?:^|\n)[ \t]*\[GO:(N[1-3])\][ \t]*$/.exec(text.trimEnd())?.[1];
    const matches=tag&&Array.isArray(refs)?refs.filter(r=>r?.kind==='nav'&&r.tag===tag):[];
    const destination=matches.length===1?decodeDestination(matches[0].id):null;
    const hidden=destination?.tab==='rehearsal'&&root?.GAMMA_EDITIONS?.RELEASE_FEATURES?.rehearsal===false;
    return {text:text.replace(/\[GO:[^\]\n]*\]/g,'').trim(),destination:hidden?null:destination};
  }
  function opsRejectionText(data, request, t) {
    if (data.ops?.length || !data.rejected?.length) return '';
    const reasons = data.rejected.map(item => item?.reason);
    if (!request.selected?.length && reasons.includes('selected-scope-required')) return t('opsNoSelection');
    if (reasons.includes('facing-unavailable')) return t('opsFacingUnavailable');
    return '';
  }
  function decodeDestination(id) {
    if(typeof id!=='string')return null;
    const m=/^(stage|light-design):(normal|venue-setup|light-placement|light-design|script|3d|run-of-show|rehearsal):(id|panel|field):([a-zA-Z0-9_-]+)$/.exec(id);
    if(!m)return null;
    const [,doc,tab,kind,key]=m;
    if(doc==='light-design'&&(tab!=='light-design'||kind==='panel')||doc==='stage'&&kind==='field')return null;
    if(kind==='field'&&!['level','colour','aim','beam','gobo','shutter'].includes(key))return null;
    return {doc,tab,kind,key,selector:kind==='field'?`#insp [data-assist-field="${key}"]`:kind==='panel'?`section.stage-panel[data-panel="${key}"]`:'#'+key};
  }
  const model = {isNative, nativeAssistBridge, nativeLicensed, nativeStatusKey, nativeChat, eligible, trialEligible, assistTransport, requestHistory, referenceHref, splitGuidance, opsRejectionText, decodeDestination, buildSceneSnapshot, questionScene, buildEditSnapshot, planTarget, facingWord, resolveEditOps, editOpText, buildLightingSnapshot, resolveLightingOps, resolveLight2Op};
  if (typeof module !== 'undefined' && module.exports) module.exports = model;
  if (!root.document) return;
  const panel = document.querySelector('[data-panel="assist"]');
  if (!panel) return;
  let waitingForGrid, placementObserver, panelRemoved = false;
  function removePanel() {
    panelRemoved = true;
    waitingForGrid?.disconnect();
    placementObserver?.disconnect();
    panel.remove();
  }
  // Hide before any asynchronous work, including on Mac and static Pages.
  panel.hidden = true;
  panel.dataset.assistAvailable = 'false';
  // A Mac without the fixed relay (current distribution, older shells, metadata only) stays closed.
  const nativeBridge = isNative() ? nativeAssistBridge() : null;
  if (isNative() && !nativeBridge) { removePanel(); return; }
  // Stage edits and lighting drafts reopen on Mac only after the relay identity is confirmed below.
  let nativeActive = false;
  // A second evaluation of this file must not throw on the fixed flag; it closes its own copy instead.
  if (nativeBridge && Object.hasOwn(root,'GAMMA_ASSIST_NATIVE')) { removePanel(); return; }
  if (nativeBridge) Object.defineProperty(root,'GAMMA_ASSIST_NATIVE',{value:Object.freeze({active:() => nativeActive && !panelRemoved}),configurable:false,writable:false});
  let nativeUser = '';
  function closeNativeIdentity() { nativeActive=false; removePanel(); }
  // A licence change (sign-in to another account, sign-out) re-asks Swift; any other user closes the panel.
  if (nativeBridge) root.addEventListener?.('gamma-license-change',async()=>{
    if (!nativeActive || panelRemoved) return;
    try {
      const result=await nativeBridge.assistIdentity();
      if (result?.error==='authentication' || typeof result?.error!=='string' && result?.user!==nativeUser) closeNativeIdentity();
    } catch {}
  });
  const trial = trialEligible();
  const modeGroups = [
    ['inspect', [['batchCheck','guide.batchLabel'],['ops','ops'],['light2','light2.button']]],
    ['draft', [['draft','draft'],['lighting','lighting'],['docs','docs.title'],['pairSend','pair.button']]],
    ['research', [['help','quick.help']]]
  ];
  const helpRow = ([key,label]) => `<li><strong data-assist-text="${label}"></strong> <span data-assist-text="guide.${key}"></span></li>`;
  panel.innerHTML = `<div id="assist-panel-body" class="stage-panel-body">
              <section id="assist-panel-help" class="assist-help" aria-labelledby="assist-panel-help-title" hidden>
                <h3 id="assist-panel-help-title" data-assist-text="guide.title"></h3>
                <p data-assist-text="guide.privacy"></p>
                <ul>${[['normal','guide.askLabel'],['check','guide.checkLabel'],['pairReal','pair.realButton']].map(helpRow).join('')}</ul>
                ${modeGroups.map(([group,modes])=>`<details><summary data-assist-text="menu.${group}"></summary><ul>${modes.map(helpRow).join('')}${group==='research'?helpRow(['settings','history.settings']):''}</ul></details>`).join('')}
              </section>
              <form class="assist-form" data-assist="form" autocomplete="off">
                <textarea data-assist="input" rows="3" maxlength="400" autocomplete="off" aria-describedby="assist-normal-notice" data-1p-ignore></textarea>
                <p id="assist-normal-notice" class="assist-notice" data-assist-text="sendNotice"></p>
                <div class="assist-actions">
                  <button class="assist-send" data-assist="send" type="submit" data-assist-text="send" aria-describedby="assist-normal-notice" disabled></button>
                  <label class="assist-context"><input type="checkbox" data-assist="context"><span data-assist-text="context"></span></label>
                </div>
                <section class="assist-confirm assist-check-confirm" data-assist="checkConfirmation" aria-labelledby="assist-check-title" hidden>
                  <strong id="assist-check-title" data-assist-text="checkReview.title"></strong>
                  <p data-assist-text="checkReview.scope"></p>
                  <ul data-assist="checkSummary"></ul>
                  <p data-assist-text="checkReview.readOnly"></p>
                  <div class="assist-scene-actions">
                    <button class="assist-draft" data-assist="confirmCheck" type="button" data-assist-text="checkReview.send"></button>
                    <button class="assist-draft" data-assist="cancelCheck" type="button" data-assist-text="checkReview.back"></button>
                  </div>
                </section>
                <p class="assist-status" data-assist="status" role="status"></p>
              </form>
              <div class="assist-primary" data-assist="primary"></div>
              <details class="assist-menu" data-assist="otherModes">
                <summary><span data-assist-text="menu.more"></span></summary>
                <div class="assist-menu-groups">
                  ${modeGroups.map(([group,modes])=>`<div class="assist-menu-group" role="group" aria-labelledby="assist-menu-${group}">
                    <p id="assist-menu-${group}" class="assist-notice" data-assist-text="menu.${group}"></p>
                    ${modes.map(([key,label])=>`<button class="assist-draft" type="button" data-assist-choice="${key}" data-assist-text="${label}" aria-controls="assist-operation-${key}" aria-pressed="false" hidden></button>`).join('')}
                  </div>`).join('')}
                </div>
                <div class="assist-operations" data-assist="operations" hidden>
                  ${modeGroups.flatMap(([,modes])=>modes.map(([key])=>`<div id="assist-operation-${key}" class="assist-operation" hidden></div>`)).join('')}
                </div>
              </details>
              <div class="assist-scene-actions" data-assist="modes" hidden>
                <button class="assist-draft" data-assist="draft" type="button" data-assist-text="draft" aria-describedby="assist-draft-reason assist-draft-target"></button>
                <button class="assist-draft" data-assist="lighting" type="button" data-assist-text="lighting" aria-describedby="assist-light-reason"></button>
              </div>
              <div hidden>
                <p id="assist-light-reason" class="assist-notice" data-assist="lightReason"></p>
                <p id="assist-draft-reason" class="assist-notice" data-assist="draftReason"></p>
                <p id="assist-draft-target" class="assist-notice assist-target" data-assist="draftTarget" hidden></p>
                <p id="assist-light2-target" class="assist-notice assist-target" data-assist="light2Target" hidden></p>
              </div>
              <div class="assist-figure" data-assist="figure" aria-hidden="true"></div>
              <div class="assist-log" data-assist="log" role="log" aria-live="polite"></div>
              <div class="assist-footer" data-assist="footer">
                <span class="assist-remaining" data-assist="remaining"></span>
                <div data-assist="settings"></div>
                <div class="assist-trial-label">
                  <span class="assist-badge" data-assist-text="badge"></span>
                  <p class="assist-notice" data-assist-text="trialNotice"></p>
                </div>
              </div>
            </div>`;
  const style = document.createElement("link"); style.rel="stylesheet"; style.href="gamma-assist.css?v=20261214-v0425"; document.head.append(style);
  const $ = key => panel.querySelector('[data-assist="'+key+'"]');
  const light2Button=document.createElement('button');light2Button.type='button';light2Button.className='assist-draft';
  light2Button.dataset.assist='light2';light2Button.disabled=true;
  const light2Label=document.createTextNode('');light2Button.append(light2Label);
  light2Button.setAttribute('aria-describedby','assist-light2-reason assist-light2-target');$('lighting').after(light2Button);
  const light2Reason=document.createElement('p');light2Reason.id='assist-light2-reason';light2Reason.className='assist-notice';$('lightReason').after(light2Reason);
  const light2ScopeLabel=document.createElement('label');light2ScopeLabel.className='assist-context';
  const scopeText=document.createElement('span');scopeText.dataset.assistText='light2.scope';
  const light2Scope=document.createElement('select');light2Scope.className='assist-back';light2Scope.dataset.assist='light2Scope';
  for(const [value,key]of [['scene','light2.scopeScene'],['show','light2.scopeShow'],['single','lightScope.scopeSingle']]){const option=document.createElement('option');option.value=value;option.dataset.assistText=key;light2Scope.append(option);}
  light2ScopeLabel.append(scopeText,light2Scope);light2Reason.before(light2ScopeLabel);


  // The supplied SVG style is global in an HTML document; its equivalent is
  // scoped to .assist-character in CSS so existing stage vectors are unaffected.
  const figure = $('figure');
  if (ASSIST_FIGURE_SVG) figure.innerHTML = ASSIST_FIGURE_SVG.replace(/<style>[\s\S]*?<\/style>/g, '');
  else figure.remove();
  const trialPaid = document.createElement('p');
  trialPaid.className='assist-notice'; trialPaid.dataset.assist='trialPaid'; trialPaid.hidden=true;
  if (trial) $('footer').append(trialPaid);
  const svg = figure.querySelector('svg');
  svg?.classList.add('assist-character');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let state = 'idle', elapsed = 0, timer = null, inView = false, busy = false, ended = false, talkTimer = null;
  let pendingDraft = null, editAllowed = false, quick = null, archive = null, batch = null, docs = null;
  let pair = null, pairAllowed = false;
  const targets={draft:null};
  let pendingCheck=null, composing=false;
  let singlePicker=null, light2Target=null;
  let history = [], remaining = null, statusKey = '', seconds = 0;
  const lang = () => document.documentElement.lang || 'ja';
  const t = (key, values = {}) => {
    const text = root.SHOSAI_I18N_PACKS?.[lang()]?.text?.['assist.'+key]
      || root.SHOSAI_I18N_PACKS?.en?.text?.['assist.'+key] || '';
    return text.replace(/\{(\w+)\}/g, (_,k) => values[k] ?? '');
  };
  // Mounts keep their controls and request handlers. Menu choices only reveal them.
  const choices = new Map([...panel.querySelectorAll('[data-assist-choice]')].map(choice=>[choice.dataset.assistChoice,{
    choice, slot:panel.querySelector('#'+choice.getAttribute('aria-controls')), control:null,
  }]));
  const find = selector => panel.querySelector(selector);
  const quickControl = key => find(`[data-assist-quick="${key}"]`);
  let selectedMode = '';
  function place(node, host, before = null) {
    if (node && node.parentNode !== host) host.insertBefore(node,before);
  }
  function organizeModes() {
    const primary=$('primary');
    place($('pairStatus'),primary);
    place($('pairReal'),primary,primary.firstChild);
    place(find('.assist-history'),$('settings'));
    const notes = {
      ops:[$('opsReason')],
      light2:[light2ScopeLabel,light2Reason,$('light2Target')],
      draft:[$('draftReason'),$('draftTarget')], lighting:[$('lightReason')],
    };
    for (const [key,entry] of choices) {
      entry.control = key==='batchCheck' ? find('.assist-batch') : key==='docs' ? find('.assist-docs') : $(key) || quickControl(key);
      for (const node of notes[key] || []) place(node,entry.slot);
      place(entry.control,entry.slot);
    }
    // A single existing explanation is shared by the quick operations.
    place(find('#assist-quick-notice'),$('operations'));
    refreshModeChoices();
  }
  function refreshModeChoices() {
    for (const [key,{choice,slot,control}] of choices) {
      const available=!!control && !control.hidden;
      if (!available && selectedMode===key) selectedMode='';
      const active=available && selectedMode===key;
      choice.hidden=!available;
      if (choice.getAttribute('aria-pressed')!==String(active)) choice.setAttribute('aria-pressed',String(active));
      slot.hidden=!active;
      if (key==='docs' && control && control.open!==active) control.open=active;
    }
    $('operations').hidden=!selectedMode;
    const note=find('#assist-quick-notice');
    if (note) note.hidden=!quickControl(selectedMode);
  }
  $('otherModes').addEventListener('click',event=>{
    const choice=event.target.closest('[data-assist-choice]');
    if (!choice || choice.hidden) return;
    openMode(choice.dataset.assistChoice);
  });
  function openMode(key) {
    if (!choices.get(key)?.control) return;
    $('otherModes').open=true;
    selectedMode=key;
    refreshModeChoices();
  }
  // Keep the batch disclosure beside its controls when they are used.
  function showBatchNotice(show) {
    for (const selector of ['#assist-batch-notice','[data-assist-text="batch.summaryNotice"]']) {
      const note=find(selector);
      if (note) note.hidden=!show;
    }
  }
  for(const name of ['focusin','pointerover','click'])panel.addEventListener(name,event=>{
    if (event.target.closest('.assist-batch-bar')) showBatchNotice(true);
    else if (event.target.closest('.assist-form,.assist-menu,.assist-operations,[data-assist="pairReal"]')) showBatchNotice(false);
  },true);
  // A small part of the conversation remains reachable when the normal workspace
  // (and its independent consultation panel) is hidden by a destination tab.
  const guide=document.createElement('aside');guide.className='assist-guide';guide.hidden=true;
  const guideText=document.createElement('p');guideText.setAttribute('role','status');
  const guideChanges=document.createElement('div');guideChanges.className='assist-light-changes';
  const back=document.createElement('button');back.type='button';back.className='assist-back';back.dataset.assist='back'; // v0.3.97: N3 reuses .assist-back as a button style, so the guide's return control carries its own hook
  guide.append(guideText,guideChanges,back);document.body.append(guide);
  let guidance=null, guideKey='', guideValues={};
  function guideLabel(){guide.setAttribute('aria-label',t('guide'));guideText.textContent=t(guideKey,guideValues);back.textContent=t('back');}
  const tabs=()=>[...document.querySelectorAll('#stage-workspace-tabs button')];
  const tabOf=mode=>tabs().find(b=>(b.dataset.stageWorkspaceMode||b.dataset.stageWorkspaceLaunch)===mode);
  // Workspace tabs are role=tab: gamma-workspace.js removes aria-pressed and sets aria-selected
  // with the is-active class. Accept any of them so the guide sees the switch.
  const tabActive=b=>b.classList.contains('is-active')||b.getAttribute('aria-selected')==='true'||b.getAttribute('aria-pressed')==='true';
  const currentTab=()=>tabs().find(tabActive);
  function stopGuidance(hide=true){
    if(guidance){guidance.abort.abort();clearTimeout(guidance.watchTimer);guidance.observer?.disconnect();cancelAnimationFrame(guidance.raf);guidance.ring?.remove();}
    guidance=null;
    singlePicker=null;
    if(hide){guide.hidden=true;guideKey='';guideChanges.replaceChildren();guide.classList.remove('has-lighting');}
  }
  back.addEventListener('click',()=>{const original=guidance?.original;stopGuidance();if(original?.isConnected&&!original.disabled&&currentTab()!==original)original.click();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopGuidance();});
  // A manual tab change ends the guide; it must never jump back later when an iframe loads.
  document.querySelector('#stage-workspace-tabs')?.addEventListener('click',event=>{
    if(guidance&&!guidance.switching&&event.isTrusted&&event.target.closest('button'))stopGuidance();
  });
  const onScreen=el=>{
    if(!el?.isConnected||el.closest('[hidden]'))return false;
    const s=el.ownerDocument.defaultView.getComputedStyle(el),r=el.getBoundingClientRect();
    return s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0;
  };
  async function until(check,run,ms=8000){
    const end=performance.now()+ms;
    do {if(guidance!==run||run.abort.signal.aborted||document.hidden)return false;if(check())return true;await new Promise(r=>setTimeout(r,50));}while(performance.now()<end);
    return false;
  }
  function lightOpen(el){
    // Opening only: details and the existing folded subsection headings.
    for(let p=el;p&&p!==el.ownerDocument.body;p=p.parentElement){
      if(p.tagName==='DETAILS')p.open=true;
      if(p.matches('.sub.folded'))p.querySelector(':scope > .ptitle')?.click();
    }
  }
  function showRing(target,frame,run){
    if(guidance!==run)return;
    run.ring?.remove();cancelAnimationFrame(run.raf);
    target.scrollIntoView({block:'center',inline:'nearest',behavior:'auto'});
    const ring=document.createElement('div');ring.className='assist-guide-ring';ring.setAttribute('aria-hidden','true');document.body.append(ring);run.ring=ring;
    ring.dataset.destination=run.destination.id||[run.destination.doc,run.destination.tab,run.destination.kind,run.destination.key].join(':');
    const start=performance.now();
    const position=()=>{
      if(guidance!==run||document.hidden)return;
      // A panel that was just opened can take a frame or two to lay out; wait briefly before giving up.
      if(!onScreen(target)||frame&&!onScreen(frame)){if(performance.now()-start<1500){ring.style.opacity='0';run.raf=requestAnimationFrame(position);return;}ring.remove();run.ring=null;return;}
      if(performance.now()-start>=4000){ring.remove();run.ring=null;return;}
      const r=target.getBoundingClientRect();let x=r.left,y=r.top,w=r.width,h=r.height;
      if(frame){const f=frame.getBoundingClientRect(),sx=f.width/frame.offsetWidth,sy=f.height/frame.offsetHeight;x=f.left+(frame.clientLeft+r.left)*sx;y=f.top+(frame.clientTop+r.top)*sy;w*=sx;h*=sy;}
      const width=Math.max(44,w+12),height=Math.max(44,h+12);
      Object.assign(ring.style,{left:(x+w/2-width/2)+'px',top:(y+h/2-height/2)+'px',width:width+'px',height:height+'px'});
      ring.style.opacity=reduced.matches?'1':String(Math.min(1,(4000-(performance.now()-start))/600));
      run.raf=requestAnimationFrame(position);
    };position();
  }
  async function startGuidance(destination,{reviewScene}={}){
    if(destination.tab==='rehearsal'&&root.GAMMA_EDITIONS?.RELEASE_FEATURES?.rehearsal===false)return;
    stopGuidance();
    const button=tabOf(destination.tab),original=currentTab();
    if(!button||button.disabled||!onScreen(button))return;
    const run={destination,original,abort:new AbortController(),switching:true};guidance=run;
    guide.hidden=false;guideKey='opening';guideValues={};guideLabel();
    if(button!==original)button.click();run.switching=false;
    // The light tab may still be waiting for its lazy assets after the click.
    const timeout=reviewScene?25000:undefined;
    try {
      if(!await until(()=>tabActive(button),run,timeout)){
        if(guidance===run){
          if(!reviewScene)stopGuidance();
          else {guideKey='lightBlocked';guideLabel();}
        }
        return;
      }
      // Only say the tab was opened when it actually changed.
      if(button!==original){guideKey='opened';guideValues={name:button.textContent.trim()};guideLabel();}
      if(destination.doc==='stage'){
        // The workspace was opened above. Do not toggle an already-open tab a second
        // time (especially 3D), and keep the return control alive for tab-only guides.
        if(document.querySelector(destination.selector)===button){showRing(button,null,run);return;}
        let target=await root.GAMMA_FEATURE_SEARCH?.reveal(destination.selector,{signal:run.abort.signal});
        // reveal opens the route but can stop when the opened panel sits below the column's fold:
        // gamma-ui H-10 keeps off-screen panel bodies inert. Bring it to the centre and wait for release.
        if(!target&&guidance===run){
          const el=document.querySelector(destination.selector);
          const body=el?.matches('section.stage-panel')?(el.querySelector('.stage-panel-body')||el):el;
          if(body&&!body.closest('[hidden]')){body.scrollIntoView({block:'center',inline:'nearest',behavior:'auto'});
            if(await until(()=>onScreen(body)&&!body.closest('[inert]'),run,2000))target=body;}
        }
        if(target&&guidance===run){showRing(target,null,run);guideKey='located';guideValues={name:target.getAttribute('aria-label')||target.closest('[data-title]')?.dataset.title||button.textContent.trim()};guideLabel();}
        else if(guidance===run&&button===original)stopGuidance(); // nothing to show and no tab to return from
        return;
      }
      let frame;
      if(!await until(()=>{
        try {
          frame=document.getElementById('gamma-light-frame');
          const win=frame?.contentWindow,status=win?.GAMMA_LIGHT_EDITOR?.status();
          return status?.active&&!status.busy&&!!frame.contentDocument?.getElementById('list')
            &&(!reviewScene||(!frame.hidden&&!!win.GAMMA_LIGHT_ASSIST&&win.__RIG?.hooks.scene()?.id===reviewScene));
        }catch{return false;}
      },run,timeout)){
        if(reviewScene&&guidance===run){guideKey='lightBlocked';guideLabel();}
        return;
      }
      // Simple lighting hides the detail list/inspector with CSS. Use the existing
      // display switch before locating them; never stage a user's pending preview.
      const simple=frame.contentWindow?.GAMMA_SIMPLE_LIGHT_UI;
      if(simple?.active()&&!destination.keepSimple){
        const status=simple.status?.();
        if(!status||status.busy||status.preview){
          if(reviewScene){guideKey=status?.preview?'lightUnapplied':'lightBlocked';guideLabel();}
          return;
        }
        simple.detailForAssist();
      }
      if(reviewScene&&!destination.keepSimple&&simple?.active()){
        guideKey='lightUnapplied';guideLabel();return;
      }
      const doc=frame.contentDocument;
      const locate=()=>{
        const target=doc.querySelector(destination.selector);if(!target)return null;
        lightOpen(target);return onScreen(target)?target:null;
      };
      const target=locate();
      if(target){showRing(target,frame,run);guideKey='located';guideValues={name:t('field.'+destination.key)||target.querySelector('.ptitle')?.textContent||button.textContent.trim()};guideLabel();return frame;}
      // A folded panel can hide the highlighted control without blocking selection.
      if(destination.kind!=='field')return frame;
      const list=doc.getElementById('list');if(!onScreen(list))return;
      showRing(list,frame,run);guideKey='needsFixture';guideValues={name:t('field.'+destination.key)};guideLabel();
      // Observe existing UI changes; never select a fixture or edit a cue ourselves.
      run.observer=new MutationObserver(()=>{
        if(guidance!==run)return;
        const next=locate();if(!next)return;
        run.observer.disconnect();clearTimeout(run.watchTimer);showRing(next,frame,run);
        guideKey='located';guideValues={name:t('field.'+destination.key)};guideLabel();
      });
      run.observer.observe(doc.getElementById('insp'),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','data-assist-field']});
      run.watchTimer=setTimeout(()=>{run.observer?.disconnect();},20000);
    }catch{if(guidance===run){guideKey=reviewScene?'lightBlocked':'opened';guideValues={name:button.textContent.trim()};guideLabel();}}
  }
  function paint() {
    panel.dataset.assistState = state;
    if (!svg) return;
    const current = reduced.matches ? 'idle' : state;
    const group = [...svg.querySelectorAll('g[data-state]')].find(g => g.dataset.state === current);
    if (!group) return;
    const frames = [...group.querySelectorAll('g[data-frame]')];
    if (!frames.length) return;
    let i = 0;
    if (!reduced.matches) {
      if (state === 'idle') i = elapsed % 8000 >= 7500 ? 1 : 0;
      else if (state === 'listening') i = elapsed % 6000 < 500 ? 1 : 0;
      else if (state === 'off') i = Math.min(frames.length-1, Math.floor(elapsed/500));
      else i = [0,1,2,1][Math.floor(elapsed/250)%4];
    }
    for (const g of svg.querySelectorAll('g[data-state],g[data-frame]')) {
      g.style.removeProperty('display');
      g.toggleAttribute('data-active', g === group || g === frames[Math.min(i,frames.length-1)]);
    }
    svg.dataset.currentState = current;
    svg.dataset.currentFrame = String(Math.min(i,frames.length-1)+1);
  }
  function visible() { return inView && !document.hidden && panel.getClientRects().length > 0 && !panel.classList.contains('is-collapsed'); }
  function schedule() {
    clearTimeout(timer); timer = null;
    if (!svg || !visible() || reduced.matches || state === 'off' && elapsed >= 500*(svg.querySelectorAll('g[data-state="off"] g[data-frame]').length-1)) return;
    timer = setTimeout(() => {elapsed += 250; paint(); schedule();},250);
  }
  function setState(next) {
    if (!STATES.includes(next)) throw new TypeError('Unknown assist state');
    state = next; elapsed = 0; paint(); schedule();
  }
  function restingState() { setState(ended ? 'off' : $('input').value.trim() ? 'listening' : 'idle'); }
  const observer = new IntersectionObserver(entries => {inView = entries[0].isIntersecting; schedule();});
  if (svg) observer.observe(figure);
  new MutationObserver(schedule).observe(panel,{attributes:true,attributeFilter:['hidden','class']});
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',() => {paint(); schedule();});
  function setAssistLabel(node, text) {
    // The appearance pass may have wrapped this text for button layout.
    const label = node.querySelector(':scope > .gamma-control-text') || node;
    if (label.textContent === text) return;
    const child = label.firstChild;
    if (child?.nodeType === 3 && child === label.lastChild) child.nodeValue = text;
    else label.textContent = text;
  }
  function relabel() {
    guideLabel();
    quick?.refresh(busy,ended); docs?.refresh(busy,ended);
    archive?.refresh(busy);
    batch?.refresh(busy,ended);
    for (const node of panel.querySelectorAll('[data-assist-text]')) setAssistLabel(node,t(node.dataset.assistText));
    refreshEditAvailability();
    panel.dataset.title = t('title');
    const title = panel.querySelector('.stage-panel-title'); if (title) title.textContent = t('title');
    const help = $('helpToggle'); if (help) help.setAttribute('aria-label',t('guide.title'));
    $('input').placeholder = t('placeholder'); $('input').setAttribute('aria-label',t('input'));
    $('remaining').textContent = remaining === null ? (trial ? t('trialAllowance') : '') : t('remaining',{n:remaining});
    trialPaid.hidden = !trial || remaining !== 0 || statusKey === 'trialGlobalDaily';
    trialPaid.textContent = trialPaid.hidden ? '' : t('trialPaid');
    $('status').textContent = statusKey ? t(statusKey,{n:seconds}) : '';
    for (const ref of panel.querySelectorAll('[data-ref-kind]')) {
      if (ref.dataset.refKind !== 'manual') ref.textContent = t(ref.dataset.refKind === 'scene' ? 'refScene' : ref.dataset.refKind === 'work' ? 'refWork' : 'refShosai',{label:ref.dataset.refLabel,source:ref.dataset.refSource});
    }
    for (const name of panel.querySelectorAll('[data-assist-name]')) {
      const source = name.dataset.assistSource;
      name.textContent = t(name.dataset.assistName) + (source ? ' · ' + t('questionScene',{title:source}) : '');
    }
  }
  let japaneseCopy;
  async function ensureCopy() {
    if (lang() === 'ja' && !root.SHOSAI_I18N_PACKS?.ja?.text?.['assist.title']) {
      japaneseCopy ||= new Promise((resolve,reject) => {
        const script=document.createElement('script');script.src='stage-i18n.ja.js?v=20261214-v0425';
        script.onload=resolve;script.onerror=reject;document.head.append(script);
      });
      await japaneseCopy;
    }
    relabel();
  }
  new MutationObserver(() => {closeCheck(true);ensureCopy().catch(()=>{});}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function addMessage(role, text, refs = [], source = '') {
    const row = document.createElement('div'); row.className = 'assist-message assist-'+role;
    const name = document.createElement('div'); name.className='assist-name'; name.dataset.assistName = role === 'user' ? 'you' : 'name'; name.textContent=t(name.dataset.assistName);
    if (source) {
      name.dataset.assistSource = source;
      name.textContent += ' · ' + t('questionScene',{title:source});
    }
    const content = document.createElement('div'); content.textContent=text;
    row.append(name,content);
    if (role === 'assistant' && Array.isArray(refs)) {
      const valid = refs.filter(ref => ref && ['manual','work','element','seed','scene'].includes(ref.kind)).slice(0,8).filter(ref =>
        typeof (['manual','scene'].includes(ref.kind) ? ref.title : ref.label) === 'string');
      if (valid.length) {
        const sources = document.createElement('div'); sources.className = 'assist-refs';
        const heading = document.createElement('div'); heading.dataset.assistText = 'refs'; heading.textContent = t('refs'); sources.append(heading);
        for (const ref of valid) {
          const href = referenceHref(ref), item = document.createElement(href ? 'a' : 'div'); item.className = 'assist-ref';
          if (href) { item.href = href; item.target = '_blank'; item.rel = 'noopener noreferrer'; }
          item.textContent = ref.kind === 'scene' ? t('refScene',{label:ref.title}) : ref.kind === 'manual' ? ref.title : ref.kind === 'work' ? t('refWork',{label:ref.label,source:ref.source || ''}) : t('refShosai',{label:ref.label});
          // Keep data only in this conversation DOM; language changes can relabel it in place.
          item.dataset.refKind = ref.kind; item.dataset.refLabel = ref.kind === 'scene' ? ref.title : ref.label || ''; item.dataset.refSource = ref.source || '';
          sources.append(item);
        }
        row.append(sources);
      }
    }
    $('log').append(row); $('log').scrollTop=$('log').scrollHeight;
    // Bound DOM and memory together; never serialize either.
    while ($('log').children.length > 12) $('log').firstElementChild.remove();
  }
  function sceneContext() {
    const b = root.SHOSAI_STAGE_SESSION_BRIDGE;
    const project = JSON.parse(b.exportDocumentString()).project;
    const scene = project.scenes.find(s => s.id === b.getActiveSceneId());
    if (!scene) throw new Error('scene unavailable');
    return {sceneTitle:[...String(scene.title || '')].slice(0,400).join(''),castCount:(scene.pieces || []).filter(p => p.type === 'performer').length};
  }
  const currentOps=trial ? null : root.GAMMA_ASSIST_OPS?.attach({panel,t,send,isBusy:()=>busy||ended,buildEditSnapshot,resolveEditOps,facingWord,addMessage});
  organizeModes();
  function editContext() {try{return root.GAMMA_STAGE_EDIT?.context();}catch{return null;}}
  function alternativesContext() {try{return root.STAGE_SCENE_ALTERNATIVES_HOST?.context();}catch{return null;}}
  function refreshPlanTargets(context) {
    if(pendingCheck && JSON.stringify(planTarget(context,'check'))!==JSON.stringify(pendingCheck.plan)){
      closeCheck();
      setCheckStatus('targetChanged');
    }
    const node=$('draftTarget'),target=targets.draft=planTarget(context,'draft');
    node.hidden=!target?.title||trial;
    const plan=target&&(root.STAGE_SCENE_ALTERNATIVES_UI?.displayLabel(target.label)||target.label);
    const label=node.hidden?'':t('draftTarget',{scene:target.title,plan});
    if(node.textContent!==label)node.textContent=label;
  }
  function refreshEditAvailability() {
    const context=alternativesContext();refreshPlanTargets(context);
    refreshLightAvailability(context); currentOps?.refresh();
    if(trial){$('draft').hidden=true;$('draft').disabled=true;$('draftReason').hidden=true;}
    refreshModeChoices();
    if(trial)return;
    if(busy||ended){$('draft').disabled=true;return;}
    const c=editContext(),reasons=c?.reasons||['unavailable'];editAllowed=!!c?.editable;
    $('draft').disabled=busy||ended||!c?.editable||!$('input').value.trim();
    const reason=editAllowed ? (targets.draft?'draftInput':'sceneUnavailable')
      : reasons.includes('shared')?'draftShared':reasons.includes('lite')?'draftLite':reasons.includes('storage')?'draftStorage'
      : targets.draft?'draftBlocked':'sceneUnavailable';
    $('draftReason').textContent=t(reason);
    $('draft').title=$('draftReason').textContent;
  }
  const lightFrame=()=>document.getElementById('gamma-light-frame');
  const lightAPI=()=>lightFrame()?.contentWindow?.GAMMA_LIGHT_ASSIST;
  const lightOwner=()=>{const s=lightFrame()?.contentWindow?.GAMMA_LIGHT_EDITOR?.status();return s?JSON.stringify([s.showId,s.documentSessionId,s.pageGeneration,s.deliveryGeneration,s.contextGeneration,s.baseBasis,s.alternativeVector]):'';};
  function lightReasons(){try{return root.GAMMA_LIGHT_HOST?.assistReasons?.()||['unavailable'];}catch{return ['unavailable'];}}
  function lightReasonKey(reasons){const map={'detail-required':'light2.detailOnly','fixed-color':'light2.fixedColor','audience-required':'light2.audienceRequired',shared:'lightShared',lite:'lightLite',unapplied:'lightUnapplied','common-rig-required':'lightCommon','proscenium-required':'lightTheatre',stale:'lightStale','changed-elsewhere':'lightStale','read-only':'lightReadOnly','contract-read-only':'lightReadOnly',playing:'lightPlaying',preview:'lightPlaying',rehearsal:'lightRehearsal',field:'lightField'};return reasons.map(r=>map[r]).find(Boolean)||'lightBlocked';}
  function refreshLightAvailability(context=alternativesContext()){
    const scope=light2Scope.value,node=$('light2Target');
    if(trial){for(const el of [$('lighting'),$('lightReason'),light2Button,light2Reason,light2ScopeLabel,node])el.hidden=true;$('lighting').disabled=true;light2Button.disabled=true;return;}
    const reasons=lightReasons();
    try {if(lightAPI()){const s=lightFrame().contentWindow.GAMMA_LIGHT_EDITOR.status();if(s.active)reasons.push(...lightAPI().context().reasons);else if(s.dirty||s.hasUnappliedDrafts)reasons.push('unapplied');}}catch{reasons.push('unavailable');}
    $('lighting').disabled=busy||ended||reasons.length>0||!$('input').value.trim();
    const reviewReasons=[...reasons,...(root.GAMMA_STAGE_EDIT?.currentContext?.().reasons||['unavailable'])];
    light2Button.disabled=busy||ended||reviewReasons.length>0||!$('input').value.trim();
    light2Button.hidden=reviewReasons.some(r=>['shared','read-only','contract-read-only','lite','trial','native'].includes(r));light2Reason.hidden=light2Button.hidden;light2ScopeLabel.hidden=light2Button.hidden;light2Scope.disabled=busy||ended;
    light2Target=context?.sceneId?{scope,sceneId:context.sceneId,scene:clip(context.title,80)}:null;
    node.hidden=light2Button.hidden||!light2Target;
    const label=node.hidden?'':scope==='single'?t('lightScope.singleMissing'):t('lightScope.sendRange',{range:t(scope==='show'?'lightScope.showRange':'lightScope.sceneRange',light2Target)});
    if(node.textContent!==label)node.textContent=label;
    // A focusout refresh can run between pointerdown and click. Keep the
    // label node gamma-appearance wrapped under the pointer attached.
    const buttonLabel=t(scope==='single'?'lightScope.chooseSingle':'light2.button');
    if(light2Label.data!==buttonLabel)light2Label.data=buttonLabel;
    const notice=t(scope==='single'?'lightScope.singleNotice':'light2.notice');
    if(light2Reason.textContent!==notice)light2Reason.textContent=notice;
    light2Button.title=reviewReasons.length?t(lightReasonKey(reviewReasons)):light2Reason.textContent;
    $('lightReason').textContent=t(reasons.length?lightReasonKey(reasons):'lightInput');$('lighting').title=$('lightReason').textContent;
    singlePicker?.refresh(reviewReasons);
  }
  async function prepareLighting(review=false, target=null, single=null){
    if(lightReasons().length)throw Error('blocked');
    // K3 owns the tab switch, bounded readiness wait, cancellation and return.
    // LIGHT2 v2 (N3): a review proposal becomes a per-position draft inside Easy lighting, so when Easy lighting is
    // active the guidance stays there and points at its own Apply; the detail switch is only for legacy proposals.
    const simpleActive=!!lightFrame()?.contentWindow?.GAMMA_SIMPLE_LIGHT_UI?.active?.();
    if(!single){
      const destination=review&&simpleActive?{doc:'light-design',tab:'light-design',kind:'id',key:'apply',selector:'#simple-adopt',keepSimple:true}:{doc:'light-design',tab:'light-design',kind:'id',key:'apply',selector:'#apply'};
      const frame=await startGuidance(destination,{reviewScene:review?target?.sceneId:undefined});
      if(review&&!frame)throw Error(guidance?.destination===destination&&guideKey==='lightUnapplied'?'lightUnapplied':'preparing');
    }
    const api=lightAPI();if(!api||!tabActive(tabOf('light-design')))throw Error('preparing');
    const c=review?api.reviewContext(target?.scope):api.context();if(!c.ready)throw Error(lightReasonKey(c.reasons));
    if(review&&(!target||!single&&c.sceneId!==target.sceneId||single&&JSON.stringify(c.single)!==JSON.stringify(single)))throw Error('lightStale');
    return buildLightingSnapshot(c,lightOwner());
  }
  async function openSingleLighting(){
    const reviewScene=light2Target?.sceneId;
    if(!reviewScene)return;
    const opening=startGuidance({doc:'light-design',tab:'light-design',kind:'id',key:'list',selector:'#list'},{reviewScene});
    const run=guidance;
    const frame=await opening,api=lightAPI();
    if(!frame||guidance!==run||lightFrame()!==frame||!api||!tabActive(tabOf('light-design')))return;
    const card=document.createElement('section');card.className='assist-confirm';card.dataset.assist='singleLightPicker';
    const target=document.createElement('p'),sendButton=document.createElement('button');
    target.id='assist-single-light-target';target.setAttribute('role','status');
    sendButton.className='assist-back';sendButton.type='button';sendButton.dataset.assist='singleLightSend';
    sendButton.setAttribute('aria-describedby',target.id);
    const sendLabel=document.createTextNode(t('send'));sendButton.append(sendLabel);
    card.append(target,sendButton);guideChanges.replaceChildren(card);guide.classList.add('has-lighting');
    guideKey='lightScope.singleNotice';guideLabel();
    let shown=null;
    function refresh(reasons){
      const selected=lightAPI()===api?api.singleTarget():null;
      shown=selected?.sceneId===reviewScene?selected:null;
      const label=reasons.length?t(lightReasonKey(reasons)):shown?t('lightScope.singleTarget',shown):t('lightScope.singleMissing');
      if(target.textContent!==label)target.textContent=label;
      const sendText=t('send');
      if(sendLabel.data!==sendText)sendLabel.data=sendText;
      sendButton.disabled=busy||ended||!shown||reasons.length>0||!$('input').value.trim();
    }
    singlePicker={refresh};
    const list=frame.contentDocument.getElementById('list');
    if(list){
      const selectionObserver=new MutationObserver(refreshSoon);
      selectionObserver.observe(list,{childList:true});
      run.abort.signal.addEventListener('abort',()=>selectionObserver.disconnect(),{once:true});
    }
    for(const name of ['gamma-light-edit','gamma-light-cue-view'])
      frame.contentWindow.addEventListener(name,refreshSoon,{signal:run.abort.signal});
    sendButton.onclick=()=>{if(guidance===run&&shown&&!sendButton.disabled)void send('light2',{single:shown});};
    refreshLightAvailability();
  }
  function lightChangeText(change,result,draft){
    if(result.kind==='simple'){
      const o=change.options,targets=change.targets.map(x=>x.personId?draft.context.performers.find(p=>p.id===x.personId)?.name:t('lightPlace.'+x.place)).join(' / ');
      return t('lightPresetChange',{name:change.name,targets:targets||t('lightWhole'),color:o.color,size:o.sizeM,level:o.level,fade:o.fadeSec});
    }
    const parts=[];
    if(Object.hasOwn(change.to,'level'))parts.push(t('lightLevel',{from:change.from.level,to:change.to.level}));
    if(Object.hasOwn(change.to,'color'))parts.push(t('lightColor',{from:change.from.color,to:change.to.color}));
    if(change.aim)parts.push(t('lightAim',{name:change.aim.personId?draft.context.performers.find(p=>p.id===change.aim.personId)?.name:t('lightPlace.'+change.aim.place)}));
    return change.name+' — '+parts.join(' / ');
  }
  function showLighting(ops,draft){
    const api=lightAPI(),now=api?.context();
    if(!now?.ready||lightOwner()!==draft.owner||JSON.stringify(now)!==JSON.stringify(draft.context))return {ok:false,reasons:now?.reasons.length?now.reasons:['stale']};
    const resolved=resolveLightingOps(ops,draft),result=resolved.kind==='simple'?api.previewSimple(resolved.input):api.draftDetail(resolved.input);
    if(!result.ok)return result;
    const box=document.createElement('section');box.className='assist-confirm';box.dataset.assist='lightChanges';
    const title=document.createElement('strong');title.textContent=t('lightChanges');const list=document.createElement('ul');
    for(const change of result.changes){const li=document.createElement('li');li.textContent=lightChangeText(change,result,draft);list.append(li);}
    box.append(title,list);
    for(const warning of result.warnings||[]){const line=document.createElement('p');line.className='assist-notice';line.textContent=typeof warning==='string'?t('lightSizeWarning'):t('lightFixedWarning',{name:warning.name});box.append(line);}
    panel.querySelector('[data-assist=lightChanges]')?.remove();$('log').append(box);guide.classList.add('has-lighting');guideChanges.replaceChildren(box.cloneNode(true));
    const frame=lightFrame(),target=frame.contentDocument.getElementById(result.kind==='simple'?'simple-adopt':'apply');
    if(guidance&&target){guidance.destination={doc:'light-design',tab:'light-design',kind:'id',key:target.id};showRing(target,frame,guidance);guideKey='lightReview';guideLabel();}
    return result;
  }
  function showLight2(ops,draft){
    const api=lightAPI();if(lightOwner()!==draft.owner)return {ok:false,reasons:['stale']};
    let input;try{input=resolveLight2Op(ops,draft);}catch{return {ok:false,reasons:['invalid']};}
    const plan=api.planReview(input,draft.context);if(!plan.ok)return plan;
    const card=document.createElement('section');card.className='assist-confirm';card.dataset.assist='light2Review';
    const title=document.createElement('strong');title.textContent=t('light2.review');const list=document.createElement('ul');
    for(const change of plan.changes){const li=document.createElement('li');
      li.textContent=plan.kind==='cues'?t('light2.cueChange',{no:change.name,from:change.from.name,to:change.to.name,fromFadeIn:change.from.timing.fadeInSec??'—',fromFadeOut:change.from.timing.fadeOutSec??'—',fadeIn:change.to.timing.fadeInSec??'—',fadeOut:change.to.timing.fadeOutSec??'—'}):lightChangeText(change,{kind:'detail'},draft)+(change.function?' · '+t('light2.function.'+change.function):'');list.append(li);}
    card.append(title,list);
    for(const warning of plan.warnings||[]){const note=document.createElement('p');note.textContent=lightFrame().contentWindow.GAMMA_LIGHT_UI_TEXT?.(warning)||t('light2.warning');card.append(note);}
    const make=document.createElement('button'),cancel=document.createElement('button'),status=document.createElement('p');
    make.dataset.assist='light2Stage';cancel.dataset.assist='light2Cancel';
    for(const b of [make,cancel]){b.type='button';b.className='assist-back';}make.textContent=t('light2.stage');cancel.textContent=t('cancelDraft');status.setAttribute('role','status');
    const actions=document.createElement('div');actions.className='assist-actions';actions.append(make,cancel);card.append(actions,status);cancel.onclick=()=>{card.remove();};
    make.onclick=()=>{
      if(busy||ended)return;
      if(lightAPI()!==api||lightOwner()!==draft.owner){status.textContent=t('lightStale');make.disabled=true;return;}
      const result=api.stageReview(input,draft.context);
      if(!result.ok){status.textContent=t(lightReasonKey(result.reasons||[]));make.disabled=true;return;}
      actions.remove();status.textContent=t('lightReview');
      const frame=lightFrame(),id=result.kind==='layer'?'simple-adopt':'apply',target=frame.contentDocument.getElementById(id);
      if(guidance&&target){guidance.destination={doc:'light-design',tab:'light-design',kind:'id',key:id};showRing(target,frame,guidance);guideKey='lightReview';guideLabel();}
      refreshLightAvailability();
    };
    guideChanges.replaceChildren(card);guide.classList.add('has-lighting');guideKey='light2.review';guideLabel();return {ok:true};
  }
  // context() copies and fingerprints the whole show (about 9 ms for the 870 KB test show),
  // so bursty sources (window resize, body class changes) are coalesced; discrete events stay immediate.
  let refreshTimer=0;const refreshSoon=()=>{clearTimeout(refreshTimer);refreshTimer=setTimeout(refreshEditAvailability,120);};
  for(const event of ['stage-scene-change','stage-session-view-change','gamma-workspace-change','stage-run-of-show-change','storage'])root.addEventListener(event,refreshEditAvailability);
  root.addEventListener('resize',refreshSoon);
  new MutationObserver(refreshSoon).observe(document.body,{attributes:true,attributeFilter:['class','data-gamma-rehearsal-pending','data-gamma-workspace']});
  document.addEventListener('focusout',()=>queueMicrotask(refreshEditAvailability));
  function cancelDraft() {document.querySelectorAll('[data-assist=light2Review]').forEach(n=>n.remove());currentOps?.cancel();pendingDraft?.card.remove();pendingDraft=null;}
  function editFailureKey(code) {
    if(/save|WRITE|QUOTA|PARTIAL|CONCURRENT|CANCELLED/.test(code||''))return 'editFailureSave';
    if(code==='stale-or-blocked')return 'editFailureStale';
    return {locked:'editFailureLocked',relationship:'editFailureRelationship',unsupported:'editFailureUnsupported','not-enabled':'editFailureUnsupported',capacity:'editFailureCapacity'}[code]||'editFailureInvalid';
  }
  function showDraft(ops,draft,rejected) {
    const operations=resolveEditOps(ops,draft);
    cancelDraft();
    const card=document.createElement('section');card.className='assist-confirm';card.dataset.assist='confirmation';
    const heading=document.createElement('strong');heading.textContent=t('confirmDraft')+' — '+draft.scene.title;
    const list=document.createElement('ul');
    for(const op of ops){const li=document.createElement('li');li.textContent=editOpText(op,draft,t);list.append(li);}
    const apply=document.createElement('button'),cancel=document.createElement('button'),actions=document.createElement('div');
    actions.className='assist-scene-actions';apply.type=cancel.type='button';apply.className=cancel.className='assist-draft';
    apply.dataset.assist='applyDraft';cancel.dataset.assist='cancelDraft';apply.textContent=t('applyDraft');cancel.textContent=t('cancelDraft');
    actions.append(apply,cancel);card.append(heading,list);
    if(rejected?.length){const note=document.createElement('p');note.className='assist-notice';note.textContent=t('draftRejected',{n:rejected.length});card.append(note);}
    const placementNotice=root.GAMMA_STAGE_EDIT.placementNotice?.(draft.expected,operations,'newAlternative');
    if(placementNotice){const note=document.createElement('p');note.className='assist-notice';note.textContent=placementNotice;card.append(note);}
    card.append(actions);$('log').after(card);
    const run={card,draft,operations,requestId:crypto.randomUUID()};pendingDraft=run;
    cancel.addEventListener('click',()=>{if(pendingDraft===run)cancelDraft();});
    apply.addEventListener('click',async()=>{
      if(pendingDraft!==run)return;
      apply.disabled=cancel.disabled=true;busy=true;refreshEditAvailability();
      try {
        const result=await root.GAMMA_STAGE_EDIT.apply({requestId:run.requestId,expected:run.draft.expected,target:{mode:'newAlternative',label:t('draftLabel')},operations:run.operations});
        cancelDraft();
        if(result.ok){addMessage('assistant',t('draftCreated',{label:result.alternativeLabel||t('draftLabel')}));startGuidance(decodeDestination('stage:normal:panel:alternatives'));}
        else if(result.committed)addMessage('assistant',t('draftSavedDisplayFailed'));
        else {addMessage('assistant',t('draftFailed')+' '+t(editFailureKey(result.error?.code)));}
      }catch{cancelDraft();statusKey='draftFailed';$('status').classList.add('is-error');}
      finally{busy=false;relabel();}
    });
  }
  function checkSnapshot(plan=planTarget(alternativesContext(),'check')) {
    if(!plan) throw Error('sceneUnavailable');
    const b=root.SHOSAI_STAGE_SESSION_BRIDGE;
    const text=$('input').value.trim();
    const scene=buildSceneSnapshot(b.exportDocumentString(),b.getActiveSceneId(),'both',plan);
    return {plan,payload:{lang:lang(),persona:'a',messages:requestHistory(history,text),scene}};
  }
  function setCheckStatus(key) {
    statusKey=key;
    $('status').classList.toggle('is-error',!!key);
    $('status').textContent=t(key);
  }
  function closeCheck(restoreFocus=false) {
    if(!pendingCheck)return;
    pendingCheck=null;
    $('checkConfirmation').hidden=true;
    $('checkSummary').replaceChildren();
    if(restoreFocus)$('input').focus();
  }
  function showCheck() {
    try { pendingCheck=checkSnapshot(); }
    catch { setCheckStatus('sceneUnavailable'); return; }
    const {plan,payload}=pendingCheck;
    const label=root.STAGE_SCENE_ALTERNATIVES_UI?.displayLabel(plan.label)||plan.label;
    const scene=payload.scene;
    const rows=[
      ...[['prev',scene.prev],['current',scene],['next',scene.next]].filter(([,part])=>part).map(([role,part])=>
        t('checkReview.'+role,{scene:part.title,plan:label})+' '+t(part.truncated?'checkReview.counts':'checkReview.pieces',{n:part.pieces.length})),
      t('checkReview.messages',{n:payload.messages.length-1}),
    ];
    $('checkSummary').replaceChildren(...rows.map(text=>{
      const row=document.createElement('li');row.textContent=text;return row;
    }));
    $('checkConfirmation').hidden=false;
    $('confirmCheck').focus();
  }
  function submitQuestion() {
    if(busy||ended||composing||!$('input').value.trim())return;
    const intent=chatIntent($('input').value,lang());
    if(intent==='normal')return send('normal');
    if(pair?.blockOtherSend())return;
    setCheckStatus('');
    if(intent==='clarify'){closeCheck();setCheckStatus('checkReview.clarify');return;}
    if(!pendingCheck)showCheck();
    else $('confirmCheck').focus();
  }
  $('input').addEventListener('compositionstart',()=>{composing=true;});
  $('input').addEventListener('compositionend',()=>{composing=false;});
  $('input').addEventListener('input',()=>{
    closeCheck();
    if(statusKey==='checkReview.clarify'||statusKey==='targetChanged')setCheckStatus('');
  });
  $('checkConfirmation').addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.stopPropagation();closeCheck(true);}
  });
  $('cancelCheck').addEventListener('click',()=>closeCheck(true));
  $('confirmCheck').addEventListener('click',()=>send('check'));
  root.addEventListener('gamma-license-change',()=>closeCheck());
  root.addEventListener('gamma-workspace-change',()=>closeCheck());
  $('input').addEventListener('input',() => {if (!busy && !ended) restingState(); $('send').disabled=busy || ended || !$('input').value.trim();$('draft').disabled=busy||ended||!editAllowed||!$('input').value.trim();refreshLightAvailability();});
  $('form').addEventListener('submit',event => {event.preventDefault();showBatchNotice(false);submitQuestion();});
  $('draft').addEventListener('click',()=>send('draft'));
  $('lighting').addEventListener('click',()=>send('lighting'));
  light2Scope.addEventListener('change',()=>refreshLightAvailability());
  light2Button.addEventListener('click',()=>{
    if (light2Scope.value !== 'single') return send('light2');
    if (!pair?.blockOtherSend()) openSingleLighting();
  });
  async function send(mode,{single}={}) {
    if (pair?.blockOtherSend()) return;
    const checkScene=mode==='check',editing=mode==='draft',lighting=mode==='lighting'||mode==='light2',reviewLight=mode==='light2',operating=mode==='ops';
    const extension=docs?.isMode(mode)?docs:quick;
    const quickMode=extension?.isMode(mode),docsMode=docs?.isMode(mode), batchMode=mode==='batchCheck';
    const inputBeforeSend = $('input').value;
    const text = batchMode ? t('batch.prompt') : quickMode ? extension.text(mode,inputBeforeSend) : checkScene ? pendingCheck?.payload.messages.at(-1).text : inputBeforeSend.trim();
    if (busy || ended || !text || [...text].length > 400) return;
    // Mac: every relayed request (and its quota) starts from a user's press, never a script.
    if (nativeBridge && typeof navigator!=='undefined' && navigator.userActivation && !navigator.userActivation.isActive) return;
    if (trial && (editing || lighting || operating)) return;
    if(operating&&!currentOps?.allowed()){currentOps?.refresh();return;}
    const targetMode=editing?'draft':null;
    const plan=targetMode?targets[targetMode]:null, lightTarget=reviewLight?light2Target:null;
    if(targetMode){
      const currentPlan=planTarget(alternativesContext(),targetMode);
      if(!plan||!currentPlan||JSON.stringify(plan)!==JSON.stringify(currentPlan)){
        statusKey=plan&&currentPlan?'targetChanged':'sceneUnavailable';
        $('status').classList.add('is-error');
        relabel();
        return;
      }
    }
    const confirmed=checkScene?pendingCheck:null;
    if(confirmed){
      let current;
      try {current=checkSnapshot();}catch {}
      if(JSON.stringify(confirmed)!==JSON.stringify(current)){
        closeCheck(true);setCheckStatus('targetChanged');return;
      }
    }
    closeCheck();
    if(editing&&!editContext()?.editable){refreshEditAvailability();return;}
    if(!single)stopGuidance();
    cancelDraft();
    busy=true; clearTimeout(talkTimer); $('input').disabled=true; $('send').disabled=true; $('context').disabled=true; $('draft').disabled=true; $('lighting').disabled=true;if($('light2'))$('light2').disabled=true;
    statusKey='thinking'; seconds=0; $('status').classList.remove('is-error'); relabel(); setState('thinking');
    const count = setInterval(() => {seconds++; relabel();},1000);
    const archiveTicket=archive?.ticket();
    const controller = new AbortController();
    let timeout = reviewLight ? null : setTimeout(() => controller.abort(),25000);
    try {
      const messages=confirmed?.payload.messages ?? ((batchMode||docsMode||single)?[{role:'user',text}]:requestHistory(history,text));
      const payload=confirmed?.payload ?? {lang:lang(),persona:'a',messages};
      let draft,lightDraft;
      if(operating){draft=currentOps.prepare();payload.scene=draft.scene;payload.opsRequest=draft.opsRequest;}
      if(lighting){try{lightDraft=await prepareLighting(reviewLight,lightTarget,single);payload.lighting=lightDraft.lighting;}catch(e){statusKey=['lightUnapplied','lightStale','lightScope.singleMissing'].includes(e.message)?e.message:'lightBlocked';throw e;}}
      if(editing){
        try{draft=buildEditSnapshot(editContext(),undefined,plan);payload.scene=draft.scene;payload.edit=draft.edit;}
        catch(e){statusKey=e.message==='targetChanged'?'targetChanged':'draftBlocked';throw e;}
      }
      if(batchMode){const prepared=await batch?.prepare();if(!prepared){statusKey='';restingState();return;}Object.assign(payload,prepared);}
      if(quickMode)Object.assign(payload,await extension.prepare(mode));
      if (!batchMode && !quickMode && !reviewLight && !payload.scene && $('context').checked) payload.context=sceneContext();
      // The label follows the sent snapshot, not the scene open when the reply arrives.
      // Normal chat without scene context uses the current title locally only.
      const sourceScene=docsMode||batchMode?'':questionScene(payload,
        quickMode?undefined:root.SHOSAI_STAGE_SESSION_BRIDGE,lightDraft?.context.sceneId);
      const documentAtSend=nativeBridge?editContext()?.expected?.projectId:undefined;
      if(reviewLight&&(!tabActive(tabOf('light-design'))||lightOwner()!==lightDraft.owner||!lightAPI()?.reviewMatches(lightDraft.context))){
        statusKey='lightStale';throw Error(statusKey);
      }
      const transport=assistTransport();
      if(reviewLight)timeout=setTimeout(() => controller.abort(),25000);
      const response=nativeBridge?await nativeChat(nativeBridge,payload,controller.signal)
        :await fetch(transport.url,{method:'POST',credentials:transport.credentials,cache:'no-store',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      const data=nativeBridge?response.data:await response.json().catch(error=>{
        if(response.ok)throw error;
        return null;
      });
      if (response.native) {
        statusKey=nativeStatusKey(response.native);
        // Signed out or another account: the mounted history and edit gate belong to the old identity.
        if (['stale','authentication'].includes(response.native)) closeNativeIdentity();
        throw new Error('native');
      }
      // A reply for a show that is no longer open is dropped with its cards (Mac document switch).
      if (nativeBridge&&editContext()?.expected?.projectId!==documentAtSend) {statusKey='';throw new Error('stale');}
      if (!response.ok) {
        const reason=data?.reason;
        const keys={'trial-user-daily':'trialDaily','trial-global-daily':'trialGlobalDaily','ended':'ended','suspended':'suspended','user-daily':'daily','global-daily':'globalDaily','quota-month':'monthly','credit-exhausted':'pair.creditExhausted','spend-limit':'pair.spendLimit','authentication':nativeBridge?'authExpired':'auth','plan-required':'auth'};
        const knownStatus=Object.hasOwn(keys,reason)?keys[reason]:'';
        const overloaded=!knownStatus&&[429,503].includes(response.status);
        if(Number.isInteger(data?.remaining))remaining=data.remaining;
        if(['trial-user-daily','trial-global-daily','user-daily'].includes(reason))remaining=0;
        if(reason==='global-daily')remaining=null;
        statusKey=knownStatus||(overloaded?'busyKeepInput':response.status===404?(reason?'unavailable':'notConnectedKeepInput'):'sendFailedKeepInput');
        ended=!overloaded&&[404,429,503].includes(response.status); if (ended) setState('off');
        throw new Error('response');
      }
      if (typeof data?.text !== 'string' || !Number.isInteger(data.remaining)) throw new Error('payload');
      const reply=docsMode?{text:data.text}:splitGuidance(data.text,data.refs);
      if (operating && !data.ops?.length && data.rejected?.length) {
        reply.text = opsRejectionText(data, payload.opsRequest, t) || reply.text
          || t('draftRejected', {n:data.rejected.length});
      }
      if(!reply.text&&!(editing&&Array.isArray(data.ops)))throw new Error('payload');
      if(editing&&!reply.text)reply.text=t('draftReady');
      if(lighting&&data.ops?.length){
        const result=reviewLight?showLight2(data.ops,lightDraft):showLighting(data.ops,lightDraft);
        if(!result.ok)reply.text=t('lightFailed')+' '+t(lightReasonKey(result.reasons||[]));
        else if(reviewLight)singlePicker=null;
      } else if(lighting&&data.rejected?.length)reply.text=data.rejected.some(item=>item.reason==='missing-lighting-q')?t('lightScope.scopeMissing'):t('draftRejected',{n:data.rejected.length});
      if(reviewLight&&guidance&&!guideChanges.querySelector('[data-assist=light2Review]')){
        guideKey='lightScope.response';guideValues={text:reply.text};guideLabel();
      }
      if(batchMode)batch.after(reply.text);
      else {
      if(!docsMode)history=[...messages,{role:'assistant',text:reply.text}].slice(-12);
      addMessage('user',text,[],sourceScene); addMessage('assistant',reply.text,data.refs);
      archive?.record(archiveTicket,text,reply.text);
      if(docsMode)extension.after(mode,reply.text);
      if(lighting){const changes=panel.querySelector('[data-assist=lightChanges]');if(changes)$('log').append(changes);}
      if(operating&&data.ops?.length)currentOps.show(data.ops,draft,data.rejected);
      if(!trial&&!quickMode&&!operating&&!editing&&!lighting&&reply.destination)startGuidance(reply.destination);
      if(editing&&data.ops?.length)showDraft(data.ops,draft,data.rejected);
      else if(editing&&data.rejected?.length)addMessage('assistant',t('draftRejected',{n:data.rejected.length}));
      }
      remaining=data.remaining; if(!batchMode&&(!reviewLight||guideChanges.querySelector('[data-assist=light2Review]')))$('input').value=''; statusKey=trial&&remaining===0?'trialDaily':''; if(trial&&remaining===0)ended=true; setState('talking');
      talkTimer=setTimeout(restingState,3000);
    } catch {
      if(!batchMode)$('input').value=inputBeforeSend;
      if(batchMode)batch?.failure();
      if (statusKey === 'thinking') statusKey='sendFailedKeepInput';
      $('status').classList.add('is-error'); if (!ended) restingState();
      if(reviewLight&&guidance){guideKey=statusKey;guideValues={};guideLabel();}
    } finally {
      clearInterval(count); clearTimeout(timeout); busy=false;
      $('input').disabled=ended; $('context').disabled=ended; $('send').disabled=ended || !$('input').value.trim(); relabel();
    }
  }
  // v1 uses independent placement and collapse controls by owner decision.
  // It is intentionally outside the core panel ordering and visibility registry.
  if (!panel.querySelector('.stage-panel-head')) {
    const {button:head}=root.GAMMA_PANELS.head(document,{title:panel.dataset.title,onToggle:toggle});
    const body=find('#assist-panel-body'), help=find('#assist-panel-help');
    const header=document.createElement('div');header.className='assist-head';
    const helpToggle=document.createElement('button');helpToggle.type='button';helpToggle.className='stage-panel-help';
    helpToggle.dataset.assist='helpToggle';helpToggle.textContent='?';
    head.setAttribute('aria-controls',body.id);
    helpToggle.setAttribute('aria-controls',help.id);
    header.append(head,helpToggle);panel.prepend(header);
    function showHelp(open) {
      help.hidden=!open;
      if (!open) for (const section of help.querySelectorAll('details[open]')) section.open=false;
      helpToggle.setAttribute('aria-expanded',String(open));
      helpToggle.setAttribute('aria-pressed',String(open));
    }
    showHelp(false);
    helpToggle.addEventListener('click',()=>{
      if (body.hidden) setCollapsed(false);
      showHelp(help.hidden);
    });
    function collapse(collapsed) {
      panel.classList.toggle('is-collapsed',collapsed);
      head.setAttribute('aria-expanded',String(!collapsed));
      body.hidden=collapsed;
      if (collapsed) {
        showHelp(false);
        closeCheck();
        $('otherModes').open=false;
      }
      schedule();
    }
    let collapsed=true;
    try { collapsed=root.localStorage.getItem(COLLAPSED_KEY) !== 'false'; } catch {}
    collapse(collapsed);
    function setCollapsed(next) {
      collapse(next);
      try { root.localStorage.setItem(COLLAPSED_KEY,String(next)); } catch {}
    }
    function toggle() {
      const next=!panel.classList.contains('is-collapsed');
      setCollapsed(next);
      // The panel sits at the end of its column; bring the opened body into view so the
      // input and send are visible without scrolling past a tall list of modes.
      if (!next) $('form').scrollIntoView({block:'start',inline:'nearest'});
    }
  }
  function placePanel() {
    // A late layout callback must never reattach a panel rejected by identity.
    if (panelRemoved) return;
    const grid=document.querySelector('#gamma-normal-workspace');
    if (!grid) return;
    const side=grid.classList.contains('stage-panels-single') && !grid.classList.contains('stage-panels-on-right') ? 'left' : 'right';
    const host=document.getElementById('stage-col-'+side);
    if (host && panel.parentElement !== host) host.append(panel);
  }
  function attachPlacement() {
    if (panelRemoved) return;
    const grid=document.querySelector('#gamma-normal-workspace');
    if (!grid) return;
    waitingForGrid?.disconnect();
    placementObserver=new MutationObserver(placePanel);
    placementObserver.observe(grid,{attributes:true,attributeFilter:['class']});
    placePanel();
  }
  waitingForGrid=new MutationObserver(attachPlacement);
  waitingForGrid.observe(document.body,{childList:true,subtree:true});
  attachPlacement();
  Promise.all([import('./gamma-assist-check.js?v=20261214-v0425'),import('./gamma-assist-check-core.js?v=20261214-v0425')]).then(([m,core])=>{batch=m.mount({panel,t,send,bridge:()=>root.SHOSAI_STAGE_SESSION_BRIDGE,...core});organizeModes();relabel();}).catch(()=>{});
  import('./gamma-assist-docs.js?v=20261214-v0425').then(m=>{docs=m.mount({panel,t,send,bridge:()=>root.SHOSAI_STAGE_SESSION_BRIDGE});organizeModes();relabel();}).catch(()=>{});
  import('./gamma-assist-quick.js?v=20261214-v0425').then(m=>{
    quick=m.mount({panel,t,send});
    organizeModes();relabel();
  }).catch(()=>{});
  if (!trial && !isNative() && root.GAMMA_ASSIST_PAIR) import('./gamma-assist-pair-ui.js?v=20261214-v0425').then(m=>{
    pair=m.mount({panel,t,lang,setAssistLabel,allowed:()=>pairAllowed&&!panelRemoved,
      isBusy:()=>busy,isEnded:()=>ended,organizeModes,
      reveal:()=>startGuidance(decodeDestination('stage:normal:panel:alternatives')),
    });
  }).catch(()=>{});
  relabel(); paint();
  (async () => {
    // Trial never probes paid identity and never mounts the optional persistent archive.
    if (trial) {
      try {
        await ensureCopy();
        panel.dataset.assistAvailable='true'; panel.hidden=false;
        root.dispatchEvent(new CustomEvent('gamma-assist-availability'));
      } catch { removePanel(); }
      return;
    }
    // Static Pages editions have no Worker: never probe paid identity there (trial contract).
    if (/(^|\.)github\.io$/i.test(root.location?.hostname || '')) {removePanel(); return;}
    await evaluate();
    async function evaluate() {
    try {
      let identity=null;
      if (nativeBridge) {
        // The licence client restores the Keychain grant asynchronously; wait for it before judging.
        try { await root.GAMMA_LICENSE?.initialize?.(); } catch {}
        if (!nativeLicensed()) {removePanel(); return;}
        // Swift returns only user/plan/state/graceUntil, or a fixed error code.
        // Offline at start: keep the panel hidden and judge again once the network returns.
        if (root.navigator?.onLine===false) {
          root.addEventListener?.('online',()=>{if(!panelRemoved)void evaluate();},{once:true});
          return;
        }
        const result=await nativeBridge.assistIdentity();
        identity=result&&typeof result.error!=='string'?result:null;
        if (!nativeLicensed() || !eligible(identity,true,true)) {removePanel(); return;}
        nativeActive=true;
        nativeUser=identity.user;
      } else {
        const response=await fetch('/whoami',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});
        identity=response.ok ? await response.json() : null;
        if (!response.ok || !eligible(identity,isNative())) {removePanel(); return;}
      }
      await ensureCopy();
      try {archive=await (await import('./gamma-assist-history.js?v=20261214-v0425')).mount({panel,t,identity});organizeModes();} catch { /* Optional archive cannot hide the consultation. */ }
      panel.dataset.assistAvailable='true'; panel.hidden=false;
      pairAllowed=!nativeBridge && identity.assistPair === true
        && ['studio','company'].includes(root.GAMMA_EDITIONS.normalizePlan(identity.plan));
      root.dispatchEvent(new CustomEvent('gamma-assist-availability'));
    } catch { removePanel(); }
    }
  })();
})(typeof window !== 'undefined' ? window : globalThis);
