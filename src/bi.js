/* ============ 매일 성경 (bi) ============
   1년 1독: 성경 순서, 주 6일 × 52주 = 312일, 일요일은 쉼. 본문은 개역한글판(1961, 대한성서공회). 저작재산권은 2011-12-31 소멸(대한성서공회 안내), 성명 표시·본문 그대로 유지는 지킨다.
   화면: 홈(진척·오늘 읽을 말씀) / 읽기표(묶음별 일차 지도) / 기록(인상 구절) / 분석 / 내 정보
   데이터: bi-data.js(BI_BOOKS·BI_ABBR·BI_SECTIONS·BI_PLAN), 일차 본문은 bible/dNNN.json 을 열 때 받는다.
   기록: S.bi = { done: { 일차: 'YYYY-MM-DD' }, fs: 글자 크기 단계 }  →  서버 private/{uid}.state.biread, events(kind: bi) */
const BI_DAYS = 312;
const BI_NAV = [['home', '홈'], ['roadmap', '읽기표'], ['birec', '기록'], ['analysis', '분석'], ['share', '모임방'], ['cloud', '내 정보']];
// 성경 페이지(bible.html)에는 한국사 코드(ko.js 의 koNav)가 없어 아래 메뉴를 여기서 바꾼다(2027-01-01 묶음 분리)
let biNavOn = false;
function biNav() {
  const nav = document.querySelector('nav'); if (!nav || curSubject() !== 'bi') return;
  nav.classList.add('ko6');
  if (biNavOn) return;
  biNavOn = true;
  nav.innerHTML = BI_NAV.map(([v, t], i) => `<button data-view="${v}"${i === 0 ? ' class="on"' : ''}>${t}</button>`).join('');
}
const BI_CPM = 350;   // 눈으로 읽는 속도(1분에 글자 수) — 읽는 시간 어림용
const biS = () => (S.bi = S.bi || { done: {} }, S.bi.done = S.bi.done || {}, S.bi);
const biIsDone = (n) => !!biS().done[n];
const biSecs = () => { const s = biS(); return (s.secs = s.secs || {}); };   // 일차별 읽은 시간(초)
const biFmt = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
const biFmtK = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${Math.max(1, m)}분`; };
// 읽는 시간 막대: 일차 화면을 열면 위에 나타나 흐르고, 화면이 가려지면(다른 앱·화면 꺼짐) 멈춘다. 읽기 확인을 누르면 그 시간이 저장된다.
let biTm = null;   // { n, ms, t0 } — ms: 쌓인 시간, t0: 지금 흐르는 구간의 시작(멈춰 있으면 0)
const biElapsed = () => biTm ? (biTm.ms + (biTm.t0 ? Date.now() - biTm.t0 : 0)) / 1000 : 0;
// 읽던 곳: S.bi.pos[일차] = { b, c, v, ms, t } — 화면 맨 위에 보이는 절과 그때까지 읽은 시간. 다시 열면 거기서부터 이어 읽는다(서버 state.bipos).
const biPos = () => { const s = biS(); return (s.pos = s.pos || {}); };
function biTopVerse() {
  const ps = document.querySelectorAll('#bi-text p[data-v]'), top = 100;   // 위쪽 시간 막대 아래, 앞 절의 끝 한 줄 조각은 건너뛴다
  for (const p of ps) if (p.getBoundingClientRect().bottom > top) return p;
  return null;
}
function biPosSave(push) {
  if (!biTm || biTm.n !== biDayN || !document.getElementById('bi-text') || biIsDone(biTm.n)) return;
  const old = biPos()[biTm.n], ms = Math.round(biElapsed() * 1000);
  if (old && old.mark) biPos()[biTm.n] = { ...old, ms, t: Date.now() };   // 내가 꽂은 책갈피는 그대로 두고 시간만
  else { const p = biTopVerse(); if (!p) return; biPos()[biTm.n] = { b: +p.dataset.b, c: +p.dataset.c, v: +p.dataset.v, ms, t: Date.now() }; }
  save(); if (push && typeof cloudSync === 'function') cloudSync(null);
}
// 책갈피: 절을 한 번 누르면 옆에 「🔖 여기까지 읽음」 → 누르면 그 절 아래에 책갈피 띠. 띠를 누르면 뺄 수 있다.
const biWhere = (ps) => `${BI_BOOKS[ps.b - 1]} ${ps.c}:${ps.v}`;
function biRibbonDraw() {
  document.querySelectorAll('#bi-text .bi-ribbon').forEach((e) => e.remove());
  const ps = biPos()[biDayN]; if (!ps || !ps.mark) return null;
  const p = document.querySelector(`#bi-text p[data-b="${ps.b}"][data-c="${ps.c}"][data-v="${ps.v}"]`); if (!p) return null;
  p.insertAdjacentHTML('afterend', `<div class="bi-ribbon" data-bi="bmkoff"><span>🔖 ${esc(biWhere(ps))}까지 읽었어요</span><small>빼기 ✕</small></div>`);
  return p;
}
function biBookmark(p) {
  const n = biDayN; if (!n || biIsDone(n)) return;
  biPos()[n] = { b: +p.dataset.b, c: +p.dataset.c, v: +p.dataset.v, ms: Math.round(biElapsed() * 1000), t: Date.now(), mark: true };
  save(); if (typeof cloudSync === 'function') cloudSync(null);
  biRibbonDraw();
  if (typeof toast === 'function') toast(`🔖 ${biWhere(biPos()[n])}에 책갈피를 꽂았어요`);
}
// 책갈피 고르기는 ⏸(멈춤)을 누른 동안에만: 「책갈피 할 곳을 터치하세요!」 1초 → 절을 누르면 책갈피. 평소에는 절을 눌러도 아무 일 없다.
let biBmMode = false;
function biBmModeSet(on) {
  biBmMode = !!on; document.body.classList.toggle('bi-bmmode', biBmMode);
  if (on) {
    document.querySelectorAll('.bi-bmtip').forEach((e) => e.remove());
    const tip = document.createElement('div'); tip.className = 'bi-bmtip'; tip.textContent = '책갈피 할 곳을 터치하세요!';
    document.body.appendChild(tip); setTimeout(() => tip.remove(), 1000);
  }
}
app.addEventListener('click', (e) => {
  if (curSubject() !== 'bi' || !document.getElementById('bi-text')) return;
  if (e.target.closest('[data-bi="bmkoff"]')) {
    const ps = biPos()[biDayN]; if (ps) { delete ps.mark; ps.t = Date.now(); save(); if (typeof cloudSync === 'function') cloudSync(null); }
    biRibbonDraw(); if (typeof toast === 'function') toast('책갈피를 뺐어요'); return;
  }
  if (!biBmMode) return;
  const p = e.target.closest('#bi-text p[data-v]');
  const sel = window.getSelection();
  if (!p || biIsDone(biDayN) || (sel && !sel.isCollapsed)) return;   // 범위를 고르는 중이면 메모가 먼저
  biBmModeSet(false); biBookmark(p); biPauseSheet(biDayN);
});
function biMergePos(remote) {
  if (!remote || typeof remote !== 'object') return false;
  const d = biPos(); let ch = false;
  for (const [k, v] of Object.entries(remote)) if (v && !biIsDone(+k) && (!d[k] || (v.t || 0) > (d[k].t || 0))) { d[k] = v; ch = true; }
  return ch;
}
function biTimerStop() {
  biPosSave(true);   // 다른 화면으로 가기 전에 읽던 곳 기억
  if (biBmMode) biBmModeSet(false);
  const b = document.getElementById('bi-timebar'); if (b) b.remove();
  if (biTm && biTm.iv) { clearInterval(biTm.iv); biTm.iv = 0; }
  if (biTm && biTm.t0) { biTm.ms += Date.now() - biTm.t0; biTm.t0 = 0; }
}
function biTimerStart(n, tk) {
  biTimerStop();
  if (!biTm || biTm.n !== n) { const ps = biPos()[n]; biTm = { n, ms: ps && ps.ms ? ps.ms : 0, t0: 0, iv: 0 }; }   // 지난번에 읽은 시간부터 이어서
  biTm.hold = false;
  const bar = document.createElement('div'); bar.id = 'bi-timebar'; bar.className = 'bi-timebar';
  bar.innerHTML = '<span class="tm-ic">⏱</span><b class="tm-t">00:00</b><i class="tm-bar"><em></em></i><span class="tm-g small"></span><button type="button" class="tm-pp" aria-label="잠깐 멈춤">⏸</button>';
  document.body.appendChild(bar);
  const goal = biMin(n) * 60, t = bar.querySelector('.tm-t'), em = bar.querySelector('em'), g = bar.querySelector('.tm-g'), pp = bar.querySelector('.tm-pp');
  const tick = () => {
    if (tk !== viewToken) return biTimerStop();
    const e = biElapsed(); t.textContent = biFmt(e); em.style.width = Math.min(100, (e / goal) * 100) + '%';
    bar.classList.toggle('pause', !biTm.t0);
    g.textContent = biTm.hold ? '멈춤' : `목표 약 ${biMin(n)}분`;
    pp.textContent = biTm.hold ? '▶' : '⏸'; pp.setAttribute('aria-label', biTm.hold ? '이어 읽기' : '잠깐 멈춤');
  };
  const run = () => { if (!biTm.t0 && !biTm.hold && !document.hidden) biTm.t0 = Date.now(); };
  const halt = () => { if (biTm.t0) { biTm.ms += Date.now() - biTm.t0; biTm.t0 = 0; } };
  const vis = () => { if (tk !== viewToken) return document.removeEventListener('visibilitychange', vis); if (document.hidden) { halt(); biPosSave(true); } else run(); tick(); };
  document.addEventListener('visibilitychange', vis);
  biTm.pause = () => { biTm.hold = true; halt(); biPosSave(true); tick(); biBmModeSet(true); };   // 멈추고 책갈피 할 절을 고르게 한다
  biTm.resume = () => { biTm.hold = false; biBmModeSet(false); run(); tick(); const sh = document.getElementById('bi-pause'); if (sh) sh.remove(); };
  pp.onclick = () => (biTm.hold ? biTm.resume() : biTm.pause());
  run(); tick(); biTm.iv = setInterval(tick, 500);
}
// 잠깐 멈춤: 읽던 곳을 기억했다고 알려 주고, 바로 이어 읽거나 나중에 이어 읽기(홈으로)
function biPauseSheet(n) {
  const old = document.getElementById('bi-pause'); if (old) old.remove();
  const ps = biPos()[n], where = ps ? biWhere(ps) : '';
  const ov = document.createElement('div'); ov.className = 'modal-ov'; ov.id = 'bi-pause';
  ov.innerHTML = `<div class="modal bi-nd" role="dialog" aria-modal="true"><h4>⏸ 잠깐 멈췄어요</h4>
    <p>${ps && ps.mark ? `책갈피 <b>🔖 ${esc(where)}</b>와 읽은 시간 <b>${biFmt(biElapsed())}</b>을 기억해 두었어요.<br>다음에 열면 그 다음 절부터 이어 읽어요.`
      : `${where ? `화면 맨 위의 <b>${esc(where)}</b>와 읽은 시간 <b>${biFmt(biElapsed())}</b>을 기억해 두었어요.` : '읽은 시간을 기억해 두었어요.'}<br>다음에 이 날을 열면 여기서부터 이어 읽어요.`}</p>
    <div class="row"><button type="button" data-later>나중에 이어 읽기</button><button type="button" class="primary" data-go>▶ 지금 이어 읽기</button></div></div>`;
  ov.querySelector('[data-go]').onclick = () => biTm && biTm.resume && biTm.resume();
  ov.querySelector('[data-later]').onclick = () => { ov.remove(); go('home'); };
  document.body.appendChild(ov);
}
let biScrollT = 0;
window.addEventListener('scroll', () => { if (!biTm || !document.getElementById('bi-text')) return; clearTimeout(biScrollT); biScrollT = setTimeout(() => biPosSave(false), 800); }, { passive: true });
// 이어서 읽을 일차(2027-01-01 사용자 요청): 성경은 책 단위로 옮겨 가며 읽을 수 있다(시편부터 읽다가 잠언 뒤에 창세기로, 또는 여호수아로…).
// 그래서 기준은 「가장 최근에 읽은 일차」(done 날짜가 같으면 큰 일차) 다음의 안 읽은 일차. 그 뒤가 다 읽혔으면 1일차부터 찾는다.
// 날마다 순서 없이 읽는 경우는 따로 대비하지 않는다. 앞쪽에 안 읽은 곳이 남아 있으면 홈에 「앞에서 안 읽은 곳」을 작게 같이 보여 준다.
const biLast = () => {
  const d = biS().done; let last = 0, ld = '';
  for (const k in d) { const n = +k; if (!(n >= 1 && n <= BI_DAYS)) continue; if (d[k] > ld || (d[k] === ld && n > last)) { ld = d[k]; last = n; } }
  return last;
};
const biAfter = (n) => { const d = biS().done; for (let k = 1; k <= BI_DAYS; k++) { const m = ((n - 1 + k) % BI_DAYS) + 1; if (!d[m]) return m; } return BI_DAYS + 1; };   // n 다음의 안 읽은 일차(312 다음은 1)
const biCursor = () => biAfter(biLast());   // 아무것도 안 읽었으면 biAfter(0) = 1
const biFirstOpen = () => { for (let n = 1; n <= BI_DAYS; n++) if (!biIsDone(n)) return n; return BI_DAYS + 1; };   // 앞에서부터 첫 안 읽은 일차
const biMyWeek = () => Math.min(52, Math.ceil((biSummary().days + 1) / 6));   // 읽은 날 수로 몇 주째인지(처음부터 읽는 사람은 예전 값과 같다)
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
// 홈 진척 고리 안에 내 얼굴을 옅게(올린 사진 → 구글 사진, 없으면 비워 둠). 로그인 확인이 늦게 끝나도 그때 채운다(cloudOnAuth 가 부름)
function biAvFill() {
  const el = document.getElementById('bi-ringav'); if (!el) return;
  const u = typeof CLOUD !== 'undefined' && CLOUD.user, src = u && typeof myAvatarSrc === 'function' ? myAvatarSrc(u) : '';
  if ((el.dataset.src || '') === src) return;
  el.dataset.src = src;
  el.innerHTML = src ? `<img src="${esc(src)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
}
function renderBiHome() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  const sm = biSummary(), cur = sm.cursor, pace = biPace(), sunday = biIsSunday();
  const todayDone = Object.values(biS().done).includes(biToday());
  const cp = cur <= BI_DAYS ? biPos()[cur] : null;   // 오늘 말씀을 읽다 멈춘 곳
  let today;
  if (cur > BI_DAYS) today = `<div class="bi-today done"><b>🎉 1년 1독을 마쳤어요!</b><p class="muted">312일 동안 창세기부터 요한계시록까지 모두 읽었어요.</p></div>`;
  else if (sunday && !(pace && pace.diff < 0)) {
    const wk = biWeek(biLast() || cur), wkDays = []; for (let n = (wk - 1) * 6 + 1; n <= wk * 6; n++) wkDays.push(n);
    today = `<div class="bi-today rest"><b>🕊️ 오늘은 쉼의 날</b><p>이번 주(${wk}주차)에 읽은 말씀을 돌아보세요.</p>
      <div class="bi-wk">${wkDays.map((n) => `<button type="button" class="bi-wkd${biIsDone(n) ? ' ok' : ''}" data-bi="open:${n}"><b>${biDayOfWeek(n)}</b><small>${esc(biRefShort(n))}</small></button>`).join('')}</div>
      ${typeof biWeekMedHTML === 'function' ? biWeekMedHTML(wkDays) : ''}
      <button type="button" class="bi-sub" data-bi="open:${cur}">미리 읽기: ${cur}일차 ${esc(biRef(cur))}</button></div>`;
  } else {
    today = `<div class="bi-today"><small>${sunday ? '밀린 말씀 · ' : ''}${cur}일차 · ${biWeek(cur)}주차 ${biDayOfWeek(cur)}일</small><b>${esc(biRef(cur))}</b>
      <p class="muted">${BI_PLAN[cur - 1][5]}절 · 약 ${biMin(cur)}분${todayDone ? ' · 오늘 한 번 읽었어요' : ''}</p>
      ${cp ? `<p class="bi-resume">${cp.mark ? `🔖 ${esc(biWhere(cp))}까지 읽었어요` : `⏸ ${esc(biWhere(cp))} 부근에서 멈췄어요`} · ${biFmt((cp.ms || 0) / 1000)}</p>` : ''}
      <button type="button" class="bi-go" data-bi="open:${cur}">${cp ? '▶ 이어서 읽기' : todayDone ? '이어서 읽기' : '오늘 말씀 읽기'}</button>
      ${(() => { const f = biFirstOpen(); return f < cur ? `<button type="button" class="bi-back1" data-bi="open:${f}">↩ 앞에서 안 읽은 곳: ${f}일차 ${esc(biRef(f))}</button>` : ''; })()}</div>`;
  }
  const paceTxt = !pace ? '첫 말씀을 읽으면 오늘이 시작일이 돼요' : pace.diff === 0 ? `계획대로 가고 있어요 (시작 ${pace.start})` : pace.diff > 0 ? `계획보다 ${pace.diff}일 앞서 있어요` : `계획보다 ${-pace.diff}일 늦어요 — 일요일에 따라잡을 수 있어요`;
  app.innerHTML = `<section class="bi-home">
    <div class="bi-hero"><div class="bi-ringwrap"><span class="bi-ringav" id="bi-ringav"></span>${biRing(sm.pct)}<div class="bi-ringtx"><strong>${sm.pct}%</strong><small>${sm.days} / ${BI_DAYS}일</small></div></div>
      <div class="bi-herotx"><small>1년 1독 · 개역한글</small><b>${sm.days ? `${biMyWeek()}주차` : '시작해 볼까요?'}</b><p class="muted small">${esc(paceTxt)}</p></div></div>
    ${today}
    ${typeof biEraLineHTML === 'function' && cur <= BI_DAYS ? biEraLineHTML() : ''}
    <div class="stats-row bi-stats"><div class="stat"><b>${sm.streak}</b>연속 읽은 날</div><div class="stat"><b>${sm.chapters}</b>읽은 장 <small>/ 1,189</small></div><div class="stat"><b>${sm.books}</b>다 읽은 책 <small>/ 66</small></div></div>
    <div class="bi-testa"><div><span>구약</span><i><em style="width:${sm.ot}%"></em></i><b>${sm.ot}%</b></div><div><span>신약</span><i><em style="width:${sm.nt}%"></em></i><b>${sm.nt}%</b></div></div>
    <p class="muted small bi-note">주 6일 읽고 일요일은 쉬어요. 하루 분량은 글자 수로 고르게 나눴어요(평균 약 16분). 본문: 성경전서 개역한글판(1961) · 대한성서공회.</p>
    ${typeof pushHomeHtml === 'function' ? pushHomeHtml('bi', 'bi-push') : ''}
  </section>`;
  if (typeof pushWire === 'function') { pushWire(app); pushRefresh('bi'); }
  biAvFill();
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
      // 읽은 날 = 한 줄에 한 주(6칸) 날씬한 직사각형(2026-12-31 사용자 요청), 칸 안은 일차 숫자, 성경 책이 바뀌면 색 농도가 바뀐다.
      // 마우스를 올리면 「13일차 · 창세기 43-45장」, 휴대폰은 첫 번째 누름에 그 글, 두 번째 누름에 본문. 아직 안 읽은 날만 아래 지그재그 길로.
      const doneDays = days.filter(biIsDone), todo = days.filter((n) => !biIsDone(n));
      const wks = []; doneDays.forEach((n) => { const w = biWeek(n); let g = wks[wks.length - 1]; if (!g || g.w !== w) wks.push((g = { w, ds: [] })); g.ds.push(n); });
      const shelf = wks.length ? `<div class="bs-wrap">${wks.map((g) => `<div class="bs-row"><span class="bs-wk">${g.w}주</span><div class="bs-books">${g.ds.map((n) => `<button type="button" class="bs-bk b${BI_PLAN[n - 1][0] % 2}" data-bi="open:${n}" data-tip="${n}일차 · ${esc(biRef(n))}" aria-label="${n}일차 ${esc(biRef(n))} (읽음)">${n}</button>`).join('')}</div></div>`).join('')}</div>` : '';
      const rows = todo.map((n, k) => {
        const x = 0.5 + 0.36 * Math.sin(k * 0.95), st = biIsDone(n) ? 'done' : n === cur ? 'now' : 'next', left = x < 0.5;
        const label = `<span class="rm-lb${left ? '' : ' r'}" style="${left ? `left:calc(${x} * (100% - 56px) + 64px)` : `right:calc(${1 - x} * (100% - 56px) + 64px)`}"><b>${n}일차</b>${esc(biRef(n))}</span>`;
        const rest = biDayOfWeek(n) === 6 ? `<div class="bi-rest">🕊️ ${biWeek(n)}주차 쉼</div>` : '';
        return `<div class="rm-row"><button type="button" class="rm-n ${st}" data-bi="open:${n}" style="left:calc(${x} * (100% - 56px))" aria-label="${n}일차 ${esc(biRef(n))}">${st === 'done' ? '✓' : n}</button>${label}</div>${rest}`;
      });
      path = `${shelf}${rows.length ? `<div class="rm-path">${rows.join('')}<div class="rm-end">🏁 ${esc(name)} 다 읽기</div></div>` : `<div class="rm-end bs-end">🏁 ${esc(name)} 다 읽었어요!</div>`}`;
    }
    return `<section class="rm-ch${i === curSec ? ' cur' : ''}" style="--lc:${BI_COLORS[i]};--lt:${BI_COLORS[i]}22">
      <button type="button" class="rm-hd" data-bi="sec:${i}" aria-expanded="${open}">
        <span class="lvi">${icon}</span>
        <span class="rm-tx"><b>${esc(name)}</b><small>${esc(BI_BOOKS[b0 - 1])}${b0 === b1 ? '' : ' ~ ' + esc(BI_BOOKS[b1 - 1])} · ${days[0]}~${days[days.length - 1]}일차</small><span class="rm-pg"><i style="width:${pct}%"></i></span></span>
        <span class="rm-cnt">${done}/${days.length}<small>${pct}%</small></span><span class="rm-car">${open ? '▴' : '▾'}</span>
      </button>${path}</section>`;
  }).join('');
  app.innerHTML = `<section class="panel rm-top"><h2>1년 읽기표 <small>(${biSummary().days} / ${BI_DAYS}일 읽음)</small></h2>
    <p class="hint">묶음을 눌러 펼치고, 동그라미를 누르면 그날 말씀을 열어요. 읽은 날은 위쪽에 한 주씩 칸으로 모여요(칸을 누르면 다시 볼 수 있어요). 6일마다 하루(일요일)는 쉬어요.</p></section>${chapters}`;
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
async function renderBiDay(n, back, focus) {
  const tk = ++viewToken; stopRec(); hideTip(); session = null; biTimerStop(); biSelHide();
  biDayN = 0;   // 새 본문이 다 그려질 때까지 읽던 곳을 저장하지 않는다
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
  biDayData = D;   // 메모한 범위는 형광펜으로
  const body = D.parts.map((p) => `<h3>${esc(BI_BOOKS[p.b - 1])} ${p.c}장</h3>${p.v.map((t, i) => `<p data-b="${p.b}" data-c="${p.c}" data-v="${i + 1}"><sup>${i + 1}</sup>${biVerseHTML(t, biHLFor(n, p.b, p.c, i + 1, t.length))}</p>`).join('')}`).join('');
  document.getElementById('bi-text').innerHTML = `${body}
    <div class="bi-end" id="bi-end">${done
      ? biEndDoneHTML(n, D)
      : `<button type="button" class="bi-go" id="bi-ok" data-bi="ok:${n}" disabled>끝까지 읽으면 눌러요</button><p class="muted small">읽기 확인을 눌러야 오늘 말씀을 마칠 수 있어요.</p>`}</div>`;
  const ok = document.getElementById('bi-ok');
  if (ok) {   // 본문 맨 아래까지 내려와야 버튼이 켜진다
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ok.disabled = false; ok.textContent = '✅ 읽기 확인'; io.disconnect(); } });
    io.observe(document.getElementById('bi-end'));
  }
  biDayN = n;
  if (focus) {   // 기록에서 '본문 보기'로 왔으면 그 구절로
    const el = document.querySelector(`#bi-text p[data-b="${focus.b}"][data-c="${focus.c}"][data-v="${focus.v}"]`);
    if (el) { el.classList.add('flash'); setTimeout(() => el.scrollIntoView({ block: 'center' }), 60); }
  } else if (!done && biPos()[n] && biPos()[n].mark) {   // 내가 꽂은 책갈피: 띠를 보여 주고 그 다음 절부터
    const ps = biPos()[n], el = biRibbonDraw();
    if (el) {
      const nx = el.nextElementSibling && el.nextElementSibling.nextElementSibling;
      if (nx && nx.matches('p[data-v]')) nx.classList.add('flash');
      setTimeout(() => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90), 60);
      if (typeof toast === 'function') toast(`🔖 ${biWhere(ps)}까지 읽었어요 · 다음 절부터 이어 읽어요`);
    }
  } else if (!done && biPos()[n]) {   // 지난번에 멈춘 곳부터 이어 읽기
    const ps = biPos()[n], el = document.querySelector(`#bi-text p[data-b="${ps.b}"][data-c="${ps.c}"][data-v="${ps.v}"]`);
    if (el && el !== document.querySelector('#bi-text p[data-v]')) {
      el.classList.add('flash');
      setTimeout(() => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 80), 60);
      if (typeof toast === 'function') toast(`지난번 읽던 곳(${BI_BOOKS[ps.b - 1]} ${ps.c}:${ps.v})부터 이어 읽어요`);
    }
  }
}
let biDayN = 0;
let biDayBack = 'home';
// 읽기를 마친 본문 맨 아래: 마친 날 · 오늘의 묵상 · 새 시대 안내 · 다음 말씀
function biEndDoneHTML(n, D) {
  const done = biS().done[n];
  return `<p class="bi-donemsg">✓ ${esc(done)}에 읽었어요${biSecs()[n] ? ` · ${biFmt(biSecs()[n])}` : ''}</p>${typeof biMedHTML === 'function' ? biMedHTML(n, D) + biEraTeaserHTML(n) : ''}<button type="button" class="bi-go" data-bi="next:${n}">${biSummary().days < BI_DAYS ? `다음 말씀 (${biAfter(n)}일차)` : '홈으로'}</button>`;
}
function biConfirm(n) {
  const s = biS(); if (s.done[n]) return;
  const before = Object.values(s.done).filter((d) => d === biToday()).length;
  s.done[n] = biToday();
  // 밤부(2026-12-28): 그날 첫 일차 20, 같은 날 더 읽은 일차마다 10 · 6일 연속마다 보너스
  if (typeof bamOnce === 'function') { const g = bamOnce('bi:read:' + n, before ? BAM_RULE.biMore : BAM_RULE.biRead), sk = typeof streakPay === 'function' ? streakPay('bi') : 0;
    if (g || sk) setTimeout(() => toast(`🎋 +${g + sk}${sk ? ` (🔥 ${streakToday('bi').n}일 연속 보너스 ${sk})` : ''}`, 'good'), 1400); }
  if (biTm && biTm.n === n) { const sec = Math.round(biElapsed()); if (sec >= 5) biSecs()[n] = sec; biTimerStop(); biTm = null; }
  delete biPos()[n];   // 다 읽었으니 '읽던 곳'은 지운다
  save();
  if (typeof cloudSync === 'function') cloudSync({ kind: 'bi', day: n });
  const sm = biSummary();
  const msg = sm.days >= BI_DAYS ? '1년 1독을 마쳤어요! 🎉' : biDayOfWeek(n) === 6 ? `${biWeek(n)}주차를 마쳤어요. 내일은 쉼의 날이에요 🕊️` : `${n}일차를 마쳤어요 · 연속 ${sm.streak}일`;
  if (typeof toast === 'function') toast(msg);
  if (typeof biCheer === 'function') setTimeout(() => biCheer(n), 700);   // 3·10·100일, 한 주·한 달, 마지막 주, 책을 다 읽은 날 등 격려 팝업(bi-extra.js)
  const end = document.getElementById('bi-end');
  if (end && biDayN === n && biDayData) { end.innerHTML = biEndDoneHTML(n, biDayData); end.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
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
  if (el.classList.contains('bs-bk') && matchMedia('(hover: none)').matches && !el.classList.contains('tip')) {   // 휴대폰: 첫 누름은 이름표만
    app.querySelectorAll('.bs-bk.tip').forEach((x) => x.classList.remove('tip')); el.classList.add('tip'); return;
  }
  const [k, v] = el.dataset.bi.split(':');
  if (k === 'notes') return renderBiNotes();
  if (k === 'recs') return go('birec');
  if (k === 'nopen') { const x = biNotes()[v]; if (x) return renderBiDay(x.day, 'birec', { b: x.b1, c: x.c1, v: x.v1 }); return; }
  if (k === 'nedit') { const x = biNotes()[v]; if (x) biNoteDialog(x); return; }
  if (k === 'nshare') { const x = biNotes()[v]; if (x) biShare(x); return; }
  if (k === 'ndel') return biNoteDelete(v);
  if (k === 'open') return renderBiDay(+v, document.querySelector('nav button.on') && document.querySelector('nav button.on').dataset.view === 'roadmap' ? 'roadmap' : 'home');
  if (k === 'sec') { const i = +v; if (biOpen.has(i)) biOpen.delete(i); else biOpen.add(i); return renderBiRoadmap(); }
  if (k === 'back') { if (biDayBack === 'birec') { go('birec'); return renderBiNotes(); } return go(biDayBack); }
  if (k === 'ok') return biConfirm(+v);
  if (k === 'next') { const n = +v; return biSummary().days < BI_DAYS ? renderBiDay(biAfter(n), biDayBack) : go('home'); }
  if (k === 'fs') {
    const s = biS(); s.fs = Math.max(0, Math.min(BI_FS.length - 1, (s.fs == null ? 1 : s.fs) + +v)); save();
    const t = document.getElementById('bi-text'); if (t) t.style.fontSize = BI_FS[s.fs] + 'rem';
  }
});

/* ---- 인상 구절(메모) ----
   본문에서 손가락으로 범위를 고르고 떼면 아래에 「메모 저장」 막대가 뜬다 → 구절 + 짧은 인상을 저장하고, 원하면 공유한다.
   S.bi.notes = { id: { id, day, b1, c1, v1, b2, c2, v2, ref, quote, memo, at, up, del? } }  → 서버 state.binotes (id 별로 up 이 새로운 쪽을 남긴다) */
const biNotes = () => { const s = biS(); return (s.notes = s.notes || {}); };
const biNoteList = () => Object.values(biNotes()).filter((x) => x && !x.del).sort((a, b) => b.at - a.at);
// 형광펜: 이 일차의 메모들이 칠한 글자 범위. 절마다 [시작, 끝] 목록 (o1·o2 가 없는 예전 메모는 절 전체)
const biKey = (b, c, v) => b * 1e6 + c * 1e3 + v;   // 절 순서 비교용
function biHLFor(n, b, c, v, len) {
  const k = biKey(b, c, v), out = [];
  biNoteList().filter((x) => x.day === n).forEach((x) => {
    const k1 = biKey(x.b1, x.c1, x.v1), k2 = biKey(x.b2, x.c2, x.v2);
    if (k < k1 || k > k2) return;
    const s = k === k1 && x.o1 != null ? x.o1 : 0, e = k === k2 && x.o2 != null ? x.o2 : len;
    if (e > s) out.push([s, Math.min(e, len)]);
  });
  return out.sort((p, q) => p[0] - q[0]).reduce((m, r) => { const l = m[m.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else m.push(r); return m; }, []);
}
function biVerseHTML(t, hl) {
  let h = '', i = 0;
  hl.forEach(([s, e]) => { h += esc(t.slice(i, s)) + `<mark class="bi-hl">${esc(t.slice(s, e))}</mark>`; i = e; });
  return h + esc(t.slice(i));
}
let biDayData = null;
function biPaintHL() {   // 메모를 저장·지운 뒤 본문의 형광펜을 다시 칠한다(스크롤 위치는 그대로)
  if (!biDayData) return;
  const vs = {}; biDayData.parts.forEach((p) => p.v.forEach((t, i) => { vs[`${p.b}:${p.c}:${i + 1}`] = t; }));
  document.querySelectorAll('#bi-text p[data-v]').forEach((p) => {
    const { b, c, v } = p.dataset, t = vs[`${b}:${c}:${v}`]; if (t == null) return;
    p.innerHTML = `<sup>${v}</sup>` + biVerseHTML(t, biHLFor(biDayN, +b, +c, +v, t.length));
  });
}
// p 안에서 (node, offset) 까지 본문 글자 수(절 번호 제외)
function biOffsetIn(p, node, off) {
  const rr = document.createRange(); rr.selectNodeContents(p); rr.setEnd(node, off);
  const f = rr.cloneContents(); f.querySelectorAll('sup, .bi-bmchip').forEach((e) => e.remove());
  return f.textContent.length;
}
function biRefOf(x) {
  if (x.b1 !== x.b2) return `${BI_ABBR[x.b1 - 1]} ${x.c1}:${x.v1} - ${BI_ABBR[x.b2 - 1]} ${x.c2}:${x.v2}`;
  const bk = BI_BOOKS[x.b1 - 1];
  if (x.c1 !== x.c2) return `${bk} ${x.c1}:${x.v1}-${x.c2}:${x.v2}`;
  return x.v1 === x.v2 ? `${bk} ${x.c1}:${x.v1}` : `${bk} ${x.c1}:${x.v1}-${x.v2}`;
}
function biMergeNotes(remote) {
  if (!remote || typeof remote !== 'object') return false;
  const d = biNotes(); let ch = false;
  for (const [k, v] of Object.entries(remote)) if (v && (!d[k] || (v.up || 0) > (d[k].up || 0))) { d[k] = v; ch = true; }
  return ch;
}
const biNoteSync = () => { save(); if (typeof cloudSync === 'function') cloudSync(null); };

// 고른 범위 → 절 범위와 인용문
function biSelInfo() {
  const box = document.getElementById('bi-text'), sel = window.getSelection();
  if (!box || !sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0).cloneRange();
  if (!box.contains(r.commonAncestorContainer)) return null;
  // 낱말 중간에서 시작·끝났으면 낱말 단위로 넓힌다 ("하나님|이 가라사대" → "하나님이 가라사대")
  if (r.startContainer.nodeType === 3) { const t = r.startContainer.data; let i = r.startOffset; while (i > 0 && !/\s/.test(t[i - 1])) i--; r.setStart(r.startContainer, i); }
  if (r.endContainer.nodeType === 3) { const t = r.endContainer.data; let i = r.endOffset; while (i > 0 && i < t.length && !/\s/.test(t[i])) i++; r.setEnd(r.endContainer, i); }
  const ps = [...box.querySelectorAll('p[data-v]')].filter((p) => r.intersectsNode(p));
  if (!ps.length) return null;
  const f = r.cloneContents(); f.querySelectorAll('sup, h3, .bi-end, .bi-ribbon, .bi-bmchip').forEach((e) => e.remove());
  const parts = f.querySelector('p') ? [...f.childNodes].map((nd) => nd.textContent) : [f.textContent];
  const quote = parts.map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ');
  if (quote.length < 2) return null;
  const a = ps[0].dataset, z = ps[ps.length - 1].dataset;
  const vlen = (p) => { const f = p.cloneNode(true); f.querySelectorAll('sup, .bi-bmchip').forEach((e) => e.remove()); return f.textContent.length; };
  const o1 = ps[0].contains(r.startContainer) ? biOffsetIn(ps[0], r.startContainer, r.startOffset) : 0;
  const o2 = ps[ps.length - 1].contains(r.endContainer) ? biOffsetIn(ps[ps.length - 1], r.endContainer, r.endOffset) : vlen(ps[ps.length - 1]);
  const x = { day: biDayN, b1: +a.b, c1: +a.c, v1: +a.v, b2: +z.b, c2: +z.c, v2: +z.v, o1, o2, quote };
  x.ref = biRefOf(x);
  return x;
}
let biSelT = 0, biSelCur = null;
function biSelHide() { const b = document.getElementById('bi-selbar'); if (b) b.remove(); biSelCur = null; }
function biSelCheck() {
  const info = curSubject() === 'bi' ? biSelInfo() : null;
  if (!info) return biSelHide();
  biSelCur = info;
  let bar = document.getElementById('bi-selbar'); const fresh = !bar;
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'bi-selbar'; bar.className = 'bi-selbar';
    bar.innerHTML = '<span class="sb-ref"></span><button type="button" class="sb-no">닫기</button><button type="button" class="sb-ok">✏️ 메모 저장</button>';
    bar.querySelector('.sb-ok').onclick = () => { const x = biSelCur; biSelHide(); try { window.getSelection().removeAllRanges(); } catch (e) { /* 무시 */ } if (x) biNoteDialog(x); };
    bar.querySelector('.sb-no').onclick = () => { biSelHide(); try { window.getSelection().removeAllRanges(); } catch (e) { /* 무시 */ } };
    document.body.appendChild(bar);
  }
  bar.querySelector('.sb-ref').textContent = info.ref;
  biSelPlace(bar, fresh);
}
// 막대는 고른 범위 바로 아래, 본문 패널 폭에 맞춘다(휴대폰 선택 손잡이에 가리지 않게 조금 띄움)
function biSelPlace(bar, fresh) {
  const sel = window.getSelection(), txt = document.getElementById('bi-text');
  if (!sel || !sel.rangeCount || !txt) return;
  const rr = sel.getRangeAt(0).getBoundingClientRect(), pan = (txt.closest('.panel') || txt).getBoundingClientRect();
  const w = Math.min(pan.width, window.innerWidth - 20), left = Math.max(10, pan.left + (pan.width - w) / 2);
  bar.classList.add('at');
  bar.style.left = `${Math.round(left + window.scrollX)}px`; bar.style.width = `${Math.round(w)}px`;
  bar.style.top = `${Math.round(rr.bottom + window.scrollY + 28)}px`;
  const b = bar.getBoundingClientRect();
  if (fresh && b.bottom > window.innerHeight - 8) window.scrollBy({ top: b.bottom - window.innerHeight + 16, behavior: 'smooth' });
}
// 손가락(또는 마우스)을 뗀 뒤, 선택 손잡이로 범위를 고치는 동안에는 기다렸다가 멈추면 묻는다
document.addEventListener('selectionchange', () => { clearTimeout(biSelT); biSelT = setTimeout(biSelCheck, 600); });
['touchend', 'mouseup'].forEach((t) => document.addEventListener(t, () => { clearTimeout(biSelT); biSelT = setTimeout(biSelCheck, 350); }));

function biShareText(x) {
  return `“${x.quote}”\n— ${x.ref} (개역한글판, 대한성서공회)${x.memo ? `\n\n${x.memo}` : ''}`;
}
async function biShare(x) {
  const text = biShareText(x);
  const pay = () => { if (x.med && typeof bamOnce === 'function') { const g = bamOnce('bi:medshare:' + x.med, BAM_RULE.biShare); if (g) setTimeout(() => toast(`공유했어요 🎋 +${g}`, 'good'), 600); } };   // 묵상 한 줄을 공유하면 5
  if (navigator.share) {   // 휴대폰: 카카오톡·밴드·메시지·메일·블로그 앱 등 공유 창
    try { await navigator.share({ title: `인상 구절 · ${x.ref}`, text }); pay(); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  pay();
  let copied = false;
  try { await navigator.clipboard.writeText(text); copied = true; } catch (e) { /* 무시 */ }
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal bi-nd" role="dialog" aria-modal="true"><h4>공유하기</h4>
    <p class="muted small">${copied ? '글을 복사했어요. 카카오톡·밴드·블로그 등에 붙여 넣으세요.' : '아래 글을 길게 눌러 복사한 뒤 붙여 넣으세요.'}</p>
    <textarea readonly rows="6"></textarea>
    <div class="row"><a class="btn-like" href="mailto:?subject=${encodeURIComponent('인상 구절 · ' + x.ref)}&body=${encodeURIComponent(text)}">✉️ 이메일</a><a class="btn-like" href="sms:?&body=${encodeURIComponent(text)}">💬 문자</a><button type="button" class="primary" data-x>닫기</button></div></div>`;
  ov.querySelector('textarea').value = text;
  ov.querySelector('[data-x]').onclick = () => ov.remove();
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov);
}
// 저장 창: 구절 + 인상 메모 / 저장 · 저장하고 공유 · 취소
function biNoteDialog(x) {
  const isNew = !x.id;
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal bi-nd" role="dialog" aria-modal="true"><h4>${isNew ? '인상 구절 메모' : '메모 고치기'}</h4>
    <blockquote class="bi-q"><b></b><span></span></blockquote>
    <textarea rows="4" maxlength="500" placeholder="이 말씀에서 받은 인상을 짧게 적어 보세요 (안 적어도 돼요)"></textarea>
    <div class="row bi-nd-btns"><button type="button" data-no>취소</button><button type="button" data-share>저장하고 공유</button><button type="button" class="primary" data-ok>저장</button></div></div>`;
  ov.querySelector('.bi-q b').textContent = x.ref;
  ov.querySelector('.bi-q span').textContent = x.quote;
  const ta = ov.querySelector('textarea'); ta.value = x.memo || '';
  const store = () => {
    const now = Date.now();
    const rec = { ...x, id: x.id || now.toString(36) + Math.random().toString(36).slice(2, 6), memo: ta.value.trim(), at: x.at || now, up: now };
    biNotes()[rec.id] = rec; biNoteSync();
    // 오늘의 묵상 「내 한 줄 남기기」로 글을 적어 저장하면 10 (일차마다 한 번)
    if (rec.med && rec.memo && typeof bamOnce === 'function') { const g = bamOnce('bi:mednote:' + rec.med, BAM_RULE.biNote); if (g) setTimeout(() => toast(`한 줄을 남겼어요 🎋 +${g}`, 'good'), 300); }
    return rec;
  };
  const after = () => {
    if (document.getElementById('bi-text')) biPaintHL();   // 본문 화면이면 형광펜으로 칠한다
    else if (document.getElementById('bi-notes')) renderBiNotes();
  };
  ov.querySelector('[data-no]').onclick = () => ov.remove();
  ov.querySelector('[data-ok]').onclick = () => { store(); ov.remove(); after(); if (typeof toast === 'function') toast('인상 구절을 저장했어요 · 기록 탭에서 볼 수 있어요'); };
  ov.querySelector('[data-share]').onclick = () => { const r = store(); ov.remove(); after(); biShare(r); };
  document.body.appendChild(ov);
  setTimeout(() => ta.focus(), 50);
}
async function biNoteDelete(id) {
  const x = biNotes()[id]; if (!x) return;
  if (!(await askConfirm(`「${x.ref}」 메모를 지울까요?`, { ok: '지우기', no: '취소' }))) return;
  biNotes()[id] = { id, del: true, up: Date.now() }; biNoteSync(); renderBiNotes();
}

// ---- 기록 탭 ----
function renderBiRecords() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop(); biSelHide();
  const ns = biNoteList(), last = ns[0];
  app.innerHTML = `<section class="panel"><h2>기록</h2>
    <button type="button" class="bi-frame" data-bi="notes">
      <span class="bf-ic">✏️</span>
      <span class="bf-tx"><b>인상 구절 <small>${ns.length}개</small></b>
        ${last ? `<span class="bf-last">${esc(last.ref)} · “${esc(last.quote.length > 40 ? last.quote.slice(0, 40) + '…' : last.quote)}”</span>` : '<span class="bf-last muted">아직 없어요. 본문에서 구절을 손가락으로 길게 눌러 고르면 메모할 수 있어요.</span>'}
      </span><span class="bf-go">›</span></button></section>`;
  window.scrollTo(0, 0);
}
function renderBiNotes() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop(); biSelHide();
  const ns = biNoteList();
  const fmtD = (t) => { const d = new Date(t); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };
  app.innerHTML = `<section class="panel" id="bi-notes"><div class="det-head"><button class="back-btn" data-bi="recs" aria-label="기록으로" title="기록으로">←</button><h2>인상 구절 <small class="muted">${ns.length}개</small></h2></div>
    ${ns.length ? ns.map((x) => `<article class="bi-note">
      <div class="bn-h"><b>${esc(x.ref)}</b><small class="muted">${fmtD(x.at)} · ${x.day}일차</small></div>
      <blockquote>${esc(x.quote)}</blockquote>
      ${x.memo ? `<p class="bn-m">${esc(x.memo)}</p>` : ''}
      <div class="bn-b"><button type="button" data-bi="nopen:${x.id}">본문 보기</button><button type="button" data-bi="nshare:${x.id}">공유</button><button type="button" data-bi="nedit:${x.id}">고치기</button><button type="button" data-bi="ndel:${x.id}">지우기</button></div>
    </article>`).join('') : '<p class="muted">아직 저장한 인상 구절이 없어요. 말씀을 읽다가 마음에 남는 구절을 손가락으로 길게 눌러 범위를 고르고 떼면 「메모 저장」이 나와요.</p>'}
  </section>`;
  window.scrollTo(0, 0);
}