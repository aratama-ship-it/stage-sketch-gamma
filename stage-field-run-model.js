/* Independent rehearsal records. No stage editor or storage capabilities. */
(function(root){'use strict';
 const LIMIT={package:256*1024**2,source:60*1024**2,data:20*1024**2,image:16*1024**2,frames:500,segments:10000,text:100000,scenes:60,attempts:1000,takeNote:120};
 const PACKAGE_README='Stage Sketch Gamma rehearsal record / .stagerun.zip\nOpen with Rehearsal records. Audio files are not included. The original show is not overwritten.\n';
 const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,160}$/.test(s);
 const date=s=>typeof s==='string'&&Number.isFinite(Date.parse(s));
 const obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const bytes=s=>new TextEncoder().encode(s).length;
 const clone=o=>structuredClone(o);
 const latestAttempt=r=>r.attempts?.length||1;
 const validAttempt=(r,n)=>Number.isSafeInteger(n)&&n>=1&&n<=latestAttempt(r);
 const oneLine=s=>s.replace(/[\r\n\u2028\u2029]+/g,' ');
 const validTakeText=s=>typeof s==='string'&&s.length<=LIMIT.takeNote&&oneLine(s)===s;
 const fail=(code)=>{throw Object.assign(new Error(code),{code});};
 function safe(value,depth=0){if(depth>80)fail('invalid-record');if(Array.isArray(value))value.forEach(v=>safe(v,depth+1));else if(obj(value))for(const [k,v]of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(k))fail('invalid-record');safe(v,depth+1);}else if(typeof value==='number'&&!Number.isFinite(value))fail('invalid-record');}
 function source(raw){if(typeof raw!=='string'||bytes(raw)>LIMIT.source)fail('source-too-large');let d;try{d=JSON.parse(raw);}catch{fail('invalid-source');}safe(d);if(d.kind!=='shosai-stage-sketch'||![3,4].includes(d.version)||!obj(d.project)||!id(d.project.id)||!Array.isArray(d.project.scenes))fail('invalid-source');const rows=d.project.scenes.filter(s=>s.kind==='scene');if(!rows.length||rows.length>60||rows.some(s=>!id(s.id))||new Set(rows.map(s=>s.id)).size!==rows.length)fail('invalid-source');return d;}
 async function hash(value){const data=typeof value==='string'?new TextEncoder().encode(value):value;return [...new Uint8Array(await root.crypto.subtle.digest('SHA-256',data))].map(x=>x.toString(16).padStart(2,'0')).join('');}
 function create(raw,sourceHash,name,appVersion,now=new Date().toISOString()){const doc=source(raw),p=doc.project;return {kind:'stage-sketch-rehearsal-run-data',version:1,runId:'run-'+root.crypto.randomUUID(),name:name.slice(0,200)||p.title||'Run',source:{projectId:p.id,projectTitle:p.title||'',documentPath:'source/show.json',sourceHash,appVersion},startedAt:now,updatedAt:now,closedAt:null,status:'active',revision:1,elapsedSeconds:0,showSeconds:0,progressSceneId:p.scenes.find(s=>s.kind==='scene').id,entries:[],frames:[]};}
 function validate(r,raw){safe(r);if(!obj(r)||r.kind!=='stage-sketch-rehearsal-run-data'||r.version!==1||!id(r.runId)||typeof r.name!=='string'||!r.name.length||r.name.length>200||!Number.isSafeInteger(r.revision)||r.revision<1||!['active','paused','closed'].includes(r.status)||!date(r.startedAt)||!date(r.updatedAt)||Date.parse(r.updatedAt)<Date.parse(r.startedAt)||!obj(r.source)||!id(r.source.projectId)||!/^([a-f0-9]{64})$/.test(r.source.sourceHash)||r.source.documentPath!=='source/show.json'||typeof r.source.projectTitle!=='string'||typeof r.source.appVersion!=='string'||!r.source.appVersion||!id(r.progressSceneId)||![r.elapsedSeconds,r.showSeconds].every(x=>Number.isFinite(x)&&x>=0)||!Array.isArray(r.entries)||r.entries.length>60||!Array.isArray(r.frames)||r.frames.length>LIMIT.frames)fail('invalid-record');
  if(r.status==='closed'?(!date(r.closedAt)||Date.parse(r.closedAt)<Date.parse(r.startedAt)||Date.parse(r.closedAt)>Date.parse(r.updatedAt)):r.closedAt!==null)fail('invalid-record');
  const seen=new Set(),frames=new Set(),strokes=new Set();
  if(r.attempts!==undefined){if(!Array.isArray(r.attempts)||!r.attempts.length||r.attempts.length>LIMIT.attempts)fail('invalid-record');r.attempts.forEach((a,i)=>{if(!obj(a)||a.number!==i+1||!id(a.startSceneId)||typeof a.startLabel!=='string'||a.startLabel.length>200||!date(a.startedAt))fail('invalid-record');});}
  if(r.takeNotes!==undefined){
   if(!Array.isArray(r.takeNotes)||r.takeNotes.length>LIMIT.scenes*latestAttempt(r))fail('invalid-record');
   const pairs=new Set();
   for(const note of r.takeNotes){
    if(!obj(note)||!id(note.sceneId)||!validAttempt(r,note.attemptNumber)||!validTakeText(note.text)||!note.text.trim()||!date(note.updatedAt))fail('invalid-record');
    const pair=note.sceneId+':'+note.attemptNumber;
    if(pairs.has(pair))fail('invalid-record');
    pairs.add(pair);
   }
  }
  if(r.viewSceneId!==undefined&&!id(r.viewSceneId))fail('invalid-record');
  if(r.viewFrameId!==undefined&&typeof r.viewFrameId!=='string')fail('invalid-record');
  if(r.phase!==undefined&&!['run','review'].includes(r.phase))fail('invalid-record');
  if(r.durations!==undefined){
   const d=r.durations;
   if(!obj(d)||d.basis!=='timeline-hold-transition'||!Array.isArray(d.visits)||!d.visits.length||d.visits.length>10000)fail('invalid-record');
   for(const v of d.visits)if(!obj(v)||!id(v.sceneId)||!Number.isSafeInteger(v.attemptNumber)||v.attemptNumber<1||v.attemptNumber>(r.attempts?.length||1)||![v.plannedSeconds,v.actualSeconds].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0)||typeof v.finished!=='boolean')fail('invalid-record');
  }
  if(r.addenda!==undefined){if(!Array.isArray(r.addenda)||r.addenda.length>1000)fail('invalid-record');const ids=new Set();for(const a of r.addenda){validateAddendum(a);if(ids.has(a.id))fail('invalid-record');ids.add(a.id);}}

  for(const e of r.entries){if(!obj(e)||!id(e.sceneId)||seen.has(e.sceneId)||typeof e.text!=='string'||e.text.length>LIMIT.text||typeof e.sceneNumberAtStart!=='string'||typeof e.sceneTitleAtStart!=='string'||!date(e.updatedAt))fail('invalid-record');seen.add(e.sceneId);}
  for(const f of r.frames){if(!obj(f)||!id(f.frameId)||frames.has(f.frameId)||!id(f.sceneId)||!Number.isFinite(f.showSeconds)||f.showSeconds<0||!date(f.capturedAt)||!obj(f.images)||!obj(f.render)||typeof f.render.appVersion!=='string'||typeof f.render.seatId!=='string'||!['work','show'].includes(f.render.lightMode)||!Array.isArray(f.strokes)||f.strokes.length>LIMIT.segments)fail('invalid-record');if(f.attemptNumber!==undefined&&(!Number.isSafeInteger(f.attemptNumber)||f.attemptNumber<1||f.attemptNumber>(r.attempts?.length||1)))fail('invalid-record');frames.add(f.frameId);for(const v of ['front','plan']){const im=f.images[v];if(!obj(im)||im.path!==`frames/${f.frameId}/${v}.png`||![im.width,im.height].every(n=>Number.isSafeInteger(n)&&n>0&&n<=4096))fail('invalid-record');}
   const gestures=new Map();for(const s of f.strokes){if(!obj(s)||!id(s.id)||strokes.has(s.id)||!id(s.gestureId)||!['front','plan'].includes(s.view)||!Number.isSafeInteger(s.segment)||s.segment<0||!Number.isFinite(s.widthRatio)||s.widthRatio<=0||s.widthRatio>.05||!['ink','accent'].includes(s.colorToken)||!Array.isArray(s.points)||!s.points.length||s.points.length>512||s.points.some(p=>!Array.isArray(p)||p.length!==2||p.some(n=>!Number.isFinite(n)||n<0||n>1)))fail('invalid-record');const g=gestures.get(s.gestureId)||{next:0,view:s.view,width:s.widthRatio};if(s.segment!==g.next||s.view!==g.view||s.widthRatio!==g.width)fail('invalid-record');g.next++;gestures.set(s.gestureId,g);strokes.add(s.id);}
  }
  if(bytes(JSON.stringify(r))>LIMIT.data)fail('record-too-large');
  if(raw!==undefined){const d=source(raw),scenes=new Set(d.project.scenes.filter(s=>s.kind==='scene').map(s=>s.id));if((r.viewSceneId&&!scenes.has(r.viewSceneId))||(r.viewFrameId&&!r.frames.some(f=>f.frameId===r.viewFrameId&&f.sceneId===r.viewSceneId))||r.attempts?.some(a=>!scenes.has(a.startSceneId))||r.addenda?.some(a=>!scenes.has(a.sceneId)))fail('invalid-reference');if(d.project.id!==r.source.projectId||!scenes.has(r.progressSceneId)||[r.entries,r.frames,r.takeNotes,r.durations?.visits].some(rows=>rows?.some(e=>!scenes.has(e.sceneId))))fail('invalid-reference');}
  return true;
 }
 // Exact STORE ZIP budget: payload + manifest + UTF-8 names and both ZIP headers.
 function packageSize(run,raw,images){const entries=[{path:'run.json',bytes:bytes(JSON.stringify(run))},{path:'source/show.json',bytes:bytes(raw)},{path:'README.txt',bytes:bytes(PACKAGE_README)}];for(const f of run.frames)for(const view of ['front','plan']){const path=f.images[view].path,blob=images.get(path),size=typeof blob==='number'?blob:blob?.size;if(!Number.isSafeInteger(size)||size<0||size>LIMIT.image)fail('missing-image');entries.push({path,bytes:size});}const manifest={kind:'stage-sketch-rehearsal-run',version:1,runId:run.runId,files:entries.map(e=>({...e,sha256:'0'.repeat(64)}))};entries.unshift({path:'manifest.json',bytes:bytes(JSON.stringify(manifest))});return 22+entries.reduce((n,e)=>n+e.bytes+76+2*bytes(e.path),0);}
 function assertPackageSize(run,raw,images,previous=null){const size=packageSize(run,raw,images);if(size<=LIMIT.package)return size;
 // Records stored before this limit (or already over it) stay writable while they do not grow; new records and growth are refused (review R1).
 if(previous===null||!(size<=previous))fail('package-too-large');return size;}
 function touch(r){if(r.status==='closed')fail('closed-run');r.revision++;r.updatedAt=new Date().toISOString();}
 function text(r,scene,number,value){if(value.length>LIMIT.text)fail('record-too-large');touch(r);let e=r.entries.find(e=>e.sceneId===scene.id);if(!e){e={sceneId:scene.id,sceneNumberAtStart:String(number),sceneTitleAtStart:scene.title||'',text:'',updatedAt:r.updatedAt};r.entries.push(e);}e.text=value;e.updatedAt=r.updatedAt;}
 function takeNoteText(r,sceneId,attemptNumber){
  return r.takeNotes?.find(n=>n.sceneId===sceneId&&n.attemptNumber===attemptNumber)?.text||'';
 }
 function setTakeNote(r,sceneId,attemptNumber,value){
  if(r.status==='closed')fail('closed-run');
  if(!id(sceneId)||!validAttempt(r,attemptNumber))fail('invalid-reference');
  if(typeof value!=='string')fail('invalid-record');
  const line=oneLine(value);
  if(!validTakeText(line))fail('record-too-large');
  const text=line.trim()?line:'';
  if(takeNoteText(r,sceneId,attemptNumber)===text)return false;
  touch(r);
  const notes=(r.takeNotes||[]).filter(n=>n.sceneId!==sceneId||n.attemptNumber!==attemptNumber);
  if(text)notes.push({sceneId,attemptNumber,text,updatedAt:r.updatedAt});
  if(notes.length)r.takeNotes=notes;
  else delete r.takeNotes;
  return true;
 }
 function close(r){if(r.status==='closed')return;touch(r);r.status='closed';r.closedAt=r.updatedAt;}
 function validateAddendum(a){if(!obj(a)||!id(a.id)||!id(a.sceneId)||typeof a.text!=='string'||!a.text.trim()||a.text.length>LIMIT.text||!date(a.createdAt))fail('invalid-record');safe(a);}
 function attempt(r,scene,label){if((r.attempts?.length||0)>=LIMIT.attempts)fail('record-too-large');touch(r);r.attempts||=[];r.attempts.push({number:r.attempts.length+1,startSceneId:scene.id,startLabel:String(label).slice(0,200),startedAt:r.updatedAt});return r.attempts.at(-1);}
 // Persist elapsed values only. A fresh controller never counts the time spent away.
 // The injected monotonic clock also makes the real controller testable without sleeps.
 function durationClock(r,domain,now=()=>performance.now()){
  let cursor=null;
  const active=()=>r.status==='active'&&r.phase!=='review';
  const attemptNumber=()=>r.attempts?.length||1;
  const visit=scene=>({sceneId:scene.sceneId,attemptNumber:attemptNumber(),plannedSeconds:scene.end-scene.start,actualSeconds:0,finished:false});
  function advance(at,visits){
   let {index,seconds}=cursor;
   const elapsed=(at-cursor.at)/1000;
   if(seconds===null){
    visits.at(-1).actualSeconds+=elapsed;
    return {...cursor,at};
   }
   const end=Math.min(domain.duration,seconds+elapsed);
   // A scene owns its hold and the whole transition to the next scene.
   for(;index<domain.scenes.length;index++){
    const scene=domain.scenes[index],current=visits.at(-1);
    const boundary=Math.min(scene.end,end);
    current.actualSeconds+=boundary-seconds;
    if(end<scene.end)return {index,seconds:end,at};
    current.finished=true;
    const next=domain.scenes[index+1];
    if(next)visits.push(visit(next));
    seconds=boundary;
   }
   return null;
  }
  function checkpoint(at=now()){
   if(!active()){cursor=null;return;}
   if(!cursor||at<=cursor.at)return;
   const visits=r.durations.visits,tail=[{...visits.at(-1)}];
   const next=advance(at,tail);
   if(visits.length-1+tail.length>10000)fail('record-too-large');
   touch(r);
   visits.splice(-1,1,...tail);
   cursor=next;
  }
  function pause(){checkpoint();cursor=null;}
  function start(index,seconds){
   if(r.status==='closed')fail('closed-run');
   const at=now();
   checkpoint(at);
   if(!active()||index<0){cursor=null;return;}
   const scene=domain.scenes[index],previous=r.durations?.visits.at(-1);
   if(!previous||previous.sceneId!==scene.sceneId||previous.attemptNumber!==attemptNumber()||previous.finished){
    if((r.durations?.visits.length||0)>=10000)fail('record-too-large');
    touch(r);
    if(previous)previous.finished=true;
    r.durations||={basis:'timeline-hold-transition',visits:[]};
    r.durations.visits.push(visit(scene));
   }
   cursor={index,seconds,at};
  }
  function play(seconds){start(domain.scenes.findIndex(scene=>seconds>=scene.start&&seconds<scene.end),seconds);}
  function hold(sceneId){start(domain.scenes.findIndex(scene=>scene.sceneId===sceneId),null);}
  function rows(){
   const visits=clone(r.durations?.visits||[]),at=now();
   if(active()&&cursor&&at>cursor.at)advance(at,visits);
   return visits;
  }
  return {play,hold,pause,checkpoint,rows,running:()=>cursor!==null};
 }
 const api={PACKAGE_README,packageSize,assertPackageSize,durationClock,attempt,latestAttempt,validateAddendum,LIMIT,clone,source,hash,create,validate,text,takeNoteText,setTakeNote,touch,close,fail};root.GAMMA_FIELD_RUN_MODEL=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
