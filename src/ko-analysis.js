/* 한국사 '분석' 탭 — 푼 문제·정답·정답률을 오늘/7일/월/연도/급수/시대/분야/시간대로 본다.
   기록: S.ko.days[YYYY-MM-DD] = { n 푼 횟수, ok 정답 횟수, f 첫 시도 수, fo 첫 시도 정답 수, bam 얻은 밤부, hint 힌트 수, m 미션 수, mp 만점 미션 수,
            lv:{급수:[n,ok]}, era:{시대:[n,ok]}, sys:{분야:[n,ok]}, h:{시:[n,ok]} }.  (이 탭을 넣은 날부터 쌓인다. 그 전 기록은 문제별 누적만 있다.)
   서버 state.kodays(날짜별 합계: 분석·공부 알림이 읽음) + state.kodd(기기별 몫).
   기기별로 합치기(2026-12-28): 예전엔 같은 날짜에 두 기기 기록이 있으면 「더 많이 푼 쪽」만 남겨, 두 기기를 열어 둔 채 번갈아 풀면 한쪽 몫이 빠졌다.
   이제 S.ko.dd[날짜][기기 id] = 그 기기에서 푼 몫, S.ko.days[날짜] = 기기 몫의 합. 합칠 때 기기마다 더 많이 푼 쪽을 살리고 다시 더한다.
   기기 id 는 localStorage 'ko-dev'. 이 고침 전에 쌓인 날짜 합계는 'old' 몫으로 옮긴다(그 몫은 예전처럼 큰 쪽). */
const koDays = () => { S.ko = S.ko || { q: {} }; return (S.ko.days = S.ko.days || {}); };
const koDD = () => { S.ko = S.ko || { q: {} }; return (S.ko.dd = S.ko.dd || {}); };
let koDevId = null;
function koDev() {
  if (koDevId) return koDevId;
  try { koDevId = localStorage.getItem('ko-dev'); if (!koDevId) { koDevId = 'd' + Math.random().toString(36).slice(2, 9); localStorage.setItem('ko-dev', koDevId); } } catch (e) { koDevId = koDevId || 'd' + Math.random().toString(36).slice(2, 9); }
  return koDevId;
}
const koDayNew = () => ({ n: 0, ok: 0, f: 0, fo: 0, bam: 0, hint: 0, m: 0, mp: 0, lv: {}, era: {}, sys: {}, h: {} });
function koDayParts(key) {   // 그날의 기기별 몫(없으면 예전 합계를 'old' 로 옮김)
  const dd = koDD(), d = koDays();
  if (!dd[key]) dd[key] = d[key] && d[key].n ? { old: d[key] } : {};
  return dd[key];
}
function koDayTotal(key) { const P = koDD()[key]; if (!P) return; const t = kaSum(Object.values(P)), d = koDays(); if (t.n || d[key]) d[key] = t; }
function koDayMine(key) { const P = koDayParts(key), me = koDev(); return (P[me] = P[me] || koDayNew()); }
function koLog(Q, ok, first, gain, secs, over) {
  if (!Q) return;
  const key = todayStr(), firstOfDay = !(koDays()[key] && koDays()[key].n), e = koDayMine(key);
  const add = (o, k) => { if (!k && k !== 0) return; const a = (o[k] = o[k] || [0, 0]); a[0]++; if (ok) a[1]++; };
  e.n++; if (ok) e.ok++; if (first) { e.f++; if (ok) e.fo++; }
  e.bam = (e.bam || 0) + (gain || 0);
  if (secs != null && secs >= 0) { const sc = Math.min(secs, 600); e.tt = (e.tt || 0) + sc; e.tn = (e.tn || 0) + 1; if (over) e.ot = (e.ot || 0) + 1; if (ok) { e.ct = (e.ct || 0) + sc; e.cn = (e.cn || 0) + 1; } else { e.wt = (e.wt || 0) + sc; e.wn = (e.wn || 0) + 1; } if (Q.level) { e.lvt = e.lvt || {}; const a = (e.lvt[Q.level] = e.lvt[Q.level] || [0, 0]); a[0] += sc; a[1]++; } }
  if (firstOfDay && typeof streakPay === 'function') { const sp = streakPay('ko'); if (sp) { e.bam += sp; setTimeout(() => toast(`🔥 ${streakToday('ko').n}일 연속 학습! 보너스 ${sp}${BAM.name}`, 'good'), 600); } }
  add(e.lv, Q.level); add(e.era, Q.era); add(e.sys, Q.system); add(e.h, new Date().getHours());
  koDayTotal(key);
}
function koLogExtra(f, v) { const key = todayStr(), e = koDayMine(key); e[f] = (e[f] || 0) + v; koDayTotal(key); }
function koMergeDays(remote, remoteDD) {
  const d = koDays(), dd = koDD(); let ch = false;
  if (remoteDD && typeof remoteDD === 'object') Object.entries(remoteDD).forEach(([k, parts]) => {
    if (!parts || typeof parts !== 'object') return;
    let c = false;
    Object.entries(parts).forEach(([dev, r]) => { if (!r || typeof r.n !== 'number') return; const P = koDayParts(k), m = P[dev]; if (!m || (m.n || 0) < r.n || ((m.n || 0) === r.n && (m.bam || 0) < (r.bam || 0))) { P[dev] = r; c = true; } });
    if (c) { koDayTotal(k); ch = true; }
  });
  if (remote && typeof remote === 'object') Object.entries(remote).forEach(([k, r]) => {   // 기기별 몫이 없는 날(예전 기록·아직 안 고친 기기): 예전처럼 큰 쪽
    if (!r || typeof r.n !== 'number' || (remoteDD && remoteDD[k])) return;
    if (!d[k] || (d[k].n || 0) < r.n) { dd[k] = { old: r }; d[k] = r; ch = true; }
  });
  return ch;
}

// ---------- 화면 ----------
let kaP = 'week', kaM = 'n', kaDim = 'lv', kaSel = {}, kaHeat = '';
const KA_WD = ['일', '월', '화', '수', '목', '금', '토'];
const kaEmpty = () => ({ ct: 0, cn: 0, wt: 0, wn: 0, tt: 0, tn: 0, ot: 0, lvt: {}, n: 0, ok: 0, f: 0, fo: 0, bam: 0, hint: 0, m: 0, mp: 0, lv: {}, era: {}, sys: {}, h: {} });
function kaSum(list) {
  const t = kaEmpty();
  list.forEach((e) => { if (!e) return;
    ['n', 'ok', 'f', 'fo', 'bam', 'hint', 'm', 'mp', 'tt', 'tn', 'ot', 'ct', 'cn', 'wt', 'wn'].forEach((f) => { t[f] += e[f] || 0; });
    Object.entries(e.lvt || {}).forEach(([k, v]) => { const a = (t.lvt[k] = t.lvt[k] || [0, 0]); a[0] += v[0]; a[1] += v[1]; });
    ['lv', 'era', 'sys', 'h'].forEach((g) => Object.entries(e[g] || {}).forEach(([k, v]) => { const a = (t[g][k] = t[g][k] || [0, 0]); a[0] += v[0]; a[1] += v[1]; }));
  });
  return t;
}
const kaPct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const kaTone = (p) => (p == null ? 'na' : p >= 80 ? 'hi' : p >= 60 ? 'mid' : 'lo');
const kaDate = (s) => { const d = new Date(s + 'T00:00:00'); return `${d.getMonth() + 1}/${d.getDate()}(${KA_WD[d.getDay()]})`; };
function kaBuckets() {
  const D = koDays(), t = todayStr();
  if (kaP === 'today') {
    const e = D[t] || kaEmpty();
    return Array.from({ length: 24 }, (_, h) => { const v = (e.h || {})[h] || [0, 0]; return { label: String(h), full: `${h}시`, a: { ...kaEmpty(), n: v[0], ok: v[1] } }; });
  }
  if (kaP === 'week') return Array.from({ length: 7 }, (_, i) => { const k = addDays(t, i - 6); return { label: KA_WD[new Date(k + 'T00:00:00').getDay()], sub: k.slice(8), full: kaDate(k), key: k, a: kaSum([D[k]]) }; });
  const keys = Object.keys(D);
  if (kaP === 'month') {
    const now = new Date(); const out = [];
    for (let i = 11; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); const pre = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; out.push({ label: `${d.getMonth() + 1}월`, sub: d.getMonth() === 0 || i === 11 ? String(d.getFullYear()).slice(2) : '', full: `${d.getFullYear()}년 ${d.getMonth() + 1}월`, a: kaSum(keys.filter((k) => k.startsWith(pre)).map((k) => D[k])) }); }
    return out;
  }
  const y1 = new Date().getFullYear(), y0 = Math.min(y1, ...keys.map((k) => +k.slice(0, 4)), y1 - 2);
  return Array.from({ length: y1 - y0 + 1 }, (_, i) => { const y = y0 + i; return { label: `${y}`, full: `${y}년`, a: kaSum(keys.filter((k) => k.startsWith(y + '-')).map((k) => D[k])) }; });
}
function kaQAgg() {   // 전체: 문제별 누적(이 탭 이전 기록 포함)에서 계산 — 문제 단위
  const q = (S.ko && S.ko.q) || {}, a = kaEmpty();
  Object.entries(q).forEach(([id, r]) => { const Q = koById(id); if (!Q || !(r.tries > 0)) return;
    // 정답·오답은 처음 풀었을 때 기준(2026-12-31: 지금 상태 r.ok 로 세면 다시 풀어 맞힌 문제까지 정답이 되어 164/166 = 99% 처럼 부풀었다)
    a.n++; if (r.firstOk) a.ok++; a.f++; if (r.firstOk) a.fo++;
    if (!r.firstOk && r.ok) a.re = (a.re || 0) + 1; if (!r.ok) a.left = (a.left || 0) + 1;
    const put = (g, k) => { if (k == null) return; const x = (a[g][k] = a[g][k] || [0, 0]); x[0]++; if (r.firstOk) x[1]++; };
    put('lv', Q.level); put('era', Q.era); put('sys', Q.system); });
  return a;
}
// 그래프 가로 = 실제 카드 안쪽 폭(px). 예전엔 340 고정이라 PC 처럼 넓은 화면에서 글자까지 2배로 커졌다(2026-12-29 고침)
const kaW = () => { const a = document.getElementById('app'); const w = a && a.clientWidth ? a.clientWidth - 58 : 340; return Math.max(300, Math.min(760, Math.round(w))); };
function kaBarsSvg(bs, sel) {
  const W = kaW(), H = 176, L = 30, R = 8, T = 16, Bt = 34, cw = (W - L - R) / bs.length, bw = Math.max(3, Math.min(26, cw * 0.62));
  const avgT = (a) => (a.tn ? Math.round(a.tt / a.tn) : null);
  const val = (b) => (kaM === 'time' ? avgT(b.a) : kaM === 'rate' ? kaPct(b.a.ok, b.a.n) : kaM === 'first' ? kaPct(b.a.fo, b.a.f) : kaM === 'bam' ? b.a.bam : b.a.n);
  const isPct = kaM === 'rate' || kaM === 'first';
  let mx = isPct ? 100 : kaM === 'time' ? Math.max(30, ...bs.map((b) => avgT(b.a) || 0)) : Math.max(5, ...bs.map((b) => b.a.n), ...(kaM === 'bam' ? bs.map((b) => b.a.bam) : [0]));
  mx = isPct ? 100 : Math.ceil(mx / (kaM === 'time' ? 10 : 5)) * (kaM === 'time' ? 10 : 5);
  const y = (v) => T + (H - T - Bt) * (1 - v / mx), x = (i) => L + cw * i + cw / 2;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="ka-svg" role="img" aria-label="추이 그래프">`;
  [0, 0.5, 1].forEach((f) => { const yy = y(mx * f); s += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" class="ka-grid"/><text x="${L - 4}" y="${yy + 3}" text-anchor="end" class="ka-ax">${Math.round(mx * f)}${isPct ? '%' : ''}</text>`; });
  bs.forEach((b, i) => {
    const v = val(b), on = i === sel;
    s += `<g data-ko="ka:s${i}" class="ka-bar${on ? ' on' : ''}"><rect x="${x(i) - cw / 2}" y="${T}" width="${cw}" height="${H - T - Bt + 28}" fill="transparent"/>`;
    if (v != null) {
      const cls = isPct ? 'ka-t-' + kaTone(v) : 'ka-b-n';
      s += `<rect x="${x(i) - bw / 2}" y="${y(v)}" width="${bw}" height="${Math.max(0, y(0) - y(v))}" rx="2" class="${cls}"/>`;
      if (!isPct && kaM === 'n') s += `<rect x="${x(i) - bw / 2}" y="${y(b.a.ok)}" width="${bw}" height="${Math.max(0, y(0) - y(b.a.ok))}" rx="2" class="ka-b-ok"/>`;
      if (bs.length <= 12 && v > 0) s += `<text x="${x(i)}" y="${y(v) - 3}" text-anchor="middle" class="ka-val">${v}${isPct ? '' : ''}</text>`;
    }
    s += `<text x="${x(i)}" y="${H - 18}" text-anchor="middle" class="ka-lb${on ? ' on' : ''}">${bs.length > 12 ? (i % 3 === 0 ? b.label : '') : b.label}</text>`;
    if (b.sub) s += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="ka-sb">${b.sub}</text>`;
    s += '</g>';
  });
  if (!isPct && kaM !== 'bam' && kaM !== 'time') {   // 정답률 선(오른쪽 눈금 0~100%)
    const pts = bs.map((b, i) => (b.a.n ? [x(i), T + (H - T - Bt) * (1 - b.a.ok / b.a.n)] : null));
    const path = pts.map((p, i) => (p ? `${pts.slice(0, i).some(Boolean) && pts[i - 1] ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}` : '')).join(' ');
    s += `<path d="${path}" class="ka-line"/>` + pts.map((p) => (p ? `<circle cx="${p[0]}" cy="${p[1]}" r="2.4" class="ka-dot"/>` : '')).join('');
  }
  return s + '</svg>';
}
function kaRing(p, big, label, sub) {
  const r = 26, c = 2 * Math.PI * r, f = p == null ? 0 : Math.min(1, p / 100);
  return `<div class="ka-ring"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" class="ka-rg"/><circle cx="32" cy="32" r="${r}" class="ka-rv ka-t-${kaTone(p)}" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="36" text-anchor="middle" class="ka-rt">${big}</text></svg><b>${label}</b><small>${sub}</small></div>`;
}
function kaDimRows(a, dim) {
  const src = a[dim] || {}, names = dim === 'lv' ? [6, 5, 4, 3, 2, 1] : dim === 'era' ? KO_ERAS : Object.keys(src).sort((x, y) => (src[y][0] - src[x][0]));
  const rows = names.map((k) => ({ k, v: src[k] || [0, 0] }));
  const mx = Math.max(1, ...rows.map((r) => r.v[0])), lvt = a.lvt || {};
  return rows.map(({ k, v }) => { const p = kaPct(v[1], v[0]), nm = dim === 'lv' ? `${k}급 <small>${esc(koLv(k).tier)}</small>` : esc(k);
    return `<div class="ka-row"><span class="ka-rn">${nm}</span><span class="ka-track"><i class="ka-fill ka-b-n" style="width:${(v[0] / mx) * 100}%"></i><i class="ka-fill ka-b-ok" style="width:${(v[1] / mx) * 100}%"></i></span><span class="ka-rv2"><b>${v[0]}</b>/${v[1]}${dim === 'lv' && lvt[k] && lvt[k][1] ? ` · ${Math.round(lvt[k][0] / lvt[k][1])}초` : ''}</span><span class="ka-pc ka-t-${kaTone(p)}">${p == null ? '-' : p + '%'}</span></div>`; }).join('');
}
function kaStreaks() {
  const D = koDays(), t = todayStr(); let cur = 0, k = D[t] && D[t].n ? t : addDays(t, -1);
  while (D[k] && D[k].n) { cur++; k = addDays(k, -1); }
  const ks = Object.keys(D).filter((x) => D[x].n).sort(); let best = 0, run = 0, prev = null;
  ks.forEach((x) => { run = prev && addDays(prev, 1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x; });
  return { cur, best, days: ks.length };
}
const kaHeatWk = () => Math.max(16, Math.min(53, Math.floor((kaW() - 18) / 18)));
function kaHeatSvg() {
  const cell = 15, gap = 3, L = 18, WK = kaHeatWk();   // 칸 크기는 그대로, 넓은 화면에선 더 많은 주를 보여 준다(2026-12-29)
  const D = koDays(), t = todayStr(), dow = (new Date(t + 'T00:00:00').getDay() + 6) % 7;   // 월요일 시작
  const start = addDays(t, -(dow + (WK - 1) * 7));
  let s = `<svg viewBox="0 0 ${L + WK * (cell + gap)} ${7 * (cell + gap) + 14}" class="ka-svg ka-heat">`;
  ['월', '', '수', '', '금', '', '일'].forEach((c, i) => { if (c) s += `<text x="0" y="${14 + i * (cell + gap) + 11}" class="ka-ax">${c}</text>`; });
  for (let w = 0; w < WK; w++) for (let d = 0; d < 7; d++) {
    const k = addDays(start, w * 7 + d); if (k > t) continue;
    const n = (D[k] && D[k].n) || 0, lv = n === 0 ? 0 : n < 5 ? 1 : n < 10 ? 2 : n < 20 ? 3 : 4;
    s += `<rect data-ko="ka:h${k}" x="${L + w * (cell + gap)}" y="${14 + d * (cell + gap)}" width="${cell}" height="${cell}" rx="3" class="ka-h${lv}${kaHeat === k ? ' sel' : ''}"/>`;
    if (d === 0 && k.slice(8) <= '07') s += `<text x="${L + w * (cell + gap)}" y="9" class="ka-ax">${+k.slice(5, 7)}월</text>`;
  }
  return s + '</svg>';
}
// 핸디 흐름(2026-12-29 사용자 요청): 처음 푼 문제 순서대로, 그 문제까지의 최근 10문제 점수(빈칸 7점)를 선으로. 최근 30번만
function kaHandiSvg() {
  const N = KO_HD_N, base = KO_HD_BASE / KO_HD_N;
  const l = Object.entries((S.ko && S.ko.q) || {}).filter(([id, r]) => r && r.ht && typeof r.hs === 'number' && koById(id)).sort((a, b) => a[1].ht - b[1].ht);
  if (!l.length) return '<p class="ka-empty">아직 핸디 기록이 없어요. 핸디는 <b>처음 푸는 문제</b>만 셉니다(예전에 풀었던 문제·오답 노트 다시 풀기는 빼요). 새 문제를 풀면 70점에서 시작하는 흐름이 생겨요.</p>';
  const all = [KO_HD_BASE].concat(l.map((_, i) => { const w = l.slice(Math.max(0, i - N + 1), i + 1); return Math.round(w.reduce((a, [, r]) => a + r.hs, 0) + (N - w.length) * base); }));   // 맨 앞은 시작점 70
  const v = all.slice(-30), off = all.length - v.length, W = kaW(), H = 170, L = 30, R = 10, T = 12, Bt = 22;
  const lo = Math.min(40, ...v), hi = Math.max(100, ...v), mn = Math.floor(lo / 10) * 10, mx = Math.ceil(hi / 10) * 10;
  const y = (x) => T + (H - T - Bt) * (1 - (x - mn) / (mx - mn)), x = (i) => L + (v.length === 1 ? (W - L - R) / 2 : ((W - L - R) * i) / (v.length - 1));
  let s = `<svg viewBox="0 0 ${W} ${H}" class="ka-svg" role="img" aria-label="핸디 점수 흐름">`;
  s += `<rect x="${L}" y="${y(79.5)}" width="${W - L - R}" height="${y(60.5) - y(79.5)}" class="ka-hdzone"/>`;
  [[90, '▲2'], [80, '▲1'], [60, '▼1'], [50, '▼2']].forEach(([g, t]) => { if (g < mn || g > mx) return; s += `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" class="ka-grid ${g > 70 ? 'ka-hdup' : 'ka-hddn'}"/><text x="${W - R}" y="${y(g) - 2}" text-anchor="end" class="ka-ax">${t}</text>`; });
  for (let g = mn; g <= mx; g += 20) s += `<text x="${L - 4}" y="${y(g) + 3}" text-anchor="end" class="ka-ax">${g}</text>`;
  s += `<path d="${v.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(' ')}" class="ka-line"/>`;
  v.forEach((p, i) => { const c = p >= 80 ? 'ka-hdpu' : p <= 60 ? 'ka-hdpd' : 'ka-dot'; s += `<circle cx="${x(i)}" cy="${y(p)}" r="${i === v.length - 1 ? 4 : 2.6}" class="${c}"/>`; });
  const lb = (i, an) => `<text x="${x(i)}" y="${H - 6}" text-anchor="${an}" class="ka-lb">${off + i ? `${off + i}번째` : '시작'}</text>`;
  s += lb(0, v.length > 1 ? 'start' : 'middle') + (v.length > 1 ? lb(v.length - 1, 'end') : '');
  const h = koHandi(), best = Math.max(...all), worst = Math.min(...all);
  return s + `</svg><p class="ka-pick"><b>지금 ${h.pts}점 ${koHdArrow(h.sh)}</b> · 다음 문제 ${h.target}급 중심 · 최고 ${best} · 최저 ${worst}<br><small class="muted">처음 푼 문제 ${l.length}개 기준(다시 푼 문제는 빼요) · 가운데 띠(61~79점)는 내 급수 문제 구간</small></p>`;
}
function renderKoAnalysis() {
  koCtx = 'analysis'; ++viewToken; stopRec(); hideTip(); session = null; koBack = null;
  const D = koDays(), t = todayStr(), bs = kaBuckets();
  // 2026-12-28 고침: 기간 버튼과 아래 상자를 맞춘다.
  //  · 7일: 처음엔 7일 합계(예전엔 오늘 막대가 골라져 있어 「7일」인데 오늘 값만 보였다). 막대를 누르면 그날, 같은 막대를 다시 누르면 합계로.
  //  · 월별·연도별: 처음엔 이번 달·올해, 막대를 누르면 그 달·그해, 다시 누르면 최근 12개월·전 기간 합계.
  //  · 전체: 푼·정답은 문제 단위, 밤부·힌트·풀이 시간은 날짜 기록 합계(예전엔 0 으로 보였다).
  if (kaP === 'today' && !['n', 'rate'].includes(kaM)) kaM = 'n';   // 오늘(시간대별)은 시간마다 푼·정답만 기록된다
  const selRaw = kaSel[kaP] == null ? (kaP === 'week' ? -1 : bs.length - 1) : kaSel[kaP];
  const sel = Math.min(selRaw, bs.length - 1), whole = kaP !== 'today' && kaP !== 'all' && sel < 0;
  const todayAgg = kaSum([D[t]]), allDays = kaSum(Object.values(D));
  const pName = { week: '최근 7일', month: '최근 12개월', year: '전 기간' }[kaP];
  const main = kaP === 'today' ? todayAgg : kaP === 'all' ? { ...allDays, ...(() => { const q = kaQAgg(); return { n: q.n, ok: q.ok, f: q.f, fo: q.fo, re: q.re || 0, left: q.left || 0, lv: q.lv, era: q.era, sys: q.sys }; })() } : whole ? kaSum(bs.map((b) => b.a)) : bs[sel].a;
  const label = kaP === 'today' ? '오늘' : kaP === 'all' ? '누적(문제 단위)' : whole ? `${pName} 합계` : bs[sel].full;
  const goal = (S.ko && S.ko.goal) || 10, gp = Math.min(100, Math.round((todayAgg.n / goal) * 100));
  const rate = kaPct(main.ok, main.n), first = kaPct(main.fo, main.f), st = kaStreaks();
  const chips = (cur, arr, pre) => arr.map(([v, tx]) => `<button type="button" class="ka-chip${cur === v ? ' on' : ''}" data-ko="ka:${pre}${v}">${tx}</button>`).join('');
  // 요일·시간대 패턴(전체 기록)
  const all = Object.entries(D), wdN = Array(7).fill(0), wdD = Array(7).fill(0), hh = Array.from({ length: 24 }, () => [0, 0]);
  all.forEach(([k, e]) => { if (!e.n) return; const w = new Date(k + 'T00:00:00').getDay(); wdN[w] += e.n; wdD[w]++; Object.entries(e.h || {}).forEach(([h, v]) => { hh[h][0] += v[0]; hh[h][1] += v[1]; }); });
  const wdAvg = wdN.map((n, i) => (wdD[i] ? n / wdD[i] : 0)), wdMax = Math.max(1, ...wdAvg);
  const bestWd = wdAvg.some((x) => x) ? wdAvg.indexOf(Math.max(...wdAvg)) : -1;
  const hMax = Math.max(1, ...hh.map((x) => x[0])), bestH = hh.some((x) => x[0]) ? hh.map((x) => x[0]).indexOf(Math.max(...hh.map((x) => x[0]))) : -1;
  // 인사이트
  const tot = kaSum(all.map(([, e]) => e)), wk = kaSum(Array.from({ length: 7 }, (_, i) => D[addDays(t, -i)])), pw = kaSum(Array.from({ length: 7 }, (_, i) => D[addDays(t, -7 - i)]));
  const ins = [];
  if (pw.n || wk.n) ins.push(`📈 최근 7일 ${wk.n}문제 (지난 7일 ${pw.n}문제) ${wk.n > pw.n ? '— 늘었어요!' : wk.n < pw.n ? '— 조금 줄었어요' : '— 같아요'}`);
  if (pw.n >= 5 && wk.n >= 5) { const a = kaPct(wk.ok, wk.n), b = kaPct(pw.ok, pw.n); ins.push(`🎯 정답률 ${a}% (지난 7일 ${b}%) ${a > b ? '▲ 올랐어요' : a < b ? '▼ 내렸어요' : '변화 없음'}`); }
  if (bestWd >= 0 && all.length >= 3) ins.push(`📅 가장 많이 푸는 요일은 ${KA_WD[bestWd]}요일(하루 평균 ${wdAvg[bestWd].toFixed(1)}문제)`);
  if (bestH >= 0) ins.push(`⏰ ${bestH}시 무렵에 가장 많이 풀어요`);
  const lvW = Object.entries(tot.lv).filter(([, v]) => v[0] >= 5).map(([k, v]) => [k, v[1] / v[0]]).sort((a, b) => a[1] - b[1])[0];
  if (lvW) ins.push(`🔍 정답률이 가장 낮은 급수는 ${lvW[0]}급(${Math.round(lvW[1] * 100)}%) — 여기를 다시 보면 좋아요`);
  const eraW = Object.entries(tot.era).filter(([, v]) => v[0] >= 5).map(([k, v]) => [k, v[1] / v[0]]).sort((a, b) => a[1] - b[1])[0];
  if (eraW) ins.push(`🏛️ 약한 시대: ${esc(eraW[0])}(${Math.round(eraW[1] * 100)}%)`);
  if (tot.tn >= 3) { ins.push(`⏱ 문제당 평균 ${Math.round(tot.tt / tot.tn)}초 걸려요${tot.ot ? ` · 시간 초과 ${tot.ot}회(${Math.round((tot.ot / tot.tn) * 100)}%)` : ' · 시간 초과 없음 👏'}`); const lt = Object.entries(tot.lvt).filter(([, v]) => v[1] >= 3).map(([k, v]) => [k, v[0] / v[1]]).sort((a, b) => b[1] - a[1])[0]; if (lt) ins.push(`🐢 가장 오래 걸리는 급수는 ${lt[0]}급(평균 ${Math.round(lt[1])}초)`); }
  if (tot.hint) ins.push(`💡 힌트는 지금까지 ${tot.hint}번 썼어요`);
  if (!ins.length) ins.push('💬 문제를 풀면 이곳에 나만의 분석 문장이 생겨요.');
  // 기록실
  const bestDay = all.filter(([, e]) => e.n).sort((a, b) => b[1].n - a[1].n)[0];
  const bestRate = all.filter(([, e]) => e.n >= 5).sort((a, b) => b[1].ok / b[1].n - a[1].ok / a[1].n)[0];
  const q = (S.ko && S.ko.q) || {}, vq = Object.values(q), solvedQ = vq.filter((x) => x.tries > 0).length, okQ = vq.filter((x) => x.ok).length;
  const nQ = (typeof KO_QUESTIONS !== 'undefined' ? KO_QUESTIONS.length : 0) || 1;
  const wrong = Object.entries(q).map(([id, r]) => [id, (r.tries || 0) - (r.ok ? 1 : 0)]).filter(([id, w]) => w > 0 && koById(id)).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const rec = (ic, k, v) => `<div class="ka-rec"><span>${ic}</span><small>${k}</small><b>${v}</b></div>`;
  app.innerHTML = `<div class="ka">
    <section class="panel ka-card ka-head"><div class="ka-title"><b>📊 학습 분석</b><small>${esc(label)} 기준</small></div>
      <div class="ka-chips">${chips(kaP, [['today', '오늘'], ['week', '7일'], ['month', '월별'], ['year', '연도별'], ['all', '누적']], 'p')}</div>
      <div class="ka-kpis">
        <div class="ka-kpi"><small>푼 문제</small><b>${main.n}</b></div>
        <div class="ka-kpi"><small>정답</small><b class="ka-t-hi">${main.ok}</b></div>
        <div class="ka-kpi"><small>오답</small><b class="ka-t-lo">${main.n - main.ok}</b></div>
        ${kaRing(rate, rate == null ? '-' : rate + '%', '정답률', rate == null ? '기록 없음' : rate >= 80 ? '합격권' : rate >= 60 ? '조금만 더' : '복습 필요')}
      </div>
      <div class="ka-sub">${kaP === 'all' ? `<span>🔁 다시 풀어 맞힘 <b>${main.re}</b></span><span>📕 오답 노트에 남음 <b>${main.left}</b></span>` : `<span>첫 시도 정답률 <b>${first == null ? '-' : first + '%'}</b></span>`}<span>${BAM.icon} 얻은 밤부 <b>${main.bam}</b></span><span>💡 힌트 <b>${main.hint}</b></span>${main.tn ? `<span>⏱ 평균 풀이 <b>${Math.round(main.tt / main.tn)}초</b></span><span>⌛ 시간 초과 <b>${main.ot}회</b></span>` : ''}${main.m ? `<span>🏅 미션 <b>${main.m}</b>(만점 ${main.mp})</span>` : ''}</div>
      ${kaP === 'all' ? '<p class="ka-note">※ 누적은 나의 처음부터 지금까지 푼 문제를 문제 단위로 센 값이에요(같은 문제를 여러 번 풀어도 1개, 분석 탭이 생기기 전 기록 포함). 정답·오답은 처음 풀었을 때 기준이에요.</p>' : ''}
    </section>
    <section class="panel ka-card"><div class="ka-title"><b>🎯 오늘의 목표</b><small>오늘 기준 · 하루 ${goal}문제</small></div>
      <div class="ka-goal"><div class="ka-gbar"><i style="width:${gp}%"></i></div><b>${todayAgg.n} / ${goal}</b></div>
      <div class="ka-chips sm">${chips(goal, [[5, '5'], [10, '10'], [20, '20'], [30, '30'], [50, '50']], 'g')}</div>
      <div class="ka-sub"><span>🔥 연속 학습 <b>${st.cur}일</b></span><span>🏆 최장 <b>${st.best}일</b></span><span>📆 학습한 날 <b>${st.days}일</b></span></div></section>
    <section class="panel ka-card"><div class="ka-title"><b>🎯 핸디 흐름</b><small>최근 30번 · 기간 버튼과 상관없음 <button type="button" class="ko-hdhelp" data-ko="hdhelp" aria-label="핸디 설명">?</button></small></div>${kaHandiSvg()}</section>
    ${kaP === 'all' ? '' : `<section class="panel ka-card"><div class="ka-title"><b>📈 추이</b><small>${kaP === 'today' ? '시간대별' : kaP === 'week' ? '요일·일자별' : kaP === 'month' ? '최근 12개월' : '연도별'} · 막대를 누르면 아래 분석이 바뀌어요</small></div>
      <div class="ka-chips sm">${chips(kaM, kaP === 'today' ? [['n', '푼·정답'], ['rate', '정답률']] : [['n', '푼·정답'], ['rate', '정답률'], ['first', '첫 시도'], ['bam', '밤부'], ['time', '풀이 시간']], 'm')}</div>
      ${kaBarsSvg(bs, kaP === 'today' ? -1 : sel)}
      <div class="ka-legend">${kaM === 'n' ? '<i class="ka-b-n"></i>푼 문제 <i class="ka-b-ok"></i>정답 <i class="ka-lg"></i>정답률(선)' : kaM === 'time' ? '<i class="ka-b-n"></i>문제당 평균 풀이 시간(초)' : kaM === 'bam' ? '<i class="ka-b-n"></i>얻은 밤부' : '<i class="ka-t-hi"></i>80%+ <i class="ka-t-mid"></i>60~79 <i class="ka-t-lo"></i>60 미만'}</div>
      ${kaP === 'today' ? '' : `<p class="ka-pick"><b>${esc(label)}</b> · 푼 ${main.n} · 정답 ${main.ok} · 정답률 ${kaPct(main.ok, main.n) ?? '-'}${main.n ? '%' : ''}<br><small class="muted">${whole ? '막대를 누르면 그 기간만 볼 수 있어요' : `같은 막대를 다시 누르면 ${pName} 합계로 돌아가요`}</small></p>`}</section>`}
    ${main.tn ? kaTimeCard(main, label) : ''}
    <section class="panel ka-card"><div class="ka-title"><b>🧩 기준별 분석</b><small>${esc(label)}</small></div>
      <div class="ka-chips sm">${chips(kaDim, [['lv', '급수별'], ['era', '시대별'], ['sys', '분야별']], 'd')}</div>
      ${(main[kaDim] && Object.keys(main[kaDim]).length) ? `<div class="ka-rows">${kaDimRows(main, kaDim)}</div><div class="ka-legend"><i class="ka-b-n"></i>푼 문제 <i class="ka-b-ok"></i>정답 · 오른쪽: 푼/정답(급수별은 평균 풀이 초), 정답률</div>` : '<p class="ka-empty">이 기간에는 아직 기록이 없어요.</p>'}</section>
    <section class="panel ka-card"><div class="ka-title"><b>🗓️ 학습 달력</b><small>최근 ${kaHeatWk()}주 · 기간 버튼과 상관없음</small></div>
      <div class="ka-scroll">${kaHeatSvg()}</div>
      <p class="ka-pick">${kaHeat ? `<b>${kaDate(kaHeat)}</b> · 푼 ${(D[kaHeat] || {}).n || 0} · 정답 ${(D[kaHeat] || {}).ok || 0}` : '칸을 누르면 그날의 기록이 보여요'}</p>
      <div class="ka-legend">적음 <i class="ka-h1"></i><i class="ka-h2"></i><i class="ka-h3"></i><i class="ka-h4"></i> 많음</div></section>
    <section class="panel ka-card"><div class="ka-title"><b>🕒 나의 학습 패턴</b><small>지금까지 기록 전체</small></div>
      <div class="ka-mini"><b>요일별 하루 평균</b><div class="ka-cols">${wdAvg.map((v, i) => `<div class="${i === bestWd ? 'top' : ''}"><i style="height:${(v / wdMax) * 100}%"></i><span>${KA_WD[i]}</span><em>${v ? v.toFixed(1) : ''}</em></div>`).join('')}</div></div>
      <div class="ka-mini"><b>시간대별 푼 문제</b><div class="ka-cols h24">${hh.map((v, i) => `<div class="${i === bestH ? 'top' : ''}"><i style="height:${(v[0] / hMax) * 100}%"></i><span>${i % 6 === 0 ? i : ''}</span></div>`).join('')}</div></div></section>
    <section class="panel ka-card"><div class="ka-title"><b>💬 한 줄 진단</b><small>지금까지 기록 전체</small></div><ul class="ka-ins">${ins.map((x) => `<li>${x}</li>`).join('')}</ul></section>
    <section class="panel ka-card"><div class="ka-title"><b>🏆 기록실</b><small>지금까지 기록 전체</small></div><div class="ka-recs">
      ${rec('📚', '푼 문제(중복 제외)', `${solvedQ} / ${nQ}`)}${rec('✅', '맞힌 문제', `${okQ} / ${nQ}`)}${rec('🔢', '누적 풀이', tot.n || vq.reduce((a, x) => a + (x.tries || 0), 0))}
      ${rec('⚡', '하루 최다', bestDay ? `${bestDay[1].n}문제 · ${kaDate(bestDay[0])}` : '-')}${rec('🎖️', '최고 정답률(5문제↑)', bestRate ? `${Math.round((bestRate[1].ok / bestRate[1].n) * 100)}% · ${kaDate(bestRate[0])}` : '-')}${rec('🏅', '만점 미션', `${tot.mp}회`)}</div></section>
    <section class="panel ka-card"><div class="ka-title"><b>🚨 자주 틀리는 문제 TOP 5</b><small>지금까지 기록 전체</small></div>${wrong.length ? wrong.map(([id, w], i) => { const Q = koById(id); return `<div class="ka-wr"><span class="ka-no">${i + 1}</span><span class="ka-wq">${esc(String(Q.q).slice(0, 44))}${String(Q.q).length > 44 ? '…' : ''}<small>${Q.level}급 · ${esc(Q.era)}</small></span><b class="ka-t-lo">${w}회</b><button type="button" class="ka-chip" data-ko="open:${id}">풀기</button></div>`; }).join('') : '<p class="ka-empty">아직 틀린 문제가 없어요 👏</p>'}</section>
    <p class="ka-foot">분석 기록은 이 탭이 생긴 날부터 쌓여요. 그 전에 푼 문제는 '누적'과 기록실에 문제 단위로 반영돼요.</p></div>`;
  window.scrollTo(0, 0);
}
// 풀이 시간 분석: 맞힌 문제 vs 틀린 문제, 급수별 내 시간 vs 고수·하수 기준(제한 시간 대비 비율로 잡은 참고선)
function kaTimeCard(a, label) {
  const avg = (t, n) => (n ? Math.round(t / n) : null), c = avg(a.ct, a.cn), w = avg(a.wt, a.wn);
  const mx0 = Math.max(10, c || 0, w || 0);
  const bar = (v, cls) => `<span class="ka-track"><i class="ka-fill ${cls}" style="width:${v ? (v / mx0) * 100 : 0}%"></i></span>`;
  let cmp = '';
  if (c != null && w != null) cmp = w > c ? `틀린 문제에 평균 ${w - c}초 더 오래 걸렸어요 — 헷갈려 망설인 문제일 수 있어요` : w < c ? `틀린 문제를 ${c - w}초 더 빨리 풀었어요 — 성급하게 고르지 않았는지 확인해 보세요` : '맞힌 문제와 틀린 문제의 풀이 시간이 같아요';
  const lvs = [6, 5, 4, 3, 2, 1].filter((l) => (a.lvt || {})[l] && a.lvt[l][1]);
  const rows = lvs.map((l) => { const lim = KO_TIME[l], my = Math.round(a.lvt[l][0] / a.lvt[l][1]), pro = Math.round(lim * 0.5), nov = Math.round(lim * 0.9), mxv = Math.max(lim, my);
    const pos = my <= pro ? '고수 속도' : my <= (pro + nov) / 2 ? '숙련자 속도' : my <= nov ? '보통 속도' : '하수 속도';
    return `<div class="ka-tr"><div class="ka-trh"><b>${l}급 <small>${esc(koLv(l).tier)}</small></b><span>내 평균 <b>${my}초</b> · ${pos}</span></div>
      <div class="ka-tbar"><i class="ka-b-n" style="width:${(my / mxv) * 100}%"></i><u class="pro" style="left:${(pro / mxv) * 100}%"></u><u class="nov" style="left:${(nov / mxv) * 100}%"></u></div>
      <small class="muted">고수 기준 ${pro}초 · 하수 기준 ${nov}초 · 제한 ${lim}초</small></div>`; }).join('');
  return `<section class="panel ka-card"><div class="ka-title"><b>⏱ 풀이 시간 분석</b><small>${esc(label)}</small></div>
    <div class="ka-rows"><div class="ka-row"><span class="ka-rn">맞힌 문제</span>${bar(c, 'ka-b-ok')}<span class="ka-rv2"><b>${c == null ? '-' : c + '초'}</b></span></div>
    <div class="ka-row"><span class="ka-rn">틀린 문제</span>${bar(w, 'ka-b-bad')}<span class="ka-rv2"><b>${w == null ? '-' : w + '초'}</b></span></div></div>
    ${cmp ? `<p class="ka-pick">${cmp}</p>` : ''}
    ${rows ? `<div class="ka-mini"><b>급수별 내 풀이 시간 vs 고수·하수</b>${rows}</div><p class="ka-note">※ 고수·하수 기준은 실제 사용자 통계가 아니라 급수별 제한 시간의 50%(고수)·90%(하수)로 잡은 참고선이에요. 사용자가 늘면 실제 통계로 바꿀 수 있어요.</p>` : ''}
  </section>`;
}
function kaClick(v) {
  const y = window.scrollY, c = v[0], x = v.slice(1);
  if (c === 'p') { kaP = x; } else if (c === 'm') kaM = x; else if (c === 'd') kaDim = x;
  else if (c === 's') { const cur = kaSel[kaP] == null ? (kaP === 'week' ? -1 : null) : kaSel[kaP]; kaSel[kaP] = cur === +x || (cur == null && +x === kaBuckets().length - 1) ? -1 : +x; }   // 고른 막대를 다시 누르면 기간 합계 else if (c === 'h') kaHeat = kaHeat === x ? '' : x;
  else if (c === 'g') { S.ko = S.ko || { q: {} }; S.ko.goal = +x; save(); }
  renderKoAnalysis(); window.scrollTo(0, y);
}
