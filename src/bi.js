/* ============ 매일 성경 (bi) ============
   1년 1독: 성경 순서, 주 6일 × 52주 = 312일, 일요일은 쉼. 본문은 개역한글(1961, 저작권 만료).
   화면: 홈(진척·오늘 읽을 말씀) / 읽기표(묶음별 일차 지도) / 분석 / 내 정보
   데이터: bi-data.js(BI_BOOKS·BI_ABBR·BI_SECTIONS·BI_PLAN), 일차 본문은 bible/dNNN.json 을 열 때 받는다.
   기록: S.bi = { done: { 일차: 'YYYY-MM-DD' }, fs: 글자 크기 단계 }  →  서버 private/{uid}.state.biread, events(kind: bi) */
const BI_DAYS = 312;
const BI_NAV = [['home', '홈'], ['roadmap', '읽기표'], ['analysis', '분석'], ['cloud', '내 정보']];
const BI_CPM = 350;   // 눈으로 읽는 속도(1분에 글자 수) — 읽는 시간 어림용
const biS = () => (S.bi = S.bi || { done: {} }, S.bi.done = S.bi.done || {}, S.bi);
const biIsDone = (n) => !!biS().done[n];
const biSecs = () => { const s = biS(); return (s.secs = s.secs || {}); };   // 일차별 읽은 시간(초)
const biFmt = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
const biFmtK = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${Math.max(1, m)}분`; };
// 읽는 시간 막대: 일차 화면을 열면 위에 나타나 흐르고, 화면이 가려지면(다른 앱·화면 꺼짐) 멈춘다. 읽기 확인을 누르면 그 시간이 저장된다.
let biTm = null;   // { n, ms, t0 } — ms: 쌓인 시간, t0: 지금 흐르는 구간의 시작(멈춰 있으면 0)
const biElapsed = () => biTm ? (biTm.ms + (biTm.t0 ? Date.now() - biTm.t0 : 0)) / 1000 : 0;
function biTimerStop() {
  const b = document.getElementById('bi-timebar'); if (b) b.remove();
  if (biTm && biTm.iv) { clearInterval(biTm.iv); biTm.iv = 0; }
  if (biTm && biTm.t0) { biTm.ms += Date.now() - biTm.t0; biTm.t0 = 0; }
}
function biTimerStart(n, tk) {
  biTimerStop();
  if (!biTm || biTm.n !== n) biTm = { n, ms: 0, t0: 0, iv: 0 };
  const bar = document.createElement('div'); bar.id = 'bi-timebar'; bar.className = 'bi-timebar';
  bar.innerHTML = '<span class="tm-ic">⏱</span><b class="tm-t">00:00</b><i class="tm-bar"><em></em></i><span class="tm-g small"></span>';
  document.body.appendChild(bar);
  const goal = biMin(n) * 60, t = bar.querySelector('.tm-t'), em = bar.querySelector('em'), g = bar.querySelector('.tm-g');
  g.textContent = `목표 약 ${biMin(n)}분`;
  const tick = () => {
    if (tk !== viewToken) return biTimerStop();
    const e = biElapsed(); t.textContent = biFmt(e); em.style.width = Math.min(100, (e / goal) * 100) + '%';
    bar.classList.toggle('pause', !biTm.t0);
  };
  const run = () => { if (!biTm.t0 && !document.hidden) biTm.t0 = Date.now(); };
  const vis = () => { if (tk !== viewToken) return document.removeEventListener('visibilitychange', vis); if (document.hidden) { if (biTm.t0) { biTm.ms += Date.now() - biTm.t0; biTm.t0 = 0; } } else run(); tick(); };
  document.addEventListener('visibilitychange', vis);
  run(); tick(); biTm.iv = setInterval(tick, 500);
}
const biCursor = () => { for (let n = 1; n <= BI_DAYS; n++) if (!biIsDone(n)) return n; return BI_DAYS + 1; };
const biToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const biIsSunday = () => new Date().getDay() === 0;
const biWeek = (n) => Math.ceil(n / 6);
const biDayOfWeek = (n) => ((n - 1) % 6) + 1;
const biMin = (n) => Math.max(1, Math.round(BI_PLAN[n - 1][6] / BI_CPM));
function biRef(n) {
  const [b0, c0, b1, c1] = BI_PLAN[n - 1];
  if (b0 === b1) return c0 === c1 ? `${BI_BOOKS[b0 - 1]} ${c0}장` : `${BI_BOOKS[b0 - 1]} ${c0}-${c1}장`;
  return `${BI_ABBR[b0 - 1]} ${c0}장 - ${BI_ABBR[b1 - 1]} ${c1}장`;
}
const biRefShort = (n) => { const [b0, c0, b1, c1] = BI_PLAN[n - 1]; return b0 === b1 ? `${BI_ABBR[b0 - 1]} ${c0}${c0 === c1 ? '' : '-' + c1}` : `${BI_ABBR[b0 - 1]}${c0}-${BI_ABBR[b1 - 1]}${c1}`; };
const biSecOf = (n) => { const b = BI_PLAN[n - 1][0]; return BI_SECTIONS.findIndex((s) => b >= s[1] && b <= s[2]); };
const biSecDays = (i) => { const out = []; for (let n = 1; n <= BI_DAYS; n++) if (biSecOf(n) === i) out.push(n); return out; };
const BI_COLORS = ['#b07a3b', '#8a6d3b', '#5b8a72', '#b4553f', '#7a6aa8', '#c0392b', '#2e7bb5', '#3c8d8d', '#8e5a9c'];

// ---- 통계 ----
function biSummary() {
  const done = biS().done, ns = Object.keys(done).map(Number).filter((n) => n >= 1 && n <= BI_DAYS);
  const sum = (k) => ns.reduce((a, n) => a + BI_PLAN[n - 1][k], 0);
  const ot = ns.filter((n) => BI_PLAN[n - 1][0] <= 39).length, otAll = BI_PLAN.filter((p) => p[0] <= 39).length;
  // 다 읽은 책: 그 책의 장이 들어 있는 일차를 모두 읽었으면
  let books = 0;
  for (let b = 1; b <= 66; b++) { const ds = []; BI_PLAN.forEach((p, i) => { if (p[0] <= b && p[2] >= b) ds.push(i + 1); }); if (ds.length && ds.every((n) => done[n])) books++; }
  return { days: ns.length, pct: Math.round((ns.length / BI_DAYS) * 1000) / 10, chapters: sum(4), verses: sum(5), books,
    ot: Math.round((ot / otAll) * 100), nt: Math.round(((ns.length - ot) / (BI_DAYS - otAll)) * 100), streak: biStreak(), cursor: biCursor() };
}
// 연속 읽은 날: 오늘(또는 어제)부터 거꾸로, 읽은 날이 이어진 만큼. 일요일은 쉬는 날이라 끊긴 것으로 치지 않는다.
function biStreak() {
  const dates = new Set(Object.values(biS().done));
  const d = new Date(); let n = 0;
  if (!dates.has(biToday())) d.setDate(d.getDate() - 1);   // 오늘 아직 안 읽었으면 어제부터 센다
  for (let i = 0; i < 800; i++) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (dates.has(k)) n++;
    else if (d.getDay() !== 0) break;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
// 계획 대비: 처음 읽은 날부터 오늘까지 지나간 '읽는 날'(일요일 제외) 수와 읽은 일차 수를 비교
function biPace() {
  const ds = Object.values(biS().done).sort();
  if (!ds.length) return null;
  const start = new Date(ds[0] + 'T00:00:00'), now = new Date(biToday() + 'T00:00:00');
  let should = 0;
  for (const d = new Date(start); d <= now; d.setDate(d.getDate() + 1)) if (d.getDay() !== 0) should++;
  return { start: ds[0], diff: Object.keys(biS().done).length - Math.min(BI_DAYS, should) };
}
function biMergeSecs(remote) {   // 다른 기기에서 잰 읽은 시간: 이 기기에 없는 날만 채운다
  if (!remote || typeof remote !== 'object') return false;
  const d = biSecs(); let ch = false;
  for (const [k, v] of Object.entries(remote)) if (!d[k] && v > 0) { d[k] = v; ch = true; }
  return ch;
}
function biMerge(remote) {   // 다른 기기에서 읽은 기록을 합친다(먼저 읽은 날짜를 남긴다)
  if (!remote || typeof remote !== 'object') return false;
  const d = biS().done; let ch = false;
  for (const [k, v] of Object.entries(remote)) if (!d[k] || (v && v < d[k])) { d[k] = v; ch = true; }
  return ch;
}

// ---- 홈 ----
function biRing(pct) {
  const r = 52, c = 2 * Math.PI * r, off = c * (1 - Math.min(100, pct) / 100);
  return `<svg class="bi-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" class="bg"/><circle cx="60" cy="60" r="${r}" class="fg" style="stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg>`;
}
function renderBiHome() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  const sm = biSummary(), cur = sm.cursor, pace = biPace(), sunday = biIsSunday();
  const todayDone = Object.values(biS().done).includes(biToday());
  let today;
  if (cur > BI_DAYS) today = `<div class="bi-today done"><b>🎉 1년 1독을 마쳤어요!</b><p class="muted">312일 동안 창세기부터 요한계시록까지 모두 읽었어요.</p></div>`;
  else if (sunday && !(pace && pace.diff < 0)) {
    const wk = biWeek(Math.max(1, cur - 1)), wkDays = []; for (let n = (wk - 1) * 6 + 1; n <= wk * 6; n++) wkDays.push(n);
    today = `<div class="bi-today rest"><b>🕊️ 오늘은 쉼의 날</b><p>이번 주(${wk}주차)에 읽은 말씀을 돌아보세요.</p>
      <div class="bi-wk">${wkDays.map((n) => `<button type="button" class="bi-wkd${biIsDone(n) ? ' ok' : ''}" data-bi="open:${n}"><b>${biDayOfWeek(n)}</b><small>${esc(biRefShort(n))}</small></button>`).join('')}</div>
      <button type="button" class="bi-sub" data-bi="open:${cur}">미리 읽기: ${cur}일차 ${esc(biRef(cur))}</button></div>`;
  } else {
    today = `<div class="bi-today"><small>${sunday ? '밀린 말씀 · ' : ''}${cur}일차 · ${biWeek(cur)}주차 ${biDayOfWeek(cur)}일</small><b>${esc(biRef(cur))}</b>
      <p class="muted">${BI_PLAN[cur - 1][5]}절 · 약 ${biMin(cur)}분${todayDone ? ' · 오늘 한 번 읽었어요' : ''}</p>
      <button type="button" class="bi-go" data-bi="open:${cur}">${todayDone ? '이어서 읽기' : '오늘 말씀 읽기'}</button></div>`;
  }
  const paceTxt = !pace ? '첫 말씀을 읽으면 오늘이 시작일이 돼요' : pace.diff === 0 ? `계획대로 가고 있어요 (시작 ${pace.start})` : pace.diff > 0 ? `계획보다 ${pace.diff}일 앞서 있어요` : `계획보다 ${-pace.diff}일 늦어요 — 일요일에 따라잡을 수 있어요`;
  app.innerHTML = `<section class="bi-home">
    <div class="bi-hero"><div class="bi-ringwrap">${biRing(sm.pct)}<div class="bi-ringtx"><strong>${sm.pct}%</strong><small>${sm.days} / ${BI_DAYS}일</small></div></div>
      <div class="bi-herotx"><small>1년 1독 · 개역한글</small><b>${sm.days ? `${Math.min(biWeek(cur), 52)}주차` : '시작해 볼까요?'}</b><p class="muted small">${esc(paceTxt)}</p></div></div>
    ${today}
    <div class="stats-row bi-stats"><div class="stat"><b>${sm.streak}</b>연속 읽은 날</div><div class="stat"><b>${sm.chapters}</b>읽은 장 <small>/ 1,189</small></div><div class="stat"><b>${sm.books}</b>다 읽은 책 <small>/ 66</small></div></div>
    <div class="bi-testa"><div><span>구약</span><i><em style="width:${sm.ot}%"></em></i><b>${sm.ot}%</b></div><div><span>신약</span><i><em style="width:${sm.nt}%"></em></i><b>${sm.nt}%</b></div></div>
    <p class="muted small bi-note">주 6일 읽고 일요일은 쉬어요. 하루 분량은 글자 수로 고르게 나눴어요(평균 약 16분). 본문: 개역한글(1961).</p>
  </section>`;
  window.scrollTo(0, 0);
}

// ---- 읽기표(로드맵) ----
let biOpen = null;
function renderBiRoadmap() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  const cur = biCursor(), curSec = cur > BI_DAYS ? -1 : biSecOf(cur);
  if (!biOpen) biOpen = new Set([Math.max(0, curSec)]);
  const chapters = BI_SECTIONS.map(([name, b0, b1, icon], i) => {
    const days = biSecDays(i), done = days.filter(biIsDone).length, pct = Math.round((done / days.length) * 100), open = biOpen.has(i);
    let path = '';
    if (open) {
      const rows = days.map((n, k) => {
        const x = 0.5 + 0.36 * Math.sin(k * 0.95), st = biIsDone(n) ? 'done' : n === cur ? 'now' : 'next', left = x < 0.5;
        const label = `<span class="rm-lb${left ? '' : ' r'}" style="${left ? `left:calc(${x} * (100% - 56px) + 64px)` : `right:calc(${1 - x} * (100% - 56px) + 64px)`}"><b>${n}일차</b>${esc(biRef(n))}</span>`;
        const rest = biDayOfWeek(n) === 6 ? `<div class="bi-rest">🕊️ ${biWeek(n)}주차 쉼</div>` : '';
        return `<div class="rm-row"><button type="button" class="rm-n ${st}" data-bi="open:${n}" style="left:calc(${x} * (100% - 56px))" aria-label="${n}일차 ${esc(biRef(n))}">${st === 'done' ? '✓' : n}</button>${label}</div>${rest}`;
      });
      path = `<div class="rm-path">${rows.join('')}<div class="rm-end">🏁 ${esc(name)} 다 읽기</div></div>`;
    }
    return `<section class="rm-ch${i === curSec ? ' cur' : ''}" style="--lc:${BI_COLORS[i]};--lt:${BI_COLORS[i]}22">
      <button type="button" class="rm-hd" data-bi="sec:${i}" aria-expanded="${open}">
        <span class="lvi">${icon}</span>
        <span class="rm-tx"><b>${esc(name)}</b><small>${esc(BI_BOOKS[b0 - 1])}${b0 === b1 ? '' : ' ~ ' + esc(BI_BOOKS[b1 - 1])} · ${days[0]}~${days[days.length - 1]}일차</small><span class="rm-pg"><i style="width:${pct}%"></i></span></span>
        <span class="rm-cnt">${done}/${days.length}<small>${pct}%</small></span><span class="rm-car">${open ? '▴' : '▾'}</span>
      </button>${path}</section>`;
  }).join('');
  app.innerHTML = `<section class="panel rm-top"><h2>1년 읽기표 <small>(${Math.min(cur, BI_DAYS)} / ${BI_DAYS}일차)</small></h2>
    <p class="hint">묶음을 눌러 펼치고, 동그라미를 누르면 그날 말씀을 열어요. 6일마다 하루(일요일)는 쉬어요.</p></section>${chapters}`;
  const nowEl = app.querySelector('.rm-n.now'); if (nowEl) setTimeout(() => nowEl.scrollIntoView({ block: 'center' }), 80);
}

// ---- 일차 본문 ----
const biCache = {};
async function biLoad(n) {
  if (biCache[n]) return biCache[n];
  const r = await fetch(`bible/d${String(n).padStart(3, '0')}.json`);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return (biCache[n] = await r.json());
}
const BI_FS = [0.95, 1.05, 1.18, 1.32];
async function renderBiDay(n, back) {
  const tk = ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  biDayBack = back || 'home';
  const s = biS(), fs = BI_FS[s.fs == null ? 1 : s.fs] || 1.05, secI = biSecOf(n);
  app.innerHTML = `<section class="panel bi-day"><div class="det-head"><button class="back-btn" data-bi="back" aria-label="돌아가기" title="돌아가기">←</button><h2>${n}일차 <small class="muted">${biWeek(n)}주차 ${biDayOfWeek(n)}일</small></h2></div>
    <div class="bi-dhead"><span class="chip" style="--c:${BI_COLORS[secI]}">${BI_SECTIONS[secI][3]} ${esc(BI_SECTIONS[secI][0])}</span><b>${esc(biRef(n))}</b><span class="muted small">${BI_PLAN[n - 1][5]}절 · 약 ${biMin(n)}분</span>
      <span class="bi-fs"><button type="button" data-bi="fs:-1" aria-label="글자 작게">가−</button><button type="button" data-bi="fs:1" aria-label="글자 크게">가+</button></span></div>
    <div class="bi-text" id="bi-text" style="font-size:${fs}rem"><p class="muted">말씀을 불러오는 중…</p></div></section>`;
  window.scrollTo(0, 0);
  let D;
  try { D = await biLoad(n); } catch (e) {
    if (tk !== viewToken) return;
    document.getElementById('bi-text').innerHTML = '<p class="muted">본문을 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 열어 주세요. (한 번 연 날은 인터넷 없이도 열려요)</p>';
    return;
  }
  if (tk !== viewToken) return;
  const done = biS().done[n];
  if (!done) biTimerStart(n, tk);
  const body = D.parts.map((p) => `<h3>${esc(BI_BOOKS[p.b - 1])} ${p.c}장</h3>${p.v.map((t, i) => `<p><sup>${i + 1}</sup>${esc(t)}</p>`).join('')}`).join('');
  document.getElementById('bi-text').innerHTML = `${body}
    <div class="bi-end" id="bi-end">${done
      ? `<p class="bi-donemsg">✓ ${esc(done)}에 읽었어요${biSecs()[n] ? ` · ${biFmt(biSecs()[n])}` : ''}</p><button type="button" class="bi-go" data-bi="next:${n}">${n < BI_DAYS ? `다음 말씀 (${n + 1}일차)` : '홈으로'}</button>`
      : `<button type="button" class="bi-go" id="bi-ok" data-bi="ok:${n}" disabled>끝까지 읽으면 눌러요</button><p class="muted small">읽기 확인을 눌러야 오늘 말씀을 마칠 수 있어요.</p>`}</div>`;
  const ok = document.getElementById('bi-ok');
  if (ok) {   // 본문 맨 아래까지 내려와야 버튼이 켜진다
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ok.disabled = false; ok.textContent = '✅ 읽기 확인'; io.disconnect(); } });
    io.observe(document.getElementById('bi-end'));
  }
}
let biDayBack = 'home';
function biConfirm(n) {
  const s = biS(); if (s.done[n]) return;
  s.done[n] = biToday();
  if (biTm && biTm.n === n) { const sec = Math.round(biElapsed()); if (sec >= 5) biSecs()[n] = sec; biTimerStop(); biTm = null; }
  save();
  if (typeof cloudSync === 'function') cloudSync({ kind: 'bi', day: n });
  const sm = biSummary();
  const msg = sm.days >= BI_DAYS ? '1년 1독을 마쳤어요! 🎉' : biDayOfWeek(n) === 6 ? `${biWeek(n)}주차를 마쳤어요. 내일은 쉼의 날이에요 🕊️` : `${n}일차를 마쳤어요 · 연속 ${sm.streak}일`;
  if (typeof toast === 'function') toast(msg);
  go('home');
}

// ---- 분석 ----
function renderBiAnalysis() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  const sm = biSummary(), done = biS().done;
  const secs = BI_SECTIONS.map(([name, , , icon], i) => { const ds = biSecDays(i), d = ds.filter(biIsDone).length; return `<li><span>${icon} ${esc(name)}</span><i><em style="width:${Math.round((d / ds.length) * 100)}%;background:${BI_COLORS[i]}"></em></i><b>${d}/${ds.length}</b></li>`; }).join('');
  // 최근 12주 달력: 날짜별로 읽은 일차 수
  const byDate = {}; Object.values(done).forEach((d) => { byDate[d] = (byDate[d] || 0) + 1; });
  const end = new Date(); end.setDate(end.getDate() + (6 - end.getDay()));   // 이번 주 토요일까지
  const start = new Date(end); start.setDate(start.getDate() - 7 * 12 + 1);
  const cells = [];
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, c = byDate[k] || 0;
    cells.push(`<i class="${d.getDay() === 0 ? 'sun' : ''} c${Math.min(c, 3)}${k === biToday() ? ' td' : ''}" title="${k}${c ? ' · ' + c + '일차' : ''}"></i>`);
  }
  // 최근 4주(시작한 지 4주가 안 됐으면 시작일부터) 속도로 다 읽는 날 어림
  const first = Object.values(done).sort()[0];
  const span = first ? Math.min(28, Math.round((new Date(biToday() + 'T00:00:00') - new Date(first + 'T00:00:00')) / 86400000) + 1) : 28;
  const since = new Date(biToday() + 'T00:00:00'); since.setDate(since.getDate() - span + 1);
  const recent = Object.values(done).filter((d) => new Date(d + 'T00:00:00') >= since).length, left = BI_DAYS - sm.days;
  let eta = '-';
  if (left === 0) eta = '다 읽었어요';
  else if (recent && span >= 7) { const e = new Date(); e.setDate(e.getDate() + Math.ceil((left / recent) * span)); eta = `${e.getFullYear()}년 ${e.getMonth() + 1}월 ${e.getDate()}일쯤`; }
  else if (recent) eta = '일주일쯤 읽으면 알려 드려요';
  app.innerHTML = `<section class="panel"><h2>내 성경 읽기</h2>
      <div class="stats-row"><div class="stat"><b>${sm.days}</b>읽은 일차</div><div class="stat"><b>${sm.verses.toLocaleString()}</b>읽은 절 <small>/ 31,101</small></div><div class="stat"><b>${sm.streak}</b>연속 읽은 날</div></div>
      <p class="hint">${span >= 28 ? '최근 4주' : `최근 ${span}일`} 동안 ${recent}일차를 읽었어요. 이 속도라면 완독 예상: <b>${esc(eta)}</b></p></section>
    <section class="panel"><h2>묶음별 진척</h2><ul class="bi-secs">${secs}</ul></section>
    <section class="panel"><h2>최근 12주</h2><div class="bi-cal"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span>${cells.join('')}</div>
      <p class="muted small">진할수록 그날 많이 읽은 날이에요. 일요일 칸은 쉼의 날이라 흐리게 보여요.</p></section>`;
  const rs = biSecs(), ts = Object.values(rs).filter((x) => x > 0), tot = ts.reduce((a, b) => a + b, 0);
  if (ts.length) {
    const last = Object.keys(rs).map(Number).sort((a, b) => b - a).slice(0, 5).map((n) => `<li><span>${n}일차 ${esc(biRef(n))}</span><b>${biFmt(rs[n])}</b></li>`).join('');
    app.insertAdjacentHTML('beforeend', `<section class="panel"><h2>읽은 시간</h2>
      <div class="stats-row"><div class="stat"><b>${biFmtK(tot)}</b>합계</div><div class="stat"><b>${biFmtK(tot / ts.length)}</b>하루 평균</div><div class="stat"><b>${ts.length}</b>기록된 날</div></div>
      <ul class="bi-tl">${last}</ul><p class="muted small">읽기 확인을 누른 날의 시간이 기록돼요(화면을 보고 있는 시간만).</p></section>`);
  }
  window.scrollTo(0, 0);
}

// ---- 클릭 ----
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-bi]'); if (!el || curSubject() !== 'bi') return;
  const [k, v] = el.dataset.bi.split(':');
  if (k === 'open') return renderBiDay(+v, document.querySelector('nav button.on') && document.querySelector('nav button.on').dataset.view === 'roadmap' ? 'roadmap' : 'home');
  if (k === 'sec') { const i = +v; if (biOpen.has(i)) biOpen.delete(i); else biOpen.add(i); return renderBiRoadmap(); }
  if (k === 'back') return go(biDayBack);
  if (k === 'ok') return biConfirm(+v);
  if (k === 'next') { const n = +v; return n < BI_DAYS ? renderBiDay(n + 1, biDayBack) : go('home'); }
  if (k === 'fs') {
    const s = biS(); s.fs = Math.max(0, Math.min(BI_FS.length - 1, (s.fs == null ? 1 : s.fs) + +v)); save();
    const t = document.getElementById('bi-text'); if (t) t.style.fontSize = BI_FS[s.fs] + 'rem';
  }
});
