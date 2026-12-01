(() => {
  "use strict";

  function bindStagePrint() {
    document.getElementById("stage-print-button").addEventListener("click", () => window.print());
    document.querySelectorAll('.pics img').forEach(function (img) { img.dataset.paper = img.src; });
    document.getElementById('print-paper').addEventListener('change', function (event) {
      document.querySelectorAll('.pics img').forEach(function (img) { img.src = event.target.checked ? img.dataset.paper : img.dataset.dark; });
    });
    document.getElementById('print-orientation').addEventListener('change', function (event) {
      document.getElementById('print-page-orientation').textContent = '@page { size: A4 ' + (event.target.value === 'portrait' ? 'portrait' : 'landscape') + '; margin: 10mm; }';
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
    }
    radios.forEach(function (radio) {
      radio.addEventListener('change', applyPrintLayout);
    });
    applyPrintLayout();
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
