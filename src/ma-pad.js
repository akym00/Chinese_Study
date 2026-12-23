/* ============ 중학 수학 — 손글씨 풀이장(메모장) ============
   손가락으로 써도 펜처럼: ① 펜 끝 띄우기(쓰이는 점이 손가락보다 위, 펜촉 표시가 따라다님) ② 선 다듬기·속도에 따른 굵기
   ③ 확대 쓰기 창(아래 큰 칸에 크게 쓰면 위 종이에 작게 들어감, 줄 끝에서 옆·다음 줄로) ④ 한 손가락 = 쓰기, 두 손가락 = 종이 위아래로 옮기기
   ⑤ 애플 펜슬 등 펜은 띄우지 않고 압력 반영. 획은 종이 좌표(가로 1000)로 저장 → 세로·가로로 돌려도 풀이가 그대로.
   maPad(host, { strokes, onChange }) → { strokes(), clear(), destroy(), resize() } */
const MAPAD = { W: 1000, PAGE: 1400, COLORS: ['#1d2433', '#2457c5', '#d23c32'] };
const maPadPref = () => { S.maPad = S.maPad || { off: 34, paper: 'grid', zoom: false }; return S.maPad; };

function maPad(host, opt = {}) {
  const P = maPadPref();
  let strokes = (opt.strokes || []).map((s) => ({ ...s, p: s.p.slice() }));
  let H = Math.max(MAPAD.PAGE, ...strokes.map((s) => Math.max(...s.p.map((q) => q[1])) + 600));
  let tool = 'pen', color = 0, scrollY = 0, undo = [], redo = [], zoom = !!P.zoom;
  const Z = 2.6, R = { x: 30, y: 40 };   // 확대 창이 가리키는 종이 위치(종이 좌표)
  host.innerHTML = `<div class="mp-bar">
      <button type="button" data-mp="pen" class="on" aria-label="펜">✏️</button>
      ${MAPAD.COLORS.map((c, i) => `<button type="button" data-mp="c${i}" class="mp-col${i === 0 ? ' on' : ''}" style="--c:${c}" aria-label="색 ${i + 1}"></button>`).join('')}
      <button type="button" data-mp="erase" aria-label="지우개">🧽</button>
      <button type="button" data-mp="undo" aria-label="되돌리기">↶</button>
      <button type="button" data-mp="redo" aria-label="다시">↷</button>
      <button type="button" data-mp="zoom" class="${zoom ? 'on' : ''}" aria-label="확대 쓰기">🔍</button>
      <button type="button" data-mp="more" aria-label="설정">⋯</button>
    </div>
    <div class="mp-area"><canvas class="mp-cv"></canvas><div class="mp-tip" hidden></div><div class="mp-hint">한 손가락으로 쓰고, 두 손가락으로 종이를 옮겨요</div></div>
    <div class="mp-zoom" ${zoom ? '' : 'hidden'}><canvas class="mp-zcv"></canvas><div class="mp-zbar"><button type="button" data-mp="zl" aria-label="왼쪽으로">◀</button><button type="button" data-mp="zr" aria-label="오른쪽으로">▶</button><button type="button" data-mp="zn" aria-label="다음 줄">↵</button></div></div>
    <div class="mp-menu" hidden></div>`;
  const area = host.querySelector('.mp-area'), cv = host.querySelector('.mp-cv'), tipEl = host.querySelector('.mp-tip');
  const zwrap = host.querySelector('.mp-zoom'), zcv = host.querySelector('.mp-zcv'), menu = host.querySelector('.mp-menu');
  const ctx = cv.getContext('2d'), zctx = zcv.getContext('2d');
  let dpr = 1, cw = 0, ch = 0, zw = 0, zh = 0;
  const k = () => cw / MAPAD.W;                 // 종이 1단위 → 화면 px (종이 보기)
  const rw = () => MAPAD.W / Z, rh = () => rw() * (zh / Math.max(1, zw));   // 확대 창이 보여 주는 종이 폭·높이
  const zk = () => zw / rw();

  // 「가로 보기」(body.ma-rot)는 풀이 화면을 90° 돌려 그린다 → 화면 좌표를 그 요소 안의 좌표로 바꿔 쓴다. 크기는 돌리기 전 크기(client*)
  const rot = () => document.body.classList.contains('ma-rot');
  function loc(el, cx, cy) { const r = el.getBoundingClientRect(); return rot() ? [cy - r.top, r.right - cx] : [cx - r.left, cy - r.top]; }
  function size(c, w, h) { c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr)); c.style.width = w + 'px'; c.style.height = h + 'px'; return [w, h]; }
  function resize() {
    dpr = Math.min(3, window.devicePixelRatio || 1);
    [cw, ch] = size(cv, area.clientWidth, area.clientHeight);
    if (zoom) { const zb = host.querySelector('.mp-zbar'); [zw, zh] = size(zcv, zwrap.clientWidth - (zb ? zb.offsetWidth : 0), zwrap.clientHeight); }
    clampScroll(); draw();
  }
  const clampScroll = () => { scrollY = Math.max(0, Math.min(scrollY, H - ch / Math.max(k(), 1e-6))); };

  // ---- 그리기 ----
  function paper(c, T, w, h) {
    c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, h);
    if (P.paper === 'blank') return;
    const step = P.paper === 'grid' ? 40 : 56, y0 = T.y, x0 = T.x;
    c.strokeStyle = P.paper === 'grid' ? 'rgba(80,120,190,.13)' : 'rgba(80,120,190,.2)'; c.lineWidth = 1;
    c.beginPath();
    for (let y = Math.ceil(y0 / step) * step; (y - y0) * T.k < h; y += step) { const py = Math.round((y - y0) * T.k) + 0.5; c.moveTo(0, py); c.lineTo(w, py); }
    if (P.paper === 'grid') for (let x = Math.ceil(x0 / step) * step; (x - x0) * T.k < w; x += step) { const px = Math.round((x - x0) * T.k) + 0.5; c.moveTo(px, 0); c.lineTo(px, h); }
    c.stroke();
  }
  function stroke(c, s, T) {
    const p = s.p; if (!p.length) return;
    c.strokeStyle = s.c; c.fillStyle = s.c; c.lineCap = 'round'; c.lineJoin = 'round';
    const X = (q) => (q[0] - T.x) * T.k, Y = (q) => (q[1] - T.y) * T.k;
    if (p.length === 1) { c.beginPath(); c.arc(X(p[0]), Y(p[0]), Math.max(0.6, p[0][2] * T.k / 2), 0, 7); c.fill(); return; }
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], m0 = i === 1 ? a : [(p[i - 2][0] + a[0]) / 2, (p[i - 2][1] + a[1]) / 2], m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      c.lineWidth = Math.max(0.6, ((a[2] + b[2]) / 2) * T.k);
      c.beginPath(); c.moveTo(X(m0), Y(m0)); c.quadraticCurveTo(X(a), Y(a), X(i === p.length - 1 ? b : m1), Y(i === p.length - 1 ? b : m1)); c.stroke();
    }
  }
  function draw() {
    const T = { x: 0, y: scrollY, k: k() };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); paper(ctx, T, cw, ch);
    strokes.forEach((s) => stroke(ctx, s, T));
    if (zoom) {   // 종이 보기에 확대 창 위치 표시
      ctx.strokeStyle = 'rgba(36,87,197,.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.strokeRect((R.x) * T.k, (R.y - scrollY) * T.k, rw() * T.k, rh() * T.k); ctx.setLineDash([]);
      const Tz = { x: R.x, y: R.y, k: zk() };
      zctx.setTransform(dpr, 0, 0, dpr, 0, 0); paper(zctx, Tz, zw, zh);
      strokes.forEach((s) => stroke(zctx, s, Tz));
      zctx.strokeStyle = 'rgba(210,60,50,.35)'; zctx.setLineDash([6, 6]); zctx.beginPath(); zctx.moveTo(zw * 0.78, 0); zctx.lineTo(zw * 0.78, zh); zctx.stroke(); zctx.setLineDash([]);
    }
    host.querySelector('[data-mp="undo"]').disabled = !undo.length;
    host.querySelector('[data-mp="redo"]').disabled = !redo.length;
  }

  // ---- 입력 ----
  const pts = new Map();   // 화면에 닿아 있는 손가락
  let cur = null, curEl = null, pan = null, startT = 0, lastW = 0;
  function toPaper(e, el) {
    const touch = e.pointerType === 'touch', inZoom = el === zcv;
    const off = touch ? (inZoom ? P.off * 0.6 : P.off) : 0;
    const [lx, ly] = loc(el, e.clientX, e.clientY), sx = lx, sy = ly - off;
    if (inZoom) return { x: R.x + sx / zk(), y: R.y + sy / zk(), sx, sy, off };
    return { x: sx / k(), y: scrollY + sy / k(), sx, sy, off };
  }
  function showTip(e, el, q) {
    if (e.pointerType !== 'touch' || !P.off) { tipEl.hidden = true; return; }
    const [hx, hy] = loc(host, e.clientX, e.clientY);
    tipEl.hidden = false; tipEl.style.left = hx + 'px'; tipEl.style.top = (hy - q.off) + 'px';
    tipEl.classList.toggle('er', tool === 'erase');
  }
  const baseW = () => (tool === 'erase' ? 0 : 3.2);
  function widthOf(e, q, prev) {
    if (e.pointerType === 'pen' && e.pressure > 0) return 1.4 + e.pressure * 3.6;
    if (!prev) return baseW();
    const dt = Math.max(1, e.timeStamp - prev.t), v = Math.hypot(q.x - prev.x, q.y - prev.y) * k() / dt;   // px/ms
    const target = baseW() * Math.max(0.55, Math.min(1.25, 1.25 - v * 0.28));
    lastW = lastW ? lastW * 0.65 + target * 0.35 : target;
    return Math.round(lastW * 10) / 10;
  }
  function eraseAt(q) {
    const rad = 14, hit = [];
    strokes.forEach((s, i) => { if (s.p.some((p) => Math.hypot(p[0] - q.x, p[1] - q.y) < rad + p[2])) hit.push(i); });
    if (!hit.length) return;
    const gone = hit.map((i) => ({ s: strokes[i], i }));
    strokes = strokes.filter((_, i) => !hit.includes(i));
    undo.push({ t: 'del', gone }); redo = []; draw(); changed();
  }
  function down(e) {
    const el = e.currentTarget; e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ }
    { const [lx, ly] = loc(cv, e.clientX, e.clientY); pts.set(e.pointerId, { x: lx, y: ly }); }
    host.querySelector('.mp-hint')?.remove(); menu.hidden = true;
    if (e.pointerType === 'touch' && pts.size >= 2) {   // 두 손가락: 쓰던 획 취소하고 종이 옮기기
      if (cur && (e.timeStamp - startT < 300 || cur.p.length < 6)) { strokes.pop(); }
      else if (cur) { undo.push({ t: 'add', s: cur }); }
      cur = null; tipEl.hidden = true; pan = { y: avgY(), sy: scrollY, el }; draw(); return;
    }
    if (pan) return;
    const q = toPaper(e, el);
    if (zoom && el === cv && tool !== 'erase') {   // 확대 쓰기 중 종이 보기를 누르면 확대 창을 그 자리로
      R.x = Math.max(0, Math.min(MAPAD.W - rw(), q.x - rw() / 2)); R.y = Math.max(0, q.y - rh() / 2); draw(); return;
    }
    startT = e.timeStamp; lastW = 0; curEl = el;
    if (tool === 'erase') { cur = null; eraseAt(q); showTip(e, el, q); return; }
    cur = { c: MAPAD.COLORS[color], p: [[r1(q.x), r1(q.y), widthOf(e, q, null)]] }; cur.last = { x: q.x, y: q.y, t: e.timeStamp };
    strokes.push(cur); showTip(e, el, q); draw();
  }
  const avgY = () => { let s = 0; pts.forEach((p) => { s += p.y; }); return s / pts.size; };
  const r1 = (v) => Math.round(v * 10) / 10;
  function move(e) {
    if (!pts.has(e.pointerId)) return;
    e.preventDefault();
    { const [lx, ly] = loc(cv, e.clientX, e.clientY); pts.set(e.pointerId, { x: lx, y: ly }); }
    if (pan) { scrollY = pan.sy - (avgY() - pan.y) / k(); clampScroll(); draw(); return; }
    const el = curEl || e.currentTarget, q = toPaper(e, el);
    showTip(e, el, q);
    if (tool === 'erase') { eraseAt(q); return; }
    if (!cur) return;
    const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    ev.forEach((ce) => {
      const qq = toPaper(ce, el);
      if (Math.hypot(qq.x - cur.last.x, qq.y - cur.last.y) * (el === zcv ? zk() : k()) < 1.2) return;
      cur.p.push([r1(qq.x), r1(qq.y), widthOf(ce, qq, cur.last)]); cur.last = { x: qq.x, y: qq.y, t: ce.timeStamp };
    });
    if (q.y > H - 300) H += MAPAD.PAGE / 2;
    draw();
  }
  function up(e) {
    pts.delete(e.pointerId);
    if (pan) { if (!pts.size) pan = null; return; }
    tipEl.hidden = true;
    if (cur) {
      delete cur.last; undo.push({ t: 'add', s: cur }); redo = [];
      if (zoom && curEl === zcv) {   // 확대 창 오른쪽 끝까지 썼으면 옆으로 넘김
        const maxX = Math.max(...cur.p.map((p) => p[0]));
        if (maxX > R.x + rw() * 0.78) zStep(1);
      }
      cur = null; curEl = null; changed();
    }
    curEl = null; draw();
  }
  function zStep(d) {
    if (d === 'n') { R.x = 30; R.y += rh() * 0.85; }
    else { R.x += d * rw() * 0.6; if (R.x + rw() > MAPAD.W) { R.x = 30; R.y += rh() * 0.85; } if (R.x < 0) R.x = 0; }
    if (R.y + rh() > H - 200) H += MAPAD.PAGE / 2;
    const viewH = ch / k(); if (R.y + rh() > scrollY + viewH || R.y < scrollY) { scrollY = R.y - viewH * 0.3; clampScroll(); }
    draw();
  }
  [cv, zcv].forEach((el) => {
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { e.preventDefault(); scrollY += e.deltaY / k(); clampScroll(); draw(); }, { passive: false });
  });
  const changed = () => { if (opt.onChange) opt.onChange(strokes); };

  // ---- 도구 ----
  function setTool(t) { tool = t; host.querySelectorAll('[data-mp="pen"],[data-mp="erase"]').forEach((b) => b.classList.toggle('on', b.dataset.mp === t)); }
  host.querySelector('.mp-bar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mp]'); if (!b) return;
    const a = b.dataset.mp;
    if (a === 'pen' || a === 'erase') setTool(a);
    else if (a[0] === 'c' && a.length === 2) { color = +a[1]; setTool('pen'); host.querySelectorAll('.mp-col').forEach((x) => x.classList.toggle('on', x === b)); }
    else if (a === 'undo' && undo.length) { const op = undo.pop(); if (op.t === 'add') strokes = strokes.filter((s) => s !== op.s); else if (op.t === 'del') op.gone.slice().reverse().forEach((g) => strokes.splice(g.i, 0, g.s)); else strokes = op.prev; redo.push(op); draw(); changed(); }
    else if (a === 'redo' && redo.length) { const op = redo.pop(); if (op.t === 'add') strokes.push(op.s); else if (op.t === 'del') { const set = new Set(op.gone.map((g) => g.s)); strokes = strokes.filter((s) => !set.has(s)); } else strokes = []; undo.push(op); draw(); changed(); }
    else if (a === 'zoom') { zoom = !zoom; P.zoom = zoom; save(); b.classList.toggle('on', zoom); zwrap.hidden = !zoom; if (zoom) { R.x = 30; R.y = Math.max(scrollY + 20, 20); } resize(); }
    else if (a === 'more') openMenu();
  });
  host.querySelector('.mp-zbar').addEventListener('click', (e) => { const b = e.target.closest('[data-mp]'); if (!b) return; zStep(b.dataset.mp === 'zl' ? -1 : b.dataset.mp === 'zr' ? 1 : 'n'); });
  function openMenu() {
    const offs = [[0, '안 띄움'], [22, '조금'], [34, '보통'], [48, '많이']];
    menu.innerHTML = `<b>펜 끝 띄우기</b><small>손가락보다 위에 써져서 쓰는 곳이 가리지 않아요</small><div class="mp-opts">${offs.map(([v, t]) => `<button type="button" data-off="${v}" class="${P.off === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      <b>종이</b><div class="mp-opts">${[['grid', '모눈'], ['line', '줄'], ['blank', '백지']].map(([v, t]) => `<button type="button" data-paper="${v}" class="${P.paper === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      <button type="button" class="mp-clear" data-clear>🗑️ 모두 지우기</button>`;
    menu.hidden = false;
  }
  menu.addEventListener('click', (e) => {
    const o = e.target.closest('[data-off]'), pp = e.target.closest('[data-paper]');
    if (o) { P.off = +o.dataset.off; save(); openMenu(); return; }
    if (pp) { P.paper = pp.dataset.paper; save(); draw(); openMenu(); return; }
    if (e.target.closest('[data-clear]')) { if (strokes.length) { undo.push({ t: 'clear', prev: strokes }); redo = []; strokes = []; scrollY = 0; R.x = 30; R.y = 40; draw(); changed(); } menu.hidden = true; }
  });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => resize()) : null;
  if (ro) { ro.observe(area); ro.observe(zwrap); } else window.addEventListener('resize', resize);
  requestAnimationFrame(resize);
  return {
    strokes: () => strokes,
    resize,
    destroy: () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', resize); },
  };
}

// 저장해 둔 풀이를 작은 그림으로 (오답노트)
function maPadThumb(canvas, strokes, w = 240, h = 120) {
  const dpr = Math.min(2, window.devicePixelRatio || 1); canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, h);
  if (!strokes || !strokes.length) return;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  strokes.forEach((s) => s.p.forEach((p) => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }));
  const kk = Math.min((w - 12) / Math.max(40, x1 - x0), (h - 12) / Math.max(40, y1 - y0));
  c.lineCap = 'round'; c.lineJoin = 'round';
  strokes.forEach((s) => { c.strokeStyle = s.c; c.lineWidth = Math.max(0.7, 2.6 * kk); c.beginPath(); s.p.forEach((p, i) => { const X = 6 + (p[0] - x0) * kk, Y = 6 + (p[1] - y0) * kk; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); if (s.p.length === 1) c.lineTo(6 + (s.p[0][0] - x0) * kk + 0.1, 6 + (s.p[0][1] - y0) * kk); c.stroke(); });
}
