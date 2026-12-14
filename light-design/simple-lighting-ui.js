/* Part controls share the editor's draft, persistence receipts and Undo owner. */
(()=>{
'use strict';
if(parent===window||!window.GAMMA_LIGHT_EDITOR||new URLSearchParams(location.search).get('public')==='1')return;
const P=GAMMA_PART_LIGHTING,F=GAMMA_PART_LIGHTING_FLOW,M=GAMMA_SIMPLE_LIGHT_MODEL,{state,hooks,detailPreview}=__RIG,clone=M.clone;
const T=(key,values={})=>(window.GAMMA_LIGHT_UI_TEXT?.(key)||key).replace(/\{(\w+)\}/g,(all,k)=>values[k]??all);
let adjustmentTemplate=null,pendingOpenPartId='';
let mirrorBaseline='';
// Consultation drafts bind to an existing Q ID or null for the opening.
// Undefined retains the ordinary simple editor's new-Q workflow.
let assistCueId;
const mirrorSettings=()=>(state.rig?.fixtures||[]).filter(f=>f.kind==='mirrorball').map(f=>({id:f.id,...(Object.hasOwn(f,'mirrorBall')?{mirrorBall:clone(f.mirrorBall)}:{})}));
const mirrorPending=()=>!!mirrorBaseline&&JSON.stringify(mirrorSettings())!==mirrorBaseline;
const layerEditors=new Map();
const $=id=>document.getElementById(id)||adjustmentTemplate?.querySelector('#'+id),el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
let context=null,wanted=true,busy=false,error='',draft=null,partId='',targetId=null,edited=false,timeEdited=false,fullTiming=false,fade=3,operation=null,task=null,sceneId='',pendingId='',pendingSelected=false;
let draftOrigin=null;
let hoverPartId='',focusPartId='',pointerFocusPartId='';
let hoverFixtureButton=null,focusFixtureButton=null;
let descriptionHover='',descriptionFocus='';
let patternTag='all'; // UI only: never enters draft snapshots or project persistence.
let functionId='',editingPartId='',levelGesture=null,provisional=null,sizeGesture=null,spreadOvershoot=null;
const functions=F.functions();
const functionName=id=>functions.find(x=>x.id===id)?.name||({rim:'輪郭・補助',off:'消灯',uv:'UV'}[id])||'詳細で調整済み';
const owner=c=>JSON.stringify([c?.showId,c?.documentSessionId,c?.pageGeneration,c?.deliveryGeneration,c?.alternativeVector]);
const same=(a,b)=>owner(a)===owner(b),owned=t=>operation===t&&same(context,t.context)&&same(context,parent.GAMMA_LIGHT_HOST.context());
const active=()=>wanted&&state.mode==='move',sc=()=>hooks.scene(),q=()=>targetId===null?hooks.lxEditingQ(sc()):(sc().lxq||[]).find(x=>x.id===targetId);
const saved=()=>q()?.cue||(targetId===''?sc().cue:hooks.cue()),supported=()=>context&&P.compatible(state.rig,state.dims,context.venueType,context.wings);
const standardSetRequired='かんたん照明には、対応する標準セットが必要です。「プリセット配置に整える」と、新しい版の機材配置が標準セットに置き換わり、全シーンの照明キューの明かりが要再設定になります（この変更は「元に戻す」の対象外なので、戻るときは残してある元の版を開いてください）。';
const bar=el('div');bar.className='simple-mode-choice';bar.innerHTML='<button id="simple-playback-open" type="button">再生中の照明を見る</button><strong>照明の操作</strong><span class="showtoggles simple-mode-toggle" role="group" aria-label="照明の操作"><button type="button" id="simple-mode-on">かんたん</button><button type="button" id="simple-mode-off">詳細</button></span>';
const toolbar=document.querySelector('.figbar');toolbar.classList.add('simple-light-toolbar');toolbar.querySelector('.fb').prepend(bar);
const panel=el('section');panel.id='simple-lighting';panel.className='simple-mode-panel';panel.innerHTML=`
<div id="simple-unavailable"><p>${standardSetRequired}</p><label>機材配置 <select id="simple-rig-preset"></select></label><p id="simple-rig-info"></p><button type="button" id="simple-configure">プリセット配置に整える</button><button type="button" id="simple-unavailable-detail">詳細で編集</button></div>
<div class="simple-workbench"><div class="simple-preview"><div class="simple-context-tools"><label>シーン <select id="simple-scene"></select></label><div class="simple-cue-tools"><label>対象キュー <select id="simple-cue"></select></label><button type="button" id="simple-new-cue">＋ 新規</button></div></div><div class="simple-preview-tools"><label>視点 <select id="simple-seat"></select></label><button type="button" id="simple-work-light" aria-pressed="true" aria-label="作業灯を消す" aria-keyshortcuts="G"><span><span>作業灯を消す</span><kbd class="view-key" aria-hidden="true" data-no-i18n>G</kbd></span></button></div><div class="simple-preview-figure"><canvas id="simple-front" width="1000" height="560" aria-label="組み合わせた明かりの正面図"></canvas><p id="simple-location-hint" hidden role="status"></p></div></div><div class="simple-operations"><div class="simple-actions"><button type="button" id="simple-adopt">LX キューを保存</button></div><p id="simple-warning" role="status"></p><h3 id="simple-layers-heading">レイヤー</h3><div id="simple-layers" role="group" aria-labelledby="simple-layers-heading"></div><p id="simple-layers-empty">まだレイヤーはありません。照明の種類から選んでください。</p><h3 id="simple-functions-heading">照明の種類</h3><div id="simple-pattern-tags" role="group" aria-labelledby="simple-functions-heading"></div><div id="simple-patterns" class="part-light-patterns" role="group" aria-labelledby="simple-functions-heading"></div><h3 id="simple-positions-heading">使う位置</h3><div id="simple-parts" class="part-light-list" role="group" aria-labelledby="simple-positions-heading"></div><details id="simple-adjust" hidden><summary id="simple-adjust-heading"><span id="simple-part-title">調整</span></summary><p id="simple-role-change" role="status"></p><div class="simple-controls"><label id="simple-searchlight-form-label">サーチライトの型 <select id="simple-searchlight-form"></select></label><p id="simple-searchlight-reason" hidden></p><label>色 <select id="simple-color"><option value="white">白</option><option value="warm">暖色</option><option value="blue">青</option><option value="red">赤</option></select></label><div class="simple-level-control"><label for="simple-level">強さ</label><span class="part-light-number"><input id="simple-level-range" type="range" min="0" max="100" step="1" aria-label="強さ"><input id="simple-level" type="number" min="0" max="100" step="1"><span>%</span></span></div><label id="simple-target-label">当て先 <select id="simple-target"></select></label><div id="simple-size-label"><label for="simple-size">直径</label><span class="part-light-number"><input id="simple-size-range" type="range" min=".5" max="4" step=".1" aria-label="直径"><input id="simple-size" type="number" min=".5" max="4" step=".1"><span>m</span></span></div><label id="simple-laser-span-label">レーザーの広がり（度） <input id="simple-laser-span" type="number" min="0" max="120" step="1"></label><label id="simple-moving-period-label">動きの1往復（秒） <input id="simple-moving-period" type="number" min=".2" max="120" step=".1"></label><label id="simple-flash-hz-label">発光回数（毎秒） <input id="simple-flash-hz" type="number" min=".5" max="20" step=".5"></label><label id="simple-area-label">範囲 <select id="simple-area"></select></label><p id="simple-area-reason" hidden></p><label id="simple-orientation-label">向き <select id="simple-orientation"><option value="parallel">平行</option><option value="cross">クロス</option></select></label><div id="simple-fixtures-label"><span>灯体</span> <span id="simple-count" role="status" data-no-i18n></span><div id="simple-fixtures" class="simple-fixtures"></div></div><label id="simple-canopy-pair-label">天蓋の対 <select id="simple-canopy-pair"><option value="12-6">12・6 時</option><option value="3-9">3・9 時</option></select></label><label id="simple-side-label">左右 <select id="simple-side"><option value="both">全体</option><option value="left">左だけ</option><option value="right">右だけ</option></select></label><p id="simple-side-mixed" hidden>左右で違う</p><div id="simple-spread-label"><label for="simple-spread">灯体の広がり方</label><span class="part-light-number"><input id="simple-spread-range" type="range" step="1" aria-label="灯体の広がり方"><input id="simple-spread" type="number" step="1"><span>°</span></span><p id="simple-spread-limit" class="hint" role="status" hidden data-no-i18n></p></div><div class="simple-strobe-control"><label><input id="simple-strobe-on" type="checkbox"> 点滅</label><div id="simple-strobe-settings" hidden><label>速さ（Hz） <input id="simple-strobe-hz" type="number" min=".1" max="20" step=".1"></label><label>点灯割合（%） <input id="simple-strobe-duty" type="number" min="5" max="95" step="1"></label></div></div></div>
</details><p id="simple-status" role="status" aria-live="polite"></p></div></div>`;
document.querySelector('.body').prepend(toolbar,panel);
panel.querySelector('.simple-context-tools').hidden=true;
const patternTags=[['all','すべて'],['person','人に当てる'],['stage','舞台を染める'],['outline','輪郭・影'],['effect','効果']];
for(const [id] of patternTags){
 const button=el('button');button.id='simple-pattern-tag-'+id;button.type='button';
 button.onclick=()=>{patternTag=id;renderPatternFilter();};
 $('simple-pattern-tags').append(button);
}
function renderPatternFilter(){
 for(const [id,name] of patternTags){const button=$('simple-pattern-tag-'+id);button.textContent=T(name);button.setAttribute('aria-pressed',String(patternTag===id));}
 for(const x of functions){const button=$('simple-pattern-'+x.id);if(button)button.hidden=(patternTag!=='all'&&!x.tags.includes(patternTag))||(x.id==='canopy'&&!P.isRoundRig(state.rig))||(P.isRoundRig(state.rig)&&['background','silhouette','backlight'].includes(x.id));}
}

const operations=panel.querySelector('.simple-operations'),previewPane=panel.querySelector('.simple-preview');
// The same action strip stays visible in both modes. Preserve button identity,
// draft receipts and the detailed editor's save handler.
const commonActions=document.querySelector('.gamma-light-actions');
if(commonActions){$('simple-adopt').className='btn primary';$('simple-adopt').textContent='LX キューを保存';commonActions.insertBefore($('simple-adopt'),$('apply'));}
let adjustPanel=$('simple-adjust');
const mirrorControls=el('div');mirrorControls.id='simple-mirror-controls';mirrorControls.className='simple-mirror-controls';mirrorControls.hidden=true;
mirrorControls.innerHTML='<label>回転 <select id="simple-mirror-rotation"><option value="on">回す</option><option value="off">止める</option></select></label><p>全キュー共通（機材の設定）</p><div id="simple-mirror-settings"></div><p id="simple-mirror-surfaces"></p><p>当てる光（専用ピン26番）</p>';
adjustPanel.querySelector('.simple-controls').prepend(mirrorControls);

// Match the existing number controls: direct entry plus repeatable +/- actions.
for(const id of ['simple-laser-span','simple-moving-period','simple-flash-hz']){
 const input=$(id),row=el('span');row.className='part-light-number';input.before(row);row.append(input);
 for(const [delta,text,key]of [[-1,'−','drive.decrease'],[1,'＋','drive.increase']]){
  const button=el('button',text);button.type='button';button.id=id+(delta<0?'-decrease':'-increase');button.setAttribute('aria-label',T(key));
  button.onclick=e=>{const field=e.currentTarget.parentElement.querySelector('input');if(field.disabled)return;delta<0?field.stepDown():field.stepUp();field.dispatchEvent(new Event('change',{bubbles:true}));};
  if(delta<0)row.prepend(button);else row.append(button);
 }
}
$('simple-searchlight-form').onchange=e=>{if(e.target.value!=='legacy')change({searchlightForm:e.target.value});};
for(const [id,key]of [['simple-laser-span','laserSpanDeg'],['simple-moving-period','periodSec'],['simple-flash-hz','flashHz']])$(id).onchange=e=>{if(e.target.value!==''&&e.target.validity.valid)change({[key]:Number(e.target.value)});};
  const workbench=panel.querySelector('.simple-workbench');
  const divider=el('div');divider.className='simple-column-resize';divider.id='simple-column-resize';divider.tabIndex=0;
  divider.setAttribute('role','separator');divider.setAttribute('aria-orientation','vertical');divider.setAttribute('aria-label','プレビューの幅');
  workbench.insertBefore(divider,operations);
  const lightWidths=window.GAMMA_LIGHT_LAYOUT.widths;
  const layoutAttr=(node,key,value)=>{value=String(value);if(node.getAttribute(key)===value)return false;node.setAttribute(key,value);return true;};
  const layoutHidden=(node,value)=>{if(node.hidden===value)return false;node.hidden=value;return true;};
  const layoutStyle=(node,key,value)=>{if(node.style.getPropertyValue(key)!==value)node.style.setProperty(key,value);};
  // Remove the dividers and gutters before fitting the shared desired widths.
  const availableWidth=()=>workbench.clientWidth-(parseFloat(getComputedStyle(workbench).columnGap)||0)*(workbench.dataset.panelLayout==='split'?3:2)-divider.getBoundingClientRect().width;
  const applyWidth=()=>{
    if(innerWidth<=600)return;
    const split=workbench.dataset.panelLayout==='split';
    const total=availableWidth();
    if(total<=0)return;
    const requested=lightWidths.get(innerWidth);
    let left,right,width;
    if(requested){
      const gaps=split?16:8;
      const columns=window.GAMMA_LIGHT_LAYOUT_MODEL.columns(total+gaps,innerHeight,requested,!split);
      ({left,right,mid:width}=columns);
    }else{
      const css=getComputedStyle(workbench),token=name=>parseFloat(css.getPropertyValue(name))||0;
      const railMin=token('--gamma-simple-rail-min'),gap=token('--simple-gap'),nameGap=token('--gamma-simple-layer-name-gap');
      const canvas=document.createElement('canvas'),measure=canvas.getContext('2d');
      const font=getComputedStyle(panel),family=font.fontFamily;
      const textWidth=(text,size,weight=400)=>{measure.font=weight+' '+size+'px '+family;return measure.measureText(T(text)).width;};
      const body=token('--simple-body'),nameSize=token('--simple-card-name'),tap=token('--simple-tap');
      let label=0;
      for(const part of F.parts(state.rig))for(const item of functions)if(part.patterns.includes(item.id)){
        label=Math.max(label,textWidth(item.name,nameSize,600)+textWidth(part.name,body));
      }
      // The header has a disclosure, two name gaps, a level and three controls.
      // These are the existing token dimensions, not a second set of UI sizes.
      const chrome=textWidth('▶',body)+2*nameGap+textWidth('100%',body)+4*gap+3*tap+token('--gamma-simple-layer-row-inset');
      const required=Math.ceil(label+chrome);
      const rail=Math.max(railMin,required,total*(4/11)/(split?2:1));
      width=Math.max(160,total-rail*(split?2:1));
      left=right=Math.max(280,(total-width)/(split?2:1));
    }
    layoutStyle(workbench,'--simple-left-width',left+'px');
    layoutStyle(workbench,'--simple-right-width',right+'px');
    layoutStyle(workbench,'--simple-preview-width',width+'px');layoutAttr(divider,'aria-valuenow',String(Math.round(width)));
    layoutAttr(divider,'aria-valuemin',requested?'240':'160');
    layoutAttr(divider,'aria-valuemax',String(Math.round(Math.max(requested?240:160,total-(split?left:0)-280))));
  };
  window.GAMMA_LIGHT_PANEL_RESIZE(divider,{read:()=>previewPane.getBoundingClientRect().width,
    direction:()=>workbench.dataset.panelLayout==='single'&&workbench.dataset.panelSide==='left'?-1:1,
    change:width=>{
      if(innerWidth<=600)return;
      const split=workbench.dataset.panelLayout==='split';
      const current=previewPane.getBoundingClientRect().width;
      const rail=operations.getBoundingClientRect().width;
      const other=split?simpleLeft.getBoundingClientRect().width:0;
      const max=Math.max(280,availableWidth()-other-240);
      const next=Math.max(280,Math.min(max,rail+current-width));
      if(next===rail)return;
      lightWidths.change(innerWidth,split?'right':'left',next,other);applyWidth();
    },
    reset:()=>{lightWidths.reset();applyWidth();}});
  new ResizeObserver(applyWidth).observe(workbench);

const viewKey='gamma:simple-lighting-panel-view-v1';
let previewSeat='rear',previewBlackout=true;
try{const stored=JSON.parse(localStorage.getItem(viewKey)||'null');if(typeof stored?.seat==='string')previewSeat=stored.seat;if(typeof stored?.blackout==='boolean')previewBlackout=stored.blackout;}catch(_){}
function seatLabel(seat){
 const packs=parent.SHOSAI_I18N_PACKS||{},base=parent.SHOSAI_VENUES?.seats?.find(s=>s.id===seat.id);
 if(!base)return seat.label;
 const labels=[base.label,...Object.values(packs).map(pack=>pack.maps?.seat?.[seat.id])];
 // The host already resolved custom names. Localise only an unchanged preset label.
 return labels.includes(seat.label)?packs[parent.document.documentElement.lang]?.maps?.seat?.[seat.id]||base.label:seat.label;
}
function renderSeats(){
 const list=Object.values(state.frontSeats||{});
 const seats=list.length?list:Object.entries(RIG_ENGINE.FRONT_SEATS).filter(([id])=>id!=='flat-front').map(([id,seat])=>({...seat,id}));
 if(!seats.some(seat=>seat.id===previewSeat))previewSeat=seats.find(seat=>seat.id==='rear')?.id||seats[0]?.id||'rear';
 selectRows($('simple-seat'),seats.map(seat=>[seat.id,seatLabel(seat)]),previewSeat);
 // The stage seat dictionary owns labels; never translate custom seat names as UI text.
 for(const option of $('simple-seat').options)option.dataset.noI18n='';
}
function saveView(){try{localStorage.setItem(viewKey,JSON.stringify({seat:previewSeat,blackout:previewBlackout}));}catch(_){}paint();}
$('simple-seat').onchange=e=>{previewSeat=e.target.value;saveView();};
$('simple-work-light').onclick=()=>{previewBlackout=!previewBlackout;saveView();};
for(const p of P.presetChoices)$('simple-rig-preset').add(new Option(p.name,p.id));$('simple-rig-preset').value=P.DEFAULT_PRESET_ID;
let undoDrafts=[],redoDrafts=[];
let refreshingDraftHistory=false;
const draftSnapshot=()=>clone({draft,edited,timeEdited,fullTiming,assistCueId,fade,partId,functionId,editingPartId,provisional,mirrorSettings:mirrorSettings()});
function restoreDraftSnapshot(x){
 finishLevelGesture();
 ({draft,edited,timeEdited,fullTiming=false,assistCueId,fade,partId='',functionId='',editingPartId='',provisional=null}=clone(x));
 for(const row of x.mirrorSettings||[]){const f=state.rig.fixtures.find(f=>f.id===row.id);if(!f)continue;if(Object.hasOwn(row,'mirrorBall'))f.mirrorBall=clone(row.mirrorBall);else delete f.mirrorBall;}
 hooks.refreshApplyState();error='';render();GAMMA_LIGHT_EDITOR.saveDraft();
}
function undoDraft(){if(!undoDrafts.length)return false;redoDrafts.push(draftSnapshot());restoreDraftSnapshot(undoDrafts.pop());return true;}
function redoDraft(){if(!redoDrafts.length)return false;undoDrafts.push(draftSnapshot());restoreDraftSnapshot(redoDrafts.pop());return true;}
const selectedPart=()=>viewParts().find(p=>p.id===partId);
const viewParts=()=>F.parts(state.rig);
const storedMeta=id=>F.meta(draft,state.rig,id);
const meta=()=>storedMeta(partId);
const eligible=(part,id=functionId)=>part.patterns.includes(id);
const roleChange=()=>false; // Choosing a type creates a draft; Apply never invents a layer.
const needsReaim=()=>['spot','gobo'].includes(functionId)&&!!partId&&P.targetStatus({simpleComposition:{parts:Object.fromEntries(F.ids(state.rig,partId).map(id=>[id,draft?.simpleComposition?.parts?.[id]||{}]))}},sc().pieces||[]).length>0;
const occupied=id=>F.occupied(draft,state.rig,id);
const mayAdjust=()=>!!selectedPart()&&occupied(partId);
const layerEnabled=part=>F.enabled(draft,state.rig,part.id);
function searchlightDims(){return P.searchlightDims(state.dims,state.venueMask);}
function remember(){undoDrafts.push(draftSnapshot());redoDrafts=[];}
function setDraft(result){draft=result.cue;edited=true;error=result.warnings.join(' ／ ');render();GAMMA_LIGHT_EDITOR.saveDraft();}
// N-03: the slot keeps the height of the longest explanation at the current
// width and language, so hovering a type never moves the buttons below it.
function reserveDescription(node){
 const w=node.clientWidth,key=w+'|'+document.documentElement.lang;
 if(!w||node.dataset.reserved===key)return;
 const probe=node.cloneNode(true);probe.removeAttribute('id');probe.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
 probe.style.cssText='position:absolute;visibility:hidden;left:0;top:0;min-height:0;width:'+w+'px';
 node.parentNode.append(probe);
 const title=probe.querySelector('strong'),text=probe.querySelector('p');let max=0;
 for(const id of Object.keys(P.patternDescriptions))for(const d of id==='moving'?['',...Object.values(P.searchlightDescriptions)]:['']){
  title.textContent=T(functionName(id));text.textContent=T(P.patternDescriptions[id])+(d?' '+T(d):'');max=Math.max(max,probe.offsetHeight);
 }
 probe.remove();node.style.minHeight=max?max+'px':'';node.dataset.reserved=key;
}
function renderDescription(){
 const id=descriptionHover||descriptionFocus||functionId;
 const node=$('simple-type-description');node.hidden=false;reserveDescription(node);
 node.style.visibility=P.patternDescriptions[id]?'':'hidden';
 if(!P.patternDescriptions[id])return;
 $('simple-type-description-title').textContent=T(functionName(id));
 const form=id==='moving'?(id===functionId?meta().searchlightForm:'motion.sweep'):null;
 const detail=id==='moving'?P.searchlightDescriptions[form||'legacy']:'';
 $('simple-type-description-text').textContent=id==='side'&&!P.availableParts(state.rig,'side').length?T(M.NO_SIDE_WINGS):id==='moving'&&!form?T(detail):T(P.patternDescriptions[id])+(detail?' '+T(detail):'');
 node.dataset.pattern=id;
}
function renderSearchlightForm(o){
 const moving=o.patternId==='moving',legacy=moving&&!P.isSearchlight(o),select=$('simple-searchlight-form');
 $('simple-searchlight-form-label').hidden=!moving;
 const hasAudience=P.searchlightHasAudience(searchlightDims());
 const rows=P.searchlightForms.map(form=>[form.id,T(form.name)]);
 if(legacy)rows.unshift(['legacy',T('往復（従来の動き）')]);
 selectRows(select,rows,legacy?'legacy':o.searchlightForm);
 for(const option of select.options)option.disabled=option.value==='legacy'||(option.value==='motion.wander.stageAudience'&&!hasAudience);
 const reason=moving&&!hasAudience?T('客席の領域がないため、この型は使えません。'):'';
 $('simple-searchlight-reason').hidden=!reason;$('simple-searchlight-reason').textContent=reason;
 $('simple-moving-period').min=legacy?'.2':'1';
 if(o.searchlightForm==='aim.converge')$('simple-moving-period-label').hidden=true;
}
function chooseFunction(id){
 if(busy||context.readOnly||!P.canUseSimple(state.rig,state.dims,context.venueType,context.wings))return;
 clearLocationHint();finishLevelGesture();
 const base=provisional?.base||draft;
 const part=viewParts().find(p=>eligible(p,id)&&!F.occupied(base,state.rig,p.id));
 if(!part)return;
 try{
  const result=F.compose(base,state.rig,searchlightDims(),sc().pieces||[],part.id,{...P.defaults(id,state.rig,part.id),patternId:id,...(id==='moving'?{searchlightForm:'motion.sweep'}:{}),...(id==='follow'&&sc().pieces?.some(p=>p.kind==='performer')?{target:'person:'+sc().pieces.find(p=>p.kind==='performer').id}:{})},'both');
  remember();provisional={base:clone(base),id:part.id};partId=part.id;functionId=id;editingPartId=part.id;pendingOpenPartId=part.id;setDraft(result);
 }catch(e){error=e.message;render();}
}
async function choosePosition(id){
 if(busy||context.readOnly||!mayAdjust()||!viewParts().some(p=>p.id===id&&eligible(p))||(occupied(id)&&id!==partId))return;
 finishLevelGesture();clearLocationHint();
 const identity=owner(context),from=partId;
 if(id!==from&&F.detailAdjusted(draft,state.rig,from)){
  if(!await parent.GAMMA_SURFACE_DIALOG.confirm(T('この位置の詳細編集を、選んだ明かりの型で置き換えます。続けますか？')))return;
  if(identity!==owner(parent.GAMMA_LIGHT_HOST.context())||from!==partId)return;
 }
 try{
  const options=clone(meta()),side=partId===F.SS?F.direction(draft,state.rig):'both';
  const base=id===partId?draft:(provisional?.base||F.remove(draft,state.rig,state.dims,sc().pieces||[],partId).cue);
  const result=id===partId?{cue:draft,warnings:[]}:F.compose(base,state.rig,searchlightDims(),sc().pieces||[],id,options,side);
  remember();partId=id;provisional=null;if(editingPartId){editingPartId=id;pendingOpenPartId=id;}setDraft(result);
 }catch(e){error=e.message;render();}
}
function activateLayer(id){
 const next=layerEditors.get(id);if(!next)return;
 for(const [key,form] of layerEditors){if(key!==id)form.open=false;}
 for(const [key,form] of layerEditors)for(const node of [form,...form.querySelectorAll('[data-control-base]')]){
  const base=node.dataset.controlBase;if(base)node.id=key===id?base:base+'--'+key.replace(/[^a-z0-9-]/gi,'-');
 }
 for(const [key,form] of layerEditors)for(const label of form.querySelectorAll('label[data-control-for]'))label.htmlFor=key===id?label.dataset.controlFor:label.dataset.controlFor+'--'+key.replace(/[^a-z0-9-]/gi,'-');
 adjustPanel=next;partId=id;editingPartId=id;functionId=storedMeta(id).patternId;
}
function chooseLayer(id){if(busy)return;clearLocationHint();finishLevelGesture();const form=layerEditors.get(id),open=form?.open||false;activateLayer(id);if(form)form.open=!open;render();}
function layerEditor(id){
 if(layerEditors.has(id))return layerEditors.get(id);
 const form=adjustmentTemplate.cloneNode(true),suffix='--'+id.replace(/[^a-z0-9-]/gi,'-');
 form.classList.add('simple-layer-adjust');form.dataset.layerPart=id;form.hidden=false;form.open=pendingOpenPartId===id;
 for(const node of [form,...form.querySelectorAll('[id]')]){node.dataset.controlBase=node.id;node.id+=suffix;}
 for(const label of form.querySelectorAll('label[for]')){label.dataset.controlFor=label.htmlFor;label.htmlFor+=suffix;}
 for(const node of form.querySelectorAll('[data-control-base]')){
  const source=adjustmentTemplate.querySelector('#'+node.dataset.controlBase);
  for(const name of ['oninput','onchange','onblur','onclick'])if(typeof source?.[name]==='function')node[name]=event=>{
   if(busy)return;const value=node.value,checked=node.checked;
   activateLayer(id);render();node.value=value;if(node.type==='checkbox')node.checked=checked;
   source[name](event);
  };
  if(source?.onkeydown)node.onkeydown=source.onkeydown;
 }
 form.addEventListener('focusin',()=>{if(editingPartId!==id&&!busy){finishLevelGesture();activateLayer(id);render();}});
 form.addEventListener('toggle',()=>{if(form.open&&editingPartId!==id){finishLevelGesture();activateLayer(id);render();}syncLayerHeaders();});
 layerEditors.set(id,form);return form;
}
function syncLayerHeaders(){
 for(const row of $('simple-layers').children){const form=layerEditors.get(row.dataset.partId);if(!form)continue;const expanded=form.open;
  const button=row.querySelector('.simple-layer-name');
  button.setAttribute('aria-expanded',String(expanded));button.setAttribute('aria-controls',form.id);
  button.firstChild.textContent=expanded?'▼':'▶';
 }
}

function removeLayer(id){
 if(busy||context.readOnly||!supported())return;finishLevelGesture();
 try{const result=F.remove(draft,state.rig,state.dims,sc().pieces||[],id);remember();provisional=null;if(partId===id){partId='';functionId='';editingPartId='';}setDraft(result);}catch(e){error=e.message;render();}
}
async function confirmRemoveLayer(id){
 if(busy||context?.readOnly||!supported()||!occupied(id))return;
 const origin=context,scene=sc().id,cue=targetId,before=draft;
 if(!await parent.GAMMA_SURFACE_DIALOG.confirm(T('このレイヤーを削除しますか？'),(_dialog,ok)=>{ok.textContent=T('削除');}))return;
 const latest=parent.GAMMA_LIGHT_HOST.context();
 if(!same(origin,latest)||origin.basis!==latest.basis||latest.readOnly||latest.activeSceneId!==scene||
  !same(origin,context)||sc().id!==scene||targetId!==cue||draft!==before||!occupied(id))return;
 removeLayer(id);
}
function renderLayers(parts){
 const list=$('simple-layers'),ids=new Set();
 for(const part of parts.filter(p=>occupied(p.id))){
  const id='simple-layer-'+part.id.replace(/[^a-z0-9-]/gi,'-');ids.add(id);let row=$(id);
  if(!row){row=el('div');row.id=id;row.className='simple-layer';row.dataset.partId=part.id;
   const name=el('button');name.type='button';name.className='simple-layer-name';name.append(el('span'),el('b'),el('small'));name.onclick=()=>chooseLayer(part.id);bindLocationHint(name,part.id);
   const level=el('span');level.className='simple-layer-level';level.dataset.noI18n='';
   const toggle=el('button');toggle.type='button';toggle.className='simple-layer-toggle';toggle.onclick=()=>toggleLayer(part.id);
   const remove=el('button','削除');remove.type='button';remove.className='simple-layer-remove';remove.onclick=()=>confirmRemoveLayer(part.id);const header=el('div');header.className='simple-layer-header';header.append(name,level,toggle,remove);row.append(header);list.append(row);
  }
  const value=storedMeta(part.id),enabled=layerEnabled(part);row.classList.toggle('is-selected',editingPartId===part.id);
  const editor=layerEditor(part.id),editorTitle=editor.querySelector('[data-control-base="simple-part-title"]');if(editorTitle)editorTitle.textContent=T(functionName(value.patternId))+' · '+T(part.name);if(editor.parentElement!==row)row.append(editor);
  row.querySelector('.simple-layer-name').disabled=busy;
  row.querySelector('b').textContent=T(part.name);row.querySelector('small').textContent=T(functionName(value.patternId));row.querySelector('.simple-layer-name').title=T(part.name)+' · '+T(functionName(value.patternId));
  row.querySelector('.simple-layer-level').textContent=F.mixed(draft,state.rig,part.id)?T(F.floorGroup(part.id)?'灯体ごとに違う':'左右で違う'):value.level+'%';
  const remove=row.querySelector('.simple-layer-remove');remove.textContent=T('削除');remove.setAttribute('aria-label',T('削除: {position}',{position:T(part.name)}));remove.disabled=busy||context.readOnly;
  const toggle=row.querySelector('.simple-layer-toggle');window.GAMMA_LIGHT_POWER.render(toggle,{on:enabled,label:T('レイヤーの点灯: {position}',{position:T(part.name)})+' · '+T(enabled?'いまオン。押すとオフ':'いまオフ。押すとオン')});toggle.disabled=busy||context.readOnly;
 }
 // Every layer keeps its control nodes; at most one editor is expanded. Only the active
 // form receives the canonical IDs, so existing shortcuts and integrations keep working.
 for(const node of [...list.children])if(!ids.has(node.id)){layerEditors.get(node.dataset.partId)?.remove();layerEditors.delete(node.dataset.partId);node.remove();}
 if(layerEditors.has(pendingOpenPartId)){activateLayer(pendingOpenPartId);layerEditors.get(pendingOpenPartId).open=true;}
 else if(layerEditors.has(editingPartId))activateLayer(editingPartId);
 else if(layerEditors.size){activateLayer(layerEditors.keys().next().value);}else adjustPanel=adjustmentTemplate;
 pendingOpenPartId='';syncLayerHeaders();
 $('simple-layers-empty').hidden=true;sectionNodes.layers.hidden=ids.size===0;
}

const fixtureHintCanvas=el('canvas');
fixtureHintCanvas.id='simple-fixture-hint';
fixtureHintCanvas.hidden=true;
fixtureHintCanvas.setAttribute('aria-hidden','true');
panel.querySelector('.simple-preview-figure').append(fixtureHintCanvas);
function fixtureTypeKey(fixture){
 if(fixture.mount.type==='cyc')return 'cyc';
 if(RIG_ENGINE.isLaser(fixture))return 'laser';
 if(RIG_ENGINE.isMirrorBall(fixture))return 'ball';
 const optical=fixture.opticalType;
 return (RIG_ENGINE.isMoving(fixture)?'moving':'fixed')+'-'+(optical==='spot'||optical==='wash'?optical:'unset');
}
function fixtureTypeLabel(key){
 const [kind,optical]=key.split('-');
 const names={cyc:'ホリゾント',laser:'レーザー',ball:'ミラーボール',spot:'スポット',wash:'ウォッシュ'};
 if(!optical)return T(names[kind]);
 if(optical==='unset')return T(kind==='moving'?'ムービング':'固定');
 return kind==='moving'?T('ムービング')+' · '+T(names[optical]):T(names[optical]);
}
function fixtureGlyph(key){
 const shapes={
  cyc:'<path d="M3 8.5h16M3 13.5h16" style="stroke-width:2.4px" />',
  laser:'<path d="M3.5 13.5 13.5 3.5M6 16.5 16.5 6M9 19l10-10" />',
  ball:'<circle cx="11" cy="11" r="7" /><path class="solid" d="M11 6.6 13 8.6 11 10.6 9 8.6ZM8.6 9 10.6 11 8.6 13 6.6 11ZM13.4 9 15.4 11 13.4 13 11.4 11ZM11 11.4 13 13.4 11 15.4 9 13.4Z" />',
  spot:'<path class="solid" d="M9.2 4h3.6L15 13.5H7Z" />',
  wash:'<path class="solid" d="M9 4h4l6 9.5H3Z" />',
  unset:'<rect x="7.5" y="4.5" width="7" height="8.5" />',
 };
 const [kind,optical]=key.split('-');
 let mark=shapes[optical||kind];
 if(kind==='moving')mark+='<path d="M6.8 16.5v1.6h8.4v-1.6" style="stroke-width:2px" />';
 if(kind==='fixed')mark='<g transform="translate(0 2)">'+mark+'</g>';
 return `<svg class="simple-fixture-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${mark}<path class="off-cut" d="M16.5 21.5 21.5 16.5" /><path class="off-mark" d="M16.5 21.5 21.5 16.5" /></svg>`;
}
function renderFixtures(part){
 const list=$('simple-fixtures'),states=F.fixtureStates(draft,state.rig,state.dims,part.id);
 $('simple-fixtures-label').hidden=!states.length;
 const active=states.filter(f=>f.currentOn).length;
 const summary=T('{total} 台中 {active} 台',{total:states.length,active});
 if($('simple-count').textContent!==summary)$('simple-count').textContent=summary;
 const adjusted=F.detailAdjusted(draft,state.rig,part.id);
 const live=new Set();
 for(const fixture of states){
  live.add(fixture.id);let row=[...list.children].find(node=>node.dataset.fixtureRow===fixture.id);
  if(!row){row=el('div');row.className='simple-fixture-row';row.dataset.fixtureRow=fixture.id;
   const name=el('span');name.dataset.noI18n='';const power=el('button');power.type='button';power.dataset.fixtureId=fixture.id;
   const location=el('span');location.className='simple-fixture-power';location.append(power);
   bindFixtureHint(location,power);
   const detail=el('button');detail.type='button';detail.className='simple-fixture-detail';detail.dataset.noI18n='';
   detail.onclick=()=>{if(!detail.disabled)openFixtureDetail(row.dataset.fixtureRow);};
   row.append(name,location,detail,el('small'));list.append(row);
  }
  const item=hooks.fixtureById(fixture.id),number=hooks.label(fixture.id),key=fixtureTypeKey(item);
  const name=number+' · '+fixtureTypeLabel(key);
  row.firstChild.textContent=number;
  const power=row.querySelector('.simple-fixture-power').firstChild,last=fixture.currentOn&&fixture.last&&!fixture.toggleReason;
  const reason=fixture.toggleReason||(last?F.lastFixtureReason:'');
  if(power.dataset.fixtureType!==key){power.innerHTML=fixtureGlyph(key);power.dataset.fixtureType=key;}
  window.GAMMA_LIGHT_POWER.render(power,{on:fixture.currentOn,label:name+' · '+T(fixture.currentOn?'いまオン。押すとオフ':'いまオフ。押すとオン')});
  power.dataset.fixtureBlocked=String(!!reason);power.dataset.disabledReason=reason;power.disabled=busy||context.readOnly||!!reason;
  const disabledReason=power.disabled?simpleDisabledReason(power):'';
  if(disabledReason)power.title=name+' · '+T(disabledReason);
  power.parentElement.title=disabledReason?power.title:'';
  const detail=row.querySelector('.simple-fixture-detail'),label=T('詳細へ行く');
  detail.disabled=busy||context.readOnly;
  if(detail.textContent!==label)detail.textContent=label;
  detail.setAttribute('aria-label',label+' · '+[number,item?.name].filter(Boolean).join(' '));
  const status=[adjusted?'詳細で調整済み':'',fixture.reason||(last?F.lastFixtureReason:'')].filter(Boolean).map(key=>T(key)).join(' · ');
  row.lastChild.textContent=status;row.lastChild.hidden=!status;
 }
 for(const row of [...list.children])if(!live.has(row.dataset.fixtureRow))row.remove();
}
function toggleLayer(id){
 if(busy||context.readOnly||!supported())return;finishLevelGesture();
 try{const part=viewParts().find(p=>p.id===id);if(!part)return;
  const result=F.setEnabled(draft,state.rig,id,!layerEnabled(part));undoDrafts.push(draftSnapshot());redoDrafts=[];draft=result.cue;provisional=null;edited=true;error='';
 }catch(e){error=e.message;}
 render();GAMMA_LIGHT_EDITOR.saveDraft();
}
function ensureSelection(parts){if(partId&&!parts.some(p=>p.id===partId)){partId='';functionId='';editingPartId='';}}
function selectRows(node,rows,value){node.replaceChildren(...rows.map(([id,name])=>new Option(name,id)));node.value=value;for(const option of node.options)if(option.value&&(node.id==='simple-scene'||node.id==='simple-cue'||option.value.startsWith('person:')))option.dataset.noI18n='';}
// Existing untimed cues remain cuts; only new Qs inherit a predecessor.
function savedFade(){const cue=q();return cue?(RIG_ENGINE.normalizeTiming(cue.timing)?.fadeInSec??0):M.newCueTiming(sc()).fadeInSec;}
function fillFade(node,seconds,unset){
 const values=[...new Set([0,1,3,5,10,seconds])].sort((a,b)=>a-b);
 const signature=JSON.stringify([values,unset,document.documentElement.lang]);
 if(node.dataset.fadeOptions!==signature){
  node.replaceChildren(...(unset?[new Option(T('未設定（0秒で切り替え）'),'unset')]:[]),...values.map(n=>new Option(T('{seconds}秒',{seconds:n}),n)));
  if(unset)node.options[0].disabled=true;
  node.dataset.fadeOptions=signature;
 }
 node.value=unset?'unset':String(seconds);
}
// Consultation presets own both fades; a row edit owns only fadeInSec.
function draftTiming(timing){return {...M.withCueFade(timing,fade),...(fullTiming?{fadeOutSec:fade}:{})};}
function renderFade(){const node=$('simple-fade');if(node)fillFade(node,fade,!!q()&&!q().timing&&!timeEdited);}
function selectFade(e){
 if(busy||context?.readOnly)return;
 const next=Number(e.target.value);if(!Number.isFinite(next)||next<0||next>600)return;
 if(next===fade&&(timeEdited||q()?.timing))return;
 finishLevelGesture();undoDrafts.push(draftSnapshot());redoDrafts=[];fade=next;timeEdited=true;render();GAMMA_LIGHT_EDITOR.saveDraft();
}
function selectRowFade(e,scene,cue){
 if(busy||context?.readOnly)return;
 if(cue&&(scene.id!==sc().id||cue.id!==q()?.id)){
  if(refreshPending())return navigationWarning('保存するか、取り消しで試し表示を戻してからキューを切り替えてください');
  targetId=cue.id;hooks.lxEnterCue(state.scenes.indexOf(scene),cue.id);reset();
 }
 selectFade(e);
}
// The detailed cards and their time buttons stay owned by app.js. Add a
// simple-only field inside each card, retaining inputs across draft renders.
function renderMainDirection(row,current){
 let group=row.querySelector('.simple-main-direction');
 if(state.rig?.simpleLighting?.presetId!=='round44'||!current){group?.remove();return;}
 if(!group){
  group=el('div');group.id='simple-main-direction';group.className='showtoggles simple-main-direction';group.setAttribute('role','group');
  group.append(el('span'));
  for(const direction of P.mainDirections){const button=el('button');button.type='button';button.dataset.mainDirection=direction;
   button.onclick=()=>{if(busy||context.readOnly||!supported()||P.mainDirection(draft)===direction)return;finishLevelGesture();remember();setDraft(P.setMainDirection(draft,state.rig,direction));};group.append(button);}
  row.querySelector('.simple-cue-fade').after(group);
 }
 group.setAttribute('aria-label',T('主の向き'));group.firstChild.textContent=T('主の向き');
 for(const button of group.querySelectorAll('button')){const direction=button.dataset.mainDirection;button.textContent=T(direction==='all'?'全周同じ':direction+' 時');button.disabled=busy||context.readOnly;button.setAttribute('aria-pressed',String(P.mainDirection(draft)===direction));}
}
function renderCueFades(){
 const host=$('lxqbox');if(!host)return;
 if(!active()){
  host.querySelectorAll('.simple-cue-fade,.simple-main-direction,#simple-pending-cue').forEach(n=>n.remove());
  host.querySelectorAll('.simple-cue-card').forEach(n=>n.classList.remove('simple-cue-card'));return;
 }
 host.querySelector('#simple-fade')?.removeAttribute('id');
 let pending=host.querySelector('#simple-pending-cue');
 if(!q()&&assistCueId!==null){
  if(!pending){pending=el('div');pending.id='simple-pending-cue';pending.className='lxrow';pending.append(el('span',T('現在の明かり（適用時にキューを作成）')));(host.querySelector('.lxlist')||host).append(pending);}
  pending.firstChild.textContent=T('現在の明かり（適用時にキューを作成）');
 }else{pending?.remove();pending=null;}
 const rows=[...host.querySelectorAll('.lxcard[data-lx-id]')];if(pending)rows.push(pending);
 for(const row of rows){
  const scene=row===pending?sc():state.scenes.find(s=>(s.lxq||[]).some(c=>c.id===row.dataset.lxId));
  const cue=row===pending?null:scene?.lxq.find(c=>c.id===row.dataset.lxId);if(!scene)continue;
  row.classList.add('simple-cue-card');
  let label=row.querySelector('.simple-cue-fade');
  if(!label){label=el('label');label.className='simple-cue-fade';label.append(el('span'),el('select'));row.querySelector('.lxtime')?.after(label);if(!label.parentNode)row.append(label);}
  const node=label.lastChild,current=scene.id===sc().id&&(cue?cue.id===q()?.id:!q());
  label.firstChild.textContent=T('移る時間');
  node.setAttribute('aria-label',T('{cue} の移る時間',{cue:row.querySelector('.qno')?.textContent||T('現在の明かり（適用時にキューを作成）')}));
  node.dataset.cueId=cue?.id||'';node.dataset.sceneId=scene.id;
  if(current)node.id='simple-fade';
  fillFade(node,current?fade:(RIG_ENGINE.normalizeTiming(cue?.timing)?.fadeInSec??0),current?!!cue&&!cue.timing&&!timeEdited:!cue?.timing);
  node.disabled=busy||context.readOnly;
  node.onchange=e=>selectRowFade(e,scene,cue);
  renderMainDirection(row,current);
 }
}
function reset(){draftOrigin=null;mirrorBaseline=JSON.stringify(mirrorSettings());pendingSelected=false;fullTiming=false;assistCueId=undefined;finishLevelGesture();undoDrafts=[];redoDrafts=[];provisional=null;pendingId='';draft=P.migrateLegacy(saved(),state.rig);edited=false;timeEdited=false;error='';fade=savedFade();sceneId=sc().id;if(!partId||!occupied(partId)){partId='';functionId='';editingPartId='';}else functionId=storedMeta(partId).patternId;}
// Browsing and returning a value to its saved content are not unapplied edits.
// Only recheck authored candidates: the simple preview may lag a detailed edit.
function refreshPending(){
 return detailPreview.without(()=>{
 if(draftOrigin&&draftOrigin.sceneId!==sc().id)return edited||timeEdited||mirrorPending();
 if(edited&&(!draftOrigin?.cueId||q())){
  const content=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  edited=content(draft)!==content(saved());
 }
 if(timeEdited&&(!draftOrigin?.cueId||q()))timeEdited=(!!q()&&!q().timing)||fade!==savedFade()||(fullTiming&&RIG_ENGINE.normalizeTiming(q()?.timing)?.fadeOutSec!==fade);
 if(!edited&&!timeEdited)assistCueId=undefined;
 const pending=edited||timeEdited||mirrorPending();
 if(pending&&context&&!draftOrigin)draftOrigin={owner:owner(context),basis:context.basis,baseBasis:context.baseBasis,
  revision:context.contextRevision,showId:context.showId,sceneId:sc().id,cueId:q()?.id||null,
  hostCue:!!context.design?.scenes.find(row=>row.id===sc().id)?.lxq?.some(cue=>cue.id===q()?.id)};
 if(!pending&&!busy)draftOrigin=null;
 return pending;
 });
}
function navigationWarning(message){
 render();
 if(!parent.document.querySelector('.stage-surface-dialog'))return parent.GAMMA_SURFACE_DIALOG.notice(T(message));
}
const cueNavigationMessage='保存するか、取り消しで試し表示を戻してからキューを切り替えてください';
const sceneNavigationMessage='保存するか、取り消しで試し表示を戻してからシーンを切り替えてください';
function blockNavigation(nextSceneId,nextCueId){
 if((!active()&&!detailPreview.active())||(!busy&&!refreshPending()))return false;
 if(nextSceneId===(draftOrigin?.sceneId||sc().id)&&(nextCueId===undefined||nextCueId===(draftOrigin?.cueId||null)))return false;
 navigationWarning(nextCueId===undefined?sceneNavigationMessage:cueNavigationMessage);
 return true;
}
function detailHasEdits(){
 const rig=clone(state.rig);
 for(const row of JSON.parse(mirrorBaseline||'[]')){
  const f=rig.fixtures.find(f=>f.id===row.id);if(!f)continue;
  if(Object.hasOwn(row,'mirrorBall'))f.mirrorBall=row.mirrorBall;else delete f.mirrorBall;
 }
 return detailPreview.dirtyWithRig(rig);
}
function resetDetail(){
 detailPreview.close();
 if(!draftOrigin||draftOrigin.sceneId!==sc().id)return false;
 const target=q();
 if((target?.id||null)!==draftOrigin.cueId)return false;
 return detailPreview.open(sc().id,target?.id||null,edited?draft:saved(),timeEdited?draftTiming(target?.timing):null);
}
function stepDraftHistory(step){
 if(!GAMMA_LIGHT_EDITOR.editLx())return false;
 if(detailPreview.hasRejectedEdits()){
  navigationWarning('未適用の編集を先に適用してください');
  return false;
 }
 detailPreview.close();
 const done=step();
 if(!wanted&&refreshPending())resetDetail();
 refreshingDraftHistory=true;
 try {
  refreshDetail();
 } finally {
  refreshingDraftHistory=false;
 }
 return done;
}
function refreshDetail(){
 hooks.renderAll();
 GAMMA_LIGHT_EDITOR.refreshSaveStatus();
}
function mode(value){
 if(busy)return;
 if(value&&!P.canUseSimple(state.rig,state.dims,context?.venueType,context?.wings)){wanted=false;render();return;}
 if(value){
  detailPreview.close();
  if(!edited&&state.dirty)draft=P.migrateLegacy(saved(),state.rig);
 }
 else if(wanted&&refreshPending()){
  if(detailHasEdits())return navigationWarning('詳細の変更と、かんたんの下書きが、どちらも未保存です。この窓を閉じて、右上の「LX キューを保存」を押すと、詳細を開けます。');
  finishLevelGesture();
  if(!resetDetail())return navigationWarning(cueNavigationMessage);
  GAMMA_LIGHT_EDITOR.clearTimelineFrame();
 }
 clearLocationHint();wanted=value;hooks.stop();render();refreshDetail();
}
function openFixtureDetail(fid){
 if(!active()||busy||task||context?.readOnly||GAMMA_LIGHT_EDITOR.status().busy)return false;
 const latest=parent.GAMMA_LIGHT_HOST.context();
 if(!latest||latest.readOnly)return false;
 const scene=sc().id,cueId=q()?.id||null;
 if(!same(context,latest)||context.basis!==latest.basis||latest.activeSceneId!==scene)
  return navigationWarning(cueNavigationMessage);
 if(!hooks.fixtureById(fid))return false;
 mode(false);
 if(active()||sc().id!==scene||(q()?.id||null)!==cueId)return false;
 const fixture=hooks.fixtureById(fid);
 if(!fixture)return false;
 hooks.selectFixtureRow(fixture,false,true);
 focusDetailFixture(fid);
 return true;
}
function focusDetailFixture(fid){
 const rows=$('list').querySelectorAll('.row[data-fixture-id]');
 let destination=[...rows].find(row=>row.dataset.fixtureId===fid&&row.getClientRects().length);
 if(!destination){
  destination=$('insp');
  if(!destination.getClientRects().length){
   if(sharedPanels)sharedPanels.setCollapsed('selected',false);
   else {layoutPrefs.detail.closed.selected=false;applyLayout();}
  }
 }
 destination.tabIndex=-1;
 destination.focus({preventScroll:true});
 destination.scrollIntoView({block:'nearest',inline:'nearest'});
}
function enterSimple(){
 if(busy||!context||context.readOnly)return;
 if(P.canUseSimple(state.rig,state.dims,context.venueType,context.wings))return mode(true);
 if(refreshPending()||state.dirty)return navigationWarning('この機材配置はかんたん操作に対応していません。未保存の照明編集があります。この窓を閉じて、右上の「LX キューを保存」を押してください。照明の調整は詳細で続けられます。');
 return window.GAMMA_SIMPLE_LIGHT_UI.configurePreset(P.DEFAULT_PRESET_ID,{fromSimpleEntry:true});
}
function clearLocationHint(){
 hoverPartId='';focusPartId='';pointerFocusPartId='';
 hoverFixtureButton=null;focusFixtureButton=null;fixtureHintCanvas.hidden=true;
}
function bindFixtureHint(location,power){
 location.onpointerenter=event=>{
  if(event.pointerType==='touch'){clearLocationHint();return;}
  hoverFixtureButton=power;paintFixtureHint();
 };
 location.onpointerleave=()=>{
  if(hoverFixtureButton===power){hoverFixtureButton=null;paintFixtureHint();}
 };
 power.onfocus=()=>{
  if(power.matches(':focus-visible')){focusFixtureButton=power;paintFixtureHint();}
 };
 power.onblur=()=>{
  if(focusFixtureButton===power){focusFixtureButton=null;paintFixtureHint();}
 };
}
function paintFixtureHint(){
 const button=hoverFixtureButton||focusFixtureButton;
 if(!button?.getClientRects().length||document.hidden||!active()){
  hoverFixtureButton=null;focusFixtureButton=null;fixtureHintCanvas.hidden=true;return;
 }
 const view=$('simple-front');
 if(fixtureHintCanvas.width!==view.width)fixtureHintCanvas.width=view.width;
 if(fixtureHintCanvas.height!==view.height)fixtureHintCanvas.height=view.height;
 fixtureHintCanvas.hidden=!hooks.paintSimpleFixtureHint(fixtureHintCanvas,button.dataset.fixtureId);
}
function bindLocationHint(button,id){
 button.onpointerenter=event=>{if(event.pointerType!=='touch')showLocationHint(id,'hover');else{clearLocationHint();paintPreview(true);}};
 button.onpointerleave=()=>{if(hoverPartId===id)showLocationHint('','hover');};
 button.onpointerdown=()=>{pointerFocusPartId=id;if(focusPartId){focusPartId='';paintPreview(true);}};
 button.onpointerup=()=>{pointerFocusPartId='';};
 button.onfocus=()=>{if(pointerFocusPartId!==id)showLocationHint(id,'focus');};
 button.onblur=()=>{if(focusPartId===id)showLocationHint('','focus');};
}
function showLocationHint(id,kind){if(kind==='hover')hoverPartId=id;else focusPartId=id;paintPreview(true);}
function paint(){paintPreview(false);}
let plainPreviewWidth=0, plainPreview=null;
function paintPreview(locationOnly){
 const workLight=$('simple-work-light'),workLightLabel=T('作業灯を消す');
 workLight.firstElementChild.firstElementChild.textContent=workLightLabel;workLight.setAttribute('aria-label',workLightLabel);
 workLight.setAttribute('aria-pressed',String(previewBlackout));
 const hinted=active()&&supported()?F.parts(state.rig).find(p=>p.id===(hoverPartId||focusPartId)):null;
 const hint=$('simple-location-hint'),canvas=$('simple-front');
 hint.hidden=!hinted;
 if(hinted){hint.textContent=T('機材配置')+' · '+T(hinted.name);canvas.setAttribute('aria-describedby',hint.id);}
 else canvas.removeAttribute('aria-describedby');
 const pixelWidth=Math.max(1000,canvas.clientWidth)*(window.GAMMA_RENDER_RESOLUTION?.factor()||1);
 const visible=active()&&supported()&&!document.hidden;
 if(!locationOnly||!visible||plainPreviewWidth!==pixelWidth){plainPreview=null;plainPreviewWidth=0;}
 if(!visible)return;
 const present=source=>{
  canvas.width=source.width;canvas.height=source.height;
  canvas.getContext('2d').drawImage(source,0,0);
 };
 // A location-only change can restore the exact underlying frame. Cue, seat,
 // playback and resize paints invalidate it before drawing their new frame.
 if(!hinted&&plainPreview){
  present(plainPreview);plainPreview=null;
 }else if(hinted||plainPreviewWidth===0){
  if(hinted&&plainPreviewWidth&&!plainPreview){
   plainPreview=document.createElement('canvas');
   plainPreview.width=canvas.width;plainPreview.height=canvas.height;
   plainPreview.getContext('2d').drawImage(canvas,0,0);
  }
  const old={show:state.show,sel:state.sel,solo:state.solo,dim:state.dim,t:state.play.t};
  try{
   state.show={...state.show,blackout:previewBlackout,beam:true,performers:true,floor:true,fixtures:false,names:true,path:false,no:false,grid:false};
   state.sel=new Set();state.solo=false;state.dim=100;state.play.t=state.play.on?old.t:0;
   present(hooks.drawSimpleFront({pixelWidth,cue:draft||saved(),live:!edited&&!mirrorPending(),seat:state.frontSeats?.[previewSeat]||previewSeat,fixtureHintIds:hinted?.fixtureIds||[]}));
   if(!hinted)plainPreviewWidth=pixelWidth;
  }finally{state.show=old.show;state.sel=old.sel;state.solo=old.solo;state.dim=old.dim;state.play.t=old.t;}
 }
 const marker=$('simple-fixture-hint');if(marker&&!marker.hidden)paintFixtureHint();
}
function positionSimpleWarning(){
 const warning=$('simple-warning'),layers=sectionNodes.layers;
 const anchor=layers.hidden?groups:layers.querySelector(':scope > :is(.gamma-stack-head,.light-layout-fold)');
 if(warning.nextElementSibling!==anchor)anchor.before(warning);
}
function render(onSaveStatusChange=()=>GAMMA_LIGHT_EDITOR.refreshSaveStatus()){if(!context)return;refreshPending();
 const entry=$('simple-mode-on'),blocked=!P.canUseSimple(state.rig,state.dims,context.venueType,context.wings);
 entry.setAttribute('aria-disabled',String(blocked));entry.classList.toggle('is-unavailable',blocked);if(blocked)entry.setAttribute('aria-haspopup','dialog');else entry.removeAttribute('aria-haspopup');
 entry.dataset.tipDescription=blocked?T(standardSetRequired):'';
 entry.title=entry.dataset.tipDescription;
 // A restored pending draft remains visible/exportable; an unsupported fresh entry opens Detail.
 if(blocked&&!edited&&!timeEdited)wanted=false;
 const unavailable=$('simple-unavailable');
 const wasUnavailable=!unavailable.hidden&&unavailable.parentElement===panel.parentElement;
 if(blocked&&!active()){
  // Keep the reason, safe conversion and Detail route reachable beside the disabled entry.
  if(unavailable.parentElement===panel)panel.before(unavailable);
  unavailable.hidden=state.mode!=='move';
  const assessment=P.assessStage(state.dims,context.venueType,$('simple-rig-preset').value,context.wings,{sizeId:context.venueMask?.sizeId});
  $('simple-configure').disabled=busy||context.readOnly||state.dirty||assessment.status==='unavailable';
 }else{panel.insertBefore(unavailable,panel.querySelector('.simple-workbench'));unavailable.hidden=true;}
 const classes=document.documentElement.classList,modeChanged=classes.contains('simple-light-active')!==active();
 panel.hidden=!active();bar.hidden=state.mode!=='move';classes.toggle('simple-light-active',active());
 const workLight=$('simple-work-light');
 workLight.querySelector('.view-key').hidden=panel.hidden;
 if(panel.hidden)workLight.removeAttribute('aria-keyshortcuts');
 else workLight.setAttribute('aria-keyshortcuts','G');
 const showUnavailable=blocked&&!active()&&!unavailable.hidden;
 if(modeChanged||wasUnavailable!==showUnavailable)onSaveStatusChange();
 $('simple-mode-on').setAttribute('aria-pressed',String(wanted));$('simple-mode-off').setAttribute('aria-pressed',String(!wanted));applyLayout();if(!active()){renderCueFades();return;}
 if(!pendingSelected&&!edited&&!timeEdited&&!mirrorPending()&&!busy&&targetId!==(hooks.lxEditingQ(sc())?.id||'')){targetId=hooks.lxEditingQ(sc())?.id||'';reset();}
 if(sceneId!==sc().id&&!draftOrigin){clearLocationHint();targetId=hooks.lxEditingQ(sc())?.id||'';reset();}
 selectRows($('simple-scene'),state.scenes.map(s=>[s.id,s.name]),sc().id);selectRows($('simple-cue'),[['','現在の明かり（適用時にキューを作成）'],...(sc().lxq||[]).map(q=>[q.id,(q.no||q.seq||'')+' '+(q.name||'LX')])],targetId||'');
 const ok=supported();$('simple-unavailable').hidden=ok;panel.querySelector('.simple-workbench').hidden=!ok;
 if(!ok){$('simple-rig-info').textContent=P.assessStage(state.dims,context.venueType,$('simple-rig-preset').value,context.wings,{sizeId:context.venueMask?.sizeId}).message;return;}
 renderSeats();
 const parts=viewParts(),partNodes=$('simple-parts');
 renderLayers(parts);sectionNodes.positions.hidden=!functionId||functionId==='custom';
 for(const x of functions){let button=$('simple-pattern-'+x.id);if(!button){button=el('button');button.id='simple-pattern-'+x.id;button.type='button';button.append(el('b'),el('small'));button.onclick=()=>chooseFunction(x.id);button.onpointerenter=()=>{descriptionHover=x.id;renderDescription();};button.onpointerleave=()=>{descriptionHover='';renderDescription();};button.onfocus=()=>{descriptionFocus=x.id;renderDescription();};button.onblur=()=>{descriptionFocus='';renderDescription();};$('simple-patterns').append(button);}
 const base=provisional?.base||draft,capable=parts.some(p=>eligible(p,x.id)&&!F.occupied(base,state.rig,p.id));button.disabled=busy||context.readOnly||blocked||!capable;button.setAttribute('aria-pressed',String(functionId===x.id));button.firstChild.textContent=T(x.name);button.title=capable?T(x.name):T(x.id==='side'&&!P.availableParts(state.rig,'side').length?M.NO_SIDE_WINGS:'この種類を使える空き位置がありません');const count=parts.filter(p=>storedMeta(p.id).patternId===x.id).length;button.lastChild.textContent=x.id==='side'&&!P.availableParts(state.rig,'side').length?T(M.NO_SIDE_WINGS):count?T('使用中: {count}か所',{count}):T('未使用');}

 renderPatternFilter();

 const wantedIds=new Set();for(const p of parts){const id='simple-part-'+p.id.replace(/[^a-z0-9-]/gi,'-');wantedIds.add(id);let button=$(id);if(!button){button=el('button');button.id=id;button.type='button';button.append(el('b'),el('small'));button.onclick=()=>choosePosition(p.id);
 bindLocationHint(button,p.id);
 partNodes.append(button);}button.hidden=!eligible(p);button.disabled=busy||context.readOnly||(occupied(p.id)&&p.id!==partId);button.setAttribute('aria-pressed',String(partId===p.id));const kept=storedMeta(p.id),title=T(p.name),summary=occupied(p.id)?T('使用中: {function}',{function:T(functionName(kept.patternId))}):T('未使用');button.title=occupied(p.id)?T('使用中: {function}',{function:T(functionName(kept.patternId))})+' · '+T('レイヤーの一覧から選んで編集してください'):T(title);if(button.firstChild.textContent!==title)button.firstChild.textContent=title;if(button.lastChild.textContent!==summary)button.lastChild.textContent=summary;}for(const node of [...partNodes.children])if(!wantedIds.has(node.id))node.remove();
 let spreadText='';
 const p=selectedPart(),o=p?meta():P.defaults(),adjusted=p&&F.detailAdjusted(draft,state.rig,p.id);if(p){$('simple-part-title').textContent=p?T('調整: {position}',{position:T(p.name)})+(adjusted?' · '+T('詳細で調整済み'):''):T('調整');$('simple-role-change').textContent='';
 if(![...$('simple-color').options].some(x=>x.value===o.color))$('simple-color').add(new Option(o.color,o.color));$('simple-color').value=o.color;if(document.activeElement!==$('simple-level'))$('simple-level').value=o.level;$('simple-level-range').value=o.level;if(document.activeElement!==$('simple-size'))$('simple-size').value=o.sizeM;$('simple-size-range').value=o.sizeM;$('simple-side-label').hidden=!p||p.mountType==='mirrorball'||p.mountType==='cyc'||p.fixtureIds.length<2||o.patternId==='custom';$('simple-side').value=partId===F.LASERS?F.laserSide(draft,state.rig):partId===F.SS?({shimote:'left',kamite:'right'}[F.direction(draft,state.rig)]||'both'):(o.side||'both');$('simple-side-mixed').hidden=!F.mixed(draft,state.rig,partId);$('simple-side-mixed').textContent=T(F.floorGroup(partId)?'転がしの設定が灯体ごとに違います。詳細で調整してください':'左右で違う');if(F.floorGroup(partId))$('simple-side-label').hidden=true;
 for(const [label,input,key,type]of [['simple-laser-span-label','simple-laser-span','laserSpanDeg','laser'],['simple-moving-period-label','simple-moving-period','periodSec','moving'],['simple-flash-hz-label','simple-flash-hz','flashHz','flash']]){const show=o.patternId===type;$(label).hidden=!show;if(show&&document.activeElement!==$(input))$(input).value=o[key];}
 $('simple-canopy-pair-label').hidden=o.patternId!=='canopy'||o.lampCount!==2;
 $('simple-canopy-pair').value=o.canopyPair||'12-6';
 if(o.patternId==='canopy')$('simple-side-label').hidden=true;
 renderSearchlightForm(o);
 const targets=[...(sc().pieces||[]).filter(x=>x.kind==='performer').map(x=>['person:'+x.id,x.name||'人物']),['place:center','中央'],['place:left','客席から見て左'],['place:right','客席から見て右'],['place:back','奥'],['place:front','手前']];if(o.target&&!targets.some(x=>x[0]===o.target))targets.push([o.target,'対象の人物が不在']);selectRows($('simple-target'),targets,o.target);$('simple-target-label').hidden=!['spot','gobo','follow'].includes(o.patternId);$('simple-size-label').hidden=true; // Retain the legacy size controls/data, never display a second spread control.
 const countId=F.ids(state.rig,partId).find(id=>draft?.simpleComposition?.parts?.[id]?.patternId!=='off')||F.ids(state.rig,partId)[0];
 const areaVisible=P.supportsArea(state.rig,p,o);$('simple-area-label').hidden=!areaVisible;
 const areaRows=areaVisible?P.areaChoices(state.rig,p,o):[];
 selectRows($('simple-area'),areaRows.map(a=>[a.id,T(a.name)+(a.disabled?' · '+T(a.reason):'')]),o.area||'all');
 for(const option of $('simple-area').options){const choice=areaRows.find(a=>a.id===option.value);option.disabled=!!choice?.disabled;option.title=choice?.reason?T(choice.reason):'';}
 const areaReason=areaRows.find(a=>a.disabled)?.reason||'';$('simple-area-reason').hidden=!areaVisible||!areaReason;$('simple-area-reason').textContent=T(areaReason);
 $('simple-orientation-label').hidden=!P.supportsCross(state.rig,p,o);$('simple-orientation').value=o.orientation||'parallel';
 renderFixtures(p);
 const range=F.floorGroup(partId)&&F.mixed(draft,state.rig,partId)?null:P.spreadControl(draft,state.rig,F.ids(state.rig,partId));
 $('simple-spread-label').hidden=!range;
 if(range){
  const spread=Math.round(P.displayedSpread(draft,state.rig,state.dims,countId));
  const applied=Math.max(range.min,Math.min(range.max,spread));
  const input=spreadOvershoot??spread;
  const angles=new Map();
  for(const {optical,angle} of range.angles){
   const label=fixtureTypeLabel(optical==='spot'||optical==='wash'?'fixed-'+optical:'moving-unset');
   if(!angles.has(label))angles.set(label,new Set());
   angles.get(label).add(angle);
  }
  const readings=[...angles].map(([label,values])=>label+' '+[...values].map(value=>value+'°').join('・'));
  const separate=angles.size>1||[...angles.values()].some(values=>values.size>1);
  const actual=range.angles[0].angle;
  if(input!==applied){
   spreadText=T('入力{input}°／反映{applied}°（この灯体の上限）',{input,applied:separate?applied:actual});
  }
  if(separate||!spreadText&&Math.round(actual)!==spread)spreadText=[spreadText,...readings].filter(Boolean).join('／');
  for(const id of ['simple-spread','simple-spread-range']){
   const node=$(id);node.min=range.min;node.max=range.max;
   if(document.activeElement!==node)node.value=applied;
   if(spreadText)node.setAttribute('aria-describedby','simple-spread-limit');
   else node.removeAttribute('aria-describedby');
  }
 }
 const spreadHint=$('simple-spread-limit');
 if(spreadHint.textContent!==spreadText)spreadHint.textContent=spreadText;
 spreadHint.hidden=!spreadText;
 const isBall=p.mountType==='mirrorball';$('simple-mirror-controls').hidden=!isBall;
 $('simple-strobe-on').closest('.simple-strobe-control').hidden=isBall;
 if(isBall){const ball=mirrorBallFixture();if(ball){
  $('simple-mirror-rotation').value=draft?.lights?.[ball.id]?.on===true?'on':'off';
  hooks.renderMirrorBallSettings($('simple-mirror-settings'),ball.id,{onChange:changeMirrorSetting,disabled:busy||context.readOnly});
  $('simple-mirror-surfaces').textContent=T('粒は床・ホリゾント（3Dでは天井・袖も）に散ります。範囲は球の位置とピンの向きで決まります。');
 }}
 const strobe=o.strobe||{on:false,kind:'sharp',hz:2,duty:50,depth:0,phaseNorm:0};
 $('simple-strobe-on').checked=!!strobe.on;$('simple-strobe-settings').hidden=!strobe.on;
 for(const [id,value] of [['simple-strobe-hz',strobe.hz],['simple-strobe-duty',strobe.duty]])if(document.activeElement!==$(id))$(id).value=value;
 }
 renderDescription();renderCueFades();renderFade();
 const visibleWarnings=warnings=>warnings.filter(warning=>!spreadText||warning!=='広がり方を機材の照射角の範囲に収めました').join(' ／ ');
 $('simple-warning').textContent=(P.centerClearance(state.rig,state.dims).length?T('中心の空きに灯体があります（直径0.35Ø）。')+' ': '')+(visibleWarnings(error.split(' ／ '))||visibleWarnings(meta().warnings||[])||P.targetStatus(draft,sc().pieces||[]).join(' ／ ')||(draft?.migrationState?'このキューの明かりは要再設定です。':'')|| (adjusted?'この位置の型を選び直すと、詳細の調整を置き換えます。':''));
 $('simple-status').textContent=busy?'適用しています…':edited||timeEdited?'':draft?.simplePreset?'旧かんたん照明を表示中。操作した位置だけを変更します。':state.dirty||mirrorPending()?'':'適用済みの明かりを表示中';
 for(const control of panel.querySelectorAll('.simple-controls input,.simple-controls select,.simple-controls button')){const layer=control.closest('.simple-layer-adjust')?.dataset.layerPart,role=layer?storedMeta(layer).patternId:functionId;control.disabled=busy||context.readOnly||control.dataset.fixtureBlocked==='true'||(layer&&!occupied(layer))||(role==='custom'&&!control.closest('.part-light-number,.simple-strobe-control,.simple-mirror-controls,.simple-fixture-row'));}
 const adoptButton=$('simple-adopt'),adoptLabel=T(assistCueId===null?'適用する':'LX キューを保存');if(adoptButton.textContent!==adoptLabel)adoptButton.textContent=adoptLabel;
 $('simple-adopt').disabled=busy||context.readOnly||(!edited&&!timeEdited&&!state.dirty&&!(mayAdjust()&&roleChange())&&!needsReaim());$('simple-new-cue').disabled=busy||context.readOnly;$('simple-scene').disabled=busy;$('simple-cue').disabled=busy;sharedPanels?.refresh();positionSimpleWarning();paint();}
async function change(patch,gesture=null){if(busy||context.readOnly||!supported()||!mayAdjust())return false;if(!roleChange()&&!('patternId' in patch)&&Object.keys(patch).every(key=>(key==='side'&&partId===F.SS?F.direction(draft,state.rig):key==='side'&&partId===F.LASERS?F.laserSide(draft,state.rig):meta()[key])===patch[key]))return false;const identity=owner(context),id=partId,chosenFunction=functionId,gainOnly='level' in patch&&!roleChange()&&F.detailAdjusted(draft,state.rig,id);if(!gainOnly&&!Object.keys(patch).every(key=>['spreadDeg','strobe'].includes(key))&&F.detailAdjusted(draft,state.rig,id)&&!await parent.GAMMA_SURFACE_DIALOG.confirm(T('この位置の詳細編集を、選んだ明かりの型で置き換えます。続けますか？')))return false;if(identity!==owner(parent.GAMMA_LIGHT_HOST.context())||id!==partId||chosenFunction!==functionId)return false;try{const result=gainOnly?F.gain(draft,state.rig,id,patch.level):F.patch(draft,state.rig,P.searchlightDims(state.dims,state.venueMask),sc().pieces||[],id,patch);if(!gesture||!gesture.recorded){undoDrafts.push(draftSnapshot());redoDrafts=[];if(gesture)gesture.recorded=true;}draft=result.cue;provisional=null;editingPartId=id;edited=true;error=result.warnings.join(' ／ ');}catch(e){error=e.message;render();return false;}render();GAMMA_LIGHT_EDITOR.saveDraft();return true;}
function track(fn){if(busy||task)return task||Promise.resolve();const next=fn();task=next;next.finally(()=>{if(task===next)task=null;});return next;}
function adopt(){return track(async()=>{
 finishLevelGesture();refreshPending();
 const timingOnly=!!q()&&timeEdited&&!edited;
 if(assistCueId===undefined&&!timingOnly&&((mayAdjust()&&roleChange())||needsReaim())&&!await change({patternId:functionId}))
  return {persisted:false,error};
 return saveCandidate(false);
});}
async function saveForLeave(){
 const preview=detailPreview.active();
 if(preview&&detailPreview.hasEdits())return window.GAMMA_SIMPLE_LIGHT_UI.commitDetail();
 if(preview)detailPreview.close();
 try {return await adopt();}
 finally {
  if(preview && refreshPending()){resetDetail();refreshDetail();}
 }
}
const originScene=()=>draftOrigin&&state.scenes.find(row=>row.id===draftOrigin.sceneId);
function currentOrigin(nextCueId){
 const origin=draftOrigin, latest=parent.GAMMA_LIGHT_HOST.context();
 const row=originScene();
 const stored=latest.design?.scenes.find(row=>row.id===origin?.sceneId);
 if(!origin||!row||owner(latest)!==origin.owner||
    latest.basis!==origin.basis||latest.baseBasis!==origin.baseBasis||
    sc().id!==origin.sceneId||latest.activeSceneId!==origin.sceneId||
    (origin.cueId&&!row.lxq.some(q=>q.id===origin.cueId))||
    (origin.hostCue&&!stored?.lxq?.some(cue=>cue.id===origin.cueId))||
    (nextCueId&&(q()?.id!==origin.cueId||!row.lxq.some(cue=>cue.id===nextCueId)||
      !stored?.lxq?.some(cue=>cue.id===nextCueId))))throw Error('ショーが更新されています。下書きを確認してから適用してください');
 return {...origin,revision:latest.contextRevision};
}
async function saveCandidate(detail,nextCueId){
 const token={context:{...context}};operation=token;busy=true;
 const unlockDetail=detail||nextCueId?GAMMA_LIGHT_EDITOR.lockDetail(token):null;
 try{
  if(detail){
   const warnings=P.targetStatus(edited?draft:hooks.cue(),sc().pieces||[]);
   if(warnings.length){
    detailPreview.markSaveRejected();
    GAMMA_LIGHT_EDITOR.detailError(warnings.join(' ／ '));
    return;
   }
  }
  const origin=detail||nextCueId?currentOrigin(nextCueId):null;
  if(nextCueId){
   if(detail)detailPreview.prepareCandidate();
   else render();
  }
  const id=assistCueId, currentSceneId=sc().id, currentTargetId=targetId, selected=detail?[...state.sel]:null;
  const candidate=detail?GAMMA_LIGHT_EDITOR.buildDetail():GAMMA_LIGHT_EDITOR.build();
  const receipt=!origin&&!edited&&!timeEdited&&state.dirty
   ? await GAMMA_LIGHT_EDITOR.apply()
   : await GAMMA_LIGHT_EDITOR.applyCandidate(candidate,origin);
  if(!owned(token))return;
  if(!receipt?.persisted)throw Error(receipt?.error||'保存できませんでした');
  context=receipt.context;
  const sameSelection=sc().id===currentSceneId&&targetId===currentTargetId;
  if(sameSelection)targetId=id===undefined?(pendingId||targetId):(id||'');
  reset();
  busy=false;
  if(sameSelection&&targetId)hooks.viewLightCue(currentSceneId,targetId);
  if(sameSelection&&selected)state.sel=new Set(selected.filter(hooks.fixtureById));
  return receipt;
 }catch(e){
  if(owned(token)){
   error=e.message;
   if(detail){
    detailPreview.markSaveRejected();
    GAMMA_LIGHT_EDITOR.detailError(error);
   }else if(nextCueId)GAMMA_LIGHT_EDITOR.detailError(error);
  }
  return {persisted:false,error:e.message};
 }finally{
  unlockDetail?.();
  if(operation===token){
   busy=false;operation=null;
   if(detail)refreshDetail();
   else render();
  }
 }
}
function saveBeforeCueSelection(nextCueId){
 const origin=draftOrigin;
 if(!origin?.hostCue||assistCueId!==undefined||state.play.on||
    sc().id!==origin.sceneId||!nextCueId||nextCueId===origin.cueId||
    !context?.design?.scenes.find(row=>row.id===origin.sceneId)?.lxq?.some(cue=>cue.id===nextCueId))return false;
 if(busy||task)return true;
 const detail=detailPreview.active();
 if(!detail&&detailHasEdits()){
  navigationWarning('未適用の編集を先に適用してください');
  return true;
 }
 track(async()=>{
  finishLevelGesture();
  const receipt=await saveCandidate(detail,nextCueId);
  if(!receipt?.persisted||!same(context,receipt.context)||sc().id!==origin.sceneId||
     q()?.id!==origin.cueId||refreshPending())return;
  const latest=parent.GAMMA_LIGHT_HOST.context();
  if(!same(latest,receipt.context)||latest.basis!==receipt.context.basis||
     latest.activeSceneId!==origin.sceneId||!sc().lxq.some(cue=>cue.id===nextCueId))return;
  hooks.lxEnterCue(state.sceneIndex,nextCueId);
 });
 return true;
}
function decorateDesign(design,detail=false){
 if(!detail)refreshPending();
 if(!edited&&!timeEdited)return design;
 const row=design.scenes.find(x=>x.id===(draftOrigin?.sceneId||sc().id));
 if(!row)throw Error('ショーが更新されています。下書きを確認してから適用してください');
 const cueId=draftOrigin?.cueId||null;
 let lx=row.lxq.find(x=>x.id===cueId);
 if(cueId&&!lx)throw Error('ショーが更新されています。下書きを確認してから適用してください');
 const cue=detail?(lx?.cue||row.cue):clone(draft);
 if(assistCueId===null){if(edited)row.cue=cue;return design;}
 if(!lx){
  pendingId=pendingId||hooks.uid('lx');
  lx={id:pendingId,seq:Math.max(0,...row.lxq.map(q=>Number(q.seq)||0))+1,no:String(row.lxq.length+1),name:'パートの明かり',trigger:'',follow:{mode:'go'},cue,timing:M.withCueFade(M.newCueTiming(row),fade)};
  row.lxq.push(lx);
 }
 if(edited){lx.cue=cue;if(assistCueId===undefined)row.cue=clone(cue);}
 if(timeEdited&&(!detail||!cueId))lx.timing=draftTiming(lx.timing);
 if(assistCueId===undefined)row.lxEditing=lx.id;
 return design;
}
$('simple-configure').onclick=(requested,options={})=>track(async()=>{const token={context:{...context},kind:'conversion'},preset=typeof requested==='string'?requested:$('simple-rig-preset').value;operation=token;busy=true;error='';render();try{const design=P.withRig(GAMMA_LIGHT_EDITOR.build(),state.dims,context.venueType,preset,context.wings,{sizeId:context.venueMask?.sizeId}),count=[...design.scenes,...(design.archivedScenes||[])].reduce((n,s)=>n+(s.lxq||[]).length,0)+(context.fixtureAlternatives||[]).reduce((n,x)=>n+(x.native?.lxq||[]).length,0),alternatives=(context.fixtureAlternatives||[]).length;const message=(preset===P.DEFAULT_PRESET_ID?T('かんたん照明は標準セットだけで使えます。')+'\n\n':'')+T("元のショーを残して、新しい版に「{preset}」を配置します。全シーンの機材配置が変わり、{count}件の照明キューと{alternatives}件の照明の別案は、時刻と名前を保って明かりを要再設定にします。続けますか？",{preset:T(P.presets.find(x=>x.id===preset).name),count,alternatives});if(!await parent.GAMMA_SURFACE_DIALOG.confirm(message,options.fromSimpleEntry?(_dialog,ok)=>{ok.textContent=T('変更');}:undefined))return;if(!owned(token))return;const next=await parent.GAMMA_LIGHT_HOST.beginSimpleCopy(design,context.basis,{owner:token.context});if(owner(next)!==owner(parent.GAMMA_LIGHT_HOST.context()))return;const destination=options.stayInPlacement?'light-placement':'light-design';if(!options.stayInPlacement)await parent.GAMMA_WORKSPACE.select(destination);GAMMA_LIGHT_EDITOR.open(next,destination);wanted=true;context=next;targetId=null;sceneId='';reset();}catch(e){if(owned(token))error=e.message;}finally{if(operation===token){busy=false;operation=null;render();if(error)$('simple-rig-info').textContent=error;}}});
$('simple-new-cue').onclick=()=>GAMMA_LIGHT_EDITOR.editLx(()=>{
 if(busy||context.readOnly||!supported())return;
 if(refreshPending()||state.dirty){error='保存するか、取り消しで試し表示を戻してからキューを追加してください';render();return;}
 return track(async()=>{const token={context:{...context}};operation=token;busy=true;render();try{
  const design=GAMMA_LIGHT_EDITOR.build(),row=design.scenes.find(x=>x.id===sc().id);
  const no=RIG_ENGINE.cueNumberNext(design.scenes.flatMap(s=>(s.lxq||[]).map(q=>q.no)));
  const lx={id:hooks.uid('q'),seq:Math.max(0,...row.lxq.map(q=>Number(q.seq)||0))+1,no,name:'',trigger:'',at:new Date().toISOString(),cue:clone(saved()),timing:M.newCueTiming(row)};
  row.lxq.push(lx);row.lxEditing=lx.id;row.cue=clone(lx.cue);
  const receipt=await GAMMA_LIGHT_EDITOR.applyCandidate(design);if(!owned(token))return;if(!receipt?.persisted)throw Error(receipt?.error||'保存できませんでした');
  context=receipt.context;targetId=lx.id;hooks.viewLightCue(row.id,lx.id);partId='';functionId='';editingPartId='';reset();
 }catch(e){if(owned(token))error=e.message;}finally{if(owned(token)){busy=false;operation=null;render();}}});
});
$('simple-rig-preset').onchange=render;
$('simple-mode-on').onclick=enterSimple;$('simple-mode-off').onclick=()=>mode(false);$('simple-unavailable-detail').onclick=()=>mode(false);$('simple-playback-open').onclick=()=>parent.GAMMA_WORKSPACE?.beginPlaybackPreview?.();$('simple-adopt').onclick=()=>adopt();
function finishLevelGesture(){levelGesture=null;sizeGesture=null;spreadOvershoot=null;}
function levelInput(e){
 const node=e.target;if(node.value===''||!node.validity.valid)return;
 const level=Number(node.value);if(!Number.isFinite(level))return;
 const gesture=levelGesture||(levelGesture={recorded:false,pending:null,running:false,identity:owner(context),part:partId,function:functionId});
 gesture.pending=level;$('simple-level').value=level;$('simple-level-range').value=level;
 if(gesture.running)return;gesture.running=true;
 // A detailed-role replacement may await confirmation. Coalesce samples while
 // it is open rather than opening one dialog per input or editing a later owner.
 (async()=>{try{while(gesture.pending!==null){
  if(gesture.identity!==owner(context)||gesture.part!==partId||gesture.function!==functionId)break;
  const value=gesture.pending;gesture.pending=null;
  const needsChange=roleChange()||meta().level!==value;
  if(!await change({level:value},gesture)&&needsChange){if(gesture.identity===owner(context)&&gesture.part===partId){$('simple-level').value=meta().level;$('simple-level-range').value=meta().level;render();}break;}
 }}catch(e){if(gesture.identity===owner(context)){error=e.message;render();}}finally{gesture.pending=null;gesture.running=false;}})();
}
$('simple-color').onchange=e=>{finishLevelGesture();change({color:e.target.value});};
$('simple-area').onchange=e=>{finishLevelGesture();change({area:e.target.value});};
$('simple-orientation').onchange=e=>{finishLevelGesture();change({orientation:e.target.value});};
function toggleFixture(fid){
 if(!active()||busy||context?.readOnly||!supported()||parent.GAMMA_LIGHT_HOST.context()?.readOnly)return false;
 finishLevelGesture();
 try{
  const fixture=F.fixtureStates(draft,state.rig,state.dims,partId).find(f=>f.id===fid);if(!fixture)return false;
  const result=F.setFixtureEnabled(draft,state.rig,state.dims,sc().pieces||[],partId,fid,!fixture.currentOn);
  remember();provisional=null;setDraft(result);
  return true;
 }catch(errorValue){error=errorValue.message;render();return false;}
}
$('simple-fixtures').onclick=e=>{
 const button=e.target.closest('button[data-fixture-id]');
 if(button&&!button.disabled)toggleFixture(button.dataset.fixtureId);
};
for(const id of ['simple-level','simple-level-range']){const node=$(id);node.oninput=levelInput;node.onchange=e=>{levelInput(e);finishLevelGesture();};node.onblur=finishLevelGesture;}
function sizeInput(e){
 const node=e.target;if(node.value===''||!node.validity.valid)return;
 const sizeM=Number(node.value);if(!Number.isFinite(sizeM))return;
 const gesture=sizeGesture||(sizeGesture={recorded:false,pending:null,running:false,identity:owner(context),part:partId});
 gesture.pending=sizeM;$('simple-size').value=sizeM;$('simple-size-range').value=sizeM;
 if(gesture.running)return;gesture.running=true;
 (async()=>{try{while(gesture.pending!==null){if(gesture.identity!==owner(context)||gesture.part!==partId)break;const value=gesture.pending;gesture.pending=null;if(!await change({sizeM:value,spreadDeg:null},gesture)){if(gesture.identity===owner(context)&&gesture.part===partId){$('simple-size').value=meta().sizeM;$('simple-size-range').value=meta().sizeM;render();}break;}}}catch(e){if(gesture.identity===owner(context)){error=e.message;render();}}finally{gesture.pending=null;gesture.running=false;}})();
}
for(const id of ['simple-size','simple-size-range']){const node=$(id);node.oninput=sizeInput;node.onchange=e=>{sizeInput(e);finishLevelGesture();};node.onblur=finishLevelGesture;}
$('simple-canopy-pair').onchange=e=>{finishLevelGesture();change({canopyPair:e.target.value});};
$('simple-side').onchange=e=>{finishLevelGesture();change({side:partId===F.SS?({left:'shimote',right:'kamite'}[e.target.value]||'both'):e.target.value});};$('simple-target').onchange=e=>change({target:e.target.value});$('simple-scene').onchange=e=>{if(edited||timeEdited||mirrorPending()){navigationWarning(sceneNavigationMessage);return;}parent.GAMMA_LIGHT_HOST.openScene(e.target.value);};$('simple-cue').onchange=e=>{if(edited||timeEdited||mirrorPending()){navigationWarning('保存するか、取り消しで試し表示を戻してからキューを切り替えてください');return;}targetId=e.target.value;if(targetId)hooks.lxEnterCue(state.sceneIndex,targetId);reset();pendingSelected=!targetId;render();};
window.addEventListener('keydown',e=>{if((!active()&&!detailPreview.active()&&!redoDrafts.length)||busy||context?.readOnly||window.GAMMA_LIGHT_HISTORY_ALLOWED?.(e)===false||e.isComposing||!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='z'||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;if(e.shiftKey&&redoDrafts.length){e.preventDefault();e.stopImmediatePropagation();stepDraftHistory(redoDraft);}else if(!e.shiftKey&&undoDrafts.length){e.preventDefault();e.stopImmediatePropagation();stepDraftHistory(undoDraft);}},true);
let keyNoticeTimer=0;
const keyNotice=el('div');keyNotice.id='light-key-notice';keyNotice.className='toast';keyNotice.hidden=true;keyNotice.setAttribute('role','status');document.body.append(keyNotice);
function pendingNavigation(e){
 if((!active()&&!detailPreview.active())||(!refreshPending()&&!busy))return;
 const target=e.target?.closest?.('#scenerow,#panel-lxq');if(!target)return;
 if(!busy&&e.target?.closest?.('#simple-fade,[data-main-direction]'))return;
 if(detailPreview.active()&&!busy){
  const card=e.target.closest('.lxcard[data-lx-id]');
  if(!e.target.closest('#scenerow,#lx-new,.lxbetween,.lxstep')&&(!card||card.dataset.lxId===draftOrigin?.cueId))return;
 }
 e.preventDefault();e.stopImmediatePropagation();
 if(e.type==='click'&&!busy){
  const arrow=e.target.closest('#q-prev,#q-next');
  const card=e.target.closest('.lxcard[data-lx-id]');
  const nextCueId=arrow?hooks.lxNeighbors()[arrow.id==='q-prev'?'prev':'next']?.id
   :card?.dataset.lxSceneId===sc().id&&!e.target.closest('input, textarea, select, button')?card.dataset.lxId:null;
  if(nextCueId&&saveBeforeCueSelection(nextCueId))return;
 }
 navigationWarning(e.target.closest('#scenenav,#place-scene')?sceneNavigationMessage:cueNavigationMessage);
}
for(const event of ['click','change','dragstart'])document.addEventListener(event,pendingNavigation,true);
function lightingKey(e){
 if(state.mode!=='move'||e.defaultPrevented||e.isComposing||e.keyCode===229||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!$('dialog').hidden||e.target?.isContentEditable||e.target?.closest?.('input,textarea,select,[contenteditable=true],[role=combobox],[role=listbox],[role=option],.gamma-short-select'))return;
 const key=e.key.toLowerCase();
 if(key===' '&&e.target?.closest?.('.simple-layer-name,.simple-layer-remove,#simple-adjust-heading')){e.stopImmediatePropagation();return;}
 if(key==='g'){e.preventDefault();e.stopImmediatePropagation();if(active())$('simple-work-light').click();else $('lighttoggles').querySelector('[data-show=blackout]').click();}
 if(key==='c'){e.preventDefault();e.stopImmediatePropagation();clearTimeout(keyNoticeTimer);keyNotice.textContent=T('照明タブでは照明を消すことはできません');keyNotice.hidden=false;keyNoticeTimer=setTimeout(()=>{keyNotice.hidden=true;},3000);}
 if((active()||detailPreview.active())&&(refreshPending()||busy)&&['arrowup','arrowdown','arrowleft','arrowright'].includes(key)){
  e.preventDefault();e.stopImmediatePropagation();
  const vertical=e.key==='ArrowUp'||e.key==='ArrowDown';
  const frameSceneStep=e.currentTarget===window&&(vertical
   ? !e.shiftKey&&!e.target?.closest?.('[role="menu"],[role="listbox"],.lxbody')
   : (e.key==='ArrowLeft'||e.key==='ArrowRight')&&state.soloFigure);
  const parentSceneStep=e.currentTarget===parent&&vertical;
  if(!busy&&!vertical&&!state.soloFigure){
   const next=hooks.lxNeighbors()[key==='arrowleft'?'prev':'next'];
   if(next&&saveBeforeCueSelection(next.id))return;
  }
  navigationWarning(frameSceneStep||parentSceneStep?sceneNavigationMessage:cueNavigationMessage);
 }
}
window.addEventListener('keydown',lightingKey,true);
const parentLightingKey=e=>{
 const frame=parent.document.querySelector('#gamma-light-frame');
 if(parent.document.body.dataset.gammaWorkspace!=='light-design'||!frame||frame.contentWindow!==window||frame.hidden||frame.inert||!GAMMA_LIGHT_EDITOR.status().active)return;
 if([...parent.document.querySelectorAll('dialog[open],.stage-modal:not([hidden]),[aria-modal=true]:not([hidden]),.stage-surface-dialog')].some(n=>n.getClientRects().length))return;
 lightingKey(e);
};
parent.addEventListener('keydown',parentLightingKey,true);
window.addEventListener('pagehide',()=>parent.removeEventListener('keydown',parentLightingKey,true));
window.addEventListener('pageshow',e=>{if(e.persisted)parent.addEventListener('keydown',parentLightingKey,true);});
window.addEventListener('gamma-light-cue-select',e=>{if(!active()||busy||refreshPending())return;targetId=e.detail.lxId;reset();render();});
// The redraw dispatches synchronously, so skip before queuing the reset.
window.addEventListener('gamma-light-edit',()=>{
 if(!refreshingDraftHistory&&context&&!busy&&!detailPreview.active())queueMicrotask(()=>{
  if(!context)return;
  const shouldReset=!edited&&!timeEdited&&(!active()||!mirrorPending());
  const pendingBefore=refreshPending();
  if(shouldReset)reset();
  // Combine a render status change and the pending transition into one notice.
  let saveStatusChanged=false;
  render(()=>{saveStatusChanged=true;});
  if(pendingBefore!==refreshPending()||saveStatusChanged)GAMMA_LIGHT_EDITOR.refreshSaveStatus();
 });
});
function spreadInput(e,commit=false){
 const node=e.target;
 if(node.disabled||$('simple-spread-label').hidden||!commit&&!node.validity.valid)return;
 const previous=Number($('simple-spread-range').value);
 const raw=node.valueAsNumber,min=Number(node.min),max=Number(node.max);
 const value=Math.max(min,Math.min(max,Math.round(Number.isFinite(raw)?raw:previous)));
 $('simple-spread').value=value;$('simple-spread-range').value=value;
 if(!Number.isFinite(raw))return;
 spreadOvershoot=raw===value?null:raw;
 const gesture=sizeGesture||(sizeGesture={recorded:false,pending:null,running:false,identity:owner(context),part:partId});
 gesture.pending=value;
 if(gesture.running)return;gesture.running=true;
 (async()=>{try{while(gesture.pending!==null){if(gesture.identity!==owner(context)||gesture.part!==partId)break;const next=gesture.pending;gesture.pending=null;if(!await change({spreadDeg:next},gesture))render();}}finally{gesture.pending=null;gesture.running=false;}})();
}
const spreadNumber=$('simple-spread'),spreadSlider=$('simple-spread-range');
spreadNumber.oninput=spreadInput;
spreadNumber.onchange=e=>{spreadInput(e,true);sizeGesture=null;};
spreadNumber.onblur=()=>{sizeGesture=null;};
spreadNumber.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}};
spreadSlider.oninput=spreadInput;
spreadSlider.onchange=spreadSlider.onblur=finishLevelGesture;
function changeStrobe(){const old=meta().strobe||{kind:'sharp',depth:0,phaseNorm:0};if(!$('simple-strobe-hz').validity.valid||!$('simple-strobe-duty').validity.valid)return;finishLevelGesture();change({strobe:{...old,on:$('simple-strobe-on').checked,hz:Number($('simple-strobe-hz').value),duty:Number($('simple-strobe-duty').value)}});}
for(const id of ['simple-strobe-on','simple-strobe-hz','simple-strobe-duty'])$(id).onchange=changeStrobe;

function mirrorBallFixture(){return selectedPart()?.fixtureIds.map(id=>hooks.fixtureById(id)).find(RIG_ENGINE.isMirrorBall);}
function changeMirrorSetting(fid,key,value){
 if(busy||context?.readOnly||!supported()||!mayAdjust())return;
 const f=hooks.fixtureById(fid);if(!RIG_ENGINE.isMirrorBall(f)||RIG_ENGINE.mirrorBallOf(f)[key]===value)return;
 finishLevelGesture();remember();hooks.stop();f.mirrorBall={...f.mirrorBall,[key]:value};provisional=null;
 hooks.refreshApplyState();render();GAMMA_LIGHT_EDITOR.saveDraft();
}
$('simple-mirror-rotation').onchange=e=>{
 if(busy||context?.readOnly||!supported()||!mayAdjust())return;
 const f=mirrorBallFixture();if(!f)return;const on=e.target.value==='on';if(draft?.lights?.[f.id]?.on===on)return;
 finishLevelGesture();remember();draft=clone(draft);draft.lights[f.id]={...draft.lights[f.id],on,level:0};
 const generated=draft.simpleComposition?.parts?.[partId]?.generated;if(generated?.[f.id])generated[f.id]=clone(draft.lights[f.id]);
 edited=true;provisional=null;render();GAMMA_LIGHT_EDITOR.saveDraft();
};

adjustmentTemplate=adjustPanel;adjustmentTemplate.remove();
window.addEventListener('blur',()=>{clearLocationHint();paintPreview(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearLocationHint();paint();}});
window.addEventListener('pointercancel',()=>{clearLocationHint();paintPreview(true);});
const stopResolution=window.GAMMA_RENDER_RESOLUTION?.subscribe(paint);window.addEventListener('pagehide',event=>{if(!event.persisted)stopResolution?.();});
let resize=0;new ResizeObserver(()=>{if(active()&&!resize)resize=requestAnimationFrame(()=>{resize=0;paint();});}).observe($('simple-front'));
// J1 G-25: presentation only. Read the exact disabling conditions; never change them.
function simpleDisabledReason(node) {
 if(busy)return '処理が終わるまでお待ちください。';
 if(context?.readOnly)return '読み取り専用のため変更できません。';
 if(node.id==='simple-configure')return state.dirty?'詳細の未適用編集を先に適用してください。':'この舞台寸法では選んだ配置を使えません。';
 if(node.id.startsWith('simple-pattern-'))return 'この種類を使える空き位置がありません';
 if(node.id.startsWith('simple-part-'))return 'この位置は使用中です。レイヤーの一覧から選んで編集してください。';
 if(node.id==='simple-adopt')return '適用する変更がありません。';
 if(node.dataset.fixtureBlocked==='true')return node.dataset.disabledReason||'';
 if(node.closest('.simple-controls'))return functionId==='custom'?'詳細で調整済みのため、詳細画面で編集してください。':'先に照明の種類と使う位置を選んでください。';
 return '';
}
window.GAMMA_DISABLED_UI?.registerReason(panel,simpleDisabledReason);
window.GAMMA_DISABLED_UI?.registerReason($('simple-adopt'),simpleDisabledReason);
window.GAMMA_SIMPLE_LIGHT_UI=Object.freeze({status:()=>({busy,error,preview:refreshPending(),undoDepth:undoDrafts.length,redoDepth:redoDrafts.length,context:context&&{...context}}),hasPending:()=>refreshPending(),
 newCueTiming:(scene,seq)=>M.newCueTiming(scene,seq),
 history:()=>(active()||detailPreview.active()||(!wanted&&redoDrafts.length))&&(undoDrafts.length||redoDrafts.length)?{canUndo:!!undoDrafts.length,canRedo:!!redoDrafts.length}:null,
 undo:()=>!busy&&!context?.readOnly&&(active()||detailPreview.active())&&stepDraftHistory(undoDraft),redo:()=>!busy&&!context?.readOnly&&(active()||detailPreview.active()||redoDrafts.length)&&stepDraftHistory(redoDraft),
 decorateDesign,blockNavigation,
 detailPreview:()=>detailPreview.active(),
 saveForLeave,leaveCreatesCue:()=>refreshPending()&&assistCueId===undefined&&!q()&&(edited||timeEdited),
 discardDraft(next){context=next;targetId=hooks.lxEditingQ(sc())?.id||'';reset();render();},
 draftScene:()=>draftOrigin?.sceneId,
 resetDetail(){resetDetail();refreshDetail();},
 leaveDetail(){if(detailPreview.active()){detailPreview.close();wanted=true;}},
 commitDetail:()=>track(()=>saveCandidate(true)),
 configurePreset(id,options={}){if(busy||context?.readOnly||state.dirty||edited||timeEdited){error='未適用の編集を先に適用してください';render();return;}if(!P.presets.some(p=>p.id===id))return;return $('simple-configure').onclick(id,options);},
 accepted(next){context=next;targetId=pendingId||targetId;reset();render();},active,available:()=>!!context&&P.canUseSimple(state.rig,state.dims,context.venueType,context.wings),render:()=>render(),sync:()=>render(),refreshPlayback:(force=false)=>{if(force||!edited||state.play.on)paint();},defaultMode:()=>mode(true),detailForAssist:()=>mode(false),waitForApply:request=>{const ownConversion=request?.purpose==='venueVersion'&&operation?.kind==='conversion'&&['documentSessionId','pageGeneration','deliveryGeneration'].every(key=>request[key]===context?.[key])&&owned(operation);return ownConversion?Promise.resolve():task||Promise.resolve();},
 onContext(next){const different=!same(context,next);if(!different&&context?.basis!==next.basis&&(edited||timeEdited||mirrorPending())&&!busy){error='ショーが更新されています。下書きを確認してから適用してください';render();return;}context=next;if(different){detailPreview.close();draftOrigin=null;mirrorBaseline='';clearLocationHint();functionId='';editingPartId='';busy=false;operation=null;task=null;wanted=true;targetId=null;draft=null;sceneId='';edited=false;timeEdited=false;}if(!busy&&!edited&&!timeEdited&&!mirrorPending()){targetId=hooks.lxEditingQ(sc())?.id||'';reset();}render();},clearDocumentContext(){detailPreview.close();draftOrigin=null;levelGesture=null;clearLocationHint();$('simple-location-hint').hidden=true;context=null;operation=null;busy=false;task=null;draft=null;},captureRuntime:()=>clone({draftOrigin,mirrorBaseline,context,wanted,draft,partId,functionId,editingPartId,targetId,edited,timeEdited,fullTiming,assistCueId,fade,sceneId,error,pendingId,pendingSelected,undoDrafts,redoDrafts,provisional}),restoreRuntime(x){if(!x)return;({draftOrigin=null,mirrorBaseline='',context,wanted,draft,partId,functionId='',editingPartId='',targetId,edited,timeEdited,fullTiming=false,assistCueId,fade,sceneId,error,pendingId,pendingSelected=false,undoDrafts=[],redoDrafts=[],provisional=null}=clone(x));clearLocationHint();busy=false;operation=null;if(!wanted&&refreshPending()&&!resetDetail())wanted=true;render();},
 selectionForAssist:()=>({active:active(),cueId:q()?.id||null}),
 previewLayerForAssist(id,cue,cueId){
  if(busy||context?.readOnly||edited||timeEdited||state.dirty)throw Error('unapplied');
  if((q()?.id||null)!==(cueId||null))throw Error('stale');
  finishLevelGesture();undoDrafts.push(draftSnapshot());redoDrafts=[];
  assistCueId=cueId||null;
  draft=clone(cue);partId=id.startsWith('side:')?F.SS:id;editingPartId=partId;functionId=storedMeta(partId).patternId;provisional=null;pendingOpenPartId=partId;
  edited=true;wanted=true;error='';render();GAMMA_LIGHT_EDITOR.saveDraft();
 },
 previewForAssist(id,options,cueId){
  if(cueId&&!sc().lxq.some(q=>q.id===cueId))throw Error('stale');
  const legacy=M.makeCue(state.rig,state.dims,sc().pieces,id,options);
  // A complete legacy proposal owns its lights and timing. A prior position /
  // function selection must not compose an extra part when it is adopted.
  finishLevelGesture();clearLocationHint();partId='';editingPartId='';functionId='';provisional=null;
  targetId=cueId||'';
  assistCueId=cueId||undefined;
  fullTiming=true;draft=legacy.cue;fade=legacy.cue.simplePreset.options.fadeSec;edited=true;timeEdited=true;wanted=true;render();
 }
});
// N4: retain every original control node and its handlers; only the device layout changes.
const L=window.GAMMA_LIGHT_LAYOUT_MODEL;
const layoutCopyKeys={"2列": "パネルを2列に", "1列": "パネルを1列に", "初期配置に戻す": "照明の初期配置に戻す", "高さ（px・0は自動）": "パネルの高さ（px・0は自動）", "上へ": "パネルを上へ", "下へ": "パネルを下へ"};
const LT=raw=>{const packs=parent.SHOSAI_I18N_PACKS||{},key=layoutCopyKeys[raw];return key?(packs[parent.document.documentElement.lang]?.text?.[key]||packs.ja?.text?.[key]||key):T(raw);};
let layoutPrefs;
function legacyLayout(){
 if(!layoutPrefs){
  let raw=null;try{raw=JSON.parse(localStorage.getItem(L.KEY)||'null');}catch(_){}
  // Only explicit legacy order/collapse/height are inputs. The retired style is never read.
  layoutPrefs=L.normalize(Object.fromEntries(Object.keys(L.KEYS).map(mode=>[mode,{order:raw?.[mode]?.order,closed:raw?.[mode]?.closed,heights:raw?.[mode]?.heights}])));
  for(const mode of Object.keys(L.KEYS))if(!Array.isArray(raw?.[mode]?.order))layoutPrefs[mode].order=mode==='simple'?['functions','positions','layers']:L.KEYS.detail.slice();
 }
 return layoutPrefs;
}
const description=el('div');description.id='simple-type-description';description.className='simple-type-description';description.hidden=true;description.dataset.noI18n='';description.innerHTML='<strong id="simple-type-description-title"></strong><p id="simple-type-description-text"></p>';operations.insertBefore(description,$('simple-layers-heading'));// Re-measure only when the slot's width changes, after layout, so setting
// its reserved height never re-enters the observer (WebKit reports a loop).
let descriptionWidth=0,descriptionFrame=0;new ResizeObserver(entries=>{const w=Math.round(entries[0]?.contentRect?.width||0);if(w===descriptionWidth||descriptionFrame)return;descriptionWidth=w;descriptionFrame=requestAnimationFrame(()=>{descriptionFrame=0;renderDescription();});}).observe(description);
const groups=el('div');groups.className='light-layout-sections';operations.insertBefore(groups,$('simple-layers-heading'));
// Status is a separate normal-flow row, never a sibling painted over cue cards.
groups.before($('simple-status'));
const sectionNodes={};
for(const [key,ids] of [
 ['layers',['simple-layers-heading','simple-layers','simple-layers-empty']],
 ['functions',['simple-functions-heading','simple-pattern-tags','simple-patterns']],
 ['positions',['simple-positions-heading','simple-parts']]
]){
 // The outer adjustment panel is stable; each layer retains its own details and inputs.
 const box=el('section');box.className='light-layout-section';box.dataset.layoutPanel=key;
 const heading=$(ids[0]),toggle=el('button');toggle.type='button';toggle.className='light-layout-fold';
 const content=el('div');content.className='light-layout-content';content.id='light-layout-'+key;
 heading.replaceWith(toggle);toggle.append(heading);box.append(toggle,content);ids.slice(1).forEach(id=>content.append($(id)));
 groups.append(box);sectionNodes[key]=box;toggle.setAttribute('aria-controls',content.id);toggle.dataset.noI18n='';
 toggle.onclick=()=>{layoutPrefs.simple.closed[key]=!layoutPrefs.simple.closed[key];saveLayout();};
}
const detailNodes={fixtures:$('panel-fixtures'),lxq:$('panel-lxq'),selected:$('panel-insp')};
const grid=document.querySelector('.figgrid'),leftColumn=grid.querySelector('.leftcol');
// The same shared columns flank the figure in both lighting modes. Keep nodes/listeners.
const simpleLeft=el('aside');simpleLeft.className='simple-operations simple-panel-left';simpleLeft.hidden=true;workbench.prepend(simpleLeft);
const detailRight=el('aside');detailRight.className='light-panel-right';detailRight.hidden=true;grid.append(detailRight);
const labels={layers:'レイヤー',functions:'照明の種類',positions:'使う位置',adjust:'調整',fixtures:'灯体一覧',lxq:'LXキュー',selected:'選んだもの'};
const currentMode=()=>active()?'simple':'detail';
function applyLayout(){
 if(sharedPanels){sharedPanels.setMode(active()?'simple':'detail');return;}
 legacyLayout();const simple=layoutPrefs.simple,detail={...(state.mode==='move'&&!state.soloFigure?layoutPrefs.detail:L.normalize(null).detail),style:'split'};
 groups.dataset.style='single';
 for(const key of ['functions','positions','layers']){
  const node=sectionNodes[key];groups.append(node);node.classList.toggle('is-collapsed',simple.closed[key]);
  const toggle=node.querySelector('.light-layout-fold');toggle.querySelector('h3').textContent=LT(labels[key]);toggle.setAttribute('aria-expanded',String(!simple.closed[key]));
  node.querySelector('.light-layout-content').hidden=simple.closed[key];
  node.style.setProperty('--light-panel-height',simple.heights[key]?simple.heights[key]+'px':'none');
 }
 // A single column keeps all three panels together. Split retains the established right inspector.
 document.documentElement.dataset.lightPanelStyle=detail.style;
 for(const key of detail.order){
  const node=detailNodes[key];
  if(active()&&key==='lxq')operations.append(node);else if(detail.style==='single'||key!=='selected')leftColumn.append(node);else grid.append(node);
  node.classList.toggle('light-layout-collapsed',detail.closed[key]);
  node.dataset.layoutName=labels[key];
  let toggle=node.querySelector(':scope > .light-detail-fold');
  if(!toggle){toggle=el('button');toggle.type='button';toggle.className='btn light-detail-fold';toggle.dataset.noI18n='';node.prepend(toggle);toggle.onclick=()=>{layoutPrefs.detail.closed[key]=!layoutPrefs.detail.closed[key];saveLayout();};}
  toggle.textContent=LT(labels[key]);toggle.setAttribute('aria-expanded',String(!detail.closed[key]));
  node.style.setProperty('--light-panel-height',detail.heights[key]?detail.heights[key]+'px':'none');
  node.classList.toggle('light-layout-sized',detail.heights[key]>0);
  node.style.order=String(detail.order.indexOf(key));
 }
 window.GAMMA_LIGHT_LAYOUT.refresh();
}
function saveLayout(){try{localStorage.setItem(L.KEY,JSON.stringify(layoutPrefs));}catch(_){/* Layout remains usable with unavailable storage. */}applyLayout();}
// J3 supplies the shared stage-panel engine. No lighting-specific drag/resize clone.
let sharedPanels=null;
function connectSharedPanels(){
 const api=window.GAMMA_PANEL_STACK||parent.GAMMA_PANEL_STACK;
 if(sharedPanels||!api?.mount)return;
 sharedPanels=api.mount(panelDescriptor());applyLayout();
}
function panelDescriptor(){return {document,namespace:'lighting',mode:active()?'simple':'detail',
 groups:{simple:groups,detail:leftColumn},
 order:{simple:['functions','positions','layers','lxq'],detail:['fixtures','lxq','selected']},
 panels:{...sectionNodes,...detailNodes},labels,legacy:legacyLayout,toolbar:bar,
 // Saved split placements take precedence; the single-column order is independent.
 defaults:{
  simple:{mode:'split',right:['layers','lxq']},
  detail:{mode:'split',right:['fixtures','selected']}
 },
 columns:{minimum:1520,width:()=>parent.innerWidth,legacySides:{simple:'right',detail:'left'},enabled:()=>!state.soloFigure,
 hosts:{simple:{left:simpleLeft,right:groups},detail:{left:leftColumn,right:detailRight}},
 onLayout:({group,mode,side,active:enabled})=>{
   const split=enabled&&mode==='split';
   let changed=layoutAttr(workbench,'data-panel-layout',split?'split':'single');
   changed=layoutAttr(workbench,'data-panel-side',side)||changed;
   changed=layoutHidden(simpleLeft,group!=='simple'||!split)||changed;
   changed=layoutHidden(detailRight,group!=='detail'||!split)||changed;
   const style=group==='detail'&&!state.soloFigure?mode:state.mode==='move'&&!state.soloFigure?'single':'split';
   changed=layoutAttr(document.documentElement,'data-light-panel-style',style)||changed;
   if(group==='detail'&&!state.soloFigure)changed=layoutAttr(document.documentElement,'data-light-panel-side',side)||changed;
   applyWidth();if(changed)window.GAMMA_LIGHT_LAYOUT.refresh();
 }},
 titles:Object.fromEntries(Object.entries(sectionNodes).map(([id,node])=>[id,node.querySelector('h3')])),
 headings:Object.fromEntries(Object.entries(sectionNodes).map(([id,node])=>[id,node.querySelector('.light-layout-fold')])),
 bodies:Object.fromEntries(Object.entries(sectionNodes).map(([id,node])=>[id,node.querySelector('.light-layout-content')])),
 text:key=>{const value=parent.SHOSAI_STAGE_I18N_MODEL?.text(parent.document.documentElement.lang,key);return value&&value!==key?value:T(key);},
 unavailable:id=>id==='lxq'&&state.mode!=='move'||id==='positions'&&(!functionId||functionId==='custom')||id==='layers'&&layerEditors.size===0,
 destination:(id,group)=>id==='selected'&&(state.mode!=='move'||state.soloFigure)?grid:group==='simple'?groups:leftColumn,
 enabled:()=>state.mode==='move',motion:()=>parent.document.getElementById('stage-anim-scenes')?.checked!==false,
 scrollHost:host=>groups.contains(host)?operations:leftColumn.contains(host)?leftColumn:host,
 onStorageError:()=>{clearTimeout(keyNoticeTimer);keyNotice.textContent=parent.SHOSAI_STAGE_I18N_MODEL.text(parent.document.documentElement.lang,'パネルの設定を保存できませんでした。');keyNotice.hidden=false;},
 onChange:()=>{positionSimpleWarning();applyWidth();window.GAMMA_LIGHT_LAYOUT.refresh();}};}
window.addEventListener('gamma-panel-stack-ready',connectSharedPanels);
window.GAMMA_LIGHT_PANEL_BRIDGE=Object.freeze({connect:connectSharedPanels,status:()=>({connected:!!sharedPanels}),descriptor:panelDescriptor});
new MutationObserver(()=>{applyLayout();connectSharedPanels();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-gamma-light-mode','class']});
new MutationObserver(applyLayout).observe(parent.document.documentElement,{attributes:true,attributeFilter:['lang']});
new MutationObserver(applyLayout).observe(grid,{attributes:true,attributeFilter:['data-solo']});
connectSharedPanels();applyLayout();

})();
