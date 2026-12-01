/* The editor and Worker hash the same published show projection. */
(function (root) {
  'use strict';
  const timeDomain = typeof require === 'function' ? require('./stage-time-domain.js') : root.STAGE_TIME_DOMAIN;
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

  async function readerDigest(value) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  }

  // The tag keeps the existing 64-hex context format readable by local and synced notebooks.
  const STUDY_DRAWING_KEY_PREFIX = 'd2f7a48ce19b0365';

  async function studySceneKeys(doc, { cues = false } = {}) {
    const canonical = value => Array.isArray(value) ? value.map(canonical) : isObject(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
    const list = value => Array.isArray(value) ? value : [];
    const { project } = doc;
    const indexed = rows => new Map(list(rows).filter(isObject).map(row => [row.id, row]));
    const grouped = (rows, sceneOf = row => row.sceneId) => {
      const groups = new Map();
      for (const row of list(rows).filter(isObject)) {
        const id = sceneOf(row);
        if (!id) continue;
        if (!groups.has(id)) groups.set(id, []);
        groups.get(id).push(row);
      }
      return groups;
    };
    const cast = indexed(project.cast), sets = indexed(project.sets), tracks = indexed(project.audioTracks);
    const lighting = indexed(project.lightingDesign?.scenes);
    const models = indexed(doc.setModels?.models ?? doc.setModels);
    const notesAndLocks = row => {
      if (!row) return;
      const { note, locked, ...drawing } = row;
      return drawing;
    };
    let domain;
    if (cues && list(project.cues).some(cue => cue?.sectionId)) {
      try { domain = timeDomain.resolve(project); } catch { /* Older or incomplete timeline settings. */ }
    }
    const sceneOf = cue => {
      if (domain && cue.sectionId) {
        try {
          const position = timeDomain.cuePosition(domain, cue);
          if (position) return position.sceneId;
        } catch { /* Keep a saved anchor if the timeline cannot place this cue. */ }
      }
      return cue.sceneId || project.timecode?.cueAnchors?.[cue.id]?.sceneId;
    };
    const cueRows = cues ? grouped(project.cues, sceneOf) : new Map();
    const script = grouped(project.script?.lines);
    const runningOrder = grouped(project.runOfShow?.items);
    const placements = grouped(project.timelineMedia?.placements, placement => placement.start?.sceneId);
    const audio = project.musicCueAudio;
    const retired = new Set(list(audio?.sceneStarts?.retiredCueIds));
    const venue = list(doc.venues).find(row => row?.id === project.venue);
    const theater = { venue, id: project.venue, size: project.venueSize, dims: project.venueDims,
      rig: project.lightingDesign?.rig, curtains: project.lightingDesign?.curtains };
    const theaterJson = cues ? '' : JSON.stringify(canonical(theater));
    const keys = new Map();
    const sections = [];
    for (const scene of project.scenes) {
      if (scene.kind !== 'scene') { sections.push(scene); continue; }
      const sceneLight = lighting.get(scene.id);
      let data;
      if (cues) {
        const sceneCues = cueRows.get(scene.id) || [];
        const bindings = sceneCues.map(cue => Object.hasOwn(audio?.sceneStarts?.bindings || {}, cue.id)
          ? audio.sceneStarts.bindings[cue.id] : audio?.bindings?.[cue.id]);
        const media = placements.get(scene.id) || [];
        const lightCues = sceneLight?.lxq;
        data = { cues: sceneCues, bindings, retired: sceneCues.filter(cue => retired.has(cue.id)).map(cue => cue.id), script: script.get(scene.id), lightCues,
          runningOrder: runningOrder.get(scene.id)?.map(({ title, ...row }) => row),
          timing: scene.rehearsal, transitionToNext: scene.transitionToNext, transitionNote: scene.transitionNote, audioTrackId: scene.audioTrackId, media,
          tracks: [scene.audioTrackId, ...bindings.map(binding => binding?.trackId), ...media.map(row => row.trackId)]
            .filter(Boolean).map(id => tracks.get(id)) };
      } else {
        const section = sections.findLast(row => row.depth < scene.depth);
        const pieces = list(scene.pieces).filter(isObject).map(({ cueSheet, locked, ...piece }) => {
          const owner = notesAndLocks(cast.get(piece.castId) || sets.get(piece.setId));
          const costumeKey = piece.type !== 'performer' ? undefined : piece.castId ? 'cast:' + piece.castId
            : piece.originId ? 'origin:' + piece.originId : 'piece:' + piece.id;
          return { piece, owner, costume: section?.costumes?.[costumeKey],
            model: models.get(owner?.modelId), photo: project.photos?.[piece.imageId] };
        });
        data = { background: scene.background, pieces, notes: scene.notes, strokes: scene.strokes, arrows: scene.arrows,
          screenTexts: scene.screenTexts, photo: scene.photo, photoSource: project.photos?.[scene.photo?.id],
          blackout: scene.blackout, effects: scene.effects, lowFog: scene.lowFog, lightingIntent: scene.lightingIntent,
          costume: section?.costume, light: sceneLight?.lx };
      }
      const payload = JSON.stringify(canonical(data));
      const digest = await readerDigest(cues ? payload : theaterJson + '\n' + payload);
      keys.set(scene.id, cues ? digest : STUDY_DRAWING_KEY_PREFIX + digest.slice(STUDY_DRAWING_KEY_PREFIX.length));
    }
    return Object.fromEntries(keys);
  }

  const api = Object.freeze({studySceneKeys,readerDigest,STUDY_DRAWING_KEY_PREFIX});
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.STAGE_STUDY_SCENE_KEYS = api;
})(typeof window === 'undefined' ? globalThis : window);
