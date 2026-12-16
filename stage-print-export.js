// The stage print window's photo preparation and paper layout, loaded on demand.
(() => {
  "use strict";
  const PRINT_IMAGE_TIMEOUT_MS = 5000;
  const PRINT_IMAGES_TOTAL_TIMEOUT_MS = 10000;
  const PAPER_GRID_STROKE = "#b8b8b8";

  async function preparePrintImages(project, rows, view, { photoImage, photoCache }) {
    const job = { images: new Map(), failed: new Set(), fallback: null };
    // All photoImage consumers read scene.photo.id or piece.imageId. Plan
    // diagrams do not paint photos. Count only images actually drawn later.
    const sources = new Set();
    if (view !== "plan") for (const row of rows) {
      if (row.photo) sources.add(project.photos?.[row.photo.id]);
      for (const piece of row.pieces || []) {
        if (piece.imageId) sources.add(project.photos?.[piece.imageId]);
      }
    }
    const deadline = Date.now() + PRINT_IMAGES_TOTAL_TIMEOUT_MS;
    await Promise.all([...sources].map(src => new Promise(resolve => {
      job.images.set(src, null);
      if (!src) { resolve(); return; }
      // Start/reuse the editor's cache, never create a second image loader.
      photoImage(src);
      const image = photoCache.get(src);
      if (!image) { resolve(); return; }
      let settled = false, decoding = false;
      const finish = success => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        image.removeEventListener("load", loaded);
        image.removeEventListener("error", failed);
        if (success && image.naturalWidth) job.images.set(src, image);
        resolve();
      };
      const failed = () => finish(false);
      const loaded = () => {
        if (settled || decoding) return;
        if (!image.naturalWidth) { finish(false); return; }
        decoding = true;
        if (typeof image.decode !== "function") { finish(true); return; }
        try { Promise.resolve(image.decode()).then(() => finish(true), failed); }
        catch (_) { finish(false); }
      };
      const timer = setTimeout(failed, Math.max(0, Math.min(PRINT_IMAGE_TIMEOUT_MS, deadline - Date.now())));
      image.addEventListener("load", loaded);
      image.addEventListener("error", failed);
      if (image.complete) loaded();
    })));
    return job;
  }

  function* buildPrintPage(win, { view, rows, imageJob, orientation: requestedOrientation }, {
    project, W, H, drawPrintDiagram, languageValue, featureOn, tx, escapeHtml, defaultOrientation,
    pieceLabel, finite, formatAudioDuration, propSceneSummary, propMovesBetweenScenes,
    onStageArea, bamiriPosition, lightCueChanges, registeredProps, propPlotState,
    propPlotStateChanged, propHolderName, render, stagePrintWindowScriptTag, announce,
  }) {
    const PRINT_ITEMS = {
      hold: "見せる時間",
      move: "次へ移動",
      description: "シーンの説明",
      diagram: "舞台図",
      cast: "舞台上の演者",
      propsPlot: "小道具の香盤表",
      props: "小道具・受け渡し",
      positions: "立ち位置の表",
      lightCues: "明かりのQシート",
    };
    const includedItems = new Set();
    function itemAttribute(key) {
      includedItems.add(key);
      return `data-print-item="${key}"`;
    }

    const views = view === "both" ? ["front", "plan"] : [view];
    const selectedIds = new Set(rows.map(row => row.id));
    const allRows = project.scenes;
    const allScenes = allRows.filter(row => row.kind === "scene");
    const printRows = allRows.filter((row, index) => {
      if (row.kind !== "section") return selectedIds.has(row.id);
      for (let k = index + 1; k < allRows.length && allRows[k].depth > row.depth; k++) {
        if (selectedIds.has(allRows[k].id)) return true;
      }
      return false;
    });
    if (!rows.length) { win.close(); announce("印刷するシーンがありません。"); return; }
    const keepScene = project.activeSceneId;
    let printPaperSurface = false;
    const canvases = Object.fromEntries(views.map(view => {
      const canvas = document.createElement("canvas"); canvas.width = W * 2; canvas.height = H * 2;
      return [view, canvas];
    }));
    // Bind native methods to the original context. Only the paper rendition
    // darkens diagram strokes/text; costume and object fill colors are retained.
    const printContext = canvas => {
      const context = canvas.getContext("2d");
      return new Proxy(context, {
        get(target, key) {
          // Set the grid ink directly so the paper proxy leaves it light.
          if (key === "setPaperGridStroke" && printPaperSurface) return () => {
            target.strokeStyle = PAPER_GRID_STROKE;
            return true;
          };
          if (key === "fillText" || key === "strokeText") return (...args) => {
            target.save(); if (printPaperSurface) { target.fillStyle = "#202020"; target.strokeStyle = "#202020"; }
            try { return target[key](...args); } finally { target.restore(); }
          };
          if (key === "drawImage") return (image, ...args) => {
            // A missing-image card is a paper annotation, not projected light:
            // screen blending or scrim opacity must not erase its black text.
            if (image === imageJob?.fallback) {
              target.save(); target.globalAlpha = 1; target.globalCompositeOperation = "source-over"; target.filter = "none";
              try { return target.drawImage(image, ...args); } finally { target.restore(); }
            }
            return target.drawImage(image, ...args);
          };
          const value = target[key]; return typeof value === "function" ? value.bind(target) : value;
        },
        set(target, key, value) {
          if (printPaperSurface && key === "strokeStyle" && typeof value === "string") value = "#404040";
          target[key] = value; return true;
        }
      });
    };
    const contexts = Object.fromEntries(views.map(view => [view, printContext(canvases[view])]));
    const en = languageValue(() => true, () => false);
    const parts = [];
    // セクション見出しも順番どおりに差し込む
    let sceneN = 0;
    let previousScene = null;
    let completed = 0;
    try {
    for (const row of printRows) {
      if (row.kind === "section") {
        parts.push(`<h2 class="section">${escapeHtml(row.title || "")}</h2>`);
        continue;
      }
      sceneN = allScenes.findIndex(scene => scene.id === row.id) + 1;
      previousScene = allScenes[sceneN - 2] || null;
      project.activeSceneId = row.id;
      const images = {};
      // Keep the renderer, canvas resolution, paper proxy and JPEG quality intact.
      // Only skip diagrams outside the selected view/scope; reuse canvases per row.
      for (const paper of [false, true]) {
        printPaperSurface = paper;
        for (const view of views) {
          // F-01: a reused canvas retains its current path (save/restore and
          // clearRect do not clear it), clips and drawing state. Start every
          // rendition as a fresh single-scene canvas, keeping its size/quality.
          canvases[view].width = W * 2;
          (images[view] ||= {})[paper ? "paper" : "dark"] =
            drawPrintDiagram(contexts[view], canvases[view], view, paper, imageJob);
        }
      }
      printPaperSurface = false;
      const cast = (row.pieces || []).filter((q) => q.type === "performer")
        .map((q) => pieceLabel(q)).filter(Boolean);
      const rh = row.rehearsal || {};
      const times = {};
      if (featureOn("sceneTiming")) {
        if (finite(rh.holdDurationSeconds, -1) >= 0) times.hold = en ? `show ${formatAudioDuration(rh.holdDurationSeconds)}` : `見せる ${formatAudioDuration(rh.holdDurationSeconds)}`;
        if (finite(rh.transitionToNextSeconds, -1) >= 0) times.move = en ? `move ${formatAudioDuration(rh.transitionToNextSeconds)}` : `次へ移動 ${formatAudioDuration(rh.transitionToNextSeconds)}`;
      }
      const timeAttributes = Object.entries(times).map(([key, value]) => {
        includedItems.add(key);
        return ` data-print-${key}="${escapeHtml(value)}"`;
      }).join("");
      const props = featureOn("propsplot") ? propSceneSummary(row, en) : [];
      const propMoves = featureOn("propsplot") ? propMovesBetweenScenes(previousScene, row, en) : [];
      parts.push(`<section class="scene">
  <header><span class="no">${sceneN}</span><h3>${escapeHtml(row.title || "")}</h3>
    <span class="times"${timeAttributes}>${escapeHtml(Object.values(times).join(" / "))}</span></header>
  ${row.note ? `<p class="desc" ${itemAttribute("description")}><span class="desc-label">${en ? "Scene description" : PRINT_ITEMS.description}</span>${escapeHtml(row.note)}</p>` : ""}
  <div class="pics" ${itemAttribute("diagram")}>
    ${views.map(view => `<img class="${view}" src="${images[view].paper}" data-dark="${images[view].dark}" alt="${tx(view === "front" ? "正面図" : "平面図")}">`).join("\n")}
  </div>
  <div class="meta">
    ${cast.length ? `<p class="cast" ${itemAttribute("cast")}>${en ? "On stage" : "舞台上"}: ${escapeHtml(cast.join(" / "))}</p>` : ""}
    ${props.length ? `<p class="prop-meta" ${itemAttribute("props")}>${en ? "Props" : "小道具"}: ${escapeHtml(props.join(" / "))}</p>` : ""}
    ${propMoves.length ? `<p class="prop-meta" ${itemAttribute("props")}>${en ? "Handoffs" : "受け渡し"}: ${escapeHtml(propMoves.join(en ? " / " : " ／ "))}</p>` : ""}
    ${bamiriTable(row)}
  </div>
</section>`);
      completed += 1;
      yield { done: completed, total: rows.length };
    }
    } finally {
      // Also release buffers when the preparation window closes or drawing fails.
      for (const canvas of Object.values(canvases)) { canvas.width = 0; canvas.height = 0; }
    }
    /* バミリ図: 立ち位置の実寸表。床にテープを貼る作業へそのまま持っていける */
    function bamiriTable(row) {
      if (!featureOn("bamiri")) return "";
      const people = (row.pieces || []).filter((q) => q.type === "performer" && onStageArea(q.u, q.v));
      if (!people.length) return "";
      const cells = people.map((q) => {
        const position = bamiriPosition(q, en);
        return `<tr><td>${escapeHtml(pieceLabel(q) || "?")}</td><td>${escapeHtml(position.across)}</td><td>${position.front}</td></tr>`;
      }).join("");
      return `<table class="bamiri" ${itemAttribute("positions")}><thead><tr><th>${en ? "Who" : "誰"}</th><th>${en ? "Across" : "左右"}</th><th>${en ? "From DS edge" : "ツラから"}</th></tr></thead><tbody>${cells}</tbody></table>`;
    }

    const printSceneRows = rows;

    /* 明かりのキューシート: シーンごとの点き・消え・強さの変化 */
    let cuesheetHtml = "";
    if (featureOn("cuesheet")) {
      const lines = [];
      printSceneRows.forEach((row, i2) => {
        const originalIndex = allScenes.findIndex(scene => scene.id === row.id);
        const prev = allScenes[originalIndex - 1] || { pieces: [] };
        const { on, off, changed } = lightCueChanges(prev, row);
        if (!on.length && !off.length && !changed.length) return;
        lines.push(`<tr><td>${i2 + 1} ${escapeHtml(row.title || "")}</td><td>${escapeHtml(on.join(" / "))}</td><td>${escapeHtml(off.join(" / "))}</td><td>${escapeHtml(changed.join(" / "))}</td></tr>`);
      });
      if (lines.length) {
        cuesheetHtml = `<section class="scene" ${itemAttribute("lightCues")}><header><h3>${en ? "Light Q sheet" : PRINT_ITEMS.lightCues}</h3></header>
<table class="cues"><thead><tr><th>${en ? "Scene" : "シーン"}</th><th>${en ? "On" : "点く"}</th><th>${en ? "Off" : "消える"}</th><th>${en ? "Level" : "強さ"}</th></tr></thead><tbody>${lines.join("")}</tbody></table></section>`;
      }
    }

    /* 小道具の香盤表。列が増えてもキューシートと同じ薄い罫線に留め、
       変化したセルだけを小さく強調して、図より目立たせない。 */
    let propsPlotHtml = "";
    const propsForPlot = registeredProps();
    if (featureOn("propsplot") && propsForPlot.length) {
      const plotRows = propsForPlot.map((prop) => {
        let before = null;
        const cells = printSceneRows.map((row) => {
          const entry = propPlotState(row, prop);
          const changed = before ? propPlotStateChanged(before, entry) : false;
          before = entry;
          const value = entry.kind === "held" ? propHolderName(entry.holder).slice(0, 8)
            : (entry.kind === "floor" ? (en ? "floor" : "床") : "");
          return `<td${changed ? ' class="changed"' : ""}>${escapeHtml(value)}</td>`;
        });
        return { name: escapeHtml(prop.name || ""), cells };
      });
      const plots = [];
      // Columns carry the original scene numbers (as the scene sections do), also when the print is scoped (v0.4.0 G-30/31).
      const sceneNumberOf = (row) => allScenes.findIndex((scene) => scene.id === row.id) + 1;
      for (let start = 0; start < printSceneRows.length; start += 12) {
        const rows = printSceneRows.slice(start, start + 12);
        const head = rows.map((row) => `<th title="${escapeHtml(row.title || "")}">${sceneNumberOf(row)}</th>`).join("");
        const body = plotRows.map((row) => `<tr><th>${row.name}</th>${row.cells.slice(start, start + 12).join("")}</tr>`).join("");
        plots.push(`<section class="scene props-plot" ${itemAttribute("propsPlot")}><header><h3>${en ? "Props plot" : PRINT_ITEMS.propsPlot} (${sceneNumberOf(rows[0])}–${sceneNumberOf(rows[rows.length - 1])})</h3></header>
<table class="cues props-plot-table"><thead><tr><th>${en ? "Prop" : "小道具名"}</th>${head}</tr></thead><tbody>${body}</tbody></table></section>`);
      }
      propsPlotHtml = plots.join("\n");
    }

    project.activeSceneId = keepScene;
    render();
    const title = escapeHtml(project.title || "");
    const orientation = requestedOrientation === "portrait" || requestedOrientation === "landscape"
      ? requestedOrientation : defaultOrientation;
    const html = `<!DOCTYPE html><html lang="${en ? "en" : "ja"}"><head><meta charset="utf-8">
<title>${title}</title>
<style id="stage-print-styles">
  body { font-family: 'Hiragino Kaku Gothic ProN', sans-serif; color: #1c1a17; margin: 24px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .stamp { color: #777; font-size: 12px; margin: 0 0 var(--print-stamp-gap, 18px); }
  .print-toggle { font-size: 12px; color: #555; margin: 0 0 14px; }
  h2.section { font-size: 15px; letter-spacing: 0.1em; border-bottom: 1px solid #999; padding-bottom: 4px; margin: var(--print-section-gap, 26px 0 10px); page-break-after: avoid; }
  .scene { page-break-inside: avoid; margin: 0 0 26px; }
  .scene header { display: flex; align-items: baseline; gap: 10px; border-bottom: 2px solid #1c1a17; padding-bottom: 4px; margin-bottom: 8px; }
  .scene .no { font-size: 18px; font-weight: bold; }
  .scene h3 { font-size: 16px; margin: 0; flex: 1; }
  .scene .times { font-size: 12px; color: #555; }
  .pics { display: flex; gap: 10px; }
  .pics img { display: block; border: 1px solid #ccc; }
  .pics .front { width: 58%; height: auto; }
  .pics .plan { width: 40%; height: auto; }
  .pics img:only-child { width: 100%; height: auto; box-sizing: var(--print-single-diagram-sizing, content-box); }
  body.two-up .pics .front { width: 44%; }
  body.two-up .pics .plan { width: 30%; }
  .meta { margin-top: var(--print-meta-gap, 6px); }
  /* シーンの説明は絵の前に置く。何が起きるシーンかを読んでから図を見る順番になる */
  .desc { font-size: 13px; line-height: 1.6; margin: 0 0 8px; white-space: pre-wrap; }
  .desc-label { display: inline-block; font-size: 10px; letter-spacing: 0.08em; color: #666;
                border: 1px solid #bbb; border-radius: 2px; padding: 1px 5px; margin-right: 8px;
                vertical-align: 1px; white-space: nowrap; }
  .cast, .prop-meta { font-size: 12px; color: #555; margin: 0; }
  table.bamiri, table.cues { border-collapse: collapse; font-size: 11px; margin-top: 6px; }
  table.bamiri th, table.bamiri td, table.cues th, table.cues td {
    border: 1px solid #bbb; padding: 2px 8px; text-align: left; }
  table.bamiri th, table.cues th { background: #eee; }
  table.props-plot-table { width: 100%; table-layout: fixed; }
  table.props-plot-table th, table.props-plot-table td { overflow-wrap: anywhere; padding: 2px 3px; }
  table.props-plot-table th:first-child { width: 20%; }
  table.props-plot-table td.changed { font-weight: 600; text-decoration: underline; text-decoration-color: #888; }
  :is([data-print-item], .times, .meta)[hidden] { display: none; }
  /* Tighten the space where an optional block was skipped. */
  .scene:has(> .desc[hidden]) > header,
  .scene:has(> .pics[hidden]) > .desc { margin-bottom: 4px; }
  .pics[hidden] + .meta { margin-top: 0; }
  .scene:has(> .pics[hidden]):not(:has(> .meta > :not([hidden]))) > .desc { margin-bottom: 0; }
  :is(.pics[hidden] + .meta, .meta:has(> [hidden])):not(:has(> p:not([hidden]))) > .bamiri { margin-top: 0; }
  /* Inherit the same spacing in the preview's shadow tree. The browser fits
     the resulting scene against the A4 page or column, at full diagram size. */
  body:has(#print-items input:not(:checked)) {
    --print-stamp-gap: 4px;
    --print-section-gap: 4px 0;
    --print-meta-gap: 4px;
    --print-heading-line-height: 1.2;
    --print-single-diagram-sizing: border-box;
  }
  :is(h1, .stamp, h2.section, .scene header, .meta) {
    line-height: var(--print-heading-line-height, normal);
  }
  @page { size: A4 ${orientation}; margin: 10mm; }
  @media screen {
    .print-toggle, .print-items {
      display: flex; align-items: center; flex-wrap: wrap; gap: 0 8px;
    }
    .print-toggle > label { white-space: nowrap; }
    .print-items { flex: 1 1 380px; min-width: 0; line-height: 1.5; }
    .print-items-label { font-weight: 600; }
    .print-items > label {
      display: inline-flex; align-items: center; min-width: 44px; min-height: 44px; white-space: nowrap;
    }
  }
  @media print {
    body { margin: 0; }
    .print-toggle { display: none; }
    .scene { page-break-after: always; margin-bottom: 0; }
    .scene:last-of-type { page-break-after: auto; }
    body.two-up .scene { page-break-after: auto; }
    body.two-up .scene.pb { page-break-after: always; }
  }
</style><style id="print-page-orientation"></style>
<style media="screen">
  #stage-print-preview[data-ready] { display: block; }
  body[data-stage-print-preview] > :is(h1, .stamp, h2.section, section.scene) {
    position: absolute; width: 1px; height: 1px; margin: 0; clip-path: inset(50%); overflow: hidden;
  }
</style>
<template id="stage-print-sheet-style"><style media="screen">
  :host { --paper-width: 297mm; --paper-height: 210mm; --paper-ratio: 297 / 210; }
  :host(.portrait) { --paper-width: 210mm; --paper-height: 297mm; --paper-ratio: 210 / 297; }
  .sheets { display: grid; justify-items: center; gap: 14px; }
  .sheet {
    position: relative; width: var(--preview-width);
    aspect-ratio: var(--paper-ratio);
    outline: 1px solid #ccc; overflow: hidden;
  }
  .paper {
    position: absolute; width: var(--paper-width); height: var(--paper-height);
    transform: scale(var(--preview-scale, 1)); transform-origin: top left;
  }
  .sheet-window { position: absolute; inset: 10mm; overflow: hidden; }
  .sheet-flow {
    height: 100%; columns: 1; column-fill: auto; column-gap: 0;
    transform: translateX(calc(-100% * var(--preview-column, 0)));
  }
  .sheet-flow .scene { margin-bottom: 0; }
</style></template></head><body data-stage-print-window="stage">
<h1>${title}</h1>
<p class="stamp">${escapeHtml(project.versionLabel || "v1")} · ${window.STAGE_TIME_DOMAIN.dateText(new Date(), en ? "en" : "ja")} · ${en ? "Stage Sketch print sheet" : "舞台スケッチ 印刷用"}</p>
<div class="print-toggle">
  <label><input type="checkbox" id="print-paper" checked> ${tx("紙向けの明るい地（白い床・黒い線）")}</label>
  <label>${tx("用紙の向き")} <select id="print-orientation"><option value="landscape"${orientation === "landscape" ? " selected" : ""}>${tx("横")}</option><option value="portrait"${orientation === "portrait" ? " selected" : ""}>${tx("縦")}</option></select></label>
  <button type="button" id="stage-print-button">${tx("印刷・PDF")}</button>
  <label><input type="radio" name="print-layout" value="1" checked> ${en ? "1 scene / page" : "1シーン/ページ"}</label>
  <label><input type="radio" name="print-layout" value="2"> ${en ? "2 scenes / page" : "2シーン/ページ"}</label>
  <div class="print-items" id="print-items" role="group" aria-labelledby="print-items-label">
    <span class="print-items-label" id="print-items-label">${escapeHtml(tx("印刷に含める項目"))}</span>
    ${Object.entries(PRINT_ITEMS).filter(([key]) => includedItems.has(key)).map(([key, label]) =>
      `<label><input type="checkbox" value="${key}" checked> ${escapeHtml(tx(label))}</label>`).join("\n    ")}
  </div>
</div>
${parts.join("\n")}
${cuesheetHtml}
${propsPlotHtml}
<div id="stage-print-preview" hidden aria-hidden="true"></div>
${stagePrintWindowScriptTag()}
</body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    win.addEventListener("load", () => URL.revokeObjectURL(url), { once: true });
    win.location.replace(url);
    if (!imageJob?.failed.size) announce("印刷用ページを開きました。ブラウザの印刷からPDFにできます。");
  }

  window.SHOSAI_STAGE_PRINT_EXPORT = Object.freeze({ preparePrintImages, buildPrintPage });
})();
