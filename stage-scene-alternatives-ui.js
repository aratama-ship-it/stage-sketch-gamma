(function () {
  'use strict';
  const host = () => window.STAGE_SCENE_ALTERNATIVES_HOST;
  const anchor = document.getElementById('stage-scene-alternatives-host');
  if (!anchor) return;
  const uiText = label => window.GAMMA_UI_TEXT?.(label, document.documentElement.lang) || label;
  const differenceLabel = label => window.SHOSAI_STAGE_I18N_MODEL?.text(document.documentElement.lang, label) || uiText(label);
  const displayLabel = label => window.STAGE_SCENE_ALTERNATIVES.displayLabel(label, document.documentElement.lang, differenceLabel);
  const bar = document.createElement('div'); bar.id = 'stage-scene-alternatives'; bar.className = 'scene-alternatives';
  anchor.replaceChildren(bar);
  const tabs = document.createElement('div'); tabs.className = 'scene-alternatives-tabs'; tabs.setAttribute('aria-label', uiText('シーンの案'));
  const info = document.createElement('span'); info.className = 'scene-alternatives-info';
  const actions = document.createElement('div'); actions.className = 'scene-alternatives-actions';
  const stageRole = document.createElement('strong'); stageRole.className = 'scene-alternatives-info'; stageRole.hidden = true;
  const button = (label, handler) => { const el=document.createElement('button');el.type='button';el.textContent=uiText(label);el.className='btn-quiet';el.addEventListener('click',()=>run(handler));return el; };
  const add = button('＋ 別案を作る', ()=>host().add());
  const compare = button('案を比べる', ()=>openDialog(false));
  const preview = button('転換を試す', ()=>host().preview()); preview.title=uiText('前の採用案から、表示中の案への転換を試します');
  const edit = button('案の説明', ()=>openDialog(true));
  const adopt = button('この案を採用', ()=>openDialog(false, true));
  actions.append(add, compare, preview, stageRole, edit, adopt); bar.append(tabs,info,actions);
  const status = document.createElement('p'); status.className='scene-alternatives-error';status.setAttribute('role','status');bar.append(status);
  async function run(handler) { try { await handler(); status.textContent=''; render(); } catch(error) { status.textContent=error.message; } }
  let signature='';
  function pairRole(data, id) {
    const role = window.GAMMA_ASSIST_PAIR?.role(data?.items,id);
    if (!role) return '';
    const packs = window.SHOSAI_I18N_PACKS;
    const key = 'assist.pair.'+role;
    return packs?.[document.documentElement.lang]?.text?.[key] || packs?.en?.text?.[key] || '';
  }
  function render() {
    if (!host()) return;
    const context=host().context(), data=context.data;
    bar.hidden=context.readOnly;
    updateContext(context); updatePlanScope(context);
    const stamp=JSON.stringify([context.showId,context.sceneId,data?.adoptedId,context.readOnly,document.documentElement.lang]);
    const reverted=refreshRecent(context);
    if (stamp!==lastChange || reverted) {
      lastChange=stamp;
      if (studyCopy?.compare && distributionRefreshTimer===undefined && (reverted || !region.hidden)) void compareStudyAgain();
      else if (recent || reverted || !region.hidden) syncDistribution(context);
    }
    const next=JSON.stringify([document.documentElement.lang,context.sceneId,data?.adoptedId,context.currentId,data?.items.map(item=>[item.id,item.label,item.description,item.assistPair,item.basedOnId]),context.readOnly,context.canPreview]);
    if (signature===next) return; signature=next;
    tabs.replaceChildren();
    const items=data?.items || [{id:'initial',label:'A案'}];
    for (const item of items) {
      const selected=data ? item.id===context.currentId : true;
      const adopted=data ? item.id===data.adoptedId : true;
      const role = window.GAMMA_ASSIST_PAIR ? pairRole(data,item.id) : '';
      const tab=button(displayLabel(item.label)+(role ? ' · '+role : '')+(adopted ? (' · ' + differenceLabel('採用')) : ''),()=>data && host().view(item.id));
      tab.setAttribute('aria-pressed',String(selected));tab.title=item.description ? differenceLabel(item.description) : displayLabel(item.label);
      tabs.append(tab);
    }
    const current=data?.items.find(item=>item.id===context.currentId);
    const accepted=data?.items.find(item=>item.id===data.adoptedId);
    if (window.GAMMA_ASSIST_PAIR) {
      const role = pairRole(data,context.currentId);
      const packs = window.SHOSAI_I18N_PACKS;
      const currentLabel = packs?.[document.documentElement.lang]?.text?.['assist.pair.onStage'] || packs?.en?.text?.['assist.pair.onStage'];
      stageRole.hidden = !role;
      stageRole.textContent = role ? currentLabel?.replace('{role}',role) || role : '';
    }
    info.textContent = differenceLabel(current && current.id !== data.adoptedId
      ? '{name}を編集中 · 通し再生・共有は{adopted}' : '{name}を編集中 · 採用中')
      .replace('{name}', displayLabel(current?.label || accepted?.label || 'A案'))
      .replace('{adopted}', displayLabel(accepted?.label || 'A案'));
    preview.disabled=!context.canPreview; compare.disabled=!data || data.items.length<2; edit.disabled=!data;
    adopt.hidden=!data || data.adoptedId===context.currentId;
    add.disabled=!!data && data.items.length>=26;
  }
  const dialog=document.createElement('dialog'); dialog.className='scene-alternatives-dialog';dialog.setAttribute('aria-labelledby','scene-alternatives-heading');document.body.append(dialog);
  function element(tag,text,className) { const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el; }
  function openDialog(metadataOnly=false, adopting=false) {
    const context=host().context(),data=context.data;if(!data)return;
    const current=data.items.find(item=>item.id===context.currentId);
    dialog.replaceChildren();
    const heading=element('h2',`${context.title} — ${metadataOnly?'案の説明':'案を比べる'}`);heading.id='scene-alternatives-heading';
    const close=button('閉じる',()=>dialog.close());close.classList.add('scene-alternatives-close');
    dialog.append(heading,close);
    const error=element('p','','scene-alternatives-error');error.setAttribute('role','alert');
    const safe=fn=>async()=>{try{await fn();error.textContent='';}catch(e){error.textContent=e.message;}};
    if(metadataOnly) {
      const description=element('input');description.value=current.description || '';description.maxLength=240;
      const useWhen=element('textarea');useWhen.value=current.useWhen || '';useWhen.maxLength=500;useWhen.rows=3;
      for(const [label,input] of [['案の説明',description],['この案を使う条件',useWhen]]) { const wrap=element('label',label);wrap.append(input);dialog.append(wrap); }
      dialog.append(button('説明を保存',safe(()=>{host().metadata(description.value,useWhen.value);dialog.close();})));
      const remove=button(`${current.label}を削除`,()=>{
        host().remove(current.id);dialog.close();
      });remove.disabled=current.id===data.adoptedId;dialog.append(remove,error);dialog.showModal();return;
    }
    const selectors=element('div',undefined,'scene-alternatives-selectors');
    function selector(label,value) { const wrap=element('label',label),select=element('select');for(const item of data.items){const option=element('option',item.label+(item.id===data.adoptedId?'（採用）':''));option.value=item.id;select.append(option);}select.value=value;wrap.append(select);selectors.append(wrap);return select; }
    const left=selector('左の案',data.adoptedId),right=selector('右の案',current.id!==data.adoptedId?current.id:data.items.find(item=>item.id!==current.id).id);
    const viewWrap=element('label','図'),view=element('select');for(const [value,label] of [['plan','平面図'],['front','正面図']]){const option=element('option',label);option.value=value;view.append(option);}viewWrap.append(view);selectors.append(viewWrap);
    const panels=element('div',undefined,'scene-alternatives-comparison');
    const differences=element('p'),timing=element('p'),fixed=element('p',undefined,'scene-alternatives-muted');
    const accept=button('右の案を採用',safe(async()=>{
      accept.disabled=true;
      try { await host().adopt(right.value);dialog.close(); } finally {accept.disabled=false;}
    }));
    const draw=()=>{
      const result=host().compare(left.value,right.value,view.value);panels.replaceChildren();
      [left,right].forEach((select,index)=>{const item=data.items.find(item=>item.id===select.value),figure=element('figure');const image=element('img');image.src=result.images[index];image.alt=`${item.label}の${view.value==='plan'?'平面図':'正面図'}`;figure.append(image,element('figcaption',item.label+(item.id===data.adoptedId?' · 採用中':'')+(item.description?' — '+item.description:'')));if(item.useWhen)figure.append(element('p','使う条件: '+item.useWhen));panels.append(figure);});
      const labels=result.differences.map(label=>{
        const text=differenceLabel(label);
        return label==='配置・姿勢・持ち物'&&result.movementNames?.length
          ? text+' ('+result.movementNames.join(', ')+')' : text;
      });
      differences.textContent=labels.length?'違い: '+labels.join(' / '):'内容は同じです。';
      const delta=Math.round((result.seconds[1]-result.seconds[0])*10)/10;
      timing.textContent=`時間（転換を含む）: ${result.seconds[0]}秒 → ${result.seconds[1]}秒（${delta>0?'+':''}${delta}秒） · シーンキュー ${result.cues[0]}件 → ${result.cues[1]}件`;
      fixed.textContent='採用すると通し再生・共有・書き出しに反映します。前後の転換は採用後に確認してください。セクションの固定時刻キューは共通です。';
      accept.textContent=`${data.items.find(item=>item.id===right.value).label}を採用`;accept.disabled=right.value===data.adoptedId;
    };
    for(const select of [left,right,view])select.addEventListener('change',()=>run(draw));
    dialog.append(selectors,panels,differences,timing,fixed,accept,error);dialog.showModal();draw();
    if(adopting)accept.focus();
  }

  function refreshRecent(context) {
    if (!recent) return false;
    const {data}=context;
    const plan=recent.sceneId===context.sceneId ? data?.items.find(item=>item.id===data.adoptedId)
      : host().adoptedPlan?.(recent.sceneId);
    if (plan===undefined && recent.sceneId!==context.sceneId) return false;
    if (recent.id===plan?.id) return false;
    recent=plan ? {...recent,id:plan.id,label:plan.label,reverted:true} : null;
    return true;
  }

  const distributionModel = () => window.STAGE_DISTRIBUTION_DIFFERENCES;
  const loadDistributionModel = () => distributionModel()
    ? Promise.resolve(distributionModel())
    : import('./stage-distribution-differences.js').then(distributionModel);
  const words = (key, values = {}) => differenceLabel(distributionModel().text[key])
    .replace(/\{(\w+)\}/g,(match,name)=>values[name] ?? match);
  const language = () => document.documentElement.lang || 'ja';
  const time = (value, style) => new Intl.DateTimeFormat(language(),style).format(new Date(value));
  const checkedTime = value => time(value,new Date(value).toDateString()===new Date(Date.now()).toDateString()
    ? {hour:'2-digit',minute:'2-digit'} : {dateStyle:'short',timeStyle:'short'});
  const joinScenes = values => values.join(language()==='ja' ? '、' : ', ');
  const withParenthetical = (label, detail) => language()==='ja' ? label+'（'+detail+'）' : label+' ('+detail+')';
  const entryButton = (id, handler) => {
    const control = element('button',undefined,'btn-quiet stage-distribution-differences-button');
    control.type='button'; if (id) control.id=id;
    if (id?.endsWith('differences') || id==='stage-distribution-differences-open')
      control.setAttribute('aria-controls','stage-distribution-differences');
    control.addEventListener('click',event => handler(event.currentTarget));
    return control;
  };
  const scope = element('p',undefined,'stage-scene-plan-scope');
  scope.id='stage-scene-plan-scope'; scope.hidden=true;
  document.querySelector?.('[data-panel="scenes"] > .stage-panel-body')?.prepend(scope);
  function updatePlanScope(context) {
    const fields=window.STAGE_SCENE_ALTERNATIVES?.fields;
    const table=fields && distributionModel()?.planScope(context.data?.items.length || 1,fields);
    scope.hidden=!context.distributionAvailable || !table;
    if (scope.hidden) return;
    const local=[['pieces','sceneSettings'],['lighting','lighting'],['sceneCue','sceneCues']];
    const shared=[['script','台本'],['audio','音源'],['venue','劇場']];
    const join=values=>values.join(document.documentElement.lang==='ja'?'・':', ');
    const text=words('scope',{
      fields:join(local.filter(([key])=>table[key]==='plan').map(([,key])=>words(key))),
      common:join(shared.filter(([key])=>table[key]==='common').map(([,label])=>differenceLabel(label))),
    });
    if (scope.textContent!==text) scope.textContent=text;
  }
  const summary = element('div',undefined,'scene-alternatives-status scene-alternatives-distribution-status');
  summary.id='stage-distribution-differences-summary'; summary.hidden=true;
  const notice = element('span'), noticeEntry = entryButton('stage-distribution-differences-open', openDistribution);
  summary.append(notice,noticeEntry); bar.append(summary);
  const announcement = element('span',undefined,'stage-distribution-differences-sr');
  announcement.id='stage-distribution-differences-announcement'; announcement.setAttribute('role','status'); bar.append(announcement);

  const region = element('section',undefined,'stage-distribution-differences');
  region.id='stage-distribution-differences'; region.hidden=true;
  region.setAttribute('role','region');
  const heading = element('h2'); heading.id='stage-distribution-differences-heading'; heading.tabIndex=-1;
  region.setAttribute('aria-labelledby',heading.id);
  const close = entryButton('stage-distribution-differences-close',()=>closeDistribution());
  const header = element('header'); header.append(heading,close);
  const loading = element('p'); loading.hidden=true;
  const rowList = element('div'); rowList.id='stage-distribution-differences-rows';
  const footnote = element('p',undefined,'scene-alternatives-muted');
  region.append(header,loading,rowList,footnote); document.body.append(region);
  const qEntry = entryButton('q-owner-distribution-differences',openDistribution);
  const qReadOnlyEntry = entryButton('q-owner-readonly-distribution-differences',openDistribution);
  const studyEntry = entryButton('study-owner-distribution-differences',openDistribution);
  qEntry.hidden=qReadOnlyEntry.hidden=studyEntry.hidden=true;
  for (const control of [qEntry,qReadOnlyEntry,studyEntry,noticeEntry,close]) control.setAttribute('data-contract-view','');
  let mountedStudyEntry=false, studyComparison=0, studyComparing=false;
  let distributionRefreshTimer, studyEdit=0;
  let openedFrom, showId, recent, qCopies=[], studyCopy, generation=0, reading=false, pendingAction=false, actionError='', mountedQEntry=false;
  let rows=[], documentRows=[], lastChange='', modelRequested=false;
  const expandedPositions=new Set();

  function closeDistribution(restoreFocus = true) {
    region.hidden=true;
    expandedPositions.clear();
    if (restoreFocus && openedFrom?.isConnected && !openedFrom.hidden) openedFrom.focus();
    openedFrom=null;
  }
  function keepButtonSpace(event) {
    if (!event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
        && (event.code==='Space' || event.key===' ') && event.target?.closest?.('button')) event.stopPropagation();
  }
  summary.addEventListener('keydown',keepButtonSpace);
  region.addEventListener('keydown',event => {
    keepButtonSpace(event);
    if (event.key!=='Escape') return;
    event.preventDefault(); event.stopPropagation(); closeDistribution();
  });

  function updateContext(context) {
    if (showId!==context.showId) {
      showId=context.showId; generation++; qCopies=[]; studyCopy=undefined; recent=null;
      if (distributionRefreshTimer!==undefined) clearTimeout(distributionRefreshTimer);
      distributionRefreshTimer=undefined;
      documentRows=[];
      summary.hidden=true; notice.textContent='';
      studyComparison++; studyComparing=false;
      reading=false; pendingAction=false; actionError=''; closeDistribution(false);
    }
    if (!context.distributionAvailable && !region.hidden) closeDistribution(false);
    if (!mountedQEntry && window.STAGE_Q_DISTRIBUTION && distributionModel()) {
      window.STAGE_Q_DISTRIBUTION.mountEntry(qEntry,qReadOnlyEntry); mountedQEntry=true;
    }
    if (!mountedStudyEntry && window.STAGE_STUDY_DISTRIBUTION && distributionModel()) {
      window.STAGE_STUDY_DISTRIBUTION.mountEntry(studyEntry); mountedStudyEntry=true;
    }
    if (distributionModel()) {
      qEntry.textContent=qReadOnlyEntry.textContent=studyEntry.textContent=words('title');
      studyEntry.hidden=!context.distributionAvailable;
      const contract = window.SHOSAI_STAGE_CUE_SHEET_HOST?.contractViewing?.();
      qEntry.hidden=!context.distributionAvailable || Boolean(contract);
      qReadOnlyEntry.hidden=!context.distributionAvailable || !contract;
    }
    if (context.distributionAvailable && !distributionModel() && !modelRequested) {
      modelRequested=true;
      void loadDistributionModel().then(render,()=>{modelRequested=false;});
    }
  }

  function getDocumentRows() {
    const model=distributionModel(), bridge=host();
    const output=[];
    for (const copy of qCopies) {
      const name=copy.department && window.STAGE_Q_DISTRIBUTION?.departmentLabel?.(copy.department);
      const row={...copy,material:model.text.q,target:name,actionLabel:words('republish',{name})};
      if (copy.sheet) {
        try {
          const diff=model.compareQ(copy.sheet,bridge.distributionQSheet(copy.department));
          Object.assign(row,diff,{state:copy.state || diff.state,comparisonState:diff.state});
        } catch { row.state='unavailable'; }
      }
      output.push(row);
    }
    try {
      const basis=bridge.distributionDocument();
      const distribution=window.ROSDistribution;
      if (basis && distribution) output.push(...model.runOfShowRows(basis.document,basis.numbers,distribution).map(row=>({
        ...row,action:openRunOfShowDistribution,actionLabel:words('openDistribution'),
      })));
    } catch { output.push({id:'distribution',material:model.text.distribution,state:'unavailable'}); }
    return output;
  }

  function getRows(context, refreshDocuments) {
    const model=distributionModel();
    if (refreshDocuments) documentRows=getDocumentRows();
    const output=[...documentRows];
    if (studyCopy) {
      const copy=studyComparing ? {id:'study',state:'checking'} : studyCopy;
      output.push({...copy,material:model.text.study,target:model.text.performers,actionLabel:words('updateStudy')});
    }
    return model.list(output,{readOnly:context.readOnly || pendingAction});
  }

  function updateNotice(announce = false) {
    if (!recent) { summary.hidden=true; notice.textContent=''; return; }
    const affected=rows.filter(row=>row.state==='changed' || row.comparisonState==='changed'
      || row.state==='unpublished' && row.id.startsWith('distribution:'));
    const materials=[...new Set(affected.map(row=>row.target
      ? withParenthetical(differenceLabel(row.material),differenceLabel(row.target)) : differenceLabel(row.material)))];
    const result=words(recent.reverted ? 'currentPlan' : 'adopted',{scene:recent.number,plan:displayLabel(recent.label)});
    const detail=materials.length ? ' '+words('summary',{materials:materials.join('・')}) : '';
    const reasons=new Set();
    if (reading || studyComparing || distributionRefreshTimer!==undefined) reasons.add(words('checking'));
    if (!studyCopy) reasons.add(withParenthetical(words('study'),words('unchecked')));
    for (const row of rows) {
      if (row.positionStatus) {
        reasons.add(withParenthetical(row.target,words(positionStatusLabel(row))));
        continue;
      }
      if (!['unavailable','language','published','unchecked','expired','revoked'].includes(row.state)) continue;
      const state=row.state==='published' ? 'unchecked' : row.state;
      reasons.add(withParenthetical(differenceLabel(row.department && row.target || row.material),words(state)));
    }
    summary.hidden=!materials.length && !reasons.size;
    notice.textContent=[result+detail,...reasons].join(' '); noticeEntry.textContent=words('list');
    if (announce) announcement.textContent=result+detail;
  }

  const positionStatusLabel = row => row.positionStatus==='previous-missing' ? 'positionsIncomparable' : 'positionsUnchecked';

  function rowText(row) {
    const lines=[];
    const showDate=row.date && Number.isFinite(Date.parse(row.date));
    if (row.version != null && showDate) lines.push(words('version',{version:row.version,date:time(row.date,{dateStyle:'short',timeStyle:'short'})}));
    if (row.state==='unavailable' && row.positionStatus) lines.push(words('noItemChanges'));
    else lines.push(row.state==='unavailable' && row.checkedAt
      ? words('cached',{time:checkedTime(row.checkedAt)}) : words(row.state));
    if (row.positionStatus) lines.push(words(positionStatusLabel(row)));
    if (row.positionStatus==='previous-missing') lines.push(words('previousPositionsMissing'));
    if (row.state!=='language' && row.comparisonState==='language') lines.push(words('language'));
    if (row.content?.length) lines.push(words('content',{scenes:joinScenes(row.content.map(({scene,count})=>words('rowCount',{scene,count})))}));
    if (row.timing?.length) {
      const scenes=row.timingTail ? words('onwards',{scene:row.timingTail}) : joinScenes(row.timing);
      lines.push(words('timing',{scenes}));
    }
    if (row.drawing?.length) lines.push(words('drawing',{scenes:joinScenes(row.drawing)}));
    if (row.cues?.length) lines.push(words('cues',{scenes:joinScenes(row.cues)}));
    if (row.other?.length) lines.push(words('other',{scenes:joinScenes(row.other)}));
    if (row.changes?.length) lines.push(words('items',{count:row.changes.reduce((count,change)=>count+Math.max(change.fields.length,1),0)}));
    return lines;
  }

  function positionDisclosure(row, index) {
    const changes=element('ul',undefined,'stage-distribution-positions-list');
    changes.id='stage-distribution-positions-'+index;
    changes.setAttribute('role','list');
    for (const {name,numbers} of row.positionChanges) {
      const item=element('li');
      item.append(element('span',name),element('span',joinScenes(numbers)));
      changes.append(item);
    }
    const toggle=entryButton('',() => setExpanded(changes.hidden));
    toggle.textContent=words('positionChanges',{count:row.positionChanges.length});
    toggle.dataset.distributionPositionToggle=row.id;
    toggle.setAttribute('aria-controls',changes.id);
    toggle.setAttribute('data-contract-view','');
    toggle.setAttribute('aria-label',withParenthetical(toggle.textContent,row.target));
    function setExpanded(expanded) {
      if (expanded) expandedPositions.add(row.id);
      else expandedPositions.delete(row.id);
      changes.hidden=!expanded;
      toggle.setAttribute('aria-expanded',String(expanded));
    }
    setExpanded(expandedPositions.has(row.id));
    return {toggle,changes};
  }

  function paintRows() {
    if (region.hidden) return;
    const checking=reading || studyComparing || distributionRefreshTimer!==undefined;
    region.setAttribute('aria-busy',String(checking || pendingAction));
    loading.hidden=!checking && !actionError;
    loading.textContent=actionError || words('checking');
    const focused=document.activeElement?.dataset;
    let focusTarget;
    const cards=rows.map((row,index)=>{
      const card=element('article',undefined,'stage-distribution-differences-row');
      card.dataset.material=row.id; card.dataset.state=row.state;
      const label=element('div',undefined,'stage-distribution-differences-material');
      label.append(element('h3',differenceLabel(row.material)));
      if (row.target) label.append(element('p',row.id.startsWith('distribution:') ? row.target : differenceLabel(row.target)));
      const details=element('div');
      for (const text of rowText(row)) details.append(element('p',text));
      if (row.reply) details.append(element('p',differenceLabel(row.reply)));
      if (row.limit) details.append(element('p',words('limit')));
      if (row.changes?.length) {
        const fields=element('ul');
        for (const change of row.changes) {
          const title=[change.scene,change.title].filter(Boolean).join(' ');
          fields.append(element('li',title+' · '+(change.fields.length ? change.fields : [change.kind]).map(differenceLabel).join('・')));
        }
        details.append(fields);
      }
      if (row.positionChanges?.length) {
        const {toggle,changes}=positionDisclosure(row,index);
        details.append(toggle,changes);
        if (focused?.distributionPositionToggle===row.id) focusTarget=toggle;
      }
      card.append(label,details);
      if (row.action || row.id==='study' && row.version!=null) {
        const control=entryButton('',()=>runDistributionAction(row));
        control.textContent=row.actionLabel; control.disabled=!row.canAct || reading;
        control.dataset.distributionAction=row.id; card.append(control);
        if (focused?.distributionAction===row.id && !control.disabled) focusTarget=control;
      }
      return card;
    });
    rowList.replaceChildren(...cards);
    if (focused?.distributionAction || focused?.distributionPositionToggle) {
      (focusTarget || heading).focus({preventScroll:true});
    }
  }

  function syncDistribution(context, {announce=false,refreshDocuments=distributionRefreshTimer===undefined} = {}) {
    if (!context.distributionAvailable || !distributionModel()) return;
    rows=getRows(context,refreshDocuments); updateNotice(announce); paintRows();
  }

  async function readPublications({study = false} = {}) {
    const model=distributionModel(), id=showId, ticket=++generation;
    const stamp=lastChange, edit=studyEdit;
    reading=true; syncDistribution(host().context());
    const settle=async (read, assign, fallback) => {
      let result;
      try { result=await read(); } catch { result=fallback; }
      if (ticket!==generation || id!==host()?.context().showId) return;
      await assign(result);
      if (ticket===generation && id===host()?.context().showId) syncDistribution(host().context());
    };
    const jobs=[];
    if (window.STAGE_Q_DISTRIBUTION) jobs.push(settle(
      ()=>window.STAGE_Q_DISTRIBUTION.read(id,model),value=>{qCopies=value;},[{id:'q',state:'unavailable'}],
    ));
    if (study && window.STAGE_STUDY_DISTRIBUTION) jobs.push(settle(
      ()=>window.STAGE_STUDY_DISTRIBUTION.read(id,model),value=>{
        studyComparison++; studyCopy=value;
        if (distributionRefreshTimer!==undefined && value.compare) return;
        studyComparing=false;
        if ((stamp!==lastChange || edit!==studyEdit) && value.compare) return compareStudyAgain();
      },{id:'study',state:'unavailable'},
    ));
    await Promise.all(jobs);
    if (ticket!==generation || id!==host()?.context().showId) return;
    reading=false; syncDistribution(host().context());
  }

  async function compareStudyAgain({refreshDocuments=distributionRefreshTimer===undefined} = {}) {
    if (!studyCopy?.compare || showId!==host()?.context().showId) return;
    const copy=studyCopy, ticket=++studyComparison;
    studyComparing=true; syncDistribution(host().context(),{refreshDocuments});
    let result;
    try { result=await copy.compare(); }
    catch { result={state:copy.state==='unavailable' ? 'unavailable' : 'unchecked',
      comparisonState:undefined,drawing:undefined,cues:undefined,other:undefined}; }
    if (copy!==studyCopy || ticket!==studyComparison) return;
    studyComparing=false; studyCopy={...copy,...result};
    syncDistribution(host().context(),{refreshDocuments:false});
  }

  async function openDistribution(trigger) {
    const context=host()?.context();
    if (!context?.distributionAvailable) return;
    if (!distributionModel()) {
      try { await loadDistributionModel(); } catch { return; }
    }
    if (context.showId!==host()?.context().showId || !host().context().distributionAvailable) return;
    updateContext(context);
    const container=trigger?.closest?.('#stage-session-panel') || document.body;
    if (region.parentElement!==container) container.append(region);
    openedFrom=trigger; actionError=''; region.hidden=false;
    heading.textContent=words('title'); close.textContent=words('close'); footnote.textContent=words('paper');
    heading.focus(); await readPublications({study:true});
  }

  async function openRunOfShowDistribution() {
    const id=showId;
    await host().openRunOfShow();
    const frame=document.getElementById('gamma-run-of-show-frame');
    if (window.GAMMA_WORKSPACE?.mode()!=='run-of-show' || !frame) throw Error();
    const editor=()=>frame.contentWindow?.GAMMA_RUN_OF_SHOW_EDITOR;
    if (!editor()) {
      await new Promise((resolve,reject)=>{
        const ready=()=>{clearTimeout(timer); resolve();};
        const timer=setTimeout(()=>{frame.removeEventListener('load',ready); reject(Error());},15000);
        frame.addEventListener('load',ready,{once:true});
      });
    }
    const context=host().context();
    if (id!==context.showId || context.readOnly || window.GAMMA_WORKSPACE.mode()!=='run-of-show' || !editor()?.openDistribution()) throw Error();
    closeDistribution(false);
  }

  async function runDistributionAction(row) {
    if (!row.canAct || host().context().readOnly || pendingAction || reading) return;
    const id=showId;
    pendingAction=true; actionError=''; syncDistribution(host().context());
    try { await row.action(); }
    catch { actionError=words('unavailable'); }
    finally {
      if (id===showId) {
        pendingAction=false;
        if (!region.hidden) await readPublications({study:row.id==='study'});
      }
    }
  }

  function adopted(result) {
    const context=host().context();
    if (!context.distributionAvailable || !distributionModel()) return false;
    render(); recent=result;
    const studyWasRead=Boolean(studyCopy?.compare);
    reading=true;
    if (region.hidden && studyWasRead && distributionRefreshTimer===undefined) void compareStudyAgain();
    syncDistribution(context,{announce:true});
    void readPublications({study:!region.hidden});
    return true;
  }

  window.addEventListener('gamma-contract-change',render);
  window.addEventListener('stage-run-of-show-change',()=>{
    const context=host()?.context();
    if (!context?.distributionAvailable || showId!==context.showId) return;
    studyEdit++;
    const visible=recent || !region.hidden;
    if (!visible && !studyCopy?.compare) return;
    if (studyCopy?.compare) { studyComparison++; studyComparing=true; }
    const alreadyScheduled=distributionRefreshTimer!==undefined;
    clearTimeout(distributionRefreshTimer);
    distributionRefreshTimer=setTimeout(()=>{
      distributionRefreshTimer=undefined;
      const current=host()?.context();
      if (!current?.distributionAvailable || showId!==current.showId) { studyComparing=false; return; }
      const refreshDocuments=Boolean(recent || !region.hidden);
      if (studyCopy?.compare) void compareStudyAgain({refreshDocuments});
      else if (refreshDocuments) syncDistribution(current);
    },400);
    if (visible && !alreadyScheduled) syncDistribution(context,{refreshDocuments:false});
  });
  window.STAGE_SCENE_ALTERNATIVES_UI=Object.freeze({render,adopted,openDistribution,displayLabel});
  render();
})();
