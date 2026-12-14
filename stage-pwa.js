(() => {
  "use strict";

  const standalone = window.matchMedia("(display-mode: standalone)").matches
    || window.navigator.standalone === true;
  const tablet = navigator.maxTouchPoints > 1
    && Math.min(window.screen.width, window.screen.height) >= 600;
  // 実機PWAをデスクトップの検証ブラウザで再現する入口。localhost限定なので
  // 公開URLへクエリを付けても専用画面へ切り替わらない。
  const localTabletPreview = ["localhost", "127.0.0.1"].includes(window.location.hostname)
    && new URLSearchParams(window.location.search).has("tablet-pwa-preview");
  const tabletPwa = (standalone && tablet) || localTabletPreview;
  window.SHOSAI_TABLET_PWA = tabletPwa;
  document.documentElement.classList.toggle("stage-pwa-tablet", tabletPwa);

  function requestWorker(worker, data, timeout = 3000) {
    return new Promise(resolve => {
      const channel = new MessageChannel();
      const finish = value => { clearTimeout(timer); channel.port1.close(); resolve(value); };
      const timer = setTimeout(() => finish(null), timeout);
      channel.port1.onmessage = event => finish(event.data);
      try { worker.postMessage(data, [channel.port2]); } catch (_) { finish(null); }
    });
  }
  const offlineCopy = 'この機能はまだオフラインで使えません。一度オンラインで開いてから、もう一度お試しください。保存済みのショーは変更していません。';
  // R-4（本人決定 2026-12-13 の1）。案（文言は下書き・本人確認前）。
  const featureVersionCopy = 'この機能の画面の版を本体とそろえられなかったため、開いていません。保存済みのショーは変更していません。少し待ってから再試行してください。解決しない時は、保存と控えを確かめてから、ご自分で開き直してください。';
  // R-5（本人決定 2026-12-13 の2）。案（文言は下書き・本人確認前）。自動では読み直さない。
  const updateReadyCopy = '新しい版の準備ができました。この画面はこのまま使えます。保存と控えを確かめてから、ご自分で開き直してください。';
  function offlineText(source) {
    const language = document.documentElement.lang || 'ja';
    return window.SHOSAI_STAGE_I18N_MODEL?.text(language, source) || source;
  }
  function showFeatureUnavailable(source = offlineCopy, {retry = null} = {}) {
    if (document.getElementById('stage-offline-feature-notice')) return;
    const returnFocus = document.activeElement;
    const backdrop = document.createElement('div'); backdrop.className = 'stage-modal-backdrop';
    const box = document.createElement('div'); box.id = 'stage-offline-feature-notice';
    box.className = 'stage-modal gamma-light-leave-modal';
    box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
    const body = document.createElement('div'); body.className = 'stage-modal-body';
    const note = document.createElement('p'); note.textContent = offlineText(source);
    box.setAttribute('aria-label', note.textContent);
    const actions = document.createElement('footer'); actions.className = 'gamma-light-leave-actions';
    const close = document.createElement('button'); close.type = 'button'; close.className = 'btn-quiet';
    close.textContent = offlineText('閉じる');
    let releaseFocus;
    const dismiss = () => { backdrop.remove(); box.remove(); releaseFocus?.(); };
    close.addEventListener('click', dismiss); backdrop.addEventListener('click', dismiss);
    body.append(note);
    if (typeof retry === 'function') {
      // 利用者が押した時だけ同じ入口をもう一度試す。画面は読み直さない。
      const again = document.createElement('button'); again.type = 'button'; again.className = 'btn-quiet';
      again.textContent = offlineText('再試行');
      again.addEventListener('click', () => { dismiss(); retry(); });
      actions.append(again);
    }
    actions.append(close); box.append(body, actions); document.body.append(backdrop, box);
    releaseFocus = window.GAMMA_UI?.containDialog(box, {initialFocus: close, returnFocus, onCancel: dismiss});
    if (!releaseFocus) { close.focus(); box.addEventListener('keydown', event => { if (event.key === 'Escape') dismiss(); }); }
  }
  // url: the version-pinned feature HTML the page is about to load in an iframe.
  async function ensureFeatureGroup(group, {notify = true, url = null, retry = null} = {}) {
    // ネイティブ版・file:// は同梱資産を使う。SW のない環境は従来の読み込み経路。
    if (window.STAGE_RUNTIME.isMac() || window.location.protocol === 'file:' || !('serviceWorker' in navigator)) return true;
    try {
      // An iframe navigation is answered by the registration's active worker, not the page's controller.
      const worker = url
        ? (await navigator.serviceWorker.getRegistration())?.active || navigator.serviceWorker.controller
        : navigator.serviceWorker.controller || (await navigator.serviceWorker.getRegistration())?.active;
      if (!worker) return true;
      const shell = await requestWorker(worker, {type: 'app-shell'});
      if (url) {
        // R-4: open only when this worker can serve the exact version the page asks for.
        const wanted = new URL(url, document.baseURI).href;
        const listed = shell && (shell.groups ? shell.groups[group] : shell.urls);
        const same = Array.isArray(listed) && listed.some(value => new URL(value, worker.scriptURL || document.baseURI).href === wanted);
        if (same && !shell.groups) return true; // A previous all-assets SW listed this exact URL.
        if (same || shell?.pinnedFeatures === true) {
          const result = await requestWorker(worker, {type: 'ensure-group', group, url: wanted}, 20000);
          if (same ? result?.ready : result?.exact === true) return true;
          if (same) {
            if (notify) showFeatureUnavailable();
            return false;
          }
        }
        // 版を確かめられない間は編集画面を起動しない（自動保存も始まらない）。
        if (notify) showFeatureUnavailable(featureVersionCopy, {retry});
        return false;
      }
      // 前の版の SW は全一覧を保持し、groups を知らない（後方互換）。
      if (shell && !shell.groups) return true;
      const result = shell && await requestWorker(worker, {type: 'ensure-group', group}, 20000);
      if (result?.ready) return true;
    } catch (_) { /* 取得・保存・返答の失敗は、編集画面を起動する前に止める */ }
    if (notify) showFeatureUnavailable();
    return false;
  }
  window.SHOSAI_STAGE_OFFLINE = Object.freeze({ensureGroup: ensureFeatureGroup, showUnavailable: showFeatureUnavailable, versionCopy: featureVersionCopy});

  // file:// では Service Worker を登録できない。公開URLやローカルHTTPでは
  // 同じ stage.html をそのままPWAとして使える。
  if (window.STAGE_RUNTIME.isMac()
    || !("serviceWorker" in navigator)
    || window.location.protocol === "file:") return;

  /* R-5（本人決定 2026-12-13 の2）: SW は旧版の部品を片付ける前に、開いている画面へ
     使っている版付き URL を尋ねる。答えた URL がすべて新しい一覧にある時だけ片付ける。
     iframe の src も含める（照明・進行表の画面の版は src の v で分かる）。 */
  function pageShellUrls() {
    const urls = new Set();
    const add = value => {
      try { if (value) urls.add(new URL(value, document.baseURI).href); } catch (_) { /* Not a URL. */ }
    };
    for (const node of document.querySelectorAll('script[src]')) add(node.src);
    for (const node of document.querySelectorAll('link[href]')) add(node.href);
    for (const node of document.querySelectorAll('iframe[src]')) add(node.getAttribute('src'));
    for (const entry of window.performance?.getEntriesByType?.('resource') || []) add(entry.name);
    for (const url of window.SHOSAI_LANGUAGE_LOADER?.loadedUrls?.() || []) add(url);
    for (const url of window.SHOSAI_LANGUAGE_LOADER?.deferredUrls?.() || []) add(url);
    for (const url of window.SHOSAI_STAGE_DEFERRED_CORE_URLS || []) add(url);
    return [...urls];
  }
  navigator.serviceWorker.addEventListener?.('message', event => {
    if (event.data?.type !== 'stage-shell-usage') return;
    try { event.ports?.[0]?.postMessage({type: 'stage-shell-usage', urls: pageShellUrls()}); } catch (_) { /* Port closed. */ }
  });
  navigator.serviceWorker.startMessages?.();
  // 更新後の新しい SW がこの画面の版を扱えない時だけ知らせる。読み直しは利用者が選ぶ。
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener?.('controllerchange', async () => {
    const updated = hadController;
    const worker = navigator.serviceWorker.controller;
    hadController = Boolean(worker);
    if (!updated || !worker) return;
    const answer = await requestWorker(worker, {type: 'shell-usage-check', urls: pageShellUrls()});
    if (answer?.previous === true) showFeatureUnavailable(updateReadyCopy);
  });

  /* ベータ版の締め出し。起動のたびに一度だけサーバーへ確認する。
     終了を確認できたときだけ入口を閉じる。確認できないときは、すでに保存済みの
     app shell を使ってそのまま開く。そうしないと「オフラインで使える」という
     PWAの約束と矛盾する。端末が完全にオフラインなら遠隔で終了を伝えることは
     できないため、次に通信できた起動時に終了案内を表示する。 */
  function showBetaGate({ heading, message, productUrl, retry }) {
    let box = document.getElementById("stage-beta-gate");
    if (!box) {
      box = document.createElement("div");
      box.id = "stage-beta-gate";
      box.setAttribute("role", "alertdialog");
      box.setAttribute("aria-modal", "true");
      box.style.cssText = "position:fixed;inset:0;z-index:200;display:flex;"
        + "align-items:center;justify-content:center;padding:24px;"
        + "background:rgba(8,7,6,.92);color:#f2ece4;text-align:center;";
      document.body.appendChild(box);
    }
    box.textContent = "";
    const inner = document.createElement("div");
    inner.style.cssText = "max-width:min(440px,calc(100vw - 48px));";
    const h = document.createElement("p");
    h.style.cssText = "font-size:16px;font-weight:600;margin:0 0 10px;";
    h.textContent = heading;
    const p = document.createElement("p");
    p.style.cssText = "font-size:13px;line-height:1.7;margin:0 0 18px;color:#cfc3b6;";
    p.textContent = message;
    inner.appendChild(h);
    inner.appendChild(p);
    if (productUrl) {
      const a = document.createElement("a");
      a.href = productUrl;
      a.textContent = "製品版はこちら";
      a.style.cssText = "display:inline-block;padding:10px 20px;background:#f2ece4;"
        + "color:#191512;text-decoration:none;font-size:13px;font-weight:600;";
      inner.appendChild(a);
    }
    if (retry) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "再試行";
      btn.style.cssText = "margin-left:10px;padding:10px 20px;background:transparent;"
        + "color:#f2ece4;border:1px solid #6b6156;font-size:13px;cursor:pointer;";
      btn.addEventListener("click", () => { box.remove(); checkBetaStatus(); });
      inner.appendChild(btn);
    }
    box.appendChild(inner);
  }

  function checkBetaStatus() {
    if (/(^|\.)github\.io$/i.test(window.location.hostname || "")) return;
    const controller = ("AbortController" in window) ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
    fetch("/beta-status", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller ? controller.signal : undefined,
    })
      .then((response) => {
        if (!response.ok) throw new Error(`beta-status ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (data && data.betaActive === false) {
          showBetaGate({
            heading: "ベータ版の提供は終了しました",
            message: data.message || "ここまでご協力ありがとうございました。製品版をご利用ください。",
            productUrl: data.productUrl || null,
            retry: false,
          });
        }
      })
      .catch((error) => {
        // ベータ提供終了を確認できなかっただけで、保存済みPWAを締め出さない。
        // 失敗は診断用に残し、次回オンライン時の確認へ委ねる。
        console.info("ベータ提供状態を確認できませんでした。オフライン版を続けます。", error);
      })
      .finally(() => { if (timer) clearTimeout(timer); });
  }

  checkBetaStatus();

  /* Service Worker文脈の取得にはBasic認証が乗らないことがある。ホーム画面へ追加したPWAで
     実際に起き、app shellを一件も保存できずオフラインが死んでいた（2026-08-24 実機で確認）。
     一方、ページ文脈の取得には認証が効いている——この画面が表示できている時点で、
     style.css も stage-sketch.js も200で取れた証拠になる。
     そこで足りない分をページ側で取り、Service Workerと同じキャッシュへ入れる。

     ★一覧と保存先は stage-sw.js から受け取る。こちらへ書き写すと版がずれるため。 */
  async function warmAppShellCache(registration = null) {
    if (!("caches" in window)) return;
    registration ||= await navigator.serviceWorker.ready;
    const worker = registration.waiting || registration.active;
    if (!worker) return;

    const shell = await new Promise((resolve) => {
      const channel = new MessageChannel();
      // 返事が来ない環境でも、ここで止まらないようにする
      const timer = setTimeout(() => resolve(null), 3000);
      channel.port1.onmessage = (event) => {
        clearTimeout(timer);
        resolve(event.data);
      };
      worker.postMessage({ type: "app-shell" }, [channel.port2]);
    });
    if (!shell || !shell.cacheName || !Array.isArray(shell.urls)) return;

    // B-3: the first visit can finish loading dictionaries before a SW controls
    // the page. Warm only those successful requests, never the whole language group.
    const loadedLanguageUrls = window.SHOSAI_LANGUAGE_LOADER?.loadedUrls() || [];
    const selectedLanguageUrls = loadedLanguageUrls
      .filter(url => shell.groups?.language?.includes(url));
    const languagePath = url => url.split('?')[0];
    const deferredPaths = new Set((window.SHOSAI_LANGUAGE_LOADER?.deferredUrls() || []).map(languagePath));
    const loadedPaths = new Set(loadedLanguageUrls.map(languagePath));
    // A previous all-assets SW can still answer while this update installs.
    const coreUrls = shell.urls.filter(url => !deferredPaths.has(languagePath(url)) || loadedPaths.has(languagePath(url)));
    // The distribution SW reloads and verifies its own assets. Page fetches can
    // still be answered by the previous controller while the new SW is waiting.
    const urls = shell.verifiesAppShell ? [] : [...new Set([...coreUrls, ...selectedLanguageUrls])];
    // A waiting worker behind an older controller (an update in progress): this page's fetches
    // are answered by the older worker, which returns its own cached copy of an unversioned URL.
    // Putting that into the new cache mixed old files into the new shell after an interrupted
    // update (sw-interrupted-update, 2026-12-13; owner approved 2026-12-14). Then only versioned
    // URLs (a new version is a new URL) are filled here; the waiting worker fetches the rest itself.
    const controller = globalThis.navigator?.serviceWorker?.controller || null;
    const behindOlder = Boolean(controller && controller !== worker);
    // Only the query matters here, so any base resolves the relative shell URL.
    const fillable = behindOlder ? urls.filter(url => new URL(url, "https://shell.invalid/").searchParams.has("v")) : urls;

    const cache = await caches.open(shell.cacheName);
    let filled = 0;
    for (const url of fillable) {
      try {
        /* 画面本体だけは毎回入れ直す。ほかは版番号つきのURLなので、
           内容が変われば別のURLになり自然に取り直される。
           stage.html には版番号が付かないため、ここで更新しないと古いままになる
           （Service Worker側はオンライン時に横取りしなくなったので、更新の役はこちらが持つ）。 */
        const alwaysRefresh = url === "./stage.html";
        if (!alwaysRefresh && await cache.match(url)) continue;
        const response = await fetch(url, { credentials: "same-origin", cache: "reload" });
        if (!response.ok) continue;
        /* /stage.html は配信層が /stage へ307で送るため、素のまま保存すると
           redirected の印が付く。ブラウザは画面遷移への応答に印付きの保存物を
           使うことを拒むので、印を剥がした写しにしてから入れる
           （剥がさずに保存していたとき、オフラインで「ページを開けません」になった）。 */
        if (response.redirected) {
          const body = await response.arrayBuffer();
          await cache.put(url, new Response(body, {
            status: 200,
            statusText: "OK",
            headers: response.headers,
          }));
        } else {
          await cache.put(url, response);
        }
        filled += 1;
      } catch (_) {
        // 一件の失敗で残りを止めない。取れたものだけでも保存しておく。
      }
    }
    // Entry documents have no version in their URL either (see behindOlder above).
    if (!shell.verifiesAppShell && !behindOlder && Array.isArray(shell.entries)) {
      for (const entry of shell.entries) {
        try {
          if ((await cache.match(entry))?.ok) continue;
          const controller = typeof AbortController === "function" ? new AbortController() : null;
          let timer;
          const offer = await Promise.race([
            (async () => {
              const response = await fetch(entry + "?gamma-entry-offer=1", {
                credentials: "same-origin", cache: "reload", signal: controller?.signal,
              });
              if (!response.ok) return null;
              return {
                type: "app-shell-entry", entry, status: response.status,
                redirected: response.redirected, url: response.url,
                headers: [...response.headers], body: await response.arrayBuffer(),
              };
            })(),
            new Promise(resolve => {
              timer = setTimeout(() => { controller?.abort(); resolve(null); }, 20000);
            }),
          ]).finally(() => clearTimeout(timer));
          // Only the worker that listed the entries can validate and store this offer.
          if (offer) await requestWorker(worker, offer, 10000);
        } catch (_) {
          // Try the remaining entries and let the worker retry missing ones on ready.
        }
      }
    }
    // 新しいWorkerは、必要な資材が揃うまで旧キャッシュを残している。
    // ページ側で補充できたことを知らせてから、はじめて旧版を片付ける。
    // Liteの最初の進行表はSW登録前にも開く。登録完了後に表示中の機能だけ補充する。
    // 未使用の編集画面や言語をここで先読みしない。
    if (window.document?.body?.dataset.gammaWorkspace === 'run-of-show' && shell.groups?.runOfShow) {
      await requestWorker(worker, { type: 'ensure-group', group: 'runOfShow' }, 20000);
    }
    const entries = await Promise.all(urls.map((url) => cache.match(url)));
    if (entries.every(Boolean)) {
      worker.postMessage(shell.verifiesAppShell
        ? { type: "app-shell-ready", languageUrls: selectedLanguageUrls }
        : { type: "app-shell-ready" });
    }
    return filled;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./stage-sw.js", { scope: "./" })
      .then(registration => {
        const warm = () => warmAppShellCache(registration).catch(error => console.warn('舞台スケッチのオフライン準備に失敗しました。', error));
        window.addEventListener('stage-language-assets-ready', warm);
        const observe = () => {
          const installing = registration.installing;
          installing?.addEventListener('statechange', () => { if (installing.state === 'installed') void warm(); });
        };
        registration.addEventListener('updatefound', observe);
        observe();
        return warm();
      })
      .catch((error) => {
        console.warn("舞台スケッチのオフライン準備に失敗しました。", error);
      });
  });
})();
