/* 25-6: fixture mock and guarded two-alternative plans. */
(function (root) {
  'use strict';
  const contract = typeof module !== 'undefined' && module.exports
    ? require('./gamma-assist-pair-contract.js') : root.GAMMA_ASSIST_PAIR_CONTRACT;
  const {MOCK_LIMITS, WORKER_LIMITS, ASSIST_PAIR_MAX_TARGETS, ASSIST_PAIR_ACCOUNT_DAILY,
    exactKeys, bounded, validPoint, safeText, performerLabels, isPerformerLabel, unknownPerformerLabels, validateReply} = contract;
  const WAIT_MS = 250;
  const FIELD = 'assistIncomingMotion';
  const clone = value => JSON.parse(JSON.stringify(value));
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const fail = code => { throw Object.assign(new Error(code), {code}); };
  const utterance = text => String(text ?? '').normalize('NFKC').replace(/[\s\u200d]+/gu,' ').trim();
  const point = ({u, v}) => ({u, v});
  const midpoint = (a, b) => ({u:(a.u + b.u) / 2, v:(a.v + b.v) / 2});
  const samePoint = (a, b) => validPoint(a) && validPoint(b) && a.u === b.u && a.v === b.v;
  const textKey = s => String(s ?? '').normalize('NFKC').trim().replace(/[。.!?]+$/, '');
  const prompts = Object.freeze({
    R01: ['演者09と10は同じ位置に着くままで、先に動く人を変える案と、通る線を変える案を見たい',
      'Keep the same destinations for performers 09 and 10. Compare a different departure order with a different path'],
    R02: ['演者09がはける線を二通り。演者10と同じ袖へはける条件は残して',
      'Compare two exit paths for performer 09, keeping the same wing as performer 10'],
    R03: ['二つの三角は崩さず、演者01と03だけ、互いに向く案と客席側へ向く案を見たい',
      'Keep both triangles. Compare performers 01 and 03 facing each other and facing the house'],
    R04: ['手前の人を少しずらして、二案見せて', 'Show two ways to shift the person in front a little'],
  });
  const scenarios = Object.freeze({
    R01: {scene:'ft-scene-b1', numbers:['09','10'], allow:['delay','bend']},
    R02: {scene:'ft-scene-b2', previous:'ft-scene-b1', numbers:['09'], allow:['bend']},
    R03: {scene:'ft-scene-b5', numbers:['01','03'], allow:['face']},
    R04: {scene:'ft-scene-b5', numbers:['01'], allow:['bend']},
  });

  // Include actors in the previous adopted scene, since an exit has no target-scene piece.
  function targets(row, previous, {ghosts, onStage, wing, locked}) {
    if (!previous) return [];
    const entries = [];
    const before = previous.pieces.filter(p => p.type === 'performer' && p.castId);
    const after = row.pieces.filter(p => p.type === 'performer' && p.castId);
    const byCast = new Set([...after, ...before].map(p => p.castId));
    const beforeGhosts = ghosts(previous), afterGhosts = ghosts(row);
    const ghost = (list, id) => list.find(g => g.member.id === id);
    for (const castId of byCast) {
      const from = before.filter(p => p.castId === castId), to = after.filter(p => p.castId === castId);
      if (from.length > 1 || to.length > 1) continue;
      const a = from[0], b = to[0];
      const start = a || (onStage(b.u, b.v) ? ghost(beforeGhosts, castId) : null);
      const end = b || (onStage(a.u, a.v) ? ghost(afterGhosts, castId) || wing(a) : null);
      const related = (p, scene) => p && (p.heldBy || p.supportId || p.parentId || p.mountedOn || p.mountOn || p.mountWith
        || p._formationPlayback || p.base > .05 || scene.pieces.some(q => ['heldBy','supportId','parentId','mountedOn','mountOn','mountWith'].some(key => q[key] === p.id)));
      entries.push({castId, pieceId:b?.id, start:start && point(start), end:end && point(end), exit:!b,
        facing:b?.facing ?? a?.facing ?? 0, control:a?.route ? {u:a.route.bu,v:a.route.bv} : null,
        locked:[a,b].some(p => p && locked(p)), related:!!(related(a, previous) || related(b, row))});
    }
    return entries;
  }

  function prepare(context, text, clarified = false) {
    if (!context?.fixture || !context.editable) fail('blocked');
    const input = utterance(text);
    if (!input) fail('request');
    if (!safeText(input,400,true)) fail('realInvalidText');
    const phrase = textKey(input);
    let id = Object.keys(prompts).find(key => prompts[key].some(p => textKey(p) === phrase));
    let meters;
    if (id === 'R04') {
      if (context.sceneId !== scenarios.R04.scene) fail('scope');
      if (clarified) fail('unresolved');
      return {question:true};
    }
    const metric = /^(?:演者01。途中を左右に|Performer 01\. Shift the middle of the path left and right by )(0\.\d+)(?:mずつ。着地点とほかはそのまま| m\. Keep the destination and everything else)$/i.exec(phrase);
    if (metric) {
      id = 'R04'; meters = Number(metric[1]);
      if (!(meters > 0 && meters <= .5)) fail('constraint');
    }
    if (!id) fail(clarified ? 'unresolved' : 'scope');
    const definition = scenarios[id];
    if (context.sceneId !== definition.scene || !context.previousId
      || definition.previous && context.previousId !== definition.previous) fail('scope');
    if (!context.canPreview || context.blackout || !Number.isFinite(context.seconds) || context.seconds <= 0
        || !(context.size?.width > 0 && context.size?.depth > 0)) fail('motion');
    const findActor = number => context.targets.find(p => p.castId === 'ft-cast-p' + number);
    const bindings = definition.numbers.map(findActor);
    if (bindings.some(p => !p)) fail('target');
    if (context.selected?.length && !equal([...context.selected].sort(), bindings.map(p => p.pieceId).sort())) fail('target');
    for (const binding of bindings) {
      if (binding.locked || binding.related) fail('protected');
      if (!validPoint(binding.end) || id === 'R03' && !binding.pieceId
        || id !== 'R03' && (!validPoint(binding.start) || samePoint(binding.start, binding.end))) fail('motion');
    }
    if (id === 'R02') {
      const other = findActor('10');
      const wing = p => p?.u < 0 ? 'right' : p?.u > 1 ? 'left' : p?.v < 0 ? 'back' : null;
      if (!other?.exit || !bindings[0].exit || !wing(other.end) || wing(other.end) !== wing(bindings[0].end)) fail('constraint');
    }
    return {id, bindings, previousId:context.previousId, payload:{
      id, text:phrase, language:context.language === 'en' ? 'en' : 'ja',
      scene:context.sceneNumber, previous:context.previousNumber, seconds:context.seconds,
      keep:['destinations','transition-duration','all-other-properties'],
      allow:definition.allow, size:context.size, ...(meters ? {meters} : {}),
      targets:bindings.map(({start,end,facing,control}, index) => ({k:'p'+(index+1),start,end,facing,control}))
    }};
  }

  const realKinds = Object.freeze(['delay','bend','face']);
  const realLanguage = language => language === 'ja' || language === 'en';
  const alias = index => 'p'+(index+1);
  const nameText = value => typeof value === 'string' ? value.normalize('NFKC').trim() : '';
  const nameFields = ['name','displayName','fullName','familyName','givenName','lastName','firstName'];

  // Include backstage cast and local piece names from every scene and saved alternative.
  function showCast(project, displayName) {
    if (!Array.isArray(project.cast)) return null;
    const roster = project.cast.map(member => ({
      castId:member.id, ...Object.fromEntries(nameFields.map(field => [field,member[field]])),
      names:new Set([displayName(member)]),
    }));
    const cast = new Map(roster.map(entry => [entry.castId,entry]));
    const unregistered = new Map();
    for (const scene of project.scenes) {
      for (const content of [scene, ...(scene.sceneAlternatives?.items || []).map(item => item.content)]) {
        const pieces = (content?.pieces || []).map(piece => [piece.castId,piece]);
        for (const [key,piece] of Object.entries(content?.stashed || {})) {
          if (piece) pieces.push([piece.castId || key,piece]);
        }
        for (const [castId,piece] of pieces) {
          if (piece.type !== 'performer') continue;
          const names = nameFields.map(field => piece[field]).filter(nameText);
          if (!names.length) continue;
          const registered = cast.get(castId);
          const key = castId || piece.originId || piece.id || piece;
          const entry = registered || unregistered.get(key) || {castId:null,names:new Set()};
          for (const name of names) entry.names.add(name);
          if (!registered) unregistered.set(key,entry);
        }
      }
    }
    return [...roster,...unregistered.values()].map(entry => ({...entry,names:[...entry.names].filter(nameText)}));
  }

  const westernWord = /[\p{Script=Latin}\p{N}\p{M}_]/u;
  const latinBefore = /\p{Script=Latin}$/u, latinAfter = /^\p{Script=Latin}/u;
  const attachedBefore = /[\p{N}\p{M}_]$/u, attachedAfter = /^[\p{N}\p{M}_]/u;
  const westernBefore = /[\p{Script=Latin}\p{N}\p{M}_]+$/u;
  const westernAfter = /^[\p{Script=Latin}\p{N}\p{M}_]+/u;
  const digitBefore = /[0-9]$/u, digitAfter = /^[0-9]/u;
  const hanName = /^[\p{Script=Han}々]+$/u;
  const nameWord = /^\p{L}[\p{L}\p{M}'’\-]*$/u;
  let wordSegmenter;

  // Keep a map back to the original text. Folding only affects matching, so
  // surrounding prose and punctuation survive and no folded name is sent.
  function nameView(text) {
    let key = '';
    const starts = [], ends = [];
    for (const {0:character,index} of text.matchAll(/./gu)) {
      if (/\s/u.test(character)) continue;
      const end = index + character.length;
      if (character === 'ー' && ends.at(-1) === index && /\p{Script=Katakana}$/u.test(key)) {
        ends[ends.length-1] = end;
        continue;
      }
      const folded = character.replace(/[ぁ-ゖゝゞ]/gu, kana => String.fromCharCode(kana.charCodeAt(0)+0x60)).toLowerCase();
      key += folded;
      for (let offset = 0; offset < folded.length; offset++) {
        starts.push(index);
        ends.push(end);
      }
    }
    return {key,starts,ends};
  }

  function nameIndex(cast, segmenter) {
    const byInitial = new Map();
    for (const person of cast) {
      const names = new Set([...nameFields.map(field => person[field]), ...(person.names || [])].map(nameText).filter(Boolean));
      const family = nameText(person.familyName) || nameText(person.lastName);
      const given = nameText(person.givenName) || nameText(person.firstName);
      if (family && given) {
        names.add(family+' '+given);
        names.add(given+' '+family);
      }
      // Piece labels may be descriptions. Infer name parts only from roster fields.
      for (const name of [person.name,person.fullName,person.displayName].map(nameText).filter(Boolean)) {
        const words = name.split(/\s+/u);
        if (words.length > 1 && words.every(word => nameWord.test(word))) {
          for (const word of words) names.add(word);
        } else if (hanName.test(name)) {
          const parts = [...segmenter.segment(name)].map(({segment}) => segment);
          if (parts.length === 2 && parts.every(part => hanName.test(part))) {
            for (const part of parts) names.add(part);
          }
        }
      }
      for (const name of names) {
        const {key} = nameView(name);
        if (!key) continue;
        if (!byInitial.has(key[0])) byInitial.set(key[0],new Map());
        const group = byInitial.get(key[0]);
        if (!group.has(key)) group.set(key,new Set());
        group.get(key).add(person);
      }
    }
    return new Map([...byInitial].map(([first,names]) =>
      [first,[...names].sort(([a],[b]) => b.length-a.length)]));
  }

  function* nameMatches(text, index, segmenter) {
    const {key,starts,ends} = nameView(text);
    const boundaries = new Set(Array.from(segmenter.segment(text), part => part.index).concat(text.length));
    for (let offset = 0; offset < key.length; offset++) {
      const start = starts[offset];
      if (offset && starts[offset-1] === start) continue;
      for (const [name,owners] of index.get(key[offset]) || []) {
        if (!key.startsWith(name,offset)) continue;
        const last = offset + name.length - 1, end = ends[last];
        if (ends[last+1] === end) continue;
        const before = text.slice(0,start), after = text.slice(end);
        const westernStart = westernWord.test(name[0]), westernEnd = westernWord.test(name.at(-1));
        // A Japanese name at a word boundary can be followed by a count (田中2歩).
        const spaceBefore = !westernStart && boundaries.has(start) && digitBefore.test(before);
        const spaceAfter = !westernEnd && boundaries.has(end) && digitAfter.test(after);
        const attached = attachedBefore.test(before) && !spaceBefore || attachedAfter.test(after) && !spaceAfter;
        const latin = westernStart && latinBefore.test(before) || westernEnd && latinAfter.test(after);
        const reserved = isPerformerLabel(name);
        // Dan in dance is ordinary prose. Keep digit, underscore and mark
        // collisions, reserved labels and uncertain Japanese word boundaries.
        if (latin && !attached && !reserved) continue;
        const whole = (westernStart || boundaries.has(start)) && (westernEnd || boundaries.has(end))
          && !attached && !latin;
        const term = attached ? (before.match(westernBefore)?.[0] || '') + text.slice(start,end)
          + (after.match(westernAfter)?.[0] || '') : null;
        yield {start,end,owners,whole,spaceBefore,spaceAfter,reserved,term};
      }
    }
  }

  function anonymize(text, bindings, cast) {
    if (typeof Intl.Segmenter !== 'function') fail('realNames');
    const segmenter = wordSegmenter ||= new Intl.Segmenter('ja',{granularity:'word'});
    const index = nameIndex(cast,segmenter);
    const aliases = new Map(bindings.flatMap(({castId,name},index) => name ? [[castId,alias(index)]] : []));
    let message = '', cursor = 0, considered = -1;
    for (const {start,end,owners,whole,spaceBefore,spaceAfter,reserved} of nameMatches(text,index,segmenter)) {
      if (start < cursor || start === considered) continue;
      considered = start; // Prefer the longest match at each source position.
      if (!whole) continue;
      if (reserved) fail('realNames');
      if ([...owners].some(person => person.castId === null)) fail('realUnregisteredNames');
      if (owners.size !== 1) fail('realNames');
      const label = aliases.get(owners.values().next().value.castId);
      if (!label) fail('realOutsideCast');
      message += text.slice(cursor,start) + (spaceBefore ? ' ' : '') + label + (spaceAfter ? ' ' : '');
      cursor = end;
    }
    message += text.slice(cursor);
    // Re-scan the exact output, including seams created by the replacements.
    // An alias that is also someone's registered name must fail here, too.
    const labels = [...performerLabels(message)];
    for (const leftover of nameMatches(message,index,segmenter)) {
      if (!leftover.reserved && labels.some(({start,end}) => start <= leftover.start && leftover.end <= end)) continue;
      if (leftover.term) {
        throw Object.assign(new Error('realNameAdjacent'), {code:'realNameAdjacent',term:leftover.term});
      }
      if (!leftover.reserved && [...leftover.owners].some(person => person.castId === null)) fail('realUnregisteredNames');
      fail('realNames');
    }
    return message;
  }

  function prepareReal(context, text, kinds, exits = []) {
    if (!context?.editable || !realLanguage(context.language)) fail('stale');
    if (context.canAddPair === false) fail('capacity');
    const phrase = utterance(text);
    if (!phrase) fail('request');
    if (!safeText(phrase,400,true)) fail('realInvalidText');
    const {selected, targets, cast, size, seconds} = context;
    if (!Array.isArray(cast)) fail('realRosterMissing');
    const emptyRoster = !cast.some(person => person.castId && nameText(person.name));
    if (!Array.isArray(exits) || new Set(exits).size !== exits.length
        || !(selected.length + exits.length) || selected.length + exits.length > ASSIST_PAIR_MAX_TARGETS) fail('realSelection');
    const chosen = [...selected.map(id => targets.find(target => target.pieceId === id)),
      ...exits.map(id => targets.find(target => target.exit && target.castId === id))];
    if (chosen.some(target => !target)) fail('realSelection');
    if (chosen.some(target => target.locked || target.related)) fail('protected');
    const positive = value => Number.isFinite(value) && value > 0;
    if (!context.previousId || !context.canPreview || context.blackout
        || ![seconds,size?.width,size?.depth].every(positive)
        || chosen.some(({start,end,facing}) => !bounded(start) || !bounded(end)
          || !Number.isFinite(facing))) fail('motion');
    if (!Array.isArray(kinds) || !kinds.length || kinds.some(kind => !realKinds.includes(kind))) fail('realCompare');
    const bindings = chosen.map(target => {
      if (!target.castId) fail('realNames');
      const people = cast.filter(person => person.castId === target.castId);
      const name = nameText(people[0]?.name) || null;
      if (people.length > 1 || (name && isPerformerLabel(name))) fail('realNames');
      return {...target,name};
    });
    const wireTargets = bindings.map(({start,end,facing,exit},index) => ({
      k:alias(index), start:point(start), end:point(end), facing:((Math.round(facing)%360)+360)%360,
      allow:realKinds.filter(kind => kinds.includes(kind) && (kind === 'face' ? !exit
        : Math.abs(start.u-end.u) >= .004 || Math.abs(start.v-end.v) >= .004)),
    }));
    if (wireTargets.some(target => !target.allow.length)
        || kinds.some(kind => !wireTargets.some(target => target.allow.includes(kind)))) fail('constraint');
    const message = anonymize(phrase, bindings, cast);
    const knownIds = [context.expected?.projectId,context.sceneId,context.previousId,
      ...bindings.flatMap(({castId,pieceId}) => [castId,pieceId])];
    if (knownIds.some(id => id && message.includes(id))) fail('realNames');
    if (!safeText(message,400,true)) fail('realInvalidText');
    const labels = unknownPerformerLabels(message, wireTargets);
    if (labels.length) throw Object.assign(new Error('realLabelCollision'), {code:'realLabelCollision', labels});
    if (bindings.some(binding => !binding.name)) {
      const template = context.unnamedPerformerLabel;
      if (!template?.includes('{n}')) fail('realUnavailable');
      const keyFor = value => nameView(nameText(value)).key;
      const used = new Set(cast.flatMap(person =>
        [...nameFields.map(field => person[field]), ...(person.names || [])].map(keyFor)));
      const phraseKey = keyFor(phrase);
      for (const [index,binding] of bindings.entries()) {
        if (binding.name) continue;
        let number = index + 1, label, key;
        do {
          label = template.replace('{n}',String(number++));
          key = keyFor(label);
        } while (used.has(key) || phraseKey.includes(key));
        used.add(key);
        binding.displayLabel = label;
      }
    }
    const payload = {version:1, language:context.language, text:message,
      context:{transitionSeconds:seconds, size:{width:size.width,depth:size.depth}, targets:wireTargets}};
    const rosterNotice = emptyRoster ? 'realRosterEmpty' : null;
    return {id:'real',previousId:context.previousId,bindings,payload,rosterNotice};
  }

  // Project and selection are guarded by stageEditMatches. This basis also binds the
  // exact wire values, local names, transition endpoints and notice to this confirmation.
  const realBasis = prepared => JSON.stringify([prepared.payload,prepared.previousId,prepared.bindings,prepared.rosterNotice]);

  function restoreRealNames(prepared, reply) {
    validateReply(reply,prepared.payload.context.targets,WORKER_LIMITS);
    const names = new Map(prepared.payload.context.targets.map(({k}, index) => {
      const {name,displayLabel} = prepared.bindings[index];
      return [k,name || displayLabel];
    }));
    function restore(value) {
      let text = '', cursor = 0;
      for (const {label,start,end} of performerLabels(value)) {
        const name = names.get(label);
        if (!name) fail('response');
        text += value.slice(cursor,start) + name;
        cursor = end;
      }
      return text + value.slice(cursor);
    }
    const restored = {question:restore(reply.question),options:reply.options.map(option => ({
      ...option,title:restore(option.title),description:restore(option.description),
    }))};
    validateReply(restored,prepared.payload.context.targets,WORKER_LIMITS);
    return restored;
  }

  const realRejections = Object.freeze({
    'pair-user-daily':'pair.userDaily', 'pair-global-daily':'pair.globalDaily',
    'global-daily':'pair.globalDaily', 'credit-exhausted':'pair.creditExhausted', 'spend-limit':'pair.spendLimit',
    'pair-in-progress':'pair.inProgress', 'pair-interval':'pair.interval',
    'pair-duplicate':'pair.requestDuplicate', 'pair-account':'pair.realAccount',
    'pair-ended':'pair.realOff', 'pair-language':'pair.realOff', 'plan-required':'auth',
    authentication:'auth', unavailable:'unavailable', payload:'pair.constraint',
    busy:'busyKeepInput', timeout:'pair.response', 'pair-response':'pair.response',
  });

  async function requestReal(prepared, {fetchImpl = (...args) => root.fetch(...args),
    requestId = () => root.crypto.randomUUID(), signal} = {}) {
    const id = requestId();
    let response, data;
    let timer;
    try {
      if (!signal) {
        const controller = new AbortController();
        signal = controller.signal;
        timer = setTimeout(() => controller.abort(),30_000);
      }
      response = await fetchImpl('/assist/pair',{
        method:'POST', credentials:'same-origin', cache:'no-store', redirect:'error',
        headers:{'Content-Type':'application/json'}, signal,
        body:JSON.stringify({...prepared.payload, requestId:id}),
      });
      data = await response.json();
    } catch { return {key:'pair.uncertainFailure'}; }
    finally { clearTimeout(timer); }
    const remaining = Number.isInteger(data?.pairRemaining) && data.pairRemaining >= 0
      && data.pairRemaining <= ASSIST_PAIR_ACCOUNT_DAILY ? data.pairRemaining : null;
    if (!response.ok) {
      const key = Object.hasOwn(realRejections,data?.reason) ? realRejections[data.reason] : 'pair.uncertainFailure';
      const usage = data?.possiblyCounted === true ? 'pair.uncertainFailure'
        : data?.counted === true ? 'pair.countedFailure' : null;
      return {key, usage, remaining};
    }
    if (!exactKeys(data,['options','question','pairRemaining']) || remaining === null || remaining === ASSIST_PAIR_ACCOUNT_DAILY) {
      return {key:'pair.response', usage:'pair.uncertainFailure'};
    }
    const wire = {options:data.options,question:data.question};
    try {
      return {id,wire,reply:restoreRealNames(prepared,wire),remaining};
    } catch { return {key:'pair.response',usage:'pair.countedFailure',remaining}; }
  }

  function mockReply(payload, t) {
    const {id, targets, size} = payload;
    const [a,b] = targets;
    const bend = (p, du, dv) => {const base = p.control || midpoint(p.start,p.end);
      return {op:'bend', k:p.k, u:base.u+du, v:base.v+dv};};
    const face = (p, q) => {
      const degrees = Math.round(Math.atan2((q.u-p.end.u)*size.width, (q.v-p.end.v)*size.depth)*180/Math.PI);
      return {op:'face', k:p.k, facing:(degrees+360)%360};
    };
    const operations = {
      R01: () => [[{op:'delay',k:b.k,fraction:.25}], [bend(a,0,.22)]],
      R02: () => [[bend(a,0,-.24)], [bend(a,0,.24)]],
      R03: () => [[face(a,b.end),face(b,a.end)], [face(a,{u:.5,v:1}),face(b,{u:.5,v:1})]],
      R04: () => [[bend(a,-2*payload.meters/size.width,0)], [bend(a,2*payload.meters/size.width,0)]],
    }[id]();
    return {options:operations.map((ops,i) => ({id:i+1, title:t(id+'.title'+(i+1)),
      description:t(id+'.description'+(i+1)), ops})), question:t(id+'.question')};
  }

  async function ask(prepared, t, {model = mockReply, wait = ms => new Promise(resolve => setTimeout(resolve, ms))} = {}) {
    await wait(WAIT_MS);
    const reply = await model(clone(prepared.payload), t);
    // Payload-only callers (evaluation envelopes and the lighting rehearsal) validate their own protocol.
    if (prepared.bindings) validate(prepared, reply);
    return reply;
  }

  function validate(prepared, reply) {
    const real = prepared.id === 'real';
    const targets = real ? prepared.payload.context.targets
      : prepared.bindings.map((_, index) => ({k:alias(index), allow:prepared.payload.allow}));
    validateReply(reply, targets, real ? WORKER_LIMITS : MOCK_LIMITS);
    return reply.options.map(option => {
      const operations = option.ops.map(op => {
        const binding = prepared.bindings[Number(op.k.slice(1))-1];
        if (op.op === 'face') {
          return {pieceId:binding.pieceId,facing:op.facing};
        }
        if (prepared.id === 'R04') {
          const base = binding.control || midpoint(binding.start,binding.end);
          if (op.v !== base.v || Math.abs(Math.abs(op.u-base.u)/2*prepared.payload.size.width-prepared.payload.meters) > 1e-9) fail('constraint');
        }
        return {castId:binding.castId,start:binding.start,end:binding.end,
          ...(op.op === 'bend' ? {control:point(op)} : {delay:op.fraction})};
      });
      return {title:option.title, description:option.description, operations};
    });
  }

  function planAlternatives(prepared, reply, row) {
    const baseline = clone({pieces:row.pieces,rehearsal:row.rehearsal || {}});
    const outcomes = validate(prepared,reply).map(option => {
      const {pieces,rehearsal} = clone(baseline);
      const previous = rehearsal[FIELD];
      if (previous && previous.fromSceneId !== prepared.previousId && option.operations.some(op => op.castId)) fail('constraint');
      const tracks = previous?.fromSceneId === prepared.previousId ? clone(previous.tracks || {}) : {};
      for (const op of option.operations) {
        if (op.pieceId) {
          const piece = pieces.find(p => p.id === op.pieceId);
          if (!piece) fail('target');
          piece.facing = op.facing;
        } else {
          const before = tracks[op.castId];
          const inherited = samePoint(before?.start,op.start) && samePoint(before?.end,op.end) ? before : {};
          const {castId,...track} = op;
          tracks[castId] = {...inherited,...track};
        }
      }
      if (option.operations.some(op => op.castId)) rehearsal[FIELD] = {fromSceneId:prepared.previousId,tracks};
      return {title:option.title, description:option.description, pieces, rehearsal};
    });
    const result = ({pieces,rehearsal}) => prepared.bindings.map(binding => {
      const piece = pieces.find(p => p.id === binding.pieceId);
      const motion = motionFor({rehearsal},prepared.previousId,binding.castId,binding.start,binding.end);
      return [piece?.facing ?? 0, motion?.delay || 0, motion?.control || binding.control ||
        (binding.start && binding.end ? midpoint(binding.start,binding.end) : null)];
    });
    if (equal(result(outcomes[0]),result(outcomes[1]))) fail('duplicate');
    if (outcomes.some(outcome => equal(result(outcome),result(baseline)))) fail('noChange');
    return outcomes;
  }

  const canAddPair = data => (data?.items.length || 1) <= 24;

  function installPair(project, row, alternatives, createId, requestId, prepared, reply) {
    const outcome = planAlternatives(prepared,reply,row);
    const data = alternatives.validate(row), source = alternatives.current(row);
    const existing = outcome.map((candidate,i) => data?.items.find(item => item.basedOnId === source?.id
      && item.assistPair?.option === i+1 && item.assistPair.scenario === prepared.id
      && equal(item.content.pieces,candidate.pieces) && equal(item.content.rehearsal,candidate.rehearsal)));
    if (existing.every(Boolean) && existing[0].assistPair.id === existing[1].assistPair.id) {
      return {existing:true, alternativeIds:existing.map(item => item.id)};
    }
    if (existing.some(Boolean)) fail('duplicate');
    if (!canAddPair(data)) fail('capacity');
    const items = [], cueOrder = project.cues;
    let originalId = source?.id;
    for (const [index,candidate] of outcome.entries()) {
      const item = alternatives.add(project,row,createId);
      originalId = item.basedOnId;
      if (!data && index === 0) row.sceneAlternatives.items[0].assistPairSeed = true;
      item.description = candidate.description;
      item.assistPair = {id:requestId, option:index+1, scenario:prepared.id};
      row.pieces = candidate.pieces;
      row.rehearsal = candidate.rehearsal;
      alternatives.view(project,row,originalId);
      items.push(item);
    }
    if (!data) project.cues = cueOrder;
    return {alternativeIds:items.map(item => item.id), originalId};
  }

  function role(items, id) {
    const item = items?.find(i => i.id === id);
    if (item?.assistPair?.option === 1 || item?.assistPair?.option === 2) return 'option'+item.assistPair.option;
    if (items?.some(i => i.assistPair && i.basedOnId === id)) return 'original';
    return '';
  }

  function motionFor(row, previousId, castId, start, end) {
    const config = row.rehearsal?.[FIELD];
    if (config?.fromSceneId !== previousId || !castId || !Object.hasOwn(config.tracks || {},castId)) return null;
    const track = config.tracks[castId];
    if (!samePoint(start,track?.start) || !samePoint(end,track?.end)) return null;
    return {control:bounded(track.control) ? track.control : null,
      delay:Number.isFinite(track.delay) && track.delay > 0 && track.delay <= .5 ? track.delay : 0};
  }

  function travelTime(time, delay) {
    return Math.max(0, (time - delay)/(1-delay));
  }

  const api = Object.freeze({WAIT_MS,prompts,targets,prepare,realKinds,realLanguage,showCast,prepareReal,realBasis,canAddPair,
    requestReal,restoreRealNames,mockReply,ask,validate,planAlternatives,installPair,role,motionFor,travelTime});
  root.GAMMA_ASSIST_PAIR = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
