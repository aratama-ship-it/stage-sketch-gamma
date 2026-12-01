/* 本文の組み立てと検索。文章はすべて manual-content.js（正本）から来る。
   言語の決まり: URLの ?lang= が最優先（PDF生成用）、次にアプリ本体の設定
   （localStorage gamma:shosai-stage-lang）、どちらも無ければ日本語。
   右上の切替ボタンはこの冊子の表示だけを替え、アプリ側の設定は書き換えない。 */
(function () {
  "use strict";
  const DATA = window.MANUAL_CONTENT;
  const bodyEl = document.getElementById("body");
  const tabsEl = document.getElementById("tabs");
  const findEl = document.getElementById("find");
  const clearEl = document.getElementById("find-clear");
  const countEl = document.getElementById("find-count");
  const nohitEl = document.getElementById("nohit");

  const UI = {
    ja: {
      docTitle: "使いかたの冊子 — 舞台スケッチ",
      kicker: "舞台スケッチ β版",
      title: "使いかたの冊子",
      sub: "お試しくださる方へ。頭から読まなくて大丈夫です — 困ったら、下の窓で引いてください。",
      findLabel: "この冊子から引く",
      placeholder: "例：保存 ／ 消えた ／ 盆 ／ iPad",
      clear: "✕ 消す",
      clearAria: "検索を消す",
      count: (n) => n + " 項目が見つかりました",
      nohit: "この言葉では見つかりませんでした。別の言い方でもう一度どうぞ。それでも見つからなければ、アプリの〈設定〉→〈感想を送る〉で聞いてください — 冊子側を直します。",
      colophon: "舞台スケッチ 使いかたの冊子",
      updated: (d) => d + " 版",
      chapterNo: (n) => "第" + n + "章",
      tabsAria: "章へ飛ぶ",
      switchLabel: "English"
    },
    en: {
      docTitle: "Guide Booklet — Stage Sketch",
      kicker: "STAGE SKETCH — BETA",
      title: "Guide Booklet",
      sub: "For everyone trying the beta. No need to read this front to back — when you are stuck, look it up below.",
      findLabel: "Search this booklet",
      placeholder: "e.g. saving / disappeared / revolve / iPad",
      clear: "✕ Clear",
      clearAria: "Clear the search",
      count: (n) => (n === 1 ? "1 entry found" : n + " entries found"),
      nohit: "Nothing matched those words — try another way of putting it. If it still will not appear, ask through 〈Settings〉 → 〈Send feedback〉 in the app, and we will mend the booklet.",
      colophon: "Stage Sketch — Guide Booklet",
      updated: (d) => "Edition of " + d,
      chapterNo: (n) => "CHAPTER " + n,
      tabsAria: "Jump to a chapter",
      switchLabel: "日本語"
    }
  };

  let lang = (function () {
    const fromUrl = new URLSearchParams(location.search).get("lang");
    if (fromUrl === "en" || fromUrl === "ja") return fromUrl;
    try {
      if (localStorage.getItem("gamma:shosai-stage-lang") === "en") return "en";
    } catch (_) { /* プライベートモード等では既定の日本語のまま */ }
    return "ja";
  })();

  const TAB_LABEL_MAX = 6; // 爪に載せる章名は頭の数文字だけ（日本語の予備動作）

  let chaptersEls = [];
  let tabs = [];
  let allSecs = [];

  function render() {
    const T = UI[lang];
    document.documentElement.lang = lang;
    document.title = T.docTitle;
    document.getElementById("kicker").textContent = T.kicker;
    document.getElementById("title").textContent = T.title;
    document.getElementById("sub").textContent = T.sub;
    document.getElementById("find-label").textContent = T.findLabel;
    findEl.placeholder = T.placeholder;
    clearEl.textContent = T.clear;
    clearEl.setAttribute("aria-label", T.clearAria);
    nohitEl.textContent = T.nohit;
    document.getElementById("colophon-name").textContent = T.colophon;
    document.getElementById("updated").textContent = T.updated(DATA.updated);
    tabsEl.setAttribute("aria-label", T.tabsAria);
    const switchEl = document.getElementById("lang-switch");
    switchEl.textContent = T.switchLabel;
    switchEl.setAttribute("aria-label", lang === "ja" ? "Switch to English" : "日本語に切り替える");

    bodyEl.textContent = "";
    tabsEl.textContent = "";

    DATA.chapters.forEach((ch) => {
      const en = lang === "en";
      const chEl = document.createElement("section");
      chEl.className = "chapter";
      chEl.id = "ch-" + ch.id;
      const h2 = document.createElement("h2");
      h2.innerHTML = '<span class="cno">' + T.chapterNo(ch.no) + "</span>" +
        (en && ch.titleEn ? ch.titleEn : ch.title);
      chEl.appendChild(h2);
      ch.sections.forEach((sec) => {
        const secEl = document.createElement("section");
        secEl.className = "sec";
        secEl.id = sec.id;
        const h3 = document.createElement("h3");
        h3.textContent = en && sec.titleEn ? sec.titleEn : sec.title;
        const tagList = en && sec.tagsEn ? sec.tagsEn : (sec.tags || []);
        tagList.forEach((t) => {
          const tag = document.createElement("span");
          tag.className = "m-tag";
          tag.textContent = t;
          h3.appendChild(tag);
        });
        secEl.appendChild(h3);
        const bodyWrap = document.createElement("div");
        bodyWrap.innerHTML = en && sec.htmlEn ? sec.htmlEn : sec.html;
        secEl.appendChild(bodyWrap);
        chEl.appendChild(secEl);
      });
      bodyEl.appendChild(chEl);

      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "tab";
      tab.dataset.chapter = "ch-" + ch.id;
      const tabLabel = lang === "en"
        ? (ch.tabEn || ch.titleEn || ch.title)
        : (ch.tab || ch.title.replace(/[（(].*$/, "").replace(/ —.*$/, "").slice(0, TAB_LABEL_MAX));
      tab.innerHTML = '<span class="no">' + ch.no + "</span>" + tabLabel;
      tab.addEventListener("click", () => {
        clearFind();
        document.getElementById("ch-" + ch.id).scrollIntoView({ behavior: "smooth", block: "start" });
      });
      tabsEl.appendChild(tab);
    });

    chaptersEls = Array.from(document.querySelectorAll(".chapter"));
    tabs = Array.from(tabsEl.children);
    allSecs = Array.from(document.querySelectorAll(".sec"));
    markActive();
    applyFind(findEl.value);
  }

  /* ---- いま読んでいる章の爪を出す ---- */
  function markActive() {
    if (!chaptersEls.length) return;
    let current = chaptersEls[0];
    const line = window.scrollY + window.innerHeight * 0.25;
    chaptersEls.forEach((c) => { if (c.offsetTop <= line) current = c; });
    tabs.forEach((t) => t.classList.toggle("active", t.dataset.chapter === current.id));
  }
  window.addEventListener("scroll", markActive, { passive: true });

  /* ---- 引く ----
     見出し・言い換え語・本文の順で当てる。ふつうの文字探しで十分（項目は数十個）。 */
  function applyFind(raw) {
    const q = raw.trim().toLowerCase().normalize("NFKC");
    clearEl.classList.toggle("show", q.length > 0);
    if (!q) {
      allSecs.forEach((s) => s.classList.remove("hidden-by-find"));
      chaptersEls.forEach((c) => c.classList.remove("hidden-by-find"));
      countEl.textContent = "";
      nohitEl.classList.remove("show");
      return;
    }
    const hitIds = new Set(window.MANUAL_FIND(raw, lang));
    let hits = 0;
    allSecs.forEach((s) => {
      const ok = hitIds.has(s.id);
      s.classList.toggle("hidden-by-find", !ok);
      if (ok) hits += 1;
    });
    chaptersEls.forEach((c) => {
      const alive = c.querySelector(".sec:not(.hidden-by-find)");
      c.classList.toggle("hidden-by-find", !alive);
    });
    countEl.textContent = hits > 0 ? UI[lang].count(hits) : "";
    nohitEl.classList.toggle("show", hits === 0);
  }
  function clearFind() { findEl.value = ""; applyFind(""); }
  findEl.addEventListener("input", () => applyFind(findEl.value));
  findEl.addEventListener("keydown", (e) => { if (e.key === "Escape") clearFind(); });
  clearEl.addEventListener("click", clearFind);

  document.getElementById("lang-switch").addEventListener("click", () => {
    lang = lang === "ja" ? "en" : "ja";
    render();
  });

  /* 本文中の「→ 第◯章」リンク: 検索で隠れていても飛べるように、先に検索を解く */
  bodyEl.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    clearFind();
    const target = document.querySelector(a.getAttribute("href"));
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  render();
})();
