(function initRunOfShowPane(){
  'use strict';
  if(!window.SHOSAI_STAGE_RUN_OF_SHOW_HOST){window.addEventListener('stage-gamma-runtime-ready',initRunOfShowPane,{once:true});return;}
  const frame=document.getElementById('gamma-run-of-show-frame');
  let loaded=false;
  // R-4: the workspace asks the SW for exactly this version before the frame loads.
  const FRAME_SRC='run-of-show/index.html?v=20261214-v0426';
  const lite=window.GAMMA_EDITION==='lite';
  let summary=null,returnRow=null,openingFromPaper=false;
  const text=key=>{const model=window.SHOSAI_STAGE_I18N_MODEL,lang=document.documentElement.lang||'ja',specific=model?.text(lang,'Lite: '+key);return specific&&specific!=='Lite: '+key?specific:model?.text(lang,key)||key;};
  function paintBands(){
    if(!lite)return;
    const tab=document.getElementById('gamma-run-of-show');tab.textContent=text('進行表');tab.title=text('進行表');tab.dataset.gammaTitle=text('進行表');
    const mode=document.body.dataset.gammaWorkspace,clock=document.getElementById('stage-ros-clock');
    clock.hidden=mode!=='run-of-show';
    const words=clock.querySelectorAll('span');
    for(const [at,key] of [[0,'開演'],[2,'終演予定'],[4,'全体']])words[at].textContent=text(key);
    for(const [id,key] of [['start','start'],['end','end'],['total','total']])document.getElementById('stage-ros-'+id).textContent=summary?.[key]??text('未定');
    const band=document.getElementById('stage-ros-return');band.hidden=mode!=='normal'||!returnRow;
    document.getElementById('stage-ros-return-label').textContent=text('進行表へ戻る');
    document.getElementById('stage-ros-return-row').textContent=returnRow?`${returnRow.no} ${returnRow.title}`:'';
  }
  const editor=()=>frame?.contentWindow?.GAMMA_RUN_OF_SHOW_EDITOR;
  const workspace=frame?.parentElement,loadingText=workspace?.querySelector('.gamma-ros-loading');
  let loadingObserver=null,pendingCueSheet=null,pendingPrint=null;
  function openPendingCueSheet(){
    const cueEditor=editor();
    if(!pendingCueSheet||!cueEditor?.showCueSheet)return;
    const request=pendingCueSheet;
    pendingCueSheet=null;
    // Access can change while the run-of-show iframe loads.
    if(request.auto&&window.SHOSAI_STAGE_CUE_SHEET_HOST?.readOnly?.()===false)return;
    cueEditor.showCueSheet(request.kind,request.key);
  }
  function syncLoading(){
    const doc=frame.contentDocument,paperState=doc?.getElementById('pagination-status')?.dataset.state;
    // Continuous entry never paginates, so it reports state "free" instead of the pages-ready class.
    const ready=Boolean(editor()&&(doc?.body?.classList.contains('pages-ready')||paperState==='free'||paperState==='error'));
    if(ready){workspace.dataset.loading='false';loadingObserver?.disconnect();loadingObserver=null;openPendingCueSheet();
      if(pendingPrint){const job=pendingPrint;pendingPrint=null;Promise.resolve().then(()=>editor().printRunOfShow(job.win)).then(job.resolve,job.reject);}
    }
    if(loadingText)loadingText.textContent=text('進行表を用意しています…');
  }
  frame?.addEventListener('load',()=>{
    if(!loaded)return;
    // The SW answered with a version notice instead of the editor (an update raced the check).
    if(!editor()&&frame.contentDocument?.querySelector('meta[name="gamma-feature-version"]')){
      loaded=false;loadingObserver?.disconnect();loadingObserver=null;workspace.dataset.loading='false';
      pendingCueSheet=null;
      if(pendingPrint){const job=pendingPrint;pendingPrint=null;job.reject(Error(window.SHOSAI_STAGE_OFFLINE?.versionCopy||''));}
      window.SHOSAI_STAGE_OFFLINE?.showUnavailable(window.SHOSAI_STAGE_OFFLINE.versionCopy,{retry:()=>{if(document.body.dataset.gammaWorkspace==='run-of-show')void window.GAMMA_WORKSPACE?.select?.('run-of-show');}});
      return;
    }
    loadingObserver?.disconnect();syncLoading();
    if(workspace.dataset.loading==='true'&&frame.contentDocument?.body){
      loadingObserver=new MutationObserver(syncLoading);loadingObserver.observe(frame.contentDocument.body,{attributes:true,attributeFilter:['class']});
      const status=frame.contentDocument.getElementById('pagination-status');if(status)loadingObserver.observe(status,{attributes:true,attributeFilter:['data-state']});
    }
  });
  window.GAMMA_RUN_OF_SHOW_PANE={
    frameSource(){return loaded?null:FRAME_SRC;},
    open(){if(!loaded){workspace.dataset.loading='true';syncLoading();frame.src=FRAME_SRC;loaded=true;}else if(!editor()?.hasDraft())editor()?.refreshIfChanged?.();},
    printRunOfShow(win){
      if(pendingPrint)return Promise.reject(Error(text('印刷用ページを準備しています…')));
      return new Promise((resolve,reject)=>{pendingCueSheet=null;pendingPrint={win,resolve,reject};this.open();syncLoading();});
    },
    finish(){return !editor()||editor().finish();},
    showCueSheet(kind,key,{auto=false}={}){pendingCueSheet={kind,key,auto};openPendingCueSheet();},
    showRunOfShow(){pendingCueSheet=null;return editor()?.showRunOfShow?.();},
    summary(value){if(lite){summary=value;paintBands();}},
    openScene(row){
      if(lite){returnRow=row;openingFromPaper=true;}
      try{window.SHOSAI_STAGE_RUN_OF_SHOW_HOST.openScene(row.sceneId);}
      finally{openingFromPaper=false;paintBands();}
    }
  };
  if(lite){
    document.getElementById('stage-ros-return-button').addEventListener('click',()=>document.getElementById('gamma-run-of-show').click());
    document.getElementById('stage-workspace-tabs').addEventListener('click',()=>{if(!openingFromPaper){returnRow=null;paintBands();}},true);
    window.addEventListener('gamma-workspace-change',paintBands);
    new MutationObserver(paintBands).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }
  window.addEventListener('stage-run-of-show-change',()=>queueMicrotask(()=>{
    if(document.body.dataset.gammaWorkspace==='run-of-show')editor()?.refreshIfChanged();
  }));
  window.addEventListener('beforeunload',event=>{if(editor()?.hasDraft()){event.preventDefault();event.returnValue='';}});
})();
