(() => {
  "use strict";

  function updateNativePreview(orientation, remember) {
    const bridge = window.webkit?.messageHandlers?.gammaPrintPreview;
    if (!bridge) return false;
    try {
      bridge.postMessage({ orientation, remember });
      return true;
    } catch (_) { return false; }
  }

  function savedBrowserPreviewSize(orientation) {
    try {
      const size = JSON.parse(window.localStorage.getItem(`gamma:stage-print-window-size:${orientation}`));
      if (Array.isArray(size) && size.length === 2 && size.every(value => Number.isSafeInteger(value) && value > 0)) {
        return size;
      }
    } catch (_) { /* Storage can be unavailable in a popup. */ }
    return null;
  }

  function browserPreviewSize(orientation) {
    const saved = savedBrowserPreviewSize(orientation);
    const [width, height] = saved || (orientation === "portrait" ? [210, 297] : [297, 210]);
    const { availWidth, availHeight } = window.screen;
    const scale = Math.min(saved ? 1 : Infinity, availWidth / width, availHeight / height);
    return [Math.max(1, Math.floor(width * scale)), Math.max(1, Math.floor(height * scale))];
  }

  function resizeBrowserPreview([width, height]) {
    // A browser can refuse to resize/move its popup, or open it in a tab.
    // The paper has already changed and remains usable in either case.
    const { availWidth, availHeight, availLeft, availTop } = window.screen;
    const { screenX, screenY, outerWidth, outerHeight } = window;
    if (width === outerWidth && height === outerHeight) return;
    let x = Math.floor(screenX + (outerWidth - width) / 2);
    let y = Math.floor(screenY + (outerHeight - height) / 2);
    if (Number.isFinite(availLeft)) x = Math.max(availLeft, Math.min(availLeft + availWidth - width, x));
    if (Number.isFinite(availTop)) y = Math.max(availTop, Math.min(availTop + availHeight - height, y));
    try {
      window.resizeTo(width, height);
      // The browser can apply a resize asynchronously. Moving with the old
      // dimensions can overwrite the pending resize.
      window.requestAnimationFrame(() => {
        if (window.outerWidth === width && window.outerHeight === height) {
          try { window.moveTo(x, y); } catch (_) { /* The browser can refuse to move. */ }
        }
      });
    } catch (_) { /* Window management is optional. */ }
  }

  function bindBrowserPreviewSize(orientation) {
    const outerSize = () => [window.outerWidth, window.outerHeight];
    const equal = (a, b) => a?.[0] === b[0] && a?.[1] === b[1];
    let observed = outerSize();
    let requested = browserPreviewSize(orientation);
    if (equal(requested, observed)) requested = null;
    function remember(size) {
      if (!size.every(value => Number.isSafeInteger(value) && value > 0)) return;
      const key = `gamma:stage-print-window-size:${orientation}`;
      try {
        const value = JSON.stringify(size);
        if (window.localStorage.getItem(key) !== value) window.localStorage.setItem(key, value);
      } catch (_) { /* The preview works without remembered dimensions. */ }
    }
    window.addEventListener("resize", () => {
      const size = outerSize();
      if (equal(observed, size)) return;
      observed = size;
      if (!equal(requested, size)) remember(size);
      requested = null;
    });
    window.addEventListener("pagehide", () => {
      const size = outerSize();
      // An ignored resize must not save the previous orientation's size here.
      if (equal(observed, size) && requested && !equal(requested, size)) return;
      // A close records a pending manual resize or initializes the preference.
      // A window fitted to a smaller screen leaves the saved size intact.
      if ((!equal(observed, size) && !equal(requested, size)) || !savedBrowserPreviewSize(orientation)) remember(size);
    });
    return (value) => {
      if (value === orientation) return;
      const size = outerSize();
      if (!equal(observed, size) && !equal(requested, size)) remember(size);
      orientation = value;
      observed = size;
      requested = browserPreviewSize(value);
      resizeBrowserPreview(requested);
    };
  }

  function bindStagePrint() {
    const preview = document.getElementById("stage-print-preview");
    const orientation = document.getElementById("print-orientation");
    const images = [...document.querySelectorAll(".pics img")];
    const refreshPreview = preview ? bindStagePreview(preview, orientation) : () => {};
    const resizePreview = updateNativePreview(orientation.value, false)
      ? (value) => updateNativePreview(value, true)
      : bindBrowserPreviewSize(orientation.value);
    document.getElementById("stage-print-button").addEventListener("click", () => window.print());
    images.forEach(img => { img.dataset.paper = img.src; });
    document.getElementById('print-paper').addEventListener('change', function (event) {
      const copies = preview?.shadowRoot.querySelectorAll(".pics img") || [];
      for (const img of [...images, ...copies]) {
        img.src = event.target.checked ? img.dataset.paper : img.dataset.dark;
      }
    });
    orientation.addEventListener('change', function (event) {
      const value = event.target.value;
      if (value !== "portrait" && value !== "landscape") return;
      document.getElementById('print-page-orientation').textContent = '@page { size: A4 ' + value + '; margin: 10mm; }';
      try {
        window.opener?.sessionStorage.setItem("gamma:stage-print-orientation", value);
      } catch (_) { /* Changing the paper still works if the opener is inaccessible. */ }
      refreshPreview();
      // The Mac bridge can also remember the choice in the editor WebView when
      // this blob document has no access to the opener's sessionStorage.
      resizePreview(value);
    });
    var radios = document.querySelectorAll('.print-toggle input[type="radio"]');
    function applyPrintLayout() {
      var selected = document.querySelector('.print-toggle input[type="radio"]:checked');
      var twoUp = selected && selected.value === '2';
      document.body.classList.toggle('two-up', twoUp);
      var scenes = document.querySelectorAll('section.scene');
      scenes.forEach(function (scene, index) {
        scene.classList.toggle('pb', twoUp && (index + 1) % 2 === 0);
      });
      refreshPreview();
    }
    radios.forEach(function (radio) {
      radio.addEventListener('change', applyPrintLayout);
    });
    bindPrintItems(applyPrintLayout);
    applyPrintLayout();
  }

  function bindPrintItems(applyPrintLayout) {
    const controls = document.getElementById("print-items");
    if (!controls) return;
    const checkboxes = [...controls.querySelectorAll('input[type="checkbox"]')];
    const items = [...document.querySelectorAll("section.scene [data-print-item]")];
    const metadata = [...document.querySelectorAll(".scene .meta")].filter(meta => meta.children.length);
    const times = document.querySelectorAll(".times:is([data-print-hold], [data-print-move])");
    const tables = [...document.querySelectorAll("body > section.scene[data-print-item]")]
      .map(section => [section, document.createComment("print table")]);

    controls.addEventListener("change", () => {
      const excluded = new Set(checkboxes.filter(box => !box.checked).map(box => box.value));
      for (const item of items) item.hidden = excluded.has(item.dataset.printItem);
      for (const meta of metadata) meta.hidden = [...meta.children].every(item => item.hidden);
      for (const time of times) {
        const visible = ["hold", "move"].filter(key => !excluded.has(key))
          .map(key => time.getAttribute(`data-print-${key}`)).filter(Boolean);
        time.textContent = visible.join(" / ");
        time.hidden = !visible.length;
      }
      // Keep excluded tables out of both the two-up count and :last-of-type.
      for (const [section, marker] of tables) {
        if (excluded.has(section.dataset.printItem)) section.replaceWith(marker);
        else marker.replaceWith(section);
      }
      applyPrintLayout();
    });
  }

  function bindStagePreview(preview, orientation) {
    const shadow = preview.attachShadow({ mode: "open" });
    const shared = document.createElement("style");
    // Reuse the paper's typography and diagrams without importing its print rules.
    shared.textContent = [...document.getElementById("stage-print-styles").sheet.cssRules]
      .filter(rule => rule.selectorText && !["body", ".print-toggle"].includes(rule.selectorText))
      .map(rule => rule.cssText.replace(/^body\.two-up /, ":host(.two-up) ")).join("\n");
    const stack = document.createElement("div");
    stack.className = "sheets";
    shadow.append(shared, document.getElementById("stage-print-sheet-style").content.cloneNode(true), stack);
    const source = [...document.querySelectorAll("body > :is(h1, .stamp, h2.section, section.scene)")];
    let ready = false;
    let fitFrame = 0;

    function fitSheets() {
      const first = stack.firstElementChild;
      if (!first || !preview.getClientRects().length) return;
      const paper = getComputedStyle(first.firstElementChild);
      const width = parseFloat(paper.width);
      const height = parseFloat(paper.height);
      const bounds = preview.getBoundingClientRect();
      // Keep the whole first sheet below the controls, even while scrolled.
      const top = bounds.top + window.scrollY;
      const bottomMargin = parseFloat(getComputedStyle(document.body).marginBottom);
      const availableHeight = Math.max(1, document.documentElement.clientHeight - top - bottomMargin);
      const scale = Math.min(bounds.width / width, availableHeight / height);
      stack.style.setProperty("--preview-width", `${width * scale}px`);
      stack.style.setProperty("--preview-scale", first.getBoundingClientRect().width / width);
    }

    function scheduleFit() {
      if (fitFrame) return;
      fitFrame = window.requestAnimationFrame(() => {
        fitFrame = 0;
        fitSheets();
      });
    }

    function refresh() {
      if (!ready) return;
      const twoUp = document.body.classList.contains("two-up");
      preview.classList.toggle("two-up", twoUp);
      preview.classList.toggle("portrait", orientation.value === "portrait");
      const sheets = [];
      let flow;
      for (const original of source) {
        if (!original.isConnected) continue;
        if (!flow) {
          const sheet = document.createElement("div");
          sheet.className = "sheet";
          sheet.innerHTML = '<div class="paper"><div class="sheet-window"><div class="sheet-flow"></div></div></div>';
          flow = sheet.querySelector(".sheet-flow");
          sheets.push(sheet);
        }
        const copy = original.cloneNode(true);
        const originals = original.querySelectorAll(".pics img");
        copy.querySelectorAll(".pics img").forEach((image, index) => {
          const from = originals[index];
          image.width = from.naturalWidth || from.width;
          image.height = from.naturalHeight || from.height;
        });
        flow.append(copy);
        if (original.matches("section.scene") && (!twoUp || original.classList.contains("pb"))) flow = null;
      }
      stack.replaceChildren(...sheets);
      preview.dataset.ready = "";
      document.body.dataset.stagePrintPreview = "";
      fitSheets();

      // Each forced page group can overflow into more columns. The browser
      // fragments this flow at line/table boundaries at the paper width.
      // Show each resulting column through its own A4 sheet.
      const continuations = sheets.map(sheet => {
        const flow = sheet.querySelector(".sheet-flow");
        const bounds = flow.getBoundingClientRect();
        let last = 0;
        for (const block of flow.children) for (const rect of block.getClientRects()) {
          last = Math.max(last, Math.round((rect.left - bounds.left) / bounds.width));
        }
        return [sheet, last];
      });
      for (const [sheet, last] of continuations) {
        let previous = sheet;
        for (let column = 1; column <= last; column++) {
          const next = sheet.cloneNode(true);
          next.querySelector(".sheet-flow").style.setProperty("--preview-column", column);
          previous.after(next);
          previous = next;
        }
      }
    }

    window.addEventListener("load", async () => {
      await document.fonts.ready;
      ready = true;
      refresh();
      new ResizeObserver(scheduleFit).observe(preview);
      window.addEventListener("resize", scheduleFit);
    }, { once: true });
    return refresh;
  }

  function bindVenueReportPrint() {
    document.getElementById("venue-report-print").addEventListener("click", function () { window.print(); });
    document.addEventListener("keydown", function (event) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && !event.repeat && !event.isComposing && event.key.toLowerCase() === "p") {
        event.preventDefault();
        window.print();
      }
    });
  }

  function paginateCuePreview() {
    const pageH = Number(document.body.dataset.pageHeight);
    const margin = Number(document.body.dataset.pageMargin), inner = pageH - margin * 2;
    var papers = Array.prototype.slice.call(document.querySelectorAll(".cue-sheet-paper"));
    // 2枚目以降は次のページの頭へ（印刷の break-before: page と同じ位置）
    papers.forEach(function (paper, index) {
      if (index === 0) return;
      var top = paper.offsetTop - margin;
      var rest = top % inner;
      if (rest > 0) paper.style.marginTop = (inner - rest) + "px";
    });
    var total = Math.max(1, Math.ceil((document.body.scrollHeight - margin * 2) / inner));
    for (var page = 1; page < total; page += 1) {
      var line = document.createElement("div");
      line.className = "cue-sheet-preview-break";
      line.style.top = (margin + inner * page) + "px";
      var label = document.createElement("span");
      label.textContent = document.body.dataset.pageLabel + " " + (page + 1);
      line.appendChild(label);
      document.body.appendChild(line);
    }
  }

  function printCueWhenReady() {
    window.addEventListener("load", async function () {
      await document.fonts?.ready;
      await Promise.all(Array.from(document.images, function (image) {
        return image.complete ? Promise.resolve() : new Promise(function (resolve) {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", resolve, { once: true });
        });
      }));
      if (window.closed) return;
      window.focus();
      window.print();
    }, { once: true });
  }

  switch (document.body.dataset.stagePrintWindow) {
    case "stage": bindStagePrint(); break;
    case "venue": bindVenueReportPrint(); break;
    case "cue-preview": paginateCuePreview(); break;
    case "cue-auto": printCueWhenReady(); break;
  }
})();
