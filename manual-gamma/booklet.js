/* 言語と本文の読み込み。
 * 言語: ?lang=ja|en が最優先 → アプリの言語設定（localStorage gamma:shosai-stage-lang。ja 以外は英語版）→ 日本語。
 * 本文: 日本語は content/NN-*.js、英語は content/en/NN-*.js（節の id は両方で同じ＝#リンクがそのまま通じる）。
 * FILES の並びが部の順番（tools/check.mjs もこの配列を読む）。 */
function manualLanguage() {
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "ja" || q === "en") return q;
  try { const v = localStorage.getItem("gamma:shosai-stage-lang"); if (v) return v === "ja" ? "ja" : "en"; } catch (_) {}
  return "ja";
}

function loadRehearsalEditions() {
  // Read the app's release settings in a worker so its editor and licence bootstraps stay idle.
  const src = document.currentScript?.src;
  if (!src || typeof Worker !== "function") return null;
  let worker;
  try { worker = new Worker(src); } catch (_) { return null; }
  return new Promise(resolve => {
    worker.onmessage = ({ data }) => { worker.terminate(); resolve(data); };
    worker.onerror = () => { worker.terminate(); resolve([]); };
  });
}

async function loadBooklet() {
  const rehearsalConfig = loadRehearsalEditions();
  document.documentElement.lang = window.MANUAL_LANG = manualLanguage();
  // The app booklet builder and Mac bundler also read this chapter list from index.html.
  const FILES = JSON.parse(document.getElementById("manual-chapter-files").textContent.match(/\[[^\]]*\]/)[0]);
  window.MANUAL_PAGES_TRIAL = location.hostname === 'aratama-ship-it.github.io'
    && location.pathname.startsWith('/stage-sketch-gamma/');
  if (!window.MANUAL_PAGES_TRIAL && !window.GAMMA_MAC_GUIDANCE) {
    await new Promise(resolve => {
      const script = document.createElement('script');
      script.src = '../download/subscriber-guidance.js';
      script.onload = script.onerror = resolve;
      document.body.appendChild(script);
    });
  }
  window.MANUAL_SUBSCRIBER_DOWNLOADS = window.GAMMA_MAC_GUIDANCE ? await window.GAMMA_MAC_GUIDANCE.load() : false;
  const base = window.MANUAL_LANG === "en" ? "content/en/" : "content/";
  const list = ["content/_img-sizes.js", "content/_helpers.js"].concat(FILES.map((f) => base + f + ".js"));
  const results = await Promise.all(list.map((file) => new Promise((resolve) => {
    const sc = document.createElement("script");
    // Ordered classic scripts can fetch together but evaluate in insertion order.
    sc.async = false;
    sc.src = file + "?v=20261020-b47";
    sc.onload = () => resolve(null);
    sc.onerror = () => resolve(file);
    document.body.appendChild(sc);
  })));
  const failedFiles = results.filter(Boolean);
  const chapterCount = window.MANUAL?.chapters?.length ?? 0;
  const expectedChapters = FILES.length + 1; // 15-appendix registers two chapters.
  const helpersReady = Boolean(window.IMG_SIZES && window.IMG_SIZES_EN && window.H);
  const complete = !failedFiles.length && helpersReady && chapterCount === expectedChapters;
  const detail = { complete, failedFiles, helpersReady, chapterCount, expectedChapters };
  if (!complete) console.error("Incomplete booklet content", detail);
  const rehearsalEditions = rehearsalConfig ? await rehearsalConfig : [];
  window.addEventListener("manual-ready", () => renderBooklet(rehearsalEditions), { once: true });
  window.dispatchEvent(new CustomEvent("manual-ready", { detail }));
}

/* 器のふるまい: 目次・検索・深いリンク・図の拡大。文章は content/*.js から。 */
function renderBooklet(rehearsalEditions) {
  "use strict";
  if (!window.MANUAL?.chapters?.length) return;
  const edition = window.GAMMA_MANUAL_SCOPE.normalize(new URLSearchParams(location.search).get('edition'));
  let chapters = window.GAMMA_MANUAL_SCOPE.chaptersFor(window.MANUAL.chapters, edition);
  if (!rehearsalEditions.includes(edition ?? "studio")) {
    const rehearsalSections = new Set(["rehearsal-tab", "new-03-field"]);
    chapters = chapters.map(ch => ({ ...ch, sections: ch.sections.filter(sec => !rehearsalSections.has(sec.id)) }));
  }
  const M = { ...window.MANUAL, chapters };
  const LANG = window.MANUAL_LANG === "en" ? "en" : "ja";
  const UI = {
    ja: { skip: "本文へ", toc: "目次", tocWidth: "目次の幅", sideClose: "✕ 目次を閉じる", title: "使いかたの冊子", openAll: "すべて開く", closeAll: "すべて閉じる",
      openApp: "舞台スケッチγを開く ↗", betaBooklet: "β版の冊子（旧版）↗", kicker: "舞台スケッチ γ ・ 無料テスト版", findLabel: "この冊子から引く",
      placeholder: "例：保存 ／ 消えた ／ 盆 ／ セリフ ／ 3D ／ iPad", slashHint: "スラッシュキーで検索窓へ", clear: "✕ 消す", clearAria: "検索を消す",
      filter: "当たった節だけ残す", results: "検索結果", lbClose: "閉じる（Esc）",
      nohit: "この言葉では見つかりませんでした。別の言い方でもう一度どうぞ（症状の言葉でも引けます：「消えた」「動かない」「出てこない」）。それでも無ければ、アプリの〈感想を送る〉で聞いてください。冊子の側を直します。",
      ver: (v, d) => "対応 " + v + " ・ " + d + " 版", sideNote: (v) => "対応 " + v, updated: (d) => d + " 版",
      colophon: (v, d) => "舞台スケッチγ 使いかたの冊子 ・ " + d + " 版（対応 " + v + "）", docTitle: (v) => "使いかたの冊子 — 舞台スケッチ γ（" + v + "）",
      status: { verified: "実機で確認", sourced: "画面の文言から", unverified: "要確認" },
      legend: "本文の各節に付いている印の意味 — {v} この版の画面で動作・表示を確かめた ／ {s} アプリの画面・設定の文言から採った ／ {u} 動作を確かめていない。読むときは注意。",
      anchor: "この節のリンクをコピー", fig: "図", copied: "この節のリンクをコピーしました", link: "リンク: ", tocToggle: (t) => t + " の節を開く・閉じる",
      none: "見つかりません。別の言い方でどうぞ。", more: (n) => "ほか " + n + " 件。言葉を足すと絞れます。",
      count: (n) => n ? n + " 節が当たりました（↑↓で選び Enter で飛ぶ）" : "0 節",
      mismatch: (m, a) => "この冊子は " + m + " の画面で書いています。お使いのアプリは " + a + " です。画面が少し違うことがあります。アプリのアップデート履歴（ベルの印）も見てください。",
      switchTo: "English", switchAria: "Switch to English" },
    en: { skip: "Skip to content", toc: "Contents", tocWidth: "Table of contents width", sideClose: "✕ Close contents", title: "Guide Booklet", openAll: "Expand all", closeAll: "Collapse all",
      openApp: "Open Stage Sketch Gamma ↗", betaBooklet: "Beta booklet (old) ↗", kicker: "STAGE SKETCH GAMMA · free test version", findLabel: "Search this booklet",
      placeholder: "e.g. saving / disappeared / revolve / lines / 3D / iPad", slashHint: "Press / to jump to the search box", clear: "✕ Clear", clearAria: "Clear the search",
      filter: "Show matching sections only", results: "Search results", lbClose: "Close (Esc)",
      nohit: "Nothing matched those words. Try another way of putting it — symptoms work too (“disappeared”, “won't move”, “no sound”). If it still won't appear, ask through 〈Send feedback〉 in the app and we will mend the booklet.",
      ver: (v, d) => "For " + v + " · edition of " + d, sideNote: (v) => "For " + v, updated: (d) => "Edition of " + d,
      colophon: (v, d) => "Stage Sketch Gamma — Guide Booklet · edition of " + d + " (for " + v + ")", docTitle: (v) => "Guide Booklet — Stage Sketch Gamma (" + v + ")",
      status: { verified: "Checked on screen", sourced: "From the app's wording", unverified: "Not yet checked" },
      legend: "What the marks on each section mean — {v} checked on this version's screens ／ {s} taken from the app's screens and settings ／ {u} not yet checked; read with care.",
      anchor: "Copy a link to this section", fig: "Fig. ", copied: "Link to this section copied", link: "Link: ", tocToggle: (t) => "Show or hide the sections of " + t,
      none: "Nothing found. Try other words.", more: (n) => n + " more. Add a word to narrow it down.",
      count: (n) => n ? n + (n === 1 ? " section found" : " sections found") + " (↑↓ to choose, Enter to jump)" : "0 sections",
      mismatch: (m, a) => "This booklet was written against " + m + ". Your app is " + a + ", so some screens may differ. See the app's update history (the bell icon) too.",
      switchTo: "日本語", switchAria: "日本語に切り替える" }
  };
  const T = UI[LANG];
  document.querySelectorAll("[data-t]").forEach((el) => { const v = T[el.dataset.t]; if (typeof v === "string") el.textContent = v; });
  document.querySelectorAll("[data-ta]").forEach((el) => { el.dataset.ta.split(";").forEach((pair) => { const [attr, key] = pair.split(":"); if (typeof T[key] === "string") el.setAttribute(attr, T[key]); }); });
  const tagHtml = (k) => '<span class="tag st-' + k + '">' + T.status[k] + "</span>";
  document.getElementById("legend").innerHTML = T.legend.replace("{v}", tagHtml("verified")).replace("{s}", tagHtml("sourced")).replace("{u}", tagHtml("unverified"));
  const sw = document.getElementById("lang-switch");
  sw.textContent = T.switchTo; sw.setAttribute("aria-label", T.switchAria); sw.lang = LANG === "ja" ? "en" : "ja";
  sw.addEventListener("click", () => { const u = new URL(location.href); u.searchParams.set("lang", LANG === "ja" ? "en" : "ja"); location.href = u.toString(); });
  /* アプリから開いたとき ?app=v0.2.16 のように版が渡る。冊子の版と違えば知らせる。 */
  const appV = new URLSearchParams(location.search).get("app");
  const verNum = (v) => String(v || "").replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const newer = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  if (appV && newer(appV, M.appVersion)) { const vn = document.getElementById("version-note"); vn.textContent = T.mismatch(M.appVersion, "v" + appV.replace(/^v/, "")); vn.hidden = false; }
  const $ = (s, r) => (r || document).querySelector(s);
  const bodyEl = $("#body"), tocEl = $("#toc"), findEl = $("#find"), resultsEl = $("#results");
  const countEl = $("#find-count"), clearEl = $("#find-clear"), filterEl = $("#find-filter"), nohitEl = $("#nohit");
  const norm = (s) => String(s == null ? "" : s).toLowerCase().normalize("NFKC");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const STATUS = T.status;

  $("#head-ver").textContent = T.ver(M.appVersion, M.updated);
  $("#head-sub").innerHTML = M.sub;
  $("#side-note").textContent = T.sideNote(M.appVersion);
  $("#side-updated").textContent = T.updated(M.updated);
  $("#colophon").textContent = T.colophon(M.appVersion, M.updated);
  document.title = T.docTitle(M.appVersion);

  /* ---- 組む ---- */
  const index = []; // {id, chId, chTitle, chNo, title, keys, text, el}
  let figNo = 0;
  M.chapters.forEach((ch) => {
    const chEl = document.createElement("section");
    chEl.className = "chapter"; chEl.id = "ch-" + ch.id;
    chEl.innerHTML = '<h2><span class="cno">' + esc(ch.no) + "</span>" + esc(ch.title) + "</h2>" + (ch.lead ? '<p class="ch-lead">' + ch.lead + "</p>" : "");
    ch.sections.forEach((sec, i) => {
      const secEl = document.createElement("section");
      secEl.className = "sec"; secEl.id = sec.id;
      const sno = sec.number;
      const tags = [];
      if (sec.status && STATUS[sec.status]) tags.push('<span class="tag st-' + sec.status + '">' + STATUS[sec.status] + "</span>");
      (sec.tags || []).forEach((t) => tags.push('<span class="tag">' + esc(t) + "</span>"));
      secEl.innerHTML = "<h3><span class=\"sno\">" + esc(sno) + "</span>" + esc(sec.title) +
        '<button type="button" class="anchor" aria-label="' + T.anchor + '" title="' + T.anchor + '">§</button></h3>' +
        (tags.length ? '<div class="tagrow">' + tags.join("") + "</div>" : "") +
        '<div class="sec-body">' + sec.html + "</div>";
      chEl.appendChild(secEl);
      secEl.querySelectorAll("figure.shot").forEach((f) => { figNo += 1; const n = f.querySelector(".fno"); if (n) n.textContent = T.fig + figNo; });
      index.push({ id: sec.id, chId: ch.id, chTitle: ch.title, chNo: ch.no, sno, title: sec.title, keys: (sec.keywords || []).join(" "), text: "", el: secEl });
    });
    bodyEl.appendChild(chEl);
  });
  index.forEach((it) => {
    // Image-failure fallback text stays on the page, but is not chapter content.
    const searchable = it.el.querySelector(".sec-body").cloneNode(true);
    searchable.querySelectorAll(".missing").forEach((node) => node.remove());
    it.text = searchable.textContent.replace(/\s+/g, " ").trim();
    it.hay = norm([it.title, it.keys, it.text].join(" "));
    it.hayTitle = norm(it.title + " " + it.keys);
  });

  /* ---- 目次 ---- */
  M.chapters.forEach((ch) => {
    const li = document.createElement("li"); li.dataset.ch = ch.id;
    li.innerHTML = '<div class="toc-ch"><a href="#ch-' + ch.id + '"><span class="no">' + esc(ch.no) + "</span>" + esc(ch.tab || ch.title) + '</a><button type="button" aria-label="' + esc(T.tocToggle(ch.title)) + '" aria-expanded="false"></button></div>' +
      '<ol class="toc-secs">' + ch.sections.map((s) => '<li><a href="#' + s.id + '" data-sec="' + s.id + '">' + esc(s.number) + "　" + esc(s.title) + "</a></li>").join("") + "</ol>";
    tocEl.appendChild(li);
    li.querySelector("button").addEventListener("click", () => setOpen(li, !li.classList.contains("is-open")));
    li.querySelector(".toc-ch > a").addEventListener("click", () => { setOpen(li, true); closeSide(); });
    li.querySelectorAll(".toc-secs a").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); go(a.dataset.sec); closeSide(); }));
  });
  function setOpen(li, open) { li.classList.toggle("is-open", open); li.querySelector(".toc-ch > button").setAttribute("aria-expanded", String(open)); }
  $("#toc-open-all").addEventListener("click", () => tocEl.querySelectorAll(":scope > li").forEach((li) => setOpen(li, true)));
  $("#toc-close-all").addEventListener("click", () => tocEl.querySelectorAll(":scope > li").forEach((li) => setOpen(li, false)));
  const tocLinks = new Map(); tocEl.querySelectorAll(".toc-secs a").forEach((a) => tocLinks.set(a.dataset.sec, a));

  /* いま読んでいる節 */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
  }, { rootMargin: "-20% 0px -70% 0px", threshold: 0 });
  index.forEach((it) => io.observe(it.el));
  let activeId = null;
  function setActive(id) {
    if (id === activeId) return; activeId = id;
    tocLinks.forEach((a) => a.classList.remove("is-active"));
    const a = tocLinks.get(id); if (!a) return;
    a.classList.add("is-active");
    const li = a.closest(".toc > li");
    tocEl.querySelectorAll(":scope > li").forEach((x) => x.classList.toggle("is-current", x === li));
    if (!li.classList.contains("is-open")) setOpen(li, true);
    const side = $("#side"); const r = a.getBoundingClientRect(); const sr = side.getBoundingClientRect();
    // 目次の欄だけを送る（scrollIntoView はページ全体も動かしてしまうので使わない）
    const visibleTop = Math.max(sr.top + 40, $("#finder").getBoundingClientRect().bottom);
    if (r.top < visibleTop || r.bottom > sr.bottom - 40) side.scrollTop += (r.top - sr.top) - side.clientHeight / 2;
  }

  /* ---- 節へ飛ぶ ---- */
  function go(id, opts) {
    const it = index.find((x) => x.id === id); if (!it) { const ch = document.getElementById(id); if (ch) ch.scrollIntoView({ block: "start" }); return; }
    if (filterEl.checked && it.el.classList.contains("hidden-by-find")) { filterEl.checked = false; applyFilter(); }
    it.el.scrollIntoView({ block: "start" });
    it.el.classList.remove("is-flash"); void it.el.offsetWidth; it.el.classList.add("is-flash");
    if (!(opts && opts.noPush)) history.replaceState(null, "", "#" + id);
    const q = findEl.value.trim(); if (q) highlightIn(it.el, terms(q));
    setActive(id);
    if (opts && opts.focus) {
      const heading = it.el.querySelector("h3");
      heading.setAttribute("tabindex", "-1");
      heading.addEventListener("blur", () => heading.removeAttribute("tabindex"), { once: true });
      heading.focus({ preventScroll: true });
    }
  }
  window.addEventListener("hashchange", () => { const id = decodeURIComponent(location.hash.slice(1)); if (id) go(id, { noPush: true }); });

  /* リンクのコピー */
  bodyEl.addEventListener("click", (e) => {
    const b = e.target.closest(".anchor"); if (!b) return;
    const id = b.closest(".sec").id; const url = location.href.split("#")[0] + "#" + id;
    history.replaceState(null, "", "#" + id);
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast(T.copied), () => toast(T.link + url));
  });
  let toastTimer = null;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 1800); }

  /* ---- 検索 ---- */
  const terms = (q) => norm(q).split(/[\s　]+/).filter(Boolean);
  let hits = []; let cursor = -1; let timer = null;
  function search(q) {
    const ts = terms(q);
    if (!ts.length) return [];
    return index.filter((it) => ts.every((t) => it.hay.includes(t))).map((it) => {
      let score = 0; ts.forEach((t) => { if (it.hayTitle.includes(t)) score += 10; if (norm(it.title).includes(t)) score += 5; });
      return { it, score };
    }).sort((a, b) => b.score - a.score).map((x) => x.it);
  }
  function snippet(it, ts) {
    const text = it.text; const low = norm(text);
    let pos = -1; for (const t of ts) { pos = low.indexOf(t); if (pos >= 0) break; }
    if (pos < 0) return esc(text.slice(0, 80)) + (text.length > 80 ? "…" : "");
    const s = Math.max(0, pos - 36), e = Math.min(text.length, pos + 60);
    let frag = esc(text.slice(s, e));
    ts.forEach((t) => { if (!t) return; frag = frag.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => "<mark>" + m + "</mark>"); });
    return (s > 0 ? "…" : "") + frag + (e < text.length ? "…" : "");
  }
  function closeResults() {
    clearTimeout(timer);
    cursor = -1;
    resultsEl.classList.remove("show");
    findEl.setAttribute("aria-expanded", "false");
    findEl.removeAttribute("aria-activedescendant");
    resultsEl.querySelectorAll("li[role=option]").forEach((li) => {
      li.classList.remove("is-cursor");
      li.setAttribute("aria-selected", "false");
    });
  }
  function renderResults(q) {
    closeResults();
    const ts = terms(q); hits = search(q); cursor = -1;
    clearEl.classList.toggle("show", q.length > 0);
    if (!ts.length) { resultsEl.innerHTML = ""; countEl.textContent = ""; applyFilter(); return; }
    const shown = hits.slice(0, 40);
    resultsEl.innerHTML = shown.length
      ? "<ol>" + shown.map((it, i) => '<li role="option" aria-selected="false" id="res-' + i + '"><a href="#' + it.id + '" data-sec="' + it.id + '"><span class="path">' + esc(it.chNo) + " " + esc(it.chTitle) + '</span><span class="ttl">' + esc(it.sno) + "　" + esc(it.title) + '</span><span class="snip">' + snippet(it, ts) + "</span></a></li>").join("") + "</ol>" + (hits.length > 40 ? '<p class="more">' + T.more(hits.length - 40) + "</p>" : "")
      : '<p class="more">' + T.none + '</p>';
    resultsEl.classList.add("show"); findEl.setAttribute("aria-expanded", "true");
    countEl.textContent = T.count(hits.length);
    applyFilter();
  }
  function applyFilter() {
    const on = filterEl.checked && hits.length && findEl.value.trim();
    const set = new Set(hits.map((h) => h.id));
    index.forEach((it) => { const hide = on && !set.has(it.id); it.el.classList.toggle("hidden-by-find", hide); const a = tocLinks.get(it.id); if (a) a.classList.toggle("hidden-by-find", hide); });
    document.querySelectorAll(".chapter").forEach((c) => { const any = [...c.querySelectorAll(".sec")].some((s) => !s.classList.contains("hidden-by-find")); c.classList.toggle("hidden-by-find", on && !any); });
    nohitEl.classList.toggle("show", Boolean(findEl.value.trim()) && hits.length === 0);
  }
  findEl.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => renderResults(findEl.value), 80); });
  findEl.addEventListener("focus", () => { if (findEl.value.trim()) renderResults(findEl.value); });
  findEl.addEventListener("keydown", (e) => {
    const items = resultsEl.querySelectorAll("li[role=option]");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!items.length) return; if (!resultsEl.classList.contains("show")) { resultsEl.classList.add("show"); findEl.setAttribute("aria-expanded", "true"); } e.preventDefault(); cursor = e.key === "ArrowDown" ? Math.min(items.length - 1, cursor + 1) : Math.max(0, cursor - 1); items.forEach((li, i) => { li.classList.toggle("is-cursor", i === cursor); li.setAttribute("aria-selected", String(i === cursor)); }); items[cursor].scrollIntoView({ block: "nearest" }); findEl.setAttribute("aria-activedescendant", "res-" + cursor); }
    else if (e.key === "Enter") { if (!hits.length) return; e.preventDefault(); const it = hits[Math.max(0, cursor)]; openSearchResult(it.id); }
    else if (e.key === "Escape") {
      if (resultsEl.classList.contains("show")) {
        e.preventDefault();
        e.stopPropagation();
        closeResults();
      } else if (findEl.value) {
        e.preventDefault();
        e.stopPropagation();
        findEl.value = "";
        renderResults("");
        clearHighlights();
      }
    }
  });
  function openSearchResult(id) { closeResults(); closeSide(); go(id, { focus: true }); }
  resultsEl.addEventListener("click", (e) => { const a = e.target.closest("a[data-sec]"); if (!a) return; e.preventDefault(); openSearchResult(a.dataset.sec); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".finder")) { closeResults(); } });
  clearEl.addEventListener("click", () => { findEl.value = ""; renderResults(""); clearHighlights(); findEl.focus(); });
  filterEl.addEventListener("change", applyFilter);
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      if (toggle.getClientRects().length) openSide();
      findEl.focus();
      findEl.select();
    }
  });

  /* 本文の中の当たりを塗る（節の中だけ。前回の塗りは外す） */
  let marked = [];
  function clearHighlights() { marked.forEach((m) => { const p = m.parentNode; if (!p) return; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); }); marked = []; }
  function highlightIn(secEl, ts) {
    clearHighlights(); if (!ts.length) return;
    const walker = document.createTreeWalker(secEl.querySelector(".sec-body"), NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentNode.closest("figcaption, kbd, code, mark") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    const re = new RegExp(ts.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "gi");
    nodes.forEach((n) => {
      const text = n.textContent; if (!re.test(norm(text))) return; re.lastIndex = 0;
      const frag = document.createDocumentFragment(); let last = 0; let m;
      const nt = norm(text); // NFKC 正規化で長さが変わりうるので、変わった場合は塗らない
      if (nt.length !== text.length) return;
      while ((m = re.exec(nt))) { frag.appendChild(document.createTextNode(text.slice(last, m.index))); const mk = document.createElement("mark"); mk.textContent = text.slice(m.index, m.index + m[0].length); frag.appendChild(mk); marked.push(mk); last = m.index + m[0].length; }
      frag.appendChild(document.createTextNode(text.slice(last))); n.parentNode.replaceChild(frag, n);
    });
  }

  /* ---- 図の拡大 ---- */
  const lb = $("#lightbox");
  bodyEl.addEventListener("click", (e) => {
    const a = e.target.closest("a.frame[data-lightbox]"); if (!a) return; e.preventDefault();
    $("#lightbox-img").src = a.getAttribute("href"); $("#lightbox-img").alt = a.querySelector("img").alt;
    $("#lightbox-cap").textContent = a.closest("figure").querySelector("figcaption").textContent;
    lb.showModal();
  });
  $("#lightbox-close").addEventListener("click", () => lb.close());
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
  bodyEl.querySelectorAll("figure.shot img, figure.shot video").forEach((m) => { m.addEventListener("error", () => m.closest("figure").classList.add("is-missing")); });

  /* ---- 目次の引き出し ---- */
  const side = $("#side"), toggle = $("#toc-toggle");
  function openSide() { side.classList.add("is-open"); toggle.setAttribute("aria-expanded", "true"); }
  function closeSide() { side.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); }
  toggle.addEventListener("click", () => (side.classList.contains("is-open") ? closeSide() : openSide()));
  $("#side-close").addEventListener("click", closeSide);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !side.classList.contains("is-open")) return;
    if (side.contains(e.target)) {
      e.preventDefault();
      toggle.focus({ preventScroll: true });
    }
    closeSide();
  });

  /* ---- 起動 ---- */
  setupManualTocResize($("#toc-resize"));
  const first = tocEl.querySelector(":scope > li"); if (first) setOpen(first, true);
  const startId = decodeURIComponent(location.hash.slice(1));
  if (startId) {
    // WebKit can settle the first layout after the first animation frame.
    // Correct the initial deep link once, unless the reader has taken control.
    let followInitialAnchor = true;
    const inputEvents = ["wheel", "touchstart", "pointerdown", "keydown"];
    const stopFollowing = () => {
      followInitialAnchor = false;
      inputEvents.forEach(type => window.removeEventListener(type, stopFollowing, true));
    };
    inputEvents.forEach(type => window.addEventListener(type, stopFollowing, {capture:true, passive:true}));
    requestAnimationFrame(() => { if (followInitialAnchor) go(startId, { noPush: true }); });
    const loaded = document.readyState === "complete" ? Promise.resolve()
      : new Promise(resolve => window.addEventListener("load", resolve, {once:true}));
    Promise.all([loaded, document.fonts ? document.fonts.ready : Promise.resolve()]).then(() => requestAnimationFrame(() => {
      if (followInitialAnchor && decodeURIComponent(location.hash.slice(1)) === startId) go(startId, { noPush: true });
      stopFollowing();
    }));
  }
  const p = new URLSearchParams(location.search).get("q"); if (p) { findEl.value = p; renderResults(p); }
}

function setupManualTocResize(handle) {
  if (!handle) return;
  const book = handle.closest(".book");
  const style = getComputedStyle(book);
  const defaultWidth = parseInt(style.getPropertyValue("--side-w"), 10);
  const minWidth = parseInt(style.getPropertyValue("--side-min-w"), 10);
  const maxWidth = parseInt(style.getPropertyValue("--side-max-w"), 10);
  const minStageWidth = parseInt(style.getPropertyValue("--stage-min-w"), 10);
  const narrow = window.matchMedia("(max-width: 960px)");
  const storageKey = "gamma:manual-booklet:toc-width";
  let preferredWidth = defaultWidth;
  try {
    const stored = localStorage.getItem(storageKey);
    if (/^\d+$/.test(stored) && Number(stored) >= minWidth && Number(stored) <= maxWidth) {
      preferredWidth = Number(stored);
    }
  } catch (_) { /* The booklet can still be read when local storage is unavailable. */ }

  let visibleMax, visibleWidth, drag = null;
  function renderWidth(width) {
    visibleWidth = Math.max(minWidth, Math.min(visibleMax, Math.round(width)));
    book.style.setProperty("--side-w", visibleWidth + "px");
    handle.setAttribute("aria-valuenow", String(visibleWidth));
  }
  function commitWidth(width) {
    renderWidth(width);
    if (preferredWidth === visibleWidth) return;
    preferredWidth = visibleWidth;
    try { localStorage.setItem(storageKey, String(preferredWidth)); } catch (_) {}
  }
  function releaseDrag() {
    const { id } = drag;
    drag = null;
    document.removeEventListener("pointerup", finishTocDrag, true);
    document.removeEventListener("pointercancel", finishTocDrag, true);
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
  }
  function cancelDrag() {
    if (!drag) return;
    releaseDrag();
    renderWidth(preferredWidth);
  }
  function refreshWidth() {
    cancelDrag();
    visibleMax = Math.max(minWidth, Math.min(maxWidth, book.clientWidth - minStageWidth));
    handle.setAttribute("aria-valuemin", String(minWidth));
    handle.setAttribute("aria-valuemax", String(visibleMax));
    renderWidth(preferredWidth);
  }

  handle.addEventListener("pointerdown", (event) => {
    if (narrow.matches || drag || event.button !== 0) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    handle.focus({ preventScroll: true });
    drag = { id: event.pointerId, x: event.clientX, width: visibleWidth };
    document.addEventListener("pointerup", finishTocDrag, true);
    document.addEventListener("pointercancel", finishTocDrag, true);
  });
  function previewDrag(event) {
    if (drag?.id === event.pointerId) renderWidth(drag.width + event.clientX - drag.x);
  }
  handle.addEventListener("pointermove", previewDrag);
  function finishTocDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (narrow.matches) { cancelDrag(); return; }
    const startWidth = drag.width;
    // Commit the width already shown by the last pointer move.
    releaseDrag();
    if (visibleWidth !== startWidth) commitWidth(visibleWidth);
  }
  handle.addEventListener("pointerup", finishTocDrag);
  handle.addEventListener("pointercancel", finishTocDrag);
  handle.addEventListener("lostpointercapture", finishTocDrag);
  handle.addEventListener("keydown", (event) => {
    if (narrow.matches) return;
    if (event.key === "Escape" && drag) { event.preventDefault(); cancelDrag(); return; }
    if (drag || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    const next = visibleWidth + direction * 16;
    if (direction < 0 ? visibleWidth > minWidth : visibleWidth < visibleMax) commitWidth(next);
  });
  handle.addEventListener("dblclick", () => {
    if (!narrow.matches && !drag) commitWidth(defaultWidth);
  });
  window.addEventListener("resize", refreshWidth);
  refreshWidth();
  // After initialization the screen media query alone controls visibility.
  handle.hidden = false;
}

if (typeof window === "undefined") {
  importScripts("../gamma-editions.js?v=20261217-v0428");
  const { RELEASE_FEATURES, EDITIONS } = self.GAMMA_EDITIONS;
  self.postMessage(RELEASE_FEATURES.rehearsal
    ? Object.keys(EDITIONS).filter(edition => EDITIONS[edition].tabs.includes("rehearsal"))
    : []);
} else {
  loadBooklet();
}
