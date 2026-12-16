(function(root) {
  'use strict';

  const text = Object.freeze({
    title:'配った物との差',
    latest:'最新',
    changed:'差あり',
    checking:'確認中',
    unavailable:'確認できません',
    cached:'確認できません（最後に確認 {time}）',
    revoked:'失効',
    expired:'期限切れ',
    unpublished:'まだ渡していない',
    published:'公開済み',
    rowCount:'{scene} の {count} 行',
    version:'渡した版 {version}・{date}',
    content:'内容: {scenes}',
    timing:'時刻のずれ: {scenes}',
    onwards:'{scene} 以降',
    drawing:'図: {scenes}',
    cues:'キュー: {scenes}',
    other:'その他: {scenes}',
    language:'公開時と表示言語が違うため、差は出せません。',
    list:'一覧',
    close:'閉じる',
    q:'部署Qリンク',
    distribution:'進行表の配布',
    study:'演者リンク',
    performers:'演者全員',
    limit:'6版目です。ショーの複製で続けてください。',
    items:'変更 {count} 項目',
    paper:'紙・PDF・CSVの配布は記録されません。',
    republish:'{name}のQを公開し直す',
    updateStudy:'演者リンクを更新',
    openDistribution:'進行表の配布を開く',
    adopted:'{scene}を{plan}にしました。元に戻す操作で戻せます。',
    summary:'配った物との差: {materials}',
    scope:'この案だけ: {fields}。全案共通: {common}など。',
    sceneSettings:'シーンの設定',
    lighting:'照明デザイン',
    sceneCues:'シーン相対のキュー',
    unchecked:'未確認',
    currentPlan:'{scene}の採用案は{plan}です。',
    positionChanges:'立ち位置・出ハケの変更 {count}人',
    noItemChanges:'通常項目は差なし',
    positionsIncomparable:'立ち位置・出ハケは比較不可',
    positionsUnchecked:'立ち位置・出ハケは未確認',
    previousPositionsMissing:'前の配布版には立ち位置の記録がないため比べられません',
  });

  function list(rows, {readOnly = false} = {}) {
    return rows.map(row => ({
      ...row,
      canAct:!readOnly && !row.disabled && typeof row.action === 'function'
        && (['latest','changed','unpublished','published','unchecked','language'].includes(row.state)
          || row.state === 'unavailable' && Boolean(row.positionStatus)),
    }));
  }

  function runOfShowRows(document, numbers, distribution, targets) {
    const history = document.distributions || {releases:[]};
    const {releases} = history;
    const recipients = targets || [...new Set(releases.flatMap(release => release.targets))];
    const limit = releases.length >= distribution.MAX_RELEASES;
    const previousByTarget = new Map(recipients.map(target => [
      target, releases.findLast(release => release.targets.includes(target)),
    ]));
    const comparisons = new Map();
    for (const includeNotes of [false,true]) {
      const selected = recipients.filter(target => Boolean(previousByTarget.get(target)?.includeNotes) === includeNotes);
      if (!selected.length) continue;
      const draft = {id:null, targets:selected, includeNotes, document};
      for (const row of distribution.recipientComparisons(history,draft)) comparisons.set(row.target,row);
    }
    const sceneByItem = new Map(document.items.map(item => [item.id,item.sceneId]));
    return recipients.map(target => {
      const {previous, changes, positionChanges = [], positionsUnavailable} = comparisons.get(target);
      let positionStatus = null;
      if (positionsUnavailable || previous && previous.document.positions === undefined) positionStatus = 'previous-missing';
      else if (previous && document.positions === undefined) positionStatus = 'unchecked';
      let state = 'unpublished';
      if (previous) {
        if (changes.length || positionChanges.length) state = 'changed';
        else state = positionStatus ? 'unavailable' : 'latest';
      }
      const previousScenes = new Map(previous?.document.items.map(item => [item.id,item.sceneId]));
      return {
        id:'distribution:'+target, material:text.distribution, target,
        state, positionStatus, positionChanges,
        version:previous?.label, date:previous?.createdAt,
        reply:previous && distribution.status(previous,target).label,
        changes:changes?.map(change => ({
          ...change, scene:numbers.get(sceneByItem.get(change.id) || previousScenes.get(change.id)),
        })),
        limit, disabled:limit,
      };
    });
  }

  const sceneNumber = value => /^\s*(\d+(?:-\d+)*)(?:\s|$)/.exec(value)?.[1] || value;

  function qRows(sheet) {
    const time = sheet.columns.findIndex(column => column.key === 'timecode');
    const order = sheet.columns.map(({key},index) => ({key,index}))
      .filter(column => column.key !== 'timecode').sort((a,b) => a.key.localeCompare(b.key));
    const scenes = new Map();
    for (const row of sheet.rows) {
      const scene = sceneNumber(row[0]);
      if (!scenes.has(scene)) scenes.set(scene,[]);
      const content = JSON.stringify(order.map(({key,index}) => [key,row[index]]));
      const timecode = row[time] || '';
      scenes.get(scene).push({content,timecode,pair:JSON.stringify([timecode,content])});
    }
    return scenes;
  }

  function differenceCount(before, after) {
    const counts = new Map();
    for (const value of before) counts.set(value,(counts.get(value) || 0)+1);
    let added = 0;
    for (const value of after) {
      const remaining = counts.get(value);
      if (remaining) counts.set(value,remaining-1);
      else added++;
    }
    return Math.max(added, added+before.length-after.length);
  }

  function compareQ(before, after) {
    if (!before || !after) return {state:'unavailable',content:[],timing:[]};
    if (before.language !== after.language) return {state:'language',content:[],timing:[]};
    const old = qRows(before), current = qRows(after), content = [], timing = [];
    const scenes = [...new Set([...old.keys(),...current.keys()])].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
    for (const scene of scenes) {
      const previous = old.get(scene) || [], next = current.get(scene) || [];
      const edits = differenceCount(previous.map(row => row.content), next.map(row => row.content));
      // With the same instructions, compare their time assignments independently of reading order.
      const reassigned = !edits && differenceCount(previous.map(row => row.pair), next.map(row => row.pair)) > 0;
      const count = edits || next.filter((row,index) => reassigned
        ? row.content !== previous[index].content : row.pair !== previous[index].pair).length;
      if (count) content.push({scene,count});
      if (reassigned || previous.length && next.length && differenceCount(
        previous.map(row => row.timecode).filter(Boolean), next.map(row => row.timecode).filter(Boolean),
      )) timing.push(scene);
    }
    const currentTimes=scenes.filter(scene=>current.get(scene)?.some(row => row.timecode));
    const timingTail=timing.length > 1 && timing.length <= currentTimes.length
      && currentTimes.slice(-timing.length).every((scene,index)=>scene===timing[index])
      ? timing[0] : null;
    return {state:content.length || timing.length ? 'changed' : 'latest',content,timing,timingTail};
  }

  function linkState(link, now = Date.now()) {
    if (link.revokedAt) return 'revoked';
    if (link.expiresAt && Date.parse(link.expiresAt) <= now) return 'expired';
    return null;
  }

  function readFailure(error) {
    if (error.message === 'link-expired') return 'expired';
    if (error.message === 'link-revoked') return 'revoked';
    return 'unavailable';
  }

  // The distribution list also compares scene fields outside the reader's saved keys.
  function studySceneSummary({project}, numbers) {
    const lightRows=project.lightingDesign?.scenes;
    const lighting=new Map(Array.isArray(lightRows) ? lightRows.filter(row=>row?.id).map(row=>[row.id,row]) : []);
    const summaries=new Map();
    for (const [order,scene] of project.scenes.entries()) {
      if (scene.kind!=='scene') continue;
      const pieces=Array.isArray(scene.pieces) ? scene.pieces : [];
      const cueSheets=Object.fromEntries(pieces.filter(piece=>piece?.cueSheet)
        .map(piece=>[piece.id,piece.cueSheet]));
      const light=lighting.get(scene.id);
      const summary={title:scene.title,number:numbers.get(scene.id),order,note:scene.note,beat:scene.beat,
        cueSheets,cue:light?.cue,entry:light?.entry};
      summaries.set(scene.id,JSON.stringify(summary,(_key,value)=>
        value && typeof value==='object' && !Array.isArray(value)
          ? Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]])) : value));
    }
    return Object.fromEntries(summaries);
  }

  function compareStudy(before, after, numbers, previousNumbers = {}) {
    const changed = (older = {}, newer = {}) => [...new Set([...Object.keys(older),...Object.keys(newer)])]
      .filter(id => older[id] !== newer[id])
      .map(id => numbers.get(id) || previousNumbers[id] || id);
    const drawing=changed(before.drawing,after.drawing), cues=changed(before.cues,after.cues);
    const other=changed(before.other,after.other);
    return {state:drawing.length || cues.length || other.length ? 'changed' : 'latest',drawing,cues,other};
  }

  function planScope(planCount, fields) {
    if (planCount < 2) return null;
    const scope = Object.fromEntries(['script','audio','venue','sectionCue'].map(key => [key,'common']));
    for (const field of [...fields,'lighting','sceneCue']) scope[field]='plan';
    return scope;
  }

  const api = Object.freeze({text, list, runOfShowRows, compareQ, studySceneSummary, compareStudy, linkState, readFailure, planScope});
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.STAGE_DISTRIBUTION_DIFFERENCES = api;
})(globalThis);
