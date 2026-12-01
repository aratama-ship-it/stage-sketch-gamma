"use strict";
// Independent projection: never mutates editor data, source rows, or saved profiles.
window.ROSPages = (() => {
  const LIMIT = 200;
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const clone = node => {
    const copy = node.cloneNode(true);
    for (const el of [copy, ...copy.querySelectorAll("[id]")]) el.removeAttribute("id");
    for(const el of [copy,...copy.querySelectorAll("*")])el.classList.remove("is-col-selected","is-cell-selected","is-drop-target","is-dragging");
    copy.querySelectorAll("[data-screen-only]").forEach(el=>el.remove());
    return copy;
  };
  function sliceNode(node, start, end) {
    if (start === 0 && end === node.textContent.length) return clone(node);
    const copy = node.cloneNode(false), walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const points = []; let text, offset = 0;
    while ((text = walker.nextNode())) {
      points.push({node: text, start: offset, end: offset + text.length}); offset += text.length;
    }
    const a = points.find(p => start < p.end), b = points.find(p => end <= p.end && end > p.start);
    if (a && b) {
      const range = document.createRange();
      range.setStart(a.node, start - a.start); range.setEnd(b.node, end - b.start);
      copy.append(range.cloneContents());
    }
    return copy;
  }
  function blocks(cell, rowId, cuePreview) {
    return Array.from(cell.childNodes).filter(n => (n.nodeType === 1 || n.textContent.length) && !(n.nodeType===1&&n.hasAttribute("data-screen-only"))).map((n, i) => {
      const node = n.nodeType === 1 ? clone(n) : make("span", "", n.textContent);
      const text = node.textContent, atomic = node.tagName === "FIGURE" || (cuePreview && node.matches("[data-cue-link]"));
      const ends = [0];
      if (!atomic) {
        if (typeof Intl.Segmenter === "function") {
          for (const part of new Intl.Segmenter(undefined, {granularity: "grapheme"}).segment(text)) ends.push(part.index + part.segment.length);
        } else { for (const char of text) ends.push(ends.at(-1) + char.length); }
      }
      return {node, text, atomic, ends, start: 0, key: `${rowId}/${cell.dataset.columnId}/${i}`};
    });
  }
  // 2026-10-07 G1 #1: printed wording comes from the editor in the paper language; the defaults are the former Japanese texts.
  const JA_TEXT = Object.freeze({notSet: "未設定", runOfShow: "進行表", abbreviations: "LX＝照明 · SD＝音響 · VID＝映像 · STG＝舞台（略号）", continued: (no, part, first) => `${no} · 続き ${part} / CONTINUED · 先頭 p.${first}`});
  async function render({source, table, mount, portrait, scope, context, text = JA_TEXT, isCurrent = () => true}) {
    text = {...JA_TEXT, ...text};
    await document.fonts.ready;
    const images = [...table.querySelectorAll("img")];
    await Promise.all(images.map(async img => {
      try { await img.decode(); } catch { throw new Error("画像を読み込めません。詳細・備考の画像を確認してください。"); }
      if (!img.naturalWidth || !img.naturalHeight) throw new Error("画像の寸法を確認できません。");
    }));
    if (!isCurrent()) return null;
    const columns = Array.from(table.querySelectorAll("thead th")).filter(c => !c.hidden).map(th => ({
      id: th.dataset.columnId, label: th.firstChild.textContent + (th.querySelector("small") ? " / " + th.querySelector("small").textContent : ""), heading: clone(th),
      width: table.querySelectorAll("col")[th.cellIndex].style.width,
      compact: ["no", "start", "duration", "item"].includes(th.dataset.columnId)
    }));
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    const pages = [];
    const cuePreview = mount.hasAttribute("data-cue-preview");
    mount.replaceChildren(); mount.hidden = false; mount.dataset.portrait = String(portrait);
    let weights = columns.map(c => `${parseFloat(c.width)}fr`).join(" ");
    function newPage() {
      if (pages.length >= LIMIT) throw new Error(`200ページを超えます。項目数や長文を見直してください。編集内容は保持しています。`);
      const first=pages.length===0,page=make("article","output-page");
      let header;
      if(first){header=clone(source.querySelector(".paper-header"));header.className="page-heading";}
      else{header=make("div","page-heading slim");const title=source.querySelector('[data-direct-info="title"]')?.textContent||source.querySelector('#paper-info-title')?.textContent||text.notSet,revision=source.querySelector('[data-direct-info="revision"]')?.textContent||source.querySelector('#paper-info-revision')?.textContent||text.notSet;header.append(make('span','',`${title} · ${text.runOfShow} · ${revision}`),make('span','page-number','000 / 000'));}
      const intro=first?make("div","page-intro"):null,body=make("div","page-body"),content=make("div","page-content");
      if(first&&scope)intro.append(make('p','',scope));if(first&&context)intro.append(make('p','',context));
      if (!portrait) {
        content.setAttribute("role", "table"); content.setAttribute("aria-label", "進行表");
        const labels = make("div", "pg-labels"); labels.setAttribute("role", "row"); labels.style.gridTemplateColumns = weights;
        for (const col of columns) { const label = make("div", "pg-label"); label.dataset.columnId = col.id; label.setAttribute("role", "columnheader"); label.append(...clone(col.heading).childNodes); labels.append(label); }
        content.append(labels);
      }
      body.append(content);
      const foot = make("footer", "page-footer");
      foot.append(make("span", "", text.abbreviations), make("span", "page-number", "000 / 000"));
      page.append(header);if(intro)page.append(intro);page.append(body,foot); mount.append(page);
      const state = {page, body, content, count: 0, number: pages.length + 1}; pages.push(state);
      return state;
    }
    let page = newPage();
    if (!portrait) {
      // Fit headings and clock tokens at the selected print font without rewriting saved column ratios.
      // One shared set of widths keeps every row and the heading aligned on every page.
      const probe = make("div", "pg-cell"), token = make("span");
      probe.style.cssText = "position:absolute;visibility:hidden;width:max-content;white-space:nowrap";
      probe.append(token); page.content.append(probe);
      const minima = columns.map(col => {
        const heading=page.content.querySelector(`.pg-label[data-column-id="${col.id}"]`);
        const label=heading.cloneNode(true);
        label.style.cssText="position:absolute;visibility:hidden;width:max-content;white-space:nowrap";
        page.content.append(label);
        let width=label.offsetWidth+2;
        label.remove();
        if (col.id === "cues" && cuePreview) {
          probe.dataset.columnId = col.id;
          token.replaceChildren(...Array.from(table.querySelectorAll("[data-cue-link]"), link => {
            const copy = clone(link); copy.style.display = "flex"; copy.style.width = "max-content"; return copy;
          }));
          width = Math.max(width, probe.offsetWidth + 2);
          token.replaceChildren();
        }
        if (!["no", "tc", "start", "duration"].includes(col.id)) return width;
        probe.dataset.columnId = col.id;
        for (const row of rows) {
          const cell = [...row.cells].find(c => c.dataset.columnId === col.id);
          if (!cell) continue;
          probe.style.cssText=cell.style.cssText+";position:absolute;visibility:hidden;width:max-content;white-space:nowrap";token.textContent = cell.textContent;
          width = Math.max(width, probe.offsetWidth + 2);
        }
        return width;
      });
      probe.remove();
      const available = page.content.clientWidth, fixed = new Map();
      const original = columns.map(col => parseFloat(col.width));
      for (let pass = 0; pass < columns.length; pass++) {
        const remaining = available - [...fixed.values()].reduce((a, b) => a + b, 0);
        const weight = original.reduce((n, value, i) => n + (fixed.has(i) ? 0 : value), 0);
        const unmet = original.map((value, i) => ({i, size: remaining * value / weight}))
          .filter(({i, size}) => !fixed.has(i) && size < minima[i]);
        if (!unmet.length) break;
        for (const {i} of unmet) fixed.set(i, minima[i]);
      }
      if (fixed.size) {
        const remaining = available - [...fixed.values()].reduce((a, b) => a + b, 0);
        const weight = original.reduce((n, value, i) => n + (fixed.has(i) ? 0 : value), 0);
        weights = original.map((value, i) => `${fixed.get(i) ?? remaining * value / weight}px`).join(" ");
        page.content.querySelector(".pg-labels").style.gridTemplateColumns = weights;
      }
    }
    const slack = parseFloat(getComputedStyle(mount).getPropertyValue("--page-fit-slack"));
    const fits = () => page.content.getBoundingClientRect().bottom <= page.body.getBoundingClientRect().bottom - slack;
    function rowShell(rowId, part, firstPage, no, sourceRow) {
      const fragment = make("div", "pg-row"); fragment.dataset.itemId=sourceRow.dataset.itemId||rowId;fragment.dataset.rowKind=sourceRow.dataset.rowKind||"scene"; fragment.dataset.rowId = rowId; fragment.dataset.part = part;
      const cells = new Map();
      if (part > 1) fragment.append(make("div", "pg-continuation", text.continued(no, part, firstPage)));
      const grid = make("div", "pg-grid"), summary = make("div", "pg-summary"), fields = make("div", "pg-fields");
      if (!portrait) { grid.style.gridTemplateColumns = weights; grid.setAttribute("role", "row"); fragment.setAttribute("role", "rowgroup"); }
      for (const col of columns) {
        const field = make("div", `pg-cell${col.compact ? " compact" : ""}`); field.dataset.columnId = col.id; if (!portrait) field.setAttribute("role", "cell");
        const original=Array.from(sourceRow.cells).find(c=>c.dataset.columnId===col.id);if(original?.dataset.align)field.dataset.align=original.dataset.align;if(original)field.style.cssText=original.style.cssText;
        if (portrait) field.append(make("div", "pg-field-label", col.label));
        const content = make("div", "pg-cell-content"); field.append(content); cells.set(col.id, content);
        (portrait ? (col.compact ? summary : fields) : grid).append(field);
      }
      if (portrait) { if (summary.children.length) grid.append(summary); if (fields.children.length) grid.append(fields); }
      fragment.append(grid); page.content.append(fragment);
      return {fragment, cells};
    }
    function output(block, end = block.text.length) {
      const node = block.atomic ? clone(block.node) : sliceNode(block.node, block.start, end);
      node.classList.add("pg-block"); node.dataset.sourceBlock = block.key;
      node.dataset.sourceStart = block.start; node.dataset.sourceEnd = end;
      // Reserve intrinsic geometry before a cloned image's decode microtask.
      for (const img of node.querySelectorAll("img")) {
        const original = images.find(x => x.src === img.src);
        if (original) { img.width = original.naturalWidth; img.height = original.naturalHeight; }
      }
      return node;
    }
    let continuationCount = 0,lastHead=null;
    function headShell(row){const node=make('div','pg-row pg-head');node.dataset.rowId=row.dataset.rowId;node.dataset.itemId=row.dataset.itemId;node.dataset.rowKind='head';node.setAttribute('role','rowgroup');node.append(...clone(row.cells[0]).childNodes);page.content.append(node);return node;}
    function nextPageWithHead(){
      const carry=lastHead&&page.content.lastElementChild===lastHead?lastHead:null;
      if(carry){carry.remove();page.count--;}
      page=newPage();
      if(carry){page.content.append(carry);page.count++;}
    }
    try {
      for (const [index, row] of rows.entries()) {
        if (!isCurrent()) { mount.replaceChildren(); return null; }
        const id = row.dataset.rowId || `row-${index + 1}`;
        if(row.dataset.rowKind==='head'){
          const head=headShell(row);if(!fits()&&page.count){head.remove();page=newPage();page.content.append(head);}
          if(!fits())throw new Error(`${row.dataset.no}のシーン見出しが1ページに収まりません。名称・担当を短くしてください。内容は保持しています。`);
          page.count++;lastHead=head;continue;
        }
        const visible = Array.from(row.cells).filter(c => !c.hidden), no = visible.find(c => c.dataset.columnId === "no")?.textContent || String(index + 1);
        const queues = new Map(visible.map(cell => [cell.dataset.columnId, blocks(cell, id, cuePreview)]));
        let part = 1, firstPage = page.number;
        let shell = rowShell(id, part, firstPage, no, row);
        for (const [colId, queue] of queues) for (const block of queue) shell.cells.get(colId).append(output(block));
        if (fits()) { page.count++;lastHead=null; continue; }
        shell.fragment.remove();
        // Keep a short item whole, and start oversized items on a fresh page.
        if (page.count) { nextPageWithHead(); firstPage = page.number; }
        shell = rowShell(id, part, firstPage, no, row);
        for (const [colId, queue] of queues) for (const block of queue) shell.cells.get(colId).append(output(block));
        if (fits()) { page.count++;lastHead=null; continue; }
        shell.fragment.remove();
        while ([...queues.values()].some(q => q.length)) {
          shell = rowShell(id, part, firstPage, no, row);
          let progress = 0;
          if (part > 1) {
            for (const cell of visible) {
              const colId = cell.dataset.columnId;
              const repeated = ["no", "scene", "start", "duration"].includes(colId) || (["trigger", "standby"].includes(colId) && cell.textContent.length <= 120);
              if (repeated && !queues.get(colId).length) {
                const content = shell.cells.get(colId), repeat = make("div", "pg-repeat"); repeat.dataset.repeat = "true";
                repeat.append(...clone(cell).childNodes); content.append(repeat);
                if (!fits()) repeat.remove();
              }
            }
          }
          for (const [colId, queue] of queues) {
            const cell = shell.cells.get(colId);
            while (queue.length) {
              const block = queue[0], candidate = output(block); cell.append(candidate);
              if (fits()) { queue.shift(); progress++; continue; }
              candidate.remove();
              if (block.atomic) break;
              const ends = block.ends.filter(e => e > block.start);
              let low = 0, high = ends.length - 1, best = block.start;
              while (low <= high) {
                const middle = (low + high) >> 1, node = output(block, ends[middle]); cell.append(node);
                if (fits()) { best = ends[middle]; low = middle + 1; } else high = middle - 1;
                node.remove();
              }
              if (best > block.start) {
                // Prefer complete paragraphs. If one paragraph is taller than a page,
                // divide at grapheme boundaries without losing or duplicating bytes.
                const paragraph = block.text.lastIndexOf("\n", best - 1) + 1;
                if (paragraph > block.start) best = paragraph;
                cell.append(output(block, best)); block.start = best; progress++;
              }
              break;
            }
          }
          if (!progress) {
            const colId = [...queues].find(([, q]) => q.length)?.[0];
            const col = columns.find(c => c.id === colId);
            throw new Error(`${no}の「${col?.label || colId}」が1ページに収まりません。画像の説明文などを短くするか、詳細・備考へ分けてください。内容は省略していません。`);
          }
          page.count++;lastHead=null;
          if ([...queues.values()].some(q => q.length)) { part++; continuationCount++; page = newPage(); }
        }
        // Let a browser paint between source rows on large documents.
        if (index % 10 === 9) await new Promise(resolve => requestAnimationFrame(resolve));
      }
      if (!isCurrent()) return null;
      pages.forEach((p, index) => {
        p.page.dataset.page = index + 1; p.page.setAttribute("aria-label", `${index + 1} / ${pages.length}ページ`);
        p.page.querySelectorAll(".page-number").forEach(n=>n.textContent = `${index + 1} / ${pages.length}`);
      });
      return {pages: pages.length, continuations: continuationCount};
    } catch (error) { mount.replaceChildren(); throw error; }
  }
  return Object.freeze({render, LIMIT});
})();
