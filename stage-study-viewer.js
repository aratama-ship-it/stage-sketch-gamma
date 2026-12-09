(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const NOTES_DISCONTINUED = true;
  const dictionary = {
    replyOpen: ["返答ファイルを保存", "Save reply file"],
    refresh: ["最新を読み込む", "Load latest"],
    refreshHint: ["図が更新されると、今のメモは『以前のメモ』へ移ります。", "When the diagram changes, current notes move to Earlier notes."],
    refreshCurrent: ["最新です。", "You are up to date."],
    refreshLoaded: ["最新の公開内容を読み込みました。", "Latest published content loaded."],
    replyHint: ["選んだシーンの今のメモと図を保存します。以前のメモは『引き継ぎ』で今のシーンへ写してから保存してください。", "Save current notes and diagrams for the selected scenes. To return earlier notes, use Copying to copy them to a current scene first."],
    replyName: ["表示名（返答ファイルに入ります・100字まで）", "Display name (included in the reply file; up to 100 characters)"],
    replyScenes: ["返すシーン", "Scenes to return"],
    replyPrepare: ["大きさを確認", "Check file size"],
    replyDownload: ["ファイルを保存", "Save file"],
    replyPreparing: ["図とファイルの大きさを確認しています…", "Preparing diagrams and checking file size…"],
    replyReady: ["保存できます。", "Ready to save."],
    replySaved: ["保存操作を行いました。このファイルを LINE やメールで主催者に渡してください。γ からは送られません。保存先でファイルを確認してください。", "The save action has started. Check the file in your downloads, then give it to the organiser via LINE or email. Gamma does not send it."],
    replyTooLarge: ["8 MiB を超えています。返すシーンを選び直してください。メモは削っていません。", "The file exceeds 8 MiB. Choose fewer scenes. No notes have been removed."],
    replySuggestion: ["外す候補：", "Suggested scenes to leave out:"],
    replyUseSuggestion: ["この案で選び直す", "Apply this selection"],
    replyNameRequired: ["表示名を100字以内で入力してください。", "Enter a display name of up to 100 characters."],
    replyInvalidText: ["表示名やメモの文字数・形式を確認してください。", "Check the length and format of the name and notes."],
    replyInvalidCount: ["シーンを1つ以上選んでください。線・点・付箋の数も上限内である必要があります。", "Select at least one scene. Strokes, points and pinned notes must also be within their limits."],
    replyWrongDiagram: ["メモと図の対応を確認できません。以前のメモは引き継いでから保存してください。", "The note cannot be matched to its diagram. Copy earlier notes to a current scene before saving."],
    replyHistoryFull: ["履歴が上限に達しています。以前のメモを確認し、別のシーンへ引き継いでください。", "Note history is full. Review earlier notes and copy them to another scene."],
    replyCapture: ["図を取得できませんでした。表示を確認して、もう一度お試しください。", "Could not capture the diagram. Check the view and try again."],
    replyImage: ["図の画像の大きさ・形式が返答に対応していません。", "The diagram image size or format is not supported in a reply."],
    replyCoordinates: ["線・付箋の位置が返答の範囲や精度に合いません。", "Stroke or pinned-note positions exceed the allowed range or precision."],
    replyStyle: ["図の種類・付箋の形や色が返答に対応していません。", "The view, note shape or colour is not supported in a reply."],
    replyCrypto: ["この環境では返答の識別子を安全に作れません。", "This environment cannot securely create a reply identifier."],
    replyInvalidData: ["返答のデータを読み取れません。メモは保持しています。", "Reply data could not be read. Your notes are kept."],
    replyFormat: ["返答の形式または版に対応していません。", "This reply format or version is not supported."],
    replyFields: ["返答に必要な項目がないか、対応していない項目があります。", "Required reply fields are missing or unsupported fields are present."],
    replyId: ["返答・ショー・シーン・付箋の識別子が不正か重複しています。", "A reply, show, scene or pinned-note identifier is invalid or duplicated."],
    replyDate: ["返答の作成日時が不正です。端末の日時を確認してください。", "The reply creation date is invalid. Check the device date and time."],

    discontinued: ['オーナーへのメモ送信は、提供を停止しました。自分用メモは引き続き使えます。', 'Sending notes to the owner has been discontinued. You can still use personal notes.'],
    panelWidth: ['右パネルの幅', 'Right panel width'],
    panelResizeHint: ['ドラッグで幅を変更。左右キーで調整、ダブルクリックまたはEnterで元に戻す。', 'Drag to resize. Use Left/Right arrows to adjust; double-click or press Enter to reset.'],
    stickyTool: ['メモ', 'Note'], stickyHeading: ['図に貼る自分用メモ', 'My pinned notes'],
    stickyHint: ['図の空いた場所を押して貼り、ドラッグで移動します。ダブルクリックまたはEnterで図上に入力できます。ここでも編集できます。', 'Click an empty spot to pin a note and drag to move it. Double-click or press Enter to type on the diagram. You can also edit here.'],
    stickyFront: ['正面図に追加', 'Add to front'], stickyPlan: ['平面図に追加', 'Add to plan'],
    stickyList: ['このシーンの図上メモ', 'Pinned notes in this scene'], stickyChoose: ['メモを選ぶ', 'Choose a note'],
    stickyEmpty: ['まだ図上メモはありません。', 'No pinned notes yet.'], stickyBlank: ['空のメモ', 'Blank note'],
    stickyText: ['貼ったメモの内容', 'Pinned note text'], stickyDone: ['閉じる', 'Close'],
    stickyRemove: ['はがす', 'Remove'], stickyConfirm: ['この図上メモをはがしますか？', 'Remove this pinned note?'],
    stickyPosition: ['位置を調整', 'Adjust position'],
    stickyShape: ['形', 'Shape'], stickyColor: ['色', 'Color'],
    stickyTransparency: ['背景の透明度', 'Background transparency'],
    stickyTransparencyHint: ['0%は不透明、100%は透明。文字と枠線は残ります。', '0% is opaque; 100% is transparent. Text and borders stay visible.'],
    stickyRect: ['四角', 'Rectangle'], stickyRounded: ['角丸', 'Rounded'], stickyBubble: ['吹き出し', 'Speech bubble'],
    stickyDesk: ['墨色', 'Charcoal'], stickyPaper: ['生成り', 'Ivory'], stickyYellow: ['黄', 'Yellow'],
    stickyRose: ['朱', 'Rose'], stickySage: ['緑', 'Sage'], stickyBlue: ['青', 'Blue'],
    stickyWidth: ['幅', 'Width'], stickyHeight: ['高さ', 'Height'], stickyAuto: ['高さを自動に', 'Auto height'],
    stickySizeHint: ['右下をドラッグして大きさを変えられます。高さを自動にすると文章に合わせます。', 'Drag the lower-right corner to resize. Auto height fits the text.'],
    stickyMoveHint: ['位置を調整するときは図のメモをドラッグ、または矢印キーで動かせます。', 'Drag the note or use arrow keys to adjust its position.'],
    stickyLimit: ['図上メモは1シーン16枚までです。不要なものをはがしてください。', 'Up to 16 pinned notes per scene. Remove an unneeded note to add another.'],
    productAbout: ['舞台スケッチγについて', 'About Stage Sketch Gamma'],
    productAboutLabel: ['舞台スケッチγについて（別タブで開く）', 'About Stage Sketch Gamma (opens in a new tab)'],
    loginTitle: ['無料の演者アカウント', 'Free performer account'], google: ['Googleでログイン', 'Sign in with Google'],
    loginHint: ['ログインすると、受け取ったショーと自分用メモをPC・スマホで見られます。編集ライセンスは不要です。', 'Sign in to see your invited shows and personal notes on your computer and phone. No editing licence is required.'],
    loginConfig: ['Googleログインは本番設定待ちです。', 'Google sign-in is awaiting production configuration.'],
    localHint: ['ローカル確認専用。同じ演者を選ぶと、別ブラウザでもメモが同期されます。', 'Local testing only. Choose the same reader in another browser to check note sync.'],
    library: ['受け取ったショー', 'My invited shows'], logout: ['ログアウト', 'Sign out'],
    libraryHint: ['オーナーから届いたリンクを開くと、ここへ追加されます。複数のオーナーのショーをまとめて確認できます。', 'Open an invitation from an owner to add it here. Keep shows from several owners together.'],
    libraryEmpty: ['まだショーがありません。', 'No shows yet.'], loginRequired: ['ログインして続けてください。', 'Sign in to continue.'],
    invitation: ['オーナーから届いた招待リンクを開いてください。ログインせずに、そのショーを確認できます。', 'Open the invitation link from the owner to view that show. No sign-in is needed.'],
    loginFailed: ['ログインできませんでした。もう一度お試しください。', 'Could not sign in. Please try again.'],
    synced: ['アカウントに保存済み · スマホでも続けて使えます', 'Saved to your account · Continue on your phone'],
    syncing: ['アカウントに同期中…', 'Syncing to your account…'],
    syncFull: ['同期の保存上限を超えています。端末にメモと履歴を保持しています。内容を減らすか、別のシーンへ引き継いでください。', 'The sync storage limit was reached. Notes and history are kept on this device. Reduce the content or copy to another scene.'],
    syncPending: ['通信待ち · 端末のメモを保持しています。再接続すると同期します。', 'Waiting for a connection · Your local notes are kept and will sync when reconnected.'],
    syncChanged: ['公開版が変わりました。メモを保持しています。最新のシーンを確認してからメモを編集すると同期できます。', 'The published revision changed. Your notes are kept. Review the latest scene and edit your note to sync.'],
    syncRate: ['同期が混み合っています。メモを保持し、少し待って再試行します。', 'Sync is busy. Your notes are kept; retrying shortly.'],
    conflict: ['別の端末にも変更があります。使う内容を選んでください。今のメモは入力欄に残っています。', 'Another device also has changes. Choose which version to use. Your current notes remain in the editor.'],
    otherDevice: ['別の端末のメモ', 'Notes from the other device'], useRemote: ['別の端末の内容を使う', 'Use the other device’s version'], useMine: ['今の内容で同期する', 'Sync my current version'],
    importHint: ['ログイン前に、この端末で書いたメモがあります。自分のメモなら、このシーンをアカウントへ引き継げます。', 'This device has notes written before sign-in. If they are yours, you can import this scene into your account.'],
    importLocal: ['このシーンの端末メモを引き継ぐ', 'Import this scene’s device notes'],
    previous: ['前のシーン', 'Previous scene'], next: ['次のシーン', 'Next scene'], drawingTools: ['書き込み', 'Drawing tools'],
    badge: ['事前確認用・ショーは閲覧のみ', 'For rehearsal · Show is read only'], noteAllowed: ['自分用メモは書き込み可', 'You can write personal notes'], retry: ['再試行', 'Try again'], scene: ['シーン', 'Scene'],
    replay: ['転換を再生', 'Replay transition'], stop: ['停止', 'Stop'], view: ['舞台図', 'Stage views'],
    both: ['正面図と平面図', 'Front and plan views'], front: ['正面図', 'Front view'], plan: ['平面図', 'Plan view'],
    memo: ['自分用メモ', 'My notes'], name: ['表示名（オーナーへ送信）', 'Display name (sent to the owner)'],
    nameSaved: ['共有時にオーナーへ伝わる名前です。この端末にも保存します。', 'The owner receives this name when you share. It is also saved on this device.'],
    pen: ['ペン', 'Pen'], penUndo: ['線を1本戻す', 'Undo stroke'], penClear: ['線を消す', 'Clear strokes'],
    penHint: ["線もシーンごとにアカウントへ保存します。自分だけのメモです。", "Strokes are saved to your account for each scene. These notes stay private."],
    penConfirm: ['このシーンの線をすべて消しますか？', 'Clear all strokes for this scene?'], penClearYes: ['すべて消す', 'Clear all'], cancel: ['キャンセル', 'Cancel'],
    penOn: ['ペン有効', 'Pen on'], penOff: ['ペン無効', 'Pen off'], penReplay: ['再生中は線と図上メモを隠します。停止すると再表示します。', 'Strokes and pinned notes are hidden during replay. Stop to show them again.'],
    penLimit: ['線の上限に達しました。不要な線を戻してください。', 'Stroke limit reached. Undo an unneeded stroke.'],
    penLong: ['一筆の上限に達しました。続きは新しい線で描いてください。', 'This stroke reached its limit. Continue with a new stroke.'],
    body: ['このシーンの自分用メモ', 'My notes for this scene'], send: ['このメモと図をオーナーへ共有', 'Share these notes and drawings with the owner'],
    private: ["オーナーへのメモ送信は、提供を停止しました。自分用メモは引き続き使えます。", "Sending notes to the owner has been discontinued. You can still use personal notes."],
    personal: ["文章・線・図上メモをアカウントに自動保存します。同じアカウントでスマホでも見られます。オーナーには届きません。", "Text, strokes and pinned notes are saved automatically to your account. Sign in with the same account on your phone. They are not sent to the owner."],
    saved: ['この端末に保存済み', 'Saved on this device'], saving: ['この端末に保存中…', 'Saving on this device…'],
    saveFailed: ['端末に保存できません。今の画面には残っていますが、閉じると失われることがあります。', 'Could not save on this device. Your notes remain on this page but may be lost when you close it.'],
    unreadable: ['保存済みメモを読み込めません。既存データは上書きせず、この画面だけで編集できます。', 'Saved notes could not be read. Existing data is preserved; edits stay on this page only.'],
    olderSaved: ['以前のメモも保存されています。下の「以前のシーンのメモ・引き継ぎ」から確認できます。', 'Earlier notes are also kept. Open Earlier scene notes and copying below to review them.'],
    historyFull: ['このシーンの履歴上限（32件）です。元のメモは保持されています。別のシーンへ引き継げます。', 'This scene has 32 history entries. Originals are kept. You can copy to another scene.'],
    older: ['このメモは以前の公開版で書いたものです。線と図上メモの位置を確認してください。', 'These notes were made on an earlier published revision. Check the positions of your strokes and pinned notes.'],
    media: ['ローカル音源と端末内の独自モデルは含まれません。', 'Local audio and device-only custom models are not included.'],
    loading: ['公開内容を確認しています…', 'Checking published content…'],
    expired: ['期限が切れました。発行者に連絡してください。', 'This link has expired. Please contact the issuer.'],
    expiryDraft: ['書きかけのメモ（同期は停止中）', 'Your draft note (sync has stopped)'],
    unavailable: ['このリンクは利用できません。オーナーに確認してください。', 'This link is unavailable. Please contact the owner.'],
    network: ['通信できません。再接続して再試行してください。', 'Cannot connect. Reconnect and try again.'],
    sent: ['オーナーへ共有しました。自分用メモは残っています。', 'Shared with the owner. Your personal notes are kept.'], sending: ['画面を共有中…', 'Sharing this view…'],
    failed: ['送信できませんでした。本文は残しています。再試行してください。', 'Could not send. Your text is kept here. Please try again.'],
    rate: ['短時間の投稿が多いため、1分ほど待ってから再試行してください。', 'Too many notes. Wait about a minute and try again.'],
    full: ['メモの保存上限に達しました。オーナーへ確認してください。', 'The note limit has been reached. Contact the owner.'],
    imagesFull: ['共有画像の保存上限に達しました。オーナーへ確認してください。自分用メモは残っています。', 'The shared image limit has been reached. Contact the owner. Your personal notes are kept.'],
    changed: ['公開内容が更新されました。最新のシーンを確認してから送信してください。', 'Published content changed. Check the latest scene before sending.'],
    nameRequired: ['表示名を入力してください。', 'Enter a display name.'],
    ready: ['公開された内容を表示しています。', 'Showing published content.'],
  };
  // G130 pure expiry helpers. No network, DOM or fixed polling interval.
  function expiryDelay(value, nowMs) {
    const ms = typeof value === 'string' ? Date.parse(value) : NaN;
    return Number.isFinite(ms) ? Math.min(2147483647, Math.max(0, ms-nowMs)) : null;
  }
  function createExpiryTimer({ now, set, clear, onExpire }) {
    let value = null, timer = null;
    const expired = () => expiryDelay(value, now()) === 0;
    const stop = () => { clear(timer); timer = null; };
    function schedule() {
      stop(); const delay = expiryDelay(value, now());
      if (delay === 0) { onExpire(); return; }
      if (delay !== null) timer = set(schedule, delay);
    }
    return { expired, stop, remember(next) { value = next ?? null; schedule(); }, reset() { stop(); value = null; } };
  }
  function availabilityState(error) {
    return error.status === 401 ? 'loginRequired' : error.status === 404 ? error.message === 'link-expired' ? 'expired' : 'unavailable' : 'network';
  }
  function studyText(language, row, packs) {
    return packs?.[language]?.text?.[row[0]] || row[language === 'ja' ? 0 : 1];
  }
  function studyLanguage(code) {
    if (/^ja/i.test(code)) return 'ja';
    if (/^ko/i.test(code)) return 'ko';
    if (/^zh/i.test(code)) return /Hant|TW|HK|MO/i.test(code) ? 'zh-Hant' : 'zh-Hans';
    return 'en';
  }
  // G130 end pure expiry helpers.
  let lang = studyLanguage(new URLSearchParams(location.search).get('lang') || navigator.language);
  let token = location.hash.slice(1), data = null, scenes = [], at = 0, frame = null, frameReady = false, epoch = 0, checking = false, live = false;
  let pageState = 'loading', noteState = '', pendingNote = false, expiryDraftRecovery = null;
  let penEnabled = false, replaying = false, penLimit = '';
  let stickyEnabled = false, selectedSticky = '', stickyLimit = '';
  const stickyModel = window.SHOSAI_STUDY_STICKY;
  let privateStore = null, account = null, connectionId = '', legacyStore = null;
  let draft = null, dirty = false, saveTimer = null, saveState = '', lastScene = '', captureWait = null;
  const continuity = window.SHOSAI_STUDY_CONTINUITY; let historyUI = null, historyBlocked = false;
  let replyUI = null, replyWait = null, refreshState = '';
  function replyFrameRequest(action, sceneId = scenes[at]?.id) {
    return new Promise((resolve, reject) => {
      if (!live || !frameReady || replyWait) { reject(new Error('capture-cancelled')); return; }
      const requestId = crypto.randomUUID(), revision = data.revision;
      const timer = setTimeout(() => { replyWait = null; reject(new Error('capture-timeout')); }, 10000);
      replyWait = { requestId, sceneId, revision,
        resolve(value) { clearTimeout(timer); replyWait = null; resolve(value); },
        reject(code = 'capture-cancelled') { clearTimeout(timer); replyWait = null; reject(new Error(code)); } };
      post({ action, requestId, sceneId, revision });
    });
  }
  const currentInk = () => historyBlocked ? [] : draft?.strokes || [];
  const currentStickies = () => historyBlocked ? [] : draft?.stickies || [];
  function savePrivate() {
    clearTimeout(saveTimer);
    if (!dirty || !draft || !data || !scenes[at]) return;
    draft.text = $('study-note').value; draft.updatedAt = new Date().toISOString();
    const ok = privateStore.put(scenes[at].id, draft);
    saveState = ok ? privateStore.state(scenes[at].id) : privateStore.readable() ? 'saveFailed' : 'unreadable'; dirty = !ok;
    syncPrivate();
  }
  function syncPrivate() {
    $('study-save-status').textContent = saveState ? t(saveState) : '';
    $('study-sticky-save').textContent = saveState ? t(saveState) : '';
    $('study-save-status').classList.toggle('study-danger', ['saveFailed', 'unreadable'].includes(saveState));
    $('study-older-note').hidden = !draft || !data || (draft.revision === data.revision && draft.publication === token && !draft.history?.length);
    if (draft && data) $('study-older-note').textContent = t(draft.revision === data.revision && draft.publication === token ? 'olderSaved' : 'older');
    const conflict = privateStore?.conflict(scenes[at]?.id);
    $('study-conflict').hidden = !conflict;
    $('study-conflict-remote').value = conflict?.entry?.text || '';
    $('study-conflict-strokes').textContent = conflict ? `${binaryText('線', 'Strokes')}: ${conflict.entry?.strokes?.length || 0} · ${binaryText('図上メモ', 'Pinned notes')}: ${conflict.entry?.stickies?.length || 0}` : '';
    const legacy = legacyStore?.get(scenes[at]?.id);
    $('study-import').hidden = !legacy || !!draft?.text || !!draft?.strokes?.length || !!draft?.stickies?.length;
    $('study-note-count').textContent = `${$('study-note').value.length} / 2000`;
  }
  function restorePrivate() {
    const scene = scenes[at]; lastScene = scene.id; historyBlocked = false; selectedSticky = ''; stickyLimit = '';
    try { draft = continuity.prepare(privateStore.get(scene.id), scene, data, token); }
    catch { draft = privateStore.get(scene.id); historyBlocked = true; }
    $('study-note').value = draft.text;
    $('study-note').readOnly = historyBlocked;
    saveState = historyBlocked ? 'historyFull' : !privateStore.readable() ? 'unreadable' : privateStore.state(scene.id); dirty = false; syncPrivate();
  }
  function edited() {
    try { draft = continuity.promote(draft, scenes[at], data, token); }
    catch { saveState = 'historyFull'; syncPrivate(); return false; }
    dirty = true; saveState = 'saving'; syncPrivate(); return true;
  }
  function captureScreen() {
    return new Promise((resolve, reject) => {
      const requestId = crypto.randomUUID();
      const timer = setTimeout(() => { captureWait = null; reject(new Error('capture-timeout')); }, 5000);
      captureWait = { requestId, resolve: value => { clearTimeout(timer); captureWait = null; resolve(value); }, reject: () => { clearTimeout(timer); captureWait = null; reject(new Error('capture-cancelled')); } };
      post({ action: 'capture', requestId });
    });
  }
  function binaryText(ja, en) {
    const code = lang;
    if (code === 'ja') return ja;
    if (code === 'en') return en;
    return window.SHOSAI_I18N_PACKS?.[code]?.text?.[ja.replaceAll('場面', 'シーン')] || en;
  }
  const deviceText = {
    personal: ['文章・線・図上メモは、このブラウザに自動保存します。他の端末には同期されません。オーナーには届きません。', 'Text, strokes and pinned notes are saved in this browser and do not sync to other devices. They are not sent to the owner.'],
    penHint: ['線もシーンごとに、このブラウザへ保存します。自分だけのメモです。', 'Strokes are saved in this browser for each scene. These notes stay private.'],
  };
  // The phone's “Draw” shares this Japanese key; keep the viewer's “Drawing tools”.
  const t = key => key === 'drawingTools' ? binaryText(...dictionary[key])
    : studyText(lang, !account && deviceText[key] || dictionary[key], window.SHOSAI_I18N_PACKS);
  // Issuance copy uses the shared packs in every language. Existing Viewer
  // labels retain their ja/en fallback if a pack cannot be loaded.
  const localeLoads = new Map();
  function loadStudyLanguage(code) {
    if (window.SHOSAI_I18N_PACKS?.[code]?.text?.['linkIssuance.verified']) return Promise.resolve();
    window.SHOSAI_I18N_PACKS ||= {};
    if (!localeLoads.has(code)) localeLoads.set(code, new Promise(resolve => {
      const script = document.createElement('script'); script.src = '/study-assets/stage-i18n.' + code + '.js';
      script.onload = resolve; script.onerror = () => { localeLoads.delete(code); resolve(); }; document.head.append(script);
    }));
    return localeLoads.get(code);
  }
  const issuance = window.GAMMA_LINK_ISSUANCE?.create({ prefix: 'study', kind: 'study', language: () => lang });
  const expiryClock = createExpiryTimer({ now: () => Date.now(), set: (fn, ms) => setTimeout(fn, ms), clear: id => clearTimeout(id),
    onExpire: () => { if (pageState !== 'expired') { epoch++; conceal('expired'); } } });
  function expireLocally() {
    if (pageState === 'expired') return true;
    if (!expiryClock.expired()) return false;
    epoch++; conceal('expired'); return true;
  }
  const post = message => frame?.contentWindow?.postMessage({ channel: 'stage-study', ...message }, '*');
  // A device layout preference, separate from the published show and private notes.
  function initPanelWidth() {
    const workspace = $('study-workspace'), handle = $('study-side-resize');
    const key = 'stage-study-panel-width-v1';
    const wide = window.matchMedia('(min-width: 700px)');
    let preferred = null, drag = null, animation = 0, observedWidth = -1;
    try { const value = JSON.parse(localStorage.getItem(key)); if (Number.isFinite(value)) preferred = value; } catch {}
    const size = (style, name) => parseFloat(style.getPropertyValue(name));
    const limits = () => {
      const style = getComputedStyle(workspace), min = size(style, '--study-side-min');
      const max = Math.max(min, Math.min(size(style, '--study-side-max'), Math.floor(workspace.clientWidth - size(style, '--study-hit') - size(style, '--study-diagram-min'))));
      return { min, max, fallback: size(style, '--study-side') };
    };
    const clampWidth = value => { const { min, max } = limits(); return Math.round(Math.max(min, Math.min(max, value))); };
    const refresh = () => {
      handle.hidden = !wide.matches || !workspace.clientWidth;
      handle.setAttribute('aria-label', t('panelWidth')); handle.title = t('panelResizeHint');
      if (handle.hidden) return;
      const { min, max, fallback } = limits();
      const value = clampWidth(drag?.width ?? preferred ?? fallback);
      workspace.style.setProperty('--study-panel-width', value + 'px');
      handle.setAttribute('aria-valuemin', String(min)); handle.setAttribute('aria-valuemax', String(max));
      handle.setAttribute('aria-valuenow', String(value)); handle.setAttribute('aria-valuetext', value + 'px');
    };
    const persist = () => {
      try { if (preferred === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(preferred)); } catch {}
    };
    const finish = commit => {
      if (!drag) return;
      const ended = drag; drag = null;
      cancelAnimationFrame(animation); animation = 0;
      document.body.classList.remove('study-panel-resizing');
      if (handle.hasPointerCapture(ended.pointerId)) handle.releasePointerCapture(ended.pointerId);
      if (commit) { preferred = clampWidth(ended.width); persist(); }
      refresh();
    };
    const reset = () => { finish(false); preferred = null; persist(); refresh(); };
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary || drag || handle.hidden) return;
      event.preventDefault(); refresh();
      const width = Number(handle.getAttribute('aria-valuenow'));
      drag = { pointerId: event.pointerId, x: event.clientX, startWidth: width, width };
      handle.setPointerCapture(event.pointerId); handle.focus({ preventScroll: true });
      document.body.classList.add('study-panel-resizing');
    });
    handle.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      event.preventDefault(); drag.width = clampWidth(drag.startWidth + drag.x - event.clientX);
      if (!animation) animation = requestAnimationFrame(() => { animation = 0; refresh(); });
    });
    handle.addEventListener('pointerup', event => { if (drag?.pointerId === event.pointerId) finish(true); });
    handle.addEventListener('pointercancel', () => finish(false));
    handle.addEventListener('lostpointercapture', () => finish(false));
    handle.addEventListener('dblclick', event => { event.preventDefault(); reset(); });
    handle.addEventListener('keydown', event => {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || !['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', 'Escape'].includes(event.key)) return;
      event.preventDefault(); event.stopPropagation();
      if (event.key === 'Escape') { finish(false); return; }
      if (event.key === 'Enter') { reset(); return; }
      finish(false); refresh();
      const { min, max } = limits(), current = Number(handle.getAttribute('aria-valuenow'));
      preferred = clampWidth(event.key === 'Home' ? min : event.key === 'End' ? max : current + (event.key === 'ArrowLeft' ? 1 : -1) * (event.shiftKey ? 30 : 10));
      persist(); refresh();
    });
    const observer = new ResizeObserver(entries => {
      const width = entries[0].contentRect.width;
      if (width === observedWidth) return;
      observedWidth = width; finish(false); refresh();
    });
    observer.observe(workspace);
    window.addEventListener('resize', () => { finish(false); refresh(); });
    window.addEventListener('blur', () => finish(false));
    window.addEventListener('pagehide', () => finish(false));
    document.addEventListener('visibilitychange', () => { if (document.hidden) finish(false); });
    refresh();
    return refresh;
  }
  const syncPanelWidth = initPanelWidth();
  function relabel() {
    issuance?.render();
    document.documentElement.lang = lang; $('study-language').value = lang;
    document.querySelectorAll('[data-text]').forEach(el => { el.textContent = t(el.dataset.text); });
    document.querySelectorAll('[data-label]').forEach(el => { const label = t(el.dataset.label); el.setAttribute('aria-label', label); el.title = label; });
    $('study-prev').setAttribute('aria-label', binaryText('前のシーン', 'Previous scene'));
    $('study-next').setAttribute('aria-label', binaryText('次のシーン', 'Next scene'));
    $('study-status').textContent = t(pageState);
    if (pageState === 'expired' && expiryDraftRecovery) $('study-status').append(expiryDraftRecovery);
    $('study-send').disabled = NOTES_DISCONTINUED || pendingNote;
    $('study-send').setAttribute('aria-describedby', 'study-note-status');
    $('study-note-status').textContent = NOTES_DISCONTINUED ? t('discontinued') : noteState ? t(noteState) : '';
    $('study-status').hidden = pageState === 'ready';
    $('study-status').classList.toggle('study-danger', pageState === 'expired');
    if ($('study-expiry-draft-label')) $('study-expiry-draft-label').textContent = t('expiryDraft');
    if ($('study-expiry-draft-status')) {
      const failed = ['saveFailed', 'unreadable'].includes(saveState);
      $('study-expiry-draft-status').hidden = !failed;
      $('study-expiry-draft-status').textContent = failed ? t(saveState) : '';
      if (failed) expiryDraftRecovery.open = true;
    }
    $('study-change-summary').hidden = !data?.changes;
    if (data?.changes) {
      const c = data.changes;
      const summary = binaryText('前の公開版から：追加 {added}シーン・削除 {removed}シーン・図の変更 {changed}シーン。以前のメモは「以前のシーンのメモ・引き継ぎ」で確認できます。', 'Since the previous publication: {added} added, {removed} removed, {changed} changed scenes. Earlier notes are kept in Earlier scene notes and copying.');
      $('study-change-summary').textContent = summary.replace(/\{(added|removed|changed)\}/g, (_, key) => c[key])
        + (Number.isInteger(c.cueChanged) ? ' ' + binaryText('キューの変更 {count}シーン。', 'Cue changes in {count} scenes.').replace('{count}', c.cueChanged) : '');
    }
    if (data) {
      const version = document.createElement('span'); version.style.whiteSpace = 'nowrap'; version.textContent = `${binaryText('公開版', 'Revision')} ${data.revision}`;
      $('study-stamp').replaceChildren(`${binaryText('公開更新', 'Updated')}: ${new Date(data.updatedAt).toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ja' ? 'ja-JP' : lang)} · `, version);
    }
    if (frame) frame.setAttribute('aria-label', t('both'));
    historyUI?.relabel();
    replyUI?.relabel();
    $('study-refresh-status').textContent = refreshState ? t(refreshState) : '';
    $('study-library-link').href = '/study?lang=' + lang;
    $('study-product-link').href = 'https://aratama-ship-it.github.io/stage-sketch-gamma/' + (lang === 'en' ? '?lang=en' : '');
    syncScene(); syncPrivate(); syncPanelWidth();
  }
  function syncSticky() {
    const notes = currentStickies(), selected = notes.find(n => n.id === selectedSticky);
    $('study-sticky').disabled = !live || pendingNote || historyBlocked;
    $('study-sticky').setAttribute('aria-pressed', String(stickyEnabled));
    $('study-sticky-panel').hidden = !live || (!stickyEnabled && !selected);
    $('study-sticky-editor').hidden = !selected;
    $('study-sticky-text').disabled = pendingNote || historyBlocked;
    $('study-sticky-front').disabled = $('study-sticky-plan').disabled = !live || pendingNote || historyBlocked || notes.length >= stickyModel.MAX_NOTES;
    $('study-sticky-list').disabled = pendingNote || !notes.length;
    const option = (value, text) => { const el = document.createElement('option'); el.value = value; el.textContent = text; return el; };
    $('study-sticky-list').replaceChildren(option('', t('stickyChoose')), ...notes.map((n,i) => option(n.id, `${i + 1}. ${t(n.view)} · ${n.text.replace(/\s+/g,' ').slice(0,40) || t('stickyBlank')}`)));
    $('study-sticky-list').value = selectedSticky;
    if (!selected) $('study-sticky-text').value = '';
    if (selected && $('study-sticky-text').value !== selected.text) $('study-sticky-text').value = selected.text;
    $('study-sticky-count').textContent = `${selected?.text.length || 0} / 200`;
    for (const el of document.querySelectorAll('[data-sticky-shape], [data-sticky-color]')) {
      const key = el.dataset.stickyShape ? 'shape' : 'color', value = el.dataset.stickyShape || el.dataset.stickyColor;
      el.setAttribute('aria-pressed', String((selected?.[key] || (key === 'shape' ? 'rect' : 'desk')) === value));
      el.disabled = !selected || pendingNote || historyBlocked;
    }
    for (const key of ['width','height']) {
      const el = $('study-sticky-' + key); el.disabled = !selected || pendingNote || historyBlocked;
      if (document.activeElement !== el) el.value = selected?.[key] || (key === 'width' ? 188 : '');
    }
    $('study-sticky-auto').disabled = !selected || pendingNote || historyBlocked;
    const transparency = Math.round((1 - (selected?.backgroundOpacity ?? 1)) * 100);
    $('study-sticky-transparency').disabled = !selected || pendingNote || historyBlocked;
    $('study-sticky-transparency').value = transparency;
    $('study-sticky-transparency').setAttribute('aria-valuetext', `${transparency}%`);
    $('study-sticky-transparency-value').textContent = `${transparency}%`;
    $('study-sticky-status').textContent = stickyLimit ? t('stickyLimit') : notes.length ? `${notes.length} / ${stickyModel.MAX_NOTES}` : t('stickyEmpty');
    for (const id of ['study-sticky-position','study-sticky-done','study-sticky-remove','study-sticky-remove-yes']) $(id).disabled = pendingNote || historyBlocked;
  }
  function chooseSticky(id, focus = false) {
    if (pendingNote || historyBlocked || !live) return;
    selectedSticky = currentStickies().some(n => n.id === id) ? id : '';
    $('study-sticky-confirm').hidden = true;
    post({ action: 'sticky-select', id: selectedSticky }); syncSticky();
    if (focus && selectedSticky) $('study-sticky-text').focus();
  }
  function setSticky(value) {
    setPen(false); stickyEnabled = Boolean(value); stickyLimit = '';
    if (!stickyEnabled) selectedSticky = '';
    $('study-sticky-confirm').hidden = true;
    post({ action: 'sticky-mode', enabled: stickyEnabled, editable: !pendingNote && !historyBlocked }); syncSticky();
  }
  function publishStickies(changeAck) {
    post({ action: 'stickies', sceneId: scenes[at].id, revision: data.revision, stickies: currentStickies(), selectedId: selectedSticky, changeAck });
    syncSticky();
  }
  function syncPen() {
    syncSticky();
    const count = currentInk().length;
    $('study-pen').disabled = !live || pendingNote || historyBlocked; $('study-pen').setAttribute('aria-pressed', String(penEnabled));
    $('study-pen-undo').disabled = $('study-pen-clear').disabled = !live || pendingNote || !count;
    $('study-pen-status').textContent = replaying ? t('penReplay') : `${t(penEnabled ? 'penOn' : 'penOff')} · ${binaryText('線 {count}本', '{count} strokes').replace('{count}', () => count)}${penLimit ? ' · ' + t(penLimit === 'points' ? 'penLong' : 'penLimit') : ''}`;
  }
  function setPen(value) {
    penEnabled = Boolean(value); replaying = false; penLimit = '';
    stickyEnabled = false;
    if (penEnabled) selectedSticky = '';
    post({ action: 'pen-mode', enabled: penEnabled }); syncPen();
  }
  function loadFrame() {
    post({ action: 'load', document: data.document, sceneId: scenes[at].id, revision: data.revision, lang, strokes: currentInk(), stickies: currentStickies(), penEnabled, stickyEnabled, tabletSheet: document.body.classList.contains('study-tablet'), annotationsEditable: !pendingNote && !historyBlocked });
  }
  function notifyReaderState() {
    window.dispatchEvent(new CustomEvent('stage-study-state', { detail: {
      live, pending: pendingNote, replaying, notebookId: data?.notebookId,
      accountId: account?.id || 'device', projectId: data?.document?.project?.id,
      revision: data?.revision, sceneId: scenes[at]?.id, sceneTitle: scenes[at]?.title,
      view: $('study-view').value, lang,
    } }));
  }
  function syncScene() {
    syncPen();
    $('study-refresh').disabled = !live || pendingNote || checking;
    $('study-reply-open').disabled = !live || pendingNote || checking || historyBlocked;
    $('study-note-fields').disabled = !live || pendingNote;
    $('study-view').disabled = $('study-stop').disabled = !live || pendingNote;
    $('study-language').disabled = pendingNote;
    post({ action: 'annotation-permission', editable: live && !pendingNote && !historyBlocked && !penEnabled });
    if (!scenes.length) { notifyReaderState(); return; }
    const scene = scenes[at]; $('study-scenes').value = scene.id;
    $('study-scene-heading').textContent = `${data.sceneNumbers?.[scene.id] ? data.sceneNumbers[scene.id] + " · " : ""}${at + 1} / ${scenes.length} · ${scene.title}`;
    $('study-prev').disabled = at === 0 || pendingNote; $('study-next').disabled = at === scenes.length - 1 || pendingNote;
    $('study-scenes').disabled = pendingNote;
    $('study-note-scene').textContent = `${binaryText('対象シーン', 'Scene')}: ${scene.title}`;
    $('study-scene-note').textContent = scene.note || '';
    $('study-replay').disabled = !live || pendingNote || at === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches;
    notifyReaderState();
  }
  function conceal(state) {
    issuance?.set(state === 'loading' ? 'checking' : state === 'network' ? 'network' : 'hidden');
    if (state === 'expired') {
      $('study-scenes').replaceChildren(); $('study-scene-heading').textContent = ''; $('study-scene-note').textContent = '';
      // Close sync BEFORE persisting a draft: put() may otherwise queue a PUT.
      privateStore?.close(); expiryClock.stop();
      if ($('study-note').value) {
        let recovery = $('study-expiry-draft');
        if (!recovery) {
          recovery = document.createElement('details'); recovery.id = 'study-expiry-draft';
          const label = document.createElement('summary'); label.id = 'study-expiry-draft-label';
          const status = document.createElement('p'); status.id = 'study-expiry-draft-status'; status.className = 'study-danger';
          const text = document.createElement('textarea'); text.id = 'study-expiry-draft-text'; text.readOnly = true;
          text.setAttribute('aria-labelledby', label.id);
          recovery.append(label, status, text); expiryDraftRecovery = recovery; $('study-status').append(recovery);
        }
        $('study-expiry-draft-text').value = $('study-note').value;
      }
    } else if (state !== 'loading' && state !== 'network') expiryClock.stop();
    replyWait?.reject(); replyUI?.cancel();
    savePrivate(); historyUI?.close(); captureWait?.reject();
    live = false; replaying = false; pageState = state; $('study-workspace').hidden = true; $('study-note-fields').disabled = true;
    $('study-pen-confirm').hidden = true;
    $('study-sticky-confirm').hidden = true;
    $('study-retry').hidden = state === 'unavailable' || state === 'expired'; $('study-title').textContent = ''; $('study-title').hidden = true; $('study-stamp').textContent = '';
    // Discard the in-memory show when hidden/offline/revoked. A hidden tab (loading) keeps the drawing frame and only
    // tells it to drop the show, so returning re-reads the show without re-fetching ~25 frame files (2026-10-07 P2, plan D).
    if (frame && state === 'loading' && frameReady) post({ action: 'clear' });
    else if (frame) { frame.remove(); frame = null; frameReady = false; }
    data = null; scenes = []; relabel();
  }
  async function request(action = '', options = {}) {
    const response = await fetch(`/study/api/view/${token}${action}`, { credentials: 'same-origin', cache: 'no-store',
      ...options, headers: { 'X-Study-Reader': account?.id || '', ...options.headers }, signal: AbortSignal.timeout(10000) });
    let result; try { result = await response.json(); } catch { result = {}; }
    if (!response.ok) throw Object.assign(new Error(result.error || 'network'), { status: response.status });
    return result;
  }
  async function load() {
    if (expireLocally()) return;
    const current = ++epoch; live = false; conceal('loading'); $('study-retry').hidden = true;
    try {
      await loadStudyLanguage(lang); if (current !== epoch || expireLocally()) return; relabel();
      const me = await accountRequest('/study/api/me'); if (current !== epoch) return;
      account = me.identity; $('study-account').hidden = !account; $('study-login').hidden = !!account || me.allowAnonymous; $('study-library').hidden = true;
      $('study-google').hidden = !me.methods.google; $('study-login-config').hidden = me.methods.google; $('study-local').hidden = !me.methods.local;
      $('study-account-name').textContent = account?.displayName || (account ? t('loginTitle') : '');
      if (!account && !me.allowAnonymous) { privateStore?.close(); privateStore = null; connectionId = ''; draft = null; $('study-note').value = ''; conceal(new URLSearchParams(location.search).get('login') === 'failed' ? 'loginFailed' : 'loginRequired'); $('study-retry').hidden = true; return; }
      if (!token) { if (account) await showLibrary(); else { conceal('invitation'); $('study-retry').hidden = true; } return; }
      if (!/^[a-f0-9]{48}$/.test(token)) { conceal('unavailable'); return; }
      const result = await request(); if (current !== epoch) return;
      expiryClock.remember(result.expiresAt); if (current !== epoch || expireLocally()) return;
      if (!account) {
        const storeKey = 'device:' + result.notebookId;
        if (!privateStore || connectionId !== storeKey) {
          privateStore?.close(); connectionId = storeKey; legacyStore = null;
          const local = window.SHOSAI_STUDY_PRIVATE(token, result.notebookId);
          privateStore = { ...local, state: id => local.get(id) ? 'saved' : '', conflict: () => null, close() {}, async poll() {} };
        }
      } else {
      const joined = await accountRequest('/study/api/me/connect', { token }); if (current !== epoch) return;
      const nextConnection = joined.connection.id;
      const storeKey = account.id + ':' + nextConnection;
      if (!privateStore || connectionId !== storeKey) {
        privateStore?.close(); privateStore = null; connectionId = storeKey;
        const nextStore = await window.SHOSAI_STUDY_SYNC({ accountId: account.id, connectionId: nextConnection, canSync: () => !expiryClock.expired() && pageState !== 'expired', changed: change => {
          if (connectionId !== storeKey) return;
          if (change.state === 'loginRequired') { epoch++; conceal('loginRequired'); $('study-retry').hidden = false; return; }
          if (change.state === 'unavailable' || change.state === 'expired') { epoch++; conceal(change.state); return; }
          if (change.sceneId !== scenes[at]?.id) return;
          saveState = change.state;
          if (change.remote && !dirty && !pendingNote) { restorePrivate(); post({ action: 'scene', sceneId: scenes[at].id, strokes: currentInk(), stickies: currentStickies() }); syncPen(); }
          syncPrivate();
        } });
        if (current !== epoch) { nextStore.close(); return; }
        privateStore = nextStore; legacyStore = window.SHOSAI_STUDY_PRIVATE(token);
      }
      }
      if (current !== epoch || expireLocally()) return;
      issuance?.accept(result);
      data = result; scenes = result.document.project.scenes.filter(s => s.kind === 'scene');
      window.dispatchEvent(new CustomEvent('stage-study-loaded', { detail: { project: result.document.project, scenes } })); at = Math.max(0, scenes.findIndex(s => s.id === lastScene)); restorePrivate();
      $('study-title').textContent = result.document.project.title; $('study-title').hidden = false;
      $('study-scenes').replaceChildren(...scenes.map((scene, i) => { const el = document.createElement('option'); el.value = scene.id; el.textContent = `${result.sceneNumbers?.[scene.id] || i + 1}. ${scene.title}`; return el; }));
      $('study-name-field').hidden = true; $('study-verified-name').hidden = true;
      $('study-verified-name').textContent = result.displayName || '';
      $('study-name').required = false;
      if (!frame) {
        frame = document.createElement('iframe'); frameReady = false; frame.setAttribute('aria-label', t('both')); frame.setAttribute('sandbox', 'allow-scripts'); frame.referrerPolicy = 'no-referrer'; frame.src = '/study-frame.html?v=20261208-v0422-' + (lang === 'en' ? 'en' : 'ja');
        $('study-frame-host').replaceChildren(frame);
      } else if (frameReady) { frame.setAttribute('aria-label', t('both')); loadFrame(); }
      $('study-workspace').hidden = false;
      relabel();
    } catch (error) { if (current === epoch) conceal(availabilityState(error)); }
  }
  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== 'null' || event.data?.channel !== 'stage-study') return;
    if (replyWait && event.data.requestId === replyWait.requestId) {
      if (event.data.action === 'reply-error') replyWait.reject(event.data.code);
      else if (['reply-settled', 'reply-background'].includes(event.data.action)
        && event.data.sceneId === replyWait.sceneId && event.data.revision === replyWait.revision) replyWait.resolve(event.data.backgrounds);
    }
    if (event.data.action === 'ready') { frameReady = true; if (data) loadFrame(); }
    if (event.data.action === 'ink' && data && event.data.revision === data.revision && event.data.sceneId === scenes[at]?.id) {
      if (pendingNote) return;
      if (!edited()) { loadFrame(); return; }
      draft.strokes = event.data.strokes; savePrivate(); penLimit = event.data.limit; syncPen();
    }
    if (['stickies','sticky-selected'].includes(event.data.action) && live && !pendingNote && !historyBlocked
      && data && event.data.revision === data.revision && event.data.sceneId === scenes[at]?.id) {
      if (event.data.action === 'stickies') {
        if (!stickyModel.valid(event.data.stickies)) return;
        stickyLimit = event.data.limit || '';
        const change = event.data.change, changedNote = event.data.stickies.find(n => n.id === change?.id);
        if (!change || !changedNote) { syncSticky(); return; }
        const existing = currentStickies().find(n => n.id === change.id);
        if (change.kind === 'add' && (existing || currentStickies().length >= stickyModel.MAX_NOTES)) { publishStickies(); return; }
        if (['move','text'].includes(change.kind) && !existing) { publishStickies(); return; }
        if (!['add','move','resize','text'].includes(change.kind) || (change.kind === 'text' && (!Number.isSafeInteger(change.sequence) || change.sequence < 1)) || (change.kind === 'resize' && (!existing || !Number.isFinite(changedNote.width) || !Number.isFinite(changedNote.height))) || !edited()) { loadFrame(); return; }
        // Merge only the requested personal field. A frame reply cannot replace
        // newer style/position/text changes made through the other editor.
        draft.stickies ||= [];
        if (change.kind === 'add') draft.stickies.push(structuredClone(changedNote));
        else Object.assign(draft.stickies.find(n => n.id === change.id), change.kind === 'text' ? { text: changedNote.text } : change.kind === 'resize' ? { width: changedNote.width, height: changedNote.height } : { x: changedNote.x, y: changedNote.y });
        publishStickies(change.kind === 'text' ? { id: change.id, sequence: change.sequence } : undefined); savePrivate();
      } else chooseSticky(event.data.id, event.data.focus === true);
    }
    if (event.data.action === 'loaded') { if (expireLocally()) return; live = true; pageState = 'ready'; $('study-note-fields').disabled = false; relabel(); post({ action: 'view', view: $('study-view').value }); }
    if (captureWait && event.data.requestId === captureWait.requestId) {
      if (event.data.action === 'captured' && event.data.sceneId === scenes[at]?.id && event.data.revision === data?.revision) captureWait.resolve(event.data.screens);
      else if (event.data.action === 'capture-error') captureWait.reject();
    }
    if (event.data.action === 'error') conceal('network');
  });
  // Only an explicit click checks publication, revocation and remote personal notes.
  // The known expiry still uses its independent local deadline timer.
  async function check() {
    if (expireLocally() || !live || checking || pendingNote || document.hidden) return;
    issuance?.set('checking');
    checking = true; refreshState = 'loading'; relabel(); const current = epoch;
    try {
      await replyFrameRequest('reply-settle');
      if (current !== epoch || expireLocally()) return;
      savePrivate();
      pendingNote = true; syncScene();
      const result = await request('/status');
      if (current !== epoch) return;
      expiryClock.remember(result.expiresAt); if (current !== epoch || expireLocally()) return;
      if (result.revision !== data.revision) { refreshState = 'refreshLoaded'; await load(); }
      else {
        issuance?.accept(result);
        if (!dirty) {
          await privateStore?.poll(scenes[at].id);
          if (current !== epoch || !live || !data) return;
          restorePrivate();
        }
        refreshState = 'refreshCurrent';
      }
    } catch (error) { if (current === epoch) { epoch++; conceal(availabilityState(error)); } }
    finally { checking = false; pendingNote = false; if (data && frameReady) loadFrame(); relabel(); }
  }
  $('study-refresh').onclick = check;
  function select(index) { if (!live || pendingNote) return; savePrivate(); at = Math.max(0, Math.min(scenes.length - 1, index)); restorePrivate(); noteState = ''; $('study-note-status').textContent = NOTES_DISCONTINUED ? t('discontinued') : ''; replaying = false; penLimit = ''; $('study-pen-confirm').hidden = true; post({ action: 'scene', sceneId: scenes[at].id, strokes: currentInk(), stickies: currentStickies() }); syncScene(); }
  $('study-prev').onclick = () => select(at - 1); $('study-next').onclick = () => select(at + 1);
  $('study-scenes').onchange = event => select(scenes.findIndex(s => s.id === event.target.value));
  $('study-view').onchange = event => { post({ action: 'view', view: event.target.value }); notifyReaderState(); };
  $('study-replay').onclick = () => { penEnabled = stickyEnabled = false; selectedSticky = ''; replaying = true; post({ action: 'replay' }); syncPen(); notifyReaderState(); };
  $('study-stop').onclick = () => { replaying = false; post({ action: 'stop' }); syncPen(); notifyReaderState(); };
  $('study-pen').onclick = () => setPen(!penEnabled);
  $('study-pen-undo').onclick = () => { setPen(penEnabled); post({ action: 'pen-undo' }); };
  $('study-pen-clear').onclick = () => { $('study-pen-confirm').hidden = false; $('study-pen-clear-no').focus(); };
  $('study-pen-clear-no').onclick = () => { $('study-pen-confirm').hidden = true; $('study-pen-clear').focus(); };
  $('study-pen-clear-yes').onclick = () => { $('study-pen-confirm').hidden = true; setPen(penEnabled); post({ action: 'pen-clear' }); $('study-pen').focus(); };
  async function accountRequest(path, body) {
    const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(10000), ...(body !== undefined ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...(account ? { 'X-Study-Reader': account.id } : {}) }, body: JSON.stringify(body) } : {}) });
    const value = await response.json(); if (!response.ok) throw Object.assign(new Error(value.error), { status: response.status }); return value;
  }
  async function showLibrary() {
    const result = await accountRequest('/study/api/me/links');
    $('study-library-list').replaceChildren(...result.connections.map(c => {
      const li = document.createElement('li'), name = document.createElement('p'); name.className = 'study-muted'; name.textContent = c.ownerName;
      const link = document.createElement(c.available ? 'a' : 'p'); link.textContent = c.title;
      if (c.available) { link.className = 'study-action'; link.href = '/study?lang=' + lang + '#' + c.token; }
      else { const unavailable = document.createElement('p'); unavailable.className = 'study-muted'; unavailable.textContent = t(c.expired ? 'expired' : 'unavailable'); li.append(unavailable); }
      li.prepend(link, name); return li;
    }));
    $('study-library-empty').hidden = result.connections.length > 0; $('study-library').hidden = false;
    $('study-status').textContent = ''; $('study-retry').hidden = true;
  }
  async function login(path, body) {
    $('study-local-a').disabled = $('study-local-b').disabled = $('study-google').disabled = true;
    try { const result = await accountRequest(path, body); if (result.url) location.assign(result.url); else await load(); }
    catch { pageState = 'loginFailed'; relabel(); }
    finally { $('study-local-a').disabled = $('study-local-b').disabled = $('study-google').disabled = false; }
  }
  $('study-google').onclick = () => login('/study/auth/start', { token: /^[a-f0-9]{48}$/.test(token) ? token : '', lang });
  $('study-local-a').onclick = () => login('/study/auth/local', { account: 'reader-a' });
  $('study-local-b').onclick = () => login('/study/auth/local', { account: 'reader-b' });
  $('study-logout').onclick = async () => { savePrivate(); try { await accountRequest('/study/auth/logout', {}); privateStore?.close(); privateStore = null; connectionId = ''; draft = null; $('study-note').value = ''; await load(); } catch { pageState = 'network'; relabel(); } };
  $('study-use-remote').onclick = () => privateStore?.resolve(scenes[at].id, false);
  $('study-use-mine').onclick = () => { savePrivate(); privateStore?.resolve(scenes[at].id, true); };
  $('study-import-button').onclick = () => { const legacy = legacyStore?.get(scenes[at].id); if (!legacy || draft.text || draft.strokes.length || draft.stickies?.length) return; draft = legacy; draft.publication = token; $('study-note').value = draft.text; dirty = true; savePrivate(); post({ action: 'scene', sceneId: scenes[at].id, strokes: currentInk(), stickies: currentStickies() }); syncPen(); };
  $('study-sticky').onclick = () => setSticky(!stickyEnabled);
  for (const view of ['front','plan']) $('study-sticky-' + view).onclick = () => {
    if (!live || pendingNote || historyBlocked) return;
    savePrivate(); setSticky(true); chooseSticky('');
    if ($('study-view').value !== 'both' && $('study-view').value !== view) { $('study-view').value = view; post({ action: 'view', view }); }
    post({ action: 'sticky-add', view });
  };
  $('study-sticky-list').onchange = event => chooseSticky(event.target.value, true);
  function styleSticky(key, value) {
    const note = currentStickies().find(n => n.id === selectedSticky);
    if (!note || pendingNote || !live || historyBlocked || !stickyModel.validStyle({ ...note, [key]: value }) || !edited()) return;
    const target = draft.stickies.find(n => n.id === selectedSticky);
    if (value === undefined) delete target[key]; else target[key] = value;
    publishStickies(); savePrivate();
  }
  document.querySelectorAll('[data-sticky-shape]').forEach(el => { el.onclick = () => styleSticky('shape', el.dataset.stickyShape); });
  document.querySelectorAll('[data-sticky-color]').forEach(el => {
    el.style.setProperty('--study-swatch', stickyModel.COLORS[el.dataset.stickyColor]);
    el.onclick = () => styleSticky('color', el.dataset.stickyColor);
  });
  for (const key of ['width','height']) $('study-sticky-' + key).onchange = event => {
    const value = event.target.value === '' ? undefined : event.target.valueAsNumber;
    const [min, max] = stickyModel.dimensions[key];
    styleSticky(key, Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : undefined);
    event.target.value = currentStickies().find(n => n.id === selectedSticky)?.[key] || (key === 'width' ? 188 : '');
  };
  $('study-sticky-auto').onclick = () => styleSticky('height', undefined);
  $('study-sticky-transparency').oninput = event => styleSticky('backgroundOpacity', (100 - event.target.valueAsNumber) / 100);
  $('study-sticky-text').oninput = event => {
    const note = currentStickies().find(n => n.id === selectedSticky);
    if (!note || pendingNote || !live || !edited()) return;
    draft.stickies.find(n => n.id === selectedSticky).text = event.target.value.slice(0, stickyModel.MAX_TEXT);
    publishStickies(); clearTimeout(saveTimer); saveTimer = setTimeout(savePrivate, 300);
  };
  $('study-sticky-position').onclick = () => { savePrivate(); post({ action: 'sticky-focus', id: selectedSticky }); };
  $('study-sticky-done').onclick = () => { savePrivate(); chooseSticky(''); $('study-sticky-list').focus(); };
  $('study-sticky-remove').onclick = () => { $('study-sticky-confirm').hidden = false; $('study-sticky-remove-no').focus(); };
  $('study-sticky-remove-no').onclick = () => { $('study-sticky-confirm').hidden = true; $('study-sticky-remove').focus(); };
  $('study-sticky-remove-yes').onclick = () => {
    if (!live || pendingNote || !selectedSticky || !edited()) return;
    draft.stickies = currentStickies().filter(n => n.id !== selectedSticky); selectedSticky = ''; stickyLimit = '';
    $('study-sticky-confirm').hidden = true; publishStickies(); savePrivate(); $('study-sticky-list').focus();
  };
  $('study-retry').onclick = load;
  $('study-language').onchange = async event => { lang = event.target.value; const selected = lang; await loadStudyLanguage(selected); if (lang !== selected) return; replaying = false; relabel(); if (data) loadFrame(); else if (account && !token) void showLibrary(); };
  $('study-note').oninput = () => { if (!draft) return; if (!edited()) { $('study-note').value = draft.text; return; } clearTimeout(saveTimer); saveTimer = setTimeout(savePrivate, 300); };
  try { $('study-name').value = localStorage.getItem('stage-study-display-name') || ''; } catch {}
  $('study-note-form').onsubmit = async event => {
    event.preventDefault();
    if (NOTES_DISCONTINUED) { noteState = 'discontinued'; relabel(); return; } if (expireLocally() || !live || pendingNote) return;
    const name = $('study-name').value.trim();
    if (!data.displayName && !name) { noteState = 'nameRequired'; relabel(); $('study-name').focus(); return; }
    savePrivate();
    const text = $('study-note').value;
    const current = epoch; const revision = data.revision; const sceneId = scenes[at].id;
    setSticky(false); pendingNote = true; noteState = 'sending'; $('study-send').disabled = true; syncScene(); relabel();
    try {
      const screens = await captureScreen();
      if (current !== epoch || expireLocally() || !live) return;
      await request('/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, text, sceneId, revision, screens }) });
      if (current !== epoch) return;
      if (!data.displayName) try { localStorage.setItem('stage-study-display-name', name); } catch {}
      noteState = 'sent';
    } catch (error) {
      if (current !== epoch) return;
      noteState = error.message === 'notes-discontinued' ? 'discontinued' : error.message === 'images-full' ? 'imagesFull' : error.status === 429 ? 'rate' : error.status === 409 ? 'full' : error.message === 'invalid-note' ? 'changed' : 'failed';
      if (error.status === 404) { epoch++; conceal(availabilityState(error)); }
      else if (noteState === 'changed') await load();
    } finally { pendingNote = false; $('study-send').disabled = NOTES_DISCONTINUED; relabel(); }
  };
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey) { if (['s', 'p', 'o'].includes(event.key.toLowerCase()) || (['z', 'y'].includes(event.key.toLowerCase()) && !/^(INPUT|TEXTAREA)$/.test(event.target.tagName))) event.preventDefault(); return; }
    if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(event.target.tagName) || event.target.closest?.('[role="separator"]')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); select(at + 1); }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); select(at - 1); }
  });
  window.addEventListener('offline', () => { epoch++; conceal('network'); });
  // Keep the displayed publication when switching apps; returning never fetches it.
  // A known deadline still conceals it, even after a suspended timer resumes.
  document.addEventListener('visibilitychange', () => { if (!expireLocally() && document.hidden) savePrivate(); });
  window.addEventListener('pagehide', () => { if (!expireLocally()) savePrivate(); });
  window.addEventListener('pageshow', () => { expireLocally(); });
  window.addEventListener('hashchange', () => { savePrivate(); conceal('loading'); token = location.hash.slice(1); expiryClock.reset(); $('study-expiry-draft')?.remove(); expiryDraftRecovery = null; pageState = 'loading'; privateStore?.close(); privateStore = null; connectionId = ''; legacyStore = null; draft = null; lastScene = ''; load(); });
  historyUI = window.SHOSAI_STUDY_HISTORY_UI({
    state: () => ({ lang, token, data, scenes, sceneId: scenes[at]?.id, store: privateStore }), request,
    beforeOpen: () => { savePrivate(); setSticky(false); },
    apply: (sceneId, value) => {
      if (!live || pendingNote || !scenes.some(scene => scene.id === sceneId)) return false;
      const ok = privateStore.put(sceneId, value);
      if (ok) { at = scenes.findIndex(scene => scene.id === sceneId); restorePrivate(); loadFrame(); syncScene(); }
      return ok;
    },
  });
  replyUI = window.SHOSAI_STUDY_REPLY_SAVE.mount({ t,
    available: () => !expireLocally() && live && !historyBlocked && !checking,
    settle: () => replyFrameRequest('reply-settle'),
    capture: sceneId => replyFrameRequest('reply-background', sceneId),
    snapshot: () => ({ showId: data.document.project.id, showTitle: data.document.project.title,
      scenes: window.SHOSAI_STUDY_REPLY_SAVE.currentScenes({ data, scenes, entries: privateStore.list(),
        currentId: scenes[at].id, currentDraft: { ...draft, text: $('study-note').value }, token, continuity }) }),
    lock(value) { pendingNote = value; replaying = false; if (!value) { replyWait?.reject(); post({ action: 'reply-cancel' }); if (data && live) loadFrame(); } syncScene(); },
  });
  relabel(); load();
})();
