(function () {
  "use strict";

  const STORAGE_KEY = "gamma:shosai-stage-rigs-v1";
  const SOURCE_NOTE = "一般的な劇場設備の目安から置いた出発点。実在ショーの公表値ではない";
  const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value)));
  const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const mechVal = (piece, key, fallback) => {
    const anim = piece && piece.animMech;
    return finite(anim && anim[key] !== undefined ? anim[key] : (piece ? piece[key] : undefined), fallback);
  };

  function machineryParts(piece, dims) {
    if (!piece || !dims) return null;
    if (piece.type === "seri") {
      const seriH = clamp(mechVal(piece, "seriH", 0), -3, 4);
      if (Math.abs(seriH) < .02) return [];
      return seriH > 0
        ? [{ ox: 0, oz: 0, w: dims.w, d: dims.d, h: seriH, lift: 0, tint: 1 }]
        : [{ ox: 0, oz: 0, w: dims.w, d: dims.d, h: -seriH, lift: seriH, tint: 1 }];
    }
    if (piece.type === "revolve") {
      return [0, 45].map((rotY) => ({
        ox: 0, oz: 0, w: dims.dia, d: dims.dia, h: dims.h, lift: 0, tint: .9, rotY,
      }));
    }
    if (piece.type === "deck") {
      const count = 8;
      const sliceDepth = dims.d / count;
      const slope = Math.tan(clamp(mechVal(piece, "tilt", 0), -60, 60) * Math.PI / 180);
      const deckH = clamp(mechVal(piece, "deckH", 0), -4, 8);
      return Array.from({ length: count }, (_, index) => {
        const oz = -dims.d / 2 + sliceDepth * (index + .5);
        return {
          ox: 0, oz, w: dims.w, d: sliceDepth, h: dims.h,
          lift: deckH + oz * slope, tint: .92,
        };
      });
    }
    if (piece.type === "curtain") {
      const open = clamp(mechVal(piece, "open", 0), 0, 100) / 100;
      const lift = finite(dims.lift, 0);
      /* ★2026-10-09: 紗幕も一枚の膜（左右に割れない）。割幕と同じ2枚に分けると、正面図・3D が最初の1枚
         （左半分）だけを面として扱い、映す絵が左半分にしか出なかった（v0.3.32 まで）。 */
      if (piece.curtainKind === "drop" || piece.curtainKind === "cyc" || piece.curtainKind === "scrim") {
        return [{ ox: 0, oz: 0, w: dims.w, d: .12, h: dims.h,
          lift: lift + dims.h * open, tint: .92 }];
      }
      const gathered = dims.w * .08;
      const panelWidth = Math.max(gathered, dims.w * (1 - open) / 2);
      const offset = (dims.w - panelWidth) / 2;
      return [-1, 1].map((side) => ({
        ox: side * offset, oz: 0, w: panelWidth, d: .12, h: dims.h, lift, tint: .92,
      }));
    }
    if (piece.type === "pool") {
      const poolH = clamp(mechVal(piece, "poolH", -3), -4, 0);
      const parts = [{ ox: 0, oz: 0, w: dims.w, d: dims.d, h: 0, lift: poolH, tint: .82 }];
      if (poolH < 0) {
        parts.push({ ox: 0, oz: 0, w: dims.w, d: dims.d, h: 0,
          lift: clamp(mechVal(piece, "water", .9), 0, 3), tint: .28, surface: "water" });
      }
      return parts;
    }
    return null;
  }

  function effectivePlacement(piece, scene, size, options = {}, stack = new Set()) {
    const rawU = finite(piece && piece.animU, finite(piece && piece.u, .5));
    const rawV = finite(piece && piece.animV, finite(piece && piece.v, .5));
    const rawFacing = finite(piece && piece.facing, 0);
    const base = { u: rawU, v: rawV, facing: rawFacing, revolveId: null };
    if (!piece || !scene || !Array.isArray(scene.pieces) || !size) return base;
    if (options.isFlown && options.isFlown(piece)) return base;
    if (stack.has(piece.id)) return base;
    const width = Math.max(.001, finite(size.width, 1));
    const depth = Math.max(.001, finite(size.depth, 1));
    const dimsFor = typeof options.dimsFor === "function" ? options.dimsFor : (() => null);
    const ownDims = piece.type === "revolve" ? dimsFor(piece) : null;
    const candidates = scene.pieces.filter((candidate) => {
      if (!candidate || candidate === piece || candidate.id === piece.id || candidate.type !== "revolve"
        || stack.has(candidate.id)) return false;
      const dims = dimsFor(candidate);
      if (!dims) return false;
      // 盆自身の親は、より大きい盆だけ。小盆を親に選ぶ循環を防ぐ。
      if (ownDims && finite(dims.dia, 0) <= finite(ownDims.dia, 0)) return false;
      const dx = (rawU - finite(candidate.u, .5)) * width;
      const dz = (rawV - finite(candidate.v, .5)) * depth;
      return Math.hypot(dx, dz) <= finite(dims.dia, 0) / 2;
    }).sort((a, b) => finite(dimsFor(a) && dimsFor(a).dia, Infinity)
      - finite(dimsFor(b) && dimsFor(b).dia, Infinity));
    const revolve = candidates[0];
    if (!revolve) return base;

    const nextStack = new Set(stack);
    nextStack.add(piece.id);
    const centre = effectivePlacement(revolve, scene, size, options, nextStack);
    const centreRawU = finite(revolve.u, .5);
    const centreRawV = finite(revolve.v, .5);
    const dx = (rawU - centreRawU) * width;
    const dz = (rawV - centreRawV) * depth;
    // 内盆は外盆の回転を受け、その上の駒は「動いた内盆」だけを親として受ける。
    // 直接の候補を最小の盆1枚に絞りつつ、親盆の回転は再帰結果から合成する。
    const parentSpin = centre.facing - finite(revolve.facing, 0);
    const totalSpin = parentSpin + clamp(mechVal(revolve, "spin", 0), -180, 180);
    const angle = totalSpin * Math.PI / 180;
    const rotatedX = dx * Math.cos(angle) - dz * Math.sin(angle);
    const rotatedZ = dx * Math.sin(angle) + dz * Math.cos(angle);
    return {
      u: centre.u + rotatedX / width,
      v: centre.v + rotatedZ / depth,
      facing: rawFacing + totalSpin,
      revolveId: revolve.id,
    };
  }

  function builtInPresets(size = {}) {
    const venueWidth = finite(size.width, 12);
    const curtain = (nameJa, nameEn, curtainKind, u, v, dims, facing = 0) => ({
      kind: "curtain", nameJa, nameEn, curtainKind, u, v, facing,
      dims: { w: venueWidth, h: 8, lift: 0, ...(dims || {}) }, open: 0,
    });
    return [
      {
        id: "front-curtain-set", nameJa: "前幕ひとそろい", nameEn: "Front-curtain set",
        items: [
          curtain("前幕", "Front curtain", "front", .5, .96, { w: 18, h: 9 }),
          curtain("上手袖幕", "Stage-left leg", "leg", .08, .5, null, 90),
          curtain("下手袖幕", "Stage-right leg", "leg", .92, .5, null, 90),
          curtain("ホリゾント幕", "Cyclorama", "cyc", .5, .04),
        ],
      },
      /* 紗幕（2026-09-20・段階1）。舞台の一番客席側へ1枚吊る最小の組。
         透け（sheer）は 0=映す／100=透かす。シーンごとに値を持ち、シーン送りで滑らかに変わる。
         白紗・黒紗は駒の色で見分ける（種類は増やさない）。 */
      {
        id: "scrim-front", nameJa: "紗幕（一番前）", nameEn: "Scrim (downstage)",
        items: [
          Object.assign(curtain("紗幕", "Scrim", "scrim", .5, .94, { w: 18, h: 9 }), { sheer: 0 }),
        ],
      },
      {
        id: "double-revolve", nameJa: "回り舞台（二重盆）", nameEn: "Double revolve",
        items: [
          { kind: "revolve", nameJa: "外盆", nameEn: "Outer revolve", u: .5, v: .5,
            dims: { dia: 16, h: .15 }, spin: 0 },
          { kind: "revolve", nameJa: "内盆", nameEn: "Inner revolve", u: .5, v: .5,
            dims: { dia: 9, h: .15 }, spin: 0 },
        ],
      },
      {
        id: "large-tilting-deck", nameJa: "傾斜する大型デッキ（KA風・推定）",
        nameEn: "Large tilting deck (KA-inspired, estimated)",
        items: [{ kind: "deck", nameJa: "傾斜する大型デッキ", nameEn: "Large tilting deck",
          u: .5, v: .5, dims: { w: 16, d: 12, h: .6 }, tilt: 0, deckH: 0 }],
      },
      {
        id: "water-stage", nameJa: "水の舞台（O風・推定）",
        nameEn: "Water stage (O-inspired, estimated)",
        items: [
          { kind: "pool", nameJa: "可動プール床", nameEn: "Moving pool floor", u: .5, v: .5,
            dims: { w: 16, d: 12 }, poolH: -3, water: 1 },
          { kind: "seri", nameJa: "水中せり1", nameEn: "Pool lift 1", u: .38, v: .5, seriH: 0 },
          { kind: "seri", nameJa: "水中せり2", nameEn: "Pool lift 2", u: .62, v: .5, seriH: 0 },
        ],
      },
      {
        id: "three-lifts", nameJa: "迫り3基（オケピ前・中央・奥）",
        nameEn: "Three lifts (front, centre, rear)",
        items: [
          { kind: "seri", nameJa: "オケピ前の迫り", nameEn: "Front lift", u: .5, v: .82,
            dims: { w: 3, d: 2 }, seriH: 0 },
          { kind: "seri", nameJa: "中央の迫り", nameEn: "Centre lift", u: .5, v: .5,
            dims: { w: 3, d: 2 }, seriH: 0 },
          { kind: "seri", nameJa: "奥の迫り", nameEn: "Rear lift", u: .5, v: .18,
            dims: { w: 3, d: 2 }, seriH: 0 },
        ],
      },
    ].map((preset) => ({ ...preset, confidence: "unverified", sourceNote: SOURCE_NOTE, builtIn: true }));
  }

  function loadPresetLibrary(storage, size) {
    let custom = [];
    try {
      const parsed = JSON.parse(storage && storage.getItem(STORAGE_KEY) || "null");
      if (parsed && Array.isArray(parsed.presets)) custom = parsed.presets;
    } catch (_) { /* 壊れた端末保存は内蔵プリセットだけで続ける */ }
    return { version: 1, presets: [...builtInPresets(size), ...custom] };
  }

  function expandPreset(project, scene, preset, helpers = {}) {
    if (!project || !scene || !preset || !Array.isArray(preset.items)) return [];
    const makeId = typeof helpers.makeId === "function"
      ? helpers.makeId : ((prefix) => `${prefix}-${Date.now()}-${Math.random()}`);
    const normalizeDims = typeof helpers.normalizeDims === "function"
      ? helpers.normalizeDims : ((kind, item) => item.dims || null);
    const normalizePiece = typeof helpers.normalizePiece === "function"
      ? helpers.normalizePiece : ((piece) => piece);
    const isEn = Boolean(helpers.isEn);
    const created = preset.items.map((item, index) => {
      const set = {
        id: makeId("set"), kind: item.kind,
        name: (isEn ? item.nameEn : item.nameJa) || item.nameJa || item.kind,
        color: item.kind === "pool" ? "#477f92" : item.kind === "curtain" ? "#000000" : "#8b98a1",
        dims: normalizeDims(item.kind, { dims: item.dims, size: 100 }), note: "", locked: false,
        flown: false, wires: 2, framed: false, lightKind: "hang",
        curtainKind: item.curtainKind || undefined,
        confidence: "unverified", sourceNote: SOURCE_NOTE, estimated: true,
      };
      project.sets.push(set);
      const piece = normalizePiece({
        id: makeId("piece"), type: item.kind, setId: set.id,
        u: finite(item.u, .5), v: finite(item.v, .5), facing: finite(item.facing, 0),
        size: 100, color: set.color, curtainKind: item.curtainKind,
        spin: item.spin, tilt: item.tilt, deckH: item.deckH, open: item.open, sheer: item.sheer,
        water: item.water, poolH: item.poolH, seriH: item.seriH,
      }, index);
      scene.pieces.push(piece);
      return { set, piece };
    });
    return created;
  }

  // Rendering policy only: geometry and saved curtain data are unchanged.
  const isMaskingCurtain = piece => Boolean(piece && (piece.type === 'curtain' || piece.kind === 'curtain')
    && ['leg','border'].includes(piece.curtainKind));

  const venueDimKeys = { seri: ["w", "d"], curtain: ["w", "h", "lift"] };
  const isVenuePiece = piece => piece?.type === "seri" || (piece?.type === "curtain" && piece.curtainKind === "scrim");
  const placementOf = ({u, v, facing}) => ({u, v, facing});
  const STANDING_SCENERY_NOTICE = "常設物の位置が劇場の位置と違います。このシーンだけ、この位置で使えます。";

  function placementDiffers(before, after) {
    const turn = Math.abs((before.facing ?? 0) - (after.facing ?? 0)) % 360;
    return Math.abs(before.u - after.u) > .0005 || Math.abs(before.v - after.v) > .0005
      || Math.min(turn, 360 - turn) > .005;
  }
  function venuePlacement(set) {
    const value = set?.venuePlacement;
    if (!value || (set.kind !== "seri" && !(set.kind === "curtain" && set.curtainKind === "scrim"))) return null;
    const {u, v, facing} = value;
    return Number.isFinite(u) && u >= -.5 && u <= 1.5 && Number.isFinite(v) && v >= -.5 && v <= 1
      && Number.isFinite(facing) && facing >= 0 && facing <= 359 ? placementOf(value) : null;
  }

  // The saved stage bounds are normalized: x=0 m at centre, depth=0 m at the rear edge.
  function placementInMetres(placement, {width, depth}) {
    return { x: (placement.u - .5) * width, y: placement.v * depth, facing: placement.facing };
  }

  function placementFromMetres({x, y, facing}, {width, depth}) {
    if (![x, y, facing, width, depth].every(Number.isFinite) || width <= 0 || depth <= 0) return null;
    if (x < -width || x > width || y < -depth / 2 || y > depth || facing < 0 || facing > 359) return null;
    return {u: x / width + .5, v: y / depth, facing};
  }

  function venueOccurrences(project, currentPlan) {
    return project.scenes.flatMap(scene => {
      const current = currentPlan(scene);
      const rows = [{content: scene, plan: current}, ...(scene.sceneAlternatives?.items || [])
        .filter(plan => plan.id !== current?.id).map(plan => ({content: plan.content, plan}))];
      return rows.flatMap(({content, plan}) => {
        const occurrences = [
          ...(content.pieces || []).filter(Boolean).map(piece => ({piece, ownerId: piece.setId})),
          ...Object.entries(content.stashed || {}).map(([ownerId, piece]) => ({piece, ownerId, stashed: true})),
        ];
        return occurrences.map((target, index) => ({
          ...target, content, scene, plan, token: JSON.stringify([scene.id, plan?.id, index]),
        }));
      });
    });
  }

  function standingSceneryDifference(project, scene, piece, currentPlan) {
    if (!isVenuePiece(piece) || !piece.setId) return null;
    const owner = project.sets.find(set => set.id === piece.setId && set.kind === piece.type);
    if (!owner) return null;
    const placement = venuePlacement(owner);
    const others = venueOccurrences(project, currentPlan).filter(target =>
      target.content !== scene && target.ownerId === owner.id && isVenuePiece(target.piece)
      && target.piece.type === piece.type && placementDiffers(target.piece, piece));
    return (placement ? placementDiffers(placement, piece) : others.length > 0) ? others : null;
  }

  // MCP coordinates are candidate edits. The source show owns the theatre placement.
  function inheritMcpPlacement(source, candidate) {
    if (candidate.id !== source.id || !Array.isArray(candidate.sets)) return false;
    for (const set of candidate.sets) {
      const original = source.sets.find(item => item.id === set.id && item.kind === set.kind
        && (item.kind !== "curtain" || item.curtainKind === set.curtainKind));
      const placement = venuePlacement(original);
      if (placement) set.venuePlacement = placement;
      else if (original && isVenuePiece({type:set.kind, curtainKind:set.curtainKind})) delete set.venuePlacement;
    }
    const adopted = scene => scene.sceneAlternatives?.items.find(item => item.id === scene.sceneAlternatives.adoptedId);
    const key = ({scene, content, plan, piece, ownerId, stashed}) => JSON.stringify([
      scene.id, content === scene ? null : plan?.id, ownerId, stashed ? null : piece.id,
    ]);
    const previous = new Map(venueOccurrences(source, adopted).filter(({piece}) => isVenuePiece(piece))
      .map(target => [key(target), target.piece]));
    return venueOccurrences(candidate, adopted).some(target => {
      if (!isVenuePiece(target.piece)) return false;
      const before = previous.get(key(target));
      return before && placementDiffers(before, target.piece)
        && standingSceneryDifference(candidate, target.content, {...target.piece, setId:target.ownerId}, adopted) !== null;
    });
  }

  function venueGroups(project, currentPlan) {
    const byId = new Map(project.sets.map(set => [set.id, {key: JSON.stringify(["set", set.id]), set, targets: [], references: []}]));
    const unregistered = [];
    for (const entry of venueOccurrences(project, currentPlan)) {
      const group = byId.get(entry.ownerId);
      if (group) group.references.push(entry);
      if (!isVenuePiece(entry.piece)) continue;
      if (group?.set.kind === entry.piece.type) group.targets.push(entry);
      else unregistered.push({key: entry.token, set: null, targets: [entry], references: []});
    }
    const registered = [...byId.values()].filter(({set, targets}) => set.kind === "seri"
      || (set.kind === "curtain" && (set.curtainKind === "scrim" || targets.length > 0)));
    return [...registered, ...unregistered].map(group => {
      const kind = group.set?.kind || group.targets[0].piece.type;
      const seen = new Set();
      const repeated = group.targets.some(({content, stashed}) => {
        if (stashed) return false;
        if (seen.has(content)) return true;
        seen.add(content);
        return false;
      });
      const explicit = !group.set || repeated || group.references.length !== group.targets.length
        || (kind === "curtain" && !group.set.venueFrontScrim && !venuePlacement(group.set));
      return {...group, kind, explicit};
    });
  }

  function planVenueEdit(group, tokens, form, size, dimMeta) {
    const placement = placementFromMetres(form, size);
    if (!placement) return null;
    const dims = {};
    for (const key of venueDimKeys[group.kind]) {
      const {min, max} = dimMeta(group.kind, key);
      const value = form[key];
      if (!Number.isFinite(value) || value < min || value > max) return null;
      dims[key] = value;
    }
    const selected = new Set(tokens);
    const targets = group.explicit ? group.targets.filter(target => selected.has(target.token)) : group.targets;
    if (group.explicit && (!targets.length || targets.length !== selected.size)) return null;
    const split = !group.set || group.references.length !== targets.length;
    const sameDims = !split && Object.entries(dims).every(([key, value]) => group.set.dims?.[key] === value);
    const samePlacement = value => value && Object.entries(placement).every(([key, n]) => value[key] === n);
    if (sameDims && samePlacement(venuePlacement(group.set)) && targets.every(({piece}) => samePlacement(piece))) return null;
    return {group, dims, placement, targets, split, count: new Set(targets.map(({scene}) => scene.id)).size};
  }

  // Only edit the disposable project candidate. In a split, the old registration
  // remains the dimension source for every occurrence the user left unchecked.
  function applyVenueEdit(project, {group, dims, placement, targets, split}, makeRegistration) {
    const set = split ? makeRegistration(group) : group.set;
    if (split) project.sets.push(set);
    set.dims = {...set.dims, ...dims};
    set.venuePlacement = placement;
    if (group.kind === "curtain") {
      set.curtainKind = "scrim";
      // Only the original registration keeps the front-scrim designation on a split.
      if (split) delete set.venueFrontScrim;
    }
    for (const {piece, content, stashed, ownerId} of targets) {
      piece.venuePlacementBefore ??= placementOf(piece);
      Object.assign(piece, placementOf(placement));
      if (stashed) {
        if (ownerId !== set.id) {
          Object.defineProperty(content.stashed, set.id, {value: piece, enumerable: true, writable: true, configurable: true});
          delete content.stashed[ownerId];
        }
      } else {
        if (ownerId !== set.id) piece.setId = set.id;
        piece.dims = {...piece.dims, ...dims};
      }
    }
    return set;
  }

  window.SHOSAI_STAGE_MACHINERY = Object.freeze({
    isMaskingCurtain,
    isVenuePiece, placementDiffers, standingSceneryDifference, inheritMcpPlacement, STANDING_SCENERY_NOTICE,
    venueDimKeys, venuePlacement, placementInMetres, placementFromMetres, venueGroups, planVenueEdit, applyVenueEdit,
    STORAGE_KEY, SOURCE_NOTE, mechVal, machineryParts, effectivePlacement,
    builtInPresets, loadPresetLibrary, expandPreset,
  });
})();
