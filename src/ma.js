/* ============ 중학 수학 (ma, math.html) — 화면 ============
   문제 풀이가 중심, 개념(학습)이 받친다. 하루 15분 = 개념 1장 + 복습 문제 + 새 문제 4개.
   풀이 화면은 문제 + 손글씨 풀이장(ma-pad.js). 휴대폰을 가로로 돌리면 왼쪽 문제 · 오른쪽 풀이장.
   기록 S.ma = { q: {문제 id: {n 푼 횟수, ok 마지막 정답, f 첫 도전 정답, at, box, due}}, tm: {유형 키: [최근 결과 1/0]}, seen: {개념 키: 날짜},
                 days: {날짜: {n, ok, done}}, cur: 단원 id, teach: 가르치는 사람 모드 } → 서버 private/{uid}.state.maq·madays·maseen, 요약 ma
   풀이장 그림은 이 기기에만(localStorage 'ma-pads', 최근 40문제). */
const MA_NAV = [['home', '홈'], ['roadmap', '단원'], ['mawrong', '오답노트'], ['analysis', '분석'], ['share', '모임방'], ['cloud', '내 정보']];   // 모임방(2026-12-28): 성경과 같은 방·대화·초대(room.js)
const MA_LV = { 1: '기본', 2: '실력', 3: '심화' };
const maS = () => { S.ma = S.ma || {}; const m = S.ma; m.q = m.q || {}; m.tm = m.tm || {}; m.tt = m.tt || {}; m.seen = m.seen || {}; m.days = m.days || {}; return m; };
/* 풀이 시간(2026-12-23): 문제마다 목표 시간(초) = p.lim 또는 난이도별(기본 1분 30초 · 실력 3분 · 심화 5분).
   화면이 보일 때만 잰다. 기록: q[id].sec(마지막 첫 도전 시간)·s0(처음 푼 시간)·in(목표 안), tt[유형] 최근 6번 첫 도전 시간, days[날짜].sec 푼 시간 합 */
const MA_LIM = { 1: 90, 2: 180, 3: 300 };
const maLim = (p) => p.lim || MA_LIM[p.lv] || 180;
const maClock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const maMin = (sec) => (sec >= 60 ? `${Math.round(sec / 60)}분` : `${Math.round(sec)}초`);
const maUnit = (id) => MA_UNITS.find((u) => u.id === id);
// 내 교과서(2026-12-28): maS().tb = MA_TB id. maTbOf(u) → {tb, k(대단원 번호), name, label: '미래엔 Ⅲ. 문자와 식'} 또는 null(고르지 않았거나 그 학년 목차가 없음)
const maTb = () => (typeof MA_TB !== 'undefined' && MA_TB.find((t) => t.id === maS().tb)) || null;
const maTbG = (t, g) => (!t ? null : g === 1 ? t : t['g' + g] || null);   // 학년별 대단원 {u, n} (중2 는 t.g2)
function maTbOf(u) { const t = maTb(), G = maTbG(t, +String(u).charAt(1)); if (!G) return null; const ks = G.u.map((g, i) => (g.includes(u) ? i : -1)).filter((i) => i >= 0), k = ks[0]; if (!ks.length) return null;
  const name = ks.map((i) => G.n[i]).join(' · ');   // 두 대단원에 걸치는 단원(동아 중2 6단원): 「Ⅴ·Ⅵ. 삼각형의 성질 · 사각형의 성질」
  return { tb: t, k, name, label: `${t.pub} ${ks.map((i) => MA_ROMAN[i]).join('·')}. ${name}` }; }
const maC = (uid) => MA_CONTENT[uid];
const maTypeName = (uid, t) => ((maC(uid).types.find((x) => x[0] === t) || [])[1] || t);
const maTypeConcept = (uid, t) => (maC(uid).types.find((x) => x[0] === t) || [])[2];
const maUnitOf = (p) => p.u || p.id.slice(0, 5);
const maAll = () => [...Object.entries(MA_CONTENT).flatMap(([u, C]) => C.problems.map((p) => ({ ...p, u }))), ...(typeof MA_MIX !== 'undefined' ? MA_MIX.map((p) => ({ ...p })) : [])];   // MA_MIX: 단원 통합 고난도(평가 전용, u 는 대표 단원)
const maById = (id) => maAll().find((p) => p.id === id);
const maTK = (u, t) => `${u}:${t}`;

// 수식 표기: a^b → 위첨자
// 분수 a/b → 위아래 분수(숫자·영문자만, 앞의 −는 밖에). 답 문자열의 - 는 −
function maFmt(s) {
  return esc(String(s)).replace(/-/g, '−')
    .replace(/\^\(([^()]+)\)/g, '<sup>$1</sup>')   // 2026-12-29 중2: a^(m+n)
    .replace(/\(([0-9a-z +−^.]+)\)\/(\(([0-9a-z +−^.]+)\)|(?:(?:\d+|[a-z])(?:\^(?:\d+|[a-z]))?)+)/g, (m, n, d, d2) => `<span class="mfr"><i>${n}</i><i>${d2 || d}</i></span>`)   // 2026-12-30: (x − 1)/2 도 위아래 분수
    .replace(/((?:(?:\d+|[a-z])(?:\^(?:\d+|[a-z]))?)+)\/((?:(?:\d+|[a-z])(?:\^(?:\d+|[a-z]))?)+)/g, '<span class="mfr"><i>$1</i><i>$2</i></span>')   // x^2y/3 처럼 지수 뒤 문자도 분자로
    .replace(/\^(\d+|[a-z]|□)/g, '<sup>$1</sup>').replace(/ \* /g, ' × ')
    .replace(/\[(\d+|[a-z])\]/g, (m, d) => (d.length === 1 ? `<span class="mrd">${d}</span>` : `<span class="mrd">${d[0]}</span>${d.slice(1, -1)}<span class="mrd">${d.slice(-1)}</span>`));   // 순환소수 0.1[23]: 순환마디 처음·끝 숫자 위에 점
}
// 답 비교: 정수·소수·분수(−3/4) 모두 값으로. 기약분수가 아니어도 값이 같으면 정답
function maNum(v) {
  const t = String(v).replace('−', '-').trim(); if (!t || t === '-') return null;
  const m = t.match(/^(-?)(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?$/); if (!m) return null;
  const x = Number(m[2]) / (m[3] ? Number(m[3]) : 1); return m[1] ? -x : x;
}
// π 가 들어간 답(2026-12-28, 9단원): '96+28π', '18π', '153/4π', '-π+2' → {r: 수 부분, p: π 의 계수}. π 가 없으면 null
function maPiVal(v) {
  const t = String(v).replace(/−/g, '-').replace(/\s/g, ''); if (!t.includes('π')) return null;
  const terms = t.match(/[+-]?[^+-]+/g); if (!terms || terms.join('') !== t) return null; let r = 0, pc = 0;
  for (const w0 of terms) { const w = w0.replace(/^\+/, ''); if (w.endsWith('π')) { const c = w.slice(0, -1); const k = c === '' ? 1 : c === '-' ? -1 : maNum(c); if (k == null) return null; pc += k; }
    else { const k = maNum(w); if (k == null) return null; r += k; } }
  return { r, p: pc };
}
const maVal = (v) => maPiVal(v) || (maNum(v) == null ? null : { r: maNum(v), p: 0 });
const maSame = (a, b) => { const x = maVal(a), y = maVal(b); return !!x && !!y && isFinite(x.r) && Math.abs(x.r - y.r) < 1e-9 && Math.abs(x.p - y.p) < 1e-9; };
const maPiOn = (p) => !!(p && ((MA_CONTENT[p.u] || {}).pi || String(p.a).includes('π')));   // π·+ 단추를 보일 단원(답에 π 가 없는 문제에도 보여 답을 드러내지 않게)
/* 그림(문제·개념의 fig): {k:'line', min, max, pts:[[값, '이름']]} 수직선 · {k:'plane', r, pts:[[x, y, '이름']], f:['ax' 계수 | {inv:a} | {l:[a, b], c 색, dash} | {vx} | {hy}], poly:[[x,y]…]} 좌표평면
   · {k:'graph', xs:[x축 눈금 끝, 간격], ys:[…], xl, yl, pts:[[x,y]…]} 1사분면 꺾은선(시간-거리 등) */
function maFig(f) {
  if (!f) return '';
  const W = 300, txt = (x, y, t, a = 'middle', c = '#1d2433', sz = 12) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${sz}" fill="${c}">${esc(String(t).replace('-', '−'))}</text>`;
  if (f.k === 'line') {
    const H = 64, pad = 22, sx = (v) => pad + ((v - f.min) / (f.max - f.min)) * (W - 2 * pad); let g = `<line x1="8" y1="32" x2="${W - 8}" y2="32" stroke="#1d2433" stroke-width="1.5"/><path d="M${W - 8} 32l-7 -4v8z" fill="#1d2433"/>`;
    const step = f.step || 1;
    for (let v = f.min; v <= f.max + 1e-9; v += step) { const x = sx(v); g += `<line x1="${x}" y1="27" x2="${x}" y2="37" stroke="#1d2433"/>`; if (!f.nolab || v === 0) g += txt(x, 52, Math.round(v * 100) / 100, 'middle', '#5a6475', 11); }
    (f.pts || []).forEach(([v, n]) => { const x = sx(v); g += `<circle cx="${x}" cy="32" r="4.5" fill="#e9822f"/>` + txt(x, 18, n, 'middle', '#c2551b', 13); });
    // 2026-12-30 중2 3단원: sol [[값, 'l'|'r', 1(●포함)|0(○)]] 부등식의 해 — 수직선 위 굵은 선 + 끝 화살표
    (f.sol || []).forEach(([v, d, cl]) => { const x = sx(v), e = d === 'l' ? 10 : W - 10, y = 14;
      g += `<path d="M${x} 32V${y}H${e}" fill="none" stroke="#2b5fd9" stroke-width="2.4"/><path d="M${e} ${y}l${d === 'l' ? 7 : -7} -4v8z" fill="#2b5fd9"/><circle cx="${x}" cy="32" r="5" fill="${cl ? '#2b5fd9' : '#fff'}" stroke="#2b5fd9" stroke-width="2"/>`; });
    return `<svg class="ma-fig" viewBox="0 0 ${W} ${H}" role="img" aria-label="수직선">${g}</svg>`;
  }
  if (f.k === 'plane') {
    const r = f.r || 5, S = W, c = S / 2, u = (S - 30) / (2 * r), X = (x) => c + x * u, Y = (y) => c - y * u; let g = '';
    for (let i = -r; i <= r; i++) { g += `<line x1="${X(i)}" y1="${Y(-r)}" x2="${X(i)}" y2="${Y(r)}" stroke="#e8ebf1"/><line x1="${X(-r)}" y1="${Y(i)}" x2="${X(r)}" y2="${Y(i)}" stroke="#e8ebf1"/>`; }
    g += `<line x1="6" y1="${c}" x2="${S - 6}" y2="${c}" stroke="#1d2433" stroke-width="1.3"/><line x1="${c}" y1="${S - 6}" x2="${c}" y2="6" stroke="#1d2433" stroke-width="1.3"/>`;
    g += txt(S - 10, c - 6, 'x', 'end', '#1d2433', 13) + txt(c + 8, 16, 'y', 'start', '#1d2433', 13) + txt(c - 8, c + 14, 'O', 'middle', '#1d2433', 12);
    for (let i = -r; i <= r; i++) if (i && (r <= 6 || i % 2 === 0)) g += txt(X(i), c + 14, i, 'middle', '#8a93a3', 10) + txt(c - 6, Y(i) + 4, i, 'end', '#8a93a3', 10);
    (f.f || []).forEach((fn) => {
      let d = '';
      if (typeof fn === 'number') { const x1 = Math.max(-r, -r / Math.abs(fn || 1)), x2 = -x1; d = `M${X(x1)} ${Y(fn * x1)}L${X(x2)} ${Y(fn * x2)}`; }
      // 2026-12-30 중2 5단원: {l: [a, b]} y = ax + b · {vx: k} x = k · {hy: k} y = k (상자 안으로 잘라 그림)
      else if (fn.l) { const [A, B] = fn.l; let lo = -r, hi = r; if (A) { const p1 = (-r - B) / A, p2 = (r - B) / A; lo = Math.max(lo, Math.min(p1, p2)); hi = Math.min(hi, Math.max(p1, p2)); } d = lo < hi ? `M${X(lo).toFixed(1)} ${Y(A * lo + B).toFixed(1)}L${X(hi).toFixed(1)} ${Y(A * hi + B).toFixed(1)}` : ''; }
      else if (fn.vx != null) d = `M${X(fn.vx)} ${Y(-r)}L${X(fn.vx)} ${Y(r)}`;
      else if (fn.hy != null) d = `M${X(-r)} ${Y(fn.hy)}L${X(r)} ${Y(fn.hy)}`;
      else for (const sg of [-1, 1]) { let first = true; for (let x = Math.abs(fn.inv) / r; x <= r + 1e-9; x += 0.05) { const xx = sg * x, yy = fn.inv / xx; if (Math.abs(yy) > r) continue; d += `${first ? 'M' : 'L'}${X(xx).toFixed(1)} ${Y(yy).toFixed(1)}`; first = false; } }
      g += `<path d="${d}" fill="none" stroke="${fn.c || '#2b5fd9'}" stroke-width="2"${fn.dash ? ' stroke-dasharray="5 4"' : ''}/>`;
    });
    if (f.poly) g += `<polygon points="${f.poly.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')}" fill="rgba(233,130,47,.15)" stroke="#e9822f" stroke-width="1.5"/>`;
    (f.pts || []).forEach(([x, y, n]) => { g += `<circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="#e9822f"/>` + (n ? txt(X(x) + 7, Y(y) - 6, n, 'start', '#c2551b', 13) : ''); });
    return `<svg class="ma-fig sq" viewBox="0 0 ${S} ${S}" role="img" aria-label="좌표평면">${g}</svg>`;
  }
  if (f.k === 'geo') {   // 도형(2026-12-23, 8단원에 sh 색칠·원): P {이름:[x,y]}(가로 300, '_'로 시작하면 이름 숨김), seg 선분, line 직선(양쪽 연장), ray 반직선, dash 점선, hl 강조선, ang [[끝1, 꼭짓점, 끝2, 글, 'r'=직각]], tick [[점1, 점2, 개수]], arc [[cx, cy, r, 시작°, 끝°]], slab [[점1, 점2, 글]], txt [[x, y, 글]], lab {이름: 'n'|'s'|'e'|'w'|'ne'…}
    const H = f.h || 180, P = f.P || {}, lab = f.lab || {}; let g = '';
    const ext = (a, b, both) => { const [x1, y1] = P[a], [x2, y2] = P[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, k = 900 / L; return `<line x1="${both ? x1 - dx * k : x1}" y1="${both ? y1 - dy * k : y1}" x2="${x2 + dx * k}" y2="${y2 + dy * k}" stroke="#1d2433" stroke-width="1.5"/>`; };
    const sg = (a, b, st) => `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" ${st}/>`;
    // 색칠·원(2026-12-28, 8단원): sh [['circ', cx, cy, r, 칠], ['sec', cx, cy, r, 시작°, 끝°, 칠](수학 각도: 오른쪽 0°, 시계 반대 방향), ['poly', [점 이름|[x,y]…], 칠], ['path', d, 칠]] — 칠 'f' 색칠 · 'w' 흰색(오려 냄) · 'n' 선만. 적은 순서대로 겹쳐 그린다.
    const SHF = { f: '#fbd9b8', w: '#ffffff', n: 'none' }, xy = (q) => (Array.isArray(q) ? q : P[q]);
    (f.sh || []).forEach((s) => { const st = `stroke="#1d2433" stroke-width="1.5" fill="${SHF[s[s.length - 1]] || 'none'}"`;
      if (s[0] === 'circ') g += `<circle cx="${s[1]}" cy="${s[2]}" r="${s[3]}" ${st}/>`;
      else if (s[0] === 'sec') { const [, cx, cy, r, a1, a2] = s, pt = (d) => `${(cx + r * Math.cos(d * Math.PI / 180)).toFixed(1)} ${(cy - r * Math.sin(d * Math.PI / 180)).toFixed(1)}`;
        g += `<path d="M${cx} ${cy}L${pt(a1)}A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 0 ${pt(a2)}Z" ${st}/>`; }
      else if (s[0] === 'poly') g += `<polygon points="${s[1].map((q) => xy(q).join(',')).join(' ')}" ${st}/>`;
      else if (s[0] === 'path') g += `<path d="${s[1]}" ${st}/>`;
      // 입체(2026-12-28, 9단원): ['ell', cx, cy, rx, ry, 칠] 타원 · ['half', cx, cy, rx, ry, 'f'(앞=아래 반)|'b'(뒤=위 반, 점선)] 밑면의 반쪽
      else if (s[0] === 'ell') g += `<ellipse cx="${s[1]}" cy="${s[2]}" rx="${s[3]}" ry="${s[4]}" ${st}/>`;
      else if (s[0] === 'half') { const [, cx, cy, rx, ry, w] = s; g += `<path d="M${cx - rx} ${cy}A${rx} ${ry} 0 0 ${w === 'b' ? 1 : 0} ${cx + rx} ${cy}" fill="none" ${w === 'b' ? 'stroke="#8a93a3" stroke-width="1.3" stroke-dasharray="4 3"' : 'stroke="#1d2433" stroke-width="1.5"'}/>`; } });
    (f.line || []).forEach(([a, b]) => { g += ext(a, b, true); });
    (f.ray || []).forEach(([a, b]) => { g += ext(a, b, false); });
    (f.seg || []).forEach(([a, b]) => { g += sg(a, b, 'stroke="#1d2433" stroke-width="1.6"'); });
    (f.dash || []).forEach(([a, b]) => { g += sg(a, b, 'stroke="#8a93a3" stroke-width="1.3" stroke-dasharray="4 3"'); });
    (f.hl || []).forEach(([a, b]) => { g += sg(a, b, 'stroke="#e9822f" stroke-width="2.4"'); });
    (f.ang || []).forEach(([a, o, b, t, r]) => {
      const [ox, oy] = P[o], a1 = Math.atan2(P[a][1] - oy, P[a][0] - ox), a2 = Math.atan2(P[b][1] - oy, P[b][0] - ox);
      let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI;
      const R = r === 'r' ? 11 : (f.ar || 20), pa = [ox + R * Math.cos(a1), oy + R * Math.sin(a1)], pb = [ox + R * Math.cos(a2), oy + R * Math.sin(a2)];
      if (r === 'r') g += `<path d="M${pa[0].toFixed(1)} ${pa[1].toFixed(1)}L${(pa[0] + pb[0] - ox).toFixed(1)} ${(pa[1] + pb[1] - oy).toFixed(1)}L${pb[0].toFixed(1)} ${pb[1].toFixed(1)}" fill="none" stroke="#2b5fd9" stroke-width="1.4"/>`;
      else g += `<path d="M${pa[0].toFixed(1)} ${pa[1].toFixed(1)}A${R} ${R} 0 0 ${d > 0 ? 1 : 0} ${pb[0].toFixed(1)} ${pb[1].toFixed(1)}" fill="none" stroke="#2b5fd9" stroke-width="1.6"/>`;
      if (t) { const m = a1 + d / 2, rr = R + (String(t).length > 3 ? 22 : 13); g += txt((ox + rr * Math.cos(m)).toFixed(1), (oy + rr * Math.sin(m) + 4).toFixed(1), t, 'middle', '#2b5fd9', 12); }
    });
    (f.tick || []).forEach(([a, b, n]) => { const [x1, y1] = P[a], [x2, y2] = P[b], L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;   // 같은 길이 표시
      for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 4, cx = mx + ux * k, cy = my + uy * k; g += `<line x1="${(cx - uy * 6).toFixed(1)}" y1="${(cy + ux * 6).toFixed(1)}" x2="${(cx + uy * 6).toFixed(1)}" y2="${(cy - ux * 6).toFixed(1)}" stroke="#2b5fd9" stroke-width="1.5"/>`; } });
    (f.arc || []).forEach(([cx, cy, r, a1, a2]) => { const p = (d) => [(cx + r * Math.cos(d * Math.PI / 180)).toFixed(1), (cy - r * Math.sin(d * Math.PI / 180)).toFixed(1)], [sx, sy] = p(a1), [ex, ey] = p(a2);   // 컴퍼스 자국
      g += `<path d="M${sx} ${sy}A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 0 ${ex} ${ey}" fill="none" stroke="#7a8aa8" stroke-width="1.2"/>`; });
    (f.slab || []).forEach(([a, b, t]) => { const mx = (P[a][0] + P[b][0]) / 2, my = (P[a][1] + P[b][1]) / 2; g += txt(mx + 6, my - 5, t, 'start', '#5a6475', 11); });
    const OFF = { n: [0, -9], s: [0, 17], e: [10, 4], w: [-10, 4], ne: [8, -7], nw: [-8, -7], se: [8, 15], sw: [-8, 15] };
    Object.entries(P).forEach(([n, [x, y]]) => { if (n[0] === '_') return; const [dx, dy] = OFF[lab[n] || 'n']; g += `<circle cx="${x}" cy="${y}" r="3" fill="#1d2433"/>` + txt(x + dx, y + dy, n, dx > 0 ? 'start' : dx < 0 ? 'end' : 'middle', '#c2551b', 13); });
    (f.txt || []).forEach(([x, y, t]) => { g += txt(x, y, t, 'middle', '#1d2433', 13); });
    return `<svg class="ma-fig" viewBox="0 -14 ${W} ${H + 30}" role="img" aria-label="도형">${g}</svg>`;
  }
  if (f.k === 'tbl') {   // 표(2026-12-28, 10단원): head 머리 칸[], rows [[칸…]], note 아래 작은 글(줄기와 잎의 「0|3 은 3권」 등), stem: true 면 줄기와 잎 모양(잎 칸 왼쪽 정렬·세로줄)
    const cell = (c) => esc(String(c)).replace(/-/g, '−');
    return `<div class="ma-tblw"><table class="ma-tbl${f.stem ? ' stem' : ''}"><thead><tr>${f.head.map((h) => `<th>${cell(h)}</th>`).join('')}</tr></thead><tbody>${f.rows.map((r) => `<tr>${r.map((c) => `<td>${cell(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>${f.note ? `<small>${cell(f.note)}</small>` : ''}</div>`;
  }
  if (f.k === 'hist') {   // 히스토그램·도수분포다각형(2026-12-28): x0 첫 계급의 시작, w 계급의 크기, f 도수[], ym·yd 세로 끝·간격, bars(기본 true)·poly, f2 둘째 다각형(점선), names [첫째, 둘째], xl·yl, tx [[계급 번호, 글]], torn [시작 x, 끝 x, 찢긴 높이]
    const n = f.f.length, H = 200, L = 40, B = 172, R = W - 16, T = 16, x1 = f.x0 + f.w * (n + (f.poly || f.f2 ? 1 : 0)), xs = f.poly || f.f2 ? f.x0 - f.w : f.x0;
    const X = (x) => L + 8 + ((x - xs) / (x1 - xs)) * (R - L - 8), Y = (y) => B - (y / f.ym) * (B - T); let g = '';
    for (let y = f.yd; y <= f.ym + 1e-9; y += f.yd) g += `<line x1="${L}" y1="${Y(y)}" x2="${R}" y2="${Y(y)}" stroke="#eceff4"/>` + txt(L - 5, Y(y) + 4, Math.round(y * 100) / 100, 'end', '#5a6475', 10);
    if (f.bars !== false) f.f.forEach((v, i) => { const a = X(f.x0 + i * f.w), b = X(f.x0 + (i + 1) * f.w); g += `<rect x="${a}" y="${Y(v)}" width="${b - a}" height="${B - Y(v)}" fill="#dfe6f3" stroke="#5a6d90" stroke-width="1"/>`; });
    const poly = (arr, st) => { const pts = [[f.x0 - f.w / 2, 0], ...arr.map((v, i) => [f.x0 + (i + 0.5) * f.w, v]), [f.x0 + (n + 0.5) * f.w, 0]]; return `<polyline points="${pts.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')}" fill="none" ${st}/>` + pts.map(([x, y]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="2.6" fill="${st.includes('dash') ? '#e9822f' : '#2b5fd9'}"/>`).join(''); };
    if (f.poly) g += poly(f.f, 'stroke="#2b5fd9" stroke-width="2"');
    if (f.f2) g += poly(f.f2, 'stroke="#e9822f" stroke-width="2" stroke-dasharray="5 3"');
    (f.tx || []).forEach(([i, t]) => { g += txt((X(f.x0 + i * f.w) + X(f.x0 + (i + 1) * f.w)) / 2, B - 10, t, 'middle', '#c2551b', 13); });
    if (f.torn) { const [a, b, h] = f.torn, xa = X(a), xb = X(b), yb = Y(h); let d = `M${xa} ${T - 6}L${xb} ${T - 6}L${xb} ${yb}`; const k = 8; for (let i = 1; i <= k; i++) d += `L${(xb - (xb - xa) * i / k).toFixed(1)} ${(yb + (i % 2 ? 9 : -5)).toFixed(1)}`; g += `<path d="${d}Z" fill="#fff" stroke="#b9c1cf" stroke-width="1"/>`; }
    for (let i = 0; i <= n; i++) { const x = f.x0 + i * f.w; g += txt(X(x), B + 14, Math.round(x * 100) / 100, 'middle', '#5a6475', 10); }
    g += `<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="#1d2433"/><line x1="${L}" y1="${B}" x2="${L}" y2="${T - 6}" stroke="#1d2433"/>` + txt(L - 5, B + 4, '0', 'end', '#5a6475', 10);   // 세로축 0 은 축 옆에(가로 첫 눈금 0 과 헷갈리지 않게)
    g += txt(R, B + 28, f.xl || '', 'end', '#1d2433', 11) + txt(L - 4, T - 9, f.yl || '(명)', 'start', '#1d2433', 11);
    if (f.names) g += `<rect x="${R - 120}" y="${T - 2}" width="120" height="20" rx="4" fill="#fff" stroke="#d6dbe4"/><line x1="${R - 114}" y1="${T + 8}" x2="${R - 96}" y2="${T + 8}" stroke="#2b5fd9" stroke-width="2"/>` + txt(R - 92, T + 12, f.names[0], 'start', '#1d2433', 10) + `<line x1="${R - 58}" y1="${T + 8}" x2="${R - 40}" y2="${T + 8}" stroke="#e9822f" stroke-width="2" stroke-dasharray="5 3"/>` + txt(R - 36, T + 12, f.names[1], 'start', '#1d2433', 10);
    return `<svg class="ma-fig" viewBox="0 0 ${W} ${H + 14}" role="img" aria-label="그래프">${g}</svg>`;
  }
  if (f.k === 'graph') {
    const H = 210, L = 40, B = 180, R = W - 14, T = 14, [xm, xd] = f.xs, [ym, yd] = f.ys, X = (x) => L + (x / xm) * (R - L), Y = (y) => B - (y / ym) * (B - T); let g = '';
    for (let x = xd; x <= xm; x += xd) g += `<line x1="${X(x)}" y1="${B}" x2="${X(x)}" y2="${T}" stroke="#eceff4"/>` + txt(X(x), B + 14, x, 'middle', '#5a6475', 10);
    for (let y = yd; y <= ym; y += yd) g += `<line x1="${L}" y1="${Y(y)}" x2="${R}" y2="${Y(y)}" stroke="#eceff4"/>` + txt(L - 5, Y(y) + 4, y, 'end', '#5a6475', 10);
    g += `<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="#1d2433"/><line x1="${L}" y1="${B}" x2="${L}" y2="${T - 4}" stroke="#1d2433"/>` + txt(L - 5, B + 14, 'O', 'end', '#1d2433', 11);
    g += txt(R, B + 28, f.xl || '', 'end', '#1d2433', 11) + txt(L + 4, T - 2, f.yl || '', 'start', '#1d2433', 11);
    g += `<polyline points="${f.pts.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')}" fill="none" stroke="#2b5fd9" stroke-width="2.2"/>`;
    return `<svg class="ma-fig" viewBox="0 0 ${W} ${H + 12}" role="img" aria-label="그래프">${g}</svg>`;
  }
  return '';
}

function maNav() {
  const nav = document.querySelector('nav'); if (!nav || nav.dataset.ma) return;
  nav.dataset.ma = '1'; nav.classList.add('ko6');
  nav.innerHTML = MA_NAV.map(([v, t], i) => `<button data-view="${v}"${i === 0 ? ' class="on"' : ''}>${t}</button>`).join('');
}

/* ---- 숙달·진척 ---- */
function maMastery(u, t) {   // 0 아직 · 1 시도 · 2 익숙 · 3 숙달
  const r = maS().tm[maTK(u, t)] || [];
  if (!r.length) return 0;
  const l3 = r.slice(-3);
  if (l3.length === 3 && l3.every(Boolean)) return 3;
  return l3.filter(Boolean).length >= 2 ? 2 : 1;
}
const MA_MS = ['아직', '시도', '익숙', '숙달'];
// 실력에 따라 문제 고르기(2026-12-28 사용자 요청): 그 단원의 최근 첫 도전 10문제 정답률(8문제 이상 푼 뒤부터).
//  60% 이상 = 실력 길: 기본(lv 1) 새 문제는 「실력 인정」으로 면제(단원 진도에 넣음)하고, 그 자리는 예비 문제(rs: 실력·심화, 실력 길에서만 나옴)로.
//  60% 미만 = 기초 다지기: 면제됐던 기본 문제가 다시 풀 대상이 되고 숫자 바꿔 풀기를 섞는다. 면제는 따로 저장하지 않고 그때그때 정답률로 정한다.
function maRate(u) {
  const C = maC(u), q = maS().q; if (!C) return null;
  const done = C.problems.filter((p) => !p.sp && !p.sv && q[p.id] && q[p.id].n);
  if (done.length < 8) return null;
  const rec = done.sort((a, b) => ((q[b.id].t0 || q[b.id].at || 0) - (q[a.id].t0 || q[a.id].at || 0))).slice(0, 10);   // t0 = 처음 푼 때(s0 는 첫 풀이 초)
  return Math.round((rec.filter((p) => (q[p.id].f ?? q[p.id].ok)).length / rec.length) * 100);
}
const maAdv = (u) => { const r = maRate(u); return r != null && r >= 60; };
const maExempt = (u, p, adv) => !!(adv && p.lv === 1 && !p.sv && !p.sp && !p.rs && !(maS().q[p.id] && maS().q[p.id].n));
function maUnitStat(u) {
  const C = maC(u); if (!C) return null;
  const q = maS().q, adv = maAdv(u), base = C.problems.filter((p) => !p.rs);
  const solved = base.filter((p) => q[p.id] && q[p.id].n).length, ex = base.filter((p) => maExempt(u, p, adv)).length, done = solved + ex;
  const rsDone = C.problems.filter((p) => p.rs && q[p.id] && q[p.id].n).length;
  const mastered = C.types.filter(([t]) => maMastery(u, t) === 3).length;
  return { total: base.length, done, solved, ex, rsDone, pct: Math.round((done / base.length) * 100), mastered, types: C.types.length };
}
function maCurUnit() {
  const m = maS(), ready = MA_UNITS.filter((u) => u.ready && maC(u.id));
  // 2026-12-27 고침: 스페셜(⭐, 「🔥 도전」에서만 푸는 문제)은 「다 풀었나」에 넣지 않는다.
  //  예전엔 12-26 에 1단원 스페셜을 더하자 1단원이 '덜 끝난 단원'이 되어, 3단원을 풀던 중에도 홈 「이어서 풀기」가 1단원으로 돌아갔다.
  const q = m.q, left = (id) => { const adv = maAdv(id); return maC(id).problems.some((p) => !p.sp && !p.rs && !(q[p.id] && q[p.id].n) && !maExempt(id, p, adv)); };
  // 2026-12-28 고침: 고른 단원(m.cur)을 다 풀었으면 그 뒤의 덜 끝난 단원으로 넘어간다.
  //  예전엔 고른 단원에 머물러 오늘 풀 문제가 없어 홈 「다음 일차 풀기」 버튼이 사라졌다.
  if (m.cur && ready.some((u) => u.id === m.cur)) {
    if (left(m.cur)) return m.cur;
    const i = ready.findIndex((u) => u.id === m.cur), nx = ready.slice(i + 1).find((u) => left(u.id)) || ready.find((u) => left(u.id));
    return nx ? nx.id : m.cur;
  }
  // 고른 단원이 없으면: 가장 최근에 푼 단원이 아직 남았으면 그 단원, 아니면 앞에서부터 덜 끝난 단원
  let last = null, at = 0;
  for (const u of ready) for (const p of maC(u.id).problems) { const r = q[p.id]; if (r && r.at > at) { at = r.at; last = u.id; } }
  if (last && left(last)) return last;
  const next = ready.find((u) => left(u.id));
  return (next || ready[ready.length - 1]).id;
}
function maDue() {
  const q = maS().q, t = todayStr();
  return maAll().filter((p) => q[p.id] && q[p.id].due && q[p.id].due <= t).map((p) => ({ ...p, rv: true }));   // rv: 풀이 화면에 「🔁 복습 · N단원」 표시
}
function maWrongList() {
  const q = maS().q;
  return maAll().filter((p) => q[p.id] && (q[p.id].due || q[p.id].ok === false));
}
function maStreak() {
  const d = maS().days; let n = 0, t = todayStr();
  if (!(d[t] && d[t].n)) t = addDays(t, -1);
  while (d[t] && d[t].n) { n++; t = addDays(t, -1); }
  return n;
}
function maSummary() {
  const q = maS().q, ids = Object.keys(q).filter((id) => q[id].n);
  const first = ids.filter((id) => q[id].f).length;
  const total = maAll().filter((p) => !p.rs).length;
  return { solved: ids.length, correct: ids.filter((id) => q[id].ok).length, rate: ids.length ? Math.round((first / ids.length) * 100) : null,
    pct: total ? Math.min(100, Math.round((ids.length / total) * 100)) : 0, unit: maCurUnit(), streak: maStreak() };
}
// 서버 저장용(cloud.js 가 부름)
function maState() { const m = maS(); return { maq: m.q, madays: m.days, maseen: m.seen, matm: m.tm, matt: m.tt, matb: [m.tb || '', m.tbAt || 0], maex: m.ex || {}, maox: m.ox || {} }; }   // matb: 내 교과서 [id, 바꾼 때]
function maMerge(st) {   // 다른 기기 기록 합치기: 문제마다 더 나중(at) 것
  if (!st) return false;
  const m = maS(); let ch = false;
  Object.entries(st.maq || {}).forEach(([id, v]) => { const c = m.q[id]; if (!c || (v.at || 0) > (c.at || 0)) { m.q[id] = v; ch = true; } });
  Object.entries(st.madays || {}).forEach(([d, v]) => { const c = m.days[d]; if (!c || (v.n || 0) > (c.n || 0)) { m.days[d] = v; ch = true; } });
  Object.entries(st.maseen || {}).forEach(([k, v]) => { if (!m.seen[k]) { m.seen[k] = v; ch = true; } });
  Object.entries(st.maox || {}).forEach(([k, v]) => { if (!Array.isArray(v)) return; const h = (m.ox = m.ox || {})[k] = m.ox[k] || [], at = new Set(h.map((x) => x.at)); v.forEach((x) => { if (x && !at.has(x.at)) { h.push(x); ch = true; } }); h.sort((a, b) => a.at - b.at); if (h.length > 5) h.splice(0, h.length - 5); });   // ○× 점검 기록
  if (Array.isArray(st.matb) && (st.matb[1] || 0) > (m.tbAt || 0)) { if (st.matb[0]) m.tb = st.matb[0]; else delete m.tb; m.tbAt = st.matb[1]; ch = true; }
  Object.entries(st.maex || {}).forEach(([k, v]) => { if (!Array.isArray(v)) return; const h = (m.ex = m.ex || {})[k] = m.ex[k] || [], at = new Set(h.map((x) => x.at)); v.forEach((x) => { if (x && !at.has(x.at)) { h.push(x); ch = true; } }); h.sort((a, b) => a.at - b.at); if (h.length > 10) h.splice(0, h.length - 10); });   // 평가 기록
  Object.entries(st.matt || {}).forEach(([k, v]) => { if (!m.tt[k] || (v.length > m.tt[k].length)) { m.tt[k] = v; ch = true; } });
  Object.entries(st.matm || {}).forEach(([k, v]) => { if (!m.tm[k] || (v.length > m.tm[k].length)) { m.tm[k] = v; ch = true; } });
  return ch;
}

/* ---- 숫자 바꿔 풀기(유형별 문제 만들기) ---- */
const maRnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const maPick = (a) => a[Math.floor(Math.random() * a.length)];
const maGcd = (a, b) => (b ? maGcd(b, a % b) : a);
function maFac(n) { const f = []; for (let d = 2; n > 1; d++) { let e = 0; while (n % d === 0) { n /= d; e++; } if (e) f.push([d, e]); } return f; }
const maFacStr = (f) => f.map(([p, e]) => (e > 1 ? `${p}^${e}` : `${p}`)).join('×');
function maMakeN(minF = 2) {   // 2·3·5·7 로 만든 20~400 사이 수
  for (;;) { const n = 2 ** maRnd(0, 4) * 3 ** maRnd(0, 3) * 5 ** maRnd(0, 2) * 7 ** maRnd(0, 1); if (n >= 20 && n <= 400 && maFac(n).length >= minF) return n; }
}
const MA_GEN = {
  'm1-01': {
    T3: () => {
      const n = maMakeN(), f = maFac(n), ok = maFacStr(f);
      const bad = new Set();
      const f2 = f.map(([p, e], i) => [p, i === 0 ? e + 1 : e]); bad.add(maFacStr(f2));
      if (f.length >= 2) { const sw = f.map(([p], i) => [p, f[(i + 1) % f.length][1]]); const s = maFacStr(sw); if (s !== ok) bad.add(s); }
      const [p0, e0] = f[0]; if (e0 >= 2) bad.add([`${p0 ** 2}`, ...(e0 > 2 ? [`${p0}^${e0 - 2}`] : []), ...f.slice(1).map(([p, e]) => (e > 1 ? `${p}^${e}` : `${p}`))].join('×'));
      bad.add(f.map(([p, e]) => `${p}${e > 1 ? `^${Math.max(1, e - 1)}` : ''}`).join('×'));
      const ch = shuffle([ok, ...[...bad].filter((x) => x !== ok).slice(0, 4)]);
      while (ch.length < 5) { const x = maFacStr(f.map(([p, e]) => [p, e + maRnd(1, 2)])); if (!ch.includes(x)) ch.push(x); }
      return { t: 'T3', lv: 1, q: `${n}을(를) 소인수분해 한 것은?`, ch, a: ch.indexOf(ok), hint: ['가장 작은 소수 2부터 나누어 보세요.', '나누어떨어지지 않으면 3, 5, 7 …', '몫이 소수가 되면 멈춰요.'], sol: [`${n} = ${ok}`] };
    },
    T4: () => { const n = maMakeN(), f = maFac(n); return { t: 'T4', lv: 1, q: `${n}의 약수의 개수를 구하시오.`, a: f.reduce((s, [, e]) => s * (e + 1), 1), hint: ['먼저 소인수분해 해요.', `${n} = ${maFacStr(f)}`, '(지수+1)끼리 곱해요.'], sol: [`${n} = ${maFacStr(f)}`, `약수의 개수 = ${f.map(([, e]) => `(${e}+1)`).join('×')} = ${f.reduce((s, [, e]) => s * (e + 1), 1)}`] }; },
    T5: () => {
      for (;;) { const n = maMakeN(); const f = maFac(n), odd = f.filter(([, e]) => e % 2); if (!odd.length) continue; const x = odd.reduce((s, [p]) => s * p, 1);
        return { t: 'T5', lv: 2, q: `${n}에 가장 작은 자연수 x를 곱하여 어떤 자연수의 제곱이 되게 하려고 한다. x의 값을 구하시오.`, a: x, hint: ['제곱인 수는 모든 지수가 짝수예요.', `${n} = ${maFacStr(f)}`, '지수가 홀수인 소인수를 곱해요.'], sol: [`${n} = ${maFacStr(f)}`, `지수가 홀수인 소인수: ${odd.map(([p]) => p).join(', ')}`, `x = ${x}`] }; }
    },
    T6: () => { for (;;) { const g = maPick([4, 6, 8, 9, 12, 14, 15, 18]), a = g * maRnd(2, 7), b = g * maRnd(2, 7); if (a === b || maGcd(a, b) !== g || a > 300 || b > 300) continue;
      return { t: 'T6', lv: 1, q: `${a}와(과) ${b}의 최대공약수를 구하시오.`, a: g, hint: ['두 수를 소인수분해 해요.', `${a} = ${maFacStr(maFac(a))}, ${b} = ${maFacStr(maFac(b))}`, '공통 소인수, 작은 지수'], sol: [`${a} = ${maFacStr(maFac(a))}, ${b} = ${maFacStr(maFac(b))}`, `최대공약수 = ${maFacStr(maFac(g))} = ${g}`] }; } },
    T7: () => { for (;;) { const a = maRnd(4, 30), b = maRnd(4, 30); if (a === b || maGcd(a, b) === 1 || a % b === 0 || b % a === 0) continue; const l = (a * b) / maGcd(a, b);
      return { t: 'T7', lv: 1, q: `${a}와(과) ${b}의 최소공배수를 구하시오.`, a: l, hint: ['두 수를 소인수분해 해요.', `${a} = ${maFacStr(maFac(a))}, ${b} = ${maFacStr(maFac(b))}`, '모든 소인수, 큰 지수'], sol: [`${a} = ${maFacStr(maFac(a))}, ${b} = ${maFacStr(maFac(b))}`, `최소공배수 = ${maFacStr(maFac(l))} = ${l}`] }; } },
  },
  // 2~5단원 숫자 바꿔 풀기 (2026-12-23)
  'm1-02': {
    T5: () => { const a = maNz(12), b = maNz(12), sub = Math.random() < 0.5, r = sub ? a - b : a + b;
      return { t: 'T5', lv: 1, q: `${maSg(a)} ${sub ? '−' : '+'} ${maSg(b)} 을 계산하시오.`, a: r, hint: sub ? ['뺄셈은 빼는 수의 부호를 바꾸어 더해요.', `${maSg(a)} + ${maSg(-b)}`, '부호가 같으면 합, 다르면 차'] : ['부호가 같으면 절댓값의 합', '부호가 다르면 절댓값의 차', '절댓값이 큰 수의 부호'], sol: [sub ? `${maSg(a)} − ${maSg(b)} = ${maSg(a)} + ${maSg(-b)}` : `${maSg(a)} + ${maSg(b)}`, `= ${r}`] }; },
    T6: () => { const a = maNz(9), b = maNz(9), c = maNz(5), r = a * b * c, neg = [a, b, c].filter((x) => x < 0).length;
      return { t: 'T6', lv: 1, q: `${maSg(a)} × ${maSg(b)} × ${maSg(c)} 를 계산하시오.`, a: r, hint: ['음수의 개수를 세요.', `음수 ${neg}개 → ${neg % 2 ? '−' : '+'}`, '절댓값끼리 곱해요.'], sol: [`음수 ${neg}개 → 부호 ${neg % 2 ? '−' : '+'}`, `${Math.abs(a)} × ${Math.abs(b)} × ${Math.abs(c)} = ${Math.abs(r)}`, `= ${r}`] }; },
    T7: () => { const b = maNz(9), k = maNz(9), a = b * k;
      return { t: 'T7', lv: 1, q: `${maSg(a)} ÷ ${maSg(b)} 를 계산하시오.`, a: k, hint: ['나눗셈의 부호도 곱셈과 같아요.', `부호가 ${(a < 0) === (b < 0) ? '같으면 +' : '다르면 −'}`, `${Math.abs(a)} ÷ ${Math.abs(b)} = ${Math.abs(k)}`], sol: [`${Math.abs(a)} ÷ ${Math.abs(b)} = ${Math.abs(k)}`, `= ${k}`] }; },
  },
  'm1-03': {
    T2: () => { const x = maNz(5), a = maNz(6), b = maNz(9), sq = Math.random() < 0.4, r = sq ? x * x + a * x : a * x + b, e = sq ? `x^2 ${maTerm(a, 'x')}` : `${maTerm(a, 'x', true)} ${maTerm(b, '')}`;
      return { t: 'T2', lv: 1, q: `x = ${x} 일 때, ${e} 의 값을 구하시오.`, a: r, hint: ['음수는 괄호에 넣어 대입해요.', `x 자리에 (${x})`, sq ? `(${x})^2 = ${x * x}` : `${a} × (${x}) = ${a * x}`], sol: [sq ? `(${x})^2 + ${a} × (${x}) = ${x * x} + (${a * x})` : `${a} × (${x}) + (${b}) = ${a * x} + (${b})`, `= ${r}`] }; },
    T4: () => { const k = maNz(6), a = maNz(5), b = maNz(9);
      return { t: 'T4', lv: 1, q: `${k}(${maTerm(a, 'x', true)} ${maTerm(b, '')}) 를 간단히 하면 px + q 이다. p + q 의 값을 구하시오.`, a: k * a + k * b, hint: ['분배법칙: 두 항 모두에 곱해요.', `${k} × ${a}x = ${k * a}x`, `${k} × (${b}) = ${k * b}`], sol: [`= ${maTerm(k * a, 'x', true)} ${maTerm(k * b, '')}`, `p + q = ${k * a} + (${k * b}) = ${k * a + k * b}`] }; },
    T5: () => { const a = maNz(7), b = maNz(9), c = maNz(7), d = maNz(9), p = a - c, q = b - d;
      return { t: 'T5', lv: 1, q: `(${maTerm(a, 'x', true)} ${maTerm(b, '')}) − (${maTerm(c, 'x', true)} ${maTerm(d, '')}) 를 간단히 했을 때, x 의 계수와 상수항의 합을 구하시오.`, a: p + q, hint: ['괄호 앞이 − 면 괄호 안 부호를 모두 바꿔요.', `−(${maTerm(c, 'x', true)} ${maTerm(d, '')}) = ${maTerm(-c, 'x', true)} ${maTerm(-d, '')}`, '동류항끼리 모아요.'], sol: [`${maTerm(a, 'x', true)} ${maTerm(b, '')} ${maTerm(-c, 'x')} ${maTerm(-d, '')}`, `= ${p ? maTerm(p, 'x', true) : '0x'} ${maTerm(q, '')}`, `${p} + (${q}) = ${p + q}`] }; },
  },
  'm1-04': {
    T4: () => { for (;;) { const x = maNz(9), a = maNz(9), c = maNz(9); if (a === c) continue; const b = maNz(15), d = (a - c) * x + b; if (Math.abs(d) > 60) continue;
      return { t: 'T4', lv: 1, q: `일차방정식 ${maTerm(a, 'x', true)} ${maTerm(b, '')} = ${maTerm(c, 'x', true)} ${maTerm(d, '')} 의 해를 구하시오.`, a: x, hint: ['x 항은 좌변, 상수항은 우변으로 이항', `${a - c}x = ${d - b}`, `양변 ÷ (${a - c})`], sol: [`${maTerm(a, 'x', true)} ${maTerm(-c, 'x')} = ${d} ${maTerm(-b, '')}`, `${a - c}x = ${d - b}`, `x = ${x}`] }; } },
    T5: () => { for (;;) { const x = maNz(8), m = maRnd(2, 5), p = maNz(6), n = maNz(7); if (m === n) continue; const q = m * (x + p) - n * x; if (Math.abs(q) > 60) continue;
      return { t: 'T5', lv: 1, q: `일차방정식 ${m}(x ${maTerm(p, '')}) = ${maTerm(n, 'x', true)} ${maTerm(q, '')} 의 해를 구하시오.`, a: x, hint: ['괄호를 먼저 풀어요.', `${m}x ${maTerm(m * p, '')} = ${maTerm(n, 'x', true)} ${maTerm(q, '')}`, `${m - n}x = ${q - m * p}`], sol: [`${m}x ${maTerm(m * p, '')} = ${maTerm(n, 'x', true)} ${maTerm(q, '')}`, `${m - n}x = ${q - m * p}`, `x = ${x}`] }; } },
    T6: () => { for (;;) { const s = maNz(5), a = maNz(7), b = maNz(9), c = maNz(5); const d = a * s + b - c * s; if (Math.abs(d) > 50) continue;
      return { t: 'T6', lv: 1, q: `x = ${s} 가 방정식 ax ${maTerm(b, '')} = ${maTerm(c, 'x', true)} ${maTerm(d, '')} 의 해일 때, 상수 a 의 값을 구하시오.`, a, hint: ['해를 대입하면 참이 돼요.', `${s}a ${maTerm(b, '')} = ${c * s} ${maTerm(d, '')}`, `${s}a = ${c * s + d - b}`], sol: [`x = ${s} 대입: ${s}a ${maTerm(b, '')} = ${c * s + d}`, `${s}a = ${c * s + d - b}`, `a = ${a}`] }; } },
  },
  'm1-06': {
    T3: () => { const a = 4 * maRnd(3, 12), r = (a * 3) / 4;
      return { t: 'T3', lv: 1, q: `선분 AB 의 길이가 ${a} cm 이다. 점 M 은 선분 AB 의 중점이고 점 N 은 선분 MB 의 중점일 때, 선분 AN 의 길이는 몇 cm 인가?`, a: r, hint: ['그림을 그려 길이를 적어요.', `AM = MB = ${a / 2}`, `MN = ${a / 4}`], sol: [`AM = ${a / 2}, MN = MB/2 = ${a / 4}`, `AN = ${a / 2} + ${a / 4} = ${r} (cm)`] }; },
    T4: () => { for (;;) { const p = maRnd(1, 4), r = maRnd(1, 4), q = maNz(25), x = maRnd(10, 40), s2 = 180 - (p + r) * x - q; if (!s2 || s2 < -30 || s2 > 60 || p * x + q <= 0 || r * x + s2 <= 0) continue;
      return { t: 'T4', lv: 1, q: `∠AOB 는 평각이고, 반직선 OC 가 ∠AOB 의 안쪽에 있다. ∠AOC = (${maTerm(p, 'x', true)} ${maTerm(q, '')})°, ∠COB = (${maTerm(r, 'x', true)} ${maTerm(s2, '')})° 일 때, x 의 값을 구하시오.`, a: x, hint: ['평각 = 180°', `(${maTerm(p, 'x', true)} ${maTerm(q, '')}) + (${maTerm(r, 'x', true)} ${maTerm(s2, '')}) = 180`, `${p + r}x = ${180 - q - s2}`], sol: [`${p + r}x ${maTerm(q + s2, '')} = 180`, `${p + r}x = ${180 - q - s2}`, `x = ${x}`] }; } },
    T5: () => { for (;;) { const a = maRnd(2, 5), c = maRnd(1, 4), x = maRnd(10, 40); if (a === c) continue; const b = maNz(20), d = (a - c) * x + b, v = a * x + b; if (!d || v <= 0 || v >= 180 || Math.abs(d) > 80) continue;
      return { t: 'T5', lv: 1, q: `두 직선이 한 점에서 만날 때 생기는 맞꼭지각의 크기가 각각 (${maTerm(a, 'x', true)} ${maTerm(b, '')})°, (${maTerm(c, 'x', true)} ${maTerm(d, '')})° 이다. x 의 값을 구하시오.`, a: x, hint: ['맞꼭지각의 크기는 같아요.', `${maTerm(a, 'x', true)} ${maTerm(b, '')} = ${maTerm(c, 'x', true)} ${maTerm(d, '')}`, `${a - c}x = ${d - b}`], sol: [`${maTerm(a, 'x', true)} ${maTerm(b, '')} = ${maTerm(c, 'x', true)} ${maTerm(d, '')}`, `${a - c}x = ${d - b} → x = ${x}`] }; } },
    T8: () => { for (;;) { const kind = maPick(['동위각', '엇각']), a = maRnd(2, 5), c = maRnd(1, 4), x = maRnd(10, 35); if (a === c) continue; const b = maNz(20), d = (a - c) * x + b, v = a * x + b; if (!d || v <= 0 || v >= 180 || Math.abs(d) > 80) continue;
      return { t: 'T8', lv: 1, q: `평행한 두 직선 l, m 이 다른 한 직선과 만날 때 생기는 ${kind}의 크기가 각각 (${maTerm(a, 'x', true)} ${maTerm(b, '')})°, (${maTerm(c, 'x', true)} ${maTerm(d, '')})° 이다. x 의 값을 구하시오.`, a: x, hint: [`평행하면 ${kind}의 크기가 같아요.`, `${maTerm(a, 'x', true)} ${maTerm(b, '')} = ${maTerm(c, 'x', true)} ${maTerm(d, '')}`, `${a - c}x = ${d - b}`], sol: [`l ∥ m 이므로 ${kind}의 크기가 같다.`, `${maTerm(a, 'x', true)} ${maTerm(b, '')} = ${maTerm(c, 'x', true)} ${maTerm(d, '')}`, `x = ${x}`] }; } },
  },
  'm1-07': {
    T3: () => { const a = maRnd(3, 12), b = maRnd(2, a - 1), n = 2 * b - 1;
      return { t: 'T3', lv: 1, q: `세 변의 길이가 ${a} cm, ${b} cm, x cm 인 삼각형이 있다. x 가 자연수일 때, x 의 값이 될 수 있는 수는 모두 몇 개인가?`, a: n, hint: ['두 변의 차 < 셋째 변 < 두 변의 합', `${a} − ${b} < x < ${a} + ${b}`, `${a - b} < x < ${a + b}`], sol: [`${a - b} < x < ${a + b}`, `x = ${a - b + 1}, …, ${a + b - 1} → ${n}개`] }; },
    T5: () => { for (;;) { const p = maRnd(1, 4), q = maNz(20), r = maRnd(1, 4), s2 = maNz(20); const lo = Math.max(Math.floor(-q / p) + 1, Math.floor(-s2 / r) + 1, 1), hi = Math.ceil((180 - q - s2) / (p + r)) - 1, n = hi - lo + 1; if (n < 3 || n > 80) continue;
      return { t: 'T5', lv: 2, q: `△ABC 에서 BC = 5 cm, ∠B = (${maTerm(p, 'x', true)} ${maTerm(q, '')})°, ∠C = (${maTerm(r, 'x', true)} ${maTerm(s2, '')})° 이다. △ABC 가 하나로 정해지도록 하는 자연수 x 는 모두 몇 개인가?`, a: n, hint: ['두 각이 모두 0° 보다 커야 해요.', '두 각의 합 < 180°', `${maTerm(p + r, 'x', true)} ${maTerm(q + s2, '')} < 180`], sol: [`두 각이 0° 보다 큰 자연수 x: x ≥ ${lo}`, `(${p + r})x ${maTerm(q + s2, '')} < 180 → x ≤ ${hi}`, `x = ${lo}, …, ${hi} → ${n}개`] }; } },
    T6: () => { const a = maRnd(30, 95), b = maRnd(25, 150 - a);
      return { t: 'T6', lv: 1, q: `△ABC ≡ △DEF 이고 ∠A = ${a}°, ∠E = ${b}° 일 때, ∠F 의 크기를 구하시오.`, a: 180 - a - b, hint: ['대응: A↔D, B↔E, C↔F', `∠B = ∠E = ${b}°`, `∠F = ∠C = 180° − ${a}° − ${b}°`], sol: [`∠B = ∠E = ${b}°`, `∠C = 180° − ${a}° − ${b}° = ${180 - a - b}°`, `∠F = ∠C = ${180 - a - b}°`] }; },
  },
  'm1-08': {   // 2026-12-28
    T2: () => { const n = maRnd(5, 20), d = (n * (n - 3)) / 2, k = n - 3;
      return Math.random() < 0.5
        ? { t: 'T2', lv: 1, q: `${n}각형의 대각선의 개수를 구하시오.`, a: d, hint: ['n각형의 대각선 = n(n − 3)/2', `한 꼭짓점에서 ${n} − 3 = ${k}개`, `${n} × ${k} ÷ 2`], sol: [`${n} × ${k} ÷ 2 = ${d} (개)`] }
        : { t: 'T2', lv: 2, q: `한 꼭짓점에서 그을 수 있는 대각선의 개수가 ${k}인 다각형의 대각선의 개수를 구하시오.`, a: d, hint: ['한 꼭짓점에서 n − 3 개', `n − 3 = ${k} → n = ${n}`, `${n} × ${k} ÷ 2`], sol: [`n = ${n}`, `${n} × ${k} ÷ 2 = ${d} (개)`] }; },
    T4: () => { const n = maRnd(5, 8), S = 180 * (n - 2), names = { 5: '오', 6: '육', 7: '칠', 8: '팔' }; let a; for (;;) { a = Array.from({ length: n - 1 }, () => 5 * maRnd(18, 32)); const r = S - a.reduce((x, y) => x + y, 0); if (r > 40 && r < 180) { a.push(r); break; } }
      const r = a.pop(); return { t: 'T4', lv: 1, q: `${names[n]}각형의 내각 중 ${n - 1}개의 크기가 ${a.map((x) => x + '°').join(', ')} 일 때, 나머지 한 내각의 크기를 구하시오.`, a: r, hint: [`${names[n]}각형의 내각의 합 = 180° × ${n - 2}`, `= ${S}°`, `${S}° − (${n - 1}개의 합)`], sol: [`내각의 합 = ${S}°`, `${n - 1}개의 합 = ${S - r}°`, `나머지 = ${r}°`] }; },
    T5: () => { const n = maPick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]), e = 360 / n;
      return Math.random() < 0.5
        ? { t: 'T5', lv: 1, q: `한 외각의 크기가 ${e}° 인 정다각형의 한 내각의 크기를 구하시오.`, a: 180 - e, hint: ['한 내각 + 한 외각 = 180°', `180° − ${e}°`, '변의 수는 몰라도 돼요.'], sol: [`180° − ${e}° = ${180 - e}°`] }
        : { t: 'T5', lv: 2, q: `한 내각의 크기가 ${180 - e}° 인 정다각형의 대각선의 개수를 구하시오.`, a: (n * (n - 3)) / 2, hint: ['한 외각 = 180° − 한 내각', `한 외각 = ${e}° → n = 360 ÷ ${e}`, 'n(n − 3)/2'], sol: [`한 외각 = ${e}° → n = ${n}`, `${n} × ${n - 3} ÷ 2 = ${(n * (n - 3)) / 2} (개)`] }; },
    T7: () => { for (;;) { const r = maRnd(2, 12), x = maPick([30, 40, 45, 60, 72, 90, 120, 135, 144, 150, 240, 270]), S = (r * r * x) / 360, L = (2 * r * x) / 360; if (!Number.isInteger(S) || !Number.isInteger(L)) continue;
      return Math.random() < 0.5
        ? { t: 'T7', lv: 1, q: `반지름의 길이가 ${r} cm, 중심각의 크기가 ${x}° 인 부채꼴의 넓이가 aπ cm² 일 때, a 의 값을 구하시오.`, a: S, hint: ['넓이 = πr² × x/360', `π × ${r * r} × ${x}/360`, `= ${S}π`], sol: [`π × ${r}² × ${x}/360 = ${S}π`, `a = ${S}`] }
        : { t: 'T7', lv: 2, q: `반지름의 길이가 ${r} cm 이고 호의 길이가 ${L}π cm 인 부채꼴의 중심각의 크기를 구하시오.`, a: x, hint: ['호의 길이 = 2πr × x/360', `2π × ${r} × x/360 = ${L}π`, `x = ${L} × 360 ÷ ${2 * r}`], sol: [`2π × ${r} × x/360 = ${L}π`, `x = ${x}`] }; } },
  },
  'm1-05': {
    T2: () => { const x = Math.random() < 0.15 ? 0 : maNz(9), y = maNz(9), k = x === 0 ? 4 : x > 0 ? (y > 0 ? 0 : 3) : (y > 0 ? 1 : 2);
      return { t: 'T2', lv: 1, q: `점 (${x}, ${y}) 는 제몇 사분면 위의 점인가?`, ch: MA_Q4, a: k, hint: ['x좌표, y좌표의 부호를 보세요.', '(+, +) 1 · (−, +) 2 · (−, −) 3 · (+, −) 4', '축 위의 점은 어느 사분면에도 속하지 않아요.'], sol: [`(${x}, ${y}) → ${MA_Q4[k]}`] }; },
    T5: () => { const a = maNz(6), x1 = maNz(5), x2 = maNz(8);
      return { t: 'T5', lv: 1, q: `y 가 x 에 정비례하고, x = ${x1} 일 때 y = ${a * x1} 이다. x = ${x2} 일 때 y 의 값을 구하시오.`, a: a * x2, hint: ['y = ax 로 놓아요.', `${a * x1} = ${x1}a`, `a = ${a}`], sol: [`a = ${a * x1} ÷ (${x1}) = ${a}`, `y = ${a}x 에 x = ${x2} → y = ${a * x2}`] }; },
    T7: () => { const a = maPick([12, 18, 24, 30, 36, -12, -18, -24, -36]), ds = []; for (let d = -12; d <= 12; d++) if (d && a % d === 0) ds.push(d); const x1 = maPick(ds); let x2 = maPick(ds); if (x2 === x1) x2 = -x1;
      return { t: 'T7', lv: 1, q: `y 가 x 에 반비례하고, x = ${x1} 일 때 y = ${a / x1} 이다. x = ${x2} 일 때 y 의 값을 구하시오.`, a: a / x2, hint: ['y = a/x 로 놓아요.', 'a = xy', `a = ${x1} × (${a / x1}) = ${a}`], sol: [`a = ${a} → y = ${a}/x`, `x = ${x2} → y = ${a / x2}`] }; },
  },
  'm1-09': {   // 2026-12-28 · π 답은 문자열 'kπ'
    T1: () => { const n = maRnd(3, 12), nm = { 3: '삼', 4: '사', 5: '오', 6: '육', 7: '칠', 8: '팔', 9: '구', 10: '십', 11: '십일', 12: '십이' }[n], k = maPick(['기둥', '뿔', '뿔대']);
      const v = { 기둥: [n + 2, 3 * n, 2 * n], 뿔: [n + 1, 2 * n, n + 1], 뿔대: [n + 2, 3 * n, 2 * n] }[k], w = maRnd(0, 2), W = ['면', '모서리', '꼭짓점'];
      return { t: 'T1', lv: 1, q: `${nm}각${k}의 ${W[w]}의 개수를 구하시오.`, a: v[w], hint: [`n각${k}: 면 ${k === '뿔' ? 'n + 1' : 'n + 2'} · 모서리 ${k === '뿔' ? '2n' : '3n'} · 꼭짓점 ${k === '뿔' ? 'n + 1' : '2n'}`, `n = ${n}`, `${W[w]}의 식에 ${n} 을 넣어요.`], sol: [`${nm}각${k}의 ${W[w]}: ${v[w]}개`] }; },
    T4: () => { const r = maRnd(2, 9), l = maPick([...Array(24)].map((_, i) => i + 3).filter((l) => l > r && (360 * r) % l === 0)), x = (360 * r) / l;
      return Math.random() < 0.5
        ? { t: 'T4', lv: 2, q: `모선의 길이가 ${l} cm, 밑면의 반지름의 길이가 ${r} cm 인 원뿔의 옆면인 부채꼴의 중심각의 크기를 구하시오.`, a: x, hint: ['호의 길이 = 밑면의 둘레', `2π × ${l} × x/360 = 2π × ${r}`, `x = 360 × ${r}/${l}`], sol: [`x = 360 × ${r}/${l} = ${x}`] }
        : { t: 'T4', lv: 1, q: `모선의 길이가 ${l} cm, 밑면의 반지름의 길이가 ${r} cm 인 원뿔의 전개도에서 옆면인 부채꼴의 호의 길이를 구하시오. (단위 cm)`, a: `${2 * r}π`, hint: ['호의 길이 = 밑면의 둘레', '원의 둘레 = 2πr', `2π × ${r}`], sol: [`2π × ${r} = ${2 * r}π (cm)`] }; },
    T5: () => { const a = maRnd(2, 9), b = maRnd(2, 9), c = maRnd(2, 12), S = 2 * (a * b + a * c + b * c);
      return { t: 'T5', lv: 1, q: `가로 ${a} cm, 세로 ${b} cm, 높이 ${c} cm 인 직육면체의 겉넓이를 구하시오. (단위 cm²)`, a: S, hint: ['마주 보는 면끼리 합동', `${a} × ${b}, ${a} × ${c}, ${b} × ${c}`, '각각 2배'], sol: [`2 × (${a * b} + ${a * c} + ${b * c}) = ${S} (cm²)`] }; },
    T6: () => { const r = maRnd(2, 7), h = maRnd(2, 12), v = r * r * h;
      return Math.random() < 0.5
        ? { t: 'T6', lv: 1, q: `밑면의 반지름의 길이가 ${r} cm, 높이가 ${h} cm 인 원기둥의 부피를 구하시오. (단위 cm³)`, a: `${v}π`, hint: ['원기둥의 부피 = πr²h', `π × ${r}² × ${h}`, `${r * r}π × ${h}`], sol: [`π × ${r * r} × ${h} = ${v}π (cm³)`] }
        : { t: 'T6', lv: 2, q: `밑면의 반지름의 길이가 ${r} cm 이고 부피가 ${v}π cm³ 인 원기둥의 높이를 구하시오. (단위 cm)`, a: h, hint: ['부피 = 밑넓이 × 높이', `밑넓이 = ${r * r}π`, `${v}π ÷ ${r * r}π`], sol: [`${r * r}π × h = ${v}π → h = ${h} (cm)`] }; },
    T7: () => { const r = maRnd(2, 8), h = 3 * maRnd(1, 5), l = r + maRnd(2, 9);
      return Math.random() < 0.5
        ? { t: 'T7', lv: 1, q: `밑면의 반지름의 길이가 ${r} cm, 높이가 ${h} cm 인 원뿔의 부피를 구하시오. (단위 cm³)`, a: `${(r * r * h) / 3}π`, hint: ['뿔의 부피 = (1/3) × 밑넓이 × 높이', `밑넓이 = ${r * r}π`, `1/3 × ${r * r}π × ${h}`], sol: [`1/3 × ${r * r}π × ${h} = ${(r * r * h) / 3}π (cm³)`] }
        : { t: 'T7', lv: 1, q: `밑면의 반지름의 길이가 ${r} cm, 모선의 길이가 ${l} cm 인 원뿔의 겉넓이를 구하시오. (단위 cm²)`, a: `${r * r + r * l}π`, hint: ['겉넓이 = 밑넓이 + 옆넓이', '원뿔의 옆넓이 = πrl', `${r * r}π + π × ${r} × ${l}`], sol: [`${r * r}π + ${r * l}π = ${r * r + r * l}π (cm²)`] }; },
    T8: () => { const r = maPick([3, 6, 9, 3, 6]), k = maRnd(0, 1);
      return k
        ? { t: 'T8', lv: 1, q: `반지름의 길이가 ${r} cm 인 구의 부피를 구하시오. (단위 cm³)`, a: `${(4 * r ** 3) / 3}π`, hint: ['구의 부피 = (4/3)πr³', `r³ = ${r ** 3}`, `4/3 × ${r ** 3}π`], sol: [`4/3 × π × ${r ** 3} = ${(4 * r ** 3) / 3}π (cm³)`] }
        : { t: 'T8', lv: 1, q: `반지름의 길이가 ${r} cm 인 구의 겉넓이를 구하시오. (단위 cm²)`, a: `${4 * r * r}π`, hint: ['구의 겉넓이 = 4πr²', `r² = ${r * r}`, `4 × ${r * r}π`], sol: [`4π × ${r * r} = ${4 * r * r}π (cm²)`] }; },
  },
  'm1-10': {   // 2026-12-28
    T1: () => { const n = maPick([5, 6, 7, 8]); let v; do { v = Array.from({ length: n }, () => maRnd(2, 20)); } while (v.reduce((a, b) => a + b, 0) % n);
      const k = maRnd(0, 1), s = [...v].sort((a, b) => a - b), med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2, tot = v.reduce((a, b) => a + b, 0);
      return k
        ? { t: 'T1', lv: 1, q: `다음 자료의 평균을 구하시오.\n${v.join(', ')}`, a: tot / n, hint: ['평균 = 총합 ÷ 개수', `총합 = ${tot}`, `개수 = ${n}`], sol: [`${tot} ÷ ${n} = ${tot / n}`] }
        : { t: 'T1', lv: 1, q: `다음 자료의 중앙값을 구하시오.\n${v.join(', ')}`, a: med, hint: ['먼저 크기순으로', s.join(', '), n % 2 ? '개수가 홀수 → 한가운데' : '개수가 짝수 → 가운데 두 값의 평균'], sol: [`크기순: ${s.join(', ')}`, `중앙값 = ${med}`] }; },
    T7: () => { const tot = maPick([20, 25, 40, 50]), d = maRnd(1, tot / 2), r = Math.round((d / tot) * 1000) / 1000, k = maRnd(0, 1);
      return k
        ? { t: 'T7', lv: 1, q: `도수의 총합이 ${tot} 인 자료에서 어떤 계급의 도수가 ${d} 일 때, 이 계급의 상대도수를 구하시오.`, a: r, hint: ['상대도수 = 도수 ÷ 총합', `${d} ÷ ${tot}`, '소수로'], sol: [`${d} ÷ ${tot} = ${r}`] }
        : { t: 'T7', lv: 1, q: `도수의 총합이 ${tot} 이고 어떤 계급의 상대도수가 ${r} 일 때, 이 계급의 도수를 구하시오.`, a: d, hint: ['도수 = 총합 × 상대도수', `${tot} × ${r}`, '계산해요.'], sol: [`${tot} × ${r} = ${d}`] }; },
  },
  'm2-01': {   // 2026-12-29 중2 1단원
    T3: () => { let m, k, d, a; do { m = maPick([3, 7, 9, 11, 13]); d = maPick([2, 4, 5, 8, 10, 20]) * m; k = maRnd(1, 30); a = m / maGcd(k, m); } while (a === 1 || maGcd(k, d) === d);
      return { t: 'T3', lv: 2, q: `${k}/${d} × a 를 소수로 나타내면 유한소수가 된다. a 의 값이 될 수 있는 가장 작은 자연수를 구하시오.`, a,
        hint: [`${d} 를 소인수분해 해 보세요.`, '2·5 이외의 소인수를 찾아요.', `분자 ${k} 와 약분되는 것은 빼요.`], sol: [`${d} 에 2·5 이외의 소인수 ${m} 이 있다`, `분자와 약분하고 남는 ${a} 을 없애야 하므로 가장 작은 a = ${a}`] }; },
    T5: () => { const [x, y] = maPick([[1, 7], [2, 7], [3, 7], [5, 7], [1, 13], [4, 13], [7, 11], [2, 27], [5, 37]]); let r = x, ds = ''; const seen = {}; while (seen[r] == null) { seen[r] = ds.length; r *= 10; ds += Math.floor(r / y); r %= y; }
      const blk = ds, n = maRnd(20, 99), i = (n - 1) % blk.length, a = +blk[i];
      return { t: 'T5', lv: 2, q: `분수 ${x}/${y} = 0.[${blk}] 이다. 소수점 아래 ${n} 번째 자리 숫자를 구하시오.`, a,
        hint: [`순환마디 ${blk} 의 숫자는 ${blk.length}개`, `${n} 을 ${blk.length} 로 나눈 나머지`, '나머지가 0 이면 마지막 숫자'], sol: [`${n} = ${blk.length} × ${Math.floor((n - 1) / blk.length)} + ${i + 1}`, `순환마디의 ${i + 1} 번째 숫자 ${a}`] }; },
    T7: () => { const nr = Math.random() < 0.5 ? '' : String(maRnd(1, 9)); let rp; do { rp = String(maRnd(1, 2) === 1 ? maRnd(1, 9) : maRnd(10, 98)); } while (rp === '9' || rp === '99' || (rp.length === 2 && rp[0] === rp[1]));
      const top = Number(nr + rp) - Number(nr || 0), bot = Number('9'.repeat(rp.length) + '0'.repeat(nr.length)), g = maGcd(top, bot), a = `${top / g}/${bot / g}`;
      return { t: 'T7', lv: 2, q: `순환소수 0.${nr}[${rp}] 을 기약분수로 나타내시오.`, a,
        hint: [`순환마디 숫자 ${rp.length}개 → 9 를 ${rp.length}개`, nr ? '순환하지 않는 숫자 1개 → 0 을 1개' : '순환하지 않는 숫자가 없어요.', nr ? `분자: ${nr + rp} − ${nr}` : `분자: ${rp}`], sol: [`0.${nr}[${rp}] = ${top}/${bot}`, `= ${a}`] }; },
  },
  'm2-02': {   // 2026-12-29 중2 2단원
    T1: () => { const m = maRnd(2, 6), x = maRnd(2, 8), k = maRnd(1, 3), b = maPick(['a', 'x', '2', '3']);
      const q = k === 1 ? `${b}^${m} × ${b}^□ = ${b}^${m + x}` : `(${b}^${m})^${k} × ${b}^□ = ${b}^${m * k + x}`;
      return { t: 'T1', lv: 1, q: `${q} 일 때, □ 안에 알맞은 자연수를 구하시오.`, a: x,
        hint: ['밑이 같은 수의 곱은 지수끼리 더해요.', k === 1 ? `${m} + □ = ${m + x}` : `(${b}^${m})^${k} = ${b}^${m * k}`, '□ 를 구해요.'], sol: [k === 1 ? `${m} + □ = ${m + x}` : `${m * k} + □ = ${m * k + x}`, `□ = ${x}`] }; },
    T4: () => { const c1 = maNz(4), c2 = maNz(5), a1 = maRnd(1, 3), b1 = maRnd(1, 3), a2 = maRnd(1, 3), b2 = maRnd(0, 2);
      const mt = (c, a, b) => `${c === 1 ? '' : c === -1 ? '-' : c}x${a > 1 ? '^' + a : ''}${b ? 'y' + (b > 1 ? '^' + b : '') : ''}`;
      const C = c1 * c2, P = a1 + a2, Q = b1 + b2, a = C + P + Q;
      return { t: 'T4', lv: 2, q: `(${mt(c1, a1, b1)}) × (${mt(c2, a2, b2)}) 를 간단히 하면 Ax^b y^c 이다. A + b + c 의 값을 구하시오.`, a,
        hint: ['계수끼리 곱해요.', '같은 문자끼리 지수를 더해요.', `A = ${c1} × ${c2}`], sol: [`계수 ${C}, x^${P}, y^${Q}`, `A + b + c = ${C} + ${P} + ${Q} = ${a}`] }; },
    T7: () => { const k = maNz(4), p1 = maNz(5), q1 = maNz(5), m = maNz(3), p2 = maNz(4), q2 = maNz(4);
      const X = k * p1 + m * p2, Y = k * q1 + m * q2, cf = (v) => (v === 1 ? '' : v === -1 ? '-' : v), sg = (v) => (v < 0 ? ` − ${cf(-v)}` : ` + ${cf(v)}`), a = X + Y;
      return { t: 'T7', lv: 2, q: `${cf(k)}x(${cf(p1)}x${sg(q1)}y)${m < 0 ? ' − ' + cf(-m) : ' + ' + cf(m)}x(${cf(p2)}x${sg(q2)}y) 를 간단히 했을 때, x^2 의 계수와 xy 의 계수의 합을 구하시오.`, a,
        hint: ['분배법칙으로 각각 전개해요.', `x^2 의 계수: ${k} × ${p1} + (${m}) × ${p2}`, `xy 의 계수: ${k} × ${q1} + (${m}) × ${q2}`], sol: [`x^2 의 계수 ${X}, xy 의 계수 ${Y}`, `합 ${a}`] }; },
  },
  'm2-03': {   // 2026-12-30 중2 3단원
    T3: () => { let a, b, c, d; do { a = maNz(6); c = maNz(6); b = maRnd(-12, 12); d = maRnd(-12, 12); } while (a === c || (d - b) % (a - c) !== 0);
      const k = (d - b) / (a - c), gt = a - c > 0, ans = gt ? k + 1 : k - 1, sg = (v) => (v < 0 ? ` − ${-v}` : v ? ` + ${v}` : ''), cf = (v) => (v === 1 ? '' : v === -1 ? '-' : v);
      return { t: 'T3', lv: 2, q: `부등식 ${cf(a)}x${sg(b)} > ${cf(c)}x${sg(d)} 를 만족하는 ${gt ? '가장 작은' : '가장 큰'} 정수 x 를 구하시오.`, a: ans,
        hint: ['x 항은 좌변, 수는 우변으로 옮겨요.', `${a - c}x > ${d - b}`, a - c < 0 ? '음수로 나누면 방향이 바뀌어요.' : '양수로 나누면 방향은 그대로'], sol: [`${a - c}x > ${d - b} → x ${gt ? '>' : '<'} ${k}`, `${gt ? '가장 작은' : '가장 큰'} 정수 ${ans}`] }; },
    T6: () => { const a = maRnd(2, 5), b = maRnd(1, 9), k = maRnd(3, 9), c = a * k + b + maRnd(0, a - 1), n = Math.floor((c - b) / a);
      return { t: 'T6', lv: 2, q: `부등식 ${a}x + ${b} ≤ ${c} 를 만족하는 자연수 x 의 개수를 구하시오.`, a: n,
        hint: [`${a}x ≤ ${c - b}`, `x ≤ ${c - b}/${a}`, '1 부터 세요.'], sol: [`x ≤ ${c - b}/${a}`, `자연수 1 ~ ${n} → ${n}개`] }; },
    T7: () => { const p1 = maPick([500, 600, 700, 800]), p2 = p1 + maPick([200, 300, 400, 500]), n = maRnd(10, 20), y = maRnd(2, n - 2), M = p1 * n + (p2 - p1) * y + maRnd(0, p2 - p1 - 1);
      const ans = Math.floor((M - p1 * n) / (p2 - p1));
      return { t: 'T7', lv: 2, q: `한 개에 ${p1}원인 공책과 ${p2}원인 볼펜을 합하여 ${n}개 사려고 한다. 전체 값이 ${M}원 이하가 되게 하려면 볼펜은 최대 몇 개까지 살 수 있는지 구하시오.`, a: ans,
        hint: [`볼펜 x 개, 공책 (${n} − x) 개`, `${p1}(${n} − x) + ${p2}x ≤ ${M}`, `${p2 - p1}x ≤ ${M - p1 * n}`], sol: [`${p2 - p1}x ≤ ${M - p1 * n} → x ≤ ${(M - p1 * n) / (p2 - p1)}`, `최대 ${ans}개`] }; },
  },
  'm2-04': {   // 2026-12-30 중2 4단원
    T3: () => { let a, b, c, d, x, y; do { a = maRnd(2, 7); b = maNz(6); c = maRnd(2, 7); d = maNz(6); x = maNz(5); y = maNz(5); } while (a * d - b * c === 0 || Math.abs(b) === Math.abs(d));
      const e = a * x + b * y, f = c * x + d * y, sg = (v) => (v < 0 ? ` − ${v === -1 ? '' : -v}y` : ` + ${v === 1 ? '' : v}y`), k = maPick([0, 1]);
      return { t: 'T3', lv: 2, q: `연립방정식 {${a}x${sg(b)} = ${e}, ${c}x${sg(d)} = ${f}} 를 풀어 ${k ? 'x − y' : 'x + y'} 의 값을 구하시오.`, a: k ? x - y : x + y,
        hint: ['한 미지수의 계수의 절댓값을 같게 맞춰요.', `x 를 없애려면 첫째 × ${c}, 둘째 × ${a}`, '하나를 구해 대입'], sol: [`x = ${x}, y = ${y}`, `${k ? 'x − y' : 'x + y'} = ${k ? x - y : x + y}`] }; },
    T4: () => { let m, n, a, b, x; do { m = maNz(4); n = maRnd(-6, 6); a = maRnd(1, 5); b = maNz(4); x = maNz(5); } while (a + b * m === 0);
      const y = m * x + n, c = a * x + b * y, sg = (v) => (v < 0 ? ` − ${-v}` : v ? ` + ${v}` : ''), cf = (v) => (v === 1 ? '' : v === -1 ? '-' : v);
      return { t: 'T4', lv: 2, q: `연립방정식 {y = ${cf(m)}x${sg(n)}, ${cf(a)}x ${b < 0 ? '−' : '+'} ${cf(Math.abs(b))}y = ${c}} 를 풀어 x + y 의 값을 구하시오.`, a: x + y,
        hint: [`y 자리에 (${cf(m)}x${sg(n)}) 을 넣어요.`, '괄호를 풀어 x 만의 식으로', `x = ${x}`], sol: [`x = ${x}, y = ${y}`, `x + y = ${x + y}`] }; },
    T7: () => { const n = maRnd(12, 30), r = maRnd(2, n - 2), legs = 2 * (n - r) + 4 * r;
      return { t: 'T7', lv: 2, q: `닭과 토끼가 모두 ${n}마리이고 다리 수의 합이 ${legs}개이다. 토끼는 몇 마리인지 구하시오.`, a: r,
        hint: ['닭 x, 토끼 y', `x + y = ${n}, 2x + 4y = ${legs}`, '첫째 × 2 를 빼요.'], sol: [`2y = ${legs - 2 * n} → y = ${r}`, `토끼 ${r}마리`] }; },
  },
  'm2-05': {   // 2026-12-30 중2 5단원
    T3: () => { const p = maNz(5), a = maPick([1, 2, 3, -1, -2, -3]), b = -a * p, sg = (v) => (v < 0 ? ` − ${-v}` : ` + ${v}`), cf = (v) => (v === 1 ? '' : v === -1 ? '-' : v);
      return { t: 'T3', lv: 1, q: `일차함수 y = ${cf(a)}x${sg(b)} 의 그래프의 x절편과 y절편의 합을 구하시오.`, a: p + b,
        hint: ['x절편: y = 0 을 넣어요.', 'y절편: x = 0 을 넣어요.', `x절편 ${p}`], sol: [`x절편 ${p}, y절편 ${b}`, `합 ${p + b}`] }; },
    T4: () => { let x1, x2; do { x1 = maRnd(-5, 5); x2 = maRnd(-5, 5); } while (x1 === x2); const m = maNz(4), c = maRnd(-5, 5), y1 = m * x1 + c, y2 = m * x2 + c;
      return { t: 'T4', lv: 1, q: `두 점 (${x1}, ${y1}), (${x2}, ${y2}) 를 지나는 직선의 기울기를 구하시오.`, a: m,
        hint: ['(y 의 증가량)/(x 의 증가량)', `(${y2} − (${y1}))/(${x2} − (${x1}))`, `${y2 - y1} ÷ ${x2 - x1}`], sol: [`기울기 = ${y2 - y1}/${x2 - x1} = ${m}`] }; },
    T6: () => { const m = maNz(4), b = maRnd(-6, 6), p = maNz(4), q = m * p + b, k = maNz(5), sg = (v) => (v < 0 ? ` − ${-v}` : ` + ${v}`);
      return { t: 'T6', lv: 2, q: `기울기가 ${m} 이고 점 (${p}, ${q}) 를 지나는 일차함수의 그래프가 점 (${k}, t) 를 지날 때, t 의 값을 구하시오.`, a: m * k + b,
        hint: [`y = ${m === 1 ? '' : m === -1 ? '−' : m}x + b`, `${q} = ${m * p} + b`, `b = ${b}`], sol: [`y = ${m === 1 ? '' : m === -1 ? '−' : m}x${b ? sg(b) : ''}`, `t = ${m * k + b}`] }; },
  },
  'm2-06': {   // 2026-12-30 중2 6단원
    T1: () => { const a = maPick([20, 30, 36, 40, 44, 50, 56, 60, 64, 70, 76, 80, 84, 90, 100, 110, 120]), k = maPick([0, 1]);
      return k ? { t: 'T1', lv: 1, q: `AB = AC 인 이등변삼각형 ABC 에서 ∠A = ${a}° 일 때, ∠B 의 크기를 구하시오.`, a: (180 - a) / 2,
        hint: ['두 밑각의 크기는 같아요.', `∠B + ∠C = ${180 - a}°`, '÷ 2'], sol: [`∠B = (180 − ${a})/2 = ${(180 - a) / 2}°`] }
        : { t: 'T1', lv: 1, q: `AB = AC 인 이등변삼각형 ABC 에서 ∠B = ${(180 - a) / 2}° 일 때, ∠A 의 크기를 구하시오.`, a,
        hint: [`∠C = ∠B = ${(180 - a) / 2}°`, '세 각의 합 180°', `180 − ${180 - a}`], sol: [`∠A = ${a}°`] }; },
    T5: () => { const a = maPick([20, 30, 40, 44, 50, 52, 60, 64, 70, 76, 80, 90, 100, 110, 120]), k = maPick([0, 1]);
      return k ? { t: 'T5', lv: 2, q: `△ABC 의 내심을 I 라 할 때, ∠A = ${a}° 이면 ∠BIC 의 크기를 구하시오.`, a: 90 + a / 2,
        hint: ['∠BIC = 90° + ∠A/2', `${a}/2 = ${a / 2}`, `90 + ${a / 2}`], sol: [`∠BIC = ${90 + a / 2}°`] }
        : { t: 'T5', lv: 2, q: `△ABC 의 내심을 I 라 할 때, ∠BIC = ${90 + a / 2}° 이면 ∠A 의 크기를 구하시오.`, a,
        hint: ['∠BIC = 90° + ∠A/2', `${90 + a / 2} − 90 = ${a / 2}`, '× 2'], sol: [`∠A = ${a}°`] }; },
    T6: () => { const a = maRnd(5, 15), b = maRnd(5, 15), k = maPick([0, 1]);
      return k ? { t: 'T6', lv: 1, q: `평행사변형 ABCD 에서 AB = ${a}cm, BC = ${b}cm 일 때, 둘레의 길이를 구하시오.`, a: 2 * (a + b),
        hint: ['대변의 길이가 같아요.', `CD = ${a}, DA = ${b}`, `2 × (${a} + ${b})`], sol: [`둘레 = ${2 * (a + b)}cm`] }
        : { t: 'T6', lv: 1, q: `평행사변형 ABCD 에서 ∠A = ${10 * a}° 일 때, ∠B 의 크기를 구하시오.`, a: 180 - 10 * a,
        hint: ['이웃한 두 각의 합은 180°', `∠A + ∠B = 180°`, `180 − ${10 * a}`], sol: [`∠B = ${180 - 10 * a}°`] }; },
  },
  'm2-07': {   // 2026-12-30 중2 7단원
    T2: () => { const [m, n] = maPick([[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [1, 3]]), k = maRnd(1, 4), vol = maPick([0, 1]);
      return vol ? { t: 'T2', lv: 2, q: `닮음비가 ${m} : ${n} 인 두 입체도형에서 작은 도형의 부피가 ${m ** 3 * k} 일 때, 큰 도형의 부피를 구하시오.`, a: n ** 3 * k,
        hint: ['부피의 비 = 닮음비의 세제곱', `${m ** 3} : ${n ** 3}`, `${m ** 3 * k} × ${n ** 3}/${m ** 3}`], sol: [`${n ** 3 * k}`] }
        : { t: 'T2', lv: 1, q: `닮음비가 ${m} : ${n} 인 두 평면도형에서 작은 도형의 넓이가 ${m * m * k} 일 때, 큰 도형의 넓이를 구하시오.`, a: n * n * k,
        hint: ['넓이의 비 = 닮음비의 제곱', `${m * m} : ${n * n}`, `${m * m * k} × ${n * n}/${m * m}`], sol: [`${n * n * k}`] }; },
    T5: () => { const ad = maRnd(2, 8), db = maRnd(1, 6), k = maRnd(1, 3);
      return { t: 'T5', lv: 1, q: `△ABC 에서 DE ∥ BC 이고 AD = ${ad}, DB = ${db}, AE = ${ad * k} 일 때, EC 의 길이를 구하시오.`, a: db * k,
        hint: ['AD : DB = AE : EC', `${ad} : ${db} = ${ad * k} : EC`, `EC = ${ad * k} × ${db}/${ad}`], sol: [`EC = ${db * k}`] }; },
    T8: () => { const g = maRnd(2, 12), k = maPick([0, 1]);
      return k ? { t: 'T8', lv: 1, q: `△ABC 의 무게중심을 G, 중선 AD 라 하자. AD = ${3 * g} 일 때, AG 의 길이를 구하시오.`, a: 2 * g,
        hint: ['AG : GD = 2 : 1', `AG = ${3 * g} × 2/3`, `${2 * g}`], sol: [`AG = ${2 * g}`] }
        : { t: 'T8', lv: 1, q: `넓이가 ${6 * g} 인 △ABC 의 무게중심을 G 라 할 때, △GBC 의 넓이를 구하시오.`, a: 2 * g,
        hint: ['△GAB = △GBC = △GCA', `${6 * g} ÷ 3`, `${2 * g}`], sol: [`${2 * g}`] }; },
  },
  'm2-08': {   // 2026-12-30 중2 8단원 (피타고라스 수만)
    T1: () => { const [a, b, c] = maPick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]]), k = maPick([1, 1, 2, 3]), w = maRnd(0, 2);
      const A = a * k, B = b * k, C = c * k;
      return w === 0 ? { t: 'T1', lv: 1, q: `직각을 낀 두 변의 길이가 ${A}, ${B} 인 직각삼각형의 빗변의 길이를 구하시오.`, a: C,
        hint: ['c² = a² + b²', `${A * A} + ${B * B}`, `${C * C} = ${C}²`], sol: [`${C}`] }
        : { t: 'T1', lv: 2, q: `빗변의 길이가 ${C}, 다른 한 변의 길이가 ${w === 1 ? A : B} 인 직각삼각형의 나머지 한 변의 길이를 구하시오.`, a: w === 1 ? B : A,
        hint: ['빗변의 제곱에서 빼요.', `${C * C} − ${(w === 1 ? A : B) ** 2}`, `${(w === 1 ? B : A) ** 2} = ${w === 1 ? B : A}²`], sol: [`${w === 1 ? B : A}`] }; },
    T6: () => { const [a, b, c] = maPick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]), x = maRnd(-5, 5), y = maRnd(-5, 5), sx = maPick([1, -1]), sy = maPick([1, -1]), sw = maPick([0, 1]);
      const dx = sw ? b : a, dy = sw ? a : b;
      return { t: 'T6', lv: 2, q: `좌표평면 위의 두 점 A(${x}, ${y}), B(${x + sx * dx}, ${y + sy * dy}) 사이의 거리를 구하시오.`.replace(/-/g, '−'), a: c,
        hint: [`가로 차이 ${dx}`, `세로 차이 ${dy}`, `${dx * dx} + ${dy * dy} = ${c * c}`], sol: [`AB = ${c}`] }; },
  },
  'm2-09': {   // 2026-12-30 중2 9단원
    T5: () => { const n = maRnd(4, 9), k = maPick([0, 1]);
      return k ? { t: 'T5', lv: 2, q: `${n}명 중 회장 1명, 부회장 1명을 뽑는 방법의 수를 구하시오.`, a: n * (n - 1),
        hint: ['자격이 달라요.', `${n} × ${n - 1}`, `${n * (n - 1)}`], sol: [`${n * (n - 1)}`] }
        : { t: 'T5', lv: 2, q: `${n}명 중 대표 2명을 뽑는 방법의 수를 구하시오.`, a: n * (n - 1) / 2,
        hint: ['자격이 같아요.', `${n} × ${n - 1} ÷ 2`, `${n * (n - 1) / 2}`], sol: [`${n * (n - 1) / 2}`] }; },
    T6: () => { const r = maRnd(1, 6), b = maRnd(1, 6), gd = (x, y) => (y ? gd(y, x % y) : x), g = gd(r, r + b);
      return { t: 'T6', lv: 1, q: `빨간 공 ${r}개, 파란 공 ${b}개가 들어 있는 주머니에서 공 한 개를 꺼낼 때, 빨간 공이 나올 확률을 구하시오.`, a: (r + b) / g === 1 ? 1 : `${r / g}/${(r + b) / g}`,
        hint: [`모든 경우 ${r + b}`, `빨간 공 ${r}`, '약분'], sol: [`${r}/${r + b}${g > 1 ? ` = ${r / g}/${(r + b) / g}` : ''}`] }; },
  },
  'm1-11': {   // 2026-12-28
    T3: () => { const k = maPick([5, 10, 20]), g = [maRnd(6, 12), maRnd(6, 12), maRnd(6, 12)].map((x) => x * k * 2), N = g[0] + g[1] + g[2], i = maRnd(0, 2);
      const s = N / k / 2 % 2 ? N / k : N / k / 2;   // 뽑는 수: 학년마다 자연수가 되게
      const r = s / N, a = g[i] * r;
      return { t: 'T3', lv: 2, q: `전교생 ${N}명(1학년 ${g[0]}명, 2학년 ${g[1]}명, 3학년 ${g[2]}명) 중 ${s}명을 학년별 학생 수의 비율에 맞추어 뽑으려고 한다. ${i + 1}학년에서는 몇 명을 뽑아야 하는가?`, a,
        hint: [`${s}명은 ${N}명의 몇 분의 몇?`, `${i + 1}학년 × ${s}/${N}`, '약분해서 계산'], sol: [`${g[i]} × ${s}/${N} = ${a} (명)`] }; },
    T4: () => { let A, a, B, b; do { A = maPick([20, 25, 40, 50]); B = maPick([20, 25, 40, 50]); a = maRnd(2, A - 2); b = maRnd(2, B - 2); } while (A === B || a / A === b / B || String(a / A).length > 5 || String(b / B).length > 5);
      const hi = Math.max(a / A, b / B);
      return { t: 'T4', lv: 2, q: `어떤 조건을 만족하는 학생이 A반은 ${A}명 중 ${a}명, B반은 ${B}명 중 ${b}명이다. 두 반 중 그 비율이 더 높은 반의 상대도수를 구하시오.`, a: hi,
        hint: ['반마다 상대도수 = 도수 ÷ 총합', `A: ${a} ÷ ${A}`, `B: ${b} ÷ ${B}`], sol: [`A반 ${a / A}, B반 ${b / B}`, `더 높은 상대도수 = ${hi}`] }; },
  },
};
const maNz = (m) => { const v = maRnd(1, m); return Math.random() < 0.5 ? -v : v; };
const maSg = (n) => `(${n > 0 ? '+' : ''}${n})`;
// 항 쓰기: maTerm(−3, 'x', true) → '−3x', maTerm(5, '') → '+ 5', maTerm(1, 'x') → '+ x'
function maTerm(n, v, first) { const ab = Math.abs(n), body = v ? `${ab === 1 ? '' : ab}${v}` : `${ab}`; return first ? `${n < 0 ? '−' : ''}${body}` : `${n < 0 ? '−' : '+'} ${body}`; }
function maGen(u, t) { const g = MA_GEN[u] && MA_GEN[u][t]; if (!g) return null; const p = g(); return { ...p, u, id: `g:${u}:${t}:${Date.now()}${maRnd(0, 999)}`, gen: true }; }

/* ---- 오늘의 15분 ---- */
function maToday() {
  const u = maCurUnit(), C = maC(u), q = maS().q, seen = maS().seen;
  const review = maDue().slice(0, 2);
  const rate = maRate(u), adv = rate != null && rate >= 60;
  const ord = (p) => (C.types.findIndex((t) => t[0] === p.t) * 1000 + (p.rs ? 500 : 0) + C.problems.indexOf(p));   // 유형 순서 → 같은 유형 안에서 원래 문제 먼저, 예비 문제 다음
  const left = C.problems.filter((p) => !(q[p.id] && q[p.id].n) && !p.sp && (adv ? !maExempt(u, p, adv) : !p.rs)), fresh = left.filter((p) => !p.sv);
  if (adv) fresh.sort((a, b) => ord(a) - ord(b));
  let concept = null, items = [];
  // 정답률로 길 나누기(2026-12-28, 교재의 기초/실력 TEST 방식): 이 단원 첫 도전 8문제 이상부터
  // 60% 미만 = 기초 다지기(새 문제 2 + 틀린 유형 숫자 바꿔 2) · 60% 이상 = 실력 길
  const done = C.problems.filter((p) => !p.sp && !p.sv && q[p.id] && q[p.id].n), path = { n: done.length, rate };
  // 실력 길: 기본 문제는 면제(위 left 에서 빠짐), 실력·심화 + 예비 문제에서 고르고 심화를 1개(80% 이상이면 2개) 꼭 넣는다.
  const pool0 = fresh;
  if (!fresh.length && left.length) items = left.slice(0, 1);   // 서술형은 오래 걸려 맨 끝에 하루 하나씩
  if (pool0.length) {
    const t0 = ((adv && pool0.filter((p) => !p.rs).sort((x, y) => C.problems.indexOf(x) - C.problems.indexOf(y))[0]) || pool0[0]).t, cid = maTypeConcept(u, t0);   // 실력 길도 진도는 원래 문제 순서로 나아가고, 예비 문제는 같은 유형·배운 유형에서 채움
    if (!seen[maTK(u, cid)]) concept = cid;
    items = pool0.filter((p) => p.t === t0).slice(0, 4);
    for (const p of pool0) {   // 이미 배운 개념의 다음 유형으로 채우기
      if (items.length >= 4) break;
      if (!items.includes(p) && seen[maTK(u, maTypeConcept(u, p.t))]) items.push(p);
    }
  }
  if (rate != null) {
    if (!adv) {
      const wt = [...new Set(done.filter((p) => !(q[p.id].f ?? q[p.id].ok)).sort((a, b) => q[b.id].at - q[a.id].at).map((p) => p.t))].filter((t) => MA_GEN[u] && MA_GEN[u][t]);
      const pool = wt.length ? wt : Object.keys(MA_GEN[u] || {});   // 틀린 유형에 숫자 바꾸기가 없으면 그 단원의 다른 유형으로
      if (pool.length && items.length) { path.k = 'basic'; path.own = !!wt.length; items = items.slice(0, 2); for (let i = 0; i < 2; i++) items.push({ ...maGen(u, pool[i % pool.length]), basic: true }); }
    } else {
      path.k = 'adv'; path.ex = C.problems.filter((p) => maExempt(u, p, true)).length;
      const need = path.rate >= 80 ? 2 : 1, ok3 = (p) => seen[maTK(u, maTypeConcept(u, p.t))] || (items[0] && p.t === items[0].t);
      for (let k = items.filter((p) => p.lv === 3).length; k < need; k++) {
        const h = fresh.find((p) => p.lv === 3 && !items.includes(p) && ok3(p)); if (!h) break;
        let j = -1; for (let i = items.length - 1; i >= 0; i--) if (items[i].lv < 3) { j = i; break; }
        if (j < 0 || items.length < 4) items.push(h); else items[j] = h;
      }
      path.hard = items.filter((p) => p.lv === 3).length;
    }
  }
  return { u, concept, review, path, items: items.map((p) => (p.gen ? p : { ...p, u })) };
}

/* ---- 홈 ---- */
function renderMaHome() {
  ++viewToken; if (typeof stopRec === 'function') stopRec(); hideTip(); session = null; maNav();
  const u = maCurUnit(), U = maUnit(u), st = maUnitStat(u), sm = maSummary(), T = maToday(), d = maS().days[todayStr()];
  const due = maDue().length, n = T.review.length + T.items.length;
  const todayHTML = d && d.done
    ? `<div class="ma-today done"><b>✅ 오늘의 15분 완료!</b><p class="muted">${d.n}문제 · 정답 ${d.ok}개. 더 풀고 싶으면 「단원」에서 유형별로 연습하세요.</p>
       <div class="ma-done-btns"><button type="button" class="ma-soft" data-ma="more">✏️ 숫자 바꿔 5문제 더</button>${n || T.concept ? `<button type="button" class="ma-soft next" data-ma="today">다음 일차 풀기 ›</button>` : ''}</div></div>`
    : n || T.concept
      ? `<div class="ma-today"><small>오늘의 15분 · 중${U.g} ${U.n}단원</small>${T.path.k === 'basic' ? `<span class="ma-path basic">🌱 기초 다지기 · 최근 10문제 정답률 ${T.path.rate}% → ${T.path.own ? '틀린 유형을' : '기본 계산을'} 숫자 바꿔 한 번 더</span>` : T.path.k === 'adv' ? `<span class="ma-path">🚀 실력 길 · 최근 10문제 정답률 ${T.path.rate}% → 기본 문제 ${T.path.ex}개 실력 인정, 실력${T.path.hard ? ` + 심화 ${T.path.hard}문제` : ''}</span>` : ''}
        <ul class="ma-plan">${T.concept ? `<li>📘 개념: <b>${esc(maC(u).concepts.find((c) => c.id === T.concept).title)}</b></li>` : ''}
          ${T.review.length ? `<li>🔁 복습 문제 <b>${T.review.length}개</b></li>` : ''}
          ${T.items.length ? `<li>✏️ 새 문제 <b>${T.items.length}개</b> · ${esc(maTypeName(u, T.items[0].t))}</li>` : ''}</ul>
        <button type="button" class="ma-go" data-ma="today">${d && d.n ? '이어서 풀기' : '오늘 공부 시작'}</button></div>`
      : `<div class="ma-today done"><b>🎉 ${esc(U.name)} 단원을 모두 풀었어요!</b><p class="muted">다음 단원은 준비 중이에요. 유형별로 숫자를 바꿔 계속 연습할 수 있어요.</p>
        <button type="button" class="ma-sub" data-ma="more">✏️ 숫자 바꿔 5문제</button></div>`;
  app.innerHTML = `<section class="ma-home">
    <div class="ma-hero"><div class="ma-ring" style="--p:${st.pct}"><b>${st.pct}%</b></div>
      <div><small>중${U.g} · ${(() => { const b = maTbOf(u); return b ? `📚 ${esc(b.label)}` : esc(U.area); })()}</small><b>${U.n}. ${esc(U.name)}</b><p class="muted small">푼 문제 ${st.done}/${st.total}${st.ex ? ` (실력 인정 ${st.ex})` : ''} · 숙달 유형 ${st.mastered}/${st.types}</p></div></div>
    ${todayHTML}
    ${due ? `<button type="button" class="ma-due" data-ma="review">🔁 오늘 복습할 문제 <b>${due}개</b> ›</button>` : ''}
    <div class="stats-row ko-one"><div class="stat"><b>${sm.streak}</b>연속 학습일</div><div class="stat"><b>${sm.solved}</b>푼 문제</div><div class="stat"><b>${sm.rate == null ? '-' : sm.rate + '%'}</b>첫 도전 정답률</div></div>
    ${MA_OX[u] ? `<button type="button" class="ma-row${maOxDone(u) ? ' oxdone' : ''}" data-ma="ox:${u}">⚡ <span><b>○× 빠른 점검 ${maOxTag(u)}</b><small>${U.n}단원 개념 10문장 · 1~2분${(() => { const h = (maS().ox || {})[u] || []; return h.length ? ` · 지난번 ${h[h.length - 1].ok}/${h[h.length - 1].n}` : ''; })()}</small></span>›</button>` : ''}
    <button type="button" class="ma-row" data-ma="pad">✍️ <span><b>풀이장 연습</b><small>손가락으로 펜처럼 써 보세요 · 가로로 돌리면 더 넓어요</small></span>›</button>
    <label class="ma-teach"><input type="checkbox" id="ma-teach" ${maS().teach ? 'checked' : ''}> 👩‍🏫 가르치는 사람 모드 <small>개념·풀이에 「가르치는 요령」을 함께 보여요</small></label>
  </section>`;
  app.querySelector('#ma-teach').onchange = (e) => { maS().teach = e.target.checked; save(); };
}
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ma]'); if (!b || curSubject() !== 'ma') return;
  const [a, x, y] = b.dataset.ma.split(':');
  if (a === 'today') maStartToday();
  else if (a === 'review') maSolve(maDue().slice(0, 10), { title: '오답 복습', back: () => go('home') });
  else if (a === 'more') { const u = maCurUnit(), ts = maC(u).types.map((t) => t[0]).filter((t) => MA_GEN[u] && MA_GEN[u][t]); maSolve(Array.from({ length: 5 }, (_, i) => maGen(u, ts[i % ts.length])), { title: '숫자 바꿔 연습', back: () => go('home') }); }
  else if (a === 'pad') maPadFree();
  else if (a === 'unit') renderMaUnit(x);
  else if (a === 'concept') renderMaConcept(x, y);
  else if (a === 'type') maPracticeType(x, y);
  else if (a === 'unitall') { const C = maC(x); maSolve(shuffle(C.problems.filter((p) => !p.sv && !p.sp && !p.rs).map((p) => ({ ...p, u: x }))).slice(0, 10), { title: '단원 평가 10문제', back: () => renderMaUnit(x) }); }
  else if (a === 'hard' || a === 'sv' || a === 'sp') { const C = maC(x), q = maS().q, ps = C.problems.filter((p) => (a === 'sp' ? p.sp : a === 'sv' ? p.sv && !p.sp : p.lv === 3 && !p.sv && !p.sp && !p.rs)).map((p) => ({ ...p, u: x }));
    const notOk = ps.filter((p) => !(q[p.id] && q[p.id].ok)); maSolve(a === 'sp' ? ps : (notOk.length ? notOk : ps).slice(0, a === 'sv' ? 2 : 5), { title: { sp: '⭐ 스페셜', sv: '서술형', hard: '심화 문제' }[a], back: () => renderMaUnit(x) }); }
  else if (a === 'redo') { const p = maById(x); if (p) maSolve([p], { title: '다시 풀기', back: () => go('mawrong') }); }
  else if (a === 'wrg') { maWrG = +x; renderMaWrong(); }
  else if (a === 'rmg') { maRmG = +x; renderMaRoadmap(); }
  else if (a === 'cur') { maS().cur = x; save(); go('home'); }
  else if (a === 'exam') maExamStart(x);
  else if (a === 'ox') renderMaOX(x);
});
function maStartToday() {
  const T = maToday();
  const run = () => maSolve([...T.review, ...T.items], { title: '오늘의 15분', today: true, back: () => go('home') });
  if (T.concept) renderMaConcept(T.u, T.concept, run);
  else run();
}
function maPracticeType(u, t) {
  const q = maS().q, C = maC(u);
  const left = C.problems.filter((p) => p.t === t && !p.rs && !(q[p.id] && q[p.id].ok)).map((p) => ({ ...p, u }));
  const list = left.slice(0, 5);
  while (list.length < 5 && MA_GEN[u] && MA_GEN[u][t]) list.push(maGen(u, t));
  if (!list.length) C.problems.filter((p) => p.t === t && !p.rs).forEach((p) => list.push({ ...p, u }));
  maSolve(list, { title: maTypeName(u, t), back: () => renderMaUnit(u) });
}

/* ---- 단원 ---- */
let maRmG = null;   // 단원 탭에서 고른 학년
// ○× 빠른 점검을 한 번이라도 마쳤는지(2026-12-29 사용자 요청: 완료 표시). 최고 점수가 만점이면 「만점」
function maOxDone(u) { const h = (maS().ox || {})[u] || []; if (!h.length) return null; const best = h.reduce((a, x) => (x.ok / x.n > a.ok / a.n ? x : a), h[0]); return { best, last: h[h.length - 1], times: h.length, full: best.ok === best.n }; }
const maOxTag = (u) => { const d = maOxDone(u); return d ? `<span class="ma-oxdone${d.full ? ' full' : ''}">✅ ${d.full ? '만점' : '완료'} ${d.best.ok}/${d.best.n}</span>` : ''; };
function renderMaRoadmap() {
  ++viewToken; hideTip(); session = null; maNav();
  const cur = maCurUnit();
  const btn = (u) => { const st = u.ready && maC(u.id) ? maUnitStat(u.id) : null;
    return `<button type="button" class="ma-u${st ? '' : ' lock'}${u.id === cur ? ' cur' : ''}" ${st ? `data-ma="unit:${u.id}"` : 'disabled'}><span class="n">${u.n}</span><span class="t"><b>${esc(u.name)}</b><small>${esc(u.area)}${st ? ` · ${st.done}/${st.total}문제` : ' · 준비 중'}</small></span>${st ? `<i style="--p:${st.pct}"></i>` : '🔒'}</button>`; };
  if (maRmG == null) maRmG = (maUnit(cur) || {}).g || 1;
  const tb = maTb(), pick = `<label class="ma-tbpick"><span>📚 내 교과서</span><select id="ma-tb"><option value="">고르지 않음 (앱 단원 순서)</option>${MA_TB.map((t) => `<option value="${t.id}"${t.id === maS().tb ? ' selected' : ''}>${esc(t.pub)} (${esc(t.au)})${maTbG(t, maRmG || 1) ? ` · ${maTbG(t, maRmG || 1).u.length}대단원` : ` · 중${maRmG}은 앱 순서`}</option>`).join('')}</select></label>`;
  // 2026-12-28 사용자 요청: 위에 중1·중2·중3 탭(투자 자산관리 입력 탭과 같은 모양), 그 아래 내 교과서, 그 아래 학습 순서 사이사이에 평가(글자색 구별)
  const g = maRmG, exAfter = (id) => MA_EXAMS.filter((E) => E.g === g && E.sem && E.units[E.units.length - 1] === id).map((E) => maExamBtn(E, true)).join('');
  const ub = (u) => btn(u) + exAfter(u.id);
  const tabs = `<div class="ma-gseg">${[1, 2, 3].map((k) => `<button type="button" data-ma="rmg:${k}" class="${k === g ? 'on' : ''}">중${k}</button>`).join('')}</div>`;
  const list = (us) => `<div class="ma-ulist">${us.map(ub).join('')}</div>`;
  let body;
  if (g === 1) {
    body = tb ? tb.u.map((ids, k) => `<div class="ma-tbg"><h4>${MA_ROMAN[k]}. ${esc(tb.n[k])}</h4>${list(ids.map((id) => maUnit(id)))}</div>`).join('')
      : [1, 2].map((sm) => `<h4 class="ma-sem">${sm}학기</h4>${list(MA_UNITS.filter((u) => u.g === 1 && (u.n <= 5) === (sm === 1)))}`).join('');
    body += `<h4 class="ma-sem">중1 마무리</h4><div class="ma-ulist">${MA_EXAMS.filter((E) => E.g === 1 && !E.sem).map((E) => maExamBtn(E, true)).join('')}<button type="button" class="ma-exc ox sch" data-ma="ox:all"><span class="ic">⚡</span><span class="t"><b>중1 ○× 빠른 점검 ${maOxTag('all')}</b><small>1~11단원 개념 15문장 · 2~3분${maOxDone('all') ? ` · ${maOxDone('all').times}번 함` : ''}</small></span><em>›</em></button></div>`;
  } else if (maTbG(tb, g)) { const G = maTbG(tb, g); body = G.u.map((ids, k) => `<div class="ma-tbg"><h4>${MA_ROMAN[k]}. ${esc(G.n[k])}</h4>${list(ids.map((id) => maUnit(id)))}</div>`).join(''); }
  else body = list(MA_UNITS.filter((u) => u.g === g));
  app.innerHTML = `<section class="ma-units">${tabs}${pick}<h3>중${g}${maTbG(tb, g) ? ` · ${esc(tb.pub)}${/교과서$/.test(tb.pub) ? '' : ' 교과서'}` : ''} 학습 순서</h3>${body}
  <p class="muted small">${g !== 1 ? (g === 2 ? (maTbG(tb, 2) ? '교과서 대단원 아래에 이 앱의 단원을 묶어 보여 줘요. 중2 는 1~6단원부터 차례로 채우는 중이에요.' : `중2 는 1~6단원부터 차례로 채우는 중이에요. 중2 교과서 묶음은 비상교육·미래엔(황선욱)·동아출판·천재교과서·지학사·교학사·YBM만 있어요${tb ? `(${esc(tb.pub)}${/교과서$/.test(tb.pub) ? '는' : ' 교과서는'} 앱 단원 순서로 보여요)` : ''}.`) : (maTbG(tb, 3) ? '교과서 대단원 아래에 이 앱의 단원을 묶어 보여 줘요. 중3 단원은 준비 중이에요.' : `중3 단원은 준비 중이에요. 중3 교과서 묶음은 YBM·미래엔·동아출판·비상교육·지학사만 있어요${tb ? `(${esc(tb.pub)}${/교과서$/.test(tb.pub) ? '는' : ' 교과서는'} 앱 단원 순서로 보여요)` : ''}.`)) : tb ? '교과서 대단원 아래에 이 앱의 단원을 묶어 보여 줘요. 내용은 같고, 앱은 하루 15분에 맞게 조금 더 잘게 나눴어요. 📝 평가는 범위가 끝나는 단원 바로 다음에 있어요.' : '2022 개정 교육과정의 중학교 단원 순서예요. 위에서 학교 교과서를 고르면 그 교과서의 대단원으로 묶어 보여 줘요. 📝 평가는 범위가 끝나는 단원 바로 다음에 있어요.'}</p></section>`;
  app.querySelector('#ma-tb').onchange = (e) => { maS().tb = e.target.value || undefined; if (!maS().tb) delete maS().tb; maS().tbAt = Date.now(); save(); if (typeof maSyncSoon === 'function') maSyncSoon(); renderMaRoadmap(); };
}
function renderMaUnit(u) {
  ++viewToken; hideTip(); session = null; maNav();
  const U = maUnit(u), C = maC(u), st = maUnitStat(u), q = maS().q;
  app.innerHTML = `<section class="ma-unit">
    <div class="ma-uhead"><small>중${U.g} · ${(() => { const b = maTbOf(u); return b ? `📚 ${esc(b.label)}` : esc(U.area); })()}</small><h2>${U.n}. ${esc(U.name)}</h2><p class="muted small">푼 문제 ${st.done}/${st.total}${st.ex ? ` (실력 인정 ${st.ex})` : ''} · 숙달 유형 ${st.mastered}/${st.types}</p></div>
    <h3>📘 개념</h3><div class="ma-clist">${C.concepts.map((c, i) => `<button type="button" data-ma="concept:${u}:${c.id}" class="${maS().seen[maTK(u, c.id)] ? 'seen' : ''}"><span>${i + 1}</span>${esc(c.title)}</button>`).join('')}</div>
    <h3>✏️ 유형별 문제</h3><div class="ma-tlist">${C.types.map(([t, nm]) => { const ps = C.problems.filter((p) => p.t === t && !p.rs), ok = ps.filter((p) => q[p.id] && q[p.id].ok).length, ms = maMastery(u, t);
      return `<button type="button" data-ma="type:${u}:${t}"><span class="ms ms${ms}">${MA_MS[ms]}</span><b>${esc(nm)}</b><small>${ok}/${ps.length}${MA_GEN[u] && MA_GEN[u][t] ? ' · 숫자 바꿔 연습' : ''}</small></button>`; }).join('')}</div>
    <h3>🔥 도전</h3><div class="ma-chal">${(() => { const hs = C.problems.filter((p) => p.lv === 3 && !p.sv && !p.sp && !p.rs), ss = C.problems.filter((p) => p.sv && !p.sp), sp = C.problems.filter((p) => p.sp), ok = (a) => a.filter((p) => q[p.id] && q[p.id].ok).length;
      return `<button type="button" data-ma="hard:${u}"><b>🔥 심화 문제</b><small>시험 고난도 · ${ok(hs)}/${hs.length} · 5문제씩</small></button><button type="button" data-ma="sv:${u}"><b>✍️ 서술형</b><small>풀이 과정 채점 · ${ok(ss)}/${ss.length} · 2문제씩</small></button>${sp.length ? `<button type="button" class="spb" data-ma="sp:${u}"><b>⭐ 스페셜</b><small>이 단원 최고 난도 · ${ok(sp)}/${sp.length}</small></button>` : ''}`; })()}</div>
    ${MA_OX[u] ? `<button type="button" class="ma-sub ma-oxb${maOxDone(u) ? ' oxdone' : ''}" data-ma="ox:${u}">⚡ ○× 빠른 점검 (개념 10문장 · 1~2분) ${maOxTag(u)}</button>` : ''}
    <button type="button" class="ma-go" data-ma="unitall:${u}">📝 단원 평가 (10문제 섞어서)</button>
    ${maCurUnit() !== u ? `<button type="button" class="ma-sub" data-ma="cur:${u}">이 단원을 「오늘의 15분」으로</button>` : ''}
  </section>`;
}
function renderMaConcept(u, cid, then) {
  ++viewToken; hideTip(); session = null; maNav();
  const C = maC(u), c = C.concepts.find((x) => x.id === cid), i = C.concepts.indexOf(c), ts = C.types.filter((t) => t[2] === cid);
  maS().seen[maTK(u, cid)] = maS().seen[maTK(u, cid)] || todayStr(); save();
  app.innerHTML = `<section class="ma-concept">
    <small class="muted">${esc(maUnit(u).name)} · 개념 ${i + 1}/${C.concepts.length}</small><h2>📘 ${esc(c.title)}</h2>
    <ul class="ma-cbody">${c.body.map((l) => { const sub = l.startsWith('- '); return `<li${sub ? ' class="sub"' : ''}>${maFmt(sub ? l.slice(2) : l).replace(/&lt;(\/?)b&gt;/g, '<$1b>')}</li>`; }).join('')}</ul>
    <div class="ma-ex"><b>예</b> ${maFmt(c.ex)}</div>${maFig(c.fig)}
    <div class="ma-miss"><b>⚠️ 자주 틀리는 곳</b><p>${maFmt(c.miss)}</p></div>
    ${maS().teach && c.tip ? `<div class="ma-tip"><b>👩‍🏫 가르치는 요령</b><p>${maFmt(c.tip)}</p></div>` : ''}
    ${then ? '<button type="button" class="ma-go" id="ma-then">문제 풀러 가기 ›</button>' : ts.map(([t, nm]) => `<button type="button" class="ma-go" data-ma="type:${u}:${t}">✏️ ${esc(nm)} 문제 풀기</button>`).join('')}
  </section>`;
  if (then) app.querySelector('#ma-then').onclick = then;
}

/* ---- 오답노트 ---- */
const maPads = () => { try { return JSON.parse(localStorage.getItem('ma-pads') || '{}'); } catch (e) { return {}; } };
function maPadSave(id, strokes) {
  if (!id || id.startsWith('g:')) return;
  const all = maPads();
  if (strokes && strokes.length) all[id] = { s: strokes, at: Date.now() }; else delete all[id];
  const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at); keys.slice(40).forEach((k) => delete all[k]);
  try { localStorage.setItem('ma-pads', JSON.stringify(all)); } catch (e) { /* 꽉 차면 저장 안 함 */ }
}
let maWrG = null;   // 오답노트에서 고른 학년
function renderMaWrong() {
  ++viewToken; hideTip(); session = null; maNav();
  const list = maWrongList(), q = maS().q, t = todayStr(), pads = maPads();
  const due = list.filter((p) => q[p.id].due && q[p.id].due <= t);
  app.innerHTML = `<section class="ma-wrong"><h2>오답노트</h2>
    <p class="muted small">틀린 문제는 1일 → 3일 → 7일 뒤에 다시 나와요. 세 번 이어서 맞히면 오답노트에서 빠져요.</p>
    ${due.length ? `<button type="button" class="ma-go" data-ma="review">🔁 오늘 복습 ${due.length}문제 풀기</button>` : ''}
    ${(() => {   // 2026-12-28 사용자 요청: 단원 탭처럼 중1~3 탭, 문제는 대단원(내 교과서를 고르면 그 교과서 대단원, 아니면 교육과정 영역)으로 묶음
      if (!list.length) return '<p class="muted ma-empty">아직 틀린 문제가 없어요 👍</p>';
      const gOf = (p) => (maUnit(maUnitOf(p)) || {}).g || 1, cnt = [1, 2, 3].map((k) => list.filter((p) => gOf(p) === k).length);
      if (maWrG == null || !cnt[maWrG - 1]) maWrG = cnt.findIndex((n) => n) + 1 || 1;
      const g = maWrG, mine = list.filter((p) => gOf(p) === g);
      const tabs = `<div class="ma-gseg">${[1, 2, 3].map((k) => `<button type="button" data-ma="wrg:${k}" class="${k === g ? 'on' : ''}">중${k}${cnt[k - 1] ? ` <small>${cnt[k - 1]}</small>` : ''}</button>`).join('')}</div>`;
      const grp = (p) => { const u = maUnitOf(p), b = maTbOf(u); if (b) return { k: b.k, h: `${MA_ROMAN[b.k]}. ${b.name}` }; const U = maUnit(u) || {}, A = ['수와 연산', '변화와 관계', '도형과 측정', '자료와 가능성'], i = A.indexOf(U.area); return { k: i < 0 ? 9 : i, h: U.area || '기타' }; };
      const G = {}; mine.forEach((p) => { const x = grp(p); (G[x.h] = G[x.h] || { k: x.k, ps: [] }).ps.push(p); });
      const uo = (p) => MA_UNITS.findIndex((U) => U.id === maUnitOf(p));
      const item = (p) => { const r = q[p.id], U = maUnit(maUnitOf(p)) || {};
        return `<button type="button" class="ma-wi" data-ma="redo:${p.id}"><span class="ma-wt"><small>${U.n ? `${U.n}단원 · ` : ''}${p.mix ? '단원 통합 · ' : ''}${esc(maTypeName(p.u, p.t))} · ${MA_LV[p.lv]}${r.due ? ` · ${r.due <= t ? '<em>오늘 복습</em>' : `${r.due.slice(5).replace('-', '/')} 복습`}` : ''}</small><b>${maFmt(p.q)}</b></span>${pads[p.id] ? `<canvas data-th="${p.id}"></canvas>` : ''}</button>`; };
      const body = mine.length ? Object.entries(G).sort((a, b) => a[1].k - b[1].k).map(([h, x]) => `<h3 class="ma-wg">${esc(h)} <small>${x.ps.length}문제</small></h3><div class="ma-wl">${x.ps.sort((a, b) => uo(a) - uo(b)).map(item).join('')}</div>`).join('')
        : `<p class="muted ma-empty">중${g}에는 틀린 문제가 없어요 👍</p>`;
      return tabs + (maTb() ? '' : '<p class="muted small">📚 단원 탭에서 내 교과서를 고르면 그 교과서의 대단원으로 묶어 보여 줘요.</p>') + body;
    })()}</section>`;
  app.querySelectorAll('canvas[data-th]').forEach((c) => maPadThumb(c, (pads[c.dataset.th] || {}).s, 96, 60));
}

/* ---- 분석 ---- */
function maTypeLim(u, t) { const ps = maC(u).problems.filter((p) => p.t === t); return ps.length ? ps.reduce((s, p) => s + maLim(p), 0) / ps.length : 180; }
function maTimeSummary(days) {
  const q = maS().q, rs = Object.values(q).filter((r) => r.sec != null), wk = days.slice(-7).reduce((s, [, v]) => s + (v.sec || 0), 0), all = days.reduce((s, [, v]) => s + (v.sec || 0), 0);
  if (!rs.length && !all) return '<h3>풀이 시간</h3><p class="muted small">문제를 풀면 문제마다 걸린 시간이 기록돼요(목표: 기본 1분 30초 · 실력 3분 · 심화 5분).</p>';
  const inT = rs.filter((r) => r.in).length, slow = maAll().filter((p) => q[p.id] && q[p.id].sec != null && !q[p.id].in).sort((a, b) => q[b.id].sec / maLim(b) - q[a.id].sec / maLim(a)).slice(0, 3);
  return `<h3>풀이 시간</h3><div class="ma-tsum"><div><b>${maMin(wk)}</b><small>최근 7일</small></div><div><b>${maMin(all)}</b><small>최근 2주</small></div><div><b>${rs.length ? Math.round((inT / rs.length) * 100) : 0}%</b><small>목표 시간 안</small></div></div>
    ${slow.length ? `<p class="muted small">오래 걸린 문제: ${slow.map((p) => `${esc(maTypeName(p.u, p.t))} ${maClock(q[p.id].sec)}`).join(' · ')}</p>` : ''}`;
}
function renderMaAnalysis() {
  ++viewToken; hideTip(); session = null; maNav();
  const d = maS().days, days = []; for (let i = 13; i >= 0; i--) { const k = addDays(todayStr(), -i); days.push([k, d[k] || { n: 0, ok: 0 }]); }
  const mx = Math.max(4, ...days.map(([, v]) => v.n));
  const units = MA_UNITS.filter((u) => u.ready && maC(u.id));
  app.innerHTML = `<section class="ma-anal"><h2>분석</h2>
    <h3>최근 2주</h3><div class="ma-bars">${days.map(([k, v]) => `<div title="${k} · ${v.n}문제${v.sec ? ` · ${maMin(v.sec)}` : ''}">${v.n ? `<b>${v.n}</b>` : ''}<i style="height:calc((100% - 34px) * ${(v.n / mx).toFixed(3)})"><em style="height:${v.n ? (v.ok / v.n) * 100 : 0}%"></em></i><small>${+k.slice(8)}</small></div>`).join('')}</div>
    <p class="muted small">막대 위 숫자 = 푼 문제 수, 진한 부분 = 맞힌 문제</p>
    ${maTimeSummary(days)}
    ${units.map((U) => `<h3>${U.n}. ${esc(U.name)} · 유형별</h3><div class="ma-tstat">${maC(U.id).types.map(([t, nm]) => { const r = maS().tm[maTK(U.id, t)] || [], ok = r.filter(Boolean).length, ms = maMastery(U.id, t);
      const tt = maS().tt[maTK(U.id, t)] || [], av = tt.length ? tt.reduce((a, b) => a + b, 0) / tt.length : null, lim = maTypeLim(U.id, t);
      return `<div><span>${esc(nm)}${av != null ? `<small class="${av > lim ? 'over' : ''}">평균 ${maClock(av)} / 목표 ${maClock(lim)}</small>` : ''}</span><i><em style="width:${r.length ? (ok / r.length) * 100 : 0}%"></em></i><b class="ms ms${ms}">${MA_MS[ms]}</b></div>`; }).join('')}</div>`).join('')}
    <p class="muted small">숙달 = 그 유형을 최근 세 번 이어서 맞힘 · 익숙 = 최근 세 번 중 두 번</p></section>`;
}

/* ---- 풀이 화면 ---- */
let MS = null;   // { list, i, title, today, back, res: [] , tries, shown }
function maSolve(list, opt = {}) {
  list = list.filter(Boolean); if (!list.length) { toast('풀 문제가 없어요'); return; }
  MS = { list, i: 0, res: [], ...opt };
  ++viewToken; hideTip();
  document.querySelector('.ma-solve')?.remove();
  const el = document.createElement('div'); el.className = 'ma-solve'; document.body.appendChild(el); document.body.classList.add('ma-solving');
  maShow();
}
/* 가로 보기: 휴대폰이 세로로 고정(화면 회전 잠금)이어도 풀이 화면을 90° 돌려 가로 배치로. 실제로 가로로 돌리면 저절로 가로 배치(CSS). */
const maRealLand = () => window.innerWidth > window.innerHeight;
function maRotApply(el) {
  const on = !!(maPadPref().rot) && !maRealLand();
  document.body.classList.toggle('ma-rot', on); el.classList.toggle('land', on);
  const b = el.querySelector('.ms-rot'); if (b) { b.hidden = maRealLand(); b.textContent = on ? '⟲ 세로' : '⟳ 가로'; }
}
function maRotWire(el, pad) {
  const b = el.querySelector('.ms-rot'); if (!b) return;
  b.onclick = () => { const P = maPadPref(); P.rot = !P.rot; save(); maRotApply(el); setTimeout(() => pad() && pad().resize(), 60); };
  maRotApply(el);
}
window.addEventListener('resize', () => { const el = document.querySelector('.ma-solve'); if (el) { maRotApply(el); setTimeout(() => MS && MS.pad && MS.pad.resize(), 80); } });
function maClose(then) {
  document.body.classList.remove('ma-rot'); if (maSyncT) maSyncSoon(true);
  if (MS && MS.pad) { maPadSave(MS.list[MS.i]?.id, MS.pad.strokes()); MS.pad.destroy(); }
  document.querySelector('.ma-solve')?.remove(); document.body.classList.remove('ma-solving');
  const back = MS && MS.back; MS = null;
  (then || back || (() => go('home')))();
}
function maShow() {
  const el = document.querySelector('.ma-solve'); if (!el || !MS) return;
  const p = MS.list[MS.i]; MS.tries = 0; MS.hints = 0; MS.pick = null; MS.input = ''; MS.done = false;
  if (MS.pad) { maPadSave(MS.prevId, MS.pad.strokes()); MS.pad.destroy(); MS.pad = null; }
  MS.prevId = p.id; MS.sec = 0; MS.lim = maLim(p); MS.secFirst = null;
  el.classList.toggle('hasfig', !!p.fig);
  el.innerHTML = `<div class="ms-top"><button type="button" class="ms-x" aria-label="그만 풀기">←</button><b>${esc(MS.title || '문제 풀기')}</b><span>${MS.i + 1} / ${MS.list.length}</span>${MS.exam ? `<span class="ms-tm" id="ms-tm" title="남은 시간">⏱ ${maClock(MS.left)}</span>` : `<span class="ms-tm" id="ms-tm" title="풀이 시간 / 목표 시간">⏱ 0:00 / ${maClock(maLim(p))}</span>`}<button type="button" class="ms-rot" aria-label="가로 보기">⟳ 가로</button><button type="button" class="ms-fold" aria-label="문제 접기">문제 ▴</button></div>
    <div class="ms-body"><section class="ms-q">
      <div class="ms-meta">${p.rv ? `<span class="rv">🔁 복습 · ${(MA_UNITS.find((x) => x.id === p.u) || {}).n || ''}단원 · 전에 틀린 문제</span>` : ''}<span>${esc(maTypeName(p.u, p.t))}</span><span class="lv lv${p.lv}">${MA_LV[p.lv]}</span>${p.sp ? '<span class="sp">⭐ 스페셜</span>' : ''}${p.sv ? '<span class="sv">✍️ 서술형</span>' : ''}${p.mix ? `<span class="sp">🔗 단원 통합 · ${p.mix.map((u) => maUnit(u).n).join('·')}단원</span>` : ''}${p.gen ? '<span>숫자 바꿈</span>' : ''}</div>
      <div class="ms-text">${maFmt(p.q)}</div>${p.ms ? `<p class="ms-msn">☑️ 알맞은 것을 <b>모두</b> 고르세요 · 정답 ${p.a.length}개</p>` : ''}${maFig(p.fig)}${p.sv ? `<p class="ms-svn">${MS.exam ? '풀이장에 풀이 과정을 쓰고 최종 답을 적으세요. 제출한 뒤 채점 기준을 보며 스스로 채점해요.' : '풀이장에 풀이 과정을 쓰고, 최종 답을 입력하면 모범 답안과 채점 기준이 나와요.'}</p>` : ''}
      ${p.ch ? `<div class="ms-ch">${p.ch.map((c, i) => `<button type="button" data-ch="${i}"><span class="no">${'①②③④⑤'[i]}</span><span class="tx">${maFmt(c)}</span></button>`).join('')}</div>`
        : `<button type="button" class="ms-ans" id="ms-ans">${p.sv ? '최종 답' : '답'} <b id="ms-val">입력</b></button>`}
      <div class="ms-hints"></div><div class="ms-res"></div>
      ${MS.exam ? maExamNavHTML() : ''}
      <div class="ms-act">${MS.exam ? `<button type="button" class="ms-hint" hidden></button>${p.ch ? '<button type="button" class="ms-ok" hidden></button>' : ''}<button type="button" class="ms-prev"${MS.i ? '' : ' disabled'}>‹ 이전</button><button type="button" class="ms-next">${MS.i >= MS.list.length - 1 ? '제출하기' : '다음 ›'}</button>` : `<button type="button" class="ms-hint">💡 힌트</button>${p.ch ? '<button type="button" class="ms-ok" disabled>확인</button>' : ''}`}</div>
    </section><section class="ms-pad"></section></div>
    <div class="ms-kp" hidden><div class="ms-kpv"><span id="ms-kpv"></span><button type="button" data-k="close" aria-label="닫기">⌄</button></div>
      <div class="ms-keys">${(maPiOn(p) ? ['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '.', '−', '0', '+', 'π'] : ['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '.', '−', '0']).map((k) => `<button type="button" data-k="${k}">${k}</button>`).join('')}<button type="button" data-k="ok" class="ok${maPiOn(p) ? ' wide' : ''}">확인</button></div></div>`;
  MS.pad = maPad(el.querySelector('.ms-pad'), { strokes: (maPads()[p.id] || {}).s || [] });
  el.querySelector('.ms-x').onclick = async () => { if (MS.exam && !(await askConfirm('평가를 그만둘까요?\n지금까지 적은 답은 채점되지 않아요.', { ok: '그만두기', no: '계속 풀기' }))) return; maClose(); };
  maRotWire(el, () => MS && MS.pad);
  if (MS.exam) maExamWire(el, p);
  el.querySelector('.ms-fold').onclick = (e) => { el.classList.toggle('fold'); e.target.textContent = el.classList.contains('fold') ? '문제 ▾' : '문제 ▴'; setTimeout(() => MS && MS.pad && MS.pad.resize(), 30); };
  el.querySelector('.ms-hint').onclick = () => maHint();
  el.querySelectorAll('[data-ch]').forEach((b) => { b.onclick = () => { if (MS.done) return; const i = +b.dataset.ch;
    if (p.ms) { const s = new Set(MS.pick || []); s.has(i) ? s.delete(i) : s.add(i); MS.pick = [...s]; b.classList.toggle('on', s.has(i)); el.querySelector('.ms-ok').disabled = !s.size; if (MS.exam) maExamSave(); return; }
    MS.pick = i; el.querySelectorAll('[data-ch]').forEach((x) => x.classList.toggle('on', x === b)); el.querySelector('.ms-ok').disabled = false; if (MS.exam) maExamSave(); }; });
  const ok = el.querySelector('.ms-ok'); if (ok) ok.onclick = () => maCheck();
  const ans = el.querySelector('#ms-ans'); if (ans) ans.onclick = () => { if (!MS.done) maKeypad(true); };
  el.querySelector('.ms-kp').addEventListener('click', (e) => {
    const k = e.target.closest('[data-k]'); if (!k) return; const v = k.dataset.k;
    if (v === 'close') return maKeypad(false);
    if (v === 'ok') { if (maVal(MS.input) != null) { maKeypad(false); maCheck(); } return; }
    const pi = maPiOn(p), term = MS.input.split(/[+-]/).pop(), endOp = /[+-]$/.test(MS.input) || !MS.input;
    if (v === '⌫') MS.input = MS.input.slice(0, -1);
    else if (v === '−') { if (!pi) MS.input = MS.input.startsWith('-') ? MS.input.slice(1) : '-' + MS.input; else if (endOp) { if (!MS.input.endsWith('-')) MS.input = MS.input.replace(/\+$/, '') + '-'; } else if (!/[/.]$/.test(MS.input)) MS.input += '-'; }
    else if (v === '+') { if (!endOp && !/[/.]$/.test(MS.input)) MS.input += '+'; }
    else if (v === 'π') { if (!term.includes('π') && !/[/.]$/.test(MS.input)) MS.input += 'π'; }
    else if (v === '/') { if (term && !term.includes('/') && !term.endsWith('.') && !term.includes('π')) MS.input += '/'; }
    else if (v === '.') { const last = term.split('/').pop(); if (!last.includes('.') && !term.includes('π')) MS.input += (last ? '' : '0') + '.'; }
    else if (!term.includes('π') && MS.input.replace('-', '').length < (pi ? 16 : 9)) MS.input += v;
    el.querySelector('#ms-kpv').innerHTML = maFmt(MS.input); el.querySelector('#ms-val').innerHTML = MS.input ? maFmt(MS.input) : '입력';
  });
}
function maKeypad(on) {
  const el = document.querySelector('.ma-solve'); if (!el) return;
  el.querySelector('.ms-kp').hidden = !on; el.classList.toggle('kp', on);
  el.querySelector('#ms-kpv').innerHTML = maFmt(MS.input);
}
function maHint() {
  const p = MS.list[MS.i], el = document.querySelector('.ma-solve'); if (!p.hint || MS.hints >= p.hint.length) return;
  MS.hints++;
  el.querySelector('.ms-hints').innerHTML = p.hint.slice(0, MS.hints).map((h, i) => `<p><b>힌트 ${i + 1}</b> ${maFmt(h)}</p>`).join('');
  el.querySelector('.ms-hint').textContent = MS.hints >= p.hint.length ? '💡 힌트 끝' : `💡 힌트 ${MS.hints + 1}`;
  el.querySelector('.ms-hint').disabled = MS.hints >= p.hint.length;
}
function maTick() {   // 1초마다: 화면이 보이고 아직 안 끝난 문제만
  if (MS && MS.exam && !MS.over && !document.hidden) return maExamTick();
  if (!MS || MS.done || MS.list[MS.i]?.id === 'free' || document.hidden) return;
  MS.sec++; const t = document.getElementById('ms-tm'); if (!t) return;
  t.textContent = `⏱ ${maClock(MS.sec)} / ${maClock(MS.lim)}`; t.classList.toggle('near', MS.sec >= MS.lim * 0.8 && MS.sec <= MS.lim); t.classList.toggle('over', MS.sec > MS.lim);
  if (MS.sec === MS.lim) { const h = document.querySelector('.ma-solve .ms-hint'); if (h && !h.disabled) { h.classList.add('pulse'); toast('목표 시간이 지났어요. 막히면 힌트를 보세요'); } }
}
setInterval(maTick, 1000);
function maTimeDone(p, ok) {   // 문제가 끝났을 때: 그날 시간 합, 이번 풀이 목록
  const d = maS().days[todayStr()] = maS().days[todayStr()] || { n: 0, ok: 0 }; d.sec = (d.sec || 0) + MS.sec; save();
  (MS.log = MS.log || []).push({ sec: MS.sec, first: MS.secFirst ?? MS.sec, lim: MS.lim, ok, t: maTypeName(p.u, p.t) });
  const t = document.getElementById('ms-tm'); if (t) t.classList.add('stop');
}
function maCheck() {
  const p = MS.list[MS.i], el = document.querySelector('.ma-solve');
  if (MS.exam) return maExamSave();
  if (MS.secFirst == null) MS.secFirst = MS.sec;
  if (p.sv) return maSvGrade(p);
  const right = p.ms ? maChOk(p, MS.pick) : p.ch ? MS.pick === p.a : maSame(MS.input, p.a);
  MS.tries++;
  if (MS.tries === 1) maRecord(p, right);
  else if (right) maRecordRetry(p);
  const res = el.querySelector('.ms-res');
  if (typeof sfx === 'function') sfx(right ? 'ma-yes' : 'ma-no');   // 딩동댕 / 땡
  if (right) {
    MS.done = true; if (MS.tries === 1) MS.res.push(1); else MS.res.push(0); maTimeDone(p, MS.tries === 1);
    el.querySelectorAll('[data-ch]').forEach((b) => b.classList.toggle('right', maChIs(p, +b.dataset.ch)));
    res.innerHTML = `<div class="ms-r ok"><b>⭕ 정답!</b>${MS.tries > 1 ? ' <small>(다시 풀어 맞혔어요)</small>' : ''}</div>`;
    maSolution(res);
  } else if (MS.tries === 1) {
    if (p.ch) el.querySelectorAll('[data-ch]').forEach((b) => b.classList.toggle('wrong', p.ms ? (MS.pick || []).includes(+b.dataset.ch) && !maChIs(p, +b.dataset.ch) : +b.dataset.ch === MS.pick));
    res.innerHTML = `<div class="ms-r no"><b>✗ 아쉬워요.</b> 풀이장을 다시 보며 한 번 더 풀어 볼까요?<div class="ms-rb"><button type="button" id="ms-retry">다시 풀기</button><button type="button" id="ms-show">풀이 보기</button></div></div>`;
    if (!MS.hints) maHint();
    res.querySelector('#ms-retry').onclick = () => { res.innerHTML = ''; MS.pick = null; MS.input = ''; el.querySelectorAll('[data-ch]').forEach((b) => b.classList.remove('on', 'wrong')); const ok = el.querySelector('.ms-ok'); if (ok) ok.disabled = true; const v = el.querySelector('#ms-val'); if (v) v.textContent = '입력'; };
    res.querySelector('#ms-show').onclick = () => { MS.done = true; MS.res.push(0); maTimeDone(p, false); maReveal(p, res); maResShow(res); };
  } else { MS.done = true; MS.res.push(0); maTimeDone(p, false); maReveal(p, res); }
  maResShow(res);
}
// 모두 고르기(ms): a = 정답 번호 배열, 빠짐도 더함도 없어야 정답
const maChIs = (p, i) => (p.ms ? p.a.includes(i) : p.a === i);
const maChOk = (p, pick) => Array.isArray(pick) && pick.length === p.a.length && pick.every((i) => p.a.includes(i));
function maResShow(res) { const r = res && res.querySelector('.ms-r'); if (r) requestAnimationFrame(() => r.scrollIntoView({ block: 'end', behavior: 'smooth' })); }   // 결과 박스가 가려져 있으면 보이게
function maReveal(p, res) {
  const el = document.querySelector('.ma-solve');
  el.querySelectorAll('[data-ch]').forEach((b) => b.classList.toggle('right', maChIs(p, +b.dataset.ch)));
  res.innerHTML = `<div class="ms-r no"><b>정답: ${p.ms ? p.a.map((i) => '①②③④⑤'[i]).join(', ') : p.ch ? '①②③④⑤'[p.a] + ' ' + maFmt(p.ch[p.a]) : maFmt(String(p.a))}</b> <small>오답노트에 넣었어요</small></div>`;
  maSolution(res);
}
/* 서술형: 최종 답은 자동, 풀이 과정은 채점 기준을 보며 스스로 체크 → 만점이면 정답으로 기록 */
const maSvTotal = (p) => (p.rb || []).reduce((s, r) => s + r[1], 0) + (p.ap || 2);
function maSvGrade(p) {
  const el = document.querySelector('.ma-solve'), res = el.querySelector('.ms-res');
  const right = maSame(MS.input, p.a), ap = p.ap || 2, tot = maSvTotal(p);
  MS.done = true; el.querySelector('#ms-ans').disabled = true; el.querySelector('.ms-hint').disabled = true;
  if (typeof sfx === 'function') sfx(right ? 'ma-yes' : 'ma-no');
  res.innerHTML = `<div class="ms-r ${right ? 'ok' : 'no'}"><b>${right ? '⭕ 최종 답이 맞았어요' : `✗ 최종 답: ${maFmt(String(p.a))}`}</b> <small>이제 풀이 과정을 채점해요</small></div>
    <div class="ms-sol"><b>모범 답안</b><ol>${p.sol.map((l) => `<li>${maFmt(l)}</li>`).join('')}</ol></div>
    <div class="ms-rub"><b>✍️ 채점 기준</b> <small>내 풀이장에 있는 것만 체크하세요</small>
      ${(p.rb || []).map(([t, pt], i) => `<label><input type="checkbox" data-rb="${i}"><span>${maFmt(t)}</span><em>${pt}점</em></label>`).join('')}
      <label class="auto"><input type="checkbox" ${right ? 'checked' : ''} disabled><span>최종 답 (자동 채점)</span><em>${ap}점</em></label>
      <div class="ms-rbs"><b id="ms-sc"></b><button type="button" class="ms-next" id="ms-grade">채점 완료</button></div></div>`; maResShow(res);
  const score = () => [...res.querySelectorAll('[data-rb]')].reduce((s, c) => s + (c.checked ? p.rb[+c.dataset.rb][1] : 0), 0) + (right ? ap : 0);
  const show = () => { res.querySelector('#ms-sc').textContent = `${score()} / ${tot}점`; };
  res.querySelectorAll('[data-rb]').forEach((c) => { c.onchange = show; }); show();
  el.querySelector('.ms-act').innerHTML = '';
  res.querySelector('#ms-grade').onclick = () => {
    const sc = score(), ok = sc === tot;
    res.querySelectorAll(".ms-rub input").forEach((c) => { c.disabled = true; });
    maRecord(p, ok);
    if (!p.gen) { const r = maS().q[p.id]; if (r) { r.sc = sc; r.st = tot; save(); } }
    MS.res.push(ok ? 1 : 0); maTimeDone(p, ok);
    res.querySelector('.ms-rbs').innerHTML = `<b>${sc} / ${tot}점</b> ${ok ? '<span class="ok">만점! 🎉</span>' : '<span class="no">오답노트에 넣었어요. 빠진 부분을 채워 다시 써 보세요.</span>'}`;
    maSolution(res, { noSol: true });
  };
  res.scrollIntoView && res.scrollIntoView({ block: 'end', behavior: 'smooth' });
}
function maSolution(res, opt = {}) {
  const p = MS.list[MS.i], el = document.querySelector('.ma-solve'); let n = opt.noSol ? p.sol.length : 1;
  const box = document.createElement('div'); box.className = 'ms-sol' + (opt.noSol ? ' nosol' : '');
  const draw = () => {
    box.innerHTML = `${opt.noSol ? '' : `<b>풀이</b><ol>${p.sol.slice(0, n).map((l) => `<li>${maFmt(l)}</li>`).join('')}</ol>`}
      ${n < p.sol.length ? '<button type="button" class="ms-step">다음 단계 ▸</button>' : ''}
      ${n >= p.sol.length && p.miss ? `<p class="ma-miss"><b>⚠️ 자주 틀리는 곳</b> ${maFmt(p.miss)}</p>` : ''}
      ${n >= p.sol.length && maS().teach && p.tip ? `<p class="ma-tip"><b>👩‍🏫</b> ${maFmt(p.tip)}</p>` : ''}`;
    const s = box.querySelector('.ms-step'); if (s) s.onclick = () => { n++; draw(); };
  };
  draw(); if (box.textContent.trim()) res.appendChild(box);
  const act = el.querySelector('.ms-act'), last = MS.i >= MS.list.length - 1;
  const similar = MA_GEN[p.u] && MA_GEN[p.u][p.t];
  act.innerHTML = `${similar ? '<button type="button" class="ms-sim">🔄 비슷한 문제</button>' : ''}<button type="button" class="ms-next">${last ? '마치기' : '다음 문제 ›'}</button>`;
  act.querySelector('.ms-next').onclick = () => { if (last) maFinish(); else { MS.i++; maShow(); } };
  const sim = act.querySelector('.ms-sim'); if (sim) sim.onclick = () => { MS.list.splice(MS.i + 1, 0, maGen(p.u, p.t)); MS.i++; maShow(); };
  res.scrollIntoView && res.scrollIntoView({ block: 'end', behavior: 'smooth' });
}
function maRecord(p, ok) {
  const m = maS(), t = todayStr();
  const k = maTK(p.u, p.t); m.tm[k] = [...(m.tm[k] || []), ok ? 1 : 0].slice(-6);
  const sec = MS ? MS.secFirst ?? MS.sec : 0; m.tt[k] = [...(m.tt[k] || []), sec].slice(-6);
  const d = m.days[t] = m.days[t] || { n: 0, ok: 0 }; d.n++; if (ok) d.ok++;
  if (!p.gen) {
    const r = m.q[p.id] || { n: 0 };
    const first = !r.n; r.n++; r.ok = ok; r.at = Date.now(); if (first) { r.f = ok; r.s0 = sec; r.t0 = Date.now(); } r.sec = sec; r.lim = maLim(p); r.in = sec <= r.lim ? 1 : 0;
    if (!ok) { r.box = 0; r.due = addDays(t, 1); }
    else if (r.due) { r.box = (r.box || 0) + 1; if (r.box >= 3) { delete r.due; delete r.box; } else r.due = addDays(t, [1, 3, 7][r.box]); }
    m.q[p.id] = r;
  }
  // 밤부(2026-12-28): 처음 맞힌 문제마다 기본 2, 실력·심화 5 · 6일 연속마다 보너스
  if (ok && typeof bamOnce === 'function' && !p.gen) bamOnce('ma:' + p.id, p.lv >= 2 ? BAM_RULE.maHard : BAM_RULE.maBasic);
  if (typeof streakPay === 'function') { const sk = streakPay('ma'); if (sk) setTimeout(() => toast(`🔥 ${streakToday('ma').n}일 연속 학습! 보너스 🎋 ${sk}`, 'good'), 900); }
  save(); maSyncSoon();
  if (!p.gen && p.u) maCheerCheck(p.u);
}
// 격려 팝업(2027-01-02 사용자 요청): 단원(스페셜·예비 문제 빼고, 실력 인정 포함)·학기·학년을 다 푼 때 한 번씩(maS().cheer)
const MA_SEM1 = { 1: 5, 2: 5, 3: 4 };   // 1학기 = 단원 번호 이 수까지(중1 1~5 · 중2 1~5 · 중3 1~4), 나머지는 2학기
function maUnitDone(id) {
  const C = maC(id); if (!C) return false;
  const q = maS().q, adv = maAdv(id);
  return C.problems.every((p) => p.sp || p.rs || (q[p.id] && q[p.id].n) || maExempt(id, p, adv));
}
function maCheerCheck(uid) {
  const m = maS();
  if (!m.cheer) {   // 처음(이 기능 전부터 쓰던 기기): 이미 다 푼 단원·학기·학년은 띄우지 않고 본 것으로 적어 둔다
    m.cheer = {};
    MA_UNITS.forEach((x) => { if (x.ready && maC(x.id) && x.id !== uid && maUnitDone(x.id)) m.cheer['u' + x.id] = 1; });
  }
  const seen = m.cheer, u = MA_UNITS.find((x) => x.id === uid);
  if (!u || seen['u' + uid] || !maUnitDone(uid)) return;
  seen['u' + uid] = 1;
  const gu = MA_UNITS.filter((x) => x.g === u.g), sem = (x) => (x.n <= MA_SEM1[u.g] ? 1 : 2), su = gu.filter((x) => sem(x) === sem(u));
  const all = (list) => list.every((x) => x.ready && maC(x.id) && maUnitDone(x.id));
  let pop = { emo: '📘', title: `${u.n}단원을 마쳤어요!`, body: `「${u.name}」 문제를 다 풀었어요.` };
  if (all(gu) && !seen['g' + u.g]) { seen['g' + u.g] = 1; pop = { emo: '🎓', title: `중${u.g} 과정을 모두 마쳤어요!`, body: '한 학년을 끝까지 해냈어요. 정말 대단해요.' }; }
  else if (all(su) && !seen['s' + u.g + sem(u)]) { seen['s' + u.g + sem(u)] = 1; pop = { emo: '🏅', title: `중${u.g} · ${sem(u)}학기를 마쳤어요!`, body: MA_EXAMS.some((E) => E.g === u.g && E.sem === sem(u)) ? '학기 평가로 실력을 확인해 보세요.' : '한 학기 분량을 다 풀었어요.' }; }
  save();
  setTimeout(() => { if (typeof cheerPop === 'function') cheerPop(pop); }, 1400);
}
// 서버 저장: 문제를 풀면 20초 뒤 한 번(여러 문제를 묶어서), 풀이 화면을 닫을 때·앱을 내릴 때 바로
let maSyncT = 0;
function maSyncSoon(now) { clearTimeout(maSyncT); maSyncT = setTimeout(() => { maSyncT = 0; if (typeof cloudPush === 'function') { try { cloudPush(); } catch (e) { /* 무시 */ } } }, now ? 0 : 20000); }
document.addEventListener('visibilitychange', () => { if (document.hidden && maSyncT) maSyncSoon(true); });
function maRecordRetry(p) { if (p.gen) return; const r = maS().q[p.id]; if (r) { r.ok = true; r.at = Date.now(); save(); } }
function maTimeTable(log) {
  if (!log.length) return '';
  const tot = log.reduce((s, x) => s + x.sec, 0), inT = log.filter((x) => x.first <= x.lim).length;
  return `<div class="ms-time"><p><b>⏱ 풀이 시간 ${maClock(tot)}</b> · 목표 시간 안에 ${inT}/${log.length}문제</p><ol>${log.map((x) => `<li class="${x.first > x.lim ? 'over' : ''}"><span>${esc(x.t)}</span><b>${maClock(x.first)}</b><small>/ ${maClock(x.lim)}</small><em>${x.ok ? '⭕' : '✗'}</em></li>`).join('')}</ol>
    ${log.some((x) => x.first > x.lim) ? '<p class="muted small">빨간 줄은 목표 시간을 넘긴 문제예요. 시간이 오래 걸린 유형은 개념을 한 번 더 보고 「숫자 바꿔 연습」으로 빠르게 손에 익혀요.</p>' : ''}</div>`;
}
function maFinish() {
  const n = MS.res.length, ok = MS.res.filter(Boolean).length, today = MS.today;
  if (today) { const d = maS().days[todayStr()] = maS().days[todayStr()] || { n: 0, ok: 0 }; d.done = true; save(); if (typeof bamOnce === 'function') bamOnce('ma:day:' + todayStr(), 3); }
  if (typeof cloudPush === 'function') { try { cloudPush(); } catch (e) { /* 무시 */ } }
  const el = document.querySelector('.ma-solve');
  if (MS.pad) { maPadSave(MS.list[MS.i]?.id, MS.pad.strokes()); MS.pad.destroy(); MS.pad = null; }
  el.innerHTML = `<div class="ms-end"><div class="ms-endc"><b>${ok === n ? '🎉' : '👏'} ${n}문제 중 ${ok}개를 첫 번에 맞혔어요</b>
    ${today ? '<p>오늘의 15분 완료! 내일도 이어서 풀어요.</p>' : ''}
    ${n - ok ? `<p class="muted">틀린 ${n - ok}문제는 오답노트에 넣었어요. 내일 다시 나와요.</p>` : ''}
    ${maTimeTable(MS.log || [])}
    <button type="button" class="ma-go" id="ms-home">확인</button></div></div>`;
  el.querySelector('#ms-home').onclick = () => maClose();
}

/* ---- 평가(2026-12-28): 중간평가·학기평가·종합평가 ----
   시험처럼: 힌트 없이 모든 문제에 답을 적고(이전·다음·번호로 오가며 고칠 수 있음) 「제출하기」로 한꺼번에 채점.
   문제는 그 범위 단원의 문제 은행에서 매번 새로 뽑는다(단원별 유형 수에 비례, 기본 3 : 실력 5 : 심화 2 정도, 안 푼 문제 먼저). 서술형·스페셜은 빼고, 심화는 시험지처럼 뒤로.
   서술형·단원 통합(2026-12-28 추가): 학교 시험지처럼 선택형·단답형 70점 + 서술형 30점. 단원 통합 고난도(MA_MIX, 범위 안의 것) 2문항은 선택형 끝에, 서술형은 맨 뒤.
   제출하면 선택형은 자동 채점, 서술형은 문제마다 최종 답(자동) + 채점 기준을 스스로 체크 → 결과. 배점 기본 3 · 실력 4 · 심화 5 · 통합 6. 채점 결과는 보통 풀이와 같이 기록(틀린 문제는 오답노트). 기록 maS().ex[평가 id] = [{at, sc, n, ok, sec}] 최근 10번 → 서버 maex.
   학기 구분은 2022 개정 교과서의 흔한 배치(1학기 1~5단원: 수와 연산·변화와 관계, 2학기 6~11단원: 도형과 측정·자료와 가능성). */
const MA_EXAMS = [
  { id: 'g1-1m', g: 1, sem: 1, name: '1학기 중간평가', units: ['m1-01', 'm1-02', 'm1-03'], n: 20, sv: 4, mix: 2, min: 45 },
  { id: 'g1-1f', g: 1, sem: 1, name: '1학기 학기평가', units: ['m1-01', 'm1-02', 'm1-03', 'm1-04', 'm1-05'], n: 25, sv: 4, mix: 2, min: 45 },
  { id: 'g1-2m', g: 1, sem: 2, name: '2학기 중간평가', units: ['m1-06', 'm1-07', 'm1-08'], n: 20, sv: 4, mix: 2, min: 45 },
  { id: 'g1-2f', g: 1, sem: 2, name: '2학기 학기평가', units: ['m1-06', 'm1-07', 'm1-08', 'm1-09', 'm1-10', 'm1-11'], n: 25, sv: 4, mix: 2, min: 45 },
  { id: 'g1-all', g: 1, sem: 0, name: '중1 종합평가', units: ['m1-01', 'm1-02', 'm1-03', 'm1-04', 'm1-05', 'm1-06', 'm1-07', 'm1-08', 'm1-09', 'm1-10', 'm1-11'], n: 30, sv: 5, mix: 2, min: 60 },
];
const MA_EXPT = { 1: 3, 2: 4, 3: 5, mix: 6 };   // 선택형·단답형 배점(합쳐서 70점으로 환산), 서술형은 채점 기준 점수 비율로 30점
const MA_EXLV = [1, 2, 2, 1, 2, 3, 2, 1, 2, 3];   // 기본 3 · 실력 5 · 심화 2
const maExam = (id) => MA_EXAMS.find((E) => E.id === id);
const maExamOk = (E) => E.units.every((u) => (maUnit(u) || {}).ready && maC(u));
const maExamRange = (E) => { const a = maUnit(E.units[0]).n, b = maUnit(E.units[E.units.length - 1]).n; return a === b ? `${a}단원` : `${a}~${b}단원`; };
const maExamHist = (id) => ((maS().ex || {})[id] || []);
function maExamBtn(E, sch) {
  const ok = maExamOk(E), h = maExamHist(E.id), best = h.length ? Math.max(...h.map((x) => x.sc)) : null;
  return `<button type="button" class="ma-exc${sch ? ' sch' : ''}${ok ? '' : ' lock'}${E.sem ? '' : ' all'}" ${ok ? `data-ma="exam:${E.id}"` : 'disabled'}><span class="ic">${E.sem ? '📝' : '🏆'}</span><span class="t"><b>${esc(E.name)}</b><small>${maExamRange(E)} · ${E.n}문제(서술형 ${E.sv || 0}) · ${E.min}분${ok ? '' : ' · 단원 준비 중'}</small></span>${best != null ? `<em>${best}점<small>${h.length}회</small></em>` : ok ? '<em class="new">도전</em>' : '🔒'}</button>`;
}
function maExamPick(E) {
  const q = maS().q, out = [];
  const fresh = (c) => { const a1 = c.filter((p) => !q[p.id]), a2 = c.filter((p) => !(q[p.id] && q[p.id].ok)); return a1.length ? a1 : a2.length ? a2 : c; };
  const mixes = fresh(shuffle((typeof MA_MIX !== 'undefined' ? MA_MIX : []).filter((p) => p.mix.every((u) => E.units.includes(u)))))
    .sort((a, b) => (E.sem ? 0 : (b.mix.some((u) => maUnit(u).n > 5) && b.mix.some((u) => maUnit(u).n <= 5)) - (a.mix.some((u) => maUnit(u).n > 5) && a.mix.some((u) => maUnit(u).n <= 5)))).slice(0, E.mix || 0).map((p) => ({ ...p }));
  const svs = [], us = shuffle([...E.units]);   // 서술형: 단원을 돌아가며 하나씩
  for (let k = 0; svs.length < (E.sv || 0) && k < us.length * 4; k++) { const u = us[k % us.length], c = fresh(maC(u).problems.filter((p) => p.sv && !p.sp && !svs.some((x) => x.id === p.id)).map((p) => ({ ...p, u }))); if (c.length) svs.push(shuffle(c)[0]); }
  const nObj = E.n - mixes.length - svs.length;
  const tw = E.units.map((u) => maC(u).types.length), T = tw.reduce((a, b) => a + b, 0);
  const raw = tw.map((w) => (nObj * w) / T), qs = raw.map(Math.floor);
  raw.map((x, i) => [x - qs[i], i]).sort((a, b) => b[0] - a[0]).slice(0, nObj - qs.reduce((a, b) => a + b, 0)).forEach(([, i]) => qs[i]++);
  E.units.forEach((u, k) => {
    const ps = shuffle(maC(u).problems.filter((p) => !p.sv && !p.sp && !p.rs).map((p) => ({ ...p, u }))), types = shuffle(maC(u).types.map((t) => t[0])), used = new Set();
    for (let i = 0; i < qs[k]; i++) {
      const t = types[i % types.length], lv = MA_EXLV[out.length % MA_EXLV.length];
      const cand = (f) => ps.filter((p) => !used.has(p.id) && f(p));
      let c = cand((p) => p.t === t && p.lv === lv); if (!c.length) c = cand((p) => p.t === t); if (!c.length) c = cand((p) => p.lv === lv); if (!c.length) c = cand(() => true);
      if (!c.length) break;
      const p = fresh(c)[0];
      used.add(p.id); out.push(p);
    }
  });
  return [...out.sort((a, b) => (a.lv === 3) - (b.lv === 3) || E.units.indexOf(a.u) - E.units.indexOf(b.u) || a.lv - b.lv), ...mixes, ...svs];
}
async function maExamStart(id) {
  const E = maExam(id); if (!E || !maExamOk(E)) return;
  const h = maExamHist(id);
  if (!(await askConfirm(`${E.name} (${maExamRange(E)})\n\n${E.n}문제 · ${E.min}분 · 100점 만점\n선택형·단답형 ${E.n - (E.sv || 0)}문제(70점, 단원 통합 고난도 ${E.mix || 0}문제 포함) + 서술형 ${E.sv || 0}문제(30점)\n힌트 없이 모두 푼 뒤 「제출하기」를 누르면 채점해요. 서술형은 풀이장에 풀이를 쓰고 최종 답을 적은 뒤, 제출하고 채점 기준을 보며 스스로 채점해요.\n이전·다음·번호로 오가며 답을 고칠 수 있어요.${h.length ? `\n\n지난 기록: ${h.slice(-3).map((x) => x.sc + '점').join(' → ')}` : ''}`, { ok: '시작하기', no: '취소' }))) return;
  const list = maExamPick(E);
  maSolve(list, { title: E.name, exam: E, ans: [], esec: [], left: E.min * 60, used: 0, back: () => go('roadmap') });
}
function maExamNavHTML() {
  const n = MS.ans.filter((a) => a != null).length, all = n === MS.list.length;
  return `<div class="ms-exnav"><span class="ms-exhd">답한 문제 <b>${n}</b> / ${MS.list.length}<i></i>답을 적은 번호</span>${MS.list.map((_, i) => `<button type="button" data-ex="${i}" class="${i === MS.i ? 'cur' : ''}${MS.ans[i] != null ? ' on' : ''}">${i + 1}</button>`).join('')}<button type="button" class="ms-exsum${all ? ' all' : ''}" data-exsub>제출하기</button></div>`;   // 어느 문제에서든 제출(2026-12-28)
}
function maExamWire(el, p) {
  const a = MS.ans[MS.i];   // 전에 적은 답 되살리기
  if (a != null) {
    if (p.ch) { MS.pick = Array.isArray(a) ? [...a] : a; el.querySelectorAll('[data-ch]').forEach((b) => b.classList.toggle('on', Array.isArray(a) ? a.includes(+b.dataset.ch) : +b.dataset.ch === a)); }
    else { MS.input = a; const v = el.querySelector('#ms-val'); if (v) v.innerHTML = maFmt(a); }
  }
  const go2 = (i) => { if (i < 0 || i >= MS.list.length) return; MS.i = i; maShow(); };
  el.querySelector('.ms-prev').onclick = () => go2(MS.i - 1);
  el.querySelector('.ms-next').onclick = () => (MS.i >= MS.list.length - 1 ? maExamSubmit() : go2(MS.i + 1));
  el.querySelectorAll('[data-ex]').forEach((b) => { b.onclick = () => go2(+b.dataset.ex); });
  const sb = el.querySelector('[data-exsub]'); if (sb) sb.onclick = () => maExamSubmit();
}
function maExamSave() {
  const p = MS.list[MS.i], el = document.querySelector('.ma-solve');
  const v = p.ch ? (p.ms ? (MS.pick && MS.pick.length ? [...MS.pick].sort() : null) : MS.pick) : (maVal(MS.input) != null ? MS.input : null);
  MS.ans[MS.i] = v;
  const b = el && el.querySelector(`[data-ex="${MS.i}"]`); if (b) b.classList.toggle('on', v != null);
  const n = MS.ans.filter((x) => x != null).length, hd = el && el.querySelector('.ms-exhd b'), sb = el && el.querySelector('[data-exsub]');
  if (hd) hd.textContent = n; if (sb) sb.classList.toggle('all', n === MS.list.length);
  if (n === MS.list.length && !MS.allTold) { MS.allTold = 1; setTimeout(() => toast('모든 문제에 답했어요 · 「제출하기」를 누르면 채점해요', 'good'), 700); }
  if (!p.ch && v != null) toast('답을 적었어요', 'good');
}
function maExamTick() {
  MS.left--; MS.used++; MS.esec[MS.i] = (MS.esec[MS.i] || 0) + 1;
  const t = document.getElementById('ms-tm'); if (t) { t.textContent = `⏱ ${maClock(Math.max(0, MS.left))}`; t.classList.toggle('near', MS.left <= 300 && MS.left > 0); t.classList.toggle('over', MS.left <= 0); }
  if (MS.left === 300) toast('5분 남았어요');
  if (MS.left <= 0) { toast('시간이 끝나 제출했어요'); maExamSubmit(true); }
}
async function maExamSubmit(auto) {
  if (!MS || !MS.exam || MS.over) return;
  const left = MS.list.filter((_, i) => MS.ans[i] == null).length;
  if (!auto && !(await askConfirm(left ? `아직 답을 적지 않은 문제가 ${left}개 있어요.\n그래도 제출할까요?` : '제출하고 채점할까요?', { ok: '제출하기', no: '더 풀기' }))) return;
  if (!MS || MS.over) return;
  MS.over = true;
  if (MS.pad) { maPadSave(MS.list[MS.i]?.id, MS.pad.strokes()); MS.pad.destroy(); MS.pad = null; }
  const E = MS.exam; let pts = 0, tot = 0;
  MS.rs = MS.list.map((p, i) => {
    const a = MS.ans[i], right = a == null ? false : p.ms ? maChOk(p, a) : p.ch ? a === p.a : maSame(a, p.a);
    if (p.sv) return right;   // 서술형: 최종 답만 여기서, 나머지는 채점 화면에서
    const w = p.mix ? MA_EXPT.mix : MA_EXPT[p.lv] || 4;
    tot += w; if (right) pts += w;
    MS.secFirst = MS.esec[i] || 0; MS.sec = MS.secFirst; maRecord(p, right);
    return right;
  });
  MS.obj = { pts, tot };
  if (MS.list.some((p) => p.sv)) return maExamSvPage();
  maExamResult();
}
// 서술형 채점(제출 뒤): 문제마다 내 최종 답(자동) + 채점 기준 체크
function maExamSvPage() {
  const el = document.querySelector('.ma-solve'); el.className = 'ma-solve'; document.body.classList.remove('ma-rot');
  const items = MS.list.map((p, i) => [p, i]).filter(([p]) => p.sv);
  el.innerHTML = `<div class="ms-top"><b>서술형 채점 · ${esc(MS.exam.name)}</b><span></span></div>
    <div class="ms-end ma-exr ex-svg"><div class="ms-endc">
      <p class="muted small">선택형·단답형은 채점했어요. 서술형 ${items.length}문제는 모범 답안과 채점 기준을 보며 <b>내 풀이장에 있는 것만</b> 체크하세요. 풀이장은 이 기기에 남아 있어요.</p>
      ${items.map(([p, i]) => { const right = MS.rs[i], ap = p.ap || 2; return `<div class="ex-sv" data-i="${i}"><p class="q"><b>${i + 1}.</b> ${maFmt(p.q)}</p>${maFig(p.fig)}
        <p class="${right ? 'ok' : 'no'}">내 최종 답: <b>${MS.ans[i] == null ? '(안 적음)' : maFmt(String(MS.ans[i]))}</b> ${right ? '⭕' : `✗ · 정답 ${maFmt(String(p.a))}`}</p>
        <div class="ms-sol"><b>모범 답안</b><ol>${p.sol.map((l) => `<li>${maFmt(l)}</li>`).join('')}</ol></div>
        <div class="ms-rub">${(p.rb || []).map(([t, pt], k) => `<label><input type="checkbox" data-rb="${k}"><span>${maFmt(t)}</span><em>${pt}점</em></label>`).join('')}
          <label class="auto"><input type="checkbox" ${right ? 'checked' : ''} disabled><span>최종 답 (자동 채점)</span><em>${ap}점</em></label><p class="ex-svs"></p></div></div>`; }).join('')}
      <button type="button" class="ma-go" id="ex-svdone">채점 완료 · 결과 보기</button></div></div>`;
  const score = (box) => { const p = MS.list[+box.dataset.i]; return [...box.querySelectorAll('[data-rb]')].reduce((s, c) => s + (c.checked ? p.rb[+c.dataset.rb][1] : 0), 0) + (MS.rs[+box.dataset.i] ? p.ap || 2 : 0); };
  const show = () => el.querySelectorAll('.ex-sv').forEach((b) => { b.querySelector('.ex-svs').textContent = `${score(b)} / ${maSvTotal(MS.list[+b.dataset.i])}점`; });
  el.querySelectorAll('[data-rb]').forEach((c) => { c.onchange = show; }); show();
  el.querySelector('#ex-svdone').onclick = () => {
    let r = 0;
    el.querySelectorAll('.ex-sv').forEach((b) => {
      const i = +b.dataset.i, p = MS.list[i], sc = score(b), st = maSvTotal(p), full = sc === st;
      r += sc / st; MS.rs[i] = full;
      MS.secFirst = MS.esec[i] || 0; MS.sec = MS.secFirst; maRecord(p, full);
      const q = maS().q[p.id]; if (q) { q.sc = sc; q.st = st; }
    });
    MS.svr = r / items.length; save();
    maExamResult();
  };
}
function maExamResult() {
  const E = MS.exam, by = {}, rs = MS.rs, mixOk = [0, 0];
  MS.list.forEach((p, i) => { if (p.mix) { mixOk[1]++; if (rs[i]) mixOk[0]++; return; } const b = by[p.u] = by[p.u] || { n: 0, ok: 0 }; b.n++; if (rs[i]) b.ok++; });
  const hasSv = MS.svr != null, objSc = MS.obj.tot ? MS.obj.pts / MS.obj.tot : 0;
  const sc = Math.round(hasSv ? 70 * objSc + 30 * MS.svr : 100 * objSc), ok = rs.filter(Boolean).length, n = rs.length;
  const m = maS(), h = (m.ex = m.ex || {})[E.id] = m.ex[E.id] || [];
  const prev = h.length ? Math.max(...h.map((x) => x.sc)) : null;
  h.push({ at: Date.now(), sc, n, ok, sec: MS.used }); if (h.length > 10) h.splice(0, h.length - 10);
  const d = m.days[todayStr()] = m.days[todayStr()] || { n: 0, ok: 0 }; d.sec = (d.sec || 0) + MS.used;
  save(); maSyncSoon(true);
  if (typeof sfx === 'function') sfx(sc >= 60 ? 'ma-yes' : 'ma-no');
  if (sc >= 80 && typeof bamOnce === 'function') bamOnce(`ma:ex:${E.id}:${todayStr()}`, 5);
  const wrong = MS.list.filter((_, i) => !rs[i]);
  const msg = sc >= 90 ? '아주 잘했어요! 이 범위는 자신 있게 넘어가도 돼요 🎉' : sc >= 70 ? '좋아요. 아래에서 정답률이 낮은 단원만 다시 보면 돼요.' : sc >= 50 ? '절반은 넘었어요. 정답률이 낮은 단원의 개념부터 다시 봐요.' : '개념을 다시 보고 단원별 문제부터 차근차근 풀어 봐요.';
  const el = document.querySelector('.ma-solve'); el.className = 'ma-solve'; document.body.classList.remove('ma-rot');
  el.innerHTML = `<div class="ms-top"><button type="button" class="ms-x" aria-label="닫기">←</button><b>${esc(E.name)} 결과</b><span></span></div>
    <div class="ms-end ma-exr"><div class="ms-endc">
      <small>${esc(E.name)} · ${maExamRange(E)}</small>
      <div class="ex-sc">${sc}<i>점</i></div>
      <p>${n}문제 중 ${ok}개 정답 · 걸린 시간 ${maClock(MS.used)}${prev != null ? ` · ${sc > prev ? `최고 기록 ${prev}점 → <b class="up">${sc}점</b>` : `최고 ${prev}점`}` : ''}</p>
      <p class="muted">${msg}</p>
      ${hasSv ? `<p class="small">선택형·단답형 <b>${Math.round(70 * objSc)}</b> / 70점 · 서술형 <b>${Math.round(30 * MS.svr)}</b> / 30점</p>` : ''}
      <table class="ma-tbl ex-by"><thead><tr><th>단원</th><th>맞힌 문제</th><th>정답률</th></tr></thead><tbody>${E.units.filter((u) => by[u]).map((u) => { const b = by[u], r = Math.round((100 * b.ok) / b.n); return `<tr class="${r < 60 ? 'low' : ''}"><td>${maUnit(u).n}. ${esc(maUnit(u).name)}</td><td>${b.ok} / ${b.n}</td><td>${r}%</td></tr>`; }).join('')}${mixOk[1] ? `<tr class="${mixOk[0] < mixOk[1] ? 'low' : ''}"><td>🔗 단원 통합</td><td>${mixOk[0]} / ${mixOk[1]}</td><td>${Math.round((100 * mixOk[0]) / mixOk[1])}%</td></tr>` : ''}</tbody></table>
      <div class="ex-grid">${rs.map((r, i) => `<span class="${r ? 'o' : 'x'}${MS.list[i].sv ? ' sv' : ''}" title="${MS.list[i].sv ? '서술형' : ''}">${i + 1}</span>`).join('')}</div>
      ${wrong.length ? `<p class="muted small">틀린 ${wrong.length}문제(서술형은 만점이 아닌 것)는 오답노트에 넣었어요.</p><button type="button" class="ma-go" id="ex-redo">틀린 문제 풀이 보며 다시 풀기</button>` : ''}
      <button type="button" class="ma-sub" id="ex-done">확인</button></div></div>`;
  const done = () => maClose(() => go('roadmap'));
  el.querySelector('.ms-x').onclick = done; el.querySelector('#ex-done').onclick = done;
  const rd = el.querySelector('#ex-redo'); if (rd) rd.onclick = () => maSolve(wrong.map((p) => ({ ...p })), { title: `${E.name} 오답`, back: () => go('roadmap') });
}

/* ---- ○× 빠른 점검(2026-12-28) ----
   단원의 개념 문장(MA_OX) 10개(중1 전체는 15개)를 섞어 ○/× 로 답한다. 누르면 바로 맞음·틀림과 까닭, 「다음」.
   끝나면 점수와 틀린 문장, 그 개념으로 가는 버튼. 문제 기록(q)과 따로: maS().ox[단원 또는 'all'] = [{at, ok, n, sec}] 최근 5번 → 서버 maox. */
let MOX = null;
function renderMaOX(u) {
  ++viewToken; hideTip(); session = null; maNav();
  const units = u === 'all' ? MA_UNITS.filter((x) => x.g === 1 && x.ready && MA_OX[x.id]).map((x) => x.id) : [u];
  let pool = units.flatMap((id) => (MA_OX[id] || []).map((x) => ({ u: id, c: x[0], a: x[1], s: x[2], why: x[3] })));
  if (u === 'all') { const by = units.map((id) => shuffle(pool.filter((x) => x.u === id))); pool = []; for (let k = 0; pool.length < 15 && k < 20; k++) by.forEach((L) => { if (L[k] && pool.length < 15) pool.push(L[k]); }); pool = shuffle(pool); }
  else pool = shuffle(pool).slice(0, 10);
  MOX = { u, list: pool, i: 0, res: [], t0: Date.now(), tk: viewToken };
  maOXShow();
}
function maOXShow() {
  const M = MOX, x = M.list[M.i], U = maUnit(x.u);
  app.innerHTML = `<section class="ma-ox"><div class="ox-top"><button type="button" class="back-btn" id="ox-x" aria-label="그만하기">←</button><b>⚡ ○× 빠른 점검${M.u === 'all' ? ' · 중1 전체' : ` · ${U.n}단원`}</b><span>${M.i + 1} / ${M.list.length}</span></div>
    <div class="ox-bar"><i style="width:${(M.i / M.list.length) * 100}%"></i></div>
    <div class="ox-card"><small>${M.u === 'all' ? `${U.n}단원 · ` : ''}${esc((maC(x.u).concepts.find((c) => c.id === x.c) || {}).title || '')}</small><p>${maFmt(x.s)}</p></div>
    <div class="ox-btns"><button type="button" class="o" data-ox="1">○<small>맞다</small></button><button type="button" class="x" data-ox="0">×<small>틀리다</small></button></div>
    <div class="ox-fb" id="ox-fb"></div></section>`;
  app.querySelector('#ox-x').onclick = () => { MOX = null; M.u === 'all' ? go('roadmap') : renderMaUnit(M.u); };
  app.querySelectorAll('[data-ox]').forEach((b) => { b.onclick = () => {
    if (M.res.length > M.i) return;
    const pick = +b.dataset.ox, ok = pick === x.a; M.res.push(ok);
    if (typeof sfx === 'function') sfx(ok ? 'ma-yes' : 'ma-no');
    app.querySelectorAll('[data-ox]').forEach((y) => { y.disabled = true; y.classList.toggle('pick', y === b); y.classList.toggle('ans', +y.dataset.ox === x.a); });
    const last = M.i >= M.list.length - 1;
    app.querySelector('#ox-fb').innerHTML = `<div class="ms-r ${ok ? 'ok' : 'no'}"><b>${ok ? '⭕ 정답!' : `✗ 정답은 ${x.a ? '○' : '×'}`}</b><p>${maFmt(x.why)}</p></div><button type="button" class="ma-go" id="ox-next">${last ? '결과 보기' : '다음 ›'}</button>`;
    app.querySelector('#ox-next').onclick = () => { if (last) maOXEnd(); else { M.i++; maOXShow(); } };
  }; });
}
function maOXEnd() {
  const M = MOX, n = M.list.length, ok = M.res.filter(Boolean).length, sec = Math.round((Date.now() - M.t0) / 1000);
  const m = maS(), h = (m.ox = m.ox || {})[M.u] = m.ox[M.u] || []; h.push({ at: Date.now(), ok, n, sec }); if (h.length > 5) h.splice(0, h.length - 5);
  save(); if (typeof maSyncSoon === 'function') maSyncSoon();
  if (ok === n && typeof bamOnce === 'function') bamOnce(`ma:ox:${M.u}:${todayStr()}`, 2);
  const wrong = M.list.filter((_, i) => !M.res[i]);
  const cs = []; wrong.forEach((x) => { if (!cs.some((c) => c.u === x.u && c.c === x.c)) cs.push(x); });
  app.innerHTML = `<section class="ma-ox end"><div class="ox-top"><button type="button" class="back-btn" id="ox-x" aria-label="닫기">←</button><b>⚡ ○× 빠른 점검 결과</b><span></span></div>
    <div class="ox-score"><b>${ok}</b> / ${n}<small>걸린 시간 ${maClock(sec)}</small></div>
    <p class="muted">${ok === n ? '개념이 탄탄해요! 🎉 문제 풀이로 넘어가요.' : ok >= n * 0.7 ? '거의 다 알고 있어요. 틀린 문장의 개념만 한 번 더 봐요.' : '헷갈리는 개념이 있어요. 아래 개념부터 다시 읽고 풀어 봐요.'}</p>
    ${wrong.length ? `<h3>✗ 틀린 문장</h3><ul class="ox-wrong">${wrong.map((x) => `<li><span class="${x.a ? 'o' : 'x'}">${x.a ? '○' : '×'}<small>정답</small></span><div><p>${maFmt(x.s)}</p><small>${maFmt(x.why)}</small></div></li>`).join('')}</ul>
      <h3>📘 다시 볼 개념</h3><div class="ma-clist">${cs.map((x) => `<button type="button" data-ma="concept:${x.u}:${x.c}"><span>${maUnit(x.u).n}</span>${esc((maC(x.u).concepts.find((c) => c.id === x.c) || {}).title || '')}</button>`).join('')}</div>` : ''}
    <button type="button" class="ma-go" data-ma="ox:${M.u}">⚡ 다시 점검하기</button>
    <button type="button" class="ma-sub" id="ox-done">${M.u === 'all' ? '단원 목록으로' : '단원으로 돌아가기'}</button></section>`;
  const back = () => (M.u === 'all' ? go('roadmap') : renderMaUnit(M.u));
  app.querySelector('#ox-x').onclick = back; app.querySelector('#ox-done').onclick = back;
  MOX = null;
}

/* ---- 풀이장 연습(문제 없이) ---- */
function maPadFree() {
  document.querySelector('.ma-solve')?.remove();
  const el = document.createElement('div'); el.className = 'ma-solve free'; document.body.appendChild(el); document.body.classList.add('ma-solving');
  el.innerHTML = `<div class="ms-top"><button type="button" class="ms-x" aria-label="닫기">←</button><b>풀이장 연습</b><span></span><button type="button" class="ms-rot" aria-label="가로 보기">⟳ 가로</button></div>
    <div class="ms-body"><section class="ms-q"><div class="ms-text small">✍️ 써 보세요: <b>2)60 → 2)30 → 3)15 → 5</b><br><span class="muted small">⋯ 에서 펜 끝 띄우기 정도와 종이를 바꿀 수 있어요. 🔍 확대 쓰기: 아래 큰 칸에 크게 쓰면 위 종이에 작게 들어가요.</span></div></section><section class="ms-pad"></section></div>`;
  const pad = maPad(el.querySelector('.ms-pad'), { strokes: (maPads()['free'] || {}).s || [] });
  MS = { pad, list: [{ id: 'free' }], i: 0, back: () => go('home') };
  maRotWire(el, () => pad);
  el.querySelector('.ms-x').onclick = () => { try { localStorage.setItem('ma-pads', JSON.stringify({ ...maPads(), free: { s: pad.strokes(), at: Date.now() } })); } catch (e) { /* 무시 */ } pad.destroy(); MS = null; el.remove(); document.body.classList.remove('ma-solving', 'ma-rot'); go('home'); };
}
