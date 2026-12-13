/* 舞台スケッチの下部タイムライン。
 * 舞台・シーン・パネルは stage-sketch.js が正本。タイムラインは同じ舞台画面から
 * 引き出す表示部品で、セクションに保存済みのミュージックシンクを時間軸へ読む。 */
(function initializeStageTimeline() {
  "use strict";

  const rehearsal = () => document.body.dataset.gammaWorkspace === "rehearsal" ? window.GAMMA_FIELD_RUNS?.timelineContext() : null;
  const root = document.documentElement;
  const bridge = window.SHOSAI_STAGE_SESSION_BRIDGE;
  const countTimelineEnabled = window.GAMMA_EDITIONS?.RELEASE_FEATURES.countTimeline === true;
  const panel = document.getElementById("stage-timeline-panel");
  let compactTransport = null;
  let collapsedBar = null;
  // The app restores large projects asynchronously; its bridge can arrive after
  // this parser-loaded script. Wait without hiding a valid timeline permanently.
  if (panel && !bridge) {
    window.addEventListener("stage-gamma-runtime-ready", initializeStageTimeline, {once: true});
    return;
  }
  if (!panel || !bridge || root.hasAttribute("data-study-renderer")) {
    if (panel) panel.hidden = true;
    return;
  }
  const fieldMobile = root.classList.contains("stage-phone-viewer") || root.classList.contains("stage-pwa-tablet");
  if (fieldMobile && document.body.dataset.gammaWorkspace !== "rehearsal" && !document.body.classList.contains("stage-field-mode")) {
    panel.hidden = true;
    const wake = () => {
      if (document.body.dataset.gammaWorkspace !== "rehearsal") return;
      window.removeEventListener("gamma-workspace-change", wake);
      initializeStageTimeline();
    };
    window.addEventListener("gamma-workspace-change", wake);
    return;
  }

  // 単独版では舞台画面そのものをスクロール領域にする。ブラウザが前回の
  // document の位置を復元した後で body を固定すると、画面だけが下へずれたまま
  // wheel/trackpad が #view-stage に吸われ、ヘッダーへ戻れなくなるため外側を固定する。
  const standaloneViewport = document.body.classList.contains("is-standalone");
  function resetOuterDocumentScroll() {
    if (!standaloneViewport || (window.scrollX === 0 && window.scrollY === 0)) return;
    window.scrollTo(0, 0);
  }
  if (standaloneViewport) {
    root.classList.add("stage-timeline-viewport-locked");
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.addEventListener("pageshow", resetOuterDocumentScroll);
    window.addEventListener("scroll", resetOuterDocumentScroll, { passive: true });
    resetOuterDocumentScroll();
    requestAnimationFrame(resetOuterDocumentScroll);
  }

  const TD = window.STAGE_TIME_DOMAIN;
  let timeDomain = null, timeScope = "section", timingErrors = [], managedPlayback = null;
  let managedGeneration = 0, managedClipId = null, timecodeUI = null;
  let managedAvailabilityGeneration = 0;
  // Failure state belongs to this playback attempt, never to the show or file store.
  const MANAGED_AUDIO_START_TIMEOUT_MS = 5000;
  let managedAudioAttempt = null;
  const managedAudioFailures = new Map();
  const managedAudioAvailability = new Map();
  const missingAudioWarning = document.createElement("p");
  missingAudioWarning.id = "stage-timeline-missing-audio-warning";
  missingAudioWarning.setAttribute("role", "status"); missingAudioWarning.hidden = true;
  document.body.append(missingAudioWarning);
  function syncMissingAudioWarning() {
    const missing = timeline?.managed && (timingErrors.some(e => e.code === "music-reference")
      || timeline.mediaClips.some(clip => managedAudioAvailability.get(clip.trackId) === false));
    const failed = managedAudioFailures.size > 0;
    const fast = !rehearsal() && reviewRate.get() > 2;
    missingAudioWarning.textContent = tx(fast ? "4倍以上は音が出ません。" : failed
      ? "音源を再生できないため、一部または全部を音なしで再生しています。停止して再生し直すと音源を再試行します。"
      : "音源が未接続のため、一部または全部を音なしで再生しています。Mキューの詳細から再接続できます。");
    missingAudioWarning.hidden = !(timeline && fast || managedPlayback && (missing || failed));
    if (!missingAudioWarning.hidden) missingAudioWarning.style.top = `${document.querySelector(".stage-sketch-head")?.getBoundingClientRect().bottom || 0}px`;
  }
  async function refreshManagedAvailability() {
    if (!timeline?.managed) {syncMissingAudioWarning(); return;}
    const generation = ++managedAvailabilityGeneration;
    const ids = [...new Set(timeline.mediaClips.map(clip => clip.trackId))];
    const available = await Promise.all(ids.map(id => bridge.hasTimelineAudioFile(id)));
    if (generation !== managedAvailabilityGeneration) return;
    managedAudioAvailability.clear();
    ids.forEach((id, i) => managedAudioAvailability.set(id, available[i]));
    syncMissingAudioWarning();
  }
  function playableManagedMediaAt(seconds) {
    if (reviewRate.get() > 2) return null;
    const media = managedMediaAt(seconds);
    return media && managedAudioAvailability.get(media.clip.trackId) !== false
      && !managedAudioFailures.has(media.clip.id) ? media : null;
  }
  let renderedTimelineIdentity = null;
  let musicMigrationAttempt = null;
  const timecodeError = document.getElementById("stage-timecode-error");
  const UI_KEY = "gamma:shosai-stage-timeline-ui-v1";
  // New/reset device preferences only; explicit saved heights keep priority.
  const DEFAULT_HEIGHT = window.innerWidth<=1500&&window.innerHeight<=840
    ? Math.max(240,Math.min(300,Math.round(window.innerHeight*.36))):360;
  const MIN_HEIGHT = 260;
  /* 2026-09-18 本人指摘「取っ手を一番下まで持っていってもタイムラインが収納できない」:
     下限（MIN_HEIGHT）に着いてから、さらにこれだけ引き下げて離すと畳む。
     引き上げ直して下限より上へ戻れば、ふつうの高さ変更に戻る（離すまで確定しない）。 */
  const COLLAPSE_PULL = 40;
  const ZOOM_MIN = 0.05;
  const ZOOM_MAX = 12;
  const ZOOM_FACTOR = 1.3;
  const ROW_KEYS = ["ruler", "anchors", "audio", "scenes", "transitions", "light", "music", "dialogue"];
  const DEFAULT_ROW_HEIGHTS = Object.freeze({
    ruler: 32, anchors: 42, audio: 40, scenes: 52, transitions: 48, light: 42, music: 42, dialogue: 42,
  });
  const ROW_MAX_HEIGHT = 320;
  const MAX_TIMELINE_WIDTH = 16000000;
  const CUE_TYPES = ["light", "music", "dialogue"];
  const CUE_WIDTH = 104;
  const AUDIO_GAIN_MIN_DB = -24;
  const AUDIO_GAIN_MAX_DB = 12;
  // ブラウザで音源を丸ごとデコードするため、長大なファイルは波形を省略する。
  // 波形は目安の表示だけで、音源・ショーデータには保存しない。
  const AUDIO_WAVEFORM_MAX_BYTES = 16 * 1024 * 1024;
  const AUDIO_WAVEFORM_POINT_COUNT = 96;
  const els = {
    viewSelect: document.getElementById("stage-view-select"),
    play: document.getElementById("stage-timeline-play"),
    section: document.getElementById("stage-timeline-section"),
    status: document.getElementById("stage-timeline-status"),
    sectionDurationNumber: document.getElementById("stage-timeline-section-duration-number"),
    addAudio: document.getElementById("stage-timeline-add-audio"),
    addScene: document.getElementById("stage-timeline-add-scene"),
    addTransition: document.getElementById("stage-timeline-add-transition"),
    volume: document.getElementById("stage-timeline-volume"),
    volumeBox: document.getElementById("stage-header-volume"),
    volumeButton: document.getElementById("stage-header-volume-btn"),
    volumePop: document.getElementById("stage-header-volume-pop"),
    volumeValue: document.getElementById("stage-header-volume-value"),
    settingsTrigger: document.getElementById("stage-timeline-settings-trigger"),
    settingsPanel: document.getElementById("stage-timeline-settings-panel"),
    prev: document.getElementById("stage-timeline-prev"),
    next: document.getElementById("stage-timeline-next"),
    head: document.getElementById("stage-timeline-head"),
    metronome: document.getElementById("stage-timeline-metronome"),
    anchorHere: document.getElementById("stage-timeline-anchor"),
    clearAnchors: document.getElementById("stage-timeline-clear-anchors"),
    markOne: document.getElementById("stage-timeline-mark-one"),
    loopA: document.getElementById("stage-timeline-loop-a"),
    loopB: document.getElementById("stage-timeline-loop-b"),
    loop: document.getElementById("stage-timeline-loop"),
    bpmLabel: document.getElementById("stage-timeline-bpm-label"),
    bpm: document.getElementById("stage-timeline-bpm"),
    autoBpm: document.getElementById("stage-timeline-auto-bpm"),
    meter: document.getElementById("stage-timeline-meter"),
    realTempo: document.getElementById("stage-timeline-real-tempo"),
    realTempoReadout: document.getElementById("stage-timeline-real-tempo-readout"),
    grid: document.getElementById("stage-timeline-grid"),
    zoomOut: document.getElementById("stage-timeline-zoom-out"),
    zoomIn: document.getElementById("stage-timeline-zoom-in"),
    split: document.getElementById("stage-timeline-split"),
    resize: document.getElementById("stage-timeline-resize"),
    grip: document.getElementById("stage-timeline-grip"),
    unitToggle: document.getElementById("stage-timeline-unit-toggle"),
    unitWarningBackdrop: document.getElementById("stage-timeline-unit-warning-backdrop"),
    unitWarningModal: document.getElementById("stage-timeline-unit-warning-modal"),
    unitWarningSummary: document.getElementById("stage-timeline-unit-warning-summary"),
    unitWarningClose: document.getElementById("stage-timeline-unit-warning-close"),
    unitWarningCancel: document.getElementById("stage-timeline-unit-warning-cancel"),
    unitWarningConfirm: document.getElementById("stage-timeline-unit-warning-confirm"),
    position: document.getElementById("stage-timeline-position"),
    cueTarget: document.getElementById("stage-timeline-cue-target"),
    viewport: document.getElementById("stage-timeline-viewport"),
    surface: document.getElementById("stage-timeline-surface"),
    loopRange: document.getElementById("stage-timeline-loop-range"),
    rulerLabel: document.getElementById("stage-timeline-ruler-label"),
    ruler: document.getElementById("stage-timeline-ruler"),
    anchorsLane: document.getElementById("stage-timeline-anchors"),
    audioLane: document.getElementById("stage-timeline-audio"),
    scenesLane: document.getElementById("stage-timeline-scenes"),
    transitionsLane: document.getElementById("stage-timeline-transitions"),
    cueLanes: {
      light: document.getElementById("stage-timeline-light-cues"),
      music: document.getElementById("stage-timeline-music-cues"),
      dialogue: document.getElementById("stage-timeline-dialogue-cues"),
    },
    addCueButtons: [...panel.querySelectorAll("[data-stage-timeline-add-cue]")],
    cueDetailBackdrop: document.getElementById("stage-timeline-cue-detail-backdrop"),
    cueDetailModal: document.getElementById("stage-timeline-cue-detail-modal"),
    cueDetailTitle: document.getElementById("stage-timeline-cue-detail-title"),
    cueDetailScene: document.getElementById("stage-timeline-cue-detail-scene"),
    cueDetailPosition: document.getElementById("stage-timeline-cue-detail-position"),
    cueDetailNote: document.getElementById("stage-timeline-cue-detail-note"),
    cueDetailClose: document.getElementById("stage-timeline-cue-detail-close"),
    cueDetailSave: document.getElementById("stage-timeline-cue-detail-save"),
    cueDetailDelete: document.getElementById("stage-timeline-cue-detail-delete"),
    cueDetailLine: document.getElementById("stage-timeline-cue-detail-line"),
    cueDetailLineSource: document.getElementById("stage-timeline-cue-detail-line-source"),
    cueDetailLineSpeaker: document.getElementById("stage-timeline-cue-detail-line-speaker"),
    cueDetailLineText: document.getElementById("stage-timeline-cue-detail-line-text"),
    cueDetailStep: document.getElementById("stage-timeline-cue-detail-step"),
    cueDetailPrev: document.getElementById("stage-timeline-cue-detail-prev"),
    cueDetailNext: document.getElementById("stage-timeline-cue-detail-next"),
    audioDetailBackdrop: document.getElementById("stage-timeline-audio-detail-backdrop"),
    audioDetailModal: document.getElementById("stage-timeline-audio-detail-modal"),
    audioDetailTitle: document.getElementById("stage-timeline-audio-detail-title"),
    audioDetailName: document.getElementById("stage-timeline-audio-detail-name"),
    audioDetailDuration: document.getElementById("stage-timeline-audio-detail-duration"),
    audioGainRange: document.getElementById("stage-timeline-audio-gain-range"),
    audioGainNumber: document.getElementById("stage-timeline-audio-gain-number"),
    audioGainValue: document.getElementById("stage-timeline-audio-gain-value"),
    audioDetailClose: document.getElementById("stage-timeline-audio-detail-close"),
    audioDetailCancel: document.getElementById("stage-timeline-audio-detail-cancel"),
    audioDetailSave: document.getElementById("stage-timeline-audio-detail-save"),
    audioSceneList: document.getElementById("stage-timeline-audio-scene-list"),
    audioScenesClear: document.getElementById("stage-timeline-audio-scenes-clear"),
    audioDetailMissing: document.getElementById("stage-timeline-audio-detail-missing"),
    audioDetailRelink: document.getElementById("stage-timeline-audio-detail-relink"),
    audioStatus: document.getElementById("stage-timeline-audio-status"),
    audioSourceStatus: document.getElementById("stage-timeline-audio-source-status"),
    audioReplace: document.getElementById("stage-timeline-audio-replace"),
    audioSourceBackdrop: document.getElementById("stage-timeline-audio-source-backdrop"),
    audioSourceModal: document.getElementById("stage-timeline-audio-source-modal"),
    audioSourceTitle: document.getElementById("stage-timeline-audio-source-title"),
    audioSourceCopy: document.getElementById("stage-timeline-audio-source-copy"),
    audioSourceActions: document.getElementById("stage-timeline-audio-source-actions"),
    audioSourceLibrary: document.getElementById("stage-timeline-audio-source-library"),
    audioSourceLibraryPanel: document.getElementById("stage-timeline-audio-source-library-panel"),
    audioSourceLibraryBack: document.getElementById("stage-timeline-audio-source-library-back"),
    audioSourceLibraryList: document.getElementById("stage-timeline-audio-source-library-list"),
    audioSourceClose: document.getElementById("stage-timeline-audio-source-close"),
    playhead: document.getElementById("stage-timeline-playhead"),
    audio: document.getElementById("stage-music-audio"),
    musicFile: document.getElementById("stage-music-file"),
    musicToggle: document.getElementById("stage-music-toggle"),
    sceneList: document.getElementById("stage-scene-list"),
    rows: [...panel.querySelectorAll("[data-stage-timeline-row]")],
    rowHandles: [...panel.querySelectorAll(".stage-timeline-row-handle")],
    rowResizers: [...panel.querySelectorAll(".stage-timeline-row-resize")],
    rowVisibilityInputs: [...panel.querySelectorAll("[data-stage-timeline-row-visibility]")],
  };

  // セクション名だけの1段目は表示しない。セクション時間・単位・表示設定は、
  // 実際に操作する再生列の先頭へ一まとまりに置く（2026-09-21 本人要望）。
  const settingsHost = els.settingsTrigger && els.settingsTrigger.closest(".stage-timeline-settings");
  const durationHost = els.sectionDurationNumber && els.sectionDurationNumber.closest(".stage-timeline-section-duration");
  const unitHost = els.unitToggle && els.unitToggle.closest(".stage-timeline-unit");
  const sourceStrip = panel.querySelector(".stage-timeline-menu-strip.is-source");
  const transportStrip = panel.querySelector(".stage-timeline-menu-strip.is-transport");
  if (transportStrip) {
    const timingTools = document.createElement("div");
    timingTools.className = "stage-timeline-time-tools";
    if (durationHost) timingTools.append(durationHost);
    if (unitHost) timingTools.append(unitHost);
    timingTools.append(document.getElementById("stage-timecode-settings"));
    transportStrip.append(...["stage-timecode-scope", "stage-timecode-seek", "stage-timeline-position"].map(id => document.getElementById(id)));
    if (settingsHost) transportStrip.prepend(settingsHost, timingTools);
    else transportStrip.prepend(timingTools);
  }
  if (sourceStrip) sourceStrip.hidden = true;

  const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  /* T-2（2026-09-17）: シーンの秒数の既定値はここ1か所。
   * 以前はタイムライン側だけ「未入力なら4秒」で、シーンパネルの空欄表示と食い違っていた。
   * finite() をそのまま使えないのは Number(null) === 0 が有限値だから（nullが0秒に化ける）。 */
  const DEFAULT_SCENE_HOLD_SECONDS = 10;
  const DEFAULT_SCENE_TRAVEL_SECONDS = 0;
  const sceneSeconds = (value, fallback) => (
    value === null || value === undefined || value === "" ? fallback : finite(value, fallback)
  );

  const tx = (japanese) => {
    const model = window.SHOSAI_STAGE_I18N_MODEL;
    return model && typeof model.text === "function" ? model.text(root.lang || "ja", japanese) : japanese;
  };

  // Review speed is session UI state, independent of transport placement (G-020).
  // Audio is the clock while a connected clip plays; gaps use the same rate.
  function createReviewPlaybackRate(audio) {
    const rates = Object.freeze([0.5, 1, 1.5, 2, 4, 8]);
    let rate = 1;
    const pitchKey = audio && ["preservesPitch", "webkitPreservesPitch", "mozPreservesPitch"].find(key => key in audio);
    function set(value) {
      const number = Number(value);
      rate = rates.includes(number) && (number === 1 || number > 2 || pitchKey) ? number : 1;
      return rate;
    }
    function apply(value = rate) {
      if (!audio || value > 2) return;
      if (pitchKey && rate <= 2) audio[pitchKey] = true;
      audio.playbackRate = value;
    }
    return { rates, get: () => rate, set, apply, supportsPitch: Boolean(pitchKey),
      elapsed: milliseconds => Math.max(0, milliseconds) / 1000 * rate };
  }
  const reviewRate = createReviewPlaybackRate(els.audio);
  const rateSelect = document.createElement("select");
  rateSelect.id = "stage-timeline-playback-rate";
  for (const rate of reviewRate.rates) {
    const option = new Option(`${rate}×`, String(rate));
    option.disabled = rate !== 1 && rate <= 2 && !reviewRate.supportsPitch;
    rateSelect.append(option);
  }
  rateSelect.value = "1";
  els.play.after(rateSelect);
  function syncReviewRateUi() {
    rateSelect.setAttribute("aria-label", tx("再生速度"));
    rateSelect.title = tx(reviewRate.supportsPitch ? "再生速度（音程を保つ）" : "この環境では、音ありは1倍、音なしは4倍・8倍で再生できます。");
    rateSelect.disabled = Boolean(rehearsal());
  }
  function setReviewPlaybackRate(value) {
    if (rehearsal()) return;
    const now = performance.now();
    const wasFast = reviewRate.get() > 2;
    // Anchor the old clock before changing rate, so a running gap cannot jump.
    if (silentPlayback) {
      seekSeconds = silentPlayback.startSeconds + reviewRate.elapsed(now - silentPlayback.startedAt);
      silentPlayback.startSeconds = seekSeconds; silentPlayback.startedAt = now;
    }
    if (managedPlayback) {
      const media = playableManagedMediaAt(managedPlayback.seconds);
      if (!media) managedPlayback.seconds += reviewRate.elapsed(now - managedPlayback.at);
      else if (managedClipId === media.clip.id && bridge.isTimelineAudioActive(media.clip.trackId)
          && els.audio.readyState >= 2 && !els.audio.paused && !els.audio.ended) {
        // A native select can hold animation frames while the audio keeps playing.
        managedPlayback.seconds = media.clip.start + els.audio.currentTime - media.clip.mediaIn;
      }
      managedPlayback.at = now; seekSeconds = managedPlayback.seconds;
    }
    reviewRate.set(value); rateSelect.value = String(reviewRate.get());
    if (managedPlayback && wasFast !== (reviewRate.get() > 2)) {
      // Cancel pending play-after-load on entry; returning retries at this clock's
      // position, including when a previous audio start had failed.
      if (wasFast) managedAudioFailures.clear();
      syncManagedAudio(seekSeconds, true, true);
    } else if (managedPlayback || !timeline?.managed && timelineIsPlaying()) reviewRate.apply();
    syncReviewRateUi(); updatePlayhead();
  }
  rateSelect.addEventListener("change", () => setReviewPlaybackRate(rateSelect.value));
  rateSelect.addEventListener("keydown", event => event.stopPropagation());
  syncReviewRateUi();
  new MutationObserver(() => { syncReviewRateUi(); syncMissingAudioWarning(); }).observe(root, { attributes: true, attributeFilter: ["lang"] });
  window.addEventListener("gamma-workspace-change", () => { syncReviewRateUi(); syncMissingAudioWarning(); });

  // B-9 settings belong to this device, never to the exported show.
  const SPEED_KEY = "gamma:transition-speed-settings-v1";
  let speedSettings;
  try { speedSettings = TD.transitionSpeedSettings(JSON.parse(localStorage.getItem(SPEED_KEY) || "{}")); }
  catch (_) { speedSettings = TD.transitionSpeedSettings(); }
  const speedFields = [];
  const speedHeading = document.createElement("strong");
  els.settingsPanel.append(speedHeading);
  for (const [gait, text] of [["walk", "歩き・道具の目安"], ["jog", "小走りの目安"]]) {
    const label = document.createElement("label"), caption = document.createElement("span");
    const input = document.createElement("input");
    label.className = "stage-transition-speed-setting";
    input.type = "number"; input.min = "0.1"; input.step = "0.1";
    input.id = `stage-transition-speed-${gait}`; input.value = speedSettings[gait];
    input.autocomplete = "off"; label.append(caption, input, document.createTextNode("m/s"));
    input.addEventListener("change", () => {
      const value = Number(input.value);
      if (!Number.isFinite(value) || value <= 0) { input.value = speedSettings[gait]; return; }
      speedSettings[gait] = value;
      try { localStorage.setItem(SPEED_KEY, JSON.stringify(speedSettings)); } catch (_) { /* Session setting remains usable. */ }
      renderTimeline();
    });
    els.settingsPanel.append(label); speedFields.push({ caption, input, text });
  }
  const speedNote = document.createElement("p"); els.settingsPanel.append(speedNote);
  const feasibilityList = document.createElement("details");
  feasibilityList.id = "stage-transition-feasibility"; feasibilityList.className = "stage-transition-feasibility";
  const feasibilitySummary = document.createElement("summary"), feasibilityBody = document.createElement("div");
  // Transition titles and performer names are show content, not feature labels.
  feasibilityBody.dataset.featureSearchSkip = "";
  feasibilityList.append(feasibilitySummary, feasibilityBody);
  els.viewport.before(feasibilityList);
  let feasibilityByTransition = new Map();
  function feasibilityText(row) {
    const metric = Number.isFinite(row.distance)
      ? `${row.distance.toFixed(1)} m / ${Number.isFinite(row.seconds) ? row.seconds.toFixed(1) : "—"} s` : "";
    const speed = Number.isFinite(row.speed) ? `${row.speed.toFixed(1)} m/s` : row.speed === Infinity ? "∞ m/s" : "—";
    return [row.name || tx("要確認"), metric, row.status === "warning"
      ? `${row.reason ? tx(row.reason) + " · " : ""}${tx("必要な速さ")} ${speed} (${tx("目安")} ${row.limit} m/s)`
      : tx(row.reason)].filter(Boolean).join(" · ");
  }
  function renderFeasibility(project) {
    speedHeading.textContent = tx("転換の速さの目安");
    speedNote.textContent = tx("仮の目安・この端末だけ");
    speedFields.forEach(({ caption, input, text }) => { caption.textContent = tx(text); input.setAttribute("aria-label", `${tx(text)} (m/s)`); });
    const geometry = bridge.transitionGeometry?.();
    feasibilityByTransition = new Map();
    const groups = [];
    const transitions = [...timeline.transitions];
    for (const [edge, boundary] of Object.entries(timeline.sectionBoundaries || {})) {
      if (!boundary) continue;
      const target = edge === "incoming" ? timeline.segments.find(s => s.sceneId)?.sceneId
        : childScenes(project, boundary.section)[0]?.id;
      transitions.push({ id: `boundary-${edge}`, sourceSceneId: boundary.scene.id, targetSceneId: target, start: 0, end: boundary.seconds });
    }
    for (const transition of transitions) {
      const rows = TD.transitionFeasibility(project, transition, geometry, speedSettings, bridge.performerTransitionPaths).filter(r => r.status !== "ok");
      feasibilityByTransition.set(transition.id, rows);
      if (rows.length) groups.push({ transition, rows });
    }
    feasibilityList.hidden = !groups.length;
    const hasWarning = groups.some(g => g.rows.some(r => r.status === "warning"));
    feasibilitySummary.textContent = `${hasWarning ? "⚠" : "?"} ${tx("転換の速さを確認")} (${groups.length})`;
    const openGroups = new Set([...feasibilityBody.querySelectorAll("details[open]")].map(el => el.dataset.transitionId));
    feasibilityBody.replaceChildren();
    for (const { transition, rows } of groups) {
      const group = document.createElement("details"), title = document.createElement("summary"), list = document.createElement("ul");
      group.dataset.transitionId = transition.id; group.open = openGroups.has(transition.id);
      const from = project.scenes.find(s => s.id === transition.sourceSceneId), to = project.scenes.find(s => s.id === transition.targetSceneId);
      title.textContent = `${from?.title || tx("シーン")} → ${to?.title || tx("シーン")} (${rows.length})`;
      for (const row of rows) { const li = document.createElement("li"); li.textContent = `${row.status === "warning" ? tx("目安を超える転換") : tx("要確認")} · ${feasibilityText(row)}`; list.append(li); }
      group.append(title, list); feasibilityBody.append(group);
    }
  }

  const readUi = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(UI_KEY) || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch (_) { return {}; }
  };
  const ui = readUi();
  // 旧normal/timelineは別モードだった。初回だけ全員を収納状態へ寄せ、ショーJSONには触れない。
  if (ui.timelineDrawerVersion !== 1) {
    ui.collapsed = true;
    ui.timelineDrawerVersion = 1;
  }
  ui.mode = "normal";
  ui.cueStepTargetExplicit = ui.cueStepTargetExplicit === true;
  ui.cueStepTarget = ui.cueStepTargetExplicit && ["all", ...CUE_TYPES].includes(ui.cueStepTarget)
    ? ui.cueStepTarget : (bridge.arrowKeysVoxOnly?.() ? "dialogue" : "all");
  ui.unit = ui.unit === "count" ? "count" : "time";
  ui.zoom = clamp(finite(ui.zoom, 1), ZOOM_MIN, ZOOM_MAX);
  ui.height = finite(ui.height, DEFAULT_HEIGHT);
  ui.collapsed = Boolean(ui.collapsed);
  ui.volume = clamp(finite(ui.volume, 100), 0, 100);
  ui.muted = ui.muted === true;
  ui.grid = [0.25, 0.5, 1].includes(finite(ui.grid, 0.25)) ? finite(ui.grid, 0.25) : 0.25;
  ui.loopA = Math.max(0, finite(ui.loopA, 0));
  ui.loopB = Math.max(0, finite(ui.loopB, 0));
  ui.loop = Boolean(ui.loop);
  if (Array.isArray(ui.rowOrder)) {
    ui.rowOrder = [...new Set(ui.rowOrder.filter((key) => ROW_KEYS.includes(key)))];
    if (ui.anchorLaneOrderVersion !== 1) {
      ui.rowOrder = ui.rowOrder.filter((key) => key !== "anchors");
      const rulerIndex = ui.rowOrder.indexOf("ruler");
      ui.rowOrder.splice(rulerIndex < 0 ? 0 : rulerIndex + 1, 0, "anchors");
      ui.anchorLaneOrderVersion = 1;
    }
    ROW_KEYS.forEach((key) => { if (!ui.rowOrder.includes(key)) ui.rowOrder.push(key); });
  } else {
    ui.rowOrder = [...ROW_KEYS];
    ui.anchorLaneOrderVersion = 1;
  }
  ui.rowHeights = ui.rowHeights && typeof ui.rowHeights === "object" ? ui.rowHeights : {};
  ui.rowVisibility = ui.rowVisibility && typeof ui.rowVisibility === "object" ? ui.rowVisibility : {};
  ROW_KEYS.forEach((key) => {
    const minimum = key === "ruler" ? 28 : 32;
    ui.rowHeights[key] = clamp(finite(ui.rowHeights[key], DEFAULT_ROW_HEIGHTS[key]), minimum, ROW_MAX_HEIGHT);
    ui.rowVisibility[key] = ui.rowVisibility[key] !== false;
  });

  let timeline = null;
  let lockedTimelinePositions = [];
  let timelineLockMenu = null;
  let timelineLockMenuOutsideHandler = null;
  let timelineWidth = 960;
  let timelineLeftInset = 0;
  let audioAvailabilityGeneration = 0;
  let seekSeconds = 0;
  let audioPlayheadFrame = 0;
  let durationEditSectionId = null;
  let pendingUnitChange = null;
  let unitWarningReturnFocus = null;
  let selectedCueId = null;
  /* T-5（2026-09-17）: 範囲選択で選んだキュー。selectedCueId は「最後に触った1件」として
   * 残す（詳細を開く・Deleteで消す等が1件前提で書かれているため）。
   * 固定されたキューはここに入れない ＝ 選べるのは「まとめて動かせるもの」だけ、にする。 */
  let selectedCueIds = new Set();
  let cueMarquee = null;
  let cueGroupDrag = null;
  let pendingSceneOpenTimer = 0;
  let cueDetailId = null;
  let cueDetailReturnFocus = null;
  let cueDetailOriginalMemo = "";
  let pendingVoxDetail = null;     // 前後移動で、セクションが切り替わってから開き直すキュー
  let audioDetailTrackId = null;
  let audioDetailReturnFocus = null;
  let audioDetailPreviewGainDb = null;
  let audioSourceSceneId = null;
  let audioSourceReturnFocus = null;
  let audioSourceMode = "add";
  let audioGraph = null;
  let audioGraphFailed = false;
  const audioWaveformCache = new Map();
  const audioWaveformPending = new Set();
  let pendingSeek = null;
  let appliedLightCueIdentity = null;
  let resizeTimer = 0;
  let timelineResize = null;
  let silentPlayback = null;
  let durationScrub = null;
  let blockResize = null;
  let rowResize = null;
  let rowReorder = null;
  let anchorDrag = null;
  let suppressAnchorClick = false;
  let cueDrag = null;
  let suppressCueClickId = null;
  let lastTimelineCueClick = null;
  let cuePointerOwner = null;
  let cueRedrawPending = false;

  function finishCuePointerInteraction() {
    if (cuePointerOwner) window.clearTimeout(cuePointerOwner.releaseTimer);
    cuePointerOwner = null;
    if (cueRedrawPending) scheduleLiveTimelineRedraw();
  }

  function releaseCuePointer(event) {
    const owner = cuePointerOwner;
    if (!owner || owner.pointerId !== event.pointerId) return;
    // pointerup/lostcapture can precede click. Keep its target through that
    // dispatch, then release even when an outside pointerup produces no click.
    window.clearTimeout(owner.releaseTimer);
    owner.releaseTimer = window.setTimeout(() => {
      if (cuePointerOwner === owner) finishCuePointerInteraction();
    }, 0);
  }

  function saveUi() {
    try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (_) { /* 表示設定なしでも編集は続ける */ }
  }

  // 左右キーの対象はショー本体ではなく、この端末のタイムライン操作設定。
  // 照明デザインへ入るたびにライトへ寄せ、画面内での手動変更はそのまま受け付ける。
  let cueTargetWorkspace = document.body.dataset.gammaWorkspace || "normal";
  let cueTargetBeforeLightDesign = null;
  function syncCueTargetControl() {
    if (els.cueTarget) els.cueTarget.value = ui.cueStepTarget;
  }
  function syncCueTargetWorkspace() {
    const next = document.body.dataset.gammaWorkspace || "normal";
    if (next === cueTargetWorkspace) return;
    if (next === "light-design") {
      cueTargetBeforeLightDesign = ui.cueStepTarget;
      ui.cueStepTarget = "light";
    } else if (cueTargetWorkspace === "light-design" && cueTargetBeforeLightDesign !== null) {
      ui.cueStepTarget = cueTargetBeforeLightDesign;
      cueTargetBeforeLightDesign = null;
    }
    cueTargetWorkspace = next;
    syncCueTargetControl();
    saveUi();
  }
  syncCueTargetControl();
  els.cueTarget?.addEventListener("change", () => {
    if (!["all", ...CUE_TYPES].includes(els.cueTarget.value)) return;
    ui.cueStepTarget = els.cueTarget.value;
    ui.cueStepTargetExplicit = true;
    saveUi();
  });
  window.addEventListener("gamma-workspace-change", syncCueTargetWorkspace);
  window.addEventListener("stage-timeline-cue-preference-change", () => {
    if (ui.cueStepTargetExplicit) return;
    const preferred = bridge.arrowKeysVoxOnly?.() ? "dialogue" : "all";
    if (cueTargetWorkspace === "light-design") cueTargetBeforeLightDesign = preferred;
    else ui.cueStepTarget = preferred;
    syncCueTargetControl();
    saveUi();
  });

  function normalizedAudioGainDb(value) {
    const number = Number(value);
    return Number.isFinite(number)
      ? Math.round(clamp(number, AUDIO_GAIN_MIN_DB, AUDIO_GAIN_MAX_DB) * 2) / 2 : 0;
  }

  function activeAudioTrack() {
    const documentValue = projectDocument();
    const tracks = documentValue && documentValue.project && Array.isArray(documentValue.project.audioTracks)
      ? documentValue.project.audioTracks : [];
    const trackId = audioDetailTrackId || (timeline && timeline.trackId);
    return tracks.find((track) => track.id === trackId) || null;
  }

  function activeAudioGainDb() {
    if (audioDetailTrackId && audioDetailPreviewGainDb !== null) return audioDetailPreviewGainDb;
    if (timeline?.managed) return normalizedAudioGainDb(managedMediaAt(seekSeconds)?.clip.track.gainDb);
    const track = activeAudioTrack();
    return normalizedAudioGainDb(track && track.gainDb);
  }

  function applyAudioLevels(gainDb = activeAudioGainDb()) {
    if (!els.audio) return;
    const master = ui.muted ? 0 : clamp(ui.volume / 100, 0, 1);
    const factor = 10 ** (normalizedAudioGainDb(gainDb) / 20);
    if (audioGraph) {
      els.audio.volume = master;
      audioGraph.gain.gain.value = factor;
    } else {
      // Web Audio非対応時も減衰は維持する。増幅はブラウザのvolume上限まで。
      els.audio.volume = clamp(master * factor, 0, 1);
    }
  }

  async function ensureAudioGainGraph() {
    if (!els.audio || audioGraphFailed) return null;
    try {
      if (!audioGraph) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
          audioGraphFailed = true;
          applyAudioLevels();
          return null;
        }
        const context = new AudioContextClass();
        const source = context.createMediaElementSource(els.audio);
        const gain = context.createGain();
        source.connect(gain);
        gain.connect(context.destination);
        audioGraph = { context, source, gain };
      }
      if (audioGraph.context.state === "suspended") {
        try { await audioGraph.context.resume(); } catch (_) { /* 次のユーザー操作で再試行する */ }
      }
      applyAudioLevels();
      return audioGraph;
    } catch (_) {
      audioGraphFailed = true;
      audioGraph = null;
      applyAudioLevels();
      return null;
    }
  }

  function rowMinimumHeight(key) { return key === "ruler" ? 28 : 32; }

  function applyRowLayout({ save = false } = {}) {
    const rows = new Map(els.rows.map((row) => [row.dataset.stageTimelineRow, row]));
    ui.rowOrder.forEach((key) => {
      const row = rows.get(key);
      if (row) els.surface.insertBefore(row, els.playhead);
    });
    els.rows.forEach((row) => {
      const key = row.dataset.stageTimelineRow;
      const height = clamp(finite(ui.rowHeights[key], DEFAULT_ROW_HEIGHTS[key]), rowMinimumHeight(key), ROW_MAX_HEIGHT);
      ui.rowHeights[key] = height;
      row.hidden = (key === "audio" && !timeline?.legacyAudioFallback) || !ui.rowVisibility[key] || (key === "anchors" && ui.unit !== "count");
      row.style.setProperty("--stage-timeline-row-height", `${height}px`);
      const separator = row.querySelector(".stage-timeline-row-resize");
      if (separator) {
        separator.setAttribute("aria-valuemin", String(rowMinimumHeight(key)));
        separator.setAttribute("aria-valuemax", String(ROW_MAX_HEIGHT));
        separator.setAttribute("aria-valuenow", String(Math.round(height)));
      }
    });
    els.rowVisibilityInputs.forEach((input) => {
      input.checked = ui.rowVisibility[input.value] !== false;
      if (input.value === "audio") input.closest("label").hidden = !timeline?.legacyAudioFallback;
      if (input.value === "anchors") input.closest("label").hidden = !countTimelineEnabled;
    });
    if (save) saveUi();
  }

  function setSettingsOpen(open, { focus = false } = {}) {
    const next = Boolean(open);
    els.settingsPanel.hidden = !next;
    els.settingsTrigger.setAttribute("aria-expanded", String(next));
    if (focus) {
      const target = next ? els.rowVisibilityInputs[0] : els.settingsTrigger;
      if (target) target.focus({ preventScroll: true });
    }
  }

  function setRowHeight(key, value, { save = false } = {}) {
    if (!ROW_KEYS.includes(key)) return;
    const height = clamp(Math.round(finite(value, DEFAULT_ROW_HEIGHTS[key])), rowMinimumHeight(key), ROW_MAX_HEIGHT);
    ui.rowHeights[key] = height;
    // 高さドラッグ中はここだけを更新する。applyRowLayout は行の並べ替えと表示設定まで
    // 全行に適用するため、pointermove ごとに呼ぶとレイアウト計算が積み重なってしまう。
    const row = els.rows.find((candidate) => candidate.dataset.stageTimelineRow === key);
    if (row) {
      row.style.setProperty("--stage-timeline-row-height", `${height}px`);
      const separator = row.querySelector(".stage-timeline-row-resize");
      if (separator) separator.setAttribute("aria-valuenow", String(height));
    }
    if (save) saveUi();
  }

  function moveRowByKeyboard(key, direction) {
    const at = ui.rowOrder.indexOf(key);
    const to = clamp(at + direction, 0, ui.rowOrder.length - 1);
    if (at < 0 || at === to) return;
    [ui.rowOrder[at], ui.rowOrder[to]] = [ui.rowOrder[to], ui.rowOrder[at]];
    applyRowLayout({ save: true });
    const row = els.rows.find((candidate) => candidate.dataset.stageTimelineRow === key);
    const handle = row && row.querySelector(".stage-timeline-row-handle");
    if (handle) handle.focus();
  }

  function maxTimelineHeight() {
    return Math.max(MIN_HEIGHT, Math.min(Math.round(window.innerHeight * 0.72), window.innerHeight - 160));
  }

  /* H3（2026-11-27）: リハーサルの間は、作業面の GO と「新しいラン」が隠れない所までしか
   * タイムラインを見せない。見た目だけの上限で、保存してある高さ（ui.height・全部のタブで共有）は
   * 変えない。リハーサルを出ると元の高さに戻る。作業面の最低の高さは 1024×768・1280×720・
   * 1366×768 の実測で決めた。iPad PWA・スマホは作業面に場所を空けない作りなので対象外。 */
  // 「新しいラン」が丸ごと見えて押せる 330px（GO は 200px）に、文字の差の余裕 10px を足した。
  const REHEARSAL_DESK_MIN = 340;
  // リハーサルでは時間の目盛りと数行が見えれば足りる。260px（MIN_HEIGHT）を守ると 1280×720 で作業面が足りない。
  const REHEARSAL_TIMELINE_FLOOR = 120;
  function rehearsalHeightCap() {
    if (document.body.dataset.gammaWorkspace !== "rehearsal" || window.innerWidth < 761
        || root.matches(".stage-pwa-tablet, .stage-phone-viewer")) return Infinity;
    const desk = document.getElementById("stage-field-run-dialog");
    if (!desk || desk.hidden || !desk.open) return Infinity;
    const style = getComputedStyle(root);
    const reserve = (Number.parseFloat(style.getPropertyValue("--stage-timeline-grip-hit-height")) || 0)
      + (Number.parseFloat(style.getPropertyValue("--stage-timeline-grip-gap")) || 0);
    const top = desk.getBoundingClientRect().top;
    return Math.max(REHEARSAL_TIMELINE_FLOOR, Math.floor(window.innerHeight - top - reserve - REHEARSAL_DESK_MIN));
  }
  function shownTimelineHeight() {
    return Math.min(ui.height, rehearsalHeightCap());
  }

  function applyTimelineHeight(nextHeight = ui.height, { save = false } = {}) {
    ui.height = clamp(Math.round(finite(nextHeight, DEFAULT_HEIGHT)), MIN_HEIGHT, maxTimelineHeight());
    const shown = shownTimelineHeight();
    root.style.setProperty("--stage-timeline-height", `${shown}px`);
    if (els.resize) {
      els.resize.setAttribute("aria-valuemax", String(Math.min(maxTimelineHeight(), rehearsalHeightCap())));
      els.resize.setAttribute("aria-valuenow", String(shown));
    }
    syncGripBottom();
    window.dispatchEvent(new CustomEvent("stage-timeline-layout-change", {
      detail: { collapsed: ui.collapsed, height: ui.height },
    }));
    if (save) saveUi();
  }

  /* T-08 二度目（2026-09-18 本人要望）: 取っ手がタイムラインにくっついて上がるようにする。
   * 取っ手は画面へ直接貼ってある（パネルの中だと畳んだとき一緒に下へ逃げる）ので、
   * 位置はここから知らせる。開いているときはタイムラインの高さ、
   * 畳んでいるときは下に残している帯の高さ。 */
  function syncGripBottom() {
    if (!panel) return;
    const collapsed = panel.classList.contains("is-collapsed");
    /* 畳んだ状態から引き上げている最中は、表示中のパネル上端と取っ手を
       同じ高さへ置く。これで掴み始めた位置から取っ手が逃げず、パネルも
       ポインタに連続して付いてくる。 */
    const previewHeight = timelineResize && timelineResize.collapsed
      ? timelineResize.revealHeight
      : null;
    const offset = Number.isFinite(previewHeight)
      ? previewHeight
      : (collapsed ? timelineResizeHandleHeight() : shownTimelineHeight());
    root.style.setProperty("--stage-timeline-grip-bottom", `${Math.max(0, Math.round(offset))}px`);
  }

  function timelineResizeHandleHeight() {
    const height = Number.parseFloat(getComputedStyle(root).getPropertyValue("--stage-timeline-resize-hit"));
    return Number.isFinite(height) && height > 0 ? height : 1;
  }

  function setTimelineCollapsed(collapsed, { save = false } = {}) {
    const next = Boolean(collapsed);
    if (next && panel.contains(document.activeElement) && document.activeElement !== els.resize) {
      els.resize.focus({ preventScroll: true });
    }
    ui.collapsed = next;
    if (next) {
      setSettingsOpen(false);
      cancelPendingSceneOpen();
      closeCueDetails({ focus: false });
      closeAudioDetails({ focus: false });
      closeAudioSourceChooser({ focus: false });
      closeUnitWarning({ focus: false });
      closeTimelineLockMenu();
    }
    if (next) panel.style.setProperty("--stage-timeline-reveal-height", `${timelineResizeHandleHeight()}px`);
    else panel.style.removeProperty("--stage-timeline-reveal-height");
    panel.classList.toggle("is-collapsed", next);
    document.body.classList.toggle("stage-timeline-collapsed", next);
    document.body.classList.toggle("stage-timeline-expanded", !next);
    resetOuterDocumentScroll();
    syncGripBottom();
    window.dispatchEvent(new CustomEvent("stage-timeline-layout-change", {
      detail: { collapsed: next, height: ui.height },
    }));
    els.resize.setAttribute("aria-expanded", String(!next));
    [panel.querySelector(".stage-timeline-toolbar"), els.viewport].filter(Boolean).forEach((element) => {
      element.inert = next;
      if (next) element.setAttribute("aria-hidden", "true");
      else element.removeAttribute("aria-hidden");
    });
    if (save) saveUi();
    syncPlaybackDock();
    renderTimelineCueTimingReview();
  }

  function clickElement(element) {
    if (element && !element.disabled) element.click();
  }

  function projectDocument() {
    const record = rehearsal(); if (record) return record.document;
    try {
      const documentValue = JSON.parse(bridge.exportDocumentString({ timingView: true }));
      return documentValue && documentValue.project ? documentValue : null;
    } catch (_) { return null; }
  }

  function sceneTimelineSeconds(scene) { return TD.duration(scene); }

  function derivedSectionDuration(project, section) {
    return Math.max(0.1, childScenes(project, section).reduce((sum, scene) => sum + sceneTimelineSeconds(scene), 0));
  }

  /* 2026-09-17 本人指示「シーンパネルとタイムラインは常に繋がっている状態に」。
     セクション時間は**シーンの秒数の合計そのもの**。保存してある
     timelineDurationSeconds は控えにすぎないので、ここでは見ない——
     シーンを足した・消したときに控えが古いままでもずれないようにするため。
     セクション時間を打ち替えたときは、stage-sketch.js 側がその比で
     各シーンの見せる時間・移動時間を配り直す（＝合計が変わる）。 */
  function sectionDurationSeconds(project, section) {
    return derivedSectionDuration(project, section);
  }

  function syncSectionDurationControls(project) {
    const section = currentSection(project);
    const hasFixedTime = Boolean(section && timeline && timeline.sectionId === section.id
      && timeline.source === "fallback" && lockedTimelinePositions.some((seconds) => seconds > 1e-6));
    const disabled = !section || typeof bridge.setSectionTimelineDurationSeconds !== "function" || hasFixedTime;
    els.sectionDurationNumber.disabled = disabled;
    els.sectionDurationNumber.title = hasFixedTime ? tx("固定された時刻に影響するため調整できません") : "";
    if (!section || typeof bridge.setSectionTimelineDurationSeconds !== "function") return;
    /* 2026-09-17 修正: 打っている最中は文字を書き戻さない。
       書き戻すと "56." の "." が落ちてカーソルが先頭へ飛び、
       次の "7" が頭に入って "756" になっていた（小数が打てない状態だった）。
       ドラッグ中の表示は continueDurationScrub が自分で入れる。 */
    if (document.activeElement === els.sectionDurationNumber) return;
    const seconds = Math.round(sectionDurationSeconds(project, section) * 10) / 10;
    els.sectionDurationNumber.value = String(seconds);
  }

  function normalizedSectionDuration(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(Math.max(number, 0.1) * 10) / 10 : null;
  }

  function writeCurrentSectionDuration(value, { render = false, finalize = false, review = true } = {}) {
    const documentValue = projectDocument();
    const section = documentValue && currentSection(documentValue.project);
    const seconds = normalizedSectionDuration(value);
    const hasFixedTime = Boolean(section && timeline && timeline.sectionId === section.id
      && timeline.source === "fallback" && lockedTimelinePositions.some((lockedSeconds) => lockedSeconds > 1e-6));
    if (!section || seconds === null || typeof bridge.setSectionTimelineDurationSeconds !== "function" || hasFixedTime) {
      if (finalize && documentValue) syncSectionDurationControls(documentValue.project);
      return false;
    }
    const changed = Math.abs(sectionDurationSeconds(documentValue.project, section) - seconds) > 1e-9;
    const checkpoint = changed && durationEditSectionId !== section.id;
    const applied = bridge.setSectionTimelineDurationSeconds(section.id, seconds, { checkpoint, finalize, review });
    if (!applied) return false;
    if (changed) durationEditSectionId = section.id;
    /* 2026-09-17 修正: 打っている最中は文字を書き戻さない。
       "56." を打つと normalizedSectionDuration が 56 に丸めて書き戻し、
       "." が消えてカーソルが先頭へ飛ぶため、次の "7" が頭に入って "756" になっていた。
       ドラッグ中の表示は continueDurationScrub が自分で入れる。 */
    if (document.activeElement !== els.sectionDurationNumber) {
      els.sectionDurationNumber.value = String(seconds);
    }
    if (render) renderTimeline();
    return true;
  }

  function finishSectionDurationEdit(value, review = true) {
    writeCurrentSectionDuration(value, { render: true, finalize: true, review });
    durationEditSectionId = null;
  }

  function initializeTimelineDrawer() {
    document.body.dataset.stageWorkspaceMode ||= "normal";
    panel.hidden = false;
    document.body.classList.add("stage-timeline-ready");
    applyTimelineHeight();
    setTimelineCollapsed(ui.collapsed);
    syncTimelineAvailability();
    renderTimeline();
    saveUi();
  }

  // 3D／全画面の間は、舞台画面の上にタイムラインを残さない。再生時計と
  // シーン同期は止めず、戻った時点のドロワー状態だけをそのまま復元する。
  function timelineOverlayIsOpen() {
    const overlay = document.getElementById("stage-fpv-overlay");
    return Boolean(overlay && !overlay.hidden);
  }

  function timelineInteractionIsBlocked() {
    const workspace = document.body.dataset.gammaWorkspace;
    return document.documentElement.dataset.gammaEdition === "lite"
      || (fieldMobile && workspace !== "rehearsal") || workspace === "light-placement" || workspace === "venue-setup"
      || document.body.classList.contains("stage-fullscreen") || timelineOverlayIsOpen();
  }

  function syncTimelineAvailability() {
    const blocked = timelineInteractionIsBlocked();
    panel.classList.toggle("is-suspended", blocked);
    panel.inert = blocked;
    syncPlaybackDock();
  }

  let fieldCuePresentations = [];
  window.STAGE_FIELD_TIMELINE = Object.freeze({
    read() {
      if (!timeline) return { canPlay: false, playing: false, elapsed: 0, currentCue: "", nextCue: "" };
      const next = fieldCuePresentations.find(cue => cue.seconds > seekSeconds + 1e-6);
      const current = [...fieldCuePresentations].reverse().find(cue => cue.seconds <= seekSeconds + 1e-6 && cue.sceneId === activeStageSceneId());
      return { canPlay: Boolean(timeline && !els.play.disabled), playing: timelineIsPlaying(),
        elapsed: timeDomain?.valid ? seekSeconds + timeline.timeOffset - timeDomain.origin : seekSeconds + (timeline.timeOffset || 0),
        currentCue: current ? [cueShownName(current), current.rangeText].filter(Boolean).join(" · ") : "", nextCue: next ? [next.sceneNumber, cueShownName(next), next.rangeText].filter(Boolean).join(" · ") : "" };
    },
    go: toggleTimelinePlayback,
    next: () => stepNearestTimelineCue(1, "all", false),
  });

  window.addEventListener("gamma-workspace-change", syncTimelineAvailability);
  window.addEventListener("gamma-workspace-change", () => {
    if (document.body.dataset.gammaWorkspace !== "script") document.body.classList.remove("gamma-script-timeline-open");
  });

  function childScenes(project, section) {
    const rows = Array.isArray(project.scenes) ? project.scenes : [];
    if (!section) return rows.filter((row) => row && row.kind === "scene");
    const at = rows.findIndex((row) => row.id === section.id);
    const out = [];
    for (let i = at + 1; i < rows.length && finite(rows[i].depth, 0) > finite(section.depth, 0); i += 1) {
      if (rows[i].kind === "scene") out.push(rows[i]);
    }
    return out;
  }

  function sectionForScene(project, sceneId) {
    const rows = Array.isArray(project.scenes) ? project.scenes : [];
    const at = rows.findIndex((row) => row.id === sceneId);
    if (at < 0) return rows.find((row) => row.kind === "section") || null;
    if (rows[at].kind === "section") return rows[at];
    const depth = finite(rows[at].depth, 0);
    for (let i = at - 1; i >= 0; i -= 1) {
      if (rows[i].kind === "section" && finite(rows[i].depth, 0) < depth) return rows[i];
    }
    return null;
  }

  function currentSection(project) {
    return sectionForScene(project, project.activeSceneId);
  }

  function sectionTimelineUnit(section) {
    return countTimelineEnabled && section && section.timelineUnit === "count" ? "count" : "time";
  }

  function closeUnitWarning({ focus = true } = {}) {
    if (!els.unitWarningModal || els.unitWarningModal.hidden) return;
    els.unitWarningModal.hidden = true;
    els.unitWarningBackdrop.hidden = true;
    const target = unitWarningReturnFocus;
    pendingUnitChange = null;
    unitWarningReturnFocus = null;
    if (focus && target && target.isConnected) target.focus({ preventScroll: true });
  }

  function openUnitWarning() {
    if (!countTimelineEnabled) return;
    const documentValue = projectDocument();
    const section = documentValue && currentSection(documentValue.project);
    if (!section || !els.unitWarningModal || typeof bridge.setSectionTimelineUnit !== "function") return;
    const next = sectionTimelineUnit(section) === "count" ? "time" : "count";
    pendingUnitChange = { sectionId: section.id, next };
    unitWarningReturnFocus = els.unitToggle;
    els.unitWarningSummary.textContent = tx(next === "count"
      ? "このセクションをカウント式で表示します。"
      : "このセクションを時間式で表示します。");
    els.unitWarningConfirm.textContent = tx(next === "count"
      ? "カウント式に切り替える"
      : "時間式に切り替える");
    els.unitWarningBackdrop.hidden = false;
    els.unitWarningModal.hidden = false;
    els.unitWarningConfirm.focus({ preventScroll: true });
  }

  function confirmUnitWarning() {
    const pending = pendingUnitChange;
    if (!pending || typeof bridge.setSectionTimelineUnit !== "function") return;
    if (!bridge.setSectionTimelineUnit(pending.sectionId, pending.next)) return;
    ui.unit = pending.next;
    closeUnitWarning({ focus: false });
    renderTimeline();
    els.unitToggle.focus({ preventScroll: true });
  }

  function anchorsFor(track) {
    const bpm = Math.max(1, finite(track && track.countBpm, 120));
    const first = Math.max(0, finite(track && track.firstCountSec, 0));
    const map = new Map();
    (Array.isArray(track && track.anchors) ? track.anchors : []).forEach((anchor) => {
      const count = finite(anchor && anchor.count, NaN);
      const sec = finite(anchor && anchor.sec, NaN);
      if (Number.isFinite(count) && Number.isFinite(sec) && count > 1 && sec >= 0) map.set(count, sec);
    });
    const out = [{ count: 1, sec: first, locked: Boolean(track && track.firstLocked) }];
    [...map.entries()].sort((a, b) => a[0] - b[0]).forEach(([count, sec]) => {
      const raw = (track.anchors || []).find((anchor) => Math.abs(finite(anchor && anchor.count, NaN) - count) < 1e-6);
      if (sec > out[out.length - 1].sec) out.push({ count, sec, locked: !raw || raw.locked !== false });
    });
    out.bpm = bpm;
    return out;
  }

  function countToSec(track, count) {
    const anchors = anchorsFor(track);
    if (anchors.length === 1) return anchors[0].sec + (count - 1) * 60 / anchors.bpm;
    const slope = (a, b) => (b.sec - a.sec) / (b.count - a.count);
    if (count <= anchors[0].count) return anchors[0].sec + (count - anchors[0].count) * slope(anchors[0], anchors[1]);
    for (let i = 0; i < anchors.length - 1; i += 1) {
      if (count <= anchors[i + 1].count) return anchors[i].sec + (count - anchors[i].count) * slope(anchors[i], anchors[i + 1]);
    }
    const end = anchors.length - 1;
    return anchors[end].sec + (count - anchors[end].count) * slope(anchors[end - 1], anchors[end]);
  }

  function secToCount(track, sec) {
    const anchors = anchorsFor(track);
    if (anchors.length === 1) return 1 + (sec - anchors[0].sec) * anchors.bpm / 60;
    const slope = (a, b) => (b.sec - a.sec) / (b.count - a.count);
    if (sec <= anchors[0].sec) return anchors[0].count + (sec - anchors[0].sec) / slope(anchors[0], anchors[1]);
    for (let i = 0; i < anchors.length - 1; i += 1) {
      if (sec <= anchors[i + 1].sec) return anchors[i].count + (sec - anchors[i].sec) / slope(anchors[i], anchors[i + 1]);
    }
    const end = anchors.length - 1;
    return anchors[end].count + (sec - anchors[end].sec) / slope(anchors[end - 1], anchors[end]);
  }

  function countSyncPayload(track) {
    const phrases = (Array.isArray(track && track.phrases) ? track.phrases : [])
      .map((phrase) => ({
        fromCount: Math.max(1, finite(phrase && phrase.fromCount, 1)),
        length: Math.max(1, finite(phrase && phrase.length, 8)),
      }))
      .sort((a, b) => a.fromCount - b.fromCount);
    if (!phrases.length || phrases[0].fromCount > 1) phrases.unshift({ fromCount: 1, length: 8 });
    return {
      countBpm: Math.max(1, finite(track && track.countBpm, 120)),
      firstCountSec: Math.max(0, finite(track && track.firstCountSec, 0)),
      firstSet: Boolean(track && track.firstSet),
      firstLocked: Boolean(track && track.firstLocked),
      anchors: anchorsFor(track).slice(1).map((anchor) => ({
        count: anchor.count,
        sec: anchor.sec,
        locked: anchor.locked !== false,
      })),
      phrases,
    };
  }

  function phraseInfo(track, count) {
    const phrases = countSyncPayload(track).phrases;
    let number = 0;
    for (let index = 0; index < phrases.length; index += 1) {
      const current = phrases[index];
      const next = phrases[index + 1];
      const end = next ? next.fromCount : Infinity;
      if (count >= current.fromCount && count < end) {
        const offset = Math.floor((count - current.fromCount) / current.length);
        return {
          number: number + offset + 1,
          head: current.fromCount + offset * current.length,
          length: current.length,
        };
      }
      if (next) number += Math.ceil((next.fromCount - current.fromCount) / current.length);
    }
    return { number: Math.floor((count - 1) / 8) + 1, head: Math.floor((count - 1) / 8) * 8 + 1, length: 8 };
  }

  function phraseHeadCounts(track, lastCount) {
    const phrases = countSyncPayload(track).phrases;
    const heads = new Set([1]);
    phrases.forEach((phrase, index) => {
      const next = phrases[index + 1];
      const end = next ? next.fromCount : lastCount + phrase.length;
      for (let count = phrase.fromCount; count <= Math.min(lastCount + 1e-6, end - 1e-6); count += phrase.length) {
        heads.add(Math.round(count * 1000) / 1000);
      }
    });
    anchorsFor(track).forEach((anchor) => heads.add(anchor.count));
    return [...heads].sort((a, b) => a - b);
  }

  function effectiveTempo(track, count) {
    const anchors = anchorsFor(track);
    if (anchors.length < 2) return anchors.bpm;
    let pair = [anchors[0], anchors[1]];
    for (let index = 0; index < anchors.length - 1; index += 1) {
      if (count >= anchors[index].count && count <= anchors[index + 1].count) pair = [anchors[index], anchors[index + 1]];
    }
    if (count > anchors[anchors.length - 1].count) pair = anchors.slice(-2);
    return 60 * (pair[1].count - pair[0].count) / Math.max(0.001, pair[1].sec - pair[0].sec);
  }

  function canEditCountSync() {
    if (!countTimelineEnabled) return false;
    if(rehearsal())return false;
    return Boolean(timeline && typeof bridge.setTimelineCountSync === "function"
      && (timeline.source === "formation" || timeline.trackId));
  }

  function persistCountSync(track) {
    if (!canEditCountSync()) return false;
    return Boolean(bridge.setTimelineCountSync({
      source: timeline.source,
      sectionId: timeline.sectionId,
      songId: timeline.songId,
      trackId: timeline.trackId,
    }, countSyncPayload(track)));
  }

  function formationGroups(song) {
    const frames = (Array.isArray(song && song.frames) ? song.frames : [])
      .filter((frame) => Number.isFinite(Number(frame && frame.count)))
      .slice().sort((a, b) => finite(a.count) - finite(b.count));
    const byId = new Map(frames.map((frame) => [frame.id, frame]));
    const groups = (song && song.scenePlan && Array.isArray(song.scenePlan.segments)
      ? song.scenePlan.segments : [])
      .filter((segment) => byId.has(segment.fromFrameId))
      .map((segment) => ({ ...segment, count: finite(byId.get(segment.fromFrameId).count) }))
      .sort((a, b) => a.count - b.count);
    if (frames.length && (!groups.length || groups[0].count > finite(frames[0].count) + 1e-9)) {
      groups.unshift({ id: "timeline-head", fromFrameId: frames[0].id, count: finite(frames[0].count), implicit: true });
    }
    return { frames, byId, groups };
  }

  // シーンは「見せる区間」、その末尾に次のシーンへ入るための転換を置く。
  // segment.end は再生中に前シーンを保つ範囲なので変えず、sceneEnd だけを
  // 見た目上のシーン終端として分ける。これで転換が終わる瞬間に次シーンへ入る。
  function withSceneTransitionPhases(segments, transitions) {
    const phased = segments.map((segment) => ({ ...segment, sceneEnd: segment.end }));
    (transitions || []).forEach((transition) => {
      const source = transition.sourceSceneId
        ? phased.find((segment) => segment.sceneId === transition.sourceSceneId)
        : [...phased].reverse().find((segment) => segment.sceneId
          && transition.start >= segment.start - 1e-6
          && transition.end <= segment.end + 1e-6);
      if (!source) return;
      source.sceneEnd = Math.max(source.start, Math.min(source.sceneEnd, transition.start));
      source.transitionId = transition.id;
    });
    return phased;
  }

  function formationTimelines(project, section) { return TD.formationTimelines(project, section); }

  function fallbackTimeline(project, section) {
    const scenes = childScenes(project, section);
    const active = scenes.find((scene) => scene.id === project.activeSceneId) || scenes[0] || null;
    // Count alignment follows the M cue at the selected scene, never its archived assignment.
    const clips = window.STAGE_MUSIC_CUES.schedule(project, TD, {sectionId:section?.id}).clips;
    const sceneStart = TD.resolve(project).byId.get(active?.id)?.start;
    const cueTrackId = TD.mediaAt(clips, sceneStart)?.clip.trackId || clips[0]?.trackId || null;
    const ownedTrackId = timeline && timeline.sectionId === (section && section.id || null)
      && typeof bridge.getTimelineAudioTrackId === "function" ? bridge.getTimelineAudioTrackId() : null;
    const trackId = (ownedTrackId && (project.audioTracks || []).some(track => track.id === ownedTrackId) ? ownedTrackId : null)
      || cueTrackId;
    const audioTrack = (project.audioTracks || []).find((track) => track.id === trackId) || null;
    const baseDuration = Math.max(0.1, scenes.reduce((sum, scene) => sum + sceneTimelineSeconds(scene), 0));
    const desiredDuration = section ? sectionDurationSeconds(project, section) : baseDuration;
    const scale = desiredDuration / baseDuration;
    let at = 0;
    const transitions = [];
    const segments = scenes.map((scene, index) => {
      const rehearsal = scene.rehearsal || {};
      const hold = Math.max(0, sceneSeconds(rehearsal.holdDurationSeconds, DEFAULT_SCENE_HOLD_SECONDS));
      const travel = Math.max(0, sceneSeconds(rehearsal.transitionToNextSeconds, DEFAULT_SCENE_TRAVEL_SECONDS));
      const duration = sceneTimelineSeconds(scene) * scale;
      const item = {
        id: scene.id, sceneId: scene.id, title: scene.title || `${tx("シーン")}${index + 1}`,
        start: at, end: at + duration,
        timelineLockEdge: rehearsal.timelineLockEdge || null,
      };
      if (index < scenes.length - 1) transitions.push({
        id: `${scene.id}-transition`,
        title: travel > 0 ? tx("転換") : tx("転換ポイント"),
        start: travel > 0 ? at + Math.max(0, hold) * scale : at + duration,
        end: at + duration,
        sourceSceneId: scene.id,
        targetSceneId: scenes[index + 1].id,
        timelineLockEdge: rehearsal.transitionLockEdge || null,
        isPoint: travel <= 0,
      });
      at += duration;
      return item;
    });
    return {
      sectionId: section && section.id || null,
      sectionTitle: section && section.title || project.title || tx("ショー全体"),
      songId: "fallback",
      title: audioTrack && audioTrack.title || tx("まだ音源がありません。"),
      track: audioTrack || { countBpm: 120, firstCountSec: 0, firstSet: false, firstLocked: false, anchors: [], phrases: [{ fromCount: 1, length: 8 }] },
      trackId,
      gainDb: normalizedAudioGainDb(audioTrack && audioTrack.gainDb),
      duration: trackId
        ? Math.max(8, at, finite(audioTrack && audioTrack.durationSeconds, 0))
        : desiredDuration,
      segments: withSceneTransitionPhases(segments, transitions),
      transitions,
      source: "fallback",
    };
  }

  function timelineChoices() {
    const documentValue = projectDocument();
    if (!documentValue) return { project: null, section: null, choices: [] };
    const project = documentValue.project;
    if (rehearsal()) return { project, section:currentSection(project), choices:[TD.showTimeline(TD.resolve(project))] };
    if (!project.timecode) timeScope = "section";
    const section = currentSection(project);
    const choices = formationTimelines(project, section);
    if (timeScope === "show" && project.timecode) return { project, section, choices: [TD.showTimeline(TD.resolve(project))] };
    return { project, section, choices: choices.length ? choices : [fallbackTimeline(project, section)] };
  }

  function sectionBoundaryTransitions(project, section) {
    const rows = Array.isArray(project.scenes) ? project.scenes : [];
    const sectionIndex = rows.findIndex((row) => row && row.id === (section && section.id));
    if (sectionIndex < 0) return { incoming: null, outgoing: null };
    const depth = finite(section.depth, 0);
    const siblings = rows.map((row, index) => ({ row, index }))
      .filter(({ row }) => row && row.kind === "section" && finite(row.depth, 0) === depth);
    const siblingIndex = siblings.findIndex(({ index }) => index === sectionIndex);
    const previous = siblingIndex > 0 ? siblings[siblingIndex - 1].row : null;
    const next = siblingIndex >= 0 && siblingIndex + 1 < siblings.length ? siblings[siblingIndex + 1].row : null;
    const lastScene = (owner) => childScenes(project, owner).slice(-1)[0] || null;
    const incomingScene = previous && lastScene(previous);
    const outgoingScene = next && lastScene(section);
    const travel = (scene) => Math.max(0, sceneSeconds(scene && scene.rehearsal && scene.rehearsal.transitionToNextSeconds, 0));
    const incomingSeconds = travel(incomingScene), outgoingSeconds = travel(outgoingScene);
    return {
      incoming: incomingScene && incomingSeconds > 0 ? { scene: incomingScene, seconds: incomingSeconds, section: previous } : null,
      outgoing: outgoingScene && outgoingSeconds > 0 ? { scene: outgoingScene, seconds: outgoingSeconds, section: next } : null,
    };
  }

  function pxFor(seconds) {
    const timeWidth = Math.max(1, timelineWidth - timelineLeftInset);
    return timelineLeftInset + clamp(seconds, 0, timeline ? timeline.duration : 0)
      / Math.max(0.001, timeline ? timeline.duration : 1) * timeWidth;
  }
  function zoomBy(factor, clientX = null) {
    if (!timeline || ui.collapsed) return;
    const rect = els.viewport.getBoundingClientRect();
    const labelWidth = finite(getComputedStyle(root).getPropertyValue("--stage-timeline-label-width"), 156);
    const anchorX = Number.isFinite(clientX) ? clientX : rect.left + rect.width / 2;
    const visibleX = clamp(anchorX - rect.left - labelWidth, 0, Math.max(1, rect.width - labelWidth));
    const secondsAtAnchor = clamp((els.viewport.scrollLeft + visibleX - timelineLeftInset) * secondsPerPixel(),
      0, timeline.duration);
    const nextZoom = clamp(ui.zoom * factor, ZOOM_MIN, ZOOM_MAX);
    if (Math.abs(nextZoom - ui.zoom) < 1e-9) return;
    ui.zoom = nextZoom;
    renderTimeline();
    els.viewport.scrollLeft = Math.max(0, timelineLeftInset + secondsAtAnchor / Math.max(0.001, timeline.duration)
      * (timelineWidth - timelineLeftInset) - visibleX);
    saveUi();
  }

  function isTextEntry(target) {
    return Boolean(target && (target.closest("input, select, textarea") || target.isContentEditable));
  }

  function countTimelineOffset() {
    if (!timeline?.managed || timeline.source === "formation") return 0;
    const clip = timeline.mediaClips.find(c => c.trackId === timeline.trackId);
    return clip ? clip.start - clip.mediaIn : 0;
  }
  const localSecToCount = seconds => secToCount(timeline.track, seconds - countTimelineOffset());
  const localCountToSec = count => countToSec(timeline.track, count) + countTimelineOffset();

  function snappedSeconds(seconds) {
    if (!timeline || ui.unit !== "count") return seconds;
    const count = localSecToCount(seconds);
    return localCountToSec(Math.round(count / ui.grid) * ui.grid);
  }

  function formatTime(seconds) {
    return TD.durationText(Math.max(0, finite(seconds, 0)));
  }

  function labelPosition(seconds) {
    if (!timeline) return "—";
    if (ui.unit === "count") {
      const count = Math.max(1, localSecToCount(seconds));
      return `${Math.round(count * 10) / 10} ${tx("カウント")}`;
    }
    return timeLabel(seconds, true);
  }


  function tcSecondsAt(localSeconds) {
    if (!timeline || !timeDomain) return null;
    if (timeDomain.config && timingErrors.length) return null;
    return TD.effectiveTimecode(timeDomain, localSeconds + (timeline.displayOffset ?? timeline.timeOffset ?? 0));
  }
  function timeLabel(seconds, tenths = true) { return TD.timecodeText(tcSecondsAt(seconds), tenths); }
  function tcEditable() {
    if (!timeline || !timeDomain || ui.unit === "count") return false;
    if (!timeDomain.config && timeline.source === "formation" && TD.timelineOffset(timeDomain, timeline).errors.length) return false;
    return timeDomain.config ? timeDomain.valid && !timingErrors.length : true;
  }
  function timingMessage(message = "") {
    timecodeError.textContent = message; timecodeError.hidden = !message;
  }
  function buildTimeContext(project) {
    timeDomain = TD.resolve(project);
    timingErrors = [...timeDomain.errors];
    const offsets = [];
    if (project.timecode) for (const section of project.scenes.filter(s => s.kind === "section")) {
      for (const tl of formationTimelines(project, section)) {
        const result = TD.timelineOffset(timeDomain, tl);
        offsets.push({ tl, ...result });
      }
    }
    const offset = TD.timelineOffset(timeDomain, timeline);
    timeline.timeOffset = offset.offset || 0;
    timeline.displayOffset = offset.offset ?? (timeDomain.sections.get(timeline.sectionId)?.start || 0);
    const placements = Array.isArray(project.timelineMedia?.placements) ? project.timelineMedia.placements : [];
    timeline.managed = timeline.source === "show" || placements.some(p => p?.sectionId === timeline.sectionId);
    const media = TD.resolveMedia(timeDomain, { includeLegacy: timeline.source === "show" });
    if (timeline.managed || project.timelineMedia) timingErrors.push(...media.errors);
    // Imported formation clocks use their own song offset after boundaries agree.
    for (const item of offsets) {
      if (item.errors.length || !item.tl.trackId || placements.some(p => p?.sectionId === item.tl.sectionId)) continue;
      media.clips = media.clips.filter(c => c.sectionId !== item.tl.sectionId || c.timelineId !== "fallback");
      const track = project.audioTracks.find(t => t.id === item.tl.trackId);
      if (track) media.clips.push({ id: `formation:${item.tl.sectionId}:${item.tl.songId}`, sectionId: item.tl.sectionId, timelineId: item.tl.songId,
        trackId: track.id, track, start: Math.max(0, item.offset), end: Math.min(timeDomain.sections.get(item.tl.sectionId).end, item.offset + track.durationSeconds), mediaIn: Math.max(0, -item.offset) });
    }
    timeline.mediaClips = media.clips.filter(c => timeline.source === "show" || c.sectionId === timeline.sectionId)
      .map(c => ({ ...c, start: c.start - timeline.timeOffset, end: c.end - timeline.timeOffset }));
    if (window.STAGE_MUSIC_CUES.supported(project)) {
      const music = window.STAGE_MUSIC_CUES.schedule(project, TD, timeline.source === "show" ? {} : {
        sectionId:timeline.sectionId, songId:timeline.songId, legacyTrackId:timeline.trackId,
      });
      timeline.managed = true;
      timingErrors = [...timeDomain.errors, ...music.errors];
      timeline.mediaClips = music.clips.filter(c => timeline.source === "show" || c.sectionId === timeline.sectionId)
        .filter(c => !c.timelineId || timeline.source === "show" || c.timelineId === timeline.songId)
        .map(c => ({...c, start:c.start-timeline.timeOffset, end:c.end-timeline.timeOffset}));
    }
    if (project.musicCueAudio && !window.STAGE_MUSIC_CUES.supported(project)) timingErrors.push({code:"music-version",message:"このMキュー音源の版は未対応です。原本を保持してください。"});
    // Until migration commits, legacy assignments never become a playback fallback.
    if (!window.STAGE_MUSIC_CUES.supported(project)) { timeline.managed = true; timeline.mediaClips = []; }
    timeline.legacyAudioFallback = false;
    timeline.mediaClips.sort((a, b) => a.start - b.start);
    if (timeline.managed) for (let i = 1; i < timeline.mediaClips.length; i++) {
      if (timeline.mediaClips[i].start < timeline.mediaClips[i - 1].end - .001
          && !timingErrors.some(e => e.code === "media-overlap")) timingErrors.push({
        code: "media-overlap", message: "音源の配置が重なっています。終了位置か開始シーンを調整してください。",
      });
    }
    if (timeline.managed && timeline.source !== "show") timeline.duration = Math.max(.1, (timeDomain.sections.get(timeline.sectionId)?.end || timeline.duration) - timeline.timeOffset);
    if (managedPlayback && (managedPlayback.projectId !== project.id || !timeline.managed || timingErrors.some(e => e.code !== "music-reference"))) pauseManagedPlayback();
    panel.classList.toggle("has-timecode", !!project.timecode);
    delete panel.dataset.timecodeDisplay; panel.dataset.timecodeUnit = ui.unit;
    const scope = document.getElementById("stage-timecode-scope");
    scope.hidden = !project.timecode; scope.value = timeScope;
    const input = document.getElementById("stage-timecode-seek");
    input.hidden = ui.unit === "count";
    input.disabled = !tcEditable();
    input.placeholder = "00:00:00.0";
    timingMessage(timingErrors.map(e => TD.errorText(e, tx)).join(" "));
    void refreshManagedAvailability();
  }
  function seekDisplayedTime(value) {
    if (!tcEditable()) return false;
    const parsed = TD.parseClock(value, { signed: !timeDomain.config });
    if (parsed === null) return false;
    const show = TD.fromEffectiveTimecode(timeDomain, parsed);
    if (show === null || show < -0.001 || show > timeDomain.duration + 0.001) return false;
    const local = show - (timeline.displayOffset ?? timeline.timeOffset ?? 0);
    const scene = timeDomain.scenes.find(s => show >= s.start && show < s.end) || timeDomain.scenes.at(-1);
    // A section audio track can extend past its last scene into the next section.
    // Follow the canonical show scene rather than treating that audio tail as local.
    if (local >= -0.001 && local <= timeline.duration + 0.001
        && (timeScope === "show" || timeline.segments.some(s => s.sceneId === scene?.id))) {
      seekToSeconds(clamp(local, 0, timeline.duration)); return true;
    }
    if (!scene || timeScope === "show") return false;
    if (blockLightNavigation(scene.id)) return false;
    pendingTcSeek = { showSeconds: show, sceneId: scene.id, until: Date.now() + 3000 };
    openTimelineSceneById(scene.id);
    return applyPendingTcSeek() || true;
  }
  function applyPendingTcSeek() {
    if (!pendingTcSeek || !timeline) return false;
    if (Date.now() > pendingTcSeek.until) { pendingTcSeek = null; return false; }
    if (!timeline.segments.some(s => s.sceneId === pendingTcSeek.sceneId)) return false;
    const local = pendingTcSeek.showSeconds - (timeline.displayOffset ?? timeline.timeOffset ?? 0);
    pendingTcSeek = null; voxSeekJustApplied = true;
    seekToSeconds(clamp(local, 0, timeline.duration)); return true;
  }
  function pauseManagedPlayback() {
    managedGeneration++;
    if (managedPlayback?.frame) cancelAnimationFrame(managedPlayback.frame);
    managedPlayback = null; managedClipId = null; managedAudioAttempt = null;
    managedAudioFailures.clear();
    bridge.pauseTimelineAudio?.();
    reviewRate.apply(1);
    syncMissingAudioWarning();
  }
  function managedMediaAt(seconds) { return TD.mediaAt(timeline?.mediaClips || [], seconds); }
  function failManagedAudio(reason, trackId = managedAudioAttempt?.trackId) {
    const attempt = managedAudioAttempt;
    if (!managedPlayback || !attempt || attempt.trackId !== trackId || attempt.clipId !== managedClipId) return;
    const detail = { clipId: attempt.clipId, trackId, reason, readyState: els.audio.readyState,
      paused: els.audio.paused, currentTime: els.audio.currentTime, mediaSeconds: attempt.mediaSeconds,
      elapsedMs: performance.now() - attempt.at, errorCode: els.audio.error?.code || null };
    managedAudioFailures.set(attempt.clipId, reason);
    managedAudioAttempt = null;
    bridge.pauseTimelineAudio?.(); // Also cancel play-after-load, including late metadata.
    syncMissingAudioWarning();
    window.dispatchEvent(new CustomEvent("stage-timeline-audio-fallback", { detail }));
  }
  window.addEventListener("stage-timeline-audio-playback-failed", event => {
    failManagedAudio(event.detail?.reason || "play-rejected", event.detail?.trackId);
  });
  els.audio?.addEventListener("error", () => failManagedAudio("media-error"));
  function syncManagedAudio(seconds, playing, force = false) {
    const media = playableManagedMediaAt(seconds);
    if (!media) {
      if (managedClipId !== null || !els.audio.paused) bridge.pauseTimelineAudio?.();
      managedClipId = null; managedAudioAttempt = null; return;
    }
    if (force || managedClipId !== media.clip.id) {
      bridge.pauseTimelineAudio?.();
      managedClipId = media.clip.id;
      managedAudioAttempt = { clipId: media.clip.id, trackId: media.clip.trackId,
        at: performance.now(), mediaSeconds: media.seconds, started: false };
      applyAudioLevels(media.clip.track.gainDb);
      reviewRate.apply();
      if (bridge.activateTimelineAudio(media.clip.trackId, { seekSeconds: media.seconds, play: playing }) === false)
        failManagedAudio("activation-failed", media.clip.trackId);
    }
  }
  function managedFrame(now) {
    const clock = managedPlayback;
    if (!clock || !timeline?.managed) return;
    // A rejected play or an unending media load must not hold the show clock forever.
    if (managedAudioAttempt && !managedAudioAttempt.started) {
      const active = bridge.isTimelineAudioActive(managedAudioAttempt.trackId);
      if (active && els.audio.readyState >= 2 && (els.audio.ended
          || !els.audio.paused && els.audio.currentTime > managedAudioAttempt.mediaSeconds + .001))
        managedAudioAttempt.started = true;
      else if (now - managedAudioAttempt.at >= MANAGED_AUDIO_START_TIMEOUT_MS)
        failManagedAudio("start-timeout");
    }
    let next = clock.seconds + reviewRate.elapsed(now - clock.at);
    const media = playableManagedMediaAt(clock.seconds);
    if (media && managedClipId === media.clip.id) {
      if (bridge.isTimelineAudioActive(media.clip.trackId) && els.audio.readyState >= 2) {
        if (els.audio.currentTime >= media.clip.mediaIn + media.clip.end - media.clip.start - .015) next = media.clip.end;
        else if (els.audio.ended) { /* Continue the remaining interval in silence. */ }
        else if (!els.audio.paused) next = media.clip.start + els.audio.currentTime - media.clip.mediaIn;
        else next = clock.seconds; // Loading, interruption or an explicit audio pause cannot run ahead.
      } else next = clock.seconds;
    } else {
      const upcoming = reviewRate.get() <= 2 && timeline.mediaClips.find(c => managedAudioAvailability.get(c.trackId) !== false
        && !managedAudioFailures.has(c.id) && c.start > clock.seconds && c.start <= next);
      if (upcoming) next = upcoming.start;
    }
    if (ui.loop && ui.loopB > ui.loopA && next >= ui.loopB) { next = ui.loopA; managedClipId = null; }
    seekSeconds = clamp(next, 0, timeline.duration);
    clock.seconds = seekSeconds; clock.at = now;
    if (seekSeconds >= timeline.duration) { pauseManagedPlayback(); syncTimelinePlaybackScene(seekSeconds); updatePlayhead(); return; }
    syncManagedAudio(seekSeconds, true);
    syncTimelinePlaybackScene(seekSeconds);
    updatePlayhead();
    if (managedPlayback === clock) clock.frame = requestAnimationFrame(managedFrame);
  }
  async function startManagedPlayback() {
    if (!timeline?.managed || timingErrors.some(e => e.code !== "music-reference")) return;
    pauseManagedPlayback(); pauseSilentPlayback({ update: false }); stopAudioPlayheadAnimation();
    const generation = ++managedGeneration, requested = renderedTimelineIdentity;
    // Request resume in the user action. A suspended gain context's pending resume
    // promise must not prevent the transport from starting its bounded audio attempt.
    void ensureAudioGainGraph();
    await refreshManagedAvailability();
    if (generation !== managedGeneration || requested !== renderedTimelineIdentity
        || !timeline?.managed || timingErrors.some(e => e.code !== "music-reference")) return;
    if (seekSeconds >= timeline.duration - .001) seekSeconds = 0;
    managedPlayback = { at: performance.now(), seconds: seekSeconds, projectId: timeDomain.project.id, frame: 0 };
    syncManagedAudio(seekSeconds, true, true);
    syncTimelinePlaybackScene(seekSeconds);
    timingMessage(timingErrors.map(e => TD.errorText(e, tx)).join(" "));
    syncMissingAudioWarning();
    managedPlayback.frame = requestAnimationFrame(managedFrame); updatePlayhead();
  }
  function renderManagedAudio() {
    if (!timeline?.managed) return;
    clearLane(els.audioLane);
    for (const clip of timeline.mediaClips) {
      const button = document.createElement("button"); button.type = "button";
      button.className = "stage-timeline-audio-block"; button.dataset.trackId = clip.trackId;
      button.textContent = `${clip.track.title} · ${timeLabel(clip.start)}`;
      button.title = `${clip.track.title} / ${clip.mediaIn.toFixed(1)}s`;
      placeBlock(button, Math.max(0, clip.start), clip.end); els.audioLane.append(button);
      bridge.hasTimelineAudioFile(clip.trackId).then(available => { if (!available && button.isConnected) showMissingAudioState(button, clip.track.title); });
      button.onclick = () => { if (button.dataset.audioMissing === "true") bridge.openTimelineAudioRelinkPicker(clip.trackId); else seekToSeconds(Math.max(0, clip.start)); };
      button.ondblclick = () => { openAudioDetails(clip.trackId, button); };
    }
  }
  function renderTimeOrigin() {
    els.surface.querySelectorAll(".stage-timecode-origin").forEach(n => n.remove());
    if (!timeDomain?.valid || timingErrors.length) return;
    const local = timeDomain.origin - timeline.timeOffset;
    if (local < 0 || local > timeline.duration) return;
    const marker = document.createElement("div"); marker.className = "stage-timecode-origin";
    marker.style.left = `${pxFor(local)}px`;
    marker.setAttribute("aria-label", tx("本編開始")); marker.title = tx("本編開始"); els.scenesLane.append(marker);
  }

  function clearLane(lane) { while (lane && lane.firstChild) lane.firstChild.remove(); }

  function niceTimelineStep(minimum) {
    const safe = Math.max(0.001, finite(minimum, 1));
    const power = 10 ** Math.floor(Math.log10(safe));
    const unit = safe / power;
    return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
  }

  function renderRuler() {
    clearLane(els.ruler);
    if (!timeline) return;
    const pxPerSec = timelineWidth / timeline.duration;
    const fragment = document.createDocumentFragment();
    if (ui.unit === "time") {
      const TC_STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
      const minSec = 132 / Math.max(0.000001, pxPerSec);
      const step = TC_STEPS.find(s => s >= minSec) || Math.ceil(minSec / 3600) * 3600;
      const base = tcSecondsAt(0), origin = base === null ? 0 : base;
      const first = Math.ceil((origin - 1e-6) / step) * step;
      for (let i = 0; ; i++) {
        const tc = Math.round((first + i * step) * 10) / 10, sec = tc - origin;
        if (sec > timeline.duration + 1e-6) break;
        fragment.append(makeTick(sec, base === null ? "" : TD.timecodeText(tc, step < 1)));
      }
      els.surface.style.setProperty("--stage-timeline-grid", `${Math.max(1, step * pxPerSec)}px`);
      els.surface.style.setProperty("--stage-timeline-grid-offset", `${(pxFor(first - origin) % Math.max(1, step * pxPerSec)).toFixed(2)}px`);
    } else {
      els.surface.style.setProperty("--stage-timeline-grid-offset", "0px");
      const secPerCount = 60 / Math.max(1, finite(timeline.track && timeline.track.countBpm, 120));
      const step = niceTimelineStep(76 / Math.max(0.000001, secPerCount * pxPerSec));
      const firstCount = Math.max(1, Math.ceil(localSecToCount(0) / step) * step);
      const lastCount = localSecToCount(timeline.duration);
      for (let count = firstCount; count <= lastCount + 1e-6; count += step) {
        const sec = localCountToSec(count);
        if (sec >= 0 && sec <= timeline.duration) fragment.append(makeTick(sec, String(Math.round(count))));
      }
      els.surface.style.setProperty("--stage-timeline-grid", `${Math.max(1, step * secPerCount * pxPerSec)}px`);
    }
    els.ruler.append(fragment);
  }

  function makeTick(seconds, label) {
    const tick = document.createElement("i");
    tick.className = "stage-timeline-tick";
    tick.style.left = `${pxFor(seconds)}px`;
    const text = document.createElement("span");
    text.textContent = label;
    tick.append(text);
    return tick;
  }

  function anchorRecord(track, count) {
    if (count <= 1) return {
      count: 1,
      sec: Math.max(0, finite(track && track.firstCountSec, 0)),
      set: Boolean(track && track.firstSet),
      locked: Boolean(track && track.firstLocked),
      start: true,
    };
    const anchor = (Array.isArray(track && track.anchors) ? track.anchors : [])
      .find((item) => Math.abs(finite(item && item.count, NaN) - count) < 1e-6);
    return anchor ? {
      count,
      sec: Math.max(0, finite(anchor.sec, countToSec(track, count))),
      set: true,
      locked: anchor.locked !== false,
      start: false,
    } : { count, sec: countToSec(track, count), set: false, locked: false, start: false };
  }

  function anchorIconMarkup(state) {
    if (state === "unset") return '<svg class="stage-timeline-anchor-icon" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="5.5"></circle></svg>';
    const shackle = state === "locked"
      ? '<path d="M5.2 7.6V5.8a3.8 3.8 0 0 1 7.6 0v1.8"></path>'
      : '<path d="M6.2 7.6V5.8a3.8 3.8 0 0 1 7.3-1.5"></path>';
    return `<svg class="stage-timeline-anchor-icon" viewBox="0 0 18 18" aria-hidden="true">${shackle}<rect class="stage-timeline-anchor-lock-body" x="3.4" y="7.2" width="11.2" height="8.2" rx="1"></rect><rect class="stage-timeline-anchor-lock-hole" x="8.1" y="10" width="1.8" height="3.2" rx=".8"></rect></svg>`;
  }

  function anchorLabel(record) {
    if (record.start) return `開始 ${record.sec.toFixed(3)}s`;
    return `第${phraseInfo(timeline.track, record.count).number} ${record.sec.toFixed(3)}s`;
  }

  function anchorActionLabel(record) {
    const name = record.start ? tx("開始位置") : `${tx("第")}${phraseInfo(timeline.track, record.count).number}`;
    if (!record.set) return `${name}。${tx("押すとこの位置を固定します")}`;
    if (record.locked) return `${name} ${record.sec.toFixed(3)}秒。${tx("押すと鍵を開きます")}`;
    return record.start
      ? `${name} ${record.sec.toFixed(3)}秒。${tx("横へドラッグして調整。押すと鍵を閉じます")}`
      : `${name} ${record.sec.toFixed(3)}秒。${tx("横へドラッグして調整。押すと丸へ戻します")}`;
  }

  function writeAnchorRecord(track, record) {
    const sync = countSyncPayload(track);
    if (record.count <= 1) {
      sync.firstCountSec = Math.max(0, record.sec);
      sync.firstSet = Boolean(record.set);
      sync.firstLocked = Boolean(record.locked);
    } else {
      sync.anchors = sync.anchors.filter((anchor) => Math.abs(anchor.count - record.count) > 1e-6);
      if (record.set) sync.anchors.push({ count: record.count, sec: Math.max(0, record.sec), locked: Boolean(record.locked) });
      sync.anchors.sort((a, b) => a.count - b.count);
    }
    return { ...track, ...sync };
  }

  function cycleAnchor(count) {
    if (!canEditCountSync() || suppressAnchorClick) return;
    const current = anchorRecord(timeline.track, count);
    let next;
    if (!current.set) next = { ...current, sec: countToSec(timeline.track, count), set: true, locked: true };
    else if (current.locked) next = { ...current, locked: false };
    else if (current.start) next = { ...current, locked: true };
    else next = { ...current, set: false, locked: false };
    const updated = writeAnchorRecord(timeline.track, next);
    if (!persistCountSync(updated)) return;
    renderTimeline();
  }

  function beginAnchorDrag(event, record) {
    if (event.button !== 0 || !record.set || record.locked || !canEditCountSync()) return;
    anchorDrag = {
      pointerId: event.pointerId,
      count: record.count,
      startX: event.clientX,
      startSec: record.sec,
      originalTrack: timeline.track,
      moved: false,
      button: event.currentTarget,
    };
    window.getSelection?.().removeAllRanges();
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function continueAnchorDrag(event) {
    if (!anchorDrag || event.pointerId !== anchorDrag.pointerId) return;
    const deltaX = event.clientX - anchorDrag.startX;
    if (!anchorDrag.moved && Math.abs(deltaX) < 4) return;
    anchorDrag.moved = true;
    const anchors = anchorsFor(anchorDrag.originalTrack);
    const index = anchors.findIndex((anchor) => Math.abs(anchor.count - anchorDrag.count) < 1e-6);
    const minimum = index > 0 ? anchors[index - 1].sec + 0.001 : 0;
    const maximum = index >= 0 && index < anchors.length - 1
      ? anchors[index + 1].sec - 0.001 : timeline.duration;
    const seconds = clamp(anchorDrag.startSec + deltaX * secondsPerPixel(),
      minimum, Math.max(minimum, maximum));
    const record = { ...anchorRecord(anchorDrag.originalTrack, anchorDrag.count), sec: seconds };
    timeline.track = writeAnchorRecord(anchorDrag.originalTrack, record);
    anchorDrag.button.style.left = `${pxFor(seconds + countTimelineOffset())}px`;
    const caption = anchorDrag.button.querySelector(".stage-timeline-anchor-caption");
    if (caption) caption.textContent = anchorLabel(record);
    event.preventDefault();
  }

  function endAnchorDrag(event) {
    if (!anchorDrag || event.pointerId !== anchorDrag.pointerId) return;
    const moved = anchorDrag.moved;
    const original = anchorDrag.originalTrack;
    anchorDrag = null;
    if (!moved) return;
    suppressAnchorClick = true;
    window.setTimeout(() => { suppressAnchorClick = false; }, 0);
    if (!persistCountSync(timeline.track)) timeline.track = original;
    renderTimeline();
  }

  function cancelAnchorDrag(event) {
    if (!anchorDrag || event.pointerId !== anchorDrag.pointerId) return;
    timeline.track = anchorDrag.originalTrack;
    anchorDrag = null;
    renderTimeline();
  }

  function renderAnchorLane() {
    clearLane(els.anchorsLane);
    if (!timeline || ui.unit !== "count" || !els.anchorsLane) return;
    const lastCount = Math.max(1, localSecToCount(timeline.duration));
    const counts = phraseHeadCounts(timeline.track, lastCount);
    const editable = canEditCountSync();
    counts.forEach((count, index) => {
      const seconds = localCountToSec(count);
      if (seconds < 0 || seconds > timeline.duration) return;
      const record = anchorRecord(timeline.track, count);
      const state = !record.set ? "unset" : record.locked ? "locked" : "open";
      const button = document.createElement("button");
      button.type = "button";
      button.className = `stage-timeline-anchor-mark is-${state}${record.start ? " is-start" : ""}`;
      button.dataset.anchorCount = String(count);
      button.style.left = `${pxFor(seconds)}px`;
      const nextSeconds = index < counts.length - 1 ? localCountToSec(counts[index + 1]) : timeline.duration;
      button.style.setProperty("--stage-timeline-anchor-caption-width", `${Math.max(0, pxFor(nextSeconds) - pxFor(seconds) - 42)}px`);
      button.disabled = !editable;
      button.setAttribute("aria-label", anchorActionLabel(record));
      button.title = button.getAttribute("aria-label");
      button.innerHTML = `${anchorIconMarkup(state)}${record.set || record.start ? `<span class="stage-timeline-anchor-caption">${record.set ? anchorLabel(record) : tx("開始位置")}</span>` : ""}`;
      button.addEventListener("click", () => cycleAnchor(count));
      button.addEventListener("pointerdown", (event) => beginAnchorDrag(event, record));
      button.addEventListener("pointermove", continueAnchorDrag);
      button.addEventListener("pointerup", endAnchorDrag);
      button.addEventListener("pointercancel", cancelAnchorDrag);
      els.anchorsLane.append(button);
    });
  }

  function markFirstCount() {
    if (!canEditCountSync() || ui.unit !== "count") return false;
    const current = anchorRecord(timeline.track, 1);
    const updated = writeAnchorRecord(timeline.track, {
      ...current,
      sec: clamp(seekSeconds - countTimelineOffset(), 0, Math.max(0, timeline.duration - countTimelineOffset())),
      set: true,
      locked: true,
    });
    if (!persistCountSync(updated)) return false;
    renderTimeline();
    return true;
  }

  function anchorCurrentPhraseHead() {
    if (!canEditCountSync() || ui.unit !== "count") return false;
    const count = localSecToCount(seekSeconds);
    const info = phraseInfo(timeline.track, count);
    const previousHead = info.head;
    const nextHead = info.head + info.length;
    const head = Math.abs(count - previousHead) <= Math.abs(nextHead - count) ? previousHead : nextHead;
    if (Math.abs(count - head) > info.length * 0.4) {
      els.status.textContent = tx("まとまりの頭に近い位置で押してください");
      return false;
    }
    const current = anchorRecord(timeline.track, head);
    const updated = writeAnchorRecord(timeline.track, {
      ...current,
      sec: clamp(seekSeconds - countTimelineOffset(), 0, Math.max(0, timeline.duration - countTimelineOffset())),
      set: true,
      locked: current.set ? current.locked : true,
    });
    if (!persistCountSync(updated)) return false;
    renderTimeline();
    return true;
  }

  function clearCountAnchors() {
    if (!canEditCountSync() || ui.unit !== "count") return false;
    const sync = countSyncPayload(timeline.track);
    if (!sync.anchors.length) return false;
    sync.anchors = [];
    if (!persistCountSync({ ...timeline.track, ...sync })) return false;
    renderTimeline();
    return true;
  }

  function placeBlock(element, start, end) {
    const left = pxFor(start);
    const right = pxFor(Math.max(start, end));
    element.style.left = `${left}px`;
    element.style.width = `${Math.max(2, right - left)}px`;
  }

  function audioBlockEndSeconds(currentTimeline, audioTrack) {
    const sectionEnd = Math.max(0, finite(currentTimeline && currentTimeline.duration, 0));
    const sourceDuration = Number(audioTrack && audioTrack.durationSeconds);
    return Number.isFinite(sourceDuration) && sourceDuration > 0
      ? Math.min(sectionEnd, sourceDuration)
      : sectionEnd;
  }

  function sampleAudioWaveform(buffer, pointCount = AUDIO_WAVEFORM_POINT_COUNT) {
    if (!buffer || !Number.isFinite(buffer.length) || buffer.length <= 0
        || !Number.isFinite(buffer.numberOfChannels) || buffer.numberOfChannels <= 0) return [];
    const points = Math.max(8, Math.round(pointCount));
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
    return Array.from({ length: points }, (_, index) => {
      const from = Math.floor(index * buffer.length / points);
      const to = Math.max(from + 1, Math.floor((index + 1) * buffer.length / points));
      const step = Math.max(1, Math.floor((to - from) / 256));
      let peak = 0;
      for (let frame = from; frame < to; frame += step) {
        channels.forEach((channel) => { peak = Math.max(peak, Math.abs(channel[frame] || 0)); });
      }
      // 小さな音も読めるよう平方根で少し持ち上げる。上限は元波形と同じ1のままにする。
      return Math.min(1, Math.sqrt(peak));
    });
  }

  function audioWaveformPath(points) {
    if (!Array.isArray(points) || !points.length) return "";
    return points.map((amplitude, index) => {
      const x = ((index + 0.5) / points.length) * 1000;
      const halfHeight = Math.max(2, clamp(finite(amplitude, 0) * 42, 0, 42));
      return `M${x.toFixed(1)} ${(50 - halfHeight).toFixed(1)}V${(50 + halfHeight).toFixed(1)}`;
    }).join("");
  }

  function appendAudioWaveform(audioBlock, trackId) {
    if (!trackId || !audioWaveformCache.has(trackId)) return;
    const path = audioWaveformPath(audioWaveformCache.get(trackId));
    if (!path) return;
    const waveform = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    waveform.classList.add("stage-timeline-audio-waveform");
    waveform.setAttribute("viewBox", "0 0 1000 100");
    waveform.setAttribute("preserveAspectRatio", "none");
    waveform.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
    shape.setAttribute("d", path);
    waveform.append(shape);
    audioBlock.append(waveform);
  }

  async function loadAudioWaveform(trackId) {
    if (!trackId || audioWaveformCache.has(trackId) || audioWaveformPending.has(trackId)
        || typeof bridge.getTimelineAudioBlob !== "function") return;
    audioWaveformPending.add(trackId);
    try {
      const blob = await bridge.getTimelineAudioBlob(trackId);
      if (!(blob instanceof Blob) || blob.size <= 0 || blob.size > AUDIO_WAVEFORM_MAX_BYTES) {
        audioWaveformCache.set(trackId, []);
        return;
      }
      // Waveform decoding happens after async storage reads, outside activation.
      // Never create/resume the audible context from this background path.
      const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const context = audioGraph?.context || (OfflineContext ? new OfflineContext(1, 1, 44100) : null);
      if (!context || typeof context.decodeAudioData !== "function") {
        audioWaveformCache.set(trackId, []);
        return;
      }
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      audioWaveformCache.set(trackId, sampleAudioWaveform(decoded));
    } catch (_) {
      // ブラウザの対応形式や端末容量により解析できなくても、通常の音源再生は継続する。
      audioWaveformCache.set(trackId, []);
    } finally {
      audioWaveformPending.delete(trackId);
      renderTimeline();
    }
  }

  // 舞台スケッチ自身の秒ベース時間軸だけをここで編集する。Music Sync から
  // 読んだ拍ベースの区間は、元アプリ側のデータを黙って書き換えないため表示専用にする。
  function timelineContentCanResize() {
    if(rehearsal())return false;
    return Boolean(timeline && timeline.source === "fallback"
      && typeof bridge.setTimelineScenePartDuration === "function");
  }

  function rehearsalPartSeconds(scene, part) {
    const rehearsal = scene && scene.rehearsal || {};
    const raw = part === "transition"
      ? sceneSeconds(rehearsal.transitionToNextSeconds, DEFAULT_SCENE_TRAVEL_SECONDS)
      : sceneSeconds(rehearsal.holdDurationSeconds, DEFAULT_SCENE_HOLD_SECONDS);
    return Math.max(0.1, raw);
  }

  function addTimelineResizeHandle(element, edge, descriptor) {
    if (!descriptor || !descriptor.sceneId) return;
    const handle = document.createElement("span");
    handle.className = `stage-timeline-block-resize-handle is-${edge}`;
    handle.setAttribute("aria-hidden", "true");
    const locked = rippleHitsLockedTime(descriptor.boundarySeconds);
    if (locked) {
      handle.classList.add("is-time-locked");
      handle.setAttribute("aria-disabled", "true");
      handle.title = tx("固定された時刻に影響するため調整できません");
    } else {
      handle.title = edge === "start"
        ? tx("左端をドラッグして前の区間を調整")
        : tx("右端をドラッグしてこの区間を調整");
      handle.addEventListener("pointerdown", (event) => beginBlockResize(event, descriptor));
    }
    handle.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); });
    element.append(handle);
  }

  /* 0秒の転換は点で描くが、点そのものにも左右へ伸ばすための当たり判定を持たせる。
     右へ引くと次のシーン側へ、左へ引くと前のシーンの終わり側へ転換を広げる。 */
  function addPointTransitionResizeHandle(element, descriptor) {
    if (!descriptor || !descriptor.sceneId) return;
    const handle = document.createElement("span");
    handle.className = "stage-timeline-point-transition-resize-handle";
    handle.setAttribute("aria-hidden", "true");
    handle.title = tx("左右へドラッグして0秒の転換を広げる");
    handle.addEventListener("pointerdown", (event) => {
      const bounds = element.getBoundingClientRect();
      beginBlockResize(event, {
        ...descriptor,
        pointAnchor: event.clientX < bounds.left + bounds.width / 2 ? "start" : "end",
      });
    });
    handle.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); });
    element.append(handle);
  }

  function cueTypeLabel(type) {
    if (type === "light") return tx("LXキュー");
    if (type === "music") return tx("音楽キュー");
    return tx("セリフキュー");
  }

  function cuePrefix(type) {
    // LXcue / Mcue / VOXcue の対応表は stage-cue-sheet.js の一か所だけを正本にする。
    return window.SHOSAI_CUE_SHEET.cuePrefix(type, { tx });
  }

  // 本体のシーン一覧と同じ階層番号を使う。番号自体は保存せず、並び替え後も
  // 現在のシーン構造から組み直すため、途中挿入でも連番が自然に更新される。
  function timelineSceneNumberMap(rows) {
    const counters = [];
    const numbers = new Map();
    (rows || []).forEach((scene) => {
      const depth = Math.max(0, Math.floor(finite(scene && scene.depth, 0)));
      counters[depth] = (counters[depth] || 0) + 1;
      counters.length = depth + 1;
      numbers.set(scene.id, counters.join("-"));
    });
    return numbers;
  }

  function sceneFactsById(sceneId) {
    const documentValue = projectDocument();
    const project = documentValue && documentValue.project;
    const rows = project && Array.isArray(project.scenes) ? project.scenes : [];
    const scene = rows.find((row) => row && row.kind === "scene" && row.id === sceneId);
    if (!project || !scene) return null;
    const section = sectionForScene(project, scene.id);
    const choices = formationTimelines(project, section);
    const available = choices.length ? choices : [fallbackTimeline(project, section)];
    const selected = timeline && timeline.sectionId === (section && section.id)
      && timeline.segments.some((segment) => segment.sceneId === scene.id)
      ? timeline : available.find((choice) => choice.segments.some((segment) => segment.sceneId === scene.id));
    const segment = selected && selected.segments.find((item) => item.sceneId === scene.id);
    const numbers = timelineSceneNumberMap(rows);
    if (!selected || !segment) {
      return {
        sceneNumber: numbers.get(scene.id) || "—",
        section: section ? `${numbers.get(section.id) || "—"}  ${section.title || tx("セクション")}` : "—",
        position: "—",
        hold: "—",
        transition: "—",
      };
    }
    const sceneEnd = Number.isFinite(segment.sceneEnd) ? segment.sceneEnd : segment.end;
    const transition = segment.transitionId
      ? selected.transitions.find((item) => item.id === segment.transitionId) : null;
    const position = sectionTimelineUnit(section) === "count"
      ? `${Math.round(Math.max(1, secToCount(selected.track, segment.start)) * 10) / 10} ${tx("カウント")}`
      : (() => { const d = TD.resolve(project); return TD.timecodeText(TD.effectiveTimecode(d, d.byId.get(scene.id)?.start)); })();
    return {
      sceneNumber: numbers.get(scene.id) || "—",
      section: section
        ? `${numbers.get(section.id) || "—"}  ${section.title || tx("セクション")}`
        : selected.sectionTitle || "—",
      position,
      hold: formatTime(Math.max(0, sceneEnd - segment.start), true),
      transition: transition
        ? formatTime(Math.max(0, transition.end - transition.start), true) : formatTime(0, true),
    };
  }

  window.SHOSAI_STAGE_TIMELINE_DETAILS = Object.freeze({ sceneFactsById });

  // tl を渡すと、いま出ていないセクションのタイムラインでも同じ計算をする（セリフキューパネル用）
  function cueSegment(cue, tl = timeline) {
    if (!tl) return null;
    const legacy = !cue.sectionId && cue.sceneId && tl.segments.find((segment) => segment.sceneId === cue.sceneId);
    if (legacy) return legacy;
    return tl.segments.find((segment) => cue.seconds >= segment.start - 1e-6
      && cue.seconds < segment.end - 1e-6 && segment.sceneId)
      || [...tl.segments].reverse().find((segment) => segment.sceneId && cue.seconds >= segment.start - 1e-6)
      || tl.segments.find((segment) => segment.sceneId) || null;
  }

  function timelineCues(project, tl = timeline, domain) {
    if (!tl) return [];
    const segments = new Map(tl.segments.map((segment) => [segment.sceneId, segment]));
    if (tl.source === "show") {
      domain ||= TD.resolve(project);
      return window.STAGE_MUSIC_CUES.activeCues(project).filter(c => ["timeline","light-unplaced","light-disabled"].includes(c.kind) && CUE_TYPES.includes(c.cueType)).map(cue => {
        if (cue.positionUnspecified) return segments.has(cue.sceneId) ? {...cue,seconds:null} : null;
        const position = TD.cuePosition(domain, cue); return position ? { ...cue, seconds: position.seconds } : null;
      }).filter(Boolean).sort((a,b) => a.seconds - b.seconds);
    }
    return window.STAGE_MUSIC_CUES.activeCues(project)
      .filter((cue) => cue && ["timeline","light-unplaced","light-disabled"].includes(cue.kind) && CUE_TYPES.includes(cue.cueType))
      .map((cue) => {
        if (cue.positionUnspecified) return segments.has(cue.sceneId) ? {...cue,seconds:null} : null;
        if (cue.sectionId) {
          if (cue.sectionId !== tl.sectionId || cue.timelineId && cue.timelineId !== tl.songId) return null;
          return { ...cue, seconds: clamp(finite(cue.atSeconds, 0), 0, tl.duration) };
        }
        // 直前の試作で保存したシーン相対キューも、そのシーンがこのセクション内なら表示する。
        const segment = segments.get(cue.sceneId);
        if (!segment) return null;
        const seconds = segment.start + Math.max(0, finite(cue.offsetSeconds, 0));
        return seconds > tl.duration
          ? { ...cue, seconds: tl.duration, originalSeconds: seconds, sectionEnd: true }
          : { ...cue, seconds };
      })
      .filter(Boolean)
      .sort((a, b) => a.seconds - b.seconds);
  }

  /* U-07（2026-09-24 本人指示）: 音が鳴らない音楽キューは「Mキュー 1-1-1（無音）」と出す。
   * 意図して無音にした場合も、付け忘れの場合も同じ表示（どちらかは本人が見て判断する）。
   * 鳴らない＝このセクションのタイムラインに音源が無い（端末に取り込んだ音源の一覧に無い）、
   * または音源の長さが分かっていて、キューの時刻がその長さ以降（曲が終わったあと）。 */
  function musicCueIsSilent(project, tl, seconds, cue) {
    if (project.musicCueAudio) return !window.STAGE_MUSIC_CUES.binding(project, cue?.id)?.trackId;
    if (tl?.managed) return !TD.mediaAt(tl.mediaClips || [], seconds);
    const trackId = tl && tl.trackId;
    const track = trackId ? (Array.isArray(project.audioTracks) ? project.audioTracks : []).find((item) => item && item.id === trackId) : null;
    if (!track) return true;
    const length = Number(track.durationSeconds);
    return Number.isFinite(length) && length > 0 && Number.isFinite(seconds) && seconds >= length - 1e-3;
  }

  /* v2-3: 画面に出す名前。結び付いたLXキューがあれば Q番号（＋名前・略語）、無ければ従来の表示名。 */
  const cueShownName = (cue) => (cue && cue.shownName ? cue.shownName : (cue ? cue.displayName : ""));
  function timelineCuePresentations(project, tl = timeline) {
    if (document.body.dataset.stageWorkspaceMode === "light-design") {
      const draft = window.GAMMA_WORKSPACE?.lightCuePlacementChoices?.();
      if (draft) project = {...project, lightingDesign:draft};
    }
    const sceneNumbers = timelineSceneNumberMap(project.scenes);
    const cueDomain = TD.resolve(project);
    const ordinals = new Map();
    return timelineCues(project, tl, cueDomain).map((cue) => {
      const segment = cueSegment(cue, tl);
      const sceneId = segment && segment.sceneId || "show";
      const sceneNumber = sceneNumbers.get(sceneId) || "1";
      const ordinalKey = `${cue.cueType}:${sceneId}`;
      const ordinal = (ordinals.get(ordinalKey) || 0) + 1;
      ordinals.set(ordinalKey, ordinal);
      /* v2-3: ライトキューは結び付いたLXキューの Q番号で見せる（無ければ従来の LXキュー n-m） */
      const lx = cue.cueType === "light" && window.SHOSAI_CUE_SHEET && typeof window.SHOSAI_CUE_SHEET.lightCueLink === "function"
        ? window.SHOSAI_CUE_SHEET.lightCueLink(project, { ...cue, sceneId }, ordinal) : null;
      return {
        ...cue,
        sceneId,
        sceneNumber,
        rangeText: TD.cueRangeText(cueDomain, cue, sceneNumbers, tx),
        lx,
        sceneTitle: segment && segment.title || tx("シーン"),
        /* 修正バッチ 2026-10-07 #8: ライトキューの呼び名は Qシート・進行表と同じ関数（既定は通し番号・設定で 1.2.2） */
        displayName: cue.cueType === "light" ? window.SHOSAI_CUE_SHEET.lightCueName(project, sceneNumber, ordinal, lx)
          : `${window.SHOSAI_CUE_SHEET.formatCueDisplayName(cue.cueType, sceneNumber, ordinal, { tx })}${
          cue.cueType === "music" && musicCueIsSilent(project, tl, cue.seconds, cue) ? tx("（無音）") : ""}`,
        shownName: lx && lx.label ? `${window.SHOSAI_CUE_SHEET.lightCueName(project, sceneNumber, ordinal, lx, { tx })}${lx.name ? `「${lx.name}」` : ""}${lx.notation ? ` ${lx.notation}` : ""}` : "",
        silent: cue.cueType === "music" && musicCueIsSilent(project, tl, cue.seconds, cue),
      };
    });
  }

  /* ライトキューは単なる印ではなく、その位置から対応するシーンの照明を呼び出す。
   * 保存形式は増やさず、キューが置かれているシーンを既存の区間計算から導く。 */
  let timelineLightEvents = [];
  function publishTimelineLightSchedule(project) {
    if(rehearsal())return;
    if(!timeline || typeof bridge.setTimelineLightSchedule!=="function")return;
    timelineLightEvents=bridge.setTimelineLightSchedule({
      segments:timeline.segments.map(s=>({...s,blackout:!!project.scenes.find(row=>row.id===s.sceneId)?.blackout})),
      transitions:timeline.transitions,
      cues:timelineCuePresentations(project).filter(c=>c.cueType==='light' && !c.positionUnspecified && !c.sectionEnd && c.lx?.enabled!==false).map(c=>({id:c.id,sceneId:c.sceneId,seconds:c.seconds,cueType:c.cueType}))
    })||[];
    appliedLightCueIdentity=null;
  }
  function timelineIsPlaying() {
    return Boolean(managedPlayback || silentPlayback) || Boolean(!timeline?.managed && els.audio && audioMatchesTimeline() && !els.audio.paused && !els.audio.ended);
  }
  function syncTimelineLightCue(seconds, {force=false}={}) {
    if(rehearsal())return false;
    if(typeof bridge.applyTimelineLightClock!=="function")return false;
    const schedule=window.STAGE_LIGHT_SCHEDULE;
    if(!schedule)return false;
    const playing=timelineIsPlaying();
    // Same section-relative effect clock as stage-timeline-position-change.
    const effectSeconds=timeline.source === "show" ? seconds-(timeDomain.sections.get(timeDomain.byId.get(segmentAt(seconds)?.sceneId)?.sectionId)?.start||0) : seconds;
    const index=schedule.eventAt(timelineLightEvents,seconds);
    const identity=`${timeline?.sectionId}:${index}:${playing}:${playing?'':seconds}`;
    if(!force&&appliedLightCueIdentity===identity){bridge.refreshTimelineLightClock?.({seconds,playing,effectSeconds,playbackRate:reviewRate.get()});return false;}
    appliedLightCueIdentity=identity;
    return bridge.applyTimelineLightClock({seconds,playing,playbackRate:reviewRate.get()},effectSeconds);
  }

  function closeTimelineLockMenu() {
    if (timelineLockMenuOutsideHandler) {
      document.removeEventListener("pointerdown", timelineLockMenuOutsideHandler, true);
      timelineLockMenuOutsideHandler = null;
    }
    if (timelineLockMenu) timelineLockMenu.remove();
    timelineLockMenu = null;
  }

  function openTimelineLockMenu(event, identity, currentEdge) {
    if (typeof bridge.setTimelineLock !== "function") return;
    event.preventDefault();
    event.stopPropagation();
    closeTimelineLockMenu();
    const menu = document.createElement("div");
    const isCue = identity.target === "cue";
    menu.className = "stage-timeline-lock-menu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", tx(isCue ? "キューポイントの固定" : "時刻の固定"));
    const options = isCue
      ? [{ edge: null, locked: false, label: tx("固定しない") },
        { edge: "point", locked: true, label: tx("キューポイントを固定") }]
      : [{ edge: null, locked: false, label: tx("固定しない") },
        { edge: "start", locked: true, label: tx("開始時刻を固定") },
        { edge: "end", locked: true, label: tx("終了時刻を固定") }];
    options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "stage-timeline-lock-menu-option";
      button.setAttribute("role", "menuitemradio");
      button.setAttribute("aria-checked", String(isCue ? option.locked === Boolean(currentEdge) : option.edge === currentEdge));
      button.textContent = option.label;
      button.addEventListener("click", () => {
        const accepted = bridge.setTimelineLock(identity, { edge: option.edge, locked: option.locked });
        if (accepted) closeTimelineLockMenu();
      });
      menu.append(button);
    });
    document.body.append(menu);
    const left = clamp(event.clientX, 4, Math.max(4, window.innerWidth - menu.offsetWidth - 4));
    const top = clamp(event.clientY, 4, Math.max(4, window.innerHeight - menu.offsetHeight - 4));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    timelineLockMenu = menu;
    timelineLockMenuOutsideHandler = (outsideEvent) => {
      if (!menu.contains(outsideEvent.target)) closeTimelineLockMenu();
    };
    document.addEventListener("pointerdown", timelineLockMenuOutsideHandler, true);
    menu.querySelector("button")?.focus({ preventScroll: true });
  }

  function lockIndicator(edge, cue = false) {
    const wrap = document.createElement("span");
    wrap.className = `stage-timeline-lock-indicator${cue ? " is-cue" : ` is-${edge}`}`;
    wrap.setAttribute("aria-hidden", "true");
    wrap.title = tx(cue ? "キューポイントを固定" : edge === "start" ? "開始時刻を固定" : "終了時刻を固定");
    wrap.innerHTML = '<svg viewBox="0 0 16 16" focusable="false"><path d="M5 7V4.8a3 3 0 0 1 6 0V7"></path><rect x="3.5" y="7" width="9" height="7.2" rx="1.2"></rect><circle cx="8" cy="10.4" r=".65"></circle></svg>';
    return wrap;
  }

  function refreshLockedTimelinePositions(project) {
    const positions = [];
    (timeline && timeline.segments || []).forEach((segment) => {
      if (segment.timelineLockEdge === "start") positions.push(segment.start);
      if (segment.timelineLockEdge === "end") {
        positions.push(Number.isFinite(segment.sceneEnd) ? segment.sceneEnd : segment.end);
      }
    });
    (timeline && timeline.transitions || []).forEach((transition) => {
      if (transition.timelineLockEdge === "start") positions.push(transition.start);
      if (transition.timelineLockEdge === "end") positions.push(transition.end);
    });
    const audioTrack = timeline && timeline.trackId
      && (project.audioTracks || []).find((track) => track.id === timeline.trackId);
    if (audioTrack && audioTrack.timelineLockEdge === "end") positions.push(timeline.duration);
    timelineCues(project).forEach((cue) => { if (cue.locked) positions.push(cue.seconds); });
    lockedTimelinePositions = positions.filter(Number.isFinite).sort((a, b) => a - b);
  }

  function rippleHitsLockedTime(boundarySeconds) {
    const boundary = finite(boundarySeconds, 0);
    return lockedTimelinePositions.some((seconds) => seconds >= boundary - 1e-6);
  }

  function cueIsSelected(id) {
    return id === selectedCueId || selectedCueIds.has(id);
  }

  function syncCueSelection() {
    Object.values(els.cueLanes).forEach((lane) => {
      [...lane.querySelectorAll(".stage-timeline-cue")].forEach((button) => {
        button.setAttribute("aria-pressed", String(cueIsSelected(button.dataset.cueId)));
      });
    });
  }

  function clearCueMultiSelection() {
    if (!selectedCueIds.size) return;
    selectedCueIds = new Set();
    syncCueSelection();
  }

  function selectedCueButtons() {
    return [...selectedCueIds].map((id) => els.surface.querySelector(`.stage-timeline-cue[data-cue-id="${id}"]`))
      .filter(Boolean);
  }

  function cancelPendingSceneOpen() {
    if (!pendingSceneOpenTimer) return;
    window.clearTimeout(pendingSceneOpenTimer);
    pendingSceneOpenTimer = 0;
  }

  const blockLightNavigation = (sceneId,cueId) => window.GAMMA_WORKSPACE?.blockLightNavigation(sceneId,cueId);
  function openTimelineScene(segment) {
    if (!segment?.sceneId || blockLightNavigation(segment.sceneId)) return;
    if (timeline?.managed) { seekToSeconds(segment.start); renderTimeline(); bridge.focusTimelineScene?.(segment.sceneId); return; }
    // Capture before opening the scene: replacing its source pauses the old audio.
    const play = Boolean(els.audio && !els.audio.paused);
    openTimelineSceneById(segment.sceneId);
    seekSeconds = segment.start;
    syncTimelineAudioAt(seekSeconds, { play });
    updatePlayhead();
    renderTimeline();
    bridge.focusTimelineScene?.(segment.sceneId);
  }

  function openTimelineSceneFromList(event) {
    if (!timeline || panel.hidden || rehearsal() || document.body.classList.contains("stage-session-guest")) return;
    const segment = timeline.segments.find(item => item.sceneId === event.detail?.sceneId);
    if (!segment) return; // No matching timeline entry: keep the existing list path.
    event.preventDefault();
    cancelPendingSceneOpen();
    openTimelineScene(segment);
  }
  window.addEventListener("stage-timeline-scene-open-request", openTimelineSceneFromList);

  async function openTimelineTransition(transition, source, target, expand = false) {
    if (!source?.sceneId || !target?.sceneId || blockLightNavigation(target.sceneId)) return;
    if (expand) {
      await window.GAMMA_WORKSPACE?.select("normal");
      if (window.GAMMA_WORKSPACE?.mode() !== "normal") return;
    }
    seekToSeconds(transition.start);
    bridge.focusTimelineScene?.(source.sceneId, {transitionToSceneId:target.sceneId, expand});
  }

  function bindTimelineTransitionBlock(block, open) {
    block.setAttribute("role", "button"); block.tabIndex = 0;
    block.addEventListener("pointerdown", event => event.stopPropagation());
    const resizing = event => event.target.closest(".stage-timeline-block-resize-handle, .stage-timeline-point-transition-resize-handle");
    block.addEventListener("click", event => {
      if (resizing(event) || event.detail > 1) return;
      event.stopPropagation(); cancelPendingSceneOpen();
      pendingSceneOpenTimer = window.setTimeout(() => {pendingSceneOpenTimer = 0; open(false);}, 220);
    });
    block.addEventListener("dblclick", event => {
      if (resizing(event)) return;
      event.preventDefault(); event.stopPropagation(); cancelPendingSceneOpen(); open(true);
    });
    block.addEventListener("keydown", event => {
      if (resizing(event)) return;
      if (event.key === "Enter" || event.key === " ") {event.preventDefault(); cancelPendingSceneOpen(); open(event.key === "Enter");}
    });
  }

  async function openTimelineBoundary(boundary, expand) {
    if (expand) {
      await window.GAMMA_WORKSPACE?.select("normal");
      if (window.GAMMA_WORKSPACE?.mode() !== "normal") return;
    }
    const project = projectDocument().project;
    const scenes = project.scenes.filter(row => row.kind === "scene");
    const index = scenes.findIndex(row => row.id === boundary.scene.id);
    const target = scenes[index + 1];
    const domain = TD.resolve(project), source = domain.byId.get(boundary.scene.id);
    if (!source || !target) return;
    const showStart = source.end - boundary.seconds;
    if (!timeline.segments.some(segment => segment.sceneId === source.id)) openTimelineSceneById(source.id, {skipTransition:true});
    seekToSeconds(showStart - (timeline.timeOffset || 0));
    bridge.focusTimelineScene?.(source.id, {transitionToSceneId:target.id, expand});
  }

  function openLightCueDesign(cue) {
    const cueId = cue?.lx?.id || cue?.lxId;
    if (!cue?.sceneId || !cueId) return;
    closeCueDetails({focus:false}); hideCuePeek();
    void window.GAMMA_WORKSPACE?.openLightCue(cue.sceneId, cueId);
  }

  function scheduleTimelineSceneOpen(segment) {
    cancelPendingSceneOpen();
    pendingSceneOpenTimer = window.setTimeout(() => {
      pendingSceneOpenTimer = 0;
      openTimelineScene(segment);
    }, 220);
  }

  function closeCueDetails({ focus = true } = {}) {
    if (!els.cueDetailModal || els.cueDetailModal.hidden) return;
    els.cueDetailModal.hidden = true;
    els.cueDetailBackdrop.hidden = true;
    const target = cueDetailReturnFocus;
    cueDetailId = null;
    cueDetailReturnFocus = null;
    if (focus && target && target.isConnected) target.focus({ preventScroll: true });
  }

  function openCueDetails(cue, returnFocus, focusTarget = null) {
    if (!cue || !els.cueDetailModal) return;
    els.cueDetailModal.querySelector("[data-cue-move-confirmation]")?.remove();
    cueDetailId = cue.id;
    cueDetailReturnFocus = returnFocus || null;
    els.cueDetailTitle.textContent = cueShownName(cue);
    els.cueDetailDelete.textContent=cue.cueType==="light" ? tx("配置を外す") : tx("削除する");
    els.cueDetailDelete.disabled=Boolean(cue.locked || cue.cueType==="light" && cue.positionUnspecified);
    els.cueDetailScene.textContent = `${cue.sceneNumber}  ${cue.sceneTitle}`;
    els.cueDetailPosition.textContent = cue.positionUnspecified ? tx("時刻未指定") : labelPosition(cue.originalSeconds ?? cue.seconds);
    let input = document.getElementById("stage-timecode-cue-position");
    if (!input) { input = document.createElement("input"); input.id = "stage-timecode-cue-position"; input.type = "text"; input.className = "stage-text-input"; input.setAttribute("aria-label", tx("キューのタイムコード")); input.addEventListener("input", () => input.setCustomValidity("")); els.cueDetailPosition.after(input); }
    input.hidden = !tcEditable() && !cue.positionUnspecified;
    input.disabled = !!cue.locked; input.value = cue.positionUnspecified ? "" : timeLabel(cue.seconds);
    input.placeholder = cue.positionUnspecified ? tx("時刻未指定") : "";
    els.cueDetailPosition.hidden = !input.hidden;
    let range = document.getElementById("stage-timeline-cue-detail-range");
    let pack = document.getElementById("stage-timeline-cue-detail-pack");
    if (!range) {
      range = document.createElement("p");
      range.id = "stage-timeline-cue-detail-range";
      pack = document.createElement("button");
      pack.id = "stage-timeline-cue-detail-pack";
      pack.type = "button";
      pack.className = "btn-quiet";
      input.after(range, pack);
    }
    range.textContent = cue.rangeText || "";
    range.hidden = !cue.rangeText;
    const review = !rehearsal() && bridge.cueTimingDetail?.(cue.sceneId, cue.id);
    pack.hidden = !review;
    pack.disabled = !review || review.locked || review.packed === null;
    pack.textContent = review?.label || "";
    pack.title = review?.locked ? tx("鍵") : "";
    pack.onclick = () => {
      if (review && bridge.packCueTimingDetail?.(review)) closeCueDetails();
    };
    els.cueDetailNote.value = String(cue.memo || "");
    cueDetailOriginalMemo = els.cueDetailNote.value;
    renderCueDetailVox(cue);
    renderMusicCueDetail(cue);
    let designButton = document.getElementById("stage-cue-open-light-design");
    if (!designButton) {
      designButton = document.createElement("button"); designButton.type = "button";
      designButton.id = "stage-cue-open-light-design"; designButton.className = "stage-minor-action";
      els.cueDetailNote.closest("label").after(designButton);
    }
    designButton.textContent = tx("照明デザインで開く");
    designButton.hidden = cue.cueType !== "light" || document.body.dataset.gammaWorkspace === "light-design";
    designButton.disabled = !(cue.lx?.id || cue.lxId);
    designButton.onclick = () => openLightCueDesign(cue);
    els.cueDetailBackdrop.hidden = false;
    els.cueDetailModal.hidden = false;
    if (focusTarget && focusTarget.isConnected && !focusTarget.disabled) focusTarget.focus({ preventScroll: true });
    else els.cueDetailNote.focus({ preventScroll: true });
  }

  function renderMusicCueDetail(cue) {
    let box = document.getElementById("stage-music-cue-audio");
    if (!box) {
      box = document.createElement("section"); box.id = "stage-music-cue-audio";
      els.cueDetailNote.closest("label").before(box);
    }
    box.hidden = cue.cueType !== "music";
    if (box.hidden) return;
    const project = projectDocument().project;
    const audio = window.STAGE_MUSIC_CUES.binding(project, cue.id);
    box.replaceChildren();
    const label = document.createElement("label"); label.textContent = tx("音源");
    const select = document.createElement("select"); select.id = "stage-music-cue-track"; select.className = "stage-text-input";
    select.setAttribute("aria-label", tx("音源"));
    select.add(new Option(tx("音源なし（指示キュー）"), ""));
    for (const track of project.audioTracks || []) select.add(new Option(track.title, track.id));
    if (audio?.trackId && !project.audioTracks.some(t => t.id === audio.trackId)) select.add(new Option(`${tx("未接続")} · ${audio.trackId}`,audio.trackId));
    select.value = audio?.trackId || ""; label.append(select); box.append(label);
    const controls = document.createElement("div"); controls.className = "stage-music-cue-actions";
    const button = (text, id, run) => {const b=document.createElement("button");b.type="button";b.className="stage-minor-action";b.id=id;b.textContent=tx(text);b.onclick=run;controls.append(b);return b;};
    const file=document.createElement("input");file.type="file";file.accept="audio/*,.mp3,.m4a,.aac,.wav";file.hidden=true;file.id="stage-music-cue-file";
    button("音源をアップロード", "stage-music-cue-upload", () => file.click());
    const relink=button("元ファイルを選び直す", "stage-music-cue-relink", () => bridge.openTimelineAudioRelinkPicker(select.value));
    relink.hidden=!audio?.trackId;
    const status=document.createElement("p");status.id="stage-music-cue-status";status.setAttribute("role","status");status.hidden=true;
    const refreshAvailability=async()=>{const id=select.value;if(!id){status.hidden=true;relink.hidden=true;return;}
      const available=await bridge.hasTimelineAudioFile(id);if(select.value!==id || cueDetailId!==cue.id)return;
      status.textContent=tx("この端末に音源がありません。元ファイルを選び直してください。");status.hidden=available;relink.hidden=available || !project.audioTracks.some(t=>t.id===id);};
    const numeric=(text,id,value,min,max,step)=>{const l=document.createElement("label");l.textContent=tx(text);const input=document.createElement("input");
      input.id=id;input.type="number";input.className="stage-text-input";input.min=min;input.max=max;input.step=step;input.value=value;input.setAttribute("aria-label",tx(text));l.append(input);box.append(l);return input;};
    const gain=numeric("音量補正（dB）","stage-music-cue-gain",audio?.gainDb ?? 0,-24,12,.5);
    const mediaIn=numeric("音源の開始位置（秒）","stage-music-cue-in",audio?.mediaInSeconds ?? 0,0,86400,.1);
    select.onchange=()=>{gain.value=project.audioTracks.find(t=>t.id===select.value)?.gainDb ?? 0;mediaIn.value=0;refreshAvailability();};
    file.onchange=async()=>{const selected=file.files[0];if(!selected)return;controls.inert=true;
      const saved=await bridge.importMusicCueAudio(cue.id,selected);controls.inert=false;
      if(cueDetailId!==cue.id)return;
      if(saved){renderTimeline();renderMusicCueDetail(cue);}else{status.hidden=false;status.textContent=tx("音源を保存できませんでした。原本は保持しています。");}};
    box.append(controls,file,status);void refreshAvailability();
    if(audio?.legacySource?.startsWith("scene:")){const note=document.createElement("p");note.textContent=tx("旧ショーの曲は、シーンに割り当てた曲をセクション先頭から再生します。");box.append(note);}
    const migrated=project.musicCueAudio?.migrations?.find(m=>m.cueId===cue.id && m.candidates.length>1);
    if(migrated){const note=document.createElement("p");note.textContent=tx("既存のMキュー候補が複数あるため、音源専用のMキューとして保持しています。");box.append(note);}
  }
  /* セリフキューの詳細（2026-09-24 本人指示）: 台本から引いたセリフと、前後のセリフキューへの移動。
   * 並びは セリフキューパネルと同じ「ショー全体・セクション順」。文字の当て方もパネルと同じ関数を使う。 */
  function voxDetailEntries() {
    const panelApi = window.SHOSAI_VOX_PANEL;
    if (!panelApi || !lastVoxSnapshot) return [];
    return panelApi.flattenSections(lastVoxSnapshot.sections, lastVoxSnapshot.sceneNotes, lastVoxSnapshot.scriptByCue);
  }

  function voxStepLabel(button, entry) {
    const name = button.querySelector(".stage-cue-step-name");
    const line = button.querySelector(".stage-cue-step-line");
    button.disabled = !entry;
    button.dataset.cueId = entry ? entry.id : "";
    name.textContent = entry ? cueShownName(entry) : tx("ありません");
    line.textContent = entry
      ? `${entry.speaker ? `${entry.speaker}「` : "「"}${entry.line || tx("（文字なし）")}」` : "";
    button.title = entry ? `${cueShownName(entry)}（${entry.sectionTitle} / ${entry.sceneTitle}）` : "";
  }

  function renderCueDetailVox(cue) {
    if (!els.cueDetailLine || !els.cueDetailStep) return;
    const isVox = cue && cue.cueType === "dialogue";
    const entries = isVox ? voxDetailEntries() : [];
    const at = entries.findIndex((entry) => entry.id === cue.id);
    const entry = at >= 0 ? entries[at] : null;
    els.cueDetailLine.hidden = !entry;
    els.cueDetailStep.hidden = !entry;
    if (!entry) return;
    // 話者の印とト書きの扱いは セリフキューパネルと同じ（2026-09-24）
    els.cueDetailLineSpeaker.textContent = "";
    const chipColor = entry.color || (entry.speaker && lastVoxSnapshot && lastVoxSnapshot.castColors
      ? lastVoxSnapshot.castColors[entry.speaker] : null);
    if (chipColor) {
      const chip = document.createElement("span");
      chip.className = "stage-vox-chip";
      chip.style.background = chipColor;
      chip.setAttribute("aria-hidden", "true");
      els.cueDetailLineSpeaker.append(chip);
    }
    els.cueDetailLineSpeaker.append(document.createTextNode(entry.speaker || ""));
    els.cueDetailLineSpeaker.hidden = !entry.speaker;
    els.cueDetailLineText.textContent = "";
    if (!entry.line) {
      els.cueDetailLineText.textContent = tx("台本の行が見つかりません。キューのメモも空です。");
    } else {
      window.SHOSAI_VOX_PANEL.splitDirections(entry.line).forEach((part) => {
        if (!part.direction) { els.cueDetailLineText.append(document.createTextNode(part.text)); return; }
        const span = document.createElement("span");
        span.className = "stage-vox-direction";
        span.textContent = part.text;
        els.cueDetailLineText.append(span);
      });
    }
    els.cueDetailLineText.classList.toggle("is-missing", !entry.line);
    els.cueDetailLineSource.textContent = entry.source === "data" ? tx("台本（セリフ編集）から")
      : entry.source === "script" ? tx("シーンメモの台本から")
      : entry.source === "memo" ? tx("キューのメモから") : "";
    voxStepLabel(els.cueDetailPrev, entries[at - 1] || null);
    voxStepLabel(els.cueDetailNext, entries[at + 1] || null);
  }

  function openCueDetailsById(cueId, focusTarget) {
    if (!lastVoxProject || !timeline) return false;
    const cue = timelineCuePresentations(lastVoxProject).find((item) => item.id === cueId);
    if (!cue) return false;
    const button = els.surface.querySelector(`.stage-timeline-cue[data-cue-id="${CSS.escape(cue.id)}"]`);
    openCueDetails(cue, button || cueDetailReturnFocus, focusTarget);
    return true;
  }

  /* 前後のセリフキューへ移る。窓は開いたまま中身を差し替え、タイムラインもそのキューへ頭出しする
   * （別のセクションならパネルと同じ経路でセクションを切り替える）。
   * ★メモを書きかけていたら、失わないように保存してから移る。 */
  function stepCueDetails(direction, focusTarget) {
    if (!cueDetailId) return false;
    const entries = voxDetailEntries();
    const at = entries.findIndex((entry) => entry.id === cueDetailId);
    const target = at >= 0 ? entries[at + direction] : null;
    if (!target) return false;
    if (els.cueDetailNote.value !== cueDetailOriginalMemo && typeof bridge.updateTimelineCue === "function") {
      bridge.updateTimelineCue(cueDetailId, { memo: els.cueDetailNote.value });
      renderTimeline();
    }
    pendingVoxDetail = { cueId: target.id, focusTarget, until: Date.now() + 3000 };
    window.dispatchEvent(new CustomEvent("stage-vox-panel-seek", {
      cancelable: true,
      detail: { sectionId: target.sectionId, sceneId: target.sceneId, cueId: target.id, seconds: target.seconds },
    }));
    openPendingVoxDetail();
    return true;
  }

  function openPendingVoxDetail() {
    if (!pendingVoxDetail) return;
    if (Date.now() > pendingVoxDetail.until) { pendingVoxDetail = null; return; }
    const { cueId, focusTarget } = pendingVoxDetail;
    if (openCueDetailsById(cueId, focusTarget)) pendingVoxDetail = null;
  }

  function formatGainDb(value) {
    const gainDb = normalizedAudioGainDb(value);
    return `${gainDb > 0 ? "+" : ""}${gainDb} dB`;
  }

  function setAudioGainEditorValue(value) {
    const gainDb = normalizedAudioGainDb(value);
    audioDetailPreviewGainDb = gainDb;
    els.audioGainRange.value = String(gainDb);
    els.audioGainNumber.value = String(gainDb);
    els.audioGainValue.textContent = formatGainDb(gainDb);
    applyAudioLevels(gainDb);
  }

  function closeAudioDetails({ focus = true } = {}) {
    if (!els.audioDetailModal || els.audioDetailModal.hidden) return;
    els.audioDetailModal.hidden = true;
    els.audioDetailBackdrop.hidden = true;
    const target = audioDetailReturnFocus;
    audioDetailTrackId = null;
    audioDetailReturnFocus = null;
    audioDetailPreviewGainDb = null;
    applyAudioLevels();
    if (focus && target && target.isConnected) target.focus({ preventScroll: true });
  }

  function openAudioDetails(trackId, returnFocus) {
    if (!trackId || !els.audioDetailModal) return;
    const documentValue = projectDocument();
    const track = documentValue && documentValue.project
      && (documentValue.project.audioTracks || []).find((item) => item.id === trackId);
    if (!track) return;
    audioDetailTrackId = track.id;
    audioDetailReturnFocus = returnFocus || null;
    els.audioDetailTitle.textContent = tx("音源情報");
    els.audioDetailName.textContent = track.title || tx("音源");
    els.audioDetailDuration.textContent = Number.isFinite(Number(track.durationSeconds))
      ? formatTime(track.durationSeconds, true) : "—";
    els.audioDetailBackdrop.hidden = false;
    els.audioDetailModal.hidden = false;
    setAudioGainEditorValue(track.gainDb);
    els.audioSceneList.replaceChildren();
    (bridge.getTimelineAudioAssignments(track.id) || []).forEach((scene) => {
      const label = document.createElement("label"); label.className = "stage-timeline-audio-scene-choice";
      const box = document.createElement("input"); box.type = "checkbox"; box.dataset.sceneId = scene.sceneId;
      box.checked = scene.assignedTrackId === track.id;
      const copy = document.createElement("span"); copy.textContent = `${scene.number}. ${scene.title}`;
      if (scene.assignedTrackId && scene.assignedTrackId !== track.id) {
        const label = `・現在は「${scene.assignedTitle}」`;
        copy.append(document.createTextNode(window.SHOSAI_STAGE_I18N_MODEL?.say(root.lang || "ja", label, ` · currently ${scene.assignedTitle}`) || label));
      }
      label.append(box, copy); els.audioSceneList.append(label);
    });
    els.audioDetailMissing.hidden = true;
    bridge.hasTimelineAudioFile(track.id).then((available) => {
      if (audioDetailTrackId !== track.id || els.audioDetailModal.hidden) return;
      els.audioDetailMissing.hidden = available;
      // Reading a detail is not an audio activation gesture.
    });
    els.audioGainRange.focus({ preventScroll: true });
  }

  function saveAudioDetails() {
    if (!audioDetailTrackId || typeof bridge.saveTimelineAudioDetail !== "function") return false;
    const trackId = audioDetailTrackId;
    const gainDb = normalizedAudioGainDb(els.audioGainNumber.value);
    const sceneIds = Array.from(els.audioSceneList.querySelectorAll("input:checked"), (box) => box.dataset.sceneId);
    if (!bridge.saveTimelineAudioDetail(trackId, { gainDb, sceneIds })) return false;
    closeAudioDetails({ focus: false });
    renderTimeline();
    const audioBlock = els.audioLane.querySelector(".stage-timeline-audio-block");
    if (audioBlock) audioBlock.focus({ preventScroll: true });
    return true;
  }

  function timelineAudioTargetSceneId() {
    const documentValue = projectDocument();
    const project = documentValue && documentValue.project;
    if (!project) return null;
    const active = (project.scenes || []).find((scene) => scene && scene.kind === "scene"
      && scene.id === project.activeSceneId);
    if (active && (!timeline || timeline.segments.some((segment) => segment.sceneId === active.id))) return active.id;
    const segment = timeline && segmentAt(seekSeconds);
    return segment && segment.sceneId || null;
  }

  let audioStatusValue = null, audioStatusTimer = 0;
  function renderAudioStatus() {
    const inModal = !els.audioSourceModal.hidden;
    for (const el of [els.audioStatus, els.audioSourceStatus]) {
      const active = audioStatusValue && (el === els.audioSourceStatus) === inModal;
      el.hidden = !active;
      if (active) { el.textContent = audioStatusValue.text; el.dataset.level = audioStatusValue.level; }
    }
  }
  function clearAudioStatus() { clearTimeout(audioStatusTimer); audioStatusValue = null; renderAudioStatus(); }
  window.addEventListener("stage-audio-status", (event) => {
    if (event.detail?.level === "info" && ["done", "error"].includes(audioStatusValue?.level)) return;
    audioStatusValue = event.detail; clearTimeout(audioStatusTimer); renderAudioStatus();
    if (audioStatusValue.level === "done") audioStatusTimer = setTimeout(clearAudioStatus, 6000);
  });

  function closeAudioSourceChooser({ focus = true } = {}) {
    if (!els.audioSourceModal || els.audioSourceModal.hidden) return;
    els.audioSourceModal.hidden = true;
    if (audioStatusValue?.level === "error") clearAudioStatus(); else renderAudioStatus();
    els.audioSourceBackdrop.hidden = true;
    els.audioSourceActions.hidden = false;
    els.audioSourceLibraryPanel.hidden = true;
    const target = audioSourceReturnFocus;
    audioSourceSceneId = null;
    audioSourceReturnFocus = null;
    if (focus && target && target.isConnected) target.focus({ preventScroll: true });
  }

  function showAudioSourceLibrary() {
    const documentValue = projectDocument();
    const tracks = documentValue && documentValue.project && Array.isArray(documentValue.project.audioTracks)
      ? documentValue.project.audioTracks : [];
    clearLane(els.audioSourceLibraryList);
    if (!tracks.length) {
      const empty = document.createElement("p");
      empty.className = "stage-timeline-audio-source-empty";
      empty.textContent = tx("登録済みの音源はありません。新しく読み込んでください。");
      els.audioSourceLibraryList.append(empty);
    } else {
      tracks.forEach((track) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "stage-timeline-audio-source-track";
        const title = document.createElement("strong");
        title.textContent = track.title || tx("名称未設定の音源");
        const detail = document.createElement("span");
        detail.textContent = Number.isFinite(Number(track.durationSeconds))
          ? formatTime(track.durationSeconds, true) : "—";
        button.append(title, detail);
        button.addEventListener("click", () => {
          if (!audioSourceSceneId || typeof bridge.setTimelineSceneAudioTrack !== "function") return;
          if (!bridge.setTimelineSceneAudioTrack(audioSourceSceneId, track.id)) return;
          closeAudioSourceChooser({ focus: false });
          renderTimeline();
        });
        const row = document.createElement("div"); row.className = "stage-timeline-audio-source-library-row";
        const remove = document.createElement("button"); remove.type = "button"; remove.className = "stage-timeline-audio-source-remove";
        const model = window.SHOSAI_STAGE_I18N_MODEL;
        const label = `「${track.title}」をショーから外す`;
        remove.setAttribute("aria-label", model?.say ? model.say(root.lang || "ja", label) : label);
        remove.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
        remove.addEventListener("click", async () => { await bridge.removeTimelineAudioTrack(track.id); showAudioSourceLibrary(); renderTimeline(); });
        row.append(button, remove); els.audioSourceLibraryList.append(row);
      });
    }
    els.audioSourceActions.hidden = true;
    els.audioSourceLibraryPanel.hidden = false;
    els.audioSourceLibraryBack.focus({ preventScroll: true });
  }

  function openAudioSourceChooser({ sceneId = null, mode: nextMode = "add", returnFocus = null } = {}) {
    const targetSceneId = sceneId || timelineAudioTargetSceneId();
    if (!targetSceneId || !els.audioSourceModal) return false;
    // ファイル入力を押すイベントでは何も実行しない。Chrome が OS の選択画面を
    // 必ず直接開けるよう、対象シーンはモーダルを開く時点で先に設定しておく。
    if (typeof bridge.openTimelineAudioImportPicker === "function"
        && !bridge.openTimelineAudioImportPicker(targetSceneId)) return false;
    audioSourceSceneId = targetSceneId;
    audioSourceReturnFocus = returnFocus || null;
    audioSourceMode = nextMode === "replace" ? "replace" : "add";
    const replacement = audioSourceMode === "replace";
    els.audioSourceTitle.textContent = tx(replacement ? "音源を入れ替える" : "音源を追加");
    els.audioSourceCopy.textContent = tx(replacement
      ? "このシーンに割り当てる音源を選びます。元の音源はライブラリに残ります。"
      : "このシーンに割り当てる音源を選びます。");
    els.audioSourceActions.hidden = false;
    els.audioSourceLibraryPanel.hidden = true;
    els.audioSourceBackdrop.hidden = false;
    els.audioSourceModal.hidden = false;
    clearAudioStatus();
    els.audioSourceLibrary.focus({ preventScroll: true });
    return true;
  }

  function showMissingAudioState(audioBlock, title) {
    audioBlock.dataset.audioMissing = "true";
    audioBlock.classList.add("is-missing");
    audioBlock.replaceChildren();

    const icon = document.createElement("span");
    icon.className = "stage-timeline-audio-missing-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = '<svg viewBox="0 0 20 20" focusable="false"><path d="M4 3.5h7l4 4V16.5H4z"/><path d="M11 3.5v4h4M7 12.5a3 3 0 1 0 1-2.2M7 9v3h3"/></svg>';

    const copy = document.createElement("span");
    copy.className = "stage-timeline-audio-missing-copy";
    const warning = document.createElement("strong");
    warning.textContent = tx("音源が見つかりません");
    const registeredTitle = document.createElement("span");
    registeredTitle.textContent = title;
    copy.append(warning, registeredTitle);

    const action = document.createElement("span");
    action.className = "stage-timeline-audio-relink-action";
    action.textContent = tx("読み込み直す");

    const content = document.createElement("span");
    content.className = "stage-timeline-audio-missing-content";
    content.append(icon, copy, action);
    audioBlock.append(content);
    audioBlock.title = `${title} — ${tx("音源が見つかりません")}。${tx("読み込み直す")}`;
    audioBlock.setAttribute("aria-label", `${title}。${tx("音源が見つかりません")}。${tx("読み込み直す")}`);
  }

  function checkTimelineAudioAvailability(audioBlock, trackId, title) {
    if (typeof bridge.hasTimelineAudioFile !== "function") return;
    const generation = ++audioAvailabilityGeneration;
    Promise.resolve(bridge.hasTimelineAudioFile(trackId)).then((available) => {
      if (available || generation !== audioAvailabilityGeneration || !audioBlock.isConnected
          || audioBlock.dataset.trackId !== trackId) return;
      showMissingAudioState(audioBlock, title);
    }, () => {
      if (generation !== audioAvailabilityGeneration || !audioBlock.isConnected
          || audioBlock.dataset.trackId !== trackId) return;
      showMissingAudioState(audioBlock, title);
    });
  }

  /* 横に何px動いたかを秒へ直す。pxFor と同じく入場区間の左余白を除く。
     絶対位置ではなく差分を換算するので、行ラベル列の幅には依存しない。 */
  function secondsPerPixel() {
    return (timeline ? timeline.duration : 0) / Math.max(1, timelineWidth - timelineLeftInset);
  }

  /* 掴んだ位置から動いたぶんだけ動かす（2026-09-17 修正）。
     以前はポインタの絶対位置から時刻を出していたため、
     ①掴んだ場所に関係なくキューがポインタへ飛ぶ ②基準を surface の左端にしていたので
     行ラベル列の幅ぶん（この画角で約2秒）ずれる、という2つの問題があった。
     T-5（範囲選択してまとめて動かす）でも同じ計算を使う。 */
  function cueSecondsAfterDrag(event, startSeconds, startX) {
    const raw = startSeconds + (event.clientX - startX) * secondsPerPixel();
    return clamp(snappedSeconds(raw), 0, timeline.duration);
  }

  function cueDragSceneStart(cue) {
    if (cue.sectionId) return null;
    return timeline.segments.find(segment => segment.sceneId === cue.sceneId)?.start ?? null;
  }

  function cueDragPosition(seconds, sceneStart) {
    return sceneStart === null ? { atSeconds: seconds } : { offsetSeconds: seconds - sceneStart };
  }

  /* ===== T-5: 範囲選択（マーキー） ===== */

  /* 空いているところからのドラッグだけを範囲選択にする。
     キューそのもの・ブロック・行のつまみの上から始まったら何もしない
     （それぞれ既存のドラッグを持っているので、奪うとその操作ができなくなる）。 */
  function marqueeCanStart(event) {
    if (event.button !== 0 || !timeline) return false;
    const target = event.target;
    if (!(target instanceof Element)) return false;
    if (target.closest(".stage-timeline-cue, button, [role=\"separator\"], .stage-timeline-resize-handle")) return false;
    if (target === els.surface) return true;
    const lane = target.closest(".stage-timeline-row-content");
    return Boolean(lane) && Object.values(els.cueLanes).includes(lane);
  }

  function beginCueMarquee(event) {
    if (cueGroupDrag || !marqueeCanStart(event)) return;
    const box = document.createElement("div");
    box.className = "stage-timeline-marquee";
    box.setAttribute("aria-hidden", "true");
    box.hidden = true;
    els.surface.append(box);
    const rect = els.surface.getBoundingClientRect();
    cueMarquee = {
      pointerId: event.pointerId,
      box,
      startX: event.clientX - rect.left,
      startY: event.clientY - rect.top,
      moved: false,
    };
  }

  function continueCueMarquee(event) {
    if (!cueMarquee || event.pointerId !== cueMarquee.pointerId) return;
    const rect = els.surface.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (!cueMarquee.moved) {
      if (Math.abs(x - cueMarquee.startX) < 4 && Math.abs(y - cueMarquee.startY) < 4) return;
      cueMarquee.moved = true;
      cueMarquee.box.hidden = false;
      document.body.classList.add("is-timeline-marquee");
      try { els.surface.setPointerCapture(event.pointerId); } catch (_) { /* 捕捉できなくても終端は拾う */ }
    }
    const left = Math.min(x, cueMarquee.startX);
    const top = Math.min(y, cueMarquee.startY);
    cueMarquee.box.style.left = `${left}px`;
    cueMarquee.box.style.top = `${top}px`;
    cueMarquee.box.style.width = `${Math.abs(x - cueMarquee.startX)}px`;
    cueMarquee.box.style.height = `${Math.abs(y - cueMarquee.startY)}px`;
    event.preventDefault();
  }

  function endCueMarquee(event) {
    if (!cueMarquee || (event && event.pointerId !== cueMarquee.pointerId)) return;
    const marquee = cueMarquee;
    cueMarquee = null;
    document.body.classList.remove("is-timeline-marquee");
    const area = marquee.moved ? marquee.box.getBoundingClientRect() : null;
    marquee.box.remove();
    if (!area || event.type === "pointercancel") return;
    /* 判定は画面上の重なりで見る。時刻へ直す計算を挟むより、
       「囲んだものが選ばれる」という見たままに一致する。 */
    const picked = new Set();
    Object.values(els.cueLanes).forEach((lane) => {
      [...lane.querySelectorAll(".stage-timeline-cue")].forEach((button) => {
        if (button.dataset.cueLocked === "true") return; // 固定は動かせないので選ばない
        const r = button.getBoundingClientRect();
        const overlaps = r.right > area.left && r.left < area.right
          && r.bottom > area.top && r.top < area.bottom;
        if (overlaps) picked.add(button.dataset.cueId);
      });
    });
    selectedCueIds = picked;
    if (picked.size) { if (!picked.has(selectedCueId)) selectedCueId = [...picked][0]; }
    else selectedCueId = null;
    syncCueSelection();
    event.preventDefault();
  }

  /* ===== T-5: 選んだキューをまとめて動かす ===== */

  function beginCueGroupDrag(event, cue, button) {
    if (timeline?.source === "show") return;
    const buttons = selectedCueButtons();
    if (buttons.length < 2) return false;
    const cues = timelineCuePresentations(projectDocument() && projectDocument().project)
      .filter((row) => selectedCueIds.has(row.id));
    if (cues.length < 2) return false;
    cueGroupDrag = {
      pointerId: event.pointerId,
      anchorId: cue.id,
      anchorStart: cue.seconds,
      startX: event.clientX,
      items: cues.map((row) => ({
        id: row.id,
        startSeconds: row.seconds,
        sceneStart: cueDragSceneStart(row),
        button: els.surface.querySelector(`.stage-timeline-cue[data-cue-id="${row.id}"]`),
      })).filter((item) => item.button),
      delta: 0,
      moved: false,
    };
    if (cueGroupDrag.items.some((item) => item.sceneStart !== null)) {
      cueGroupDrag.timingEdit = bridge.beginCueTimingEdit?.();
    }
    button.setPointerCapture(event.pointerId);
    event.preventDefault();
    event.stopPropagation();
    return true;
  }

  function continueCueGroupDrag(event) {
    if (!cueGroupDrag || event.pointerId !== cueGroupDrag.pointerId) return;
    if (!cueGroupDrag.moved && Math.abs(event.clientX - cueGroupDrag.startX) < 4) return;
    cueGroupDrag.moved = true;
    /* 掴んだキューの新しい時刻を基準にして、残りは同じぶんだけずらす。
       こうすると相対の間隔が変わらないまま、スナップも掴んだものに効く。 */
    const anchorNext = cueSecondsAfterDrag(event, cueGroupDrag.anchorStart, cueGroupDrag.startX);
    let delta = anchorNext - cueGroupDrag.anchorStart;
    const lowest = Math.min(...cueGroupDrag.items.map((item) => item.startSeconds - (item.sceneStart ?? 0)));
    const highest = Math.max(...cueGroupDrag.items.map((item) => item.startSeconds));
    delta = Math.max(-lowest, Math.min(timeline.duration - highest, delta));
    cueGroupDrag.delta = delta;
    cueGroupDrag.items.forEach((item) => {
      item.button.classList.add("is-dragging");
      item.button.closest(".stage-timeline-row-content")?.classList.add("is-cue-drop-target");
      document.body.classList.add("is-timeline-cue-drag");
      item.button.style.left = `${clamp(pxFor(item.startSeconds + delta) - 4, 0, Math.max(0, timelineWidth - CUE_WIDTH))}px`;
    });
    event.preventDefault();
    event.stopPropagation();
  }

  function endCueGroupDrag(event) {
    if (!cueGroupDrag || event.pointerId !== cueGroupDrag.pointerId) return;
    const drag = cueGroupDrag;
    cueGroupDrag = null;
    if (drag.moved || event.type === "pointercancel") finishCuePointerInteraction();
    drag.items.forEach((item) => item.button.classList.remove("is-dragging"));
    clearCueDropFeedback();
    if (event.type === "pointerup" && drag.moved && Math.abs(drag.delta) > 1e-9
      && typeof bridge.updateTimelineCues === "function") {
      suppressCueClickId = drag.anchorId;
      bridge.updateTimelineCues(drag.items.map((item) => ({
        id: item.id, ...cueDragPosition(item.startSeconds + drag.delta, item.sceneStart),
      })), drag.timingEdit);
      window.setTimeout(() => { suppressCueClickId = null; }, 0);
    }
    renderTimeline();
    event.preventDefault();
    event.stopPropagation();
  }

  function clearCueDropFeedback() {
    document.body.classList.remove("is-timeline-cue-drag");
    Object.values(els.cueLanes).forEach(lane => lane.classList.remove("is-cue-drop-target"));
  }

  function beginCueDrag(event, cue, button) {
    // Keep the target alive through pointerup AND the resulting click, even for
    // locked/read-only cues whose pointerdown does not start a drag.
    if (event.button === 0) {
      finishCuePointerInteraction();
      cuePointerOwner = { pointerId: event.pointerId, releaseTimer: null };
    }
    if (timeline?.source === "show") return;
    if (event.button !== 0 || cue.locked || !timeline || typeof bridge.updateTimelineCue !== "function") return;
    // まとめて選ばれているうちの1つを掴んだら、選択ぜんぶを同じだけ動かす
    if (selectedCueIds.has(cue.id) && beginCueGroupDrag(event, cue, button)) return;
    clearCueMultiSelection();
    cueDrag = {
      pointerId: event.pointerId,
      cue,
      button,
      startX: event.clientX,
      startSeconds: cue.seconds,
      sceneStart: cueDragSceneStart(cue),
      nextSeconds: cue.seconds,
      moved: false,
    };
    if (cueDrag.sceneStart !== null) cueDrag.timingEdit = bridge.beginCueTimingEdit?.();
    button.setPointerCapture(event.pointerId);
    event.preventDefault();
    event.stopPropagation();
  }

  function continueCueDrag(event) {
    if (cueGroupDrag) { continueCueGroupDrag(event); return; }
    if (!cueDrag || event.pointerId !== cueDrag.pointerId) return;
    if (!cueDrag.moved && Math.abs(event.clientX - cueDrag.startX) < 4) return;
    cueDrag.moved = true;
    cueDrag.nextSeconds = Math.max(cueDrag.sceneStart ?? 0, cueSecondsAfterDrag(event, cueDrag.startSeconds, cueDrag.startX));
    cueDrag.button.classList.add("is-dragging");
    document.body.classList.add("is-timeline-cue-drag");
    els.cueLanes[cueDrag.cue.cueType]?.classList.add("is-cue-drop-target");
    cueDrag.button.style.left = `${clamp(pxFor(cueDrag.nextSeconds) - 4, 0, Math.max(0, timelineWidth - CUE_WIDTH))}px`;
    event.preventDefault();
    event.stopPropagation();
  }

  function endCueDrag(event) {
    if (cueGroupDrag) { endCueGroupDrag(event); return; }
    if (!cueDrag || event.pointerId !== cueDrag.pointerId) return;
    const drag = cueDrag;
    cueDrag = null;
    if (drag.moved || event.type === "pointercancel") finishCuePointerInteraction();
    drag.button.classList.remove("is-dragging");
    clearCueDropFeedback();
    try { if (drag.button.hasPointerCapture(event.pointerId)) drag.button.releasePointerCapture(event.pointerId); } catch (_) { /* pointercancel */ }
    if (event.type === "pointerup" && drag.moved) {
      suppressCueClickId = drag.cue.id;
      bridge.updateTimelineCue(drag.cue.id, cueDragPosition(drag.nextSeconds, drag.sceneStart), drag.timingEdit);
      window.setTimeout(() => { suppressCueClickId = null; }, 0);
      renderTimeline();
    } else if (drag.moved) {
      renderTimeline();
    }
    event.preventDefault();
    event.stopPropagation();
  }

  /* ---------- U-06（2026-09-24 本人指示）: セリフキューの印にカーソルを当てるとセリフを出す ----------
   * 小窓は印の真上（入らなければ真下）。文字の当て方はセリフキューパネル・キュー詳細と同じ（台本データ→シーンメモ→キューのメモ）。
   * 数値: 幅上限320px・余白8/10px・文字13px（セリフは明朝14px・6行まで）・印との間8px・画面の端から8px。 */
  let cuePeek = null, cuePeekAnchor = null;
  function cuePeekEl() {
    if (cuePeek) return cuePeek;
    cuePeek = document.createElement("div");
    cuePeek.className = "stage-timeline-cue-peek";
    cuePeek.setAttribute("role", "tooltip");
    cuePeek.id = "stage-timeline-cue-peek";
    cuePeek.hidden = true;
    document.body.append(cuePeek);
    return cuePeek;
  }
  function showBandPeek(button, text) {
    const peek = cuePeekEl();
    peek.textContent = text;
    positionCuePeek(button);
  }
  function bindBandPeek(button, text) {
    button.addEventListener("pointerenter", event => { if (!event.buttons && !cueDrag) showBandPeek(button, text); });
    button.addEventListener("pointerleave", hideCuePeek);
    button.addEventListener("focus", () => showBandPeek(button, text));
    button.addEventListener("blur", hideCuePeek);
    button.addEventListener("keydown", event => { if (event.key === "Escape") hideCuePeek(); });
  }
  function showCuePeek(cue, button) {
    const entries = voxDetailEntries();
    const entry = entries.find((item) => item.id === cue.id) || null;
    const peek = cuePeekEl();
    peek.textContent = "";
    const head = document.createElement("p");
    head.className = "stage-timeline-cue-peek-head";
    head.textContent = [cueShownName(cue), labelPosition(cue.originalSeconds ?? cue.seconds), cue.rangeText].filter(Boolean).join(" · ");
    peek.append(head);
    if (entry && entry.speaker) {
      const who = document.createElement("p");
      who.className = "stage-timeline-cue-peek-speaker";
      const color = entry.color || (lastVoxSnapshot && lastVoxSnapshot.castColors ? lastVoxSnapshot.castColors[entry.speaker] : null);
      if (color) {
        const chip = document.createElement("span");
        chip.className = "stage-vox-chip";
        chip.style.background = color;
        chip.setAttribute("aria-hidden", "true");
        who.append(chip);
      }
      who.append(document.createTextNode(entry.speaker));
      peek.append(who);
    }
    const line = document.createElement("p");
    line.className = "stage-timeline-cue-peek-line";
    if (entry && entry.line && window.SHOSAI_VOX_PANEL) {
      window.SHOSAI_VOX_PANEL.splitDirections(entry.line).forEach((part) => {
        if (!part.direction) { line.append(document.createTextNode(part.text)); return; }
        const span = document.createElement("span");
        span.className = "stage-vox-direction";
        span.textContent = part.text;
        line.append(span);
      });
    } else {
      line.classList.add("is-missing");
      line.textContent = tx("台本の行が見つかりません。キューのメモも空です。");
    }
    peek.append(line);
    if (button.dataset.peekHint) {
      const hint = document.createElement("p");
      hint.className = "stage-timeline-cue-peek-hint";
      hint.textContent = cue.locked ? tx("キューポイントを固定") : (cue.cueType==="light"?tx("選択してDeleteで配置を外す"):tx("選択してDeleteで削除"));
      peek.append(hint);
    }
    positionCuePeek(button);
  }
  function positionCuePeek(button) {
    const peek = cuePeekEl();
    cuePeekAnchor = button;
    peek.hidden = false;
    button.setAttribute("aria-describedby", peek.id);
    const box = button.getBoundingClientRect();
    const own = peek.getBoundingClientRect();
    const margin = 8;
    let top = box.top - own.height - margin;
    if (top < margin) top = box.bottom + margin;
    const left = Math.min(Math.max(margin, box.left + box.width / 2 - own.width / 2), window.innerWidth - own.width - margin);
    peek.style.left = `${Math.round(left)}px`;
    peek.style.top = `${Math.round(top)}px`;
  }
  function hideCuePeek() {
    if (cuePeek) cuePeek.hidden = true;
  }
  window.addEventListener("scroll", () => {
    // A pending scroll event can arrive just after pointerenter (Chromium).
    // Keep the preview at its real anchor while the pointer is still over it.
    if (cuePeek && !cuePeek.hidden && cuePeekAnchor?.isConnected && cuePeekAnchor.matches(":hover")) {
      positionCuePeek(cuePeekAnchor);
    } else hideCuePeek();
  }, true);
  window.addEventListener("pointerdown", hideCuePeek, true);

  // Read-only band detail. All wording is translated before inserting values.
  const lightBandText = (key, values = {}) => tx(key).replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m);
  const lightSeconds = ms => TD.durationText((ms || 0) / 1000);
  function lightBandDetail(event) {
    const T=event.timing;
    const timingText=T ? lightBandText("上げ {up} / 下げ {down}・遅れ {inDelay} / {outDelay}",{
      up:TD.durationText(T.fadeInSec),down:TD.durationText(T.fadeOutSec??T.fadeInSec),inDelay:TD.durationText(T.delayInSec),outDelay:TD.durationText(T.delayOutSec??T.delayInSec)})+
      Object.entries(T.by||{}).filter(([,v])=>v).map(([k,v])=>"・"+lightBandText("{attribute} {fade} / 遅れ {delay}",{
        attribute:tx(({position:'位置',beam:'広がり',color:'色'})[k]||k),fade:TD.durationText(v.fadeSec??T.fadeInSec),delay:TD.durationText(v.delaySec??T.delayInSec)})).join('')+
      "・"+lightBandText("スナップ {seconds}",{seconds:TD.durationText(T.snapDelaySec)})+(T.mib?'・MIB':'') : tx("カット");
    const heading=event.kind==='scene'?lightBandText("入り {notation}",{notation:event.shortText||event.notation}):event.kind==='blackout'?tx("暗転"):event.shortText||event.notation;
    const travelText=lightBandText("ムービング {count}本の移動 {travel}・クロスフェード {fade} → 合計 {total}",{
      count:event.movingCount||0,travel:lightSeconds(event.travelMs),fade:lightSeconds(event.fadeMs),total:lightSeconds(event.totalMs)});
    return {heading,timingText,travelText};
  }
  function showLightBandPeek(event, button, hint = "ダブルクリック／Enterで照明デザインを開く") {
    const peek=cuePeekEl(),detail=lightBandDetail(event);
    peek.textContent="";
    for(const [className,text] of [
      ["stage-timeline-cue-peek-head",`${detail.heading} · ${labelPosition(event.at)}`],
      ["stage-timeline-cue-peek-speaker",detail.timingText],
      ["stage-timeline-cue-peek-speaker",detail.travelText],
      ["stage-timeline-cue-peek-hint",tx(hint)]]){
      const p=document.createElement("p");p.className=className;p.textContent=text;peek.append(p);
    }
    positionCuePeek(button);
  }

  // A readable caption belongs to the fixed-width Q card, not the duration band:
  // a 0.1s fade can be narrower than one letter without changing the time scale.
  function lightCueTimingCaption(cue) {
    const T = window.RIG_ENGINE?.normalizeTiming(cue.lx?.timing);
    const seconds = T ? Math.max(T.fadeInSec, T.fadeOutSec ?? T.fadeInSec) : 0;
    return seconds > 0 ? lightBandText("フェード {seconds}秒", {seconds: Math.round(seconds * 100) / 100}) : tx("カット");
  }

  function renderLightBands() {
    for (const lane of [els.cueLanes.light, els.transitionsLane]) lane?.classList.remove("has-light-bands");
    document.querySelectorAll(".stage-timeline-cue.has-light-band").forEach(el=>el.classList.remove("has-light-band"));
    document.querySelectorAll(".stage-timeline-light-band").forEach(el=>el.remove());
    const schedule=window.STAGE_LIGHT_SCHEDULE;
    if(!schedule)return;
    for(const event of timelineLightEvents){
      const lane=event.kind==='lx'?els.cueLanes.light:els.transitionsLane;if(!lane)continue;
      lane.classList.add('has-light-bands');
      const index=timeline.segments.findIndex(s=>s.sceneId===event.sceneId);
      const next=timeline.segments[index+(event.kind==='lx'?1:0)];
      const g=schedule.band(event,next?.start,pxFor);
      if (event.kind === "lx" && !g.cut) {
        const cueButton=[...lane.querySelectorAll(".stage-timeline-cue")].find(el=>el.dataset.cueId===event.id);
        cueButton?.classList.add("has-light-band");
      }
      const band=document.createElement("button");band.type="button";band.className="stage-timeline-light-band";
      band.dataset.eventId=event.id;band.dataset.sceneId=event.sceneId;
      if(g.cut)band.classList.add("is-cut");
      if(event.kind === "lx") band.classList.add("is-lx");
      placeBlock(band,event.at,g.end);
      const label=event.kind==='blackout'?tx("暗転"):event.shortText||event.notation||"C.C";
      const detail=lightBandDetail(event);
      band.title=`${labelPosition(event.at)}–${labelPosition(g.end)} ${detail.heading} · ${detail.timingText} · ${detail.travelText}`;
      band.setAttribute("aria-label",band.title);
      if(g.overflowWidth>0){const over=document.createElement("span");over.className="stage-timeline-light-overflow";over.style.left=`${g.overflowLeft}px`;over.style.width=`${g.overflowWidth}px`;band.append(over);}
      if(event.kind !== "lx") {const text=document.createElement("span");text.className="stage-timeline-light-label";text.textContent=label;band.append(text);}
      const open=()=>{
        if(event.kind==='lx') {
          const cue = timelineCuePresentations(projectDocument().project).find(cue => cue.id === event.id);
          openLightCueDesign(cue || {sceneId:event.sceneId,lxId:event.lxId});
        } else {bridge.openSceneById?.(event.sceneId);document.getElementById("gamma-design")?.click();}
      };
      band.addEventListener("pointerdown",e=>e.stopPropagation());band.addEventListener("click",e=>{e.stopPropagation();showLightBandPeek(event,band);});
      band.addEventListener("pointerenter",()=>showLightBandPeek(event,band));
      band.addEventListener("pointerleave",hideCuePeek);band.addEventListener("focus",()=>showLightBandPeek(event,band));
      band.addEventListener("blur",hideCuePeek);
      band.addEventListener("dblclick",e=>{e.preventDefault();e.stopPropagation();open();});
      band.addEventListener("keydown",e=>{if(e.key==='Escape'){hideCuePeek();}else if(e.key==='Enter'){e.preventDefault();hideCuePeek();open();}});
      lane.append(band);
    }
  }

  function renderCueBlocks(project) {
    hideCuePeek();
    Object.values(els.cueLanes).forEach(clearLane);
    const cues = timelineCuePresentations(project).filter(cue => {
      const audio=window.STAGE_MUSIC_CUES.binding(project,cue.id);
      return !audio?.legacySource?.startsWith("scene:") || timeline.mediaClips.some(clip=>clip.id===cue.id);
    });
    if (selectedCueId && !cues.some((cue) => cue.id === selectedCueId)) selectedCueId = null;
    // 消えたキューが選択に残らないようにする（取り消し・削除のあと）
    if (selectedCueIds.size) {
      const alive = new Set(cues.map((cue) => cue.id));
      selectedCueIds = new Set([...selectedCueIds].filter((id) => alive.has(id)));
    }
    let unplaced = document.getElementById("stage-timeline-unplaced-lx");
    if (!unplaced) {
      unplaced = document.createElement("div");unplaced.id="stage-timeline-unplaced-lx";
      unplaced.className="stage-timeline-unplaced-lx";
      document.getElementById("stage-timeline-viewport").before(unplaced);
    }
    unplaced.replaceChildren();
    const missing = cues.filter(c => c.cueType === "light" && c.positionUnspecified);
    unplaced.hidden = !missing.length;
    if (missing.length) {
      const caption = document.createElement("span");caption.textContent=tx("時刻未指定");unplaced.append(caption);
      for (const cue of missing) {
        const button=document.createElement("button");button.type="button";button.className="stage-timeline-unplaced-cue";
        button.dataset.cueId=cue.id;button.dataset.cueEnabled=String(cue.lx?.enabled!==false);button.textContent=cueShownName(cue)+(cue.lx?.enabled===false?" · "+tx("無効"):"");
        button.onclick=()=>openCueDetails(cue,button);unplaced.append(button);
      }
    }
    cues.filter(c => !c.positionUnspecified).forEach((cue) => {
      const lane = els.cueLanes[cue.cueType];
      if (!lane) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "stage-timeline-cue";
      button.dataset.cueId = cue.id;
      if(cueAddedFeedback?.id===cue.id&&cueAddedFeedback.until>Date.now())button.classList.add("is-just-added");
      button.dataset.cueType = cue.cueType;
      button.dataset.cueEnabled=String(cue.lx?.enabled!==false);
      if (!cue.locked && timeline.source !== "show") {
        const grip = document.createElement("span"); grip.className = "stage-timeline-cue-grip";
        grip.textContent = "⠿"; grip.setAttribute("aria-hidden", "true"); button.append(grip);
        button.classList.add("is-movable");
      }
      button.dataset.cueLocked = String(Boolean(cue.locked)); // T-5: 範囲選択から外す目印
      if (cue.cueType === "music") button.dataset.cueSilent = String(Boolean(cue.silent));   // U-07: 鳴らない音楽キュー
      button.setAttribute("aria-pressed", String(cueIsSelected(cue.id)));
      if (cue.locked) button.append(lockIndicator(null, true));
      const label = document.createElement("span");
      label.className = "stage-timeline-cue-label";
      label.textContent = (cue.cueType === "light" && cue.lx
        ? cue.displayName + (cue.lx.name ? `「${cue.lx.name}」` : "") : cueShownName(cue))
        +(cue.lx?.enabled===false?" · "+tx("無効"):"");
      if (cue.sectionEnd) button.dataset.cueSectionEnd = "true";
      if (cue.rangeText || cue.sectionEnd) {
        const mark = document.createElement("span");
        mark.className = "stage-timeline-cue-timing";
        mark.textContent = "⚠ ";
        mark.setAttribute("aria-hidden", "true");
        button.append(mark);
      }
      button.append(label);
      if (cue.rangeText) {
        button.dataset.cueRangeText = cue.rangeText;
        button.setAttribute("aria-label", [labelPosition(cue.originalSeconds ?? cue.seconds), cueShownName(cue), cue.rangeText].join(" · "));
        label.textContent += " · " + cue.rangeText;
      }
      if (cue.cueType === "light") {
        const caption = document.createElement("span");caption.className="stage-timeline-cue-timing";
        caption.textContent=lightCueTimingCaption(cue);button.append(caption);
      }
      button.title = `${labelPosition(cue.originalSeconds ?? cue.seconds)}  ${cueShownName(cue)}（${cue.locked ? tx("キューポイントを固定") : tx("選択してDeleteで削除")}）`;
      if (cue.rangeText) button.title += " · " + cue.rangeText;
      if(cue.cueType === "light") {
        const event=timelineLightEvents.find(event=>event.kind==="lx" && event.id===cue.id);
        if(event) {
          const detail=lightBandDetail(event);
          button.title += ` · ${lightCueTimingCaption(cue)} · ${detail.timingText} · ${detail.travelText}`;
          button.addEventListener("pointerenter", e=>{if(!e.buttons && !cueDrag)showLightBandPeek(event,button,"ダブルクリックで詳細を開く");});
          button.addEventListener("pointerleave",hideCuePeek);
          button.addEventListener("focus",()=>showLightBandPeek(event,button,"ダブルクリックで詳細を開く"));
          button.addEventListener("blur",hideCuePeek);
          button.addEventListener("keydown",e=>{if(e.key === "Escape") hideCuePeek();});
          if (!cue.rangeText) button.removeAttribute("title");
        }
      }
      if (cue.cueType === "music" || (cue.cueType === "light" && !timelineLightEvents.some(e => e.id === cue.id))) {
        bindBandPeek(button, `${labelPosition(cue.originalSeconds ?? cue.seconds)}  ${cueShownName(cue)}\n${project.audioTracks?.find(t => t.id === window.STAGE_MUSIC_CUES.binding(project,cue.id)?.trackId)?.title || ""}\n${cue.memo || ""}`);
      }
      // U-06: セリフキューは、カーソルを当てると上にセリフを出す（その小窓に同じ説明を入れるので、ブラウザの説明は出さない）
      if (cue.cueType === "dialogue") {
        button.dataset.peekHint = button.title;
        button.removeAttribute("title");
        button.addEventListener("pointerenter", (event) => { if (!event.buttons && !cueDrag) showCuePeek(cue, button); });
        button.addEventListener("pointerleave", hideCuePeek);
        button.addEventListener("focus", () => showCuePeek(cue, button));
        button.addEventListener("blur", hideCuePeek);
      }
      button.style.left = `${clamp(pxFor(cue.seconds) - 4, 0, Math.max(0, timelineWidth - CUE_WIDTH))}px`;
      button.addEventListener("pointerdown", (event) => beginCueDrag(event, cue, button));
      button.addEventListener("pointermove", continueCueDrag);
      button.addEventListener("pointerup", endCueDrag);
      button.addEventListener("pointercancel", endCueDrag);
      button.addEventListener("pointercancel", finishCuePointerInteraction);
      button.addEventListener("click", (event) => {
        if (suppressCueClickId === cue.id || blockTimelineCue(cue)) { event.preventDefault(); return; }
        if (cue.cueType === "music" || cue.cueType === "light") {
          const previous = lastTimelineCueClick;
          lastTimelineCueClick = {id:cue.id,at:performance.now()};
          // Seeking may rebuild the lane after the first click. Preserve the
          // double-click across that replacement instead of losing the detail.
          if (previous?.id === cue.id && performance.now()-previous.at < 500) {
            lastTimelineCueClick = null; openCueDetails(cue,button); return;
          }
        }
        // まとめて選んだうちの1つを押したときは、その選択を保つ
        if (!selectedCueIds.has(cue.id)) selectedCueIds = new Set();
        selectedCueId = cue.id;
        syncCueSelection();
        button.focus();
        /* T-26（2026-09-18 本人要望）: シーンの帯と同じように、キューも押したら
         * その瞬間へ再生位置を移す（LX・音楽・セリフの3種とも）。
         * ★「選ぶ」は残す。Delete での削除と範囲選択のまとめ移動に要る（T-5・2026-09-17）。
         * ★snappedSeconds() は掛けない。目盛りへ吸着させると、押したキューと位置がずれる。
         * ★ドラッグで動かした直後は suppressCueClickId で弾かれるので、ここへは来ない。
         * ★二度押しはキューの詳細。1回目で飛んでから窓が開くのは自然なのでそのままにする。 */
        if (Number.isFinite(cue.seconds)) seekToSeconds(cue.seconds);
      });
      button.addEventListener("click", finishCuePointerInteraction);
      button.addEventListener("dblclick", () => openCueDetails(cue, button));
      button.addEventListener("contextmenu", (event) => openTimelineLockMenu(
        event, { target: "cue", cueId: cue.id }, cue.locked,
      ));
      lane.append(button);
    });
  }

  function renderBlocks(project) {
    clearLane(els.audioLane);
    clearLane(els.scenesLane);
    clearLane(els.transitionsLane);
    Object.values(els.cueLanes).forEach(clearLane);
    if (!timeline) return;
    refreshLockedTimelinePositions(project);
    const audioBlock = document.createElement(timeline.trackId ? "button" : "div");
    if (timeline.trackId) audioBlock.type = "button";
    audioBlock.className = `stage-timeline-audio-block${timeline.trackId ? "" : " is-empty"}`;
    audioBlock.dataset.audioMissing = "false";
    const audioTrack = timeline.trackId && (project.audioTracks || []).find((track) => track.id === timeline.trackId);
    if (timeline.trackId) appendAudioWaveform(audioBlock, timeline.trackId);
    if (audioTrack && audioTrack.timelineLockEdge === "start") audioBlock.append(lockIndicator("start"));
    const audioLabel = document.createElement("span");
    audioLabel.className = "stage-timeline-audio-label";
    audioLabel.textContent = timeline.title;
    audioBlock.append(audioLabel);
    if (!timeline.trackId && timeScope !== "show" && timelineAudioTargetSceneId()
        && (typeof bridge.openTimelineAudioImportPicker === "function"
          || typeof bridge.setTimelineSceneAudioTrack === "function")) {
      const add = document.createElement("button"); add.type = "button";
      add.className = "btn-quiet"; add.textContent = tx("＋ 音源を追加");
      add.addEventListener("click", () => openAudioSourceChooser({ mode: "add", returnFocus: add }));
      audioBlock.append(add);
    }
    if (audioTrack && audioTrack.timelineLockEdge === "end") audioBlock.append(lockIndicator("end"));
    audioBlock.title = timeline.trackId
      ? `${timeline.title}（${tx("ダブルクリックで音源情報")}）${audioTrack && audioTrack.timelineLockEdge ? ` — ${tx(audioTrack.timelineLockEdge === "start" ? "開始時刻を固定" : "終了時刻を固定")}` : ""}` : timeline.title;
    if (timeline.trackId) {
      audioBlock.dataset.trackId = timeline.trackId;
      audioBlock.addEventListener("click", () => {
        if (audioBlock.dataset.audioMissing !== "true"
            || typeof bridge.openTimelineAudioRelinkPicker !== "function") return;
        bridge.openTimelineAudioRelinkPicker(timeline.trackId);
      });
      audioBlock.addEventListener("dblclick", () => {
        openAudioDetails(timeline.trackId, audioBlock);
      });
      audioBlock.addEventListener("contextmenu", (event) => openTimelineLockMenu(event, {
        target: "audio", trackId: timeline.trackId,
      }, audioTrack && audioTrack.timelineLockEdge));
    }
    placeBlock(audioBlock, 0, audioBlockEndSeconds(timeline, audioTrack));
    els.audioLane.append(audioBlock);
    if (timeline.trackId) {
      checkTimelineAudioAvailability(audioBlock, timeline.trackId, timeline.title);
      loadAudioWaveform(timeline.trackId);
    } else {
      audioAvailabilityGeneration += 1;
    }

    timeline.segments.forEach((segment, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "stage-timeline-scene";
      if (timeDomain?.valid && segment.start + timeline.timeOffset < timeDomain.origin) button.classList.add("is-timecode-intro");
      if (segment.sceneId) button.dataset.sceneId = segment.sceneId;
      if (segment.sceneId === project.activeSceneId) button.classList.add("is-current");
      if (segment.timelineLockEdge === "start") button.append(lockIndicator("start"));
      const label = document.createElement("span");
      label.className = "stage-timeline-block-label";
      label.textContent = `${timeDomain?.valid && Math.abs(segment.start + timeline.timeOffset - timeDomain.origin) < .001 ? tx("本編開始") + " · " : ""}${index + 1}  ${segment.title}`;
      button.append(label);
      if (segment.timelineLockEdge === "end") button.append(lockIndicator("end"));
      button.title = `${labelPosition(segment.start)}  ${segment.title}${segment.timelineLockEdge ? `（${tx(segment.timelineLockEdge === "start" ? "開始時刻を固定" : "終了時刻を固定")}）` : timelineContentCanResize() ? `（${tx("左右端をドラッグで長さを調整")}）` : ""}`;
      button.disabled = !segment.sceneId;
      const sceneEnd = Number.isFinite(segment.sceneEnd) ? segment.sceneEnd : segment.end;
      if (pxFor(sceneEnd) - pxFor(segment.start) < 28) button.classList.add("is-compact");
      placeBlock(button, segment.start, sceneEnd);
      button.addEventListener("click", (event) => {
        if (!segment.sceneId) return;
        if (event.target.closest(".stage-timeline-block-resize-handle") || event.detail > 1) return;
        scheduleTimelineSceneOpen(segment);
      });
      button.addEventListener("dblclick", (event) => {
        if (event.target.closest(".stage-timeline-block-resize-handle")) return;
        event.preventDefault();
        cancelPendingSceneOpen();
        if (typeof bridge.openSceneDetailsById === "function") bridge.openSceneDetailsById(segment.sceneId);
      });
      button.addEventListener("contextmenu", (event) => {
        if (!segment.sceneId) return;
        openTimelineLockMenu(event, {
          target: "scene", sectionId: timeline.sectionId, sceneId: segment.sceneId,
        }, segment.timelineLockEdge);
      });
      if (timelineContentCanResize()) {
        const previous = timeline.segments[index - 1];
        const precedingTransition = previous && timeline.transitions.find((transition) => (
          Math.abs(transition.end - segment.start) < 1e-6
        ));
        addTimelineResizeHandle(button, "start", previous && previous.sceneId ? {
          sceneId: previous.sceneId,
          part: precedingTransition ? "transition" : "hold",
          boundarySeconds: segment.start,
        } : null);
        addTimelineResizeHandle(button, "end", {
          sceneId: segment.sceneId,
          part: "hold",
          boundarySeconds: sceneEnd,
        });
      }
      els.scenesLane.append(button);
    });

    timeline.transitions.forEach((transition) => {
      const block = document.createElement("div");
      block.className = "stage-timeline-transition-block";
      const isPoint = Boolean(transition.isPoint || Math.abs(transition.end - transition.start) < 1e-6);
      if (isPoint) block.classList.add("is-point");
      /* T-25（2026-09-18 本人要望）: 転換の名前は転換のレーンに出す。
       * これまで中身のある文字（転換 → 次のシーン名）はシーンのレーン側に出ていて、
       * 転換のレーンには連番（転換 1）しか無かった。逆だった、というのが本人の指摘。 */
      const nextScene = timeline.segments.find((segment) => (
        segment.sceneId && segment.start >= transition.end - 1e-6
      ));
      const isPointBlock = isPoint;
      const transitionLabel = isPointBlock || !nextScene
        ? transition.title
        : `${tx("転換")} → ${nextScene.title}`;
      const label = document.createElement("span");
      label.className = "stage-timeline-block-label";
      const advice = feasibilityByTransition.get(transition.id) || [];
      const speedWarning = advice.some(row => row.status === "warning");
      label.textContent = speedWarning ? `⚠ ${transitionLabel}` : transitionLabel;
      if (speedWarning) block.classList.add("has-speed-advice");
      /* 狭い転換では文字が溢れる。シーン側の帯と同じ 64px を境にする。 */
      if (!isPointBlock && pxFor(transition.end) - pxFor(transition.start) < 64) {
        block.classList.add("is-compact");
      }
      if (transition.timelineLockEdge === "start") block.append(lockIndicator("start"));
      if (speedWarning) {
        const mark = document.createElement("span"); mark.className = "stage-transition-speed-mark";
        mark.textContent = "⚠"; mark.setAttribute("aria-hidden", "true"); block.append(mark);
        label.textContent = transitionLabel;
      }
      block.append(label);
      if (transition.timelineLockEdge === "end") block.append(lockIndicator("end"));
      block.title = isPoint
        ? `${labelPosition(transition.end)} ${tx("転換ポイント")}`
        : `${labelPosition(transition.start)}–${labelPosition(transition.end)} ${transitionLabel}${timelineContentCanResize() ? `（${tx("左右端をドラッグで長さを調整")}）` : ""}`;
      if (advice.length) block.title += `\n${advice.map(feasibilityText).join("\n")}`;
      block.setAttribute("role", "img");
      block.setAttribute("aria-label", block.title);
      bindBandPeek(block, block.title);
      block.dataset.transitionId = transition.id;
      placeBlock(block, transition.start, transition.end);
      els.transitionsLane.append(block);

      const source = timeline.segments.find((segment) => segment.transitionId === transition.id);
      if (!source) return;
      bindTimelineTransitionBlock(block, expand => openTimelineTransition(transition, source, nextScene, expand));
      block.addEventListener("contextmenu", (event) => openTimelineLockMenu(event, {
        target: "transition", sectionId: timeline.sectionId, sceneId: source.sceneId,
      }, transition.timelineLockEdge));
      if (timelineContentCanResize()) {
        if (isPoint) {
          addPointTransitionResizeHandle(block, {
            sceneId: source.sceneId,
            part: "transition",
            boundarySeconds: transition.end,
          });
        } else {
        addTimelineResizeHandle(block, "start", {
          sceneId: source.sceneId,
          part: "hold",
          boundarySeconds: transition.start,
        });
        addTimelineResizeHandle(block, "end", {
          sceneId: source.sceneId,
          part: "transition",
          boundarySeconds: transition.end,
        });
        }
      }
      /* T-25（2026-09-18 本人要望）: シーンのレーンの斜線の帯は「どこが転換か」を示す図として残し、
       * 文字は出さない（名前は転換のレーンへ移した）。 */
      const marker = document.createElement("div");
      marker.className = "stage-timeline-scene-transition-marker";
      if (isPoint) marker.classList.add("is-point");
      else if (pxFor(transition.end) - pxFor(transition.start) < 64) marker.classList.add("is-compact");
      marker.setAttribute("aria-hidden", "true");
      marker.textContent = "";
      marker.title = `${labelPosition(transition.start)} ${tx("転換開始")} → ${labelPosition(transition.end)} ${tx("次のシーンへ")}`;
      placeBlock(marker, transition.start, transition.end);
      els.scenesLane.append(marker);
    });
    const boundaries = timeline.sectionBoundaries || {};
    if (boundaries.incoming) {
      const block = document.createElement("div");
      block.className = "stage-timeline-transition-block is-section-boundary is-incoming";
      const boundaryAdvice = feasibilityByTransition.get("boundary-incoming") || [];
      const boundaryWarning = boundaryAdvice.some(row => row.status === "warning");
      if (boundaryWarning) block.classList.add("has-speed-advice");
      block.textContent = "→";
      if (boundaryWarning) block.textContent = `⚠ ${block.textContent}`;
      block.title = `${boundaries.incoming.section.title || tx("前のセクション")} → ${timeline.source === "show" ? tx("ショー全体") : timeline.sectionTitle}${tx("（0.00の前）")}`;
      block.setAttribute("role", "img");
      if (boundaryAdvice.length) block.title += `\n${boundaryAdvice.map(feasibilityText).join("\n")}`;
      block.setAttribute("aria-label", block.title);
      bindBandPeek(block, block.title);
      block.style.left = "0px";
      block.style.width = `${timelineLeftInset - 4}px`;
      bindTimelineTransitionBlock(block, expand => openTimelineBoundary(boundaries.incoming, expand));
      els.transitionsLane.append(block);
    }
    if (boundaries.outgoing) {
      const start = Math.max(0, timeline.duration - boundaries.outgoing.seconds);
      const block = document.createElement("div");
      block.className = "stage-timeline-transition-block is-section-boundary is-outgoing";
      const boundaryAdvice = feasibilityByTransition.get("boundary-outgoing") || [];
      const boundaryWarning = boundaryAdvice.some(row => row.status === "warning");
      if (boundaryWarning) block.classList.add("has-speed-advice");
      block.textContent = tx("次のセクションへの転換");
      if (boundaryWarning) block.textContent = `⚠ ${block.textContent}`;
      block.title = `${timeline.source === "show" ? tx("ショー全体") : timeline.sectionTitle} → ${boundaries.outgoing.section.title || tx("次のセクション")}`;
      block.setAttribute("role", "img");
      if (boundaryAdvice.length) block.title += `\n${boundaryAdvice.map(feasibilityText).join("\n")}`;
      block.setAttribute("aria-label", block.title);
      bindBandPeek(block, block.title);
      placeBlock(block, start, timeline.duration);
      bindTimelineTransitionBlock(block, expand => openTimelineBoundary(boundaries.outgoing, expand));
      els.transitionsLane.append(block);
      const marker = document.createElement("div");
      marker.className = "stage-timeline-scene-transition-marker is-section-boundary is-outgoing";
      marker.setAttribute("aria-hidden", "true");
      marker.title = block.title;
      placeBlock(marker, start, timeline.duration);
      els.scenesLane.append(marker);
    }
    renderCueBlocks(project);
    renderLightBands();
  }

  function audioMatchesTimeline() {
    if (!timeline || !timeline.trackId) return false;
    if (typeof bridge.isTimelineAudioActive === "function") {
      return bridge.isTimelineAudioActive(timeline.trackId);
    }
    const documentValue = projectDocument();
    const project = documentValue && documentValue.project;
    const active = project && (project.scenes || []).find((scene) => scene.id === project.activeSceneId);
    return Boolean(bridge.getTimelineAudioTrackId?.() === timeline.trackId);
  }

  function timelineSceneOptions(options = {}) {
    return {
      ...options,
      fromTimeline: true,
      managedTimecode: Boolean(timeline?.managed),
      timelineTrackId: timeline?.managed ? (playableManagedMediaAt(seekSeconds)?.clip.trackId || null) : timeline && timeline.trackId || null,
    };
  }

  function openTimelineSceneById(sceneId, options = {}) {
    return bridge.openSceneById(sceneId, timelineSceneOptions(options));
  }

  function syncTimelineAudioAt(seconds, { play = false } = {}) {
    if (timeline?.managed) { syncManagedAudio(seconds, play || !!managedPlayback, true); return true; }
    if (!timeline || !timeline.trackId || typeof bridge.activateTimelineAudio !== "function") return false;
    if (play) reviewRate.apply();
    return bridge.activateTimelineAudio(timeline.trackId, { seekSeconds: seconds, play });
  }

  function pauseSilentPlayback({ update = true } = {}) {
    if (!silentPlayback) return;
    if (silentPlayback.frame) window.cancelAnimationFrame(silentPlayback.frame);
    silentPlayback = null;
    if (update) updatePlayhead();
  }

  function segmentAt(seconds) {
    if (!timeline) return null;
    const containing = timeline.segments.find((segment) => (
      seconds >= segment.start - 1e-6 && seconds < segment.end - 1e-6 && segment.sceneId
    ));
    if (containing) return containing;
    return [...timeline.segments].reverse().find((segment) => (
      segment.sceneId && seconds >= segment.start - 1e-6
    )) || timeline.segments.find((segment) => segment.sceneId) || null;
  }

  let playbackPosition = null;

  function timelineTransitionAt(seconds) {
    if (!timeline) return null;
    const transition = timeline.transitions.find((item) => (
      seconds >= item.start - 1e-6 && seconds < item.end - 1e-6
    ));
    if (!transition) return null;
    const source = timeline.segments.find((segment) => segment.transitionId === transition.id);
    const target = timeline.segments.find((segment) => (
      segment.sceneId && segment.start >= transition.end - 1e-6
    ));
    return source && target ? { transition, source, target } : null;
  }

  function activeStageSceneId() {
    if(rehearsal())return rehearsal().info.sceneId;
    if (typeof bridge.getActiveSceneId === "function") return bridge.getActiveSceneId();
    const documentValue = projectDocument();
    return documentValue && documentValue.project ? documentValue.project.activeSceneId : null;
  }

  // 転換も再生線と同じ時計で描く。一時停止・途中シーク・再開で別の時計を走らせない。
  function syncTimelinePlaybackScene(seconds, { syncLights = true } = {}) {
    const phase = timelineTransitionAt(seconds);
    const target = phase ? phase.target : segmentAt(seconds);
    if (target && blockLightNavigation(target.sceneId)) {
      pauseManagedPlayback();pauseSilentPlayback();els.audio?.pause();
      return;
    }
    if (syncLights) syncTimelineLightCue(seconds);
    playbackPosition = seconds;
    if (!target || !target.sceneId) return;
    if (phase) {
      const duration = phase.transition.end - phase.transition.start;
      const progress = clamp((seconds - phase.transition.start) / duration, 0, 1);
      if (activeStageSceneId() !== target.sceneId) {
        openTimelineSceneById(target.sceneId, {
          transitionFromSceneId: phase.source.sceneId,
          transitionDurationMs: duration * 1000,
          transitionProgress: progress,
        });
      } else if (typeof bridge.syncTimelineSceneTransition === "function") {
        bridge.syncTimelineSceneTransition({ fromSceneId: phase.source.sceneId, toSceneId: target.sceneId,
          durationMs: duration * 1000, progress });
      }
      return;
    }
    if (typeof bridge.finishTimelineSceneTransition === "function") bridge.finishTimelineSceneTransition();
    if (activeStageSceneId() !== target.sceneId) openTimelineSceneById(target.sceneId, { skipTransition: true });
  }

  function syncSilentScene(seconds) {
    if (!silentPlayback) return;
    syncTimelinePlaybackScene(seconds);
    const segment = segmentAt(seconds);
    if (segment) silentPlayback.sceneId = segment.sceneId;
  }

  function silentPlaybackFrame(now) {
    if (!silentPlayback || !timeline) return;
    let next = silentPlayback.startSeconds + reviewRate.elapsed(now - silentPlayback.startedAt);
    if (ui.loop && ui.loopB > ui.loopA && next >= ui.loopB) {
      const span = ui.loopB - ui.loopA;
      next = ui.loopA + ((next - ui.loopA) % span);
      silentPlayback.startedAt = now;
      silentPlayback.startSeconds = next;
      silentPlayback.sceneId = null;
      playbackPosition = null;
    }
    if (next >= timeline.duration) {
      seekSeconds = timeline.duration;
      syncSilentScene(seekSeconds);
      pauseSilentPlayback({ update: false });
      updatePlayhead();
      return;
    }
    seekSeconds = clamp(next, 0, timeline.duration);
    syncSilentScene(seekSeconds);
    updatePlayhead();
    if (silentPlayback) silentPlayback.frame = window.requestAnimationFrame(silentPlaybackFrame);
  }

  function startSilentPlayback() {
    if (!timeline || timeline.trackId || !timeline.segments.some((segment) => segment.sceneId)) return;
    if (seekSeconds >= timeline.duration - 1e-6) seekSeconds = 0;
    const target = segmentAt(seekSeconds);
    if (!target) return;
    playbackPosition = seekSeconds;
    syncTimelinePlaybackScene(seekSeconds);
    silentPlayback = {
      startedAt: performance.now(),
      startSeconds: seekSeconds,
      sceneId: target.sceneId,
      frame: 0,
    };
    updatePlayhead();
    silentPlayback.frame = window.requestAnimationFrame(silentPlaybackFrame);
  }

  function reanchorSilentPlayback() {
    if (!silentPlayback) return;
    silentPlayback.startedAt = performance.now();
    silentPlayback.startSeconds = seekSeconds;
    silentPlayback.sceneId = null;
    playbackPosition = seekSeconds;
    syncSilentScene(seekSeconds);
  }

  function syncSceneForSeek() {
    if (!timeline) return;
    if (silentPlayback) {
      reanchorSilentPlayback();
      return;
    }
    playbackPosition = null;
    syncTimelinePlaybackScene(seekSeconds);
  }

  function syncSplitButton() {
    const activeSegment = segmentAt(seekSeconds);
    const activeSceneEnd = activeSegment && (Number.isFinite(activeSegment.sceneEnd)
      ? activeSegment.sceneEnd : activeSegment.end);
    const canSplit = Boolean(activeSegment && activeSegment.sceneId && activeSceneEnd > activeSegment.start
      && seekSeconds > activeSegment.start + (activeSceneEnd - activeSegment.start) * 0.05
      && seekSeconds < activeSceneEnd - (activeSceneEnd - activeSegment.start) * 0.05);
    const disabled = timeScope === "show" || typeof bridge.splitTimelineScene !== "function" || !canSplit;
    // aria-disabled keeps the explanation reachable by keyboard as well as pointer.
    els.split.disabled = false;
    els.split.setAttribute("aria-disabled", String(disabled));
    const reason = timeScope === "show" ? tx("セクション表示に切り替えると、シーンを分割できます。")
      : typeof bridge.splitTimelineScene !== "function" ? tx("この表示ではシーンを分割できません。")
        : !canSplit ? tx("再生位置をシーンの中央付近に置くと分割できます。") : "";
    els.split.dataset.unavailableReason = reason;
    els.split.removeAttribute("title");
    let help = document.getElementById("stage-timeline-split-reason");
    if (!help) {
      help = document.createElement("span");
      help.id = "stage-timeline-split-reason";
      help.className = "stage-timeline-split-reason";
      help.setAttribute("role", "tooltip");
      help.hidden = true;
      document.body.append(help);
      els.split.setAttribute("aria-describedby", help.id);
      let positionFrame = 0;
      const positionReason = () => {
        positionFrame = 0;
        if (panel.hidden || ui.collapsed || !els.split.getClientRects().length) help.hidden = true;
        if (help.hidden) return;
        const box = els.split.getBoundingClientRect(), size = help.getBoundingClientRect();
        help.style.left = `${Math.max(8, Math.min(box.right - size.width, innerWidth - size.width - 8))}px`;
        help.style.top = `${Math.max(8, box.top - size.height - 8)}px`;
        positionFrame = requestAnimationFrame(positionReason);
      };
      const showReason = () => {
        help.hidden = !els.split.dataset.unavailableReason;
        if (!help.hidden && !positionFrame) positionReason();
      };
      els.split.addEventListener("focus", showReason);
      els.split.addEventListener("pointerenter", showReason);
      els.split.addEventListener("blur", () => { help.hidden = true; });
      els.split.addEventListener("pointerleave", () => { if (document.activeElement !== els.split) help.hidden = true; });
      els.split.addEventListener("keydown", event => { if (event.key === "Escape") help.hidden = true; });
      window.addEventListener("resize", () => { help.hidden = true; });
      window.addEventListener("scroll", () => { help.hidden = true; }, true);
    }
    help.textContent = reason;
    if (!reason) help.hidden = true;
  }

  function updatePlayhead() {
    if (!timeline) return;
    const record=rehearsal();
    if(record){
      seekSeconds=record.info.seconds;
      els.surface.style.setProperty("--stage-timeline-playhead-x",`${pxFor(seekSeconds)}px`);
      els.position.textContent=labelPosition(seekSeconds);
      els.play.setAttribute("aria-pressed",String(record.info.playing));els.play.disabled=!record.canPlay;
      els.play.title=els.play.getAttribute('aria-label')||'GO';
      // The line and the header TC share the isolated rehearsal clock. No editor seek/save.
      const info=record.info,scene=timeDomain.byId.get(info.sceneId),section=timeDomain.sections.get(scene?.sectionId);
      const timecodeSeconds=tcSecondsAt(seekSeconds);
      if(timecodeUI&&document.activeElement!==timecodeUI.seekInput)timecodeUI.seekInput.value=TD.timecodeText(timecodeSeconds);
      window.dispatchEvent(new CustomEvent("stage-timeline-position-change",{detail:{
        rehearsal:true,playing:info.playing,sceneId:info.sceneId,sceneSeconds:seekSeconds-(scene?.start||0),
        seconds:seekSeconds-(section?.start||0),sectionId:scene?.sectionId,showSeconds:seekSeconds,
        relativeSeconds:timeDomain.valid?seekSeconds-timeDomain.origin:null,timecodeSeconds,timecodeText:TD.timecodeText(timecodeSeconds),
        transition:info.phase?{fromSceneId:info.phase.fromSceneId,toSceneId:info.phase.toSceneId,progress:info.phase.progress}:null
      }}));
      syncPlaybackDock();
      keepPlayheadInView();return;
    }
    const playingThisTimeline = els.audio && audioMatchesTimeline();
    if (!timeline.managed && !externalTransition && !silentPlayback && playingThisTimeline && Number.isFinite(els.audio.currentTime)) seekSeconds = els.audio.currentTime;
    seekSeconds = clamp(seekSeconds, 0, timeline.duration);
    syncSplitButton();
    syncTimelineLightCue(seekSeconds);
    els.surface.style.setProperty("--stage-timeline-playhead-x", `${pxFor(seekSeconds)}px`);
    els.position.textContent = labelPosition(seekSeconds);
    if (timecodeUI && document.activeElement !== timecodeUI.seekInput) timecodeUI.seekInput.value = timeLabel(seekSeconds);
    const phase = timelineTransitionAt(seekSeconds);
    window.dispatchEvent(new CustomEvent("stage-timeline-position-change", {
      detail: { playing: timelineIsPlaying(), sceneId: segmentAt(seekSeconds)?.sceneId, sceneSeconds: seekSeconds - (segmentAt(seekSeconds)?.start || 0), seconds: timeline.source === "show" ? seekSeconds - (timeDomain.sections.get(timeDomain.byId.get(segmentAt(seekSeconds)?.sceneId)?.sectionId)?.start || 0) : seekSeconds, sectionId: timeline.sectionId, showSeconds: seekSeconds + (timeline.timeOffset || 0), relativeSeconds: timeDomain?.valid ? seekSeconds + timeline.timeOffset - timeDomain.origin : null, timecodeSeconds: tcSecondsAt(seekSeconds), timecodeText: TD.timecodeText(tcSecondsAt(seekSeconds)), transition: phase ? { fromSceneId: phase.source.sceneId, toSceneId: phase.target.sceneId, progress: clamp((seekSeconds - phase.transition.start) / Math.max(1e-6, phase.transition.end - phase.transition.start), 0, 1) } : null },
    }));
    const playing = Boolean(managedPlayback || silentPlayback
      || (playingThisTimeline && els.audio && !els.audio.paused && !els.audio.ended));
    els.play.setAttribute("aria-pressed", String(playing));
    syncMutedStatus();
    syncMissingAudioWarning();
    const playLabel = tx(playing ? "タイムラインを一時停止" : "タイムラインを再生");
    els.play.setAttribute("aria-label", playLabel);
    els.play.title = playLabel;
    syncPlaybackDock(phase);
    keepPlayheadInView();
  }

  /* ★2026-09-24 本人指示: 矢印キーでシーンやキューを送るとき、再生位置（シークバー）が表示範囲の外へ出たら
   * タイムラインを横に送って追従する。以前は再生位置だけが画面外へ出て、帯は動かなかった。
   * 再生中も同じ（表示範囲の端を越えた時だけ送る＝利用者が手で横に送った直後に引き戻さない）。
   * つまみ・キュー・帯の伸縮・範囲選択のドラッグ中は追従しない。ラベル列は sticky で左に居座るので、
   * 見えている帯の幅は viewport の幅からラベル幅を引いたもの。 */
  function keepPlayheadInView() {
    if (!timeline || ui.collapsed || cueDrag || cueGroupDrag || blockResize || cueMarquee || seekingPanelCue) return;
    if (!els.viewport || !(els.viewport.clientWidth > 0)) return;
    const labelWidth = finite(getComputedStyle(root).getPropertyValue("--stage-timeline-label-width"), 156);
    const view = els.viewport.clientWidth - labelWidth;
    if (!(view > 40) || !(timelineWidth > view)) return;
    const x = pxFor(seekSeconds);
    const left = els.viewport.scrollLeft;
    const margin = Math.min(24, view * 0.05);
    if (x >= left + margin && x <= left + view - margin) return;
    // 前へ戻るときは右寄り（7割）に、先へ進むときは左寄り（3割）に置き、進行方向の先が見えるようにする
    const target = x < left + margin ? x - view * 0.7 : x - view * 0.3;
    els.viewport.scrollLeft = clamp(target, 0, Math.max(0, timelineWidth - view));
  }

  // timeupdate は低頻度でも、HTMLAudioElement.currentTime は再生中に読める。
  // 再生線と転換を毎フレームそろえ、照明キューの同期は従来のイベントに任せる。
  function stopAudioPlayheadAnimation() {
    if (!audioPlayheadFrame) return;
    window.cancelAnimationFrame(audioPlayheadFrame);
    audioPlayheadFrame = 0;
  }

  function animateAudioPlayhead() {
    audioPlayheadFrame = 0;
    if (timeline?.managed) return;
    const playingThisTimeline = timeline && els.audio && audioMatchesTimeline()
      && !els.audio.paused && !els.audio.ended;
    if (!playingThisTimeline) {
      updatePlayhead();
      return;
    }
    // 音源時刻から転換も毎フレーム更新し、停止中は進めない。
    syncTimelinePlaybackScene(els.audio.currentTime, { syncLights: false });
    updatePlayhead();
    audioPlayheadFrame = window.requestAnimationFrame(animateAudioPlayhead);
  }

  function startAudioPlayheadAnimation() {
    if (timeline?.managed) return;
    if (audioPlayheadFrame || !timeline || !els.audio || els.audio.paused || els.audio.ended
        || !audioMatchesTimeline()) return;
    audioPlayheadFrame = window.requestAnimationFrame(animateAudioPlayhead);
  }

  function renderLoopRange() {
    const hasRange = Boolean(timeline && ui.loopB > ui.loopA);
    els.loopRange.hidden = !hasRange;
    els.loopRange.classList.toggle("is-active", hasRange && ui.loop);
    if (!hasRange) return;
    const start = pxFor(ui.loopA);
    const end = pxFor(ui.loopB);
    els.loopRange.style.setProperty("--stage-timeline-loop-start-x", `${start}px`);
    els.loopRange.style.setProperty("--stage-timeline-loop-width", `${Math.max(2, end - start)}px`);
  }

  function renderTimelineCueTimingReview() {
    if (!timeline || !bridge.renderCueTimingReview) return;
    let review = document.getElementById("stage-timeline-cue-timing-review");
    if (!review) {
      review = document.createElement("div");
      review.id = "stage-timeline-cue-timing-review";
      review.style.paddingInline = "var(--gamma-gap)";
      review.style.flex = "0 0 auto";
      els.viewport.before(review);
    }
    bridge.renderCueTimingReview(review, ui.collapsed || rehearsal() ? [] : timeline.segments.map(segment => segment.sceneId));
  }
  window.addEventListener("stage-cue-timing-review-change", renderTimelineCueTimingReview);

  function renderTimeline() {
    // A seek can queue this redraw between the next pointerdown and pointerup.
    // WebKit then loses capture/click when clearLane removes the pressed cue.
    // Coalesce that redraw until the click, drag completion or cancellation.
    if (cuePointerOwner) { cueRedrawPending = true; return; }
    cueRedrawPending = false;
    closeTimelineLockMenu();
    const { project, choices } = timelineChoices();
    if (!project || !choices.length) return;
    if (!document.body.dataset.gammaRehearsalPending && document.body.dataset.gammaWorkspace !== "rehearsal" && window.STAGE_MUSIC_CUES.needsMigration(project) && musicMigrationAttempt !== project.id) {
      musicMigrationAttempt = project.id;
      void bridge.ensureMusicCueMigration?.().then(() => renderTimeline());
    }
    timeline = choices.find((choice) => choice.segments.some((segment) => segment.sceneId === project.activeSceneId))
      || choices[0];
    renderTimelineCueTimingReview();
    publishTimelineLightSchedule(project);
    const identity = `${project.id}:${timeline.source}:${timeline.sectionId}:${timeline.songId}`;
    if (renderedTimelineIdentity !== identity) {
      if (managedPlayback) pauseManagedPlayback();
      ui.loop = false; ui.loopA = 0; ui.loopB = 0;
      renderedTimelineIdentity = identity;
    }
    const section = currentSection(project);
    ui.unit = timeScope === "show" ? "time" : sectionTimelineUnit(section);
    buildTimeContext(project);
    timeline.sectionBoundaries = sectionBoundaryTransitions(project, section);
    timelineLeftInset = timeline.sectionBoundaries.incoming ? 40 : 0;
    seekSeconds = clamp(seekSeconds, 0, timeline.duration);
    refreshLockedTimelinePositions(project);

    syncSectionDurationControls(project);
    if (timeScope === "show") els.sectionDurationNumber.disabled = true;
    els.section.textContent = timeline.source === "show" ? tx("ショー全体") : timeline.sectionTitle;
    // セクション名の下に再生方式を重ねない。再生・時間設定の機能はそのまま残す。
    els.status.textContent = cueAddedFeedback?.text || "";
    els.status.hidden = !cueAddedFeedback;
    els.play.disabled = !timeline.segments.some((segment) => segment.sceneId) || timeline.managed && timingErrors.some(e => e.code !== "music-reference");
    const activeSegment = segmentAt(seekSeconds);
    const activeSegmentIndex = activeSegment
      ? timeline.segments.findIndex((segment) => segment.sceneId === activeSegment.sceneId) : -1;
    els.addScene.disabled = timeScope === "show" || typeof bridge.addTimelineSceneAfter !== "function" || !activeSegment;
    els.addTransition.disabled = timeScope === "show" || typeof bridge.addTimelineTransition !== "function"
      || activeSegmentIndex < 0 || activeSegmentIndex >= timeline.segments.length - 1;
    syncSplitButton();
    els.addAudio.hidden = !timeline.legacyAudioFallback;
    els.addAudio.disabled = timeScope === "show" || !timelineAudioTargetSceneId()
      || (typeof bridge.openTimelineAudioImportPicker !== "function"
        && typeof bridge.setTimelineSceneAudioTrack !== "function");
    els.addCueButtons.forEach((button) => {
      button.disabled = typeof bridge.addTimelineCue !== "function"
        || (!timeline.sectionId && !(button.dataset.stageTimelineAddCue === "light"
          && timeline.source === "show" && timeDomain?.byId.get(segmentAt(seekSeconds)?.sceneId)?.sectionId))
        || !timeline.segments.some((segment) => segment.sceneId);
    });
    els.bpm.value = String(Math.round(finite(timeline.track && timeline.track.countBpm, 120)));
    els.realTempo.textContent = effectiveTempo(timeline.track, localSecToCount(seekSeconds)).toFixed(1);
    els.volume.value = String(ui.volume);
    syncVolumeUi();
    applyAudioLevels(timeline.managed ? managedMediaAt(seekSeconds)?.clip.track.gainDb || 0 : timeline.gainDb);
    const hasLoopRange = ui.loopB > ui.loopA;
    els.loop.setAttribute("aria-pressed", String(ui.loop));
    els.loopA.setAttribute("aria-pressed", String(hasLoopRange));
    els.loopB.setAttribute("aria-pressed", String(hasLoopRange));
    const snapLabel = ui.grid === 1 ? "1" : ui.grid === 0.5 ? "1/2" : "1/4";
    els.grid.textContent = `${tx("スナップ")} ${snapLabel}`;
    // data-no-i18n のボタンなので、ツールチップもここで訳す（翻訳の一括処理は触らない）。
    els.grid.title = tx("スナップ単位");
    const labelWidth = finite(getComputedStyle(root).getPropertyValue("--stage-timeline-label-width"), 156);
    const available = Math.max(640, els.viewport.clientWidth - labelWidth);
    const baseWidth = ui.unit === "time"
      ? timeline.duration * 80
      : Math.max(1, localSecToCount(timeline.duration) - localSecToCount(0)) * 44;
    timelineWidth = Math.min(MAX_TIMELINE_WIDTH, Math.max(available, baseWidth * ui.zoom) + timelineLeftInset);
    els.surface.style.setProperty("--stage-timeline-width", `${timelineWidth}px`);
    renderLoopRange();
    els.rulerLabel.textContent = tx(ui.unit === "count" ? "カウント" : "タイムコード");
    els.unitToggle.textContent = tx(ui.unit === "count" ? "カウント式" : "時間式");
    els.unitToggle.closest(".stage-timeline-unit").hidden = !countTimelineEnabled;
    els.unitToggle.dataset.unit = ui.unit;
    els.unitToggle.setAttribute("aria-checked", String(ui.unit === "count"));
    els.unitToggle.disabled = timeScope === "show" || !section || typeof bridge.setSectionTimelineUnit !== "function";
    els.grid.hidden = !countTimelineEnabled;
    const showCountTempo = ui.unit === "count";
    [els.metronome, els.anchorHere, els.clearAnchors, els.bpmLabel, els.bpm, els.autoBpm,
      els.meter, els.markOne, els.realTempoReadout].forEach((control) => {
      control.hidden = !showCountTempo;
    });
    const countEditing = ui.unit === "count" && canEditCountSync();
    els.anchorHere.disabled = !countEditing;
    els.clearAnchors.disabled = !countEditing || !countSyncPayload(timeline.track).anchors.length;
    els.markOne.disabled = !countEditing;
    els.zoomOut.disabled = ui.zoom <= ZOOM_MIN + 1e-9;
    els.zoomIn.disabled = ui.zoom >= ZOOM_MAX - 1e-9;
    els.zoomOut.title = `${tx("縮小")} (${ui.zoom.toFixed(2)}×)`;
    els.zoomIn.title = `${tx("拡大")} (${ui.zoom.toFixed(2)}×)`;
    applyRowLayout();
    renderRuler();
    renderAnchorLane();
    fieldCuePresentations = timelineCuePresentations(project).filter(cue => Number.isFinite(cue.seconds) && !cue.sectionEnd && cue.lx?.enabled!==false);
    renderFeasibility(project);
    renderBlocks(project);
    renderManagedAudio();
    renderTimeOrigin();
    applyPendingTcSeek();
    publishVoxCues(project);
    updatePlayhead();
    if (typeof protectRehearsalTimeline === "function") protectRehearsalTimeline();
    saveUi();
  }

  /* セリフキューパネル（stage-vox-panel.js・2026-09-24 本人指示）へ、ショー全体のセリフキューを
   * セクションごとに渡す。いま出ているセクションは表示中のタイムラインをそのまま使い、
   * ほかのセクションは同じ組み方（振付の曲があればその1曲目、無ければシーンの長さ）で秒を出す。
   * 台本の行は各シーンのメモから引くので、キューのあるシーンのメモも一緒に渡す。
   * ★パネルは読むだけ。キューの形・保存データには触れない。 */
  let lastVoxProject = null;
  let lastVoxSnapshot = null;      // { sections, sceneNotes }。パネルとキュー詳細で同じものを使う
  let pendingTcSeek = null;
  let pendingVoxSeek = null;       // 別のセクションへ移ってから頭出しするキュー
  let voxSeekJustApplied = false;  // 直後のシーン切替で「シーンの頭」へ戻されないための印

  function voxSectionTimeline(project, section) {
    const id = section && section.id || null;
    if (timeline && (timeline.sectionId || null) === id) return timeline;
    const choices = formationTimelines(project, section);
    return choices[0] || fallbackTimeline(project, section);
  }

  function showVoxSections(project) {
    const rows = Array.isArray(project.scenes) ? project.scenes : [];
    const sections = new Map();
    rows.forEach((row) => {
      if (!row || row.kind !== "scene") return;
      const section = sectionForScene(project, row.id);
      const key = section && section.id || "";
      if (!sections.has(key)) sections.set(key, section);
    });
    const seen = new Set();
    const out = [];
    sections.forEach((section) => {
      const tl = voxSectionTimeline(project, section);
      if (!tl) return;
      const cues = timelineCuePresentations(project, tl)
        .filter((cue) => cue.cueType === "dialogue" && !seen.has(cue.id))
        .map((cue) => {
          seen.add(cue.id);
          return {
            id: cue.id,
            seconds: cue.originalSeconds ?? cue.seconds,
            timecodeText: timeDomain.config && timingErrors.length ? "—" : TD.timecodeText(TD.effectiveTimecode(timeDomain, (cue.originalSeconds ?? cue.seconds) + (TD.timelineOffset(timeDomain, tl).offset ?? (timeDomain.sections.get(tl.sectionId)?.start || 0)))),
            displayName: cue.displayName,
            rangeText: cue.rangeText,
            sceneId: cue.sceneId,
            sceneTitle: cue.sceneTitle,
            memo: typeof cue.memo === "string" ? cue.memo : "",
          };
        });
      if (cues.length) out.push({ sectionId: tl.sectionId || null, sectionTitle: tl.sectionTitle || "", cues });
    });
    return out;
  }

  function applyPendingVoxSeek(project) {
    if (!pendingVoxSeek || !timeline) return false;
    if (Date.now() > pendingVoxSeek.until) { pendingVoxSeek = null; return false; }
    const cue = timelineCues(project).find((item) => item.id === pendingVoxSeek.cueId);
    if (!cue) return false;
    pendingVoxSeek = null;
    voxSeekJustApplied = true;
    selectedCueId = cue.id;
    selectedCueIds = new Set([cue.id]);
    syncCueSelection();
    seekToSeconds(cue.seconds);
    return true;
  }

  function publishVoxCues(project) {
    lastVoxProject = project;
    if (!timeline || !project) return;
    applyPendingVoxSeek(project);
    const sections = showVoxSections(project);
    const wanted = new Set();
    sections.forEach((section) => section.cues.forEach((cue) => wanted.add(cue.sceneId)));
    const sceneNotes = {};
    (Array.isArray(project.scenes) ? project.scenes : []).forEach((row) => {
      if (row && row.kind === "scene" && wanted.has(row.id)) {
        sceneNotes[row.id] = typeof row.note === "string" ? row.note : "";
      }
    });
    // 話者の印（演者の色）。台本の話者名と演者名が同じときだけ使う。色は補助で、話者は名前の文字で確定する。
    const castColors = {};
    (Array.isArray(project.cast) ? project.cast : []).forEach((member) => {
      if (member && typeof member.name === "string" && member.name && typeof member.color === "string") {
        castColors[member.name] = member.color;
      }
    });
    /* 台本データ（セリフ編集画面・project.script）があれば、キューの文字はそこから引く。
     * 無いショーは従来どおりシーンメモの台本行から当てる（scriptByCue は null）。 */
    let scriptByCue = null;
    if (project.script && typeof project.script === "object" && Array.isArray(project.script.lines)) {
      const castById = new Map((Array.isArray(project.cast) ? project.cast : []).map((member) => [member.id, member]));
      scriptByCue = {};
      project.script.lines.forEach((line) => {
        if (!line || typeof line.cueId !== "string" || !line.cueId) return;
        const member = line.castId ? castById.get(line.castId) : null;
        scriptByCue[line.cueId] = {
          speaker: member ? member.name : (typeof line.speaker === "string" ? line.speaker : ""),
          text: typeof line.text === "string" ? line.text : "",
          color: member && typeof member.color === "string" ? member.color : null,
          castId: member ? member.id : null,
          lineId: line.id,
        };
      });
    }
    lastVoxSnapshot = { sections, sceneNotes, castColors, scriptByCue };
    window.dispatchEvent(new CustomEvent("stage-timeline-vox-cues", {
      detail: {
        currentSectionId: timeline.sectionId || null,
        sections,
        sceneNotes,
        castColors,
        scriptByCue,
        seconds: seekSeconds,
      },
    }));
  }

  // パネルが後から開いた・読み込まれたときに、今の一覧をもう一度もらう
  window.addEventListener("stage-vox-panel-request", () => {
    if (lastVoxProject) publishVoxCues(lastVoxProject);
    else renderTimeline();
  });

  /* パネルの行を押したら、タイムラインのキューを押したときと同じく
   * そのキューを選んで、その瞬間へ再生位置を移す。
   * 別のセクションのキューは、先にそのシーンを開いてタイムラインを切り替え、
   * 切り替わった一覧から同じキューを探して頭出しする（秒は切り替え後の組み方で取り直す）。 */
  let seekingPanelCue = false;
  window.addEventListener("stage-lx-panel-change", event => {
    if (event.detail?.showId === projectDocument()?.project?.id) renderTimeline();
  });
  window.addEventListener("stage-lx-panel-seek", event => {
    const detail = event.detail || {}, project = projectDocument()?.project;
    if (!project || detail.showId !== project.id || !timeline || !detail.lxId) return;
    const target = window.SHOSAI_CUE_SHEET.lightCueSeekTarget(project, detail.lxId, detail.design);
    if (!target || blockLightNavigation(target.sceneId,detail.lxId)) return;
    // A section timeline may need to switch first. Its clock is then taken from the new layout.
    if (timeline.source !== "show" && target.sectionId !== timeline.sectionId) openTimelineSceneById(target.sceneId);
    const seconds = target.seconds - (timeline.timeOffset || 0);
    selectedCueId = target.cueId;
    selectedCueIds = new Set(target.cueId ? [target.cueId] : []);
    syncCueSelection();
    seekingPanelCue = true;
    try {seekToSeconds(seconds);} finally {seekingPanelCue=false;}
    if (!ui.collapsed && els.viewport) {
      const labelWidth = finite(getComputedStyle(root).getPropertyValue("--stage-timeline-label-width"),156);
      const view = els.viewport.clientWidth - labelWidth;
      const left = clamp(pxFor(seekSeconds) - view * 0.4, 0, Math.max(0,timelineWidth-view));
      els.viewport.scrollTo({left,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    }
    event.preventDefault();
  });

  window.addEventListener("stage-vox-panel-seek", (event) => {
    const detail = event && event.detail || {};
    if (!timeline || typeof detail.cueId !== "string" || blockLightNavigation(detail.sceneId)) return;
    if ((detail.sectionId || null) === (timeline.sectionId || null)) {
      if (!Number.isFinite(detail.seconds)) return;
      selectedCueId = detail.cueId;
      selectedCueIds = new Set([detail.cueId]);
      syncCueSelection();
      seekToSeconds(detail.seconds);
      event.preventDefault();
      return;
    }
    if (typeof detail.sceneId !== "string" || !detail.sceneId) return;
    pendingVoxSeek = { cueId: detail.cueId, until: Date.now() + 3000 };
    openTimelineSceneById(detail.sceneId);
    // 開いた時点で描き直しが済んでいれば、ここで頭出しまで終える
    if (pendingVoxSeek && (detail.sectionId || null) === (timeline.sectionId || null) && lastVoxProject) {
      applyPendingVoxSeek(lastVoxProject);
    }
    event.preventDefault();
  });

  /* T-26（2026-09-18）: 「その秒へ飛ぶ」を1か所にまとめる。
   * 目盛りへの吸着は掛けない（呼ぶ側が既に正確な秒を持っている場合に使う）。 */
  function blockTimelineSeek(seconds) {
    const scene = timelineTransitionAt(seconds)?.target || segmentAt(seconds);
    const index = window.STAGE_LIGHT_SCHEDULE?.eventAt(timelineLightEvents,seconds);
    const event = timelineLightEvents[index];
    return scene && blockLightNavigation(scene.sceneId,event?.sceneId===scene.sceneId ? event.lxId : undefined);
  }
  function blockTimelineCue(cue) {
    const lxId = cue.lxId || cue.lx?.id;
    return lxId ? blockLightNavigation(cue.sceneId,lxId)
      : Number.isFinite(cue.seconds) && blockTimelineSeek(cue.seconds);
  }
  function seekToSeconds(seconds) {
    if(rehearsal()){rehearsal().seek(seconds);updatePlayhead();return;}
    if (!timeline) return;
    if (blockTimelineSeek(seconds)) return;
    seekSeconds = clamp(seconds, 0, timeline.duration);
    if (timeline.managed) {
      if (managedPlayback) { managedPlayback.seconds = seekSeconds; managedPlayback.at = performance.now(); }
      syncManagedAudio(seekSeconds, !!managedPlayback, true);
      syncSceneForSeek(); updatePlayhead(); return;
    }
    if (timeline?.managed) syncManagedAudio(seekSeconds, !!managedPlayback, true);
    else if (els.audio && audioMatchesTimeline()) els.audio.currentTime = seekSeconds;
    syncSceneForSeek();
    updatePlayhead();
  }

  /* 左右キーは現在位置に最も近い前後のキューへ移る。
     「全部」はライト・音楽・セリフを時刻順に一列にし、個別の選択時はその種類だけをたどる。
     再生状態は変えず、キューを選んで再生位置だけを合わせる。 */
  function stepNearestTimelineCue(direction, cueType = "all", focus = true) {
    const documentValue = projectDocument();
    if (!timeline || !documentValue || !documentValue.project) return false;
    const all = timelineCuePresentations(documentValue.project)
      .filter((cue) => Number.isFinite(cue.seconds) && cue.lx?.enabled!==false && (cueType === "all" || cue.cueType === cueType));
    if (!all.length) return false;
    const epsilon = 1e-6;
    const next = direction < 0
      ? [...all].reverse().find((cue) => cue.seconds < seekSeconds - epsilon)
      : all.find((cue) => cue.seconds > seekSeconds + epsilon);
    if (!next) return false;
    if (blockTimelineCue(next)) return true;
    selectedCueId = next.id;
    selectedCueIds = new Set([next.id]);
    syncCueSelection();
    seekToSeconds(next.seconds);
    const button = els.surface.querySelector(`.stage-timeline-cue[data-cue-id="${CSS.escape(next.id)}"]`);
    if (button && focus) button.focus({ preventScroll: true });
    return true;
  }

  /* 環境設定「左右キーはセリフキューだけ」（2026-09-24）: セリフキューパネルの手送りと同じ並び
   * （ショー全体・セクション順）で、いまの再生位置の直前／直後のセリフキューへ移る。
   * 別のセクションなら、パネルと同じ経路でセクションを切り替えてから頭出しする。 */
  function stepVoxFromPlayhead(direction) {
    if (!timeline) return false;
    const entries = voxDetailEntries();
    if (!entries.length) return false;
    const sectionId = timeline.sectionId || null;
    const epsilon = 1e-3;
    const inSection = entries.map((entry, index) => ({ entry, index }))
      .filter((item) => (item.entry.sectionId || null) === sectionId);
    let target = null;
    if (inSection.length) {
      if (direction < 0) {
        const before = [...inSection].reverse().find((item) => item.entry.seconds < seekSeconds - epsilon);
        target = before ? before.entry : entries[inSection[0].index - 1] || null;
      } else {
        const after = inSection.find((item) => item.entry.seconds > seekSeconds + epsilon);
        target = after ? after.entry : entries[inSection[inSection.length - 1].index + 1] || null;
      }
    } else {
      // このセクションにセリフキューが無い: セクションの並びで前後の最寄りへ
      const order = voxSectionOrder();
      const here = order.indexOf(sectionId);
      const pick = (list) => list.find((entry) => order.indexOf(entry.sectionId || null) > here);
      target = direction < 0
        ? [...entries].reverse().find((entry) => order.indexOf(entry.sectionId || null) < here) || null
        : pick(entries) || null;
    }
    if (!target) return false;
    window.dispatchEvent(new CustomEvent("stage-vox-panel-seek", {
      cancelable: true,
      detail: { sectionId: target.sectionId, sceneId: target.sceneId, cueId: target.id, seconds: target.seconds },
    }));
    return true;
  }

  // セクションの並び（シーン一覧の上から）。セリフキューが無いセクションの前後を決めるのに使う
  function voxSectionOrder() {
    const rows = lastVoxProject && Array.isArray(lastVoxProject.scenes) ? lastVoxProject.scenes : [];
    const order = [];
    rows.forEach((row) => {
      if (!row || row.kind !== "scene") return;
      const section = sectionForScene(lastVoxProject, row.id);
      const id = section && section.id || null;
      if (!order.includes(id)) order.push(id);
    });
    return order;
  }

  window.addEventListener("stage-timeline-cue-step", (event) => {
    const detail = event && event.detail || {};
    const direction = Number(detail.direction);
    if (!direction) return;
    const moved = ui.cueStepTarget === "dialogue"
      ? stepVoxFromPlayhead(direction)
      : stepNearestTimelineCue(direction, ui.cueStepTarget);
    if (moved) event.preventDefault();
  });

  function seekFromPointer(event) {
    if (!timeline) return;
    const rect = els.ruler.getBoundingClientRect();
    const rawSeconds = (event.clientX - rect.left - timelineLeftInset) * secondsPerPixel();
    seekToSeconds(snappedSeconds(rawSeconds));
  }

  window.addEventListener("stage-alternatives-stop", () => {
    pauseManagedPlayback();
    pauseSilentPlayback();
    if (els.audio) els.audio.pause();
  });

  async function toggleTimelinePlayback() {
    if (document.documentElement.dataset.gammaEdition === "lite") return;
    if(rehearsal()){rehearsal().go();return;}
    if (!timeline || els.play.disabled) return;
    if (timeline.managed) { if (managedPlayback) { pauseManagedPlayback(); updatePlayhead(); } else await startManagedPlayback(); return; }
    if (silentPlayback) {
      pauseSilentPlayback();
      return;
    }
    if (!timeline.trackId) {
      startSilentPlayback();
      return;
    }
    if (!els.audio || !els.musicToggle) return;
    if (audioMatchesTimeline() && !els.audio.paused) {
      els.audio.pause();
      return;
    }
    const requestedTimeline = timeline;
    const requestedSceneId = activeStageSceneId();
    await ensureAudioGainGraph();
    // 音量処理の準備を待つ間にシーンや曲が変わったら、古い再生指示を実行しない。
    if (document.documentElement.dataset.gammaEdition === "lite"
        || timeline !== requestedTimeline || activeStageSceneId() !== requestedSceneId) return;
    const target = timeline.segments.find((segment) => seekSeconds >= segment.start && seekSeconds < segment.end && segment.sceneId)
      || timeline.segments.find((segment) => segment.sceneId);
    if (!target) return;
    // 一時停止位置が転換内なら、その途中の姿勢から再開する。
    syncTimelinePlaybackScene(seekSeconds);
    pendingSeek = seekSeconds;
    if (typeof bridge.activateTimelineAudio === "function") {
      syncTimelineAudioAt(pendingSeek, { play: true });
      pendingSeek = null;
      return;
    }
    if (els.audio.readyState >= 1 && audioMatchesTimeline()) {
      els.audio.currentTime = clamp(pendingSeek, 0, Number.isFinite(els.audio.duration) ? els.audio.duration : timeline.duration);
      pendingSeek = null;
    }
    els.musicToggle.click();
  }

  function moveToSegment(direction) {
    if (!timeline || !timeline.segments.length) return;
    const activeIndex = timeline.segments.findIndex((segment) =>
      seekSeconds >= segment.start - 1e-6 && seekSeconds < segment.end - 1e-6);
    const nextIndex = clamp((activeIndex < 0 ? 0 : activeIndex) + direction, 0, timeline.segments.length - 1);
    const target = timeline.segments[nextIndex];
    if (blockTimelineSeek(target.start)) return;
    if (timeline.managed) { seekToSeconds(target.start); renderTimeline(); return; }
    seekSeconds = target.start;
    if (target.sceneId) openTimelineSceneById(target.sceneId);
    if (!syncTimelineAudioAt(seekSeconds) && els.audio && audioMatchesTimeline()) els.audio.currentTime = seekSeconds;
    reanchorSilentPlayback();
    updatePlayhead();
    renderTimeline();
  }

  let cueAddedFeedback=null,cueAddedTimer=0;
  function cueAddedNotice(text,id=null){
    cueAddedFeedback={text,id,until:Date.now()+1400};
    els.status.textContent=text;els.status.hidden=false;
    clearTimeout(cueAddedTimer);cueAddedTimer=setTimeout(()=>{
      cueAddedFeedback=null;els.status.hidden=true;
      root.querySelectorAll('.stage-timeline-cue.is-just-added').forEach(button=>button.classList.remove('is-just-added'));
    },1400);
  }
  function addCueAtPlayhead(type) {
    if(type === "light") {openLightPlacementPicker();return;}
    if (!CUE_TYPES.includes(type) || typeof bridge.addTimelineCue !== "function") return;
    const segment = timeline && segmentAt(seekSeconds);
    const showCue = type === "light" && timeline?.source === "show";
    const sectionId = showCue ? timeDomain?.byId.get(segment?.sceneId)?.sectionId : timeline?.sectionId;
    if (!timeline || !sectionId || !segment) {cueAddedNotice(tx("キューを追加するシーンを選んでください"));return;}
    const seconds = clamp(seekSeconds, 0, timeline.duration)
      - (showCue ? timeDomain.sections.get(sectionId)?.start || 0 : 0);
    const cue = bridge.addTimelineCue(type, sectionId, seconds);
    if (!cue) {cueAddedNotice(tx("キューを追加できません。編集できるシーンを選んでください"));return;}
    selectedCueId = cue.id;selectedCueIds=new Set([cue.id]);
    cueAddedNotice(cueTypeLabel(type)+tx("を追加しました"),cue.id);
    renderTimeline();keepPlayheadInView();
  }

  function lightPlacementTarget(seconds = seekSeconds) {
    const segment=timeline && segmentAt(seconds);
    const sectionId=timeline?.source==="show" ? timeDomain?.byId.get(segment?.sceneId)?.sectionId : timeline?.sectionId;
    if(!segment || !sectionId) return null;
    return {sectionId,atSeconds:seconds-(timeline.source==="show" ? timeDomain.sections.get(sectionId)?.start||0 : 0),
      ...(timeline.songId ? {timelineId:timeline.songId}:{} )};
  }
  async function placeExistingLightCue(lxId,target,onConfirmation) {
    if(!target)return false;
    try {
      const result=await window.GAMMA_WORKSPACE.placeLightCue({lxId,...target});
      if (result?.moveConfirmation) {
        if (onConfirmation) onConfirmation(result.moveConfirmation);
        else cueAddedNotice(tx("ほかの案では中身が違います"));
        return false;
      }
      if(!result?.persisted)throw Error(result?.error || tx("配置できませんでした"));
      window.dispatchEvent(new Event("stage-timeline-cues-change"));
      const mark=projectDocument()?.project?.cues?.find(c=>c.lxId===lxId);
      if(mark){selectedCueId=mark.id;selectedCueIds=new Set([mark.id]);cueAddedNotice(tx("LXキューを配置しました"),mark.id);}
      renderTimeline();return true;
    } catch(error) {cueAddedNotice(error.message);return false;}
  }
  function openLightPlacementPicker() {
    const target=lightPlacementTarget();if(!target){cueAddedNotice(tx("キューを配置するシーンを選んでください"));return;}
    const design=window.GAMMA_WORKSPACE.lightCuePlacementChoices();
    const backdrop=document.createElement("div");backdrop.className="stage-modal-backdrop";
    const modal=document.createElement("div");modal.className="stage-modal stage-lx-placement-modal";
    modal.id="stage-lx-placement-modal";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");
    modal.setAttribute("aria-label",tx("配置するLXキューを選ぶ"));
    const head=document.createElement("header");head.className="stage-modal-head";
    const title=document.createElement("h2");title.textContent=tx("配置するLXキューを選ぶ");
    const close=document.createElement("button");close.type="button";close.className="stage-modal-close";close.textContent="×";close.setAttribute("aria-label",tx("閉じる"));
    const body=document.createElement("div");body.className="stage-modal-body";
    let release;const finish=()=>{release?.();modal.remove();backdrop.remove();};
    close.onclick=finish;backdrop.onclick=finish;head.append(title,close);modal.append(head,body);
    const project=projectDocument().project, domain=TD.resolve(project);
    const filter=document.createElement("select");filter.className="stage-text-input";
    filter.setAttribute("aria-label",tx("セクション"));
    for(const entry of [{id:"all",title:tx("すべて")},...project.scenes.filter(s=>s.kind==="section")]) {
      const option=document.createElement("option");option.value=entry.id;option.textContent=entry.title;filter.append(option);
    }
    filter.value=target.sectionId;const choices=document.createElement("div");body.append(filter,choices);
    const renderChoices=()=>{
      choices.replaceChildren();
      const entries=(design?.scenes||[]).flatMap(scene=>(scene.lxq||[]).map(q=>({scene,q})));
      const labels=window.SHOSAI_CUE_SHEET.lightCueDisplayMap(design,window.SHOSAI_CUE_SHEET.cueNamingOf(project),project);
      entries.sort((a,b)=>(design.scenes.indexOf(a.scene)-design.scenes.indexOf(b.scene)) || finite(a.q.seq,0)-finite(b.q.seq,0));
      for(const {scene,q} of entries) {
        if(filter.value!=="all" && domain.byId.get(scene.id)?.sectionId!==filter.value)continue;
        const mark=(project.cues||[]).find(c=>c.lxId===q.id),pos=mark && TD.cuePosition(domain,mark);
        const status=Number.isFinite(pos?.seconds) ? TD.timecodeText(TD.effectiveTimecode(domain,pos.seconds)) : tx("時刻未指定");
        const button=document.createElement("button");button.type="button";button.className="stage-lx-placement-choice";
        button.dataset.lxId=q.id;button.disabled=Boolean(mark?.locked);
        button.textContent=(labels.get(q.id)||"Q?")+" · "+(q.name||scene.name)+" · "+status+(q.enabled===false?" · "+tx("無効"):"");
        const place = async confirmed => {
          choices.querySelector("[data-cue-move-confirmation]")?.remove();
          button.disabled = true;
          if (await placeExistingLightCue(q.id, { ...target, confirmed }, confirmation => {
            showCueMoveConfirmation(button, confirmation, project, place);
          })) finish();
          else button.disabled = false;
        };
        button.onclick = () => place();
        choices.append(button);
      }
      if(!choices.children.length){const hint=document.createElement("p");hint.textContent=tx("照明デザインでLXキューを作ってください");choices.append(hint);}
    };
    filter.onchange=renderChoices;renderChoices();
    document.body.append(backdrop,modal);release=window.GAMMA_UI.containDialog(modal,{returnFocus:els.addCueButtons.find(b=>b.dataset.stageTimelineAddCue==="light"),onCancel:finish});close.focus();
  }
  const lightDropLane = els.cueLanes.light;
  const lxDropPreview = document.createElement("span");
  lxDropPreview.className = "stage-timeline-lx-drop-preview"; lxDropPreview.hidden = true;
  lxDropPreview.setAttribute("aria-hidden", "true"); lightDropLane.append(lxDropPreview);
  const isLxTransfer = event => Array.from(event.dataTransfer?.types || []).includes("application/x-stage-sketch-lx-cue");
  function clearLxDropFeedback() {
    lightDropLane.classList.remove("is-lx-drop-target"); lxDropPreview.hidden = true;
    document.body.classList.remove("is-timeline-lx-drop");
  }
  function lxDropSeconds(event) {
    const rect = els.ruler.getBoundingClientRect();
    return snappedSeconds(clamp((event.clientX - rect.left - timelineLeftInset) * secondsPerPixel(), 0, timeline.duration));
  }
  els.surface.addEventListener("dragover", event => {
    if (!timeline || !isLxTransfer(event)) return;
    lightDropLane.classList.add("is-lx-drop-target");
    document.body.classList.add("is-timeline-lx-drop");
    if (lxDropPreview.parentElement !== lightDropLane) lightDropLane.append(lxDropPreview);
    const valid = Boolean(event.target.closest?.(".stage-timeline-row-content") === lightDropLane);
    event.dataTransfer.dropEffect = valid ? "move" : "none";
    const seconds = lxDropSeconds(event);
    lxDropPreview.textContent = `LX · ${labelPosition(seconds)}${valid ? "" : " · " + tx("LXレーンに置く")}`;
    lxDropPreview.style.left = `${clamp(pxFor(seconds), 0, Math.max(0, timelineWidth - 220))}px`;
    lxDropPreview.hidden = false;
    if (valid) event.preventDefault();
  });
  els.surface.addEventListener("dragleave", event => {
    if (!event.relatedTarget || !els.surface.contains(event.relatedTarget)) clearLxDropFeedback();
  });
  // Drop outside the LX lane is a no-op, as before; clean feedback even there.
  document.addEventListener("drop", clearLxDropFeedback);
  document.addEventListener("dragend", clearLxDropFeedback);
  // HTML dragend belongs to the source document, including the embedded editor.
  // Only observe the lifecycle; the lighting editor's controls stay unchanged.
  const lxSourceFrame = document.getElementById("gamma-light-frame");
  function observeLxDragEnd() {
    lxSourceFrame?.contentDocument?.addEventListener("dragend", clearLxDropFeedback);
  }
  lxSourceFrame?.addEventListener("load", observeLxDragEnd); observeLxDragEnd();

  window.addEventListener("blur", () => { clearLxDropFeedback(); clearCueDropFeedback(); });
  lightDropLane.addEventListener("drop", async event => {
    clearLxDropFeedback();
    const raw = event.dataTransfer?.getData("application/x-stage-sketch-lx-cue"); if (!raw || !timeline) return;
    event.preventDefault();
    try {
      const payload = JSON.parse(raw), project = projectDocument().project;
      if (payload.showId !== project.id) return;
      await placeExistingLightCue(payload.lxId, lightPlacementTarget(lxDropSeconds(event)));
    } catch (error) { cueAddedNotice(error.message); }
  });

  function addSceneAtPlayhead() {
    if (!timeline || typeof bridge.addTimelineSceneAfter !== "function") return false;
    const segment = segmentAt(seekSeconds);
    if (!segment || !segment.sceneId) return false;
    const scene = bridge.addTimelineSceneAfter(segment.sceneId);
    if (!scene) return false;
    renderTimeline();
    return true;
  }

  function addTransitionAtPlayhead() {
    if (!timeline || typeof bridge.addTimelineTransition !== "function") return false;
    const segment = segmentAt(seekSeconds);
    const index = segment ? timeline.segments.findIndex((candidate) => candidate.sceneId === segment.sceneId) : -1;
    if (!segment || !segment.sceneId || index < 0 || index >= timeline.segments.length - 1) return false;
    const added = bridge.addTimelineTransition(segment.sceneId);
    if (!added) return false;
    renderTimeline();
    return true;
  }

  function splitSceneAtPlayhead() {
    if (els.split.getAttribute("aria-disabled") === "true") return false;
    if (!timeline || !timeline.sectionId || typeof bridge.splitTimelineScene !== "function") return false;
    const segment = segmentAt(seekSeconds);
    if (!segment || !segment.sceneId) return false;
    const sceneEnd = Number.isFinite(segment.sceneEnd) ? segment.sceneEnd : segment.end;
    const span = sceneEnd - segment.start;
    const ratio = span > 0 ? (seekSeconds - segment.start) / span : 0;
    // 端では新しいシーンを作らず、既存の追加操作と同じく何もしない。
    if (ratio <= 0.05 || ratio >= 0.95) return false;
    const split = bridge.splitTimelineScene(segment.sceneId, {
      sectionId: timeline.sectionId, ratio,
      onRejected: (reason) => {
        if (reason === "short-duration") {
          timingMessage([...timingErrors.map((error) => TD.errorText(error, tx)),
            tx("分割できません。別案も含め「見せる時間」を0.2秒以上にしてください。")].join(" "));
        }
      },
    });
    if (!split) return false;
    renderTimeline();
    return true;
  }

  function showCueMoveConfirmation(anchor, confirmation, project, retry) {
    anchor.parentElement.querySelector(":scope > [data-cue-move-confirmation]")?.remove();
    const row = document.createElement("div");
    row.dataset.cueMoveConfirmation = "";
    const message = document.createElement("p");
    message.setAttribute("role", "status");
    message.textContent = tx("ほかの案では中身が違います");
    const scene = timelineSceneNumberMap(project.scenes).get(confirmation.sceneId);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stage-minor-action";
    button.textContent = tx("全案で {scene} へ移す").replace("{scene}", scene);
    button.onclick = () => retry(confirmation.token);
    row.append(message, button);
    anchor.after(row);
    button.focus({ preventScroll: true });
  }

  async function saveCueDetails(confirmed) {
    if (!cueDetailId || typeof bridge.updateTimelineCue !== "function") return false;
    const id = cueDetailId;
    const input = document.getElementById("stage-timecode-cue-position");
    const requestedTime = input?.value;
    els.cueDetailModal.querySelector("[data-cue-move-confirmation]")?.remove();
    const requestConfirmation = result => {
      if (!result?.moveConfirmation) return false;
      if (cueDetailId === id && input?.value === requestedTime)
        showCueMoveConfirmation(input.closest("dl"), result.moveConfirmation, projectDocument().project, saveCueDetails);
      return true;
    };
    const musicSelect = document.getElementById("stage-music-cue-track");
    if (!document.getElementById("stage-music-cue-audio")?.hidden && musicSelect) {
      const project = projectDocument().project, previous = window.STAGE_MUSIC_CUES.binding(project, cueDetailId);
      const trackId = musicSelect.value;
      const mediaInSeconds = Number(document.getElementById("stage-music-cue-in").value);
      const gainDb = Number(document.getElementById("stage-music-cue-gain").value);
      const track = project.audioTracks.find(t => t.id === trackId);
      if (trackId && (!Number.isFinite(mediaInSeconds) || mediaInSeconds < 0 || track?.durationSeconds && mediaInSeconds >= track.durationSeconds)) return false;
      const audio = trackId ? {trackId,mediaInSeconds,gainDb,mediaOutSeconds:previous?.trackId === trackId ? previous.mediaOutSeconds : null} : null;
      const position=document.getElementById("stage-timecode-cue-position");
      const patch={memo:els.cueDetailNote.value, confirmed};
      if(position && !position.hidden){const value=TD.parseClock(position.value,{signed:!timeDomain.config});patch.showSeconds=value===null?null:TD.fromEffectiveTimecode(timeDomain,value);}
      const saved = await bridge.saveMusicCueAudio(id, audio, patch);
      if (requestConfirmation(saved) || cueDetailId !== id) return false;
      if (!saved) {
        const status = document.getElementById("stage-music-cue-status");
        if (status) { status.hidden = false; status.textContent = tx("音源を保存できませんでした。原本は保持しています。"); }
        return false;
      }
      closeCueDetails({focus:false}); renderTimeline(); return true;
    }
    let updated;
    if (input && !input.hidden) {
      const parsed = TD.parseClock(input.value, { signed: !timeDomain.config });
      const seconds = parsed === null ? null : TD.fromEffectiveTimecode(timeDomain, parsed);
      if (seconds !== null) updated = bridge.updateTimecodeCue(id, seconds, els.cueDetailNote.value, confirmed);
      if (requestConfirmation(updated)) return false;
      if (!updated) { input.setCustomValidity(tx("このセクション内の時刻を入力してください。固定キューは動かせません。")); input.reportValidity(); return false; }
    } else updated = bridge.updateTimelineCue(cueDetailId, { memo: els.cueDetailNote.value });
    if (!updated) return false;
    closeCueDetails({ focus: false });
    renderTimeline();
    const selected = document.querySelector(`.stage-timeline-cue[data-cue-id="${CSS.escape(updated.id)}"]`);
    if (selected) selected.focus({ preventScroll: true });
    return true;
  }

  function deleteCueFromDetails() {
    if (!cueDetailId) return false;
    selectedCueId = cueDetailId;
    closeCueDetails({ focus: false });
    return removeSelectedCue();
  }

  function removeSelectedCue() {
    /* T-5: まとめて選んでいるなら、まとめて消す。1件だけ消えると
       「3つ選んだのに1つしか消えない」という分かりにくい結果になる。 */
    if (selectedCueIds.size > 1 && typeof bridge.removeTimelineCues === "function") {
      const removed = bridge.removeTimelineCues([...selectedCueIds]);
      if (!removed) return false;
      if (cueDetailId && selectedCueIds.has(cueDetailId)) closeCueDetails({ focus: false });
      selectedCueIds = new Set();
      selectedCueId = null;
      renderTimeline();
      return true;
    }
    if (!selectedCueId || typeof bridge.removeTimelineCue !== "function") return false;
    const removed = bridge.removeTimelineCue(selectedCueId);
    if (!removed) return false;
    if (cueDetailId === selectedCueId) closeCueDetails({ focus: false });
    selectedCueId = null;
    renderTimeline();
    return true;
  }

  function beginTimelineResize(event, element = els.resize) {
    if (event.button !== 0) return;
    fitRowsOnResize = false;
    timelineResize = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: ui.height,
      collapsed: ui.collapsed,
      revealHeight: ui.collapsed ? timelineResizeHandleHeight() : null,
      el: element,
    };
    element.setPointerCapture(event.pointerId);
    document.body.classList.add("is-timeline-resizing");
    event.preventDefault();
  }

  function continueTimelineResize(event) {
    if (!timelineResize || event.pointerId !== timelineResize.pointerId) return;
    if (timelineResize.collapsed) {
      const handleHeight = timelineResizeHandleHeight();
      const maximum = Math.min(timelineResize.startHeight, maxTimelineHeight());
      const visibleHeight = clamp(handleHeight + timelineResize.startY - event.clientY, handleHeight, maximum);
      timelineResize.revealHeight = visibleHeight;
      panel.style.setProperty("--stage-timeline-reveal-height", `${visibleHeight}px`);
      syncGripBottom();
      event.preventDefault();
      return;
    }
    const wanted = timelineResize.startHeight + timelineResize.startY - event.clientY;
    applyTimelineHeight(wanted);
    /* 下限より下へ引いた量を覚える。離した時点で COLLAPSE_PULL を超えていれば畳む。
       途中で引き上げ直せば 0 に戻る＝畳まない。 */
    timelineResize.overPull = Math.max(0, MIN_HEIGHT - wanted);
    document.body.classList.toggle("is-timeline-will-collapse",
      timelineResize.overPull >= COLLAPSE_PULL);
  }

  function endTimelineResize(event) {
    if (!timelineResize || event.pointerId !== timelineResize.pointerId) return;
    const resizing = timelineResize;
    timelineResize = null;
    if (resizing.collapsed) {
      const handleHeight = timelineResizeHandleHeight();
      const pulled = resizing.startY - event.clientY;
      if (event.type === "pointerup" && pulled >= 3) {
        const visibleHeight = clamp(
          handleHeight + pulled,
          handleHeight,
          Math.min(resizing.startHeight, maxTimelineHeight()),
        );
        panel.style.setProperty("--stage-timeline-reveal-height", `${visibleHeight}px`);
        applyTimelineHeight(visibleHeight, { save: false });
        panel.getBoundingClientRect();
        document.body.classList.remove("is-timeline-resizing");
        setTimelineCollapsed(false, { save: true });
        renderTimeline();
        return;
      }
      panel.style.setProperty("--stage-timeline-reveal-height", `${handleHeight}px`);
      document.body.classList.remove("is-timeline-resizing");
      syncGripBottom();
      return;
    }
    document.body.classList.remove("is-timeline-resizing");
    document.body.classList.remove("is-timeline-will-collapse");
    // 下限に着いたあと、さらに引き下げて離した＝しまう合図
    if (event.type === "pointerup" && (resizing.overPull || 0) >= COLLAPSE_PULL) {
      applyTimelineHeight(resizing.startHeight, { save: true });   // 次に開くときの高さは保つ
      setTimelineCollapsed(true, { save: true });
      return;
    }
    applyTimelineHeight(ui.height, { save: true });
    renderTimeline();
  }

  function beginDurationScrub(event) {
    if (event.button !== 0 || els.sectionDurationNumber.disabled) return;
    const value = normalizedSectionDuration(els.sectionDurationNumber.value);
    if (value === null) return;
    durationScrub = { pointerId: event.pointerId, startX: event.clientX, startValue: value, moved: false };
    els.sectionDurationNumber.setPointerCapture(event.pointerId);
    els.sectionDurationNumber.focus({ preventScroll: true });
  }

  function continueDurationScrub(event) {
    if (!durationScrub || event.pointerId !== durationScrub.pointerId) return;
    const pixels = event.clientX - durationScrub.startX;
    if (!durationScrub.moved && Math.abs(pixels) < 3) return;
    durationScrub.moved = true;
    els.sectionDurationNumber.classList.add("is-scrubbing");
    const step = event.shiftKey ? 10 : 1;
    const seconds = Math.max(0.1, durationScrub.startValue + Math.trunc(pixels / 3) * step);
    // 掴んでいる間は欄にフォーカスがあるので、表示はここで入れる（上の書き戻し停止の対）
    els.sectionDurationNumber.value = String(seconds);
    writeCurrentSectionDuration(seconds, { render: true });
    event.preventDefault();
  }

  function endDurationScrub(event) {
    if (!durationScrub || event.pointerId !== durationScrub.pointerId) return;
    const moved = durationScrub.moved;
    durationScrub = null;
    els.sectionDurationNumber.classList.remove("is-scrubbing");
    if (moved) finishSectionDurationEdit(els.sectionDurationNumber.value, event.type === "pointerup");
  }

  function beginBlockResize(event, descriptor) {
    if (event.button !== undefined && event.button !== 0) return;
    if (!timelineContentCanResize() || !descriptor || !descriptor.sceneId) return;
    if (rippleHitsLockedTime(descriptor.boundarySeconds)) return;
    const documentValue = projectDocument();
    const project = documentValue && documentValue.project;
    const section = project && (project.scenes || []).find((row) => row.kind === "section" && row.id === timeline.sectionId);
    const scene = project && (project.scenes || []).find((row) => row.kind === "scene" && row.id === descriptor.sceneId);
    if (!section || !scene) return;
    const baseDuration = derivedSectionDuration(project, section);
    const sectionDuration = sectionDurationSeconds(project, section);
    const scale = sectionDuration / Math.max(0.1, baseDuration);
    const startRawDuration = descriptor.pointAnchor ? 0 : rehearsalPartSeconds(scene, descriptor.part);
    const startDisplayedDuration = startRawDuration * scale;
    if (!(scale > 0) || (!descriptor.pointAnchor && !(startDisplayedDuration > 0))) return;
    if (silentPlayback) pauseSilentPlayback({ update: false });
    if (els.audio && !els.audio.paused) els.audio.pause();
    const indicator = document.createElement("output");
    indicator.className = "stage-timeline-resize-delta";
    indicator.setAttribute("aria-live", "off");
    indicator.hidden = true;
    document.body.append(indicator);
    blockResize = {
      pointerId: event.pointerId,
      descriptor,
      startX: event.clientX,
      startRawDuration,
      startHoldRawDuration: rehearsalPartSeconds(scene, "hold"),
      startDisplayedDuration,
      startSectionDuration: sectionDuration,
      scale,
      startSeekSeconds: seekSeconds,
      startLoopA: ui.loopA,
      startLoopB: ui.loopB,
      moved: false,
      checkpointed: false,
      deltaSeconds: 0,
      preserveTransitionEnd: descriptor.pointAnchor === "start",
      indicator,
    };
    try { els.viewport.setPointerCapture(event.pointerId); } catch (_) { /* 捕捉できなくても終端を拾う */ }
    document.body.classList.add("is-timeline-block-resizing");
    event.preventDefault();
    event.stopPropagation();
  }

  function resizeDeltaFromPointer(event) {
    if (!blockResize || !timeline) return 0;
    const pointerDelta = (event.clientX - blockResize.startX) * secondsPerPixel();
    const snappedBoundary = snappedSeconds(blockResize.descriptor.boundarySeconds + pointerDelta);
    const directed = blockResize.descriptor.pointAnchor === "start" ? -pointerDelta : pointerDelta;
    const snapped = snappedSeconds(blockResize.descriptor.boundarySeconds + directed);
    const requested = Math.round((snapped - blockResize.descriptor.boundarySeconds) * 10) / 10;
    if (blockResize.descriptor.pointAnchor) {
      const maximum = Math.max(0, blockResize.startHoldRawDuration - 0.1) * blockResize.scale;
      return Math.max(0, Math.min(maximum, requested));
    }
    const minimum = 0.1 - blockResize.startRawDuration;
    return Math.max(minimum * blockResize.scale, requested);
  }

  function blockResizeValues(deltaSeconds) {
    // 0秒は開始時だけ許す。ドラッグで作る転換は保存単位の最小0.1秒からにする。
    const minimum = 0.1;
    const raw = Math.max(minimum, Math.round((blockResize.startRawDuration
      + deltaSeconds / blockResize.scale) * 10) / 10);
    const appliedDelta = Math.round((raw - blockResize.startRawDuration) * blockResize.scale * 10) / 10;
    return {
      rawDuration: raw,
      sectionDuration: Math.max(0.1, Math.round((blockResize.startSectionDuration
        + (blockResize.preserveTransitionEnd ? 0 : appliedDelta)) * 10) / 10),
      deltaSeconds: appliedDelta,
    };
  }

  function updateBlockResizeIndicator(event, deltaSeconds) {
    if (!blockResize || !blockResize.indicator) return;
    const sign = deltaSeconds >= 0 ? "+" : "−";
    blockResize.indicator.textContent = `${sign}${Math.abs(deltaSeconds).toFixed(1)}${tx("秒")}`;
    blockResize.indicator.style.left = `${event.clientX}px`;
    blockResize.indicator.style.top = `${event.clientY}px`;
    blockResize.indicator.hidden = false;
  }

  function continueBlockResize(event) {
    if (!blockResize || event.pointerId !== blockResize.pointerId) return;
    const movedPixels = event.clientX - blockResize.startX;
    if (!blockResize.moved && Math.abs(movedPixels) < 3) return;
    blockResize.moved = true;
    const next = blockResizeValues(resizeDeltaFromPointer(event));
    updateBlockResizeIndicator(event, next.deltaSeconds);
    if (Math.abs(next.deltaSeconds - blockResize.deltaSeconds) < 1e-9 && blockResize.checkpointed) return;
    const applied = bridge.setTimelineScenePartDuration(
      timeline.sectionId,
      blockResize.descriptor.sceneId,
      blockResize.descriptor.part,
      next.rawDuration,
      next.sectionDuration,
      { checkpoint: !blockResize.checkpointed, preserveTransitionEnd: blockResize.preserveTransitionEnd },
    );
    if (!applied) return;
    blockResize.checkpointed = true;
    blockResize.deltaSeconds = next.deltaSeconds;
    renderTimeline();
    event.preventDefault();
  }

  function endBlockResize(event) {
    if (!blockResize || event.pointerId !== blockResize.pointerId) return;
    const resizing = blockResize;
    blockResize = null;
    document.body.classList.remove("is-timeline-block-resizing");
    if (resizing.indicator) resizing.indicator.remove();
    try { els.viewport.releasePointerCapture(event.pointerId); } catch (_) { /* 既に解放済み */ }
    if (!resizing.moved || !resizing.checkpointed) return;
    bridge.setTimelineScenePartDuration(
      timeline.sectionId,
      resizing.descriptor.sceneId,
      resizing.descriptor.part,
      Math.max(0.1, Math.round((resizing.startRawDuration
        + resizing.deltaSeconds / resizing.scale) * 10) / 10),
      Math.max(0.1, Math.round((resizing.startSectionDuration
        + (resizing.preserveTransitionEnd ? 0 : resizing.deltaSeconds)) * 10) / 10),
      {
        finalize: true,
        review: event.type === "pointerup",
        preserveCuePositions: resizing.deltaSeconds < 0 || resizing.preserveTransitionEnd,
        rippleFromSeconds: resizing.descriptor.boundarySeconds,
        rippleSeconds: resizing.preserveTransitionEnd ? 0 : resizing.deltaSeconds,
        preserveTransitionEnd: resizing.preserveTransitionEnd,
      },
    );
    const shifted = (seconds) => seconds >= resizing.descriptor.boundarySeconds - 1e-6
      ? Math.max(0, seconds + resizing.deltaSeconds) : seconds;
    seekSeconds = shifted(resizing.startSeekSeconds);
    ui.loopA = shifted(resizing.startLoopA);
    ui.loopB = shifted(resizing.startLoopB);
    if (timeline?.managed) syncManagedAudio(seekSeconds, !!managedPlayback, true);
    else if (els.audio && audioMatchesTimeline()) els.audio.currentTime = seekSeconds;
    renderTimeline();
    event.preventDefault();
  }

  function beginRowResize(event) {
    if (event.button !== 0) return;
    const row = event.currentTarget.closest("[data-stage-timeline-row]");
    if (!row) return;
    const key = row.dataset.stageTimelineRow;
    rowResize = {
      pointerId: event.pointerId,
      key,
      startY: event.clientY,
      startHeight: ui.rowHeights[key],
      handle: event.currentTarget,
      pendingHeight: ui.rowHeights[key],
      frame: 0,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    document.body.classList.add("is-timeline-row-resizing");
    event.preventDefault();
  }

  function continueRowResize(event) {
    if (!rowResize || event.pointerId !== rowResize.pointerId) return;
    rowResize.pendingHeight = rowResize.startHeight + event.clientY - rowResize.startY;
    if (!rowResize.frame) {
      rowResize.frame = window.requestAnimationFrame(() => {
        if (!rowResize) return;
        rowResize.frame = 0;
        setRowHeight(rowResize.key, rowResize.pendingHeight);
      });
    }
    event.preventDefault();
  }

  function endRowResize(event) {
    if (!rowResize || event.pointerId !== rowResize.pointerId) return;
    const resizing = rowResize;
    rowResize = null;
    if (resizing.frame) window.cancelAnimationFrame(resizing.frame);
    document.body.classList.remove("is-timeline-row-resizing");
    try { resizing.handle.releasePointerCapture(event.pointerId); } catch (_) { /* 既に解放済み */ }
    const finalHeight = event.type === "pointercancel"
      ? resizing.pendingHeight : resizing.startHeight + event.clientY - resizing.startY;
    setRowHeight(resizing.key, finalHeight, { save: true });
  }

  function beginRowReorder(event) {
    if (event.button !== 0) return;
    const row = event.currentTarget.closest("[data-stage-timeline-row]");
    if (!row) return;
    rowReorder = { pointerId: event.pointerId, startY: event.clientY, row, moved: false,
      grabY: event.clientY - row.getBoundingClientRect().top };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    event.preventDefault();
  }

  function continueRowReorder(event) {
    if (!rowReorder || event.pointerId !== rowReorder.pointerId) return;
    if (!rowReorder.moved && Math.abs(event.clientY - rowReorder.startY) < 4) return;
    rowReorder.moved = true;
    rowReorder.row.classList.add("is-reordering");
    /* U-12（2026-09-24 本人指示）: 掴んだ段は指に付いて動き、ほかの段は滑って場所を空ける。
     * 掴んだ段が指の下に来るので elementFromPoint は使えない。段の収まる位置（transform を外した位置）で判定する。 */
    const motion = window.SHOSAI_REORDER_MOTION;
    const rows = [...els.surface.querySelectorAll(":scope > [data-stage-timeline-row]")];
    const slotOf = (other) => {
      const box = other.getBoundingClientRect();
      const matrix = getComputedStyle(other).transform;
      const dy = matrix && matrix !== "none" && typeof DOMMatrixReadOnly === "function" ? new DOMMatrixReadOnly(matrix).m42 : 0;
      return { top: box.top - dy, height: box.height };
    };
    const target = rows.find((other) => {
      if (other === rowReorder.row || other.hidden) return false;
      const box = slotOf(other);
      return event.clientY >= box.top && event.clientY <= box.top + box.height;
    });
    if (target) {
      const box = slotOf(target);
      const after = event.clientY > box.top + box.height / 2;
      let reference = after ? target.nextElementSibling : target;
      if (reference === els.playhead) reference = els.playhead;
      if (reference !== rowReorder.row && rowReorder.row.nextElementSibling !== reference) {
        const move = () => els.surface.insertBefore(rowReorder.row, reference);
        if (motion) motion.flip(rows, move, rowReorder.row); else move();
        ui.rowOrder = [...els.surface.querySelectorAll(":scope > [data-stage-timeline-row]")]
          .map((row) => row.dataset.stageTimelineRow);
      }
    }
    if (motion) motion.follow(rowReorder.row, event.clientY, rowReorder.grabY);
    event.preventDefault();
  }

  function endRowReorder(event) {
    if (!rowReorder || event.pointerId !== rowReorder.pointerId) return;
    rowReorder.row.classList.remove("is-reordering");
    if (window.SHOSAI_REORDER_MOTION) window.SHOSAI_REORDER_MOTION.settle(rowReorder.row);
    const moved = rowReorder.moved;
    rowReorder = null;
    if (moved) saveUi();
  }

  els.settingsTrigger.addEventListener("click", () => {
    const open = els.settingsPanel.hidden;
    setSettingsOpen(open, { focus: open });
  });
  els.rowVisibilityInputs.forEach((input) => input.addEventListener("change", () => {
    if (!ROW_KEYS.includes(input.value)) return;
    ui.rowVisibility[input.value] = input.checked;
    applyRowLayout({ save: true });
  }));
  els.unitToggle.addEventListener("click", () => {
    openUnitWarning();
  });
  /* 2026-09-17: 打っている間もタイムラインを動かす。
   * それまでは値だけ書いて描き直さなかったので、確定（他をクリック・Tab・Enter）まで
   * 画面が動かず「効いていない」ように見えていた。
   * ただし1文字ごとに描き直すと重い。実測（シーン8/60/400件）:
   *   タイムラインだけ 2.9 / 10.5 / 64.6ms、シーン一覧も含めると 6.7 / 20.0 / 118.5ms。
   * そこで **①フレームに1回へまとめる ②打っている間はタイムラインだけ描く**。
   * シーン一覧の作り直しは確定のときだけでよい（一覧の秒数は確定後に見れば足りる）。 */
  let livePreviewFrame = 0;
  function scheduleLiveTimelineRedraw() {
    if (livePreviewFrame) return;
    livePreviewFrame = window.requestAnimationFrame(() => { livePreviewFrame = 0; renderTimeline(); });
  }
  els.sectionDurationNumber.addEventListener("input", () => {
    const seconds = normalizedSectionDuration(els.sectionDurationNumber.value);
    if (seconds === null) return;
    writeCurrentSectionDuration(seconds);
    scheduleLiveTimelineRedraw();
  });
  els.sectionDurationNumber.addEventListener("change", () => {
    finishSectionDurationEdit(els.sectionDurationNumber.value);
  });
  els.sectionDurationNumber.addEventListener("pointerdown", beginDurationScrub);
  els.sectionDurationNumber.addEventListener("pointermove", continueDurationScrub);
  els.sectionDurationNumber.addEventListener("pointerup", endDurationScrub);
  els.sectionDurationNumber.addEventListener("pointercancel", endDurationScrub);
  /* T-5: 空きからのドラッグで範囲選択。pointerdown は表面で拾い、
     移動と終端は viewport で拾う（表面の外へ出ても終われるように）。 */
  els.surface.addEventListener("pointerdown", beginCueMarquee);
  els.viewport.addEventListener("pointermove", continueCueMarquee);
  els.viewport.addEventListener("pointerup", endCueMarquee);
  els.viewport.addEventListener("pointercancel", endCueMarquee);
  els.viewport.addEventListener("pointermove", continueBlockResize);
  els.viewport.addEventListener("pointerup", endBlockResize);
  els.viewport.addEventListener("pointercancel", endBlockResize);
  els.rowResizers.forEach((separator) => {
    separator.addEventListener("pointerdown", beginRowResize);
    separator.addEventListener("pointermove", continueRowResize);
    separator.addEventListener("pointerup", endRowResize);
    separator.addEventListener("pointercancel", endRowResize);
    separator.addEventListener("keydown", (event) => {
      if (!event.currentTarget.closest("[data-stage-timeline-row]")) return;
      const key = event.currentTarget.closest("[data-stage-timeline-row]").dataset.stageTimelineRow;
      if (!["ArrowUp", "ArrowDown", "Home"].includes(event.key)) return;
      event.preventDefault();
      const amount = event.shiftKey ? 16 : 4;
      const next = event.key === "Home" ? DEFAULT_ROW_HEIGHTS[key]
        : ui.rowHeights[key] + (event.key === "ArrowDown" ? amount : -amount);
      setRowHeight(key, next, { save: true });
    });
  });
  els.rowHandles.forEach((handle) => {
    handle.addEventListener("pointerdown", beginRowReorder);
    handle.addEventListener("pointermove", continueRowReorder);
    handle.addEventListener("pointerup", endRowReorder);
    handle.addEventListener("pointercancel", endRowReorder);
    handle.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      const key = event.currentTarget.closest("[data-stage-timeline-row]").dataset.stageTimelineRow;
      moveRowByKeyboard(key, event.key === "ArrowUp" ? -1 : 1);
    });
  });
  els.addAudio.addEventListener("click", () => {
    openAudioSourceChooser({ mode: "add", returnFocus: els.addAudio });
  });
  // Scene and transition creation belong to the stage editor, not timeline placement.

  els.split.addEventListener("click", splitSceneAtPlayhead);
  els.audioReplace.addEventListener("click", () => {
    const sceneId = timelineAudioTargetSceneId();
    if (!sceneId) return;
    const returnFocus = audioDetailReturnFocus || els.addAudio;
    closeAudioDetails({ focus: false });
    openAudioSourceChooser({ sceneId, mode: "replace", returnFocus });
  });
  els.audioSourceClose.addEventListener("click", () => closeAudioSourceChooser());
  els.audioSourceBackdrop.addEventListener("click", () => closeAudioSourceChooser());
  els.audioSourceLibrary.addEventListener("click", showAudioSourceLibrary);
  els.audioSourceLibraryBack.addEventListener("click", () => {
    els.audioSourceLibraryPanel.hidden = true;
    els.audioSourceActions.hidden = false;
    els.audioSourceLibrary.focus({ preventScroll: true });
  });
  window.addEventListener("stage-timeline-audio-import-finished", (event) => {
    const detail = event && event.detail;
    if (!detail || !detail.imported || detail.sceneId !== audioSourceSceneId) return;
    closeAudioSourceChooser({ focus: false });
    renderTimeline();
  });
  els.volume.addEventListener("input", () => {
    ui.volume = clamp(finite(els.volume.value, 100), 0, 100);
    applyAudioLevels();
    saveUi();
    syncVolumeUi();
  });

  /* ---- ヘッダーの音量（2026-10-07 本人指示 #12）----
   * スピーカーのボタン（#stage-header-volume-btn）を押すと、真下に縦のバー（input#stage-timeline-volume・上＝大きい）と
   * 数値（%）の小窓が開く。ui.volume の保存・applyAudioLevels は上の input の処理がそのまま担う（ここは見た目と開閉だけ）。
   *  ・もう一度押す／外を押す／Esc／ウィンドウが別の窓（照明デザインの iframe など）へ移ると閉じる。Esc で閉じたときだけフォーカスをボタンへ戻す。
   *  ・キーボードで開いたとき（click の detail が 0）はバーへフォーカスを移す。押して開いたときはボタンに残す。
   *  ・バーにフォーカスがある間の矢印キーは音量だけを変える（stopPropagation で舞台のシーン送り・キュー送りへ渡さない。
   *    input は isTyping 扱いなので stage-sketch.js 側の処理も元々通らないが、二重に止める）。 */
  const volumeLevelOf = (value) => (value <= 0 ? "mute" : value <= 50 ? "low" : "high");
  function syncVolumeUi() {
    const value = Math.round(finite(ui.volume, 100));
    syncMutedStatus();
    if (els.volumeValue) els.volumeValue.textContent = `${value}%`;
    els.volume.setAttribute("aria-valuetext", `${value}%`);
    if (els.volumeButton) {
      els.volumeButton.dataset.level = ui.muted ? "mute" : volumeLevelOf(value);
      // 名前は「音量 80%」。ホバーの札（アイコンの札）は aria-label を読む。
      els.volumeButton.setAttribute("aria-label", `${tx("音量")} ${value}%${ui.muted ? ` · ${tx("ミュート中")}` : ""}`);
    }
  }
  const mutedStatus = document.createElement("span");
  mutedStatus.id = "stage-timeline-muted-status";
  mutedStatus.setAttribute("role", "status");
  mutedStatus.hidden = true;
  (els.volumeButton?.parentElement || els.play).after(mutedStatus);
  function syncMutedStatus() {
    // This is a required state, independent of optional hint preferences.
    const muted = ui.muted || ui.volume === 0;
    const status = document.getElementById("stage-timeline-muted-status");
    if (!status) return;
    status.textContent = tx("ミュート中");
    status.hidden = !(timelineIsPlaying() && muted);
  }
  window.addEventListener("stage-audio-mute-request", () => {
    ui.muted = !ui.muted;
    applyAudioLevels(); syncVolumeUi(); saveUi();
  });
  function volumePopOpen() { return Boolean(els.volumePop) && !els.volumePop.hidden; }
  function setVolumePopOpen(open, { focusBar = false, returnFocus = false } = {}) {
    if (!els.volumePop || !els.volumeButton || volumePopOpen() === open) return;
    els.volumePop.hidden = !open;
    els.volumeButton.setAttribute("aria-expanded", String(open));
    if (open) {
      syncVolumeUi();
      if (focusBar) els.volume.focus();
    } else if (returnFocus) {
      els.volumeButton.focus();
    }
  }
  if (els.volumeButton && els.volumePop && els.volumeBox) {
    els.volumeButton.addEventListener("click", (event) => {
      const willOpen = !volumePopOpen();
      setVolumePopOpen(willOpen, { focusBar: willOpen && event.detail === 0, returnFocus: !willOpen });
    });
    document.addEventListener("pointerdown", (event) => {
      if (volumePopOpen() && !els.volumeBox.contains(event.target)) setVolumePopOpen(false);
    });
    els.volumeBox.addEventListener("focusout", (event) => {
      if (volumePopOpen() && event.relatedTarget instanceof Node && !els.volumeBox.contains(event.relatedTarget)) setVolumePopOpen(false);
    });
    window.addEventListener("blur", () => setVolumePopOpen(false));
    // 3D の画面を開閉するときも閉じる（3D 側が Esc を先に受けると、こちらの Esc 処理まで届かない）。
    window.addEventListener("stage-fpv-visibility", () => setVolumePopOpen(false));
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !volumePopOpen()) return;
      const focused = document.activeElement;
      const inside = els.volumeBox.contains(focused);
      // Safari はボタンを押してもフォーカスが移らず body に残る。何にもフォーカスが無いときも「アイコンへ戻す」に含める
      // （別の入力欄を打っているときは、そこからフォーカスを奪わない）。
      const idle = !focused || focused === document.body;
      if (inside || idle) { event.preventDefault(); event.stopPropagation(); }
      setVolumePopOpen(false, { returnFocus: inside || idle });
    }, true);
    // Safari はバーを押してもフォーカスが移らず（押下の既定動作でフォーカスを外す）、矢印キーが舞台のシーン送りへ行ってしまう。
    // 値を変え終えた時点（change）でバーへ移し、続けて矢印キーが音量に効くようにする。
    els.volume.addEventListener("change", () => { if (document.activeElement !== els.volume) els.volume.focus({ preventScroll: true }); });
    els.volume.addEventListener("keydown", (event) => {
      if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "ArrowLeft" || event.key === "ArrowRight") event.stopPropagation();
    });
    // 言語を切り替えたら、ボタンの名前（「音量 80%」）を新しい言語で書き直す。
    new MutationObserver(syncVolumeUi).observe(root, { attributes: true, attributeFilter: ["lang"] });
  }
  els.prev.addEventListener("click", () => moveToSegment(-1));
  els.next.addEventListener("click", () => moveToSegment(1));
  els.head.addEventListener("click", () => {
    if (timeline?.managed) { seekToSeconds(0); return; }
    seekSeconds = 0;
    if (els.audio && audioMatchesTimeline()) els.audio.currentTime = 0;
    syncSceneForSeek();
    updatePlayhead();
  });
  els.anchorHere.addEventListener("click", anchorCurrentPhraseHead);
  els.clearAnchors.addEventListener("click", clearCountAnchors);
  els.markOne.addEventListener("click", markFirstCount);
  els.addCueButtons.forEach((button) => button.addEventListener("click", () => {
    addCueAtPlayhead(button.dataset.stageTimelineAddCue);
  }));
  els.cueDetailClose.addEventListener("click", () => closeCueDetails());
  els.cueDetailBackdrop.addEventListener("click", () => closeCueDetails());
  els.cueDetailSave.addEventListener("click", () => saveCueDetails());
  els.cueDetailModal.addEventListener("input", () => {
    els.cueDetailModal.querySelector("[data-cue-move-confirmation]")?.remove();
  });
  els.cueDetailDelete.addEventListener("click", deleteCueFromDetails);
  [els.cueDetailPrev, els.cueDetailNext].forEach((button) => {
    if (button) button.addEventListener("click", () => stepCueDetails(Number(button.dataset.step), button));
  });
  els.audioDetailClose.addEventListener("click", () => closeAudioDetails());
  els.audioDetailCancel.addEventListener("click", () => closeAudioDetails());
  els.audioDetailBackdrop.addEventListener("click", () => closeAudioDetails());
  els.audioDetailSave.addEventListener("click", saveAudioDetails);
  els.audioScenesClear.addEventListener("click", () => { els.audioSceneList.querySelectorAll("input").forEach((box) => { box.checked = false; }); });
  els.audioDetailRelink.addEventListener("click", () => { if (audioDetailTrackId) bridge.openTimelineAudioRelinkPicker(audioDetailTrackId); });
  els.unitWarningClose.addEventListener("click", () => closeUnitWarning());
  els.unitWarningCancel.addEventListener("click", () => closeUnitWarning());
  els.unitWarningBackdrop.addEventListener("click", () => closeUnitWarning());
  els.unitWarningConfirm.addEventListener("click", confirmUnitWarning);
  [els.audioGainRange, els.audioGainNumber].forEach((input) => {
    input.addEventListener("input", () => {
      if (input === els.audioGainNumber && input.value === "") return;
      setAudioGainEditorValue(input.value);
    });
  });
  els.loopA.addEventListener("click", () => {
    ui.loopA = seekSeconds;
    if (ui.loopB <= ui.loopA) ui.loopB = Math.min(timeline ? timeline.duration : ui.loopA, ui.loopA + 4);
    renderTimeline();
  });
  els.loopB.addEventListener("click", () => {
    ui.loopB = Math.max(ui.loopA, seekSeconds);
    renderTimeline();
  });
  els.loop.addEventListener("click", () => {
    ui.loop = !ui.loop;
    renderTimeline();
  });
  els.grid.addEventListener("click", () => {
    ui.grid = ui.grid === 0.25 ? 0.5 : ui.grid === 0.5 ? 1 : 0.25;
    renderTimeline();
  });
  els.zoomOut.addEventListener("click", () => zoomBy(1 / ZOOM_FACTOR));
  els.zoomIn.addEventListener("click", () => zoomBy(ZOOM_FACTOR));
  els.ruler.addEventListener("pointerdown", seekFromPointer);
  els.viewport.addEventListener("wheel", (event) => {
    if (event.metaKey || event.ctrlKey) {
      event.preventDefault();
      zoomBy(event.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR, event.clientX);
      return;
    }
    if (!timeline || ui.collapsed) return;
    const rawDelta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const delta = event.deltaMode === 1 ? rawDelta * 16 : rawDelta;
    if (!delta) return;
    event.preventDefault();
    if (event.shiftKey) {
      seekSeconds = clamp(
        seekSeconds - delta * secondsPerPixel(),
        0,
        timeline.duration,
      );
      if (timeline?.managed) syncManagedAudio(seekSeconds, !!managedPlayback, true);
    else if (els.audio && audioMatchesTimeline()) els.audio.currentTime = seekSeconds;
      syncSceneForSeek();
      updatePlayhead();
      return;
    }
    els.viewport.scrollLeft += delta;
  }, { passive: false });
  els.play.addEventListener("click", () => { void toggleTimelinePlayback(); });
  if (els.musicToggle) {
    els.musicToggle.addEventListener("pointerdown", () => { void ensureAudioGainGraph(); });
  }
  els.resize.addEventListener("pointerdown", beginTimelineResize);
  els.resize.addEventListener("pointermove", continueTimelineResize);
  els.resize.addEventListener("pointerup", endTimelineResize);
  els.resize.addEventListener("pointercancel", endTimelineResize);
  /* Safari can release capture without delivering pointerup when the window
     loses focus.  Funnel every active timeline drag through its cancel path. */
  function cancelTimelinePointer(pointerId) {
    const event = { pointerId, type: "pointercancel", clientX: 0, clientY: 0,
      preventDefault() {}, stopPropagation() {} };
    cancelAnchorDrag(event);
    endCueMarquee(event);
    endCueDrag(event);
    endTimelineResize(event);
    endDurationScrub(event);
    endBlockResize(event);
    endRowResize(event);
    endRowReorder(event);
  }
  document.addEventListener("lostpointercapture", (event) => {
    if (event.target.closest?.("#stage-timeline-panel")) cancelTimelinePointer(event.pointerId);
    releaseCuePointer(event);
  }, true);
  // Capture at window also sees non-dragging locked/show-scope cues released
  // outside their button, including handlers which stop propagation below it.
  window.addEventListener("pointerup", releaseCuePointer, true);
  window.addEventListener("pointercancel", (event) => {
    cancelTimelinePointer(event.pointerId);
    if (cuePointerOwner?.pointerId === event.pointerId) finishCuePointerInteraction();
  }, true);
  function cancelTimelinePointers() {
    [anchorDrag, cueMarquee, cueDrag, cueGroupDrag, timelineResize, durationScrub, blockResize, rowResize, rowReorder]
      .filter(Boolean).forEach((drag) => cancelTimelinePointer(drag.pointerId));
    finishCuePointerInteraction();
  }
  window.addEventListener("blur", cancelTimelinePointers);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelTimelinePointers();
  });
  /* T-08（2026-09-18 本人要望）: 画面左下の取っ手。上の帯と同じ処理へつなぐ。
   * ★掴む対象が違うだけなので、ポインタの取り込み先だけ差し替える。
   * ★動かさずに離したときは開閉のトグル（Eキーと同じ）。 */
  if (els.grip) {
    let gripPulled = 0;
    els.grip.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      gripPulled = 0;
      beginTimelineResize(event, els.grip);
    });
    els.grip.addEventListener("pointermove", (event) => {
      if (timelineResize && event.pointerId === timelineResize.pointerId) {
        gripPulled = Math.max(gripPulled, Math.abs(timelineResize.startY - event.clientY));
      }
      continueTimelineResize(event);
    });
    const finish = (event) => {
      const wasCollapsed = timelineResize && timelineResize.collapsed;
      endTimelineResize(event);
      // 引かずに押しただけなら開閉する（取っ手をボタンとしても使えるように）
      if (event.type === "pointerup" && gripPulled < 3) {
        setTimelineCollapsed(!ui.collapsed, { save: true });
        if (!ui.collapsed) renderTimeline();
      } else if (wasCollapsed) {
        renderTimeline();
      }
      gripPulled = 0;
    };
    els.grip.addEventListener("pointerup", finish);
    els.grip.addEventListener("pointercancel", finish);
    els.grip.addEventListener("keydown", (event) => {
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        /* しまっているときは↑だけが開く。↓は何もしない
           （両方が開閉のトグルだと、押し続けたとき開いたり閉じたりする）。 */
        if (ui.collapsed) {
          if (event.key !== "ArrowUp") return;
          setTimelineCollapsed(false, { save: true }); renderTimeline(); return;
        }
        fitRowsOnResize = false;
        // 下限に着いているところで↓をもう一度＝しまう
        if (event.key === "ArrowDown" && ui.height <= MIN_HEIGHT) {
          setTimelineCollapsed(true, { save: true });
          return;
        }
        applyTimelineHeight(ui.height + (event.key === "ArrowUp" ? 24 : -24), { save: true });
        renderTimeline();
      }
    });
  }
  els.resize.addEventListener("dblclick", () => {
    fitRowsOnResize = false;
    if (ui.collapsed) {
      setTimelineCollapsed(false, { save: true });
      renderTimeline();
      return;
    }
    applyTimelineHeight(DEFAULT_HEIGHT, { save: true });
    renderTimeline();
  });
  els.resize.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown" && event.key !== "Home") return;
    event.preventDefault();
    fitRowsOnResize = false;
    // 下限に着いているところで↓をもう一度＝しまう（引き切って離すのと同じ）
    if (event.key === "ArrowDown" && ui.height <= MIN_HEIGHT) {
      setTimelineCollapsed(true, { save: true });
      return;
    }
    const next = event.key === "Home" ? DEFAULT_HEIGHT : ui.height + (event.key === "ArrowUp" ? 24 : -24);
    applyTimelineHeight(next, { save: true });
    renderTimeline();
  });
  let fitRowsOnResize = false;
  function fitTimelineRows() {
    // E may already have queued a fit when a manual resize starts. Recheck at
    // execution time, so neither that callback nor an observer undoes the edit.
    if (!fitRowsOnResize || ui.collapsed || timelineResize) return;
    // Status, feasibility and unplaced-Q rows are siblings of the toolbar.
    // Measure all visible chrome after render, including late audio availability.
    const chrome = [...panel.children].filter(el => el !== els.viewport && el.getClientRects().length)
      .reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
    const rows = els.rows.filter(el => !el.hidden).reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
    const horizontalScrollbar = Math.max(0, els.viewport.offsetHeight - els.viewport.clientHeight);
    const borders = Math.max(0, panel.offsetHeight - panel.clientHeight);
    applyTimelineHeight(Math.max(MIN_HEIGHT, Math.ceil(chrome + rows + horizontalScrollbar + borders)), { save: true });
    els.viewport.scrollTop = 0;
  }
  const fitObserver = new ResizeObserver(() => { if (fitRowsOnResize && !ui.collapsed) requestAnimationFrame(fitTimelineRows); });
  fitObserver.observe(panel);
  [...panel.children].filter(el => el !== els.viewport).forEach(el => fitObserver.observe(el));
  function toggleTimelineFromShortcut() {
    if (timelineInteractionIsBlocked()
        || document.querySelector(".stage-modal:not([hidden])")) return false;
    // Qシートタブ（2026-09-24 本人指示）ではタイムラインを出さない（Eでも開かない）。
    if (document.body.dataset.gammaWorkspace === "cuesheet") return false;
    /* U-11（2026-09-24 本人指示）: 「セリフ」タブでもEでタイムラインを出し入れできるようにする。
     * セリフタブはふだんタイムラインを隠している（画面いっぱいを台本に使う）。Eを押したときだけ
     * body に印を付けて見せ、もう一度Eで隠す。印はセリフタブを出たら外す（舞台タブの開閉状態には触れない）。 */
    if (document.body.dataset.gammaWorkspace === "script") {
      const show = !document.body.classList.contains("gamma-script-timeline-open") || ui.collapsed;
      document.body.classList.toggle("gamma-script-timeline-open", show);
      if (show && ui.collapsed) setTimelineCollapsed(false, { save: true });
      if (show) { renderTimeline(); fitRowsOnResize = true; requestAnimationFrame(fitTimelineRows); }
      window.dispatchEvent(new Event("stage-timeline-layout-change"));
      return true;
    }
    const opening = ui.collapsed;
    fitRowsOnResize = opening;
    setTimelineCollapsed(!ui.collapsed, { save: true });
    if (!ui.collapsed) {
      renderTimeline();
      if (opening) requestAnimationFrame(() => {
        fitTimelineRows();
      });
    }
    return true;
  }
  // Eは舞台画面と照明デザイン画面で同じタイムラインを開閉する。
  // 背景消去のShift+Eより先に処理する。
  document.addEventListener("keydown", (event) => {
    if (isTextEntry(event.target) || event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.code !== "KeyE") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    toggleTimelineFromShortcut();
  }, true);
  window.addEventListener("stage-timeline-toggle-request", toggleTimelineFromShortcut);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && timelineLockMenu) {
      event.preventDefault();
      closeTimelineLockMenu();
      return;
    }
    if (timelineLockMenu && timelineLockMenu.contains(event.target)) return;
    if (event.key === "Escape" && els.unitWarningModal && !els.unitWarningModal.hidden) {
      event.preventDefault();
      closeUnitWarning();
      return;
    }
    if (event.key === "Escape" && els.audioSourceModal && !els.audioSourceModal.hidden) {
      event.preventDefault();
      closeAudioSourceChooser();
      return;
    }
    if (event.key === "Escape" && els.audioDetailModal && !els.audioDetailModal.hidden) {
      event.preventDefault();
      closeAudioDetails();
      return;
    }
    if (event.key === "Escape" && els.cueDetailModal && !els.cueDetailModal.hidden) {
      event.preventDefault();
      closeCueDetails();
      return;
    }
    if (event.key === "Escape" && !els.settingsPanel.hidden) {
      event.preventDefault();
      setSettingsOpen(false, { focus: true });
      return;
    }
    if (timelineInteractionIsBlocked() || isTextEntry(event.target)) return;
    if (!event.metaKey && !event.ctrlKey && !event.altKey
        && (event.code === "Space" || event.key === " ")) {
      // Let the confirmation buttons receive their native Space activation.
      if (event.target?.closest?.('[data-assist="opsConfirmation"] button')) return;
      if (!els.settingsPanel.hidden || document.querySelector(".stage-modal:not([hidden])")
          || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      const shortcuts = window.SHOSAI_STAGE_SHORTCUTS;
      if (Object.keys(shortcuts?.defaults || {}).some(id => shortcuts.matches(event, id))) return;
      if (event.shiftKey && document.body.dataset.gammaWorkspace === "light-design") return;
      event.preventDefault();
      if (!event.repeat) void toggleTimelinePlayback();
      return;
    }
    if (ui.collapsed) return;
    if (!event.metaKey && !event.ctrlKey && !event.altKey
        && (event.key === "Delete" || event.key === "Backspace") && (selectedCueId || selectedCueIds.size)) {
      event.preventDefault();
      removeSelectedCue();
      return;
    }
    if (event.key === "Escape" && selectedCueIds.size) {
      event.preventDefault();
      clearCueMultiSelection();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (!["+", "=", ";", "-", "_"].includes(event.key)) return;
    event.preventDefault();
    zoomBy(event.key === "-" || event.key === "_" ? 1 / ZOOM_FACTOR : ZOOM_FACTOR);
  });
  document.addEventListener("pointerdown", (event) => {
    if (els.settingsPanel.hidden || els.settingsTrigger.contains(event.target)
        || els.settingsPanel.contains(event.target)) return;
    setSettingsOpen(false);
  });
  ["loadedmetadata", "durationchange", "timeupdate", "play", "pause", "ended", "seeking"].forEach((name) => {
    els.audio.addEventListener(name, () => {
      if (timeline?.managed) {
        if (managedPlayback && reviewRate.get() > 2 && (name === "loadedmetadata" || name === "play")) bridge.pauseTimelineAudio?.();
        else if (managedPlayback && (name === "loadedmetadata" || name === "play")) reviewRate.apply();
        else if (!managedPlayback && name === "play") reviewRate.apply(1);
        updatePlayhead(); return;
      }
      if (name === "play") {
        pauseSilentPlayback({ update: false });
        if (audioMatchesTimeline()) {
          playbackPosition = Number.isFinite(els.audio.currentTime) ? els.audio.currentTime : null;
          syncTimelinePlaybackScene(playbackPosition || 0);
        }
        startAudioPlayheadAnimation();
      }
      if (name === "pause" || name === "ended") stopAudioPlayheadAnimation();
      if (name === "loadedmetadata" && pendingSeek !== null && audioMatchesTimeline()) {
        els.audio.currentTime = clamp(pendingSeek, 0, Number.isFinite(els.audio.duration) ? els.audio.duration : timeline.duration);
        pendingSeek = null;
      }
      if (name === "seeking" && audioMatchesTimeline() && Number.isFinite(els.audio.currentTime)) {
        seekSeconds = els.audio.currentTime;
        syncSceneForSeek();
      }
      if (name === "timeupdate" && audioMatchesTimeline() && ui.loop && ui.loopB > ui.loopA && els.audio.currentTime >= ui.loopB) {
        els.audio.currentTime = ui.loopA;
        playbackPosition = null;
      }
      if (name === "timeupdate" && audioMatchesTimeline() && Number.isFinite(els.audio.currentTime)) {
        syncTimelinePlaybackScene(els.audio.currentTime);
      }
      updatePlayhead();
    });
  });

  if (els.sceneList) {
    new MutationObserver(() => {
      renderTimeline();
    }).observe(els.sceneList, { childList: true, subtree: false });
  }
  window.addEventListener("stage-timeline-cues-change", () => {
    renderTimeline();
  });
  window.addEventListener("stage-timeline-lock-change", () => {
    renderTimeline();
  });
  window.addEventListener("stage-timeline-audio-change", (event) => {
    const trackId = event && event.detail && event.detail.trackId;
    if (trackId && event.detail && event.detail.reconnected) audioWaveformCache.delete(trackId);
    renderTimeline();
    applyAudioLevels();
    void refreshManagedAvailability().then(() => {if (managedPlayback) {managedClipId = null; syncManagedAudio(seekSeconds, true);}});
  });
  /* 2026-09-17: シーンの秒数は1文字打つたびにこの合図が飛ぶ。
     そのたびに描き直すと、シーンが多いショーで重くなる（400件で1回64.6ms 実測）ので、
     フレームに1回へまとめる。描くのが1フレーム遅れるだけで、見え方は変わらない。 */
  window.addEventListener("stage-timeline-structure-change", scheduleLiveTimelineRedraw);
  // Existing edit signal: coordinates, gait, venue, Undo and Redo. No save changes.
  window.addEventListener("stage-run-of-show-change", () => { if (!ui.collapsed) scheduleLiveTimelineRedraw(); });
  new MutationObserver(() => renderTimeline()).observe(root, { attributes: true, attributeFilter: ["lang"] });
  window.addEventListener("stage-timeline-count-sync-change", () => {
    renderTimeline();
  });
  window.addEventListener("stage-timeline-unit-change", () => {
    renderTimeline();
  });
  // タイムライン外（シーン送り・図上の切替）でも、ヘッダーのショー経過時間を
  // そのシーンの開始位置へそろえる。タイムライン自身の再生中は現在位置を戻さない。
  let externalTransition = null;
  function syncExternalTransition(detail) {
    if (!detail || !timeline) return false;
    const low = timeline.transitions.find(item =>
      item.sourceSceneId === detail.fromSceneId && item.targetSceneId === detail.toSceneId);
    if (!low) return false;
    const target = timeline.segments.find(item => item.sceneId === detail.toSceneId);
    if (!target || Math.abs(target.start - low.end) >= 1e-6) return false;
    seekSeconds = window.STAGE_PERFORMER_MOTION.transitionSeconds(low, detail.fromSceneId, detail.toSceneId, detail.progress);
    // This display clock never seeks a playing audio element on every frame.
    updatePlayhead();
    return true;
  }
  window.addEventListener("stage-scene-transition-progress", event => {
    if (!externalTransition || event.detail.fromSceneId !== externalTransition.fromSceneId
      || event.detail.toSceneId !== externalTransition.toSceneId) return;
    syncExternalTransition(event.detail);
    if (event.detail.progress >= 1) externalTransition = null;
  });
  window.addEventListener("stage-scene-change", (event) => {
    const sceneId = event && event.detail && event.detail.sceneId;
    if (timeline?.managed && !event.detail?.fromTimeline) pauseManagedPlayback();
    externalTransition = event.detail && !event.detail.fromTimeline ? event.detail.transition : null;
    if (!(event && event.detail && event.detail.fromTimeline)) {
      appliedLightCueIdentity = null;
      if (typeof bridge.applyTimelineLightCue === "function") bridge.applyTimelineLightCue(null);
    }
    /* ★シーン切替では本体の一覧が直下の要素を入れ替えなくなった（2026-09-16）ので、
       上の MutationObserver は発火しない。「いまのシーン」の強調はここで軽く付け替える。
       切替先がいまのタイムライン（＝セクション）に無いときだけ、従来どおり全体を組み直す。 */
    if (!timeline || !timeline.segments.some((item) => item.sceneId === sceneId)) {
      voxSeekJustApplied = false;
      renderTimeline();
      // セリフキューパネルから別セクションのキューへ飛んだときは、そのキューの位置を保つ
      if (voxSeekJustApplied) { voxSeekJustApplied = false; return; }
      const segment = timeline && timeline.segments.find((item) => item.sceneId === sceneId);
      if (segment) {
        seekSeconds = segment.start;
        if (externalTransition && syncExternalTransition(externalTransition)) return;
        if (timeline?.managed) syncManagedAudio(seekSeconds, !!managedPlayback, true);
    else if (els.audio && audioMatchesTimeline()) els.audio.currentTime = seekSeconds;
        updatePlayhead();
      }
      return;
    }
    // 一覧の描き直しを省く通常のシーン選択でも、割当曲が変われば時間軸を更新する。
    // タイムライン再生によるシーン同期では、再生元の曲をそのまま保つ。
    if (!(event && event.detail && event.detail.fromTimeline) && timeline.source === "fallback") {
      const { choices } = timelineChoices();
      if (choices[0] && choices[0].trackId !== timeline.trackId) renderTimeline();
    }
    root.querySelectorAll(".stage-timeline-scene.is-current").forEach((node) => node.classList.remove("is-current"));
    root.querySelectorAll(".stage-timeline-scene").forEach((node) => {
      if (node.dataset.sceneId === sceneId) node.classList.add("is-current");
    });
    if (event && event.detail && event.detail.fromTimeline) return;
    const segment = timeline.segments.find((item) => item.sceneId === sceneId);
    if (!segment) return;
    seekSeconds = segment.start;
    if (externalTransition && syncExternalTransition(externalTransition)) return;
    if (timeline?.managed) syncManagedAudio(seekSeconds, !!managedPlayback, true);
    else if (els.audio && audioMatchesTimeline()) els.audio.currentTime = seekSeconds;
    reanchorSilentPlayback();
    updatePlayhead();
  });
  window.addEventListener("stage-fpv-visibility", () => {
    syncTimelineAvailability();
  });
  new MutationObserver(() => {
    syncTimelineAvailability();
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      applyTimelineHeight();
      renderTimeline();
      if (fitRowsOnResize) fitTimelineRows();
    }, 100);
  });

  const rehearsalViewControls = '#stage-timeline-play,#stage-timeline-grip,#stage-timeline-resize,.stage-timeline-resize-handle,#stage-timeline-zoom-in,#stage-timeline-zoom-out';
  function protectRehearsalTimeline(){
    const active=document.body.dataset.gammaWorkspace==='rehearsal';panel.classList.toggle('rehearsal-readonly',active);
    panel.querySelectorAll('button,input,select,[contenteditable]').forEach(el=>{
      el.toggleAttribute('data-rehearsal-hide',active&&!el.matches(rehearsalViewControls));
    });
  }
  for(const type of ['pointerdown','pointerup','mousedown','mouseup','click','dblclick','contextmenu','dragstart','drop','beforeinput','change','input','keydown']){
    panel.addEventListener(type,event=>{
      const record=rehearsal();if(document.body.dataset.gammaWorkspace!=='rehearsal')return;
      if(event.target.closest(rehearsalViewControls))return;
      if(type==='keydown'&&event.key==='Tab')return;
      if(type==='click'&&event.target.closest('#stage-timeline-surface')&&record?.canPlay){
        const box=els.surface.getBoundingClientRect();record.seek(clamp((event.clientX-box.left-timelineLeftInset)/Math.max(1,timelineWidth-timelineLeftInset),0,1)*timeline.duration);
      }
      event.preventDefault();event.stopImmediatePropagation();
    },true);
  }
  let rehearsalShown=false;
  window.addEventListener('gamma-workspace-change',()=>{
    const active=document.body.dataset.gammaWorkspace==='rehearsal';
    if(active||rehearsalShown){pauseManagedPlayback();pauseSilentPlayback();renderTimeline();protectRehearsalTimeline();}
    // H3: 作業面の位置が決まってから、リハーサルの上限を掛ける・外す（保存はしない）。
    if(active||rehearsalShown)requestAnimationFrame(()=>applyTimelineHeight());
    rehearsalShown=active;
  });
  window.addEventListener('gamma-rehearsal-clock',()=>{if(!rehearsal())return;if(!rehearsalShown){rehearsalShown=true;renderTimeline();}updatePlayhead();protectRehearsalTimeline();});
  timecodeUI = window.STAGE_TIMECODE_UI.create({ bridge, tx,
    context: () => { const project = projectDocument().project; return { project, sectionId: currentSection(project)?.id }; },
    seek: seekDisplayedTime,
    refreshPosition: updatePlayhead,
    scope: value => { pauseManagedPlayback(); pauseSilentPlayback(); timeScope = value; seekSeconds = 0; renderTimeline(); },
    changed: () => { pauseManagedPlayback(); renderTimeline(); },
  });
  // The music panel delegates user commands to the same show clock.
  // Audio element events are also raised by internal clip switches, so they
  // cannot distinguish a user pause from the clock's own pause.
  window.addEventListener("stage-timecode-audio-control", event => {
    if (!timeline?.managed) return;
    event.preventDefault();
    const { action, seconds } = event.detail;
    if (action === "toggle") {
      if (managedPlayback) { pauseManagedPlayback(); updatePlayhead(); }
      else void startManagedPlayback();
      return;
    }
    const trackId = bridge.getTimelineAudioTrackId();
    const clip = managedMediaAt(seekSeconds)?.clip || timeline.mediaClips.find(c => c.trackId === trackId);
    if (clip) seekToSeconds(action === "restart" ? Math.max(0, clip.start)
      : clamp(clip.start + seconds - clip.mediaIn, Math.max(0, clip.start), clip.end));
  });
  window.addEventListener("stage-timecode-change", () => { pauseManagedPlayback(); renderTimeline(); });
  window.addEventListener("stage-timeline-structure-change", () => { if (managedPlayback) pauseManagedPlayback(); });
  window.addEventListener("gamma-contract-change", () => {
    if (document.documentElement.dataset.gammaEdition === "lite") {
      pauseManagedPlayback();
      pauseSilentPlayback();
      els.audio?.pause();
    }
    syncTimelineAvailability();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && managedPlayback) { pauseManagedPlayback(); updatePlayhead(); } });
  els.volume.value = String(ui.volume);
  syncVolumeUi();
  applyAudioLevels();
  applyRowLayout();
  // Publish only the active list's viewport top. CSS combines it with the
  // existing grip offset, so pointermove does not add synchronous layout reads.
  const leftColumn = document.getElementById("stage-col-left");
  const scriptWorkspace = document.getElementById("gamma-script-workspace");
  if (leftColumn || scriptWorkspace) {
    let clearanceFrame = 0;
    const scheduleClearance = () => {
      if (clearanceFrame) return;
      clearanceFrame = requestAnimationFrame(() => {
        clearanceFrame = 0;
        const column = document.body.dataset.gammaWorkspace === "script"
          ? scriptWorkspace?.querySelector(".script-ed-scenes") : leftColumn;
        if (!column?.getClientRects().length) return;
        const top = `${Math.max(0, column.getBoundingClientRect().top)}px`;
        if (column.style.getPropertyValue("--stage-timeline-left-top") !== top) {
          column.style.setProperty("--stage-timeline-left-top", top);
        }
      });
    };
    const observer = new ResizeObserver(scheduleClearance);
    for (const selector of [".stage-sketch-head", ".gamma-stage-gate-band", ".stage-sketch-grid", "#gamma-script-workspace"]) {
      const element = document.querySelector(selector);
      if (element) observer.observe(element);
    }
    document.getElementById("view-stage")?.addEventListener("scroll", scheduleClearance, { passive: true });
    window.addEventListener("resize", scheduleClearance);
    window.addEventListener("gamma-workspace-change", scheduleClearance);
    new MutationObserver(scheduleClearance).observe(root, { attributes: true, attributeFilter: ["class", "data-stage-layout"] });
    new MutationObserver(scheduleClearance).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    scheduleClearance();
  }
  // G-020: expand the existing grip only after playback/seek. The editor and
  // independent run retain their own clocks, permissions and pause semantics.
  function initializeCompactTransport() {
    if (!els.grip) return;
    const dock = document.createElement("div");
    dock.id = "stage-playback-dock";
    dock.className = "stage-playback-dock";
    els.grip.before(dock);
    dock.append(els.grip);
    const summary = document.createElement("span");
    summary.id = "stage-playback-summary";
    summary.hidden = true;
    summary.setAttribute("data-no-i18n", "");
    summary.setAttribute("aria-live", "off");
    const scene = document.createElement("span"), position = document.createElement("span");
    scene.className = "stage-playback-scene";
    position.className = "stage-playback-position";
    summary.append(scene, position);
    els.grip.append(summary);
    const controls = document.createElement("div");
    controls.className = "stage-playback-controls";
    controls.hidden = true;
    controls.setAttribute("data-no-i18n", "");
    const copyButton = (original, id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.id = id;
      button.className = original.className;
      button.innerHTML = original.innerHTML;
      controls.append(button);
      return button;
    };
    const head = copyButton(els.head, "stage-playback-head");
    const play = copyButton(els.play, "stage-playback-toggle");
    play.addEventListener("click", () => {
      if (!play.disabled && !timelineInteractionIsBlocked()) void toggleTimelinePlayback();
    });
    head.addEventListener("click", () => {
      if (head.disabled || timelineInteractionIsBlocked()) return;
      const record = rehearsal();
      if (record) record.seek(0);
      else clickElement(els.head);
    });
    dock.append(controls);
    compactTransport = { dock, summary, scene, position, controls, head, play, seen: "" };
  }

  function syncCompactTransport(enabled = true) {
    if (!compactTransport) return;
    const c = compactTransport, record = rehearsal();
    const workspace = document.body.dataset.gammaWorkspace || "normal";
    const identity = `${workspace}:${renderedTimelineIdentity}`;
    const playing = Boolean(record ? record.info.playing : timelineIsPlaying());
    const seconds = record ? record.info.seconds : seekSeconds;
    if (c.identity !== identity) { c.identity = identity; c.seen = ""; }
    if (timeline && (playing || seconds > 0)) c.seen = identity;
    const visible = Boolean(enabled && timeline && ui.collapsed && c.seen === identity && !panel.hidden
      && !timelineInteractionIsBlocked() && (workspace === "normal" || workspace === "rehearsal"));
    // Moving focus precedes hiding either surface; opening the drawer never
    // leaves keyboard focus in its now-hidden compact transport.
    if (!visible && c.controls.contains(document.activeElement)) {
      (ui.collapsed ? els.grip : els.play).focus({ preventScroll: true });
    }
    c.dock.classList.toggle("is-active", visible);
    c.summary.hidden = !visible;
    c.controls.hidden = !visible;
    if (!visible) return;
    const phase = record ? record.info.phase : timelineTransitionAt(seconds);
    const sceneName = id => timeDomain?.byId.get(id)?.title || tx("シーン");
    const sceneId = record ? record.info.sceneId : segmentAt(seconds)?.sceneId;
    const name = phase
      ? `${tx("転換")} · ${sceneName(phase.fromSceneId || phase.source?.sceneId)} → ${sceneName(phase.toSceneId || phase.target?.sceneId)}`
      : sceneName(sceneId);
    const scope = tx(record || timeline.source === "show" ? "ショー全体" : "セクション");
    const position = `${scope} ${TD.durationText(seconds)} / ${TD.durationText(timeline.duration)} · ${record ? 1 : reviewRate.get()}×`;
    // Preserve the text nodes and buttons while the clock advances (WebKit).
    if (c.scene.textContent !== name) c.scene.textContent = name;
    if (c.position.textContent !== position) c.position.textContent = position;
    c.summary.title = `${name}\n${tx("再生位置（経過 / 全体）")} · ${position}`;
    c.position.setAttribute("aria-label", `${tx("再生位置（経過 / 全体）")} · ${position}`);
    const canPlay = record ? record.canPlay : !els.play.disabled;
    c.play.disabled = !canPlay;
    c.head.disabled = !canPlay;
    c.play.setAttribute("aria-pressed", String(playing));
    for (const [button, label] of [[c.head, tx("先頭へ")],
      [c.play, tx(playing ? "タイムラインを一時停止" : "タイムラインを再生")]]) {
      button.setAttribute("aria-label", label);
      button.title = record && !canPlay
        ? tx("現在の記録では再生・頭出しできません。リハーサルの操作欄を確認してください。") : label;
    }
  }

  function summarizeCollapsedLxCues(cues, limit, disabledLabel) {
    const cueText = cue => cue.enabled ? cue.label : `${cue.label} (${disabledLabel})`;
    if (!cues.length) return "LXQ —";
    const remaining = cues.length - limit;
    return `LXQ ${cues.slice(0, limit).map(cueText).join(" · ")}${remaining > 0 ? ` +${remaining}` : ""}`;
  }

  function initializeCollapsedTimelineBar() {
    if (!compactTransport) return;
    const { dock } = compactTransport;
    dock.insertAdjacentHTML("beforeend", `
    <div class="stage-collapsed-timeline-info" hidden data-no-i18n>
      <span><span class="visually-hidden" data-timeline-info="scene-label"></span><strong data-timeline-info="number"></strong></span>
      <span class="stage-collapsed-timeline-title" data-timeline-info="title"></span>
      <span class="stage-collapsed-timeline-phase" data-timeline-info="phase" hidden></span>
      <span class="stage-collapsed-timeline-lx">
        <span class="stage-collapsed-timeline-lx-wide" data-timeline-info="cues-wide"></span>
        <span class="stage-collapsed-timeline-lx-compact" data-timeline-info="cues-compact"></span>
      </span>
      <span class="stage-collapsed-timeline-section" data-timeline-info="section"></span>
      <span class="stage-collapsed-timeline-clock">
        <span class="visually-hidden" data-timeline-info="clock-label"></span>
        <span aria-hidden="true">TC</span> <span role="time" aria-live="off" data-timeline-info="time">—</span>
      </span>
      <span class="stage-collapsed-timeline-rate" data-timeline-info="rate"></span>
    </div>
    <div class="stage-collapsed-timeline-controls" role="group" hidden data-no-i18n></div>
    `);
    const info = dock.querySelector(".stage-collapsed-timeline-info");
    const controls = dock.querySelector(".stage-collapsed-timeline-controls");
    const fields = Object.fromEntries([...info.querySelectorAll("[data-timeline-info]")]
      .map(node => [node.dataset.timelineInfo, node]));
    const actions = ["head", "prev", "play", "next"].map(action => {
      const original = els[action];
      const button = original.cloneNode(true);
      button.removeAttribute("id");
      button.dataset.timelineAction = action;
      button.addEventListener("click", () => {
        if (dock.classList.contains("is-info") && !panel.inert && !timelineInteractionIsBlocked()) {
          clickElement(original);
        }
      });
      controls.append(button);
      return { original, button };
    });
    collapsedBar = { dock, info, controls, fields, actions };
    dock.addEventListener("click", event => {
      if (dock.classList.contains("is-info")
          && (event.target === dock || info.contains(event.target)
            || (event.detail === 0 && els.grip.contains(event.target)))) toggleTimelineFromShortcut();
    });
    dock.addEventListener("keydown", event => {
      // Keep native Space activation on these buttons; the document handles other Space presses.
      if (dock.classList.contains("is-info") && event.key === " "
          && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) event.stopPropagation();
    });
    let refresh = 0;
    const invalidate = () => {
      collapsedBar.sceneId = null;
      if (!refresh) refresh = requestAnimationFrame(() => {
        refresh = 0;
        syncPlaybackDock();
      });
    };
    for (const event of ["stage-run-of-show-change", "stage-timeline-cues-change", "stage-timeline-structure-change"]) {
      window.addEventListener(event, invalidate);
    }
    new MutationObserver(invalidate).observe(root, { attributes: true, attributeFilter: ["lang", "class"] });
  }

  function syncPlaybackDock(phase) {
    const bar = collapsedBar;
    if (!bar) return syncCompactTransport();
    const { dock, info, controls, fields } = bar;
    const visible = Boolean(timeline && ui.collapsed && !panel.hidden && !panel.inert
      && document.body.dataset.gammaWorkspace === "normal" && !timelineInteractionIsBlocked()
      && !root.matches(".stage-phone-viewer, .stage-pwa-tablet"));
    if (!visible && controls.contains(document.activeElement)) {
      (ui.collapsed ? els.grip : els.play).focus({ preventScroll: true });
    }
    dock.classList.toggle("is-info", visible);
    info.hidden = controls.hidden = !visible;
    syncCompactTransport(!visible);
    if (!visible) return;

    const paint = (key, text) => {
      if (fields[key].textContent !== text) fields[key].textContent = text;
    };
    const id = activeStageSceneId();
    if (bar.sceneId !== id || bar.lang !== root.lang) {
      bar.sceneId = id;
      bar.lang = root.lang;
      const overview = bridge.sceneOverviewById(id);
      const cues = overview?.cues || [];
      const disabled = tx("無効");
      paint("scene-label", `${tx("シーン")} `);
      paint("number", overview?.number || "—");
      paint("title", overview?.name || "");
      fields.title.title = fields.title.textContent;
      paint("cues-wide", summarizeCollapsedLxCues(cues, 3, disabled));
      paint("cues-compact", summarizeCollapsedLxCues(cues, 1, disabled));
      fields["cues-wide"].parentElement.title = cues.map(cue =>
        [cue.label, cue.enabled ? "" : `(${disabled})`, cue.name].filter(Boolean).join(" ")).join("\n");
      paint("clock-label", `${tx("現在のタイムコード")} `);
      controls.setAttribute("aria-label", tx("再生とシーン編集"));
    }
    const transitioning = Boolean(phase === undefined ? timelineTransitionAt(seekSeconds) : phase);
    fields.phase.hidden = !transitioning;
    if (transitioning) paint("phase", tx("転換中"));
    paint("section", els.section.textContent);
    paint("time", timeLabel(seekSeconds));
    paint("rate", rateSelect.selectedOptions[0]?.textContent || "");
    for (const { original, button } of bar.actions) {
      if (button.disabled !== original.disabled) button.disabled = original.disabled;
      for (const attr of ["aria-label", "title", "aria-pressed"]) {
        const value = original.getAttribute(attr);
        if (value !== null && button.getAttribute(attr) !== value) button.setAttribute(attr, value);
      }
    }
  }

  initializeCompactTransport();
  initializeCollapsedTimelineBar();
  initializeTimelineDrawer();
}());
