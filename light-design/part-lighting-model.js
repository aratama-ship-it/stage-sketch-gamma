/* Position-owned composition. Resolved cue.lights remain the rendering authority. */
(function(root){
'use strict';
const M=root.GAMMA_SIMPLE_LIGHT_MODEL,E=root.RIG_ENGINE,clone=M.clone;
const DEFAULT_PRESET_ID='standard26',STANDARD_RIG_REVISION=1;
// Spot positions provisionally accepted by the owner on 2026-11-07.
const NEW_SPOT_POSITIONS=Object.freeze({back:Object.freeze([.35,.65]),floor:Object.freeze([.25,.75]),floorFront:.88,floorBack:.18});
// Provisional high-wing positions and fixed aims; one place for the owner's adjustments.
// Owner decision 2026-11-07 13:31: two per side, evenly at 1/4 and 3/4 of the stage depth from the back,
// as high as possible (on the truss line, 0.8 x stage height), aimed diagonally down at centre stage.
const SIDE_HIGH_POSITIONS=Object.freeze({depths:Object.freeze([.25,.75]),heightRatio:.8,aimU:.5,aimV:.5,aimHeightM:1});
const presets=Object.freeze([{id:DEFAULT_PRESET_ID,name:'標準セット',count:48},{id:'common24',name:'共通24灯',count:24},{id:'balanced22',name:'背景付き22器具',count:22},{id:'balanced24',name:'背景・転がし付き24器具',count:24}]);
// Public choices are distinct from legacy saved roles (off / rim / custom).
const presetChoices=Object.freeze(presets.filter(p=>p.id===DEFAULT_PRESET_ID));
// One catalog owns names, tags, eligibility, position order and creation defaults.
// requires arrays are OR; fields within one requirement are AND. `regular`
// excludes dedicated effects, mirror balls and cyc positions (their old priority).
// partOrder preserves the saved-role editor's order, independently of UI order.
const baseDefaults={level:70,color:'white',target:'place:center',sizeM:1.6,lampCount:6};
const patterns=Object.freeze([
 {id:'spot',name:'ピンスポット',tags:['person','spot','still'],requires:{regular:true,optical:'spot',kind:'moving'},partOrder:50,defaults:{lampCount:2}},
 {id:'wash',name:'床を照らす',tags:['stage','wash','still'],requires:{regular:true,optical:'wash'},partOrder:10},
 {id:'canopy',name:'天蓋染め',roundOnly:true,tags:['stage','wash','still'],requires:{role:'round-canopy'},partOrder:10,countLimit:'available',defaults:{color:'blue',lampCount:4,canopyPair:'12-6'}},
 {id:'background',name:'背景染め',tags:['stage','wash','still'],requires:[{mount:'cyc'},{regular:true,mount:'truss',optical:'wash',kind:'moving'}],partOrder:40},
 {id:'backlight',name:'逆光',tags:['outline','wash','still'],requires:{regular:true,optical:'wash',role:'back'},partOrder:90},
 {id:'side',name:'横から',tags:['outline','wash','still'],requires:{regular:true,mount:'side',optical:'wash'},partOrder:100},
 {id:'foot',name:'足もと',tags:['outline','wash','still'],requires:{regular:true,mount:'floor',optical:'wash'},partOrder:110},
 {id:'silhouette',name:'シルエット',tags:['outline','wash','still'],requires:{mount:'cyc'},partOrder:50},
 {id:'gobo',name:'模様',tags:['person','stage','spot','still'],requires:{regular:true,optical:'spot',kind:'moving'},partOrder:60,defaults:{sizeM:3}},
 {id:'mirrorball',name:'ミラーボール',tags:['effect','special','moving'],requires:{mount:'mirrorball'},partOrder:10},
 {id:'laser',name:'レーザー',tags:['effect','special','moving'],requires:{effectRole:'laser'},partOrder:10,defaults:{color:'#38e04a',laserSpanDeg:40}},
 {id:'moving',name:'サーチライト',tags:['effect','spot','moving'],requires:[{effectRole:'moving-effect'},{regular:true,optical:'spot',kind:'moving'}],partOrder:70,defaults:{periodSec:6}},
 {id:'follow',name:'フォロー',tags:['person','spot','moving'],requires:[{effectRole:'follow'},{regular:true,optical:'spot',kind:'moving'}],partOrder:80},
 {id:'flash',name:'ストロボ',tags:['effect','wash','flash'],requires:[{effectRole:'flash'},{regular:true,optical:'spot',kind:'moving'},{regular:true,optical:'wash',kind:'moving'}],partOrder:10,defaults:{flashHz:6}},
 {id:'uv',hidden:true,name:'UV',tags:['effect','special','still'],requires:{effectRole:'uv'},partOrder:10,defaults:{color:'#8f5bff'}},
 {id:'wash-back',hidden:true,name:'奥だけ染める',tags:['stage','wash','still'],requires:[{regular:true,mount:'truss',optical:'wash',role:'back'},{regular:true,mount:'truss',optical:'wash',trussId:'simple-truss-back'}],partOrder:120,fixtureOptical:'wash',aimV:.25,countLimit:'available',defaults:{color:'blue',lampCount:4}},
 {id:'wash-front',hidden:true,name:'手前だけ染める',tags:['stage','wash','still'],requires:[{regular:true,mount:'truss',optical:'wash',role:'front'},{regular:true,mount:'truss',optical:'wash',trussId:'simple-truss-front'}],partOrder:130,fixtureOptical:'wash',aimV:.85,countLimit:'available',defaults:{color:'warm',lampCount:4}},
 // Read/edit compatibility only. Never offer these as new types.
 {id:'rim',name:'輪郭・補助',tags:['outline','wash','still'],requires:{regular:true,optical:'wash'},partOrder:20,hidden:true,legacyDefaults:true},
 {id:'strobe',name:'点滅',tags:['effect','wash','flash'],requires:{regular:true,optical:'wash'},partOrder:30,hidden:true,legacyDefaults:true}
].map(row=>Object.freeze({...row,tags:Object.freeze(row.tags),
 requires:Array.isArray(row.requires)?Object.freeze(row.requires.map(Object.freeze)):Object.freeze(row.requires),
 defaults:Object.freeze(row.legacyDefaults?{patternId:row.id,level:70,color:'white',target:'place:center',sizeM:1.6}:{patternId:row.id,...baseDefaults,...row.defaults})})));

const color=x=>M.colors[x]||(/^#[0-9a-f]{6}$/i.test(x||'')?x.toLowerCase():null);
const searchlightForms=Object.freeze([
 ['motion.sweep','往復'],['motion.cross','交差移動'],['motion.circle','円'],['motion.chase','追いかけ'],
 ['motion.wander.stage','舞台を漂う'],['motion.wander.stageAudience','舞台＋客席を漂う'],
 ['motion.mirror','鏡'],['motion.fan','扇を動かす'],['aim.converge','一点へ集める']
].map(([id,name])=>Object.freeze({id,name})));
const patternDescriptions=Object.freeze({
 "spot": "人物や場所を細いスポットで照らします。人物の位置を変えた後は、当て先を選び直してください。",
 "wash": "広い光で床を照らします。範囲と灯体を選び、必要な場所を明るくします。",
 "canopy": "天蓋の固定灯で天井を染めます。4灯、または向かい合う2灯を選べます。",
 "background": "ホリゾントや背景面を光で染めます。人物に当てる明かりとは別に重ねられます。",
 "backlight": "奥から人物に光を当て、輪郭を浮かび上がらせます。",
 "side": "袖の灯体から横向きに照らし、体の立体感を出します。",
 "foot": "床の灯体から上向きに照らします。前後の転がしを別々に選べます。",
 "silhouette": "背景を明るくして人物の影を見せます。人物を照らす他のレイヤーはOFFにしてください。",
 "gobo": "スポットに模様を入れて人物や場所へ投影します。細かな模様は詳細で調整できます。",
 "mirrorball": "専用ピンの光を球の鏡片で反射して散らします。回転と鏡片は全キュー共通の設定です。",
 "laser": "細いレーザーの光を扇状に広げます。左右の灯体と広がる角度を選べます。",
 "moving": "吊りの16°スポットで型を描きます。新しい標準セットは8灯で、選んだ位置の灯体を動かします。",
 "follow": "人物を選ぶと、その人物の動きに合わせてスポットを向けます。場所へ固定することもできます。",
 "flash": "スポットとウォッシュを短く繰り返し点滅させます。毎秒の発光回数を変えられます。",
 "uv": "UV専用の灯体を点けます。舞台の見え方では紫色の光として表します。"
});
const searchlightDescriptions=Object.freeze({
 "motion.sweep": "左右へ同時に往復します。",
 "motion.cross": "隣り合う光が逆向きに動いて交差します。",
 "motion.circle": "円の軌道を、灯体ごとに向きと時間をずらして回ります。",
 "motion.chase": "同じ往復の軌道を、時間をずらして追いかけます。",
 "motion.wander.stage": "舞台の中を不規則に漂います。同じ設定なら毎回同じ動きになります。",
 "motion.wander.stageAudience": "舞台と客席の領域へ光を振り分けて漂わせます。客席の領域が必要です。",
 "motion.mirror": "左右の光を対にして、鏡のように逆向きへ往復させます。",
 "motion.fan": "中央から光を扇状に開き、閉じる動きを繰り返します。",
 "aim.converge": "光を舞台中央の床へ集めて止めます。動きはありません。",
 "legacy": "従来の動き・灯体・周期を保ちます。型を選び直したときだけ新しい動きへ切り替わります。"
});
const isSearchlight=o=>o?.patternId==='moving'&&o.searchlightForm!=null;
// Six spots in the standard rig; follow and mirror-ball pins retain their roles.
function searchlightFixtures(rig){return (rig.fixtures||[]).filter(f=>f.kind==='moving'&&f.opticalType==='spot'&&f.beamDeg===16&&['back','front','moving-effect'].includes(f.simpleRole));}
// Audience geometry comes only from the host's venue mask and is never saved in
// the design. Every caller (simple UI, AI review) joins it to the stage here.
function searchlightDims(dims,venueMask){return {...dims,audienceAreas:venueMask?.audienceAreas};}
function searchlightRegions(dims){return root.SELECTED_LIGHT_PRESETS_ENGINE.buildVenueRegions(dims,dims.audienceAreas);}
function searchlightHasAudience(dims){return root.SELECTED_LIGHT_PRESETS_ENGINE.audienceRegionIds(searchlightRegions(dims)).length>0;}
function searchlightCue(rig,dims,o){
 const X=root.SELECTED_LIGHT_PRESETS_ENGINE,fixtures=searchlightFixtures(rig),regions=searchlightRegions(dims);
 // A stable six-light order keeps cross/chase/mirror/fan coherent across the
 // existing position-owned layers. Only this position's lights are copied below.
 const result=X.applySelectedLightPreset({presetId:o.searchlightForm,cue:{lights:{}},fixtures,
  selection:fixtures.map(f=>f.id),regions,choices:{periodSec:o.periodSec,u:.5,v:o.searchlightForm==='aim.converge'?.5:.6,audienceRegionIds:X.audienceRegionIds(regions)}});
 if(result.status==='invalid'||result.status==='noop'){
  const audience=result.reason==='audience-region-required';
  // The message is unchanged; reason lets non-UI callers name the same cause.
  throw Object.assign(Error(audience?'客席の領域がないため、この型は使えません。':'サーチライトの型を確認してください。'),audience?{reason:'audience-required'}:{});
 }
 return result.nextCue;
}
// Generate the shipped layout first so retained IDs, numbers and optics stay exact.
// Legacy variants are used only for compatibility checks and explicit resizing.
function legacyStandardRig(dims,venueType,count=44){
  const rig=createRig(dims,venueType,'balanced24');
  rig.fixtures.push({id:'parts-mirrorball',no:25,name:'ミラーボール',kind:'mirrorball',
   mount:{type:'truss',trussId:'simple-truss-back',u:.5},mirrorBall:{diameterM:.3,rpm:1},simpleRole:'mirrorball'});
  rig.fixtures.push({id:'parts-mirrorball-pin',no:26,name:'ミラーボール用ピン',kind:'moving',
   fixtureType:'moving-profile',opticalType:'spot',beamDeg:7,colorMode:'mix',
   mount:{type:'truss',trussId:'simple-truss-front',u:.5},simpleRole:'mirrorball'});
  // Keep numbering based on the shipped 46 fixtures; filter only after assembly.
  const add=(id,name,kind,fixtureType,opticalType,mount,role,extra={})=>rig.fixtures.push({
   id:'parts-'+id,no:rig.fixtures.length+1,name,kind,...(fixtureType?{fixtureType}:{}),...(opticalType?{opticalType}:{}),mount,
   simpleRole:role,beamDeg:opticalType==='spot'?16:50,colorMode:'mix',...extra});
  for(const [i,u]of [.12,.37,.63,.88].entries())for(const [depth,v]of [['front',.88],['back',.18]])
   add('floor-'+depth+'-'+i,'転がし '+(depth==='front'?'手前':'奥')+' '+(i+1),'fixed','led-par','wash',
    {type:'floor',u,v},'floor',{cueColor:true,fixedSetup:{surface:'air',path:{kind:'still',a:{u,v:depth==='front'?.5:.65,hM:venueType==='proscenium'?1.2:.15*dims.H}}}});
  for(const [i,u]of [.25,.75].entries()){
   add('laser-'+i,'レーザー '+(i+1),'laser',null,null,{type:'truss',trussId:'simple-truss-back',u},'laser');
   add('moving-'+i,'ムービング '+(i+1),'moving','moving-profile','spot',{type:'truss',trussId:'simple-truss-front',u},'moving-effect');
   add('follow-'+i,'フォロー '+(i+1),'moving','moving-profile','spot',{type:'front',u,ahead:.28*dims.D,h:.78*dims.H},'follow');
   add('flash-'+i,'ストロボ '+(i+1),'fixed','led-par','wash',{type:'truss',trussId:'simple-truss-front',u},'flash',
    {cueColor:true,fixedSetup:{surface:'air',path:{kind:'still',a:{u,v:.6,hM:1}}}});
  }
  for(const [i,u]of [.15,.38,.62,.85].entries())add('uv-'+i,'UV '+(i+1),'fixed','led-par','wash',
   {type:'floor',u,v:.65},'uv',{cueColor:true,fixedSetup:{surface:'air',path:{kind:'still',a:{u,v:.45,hM:1}}}});
  rig.simpleLighting.presetId=DEFAULT_PRESET_ID;
  if(count===26)rig.fixtures=rig.fixtures.slice(0,26);
  else if(count===44)rig.fixtures=rig.fixtures.filter(f=>!['parts-floor-shimote','parts-floor-kamite'].includes(f.id));
  return rig;
}
function standardRig(dims,venueType){
 const rig=legacyStandardRig(dims,venueType);
 rig.fixtures=rig.fixtures.filter(f=>!['flash','uv'].includes(f.simpleRole));
 for(const f of rig.fixtures){
  if(f.simpleRole==='front-light'){f.kind='moving';f.fixtureType='moving-wash';delete f.cueColor;delete f.fixedSetup;}
  if(f.simpleRole==='moving-effect'){f.simpleRole='front';f.name='手前のスポット '+(Number(f.id.at(-1))+3);}
  if(f.id==='parts-cyc-top')f.no=24;
 }
 const add=(id,no,name,mount,role)=>rig.fixtures.push({id,no,name,kind:'moving',fixtureType:'moving-profile',opticalType:'spot',beamDeg:16,colorMode:'mix',mount,simpleRole:role});
 NEW_SPOT_POSITIONS.back.forEach((u,i)=>add('parts-back-spot-'+i,17+i,'奥のスポット '+(i+3),{type:'truss',trussId:'simple-truss-back',u},'back'));
 for(const [depth,v,numbers]of [['front',NEW_SPOT_POSITIONS.floorFront,[38,42]],['back',NEW_SPOT_POSITIONS.floorBack,[43,44]]])
  NEW_SPOT_POSITIONS.floor.forEach((u,i)=>add('parts-floor-spot-'+depth+'-'+i,numbers[i],'転がしスポット '+(depth==='front'?'手前':'奥')+' '+(i+1),{type:'floor',u,v},'floor-spot'));
 for(const [side,title,start,u]of [['shimote','斜め上 下手',45,SIDE_HIGH_POSITIONS.aimU],['kamite','斜め上 上手',47,SIDE_HIGH_POSITIONS.aimU]])
  SIDE_HIGH_POSITIONS.depths.forEach((v,i)=>rig.fixtures.push({id:'parts-side-high-'+side+'-'+i,no:start+i,name:title+' '+(i+1),kind:'fixed',fixtureType:'led-par',opticalType:'wash',beamDeg:50,cueColor:true,simpleRole:'side-high',mount:{type:'side',side,v,h:SIDE_HIGH_POSITIONS.heightRatio*dims.H},fixedSetup:{surface:'air',path:{kind:'still',a:{u:SIDE_HIGH_POSITIONS.aimU,v:SIDE_HIGH_POSITIONS.aimV,hM:SIDE_HIGH_POSITIONS.aimHeightM}}}}));
 rig.simpleLighting.presetId=DEFAULT_PRESET_ID;
 rig.simpleLighting.standardRigRevision=STANDARD_RIG_REVISION;
 return root.GAMMA_LIGHT_MODEL?.positionNames ? root.GAMMA_LIGHT_MODEL.positionNames.withProscenium(rig,true) : rig;
}
// 360-A: owner-approved build.py table (2026-11-10). Separate IDs and format;
// the old standard26 geometry and JSON remain untouched.
const ROUND_PRESET_ID='round44',ROUND_RIG_REVISION=2;
const roundNames=Object.freeze({sides:['12 時の辺','3 時の辺','6 時の辺','9 時の辺'],corners:['四隅（1 時半）','四隅（4 時半）','四隅（7 時半）','四隅（10 時半）'],follows:['フォロー 1 時半','フォロー 4 時半','フォロー 7 時半','フォロー 10 時半']});
function isRoundRig(rig){return rig?.simpleLighting?.presetId===ROUND_PRESET_ID;}
function createRoundRig(dims,venueType,context){
 M.validateStage(dims,venueType,context);
 const geometry=M.roundVenueInfo(dims,venueType,context),h=.8*dims.H;
 const rig={trusses:[
  {id:'round-12',v:.2,h,span:[.2,.8],label:roundNames.sides[0]},
  {id:'round-3',axis:'depth',u:.8,v:.5,h,span:[.2,.8],label:roundNames.sides[1]},
  {id:'round-6',v:.8,h,span:[.2,.8],label:roundNames.sides[2]},
  {id:'round-9',axis:'depth',u:.2,v:.5,h,span:[.2,.8],label:roundNames.sides[3]}
 ],fixtures:[],positions:[],simpleLighting:{version:2,presetId:ROUND_PRESET_ID,roundRigRevision:ROUND_RIG_REVISION,stage:clone(dims),venueType,...geometry}};
 const pos=(id,name)=>{rig.positions.push({id,name,kind:'round',area:'stage-overhead',evidence:{status:'virtual'}});return id;};
 const sidePositions=roundNames.sides.map((name,i)=>pos('round-side-'+i,name));
 const cornerPositions=roundNames.corners.map((name,i)=>pos('round-corner-'+i,name));
 const ringPosition=pos('round-ring','リングカーブ');
 const followPositions=roundNames.follows.map((name,i)=>pos('round-follow-'+i,name));
 const aim=(u=.5,v=.5,hM=1)=>({surface:'air',path:{kind:'still',a:{u,v,hM}}});
 const add=(name,kind,opticalType,mount,role,positionRef,extra={})=>{
  const no=rig.fixtures.length+1;
  const f={id:'round-light-'+no,no,name,kind,...(opticalType?{fixtureType:kind==='fixed'?'led-par':opticalType==='spot'?'moving-profile':'moving-wash',opticalType,beamDeg:opticalType==='spot'?16:50,colorMode:'mix'}:{}),mount,simpleRole:role,positionRef,...extra};
  rig.fixtures.push(f);return f;
 };
 const mount=(side,u)=>({type:'truss',trussId:rig.trusses[side].id,u});
 for(let k=0;k<4;k++)for(const [i,t]of [.32,.44,.56,.68].entries()){
  const optical=i===0||i===3?'wash':'spot';
  add(roundNames.sides[k]+' '+(i+1),'moving',optical,mount(k,k<2?t:1-t),k===0?'back':'front',sidePositions[k]);
 }
 for(const [i,[side,u]]of [[0,.8],[2,.8],[2,.2],[0,.2]].entries())
  add(roundNames.corners[i],'fixed','wash',mount(side,u),'round-top',cornerPositions[i],{cueColor:true,fixedSetup:aim()});
 for(const k of [1,3])add('レーザー '+roundNames.sides[k],'laser',null,mount(k,.5),'laser',sidePositions[k]);
 add('ミラーボール','mirrorball',null,mount(0,.5),'mirrorball',sidePositions[0]);
 add('ミラーボール用ピン','moving','spot',mount(2,.5),'mirrorball',sidePositions[2],{beamDeg:7});
 // Keep the legacy emissionDisabled marker so revision-tolerant older readers
 // leave canopy lamps dark. Revision 2 interprets them as upward fixed washes.
 for(const [i,[u,v]]of [[.5,.155],[.845,.5],[.5,.845],[.155,.5]].entries()){
  const id='round-canopy-'+i;rig.trusses.push({id,v,h,span:[u,u],label:roundNames.sides[i]});
  add('天蓋 '+roundNames.sides[i],'fixed','wash',{type:'truss',trussId:id,u},'round-canopy',sidePositions[i],{cueColor:true,fixedSetup:aim(u,v,dims.H),emissionDisabled:true});
 }
 const xy=hour=>{const a=hour*Math.PI/6;return [Math.round(.47*Math.sin(a)*1000)/1000,Math.round(.47*Math.cos(a)*1000)/1000];};
 for(const hour of [1,2,4,5,7,8,10,11]){
  const [x,y]=xy(hour);
  add('リングカーブ '+hour+' 時','fixed','wash',{type:'floor',u:.5+x,v:.5-y},'floor',ringPosition,{cueColor:true,fixedSetup:aim(.5+x*.25/.47,.5-y*.25/.47,.15*dims.H)});
 }
 for(const [i,hour]of [1.5,4.5,7.5,10.5].entries()){
  const [x,y]=xy(hour);add('リングカーブ '+roundNames.corners[i],'moving','spot',{type:'floor',u:.5+x,v:.5-y},'floor-spot',ringPosition);
 }
 // Followspots share the depth trusses: 0.03 stage diameters inside each corner.
 for(const [i,[side,u]]of [[1,.23],[1,.77],[3,.77],[3,.23]].entries())add(roundNames.follows[i],'moving','spot',mount(side,u),'follow',followPositions[i]);
 return rig;
}
function centerClearance(rig,dims){
 if(!isRoundRig(rig))return [];
 return (rig.fixtures||[]).filter(f=>{const p=E.fixtureWorld(f,rig,dims);return p&&Math.hypot(p.x/dims.W,(p.y-dims.D/2)/dims.D)<.175-Number.EPSILON*4;}).map(f=>f.id);
}
function designVersionForRig(design,rig){return isRoundRig(rig)?4:design.version===4?(design.positionLayoutRollback?3:design.migration?2:1):design.version;}

function createRig(dims,venueType,presetId=DEFAULT_PRESET_ID,wings,context){
 if(M.isRoundVenue(venueType)&&[DEFAULT_PRESET_ID,ROUND_PRESET_ID].includes(presetId))return createRoundRig(dims,venueType,context);
 const rig=assembleRig(dims,venueType,presetId);
 // Assemble the shipped numbers first. Missing wings must never renumber lamps.
 M.forWings(rig,wings);
 return M.forVenue(rig,venueType);
}
function assembleRig(dims,venueType,presetId=DEFAULT_PRESET_ID){
 if(!presets.some(p=>p.id===presetId))throw Error('対応する機材配置を選んでください');
 if(presetId===DEFAULT_PRESET_ID)return standardRig(dims,venueType);
 const rig=M.createRig(dims,venueType);if(presetId==='common24')return rig;
 const counts={};rig.fixtures=rig.fixtures.filter(f=>{const key=f.simpleRole==='side'?f.mount.side:f.simpleRole;counts[key]=(counts[key]||0)+1;return key==='front-light'?counts[key]<=4:['shimote','kamite'].includes(key)?counts[key]<=2:true;});
 for(const f of rig.fixtures)if(['front-light','side'].includes(f.simpleRole)){
  const position=Number(f.id.split('-').at(-1));if(f.simpleRole==='front-light')f.mount.u=[.125,.375,.625,.875][position];else f.mount.v=[.3,.7][position];
  f.kind='fixed';f.fixtureType='led-par';f.opticalType='wash';f.beamDeg=50;f.cueColor=true;
  f.fixedSetup={surface:'air',path:{kind:'still',a:{u:f.mount.side==='shimote'?.65:f.mount.side==='kamite'?.35:f.mount.u,v:f.mount.v??.6,hM:1}}};
 }
 for(const rung of ['floor','top'])rig.fixtures.push({id:'parts-cyc-'+rung,no:rig.fixtures.length+1,name:rung==='floor'?'ホリゾント床':'ホリゾント上',kind:'fixed',fixtureType:'led-cyc',cueColor:true,mount:{type:'cyc',rung,reachM:Math.min(15,dims.H*.6)},fixedSetup:{surface:'back',path:{kind:'still',a:{u:.5,v:0,hM:dims.H/2}}}});
 if(presetId==='balanced24')for(const [side,u]of [['shimote',.15],['kamite',.85]])rig.fixtures.push({id:'parts-floor-'+side,no:rig.fixtures.length+1,name:side==='shimote'?'転がし下手':'転がし上手',kind:'fixed',fixtureType:'led-par',opticalType:'wash',beamDeg:50,cueColor:true,mount:{type:'floor',u,v:.8},fixedSetup:{surface:'air',path:{kind:'still',a:{u,v:.5,hM:1}}}});
 rig.simpleLighting={version:2,presetId,stage:clone(dims),venueType};return rig;
}
function assessStage(dims,venueType,presetId=DEFAULT_PRESET_ID,wings,context){
 try{createRig(dims,venueType,presetId,wings,context);}catch(e){return {status:'unavailable',message:e.message};}
 // These are drawing limits, not structural or photometric certification.
 const conditional=dims.W>14||dims.D>10||dims.H>8||dims.H<3.5;
 return {status:conditional?'conditional':'supported',message:conditional?'条件付き：照射範囲と吊り高さを詳細で確認してください':'配置可能：機材数を保って舞台寸法に合わせます'};
}
function signature(rig){return JSON.stringify({trusses:rig.trusses,fixtures:rig.fixtures.map(f=>({id:f.id,kind:f.kind,fixtureType:f.fixtureType,opticalType:f.opticalType,mount:f.mount,cueColor:f.cueColor}))});}
// No new persisted backup fields: reject references to fixtures about to disappear.
function hasRemovedReferences(design,nextRig,scenes){
 const ids=new Set(nextRig.fixtures.map(f=>f.id));
 const values=JSON.stringify([design.scenes,design.archivedScenes,design.fixtureGroups,design.plans,scenes?.map(s=>s.sceneAlternatives)]);
 return design.rig.fixtures.some(f=>!ids.has(f.id)&&values.includes(JSON.stringify(f.id)));
}
function legacyCount(rig,dims,venueType,wings){
 return [26,44,46].find(n=>signature(rig)===signature(M.forVenue(M.forWings(legacyStandardRig(dims,venueType,n),wings),venueType)));
}
function compatible(rig,dims,venueType,wings){try{
 // Cue composition has no host venue object. Compare the complete surviving
 // sides in that case; host entry/rebuild callers pass the actual venue wings
 // so manually removed fixtures cannot become an automatic rebuild candidate.
 wings=wings??Object.fromEntries(['shimote','kamite'].map(side=>[side,rig.fixtures.some(f=>f.mount.type==='side'&&f.mount.side===side)]));
 if(['W','D','H'].some(k=>rig?.simpleLighting?.stage?.[k]!==dims[k]))return false;
 if(rig?.simpleLighting?.version===1)return M.isCommon(rig,dims,venueType,wings);
 if(rig?.simpleLighting?.version!==2)return false;
 const presetId=rig.simpleLighting.presetId;
 if(presetId===DEFAULT_PRESET_ID&&rig.simpleLighting.standardRigRevision!=null&&rig.simpleLighting.standardRigRevision!==STANDARD_RIG_REVISION)return false;
 if(presetId===DEFAULT_PRESET_ID&&rig.simpleLighting.standardRigRevision==null)return !!legacyCount(rig,dims,venueType,wings);
 if(presetId===ROUND_PRESET_ID&&(!Number.isInteger(rig.simpleLighting.roundRigRevision)||rig.simpleLighting.roundRigRevision<1||rig.simpleLighting.venueType!==venueType))return false;
 const expected=createRig(dims,venueType,presetId,wings,presetId===ROUND_PRESET_ID?rig.simpleLighting:undefined);
 return signature(rig)===signature(expected);
 }catch{return false;}}
// UI entry policy is separate from reading/composing legacy cues.
function canUseSimple(rig,dims,venueType,wings){return [DEFAULT_PRESET_ID,ROUND_PRESET_ID].includes(rig?.simpleLighting?.presetId)&&compatible(rig,dims,venueType,wings);}
function rebuildRig(rig,dims,venueType,wings,context){
 if(M.isRoundVenue(venueType))return createRoundRig(dims,venueType,context);
 if(isRoundRig(rig))return createRig(dims,venueType,DEFAULT_PRESET_ID,wings);
 const marker=rig.simpleLighting,presetId=marker?.presetId||'common24';
 const oldWings=Object.fromEntries(['shimote','kamite'].map(side=>[side,rig.fixtures.some(f=>f.mount.type==='side'&&f.mount.side===side)]));
 const count=presetId===DEFAULT_PRESET_ID&&marker.standardRigRevision==null?legacyCount(rig,marker.stage,marker.venueType,oldWings):null;
 return count?M.forVenue(M.forWings(legacyStandardRig(dims,venueType,count),wings),venueType):createRig(dims,venueType,presetId,wings);
}
function matchesRequirements(requires,context,fixtures){
 return (Array.isArray(requires)?requires:[requires]).some(r=>
  ['mount','effectRole','regular'].every(key=>r[key]===undefined||r[key]===context[key])&&
  (r.role===undefined||fixtures.some(f=>f.simpleRole===r.role))&&
  (r.trussId===undefined||fixtures.some(f=>f.mount?.trussId===r.trussId))&&
  fixtures.some(f=>(r.optical===undefined||f.opticalType===r.optical)&&(r.kind===undefined||f.kind===r.kind)));
}
function parts(rig){const list=[];for(const f of rig.fixtures||[]){const m=f.mount||{};const special=['laser','moving-effect','follow','flash','uv'].includes(f.simpleRole);const id=isRoundRig(rig)&&f.simpleRole==='round-canopy'?'round-canopy':isRoundRig(rig)&&f.simpleRole==='mirrorball'?'mirrorball:round-light-23':isRoundRig(rig)&&f.simpleRole==='round-top'?'round-top:'+f.id:special?'effect:'+f.id:f.simpleRole==='mirrorball'?'mirrorball:parts-mirrorball':m.type==='truss'?'truss:'+m.trussId:m.type==='side'?(f.simpleRole==='side-high'?'side-high:':'side:')+m.side:m.type==='floor'?'floor:'+f.id:m.type==='cyc'?'cyc:'+m.rung:m.type;
 if(!['truss','front','side','floor','cyc','house'].includes(m.type))continue;
 let p=list.find(x=>x.id===id);if(!p){let name=special?f.name:f.simpleRole==='mirrorball'?'ミラーボール':m.type==='truss'?(rig.trusses.find(t=>t.id===m.trussId)?.label||(m.trussId.includes('back')?'奥の吊り':'手前の吊り')):m.type==='front'?'前明かり':m.type==='side'?(f.simpleRole==='side-high'?(m.side==='shimote'?'斜め上 下手':'斜め上 上手'):(m.side==='shimote'?'下手SS':'上手SS')):m.type==='cyc'?(m.rung==='top'?'ホリゾント上':'ホリゾント床'):f.name||'転がし';p={id,name,mountType:f.simpleRole==='mirrorball'?'mirrorball':m.type,fixtureIds:[],patterns:['off']};list.push(p);}p.fixtureIds.push(f.id);}
 for(const p of list){
  const fs=p.fixtureIds.map(id=>rig.fixtures.find(f=>f.id===id));
  if(isRoundRig(rig)){const position=rig.positions?.find(x=>x.id===fs[0]?.positionRef);if(position&&p.mountType!=='mirrorball')p.name=p.mountType==='floor'?fs[0].name:position.name;if(fs.every(f=>f.simpleRole==='round-canopy')){p.name='天蓋';if(rig.simpleLighting.roundRigRevision>=2)p.patterns.push('canopy');continue;}}
  const effectRole=['laser','moving-effect','follow','flash','uv'].includes(fs[0]?.simpleRole)?fs[0].simpleRole:null;
  const context={mount:p.mountType,effectRole,regular:!effectRole&&!['mirrorball','cyc'].includes(p.mountType)};
  p.patterns.push(...patterns.filter(row=>matchesRequirements(row.requires,context,fs)).sort((a,b)=>a.partOrder-b.partOrder).map(row=>row.id));
  if(isRoundRig(rig))p.patterns=p.patterns.filter(id=>!['background','silhouette','backlight','canopy'].includes(id));
  if(rig.simpleLighting?.standardRigRevision===STANDARD_RIG_REVISION&&p.mountType==='floor')p.patterns=p.patterns.filter(id=>id!=='moving');
 }

 return list;
}
function defaults(id='off',rig=null,partId=null){
 const definition=patterns.find(p=>p.id===id);
 if(definition&&id!=='strobe'){const value={...definition.defaults};if(rig&&definition.countLimit==='available')value.lampCount=lampCountChoices(rig,parts(rig).find(p=>p.id===partId),id).at(-1)??0;if(definition.legacyDefaults)delete value.lampCount;return value;}
 if(!['off','rim','custom'].includes(id))throw Error('この位置ではその明かりを作れません');
 return {patternId:id,level:70,color:'white',target:'place:center',sizeM:1.6};
}
function availableParts(rig,patternId){return parts(rig).filter(p=>p.patterns.includes(patternId));}

function target(ref,pieces){if(ref?.startsWith('person:')){const person=pieces.find(p=>p.kind==='performer'&&p.id===ref.slice(7));if(!person)throw Error('対象の人物が不在です。選び直してください');if(person.u<0||person.u>1||person.v<0||person.v>1)throw Error('対象が舞台の外にあります');return {u:person.u,v:person.v,hM:(person.base||0)+Math.min(1,(person.hM||1.7)*.6)};}const places={left:[.25,.6],center:[.5,.6],right:[.75,.6],back:[.5,.25],front:[.5,.85]},v=places[(ref||'').slice(6)];if(!v)throw Error('当て先を選んでください');return {u:v[0],v:v[1],hM:1};}
// J4: resolve legacy strobe roles on a copy. Resolved lights stay byte-identical.
function migrateLegacy(base,rig){
 if(!base)return base;
 const cue=clone(base);
 if(cue?.simpleComposition?.version!==1)return cue;
 for(const [id,meta] of Object.entries(cue.simpleComposition.parts||{})){
  if(meta.patternId!=='strobe')continue;
  const part=parts(rig).find(p=>p.id===id);
  const effect=part?.fixtureIds.map(fid=>cue.lights?.[fid]?.strobe).find(x=>x?.on);
  meta.patternId='wash';meta.strobe=clone(effect||{on:true,kind:'sharp',hz:2,duty:50,depth:0,phaseNorm:0});
 }
 return cue;
}
// Split eligible fixtures by their audience-view world X; an odd centre belongs to both.
function sideIds(fixtures,rig,dims,side){
 if(!['left','right'].includes(side))return new Set(fixtures.map(f=>f.id));
 const ordered=fixtures.map(f=>({id:f.id,x:E.fixtureWorld(f,rig,dims).x})).sort((a,b)=>a.x-b.x);
 const n=ordered.length;if(!n)return new Set();
 const low=ordered[Math.floor((n-1)/2)].x,high=ordered[Math.ceil((n-1)/2)].x;
 return new Set(ordered.filter(f=>side==='left'?f.x<=low+1e-8:f.x>=high-1e-8).map(f=>f.id));
}
// Explicit counts use the position's moving fixtures, retaining their actual
// optical type / beam range. A missing count uses the shipped family filter.
function eligibleFixtures(rig,part,o){
 if(isSearchlight(o)){const ids=new Set(searchlightFixtures(rig).map(f=>f.id));return (part?.fixtureIds||[]).filter(id=>ids.has(id)).map(id=>rig.fixtures.find(f=>f.id===id));}
 if(o.patternId==='flash')return (part?.fixtureIds||[]).map(id=>rig.fixtures.find(f=>f.id===id)).filter(f=>f?.simpleRole==='flash'||f?.kind==='moving'&&['spot','wash'].includes(f.opticalType));
 const spot=['spot','gobo','follow','moving','mirrorball'].includes(o.patternId);
 const fixtureOptical=patterns.find(row=>row.id===o.patternId)?.fixtureOptical||(o.patternId==='wash'&&['front','back'].includes(o.area)?'wash':null);
 return (part?.fixtureIds||[]).map(id=>rig.fixtures.find(f=>f.id===id)).filter(f=>f&&(!fixtureOptical||f.opticalType===fixtureOptical)&&o.patternId!=='off'&&!E.isMirrorBall(f)&&(o.patternId==='laser'?E.isLaser(f):!E.isLaser(f)&&(f.mount.type==='cyc'||f.opticalType===(spot?'spot':'wash')||(o.lampCount!=null&&f.kind==='moving'&&o.patternId!=='mirrorball'))));
}
// The band types use only the washes physically present at this position.
function lampCountChoices(rig,part,patternId){
 if(patterns.find(row=>row.id===patternId)?.countLimit!=='available')return [2,6];
 const max=eligibleFixtures(rig,part,{patternId}).length;
 return [...new Set([Math.min(2,max),max])].filter(n=>n>0);
}
function countedFixtures(candidates,rig,dims,o){
 if(o.patternId==='canopy'&&o.lampCount===2){const pair=o.canopyPair==='3-9'?[26,28]:[25,27];return candidates.filter(f=>pair.includes(f.no));}
 if(o.lampCount==null||candidates.length<=o.lampCount)return candidates;
 let ordered=candidates.slice().sort((a,b)=>E.fixtureWorld(a,rig,dims).x-E.fixtureWorld(b,rig,dims).x);
 // The usual pin pair remains the same when selecting 2 on a mixed batten.
 const native=ordered.filter(f=>f.opticalType===(['spot','gobo','follow','moving'].includes(o.patternId)?'spot':'wash'));
 if(o.lampCount===2&&native.length>=2)ordered=native;
 return Array.from({length:o.lampCount},(_,i)=>ordered[Math.round(i*(ordered.length-1)/(o.lampCount-1))]);
}
function displayedCount(cue,rig,id){
 const meta=cue?.simpleComposition?.parts?.[id];
 if(patterns.find(row=>row.id===meta?.patternId)?.countLimit==='available'){
  const part=parts(rig).find(p=>p.id===id);
  return (part?.fixtureIds||[]).filter(fid=>cue?.lights?.[fid]?.on).length;
 }
 if(meta?.lampCount!=null)return meta.lampCount;
 const part=parts(rig).find(p=>p.id===id);
 // Infer only for display; do not write a migration or regenerate old lights.
 const count=eligibleFixtures(rig,part,meta||defaults()).length;
 return count;
}
function displayedSpread(cue,rig,dims,id){
 const meta=cue?.simpleComposition?.parts?.[id]||{},part=parts(rig).find(p=>p.id===id);
 if(isSearchlight(meta))return 16;
 if(meta.spreadDeg!=null)return meta.spreadDeg;
 const fixtures=eligibleFixtures(rig,part,meta).filter(f=>f.kind==='moving');
 const f=(part&&spreadFixtures(cue,rig,part)[0])||fixtures[0];if(!f)return 50;
 const light=cue?.lights?.[f.id];if(Number.isFinite(light?.beamDeg))return light.beamDeg;
 if(['spot','gobo','follow'].includes(meta.patternId)&&meta.targetPoint&&Number.isFinite(meta.sizeM)){
  const a=E.fixtureWorld(f,rig,dims),b=E.pointWorld(meta.targetPoint,dims),length=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const range=spreadRange(f);
  return Math.max(range.min,Math.min(range.max,2*Math.atan(meta.sizeM/2/length)*180/Math.PI));
 }
 return f.beamDeg||50;
}
const spreadRange=f=>E.BEAM_RANGES?.[f.fixtureType]||{min:7,max:50};
function spreadFixtures(cue,rig,part){
 const meta=cue?.simpleComposition?.parts?.[part.id];
 if(isSearchlight(meta)||part.mountType==='mirrorball')return [];
 const ids=new Set(savedFixtureIds(cue,part));
 if(meta?.gainBase&&!part.fixtureIds.some(id=>cue.lights?.[id]?.on===true)){
  // A stale gain snapshot cannot restore a layer edited in Detail.
  const current=Object.fromEntries(part.fixtureIds.filter(id=>cue.lights?.[id]).map(id=>[id,cue.lights[id]]));
  if(JSON.stringify(current)!==JSON.stringify(meta.gainApplied))return [];
 }
 for(const id of meta?.disabledFixtureIds||[])ids.delete(id);
 return rig.fixtures.filter(f=>ids.has(f.id)&&f.kind==='moving'&&!E.isLaser(f)&&!E.isMirrorBall(f));
}
function spreadControl(cue,rig,partIds){
 const targets=parts(rig).filter(p=>partIds.includes(p.id)).flatMap(part=>{
  const meta=cue?.simpleComposition?.parts?.[part.id];
  return spreadFixtures(cue,rig,part).map(f=>{
   const light=cue.lights?.[f.id];
   const applied=light?.on===false?meta?.gainBase?.[f.id]||light:light;
   return {range:spreadRange(f),optical:f.opticalType,angle:E.beamDegOf(f,applied)};
  });
 });
 if(!targets.length)return null;
 return {
  min:Math.min(...targets.map(({range})=>range.min)),
  max:Math.max(...targets.map(({range})=>range.max)),
  angles:targets.map(({optical,angle})=>({optical,angle})),
 };
}
// Audience view: rig-engine fixtureWorld / pointWorld use u=0 shimote (left),
// u=1 kamite (right), v=0 upstage, v=1 downstage. Never migrate resolved lights.
const areas=Object.freeze([
 ['all','全体',0,1,null],['right','右半分（上手）',.5,1,null],['left','左半分（下手）',0,.5,null],
 ['front','前半分',0,1,.85],['back','後ろ半分',0,1,.25],['center','中央',.25,.75,.6],
 ['left-front','左前（下手）',0,.5,.85],['right-front','右前（上手）',.5,1,.85],
 ['left-back','左奥（下手）',0,.5,.25],['right-back','右奥（上手）',.5,1,.25]
].map(([id,name,minU,maxU,v])=>Object.freeze({id,name,minU,maxU,v})));
function displayOptions(meta){
 if(!['wash-back','wash-front'].includes(meta?.patternId))return meta;
 return {...clone(meta),patternId:'wash',area:meta.patternId==='wash-back'?'back':'front'};
}
function supportsArea(rig,part,o){return o?.patternId==='wash'&&['truss','front'].includes(part?.mountType);}
function supportsCross(rig,part,o){return ['wash','background','backlight'].includes(o?.patternId)&&part?.mountType==='truss'&&(part.fixtureIds||[]).some(id=>rig.fixtures.find(f=>f.id===id)?.kind==='moving');}
function areaContains(area,point){
 if(!point)return false;
 const depth=area.id.endsWith('front')?point.v>=.5:area.id.endsWith('back')?point.v<.5:true;
 return point.u>=area.minU&&point.u<=area.maxU&&depth;
}
// Fixed fixtures form an area only by which units light. Offer a range only when it lights a
// set no earlier (simpler) range already lights; e.g. front-left equals the left half (2026-11-05 owner).
function areaChoices(rig,part,o){
 if(eligibleFixtures(rig,part,o).some(f=>f.kind==='moving'))return areas.map(area=>({...area,disabled:false,reason:''}));
 const fixtures=eligibleFixtures(rig,part,o).filter(f=>f.kind==='fixed'),seen=new Set();
 return areas.map(area=>{
  const inside=fixtures.filter(f=>areaContains(area,f.fixedSetup?.path?.a)),key=inside.map(f=>f.id).sort().join('|');
  const disabled=part?.mountType==='front'&&area.id!=='all'&&(!inside.length||inside.length===fixtures.length||seen.has(key));
  if(!disabled)seen.add(key);
  return {...area,disabled,reason:disabled?'固定灯の向きではこの範囲を作れません':''};
 });
}
// The list keeps the side and fixed-beam range restrictions.
function fixtureStates(rig,dims,part,raw){
 const o=displayOptions(raw);
 // The full list uses the same fixture families as explicit composition.
 const candidates=eligibleFixtures(rig,part,{...o,lampCount:part.fixtureIds.length});
 const selected=sideIds(candidates,rig,dims,o.side),area=areas.find(a=>a.id===(o.area||'all'));
 return candidates.map(f=>{
  const outside=supportsArea(rig,part,o)&&f.kind==='fixed'&&area&&!areaContains(area,f.fixedSetup?.path?.a);
  const reason=outside?'範囲の外':!selected.has(f.id)?'左右の選択対象外':'';
  return {id:f.id,no:f.no,name:f.name,available:!reason,reason};
 });
}
function savedFixtureIds(cue,part){
 const on=lights=>part.fixtureIds.filter(id=>lights?.[id]&&lights[id].on!==false);
 const live=on(cue?.lights);
 return live.length?live:on(cue?.simpleComposition?.parts?.[part.id]?.gainBase);
}
function compose(base,rig,dims,pieces,partId,raw,fixtureMask=null,fixtureSelection=null){
 if(!compatible(rig,dims,rig.simpleLighting?.venueType))throw Error('対応する機材配置を確認してください');
 if(base?.simpleComposition&&base.simpleComposition.version!==1)throw Error('新しい形式の明かりです。詳細で確認してください');
 base=migrateLegacy(base,rig);
 const legacy=raw?.patternId==='strobe';
 const p=parts(rig).find(p=>p.id===partId),o=Object.fromEntries(Object.entries(defaults(legacy?'wash':raw?.patternId)).map(([key,value])=>[key,raw?.[key]??value]));
 if(legacy)o.patternId='wash';
 // Absence is the compatibility boundary, including edits to colour/level.
 // Only the new-layer UI or an explicit form choice supplies this field.
 if(Object.hasOwn(raw||{},'searchlightForm'))o.searchlightForm=raw.searchlightForm;
 delete o.lampCount; // Missing counts retain the legacy optical-family selection.
 for(const key of ['canopyPair','side','spreadDeg','strobe','lampCount','area','orientation','disabledFixtureIds'])if(Object.hasOwn(raw||{},key))o[key]=clone(raw[key]);
 if(legacy&&!o.strobe)o.strobe={on:true,kind:'sharp',hz:2,duty:50,depth:0,phaseNorm:0};
 if(!p||!p.patterns.includes(o.patternId))throw Error('この位置ではその明かりを作れません');
 if(!Number.isFinite(o.level)||o.level<0||o.level>100||!color(o.color)||!Number.isFinite(o.sizeM)||o.sizeM<.5||o.sizeM>4)throw Error('調整値を確認してください');
 const saved=base?.simpleComposition?.parts?.[partId];
 // Direct colour/level edits also come from the consultation panel.
 const reuseSaved=!fixtureSelection&&!fixtureMask&&saved&&saved.patternId!=='off'&&
  (saved.color!==o.color||saved.level!==o.level)&&
  ['patternId','lampCount','side','area','canopyPair','disabledFixtureIds','searchlightForm'].every(key=>JSON.stringify(saved[key])===JSON.stringify(o[key]));
 const wasMuted=reuseSaved&&saved.gainBase&&!p.fixtureIds.some(id=>base.lights?.[id]?.on);
 if(reuseSaved)fixtureSelection=new Set(savedFixtureIds(base,p));
 const definition=patterns.find(row=>row.id===o.patternId);
 const keepSavedCount=fixtureSelection&&saved&&o.lampCount===saved.lampCount;
 if(!keepSavedCount&&definition?.countLimit==='available'){
  const choices=lampCountChoices(rig,p,o.patternId),max=choices.at(-1);
  // Old T1 metadata said six while only four washes were lit. Clamp only on
  // explicit composition; opening/saving an existing cue never regenerates it.
  if(o.lampCount===6)o.lampCount=max;
  if(o.lampCount==null)o.lampCount=max;
  if(!choices.includes(o.lampCount))throw Error('調整値を確認してください');
 }else if(!keepSavedCount&&o.lampCount!=null&&![2,6].includes(o.lampCount)&&!(o.patternId==='wash'&&['back','front'].includes(o.area)&&o.lampCount===4))throw Error('調整値を確認してください');
 if(o.area!=null&&(!supportsArea(rig,p,o)||!areas.some(a=>a.id===o.area)))throw Error('この位置では範囲を選べません');
 if(o.area&&areaChoices(rig,p,o).find(a=>a.id===o.area)?.disabled)throw Error('固定灯の向きではこの範囲を作れません');
 if(o.orientation!=null&&(!['parallel','cross'].includes(o.orientation)||!supportsCross(rig,p,o)))throw Error('この位置では向きを選べません');
 if(o.disabledFixtureIds!=null&&(!Array.isArray(o.disabledFixtureIds)||o.disabledFixtureIds.some(id=>typeof id!=='string'||!p.fixtureIds.includes(id))))throw Error('灯体の選択を確認してください');
 if(o.canopyPair!=null&&(o.patternId!=='canopy'||!['12-6','3-9'].includes(o.canopyPair)))throw Error('調整値を確認してください');
 if(o.side&&!['both','left','right'].includes(o.side))throw Error('調整値を確認してください');
 if(o.spreadDeg!=null&&(!Number.isFinite(o.spreadDeg)||o.spreadDeg<1||o.spreadDeg>120))throw Error('調整値を確認してください');
 if(o.strobe&&(!Number.isFinite(o.strobe.hz)||o.strobe.hz<.1||o.strobe.hz>20||!Number.isFinite(o.strobe.duty)||o.strobe.duty<5||o.strobe.duty>95||typeof o.strobe.on!=='boolean'))throw Error('調整値を確認してください');
 if(o.patternId==='laser'&&(!Number.isFinite(o.laserSpanDeg)||o.laserSpanDeg<0||o.laserSpanDeg>120)||o.patternId==='moving'&&(!Number.isFinite(o.periodSec)||o.periodSec<.2||o.periodSec>120)||o.patternId==='flash'&&(!Number.isFinite(o.flashHz)||o.flashHz<.5||o.flashHz>20))throw Error('調整値を確認してください');
 if(isSearchlight(o)&&!searchlightForms.some(form=>form.id===o.searchlightForm))throw Error('サーチライトの型を確認してください。');
 if(isSearchlight(o)){o.periodSec=Math.max(1,o.periodSec);if(o.spreadDeg!=null)o.spreadDeg=16;}
 const searchlight=isSearchlight(o)?searchlightCue(rig,dims,o):null;
 const cue=clone(base||{lights:{},groups:[],environment:{haze:35}}),warnings=[];cue.lights=cue.lights||{};cue.groups=cue.groups||[];
 if(cue.groups.some(g=>(g.members||[]).some(id=>p.fixtureIds.includes(id))))throw Error('組の効果がある位置です。詳細で調整してください');
 const focused=['spot','gobo','follow'].includes(o.patternId),backdrop=['background','silhouette'].includes(o.patternId);
 const ball=o.patternId==='mirrorball'?rig.fixtures.find(f=>p.fixtureIds.includes(f.id)&&E.isMirrorBall(f)):null;
 const point=focused?target(o.target,pieces):ball?E.mirrorBallAimPoint(ball,rig,dims):null;
 if(point&&isRoundRig(rig)&&o.target==='place:center'&&!ball)point.v=.5;
 if(o.patternId==='silhouette'&&Object.entries(cue.lights).some(([id,l])=>!p.fixtureIds.includes(id)&&rig.fixtures.find(f=>f.id===id)?.mount.type!=='cyc'&&E.isLit(l)))warnings.push('シルエットにするには、人物を照らす他のレイヤーをOFFにしてください');

 const selected=fixtureSelection?new Set(p.fixtureIds.filter(id=>fixtureSelection.has(id))):
  sideIds(countedFixtures(eligibleFixtures(rig,p,o),rig,dims,o),rig,dims,o.side);
 const area=supportsArea(rig,p,o)?areas.find(a=>a.id===(o.area||'all')):null;
 if(!fixtureSelection){
  if(area&&area.id!=='all'&&p.mountType==='front')for(const id of selected){const f=rig.fixtures.find(f=>f.id===id);if(f.kind==='fixed'&&!areaContains(area,f.fixedSetup?.path?.a))selected.delete(id);}
  if(o.patternId!=='off'&&area&&area.id!=='all'&&p.mountType==='front'&&!selected.size)throw Error('点灯する灯体がありません');
  if(o.disabledFixtureIds)for(const id of o.disabledFixtureIds)selected.delete(id);
  if(fixtureMask)for(const id of selected)if(!fixtureMask.has(id))selected.delete(id);
 }
 for(const id of p.fixtureIds){const f=rig.fixtures.find(f=>f.id===id),cyc=f.mount.type==='cyc';const eligible=selected.has(id);let aim=point||{u:f.mount.u??(f.mount.side==='shimote'?.65:.35),v:definition?.aimV??f.mount.v??.6,hM:['rim','backlight','side','foot'].includes(o.patternId)?1.2:0},deg=f.beamDeg||50;
 if(isRoundRig(rig)&&!point&&!backdrop)aim={u:.5,v:.5,hM:1};
 if(backdrop){aim={u:f.mount.u??.5,v:0,hM:Math.min(dims.H*.55,5)};deg=60;if(!pieces.some(x=>x.kind==='curtain'&&x.curtainKind==='cyc'))warnings.push('背景幕がありません。仮想背景面での試し表示です');}
 if(area&&f.kind==='moving')aim={...aim,u:area.minU+(f.mount.u??.5)*(area.maxU-area.minU),v:area.v??aim.v};
 if(o.orientation==='cross'&&supportsCross(rig,p,o)&&f.kind==='moving')aim={...aim,u:area?(area.minU+area.maxU-aim.u):1-aim.u};
 if(f.kind==='fixed')aim=clone(f.fixedSetup?.path?.a||aim);
 if(point&&eligible&&!ball){const s=E.fixtureWorld(f,rig,dims),t=E.pointWorld(point,dims),L=Math.hypot(s.x-t.x,s.y-t.y,s.z-t.z);const wanted=2*Math.atan(o.sizeM/2/L)*180/Math.PI;const range=spreadRange(f);deg=Math.max(range.min,Math.min(range.max,wanted));if(Math.abs(deg-wanted)>.01)warnings.push('スポット径が機材の照射角の範囲で変わります');}
 if(ball&&eligible)deg=7;
 if(o.spreadDeg!=null&&eligible){
  if(f.kind==='fixed')warnings.push('固定灯の広がり方は機材配置で調整してください');
  else if(!E.isLaser(f)){const range=spreadRange(f);deg=Math.max(range.min,Math.min(range.max,o.spreadDeg));if(deg!==o.spreadDeg)warnings.push('広がり方を機材の照射角の範囲に収めました');}
 }
 const effect=o.patternId==='gobo'?{gobo:'break-mid',goboSoft:10,goboSpin:0}:
  ['strobe','flash'].includes(o.patternId)?{strobe:{on:true,kind:'sharp',hz:o.patternId==='flash'?o.flashHz:2,duty:o.patternId==='flash'?15:50,depth:0,phaseNorm:0}}:
  o.patternId==='laser'?{laser:{effect:'fan',spanDeg:o.laserSpanDeg,rollDeg:0}}:
  o.patternId==='follow'?{followPerformer:o.target.startsWith('person:')?o.target.slice(7):null}:
  o.patternId==='moving'?{periodSec:o.periodSec}:
  ball&&eligible?{target:{fixtureId:ball.id}}:{};
 const old=cue.lights[id];cue.lights[id]=E.newLightCue({on:eligible,level:eligible?o.level:0,color:color(o.color),surface:cyc||backdrop?'back':'air',beamDeg:f.kind==='fixed'?null:deg,...(f.kind==='fixed'?{beamDegTo:null}:{}),path:o.patternId==='moving'?{kind:'line',a:{u:.25,v:.55,hM:1},b:{u:.75,v:.55,hM:1}}:{kind:'still',a:aim},...effect,...(o.strobe?{strobe:o.strobe}:{})});
 // An existing selection can be recomposed for colour, level or aim.
 // Preserve its authored angles until the operator edits spread explicitly.
 if(eligible&&old&&fixtureSelection&&saved?.patternId===o.patternId&&
    saved.spreadDeg!=null&&saved.spreadDeg===o.spreadDeg){
  for(const key of ['beamDeg','beamDegTo']){
   if(Object.hasOwn(old,key))cue.lights[id][key]=old[key];else delete cue.lights[id][key];
  }
 }
 if(ball&&E.isMirrorBall(f)){cue.lights[id].on=old?.on===true;cue.lights[id].level=0;}
 if(o.patternId==='off'&&old)cue.lights[id]={...clone(old),on:false,level:0};
 if(f.kind==='fixed'&&!f.cueColor&&old?.color)cue.lights[id].color=old.color;
 if(searchlight&&eligible){
  // The detailed engine owns all paths and phases; no second motion formula.
  Object.assign(cue.lights[id],searchlight.lights[id],{beamDeg:16});
 }
 }
 if(o.patternId==='background'&&p.mountType!=='cyc'){
  const spans=p.fixtureIds.map(id=>{const f=rig.fixtures.find(f=>f.id===id),l=cue.lights[id];if(!l?.on)return null;const source=E.fixtureWorld(f,rig,dims),point=E.pointWorld(l.path.a,dims),ellipse=E.spotEllipse(source,point,l.beamDeg,'back');if(!ellipse)return null;const radius=Math.hypot(ellipse.ea.x,ellipse.eb.x);return [ellipse.c.x-radius,ellipse.c.x+radius];}).filter(Boolean).sort((a,b)=>a[0]-b[0]);
  let edge=-dims.W/2,gap=0;for(const [left,right]of spans){gap=Math.max(gap,left-edge);edge=Math.max(edge,right);}gap=Math.max(gap,dims.W/2-edge);
  if(gap>.05)warnings.push('この舞台幅では背景の光に隙間が残る可能性があります。ホリゾント付きの配置も確認してください');
 }
 applyMainDirection(cue,rig,p,1);
 const meta=cue.simpleComposition?.version===1?clone(cue.simpleComposition):{version:1,parts:{}};meta.parts[partId]={...o,targetPoint:point,warnings:[...new Set(warnings)],generated:clone(Object.fromEntries(p.fixtureIds.map(id=>[id,cue.lights[id]])))};cue.simpleComposition=meta;if(parts(rig).every(p=>meta.parts[p.id]))delete cue.migrationState;
 return {cue:wasMuted?setEnabled(cue,rig,partId,false).cue:cue,warnings:[...new Set(warnings)]};
}
const mainDirections=Object.freeze(['all','12','3','6','9']);
function mainDirection(cue){return mainDirections.includes(cue?.simpleComposition?.mainDirection)?cue.simpleComposition.mainDirection:'all';}
function mainFactor(rig,fixture,direction){
 if(!isRoundRig(rig)||direction==='all'||!mainDirections.includes(direction)||fixture.no<1||fixture.no>16)return 1;
 const clocks=['12','3','6','9'],side=clocks.indexOf(fixture.mount?.trussId?.replace('round-','')),main=clocks.indexOf(direction);
 if(side<0)return 1;const distance=(side-main+4)%4;return distance===0?1:distance===2?.5:.7;
}
// All intensity multiplication is here. Generated cue values are never used as
// a second gain input: composition starts at factor 1; a direction edit removes
// the previous factor first. Gain/adjust retain that already-resolved factor.
function applyMainDirection(cue,rig,part,previous='all'){
 if(!isRoundRig(rig))return;
 const next=mainDirection(cue),meta=cue.simpleComposition?.parts?.[part.id];
 for(const fid of part.fixtureIds){
  const f=rig.fixtures.find(f=>f.id===fid),factor=mainFactor(rig,f,next)/(previous===1?1:mainFactor(rig,f,previous));
  for(const map of [cue.lights,...(previous===1?[]:[meta?.gainBase])])if(map?.[fid])map[fid].level=Math.min(100,Math.round(map[fid].level*factor*1e10)/1e10);
 }
 if(previous!==1&&meta){
  meta.generated=clone(Object.fromEntries(part.fixtureIds.filter(fid=>cue.lights?.[fid]).map(fid=>[fid,cue.lights[fid]])));
  if(meta.gainApplied)meta.gainApplied=clone(meta.generated);
 }
}
function setMainDirection(base,rig,direction){
 if(!isRoundRig(rig)||!mainDirections.includes(direction))throw Error('主の向きを確認してください');
 if(base?.simpleComposition&&base.simpleComposition.version!==1)throw Error('新しい形式の明かりです。詳細で確認してください');
 const cue=clone(base||{lights:{},groups:[]}),previous=mainDirection(base),warnings=[];
 cue.simpleComposition=cue.simpleComposition||{version:1,parts:{}};
 cue.simpleComposition.mainDirection=direction;
 for(const p of parts(rig)){
  if(!p.fixtureIds.some(id=>{const f=rig.fixtures.find(f=>f.id===id);return f.no>=1&&f.no<=16;}))continue;
  if(detailAdjusted(base,rig,p.id)||(base?.groups||[]).some(g=>g.members?.some(id=>p.fixtureIds.includes(id)))){
   warnings.push('詳細で変えた位置は主の向きを反映していません');continue;
  }
  applyMainDirection(cue,rig,p,previous);
 }
 return {cue,warnings:[...new Set(warnings)]};
}
function adjust(base,rig,id,changes){
 if(base?.simpleComposition&&base.simpleComposition.version!==1)throw Error('新しい形式の明かりです。詳細で確認してください');
 const p=parts(rig).find(p=>p.id===id);if(!p)throw Error('位置がありません');
 if((base.groups||[]).some(g=>(g.members||[]).some(fid=>p.fixtureIds.includes(fid))))throw Error('組の効果がある位置です。詳細で調整してください');
 const cue=migrateLegacy(base,rig);cue.simpleComposition=cue.simpleComposition||{version:1,parts:{}};
 const meta=cue.simpleComposition.parts[id]||{...defaults('custom'),level:100};
 const spreadIds=new Set('spreadDeg' in changes?spreadFixtures(cue,rig,p).map(f=>f.id):[]);
 Object.assign(meta,displayOptions(meta));
 cue.simpleComposition.parts[id]=meta;const warnings=[];
 if(meta.patternId==='off'&&detailAdjusted(base,rig,id))meta.patternId='custom';
 if('spreadDeg' in changes){
  if(!Number.isFinite(changes.spreadDeg)||changes.spreadDeg<1||changes.spreadDeg>120)throw Error('調整値を確認してください');
  if(spreadIds.size)meta.spreadDeg=changes.spreadDeg;
  if(savedFixtureIds(cue,p).some(fid=>rig.fixtures.find(f=>f.id===fid)?.kind==='fixed'))
   warnings.push('固定灯の広がり方は機材配置で調整してください');
 }
 if(changes.strobe){const s=changes.strobe;if(typeof s.on!=='boolean'||!Number.isFinite(s.hz)||s.hz<.1||s.hz>20||!Number.isFinite(s.duty)||s.duty<5||s.duty>95)throw Error('調整値を確認してください');meta.strobe=clone(s);}
 const strobeIds=changes.strobe?new Set((meta.patternId==='custom'?p.fixtureIds:
  countedFixtures(eligibleFixtures(rig,p,meta),rig,rig.simpleLighting.stage,meta).map(f=>f.id))):new Set();
 for(const fid of new Set([...spreadIds,...strobeIds])){
  const f=rig.fixtures.find(f=>f.id===fid),light=cue.lights?.[fid];if(!light||E.isMirrorBall(f))continue;
  // Update the muted layer's restore snapshot along with the current cue.
  for(const target of [light,meta.gainBase?.[fid]].filter(Boolean)){
   if(spreadIds.has(fid)){
    const {min,max}=spreadRange(f);
    target.beamDeg=E.clamp(changes.spreadDeg,min,max);delete target.beamDegTo;
    if(target.beamDeg!==changes.spreadDeg)warnings.push('広がり方を機材の照射角の範囲に収めました');
   }
   if(strobeIds.has(fid))target.strobe=clone(changes.strobe);
  }
 }
 meta.warnings=[...new Set(warnings)];
 // Preserve detailed-role protection and exact mute/gain restoration.
 if(detailAdjusted(base,rig,id))meta.detailAdjusted=true;
 if(meta.generated)for(const fid of p.fixtureIds)if(cue.lights?.[fid])meta.generated[fid]=clone(cue.lights[fid]);
 if(meta.gainBase)meta.gainApplied=clone(Object.fromEntries(p.fixtureIds.filter(fid=>cue.lights?.[fid]).map(fid=>[fid,cue.lights[fid]])));
 return {cue,warnings:meta.warnings};
}
function detailAdjusted(cue,rig,id){const p=parts(rig).find(p=>p.id===id),m=cue?.simpleComposition?.parts?.[id];return !!(m?.detailAdjusted || p&&!m&&p.fixtureIds.some(fid=>cue?.lights?.[fid]) || p&&m?.generated&&p.fixtureIds.some(fid=>JSON.stringify(cue.lights?.[fid])!==JSON.stringify(m.generated[fid])));}
// Keep the exact authored light and any gain snapshots that still track it.
// A layer that is muted is handled by the layer's own restore operation.
function setDetailedFixtureEnabled(base,rig,part,fid,on){
 const cue=clone(base),meta=cue.simpleComposition?.parts?.[part.id];
 const current=Object.fromEntries(part.fixtureIds.filter(id=>cue.lights[id]).map(id=>[id,cue.lights[id]]));
 const tracked=meta?.gainBase&&JSON.stringify(current)===JSON.stringify(meta.gainApplied);
 cue.lights[fid].on=on;
 if(tracked){
  if(meta.gainBase[fid])meta.gainBase[fid].on=on;
  meta.gainApplied[fid].on=on;
 }
 if(meta&&!detailAdjusted(cue,rig,part.id))meta.detailAdjusted=true;
 return {cue,warnings:[]};
}
function gain(base,rig,id,level){if(!Number.isFinite(level)||level<0||level>100)throw Error('強さを確認してください');const p=parts(rig).find(p=>p.id===id);if(!p)throw Error('位置がありません');if((base.groups||[]).some(g=>(g.members||[]).some(fid=>p.fixtureIds.includes(fid))))throw Error('組の強さは詳細で調整してください');if(base?.simpleComposition&&base.simpleComposition.version!==1)throw Error('新しい形式の明かりです。詳細で確認してください');const cue=clone(base);cue.simpleComposition=cue.simpleComposition||{version:1,parts:{}};const meta=cue.simpleComposition.parts[id]||{...defaults(),patternId:'custom',level:100};cue.simpleComposition.parts[id]=meta;const current=Object.fromEntries(p.fixtureIds.filter(fid=>cue.lights?.[fid]).map(fid=>[fid,cue.lights[fid]]));if(!meta.gainBase || meta.gainApplied&&JSON.stringify(meta.gainApplied)!==JSON.stringify(current)){meta.gainBase=clone(current);meta.gainReference=meta.level||100;}for(const fid of p.fixtureIds){const b=meta.gainBase[fid];if(!b)continue;cue.lights[fid]={...clone(b),level:Math.min(100,(b.level||0)*level/meta.gainReference)};}meta.level=level;meta.detailAdjusted=true;meta.gainApplied=clone(Object.fromEntries(p.fixtureIds.filter(fid=>cue.lights?.[fid]).map(fid=>[fid,cue.lights[fid]])));return {cue,warnings:[]};}
// Layer mute uses the existing gain snapshots, so a saved OFF layer can be
// restored without inventing a cue format or regenerating detailed light values.
function setEnabled(base,rig,id,enabled){
 const p=parts(rig).find(p=>p.id===id);
 if(!p)throw Error('位置がありません');
 if(base?.simpleComposition&&base.simpleComposition.version!==1)throw Error('新しい形式の明かりです。詳細で確認してください');
 if((base.groups||[]).some(g=>(g.members||[]).some(fid=>p.fixtureIds.includes(fid))))throw Error('組の強さは詳細で調整してください');
 const cue=clone(base),adjusted=detailAdjusted(base,rig,id);
 cue.simpleComposition=cue.simpleComposition||{version:1,parts:{}};
 const m=cue.simpleComposition.parts[id]||{...defaults(),patternId:'custom',level:100};
 Object.assign(m,displayOptions(m));
 cue.simpleComposition.parts[id]=m;
 const current=Object.fromEntries(p.fixtureIds.filter(fid=>cue.lights?.[fid]).map(fid=>[fid,cue.lights[fid]]));
 if(enabled){
  if(!m.gainBase||JSON.stringify(current)!==JSON.stringify(m.gainApplied))throw Error('この位置は詳細で点灯してください');
  for(const fid of p.fixtureIds)if(m.gainBase[fid])cue.lights[fid]=clone(m.gainBase[fid]);
 }else{
  m.gainBase=clone(current);m.gainReference=m.level||100;
  for(const fid of Object.keys(current))cue.lights[fid]={...clone(current[fid]),on:false,level:0};
 }
 m.gainApplied=clone(Object.fromEntries(p.fixtureIds.filter(fid=>cue.lights?.[fid]).map(fid=>[fid,cue.lights[fid]])));
 // Keep a simple layer simple; a detailed layer keeps its protection/confirmation.
 if(!adjusted)m.generated=clone(m.gainApplied);
 m.detailAdjusted=adjusted;
 return {cue,warnings:[]};
}
function resolveFollowCue(cue,pieces){
 const next=clone(cue);
 for(const light of Object.values(next.lights||{}))if(light.followPerformer){
  try{light.path={kind:'still',a:target('person:'+light.followPerformer,pieces)};}
  catch{light.on=false;light.level=0;}
 }
 return next;
}
// Pure type renderer for F's shared front pipeline; no cache/clip ownership here.
function drawLaserType(ctx,project,source,aim,dims,light,level=1){
 const L=root.LASER_EFFECTS;if(!L||!light?.laser)return [];
 const rays=L.compile('fan',source,L.axisBetween(source,aim),light.laser.spanDeg,0,dims,Math.max(18,dims.W+dims.D+dims.H),0);
 if(light.surface==='air')for(const ray of rays)ray.end=L.extendedRayPoint(source,ray.dir,Math.max(18,dims.W+dims.D+dims.H)*6);
 L.drawProjected(ctx,project,rays,[light.color],level,100,{alphaScale:1,fill:false,surface:false});return rays;
}
function targetStatus(cue,pieces){const warnings=[];for(const value of Object.values(cue?.simpleComposition?.parts||{})){if(!['spot','gobo'].includes(value.patternId)||!value.target?.startsWith('person:'))continue;try{if(JSON.stringify(target(value.target,pieces))!==JSON.stringify(value.targetPoint))warnings.push('対象の配置が変わりました。ピンスポットの位置を選び、適用して再照準してください');}catch(e){warnings.push(e.message);}}return [...new Set(warnings)];}
function withRig(design,dims,venueType,id,wings,context){if(!root.GAMMA_LIGHT_MODEL.supportedDesign(design))root.GAMMA_LIGHT_MODEL.validate(design);const next=clone(design);next.rig=createRig(dims,venueType,id,wings,context);next.version=designVersionForRig(design,next.rig);next.fixtureGroups=[];delete next.plans;delete next.activePlanRef;
 if(isRoundRig(next.rig))next.stage=clone(dims);
 for(const row of [...next.scenes,...(next.archivedScenes||[])]){const reset=cue=>{const value={...clone(cue||{}),lights:{},groups:[],migrationState:'needs-reset',simpleComposition:{version:1,parts:{}}};delete value.simplePreset;return value;};row.cue=reset(row.cue);for(const q of row.lxq||[])q.cue=reset(q.cue);}
 return next;}
// Upgrade copies only. Rendering is owned by resolved cues, never recomposed here.
function isLegacyStandard(rig){return rig?.simpleLighting?.presetId===DEFAULT_PRESET_ID&&rig.simpleLighting.standardRigRevision==null&&[26,44,46].includes(rig.fixtures?.length)&&compatible(rig,rig.simpleLighting.stage,rig.simpleLighting.venueType);}
function upgradeStandardRig(before){
 const next=standardRig(before.simpleLighting.stage,before.simpleLighting.venueType),old=new Map(before.fixtures.map(f=>[f.id,f]));
 next.fixtures=next.fixtures.map(f=>{
  const source=old.get(f.id);if(!source)return f;
  const kept=clone(source);
  if(f.id==='parts-cyc-top'&&kept.no===22)kept.no=24;
  if(source.simpleRole==='moving-effect')kept.simpleRole='front';
  if(source.simpleRole==='front-light'){kept.kind='moving';kept.fixtureType='moving-wash';kept.beamDeg=50;delete kept.cueColor;delete kept.fixedSetup;}
  return kept;
 });
 // Custom numbers on retained fixtures win; assign additions an actually free number.
 const used=new Set(next.fixtures.filter(f=>old.has(f.id)).map(f=>f.no));
 for(const f of next.fixtures.filter(f=>!old.has(f.id))){if(used.has(f.no)){let n=1;while(used.has(n))n++;f.no=n;}used.add(f.no);}
 const upgraded={...clone(before),fixtures:next.fixtures,simpleLighting:{...clone(before.simpleLighting),standardRigRevision:STANDARD_RIG_REVISION}};
 return root.GAMMA_LIGHT_MODEL.positionNames.withProscenium(upgraded,true);
}
function upgradeStandardCue(cue,before,after,report){
 if(!cue)return;
 const gone=before.fixtures.filter(f=>!after.fixtures.some(n=>n.id===f.id)).map(f=>f.id),removed=new Set(gone);
 const sourceParts=clone(cue.simpleComposition?.parts||{}),affected=new Set(),mappedSources=new Map();
 for(const f of before.fixtures){
  const light=cue.lights?.[f.id];
  if(f.simpleRole==='uv'&&E.isLit(light))report.uvCues++;
  if(['parts-floor-shimote','parts-floor-kamite'].includes(f.id)&&E.isLit(light))report.sideFloorCues++;
  if(f.simpleRole==='front-light'&&light){
   light.path=clone(f.fixedSetup?.path||light.path||{kind:'still',a:{u:f.mount.u,v:.6,hM:1}});
   light.surface=f.fixedSetup?.surface||light.surface;light.beamDeg=50;delete light.beamDegTo;
   affected.add('front');
  }
  if(f.simpleRole==='moving-effect'&&(light||sourceParts['effect:'+f.id]))affected.add('truss:simple-truss-front');
  if(f.simpleRole==='flash'&&light){
   const target='parts-moving-'+f.id.at(-1),existing=cue.lights[target];
   if(E.isLit(existing)||E.isLit(sourceParts['effect:'+target]?.gainBase?.[target])){if(E.isLit(light)||E.isLit(sourceParts['effect:'+f.id]?.gainBase?.[f.id]))report.flashConflicts++;}
   else{cue.lights[target]={...clone(light),path:clone(f.fixedSetup?.path||light.path),surface:f.fixedSetup?.surface||light.surface,beamDeg:16};delete cue.lights[target].beamDegTo;mappedSources.set(target,f.id);if(E.isLit(light))report.flashCues++;}
   affected.add('truss:simple-truss-front');
  }
 }
 for(const group of cue.groups||[])group.members=[...new Set(group.members.map(id=>[...mappedSources].find(([,source])=>source===id)?.[0]||id))];
 root.GAMMA_LIGHT_MODEL.removeFixtureReferences({cue},gone);
 const meta=cue.simpleComposition?.version===1?cue.simpleComposition.parts:null;
 if(meta){
  for(const [id,value]of Object.entries(meta)){
   const oldPart=parts(before).find(p=>p.id===id);
   if(oldPart&&oldPart.fixtureIds.every(fid=>removed.has(fid))||id.startsWith('effect:parts-moving-')){delete meta[id];continue;}
   if(value.disabledFixtureIds)value.disabledFixtureIds=value.disabledFixtureIds.filter(fid=>!removed.has(fid));
   for(const field of ['generated','gainBase','gainApplied'])if(value[field])for(const fid of gone)delete value[field][fid];
  }
  for(const id of affected){
   const p=parts(after).find(p=>p.id===id);if(!p)continue;
   const generated=Object.fromEntries(p.fixtureIds.filter(fid=>cue.lights?.[fid]).map(fid=>[fid,clone(cue.lights[fid])]));
   const value={...(meta[id]||{}),patternId:'custom',level:100,detailAdjusted:true,generated};
   // Preserve each old layer's ON snapshot even when several layers become one position.
   const base={};let hadBase=false;
   for(const fid of p.fixtureIds){
    const sourceId=mappedSources.get(fid)||fid,oldPart=parts(before).find(p=>p.fixtureIds.includes(sourceId)),snapshot=sourceParts[oldPart?.id]?.gainBase?.[sourceId];
    if(snapshot){hadBase=true;base[fid]=clone(snapshot);if(id==='front'||mappedSources.has(fid)){const f=before.fixtures.find(f=>f.id===sourceId);base[fid].path=clone(f.fixedSetup?.path||base[fid].path);base[fid].beamDeg=id==='front'?50:16;delete base[fid].beamDegTo;}}
    else if(generated[fid])base[fid]=clone(generated[fid]);
   }
   delete value.gainBase;delete value.gainApplied;delete value.gainReference;
   if(hadBase){value.gainBase=base;value.gainApplied=clone(generated);value.gainReference=100;}
   meta[id]=value;
  }
 }
}
function upgradeStandardProject(project,{draftExists=false}={}){
 if(draftExists||!root.GAMMA_LIGHT_MODEL.supportedDesign(project?.lightingDesign)||!isLegacyStandard(project?.lightingDesign?.rig))return null;
 const next=clone(project),report={uvCues:0,sideFloorCues:0,flashCues:0,flashConflicts:0,designs:0};
 const upgradeDesign=design=>{
  if(!root.GAMMA_LIGHT_MODEL.supportedDesign(design))return;
  if(isLegacyStandard(design?.rig)){
   const before=design.rig,after=upgradeStandardRig(before),gone=before.fixtures.filter(f=>!after.fixtures.some(n=>n.id===f.id)).map(f=>f.id);
   for(const row of [...(design.scenes||[]),...(design.archivedScenes||[])])for(const cue of [row.cue,...(row.lxq||[]).map(q=>q.cue)])upgradeStandardCue(cue,before,after,report);
   for(const group of design.fixtureGroups||[])group.members=[...new Set(group.members.map(id=>/^parts-flash-[01]$/.test(id)?id.replace('flash','moving'):id).filter(id=>!gone.includes(id)))];
   design.rig=after;report.designs++;
  }
  for(const plan of design?.plans||[])if(plan.design)upgradeDesign(plan.design);
 };
 const before=next.lightingDesign.rig;upgradeDesign(next.lightingDesign);
 for(const row of next.scenes||[])for(const item of row.sceneAlternatives?.items||[]){const native=item.lighting?.native;if(native)for(const cue of [native.cue,...(native.lxq||[]).map(q=>q.cue)])upgradeStandardCue(cue,before,next.lightingDesign.rig,report);}
 root.GAMMA_LIGHT_MODEL.validate(next.lightingDesign);
 return {project:next,report};
}
const UPGRADE_NOTICE='標準セットを新しい版へ更新しました。元の版は控えとして残っています。UVと旧転がしの下手・上手は消灯し、ストロボはスポットの点滅へ、前明かりはムービングへ変わりました。ストロボと同じ位置のスポットを使用中だったキューはスポットを優先しました。変更したレイヤーは詳細で確認してください。';
const upgradingHosts=new WeakSet();
async function upgradeOpenedShow(host,draftExists,notify){
 const context=host.context();
 if(!root.GAMMA_LIGHT_MODEL.supportedDesign(context.design)||upgradingHosts.has(host)||context.readOnly||draftExists||context.draftRecoveryUnavailable||Object.keys(context.draftRecords||{}).length||host.recoveryDrafts?.().length||!isLegacyStandard(context.design?.rig))return false;
 // The host owns storage, identity guards and the existing version-copy transaction.
 upgradingHosts.add(host);
 try{await host.beginSimpleCopy(context.design,context.basis,{standardRigUpgrade:true});notify(UPGRADE_NOTICE);return true;}
 finally{upgradingHosts.delete(host);}
}
root.GAMMA_PART_LIGHTING=Object.freeze({mainDirections,mainDirection,mainFactor,setMainDirection,ROUND_PRESET_ID,ROUND_RIG_REVISION,roundNames,isRoundRig,createRoundRig,centerClearance,designVersionForRig,hasRemovedReferences,DEFAULT_PRESET_ID,STANDARD_RIG_REVISION,NEW_SPOT_POSITIONS,SIDE_HIGH_POSITIONS,isLegacyStandard,upgradeStandardProject,upgradeOpenedShow,UPGRADE_NOTICE,patternDescriptions,searchlightDescriptions,searchlightForms,isSearchlight,searchlightFixtures,searchlightDims,searchlightHasAudience,canUseSimple,rebuildRig,resolveFollowCue,drawLaserType,presets,presetChoices,patterns,availableParts,createRig,compatible,parts,defaults,compose,migrateLegacy,sideIds,eligibleFixtures,countedFixtures,lampCountChoices,displayedCount,displayedSpread,spreadControl,spreadFixtures,adjust,detailAdjusted,setDetailedFixtureEnabled,withRig,gain,setEnabled,targetStatus,assessStage,areas,displayOptions,supportsArea,supportsCross,areaChoices,fixtureStates,savedFixtureIds});
})(typeof window==='undefined'?globalThis:window);
