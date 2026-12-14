/* 0425 案B (2026-12-13 本人承認): what a signed-out refusal adds to the existing
 * band glow. stage-sketch.js loads this file on the first refusal
 * (loadDeferredScript), so none of it is in the startup payload. Display only:
 * no licence decision lives here. If it cannot load, the glow stays alone.
 *
 * refuse(event, tx): frames the visible signed-out band (the editor band, or the
 * Mac welcome band while the welcome covers the editor) for 4 s and, when a
 * pointer click on a visible control was refused, shows one short bubble beside
 * it, never over that control or the band. The bubble hides after 4 s, on the
 * next pointer press and on Escape. It is a polite live region created before
 * its text changes (the band text never changes, so a refusal is announced
 * once), never takes focus, and ignores pointer input.
 *
 * Contrast: band text #aa2828 on #f2dfd0 = 5.34:1; bubble #8f2525 on --paper
 * #efe7d6 = 6.94:1. Reduced motion: no glow pulse and no fade; the frame and the
 * bubble appear as they are.
 */
(function (root) {
  'use strict';
  const HIDE_MS = 4000, GAP = 14, EDGE = 8;
  const ANCHORS = 'button, [role="button"], a[href], label, summary, select, input, textarea';
  const CSS = `#stage-contract-status.is-refused,.stage-welcome-signin.is-refused{background:#f2dfd0;box-shadow:inset 0 0 0 2px var(--storage-band-red,#aa2828)}
.stage-signin-bubble:not(.is-open){position:fixed;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.stage-signin-bubble.is-open{--signin-bubble-ink:#8f2525;position:fixed;z-index:810;box-sizing:border-box;max-width:min(320px,calc(100vw - 16px));padding:8px 12px;color:var(--signin-bubble-ink);background:var(--paper,#efe7d6);border:1px solid var(--signin-bubble-ink);font-size:15px;font-weight:700;line-height:1.4;box-shadow:0 3px 8px #17110fa0;pointer-events:none;animation:stage-signin-bubble-in .16s ease-out}
.stage-signin-bubble.is-open::before{content:"";position:absolute;width:10px;height:10px;background:inherit;border:solid var(--signin-bubble-ink);border-width:0 0 1px 1px}
.stage-signin-bubble[data-side="right"]::before{left:-6px;top:calc(var(--signin-bubble-tail) - 5px);transform:rotate(45deg)}
.stage-signin-bubble[data-side="left"]::before{right:-6px;top:calc(var(--signin-bubble-tail) - 5px);transform:rotate(225deg)}
.stage-signin-bubble[data-side="bottom"]::before{top:-6px;left:calc(var(--signin-bubble-tail) - 5px);transform:rotate(135deg)}
.stage-signin-bubble[data-side="top"]::before{bottom:-6px;left:calc(var(--signin-bubble-tail) - 5px);transform:rotate(-45deg)}
@keyframes stage-signin-bubble-in{from{opacity:0}}
@media (prefers-reduced-motion:reduce){#stage-contract-status.is-attention,.stage-welcome-signin.is-attention,.stage-signin-bubble.is-open{animation:none}}`;
  const document = root.document;
  const style = document.createElement('style'); style.id = 'stage-signin-bubble-style'; style.textContent = CSS;
  document.head.append(style);
  const node = document.createElement('div'); node.className = 'stage-signin-bubble';
  node.setAttribute('role', 'status'); node.setAttribute('aria-live', 'polite'); node.setAttribute('aria-atomic', 'true');
  document.body.append(node);
  let anchor = null, band = null, timer = 0, framed = null, frameTimer = 0;

  // Only a visible control of this document, outside the notices, gets a bubble
  // (not canvases, hidden controls or controls inside frames).
  function anchorFor(target) {
    const element = target?.nodeType === 3 ? target.parentElement : target;
    const control = element?.closest?.(ANCHORS);
    if (!control?.isConnected || control.ownerDocument !== document
      || control.closest('#stage-contract-status, .stage-welcome-signin, .stage-signin-bubble')) return null;
    const rect = control.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 ? control : null;
  }
  // Right of the control first, then left, below and above; inside the viewport,
  // clear of the control and the band. The tail keeps pointing at the control's
  // centre when the box is pushed back from an edge.
  function place() {
    if (!anchor) return;
    const rect = anchor.isConnected ? anchor.getBoundingClientRect() : null;
    if (!rect || !(rect.width > 0 && rect.height > 0)) { hide(); return; }
    const w = node.offsetWidth, h = node.offsetHeight;
    const vw = root.innerWidth || document.documentElement.clientWidth, vh = root.innerHeight || document.documentElement.clientHeight;
    const keep = [rect, band?.getBoundingClientRect?.()].filter(box => box && box.width > 0 && box.height > 0);
    const clear = (x, y) => keep.every(box => x >= box.right || x + w <= box.left || y >= box.bottom || y + h <= box.top);
    const fits = (x, y) => x >= EDGE && y >= EDGE && x + w <= vw - EDGE && y + h <= vh - EDGE;
    const within = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));
    const midX = rect.left + rect.width / 2 - w / 2, midY = rect.top + rect.height / 2 - h / 2;
    const options = [['right', rect.right + GAP, midY], ['left', rect.left - GAP - w, midY],
      ['bottom', midX, rect.bottom + GAP], ['top', midX, rect.top - GAP - h]];
    const pushed = options.map(([side, x, y]) => [side, within(x, EDGE, vw - EDGE - w), within(y, EDGE, vh - EDGE - h)]);
    const [side, x, y] = options.find(([, x, y]) => fits(x, y) && clear(x, y))
      || pushed.find(([, x, y]) => clear(x, y)) || pushed[0];
    const across = side === 'right' || side === 'left';
    const tail = across ? rect.top + rect.height / 2 - y : rect.left + rect.width / 2 - x;
    node.dataset.side = side;
    node.style.left = `${Math.round(x)}px`; node.style.top = `${Math.round(y)}px`;
    node.style.setProperty('--signin-bubble-tail', `${Math.round(within(tail, 12, (across ? h : w) - 12))}px`);
  }
  function hide() {
    if (!anchor) return;
    clearTimeout(timer);
    root.removeEventListener('resize', place); root.removeEventListener('scroll', place, true);
    anchor = band = null;
    node.classList.remove('is-open'); node.textContent = '';
    node.removeAttribute('data-side'); node.removeAttribute('style');
  }
  function frame(notice) {
    clearTimeout(frameTimer);
    framed?.classList.remove('is-refused');
    framed = notice || null;
    if (!framed) return;
    notice.classList.add('is-refused');
    frameTimer = setTimeout(() => { notice.classList.remove('is-refused'); if (framed === notice) framed = null; }, HIDE_MS);
  }
  function show(target, notice, text) {
    hide();
    const control = anchorFor(target);
    if (!control) return false;
    anchor = control; band = notice || null;
    node.classList.add('is-open');
    node.textContent = text;
    place();
    if (!anchor) return false;
    root.addEventListener('resize', place); root.addEventListener('scroll', place, true);
    timer = setTimeout(hide, HIDE_MS);
    return true;
  }
  // `event` is the refused input event from the editor's guard, or none for an
  // asynchronous (import) or native-menu refusal. Only a pointer click (detail > 0)
  // names a control; keys, drops and keyboard-activated clicks frame the band only.
  // `tx` is the page's normal lookup. 案: draft copy (2026-12-13), Japanese only for
  // now; other languages get their pack's value once the glossary step adds it.
  function refuse(event, tx) {
    const notice = root.STAGE_WELCOME?.visible ? document.querySelector('#stage-welcome .stage-welcome-signin')
      : document.querySelector('#stage-contract-status[data-contract-reason="logged-out"]:not([hidden])');
    // No signed-out band on screen: the editor refused for another reason or the
    // notice is not there; add nothing.
    if (!notice) { hide(); return false; }
    frame(notice);
    const target = !event ? recent() : event.type === 'click' && event.detail > 0 ? event.target : null;
    if (target) return show(target, notice, tx('ログインが必要です'));
    hide(); return false;
  }
  // The next pointer press or Escape closes the bubble. The editor's view-only guard
  // (window capture, registered first) swallows presses on locked controls, but
  // their clicks come back here as a new refusal, which replaces or hides the bubble.
  let press = null;
  root.addEventListener('pointerdown', event => { press = [event.composedPath?.()[0] || event.target, Date.now()]; hide(); }, true);
  root.addEventListener('keydown', event => { press = null; if (event.key === 'Escape') hide(); }, true);
  // Signing in removes the signed-out band state; clear what this file added.
  root.addEventListener('gamma-contract-change', () => { if (!root.GAMMA_CONTRACT?.signInNotice?.()) { hide(); frame(null); } });
  // An asynchronous refusal (an import) points at the press that started it, if recent.
  function recent() {
    const last = press; press = null;
    return last && Date.now() - last[1] < 1500 ? last[0] : null;
  }
  root.STAGE_REFUSAL = Object.freeze({refuse, show, hide, recent, get open() { return Boolean(anchor); }});
  // The editor hands each refusal over as STAGE_REFUSED = [event, tx]. One left
  // before this file loaded is applied if it is recent (a click within 3 s; an
  // asynchronous refusal has no event). After that a setter takes each new one,
  // after the editor's own band handling in the same task has finished.
  const pending = root.STAGE_REFUSED;
  Object.defineProperty(root, 'STAGE_REFUSED', {configurable: true, get: () => null,
    set: value => queueMicrotask(() => refuse(...value))});
  if (Array.isArray(pending) && (!pending[0] || performance.now() - pending[0].timeStamp < 3000)) refuse(...pending);
})(window);
