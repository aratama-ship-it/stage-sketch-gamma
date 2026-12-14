(function initGammaRuntimegamma_formation() {
  'use strict';
  if (!window.GAMMA_FORMATION_HOST) {
    window.addEventListener("stage-gamma-runtime-ready", initGammaRuntimegamma_formation, {once:true});
    return;
  }
  const host = window.GAMMA_FORMATION_HOST;
  const tx = source => window.SHOSAI_STAGE_I18N_MODEL?.text(document.documentElement.lang || 'ja', source) || source;
  if (!host) return;
  let dialog = null, returnFocus = null;
  const buttons = [];
  // R-4（本人決定 2026-12-13・照明／進行表と同じ扱い）: SW がこの版を出せると確かめてから開く。
  const FORMATION_FRAME_SRC = 'formation/presets/editor.html?v=20261214-v0425';
  function close() { if (dialog?.open) dialog.close(); }
  async function open(button) {
    const availability = host.availability();
    if (!availability.enabled) return;
    const retry = () => { void open(button); };
    if (window.SHOSAI_STAGE_OFFLINE && !await window.SHOSAI_STAGE_OFFLINE.ensureGroup('formation', {url: FORMATION_FRAME_SRC, retry})) return;
    if (!host.availability().enabled) return;
    if (!dialog) {
      dialog = document.createElement('dialog');dialog.id = 'gamma-formation-dialog';dialog.setAttribute('aria-label', 'フォーメーション');
      const head = document.createElement('div');head.className = 'gamma-formation-head';
      const title = document.createElement('span');title.textContent = 'フォーメーション';
      const cancel = document.createElement('button');cancel.type = 'button';cancel.className = 'gamma-formation-close';cancel.textContent = '閉じる';cancel.addEventListener('click', close);
      head.append(title, cancel);dialog.append(head);document.body.append(dialog);
      dialog.addEventListener('keydown', event => event.stopPropagation());
      dialog.addEventListener('close', () => { dialog.querySelector('iframe')?.remove();returnFocus?.focus(); });
    }
    if (dialog.open) return;
    returnFocus = button;
    const frame = document.createElement('iframe');frame.setAttribute('aria-label', 'フォーメーションの選択と人物の入れ替え');frame.src = FORMATION_FRAME_SRC;
    // The SW answered with a version notice instead of the editor (an update raced the check).
    frame.addEventListener('load', () => {
      if (!frame.contentDocument?.querySelector('meta[name="gamma-feature-version"]')) return;
      close();
      window.SHOSAI_STAGE_OFFLINE?.showUnavailable(window.SHOSAI_STAGE_OFFLINE.versionCopy, {retry});
    });
    dialog.append(frame);dialog.showModal();
  }
  /* T-02（2026-09-18 本人要望）: 入口は「選んだもの」パネルの最下部だけにする。
   * 以前は図のバー（平面図＝#stage-arrange-menu の後／正面図＝#stage-front-note の後）に
   * 2つ置いていたが、本人決定で廃止。見た目はパネル内のボタンの作法（.stage-minor-action）に
   * そろえる（近くの「選んだ灯に型を適用…」と同じ性質のボタンなので）。 */
  let reasonNote = null;
  const host2 = document.getElementById('stage-formation-entry');
  if (host2) {
    const button = document.createElement('button');
    button.type = 'button'; button.id = 'gamma-formation-open'; button.hidden = true;
    button.className = 'stage-minor-action gamma-formation-trigger';
    button.textContent = 'フォーメーション';
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => open(button));
    host2.append(button); buttons.push(button);
    /* 2026-09-18 本人報告「ボタンを押してもパネルが出ない」:
     * ★実際は「押せない状態」だった。2〜20人は選べていても、舞台の外に居る・器具に乗っている・
     *   ロックされている等で止まる。その理由は title にしか無く、画面には出ていなかった。
     *   押しても何も起きないのに理由が読めない＝壊れているようにしか見えない。ここへ出す。 */
    reasonNote = document.createElement('p');
    reasonNote.className = 'gamma-formation-reason';
    reasonNote.hidden = true;
    host2.append(reasonNote);
  }
  function refresh() {
    const status = host.availability();
    /* T-05（2026-09-18 本人要望）: 物が混ざった選択でも演者だけを対象にするので、
     * 「何人で組むのか」がボタンから読めるようにする（本人決定 (b)＝title 頼みにしない）。 */
    const label = status.enabled && status.count ? `フォーメーション（${status.count}人）` : 'フォーメーション';
    for (const button of buttons) { button.hidden = !status.visible;button.disabled = !status.enabled;button.textContent = label;button.title = tx(status.reason || '選んだ人物のフォーメーション'); }
    // 押せないときだけ、その理由をボタンの下に出す。
    if (reasonNote) {
      const show = Boolean(status.visible && !status.enabled && status.reason);
      reasonNote.hidden = !show;
      reasonNote.textContent = show ? status.reason : '';
    }
  }
  window.GAMMA_FORMATION_UI = Object.freeze({ refresh, close });
  refresh();
})();
