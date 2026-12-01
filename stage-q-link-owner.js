(() => {
  'use strict';
  const panel = document.getElementById('q-owner'), controls = document.getElementById('q-owner-controls');
  if (!panel || !controls) return;
  const language = () => document.documentElement.lang || 'ja';
  const t = key => language() === 'ja' ? key : window.SHOSAI_STAGE_I18N_MODEL?.say(language(), key, window.SHOSAI_I18N.text[key] || key) || window.SHOSAI_I18N_PACKS?.[language()]?.text?.[key] || key;
  const host = () => window.SHOSAI_STAGE_CUE_SHEET_HOST;
  const tokenPattern = /^[a-f0-9]{48}$/;
  const node = (tag,text,cls) => { const el=document.createElement(tag);if(text)el.textContent=t(text);if(cls)el.className=cls;return el; };
  let busy=false, links=[], contextId=null, service=false, status, pending, department, expiryMode, expiryDate, publish, update, revoke, copy, field, dates;
  const date = value => new Date(value).toLocaleString(language());
  const record = () => links.find(link=>link.department===department.value && link.showId===contextId && !link.revokedAt);
  const publicationContext = () => {
    if (!host()?.available() || host().readOnly()) throw new Error('q-read-only');
    const value=host().publicationContext();
    if (!value) throw new Error('q-read-only');
    return value;
  };
  const snapshot = (key = department.value) => {
    if (!host()?.available() || host().readOnly()) throw new Error('q-read-only');
    const value=host().publicationSnapshot(key);
    if (!value) throw new Error('q-read-only');
    return value;
  };
  let comparisonCache;
  const allowed = () => host()?.available() && !host().readOnly()
    && (service || comparisonCache?.verified && host().publicationContext()?.showId === comparisonCache.showId)
    && window.GAMMA_CONTRACT?.decision('studyLinks').allowed !== false;
  const message = error => t(error.message === 'q-read-only' ? '閲覧リンクの公開は編集できる主催者だけが行えます。'
    : error.message === 'q-context-changed' ? 'ショーが切り替わりました。欄を開き直してください。'
    : error.message === 'invalid-expiry' ? '現在より後の日時を指定してください。'
    : error.message === 'invalid-q-sheet' || error.message === 'q-sheet-too-large' || error.status === 413 ? 'Qシートの項目か容量が上限を超えています。公開内容を確認してください。'
    : error.message === 'link-expired' ? 'この閲覧リンクは期限切れです。'
    : error.message === 'q-links-full' ? '閲覧リンクの保管上限に達しました。'
    : error.message === 'q-service' ? '閲覧リンクの公開はγ専用ホストで使えます。'
    : error.message === 'q-link-exists' ? '発行済みのリンクがあります。欄を開き直してください。'
    : error.message === 'q-revision-conflict' ? '別の端末かタブで公開し直されています。読み直してから公開し直してください'
    : error.message === 'q-not-published' ? '公開されていません。もう一度公開し直してください'
    : '操作できませんでした。接続とログインを確認し、欄を開き直してください。');
  async function api(path, method='GET', body, publicView=false) {
    if (['POST','PUT'].includes(method) && !allowed()) throw new Error('q-read-only');
    const response=await fetch((publicView?'/q/api/view/':'/q/api/owner/')+path,{method,credentials:publicView?'omit':'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
    let result;
    try { result=await response.json(); } catch (error) { if(response.ok)throw error; }
    if(!response.ok)throw Object.assign(new Error(result?.error||'q-unavailable'),{status:response.status});
    return result;
  }
  function renderCueTimingCount() {
    pending.textContent = host()?.cueTimingCount?.() || '';
    pending.hidden = !pending.textContent;
  }
  function render() {
    renderCueTimingCount();
    const link=record(), expired=link?.expiresAt && Date.now()>=Date.parse(link.expiresAt);
    publish.disabled=busy || !allowed() || Boolean(link); update.disabled=busy || !allowed() || !link || Boolean(expired);
    revoke.disabled=busy || !service || !link || host()?.readOnly(); copy.disabled=busy || !link || Boolean(expired);
    department.disabled=busy; expiryMode.disabled=busy || Boolean(link); expiryDate.disabled=busy || Boolean(link);
    expiryDate.hidden=expiryMode.value!=='dated';
    field.value=link ? window.GAMMA_LINK_ISSUER.qUrl(link.token,language()) : '';
    field.hidden=!link; copy.hidden=!link; update.hidden=!link; revoke.hidden=!link;
    dates.textContent=link ? t('公開日時')+': '+date(link.publishedAt)+' · '+t('リンクの期限')+': '+(link.expiresAt?date(link.expiresAt):t('期限なし')) : '';
    publish.title=update.title=allowed()?'':window.GAMMA_CONTRACT?.message('studyLinks')||t('閲覧リンクの公開は編集できる主催者だけが行えます。');
    if(expired){status.textContent=t('この閲覧リンクは期限切れです。');status.dataset.error='true';}
  }
  async function task(action) {
    if(busy)return;busy=true;status.textContent=t('処理中…');delete status.dataset.error;render();
    try{await action();return true;}
    catch(error){status.textContent=message(error);status.dataset.error='true';return false;}
    finally{busy=false;render();}
  }
  async function load() {
    if(busy)return;
    service=false;links=[];contextId=null;
    await task(async()=>{
      const context=publicationContext();contextId=context.showId;
      const who=await fetch('/whoami',{credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
      if(!who.ok || !who.headers.get('Content-Type')?.includes('application/json'))throw new Error('q-service');
      const identity=await who.json();if(typeof identity.user!=='string')throw new Error('q-service');
      window.GAMMA_CONTRACT?.update(identity);service=true;
      const result=await api('shows/'+encodeURIComponent(context.showId));
      if(publicationContext().showId!==context.showId)throw new Error('q-context-changed');
      links=result.links;status.textContent='';
    });
  }
  async function readPublication(link) {
    if (!tokenPattern.test(link.token)) throw new Error('q-unavailable');
    const current = await api(link.token,'GET',undefined,true);
    if (!Number.isSafeInteger(current?.revision) || current.revision < 1 || !Number.isFinite(Date.parse(current.publishedAt)) || !current.sheet)
      throw new Error('q-unavailable');
    return current;
  }
  async function readDifferences(showId, model) {
    if (comparisonCache?.showId !== showId) comparisonCache = {showId,links:[],sheets:new Map(),request:0};
    const cache = comparisonCache, request = ++cache.request;
    let links, error;
    try {
      const result = await api('shows/'+encodeURIComponent(showId));
      if (!Array.isArray(result.links)) throw new Error('q-unavailable');
      links = result.links.filter(link => link.showId === showId && tokenPattern.test(link.token));
      if (cache.request === request) {
        cache.links = links;
        cache.verified = true;
        const tokens = new Set(links.map(link=>link.token));
        for (const token of cache.sheets.keys()) if (!tokens.has(token)) cache.sheets.delete(token);
      }
    } catch (cause) {
      error = cause;
      links = cache.links;
      if (cache.request === request) cache.verified = false;
    }
    if (error && !links.length) return [{id:'q',state:'unavailable'}];
    return Promise.all(links.map(async link => {
      const item = {id:'q:'+link.department, department:link.department, version:link.revision, date:link.publishedAt};
      const state = model.linkState(link);
      if (state) return {...item,state};
      try {
        if (error) throw error;
        const current = await readPublication(link);
        const sheet = window.STAGE_Q_LINK_MODEL.validate(current.sheet);
        if (sheet.department !== link.department) throw new Error('q-unavailable');
        const published = {...link,revision:current.revision,publishedAt:current.publishedAt};
        const last = {sheet,version:current.revision,date:current.publishedAt,checkedAt:Date.now()};
        if (cache.request === request) cache.sheets.set(link.token,last);
        return {...item,...last,state:null,disabled:!allowed(),action:async () => {
          if (comparisonCache !== cache || host()?.publicationContext()?.showId !== showId) return;
          if (!await publishCopy(true,published)) throw Error(status.textContent);
        }};
      } catch (cause) {
        const state = model.readFailure(cause);
        return {...item,...(state === 'unavailable' && cache.sheets.get(link.token)),state};
      }
    }));
  }
  async function confirmPublication(showPath, prior, sheet, expiresAt) {
    // A different writer can advance to the same revision. Compare the sent
    // department copy as well as the revision before advancing the local link.
    const link = prior || (await api(showPath)).links.find(v =>
      v.department===sheet.department && v.expiresAt===expiresAt && !v.revokedAt);
    if (!link) return null;
    let current;
    try { current=await readPublication(link); }
    catch (error) { if (error.status===404) return null; throw error; }
    if (current.revision!==(prior?.revision ?? 0)+1 || JSON.stringify(current.sheet)!==JSON.stringify(sheet)) return null;
    return {...link,revision:current.revision,publishedAt:current.publishedAt,title:sheet.showTitle};
  }
  async function publishCopy(republish, selectedLink) {
    return task(async()=>{
      const context=publicationContext(), expectedShowId=selectedLink?.showId ?? contextId;
      if(context.showId!==expectedShowId)throw new Error('q-context-changed');
      const {sheet}=snapshot(selectedLink?.department);
      const prior=republish ? selectedLink || record() : null;
      if(republish && !Number.isSafeInteger(prior?.revision))throw new Error('q-unavailable');
      let expiresAt=null;
      if(!republish && expiryMode.value==='dated'){
        const ms=new Date(expiryDate.value).getTime();if(!Number.isFinite(ms)||ms<=Date.now())throw new Error('invalid-expiry');expiresAt=new Date(ms).toISOString();
      }
      const showPath='shows/'+encodeURIComponent(context.showId);
      let link;
      try {
        const result=republish ? await api('links/'+prior.token,'PUT',{sheet,expectedRevision:prior.revision})
          : await api(showPath,'POST',{sheet,expiresAt});
        link=result?.link;
        if (!link || !tokenPattern.test(link.token) || (prior && link.token!==prior.token)
          || link.showId!==context.showId || link.department!==sheet.department
          || link.revision!==(prior?.revision ?? 0)+1 || typeof link.publishedAt!=='string') throw new Error('q-unavailable');
      } catch (error) {
        if (republish && error.status===409) throw new Error('q-revision-conflict');
        if (error.message==='q-read-only' || (error.status && error.status<500)) throw error;
        status.textContent=t('公開結果を確認中');
        link=await confirmPublication(showPath,prior,sheet,expiresAt);
      }
      if(publicationContext().showId!==context.showId || (!selectedLink && contextId!==context.showId))throw new Error('q-context-changed');
      if(!link)throw new Error('q-not-published');
      if(contextId===context.showId)links=links.filter(v=>v.department!==sheet.department).concat(link);
      status.textContent=t('公開しました。変更は自動では公開されません。');
    });
  }
  function button(text,id,action){const el=node('button',text,'stage-minor-action');el.type='button';el.id=id;el.addEventListener('click',action);return el;}
  function init() {
    panel.querySelector('summary').textContent=t('閲覧リンクを公開');
    const note=node('p','選んだ部署の写しを公開します。リンクを知る人が閲覧できます。自分のメール・LINEでリンクを渡してください。相手への通知や自動の読み直しはありません。');
    const row=node('div','','q-controls'),deptLabel=node('label','公開する部署');department=node('select','','stage-text-input');department.id='q-owner-department';
    for(const [key,label]of [['light','照明'],['music','音楽キュー'],['dialogue','セリフキュー'],['stage','舞台監督・転換'],['props','小道具'],['marks','立ち位置']]){const option=node('option',label);option.value=key;department.append(option);}deptLabel.append(department);
    const expiryLabel=node('label','リンクの期限');expiryMode=node('select','','stage-text-input');expiryMode.id='q-owner-expiry-mode';for(const [key,label]of [['none','期限なし'],['dated','日時を指定']]){const option=node('option',label);option.value=key;expiryMode.append(option);}expiryLabel.append(expiryMode);
    expiryDate=node('input','','stage-text-input');expiryDate.type='datetime-local';expiryDate.id='q-owner-expiry-date';expiryDate.autocomplete='off';expiryDate.setAttribute('aria-label',t('現地の日時'));expiryDate.setAttribute('data-1p-ignore','');expiryDate.setAttribute('data-lpignore','true');
    row.append(deptLabel,expiryLabel,expiryDate);const actions=node('div','','q-controls q-link-actions');
    publish=button('公開','q-owner-publish',()=>publishCopy(false));update=button('公開し直す','q-owner-update',()=>publishCopy(true));
    revoke=button('リンクを失効','q-owner-revoke',()=>task(async()=>{const context=publicationContext();if(context.showId!==contextId)throw new Error('q-context-changed');const link=record();const result=await api('links/'+link.token,'DELETE');links=links.map(v=>v.token===link.token?result.link:v);status.textContent=t('閲覧リンクを失効しました。');}));
    copy=button('リンクを写す','q-owner-copy',()=>task(async()=>{if(publicationContext().showId!==contextId)throw new Error('q-context-changed');await navigator.clipboard.writeText(field.value);status.textContent=t('リンクを写しました。自分のメール・LINEで渡してください。');}));
    field=node('input','','stage-text-input');field.type='url';field.id='q-owner-url';field.readOnly=true;field.setAttribute('aria-label',t('閲覧リンク'));field.autocomplete='off';
    dates=node('p');dates.id='q-owner-dates';status=node('p');status.id='q-owner-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    pending=node('span');pending.id='q-owner-cue-timing-count';pending.setAttribute('role','status');
    actions.append(publish,update,pending,copy,revoke);controls.append(note,row,actions,field,dates,status);
    department.addEventListener('change',()=>{status.textContent='';delete status.dataset.error;render();});expiryMode.addEventListener('change',render);
    panel.addEventListener('toggle',()=>{if(panel.open)load();});
    window.addEventListener?.('stage-cue-timing-review-change',renderCueTimingCount);
    window.addEventListener?.('stage-run-of-show-change',renderCueTimingCount);
    render();
  }
  function mountComparisonEntry(entry, readOnlyEntry) {
    if (status) status.after(entry);
    else controls.append(entry);
    panel.after(readOnlyEntry);
  }
  window.STAGE_Q_DISTRIBUTION = Object.freeze({read:readDifferences,mountEntry:mountComparisonEntry,
    departmentLabel:key => host()?.choices?.().find(choice => choice.kind==='department' && choice.key===key)?.label || key,
  });
  if(host())init();else window.addEventListener('stage-gamma-runtime-ready',init,{once:true});
})();
