'use strict';
/* ============ 계정 · 진척 공유 (Firebase Auth + Firestore) ============
   - 설정(window.CN_CONFIG.firebase)이 없으면 아무 것도 하지 않는다.
   - 서버 연결이 막혀도 앱의 학습 기능은 그대로 동작한다(저장 실패는 무시).
   - 컬렉션
       public/{uid}              이름·진척률 등 '간단한 진척' (로그인한 모두가 읽기)
       private/{uid}             이메일·상세 상태·생년·성별·밤부(포인트) (본인·관리자만 읽기)
       private/{uid}/events/{id} 학습 이력 한 건씩 (본인·관리자만 읽기)
   ===================================================================== */
const CLOUD = { rooms: {}, scope: 'all', sort: 'pct', user: null, err: null, busy: false, msg: '', loading: false };
const FB_VER = '10.12.2';
const FB_SCRIPTS = ['app', 'auth', 'firestore'].map((n) => `https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${n}-compat.js`);

const cloudConfigured = () => !!(window.CN_CONFIG && window.CN_CONFIG.firebase && window.CN_CONFIG.firebase.apiKey);


/* ---- 이 기기가 보낸 Firestore 읽기·쓰기 횟수 (관리자 페이지에서 합산해 보는 추정치) ---- */
const OPS_KEY = 'cn-ops-v1';
const opsDay = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
function opsLoad() { try { return JSON.parse(localStorage.getItem(OPS_KEY)) || {}; } catch (e) { return {}; } }
function opsAdd(kind, n) {
  try {
    const o = opsLoad(), day = opsDay();
    if (!o.cur || o.cur.d !== day) { o.prev = o.cur || null; o.cur = { d: day, r: 0, w: 0 }; }
    o.cur[kind] += n; localStorage.setItem(OPS_KEY, JSON.stringify(o));
  } catch (e) { /* 저장 불가 환경은 무시 */ }
}
const opsSnapshot = () => { const o = opsLoad(); return { opsToday: o.cur || null, opsPrev: o.prev || null }; };
// doc()/collection()이 돌려주는 참조의 get·set·update·delete·add 를 감싸 횟수를 센다 (성공한 호출만)
function opsMeter(ref) {
  const sz = (r) => (r && typeof r.size === 'number' ? Math.max(1, r.size) : 1);
  for (const m of ['get', 'set', 'update', 'delete', 'add']) {
    if (typeof ref[m] !== 'function') continue;
    const f = ref[m].bind(ref);
    ref[m] = async (...a) => { const r = await f(...a); opsAdd(m === 'get' ? 'r' : 'w', m === 'get' ? sz(r) : 1); return r; };
  }
  return ref;
}
function opsWrapDb(db) {
  const doc = db.doc.bind(db), col = db.collection.bind(db);
  db.doc = (...a) => opsMeter(doc(...a)); db.collection = (...a) => opsMeter(col(...a));
  return db;
}

function cloudLoadScript(src) {
  return new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = src; sc.onload = resolve; sc.onerror = () => reject(new Error('load ' + src));
    document.head.appendChild(sc);
  });
}
let cloudInitP = null;
function initCloud() {
  if (cloudInitP) return cloudInitP;
  cloudInitP = (async () => {
    if (!cloudConfigured()) throw new Error('not-configured');
    if (!window.firebase) { for (const u of FB_SCRIPTS) await cloudLoadScript(u); }
    if (!firebase.apps.length) firebase.initializeApp(window.CN_CONFIG.firebase);
    CLOUD.auth = firebase.auth(); CLOUD.db = opsWrapDb(firebase.firestore());
    CLOUD.auth.onAuthStateChanged((u) => cloudOnAuth(u));
    if (typeof CLOUD.auth.getRedirectResult === 'function') CLOUD.auth.getRedirectResult().catch((e) => { CLOUD.redirectErr = e; });   // 구글 로그인 리다이렉트 복귀
    return true;
  })().catch((e) => { cloudInitP = null; CLOUD.err = e; throw e; });
  return cloudInitP;
}

const FRIENDLY = {
  'auth/email-already-in-use': '이미 가입된 이메일입니다. 로그인해 주세요.',
  'auth/invalid-email': '이메일 형식이 올바르지 않습니다.',
  'auth/weak-password': '비밀번호는 6자 이상으로 해 주세요.',
  'auth/user-not-found': '가입되지 않은 이메일입니다.',
  'auth/wrong-password': '비밀번호가 맞지 않습니다.',
  'auth/invalid-credential': '이메일 또는 비밀번호가 맞지 않습니다.',
  'auth/too-many-requests': '시도가 너무 많습니다. 잠시 후 다시 해 주세요.',
  'auth/network-request-failed': '인터넷 연결을 확인해 주세요.',
  'auth/unauthorized-domain': '이 주소가 Firebase 승인 도메인에 없습니다. FIREBASE-SETUP.md의 4번 단계를 확인하세요.',
  'auth/account-exists-with-different-credential': '같은 이메일로 다른 방식의 계정이 이미 있습니다. 처음 가입한 방식(이메일 또는 구글)으로 로그인해 주세요.',
  'auth/popup-closed-by-user': '구글 로그인 창이 닫혔습니다. 다시 눌러 주세요.',
  'auth/cancelled-popup-request': '구글 로그인 창이 닫혔습니다. 다시 눌러 주세요.',
  'auth/operation-not-allowed': '구글 로그인이 아직 켜져 있지 않습니다(Firebase 콘솔 → Authentication → 로그인 방법).',
  'auth/web-storage-unsupported': '이 브라우저는 로그인 정보를 저장할 수 없습니다. 쿠키·사이트 데이터 차단을 확인해 주세요.',
  'auth/requires-recent-login': '보안을 위해 다시 로그인한 뒤 시도해 주세요.',
  'auth/email-change-needs-verification': '새 이메일로 확인 메일을 보냈습니다.',
  'permission-denied': '서버 접근 권한이 없습니다(Firestore 규칙을 확인하세요).',
};
const cloudErrText = (e) => FRIENDLY[e && e.code] || ('오류: ' + ((e && e.message) || e));

// 지금 상태에서 만든 '간단한 진척' 요약
function cloudSummary() {
  const dates = Object.keys(S.completed).sort();
  const sc = Object.values(S.checks || {}).filter((v) => typeof v === 'number');
  return {
    cursor: S.cursor,
    skip: skipN(), own: ownDone(),   // 건너뛴(인정) 일차 · 직접 학습한 일차(순위는 직접 학습 기준)
    pct: Math.round(Math.min(100, (S.cursor / TOTAL_SESSIONS) * 100) * 10) / 10,
    week: Math.min(TOTAL_WEEKS, weekOf(S.cursor)),
    level: levelOfCursor(S.cursor),
    score: sc.length ? Math.round(sc.reduce((x, y) => x + y, 0) / sc.length) : null,
    hsk: (() => { const v = Object.values(S.hsk || {}).filter((x) => typeof x === 'number'); return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null; })(),
    streak: streak(),
    studyDays: dates.length,
    last: dates[dates.length - 1] || '',
  };
}


/* ---- 생년·성별 (선택 입력) ---- */
const GENDER_LABEL = { m: '남성', f: '여성' };
function profileFields(prof) {
  prof = prof || {};
  const yMax = new Date().getFullYear() - 5, opts = ['<option value="">선택 안 함</option>'];
  for (let y = yMax; y >= 1930; y--) opts.push(`<option value="${y}"${+prof.birthYear === y ? ' selected' : ''}>${y}년</option>`);
  return `<label>태어난 해 (선택)<select id="cl-birth">${opts.join('')}</select></label>
      <label>성별 (선택)<select id="cl-gender"><option value="">선택 안 함</option><option value="m"${prof.gender === 'm' ? ' selected' : ''}>남성</option><option value="f"${prof.gender === 'f' ? ' selected' : ''}>여성</option></select></label>
      <label>휴대폰 번호 (선택)<input id="cl-phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="010-1234-5678" value="${esc(prof.phone || '')}"></label>`;
}
// 휴대폰 번호: 숫자만 모아 010-1234-5678 꼴로. 비었으면 '', 형식이 틀리면 null
function phoneFmt(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (!d) return '';
  if (!/^01[016789]\d{7,8}$/.test(d)) return null;
  return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}
function phoneWire() {   // 입력하는 동안 하이픈을 자동으로 넣는다
  const el = document.getElementById('cl-phone'); if (!el) return;
  el.addEventListener('input', () => {
    const d = el.value.replace(/\D/g, '').slice(0, 11);
    el.value = d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : d.length < 11 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  });
}
const phoneBad = () => phoneFmt((document.getElementById('cl-phone') || {}).value) === null;
function readProfileFields() {
  const by = parseInt((document.getElementById('cl-birth') || {}).value, 10), g = (document.getElementById('cl-gender') || {}).value;
  return { birthYear: by >= 1900 && by <= new Date().getFullYear() ? by : null, gender: g === 'm' || g === 'f' ? g : null, phone: phoneFmt((document.getElementById('cl-phone') || {}).value) || '' };
}


/* ============ 과목별 어댑터 ============
   '내 정보'의 첫 프레임(레벨·진척·성적), 순위, 방은 과목마다 다르다. 공통 화면 코드는 아래 어댑터만 거쳐서 과목 값을 얻는다.
   새 과목(예: 일본어)은 SUBJ_ADAPTER.ja 만 채우면 된다.
     summary()          서버에 올릴 '간단한 진척' (순위표·방 멤버 문서에 저장)
     hero(sm)           첫 프레임 HTML          sorts  순위 정렬 기준 [[키, 이름]…]   sortVal(r, 키)  정렬값
     cols / row(r, i)   순위표 머리글 / 한 줄     levelScope  '같은 레벨' 범위 사용 여부
   서버 위치: 중국어 public/{uid} (예전 그대로) · 그 밖의 과목 subjrank/{과목}/members/{uid} · 방 rooms/{코드}(subject 필드, 없으면 중국어) */
const rankCol = (sj) => (sj === 'zh' ? 'public' : `subjrank/${sj}/members`);
const statBox = (v, t) => `<div class="stat"><b>${v}</b>${t}</div>`;
function koCloudSummary() {
  const k = koSummary();   // 푼 문제 = 문제 수, 정답 = 처음 풀 때 맞힌 문제(2026-12-31: 푼 횟수·지금 맞힌 상태를 섞어 218·166 처럼 보이던 것 → 분석 「누적」과 같은 기준)
  return { solved: k.tried, correct: k.first, rate: k.tried ? Math.round(((k.first ?? k.correct) / k.tried) * 100) : null, explained: k.unlocked.length, lvl: k.level || 0 };
}
function tpCloudSummary() {
  const k = tpSummary();   // 푼 문제 = 문제 수, 정답 = 처음 풀 때 맞힌 문제(2026-12-31: 푼 횟수·지금 맞힌 상태를 섞어 218·166 처럼 보이던 것 → 분석 「누적」과 같은 기준)
  return { solved: k.tried, correct: k.first, rate: k.tried ? Math.round(((k.first ?? k.correct) / k.tried) * 100) : null, explained: k.unlocked.length, lvl: k.level || 1 };
}
const SUBJ_ADAPTER = {
  zh: {
    live: true, levelScope: true,
    summary: () => cloudSummary(),
    hero: (sm) => { const L = LV(sm.level); return `<div class="hero-row">${typeof bamFaceCard === 'function' ? bamFaceCard() : ''}<div class="lv-card" style="--lc:${L.color};--lt:${L.tint}"><span class="lv-ic">${L.icon}</span>
      <div><b>${L.name}</b><small>${esc(L.title)} · ${esc(L.hsk)}</small></div></div></div>
    <div class="stats-row">${statBox(sm.pct + '%', '진척률')}${statBox(sm.cursor, '완료 일차')}${statBox(sm.score == null ? '-' : sm.score, '평균 성적')}${statBox(sm.hsk == null ? '-' : sm.hsk, 'HSK 모의')}${statBox(sm.streak, '연속 학습일')}</div>`; },
    note: '학습을 마칠 때마다 진척률이 서버에 자동 저장됩니다. (성적 = 주간 점검 점수의 평균)',
    sorts: [['pct', '진척율 순'], ['score', '성적 순']],
    sortVal: (r, k) => (k === 'score' ? (r.score == null ? -1 : r.score) : (r.own ?? ((r.cursor || 0) - (r.skip || 0)))),   // 진척 순위는 직접 학습한 일차로
    tie: (r) => r.own ?? ((r.cursor || 0) - (r.skip || 0)),
    cols: (detail) => `<th>#</th><th>이름</th><th>레벨</th><th>진척률</th><th>완료</th><th>성적</th><th>연속</th>${detail ? '<th>주간 점검</th>' : ''}<th>최근 학습</th>`,
    row: (r, i, detail) => { const Lr = LV(r.lv); const ck = Object.entries(r.checks || {}).sort((a, b) => a[0] - b[0]).map(([w, sc]) => `${w}주 ${sc}`).join(', ') || '-';
      return `<td>${i + 1}</td><td class="rk-nm">${rkAv(r)}${esc(r.name || '-')}</td><td title="${Lr.name}">${Lr.icon} ${Lr.name}</td><td>${r.pct ?? 0}%</td><td>${r.own ?? ((r.cursor || 0) - (r.skip || 0))}일차${r.skip ? `<small class="muted" title="건너뛴 일차"> +↷${r.skip}</small>` : ''}</td><td>${r.score == null ? '-' : r.score}</td><td>${r.streak ?? 0}일</td>${detail ? `<td>${esc(ck)}</td>` : ''}<td>${esc(r.last || '-')}</td>`; },
  },
  ko: {
    live: true, levelScope: false,
    summary: () => koCloudSummary(),
    hero: (sm) => `<div class="ko-lvcard">${koAvatar(sm.lvl || 0, 72)}<div class="ko-lvtxt"><small>내 급수</small><b>${sm.lvl ? esc(koLvName(sm.lvl)) : '아직 없음'}</b><span class="muted small">${sm.lvl ? esc(koLvFull(sm.lvl)) : ''}</span></div></div>
      <div class="stats-row ko-one">${statBox(sm.solved, '푼 문제')}${statBox(sm.correct, '정답')}${statBox(sm.rate == null ? '-' : sm.rate + '%', '첫 도전 정답률')}${statBox(sm.explained, '해설 본 수')}</div>`,
    note: '',
    sorts: [['correct', '정답 수 순'], ['rate', '정답률 순']],
    sortVal: (r, k) => (k === 'rate' ? (r.rate == null ? -1 : r.rate) : (r.correct || 0)),
    tie: (r) => r.correct || 0,
    cols: () => '<th>#</th><th>이름</th><th>급수</th><th>푼 문제</th><th>정답</th><th>정답률</th><th>해설</th>',
    row: (r, i) => `<td>${i + 1}</td><td class="rk-nm">${rkAv(r)}${esc(r.name || '-')}</td><td>${r.lvl ? esc(koLvFull(r.lvl)) : '-'}</td><td>${r.solved ?? 0}</td><td>${r.correct ?? 0}</td><td>${r.rate == null ? '-' : r.rate + '%'}</td><td>${r.explained ?? 0}</td>`,
  },
  tp: {
    live: true, levelScope: false,
    summary: () => tpCloudSummary(),
    hero: (sm) => `<div class="ko-lvcard">${tpAvatar(sm.lvl || 1, 72)}<div class="ko-lvtxt"><small>내 급수 (연습 기준)</small><b>${esc(tpLvName(sm.lvl || 1))}</b><span class="muted small">${esc(tpLvFull(sm.lvl || 1))}</span></div></div>
      <div class="stats-row ko-one">${statBox(sm.solved, '푼 문제')}${statBox(sm.correct, '정답')}${statBox(sm.rate == null ? '-' : sm.rate + '%', '첫 도전 정답률')}${statBox(sm.explained, '해설 본 수')}</div>`,
    note: '',
    sorts: [['correct', '정답 수 순'], ['rate', '정답률 순']],
    sortVal: (r, k) => (k === 'rate' ? (r.rate == null ? -1 : r.rate) : (r.correct || 0)),
    tie: (r) => r.correct || 0,
    cols: () => '<th>#</th><th>이름</th><th>급수</th><th>푼 문제</th><th>정답</th><th>정답률</th><th>해설</th>',
    row: (r, i) => `<td>${i + 1}</td><td class="rk-nm">${rkAv(r)}${esc(r.name || '-')}</td><td>${r.lvl ? esc(tpLvFull(r.lvl)) : '-'}</td><td>${r.solved ?? 0}</td><td>${r.correct ?? 0}</td><td>${r.rate == null ? '-' : r.rate + '%'}</td><td>${r.explained ?? 0}</td>`,
  },
  bi: {   // 매일 성경: 전체 순위는 없고(Firebase 규칙에 subjrank/bi 가 없다) 모임방(rooms, subject 'bi')만 있다
    live: true, levelScope: false, roomsOnly: true,
    summary: () => (typeof biSummary === 'function' ? biSummary() : {}),
    hero: (sm) => `<div class="stats-row ko-one">${statBox((sm.pct ?? 0) + '%', '진척률')}${statBox(sm.days ?? 0, '읽은 일차')}${statBox(sm.chapters ?? 0, '읽은 장')}${statBox(sm.streak ?? 0, '연속 읽은 날')}</div>`,
    note: '말씀을 읽고 「읽기 확인」을 누를 때마다 서버에 자동 저장됩니다.',
    sorts: [['days', '읽은 일차 순'], ['streak', '연속 읽은 날 순']],
    sortVal: (r, k) => (k === 'streak' ? (r.streak || 0) : (r.days || 0)),
    tie: (r) => r.days || 0,
    cols: () => '<th>#</th><th>이름</th><th>진척</th><th>읽음</th><th>연속</th><th>최근</th>',
    row: (r, i) => { const u = r.updated && r.updated.toDate ? r.updated.toDate() : null;
      return `<td>${i + 1}</td><td class="rk-nm">${rkAv(r)}${esc(r.name || '-')}</td><td>${Math.round(r.pct || 0)}%</td><td>${r.days ?? 0}일</td><td>${r.streak ?? 0}일</td><td>${u ? `${u.getMonth() + 1}/${u.getDate()}` : '-'}</td>`; },
  },
  ma: {   // 중학 수학: 전체 순위 없음(규칙에 subjrank/ma 가 없다), 모임방(rooms, subject 'ma')만 — 2026-12-28
    live: true, levelScope: false, roomsOnly: true,
    summary: () => (typeof maSummary === 'function' ? maSummary() : {}),
    hero: (sm) => `<div class="stats-row ko-one">${statBox((sm.pct ?? 0) + '%', '진척률')}${statBox(sm.solved ?? 0, '푼 문제')}${statBox(sm.rate == null ? '-' : sm.rate + '%', '첫 도전 정답률')}${statBox(sm.streak ?? 0, '연속 학습일')}</div>`,
    note: '문제를 풀 때마다 기록이 서버에 저장되어 다른 기기에서 이어서 풀 수 있어요.',
    sorts: [['solved', '푼 문제 순'], ['rate', '정답률 순']],
    sortVal: (r, k) => (k === 'rate' ? (r.rate == null ? -1 : r.rate) : (r.solved || 0)),
    tie: (r) => r.solved || 0,
    cols: () => '<th>#</th><th>이름</th><th>푼 문제</th><th>정답률</th><th>연속</th>',
    row: (r, i) => `<td>${i + 1}</td><td class="rk-nm">${rkAv(r)}${esc(r.name || '-')}</td><td>${r.solved ?? 0}</td><td>${r.rate == null ? '-' : r.rate + '%'}</td><td>${r.streak ?? 0}일</td>`,
  },
  ja: {
    live: false, levelScope: false,   // 준비 중: 일본어 담당자(Paul)가 summary/hero/sorts/cols/row 를 채우면 서버 저장·순위·방이 함께 켜진다
    summary: () => ({}),
    hero: () => '<p class="muted">일본어 학습 정보는 준비 중입니다.</p>',
    note: '일본어 과목은 준비 중입니다.',
    sorts: [['name', '이름 순']],
    sortVal: () => 0, tie: () => 0,
    cols: () => '<th>#</th><th>이름</th>',
    row: (r, i) => `<td>${i + 1}</td><td class="rk-nm">${rkAv(r)}${esc(r.name || '-')}</td>`,
  },
};
const adapterOf = (sj) => SUBJ_ADAPTER[sj] || SUBJ_ADAPTER.zh;
const roomSubj = (code) => (CLOUD.roomSubj && CLOUD.roomSubj[code]) || 'zh';   // 예전에 만든 방(subject 없음)은 중국어 방
// 내가 이 기기에서 올릴 수 있는 과목 요약인가 (중국어는 학습 데이터가 있는 페이지에서만)
// 중국어 페이지(zh.html)에는 한국사·TOPIK·성경 코드(ko-tp 묶음)를 싣지 않는다(2026-12-22, 여는 속도).
// 그 페이지에서는 그 과목 기록을 서버와 합치지도, 서버에 올리지도 않는다 → 서버 값은 그대로 두고, 그 과목 페이지에서 합친다.
const otherOn = () => typeof koSummary === 'function';   // 한국사·TOPIK 코드(ko-tp 묶음)가 있는 페이지
const biOn = () => typeof biMerge === 'function';   // 성경 코드(bi 묶음)가 있는 페이지 — 2027-01-01 부터 bible.html 에만
const canSummarize = (sj) => adapterOf(sj).live && (sj === 'zh' ? !!curriculum : sj === 'ma' ? typeof maSummary === 'function' : sj === 'bi' ? biOn() : otherOn());

async function cloudPush(event) {
  const u = CLOUD.user; if (!u || !CLOUD.db) return;
  try {
    const ts = firebase.firestore.FieldValue.serverTimestamp();
    const name = u.displayName || (u.email || '').split('@')[0];
    const subs = activeSubjects(), zhOn = canSummarize('zh');
    const sm = zhOn ? cloudSummary() : null;
    if (zhOn && subs.includes('zh') && !S.rankHide) await CLOUD.db.doc(`public/${u.uid}`).set({ name, av: avatarPub(u), ...sm, updated: ts });
    for (const sj of subs) {   // 중국어 말고 다른 과목은 과목별 순위 문서에 따로 올린다
      // 순위 문서가 없는 과목(roomsOnly: 성경·중학 수학)은 쓰지 않는다. 한 과목이 실패해도 아래 기록 저장은 계속(2026-12-23: subjrank/ma 쓰기가 규칙에 막혀 수학 기록 전체가 안 올라가던 문제)
      if (sj !== 'zh' && sj !== 'iv' && sj !== 'is' && !adapterOf(sj).roomsOnly && !S.rankHide && canSummarize(sj)) { try { await CLOUD.db.doc(`${rankCol(sj)}/${u.uid}`).set({ name, av: avatarPub(u), ...adapterOf(sj).summary(), updated: ts }); } catch (e) { CLOUD.rankErr = e; } }
    }
    for (const dj of ['bi', 'ma']) if (subs.includes(dj) && (dj === 'ma' || biOn())) {   // 모임방 초대 목록(같은 과목 사용자끼리 이름·사진만): 성경·중학 수학
      try { if (S.inviteHide) await CLOUD.db.doc(`dir/${dj}/members/${u.uid}`).delete(); else await CLOUD.db.doc(`dir/${dj}/members/${u.uid}`).set({ name, av: avatarPub(u), updated: ts }); } catch (e) { /* 규칙이 아직 없으면 건너뜀 */ }
    }
    const bam = B(); if (!bam.uid) bam.uid = u.uid; save();
    const prof = S.profile || {};
    await CLOUD.db.doc(`private/${u.uid}`).set(maAttach(otherStrip({
      email: u.email || '', provider: ((u.providerData && u.providerData[0] && u.providerData[0].providerId) || 'password'), name,
      birthYear: prof.birthYear || 0, gender: prof.gender || null,
      ...(CLOUD.phoneDirty ? { phone: prof.phone || '' } : {}),   // 휴대폰 번호는 사용자가 바꾼 때만(관리자가 고친 번호를 덮지 않게)
      bam: bam.bal, bamTotal: bam.total,
      ...(zhOn ? { ...sm, checks: S.checks || {}, state: { cursor: S.cursor, skip: S.skip || null, startAsked: !!S.startAsked, zhw: S.zhw || {}, completed: S.completed, checks: S.checks || {}, progress: S.progress || null, pre: S.pre || {}, preSkip: !!S.preSkip, bam, srs: S.srs || {}, koq: (S.ko && S.ko.q) || {}, kodays: (S.ko && S.ko.days) || {}, kodd: (S.ko && S.ko.dd) || {}, koread: (S.ko && S.ko.read) || {}, tpq: (S.tp && S.tp.q) || {}, tpread: (S.tp && S.tp.read) || {}, tplang: (S.tp && S.tp.lang) || null, biread: (S.bi && S.bi.done) || {}, bisecs: (S.bi && S.bi.secs) || {}, binotes: (S.bi && S.bi.notes) || {}, bipos: (S.bi && S.bi.pos) || {} } } : { state: { bam, biread: (S.bi && S.bi.done) || {}, bisecs: (S.bi && S.bi.secs) || {}, binotes: (S.bi && S.bi.notes) || {}, bipos: (S.bi && S.bi.pos) || {}, koq: (S.ko && S.ko.q) || {}, kodays: (S.ko && S.ko.days) || {}, kodd: (S.ko && S.ko.dd) || {}, koread: (S.ko && S.ko.read) || {}, tpq: (S.tp && S.tp.q) || {}, tpread: (S.tp && S.tp.read) || {}, tplang: (S.tp && S.tp.lang) || null } }),   // 중국어 진도는 중국어 페이지에서만 올린다
      ...(otherOn() ? { ko: koSummary(), tp: tpSummary() } : {}),
      ...(typeof biSummary === 'function' && S.bi ? { bi: biSummary() } : {}),
      ...(CLOUD.subjDirty ? { subjects: cleanSubjects(S.subjects) } : {}),
      ...opsSnapshot(),
      updated: ts,
    })), { merge: true });
    CLOUD.subjDirty = false; CLOUD.phoneDirty = false;
    for (const code of Object.keys(CLOUD.rooms || {})) {   // 내가 들어간 방에도 그 방 과목의 내 현황 갱신
      const sj = roomSubj(code); if (!canSummarize(sj)) continue;
      try { await CLOUD.db.doc(`rooms/${code}/members/${u.uid}`).set({ name, av: avatarPub(u), ...adapterOf(sj).summary(), ...(sj === 'zh' ? { checks: S.checks || {} } : {}), updated: ts }, { merge: true }); } catch (e) { /* 방이 없어졌거나 권한 없음 */ }
    }
    if (event) await CLOUD.db.collection(`private/${u.uid}/events`).add({ ...event, at: Date.now(), ts, subj: curSubject(), ...(zhOn ? { cursor: S.cursor } : {}) });
    CLOUD.err = null;
  } catch (e) { CLOUD.err = e; }
}
// ko-tp 묶음이 없는 페이지는 한국사·TOPIK, bi 묶음이 없는 페이지는 성경 기록을 올리지 않는다(merge 저장이라 서버 값이 그대로 남는다)
// 중학 수학 기록은 ma 묶음이 있는 페이지(math.html)에서만 올린다(다른 페이지의 오래된 기록이 덮지 않게)
function maAttach(doc) {
  if (typeof maState !== 'function' || !S.ma) return doc;
  doc.state = { ...(doc.state || {}), ...maState() }; doc.ma = maSummary();
  return doc;
}
function otherStrip(doc) {
  if (!doc.state) return doc;
  if (!otherOn()) ['koq', 'kodays', 'kodd', 'koread', 'tpq', 'tpread', 'tplang'].forEach((k) => { delete doc.state[k]; });
  if (!biOn()) ['biread', 'bisecs', 'binotes', 'bipos'].forEach((k) => { delete doc.state[k]; });   // 성경 기록은 성경 페이지에서만 합치고 올린다
  return doc;
}
// 학습 한 번이 끝날 때 app.js의 finish()가 호출한다
function cloudSync(event) { if (CLOUD.user) cloudPush(event); }

// 학습 기록·밤부·한국사·과목·프로필을 처음 상태로 (표시 설정 panda·pen 은 유지)
function localReset() {
  const keep = { panda: S.panda, pen: S.pen };
  Object.keys(S).forEach((k) => delete S[k]);
  Object.assign(S, defaultState(), keep);
  try { sessionStorage.removeItem('cn-login-skip'); } catch (e) { /* 무시 */ }
  save();
  if (typeof session !== 'undefined') session = null;
}
const cloudSkipped = () => { try { return sessionStorage.getItem('cn-login-skip') === '1'; } catch (e) { return false; } };
async function cloudOnAuth(u) {
  const first = !CLOUD.authSeen; CLOUD.authSeen = true;
  const prevUser = CLOUD.user;
  CLOUD.user = u || null;
  // 이 기기의 학습 기록은 '주인 계정'의 것이다. 로그아웃하면 지우고, 다른 계정으로 로그인하면 앞 사람 기록을 넘기지 않는다(서버에는 그대로 남아 있다).
  const owner = S.dataUid || B().uid || null;
  if ((!u && prevUser) || (u && owner && owner !== u.uid)) { localReset(); if (!u) { subjAuth = false; updateTitle(); } }
  if (u) S.dataUid = u.uid;
  subjAuth = !!u;
  if (u && onHub()) {   // 시작 페이지: 로그인돼 있으면 서버에서 내 과목만 읽어 '과목 선택' 창을 띄운다(마지막 과목으로 자동 이동하지 않음, 학습 기록은 건드리지 않음)
    try {
      const snap = await CLOUD.db.doc(`private/${u.uid}`).get(), sd = snap.exists ? snap.data() : null;
      if (sd && Array.isArray(sd.subjects) && sd.subjects.length) { S.subjects = cleanSubjects(sd.subjects); S.subjectsUid = u.uid; }
    } catch (e) { /* 서버를 못 읽으면 이 기기에 저장된 과목으로 */ }
    save(); return hubStart();
  }
  if (!u) updateTitle();
  if (u && CLOUD.splash && document.querySelector('.welcome')) {   // 앱을 켠 직후 자동 로그인 확인 → 잠깐 인사하고 본 화면으로
    CLOUD.splash = false;
    document.querySelectorAll('.modal-ov[data-splash] [data-no]').forEach((b) => b.click());   // 확인 중 팝업이 떠 있으면 닫기(로그인되었으니 그대로 진행)
    const hill = document.querySelector('.welcome .wl-hill');
    const nm = u.displayName || (u.email || '').split('@')[0];
    if (hill) hill.innerHTML = `<p class="wl-hi">${esc(nm)}님, 어서 오세요!</p>`;
    CLOUD.greeting = true; CLOUD.greetAt = Date.now();   // 과목을 서버에서 확인한 뒤 splashProceed()가 다음 화면으로 보낸다
  }
  let changed = false;
  if (u) {
    try {
      const snap = await CLOUD.db.doc(`private/${u.uid}`).get();
      const sd = snap.exists ? snap.data() : null;
      if (sd && sd.status === 'suspended') {   // 관리자가 이용을 중단한 계정: 로그아웃시키고 안내
        CLOUD.splash = false;
        try { await CLOUD.auth.signOut(); } catch (e) { /* 무시 */ }
        askConfirm('이 계정은 현재 이용이 중단되어 있어요.\n문의는 관리자에게 해 주세요.', { ok: '확인', no: '닫기' });
        return;
      }
      const st = sd ? (sd.state || null) : null;
      // 밤부: 다른 계정으로 쌓은 것은 가져오지 않고, 같은 계정이면 더 최근에 바뀐(rev가 큰) 쪽을 쓴다
      const sb = st && st.bam;
      if (B().uid && B().uid !== u.uid) { S.bam = sb || null; B(); }
      else if (sb && (sb.rev || 0) > B().rev) { S.bam = sb; B(); changed = true; }
      B().uid = u.uid;
      if (st && (st.pre || st.preSkip) && preMerge(st.pre, st.preSkip)) { save(); changed = true; }
      if (st && st.startAsked && !S.startAsked) { S.startAsked = true; save(); }
      if (st && st.zhw && typeof st.zhw === 'object') { S.zhw = S.zhw || {}; Object.entries(st.zhw).forEach(([k, v]) => { if (v && (!S.zhw[k] || (v.at || '') > (S.zhw[k].at || ''))) S.zhw[k] = v; }); save(); }   // 중급 작문
      if (st && st.koq && otherOn() && koMerge(st.koq)) { save(); changed = true; }
      if (st && (st.kodays || st.kodd) && otherOn() && koMergeDays(st.kodays, st.kodd)) { save(); changed = true; }
      if (st && st.koread && otherOn() && koMergeRead(st.koread)) { save(); changed = true; }
      if (st && st.tpq && otherOn() && tpMerge(st.tpq)) { save(); changed = true; }
      if (st && st.tpread && otherOn() && tpMergeRead(st.tpread)) { save(); changed = true; }
      if (st && st.bipos && typeof biMergePos === 'function' && biMergePos(st.bipos)) { save(); changed = true; }   // 읽다 멈춘 곳
      if (st && st.binotes && typeof biMergeNotes === 'function' && biMergeNotes(st.binotes)) { save(); changed = true; }   // 인상 구절 메모
      if (st && st.bisecs && typeof biMergeSecs === 'function' && biMergeSecs(st.bisecs)) { save(); changed = true; }
      if (st && (st.maq || st.madays) && typeof maMerge === 'function' && maMerge(st)) { save(); changed = true; }   // 중학 수학
      if (st && st.biread && typeof biMerge === 'function' && biMerge(st.biread)) { save(); changed = true; }   // 다른 기기에서 읽은 성경 일차
      if (st && st.tplang && otherOn() && !(S.tp && S.tp.lang)) { S.tp = S.tp || { q: {} }; S.tp.lang = st.tplang; save(); changed = true; }   // PC·휴대폰에서 푼 한국사 기록(급수 포함)을 합친다
      // 학습할 과목: 서버 값이 있으면 그대로, 없으면 방금 가입 때 고른 것 → 이 계정으로 저장해 둔 것 → 중국어만
      if (sd && Array.isArray(sd.subjects) && sd.subjects.length) { S.subjects = cleanSubjects(sd.subjects); CLOUD.subjDirty = false; }
      else { S.subjects = cleanSubjects(CLOUD.pendingSubjects || (S.subjectsUid === u.uid ? S.subjects : null)); CLOUD.subjDirty = true; }
      CLOUD.pendingSubjects = null; S.subjectsUid = u.uid;
      if (S.profileUid && S.profileUid !== u.uid && !(sd && (sd.birthYear || sd.gender || sd.phone))) S.profile = null;   // 같은 기기에서 앞 사람의 생년·성별이 새 계정으로 넘어가지 않게
      S.profileUid = u.uid;
      if (sd && sd.chatMute && typeof sd.chatMute === 'object') S.chatMute = { ...sd.chatMute };   // 모임방별 알림 끄기
    if (sd && typeof sd.photo === 'string') S.photo = sd.photo ? { uid: u.uid, data: sd.photo, thumb: sd.photoThumb || '' } : null;   // 프로필 사진(직접 올린 것): 서버 값이 기준
      else if (S.photo && S.photo.uid !== u.uid) S.photo = null;
      if (sd && (sd.birthYear || sd.gender || sd.phone) && !(S.profile && (S.profile.birthYear || S.profile.gender || S.profile.phone))) S.profile = { birthYear: sd.birthYear || null, gender: sd.gender || null, phone: sd.phone || '' };
      if (sd && typeof sd.phone === 'string' && !CLOUD.phoneDirty) { S.profile = S.profile || { birthYear: null, gender: null }; S.profile.phone = sd.phone; }   // 서버 번호가 기준(다른 기기·관리자가 고친 번호)
      else if (S.profile && S.profile.phone && !(sd && typeof sd.phone === 'string')) CLOUD.phoneDirty = true;   // 서버에 아직 없는 번호(예전 버전에서 적은 것)는 올린다
      save();
      if (typeof biAvFill === 'function') biAvFill();   // 성경 홈을 먼저 그렸으면 사진만 채움
      subjAuth = true; updateTitle(); splashProceed();
      if (curriculum && st && Number(st.cursor) > S.cursor && (S.cursor === 0 || await askConfirm(`서버에 더 진행된 기록(${st.cursor}일차 완료)이 있습니다.\n이 기기에 불러올까요?\n(현재 이 기기: ${S.cursor}일차 완료)`))) {
        S.cursor = Number(st.cursor);
        S.skip = st.skip || null;
        S.completed = Object.assign({}, S.completed, st.completed || {});
        S.checks = Object.assign({}, S.checks, st.checks || {});
        S.progress = st.progress || null;
        save(); changed = true;
      }
      if (curriculum && st && st.srs && typeof st.srs === 'object') {   // 서버에 백업된 배운 단어(복습 카드): 이 기기에 없는 것만 보태고, 있는 것은 더 높은 상자를 쓴다
        Object.entries(st.srs).forEach(([zh, c]) => { const m = S.srs[zh]; if (!m) { S.srs[zh] = c; changed = true; } else if ((c.box || 0) > (m.box || 0)) { S.srs[zh] = c; changed = true; } });
        save();
      }
      if (curriculum && await srsRebuild()) changed = true;
    } catch (e) { CLOUD.err = e; }
    if (S.subjectsUid !== u.uid) { S.subjects = cleanSubjects(CLOUD.pendingSubjects); CLOUD.pendingSubjects = null; S.subjectsUid = u.uid; save(); }   // 서버를 못 읽었고 다른 계정의 과목이 남아 있는 경우
    subjAuth = true; updateTitle(); splashProceed();
    await cloudLoadRooms();
    if (typeof chatWatch === 'function') chatWatch();
    if (typeof inviteWatch === 'function') inviteWatch();
    await cloudPush({ kind: 'login' });
  } else {
    CLOUD.rooms = {};
    if (typeof chatReset === 'function') chatReset();
    if (typeof inviteWatch === 'function') inviteWatch();
    if (CLOUD.wantStart && document.querySelector('.welcome')) { CLOUD.wantStart = false; CLOUD.splash = false; renderCloudOut('up'); return; }   // 확인 중에 '시작하기'를 눌렀고 저장된 로그인이 없다 → 계정 만들기
  }
  if (SUBJECT_PAGES && PAGE_SUBJECT && !session && !document.querySelector('.welcome')) {   // 과목 페이지 지키기: 이 과목이 없는 계정·로그아웃 상태는 알맞은 페이지로
    const subs = activeSubjects();
    if (u && !subs.includes(PAGE_SUBJECT)) return chooseSubject(subs[0]);
    if (!u && (onSubjectPage() || PAGE_SUBJECT === 'zh') && CLOUD.authSeen && !document.getElementById('cl-form')) { location.replace('index.html'); return; }   // 중국어도 계정이 있어야 쓴다(2026-12-27)
  }
  if (!PAGE_SUBJECT && u && !activeSubjects().includes(S.subject) && !session && !document.querySelector('.welcome') && !document.querySelector('nav button[data-view="cloud"].on')) { S.subject = activeSubjects()[0]; save(); updateTitle(); go('home'); return; }   // 이 계정에 없는 과목 화면이 떠 있으면 첫 과목으로
  if (document.querySelector('nav button[data-view="cloud"].on')) renderCloud();
  else if (changed && !session && !document.querySelector('.welcome') && document.querySelector('nav button[data-view="home"].on')) renderHome();
}

/* ---------- 화면 ---------- */
const fmtTime = (ms) => { if (!ms) return '-'; const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const KIND_LABEL = { real: '진도 학습', free: '복습·미리보기', practice: '복습 카드', login: '로그인', ko: '한국사 문제', koexp: '한국사 해설 열람', tp: '한국어 문제', tpexp: '한국어 해설 열람', bi: '성경 읽기' };

async function renderCloud() {
  const tk = ++viewToken;
  CLOUD.shareNow = !!CLOUD.wantShare; CLOUD.wantShare = false;   // 한국사 '나눔방' 탭에서 왔는지
  if (!cloudConfigured()) {
    app.innerHTML = `<section class="panel"><h2>함께 학습하기</h2>
      <p>가입하면 진척률이 서버에 저장되고, 다른 학습자의 진척 현황을 볼 수 있습니다.</p>
      <p class="hint">아직 서버가 연결되어 있지 않습니다. 관리자가 FIREBASE-SETUP.md 순서대로 서버를 만든 뒤 설정 값을 넣으면 이 화면이 열립니다. 그 전에도 학습은 지금처럼 이 기기에서 그대로 쓸 수 있습니다.</p></section>`;
    return;
  }
  app.innerHTML = '<section class="panel"><p class="muted">서버에 연결하는 중…</p></section>';
  try { await initCloud(); } catch (e) {
    if (tk !== viewToken) return;
    app.innerHTML = `<section class="panel"><h2>서버에 연결할 수 없습니다</h2><p class="hint">인터넷이 연결되어 있는지, 회사·학교 보안이 외부 주소(gstatic.com, firebaseio.com 등)를 막고 있지 않은지 확인해 주세요. 학습 기능은 그대로 사용할 수 있습니다.</p>
      <div class="row"><button id="cl-retry">다시 시도</button></div></section>`;
    document.getElementById('cl-retry').onclick = renderCloud;
    return;
  }
  if (tk !== viewToken) return;
  CLOUD.user ? renderCloudIn(tk) : renderCloudOut('in');
}

// 로그인이 확인된 뒤: 과목이 1개면 그 과목 화면으로, 2개 이상이면 '시작하기' 자리에 과목 콤보박스를 놓는다
function splashProceed() {
  if (!CLOUD.greeting) return;
  CLOUD.greeting = false;
  const subs = activeSubjects();
  if (subs.length > 1) {
    const hill = document.querySelector('.welcome .wl-hill'); if (!hill) return;
    hill.insertAdjacentHTML('beforeend', `<select id="wl-subj" class="wl-btn wl-select" aria-label="과목 선택"><option value="" disabled selected>과목을 선택하세요</option>${subs.map((id) => `<option value="${id}">${esc(subjName(id))}</option>`).join('')}</select>`);
    document.getElementById('wl-subj').onchange = (e) => chooseSubject(e.target.value);
    return;
  }
  const wait = Math.max(0, GREET_MS - (Date.now() - CLOUD.greetAt));   // 인사 문구는 1초간 보여 준다
  setTimeout(() => { if (document.querySelector('.welcome') && !session) chooseSubject(subs[0]); }, wait);
}
const GREET_MS = 1000;

/* ---- 시작 화면 테마: 계절·기념일별로 그림을 바꿔 끼운다 ----
 * 새 테마 추가 방법: assets/ 에 그림(JPG, 562x990)을 넣고 아래 목록에 한 줄을 추가한다.
 *   from/to = 'MM-DD'(기간), imgs = { boy:'파일이름', girl:'파일이름' } 또는 { any:'파일이름' } (확장자 제외)
 *   fx = 'leaf'(떨어지는 잎) | 'snow'(눈), mask/origin = 숨쉬기 움직임을 줄 판다 위치 */
const WELCOME_THEMES = [
  { id: 'dec', from: '12-01', to: '12-31', imgs: { boy: 'welcome_dec_boy', girl: 'welcome_dec_girl' }, fx: 'snow',
    mask: 'ellipse 30% 24% at 50% 55.5%', origin: '50% 71%' },
];
const WELCOME_DEFAULT = { id: 'spring', imgs: { any: 'welcome' }, fx: 'leaf', mask: 'ellipse 37% 22% at 47% 49.5%', origin: '46% 65%' };   // 초봄·기본
function welcomeTheme() {
  const m = /theme=(\w+)/.exec(location.hash);                       // 확인용: 주소 끝에 #theme=dec
  if (m) { const t = WELCOME_THEMES.find((x) => x.id === m[1]); if (t) return t; if (m[1] === 'spring') return WELCOME_DEFAULT; }
  const wear = (typeof B === 'function') && B().wear;                // 옷장에서 고른 옷(보유한 것만)
  if (wear && B().owned[wear]) { if (wear === 'spring') return WELCOME_DEFAULT; const w = WELCOME_THEMES.find((x) => x.id === wear); if (w) return w; }
  const d = new Date(), md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return WELCOME_THEMES.find((t) => (t.from <= t.to ? md >= t.from && md <= t.to : md >= t.from || md <= t.to)) || WELCOME_DEFAULT;
}
// 판다 종류: 설정(랜덤/남자 판다/여자 판다). 랜덤이면 앱을 켤 때마다 무작위로 고른다.
function welcomeVariant() {
  const pref = S.panda || 'random', m = /panda=(boy|girl)/.exec(location.hash);
  if (m) return m[1];
  if (pref === 'boy' || pref === 'girl') return pref;
  if (pref === 'gender') { const g = (S.profile || {}).gender; if (g === 'm') return 'boy'; if (g === 'f') return 'girl'; }
  if (!CLOUD.variant) CLOUD.variant = Math.random() < 0.5 ? 'boy' : 'girl';
  return CLOUD.variant;
}
// 그림 파일 이름(확장자 제외). 앱 안에 들어 있으면 그것을, 아니면 images/ 폴더에서 내려받는다.
function welcomePick() {
  const t = welcomeTheme(), v = welcomeVariant();
  return { theme: t, key: t.imgs[v] || t.imgs.any };
}
function loadWelcomeImg(key) {
  return new Promise((resolve, reject) => {
    const IMG = window.CN_IMG || {};
    if (IMG[key]) return resolve(IMG[key]);
    // 절대 주소로: CSS 변수(--wl)의 url() 은 그 변수를 쓰는 스타일시트(static/style-*.css) 위치 기준으로 풀리기 때문
    const url = new URL('images/' + key + '.jpg', document.baseURI).href;
    const im = new Image();
    im.onload = () => resolve(url);
    im.onerror = () => reject(new Error('이미지 없음: ' + key));
    im.src = url;
  });
}

// 앱을 켜면 가장 먼저 보이는 화면. 자동 로그인이 확인되면 잠깐 인사 후 홈으로, 아니면 '시작하기'로 홈으로 간다.
function startSplash() {
  if (/nosplash/.test(location.hash)) return go('home');
  try { if (sessionStorage.getItem('cn-skip-splash') === '1') { sessionStorage.removeItem('cn-skip-splash'); return go('home'); } } catch (e) { /* 무시 */ }   // 다른 과목 페이지에서 넘어온 경우엔 인사 화면 없이
  CLOUD.splash = true; CLOUD.splashAt = Date.now();
  renderWelcome();
}
// 시작 페이지 인사 화면의 글자 모음: '하루 15분'을 여러 나라 글자·크기·각도로 흩어 놓는다
function hubWords() {
  const W = [   // [글자, 글꼴 종류, 기울기(도), 위치 left%, top%, 크기 배수, 색 번호]  — 판다 머리 위(위쪽 약 40%)에 모은다
    ['每天15分钟', 'sans', -6, 3, 0, 1.45, 0], ['毎日15分', 'sans', 5, 58, 2, 1.2, 1], ['하루 15분', 'kr', -3, 12, 24, 2.1, 2],
    ['每日十五分', 'serif', 6, 3, 52, 1.2, 3], ['一日十五分', 'serif', -7, 54, 46, 1.2, 0], ['15 minutes a day', 'en', -3, 22, 74, 1.1, 1],
  ];
  return `<div class="hub-words" aria-label="하루 15분 · 每天15分钟 · 毎日15分 · 15 minutes a day">${W.map(([t, f, r, x, y, sz, c], i) =>
    `<span class="hw hw-${f} hw-c${c}" style="left:${x}%;top:${y}%;--s:${sz};--r:${r}deg;animation-delay:${-i * 0.9}s">${t}</span>`).join('')}</div>`;
}
function renderWelcome() {
  let { theme, key } = welcomePick();
  const fallbackKey = WELCOME_DEFAULT.imgs.any;
  document.querySelectorAll('nav button').forEach((b) => b.classList.remove('on'));
  const leaves = [[12, 11, 0], [30, 14, -5], [58, 10, -2], [76, 13, -8], [90, 12, -4]].map(([x, d, dl], k) =>
    `<i class="wl-leaf" style="left:${x}%;animation-duration:${d}s;animation-delay:${dl}s;--sw:${k % 2 ? 1 : -1}"></i>`).join('');
  const sparks = [[24, 36, 0], [80, 50, -1.2], [13, 54, -2.1], [70, 33, -0.6]].map(([x, y, dl]) =>
    `<i class="wl-spark" style="left:${x}%;top:${y}%;animation-delay:${dl}s">✦</i>`).join('');
  // 그림은 나중에 도착해도 되도록 화면 틀(제목·버튼)을 먼저 그린다
  app.innerHTML = `<section class="welcome img loading" data-theme="${theme.id}" data-fx="${theme.fx}" style="--mk:${theme.mask};--org:${theme.origin}">
    <div class="wl-fx" aria-hidden="true"><div class="wl-panda"></div>${leaves}${sparks}</div>
    <div class="wl-top">${onHub() ? hubWords() : '<h2>你好!<br>중국어 시작하기</h2><p>하루 15분, 2년이면 대화가 됩니다</p>'}</div>
    <div class="wl-hill">
      <button id="wl-start" class="wl-btn">시작하기</button>
      <div class="wl-links"><button id="wl-in" class="wl-link">이미 계정이 있어요</button><span>·</span><button id="wl-up" class="wl-link">계정 만들기</button></div>
    </div></section>`;
  const sec = app.querySelector('.welcome');
  const apply = (src, th) => {
    if (!sec.isConnected) return;
    sec.style.setProperty('--wl', `url('${src}')`);
    sec.style.backgroundImage = 'var(--wl)';
    sec.classList.remove('loading');
    if (th !== theme) { theme = th; sec.dataset.theme = th.id; sec.dataset.fx = th.fx; sec.style.setProperty('--mk', th.mask); sec.style.setProperty('--org', th.origin); }
  };
  loadWelcomeImg(key).then((src) => apply(src, theme)).catch(() =>      // 못 받으면 기본(앱에 들어 있는) 그림으로
    loadWelcomeImg(fallbackKey).then((src) => apply(src, WELCOME_DEFAULT)).catch(() => { sec.classList.remove('loading', 'img'); sec.insertAdjacentHTML('afterbegin', `<div class="wl-stage">${pandaSVG('wave')}</div>`); }));
  document.getElementById('wl-start').onclick = () => {   // 2026-12-27: 계정 없이는 시작할 수 없다 → 로그인돼 있으면 본 화면, 아니면 계정 만들기
    if (CLOUD.user) { CLOUD.splash = false; return go('home'); }
    if (cloudConfigured() && !CLOUD.authSeen) {   // 저장된 로그인을 아직 확인 중: 끝나면 알아서 넘어간다(있으면 인사 후 본 화면, 없으면 계정 만들기)
      CLOUD.wantStart = true; const b = document.getElementById('wl-start'); if (b) { b.textContent = '로그인 확인 중…'; b.disabled = true; }
      const fail = () => { if (CLOUD.authSeen || !b || !b.isConnected) return; CLOUD.wantStart = false; b.disabled = false; b.textContent = '다시 시도';
        const h = document.querySelector('.welcome .wl-hill'); if (h && !h.querySelector('.wl-err')) h.insertAdjacentHTML('beforeend', '<p class="wl-err">서버에 연결하지 못했어요. 인터넷 연결을 확인한 뒤 다시 눌러 주세요.</p>'); };
      initCloud().catch(fail); setTimeout(fail, 15000); return;
    }
    CLOUD.splash = false; renderCloudOut('up');
  };
  document.getElementById('wl-in').onclick = () => { CLOUD.splash = false; renderCloudOut('in'); };
  document.getElementById('wl-up').onclick = () => { CLOUD.splash = false; renderCloudOut('up'); };
}

/* ---- 구글 로그인 ---- */
const IN_APP_RE = /KAKAOTALK|NAVER\(inapp|DaumApps|FBAN|FBAV|Instagram|Line\/|; wv\)/i;
const inAppBrowser = () => IN_APP_RE.test(navigator.userAgent || '');
const isStandalone = () => { try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
async function cloudGoogle() {
  const provider = new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  if (isStandalone()) return CLOUD.auth.signInWithRedirect(provider);   // 홈 화면에 추가한 앱은 팝업이 막히는 경우가 많다
  try { return await CLOUD.auth.signInWithPopup(provider); }
  catch (e) { if (e && e.code === 'auth/popup-blocked') return CLOUD.auth.signInWithRedirect(provider); throw e; }
}
function googleBlock() {
  if (inAppBrowser()) {
    const kakao = /KAKAOTALK/i.test(navigator.userAgent || '');
    return `<div class="gl-note"><b>구글 로그인은 이 화면(앱 안 브라우저)에서는 막힙니다.</b><br>크롬·사파리 같은 기본 브라우저에서 열어 주세요. 이메일 로그인은 여기서도 됩니다.
      <div class="row">${kakao ? '<button type="button" id="gl-ext">기본 브라우저로 열기</button>' : ''}<button type="button" id="gl-copy">주소 복사</button></div></div>`;
  }
  return '<button type="button" id="gl-btn" class="gl-btn"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.3 0 11.6-2.1 15.5-5.7l-7.5-5.8c-2.1 1.4-4.8 2.3-8 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>Google로 계속하기</button>';
}
function googleWire(signup, msg) {
  const b = document.getElementById('gl-btn');
  if (b) b.onclick = async () => {
    if (signup) {   // 가입 화면에서 고른 과목·적은 생년·성별은 구글 가입에도 그대로 쓴다
      if (!anySubjectChecked()) return msg('학습할 과목을 하나 이상 선택해 주세요.', 'bad');
      if (phoneBad()) return msg('휴대폰 번호를 010-1234-5678 처럼 적어 주세요.', 'bad');
      CLOUD.pendingSubjects = readSubjectFields();
      const p = readProfileFields(); if (p.phone) CLOUD.phoneDirty = true; if (p.birthYear || p.gender || p.phone) { S.profile = p; S.profileUid = null; if (p.gender && (S.panda || 'random') === 'random') S.panda = 'gender'; save(); }
    }
    if (!CLOUD.auth) { initCloud().catch(() => {}); return msg('서버에 연결하는 중입니다. 잠시 후 다시 눌러 주세요.'); }
    msg('구글 로그인 창을 여는 중…');
    try { await cloudGoogle(); } catch (e) { return msg(cloudErrText(e), 'bad'); }
    updateTitle(); go('home');
  };
  const ex = document.getElementById('gl-ext');
  if (ex) ex.onclick = () => { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href.split('#')[0]); };
  const cp = document.getElementById('gl-copy');
  if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(location.href.split('#')[0]); msg('주소를 복사했습니다. 브라우저 주소창에 붙여 넣어 주세요.', 'good'); } catch (e) { msg(location.href.split('#')[0]); } };
}

/* ---- 학습할 과목 (가입 화면 체크박스) ---- */
const subjectFields = (on = ['zh']) => `<fieldset class="subj-field"><legend>학습할 과목</legend>${SUBJECTS.map((x) => `<label class="chk"><input type="checkbox" name="cl-subj" value="${x.id}"${on.includes(x.id) ? ' checked' : ''}> ${esc(x.name)}</label>`).join('')}</fieldset>`;
const readSubjectFields = () => cleanSubjects([...document.querySelectorAll('input[name="cl-subj"]:checked')].map((i) => i.value));
const anySubjectChecked = () => !!document.querySelector('input[name="cl-subj"]:checked');

function renderCloudOut(mode = 'in') {
  const signup = mode === 'up';
  app.innerHTML = `<section class="panel">
    <h2>${signup ? '계정 만들기' : '로그인'}</h2>
    <p class="hint">이름(닉네임)과 진척률은 가입한 모든 학습자에게 보입니다. 이메일은 관리자에게만 보입니다.</p>
    <form id="cl-form" class="cl-form">
      ${signup ? '<label>이름(닉네임)<input id="cl-name" maxlength="20" autocomplete="nickname" required></label>' : ''}
      ${signup ? subjectFields() + profileFields(S.profile) + '<p class="hint small">생년·성별·휴대폰 번호는 선택 입력이며 관리자만 볼 수 있습니다. 성별을 알려 주면 시작 화면 판다를 그에 맞게 보여 드려요.</p>' : ''}
      <label>이메일<input id="cl-email" type="email" autocomplete="email" required></label>
      <label>비밀번호 (6자 이상)<input id="cl-pw" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="6" required></label>
      <p class="build-msg" id="cl-msg"></p>
      <div class="row"><button class="primary" type="submit">${signup ? '가입하고 시작' : '로그인'}</button>
        <button type="button" id="cl-switch">${signup ? '이미 계정이 있어요' : '계정 만들기'}</button></div>
      ${signup ? '' : '<div class="row"><button type="button" id="cl-reset" class="icon">비밀번호를 잊었어요</button></div>'}
      <div class="gl-sep"><span>또는</span></div>
      ${googleBlock()}
    </form></section>`;
  const msg = (t, cls) => { const m = document.getElementById('cl-msg'); m.textContent = t; m.className = 'build-msg ' + (cls || ''); };
  googleWire(signup, msg); phoneWire();
  if (CLOUD.redirectErr) { msg(cloudErrText(CLOUD.redirectErr), 'bad'); CLOUD.redirectErr = null; }
  document.getElementById('cl-switch').onclick = () => renderCloudOut(signup ? 'in' : 'up');
  const rs = document.getElementById('cl-reset');
  if (rs) rs.onclick = async () => {
    const em = document.getElementById('cl-email').value.trim();
    if (!em) return msg('위에 이메일을 먼저 적어 주세요.', 'bad');
    try { await CLOUD.auth.sendPasswordResetEmail(em); msg('비밀번호 재설정 메일을 보냈습니다. 메일함을 확인해 주세요.', 'good'); } catch (e) { msg(cloudErrText(e), 'bad'); }
  };
  document.getElementById('cl-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const em = document.getElementById('cl-email').value.trim(), pw = document.getElementById('cl-pw').value;
    msg('처리 중…');
    try {
      if (signup) {
        const name = document.getElementById('cl-name').value.trim();
        if (!name) return msg('이름(닉네임)을 적어 주세요.', 'bad');
        if (!anySubjectChecked()) return msg('학습할 과목을 하나 이상 선택해 주세요.', 'bad');
        if (phoneBad()) return msg('휴대폰 번호를 010-1234-5678 처럼 적어 주세요.', 'bad');
        const subs = readSubjectFields(); CLOUD.pendingSubjects = subs; S.subjects = subs; S.subject = subs[0]; CLOUD.subjDirty = true;
        S.profile = readProfileFields(); S.profileUid = null;   // 새 계정용이므로 앞 계정 표시를 지운다
        if (S.profile.phone) CLOUD.phoneDirty = true;
        if (S.profile.gender && (S.panda || 'random') === 'random') S.panda = 'gender';
        save();
        const cred = await CLOUD.auth.createUserWithEmailAndPassword(em, pw);
        await cred.user.updateProfile({ displayName: name });
        CLOUD.user = CLOUD.auth.currentUser || cred.user;
        await cloudPush({ kind: 'login' });
      } else {
        await CLOUD.auth.signInWithEmailAndPassword(em, pw);
      }
    } catch (e) { return msg(cloudErrText(e), 'bad'); }
    updateTitle(); go('home');   // 로그인하면 바로 오늘 학습 화면으로
  };
}

async function cloudLoadRooms() {
  const u = CLOUD.user; if (!u) return;
  try {
    const snap = await CLOUD.db.collection(`private/${u.uid}/rooms`).get();
    const m = {}, sj = {}; snap.forEach((d) => { const v = d.data() || {}; m[d.id] = v.name || d.id; sj[d.id] = v.subject || 'zh'; });
    CLOUD.rooms = m; CLOUD.roomSubj = sj;
  } catch (e) { CLOUD.err = e; }
}

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomCode = () => { const a = new Uint8Array(6); (window.crypto || window.msCrypto).getRandomValues(a); return [...a].map((n) => ROOM_CHARS[n % ROOM_CHARS.length]).join(''); };

async function cloudJoinRoom(code, name, sj) {
  const u = CLOUD.user, sm = adapterOf(sj).summary(), ts = firebase.firestore.FieldValue.serverTimestamp();
  const nm = u.displayName || (u.email || '').split('@')[0];
  await CLOUD.db.doc(`rooms/${code}/members/${u.uid}`).set({ name: nm, ...sm, ...(sj === 'zh' ? { checks: S.checks || {} } : {}), updated: ts }, { merge: true });
  await CLOUD.db.doc(`private/${u.uid}/rooms/${code}`).set({ name, subject: sj, at: Date.now() });
  CLOUD.rooms[code] = name; (CLOUD.roomSubj = CLOUD.roomSubj || {})[code] = sj;
}
const myRooms = (sj) => Object.keys(CLOUD.rooms || {}).filter((k) => roomSubj(k) === sj);

/* ---- 프로필 사진: 직접 올린 사진 → 없으면 구글 계정 사진 → 없으면 이름 첫 글자. 내 정보에만 보인다 ----
 * 올린 사진은 정사각형 160px JPEG(약 5~10KB)로 줄여 private/{uid}.photo 에 넣는다(본인·관리자만 읽기 가능, 별도 저장소 불필요). */
const myPhoto = (u) => (S.photo && S.photo.uid === u.uid && S.photo.data) || '';
const googlePhoto = (u) => (u.photoURL ? u.photoURL.replace(/=s\d+-c$/, '=s192-c') : '');
function avatarHTML(u) {
  const src = myPhoto(u) || googlePhoto(u), nm = (u.displayName || u.email || '?').trim();
  const ini = esc(Array.from(nm)[0] || '?');
  return `<button type="button" class="me-av" id="me-av" aria-label="프로필 사진 바꾸기" data-ini="${ini}">${src ? `<img src="${esc(src)}" alt="" referrerpolicy="no-referrer">` : `<span>${ini}</span>`}</button>`;
}
// 고른 사진 파일 → 가운데 정사각형 캔버스(size px)
async function photoSquare(file, size) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('img')); i.src = url; });
    const w = img.naturalWidth, h = img.naturalHeight, m = Math.min(w, h);
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, size, size);   // 가운데를 정사각형으로 잘라 줄임
    return c;
  } finally { URL.revokeObjectURL(url); }
}
function photoResize(src, size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, size, size);
  return c.toDataURL('image/jpeg', 0.82);
}
async function photoShrink(file, size = 160) { return photoResize(await photoSquare(file, size), size); }
/* 「애니메이션 수채화풍」: 휴대폰 안에서만 바꾼다(밖으로 보내지 않음).
 * 1) 쿠와하라 필터(4칸 중 가장 고른 칸의 평균)로 붓 자국처럼 면을 단순하게 → 2) 색을 부드러운 단계로 나누고 채도·밝기를 살짝 올림, 따뜻한 톤
 * 3) 밝기 경계(소벨)에 갈색 윤곽선 → 4) 종이 결 같은 잔잔한 무늬 */
function photoToon(src) {
  const W = src.width, H = src.height, g0 = src.getContext('2d'), im = g0.getImageData(0, 0, W, H), d = im.data, N = W * H;
  const R = 3, S = W + 1;
  const iR = new Float64Array(S * (H + 1)), iG = new Float64Array(S * (H + 1)), iB = new Float64Array(S * (H + 1)), iL = new Float64Array(S * (H + 1)), iL2 = new Float64Array(S * (H + 1));
  for (let y = 0; y < H; y++) {
    let sr = 0, sg = 0, sb = 0, sl = 0, sl2 = 0;
    for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4, r = d[k], gg = d[k + 1], b = d[k + 2], l = 0.299 * r + 0.587 * gg + 0.114 * b;
      sr += r; sg += gg; sb += b; sl += l; sl2 += l * l;
      const o = (y + 1) * S + x + 1, u = y * S + x + 1;
      iR[o] = iR[u] + sr; iG[o] = iG[u] + sg; iB[o] = iB[u] + sb; iL[o] = iL[u] + sl; iL2[o] = iL2[u] + sl2;
    }
  }
  const box = (A, x0, y0, x1, y1) => A[(y1 + 1) * S + x1 + 1] - A[y0 * S + x1 + 1] - A[(y1 + 1) * S + x0] + A[y0 * S + x0];
  const out = new Float32Array(N * 3), lum = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let best = Infinity, br = 0, bg = 0, bb = 0;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x0 = Math.max(0, Math.min(x, x + dx * R)), x1 = Math.min(W - 1, Math.max(x, x + dx * R));
      const y0 = Math.max(0, Math.min(y, y + dy * R)), y1 = Math.min(H - 1, Math.max(y, y + dy * R));
      const n = (x1 - x0 + 1) * (y1 - y0 + 1), m = box(iL, x0, y0, x1, y1) / n, v = box(iL2, x0, y0, x1, y1) / n - m * m;
      if (v < best) { best = v; br = box(iR, x0, y0, x1, y1) / n; bg = box(iG, x0, y0, x1, y1) / n; bb = box(iB, x0, y0, x1, y1) / n; }
    }
    const i = y * W + x; out[i * 3] = br; out[i * 3 + 1] = bg; out[i * 3 + 2] = bb; lum[i] = 0.299 * br + 0.587 * bg + 0.114 * bb;
  }
  { const t = new Float32Array(out), tl = new Float32Array(lum);   // 3×3 평균으로 칸 경계를 부드럽게
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let a = 0, b2 = 0, c2 = 0, l2 = 0, n = 0;
      for (let yy = Math.max(0, y - 1); yy <= Math.min(H - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(W - 1, x + 1); xx++) { const j = yy * W + xx; a += t[j * 3]; b2 += t[j * 3 + 1]; c2 += t[j * 3 + 2]; l2 += tl[j]; n++; }
      const i = y * W + x; out[i * 3] = a / n; out[i * 3 + 1] = b2 / n; out[i * 3 + 2] = c2 / n; lum[i] = l2 / n;
    } }
  const LV = 6, soft = (v) => { const q = Math.round(v / 255 * (LV - 1)) / (LV - 1) * 255; const f = v / 255 * (LV - 1) % 1, w = Math.min(1, Math.abs(f - 0.5) * 2.2); return v * (1 - 0.5 * w) + q * 0.5 * w; };   // 밝기 단계(경계는 부드럽게)
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, k = i * 4;
    let r = out[i * 3], gg = out[i * 3 + 1], b = out[i * 3 + 2];
    const l = lum[i];
    r = l + (r - l) * 1.18; gg = l + (gg - l) * 1.18; b = l + (b - l) * 1.18;   // 채도 조금 올림
    r = 255 * Math.pow(Math.max(0, r) / 255, 0.88); gg = 255 * Math.pow(Math.max(0, gg) / 255, 0.88); b = 255 * Math.pow(Math.max(0, b) / 255, 0.9);   // 밝고 따뜻하게
    { const l0 = 0.299 * r + 0.587 * gg + 0.114 * b, l1 = soft(l0), f = l0 > 1 ? l1 / l0 : 1; r = r * f + 6; gg = gg * f + 2; b = b * f - 6; }   // 색은 그대로, 밝기만 단계로
    // 윤곽선(소벨)
    const L = (xx, yy) => lum[Math.min(H - 1, Math.max(0, yy)) * W + Math.min(W - 1, Math.max(0, xx))];
    const gx = -L(x - 1, y - 1) - 2 * L(x - 1, y) - L(x - 1, y + 1) + L(x + 1, y - 1) + 2 * L(x + 1, y) + L(x + 1, y + 1);
    const gy = -L(x - 1, y - 1) - 2 * L(x, y - 1) - L(x + 1, y - 1) + L(x - 1, y + 1) + 2 * L(x, y + 1) + L(x + 1, y + 1);
    const e = Math.min(1, Math.max(0, (Math.hypot(gx, gy) - 45) / 90)) * 0.65;
    r = r * (1 - e) + 62 * e; gg = gg * (1 - e) + 46 * e; b = b * (1 - e) + 40 * e;
    const n = rnd() * 7;   // 종이 결
    d[k] = Math.max(0, Math.min(255, r + n)); d[k + 1] = Math.max(0, Math.min(255, gg + n)); d[k + 2] = Math.max(0, Math.min(255, b + n));
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(im, 0, 0);
  return c;
}
// 원본·수채화풍 미리 보기 → 'toon' | 'orig' | null
function photoChoose(orig, toon) {
  return new Promise((resolve) => {
    const ov = document.createElement('div'); ov.className = 'modal-ov';
    ov.innerHTML = `<div class="modal ph-choose" role="dialog" aria-modal="true"><p class="modal-msg">어떤 사진으로 할까요?</p>
      <div class="ph-cmp"><button type="button" data-v="orig"><img alt="" src="${orig}"><span>원본</span></button><button type="button" data-v="toon" class="on"><img alt="" src="${toon}"><span>애니메이션 수채화풍</span></button></div>
      <p class="muted small">사진은 이 휴대폰 안에서만 바뀌어요.</p>
      <div class="row"><button type="button" data-no>취소</button><button type="button" class="primary" data-ok>이 사진으로 저장</button></div></div>`;
    let v = 'toon';
    ov.querySelectorAll('.ph-cmp button').forEach((b) => { b.onclick = () => { v = b.dataset.v; ov.querySelectorAll('.ph-cmp button').forEach((x) => x.classList.toggle('on', x === b)); }; });
    const end = (r) => { ov.remove(); resolve(r); };
    ov.querySelector('[data-ok]').onclick = () => end(v);
    ov.querySelector('[data-no]').onclick = () => end(null);
    document.body.appendChild(ov);
  });
}
async function photoSave(u, data, thumb) {
  S.photo = data ? { uid: u.uid, data, thumb: thumb || '' } : null; save();
  await CLOUD.db.doc(`private/${u.uid}`).set({ photo: data || '', photoThumb: thumb || '', photoAt: Date.now() }, { merge: true });
  await cloudPush(null);   // 나눔방·모임방 순위표의 얼굴도 바로 바꿈
}
const myAvatarSrc = (u) => myPhoto(u) || googlePhoto(u);
// 남에게 보이는 작은 얼굴: 올린 사진의 48px 판 → 구글 사진(작은 크기) → 없음(이름 첫 글자)
const avatarPub = (u) => (myPhoto(u) ? (S.photo.thumb || '') : (u.photoURL ? u.photoURL.replace(/=s\d+-c$/, '=s64-c') : ''));
function rkAv(r) {
  const ini = esc(Array.from(String(r.name || '?').trim())[0] || '?');
  const ok = typeof r.av === 'string' && /^(data:image\/jpeg;base64,|https:\/\/)/.test(r.av);
  return `<span class="rk-av"><i>${ini}</i>${ok ? `<img src="${esc(r.av)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
}
function photoWire(u) {
  const f = document.getElementById('me-ph-file'), msg = (t) => { const m = document.getElementById('me-ph-msg'); if (m) m.textContent = t; };
  if (!f) return;
  const av = document.getElementById('me-av'), im = av.querySelector('img');
  if (im) im.onerror = () => { av.innerHTML = `<span>${av.dataset.ini}</span>`; };   // 구글 사진을 못 불러오면 이름 첫 글자
  const pick = () => f.click();
  av.onclick = pick; document.getElementById('me-ph').onclick = pick;
  f.onchange = async () => {
    const file = f.files && f.files[0]; f.value = ''; if (!file) return;
    msg('그림풍으로 바꾸는 중…');
    let sq, toon; try { sq = await photoSquare(file, 320); toon = photoToon(sq); } catch (e) { msg('이 사진은 열 수 없어요. 다른 사진(JPG·PNG)을 골라 주세요.'); return; }
    msg('');
    const pick = await photoChoose(photoResize(sq, 160), photoResize(toon, 160)); if (!pick) return;
    const src = pick === 'toon' ? toon : sq, data = photoResize(src, 160), thumb = photoResize(src, 48);
    msg('저장 중…');
    try { await photoSave(u, data, thumb); toast('프로필 사진을 바꿨어요', 'good'); renderCloud(); }
    catch (e) { msg(cloudErrText(e)); }
  };
  const del = document.getElementById('me-ph-del');
  if (del) del.onclick = async () => {
    if (!(await askConfirm(u.photoURL ? '올린 사진을 지우고 구글 계정 사진으로 되돌릴까요?' : '프로필 사진을 지울까요?', { ok: '지우기', no: '취소' }))) return;
    try { await photoSave(u, ''); renderCloud(); } catch (e) { msg(cloudErrText(e)); }
  };
}
async function renderCloudIn(tk) {
  const u = CLOUD.user, sj = curSubject(), AD = adapterOf(sj), sm = AD.summary();
  const myName = u.displayName || u.email, sjn = subjName(sj);
  const isPw = ((u.providerData && u.providerData[0] && u.providerData[0].providerId) || 'password') === 'password';
  if (!AD.sorts.some((x) => x[0] === CLOUD.sort)) CLOUD.sort = AD.sorts[0][0];
  const part = sj === 'ko' || sj === 'tp' || sj === 'zh' || sj === 'bi' || sj === 'ma' ? (CLOUD.shareNow ? 'share' : 'me') : 'all';   // 성경: '모임방' 탭(방만, 전체 순위 없음)   // 중국어·한국사·TOPIK은 '내 정보'와 '나눔방'을 나눈다
  const $$ = (id) => document.getElementById(id) || {};
  const koTxt = typeof KO_PTS !== 'undefined' ? KO_PTS : null;
  const secHero = `<section class="panel">
    <div class="me-head">${avatarHTML(u)}<div class="me-hd"><h2>${esc(myName)}님 <small class="muted">· ${esc(sjn)}</small></h2>
      <div class="me-ph"><button type="button" id="me-ph">${myPhoto(u) ? '사진 바꾸기' : '사진 올리기'}</button>${myPhoto(u) ? '<button type="button" id="me-ph-del">지우기</button>' : ''}<span class="muted" id="me-ph-msg">${myPhoto(u) ? '' : (u.photoURL ? '구글 계정 사진' : '')}</span></div>
      <p class="muted small me-ph-note">사진은 나눔방·모임방 순위표의 이름 옆에도 작게 보여요${S.rankHide ? ' (전체 순위표는 공개하지 않기로 해서 방에서만)' : ''}.</p>
      <input type="file" id="me-ph-file" accept="image/*" hidden></div></div>
    ${AD.hero(sm)}
    <p class="hint" id="cl-status">${esc(AD.note)}</p>
    <div class="row"><button id="cl-sync">지금 저장</button><button id="cl-out">로그아웃</button></div>
  </section>`;
  const bb = B();
  const secBam = bamPanelHTML();   // 밤부·쉬어가기·판다 옷장: 모든 과목 '내 정보'에서 같은 모양
  const secPanda = pandaPrefHTML();
  const secSound = `<section class="panel"><h2>소리</h2>
    <label class="subj-field"><span><input type="checkbox" id="sfx-on"${sfxOn() ? ' checked' : ''}> 효과음 켜기 (정답 딩동댕 · 오답 땡)</span></label>
    ${soundHelpHTML()}</section>
  ${sj === 'bi' || sj === 'ma' ? `<section class="panel"><h2>모임방 초대</h2>
    <label class="subj-field"><span><input type="checkbox" id="inv-hide"${S.inviteHide ? ' checked' : ''}> 다른 사용자의 「초대」 목록에 내 이름을 보이지 않기</span></label>
    <p class="muted">체크하면 초대를 받을 수 없어요. 코드로는 여전히 모임방에 들어갈 수 있어요.</p></section>` : ''}
  <section class="panel"><h2>순위표 공개</h2>
    <label class="subj-field"><span><input type="checkbox" id="rank-hide"${S.rankHide ? ' checked' : ''}> 나눔방의 전체 성적 순위표에 내 이름과 성적을 공개하지 않기</span></label>
    <p class="muted">체크하면 모든 과목의 전체 순위표에서 내 기록이 사라지고, 앞으로도 올라가지 않아요. 친구 방(초대 코드로 들어간 방)에는 영향이 없어요.</p></section>
  <section class="panel"><h2>학습 알림</h2>
    <label class="subj-field"><span>학습이 없을 때 과목을 열면 알려 줘요 (일요일·공휴일 제외)</span>
    <select id="alarm-h"><option value="24"${alarmHours() === 24 ? ' selected' : ''}>24시간</option><option value="48"${alarmHours() === 48 ? ' selected' : ''}>48시간</option><option value="0"${alarmHours() === 0 ? ' selected' : ''}>끄기</option></select></label>${typeof pushMeHtml === 'function' ? pushMeHtml(sj) : ''}</section>`;
  const secSubj = `<section class="panel subj-panel"><form id="sj-form" class="cl-form">
    <div class="subj-head"><h3>학습할 과목</h3><button type="submit">저장</button></div>${subjectFields(activeSubjects())}
    <p class="build-msg" id="sj-msg"></p></form></section>`;
  const secAcct = `<section class="panel acct-panel"><details><summary class="acct-sum">계정 정보 수정</summary>
    <form id="ac-form" class="cl-form">
      <label class="subj-field">이름<input id="ac-name" type="text" maxlength="20" value="${esc(u.displayName || '')}" autocomplete="nickname"></label>
      ${isPw ? `<label class="subj-field">이메일<input id="ac-email" type="email" value="${esc(u.email || '')}" autocomplete="email"></label>
      <label class="subj-field">새 비밀번호 <small class="muted">(바꿀 때만, 6자 이상)</small><input id="ac-pw" type="password" autocomplete="new-password"></label>
      <label class="subj-field">현재 비밀번호 <small class="muted">(이메일·비밀번호를 바꿀 때 필요)</small><input id="ac-cur" type="password" autocomplete="current-password"></label>`
      : `<p class="hint small">이 계정은 구글로 로그인합니다. 이메일·비밀번호는 구글 계정에서 관리합니다.</p>`}
      ${profileFields(S.profile)}
      <div class="row"><button type="submit">계정 정보 저장</button></div><p class="build-msg" id="ac-msg"></p></form></details></section>`;
  const secRank = `<section class="panel"><h2>${AD.roomsOnly ? '모임방 현황' : '순위'} <small class="muted">· ${esc(sjn)}</small></h2>
    <div class="chips" id="rk-scope"></div>
    <div class="chips" id="rk-sort">${AD.sorts.map(([k, t]) => `<button data-s="${k}">${t}</button>`).join('')}</div>
    <div id="rk-me" class="rk-me"></div>
    <div id="cl-board"><p class="muted">불러오는 중…</p></div>
  </section>`;
  const secRoomsBi = `<section class="panel rmf-wrap"><h2>모임방 현황 <small class="muted">· ${esc(sjn)}</small></h2>${sj === 'ma' && typeof pushHomeHtml === 'function' ? pushHomeHtml('ma', 'ch-push') : ''}
    <div id="rmf-pick" class="rmf-pick"></div><div id="rmf-frame"></div>
    <p class="rmf-invst" id="rmf-invst"></p></section>`;
  const secRoom = `<section class="panel${AD.roomsOnly ? ' rmf-add' : ''}" id="rm-panel"><h2>${AD.roomsOnly ? '새 모임방' : '방'} <small class="muted">· ${esc(sjn)}</small></h2>
    <p class="hint">${AD.roomsOnly ? `${sj === 'ma' ? '함께 공부할' : '함께 읽을'} 사람들과 모임방을 만들거나, 받은 코드 6자리로 들어가요. 방 안에서 「초대」로 사람을 부를 수도 있어요.` : `${esc(sjn)} 방입니다. 방에 들어간 사람끼리만 서로의 ${sj === 'zh' ? '점검 점수와 진척' : '학습 결과'}을 볼 수 있습니다. 방을 만들면 나오는 코드를 친구에게 알려 주세요.`}</p>
    <div class="cl-inline"><input id="rm-name" maxlength="20" placeholder="새 방 이름"><button id="rm-new" class="primary">방 만들기</button></div>
    <div class="cl-inline"><input id="rm-code" maxlength="6" placeholder="방 코드 6자리" autocapitalize="characters"><button id="rm-join">들어가기</button></div>
    <p class="build-msg" id="rm-msg"></p>
    <div id="rm-list"></div>
  </section>`;
  app.innerHTML = part === 'share' ? (AD.roomsOnly ? secRoomsBi + secRoom : secRank + secRoom) : part === 'me' ? secHero + (sj === 'ko' && typeof koRankInfoHtml === 'function' ? koRankInfoHtml() : '') + (sj === 'zh' && typeof startPanelHtml === 'function' ? startPanelHtml() : '') + secBam + secPanda + secSound + secAcct + secSubj : secHero + secBam + secPanda + secSound + secAcct + secSubj + secRank + secRoom;
  $$('cl-out').onclick = async () => {
    if (!(await askConfirm('로그아웃하면 이 기기에 있는 학습 기록이 지워집니다.\n(서버에는 저장되어 있어, 다시 로그인하면 불러옵니다.)\n\n로그아웃할까요?', { ok: '로그아웃', no: '취소' }))) return;
    await CLOUD.auth.signOut(); renderCloud();
  };
  $$('sj-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const m = document.getElementById('sj-msg');
    if (!anySubjectChecked()) { m.textContent = '학습할 과목을 하나 이상 선택해 주세요.'; m.className = 'build-msg bad'; return; }
    S.subjects = readSubjectFields(); S.subjectsUid = CLOUD.user.uid; CLOUD.subjDirty = true;
    if (!S.subjects.includes(S.subject)) S.subject = S.subjects[0];
    save(); updateTitle(); m.textContent = '저장 중…'; m.className = 'build-msg';
    await cloudPush(null);
    if (PAGE_SUBJECT && !S.subjects.includes(PAGE_SUBJECT)) return chooseSubject(S.subjects[0]);   // 지금 보던 과목을 뺐으면 남은 과목 페이지로
    m.textContent = CLOUD.err ? cloudErrText(CLOUD.err) : '저장했습니다. 과목이 2개 이상이면 제목 왼쪽 ▼로 바꿀 수 있어요.'; m.className = 'build-msg ' + (CLOUD.err ? 'bad' : 'good');
  };
  $$('cl-sync').onclick = async () => {
    const st = document.getElementById('cl-status'); st.textContent = '저장 중…';
    await cloudPush(null);
    st.textContent = CLOUD.err ? cloudErrText(CLOUD.err) : '저장했습니다.';
    CLOUD.cache = {}; loadBoard(tk);
  };
  if (document.getElementById('inv-hide')) $$('inv-hide').onchange = async (e) => { S.inviteHide = e.target.checked; save(); await cloudPush(null); toast(S.inviteHide ? '초대 목록에서 내 이름을 뺐어요' : '초대 목록에 다시 보여요', 'good'); };
  $$('rank-hide').onchange = async (e) => {
    S.rankHide = e.target.checked; save();
    try {
      const u = CLOUD.user; if (!u || !CLOUD.db) return;
      if (S.rankHide) { await CLOUD.db.doc(`public/${u.uid}`).delete().catch(() => {}); for (const sj of ['ko', 'ja', 'tp']) await CLOUD.db.doc(`${rankCol(sj)}/${u.uid}`).delete().catch(() => {}); toast('순위표에서 내 기록을 뺐어요', 'good'); }
      else { await cloudPush(); toast('순위표에 다시 공개했어요', 'good'); }
    } catch (err) { /* 오프라인이면 다음 동기화 때 반영 */ }
  };
  $$('alarm-h').onchange = (e) => { S.alarmHours = +e.target.value; save(); };
  if (typeof pushWire === 'function') pushWire(app);
  if (typeof startPanelWire === 'function') startPanelWire();
  $$('sfx-on').onchange = (e) => { sfxSet(e.target.checked); if (e.target.checked) sfx(curSubject() === 'ma' ? 'ma-yes' : 'yes'); };
  phoneWire();
  photoWire(u);
  $$('ac-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const am = document.getElementById('ac-msg'), say = (t, c) => { am.textContent = t; am.className = 'build-msg ' + (c || ''); };
    const name = document.getElementById('ac-name').value.trim();
    if (!name && u.displayName) return say('이름을 적어 주세요.', 'bad');
    const emEl = document.getElementById('ac-email'), newEm = emEl ? emEl.value.trim() : '', newPw = emEl ? document.getElementById('ac-pw').value : '', cur = emEl ? document.getElementById('ac-cur').value : '';
    const chgEm = !!emEl && newEm && newEm.toLowerCase() !== String(u.email || '').toLowerCase(), chgPw = !!newPw;
    if (phoneBad()) return say('휴대폰 번호를 010-1234-5678 처럼 적어 주세요.', 'bad');
    const oldPhone = (S.profile && S.profile.phone) || '';
    if (chgPw && newPw.length < 6) return say('새 비밀번호는 6자 이상으로 해 주세요.', 'bad');
    if ((chgEm || chgPw) && !cur) return say('이메일·비밀번호를 바꾸려면 현재 비밀번호를 적어 주세요.', 'bad');
    say('저장 중…'); const done = [];
    try {
      const au = CLOUD.auth.currentUser;
      if (name && name !== (u.displayName || '')) { await au.updateProfile({ displayName: name }); done.push('이름'); }
      if (chgEm || chgPw) await au.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, cur));
      if (chgPw) { await au.updatePassword(newPw); done.push('비밀번호'); }
      let mailSent = false;
      if (chgEm) {   // 새 이메일 확인 메일의 링크를 눌러야 바뀐다(확인 안 된 주소로 바뀌는 것을 막기 위해)
        if (au.verifyBeforeUpdateEmail) { await au.verifyBeforeUpdateEmail(newEm); mailSent = true; } else { await au.updateEmail(newEm); done.push('이메일'); }
      }
      S.profile = readProfileFields(); save();
      if (S.profile.phone !== oldPhone) { done.push('휴대폰 번호'); CLOUD.phoneDirty = true; }
      if (S.profile.gender && (S.panda || 'random') === 'random') { S.panda = 'gender'; save(); }
      await cloudPush(null);
      say((done.length ? done.join('·') + ' 저장했습니다. ' : '') + (mailSent ? `${newEm} 로 확인 메일을 보냈습니다. 메일의 링크를 누르면 이메일이 바뀝니다.` : (done.length ? '' : '바뀐 내용이 없습니다.')), 'good');
      document.getElementById('ac-pw') && (document.getElementById('ac-pw').value = ''); document.getElementById('ac-cur') && (document.getElementById('ac-cur').value = '');
    } catch (e) { say(cloudErrText(e), 'bad'); }
  };
  CLOUD.cache = {};
  drawRooms(tk); drawScope(tk); loadBoard(tk);
  document.querySelectorAll('#rk-sort button').forEach((b) => { b.onclick = () => { CLOUD.sort = b.dataset.s; drawScope(tk); loadBoard(tk); }; });
  const msg = (t, cls) => { const m = document.getElementById('rm-msg'); if (m) { m.textContent = t; m.className = 'build-msg ' + (cls || ''); } };
  $$('rm-new').onclick = async () => {
    const name = document.getElementById('rm-name').value.trim();
    if (!name) return msg('방 이름을 적어 주세요.', 'bad');
    msg('만드는 중…');
    try {
      let code = '';
      for (let t = 0; t < 6 && !code; t++) { const c = roomCode(); if (!(await CLOUD.db.doc(`rooms/${c}`).get()).exists) code = c; }
      if (!code) return msg('잠시 후 다시 시도해 주세요.', 'bad');
      await CLOUD.db.doc(`rooms/${code}`).set({ name, owner: u.uid, ownerName: myName, created: Date.now(), subject: sj });
      await cloudJoinRoom(code, name, sj);
      CLOUD.scope = 'room:' + code; CLOUD.cache = {};
      msg(`'${name}' 방을 만들었습니다. 코드: ${code}`, 'good');
      document.getElementById('rm-name').value = '';
      drawRooms(tk); drawScope(tk); loadBoard(tk);
    } catch (e) { msg(cloudErrText(e), 'bad'); }
  };
  $$('rm-join').onclick = async () => {
    const code = document.getElementById('rm-code').value.trim().toUpperCase();
    if (code.length !== 6) return msg('방 코드는 6자리입니다.', 'bad');
    if (CLOUD.rooms[code]) return msg(roomSubj(code) === sj ? '이미 들어간 방입니다.' : `이미 들어간 방입니다. (${subjName(roomSubj(code))} 방)`, 'bad');
    msg('확인 중…');
    try {
      const snap = await CLOUD.db.doc(`rooms/${code}`).get();
      if (!snap.exists) return msg('없는 방 코드입니다.', 'bad');
      const name = snap.data().name || code, rs = snap.data().subject || 'zh';
      if (rs !== sj) return msg(`이 방은 ${subjName(rs)} 방입니다. ${subjName(rs)} 화면의 '내 정보'에서 들어가 주세요.`, 'bad');
      await cloudJoinRoom(code, name, sj);
      CLOUD.scope = 'room:' + code; CLOUD.cache = {};
      msg(`'${name}' 방에 들어왔습니다.`, 'good');
      document.getElementById('rm-code').value = '';
      drawRooms(tk); drawScope(tk); loadBoard(tk);
    } catch (e) { msg(cloudErrText(e), 'bad'); }
  };
}

function drawRooms(tk) {
  if (document.getElementById('rmf-pick')) return drawRoomFrame(tk);
  const box = document.getElementById('rm-list'); if (!box) return;
  const ks = myRooms(curSubject());
  box.innerHTML = ks.length ? ks.map((k) => `<div class="room-row"><b>${esc(CLOUD.rooms[k])}</b><span class="room-code">${k}</span>
    ${(roomSubj(k) === 'bi' || roomSubj(k) === 'ma') && typeof chatBtnHTML === 'function' ? chatBtnHTML(k) : ''}<button class="icon" data-copy="${k}">코드 복사</button><button class="icon" data-leave="${k}">나가기</button></div>`).join('') : '<p class="muted">아직 들어간 방이 없습니다.</p>';
  if (typeof chatWatch === 'function') chatWatch();
  box.querySelectorAll('[data-copy]').forEach((b) => { b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast('코드를 복사했습니다', 'good'); } catch (e) { toast('코드: ' + b.dataset.copy); } }; });
  box.querySelectorAll('[data-leave]').forEach((b) => {
    b.onclick = async () => {
      const k = b.dataset.leave;
      if (!(await askConfirm(`'${CLOUD.rooms[k]}' 방에서 나갈까요?\n나가면 이 방의 순위에서 빠집니다.`))) return;
      try {
        await CLOUD.db.doc(`rooms/${k}/members/${CLOUD.user.uid}`).delete();
        await CLOUD.db.doc(`private/${CLOUD.user.uid}/rooms/${k}`).delete();
        delete CLOUD.rooms[k]; CLOUD.cache = {};
        if (CLOUD.scope === 'room:' + k) CLOUD.scope = 'all';
        drawRooms(tk); drawScope(tk); loadBoard(tk);
      } catch (e) { toast(cloudErrText(e), 'bad'); }
    };
  });
}

// 모임방(매일 성경): 고르기 상자 → 고른 방의 프레임(코드·대화·초대·나가기 + 사람별 현황)
// 모임방 탭: 초대 목록에 내 이름이 보이는지 한 줄로 보여 주고 바로 바꾸기(2026-12-29 사용자 요청, 설정 칸은 내 정보에 그대로)
function drawInvState() {
  const el = document.getElementById('rmf-invst'); if (!el) return;
  el.innerHTML = `📨 초대 목록에 내 이름: <b class="${S.inviteHide ? 'off' : 'on'}">${S.inviteHide ? '숨김 · 초대를 받을 수 없어요' : '보임 · 초대를 받을 수 있어요'}</b> <button type="button" class="linklike" id="rmf-invtg">바꾸기</button>`;
  el.querySelector('#rmf-invtg').onclick = async () => {
    const hide = !S.inviteHide;
    if (!(await askConfirm(hide ? '다른 사용자의 초대 목록에서 내 이름을 숨길까요?\n숨기면 초대를 받을 수 없어요. 코드로는 여전히 모임방에 들어갈 수 있어요.' : '다른 사용자의 초대 목록에 내 이름을 다시 보이게 할까요?', { ok: hide ? '숨기기' : '보이기', no: '취소' }))) return;
    S.inviteHide = hide; save(); drawInvState();
    try { await cloudPush(null); } catch (e) { /* 다음 동기화 때 반영 */ }
    toast(hide ? '초대 목록에서 내 이름을 뺐어요' : '초대 목록에 다시 보여요', 'good');
  };
}
function drawRoomFrame(tk) {
  drawInvState();
  const pick = document.getElementById('rmf-pick'), fr = document.getElementById('rmf-frame'); if (!pick || !fr) return;
  const sj = curSubject(), AD = adapterOf(sj), ks = myRooms(sj);
  if (typeof chatWatch === 'function') chatWatch();
  if (!ks.length) {
    pick.innerHTML = ''; fr.innerHTML = '<p class="muted rmf-none">아직 들어간 모임방이 없어요. 아래에서 새로 만들거나 코드로 들어가 보세요.</p>';
    return;
  }
  if (!ks.some((k) => CLOUD.scope === 'room:' + k)) CLOUD.scope = 'room:' + ks[0];
  const k = CLOUD.scope.slice(5);
  pick.innerHTML = `<label class="rmf-sel"><span>🏠</span><select id="rmf-sel" aria-label="모임방 고르기">${ks.map((x) => `<option value="${x}"${x === k ? ' selected' : ''}>${esc(CLOUD.rooms[x])}</option>`).join('')}</select><small>${ks.length}개</small></label>`;
  fr.innerHTML = `<div class="rmf">
    <div class="rmf-hd"><b>${esc(CLOUD.rooms[k])}</b><small id="rmf-cnt"></small></div>
    <div class="rmf-btns">
      <button type="button" class="rmf-b code" data-rmf="code" title="코드 복사"><i>🔑</i><span>${k}</span></button>
      <button type="button" class="rmf-b chat ch-open" data-bix="chat:${k}"><i>💬</i><span>대화</span><em hidden></em></button>
      <button type="button" class="rmf-b inv" data-rmf="invite"><i>➕</i><span>초대</span></button>
      <button type="button" class="rmf-b exit" data-rmf="leave"><i>🚪</i><span>나가기</span></button>
    </div>
    <div class="chips" id="rk-sort">${AD.sorts.map(([s, t]) => `<button data-s="${s}">${t}</button>`).join('')}</div>
    <div id="rk-me" class="rk-me"></div>
    <div id="cl-board"><p class="muted">불러오는 중…</p></div></div>`;
  if (typeof chatBadges === 'function') chatBadges();
  document.querySelectorAll('#rk-sort button').forEach((b) => { b.classList.toggle('on', b.dataset.s === CLOUD.sort); b.onclick = () => { CLOUD.sort = b.dataset.s; document.querySelectorAll('#rk-sort button').forEach((x) => x.classList.toggle('on', x === b)); loadBoard(tk); }; });
  document.getElementById('rmf-sel').onchange = (e) => { CLOUD.scope = 'room:' + e.target.value; drawRoomFrame(tk); loadBoard(tk); };
  fr.querySelector('[data-rmf="code"]').onclick = async () => { try { await navigator.clipboard.writeText(k); toast(`코드 ${k} 를 복사했어요`, 'good'); } catch (e) { toast('코드: ' + k); } };
  fr.querySelector('[data-rmf="invite"]').onclick = () => { if (typeof roomInvitePick === 'function') roomInvitePick(k, sj); };
  fr.querySelector('[data-rmf="leave"]').onclick = async () => {
    if (!(await askConfirm(`'${CLOUD.rooms[k]}' 모임방에서 나갈까요?\n나가면 이 방의 현황과 대화에서 빠져요.`))) return;
    try {
      await CLOUD.db.doc(`rooms/${k}/members/${CLOUD.user.uid}`).delete();
      await CLOUD.db.doc(`private/${CLOUD.user.uid}/rooms/${k}`).delete();
      delete CLOUD.rooms[k]; CLOUD.cache = {}; CLOUD.scope = 'all';
      if (typeof CHAT !== 'undefined' && CHAT.resume === k) CHAT.resume = null;
      drawRoomFrame(tk); loadBoard(tk);
    } catch (e) { toast(cloudErrText(e), 'bad'); }
  };
}

function drawScope(tk) {
  const box = document.getElementById('rk-scope');
  if (!box) { document.querySelectorAll('#rk-sort button').forEach((b) => b.classList.toggle('on', b.dataset.s === CLOUD.sort)); return; }
  const sj = curSubject(), AD = adapterOf(sj), L = AD.levelScope ? LV(levelOfCursor(S.cursor)) : null;
  const items = [...(AD.roomsOnly ? [] : [['all', '🌏 전체']]), ...(L ? [['level', `${L.icon} ${L.name} 레벨`]] : []), ...myRooms(sj).map((k) => ['room:' + k, '🏠 ' + CLOUD.rooms[k]])];
  if (!items.some((x) => x[0] === CLOUD.scope)) CLOUD.scope = items.length ? items[0][0] : 'all';
  box.innerHTML = items.map(([k, t]) => `<button data-sc="${esc(k)}" class="${k === CLOUD.scope ? 'on' : ''}">${esc(t)}</button>`).join('');
  box.querySelectorAll('button').forEach((b) => { b.onclick = () => { CLOUD.scope = b.dataset.sc; drawScope(tk); loadBoard(tk); }; });
  document.querySelectorAll('#rk-sort button').forEach((b) => b.classList.toggle('on', b.dataset.s === CLOUD.sort));
}

async function loadBoard(tk) {
  const box = document.getElementById('cl-board'); if (!box) return;
  const sj = curSubject(), AD = adapterOf(sj), scope = CLOUD.scope, sort = CLOUD.sort;
  try {
    CLOUD.cache = CLOUD.cache || {};
    const isRoom = scope.startsWith('room:');
    if (AD.roomsOnly && !isRoom) { box.innerHTML = `<p class="muted">모임방을 만들거나 코드로 들어가면 여기에 서로의 ${sj === 'ma' ? '학습' : '읽기'} 현황이 보여요.</p>`; const me = document.getElementById('rk-me'); if (me) me.textContent = ''; return; }
    const key = isRoom ? scope : 'all';
    if (!CLOUD.cache[key]) {
      const snap = await CLOUD.db.collection(isRoom ? `rooms/${scope.slice(5)}/members` : rankCol(sj)).get();
      const rows = []; snap.forEach((d) => rows.push({ id: d.id, ...d.data() })); CLOUD.cache[key] = rows;
    }
    if (tk !== viewToken || !document.getElementById('cl-board') || scope !== CLOUD.scope || sort !== CLOUD.sort) return;
    let rows = CLOUD.cache[key];
    if (AD.levelScope) {
      rows = rows.map((r) => ({ ...r, lv: levelOfCursor(r.cursor || 0) }));
      if (scope === 'level') { const myLv = levelOfCursor(S.cursor); rows = rows.filter((r) => r.lv === myLv); }
    }
    rows = rows.slice().sort((a, b) => AD.sortVal(b, sort) - AD.sortVal(a, sort) || AD.tie(b) - AD.tie(a) || String(a.name).localeCompare(String(b.name)));
    const mine = rows.findIndex((r) => CLOUD.user && r.id === CLOUD.user.uid);
    const me = document.getElementById('rk-me');
    const label = (AD.sorts.find((x) => x[0] === sort) || AD.sorts[0])[1].replace(/ 순$/, '');
    const rc = document.getElementById('rmf-cnt'); if (rc && isRoom) rc.textContent = `${rows.length}명`;
    if (me) me.textContent = mine >= 0 ? `내 ${label} 순위: ${rows.length}명 중 ${mine + 1}위` : `${rows.length}명`;
    box.innerHTML = rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr>${AD.cols(isRoom)}</tr></thead><tbody>
      ${rows.map((r, i) => `<tr class="${CLOUD.user && r.id === CLOUD.user.uid ? 'me' : ''}">${AD.row(r, i, isRoom)}</tr>`).join('')}
      </tbody></table></div>` : '<p class="muted">아직 해당하는 학습자가 없습니다.</p>';
  } catch (e) { box.innerHTML = `<p class="build-msg bad">${esc(cloudErrText(e))}</p>`; }
}

// 설정이 있으면 시작할 때 미리 연결(로그인 유지 확인)
if (cloudConfigured()) setTimeout(() => { initCloud().catch(() => {}); }, 500);

// 앱이 오래 백그라운드에 있다가 다시 보이면 서버 기록(다른 기기에서 푼 것)을 다시 합친다
(() => {
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 60000 && CLOUD && CLOUD.user && !document.querySelector('.modal-ov')) cloudOnAuth(CLOUD.user);
    hiddenAt = 0;
  });
})();
