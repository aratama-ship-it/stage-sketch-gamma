/* Scene alternatives: flat scene fields are the working view. Every persistence
 * boundary captures it, then derives the flat adopted projection. Only items
 * are authoritative in an alternatives document. No editor view is serialized. */
(function (root) {
  'use strict';
  const legacyFields = Object.freeze(['note','background','pieces','notes','strokes','arrows','photo','screenTexts','beat','rehearsal','transitionNote','audioTrackId','formationLink','lightingIntent','blackout','stashed']);
  const effectFields = Object.freeze(['lowFog','effects','idleAreas']);
  const fields = Object.freeze([...legacyFields, ...effectFields]);
  const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const rowsOf = value => Array.isArray(value) ? value : [];
  const views = new WeakMap();
  const fail = () => { throw new Error('シーンの案を読み取れません。元の保存データを保持して処理を止めました。'); };
  // Explicit null records a cleared optional field; absence means an older document.
  const content = scene => Object.fromEntries(fields.filter(key => scene[key] !== undefined || effectFields.includes(key))
    .map(key => [key, scene[key] === undefined ? null : clone(scene[key])]));
  const effectProjection = scene => signature(JSON.stringify(effectFields.map(key => scene[key] === undefined ? null : scene[key])));
  function validate(scene) {
    const data = scene.sceneAlternatives;
    if (data === undefined) return null;
    if (!record(data) || data.version !== 1 || !Array.isArray(data.items) || !data.items.length || data.items.length > 26) fail();
    const ids = new Set();
    for (const item of data.items) {
      if (!record(item) || typeof item.id !== 'string' || !item.id || ids.has(item.id) || !record(item.content)
          || !Array.isArray(item.content.pieces) || !Array.isArray(item.cues) || !record(item.lighting)
          || typeof item.label !== 'string') fail();
      ids.add(item.id);
    }
    if (!ids.has(data.adoptedId)) fail();
    return data;
  }
  function inheritEffects(scene, data) {
    // Older clients stored these settings on the flat scene, shared by every plan.
    // Seed missing values once, after validation; explicit clears stay untouched.
    for (const item of data.items) for (const key of effectFields) {
      if (!Object.prototype.hasOwnProperty.call(item.content, key))
        item.content[key] = scene[key] === undefined ? null : clone(scene[key]);
    }
  }
  function removeCopiedAssistMarks(data) {
    const pairs = new Map(data.items.map(item => [item.id, item.assistPair]));
    for (const item of data.items) {
      // The seed was created only for the original A plan of a flat scene.
      if (item.assistPairSeed && item.label !== 'A案') delete item.assistPairSeed;
      const source = pairs.get(item.basedOnId);
      if (item.assistPair && source && source.id === item.assistPair.id
          && source.option === item.assistPair.option) delete item.assistPair;
    }
  }
  function current(scene) { const data = validate(scene); if (data) inheritEffects(scene, data); return data && data.items.find(item => item.id === (views.get(scene) || data.adoptedId)); }
  function lightPlanSceneId(plan, sceneId) {
    const binding = rowsOf(plan.sceneBindings).find(item => item?.hostSceneId === sceneId);
    return binding?.designSceneId || sceneId;
  }
  function lights(project, sceneId) {
    const out = [];
    const native = project.lightingDesign;
    if(native?.format==="shosai.light-design" && ![1,2,3,4].includes(native.version))return out;
    const row = rowsOf(native?.scenes).find(item => item?.id === sceneId);
    if (row) out.push({ key: 'native', row });
    for (const plan of rowsOf(native?.plans).filter(Boolean)) {
      const row = rowsOf(plan.design?.scenes).find(item => item?.id === lightPlanSceneId(plan, sceneId));
      if (row) out.push({ key: 'plan:' + plan.id, row, plan });
    }
    return out;
  }
  function captureScene(project, scene) {
    const item = current(scene);
    if (!item) return;
    item.content = { ...item.content, ...content(scene) };
    item.cues = clone((project.cues || []).filter(cue => cue.sceneId === scene.id && !cue.sectionId));
    // New lighting plans inherit their current scene once. Rig and plan selection stay shared.
    for (const { key, row } of lights(project, scene.id)) item.lighting[key] = clone(row);
  }
  function capture(project) { for (const scene of project.scenes || []) captureScene(project, scene); return project; }
  const cueOwner = cue => cue?.sectionId ? null : cue?.sceneId || null;
  const cueCopies = (rows, id) => rowsOf(rows).filter(row => row?.id === id);
  const sameJson = (_, value) => record(value)
    ? Object.fromEntries(Object.keys(value).sort().map(name => [name, value[name]])) : value;

  function alternativeLightOrdinal(project, scene, item, cueId, cuePresentations) {
    const alternative = {
      ...project,
      scenes: project.scenes.map(row => row === scene ? { ...row, ...item.content } : row),
      cues: project.cues.filter(cue => cueOwner(cue) !== scene.id).concat(item.cues),
    };
    return cuePresentations(alternative).find(cue => cue.id === cueId)?.ordinal;
  }

  // The flat rows are authoritative for the displayed plans, including unsaved edits.
  // Plan the move before touching either the flat rows or any of the stored copies.
  function planCueMove(project, before, after, {
    lxId = before.lxId, lightSceneId = cueOwner(after), cuePresentations, confirmed,
  } = {}) {
    const from = cueOwner(before), to = cueOwner(after);
    if (from === to) return null;
    const scene = id => project.scenes.find(row => row.id === id);
    const source = scene(from), target = scene(to), lightTarget = scene(lightSceneId);
    const visible = row => views.get(row) || row?.sceneAlternatives?.adoptedId;
    const hidden = row => rowsOf(row?.sceneAlternatives?.items).filter(item => item.id !== visible(row));
    const nativeAndPlans = lxId && from ? lights(project, from) : [];
    const sourceLights = Object.fromEntries(nativeAndPlans.map(({ key, row }) => [key, cueCopies(row.lxq, lxId)]));
    const sourceCopies = hidden(source).map(item => {
      const cues = cueCopies(item.cues, before.id);
      const ids = new Set([lxId, ...cues.map(cue => cue.lxId)].filter(Boolean));
      const entries = Object.entries(item.lighting);
      const ordinal = before.cueType === 'light' && cuePresentations && cues.some(cue => !cue.lxId)
        && entries.some(([, row]) => row?.lxq?.length)
        ? alternativeLightOrdinal(project, source, item, before.id, cuePresentations) : null;
      const lighting = Object.fromEntries(entries.map(([key, row]) => {
        const lxq = rowsOf(row?.lxq);
        const linked = lxq.filter(q => ids.has(q.id));
        if (ordinal && (key === 'native' || !linked.length)) {
          const inferred = [...lxq].sort((a, b) => (Number(a.seq) || 0) - (Number(b.seq) || 0))[ordinal - 1];
          return [key, inferred ? [inferred] : []];
        }
        return [key, linked];
      }));
      return { item, cues, lighting };
    });
    const different = sourceCopies.some(({ cues, lighting, item }) =>
      cues.some(cue => JSON.stringify(cue, sameJson) !== JSON.stringify(before, sameJson)) ||
      Object.keys({ ...sourceLights, ...lighting }).some(key =>
        // A plan added since this alternative was last viewed inherits the flat lighting row.
        (cues.length || lighting[key]?.length) && item.lighting[key] &&
        JSON.stringify(lighting[key] || [], sameJson) !== JSON.stringify(sourceLights[key] || [], sameJson)));
    const targetCopies = hidden(target).map(item => ({ item, cues: cueCopies(item.cues, before.id) }))
      .filter(({ cues }) => cues.length);
    if (different || targetCopies.some(({ cues }) => cues.some(cue =>
      JSON.stringify(cue, sameJson) !== JSON.stringify(after, sameJson)))) {
      const token = signature(JSON.stringify([project.id, before, after, lightSceneId, sourceLights,
        sourceCopies.map(({ item, cues, lighting }) => [item.id, cues, lighting]),
        targetCopies.map(({ item, cues }) => [item.id, cues])], sameJson));
      if (confirmed !== token) return { moveConfirmation: { sceneId: lightSceneId || to, token } };
    }

    return {
      apply(moved) {
        for (const { item, lighting } of sourceCopies) {
          item.cues = item.cues.filter(cue => cue.id !== before.id);
          for (const [key, linked] of Object.entries(lighting)) {
            if (linked.length) item.lighting[key].lxq = item.lighting[key].lxq.filter(q => !linked.includes(q));
          }
        }
        for (const item of hidden(target)) {
          item.cues = item.cues.filter(cue => cue.id !== before.id).concat(clone(moved));
        }
        // Native lighting is already synchronized by the caller. Carry the LX
        // through the other registered plans too, by their existing bindings.
        if (moved.lxId && lightTarget) {
          if (from && from !== lightSceneId) for (const { key, row, plan } of lights(project, from)) {
            const movedLights = sourceLights[key];
            if (!plan || !movedLights?.length) continue;
            const id = lightPlanSceneId(plan, lightSceneId);
            let destination = plan.design.scenes.find(row => row.id === id);
            if (!destination) {
              destination = { id, name: lightTarget.title, cue: { lights: {}, groups: [] }, lxq: [] };
              plan.design.scenes.push(destination);
            }
            if (row === destination) continue;
            const ids = new Set(movedLights.map(q => q.id));
            row.lxq = row.lxq.filter(q => !ids.has(q.id));
            destination.lxq = rowsOf(destination.lxq).filter(q => !ids.has(q.id)).concat(clone(movedLights));
          }
          for (const { key, row } of lights(project, lightSceneId)) {
            const movedLights = cueCopies(row.lxq, moved.lxId);
            if (!movedLights.length) continue;
            for (const item of hidden(lightTarget)) {
              const copy = item.lighting[key] ||= clone(row);
              // A duplicated scene can share an LX ID while its hidden plan has its own lighting.
              if (cueCopies(copy.lxq, moved.lxId).length) continue;
              copy.lxq = rowsOf(copy.lxq).concat(clone(movedLights));
            }
          }
        }
        if (to) for (const line of rowsOf(project.script?.lines)) {
          if (line.cueId === before.id) line.sceneId = to;
        }
        if (source?.sceneAlternatives) captureScene(project, source);
        if (target?.sceneAlternatives) captureScene(project, target);
        if (lightTarget?.sceneAlternatives && lightTarget !== source && lightTarget !== target)
          captureScene(project, lightTarget);
      },
    };
  }

  function duplicateCueIds(project) {
    const duplicates = new Set(), flat = new Set(), possibleOwners = new Map();
    const check = (rows, key, seen, owner = null) => {
      for (const { id } of rowsOf(rows).filter(row => typeof row?.id === 'string' && row.id)) {
        const name = key + ':' + id;
        if (seen.has(name)) duplicates.add(name);
        seen.add(name);
        if (owner === null) continue;
        if (possibleOwners.has(name) && possibleOwners.get(name) !== owner) duplicates.add(name);
        possibleOwners.set(name, owner);
      }
    };
    const scenes = rowsOf(project?.scenes).filter(row => row?.kind === 'scene');
    const designs = [['native', project?.lightingDesign],
      ...rowsOf(project?.lightingDesign?.plans).map(plan => ['plan:' + plan?.id, plan?.design])];
    check(project?.cues, 'cue', flat);
    for (const [key, design] of designs) for (const row of rowsOf(design?.scenes)) check(row?.lxq, key, flat);

    // Two plans of the same scene are mutually exclusive. Plans of different
    // scenes may be displayed together, as may any plan and the shared cues.
    const sceneLights = scenes.map(scene => [scene, lights(project, scene.id)]);
    for (const [key, design] of designs) for (const row of rowsOf(design?.scenes)) {
      if (!sceneLights.some(([, entries]) => entries.some(entry => entry.key === key && entry.row === row)))
        check(row?.lxq, key, new Set(), '');
    }
    const sceneIds = new Set(scenes.map(scene => scene.id));
    const marks = rowsOf(project?.cues);
    check(marks.filter(cue => !sceneIds.has(cueOwner(cue))), 'cue', new Set(), '');
    for (const [scene, entries] of sceneLights) {
      const checkProjection = item => {
        const seen = new Set();
        check(item ? item.cues : marks.filter(cue => cueOwner(cue) === scene.id), 'cue', seen, scene.id);
        for (const { key, row } of entries) check((item?.lighting?.[key] || row).lxq, key, seen, scene.id);
        for (const [key, row] of Object.entries(item?.lighting || {})) {
          if (!entries.some(entry => entry.key === key)) check(row?.lxq, key, seen, scene.id);
        }
      };
      checkProjection(null);
      for (const item of rowsOf(scene.sceneAlternatives?.items)) checkProjection(item);
    }
    return [...duplicates].sort();
  }
  function projectionValue(project, scene, item = null) {
    const values = item ? item.content : content(scene);
    return JSON.stringify([
      // Keep the original projection signature readable by previous clients.
      legacyFields.map(key => values[key] === undefined ? null : values[key]),
      item ? item.cues : (project.cues || []).filter(cue => cue.sceneId === scene.id && !cue.sectionId),
      lights(project, scene.id).map(({key,row}) => item ? (item.lighting[key] || null) : row),
    ]);
  }
  function signature(value) {
    // Two independent 32-bit accumulators make an accidental mismatch collision negligible.
    let a = 0x811c9dc5, b = 0x85ebca6b;
    for (let i = 0; i < value.length; i++) {
      const c = value.charCodeAt(i);
      a = Math.imul(a ^ c, 0x01000193);
      b = Math.imul(b ^ c, 0x27d4eb2d);
    }
    return `v1:${value.length.toString(36)}:${(a>>>0).toString(16)}:${(b>>>0).toString(16)}`;
  }
  function legacySharedSignature(project) {
    const shared = clone(project);
    delete shared.scenes; delete shared.activeSceneId; delete shared.cues; delete shared.lightingDesign;
    const sectionCues = (project.cues || []).filter(cue => !cue.sceneId || cue.sectionId);
    const lighting = clone(project.lightingDesign || null);
    if (lighting) {
      delete lighting.scenes;
      for (const plan of lighting.plans || []) if (plan.design) delete plan.design.scenes;
    }
    return signature(JSON.stringify([shared, sectionCues, lighting]));
  }
  function legacyBaseline(project, rawText) {
    return {
      version: 1, sourceHash: rawText === null ? null : signature(rawText),
      projectId: project.id, shared: legacySharedSignature(project),
      scenes: Object.fromEntries((project.scenes || []).filter(row => row.kind === 'scene')
        .map(scene => [scene.id, signature(projectionValue(project, scene))])),
      effectScenes: Object.fromEntries((project.scenes || []).filter(row => row.kind === 'scene')
        .map(scene => [scene.id, effectProjection(scene)])),
      sections: Object.fromEntries((project.scenes || []).filter(row => row.kind === 'section')
        .map(row => [row.id, signature(JSON.stringify({...row,timelineDurationSeconds:null}))])),
    };
  }
  function reconcileLegacy(project, legacyProject, baseline) {
    const modern = baseline?.modern;
    if (!baseline || baseline.version !== 1 || !modern || !legacyProject || legacyProject.id !== project.id
        || legacySharedSignature(legacyProject) !== modern.shared) return false;
    const sections = (legacyProject.scenes || []).filter(row => row.kind === 'section');
    if (sections.length !== Object.keys(modern.sections).length ||
        sections.some(row => modern.sections[row.id] !== signature(JSON.stringify({...row,timelineDurationSeconds:null})))) return false;
    const oldScenes = (legacyProject.scenes || []).filter(row => row.kind === 'scene');
    if (oldScenes.length !== Object.keys(modern.scenes).length || oldScenes.some(row => !modern.scenes[row.id])) return false;
    // A baseline from before per-plan effects has no safe reference for merging their edits.
    if (!modern.effectScenes && oldScenes.some(row => {
      const target = project.scenes?.find(scene => scene.id === row.id);
      return !target || effectProjection(row) !== effectProjection(target);
    })) return false;
    const changes = [];
    for (const oldScene of oldScenes) {
      const oldSignature = signature(projectionValue(legacyProject, oldScene));
      const effectsChanged = modern.effectScenes && modern.effectScenes[oldScene.id] !== effectProjection(oldScene);
      if (modern.scenes[oldScene.id] === oldSignature && !effectsChanged) continue;
      const target = (project.scenes || []).find(row => row.id === oldScene.id && row.kind === 'scene');
      if (!target || signature(projectionValue(project, target)) !== modern.scenes[oldScene.id]) return false;
      if (modern.effectScenes && modern.effectScenes[oldScene.id] !== effectProjection(target)) return false;
      changes.push([oldScene, target]);
    }
    for (const [oldScene, target] of changes) {
      const oldContent = content(oldScene);
      for (const key of fields) {
        if (oldContent[key] !== undefined) target[key] = clone(oldContent[key]);
      }
      project.cues = (project.cues || []).filter(cue => cue.sceneId !== oldScene.id || cue.sectionId)
        .concat(clone((legacyProject.cues || []).filter(cue => cue.sceneId === oldScene.id && !cue.sectionId)));
      const oldLights = new Map(lights(legacyProject, oldScene.id).map(({key,row}) => [key,row]));
      for (const {key,row} of lights(project, oldScene.id)) {
        if (!oldLights.has(key)) continue;
        const id=row.id,name=row.name;
        for (const prop of Object.keys(row)) delete row[prop];
        Object.assign(row,clone(oldLights.get(key)),{id,name});
      }
    }
    restore(project);
    return true;
  }
  function apply(project, scene, item) {
    for (const key of fields) { delete scene[key]; if (item.content[key] !== undefined && !(effectFields.includes(key) && item.content[key] === null)) scene[key] = clone(item.content[key]); }
    const cues = project.cues || [], isSceneCue = cue => cue.sceneId === scene.id && !cue.sectionId;
    // Creating a pair for a flat scene must preserve the shared projection, including cue order.
    if (!scene.sceneAlternatives.items.some(plan => plan.assistPairSeed)
        || JSON.stringify(cues.filter(isSceneCue),sameJson) !== JSON.stringify(item.cues,sameJson)) {
      project.cues = cues.filter(cue => !isSceneCue(cue)).concat(clone(item.cues));
    }
    for (const { key, row } of lights(project, scene.id)) {
      if (!item.lighting[key]) item.lighting[key] = clone(row);
      const id = row.id, name = row.name;
      for (const prop of Object.keys(row)) delete row[prop];
      Object.assign(row, clone(item.lighting[key]), { id, name });
    }
  }
  function view(project, scene, id) {
    const data = validate(scene), target = data?.items.find(item => item.id === id);
    if (!target) fail();
    captureScene(project, scene);
    apply(project, scene, target); views.set(scene, id);
    return target;
  }
  function adopted(project) {
    capture(project);
    for (const scene of project.scenes || []) {
      const data = validate(scene);
      if (data) { apply(project, scene, data.items.find(item => item.id === data.adoptedId)); views.delete(scene); }
    }
    return project;
  }
  function projectCopy(project, { presentation = false } = {}) {
    capture(project);
    const copy = clone(project);
    for (const scene of copy.scenes || []) {
      const data = validate(scene);
      if (!data) continue;
      const item = data.items.find(item => item.id === data.adoptedId);
      apply(copy, scene, item);
      data.projection = signature(projectionValue(copy, scene));
      data.effectProjection = effectProjection(scene);
      if (presentation) {
        if (!item.assistPairSeed) scene.adoptedSceneAlternativeLabel = item.label;
        delete scene.sceneAlternatives;
      }
    }
    return copy;
  }
  function restore(project, { reconcile = true } = {}) {
    (project.scenes || []).forEach(validate);
    for (const scene of project.scenes || []) {
      const data = validate(scene);
      if (!data) continue;
      inheritEffects(scene, data);
      removeCopiedAssistMarks(data);
      let adoptedItem = data.items.find(item => item.id === data.adoptedId);
      const flat = signature(projectionValue(project, scene));
      const expected = data.projection || signature(projectionValue(project, scene, adoptedItem));
      const effectsChanged = data.effectProjection !== undefined && data.effectProjection !== effectProjection(scene);
      if (reconcile && (flat !== expected || effectsChanged)) {
        // A previous client understands only flat scene fields. Keep its edits as
        // a new adopted plan and retain the previous adopted plan unchanged.
        if (data.items.length >= 26) fail();
        const used = new Set(data.items.map(item => item.label));
        const nextLabel = Array.from({length:26}, (_,i) => label(i)).find(name => !used.has(name));
        let serial = 1;
        while (data.items.some(item => item.id === `legacy-edit-${serial}`)) serial++;
        const recovered = { ...clone(adoptedItem), id: `legacy-edit-${serial}`,
          label: nextLabel, basedOnId: adoptedItem.id,
          description: '旧版で編集した内容', useWhen: '旧版から戻したとき' };
        delete recovered.assistPair;
        delete recovered.assistPairSeed;
        data.items.push(recovered);
        data.adoptedId = recovered.id;
        views.set(scene, recovered.id);
        captureScene(project, scene);
        adoptedItem = recovered;
      }
      apply(project, scene, adoptedItem);
      views.delete(scene);
      data.projection = signature(projectionValue(project, scene));
      data.effectProjection = effectProjection(scene);
    }
    return project;
  }
  function label(index) { return String.fromCharCode(65 + index) + '案'; }
  function displayLabel(name, language, text) {
    const match = /^([A-Z])案$/.exec(name);
    return match && language !== 'ja' ? text('案 {letter}').replace('{letter}', match[1]) : name;
  }
  function add(project, scene, idFactory) {
    capture(project);
    let data = validate(scene);
    if (!data) {
      const item = { id: idFactory(), label: 'A案', description: '', useWhen: '', content: content(scene), cues: [], lighting: {} };
      scene.sceneAlternatives = data = { version: 1, adoptedId: item.id, items: [item] };
      captureScene(project, scene);
    }
    if (data.items.length >= 26) throw new Error('1シーンに作れる案は26個までです。');
    const source = current(scene);
    const names = new Set(data.items.map(item => item.label));
    const nextLabel = Array.from({length:26}, (_,i) => label(i)).find(name => !names.has(name));
    const item = { ...clone(source), id: idFactory(), label: nextLabel, basedOnId: source.id, description: '', useWhen: '' };
    delete item.assistPair;
    delete item.assistPairSeed;
    // Shared script and music references follow the cue across alternatives.
    data.items.push(item); view(project, scene, item.id); return item;
  }
  function adopt(project, scene, id) { view(project, scene, id); scene.sceneAlternatives.adoptedId = id; }
  function remove(project, scene, id) {
    const data = validate(scene);
    if (!data || data.items.length <= 1 || id === data.adoptedId) throw new Error('採用中の案は削除できません。');
    if (current(scene)?.id === id) view(project, scene, data.adoptedId);
    data.items = data.items.filter(item => item.id !== id);
    data.items.forEach(item => { if (item.basedOnId === id) item.basedOnId = null; });
  }
  function seconds(item) { const r = item?.content?.rehearsal || {}; return Number(r.holdDurationSeconds || 0) + Number(r.transitionToNextSeconds || 0); }
  function movementNames(a, b, cast) {
    const paths = item => {
      const byCast = new Map();
      for (const p of item.content.pieces || []) {
        if (p.type !== 'performer' || !p.castId) continue;
        if (!byCast.has(p.castId)) byCast.set(p.castId, []);
        byCast.get(p.castId).push([p.u,p.v,p.route?.u,p.route?.v,p.route?.bu,p.route?.bv]);
      }
      for (const paths of byCast.values()) paths.sort();
      return byCast;
    };
    const before = paths(a), after = paths(b);
    return cast.filter(p => JSON.stringify(before.get(p.id)) !== JSON.stringify(after.get(p.id))).map(p => p.name).filter(Boolean);
  }
  function diff(a, b) {
    const rows = [];
    const labels = {pieces:'配置・姿勢・持ち物',note:'シーンのメモ',notes:'付箋',strokes:'ペン',arrows:'動線・矢印',background:'背景色',photo:'写真',screenTexts:'文字',beat:'演出内容',rehearsal:'時間・再生設定',transitionNote:'転換メモ',audioTrackId:'音楽',formationLink:'フォーメーション連携',lightingIntent:'照明の意図',blackout:'暗転',stashed:'舞台裏の配置',lowFog:'床を這う霧',effects:'特殊効果',idleAreas:'待機範囲'};
    for (const key of fields) if (JSON.stringify(a.content[key]) !== JSON.stringify(b.content[key])) rows.push(labels[key]);
    if (JSON.stringify(a.lighting) !== JSON.stringify(b.lighting)) rows.push('照明デザイン');
    if (JSON.stringify(a.cues.map(({id,...cue})=>cue)) !== JSON.stringify(b.cues.map(({id,...cue})=>cue))) rows.push('シーンのキュー');
    return rows;
  }
  function remapScene(scene, oldId, idFactory, { keepCueIds = false } = {}) {
    const data = validate(scene); if (!data) return;
    inheritEffects(scene, data);
    const ids = new Map(data.items.map(item => [item.id, idFactory()]));
    const cueIds = new Map();
    data.adoptedId = ids.get(data.adoptedId);
    for (const item of data.items) {
      item.id = ids.get(item.id); item.basedOnId = ids.get(item.basedOnId) || null;
      const pieceIds = new Map(item.content.pieces.map(piece => [piece.id, idFactory()]));
      for (const piece of item.content.pieces) {
        const old = piece.id; piece.id = pieceIds.get(old); piece.originId = piece.originId || old;
        for (const key of ['heldBy','mountedOn','parentId','supportId','mountOn','mountWith']) if (piece[key]) piece[key] = pieceIds.get(piece[key]) || piece[key];
      }
      for (const note of item.content.notes || []) { note.id = idFactory(); if (note.pieceId) note.pieceId = pieceIds.get(note.pieceId) || null; }
      for (const arrow of item.content.arrows || []) arrow.id = idFactory();
      for (const cue of item.cues) {
        if (keepCueIds !== true) {
          const oldCueId = cue.id;
          if (!cueIds.has(oldCueId)) cueIds.set(oldCueId, idFactory());
          cue.id = cueIds.get(oldCueId);
        }
        if (cue.sceneId === oldId) cue.sceneId = scene.id;
      }
      for (const light of Object.values(item.lighting)) if (light.id === oldId) light.id = scene.id;
    }
    const item = data.items.find(item => item.id === data.adoptedId);
    for (const key of fields) { delete scene[key]; if(item.content[key] !== undefined && !(effectFields.includes(key) && item.content[key] === null)) scene[key] = clone(item.content[key]); }
  }
  function transferViews(from, to) {
    for (const row of to.scenes || []) {
      const source = from.scenes?.find(item => item.id === row.id);
      if (source && views.has(source)) views.set(row, views.get(source));
    }
  }
  function allContents(project) {
    capture(project);
    return (project.scenes || []).flatMap(scene => [scene, ...(scene.sceneAlternatives?.items || [])
      .filter(item => item.id !== current(scene)?.id).map(item => item.content)]);
  }
  const api = Object.freeze({ allContents, transferViews, fields, clone, validate, content, current, capture, projectCopy, restore, adopted, view, add, adopt, remove, displayLabel, seconds, diff, movementNames, remapScene, legacyBaseline, reconcileLegacy, planCueMove, duplicateCueIds });
  root.STAGE_SCENE_ALTERNATIVES = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
