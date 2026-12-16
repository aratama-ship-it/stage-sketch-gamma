/* Shared fixture/layer power control. Callers own the operation and permission gates. */
(function(root){
  'use strict';
  const icon = `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle class="fixture-power-halo" cx="8" cy="8" r="5.1"/><circle class="fixture-power-lens" cx="8" cy="8" r="2.35"/><path class="fixture-power-rays" d="M8 1v1.25M8 14.75V15M1 8h1.25M13.75 8H15M3.05 3.05l.9.9M12.05 12.05l.9.9M12.95 3.05l-.9.9M3.95 12.05l-.9.9"/><path class="fixture-power-slash" d="m1.8 1.8 12.4 12.4"/></svg>`;
  function render(button,{on,moving=false,label}){
    button.type='button';button.classList.add('st','fixture-power');
    for(const name of ['on','off','move'])button.classList.toggle(name,name===(on?(moving?'move':'on'):'off'));
    if(!button.querySelector('svg'))button.innerHTML=icon;
    button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(on));button.title=label;
  }
  root.GAMMA_LIGHT_POWER=Object.freeze({render});
})(typeof window==='object'?window:globalThis);
/* END SHARED LIGHT POWER */
/* N4 LAYOUT MODEL: device preferences, never a show document. */
(function(root){
  'use strict';
  const KEY='gamma:light-panel-style-v1';
  const DETAIL_WIDTH_KEY='gamma:light-design-panel-layout-v1';
  const SIMPLE_WIDTH_KEY='gamma:simple-lighting-panel-layout-v1';
  const WIDTH_KEY='gamma:lighting:panel-widths-v1';
  const KEYS={simple:['layers','functions','positions','adjust'],detail:['fixtures','lxq','selected']};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const compact=(w,h)=>w<=1500&&h<=840;
  function normalize(raw){
    const out={};
    for(const mode of Object.keys(KEYS)){
      const x=raw?.[mode]||{}, keys=KEYS[mode];
      const order=[...new Set((Array.isArray(x.order)?x.order:[]).filter(k=>keys.includes(k)))];
      keys.forEach(k=>{if(!order.includes(k))order.push(k);});
      out[mode]={style:x.style==='single'?'single':'split',order,closed:{},heights:{}};
      keys.forEach(k=>{
        out[mode].closed[k]=x.closed?.[k]===true;
        const n=x.heights?.[k];out[mode].heights[k]=typeof n==='number'&&Number.isFinite(n)&&n>0?clamp(n,120,1200):0;
      });
    }
    return out;
  }
  function columns(width,height,requested={},single=false,solo='',panelMinimum=0,side='left'){
    const leftMin=single?Math.max(280,Math.min(width-248,panelMinimum)):320,rightMin=single?0:280;
    const left=solo&&solo!=='plan'?0:clamp(requested.leftWidth||320,leftMin,Math.max(leftMin,width-rightMin-240-(single?8:16)));
    const gaps=left?(single?8:16):8;
    const right=single?0:clamp(requested.rightWidth||(compact(width,height)?320:360),280,Math.max(280,width-left-240-gaps));
    if(single&&side==='right'&&!solo)return {left:0,right:left,mid:Math.max(240,width-left-8),leftMin,rightMin:280};
    return {left,right,mid:Math.max(240,width-left-right-gaps),leftMin,rightMin};
  }
  function panelWidths(read,write){
    const load=key=>{try{return JSON.parse(read(key));}catch(_){return null;}};
    const pixels=value=>Number.isFinite(value)&&value>0?value:0;
    const widths=value=>({leftWidth:pixels(value?.leftWidth),rightWidth:pixels(value?.rightWidth)});
    let current;
    function save(value){
      current=value;
      try{write(WIDTH_KEY,JSON.stringify(value));}catch(_){/* Keep the device preference for this page. */}
    }
    function get(viewport){
      if(viewport<=600)return null;
      if(!current){
        const saved=load(WIDTH_KEY);
        if(saved&&Number.isFinite(saved.leftWidth)&&Number.isFinite(saved.rightWidth))current=widths(saved);
        else{
          const detail=widths(load(DETAIL_WIDTH_KEY));
          if(detail.leftWidth||detail.rightWidth)save(detail);
          else{
            const share=load(SIMPLE_WIDTH_KEY)?.previewShare;
            if(Number.isFinite(share)){
              // Approximate the old workbench's available width at the first desktop view.
              const split=viewport>=1520;
              const available=viewport-(split?56:48);
              const rail=Math.max(split?320:280,Math.round(available*(1-clamp(share,.1,.9))/(split?2:1)));
              save({leftWidth:rail,rightWidth:rail});
            }else current=detail;
          }
        }
      }
      return current.leftWidth||current.rightWidth?current:null;
    }
    function change(viewport,side,width,otherWidth=0){
      if(viewport<=600||!pixels(width))return;
      const other=side==='left'?'rightWidth':'leftWidth';
      const previous=get(viewport)??widths({[other]:otherWidth});
      save({...previous,[side+'Width']:width});
    }
    return {get,change,reset:()=>save(widths(null))};
  }
  function move(list,key,delta){const out=list.slice(),i=out.indexOf(key),j=i+delta;if(i>=0&&j>=0&&j<out.length)[out[i],out[j]]=[out[j],out[i]];return out;}
  root.GAMMA_LIGHT_LAYOUT_MODEL=Object.freeze({KEY,KEYS,DETAIL_WIDTH_KEY,normalize,columns,panelWidths,move,compact});
})(typeof window==='object'?window:globalThis);
/* END N4 LAYOUT MODEL */
/* Detail figures: device-only split and camera transforms. No show/model writes. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LIGHT_FIGURE_VIEW = api;
})(typeof window === 'object' ? window : globalThis, () => {
  'use strict';
  const SPLIT_KEY = 'gamma:light-figure-split-v1';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const ratio = n => n !== null && n !== '' && Number.isFinite(Number(n)) ? clamp(Number(n), .15, .85) : .5;
  function split(height, share) {
    const available = Math.max(320, height - 8);
    const min = Math.max(160, available * .15), max = Math.min(available - 160, available * .85);
    return { available, min, max, top: clamp(available * ratio(share), min, max) };
  }
  function bound(view, width, height) {
    const z = clamp(view.z, .5, 4);
    // Always retain at least a quarter of the figure on each axis.
    return { z, x: clamp(view.x, -width * z * .75, width - width * z * .25),
      y: clamp(view.y, -height * z * .75, height - height * z * .25) };
  }
  function zoomAt(view, factor, point, width, height) {
    const z = clamp(view.z * factor, .5, 4), scale = z / view.z;
    return bound({ z, x: point.x - (point.x - view.x) * scale, y: point.y - (point.y - view.y) * scale }, width, height);
  }
  function wheelFactor(event) {
    return event.ctrlKey ? Math.exp(clamp(-event.deltaY * .01, -1, 1)) : Math.pow(1.1, -Math.sign(event.deltaY));
  }
  function relative(view, painted) {
    const z=view.z/painted.z;
    return {z,x:view.x-painted.x*z,y:view.y-painted.y*z};
  }
  function mount({ canvases, enabled, editing, aimWheel, hit, text, redraw, changed }) {
    const views = new Map(); let hovered = null, space = false, drag = null;
    const consume = e => { e.preventDefault(); e.stopImmediatePropagation(); };
    function settle(canvas) {
      const item=views.get(canvas);clearTimeout(item.timer);item.timer=0;
      if(!redraw || !enabled() || editing() || drag || document.hidden || !canvas.offsetWidth || !canvas.offsetHeight)return;
      if(JSON.stringify(item.painted)===JSON.stringify(item.view))return;
      const previous=item.painted;item.painted={...item.view};
      try { redraw(); } catch(error) {item.painted=previous;throw error;}
      apply(canvas);
    }
    function schedule(canvas) {
      if(!redraw)return;
      const item=views.get(canvas);clearTimeout(item.timer);
      item.timer=setTimeout(()=>settle(canvas),140);
    }
    function apply(canvas) {
      const item = views.get(canvas), on = enabled();
      item.panel.classList.toggle('light-figure-active', on);
      item.wrap.classList.toggle('light-figure-viewport', on);
      item.tools.hidden = !on;
      if(on)canvas.tabIndex=0;else canvas.removeAttribute('tabindex');
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      if (on && w && h) item.view = bound(item.view, w, h);
      const v = item.view;
      const css=relative(v,item.painted);
      canvas.style.transform = on ? `translate(${css.x}px,${css.y}px) scale(${css.z})` : '';
      canvas.dataset.figureRasterZoom=String(item.painted.z);
      canvas.dataset.figureSettled=String(!on || JSON.stringify(item.painted)===JSON.stringify(v));
      canvas.dataset.figureZoom = String(v.z); canvas.dataset.figureX = String(v.x); canvas.dataset.figureY = String(v.y);
      item.output.textContent = Math.abs(v.z - 1) < .001 ? '' : `×${v.z.toFixed(1)}`;
      item.wrap.classList.toggle('is-panning', !!drag && drag.canvas === canvas);
      item.button.textContent = text('全体');
      item.button.setAttribute('aria-label',text('図を全体表示'));
      item.button.title = text('図を全体表示（空き場所のダブルクリックでも戻ります）');
      item.wrap.title = text('ホイールで拡縮、拡大中はスペース＋ドラッグまたは中ボタンで移動');
      changed?.(canvas);
    }
    function reset(canvas) { views.get(canvas).view = { z: 1, x: 0, y: 0 }; if(redraw)settle(canvas); apply(canvas); }
    function end(e) {
      if (!drag || e && e.pointerId !== drag.id) return;
      const canvas = drag.canvas; drag = null; apply(canvas); schedule(canvas);
    }
    for (const canvas of canvases) {
      const panel = canvas.parentElement, wrap = document.createElement('div');
      wrap.className = 'light-figure-slot'; canvas.before(wrap); wrap.append(canvas);
      const tools = document.createElement('span'), output = document.createElement('span'), button = document.createElement('button');
      tools.className = 'light-figure-tools'; tools.hidden = true; tools.setAttribute('data-no-i18n','');
      button.type = 'button'; button.className = 'btn small light-figure-fit';
      output.className = 'light-figure-scale'; output.setAttribute('data-no-i18n','');
      tools.append(output, button); wrap.append(tools);
      views.set(canvas, { panel, wrap, tools, button, output, view: { z: 1, x: 0, y: 0 }, painted: { z:1,x:0,y:0 }, timer:0 });
      button.onclick = () => reset(canvas);
      wrap.addEventListener('pointerenter', () => { hovered = canvas; });
      wrap.addEventListener('pointerleave', () => { if (hovered === canvas) hovered = null; });
      wrap.addEventListener('wheel', e => {
        if (!enabled() || editing() || e.target !== canvas) return;
        // The existing aim-point spread wheel wins; pinch always zooms.
        if (!e.ctrlKey && aimWheel(canvas, e)) return;
        const item = views.get(canvas), v = item.view, w = canvas.offsetWidth, h = canvas.offsetHeight;
        const pan = !e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY);
        if ((pan && v.z <= 1) || (!pan && !e.deltaY)) return;
        consume(e);
        if (pan) {
          const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1;
          item.view = bound({ z: v.z, x: v.x - e.deltaX * unit, y: v.y - e.deltaY * unit }, w, h);
        } else {
          const r = wrap.getBoundingClientRect();
          item.view = zoomAt(v, wheelFactor(e), { x: e.clientX - r.left, y: e.clientY - r.top }, w, h);
        }
        apply(canvas); schedule(canvas);
      }, { capture: true, passive: false });
      wrap.addEventListener('pointerdown', e => {
        if(enabled() && e.target===canvas && e.button===0)canvas.focus({preventScroll:true});
        const v = views.get(canvas).view;
        if (!enabled() || editing() || v.z <= 1 || e.target !== canvas || !(e.button === 1 || e.button === 0 && space)) return;
        if(redraw)clearTimeout(views.get(canvas).timer);
        consume(e); drag = { canvas, id: e.pointerId, x: e.clientX, y: e.clientY, view: { ...v } };
        wrap.setPointerCapture(e.pointerId); apply(canvas);
      }, true);
      wrap.addEventListener('pointermove', e => {
        if (!drag || drag.canvas !== canvas || drag.id !== e.pointerId) return;
        consume(e);
        views.get(canvas).view = bound({ z: drag.view.z, x: drag.view.x + e.clientX - drag.x, y: drag.view.y + e.clientY - drag.y }, canvas.offsetWidth, canvas.offsetHeight);
        apply(canvas);
      }, true);
      for (const type of ['pointerup','pointercancel','lostpointercapture']) wrap.addEventListener(type, e => {
        if (drag?.canvas === canvas && drag.id === e.pointerId) { consume(e); end(e); }
      }, true);
      wrap.addEventListener('dblclick', e => {
        if (!enabled() || e.target !== canvas || hit(canvas, e)) return;
        consume(e); reset(canvas);
      }, true);
      wrap.addEventListener('auxclick', e => { if (enabled() && e.button === 1 && views.get(canvas).view.z > 1) consume(e); });
    }
    document.addEventListener('keydown', e => {
      if (e.code !== 'Space' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.keyCode === 229) return;
      const target = e.target;
      if (!hovered || !enabled() || views.get(hovered).view.z <= 1 || editing() ||
          target?.closest?.('input,textarea,select,button,[contenteditable="true"],[role="combobox"],[role="separator"]') || !document.getElementById('dialog').hidden) return;
      const shortcuts = window.parent?.SHOSAI_STAGE_SHORTCUTS;
      if (Object.keys(shortcuts?.defaults || {}).some(id => shortcuts.matches(e,id))) return;
      space = true; consume(e);
    }, true);
    document.addEventListener('keyup', e => { if (e.code === 'Space') { if (space) consume(e); space = false; } }, true);
    window.addEventListener('blur', () => { space = false; end(); });
    if(typeof MutationObserver==='function') {
      const languageRoot=(window.parent!==window?window.parent:window).document.documentElement;
      new MutationObserver(()=>canvases.forEach(apply)).observe(languageRoot,{attributes:true,attributeFilter:['lang']});
    }
    return {
      sync: () => { if (!enabled()) { space = false; end(); } canvases.forEach(canvas=>{apply(canvas);schedule(canvas);}); }, reset,
      rect(canvas) {
        const item=views.get(canvas);if(!item || !enabled())return canvas.getBoundingClientRect();
        const r=item.wrap.getBoundingClientRect(),v=item.view,left=r.left+v.x,top=r.top+v.y;
        const width=canvas.offsetWidth*v.z,height=canvas.offsetHeight*v.z;
        return {x:left,y:top,left,top,width,height,right:left+width,bottom:top+height};
      },
      point(canvas,event,width,height) {
        const item=views.get(canvas);if(!item || !enabled())return null;
        const r=item.wrap.getBoundingClientRect(),v=item.view;
        return {X:(event.clientX-r.left-v.x)/v.z*width/canvas.offsetWidth,
          Y:(event.clientY-r.top-v.y)/v.z*height/canvas.offsetHeight};
      },
      paint(canvas,ctx,width,height,background="#0d0c0b") {
        const item=views.get(canvas);if(!item || !enabled() || !canvas.offsetWidth || !canvas.offsetHeight)return;
        const v=item.painted;
        if(v.z===1 && !v.x && !v.y)return;
        ctx.clearRect(0,0,width,height);ctx.fillStyle=background;ctx.fillRect(0,0,width,height);
        ctx.transform(v.z,0,0,v.z,v.x*width/canvas.offsetWidth,v.y*height/canvas.offsetHeight);
      }
    };
  }
  return { SPLIT_KEY, ratio, split, bound, zoomAt, wheelFactor, relative, mount };
});

/* END W1-A FIGURE VIEW CONTROLLER */
/* 「照明デザインモード」試作 — UIと描画（判断用。製品コードではない）
 * 旧称「照明を組む」（2026-09-13 本人決定で改名。設計記録 docs/light-rig-design-2026-09-11/ は旧称のまま）
 * 仕様の根拠: ../codex-round2.answer.md（3列 196/636/292、正面図常時表示、配置と動きの2モード、
 * クリック配置と吸着予告、組の5つの動き、未設定/消灯/点灯の区別、未適用と適用）。
 * 幾何は rig-engine.js（純関数）。ここは状態・操作・描画だけ。 */
(function () {
  "use strict";
  /* V-04（2026-09-24 本人指示）: 図の地・暗い部品の色は、本体の「画面の色」に従う（embed.js が <html data-stage-skin> を写す）。
     赤みの黒の値を渡すと、青みの黒のときは本体の舞台図（stage-sketch.js の STAGE_COOL_SURFACES）と同じ対応の色を返す。 */
  const COOL_SURFACES = Object.freeze({ "#0d0c0b": "#0d0e10", "#14110e": "#131518", "#12100e": "#111316", "#2a2520": "#2a2d31", "#201b16": "#1b1e22",
    // Front masking: exact STAGE_COOL_SURFACES values from stage-sketch.js.
    "#11100f":"#101113", "#181411":"#16181b", "#0a0908":"#090a0c",
    "#0b0a09":"#0a0b0d", "#100e0c":"#0f1113", "#1f1a16":"#1b1e22" });
  const surface = (warm) => (document.documentElement.dataset.stageSkin === "blue-black" ? (COOL_SURFACES[warm] || warm) : warm);
  const E = window.RIG_ENGINE, V = window.VOLUME_LIGHT, LE = window.LASER_EFFECTS, LUI = window.LASER_EFFECTS_UI;
  let distanceMetric = false, spatialQuick = false;
  /* 光条・光だまり・まぶしさ・人物の受光を、全図で同じ見え方へ固定する。
     灯の強さやLXキューには入れないので、保存済みの照明データは変わらない。 */
  const VISUAL_GAIN = 1.8;
  const legacyVisualAlpha = (value) => E.clamp(E.finite(value, 0) * VISUAL_GAIN, 0, 1);
  const visualAlpha = (value) => window.STAGE_LIGHT_EVAL
    ? window.STAGE_LIGHT_EVAL.previewAlpha(value, window.GAMMA_LIGHT_PREVIEW_MODE)
    : legacyVisualAlpha(value);
  const $ = (id) => document.getElementById(id);
  const LIGHT_LAYOUT = window.GAMMA_LIGHT_LAYOUT_MODEL;
  const PANEL_LAYOUT_KEY = LIGHT_LAYOUT.DETAIL_WIDTH_KEY;
  const lightWidths = LIGHT_LAYOUT.panelWidths(key => localStorage.getItem(key), (key, value) => localStorage.setItem(key, value));
  const panelLayout = (() => {
    try {
      const value = JSON.parse(localStorage.getItem(PANEL_LAYOUT_KEY) || "{}");
      return {
        leftExtra: E.clamp(E.finite(value.leftExtra, 0), 0, 1800),
        fixtureShare: E.clamp(E.finite(value.fixtureShare, 0.5), 0, 1),
        leftWidth: E.finite(value.leftWidth, 0), rightWidth: E.finite(value.rightWidth, 0),
        sideFull: value.sideFull === true,
      };
    } catch (_) { return { leftExtra: 0, fixtureShare: 0.5, leftWidth: 0, rightWidth: 0, sideFull: false }; }
  })();
  const FIGURE_VIEW = window.LIGHT_FIGURE_VIEW;
  let figureViews = null;
  let figureSplit = (() => {
    try { return FIGURE_VIEW.ratio(localStorage.getItem(FIGURE_VIEW.SPLIT_KEY)); } catch (_) { return .5; }
  })();
  const saveFigureSplit = () => { try { localStorage.setItem(FIGURE_VIEW.SPLIT_KEY, String(figureSplit)); } catch (_) { /* device preference only */ } };
  const PANEL_MIN_WIDTH = 160;
  function savePanelLayout() {
    try { localStorage.setItem(PANEL_LAYOUT_KEY, JSON.stringify(panelLayout)); } catch (_) { /* UI preference only */ }
  }
  // Escape at HTML boundaries; keep the original names/numbers in saved designs.
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* 平面図の灯体アイコンの淡い白枠。2026-10-06 本人指示で常に表示し、切替の項目は外した
     （以前OFFにした端末の保存値 planFixtureOutline は読まない・消さない）。 */
  const STAGE_PREFS_KEY = "gamma:shosai-stage-prefs-v1";
  const planFixtureOutline = true;
  // 本体の環境設定（同じ保存キー）で「照明機材の灯体」を変えたら、埋め込みの図も描き直す。
  window.addEventListener("storage", (event) => {
    if (event.key !== STAGE_PREFS_KEY) return;
    window.FIXTURE_BODY?.refreshDefault();
    draw();
  });
  // 環境設定「照明機材の灯体」（端末の既定）を変えたら、埋め込みの図もすぐ描き直す。
  window.addEventListener("message", (event) => {
    if (event.origin !== location.origin || event.data?.type !== "stage-fixture-body-appearance") return;
    window.FIXTURE_BODY?.setDefaultStyle(event.data.appearance);
    draw();
  });
  /* v2の復元用原本は大きいので、UndoのJSONへ操作ごとに複製しない。
     この編集画面の存続中だけ1件ずつ保管し、履歴には短い参照キーを入れる。 */
  const migrationRecords = new Map();
  let migrationRecordSequence = 0;
  const retainMigration = (migration) => {
    if (!migration) return null;
    const text=JSON.stringify(migration);for(const [key,value] of migrationRecords)if(JSON.stringify(value)===text)return key;
    const key = `migration-${++migrationRecordSequence}`;
    migrationRecords.set(key, JSON.parse(JSON.stringify(migration)));
    return key;
  };
  const currentPositionRollback = () => state.positionLayoutRollbackKey ? JSON.parse(JSON.stringify(migrationRecords.get(state.positionLayoutRollbackKey))) : null;
  const currentMigration = () => {
    const migration = state.migrationKey ? migrationRecords.get(state.migrationKey) : null;
    return migration ? JSON.parse(JSON.stringify(migration)) : null;
  };

  /* ---------- 状態 ---------- */
  /* 幕・ホリゾントの見本（2026-09-13 本人要望で移植）。前幕は開いていても（open:100）
     束ねた布が両袖に残るので消えない——drop/cycだけが全開で消える（curtainParts の仕様どおり）。
     w は舞台幅に対する割合（0.5=半幅、1=舞台と同じ幅）。舞台の大きさを変えても追従する。 */
  const DEFAULT_CURTAINS = [
    /* 前幕は本来ちょうど間口いっぱい〜少し広いが、w を広げすぎると束ねた布（全開時も残る）が
       舞台の外＝図の外へ出てしまう（実測で発覚。18m幅で試したら平面図の外に落ちた）。
       図の中に収まる 1.0（間口と同じ幅）にしてある。 */
    { id: "cur-front", kind: "curtain", name: "前幕", curtainKind: "front", u: 0.5, v: 0.97, w: 1.0, hM: 7.5, open: 100, color: "#000000", facing: 0 },
    // 色は本体の既定と同じ（stage-machinery.js:193 は幕の種類を問わず同じ既定色を使う）
    { id: "cur-cyc", kind: "curtain", name: "ホリゾント幕", curtainKind: "cyc", u: 0.5, v: 0.04, w: 1.04, hM: 6.5, open: 0, color: "#000000", facing: 0 },
  ];
  /* 袖幕は下の maskingPieces() で作る。
     2026-09-13 本人指摘「舞台袖の膜の方向がおかしい／演者が切れる」で作り直した。
     本体（stage-machinery.js の leg）は facing 90 ＝ 奥行き方向に走る壁として持っている。
     これを3Dで塗ると、壁の奥の端と手前の端が画面の別の位置へ写るので<b>幅のある帯</b>になり、
     その帯の中に立っている演者（舞台の隅）が隠れてしまう（実測: 帯は画面X 197〜259、
     ジンは246＝帯の中。奥行きの前後を見ないで塗るため、内側にいる人まで覆う）。
     実際の袖幕は客席と平行に吊る平らな幕で、客席からは両端の細い縦帯に見える。
     その形にすると帯が舞台の外側だけになり、演者を横切らない。 */
  /* 一文字幕（いちもんじまく）。バトンごとに、その少し手前へ吊って灯体とバトンを客席から隠す幕。
     仕込んだバトンから自動で作るので、データには持たない（バトンを足せば一文字も増える）。
     2026-09-13 本人要望で追加。既定は出さない——出すと灯体が隠れて設計しにくいため、
     「客席から見えていないか」を確かめたいときだけ出す。 */
  /* バトン1本ぶんの一文字幕の寸法。上書きが無ければ、そのバトンの高さと既定の丈から決める
     （バトンを上げ下げすれば一文字も付いてくる）。1枚でも触ると、その枚だけ上書きが入る。 */
  function borderSetting(t) {
    const c = state.curtains, o = (c.perBorder && c.perBorder[t.id]) || {};
    const drop = E.clamp(E.finite(o.dropM, E.finite(c.borderDrop, 1.4)), 0.3, 6);
    const bottom = E.clamp(E.finite(o.bottomM, Math.max(0, E.finite(t.h, 6) - drop)), 0, state.dims.H);
    return { drop, bottom, 既定のまま: o.dropM == null && o.bottomM == null };
  }
  const setBorder = (t, patch) => {
    const c = state.curtains; if (!c.perBorder) c.perBorder = {};
    c.perBorder[t.id] = { ...borderSettingRaw(t), ...patch };
  };
  const borderSettingRaw = (t) => { const b = borderSetting(t); return { bottomM: b.bottom, dropM: b.drop }; };

  /* 袖幕。客席と平行に吊る平らな幕を、舞台の外側から内側へ legU ぶん入り込ませる。
     いちばん手前（舞台の前端）に左右1対だけ置く。床から舞台の上端まで。

     2026-09-13 本人指摘「2枚目の袖幕が宙に浮いて内側に入ってくる」への対応で1対にした。
     当初はバトンごとに1対ずつ出していたが、3Dでは
       ・奥の幕ほど床の線が画面で上がるので、前の床から浮いて見える
       ・奥ほど遠近で幅が縮むので、同じ位置に吊っても内側へ食い込んで見える
     という2つが同時に起きる。実際の舞台では、奥の袖幕は手前の袖幕の陰に入って客席からは
     見えない（そう見えるように奥ほど外へずらして吊る）ので、手前の1対だけを描けば足りる。 */
  function legPieces() {
    const d = state.dims, c = state.curtains;
    const inU = E.clamp(E.finite(c.legU, 0.08), 0, 0.35);
    const outU = 0.12;                        // 舞台の外側へどれだけはみ出させるか（袖の奥を隠すぶん）
    const w = inU + outU;
    return [-1, 1].map((side) => ({
      id: `leg-${side}`, kind: "curtain", curtainKind: "border",
      name: side < 0 ? "下手袖幕" : "上手袖幕",
      u: side < 0 ? (inU - outU) / 2 : 1 - (inU - outU) / 2,
      v: 1, w, hM: d.H, liftM: 0, open: 0, color: "#000000", facing: 0,
    }));
  }

  function borderPieces() {
    const d = state.dims, c = state.curtains;
    // Border and leg visibility is set together by the front-view control.
    const legs = showOn("legs") ? legPieces() : [];
    if (!showOn("border")) return legs;
    const ahead = E.clamp(E.finite(c.borderAhead, 0.04), 0, 0.3);
    const list = legs.concat(state.rig.trusses.filter(t=>t.axis!=="depth").map((t, i) => {
      const b = borderSetting(t);
      return {
        id: `border-${t.id}`, kind: "curtain", name: i === 0 ? "一文字幕" : "", curtainKind: "border",
        u: 0.5, v: E.clamp(E.finite(t.v, 0.5) + ahead, 0, 1), w: 1.02,
        hM: b.drop, liftM: b.bottom,
        open: 0, color: "#000000", facing: 0,
      };
    }));
    /* 前一文字＝いちばん客席側の幕（プロセニアムの上辺）。客席から見える開口の高さを決めるのは
       これで、ここより上は客席からは見えない。舞台の上端まで届く布なので丈は H - 開口の高さ。
       2026-09-13 本人要望「一番客席側の膜も表現したい／光源が見えない状況を作りたい」。 */
    if (c.pros !== false && state.venueMask?.frontBorderPresent !== false) {
      const h0 = E.clamp(E.finite(c.prosH, 6.2), 1, d.H);
      list.push({ id: "border-pros", kind: "curtain", name: "前一文字", curtainKind: "border",
        u: 0.5, v: 1, w: 1.02, hM: Math.max(0.2, d.H - h0), liftM: h0,
        open: 0, color: "#000000", facing: 0, solid: true });
    }
    return list;
  }
  const state = {
    clip: null,                        // 設定のコピー元。{ kind, from, light, fixture }（2026-09-14）。undo の対象にしない
    mode: "move",                      // "place" | "move"。既定は照明デザイン（2026-09-13 本人指定。こちらを使う頻度が高い）
    dims: { W: 12, D: 8, H: 8 },       // 舞台の幅・奥行き・高さ（m）。右の「舞台の大きさ」で変えられる
    /* 埋め込み元が渡す会場別の客席領域。照明デザインの保存形式には含めず、
       会場情報が確認できる間だけ「舞台＋客席を漂う」の許可マスクとして使う。 */
    venueMask: null,
    gridWidth: null,
    rig: { trusses: [], fixtures: [] },
    /* pieces は「舞台スケッチ側ですでに置かれている演者・セット」。
       製品では本体の scene.pieces をそのまま読む（このアプリからは変えない・読むだけ）。
       試作では、光の当たり方を確かめられるように仮の配置を入れてある（2026-09-11 本人要望）。
       持つのは 左右u・奥行きv・高さ(m)・名前・種類・向き・色・姿勢（演者のみ）。
       演者の色 color は本体 paintBody() が元から受け取れる引数で、試作側の drawPiecesUp も
       pc.color を読んでいた（未使用だったのはこの見本データに値が無かっただけ）。
       衣装はホスト側で正規化した look を受け取り、正面図と同じ形・色で描画する。
       髪は引き続きデータの器だけを持ち、この図では描画しない。
       移植できるのは実在する描画だけなので、ここでは持ち込まない（2026-09-13 本人要望への回答）。
       幕・ホリゾントは stage-machinery.js の machineryParts() curtain分岐を移植（rig-engine.js
       curtainParts）。前幕とホリゾント幕の2枚を見本として置く。
       演者・配置・姿勢は舞台スケッチ本体に同梱の見本ショー「見本: 八人のサーカス」
       （stage-samples/index.js の eightCircus, id: sample-eight-circus-v1）をそのまま移植した
       （2026-09-13 本人指摘。当初は自作の仮データを使っていたが、実在する見本があった）。
       8シーン・8人（ミナ/リク/カイ/ソラ/ノア/ジン/ユキ/レン）・台/チャイニーズポール/トラピーズを
       そのシーンで使うぶんだけ入れてある。姿勢・色・身長(cm→m)・向きは出典の値そのまま。 */
    scenes: [
      { id: "s1", name: "1 オープニング", cue: { lights: {}, groups: [] }, pieces: [
        { id: "p-mina", kind: "performer", name: "ミナ", u: 0.5, v: 0.72, hM: 1.68, pose: "stand", facing: 0, color: "#a84b26" },
        { id: "p-riku", kind: "performer", name: "リク", u: 0.36, v: 0.7, hM: 1.76, pose: "stand", facing: 0, color: "#77865f" },
        { id: "p-kai", kind: "performer", name: "カイ", u: 0.64, v: 0.7, hM: 1.71, pose: "stand", facing: 0, color: "#9c823f" },
        { id: "p-sora", kind: "performer", name: "ソラ", u: 0.24, v: 0.66, hM: 1.58, pose: "stand", facing: 0, color: "#6d6657" },
        { id: "p-noa", kind: "performer", name: "ノア", u: 0.76, v: 0.66, hM: 1.63, pose: "stand", facing: 0, color: "#a84b26" },
        { id: "p-jin", kind: "performer", name: "ジン", u: 0.14, v: 0.62, hM: 1.82, pose: "stand", facing: 0, color: "#77865f" },
        { id: "p-yuki", kind: "performer", name: "ユキ", u: 0.86, v: 0.62, hM: 1.55, pose: "stand", facing: 0, color: "#9c823f" },
        { id: "p-ren", kind: "performer", name: "レン", u: 0.5, v: 0.58, hM: 1.74, pose: "reach", facing: 0, color: "#6d6657" },
        { id: "set-deck", kind: "set", name: "台", u: 0.5, v: 0.24, hM: 0.5 },
        ...DEFAULT_CURTAINS,
      ] },
      { id: "s2", name: "2 演目・シルホイール", cue: { lights: {}, groups: [] }, pieces: [
        { id: "p-mina", kind: "performer", name: "ミナ", u: 0.16, v: 0.62, hM: 1.68, pose: "cyr", facing: 0, color: "#a84b26" },
        { id: "p-riku", kind: "performer", name: "リク", u: 0.06, v: 0.34, hM: 1.76, pose: "stand", facing: 0, color: "#77865f" },
        { id: "p-kai", kind: "performer", name: "カイ", u: 0.94, v: 0.34, hM: 1.71, pose: "stand", facing: 0, color: "#9c823f" },
        { id: "set-deck", kind: "set", name: "台", u: 0.5, v: 0.24, hM: 0.5 },
        ...DEFAULT_CURTAINS,
      ] },
      { id: "s3", name: "3 演目・チャイニーズポール", cue: { lights: {}, groups: [] }, pieces: [
        { id: "p-mina", kind: "performer", name: "ミナ", u: 0.9, v: 0.64, hM: 1.68, pose: "cyr", facing: 20, color: "#a84b26" },
        { id: "p-jin", kind: "performer", name: "ジン", u: 0.42, v: 0.34, hM: 1.82, pose: "reach", facing: 0, color: "#77865f" },
        { id: "p-riku", kind: "performer", name: "リク", u: 0.06, v: 0.34, hM: 1.76, pose: "stand", facing: 0, color: "#77865f" },
        { id: "p-kai", kind: "performer", name: "カイ", u: 0.94, v: 0.34, hM: 1.71, pose: "stand", facing: 0, color: "#9c823f" },
        { id: "set-deck", kind: "set", name: "台", u: 0.5, v: 0.24, hM: 0.5 },
        { id: "set-pole", kind: "set", name: "チャイニーズポール", u: 0.42, v: 0.34, hM: 6 },
        ...DEFAULT_CURTAINS,
      ] },
      { id: "s4", name: "4 トランジション", cue: { lights: {}, groups: [] }, pieces: [
        { id: "p-sora", kind: "performer", name: "ソラ", u: 0.1, v: 0.8, hM: 1.58, pose: "run", facing: 90, color: "#6d6657" },
        { id: "p-noa", kind: "performer", name: "ノア", u: 0.9, v: 0.8, hM: 1.63, pose: "run", facing: 270, color: "#a84b26" },
        { id: "p-yuki", kind: "performer", name: "ユキ", u: 0.1, v: 0.5, hM: 1.55, pose: "walk", facing: 90, color: "#9c823f" },
        { id: "p-ren", kind: "performer", name: "レン", u: 0.9, v: 0.5, hM: 1.74, pose: "walk", facing: 270, color: "#6d6657" },
        { id: "p-jin", kind: "performer", name: "ジン", u: 0.42, v: 0.34, hM: 1.82, pose: "stand", facing: 0, color: "#77865f" },
        { id: "set-deck", kind: "set", name: "台", u: 0.5, v: 0.24, hM: 0.5 },
        { id: "set-pole", kind: "set", name: "チャイニーズポール", u: 0.42, v: 0.34, hM: 6 },
        ...DEFAULT_CURTAINS,
      ] },
      { id: "s5", name: "5 演劇パート", cue: { lights: {}, groups: [] }, pieces: [
        { id: "p-ren", kind: "performer", name: "レン", u: 0.5, v: 0.24, hM: 1.74, pose: "sing", facing: 0, color: "#6d6657" },
        { id: "p-sora", kind: "performer", name: "ソラ", u: 0.62, v: 0.68, hM: 1.58, pose: "kneel", facing: 300, color: "#6d6657" },
        { id: "set-deck", kind: "set", name: "台", u: 0.5, v: 0.24, hM: 0.5 },
        { id: "set-pole", kind: "set", name: "チャイニーズポール", u: 0.42, v: 0.34, hM: 6 },
        ...DEFAULT_CURTAINS,
      ] },
      { id: "s6", name: "6 演目・トラピーズ", cue: { lights: {}, groups: [] }, pieces: [
        { id: "p-yuki", kind: "performer", name: "ユキ", u: 0.58, v: 0.4, hM: 1.55, pose: "reach", facing: 0, color: "#9c823f" },
        { id: "p-sora", kind: "performer", name: "ソラ", u: 0.3, v: 0.72, hM: 1.58, pose: "stand", facing: 45, color: "#6d6657" },
        { id: "p-ren", kind: "performer", name: "レン", u: 0.06, v: 0.3, hM: 1.74, pose: "stand", facing: 0, color: "#6d6657" },
        { id: "set-trap", kind: "set", name: "トラピーズ", u: 0.58, v: 0.4, hM: 4.26 },
        ...DEFAULT_CURTAINS,
      ] },
      { id: "s7", name: "7 演目・群舞", cue: { lights: {}, groups: [] }, pieces: [
        { id: "p-mina", kind: "performer", name: "ミナ", u: 0.3, v: 0.62, hM: 1.68, pose: "dance1", facing: 0, color: "#a84b26" },
        { id: "p-riku", kind: "performer", name: "リク", u: 0.46, v: 0.7, hM: 1.76, pose: "dance2", facing: 0, color: "#77865f" },
        { id: "p-kai", kind: "performer", name: "カイ", u: 0.62, v: 0.6, hM: 1.71, pose: "dance4", facing: 0, color: "#9c823f" },
        { id: "p-sora", kind: "performer", name: "ソラ", u: 0.2, v: 0.44, hM: 1.58, pose: "dance2", facing: 0, color: "#6d6657" },
        { id: "p-noa", kind: "performer", name: "ノア", u: 0.78, v: 0.46, hM: 1.63, pose: "dance5", facing: 0, color: "#a84b26" },
        { id: "p-jin", kind: "performer", name: "ジン", u: 0.7, v: 0.76, hM: 1.82, pose: "dance1", facing: 0, color: "#77865f" },
        { id: "p-yuki", kind: "performer", name: "ユキ", u: 0.38, v: 0.42, hM: 1.55, pose: "dance4", facing: 0, color: "#9c823f" },
        { id: "p-ren", kind: "performer", name: "レン", u: 0.86, v: 0.66, hM: 1.74, pose: "dance2", facing: 0, color: "#6d6657" },
        { id: "set-deck", kind: "set", name: "台", u: 0.5, v: 0.22, hM: 0.5 },
        ...DEFAULT_CURTAINS,
      ] },
      { id: "s8", name: "8 エンディング・楽器", cue: { lights: {}, groups: [] }, pieces: [
        { id: "p-jin", kind: "performer", name: "ジン", u: 0.44, v: 0.24, hM: 1.82, pose: "trumpet", facing: 0, color: "#77865f" },
        { id: "p-ren", kind: "performer", name: "レン", u: 0.58, v: 0.24, hM: 1.74, pose: "guitar", facing: 0, color: "#6d6657" },
        { id: "p-mina", kind: "performer", name: "ミナ", u: 0.28, v: 0.6, hM: 1.68, pose: "sit", facing: 20, color: "#a84b26" },
        { id: "p-riku", kind: "performer", name: "リク", u: 0.42, v: 0.66, hM: 1.76, pose: "sit", facing: 10, color: "#77865f" },
        { id: "p-kai", kind: "performer", name: "カイ", u: 0.58, v: 0.66, hM: 1.71, pose: "sit", facing: 350, color: "#9c823f" },
        { id: "p-sora", kind: "performer", name: "ソラ", u: 0.72, v: 0.6, hM: 1.58, pose: "sit", facing: 340, color: "#6d6657" },
        { id: "p-noa", kind: "performer", name: "ノア", u: 0.2, v: 0.5, hM: 1.63, pose: "sit", facing: 30, color: "#a84b26" },
        { id: "p-yuki", kind: "performer", name: "ユキ", u: 0.8, v: 0.5, hM: 1.55, pose: "sit", facing: 330, color: "#9c823f" },
        { id: "set-deck", kind: "set", name: "台", u: 0.5, v: 0.24, hM: 0.5 },
        ...DEFAULT_CURTAINS,
      ] },
    ],
    sceneIndex: 0,
    sel: new Set(), selTruss: null, selEquipment: null,
    // 照明デザインモードだけの一時的な狙い位置の左右連動。保存データには入れない。
    aimMirror: null,
    tool: null,                        // null | "truss" | "fixture" | "floor" | "side"
    mirrorPlacement: false,            // 配置時だけ使う左右対称設置トグル（保存データには入れない）
    play: { on: false, t: 0, last: 0, raf: 0 },
    dirty: false, history: [], future: [],
    nextNo: 1, seq: 1,
    designName: "",                    // いま編集している照明デザインの名前（保存で付ける）
    designVersion: 1,                  // v2は旧ベータ照明の復元記録を保つコピー変換専用
    positionLayoutRollbackKey: null,
    migrationKey: null,                // 大きい原本そのものは migrationRecords に1件だけ置く
    /* 幕の寸法（2026-09-13 本人要望で調整できるようにした）。
       客席から光源（灯体）が見えないかを確かめるための値なので、舞台ごとに変わる＝
       rig と同じショー共通の持ち物として保存・Undoの対象にする。
         borderDrop  一文字幕の丈（m）。バトンの下端からどれだけ垂らすか
         borderAhead 一文字幕をバトンのどれだけ手前に吊るか（奥行きの割合）
         pros        前一文字（いちばん客席側の幕）を出すか
         prosH       その下端＝客席から見える開口の高さ（m）。これより上は客席から見えない
         legU        袖幕を両端からどれだけ内側へ入れるか（左右の割合）
         perBorder   一文字幕ごとの上書き { バトンid: {bottomM, dropM} }。
                     入っていないバトンは、そのバトンの高さと既定の丈から自動で決まる
                     （2026-09-13 本人要望「一文字幕ごとに調整したい」）。
                     実際の舞台でも一文字は1枚ずつ高さを決める（客席の視線に合わせて前ほど低く吊る）。 */
    curtains: { borderDrop: 1.4, borderAhead: 0.04, pros: true, prosH: 6.2, legU: 0.08, perBorder: {} },
    /* 作った色。ショー全体で共通なので、どの灯からもワンタッチで使える（2026-09-11 本人要望）。
       配置と同じくショー共通の持ち物なので、rig と一緒に保存・Undoの対象にする。 */
    palette: [],
    hover: null, drag: null,
    figuresSwapped: false,
    soloFigure: null,                     // R-14: 1枚だけ広げているときの図（"plan" / "front" / "side"）
    fixtureAlternatives: [],              // Detached hidden alternatives, included only in edit history.
    fixtureGroups: [],                    // R-11: 灯体をまとめるカスタムのグループ（ショーに1組・保存される）
    collapsed: new Set(), filter: "all",   // 一覧: 取り付け場所ごとの折り畳みと絞り込み（20灯以上向け）
    snap: false,                           // 1mのグリッドに合わせて置く・動かす（本人要望 2026-09-11）
    /* Figure visibility is independent of curtains in the saved stage. */
    show: { no: true, fixtures: true, beam: true, path: true, grid: true,
            performers: true, setpieces: true, showcurtains: true,
            names: true, border: false, legs: false, blackout: false },
    /* 作業灯をどれだけ消すか（0〜100%）。100で真っ暗、0で消さないのと同じ
       （2026-09-13 本人要望「押したら全部消えてしまうので、どれくらい消すか決めたい」）。
       図の見え方の設定なので show と同じくUndoの対象にはしない。 */
    dim: 100,
    /* 強さ（調光）の効き方。灯ごとの数値（0〜100%）は目盛りどおりのリニアで、
       その数値が「見える明るさ」へどう効くかだけをこのカーブで決める
       （音楽のベロシティカーブと同じ考え方。2026-09-13 本人要望）。
       アプリ全体で1本だけ持つ共通の設定なので、灯ごとにもシーンごとにも変わらない。
       値は入力0〜1を等間隔に切った LEVEL_CURVE_STEPS+1 個の出力（0〜1）。既定はリニア。
       作った色（palette）と同じく<b>ショー共通の持ち物</b>として扱うので、rig・scenes と一緒に
       保存・Undoの対象にする（2026-09-13 本人決定）。 */
    levelCurve: null,                  // 初期化は下の resetLevelCurve()
    front3d: true,                    // 正面図を擬似パース（本体の正面図と同じ式）で描く
    sideView: "shimote",               // 側面図はどちら側を見るか。1枚を切り替えて使う（2026-09-13 本人要望）
    /* 3Dで最初に見せる席。2026-09-13 本人決定で2階席。見下ろすので立ち位置の関係が読みやすく、
       灯の当たり先を確かめる最初の1枚に向く（製品 stage-sketch.js の既定は "center"）。
       選択肢の既定（index.html の selected）と必ずそろえること。 */
    seat: "balcony",
    // ソロは照明デザイン中だけの一時的な見え方。保存・Undo・灯体設定には含めない。
    solo: false,
    search: "",
    copiedPath: null,   // 動きのコピー（灯から灯へ写す。2026-09-12 本人要望）
    /* サーチライト＝複数のムービングを空へ振る定番の見せ方。選んで、数値を決めて、一撃で当てる。
       ここに持つのは「次に当てる値」で、当てた結果は各灯の light に入る（2026-09-12 本人要望）。 */
    /* 狙う高さ hM は未指定なら取り付け方から決める（吊り・前明かり・SS＝床／転がし＝天井際）。
       vv は狙う奥行き（0=最奥・1=最前）。どちらも当てたあとに直せる＝それが軌道の変え方になる。 */
    sl: { form: "sweep", span: 0.8, hM: null, vv: 0.4, periodSec: 6, beamDeg: 16, stepSec: 0.5, easing: "linear", poolM: 2 },
    slLive: "",         // 直近にサーチライトを当てた灯の並び（同じ顔ぶれの間はつまみが即反映される）
    slGrad: { from: "#7ab8ff", to: "#ff7a5c" },   // 1灯ずつ色をずらす（グラデーション）の2色（2026-09-12 本人要望）
    /* 「動きの型」欄はアコーディオンで畳んでおく（2026-09-13 本人要望）。
       組の動きはサーチライトと同じ「複数ムービングの動かし方」の欄へ統合した。 */
    /* LXキューパネル（左列の上）。現在のシーンと連動＝いま編集しているシーンのLXキューを出す。
       切ると見ているシーンを固定できる（2026-09-13 本人要望）。 */
    lxLink: true,
    lxScene: 0,
    slOpen: { search: false, group: false, laserSearch: false },
    // 描画負荷の表示専用。照明データ・Undo・保存形式には入れない。
    runtime: { drawMs: 0, averageMs: 0, lastStatusAt: 0 },
  };
  const SPEED_SEC = { slow: 4, normal: 2, fast: 1 };
  E.SPEED_PERIOD_MS && Object.assign(E.SPEED_PERIOD_MS, {}); // 参照のみ
  const periodMs = (light) => (SPEED_SEC[light && light.speed] || 2) * 1000;
  // LD-6: work lights use the stage renderer's floor/wing palette
  // (stage-sketch.js stageFloorFill / STAGE_COOL_SURFACES). Blackout stays byte-identical.
  const WORK_SURFACES = Object.freeze({floor:'#241d18',front:'#211b17',wing:'#40362d'});
  const WORK_COOL_SURFACES = Object.freeze({'#241d18':'#202327','#211b17':'#1c1f23','#40362d':'#2b2e33'});
  function workSurface(part, unlit) {
    if(state.mode!=='move'||showOn('blackout'))return unlit;
    const warm=WORK_SURFACES[part];
    return document.documentElement.dataset.stageSkin==='blue-black'?WORK_COOL_SURFACES[warm]:warm;
  }
  const COLORS = ["#f2ead6", "#ffd27a", "#ff7a5c", "#7ab8ff", "#8be08b", "#d98cf0"];
  /* T-15（2026-09-18 本人要望）: 既定の6色と同じ色が「作った色」にも並んでいた。
   * 足すときの重複判定は前からあるが、判定が入る前に作られた保存データには残っていた。
   * 読み込むたびに落とす。落とすのは既定の6色と完全に同じ色と、作った色どうしの重複だけ。 */
  /* T-15 二度目（2026-09-18 本人指摘「少し減りましたが、まだ複数同じ色が残っています」）:
   * ★一度目は「既定の6色」しか掃除対象にしていなかった。
   *   実際にはレーザーのカラープリセット（鮮やかな赤・緑・青・シアン・マゼンタ・黄・白）も
   *   「作った色」に混ざりうる。見た目が既定の色とよく似ているので、
   *   同じ色が並んでいるように見えていた。
   * ★用意されている色は、どれも「作った色」には要らない。 */
  function knownPresetColors() {
    const set = new Set(COLORS.map((c) => String(c).toLowerCase()));
    if (typeof LASER_COLOR_PRESETS !== "undefined") {
      LASER_COLOR_PRESETS.forEach((preset) => {
        (preset.colors || []).forEach((c) => set.add(String(c).toLowerCase()));
      });
    }
    return set;
  }
  const isKnownPresetColor = (value) => knownPresetColors().has(String(value || "").toLowerCase());
  function cleanPalette(list) {
    if (!Array.isArray(list)) return [];
    const preset = knownPresetColors();
    const seen = new Set();
    const out = [];
    for (const raw of list) {
      const c = String(raw || "").toLowerCase();
      if (!/^#[0-9a-f]{6}$/.test(c) || preset.has(c) || seen.has(c)) continue;
      seen.add(c); out.push(raw);
    }
    return out;
  }
  /* レーザーの色は通常灯の共通パレットから分離する。複色は静止した色分けとして描き、
     ここでは時間変化を持ち込まない（色以外の設定を変えないため）。 */
  const LASER_COLOR_PRESETS = Object.freeze([
    { id: "red", name: "レッド", colors: ["#ff304d"] },
    { id: "green", name: "グリーン", colors: ["#38e04a"] },
    { id: "blue", name: "ブルー", colors: ["#2a7dff"] },
    { id: "cyan", name: "シアン", colors: ["#2ad3ff"] },
    { id: "magenta", name: "マゼンタ", colors: ["#ea4cff"] },
    { id: "yellow", name: "イエロー", colors: ["#ffe14a"] },
    { id: "white", name: "ホワイト", colors: ["#f2f2f2"] },
    { id: "rgb", name: "RGB", colors: ["#ff304d", "#38e04a", "#2a7dff"] },
    { id: "red-blue", name: "レッド＋ブルー", colors: ["#ff304d", "#2a7dff"] },
    { id: "green-blue", name: "グリーン＋ブルー", colors: ["#38e04a", "#2a7dff"] },
    { id: "red-green", name: "レッド＋グリーン", colors: ["#ff304d", "#38e04a"] },
    { id: "rainbow", name: "レインボー", colors: ["#ff304d", "#ffe14a", "#38e04a", "#2ad3ff", "#2a7dff", "#ea4cff"] },
  ]);
  const laserColorPreset = (id) => LASER_COLOR_PRESETS.find((p) => p.id === id) || null;
  const laserColorsOf = (l) => (laserColorPreset(l && l.laserColorPreset) || { colors: [(l && l.color) || (LE && LE.COLORS[0]) || "#38e04a"] }).colors;
  // 色の補間（1灯ずつ色をずらす＝グラデーション用。2026-09-12 本人要望）。16進 → rgb → 線形補間 → 16進
  const hexToRgb = (hex) => { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || "") || []; return [1, 2, 3].map((i) => parseInt(m[i] || "ff", 16)); };
  const rgbToHex = (rgb) => "#" + rgb.map((v) => Math.round(E.clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
  const lerpColor = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); };
  const isHexColor = (c) => /^#[0-9a-f]{6}$/i.test(c || "");
  // ホリゾントは1本の器具でも、横に並ぶ複数の灯と同じように左右へ色を配れる。
  // 既存の color は単色に戻したときの色と、古い保存データの互換用に残す。
  const cycGradientOf = (light) => {
    const g = light && light.cycGradient;
    return g && isHexColor(g.from) && isHexColor(g.to) ? { from: g.from, to: g.to } : null;
  };

  /* 1mグリッドへの吸着。u・vは正規化座標なので、いったん実寸(m)へ直して丸め、また割合へ戻す。
     舞台の幅・奥行きが整数mでない場合も、端を越えないようにクランプする。 */
  /* 修正バッチ 2026-10-07 #9（D11＝B）: 照明デザインでは「1.0mでそろえる」を出さず、丸めもしない（機材配置だけ）。 */
  const snapOn = () => state.snap && state.mode !== "move";
  const snapU = (u) => (snapOn() ? E.clamp((Math.round((u - 0.5) * state.dims.W) / state.dims.W) + 0.5, 0, 1) : u);
  const snapV = (v) => (snapOn() ? E.clamp(Math.round(v * state.dims.D) / state.dims.D, 0, 1) : v);
  const snapH = (h) => (snapOn() ? E.clamp(Math.round(h), 0, state.dims.H) : h);
  const scene = () => state.scenes[state.sceneIndex];
  /* キューの時間（2026-09-27 テスト用ビルド）。フェード中は「前と次を混ぜた描画用キュー」を
     draw() の間だけここへ入れる。編集の関数は draw() の外で cue() を呼ぶので、正本は汚れない。 */
  let drawCueOverride = null;
  // Q browsing is view state. Keep the scene's saved look separate from the selected Q.
  const viewedCueIds = new Map();
  // External navigation is view state: show the selected Q immediately, without GO/follow or a saved edit.
  function viewLightCue(sceneId, cueId, {fixtureId} = {}) {
    if (window.GAMMA_SIMPLE_LIGHT_UI?.blockNavigation(sceneId, cueId)) return false;
    const index = state.scenes.findIndex(sc => sc.id === sceneId);
    const target = state.scenes[index];
    if (!target || !(target.lxq || []).some(q => q.id === cueId)) return false;
    if (fixtureId && !fixtureById(fixtureId)) return false;
    stop(); lxFollowCancel(); lxFadeStop();
    state.sceneIndex = index; state.sel.clear();
    if (fixtureId) state.sel.add(fixtureId);
    viewedCueIds.set(sceneId, cueId);
    home(); renderAll();
    const card = document.querySelector(`.lxcard[data-lx-id="${CSS.escape(cueId)}"]`);
    if (card) card.scrollIntoView({block:"nearest", inline:"nearest"});
    window.dispatchEvent(new Event("gamma-light-cue-view"));
    return true;
  }
  const viewedCue = sc => (sc?.lxq || []).find(q => q.id === (detailPreview?.sceneId === sc.id ? detailPreview.cueId : viewedCueIds.get(sc.id)));
  function selectionForAssist() {
    const sc=scene(),q=viewedCue(sc);
    if(state.mode!=='move'||state.sel.size!==1||!q)return null;
    const f=fixtureById(state.sel.values().next().value);
    return f?{sceneId:sc.id,scene:sc.name||'',cueId:q.id,no:String(q.no),fixtureId:f.id,
      fixture:[label(f.id),f.name].filter(Boolean).join(' ')}:null;
  }
  const visibleCue = sc => viewedCue(sc)?.cue || sc.cue;
  const cue = () => drawCueOverride || visibleCue(scene());
  const lightOf = (fid) => cue().lights[fid] || null;
  const fixtureById = (id) => state.rig.fixtures.find((f) => f.id === id) || null;
  const groupOf = (fid) => cue().groups.find((g) => g.members.includes(fid)) || null;
  const uid = (p) => `${p}${state.seq++}`;

  // The detailed controls (including callbacks holding a point or fixture)
  // work on these copies from their first write. Host builds and recovery read
  // the original editor state, which still contains the Simple draft's rig.
  const detailFields = ["dims", "motion", "rig", "scenes", "palette", "levelCurve", "curtains", "fixtureAlternatives", "fixtureGroups", "sl", "slLive"];
  const detailValues = () => Object.fromEntries(detailFields.map(key => [key, state[key]]));
  let detailPreview = null;
  function withoutDetailPreview(read) {
    if (!detailPreview) return read();
    const preview = detailPreview, working = detailValues();
    detailPreview = null;
    Object.assign(state, preview.original);
    try { return read(); }
    finally { Object.assign(state, working); detailPreview = preview; }
  }
  function openDetailPreview(sceneId, cueId, cue, timing) {
    const original = detailValues();
    const working = structuredClone(original);
    const row = working.scenes.find(sc => sc.id === sceneId);
    const q = row?.lxq.find(q => q.id === cueId);
    if (!row || (cueId && !q)) return false;
    stop(); lxFollowCancel(); lxFadeStop();
    if (q) { q.cue = structuredClone(cue); if (timing) q.timing = structuredClone(timing); }
    else row.cue = structuredClone(cue);
    Object.assign(state, working);
    detailPreview = { original, sceneId, cueId, start: snapshot(null) };
    return true;
  }
  function cancelWheelCommit() { clearTimeout(wheelTimer); wheelTimer = 0; state.spreadHint = null; }
  function closeDetailPreview() {
    if (!detailPreview) return;
    cancelWheelCommit();
    detailGesture = null;
    state.drag = null;
    cancelPendingDraw();
    Object.assign(state, detailPreview.original);
    detailPreview = null;
  }
  let detailGesture = null;
  function cancelDetailGesture() {
    if (!detailPreview || (!detailGesture && !wheelTimer)) return false;
    detailGesture = null;
    window.GAMMA_SIMPLE_LIGHT_UI.resetDetail();
    return true;
  }
  function bindDetailColor(input, preview, change) {
    const initial = input.value;
    input.oninput = () => {
      if (detailPreview) detailGesture = input;
      preview();
    };
    input.onchange = () => {
      if (detailPreview && input.value === initial) {
        cancelDetailGesture();
        return;
      }
      detailGesture = null;
      change();
    };
    input.onblur = () => { if (detailGesture === input) cancelDetailGesture(); };
  }

  /* ---------- 履歴（モーダル内Undo） ---------- */
  /* R-11（2026-09-17）: 灯体グループも履歴に含める。含めないと「戻る」でグループだけ取り残される。 */
  // H-22: immutable, private history parts. Reuse unchanged strings rather than
  // retaining the full (often multi-MB) scenes JSON in each of the 100 entries.
  const snapshot = (previous = baseline) => {
    const values = { dims: state.dims, motion: state.motion, rig: state.rig, scenes: state.scenes, palette: state.palette, levelCurve: state.levelCurve, curtains: state.curtains, fixtureAlternatives: state.fixtureAlternatives, fixtureGroups: state.fixtureGroups, designVersion: state.designVersion, migrationKey: state.migrationKey, positionLayoutRollbackKey: state.positionLayoutRollbackKey };
    const parts = {};
    for (const [key, value] of Object.entries(values)) {
      const json = JSON.stringify(value);
      // Match JSON.stringify(object): undefined properties are omitted.
      if (json !== undefined) parts[key] = json === previous?.[key] ? previous[key] : json;
    }
    return sameSnapshot(parts, previous) ? previous : Object.freeze(parts);
  };
  function sameSnapshot(a, b) {
    return a === b || Boolean(a && b && Object.keys(a).length === Object.keys(b).length
      && Object.keys(a).every(key => a[key] === b[key]));
  }
  function readSnapshot(entry) {
    return Object.fromEntries(Object.entries(entry).map(([key, json]) => [key, JSON.parse(json)]));
  }
  // Compare only lighting content. Scene names and stage pieces are supplied by the host
  // and may change without an LX edit; undoing the last edit must also clear the prompt.
  const applyFingerprint = () => withoutDetailPreview(editorFingerprint);
  const editorFingerprint = (rig = state.rig) => JSON.stringify({ dims: state.dims, motion: state.motion, rig,
    scenes: state.scenes.map(sc => ({ id: sc.id, lx: sc.lx, lxq: sc.lxq,
      entry: sc.entry, cue: sc.cue })), palette: state.palette,
    levelCurve: state.levelCurve, curtains: state.curtains,
    fixtureAlternatives: state.fixtureAlternatives, fixtureGroups: state.fixtureGroups, designVersion: state.designVersion,
    positionLayoutRollbackKey: state.positionLayoutRollbackKey, migrationKey: state.migrationKey, designName: state.designName },
    (_key, value) => value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value);
  let appliedFingerprint = applyFingerprint();
  function markApplied() { appliedFingerprint = applyFingerprint(); state.dirty = false; }
  let cueSyncPending = false;
  function setCueSyncPending(value) { cueSyncPending = Boolean(value); refreshApplyState(); }
  function refreshApplyState() {
    state.dirty = applyFingerprint() !== appliedFingerprint;
    const button = $("apply");
    if (button) {
      button.disabled = !!detailPreview || (!state.dirty && !cueSyncPending);
      button.classList.toggle("needs-apply", state.dirty || cueSyncPending);
      button.title = state.dirty || cueSyncPending
        ? "変更した配置と照明デザインを現在のショーのLXキューへ適用"
        : "未適用の変更はありません";
    }
    return state.dirty || cueSyncPending;
  }
  /* いま画面に出ている状態（＝最後に commit した時点）の控え。
     履歴へ積みたいのは「変更<b>前</b>」の状態だが、commit は変更が済んだ後に呼ばれるので、
     その時点から変更前を作り直せない。そこで直前の状態をここに1つ持っておく。
     2026-09-13 修正: これが無く「変更<b>後</b>」を積んでいたため、1回目の「元に戻す」が
     いまと同じ状態の復元になり、以降もずっと1手ぶんずれていた（色を変えて押しても戻らない）。 */
  let baseline = snapshot(null);
  function pushHistory(entry) {
    state.history.push(entry);
    if (state.history.length > 100) state.history.shift();
  }
  function commit(label) {
    if (detailPreview) { commitDetailPreview(); return; }
    if (sameSnapshot(snapshot(), baseline)) { renderAll(); return; }
    window.dispatchEvent(new Event("gamma-light-draft-edit"));
    if (lxFade) lxFadeStop();
    lxFollowCancel();
    syncFixedSetupEdits();
    syncMirrorBallTargets();           // 球を狙うピンの代表点を球の中心へ（2026-10-03）
    lxSyncEditing();                   // 編集中のキューへ書き戻してから記録する（2026-09-13）
    pushHistory(baseline);             // 変更前を記録する
    baseline = snapshot();             // ここからが次の「変更前」
    state.future.length = 0;
    state.dirty = true;
    if (label) toast(label, "元に戻す", undo);
    renderAll();
  }
  function detailPreviewChanged(preview) {
    return !sameSnapshot(snapshot(preview.start), preview.start);
  }
  function prepareDetailCandidate() {
    const preview = detailPreview;
    detailGesture = null;
    cancelWheelCommit();
    if (!preview || !detailPreviewChanged(preview)) return false;
    syncFixedSetupEdits(preview.start);
    return true;
  }
  function commitDetailPreview() {
    if (!prepareDetailCandidate()) { renderAll(); return; }
    window.GAMMA_SIMPLE_LIGHT_UI.commitDetail();
  }
  function syncFixedSetupEdits(start = baseline) {
    const before = readSnapshot(start);
    const previous = before.scenes.find(sc => sc.id === scene().id);
    const current = cue();
    const editingId = detailPreview ? detailPreview.cueId : viewedCueIds.get(scene().id);
    const previousCue = (previous?.lxq || []).find(q => q.id === editingId)?.cue || previous?.cue;
    for (const fixture of state.rig.fixtures) {
      if (fixture.kind !== 'fixed') continue;
      const light = current.lights[fixture.id], old = previousCue?.lights?.[fixture.id];
      if (!light || !old) continue;
      // Propagate only authored fields. A color edit must not repair old aim differences.
      const patch = {};
      for (const key of (fixture.cueColor ? ['surface','path'] : ['surface', 'color', 'path']))
        if (light[key] !== undefined && JSON.stringify(light[key]) !== JSON.stringify(old[key]))
          patch[key] = JSON.parse(JSON.stringify(light[key]));
      if (!Object.keys(patch).length) continue;
      const edits = window.GAMMA_LIGHT_MODEL.fixedSetupDelta(old, light).filter(edit=>!fixture.cueColor || edit.path[0]!=='color');
      if (detailPreview && fixture.fixedSetup) {
        window.GAMMA_LIGHT_MODEL.patchFixedSetup({cue:{lights:{[fixture.id]:fixture.fixedSetup}}},fixture.id,edits);
      } else fixture.fixedSetup = { ...fixture.fixedSetup, ...patch };
      for (const row of [...state.scenes, ...(state.fixtureAlternatives || []).map(item => item.native)])
        window.GAMMA_LIGHT_MODEL.patchFixedSetup(row, fixture.id, edits);
    }
  }
  // The host owns scene numbering, membership and stage pieces. History owns LX edits.
  let restoreSceneContext = null;
  function setSceneContextRestorer(restoreContext) { restoreSceneContext = restoreContext; }
  function restore(entry) {
    const o = readSnapshot(entry);
    state.fixtureAlternatives = o.fixtureAlternatives || [];
    state.motion = o.motion;
    if (o.dims) state.dims = o.dims; state.rig = o.rig; state.scenes = o.scenes; if (o.palette) state.palette = cleanPalette(o.palette);
    // 強さの効き方。目盛りの数が合うものだけ受け取る（古い記録には無い＝そのときはリニアのまま）
    if (Array.isArray(o.levelCurve) && o.levelCurve.length === LEVEL_CURVE_POINTS) state.levelCurve = o.levelCurve.slice();
    if (o.curtains) state.curtains = { ...state.curtains, ...o.curtains };
    if (Array.isArray(o.fixtureGroups)) state.fixtureGroups = o.fixtureGroups;   // R-11
    if ([1, 2, 3, 4].includes(o.designVersion)) state.designVersion = o.designVersion;
    if (o.migrationKey === null || (typeof o.migrationKey === "string" && migrationRecords.has(o.migrationKey))) state.migrationKey = o.migrationKey;
    if(o.positionLayoutRollbackKey===null || migrationRecords.has(o.positionLayoutRollbackKey))state.positionLayoutRollbackKey=o.positionLayoutRollbackKey;
    state.sel = new Set([...state.sel].filter(fixtureById));
    state.selEquipment = null;
    if (state.selTruss && !E.trussById(state.rig, state.selTruss)) state.selTruss = null;
    state.aimMirror = null;
    restoreSceneContext?.();
    state.dirty = true;
    renderAll();
  }
  /* 戻す・やり直すでも控えを更新する。控えがずれると、次の commit で積む「変更前」が狂う。 */
  let historyComposing = false;
  document.addEventListener("compositionstart", () => { historyComposing = true; }, true);
  document.addEventListener("compositionend", () => { historyComposing = false; }, true);
  window.addEventListener("blur", () => { historyComposing = false; });
  function historyAllowed(event) {
    if (historyComposing || event?.defaultPrevented || event?.isComposing || event?.keyCode === 229) return false;
    if (!$('dialog')?.hidden || state.drag || playbackPreviewActive) return false;
    // embed.js supplies the host's single owner guard. Standalone lighting keeps
    // its local history without exposing an iframe directly to native code.
    return window.GAMMA_LIGHT_HISTORY_ALLOWED ? window.GAMMA_LIGHT_HISTORY_ALLOWED(event) : true;
  }
  function undo(event) { if (!historyAllowed(event) || !state.history.length) return false; window.dispatchEvent(new Event("gamma-light-draft-edit")); state.future.push(baseline); const json = state.history.pop(); restore(json); baseline = snapshot(); return true; }
  function redo(event) { if (!historyAllowed(event) || !state.future.length) return false; window.dispatchEvent(new Event("gamma-light-draft-edit")); pushHistory(baseline); const json = state.future.pop(); restore(json); baseline = snapshot(); return true; }

  /* ---------- 常設の表示欄 / dialog ---------- */
  /* R-01（2026-09-17 本人要望）: 画面下に浮くポップアップをやめ、
     「灯体情報」パネルの一番下にある常設の欄（#insp-log）へ最新の1件だけを書く。
     ・上からせり出す動きは付けない（最初から場所が空けてある）
     ・自動では消さない。次の操作で書き換わる
     ・「元に戻す」ボタンは置かない。取り消しはヘッダーの戻る（⌘Z）を使う
       → 呼び出し側の第2・第3引数（ボタンの文字と処理）は受け取るが使わない。
         古い呼び出しをそのまま動かすために引数は残してある。 */
  const LOG_EMPTY = "ここに操作の結果や注意が出ます";
  let logMessage = "";
  function toast(text, _actionLabel, _action) {
    const el = $("insp-log");
    if (!el) return;                       // 埋め込み以外の画面では欄が無いこともある
    const body = String(text == null ? "" : text);
    logMessage = body;
    el.textContent = body || LOG_EMPTY;
    el.dataset.empty = body ? "false" : "true";
    el.title = body;                       // 2行を超えたぶんは重ねて読めるようにする
  }
  function clearLog(expected) {
    // Compare the original message, not DOM text changed by the translator.
    if (expected !== undefined && logMessage !== expected) return;
    logMessage = "";
    const el = $("insp-log"); if (el) { el.textContent = LOG_EMPTY; el.dataset.empty = "true"; el.title = ""; }
  }
  function dialog(html, buttons, validate) {
    const d = $("dialog"); d.innerHTML = ""; d.hidden = false;
    const box = document.createElement("div"); box.className = "in gamma-light-dialog";
    const content=document.createElement("div");content.className="dialog-content";content.innerHTML=html;
    const dismiss=()=>{d.hidden=true;};
    const close=document.createElement("button");close.type="button";close.className="btn dialog-close gamma-close-glyph";close.textContent="×";close.setAttribute("aria-label","閉じる");close.onclick=dismiss;
    box.append(close);
    // Keep timing context visible while its fields scroll in a low window.
    const title=content.querySelector(":scope > .ptitle");
    if(content.querySelector(".lxt-grid") && title) {title.classList.add("dialog-title");box.append(title);}
    box.append(content);
    const acts = document.createElement("div"); acts.className = "acts";
    buttons.forEach(([label, fn, cls]) => { const b = document.createElement("button"); b.className = "btn " + (cls || ""); b.textContent = label; b.onclick = () => { if (fn && validate && !validate()) return; dismiss(); fn && fn(); }; acts.append(b); });
    box.append(acts); d.append(box);
    /* 外側（暗いところ）を押したら閉じる（2026-09-13 本人要望）。
       中身の上で押して外で離した場合に閉じないよう、押した場所も見る。
       閉じるだけで、ボタンに付いている処理は動かさない＝「やめる」と同じ扱い。 */
    let downOnBackdrop = false;
    d.onpointerdown = (ev) => { downOnBackdrop = ev.target === d; };
    d.onpointerup = (ev) => { if (downOnBackdrop && ev.target === d) dismiss(); downOnBackdrop = false; };
  }

  /* ---------- 幾何: キャンバスの箱 ---------- */
  const plan = $("plan"), secF = $("secF"), secL = $("secL"), secR = $("secR");
  const pctx = plan.getContext("2d");
  const displayCanvasSizes = new WeakMap();
  // View-only invalidation: never persist deferred paints in the show/draft.
  const detailCanvases = [plan, secF, secL, secR];
  const pendingDetailPaint = new Set(detailCanvases);
  function detailCanvasVisible(c) {
    if (document.hidden || !c.offsetWidth || !c.offsetHeight) return false;
    // An embedded document can retain its own layout while its host tab is hidden.
    const frame = window.frameElement;
    if (frame && (!frame.offsetWidth || !frame.offsetHeight || frame.hidden)) return false;
    return getComputedStyle(c).visibility === "visible";
  }
  const logicalWidth = c => displayCanvasSizes.get(c)?.width ?? c.width;
  const logicalHeight = c => displayCanvasSizes.get(c)?.height ?? c.height;
  /* 側面図は1枚。kind を差し替えて下手・上手を切り替える（2026-09-13 本人要望）。
     kind を見て描く・当てる処理がそのまま使えるので、図ごとの分岐は増えない。 */
  const SIDE = { cv: secL, ctx: secL.getContext("2d"), kind: "shimote" };
  const SIDE_R = { cv: secR, ctx: secR.getContext("2d"), kind: "kamite" };
  const SECS = [
    { cv: secF, ctx: secF.getContext("2d"), kind: "front" },
    SIDE,
    SIDE_R,
  ];
  const activeSections = () => state.mode === "place" ? SECS : SECS.filter((sec) => sec !== SIDE_R);
  let lastSelSig = null;              // 選び直しを見分けるための、選択中の灯の並び
  function applySideView(v) {
    state.sideView = v === "kamite" ? "kamite" : "shimote";
    // 配置では左右を同時に開く。照明デザインに戻ったときだけ、従来の切替位置を使う。
    SIDE.kind = state.mode === "place" ? "shimote" : state.sideView;
    document.querySelectorAll("#sidemode button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.side === state.sideView)));
  }
  function syncDistanceMetric() {
    const b = $("distance-mode"); if (!b) return;
    b.textContent = distanceMetric ? "奥行きの目盛り：実寸" : "奥行きの目盛り：固定";
    b.setAttribute("aria-pressed", String(distanceMetric));
    b.title = distanceMetric
      ? "客席方向の奥行きを実寸で表示。押すと固定の幅に切り替えます"
      : "客席方向の奥行きを固定の幅で表示。押すと実寸に切り替えます";
  }
  const secOf = (kind) => SECS.find((x) => x.kind === kind);
  /* 舞台の矩形（内部px）。キャンバスの実寸から毎回計算するので、
     モーダルを広げても袖・客席の帯の比率が保たれる。 */
  /* 舞台の矩形は実寸の比率（幅:奥行き／奥行き:高さ／幅:高さ）を保って中央へ収める。
     T字配置で図ごとに縦横比が大きく違うので、余白の割合だけで決めると舞台が歪む。 */
  const fitBox = (avail, aspect) => {
    // A hidden/resizing figure can be smaller than its padding during scene sync.
    // Never feed a negative stage scale to Canvas geometry (WebKit IndexSizeError).
    const availableW=Math.max(1,avail.w),availableH=Math.max(1,avail.h);
    let w = availableW, h = w / aspect;
    if (h > availableH) { h = availableH; w = h * aspect; }
    return { x: Math.round(avail.x + (avail.w - w) / 2), y: Math.round(avail.y + (avail.h - h) / 2), w: Math.max(1,Math.round(w)), h: Math.max(1,Math.round(h)) };
  };
  /* 図の余白（CSS px。内部pxはこの2倍）。syncFigureSizes と planBox/secBox で同じ値を使う。
     平面図の左右は、舞台の外に出る横置き灯の印（B.x−60内部px）が入るぶん広め。 */
  /* 左右の余白は平面図・正面図・側面図で同じ値。そろえないと枠の幅が食い違う（2026-09-11 本人指摘）。
     2026-09-11 本人要望でさらに詰めた（38→32）。平面図の舞台の外に出るSSの印は SIDE_DX まで。 */
  const PAD = { planX: 32, planT: 20, planB: 46, secX: 32, secT: 14, secB: 15, headPlan: 26, headSec: 26, gap: 8 };
  const SIDE_VISIBLE_METRES = 2;
  let sectionScale = 1;
  const sideCropped = () => state.mode === "move" && !panelLayout.sideFull;
  const SIDE_DX = 24;   // 内部px。選択輪も平面図の左右余白に収める
  /* 前明かりは客席の上（舞台より手前）にある。実尺で描くと平面図に客席ぶんの帯が要り、
     そのぶん舞台が小さくなるので、SSと同じく「舞台の外に一定距離で並べる」描き方にする。
     本当の距離は番号の横と設定欄に数値で出す。 */
  const FRONT_DY = 58;        // 平面図: 舞台の手前端から下へ（内部px）。PAD.planB*2 に収まること
  const FRONT_DX_SEC = 30;    // 側面図: 選択輪が端で欠けない位置
  /* 客席へ向けた狙い点（surface: "house"）は舞台の外(y > D)にある。前明かりと同じく、
     平面図では舞台の手前端の下の客席帯に、側面図では手前端の外に「一定距離」で出す（実距離は数値で）。
     P を包んで舞台の外の点だけ置き換える。灯体の位置には使わない（前明かりの光の出どころは従来どおり）。
     2026-09-13 本人要望「当てる場所に客席方面を足す」。 */
  const HOUSE_DY = 30;        // 平面図: 手前端から下へ（内部px）。前明かりの列(FRONT_DY)より手前
  const houseProjPlan = (P, B) => (w) => { const q = P(w); if (!distanceMetric && w && w.y > state.dims.D + 1e-6) q.Y = B.y + B.h + HOUSE_DY; return q; };
  const houseProjSide = (P) => (w) => {
    const q = P(w); const D = state.dims.D;
    if (!distanceMetric && w && w.y > D + 1e-6) { const fx = P({ x: 0, y: D, z: 0 }).X, bx = P({ x: 0, y: 0, z: 0 }).X; q.X = fx + Math.sign(fx - bx || 1) * FRONT_DX_SEC; }
    return q;
  };
  const isFront = (f) => f.mount.type === "front" || f.mount.type === "position" && window.GAMMA_LIGHT_MODEL?.positionNames?.record(state.rig,f.mount.positionId)?.kind === "front-side";
  const shapeOf = (m) => (m.type === "truss" ? "square" : m.type === "floor" ? "circle" : m.type === "front" ? "tri" : m.type === "cyc" ? "bar" : "diamond");
  const markShapeOf = (f) => (E.isLaser && E.isLaser(f)) ? "diamond" : (E.isMirrorBall && E.isMirrorBall(f)) ? "ball" : shapeOf(f.mount);   // ミラーボール（2026-10-03）
  const planBox = () => {
    const w = logicalWidth(plan), h = logicalHeight(plan), d = state.dims;
    const padX = PAD.planX * 2, padT = PAD.planT * 2, padB = PAD.planB * 2;
    if(state.rig.simpleLighting?.presetId==='round44') {
      const radius=Math.max(d.W/2,d.D/2);
      const scale=Math.min((w-2*padX)/(2*radius),(h-padT-padB)/(2*radius));
      return {x:w/2-d.W*scale/2,y:padT+(h-padT-padB)/2-d.D*scale/2,w:d.W*scale,h:d.D*scale};
    }
    const b=fitBox({ x: padX, y: padT, w: w - padX * 2, h: h - padT - padB }, d.W / (d.D+(distanceMetric?12:0)));
    if(distanceMetric)b.h*=d.D/(d.D+12);return b;
  };
  // kind: "front"（横軸＝幅）／"shimote"・"kamite"（横軸＝奥行き）。縦軸はどちらも高さ
  const secBox = (cv, kind) => {
    const d = state.dims, padX = PAD.secX * 2;
    const avail = { x: padX, y: PAD.secT * 2, w: logicalWidth(cv) - padX * 2, h: logicalHeight(cv) - (PAD.secT + PAD.secB) * 2 };
    if(state.rig.simpleLighting?.presetId==='round44') {
      const radius=Math.max(d.W/2,d.D/2);
      const b=fitBox(avail,2*radius/d.H),axis=kind==='front'?d.W:d.D;
      return {x:b.x+(2*radius-axis)*b.w/(4*radius),y:b.y,w:b.w*axis/(2*radius),h:b.h};
    }
    if(kind!=="front" && sideCropped()) {
      // Crop above the performers without shrinking metres or moving the floor.
      avail.h=Math.round(d.H*sectionScale)*2;
      avail.y=logicalHeight(cv)-PAD.secB*2-avail.h;
    }
    const b=fitBox(avail, (kind === "front" ? d.W : d.D+(distanceMetric?12:0)) / d.H);
    if(kind==="front" && state.front3d) {
      const seat=state.frontSeats?.[state.seat] || E.FRONT_SEATS[state.seat] || E.FRONT_SEATS.center;
      // The seat changes perspective, not the blank margin below the front edge.
      b.y+=logicalHeight(cv)-PAD.secB*2-E.frontPerspSetup(d,b,seat).bottomY;
    }
    if(distanceMetric&&kind!=="front"){const extra=b.w*12/(d.D+12);b.w-=extra;if(kind==="shimote")b.x+=extra;}return b;
  };
  /* 凸の形で、4図すべてを**同じ縮尺**（1mがどの図でも同じ長さ）にする（2026-09-11 本人要望）。
     下段（下手・正面・上手）は縦軸がどれも高さなので、高さの目盛りが横一直線にそろう。
     上に載る平面図は正面図と同じ幅（＝同じ間口）なので、真上と正面で灯体が同じ横位置に立つ。
       横に要る量 = (D + W + D)×s ＋ 余白と隙間
       縦に要る量 = (D + H)×s ＋ 見出しと余白
     s（1mあたりのpx）はその2つの小さいほう。 */
  function syncFigureSizes() {
    const g = document.querySelector(".figgrid"); if (!g) return;
    const planPanel = plan.closest(".planwrap");
    // Clear move-only sizes before measuring the viewport on tab/solo transitions.
    for (const panel of [planPanel, secF.closest('.sec')]) panel.style.height = '';
    g.style.minHeight=""; // Measure the available viewport, not the previous manual overflow.
    const r = g.getBoundingClientRect(); if (!r.width || !r.height) return;
    const d = state.dims;
    g.classList.toggle("side-cropped",sideCropped());
    g.classList.toggle("detail-columns",state.mode === "move");
    const headSec=Math.max(PAD.headSec,document.querySelector(".sec.front .sechead").getBoundingClientRect().height+2);
    const headPlan = state.mode === "place"
      ? Math.max(PAD.headPlan, planPanel.querySelector(".viewhead").getBoundingClientRect().height + 2)
      : PAD.headPlan;
    if (state.mode === "move" && state.soloFigure !== "side") {
      const solo = state.soloFigure;
      const single=document.documentElement.dataset.lightPanelStyle==='single';
      const side=document.documentElement.dataset.lightPanelSide;
      const stacked = !solo && innerWidth <= 600 && document.documentElement.hasAttribute("data-light-coarse-pointer");
      const {left,right,mid,leftMin} = stacked
        ? {left:r.width, right:0, mid:r.width, leftMin:0}
        : LIGHT_LAYOUT.columns(r.width,document.documentElement.hasAttribute('data-gamma-embedded')?parent.innerHeight:innerHeight,lightWidths.get(innerWidth)??{},single,solo,0,side);
      const heights = FIGURE_VIEW.split(r.height, figureSplit);
      const height = solo ? Math.max(160, r.height) : heights.available + PAD.gap;
      // The row frames depend only on viewport height. Each canvas contains its drawing.
      g.style.minHeight = height + 'px';
      g.style.setProperty('--detail-top-height', heights.top + 'px');
      g.style.setProperty('--detail-left-width', left + 'px');
      g.style.setProperty('--detail-mid-width', mid + 'px');
      g.style.setProperty('--detail-right-width', right + 'px');
      g.style.setProperty('--band', r.width + 'px');
      $("modal").style.setProperty('--band', r.width + 'px');
      for (const [canvas, kind, head] of [[plan,'plan',PAD.headPlan],[secF,'front',headSec]]) {
        const panel = canvas.closest('.planwrap,.sec');
        const top = state.figuresSwapped ? kind === 'front' : kind === 'plan';
        const frameHeight = solo ? height : top ? heights.top : heights.available - heights.top;
        panel.style.width = mid + 'px'; panel.style.height = frameHeight + 'px';
        canvas.style.height = Math.max(1, frameHeight - head - 2) + 'px';
      }
      const sideMetres = sideCropped() ? Math.min(d.H,SIDE_VISIBLE_METRES) : d.H;
      const rail=left||right;
      const sideScale = Math.max(1, Math.min((rail - PAD.secX * 2) / d.D, (height - PANEL_MIN_WIDTH - PAD.headSec - PAD.gap - PAD.secT - PAD.secB) / sideMetres));
      sectionScale = sideScale;
      const sideH = Math.round(sideMetres * sideScale) + PAD.secT + PAD.secB;
      secL.style.height = sideH + 'px'; secL.parentElement.style.width = rail + 'px';
      const sideHead = Math.max(PAD.headSec, secL.parentElement.querySelector('.sechead').getBoundingClientRect().height);
      const sideReserved = sideH + sideHead + PAD.gap;
      g.style.setProperty('--side-reserved', sideReserved + 'px');
      g.style.setProperty('--detail-panels-height', Math.max(0, height - sideReserved) + 'px');
      const lc = document.querySelector('.leftcol'); lc.style.width = rail + 'px';
      const share = E.clamp(panelLayout.fixtureShare, .15, .85);
      for (const [id, width] of [['panel-fixtures',single?left:left * share],['panel-lxq',single?left:left * (1-share)],['panel-insp',single?left:right]]) {
        const panel=$(id);panel.style.width = width + 'px'; if(id !== 'panel-insp')panel.style.flexBasis=width+'px';
      }
      const leftHandleWidth=single?rail:left;
      const leftHandleMax=r.width-(single?0:right)-240-PAD.gap*(single?1:2);
      for (const [id,width,min,max] of [['light-left-resize',leftHandleWidth,leftMin,leftHandleMax],['light-right-resize',right,280,r.width-left-240-PAD.gap*2],['light-figure-resize',heights.top,heights.min,heights.max]]) {
        const handle=$(id);if(handle)for(const [name,value] of [['now',width],['min',min],['max',Math.max(min,max)]])handle.setAttribute('aria-value'+name,String(Math.round(value)));
      }
      return;
    }
    /* R-14（2026-09-17 本人要望）: 1枚だけ広げているときは、4図をそろえる尺ではなく
       その1枚が枠いっぱいになる尺で決める。4図の縮尺をそろえる意味が無い状態なので、
       ここだけ別計算にする（そろえたままだと広げても大きくならない）。 */
    if (state.soloFigure) {
      const k = state.soloFigure;
      const wNeed = k === "plan" ? d.W : k === "front" ? d.W : d.D;
      const hNeed = k === "plan" ? d.D : k === "side" && sideCropped() ? Math.min(d.H,SIDE_VISIBLE_METRES) : d.H;
      const padX = k === "plan" ? PAD.planX * 2 : PAD.secX * 2;
      const padY = k === "plan" ? PAD.headPlan + PAD.planT + PAD.planB : headSec + PAD.secT + PAD.secB;
      const inspectorWidth=$("panel-insp").getBoundingClientRect().width;
      const leftWidth=k === "plan" && state.mode === "move" ? document.querySelector(".leftcol").getBoundingClientRect().width : 0;
      const figureWidth=Math.max(0,r.width-inspectorWidth-leftWidth-PAD.gap*(leftWidth ? 2 : 1));
      const s2 = Math.max(6, Math.min((figureWidth - padX) / wNeed, (r.height - padY) / hNeed));
      if(k === "side") sectionScale=s2;
      const box = k === "plan" ? plan : k === "front" ? secF : secL;
      const setPx = (elm, prop, v) => { const now = parseFloat(elm.style[prop]) || 0; if (Math.abs(now - v) > 1) elm.style[prop] = v + "px"; };
      setPx(box.closest(".planwrap,.sec"), "width", Math.round(wNeed * s2) + padX);
      setPx(box, "height", Math.round(hNeed * s2) + (k === "plan" ? PAD.planT + PAD.planB : PAD.secT + PAD.secB));
      return;
    }
    const chromeW = PAD.planX * 2 + PAD.secX * 4 + PAD.gap * 2;
    const chromeH = headPlan + PAD.planT + PAD.planB + PAD.gap + headSec + PAD.secT + PAD.secB;
    const worldW = d.W + d.D * 2;
    const heightScale = (r.height - chromeH) / (d.D + d.H);
    const minScale = Math.max(6, (192 - PAD.secX * 2) / d.D, (240 - PAD.planX * 2) / d.W);
    const maxExtra = Math.max(0, r.width - chromeW - worldW * minScale);
    let effectiveExtra = Math.min(panelLayout.leftExtra, maxExtra);
    const minLeftWidth = PANEL_MIN_WIDTH * 2;
    let s = 6, sideW = 0;
    /* 小さい画面でも一覧とキューの最小幅を保つ。希望幅が画面に収まらない間は
       実際に収まる値で表示し、保存した希望幅は画面を広げたときに戻す。 */
    for (let i = 0; i < 5; i++) {
      s = Math.max(6, Math.min((r.width - chromeW - effectiveExtra) / worldW, heightScale));
      sideW = Math.round(d.D * s) + PAD.secX * 2;
      effectiveExtra = Math.min(maxExtra, Math.max(panelLayout.leftExtra, minLeftWidth - sideW, 0));
    }
    s = Math.max(6, Math.min((r.width - chromeW - effectiveExtra) / worldW, heightScale));
    /* E1-#18（横幅を使い切る）: 高さで縮尺が決まって横が余るときは、余りを左のパネル（灯体一覧・LXキュー）へ回す。
       図の縮尺は変えない（4図を同じ縮尺にする約束のまま）。一覧が広がりすぎないよう左列は AUTO_LEFT_MAX までにし、
       それ以上の余りは今までどおり左右の余白にする。手で広げた幅（leftExtra）のほうが大きければそちらを使う。 */
    if (s >= heightScale - 1e-6) {
      const AUTO_LEFT_MAX = 760;
      const sideNow = Math.round(d.D * s) + PAD.secX * 2;
      const leftover = Math.floor(r.width - chromeW - effectiveExtra - worldW * s);
      const room = Math.max(0, AUTO_LEFT_MAX - (sideNow + effectiveExtra));
      if (leftover > 0 && room > 0) effectiveExtra += Math.min(leftover, room);
    }
    let inspectorW = Math.round(d.D*s)+PAD.secX*2;
    if(state.mode === "move") {
      const available = r.width-PAD.gap*2;
      const manual = panelLayout.leftWidth > 0 || panelLayout.rightWidth > 0;
      inspectorW=E.clamp(panelLayout.rightWidth || inspectorW,280,Math.max(280,available-320-240));
      const requestedLeft=E.clamp(panelLayout.leftWidth || (Math.round(d.D*s)+PAD.secX*2+effectiveExtra),320,Math.max(320,available-inspectorW-240));
      const widthScale=Math.min((available-inspectorW-requestedLeft-PAD.planX*2)/d.W,
        (available-inspectorW-PAD.planX*2-PAD.secX*2)/(d.W+d.D));
      s=Math.max(6,manual ? widthScale : Math.min(s,widthScale));
      effectiveExtra=Math.max(0,available-inspectorW-(Math.round(d.W*s)+PAD.planX*2)-(Math.round(d.D*s)+PAD.secX*2));
    }
    const set = (elm, prop, v) => { const now = parseFloat(elm.style[prop]) || 0; if (Math.abs(now - v) > 1) elm.style[prop] = v + "px"; };
    // 上帯・シーン行を図と同じ幅の帯へ寄せる。窓を変えても縦に揃う
    const band = Math.round((d.W + d.D * 2) * s) + chromeW + effectiveExtra;
    const modal = $("modal"); if (modal) modal.style.setProperty("--band", band + "px");
    sectionScale=s;
    const secH = Math.round(d.H * s) + PAD.secT + PAD.secB;
    const sideH = sideCropped() ? Math.round(Math.min(d.H,SIDE_VISIBLE_METRES)*s)+PAD.secT+PAD.secB : secH;
    const sideHead=document.querySelector(".sec.side.l .sechead").getBoundingClientRect().height+2;
    g.style.setProperty("--side-reserved",(sideH+sideHead+PAD.gap)+"px");
    sideW = Math.round(d.D * s) + PAD.secX * 2;
    const leftW = sideW + effectiveExtra, panelWidth = leftW;
    const minShare = panelWidth > 0 ? Math.min(0.5, PANEL_MIN_WIDTH / panelWidth) : 0.5;
    const share = E.clamp(panelLayout.fixtureShare, minShare, 1 - minShare);
    const fixtureW = Math.round(panelWidth * share), lxqW = Math.max(PANEL_MIN_WIDTH, panelWidth - fixtureW);
    const midW = Math.round(d.W * s) + PAD.planX * 2;
    const planH = Math.round(d.D * s) + PAD.planT + PAD.planB;
    set(planPanel, "width", midW);
    set(plan, "height", planH);
    if (state.mode === "place") g.style.setProperty("--placement-plan-height", (headPlan + planH) + "px");
    set(secF.closest(".sec"), "width", midW); set(secF, "height", secH);
    set(secL.parentElement, "width", leftW); set(secL, "height", sideH);
    set(secR.parentElement, "width", sideW); set(secR, "height", secH);
    // 灯体一覧・LXキュー・下手側面図は、設定した可変幅を共有する。
    { const lc = document.querySelector(".leftcol"); if (lc) set(lc, "width", leftW); }
    const fixturesPanel = $("panel-fixtures"), lxqPanel = $("panel-lxq");
    const visibleFixtureWidth = state.mode === "move" ? fixtureW : leftW;
    if (fixturesPanel) { set(fixturesPanel, "width", visibleFixtureWidth); fixturesPanel.style.flexBasis = visibleFixtureWidth + "px"; }
    if (lxqPanel) { set(lxqPanel, "width", lxqW); lxqPanel.style.flexBasis = lxqW + "px"; }
    set($("panel-insp"), "width", inspectorW);
    g.style.minHeight="";
    for(const [id,width] of [["light-left-resize",leftW],["light-right-resize",inspectorW]]) {
      const handle=$(id);if(handle){handle.setAttribute("aria-valuenow",String(Math.round(width)));handle.setAttribute("aria-valuemax",String(Math.round(r.width-(id.includes("left")?inspectorW:leftW)-240-PAD.gap*2)));}
    }
    if(Math.abs(Math.max(PAD.headSec,document.querySelector(".sec.front .sechead").getBoundingClientRect().height+2)-headSec)>1)refreshPanelLayout();
  }
  const positionPlanProjector=(P,B)=>(w)=>{const q=P(w);if(!distanceMetric){if(w.x < -state.dims.W/2)q.X=B.x-SIDE_DX;else if(w.x>state.dims.W/2)q.X=B.x+B.w+SIDE_DX;if(w.y<0)q.Y=B.y-24;else if(w.y>state.dims.D)q.Y=B.y+B.h+FRONT_DY;}return q;};
  const planProj = () => E.makePlanProjector(state.dims, planBox());
  // Backing pixels follow the display size and resolution preference, never zoom.
  function resizeDisplayBacking(c) {
    if (!detailCanvasVisible(c)) { pendingDetailPaint.add(c); return; }
    const size = displayCanvasSizes.get(c); if (!size) return;
    const { width, height } = size, factor = window.GAMMA_RENDER_RESOLUTION?.factor() || 1;
    const backingWidth = Math.max(1, Math.round(width * factor)), backingHeight = Math.max(1, Math.round(height * factor));
    if (c.width !== backingWidth || c.height !== backingHeight) { c.width = backingWidth; c.height = backingHeight; }
    const ctx=c.getContext("2d");
    ctx.setTransform(c.width / width, 0, 0, c.height / height, 0, 0);
    figureViews?.paint(c,ctx,width,height,surface("#0d0c0b"));
  }
  function syncCanvasSize({ deferBacking = false } = {}) {
    const previousScale = sectionScale;
    syncFigureSizes();   // 先に各図の表示高さを決めてから内部解像度を合わせる
    figureViews?.sync();
    const fit = (c) => {
      // Camera CSS transforms must never feed back into backing size / logical coordinates.
      const r = { width:c.offsetWidth, height:c.offsetHeight }; if (!r.width || !r.height) return;
      const width = Math.max(300, Math.round(r.width * 2)), height = Math.max(2, Math.round(r.height * 2));
      const previous = displayCanvasSizes.get(c);
      if (!previous || previous.width !== width || previous.height !== height) pendingDetailPaint.add(c);
      displayCanvasSizes.set(c, { width, height });
      if (!deferBacking) resizeDisplayBacking(c);
    };
    [plan, secL, secF, secR].forEach(fit);
    if (previousScale !== sectionScale) detailCanvases.forEach(c => pendingDetailPaint.add(c));
  }
  let panelResizeRaf = 0;
  function refreshPanelLayout() {
    if (panelResizeRaf) return;
    panelResizeRaf = requestAnimationFrame(() => {
      panelResizeRaf = 0;
      // Window and element resize share this reservation. Measuring must not
      // clear a settled backing canvas when the observer only echoes our layout.
      syncCanvasSize({ deferBacking: true });
      // Keep renderListContent's width-dependent column choice without rebuilding
      // the list or dispatching an edit (which also repaints the simple preview).
      const list = $("list");
      list.classList.toggle("cols2", list.clientWidth >= 230);
      drawDetailFigures(true);
      scheduleFigbarFit();
    });
  }
  const figureLayoutObserver = new ResizeObserver(refreshPanelLayout);
  for (const node of [document.querySelector('.figgrid'), ...document.querySelectorAll('.sec.front .sechead,.sec.side.l .sechead'), ...detailCanvases, window.frameElement].filter(Boolean)) figureLayoutObserver.observe(node);
  document.addEventListener('visibilitychange', refreshPanelLayout);
  $("panel-layout-reset").onclick = () => {
    Object.assign(panelLayout, { leftExtra: 0, fixtureShare: 0.5 });
    lightWidths.reset();
    refreshPanelLayout(); savePanelLayout();
  };
  window.GAMMA_LIGHT_LAYOUT = Object.freeze({
    refresh:refreshPanelLayout,
    widths:lightWidths,
    reset(){Object.assign(panelLayout,{leftExtra:0,fixtureShare:.5});lightWidths.reset();figureSplit=.5;savePanelLayout();saveFigureSplit();refreshPanelLayout();}
  });
  // Shared panel-divider interaction: use displayed width at pointer-down, never a clamped saved value.
  window.GAMMA_LIGHT_PANEL_RESIZE = (handle,{read,change,reset,direction=1}) => {
    let drag=null;
    handle.addEventListener("pointerdown",e=>{if(e.button!==0)return;e.preventDefault();drag={x:e.clientX,width:read(),id:e.pointerId};handle.setPointerCapture(e.pointerId);});
    handle.addEventListener("pointermove",e=>{if(drag&&e.pointerId===drag.id)change(drag.width+(e.clientX-drag.x)*(typeof direction==='function'?direction():direction));});
    const end=()=>{drag=null;};handle.addEventListener("pointerup",end);handle.addEventListener("pointercancel",end);handle.addEventListener("lostpointercapture",end);
    handle.addEventListener("dblclick",reset);
    handle.addEventListener("keydown",e=>{if(e.key==="Home"){e.preventDefault();e.stopPropagation();reset();}else if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();e.stopPropagation();change(read()+(e.key==="ArrowRight"?16:-16)*(typeof direction==='function'?direction():direction));}});
  };
  for(const [side,label] of [["left","左列の幅"],["right","右列の幅"]]) {
    const handle=document.createElement("div");handle.id=`light-${side}-resize`;handle.className="light-column-resize";
    handle.tabIndex=0;handle.setAttribute("role","separator");handle.setAttribute("aria-orientation","vertical");handle.setAttribute("aria-label",label);handle.setAttribute("aria-valuemin",side==="left"?"320":"280");
    document.querySelector(".figgrid").append(handle);
    const railWidth=side=>(side==="left"?document.querySelector(".leftcol"):
      document.querySelector(".light-panel-right:not([hidden])")||$("panel-insp")).getBoundingClientRect().width;
    const read=()=>railWidth(side);
    window.GAMMA_LIGHT_PANEL_RESIZE(handle,{read,direction:()=>side==="left"?(document.documentElement.dataset.lightPanelStyle==='single'&&document.documentElement.dataset.lightPanelSide==='right'?-1:1):-1,
      change:width=>{
        const single=document.documentElement.dataset.lightPanelStyle==='single';
        const other=single?0:railWidth(side==='left'?'right':'left');
        const min=side==='left'&&!single?320:280;
        const max=document.querySelector(".figgrid").getBoundingClientRect().width-other-240-PAD.gap*(single?1:2);
        const next=E.clamp(width,min,Math.max(min,max));
        if(next===read())return;
        lightWidths.change(innerWidth,side,next,other);refreshPanelLayout();
      },
      reset:()=>{lightWidths.reset();refreshPanelLayout();}});
  }
  const figureDivider = document.createElement('div');
  figureDivider.id='light-figure-resize';figureDivider.className='light-figure-resize';figureDivider.tabIndex=0;
  figureDivider.setAttribute('role','separator');figureDivider.setAttribute('aria-orientation','horizontal');
  figureDivider.setAttribute('aria-label','平面図と正面図の高さ配分');
  document.querySelector('.figgrid').append(figureDivider);
  const resizeFigures = height => {
    if(state.mode !== 'move' || state.soloFigure)return;
    const bounds=FIGURE_VIEW.split(document.querySelector('.figgrid').getBoundingClientRect().height,figureSplit);
    figureSplit=FIGURE_VIEW.ratio(E.clamp(height,bounds.min,bounds.max)/bounds.available);
    refreshPanelLayout();saveFigureSplit();
  };
  let figureResizeDrag=null;
  figureDivider.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;e.preventDefault();
    figureResizeDrag={id:e.pointerId,y:e.clientY,height:Number(figureDivider.getAttribute('aria-valuenow'))};figureDivider.setPointerCapture(e.pointerId);
  });
  figureDivider.addEventListener('pointermove',e=>{if(figureResizeDrag?.id===e.pointerId)resizeFigures(figureResizeDrag.height+e.clientY-figureResizeDrag.y);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])figureDivider.addEventListener(type,()=>{figureResizeDrag=null;});
  figureDivider.addEventListener('dblclick',()=>{figureSplit=.5;saveFigureSplit();refreshPanelLayout();});
  figureDivider.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const bounds=FIGURE_VIEW.split(document.querySelector('.figgrid').getBoundingClientRect().height,figureSplit);
    resizeFigures(e.key==='Home'?bounds.min:e.key==='End'?bounds.max:bounds.top+(e.key==='ArrowUp'?-1:1)*(e.shiftKey?64:16));
  });
  $("side-height").onclick=()=>{panelLayout.sideFull=!panelLayout.sideFull;savePanelLayout();renderAll();};
  const secProj = (sec) => (sec.kind === "front"
    ? (state.front3d
        ? E.makeFrontPerspProjector(state.dims, secBox(sec.cv, "front"), state.frontSeats?.[state.seat] || state.seat)
        : E.makeFrontFarProjector(state.dims, secBox(sec.cv, "front")))
    : E.makeSideProjector(state.dims, secBox(sec.cv, sec.kind), sec.kind));
  const positionSectionProjector=(P,canvas)=>w=>{const q=P(w);q.X=Math.max(24,Math.min(logicalWidth(canvas)-24,q.X));return q;};
  const canvasViewRect = c => figureViews?.rect(c) || c.getBoundingClientRect();
  const canvasPoint = (c, ev) => { const camera=typeof figureViews!=="undefined" && figureViews?.point(c,ev,logicalWidth(c),logicalHeight(c)); if(camera)return camera; const r = c.getBoundingClientRect(); return { X: (ev.clientX - r.left) * logicalWidth(c) / r.width, Y: (ev.clientY - r.top) * logicalHeight(c) / r.height }; };
  figureViews = FIGURE_VIEW.mount({
    redraw:()=>draw(), changed:()=>window.dispatchEvent(new Event("gamma-light-figure-view")),
    canvases:[plan,secF], enabled:()=>state.mode==='move', editing:()=>!!state.drag,
    aimWheel:(canvas,event)=>{if(canvas!==plan)return false;const h=hitHandle(canvasPoint(plan,event),houseProjPlan(planProj(),planBox()),['floor','air','house']);return !!h&&h.handle!=='r';},
    hit:(canvas,event)=>{const pt=canvasPoint(canvas,event);return fixtureLabelPointerAt(canvas,pt) || (canvas===plan ? hitFixturePlan(pt) || hitHandle(pt,houseProjPlan(planProj(),planBox()),['floor','air','house']) : hitFixtureSec(secOf('front'),pt) || hitHandle(pt,secProj(secOf('front')),['back','air','house'],secHandleProj(secProj(secOf('front')),'front')));},
    text:key=>{const host=window.parent!==window?window.parent:window;return host.SHOSAI_STAGE_I18N_MODEL?.text(host.document.documentElement.lang||'ja',key)||key;},
  });
  // 表示（番号・光・動く範囲・1mの線）。図が4つに増えたぶん、間引けるようにする
  const showOn = (key) => key === "path" || state.show[key] !== false;
  /* R-09: 駒は種類ごとに出し入れする。performer / set / curtain の3種類しかない。 */
  const showPiece = (pc) => showOn(pc && pc.kind === "performer" ? "performers"
    : pc && pc.kind === "curtain" ? "showcurtains" : "setpieces");

  const fixtureWorld = (f) => E.fixtureWorld(f, state.rig, state.dims);
  /* 固定灯は時間で動かない。向きは仕込みで決まるので、往復や円が付いていても止めた位置で描く
     （2026-09-11 本人判断で「動き」は固定灯では設定できない。古いデータの保険も兼ねる）。
     レーザーは2026-09-15の設計時点で「狙い＝既存パス（往復・円・鏡・組）がそのまま効く」想定だったが、
     isMoving の判定から外れていたため時計が常に0に固定され、狙いが動かなかった
     （2026-09-17 本人依頼で接続。既存データは path.kind が "still" しか持てなかったので、
     t を渡すようにしても見え方は変わらない＝互換）。 */
  const animatesAim = (fixture) => E.isMoving(fixture) || Boolean(E.isLaser && E.isLaser(fixture));
  const targetAt = (fid, t) => {
    const light = lightOf(fid), fixture = fixtureById(fid);
    /* P1の再現可能なランダム移動。P0 engine がある試作ページだけで解釈し、
       既存の path / 保存形式 / 本体の旧式のシーン全体アニメーションには一切手を入れない。 */
    const selectedPresetEngine = window.SELECTED_LIGHT_PRESETS_ENGINE;
    if (E.isMoving(fixture) && light && light.path && light.path.kind === "wander" && selectedPresetEngine) {
      const regions = selectedPresetEngine.buildVenueRegions(state.dims,
        state.venueMask && state.venueMask.audienceAreas);
      const point = selectedPresetEngine.wanderPoint(light.path, t, regions);
      if (point && point.coordinateSpace === "venue-m") return {
        x: E.clamp(E.finite(point.xM, state.dims.W / 2), -300, 300) - state.dims.W / 2,
        y: E.clamp(E.finite(point.yM, state.dims.D), -300, 300),
        z: E.clamp(E.finite(point.hM, 1.2), 0, state.dims.H),
      };
      if (point) return E.pointWorld(point, state.dims);
    }
    return E.targetAt(light, cueWithPeriods(), fid, animatesAim(fixture) ? t : 0, state.dims);
  };
  // rig-engine の周期表は固定なので、本試作の秒数（4/2/1）へ合わせるため speed を経由せず delay を秒数基準に
  function cueWithPeriods() { return cue(); }

  /* ---------- 強さ（調光） ----------
     0は消灯と同じ扱い（2026-09-13 本人決定）。on を false にしなくても、強さ0なら図から消える。
     一覧の「オン／オフ」も実際に光っているかで出し分ける（数字が0なのにオンと出ると読めないため）。 */
  const levelOf = (l) => E.levelOf(l);
  const isLit = (l) => E.isLit(l);
  const soloMuted = (fid) => state.mode === "move" && state.solo && !state.sel.has(fid);
  const visibleLight = (f, l) => Boolean(f) && !(state.rig.simpleLighting?.presetId==='round44'&&!(state.rig.simpleLighting.roundRigRevision>=2)&&f.emissionDisabled) && !soloMuted(f.id) && isLit(l);
  /* カーブは「動かせる点」で持つ（2026-09-13 本人要望「一点を動かしたら滑らかな弧になるように」）。
     0%・25%・50%・75%・100% の5点。横位置は固定で、縦だけドラッグして決める。
     以前はなぞった跡を33目盛りそのまま覚えていたので、線がガタついた。 */
  const LEVEL_CURVE_POINTS = 5;
  function resetLevelCurve() {
    state.levelCurve = Array.from({ length: LEVEL_CURVE_POINTS }, (_, i) => i / (LEVEL_CURVE_POINTS - 1));
  }
  resetLevelCurve();   // 既定はリニア。state の宣言直後ではなくここで呼ぶ（定数がまだ初期化前のため）
  /* 入力（0〜1）→ 出る明るさ（0〜1）。点と点の間は単調3次補間（Fritsch–Carlson）でつなぐ。
     ふつうの3次曲線と違って行き過ぎ（オーバーシュート）が出ないので、
     「つまみを上げたのに暗くなる」区間ができない。1点動かすとその周りが滑らかな弧になる。
     入力0は必ず0＝消灯（どう動かしても「0なのに光る」は作らせない）。 */
  function curveAt(x) {
    const p = state.levelCurve;
    if (!Array.isArray(p) || p.length < 2) return E.clamp(x, 0, 1);
    const n = p.length - 1, h = 1 / n;
    const t = E.clamp(x, 0, 1) * n;
    const i = Math.min(n - 1, Math.floor(t)), u = t - i;
    const d = []; for (let k = 0; k < n; k++) d.push((p[k + 1] - p[k]) / h);   // 各区間の傾き
    const m = new Array(n + 1);
    m[0] = d[0]; m[n] = d[n - 1];
    for (let k = 1; k < n; k++) m[k] = (d[k - 1] * d[k] <= 0) ? 0 : (d[k - 1] + d[k]) / 2;
    for (let k = 0; k < n; k++) {                                             // 行き過ぎを抑える
      if (d[k] === 0) { m[k] = 0; m[k + 1] = 0; continue; }
      const a = m[k] / d[k], b = m[k + 1] / d[k], q = a * a + b * b;
      if (q > 9) { const tau = 3 / Math.sqrt(q); m[k] = tau * a * d[k]; m[k + 1] = tau * b * d[k]; }
    }
    const u2 = u * u, u3 = u2 * u;
    return E.clamp((2 * u3 - 3 * u2 + 1) * p[i] + (u3 - 2 * u2 + u) * h * m[i]
      + (-2 * u3 + 3 * u2) * p[i + 1] + (u3 - u2) * h * m[i + 1], 0, 1);
  }
  // その灯が図の上でどれだけ濃く出るか（0〜1）。消灯・強さ0は0。
  const litFactor = (l) => (isLit(l) ? curveAt(levelOf(l) / 100) : 0);
  /* 動きの中で広がり・強さが変わる灯（levelTo / beamDegTo）は、いまの位相での値で描く。
     位相は位置の往復とまったく同じ式（rig-engine paramPhase）＝Aで始めの値、Bで終わりの値。 */
  // Editing uses the same static phase as the stage overview. Explicit timeline
  // samples and both players keep their real phase and strobe extinction.
  const stoppedEditPreview = () => state.mode === "move" && !state.play.on && !timelinePlaybackFrame && !playbackPreviewDrawing && !lxFade;
  const phaseOf = (f, l) => stoppedEditPreview() ? 0 : E.paramPhase(l, cue(), f.id, state.play.t);
  /* ストロボは往復（levelAt）とは別に、いまの瞬間だけ削る掛け算として上乗せする（2026-09-13 本人要望）。
     ムービングだけが持てる（配置パネルで種類を切り替えても、固定灯では箱ごと出さない）。 */
  const litFactorOf = (f, l) => (isLit(l) ? curveAt(E.levelAt(l, phaseOf(f, l)) / 100) * (stoppedEditPreview() ? 1 : E.strobeMul(l && l.strobe, state.play.t)) : 0);
  /* 第6弾（2026-09-27）: 終わりの色 colorTo を持つ灯は、いまの位相での色で描く（強さ・広がりと同じ位相）。描画は l.color を直読みしない。 */
  const colorOf = (f, l) => E.colorAt(l, phaseOf(f, l), f);
  /* ストロボの発生順（段・1始まり）。型パネルで並べている最中は、まだ当てていない並び（下書き）を
     見せる。それ以外は、いま当たっているキューの strobe.seq を見る。無ければ null＝出さない。 */
  const strobeStepOf = (fid) => {
    const draft = state.slpStepPreview;
    if (draft && Object.prototype.hasOwnProperty.call(draft, fid)) return draft[fid] + 1;
    const l = lightOf(fid), seq = l && l.on === true && l.strobe && l.strobe.on ? l.strobe.seq : null;
    return seq && Number.isFinite(Number(seq.rank)) ? Math.round(Number(seq.rank)) + 1 : null;
  };
  // 点ける。強さが0のまま点けても光らないので、そのときは全開に戻す
  function turnOn(fid) { if(state.rig.simpleLighting?.presetId==='round44'&&!(state.rig.simpleLighting.roundRigRevision>=2)&&state.rig?.fixtures?.find(f=>f.id===fid)?.emissionDisabled)return; if (isBallFixture(fid)) { ensureBallCue(fid, true); return; } ensureOn(fid); const l = lightOf(fid); if (l && levelOf(l) <= 0) setLight(fid, { level: 100 }); }
  const LEVEL_WORD = (v) => (v <= 0 ? "消灯" : v < 25 ? "かすか" : v < 55 ? "暗め" : v < 85 ? "普通" : "全開");

  /* 一覧や絞り込みに出す状態。未設定と消灯は分けず、どちらも「オフ」として見せる
     （2026-09-13 本人要望「つけるという表現はなしに／最初から全部オフに」）。
     データの上では未設定（on:null）のままなので、まとめて変更が「未設定は点けてから」を判断できる。 */
  const lightState = (fid) => { if(state.rig.simpleLighting?.presetId==='round44'&&!(state.rig.simpleLighting.roundRigRevision>=2)&&state.rig?.fixtures?.find(f=>f.id===fid)?.emissionDisabled)return "off"; const l = lightOf(fid); if (isBallFixture(fid)) return (!soloMuted(fid) && l && l.on === true) ? "on" : "off"; if (soloMuted(fid) || !l || l.on !== true || levelOf(l) <= 0) return "off"; return (l.path && l.path.kind !== "still") ? "move" : "on"; };
  const STATE_LABEL = { off: "オフ", on: "オン", move: "動き" };

  /* ---------- 配置の操作 ---------- */
  function addTruss(v) {
    const last = state.rig.trusses[state.rig.trusses.length - 1];
    const t = E.newTruss(uid("t"), v, last ? last.h : 6, "");
    if (!last) t.tentative = true;
    state.rig.trusses.push(t);
    state.selTruss = t.id; state.sel.clear(); state.selEquipment = null;
    state.tool = "fixture";   // 置いた直後は、そのトラスへ灯体を続けて置ける状態にする（本人指摘 2026-09-11）
    commit(); toast("バトンを渡しました。続けてバトン上をクリックすると灯体を吊れます（Escで終わる）", "元に戻す", undo);
  }
  function mirrorPlacementMount(mount) {
    if (!mount || mount.type === "cyc") return null;
    if (mount.type === "side") return E.mirrorMount(mount);
    if(mount.type==='truss'&&E.trussById(state.rig,mount.trussId)?.axis==='depth') {
      const original=E.trussById(state.rig,mount.trussId);
      const opposite=state.rig.trusses.find(t=>t.axis==='depth'&&Math.abs(t.u-(1-original.u))<1e-8&&t.h===original.h);
      return opposite?{...mount,trussId:opposite.id}:null;
    }
    if (mount.type === "truss" || mount.type === "front" || mount.type === "floor") {
      return { ...mount, u: E.clamp(1 - E.finite(mount.u, 0.5), 0, 1) };
    }
    return null;
  }
  function samePlacement(a, b) {
    if (!a || !b || a.type !== b.type) return false;
    if (a.type === "side") return a.side === b.side && Math.abs(E.finite(a.v, 0) - E.finite(b.v, 0)) < 1e-6 && Math.abs(E.finite(a.h, 0) - E.finite(b.h, 0)) < 1e-6;
    if (a.type === "truss") return a.trussId === b.trussId && Math.abs(E.finite(a.u, 0) - E.finite(b.u, 0)) < 1e-6;
    if (a.type === "front") return Math.abs(E.finite(a.u, 0) - E.finite(b.u, 0)) < 1e-6;
    if (a.type === "floor") return Math.abs(E.finite(a.u, 0) - E.finite(b.u, 0)) < 1e-6 && Math.abs(E.finite(a.v, 0) - E.finite(b.v, 0)) < 1e-6;
    return false;
  }
  function addFixture(mount, kind, quiet) {
    const f = E.newFixture(uid("f"), state.nextNo++, mount, "", kind);
    if (f.kind !== "laser") f.opticalType = "spot";
    /* 広がりの既定は種類ごと（2026-10-05 D3）。固定のスポット＝26°（ETC 26°の玉）／ムービングのスポット＝18°。 */
    if (E.beamRangeOf && E.beamClassOf && E.beamClassOf(f)) f.beamDeg = E.beamRangeOf(f).def;
    const made = [f];
    state.rig.fixtures.push(f);
    const mirror = state.mirrorPlacement ? mirrorPlacementMount(mount) : null;
    if (mirror && !samePlacement(mount, mirror)) {
      const mf = E.newFixture(uid("f"), state.nextNo++, mirror, "", f.kind, f.beamDeg);
      if (f.opticalType) mf.opticalType = f.opticalType;
      if (f.barn) mf.barn = { ...f.barn };
      state.rig.fixtures.push(mf);
      made.push(mf);
    }
    state.sel = new Set(made.map((x) => x.id)); state.selEquipment = null;
    if (!quiet) commit();
    return f;
  }
  /* ホリゾントライトは「床」「上」の各1本だけ。あり／なしで足したり外したりする
     （2026-09-13 本人指定。横位置は中央固定なので置き場所を選ぶ必要がない）。 */
  const cycFixtures = (rung) => state.rig.fixtures.filter((f) => f.mount.type === "cyc" && (f.mount.rung === "top" ? "top" : "floor") === rung);
  function removeFixtures(ids) {
    state.rig.fixtures = state.rig.fixtures.filter((f) => !ids.includes(f.id));
    for (const row of [...state.scenes, ...(state.fixtureAlternatives || []).map(item => item.native)])
      window.GAMMA_LIGHT_MODEL.removeFixtureReferences(row, ids);
    state.fixtureGroups = state.fixtureGroups.map(group => ({...group, members: group.members.filter(id => !ids.includes(id))}))
      .filter(group => group.members.length);
    ids.forEach(id => state.sel.delete(id));
  }
  function toggleCyc(rung) {
    const has = cycFixtures(rung);
    if (has.length) {
      const ids = has.map((f) => f.id);
      removeFixtures(ids);
      commit(`ホリゾントライト（${rung === "top" ? "上" : "床"}）を外しました`);
      return;
    }
    // ホリゾントライトは舞台幅いっぱいの既製バー。長さは持たせず、常に100%で描く。
    const f = E.newFixture(uid("f"), state.nextNo++, { type: "cyc", rung, reachM: 4 }, "", "fixed");
    state.rig.fixtures.push(f);
    state.sel = new Set([f.id]);
    commit(`ホリゾントライト（${rung === "top" ? "上" : "床"}）を置きました`);
  }
  function removeSelected() {
    const ids = [...state.sel]; if (!ids.length) return;
    removeFixtures(ids);
    state.sel.clear();
    commit(`${ids.length === 1 ? label(ids[0]) : ids.length + "灯"}を削除しました`);
  }
  function duplicateSelected() {
    const ids = [...state.sel]; if (!ids.length) return;
    const made = [];
    ids.forEach((id) => {
      const f = fixtureById(id); if (!f) return;
      const m = JSON.parse(JSON.stringify(f.mount));
      if (["truss", "floor", "front", "legacy-panel"].includes(m.type)) { m.u = m.u + 0.08 <= 1 ? m.u + 0.08 : Math.max(0, m.u - 0.08); }
      else if (m.type === "side") { m.v = m.v + 0.1 <= 1 ? m.v + 0.1 : Math.max(0, m.v - 0.1); }
      else if (m.type === "position") { m.t = m.t + 0.08 <= 1 ? m.t + 0.08 : Math.max(0, m.t - 0.08); }
      // 種類（固定／ムービング）と広がりを引き継ぐ。渡し忘れると固定灯を複製したのにムービングになる
      // （2026-09-13 発見: ホリゾントライトの複製で確認）。
      const nf = { ...JSON.parse(JSON.stringify(f)), id: uid("f"), no: state.nextNo++, mount: m };
      state.rig.fixtures.push(nf); made.push(nf.id);
    });
    state.sel = new Set(made);
    commit(`${made.length}灯を複製しました`);
  }
  function spreadSelected() {
    const fs = [...state.sel].map(fixtureById).filter((f) => f && f.mount.type === "truss");
    const tid = fs[0] && fs[0].mount.trussId;
    if (!fs.length || fs.some((f) => f.mount.trussId !== tid)) return;
    // 1灯は並べ替える対象がない。選択・設定を保ったまま何もしない。
    if (fs.length === 1) { toast("1灯だけ選択中のため、位置は変えません"); return; }
    fs.sort((a, b) => a.mount.u - b.mount.u);
    const a = fs[0].mount.u, b = fs[fs.length - 1].mount.u;
    fs.forEach((f, i) => { f.mount.u = a + (b - a) * i / (fs.length - 1); });
    commit("等間隔に並べました");
  }
  // 反対側へコピーするのは配置（取り付け位置）だけ。動きはコピーしない
  // （2026-09-11 本人回答: 初回は配置だけでよい。毎回コピーだと片側だけ直したい時の解除が増えるため）。
  /* 反対側へコピーは「SS（袖）」の灯だけ。下手と上手は同じ位置に立てるのが普通なので
     この操作に意味がある。吊り・転がしは平面図の中で左右対称に写しても使うシーンがないうえ、
     選んだだけで有効に見えると事故のもとになる（2026-09-11 本人指摘）。 */
  const canMirror = () => { const fs = [...state.sel].map(fixtureById).filter(Boolean); return fs.length > 0 && fs.every((f) => f.mount.type === "side"); };
  const selectedAimPair = () => {
    const fs = [...state.sel].map(fixtureById).filter(Boolean);
    if (fs.length !== 2) return null;
    const a = lightOf(fs[0].id), b = lightOf(fs[1].id);
    return E.mirrorAimCompatible(a, b) ? fs : null;
  };
  const aimMirrorActive = () => {
    if (state.mode !== "move") return null;
    const fs = selectedAimPair(), active = state.aimMirror;
    if (!fs || !active || !Array.isArray(active.ids) || active.ids.length !== 2) return null;
    return fs.every((f) => active.ids.includes(f.id)) ? fs : null;
  };
  const aimMirrorBasis = () => state.aimMirror && state.aimMirror.basis === "pair" ? "pair" : "stage";
  const pairAxisU = (pair) => {
    const worlds = pair.map((fixture) => fixtureWorld(fixture)).filter(Boolean);
    if (worlds.length !== 2) return 0.5;
    return E.clamp(((worlds[0].x + worlds[1].x) / 2) / state.dims.W + 0.5, 0, 1);
  };
  const aimMirrorAxis = (pair) => aimMirrorBasis() === "pair" ? pairAxisU(pair) : 0.5;
  const syncAimPartner = (source) => {
    const pair = aimMirrorActive();
    if (!pair || !source || !pair.some((f) => f.id === source.id)) return;
    const partner = pair.find((f) => f.id !== source.id);
    const sourceLight = lightOf(source.id), partnerLight = partner && lightOf(partner.id);
    if (sourceLight && partnerLight) cue().lights[partner.id] = E.mirrorAimPath(sourceLight, partnerLight, aimMirrorAxis(pair));
  };
  function toggleAimMirror(basis = "stage") {
    const pair = selectedAimPair();
    if (!pair) return;
    const active = aimMirrorActive();
    if (active && aimMirrorBasis() === basis) { state.aimMirror = null; toast("照射位置の左右反転をオフにしました"); renderAll(); return; }
    const [source, partner] = pair;
    const sourceLight = lightOf(source.id), partnerLight = lightOf(partner.id);
    if (!sourceLight || !partnerLight) return;
    const axisU = basis === "pair" ? pairAxisU(pair) : 0.5;
    cue().lights[partner.id] = E.mirrorAimPath(sourceLight, partnerLight, axisU);
    state.aimMirror = { ids: [source.id, partner.id], basis };
    commit(`${label(source.id)}と${label(partner.id)}の照射位置を${basis === "pair" ? "灯体間" : "舞台"}基準で左右反転しました`);
  }
  function mirrorSelected() {
    if (!canMirror()) return;
    const made = [];
    [...state.sel].forEach((id) => {
      const f = fixtureById(id); if (!f || f.mount.type !== "side") return;
      // duplicateSelectedと同じ理由で種類・広がりを引き継ぐ
      const nf = E.newFixture(uid("f"), state.nextNo++, E.mirrorMount(f.mount), f.name ? `${f.name}（反対側）` : "", f.kind, f.beamDeg);
      if (f.opticalType) nf.opticalType = f.opticalType;
      // バーンドアは下手⇄上手を入れ替えて写す（反対側から見れば左右が逆になる。2026-09-14）
      if (f.barn) { const b = E.barnOf(f); nf.barn = { back: b.back, front: b.front, left: b.right, right: b.left }; }
      state.rig.fixtures.push(nf); made.push(nf.id);
    });
    if (!made.length) return;
    state.sel = new Set(made);
    commit(`${made.length}灯の配置を反対側へコピーしました（動きは別に設定してください）`);
  }
  const canSpread = () => { const fs = [...state.sel].map(fixtureById).filter(Boolean); return fs.length >= 1 && fs.every((f) => f.mount.type === "truss" && f.mount.trussId === fs[0].mount.trussId); };
  /* 番号の頭文字で種類が分かるようにする（2026-09-11 本人要望）。
     M＝ムービング、L＝固定。番号は通し番号のままなので、種類を変えても番号はずれない。 */
  const label = (fid) => { const f = fixtureById(fid); return f ? `${E.isLaser && E.isLaser(f) ? "◆" : E.isMirrorBall && E.isMirrorBall(f) ? "◎" : E.isMoving(f) ? "M" : "L"}${String(f.no).padStart(2, "0")}` : ""; };

  /* 設置場所はそのままに、灯体の種類だけを切り替える。レーザーは新しい設置道具ではなく
     ムービング／スポットと同じ「選んだ灯体の種類」として扱う。レーザー固有の設定は残すので、
     いったん別の種類へ変えて戻しても、作っていた形・色は失わない。 */
  /* ---------- ミラーボール（2026-10-03・docs/mirror-ball-plan-2026-10-03/DESIGN.md） ----------
     球は「灯体の種類」のひとつ（バトンに吊る）。持つのは直径と回る速さだけ。シーンのキューは on＝回す／止める
     （level 0・空中・代表点は球の少し下＝旧版では消灯の空中灯に見える）。
     ピンは既存の灯体で、狙いに「ミラーボール」を選ぶと light.target={fixtureId} が付き、path.a は球の中心へ
     同期される（旧版はこれを「空中の点を狙う光」として読む）。粒は共有部品 paintMirrorBalls が描く。
     ★「mirror」の語は組の鏡映（mirrorMount 等）で使っているので、ここは必ず mirrorBall と書く。 */
  const mirrorBallsInRig = () => state.rig.fixtures.filter((f) => E.isMirrorBall && E.isMirrorBall(f));
  const isBallFixture = (fid) => Boolean(E.isMirrorBall && E.isMirrorBall(fixtureById(fid)));
  function ballRestPoint(f) {
    const c = E.mirrorBallCentre(f, state.rig, state.dims);
    return { u: c ? E.clamp(c.x / state.dims.W + 0.5, 0, 1) : 0.5, v: c ? E.clamp(c.y / state.dims.D, 0, 1) : 0.5, hM: c ? Math.max(0, c.z - 1) : 4 };
  }
  /* 球のキューを「回す／止める」で書く。色は残し、強さは常に0（球は光を出さない）。 */
  function ensureBallCue(fid, on) {
    const f = fixtureById(fid); if (!f) return;
    const l = lightOf(fid);
    setLight(fid, { on: Boolean(on), level: 0, surface: "air", path: { kind: "still", a: ballRestPoint(f) }, color: (l && l.color) || COLORS[0] });
    const l2 = lightOf(fid); if (l2 && l2.target) delete l2.target;
  }
  /* ピンを球へ向ける。surface は "air" のまま、target を付け、代表点を球の中心へ。
     ムービングで絞りが未設定なら細い光（6°）にする。固定灯の広がりは仕込みの値のまま（勝手に変えない）。 */
  function aimAtMirrorBall(fid, ballId) {
    const ball = fixtureById(ballId); const f = fixtureById(fid); if (!ball || !f) return;
    const a = E.mirrorBallAimPoint(ball, state.rig, state.dims) || E.newPoint({ hM: 4 });
    const l = lightOf(fid) || {};
    setLight(fid, { surface: "air", target: { fixtureId: ballId }, path: { kind: "still", a },
      ...(E.isMoving(f) && l.beamDeg == null ? { beamDeg: E.MIRROR_BALL.pinBeamDeg } : {}) });
  }
  /* 球が動いた・直径が変わったとき、球を狙うピンの代表点（path.a）を球の中心へ合わせ直す（全シーン・LXキュー含む）。
     commit のたびに走る（軽い）。 */
  function syncMirrorBallTargets() {
    if (!E.mirrorBallTargetOf || !mirrorBallsInRig().length) return;
    const fix = (cueLike) => {
      if (!cueLike || !cueLike.lights) return;
      Object.keys(cueLike.lights).forEach((id) => {
        const l = cueLike.lights[id]; const ball = E.mirrorBallTargetOf(l, state.rig); if (!ball) return;
        const a = E.mirrorBallAimPoint(ball, state.rig, state.dims); if (a) l.path = { kind: "still", a };
      });
    };
    (state.scenes || []).forEach((sc) => { fix(sc.cue); (sc.lxq || []).forEach((q) => fix(q.cue)); });
  }
  /* 球を消した・球でなくしたとき、その球を狙っていたピンの target を外す（空中の点を狙う光として残る）。 */
  function clearMirrorBallTargets(ballId) {
    const fix = (cueLike) => {
      if (!cueLike || !cueLike.lights) return;
      Object.values(cueLike.lights).forEach((l) => { if (l && l.target && l.target.fixtureId === ballId) delete l.target; });
    };
    (state.scenes || []).forEach((sc) => { fix(sc.cue); (sc.lxq || []).forEach((q) => fix(q.cue)); });
  }
  // One settings component for Simple, the detailed inspector and Equipment layout.
  // Values belong only to fixture.mirrorBall; callbacks resolve the fixture by ID after Undo/load.
  function renderMirrorBallSettings(host, fid, options = {}) {
    const f = fixtureById(fid); if (!E.isMirrorBall(f)) return;
    const text = (key, values = {}) => (window.GAMMA_LIGHT_UI_TEXT?.(key) || key).replace(/\{(\w+)\}/g, (all, k) => values[k] ?? all);
    const spec = E.mirrorBallOf(f);
    const rows = {
      rpm: ["回る速さ", E.MIRROR_BALL.rpms.map(v => [String(v), text("{rpm}回転/分", { rpm: v })])],
      diameterM: ["直径", E.MIRROR_BALL.diametersM.map(v => [String(v), `${Math.round(v * 100)}cm`])],
      facetSize: ["鏡片の大きさ", E.MIRROR_BALL.facetSizes.map((v, i) => [v, text(["細かい", "標準", "粗い"][i])])],
    };
    for (const key of options.keys || Object.keys(rows)) {
      const [name, choices] = rows[key];
      let row = host.querySelector(`[data-mirror-setting-row="${key}"]`);
      if (!row) {
        row = document.createElement("label"); row.className = "field"; row.dataset.mirrorSettingRow = key;
        row.append(document.createElement("span"), document.createElement("select")); host.append(row);
      }
      row.firstChild.textContent = text(name);
      const select = row.lastChild; select.dataset.mirrorSetting = key; select.setAttribute("aria-label", text(name));
      // Keep controls in place across repaints and preserve non-menu legacy diameter/rpm values.
      if (!choices.some(([value]) => value === String(spec[key]))) choices.unshift([String(spec[key]), String(spec[key])]);
      if (JSON.stringify([...select.options].map(o => [o.value, o.textContent])) !== JSON.stringify(choices)) select.replaceChildren(...choices.map(([v, label]) => new Option(label, v)));
      select.value = String(spec[key]); select.disabled = !!options.disabled;
      select.onchange = () => {
        const fixture = fixtureById(fid); if (!E.isMirrorBall(fixture) || select.disabled) return;
        const value = key === "facetSize" ? select.value : Number(select.value);
        if (!rows[key][1].some(([v]) => v === String(value))) return;
        if (options.onChange) options.onChange(fid, key, value);
        else { fixture.mirrorBall = { ...fixture.mirrorBall, [key]: value }; commit(); }
      };
    }
  }
  /* 動きパネル: 回す／止めるはキュー、鏡片は全キュー共通の機材設定。色・強さは当てているピン。 */
  function renderMirrorBallInspector(host, ids) {
    const balls = ids.filter(isBallFixture);
    if (balls.length !== ids.length) { host.append(el("p", "warn", "ミラーボールだけを選んでください")); return; }
    balls.forEach((fid) => {
      const f = fixtureById(fid); const l = lightOf(fid); const spec = E.mirrorBallOf(f);
      host.append(el("p", "kicker", `${escapeHtml(label(fid))}（ミラーボール）　${escapeHtml(f.name || "")}`));
      const b = el("div", "pbox"); b.append(el("p", "kicker", "回転"));
      b.append(field(null, seg([["on", "回す"], ["off", "止める"]], l && l.on === true ? "on" : "off", (v) => {
        ensureBallCue(fid, v === "on"); commit(`${label(fid)}を${v === "on" ? "回しました" : "止めました"}`);
      }), true));
      b.append(el("p", "hint", `直径 ${Math.round(spec.diameterM * 100)}cm・${spec.rpm ? `${spec.rpm}回転/分` : "モーターなし（止まったまま）"}。直径と速さは配置パネルで変えられます`));
      b.append(el("p", "hint", "全キュー共通（機材の設定）"));
      renderMirrorBallSettings(b, fid, { keys: ["facetSize"] });
      const pins = state.rig.fixtures.filter((p) => { const pl = lightOf(p.id); return pl && pl.target && pl.target.fixtureId === fid && isLit(pl); });
      b.append(el("p", "hint", pins.length
        ? `当てているピン: ${pins.map((p) => escapeHtml(label(p.id))).join("・")}。粒は床・ホリゾント（3Dは天井・袖も）に散ります`
        : "まだピンを当てていません。ピンにする灯体を選び、「狙い」で「ミラーボール」を選んでください"));
      host.append(b);
    });
  }

  function setFixtureKind(fid, kind) {
    const f = fixtureById(fid);
    if (!f || f.mount.type === "cyc") return;
    const next = ["moving", "fixed", "laser", "mirrorball"].includes(kind) ? kind : "moving";
    if (f.kind === next) return;
    /* ミラーボールは吊り物。バトン以外に付いている灯は球にしない（2026-10-03）。 */
    if (next === "mirrorball" && f.mount.type !== "truss") { toast("ミラーボールは吊り物です。バトンに付けた灯体を選んでください"); return; }
    const was = f.kind;
    const prevClass = beamClassNow(f);
    f.kind = next;
    retuneBeamDefault(f, prevClass);
    const l = lightOf(fid);
    if (next === "laser" && l && !l.laser) l.laser = { effect: "fan", spanDeg: 0, rollDeg: 0 };
    if (next === "fixed" && l && l.path && l.path.kind !== "still") {
      l.path = { kind: "still", a: l.path.a || l.path.c || E.newPoint() };
    }
    if (next === "mirrorball") {
      if (!f.mirrorBall) f.mirrorBall = { ...E.MIRROR_BALL.defaults };
      if (l) ensureBallCue(fid, l.on === true);
    } else if (was === "mirrorball") {
      clearMirrorBallTargets(fid);
      if (l && l.on === true && levelOf(l) <= 0) l.level = 100;   // 球から戻したら光る灯として強さを戻す
    }
    commit(`${label(fid)}を${next === "laser" ? "レーザー" : next === "mirrorball" ? "ミラーボール" : next === "fixed" ? "固定" : "ムービング"}にしました`);
  }
  const spotShapeCount = (f) => {
    let count = E.barnActive(f) ? 1 : 0;
    state.scenes.forEach((scene) => {
      [scene.cue, ...(scene.lxq || []).map((q) => q.cue)].forEach((cue) => {
        const l = cue && cue.lights && cue.lights[f.id];
        if (l && ((l.gobo && l.gobo !== "none") || (l.shutter && l.shutter.on))) count++;
      });
    });
    return count;
  };
  /* 種類を替えたとき、広がりが前の種類の既定のまま（触っていない）なら、新しい種類の既定へ移す（2026-10-05 D3）。
     ★自分で変えた値は残す。★旧データ（種類が未設定）から種類を選んだときは角度を変えない（見た目の切り替えだけにする）。 */
  function retuneBeamDefault(f, prevClass) {
    if (!E.BEAM_RANGES || !E.beamClassOf) return;
    const before = E.BEAM_RANGES[prevClass], after = E.BEAM_RANGES[E.beamClassOf(f)];
    if (!before || !after || before === after) return;
    if (Math.round(E.finite(f.beamDeg, 16)) === before.def) f.beamDeg = after.def;
  }
  const beamClassNow = (f) => (E.beamClassOf ? E.beamClassOf(f) : null);
  function setOpticalType(fid, opticalType) {
    const f = fixtureById(fid);
    if (!f || f.mount.type === "cyc" || f.kind === "laser" || !["spot", "wash"].includes(opticalType)) return;
    if (f.opticalType === opticalType) return;
    const prevClass = beamClassNow(f);
    f.opticalType = opticalType;
    retuneBeamDefault(f, prevClass);
    commit(`${label(fid)}の光を${opticalType === "wash" ? "ウォッシュ" : "スポット"}にしました`);
    if (opticalType === "wash" && spotShapeCount(f)) toast("模様・カッターの設定は保持しました。実機で使う場合は灯体を確認してください");
  }

  /* ---------- 動きの操作 ---------- */
  function setLight(fid, patch) {
    if(state.rig.simpleLighting?.presetId==='round44'&&!(state.rig.simpleLighting.roundRigRevision>=2)&&state.rig?.fixtures?.find(f=>f.id===fid)?.emissionDisabled)patch={...patch,on:false,level:0};
    const c = cue(), old = c.lights[fid] || editableLight(fid) || E.newLightCue({ on: null });
    if (Object.keys(patch).every(key => JSON.stringify(old[key]) === JSON.stringify(patch[key]))) return;
    c.lights[fid] = { ...old, ...patch };
  }
  /* 点けたときの既定の狙い先は取り付け方で変える（2026-09-11 本人指摘）。
     吊り・前明かり・SSは下向きなので床。転がしは上向きなので空中。 */
  function defaultAim(f) {
    const m = (f && f.mount) || {};
    if (E.isLaser && E.isLaser(f)) return { surface: "air", a: E.newPoint({ u: 0.5, v: 0.82, hM: 2.2 }) };
    if(state.rig.simpleLighting?.presetId==='round44')return {surface:"air",a:E.newPoint({u:.5,v:.5,hM:1})};
    if (m.type === "floor") return { surface: "air", a: E.newPoint({ u: E.clamp(0.5 + ((m.u || 0.5) - 0.5) * 0.5, 0, 1), v: E.clamp((m.v || 0.5) + 0.05, 0, 1), hM: 3.5 }) };
    // ホリゾントライトは真上の壁を狙う。高さは幕のちょうど半分あたり＝ウォッシュの定位置
    if (m.type === "cyc") return { surface: "back", a: E.newPoint({ u: 0.5, v: 0, hM: E.clamp(state.dims.H * 0.55, 0.5, state.dims.H) }) };
    return { surface: "floor", a: E.newPoint({ u: 0.5, v: 0.6, hM: 0 }) };
  }
  /* 点ける。**一度でも設定した灯の中身は上書きしない**。
     以前は `on !== true` ならいつでも既定を流し込んでいたため、図でダブルクリックして
     消す→点け直すたびに、狙い先・色・軌道・模様などが既定へ戻っていた（2026-09-13 本人指摘の不具合）。
     既定を入れるのは「まだ一度も点けていない灯（設定が無い or on が未設定）」だけにする。 */
  /* ---------- R-03（2026-09-17 本人要望）: この cue の灯体情報をまとめて戻す ----------
   * 2種類 × 2つの範囲。本人指定:
   *   「消す」        … オフにするだけ。色・向き・広がりは残す
   *   「はじめに戻す」 … オフにしたうえで、色・向き・広がりも無かったことにする
   *   範囲は「選んでいる灯」か「この cue の全灯」。単体か複数かは選択状態で自然に決まる。
   * 確認ダイアログは出さない。取り消しはヘッダーの「戻る」（⌘Z）でできる（本人指定）。
   * 触るのは編集中の cue だけ。仕込み（灯体の配置）や他の cue には手を出さない。 */
  function resetCueLights(ids, mode) {
    const list = [...new Set(ids || [])].filter(fixtureById);
    if (!list.length) return;
    const c = cue();
    if (mode === "default") {
      /* 「はじめに戻す」＝ cue からその灯の記録ごと消す。
         そうすると lightOf() が null に戻り、次に点けたときは新しい灯と同じ既定値から始まる。
         中途半端に値を書き込むより、この方が本当の初期状態になる。 */
      list.forEach((fid) => { delete c.lights[fid]; });
    } else {
      list.forEach((fid) => setLight(fid, { on: false }));
    }
    /* 「組」（動きの組）は2灯以上で成り立つ。記録を消した灯は組から外し、1灯になった組は解散する。
       ここは既存の removeFixtures と同じ後始末（app.js の他の箇所と揃えてある）。 */
    if (mode === "default") {
      c.groups = c.groups.map((g) => ({ ...g, members: g.members.filter((m) => !list.includes(m)) }))
        .filter((g) => g.members.length >= 2);
    }
    const what = mode === "default" ? "はじめに戻しました" : "消しました";
    commit(`${list.length}灯を${what}`);
  }

  /* 上の4通りを選ばせる小さな窓。図の上の帯は狭いので、ボタンは1つにして中で選ぶ。 */
  function openCueResetDialog() {
    const sel = [...state.sel].filter(fixtureById);
    const all = state.rig.fixtures.map((f) => f.id);
    const lit = all.filter((fid) => lightOf(fid));
    const run = (ids, mode) => resetCueLights(ids, mode);
    const rows = [
      [`選んだ${sel.length}灯を消す`, () => run(sel, "off"), sel.length ? "" : "disabled"],
      [`選んだ${sel.length}灯をはじめに戻す`, () => run(sel, "default"), sel.length ? "" : "disabled"],
      [`この cue の全${lit.length}灯を消す`, () => run(lit, "off"), lit.length ? "" : "disabled"],
      [`この cue の全${lit.length}灯をはじめに戻す`, () => run(lit, "default"), lit.length ? "primary" : "disabled"],
    ].filter(([, , cls]) => cls !== "disabled");
    if (!rows.length) { toast("戻せる灯がありません"); return; }
    dialog(
      `<p class="ptitle">この cue の灯体情報を戻す</p>`
      + `<p class="hint">いま編集している cue だけが変わります。仕込み（灯体の置き場所）と、ほかの cue はそのままです。`
      + `<br>「消す」は色や向きを残したままオフにします。「はじめに戻す」は色・向き・広がりも無かったことにします。`
      + `<br>間違えたらヘッダーの「戻る」で元に戻せます。</p>`,
      rows.concat([["キャンセル", null, "quiet"]]),
    );
  }

  function ensureOn(fid) {
    if (isBallFixture(fid)) { ensureBallCue(fid, true); return; }   // 球は「回す」
    const l = lightOf(fid);
    const fresh = !l || l.on === null || l.on === undefined;
    if (!fresh) { if (l.on !== true) setLight(fid, { on: true }); return; }
    const a = defaultAim(fixtureById(fid));
    const laser = E.isLaser && E.isLaser(fixtureById(fid));
    setLight(fid, { on: true, surface: a.surface, path: { kind: "still", a: a.a }, speed: "normal",
      color: (l && l.color) || (laser && LE ? LE.COLORS[0] : COLORS[0]),
      ...(laser ? { laser: { effect: "fan", spanDeg: 0, rollDeg: 0 } } : {}) });
  }
  function currentPoint(l) { const p = l.path || {}; return (p.kind === "circle" || p.kind === "eight") ? p.c : p.kind === "poly" ? ((p.points && p.points[0]) || E.newPoint()) : (p.a || E.newPoint()); }
  // 「当てる場所」を切り替えた直後、いまの狙い点を新しい制約（床=高さ0／奥壁=奥行き0／空中=自由）へ合わせる
  function restyleToSurface(fid) {
    const l = lightOf(fid); if (!l || !l.path) return;
    const fix = (p) => { if (!p) return; if (l.surface !== "house") delete p.aheadM; Object.assign(p, E.constrainPointToSurface(p, l.surface, state.dims)); };
    if (l.path.kind === "circle") fix(l.path.c); else { fix(l.path.a); fix(l.path.b); }
  }
  function setKind(fid, kind, draft) {
    const l = draft || editableLight(fid); if (!l) return; const p = currentPoint(l), put = patch => Object.assign(l, patch);
    if (kind === "still") put({ path: { kind: "still", a: { ...p } } });
    if (kind === "line") put({ path: { kind: "line", a: { ...p, u: E.clamp(p.u - 0.2, 0, 1) }, b: { ...p, u: E.clamp(p.u + 0.2, 0, 1) }, start: "a" } });
    if (kind === "circle") put({ path: { kind: "circle", c: { ...p }, r: 1.5, r2: 1.5, tilt: 0, plane: "horizontal", dir: "cw", start: 0 } });
    // 8の字は横長のほうが8に見えるので、既定は 2.2m × 1.0m
    if (kind === "eight") put({ path: { kind: "eight", c: { ...p }, r: 2.2, r2: 1, tilt: 0, plane: "horizontal", dir: "cw", start: 0 } });
    /* 点の列（2026-09-27）: いまの点を囲む三角から始める。各点は 動く1秒・止まる0.5秒。 */
    if (kind === "poly") put({ path: { kind: "poly", mode: "loop", points: [
      { ...p, u: E.clamp(p.u - 0.2, 0, 1), v: E.clamp(p.v + 0.15, 0, 1), moveSec: 1, dwellSec: 0.5 },
      { ...p, v: E.clamp(p.v - 0.2, 0, 1), moveSec: 1, dwellSec: 0.5 },
      { ...p, u: E.clamp(p.u + 0.2, 0, 1), v: E.clamp(p.v + 0.15, 0, 1), moveSec: 1, dwellSec: 0.5 }] } });
  }
  function makeGroup(ids, relation) {
    const c = cue();
    c.groups = c.groups.map((g) => ({ ...g, members: g.members.filter((m) => !ids.includes(m)) })).filter((g) => g.members.length >= 2);
    const g = { id: uid("g"), members: [...ids], relation: "together", delayMs: 400 };
    ids.forEach(ensureOn);
    const n = ids.length;
    if (relation === "fan") {
      ids.forEach((id, i) => { const off = (i - (n - 1) / 2) / Math.max(1, n - 1) * 0.7; setLight(id, { path: { kind: "line", a: { u: 0.5, v: 0.6 }, b: { u: E.clamp(0.5 + off, 0.05, 0.95), v: 0.6 }, start: "a" } }); });
      g.relation = "together"; g.compose = "fan";
    } else if (relation === "cross") {
      ids.forEach((id, i) => { const left = i % 2 === 0; setLight(id, { path: { kind: "line", a: { u: left ? 0.25 : 0.75, v: 0.6 }, b: { u: left ? 0.75 : 0.25, v: 0.6 }, start: "a" } }); });
      g.relation = "together"; g.compose = "cross";
    } else {
      ids.forEach((id) => { const l = lightOf(id); if (!l.path || l.path.kind === "still") setKind(id, "line"); });
      g.relation = relation;
    }
    c.groups.push(g);
    ids.forEach((id) => setLight(id, { groupId: g.id }));
    const names = { together: "一緒に動く", mirror: "鏡のように動く", sequential: "順番に動く", fan: "扇に開く・閉じる", cross: "交差して入れ替わる" };
    commit(`${n}灯を「${names[relation]}」にしました`);
  }
  /* ---------- サーチライト ----------
     選んだムービングを空へ振る、あの見せ方。灯を選ぶ → 振り方・幅・高さ・秒数・広がり・ずらす刻みを決める →
     一撃で全灯に当てる（2026-09-12 本人要望）。
     実物の見え方に寄せた既定値: 細いビーム（8°）・空中狙い・端で止まらないリニア。
     ホールのサーチライト（フォロースポットではなく、空を舐めるほう）は等速で振るので、既定は「リニア」。 */
  const SL_FORMS = [["sweep", "そろえて振る"], ["fan", "扇に開く"], ["cross", "交差する"], ["cone", "まわす"]];
  const SL_NAME = Object.fromEntries(SL_FORMS);
  /* サーチライト・組の動きの対象は「位置が動かせる灯」＝ムービングとレーザー
     （2026-09-17 本人依頼でレーザーを追加。固定灯は対象外のまま）。 */
  const slMovers = (ids) => ids.filter((id) => animatesAim(fixtureById(id)));
  /* 狙う高さの既定は「その灯がどこに付いているか」で決まる。
     バトン吊り・前明かり・SSは灯体が高い位置にあり、ヨークは下へしか振れない＝床を舐める。
     転がしだけは床から上を向くので、天井際を狙わせる（2026-09-12 本人指摘で修正）。 */
  const slFloorMounted = (movers) => movers.length > 0 && movers.every((id) => {
    const f = fixtureById(id); return Boolean(f) && f.mount && f.mount.type === "floor";
  });
  const slHeight = (movers) => (state.sl.hM == null
    ? (slFloorMounted(movers || []) ? Math.max(0.5, state.dims.H - 0.5) : 0)
    : E.clamp(state.sl.hM, 0, state.dims.H));
  const slDepth = () => E.clamp(E.finite(state.sl.vv, 0.4), 0, 1);
  function applySearchlight(ids, quiet) {
    const sp = state.sl, d = state.dims, c = cue();
    const movers = slMovers(ids); if (!movers.length) return;
    const n = movers.length;
    // 組から外す。サーチライトはオフセットで並びを作るので、組の関係と二重に持たせない
    c.groups = c.groups.map((g) => ({ ...g, members: g.members.filter((m) => !movers.includes(m)) })).filter((g) => g.members.length >= 2);
    const half = E.clamp(sp.span, 0.1, 1) / 2;
    const hM = E.clamp(slHeight(movers), 0, d.H);
    // 高さ0＝床を舐める（吊り・前明かり・SSの既定）。0より上なら空中を狙う（転がしの既定）
    const surface = hM <= 0.05 ? "floor" : "air";
    const v = slDepth();                        // 舞台のどのあたりを狙うか（0=最奥・1=最前）
    movers.forEach((id, i) => {
      const k = n === 1 ? 0.5 : i / (n - 1);    // 0（下手端）〜1（上手端）
      const uu = (x) => E.clamp(x, 0.02, 0.98);
      let path;
      if (sp.form === "cone") {
        // それぞれの持ち場で円を描く＝空に円錐が立つ。幅いっぱいに散らして重ならないようにする
        const cu = uu(0.5 + (k - 0.5) * (sp.span * 0.9));
        const r = Math.max(0.4, sp.span * d.W / (n + 2));
        path = { kind: "circle", c: { u: cu, v, hM }, r, r2: r, tilt: 0, plane: "horizontal", dir: i % 2 ? "ccw" : "cw", start: (i / n) % 1 };
      } else if (sp.form === "fan") {
        // 中央から外へ開く。外側の灯ほど大きく開き、閉じると1本に集まる
        const off = (k - 0.5) * 2;               // −1〜+1
        path = { kind: "line", a: { u: 0.5, v, hM }, b: { u: uu(0.5 + off * half * 2), v, hM }, start: "a", easing: sp.easing };
      } else if (sp.form === "cross") {
        // 1本おきに逆向き＝中央ですれ違う
        const L = { u: uu(0.5 - half), v, hM }, R = { u: uu(0.5 + half), v, hM };
        path = { kind: "line", a: i % 2 ? R : L, b: i % 2 ? L : R, start: "a", easing: sp.easing };
      } else {
        path = { kind: "line", a: { u: uu(0.5 - half), v, hM }, b: { u: uu(0.5 + half), v, hM }, start: "a", easing: sp.easing };
      }
      const l = lightOf(id);
      setLight(id, {
        on: true, surface, path, beamDeg: sp.beamDeg,
        periodSec: sp.periodSec, offsetSec: Math.round(i * sp.stepSec * 10) / 10,
        groupId: null, color: (l && l.color) || COLORS[0],
      });
    });
    state.slLive = movers.join(",");
    if (quiet) { draw(); return; }
    commit(`${n}灯を「サーチライト（${SL_NAME[sp.form]}）」にしました`);
  }
  function ungroup(fid) { const c = cue(); c.groups = c.groups.map((g) => ({ ...g, members: g.members.filter((m) => m !== fid) })).filter((g) => g.members.length >= 2); setLight(fid, { groupId: null }); commit(`${label(fid)}を組から外しました`); }
  const groupName = (g) => ({ together: "一緒に動く", mirror: "鏡のように動く", sequential: "順番に動く" }[g.relation] || "") + (g.compose === "fan" ? "（扇）" : g.compose === "cross" ? "（交差）" : "");

  /* ---------- 再生 ---------- */
  function play() { if (state.play.on) return; state.play.on = true; state.play.last = 0; state.play.raf = requestAnimationFrame(tick); renderTransport(); renderRuntimeStatus(); }
  function resetPlaybackRuntime() {
    state.play.t = 0;
    state.play.last = 0;
    spatialQuick = false;
    window.GAMMA_SIMPLE_LIGHT_UI?.refreshPlayback?.(true);
    renderTransport();
    draw();
    renderRuntimeStatus(true);
  }
  function stop(reason, resetPlayback = false) {
    if (!state.play.on) return;
    state.play.on = false;
    cancelAnimationFrame(state.play.raf);
    if (reason) toast(reason);
    if (resetPlayback) resetPlaybackRuntime();
    else { renderTransport(); draw(); renderRuntimeStatus(true); }
  }
  function home() { stop(); resetPlaybackRuntime(); }
  function tick(ts) { if (!state.play.on) return; if (!state.play.last) state.play.last = ts; state.play.t += ts - state.play.last; state.play.last = ts; renderTransport(); cancelPendingDraw(); draw(); window.GAMMA_SIMPLE_LIGHT_UI?.refreshPlayback?.(); state.play.raf = requestAnimationFrame(tick); }
  function togglePlay() { state.play.on ? stop(null, true) : play(); }
  // The embedded workspace shares the stage timeline; standalone lighting keeps its own player.
  let timelineTransportBridge = null;
  function setTimelineTransportBridge(bridge) { timelineTransportBridge = bridge; renderTransport(); }
  function toggleTransport(event) {
    if (!timelineTransportBridge) return togglePlay();
    if (event?.shiftKey) return timelineTransportBridge.toggleProgram();
    return timelineTransportBridge.toggleTimeline();
  }
  /* 再生／停止は1つのSVGトグル。押すと起きることは title / aria-label、状態は図形と色で示す。 */
  const transportButtonIcons = new WeakMap();
  function renderTransportButton(button, playing, label, shortcut, lamp = false) {
    // Keep the actual SVG nodes through ticks and language changes. A replaced
    // button gets its own initial render; availability remains owned by callers.
    const iconKey = `${playing}:${lamp}`;
    if (transportButtonIcons.get(button) !== iconKey) {
      const glyph = playing ? '<path d="M4.2 3.2h2.9v9.6H4.2zM8.9 3.2h2.9v9.6H8.9z"/>' : '<path d="M5 3.2v9.6L12.8 8 5 3.2Z"/>';
      // The lamp + play pair is ONE svg so it fills the 34px box like the plain play button (owner 2026-11-15).
      button.innerHTML = lamp
        ? '<svg class="light-program-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="light-program-lamp" d="M5.2 4.5h5.6M8 4.5v2.4M5.6 6.9h4.8l1 5.1H4.6l1-5.1ZM5.4 14.4l-1.6 2.4M8 14.4v3.8m2.6-3.8 1.6 2.4"/>' + (playing ? '<path d="M14 5.5h2.2v13H14zM17.6 5.5h2.2v13h-2.2z"/>' : '<path d="M13.6 5.5v13l6-6.5-6-6.5Z"/>') + '</svg>'
        : '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + glyph + '</svg>';
      transportButtonIcons.set(button, iconKey);
    }
    for (const [name, value] of [["title", label], ["aria-label", label], ["aria-pressed", String(playing)], ["aria-keyshortcuts", shortcut]]) {
      if (button.getAttribute(name) !== value) button.setAttribute(name, value);
    }
    if (button.classList.contains("playing") !== playing) button.classList.toggle("playing", playing);
  }
  function renderTransport() {
    const b = $("t-play"); if (!b) return;
    const playing = timelineTransportBridge ? timelineTransportBridge.playing() : state.play.on;
    const rawLabel = timelineTransportBridge
      ? (playing ? "タイムラインを止める（Space）" : "タイムラインを再生する（Space）")
      : (state.play.on ? "動きを止める（Space）" : "動きを再生する（Space）");
    const label = window.GAMMA_LIGHT_UI_TEXT?.(rawLabel) || window.GAMMA_UI_TEXT?.(rawLabel) || rawLabel;
    renderTransportButton(b, playing, label, "Space");
    const program=$("light-program-play");
    if(program){
      const programLabel=window.GAMMA_LIGHT_UI_TEXT?.(state.play.on?"照明の停止":"照明の再生")||(state.play.on?"照明の停止":"照明の再生");
      renderTransportButton(program, state.play.on, programLabel, "Shift+Space", true);
    }
    renderXfer();
  }

  /* ---------- 描画負荷と再描画 ---------- */
  function renderRuntimeStatus(force = false) {
    const node = $("runtime-status"); if (!node) return;
    const now = performance.now(), runtime = state.runtime;
    if (!force && runtime.lastStatusAt && now - runtime.lastStatusAt < 250) return;
    runtime.lastStatusAt = now;
    const ms = runtime.averageMs > 0 ? `${runtime.averageMs.toFixed(1)}ms` : "計測中";
    /* #runtime-status は頻繁に書き換わるので自動の訳（ui-i18n.js）から外してある＝ここで訳す（v0.3.24） */
    const raw = `描画 ${ms}／回 ・ ${state.play.on ? "再生中" : "停止"}`, lang = document.documentElement.lang || "ja";
    node.textContent = lang !== "ja" && typeof window.GAMMA_UI_TEXT === "function" ? window.GAMMA_UI_TEXT(raw, lang) : raw;
    node.title = lang !== "ja" && typeof window.GAMMA_UI_TEXT === "function" ? window.GAMMA_UI_TEXT("このブラウザでの直近の4図描画時間です。CPU・メモリの使用量そのものではありません。", lang) : "このブラウザでの直近の4図描画時間です。CPU・メモリの使用量そのものではありません。";
  }
  /* ---------- 設定のコピー＆ペースト（2026-09-14 本人要望） ----------
     「同じ種類の灯体どうし」だけ通す。種類は kindKey で決める:
       moving（ムービング）／fixed（固定）／cyc（ホリゾント）。
     cyc を別扱いにするのは、位置が中央固定で持ち物（長さ・届く高さ）が他と違うため。
     コピーするのは<b>そのシーンの設定一式</b>（色・強さ・当てる場所・狙い点と動き・広がり・
     ゴボ・ストロボ・カッター）＋固定灯だけ仕込み側の広がりとバーンドア。
     コピーしないもの: 取り付け位置・番号・名前（＝どの灯かを決めるもの）と groupId
     （組は他の灯との関係なので、持ち込むと無関係な灯が同じ組に入ってしまう）。 */
  const kindKey = (f) => (!f ? null : E.isLaser && E.isLaser(f) ? "laser" : E.isMirrorBall && E.isMirrorBall(f) ? "mirrorball" : f.mount && f.mount.type === "cyc" ? "cyc" : E.isMoving(f) ? "moving" : "fixed");
  const KIND_NAME = { moving: "ムービング", fixed: "固定", cyc: "ホリゾント", laser: "レーザー", mirrorball: "ミラーボール" };
  const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

  function copySettings() {
    const ids = [...state.sel];
    if (ids.length !== 1) { toast("コピーは灯体を1つだけ選んでください"); return; }
    const fid = ids[0], f = fixtureById(fid); if (!f) return;
    const l = lightOf(fid);
    if (!l) { toast(`${label(fid)}にはまだ設定がありません`); return; }
    const { groupId, ...rest } = l;   // 組は持ち込まない
    state.clip = {
      kind: kindKey(f), from: label(fid), light: clone(rest),
      fixture: { beamDeg: f.beamDeg, barn: clone(f.barn) },
    };
    renderXfer();
    toast(`${label(fid)}の設定をコピーしました`);
  }

  function pasteSettings() {
    const clip = state.clip;
    if (!clip) { toast("先にコピーしてください"); return; }
    const ids = [...state.sel];
    if (!ids.length) { toast("貼り付ける灯体を選んでください"); return; }
    const hit = ids.filter((id) => kindKey(fixtureById(id)) === clip.kind);
    const skipped = ids.length - hit.length;
    if (!hit.length) {
      toast(`種類が違うので貼れません（コピー元は${KIND_NAME[clip.kind] || clip.kind}）`);
      return;
    }
    const c = cue();
    hit.forEach((fid) => {
      const f = fixtureById(fid); if (!f) return;
      /* 差分の重ね合わせ（setLight）ではなく<b>丸ごと置き換える</b>。
         重ねると、コピー元に無い項目（貼り先だけが持つゴボ等）が残って
         「同じ設定にしたのに見た目が違う」が起きる。組だけは貼り先のものを残す。 */
      const keepGroup = (c.lights[fid] || {}).groupId ?? null;
      c.lights[fid] = { ...clone(clip.light), groupId: keepGroup };
      if (clip.kind === "fixed") {
        if (clip.fixture.beamDeg != null) f.beamDeg = clip.fixture.beamDeg;
        if (clip.fixture.barn) f.barn = clone(clip.fixture.barn);
        else delete f.barn; // Missing barn means fully open, not a partial overlay.
      }
    });
    state.slLive = "";   // 手で貼った値をサーチライトのつまみに上書きさせない
    const msg = `${clip.from}の設定を${hit.length}灯へ貼りました`
      + (skipped ? `（種類が違う${skipped}灯は変えていません）` : "");
    commit(msg);
    flashXfer();
  }

  function xferState() {
    const ids = [...state.sel];
    const canCopy = ids.length === 1 && Boolean(fixtureById(ids[0]));
    const clip = state.clip;
    const hit = clip ? ids.filter((id) => kindKey(fixtureById(id)) === clip.kind).length : 0;
    return { canCopy, canPaste: Boolean(clip) && hit > 0, hit, ids, clip };
  }

  function renderXfer() {
    const c = $("t-copy"), p = $("t-paste"); if (!c || !p) return;
    const s = xferState();
    c.disabled = !s.canCopy;
    c.title = s.canCopy
      ? `${label(s.ids[0])}の設定をコピー（⌘C）`
      : s.ids.length ? "灯体を1つだけ選ぶとコピーできます" : "灯体を選ぶとコピーできます";
    p.disabled = !s.canPaste;
    p.title = !s.clip ? "先にコピーしてください（⌘P）"
      : s.canPaste ? `${s.clip.from}の設定を${s.hit}灯へ貼る（⌘P）`
      : `コピー元は${KIND_NAME[s.clip.kind] || s.clip.kind}。同じ種類の灯体を選んでください`;
  }

  /* 貼った直後の合図。トーストは画面の端に出るので、押したボタンの側でも1秒だけ知らせる */
  function flashXfer() {
    const p = $("t-paste"); if (!p) return;
    p.classList.add("done"); p.textContent = "貼りました";
    clearTimeout(flashXfer._t);
    flashXfer._t = setTimeout(() => { p.classList.remove("done"); p.textContent = "ペースト"; }, 1000);
  }

  /* レーザーは通常照明の光束・光だまり・ブラックアウト穴へ混ぜない。4図すべてで同じ
     3Dの光線群を投影し、暗幕の後だけ35%で重ね直して線の芯を残す。 */
  function drawLasers(ctx, P, view, alphaScale = 1) {
    if (!LE || state.mode !== "move" || !showOn("beam")) return;
    state.rig.fixtures.forEach((f) => {
      if (!(E.isLaser && E.isLaser(f))) return;
      const l = lightOf(f.id); if (!visibleLight(f, l)) return;
      const S = fixtureWorld(f), T = targetAt(f.id, state.play.t); if (!S || !T) return;
      const laser = l.laser || {};
      /* 旧 beam はファンの広がり0として読む。保存済みデータは書き換えない。 */
      const effect = laser.effect === "beam" ? "fan" : LUI.EFFECT_ORDER.includes(laser.effect) ? laser.effect : "fan";
      const spanMin = effect === "tunnel" ? 6 : 0, spanMax = LE.finite(LE.EFFECTS[effect].max, effect === "tunnel" ? 60 : 120);
      const baseSpan = LE.clamp(LE.finite(laser.spanDeg, laser.effect === "beam" ? 0 : LE.EFFECTS[effect].span), spanMin, spanMax);
      const periodSec = l.periodSec == null ? Math.max(0.4, (E.periodMs ? E.periodMs(l) : 3000) / 1000) : l.periodSec;
      const swing = laser.spanDegTo == null ? 0 : LE.swingPhase(state.play.t, periodSec, l.offsetSec, laser.easing);
      const endSpan = LE.clamp(LE.finite(laser.spanDegTo, baseSpan), spanMin, spanMax);
      const spanNow = baseSpan + (endSpan - baseSpan) * swing;
      const axis = LE.axisBetween(S, T), reach = Math.max(18, state.dims.W + state.dims.D + state.dims.H);
      /* 模様そのものは回転させず、オートメーションは広がりの往復だけにする。 */
      const rays = LE.compile(effect, S, axis, spanNow, 0, state.dims, reach, laser.rollDeg);
      /* 空中は狙い点を通過して、床・天井・奥壁に当たったことで見かけ上切れないよう図の外まで伸ばす。
         客席も同様に舞台の外へ抜けさせる。床・ホリゾントだけは実際の面で止める。 */
      if (l.surface === "air") rays.forEach((ray) => { ray.end = LE.extendedRayPoint(S, ray.dir, reach * 6); });
      else if (l.surface === "house") rays.forEach((ray) => { ray.end = LE.houseFarPoint(S, ray.dir, state.dims, reach * 6); });
      const level = litFactorOf(f, l);
      LE.drawProjected(ctx, P, rays, laserColorsOf(l), level, 100, { alphaScale, fill: Boolean(LE.EFFECTS[effect].fill), surface: Boolean(LE.EFFECTS[effect].surface) });
      /* 狙いの動きの下書き線（2026-09-17 追加）。ムービング用のガイド（平面図・正面図・側面図・
         正面3D）と同じ見た目・条件をレーザーにも開くだけ。平面図の客席帯への引き込み（PH）は
         drawLasers が持たないため簡略化し、常に P をそのまま使う（house狙いは稀なので実用上の影響は小さい）。 */
      if (alphaScale === 1 && showOn("path")) {
        const g = E.pathGuide(l, state.dims);
        if (g) {
          const sel = isSel(f.id);
          ctx.save();
          ctx.setLineDash(view === "plan" ? [10, 8] : [8, 6]);
          ctx.strokeStyle = view === "plan" ? (sel ? "rgba(223,100,51,0.9)" : "rgba(223,100,51,0.35)") : "rgba(223,100,51,0.7)";
          ctx.lineWidth = 2;
          if (g.kind === "line") { const a = P(g.a), b = P(g.b); ctx.beginPath(); ctx.moveTo(a.X, a.Y); ctx.lineTo(b.X, b.Y); ctx.stroke(); }
          else if (g.kind === "loop") {
            const wantPlane = view === "plan" ? "horizontal" : view === "front" || view === "front3d" ? "frontVertical" : "sideVertical";
            if (g.plane === wantPlane) strokeLoop(ctx, P, g);
          }
          ctx.restore();
        }
      }
      if (alphaScale === 1 && isSel(f.id) && l.surface !== "house") drawHandles(ctx, P, l, f.id);
    });
  }

  /* ミラーボール（2026-10-03）: 球と粒。粒は共有部品 paintMirrorBalls（面×色×明るさごとに Path2D でまとめて加算）。
     平面図は床の粒だけ、正面図（3D含む）は床＋ホリゾント、側面図は球だけ（粒は線につぶれる）。
     時計は再生の時計（state.play.t ms）。止まっていれば位相0の静止画。レーザーと同じ順番・同じ門（beam）。 */
  function drawMirrorBalls(ctx, P, view, alphaScale = 1) {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.mirror");
    try {
    const R = window.SHOSAI_LIGHT_RENDER;
    if (!R || typeof R.paintMirrorBalls !== "function" || state.mode !== "move" || !showOn("beam")) return 0;
    const balls = mirrorBallsInRig().map((f) => {
      const top = fixtureWorld(f); const centre = E.mirrorBallCentre(f, state.rig, state.dims);
      if (!top || !centre) return null;
      const spec = E.mirrorBallOf(f); const bl = lightOf(f.id);
      const sources = state.rig.fixtures.map((pin) => {
        if (E.isMirrorBall(pin)) return null;
        const pl = lightOf(pin.id);
        if (!visibleLight(pin, pl) || !pl.target || pl.target.fixtureId !== f.id) return null;
        const S = fixtureWorld(pin); if (!S) return null;
        return { from: S, color: colorOf(pin, pl), level: litFactorOf(pin, pl) * 100, beamDeg: beamOf(pin) };
      }).filter(Boolean);
      return { centre, radiusM: spec.diameterM / 2, rpm: bl && bl.on === true ? spec.rpm : 0, facetSize: spec.facetSize, phaseDeg: 0, hangFrom: top, sources };
    }).filter(Boolean);
    if (!balls.length) return 0;
    const surfaces = view === "plan" ? { floor: true } : (view === "front" || view === "front3d") ? { floor: true, back: true } : {};
    ctx.save(); if (alphaScale !== 1) ctx.globalAlpha = alphaScale;
    /* 球のきらめきの見る向き（球から見ている側へ）。平面図は真上・正面図と3D風は客席側のやや上・側面図は舞台中央側から。 */
    const viewDir = view === "plan" ? { x: 0, y: 0, z: 1 } : view === "shimote" ? { x: 1, y: 0, z: 0.15 } : view === "kamite" ? { x: -1, y: 0, z: 0.15 } : { x: 0, y: 1, z: 0.2 };
    const n = R.paintMirrorBalls(ctx, balls, P, { tMs: state.play.t, dims: state.dims, facets: R.MIRROR_BALL_FACETS ? R.MIRROR_BALL_FACETS.mid : 600,
      surfaces, rays: view !== "plan", topDown: view === "plan", viewDir });
    ctx.restore();
    return n;
    } finally { frameCost?.end(frameCostToken); }
  }

  /* ---------- 描画: 平面図 ---------- */
  const isSel = (fid) => state.sel.has(fid);
  function drawPlan() {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.view.plan");
    let layerToken = frameCost?.begin("lighting.layer.static.plan");
    try {
    const w = logicalWidth(plan), h = logicalHeight(plan), P = planProj(), B = planBox(), d = state.dims;
    if (B.w <= 2 || B.h <= 2) return;  // v0.3.98 integration: a collapsed figure (1px fallback box from fitBox) costs seconds per paint in WebKit and shows nothing
    pctx.clearRect(0, 0, w, h); pctx.fillStyle = surface("#0d0c0b"); pctx.fillRect(0, 0, w, h);
    // 袖・客席の帯
    pctx.fillStyle = workSurface("wing", "rgba(255,255,255,0.02)"); pctx.fillRect(0, B.y, B.x, B.h); pctx.fillRect(B.x + B.w, B.y, w - B.x - B.w, B.h);
    pctx.fillStyle = "rgba(156,130,63,0.05)"; pctx.fillRect(B.x, B.y + B.h, B.w, h - B.y - B.h);
    // 舞台
    pctx.fillStyle = workSurface("floor", "rgba(255,255,255,0.035)"); pctx.fillRect(B.x, B.y, B.w, B.h);
    pctx.strokeStyle = "rgba(239,231,214,0.06)"; pctx.lineWidth = 1;
    if (showOn("grid")) {
      const center = state.gridWidth === d.W ? d.W / 2 : null;
      for (const { position: m, widthScale } of window.STAGE_GRID.lines(0, d.W, 1, { center })) {
        const X = B.x + m / d.W * B.w;
        pctx.lineWidth = widthScale;
        pctx.beginPath(); pctx.moveTo(X, B.y); pctx.lineTo(X, B.y + B.h); pctx.stroke();
      }
      pctx.lineWidth = 1;
      for (let m = 1; m < d.D; m++) { const Y = B.y + m / d.D * B.h; pctx.beginPath(); pctx.moveTo(B.x, Y); pctx.lineTo(B.x + B.w, Y); pctx.stroke(); }
    }
    pctx.strokeStyle = "rgba(239,231,214,0.25)"; pctx.strokeRect(B.x, B.y, B.w, B.h);
    frameCost?.end(layerToken);
    layerToken = frameCost?.begin("lighting.layer.labels.plan");
    pctx.fillStyle = "rgba(240,231,214,0.45)"; pctx.font = "20px sans-serif"; pctx.textBaseline = "top";
    pctx.fillText("奥（奥壁）", B.x + 8, B.y - 30); pctx.fillText("舞台の手前 ── この先が客席 ▼", B.x + B.w / 2 - 190, B.y + B.h + 8);
    pctx.fillText("下手", 30, B.y + B.h / 2 - 10); pctx.fillText("上手", B.x + B.w + 30, B.y + B.h / 2 - 10);
    pctx.fillText(`${metresText(d.W)} × ${metresText(d.D)}`, B.x + B.w - 170, B.y - 30);

    frameCost?.end(layerToken); layerToken = null;
    const litSpots = [];   // 作業灯を消す（ブラックアウト）用。光の当たっている場所だけ集める
    drawCycWashes(pctx, P, state.dims, litSpots);   // 壁の色。演者・セットより先に塗る
    drawLasers(pctx, P, "plan"); drawMirrorBalls(pctx, P, "plan");
    drawPiecesPlan(pctx, P, B);   // 舞台スケッチの配置。光より先に描いて下敷きにする
    /* トラス。名前は<b>灯体の印より後に</b>まとめて書く（下の planLabels）——
       印は下で描くので、ここで書くと文字の上に印が乗って読めなくなる（2026-09-13 本人指摘）。 */
    const planLabels = [];
    // ★2026-09-23 本人指示: バトンの文字情報（名前・列目・奥行き・高さ）は
    //   照明デザインの平面図では不要とのことで表示しない。バトン位置の線自体は残す。
    state.rig.trusses.forEach((t) => {
      const Y = B.y + t.v * B.h; const sel = state.selTruss === t.id && state.mode === "place";
      if(t.axis||t.span){const [a,b]=E.trussWorld(t,d).map(P);pctx.strokeStyle=sel?"#d3ac59":"rgba(156,130,63,0.75)";pctx.lineWidth=sel?6:4;pctx.beginPath();pctx.moveTo(a.X,a.Y);pctx.lineTo(b.X,b.Y);pctx.stroke();return;}
      pctx.strokeStyle = sel ? "#d3ac59" : "rgba(156,130,63,0.75)"; pctx.lineWidth = sel ? 6 : 4;
      pctx.beginPath(); pctx.moveTo(B.x - 24, Y); pctx.lineTo(B.x + B.w + 24, Y); pctx.stroke();
    });
    // 予告（ゴースト）
    const hv = state.hover;
    if (state.tool === "truss" && hv && hv.canvas === "plan") {
      /* 実際に置く位置は snapV を通す（1mでそろえるときは1m刻み）。予告の線と数字も
         同じ値で出さないと、出ている奥行きと置かれる場所がずれる（2026-09-13 本人要望で数字を追加）。 */
      const gv = snapV(E.clamp((hv.Y - B.y) / B.h, 0, 1)); const Y = B.y + gv * B.h;
      pctx.strokeStyle = "rgba(211,172,89,0.45)"; pctx.setLineDash([12, 8]); pctx.lineWidth = 4;
      pctx.beginPath(); pctx.moveTo(B.x - 24, Y); pctx.lineTo(B.x + B.w + 24, Y); pctx.stroke(); pctx.setLineDash([]);
      planLabels.push({ text: `ここにバトンを渡す（クリック）　奥行き${metresText(gv * state.dims.D)}`, x: B.x + B.w / 2 - 175, y: Math.max(B.y + 2, Y - 52), color: "rgba(240,231,214,0.9)" });
    }
    if (state.tool === "fixture" && hv && hv.canvas === "plan") {
      const t = E.trussById(state.rig, state.selTruss);
      if (t) {
        const depth=t.axis==="depth",X=depth?B.x+t.u*B.w:hv.X,Y=depth?hv.Y:B.y+t.v*B.h; const near = depth?Math.abs(hv.X-X)<60&&hv.Y>=B.y&&hv.Y<=B.y+B.h:Math.abs(hv.Y-Y)<60&&hv.X>=B.x&&hv.X<=B.x+B.w;
        if (near) { drawFixtureMark(pctx, X, Y, "square", { ghost: true }); pctx.fillStyle = "rgba(240,231,214,0.85)"; pctx.font = "18px sans-serif"; pctx.fillText(`奥から${E.trussRow(state.rig, t.id)}列目に置く`, hv.X + 18, Y - 44); }
        else { pctx.fillStyle = "rgba(240,231,214,0.6)"; pctx.font = "18px sans-serif"; pctx.fillText("バトンの上をクリックしてください", B.x + B.w / 2 - 130, B.y + B.h + 44); }
      }
    }
    if (state.tool === "floor" && hv && hv.canvas === "plan" && inBox(hv, B)) drawFixtureMark(pctx, hv.X, hv.Y, "circle", { ghost: true });
    if (state.tool === "side" && hv && hv.canvas === "plan") { const side = hv.X < B.x ? "shimote" : hv.X > B.x + B.w ? "kamite" : null; if (side) drawFixtureMark(pctx, side === "shimote" ? B.x - SIDE_DX : B.x + B.w + SIDE_DX, E.clamp(hv.Y, B.y, B.y + B.h), "diamond", { ghost: true }); else { pctx.fillStyle = "rgba(240,231,214,0.6)"; pctx.font = "18px sans-serif"; pctx.fillText("舞台の外側（下手／上手）をクリックしてください", B.x + B.w / 2 - 190, B.y + B.h + 44); } }

    // 動き: 軌道・光線（ホリゾントライトの帯は上で先に塗ってある）
    if (state.mode === "move") {
      const PH = houseProjPlan(P, B);   // 客席へ向けた狙い点だけ客席帯へ
      state.rig.fixtures.forEach((f) => {
        const l = lightOf(f.id); if (!visibleLight(f, l)) return;   // 消灯・強さ0は図に出さない
        if (E.isLaser && E.isLaser(f)) return;
        if (f.mount.type === "cyc") return;
        const lv = litFactorOf(f, l);
        const S = fixtureWorld(f); if (!S) return; const T = targetAt(f.id, state.play.t); if (!T) return;
        const s = P(S), tp = P(T); const sel = isSel(f.id); const dim = false;
        const g = showOn("path") ? E.pathGuide(l, state.dims) : null;
        if (g) { pctx.save(); pctx.setLineDash([10, 8]); pctx.strokeStyle = sel ? "rgba(223,100,51,0.9)" : "rgba(223,100,51,0.35)"; pctx.lineWidth = 2;
          if (g.kind === "line") { const a = PH(g.a), b = PH(g.b); pctx.beginPath(); pctx.moveTo(a.X, a.Y); pctx.lineTo(b.X, b.Y); pctx.stroke(); }
          else if (g.kind === "loop" && g.plane === "horizontal") strokeLoop(pctx, P, g);
          pctx.restore(); }
        if (spatialLight(pctx, P, B.w / d.W, "plan", f, litSpots)) { if (sel) drawHandles(pctx, PH, l, f.id); return; }
        if (l.surface === "floor" || l.surface === "air") {
          if (showOn("beam")) { const sp = drawBeam(pctx, s, tp, { S, T }, colorOf(f, l), beamOf(f), dim, B.w / state.dims.W, squashFor("plan", l.surface), true, false, lv, renderLight(f, l), l.surface === "floor" ? "floor" : null, P, frameOf(f, l)); litSpots.push({ fromX: s.X, fromY: s.Y, ...sp, lv }); }
          if (l.surface === "air") {
            // 空中の狙い点は床に落ちない。真上から見ると高さが読めないので、印＋高さ＋床への破線を出す
            pctx.strokeStyle = hexA(colorOf(f, l), dim ? 0.2 : 0.7); pctx.lineWidth = 3; pctx.beginPath();
            pctx.moveTo(tp.X - 16, tp.Y - 16); pctx.lineTo(tp.X + 16, tp.Y + 16); pctx.moveTo(tp.X + 16, tp.Y - 16); pctx.lineTo(tp.X - 16, tp.Y + 16); pctx.stroke();
            pctx.beginPath(); pctx.arc(tp.X, tp.Y, 22, 0, Math.PI * 2); pctx.stroke();
            if (!dim) { pctx.fillStyle = hexA(colorOf(f, l), 0.9); pctx.font = "17px sans-serif"; pctx.textBaseline = "bottom"; pctx.fillText(`空中 ${metresText(T.z)}`, tp.X + 26, tp.Y - 8); }
          } // 床の輪は drawBeam が広がりから描く
        } else if (l.surface === "house") {
          /* 客席へ向けた光。狙い点は客席帯に置くが、そこに面はないので光だまりや丸い発光は描かない。 */
          /* 真上から見ると、客席へ向かう光は<b>横に開いていく帯</b>として見える（床の光だまりが無いので
             帯を描かないと何も見えなかった。2026-09-14 本人指摘）。客席帯の位置まで引いてから、
             さらに枠の外まで伸ばす。 */
          const th0 = PH(T);
          const ext = 1 + Math.max(0, (logicalHeight(plan) + 40 - th0.Y) / Math.max(1, th0.Y - s.Y));
          const th = { X: s.X + (th0.X - s.X) * ext, Y: s.Y + (th0.Y - s.Y) * ext };
          if (showOn("beam")) {
            const Tfar = { x: S.x + (T.x - S.x) * ext, y: S.y + (T.y - S.y) * ext, z: S.z + (T.z - S.z) * ext };
            const sp = drawBeam(pctx, s, th, { S, T: Tfar }, colorOf(f, l), beamOf(f), dim, B.w / state.dims.W, [1, 1], false, true, lv, renderLight(f, l), null, P, frameOf(f, l));
            litSpots.push({ fromX: s.X, fromY: s.Y, ...sp, lv });
          }
          if (!dim) { pctx.fillStyle = hexA(colorOf(f, l), 0.9); pctx.font = "15px sans-serif"; pctx.textBaseline = "middle"; pctx.fillText(`客席へ 舞台前から${metresText(Math.max(0, T.y - state.dims.D))}・高さ${metresText(T.z)}（目眩まし）`, th0.X + 22, th0.Y); }
        } else if (showOn("beam")) { const sp = drawBeam(pctx, s, { X: s.X, Y: B.y }, { S, T }, colorOf(f, l), beamOf(f), dim, B.w / state.dims.W, squashFor("plan", l.surface), true, false, lv, renderLight(f, l), null, P, frameOf(f, l)); litSpots.push({ fromX: s.X, fromY: s.Y, ...sp, lv }); }
        // ハンドル（選択灯のみ・床・空中・客席は平面図で位置を動かす）
        if (sel && l.surface !== "back") drawHandles(pctx, PH, l, f.id);
      });
      // 赤い丸の上でホイールを回しているあいだ、いまの広がりを横に出す
      if (state.spreadHint) {
        const h = state.spreadHint;
        const txt = h.limit ? (window.GAMMA_LIGHT_UI_TEXT?.(h.limit) || h.limit) : `広がり ${h.deg}°`;
        pctx.save();
        pctx.font = "600 17px sans-serif"; pctx.textBaseline = "bottom"; pctx.lineWidth = 5;
        pctx.strokeStyle = "rgba(13,14,16,0.9)"; pctx.fillStyle = "#f2ead6";
        const x = h.limit ? Math.max(4, Math.min(h.X + 18, w - pctx.measureText(txt).width - 4)) : h.X + 18;
        pctx.strokeText(txt, x, h.Y - 16); pctx.fillText(txt, x, h.Y - 16); pctx.restore();
      }
    }
    // 灯体
    state.rig.fixtures.forEach((f) => {
      const S = fixtureWorld(f); if (!S) return; const p = f.mount.type === "position" ? positionPlanProjector(P,B)(S) : P(S);
      const X = f.mount.type === "side" ? (f.mount.side === "shimote" ? B.x - SIDE_DX : B.x + B.w + SIDE_DX) : p.X;
      const Y = isFront(f) ? B.y + B.h + FRONT_DY : p.Y;     // 前明かりは客席帯に並べる（実距離は数値で）
      {   // 「機材」の切替は正面図だけ（E1-#12）。平面図の灯体は常に出す
        const o = { fixture: f, sel: isSel(f.id), st: lightState(f.id), color: (lightOf(f.id) || {}).color, no: showOn("no") ? label(f.id) : "", moving: E.isMoving(f), step: strobeStepOf(f.id), outline: planFixtureOutline };
        if (f.mount.type === "cyc") o.bar = cycFixtureBar(P, f);
        drawFixtureMark(pctx, X, Y, markShapeOf(f), o);
        if(state.rig?.simpleLighting?.presetId==='round44'&&E.isCanopy(f,state.rig)){pctx.save();pctx.strokeStyle=hexA(o.color||'#f2ead6',.8);pctx.lineWidth=2;for(const radius of [18,22]){pctx.beginPath();pctx.arc(X,Y,radius,0,Math.PI*2);pctx.stroke();}pctx.restore();}
      }
    });
    // バトンの名前と予告（印の上に重ねて、暗い板の上に書く）
    planLabels.forEach((L) => plateText(pctx, L.text, L.x, L.y, { color: L.color }));
    // 作業灯を消す（2026-09-13 本人要望）。灯体の印は暗くしたくないので、印より前・マーキーより後に重ねる
    drawBordersPlan(pctx, P, state.dims);
    if (state.mode === "move" && showOn("blackout")) paintBlackout(pctx, plan, litSpots);
    if (state.mode === "move" && showOn("blackout")) drawLasers(pctx, P, "plan", 0.35); drawMirrorBalls(pctx, P, "plan", 0.35);
    compositeSpatial(pctx, P, B.w / d.W, "plan");
    if (state.mode === "move") redrawFixtureInfoPlan(pctx, P, B);
    if (state.mode === "move" && showOn("blackout")) {
      planLabels.forEach((L) => plateText(pctx, L.text, L.x, L.y, { color: L.color }));
      drawBordersPlan(pctx, P, state.dims);
    }
    // 範囲選択（マーキー）。灯体の上に重ねて描く
    if (state.drag && state.drag.kind === "marquee" && state.drag.moved) {
      const dg = state.drag;
      const x = Math.min(dg.x0, dg.x1), y = Math.min(dg.y0, dg.y1), mw = Math.abs(dg.x1 - dg.x0), mh = Math.abs(dg.y1 - dg.y0);
      pctx.save(); pctx.fillStyle = "rgba(211,172,89,0.12)"; pctx.strokeStyle = "rgba(211,172,89,0.85)"; pctx.lineWidth = 1.5; pctx.setLineDash([7, 5]);
      pctx.fillRect(x, y, mw, mh); pctx.strokeRect(x, y, mw, mh); pctx.restore();
    }
    } finally { frameCost?.end(layerToken); frameCost?.end(frameCostToken); }
  }
  const inBox = (p, B) => p.X >= B.x && p.X <= B.x + B.w && p.Y >= B.y && p.Y <= B.y + B.h;
  function hexA(hex, a) { const v = parseInt((hex || "#f2ead6").slice(1), 16); return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`; }
  /* 光は1本の線ではなく広がる（2026-09-11 本人指摘）。出どころから照射先へ、
     照射先での輪の半径 = 距離×tan(広がり/2) まで開く三角形として描く。
     真上から見て真下を照らす灯は投影すると長さが0になるので、輪は必ず別に描く。 */
  /* 舞台スケッチ側の配置（演者・セット）。光がどこへ当たるかを確かめるための下敷きなので、
     姿勢や向きは描かず、実寸の高さと立ち位置だけを影絵で出す。光より先に描いて、光を上に重ねる。 */
  // This cache lives for one synchronous draw only. A new pose, position,
  // camera or host-clock sample is always projected afresh on the next frame.
  let pieceRigFrame = null, foregroundClipFrame = null;
  function projectedPieceRig(F, pc, args) {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.performer.rig");
    try {
    if (!pieceRigFrame) return F.buildRig(...args);
    let entries = pieceRigFrame.get(pc);
    if (!entries) { entries = []; pieceRigFrame.set(pc, entries); }
    const previous = entries.find(entry => entry.F === F && entry.args.every((value, i) => value === args[i]));
    if (previous) return previous.rig;
    const rig = F.buildRig(...args);
    entries.push({ F, args, rig });
    return rig;
    } finally { frameCost?.end(frameCostToken); }
  }
  let playbackPreviewPieces = null;
  let timelinePlaybackFrame = null;
  function setTimelinePlaybackFrame(input) {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.handoff");
    try {
    timelinePlaybackFrame = input && input.sceneId === scene().id && Number.isFinite(input.tMs) ? input : null;
    requestDraw();
    } finally { frameCost?.end(frameCostToken); }
  }
  // Use the host stage clock, placements and joints only while painting.
  // Never put playback samples into the editable draft or its undo history.
  function withTimelinePlaybackDraw(paint) {
    const input = timelinePlaybackFrame;
    if (!input || input.sceneId !== scene().id || state.mode !== "move" || state.play.on) return paint();
    const keys = ["dims","rig","curtains","levelCurve","venueMask","play"];
    const before = keys.map(key => [key,state[key]]);
    const prior = {cue:drawCueOverride,pieces:playbackPreviewPieces,quick:spatialQuick};
    try {
      Object.assign(state,{dims:input.design.stage,rig:input.design.rig,curtains:input.design.curtains || state.curtains,
        levelCurve:input.design.levelCurve || null,venueMask:input.venueMask || state.venueMask,
        play:{...state.play,t:input.tMs}});
      if (!lxFade) drawCueOverride=input.cue;
      playbackPreviewPieces=input.pieces;spatialQuick=Boolean(input.running);
      return paint();
    } finally {
      for (const [key,value] of before) state[key]=value;
      drawCueOverride=prior.cue;playbackPreviewPieces=prior.pieces;spatialQuick=prior.quick;
    }
  }
  let playbackPreviewActive = false, playbackPreviewDrawing = false;
  const piecesOf = () => playbackPreviewPieces || (scene().pieces || []);
  /* 幕・ホリゾントの板（1〜2枚）を世界座標(m)の左右端点で返す。ox は向き(facing)を
     織り込んだベクトルへ変換してあるので、どの図の projector へ渡しても回転・遠近が
     自動で正しくなる（出典: rig-engine.js curtainParts ＝ stage-machinery.js machineryParts の移植）。 */
  function curtainPanelsWorld(pc, d) {
    const wM = E.finite(pc.w, 1) * d.W;
    const hM = Math.min(E.finite(pc.hM, 6), d.H);
    // 一文字幕だけは床から立つのではなく、上から垂れる＝下端の高さ（liftM）を持つ
    const parts = E.curtainParts(pc, { w: wM, h: hM, lift: E.clamp(E.finite(pc.liftM, 0), 0, d.H) });
    const rad = ((pc.facing || 0) * Math.PI) / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const cx = (pc.u - 0.5) * d.W, cy = pc.v * d.D;
    return parts.map((part) => {
      const px = cx + part.ox * cos, py = cy + part.ox * sin, halfW = part.w / 2;
      return {
        leftX: px - halfW * cos, leftY: py - halfW * sin,
        rightX: px + halfW * cos, rightY: py + halfW * sin,
        lift: part.lift, h: part.h,
      };
    });
  }
  function drawCurtainPlan(ctx, P, pc, d) {
    // 振り落とし・ホリゾントは全開（100%）で上へ消える＝平面図からも消える（本体と同じ規則）
    const open = E.clamp(E.finite(pc.open, 0), 0, 100);
    if (["drop", "cyc"].includes(pc.curtainKind) && open >= 100) return;
    const panels = curtainPanelsWorld(pc, d);
    ctx.save();
    const masking = pc.solid || pc.curtainKind === "border" || pc.curtainKind === "leg";
    ctx.strokeStyle = masking ? workSurface("wing", surface("#12100e")) : hexA(pc.color || "#000000", 0.9); ctx.lineWidth = 7; ctx.lineCap = "butt";
    panels.forEach((part) => {
      const a = P({ x: part.leftX, y: part.leftY, z: 0 }), b = P({ x: part.rightX, y: part.rightY, z: 0 });
      ctx.beginPath(); ctx.moveTo(a.X, a.Y); ctx.lineTo(b.X, b.Y); ctx.stroke();
    });
    const mid = panels[0];
    const lp = P({ x: (mid.leftX + mid.rightX) / 2, y: (mid.leftY + mid.rightY) / 2, z: 0 });
    ctx.fillStyle = "rgba(240,231,214,0.5)"; ctx.font = "13px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
    if (showOn("names")) ctx.fillText(pc.name, lp.X, lp.Y + 6); ctx.textAlign = "left";
    ctx.restore();
  }
  /* 一文字幕。灯体を<b>描いたあと</b>に重ねる——客席から見て隠れているかを確かめるための幕なので、
     灯体の上に載せないと意味がない。ただし完全に塗り潰すと設計できないので、
     布は濃いめの半透明にして、下の灯体がうっすら透ける（2026-09-13 本人要望）。 */
  function drawBordersPlan(ctx, P, d) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.static.curtains", {canvas:ctx.canvas?.id});
    try { borderPieces().forEach((pc) => drawCurtainPlan(ctx, P, pc, d)); }
    finally { frameCost?.end(frameCostToken); }
  }
  function drawBordersUp(ctx, P, d) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.static.curtains", {canvas:ctx.canvas?.id});
    try {
    // The front view paints host masking separately, in its own depth order.
    if (ctx.canvas === secF && state.frontCurtains) return;
    borderPieces().forEach((pc) => drawCurtainUp(ctx, P, pc, d));
    } finally { frameCost?.end(frameCostToken); }
  }

  // Visual-only port from stage-sketch.js e72555dc: drawFrontVenue's ceiling,
  // clipToWingSpace / paintLeg (16923, 17063–17156), not plan-view drawWings.
  // Host dimensions/depths/shades come from gammaLightingContext; metres go
  // through this section's projector. Never changes curtainParts or save data.
  function drawFrontMasking(ctx, P, foreground = false) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.static.masking", {canvas:ctx.canvas?.id});
    try {
    const d = state.dims, host = state.frontCurtains;
    if (ctx.canvas !== secF || !host) return;
    if (foreground) {
      // Same saved-design/presence/display conditions and venue-first opening
      // as drawFrontBorderCurtain (19420). Do not substitute the editor's default.
      if (!host.frontBorderVisible || !showOn("border")) return;
      const opening = E.clamp(E.finite(host.prosH, 6.2), 1, d.H);
      if (opening >= d.H - 0.01) return;
      paintFrontCloth(ctx, P, { u: .5, v: 1, w: 1, liftM: opening, hM: d.H-opening }, true);
      return;
    }
    const w = logicalWidth(ctx.canvas), h = logicalHeight(ctx.canvas);
    const at = (u,v,z=0) => P({x:(u-.5)*d.W,y:v*d.D,z});
    const bl=at(0,0), br=at(1,0), fl=at(0,1), fr=at(1,1);
    // backAreaRect uses the back ceiling without the seat's vertical stretch.
    const backY = at(0,0,d.H).Y, legTop=backY-2;
    ctx.save();ctx.setLineDash([]);
    ctx.fillStyle=surface("#11100f");
    if(backY>0)ctx.fillRect(0,0,w,backY);
    if(host.frame){
      ctx.fillRect(0,0,Math.max(0,fl.X),fl.Y);
      if(fr.X<w)ctx.fillRect(fr.X,0,w-fr.X,fr.Y);
    }
    if (showOn("legs")) {
      // Exact front-view clipping: curtains never cover the acting floor or
      // backdrop, including the shaped floor of a custom venue.
      ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);
      const floors=host.floorPolygons || [[[0,0],[1,0],[1,1],[0,1]]];
      floors.forEach(poly=>{poly.map(([u,v])=>at(u,v)).forEach((q,i)=>i?ctx.lineTo(q.X,q.Y):ctx.moveTo(q.X,q.Y));ctx.closePath();});
      ctx.rect(bl.X,backY,br.X-bl.X,bl.Y-backY);ctx.clip("evenodd");
      if(host.frame)[-1,1].forEach(side=>{
        const center=at(.5,0).X, edge=side<0?0:w;
        const space=ctx.createLinearGradient(center,0,edge,0);
        space.addColorStop(0,hexA(surface("#181411"),.95));
        space.addColorStop(.55,hexA(surface("#100e0c"),.95));
        space.addColorStop(1,hexA(surface("#0a0908"),.95));
        ctx.fillStyle=space;ctx.fillRect(Math.min(center,edge),legTop,Math.abs(edge-center),fl.Y-legTop);
      });
      [...(host.legs || [])].sort((a,b)=>a.v-b.v).forEach(leg=>{
        const floorAt=at(leg.u,leg.v).Y,inner=at(leg.u,leg.v).X;
        const outer=at(leg.u+leg.side*3/d.W,leg.v).X,shade=leg.shade;
        const cloth=ctx.createLinearGradient(outer,0,inner,0);
        cloth.addColorStop(0,hexA(surface("#0b0a09"),.97*shade));
        cloth.addColorStop(.7,hexA(surface("#100e0c"),.95*shade));
        cloth.addColorStop(1,hexA(surface("#1f1a16"),.93*shade));
        ctx.fillStyle=cloth;ctx.fillRect(Math.min(outer,inner),legTop,Math.abs(inner-outer),floorAt-legTop);
        ctx.strokeStyle=`rgba(0,0,0,${.3*shade})`;ctx.lineWidth=1;
        for(let f=1;f<4;f++){
          const x=outer+(inner-outer)*f/4;ctx.beginPath();ctx.moveTo(x,legTop);ctx.lineTo(x,floorAt);ctx.stroke();
        }
      });
      ctx.restore();
    }
    ctx.restore();
    // No extra per-batten rectangles: drawFrontVenue has only the ceiling band.
    } finally { frameCost?.end(frameCostToken); }
  }
  function paintFrontCloth(ctx, P, pc, sky = false) {
    const d=state.dims, left=(pc.u-.5-pc.w/2)*d.W, right=(pc.u-.5+pc.w/2)*d.W;
    const at=(x,z)=>P({x,y:pc.v*d.D,z}), bottom=pc.liftM, top=Math.min(d.H,bottom+pc.hM);
    const bl=at(left,bottom),br=at(right,bottom),tl=at(left,top),tr=at(right,top);
    const skyY=sky?Math.min(tl.Y,tr.Y,0)-logicalHeight(ctx.canvas)*4:Math.min(tl.Y,tr.Y);
    const cloth=ctx.createLinearGradient(0,skyY,0,Math.max(bl.Y,br.Y));
    cloth.addColorStop(0,surface("#0b0a09"));cloth.addColorStop(.72,surface("#100e0c"));cloth.addColorStop(1,surface("#1f1a16"));
    ctx.save();ctx.beginPath();ctx.moveTo(bl.X,bl.Y);ctx.lineTo(br.X,br.Y);ctx.lineTo(tr.X,tr.Y);
    if(sky){ctx.lineTo(tr.X,skyY);ctx.lineTo(tl.X,skyY);}ctx.lineTo(tl.X,tl.Y);ctx.closePath();ctx.fillStyle=cloth;ctx.fill();ctx.clip();
    ctx.strokeStyle="rgba(0,0,0,0.3)";ctx.lineWidth=1;ctx.setLineDash([]);
    for(let x=left+.75;x<right-.375;x+=.75){const a=at(x,top),b=at(x,bottom);ctx.beginPath();if(sky){ctx.moveTo(a.X,skyY);ctx.lineTo(a.X,a.Y);}else ctx.moveTo(a.X,a.Y);ctx.lineTo(b.X,b.Y);ctx.stroke();}
    ctx.restore();
  }

  function drawPiecesPlan(ctx, P, B) {
    const d = state.dims, pxM = B.w / d.W;
    E.orderStagePieces(piecesOf(), "plan").forEach((pc) => {
      if (!showPiece(pc)) return;            // R-09: 種類ごとに出し入れする
      if (pc.kind === "curtain") { drawCurtainPlan(ctx, P, pc, d); return; }
      const q = P({ x: (pc.u - 0.5) * d.W, y: pc.v * d.D, z: 0 });
      const rw = Math.max(4, (pc.kind === "set" ? 0.9 : 0.45) * pxM), rd = Math.max(3, (pc.kind === "set" ? 0.9 : 0.3) * pxM);
      ctx.save();
      /* R-13 ①（2026-09-18）: 大道具は実寸・向きどおりの足あと（平面図の投影は z を無視するので、
         共有部品の「天面」がそのまま上から見た形になる＝本体の平面図と同じ）。演者は従来の楕円。 */
      const painted = pc.kind !== "performer" ? paintSetBoxes(ctx, pc, d, P, 0) : null;
      let labelY = q.Y + rd + 4;
      if (painted) {
        labelY = painted.maxY + 4;
      } else {
        ctx.fillStyle = "rgba(240,231,214,0.16)"; ctx.strokeStyle = "rgba(240,231,214,0.4)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(q.X, q.Y, rw, rd, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = "rgba(240,231,214,0.5)"; ctx.font = "15px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
      if (showOn("names")) ctx.fillText(pc.name, q.X, labelY); ctx.textAlign = "left";
      ctx.restore();
    });
  }
  /* R-13 ①②（2026-09-18）: 大道具は舞台スケッチ本体と同じ共有部品（stage-set-render.js）で塗る。
     以前は幅 0.9m×2 固定の長方形で、サイズ感が本体と食い違っていた。
     ★形（parts）が受け渡しに乗っていればそれを、無ければ寸法だけの箱1個にする。
     ★球は round で丸く塗る（箱で代用すると球の中に立方体が重なって見える）。
     ★共有部品が読めない環境では null を返し、呼び出し側が従来の描き方へ落ちる。 */
  const setPartsOf = (pc) => {
    if (Array.isArray(pc.parts) && pc.parts.length) return pc.parts;
    // 球は round で丸く塗る。ここで箱を代用すると、球の中に立方体が重なって出る
    if (pc.round) return [];
    return window.SHOSAI_SET_RENDER ? window.SHOSAI_SET_RENDER.fallbackBoxes(pc.dims, pc.hM) : [];
  };
  /* 奥の面から先に塗るための「遠さ」。側面図では奥行きの軸が左右（x）へ入れ替わる。 */
  const setDepthFor = (yawDeg) => (yawDeg === -90 ? (p) => p.x : yawDeg === 90 ? (p) => -p.x : (p) => -p.y);
  function paintSetBoxes(ctx, pc, d, P, yawDeg, shade) {
    const R = window.SHOSAI_SET_RENDER; if (!R) return null;
    const parts = setPartsOf(pc);
    if (!parts.length && !pc.round) return null;
    return R.paintParts(ctx, parts, pc, d, P, { depthOf: setDepthFor(yawDeg), round: pc.round, shade });
  }
  /* 立面（正面・側面・3D）。P は世界座標→画面。pxPerM はその図の1mあたりの画素。
     3Dでは奥行きで縮むので、投影が返す scale を掛ける。 */
  /* 立面（正面・側面・3D）の演者は、舞台スケッチ本体と同じ骨格モデル（stage-figure.js）で描く。
     見え方の差は「向き」と「奥行きの縮み」だけで、姿勢・胴の断面・手足の太さは本体と同じ式。
       yaw: 体の向き。正面図は facing そのまま。側面図はカメラが90°回るぶんを足す
            （下手を見る＝舞台中央から下手側を向くので、客席が画面の左。客席向き(+z)が左へ来る）。
       zDrop: 奥行き1mが画面で縦に動く量×身長。3Dだけ効く（本体 performerRig と同じ式）。
     セットは箱のまま（本体の装置は種類が多く、下敷きには箱で足りる）。 */
  function drawCurtainUp(ctx, P, pc, d) {
    const panels = curtainPanelsWorld(pc, d);
    ctx.save();
    panels.forEach((part) => {
      const fl = P({ x: part.leftX, y: part.leftY, z: part.lift });
      const fr = P({ x: part.rightX, y: part.rightY, z: part.lift });
      const tl = P({ x: part.leftX, y: part.leftY, z: part.lift + part.h });
      const tr = P({ x: part.rightX, y: part.rightY, z: part.lift + part.h });
      // 色は黒に固定（2026-09-13 本人指摘「幕が紫色に見える」で#784047から変更。
      // stage-machinery.js側も既定を黒へ修正済み）。立面での塗りの濃さは
      // 本体側で決めていない試作独自の値——0.55だと後ろの壁いっぱいを覆って灯体の光と競合したので、
      // 「下敷き」らしく控えめな0.3へ落とした（2026-09-13 本人指摘「色が強い」）。
      /* 前幕・ホリゾントは「下敷き」なので薄く（0.3）。
         一文字幕・袖幕・前一文字は<b>隠すための布</b>なので<b>不透明</b>に塗る。
         2026-09-13 実害: 半透明（0.66〜0.88）で塗ると、光の帯の上に黒が重なった結果が
         背景（#0d0e10）より暗くなり、作業灯を消したときにマスクの穴からその暗い部分が
         「黒い光」として見えていた（本人指摘）。布が光を遮るのだから、透かさず塗るのが正しい。
         色は背景よりわずかに明るくして、布そのものの形は塗りと陰影で読めるようにする。 */
      const masking = pc.solid || pc.curtainKind === "border" || pc.curtainKind === "leg" || (state.rig.simpleLighting?.version===2 && ['front','traveler'].includes(pc.curtainKind));
      ctx.fillStyle = masking ? workSurface("wing", surface("#12100e")) : hexA(pc.color || "#000000", 0.3);
      ctx.beginPath(); ctx.moveTo(fl.X, fl.Y); ctx.lineTo(fr.X, fr.Y); ctx.lineTo(tr.X, tr.Y); ctx.lineTo(tl.X, tl.Y); ctx.closePath();
      if(state.rig.simpleLighting?.version===2 && pc.curtainKind==='scrim' && window.SHOSAI_SCRIM){
        const hex=pc.color||'#efe7d6',rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
        window.SHOSAI_SCRIM.paintFront(ctx,[fl,fr,tr,tl].map(p=>({x:p.X,y:p.Y})),E.clamp(E.finite(pc.sheer,0),0,100),{black:rgb.reduce((a,b)=>a+b,0)<384,scale:1});
      }else ctx.fill();
      if(state.rig.simpleLighting?.version===2 && pc.curtainKind==='cyc' && !masking){
        ctx.save();ctx.clip();
        const receiverP=point=>P({...point,y:part.leftY+(part.rightY-part.leftY)*(point.x-part.leftX)/(part.rightX-part.leftX||1)});
        for(const fixture of state.rig.fixtures){
          if(fixture.mount.type!=='cyc')continue;
          const light=lightOf(fixture.id);if(!visibleLight(fixture,light))continue;
          const amount=legacyVisualAlpha(E.clamp(litFactorOf(fixture,light),0,1));
          drawCycWash(ctx,cycWashQuads(fixture,light,receiverP,d),light.color,amount,cycGradientOf(light));
        }
        ctx.restore();
      }
      if(!window.SHOSAI_STAGE_MACHINERY.isMaskingCurtain(pc)){ctx.strokeStyle="rgba(240,231,214,0.22)";ctx.lineWidth=1;ctx.stroke();}
    });
    const p0 = panels[0];
    const lbl = P({ x: (p0.leftX + p0.rightX) / 2, y: (p0.leftY + p0.rightY) / 2, z: p0.lift });
    ctx.fillStyle = "rgba(240,231,214,0.45)"; ctx.font = "14px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
    if (showOn("names")) ctx.fillText(pc.name, lbl.X, lbl.Y + 4); ctx.textAlign = "left";
    ctx.restore();
  }
  /* 人物を塗り直すための実際の照射。選択による帯のdimは人物の受光へ混ぜない。
     cycは壁を照らす専用灯なので、人物への直射としては数えない。 */
  const spatialScene = () => state.mode === "move" && state.rig.fixtures.some(f => { const l = lightOf(f.id); return visibleLight(f, l) && ["air", "house"].includes(l.surface); });
  // One reusable alpha sheet replaces the escaping cone's hard polygon fill.
  // Its transverse profile is drawBeam's profile; its last 28% fades like a
  // landing beam. Level, geometry and view are applied at draw time, not cached.
  const AIR_BEAM_SHEET_SIZE = 256, AIR_BEAM_SHEET_LIMIT = 8;
  const airBeamSheets = new Map();
  function airBeamSheet(color, light) {
    const profile = beamEdgeProfile(light), key = color + ':' + JSON.stringify(profile);
    if (airBeamSheets.has(key)) return airBeamSheets.get(key);
    const cv = document.createElement('canvas'); cv.width = cv.height = AIR_BEAM_SHEET_SIZE;
    const c = cv.getContext('2d'), image = c.createImageData(cv.width, cv.height);
    const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    const edge = t => {
      if (t <= 0 || t >= 1) return 0;
      for (let i = 1; i < profile.length; i++) {
        const [a, wa] = profile[i - 1], [b, wb] = profile[i];
        if (t <= b) return wa + (wb - wa) * (t - a) / (b - a);
      }
      return 0;
    };
    for (let y = 0; y < cv.height; y++) {
      const distance = (y + .5) / cv.height;
      const fade = Math.min(1, (1 - distance) / (1 - BEAM_LANDING_FADE_START));
      for (let x = 0; x < cv.width; x++) {
        const i = (y * cv.width + x) * 4;
        image.data[i] = rgb[0]; image.data[i + 1] = rgb[1]; image.data[i + 2] = rgb[2];
        image.data[i + 3] = Math.round(255 * .24 * fade * edge(.5 + ((x + .5) / cv.width - .5) / distance));
      }
    }
    c.putImageData(image, 0, 0); // CPU upload only; no extra light paint passes.
    if (airBeamSheets.size >= AIR_BEAM_SHEET_LIMIT) airBeamSheets.delete(airBeamSheets.keys().next().value);
    airBeamSheets.set(key, cv);
    return cv;
  }
  function airBeamFrame(from, cone) {
    const dx = cone.centre.X - from.X, dy = cone.centre.Y - from.Y, span = Math.hypot(dx, dy);
    if (!(span > 1e-6)) return null;
    const ux = dx / span, uy = dy / span;
    let low = Infinity, high = -Infinity;
    for (const p of cone.hull) {
      const x = p.X - from.X, y = p.Y - from.Y, along = x * ux + y * uy;
      if (along <= 1e-6) continue;
      const angle = Math.atan2(-x * uy + y * ux, along);
      low = Math.min(low, angle); high = Math.max(high, angle);
    }
    // Use the two projected tangent rays, not a symmetric width about the
    // world centre ray. Perspective can put that ray off the visual bisector.
    if (!(high > low)) return null;
    const mid = (low + high) / 2, vx = ux * Math.cos(mid) - uy * Math.sin(mid), vy = uy * Math.cos(mid) + ux * Math.sin(mid);
    const length = Math.max(...cone.hull.map(p => (p.X - from.X) * vx + (p.Y - from.Y) * vy));
    const width = length * Math.tan((high - low) / 2);
    return length > 1e-6 && width > 1e-6 ? { ax: -vy * width, ay: vx * width, bx: vx * length, by: vy * length } : null;
  }
  function spatialLight(ctx, P, k, kind, f, spots, rayFromLens) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.spatial", {canvas:ctx.canvas?.id});
    try {
    const l = lightOf(f.id);
    /* 客席向きは各図の専用分岐で描く。空中光は体積光へ渡すだけだと、もや0の現在は
       狙い点しか残らないため、ここで通常の光条も必ず描く。 */
    const canopy = state.rig?.simpleLighting?.presetId === 'round44' && E.isCanopy(f, state.rig);
    if (!canopy && l.surface !== 'air') return false;
    if (!showOn('beam')) return true;
    const S = rayFromLens ? rayFromLens.S : fixtureWorld(f);
    const aim = canopy ? f.fixedSetup?.path?.a : null;
    const T = rayFromLens ? rayFromLens.T : canopy ? (aim ? E.pointWorld(aim, state.dims) : null) : targetAt(f.id, state.play.t);
    // Degenerate rays must not interrupt any view or reach the canvas APIs.
    if (!S || !T || ![S.x,S.y,S.z,T.x,T.y,T.z].every(Number.isFinite)
      || !(Math.hypot(T.x-S.x,T.y-S.y,T.z-S.z) > 1e-6)) return true;
    if(canopy){
      const ellipse=E.spotEllipse(S,T,beamOf(f),'ceiling');
      if(!ellipse || ![ellipse.a,ellipse.b].every(n=>Number.isFinite(n)&&n>0))return true;
      const from=P(S),to=P(T),lv=litFactorOf(f,l);
      const view=kind==='plan'?'plan':kind.startsWith('front')?'front':'side';
      const sp=drawBeam(ctx,from,to,{S,T},colorOf(f,l),beamOf(f),false,k,
        view==='plan'?[1,1]:[1,.06],view==='plan',false,lv,renderLight(f,l),'ceiling',P,frameOf(f,l));
      spots.push({fromX:from.X,fromY:from.Y,...sp,lv});
      if(view!=='plan'){
        const a=P({x:T.x+(view==='side'?0:ellipse.a),y:T.y+(view==='side'?ellipse.a:0),z:T.z});
        const b=P({x:T.x-(view==='side'?0:ellipse.a),y:T.y-(view==='side'?ellipse.a:0),z:T.z});
        ctx.save();ctx.strokeStyle=hexA(colorOf(f,l),visualAlpha(lv)*.7);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a.X,a.Y);ctx.lineTo(b.X,b.Y);ctx.stroke();ctx.restore();
      }
      return true;
    }
    const from = P(S), target = P(T), landing = V.finiteLanding(S, T, state.dims);
    if (!landing && kind !== 'plan' && V.coneProjection) {
      const cone = V.coneProjection(S, T, beamOf(f), state.dims, P);
      if (cone && cone.hull.length >= 3) {
        const lv = litFactorOf(f, l), span = Math.hypot(cone.centre.X - from.X, cone.centre.Y - from.Y);
        const radius = Math.max(1, ...cone.hull.map(p => Math.hypot(p.X-cone.centre.X, p.Y-cone.centre.Y)));
        const compiled = V.compile({ S, T, deg: beamOf(f), level: lv, color: colorOf(f, l) });
        const facingViewer = compiled && V.glareWeight(compiled, kind) > 0.35;
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        ctx.beginPath(); cone.hull.forEach((p,i) => i ? ctx.lineTo(p.X,p.Y) : ctx.moveTo(p.X,p.Y)); ctx.closePath(); ctx.clip();
        const frame = !facingViewer && span >= radius * .5 ? airBeamFrame(from, cone) : null;
        if (frame) {
          const sheet = airBeamSheet(colorOf(f, l), renderLight(f, l));
          ctx.globalAlpha *= visualAlpha(lv);
          ctx.transform(frame.ax, frame.ay, frame.bx, frame.by, from.X, from.Y);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(sheet, -1, 0, 2, 1);
        } else {
        const gradient = ctx.createRadialGradient(cone.centre.X,cone.centre.Y,0,cone.centre.X,cone.centre.Y,radius);
        gradient.addColorStop(0,hexA(colorOf(f, l),.24*visualAlpha(lv)));
        if (facingViewer) {
          gradient.addColorStop(.55,hexA(colorOf(f, l),.10*visualAlpha(lv)));
          gradient.addColorStop(.85,hexA(colorOf(f, l),.015*visualAlpha(lv)));
        } else gradient.addColorStop(.78,hexA(colorOf(f, l),.18*visualAlpha(lv)));
        gradient.addColorStop(1,hexA(colorOf(f, l),0)); ctx.fillStyle=gradient;
        ctx.fillRect(0,0,logicalWidth(ctx.canvas),logicalHeight(ctx.canvas));
        }
        ctx.restore();
        spots.push({fromX:from.X,fromY:from.Y,coneHull:cone.hull,lv});
        drawDirectionLine(ctx,from,target,colorOf(f, l),lv,false);
        return true;
      }
    }
    const ray = landing ? null : beamPastTarget(S, T, from, target, ctx.canvas);
    const worldEnd = landing ? landing.world : ray.world, screenEnd = landing ? P(landing.world) : ray.screen;
    const view = kind === "plan" ? "plan" : kind.startsWith("front") ? "front" : "side";
    const lv = litFactorOf(f, l), dim = false;
    const sp = drawBeam(ctx, from, screenEnd, { S, T: worldEnd }, colorOf(f, l), beamOf(f), dim, k,
      squashFor(view, landing ? landing.surface : "air"), view === "plan", !landing,
      lv, renderLight(f, l), landing ? landing.surface : null, P, frameOf(f, l));
    spots.push({ fromX: from.X, fromY: from.Y, ...sp, lv });
    if (view !== "plan") drawDirectionLine(ctx, from, target, colorOf(f, l), lv, dim);
    return true;
    } finally { frameCost?.end(frameCostToken); }
  }
  function compositeSpatial(ctx, P, k, kind, options = {}, rayFor) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.composite", {canvas:ctx.canvas?.id});
    try {
    if (!spatialScene() || !showOn("beam")) return;
    const all = performerBeams(), beams = state.rig.fixtures.flatMap(f => {
      const l = lightOf(f.id); if (!visibleLight(f, l) || !["air", "house"].includes(l.surface) || f.mount.type === "cyc") return [];
      const { S, T } = rayFor ? rayFor(f) : { S: fixtureWorld(f), T: targetAt(f.id, state.play.t) };
      if (!S || !T || !Number.isFinite(Math.hypot(T.x-S.x,T.y-S.y,T.z-S.z))) return [];
      const b = V.compile({S,T,deg:beamOf(f),level:litFactorOf(f,l),color:colorOf(f, l),doors:E.frameDoors(f,l,l.surface==='house'?'z':'y'),profile:goboProfile(l),f,l});
      return b ? [b] : [];
    });
    const yawDeg = kind === "shimote" ? -90 : kind === "kamite" ? 90 : 0;
    const people = kind === "plan" || !showOn("performers") ? [] : piecesOf().filter(p=>p.kind==="performer");
    // The receiver emitters and stage order are common to every performer in
    // this composite. Recompiling and sorting once per person was quadratic.
    const paintOptions = { ...options, yawDeg, relight: showOn("blackout"), beams: all };
    const prepared = people.length ? preparePiecesUp(paintOptions) : null;
    V.render(ctx,P,state.dims,kind,beams,people,p=>drawPiecesUp(ctx,P,k,{...paintOptions,only:p.id,prepared}),V.haze(cue()),Boolean(state.drag||state.play.on||spatialQuick),VISUAL_GAIN);
    for (const b of beams) {
      // 客席向きの光・まぶしさ・ハンドルは、もやから独立した各図の専用分岐で描画済み。
      if (b.l.surface === "house") continue;
      const q=P(b.S), w=V.glareWeight(b,kind);
      if(w>0) {
        const radius = w > .35 && kind !== 'plan' ? k * (.9 + 2.4 * b.level) : k * .8;
        drawGlare(ctx,q.X,q.Y,radius*glareMul(b.l),b.color,b.level*w,false);
      }
      const proj=kind==='plan'?houseProjPlan(P,planBox()):kind.startsWith('front')&&b.l.surface==='house'?houseHandleProj(P,b.S,state.dims.D):b.l.surface==='house'?houseProjSide(P):P;
      const guide=showOn('path')?E.pathGuide(b.l,state.dims):null;
      if(guide){ctx.save();ctx.strokeStyle=isSel(b.f.id)?'rgba(223,100,51,.9)':'rgba(223,100,51,.35)';ctx.lineWidth=2;ctx.setLineDash([8,6]);
        if(guide.kind==='line'){const a=proj(guide.a),z=proj(guide.b);ctx.beginPath();ctx.moveTo(a.X,a.Y);ctx.lineTo(z.X,z.Y);ctx.stroke();}
        else strokeLoop(ctx,proj,guide);ctx.restore();}
      if(isSel(b.f.id)) {
        drawHandles(ctx,proj,b.l,b.f.id);
        const t=proj(b.T),be=V.finiteLanding(b.S,b.T,state.dims);
        plateText(ctx,be ? (be.surface==='floor'?'床に届く':'ホリゾントに届く') : b.l.surface==='house'?'客席へ':'空中を通る',t.X+22,t.Y-28);
      }
    }
    if(distanceMetric && !kind.startsWith('front')) {
      ctx.save();ctx.font='16px sans-serif';ctx.fillStyle='#efe7d6';
      for(const m of [0,3,6,9,12]){const q=P({x:0,y:state.dims.D+m,z:0});
        if(kind==='plan') plateText(ctx,metresText(m),planBox().x-52,q.Y); else plateText(ctx,metresText(m),q.X-22,logicalHeight(ctx.canvas)-24);
      }ctx.restore();
    }
    if(kind!=="plan" && !options.skipBorders) drawBordersUp(ctx,P,state.dims);
    } finally { frameCost?.end(frameCostToken); }
  }

  function performerBeams() {
    return state.rig.fixtures.flatMap((f) => {
      const l = lightOf(f.id);
      if (!visibleLight(f, l) || f.mount.type === "cyc") return [];
      const level = litFactorOf(f, l), S = fixtureWorld(f), T = targetAt(f.id, state.play.t);
      if (!(level > 0) || !S || !T) return [];
      const end = beamEnd(l, S, T), frame = frameOf(f, l);
      const axis = end.surface === "back" ? "z" : end.surface === "floor" ? "y" : frame ? frame.axis : "y";
      return [{ S, T, level: level * VISUAL_GAIN, deg: beamOf(f), color: colorOf(f, l), doors: frame ? E.frameDoors(f, l, axis) : [] }];
    });
  }
  function receiverBeams() {
    const adapter = window.SHOSAI_STAGE_LIGHT_CUE_OVERLAY;
    if (!adapter) return [];
    return state.rig.fixtures.flatMap(f => {
      const l = lightOf(f.id);
      if (!visibleLight(f, l) || f.mount.type === "cyc" || E.isLaser(f)) return [];
      const S = fixtureWorld(f), T = targetAt(f.id, state.play.t);
      const ray = adapter.receiverFrom(f, { ...renderLight(f, l), level: litFactorOf(f, l) * 100, color: colorOf(f, l) }, S, T, E, null, beamOf(f));
      return ray ? [ray] : [];
    });
  }
  /* 消灯後に受光した人だけ塗り直す際も、手前の箱を突き抜けないようにする。
     箱の実寸8頂点の投影を使い、重なる装置は一つずつclipする（重複で穴が戻らない）。 */
  function clipForegroundSets(ctx, P, pieces, dims, curtainVisible) {
    const R = window.SHOSAI_SET_RENDER;
    if (!R) return;
    const cross = (a, b, c) => (b.X-a.X)*(c.Y-a.Y)-(b.Y-a.Y)*(c.X-a.X);
    const hull = points => {
      const pts = points.filter(p => Number.isFinite(p.X) && Number.isFinite(p.Y)).sort((a,b)=>a.X-b.X || a.Y-b.Y);
      const lower=[],upper=[];
      for (const p of pts) { while(lower.length>1 && cross(lower.at(-2),lower.at(-1),p)<=0) lower.pop(); lower.push(p); }
      for (const p of pts.slice().reverse()) { while(upper.length>1 && cross(upper.at(-2),upper.at(-1),p)<=0) upper.pop(); upper.push(p); }
      return lower.slice(0,-1).concat(upper.slice(0,-1));
    };
    let cache;
    if (foregroundClipFrame) {
      cache = foregroundClipFrame.get(P);
      if (!cache) { cache = new Map(); foregroundClipFrame.set(P, cache); }
    }
    // A borrowed front view owns which saved curtains are still drawable.
    // Check before the geometry cache; retired cloth must not cut out receivers.
    pieces.filter(pc => showPiece(pc) && (pc.kind === "set" || (state.rig.simpleLighting?.version===2 && pc.kind==='curtain'
      && (!curtainVisible || curtainVisible(pc.id)) && (pc.solid || ['front','traveler','leg','border'].includes(pc.curtainKind))))).forEach(pc => {
      let polygons = cache?.get(pc);
      if (!polygons) {
        polygons = pc.kind==='curtain' ? curtainPanelsWorld(pc,dims).map(panel=>[P({x:panel.leftX,y:panel.leftY,z:panel.lift}),P({x:panel.rightX,y:panel.rightY,z:panel.lift}),P({x:panel.rightX,y:panel.rightY,z:panel.lift+panel.h}),P({x:panel.leftX,y:panel.leftY,z:panel.lift+panel.h})]) : setPartsOf(pc).filter(part => !part.kind || part.kind === "box").map(part => {
          const pts = R.baseCorners(pc,part,dims).flatMap(p=>[P(p),P({...p,z:p.top})]);
          return hull(pts);
        }).filter(polygon => polygon.length >= 3);
        cache?.set(pc, polygons);
      }
      // Keep one clip per box: combining even-odd holes would reopen overlaps.
      for (const polygon of polygons) {
        ctx.beginPath(); ctx.rect(0,0,logicalWidth(ctx.canvas),logicalHeight(ctx.canvas));
        ctx.moveTo(polygon[0].X,polygon[0].Y); polygon.slice(1).forEach(p=>ctx.lineTo(p.X,p.Y)); ctx.closePath();
        ctx.clip("evenodd");
      }
    });
  }

  function preparePiecesUp(o) {
    const relight = o.relight, beams = relight ? (o.beams || performerBeams()) : null;
    const receiver = relight && window.GAMMA_LIGHT_RECEIVER_MODE !== "legacy" && window.STAGE_LIGHT_RECEIVER;
    const emitters = receiver ? receiver.compile(receiverBeams(), { goboById: E.goboById }) : null;
    const shadeBox = receiver ? (point, normal, color) => receiver.materialColor(color, receiver.sample(emitters, point, normal, state.play.t)) : null;
    const view = o.yawDeg === -90 ? "shimote" : o.yawDeg === 90 ? "kamite" : "front";
    const pieces = o.orderPieces ? o.orderPieces(piecesOf()) : E.orderStagePieces(piecesOf(), view);
    const entries = pieces.map((pc, index) => [pc, index]), byId = new Map();
    for (const entry of entries) {
      const id = entry[0].id;
      if (!byId.has(id)) byId.set(id, []);
      byId.get(id).push(entry);
    }
    return { beams, receiver, emitters, shadeBox, pieces, entries, byId };
  }
  function drawPiecesUp(ctx, P, pxPerM, opts) {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.performer.paint");
    try {
    const o = opts || {}, d = state.dims, F = window.STAGE_FIGURE;
    /* 暗幕の後に、不透明な人物を受光色で塗り直す。逆光と前明かりが共存しても黒で上書きしない。 */
    const relight = o.relight;
    const { beams, receiver, emitters, shadeBox, pieces, entries, byId } = o.prepared || preparePiecesUp(o);
    (o.only ? (byId.get(o.only) || []) : entries).forEach(([pc, index]) => {

      if (!showPiece(pc)) return;            // R-09: 種類ごとに出し入れする
      if (o.only && pc.id !== o.only) return;
      if (relight && pc.kind !== "performer" && !(receiver && pc.kind === "set" && setPartsOf(pc).length && setPartsOf(pc).every(part => !part.kind || part.kind === "box"))) return;
      if (pc.kind === "curtain") {
        if (o.paintCurtain) o.paintCurtain(ctx, pc.id);
        else drawCurtainUp(ctx, P, pc, d);
        return;
      }
      const foot = P({ x: (pc.u - 0.5) * d.W, y: pc.v * d.D, z: Math.max(0, E.finite(pc.base, 0)) });
      const sc = foot.scale == null ? 1 : foot.scale;
      const k = pxPerM * sc;
      ctx.save();
      if (relight) clipForegroundSets(ctx, P, pieces.slice(index + 1), d, o.curtainVisible);
      if (pc.kind !== "performer" || !F) {
        /* R-13 ①②（2026-09-18）: 大道具は実寸の箱を、本体と同じ共有部品（stage-set-render.js）で
           立体に塗る。以前は幅 0.9m×2 固定の長方形で、サイズ感が本体と食い違っていた。
           見る向きが side のときは奥行きの軸が x になるので、yawDeg から depthOf を選ぶ。 */
        const painted = paintSetBoxes(ctx, pc, d, P, o.yawDeg || 0, shadeBox);
        if (!painted) {
          const top = P({ x: (pc.u - 0.5) * d.W, y: pc.v * d.D, z: pc.hM });
          const h = Math.abs(foot.Y - top.Y), w = 0.9 * k;
          ctx.fillStyle = "rgba(240,231,214,0.15)"; ctx.strokeStyle = "rgba(240,231,214,0.4)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.rect(foot.X - w, foot.Y - h, w * 2, h); ctx.fill(); ctx.stroke();
        }
      } else {
        const H = pc.hM || F.DEFAULT_HEIGHT_CM / 100;
        const yaw = (((pc.facing || 0) + (o.yawDeg || 0)) * Math.PI) / 180;
        const stretch = o.stretchAt ? o.stretchAt(pc.v) : 1;
        const zDrop = o.zDropPerM ? o.zDropPerM * H : 0;
        // Host scene pieces carry a saved, support-adjusted pose too. Live
        // preview pieces replace it only while following the host clock.
        const rig = projectedPieceRig(F, pc, [pc.pose || "stand", foot.X, foot.Y, H * k, H * k * stretch, yaw, zDrop, null, pc.performancePose || null]);
        if (!relight) F.paintShadow(ctx, rig);
        F.paintBody(ctx, rig, pc.color || "#d8cdb6", pc.look || null,
          receiver ? receiver.bodyPaint(ctx, rig, { ...pc, hM: H }, d,
            { x: -Math.sin((o.yawDeg || 0) * Math.PI / 180), y: Math.cos((o.yawDeg || 0) * Math.PI / 180), z: 0 }, emitters, { tMs: state.play.t })
            : relight ? F.bodyLightPaint(ctx, rig, pc, d, o.yawDeg || 0, beams) : null);
      }
      if (relight) { ctx.restore(); return; }    // 名前と足元の影は二重に描かない
      ctx.fillStyle = "rgba(240,231,214,0.45)"; ctx.font = "14px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
      if (showOn("names")) ctx.fillText(pc.name, foot.X, foot.Y + 4); ctx.textAlign = "left";
      ctx.restore();
    });
    } finally { frameCost?.end(frameCostToken); }
  }

  /* 光の帯と、当たったところ。舞台スケッチ本体の drawLight と同じ組み立て方にする
     （stage-sketch.js: BEAM_SOFT / BEAM_EDGE / 「帯の裾を円の左右の端へ着け、下半分の弧でつないで
     一続きの輪郭として塗る」）。2026-09-11 本人指摘「平面として接地している感じがない」への対応。

     要点は3つ:
       ① 裾を「光の進む向きと直角」に取らない。斜めから差し込むほど裾が床の下へ潜り、
          床を突き抜けたように見える。裾は床に落ちた円の左右の端（水平）へ着ける。
       ② 帯と円を別々に塗らない。裾の水平線が円を切って「半円が2つ」に見える。
          下半分の弧でつないで一続きのパスにする。
       ③ 濃さは進む向きと直角のグラデーションで、芯が濃く両縁で消える。輪郭線は引かない。 */
  const BEAM_SOFT = 1.26;
  const BEAM_EDGE_SOFTNESS_DEFAULT = 2;
  const beamEdgeSoftnessOf = (light) => E.clamp(E.finite(light && light.beamEdgeSoftness, BEAM_EDGE_SOFTNESS_DEFAULT), 0, 10);
  /* 種類（スポット／ウォッシュ）を選んだ灯は、縁＝フィールド角・芯＝ビーム角で描く（2026-10-05 D1〜D4）。
     描く輪の広げ率（beamSpread）と芯の比（beamCore）を光に載せて drawBeam へ渡す。
     ★種類が未設定の旧データには載せない＝従来の BEAM_SOFT・従来の色止めのまま。本体の stage-light-render.js と同じ式。 */
  const renderLight = (fixture, light) => {
    if (!light || !E.opticalSoftnessOf) return light;
    const out = { ...light, beamEdgeSoftness: E.opticalSoftnessOf(fixture, light) };
    const profile = E.beamProfileOf ? E.beamProfileOf(fixture, light) : null;
    if (profile) { out.beamSpread = profile.spread; out.beamCore = profile.core; }
    return out;
  };
  /* つまみの範囲（種類ごと・今の値を含む）。engine が古い（関数が無い）ときは従来の 4〜70。 */
  const beamRangeFor = (f, ...values) => {
    let rg = E.beamRangeOf ? E.beamRangeOf(f) : { min: 4, max: 70, def: 16 };
    values.forEach((v) => { if (v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)) && E.beamRangeOf) { const r = E.beamRangeOf(f, v); rg = { ...rg, min: Math.min(rg.min, r.min), max: Math.max(rg.max, r.max) }; } });
    return rg;
  };
  const beamLimitText = (input, applied) => `入力${input}°／反映${applied}°（この灯体の上限）`;
  const spreadOfLight = (light) => {
    const v = Number(light && light.beamSpread);
    return Number.isFinite(v) && v >= 1 && v <= 2 ? v : BEAM_SOFT;
  };
  const beamEdgeProfile = (light) => {
    const soft = beamEdgeSoftnessOf(light), feather = 0.06 + soft * 0.035;
    return [[0, 0], [feather * 0.45, 0.3], [feather, 1], [1 - feather, 1], [1 - feather * 0.45, 0.3], [1, 0]];
  };
  /* 光だまりの形は、その面をどの向きから見るかで変わる。床の丸は真上から見たときだけ丸。
     squash = [横, 縦] の比。横に潰れている図では①②の描き方に切り替える。 */
  const SPOT_SQUASH = {
    plan: { floor: [1, 1], back: [1, 0.14], air: [1, 1] },
    front: { floor: [1, 0.16], back: [1, 1], air: [1, 1] },
    side: { floor: [1, 0.16], back: [0.14, 1], air: [1, 1] },
  };
  const squashFor = (view, surface) => (SPOT_SQUASH[view] || SPOT_SQUASH.plan)[surface] || [1, 1];
  /* ホリゾントライトの帯を描く。1つの点から広がる三角ではなく、壁の一部を横に長く染める形なので
     drawBeam とは別に持つ（2026-09-13 本人指摘「もとから一列のバー。壁全体を染める前提」）。
     世界座標のまま横に短冊(segment)へ割ってから図ごとの投影 P に通す——正面図のようにまっすぐな
     図も、3Dのように奥行きで歪む図も、短冊ごとに近い辺・遠い辺を取るので同じ形で塗れる
     （1本の勾配だけだと3D側で帯の左右が歪んだときに追従できない）。
     平面図のように高さが映らない図では、短冊の近い辺と遠い辺が同じ点に潰れる。
     そのときは面として塗らず、太い線として塗る（＝その一帯が光っていることだけを示す）。 */
  const CYC_WASH_SEGMENTS = 32;
  function cycWashQuads(f, l, P, dims) {
    const span = E.cycBarSpan(f, dims);
    const zFar = span.top ? Math.max(0, span.z0 - span.reach) : Math.min(dims.H, span.z0 + span.reach);
    const quads = [];
    for (let i = 0; i < CYC_WASH_SEGMENTS; i++) {
      const x0 = span.xL + ((span.xR - span.xL) * i) / CYC_WASH_SEGMENTS;
      const x1 = span.xL + ((span.xR - span.xL) * (i + 1)) / CYC_WASH_SEGMENTS;
      const nearL = P({ x: x0, y: span.y, z: span.z0 }), nearR = P({ x: x1, y: span.y, z: span.z0 });
      const farL = P({ x: x0, y: span.y, z: zFar }), farR = P({ x: x1, y: span.y, z: zFar });
      if (!nearL || !nearR || !farL || !farR) return null;
      quads.push({ nearL, nearR, farL, farR });
    }
    return quads;
  }
  const cycQuadFlat = (q) => Math.abs(q.nearL.Y - q.farL.Y) < 2 && Math.abs(q.nearR.Y - q.farR.Y) < 2 && Math.abs(q.nearL.X - q.farL.X) < 2 && Math.abs(q.nearR.X - q.farR.X) < 2;
  function drawCycWash(ctx, quads, color, a, gradient) {
    if (!quads || !quads.length) return;
    const at = (t) => gradient ? lerpColor(gradient.from, gradient.to, t) : color;
    ctx.save(); ctx.globalCompositeOperation = "screen";
    quads.forEach((q, i) => {
      const t0 = i / quads.length, t1 = (i + 1) / quads.length, tm = (t0 + t1) / 2;
      if (cycQuadFlat(q)) {
        // 高さが映らない図（真上から）。「この一帯が光っている」ことだけ太い線で示す
        const g = ctx.createLinearGradient(q.nearL.X, q.nearL.Y, q.nearR.X, q.nearR.Y);
        g.addColorStop(0, hexA(at(t0), 0.5 * a)); g.addColorStop(1, hexA(at(t1), 0.5 * a));
        ctx.strokeStyle = g; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(q.nearL.X, q.nearL.Y); ctx.lineTo(q.nearR.X, q.nearR.Y); ctx.stroke();
        return;
      }
      const segmentColor = at(tm);
      const g = ctx.createLinearGradient(q.nearL.X, q.nearL.Y, q.farL.X, q.farL.Y);
      g.addColorStop(0, hexA(segmentColor, 0.55 * a));
      g.addColorStop(0.55, hexA(segmentColor, 0.22 * a));
      g.addColorStop(1, hexA(segmentColor, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(q.nearL.X, q.nearL.Y); ctx.lineTo(q.nearR.X, q.nearR.Y); ctx.lineTo(q.farR.X, q.farR.Y); ctx.lineTo(q.farL.X, q.farL.Y); ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }
  /* ホリゾントライトの帯は「奥の壁に塗ってある色」なので、演者やセットより先に描く。
     ほかの光（空中を通ってくるビーム）と同じ順に描くと、壁の色が演者の手前に出てしまう
     （2026-09-13 本人指摘「演者の前に光が来る」）。図ごとの描画の頭で呼ぶ。 */
  function drawCycWashes(ctx, P, dims, sink) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.pools.cyc", {canvas:ctx.canvas?.id});
    try {
    if (state.mode !== "move" || !showOn("beam")) return;
    state.rig.fixtures.forEach((f) => {
      if (f.mount.type !== "cyc") return;
      const l = lightOf(f.id); if (!visibleLight(f, l)) return;
      const lv = litFactorOf(f, l);
      const a = legacyVisualAlpha(E.clamp(E.finite(lv, 1), 0, 1));
      const quads = cycWashQuads(f, l, P, dims);
      if (!quads) return;
      const receivers=state.rig.simpleLighting?.version===2 ? piecesOf().filter(pc=>pc.kind==='curtain'&&pc.curtainKind==='cyc'&&(pc.open||0)<100) : [];
      if(receivers.length){
        // The backdrop itself is the receiver. Do not paint a second wash on the wall behind it.
        for(const pc of receivers)for(const part of curtainPanelsWorld(pc,dims)){
          const receiverP=point=>P({...point,y:part.leftY+(part.rightY-part.leftY)*(point.x-part.leftX)/(part.rightX-part.leftX||1)});
          const received=cycWashQuads(f,l,receiverP,dims);
          if(sink && received){const cycClip=[[part.leftX,part.leftY,part.lift],[part.rightX,part.rightY,part.lift],[part.rightX,part.rightY,part.lift+part.h],[part.leftX,part.leftY,part.lift+part.h]].map(([x,y,z])=>P({x,y,z}));sink.push({cycQuads:received,cycClip,lv});}
        }
      }else{
        drawCycWash(ctx, quads, l.color, a, cycGradientOf(l));
        if (sink) sink.push({ cycQuads: quads, lv });
      }
    });
    } finally { frameCost?.end(frameCostToken); }
  }
  // 作業灯を消すの穴も同じ短冊で開ける。見た目の帯とまったく同じ形にそろえるため（2026-09-13）
  function punchCycHole(mctx, quads, lv) {
    if (!quads) return;
    quads.forEach((q) => {
      if (cycQuadFlat(q)) {
        mctx.strokeStyle = `rgba(255,255,255,${0.85 * lv})`; mctx.lineWidth = 10;
        mctx.beginPath(); mctx.moveTo(q.nearL.X, q.nearL.Y); mctx.lineTo(q.nearR.X, q.nearR.Y); mctx.stroke();
        return;
      }
      mctx.beginPath();
      mctx.moveTo(q.nearL.X, q.nearL.Y); mctx.lineTo(q.nearR.X, q.nearR.Y); mctx.lineTo(q.farR.X, q.farR.Y); mctx.lineTo(q.farL.X, q.farL.Y); mctx.closePath();
      const g = mctx.createLinearGradient(q.nearL.X, q.nearL.Y, q.farL.X, q.farL.Y);
      g.addColorStop(0, `rgba(255,255,255,${lv})`); g.addColorStop(0.7, `rgba(255,255,255,${0.85 * lv})`); g.addColorStop(1, "rgba(255,255,255,0)");
      mctx.fillStyle = g; mctx.fill();
    });
  }
  /* 面に当たった光だまりを、画面上の楕円として求める。
     世界座標の楕円（rig-engine の spotEllipse）の中心と2本の半径ベクトルを投影するだけ——
     図ごとの見え方（真上・正面・側面・3D）は投影のほうが持っているので、ここでは分けない。
     面を真横から見ている図では2本が一直線に潰れる。そのときは今までの squash の描き方に戻す。 */
  function poolEllipse(world, deg, surf, proj, spread = BEAM_SOFT) {
    if (!proj || !surf) return null;
    const el = E.spotEllipse(world.S, world.T, deg, surf);
    if (!el) return null;
    const add = (p, v) => ({ x: p.x + v.x, y: p.y + v.y, z: p.z + v.z });
    const c = proj(el.c), pa = proj(add(el.c, el.ea)), pb = proj(add(el.c, el.eb));
    if (!c || !pa || !pb) return null;
    const ax = (pa.X - c.X) * spread, ay = (pa.Y - c.Y) * spread;
    const bx = (pb.X - c.X) * spread, by = (pb.Y - c.Y) * spread;
    if (!Number.isFinite(ax + ay + bx + by)) return null;
    if (Math.abs(ax * by - ay * bx) < 4) return null;   // 潰れている＝その図では線にしか見えない
    return { cx: c.X, cy: c.Y, ax, ay, bx, by, ea: el.ea, eb: el.eb, fall: E.spotFalloff(world.S, el, surf, 8) };
  }
  const BEAM_LANDING_FADE_START = 0.72;
  const beamBlendCanvas = document.createElement("canvas");
  /* 床の光は光だまりが受け持つ。空中の三角だけを別キャンバスへ描いて、
     左右の着地点へ向かう最後の区間を透明にする（床や人物を消さない）。 */
  function beamBlendSheet(ctx, from, corners) {
    const xs = [from.X, corners.p.X, corners.m.X], ys = [from.Y, corners.p.Y, corners.m.Y];
    if (!xs.every(Number.isFinite) || !ys.every(Number.isFinite)) return null;
    const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2;
    const w = Math.ceil(Math.max(...xs)) + 2 - x0, h = Math.ceil(Math.max(...ys)) + 2 - y0;
    if (!(w > 1 && h > 1)) return null;
    const matrix = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
    const sx = matrix ? Math.max(0.5, Math.hypot(matrix.a, matrix.b)) : 1;
    const sy = matrix ? Math.max(0.5, Math.hypot(matrix.c, matrix.d)) : 1;
    const shrink = Math.min(1, 1024 / Math.max(w * sx, h * sy));
    const pw = Math.max(1, Math.ceil(w * sx * shrink)), ph = Math.max(1, Math.ceil(h * sy * shrink));
    if (beamBlendCanvas.width !== pw || beamBlendCanvas.height !== ph) {
      beamBlendCanvas.width = pw; beamBlendCanvas.height = ph;
    }
    const target = beamBlendCanvas.getContext("2d");
    if (!target) return null;
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.globalCompositeOperation = "source-over";
    target.clearRect(0, 0, pw, ph);
    target.setTransform(pw / w, 0, 0, ph / h, -x0 * pw / w, -y0 * ph / h);
    return { target, x0, y0, w, h, pw, ph };
  }
  function paintBeamLandingFade(target, from, corners, alpha, composite) {
    const sideX = (corners.p.X - corners.m.X) / 2, sideY = (corners.p.Y - corners.m.Y) / 2;
    const axisX = (corners.p.X + corners.m.X) / 2 - from.X;
    const axisY = (corners.p.Y + corners.m.Y) / 2 - from.Y;
    if (Math.abs(sideX * axisY - sideY * axisX) < 1e-6) return false;
    target.save();
    target.globalCompositeOperation = composite;
    target.transform(sideX, sideY, axisX, axisY, from.X, from.Y);
    const gradient = target.createLinearGradient(0, 0, 0, 1);
    gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
    gradient.addColorStop(BEAM_LANDING_FADE_START, `rgba(255,255,255,${alpha})`);
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    target.fillStyle = gradient;
    target.beginPath();
    target.moveTo(0, 0); target.lineTo(1, 1); target.lineTo(-1, 1);
    target.closePath(); target.fill();
    target.restore();
    return true;
  }
  function drawBeam(ctx, from, to, world, color, deg, dim, pxPerM, squash, asLine, noPool, lv, gobo, surf, proj, frame, onlyPool = false) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.light", {canvas:ctx.canvas?.id});
    let paintToken;
    try {
    const rM = E.spotRadiusM(world.S, world.T, deg), rPx = Math.max(rM * pxPerM, 3);
    const K = spreadOfLight(gobo);                 // 描く輪の広げ率（旧データは BEAM_SOFT）
    const ell = noPool ? null : poolEllipse(world, deg, surf, proj, K);
    const [sx, sy] = squash || [1, 1];
    const halfW = Math.max(rPx * sx * K, 3);
    const ry = Math.max(rPx * sy * K, 1.5);
    const lying = sy < sx * 0.6;                 // その図で面を真横から見ている＝床に寝ている
    /* 着地の断面を「単位円をここへ写す行列」として、楕円が出せた図・出せない図の両方で
       同じ形（cx,cy,ax,ay,bx,by）にそろえる。楕円が出せない図の行列は translate+scale(1,ry/halfW) と
       同じ効果になるよう組んである（下のPoolの描画と同じ式）。
       ＊これは「作業灯を消す」の穴を、実際に見えている光と同じ輪郭にするための値
       （2026-09-13 本人指摘「点光源と面光源が両方見える」＝穴の形が光の形と違っていた）。 */
    const pool = ell
      ? { cx: ell.cx, cy: ell.cy, ax: ell.ax, ay: ell.ay, bx: ell.bx, by: ell.by }
      : { cx: to.X, cy: to.Y, ax: halfW, ay: 0, bx: 0, by: ry };
    /* 帯の三角の先端（狙い点）は pool の中心とは限らない——斜めに当たるほど pool の中心は
       遠い側へずれる（spotEllipse の性質）。三角の断面は狙い点で、pool（着地の丸み）は
       そこから離れた位置に別で乗る。暗幕の穴をそろえるにはこの両方が要る。 */
    const ret = () => ({ r: rPx, toX: pool.cx, toY: pool.cy, landX: to.X, landY: to.Y, halfW, ry, lying, asLine, noPool, pool, corners, cuts, onlyPool, silhouette: Boolean(silhouette) });
    /* 濃さ＝図の視点による見分けやすさ×その灯の強さ。選択状態はここへ入れず、
       灯ごとの数値0〜100%を state.levelCurve で曲げたものだけで決める。 */
    const a = visualAlpha((dim ? 0.32 : 1) * E.clamp(E.finite(lv, 1), 0, 1));
    const bx = to.X - from.X, by = to.Y - from.Y, blen = Math.hypot(bx, by) || 1;
    const nx = (-by / blen) * halfW, ny = (bx / blen) * halfW;
    /* バーンドア／カッター（2026-09-14 本人要望）。「切る線」を2つの形へ写す:
       ①着地の光だまり: 楕円の座標系（単位円）での半平面（E.doorCutInEllipse）→ 一時キャンバスで destination-out。
         楕円が出せない図（潰れている・面が無い）は画面での向きで代用する。
       ②光の帯（三角）: 帯の両端の角を、その向きの切る線がどれだけ効くか（画面での余弦）のぶん内へ寄せる。
         帯の濃淡（縁の柔らかさ・ゴボの筋）は切る前の幅のまま置き、形だけ切る——筋の位置が光だまりとずれないように。
       単位円の1は光の輪×広げ率 K（旧データは BEAM_SOFT）なので、距離と柔らかさは K で割って合わせる。 */
    const cuts = [], T = world.T;
    let cutP = 0, cutM = 0;
    /* 帯の裾の向き。潰れた図（lying）では裾は水平（to.X±halfW, to.Y）で、半楕円もそこから始まる——
       帯に垂直な (nx,ny) を裾にすると半楕円と角が離れて余分な線が出る（Codex レビュー 2026-09-14 で発見・修正）。 */
    const bnx = lying ? halfW : nx, bny = lying ? 0 : ny;
    const corners = { p: { X: to.X + bnx, Y: to.Y + bny }, m: { X: to.X - bnx, Y: to.Y - bny } };
    if (frame && T) {
      const vert = surf === "back" ? "z" : surf === "floor" ? "y" : frame.axis;
      const doors = E.frameDoors(frame.f, frame.l, vert);
      const screenDir = (n) => {
        if (!proj) return null;
        const a = proj(T), b = proj({ x: T.x + n.x * 0.5, y: T.y + n.y * 0.5, z: T.z + n.z * 0.5 });
        if (!a || !b) return null;
        const dx = b.X - a.X, dy = b.Y - a.Y, L = Math.hypot(dx, dy);
        return L > 1e-6 ? { x: dx / L, y: dy / L } : null;
      };
      doors.forEach((dr) => {
        let c = ell ? E.doorCutInEllipse(dr, ell.ea, ell.eb) : null;
        if (!c && !ell) { const sd = screenDir(dr.n); if (sd) c = { mx: sd.x, my: sd.y, d: 1 - dr.f, soft: dr.soft }; }
        if (c) cuts.push({ mx: c.mx, my: c.my, d: c.d / K, soft: c.soft / K, f: dr.f });
      });
      /* 帯の角をどちら側へ寄せるかは、光だまりの切る線を<b>画面に写した法線</b>で決める。
         単位円→画面の行列 M（pool の ax,ay / bx,by）に対し、線の法線は M⁻ᵀ·m。
         世界座標の向きをそのまま投影すると、遠近の強い正面図3Dで符号が逆になる場合があった（Codex レビュー 2026-09-14）。 */
      if (!asLine) {
        const det = pool.ax * pool.by - pool.bx * pool.ay, bl = Math.hypot(bnx, bny);
        if (Math.abs(det) > 1e-9 && bl > 1e-9) cuts.forEach((c) => {
          const sx = (pool.by * c.mx - pool.ay * c.my) / det, sy = (-pool.bx * c.mx + pool.ax * c.my) / det;
          const L = Math.hypot(sx, sy); if (!(L > 1e-9)) return;
          const cosv = (sx * bnx + sy * bny) / (L * bl);
          if (cosv > 0.05) cutP = Math.max(cutP, c.f * cosv); else if (cosv < -0.05) cutM = Math.max(cutM, c.f * -cosv);
        });
      }
      corners.p = { X: to.X + bnx * (1 - cutP), Y: to.Y + bny * (1 - cutP) };
      corners.m = { X: to.X - bnx * (1 - cutM), Y: to.Y - bny * (1 - cutM) };
    }
    // 光の帯の裾も、カッター適用後の光だまりの輪郭から決める。
    const silhouette = !noPool && !asLine && E.beamLandingSilhouette(from, pool, cuts);
    if (silhouette) { corners.p = silhouette.cornerP; corners.m = silhouette.cornerM; }
    paintToken = frameCost?.begin("lighting.layer.beams", {canvas:ctx.canvas?.id});
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    if (onlyPool) { /* 空気と面は別レイヤー */ } else if (asLine) {
      /* 真上から見る図では光の帯を三角に開かない（2026-09-11 本人指定）。
         真上から見ているぶん、開き具合は床の光だまりの大きさとして既に出ている。
         出どころが狙い先の真上にあるときは線が点になるので引かない（本体と同じ）。 */
      if (blen > 6) { ctx.strokeStyle = hexA(color, (dim ? 0.22 : 0.55) * visualAlpha(E.clamp(E.finite(lv, 1), 0, 1))); ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(from.X, from.Y); ctx.lineTo(to.X, to.Y); ctx.stroke(); ctx.setLineDash([]); }
    } else {
      const blend = !noPool && (surf === "floor" || surf === "back") ? beamBlendSheet(ctx, from, corners) : null;
      const bandCtx = blend ? blend.target : ctx;
      const prof = gobo ? goboProfile(gobo) : null;
      /* 縁の柔らかさ（BEAM_EDGE）を t=0〜1 で引けるようにしたもの。 */
      const beamEdge = beamEdgeProfile(gobo);
      const edge = (t) => { for (let i = 1; i < beamEdge.length; i++) { const [e0, w0] = beamEdge[i - 1], [e1, w1] = beamEdge[i];
        if (t <= e1) return w0 + ((t - e0) / (e1 - e0)) * (w1 - w0); } return 0; };
      /* 帯を横切る濃淡の並び。t は帯の左端0〜右端1。
         模様あり: 縁の柔らかさ×断面の明るさ。塞がっている所も
         もやの分だけ薄く残す（0.12）。完全に消すと筋が宙に浮いて見える。 */
      const band = [];
      if (!prof) beamEdge.forEach(([at, w]) => band.push([at, hexA(color, 0.24 * w * a)]));
      else for (let i = 0; i < prof.length; i++) { const t = (i + 0.5) / prof.length;
        band.push([t, hexA(color, 0.24 * edge(t) * a * (0.12 + 0.88 * prof[i]))]); }
      /* 帯の中の筋は、灯体（点）から放射状に伸びなければならない。
         createLinearGradient は等値線が平行なので、筋が先端へ収束せず
         幅がどこでも同じになる（2026-09-13 本人指摘「点からの放射状でなく完全な平行」）。
         灯体の位置に置いた扇形グラデーション（conic）なら、等値線が
         灯体から出る半直線そのものになる。塗りは三角1枚のままなので重くならない。
         各段の角度は帯の端の実座標から出すので、着地側での筋の位置は今までと同じ。
         conic がない環境（古いSafari等）と、帯が線に潰れているときは今までの平行に戻す。 */
      let g = null;
      if (bandCtx.createConicGradient && blen > 8) {
        const TAU = Math.PI * 2, wrapA = (v) => ((v % TAU) + TAU) % TAU;
        const angAt = (t) => Math.atan2(corners.m.Y + (corners.p.Y - corners.m.Y) * t - from.Y,
          corners.m.X + (corners.p.X - corners.m.X) * t - from.X);
        const angL = angAt(0), angR = angAt(1);
        const cw = wrapA(angR - angL) <= Math.PI;          // 帯の左端から右端へ回る向き
        const start = cw ? angL : angR, sweep = cw ? wrapA(angR - angL) : wrapA(angL - angR);
        if (sweep > 1e-4) {
          g = bandCtx.createConicGradient(start, from.X, from.Y);
          band.map(([t, col]) => [E.clamp(wrapA(angAt(t) - start) / TAU, 0, 1), col])
              .sort((p, q) => p[0] - q[0])
              .forEach(([pos, col]) => g.addColorStop(pos, col));
        }
      }
      if (!g) {
        g = bandCtx.createLinearGradient(corners.m.X, corners.m.Y, corners.p.X, corners.p.Y);
        band.forEach(([t, col]) => g.addColorStop(t, col));
      }
      bandCtx.fillStyle = g;
      bandCtx.beginPath();
      bandCtx.moveTo(from.X, from.Y);                // 灯体は点。点から広がる三角なら捻れない
      if (lying && !silhouette) {
        /* 円の下半分をなぞって左端へ回り込む。角は切る線で内へ寄っていることがある（corners）ので、
           右の角から始めて、両角の中点を中心にした半円で左の角へ戻る。 */
        const L = corners.p.X < corners.m.X ? corners.p : corners.m, Rr = L === corners.p ? corners.m : corners.p;
        bandCtx.lineTo(Rr.X, Rr.Y);
        bandCtx.ellipse((L.X + Rr.X) / 2, to.Y, Math.max(1, (Rr.X - L.X) / 2), ry, 0, 0, Math.PI);
      } else {
        bandCtx.lineTo(corners.p.X, corners.p.Y);
        bandCtx.lineTo(corners.m.X, corners.m.Y);
      }
      bandCtx.closePath(); bandCtx.fill();
      if (blend) {
        paintBeamLandingFade(bandCtx, from, corners, 1, "destination-in");
        ctx.drawImage(beamBlendCanvas, 0, 0, blend.pw, blend.ph, blend.x0, blend.y0, blend.w, blend.h);
      }
    }
    frameCost?.end(paintToken); paintToken = null;
    // 当たったところ。帯の裾と同じ広さまで半影を伸ばす（境目が線で出ないように）
    // 何にも当たらず図の外へ抜ける光は、丸を描かない（丸い当たりを描くと光る玉に見える）
    if (noPool) { ctx.restore(); return ret(); }
    /* 単位円を pool（着地の断面）へ写す行列を掛けてから半径1で描く。
       楕円が出せた図・出せない図のどちらも pool の形で表してあるので、ここは1本の式で足りる。
       そうすると光だまり・グラデーション・模様がまとめて同じ歪み方をする。 */
    paintToken = frameCost?.begin("lighting.layer.pools", {canvas:ctx.canvas?.id});
    ctx.transform(pool.ax, pool.ay, pool.bx, pool.by, pool.cx, pool.cy);
    const R = 1, maskR = Math.max(Math.hypot(pool.ax, pool.ay), Math.hypot(pool.bx, pool.by), 3);
    const stops = (g, rad) => {
      const soft = beamEdgeSoftnessOf(gobo);
      const coreRatio = Number(gobo && gobo.beamCore);
      /* 種類を選んだ灯: 芯（0.27＝中心の約半分）をビーム角、縁（0.075）をフィールド角へ置く。旧データは従来の式。 */
      const typed = Number.isFinite(coreRatio) && coreRatio > 0 && coreRatio < 1 && gobo.beamSpread != null;
      const core = typed ? E.clamp(coreRatio / K, 0.05, 0.95) : 0.55 - soft * 0.018;
      const edge = typed ? E.clamp(1 / K, 0.06, 0.99) : 0.94 - soft * 0.035;
      g.addColorStop(0, hexA(color, 0.50 * a));
      g.addColorStop(core, hexA(color, 0.27 * a));
      g.addColorStop(edge, hexA(color, 0.075 * a));
      g.addColorStop(1, hexA(color, 0));
      return g;
    };
    const mask = gobo ? goboMask(gobo, maskR) : null;
    const fall = ell && ell.fall && ell.fall.length > 2 ? ell.fall : null;
    if (!mask && !fall && !cuts.length) {
      ctx.fillStyle = stops(ctx.createRadialGradient(0, 0, 0, 0, 0, R));
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    } else {
      /* 模様や濃淡は別キャンバスで「光だまり×模様×減衰」を作ってから1枚で載せる。
         どれも α の掛け算なので順番は問わないし、下に描いてあるものは何も消えない。
         一時キャンバスはpxのままなので、最後に R/maskR を掛けていまの空間へ合わせる。 */
      const s2 = mask ? mask.size : Math.ceil(maskR * 2) + 4;
      const tmp = goboTmp(s2), tc = tmp.getContext("2d");
      tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, s2, s2);
      tc.save(); tc.translate(s2 / 2, s2 / 2);
      tc.fillStyle = stops(tc.createRadialGradient(0, 0, 0, 0, 0, maskR));
      tc.beginPath(); tc.arc(0, 0, maskR, 0, Math.PI * 2); tc.fill();
      if (fall) {
        /* 長軸に沿った濃淡。一時キャンバスの横向き＝楕円の長軸なので、そのまま左右に引ける。
           左が灯体に近い側（明るい）、右が遠い側（暗い）。 */
        const lg = tc.createLinearGradient(-maskR, 0, maskR, 0);
        fall.forEach((q) => lg.addColorStop(E.clamp((q.t + 1) / 2, 0, 1), `rgba(255,255,255,${q.v.toFixed(4)})`));
        tc.globalCompositeOperation = "destination-in";
        tc.fillStyle = lg; tc.fillRect(-s2 / 2, -s2 / 2, s2, s2);
        tc.globalCompositeOperation = "source-over";
      }
      tc.restore();
      if (mask) {
        tc.globalCompositeOperation = "destination-in";    // 模様の形で光を切り抜く（tmpの中だけの話）
        tc.drawImage(mask.canvas, 0, 0);
        tc.globalCompositeOperation = "source-over";
      }
      if (cuts.length) {
        /* バーンドア／カッターの切る線。単位円の座標 p で mx·p.x+my·p.y > d の側を消す。
           一時キャンバスは中心が (s2/2, s2/2)・半径 maskR＝単位1 なので、線の向きへ回してから
           x = d·maskR より外を消す。縁は soft·maskR の幅で線形に消す（バーンドアは柔らかく、カッターは硬い）。 */
        tc.globalCompositeOperation = "destination-out";
        cuts.forEach((c) => {
          tc.save(); tc.translate(s2 / 2, s2 / 2); tc.rotate(Math.atan2(c.my, c.mx));
          const x0 = c.d * maskR, sw = Math.max(0.5, c.soft * maskR);
          const g2 = tc.createLinearGradient(x0 - sw, 0, x0 + sw, 0);
          g2.addColorStop(0, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(0,0,0,1)");
          tc.fillStyle = g2; tc.fillRect(x0 - sw, -s2, s2 * 2 + sw, s2 * 2);
          tc.restore();
        });
        tc.globalCompositeOperation = "source-over";
      }
      const k = R / maskR;
      ctx.scale(k, k); ctx.drawImage(tmp, -s2 / 2, -s2 / 2);
    }
    ctx.restore();
    return ret();
    } finally { frameCost?.end(paintToken); frameCost?.end(frameCostToken); }
  }

  /* 作業灯を消す（ブラックアウト。2026-09-13 本人要望「光のあたってないところは真っ暗で見えない」）。
     やり方: オフスクリーンに黒を敷き、destination-out で「光が当たっている場所」だけ穴を開け、
     それを図の上に重ねる。穴は実際のビームの見た目（drawBeamの三角＋光だまり）とは別に、
     着地の光だまり＋出どころから着地までの光の柱をやや広め・柔らかめに取るだけで十分
     （マスクなので厳密に一致していなくてよい）。図ごとにオフスクリーンを1枚持って使い回す。 */
  const blackoutCanvases = new WeakMap();
  function paintBlackout(ctx, canvas, spots, clipLight) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.blackout", {canvas:ctx.canvas?.id});
    try {
    let mc = blackoutCanvases.get(canvas);
    if (!mc || mc.width !== canvas.width || mc.height !== canvas.height) {
      mc = document.createElement("canvas"); mc.width = canvas.width; mc.height = canvas.height;
      blackoutCanvases.set(canvas, mc);
    }
    const mctx = mc.getContext("2d");
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, mc.width, mc.height);
    mctx.globalCompositeOperation = "source-over";
    /* 暗幕の濃さ＝どれだけ消すか。100%で真っ暗、50%なら半分だけ沈む。
       穴（光の当たっているところ）の開け方は変えないので、光と地の差はそのまま保たれる。 */
    const dim = E.clamp(E.finite(state.dim, 100), 0, 100) / 100;
    mctx.fillStyle = `rgba(13,14,16,${dim})`; mctx.fillRect(0, 0, mc.width, mc.height);
    mctx.setTransform(ctx.getTransform());
    mctx.globalCompositeOperation = "destination-out";
    /* 穴の形は、実際に見えている光の輪郭と同じにする。
       前は「だいたい光だまりに合わせた台形」を別に作っていたため、光の帯（芯が濃く縁が薄い
       三角）より台形のほうが広く、穴の縁が地のまま明るく残って「細い光の三角」の外側に
       もう1枚「薄く広い三角（面光源のように見えるもの）」が重なって見えていた
       （2026-09-13 本人指摘。screenshot: 灯体の根元から幅を持って始まる灰色の帯）。
       直し方は「別に作らない」——drawBeam が実際に塗る三角＋着地の丸みと、同じ式・同じ値
       （halfW・ry・lying・pool。ret() で公開）で穴を組む。三角の先端は必ず点になる。 */
    if (clipLight) mctx.save();
    try {
    if (clipLight) clipLight(mctx);
    spots.forEach((sp) => {
      // 灯の強さぶんだけ暗幕を剥がす。20%の灯なら20%ぶんしか明るくならない（2026-09-13）
      const lv = E.clamp(E.finite(sp.lv, 1), 0, 1); if (lv <= 0) return;
      if (sp.coneHull) {
        mctx.beginPath(); sp.coneHull.forEach((p,i)=>i?mctx.lineTo(p.X,p.Y):mctx.moveTo(p.X,p.Y));mctx.closePath();
        mctx.fillStyle=`rgba(0,0,0,${.65*lv})`;mctx.fill();return;
      }
      if (sp.cycQuads) { mctx.save();if(sp.cycClip){mctx.beginPath();sp.cycClip.forEach((p,i)=>i?mctx.lineTo(p.X,p.Y):mctx.moveTo(p.X,p.Y));mctx.closePath();mctx.clip();}punchCycHole(mctx, sp.cycQuads, lv);mctx.restore();return; }   // ホリゾントライトの帯
      const fadedHole = sp.silhouette && !sp.onlyPool && !sp.asLine && sp.corners &&
        paintBeamLandingFade(mctx, { X: sp.fromX, Y: sp.fromY }, sp.corners, 0.85 * lv, "destination-out");
      if (!fadedHole) {
        mctx.beginPath();
        if (sp.onlyPool) { /* 光条の穴は開けない */ } else if (sp.asLine) {
          /* 真上から見る図では光を三角に開かない（drawBeamと同じ理由）。実際に見えるのは
             細い破線だけなので、穴もその太さに合わせた細い帯にする。太い三角を穴にすると
             そこだけ地が明るく見えてしまう。 */
          const dx = sp.landX - sp.fromX, dy = sp.landY - sp.fromY, len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * 5, ny = (dx / len) * 5;
          mctx.moveTo(sp.fromX + nx, sp.fromY + ny); mctx.lineTo(sp.landX + nx, sp.landY + ny);
          mctx.lineTo(sp.landX - nx, sp.landY - ny); mctx.lineTo(sp.fromX - nx, sp.fromY - ny);
        } else if (sp.lying && !sp.silhouette) {
          mctx.moveTo(sp.fromX, sp.fromY);
          if (sp.corners) {
            // バーンドア／カッターで角が内へ寄っているときは drawBeam と同じ角・同じ半円で抜く
            const cp = sp.corners, L = cp.p.X < cp.m.X ? cp.p : cp.m, Rr = L === cp.p ? cp.m : cp.p;
            mctx.lineTo(Rr.X, Rr.Y);
            mctx.ellipse((L.X + Rr.X) / 2, sp.landY, Math.max(1, (Rr.X - L.X) / 2), sp.ry, 0, 0, Math.PI);
          } else {
            mctx.lineTo(sp.landX + sp.halfW, sp.landY);
            mctx.ellipse(sp.landX, sp.landY, sp.halfW, sp.ry, 0, 0, Math.PI);
          }
        } else if (sp.corners) {
          mctx.moveTo(sp.fromX, sp.fromY);
          mctx.lineTo(sp.corners.p.X, sp.corners.p.Y);
          mctx.lineTo(sp.corners.m.X, sp.corners.m.Y);
        } else {
          const dx = sp.landX - sp.fromX, dy = sp.landY - sp.fromY, len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * sp.halfW, ny = (dx / len) * sp.halfW;
          mctx.moveTo(sp.fromX, sp.fromY);
          mctx.lineTo(sp.landX + nx, sp.landY + ny);
          mctx.lineTo(sp.landX - nx, sp.landY - ny);
        }
        mctx.closePath(); mctx.fillStyle = `rgba(255,255,255,${0.85 * lv})`; mctx.fill();
      }
      // 何にも当たらず抜けていく光は着地の丸みを描かない（光自体にも無い）ので、穴にも足さない
      if (sp.noPool) return;
      // 着地の丸み（pool）も、光と同じ「単位円をここへ写す行列」で抜く
      mctx.save();
      mctx.transform(sp.pool.ax, sp.pool.ay, sp.pool.bx, sp.pool.by, sp.pool.cx, sp.pool.cy);
      /* バーンドア／カッターの切る線は、光と同じ単位円の座標で clip する（線ごとに半平面を重ねる＝交わり）。
         柔らかい縁までは真似ない（穴なので硬くてよい）。 */
      (sp.cuts || []).forEach((c) => {
        mctx.save(); mctx.rotate(Math.atan2(c.my, c.mx));
        mctx.beginPath(); mctx.rect(-4, -4, 4 + c.d, 8);
        mctx.restore(); mctx.clip();
      });
      const grad = mctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0, `rgba(255,255,255,${lv})`); grad.addColorStop(0.75, `rgba(255,255,255,${0.9 * lv})`); grad.addColorStop(1, "rgba(255,255,255,0)");
      mctx.fillStyle = grad; mctx.beginPath(); mctx.arc(0, 0, 1, 0, Math.PI * 2); mctx.fill();
      mctx.restore();
    });
    } finally { if (clipLight) mctx.restore(); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.drawImage(mc, 0, 0); ctx.restore();
    } finally { frameCost?.end(frameCostToken); }
  }

  /* 選ぶボタンに出す小さな見本。描画に使うのと同じ形（GOBOS の shapes）から作るので、
     一覧の見た目と実際に出る模様が必ず一致する。 */
  const goboThumbCache = new Map();
  function goboThumb(g) {
    const hit = goboThumbCache.get(g.id); if (hit) return hit;
    const parts = g.shapes.map((sp) => {
      const k = sp[0], P = (v) => (v * 100).toFixed(1);
      if (k === "poly") return `<polygon points="${sp[1].map(([u, v]) => `${P(u)},${P(v)}`).join(" ")}"/>`;
      if (k === "circle") return `<circle cx="${P(sp[1])}" cy="${P(sp[2])}" r="${P(sp[3])}"/>`;
      if (k === "rect") return `<rect x="${P(sp[1])}" y="${P(sp[2])}" width="${P(sp[3])}" height="${P(sp[4])}"/>`;
      if (k === "ellipse") return `<ellipse cx="${P(sp[1])}" cy="${P(sp[2])}" rx="${P(sp[3])}" ry="${P(sp[4])}" transform="rotate(${E.finite(sp[5], 0)} ${P(sp[1])} ${P(sp[2])})"/>`;
      if (k === "ring") { const r = sp[1] * 100, w = sp[2] * 100;
        return `<circle cx="50" cy="50" r="${(r + w / 2).toFixed(1)}" fill="none" stroke="currentColor" stroke-width="${w.toFixed(1)}"/>`; }
      if (k === "spoke") { const c = sp[1], hw = sp[2] * 100, len = sp[3] * 100;
        return Array.from({ length: c }, (_, i) => { const a = (i / c) * 360;
          return `<rect x="50" y="${(50 - hw).toFixed(1)}" width="${len.toFixed(1)}" height="${(hw * 2).toFixed(1)}" transform="rotate(${a} 50 50)"/>`; }).join(""); }
      return "";
    }).join("");
    const svg = `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor">${parts}</g></svg>`;
    goboThumbCache.set(g.id, svg);
    return svg;
  }

  /* ゴボ（模様）の形を、いったん別のキャンバスへ描いて返す（白＝光が通るところ）。
     ぼけ具合は「影（shadowBlur）」でぼかす。0でくっきり、上げるほどとろける。

     なぜ ctx.filter を使わないか（2026-09-13 実機で判明）:
     canvas の filter は Safari では 18 以降かつ「Canvas Filters」設定を自分で入れたときしか効かない
     （mdn/browser-compat-data: safari は version_added "18" + preference flag）。
     しかも対応していない環境では代入しても例外にならず黙って無視されるので、
     Chrome では効くのに Safari では「つまみを動かしても何も起きない」という形で出る。
     shadowBlur はどの環境にもあるので、ぼかしはこちらで作る。 */
  /* 描く形は灯ごと・図ごと・毎コマ組み直すと重い（木漏れ日は多角形が数百）。
     単位の形空間（−0.5〜0.5）で1度だけ組んで使い回す。あとは拡大して塗るだけ。 */
  /* 形の正本は rig-engine.js の goboPath（2026-09-19 に移した）。舞台モードの共有部品と同じ形を使う。 */
  function goboPath(g) { return E.goboPath(g); }

  /* ゴボを入れた光の帯は、三角にべったり広がらない。模様の抜けごとに細い筋が出て、
     塞がっている所は暗い（2026-09-13 本人指摘）。
     正確には抜け1つ1つが細い円錐になって伸びるのだが、図は2Dなので
     「帯の横方向に沿った断面」＝マスクの中央帯を横に走査した明るさの並びで足りる。
     この並びをそのまま帯のグラデーションの段にする——塗りは今までどおり三角1枚なので重くならない。
     走査結果は（模様・向き・ぼけ）ごとに作り置き。回している間も5°刻みで使い回す。 */
  const goboProfileCache = new Map();
  const PROFILE_N = 48, PROFILE_R = 40;
  function goboProfile(light) {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.gobo.profile");
    try {
    if (!light || !light.gobo || light.gobo === "none") return null;
    const ang = Math.round(E.goboAngleAt(light, state.play.t) / 5) * 5;
    const soft = Math.round(E.clamp(E.finite(light.goboSoft, 6), 0, 100));
    const key = `${light.gobo}|${ang}|${soft}`;
    const hit = goboProfileCache.get(key); if (hit) return hit;
    const mask = goboMask({ ...light, goboAngle: ang, goboSpin: 0 }, PROFILE_R);
    if (!mask) return null;
    const sz = mask.size, ctx2 = mask.canvas.getContext("2d");
    const readbackToken = frameCost?.begin("lighting.gobo.readback");
    let data;
    try { data = ctx2.getImageData(0, 0, sz, sz).data; }
    finally { frameCost?.end(readbackToken); }
    const cx = sz / 2, cy = sz / 2, band = PROFILE_R * 0.35;   // 中央の帯だけ見る＝手前の筋がはっきり出る
    const prof = new Array(PROFILE_N).fill(0);
    let mx = 0;
    for (let i = 0; i < PROFILE_N; i++) {
      const x = Math.round(cx - PROFILE_R + ((i + 0.5) / PROFILE_N) * PROFILE_R * 2);
      let sum = 0, cnt = 0;
      for (let y = Math.round(cy - band); y <= Math.round(cy + band); y++) { sum += data[(y * sz + x) * 4 + 3]; cnt++; }
      prof[i] = cnt ? sum / cnt / 255 : 0; mx = Math.max(mx, prof[i]);
    }
    const out = mx > 0 ? prof.map((v) => v / mx) : null;
    if (goboProfileCache.size > 400) goboProfileCache.clear();   // 回し続けても膨らまないように
    goboProfileCache.set(key, out);
    return out;
    } finally { frameCost?.end(frameCostToken); }
  }

  const goboMaskCanvas = document.createElement("canvas");
  const goboBlurCanvas = document.createElement("canvas");
  const goboTmpCanvas = document.createElement("canvas");
  const goboTmp = (size) => { if (goboTmpCanvas.width !== size || goboTmpCanvas.height !== size) { goboTmpCanvas.width = size; goboTmpCanvas.height = size; } return goboTmpCanvas; };
  function goboMask(light, radius) {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.gobo.mask");
    try {
    const g = light && light.gobo && light.gobo !== "none" ? E.goboById(light.gobo) : null;
    if (!g || !g.shapes.length) return null;
    const soft = E.clamp(E.finite(light.goboSoft, 6), 0, 100);    // 既定はUIの SOFT_DEF と同じ（2/10）
    const blur = (soft / 100) * radius * 0.35;          // ぼけ幅は光だまりの大きさに比例させる
    /* 外周の余白。ぼかしたぶん形がはみ出すので、その幅だけ広く取る。
       大きさは必ず偶数にする——奇数だと中心が半画素ずれ、ぼけを1段変えただけで
       模様全体が1px横に飛ぶ（2026-09-13 実測でこの飛びを確認）。 */
    const pad = Math.ceil(blur * 2 + 2);
    const size = 2 * Math.ceil(radius + pad);
    if (size < 4 || size > 2200) return null;
    const mc = goboMaskCanvas; mc.width = size; mc.height = size;
    const m = mc.getContext("2d");
    m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, size, size);
    m.translate(size / 2, size / 2);
    m.rotate((E.goboAngleAt(light, state.play.t) * Math.PI) / 180);
    m.fillStyle = "#fff";
    /* 塗り分けは nonzero（既定）。evenodd だと重なった抜け同士が打ち消し合って穴になり、
       一覧の見本（SVGは既定が nonzero）と実際に出る模様が食い違う。
       同心リングは内側の弧を逆回りで引いてあるので、nonzero でも輪のまま抜ける。
       2026-09-13、木漏れ日の抜けを増やしたときにこの食い違いが出て判明。 */
    m.scale(radius * 2, radius * 2);
    m.fill(goboPath(g));
    /* 模様の外は光が来ない＝描かない。以前は destination-out で消していたが、
       それだと下に描いてある床・枡目・演者まで一緒に消えて、背景より暗い「黒い丸」が出ていた
       （2026-09-13 本人指摘）。光は足すものなので、形の中だけを塗る作りにした。 */
    /* しきい値を低くしてある。つまみは0〜30を10等分した細かい刻みなので、
       ここを高くすると小さい光だまりで1段目が「0と同じ」になってしまう（2026-09-13 実測）。 */
    if (blur <= 0.12) return { canvas: mc, size };
    /* ぼかす。くっきり描いた形を画面外へ押し出し、その「影」だけを残す——
       影の色を白にしてあるので、ぼけた白い形＝ぼけた模様がそのまま残る。
       shadowBlur は仕様上「ぼかし半径の2倍」なので、blur を2倍にして渡す。 */
    const bc = goboBlurCanvas;
    if (bc.width !== size || bc.height !== size) { bc.width = size; bc.height = size; }
    const b2 = bc.getContext("2d");
    b2.setTransform(1, 0, 0, 1, 0, 0); b2.clearRect(0, 0, size, size);
    b2.shadowColor = "#ffffff";
    b2.shadowBlur = blur * 2;
    b2.shadowOffsetX = size;
    const blurToken = frameCost?.begin("lighting.gobo.blur");
    try { b2.drawImage(mc, -size, 0); }
    finally { frameCost?.end(blurToken); }
    return { canvas: bc, size };
    } finally { frameCost?.end(frameCostToken); }
  }

  // 円・8の字の下書きは、エンジンが返す点の並びを線でつなぐだけ  // 円・8の字の下書きは、エンジンが返す点の並びを線でつなぐだけ（傾きも8の字もこれで描ける）
  function strokeLoop(ctx, P, g) { ctx.beginPath(); g.pts.forEach((w, i) => { const q = P(w); i ? ctx.lineTo(q.X, q.Y) : ctx.moveTo(q.X, q.Y); }); ctx.stroke(); }
  const beamOf = (f) => { const l = lightOf(f.id); return E.beamDegAt(f, l, phaseOf(f, l)); };
  /* バーンドア／カッター（2026-09-14）。drawBeam へ渡す「切る線」の元。
     barn は固定灯の仕込み（fixture.barn）、shutter はこのシーンの値（light.shutter）。
     axis は奥⇄手前の軸の既定: 床・空中は y、奥の壁・客席は z。drawBeam 側で実際の着地面が分かれば上書きする。 */
  const frameOf = (f, l) => (E.barnActive(f) || E.shutterActive(l)) ? { f, l, axis: (l && (l.surface === "back" || l.surface === "house")) ? "z" : "y" } : null;
  /* 光の終点。床・奥の壁を狙う光はその面で止まる。空中を狙う光はそこで止まらず、
     床か奥の壁まで進み、どちらにも当たらなければ図の外へ抜ける（2026-09-11 本人指摘）。 */
  /* 客席へ向けた光はどの面にも当たらない。狙い点で止めると図の途中で光が切れて見えるので
     （2026-09-13 本人指摘）、同じ向きへ伸ばして図の外へ抜けさせる。reach＝光源からの長さ(m)。 */
  const houseRay = (S, T, reach) => {
    const dx = T.x - S.x, dy = T.y - S.y, dz = T.z - S.z;
    const len = Math.hypot(dx, dy, dz) || 1, t = Math.max(1, reach) / len;
    return { x: S.x + dx * t, y: S.y + dy * t, z: S.z + dz * t };
  };
  const houseReach = () => Math.hypot(state.dims.W, state.dims.D, state.dims.H) * 1.6;
  /* 客席向きの光は、画面上で必ず「灯体→赤い狙い点」の直線を通り、そのまま枠外へ抜ける。
     固定帯表示は客席の奥行きを一定幅へ畳むため、世界座標を先に延長してから投影すると
     狙い点と延長先が同一直線にならない。先に画面上の軸を決め、その軸を枠外まで延長する。 */
  function beamPastTarget(S, T, from, target, cv) {
    const pad = 80, dx = target.X - from.X, dy = target.Y - from.Y;
    const hit = (v, dv, lo, hi) => {
      const out = [];
      if (dv > 1e-6) out.push((hi - v) / dv);
      if (dv < -1e-6) out.push((lo - v) / dv);
      return out;
    };
    const cands = [...hit(from.X, dx, -pad, logicalWidth(cv) + pad), ...hit(from.Y, dy, -pad, logicalHeight(cv) + pad)].filter((k) => k > 1.05);
    let k = cands.length ? Math.min(...cands) : 1.5;
    if (!Number.isFinite(k)) k = 1.5;
    k = E.clamp(k, 1.15, 80);
    return {
      screen: { X: from.X + dx * k, Y: from.Y + dy * k },
      world: { x: S.x + (T.x - S.x) * k, y: S.y + (T.y - S.y) * k, z: S.z + (T.z - S.z) * k },
    };
  }
  /* 3Dの正面図だけは、遠くまで伸ばすと遠近で画面いっぱいに膨らむので、
     客席側 y をこの辺りで打ち切る（それでも狙い点より先まで伸びる＝切れて見えない）。 */
  /* 客席内の狙い点は、正面図では奥行きだけ舞台前へ畳んで描く。
     左右と高さは実際の狙い点を保つので、平面図と正面図の赤い丸が同じ位置を示す。 */
  const houseAimOnFront = (w, D) => w && w.y > D + 1e-6 ? { ...w, y: D } : w;
  const houseHandleProj = (P, _S, D) => (w) => P(houseAimOnFront(w, D));
  const houseCapY = (S, W, yMax) => {
    const dy = W.y - S.y;
    if (!(dy > 0) || W.y <= yMax) return W;
    const t = (yMax - S.y) / dy;
    return { x: S.x + (W.x - S.x) * t, y: yMax, z: S.z + (W.z - S.z) * t };
  };
  function beamEnd(l, S, T) {
    if (l && l.surface === "house") return { world: houseRay(S, T, houseReach()), surface: null };   // 客席へ向けた光は面に当たらない＝光だまりを描かない
    if (!l || l.surface !== "air") return { world: T, surface: (l && l.surface) || "floor" };
    const land = E.beamLanding(S, T, state.dims);
    return { world: land, surface: land.on };      // null＝何にも当たらず抜ける
  }

  /* 図の上に置く文字。灯体の印と重なると読めなくなるので、暗い板を敷いてから書く
     （2026-09-13 本人指摘「文字が照明の丸や四角に重なって読めない」）。
     板の幅は実際に測った文字幅から出すので、日本語で長くなっても欠けない。 */
  function plateText(ctx, text, x, y, o) {
    const opt = o || {};
    ctx.save();
    ctx.font = opt.font || "18px sans-serif";
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    const w = ctx.measureText(text).width, h = opt.lineH || 20, pad = opt.pad == null ? 5 : opt.pad;
    ctx.fillStyle = opt.plate || "rgba(13,14,16,0.82)";
    ctx.fillRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
    ctx.fillStyle = opt.color || "rgba(240,231,214,0.9)";
    ctx.fillText(text, x, y);
    ctx.restore();
    return w;
  }
  // ホリゾントライトは中心の小印ではなく、舞台幅100%の器具そのものを記号にする。
  // 正面図・平面図とも同じ世界座標の左右端を投影するので、舞台寸法が変わっても追従する。
  function cycFixtureBar(P, f) {
    const span = E.cycBarSpan(f, state.dims);
    return {
      a: P({ x: span.xL, y: span.y, z: span.z0 }),
      b: P({ x: span.xR, y: span.y, z: span.z0 }),
    };
  }
  /* Labels are a view-only layer: layout never writes to fixtures or cues. */
  function layoutFixtureLabels(rows, width, height, symbols = rows.map(r=>r.symbol).filter(Boolean)) {
    const gap = 6, margin = 6, placed = [];
    const intersects = (a,b) => a.x < b.x+b.w+gap && a.x+a.w+gap > b.x && a.y < b.y+b.h+gap && a.y+a.h+gap > b.y;
    const free = (box, labels) => !labels.some(p=>intersects(box,p)) && !symbols.some(p=>
      box.x < p.x+p.w+2 && box.x+box.w+2 > p.x && box.y < p.y+p.h+2 && box.y+box.h+2 > p.y);
    const ordered = rows.map((r,index)=>({...r,index})).sort((a,b)=>Number(!!b.focused)-Number(!!a.focused)||Number(!!b.selected)-Number(!!a.selected)||Number(!!b.hovered)-Number(!!a.hovered)||a.index-b.index);
    for (const row of ordered) {
      const w = Math.min(row.w, width-margin*2), h = Math.min(row.h,height-margin*2);
      const x0 = Math.max(margin,Math.min(width-w-margin,row.anchorX-w/2)), y0 = Math.max(margin,Math.min(height-h-margin,row.anchorY+24));
      const candidates = [{x:x0,y:y0,w,h}];
      // Search nearby rows first. A stable order keeps unrelated labels steady.
      for (let ring=1;ring<=Math.ceil(Math.max(width,height)/32);ring++) {
        for (const dy of [ring*38,-ring*38]) candidates.push({x:x0,y:y0+dy,w,h});
        for (let dy=-ring;dy<=ring;dy++) for (const dx of [-ring*32,ring*32]) candidates.push({x:x0+dx,y:y0+dy*38,w,h});
        for (let dx=-ring+1;dx<ring;dx++) for (const dy of [-ring*38,ring*38]) candidates.push({x:x0+dx*32,y:y0+dy,w,h});
        if (candidates.some(c=>c.x>=margin&&c.y>=margin&&c.x+c.w<=width-margin&&c.y+c.h<=height-margin&&free(c,placed))) break;
      }
      let box=candidates.find(c=>c.x>=margin&&c.y>=margin&&c.x+c.w<=width-margin&&c.y+c.h<=height-margin&&free(c,placed));
      if (!box) {
        // Offset grids leave holes near narrow canvas edges; fill those before fallback.
        let nearest=Infinity;
        for(let y=margin;y+h<=height-margin;y+=8)for(let x=margin;x+w<=width-margin;x+=8){
          const candidate={x,y,w,h},distance=(x-x0)**2+(y-y0)**2;
          if(distance<nearest&&free(candidate,placed)){box=candidate;nearest=distance;}
        }
      }
      // Pathological density: retain every number, choosing the least occupied slot.
      if (!box) box=candidates.filter(c=>c.x>=margin&&c.y>=margin&&c.x+c.w<=width-margin&&c.y+c.h<=height-margin).sort((a,b)=>placed.filter(p=>intersects(a,p)).length-placed.filter(p=>intersects(b,p)).length)[0]||{x:x0,y:y0,w,h};
      placed.push({...row,...box});
    }
    if (placed.some((r,i)=>!free(r,placed.filter((_,j)=>i!==j)))) {
      // Repack only when the nearby placement cannot fit. Keep actual symbol
      // centres free even if the full marks must share space with number plates:
      // covering an anchor made the old symbol-free fallback lose its leader.
      const anchors=rows.map(r=>({x:Math.max(0,Math.min(width,r.anchorX))-4,y:Math.max(0,Math.min(height,r.anchorY))-4,w:8,h:8}));
      for(const scale of [1,.9,.8,.7])for(const obstacles of symbols.length?[symbols,anchors]:[anchors])for(const packingGap of [gap,2])for(const strategy of ['near','short','area','top']){
        const packed=[];let spaces=[{x:margin,y:margin,w:width-margin*2,h:height-margin*2}];
        const cut=(box)=>{
          const next=[];
          for(const r of spaces){
            if(!(r.x<box.x+box.w&&r.x+r.w>box.x&&r.y<box.y+box.h&&r.y+r.h>box.y)){next.push(r);continue;}
            if(box.x>r.x)next.push({...r,w:box.x-r.x});
            if(box.x+box.w<r.x+r.w)next.push({...r,x:box.x+box.w,w:r.x+r.w-box.x-box.w});
            if(box.y>r.y)next.push({...r,h:box.y-r.y});
            if(box.y+box.h<r.y+r.h)next.push({...r,y:box.y+box.h,h:r.y+r.h-box.y-box.h});
          }
          spaces=next.filter((r,i)=>r.w>0&&r.h>0&&!next.some((q,j)=>j!==i&&q.x<=r.x&&q.y<=r.y&&q.x+q.w>=r.x+r.w&&q.y+q.h>=r.y+r.h&&(j<i||q.x<r.x||q.y<r.y||q.w>r.w||q.h>r.h)));
        };
        for(const p of obstacles)cut({x:p.x-2,y:p.y-2,w:p.w+4,h:p.h+4});
        const distance=(box,row)=>Math.hypot(Math.max(box.x-row.anchorX,0,row.anchorX-box.x-box.w),Math.max(box.y-row.anchorY,0,row.anchorY-box.y-box.h));
        for(const row of [...ordered].sort((a,b)=>b.h-a.h||b.w-a.w)){
          const w=Math.min(row.w*scale,width-margin*2),h=Math.min(row.h*scale,height-margin*2);
          const candidates=spaces.filter(r=>r.w>=w&&r.h>=h).flatMap(r=>{
            const xs=[r.x,r.x+r.w-w,Math.max(r.x,Math.min(r.x+r.w-w,row.anchorX-w/2))];
            const ys=[r.y,r.y+r.h-h,Math.max(r.y,Math.min(r.y+r.h-h,row.anchorY+24))];
            return xs.flatMap(x=>ys.map(y=>({x,y,w,h,short:Math.min(r.w-w,r.h-h),area:r.w*r.h})));
          });
          candidates.sort((a,b)=>(strategy==='near'?distance(a,row)-distance(b,row):strategy==='top'?0:strategy==='area'?a.area-b.area||a.short-b.short:a.short-b.short||a.area-b.area)||a.y-b.y||a.x-b.x);
          if(!candidates.length)break;
          const {x,y}=candidates[0];packed.push({...row,x,y,w,h,scale,compact:packingGap<gap});
          cut({x:x-packingGap,y:y-packingGap,w:w+packingGap*2,h:h+packingGap*2});
        }
        if(packed.length===rows.length){
          // Same-size plates can exchange slots without changing any clearance.
          // Match slots back to nearby symbols after the size-first packing.
          for(let pass=0;pass<packed.length;pass++){
            let changed=false;
            for(let i=0;i<packed.length;i++)for(let j=0;j<i;j++){
              const a=packed[i],b=packed[j];
              if(a.w!==b.w||a.h!==b.h)continue;
              if(distance(b,a)+distance(a,b)+1e-6<distance(a,a)+distance(b,b)){
                [a.x,b.x]=[b.x,a.x];[a.y,b.y]=[b.y,a.y];changed=true;
              }
            }
            if(!changed)break;
          }
          return packed;
        }
      }
    }
    return placed;
  }
  // Route leaders around the plates, rather than hiding straight lines under
  // another number. Visibility edges and routes are cached with label geometry.
  function routeFixtureLabelLeaders(layout, width, height) {
    const pad=layout.some(r=>r.compact)?.75:2;
    const boxes=layout.map(r=>({x:r.x-pad,y:r.y-pad,w:r.w+pad*2,h:r.h+pad*2}));
    const crosses=(a,b,r)=>{
      let lo=0,hi=1;
      for(const [v,d,min,max]of [[a.x,b.x-a.x,r.x,r.x+r.w],[a.y,b.y-a.y,r.y,r.y+r.h]]){
        if(Math.abs(d)<1e-9){if(v<=min+1e-7||v>=max-1e-7)return false;}
        else{let t=(min-v)/d,u=(max-v)/d;if(t>u)[t,u]=[u,t];lo=Math.max(lo,t);hi=Math.min(hi,u);if(lo>=hi-1e-7)return false;}
      }
      return hi>1e-7&&lo<1-1e-7;
    };
    const visible=(a,b)=>!boxes.some(r=>crosses(a,b,r));
    const corners=boxes.flatMap(r=>[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x,y:r.y+r.h},{x:r.x+r.w,y:r.y+r.h}]);
    let graph=null;
    for(let ri=0;ri<layout.length;ri++){
      const row=layout[ri],box=boxes[ri];
      const start={x:Math.max(0,Math.min(width,row.anchorX)),y:Math.max(0,Math.min(height,row.anchorY))};
      const end={x:Math.max(box.x,Math.min(box.x+box.w,start.x)),y:Math.max(box.y,Math.min(box.y+box.h,start.y))};
      const tip={x:Math.max(row.x,Math.min(row.x+row.w,start.x)),y:Math.max(row.y,Math.min(row.y+row.h,start.y))};
      if(visible(start,end)){row.leader=[start,end,tip];continue;}
      if(!graph){
        graph=corners.map(()=>[]);
        for(let i=0;i<corners.length;i++)for(let j=0;j<i;j++)if(visible(corners[i],corners[j])){
          const d=Math.hypot(corners[i].x-corners[j].x,corners[i].y-corners[j].y);
          graph[i].push([j,d]);graph[j].push([i,d]);
        }
      }
      const n=corners.length,points=[...corners,start,end],edges=graph.map(e=>[...e]);edges.push([],[]);
      for(const i of [n,n+1])for(let j=0;j<n;j++)if(visible(points[i],points[j])){
        const d=Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y);edges[i].push([j,d]);edges[j].push([i,d]);
      }
      const distance=points.map(()=>Infinity),previous=points.map(()=>-1),done=new Set();distance[n]=0;
      for(let k=0;k<points.length;k++){
        let at=-1;for(let i=0;i<points.length;i++)if(!done.has(i)&&(at<0||distance[i]<distance[at]))at=i;
        if(at<0||!Number.isFinite(distance[at])||at===n+1)break;
        done.add(at);for(const [next,d]of edges[at])if(distance[at]+d<distance[next]){distance[next]=distance[at]+d;previous[next]=at;}
      }
      const route=[];
      if(Number.isFinite(distance[n+1])){for(let i=n+1;i!==-1;i=previous[i])route.unshift(points[i]);route.push(tip);}
      // No path only occurs if a pathological, overfull canvas covers an anchor.
      // Never draw a leader through another plate in that case.
      row.leader=route;
    }
    return layout;
  }
  let fixtureLabelFrame = null;
  const fixtureLabelViews = new Map();
  const fixtureLabelLayoutCache = new WeakMap();
  let fixtureLabelHover = null;
  function queueFixtureLabel(ctx,f,number,X,Y,symbol) {
    if (!f || !number) return;
    if (!fixtureLabelFrame) return; // All labelled drawing entries own a frame.
    let rows=fixtureLabelFrame.get(ctx);if(!rows){rows=new Map();fixtureLabelFrame.set(ctx,rows);}
    rows.set(f.id,{id:f.id,number,symbol,anchorX:X,anchorY:Y,selected:isSel(f.id),focused:[...state.sel].at(-1)===f.id,hovered:fixtureLabelHover?.id===f.id});
  }
  function fixtureLabelAt(canvas,pt) {
    return (fixtureLabelViews.get(canvas)||[]).find(r=>pt.X>=r.x&&pt.X<=r.x+r.w&&pt.Y>=r.y&&pt.Y<=r.y+r.h)||null;
  }
  function fixtureLabelPointerAt(canvas,pt) {
    // Hover can expand a name and repack every plate between pointermove and
    // pointerdown. Keep that one stationary pointer gesture on the plate it
    // entered; all other points use the currently painted snapshot rectangles.
    const hover=fixtureLabelHover,point=hover?.point,hit=hover?.hit;
    const pending=hover?.canvas===canvas&&point?.X===pt.X&&point?.Y===pt.Y&&hit&&
      pt.X>=hit.x&&pt.X<=hit.x+hit.w&&pt.Y>=hit.y&&pt.Y<=hit.y+hit.h;
    return (pending&&(fixtureLabelViews.get(canvas)||[]).find(r=>r.id===hover.id))||fixtureLabelAt(canvas,pt);
  }
  function hoverFixtureLabel(canvas,pt,body) {
    const old=fixtureLabelHover, r=old?.canvas===canvas&&old.hit;
    const retained=r&&old.point?.X===pt.X&&old.point?.Y===pt.Y&&
      pt.X>=r.x&&pt.X<=r.x+r.w&&pt.Y>=r.y&&pt.Y<=r.y+r.h;
    const hit=fixtureLabelAt(canvas,pt),f=retained?fixtureById(old.id):hit?fixtureById(hit.id):body();
    fixtureLabelHover=f?{id:f.id,canvas,point:{X:pt.X,Y:pt.Y},hit:retained?r:hit?{x:hit.x,y:hit.y,w:hit.w,h:hit.h}:null}:null;
    canvas.title=f?`${label(f.id)} ${f.name||""}`:"";
    return old?.id !== fixtureLabelHover?.id;
  }
  function selectFixtureLabel(canvas,pt,event) {
    if(state.tool)return false;
    const row=fixtureLabelPointerAt(canvas,pt);
    if(!row)return false;
    fixtureLabelHover=null;
    if(event.shiftKey)state.sel.has(row.id)?state.sel.delete(row.id):state.sel.add(row.id);
    else state.sel=new Set([row.id]);
    state.selEquipment=null;state.aimMirror=null;
    // A displaced number selects, never drags the actual fixture to the plate.
    if (canvas.id === "plan" || canvas.id === "secF") renderFigureFixtureSelection(row.id);
    else renderAll();
    return true;
  }
  function paintFixtureLabels(clear = true) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.labels.plates");
    try {
    if(clear) fixtureLabelViews.clear();
    for(const [ctx,items]of fixtureLabelFrame){
      ctx.save();ctx.font="600 20px sans-serif";
      const width=logicalWidth(ctx.canvas),height=logicalHeight(ctx.canvas);
      // A cropped fixture can still have part of its symbol inside the view.
      // Reserve it even when its number is intentionally outside the crop.
      const symbols=[...items.values()].filter(r=>r.symbol).map(r=>({id:r.id,...r.symbol}));
      // Offscreen overhead fixtures stay outside the compact side view. Otherwise
      // the label collision solver would pile their numbers onto its top edge.
      const rows=[...items.values()].filter(row=>ctx.canvas!==secL || !sideCropped() ||
        (row.anchorY>=0 && row.anchorY<=height)).map(row=>{
        const f=fixtureById(row.id),lines=[row.number];
        if(row.focused||row.hovered){
          const info=row.selected&&state.mode==="place"&&state.sel.size===1?window.GAMMA_LIGHT_MODEL?.positionNames?.info(state.rig,f):null;
          const texts=[f?.name,info?.ref?info.text+(f.mount.type==="position"&&f.mount.positionId===info.ref?"（配置）":"（名称のみ）"):null].filter(Boolean);
          const max=Math.max(60,Math.min(280,width-24));
          for(const text of texts){let line="";for(const ch of text){if(line&&ctx.measureText(line+ch).width>max){lines.push(line);line="";}line+=ch;}if(line)lines.push(line);}
        }
        return {...row,lines,numberWidth:ctx.measureText(row.number).width+16,w:Math.max(...lines.map(t=>ctx.measureText(t).width))+16,h:lines.length*24+8};
      });
      // Playback changes light output far more often than label geometry. Reuse
      // unchanged placements so collision searches do not run on every frame.
      const key=JSON.stringify([width,height,rows,symbols]),cached=fixtureLabelLayoutCache.get(ctx.canvas);
      const layout=cached?.key===key?cached.layout:routeFixtureLabelLeaders(layoutFixtureLabels(rows,width,height,symbols),width,height);
      if(cached?.key!==key)fixtureLabelLayoutCache.set(ctx.canvas,{key,layout,symbols,passes:(cached?.passes||0)+1});
      fixtureLabelViews.set(ctx.canvas,layout);
      // Draw leader lines first so they cannot cross the text of another plate.
      for(const r of layout){ctx.strokeStyle=r.selected?"#d3ac59":"rgba(239,231,214,.65)";ctx.lineWidth=1.5;ctx.beginPath();r.leader.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();}
      for(const r of [...layout].reverse()){
        ctx.fillStyle=r.selected?"#d3ac59":"#0d0c0b";ctx.fillRect(r.x,r.y,r.w,r.h);
        ctx.strokeStyle=r.selected||r.hovered?"#d3ac59":"rgba(239,231,214,.35)";ctx.lineWidth=r.selected||r.hovered?2:1;ctx.strokeRect(r.x,r.y,r.w,r.h);
        ctx.fillStyle=r.selected?"#1a1409":"#efe7d6";ctx.textAlign="center";ctx.textBaseline="middle";
        const scale=r.scale||1;ctx.font=`600 ${20*scale}px sans-serif`;
        r.lines.forEach((text,i)=>ctx.fillText(text,r.x+r.w/2,r.y+(16+i*24)*scale));
      }
      ctx.restore();
    }
    } finally { frameCost?.end(frameCostToken); }
  }
  function fixtureLabelSnapshot(){return [...fixtureLabelViews].map(([canvas,rows])=>({canvas:canvas.id,width:logicalWidth(canvas),height:logicalHeight(canvas),symbols:fixtureLabelLayoutCache.get(canvas)?.symbols.map(r=>({...r}))||[],layoutPasses:fixtureLabelLayoutCache.get(canvas)?.passes||0,rows:rows.map(r=>({...r,symbol:r.symbol?{...r.symbol}:null,leader:r.leader?.map(p=>({...p})),lines:[...r.lines]}))}));}

  function drawFixtureMark(ctx, X, Y, shape, o) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.labels.fixture", {canvas:ctx.canvas?.id});
    try {
    const s = 15; ctx.save();
    if (o.sel && !o.ghost) {
      // 小さな灯体アイコンの外へ、どの図でも読み取れる選択輪を置く。
      ctx.beginPath(); ctx.arc(X, Y, 31, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(13,12,11,0.92)"; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = "#d3ac59"; ctx.lineWidth = 3.5; ctx.stroke();
    }
    /* 2026-10-05 本人指示: 線と本体の色を4通り（白線黒体＝既定／白線灰体／黒線灰体／灰線黒体）。
       灯体ごとの bodyStyle → 無ければ環境設定「照明機材の灯体」。既定（白線黒体）は今までどおり
       記号の中を点灯状態・照明の色で塗る（平面図で点いているかを読むため）。他は本体色で塗る。 */
    const bodyStyle = window.FIXTURE_BODY.resolve(o.fixture?.bodyStyle);
    const bodyColors = window.FIXTURE_BODY.colors(bodyStyle);
    const stateFill = bodyStyle === "white-black";
    const ink = stateFill ? "rgba(240,231,214,0.7)" : bodyColors.ink;
    const fill = o.ghost ? "rgba(240,231,214,0.35)" : !stateFill ? bodyColors.fill
      : (o.st === "unset" ? surface("#0d0c0b") : o.st === "off" ? surface("#2a2520") : (o.color || "#f2ead6"));
    ctx.fillStyle = fill; ctx.strokeStyle = o.sel ? "#d3ac59" : o.ghost ? "rgba(240,231,214,0.5)" : ink; ctx.lineWidth = o.sel ? 5 : 2;
    const bar = shape === "bar" && o.bar && o.bar.a && o.bar.b ? o.bar : null;
    let markX = X, markY = Y, markSize = s;
    ctx.beginPath();
    if (shape === "square") ctx.rect(X - s, Y - s, s * 2, s * 2);
    else if (shape === "circle") ctx.arc(X, Y, s, 0, Math.PI * 2);
    else if (shape === "ball") ctx.arc(X, Y, s * 1.05, 0, Math.PI * 2);   // ミラーボール＝丸に十字
    else if (shape === "tri") { ctx.moveTo(X, Y + s * 1.15); ctx.lineTo(X + s * 1.15, Y - s * 0.9); ctx.lineTo(X - s * 1.15, Y - s * 0.9); ctx.closePath(); }
    else if (bar) {
      const dx = bar.b.X - bar.a.X, dy = bar.b.Y - bar.a.Y, len = Math.hypot(dx, dy) || 1;
      const h = 7, nx = -dy / len * h, ny = dx / len * h;
      ctx.moveTo(bar.a.X + nx, bar.a.Y + ny); ctx.lineTo(bar.b.X + nx, bar.b.Y + ny);
      ctx.lineTo(bar.b.X - nx, bar.b.Y - ny); ctx.lineTo(bar.a.X - nx, bar.a.Y - ny); ctx.closePath();
      markX = (bar.a.X + bar.b.X) / 2; markY = (bar.a.Y + bar.b.Y) / 2; markSize = h;
    }
    else if (shape === "bar") { const w = s * 1.5, h = s * 0.6; ctx.rect(X - w, Y - h, w * 2, h * 2); }   // 側面・3Dでは簡略記号
    else { ctx.moveTo(X, Y - s * 1.2); ctx.lineTo(X + s * 1.2, Y); ctx.lineTo(X, Y + s * 1.2); ctx.lineTo(X - s * 1.2, Y); ctx.closePath(); }
    ctx.fill();
    // OFFでも選択の金色と新規配置の予告は残し、操作位置を見失わないようにする。
    if (o.outline !== false || o.sel || o.ghost) ctx.stroke();
    // ムービングは輪をひとつ足す（形＝仕込み位置、輪＝動かせるかどうか）
    if (o.moving && !o.ghost && (o.outline !== false || o.sel)) { ctx.strokeStyle = o.sel ? "#d3ac59" : stateFill ? "rgba(240,231,214,0.55)" : ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, s * 1.55, 0, Math.PI * 2); ctx.stroke(); }
    if (shape === "ball" && !o.ghost) { ctx.strokeStyle = o.sel ? "#d3ac59" : stateFill ? "rgba(13,12,11,0.8)" : ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(markX - markSize * 0.75, markY); ctx.lineTo(markX + markSize * 0.75, markY); ctx.moveTo(markX, markY - markSize * 0.75); ctx.lineTo(markX, markY + markSize * 0.75); ctx.stroke(); }
    if (o.st === "off") { ctx.strokeStyle = "rgba(240,231,214,0.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(markX - markSize, markY + markSize); ctx.lineTo(markX + markSize, markY - markSize); ctx.stroke(); }
    if (o.no && !o.ghost) queueFixtureLabel(ctx,o.fixture,o.no,markX,markY+markSize-15,
      {x:bar?Math.min(bar.a.X,bar.b.X)-7:markX-24,y:bar?Math.min(bar.a.Y,bar.b.Y)-7:markY-24,
        w:bar?Math.abs(bar.b.X-bar.a.X)+14:48,h:bar?Math.abs(bar.b.Y-bar.a.Y)+14:48});
    /* ストロボの発生順（段）。番号は印の下なので、こちらは右上に丸で出す。
       同じ数字が付いた灯は一緒に光る（2026-09-17 本人要望）。 */
    if (o.step != null) {
      const bx = markX + markSize + 11, by = markY - markSize - 7;
      ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#d3ac59"; ctx.fill();
      ctx.strokeStyle = "rgba(13,14,16,0.85)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#1a1409"; ctx.font = "700 16px sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = "center";
      ctx.fillText(String(o.step), bx, by + 1);
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    }
    if (!fixtureLabelFrame && o.sel && !o.ghost && state.mode === "place" && state.sel.size === 1) {
      const f = fixtureById([...state.sel][0]);
      const info = window.GAMMA_LIGHT_MODEL?.positionNames?.info(state.rig, f);
      if (info?.ref) {
        let text = info.text + (f.mount.type === "position" && f.mount.positionId === info.ref ? "（配置）" : "（名称のみ）");
        ctx.font = "22px sans-serif";
        const max = Math.max(80, logicalWidth(ctx.canvas) - 24);
        if (ctx.measureText(text).width > max) {
          while (text.length > 1 && ctx.measureText(text + "…").width > max) text = text.slice(0, -1);
          text += "…";
        }
        const width = ctx.measureText(text).width;
        const x = Math.max(12, Math.min(markX - width / 2, logicalWidth(ctx.canvas) - width - 12));
        const below = markY + markSize + (o.no ? 36 : 12);
        const y = below + 32 < logicalHeight(ctx.canvas) ? below : Math.max(12, markY - markSize - 36);
        plateText(ctx, text, x, y, { font: "22px sans-serif", lineH: 26, color: "#efe7d6" });
      }
    }
    ctx.restore();
    } finally { frameCost?.end(frameCostToken); }
  }
  /* 作業灯の暗幕は光のない背景だけを暗くする。暗幕の上に情報レイヤーを描き直し、
     「表示」の機材・番号を、作業灯のON/OFFとは独立して表示する。 */
  function redrawFixtureInfoPlan(ctx, P, B) {
    state.rig.fixtures.forEach((f) => {
      const S = fixtureWorld(f); if (!S) return; const p = f.mount.type === "position" ? positionPlanProjector(P,B)(S) : P(S);
      const X = f.mount.type === "side" ? (f.mount.side === "shimote" ? B.x - SIDE_DX : B.x + B.w + SIDE_DX) : p.X;
      const Y = isFront(f) ? B.y + B.h + FRONT_DY : p.Y;
      const o = { fixture: f, sel: isSel(f.id), st: lightState(f.id), color: (lightOf(f.id) || {}).color, no: showOn("no") ? label(f.id) : "", moving: E.isMoving(f), outline: planFixtureOutline };
      if (f.mount.type === "cyc") o.bar = cycFixtureBar(P, f);
      drawFixtureMark(ctx, X, Y, markShapeOf(f), o);
    });
  }
  /* 「機材」の切替（正面図だけ・E1-#12）は呼ぶ側で見る。側面図からは常に呼ぶ。 */
  function redrawFixtureInfoSection(ctx, P, B, side) {
    state.rig.fixtures.forEach((f) => {
      if (side === "front" && isFront(f)) return;
      const S = fixtureWorld(f); if (!S) return; const q = P(S);
      if (f.mount.type === "side" && f.mount.side === side) {
        drawFixtureMark(ctx, q.X, q.Y, "diamond", { fixture: f, sel: isSel(f.id), st: lightState(f.id), color: (lightOf(f.id) || {}).color, no: showOn("no") ? label(f.id) : "" });
      } else if (f.mount.type !== "side") {
        const frontX = side === "shimote" ? B.x + B.w + FRONT_DX_SEC : B.x - FRONT_DX_SEC;
        ctx.save(); ctx.globalAlpha = isSel(f.id) ? 1 : 0.35;
        drawFixtureMark(ctx, isFront(f) ? frontX : q.X, q.Y, markShapeOf(f), { fixture: f, sel: isSel(f.id), st: lightState(f.id), color: (lightOf(f.id) || {}).color, no: showOn("no") ? label(f.id) : "", moving: E.isMoving(f) });
        ctx.restore();
      }
    });
  }
  // The projected model bounds are shared by painting and picking.
  function fixtureBody3D(f, P, { aim, pose, poseOnly = false } = {}) {
    if (pose === undefined) {
      if (f.mount.type === "cyc" || E.isLaser?.(f) || E.isMirrorBall?.(f)) return null;
      const source = fixtureWorld(f); if (!source) return null;
      const floor = f.mount.type === "floor";
      const S = floor ? source : { ...source, z: Math.max(0.5, source.z) };
      if (aim === undefined) aim = lightOf(f.id) ? targetAt(f.id, state.play.t) : E.pointWorld(defaultAim(f).a, state.dims);
      const body = window.FIXTURE_BODY;
      const geom = E.isMoving(f) ? body.movingHead(S, aim) : body.parCan(S, aim);
      pose = { geom, S, lens: floor ? source : geom.lens, floor };
    }
    if (!pose || poseOnly) return pose;
    const { geom, S, lens, floor } = pose;
    // Floor placement specifies the optical origin. Translate the housing to it.
    const project = floor ? point => P({
      x: point.x - geom.lens.x + lens.x,
      y: point.y - geom.lens.y + lens.y,
      z: point.z - geom.lens.z + lens.z,
    }) : P;
    const points = [...geom.base.top, ...geom.base.bottom, ...geom.head.back, ...geom.head.front, ...geom.yoke.arms.flat()].map(project)
      .filter(q => q && Number.isFinite(q.X + q.Y));
    if (!points.length) return null;
    const bounds = { left: Math.min(...points.map(q => q.X)), right: Math.max(...points.map(q => q.X)),
      top: Math.min(...points.map(q => q.Y)), bottom: Math.max(...points.map(q => q.Y)) };
    // Reserve the body's rotation envelope for labels. A changing head angle
    // must not invalidate label layout on each playback frame.
    const headRadius=Math.hypot(geom.size.headL*(geom.kind==="par"?.65:.5),geom.size.headR);
    const radius=Math.max(headRadius,geom.size.baseR||.04*geom.scale,(geom.size.armSpread||0)+(geom.size.armDepth||0));
    const zMin=Math.min(S.z,geom.pivot.z-headRadius),zMax=Math.max(S.z,geom.pivot.z+headRadius);
    const envelope=[];
    for(const x of [S.x-radius,S.x+radius])for(const y of [S.y-radius,S.y+radius])for(const z of [zMin,zMax])envelope.push(project({x,y,z}));
    const labelBounds={left:Math.min(...envelope.map(p=>p.X)),right:Math.max(...envelope.map(p=>p.X)),top:Math.min(...envelope.map(p=>p.Y)),bottom:Math.max(...envelope.map(p=>p.Y))};
    const pivot = project(geom.pivot), unit = project({ ...geom.pivot, x: geom.pivot.x + 1 });
    return { geom, project, bounds, labelBounds, px: Math.max(4, Math.hypot(unit.X - pivot.X, unit.Y - pivot.Y)) };
  }
  function paintFixtureBody3D(ctx, f, model, light) {
    window.FIXTURE_BODY.draw(ctx, model.project, model.geom, {
      color: light ? colorOf(f, light) : null,
      lit: light?.on === true ? litFactorOf(f, light) : 0, beamDeg: beamOf(f), px: model.px,
    });
  }
  function redrawFixtureInfo3D(ctx, P, { hideFront = false, poseFor } = {}) {
    if (!showOn("fixtures")) return;
    // Back to front, independent of the order in which fixtures were registered.
    [...state.rig.fixtures].sort((a,b) => (fixtureWorld(a)?.y || 0) - (fixtureWorld(b)?.y || 0)).forEach((f) => {
      if (hideFront && isFront(f)) return;
      const S = fixtureWorld(f); if (!S) return;
      const model = fixtureBody3D(f, P, { pose: poseFor?.(f) }), l = lightOf(f.id);
      if (!model) {
        const p = P(S);
        drawFixtureMark(ctx, p.X, isFront(f) ? Math.max(38, p.Y) : p.Y, markShapeOf(f), {
          fixture: f, sel: isSel(f.id), st: lightState(f.id), color: l?.color,
          no: showOn("no") ? label(f.id) : "", moving: E.isMoving(f) });
        return;
      }
      paintFixtureBody3D(ctx, f, model, l);
      const b = model.bounds;
      ctx.save();
      if (isSel(f.id)) {
        ctx.strokeStyle = "#0d0c0b"; ctx.lineWidth = 6; ctx.strokeRect(b.left-6,b.top-6,b.right-b.left+12,b.bottom-b.top+12);
        ctx.strokeStyle = "#d3ac59"; ctx.lineWidth = 3; ctx.strokeRect(b.left-6,b.top-6,b.right-b.left+12,b.bottom-b.top+12);
      }
      const lb=model.labelBounds;
      if (showOn("no")) queueFixtureLabel(ctx,f,label(f.id),(lb.left+lb.right)/2,lb.bottom,{x:lb.left,y:lb.top,w:lb.right-lb.left,h:lb.bottom-lb.top});
      ctx.restore();
    });
  }
  /* 客席へ向けた光の「目眩まし」。輪郭のある光だまりではなく、点のまわりにふわっと滲む光として描く。
     R は明るさに比例させる（強いほど滲みが大きい）。作業灯を消すときは同じ丸を穴にする（glareHole）。 */
  /* 客席へ向けた光の丸い滲み（まぶしさ）の大きさ。灯ごとに倍率で持つ（2026-09-13 本人要望）。
     1が既定で、小さくすると点光源のように締まり、大きくすると視界が飛ぶ感じになる。 */
  const glareMul = (l) => E.clamp(E.finite(l && l.glare, 1), 0.2, 3);
  function drawGlare(ctx, X, Y, R, color, lv, dim) {
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.layer.beams.glare", {canvas:ctx.canvas?.id});
    try {
    if (!(lv > 0) || !(R > 0)) return;
    const a = legacyVisualAlpha((dim ? 0.3 : 1) * E.clamp(lv, 0, 1));
    ctx.save(); ctx.globalCompositeOperation = "screen";
    const g = ctx.createRadialGradient(X, Y, 0, X, Y, R);
    g.addColorStop(0, hexA(color, 0.5 * a)); g.addColorStop(0.3, hexA(color, 0.2 * a)); g.addColorStop(0.7, hexA(color, 0.06 * a)); g.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } finally { frameCost?.end(frameCostToken); }
  }
  const glareHole = (X, Y, R, lv) => ({ fromX: X, fromY: Y, landX: X, landY: Y, toX: X, toY: Y, r: R, halfW: 0.5, ry: 0.5, lying: false, asLine: false, noPool: false, pool: { cx: X, cy: Y, ax: R, ay: 0, bx: 0, by: R }, lv });
  /* 光条の中心線。柔らかい帯だけでは赤い狙い点を正確に通っているか読みにくいため重ねる。 */
  function drawDirectionLine(ctx, from, to, color, lv, dim) {
    if (!from || !to || !(lv > 0)) return;
    const a = (dim ? 0.24 : 0.58) * Math.min(1, 0.35 + lv * 0.65);
    const g = ctx.createLinearGradient(from.X, from.Y, to.X, to.Y);
    g.addColorStop(0, hexA(color, a * 0.34));
    g.addColorStop(0.18, hexA(color, a));
    g.addColorStop(0.82, hexA(color, a));
    g.addColorStop(1, hexA(color, a * 0.38));
    ctx.save(); ctx.strokeStyle = g; ctx.lineWidth = dim ? 1.25 : 2.25; ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.moveTo(from.X, from.Y); ctx.lineTo(to.X, to.Y); ctx.stroke(); ctx.restore();
  }
  function drawHandles(ctx, P, l, fid) {
    const p = l.path || {}; const d = state.dims;
    const hp = (pt, txt, filled) => { const q = P(E.pointWorld(pt, d)); ctx.beginPath(); ctx.arc(q.X, q.Y, 12, 0, Math.PI * 2); ctx.fillStyle = filled ? "#df6433" : surface("#201b16"); ctx.strokeStyle = "#df6433"; ctx.lineWidth = 3; ctx.fill(); ctx.stroke(); if (txt) { ctx.fillStyle = "#efe7d6"; ctx.font = "600 16px sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillText(txt, q.X, q.Y + 1); ctx.textAlign = "left"; } return q; };
    if (p.kind === "line") {
      const a = hp(p.a, "A", p.start !== "b"), b = hp(p.b, "B", p.start === "b");
      const from = p.start === "b" ? b : a, to = p.start === "b" ? a : b; arrow(ctx, from, to);
    } else if (p.kind === "circle" || p.kind === "eight") {
      const c = hp(p.c, "", false); const rq = P(circleRadiusWorld(p.c, p.r, p.plane, d, p.tilt));
      ctx.beginPath(); ctx.arc(rq.X, rq.Y, 10, 0, Math.PI * 2); ctx.fillStyle = surface("#201b16"); ctx.strokeStyle = "#df6433"; ctx.lineWidth = 3; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(240,231,214,0.8)"; ctx.font = "15px sans-serif"; ctx.fillText(`半径 ${metresText(p.r)}`, rq.X + 14, rq.Y - 8);
      ctx.fillText(p.dir === "ccw" ? "反時計回り" : "時計回り", c.X + 14, c.Y - 22);
    } else if (p.kind === "poly" && Array.isArray(p.points)) {
      const qs = p.points.map((pt, k) => hp(pt, String(k + 1), k === 0));
      for (let k = 0; k + 1 < qs.length; k++) arrow(ctx, qs[k], qs[k + 1]);
      if ((p.mode || "loop") === "loop" && qs.length > 2) arrow(ctx, qs[qs.length - 1], qs[0]);
    } else hp(p.a || { u: 0.5, v: 0.6 }, "", true);
  }
  function arrow(ctx, from, to) { const dx = to.X - from.X, dy = to.Y - from.Y, L = Math.hypot(dx, dy) || 1; const ux = dx / L, uy = dy / L; const sx = from.X + ux * 20, sy = from.Y + uy * 20, ex = from.X + ux * Math.min(L * 0.45, 90), ey = from.Y + uy * Math.min(L * 0.45, 90); ctx.strokeStyle = "#df6433"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - ux * 14 - uy * 9, ey - uy * 14 + ux * 9); ctx.lineTo(ex - ux * 14 + uy * 9, ey - uy * 14 - ux * 9); ctx.closePath(); ctx.fillStyle = "#df6433"; ctx.fill(); }

  /* ---------- 描画: 正面図 ---------- */
  function drawFront(sec, {simple=false} = {}) {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.view.front", {canvas:sec.cv.id});
    let layerToken = frameCost?.begin("lighting.layer.static.front");
    try {
    const fctx = sec.ctx, front = sec.cv;
    const w = logicalWidth(front), h = logicalHeight(front), B = secBox(front, sec.kind), P = secProj(sec), d = state.dims;
    if (B.w <= 2 || B.h <= 2) return;  // v0.3.98 integration: a collapsed figure (1px fallback box from fitBox) costs seconds per paint in WebKit and shows nothing
    const frontView = E.frontFarSetup(d, B);
    fctx.clearRect(0, 0, w, h); fctx.fillStyle = surface("#0d0c0b"); fctx.fillRect(0, 0, w, h);
    if(state.mode==="move"&&!showOn("blackout")){fctx.fillStyle=workSurface("wing",surface("#0d0c0b"));fctx.fillRect(0,B.y,w,B.h);}
    fctx.fillStyle = workSurface("front", "rgba(255,255,255,0.03)"); fctx.fillRect(B.x, B.y, B.w, B.h);           // 奥壁
    fctx.strokeStyle = "rgba(239,231,214,0.25)"; fctx.strokeRect(B.x, B.y, B.w, B.h);
    fctx.fillStyle = workSurface("front", "rgba(255,255,255,0.05)"); fctx.fillRect(0, B.y + B.h, w, h - B.y - B.h); // 床
    frameCost?.end(layerToken);
    layerToken = frameCost?.begin("lighting.layer.labels.front");
    fctx.fillStyle = "rgba(240,231,214,0.45)"; fctx.font = "16px sans-serif"; fctx.textBaseline = "middle";
    if(!simple) [2, 4, 6, 8].filter((m) => m <= d.H).forEach((m) => { const Y = B.y + B.h - m / d.H * B.h; fctx.fillText(metresText(m), B.x - 64, Y); fctx.strokeStyle = "rgba(239,231,214,0.07)"; fctx.beginPath(); fctx.moveTo(B.x, Y); fctx.lineTo(B.x + B.w, Y); fctx.stroke(); });
    if(!simple) fctx.fillText("床", B.x - 40, B.y + B.h); fctx.fillText("下手", 30, B.y + 14); fctx.fillText("上手", B.x + B.w + 30, B.y + 14);
    frameCost?.end(layerToken); layerToken = null;
    drawFrontMasking(fctx, P);
    const litSpotsF = [];   // 作業灯を消す（ブラックアウト）用
    drawCycWashes(fctx, P, d, litSpotsF);   // 壁の色。演者・セットより先に塗る
    drawLasers(fctx, P, "front"); drawMirrorBalls(fctx, P, "front");
    drawPiecesUp(fctx, P, frontView.pxPerM, { yawDeg: 0 });
    // トラス
    if(!simple) state.rig.trusses.forEach((t) => { const [a,b] = E.trussWorld(t,d).map(P); const sel = state.selTruss === t.id && state.mode === "place"; fctx.strokeStyle = sel ? "#d3ac59" : "rgba(156,130,63,0.75)"; fctx.lineWidth = sel ? 5 : 3; fctx.beginPath(); fctx.moveTo(a.X, a.Y); fctx.lineTo(b.X, b.Y); fctx.stroke();
      if (sel) { fctx.fillStyle = "#d3ac59"; fctx.font = "15px sans-serif"; fctx.fillText(`高さ ${metresText(t.h)}（ドラッグ）`, b.X + 14, b.Y - 12); } });
    // 光線（ホリゾントライトの帯は上で先に塗ってある）
    if (state.mode === "move") state.rig.fixtures.forEach((f) => { const l = lightOf(f.id); if (!visibleLight(f, l)) return; if (f.mount.type === "cyc" || (E.isLaser && E.isLaser(f))) return; const lv = litFactorOf(f, l);
      const S = fixtureWorld(f), T = targetAt(f.id, state.play.t); if (!S || !T) return; const s = P(S), tp = P(T); const dim = false;
      if (spatialLight(fctx, P, B.w / d.W, "front", f, litSpotsF)) return;
      if (showOn("beam")) {
        if (l.surface === "house") {
          /* 客席向きも正面図では光の経路が分かるよう、柔らかい帯を描く。
             客席内の狙い位置には受ける面がないため、終点の丸い発光・光だまりだけは描かない。
             中心線は正確な狙い方向を読むため帯の上に残す（2026-09-15 本人指摘）。 */
          const aim = houseAimOnFront(T, d.D), e2 = P(aim);
          const gY = isFront(f) ? Math.max(20, s.Y) : s.Y, R = frontView.pxPerM * (0.9 + 2.4 * lv) * glareMul(l);
          const ray = beamPastTarget(S, T, { X: s.X, Y: gY }, e2, front);
          const sp = drawBeam(fctx, { X: s.X, Y: gY }, ray.screen, { S, T: ray.world }, colorOf(f, l), beamOf(f), dim, frontView.pxPerM * Math.max(0.05, s.scale || 1), [1, 1], false, true, lv, renderLight(f, l), null, P, frameOf(f, l));
          litSpotsF.push({ fromX: s.X, fromY: gY, ...sp, lv });
          drawGlare(fctx, s.X, gY, R, colorOf(f, l), lv, dim); litSpotsF.push(glareHole(s.X, gY, R, lv));
          drawDirectionLine(fctx, { X: s.X, Y: gY }, e2, colorOf(f, l), lv, dim);
        } else { const be = beamEnd(l, S, T), e2 = P(be.world);
          const sp = drawBeam(fctx, s, e2, { S, T: be.world }, colorOf(f, l), beamOf(f), dim, frontView.pxPerM * Math.max(0.05, e2.scale || 1), squashFor("front", be.surface || "air"), false, !be.surface, lv, renderLight(f, l), be.surface, P, frameOf(f, l));
          litSpotsF.push({ fromX: s.X, fromY: s.Y, ...sp, lv }); } }
      if (!simple && l.surface === "air") { const floorY = B.y + B.h; fctx.save(); fctx.setLineDash([5, 6]); fctx.strokeStyle = hexA(colorOf(f, l), dim ? 0.15 : 0.45); fctx.lineWidth = 2; fctx.beginPath(); fctx.moveTo(tp.X, tp.Y); fctx.lineTo(tp.X, floorY); fctx.stroke(); fctx.restore();
        fctx.strokeStyle = hexA(colorOf(f, l), dim ? 0.2 : 0.8); fctx.lineWidth = 3; fctx.beginPath(); fctx.moveTo(tp.X - 12, tp.Y - 12); fctx.lineTo(tp.X + 12, tp.Y + 12); fctx.moveTo(tp.X + 12, tp.Y - 12); fctx.lineTo(tp.X - 12, tp.Y + 12); fctx.stroke(); fctx.beginPath(); fctx.arc(tp.X, tp.Y, 16, 0, Math.PI * 2); fctx.stroke();
        if (!dim) { fctx.fillStyle = hexA(colorOf(f, l), 0.9); fctx.font = "15px sans-serif"; fctx.textBaseline = "bottom"; fctx.fillText(metresText(T.z), tp.X + 20, tp.Y - 6); } }
      if (l.surface === "back" || l.surface === "air" || l.surface === "house") {
        const g = showOn("path") ? E.pathGuide(l, d) : null;
        if (g && g.kind === "line") { fctx.save(); fctx.setLineDash([8, 6]); fctx.strokeStyle = "rgba(223,100,51,0.7)"; fctx.lineWidth = 2; const a = P(g.a), b = P(g.b); fctx.beginPath(); fctx.moveTo(a.X, a.Y); fctx.lineTo(b.X, b.Y); fctx.stroke(); fctx.restore(); }
        if (g && g.kind === "loop" && g.plane === "frontVertical") { fctx.save(); fctx.setLineDash([8, 6]); fctx.strokeStyle = "rgba(223,100,51,0.7)"; fctx.lineWidth = 2; strokeLoop(fctx, P, g); fctx.restore(); }
        if (isSel(f.id)) drawHandles(fctx, l.surface === "house" ? houseHandleProj(P, S, d.D) : P, l, f.id);
      }
    });
    // 灯体
    state.rig.fixtures.forEach((f) => { if (!showOn("fixtures") || isFront(f)) return; const S = fixtureWorld(f); if (!S) return; const p = f.mount.type === "position" ? positionSectionProjector(P,sec.cv)(S) : P(S); const Y = p.Y;
      const o = { fixture: f, sel: isSel(f.id), st: lightState(f.id), color: (lightOf(f.id) || {}).color, no: showOn("no") ? label(f.id) : "", moving: E.isMoving(f) };
      if (f.mount.type === "cyc") o.bar = cycFixtureBar(P, f);
      drawFixtureMark(fctx, p.X, Y, markShapeOf(f), o);
      if (f.mount.type === "side" && isSel(f.id) && state.mode === "place") { fctx.fillStyle = "#d3ac59"; fctx.font = "15px sans-serif"; fctx.fillText(`高さ ${metresText(f.mount.h)}（ドラッグ）`, p.X + (f.mount.side === "shimote" ? -180 : 26), p.Y - 26); } });
    drawBordersUp(fctx, P, d);
    if (state.mode === "move" && showOn("blackout")) { paintBlackout(fctx, front, litSpotsF);
      drawPiecesUp(fctx, P, frontView.pxPerM, { yawDeg: 0, relight: true }); }
    if (state.mode === "move" && showOn("blackout")) drawLasers(fctx, P, "front", 0.35); drawMirrorBalls(fctx, P, "front", 0.35);
    compositeSpatial(fctx, P, B.w / d.W, "front");
    if (state.mode === "move" && showOn("fixtures")) redrawFixtureInfoSection(fctx, P, B, "front");
    drawFrontMasking(fctx, P, true);
    } finally { frameCost?.end(layerToken); frameCost?.end(frameCostToken); }
  }
  /* ---------- 描画: 側面図（舞台中央から下手／上手を見る） ---------- */
  function drawSide(sec) {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.view.side", {canvas:sec.cv.id});
    let layerToken = frameCost?.begin("lighting.layer.static.side");
    try {
    const fctx = sec.ctx, front = sec.cv, side = sec.kind;
    const w = logicalWidth(front), h = logicalHeight(front), B = secBox(front, sec.kind), d = state.dims, P = secProj(sec);
    if (B.w <= 2 || B.h <= 2) return;  // v0.3.98 integration: a collapsed figure (1px fallback box from fitBox) costs seconds per paint in WebKit and shows nothing
    fctx.clearRect(0, 0, w, h); fctx.fillStyle = surface("#0d0c0b"); fctx.fillRect(0, 0, w, h);
    const backX = P({ x: 0, y: 0, z: 0 }).X, frontX = P({ x: 0, y: d.D, z: 0 }).X;
    const left = Math.min(backX, frontX), right = Math.max(backX, frontX);
    fctx.fillStyle = workSurface("front", "rgba(255,255,255,0.03)"); fctx.fillRect(left, B.y, right - left, B.h);
    fctx.fillStyle = workSurface("front", "rgba(255,255,255,0.05)"); fctx.fillRect(0, B.y + B.h, w, h - B.y - B.h);          // 床
    fctx.fillStyle = "rgba(156,130,63,0.35)"; fctx.fillRect(backX - (side === "shimote" ? 0 : 6), B.y, 6, B.h); // 奥壁
    fctx.strokeStyle = "rgba(239,231,214,0.07)"; fctx.lineWidth = 1;
    // The side view runs upstage to downstage, so the left/right axis
    // does not change its grid.
    if (showOn("grid")) for (const { position: m } of window.STAGE_GRID.lines(0, d.D, 1)) {
      const X = P({ x: 0, y: m, z: 0 }).X;
      fctx.beginPath(); fctx.moveTo(X, B.y); fctx.lineTo(X, B.y + B.h); fctx.stroke();
    }
    frameCost?.end(layerToken);
    layerToken = frameCost?.begin("lighting.layer.labels.side");
    fctx.fillStyle = "rgba(240,231,214,0.45)"; fctx.font = "16px sans-serif"; fctx.textBaseline = "middle";
    // ★2026-09-23 本人指示: 下手／上手を見るパネルでは高さを「6.0m」のような数字で
    //   出さない。目安の横線（案内）だけ残す。
    [2, 4, 6, 8].filter((m) => m <= d.H).forEach((m) => { const Y = B.y + B.h - m / d.H * B.h; fctx.strokeStyle = "rgba(239,231,214,0.07)"; fctx.beginPath(); fctx.moveTo(B.x, Y); fctx.lineTo(B.x + B.w, Y); fctx.stroke(); });
    fctx.fillText("床", B.x - 40, B.y + B.h);
    if(state.rig.simpleLighting?.presetId!=='round44')fctx.fillText("客席 ▶", side === "shimote" ? 30 : B.x + B.w + 20, B.y + 14); if(state.rig.simpleLighting?.presetId!=='round44')fctx.fillText("奥壁", side === "shimote" ? B.x + B.w + 20 : 30, B.y + 14);
    fctx.fillText(state.rig.simpleLighting?.presetId==='round44'?(window.GAMMA_LIGHT_UI_TEXT?.(side==='shimote'?'3 時側から見る':'9 時側から見る')||(side==='shimote'?'3 時側から見る':'9 時側から見る')):`${side === "shimote" ? "下手" : "上手"}側のスタンド・ブーム（舞台中央から見る）`, B.x + 10, B.y - 18);
    frameCost?.end(layerToken); layerToken = null;
    drawLasers(fctx, P, side); drawMirrorBalls(fctx, P, side);
    drawPiecesUp(fctx, P, B.w / d.D, { yawDeg: side === "shimote" ? -90 : 90 });
    // トラス（断面＝点）
    state.rig.trusses.forEach((t) => { if(t.axis==='depth'){const [a,b]=E.trussWorld(t,d).map(P);fctx.strokeStyle=state.selTruss===t.id?'#d3ac59':'rgba(156,130,63,0.75)';fctx.lineWidth=3;fctx.beginPath();fctx.moveTo(a.X,a.Y);fctx.lineTo(b.X,b.Y);fctx.stroke();return;} const q = P({ x: 0, y: t.v * d.D, z: t.h }); const sel = state.selTruss === t.id && state.mode === "place"; fctx.beginPath(); fctx.arc(q.X, q.Y, sel ? 10 : 7, 0, Math.PI * 2); fctx.fillStyle = sel ? "#d3ac59" : "rgba(156,130,63,0.75)"; fctx.fill(); fctx.fillStyle = "rgba(156,130,63,0.9)"; fctx.font = "14px sans-serif"; fctx.fillText(state.rig.simpleLighting?.presetId==='round44'?(window.GAMMA_LIGHT_UI_TEXT?.(t.label)||t.label):`奥から${E.trussRow(state.rig, t.id)}列目`, q.X + 12, q.Y - 14); });
    // 光線（この側の灯は濃く、他は薄く）
    const litSpotsSide = [];   // 作業灯を消す（ブラックアウト）用
    if (state.mode === "move") state.rig.fixtures.forEach((f) => { const l = lightOf(f.id); if (!visibleLight(f, l)) return; if (f.mount.type === "cyc" || (E.isLaser && E.isLaser(f))) return;   // 帯は側面図では出さない（アイコンだけ下の輪で示す）
      const lv = litFactorOf(f, l); const S = fixtureWorld(f), T = targetAt(f.id, state.play.t); if (!S || !T) return; const s0 = P(S), tp = P(T); const mine = f.mount.type === "side" && f.mount.side === side; const air = l.surface === "air"; const dim = !mine && !air;
      if (spatialLight(fctx, P, B.w / d.D, side, f, litSpotsSide)) return;
      if (showOn("beam")) { const be = beamEnd(l, S, T);
        const houseTarget = l.surface === "house" ? houseProjSide(P)(T) : null;
        const ray = houseTarget ? beamPastTarget(S, T, s0, houseTarget, front) : null;
        if (ray) be.world = ray.world;
        const e2 = ray ? ray.screen : P(be.world);
        const sp = drawBeam(fctx, s0, e2, { S, T: be.world }, colorOf(f, l), beamOf(f), dim, B.w / d.D, squashFor("side", be.surface || "air"), false, !be.surface, lv, renderLight(f, l), be.surface, P, frameOf(f, l));
        litSpotsSide.push({ fromX: s0.X, fromY: s0.Y, ...sp, lv });
        if (houseTarget) drawDirectionLine(fctx, s0, houseTarget, colorOf(f, l), lv, dim);
      }
      if (l.surface === "house" && isSel(f.id)) drawHandles(fctx, houseProjSide(P), l, f.id);
      if (air) {
        fctx.save(); fctx.setLineDash([5, 6]); fctx.strokeStyle = hexA(colorOf(f, l), dim ? 0.15 : 0.45); fctx.lineWidth = 2; fctx.beginPath(); fctx.moveTo(tp.X, tp.Y); fctx.lineTo(tp.X, B.y + B.h); fctx.stroke(); fctx.restore();
        fctx.strokeStyle = hexA(colorOf(f, l), dim ? 0.2 : 0.8); fctx.lineWidth = 3; fctx.beginPath(); fctx.moveTo(tp.X - 12, tp.Y - 12); fctx.lineTo(tp.X + 12, tp.Y + 12); fctx.moveTo(tp.X + 12, tp.Y - 12); fctx.lineTo(tp.X - 12, tp.Y + 12); fctx.stroke(); fctx.beginPath(); fctx.arc(tp.X, tp.Y, 16, 0, Math.PI * 2); fctx.stroke();
        const g = showOn("path") ? E.pathGuide(l, d) : null;
        if (g && g.kind === "line") { fctx.save(); fctx.setLineDash([8, 6]); fctx.strokeStyle = "rgba(223,100,51,0.7)"; fctx.lineWidth = 2; const a = P(g.a), b = P(g.b); fctx.beginPath(); fctx.moveTo(a.X, a.Y); fctx.lineTo(b.X, b.Y); fctx.stroke(); fctx.restore(); }
        if (g && g.kind === "loop" && g.plane === "sideVertical") { fctx.save(); fctx.setLineDash([8, 6]); fctx.strokeStyle = "rgba(223,100,51,0.7)"; fctx.lineWidth = 2; strokeLoop(fctx, P, g); fctx.restore(); }
        if (isSel(f.id)) drawHandles(fctx, P, l, f.id);
      }
    });
    // 灯体: この側のスタンド灯は床からの縦線＋印。他は小さく薄く
    state.rig.fixtures.forEach((f) => { const S = fixtureWorld(f); if (!S) return; const q = f.mount.type === "position" ? positionSectionProjector(P,sec.cv)(S) : P(S);
      if (f.mount.type === "side" && f.mount.side === side) { fctx.strokeStyle = "rgba(240,231,214,0.5)"; fctx.lineWidth = 3; fctx.beginPath(); fctx.moveTo(q.X, B.y + B.h); fctx.lineTo(q.X, q.Y); fctx.stroke(); fctx.beginPath(); fctx.moveTo(q.X - 14, B.y + B.h); fctx.lineTo(q.X + 14, B.y + B.h); fctx.stroke();
        drawFixtureMark(fctx, q.X, q.Y, "diamond", { fixture: f, sel: isSel(f.id), st: lightState(f.id), color: (lightOf(f.id) || {}).color, no: showOn("no") ? label(f.id) : "" });
        if (isSel(f.id) && state.mode === "place") { fctx.fillStyle = "#d3ac59"; fctx.font = "15px sans-serif"; fctx.fillText(`高さ ${metresText(f.mount.h)}・${f.mount.v < 0.4 ? "奥寄り" : f.mount.v > 0.6 ? "手前寄り" : "中ほど"}（ドラッグで奥行きと高さ）`, q.X + 22, q.Y - 26); } }
      else if (f.mount.type !== "side") {
        // 前明かりは舞台より手前（客席側）。側面図では手前端の外に一定距離で並べ、高さは実尺で描く
        const frontX = side === "shimote" ? B.x + B.w + FRONT_DX_SEC : B.x - FRONT_DX_SEC;
        fctx.globalAlpha = isSel(f.id) ? 1 : 0.35; drawFixtureMark(fctx, isFront(f) ? frontX : q.X, q.Y, markShapeOf(f), { fixture: f, sel: isSel(f.id), st: lightState(f.id), color: (lightOf(f.id) || {}).color, no: showOn("no") ? label(f.id) : "", moving: E.isMoving(f) }); fctx.globalAlpha = 1;
      } });
    drawBordersUp(fctx, P, d);
    if (state.mode === "move" && showOn("blackout")) { paintBlackout(fctx, front, litSpotsSide);
      drawPiecesUp(fctx, P, B.w / d.D, { yawDeg: side === "shimote" ? -90 : 90, relight: true }); }
    if (state.mode === "move" && showOn("blackout")) drawLasers(fctx, P, side, 0.35); drawMirrorBalls(fctx, P, side, 0.35);
    compositeSpatial(fctx, P, B.w / d.D, side);
    if (state.mode === "move") redrawFixtureInfoSection(fctx, P, B, side);
    if (state.mode === "move" && showOn("blackout")) drawBordersUp(fctx, P, d);
    // 予告
    const hv = state.hover;
    if (state.tool === "side" && hv && hv.canvas === side) { const q = { X: E.clamp(hv.X, B.x, B.x + B.w), Y: E.clamp(hv.Y, B.y, B.y + B.h) }; fctx.strokeStyle = "rgba(240,231,214,0.3)"; fctx.setLineDash([6, 6]); fctx.beginPath(); fctx.moveTo(q.X, B.y + B.h); fctx.lineTo(q.X, q.Y); fctx.stroke(); fctx.setLineDash([]); drawFixtureMark(fctx, q.X, q.Y, "diamond", { ghost: true }); fctx.fillStyle = "rgba(240,231,214,0.85)"; fctx.font = "16px sans-serif"; fctx.fillText(`${side === "shimote" ? "下手" : "上手"}の袖に立てる（クリック）`, q.X + 22, q.Y - 26); }
    if (!state.rig.fixtures.some((f) => f.mount.type === "side" && f.mount.side === side) && state.tool !== "side") { fctx.fillStyle = "rgba(240,231,214,0.45)"; fctx.font = "16px sans-serif"; fctx.fillText(`${side === "shimote" ? "下手" : "上手"}側にスタンド灯はまだありません。右の「SS（袖から横切って）」でこの図をクリックすると立てられます。`, B.x + 10, B.y + B.h / 2); }
    } finally { frameCost?.end(layerToken); frameCost?.end(frameCostToken); }
  }
  /* ---------- 描画: 正面図（3D・擬似パース） ----------
     舞台スケッチ本体の正面図と同じ式（rig-engine の makeFrontPerspProjector）で描く。
     床は奥から手前へ広がる台形、奥の壁はその上に立つ。高さも奥行きで縮む。 */
  // F1: one device-local bitmap, never a saved show field. Snapshot the exact
  // opaque static paint at the target backing resolution; do not rerasterize it
  // at a different scale. Lights, performers and border occlusion stay live.
  let simpleFrontSceneryCache = null;
  const simpleFrontContextProperties = ["fillStyle","strokeStyle","lineWidth","lineCap","lineJoin",
    "miterLimit","lineDashOffset","font","textAlign","textBaseline","direction","globalAlpha",
    "globalCompositeOperation","shadowBlur","shadowColor","shadowOffsetX","shadowOffsetY",
    "filter","imageSmoothingEnabled","imageSmoothingQuality","fontKerning","fontStretch",
    "fontVariantCaps","letterSpacing","wordSpacing","textRendering"];
  function paintSimpleFrontScenery(target, view, inputs, paint) {
    const cv = target.canvas, matrix = target.getTransform();
    const key = JSON.stringify([view.cacheKey,cv.width,cv.height,
      matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f,...inputs]);
    const cached = simpleFrontSceneryCache;
    const meter = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    if (view.cacheKey !== undefined && cached?.owner === view.cacheOwner && cached.key === key) {
      const token = meter?.begin("lighting.simple.scenery.reuse");
      try {
        target.save();
        try { target.setTransform(1,0,0,1,0,0); target.drawImage(cached.canvas,0,0); }
        finally { target.restore(); }
        // drawFrontVenue also leaves canvas styles for the next layer. Preserve
        // those effects on a hit, including its dash, without redoing the paths.
        for (const [name,value] of cached.styles) target[name] = value;
        target.setLineDash(cached.dash);
      } finally { meter?.end(token); }
      return;
    }
    const token = meter?.begin("lighting.simple.scenery.rebuild");
    try {
      simpleFrontSceneryCache = null; // a failing paint must not reuse an old image
      paint();
      if (view.cacheKey === undefined) return;
      const bitmap = cached?.canvas || document.createElement("canvas");
      bitmap.width = cv.width; bitmap.height = cv.height;
      const ctx = bitmap.getContext("2d");
      if (!ctx) return; // keep the freshly painted, correct direct result
      const snapshot = meter?.begin("lighting.simple.scenery.snapshot");
      try { ctx.drawImage(cv,0,0); } finally { meter?.end(snapshot); }
      simpleFrontSceneryCache = {owner:view.cacheOwner,key,canvas:bitmap,
        styles:simpleFrontContextProperties.filter(name => name in target).map(name => [name,target[name]]),
        dash:target.getLineDash()};
    } finally { meter?.end(token); }
  }
  function paintSimpleFixtureHint(canvas, id) {
    const fixture = fixtureById(id), source = fixture && fixtureWorld(fixture);
    const point = source && simpleFrontProject?.(source);
    if (!point || !Number.isFinite(point.X + point.Y)) return false;
    const w = 1000, h = 560, ctx = canvas.getContext("2d");
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const { X, Y } = point, pad = 16;
    const x = E.clamp(X, pad, w - pad), y = E.clamp(Y, pad, h - pad);
    const outside = X < 0 || X > w || Y < 0 || Y > h;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    if (outside) {
      ctx.rotate(Math.atan2(Y - y, X - x));
      ctx.moveTo(10, 0); ctx.lineTo(-5, -7); ctx.lineTo(-5, 7); ctx.closePath();
      ctx.fillStyle = "#efe7d6"; ctx.fill();
    } else ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.strokeStyle = "#0d0c0b"; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = "#d3ac59"; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    const name = window.GAMMA_LIGHT_UI_TEXT?.(fixture.name) || fixture.name;
    const text = [label(id), name].filter(Boolean).join(" · ");
    const font = "24px sans-serif";
    ctx.font = font;
    const width = ctx.measureText(text).width;
    const textX = E.clamp(x + (x > w / 2 ? -width - pad : pad), pad, Math.max(pad, w - width - pad));
    plateText(ctx, text, textX, E.clamp(y - 12, pad, h - 32), { font, lineH: 26 });
    return true;
  }
  function drawFront3D(sec, {simple=false, simpleSeat="rear", fixtureHintIds=[]} = {}) {
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.view.front3d", {canvas:sec.cv.id});
    let layerToken = frameCost?.begin("lighting.layer.static.front3d");
    try {
    const fctx = sec.ctx, cv = sec.cv, w = logicalWidth(cv), h = logicalHeight(cv);
    const B = secBox(cv, "front"), d = state.dims;
    if (B.w <= 2 || B.h <= 2) return;  // v0.3.98 integration: a collapsed figure (1px fallback box from fitBox) costs seconds per paint in WebKit and shows nothing
    // Simple preview uses its device-local audience seat, independently of the detail view.
    const seat = simple ? simpleSeat : state.frontSeats?.[state.seat] || state.seat;
    // B4/F-14: the host owns stagePoint/layout and the venue/wing painters.
    // Keep the light composite below intact; borrow only geometry and scenery.
    const sharedFront = simple && window.parent !== window
      ? window.parent.SHOSAI_STAGE_VIEW?.lightingFrontView?.({ width: w, height: h, seat, dims: d }) : null;
    let P = sharedFront ? sharedFront.project : simple ? E.makeFrontPerspProjector(d, B, seat) : secProj(sec);
    let L = sharedFront ? sharedFront.layout : E.frontPerspSetup(d, B, seat);
    if(simple && !sharedFront) {
      // Fit the stage and the whole rig, including unlit fixtures, so comparisons
      // keep one framing and front lights do not get cropped at the top.
      const raw=P,points=[];
      for(const x of [-d.W/2,d.W/2])for(const y of [0,d.D])for(const z of [0,d.H])points.push(raw({x,y,z}));
      for(const f of state.rig.fixtures){const S=fixtureWorld(f);if(S)points.push(raw(S));}
      const minX=Math.min(...points.map(p=>p.X)),maxX=Math.max(...points.map(p=>p.X));
      const minY=Math.min(...points.map(p=>p.Y)),maxY=Math.max(...points.map(p=>p.Y));
      const k=Math.min((w-64)/Math.max(1,maxX-minX),(h-64)/Math.max(1,maxY-minY));
      const tx=w/2-(minX+maxX)*k/2,ty=h/2-(minY+maxY)*k/2;
      P=point=>{const q=raw(point);return {...q,X:q.X*k+tx,Y:q.Y*k+ty};};
      L={...L,pxPerM:L.pxPerM*k,floorY:L.floorY*k+ty,bottomY:L.bottomY*k+ty,
        frontW:L.frontW*k,backW:L.backW*k,centerX:L.centerX*k+tx};
    }
    if (simple) simpleFrontProject = P;
    // Beam, haze and body share a single pose and aim at this frame's time.
    const rays = new Map();
    const rayFor = f => {
      if (!rays.has(f.id)) {
        const mount = fixtureWorld(f);
        const canopy = state.rig.simpleLighting?.presetId === "round44" && E.isCanopy(f, state.rig);
        const ceilingAim = f.fixedSetup?.path?.a;
        const T = canopy ? (ceilingAim ? E.pointWorld(ceilingAim, d) : null) : targetAt(f.id, state.play.t);
        const pose = fixtureBody3D(f, P, { aim: lightOf(f.id) || canopy ? T : undefined, poseOnly: true });
        rays.set(f.id, { S: pose?.lens || mount, T, mount, pose });
      }
      return rays.get(f.id);
    };
    const poseFor = f => rayFor(f).pose;
    const at = (u, v, hM) => P({ x: (u - 0.5) * d.W, y: v * d.D, z: hM || 0 });
    const bl = at(0, 0, 0), br = at(1, 0, 0), fl = at(0, 1, 0), fr = at(1, 1, 0);
    const paintScenery = () => {
      fctx.clearRect(0, 0, w, h); fctx.fillStyle = surface("#0d0c0b"); fctx.fillRect(0, 0, w, h);
      if(!sharedFront&&state.mode==="move"&&!showOn("blackout")){fctx.fillStyle=workSurface("wing",surface("#0d0c0b"));fctx.fillRect(0,B.y,w,B.h);}
      if (sharedFront) {
        const venueToken = frameCost?.begin("lighting.shared.venue");
        try { sharedFront.paintVenue(fctx); } finally { frameCost?.end(venueToken); }
      }
      else {
    fctx.fillStyle = workSurface("front", "rgba(255,255,255,0.05)"); fctx.beginPath();
    fctx.moveTo(bl.X, bl.Y); fctx.lineTo(br.X, br.Y); fctx.lineTo(fr.X, fr.Y); fctx.lineTo(fl.X, fl.Y); fctx.closePath(); fctx.fill();
    // 客席側の暗がり
    fctx.fillStyle = "rgba(156,130,63,0.05)"; fctx.fillRect(0, Math.min(fl.Y, fr.Y), w, h - Math.min(fl.Y, fr.Y));
    // 3D表示では寸法・グリッドを重ねず、舞台と照明の見え方だけを残す。
    // 奥の壁
    const tl = at(0, 0, d.H), tr = at(1, 0, d.H);
    fctx.fillStyle = workSurface("front", "rgba(255,255,255,0.03)"); fctx.beginPath();
    fctx.moveTo(bl.X, bl.Y); fctx.lineTo(br.X, br.Y); fctx.lineTo(tr.X, tr.Y); fctx.lineTo(tl.X, tl.Y); fctx.closePath(); fctx.fill();
    fctx.strokeStyle = "rgba(239,231,214,0.25)"; fctx.stroke();
      }
    };
    if (sharedFront) paintSimpleFrontScenery(fctx, sharedFront, [w,h,B.x,B.y,B.w,B.h,
      state.mode,showOn("blackout"),state.curtains,window.devicePixelRatio||1,
      surface("#0d0c0b"),workSurface("wing",surface("#0d0c0b"))], paintScenery);
    else paintScenery();
    frameCost?.end(layerToken); layerToken = null;
    drawFrontMasking(fctx, P);
    const litSpots3D = [];   // 作業灯を消す（ブラックアウト）用
    // Clip lighting only; the venue, normal performers and hover remain intact.
    const clipSimpleLight = () => {
      fctx.save();
      try { sharedFront?.clipLighting?.(fctx); } catch(error) { fctx.restore(); throw error; }
    };
    if(sharedFront) clipSimpleLight();
    try {
    drawCycWashes(fctx, P, d, litSpots3D);   // 壁の色。演者・セットより先に塗る
    drawLasers(fctx, P, "front3d"); drawMirrorBalls(fctx, P, "front3d");
    } finally { if(sharedFront) fctx.restore(); }
    // The shared work-light view follows drawStage: all light first, then
    // pieces (including scrims) in stage depth order. Keep blackout and the
    // standalone/detail paths below on their existing ordering.
    const sharedWorkLight = sharedFront && !showOn("blackout");
    const paintPieces = () => drawPiecesUp(fctx, P, L.pxPerM, { yawDeg: 0, zDropPerM: (L.bottomY - L.floorY) / d.D, stretchAt: (v) => 1 + L.seat.rise * v,
      ...(sharedFront ? { paintCurtain: (ctx, id) => sharedFront.paintCurtain(ctx, id) } : {}),
      ...(sharedWorkLight ? { orderPieces: sharedFront.orderPieces } : {}) });
    if (!sharedWorkLight) paintPieces();
    // 奥バトンは3Dの照明見え方には不要なので描かず、ほかのバトンも名称・高さは注記しない。
    if(!simple) state.rig.trusses.filter((t) => t.label !== "奥バトン").forEach((t) => { const [a,b] = E.trussWorld(t,d).map(p=>at(p.x/d.W+.5,p.y/d.D,p.z)); const sel = state.selTruss === t.id && state.mode === "place";
      fctx.strokeStyle = sel ? "#d3ac59" : "rgba(156,130,63,0.75)"; fctx.lineWidth = sel ? 5 : 3; fctx.beginPath(); fctx.moveTo(a.X, a.Y); fctx.lineTo(b.X, b.Y); fctx.stroke(); });
    // Light groups share the stage silhouette. No extra raster pass or
    // per-fixture clip; the cached venue outside it is never lit over.
    if(sharedFront) clipSimpleLight();
    try {
    // 光（ホリゾントライトの帯は上で先に塗ってある）
    if (state.mode === "move") state.rig.fixtures.forEach((f) => {
      const l = lightOf(f.id); if (!visibleLight(f, l)) return;
      if (f.mount.type === "cyc" || (E.isLaser && E.isLaser(f))) return;
      const lv = litFactorOf(f, l);
      const rayFromLens = rayFor(f), { S, T, mount } = rayFromLens;
      if (!S || !T || !(Math.hypot(T.x-S.x,T.y-S.y,T.z-S.z) > 1e-6)
          || ![S.x,S.y,S.z,T.x,T.y,T.z].every(Number.isFinite)) return;
      const s0 = P(S), dim = false;
      if (spatialLight(fctx, P, L.pxPerM, "front3d", f, litSpots3D, rayFromLens)) return;
      if (showOn("beam")) {
        /* 3Dでは床の潰れ方を式から出せる。奥行き1mで画面が縦に動く量 ÷ その奥行きでの横1m。
           これが床に落ちた丸の「縦／横」の比になる。壁と空中は客席に正対するので潰さない。 */
        /* 客席向きも3D正面図では柔らかい帯と中心線を描く。
           面のない狙い位置には、丸い発光・光だまりを置かない。 */
        if (l.surface === "house") {
          const aim = houseAimOnFront(T, d.D), e3 = P(aim);
          const ray = beamPastTarget(S, T, s0, e3, cv);
          const housePx = L.pxPerM * Math.max(0.05, e3.scale || 1);
          const sp = drawBeam(fctx, s0, ray.screen, { S, T: ray.world }, colorOf(f, l), beamOf(f), dim, housePx, [1, 1], false, true, lv, renderLight(f, l), null, P, frameOf(f, l));
          litSpots3D.push({ fromX: s0.X, fromY: s0.Y, ...sp, lv });
          const Rg = L.pxPerM * Math.max(0.05, s0.scale || 1) * (0.9 + 2.4 * lv) * glareMul(l);
          drawGlare(fctx, s0.X, s0.Y, Rg, colorOf(f, l), lv, dim); litSpots3D.push(glareHole(s0.X, s0.Y, Rg, lv));
          drawDirectionLine(fctx, s0, e3, colorOf(f, l), lv, dim);
          if (isSel(f.id)) drawHandles(fctx, houseHandleProj(P, mount, d.D), l, f.id);
          return;
        }
        const be = beamEnd(l, S, T);
        const e2 = P(be.world);
        const sq = be.surface === "floor"
          ? [1, Math.min(1, ((L.bottomY - L.floorY) / d.D) / (L.pxPerM * Math.max(0.05, e2.scale || 1)))]
          : squashFor("front", be.surface || "air");
        const sp = drawBeam(fctx, s0, e2, { S, T: be.world }, colorOf(f, l), beamOf(f), dim, L.pxPerM * Math.max(0.05, e2.scale || 1), sq, false, !be.surface, lv, renderLight(f, l), be.surface, P, frameOf(f, l));
        litSpots3D.push({ fromX: s0.X, fromY: s0.Y, ...sp, lv });
      }
      if (showOn("path")) { const g = E.pathGuide(l, d);
        if (g && g.kind === "line") { fctx.save(); fctx.setLineDash([8, 6]); fctx.strokeStyle = "rgba(223,100,51,0.7)"; fctx.lineWidth = 2; const a = P(g.a ? E.pointWorld(g.a, d) : mount), b = P(E.pointWorld(g.b, d)); fctx.beginPath(); fctx.moveTo(a.X, a.Y); fctx.lineTo(b.X, b.Y); fctx.stroke(); fctx.restore(); } }
      if (isSel(f.id) && (l.surface === "back" || l.surface === "air")) drawHandles(fctx, (pt) => P(pt), l, f.id);
    });
    } finally { if(sharedFront) fctx.restore(); }
    // The dark sheet still covers the whole view, like the stage tab. Only its
    // holes are clipped, so lights cannot brighten the audience or outer wings.
    if (state.mode === "move" && showOn("blackout")) {
      if(sharedFront) paintBlackout(fctx, cv, litSpots3D, sharedFront.clipLighting);
      else paintBlackout(fctx, cv, litSpots3D);
    }
    if(sharedFront) clipSimpleLight();
    try {
    if (state.mode === "move" && showOn("blackout")) {
      drawPiecesUp(fctx, P, L.pxPerM, { yawDeg: 0, zDropPerM: (L.bottomY - L.floorY) / d.D, stretchAt: (v) => 1 + L.seat.rise * v, relight: true,
        curtainVisible: sharedFront?.curtainVisible }); }
    if (state.mode === "move" && showOn("blackout")) drawLasers(fctx, P, "front3d", 0.35); drawMirrorBalls(fctx, P, "front3d", 0.35);
    compositeSpatial(fctx, P, L.pxPerM, "front3d", { zDropPerM: (L.bottomY - L.floorY) / d.D, stretchAt: (v) => 1 + L.seat.rise * v,
      ...(sharedFront ? { skipBorders: true, curtainVisible: sharedFront.curtainVisible } : {}) }, rayFor);
    } finally { if(sharedFront) fctx.restore(); }
    if (sharedWorkLight) paintPieces();
    if(simple && !sharedFront) drawBordersUp(fctx,P,d);
    if (showOn("fixtures")) redrawFixtureInfo3D(fctx, P, { hideFront: fctx.canvas === secF, poseFor });
    if(sharedFront) {
      const borderToken = frameCost?.begin("lighting.shared.border");
      try { sharedFront.paintBorder(fctx, { visible: showOn("border") }); }
      finally { frameCost?.end(borderToken); }
    }
    drawFrontMasking(fctx, P, true);
    if(simple && fixtureHintIds.length) {
      // Location aids belong to the preview, above light/masking layers. They
      // neither select fixtures in the editor nor change their actual light.
      const hinted = new Set(fixtureHintIds);
      const fixtures = state.rig.fixtures.filter(fixture => hinted.has(fixture.id));
      fixtures.sort((a,b) => (fixtureWorld(a)?.y || 0) - (fixtureWorld(b)?.y || 0));
      for(const fixture of fixtures) {
        const model = fixtureBody3D(fixture, P, { pose: poseFor(fixture) });
        if(model) paintFixtureBody3D(fctx, fixture, model, lightOf(fixture.id));
        else if(fixture.mount.type==='cyc') window.FIXTURE_BODY.outlineBar(fctx,cycFixtureBar(P,fixture));
      }
    }
    if(simple) return;
    fctx.fillStyle = "rgba(240,231,214,0.4)"; fctx.font = "15px sans-serif"; fctx.textBaseline = "top";
    fctx.fillText(`${L.seat.label}から見た形（舞台スケッチの正面図と同じ描き方）`, 8, h - 24);
    } finally { frameCost?.end(layerToken); frameCost?.end(frameCostToken); }
  }

  function draw() { return drawDetailFigures(false); }
  function drawDetailFigures(pendingOnly) {
    // Operations/Q changes still paint synchronously. Only resize notifications
    // may reuse a settled view; hidden/collapsed figures keep the latest request.
    if (!pendingOnly) detailCanvases.forEach(c => pendingDetailPaint.add(c));
    const visible = detailCanvases.filter(c => {
      if (detailCanvasVisible(c)) return true;
      pendingDetailPaint.add(c); return false;
    });
    const sections = activeSections().filter(sec => visible.includes(sec.cv));
    const canvases = visible.filter(c => c === plan || sections.some(sec => sec.cv === c));
    if (!canvases.some(c => pendingDetailPaint.has(c))) {
      // Fade completion owns playback cleanup even when no detail figure paints.
      // Keep the existing preview guard and manual/scene-change semantics.
      if (!playbackPreviewActive) lxFadeCue();
      return;
    }
    // PERF3: opt-in, test-owned meter; no clock reads or records by default.
    const frameCost = globalThis.__GAMMA_LIGHT_FRAME_COST__;
    const frameCostToken = frameCost?.begin("lighting.draw");
    try {
    if (playbackPreviewActive) return;
    const started = performance.now();
    // Start each paint from the stable backing transform. Zoom consumes no extra pixels.
    canvases.forEach(resizeDisplayBacking);
    drawCueOverride = lxFadeCue();
    fixtureLabelFrame = new Map();
    const previousRigFrame = pieceRigFrame, previousClipFrame = foregroundClipFrame;
    pieceRigFrame = new Map(); foregroundClipFrame = new Map();
    try {
      withTimelinePlaybackDraw(() => {
        if (canvases.includes(plan)) drawPlan();
        sections.forEach((sec) => (sec.kind === "front" ? (state.front3d ? drawFront3D(sec) : drawFront(sec)) : drawSide(sec)));
        paintFixtureLabels();
        // Number plates are queued; the front cloth must cover those as well.
        const frontSection = secOf("front");
        if (sections.includes(frontSection)) drawFrontMasking(frontSection.ctx, secProj(frontSection), true);
      });
      sections.forEach(drawSectionMarquee);
    } finally { drawCueOverride = null; fixtureLabelFrame = null; pieceRigFrame = previousRigFrame; foregroundClipFrame = previousClipFrame; }
    canvases.forEach(c => pendingDetailPaint.delete(c));
    const elapsed = performance.now() - started, runtime = state.runtime;
    runtime.drawMs = elapsed;
    runtime.averageMs = runtime.averageMs ? runtime.averageMs * 0.8 + elapsed * 0.2 : elapsed;
    renderRuntimeStatus();
    } finally { frameCost?.end(frameCostToken); }
  }

  /* A separate, read-only canvas. Borrow render inputs synchronously, never the draft
     cue/history/save state, and restore object identities even if drawing fails. */
  function playbackPreviewStatus() {
    if (playbackPreviewDrawing) return {ready:false,reason:"再生中の照明を描画中です"};
    if (state.play.on || lxFade || lxFollow) return {ready:false,reason:"照明編集内の再生・フェード・自動送りを止めてから確認してください"};
    if (state.drag)
      return {ready:false,reason:"編集中の操作を終えてから確認してください"};
    return {ready:true};
  }
  function setPlaybackPreviewActive(value) {
    if (value) {
      const status = playbackPreviewStatus();
      if (!status.ready) throw Error(status.reason);
    }
    playbackPreviewActive = Boolean(value);
  }
  function paintPlaybackPreview(canvas, input) {
    const status = playbackPreviewStatus();
    if (!playbackPreviewActive || !status.ready) throw Error(status.reason || "表示専用プレビューを開いてください");
    const design = input?.design, dims = design?.stage;
    if (!canvas || canvas.width !== 1000 || canvas.height !== 560 || typeof canvas.getContext !== "function"
      || !dims || !["W","D","H"].every(key => Number.isFinite(dims[key]) && dims[key] > 0)
      || !Array.isArray(design.rig?.fixtures) || !Array.isArray(design.rig?.trusses)
      || !input.cue?.lights || !Array.isArray(input.cue.groups)
      || !Array.isArray(input.pieces) || !Number.isFinite(input.tMs) || input.tMs < 0
      || !design.scenes?.some(row => row.id === input.sceneId))
      throw Error("再生中の照明データを確認できません");
    for (const piece of input.pieces) {
      if (!piece || !["performer","set","curtain"].includes(piece.kind)
        || !["u","v","hM","base"].every(key => Number.isFinite(piece[key])))
        throw Error("再生中の配置を確認できません");
      const pose = piece.performancePose;
      if (pose && (!pose.joints || !["wide","face"].every(key => Array.isArray(pose[key]) && pose[key].length === 3 && [0,1,2].every(i => Number.isFinite(pose[key][i])))
        || !Object.keys(window.STAGE_FIGURE.BASE_JOINTS).every(key => Array.isArray(pose.joints[key]) && pose.joints[key].length === 3 && [0,1,2].every(i => Number.isFinite(pose.joints[key][i])))))
        throw Error("再生中の姿勢を確認できません");
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("表示専用プレビューを描画できません");
    const keys = ["dims","rig","curtains","levelCurve","venueMask","play","mode","show","sel",
      "selTruss","selEquipment","solo","drag","front3d","slpStepPreview","dim"];
    const before = keys.map(key => [key, Object.hasOwn(state,key), state[key]]);
    const previous = {cue:drawCueOverride,pieces:playbackPreviewPieces,quick:spatialQuick};
    const started = performance.now();
    let contextSaved = false;
    playbackPreviewDrawing = true;
    try {
      ctx.save();contextSaved = true;
      Object.assign(state, {dims,rig:design.rig,curtains:design.curtains || {borderDrop:1.4,borderAhead:.04,pros:true,prosH:6.2,legU:.08,perBorder:{}},
        levelCurve:design.levelCurve || null,venueMask:input.venueMask || null,
        play:{on:Boolean(input.running),t:input.tMs,last:0,raf:0},mode:"move",
        show:{beam:true,blackout:true,performers:true,setpieces:true,showcurtains:true,
          border:false,legs:true,fixtures:false,path:false,no:false,names:false},
        sel:new Set(),selTruss:null,selEquipment:null,solo:false,drag:null,front3d:true,slpStepPreview:null,dim:100});
      drawCueOverride = input.cue; playbackPreviewPieces = input.pieces; spatialQuick = Boolean(input.running);
      drawFront({cv:canvas,ctx,kind:"front"},{simple:true});
      return {ms:performance.now()-started,sceneId:input.sceneId,tMs:input.tMs,canvas:"gamma-light-playback-canvas"};
    } finally {
      for (const [key,had,value] of before) { if (had) state[key]=value; else delete state[key]; }
      drawCueOverride=previous.cue;playbackPreviewPieces=previous.pieces;spatialQuick=previous.quick;
      playbackPreviewDrawing=false;if(contextSaved)ctx.restore();
    }
  }

  /* 掴んで動かしている間、入力が届くたびに全部の図を描き直していた。
     表示が更新されるのは毎秒60回だが、ポインタの知らせはそれより細かく届くことがあり、
     同じ1フレームの中で2回以上描くことになる（2026-09-16 実測: 70灯・全点灯で draw() 1回 5.8〜12.4ms）。
     ★状態の更新は今までどおりその場で行い、「描くこと」だけを次の表示の機会へ1回にまとめる。
     ★掴んでいる指を離したときは待たせない（flushDraw）。最後の1枚が古いままにならないようにする。 */
  let pendingDrawRaf = 0;
  let pendingInspector = false;

  function requestDraw(options) {
    if (options && options.inspector) pendingInspector = true;
    if (pendingDrawRaf) return;
    pendingDrawRaf = requestAnimationFrame(() => {
      pendingDrawRaf = 0;
      const inspector = pendingInspector;
      pendingInspector = false;
      draw();
      if (inspector) renderInspector();
    });
  }

  function flushDraw() {
    if (pendingDrawRaf) { cancelAnimationFrame(pendingDrawRaf); pendingDrawRaf = 0; }
    const inspector = pendingInspector;
    pendingInspector = false;
    draw();
    if (inspector) renderInspector();
  }

  /* 予約だけ取り消す。このあと別の道（renderAll など）で必ず描く場合に使う */
  function cancelPendingDraw() {
    if (pendingDrawRaf) { cancelAnimationFrame(pendingDrawRaf); pendingDrawRaf = 0; }
    pendingInspector = false;
  }

  /* ---------- 当たり判定 ---------- */
  const pointSegmentDistance = (p, a, b) => {
    const dx = b.X - a.X, dy = b.Y - a.Y, den = dx * dx + dy * dy || 1;
    const t = E.clamp(((p.X - a.X) * dx + (p.Y - a.Y) * dy) / den, 0, 1);
    return Math.hypot(p.X - (a.X + dx * t), p.Y - (a.Y + dy * t));
  };
  // 灯体の平面図上の画面座標。当たり判定と範囲選択（マーキー）の両方で使う共通の式。
  function fixturePlanXY(f, P, B) { const S = fixtureWorld(f); if (!S) return null; const p = f.mount.type === "position" ? positionPlanProjector(P,B)(S) : P(S); const X = f.mount.type === "side" ? (f.mount.side === "shimote" ? B.x - SIDE_DX : B.x + B.w + SIDE_DX) : p.X; const Y = isFront(f) ? B.y + B.h + FRONT_DY : p.Y; return { X, Y }; }
  function fixtureSectionXY(f, sec, P, B) {
    const S = fixtureWorld(f); if (!S) return null;
    const p = P(S);
    if (sec.kind === "front") return { X: p.X, Y: isFront(f) ? Math.max(38, p.Y) : p.Y };
    if (f.mount.type === "position")return p;
    if (f.mount.type === "side") return f.mount.side === sec.kind ? p : null;
    const frontX = sec.kind === "shimote" ? B.x + B.w + FRONT_DX_SEC : B.x - FRONT_DX_SEC;
    return { X: isFront(f) ? frontX : p.X, Y: p.Y };
  }
  function startSectionMarquee(ev, pt, sec) {
    state.drag = { kind: "marquee", sec, x0: pt.X, y0: pt.Y, x1: pt.X, y1: pt.Y, base: new Set(state.sel), additive: ev.shiftKey, moved: false };
    if (!ev.shiftKey) state.sel.clear();
    state.aimMirror = null;
    renderAll();
  }
  function drawSectionMarquee(sec) {
    const dg = state.drag;
    if (!dg || dg.kind !== "marquee" || dg.sec !== sec || !dg.moved) return;
    const x = Math.min(dg.x0, dg.x1), y = Math.min(dg.y0, dg.y1), mw = Math.abs(dg.x1 - dg.x0), mh = Math.abs(dg.y1 - dg.y0);
    const ctx = sec.ctx; ctx.save(); ctx.fillStyle = "rgba(211,172,89,0.12)"; ctx.strokeStyle = "rgba(211,172,89,0.85)"; ctx.lineWidth = 1.5; ctx.setLineDash([7, 5]);
    ctx.fillRect(x, y, mw, mh); ctx.strokeRect(x, y, mw, mh); ctx.restore();
  }
  function hitFixturePlan(pt) { const tagged=fixtureLabelAt(plan,pt);if(tagged)return fixtureById(tagged.id); const P = planProj(), B = planBox(); let best = null; state.rig.fixtures.forEach((f) => { const xy = fixturePlanXY(f, P, B); if (!xy) return; if (f.mount.type === "cyc") { const bar = cycFixtureBar(P, f); if (pointSegmentDistance(pt, bar.a, bar.b) < 18) best = f; } else if (Math.hypot(pt.X - xy.X, pt.Y - xy.Y) < 22) best = f; }); return best; }
  function hitFixtureSec(sec, pt) {
    const tagged=fixtureLabelAt(sec.cv,pt);if(tagged)return fixtureById(tagged.id);
    const P = secProj(sec); let best = null;
    const fixtures = sec.kind === "front" && state.front3d
      ? [...state.rig.fixtures].sort((a,b) => (fixtureWorld(a)?.y || 0) - (fixtureWorld(b)?.y || 0)) : state.rig.fixtures;
    fixtures.forEach((f) => {
      if (sec.kind === "front" && isFront(f)) return;
      if (sec.kind !== "front" && !(f.mount.type === "side" && f.mount.side === sec.kind) && f.mount.type !== "position" && state.rig.simpleLighting?.presetId!=="round44") return;
      const S = fixtureWorld(f); if (!S) return;
      if (sec.kind === "front" && state.front3d) {
        const model = fixtureBody3D(f, P);
        if (model) {
          const b = model.bounds, dx = Math.max(8, (88 - (b.right-b.left))/2), dy = Math.max(8, (88-(b.bottom-b.top))/2);
          if (pt.X >= b.left-dx && pt.X <= b.right+dx && pt.Y >= b.top-dy && pt.Y <= b.bottom+dy) best=f;
          return;
        }
      }
      if (sec.kind === "front" && f.mount.type === "cyc") {
        const bar = cycFixtureBar(P,f); if (pointSegmentDistance(pt,bar.a,bar.b)<18) best=f;
      } else {
        const p = f.mount.type === "position" ? positionSectionProjector(P,sec.cv)(S) : P(S);
        if (Math.hypot(pt.X-p.X,pt.Y-p.Y)<22) best=f;
      }
    });
    return best;
  }
  function hitTrussPlan(pt) { const B = planBox(),P=planProj(); return state.rig.trusses.find((t) => t.axis||t.span ? pointSegmentDistance(pt,...E.trussWorld(t,state.dims).map(P))<14 : Math.abs(pt.Y - (B.y + t.v * B.h)) < 14 && pt.X > B.x - 30 && pt.X < B.x + B.w + 30) || null; }
  function hitTrussSection(sec, pt) {
    const P = secProj(sec), d = state.dims;
    if (sec.kind === "front") return state.rig.trusses.find((t) => {
      const [a,b] = E.trussWorld(t,d).map(P);
      return pointSegmentDistance(pt, a, b) < 14;
    }) || null;
    return state.rig.trusses.find((t) => {
      if(t.axis==='depth')return pointSegmentDistance(pt,...E.trussWorld(t,d).map(P))<14;
      const q = P({ x: 0, y: t.v * d.D, z: t.h });
      return Math.hypot(pt.X - q.X, pt.Y - q.Y) < 18;
    }) || null;
  }
  // 円の半径ハンドルの世界座標。面ごとに「その面が本当の円として見える図」の軸へオフセットする
  // （水平＝平面図でu方向、正面に垂直＝正面図でu方向、側面に垂直＝側面図でv方向）
  function circleRadiusWorld(c, r, plane, d, tilt) {
    const cw = E.pointWorld(c, d), o = E.planeVec(plane, r, 0, tilt);
    return { x: cw.x + o.dx, y: cw.y + o.dy, z: cw.z + o.dz };
  }
  // 返すのは handle（"a"|"b"|"c"|"r"）。drag の kind（"handle"）と別名にしておかないと、
  // 展開（...hh）で kind が上書きされて掴めても動かない（2026-09-11 修正）。
  /* 掴めるハンドルを探す（平面図=floor/air・正面図=back/air・側面図=air）。
     選択中のどの灯でも掴める。複数選んでいるときは、最後に描かれた灯（手前）から順に見る。 */
  function hitHandle(pt, P, allowedSurfaces, projFor) {
    const ids = [...state.sel]; const d = state.dims;
    const pr = (fid) => (projFor ? projFor(fid) : P);
    const near = (pt3, fid) => { const q = pr(fid)(E.pointWorld(pt3, d)); return Math.hypot(pt.X - q.X, pt.Y - q.Y) < 18; };
    for (let i = ids.length - 1; i >= 0; i--) {
      const fid = ids[i], l = lightOf(fid);
      if (!isLit(l) || !allowedSurfaces.includes(l.surface)) continue;
      const p = l.path || {};
      if (p.kind === "line") { if (near(p.a, fid)) return { fid, handle: "a" }; if (near(p.b, fid)) return { fid, handle: "b" }; }
      else if (p.kind === "circle" || p.kind === "eight") { const rq = pr(fid)(circleRadiusWorld(p.c, p.r, p.plane, d, p.tilt)); if (Math.hypot(pt.X - rq.X, pt.Y - rq.Y) < 18) return { fid, handle: "r" }; if (near(p.c, fid)) return { fid, handle: "c" }; }
      else if (p.kind === "poly" && Array.isArray(p.points)) { for (let k = 0; k < p.points.length; k++) if (near(p.points[k], fid)) return { fid, handle: `p${k}` }; }
      else if (near(p.a || E.newPoint(), fid)) return { fid, handle: "a" };
    }
    return null;
  }
  /* 断面図で使う灯ごとの投影。客席内の奥行きだけ正面図の舞台前へ畳む。 */
  const secHandleProj = (P, kind) => (fid) => {
    const l = lightOf(fid); if (!l || l.surface !== "house" || kind !== "front") return P;
    const f = fixtureById(fid); const S = f && fixtureWorld(f);
    return S ? houseHandleProj(P, S, state.dims.D) : P;
  };

  /* 掴んだハンドルと一緒に動かす、ほかの選択中の灯のハンドルを集める。
     照射位置左右反転モード中は掴んだ灯だけを直接更新し、鏡映した軌道を相手へ渡す。
     動かし方は<b>差分</b>——掴んだ点が動いたぶんだけ、相手も動かす。
       ・同じ点を共有している灯（「そろえて振る」のA・B）は、同じ点のまま一緒に動く。
       ・灯ごとに違う点を持つ灯（「まわす」の円の中心、「扇に開く」の外側の端）は、
         <b>並びを保ったまま</b>まとめて動く（2026-09-12 本人要望）。
     相手のハンドルは「同じ位置にあるもの」を優先し、無ければ同じ名前のものを使う。
     位置を先に見るのは、「交差する」でA・Bが1本おきに入れ替わっているため。 */
  const samePoint = (p, q) => Boolean(p) && Boolean(q)
    && Math.abs(E.finite(p.u, 0) - E.finite(q.u, 0)) < 0.004
    && Math.abs(E.finite(p.v, 0) - E.finite(q.v, 0)) < 0.006
    && Math.abs(E.finite(p.hM, 0) - E.finite(q.hM, 0)) < 0.05;
  const pathPoint = (p, name) => (name === "c" ? p.c : (/^p\d+$/.test(String(name)) && Array.isArray(p.points)) ? p.points[Number(String(name).slice(1))] : p[name] || p.a);
  function handleTargets(hh) {
    const src = lightOf(hh.fid); const sp = src && src.path; if (!sp) return [];
    const grabbed = hh.handle === "r" ? null : pathPoint(sp, hh.handle);
    const out = [];
    const aimPair = aimMirrorActive();
    const selectedIds = aimPair ? [hh.fid] : [...state.sel];
    selectedIds.forEach((fid) => {
      const l = lightOf(fid); const p = l && l.path; if (!p || !isLit(l)) return;
      if (hh.handle === "r") { if (p.kind === "circle" || p.kind === "eight") out.push({ fid, handle: "r", r0: p.r }); return; }
      if (l.surface !== src.surface) return;          // 当てる場所が違う灯は巻き込まない
      let name = null;
      if (p.kind === "circle" || p.kind === "eight") name = "c";
      else if (p.kind === "line") name = samePoint(p.a, grabbed) ? "a" : samePoint(p.b, grabbed) ? "b" : (hh.handle === "a" || hh.handle === "b" ? hh.handle : null);
      else if (p.kind === "poly") name = /^p\d+$/.test(String(hh.handle)) && pathPoint(p, hh.handle) ? hh.handle : null;
      else name = "a";
      const pt = name && pathPoint(p, name); if (!pt) return;
      out.push({ fid, handle: name, u0: E.finite(pt.u, 0), v0: E.finite(pt.v, 0), h0: E.finite(pt.hM, 0), ahead0: E.finite(pt.aheadM,6) });
    });
    return out;
  }
  /* ハンドルを掴んだ時点で、サーチライトのつまみとの結び付きを切る。
     切らないと、手で動かした軌道を次のつまみ操作が丸ごと上書きしてしまう。 */
  function startHandleDrag(hh, axis, sec) {
    if (state.play.on) stop("調整するため再生を止めました");
    const src = lightOf(hh.fid); const sp = src && src.path;
    const g = hh.handle === "r" ? null : pathPoint(sp || {}, hh.handle);
    const targets = handleTargets(hh);
    if (targets.length > 1) state.slLive = "";
    state.drag = {
      kind: "handle", axis, sec, ...hh, targets, before: snapshot(),
      g0: g ? { u: E.finite(g.u, 0), v: E.finite(g.v, 0), hM: E.finite(g.hM, 0), aheadM: E.finite(g.aheadM,6) } : null,
      r0: hh.handle === "r" && sp ? sp.r : 0,
    };
    if (targets.length > 1) renderInspector();
  }

  let fixtureMenu = null;
  function closeFixtureMenu() { if (fixtureMenu) fixtureMenu.remove(); fixtureMenu = null; }
  function openFixtureMenu(ev, fixture) {
    if (!fixture) return;
    ev.preventDefault(); closeFixtureMenu();
    state.sel = new Set([fixture.id]); state.selEquipment = null; state.aimMirror = null;
    state.tool = null;
    renderAll();
    const returnFocus = ev.currentTarget;
    const menu = document.createElement("div");
    menu.className = "fixture-context-menu"; menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", label(fixture.id));
    const actions = state.mode === "place"
      ? [["コピー（複製）", duplicateSelected], ["削除", removeSelected]]
      : [[state.solo ? "ソロを解除" : "ソロ", () => { state.solo = !state.solo; renderAll(); }],
         [lightState(fixture.id) === "off" ? "オン" : "オフ", () => toggleLightOf(fixture)],
         ["リセット（はじめに戻す）", () => resetCueLights([fixture.id], "default")]];
    actions.forEach(([name, run]) => {
      const button = document.createElement("button"); button.type = "button";
      button.setAttribute("role", "menuitem"); button.textContent = name;
      button.onclick = () => { closeFixtureMenu(); run(); };
      menu.append(button);
    });
    document.body.append(menu); fixtureMenu = menu;
    menu.style.left = `${Math.max(4, Math.min(ev.clientX, innerWidth - menu.offsetWidth - 4))}px`;
    menu.style.top = `${Math.max(4, Math.min(ev.clientY, innerHeight - menu.offsetHeight - 4))}px`;
    menu.querySelector("button").focus({ preventScroll: true });
    menu.addEventListener("keydown", e => {
      const items = [...menu.querySelectorAll("button")], i = items.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeFixtureMenu(); returnFocus?.focus?.({preventScroll:true}); }
      else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
        e.preventDefault(); items[e.key === "Home" ? 0 : e.key === "End" ? items.length-1 : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus({preventScroll:true});
      }
    });
  }
  document.addEventListener("pointerdown", e => { if (fixtureMenu && !fixtureMenu.contains(e.target)) closeFixtureMenu(); }, true);
  window.addEventListener("blur", closeFixtureMenu);
  window.addEventListener("resize", closeFixtureMenu);
  $("list").addEventListener("contextmenu", e => { const row = e.target.closest("[data-fixture-id]"); if (row) openFixtureMenu(e, fixtureById(row.dataset.fixtureId)); });
  plan.addEventListener("contextmenu", e => openFixtureMenu(e, hitFixturePlan(canvasPoint(plan, e))));
  SECS.forEach(sec => sec.cv.addEventListener("contextmenu", e => openFixtureMenu(e, hitFixtureSec(sec, canvasPoint(sec.cv, e)))));

  /* ---------- ポインタ操作: 平面図 ---------- */
  plan.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    const pt = canvasPoint(plan, ev); const B = planBox(); try { plan.setPointerCapture(ev.pointerId); } catch (_) { /* 合成イベント等 */ } plan.focus && plan.focus();
    if (state.tool === "border" || state.tool === "pros" || state.tool === "legs") return;
    if (state.tool === "truss") { addTruss(snapV(E.clamp((pt.Y - B.y) / B.h, 0, 1))); return; }   // addTruss内で灯体配置モードへ移る
    if (state.tool === "fixture") { const t = E.trussById(state.rig, state.selTruss); if (!t) return; const depth=t.axis==="depth",X=depth?B.x+t.u*B.w:pt.X,Y=depth?pt.Y:B.y+t.v*B.h; if ((depth?Math.abs(pt.X-X):Math.abs(pt.Y-Y))<60 && inBox({X,Y},B)) { addFixture({ type: "truss", trussId: t.id, u: depth?snapV((pt.Y-B.y)/B.h):snapU((pt.X - B.x) / B.w) }); toast(`${label([...state.sel][0])}を奥から${E.trussRow(state.rig, t.id)}列目に置きました`, "元に戻す", undo); } return; }
    if (state.tool === "floor") { if (inBox(pt, B)) { addFixture({ type: "floor", u: snapU((pt.X - B.x) / B.w), v: snapV((pt.Y - B.y) / B.h) }); toast(`${label([...state.sel][0])}を床に置きました`, "元に戻す", undo); } return; }
    if (state.tool === "side") { const side = pt.X < B.x ? "shimote" : pt.X > B.x + B.w ? "kamite" : null; if (side) { addFixture({ type: "side", side, v: snapV(E.clamp((pt.Y - B.y) / B.h, 0, 1)), h: 2 }); toast(`${label([...state.sel][0])}を${side === "shimote" ? "下手" : "上手"}の袖に立てました`, "元に戻す", undo); } return; }
    if (state.tool === "front") {
      if (pt.Y > B.y + B.h) { addFixture({ type: "front", u: snapU(E.clamp((pt.X - B.x) / B.w, 0, 1)), ahead: 5, h: 7 }, "fixed"); toast(`${label([...state.sel][0])}を前明かりに置きました（舞台前から約5.0m・高さ約7.0m）`, "元に戻す", undo); }
      else toast("舞台より手前（客席側の帯）をクリックしてください");
      return;
    }
    // A selected aim point owns its drag even when a displaced number plate
    // overlaps it in a compact/zoomed figure. Label browsing is the fallback.
    if (state.mode === "move" && !state.tool) { const hh = hitHandle(pt, houseProjPlan(planProj(), B), ["floor", "air", "house"]); if (hh) { startHandleDrag(hh, "uv"); return; } }
    if (selectFixtureLabel(plan,pt,ev)) return;
    // 選択モード
    const f = hitFixturePlan(pt);
    if (f) {
      state.selEquipment = null;
      let selectionChanged = false;
      if (ev.shiftKey) { state.sel.has(f.id) ? state.sel.delete(f.id) : state.sel.add(f.id); selectionChanged = true; }
      else if (!state.sel.has(f.id)) { state.sel = new Set([f.id]); selectionChanged = true; }
      if (selectionChanged) state.aimMirror = null;
      state.selTruss = f.mount.type === "truss" ? f.mount.trussId : state.selTruss;
      if (state.mode === "place" && !ev.shiftKey) state.drag = { kind: "fixture", fid: f.id, before: snapshot(), moved: false, startU: f.mount.u, startV: f.mount.v, X0: pt.X, Y0: pt.Y };
      renderFigureFixtureSelection(f.id); return;
    }
    if (state.mode === "place") { const t = hitTrussPlan(pt); if (t) { state.selTruss = t.id; state.sel.clear(); state.selEquipment = null; state.drag = { kind: "truss", tid: t.id, before: snapshot(), moved: false }; renderAll(); return; } }
    /* 何も掴まなかった＝ドラッグで囲んで複数選ぶ（マーキー選択。2026-09-13 本人要望「範囲選択」）。
       非Shiftはここで先に選択を空にしておく——ただドラッグせずクリックだけした場合も
       「選択を外す」として従来どおり働く。Shiftはいまの選択に足していく。 */
    state.drag = { kind: "marquee", x0: pt.X, y0: pt.Y, x1: pt.X, y1: pt.Y, base: new Set(state.sel), moved: false };
    if (!ev.shiftKey) state.sel.clear();
    state.aimMirror = null; state.selEquipment = null;
    renderAll();
  });
  plan.addEventListener("pointermove", (ev) => {
    const pt = canvasPoint(plan, ev); const B = planBox(); state.hover = { canvas: "plan", ...pt };
    if (!state.drag) hoverFixtureLabel(plan,pt,()=>hitFixturePlan(pt));
    const dg = state.drag;
    if (dg && dg.kind === "fixture") { const f = fixtureById(dg.fid); if (f) { const u = snapU(E.clamp((pt.X - B.x) / B.w, 0, 1)), v = snapV(E.clamp((pt.Y - B.y) / B.h, 0, 1)); if(f.mount.type === "position")f.mount.t=window.GAMMA_LIGHT_MODEL.positionLayout.nearestT(state.rig,f.mount,state.dims,positionPlanProjector(planProj(),B),pt); else if (f.mount.type === "cyc") { /* 中央固定。動かさない */ } else if (f.mount.type === "truss") f.mount.u = E.trussById(state.rig,f.mount.trussId)?.axis==="depth" ? v : u; else if (f.mount.type === "floor" || f.mount.type === "legacy-panel") { f.mount.u = u; f.mount.v = v; } else f.mount.v = v; dg.moved = true; } }
    else if (dg && dg.kind === "truss") { const t = E.trussById(state.rig, dg.tid); if (t) { if(t.axis==="depth")t.u=snapU(E.clamp((pt.X-B.x)/B.w,0,1));else t.v = snapV(E.clamp((pt.Y - B.y) / B.h, 0, 1)); dg.moved = true; } }
    else if (dg && dg.kind === "handle") { dg.lock = ev.shiftKey; const uv = E.planToUV(state.dims, B, pt.X, pt.Y); applyHandleDrag(dg, { u: snapU(uv.u), v: snapV(uv.v), aheadM: distanceMetric ? ((pt.Y-B.y)/B.h-1)*state.dims.D : undefined }, dg.axis); }
    else if (dg && dg.kind === "marquee") {
      dg.x1 = pt.X; dg.y1 = pt.Y;
      if (!dg.moved && Math.hypot(dg.x1 - dg.x0, dg.y1 - dg.y0) > 4) dg.moved = true;
      if (dg.moved) {
        const P = planProj();
        const lo = { X: Math.min(dg.x0, dg.x1), Y: Math.min(dg.y0, dg.y1) };
        const hi = { X: Math.max(dg.x0, dg.x1), Y: Math.max(dg.y0, dg.y1) };
        const inside = state.rig.fixtures.filter((f) => { const xy = fixturePlanXY(f, P, B); return xy && xy.X >= lo.X && xy.X <= hi.X && xy.Y >= lo.Y && xy.Y <= hi.Y; });
        state.sel = new Set([...dg.base, ...inside.map((f) => f.id)]);
      }
    }
    if (dg) requestDraw({ inspector: dg.kind !== "handle" }); else requestDraw();
  });
  function cancelDrag() {
    const dg = state.drag; if (!dg) return;
    state.drag = null;
    cancelPendingDraw();
    // Selection is view state: a marquee has no content snapshot or undo entry.
    if (dg.kind === "marquee") { state.sel = new Set(dg.base); renderAll(); }
    else if (detailPreview) window.GAMMA_SIMPLE_LIGHT_UI.resetDetail();
    else if (dg.before && typeof dg.before === "object") { restore(dg.before); refreshApplyState(); }
    else renderAll();
  }
  const endDrag = (event) => {
    if (event?.type === "pointercancel") { cancelDrag(); return; }
    const dg = state.drag; if (!dg) return; state.drag = null;
    cancelPendingDraw();                 // このあと renderAll が最新の姿で描き直す
    if (dg.kind === "marquee") { renderAll(); return; }   // 範囲選択は元に戻す対象にしない（選択はundo外）
    if (detailPreview) { commitDetailPreview(); return; }
    if (dg.moved && !sameSnapshot(snapshot(), dg.before)) { syncFixedSetupEdits(); lxSyncEditing(); pushHistory(dg.before); state.future.length = 0; state.dirty = true; baseline = snapshot(); } renderAll();
  };
  plan.addEventListener("pointerup", endDrag); plan.addEventListener("pointercancel", endDrag);
  plan.addEventListener("pointerleave", () => { state.hover = null; fixtureLabelHover = null; plan.title=""; draw(); });
  /* 平面図の狙い点（赤い丸）の上でホイール／トラックパッドを回すと、その灯の広がりが変わる
     （2026-09-13 本人要望「ドラッグで移動、スクロールで広がりをコントロール」）。
     下へ回すと広がり、上へ回すと絞る。ドラッグと同じく、同じ当てる場所の選択灯にまとめて効く。
     ムービングはシーンの値（light.beamDeg）、固定灯は仕込みの値（fixture.beamDeg）へ入る。
     連続した操作は1回の「元に戻す」にまとめる（手が止まって0.4秒後に確定）。 */
  let wheelTimer = 0;
  plan.addEventListener("wheel", (ev) => {
    if (state.mode !== "move" || state.drag) return;
    const pt = canvasPoint(plan, ev);
    const hh = hitHandle(pt, houseProjPlan(planProj(), planBox()), ["floor", "air", "house"]);
    if (!hh || hh.handle === "r") return;
    if (window.GAMMA_LIGHT_EDITOR?.editLx() === false) return;
    ev.preventDefault();
    if (state.play.on) stop("調整するため再生を止めました");
    const step = ev.deltaMode === 1 ? Math.sign(ev.deltaY) * 2 : (E.clamp(Math.round(ev.deltaY / 12), -4, 4) || Math.sign(ev.deltaY));
    if (!step) return;
    const ids = [...new Set([hh.fid, ...handleTargets(hh).map((h) => h.fid)])];
    let shown = null, limited = 0, limit = "";
    ids.forEach((fid) => {
      const f = fixtureById(fid), l = lightOf(fid); if (!f || !l) return;
      const now = E.beamDegOf(f, l), rg = beamRangeFor(f, now);
      const input = Math.round(now + step);
      const next = E.clamp(input, rg.min, rg.max);
      if (E.isMoving(f)) l.beamDeg = next; else f.beamDeg = next;
      if (fid === hh.fid) shown = next;
      if (step > 0 && input >= rg.max) {
        limited++;
        limit = beamLimitText(input, next);
      }
    });
    state.spreadHint = { deg: shown, X: pt.X, Y: pt.Y, limit: ids.length > 1 && limited ? `上限に達した灯体 ${limited}台` : limit };
    draw();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { wheelTimer = 0; state.spreadHint = null; commit(`${ids.length > 1 ? `${ids.length}灯` : label(hh.fid)}の広がりを${shown}°にしました`); }, 400);
  }, { passive: false });
  /* 図の灯体をダブルクリックでオン／オフ（2026-09-11 本人要望）。
     配置のページで押したときは、灯体情報のページへ移って点ける。 */
  function toggleLightOf(f) {
    if (!f) return;
    const selected = state.sel.has(f.id) ? [...state.sel].filter((id) => fixtureById(id)) : [];
    if (selected.length > 1) {
      const allOn = selected.every((id) => isLit(lightOf(id)));
      selected.forEach((id) => { if (allOn) setLight(id, { on: false }); else turnOn(id); });
      commit(`${selected.length}灯を${allOn ? "消しました" : "点けました"}`);
      return;
    }
    state.sel = new Set([f.id]);
    if (state.mode !== "move") { state.mode = "move"; turnOn(f.id); commit(`${label(f.id)}を点けました`); return; }
    const l = lightOf(f.id);
    if (isLit(l)) { setLight(f.id, { on: false }); commit(`${label(f.id)}を消しました`); }
    else { turnOn(f.id); commit(`${label(f.id)}を点けました`); }
  }
  plan.addEventListener("dblclick", (ev) => { ev.preventDefault(); toggleLightOf(hitFixturePlan(canvasPoint(plan, ev))); });
  // axis: "uv"(平面図: 高さは変えない) / "uh"(正面図: 奥行きは変えない) / "vh"(側面図: 左右は変えない)
  /* ドラッグ中。掴んだ点は指の位置そのもの、ほかの灯は<b>同じぶんだけ</b>動かす（差分）。
     同じ点を共有していた灯は差分ゼロの地点から動くので、結果として同じ点のまま揃う。 */
  function applyHandleDrag(dg, values, axis) {
    dg.moved = true;
    const d = state.dims;
    const targets = (dg.targets && dg.targets.length) ? dg.targets : [{ fid: dg.fid, handle: dg.handle, u0: null }];
    if (dg.handle === "r") {
      const src = lightOf(dg.fid); const sp = src && src.path; if (!sp) return;
      const cw = E.pointWorld(sp.c, d);
      const rNew = axis === "vh" ? Math.abs(values.v * d.D - cw.y) : Math.abs((values.u - 0.5) * d.W - cw.x);
      const dr = E.clamp(rNew, 0.3, Math.max(d.W, d.H)) - (dg.r0 || 0);
      targets.forEach((h) => { const l = lightOf(h.fid); if (l && l.path) l.path.r = E.clamp((h.r0 || 0) + dr, 0.3, Math.max(d.W, d.H)); });
      syncAimPartner(fixtureById(dg.fid));
      return;
    }
    const g0 = dg.g0 || { u: 0, v: 0, hM: 0 };
    let du = values.u == null ? 0 : values.u - g0.u;
    let dv = values.aheadM != null && lightOf(dg.fid).surface === "house" ? (values.aheadM-g0.aheadM)/d.D : values.v == null ? 0 : values.v - g0.v;
    let dh = values.hM == null ? 0 : values.hM - g0.hM;

    /* Shiftを押している間は、どちらか1軸だけに動かす（2026-09-14 本人要望）。
       u・v は0〜1の正規化値で、舞台が横長なら同じ数値でも実距離が違う。
       そのまま比べると狭い側へ寄りやすいので、<b>メートルに直してから</b>大きい方を選ぶ。
       いちど決めた軸は Shift を離すまで変えない（斜めで軸がちらつくのを防ぐ）。
       離せばその場から自由に動かせる。しきい値は実距離2cm——押した瞬間の微動で軸が決まらないように。 */
    if (dg.lock) {
      const d2 = state.dims;
      const m = { u: Math.abs(du) * d2.W, v: Math.abs(dv) * d2.D, h: Math.abs(dh) };
      if (!dg.lockAxis && Math.max(m.u, m.v, m.h) > 0.02) {
        dg.lockAxis = m.u >= m.v && m.u >= m.h ? "u" : m.v >= m.h ? "v" : "h";
      }
      if (dg.lockAxis) {
        if (dg.lockAxis !== "u") du = 0;
        if (dg.lockAxis !== "v") dv = 0;
        if (dg.lockAxis !== "h") dh = 0;
      }
    } else if (dg.lockAxis) {
      dg.lockAxis = null;   // Shiftを離したら固定を解く
    }
    targets.forEach((h) => {
      const l = lightOf(h.fid); const p = l && l.path; if (!p) return;
      const target = h.handle === "c" ? p.c : (p.kind === "still" ? (p.a = p.a || E.newPoint()) : p[h.handle]);
      if (!target) return;
      const u0 = h.u0 == null ? E.finite(target.u, 0) : h.u0;
      const v0 = h.v0 == null ? E.finite(target.v, 0) : h.v0;
      const hh0 = h.h0 == null ? E.finite(target.hM, 0) : h.h0;
      if (axis === "uv") { target.u = E.clamp(u0 + du, 0, 1); target.v = E.clamp(v0 + dv, 0, 1); }
      else if (axis === "uh") { target.u = E.clamp(u0 + du, 0, 1); target.hM = E.clamp(hh0 + dh, 0, d.H); }
      else if (axis === "vh") { target.v = E.clamp(v0 + dv, 0, 1); target.hM = E.clamp(hh0 + dh, 0, d.H); }
      if (l.surface === "house") {target.v=1;if(distanceMetric&&(axis==="uv"||axis==="vh")&&values.aheadM!=null)target.aheadM=E.clamp((h.ahead0??target.aheadM??6)+dv*d.D,.5,E.HOUSE_AHEAD_MAX);}
    });
    syncAimPartner(fixtureById(dg.fid));
  }

  /* ---------- ポインタ操作: 断面図（正面・下手・上手の3面を同時に扱う） ---------- */
  // 4図を一度に出すので「いまどの図を見ているか」の状態は持たない。押された図そのものが向きを決める。
  function bindSection(sec) {
    const cv = sec.cv;
    cv.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      const side = sec.kind;   // "front" | "shimote" | "kamite"。切り替えるので都度読む
      const pt = canvasPoint(cv, ev); const B = secBox(cv, side); const P = secProj(sec);
      try { cv.setPointerCapture(ev.pointerId); } catch (_) { /* 合成イベント等 */ }
      if (state.tool === "border" || state.tool === "pros" || state.tool === "legs") return;
      // Match plan-view priority: selected aim handles precede number plates.
      if (state.mode === "move" && !state.tool) {
        const hh = side === "front"
          ? hitHandle(pt, P, ["back", "air", "house"], secHandleProj(P, side))
          : hitHandle(pt, P, distanceMetric ? ["air", "house"] : ["air"]);
        if (hh) { startHandleDrag(hh, side === "front" ? "uh" : "vh", sec); return; }
      }
      if (selectFixtureLabel(cv,pt,ev)) return;
      if (side !== "front") {
        if (state.tool === "side") { const vh = E.sideToVH(state.dims, B, side, pt.X, pt.Y); addFixture({ type: "side", side, v: snapV(vh.v), h: Math.max(0.3, snapH(vh.h)) }); toast(`${label([...state.sel][0])}を${side === "shimote" ? "下手" : "上手"}の袖に立てました`, "元に戻す", undo); return; }
        const f = hitFixtureSec(sec, pt);
        if (f) {
          state.selEquipment = null;
          let selectionChanged = false;
          if (ev.shiftKey) { state.sel.has(f.id) ? state.sel.delete(f.id) : state.sel.add(f.id); selectionChanged = true; }
          else if (!state.sel.has(f.id)) { state.sel = new Set([f.id]); selectionChanged = true; }
          if (selectionChanged) state.aimMirror = null;
          if (state.mode === "place" && !ev.shiftKey) state.drag = { kind: f.mount.type === "position" ? "positionT" : f.mount.type === "truss" && E.trussById(state.rig,f.mount.trussId)?.axis === "depth" ? "depthFixture" : "sideVH", fid: f.id, sec, before: snapshot(), moved: false };
          renderAll(); return;
        }
        if (state.mode === "place") {
          const t = hitTrussSection(sec, pt);
          if (t) { state.selTruss = t.id; state.sel.clear(); state.selEquipment = null; state.drag = { kind: "trussVH", tid: t.id, sec, before: snapshot(), moved: false }; renderAll(); return; }
        }
        if (state.mode === "move") { startSectionMarquee(ev, pt, sec); return; }
        if (!ev.shiftKey) { state.sel.clear(); state.selEquipment = null; state.aimMirror = null; renderAll(); }
        return;
      }
      if (state.mode === "place") {
        const f = hitFixtureSec(sec, pt); if (f) {
          if (!state.sel.has(f.id)) { state.sel = new Set([f.id]); state.aimMirror = null; }
          if(f.mount.type === "position")state.drag={kind:"positionT",fid:f.id,sec,before:snapshot(),moved:false};
          if (f.mount.type === "side") state.drag = { kind: "sideH", fid: f.id, sec, before: snapshot(), moved: false };
          renderAll(); return;
        }
        const t = hitTrussSection(sec, pt);
        if (t) { state.selTruss = t.id; state.sel.clear(); state.selEquipment = null; state.drag = { kind: "trussH", tid: t.id, sec, before: snapshot(), moved: false }; renderAll(); }
        return;
      }
      const f = hitFixtureSec(sec, pt); if (f) {
        let selectionChanged = false;
        if (ev.shiftKey) { state.sel.has(f.id) ? state.sel.delete(f.id) : state.sel.add(f.id); selectionChanged = true; }
        else if (!state.sel.has(f.id)) { state.sel = new Set([f.id]); selectionChanged = true; }
        if (selectionChanged) state.aimMirror = null;
        renderFigureFixtureSelection(f.id);
      } else startSectionMarquee(ev, pt, sec);
    });
    cv.addEventListener("pointermove", (ev) => {
      const side = sec.kind;
      const pt = canvasPoint(cv, ev); const B = secBox(cv, side); state.hover = { canvas: sec.kind, ...pt }; const dg = state.drag;
      if (!dg) { const changed=hoverFixtureLabel(cv,pt,()=>hitFixtureSec(sec,pt)); if(changed || state.tool === "side") requestDraw(); return; }
      if (dg.sec && dg.sec !== sec) return; // 掴んだ図の上だけで動かす
      if (dg.kind === "marquee") {
        dg.x1 = pt.X; dg.y1 = pt.Y;
        if (!dg.moved && Math.hypot(dg.x1 - dg.x0, dg.y1 - dg.y0) > 4) dg.moved = true;
        if (dg.moved) {
          const P = secProj(sec), loX = Math.min(dg.x0, dg.x1), hiX = Math.max(dg.x0, dg.x1), loY = Math.min(dg.y0, dg.y1), hiY = Math.max(dg.y0, dg.y1);
          const inside = state.rig.fixtures.filter((f) => { const xy = fixtureSectionXY(f, sec, P, B); return xy && xy.X >= loX && xy.X <= hiX && xy.Y >= loY && xy.Y <= hiY; });
          state.sel = new Set([...(dg.additive ? dg.base : []), ...inside.map((f) => f.id)]);
        }
        if (dg.moved) state.aimMirror = null;
        requestDraw({ inspector: true }); return;
      }
      if(dg.kind === "depthFixture"){const f=fixtureById(dg.fid);if(f){const vh=E.sideToVH(state.dims,B,side,pt.X,pt.Y);f.mount.u=snapV(vh.v);dg.moved=true;}requestDraw({inspector:true});return;}
      if(dg.kind === "positionT"){const f=fixtureById(dg.fid);if(f){f.mount.t=window.GAMMA_LIGHT_MODEL.positionLayout.nearestT(state.rig,f.mount,state.dims,positionSectionProjector(secProj(sec),sec.cv),pt);dg.moved=true;}requestDraw({inspector:true});return;}
      if (dg.kind === "sideVH") { const f = fixtureById(dg.fid); if (f) { const vh = E.sideToVH(state.dims, B, side, pt.X, pt.Y); f.mount.v = snapV(vh.v); f.mount.h = E.clamp(snapH(vh.h), 0.3, state.dims.H); dg.moved = true; } requestDraw({ inspector: true }); return; }
      if (dg.kind === "trussVH") { const t = E.trussById(state.rig, dg.tid); if (t) { const vh = E.sideToVH(state.dims, B, side, pt.X, pt.Y); if(t.axis!=="depth")t.v = snapV(vh.v); t.h = E.clamp(snapH(vh.h), 2, state.dims.H); t.tentative = false; dg.moved = true; } }
      else if (dg.kind === "trussH") { const t = E.trussById(state.rig, dg.tid); if (t) { const uh = state.front3d ? E.frontPerspToUH(state.dims, B, state.frontSeats?.[state.seat] || state.seat, pt.X, pt.Y, t.v) : E.frontFarToUH(state.dims, B, pt.X, pt.Y); t.h = E.clamp(snapH(uh.h), 2, state.dims.H); t.tentative = false; dg.moved = true; } }
      else if (dg.kind === "sideH") { const f = fixtureById(dg.fid); if (f) { f.mount.h = E.clamp(snapH((B.y + B.h - pt.Y) / B.h * state.dims.H), 0.3, state.dims.H); dg.moved = true; } }
      else if (dg.kind === "handle" && dg.axis === "uh") {
        dg.lock = ev.shiftKey;
        // 3Dのときは擬似パースの逆算。奥行きは動かさないので、いまの点のvを渡す
        const cur = (() => { const l = lightOf(dg.fid); const pth = l && l.path; const t = !pth ? null : dg.handle === "c" ? pth.c : pth[dg.handle] || pth.a; return t ? t.v : 0.5; })();
        const uh = (side === "front" && state.front3d)
          ? E.frontPerspToUH(state.dims, B, state.frontSeats?.[state.seat] || state.seat, pt.X, pt.Y, cur)
          : E.frontToUH(state.dims, B, pt.X, pt.Y);
        applyHandleDrag(dg, { u: snapU(uh.u), hM: snapH(uh.h) }, "uh");
      }
      else if (dg.kind === "handle" && dg.axis === "vh") { dg.lock = ev.shiftKey; const vh = E.sideToVH(state.dims, B, side, pt.X, pt.Y); applyHandleDrag(dg, { v: snapV(vh.v), hM: snapH(vh.h), aheadM:distanceMetric?((side==="shimote"?1-(pt.X-B.x)/B.w:(pt.X-B.x)/B.w)-1)*state.dims.D:undefined }, "vh"); }
      requestDraw({ inspector: dg.kind !== "handle" });
    });
    cv.addEventListener("dblclick", (ev) => { ev.preventDefault(); toggleLightOf(hitFixtureSec(sec, canvasPoint(cv, ev))); });
    cv.addEventListener("pointerup", endDrag); cv.addEventListener("pointercancel", endDrag);
    cv.addEventListener("pointerleave", () => { state.hover = null; fixtureLabelHover = null; cv.title=""; requestDraw(); });
  }
  SECS.forEach(bindSection);
  // 側面図をどちら側にするか。選び直しても図の見方は変わらない（向きだけ入れ替わる）
  document.querySelectorAll("#sidemode button").forEach((b) => {
    b.onclick = () => { applySideView(b.dataset.side); renderAll(); };
  });
  if ($("distance-mode")) $("distance-mode").onclick = () => { distanceMetric = !distanceMetric; syncCanvasSize(); renderAll(); };
  // 正面図は常に本体と同じ3D投影で描く。
  if ($("seat")) $("seat").addEventListener("change", () => {
    state.seat = $("seat").value;
    /* A seat has meaning only for the perspective front view. */
    state.front3d = true;
    document.querySelectorAll("#frontmode button[data-front]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.front === "3d")));
    renderAll();
  });
  window.GAMMA_LIGHT_SET_FRONT_SEATS = (seats) => {
    const list = Array.isArray(seats) && seats.length ? seats : null;
    if (!list) return;
    state.frontSeats = Object.fromEntries(list.map(seat => [seat.id, seat]));
    const select = $("seat");
    if (!select) return;
    select.replaceChildren(...list.map(seat => {
      const option = document.createElement("option"); option.value = seat.id; option.textContent = seat.label; return option;
    }));
    if (!state.frontSeats[state.seat]) state.seat = state.frontSeats.center ? "center" : list[0].id;
    select.value = state.seat;
  };
  if ($("snap")) $("snap").addEventListener("change", () => { state.snap = $("snap").checked; draw(); });

  const displayHomes = ['showtoggles','lighttoggles'].map(id=>{
    const node=$(id),marker=document.createComment(id+'-home');node.before(marker);return {node,marker};
  });
  const displayHeading=$('showtoggles').parentElement.querySelector('b');
  const curtainToggle = $("front-curtains-toggle"), curtainOptions = $("front-curtain-options");
  function setCurtainOptionsOpen(open) {
    curtainOptions.hidden = !open;
    curtainToggle.setAttribute("aria-expanded", String(open));
  }
  curtainToggle.onclick = () => setCurtainOptionsOpen(curtainOptions.hidden);
  $("frontmode").addEventListener("keydown", event => {
    if (event.key !== "Escape" || curtainOptions.hidden) return;
    if (event.target !== curtainToggle && !curtainOptions.contains(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    setCurtainOptionsOpen(false);
    curtainToggle.focus();
  });
  function syncDetailDisplayControls(){
    const round=state.rig.simpleLighting?.presetId==='round44',T=key=>window.GAMMA_LIGHT_UI_TEXT?.(key)||key;
    // makeSideProjector reverses depth for shimote: it is viewed FROM 3 o'clock.
    const titles=document.querySelectorAll('.placement-side-title');
    for(const [i,node]of [...titles].entries())node.textContent=T(round?(i===0?'3 時側から見る':'9 時側から見る'):(i===0?'下手側':'上手側'));
    curtainToggle.hidden = round;
    if (round) setCurtainOptionsOpen(false);
    for(const button of document.querySelectorAll('#sidemode button'))button.textContent=T(round?(button.dataset.side==='shimote'?'3 時側から見る':'9 時側から見る'):(button.dataset.side==='shimote'?'下手':'上手'));
    const wingTitle=document.querySelector('.wing-title');if(wingTitle)wingTitle.hidden=round;
    const detail=state.mode==='move',target=$('front-display-controls');
    document.documentElement.classList.toggle('front-display-controls-active',detail);
    target.hidden=!detail;if(displayHeading)displayHeading.hidden=detail;
    for(const {node,marker} of displayHomes){
      if(detail){if(node.parentElement!==target)target.append(node);}
      else if(node.parentElement!==marker.parentElement)marker.after(node);
    }
  }
  /* ---------- 表示・探す・舞台の大きさ（4図化で空いた場所へ入れた操作） ---------- */
  document.querySelectorAll("button[data-show]").forEach((b) => {
    /* 作業灯の切替は全表示を更新する。
       ほかは図だけ描き直せば足りる。 */
    b.onclick = () => {
      const key = b.dataset.show, next = !showOn(key);
      state.show[key] = next;
      if(key==="blackout")state.dim=next?100:0;
      if(key==='blackout')renderAll();else {b.setAttribute('aria-pressed',String(next));draw();}
    };
  });
  if ($("search")) $("search").addEventListener("input", () => { state.search = $("search").value.trim(); renderList(); });
  // 舞台の大きさ: 内部値はmのまま、画面は小数1桁のmで見せる。図の縮尺と1.0m吸着の基準が変わるので、動かすたびに描き直す
  [["dimW", "W"], ["dimD", "D"], ["dimH", "H"]].forEach(([id, key]) => {
    const el = $(id); if (!el) return;
    el.value = state.dims[key];
    const sync = () => { $(id + "v").textContent = `${state.dims[key].toFixed(1)}m`; };
    sync();
    el.addEventListener("input", () => { state.dims[key] = Number(el.value); sync(); draw(); renderInspector(); });
    el.addEventListener("change", () => { state.dirty = true; renderAll(); });
  });

  /* ---------- キーボード ---------- */
  document.addEventListener("keydown", (ev) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName) || document.activeElement?.isContentEditable
      || !!document.activeElement?.closest?.(".gamma-short-select"); // review R1: the custom select counts as typing
    if (ev.key === "Escape" && !$("dialog").hidden) { $("dialog").hidden = true; return; }
    if (ev.key === "Escape" && detailPreview && state.drag) { ev.preventDefault(); cancelDrag(); return; }
    if (ev.key === "Escape" && cancelDetailGesture()) { ev.preventDefault(); return; }
    if (ev.key === "Escape" && state.soloFigure) { ev.preventDefault(); setSoloFigure(state.soloFigure); return; }   // R-14: 広げた図を戻す
    if (ev.key === "Escape") { if (state.drag) { cancelDrag(); } else if (state.tool) { state.tool = null; renderAll(); } else if (state.sel.size || state.selEquipment) { state.sel.clear(); state.selEquipment = null; renderAll(); } return; }
    if (typing) return;
    if ((ev.key === "g" || ev.key === "G") && !ev.metaKey && !ev.ctrlKey && !ev.altKey && state.mode === "move") { ev.preventDefault(); $("lighttoggles").querySelector('[data-show="blackout"]').click(); return; }
    if ((ev.key === "s" || ev.key === "S") && !ev.metaKey && !ev.ctrlKey && !ev.altKey && state.mode === "move") { ev.preventDefault(); toggleSolo(); return; }
    /* R-14: 図を1枚だけ広げる。F=正面図（本体の全画面と同じキー）／P=平面図／O=側面図。
       もう一度押すと戻る。広げている間も Space（再生）と ←→（シーン送り）は下で効く。 */
    if (!ev.defaultPrevented && !ev.isComposing && ev.keyCode !== 229 && !ev.repeat && $("dialog").hidden
        && !ev.metaKey && !ev.ctrlKey && !ev.altKey && "fFpPoO".includes(ev.key) && ev.key.length === 1) {
      const kind = (ev.key === "f" || ev.key === "F") ? "front" : (ev.key === "p" || ev.key === "P") ? "plan" : "side";
      ev.preventDefault(); setSoloFigure(kind); return;
    }
    /* R-14: 広げている間は左右の矢印でシーンを送る（本人指定）。
       広げていないときは、矢印は既存の動き（入力欄の中の移動など）に任せる。 */
    if (state.soloFigure && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) {
      const tag = ev.target && ev.target.tagName;
      if (!["INPUT", "TEXTAREA", "SELECT"].includes(tag)) { ev.preventDefault(); lxStepScene(ev.key === "ArrowRight" ? 1 : -1); return; }
    }
    /* 修正バッチ 2026-10-07 #6: 照明デザインでは ↑↓ でシーンを送る（舞台タブと同じ。←→ は LXキュー＝embed.js）。
       一覧や窓の中の ↑↓（項目の移動）は、その要素が先に受けて preventDefault するのでここへは来ない。 */
    if (state.mode === "move" && (ev.key === "ArrowUp" || ev.key === "ArrowDown") && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !ev.shiftKey
        && !ev.defaultPrevented && $("dialog").hidden && !(ev.target && ev.target.closest && ev.target.closest('[role="menu"],[role="listbox"],.lxbody'))) {
      ev.preventDefault(); lxStepScene(ev.key === "ArrowDown" ? 1 : -1); return;
    }
    /* Space = 再生／停止。再生ボタン自身にフォーカスがあるときは何もしない——
       ボタンの既定の動作（click）が同じトグルを呼ぶので、ここで拾うと2回走る。 */
    if (ev.key === " " && !timelineTransportBridge && !ev.defaultPrevented && !ev.isComposing && ev.keyCode !== 229
        && !ev.repeat && !ev.metaKey && !ev.ctrlKey && !ev.altKey && $("dialog").hidden) {
      // The simple work-light view button must retain Space's native click too.
      if (document.activeElement !== $("t-play") && !ev.target?.closest?.('#simple-work-light,#light-program-play')) { ev.preventDefault(); togglePlay(); }
    }
    /* 設定のコピー＆ペースト（2026-09-14 本人指定で ⌘C / ⌘P。⌘V も慣れで押すので受ける）。
       ⌘P はブラウザの印刷なので preventDefault が要る。
       画面の文字を選んでいるときの ⌘C は本来のコピーに譲る。 */
    if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && !ev.altKey) {
      const k = ev.key.toLowerCase();
      if (k === "c" && !String(window.getSelection()).length) { ev.preventDefault(); copySettings(); return; }
      if (k === "p" || k === "v") { ev.preventDefault(); pasteSettings(); return; }
    }
    if ((ev.key === "Delete" || ev.key === "Backspace") && state.mode === "place" && state.sel.size) { ev.preventDefault(); removeSelected(); }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "z" && historyAllowed(ev)) {
      ev.shiftKey ? redo(ev) : undo(ev); ev.preventDefault();
    }
  });

  /* ---------- 左: 一覧 ---------- */
  // 取り付け場所ごとのまとまり（20灯以上でも追えるように。LuminaPlotのpositions階層に相当）
  /* 取り付け場所ごとの区分。配置でも灯体情報でも同じ見出しを使う（2026-09-11 本人要望。
     前明かりなのか吊りなのか、バトン1なのかバトン2なのかが、どちらのページでも分かるように）。 */
  /* ---- R-11（2026-09-17 本人要望）: 任意の灯体をまとめるカスタムのグループ ----
   * 本人の言葉:「任意の灯体をグループとして登録して、同時に操作をしやすくする。
   *   今でいうバトン1・バトン2のようにグループされているものを、カスタムで作れる状態に」
   * 本人決定:
   *   ・そのショーに残る（保存される。cueごとではない）
   *   ・1つの灯が複数のグループに入ってよい
   *   ・グループは**選択を助けるだけ**。灯を縛らない。値が揃うのは操作した瞬間だけで、
   *     そのあとは1灯ずつ自由に変えられる
   *   ・ばらばらの値を揃える操作のときは「一度初期化が入る」警告を出す
   * ★既存の cue.groups（画面の「組1・組2」）とは別物。あちらは動きの組で、
   *   作ると灯が点き path が書き換わる。こちらは触らない。 */
  const fixtureGroups = () => (state.fixtureGroups = Array.isArray(state.fixtureGroups) ? state.fixtureGroups : []);
  const groupMembers = (g) => (g.members || []).filter(fixtureById);

  function makeFixtureGroup(ids, name) {
    const list = [...new Set(ids)].filter(fixtureById);
    if (!list.length) { toast("グループに入れる灯体を選んでください"); return; }
    const g = { id: uid("fg"), name: String(name || "").slice(0, 24) || `グループ${fixtureGroups().length + 1}`, members: list };
    fixtureGroups().push(g);
    commit(`${list.length}灯を「${g.name}」にまとめました`);
  }
  function dissolveFixtureGroup(gid) {
    const g = fixtureGroups().find((x) => x.id === gid); if (!g) return;
    const visible = groupMembers(g).filter(passList);
    if (!visible.length) return;
    // A filtered release affects only the displayed members; hidden memberships survive.
    g.members = g.members.filter((id) => !visible.includes(id));
    if (g.members.length) { commit("グループを解除しました"); return; }
    const before = fixtureGroups().length;
    state.fixtureGroups = fixtureGroups().filter((g) => g.id !== gid);
    if (state.fixtureGroups.length !== before) commit("グループを解除しました");
  }
  function renameFixtureGroup(gid, name) {
    const g = fixtureGroups().find((x) => x.id === gid); if (!g) return;
    g.name = String(name || "").slice(0, 24) || g.name;
    commit();
  }
  function selectFixtureGroup(gid, additive) {
    const g = fixtureGroups().find((x) => x.id === gid); if (!g) return;
    const members = groupMembers(g).filter(passList);
    if (!additive) state.sel.clear();
    members.forEach((id) => state.sel.add(id));
    renderAll();
    /* R-11（2026-09-17 本人指定）: ばらばらの値を持つ灯がある状態でまとめて操作すると、
       その値は全部同じになる。何が揃うのかを名指しで先に知らせる。
       「初期化されます」だけだと、何が消えるのか分からないため。
       ここで値は変えない。実際に揃うのは、このあと本人が操作した瞬間だけ。 */
    const uneven = describeUneven(members);
    toast(uneven.length
      ? `「${g.name}」の${members.length}灯を選びました。いま ${uneven.join("・")} がばらばらです。まとめて変えると全部同じ値になります（戻るで取り消せます）`
      : `「${g.name}」の${members.length}灯を選びました`);
  }
  /* ばらばらの値を持つ灯をまとめて動かす前の警告（本人指定）。
     「何が揃うのか」を具体的に出す。「初期化されます」だけだと何が消えるか分からない。 */
  const UNIFY_KEYS = [["level", "強さ"], ["color", "色"], ["beamDeg", "光の広がり"], ["surface", "当てる場所"]];
  function describeUneven(ids) {
    const list = [...new Set(ids)].filter(fixtureById);
    const out = [];
    UNIFY_KEYS.forEach(([key, word]) => {
      const values = new Set(list.map((fid) => {
        const l = lightOf(fid); if (!l) return "—";
        return key === "beamDeg" ? String(beamOf(fixtureById(fid))) : String(l[key]);
      }));
      if (values.size > 1) out.push(word);
    });
    return out;
  }

  function mountSections(from) {
    const list = from || state.rig.fixtures;
    const secs = [];
    if(state.rig.simpleLighting?.presetId==='round44') {
      const grouped=(state.rig.positions||[]).map(p=>({key:p.id,name:p.name,items:list.filter(f=>f.positionRef===p.id&&passSearch(f)).sort((a,b)=>a.no-b.no)}));
      grouped.push({key:'round-unassigned',name:'未登録',items:list.filter(f=>!state.rig.positions?.some(p=>p.id===f.positionRef)&&passSearch(f)).sort((a,b)=>a.no-b.no)});
      return grouped.filter(p=>p.items.length);
    }
    state.rig.trusses.forEach((t) => secs.push({ key: `t:${t.id}`, name: `吊り・奥から${E.trussRow(state.rig, t.id)}列目${t.label ? "・" + t.label : ""}`, items: list.filter((f) => f.mount.type === "truss" && f.mount.trussId === t.id) }));
    (state.rig.positions||[]).forEach(p=>secs.push({key:`position:${p.id}`,name:p.name,items:list.filter(f=>f.mount.type==="position"&&f.mount.positionId===p.id)}));
    secs.push({ key: "front", name: "前明かり（客席の上）", items: list.filter((f) => f.mount.type === "front") });
    secs.push({ key: "floor", name: "転がし（床置き）", items: list.filter((f) => f.mount.type === "floor") });
    secs.push({ key: "cyc", name: "ホリゾントライト（奥の壁ぎわ）", items: list.filter((f) => f.mount.type === "cyc") });
    secs.push({ key: "shimote", name: "SS・下手の袖", items: list.filter((f) => f.mount.type === "side" && f.mount.side === "shimote") });
    secs.push({ key: "kamite", name: "SS・上手の袖", items: list.filter((f) => f.mount.type === "side" && f.mount.side === "kamite") });
    secs.push({ key: "legacy-panel", name: "旧ベータの照明位置（変換済み）", items: list.filter((f) => f.mount.type === "legacy-panel") });
    return secs.map((x) => ({ ...x, items: x.items.filter(passSearch) })).filter((x) => x.items.length);
  }
  const passFilter = (fid) => state.filter === "all" || lightState(fid) === state.filter;
  const passList = (fid) => { const f = fixtureById(fid); return Boolean(f) && passFilter(fid) && passSearch(f); };
  // 20灯以上でも目当ての1灯へ届くように、番号・名前・取り付け場所の文字で絞る
  function passSearch(f) {
    const q = state.search; if (!q) return true;
    return `${label(f.id)} ${f.name || ""} ${E.describeNamedMount(f, state.rig)}`.toLowerCase().includes(q.toLowerCase());
  }

  function preservePanelScroll(render) {
    const entries = [...document.querySelectorAll(".modal, .body, .figgrid, .panel, .list, .inspbody, .lxlist, .lxbody, .leftcol, .gamma-stack-body, .simple-operations, .light-panel-right")]
      .map(el => [el, el.scrollTop, el.scrollLeft]);
    const pageX = window.scrollX, pageY = window.scrollY;
    const result = render();
    entries.forEach(([el, top, left]) => { el.scrollTop = top; el.scrollLeft = left; });
    if (window.scrollX !== pageX || window.scrollY !== pageY) window.scrollTo(pageX, pageY);
    return result;
  }
  function renderList(revealId) { return preservePanelScroll(() => renderListContent(revealId)); }
  function selectFixtureRow(f, shiftKey = false, single = false) {
    let selectionChanged = false;
    state.selEquipment = null;
    state.tool = null;
    if (shiftKey) { isSel(f.id) ? state.sel.delete(f.id) : state.sel.add(f.id); selectionChanged = true; }
    else if (!isSel(f.id) || (single && state.sel.size !== 1)) { state.sel = new Set([f.id]); selectionChanged = true; }
    if (selectionChanged) state.aimMirror = null;
    if (f.mount.type === "truss") state.selTruss = f.mount.trussId;
    renderAll();
  }
  function renderListContent(revealId) {
    const host = $("list"); host.innerHTML = "";
    // 20灯以上でも一度に見渡せるよう、多いときは1行表示へ落とす（2026-09-11 実測で7行しか見えなかった）
    host.classList.toggle("compact", state.rig.fixtures.length > 12);
    // 灯体情報のページは1行が短い（番号・名前・オンオフ）ので、横に2列へ折り返す（2026-09-11 本人要望）
    /* 幅があるときだけ横2列（配置モードは LXキュー パネルが隠れて枠いっぱいに広がる）。
       半分幅では2列にすると1枠70px前後になり、名前もオン・オフも読めない（2026-09-13）。 */
    host.classList.toggle("cols2", host.clientWidth >= 230);
    const c = cue(); const grouped = new Set(c.groups.flatMap((g) => g.members));
    const row = (f, idx) => { const r = document.createElement("div"); r.dataset.fixtureId = f.id; r.className = "row" + (isSel(f.id) ? " sel" : "") + (state.mode === "place" && f.mount.type !== "cyc" ? " with-delete" : ""); // ボタンは編集キューを切り替える。ソロによる一時的な非表示と点灯状態を混同しない。
      const light = lightOf(f.id), lit = isLit(light);
      const st = !lit ? "off" : light.path && light.path.kind !== "still" ? "move" : "on";
      r.innerHTML = `<span class="no">${idx !== undefined ? idx + 1 + "." : ""}${escapeHtml(label(f.id))}</span><span class="nm"><span data-no-i18n>${escapeHtml(f.name || "名前なし")}</span><small>${escapeHtml(E.describeNamedMount(f, state.rig).replace(/（高さ約\dm）/, ""))}</small></span>`;
      // 状態の欄はそのまま押せるオン／オフにする（2026-09-11 本人要望。一覧から直接切り替えたい）
      const stCell = document.createElement(state.mode === "move" ? "button" : "span");
      stCell.className = state.mode === "move" ? "st " + st : "st spot";
      /* 配置タブの3列目は空いているので、灯ごとに違う取り付け位置（下手寄り／中央など）を出す。
         2列表示にしたときに行の <small> がCSSで隠れて見えなくなっていたぶんの復帰
         （2026-09-13 本人要望）。見出しが言っている「吊り・奥から1列目」等は繰り返さない。 */
      if (state.mode === "place") { stCell.textContent = E.mountSpot(f); stCell.title = E.describeNamedMount(f, state.rig); }
      if (state.mode === "move") {
        const powerLabel = (lit ? "いまオン。押すとオフ" : "いまオフ。押すとオン")
          + (soloMuted(f.id) ? "（ソロ表示中はこの灯体を非表示）" : "");
        window.GAMMA_LIGHT_POWER.render(stCell,{on:lit,moving:st==='move',label:powerLabel});
        stCell.onclick = (ev) => { ev.stopPropagation(); const l = lightOf(f.id); if (isLit(l)) setLight(f.id, { on: false }); else turnOn(f.id); commit(); };
      }
      r.append(stCell);
      // 配置中は灯体だけを一覧から外せる。バトン・幕などの構造物とホリゾントバーは対象にしない。
      if (state.mode === "place" && f.mount.type !== "cyc") {
        const remove = document.createElement("button"); remove.type = "button"; remove.className = "delete-fixture gamma-close-glyph"; remove.textContent = "×";
        remove.title = `${label(f.id)}を削除`; remove.setAttribute("aria-label", `${label(f.id)}を削除`);
        remove.onclick = (ev) => { ev.stopPropagation(); state.sel = new Set([f.id]); state.selEquipment = null; state.aimMirror = null; removeSelected(); };
        r.append(remove);
      }
      r.onclick = (ev) => selectFixtureRow(f, ev.shiftKey);
      return r; };
    const equipmentRow = (item) => {
      const r = document.createElement("div"); r.className = "row equipment-row" + (state.selEquipment === item.key ? " sel" : "");
      r.innerHTML = `<span class="no">${escapeHtml(item.short)}</span><span class="nm">${escapeHtml(item.name)}<small>${escapeHtml(item.detail)}</small></span>`;
      const st = document.createElement("span"); st.className = "st spot"; st.textContent = item.status || ""; r.append(st);
      r.onclick = (ev) => {
        ev.stopPropagation(); state.tool = null; state.sel.clear(); state.aimMirror = null; state.selEquipment = item.key;
        if (item.type === "truss") state.selTruss = item.id;
        renderAll();
      };
      return r;
    };
    const equipmentItems = () => {
      const items = [];
      state.rig.trusses.forEach((t) => items.push({ key: `truss:${t.id}`, type: "truss", id: t.id, short: "BT", name: state.rig.simpleLighting?.presetId==='round44'?(window.GAMMA_LIGHT_UI_TEXT?.(t.label)||t.label):`バトン・奥から${E.trussRow(state.rig, t.id)}列目`, detail: `${t.label || "名前なし"}・${t.axis==='depth'?acrossText(t.u):metresText(t.v * state.dims.D)}・高さ${metresText(t.h)}`, status: `${state.rig.fixtures.filter((f) => f.mount.type === "truss" && f.mount.trussId === t.id).length}灯` }));
      const c = state.curtains;
      items.push({ key: "pros", type: "pros", short: "前", name: "前一文字", detail: "客席側の幕", status: c.pros === false ? "出さない" : "出す" });
      items.push({ key: "border", type: "border", short: "幕", name: "一文字幕", detail: "バトンごとの字幕", status: state.rig.trusses.length ? "設定" : "なし" });
      if(state.rig.simpleLighting?.presetId!=='round44')items.push({ key: "legs", type: "legs", short: "袖", name: "袖幕", detail: `両端から${Math.round(E.finite(c.legU, 0.08) * 100)}%`, status: "設定" });
      const q = state.search.toLowerCase();
      return q ? items.filter((x) => `${x.short} ${x.name} ${x.detail} ${x.status}`.toLowerCase().includes(q)) : items;
    };
    if (state.mode === "place") {
      // 配置モード: 取り付け場所ごとに畳める。見出しクリックでその列をまるごと選択
      if (!state.rig.fixtures.length) {
        const empty = el("p", "hint", "まだ灯体がありません。");
        empty.append(btn("＋ 灯体を追加", () => {
          state.tool = "floor"; renderAll();
          const tool = $("place-tools").querySelector('[aria-pressed="true"]');
          tool?.focus(); tool?.scrollIntoView({ block: "nearest" });
        }, "small"));
        host.append(empty);
      }
      mountSections().forEach((sec) => {
        const h = document.createElement("div"); h.className = "grp";
        const open = !state.collapsed.has(sec.key);
        h.innerHTML = `<span>${open ? "▾" : "▸"} ${escapeHtml(sec.name)}</span><small>${sec.items.length}灯　列を選ぶ</small>`;
        h.querySelector("span").onclick = (ev) => { ev.stopPropagation(); open ? state.collapsed.add(sec.key) : state.collapsed.delete(sec.key); renderAll(); };
        h.querySelector("small").onclick = (ev) => { ev.stopPropagation(); state.sel = new Set(sec.items.map((f) => f.id)); state.aimMirror = null; const first = sec.items[0]; if (first && first.mount.type === "truss") state.selTruss = first.mount.trussId; renderAll(); };
        host.append(h);
        if (open) sec.items.forEach((f) => host.append(row(f)));
      });
      const extras = equipmentItems();
      if (extras.length) {
        const h = document.createElement("div"); h.className = "grp equipment-group";
        const open = !state.collapsed.has("equipment");
        h.innerHTML = `<span>${open ? "▾" : "▸"} その他の機材</span><small>${extras.length}件</small>`;
        h.querySelector("span").onclick = (ev) => { ev.stopPropagation(); open ? state.collapsed.add("equipment") : state.collapsed.delete("equipment"); renderAll(); };
        host.append(h);
        if (open) extras.forEach((item) => host.append(equipmentRow(item)));
      }
      if (!state.rig.fixtures.length && !extras.length) host.innerHTML = '<p class="hint" style="padding:6px">機材はまだありません。</p>';
      else if (!host.children.length) host.innerHTML = `<p class="hint" style="padding:6px">「${escapeHtml(state.search)}」に当てはまる灯体はありません。</p>`;
      /* T-17（2026-09-18 本人要望）: 左の一覧の「N灯を選択中」は消した（右パネル最下部へ集約）。 */
      { const mb = $("make-fixture-group"); if (mb) mb.hidden = true; }   // R-11: 配置モードでは出さない
      const cycOnly = state.sel.size > 0 && [...state.sel].every((id) => { const ff = fixtureById(id); return ff && ff.mount.type === "cyc"; });
      // ホリゾントライトは床・上それぞれ1本。複製・削除は配置パネルの「あり／なし」に任せる
      $("del").disabled = !state.sel.size || cycOnly; $("spread").disabled = !canSpread();
      $("mirror").disabled = !canMirror();
      $("spread").title = canSpread() ? (state.sel.size === 1 ? "1灯だけなので位置は変えません" : "選んだ灯体だけを現在の両端の間へ均等に並べます") : "同じバトンの灯体を選ぶと使えます";
      $("mirror").title = canMirror() ? "下手⇄上手へ配置だけを写します" : "SS（袖）の灯を選ぶと使えます";
      return;
    }
    /* R-11: 照明デザイン中は、選んだ灯をグループにできる。2灯以上でないと意味がないので、
       1灯以下のときは押せない状態で出しておく（なぜ押せないかを title で伝える）。 */
    { const mb = $("make-fixture-group");
      if (mb) { mb.hidden = state.mode !== "move";
        mb.disabled = state.sel.size < 2;
        mb.textContent = state.sel.size >= 2 ? `選んだ${state.sel.size}灯をグループにする` : "選んだ灯をグループにする";
        mb.title = state.sel.size >= 2 ? "まとめて選べるようにします。灯体の設定は変わりません"
          : "灯体を2つ以上選ぶと使えます"; } }

    /* ---- R-11（2026-09-17 本人要望）: カスタムのグループ ----
     * 取り付け場所の見出し（バトン1・バトン2…）と同じ見え方で並べ、見出しを押すとまとめて選べる。
     * 「組」（動きの組）とは別物なので、見出しの言葉も分ける。 */
    if (state.mode === "move") fixtureGroups().forEach((g) => {
      const members = groupMembers(g).filter(passList);
      if (!members.length) return;
      const h = document.createElement("div"); h.className = "grp fixture-group";
      h.innerHTML = `<span>◆ ${escapeHtml(g.name)}</span><small>${members.length}灯　まとめて選ぶ</small>`;
      h.querySelector("small").title = "このグループの灯をまとめて選びます";
      h.onclick = (ev) => selectFixtureGroup(g.id, ev.shiftKey);
      const off = document.createElement("button");
      off.type = "button"; off.className = "btn fixture-group-off";
      off.textContent = "組を解く"; off.title = `「${g.name}」を解除する（灯体はそのまま残ります）`;
      off.setAttribute("aria-label", off.title);
      off.onclick = (ev) => { ev.stopPropagation(); dissolveFixtureGroup(g.id); };
      h.append(off);
      host.append(h);
      members.forEach((m) => { const f = fixtureById(m); if (f) host.append(row(f)); });
    });
    if (state.mode === "move") c.groups.forEach((g, gi) => {
      const members = g.members.filter(passList);
      if (!members.length) return;
      const h = document.createElement("div"); h.className = "grp";
      h.innerHTML = `<span>組${gi + 1}　${escapeHtml(groupName(g))}</span><small>${members.length}灯</small>`;
      h.onclick = () => { state.sel = new Set(members); renderAll(); }; host.append(h);
      // Keep the authored sequential index even when preceding rows are filtered out.
      g.members.forEach((m, i) => { if (members.includes(m)) host.append(row(fixtureById(m), g.relation === "sequential" ? i : undefined)); });
    });
    /* 組に入っていない灯は、取り付け場所ごとに見出しを付けて並べる（2026-09-11 本人要望）。
       ここでも畳めるので、20灯以上でも「どこに何灯あるか」を先に見渡せる。 */
    const rest = state.rig.fixtures.filter((f) => !grouped.has(f.id)).filter((f) => passList(f.id));
    mountSections(rest).forEach((sec) => {
      if (revealId && sec.items.some(f => f.id === revealId)) state.collapsed.delete(sec.key);
      const h = document.createElement("div"); h.className = "grp";
      const open = !state.collapsed.has(sec.key);
      h.innerHTML = `<span>${open ? "▾" : "▸"} ${escapeHtml(sec.name)}</span><small>${sec.items.length}灯　まとめて選ぶ</small>`;
      h.querySelector("span").onclick = (ev) => { ev.stopPropagation(); open ? state.collapsed.add(sec.key) : state.collapsed.delete(sec.key); renderAll(); };
      h.querySelector("small").onclick = (ev) => { ev.stopPropagation(); state.sel = new Set(sec.items.map((f) => f.id)); renderAll(); };
      host.append(h);
      if (open) sec.items.forEach((f) => host.append(row(f)));
    });
    if (!host.children.length && state.rig.fixtures.length) host.append(el("p", "hint", "この絞り込みに当てはまる灯体はありません。"));
    /* T-17（2026-09-18 本人要望）: 左の一覧の「N灯を選択中」は消した（右パネル最下部へ集約）。 */
    $("del").disabled = true; $("spread").disabled = true; $("mirror").disabled = true;
  }

  /* ---------- 右: 設定欄 ---------- */
  const seg = (opts, cur, onPick, cls) => { const s = document.createElement("div"); s.className = "seg " + (cls || ""); opts.forEach(([v, t, dis]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", String(v === cur)); b.disabled = Boolean(dis); b.onclick = () => onPick(v); s.append(b); }); return s; };
  /* lab に null / "" を渡すとラベルを出さない（2026-09-14 本人要望。箱の見出しと同じ言葉が
     二重に出るのをやめるため）。空の <span> を残すと .field の1列目・.field.wide の1行目が
     空き枠として残るので、要素ごと作らない。 */
  const field = (lab, node, wide) => { const f = document.createElement("div"); f.className = "field" + (wide ? " wide" : "") + (lab ? "" : " nolabel"); if (lab) { const l = document.createElement("span"); l.textContent = lab; f.append(l); } f.append(node); return f; };
  let fieldNameSerial = 0;
  // K3: stable nonvisual destinations on existing inspector boxes only.
  const ASSIST_FIELD_LABELS = {"光量":"level", "光の色":"colour", "始点の色":"colour", "狙い":"aim", "光の広がり":"beam", "模様（ゴボ）":"gobo", "カッター":"shutter"};
  function nameInspectorFields(host) {
    for (const box of host.querySelectorAll('.pbox')) {
      const title = box.querySelector(':scope > .kicker, :scope > .pboxhead > .kicker')?.textContent.trim();
      if (ASSIST_FIELD_LABELS[title]) box.dataset.assistField = ASSIST_FIELD_LABELS[title];
    }
    for (const f of host.querySelectorAll(".field, .barn2 .cell")) {
      const caption = f.querySelector(":scope > span:not(.val)");
      const heading = f.closest(".pbox")?.querySelector(":scope > .kicker, :scope > .pboxhead > .kicker");
      const labels = [...new Set([heading, caption].filter(node => node?.textContent.trim()))];
      if (!labels.length) continue;
      for (const label of labels) if (!label.id) label.id = "light-field-label-" + ++fieldNameSerial;
      for (const input of f.querySelectorAll("input, select, textarea")) {
        if (input.hasAttribute("aria-label") || input.hasAttribute("aria-labelledby") || input.labels?.length) continue;
        input.setAttribute("aria-labelledby", labels.map(label => label.id).join(" "));
      }
    }
    for (const input of host.querySelectorAll("input, select, textarea")) {
      if (input.hasAttribute("aria-label") || input.hasAttribute("aria-labelledby") || input.labels?.length) continue;
      const heading = input.closest(".pbox")?.querySelector(":scope > .kicker, :scope > .pboxhead > .kicker");
      if (!heading) continue;
      if (!heading.id) heading.id = "light-field-label-" + ++fieldNameSerial;
      input.setAttribute("aria-labelledby", heading.id);
    }
  }
  const btn = (t, fn, cls, title) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn " + (cls || ""); b.textContent = t; if (title) b.title = title; b.onclick = fn; return b; };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  /* つまみ。つまんで動かすほかに、隣の欄へ数値を打ち込んでも決められる（2026-09-13 本人要望）。
     num を渡すと、数値欄だけ別の単位で扱える——中の値は0〜1やmのまま、欄はm、という使い方。
       num = { min, max, step, to(中の値)→欄の数値, from(欄の数値)→中の値, title }
     打っている途中（"1"→"12"）で勝手に丸めないよう、範囲内の値になったときだけ図へ反映し、
     Enter／欄を離れたときに刻みへそろえて確定する。確定は1回の「元に戻す」にまとまる。 */
  const stepDec = (step) => (String(step).split(".")[1] || "").length;
  const range = (min, max, step, val, fmt, onInput, onChange, num) => {
    const w = el("div", "rangewrap");
    const i = document.createElement("input");
    i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = val;
    const N = num || {};
    const to = N.to || ((x) => x), from = N.from || ((x) => x);
    const nStep = N.step == null ? step : N.step, dec = N.decimals == null ? stepDec(nStep) : N.decimals;
    const n = document.createElement("input");
    n.type = "number"; n.className = "numin";
    const tidy = (x) => Number(Number(x).toFixed(6));
    n.min = tidy(N.min == null ? min : N.min); n.max = tidy(N.max == null ? max : N.max); n.step = nStep;
    if (N.title) n.title = N.title;
    const v = el("span", "val", fmt(val));
    let cur = Number(val), dirty = false, gesture = null, shownNumber = "";
    const begin = () => { if (!gesture) gesture = { snapshot: snapshot(), dirty: state.dirty }; };
    const cancel = event => {
      if (!gesture) return;
      event.preventDefault(); event.stopPropagation();
      const saved = gesture; gesture = null; dirty = false;
      if (detailPreview) { window.GAMMA_SIMPLE_LIGHT_UI.resetDetail(); return; }
      restore(saved.snapshot); state.dirty = saved.dirty; refreshApplyState();
    };
    w.addEventListener("pointerdown", begin);
    w.addEventListener("focusin", begin);
    w.addEventListener("pointercancel", cancel);
    w.addEventListener("keydown", event => { if (event.key === "Escape") cancel(event); }, true);
    const show = (value, src, requested = src ? value : undefined) => {
      cur = value;
      if (src !== "range") i.value = value;
      if (src !== "num") n.value = shownNumber = to(value).toFixed(dec);
      v.textContent = fmt(value);
      N.onDisplay?.(value, requested);
    };
    show(cur);
    const initial = cur, initialSlider = Number(i.value), initialNumber = Number(n.value);
    const finish = sameDisplayedValue => {
      gesture = null;
      if (!dirty) return;
      dirty = false;
      if (detailPreview && (cur === initial || sameDisplayedValue)) { window.GAMMA_SIMPLE_LIGHT_UI.resetDetail(); return; }
      onChange?.(cur);
    };
    i.oninput = () => { begin(); const next = Number(i.value); if (next === cur) return; dirty = true; show(next, "range"); onInput(cur); };
    i.onchange = () => finish(Number(i.value) === initialSlider);
    n.oninput = () => {
      if (N.commitOnly) return; // Length edits apply only on confirmation, never while typing.
      if (n.value === "") return;                       // 消して打ち直している途中
      const raw = Number(n.value); if (!Number.isFinite(raw)) return;
      const value = from(raw); if (!(value >= min && value <= max)) return;   // 範囲外は確定時に丸める
      begin(); if (value === cur) return; dirty = true; show(value, "num"); onInput(cur);
    };
    const settle = () => {
      // A rounded display is not an edit: preserve legacy precision on focus/blur.
      if (N.commitOnly && n.value === shownNumber) { gesture = null; return; }
      if (N.commitOnly && n.value === "") { show(cur); gesture = null; return; }
      const raw = n.value === "" ? NaN : Number(n.value);
      if (detailPreview && (!Number.isFinite(raw) || raw === initialNumber)) { show(initial); finish(true); return; }
      const want = Number.isFinite(raw) ? E.clamp(from(raw), min, max) : cur;
      const snapped = !N.commitOnly && step > 0 ? E.clamp(Number((Math.round((want - min) / step) * step + min).toFixed(6)), min, max) : want;
      if (snapped !== cur) { dirty = true; show(snapped, undefined, raw); onInput(cur); } else show(cur, undefined, raw);
      finish();
    };
    n.onchange = settle;
    n.onkeydown = (ev) => { if (ev.key === "Enter") { ev.preventDefault(); n.blur(); } };
    w.append(i, n, v);
    return w;
  };
  /* 保存・計算は従来どおりmと正規化座標。表示はm・小数1桁、入力確定時だけ換算する。
     舞台の寸法は後から変わるので、正規化座標の対応表は作るたびに今の寸法で組む。 */
  const metresValue = (metres) => E.finite(metres, 0);
  const metresText = (metres) => `${metresValue(metres).toFixed(1)}m`;
  const numMetres = (min, max, step, title = "長さ(m)") => ({ min: metresValue(min), max: metresValue(max), step: 0.1, decimals: 1, commitOnly: true, to: metresValue, from: metresValue, title });
  const numDepth = () => ({ min: 0, max: metresValue(state.dims.D), step: 0.1, decimals: 1, commitOnly: true, to: (v) => metresValue(v * state.dims.D), from: (value) => E.finite(value, 0) / state.dims.D, title: "奥の壁からの距離(m)" });
  const numAcross = () => ({ min: metresValue(-state.dims.W / 2), max: metresValue(state.dims.W / 2), step: 0.1, decimals: 1, commitOnly: true, to: (v) => metresValue((v - 0.5) * state.dims.W), from: (value) => E.finite(value, 0) / state.dims.W + 0.5, title: "センターからの距離(m)。マイナスが下手" });
  const depthText = (v) => `奥から${metresText(v * state.dims.D)}`;
  const acrossText = (v) => { const x = (v - 0.5) * state.dims.W; return Math.abs(x) < 0.05 ? "中央" : `${x < 0 ? "下手" : "上手"}${metresText(Math.abs(x))}`; };

  /* 模様（ゴボ）の選び方。13個をいつも並べるとパネルが埋まるので、
     いまの模様だけを見せ、押したときだけ一覧を開く（2026-09-13 本人要望「クリックしたらプルダウン」）。
     一覧は浮かせずその場に差し込む——右欄は縦スクロールする枠なので、
     浮かせると枠で切られて下半分が見えなくなる。
     一覧は縦に1行ずつ、丸1個と名前だけ（2026-09-13 本人指定）——横に並べると選択画面が
     横長になり、どれを見ているのか追いにくい。用途の説明は title に逃がす。 */
  function goboPicker(curId, mixed, onPick) {
    const wrap = el("div", "gpick");
    const trig = document.createElement("button");
    trig.type = "button"; trig.className = "gpick-t";
    const face = el("span", "gpick-face"), name = el("span", "gpick-name");
    const g0 = mixed ? null : E.goboById(curId || "none");
    face.innerHTML = !g0 || g0.id === "none" ? '<span class="gx">—</span>' : goboThumb(g0);
    name.textContent = mixed ? "バラバラ" : (g0 && g0.id !== "none" ? g0.name : "なし");
    trig.append(face, name, el("span", "gpick-caret", "▾"));
    const list = el("div", "gpick-list"); list.hidden = true;
    const open = (v) => { list.hidden = !v; trig.setAttribute("aria-expanded", String(v)); };
    open(false);
    wrap.addEventListener("keydown", event => {
      if (list.hidden || event.key !== "Escape" || event.isComposing || event.keyCode === 229) return;
      event.preventDefault(); event.stopPropagation(); open(false); trig.focus({ preventScroll: true });
    });
    trig.onclick = () => { open(list.hidden); trig.focus({ preventScroll: true }); };
    E.GOBOS.forEach((g) => {
      const it = document.createElement("button"); it.type = "button"; it.className = "gpick-i";
      it.setAttribute("aria-pressed", String(!mixed && (curId || "none") === g.id));
      it.title = g.note ? `${g.name}｜${g.note}` : g.name;
      const fc = el("span", "gobo" + (g.id === "none" ? " none" : ""));
      fc.innerHTML = g.id === "none" ? '<span class="gx">—</span>' : goboThumb(g);
      it.append(fc, el("span", "gpick-iname"));
      it.lastChild.textContent = g.name;
      it.onclick = () => { open(false); onPick(g.id); };
      list.append(it);
    });
    wrap.append(trig, list);
    return wrap;
  }
  /* バーンドア／カッターの向きの呼び名（2026-09-14）。床・空中は奥⇄手前、奥の壁・客席は上⇄下。
     まとめて変更では面が混ざるので両方を並記する。 */
  const frameAxisLabels = (surface) => (surface === "back" || surface === "house") ? { w: "幅", h: "高さ" } : { w: "幅", h: "奥行き" };
  const roundSideLabels=labels=>state.rig.simpleLighting?.presetId==='round44'?{...labels,left:'9 時側',right:'3 時側'}:labels;
  const barnLabels = (surface) => roundSideLabels( (surface === "back" || surface === "house") ? { back: "上", front: "下", left: "下手側", right: "上手側" } : { back: "奥側", front: "手前側", left: "下手側", right: "上手側" });
  const BARN_BULK_LABEL = { back: "奥側・上", front: "手前側・下", left: "下手側", right: "上手側" };
  const numShutter = { min: 10, max: 140, step: 5, to: (v) => v * 100, from: (n) => n / 100, title: "光の輪に内接する正方形を100とした%" };
  const shutterText = (v) => `${Math.round(v * 100)}%`;   // 形容（小さめ／輪の外まで）は出さない。数字だけ（2026-09-14 本人指示に合わせる）
  /* バーンドアの数値は数字だけ（2026-09-14 本人指示「開いているとかの情報はいらない」）。
     4本は縦に並べず 2×2 に置く（同指示「縦に2個、横に2個のほうがコンパクト」）。 */
  const barnText = () => "";
  const barnGrid = (labels, valueOf, onInput, onChange) => {
    const g = el("div", "barn2");
    E.BARN_KEYS.forEach((k) => {
      const cell = el("div", "cell"); cell.append(el("span", null, labels[k]));
      cell.append(range(0, 100, 5, valueOf(k), barnText, (v) => onInput(k, v), () => onChange(k)));
      g.append(cell);
    });
    return g;
  };
  /* 形の見本は廃止（2026-09-14 本人指摘「形は幅と奥行きで作れる」）。代わりに回転のつまみ。 */
  const rotText = (v) => (Math.round(v) === 0 ? "まっすぐ" : `${Math.round(v)}°`);
  const rotOf = (sh) => E.clamp(E.finite(sh && sh.rot, 0), -E.SHUTTER_ROT_MAX, E.SHUTTER_ROT_MAX);
  /* ぼけの刻み。実際に使うのは0〜30までで、それ以上は使い道がない（2026-09-13 本人確認）ので
     つまみの上限を30にし、その幅を10等分した。保存する値は今までどおり0〜100のままなので、
     前に保存したデザインもそのまま読める。 */
  const SOFT_MAX = 30, SOFT_STEPS = 10, SOFT_STEP = SOFT_MAX / SOFT_STEPS, SOFT_DEF = 6;  // 既定＝2/10（2026-09-13 本人指定）
  function softText(v) {
    const s = Math.round(v / SOFT_STEP);
    const word = s === 0 ? "くっきり" : s <= 3 ? "ほんのり" : s <= 6 ? "やや柔らかい" : s <= 8 ? "柔らかい" : "とろける";
    return s === 0 ? word : `${word}（${s}/${SOFT_STEPS}）`;
  }
  const softOf = (l) => E.clamp(E.finite(l && l.goboSoft, SOFT_DEF), 0, SOFT_MAX);
  // 中の値は0〜100のままだが、見せ方（◯/10）と数値欄をそろえる
  const numSoft = { min: 0, max: SOFT_STEPS, step: 1, to: (v) => v / SOFT_STEP, from: (n) => n * SOFT_STEP, title: `0〜${SOFT_STEPS}` };
  /* 回す速さの読み方。つまみは速さそのものなので、向き・速さの言葉・1周の秒数で表す
     （2026-09-13 本人指摘「回すは回す速度なのでその用に表示」）。 */
  function spinText(v) {
    const a = Math.abs(v);
    if (a < 3) return "止める";
    const word = a < 15 ? "とてもゆっくり" : a < 35 ? "ゆっくり" : a < 60 ? "ふつう" : a < 85 ? "速い" : "とても速い";
    return `${v > 0 ? "時計回り" : "反時計回り"}　${word}（1周${(360 / (a * 0.36)).toFixed(1)}秒）`;
  }

  /* T字の下の帯。置く操作と選んだ灯体の操作を、図のすぐ下に置く（2026-09-11 本人要望で右欄・左欄から移動）。
     動きモードでは置くことがないので帯ごと隠し、そのぶん図を大きくする。 */
  // 表記は本体の照明パネルに合わせる（吊り／SS／転がし・吊るのはバトン）。2026-09-11 本人指摘
  const PLACE_TOOLS = [["truss", "バトンを渡す"], ["border", "一文字幕を設置"], ["pros", "前一文字"], ["legs", "袖幕"], ["fixture", "吊り"], ["front", "前明かり"], ["side", "SS"], ["floor", "転がし"]];
  /* 幕は灯体の共通設定ではない。配置の道具から開く独立パネルに分け、
     選んだ灯体の右欄を幕の設定で埋めない。 */
  function renderBorderBox(host) {
    if (!host) return;
    const c = state.curtains, d = state.dims;
    host = (() => { const b = el("div", "pbox"); b.append(el("p", "kicker", "一文字幕（バトンごと）")); host.append(b); return b; })();
    /* 一文字幕はバトンごとに1枚ずつ決める（2026-09-13 本人要望）。
       実際の舞台でも、客席の視線に合わせて前の一文字ほど低く吊る。 */
    if (state.rig.trusses.length) {
      host.append(el("p", "kicker sub2", "一文字幕（バトンごと）"));
      state.rig.trusses.forEach((t) => {
        const b = borderSetting(t);
        const nm = `奥から${E.trussRow(state.rig, t.id)}列目${t.label ? "・" + t.label : ""}`;
        host.append(el("p", "hint", `${escapeHtml(nm)}（バトン 約${metresText(E.finite(t.h, 6))})${b.既定のまま ? "" : "・個別に調整"}`));
        host.append(field("下端の高さ", range(0, d.H, 0.1, b.bottom, (v) => `${metresText(v)}${v >= E.finite(t.h, 6) ? "（バトンより上）" : ""}`,
          (v) => { setBorder(t, { bottomM: v }); draw(); }, () => commit(), numMetres(0, d.H, 0.1, "下端の高さ(m)")), true));
        host.append(field("丈", range(0.3, 6, 0.1, b.drop, metresText,
          (v) => { setBorder(t, { dropM: v }); draw(); }, () => commit(), numMetres(0.3, 6, 0.1, "丈(m)")), true));
      });
      const acts = el("div", "seg");
      acts.append(btn("バトンに合わせ直す", () => { state.curtains.perBorder = {}; commit("一文字幕をバトンの高さに合わせ直しました"); }, "small quiet"));
      host.append(field("まとめて", acts, true));
      host.append(field("バトンの手前へ", range(0, 0.2, 0.01, E.clamp(E.finite(c.borderAhead, 0.04), 0, 0.2), (v) => `${metresText(v * d.D)}（全部）`,
        (v) => { c.borderAhead = v; draw(); }, () => commit(),
        { min: 0, max: metresValue(0.2 * d.D), step: 0.1, decimals: 1, commitOnly: true, to: (v) => metresValue(v * d.D), from: (value) => E.finite(value, 0) / d.D, title: "バトンより手前に吊る距離(m)" }), true));
    }
  }

  function renderMaskingBox(host, part) {
    if (!host||state.rig.simpleLighting?.presetId==='round44') return;
    const c = state.curtains, d = state.dims;
    host = (() => { const b = el("div", "pbox"); b.append(el("p", "kicker", part === "legs" ? "袖幕" : "前一文字")); host.append(b); return b; })();
    if (part === "pros" && state.venueMask?.frontBorderPresent === false) {
      host.append(el("p", "hint", "この劇場には前一文字幕がありません"));
      const control = seg([["on", "出す"], ["off", "出さない"]], "off", () => {});
      control.querySelectorAll("button").forEach(b => b.disabled = true); host.append(control); return;
    }
    if (part === "pros") {
      host.append(field("前一文字", seg([["on", "出す"], ["off", "出さない"]], c.pros === false ? "off" : "on", (v) => { c.pros = v === "on"; commit(); }), true));
      if (c.pros !== false) host.append(field("開口の高さ", range(1, d.H, 0.1, E.clamp(E.finite(c.prosH, 6.2), 1, d.H), metresText,
        (v) => { c.prosH = v; draw(); }, () => commit(), numMetres(1, d.H, 0.1, "開口の高さ(m)")), true));
    }
    if (part === "legs") host.append(field("袖幕の入り", range(0, 0.35, 0.01, E.clamp(E.finite(c.legU, 0.08), 0, 0.35), (v) => `両端から${metresText(v * d.W)}`,
      (v) => { c.legU = v; draw(); }, () => commit(),
      { min: 0, max: metresValue(0.35 * d.W), step: 0.1, decimals: 1, commitOnly: true, to: (v) => metresValue(v * d.W), from: (value) => E.finite(value, 0) / d.W, title: "舞台の端から内側へ入れる量(m)" }), true));
  }

  function renderToolStrip() {
    syncDetailDisplayControls();
    const place = $("placebox"); if (!place) return;
    /* 機材設置は配置モードで常に表示する。見出しは状態を持たない固定ラベルにする。 */
    const title = place.querySelector(".ptitle");
    if (title) { title.textContent = "機材設置"; title.style.cursor = "default"; title.removeAttribute("title"); }
    const mirrorPlacement = $("mirror-placement");
    if (mirrorPlacement) {
      mirrorPlacement.setAttribute("aria-pressed", String(Boolean(state.mirrorPlacement)));
      mirrorPlacement.title = state.mirrorPlacement
        ? "左右対称設置オン。灯体を置くと反対側にも同じ灯体を置きます"
        : "灯体を下手／上手または舞台中央線の左右へ同時に置きます";
    }
    place.classList.remove("folded");
    place.hidden = state.mode !== "place";
    if (place.hidden) { $("place-note").textContent = ""; return; }
    const host = $("place-tools"); host.innerHTML = "";
    PLACE_TOOLS.filter(([k])=>state.rig.simpleLighting?.presetId!=='round44'||!['side','front','legs','border','pros'].includes(k)).forEach(([k, t]) => {
      const b = document.createElement("button"); b.type = "button";
      // 選択中は黄色い枠だけで示す。操作名は押した後も変えず、次に何を選んでいるかを保つ。
      b.textContent = t;
      b.title = { truss: "灯体を吊るバトンを渡す", fixture: "選んだバトンに灯体を吊る", front: "客席の上（シーリング・フロントサイド）に灯体を置く", floor: "灯体を床に転がす", side: "灯体を袖（上手／下手）に立てる", border: "一文字幕をバトンごとに設置・調整する", pros: "前一文字を出す・高さを調整する", legs: "袖幕の入りを調整する" }[k];
      b.setAttribute("aria-pressed", String(state.tool === k));
      b.disabled = k === "fixture" && !state.selTruss;
      b.onclick = () => { state.tool = state.tool === k ? null : k; renderAll(); };
      host.append(b);
    });
    /* ホリゾントライトは置き場所が決まっている（奥の壁ぎわ・中央・幅いっぱい）ので、
       クリックして置く道具ではなく「あり／なし」の2択にした（2026-09-13 本人指定）。
       押すと1本作り、もう一度押すとその段のぶんを消す。 */
    const cycHost = $("cyc-tools");
    if (cycHost) {
      cycHost.innerHTML = "";
      [["floor", "ホリゾント床"], ["top", "ホリゾント上"]].forEach(([rung, labelText]) => {
        const has = cycFixtures(rung);
        const b = document.createElement("button"); b.type = "button";
        b.textContent = `${labelText}　${has.length ? "あり" : "なし"}`;
        b.title = has.length ? "押すと外します" : "押すと奥の壁ぎわに1本置きます";
        b.setAttribute("aria-pressed", String(has.length > 0));
        b.onclick = () => toggleCyc(rung);
        cycHost.append(b);
      });
    }
    $("place-note").textContent =
      state.tool === "truss" ? "平面図をクリックすると、その奥行きにバトンを渡します。"
      : state.tool === "fixture" ? "平面図の選んだバトンの上をクリックすると灯体を吊れます。"
      : state.tool === "front" ? "平面図の舞台より手前（客席側の帯）をクリックすると置けます。舞台前からの距離と高さは右で直せます。"
      : state.tool === "floor" ? "平面図の舞台の中をクリックすると転がせます。"
      : state.tool === "side" ? "下手を見る図・上手を見る図をクリックすると、その側の袖に立てられます。"
      : state.tool === "border" ? "右のパネルで、バトンごとの一文字幕を設置・調整します。"
      : state.tool === "pros" ? "右のパネルで、前一文字を調整します。"
      : state.tool === "legs" ? "右のパネルで、袖幕を調整します。"
      : !state.selTruss ? "バトンを選ぶと「吊り」が使えます。" : "";
  }

  /* ---------- 固定灯のシーン間の食い違い ----------
     固定灯は向き・色・広がりが仕込みで決まるので、シーンごとに違っていたら実物では作れない。
     気づかないまま渡すと現場で破綻するので、灯体情報の下に出し続け、どちらへ揃えるかを選ばせる
     （2026-09-11 本人要望。「両方決まっていない限り、ずっと表示」）。 */
  const aimKey = (l) => { const p = (l && l.path) || {}; const q = p.kind === "circle" || p.kind === "eight" ? p.c : p.a; return q ? `${(+q.u).toFixed(2)},${(+q.v).toFixed(2)},${(+(q.hM || 0)).toFixed(1)}` : "-"; };
  const fixedKey = (f, l) => `${l.surface || "floor"}|${aimKey(l)}|${l.color || ""}|${Math.round(E.beamDegOf(f, l))}`;
  function fixedConflicts() {
    const out = [];
    state.rig.fixtures.forEach((f) => {
      if (E.isMoving(f) || (E.isLaser && E.isLaser(f))) return;
      const seen = [];
      state.scenes.forEach((sc) => {
        const l = sc.cue.lights[f.id];
        if (!l || l.on !== true) return;
        const k = fixedKey(f, l);
        const hit = seen.find((x) => x.key === k);
        if (hit) hit.scenes.push(sc.id); else seen.push({ key: k, scenes: [sc.id], light: l });
      });
      if (seen.length > 1) out.push({ f, variants: seen });
    });
    return out;
  }
  function unifyFixed(f, src) {
    state.scenes.forEach((sc) => {
      const l = sc.cue.lights[f.id];
      if (!l || l.on !== true) return;
      sc.cue.lights[f.id] = { ...l, surface: src.surface, color: src.color, path: JSON.parse(JSON.stringify(src.path)) };
    });
    commit(`${label(f.id)}の向き・色・広がりを全シーンでそろえました`);
  }
  function renderFixedConflicts() {
    const host = $("conflicts"); if (!host) return;
    host.innerHTML = "";
    const list = state.mode === "move" ? fixedConflicts() : [];
    host.hidden = !list.length;
    if (!list.length) return;
    const box = el("div", "conflict");
    box.append(el("p", "warn", `⚠ <b>固定灯${list.length}灯</b>が、シーンによって違う向き・色・広がりになっています。固定灯は仕込みで決まるので、実物では<b>シーンごとに変えられません</b>。どれかにそろえてください。`));
    list.forEach(({ f, variants }) => {
      const row = el("div", "cflight");
      // Names belong to the show; translate only generated kind and placement text.
      const mount = f.mount?.type === "position" ? window.GAMMA_LIGHT_MODEL?.positionNames?.record(state.rig, f.mount.positionId) : null;
      const placement = mount
        ? `<span data-no-i18n>${escapeHtml(window.GAMMA_LIGHT_MODEL.positionNames.caption(mount))}</span>・<span>区間内${Math.round(f.mount.t * 100)}%</span>`
        : `<span>${escapeHtml(E.describeMount(f, state.rig))}</span>`;
      row.append(el("p", "cfname", `<span data-no-i18n>${escapeHtml(label(f.id))}</span>（<span>固定</span>）　${placement}`));
      const acts = el("div", "cfacts");
      variants.forEach((v) => {
        const scenes = v.scenes.map((id) => state.scenes.find((sc) => sc.id === id)).filter(Boolean)
          .map((sc) => ({id:sc.id,number:sceneNumberOf(sc),name:sc.name}));
        const names = scenes.map((sc) => `シーン${sc.number}「${sc.name}」`).join("・");
        const l = v.light;
        const b = btn(`${names} にそろえる`, () => unifyFixed(f, l), "small");
        b.dataset.fixedConflictScenes = JSON.stringify(scenes);
        b.dataset.noI18n = ""; // The language renderer formats structured scenes without parsing titles.
        b.title = `狙い＝${l.surface === "air" ? "空中" : l.surface === "back" ? "ホリゾント" : l.surface === "house" ? "客席" : "床"}／広がり${Math.round(E.beamDegOf(f, l))}°`;
        acts.append(b);
      });
      row.append(acts); box.append(row);
    });
    host.append(box);
  }

  /* ---------- まとめて変更（選んだ灯への一括操作） ----------
     本人の言葉:「サーチライトというより選んだライトの一括変更みたいなことがしたい」（2026-09-12）。
     そこで枠の主役を「まとめて変更」にして、サーチライトはその中の<b>動きの型</b>に置いた。
     ・上半分（色・広がり・当てる場所・時間・ずらす刻み）は<b>動かした瞬間に全灯へ入る</b>。軌道は作り直さない。
     ・下半分（動きの型）はボタンを押したときだけ軌道を組み直す。 */
  function bulkEach(ids, fn) {
    ids.forEach((fid, i) => {
      const f = fixtureById(fid); if (!f) return;
      let l = lightOf(fid);
      if (!l || l.on === null || l.on === undefined) { ensureOn(fid); l = lightOf(fid); }   // 未設定は点灯にしてから
      if (!l || l.on !== true) return;                                                       // 消灯は触らない（意図して消してある）
      fn(f, l, i, fid);
    });
  }
  const bulkLive = (ids) => ids.filter((fid) => { const l = lightOf(fid); return l && l.on === true; });

  /* ---------- グラデーション（1灯ずつ色をずらす）----------
     2026-09-14 本人要望で、常時出していた「始めの色／終わりの色」の欄をやめ、
     色見本の列にある〈グラデーション〉から開くポップアップにした。
     操作は<b>選んだ順</b>: 1つ目に押した色が【最初の色】、2つ目が【最後の色】。
     3つ目を押すとまた【最初の色】から入り直す（押し間違えても閉じずに直せる）。
     枠を直接押せば、どちらへ入れるかを選び直せる。
     並び順は「選んだ順」なので、そこだけは文章で明示する（下手→上手ではない）。 */
  function openGradientDialog(lit) {
    const g = state.slGrad;
    const pickState = { from: g.from, to: g.to, next: "from" };
    const chips = [...COLORS, ...state.palette];
    dialog(
      `<p class="ptitle">グラデーション</p>
       <p class="hint">色を2つ、順に押してください。1つ目が【最初の色】、2つ目が【最後の色】になります。
       あいだの灯には2色を混ぜた色が入ります。<b>並ぶ順は選んだ順</b>で、舞台の下手→上手の位置順ではありません。</p>
       <div class="gradslots" id="gslots">
         <button type="button" class="gradslot" data-k="from"><span class="chip" id="gchip-from"></span><span><b>最初の色</b><span>1灯目</span></span></button>
         <button type="button" class="gradslot" data-k="to"><span class="chip" id="gchip-to"></span><span><b>最後の色</b><span>${lit.length}灯目</span></span></button>
       </div>
       <div class="swatches" id="gsw"></div>
       <p class="kicker" style="margin-top:12px">こうなります（${lit.length}灯）</p>
       <div class="gradprev" id="gprev"></div>`,
      [["キャンセル", null, "quiet"],
       [`${lit.length}灯へ配る`, () => {
         g.from = pickState.from; g.to = pickState.to;
         lit.forEach((fid, i) => { const t = lit.length > 1 ? i / (lit.length - 1) : 0; setLight(fid, { color: lerpColor(g.from, g.to, t) }); });
         commit(`${lit.length}灯の色をグラデーションにしました`);
       }, "primary"]]
    );
    const sync = () => {
      ["from", "to"].forEach((k) => {
        const chip = document.getElementById("gchip-" + k);
        if (chip) { chip.style.background = pickState[k]; chip.classList.remove("empty"); }
      });
      document.querySelectorAll("#gslots .gradslot").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === pickState.next)));
      const prev = document.getElementById("gprev"); if (!prev) return;
      prev.innerHTML = "";
      lit.forEach((_, i) => {
        const t = lit.length > 1 ? i / (lit.length - 1) : 0;
        const s = document.createElement("i"); s.style.background = lerpColor(pickState.from, pickState.to, t); prev.append(s);
      });
    };
    const take = (c) => { pickState[pickState.next] = c; pickState.next = pickState.next === "from" ? "to" : "from"; sync(); };
    const sw = document.getElementById("gsw");
    chips.forEach((c) => {
      const b = document.createElement("button"); b.type = "button"; b.style.background = c; b.title = c;
      b.onclick = () => take(c); sw.append(b);
    });
    const pick = document.createElement("input"); pick.type = "color"; pick.className = "mkcolor";
    pick.value = pickState.next === "from" ? pickState.from : pickState.to;
    pick.title = "色を作る";
    pick.onchange = () => take(pick.value);
    sw.append(pick);
    document.querySelectorAll("#gslots .gradslot").forEach((b) => { b.onclick = () => { pickState.next = b.dataset.k; sync(); }; });
    sync();
  }

  /* ホリゾントライトは1本のバーだが、舞台の左端から右端へ並ぶ灯の列として色を配る。
     通常の複数灯グラデーションとは異なり、順番ではなく画面の左→右で固定する。 */
  function openCycGradientDialog(fid) {
    const l = editableLight(fid); if (!l) return;
    const current = cycGradientOf(l) || { from: isHexColor(l.color) ? l.color : "#f2ead6", to: isHexColor(l.color) ? l.color : "#f2ead6" };
    const pickState = { from: current.from, to: current.to, next: "from" };
    const chips = [...COLORS, ...state.palette];
    dialog(
      `<p class="ptitle">ホリゾントライトのグラデーション</p>
       <p class="hint">色を2つ、順に押してください。画面の<b>左端</b>が最初の色、<b>右端</b>が最後の色になります。</p>
       <div class="gradslots" id="gslots">
         <button type="button" class="gradslot" data-k="from"><span class="chip" id="gchip-from"></span><span><b>左端の色</b><span>画面の左</span></span></button>
         <button type="button" class="gradslot" data-k="to"><span class="chip" id="gchip-to"></span><span><b>右端の色</b><span>画面の右</span></span></button>
       </div>
       <div class="swatches" id="gsw"></div>
       <p class="kicker" style="margin-top:12px">こうなります</p>
       <div class="gradprev" id="gprev"></div>`,
      [["キャンセル", null, "quiet"],
       ["左から右へ配る", () => {
         setLight(fid, { color: pickState.from, cycGradient: { from: pickState.from, to: pickState.to } });
         commit("ホリゾントライトの色を左から右へグラデーションにしました");
       }, "primary"]]
    );
    const sync = () => {
      ["from", "to"].forEach((k) => {
        const chip = document.getElementById("gchip-" + k);
        if (chip) { chip.style.background = pickState[k]; chip.classList.remove("empty"); }
      });
      document.querySelectorAll("#gslots .gradslot").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === pickState.next)));
      const prev = document.getElementById("gprev"); if (!prev) return;
      prev.innerHTML = "";
      for (let i = 0; i < 20; i++) { const s = document.createElement("i"); s.style.background = lerpColor(pickState.from, pickState.to, i / 19); prev.append(s); }
    };
    const take = (c) => { pickState[pickState.next] = c; pickState.next = pickState.next === "from" ? "to" : "from"; sync(); };
    const sw = document.getElementById("gsw");
    chips.forEach((c) => { const b = document.createElement("button"); b.type = "button"; b.style.background = c; b.title = c; b.onclick = () => take(c); sw.append(b); });
    const pick = document.createElement("input"); pick.type = "color"; pick.className = "mkcolor"; pick.value = pickState.next === "from" ? pickState.from : pickState.to;
    pick.title = "色を作る"; pick.onchange = () => take(pick.value); sw.append(pick);
    document.querySelectorAll("#gslots .gradslot").forEach((b) => { b.onclick = () => { pickState.next = b.dataset.k; sync(); }; });
    sync();
  }

  function renderBulk(host, ids) {
    if (ids.length < 2) return;
    const sp = state.sl, d = state.dims;
    const movers = slMovers(ids);
    const lit = bulkLive(ids);
    /* つまみは「いまの灯の値」を映す。映さないと、14°で仕込んだ灯を選んだのに
       つまみだけ8°を指し、型を当てた瞬間に勝手に細くなる（実測で気づいた）。
       全灯そろっているときだけ引き取る（バラバラなら前の値のまま見出しに「バラバラ」と出す）。 */
    const allSame = (arr) => arr.length > 0 && arr.every((x) => x === arr[0]);
    {
      const degs = ids.map((fid) => Math.round(E.beamDegOf(fixtureById(fid), lightOf(fid) || {})));
      if (allSame(degs)) sp.beamDeg = E.clamp(degs[0], 4, 70);
      const secs = movers.map((fid) => { const l = lightOf(fid); return l && l.on === true ? (l.periodSec == null ? SPEED_SEC[l.speed] || 2 : l.periodSec) : null; }).filter((x) => x != null);
      if (allSame(secs)) sp.periodSec = E.clamp(secs[0], 1, 30);
      const offs = movers.map((fid) => { const l = lightOf(fid); return l && l.on === true ? E.finite(l.offsetSec, 0) : null; }).filter((x) => x != null);
      if (offs.length > 1) { const step = Math.round((offs[1] - offs[0]) * 10) / 10; if (step >= 0 && step <= 3 && offs.every((o, k) => Math.abs(o - k * step) < 0.06)) sp.stepSec = step; }
    }
    const box = el("div", "slbox");
    const add = (n) => box.append(n);
    const bulkHead = el("div", "bulk-head");
    bulkHead.append(el("p", "kicker", `まとめて変更（${ids.length}灯）`));
    const bulkActions = el("div", "bulk-actions");
    bulkActions.append(btn("全部オン", () => { ids.forEach(turnOn); commit(`${ids.length}灯をオンにしました`); }, "small"),
      btn("全部オフ", () => { ids.forEach((fid) => setLight(fid, { on: false })); commit(`${ids.length}灯をオフにしました`); }, "small quiet"));
    bulkHead.append(bulkActions);
    add(bulkHead);
    /* 欄の並びは単灯と同じ箱構成にそろえる（2026-09-13 本人要望）:
       ①光の色 → ②当てる場所（位置オートメーションを含む） → ③光の強さ → ④光の広がり。
       オン・オフだけは単灯と違って右上のボタンが使えないので、箱の前に置く。 */
    const sub = (title) => { const b = el("div", "pbox"); if (title) b.append(el("p", "kicker", title)); add(b); return b; };
    /* 単灯と同じで、オートメーションは項目ごとに見る（2026-09-13 本人指定）。
       位置＝軌道が「動きなし」以外／強さ＝levelTo がある／広がり＝beamDegTo がある。 */
    const litLight = (fid) => { const l = lightOf(fid); return l && l.on === true ? l : null; };
    const posMovers = movers.filter((fid) => { const l = litLight(fid); return l && (l.path || {}).kind !== "still"; });
    const lvMovers = movers.filter((fid) => { const l = litLight(fid); return l && l.levelTo != null; });
    const spMovers = movers.filter((fid) => { const l = litLight(fid); return l && l.beamDegTo != null; });
    const allPos = movers.length > 0 && posMovers.length === movers.length;
    const allLv = movers.length > 0 && lvMovers.length === movers.length;
    const allSp = movers.length > 0 && spMovers.length === movers.length;
    const movingMovers = movers.filter((fid) => { const l = litLight(fid); return l && ((l.path || {}).kind !== "still" || l.levelTo != null || l.beamDegTo != null); });
    const someMoving = movingMovers.length > 0;

    let colourBox;
    const colourMoving=movers.some(fid=>litLight(fid)?.colorTo != null);
    // ① 光の色。単灯と同じ並び（既定6色＋作った色＋色を作る）を、そのまま全灯へ入れる
    {
      const b = colourBox = sub(colourMoving ? "始点の色" : "光の色");
      b.dataset.colourPanel="bulk";
      const cols = new Set(lit.map((fid) => (lightOf(fid).color || "").toLowerCase()));
      const cur = cols.size === 1 ? [...cols][0] : "";
      const put = (c, quiet) => { bulkEach(ids, (f, l, i, fid) => setLight(fid, { color: c })); quiet ? draw() : commit(`${ids.length}灯の色を変えました`); };
      const swatch = (c, custom) => {
        const sb = document.createElement("button"); sb.type = "button"; sb.className = custom ? "custom" : "";
        sb.style.background = c; sb.title = custom ? `作った色 ${c}` : c;
        sb.setAttribute("aria-pressed", String(cur === c.toLowerCase()));
        sb.onclick = () => put(c); return sb;
      };
      const sw = el("div", "swatches");
      COLORS.forEach((c) => sw.append(swatch(c, false)));
      state.palette.forEach((c) => sw.append(swatch(c, true)));
      const pick = document.createElement("input"); pick.type = "color"; pick.className = "mkcolor";
      pick.value = /^#[0-9a-f]{6}$/i.test(cur) ? cur : "#ffd27a";
      pick.title = "色を作って全灯へ入れる";
      bindDetailColor(pick, () => put(pick.value, true), () => {
        const c = pick.value.toLowerCase();
        if (!isKnownPresetColor(c) && !state.palette.some((x) => x.toLowerCase() === c)) {
          state.palette.push(c); if (state.palette.length > 12) state.palette.shift();
        }
        put(c);
      });
      sw.append(pick);
      /* 1灯ずつ色をずらす（グラデーション）。2026-09-14 本人要望で、色見本の列の最後に置いた
         〈グラデーション〉からポップアップを開く形にした（始めの色・終わりの色を常時出す欄はやめた）。
         ポップアップでは<b>選んだ順</b>に【最初の色】【最後の色】へ入る。 */
      if (lit.length >= 2) sw.append(btn("グラデーション", () => openGradientDialog(lit), "gradbtn", `${lit.length}灯へ色を順に配る`));
      b.append(sw);
    }

    /* ①' 終点の色（2026-09-28 本人「後回しを全部」）。ムービングだけ。単灯パネルと同じ「オートメーション」の切替＋色の列で、選んだ全灯へ入れる。 */
    if (movers.length) {
      const colMovers = movers.filter((fid) => { const l = litLight(fid); return l && l.colorTo != null; });
      const allCol = colMovers.length === movers.length;
      const b = colourBox;
      const head = el("div", "pboxhead colour-automation");
      head.append(switchBtn(allCol, allCol ? "色が動きの中で移っています。押すと全灯止めます" : colMovers.length ? "一部だけ移っています。押すと全灯そろえます" : "押すと全灯の動きの終点に色を置きます（位置と同じ位相で色が移ります）", () => {
        if (allCol) { bulkEach(movers, (f, l) => { delete l.colorTo; }); commit(`${movers.length}灯の色の動きを止めました`); }
        else { bulkEach(movers, (f, l) => { if (l.colorTo == null) l.colorTo = /^#[0-9a-f]{6}$/i.test(l.color || "") ? l.color : "#f2ead6"; }); commit(`${movers.length}灯の終点に色を置きました（終点の色を選んでください）`); }
      }));
      b.prepend(head);
      if (colMovers.length) {
        b.append(el("p","kicker","終点の色"));
        const tos = new Set(colMovers.map((fid) => (lightOf(fid).colorTo || "").toLowerCase()));
        const curTo = tos.size === 1 ? [...tos][0] : "";
        const putTo = (c, quiet) => { colMovers.forEach((fid) => { const l = lightOf(fid); if (l) l.colorTo = c; }); quiet ? draw() : commit(`${colMovers.length}灯の終点の色を変えました`); };
        const sw2 = el("div", "swatches");
        const swatch2 = (c, custom) => {
          const sb = document.createElement("button"); sb.type = "button"; sb.className = custom ? "custom" : "";
          sb.style.background = c; sb.title = custom ? `作った色 ${c}` : c;
          sb.setAttribute("aria-pressed", String(curTo === c.toLowerCase()));
          sb.onclick = () => putTo(c); return sb;
        };
        COLORS.forEach((c) => sw2.append(swatch2(c, false)));
        state.palette.forEach((c) => sw2.append(swatch2(c, true)));
        const pick2 = document.createElement("input"); pick2.type = "color"; pick2.className = "mkcolor";
        pick2.value = /^#[0-9a-f]{6}$/i.test(curTo) ? curTo : "#ffd27a"; pick2.title = "終点の色を作って全灯へ入れる";
        bindDetailColor(pick2, () => putTo(pick2.value, true), () => putTo(pick2.value.toLowerCase()));
        sw2.append(pick2); b.append(sw2);
      }
    }

    // ② 当てる場所。ムービングの位置オートメーションもこの箱にまとめる。
    let aimBox = null;
    {
      const b = aimBox = sub("狙い");
      const surs = new Set(lit.map((fid) => lightOf(fid).surface || "floor"));
      b.append(field(surs.size > 1 ? "バラバラ" : null,
        seg([["floor", "床"], ["back", "ホリゾント"], ["house", "客席"], ["air", "空中"]], surs.size === 1 ? [...surs][0] : null, (v) => {
          bulkEach(ids, (f, l, i, fid) => {
            setLight(fid, { surface: v }); restyleToSurface(fid);
            const l2 = lightOf(fid); if (l2.path && (l2.path.kind === "circle" || l2.path.kind === "eight")) l2.path.plane = (v === "back" || v === "house") ? "frontVertical" : v === "floor" ? "horizontal" : (l2.path.plane || "horizontal");
          });
          commit(`${ids.length}灯の狙いを変えました`);
        }, "aim-surfaces"), true));
    }

    /* ③ 光の強さ。0は消灯と同じ（2026-09-13 本人決定）。目盛りはリニアのままで、
       見える明るさへの効き方だけを環境設定のカーブで決める。 */
    {
      const b = sub(movers.length ? null : "光量");
      if (movers.length) {
        const head = el("div", "pboxhead"); head.append(el("p", "kicker", "光量"));
        head.append(switchBtn(allLv, allLv ? "光量が動いています。押すと全灯止めます" : lvMovers.length ? "一部だけ動いています。押すと全灯そろえます" : "押すと全灯の光量に始点と終点を置きます", () => {
          if (allLv) { bulkEach(movers, (f, l) => { delete l.levelTo; if (l.strobe) l.strobe = { ...l.strobe, on: false }; }); commit(`${movers.length}灯の光量の動きを止めました`); }
          else {
            /* 明滅は強さのオートメーションの中身（2026-09-13 本人要望）。既定は点滅しない設定で入れる。 */
            bulkEach(movers, (f, l) => { l.levelTo = levelOf(l); const st = l.strobe || {}; l.strobe = { on: true, kind: st.kind || "soft", hz: E.finite(st.hz, 6), duty: E.finite(st.duty, 50), depth: E.finite(st.depth, 0) }; });
            commit(`${movers.length}灯の光量に始点と終点を置きました`);
          }
        }));
        b.append(head);
      }
      const fmtLv = (v) => (v <= 0 ? "0%（消灯）" : `${Math.round(v)}%（${LEVEL_WORD(v)}）`);
      const lvs = new Set(lit.map((fid) => Math.round(levelOf(lightOf(fid)))));
      const same = lvs.size <= 1;
      const cur = same && lvs.size === 1 ? [...lvs][0] : 100;
      b.append(field(lvMovers.length ? (same ? "始点" : "始点（バラバラ）") : (same ? null : "バラバラ"),
        range(0, 100, 1, cur, fmtLv,
          (v) => { bulkEach(ids, (f, l) => { l.level = v; }); requestDraw(); },
          () => commit(`${ids.length}灯の光量を変えました`)), true));
      if (lvMovers.length) {
        const tos = new Set(lvMovers.map((fid) => Math.round(E.clamp(E.finite((lightOf(fid) || {}).levelTo, levelOf(lightOf(fid))), 0, 100))));
        const sameTo = tos.size <= 1, curTo = sameTo && tos.size === 1 ? [...tos][0] : 100;
        b.append(field(sameTo ? "終点" : "終点（バラバラ）",
          range(0, 100, 1, curTo, fmtLv,
            (v) => { lvMovers.forEach((fid) => { const l = lightOf(fid); if (l) l.levelTo = v; }); requestDraw(); },
            () => commit(`${lvMovers.length}灯の終点の光量を変えました`)), true));
      }
      /* 明滅（旧「ストロボ」）は強さのオートメーションの中身。入れている灯があるときだけ出す。
         種類は〈ストロボ〉＝旧「くっきり」／〈やわらかい〉の2択（2026-09-13 本人指定）。 */
      if (lvMovers.length) {
        const setStrobeAll = (patch) => bulkEach(lvMovers, (f, l) => { l.strobe = { ...l.strobe, on: true, ...patch }; });
        const kinds = new Set(lvMovers.map((fid) => ((lightOf(fid) || {}).strobe || {}).kind || "soft"));
        const sameKind = kinds.size <= 1, curKind = sameKind ? [...kinds][0] : "soft";
        /* 「型」パネルで足した形（ちらつき・稲妻など）を選んだ灯は、この2択のどちらでもない。
           押されていない帯だけだと何が起きているか読めないので、いまの形を見出しに出す。 */
        const KIND_NAME = { sharp: "ストロボ", soft: "やわらかい", rampUp: "だんだん明るく", rampDown: "だんだん暗く", flicker: "ちらつき", lightning: "稲妻", heartbeat: "鼓動" };
        const kindLabel = !sameKind ? "種類（バラバラ）" : (curKind === "sharp" || curKind === "soft") ? "種類" : `種類（${KIND_NAME[curKind] || curKind}）`;
        b.append(field(kindLabel, seg([["sharp", "ストロボ"], ["soft", "やわらかい"]], curKind, (v) => { setStrobeAll({ kind: v }); commit(`${lvMovers.length}灯の明滅の種類を変えました`); }), true));
        const hzs = new Set(lvMovers.map((fid) => Math.round(E.clamp(E.finite(((lightOf(fid) || {}).strobe || {}).hz, 6), 0.5, 20) * 2)));
        const sameHz = hzs.size <= 1, curHz = sameHz ? [...hzs][0] / 2 : 6;
        b.append(field(sameHz ? "速さ" : "速さ（バラバラ）", range(0.5, 20, 0.5, curHz, (v) => `1秒に${v % 1 === 0 ? v : v.toFixed(1)}回`, (v) => setStrobeAll({ hz: v }), () => commit(`${lvMovers.length}灯の明滅の速さを変えました`)), true));
        if (curKind === "sharp") {
          const duties = new Set(lvMovers.map((fid) => Math.round(E.clamp(E.finite(((lightOf(fid) || {}).strobe || {}).duty, 50), 5, 95))));
          const sameDuty = duties.size <= 1, curDuty = sameDuty ? [...duties][0] : 50;
          b.append(field(sameDuty ? "点灯の長さ" : "点灯の長さ（バラバラ）", range(5, 95, 5, curDuty, (v) => `${Math.round(v)}%`, (v) => setStrobeAll({ duty: v }), () => commit(`${lvMovers.length}灯の点灯の長さを変えました`)), true));
        } else {
          const depths = new Set(lvMovers.map((fid) => Math.round(E.clamp(E.finite(((lightOf(fid) || {}).strobe || {}).depth, 0), 0, 100))));
          const sameDepth = depths.size <= 1, curDepth = sameDepth ? [...depths][0] : 0;
          b.append(field(sameDepth ? "沈む深さ" : "沈む深さ（バラバラ）", range(0, 100, 5, curDepth, (v) => `${Math.round(v)}%${v < 5 ? "（点滅なし）" : ""}`, (v) => setStrobeAll({ depth: v }), () => commit(`${lvMovers.length}灯の沈む深さを変えました`)), true));
        }
      }
    }

    /* ④ 光の広がり。ムービングはシーンごとの値（light.beamDeg）、固定灯は仕込みの値（fixture.beamDeg）へ入れる。
       混ざって選ばれていても、それぞれ正しいほうへ入る（本人要望の「太さを一括で」）。 */
    {
      const b = sub(movers.length ? null : "光の広がり");
      if (movers.length) {
        const head = el("div", "pboxhead"); head.append(el("p", "kicker", "光の広がり"));
        head.append(switchBtn(allSp, allSp ? "広がりが動いています。押すと全灯止めます" : spMovers.length ? "一部だけ動いています。押すと全灯そろえます" : "押すと全灯の広がりに始点と終点を置きます", () => {
          if (allSp) { bulkEach(movers, (f, l) => { delete l.beamDegTo; }); commit(`${movers.length}灯の広がりの動きを止めました`); }
          else { bulkEach(movers, (f, l) => { l.beamDegTo = E.beamDegOf(f, l); }); commit(`${movers.length}灯の広がりに始点と終点を置きました`); }
        }));
        b.append(head);
      }
      const fmtDeg = (v) => `${Math.round(v)}°（${v < 12 ? "細い" : v < 26 ? "普通" : v < 45 ? "広い" : "とても広い"}）`;
      const degs = ids.map((fid) => Math.round(E.beamDegOf(fixtureById(fid), lightOf(fid) || {})));
      const same = allSame(degs);
      /* 範囲は選んだ灯の種類ごとの範囲を合わせたもの（2026-10-05 D3）。今の値は必ず含む。 */
      const bulkRg = ids.reduce((acc, fid) => { const f = fixtureById(fid); if (!f) return acc;
        const r = beamRangeFor(f, E.beamDegOf(f, lightOf(fid) || {})); return { min: Math.min(acc.min, r.min), max: Math.max(acc.max, r.max) }; },
        { min: 70, max: 4 });
      if (bulkRg.min > bulkRg.max) { bulkRg.min = 4; bulkRg.max = 70; }
      const now = E.clamp(same ? degs[0] : E.finite(sp.beamDeg, degs[0]), bulkRg.min, bulkRg.max);
      const put = (v, quiet) => {
        sp.beamDeg = v;
        bulkEach(ids, (f, l) => { if (E.isMoving(f)) l.beamDeg = v; else f.beamDeg = v; });
        quiet ? draw() : commit();
      };
      b.append(field(spMovers.length ? (same ? "始点" : "始点（バラバラ）") : (same ? null : "バラバラ"),
        range(bulkRg.min, bulkRg.max, 1, now, fmtDeg, (v) => put(v, true), () => put(E.finite(sp.beamDeg, now))), true));
      if (spMovers.length) {
        const tos = new Set(spMovers.map((fid) => { const l = lightOf(fid) || {}; return Math.round(E.clamp(E.finite(l.beamDegTo, E.beamDegOf(fixtureById(fid), l)), 5, 55)); }));
        const sameTo = tos.size <= 1, curTo = sameTo && tos.size === 1 ? [...tos][0] : 24;
        b.append(field(sameTo ? "終点" : "終点（バラバラ）",
          range(5, 55, 1, curTo, fmtDeg,
            (v) => { spMovers.forEach((fid) => { const l = lightOf(fid); if (l) l.beamDegTo = v; }); draw(); },
            () => commit(`${spMovers.length}灯の終点の広がりを変えました`)), true));
      }
      const edgeValues = ids.map((fid) => Math.round(E.opticalSoftnessOf(fixtureById(fid), lightOf(fid))));
      const edgeSame = allSame(edgeValues), edgeNow = edgeSame ? edgeValues[0] : BEAM_EDGE_SOFTNESS_DEFAULT;
      b.append(field(edgeSame ? "ボケ感" : "ボケ感（バラバラ）",
        range(0, 10, 1, edgeNow, (v) => `${Math.round(v)}/10（${v < 3 ? "くっきり" : v < 7 ? "普通" : "やわらかい"}）`,
          (v) => { bulkEach(ids, (f, l) => { l.beamEdgeSoftness = v; }); draw(); },
          () => commit(`${ids.length}灯の光の輪郭を変えました`)), true));

      /* 光だまりの大きさをそろえる（2026-09-17 本人要望「灯によって広がり方が違う。そろえて操れるようにしたい」）。
         広がり（角度）が同じでも、狙い先が遠い灯ほど光だまりは大きくなる（半径＝距離×tan(広がり/2)）。
         実測: 仕込み全灯16°でも床の光だまりは半径0.55m〜1.23mまで開いていた。
         そこで角度ではなく<b>直径</b>を決め、灯ごとに必要な角度 2·atan(半径/距離) を割り出して当てる。
         斜めから射す灯は床で楕円に伸びる。そろうのは光の太さ（軸に直角の直径）で、楕円の伸びは残る。 */
      {
        const round1 = (v) => Math.round(v * 10) / 10;
        const throwOf = (fid) => {
          const f = fixtureById(fid), l = lightOf(fid);
          if (!f || !l || l.on !== true) return null;
          const S = fixtureWorld(f), T = targetAt(fid, state.play.t);
          if (!S || !T) return null;
          const d = Math.hypot(T.x - S.x, T.y - S.y, T.z - S.z);
          return d > 0.05 ? { f, l, d, dia: 2 * E.spotRadiusM(S, T, E.beamDegOf(f, l)) } : null;
        };
        const lit = ids.map(throwOf).filter(Boolean);
        if (lit.length) {
          const dias = lit.map((t) => round1(t.dia));
          const poolSame = allSame(dias);
          if (poolSame) sp.poolM = E.clamp(dias[0], 0.3, 12);
          const input = document.createElement("input");
          input.type = "number"; input.className = "numin"; input.min = 0.3; input.max = 12; input.step = 0.1;
          input.value = E.clamp(E.finite(sp.poolM, 2), 0.3, 12).toFixed(1);
          input.title = "そろえたい光だまりの直径（m）";
          const readVal = () => E.clamp(round1(E.finite(input.value, 2)), 0.3, 12);
          const put = (v) => { sp.poolM = v; input.value = v.toFixed(1); };
          input.onchange = () => put(readVal());
          const apply = () => {
            const want = readVal(); put(want);
            let over = 0;
            lit.forEach((t) => {
              const want2 = (2 * Math.atan((want / 2) / t.d) * 180) / Math.PI;
              const rg = beamRangeFor(t.f, E.beamDegOf(t.f, t.l));
              const v = E.clamp(round1(want2), rg.min, rg.max);
              if (Math.abs(v - want2) > 0.05) over += 1;
              if (E.isMoving(t.f)) t.l.beamDeg = v; else t.f.beamDeg = v;
            });
            const off = ids.length - lit.length;
            commit(`${lit.length}灯の光だまりを直径${want.toFixed(1)}mにそろえました`
              + (over ? `（${over}灯はズームの限界まで動かしても届きません）` : "")
              + (off ? `／消灯中の${off}灯はそのまま` : ""));
          };
          const row = el("div", "poolrow");
          row.append(btn("−", () => put(E.clamp(round1(readVal() - 0.1), 0.3, 12)), "small", "小さく"), input,
            btn("＋", () => put(E.clamp(round1(readVal() + 0.1), 0.3, 12)), "small", "大きく"),
            btn("そろえる", apply, "", "選んだ灯それぞれの狙い先までの距離から広がりを割り出し、光だまりの大きさをそろえます"));
          b.append(field("光だまりの直径", row, true));
          b.append(el("p", "hint", `${poolSame ? `いま ${dias[0].toFixed(1)}m` : `いま ${Math.min(...dias).toFixed(1)}〜${Math.max(...dias).toFixed(1)}m（バラバラ）`}。狙い先までの距離が灯ごとに違うので、同じ広がりでも大きさは変わります。いまの狙い先で計算します。`));
        }
      }
    }

    // ⑤ 模様（ゴボ）。選んだ灯すべてへ同じ模様を入れる
    {
      const b = sub("模様（ゴボ）");
      const set = new Set(lit.map((fid) => (lightOf(fid) || {}).gobo || "none"));
      const cur = set.size === 1 ? [...set][0] : "";
      b.append(goboPicker(cur, set.size > 1, (id) => {
        bulkEach(ids, (f, l, i, fid) => setLight(fid, { gobo: id }));
        commit(`${ids.length}灯の模様を変えました`);
      }));
      if (cur && cur !== "none") {
        const spins = new Set(lit.map((fid) => Math.round(E.clamp(E.finite((lightOf(fid) || {}).goboSpin, 0), -100, 100))));
        const same = spins.size <= 1, now = same && spins.size === 1 ? [...spins][0] : 0;
        b.append(field(same ? "回す速さ" : "回す速さ（バラバラ）", range(-100, 100, 5, now, spinText,
          (v) => { bulkEach(ids, (f, l) => { l.goboSpin = v; }); draw(); }, () => commit(`${ids.length}灯の回す速さを変えました`)), true));
        const angs = new Set(lit.map((fid) => Math.round(E.clamp(E.finite((lightOf(fid) || {}).goboAngle, 0), 0, 360))));
        const sameAng = angs.size <= 1, nowAng = sameAng && angs.size === 1 ? [...angs][0] : 0;
        b.append(field(sameAng ? "向き" : "向き（バラバラ）", range(0, 360, 5, nowAng, (v) => `${Math.round(v)}°`,
          (v) => { bulkEach(ids, (f, l) => { l.goboAngle = v; }); draw(); }, () => commit(`${ids.length}灯の模様の向きを変えました`)), true));
        const softs = new Set(lit.map((fid) => Math.round(softOf(lightOf(fid)) / SOFT_STEP) * SOFT_STEP));
        const sameSoft = softs.size <= 1, nowSoft = sameSoft && softs.size === 1 ? [...softs][0] : SOFT_DEF;
        b.append(field(sameSoft ? "ぼけ" : "ぼけ（バラバラ）", range(0, SOFT_MAX, SOFT_STEP, nowSoft, softText,
          (v) => { bulkEach(ids, (f, l) => { l.goboSoft = v; }); draw(); }, () => commit(`${ids.length}灯の模様のぼけを変えました`), numSoft), true));
      }
    }

    // ⑤' カッター（選んだ全灯）／バーンドア（固定灯だけ）（2026-09-14）
    {
      const b = sub(null);
      const ons = lit.map((fid) => E.shutterActive(lightOf(fid)));
      const allOn = ons.length > 0 && ons.every(Boolean), anyOn = ons.some(Boolean);
      const head = el("div", "pboxhead"); head.append(el("p", "kicker", "カッター"));
      head.append(switchBtn(allOn, allOn ? "押すと全灯のカッターを外します" : anyOn ? "一部だけ切っています。押すと全灯そろえて切ります" : "押すと全灯を四角に切ります", () => {
        if (allOn) { bulkEach(ids, (f, l) => { if (l.shutter) l.shutter = { ...l.shutter, on: false }; }); commit(`${ids.length}灯のカッターを外しました`); }
        else { bulkEach(ids, (f, l) => { l.shutter = E.newShutter(l.shutter ? { ...l.shutter, on: true } : {}); }); commit(`${ids.length}灯を四角に切りました`); }
      }, "四角に切る"));
      b.append(head);
      if (anyOn) {
        const on = lit.filter((fid) => E.shutterActive(lightOf(fid)));
        const ws = new Set(on.map((fid) => Math.round(lightOf(fid).shutter.w * 100))), hs = new Set(on.map((fid) => Math.round(lightOf(fid).shutter.h * 100)));
        const sameW = ws.size <= 1, sameH = hs.size <= 1;
        b.append(field(sameW ? "幅" : "幅（バラバラ）", range(E.SHUTTER_MIN, E.SHUTTER_MAX, 0.05, sameW ? [...ws][0] / 100 : 1, shutterText,
          (v) => { bulkEach(on, (f, l) => { l.shutter.w = v; }); draw(); }, () => commit(`${on.length}灯のカッターの幅を変えました`), numShutter), true));
        b.append(field(sameH ? "奥行き・高さ" : "奥行き・高さ（バラバラ）", range(E.SHUTTER_MIN, E.SHUTTER_MAX, 0.05, sameH ? [...hs][0] / 100 : 1, shutterText,
          (v) => { bulkEach(on, (f, l) => { l.shutter.h = v; }); draw(); }, () => commit(`${on.length}灯のカッターの奥行きを変えました`), numShutter), true));
        const rots = new Set(on.map((fid) => Math.round(rotOf(lightOf(fid).shutter))));
        const sameR = rots.size <= 1;
        b.append(field(sameR ? "回転" : "回転（バラバラ）", range(-E.SHUTTER_ROT_MAX, E.SHUTTER_ROT_MAX, 5, sameR ? [...rots][0] : 0, rotText,
          (v) => { bulkEach(on, (f, l) => { l.shutter.rot = v; }); draw(); }, () => commit(`${on.length}灯のカッターの回転を変えました`)), true));
      }
    }
    {
      const fixed = ids.map(fixtureById).filter((f) => f && !E.isMoving(f) && f.mount.type !== "cyc");
      if (fixed.length) {
        const b = sub(`バーンドア（固定灯${fixed.length}灯）`);
        const same = (k) => new Set(fixed.map((f) => Math.round(E.barnOf(f)[k] * 100)));
        const LB = {}; E.BARN_KEYS.forEach((k) => { LB[k] = same(k).size <= 1 ? roundSideLabels(BARN_BULK_LABEL)[k] : `${roundSideLabels(BARN_BULK_LABEL)[k]}（バラバラ）`; });
        b.append(barnGrid(LB, (k) => { const v = same(k); return v.size === 1 ? [...v][0] : 0; },
          (k, v) => { fixed.forEach((f) => { f.barn = { ...E.barnOf(f), [k]: v / 100 }; }); draw(); }, () => commit(`${fixed.length}灯のバーンドアを変えました`)));
        if (fixed.some((f) => E.barnActive(f))) b.append(btn("全部開く", () => { fixed.forEach((f) => { delete f.barn; }); commit(`${fixed.length}灯のバーンドアを開きました`); }, "small quiet"));
      }
    }

    /* ② 当てる場所の中に位置オートメーションをまとめる（ムービングを選んでいるときだけ）。
       ここは<b>位置だけ</b>を入り切りする。
       強さ・広がりは③④のスイッチが持つ（2026-09-13 本人指定）。
       運び方（時間・ずらす刻み）は3つで共通なので、どれかが動いていれば下に出す。 */
    if (movers.length) {
      const b = aimBox || sub("狙い");
      const head = el("div", "pboxhead"); head.append(el("p", "kicker", "位置"));
      head.append(switchBtn(allPos,
        allPos ? "位置が動いています。押すと全灯を止めます（いまの位置で止まります）"
          : posMovers.length ? "一部だけ動いています。押すと全灯そろって動かします"
          : "押すと全灯の位置に始点と終点を置きます",
        () => {
          if (allPos) {
            bulkEach(movers, (f, l) => { const pt = currentPoint(l); l.path = { kind: "still", a: { ...pt } }; });
            commit(`${movers.length}灯の位置の動きを止めました（いまの位置で止まっています）`);
          } else {
            bulkEach(movers, (f, l, i, fid) => { if (((lightOf(fid) || {}).path || {}).kind === "still") setKind(fid, "line"); });
            commit(`${movers.length}灯の位置に始点と終点を置きました`);
          }
        }));
      b.append(head);
      /* 軌道の形。まとめて変更では「どれかにそろえる」だけを出す（1灯ずつの始点・終点は単灯側で決める）。
         型から作りたいときは下の「動きの型（サーチライト・組）」を使う。②から移設（2026-09-13 本人指摘）。 */
      if (posMovers.length) {
        const kinds = new Set(posMovers.map((fid) => ((lightOf(fid) || {}).path || {}).kind || "still"));
        b.append(field(kinds.size > 1 ? "軌道（バラバラ）" : "軌道",
          seg([["line", "往復"], ["circle", "円"], ["eight", "8の字"]], kinds.size === 1 ? [...kinds][0] : null, (v) => {
            bulkEach(posMovers, (f, l, i, fid) => setKind(fid, v));
            commit(`${posMovers.length}灯の軌道を変えました`);
          }), true));
      }
      if (someMoving) {
        b.append(el("p", "kicker sub2", "動きの時間（位置・光量・広がりで共通）"));
        // 1往復（1周）の時間とオフセットの刻み。動きを持つムービングだけに入る
        b.append(field("秒で決める", range(1, 30, 0.5, sp.periodSec, (v) => `${v.toFixed(1)}秒`, (v) => { sp.periodSec = v; bulkEach(movers, (f, l) => { l.periodSec = v; }); draw(); }, () => commit())));
        b.append(field("ずらす刻み", range(0, 3, 0.1, sp.stepSec, (v) => (v < 0.05 ? "ずらさない（全灯そろう）" : `${v.toFixed(1)}秒ずつ`), (v) => {
          sp.stepSec = v; let i = 0; bulkEach(movers, (f, l) => { l.offsetSec = Math.round(i * v * 10) / 10; i += 1; }); draw();
        }, () => commit())));
      }

      const addP = (n) => b.append(n);   // 位置に関する設定は「当てる場所」の箱にまとめる
      /* --- 動きの型と組の動きを1つにまとめ、位置オートメーションの中へ入れた（2026-09-14 本人要望）---
         どちらも「複数のムービングをどう連携させるか」なので、別々のアコーディオンに分けず
         1つにした。対象はムービングだけ。既定は畳んだまま（2026-09-13 本人要望）。
         組の状態（編集中かどうか）も見出しに出したいので、gs / same は開く前に読む。 */
      const accHead = (text, key, onToggle) => {
        const open = state.slOpen[key];
        const h = el("p", "kicker sub2 accordion");
        h.innerHTML = `<span class="accicon">${open ? "▾" : "▸"}</span>${text}`;
        h.onclick = () => { state.slOpen[key] = !state.slOpen[key]; if (onToggle) onToggle(); else renderInspector(); };
        addP(h);
        return open;
      };
      if (movers.length >= 2) {
        const live = () => state.slLive === movers.join(",");
        const touch = () => { if (live()) applySearchlight(movers, true); };
        const settle = () => { if (live()) commit(); };
        const hNow = slHeight(movers);
        const gs = [...new Set(movers.map((id) => groupOf(id)).filter(Boolean))];
        const same = gs.length === 1 && gs[0].members.length === movers.length && movers.every((id) => gs[0].members.includes(id));
        const open = accHead(`動きの型・組の動き（ムービング${movers.length}灯）${live() ? "　当たっています" : same ? "　組を編集中" : ""}`, "search");
        if (open) {
          addP(field("連携", seg(SL_FORMS, sp.form, (v) => { sp.form = v; if (live()) applySearchlight(movers); else renderAll(); }), true));
          addP(field(sp.form === "cone" ? "散らす幅" : "振り幅", range(0.2, 1, 0.05, sp.span, (v) => `舞台幅の${Math.round(v * 100)}%（約${metresText(v * d.W)}）`, (v) => { sp.span = v; touch(); }, settle)));
          /* 高さ0＝床を舐める。バトンに吊ったムービングは下にしか振れないので、これが既定（2026-09-12 本人指摘）。 */
          addP(field("高さ", range(0, d.H, 0.1, hNow, (v) => (v <= 0.05 ? "0.0m" : `${metresText(v)}（空中）`), (v) => { sp.hM = v; touch(); }, settle, numMetres(0, d.H, 0.1, "高さ(m)"))));
          addP(field("奥行き", range(0, 1, 0.05, slDepth(), (v) => `${metresText(v * d.D)}（${v < 0.3 ? "奥" : v > 0.7 ? "前" : "中ほど"}）`, (v) => { sp.vv = v; touch(); }, settle, numDepth())));
          if (sp.form !== "cone") addP(field("切り返し", seg([["linear", "リニア"], ["ease", "イーズ"]], sp.easing, (v) => { sp.easing = v; if (live()) applySearchlight(movers); else renderAll(); })));
          addP(btn(live() ? `${movers.length}灯に当て直す` : `${movers.length}灯にこの型を当てる`, () => applySearchlight(movers), "primary"));
          /* ここから組の動き。軌道はそのままに、灯どうしの関係だけ足す
             （固定灯は動かないので対象はムービングだけ）。 */
          addP(el("p", "kicker sub2", "組の動き（軌道はそのままに、灯どうしの関係だけ足す）"));
          const REL = [["together", "一緒に動く"], ["mirror", "鏡のように動く"], ["sequential", "順番に動く"], ["fan", "扇に開く・閉じる"], ["cross", "交差して入れ替わる"]];
          if (same) {
            const g = gs[0];
            addP(field("動き方", seg(REL, g.compose || g.relation, (v) => makeGroup(g.members, v)), true));
            if (g.relation === "sequential") addP(field("ずらす時間", range(100, 1500, 50, g.delayMs, (v) => `${(v / 1000).toFixed(2)}秒ずつ`, (v) => { g.delayMs = v; draw(); }, () => commit())));
            const ol = el("div", "seg col grouplist");
            g.members.forEach((m, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = `${i + 1}. ${label(m)} ${fixtureById(m).name || ""}${i > 0 ? "　▲ 前へ" : ""}`; b.onclick = () => { if (i > 0) { [g.members[i - 1], g.members[i]] = [g.members[i], g.members[i - 1]]; commit(); } }; ol.append(b); });
            addP(field("この組の灯体", ol, true));
            addP(btn("組を解散する", () => { cue().groups = cue().groups.filter((x) => x !== g); g.members.forEach((m) => setLight(m, { groupId: null })); commit("組を解散しました"); }, "small quiet"));
          } else {
            addP(field("動き方", seg(REL, null, (v) => makeGroup(movers, v)), true));
          }
        }
      }
    }

    host.append(box);
  }

  function renderLaserInspector(host, ids) {
    if (!LE || !LUI || !ids.length) return;
    const active = ids.filter((id) => { const f = fixtureById(id); return f && E.isLaser && E.isLaser(f); });
    if (active.length !== ids.length) { host.append(el("p", "warn", "レーザー機材のみを選択してください")); return; }
    const drafts = new Map(active.map(id => {
      const aim = defaultAim(fixtureById(id));
      return [id, lightOf(id) || pendingLightDraft(id, E.newLightCue({ on: false, surface: aim.surface,
        path: { kind: "still", a: aim.a }, color: LE.COLORS[0], laser: { effect: "fan", spanDeg: 0, rollDeg: 0 } }))];
    }));
    const getLight = id => lightOf(id) || drafts.get(id);
    const lights = active.map(getLight), same = (get, fallback) => {
      const values = lights.map((l) => get(l) == null ? fallback : get(l));
      return values.every((v) => v === values[0]) ? values[0] : null;
    };
    const patchLaser = (patch) => active.forEach((id) => { const l = getLight(id); l.laser = { effect: "fan", spanDeg: 0, rollDeg: 0, ...(l.laser || {}), ...patch }; });
    host.append(el("p", "kicker", `${LUI.heading}${active.length > 1 ? `　${active.length}台` : `　${escapeHtml(label(active[0]))}`}`));
    if (lights.every(l => l.on !== true)) host.append(el("p", "hint off-edit-note", "消灯中・設定のみ編集"));
    const canonicalEffect = (id) => id === "beam" ? "fan" : LUI.EFFECT_ORDER.includes(id) ? id : "fan";
    const effect = same((l) => canonicalEffect((l.laser || {}).effect), "fan") || "fan";
    const cards = el("div", "laser-cards");
    LUI.EFFECT_ORDER.forEach((id) => { const b = document.createElement("button"); b.type = "button"; b.textContent = LE.EFFECTS[id].name; b.setAttribute("aria-pressed", String(effect === id));
      b.onclick = () => {
        const currentSpan = same((l) => LE.finite((l.laser || {}).spanDeg, 0), 0);
        const start = id === "fan" && effect === "fan" && currentSpan != null ? currentSpan : LE.EFFECTS[id].span;
        const patch = { effect: id, spanDeg: start };
        if (autoCount) patch.spanDegTo = id === "tunnel" ? 6 : 0;
        patchLaser(patch);
        commit(`${active.length}台のレーザーを${LE.EFFECTS[id].name}にしました`);
      }; cards.append(b); });
    const kindBox = el("div", "pbox"); kindBox.append(el("p", "kicker", "形"), cards); host.append(kindBox);
    const colorBox = el("div", "pbox"); colorBox.append(el("p", "kicker", "レーザーカラープリセット"));
    const currentPreset = same((l) => l.laserColorPreset, null);
    const presets = el("div", "laser-color-presets");
    LASER_COLOR_PRESETS.forEach((preset) => {
      const b = document.createElement("button"); b.type = "button";
      b.style.setProperty("--laser-colors", preset.colors.join(", "));
      b.setAttribute("aria-pressed", String(currentPreset === preset.id));
      b.title = `${preset.name}を選ぶ`;
      b.innerHTML = `<i aria-hidden="true"></i><span>${preset.name}</span>`;
      b.onclick = () => {
        active.forEach((id) => {
          const l = getLight(id);
          if (l) { l.color = preset.colors[0]; l.laserColorPreset = preset.id; }
          else cue().lights[id] = E.newLightCue({ on: false, color: preset.colors[0], laserColorPreset: preset.id });
        });
        commit(`${active.length}台のレーザーを${preset.name}にしました`);
      };
      presets.append(b);
    });
    colorBox.append(presets, el("p", "laser-warning", "複色は静止した色分けです。色以外の設定や動きは変えません。")); host.append(colorBox);
    const aimBox = el("div", "pbox"); aimBox.append(el("p", "kicker", "狙い"));
    const surface = same((l) => l.surface, "air");
    aimBox.append(field(surface == null ? "バラバラ" : null, seg([["floor", "床"], ["back", "ホリゾント"], ["house", "客席"], ["air", "空中"]], surface, (v) => {
      active.forEach((fid) => { Object.assign(getLight(fid), { surface: v }); restyleToSurface(fid); }); commit(`${active.length}台のレーザーの狙いを変えました`);
    }, "aim-surfaces"), true)); host.append(aimBox);
    const settings = el("div", "pbox");
    const autoCount = lights.filter((l) => (l.laser || {}).spanDegTo != null).length;
    const autoOn = autoCount === lights.length;
    const settingsHead = el("div", "pboxhead"); settingsHead.append(el("p", "kicker", "見え方"));
    settingsHead.append(switchBtn(autoOn,
      autoOn ? "広がりが往復しています。押すと止めます" : autoCount ? "一部だけ動いています。押すと全部そろえて往復させます" : "押すと広がりを往復させます",
      () => {
        if (autoOn) active.forEach((id) => { const l = getLight(id); if (l && l.laser) delete l.laser.spanDegTo; });
        else active.forEach((id) => {
          const l = getLight(id), laser = l.laser || {};
          const autoMin = effect === "tunnel" ? 6 : 0, autoMax = LE.finite(LE.EFFECTS[effect].max, effect === "tunnel" ? 60 : 120);
          const start = LE.clamp(LE.finite(laser.spanDeg, 0), autoMin, autoMax);
          l.laser = { effect: "fan", rollDeg: 0, ...laser, spanDegTo: start <= autoMin ? LE.EFFECTS[effect].span : autoMin, easing: laser.easing || "ease" };
        });
        commit(`${active.length}台のレーザーの広がり${autoOn ? "を止めました" : "を往復させました"}`);
      }));
    settings.append(settingsHead);
    const span = same((l) => (l.laser || {}).spanDeg, LE.EFFECTS[effect].span);
    const lo = effect === "tunnel" ? 6 : 0, hi = LE.finite(LE.EFFECTS[effect].max, effect === "tunnel" ? 60 : 120);
    const spanLabel = autoCount ? (span == null ? "始点（バラバラ）" : "始点") : (span == null ? "広がり（バラバラ）" : "広がり");
    settings.append(field(spanLabel, range(lo, hi, 5, LE.clamp(span == null ? LE.EFFECTS[effect].span : span, lo, hi),
      (v) => v <= 0 ? "0°（ビーム）" : `${Math.round(v)}°`, (v) => { patchLaser({ spanDeg: v, effect }); draw(); }, () => commit()), true));
    if (autoCount) {
      const spanTo = same((l) => (l.laser || {}).spanDegTo, lo);
      settings.append(field(spanTo == null ? "終点（バラバラ）" : "終点", range(lo, hi, 5, LE.clamp(spanTo == null ? LE.EFFECTS[effect].span : spanTo, lo, hi),
        (v) => v <= 0 ? "0°（ビーム）" : `${Math.round(v)}°`, (v) => { patchLaser({ spanDegTo: v }); draw(); }, () => commit()), true));
    }
    const roll = same((l) => (l.laser || {}).rollDeg, 0);
    settings.append(field(roll == null ? "面の角度（バラバラ）" : "面の角度", range(-90, 90, 5, roll == null ? 0 : roll,
      (v) => `${Math.round(v)}°`, (v) => { patchLaser({ rollDeg: v }); draw(); }, () => commit()), true));
    if (autoCount) {
      const easing = same((l) => (l.laser || {}).easing, "ease") || "ease";
      settings.append(field("切り返し", seg([["linear", "リニア"], ["ease", "イーズ"]], easing, (v) => { patchLaser({ easing: v }); commit(); }), true));
      const seconds = same((l) => l.periodSec == null ? Math.max(0.4, E.periodMs(l) / 1000) : l.periodSec, 3);
      settings.append(field("秒で決める", range(0.4, 30, 0.1, seconds == null ? 3 : seconds, (v) => `${v.toFixed(1)}秒`,
        (v) => { active.forEach((id) => { const l = getLight(id); l.periodSec = v; }); draw(); }, () => commit()), true));
      const offset = same((l) => E.finite(l.offsetSec, 0), 0);
      settings.append(field("オフセット", range(-10, 10, 0.1, offset == null ? 0 : offset,
        (v) => Math.abs(v) < 0.05 ? "なし" : `${v > 0 ? "+" : ""}${v.toFixed(1)}秒`,
        (v) => { active.forEach((id) => { const l = getLight(id); l.offsetSec = v; }); draw(); }, () => commit()), true));
    }
    host.append(settings);
    const strength = el("div", "pbox"); strength.append(el("p", "kicker", "光量"));
    const level = same((l) => levelOf(l), 100);
    strength.append(field(level == null ? "バラバラ" : null, range(0, 100, 1, level == null ? 100 : level,
      (v) => `${Math.round(v)}%`, (v) => { active.forEach((id) => { const l = getLight(id); l.level = v; }); requestDraw(); }, () => commit()), true));
    host.append(strength);

    /* ---- 狙いの動き（位置オートメーション・サーチライト・組の動き） ----
       2026-09-15設計の時点で「中心方向・動き・時計は既存のものを流用」する想定だったが、
       レーザーが isMoving の判定から外れていたため接続されていなかった
       （狙いは常に時刻0で固定＝動かない。2026-09-17 本人依頼で接続）。
       ここはムービング用（renderBulk の「動きの型・組の動き」）と同じ仕組みをそのまま開くだけで、
       レーザー専用の新しい概念は作らない（既存パス往復・円・8の字／組＝一緒に動く・鏡・順番・扇・交差）。 */
    {
      const sp = state.sl, d = state.dims;
      const b = el("div", "pbox");
      const addP = (n) => b.append(n);
      addP(el("p", "kicker", "狙いの動き"));
      const posActive = active.filter((id) => ((getLight(id) || {}).path || {}).kind !== "still");
      const allPos = active.length > 0 && posActive.length === active.length;
      const head = el("div", "pboxhead"); head.append(el("p", "kicker sub2", "位置"));
      head.append(switchBtn(allPos,
        allPos ? "狙いが動いています。押すと全灯を止めます（いまの位置で止まります）"
          : posActive.length ? "一部だけ動いています。押すと全灯そろって動かします"
          : "押すと全灯の狙いに始点と終点を置きます",
        () => {
          if (allPos) {
            active.forEach((id) => { const l = getLight(id); const pt = currentPoint(l); l.path = { kind: "still", a: { ...pt } }; });
            commit(`${active.length}台のレーザーの狙いの動きを止めました（いまの位置で止まっています）`);
          } else {
            active.forEach((id) => { if (((getLight(id) || {}).path || {}).kind === "still") setKind(id, "line", getLight(id)); });
            commit(`${active.length}台のレーザーの狙いに始点と終点を置きました`);
          }
        }));
      addP(head);
      if (posActive.length) {
        const kinds = new Set(posActive.map((id) => ((getLight(id) || {}).path || {}).kind || "still"));
        addP(field(kinds.size > 1 ? "軌道（バラバラ）" : "軌道",
          seg([["line", "往復"], ["circle", "円"], ["eight", "8の字"]], kinds.size === 1 ? [...kinds][0] : null, (v) => {
            posActive.forEach((id) => setKind(id, v, getLight(id)));
            commit(`${posActive.length}台のレーザーの軌道を変えました`);
          }), true));
        addP(el("p", "kicker sub2", "動きの時間（位置・広がりで共通）"));
        addP(field("秒で決める", range(1, 30, 0.5, sp.periodSec, (v) => `${v.toFixed(1)}秒`,
          (v) => { sp.periodSec = v; active.forEach((id) => { getLight(id).periodSec = v; }); draw(); }, () => commit())));
        addP(field("ずらす刻み", range(0, 3, 0.1, sp.stepSec, (v) => (v < 0.05 ? "ずらさない（全灯そろう）" : `${v.toFixed(1)}秒ずつ`), (v) => {
          sp.stepSec = v; let i = 0; active.forEach((id) => { const l = getLight(id); l.offsetSec = Math.round(i * v * 10) / 10; i += 1; }); draw();
        }, () => commit())));
      }
      if (active.length >= 2) {
        const live = () => state.slLive === active.join(",");
        const touch = () => { if (live()) applySearchlight(active, true); };
        const settle = () => { if (live()) commit(); };
        const hNow = slHeight(active);
        const gs = [...new Set(active.map((id) => groupOf(id)).filter(Boolean))];
        const sameGroup = gs.length === 1 && gs[0].members.length === active.length && active.every((id) => gs[0].members.includes(id));
        const open = state.slOpen.laserSearch;
        const h = el("p", "kicker sub2 accordion");
        h.innerHTML = `<span class="accicon">${open ? "▾" : "▸"}</span>動きの型・組の動き（レーザー${active.length}台）${live() ? "　当たっています" : sameGroup ? "　組を編集中" : ""}`;
        h.onclick = () => { state.slOpen.laserSearch = !state.slOpen.laserSearch; renderInspector(); };
        addP(h);
        if (open) {
          addP(field("連携", seg(SL_FORMS, sp.form, (v) => { sp.form = v; if (live()) applySearchlight(active); else renderAll(); }), true));
          addP(field(sp.form === "cone" ? "散らす幅" : "振り幅", range(0.2, 1, 0.05, sp.span, (v) => `舞台幅の${Math.round(v * 100)}%（約${metresText(v * d.W)}）`, (v) => { sp.span = v; touch(); }, settle)));
          addP(field("高さ", range(0, d.H, 0.1, hNow, (v) => (v <= 0.05 ? "0.0m" : `${metresText(v)}（空中）`), (v) => { sp.hM = v; touch(); }, settle, numMetres(0, d.H, 0.1, "高さ(m)"))));
          addP(field("奥行き", range(0, 1, 0.05, slDepth(), (v) => `${metresText(v * d.D)}（${v < 0.3 ? "奥" : v > 0.7 ? "前" : "中ほど"}）`, (v) => { sp.vv = v; touch(); }, settle, numDepth())));
          if (sp.form !== "cone") addP(field("切り返し", seg([["linear", "リニア"], ["ease", "イーズ"]], sp.easing, (v) => { sp.easing = v; if (live()) applySearchlight(active); else renderAll(); })));
          addP(btn(live() ? `${active.length}台に当て直す` : `${active.length}台にこの型を当てる`, () => applySearchlight(active), "primary"));
          addP(el("p", "kicker sub2", "組の動き（軌道はそのままに、灯どうしの関係だけ足す）"));
          const REL = [["together", "一緒に動く"], ["mirror", "鏡のように動く"], ["sequential", "順番に動く"], ["fan", "扇に開く・閉じる"], ["cross", "交差して入れ替わる"]];
          if (sameGroup) {
            const g = gs[0];
            addP(field("動き方", seg(REL, g.compose || g.relation, (v) => makeGroup(g.members, v)), true));
            if (g.relation === "sequential") addP(field("ずらす時間", range(100, 1500, 50, g.delayMs, (v) => `${(v / 1000).toFixed(2)}秒ずつ`, (v) => { g.delayMs = v; draw(); }, () => commit())));
            const ol = el("div", "seg col grouplist");
            g.members.forEach((m, i) => { const gb = document.createElement("button"); gb.type = "button"; gb.textContent = `${i + 1}. ${label(m)} ${fixtureById(m).name || ""}${i > 0 ? "　▲ 前へ" : ""}`; gb.onclick = () => { if (i > 0) { [g.members[i - 1], g.members[i]] = [g.members[i], g.members[i - 1]]; commit(); } }; ol.append(gb); });
            addP(field("この組の灯体", ol, true));
            addP(btn("組を解散する", () => { cue().groups = cue().groups.filter((x) => x !== g); g.members.forEach((m) => setLight(m, { groupId: null })); commit("組を解散しました"); }, "small quiet"));
          } else {
            addP(field("動き方", seg(REL, null, (v) => makeGroup(active, v)), true));
          }
        }
      }
      host.append(b);
    }
  }

  /* パネル右上のオン・オフ。1灯を選んでいるときだけ出す。
     押すたびに切り替わる1つのボタンにした（2026-09-13 本人要望）——未設定と消灯を分けて見せず、
     「いま光っているか」だけを示す。未設定の灯を押したら、その場で点いた状態から始める。 */
  /* 位置・強さ・広がりのオートメーション等で使う切り替え。
     状態はスイッチの位置と aria-pressed で示し、項目名だけを残す。 */
  function switchBtn(on, title, onToggle, word) {
    const b = document.createElement("button"); b.type = "button"; b.className = "ontoggle fieldswitch";
    b.setAttribute("aria-pressed", String(on)); b.title = title;
    const w = word === undefined ? "オートメーション" : word;
    b.innerHTML = `<b>${w ? `<span class="swlab">${w}</span>` : ""}</b><span class="sw" aria-hidden="true"></span>`;
    b.onclick = onToggle; return b;
  }

  function syncLightToggle(ids) {
    const tgl = $("lighttoggle"), panel = $("panel-insp"); if (!tgl || !panel) return;
    const fid = state.mode === "move" && ids.length === 1 && !isBallFixture(ids[0]) ? ids[0] : null;   // 球は「回す／止める」の seg で操作する
    tgl.hidden = !fid;
    if (!fid) { tgl.onclick = null; return; }
    const on = isLit(lightOf(fid));
    tgl.setAttribute("aria-pressed", String(on));
    tgl.setAttribute("aria-label", on ? `${label(fid)}を消す` : `${label(fid)}を点ける`);
    tgl.title = on ? `${label(fid)}は点いています。押すと消えます` : `${label(fid)}は消えています。押すと点きます`;
    tgl.onclick = () => { if (isLit(lightOf(fid))) setLight(fid, { on: false }); else turnOn(fid); commit(); };
  }

  function toggleSolo() {
    if (state.mode !== "move") return;
    if (!state.sel.size) {
      state.solo = false;
      toast("灯体を選ぶとソロにできます");
      renderAll();
      return;
    }
    state.solo = !state.solo;
    renderAll();
  }

  /* ---------- LXキュー（本番で読み上げる番号） ----------
     いまの明かり一式（そのシーンの cue）を「セクション-シーン-連番」で登録する（2026-09-13 本人要望）。
     セクション1・シーン1なら 1-1-1 → 1-1-2 → … と連番だけが増える。
     番号はシーンが持ち（`sc.lx = {section, no}`）、登録した明かりはシーンの中に並ぶ（`sc.lxq`）。
     登録は「いまの明かりの控え」なので、あとから呼び出すと作業中の明かりへ書き戻す。 */
  const lxOf = (sc) => {
    const lx = (sc && sc.lx) || {};
    return { section: E.clamp(Math.round(E.finite(lx.section, 1)), 1, 99),
      no: E.clamp(Math.round(E.finite(lx.no, state.scenes.indexOf(sc) + 1)), 1, 99) };
  };
  const lxList = (sc) => (sc && Array.isArray(sc.lxq) ? sc.lxq : []);
  const editLx = (edit) => window.GAMMA_LIGHT_EDITOR ? window.GAMMA_LIGHT_EDITOR.editLx(edit) : edit();
  const sceneNumberOf = sc => {const n=sc?.stageNumber || `${lxOf(sc).section}-${lxOf(sc).no}`;return n.includes("-")?n:`1-${n}`;};
  const lxNo = (sc, seq) => { const x = lxOf(sc); return `${x.section}-${x.no}-${seq}`; };
  /* Labels share the host's pure projection; seq is the authored progression order. */
  const allCueNos = () => state.scenes.flatMap(sc => lxList(sc).map(q => q.no)).filter(no => E.cueNoValid(no));
  const cueNamingHelper = () => window.SHOSAI_CUE_SHEET || (parent !== window ? parent.SHOSAI_CUE_SHEET : null);
  const qLabel = (q) => cueNamingHelper()?.lightCueDisplayMap({scenes:state.scenes}, state.cueNaming || "scene").get(q?.id) || qSceneLabel(q);
  function qSceneLabel(q) {
    const sc = state.scenes.find(row => lxList(row).includes(q));
    return sc ? `Q${sceneNumberOf(sc)}-${lxSorted(sc).indexOf(q) + 1}` : "Q?";
  }
  const lxSorted = (sc) => [...lxList(sc)].sort((a,b) => E.finite(a.seq,0) - E.finite(b.seq,0));
  function ensureCueNumbers() {
    const used = new Set();
    let changed = false;
    state.scenes.forEach((sc) => {
      [...lxList(sc)].sort((a, b) => E.finite(a.seq, 0) - E.finite(b.seq, 0)).forEach((q) => {
        const v = E.cueNoValue(q.no);
        if (Number.isFinite(v) && !used.has(v)) { used.add(v); return; }
        const next = E.cueNumberNext([...used]);
        if (!q.legacyNo) q.legacyNo = lxNo(sc, E.finite(q.seq, 1));
        q.no = next; used.add(Number(next)); changed = true;
      });
    });
    return changed;
  }
  /* ショー全体の並び（番号順）。略語の「前の状態」と自動送りの「次のキュー」に使う。 */
  const lxAllSorted = () => state.scenes.flatMap((sc, si) => lxSorted(sc).map(q => ({q, sc, si})));
  const lxNextInShow = (id) => { const all = lxAllSorted(); const i = all.findIndex((x) => x.q.id === id); return i >= 0 ? all.slice(i+1).find(x=>x.q.enabled!==false)||null : null; };
  const lxPrevCueOf = (id) => { const all = lxAllSorted(); const i = all.findIndex((x) => x.q.id === id); return i > 0 ? all[i - 1].q.cue : { lights: {}, groups: [] }; };
  const cueJson = (c) => JSON.stringify({ ...(c || {}), lights: (c && c.lights) || {}, groups: (c && c.groups) || [] });
  /* 閲覧中のQは表示専用。旧データの lxEditing は保存値として保持する。
     null＝どのキューにも入っていない下書き。 */
  const lxEditingOf = (sc) => { const id = sc && (viewedCue(sc)?.id || sc.lxEditing); return id && lxList(sc).some((q) => q.id === id) ? id : null; };
  const lxEditingQ = (sc) => { const id = lxEditingOf(sc); return id ? lxList(sc).find((q) => q.id === id) : null; };
  /* 閲覧中のQは直接編集。旧データのシーンcueは実際に変えた場合だけQへ書き戻す。 */
  function lxSyncEditing() {
    const previous = readSnapshot(baseline).scenes;
    state.scenes.forEach(sc => {
      const q = lxEditingQ(sc), before = previous.find(row => row.id === sc.id);
      if(q && !viewedCue(sc) && cueJson(before?.cue) !== cueJson(sc.cue)) q.cue = JSON.parse(cueJson(sc.cue));
    });
  }

  /* LXキューパネルが見ているシーン。連動していれば「いま編集しているシーン」、
     切ってあれば固定した番号（2026-09-13 本人要望）。 */
  const lxSceneIndex = () => (state.lxLink ? state.sceneIndex : E.clamp(Math.round(E.finite(state.lxScene, 0)), 0, state.scenes.length - 1));
  const lxScene = () => state.scenes[lxSceneIndex()];
  /* パネルから登録・呼び出しをしたら、そのシーンを画面にも出す——
     何をしたのか見えないまま値だけ変わるのを避ける。連動しているときは何も起きない。 */
  const lxGoto = (i) => lxGotoScene(i);
  /* その LXキュー の編集に入る。画面の明かりを中身で置き換え、編集中の印を移す。
     一覧の行クリックと、図の上の中央にある前後ボタンの両方から呼ぶ（2026-09-13）。 */
  /* ---------- キューの時間（2026-09-27 テスト用ビルド） ----------
     LXキューへ移るとき（GO）、そのキューの timing（フェード・遅れ・カーブ・スナップ・MIB）に従って
     前の明かりから次の明かりへ移る。時計は GO からの実時間（tGo）。動きの時計（state.play.t）とは別。
     描画は blendCues が返す「描画用キュー」を読むだけ。編集（commit）が入ったらフェードは打ち切る。 */
  let lxFade = null, lxFadeRaf = 0;
  const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  /* 自動送り（v2-1）: GO のあと、そのキューの follow に従って次のキュー（番号順・シーンをまたいでよい）を自動で出す。
     編集（commit）・別の GO・停止で取り消す。 */
  let lxFollow = null;   // { timer, targetId, at, label }
  function lxFollowCancel() { if (lxFollow) { clearTimeout(lxFollow.timer); lxFollow = null; } }
  function lxFollowSchedule(q) {
    lxFollowCancel();
    const delay = E.followDelayMs(q.follow, q.timing);
    const next = lxNextInShow(q.id);
    if (delay === null || !next) return;
    lxFollow = { targetId: next.q.id, si: next.si, at: nowMs() + delay, label: qLabel(next.q),
      timer: setTimeout(() => { const t = lxFollow; lxFollow = null; if (t) lxEnterCue(t.si, t.targetId, { auto: true }); }, delay) };
    lxFadeStatus();
  }
  /* v2-4: 手で進める（クロスフェーダー相当）。つまみを触ると時計を止め、つまみの位置＝GOからの経過にする。 */
  const lxFadeElapsedMs = () => (lxFade ? (lxFade.manual ? lxFade.manualMs : nowMs() - lxFade.startedAt) : 0);
  function lxFadeCue() {
    if (!lxFade) return null;
    if (lxFade.sceneIndex !== state.sceneIndex) { lxFadeStop(); return null; }
    const elapsed=lxFadeElapsedMs(),blackout=lxFade.blackoutSeconds;
    const entering=blackout!=null&&elapsed>=blackout*1000;
    const prev=entering?{lights:{},groups:[]}:lxFade.prev;
    const target=blackout!=null&&!entering?{lights:{},groups:[]}:visibleCue(scene());
    const timing=blackout==null?lxFade.timing:entering?{fadeInSec:3,fadeOutSec:3,curve:"linear",mib:true}:{fadeInSec:0,fadeOutSec:blackout*.2,curve:"linear",mib:true};
    const res = E.blendCues(prev, target, { timing, tGoMs: entering?elapsed-blackout*1000:elapsed, tFxMs: state.play.t, dims: state.dims, fixtures: state.rig.fixtures, rig: state.rig, motion: state.motion });
    if (blackout!=null&&!entering)return res.cue;
    if (res.done && !lxFade.manual) { lxFadeStop(); return null; }
    if (res.done) return null;
    return res.cue;
  }
  function lxFadeSetManual(ms) {
    if (!lxFade) return;
    lxFade.manual = true; lxFade.manualMs = E.clamp(ms, 0, lxFade.total);
    if (lxFollow) lxFollowCancel();   // 手で進めている間は自動送りを止める
    draw(); lxFadeStatus();
  }
  function lxFadeRelease() {
    if (!lxFade) return;
    /* 自動へ戻す: いまの位置から実時間で続きを進める */
    lxFade.startedAt = nowMs() - lxFade.manualMs; lxFade.manual = false;
    lxFadeStatus();
  }
  function lxFadeStop() { lxFade = null; if (lxFadeRaf) { cancelAnimationFrame(lxFadeRaf); lxFadeRaf = 0; } lxFadeStatus(); if (lxFollow && !lxFollowRaf) lxFollowRaf = requestAnimationFrame(lxFollowTick); }
  let lxFollowRaf = 0;
  function lxFollowTick() { lxFollowRaf = 0; if (!lxFollow) { lxFadeStatus(); return; } lxFadeStatus(); lxFollowRaf = requestAnimationFrame(lxFollowTick); }
  function lxFadeStart(prevCue, timing, sceneIndex, blackoutSeconds) {
    lxFadeStop();
    const total = blackoutSeconds!=null ? blackoutSeconds*1000+3000 : E.transitionMsFor(prevCue,visibleCue(scene()),timing,{dims:state.dims,rig:state.rig,fixtures:state.rig.fixtures,motion:state.motion});
    if (total <= 0) { draw(); return; }
    lxFade = { prev: prevCue, timing, sceneIndex, startedAt: nowMs(), total, blackoutSeconds };
    draw();lxFadeStatus();
    const tick = () => { if (!lxFade) return; if (!state.play.on) draw(); lxFadeStatus(); lxFadeRaf = requestAnimationFrame(tick); };
    lxFadeRaf = requestAnimationFrame(tick);
  }
  /* 残り秒数をパネルの上に出す（ヘッダーの小さな記号だけに頼らない）。 */
  function lxFadeStatus() {
    let el2 = $("lxfade-status");
    if (!el2) { const host = $("lxqbox"); if (!host) return; el2 = document.createElement("p"); el2.id = "lxfade-status"; el2.className = "hint"; el2.style.cssText = "margin:4px 0 0;color:#df6433;font-weight:600;min-height:1.2em"; host.parentNode.insertBefore(el2, host); }
    const parts = [];
    if (lxFade) {
      const remain = Math.max(0, (lxFade.total - lxFadeElapsedMs()) / 1000);
      if (!lxFade.manual && lxFade.blackoutSeconds == null && E.transitionMs(lxFade.timing) <= 0) {
        const key="灯体の向きを切り替え中 · 残り {time}（明るさはカット）";
        const text=window.GAMMA_UI_TEXT?.(key,document.documentElement.lang || "ja") || key;
        parts.push(text.replace("{time}",durationText(remain)));
      } else parts.push(`${lxFade.manual ? "手で進めています" : "切替中"} … 残り ${durationText(remain)}（${lxTimingText(lxFade.timing)}）`);
    }
    if (lxFollow) { const remain = Math.max(0, (lxFollow.at - nowMs()) / 1000); parts.push(`→ 続けて ${lxFollow.label}（${durationText(remain)} 後）`); }
    if (!parts.length) { el2.textContent = ""; el2.hidden = true; lxManualSlider(false); return; }
    el2.hidden = false; el2.textContent = parts.join("　");
    lxManualSlider(Boolean(lxFade));
  }
  /* 手で進めるつまみ（v2-4）。切替中だけ状態の下に出す。離しても位置に留まり、「自動に戻す」で続きが進む。 */
  function lxManualSlider(show) {
    let wrap = $("lxfade-manual");
    if (!show) { if (wrap) wrap.hidden = true; return; }
    if (!wrap) {
      const host = $("lxqbox"); if (!host) return;
      wrap = document.createElement("div"); wrap.id = "lxfade-manual"; wrap.className = "field"; wrap.style.cssText = "margin:2px 0 6px;display:grid;grid-template-columns:minmax(0,1fr);gap:6px;align-items:center;font-size:12px";
      const lab = document.createElement("span"); lab.textContent = "手で進める"; lab.style.whiteSpace = "nowrap";
      const r = document.createElement("input"); r.type = "range"; r.min = 0; r.max = 1000; r.step = 1; r.id = "lxfade-manual-range"; r.style.cssText = "width:100%;min-width:0"; r.title = "クロスフェーダー相当。動かすと時計が止まり、つまみの位置まで進みます";
      r.oninput = () => { if (lxFade) lxFadeSetManual(Number(r.value) / 1000 * lxFade.total); };
      const back = btn("自動に戻す", () => lxFadeRelease(), "small quiet", "いまの位置から、残りを実時間で進めます");
      back.style.cssText = "justify-self:end;max-width:100%";
      wrap.append(lab, r, back);
      host.parentNode.insertBefore(wrap, host);
    }
    wrap.hidden = false;
    const r = $("lxfade-manual-range");
    if (r && lxFade && !lxFade.manual) r.value = String(Math.round(E.clamp(lxFadeElapsedMs() / Math.max(1, lxFade.total), 0, 1) * 1000));
  }
  const CURVE_LABELS = [["linear", "一定"], ["ease", "なめらか（既定）"], ["easeIn", "だんだん速く"], ["easeOut", "だんだん遅く"], ["swing", "はずみ（行き過ぎて戻る）"]];
  const curveName = (c) => { if (!c) return "一定"; if (typeof c === "string") return (CURVE_LABELS.find(([k]) => k === c) || [c, c])[1]; return `加速${Math.round(E.finite(c.accel, 0))}／減速${Math.round(E.finite(c.decel, 0))}`; };
  // D04: durations are m:ss with an optional tenth; seconds remain the input unit.
  function durationText(value) {
    const ticks = Math.round(Math.max(0, E.finite(value, 0)) * 10);
    return `${Math.floor(ticks / 600)}:${String(Math.floor(ticks / 10) % 60).padStart(2, "0")}${ticks % 10 ? "." + ticks % 10 : ""}`;
  }
  /* 一覧に出す短い表記。カット／0:03（遅れ0:01）など。 */
  function lxTimingText(timing) {
    const T = E.normalizeTiming(timing);
    if (!T || E.transitionMs(T) <= 0) return "カット";
    const parts = [];
    const outSame = T.fadeOutSec === null || T.fadeOutSec === T.fadeInSec;
    parts.push(outSame ? `フェード ${durationText(T.fadeInSec)}` : `上げ ${durationText(T.fadeInSec)}／下げ ${durationText(T.fadeOutSec)}`);
    if (T.delayInSec > 0 || (T.delayOutSec !== null && T.delayOutSec > 0)) parts.push(`遅れ ${durationText(T.delayInSec)}${T.delayOutSec !== null && T.delayOutSec !== T.delayInSec ? `／${durationText(T.delayOutSec)}` : ""}`);
    if (T.by.position && T.by.position.fadeSec !== null) parts.push(`位置 ${durationText(T.by.position.fadeSec)}`);
    if (T.by.color && T.by.color.fadeSec !== null) parts.push(`色 ${durationText(T.by.color.fadeSec)}`);
    if (T.curve && !(T.curve.accel === 0 && T.curve.decel === 0)) parts.push(curveName(timing.curve));
    if (T.mib) parts.push("MIB");
    return parts.join("・");
  }
  /* 一覧の行に収まる短い表記（2026-09-27 本人指摘: 行幅で「色 1.0s」が省略されて見えなかった）。全文は title に出す。 */
  function lxTimingShort(timing) {
    const T = E.normalizeTiming(timing);
    if (!T || E.transitionMs(T) <= 0) return "カット";
    const s = durationText;
    const parts = [];
    const outSame = T.fadeOutSec === null || T.fadeOutSec === T.fadeInSec;
    parts.push(outSame ? `${s(T.fadeInSec)}` : `${s(T.fadeInSec)}/${s(T.fadeOutSec)}`);
    if (T.delayInSec > 0 || (T.delayOutSec !== null && T.delayOutSec > 0)) parts.push(`遅れ${s(T.delayInSec)}${T.delayOutSec !== null && T.delayOutSec !== T.delayInSec ? `/${s(T.delayOutSec)}` : ""}`);
    if (T.by.position && T.by.position.fadeSec !== null) parts.push(`位置${s(T.by.position.fadeSec)}`);
    if (T.by.color && T.by.color.fadeSec !== null) parts.push(`色${s(T.by.color.fadeSec)}`);
    if (T.mib) parts.push("MIB");
    return parts.join("・");
  }
  /* LXキューの「時間」を決める窓。値は q.timing に保存（無ければカット）。 */
  function motionFields(host,fid) {
    for(const [key,label] of [["panDegPerSec","パン °/秒"],["tiltDegPerSec","チルト °/秒"]]){
      const input=document.createElement("input");input.type="number";input.min=10;input.max=720;input.step="any";input.className="lxt-num";
      input.dataset.motion=key;
      const obj=fid?fixtureById(fid):state;
      input.value=obj.motion?.[key] ?? "";input.placeholder=String(E.DEFAULT_MOTION[key]);
      input.onchange=()=>{if(input.value!==""&&!input.checkValidity()){input.reportValidity();return;}
        const target=fid?fixtureById(fid):state;const motion={...target.motion};
        if(input.value==="")delete motion[key];else motion[key]=Number(input.value);
        if(JSON.stringify(target.motion||{})===JSON.stringify(motion))return;
        if(Object.keys(motion).length)target.motion=motion;else delete target.motion;commit();};
      host.append(field(label,input));
    }
    host.append(el("p","hint",fid?"空欄＝既定":"空欄＝パン150・チルト130°/秒。1機種の公表値を切り下げた目安です。"));
  }
  function motionDefaultsDialog(){dialog('<p class="ptitle">ムービングの速さ（既定）</p><div id="motion-defaults"></div>',[["閉じる",null,"quiet"]]);motionFields($("motion-defaults"));}
  function lxTimingDialog(si, qid) {
    const sc = state.scenes[si]; const entryMode = qid == null;
    const q = entryMode ? {name:sc.name,timing:sc.entry?.timing} : lxList(sc).find((z) => z.id === qid); if (!q) return;
    const T = E.normalizeTiming(q.timing) || E.normalizeTiming({});
    const curveKey = typeof (q.timing && q.timing.curve) === "string" ? q.timing.curve : (T.curve && (T.curve.accel || T.curve.decel) ? "custom" : "linear");
    const num = (id, val, min, max, step, ph) => `<input id="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${val === null || val === undefined ? "" : val}" placeholder="${ph || ""}" class="lxt-num">`;
    const isCut = entryMode ? sc.entry?.mode !== "custom" : E.transitionMs(T) <= 0;
    const posFade = T.by.position && T.by.position.fadeSec !== null ? T.by.position.fadeSec : null;
    const colFade = T.by.color && T.by.color.fadeSec !== null ? T.by.color.fadeSec : null;
    const mibDefault = q.timing ? T.mib : true;   // 先回り（MIB）は既定オン（2026-09-27 本人承認）
    const html = `<p class="ptitle">${entryMode ? `<span>入り</span>` : qLabel(q)}${q.name ? `<span data-no-i18n>「${escapeHtml(q.name)}」</span>` : ""}<span> の時間</span></p>
      <p class="hint">前の明かりからどう変わるか。空欄＝上げと同じ。<br><span>（In/Out Fade・Delay・カーブ・Snap・MIB）</span></p>
      <div class="lxt-grid">
        <div class="field"><span>移り方</span><div class="seg lxt-seg" role="group" aria-label="移り方">${entryMode ? `<button type="button" data-mode="auto" aria-pressed="${!sc.entry || sc.entry.mode === "auto"}">転換に揃える</button>` : ""}<button type="button" data-mode="cut" aria-pressed="${entryMode ? sc.entry?.mode === "cut" : isCut}">カット</button><button type="button" data-mode="fade" aria-pressed="${!isCut}">${entryMode ? "指定" : "フェード"}</button></div></div>
        ${entryMode ? `<p class="hint">${Number.isFinite(sceneTimingContext.get(sc.id)?.transitionInSeconds)?`<span>転換に揃える</span>（${sceneTimingContext.get(sc.id).transitionInSeconds}<span>秒</span>）`:"秒数は舞台側"}</p>` : ""}
        <div id="lxt-body" ${isCut ? "hidden" : ""}>
          <p class="kicker lxt-kicker">秒</p>
          <div class="field"><span>上げ（明るくなる方）</span>${num("lxt-in", T.fadeInSec, 0, 600, 0.1)}</div>
          <div class="field"><span>下げ（暗くなる方）</span>${num("lxt-out", T.fadeOutSec, 0, 600, 0.1, "同じ")}</div>
          <p class="kicker lxt-kicker">遅れ</p>
          <div class="field"><span>上げの遅れ</span>${num("lxt-din", T.delayInSec, 0, 600, 0.1)}</div>
          <div class="field"><span>下げの遅れ</span>${num("lxt-dout", T.delayOutSec, 0, 600, 0.1, "同じ")}</div>
          <p class="kicker lxt-kicker">カーブ</p>
          <div class="field"><span>効き方</span><select id="lxt-curve">${CURVE_LABELS.map(([k, t]) => `<option value="${k}" ${curveKey === k ? "selected" : ""}>${t}</option>`).join("")}<option value="custom" ${curveKey === "custom" ? "selected" : ""}>数値で（加速・減速）</option></select></div>
          <div class="field" id="lxt-custom" ${curveKey === "custom" ? "" : "hidden"}><span>加速／減速（−100〜200）</span><span class="lxt-pair">${num("lxt-acc", T.curve ? T.curve.accel : 0, -100, 200, 10)} ${num("lxt-dec", T.curve ? T.curve.decel : 0, -100, 200, 10)}</span></div>
          <p class="kicker lxt-kicker">属性ごとに変える</p>
          <div class="field"><span>位置の移動（秒）</span>${num("lxt-pos", posFade, 0, 600, 0.1, "同じ")}</div>
          <div class="field"><span>色の移り（秒）</span>${num("lxt-col", colFade, 0, 600, 0.1, "同じ")}</div>
          <p class="kicker lxt-kicker">切替の細部</p>
          <div class="field"><span>模様・カッター・カラーホイールの切替を遅らせる（秒）</span>${num("lxt-snap", T.snapDelaySec, 0, 600, 0.1)}</div>
          <div class="field"><span>消えていた灯は先回りして向く（MIB）</span><input id="lxt-mib" type="checkbox" ${mibDefault ? "checked" : ""}></div>
        </div>
      </div>`;
    dialog(html, [["キャンセル", null, "quiet"], ["適用する", () => editLx(() => {
      const v = (id) => { const x = $(id); const n = x && x.value !== "" ? Number(x.value) : null; return n !== null && Number.isFinite(n) ? n : null; };
      const modeBtn = document.querySelector(".lxt-seg button[aria-pressed=\"true\"]"); const mode = modeBtn ? modeBtn.dataset.mode : "cut";
      const s2 = state.scenes[si]; const t = entryMode ? s2 : lxList(s2).find((z) => z.id === qid); if (!t) return;
      if (entryMode && mode !== "fade") { t.entry={mode}; commit("入りを決めました"); return; }
      if (mode === "cut") { delete t.timing; commit(`${qLabel(t)} の移り方をカットにしました`); return; }
      const ck = $("lxt-curve") ? $("lxt-curve").value : "linear";
      const timing = { fadeInSec: v("lxt-in") ?? 0, delayInSec: v("lxt-din") ?? 0 };
      if (v("lxt-out") !== null) timing.fadeOutSec = v("lxt-out");
      if (v("lxt-dout") !== null) timing.delayOutSec = v("lxt-dout");
      if (ck === "custom") timing.curve = { accel: v("lxt-acc") ?? 0, decel: v("lxt-dec") ?? 0 }; else if (ck !== "linear") timing.curve = ck;
      const by = {};
      if (v("lxt-pos") !== null) by.position = { fadeSec: v("lxt-pos") };
      if (v("lxt-col") !== null) by.color = { fadeSec: v("lxt-col") };
      if (Object.keys(by).length) timing.by = by;
      if ((v("lxt-snap") ?? 0) > 0) timing.snap = { delaySec: v("lxt-snap") };
      if ($("lxt-mib") && $("lxt-mib").checked) timing.mib = true;
      if(entryMode) { t.entry={mode:"custom",timing}; commit("入りを決めました"); return; }
      t.timing = timing;
      commit(`${qLabel(t)} の時間を決めました（${lxTimingText(timing)}）`);
    }), "primary"]], () => {
      const mode = document.querySelector('.lxt-seg button[aria-pressed="true"]')?.dataset.mode;
      if (mode !== "fade") return true;
      const ids = ["lxt-in", "lxt-out", "lxt-din", "lxt-dout"];
      if ($("lxt-curve").value === "custom") ids.push("lxt-acc", "lxt-dec");
      ids.push("lxt-pos", "lxt-col", "lxt-snap");
      const invalid = ids.map($).find((input) => !input.checkValidity());
      if (!invalid) return true;
      invalid.focus(); invalid.reportValidity();
      return false; // No dismissal, draft mutation, history or host write on invalid input.
    });
    const body = $("lxt-body"), curveSel = $("lxt-curve"), custom = $("lxt-custom");
    const segBtns = Array.from(document.querySelectorAll(".lxt-seg button"));
    const setMode = (mode) => { segBtns.forEach((b2) => b2.setAttribute("aria-pressed", String(b2.dataset.mode === mode))); if (body) body.hidden = mode !== "fade"; };
    segBtns.forEach((b2) => { b2.onclick = () => setMode(b2.dataset.mode); });
    if (curveSel && custom) curveSel.onchange = () => { custom.hidden = curveSel.value !== "custom"; };
  }
  const lxGoCues=new WeakMap(); // Display state only; never serialized into the draft.
  function lxEnterCue(si, id, opts = {}) {
    if (window.GAMMA_SIMPLE_LIGHT_UI?.blockNavigation(state.scenes[si]?.id, id)) return;
    if(opts.auto && state.scenes[si]?.lxq?.find(q=>q.id===id)?.enabled === false) return;
    window.dispatchEvent(new Event("gamma-light-cue-view"));
    lxFollowCancel();
    lxFadeStop();
    const prevCue = JSON.parse(cueJson(visibleCue(scene())));   // GO の直前に見えていた明かり（別シーンからでも）
    lxGoto(si);
    const s2 = state.scenes[si]; const t = lxList(s2).find((z) => z.id === id); if (!t) return;
    viewedCueIds.set(s2.id, t.id);
    if(t.enabled!==false) lxGoCues.set(s2,t.cue);
    state.sel.clear(); stop(); home();
    renderAll();
    toast(`${t.enabled===false ? "編集 → " : opts.auto ? "自動送り → " : "GO → "}${qLabel(t)}${t.name ? `「${t.name}」` : ""}（${lxTimingText(t.timing)}）`);
    if(t.enabled!==false) {lxFadeStart(prevCue, t.timing, si);lxFollowSchedule(t);}
    if(!opts.auto) window.dispatchEvent(new CustomEvent("gamma-light-cue-select", {detail:{lxId:t.id}}));
  }
  /* ---------- セクション（シーンの上の層） ----------
     セクション番号はシーンが持っている（`sc.lx.section`）ので、実在するセクションは
     シーンから数え上げる。セクションを送る＝そのセクションの最初のシーンへ移る。
     シーン送りは<b>いまのセクションの中だけ</b>を回る（2026-09-13 本人要望「別レイヤー」）。 */
  const lxSectionKey = sc => sc.stageNumber ? sc.stageNumber.split("-").slice(0,-1).join("-") || "1" : String(lxOf(sc).section);
  const lxSections = () => [...new Set(state.scenes.map(lxSectionKey))];
  const lxCurSection = () => lxSectionKey(scene());
  const lxScenesIn = sec => state.scenes.map((sc,i)=>({sc,i})).filter(x=>lxSectionKey(x.sc)===String(sec));
  const lxSectionTitle = (sec) => {
    const current = scene();
    if (lxSectionKey(current) === String(sec) && String(current.sectionTitle || "").trim()) {
      return String(current.sectionTitle).trim();
    }
    const first = lxScenesIn(sec).find(({ sc }) => String(sc.sectionTitle || "").trim());
    return first ? String(first.sc.sectionTitle).trim() : "";
  };
  const sceneTimingContext=new Map();
  let readSceneStepPrevious=null;
  function setSceneTimingContext(context,readPrevious) {
    readSceneStepPrevious=typeof readPrevious==='function'?readPrevious:null;
    sceneTimingContext.clear();
    for(const row of context?.scenes||[])sceneTimingContext.set(row.id,{transitionInSeconds:row.transitionInSeconds,blackout:row.blackout});
  }
  function lxSceneEntryTiming(entry,seconds) {
    if(entry?.mode==='custom')return entry.timing;
    if(entry?.mode==='cut'||seconds==null||!Number.isFinite(seconds))return null;
    return {fadeInSec:Math.max(0,seconds),fadeOutSec:Math.max(0,seconds),curve:'linear',mib:true};
  }
  function lxSceneStepPrevious(i) {
    const current=scene(),visible=lxFadeCue();
    if(visible||lxGoCues.get(current)===visibleCue(current)||i!==state.sceneIndex+1||!readSceneStepPrevious)
      return visible||visibleCue(current);
    const design={stage:state.dims,rig:state.rig,motion:state.motion,scenes:state.scenes};
    return readSceneStepPrevious(design,current.id,state.scenes[i]?.id)||current.cue;
  }
  function lxGotoScene(i) {
    if (i < 0 || i >= state.scenes.length || i === state.sceneIndex) return;
    if (window.GAMMA_SIMPLE_LIGHT_UI?.blockNavigation(state.scenes[i].id)) return;
    const previous=JSON.parse(cueJson(lxSceneStepPrevious(i)));
    stop();home();lxFollowCancel();lxFadeStop();
    state.sceneIndex = i; state.sel.clear();
    const row=scene(),host=sceneTimingContext.get(row.id);
    const timing=lxSceneEntryTiming(row.entry,host?.transitionInSeconds);
    const blackout=host?.blackout&&row.entry?.mode!=='custom' ? Math.max(0,host.transitionInSeconds||0) : undefined;
    lxFadeStart(previous,timing,i,blackout);renderAll();
  }
  /* 修正バッチ 2026-10-07 #6（D8＝A）: セクションをまたいで全シーンを順に送る。端では止まる（舞台タブの前後のシーンと同じ）。
     旧: セクション送り（lxStepSection）と、いまのセクションの中を回るシーン送り（lxStepScene）。 */
  function lxStepScene(dir) {
    const j = state.sceneIndex + dir;
    if (j >= 0 && j < state.scenes.length) lxGotoScene(j);
  }

  // G-018: only the visible Q-number handle owns the native drag.
  function bindLxCueDrag(no,row,li,q) {
    no.title="Q番号をドラッグしてタイムラインへ配置。リスト内では並べ替え。";
    no.draggable=true;
    const grip=el("span","lx-q-grip");grip.setAttribute("aria-hidden","true");
    grip.innerHTML='<svg viewBox="0 0 10 16" focusable="false" aria-hidden="true" fill="currentColor"><circle cx="3" cy="3" r="1"/><circle cx="7" cy="3" r="1"/><circle cx="3" cy="8" r="1"/><circle cx="7" cy="8" r="1"/><circle cx="3" cy="13" r="1"/><circle cx="7" cy="13" r="1"/></svg>';
    no.prepend(grip);
    no.ondragstart=ev=>{
      ev.dataTransfer.setData("text/plain",q.id);
      const showId=window.GAMMA_LIGHT_EDITOR?.status().showId;
      if(showId)ev.dataTransfer.setData("application/x-stage-sketch-lx-cue",JSON.stringify({showId,lxId:q.id}));
      ev.dataTransfer.effectAllowed="move";
      window.getSelection()?.removeAllRanges();
      document.documentElement.classList.add("lx-cue-dragging");row.classList.add("dragging");
    };
    no.ondragend=()=>{
      document.documentElement.classList.remove("lx-cue-dragging");row.classList.remove("dragging");
      li.querySelectorAll(".lxrow").forEach(r=>r.classList.remove("dropto"));
    };
  }

  /* Reorder progression (seq). Hierarchical labels follow it; retained creation tokens do not change. */
  function lxReorder(si, dragId, dropId) {
    return editLx(() => {
      if (!dragId || dragId === dropId || window.GAMMA_SIMPLE_LIGHT_UI?.blockNavigation(state.scenes[si]?.id,dropId)) return;
      const sc = state.scenes[si]; const list = [...lxList(sc)].sort((a, b) => E.finite(a.seq, 0) - E.finite(b.seq, 0));
      const from = list.findIndex((q) => q.id === dragId), to = list.findIndex((q) => q.id === dropId);
      if (from < 0 || to < 0) return;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      list.forEach((q, i) => { q.seq = i + 1; });
      sc.lxq = list;
      // Keep legacy creation numbers; the displayed hierarchy follows the new seq order.
      commit(`${qLabel(moved)} の順番を変えました`);
    });
  }

  /* いまのシーンの LXキュー を番号順に並べ、前後の行き先を返す。
     どの LXキュー にも入っていない下書きのときは、前は無し・次は1本目にする。 */
  function lxNeighbors() {
    const sc = scene(), all = [...lxList(sc)].sort((a, b) => E.finite(a.seq, 0) - E.finite(b.seq, 0));
    const list = all.filter(q=>q.enabled!==false);
    const i = all.findIndex((q) => q.id === lxEditingOf(sc));
    if (i < 0) return { list, prev: null, next: list[0] || null };
    return { list, prev: all.slice(0, i).reverse().find(q=>q.enabled!==false) || null,
      next: all.slice(i + 1).find(q=>q.enabled!==false) || null };
  }

  // Placement is host-derived display state, independent of the Q's enabled flag.
  // A standalone lighting document has no timeline, so a missing reader is unknown.
  let readCuePlacements = null;
  function setCuePlacementReader(reader) {readCuePlacements=typeof reader==="function"?reader:null;}
  function refreshCuePlacements() {
    const placed = readCuePlacements?.();
    document.querySelectorAll("#lxqbox .lxcard[data-lx-id]").forEach(row=>{
      const caption=row.querySelector(".lx-placement");
      if(caption)caption.hidden=!placed || placed.has(row.dataset.lxId);
    });
  }
  const LX_CUE_START = {
    title: "新しい LX キュー",
    hint: "新しいLXキューの始め方を選びます。",
    keep: "どれを選んでも、元のキューはそのまま残ります。",
    suffix: "（別案）",
    chooseSource: "写すキューを先に選んでください。",
    empty: "まだ LXキュー がありません。「＋ 新規」で始められます。",
    choices: [
      { mode: "blank", label: "白紙から", detail: "機材の配置を残し、すべての灯体を OFF にします。",
        icon: "M4 6h24v20H4zM12 16h8m-4-4v8" },
      { mode: "inherit", label: "いまの明かりを引き継ぐ", detail: "表示中の明かりだけを写して、次のキューを作ります。",
        icon: "M4 6h24v20H4zM8 21h16M9 10h4l5 8h-7zM23 10h-4l-5 8h7z" },
      { mode: "alternative", label: "別の案として写す", withSource: "{cue} を別の案として写す",
        detail: "明かりと時間を写します。別案は無効・未配置です。",
        icon: "M11 11h17v16H11zM7 21H4V5h17v2M15 19h9m-4.5-4.5v9" },
    ],
  };

  function nextLxCueLabel(sc) {
    const fallback = `Q${sceneNumberOf(sc)}-${lxList(sc).length + 1}`;
    if (state.cueNaming !== "serial") return fallback;
    const next = { id: Symbol(), no: E.cueNumberNext(allCueNos()) };
    const scenes = state.scenes.map(row => row === sc ? { ...row, lxq: [...lxList(row), next] } : row);
    return cueNamingHelper()?.lightCueDisplayMap({ scenes }, "serial").get(next.id) || fallback;
  }

  function createLxCue(target, mode, source, suffix, simple) {
    lxGoto(lxSceneIndex());
    const ids = new Set(state.scenes.flatMap(row => lxList(row).map(q => q.id)));
    let id = uid("q");
    while (ids.has(id)) id = uid("q");
    const row = E.appendLxCue(target, {
      id, no: E.cueNumberNext(allCueNos()), at: new Date().toISOString(),
      mode, visibleCue: visibleCue(target), source, suffix,
    });
    if (simple) row.timing = simple.newCueTiming(target, row.seq);
    viewedCueIds.set(target.id, id);
    commit(`${qLabel(row)} を作りました。このまま編集できます`);
  }

  function lxCueStartDialog(sc) {
    const sceneId = sc.id;
    if (!state.rig.fixtures.length || window.GAMMA_SIMPLE_LIGHT_UI?.blockNavigation(sceneId, "")) return;
    const source = lxEditingQ(sc);
    const editor = window.GAMMA_LIGHT_EDITOR;
    const contextGeneration = editor?.status().contextGeneration;
    const T = text => window.GAMMA_LIGHT_UI_TEXT?.(text) || text;
    const title = `${T(LX_CUE_START.title)}　${nextLxCueLabel(sc)}`;
    dialog(`<p class="ptitle" id="lx-cue-start-title" data-no-i18n>${escapeHtml(title)}</p>
      <div id="lx-cue-start-options" data-no-i18n></div>
      <p class="lx-cue-start-status" data-no-i18n><span aria-hidden="true">✓</span> ${escapeHtml(T(LX_CUE_START.keep))}</p>`, []);
    const d = $("dialog"), options = $("lx-cue-start-options"), box = options.closest(".in");
    box.setAttribute("aria-labelledby", "lx-cue-start-title");
    for (const choice of LX_CUE_START.choices) {
      const alternative = choice.mode === "alternative";
      const label = alternative && source ? T(choice.withSource).replace("{cue}", () => qLabel(source)) : T(choice.label);
      const button = btn("", () => editLx(() => {
        if (d.hidden) return;
        d.hidden = true;
        const status = editor?.status();
        if (status && (!status.active || status.contextGeneration !== contextGeneration)) return;
        const target = lxScene();
        if (target?.id !== sceneId || !state.rig.fixtures.length || window.GAMMA_SIMPLE_LIGHT_UI?.blockNavigation(sceneId, "")) return;
        const original = alternative ? lxList(target).find(row => row.id === source?.id) : null;
        if (alternative && !original) return;
        createLxCue(target, choice.mode, original, T(LX_CUE_START.suffix));
        const card = document.querySelector("#lxqbox .lxcard.editing");
        card?.scrollIntoView({ block: "nearest", inline: "nearest" });
        card?.querySelector(".qno")?.focus({ preventScroll: true });
      }), "lx-cue-start-choice");
      button.setAttribute("data-gamma-text-button", "");
      button.dataset.lxCueStart = choice.mode;
      button.disabled = alternative && !source;
      button.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="${choice.icon}"/></svg>
        <span><strong>${escapeHtml(label)}</strong><small>${escapeHtml(T(button.disabled ? LX_CUE_START.chooseSource : choice.detail))}</small></span>
        <span aria-hidden="true">›</span>`;
      options.append(button);
    }
    if (!editor) {
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      const release = window.GAMMA_UI.containDialog(box, { returnFocus: () => $("lx-new"), onCancel: () => { d.hidden = true; } });
      const observer = new MutationObserver(() => {
        if (!d.hidden && box.isConnected) return;
        observer.disconnect();
        release();
      });
      observer.observe(d, { attributes: true, attributeFilter: ["hidden"], childList: true });
    }
  }

  function renderLxq() {
    const host = $("lxqbox"); if (!host) return;
    ensureCueNumbers();
    /* 配置モードでは LXキュー は使わないので、パネルごと隠して灯体に枠を明け渡す
       （2026-09-13 本人要望。灯体は左の枠いっぱい＝以前の広さに戻る）。 */
    const panel = $("panel-lxq"); if (panel) panel.hidden = state.mode !== "move";
    if (state.mode !== "move") { host.innerHTML = ""; return; }
    host.innerHTML = "";
    const link = $("lxlink");
    if (link) {
      link.setAttribute("aria-pressed", String(Boolean(state.lxLink)));
      link.querySelector("b").innerHTML = `<span class="swlab">シーンと連動</span>${state.lxLink ? "オン" : "オフ"}`;
      link.title = state.lxLink ? "いま編集しているシーンのLXキューを出しています。押すと、いま見ているシーンに固定します" : "見るシーンを固定しています。押すと、いま編集しているシーンに合わせて切り替わります";
    }
    const si = lxSceneIndex(), sc = state.scenes[si], x = lxOf(sc), list = lxList(sc), nowJson = cueJson(visibleCue(sc));
    /* 上は動かない部分（どのシーンか・番号・登録）、下だけ巻く。
       いちばん押す「登録」が一覧に押し出されないようにする（2026-09-13 実測で隠れた）。 */
    const b = el("div", "lxtop");
    const entryText = sc.entry?.mode === "custom" ? lxTimingShort(sc.entry.timing) : sc.entry?.mode === "cut" ? "カット" : "転換に揃える";
    const entryButton=btn("",()=>lxTimingDialog(si,null),"small quiet");
    entryButton.append(el("span","","入り"),el("span",""," · "),el("span","",entryText));
    entryButton.id="lx-entry";
    /* どのシーンのLXキューを出しているか。連動なら読むだけ、切ってあれば選べる。 */
    if (state.lxLink) {
      /* 連動しているときのシーン名は図の上の帯が出しているので、ここでは繰り返さない
         （左列は縦が足りず、1行でも一覧の見える本数が変わる）。 */
    } else {
      const selEl = document.createElement("select");
      state.scenes.forEach((s2, i) => { const o = document.createElement("option"); o.value = i; o.textContent = `シーン ${i + 1}「${s2.name}」`; o.selected = i === si; selEl.append(o); });
      selEl.onchange = () => { state.lxScene = Number(selEl.value); renderAll(); };
      b.append(field("見るシーン", selEl, true));
    }
    /* 番号の頭2つ。シーンに紐づくので、同じシーンで登録したものは全部この2つを共有する。 */
    const numIn = (val, on) => { const i = document.createElement("input"); i.type = "number"; i.className = "numin"; i.min = 1; i.max = 99; i.step = 1; i.value = val;
      i.onchange = () => { const v = E.clamp(Math.round(E.finite(i.value, val)), 1, 99); i.value = v; on(v); }; return i; };
    const setLx = (patch) => editLx(() => { const s2 = lxScene(); s2.lx = { ...lxOf(s2), ...patch }; commit(); });
    // 番号の頭2つは横1行にまとめる（縦を使わない）
    const nums = el("div", "lxnums");
    const sIn = numIn(x.section, (v) => setLx({ section: v })); sIn.title = "セクション番号"; sIn.setAttribute("aria-label", "セクション番号");
    const nIn = numIn(x.no, (v) => setLx({ no: v })); nIn.title = "シーン番号"; nIn.setAttribute("aria-label", "シーン番号");
    nums.append(el("span", null, "セクション - シーン"), sIn, el("span", null, "-"), nIn);
    if(sc.stageNumber) nums.replaceChildren(el("span",null,"セクション - シーン"),el("strong",null,sceneNumberOf(sc)));
    b.append(nums);
    const newBar = el("div", "lxbar");
    const simple = window.GAMMA_SIMPLE_LIGHT_UI;
    const newCue = btn("＋ 新規", () => editLx(() => {
      const target = lxScene();
      if (!simple?.active()) return lxCueStartDialog(target);
      if (!state.rig.fixtures.length || simple.blockNavigation(target.id, "")) return;
      createLxCue(target, "inherit", null, "", simple);
    }), "primary", simple?.active() ? "いま出ている明かりを新しいLXキューにして、そのまま編集を続けます" : LX_CUE_START.hint);
    newCue.id="lx-new";
    if (!simple?.active()) newCue.setAttribute("aria-haspopup", "dialog");
    newCue.dataset.tipDescription = simple?.active() ? "現在の明かりを新しい番号のLXキューとして追加します。" : LX_CUE_START.hint;
    newCue.disabled=!state.rig.fixtures.length;
    if(newCue.disabled)newCue.title="先に機材配置で灯体を置いてください";
    newBar.append(newCue,
      btn("Qシート", () => lxSheetDialog(), "small quiet", "全シーンのLXキューを、Q番号・きっかけ・略語・秒数の表で見る（CSVをコピーできます）"));
    newBar.append(entryButton);
    b.prepend(newBar);
    host.append(b);
    const li = el("div", "lxlist"); host.append(li);
    if (!state.rig.fixtures.length) {li.append(el("p","lxnone","先に機材配置で灯体を置いてください"));if(!list.length)return;}
    if (!list.length) { li.append(el("p", "lxnone", LX_CUE_START.empty)); return; }
    const editing = lxEditingOf(sc);
    const sorted = lxSorted(sc);
    /* 修正バッチ 2026-10-07 #7（本人決定 A カード）: 1キュー＝1枚の札。1本の範囲（番号・時間・名前・きっかけ・次へ自動）を枠で囲う。
       1行目＝番号（つまんで並べ替え）・名前・有効／無効・消す。次の行に時間ときっかけを置く。
       名前・きっかけは今までどおり札の上でそのまま書ける（下線は直している札だけ）。GO待ちは書かない（既定なので）。
       直している札だけ「次へ」の選択と「この後ろに入れる」を出す。見本: research/gamma-fix-batch-2026-10-07/lx-panel-mockup.html */
    sorted.forEach((q, index) => {
      const isEdit = q.id === editing;
      const row = el("div", "lxrow lxcard" + (isEdit ? " editing" : cueJson(q.cue) === nowJson ? " cur" : ""));
      row.dataset.lxId=q.id;
      row.title = isEdit ? "この LXキュー を編集しています（変えたところはそのまま入ります）" : `${qLabel(q)} へ GO（画面の明かりをこの中身に入れ替えます）`;
      const no = el("span", "qno"); no.textContent = qLabel(q); no.title = q.legacyNo ? `旧番号 ${q.legacyNo}。つまんで上下に動かすと順番を変えられます` : "つまんで上下に動かすと順番を変えられます";
      /* 番号をつまんで上下に落とすと並びが変わる。札ごと掴めるようにすると
         名前欄の文字が選べなくなるので、掴めるのは番号だけにする。 */
      bindLxCueDrag(no,row,li,q);
      row.ondragover = (ev) => { ev.preventDefault(); ev.dataTransfer.dropEffect = "move"; row.classList.add("dropto"); };
      row.ondragleave = () => row.classList.remove("dropto");
      row.ondrop = (ev) => { ev.preventDefault(); row.classList.remove("dropto"); lxReorder(si, ev.dataTransfer.getData("text/plain"), q.id); };
      row.append(no);
      /* 名前（24字まで）。札の幅では1行に収まらないので2行まで見せる。改行は入れない（Enter で確定）。 */
      const nm = document.createElement("textarea"); nm.rows = 2; nm.className = "lxname"; nm.maxLength = 24; nm.value = q.name || ""; nm.placeholder = "名前（任意）";
      nm.setAttribute("aria-label", `${qLabel(q)} の名前`);
      nm.onkeydown = (ev) => { if (ev.isComposing || ev.keyCode === 229) return; if (ev.key === "Enter") { ev.preventDefault(); nm.blur(); } };
      nm.onchange = () => editLx(() => { const s2 = lxScene(); const t = lxList(s2).find((z) => z.id === q.id); if (t) { t.name = nm.value.replace(/\s*\n\s*/g, " ").slice(0, 24); commit(); } });
      row.append(nm);
      /* 時間（カット／フェード）。札を押す操作にしない（押すと編集に入ってしまう）。 */
      const cut = lxTimingText(q.timing) === "カット";
      const tb = btn(cut ? "カット" : `⏱ ${lxTimingShort(q.timing)}`, () => lxTimingDialog(si, q.id), "small quiet lxtime", lxTimingText(q.timing) + "。このキューへ移るときの時間（フェード・遅れ・カーブ）を決める");
      const timing = E.normalizeTiming(q.timing);
      if (timing && (timing.delayInSec > 0 || timing.delayOutSec > 0)) {
        row.classList.add("has-delay");
        // Keep each time and the complete delay pair readable as the card narrows.
        tb.replaceChildren(...lxTimingShort(q.timing).split("・").map((part, i) => el("span", "lxtime-part", (i ? "・" : "⏱ ") + part)));
      }
      const enabled=btn(q.enabled===false?"無効":"有効",()=>editLx(()=>{const current=lxList(state.scenes[si]).find(z=>z.id===q.id);if(current){current.enabled=current.enabled===false;commit();}}),"small quiet lx-enabled");
      enabled.setAttribute("aria-pressed",String(q.enabled!==false));enabled.title="Qの有効・無効を切り替える";
      row.dataset.lxEnabled=String(q.enabled!==false);row.append(enabled);
      row.append(btn("✕", () => {
        dialog(`<p class="ptitle">${qLabel(q)} を消しますか？</p><p class="hint">この LXキュー を一覧から消します。画面に出ている明かりはそのまま残ります。</p>`,
          [["キャンセル", null], ["消す", () => editLx(() => { const s2 = lxScene(); if(viewedCue(s2)?.id===q.id){s2.cue=JSON.parse(cueJson(visibleCue(s2)));s2.lxEditing=null;} s2.lxq = lxList(s2).filter((z) => z.id !== q.id); if (s2.lxEditing === q.id) s2.lxEditing = null; commit(`${qLabel(q)} を消しました`); }), "primary"]]);
      }, "small quiet lxdel", `${qLabel(q)} を消す`));
      row.append(tb, el("span", "lx-placement", "未配置"));
      /* きっかけ（v2-1）: 台詞・音楽・動作。曖昧な書き方を避ける（舞台監督の流儀）。 */
      const tgWrap = el("label", "lxtrg"); tgWrap.append(el("span", null, "きっかけ"));
      const tg = document.createElement("input"); tg.type = "text"; tg.value = q.trigger || ""; tg.placeholder = "例: 「さよなら」の台詞で"; tg.className = "lxtrigger";
      tg.title = q.trigger || "";
      tg.onchange = () => editLx(() => { const s2 = lxScene(); const t = lxList(s2).find((z) => z.id === q.id); if (t) { t.trigger = tg.value.slice(0, 200); commit(); } });
      tgWrap.append(tg); row.append(tgWrap);
      const nextQ = sorted[index + 1];
      if (isEdit) {
        /* 自動送り（v2-1）: GO待ち／GOから○秒後／終わって○秒後。直している札だけ選べる。 */
        const fw = el("div", "lxfollow");
        const fsel = document.createElement("select"); fsel.setAttribute("aria-label", `${qLabel(q)} の次へ`);
        [["go", "次はGO待ち"], ["follow", "次をGOから"], ["hang", "次を終わって"]].forEach(([k, t]) => { const o = document.createElement("option"); o.value = k; o.textContent = t; o.selected = ((q.follow && q.follow.mode) || "go") === k; fsel.append(o); });
        const fsec = document.createElement("input"); fsec.type = "number"; fsec.min = 0; fsec.max = 600; fsec.step = 0.1; fsec.value = q.follow ? E.finite(q.follow.sec, 0) : 0; fsec.hidden = !(q.follow && q.follow.mode !== "go");
        fsec.setAttribute("aria-label", "秒後に出す");
        const fsecLabel = el("span", null, "秒後"); fsecLabel.hidden = fsec.hidden;
        const saveFollow = () => editLx(() => { const s2 = lxScene(); const t = lxList(s2).find((z) => z.id === q.id); if (!t) return; if (fsel.value === "go") delete t.follow; else t.follow = { mode: fsel.value, sec: E.clamp(E.finite(fsec.value, 0), 0, 600) }; commit(); });
        fsel.onchange = saveFollow; fsec.onchange = saveFollow;
        fw.append(fsel, fsec, fsecLabel);
        const ib = btn("＋ 後ろに追加", () => editLx(() => {
          if (window.GAMMA_SIMPLE_LIGHT_UI?.blockNavigation(state.scenes[si]?.id,'')) return;
          lxGoto(si);
          const s2 = lxScene(), id = uid("q"), no = E.cueNumberNext(allCueNos());
          const seq = E.finite(q.seq,0) + 0.5;
          s2.lxq = lxList(s2).concat([{id,seq,no,name:"",trigger:"",at:new Date().toISOString(),cue:JSON.parse(cueJson(visibleCue(s2))),...(window.GAMMA_SIMPLE_LIGHT_UI?.active()?{timing:window.GAMMA_SIMPLE_LIGHT_UI.newCueTiming(s2,seq)}:{})}]);
          lxSorted(s2).forEach((z,i) => {z.seq=i+1;});viewedCueIds.set(s2.id,id);
          commit(`${qLabel(lxEditingQ(s2))} を ${qLabel(q)} の後ろに入れました`);
        }), "small quiet lxbetween", "このQの後ろに追加する（いまの明かりから）");
        row.append(fw, ib);
      } else if (q.follow && q.follow.mode !== "go") {
        row.append(el("p", "lxfollowtext", `→ 次へ ${E.followText(q.follow)}`));
      }
      /* 札を押す＝そのキューの編集に入る。名前・きっかけの欄とボタンの上は札の操作にしない。 */
      row.dataset.lxId=q.id;
      row.dataset.lxSceneId=sc.id;
      row.onclick = (ev) => {
        if (ev.target.closest("input, textarea, select, button")) return;
        if (isEdit) {
          // A restored lxEditing value is not the visible cue until the user opens its card.
          if (viewedCue(sc)?.id!==q.id) viewLightCue(sc.id,q.id);
          window.dispatchEvent(new CustomEvent("gamma-light-cue-select",{detail:{lxId:q.id}}));return;
        }
        lxEnterCue(si, q.id);
      };
      li.append(row);
    });
    /* 名前は1行。札の幅に入り切らない名前だけ2行まで広げる（Safari は field-sizing が無いので測って決める） */
    li.querySelectorAll(".lxname").forEach((nm) => { const line = parseFloat(getComputedStyle(nm).lineHeight) || 17;
      nm.style.height = `${nm.scrollHeight > line + 2 ? line * 2 : line}px`; });
    refreshCuePlacements();
  }

  /* ---------- Qシート（LX）v2-2（2026-09-27 本人承認） ----------
     列: Q番号｜シーン｜きっかけ｜略語｜上げ／下げ（秒）｜遅れ｜自動送り｜名前｜メモ。略語は前後の状態と秒数から自動（F.I/C.I/F.O/C.O/F.C/C.C）。
     書式は現場ごとに自由なので、CSV をコピーして表計算で直せるようにする。 */
  function lxSheetRows() {
    ensureCueNumbers();
    const all = lxAllSorted();
    return all.map(({ q, sc, si }, i) => {
      const T = E.normalizeTiming(q.timing);
      const up = T ? T.fadeInSec : 0, down = T ? (T.fadeOutSec === null ? T.fadeInSec : T.fadeOutSec) : 0;
      const dIn = T ? T.delayInSec : 0, dOut = T ? (T.delayOutSec === null ? T.delayInSec : T.delayOutSec) : 0;
      const prev = i > 0 ? all[i - 1].q.cue : { lights: {}, groups: [] };
      return { no: qLabel(q), scene: `${sceneNumberOf(sc)}「${sc.name || ""}」`, trigger: q.trigger || "", notation: E.cueNotation(prev, q.cue, q.timing),
        fade: T ? `${E.cueNoText(up)}／${E.cueNoText(down)}` : "0（カット）", delay: dIn || dOut ? `${E.cueNoText(dIn)}／${E.cueNoText(dOut)}` : "", follow: E.followText(q.follow),
        name: q.name || "", memo: q.memo || "", legacy: q.legacyNo || "" };
    });
  }
  const LX_SHEET_COLUMNS = [["no", "Q番号"], ["scene", "シーン"], ["trigger", "きっかけ"], ["notation", "略語"], ["fade", "上げ／下げ（秒）"], ["delay", "遅れ（秒）"], ["follow", "自動送り"], ["name", "名前"], ["memo", "メモ"]];
  function lxSheetDialog() {
    const rows = lxSheetRows();
    const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const table = `<table class="lxsheet" style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>${LX_SHEET_COLUMNS.map(([, t]) => `<th style="text-align:left;border-bottom:1px solid #6b6155;padding:3px 6px;white-space:nowrap">${t}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${LX_SHEET_COLUMNS.map(([k]) => `<td style="padding:3px 6px;border-bottom:1px solid #3a3128;vertical-align:top">${esc(r[k])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const csv = [LX_SHEET_COLUMNS.map(([, t]) => t).join(","), ...rows.map((r) => LX_SHEET_COLUMNS.map(([k]) => `"${window.STAGE_DATA_SAFETY.csvSafeText(r[k]).replace(/"/g, '""')}"`).join(","))].join("\n");
    dialog(`<p class="ptitle">Qシート（LX）</p><p class="hint">全シーンのLXキューを番号順に。略語は前後の明かりと秒数から自動で付けています（F.I＝フェードイン／C.I＝カットイン／F.O＝フェードアウト／C.O＝カットアウト／F.C＝フェードで替える／C.C＝カットで替える）。列の並びと書式は現場ごとに違うので、CSVを表計算で直してください。</p><div style="max-height:60vh;overflow:auto">${rows.length ? table : "<p class=\"hint\">LXキューがまだありません。</p>"}</div>`,
      [["閉じる", null, "quiet"], ["CSVをコピー", () => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(csv).then(() => toast("QシートのCSVをコピーしました")).catch(() => toast("コピーできませんでした")); else toast("この環境ではコピーできません"); }, "primary"]]);
  }

  function renderInspector() { return preservePanelScroll(() => { renderInspectorContent(); window.GAMMA_LIGHT_POSITIONS_UI?.appendAssignment($("insp"), [...state.sel]); nameInspectorFields(inspectorHost); }); }
  const inspectorHost = $("insp");
  // Keep the last typed overshoot through the inspector redraw after commit.
  let detailSpreadLimit = null;
  function beamSpreadField(f, caption, rg, current, fmt, onInput, end = false) {
    const owner = cue();
    const hint = el("p", "hint");
    hint.id = end ? "detail-spread-end-limit" : "detail-spread-limit";
    hint.setAttribute("role", "status");
    const onDisplay = (value, requested) => {
      if (requested !== undefined) {
        detailSpreadLimit = value === rg.max && requested > value ? { owner, f, end, value, requested } : null;
      }
      const last = detailSpreadLimit;
      const input = last?.owner === owner && last.f === f && last.end === end && last.value === value ? last.requested : value;
      hint.hidden = value !== rg.max;
      hint.textContent = hint.hidden ? "" : beamLimitText(input, value);
    };
    const control = range(rg.min, rg.max, 1, current, fmt, onInput, () => commit(), { onDisplay });
    for (const input of control.querySelectorAll("input")) input.setAttribute("aria-describedby", hint.id);
    const row = field(caption, control, true);
    row.append(hint);
    return row;
  }
  function editableLight(fid) {
    const pending = inspectorHost?.pendingOffCue;
    return lightOf(fid) || (pending?.fid === fid && pending.owner === cue() ? pending.light : null);
  }
  function pendingLightDraft(fid, raw) {
    const owner = cue(), proxies = new WeakMap();
    const attach = () => { if (cue() === owner && !owner.lights[fid]) owner.lights[fid] = raw; };
    const wrap = value => {
      if (!value || typeof value !== "object") return value;
      if (proxies.has(value)) return proxies.get(value);
      const proxy = new Proxy(value, {
        get: (target, key) => wrap(Reflect.get(target, key)),
        set: (target, key, next) => {
          if (JSON.stringify(target[key]) === JSON.stringify(next)) return true;
          attach(); return Reflect.set(target, key, next);
        },
        deleteProperty: (target, key) => { if (Object.hasOwn(target, key)) { attach(); return Reflect.deleteProperty(target, key); } return true; },
      });
      proxies.set(value, proxy); return proxy;
    };
    return wrap(raw);
  }
  function renderInspectorContent() {
    const host = inspectorHost; host.innerHTML = ""; host.pendingOffCue = null;
    const clearance=window.GAMMA_PART_LIGHTING?.centerClearance(state.rig,state.dims)||[];
    if(clearance.length){const warning=el('p','note');warning.textContent=(window.GAMMA_LIGHT_UI_TEXT?.('中心の空きに灯体があります（直径0.35Ø）。')||'中心の空きに灯体があります（直径0.35Ø）。')+' '+clearance.map(label).join(', ');warning.id='round-clearance-warning';warning.setAttribute('role','status');host.append(warning);}
    const ids = [...state.sel];
    /* もやは軽量化のため現在使わない。操作不能な欄は灯体情報に出さない。
       既存データは互換性のため保持し、客席向きの光の確認表示とも切り離す。 */
    syncLightToggle(ids);
    renderXfer();   // コピー／ペーストの可否は選択で変わる。選択だけを更新する経路でも追従させる
    if (state.mode === "place") {
      if (state.selEquipment === "border") { renderBorderBox(host); return; }
      if (state.selEquipment === "pros" || state.selEquipment === "legs") { renderMaskingBox(host, state.selEquipment); return; }
      if (state.tool === "border") { renderBorderBox(host); return; }
      if (state.tool === "pros" || state.tool === "legs") { renderMaskingBox(host, state.tool); return; }
      // 見出しは静的な「選んだ灯体」／下の層の「配置（ショー共通）」が持つので、ここでは出さない
      const t = E.trussById(state.rig, state.selTruss);
      if (t && !ids.length) {
        const caption=el("p","kicker");caption.textContent=state.rig.simpleLighting?.presetId==='round44'?(window.GAMMA_LIGHT_UI_TEXT?.(t.label)||t.label):`バトン（奥から${E.trussRow(state.rig, t.id)}列目・奥行き${metresText(t.v * state.dims.D)}）`;host.append(caption);
        const name = document.createElement("input"); name.type = "text"; name.value = t.label; name.placeholder = "名前（任意）"; name.onchange = () => { t.label = name.value.slice(0, 16); commit(); }; host.append(field("名前", name));
        host.append(t.axis==="depth"?field("横位置",range(0,1,.01,t.u,acrossText,v=>{t.u=v;draw();},()=>commit(),numAcross())):field("奥行き", range(0, 1, 0.01, t.v, depthText, (v) => { t.v = v; draw(); }, () => commit(), numDepth())));
        host.append(field("高さ", range(2, state.dims.H, 0.1, t.h, (v) => `約${metresText(v)}${t.tentative ? "（仮の高さ）" : ""}`, (v) => { t.h = v; t.tentative = false; draw(); }, () => commit(), numMetres(2, state.dims.H, 0.1, "バトンの高さ(m)"))));
        host.append(btn("このバトンに灯体を吊る", () => { state.tool = "fixture"; renderAll(); }, "primary"));
        host.append(btn("バトンを削除", () => { const n = state.rig.fixtures.filter((f) => f.mount.trussId === t.id).length; const go = () => { removeFixtures(state.rig.fixtures.filter(f => f.mount.trussId === t.id).map(f => f.id)); state.rig.trusses = state.rig.trusses.filter((x) => x.id !== t.id); state.selTruss = null; state.sel.clear(); commit("バトンを削除しました"); }; n ? dialog(`<p>このバトンには${n}灯が吊ってあります。灯体ごと削除しますか？</p>`, [["キャンセル", null, "quiet"], ["灯体ごと削除", go, "primary"]]) : go(); }, "quiet"));
      }
      if (ids.length === 1) {
        const f = fixtureById(ids[0]); const m = f.mount;
        const kind = E.isLaser && E.isLaser(f) ? "レーザー" : isBallFixture(f.id) ? "ミラーボール" : E.isMoving(f) ? "ムービング" : "固定";
        host.append(el("p", "kicker fixture-summary", `<span data-no-i18n>${escapeHtml(label(f.id))}</span>（<span>${kind}</span>） <span>${escapeHtml(E.describeMount(f, state.rig, { heightInBrackets: false }))}</span>`));
        const name = document.createElement("input"); name.type = "text"; name.value = f.name; name.placeholder = "例: 中央ムービング"; name.onchange = () => { f.name = name.value.slice(0, 20); commit(); }; host.append(field("名前", name));
        if (m.type === "truss") { const sel = document.createElement("select"); state.rig.trusses.forEach((tt) => { const o = document.createElement("option"); o.value = tt.id; o.textContent = state.rig.simpleLighting?.presetId==='round44'?(window.GAMMA_LIGHT_UI_TEXT?.(tt.label)||tt.label):`奥から${E.trussRow(state.rig, tt.id)}列目${tt.label ? "・" + tt.label : ""}`; o.selected = tt.id === m.trussId; sel.append(o); }); sel.onchange = () => { m.trussId = sel.value; state.selTruss = sel.value; commit(); }; host.append(field("吊るバトン", sel));
          host.append(E.trussById(state.rig,m.trussId)?.axis==="depth"?field("奥行き",range(0,1,.01,m.u,depthText,v=>{m.u=v;draw();},()=>commit(),numDepth())):field("横位置", range(0, 1, 0.01, m.u, acrossText, (v) => { m.u = v; draw(); }, () => commit(), numAcross())));
          const tt = E.trussById(state.rig, m.trussId); host.append(field("高さ", el("span", "val", `約${tt ? metresText(tt.h) : "?"}（バトンから継承）`))); }
        if (m.type === "floor") { host.append(field("横位置", range(0, 1, 0.01, m.u, acrossText, (v) => { m.u = v; draw(); }, () => commit(), numAcross()))); host.append(field("奥行き", range(0, 1, 0.01, m.v, depthText, (v) => { m.v = v; draw(); }, () => commit(), numDepth()))); host.append(field("高さ", el("span", "val", "転がし（床）"))); }
        if (m.type === "side") { host.append(field("取り付け", seg([["shimote", "下手側"], ["kamite", "上手側"]], m.side, (v) => { m.side = v; commit(); }))); host.append(field("奥行き", range(0, 1, 0.01, m.v, depthText, (v) => { m.v = v; draw(); }, () => commit(), numDepth()))); host.append(field("高さ", range(0.3, state.dims.H, 0.1, m.h, (v) => `約${metresText(v)}`, (v) => { m.h = v; draw(); }, () => commit(), numMetres(0.3, state.dims.H, 0.1, "SSの高さ(m)")))); }
        if (m.type === "front") {
          host.append(field("横位置", range(0, 1, 0.01, m.u, acrossText, (v) => { m.u = v; draw(); }, () => commit(), numAcross())));
          host.append(field("舞台前から", range(1, 20, 0.5, m.ahead, (v) => `約${metresText(v)}`, (v) => { m.ahead = v; draw(); }, () => commit(), numMetres(1, 20, 0.5, "舞台前からの距離(m)"))));
          host.append(field("高さ", range(1, 16, 0.1, m.h, (v) => `約${metresText(v)}`, (v) => { m.h = v; draw(); }, () => commit(), numMetres(1, 16, 0.1, "前明かりの高さ(m)"))));
        }
        if (m.type !== "cyc") {
          // レーザーも、設置場所を増やさずこの灯体の種類から選ぶ。ホリゾントライトは既製バーなので対象外。
          /* ミラーボール（2026-10-03）は吊り物なので、バトンに付いている灯だけが選べる。 */
          const kinds = [["fixed", "固定"], ["moving", "ムービング"], ["laser", "レーザー"]];
          if (m.type === "truss") kinds.push(["mirrorball", "ミラーボール"]);
          host.append(field("動き・種類", seg(kinds, kindKey(f), (v) => setFixtureKind(f.id, v))));
          if (isBallFixture(f.id)) {
            host.append(el("p", "hint", "全キュー共通（機材の設定）"));
            renderMirrorBallSettings(host, f.id);
            host.append(el("p", "hint", "鏡を貼った球。細い光（ピンスポット）を当てると粒が部屋じゅうに散る。ピンにしたい灯体を選び、動きの「狙い」で「ミラーボール」を選ぶ。回す／止めるはシーンごと（動きパネル）"));
          }
          if (f.kind !== "laser") {
            host.append(field("光", seg([["spot", "スポット"], ["wash", "ウォッシュ"]], f.opticalType || "legacy", (v) => setOpticalType(f.id, v), "optical-choices")));
            if (!f.opticalType) host.append(el("p", "hint", "旧表示の灯体です。光を選ぶと新しい見え方に切り替わります。"));
            if (f.opticalType === "wash" && spotShapeCount(f)) host.append(el("p", "warn", "模様・カッターの設定を保持中。実機の能力を確認してください。"));
          }
        }
        /* 色の作り方（2026-09-28）: カラーホイール機は色を混ぜられない＝キューの間・動きの中の色は一瞬で替わる（実機どおり）。レーザー・ホリゾントは対象外。 */
        if (m.type !== "cyc" && !(E.isLaser && E.isLaser(f))) {
          const cm = seg([["mix", "混色（CMY/RGB）"], ["wheel", "カラーホイール"]], f.colorMode === "wheel" ? "wheel" : "mix", (v) => {
            if (v === "wheel") f.colorMode = "wheel"; else delete f.colorMode;
            commit(v === "wheel" ? `${label(f.id)}をカラーホイール機にしました（色は一瞬で替わります）` : `${label(f.id)}を混色の灯にしました`);
          });
          cm.title = "混色＝CMY/RGB で途中の色を作れる（フェードで混ざる）。カラーホイール＝色板を回す機種。途中の色が無いので、スナップの遅れの後に一瞬で替わる";
          host.append(field("色の作り方", cm));
        }
        // 複製・反対側へコピー・削除は図の下の帯へ移した（同じ操作を2か所に置かない）
      } else if (ids.length > 1) {
        host.append(el("p", "kicker", `${ids.length}灯を選択中`));
        const opticalFixtures = ids.map(fixtureById).filter((f) => f && f.mount.type !== "cyc" && f.kind !== "laser");
        if (opticalFixtures.length) {
          const types = new Set(opticalFixtures.map((f) => f.opticalType || "legacy"));
          host.append(field("光", seg([["spot", "スポット"], ["wash", "ウォッシュ"]],
            types.size === 1 ? [...types][0] : "mixed", (next) => {
              const changed = opticalFixtures.filter((f) => f.opticalType !== next);
              if (!changed.length) return;
              changed.forEach((f) => { const prevClass = beamClassNow(f); f.opticalType = next; retuneBeamDefault(f, prevClass); });
              const needsFixtureCheck = next === "wash" && changed.some(spotShapeCount);
              commit(`${changed.length}灯の光を${next === "wash" ? "ウォッシュ" : "スポット"}にしました`);
              if (needsFixtureCheck) toast("模様・カッターの設定は保持しました。実機で使う場合は灯体を確認してください");
            }, "optical-choices")));
          if (types.has("legacy")) host.append(el("p", "hint", "旧表示の灯体を含みます。光を選ぶと新しい見え方に切り替わります。"));
          if (opticalFixtures.length !== ids.length) host.append(el("p", "hint", "レーザーとホリゾントライトは光の変更対象から外します。"));
          if (opticalFixtures.some((f) => f.opticalType === "wash" && spotShapeCount(f)))
            host.append(el("p", "warn", "模様・カッターの設定を保持中。実機の能力を確認してください。"));
        }
      }
      return;
    }
    // ---- 動きモード ----
    // パネル名「照明デザイン」は静的HTML(#insphead)へ移した。ここでは繰り返さない。
    if (!ids.length) {
      host.append(el("p", "hint", "平面図か一覧で灯体を選ぶと、ここで色・向き・広がりを直せます"));
      return;
    }
    if (ids.some(isBallFixture)) { renderMirrorBallInspector(host, ids); return; }
    if (ids.some((id) => E.isLaser && E.isLaser(fixtureById(id)))) { renderLaserInspector(host, ids); return; }
    if (ids.length === 1) {
      const fid = ids[0]; const f = fixtureById(fid);
      const initialAim = !lightOf(fid) ? defaultAim(f) : null;
      const l = lightOf(fid) || pendingLightDraft(fid, E.newLightCue({ on: false, surface: initialAim.surface, path: { kind: "still", a: initialAim.a } }));
      if (!lightOf(fid)) host.pendingOffCue = { fid, light: l, owner: cue() };
      if (l.on !== true) host.append(el("p", "hint off-edit-note", "消灯中・設定のみ編集"));
      host.append(el("p", "kicker", `${escapeHtml(label(fid))}（${E.isMoving(f) ? "ムービング" : "固定"}）　${escapeHtml(f.name || "")}`));
      const g = groupOf(fid);
      if (g) { const box = el("div", "box"); box.append(btn("組から外す", () => ungroup(fid), "small quiet")); host.append(box); }
      /* 消灯中もこの灯の設定を編集できる。未設定の灯は設定が実際に変わったときに off の cue を作り、
         選択しただけではデータを変えない。消灯状態は保ち、設定変更だけを保存する。 */
      /* ---- 欄の構成（2026-09-13 本人要望で作り直し） ----
         ①光の色 → ②当てる場所（位置オートメーションを含む） → ③光の強さ → ④光の広がり → ⑤模様・カッター → ⑥動きの時間。
         **オートメーション（自動で動かす）は項目ごとに持つ**。位置を動かしても、
         光の強さ・光の広がりは勝手にはオンにならない（同日 本人指定）。
         旗は別に持たず、これまでどおりデータから決める:
           位置 ＝ 軌道が「動きなし」以外／強さ ＝ levelTo がある／広がり ＝ beamDegTo がある。
         運び方（時間・切り返し・遅れ）は3つで共通なので、どれかが動いていれば⑥に出す。 */
      const p = l.path || { kind: "still" };
      const mover = E.isMoving(f);
      const autoPos = mover && p.kind !== "still";          // 位置のオートメーション
      const autoLevel = mover && l.levelTo != null;          // 光の強さのオートメーション
      const autoSpread = mover && l.beamDegTo != null;       // 光の広がりのオートメーション
      const anyAuto = autoPos || autoLevel || autoSpread;
      const box = (title) => { const b = el("div", "pbox"); if (title) b.append(el("p", "kicker", title)); host.append(b); return b; };
      const heightField = (b, label2, point) => {
        if (l.surface === "floor") return; // 床は高さ0固定。UIに出さない
        // 客席: 手前端からどれだけ客席側か。前明かりの「舞台前から」と同じ尺度
        if (l.surface === "house") b.append(field(label2.replace("高さ", "舞台前から"), range(0.5, E.HOUSE_AHEAD_MAX, 0.5, point.aheadM || 6, (v) => `約${metresText(v)}`, (v) => { point.aheadM = v; draw(); }, () => commit(), numMetres(0.5, E.HOUSE_AHEAD_MAX, 0.5, "舞台前からの距離(m)"))));
        b.append(field(label2, range(0, state.dims.H, 0.1, point.hM || 0, (v) => `約${metresText(v)}`, (v) => { point.hM = v; draw(); }, () => commit(), numMetres(0, state.dims.H, 0.1, "高さ(m)"))));
      };

      /* ① 光の色。よく使う6色＋自分で作った色（ショー共通）。作った色はそのまま並ぶので、
         別の灯からもワンタッチで選べる（2026-09-11 本人要望）。 */
      {
        const autoColor=mover && f.mount.type !== "cyc" && l.colorTo != null;
        const b = box(autoColor ? "始点の色" : "光の色");
        b.dataset.colourPanel="single";
        const isCyc = f.mount.type === "cyc";
        const setSolidColor = (c, quiet) => {
          setLight(fid, isCyc ? { color: c, cycGradient: null } : { color: c });
          quiet ? draw() : commit();
        };
        const swatch = (c, custom) => {
          const sb = document.createElement("button"); sb.type = "button"; sb.className = custom ? "custom" : "";
          sb.style.background = c; sb.title = custom ? `作った色 ${c}` : c;
          sb.setAttribute("aria-pressed", String(!cycGradientOf(l) && (l.color || "").toLowerCase() === c.toLowerCase()));
          sb.onclick = () => setSolidColor(c);
          return sb;
        };
        const sw = el("div", "swatches");
        COLORS.forEach((c) => sw.append(swatch(c, false)));
        state.palette.forEach((c) => sw.append(swatch(c, true)));
        const pick = document.createElement("input"); pick.type = "color"; pick.className = "mkcolor";
        pick.value = /^#[0-9a-f]{6}$/i.test(l.color || "") ? l.color : "#ffd27a";
        pick.title = "色を作る（作った色はショー全体で使えます）";
        bindDetailColor(pick, () => setSolidColor(pick.value, true), () => {
          const c = pick.value.toLowerCase();
          if (!isKnownPresetColor(c) && !state.palette.some((x) => x.toLowerCase() === c)) {
            state.palette.push(c); if (state.palette.length > 12) state.palette.shift();
          }
          setLight(fid, isCyc ? { color: c, cycGradient: null } : { color: c }); commit(`色 ${c} を作りました（ほかの灯からも選べます）`);
        });
        sw.append(pick);
        if (isCyc) sw.append(btn("グラデーション", () => openCycGradientDialog(fid), "gradbtn", "画面の左端から右端へ色を配る"));
        b.append(sw);
        /* 第6弾（2026-09-27）: 終点の色。ムービングだけ。強さ・広がりと同じ位相で、始めの色から終わりの色へ移る。 */
        if (mover && !isCyc) {
          const head = el("div", "pboxhead colour-automation");
          head.append(switchBtn(autoColor, autoColor ? "色が動きの中で移っています。押すと止めます（始めの色に戻ります）" : "押すと動きの終点に別の色を置き、位置と同じ位相で色が移ります", () => {
            const l2 = editableLight(fid);
            if (l2.colorTo != null) { delete l2.colorTo; commit("色の動きを止めました"); }
            else { l2.colorTo = /^#[0-9a-f]{6}$/i.test(l2.color || "") ? l2.color : "#f2ead6"; commit("動きの終点に色を置きました（終点の色を選んでください）"); }
          }));
          b.prepend(head);
          if (autoColor) {
            b.append(el("p","kicker","終点の色"));
            const sw2 = el("div", "swatches");
            const swatch2 = (c, custom) => {
              const sb = document.createElement("button"); sb.type = "button"; sb.className = custom ? "custom" : "";
              sb.style.background = c; sb.title = custom ? `作った色 ${c}` : c;
              sb.setAttribute("aria-pressed", String((l.colorTo || "").toLowerCase() === c.toLowerCase()));
              sb.onclick = () => { setLight(fid, { colorTo: c }); commit(); };
              return sb;
            };
            COLORS.forEach((c) => sw2.append(swatch2(c, false)));
            state.palette.forEach((c) => sw2.append(swatch2(c, true)));
            const pick2 = document.createElement("input"); pick2.type = "color"; pick2.className = "mkcolor";
            pick2.value = /^#[0-9a-f]{6}$/i.test(l.colorTo || "") ? l.colorTo : "#ffd27a";
            pick2.title = "終点の色を作る";
            bindDetailColor(pick2, () => { setLight(fid, { colorTo: pick2.value }); draw(); },
              () => { setLight(fid, { colorTo: pick2.value.toLowerCase() }); commit(); });
            sw2.append(pick2);
            b.append(sw2);
          }
        }
        const cur = (l.color || "").toLowerCase();
        if (state.palette.some((x) => x.toLowerCase() === cur)) {
          b.append(btn(`この色（${cur}）を作った色から外す`, () => { state.palette = state.palette.filter((x) => x.toLowerCase() !== cur); commit(); }, "small quiet"));
        }
      }

      /* ② 当てる場所。どの面を狙うかと位置のオートメーションを同じ箱にまとめる。
         ホリゾントライトは狙い点を持たない帯（つねに奥の壁を染める）ので、この箱ごと出さない
         （2026-09-13 本人指摘「もとから一列のバー」。横位置・長さ・床/上部は配置パネルへ）。 */
      let aimBox = null;
      if (f.mount.type !== "cyc") {
        const b = aimBox = box("狙い");
        /* ミラーボール（2026-10-03）: 仕込みに球があるときだけ、狙いに「ミラーボール」が増える。 */
        const ballsInRig = mirrorBallsInRig();
        const aimOpts = [["floor", "床"], ["back", "ホリゾント"], ["house", "客席"], ["air", "空中"]];
        if (ballsInRig.length) aimOpts.push(["mirrorball", "ミラーボール"]);
        const aimBall = E.mirrorBallTargetOf ? E.mirrorBallTargetOf(l, state.rig) : null;
        const aimNow = aimBall ? "mirrorball" : l.surface;
        b.append(field(null, seg(aimOpts, aimNow, (v) => {
          if (v === "mirrorball") { aimAtMirrorBall(fid, (aimBall || ballsInRig[0]).id); commit(`${label(fid)}を${label((aimBall || ballsInRig[0]).id)}へ向けました`); return; }
          const l0 = lightOf(fid); if (l0 && l0.target) delete l0.target;
          setLight(fid, { surface: v }); restyleToSurface(fid);
          const l2 = editableLight(fid); if (l2.path && l2.path.kind === "circle") l2.path.plane = (v === "back" || v === "house") ? "frontVertical" : v === "floor" ? "horizontal" : (l2.path.plane || "horizontal");
          commit();
        }, "aim-surfaces"), true));
        if (aimNow === "mirrorball") {
          if (ballsInRig.length > 1) b.append(field("どの球", seg(ballsInRig.map((bf) => [bf.id, label(bf.id)]), aimBall.id, (v) => { aimAtMirrorBall(fid, v); commit(`${label(fid)}を${label(v)}へ向けました`); })));
          const deg = E.beamDegOf(f, l);
          if (deg > E.MIRROR_BALL.pinWideDeg) {
            b.append(el("p", "warn", `広がり${Math.round(deg)}°。ピンは細い光（${E.MIRROR_BALL.pinBeamDeg}°前後）で球に当てるのが普通です`));
            if (E.isMoving(f)) b.append(btn(`${E.MIRROR_BALL.pinBeamDeg}°に絞る`, () => { setLight(fid, { beamDeg: E.MIRROR_BALL.pinBeamDeg }); commit(`${label(fid)}を${E.MIRROR_BALL.pinBeamDeg}°に絞りました`); }, "small"));
            else b.append(el("p", "hint", "固定灯の広がりは配置パネル（仕込み）で変えます"));
          }
          b.append(el("p", "hint", "狙いは球の中心に固定されます（球を動かすと追従）。粒は平面図＝床、正面図＝床とホリゾント"));
        }
        if (l.surface === "house" || l.surface === "air") {
          /* まぶしさ（光源から丸く広がるほう）の大きさ。光の帯とは別のレイヤーなので別に決める。 */
          b.append(field("まぶしさ", range(0.2, 3, 0.1, glareMul(l),
            (v) => `${v.toFixed(1)}倍（${v < 0.6 ? "小さく締まる" : v > 1.6 ? "視界が飛ぶ" : "普通"}）`,
            (v) => { l.glare = v; draw(); }, () => commit())));
        }
        if (!autoPos && aimNow !== "mirrorball") {
          heightField(b, "高さ", p.a || E.newPoint());
          if (!mover && p.kind !== "still") b.append(el("p", "warn", "⚠ この灯には動きが付いたままです。固定灯なので実際には動きません。"));
        }
      }

      /* ③ 光の強さ。0まで下げると消灯と同じ扱いになり、図から消える（2026-09-13 本人決定）。
         動かしているときは始点と終点を持ち、位置と同じ位相で往復する。効き方（カーブ）は環境設定。 */
      {
        const b = box(mover ? null : "光量");
        const fmtLv = (v) => (v <= 0 ? "0%（消灯）" : `${Math.round(v)}%（${LEVEL_WORD(v)}）`);
        /* 強さだけのオートメーション。位置を動かしていても、ここを入れるまで強さは変わらない。 */
        if (mover) {
          const head = el("div", "pboxhead"); head.append(el("p", "kicker", "光量"));
          head.append(switchBtn(autoLevel, autoLevel ? "光量が動いています。押すと止めます（始点の値で止まります）" : "押すと光量に始点と終点を置いて動かします", () => {
            const l2 = editableLight(fid);
            if (autoLevel) { delete l2.levelTo; if (l2.strobe) l2.strobe = { ...l2.strobe, on: false }; commit("光量の動きを止めました"); }
            else {
              l2.levelTo = levelOf(l2);
              /* 明滅（旧・ストロボ箱）は強さのオートメーションの中身にした（2026-09-13 本人要望）。
                 入れた瞬間から点滅すると驚くので、既定は「やわらかい・沈む深さ0」＝見た目は変化なし。
                 種類を〈ストロボ〉にする、または沈む深さを上げると点滅が出る。 */
              const st0 = l2.strobe || {};
              l2.strobe = { on: true, kind: st0.kind || "soft", hz: E.finite(st0.hz, 6), duty: E.finite(st0.duty, 50), depth: E.finite(st0.depth, 0) };
              commit("光量に始点と終点を置きました");
            }
          }));
          b.append(head);
        }
        b.append(field(autoLevel ? "始点" : null, range(0, 100, 1, levelOf(l), fmtLv, (v) => { l.level = v; requestDraw(); }, () => commit()), true));
        if (autoLevel) b.append(field("終点", range(0, 100, 1, E.clamp(E.finite(l.levelTo, levelOf(l)), 0, 100), fmtLv, (v) => { l.levelTo = v; requestDraw(); }, () => commit()), true));
        /* 明滅（旧「ストロボ」の箱）。2026-09-13 本人要望で<b>光の強さのオートメーションの中身</b>にした。
           始点・終点の往復に、時間で繰り返す点滅を上乗せする——往復のどの位置でも同じように点滅する。
           種類は2択: 〈ストロボ〉＝矩形波でパパパッと切り替わる（旧「くっきり」。これがストロボそのもの）／
           〈やわらかい〉＝1−cosの滑らかな明滅でフェード寄り。沈む深さ0なら点滅しない＝往復だけになる。
           速さ(Hz)と、種類ごとの1つのパラメータ（点灯の長さ／沈む深さ）はそのまま残してある。 */
        if (mover && autoLevel) {
          const st = l.strobe || {};
          const setStrobe = (patch) => { const l2 = editableLight(fid); l2.strobe = { ...l2.strobe, on: true, ...patch }; };
          const kind = st.kind || "soft";
          /* 種類（2026-09-27）: 実機の語彙（GDTF）に合わせて9種。保存値は engine の kind そのまま。 */
          const KIND_OPTS = [["sharp", "ストロボ（くっきり）"], ["soft", "パルス（やわらかい）"], ["rampUp", "パルス・ゆっくり開く"], ["rampDown", "パルス・ゆっくり閉じる"], ["random", "ランダム"], ["randomPulse", "ランダムパルス"], ["flicker", "ちらつき（炎）"], ["lightning", "稲妻"], ["heartbeat", "鼓動"]];
          const kindSel = document.createElement("select");
          KIND_OPTS.forEach(([k, t]) => { const o = document.createElement("option"); o.value = k; o.textContent = t; o.selected = k === kind; kindSel.append(o); });
          kindSel.onchange = () => { const patch = { kind: kindSel.value }; if (["flicker", "lightning", "random", "randomPulse"].includes(kindSel.value) && st.seed == null) patch.seed = Math.floor(Math.random() * 1e6); setStrobe(patch); commit(); };
          b.append(field("種類", kindSel, true));
          const hz = E.clamp(E.finite(st.hz, 6), 0.3, 20);
          b.append(field("速さ", range(0.3, 20, 0.1, hz, (v) => `1秒に${v % 1 === 0 ? v : v.toFixed(1)}回`, (v) => { setStrobe({ hz: v }); draw(); }, () => commit()), true));
          /* 実機のスパイク（底）・ブラインダー（周数＋終わったら）。 */
          b.append(field("消えている間の強さ", range(0, 90, 5, E.clamp(E.finite(st.floor, 0), 0, 90), (v) => (v <= 0 ? "真っ暗" : `${Math.round(v)}%（スパイク）`), (v) => { setStrobe({ floor: v }); draw(); }, () => commit()), true));
          b.append(field("繰り返し", range(0, 20, 1, E.clamp(E.finite(st.loops, 0), 0, 20), (v) => (v <= 0 ? "ずっと" : `${Math.round(v)}周で止める`), (v) => { setStrobe({ loops: v }); draw(); }, () => commit()), true));
          if (E.finite(st.loops, 0) >= 1) b.append(field("終わったら", seg([["off", "消す"], ["hold", "点けたまま（ブラインダー）"]], st.after === "hold" ? "hold" : "off", (v) => { setStrobe({ after: v }); commit(); }), true));
          if (kind === "sharp" || kind === "random") {
            b.append(field("点灯の長さ", range(5, 95, 5, E.clamp(E.finite(st.duty, 50), 5, 95), (v) => `${Math.round(v)}%（${v < 30 ? "短く鋭い" : v > 70 ? "長め" : "半々"}）`, (v) => { setStrobe({ duty: v }); draw(); }, () => commit()), true));
          } else {
            b.append(field("沈む深さ", range(0, 100, 5, E.clamp(E.finite(st.depth, 0), 0, 100), (v) => `${Math.round(v)}%（${v < 5 ? "点滅なし" : v < 30 ? "うっすら" : v > 80 ? "ほぼ消える" : "はっきり"}）`, (v) => { setStrobe({ depth: v }); draw(); }, () => commit()), true));
          }
        }
      }

      /* ④ 光の広がり。ムービングはシーンごとにズームできる（実機は7〜50°程度）。
         固定灯はレンズ／ランプで決まるので仕込みの値を編集する（シーン別には変わらない）。 */
      if (f.mount.type === "cyc") {
        /* ホリゾントライトは「広がり」ではなく「壁をどこまで登るか」を実寸(m)で持つ
           （2026-09-13 本人指定で最大10m）。仕込みの値なのでシーンごとには変わらない。 */
        const b = box("光の届く高さ");
        const top = f.mount.rung === "top";
        b.append(field(top ? "壁を降りる高さ" : "壁を登る高さ", range(0.5, E.CYC_REACH_MAX, 0.5, E.clamp(E.finite(f.mount.reachM, 4), 0.5, E.CYC_REACH_MAX), metresText, (v) => { f.mount.reachM = v; draw(); }, () => commit(), numMetres(0.5, E.CYC_REACH_MAX, 0.5, "壁に届く高さ(m)")), true));
      } else {
        const b = box(mover ? null : "光の広がり");
        const fmtDeg = (v) => `${Math.round(v)}°（${v < 12 ? "細い" : v < 26 ? "普通" : v < 45 ? "広い" : "とても広い"}）`;
        if (mover) {
          /* 広がりだけのオートメーション。位置・強さとは独立に入り切りする。 */
          const head = el("div", "pboxhead"); head.append(el("p", "kicker", "光の広がり"));
          head.append(switchBtn(autoSpread, autoSpread ? "広がりが動いています。押すと止めます（始点の値で止まります）" : "押すと広がりに始点と終点を置いて動かします", () => {
            const l2 = editableLight(fid);
            if (autoSpread) { delete l2.beamDegTo; commit("広がりの動きを止めました"); }
            else { l2.beamDegTo = E.beamDegOf(f, l2); commit("広がりに始点と終点を置きました"); }
          }));
          b.append(head);
        }
        /* 数字はカタログの呼び角＝光の縁（フィールド角）。範囲は種類ごと（2026-10-05 D3）。
           種類を選んだ灯には「明るい芯 約◯°」（ビーム角の目安）を添える（D4。数字は1つのまま）。 */
        const coreHint = el("p", "hint beam-core-hint", "");
        const showCore = (deg) => {
          const core = E.beamCoreDegOf ? E.beamCoreDegOf(f, l, deg) : null;
          coreHint.textContent = core == null ? "" : `明るい芯 約${Math.round(core)}°（数字は光の縁の角度）`;
          coreHint.hidden = core == null;
        };
        if (mover) {
          const rg = beamRangeFor(f, E.beamDegOf(f, l), l.beamDegTo);
          b.append(beamSpreadField(f, autoSpread ? "始点" : null, rg, E.beamDegOf(f, l), fmtDeg, (v) => { l.beamDeg = v; showCore(v); draw(); }));
          if (autoSpread) b.append(beamSpreadField(f, "終点", rg, E.clamp(E.finite(l.beamDegTo, E.beamDegOf(f, l)), rg.min, rg.max), fmtDeg, (v) => { l.beamDegTo = v; draw(); }, true));
          showCore(E.beamDegOf(f, l));
        } else {
          const cur = f.beamDeg == null ? 16 : f.beamDeg, rg = beamRangeFor(f, cur);
          b.append(beamSpreadField(f, null, rg, cur, fmtDeg, (v) => { f.beamDeg = v; showCore(v); draw(); }));
          showCore(cur);
        }
        b.append(coreHint);
        b.append(field("ボケ感", range(0, 10, 1, E.opticalSoftnessOf(f, l),
          (v) => `${Math.round(v)}/10（${v < 3 ? "くっきり" : v < 7 ? "普通" : "やわらかい"}）`,
          (v) => { l.beamEdgeSoftness = v; draw(); }, () => commit()), true));
      }

      /* ⑤ 模様（ゴボ）。光に載せる形。2026-09-13 本人決定「案B」で、実機の絵柄ではなく
         舞台照明の分類名で自前に描いたものを持つ（rig-engine の GOBOS）。
         回す前提のもの（rot）と回さない前提のもの（stat）を分けて並べる——実機のホイールと同じ考え方。 */
      if (f.mount.type !== "cyc") {
        const b = box("模様（ゴボ）");
        const cur = l.gobo || "none";
        b.append(goboPicker(cur, false, (id) => { setLight(fid, { gobo: id }); commit(); }));
        if (cur !== "none") {
          const spin = E.clamp(E.finite(l.goboSpin, 0), -100, 100);
          b.append(field("回す速さ", range(-100, 100, 5, spin, spinText,
            (v) => { l.goboSpin = v; draw(); }, () => commit()), true));
          /* 向きは回しているときも残す（2026-09-13 本人指定）。回している間は「回り始めの向き」
             として効くので、灯ごとにずらして揃わないようにするのに使える。 */
          b.append(field("向き", range(0, 360, 5, E.clamp(E.finite(l.goboAngle, 0), 0, 360), (v) => `${Math.round(v)}°`,
            (v) => { l.goboAngle = v; draw(); }, () => commit()), true));
          /* ぼけ具合＝実機でいうフォーカス。くっきり出すと形が読め、ぼかすと質感になる
             （2026-09-13 本人要望）。 */
          b.append(field("ぼけ", range(0, SOFT_MAX, SOFT_STEP, softOf(l), softText,
            (v) => { l.goboSoft = v; draw(); }, () => commit(), numSoft), true));
        }
      }

      /* ⑤' カッター（四角に切る）／バーンドア（四方から切る）（2026-09-14 本人要望）。
         カッター＝光を四角にする。固定・ムービングの両方で、このシーンの値（ゴボと同じ層）。
         幅・奥行き（奥の壁・客席なら幅・高さ）の2つと形の見本だけ。細かい調整はしない（本人指定）。
         バーンドア＝固定灯だけの装備で、仕込みの値（fixture.barn）＝全シーン共通。四方の閉め具合だけを持つ。 */
      if (f.mount.type !== "cyc") {
        const b = box(null);
        const sh = E.shutterActive(l) ? l.shutter : null;
        const head = el("div", "pboxhead"); head.append(el("p", "kicker", "カッター"));
        head.append(switchBtn(Boolean(sh), sh ? "光を四角に切っています。押すと丸に戻します（形は覚えておきます）" : "押すと光を四角に切ります（幅と奥行きを決められます）", () => {
          const l2 = editableLight(fid);
          if (E.shutterActive(l2)) { l2.shutter = { ...l2.shutter, on: false }; commit("カッターを外しました"); }
          else { l2.shutter = E.newShutter(l2.shutter ? { ...l2.shutter, on: true } : {}); commit("カッターで四角に切りました"); }
        }, "四角に切る"));
        b.append(head);
        if (sh) {
          const AX = frameAxisLabels(l.surface);
          b.append(field(AX.w, range(E.SHUTTER_MIN, E.SHUTTER_MAX, 0.05, E.clamp(E.finite(sh.w, 1), E.SHUTTER_MIN, E.SHUTTER_MAX), shutterText, (v) => { l.shutter.w = v; draw(); }, () => commit(), numShutter), true));
          b.append(field(AX.h, range(E.SHUTTER_MIN, E.SHUTTER_MAX, 0.05, E.clamp(E.finite(sh.h, 1), E.SHUTTER_MIN, E.SHUTTER_MAX), shutterText, (v) => { l.shutter.h = v; draw(); }, () => commit(), numShutter), true));
          b.append(field("回転", range(-E.SHUTTER_ROT_MAX, E.SHUTTER_ROT_MAX, 5, rotOf(sh), rotText, (v) => { l.shutter.rot = v; draw(); }, () => commit()), true));
        }
      }
      if (!mover && f.mount.type !== "cyc") {
        const b = box("バーンドア（四方から切る）");
        const bd = E.barnOf(f), LB = barnLabels(l.surface);
        b.append(barnGrid(LB, (k) => Math.round(bd[k] * 100), (k, v) => { f.barn = { ...E.barnOf(f), [k]: v / 100 }; draw(); }, () => commit()));
        if (E.barnActive(f)) b.append(btn("全部開く", () => { delete f.barn; commit(`${label(fid)}のバーンドアを開きました`); }, "small quiet"));
      }

      /* ② 当てる場所の中の位置オートメーション（ムービングのみ）。スイッチは<b>位置だけ</b>を入り切りする——
         ここを入れても光の強さ・光の広がりはオフのままで、それぞれの箱で別に入れる
         （2026-09-13 本人指定「それぞれの項目がオートメーションのONOFFを持つイメージ」）。 */
      if (mover) {
        const details=el("details","");details.append(el("summary","kicker","動きの型"));
        const speed=el("div","");details.append(speed);motionFields(speed,fid);host.append(details);
        const b = aimBox || box(null);
        const head = el("div", "pboxhead"); head.append(el("p", "kicker", "位置"));
        head.append(switchBtn(autoPos, autoPos ? "位置が動いています。押すと止めます（いまの位置で止まります）" : "押すと始点と終点を置いて位置を動かします", () => {
          if (autoPos) {
            const a = currentPoint(l);
            setLight(fid, { path: { kind: "still", a: { ...a } } });
            commit("位置の動きを止めました（いまの位置で止まっています）");
          } else {
            setKind(fid, "line");
            commit("位置に始点と終点を置きました。狙いで軌道の形と高さを決められます");
          }
        }));
        b.append(head);
        if (autoPos) {
          /* 軌道の形とその寸法。止める／動かすは上のスイッチが持つので「動きなし」は置かない。 */
          b.append(field("軌道", seg([["line", "往復"], ["circle", "円"], ["eight", "8の字"], ["poly", "点の列"]], p.kind, (v) => { setKind(fid, v); commit(); }), true));
          if (p.kind === "line") {
            b.append(field("始め方", seg([["a", "始点 → 終点"], ["b", "終点 → 始点"]], p.start || "a", (v) => { p.start = v; commit(); })));
            heightField(b, "始点の高さ", p.a); heightField(b, "終点の高さ", p.b);
            /* 端で止まる秒（2026-09-27）。卓の Width／Transition を「止まる秒」で持つ。 */
            const dw = p.dwell || {};
            const dwText = (v) => (v < 0.05 ? "止まらない" : `${v.toFixed(1)}秒止まる`);
            b.append(field("始点で止まる", range(0, 10, 0.1, E.finite(dw.a, 0), dwText, (v) => { p.dwell = { ...(p.dwell || {}), a: v }; draw(); }, () => commit())));
            b.append(field("終点で止まる", range(0, 10, 0.1, E.finite(dw.b, 0), dwText, (v) => { p.dwell = { ...(p.dwell || {}), b: v }; draw(); }, () => commit())));
          }
          if (p.kind === "poly") {
            /* 点の列（2026-09-27）。平面図で番号の丸をつまんで動かせる。各点に「動く秒」「止まる秒」。 */
            const pts = Array.isArray(p.points) ? p.points : (p.points = []);
            b.append(field("回り方", seg([["loop", "ぐるっと"], ["bounce", "往復"], ["once", "一度だけ"]], p.mode || "loop", (v) => { p.mode = v; commit(); }), true));
            const total = E.polyCycleMs(p) / 1000;
            b.append(el("p", "hint", `${pts.length}点・1周 ${total.toFixed(1)}秒（各点の秒数の合計）`));
            pts.forEach((pt, k) => {
              const row = el("div", "field wide"); row.append(el("span", null, `点${k + 1}`));
              const wrap = el("div", "seg");
              const mk = (lab, key, val, max) => { const i = document.createElement("input"); i.type = "number"; i.className = "numin"; i.min = 0; i.max = max; i.step = 0.1; i.value = val; i.title = lab; i.style.width = "4.6em"; i.onchange = () => { pt[key] = E.clamp(E.finite(i.value, val), 0, max); commit(); }; const lb = el("span", null, lab); lb.style.fontSize = "12px"; wrap.append(lb, i); };
              mk("動く秒", "moveSec", E.finite(pt.moveSec, 1), 600); mk("止まる秒", "dwellSec", E.finite(pt.dwellSec, 0), 600);
              wrap.append(btn("✕", () => { if (pts.length <= 2) { toast("点は2つ以上必要です"); return; } pts.splice(k, 1); commit(`点${k + 1}を消しました`); }, "small quiet", "この点を消す"));
              row.append(wrap); b.append(row);
            });
            b.append(btn("＋ 点を足す（最後の点の隣に）", () => {
              if (pts.length >= 24) { toast("点は24までです"); return; }
              const last = pts[pts.length - 1] || E.newPoint();
              pts.push({ ...last, u: E.clamp(E.finite(last.u, 0.5) + 0.12, 0, 1), moveSec: E.finite(last.moveSec, 1), dwellSec: E.finite(last.dwellSec, 0) });
              commit(`点${pts.length}を足しました`);
            }, "small"));
            if (pts[0]) heightField(b, "点1の高さ（全点に同じ高さ）", pts[0]);
          }
          if (p.kind === "circle" || p.kind === "eight") {
            if (l.surface === "air") b.append(field("回る面", seg([["horizontal", "水平"], ["frontVertical", "客席側から見た縦"], ["sideVertical", "舞台横から見た縦"]], p.plane || "horizontal", (v) => { p.plane = v; commit(); }, "col"), true));
            b.append(field("回る向き", seg([["cw", "時計回り"], ["ccw", "反時計回り"]], p.dir, (v) => { p.dir = v; commit(); })));
            /* 円は2軸で持つ＝楕円にできる（2026-09-11 本人要望）。軸の呼び名は面で変わる。 */
            const AXIS = { horizontal: ["左右のふくらみ", "奥行きのふくらみ"], frontVertical: ["左右のふくらみ", "高さのふくらみ"], sideVertical: ["奥行きのふくらみ", "高さのふくらみ"] }[p.plane || "horizontal"];
            const lim = Math.max(state.dims.W, state.dims.H) / 2;
            b.append(field(AXIS[0], range(0.3, lim, 0.1, p.r, (v) => `約${metresText(v)}`, (v) => { p.r = v; draw(); }, () => commit(), numMetres(0.3, lim, 0.1, `${AXIS[0]}(m)`))));
            b.append(field(AXIS[1], range(0.3, lim, 0.1, p.r2 == null ? p.r : p.r2, (v) => `約${metresText(v)}`, (v) => { p.r2 = v; draw(); }, () => commit(), numMetres(0.3, lim, 0.1, `${AXIS[1]}(m)`))));
            b.append(field("傾き", range(-90, 90, 5, p.tilt == null ? 0 : p.tilt, (v) => (Math.round(v) === 0 ? "まっすぐ" : `${Math.round(v)}°`), (v) => { p.tilt = v; draw(); }, () => commit())));
            { const rr = p.r2 == null ? p.r : p.r2, tl = Math.round(p.tilt || 0);
              if (Math.abs(rr - p.r) >= 0.05 || tl) b.append(btn(p.kind === "eight" ? "傾きと形をそろえる" : "まん丸・まっすぐに戻す", () => { p.r2 = p.r; p.tilt = 0; commit(); }, "small quiet")); }
            heightField(b, "中心の高さ", p.c);
            b.append(field("始める位置", range(0, 1, 0.05, p.start || 0, (v) => `${Math.round(v * 360)}°`, (v) => { p.start = v; draw(); }, () => commit())));
          }
        }
      }

      /* ⑥ 動きの時間。位置・強さ・広がりで<b>共通</b>の運び方なので、どれか1つでも
         動いていれば出す（2026-09-13 本人要望のオートメーション化に合わせて別の箱に分けた）。 */
      if (mover) {
        const b = anyAuto || (state.copiedPath && state.copiedPath.from !== fid) ? box(null) : null;
        if (b && anyAuto) {
          b.append(el("p", "kicker", "動きの時間（位置・光量・広がりで共通）"));
          // 端での運び方（2026-09-12 本人指定で「切り返し」＝リニア／イーズ）。位置・強さ・広がりに共通
          /* 運び方（2026-09-27）: 従来の リニア／イーズ に、卓の Transition に当たる緩急を足した。
             データは path.curve（既定名か {accel,decel}）。「一定」「なめらか」は従来の easing に戻す＝古い版でも同じ形。 */
          const curveNow = typeof p.curve === "string" ? p.curve : (p.curve && typeof p.curve === "object") ? "custom" : ((p.easing || "ease") === "linear" ? "linear" : "ease");
          const curveSel = document.createElement("select");
          CURVE_LABELS.concat([["custom", "数値で（加速・減速）"]]).forEach(([k, t]) => { const o = document.createElement("option"); o.value = k; o.textContent = t; o.selected = k === curveNow; curveSel.append(o); });
          curveSel.onchange = () => {
            const v = curveSel.value;
            if (v === "linear" || v === "ease") { delete p.curve; p.easing = v; }
            else if (v === "custom") { p.curve = { accel: 0, decel: 0 }; }
            else { p.curve = v; delete p.easing; }
            commit();
          };
          b.append(field("運び方", curveSel, true));
          if (p.curve && typeof p.curve === "object") {
            b.append(field("加速（−100 なめらか … 200 急）", range(-100, 200, 10, E.finite(p.curve.accel, 0), (v) => `${Math.round(v)}`, (v) => { p.curve.accel = v; draw(); }, () => commit())));
            b.append(field("減速（−100 なめらか … 200 急）", range(-100, 200, 10, E.finite(p.curve.decel, 0), (v) => `${Math.round(v)}`, (v) => { p.curve.decel = v; draw(); }, () => commit())));
          }
          const secNow = l.periodSec == null ? E.SPEED_PERIOD_MS[l.speed] / 1000 : l.periodSec;
          if (p.kind === "poly") b.append(el("p", "hint", `点の列は各点の秒数の合計で回ります（1周 ${(E.polyCycleMs(p) / 1000).toFixed(1)}秒）`));
          else b.append(field("秒で決める", range(0.4, 30, 0.1, secNow, (v) => `${v.toFixed(1)}秒`, (v) => { l.periodSec = v; draw(); }, () => commit())));
          /* 何秒遅れて始めるか。組の「順番に動く」とは別に、一灯ずつずらせる（2026-09-12 本人要望）。 */
          b.append(field("オフセット", range(-10, 10, 0.1, E.finite(l.offsetSec, 0), (v) => (Math.abs(v) < 0.05 ? "なし" : `${v > 0 ? "+" : ""}${v.toFixed(1)}秒`), (v) => { l.offsetSec = v; draw(); }, () => commit())));
          const acts = el("div", "seg");
          acts.append(btn(state.copiedPath && state.copiedPath.from === fid ? "コピー済み" : "この動きをコピー", () => {
            state.copiedPath = { from: fid, label: label(fid), path: JSON.parse(JSON.stringify(p)), speed: l.speed, periodSec: l.periodSec, beamDeg: l.beamDeg, beamDegTo: l.beamDegTo, levelTo: l.levelTo, colorTo: l.colorTo };
            renderAll(); toast(`${label(fid)}の動きをコピーしました。別のムービングを選んで貼り付けられます。`);
          }, "small"));
          b.append(field("動きのコピー", acts));
        }
        if (b && state.copiedPath && state.copiedPath.from !== fid) {
          const c = state.copiedPath;
          b.append(field("貼り付け", btn(`${c.label}の動きを貼り付ける`, () => {
            setLight(fid, { path: JSON.parse(JSON.stringify(c.path)), speed: c.speed, periodSec: c.periodSec, beamDeg: c.beamDeg, beamDegTo: c.beamDegTo, levelTo: c.levelTo, colorTo: c.colorTo });
            commit(`${c.label}の動きを${label(fid)}へ写しました（オフセットは灯ごとのまま）`);
          }, "small primary")));
        }
      }
      // 消す操作はパネル右上のオン・オフへ一本化した（2026-09-13 本人要望）。
      return;
    }
    // 2灯だけの一時連動。既存の舞台中央線による鏡映を初期値に保ち、灯体の中点も選べる。
    if (ids.length === 2) {
      const pair = selectedAimPair();
      const active = aimMirrorActive();
      const group = el("div", "tsbtns");
      const stageButton = btn("舞台基準", () => toggleAimMirror("stage"), "small quiet");
      stageButton.id = "aim-mirror-stage";
      stageButton.disabled = !pair;
      stageButton.title = pair
        ? "狙い先と照射軌道を舞台中央線で左右反転します。灯体の設置位置は動きません"
        : "同じ照射面・同じ軌道種類の2灯を選ぶと使えます";
      stageButton.setAttribute("aria-pressed", String(Boolean(active) && aimMirrorBasis() === "stage"));
      const pairButton = btn("灯体間基準", () => toggleAimMirror("pair"), "small quiet");
      pairButton.id = "aim-mirror-pair";
      pairButton.disabled = !pair;
      pairButton.title = pair
        ? "選んだ2灯体の左右の中点を基準に、狙い先と照射軌道を左右反転します"
        : "同じ照射面・同じ軌道種類の2灯を選ぶと使えます";
      pairButton.setAttribute("aria-pressed", String(Boolean(active) && aimMirrorBasis() === "pair"));
      group.append(stageButton, pairButton);
      host.append(el("p", "kicker", "照射位置を左右反転"), group);
    }
    // 複数（「組の動き」も含めて renderBulk 側の「まとめて変更」枠に集約した。2026-09-13 本人要望）
    /* T-17（2026-09-18 本人要望）: 「N灯を選択中」はパネルの最下部へ移す。 */
    renderBulk(host, ids);
    host.append(el("p", "kicker", `${ids.length}灯を選択中`));
  }


  /* ---------- 全体 ---------- */
  function renderFigureFixtureSelection(id) {
    const revealId = state.mode === "move" && !window.GAMMA_SIMPLE_LIGHT_UI?.active() && state.sel.has(id) ? id : null;
    preservePanelScroll(() => renderAllContent(revealId));
    if (!revealId) return;
    const row = $("list").querySelector(`[data-fixture-id="${CSS.escape(revealId)}"]`);
    if (!row?.getClientRects().length) return;
    // Keep the drawing and page still, even if the list uses an outer panel rail.
    const listScroller = "#list,#panel-fixtures,.gamma-stack-body,.leftcol,.light-panel-right";
    for (let node = row.parentElement; node; node = node.parentElement) {
      if (!node.matches(listScroller) || node.scrollHeight <= node.clientHeight ||
          !["auto", "scroll"].includes(getComputedStyle(node).overflowY)) continue;
      const rowBox = row.getBoundingClientRect(), box = node.getBoundingClientRect();
      const top = box.top + node.clientTop, bottom = top + node.clientHeight;
      if (rowBox.top < top) node.scrollTop += rowBox.top - top;
      else if (rowBox.bottom > bottom) node.scrollTop += rowBox.bottom - bottom;
    }
  }
  function renderAll() { return preservePanelScroll(renderAllContent); }
  function renderAllContent(revealId) {
    // A settled edit paints below; discard its queued slider/drag preview.
    cancelPendingDraw();
    state.front3d = true; // Old files/drafts cannot restore the retired flat view.
    refreshApplyState();
    window.dispatchEvent(new Event("gamma-light-edit"));
    $("mode-place").setAttribute("aria-pressed", String(state.mode === "place")); $("mode-move").setAttribute("aria-pressed", String(state.mode === "move"));
    syncDistanceMetric();
    /* 配置はシーン共通なので、シーン送りと再生は照明デザインのときだけ出す（2026-09-11 本人指摘）。
       2026-09-13 本人要望でパネル右上へ移した（シーン名の表示はやめた）。 */
    /* 配置はシーン共通なので、シーン送りも再生も照明デザインのときだけ出す（2026-09-11 本人指摘）。
       シーン送りは図の上の帯（場所は残して中身だけ隠す）、再生はパネルの見出し行（丸ごと隠す）。 */
    const inMove = state.mode === "move";
    if (!inMove || !state.sel.size) state.solo = false;
    const solo = $("solo");
    if (solo) { solo.hidden = !inMove; solo.disabled = !state.sel.size; solo.setAttribute("aria-pressed", String(Boolean(state.solo))); solo.title = state.solo ? "ソロを解除（S）" : "選択中の灯体をソロ表示（S）"; }
    /* R-03: 戻すボタンは照明デザイン中だけ。全灯まとめて戻せるので、選択が無くても押せる。 */
    { const rb = $("reset-cue"); if (rb) rb.hidden = !inMove; }
    const listTitle = $("fixture-list-title"); if (listTitle) listTitle.textContent = inMove ? "灯体一覧" : "機材一覧";
    const selectedTitle = $("selacts-title"); if (selectedTitle) selectedTitle.textContent = inMove ? "選んだ灯体" : "選んだ機材";
    const search = $("search"); if (search) {
      search.placeholder = inMove ? "番号・名前で探す" : "機材・番号・名前で探す";
      search.setAttribute("aria-label", inMove ? "灯体を探す" : "機材を探す");
    }
    /* 「光」と「作業灯を消す」は照明デザインタブだけのもの（2026-09-13 本人要望）。
       配置タブでは枠ごと隠す。作業灯は入100%／切0%の2択。 */
    $("lighttoggles").hidden = !inMove;
    const workLight = $("lighttoggles").querySelector('[data-show="blackout"]');
    const workLightKey = workLight?.querySelector(".view-key");
    if (workLightKey) {
      workLightKey.hidden = !inMove;
      if (inMove) workLight.setAttribute("aria-keyshortcuts", "G");
      else workLight.removeAttribute("aria-keyshortcuts");
    }
    { const sn = document.querySelector(".viewhead .snap"); if (sn) sn.hidden = inMove; }
    $("side-height").hidden=!inMove;
    $("side-height").textContent=panelLayout.sideFull ? "抑えた表示（2m）" : "フル表示";
    $("side-height").setAttribute("aria-pressed",String(panelLayout.sideFull));
    /* 図の上の中央のシーン送り（修正バッチ 2026-10-07 #6・D8＝A）。番号は LXキューの見出しと同じ「セクション-シーン」、
       名前は番号の後へ出し、狭い幅では先に省略する。シーンはセクションをまたいで順に送り、端では止まる（舞台タブの前後のシーンと同じ）。 */
    { const x0 = lxOf(scene()), name = scene().name || "名称なしのシーン";
      const nav = $("scenenav"), sep = $("qsep"), sn = $("scene-name");
      if (nav) nav.hidden = !inMove; if (sep) sep.hidden = !inMove;
      if (sn) { sn.innerHTML = `<span class="sno-word">シーン</span><b data-no-i18n>${sceneNumberOf(scene())}</b><span class="sno-name" data-no-i18n title="${escapeHtml(name)}">${escapeHtml(name)}</span>`;
        sn.title = `シーン ${sceneNumberOf(scene())}「${name}」／押すとシーンの一覧（↑↓でシーンを送る）`; }
      const step = (id, j, word, key) => { const b = $(id); if (!b) return; const row = state.scenes[j];
        b.disabled = !row; const xr = row ? lxOf(row) : null;
        b.title = row ? `${word}のシーン ${sceneNumberOf(row)}「${row.name || "名称なし"}」へ（${key}）` : `${word}のシーンはありません`; };
      step("scene-prev", state.sceneIndex - 1, "前", "↑"); step("scene-next", state.sceneIndex + 1, "次", "↓"); }
    /* 図の上の中央は、照明デザインではLXキュー、配置では現在のシーン。
       どちらも同じ場所を使うことで、モードを切り替えても図の位置を動かさない。 */
    { const ps = $("place-scene");
      if (ps) {
        ps.hidden = inMove;
        ps.textContent = scene().name || "名称なしのシーン";
        ps.dataset.uiSceneTitle = `シーン「${scene().name || "名称なし"}」の一覧を開く`;
        ps.title = window.GAMMA_LIGHT_UI_TEXT?.(ps.dataset.uiSceneTitle) || ps.dataset.uiSceneTitle;
      } }
    $("insphead").hidden = !inMove;
    /* 複製・左右コピー・等間隔・削除は、仕込みを変える「配置」だけの操作。
       照明デザインでは実行できないので、無効のまま残さず枠ごと隠す。 */
    $("selacts").hidden = inMove;
    /* 図の上の中央＝いま画面に出ているデザインがどのキューか（2026-09-13 本人要望でいちばん大きく）。
       2026-10-05 本人指示: キュー番号とシーン番号を出す。シーン番号は LXキューパネルの「番号 セクション - シーン」と同じ。
       編集中のキューが無くても、画面の明かりが登録済みのキューと同じ中身なら、そのキュー番号を出す
       （LXキューの一覧の「いま出ている明かり」と同じ判定＝cueJson の一致）。★この場合は編集中ではないので、
       変えたところは下書きのまま（キューへは入らない）。どれとも違うときだけ「未登録の下書き」と出す。 */
    { const qn = $("qnow");
      if (qn) { qn.hidden = !inMove; const sc0 = scene(), q0 = lxEditingQ(sc0), x0 = lxOf(sc0);
        const nowJson0 = cueJson(sc0.cue);
        const same0 = q0 ? null : lxSorted(sc0).find((q) => cueJson(q.cue) === nowJson0) || null;
        const shown0 = q0 || same0, count0 = lxList(sc0).length;
        /* 横1行（2026-10-06 本人指示）: シーン番号（小さく）→ キュー番号とキュー名（または「未登録の下書き」）。
           大きさの差は CSS（.qnow）が下の線で揃える。中央の列が広がるぶんは、左の「かんたん／詳細」が小さくなったことと、
           左が2段に収まらない幅では中央を2段目へ送る（embed.css）ことで受ける＝左の列の折り返しを増やさない（tests/light-design-header-browser.cjs）。 */
        /* 修正バッチ 2026-10-07 #6: シーン番号は左のシーン送り（#scene-name）へ移した。ここはキュー番号と名前だけ。 */
        qn.innerHTML = `<span class="qline" id="qnow-label">` + (shown0 ? `<span class="qcue-group"><span class="qcue-word">キュー</span> <span class="qcue">${qLabel(shown0)}</span></span>${shown0.name ? `<em title="${escapeHtml(shown0.name)}">${escapeHtml(shown0.name)}</em>` : ""}`
            : `<span class="qdraft">未登録の下書き</span>`) + `</span>`;
        qn.classList.toggle("draft", !shown0);
        qn.title = q0 ? "この LXキュー を編集しています。変えたところはそのまま入ります"
          : same0 ? `${qLabel(same0)} と同じ中身です（編集中ではありません）。LXキュー パネルで ${qLabel(same0)} を選ぶと、変えたところがそのキューへ入ります`
          : count0 ? `このシーンには ${lxSorted(sc0).map(qLabel).join("・")} がありますが、いまの明かりはどれとも違います。LXキュー パネルで選ぶか、「＋ 新規 LXキュー」で1本にできます`
          : "どの LXキュー にも入っていません。LXキュー パネルの「＋ 新規 LXキュー」で1本にできます";
        qn.title = `シーン ${sceneNumberOf(sc0)}／${qn.title}`; } }
    /* 中央の表示の左右＝前後の LXキュー へ。行き先が無ければ押せなくする。 */
    { const nb = lxNeighbors(), sc0 = scene();
      const set2 = (id, q, word) => { const b = $(id); if (!b) return;
        b.disabled = !q; b.hidden = state.mode !== "move";
        b.title = q ? `${word}の ${qLabel(q)}${q.name ? `「${q.name}」` : ""} へ GO` : `${word}の LXキュー はありません`; };
      set2("q-prev", nb.prev, "前"); set2("q-next", nb.next, "次"); }
    $("transport").hidden = !inMove;
    $("empty").hidden = state.mode === "move" || Boolean(state.rig.trusses.length || state.rig.fixtures.length);
    /* いま編集しているデザイン名と、未適用かどうかを1行で出す（2026-09-13 保存機能の追加にあわせて）。 */
    { const nm = state.designName ? `「${state.designName}」` : "";
      $("dirty").textContent = state.dirty ? `${nm}未適用の変更あり` : nm;
      $("dirty").classList.toggle("ok", !state.dirty); }
    $("undo").disabled = !state.history.length; $("redo").disabled = !state.future.length;
    // 4図は常時表示。いま手を入れるべき図に縁を付けて目線を誘導する（切替はしない）
    const selFix = [...state.sel].map(fixtureById).filter(Boolean);
    const sideSel = selFix.find((f) => f.mount.type === "side");
    /* 選んだ灯が反対の袖なら、側面図をそちらへ回す。ただし「選び直したとき」だけ——
       毎回やると、タブを手で押しても選択が残っているかぎり戻されてしまう。 */
    const selSig = [...state.sel].join(",");
    if (selSig !== lastSelSig) { lastSelSig = selSig; if (sideSel && sideSel.mount.side !== state.sideView) state.sideView = sideSel.mount.side; }
    applySideView(state.sideView);
    const figgrid = document.querySelector(".figgrid"); if (figgrid) figgrid.classList.toggle("placement-unfolded", state.mode === "place");
    const needsHeightEdit = state.mode === "move" && [...state.sel].some((id) => ["back", "air", "house"].includes((lightOf(id) || {}).surface));
    const focusKind = state.tool === "side" ? (sideSel ? sideSel.mount.side : "shimote")
      : sideSel ? sideSel.mount.side
      : needsHeightEdit ? "front" : null;
    SECS.forEach((sec) => sec.cv.closest(".sec").classList.toggle("focus", state.mode === "move" && sec.kind === focusKind));
    renderToolStrip();   // 帯の出し入れで図に使える高さが変わるので、寸法合わせより先に
    syncCanvasSize();
    document.querySelectorAll("button[data-show]").forEach((b) => b.setAttribute("aria-pressed", String(showOn(b.dataset.show))));
    document.querySelectorAll("#frontmode button[data-front]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.front === "3d") === Boolean(state.front3d))));
    $("seat").hidden = false;
    $("seat").disabled = false;
    $("seat").setAttribute("aria-disabled", "false");
    $("filters").hidden = state.mode !== "move";
    document.querySelectorAll("#filters button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === state.filter)));
    renderLxq(); renderList(revealId); renderInspector(); renderFixedConflicts();
    if (window.LIGHT_PRESETS_UI) window.LIGHT_PRESETS_UI.refresh();   // 右パネルの「見本」タブ（light-presets-ui.js）
    if (window.SELECTED_LIGHT_PRESETS_UI) window.SELECTED_LIGHT_PRESETS_UI.refresh(); // 選択灯「型」P1（隔離試作）
    renderTransport(); draw();
    if (window.GAMMA_SIMPLE_LIGHT_UI && window.GAMMA_SIMPLE_LIGHT_UI.sync) window.GAMMA_SIMPLE_LIGHT_UI.sync();   // 機材配置がプリセットでなくなったら「かんたん」を使えなくする
    scheduleFigbarFit();
  }

  /* 詳細では描画時間、左の見出しの順に外し、次に題の最小幅を縮める。それでも入らないときだけ送り全体を次の段へ置く。
     かんたんでは既存の配置に合わせて測る。訳（ui-i18n.js）が入ってから幅を読む。 */
  const FIGBAR_FITS = ["center", "sceneclip", "right", "norun", "noname", "nums", "wrap"];
  const DETAIL_FIGBAR_FITS = ["center", "norun", "noheading", "compact", "wrap", "stack"];
  let figbarFitKey = "", figbarFitRaf = 0;
  function scheduleFigbarFit() {
    if (figbarFitRaf) return;
    figbarFitRaf = requestAnimationFrame(() => requestAnimationFrame(() => { figbarFitRaf = 0; fitFigbar(); }));
  }
  function fitFigbar() {
    const bar = document.querySelector(".figbar"), left = bar && bar.querySelector(":scope > .fb"), box = $("scenerow");
    if (!bar || !left || !box) return;
    if (state.mode !== "move" || !document.documentElement.hasAttribute("data-gamma-embedded")) {
      if (bar.dataset.fit) delete bar.dataset.fit; figbarFitKey = ""; return;
    }
    if (!innerWidth || !bar.getBoundingClientRect().width) { figbarFitKey = ""; return; }   // 枠が隠れている間（再生の確認画面など）は測らない
    const simple = document.documentElement.classList.contains("simple-light-active");
    const qnow = $("qnow"), actions = bar.querySelector(".gamma-light-actions");
    const modeChoice = simple ? left.querySelector(".simple-mode-choice") : null;
    const key = [innerWidth, bar.clientWidth, document.documentElement.lang, simple, qnow.textContent, $("scene-name").textContent,
      left.textContent.length, modeChoice?.childElementCount, simple ? $("simple-adopt")?.textContent : ""].join("|");
    if (key === figbarFitKey && bar.dataset.fit) return;
    figbarFitKey = key;
    const fits = (level) => {
      if (level === "stack") return true;
      if (simple && level === "wrap") {
        // The mode group can extend beyond its grid cell. Compare its actual edge.
        const right = actions?.getBoundingClientRect();
        return !right?.width || !modeChoice || modeChoice.getBoundingClientRect().right <= right.left;
      }
      if (bar.scrollWidth > bar.clientWidth + 1) return false;
      if (bar.getBoundingClientRect().right > document.documentElement.clientWidth + 1) return false;   // 窓からはみ出す
      /* 左のアイコン群は折り返さないので、狭い枠では中身が枠の外へはみ出す（枠の幅では測れない）＝中身の幅で比べる */
      if (left.scrollWidth > left.clientWidth + 1 || (actions && actions.scrollWidth > actions.clientWidth + 1)) return false;
      const lb = left.getBoundingClientRect(), bb = box.getBoundingClientRect(), ab = actions ? actions.getBoundingClientRect() : null;
      if (level === "wrap") return !ab || lb.left + left.scrollWidth <= ab.left + 1;
      if (!simple && lb.height && bb.top >= lb.bottom - 1) return false;
      const navRight = simple ? qnow.getBoundingClientRect().right : bb.right;
      if (bb.left < lb.left + left.scrollWidth - 1 || (ab && ab.width && navRight > ab.left + 1)) return false;
      if (box.scrollWidth > box.clientWidth + 1) return false;          // 中身がはみ出す
      const em = simple ? qnow.querySelector("em") : null;
      if (["center", "sceneclip", "right", "norun"].includes(level) && em?.textContent && em.getBoundingClientRect().width < 64) return false;
      return true;
    };
    for (const level of simple ? FIGBAR_FITS : DETAIL_FIGBAR_FITS) {
      bar.dataset.fit = level;
      if (fits(level)) return;
    }
    bar.dataset.fit = "stack";
  }

  /* ---------- ヘッダ・空状態・書き出し ---------- */
  const motionDefaultsButton=btn("ムービングの速さ（既定）",motionDefaultsDialog,"small quiet");
  motionDefaultsButton.id="motion-defaults-open";$("presets").after(motionDefaultsButton);
  $("mode-place").onclick = () => { state.mode = "place"; state.aimMirror = null; stop(); renderAll(); };
  $("mode-move").onclick = () => {
    state.mode = "move";
    state.tool = null;
    state.selEquipment = null;
    // 作業灯を消す状態は、配置とのモード切替でも利用者の選択を保つ。
    renderAll();
  };
  /* 連動を切った瞬間は「いま見ているシーン」に固定する（見えているものが動かない）。 */
  if ($("lxlink")) $("lxlink").onclick = () => { if (state.lxLink) { state.lxScene = state.sceneIndex; state.lxLink = false; } else { state.lxLink = true; } renderAll(); };
  $("allscenes").onclick = () => openAllScenes();
  $("place-scene").onclick = () => openAllScenes();
  $("scene-name").onclick = () => openAllScenes();
  /* すべてのシーンの一覧。セクション→シーン→そのシーンの LXキュー を並べ、押せばそこへ移る。
     セクションやシーンが増えても全体を一度に見渡せるように（2026-09-13 本人要望）。 */
  function openAllScenes() {
    const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
    const secs = lxSections();
    // G3 owns the scene projection and front thumbnails. Read it without
    // applying the lighting draft or changing its fingerprint/history.
    const bridge = parent !== window ? parent.SHOSAI_STAGE_SESSION_BRIDGE : null;
    const body = secs.map((sec) => {
      const scenes = lxScenesIn(sec).map(({ sc, i }) => {
        const overview = bridge?.sceneOverviewById(sc.id);
        const title = `シーン ${overview?.number || sceneNumberOf(sc)} ${overview?.name ?? sc.name}`;
        const qs = [...lxList(sc)].sort((a, b) => E.finite(a.seq, 0) - E.finite(b.seq, 0));
        const editing = lxEditingOf(sc);
        const chips = qs.length
          ? qs.map((q) => {
            const shared = overview?.cues.find(c => c.id === q.id);
            const label = shared?.label || qLabel(q);
            return `<button type="button" class="allq stage-scene-overview-cue${q.id === editing ? " editing" : ""}" data-scene="${i}" data-q="${escapeHtml(q.id)}" data-cue-id="${escapeHtml(q.id)}" data-enabled="${q.enabled !== false}" title="${esc([label,q.name].filter(Boolean).join(" "))}">${esc(label)}</button>`;
          }).join("") : "";
        return `<div class="allscene stage-scene-grid-card stage-scene-overview-card${i === state.sceneIndex ? " cur is-current" : ""}" data-scene-id="${esc(sc.id)}">
            <button type="button" class="stage-scene-grid-thumb" data-scene="${i}" aria-label="${esc(title)}"><img alt="" hidden></button>
            <span class="stage-scene-grid-caption"><strong class="allsname" data-scene="${i}" role="button" tabindex="0" title="${esc(title)}">${esc(title)}</strong>
            <span class="allqs stage-scene-overview-cues">${chips}</span></span>
          </div>`;
      }).join("");
      const sectionTitle = lxSectionTitle(sec);
      return `<div class="allsec"><p class="kicker">セクション ${sec}${sectionTitle ? `　${esc(sectionTitle)}` : ""}</p><div class="stage-scene-grid">${scenes}</div></div>`;
    }).join("");
    dialog(`<p class="ptitle">すべてのシーンと LXキュー</p>
      <p class="hint">シーン名を押すとそのシーンへ、Q番号を押すとそのLXキューの編集に入ります。</p>
      <div class="alllist">${body}</div>`, [["閉じる", null]]);
    const d = $("dialog");
    d.querySelectorAll("[data-scene]").forEach((elm) => {
      const go = () => {
        d.hidden = true;
        const i = Number(elm.dataset.scene);
        if (elm.dataset.q) lxEnterCue(i, elm.dataset.q); else lxGotoScene(i);
      };
      elm.onclick = go;
      elm.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } };
    });
    const jobs = [...d.querySelectorAll('[data-scene-id]')];
    const drawChunk = () => {
      if (d.hidden || !jobs[0]?.isConnected) return;
      for (const card of jobs.splice(0,3)) {
        const src = bridge?.sceneThumbnailById(card.dataset.sceneId);
        if (src) { const image = card.querySelector('img'); image.src = src; image.hidden = false; }
      }
      if (jobs.length) requestAnimationFrame(drawChunk);
    };
    requestAnimationFrame(drawChunk);
  }
  $("q-prev").onclick = () => { const q = lxNeighbors().prev; if (q) lxEnterCue(state.sceneIndex, q.id); };
  $("q-next").onclick = () => { const q = lxNeighbors().next; if (q) lxEnterCue(state.sceneIndex, q.id); };
  /* シーン送りは<b>いまのセクションの中だけ</b>を回る（2026-09-13 本人要望でセクションを層にした）。
     セクションをまたぐときは上のセクション送り、全体から選ぶときは〈すべてのシーンを見る〉。 */
  $("scene-prev").onclick = () => lxStepScene(-1);
  $("scene-next").onclick = () => lxStepScene(1);
  /* マウスで押した後はフォーカスを外す（ボタンが押されたまま残ると、次のSpaceで
     ボタン発火とキーボード処理の両方が走り、トグルが2回で元へ戻る）。
     キーボードで押したとき（ev.detail === 0）は外さない。Tabで辿った位置を奪わないため。 */
  $("t-play").onclick = (ev) => { toggleTransport(ev); if (ev.detail > 0) ev.currentTarget.blur(); };
  /* コピー／ペーストも同じ理由でマウス操作のときだけフォーカスを外す
     （押したまま残ると、次のショートカットがボタンの既定動作と二重に走る） */
  $("t-copy").onclick = (ev) => { copySettings(); if (ev.detail > 0) ev.currentTarget.blur(); };
  $("t-paste").onclick = (ev) => { pasteSettings(); if (ev.detail > 0) ev.currentTarget.blur(); };
  $("undo").onclick = undo; $("redo").onclick = redo;
  $("light-program-play").onclick = () => window.GAMMA_LIGHT_EDITOR?.toggleProgram ? window.GAMMA_LIGHT_EDITOR.toggleProgram() : togglePlay();
  $("mirror-placement").onclick = () => { state.mirrorPlacement = !state.mirrorPlacement; renderAll(); };
  $("mirror").onclick = mirrorSelected;
  document.querySelectorAll("#filters button").forEach((b) => { b.onclick = () => { state.filter = b.dataset.filter; renderAll(); }; });
  $("del").onclick = removeSelected; $("spread").onclick = spreadSelected;
  /* ---- R-14（2026-09-17 本人要望）: 図を1枚だけウィンドウいっぱいに広げる ----
   * 目的は「正面図の映像を大きい画面で見ること」。編集用ではないので、
   * 左右のパネルは隠して構わない（本人指定。灯の選択もできなくてよい）。 */
  function setSoloFigure(kind) {
    const next = state.soloFigure === kind ? null : kind;
    state.soloFigure = next;
    const g = document.querySelector(".figgrid");
    if (g) { if (next) g.dataset.solo = next; else delete g.dataset.solo; }
    document.querySelectorAll("[data-solo-figure]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.soloFigure === next));
    });
    /* 広げた直後は枠の大きさが変わっているので、内部解像度から取り直す。 */
    syncCanvasSize(); draw();
    toast(next
      ? `${next === "plan" ? "平面図" : next === "front" ? "正面図" : "側面図"}だけを大きく出しています。Escか同じキーで戻ります（再生=Space／シーン送り=←→）`
      : "図の並びを元に戻しました");
  }
  $("swap-figures").onclick = () => {
    state.figuresSwapped = !state.figuresSwapped;
    document.querySelector(".figgrid").toggleAttribute("data-swapped", state.figuresSwapped);
    $("swap-figures").setAttribute("aria-pressed", String(state.figuresSwapped));
    refreshPanelLayout();
  };
  document.querySelectorAll("[data-solo-figure]").forEach((b) => {
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-keyshortcuts", {front:"F",plan:"P",side:"O"}[b.dataset.soloFigure]);
    b.onclick = (ev) => { setSoloFigure(b.dataset.soloFigure); if (ev.detail > 0) ev.currentTarget.blur(); };
  });
  $("solo").onclick = (ev) => { toggleSolo(); if (ev.detail > 0) ev.currentTarget.blur(); };
  /* R-03: この cue の灯体情報を戻す。照明デザイン中だけ使える（配置モードでは cue を触らない）。 */
  { const rb = $("reset-cue"); if (rb) rb.onclick = (ev) => { openCueResetDialog(); if (ev.detail > 0) ev.currentTarget.blur(); }; }
  /* R-11: 選んだ灯をグループにする。名前はその場で聞く（付けなければ連番）。 */
  { const mb = $("make-fixture-group");
    if (mb) mb.onclick = () => {
      const ids = [...state.sel].filter(fixtureById);
      if (ids.length < 2) { toast("灯体を2つ以上選ぶとグループにできます"); return; }
      dialog('<p class="ptitle">選んだ灯をグループにする</p><label class="field"><span>グループ名</span><input id="fixture-group-name" type="text" autocomplete="off" data-lpignore="true" data-1p-ignore="true"></label>',
        [["キャンセル", null, "quiet"], ["作成する", () => makeFixtureGroup(ids, $("fixture-group-name").value), "primary"]]);
    }; }
  $("presets").onclick = openPresets;
  $("prefs").onclick = openPrefs;        // 環境設定（歯車）
  $("save").onclick = openDesigns;       // 照明デザインを名前を付けて保存
  /* ---------- よくある仕込み（プリセット） ----------
     現実にあり得る構成であること、が本人の条件。位置の名前と構成は日本のホールの実設備に合わせた。
     根拠（2026-09-11 閲覧）:
       ・さいたま市文化センター 大ホール 舞台照明設備一覧 … 第1シーリング1.5kw凸×48（8インチ24台2列）、
         第2シーリング2kw凸×32（上下各16台1列）、第1フロントサイド上下各32（4台8段）、
         1SUS 1kw凸×11＋1kwフレネル×12、SS 舞台上下×各10台、サスバトンは5本（公開設備表の表記は1サス〜5サス）。
         https://saitama-culture.jp/sculwp/wp-content/uploads/material_stage_sakurasou_202405.pdf
       ・品川 INTERCITY HALL 照明機材リスト（2016/1） … PAR64 500w×120、1kwフレネル×60、SourceFour×30（SS/HS）。
         https://sic-hall.com/pdf/list/light-listn.pdf
       ・萬劇場（小劇場） … CSQ1000w×10・CSQ500w×30・FQ500w×24。https://lasens.com/database/theater-597.html
       ・位置の呼び名（シーリング＝CL／フロントサイド＝FR／サスバトン＝SUS／客席に近い方から数える）
       ※「サス」は灯体そのものを指す言い方なので、このアプリでは吊り元を「バトン1・バトン2…」と呼ぶ
         （2026-09-13 本人指摘）。
         https://www.pacnet.co.jp/column/2020/11/24100000.html ／ https://nekolight.com/lite/basic/hall/01.html
     灯数は「常設の総数」ではなく「1演目で実際に使う目安」。バトンは客席に近い順にバトン1・バトン2・バトン3。 */
  const spreadU = (n, from = 0.12, to = 0.88) => (n <= 1 ? [0.5] : Array.from({ length: n }, (_, i) => from + (to - from) * i / (n - 1)));
  const RIG_PRESETS = [
    {
      /* 2026-09-17: 空状態にあった「奥バトン1本＋ムービング4灯」の1クリックを、
         3択を畳んだぶんここへ移した。中身は当時と同じ（奥0.15・高さ6m・ムービング4灯）。 */
      key: "minimal", name: "最小の仕込み", count: 4,
      lead: "まず1本だけ吊って、動く灯を4灯置く形。",
      detail: "奥バトン1本（高さ6.0m）にムービング4灯。",
      why: "劇場の形がまだ決まっていないとき、自分で組む前の下敷きに。ここから足す・動かすのが一番早い。",
      build: () => {
        const t = addTrussAt(0.15, 6, "奥バトン");
        [0.2, 0.4, 0.6, 0.8].forEach((u) => putHang(t, u, "moving"));
      },
    },
    {
      key: "small", name: "小劇場の基本仕込み", count: 21,
      lead: "客席100〜200席くらいの小屋で、芝居を普通に見せる形。",
      detail: "前明かり6／バトン1に6／バトン2に4／SS 下手2・上手2／ホリゾントライト1（床・幅85%）。すべて固定灯（ムービングなし）。",
      why: "小劇場は常設50〜60灯でも、1演目で回すのは20前後。まず顔が見えて、体に立体感が出る最小構成。ホリゾント幕がある小屋がほとんどなので、床から1本焚けるようにしておく。",
      build: () => {
        const b1 = addTrussAt(0.55, 5.5, "バトン1"), b2 = addTrussAt(0.3, 5.5, "バトン2");
        spreadU(6, 0.15, 0.85).forEach((u) => putFront(u, 5, 6));
        spreadU(6).forEach((u) => putHang(b1, u, "fixed"));
        spreadU(4, 0.2, 0.8).forEach((u) => putHang(b2, u, "fixed"));
        [0.35, 0.6].forEach((v) => { putSS("shimote", v, 2.2, "fixed"); putSS("kamite", v, 2.2, "fixed"); });
        putCyc(0.85, "floor");
      },
    },
    {
      key: "hall", name: "中ホールの基本仕込み", count: 37,
      lead: "500〜1000席のホール。シーリングとフロントサイドが別にある形。",
      detail: "シーリング8／フロントサイド 下手2・上手2／バトン1に8／バトン2に6／バトン3に4／SS 下手3・上手3／ホリゾントライト1（床・幅90%）。すべて固定灯。",
      why: "ホールは前明かりが「客席天井のシーリング」と「客席横壁のフロントサイド」に分かれ、サスバトンも3本前後使う（さいたま市文化センター大ホールは5本）。ホリゾント幕と地明かりのバトンが常設のホールが多いので、床の一列も既定で含める。",
      build: () => {
        const b1 = addTrussAt(0.58, 6.5, "バトン1"), b2 = addTrussAt(0.38, 6.5, "バトン2"), b3 = addTrussAt(0.18, 6.5, "バトン3");
        spreadU(8, 0.12, 0.88).forEach((u) => putFront(u, 7, 8));
        [0.04, 0.1].forEach((u) => putFront(u, 4, 5.5)); [0.9, 0.96].forEach((u) => putFront(u, 4, 5.5));
        spreadU(8).forEach((u) => putHang(b1, u, "fixed"));
        spreadU(6).forEach((u) => putHang(b2, u, "fixed"));
        spreadU(4, 0.2, 0.8).forEach((u) => putHang(b3, u, "fixed"));
        [0.3, 0.5, 0.7].forEach((v) => { putSS("shimote", v, 2.5, "fixed"); putSS("kamite", v, 2.5, "fixed"); });
        putCyc(0.9, "floor");
      },
    },
    {
      key: "live", name: "ライブ・コンサート", count: 26,
      lead: "音楽のライブ。動く光が主役で、前明かりは最小限。",
      detail: "前バトンにムービング8／後バトンにムービング6＋レーザー1／床置き ムービング6＋レーザー1／SS 下手2・上手2（固定）。ムービング20・レーザー2・固定4。",
      why: "ライブはトラス吊りのムービングと床置き（転がし）で画を作り、レーザーは空中の面を足す。顔を平らに見せる前明かりは絞る。",
      build: () => {
        const b1 = addTrussAt(0.55, 6.5, "前バトン"), b3 = addTrussAt(0.15, 6.5, "後バトン");
        spreadU(8).forEach((u) => putHang(b1, u, "moving"));
        spreadU(6).forEach((u) => putHang(b3, u, "moving"));
        spreadU(6, 0.15, 0.85).forEach((u) => putFloor(u, 0.12, "moving"));
        [0.4, 0.65].forEach((v) => { putSS("shimote", v, 2, "fixed"); putSS("kamite", v, 2, "fixed"); });
        // ライブの既定は「転がし」と「レーザー」までを含めた完成した仕込みにする。
        // 保存済みデザインを読むときはこの build を通らないため、既存データは書き換えない。
        const hangLaser = putHang(b3, 0.1, "laser", 1); hangLaser.name = "レーザー・ファン";
        const floorLaser = putFloor(0.88, 0.82, "laser", 1); floorLaser.name = "レーザー・シート";
        cue().lights[hangLaser.id] = E.newLightCue({ on: true, level: 75, surface: "air", color: "#38e04a", laserColorPreset: "green", path: { kind: "still", a: { u: 0.48, v: 0.82, hM: 2.2 } }, laser: { effect: "fan", spanDeg: 60, vis: 60 }, speed: "normal" });
        cue().lights[floorLaser.id] = E.newLightCue({ on: true, level: 70, surface: "air", color: "#2ad3ff", laserColorPreset: "cyan", path: { kind: "still", a: { u: 0.58, v: 0.35, hM: 3.4 } }, laser: { effect: "sheet", spanDeg: 40, vis: 60 }, speed: "slow" });
      },
    },
    {
      key: "play", name: "演劇・素舞台", count: 27,
      lead: "装置の少ない芝居。人の顔と立ち位置がはっきり見えることを優先。",
      detail: "前明かり8／バトン1に8／バトン2に6／SS 下手2・上手2（すべて固定）／ホリゾントライト1（床・幅85%）。",
      why: "素舞台は「明かりで場所を分ける」ので、前明かりとバトンの灯を細かく並べてエリアを作る。動く光は使わない。装置がないぶん奥の壁がそのまま見えるので、時間帯やシーンの色を1枚のホリゾントで作る。",
      build: () => {
        const b1 = addTrussAt(0.56, 6, "バトン1"), b2 = addTrussAt(0.32, 6, "バトン2");
        spreadU(8, 0.12, 0.88).forEach((u) => putFront(u, 6, 7));
        spreadU(8).forEach((u) => putHang(b1, u, "fixed", 26));
        spreadU(6).forEach((u) => putHang(b2, u, "fixed", 26));
        [0.35, 0.6].forEach((v) => { putSS("shimote", v, 2.2, "fixed"); putSS("kamite", v, 2.2, "fixed"); });
        putCyc(0.85, "floor");
      },
    },
    {
      key: "dance", name: "ダンス", count: 29,
      lead: "体の線を見せたい。横からの光を厚く、前明かりは控えめ。",
      detail: "前明かり4／バトン1に6／バトン2に6／SS 下手3・上手3（固定）／床置き ムービング6／ホリゾントライト1（床・幅85%）。",
      why: "ダンスは前から当てすぎると体が平らに見えるので、SS（横）と後ろからの抜きを厚くするのが定石。ホリゾントはシーンの色気分を1色で変える定番の道具なので、床から1本を既定で含める。",
      build: () => {
        const b1 = addTrussAt(0.55, 6.5, "バトン1"), b2 = addTrussAt(0.25, 6.5, "バトン2");
        spreadU(4, 0.25, 0.75).forEach((u) => putFront(u, 6, 7, 18));
        spreadU(6).forEach((u) => putHang(b1, u, "fixed", 28));
        spreadU(6).forEach((u) => putHang(b2, u, "fixed", 28));
        [0.25, 0.45, 0.7].forEach((v) => { putSS("shimote", v, 2.6, "fixed", 16); putSS("kamite", v, 2.6, "fixed", 16); });
        spreadU(6, 0.15, 0.85).forEach((u) => putFloor(u, 0.1, "moving", 12));
        putCyc(0.85, "floor");
      },
    },
    {
      key: "talk", name: "トーク・発表会", count: 12,
      lead: "人が立って話すだけの会。顔が明るく見えれば足りる。",
      detail: "前明かり6／バトン1に4／SS 下手1・上手1（すべて固定）。",
      why: "講演・発表・朗読は顔の明るさが最優先。灯数を絞っても成立する最小構成。",
      build: () => {
        const b1 = addTrussAt(0.5, 5.5, "バトン1");
        spreadU(6, 0.2, 0.8).forEach((u) => putFront(u, 5, 6, 20));
        spreadU(4, 0.25, 0.75).forEach((u) => putHang(b1, u, "fixed", 30));
        putSS("shimote", 0.5, 2, "fixed"); putSS("kamite", 0.5, 2, "fixed");
      },
    },
    {
      key: "festival", name: "野外・仮設ステージ", count: 18,
      lead: "屋外やイベント。トラスを2本組んで、そこに全部載せる形。",
      detail: "前トラス ムービング6＋固定2／後トラス ムービング6／床置き ムービング4。前明かりなし。",
      why: "仮設は客席側に吊る場所がないので、前明かりが取れず、舞台上のトラスと床置きで作る。",
      build: () => {
        const b1 = addTrussAt(0.62, 5, "前トラス"), b2 = addTrussAt(0.2, 5, "後トラス");
        spreadU(6).forEach((u) => putHang(b1, u, "moving"));
        [0.08, 0.92].forEach((u) => putHang(b1, u, "fixed", 30));
        spreadU(6).forEach((u) => putHang(b2, u, "moving"));
        spreadU(4, 0.2, 0.8).forEach((u) => putFloor(u, 0.1, "moving"));
      },
    },
    {
      key: "circus", name: "サーカス・空中芸", count: 22,
      lead: "空中の演者を追う。高い位置のムービングと、横からの抜きを厚めに。",
      detail: "前明かり4（固定）／バトン1にムービング6／バトン2にムービング6／SS 下手3・上手3（固定）。ムービング12・固定10。",
      why: "空中芸は床ではなく空中の一点を狙うので、追える灯＝ムービングが要る。体のシルエットを出すためSSを厚めに立てる。",
      build: () => {
        const b1 = addTrussAt(0.55, 7, "バトン1"), b2 = addTrussAt(0.3, 7, "バトン2");
        spreadU(4, 0.2, 0.8).forEach((u) => putFront(u, 6, 7));
        spreadU(6).forEach((u) => putHang(b1, u, "moving"));
        spreadU(6).forEach((u) => putHang(b2, u, "moving"));
        [0.3, 0.5, 0.7].forEach((v) => { putSS("shimote", v, 3, "fixed"); putSS("kamite", v, 3, "fixed"); });
      },
    },
  ];
  const addTrussAt = (v, h, lbl) => { const t = E.newTruss(uid("t"), v, h, lbl); state.rig.trusses.push(t); return t; };
  const pushFix = (mount, kind, deg) => { const f = E.newFixture(uid("f"), state.nextNo++, mount, "", kind, deg); state.rig.fixtures.push(f); return f; };
  /* 既定の広がりは、取り付け方を問わず16°にそろえる。個別の仕込みで角度を渡した場合だけ上書きする。 */
  const putHang = (t, u, kind, deg) => pushFix({ type: "truss", trussId: t.id, u }, kind, deg || 16);
  const putFront = (u, ahead, h, deg) => pushFix({ type: "front", u, ahead, h }, "fixed", deg || 16);
  const putSS = (side, v, h, kind, deg) => pushFix({ type: "side", side, v, h }, kind, deg || 16);
  const putFloor = (u, v, kind, deg) => pushFix({ type: "floor", u, v }, kind, deg || 16);
  const putCyc = (len, rung, reachM) => pushFix({ type: "cyc", len, rung, reachM: reachM || 4 }, "fixed", 16);

  /* ---------- 強さの効き方（ベロシティカーブ） ----------
     アプリ全体で1本だけ持つ共通の設定（2026-09-13 本人決定）。灯ごとの「強さ」の数値は
     目盛りどおりのリニアのままで、その数値が図の明るさへどう効くかだけをこの曲線が決める。
     音楽のベロシティカーブと同じ考え方なので、選ぶのではなく指でなぞって描く。 */

  /* 環境設定（歯車）。平面図の白い枠の切替は 2026-10-06 に外した（常に表示）。 */
  function openPrefs() {
    dialog(`<p class="kicker">環境設定</p>
      <div class="prefitem">
        <p class="prefname">強さの効き方（全灯共通）</p>
        <div id="pref-curve"></div>
      </div>`, [["閉じる", null, "primary"]]);
    mountLevelCurve($("pref-curve"));
  }
  function mountLevelCurve(host) {
    if (!host) return;
    host.innerHTML = `<p class="hint">灯ごとの「強さ」は目盛りどおりの数値です。その数値が<b>図に出る明るさ</b>へどう効くかを、ここで決めます（音楽のベロシティカーブと同じ考え方）。
      この1本をアプリ全体で使います——灯ごと・シーンごとには変わりません。</p>
      <canvas id="lvcurve" class="curvecv" width="640" height="360" aria-label="強さの効き方のカーブ"></canvas>
      <p class="hint"><b>横</b>＝つまみの数値　<b>縦</b>＝図に出る明るさ。点線がリニア（そのままの目盛り）。</p>
      <p class="hint live" id="lvread"></p>
      <button type="button" class="btn small quiet" id="lvreset">リニアに戻す</button>`;
    const cv = $("lvcurve"); if (!cv) return;
    const cx = cv.getContext("2d"), read = $("lvread");
    const N = () => state.levelCurve.length - 1;
    let held = null;                                   // いま掴んでいる点
    const paint = () => {
      const w = cv.width, h = cv.height;
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.fillStyle = surface("#14110e"); cx.fillRect(0, 0, w, h);
      cx.strokeStyle = "rgba(240,231,214,0.12)"; cx.lineWidth = 2;
      for (let i = 1; i < 4; i++) {
        const x = (w * i) / 4, y = (h * i) / 4;
        cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x, h); cx.stroke();
        cx.beginPath(); cx.moveTo(0, y); cx.lineTo(w, y); cx.stroke();
      }
      cx.save(); cx.setLineDash([9, 9]); cx.strokeStyle = "rgba(240,231,214,0.3)"; cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(0, h); cx.lineTo(w, 0); cx.stroke(); cx.restore();
      // 曲線そのもの。curveAt を細かく刻んで描くので、図に出る明るさとそのまま一致する
      cx.strokeStyle = "#9c823f"; cx.lineWidth = 5; cx.lineJoin = "round"; cx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const x = i / 120, y = curveAt(x);
        i ? cx.lineTo(x * w, h - y * h) : cx.moveTo(x * w, h - y * h);
      }
      cx.stroke();
      // 動かせる点。0%は消灯で固定なので小さく沈めて描く
      state.levelCurve.forEach((v, i) => {
        const x = (i / N()) * w, y = h - v * h, fixed = i === 0;
        cx.beginPath(); cx.arc(x, y, fixed ? 7 : (held === i ? 14 : 11), 0, Math.PI * 2);
        cx.fillStyle = fixed ? "rgba(240,231,214,0.25)" : (held === i ? "#efe7d6" : "#9c823f");
        cx.fill();
        if (!fixed) { cx.strokeStyle = surface("#14110e"); cx.lineWidth = 3; cx.stroke(); }
      });
      if (read) read.textContent = [25, 50, 75, 100].map((q) => `${q}% → ${Math.round(curveAt(q / 100) * 100)}%`).join("　／　");
    };
    /* いちばん近い点を掴んで、縦だけ動かす。横位置は固定なので点どうしが入れ替わらない。
       0%の点は消灯で固定（掴めない）。 */
    const at = (ev) => {
      const r = cv.getBoundingClientRect();
      return { x: E.clamp((ev.clientX - r.left) / Math.max(1, r.width), 0, 1),
               y: E.clamp(1 - (ev.clientY - r.top) / Math.max(1, r.height), 0, 1) };
    };
    const grab = (ev) => {
      const { x } = at(ev);
      let best = null, bd = 1;
      state.levelCurve.forEach((v, i) => { if (i === 0) return; const d = Math.abs(x - i / N()); if (d < bd) { bd = d; best = i; } });
      return bd <= 0.5 / N() + 0.06 ? best : null;      // 近くを押せばその点を掴む
    };
    cv.onpointerdown = (ev) => {
      ev.preventDefault(); held = grab(ev); if (held == null) return;
      try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 取れなくても動かせる */ }
      state.levelCurve[held] = at(ev).y; paint(); draw();
    };
    cv.onpointermove = (ev) => { if (held == null) return; state.levelCurve[held] = at(ev).y; paint(); draw(); };
    /* 離した時に1回だけ記録する。ショー共通の持ち物として保存・Undoの対象にしたので、
       1回のドラッグ＝1手ぶんの履歴になるようにそろえる（2026-09-13 本人決定）。 */
    cv.onpointerup = cv.onpointercancel = () => { if (held == null) return; held = null; paint(); commit(); };
    const rst = $("lvreset"); if (rst) rst.onclick = () => { resetLevelCurve(); paint(); draw(); commit(); };
    paint();
  }

  /* ★#16（2026-10-07 実測）: 仕込みを丸ごと置き換えると、各シーンの明かり・動きの組（cue.groups）・灯体グループが
     無くなった灯体を指したままになり、〈LX キューを保存〉が「灯体グループが参照する灯体がありません」で通らなかった
     （照明のあるショーでは用途別の型も同じ。v0.3.21 の試験場で実測）。置き換えた後に、無くなった灯体への参照だけを外す。
     LXキュー・残る灯体の設定・名前の付いた灯体グループ（中身が空でも）は消さない。⌘Z で置き換え前に戻る。 */
  function dropMissingFixtureRefs() {
    const ids = new Set(state.rig.fixtures.map((f) => f.id));
    const keepMembers = (group) => ({ ...group, members: (Array.isArray(group.members) ? group.members : []).filter((id) => ids.has(id)) });
    const clean = (c) => {
      if (!c || typeof c !== "object") return;
      if (c.lights && typeof c.lights === "object") for (const id of Object.keys(c.lights)) if (!ids.has(id)) delete c.lights[id];
      if (Array.isArray(c.groups)) c.groups = c.groups.map(keepMembers).filter((group) => group.members.length);
    };
    for (const sc of state.scenes) { clean(sc.cue); for (const q of sc.lxq || []) clean(q.cue); }
    if (Array.isArray(state.fixtureGroups)) state.fixtureGroups = state.fixtureGroups.map(keepMembers);
  }

  /* 組んだ仕込みを選んだ状態に整えて1手として記録する（用途別の型・劇場に合わせた型で共通）。 */
  function finishPresetRig(name) {
    dropMissingFixtureRefs();
    state.sel.clear();
    state.selTruss = state.rig.trusses[0] ? state.rig.trusses[0].id : null;
    /* 20灯を超えるときは、まず「どこに何灯あるか」を一望できるよう全部畳んでおく。
       1灯ずつの行から入ると、36灯では3画面ぶんスクロールしないと全体が見えない（実測）。 */
    state.collapsed = new Set(state.rig.fixtures.length > 20 ? mountSections().map((x) => x.key) : []);
    commit(`「${name}」で${state.rig.fixtures.length}灯を組みました`);
  }

  /* ★#16（修正バッチ 2026-10-07・本人方針「劇場設定では照明機能を一度非表示。全部機材配置のプリセットから選べるように」）
     劇場設定から外した「劇場に合わせた型」（共通24灯セット・プロセニアム大／中／小）をここで選ぶ。
     押せるかどうかと理由は、ホスト（stage-sketch.js の GAMMA_VENUE_RIG_PRESETS）が〈この劇場を反映する〉の窓と同じ判定で返す。
     効き目は窓の〈プリセット〉と同じ: 仕込みを置き換え、灯体は全消灯（狙いはプリセットの既定）。ただし機材配置の編集なので
     LXキューは消さず、〈適用〉で保存・⌘Zで戻る。共通24灯セットはかんたん照明と同じ組み方（照明デザインの〈かんたん〉が使える）。 */
  const venueRigHost = () => { try { return parent !== window ? parent.GAMMA_VENUE_RIG_PRESETS || null : null; } catch (_) { return null; } };
  function venueRigCard(row) {
    const count = Number.isFinite(row.count) ? `<em>${row.count}灯</em>` : "";
    const reason = row.available ? "" : `<span class="preason" id="venue-rig-reason-${escapeHtml(row.key.replace(/[^a-z0-9]+/gi, "-"))}">${escapeHtml(row.reason)}</span>`;
    const describe = row.available ? "" : ` aria-disabled="true" aria-describedby="venue-rig-reason-${escapeHtml(row.key.replace(/[^a-z0-9]+/gi, "-"))}"`;
    return `<button type="button" class="pcard${row.key==='parts-standard26'?' pcard-standard':''}" data-venue-preset="${escapeHtml(row.key)}"${describe}>
      <span class="pname">${escapeHtml(row.name)}${count}</span>
      <span class="plead">${escapeHtml(row.lead)}</span>
      ${row.detail ? `<span class="pdetail">${escapeHtml(row.detail)}</span>` : ""}
      ${reason}
      <span class="pwhy">${escapeHtml(row.why)}</span></button>`;
  }
  async function applyVenueRigPreset(key) {
    const host = venueRigHost(); if (!host) return;
    if((key==='simple-24'||key.startsWith('parts-')) && window.GAMMA_SIMPLE_LIGHT_UI){
      if(state.dirty){toast('詳細の未適用編集を先に適用してください');return;}
      $("dialog").hidden=true;
      await window.GAMMA_SIMPLE_LIGHT_UI.configurePreset(key==='simple-24'?'common24':key.slice(6),{stayInPlacement:state.mode==='place'});return;
    }
    try {
      const made = await host.design(key);
      if (made.kind === "simple") {
        state.rig = window.GAMMA_SIMPLE_LIGHT_MODEL.createRig(state.dims, made.venueType, made.wings);
      } else {
        state.rig = JSON.parse(JSON.stringify(made.rig));
        /* 窓の〈プリセット〉と同じく、灯体ごとの全消灯の明かり（狙いはプリセットの既定）を各シーンへ。
           既にある灯の設定は上書きしない。 */
        for (const sc of state.scenes) {
          if (!sc.cue || typeof sc.cue.lights !== "object" || !sc.cue.lights) continue;
          for (const [id, light] of Object.entries(made.lights || {})) {
            if (!sc.cue.lights[id]) sc.cue.lights[id] = JSON.parse(JSON.stringify(light));
          }
        }
      }
      state.nextNo = state.rig.fixtures.reduce((max, f) => Math.max(max, Number(f.no) || 0), state.rig.simpleLighting?.presetId==='round44'?52:0) + 1;
      finishPresetRig(made.name);
    } catch (error) {
      toast(error && error.message ? error.message : "この型を組めませんでした");
    }
  }
  async function fillVenueRigPresets() {
    const grid = $("venue-rig-grid"), note = $("venue-rig-note");
    if (!grid || !note) return;
    const host = venueRigHost();
    if (!host) { note.textContent = "劇場に合わせた型は、舞台スケッチの中で開いたときに選べます。"; return; }
    let list;
    try { list = await host.list(); }
    catch (_) { if ($("venue-rig-note") === note) note.textContent = "劇場に合わせた型を確かめられませんでした。もう一度開いてください。"; return; }
    if ($("venue-rig-grid") !== grid || $("dialog").hidden) return;   // 待つ間に窓を閉じた・開き直した
    const s = list.stage;
    // 訳（light-design/ui-i18n.js の rig）は文ごとの鍵なので、カタログを読めなかった知らせは別の要素にする
    note.textContent = `いまの劇場（舞台 ${s.W}×${s.D}×${s.H}m）に合う型だけ押せます。合わない型には理由が出ます。`;
    if (list.catalogError) { const extraNote = document.createElement("span"); extraNote.textContent = list.catalogError; note.append(" ", extraNote); }
    grid.innerHTML = list.rows.map(venueRigCard).join("");
    grid.querySelectorAll(".pcard").forEach((b) => {
      b.onclick = () => {
        if (b.getAttribute("aria-disabled") === "true") return;   // 理由を読めるよう押せる形のまま残し、ここで止める
        $("dialog").hidden = true;
        applyVenueRigPreset(b.dataset.venuePreset);
      };
    });
  }

  function openPresets() {
    const cards = RIG_PRESETS.map((p) => `<button type="button" class="pcard" data-preset="${p.key}">
      <span class="pname">${p.name}<em>${p.count}灯</em></span>
      <span class="plead">${p.lead}</span>
      <span class="pdetail">${p.detail}</span>
      <span class="pwhy">${p.why}</span></button>`).join("");
    /* ★#16 ④: 型が13種になるので「劇場に合わせた型」と「用途別の型」の2つの見出しに分ける。 */
    dialog(`<p class="kicker">よくある仕込みから始める</p>
      <h3 class="pgroup">劇場に合わせた型</h3>
      <p class="note" id="venue-rig-note">いまの劇場に合う型を確かめています…</p>
      <div class="pgrid" id="venue-rig-grid"></div>
      <h3 class="pgroup">用途別の型</h3>
      <div class="pgrid">${cards}</div>
      <p class="note">灯数は「常設の総数」ではなく1演目で使う目安です。置いたあとで足す・減らす・動かせます。
      位置の呼び名と構成は、さいたま市文化センター大ホール・品川インターシティホールの公開設備表と、舞台照明の一般的な呼称に合わせています。</p>`,
      [["キャンセル", null, "quiet"]]);
    document.querySelectorAll("#dialog .pcard[data-preset]").forEach((b) => {
      b.onclick = () => {
        $("dialog").hidden = true;
        const p = RIG_PRESETS.find((x) => x.key === b.dataset.preset); if (!p) return;
        state.rig = { trusses: [], fixtures: [] }; state.nextNo = 1; state.sel.clear(); state.selTruss = null;
        p.build();
        finishPresetRig(p.name);
      };
    });
    fillVenueRigPresets();
  }

  // 一撃で置く。確認ダイアログは出さない（取り消せる操作に確認を挟まない。2026-09-11 本人要望）
  $("apply").onclick = () => { markApplied(); state.history.length = 0; state.future.length = 0; baseline = snapshot(); renderAll(); $("dirty").textContent = "LX キューを保存しました"; setTimeout(() => renderAll(), 2500); toast("LX キューを保存しました（試作なので画面は残ります）"); };
  $("close").onclick = () => { if (state.dirty) dialog("<p>変更がまだ適用されていません。</p>", [["編集に戻る", null, "quiet"], ["破棄する", () => toast("破棄しました（試作なので画面は残ります）"), "quiet"], ["適用して閉じる", () => $("apply").onclick(), "primary"]]); else toast("閉じました（試作なので画面は残ります）"); };

  /* ---------- 照明デザインの保存（名前を付けて残す） ----------
     2026-09-13 本人要望。後で舞台スケッチ本体が取り込めるよう、<b>アプリに依らない形</b>で持つ。

     書式（1ファイル＝1つの照明デザイン）:
       format   "shosai.light-design" 固定。取り込む側はこれを見て判別する
       version  書式の版。増えたら取り込む側で分岐する
       name     デザイン名（本人が付ける）
       savedAt  保存した時刻（ISO8601）
       stage    舞台の大きさ {W,D,H}（m）。u/v を実寸に戻すのに要る
       rig      仕込み（バトンと灯体）。ショー共通
       scenes   シーンごとの灯の設定。{id,name,cue:{lights,groups}} だけを持ち、
                演者・セット（pieces）は<b>持たない</b>——あれは舞台スケッチ側の持ち物なので、
                取り込むときは向こうのシーンへ cue だけを載せる
       palette  作った色（ショー共通）
       levelCurve 強さの効き方（全灯共通のカーブ）
       coords   座標と単位の約束。取り込む側が推測しなくて済むように文字で書いておく

     保存先はこのブラウザ（localStorage）。ファイル書き出し／読み込みもできるので、
     別の環境や本体へはファイルで渡す。 */
  const DESIGN_FORMAT = "shosai.light-design";
  const DESIGN_VERSION = 1;
  const SUPPORTED_DESIGN_VERSIONS = Object.freeze([1, 2, 3, 4]);
  const DESIGN_STORE = "gamma:shosai.lightDesigns.v1";
  const DESIGN_BACKUP = "gamma:shosai.lightDesigns.beforeOptionB.v1";

  function buildDesign(name) {
    const version = [2,3,4].includes(state.designVersion) ? state.designVersion : DESIGN_VERSION;
    const migration = [2,3,4].includes(version) ? currentMigration() : null;
    if (version === 2 && !migration) throw new Error("旧照明の復元記録を確認できません。現在のショーは変更していません");
    return {
      format: DESIGN_FORMAT, version,
      ...(version===3 || (version===4 && state.positionLayoutRollbackKey)?{positionLayoutRollback:currentPositionRollback()}:{}),
      name: String(name || "名前なし").slice(0, 60),
      savedAt: new Date().toISOString(),
      app: "照明デザインモード（試作・逆光分離モデル）", variant: "option-b",
      stage: { ...state.dims },
      coords: {
        u: "左右 0=下手 〜 1=上手", v: "奥行き 0=最奥 〜 1=最前（客席側）", hM: "床からの高さ（m）",
        level: "強さ 0〜100（0は消灯と同じ）", levelTo: "動きの終点の強さ（無ければ変化なし）", colorTo: "動きの終点の色 #rrggbb（無ければ変化なし）",
        beamDeg: "光の広がり（度）", beamDegTo: "動きの終点の広がり（無ければ変化なし）",
        periodSec: "1往復（1周）の秒数", offsetSec: "何秒遅らせて始めるか",
        lx: "そのシーンのLXキュー番号の頭2つ { section, no }",
        lxq: "登録した明かりの控え。番号は section-no-seq、cue はそのときの灯の設定一式",
        environment: "LXキューごとの表示用のもや { haze: 0〜100 }。未設定は35。測光値ではありません",
        barn: "固定灯のバーンドア（仕込み） { back, front, left, right } 各0〜1。0=開いている、1=中心まで閉める。床・空中は back=奥側/front=手前側、奥の壁・客席は back=上/front=下",
        shutter: "カッター（シーンごと） { on, w, h, rot }。w/h は光の輪に内接する正方形の辺を1とした比（0.1〜1.4）。1.4でその向きは輪の外まで開く。rot は回転（度、-90〜90）",
      },
      ...(state.motion !== undefined ? {motion:{...state.motion}} : {}),
      rig: JSON.parse(JSON.stringify(state.rig)),
      scenes: state.scenes.map((sc) => ({ ...(sc.entry !== undefined ? {entry:JSON.parse(JSON.stringify(sc.entry))} : {}), id: sc.id, name: sc.name, lx: lxOf(sc), lxq: JSON.parse(JSON.stringify(lxList(sc))), lxEditing: sc.lxEditing || null, cue: JSON.parse(JSON.stringify(sc.cue)) })),
      palette: [...state.palette],
      levelCurve: [...state.levelCurve],
      curtains: { ...state.curtains },
      /* R-11（2026-09-17 本人要望）: 灯体をまとめるカスタムのグループ。
         本人決定で「そのショーに残る」ので、ここへ入れて保存する。 */
      fixtureGroups: JSON.parse(JSON.stringify(state.fixtureGroups || [])),
      ...(migration ? { migration } : {}),
    };
  }
  /* 取り込み。シーンの演者・セットは<b>いまのもの</b>を残し、灯の設定だけ差し替える
     （デザインは灯の話なので、舞台スケッチ側の駒を上書きしない）。 */
  function applyDesign(o, options = {}) {
    window.STAGE_DATA_SAFETY.assertSafeJson(o);
    if (window.GAMMA_LIGHT_EDITOR && !options.host) window.GAMMA_LIGHT_EDITOR.validateImport(o);
    if (window.GAMMA_LIGHT_MODEL && typeof window.GAMMA_LIGHT_MODEL.validate === "function") {
      o = window.GAMMA_LIGHT_MODEL.validate(o);
      if(window.GAMMA_LIGHT_MODEL.upgradeRoundRig)o=window.GAMMA_LIGHT_MODEL.upgradeRoundRig(o);
    }
    const previousSnapshot = snapshot(); const previousHistory = state.history.slice();
    if (!o || o.format !== DESIGN_FORMAT) throw new Error("この形式は読めません（照明デザインのファイルではありません）");
    if (!SUPPORTED_DESIGN_VERSIONS.includes(Number(o.version))) throw new Error("対応していない形式の版です");
    if (!o.rig || !Array.isArray(o.scenes)) throw new Error("中身が足りません（仕込みかシーンがありません）");
    // Validate the complete incoming structure before touching the current edit.
    if (!Array.isArray(o.rig.fixtures) || !Array.isArray(o.rig.trusses) || !o.scenes.length ||
        o.rig.fixtures.some(f => !f || typeof f.id !== 'string' || !f.mount || typeof f.mount.type !== 'string') ||
        o.rig.trusses.some(t => !t || typeof t.id !== 'string') ||
        o.scenes.some(s => !s || typeof s.id !== 'string' || !s.cue || typeof s.cue.lights !== 'object' || !s.cue.lights || Array.isArray(s.cue.lights))) {
      throw new Error("仕込み・シーンの構造が不正です。現在の編集内容は変更していません");
    }
    if(o.stage && ['W','D','H'].some(k=>!Number.isFinite(o.stage[k]) || o.stage[k]<=0))throw new Error("舞台寸法が不正です");
    o=JSON.parse(JSON.stringify(o));
    const before={...state,sel:new Set(state.sel)},beforeBaseline=baseline;
    try {
    if (o.stage) state.dims = { W: E.finite(o.stage.W, 12), D: E.finite(o.stage.D, 8), H: E.finite(o.stage.H, 8) };
    const byId = new Map(state.scenes.map((sc) => [sc.id, sc]));
    state.scenes = o.scenes.map((ds, i) => {
      const cur = byId.get(ds.id);
      return { ...(ds.entry !== undefined ? {entry:ds.entry} : {}), id: ds.id, name: ds.name || `シーン${i + 1}`, pieces: cur ? cur.pieces : [],
        lx: ds.lx || (cur && cur.lx) || { section: 1, no: i + 1 },
        lxq: Array.isArray(ds.lxq) ? ds.lxq : [],
        lxEditing: ds.lxEditing || null,
        cue: ds.cue || { lights: {}, groups: [] } };
    });
    if (options.fixtureAlternatives) state.fixtureAlternatives = JSON.parse(JSON.stringify(options.fixtureAlternatives));
    state.rig = o.rig;
    state.motion = o.motion;
    if (Array.isArray(o.palette)) state.palette = cleanPalette(o.palette);
    if (Array.isArray(o.levelCurve) && o.levelCurve.length === LEVEL_CURVE_POINTS) state.levelCurve = [...o.levelCurve];
    if (o.curtains) state.curtains = { ...state.curtains, ...o.curtains };
    state.designVersion = Number(o.version);
    state.migrationKey = o.migration ? retainMigration(o.migration) : null;
    state.positionLayoutRollbackKey=o.positionLayoutRollback ? retainMigration(o.positionLayoutRollback) : null;
    /* R-11（2026-09-17 本人要望）: 灯体をまとめるカスタムのグループ。
       古いデータには fixtureGroups が無いので、無ければ空として読む（壊さない）。
       いなくなった灯体は取り除き、中身が空になったグループは捨てる。 */
    {
      const alive = new Set((o.rig.fixtures || []).map((f) => f && f.id));
      state.fixtureGroups = (Array.isArray(o.fixtureGroups) ? o.fixtureGroups : [])
        .filter((g) => g && typeof g.id === "string")
        .map((g) => ({ id: g.id, name: String(g.name || "").slice(0, 24),
          members: (Array.isArray(g.members) ? g.members : []).filter((id) => alive.has(id)) }))
        .filter((g) => g.members.length >= 1);
    }
    // 番号の続きをそろえる（読み込んだ灯と番号がぶつからないように）
    state.nextNo = Math.max(state.rig.simpleLighting?.presetId==='round44'?52:0,...state.rig.fixtures.map(f=>E.finite(f.no,0)))+1;
    state.sceneIndex = Math.min(state.sceneIndex, state.scenes.length - 1);
    state.sel.clear(); state.selTruss = state.rig.trusses[0] ? state.rig.trusses[0].id : null;
    state.designName = o.name || "";
    state.history = options.preserveHistory ? previousHistory : options.host ? [] : [...previousHistory, previousSnapshot].slice(-100); state.future = []; baseline = snapshot();
    viewedCueIds.clear();
    // Imported lighting omits host display numbers. Use the same context
    // restoration as Undo before the first render (including explicit recovery).
    restoreSceneContext?.();
    renderAll();
    if (options.host && !options.preserveAppliedBaseline) markApplied();
    } catch(error) {
      Object.assign(state,before);baseline=beforeBaseline;
      renderAll();throw error;
    }
  }
  const readStore = () => { try { const raw = localStorage.getItem(DESIGN_STORE); const a = raw === null ? [] : JSON.parse(raw); if(!Array.isArray(a)||a.some(d=>!d||typeof d!=='object'||Array.isArray(d)))throw new Error('invalid store');return a; } catch (e) { toast("保存一覧を読めません。上書きを止めています。編集中の内容はファイルへ書き出せます");return null; } };
  const writeStore = (list) => { try {
    const raw = localStorage.getItem(DESIGN_STORE);
    if (raw !== null && localStorage.getItem(DESIGN_BACKUP) === null) localStorage.setItem(DESIGN_BACKUP, raw);
    localStorage.setItem(DESIGN_STORE, JSON.stringify(list)); return true; } catch (e) { toast("このブラウザに保存できませんでした（容量かプライベートモードの可能性）"); return false; } };
  const designFileName = (name) => `${(name || "照明デザイン").replace(/[\\/:*?"<>|]/g, "_")}.lightdesign.json`;

  function openDesigns() {
    const stored = readStore(), list = stored || [];
    const rows = list.length
      ? list.map((d, i) => `<div class="dsrow" data-i="${i}">
          <span class="dsname">${escapeHtml(d.name || "名前なし")}<small>${escapeHtml((d.savedAt || "").slice(0, 16).replace("T", " "))}　灯${(d.rig && d.rig.fixtures ? d.rig.fixtures.length : 0)}・シーン${(d.scenes || []).length}</small></span>
          <span class="dsacts">
            <button type="button" class="btn small" data-act="load" data-i="${i}">呼び出す</button>
            <button type="button" class="btn small quiet" data-act="file" data-i="${i}">ファイルへ</button>
            <button type="button" class="btn small quiet" data-act="del" data-i="${i}">削除</button>
          </span></div>`).join("")
      : `<p class="hint">${stored===null?'保存内容を確認できません。保存領域はそのまま保持しています。':'まだ保存された照明デザインはありません。'}</p>`;
    dialog(`<p class="kicker">照明デザインを保存する</p>
      <div class="field wide"><span>デザイン名</span><input type="text" id="dsname" maxlength="60" placeholder="例: オープニング案A" value="${escapeHtml(state.designName || "")}"></div>
      <div class="dsbtns">
        <button type="button" class="btn small primary" id="dssave" ${stored===null?'disabled':''}>この名前で保存</button>
        <button type="button" class="btn small" id="dsfile">ファイルへ書き出す</button>
        <button type="button" class="btn small quiet" id="dsopen">ファイルから読み込む</button>
      </div>
      <input type="file" id="dspick" accept=".json,application/json" hidden>
      <p class="hint">${stored===null?'保存一覧を読めないため、ブラウザへの上書きを止めています。':''}保存先はこのブラウザです。これまで保存したデザインも同じ一覧から呼び出せます。別の環境へ渡すときはファイルにします。
      </p><p class="hint">LXキューの設定を保存します。ショー全体へ適用するには「LX キューを保存」を押してください。</p><p class="hint">
      演者・セットは含めず、読み込み先にある配置を残します。</p>
      <p class="prefname">保存したデザイン</p>
      <div class="dslist">${rows}</div>`, [["閉じる", null, "primary"]]);

    const recovery=window.GAMMA_LIGHT_EDITOR,records=recovery?.recoveryRecords?.() || [];
    if(records.length) {
      const copy=recovery.recoveryCopy(),section=document.createElement('section');
      section.id='lighting-draft-recovery';
      const heading=document.createElement('h3');heading.textContent=copy.title;section.append(heading);
      const exportRaw=(raw,filename)=>download(new Blob([raw],{type:'application/json'}),filename);
      // One notice per open list. The cross-document/launch policy remains a
      // separate product decision; no persistent dismissal is stored.
      let removedNoticeShown=false;
      const handleRecoveryError=error=>{
        if(error?.code!=='draft-recovery-missing')return false;
        const live=new Set(recovery.recoveryRecords().map(record=>record.key));
        for(const row of section.querySelectorAll('details[data-recovery-key]'))
          if(!live.has(row.dataset.recoveryKey))row.remove();
        return true;
      };
      const removedNotice=()=>{
        if(removedNoticeShown)return '';
        removedNoticeShown=true;return copy.removed;
      };
      const reportRecoveryError=error=>{
        const text=handleRecoveryError(error)?removedNotice():error.message;
        if(text)toast(text);
      };
      const all=document.createElement('button');all.className='btn small';all.textContent=copy.all;
      all.onclick=async()=>{all.disabled=true;try{
        const results=await Promise.allSettled(recovery.recoveryRecords({all:true}).map(async record=>({...record,raw:await recovery.readRecoveryRecord(record)})));
        const originals=results.filter(result=>result.status==='fulfilled').map(result=>result.value);
        const errors=results.filter(result=>result.status==='rejected');
        const removed=errors.filter(result=>handleRecoveryError(result.reason)).length;
        const failed=errors.length-removed;
        const notices=[];
        if(removed){const text=removedNotice();if(text)notices.push(text);}
        if(!originals.length){
          if(failed)notices.push(copy.exportAllFailed.replace('{count}',String(failed)));
        }else{
          exportRaw(JSON.stringify({kind:'gamma-lighting-draft-recovery',version:2,records:originals},null,2),'gamma-lighting-drafts.json');
          if(failed)notices.push(copy.exportPartial.replace('{count}',String(failed)));
        }
        if(notices.length)toast(notices.join(' '));
      }catch(e){toast(e.message);}finally{all.disabled=false;}};section.append(all);
      for(const record of records) {
        const row=document.createElement('details');row.className='dsrow';
        row.dataset.recoveryKey=record.key;
        let saved=null;try{saved=JSON.parse(record.raw);}catch(_){}
        const label=document.createElement('summary');label.className='dsname';
        label.textContent=[record.label || saved?.design?.name || copy.title,saved?.design?.savedAt?.slice(0,19).replace('T',' ')].filter(Boolean).join(' · ');
        label.title=record.key;
        const actions=document.createElement('span');actions.className='dsacts';
        const file=document.createElement('button');file.className='btn small';file.textContent=copy.export;
        file.onclick=async()=>{file.disabled=true;try{exportRaw(await recovery.readRecoveryRecord(record),'gamma-lighting-recovery.json');}catch(e){reportRecoveryError(e);}finally{file.disabled=false;}};
        const load=document.createElement('button');load.className='btn small';load.textContent=copy.load;
        load.onclick=async()=>{load.disabled=true;try{await recovery.readRecoveryRecord(record,raw=>{if(recovery.restoreRecovery(raw))$("dialog").hidden=true;});}catch(e){reportRecoveryError(e);}finally{load.disabled=false;}};
        actions.append(file,load);row.append(label,actions);section.append(row);
      }
      document.querySelector('#dialog .dslist').after(section);
    }
    const nameNow = () => ($("dsname") ? $("dsname").value.trim() : "");
    if ($("dssave")) $("dssave").onclick = () => {
      const nm = nameNow(); if (!nm) { toast("デザイン名を入れてください"); return; }
      const all = readStore(); if(!all)return;
      const at = all.findIndex((d) => d.name === nm);
      const d = buildDesign(nm);
      if (at >= 0) all[at] = d; else all.push(d);
      if (!writeStore(all)) return;
      state.designName = nm; renderAll();
      $("dialog").hidden = true;
      toast(at >= 0 ? `「${nm}」を上書き保存しました` : `「${nm}」を保存しました`);
    };
    if ($("dsfile")) $("dsfile").onclick = () => {
      const nm = nameNow() || "照明デザイン";
      const d = buildDesign(nm);
      download(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }), designFileName(nm));
      state.designName = nm; renderAll();
      toast(`「${nm}」をファイルに書き出しました`);
    };
    if ($("dsopen")) $("dsopen").onclick = () => $("dspick") && $("dspick").click();
    if ($("dspick")) $("dspick").onchange = async () => {
      const f = $("dspick").files && $("dspick").files[0]; if (!f) return;
      try { window.STAGE_DATA_SAFETY.assertJsonFileSize(f); applyDesign(window.STAGE_DATA_SAFETY.parseJson(await f.text())); $("dialog").hidden = true; toast(`「${state.designName || f.name}」を読み込みました`); }
      catch (e) { toast(`読み込めませんでした: ${e.message}`); }
    };
    document.querySelectorAll("#dialog .dsrow button[data-act]").forEach((b) => {
      b.onclick = () => {
        const all = readStore(); if(!all)return; const i = Number(b.dataset.i); const d = all[i]; if (!d) return;
        if (b.dataset.act === "load") { try { applyDesign(d); $("dialog").hidden = true; toast(`「${d.name}」を呼び出しました`); } catch (e) { toast(`読み込めませんでした: ${e.message}`); } }
        if (b.dataset.act === "file") download(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }), designFileName(d.name));
        if (b.dataset.act === "del") { all.splice(i, 1); if (writeStore(all)) { openDesigns(); toast(`「${d.name}」を削除しました`); } }
      };
    });
  }

  function download(blob, name) { if (!blob) return; const u = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }

  /* GitHub Pages の初期表示も「ライブ・コンサート」の定義そのものから作る。
     保存済みデザインの読み込みは applyDesign 経由なので、この既定値で上書きしない。 */
  function loadLiveConcertDemo() {
    const live = RIG_PRESETS.find((p) => p.key === "live");
    if (!live) return;
    live.build();
    state.selTruss = state.rig.trusses[0] ? state.rig.trusses[0].id : null;
    state.history = []; state.future = []; state.dirty = false;   // 見本の状態を「元に戻す」の起点にする
    baseline = snapshot();                                        // 控えも見本の状態にそろえる
  }
  if (!new URLSearchParams(location.search).has("embed")) loadLiveConcertDemo();
  // Explicit comparison link: synthetic rig only; does not load or save user data.
  if(new URLSearchParams(location.search).has('example')) {
    const frontOn=new URLSearchParams(location.search).get('example')==='mixed';
    state.rig={trusses:[{id:'example-back',v:.15,h:6}],fixtures:[]};
    scene().cue={lights:{},groups:[],environment:{haze:35}};
    for(let i=0;i<4;i++){const id='example-r'+i,u=.2+i*.2;
      state.rig.fixtures.push(E.newFixture(id,i+1,{type:'truss',trussId:'example-back',u},'逆光','moving',16));
      cue().lights[id]=E.newLightCue({on:true,surface:'house',color:'#f2ead6',path:{kind:'still',a:{u,v:1,aheadM:6,hM:2}}});}
    for(let i=0;i<2;i++){const id='example-f'+i,u=.3+i*.4;
      state.rig.fixtures.push(E.newFixture(id,i+5,{type:'front',u,ahead:4,h:4},'前明かり','fixed',16));
      cue().lights[id]=E.newLightCue({on:frontOn,surface:'air',color:'#f2ead6',path:{kind:'still',a:{u,v:.65,hM:1.2}}});}
    state.rig.fixtures.push(E.newFixture('example-laser-fan',7,{type:'truss',trussId:'example-back',u:.08},'レーザー・ファン','laser',1));
    cue().lights['example-laser-fan']=E.newLightCue({on:true,level:75,surface:'air',color:'#38e04a',path:{kind:'still',a:{u:.48,v:.82,hM:2.2}},laser:{effect:'fan',spanDeg:60,vis:60},speed:'normal'});
    state.rig.fixtures.push(E.newFixture('example-laser-tunnel',8,{type:'floor',u:.88,v:.8},'レーザー・トンネル','laser',1));
    cue().lights['example-laser-tunnel']=E.newLightCue({on:true,level:70,surface:'air',color:'#2ad3ff',path:{kind:'still',a:{u:.58,v:.35,hM:3.4}},laser:{effect:'tunnel',spanDeg:24,vis:60},speed:'slow'});
    /* ミラーボール（2026-10-03）: 奥バトン中央に球、前明かり位置からピン2本（6°）。 */
    const exBall=E.newFixture('example-mirror-ball',9,{type:'truss',trussId:'example-back',u:.5},'ミラーボール','mirrorball',16); exBall.mirrorBall={diameterM:.3,rpm:1.5}; state.rig.fixtures.push(exBall);
    cue().lights['example-mirror-ball']=E.newLightCue({on:true,level:0,surface:'air',color:'#f2ead6',path:{kind:'still',a:{u:.5,v:.15,hM:4.5}}});
    [[.35,'#f2ead6'],[.65,'#ffd27a']].forEach(([u,color],i)=>{const id='example-pin'+i; state.rig.fixtures.push(E.newFixture(id,10+i,{type:'front',u,ahead:3,h:7.5},'ピン','fixed',6));
      cue().lights[id]=E.newLightCue({on:true,level:100,surface:'air',color,target:{fixtureId:'example-mirror-ball'},path:{kind:'still',a:E.mirrorBallAimPoint(exBall,state.rig,state.dims)||{u:.5,v:.15,hM:5.5}}});});
    state.mode='move';state.show.blackout=false;state.dim=100;state.sel=new Set(['example-r1']);
    state.history=[];state.future=[];baseline=snapshot();
  }

  // Fixed-size preview must not resize one of the four display canvases.
  const simpleFrontCanvas = document.createElement("canvas");
  simpleFrontCanvas.width = 1000; simpleFrontCanvas.height = 560;
  let simpleFrontProject = null;
  function drawSimpleFront(options = {}) {
    simpleFrontProject = null;
    const factor=E.clamp(E.finite(options.pixelWidth,1000)/1000,.5,3);
    simpleFrontCanvas.width=Math.round(1000*factor);simpleFrontCanvas.height=Math.round(560*factor);
    displayCanvasSizes.set(simpleFrontCanvas,{width:1000,height:560});
    simpleFrontCanvas.getContext('2d').setTransform(factor,0,0,factor,0,0);
    const paint = () => {
      // K1: sample the same interpolated pieces used by this frame, after the
      // timeline wrapper has installed them. Only this draw-local copy follows.
      if (window.GAMMA_PART_LIGHTING) drawCueOverride = window.GAMMA_PART_LIGHTING.resolveFollowCue(cue(), piecesOf());
      // drawFront3D already calls drawLasers with LASER_EFFECTS; do not draw a
      // second type renderer here. Keep F's static cache and clip ownership.
      drawFront3D({ cv: simpleFrontCanvas, ctx: simpleFrontCanvas.getContext("2d"), kind: "front" }, { simple: true, simpleSeat: options.seat || "rear", fixtureHintIds: options.fixtureHintIds || [] });
      paintFixtureLabels(false);
    };
    const previousCue=drawCueOverride,previousLabels=fixtureLabelFrame;
    simpleFrontCanvas.id="fixture-simple-front";
    fixtureLabelViews.delete(simpleFrontCanvas);
    fixtureLabelFrame=new Map();
    try {
      if(options.cue) drawCueOverride=options.cue;
      if (options.live) withTimelinePlaybackDraw(paint); else paint();
    } finally {drawCueOverride=previousCue;fixtureLabelFrame=previousLabels;}
    return simpleFrontCanvas;
  }
  const unsubscribeResolution = window.GAMMA_RENDER_RESOLUTION?.subscribe(() => {
    // A quality change must not re-fit the figure layout or its hit-test geometry.
    [plan, secL, secF, secR].forEach(resizeDisplayBacking); draw();
  });
  window.addEventListener("pagehide", event => { if (!event.persisted) unsubscribeResolution?.(); });

  // Candidate delivery rollback retains the private Undo baseline and viewed
  // Qs. Reimporting a built design would normalize data and lose this history.
  function cloneEditorState(source) {
    // History entries are frozen and safe to share. structuredClone would copy
    // their strings again when switching drafts or retaining a rollback bank.
    return { ...structuredClone({ ...source, history: [], future: [] }),
      history: source.history.slice(), future: source.future.slice() };
  }
  function captureDocumentState() {
    return {state:withoutDetailPreview(() => cloneEditorState(state)),baseline,appliedFingerprint,cueSyncPending,
      viewedCueIds:[...viewedCueIds],migrationRecords:structuredClone([...migrationRecords]),migrationRecordSequence,
      sceneTimingContext:structuredClone([...sceneTimingContext]),readSceneStepPrevious};
  }
  function restoreDocumentState(saved) {
    closeDetailPreview();stop();lxFadeStop();lxFollowCancel();
    for(const name of Object.keys(state)) if(!Object.hasOwn(saved.state,name)) delete state[name];
    Object.assign(state,cloneEditorState(saved.state));
    // Animation handles belong to the old runtime, never to its copy.
    const resume=state.play.on;state.play.on=false;state.play.raf=0;
    baseline=saved.baseline;appliedFingerprint=saved.appliedFingerprint;cueSyncPending=saved.cueSyncPending;
    viewedCueIds.clear();saved.viewedCueIds.forEach(([id,q])=>viewedCueIds.set(id,q));
    migrationRecords.clear();structuredClone(saved.migrationRecords).forEach(([id,value])=>migrationRecords.set(id,value));
    migrationRecordSequence=saved.migrationRecordSequence;
    sceneTimingContext.clear();structuredClone(saved.sceneTimingContext).forEach(([id,value])=>sceneTimingContext.set(id,value));
    readSceneStepPrevious=saved.readSceneStepPrevious;
    renderAll();refreshApplyState();if(resume)play();
  }
  // 試作の検証用。製品では出さない（状態を外から読めるようにしておく）
  window.__RIG = { state, E, planBox, canvasViewRect, secBox, secOf, SECS,
    detailPreview: { open:openDetailPreview, close:closeDetailPreview, without:withoutDetailPreview,
      cancelWheelCommit,
      prepareCandidate:()=>prepareDetailCandidate(),
      active:()=>!!detailPreview, hasEdits:()=>!!detailPreview&&detailPreviewChanged(detailPreview),
      markSaveRejected(){ if(detailPreview)detailPreview.saveRejected=true; },
      hasRejectedEdits:()=>!!detailPreview?.saveRejected&&detailPreviewChanged(detailPreview),
      dirtyWithRig:rig=>editorFingerprint(rig)!==appliedFingerprint },
    /* 「照明のあるある」（light-presets-ui.js）との接続点。app.js の内部関数をここだけから貸す（2026-09-14）。 */
    hooks: { renderMirrorBallSettings, captureDocumentState, restoreDocumentState, setSceneContextRestorer, viewLightCue, selectionForAssist, setCuePlacementReader, refreshCuePlacements, selectFixtureRow, setSoloFigure, setCueSyncPending, setTimelineTransportBridge, renderTransport, togglePlay, setTimelinePlaybackFrame, fixtureLabelSnapshot, setSceneTimingContext, lxSceneEntryTiming, lxGotoScene, cue, scene, setLight, ensureOn, commit, uid, lightOf, fixtureById, toast, clearLog, dialog, undo, redo, historyBlocked:()=>historyComposing || Boolean(state.drag) || !$("dialog")?.hidden, label, renderAll, draw, stop, home, lxEditingQ, lxNo, defaultAim, COLORS, buildDesign, applyDesign, applyFingerprint, appliedContentFingerprint:()=>appliedFingerprint, markApplied, refreshApplyState, lxEnterCue, lxNeighbors, spatialScene, compositeSpatial, playbackPreviewStatus, setPlaybackPreviewActive, paintPlaybackPreview, drawSimpleFront, paintSimpleFixtureHint, getDistanceMetric:()=>distanceMetric } };

  /* ブラウザの大きさに追従する。モーダルだからと固定にしない（2026-09-11 本人要望）。
     rAFで1回にまとめる（ドラッグ中の連続リサイズで描き直しが溜まらないように）。 */
  window.addEventListener("resize", refreshPanelLayout);

  document.addEventListener('pointerdown',ev=>{if(ev.target.matches('input[type=range]'))spatialQuick=true;},true);
  document.addEventListener('pointerup',()=>{if(spatialQuick){spatialQuick=false;flushDraw();}});
  document.addEventListener('pointercancel',()=>{if(spatialQuick){spatialQuick=false;flushDraw();}});
  window.addEventListener('blur',()=>{if(spatialQuick){spatialQuick=false;flushDraw();}});
  clearLog();                      // R-01: 常設欄に案内を出しておく（空の枠だけが浮かないように）
  markApplied();
  renderAll();
})();
