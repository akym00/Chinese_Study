'use strict';

/* ============ 설정 ============ */
const STORE_KEY = 'cn-study-v1';
const TOTAL_WEEKS = 104;
const PEN_GREEN = '#1f9d47'; // 한자 쓰기 펜 색
const DAYS_PER_WEEK = 6;   // 주 6일 학습 (나머지 하루는 쉬는 날)
const TOTAL_SESSIONS = TOTAL_WEEKS * DAYS_PER_WEEK;
const STATE_VER = 2;       // 1 = 주 7일 구조, 2 = 주 6일 구조
const INTERVALS = [0, 1, 2, 4, 8, 16, 32]; // 복습 간격(일), 상자 번호 = 인덱스
const REC_MAX_MS = 60000; // 한 번에 녹음할 수 있는 최대 시간
const DAY_TYPES = [
  { id: 'words1', label: '단어 ①' },
  { id: 'words2', label: '단어 ②' },
  { id: 'sentences', label: '문법 + 핵심 문장' },        // 2026-12-27: 문법을 3일차로(그 문법으로 만든 문장을 같은 날 바로 연습)
  { id: 'grammar', label: '대화 + 롤플레이' },          // id 는 저장된 진도와 맞추려고 그대로 둔다
  { id: 'review', label: '복습 퀴즈 + 확장 코너' },
  { id: 'check', label: '주간 점검 · 문장 만들기' },
];
// 중급(37주차~, 2026-12-22): 초급과 다른 한 주 구성 — 긴 대화 듣기·받아쓰기, 짧은 글 읽기, 패턴 바꿔 말하기, 60초 말하기·작문
const MID_FROM = 37;
const MID_DAY_TYPES = [
  { id: 'mw1', label: '단어 ①' },
  { id: 'mw2', label: '단어 ② + 성어' },
  { id: 'mlisten', label: '대화 듣기 + 받아쓰기' },
  { id: 'mgrammar', label: '문법 + 바꿔 말하기' },
  { id: 'mread', label: '짧은 글 읽기' },
  { id: 'mout', label: '말하기 · 작문 점검' },
];
const MID_IDIOM_FROM = 39;   // 중급 입문 37~38주는 성어 없음
const MID_DAY_TYPES_INTRO = MID_DAY_TYPES.map((t) => (t.id === 'mw2' ? { ...t, label: '단어 ② + 퀴즈' } : t));
const dayTypesOf = (w) => (w >= MID_IDIOM_FROM ? MID_DAY_TYPES : w >= MID_FROM ? MID_DAY_TYPES_INTRO : DAY_TYPES);

const app = document.getElementById('app');
const cache = {};

/* ============ 툴팁 (마우스를 올리면 즉시 표시) ============ */
const tipEl = document.createElement('div');
tipEl.id = 'tip';
document.body.appendChild(tipEl);

function showTip(el) {
  const text = el.dataset.tip;
  if (!text) return;
  tipEl.textContent = text;
  tipEl.classList.add('on');
  const r = el.getBoundingClientRect();
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  const left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8)); // 화면 밖으로 안 나가게
  let top = r.top - h - 8;
  if (top < 8) top = r.bottom + 8; // 위쪽 공간이 없으면 아래에 표시
  tipEl.style.left = left + 'px';
  tipEl.style.top = top + 'px';
}
function hideTip() {
  tipEl.classList.remove('on');
}
let S = loadState();
let session = null;
let curriculum = null;
// 화면 전환마다 1씩 올립니다. 느리게 끝난 이전 화면의 비동기 그리기가 새 화면을 덮어쓰지 않게 막는 표식입니다.
let viewToken = 0;

/* ============ 유틸 ============ */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const weekOf = (cursor) => Math.floor(cursor / DAYS_PER_WEEK) + 1;
const dayOf = (cursor) => cursor % DAYS_PER_WEEK;
const weekPath = (n) => `data/week-${String(n).padStart(3, '0')}.json`;

function todayStr(d = new Date()) {
  return d.toLocaleDateString('sv-SE'); // YYYY-MM-DD (로컬 시간대)
}
function addDays(str, n) {
  const d = new Date(str + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return todayStr(d);
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
async function getJSON(path) {
  if (path in cache) return cache[path];
  // 단일 파일 버전: 내장 데이터(window.CN_DATA)가 있으면 fetch 없이 사용
  if (window.CN_DATA) {
    cache[path] = window.CN_DATA[path] || null;
    return cache[path];
  }
  try {
    const r = await fetch(path);
    if (!r.ok) throw new Error(r.status);
    cache[path] = await r.json();
  } catch (e) {
    cache[path] = null;
  }
  return cache[path];
}

/* ============ 저장 상태 ============ */
function defaultState() {
  // cursor: 완료한 학습 세션 수 (이걸로 주차/요일을 계산 → 하루 빠져도 진도가 밀리지 않음)
  // progress: 오늘 학습에서 완료한 단계 {cursor, done:[kind...]} (나갔다 와도 이어서 학습)
  return { ver: STATE_VER, cursor: 0, completed: {}, srs: {}, checks: {}, hsk: {}, progress: null, pre: {}, preSkip: false, panda: 'random', profile: {}, bam: null, pen: { w: 'normal', mode: 'order' } };
}
// 주 7일 구조(ver 1)로 저장된 진도를 주 6일 구조로 변환한다.
// 예전 4일차(문법+대화 듣기)→새 4일차에 롤플레이가 추가돼 그대로 4일차,
// 예전 5일차(롤플레이)는 4일차로 흡수, 6일차(복습)→5일차, 7일차(점검)→6일차.
function migrateState(st) {
  if (!st || st.ver === STATE_VER) return st;
  const old = Number(st.cursor) || 0;
  const wk = Math.floor(old / 7), d = old % 7;
  const nd = [0, 1, 2, 3, 3, 4, 5][d];
  st.cursor = Math.min(wk * DAYS_PER_WEEK + nd, TOTAL_SESSIONS);
  const pr = st.progress;
  if (pr && pr.cursor === old) {
    let done = (pr.done || []).slice();
    if (d === 4) done = ['grammar', 'dialogue'].concat(done.includes('speak') ? ['speak'] : []);
    st.progress = { cursor: st.cursor, done };
  } else st.progress = null;
  st.ver = STATE_VER;
  return st;
}
function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    return Object.assign(defaultState(), migrateState(raw));
  } catch (e) {
    return defaultState();
  }
}
function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(S));
  } catch (e) { /* 저장 실패는 무시 */ }
}
const isSunday = (d) => new Date(d + 'T00:00:00').getDay() === 0;
const diffDays = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 86400000);
// d(포함)부터 거꾸로 연속 학습일 수. 일요일(휴식일)과 쉬어가기 카드를 쓴 날은 끊지 않고 건너뛴다.
function streakFrom(d) {
  const rest = (S.bam && S.bam.rested) || {};
  let n = 0;
  for (let k = 0; k < 4000; k++) {
    if (S.completed[d]) n++;
    else if (!(rest[d] || isSunday(d))) break;
    d = addDays(d, -1);
  }
  return n;
}
function streak() {
  let d = todayStr();
  if (!S.completed[d]) d = addDays(d, -1);
  return streakFrom(d);
}

/* ============ 공휴일 · 연속 학습 보너스 · 학습 알림 ============ */
// 일요일과 아래 공휴일(대체공휴일 포함)은 '쉬는 날'로 보아 연속 일수에 넣지도, 끊지도 않는다. 2027년 날짜는 정부 고시로 확정되면 확인해 고쳐 주세요.
const HOLIDAYS = new Set(['2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', '2026-03-01', '2026-03-02', '2026-05-05', '2026-05-24', '2026-05-25', '2026-06-03', '2026-06-06', '2026-08-15', '2026-08-17', '2026-09-24', '2026-09-25', '2026-09-26', '2026-10-03', '2026-10-05', '2026-10-09', '2026-12-25',
  '2027-01-01', '2027-02-06', '2027-02-07', '2027-02-08', '2027-03-01', '2027-05-05', '2027-05-13', '2027-06-06', '2027-08-15', '2027-08-16', '2027-09-14', '2027-09-15', '2027-09-16', '2027-10-03', '2027-10-04', '2027-10-09', '2027-10-11', '2027-12-25', '2027-12-27']);
const isRestDay = (d, subj) => isSunday(d) || HOLIDAYS.has(d) || !!(subj === 'zh' && S.bam && S.bam.rested && S.bam.rested[d]);
function studiedMap(subj) {
  const m = {};
  if (subj === 'zh') Object.keys(S.completed || {}).forEach((d) => { if (S.completed[d]) m[d] = 1; });
  else if (subj === 'ko') Object.entries((S.ko && S.ko.days) || {}).forEach(([d, e]) => { if (e && e.n > 0) m[d] = 1; });
  else if (subj === 'bi') Object.values((S.bi && S.bi.done) || {}).forEach((d) => { if (d) m[d] = 1; });
  else if (subj === 'ma') Object.entries((S.ma && S.ma.days) || {}).forEach(([d, e]) => { if (e && e.n > 0) m[d] = 1; });
  return m;
}
// 보너스: 5~9일째 5, 10~14일째 10, 15일째부터 그 일수만큼(15,16,…), 100일째부터는 매일 100
const streakReward = (n) => (n < 5 ? 0 : n < 10 ? 5 : n < 15 ? 10 : Math.min(n, 100));
// 매일 성경·중학 수학(2026-12-28 사용자 요청): 6일 연속마다 50, 12일 100, 18일 150, 24일부터 6일마다 200(최대)
const streakReward6 = (n) => (n >= 6 && n % 6 === 0 ? Math.min(50 * (n / 6), 200) : 0);
const streakRewardOf = (subj, n) => (subj === 'bi' || subj === 'ma' ? streakReward6(n) : streakReward(n));
// 어제까지(쉬는 날은 건너뜀) 이어진 연속 학습일 수와, 마지막으로 공부한 날
function streakBefore(subj) {
  const m = studiedMap(subj); let d = addDays(todayStr(), -1), n = 0;
  for (let k = 0; k < 4000; k++) {
    if (isRestDay(d, subj)) { d = addDays(d, -1); continue; }
    if (m[d]) n++; else break;
    d = addDays(d, -1);
  }
  return n;
}
function streakToday(subj) {   // { n: 오늘 공부를 마치면 되는 연속 일수, reward, done: 오늘 이미 받았는지, rest: 오늘이 쉬는 날인지 }
  const t = todayStr(), rest = isRestDay(t, subj), n = streakBefore(subj) + 1;
  return { n, reward: rest ? 0 : streakRewardOf(subj, n), done: !!B().paid['sk:' + subj + ':' + t], rest, studied: !!studiedMap(subj)[t] };
}
function streakPay(subj) {   // 오늘 첫 학습을 마친 순간 호출. 받은 밤부 수를 돌려준다
  const st = streakToday(subj); if (st.rest || !st.reward) return 0;
  return bamOnce('sk:' + subj + ':' + todayStr(), st.reward);
}
const alarmHours = () => (S.alarmHours === 0 || S.alarmHours === 48 ? S.alarmHours : 24);
function alarmInfo(subj) {   // 쉬는 날을 뺀 '빠진 날'이 24시간 설정이면 1일, 48시간이면 2일 이상일 때 알림
  const h = alarmHours(); if (!h) return null;
  const m = studiedMap(subj), t = todayStr(); if (m[t] || isRestDay(t, subj)) return null;
  const days = Object.keys(m).sort(); if (!days.length) return null;
  const last = days[days.length - 1]; let miss = 0;
  for (let d = addDays(last, 1); d < t; d = addDays(d, 1)) if (!isRestDay(d, subj)) miss++;
  return miss >= (h === 48 ? 2 : 1) ? { miss, last } : null;
}
let openMsgDone = {};
function openMessages(subj) {   // 과목 화면을 처음 열 때 한 번: 학습 알림 + 연속 학습 보너스 안내
  if (openMsgDone[subj] || /nosplash/.test(location.hash)) return; openMsgDone[subj] = 1;
  const dayKey = 'cn-open-msg-' + subj, today = todayStr();   // 하루에 한 번만(과목별) 보여 준다
  try { if (localStorage.getItem(dayKey) === today) return; } catch (e) { /* 저장소가 막혀 있으면 열 때마다 */ }
  const lines = [], al = alarmInfo(subj), st = streakToday(subj);
  if (al) lines.push(`⏰ 공부한 지 ${al.miss + 1}일째예요. 오늘 조금이라도 이어가 볼까요?`);
  if (!st.studied && !st.rest && st.reward) lines.push(`🔥 오늘 학습하면 ${st.n}일 연속! 보너스 ${BAM.icon} ${st.reward}${BAM.name}`);
  else if (st.studied && st.done && st.reward) lines.push(`🔥 ${st.n}일 연속 학습 중이에요 (오늘 보너스 ${st.reward}${BAM.name} 받음)`);
  if (!lines.length) return;
  try { localStorage.setItem(dayKey, today); } catch (e) { /* 무시 */ }
  const el = document.createElement('div'); el.className = 'open-banner'; el.setAttribute('role', 'status');
  el.innerHTML = lines.map((l) => `<div>${esc(l)}</div>`).join('') + '<small>눌러서 닫기</small>';
  const end = () => el.remove(); el.onclick = end; setTimeout(end, 9000); document.body.appendChild(el);
}
const stageOf = (w) => curriculum.stages.find((s) => w >= s.from && w <= s.to);

/* ============ 레벨 (학습 단계 = 레벨) ============ */
const LEVEL_STYLE = [
  { name: '입문', icon: '🌱', color: '#2e9d4f', tint: '#dcf3e2' },
  { name: '초급', icon: '🌿', color: '#1d7fd1', tint: '#dbeafb' },
  { name: '중급', icon: '🌳', color: '#7b4fc9', tint: '#ebe1fa' },
  { name: '중고급', icon: '🔥', color: '#e07b1a', tint: '#fde8d2' },
  { name: '고급', icon: '👑', color: '#b3392f', tint: '#f5dcd8' },
];
const levelIdxOfWeek = (w) => Math.max(0, curriculum.stages.findIndex((s) => w >= s.from && w <= s.to));
const levelOfCursor = (c) => levelIdxOfWeek(Math.min(TOTAL_WEEKS, weekOf(c)));
const LV = (i) => Object.assign({ i }, curriculum.stages[i] || {}, LEVEL_STYLE[i] || LEVEL_STYLE[0]);

/* ============ 밤부(포인트) ============ */
// 밤부는 '학습의 거울'입니다. 오래 기억하는 것에 더 많이 주고, 하루 상한을 둡니다. 현금 가치 없음(판다 꾸미기·쉬어가기 카드에만 사용).
const BAM = { name: '밤부', icon: '🎋', dayFirst: 10, daySecond: 5, dayCap: 15, srsEach: 1, srsCap: 10, familEach: 5, familCap: 25,
  check: 20, checkMin: 80, hsk: 30, hskMin: 60, back: 15, backGap: 7, restPrice: 30, restMax: 2, limitedDays: 15 };
// 판다 옷(시작 화면 테마). limited = 그달에 limitedDays일 이상 학습하면 무료로 받는 한정판. 계절 화면은 기간 중 모두에게 자동으로 보이고, 옷장에 담으면 언제든 입을 수 있음.
const COSTUMES = [
  { id: 'spring', name: '초봄 판다', icon: '🌱', price: 0, desc: '기본 옷 · 연두빛 봄 언덕' },
  { id: 'dec', name: '12월 한정판', icon: '🎄', price: 80, limited: { month: 12 }, desc: '남자 판다 빨간 넥타이 · 여자 판다 빨간 모자' },
];
// 매일 성경·중학 수학 밤부 규칙(2026-12-28 사용자 요청)
const BAM_RULE = { biRead: 20, biMore: 10, biNote: 10, biShare: 5, biEra: 10, maBasic: 2, maHard: 5, roomFirst: 100, roomEach: 20 };
function bamRoomInvite(sj, uid) {   // 모임방 초대를 보낸 사람에게: 처음 한 사람 100, 그 뒤 새 사람마다 20 (과목별, 같은 사람은 한 번)
  const b = B(); if (b.paid['room:inv:' + sj + ':' + uid]) return 0;
  const first = !b.paid['room:first:' + sj]; b.paid['room:first:' + sj] = 1;
  return bamOnce('room:inv:' + sj + ':' + uid, first ? BAM_RULE.roomFirst : BAM_RULE.roomEach);
}
function bamSpend(n, key) { const b = B(); if (b.bal < n) return false; b.bal -= n; key = key || 'kex'; b.spent[key] = (b.spent[key] || 0) + n; b.rev++; save(); return true; }   // 밤부 쓰기(모든 과목 공통)
function B() {
  const b = S.bam = Object.assign({ rev: 0, bal: 0, total: 0, rest: 0, rested: {}, daily: {}, paid: {}, owned: {}, wear: null, gain: {}, spent: {} }, S.bam || {});
  b.owned.spring = 1; b.gain = b.gain || {}; b.spent = b.spent || {};
  return b;
}
function bamPut(n) { const b = B(), sj = (typeof curSubject === 'function' && curSubject()) || 'zh'; b.bal += n; b.total += n; b.gain[sj] = (b.gain[sj] || 0) + n; b.rev++; save(); return n; }   // gain: 과목별 획득 내역
function bamDaily(kind, n, cap) {                 // 하루 상한이 있는 적립
  const b = B(), d = todayStr(), day = b.daily[d] || (b.daily[d] = {});
  const g = Math.max(0, Math.min(n, cap - (day[kind] || 0)));
  if (!g) return 0;
  day[kind] = (day[kind] || 0) + g;
  Object.keys(b.daily).sort().slice(0, -14).forEach((k) => delete b.daily[k]);   // 2주치만 보관
  return bamPut(g);
}
function bamOnce(key, n) { const b = B(); if (b.paid[key]) return 0; b.paid[key] = 1; return bamPut(n); }   // 한 번만 받는 보상
const bamToday = () => Object.values(B().daily[todayStr()] || {}).reduce((x, y) => x + y, 0);
const lastStudyBefore = (t) => Object.keys(S.completed).filter((d) => d < t && S.completed[d]).sort().pop() || '';
// 일차를 마칠 때: 적립하고 {gain, lines}를 돌려준다
function bamOnFinish(week, type, checkScore, hskScore) {
  const t = todayStr(), n = Number(S.completed[t]) || 1, lines = [];
  const prev = lastStudyBefore(t);
  const a = bamDaily('day', n === 1 ? BAM.dayFirst : n === 2 ? BAM.daySecond : 0, BAM.dayCap);
  if (a) lines.push(`학습 완료 +${a}`);
  if (n === 1 && prev && diffDays(t, prev) >= BAM.backGap) { const g = bamOnce('back' + t, BAM.back); if (g) lines.push(`돌아온 걸 환영해요 +${g}`); }
  if (type === 'check' && checkScore != null && checkScore >= BAM.checkMin) { const g = bamOnce('chk' + week, BAM.check); if (g) lines.push(`주간 점검 ${BAM.checkMin}점 이상 +${g}`); }
  if (type === 'check' && hskScore != null && hskScore >= BAM.hskMin) { const g = bamOnce('hsk' + week, BAM.hsk); if (g) lines.push(`HSK 모의 합격 +${g}`); }
  return lines;
}
// 앱을 열 때마다: ① 빠진 날을 쉬어가기 카드로 덮기 ② 한정판 옷 받기. 알릴 문구 목록을 돌려준다.
function bamUpkeep() {
  const b = B(), t = todayStr(), msgs = [];
  const last = lastStudyBefore(t);
  if (last) {
    const miss = []; let d = addDays(last, 1);
    while (d < t) { if (!isSunday(d) && !b.rested[d] && !S.completed[d]) miss.push(d); d = addDays(d, 1); }
    if (miss.length && miss.length <= b.rest && streakFrom(last) >= 2) {
      miss.forEach((x) => { b.rested[x] = 1; });
      b.rest -= miss.length; b.rev++; save();
      msgs.push(`쉬어가기 카드 ${miss.length}장을 써서 연속 학습 기록을 지켰어요 🛡️`);
    }
  }
  const byMonth = {};
  Object.keys(S.completed).forEach((d) => { if (S.completed[d]) byMonth[d.slice(0, 7)] = (byMonth[d.slice(0, 7)] || 0) + 1; });
  COSTUMES.forEach((c) => {
    if (!c.limited || b.owned[c.id]) return;
    if (Object.keys(byMonth).some((m) => +m.slice(5) === c.limited.month && byMonth[m] >= BAM.limitedDays)) {
      b.owned[c.id] = 1; b.rev++; save(); msgs.push(`${c.icon} ${c.name}을(를) 받았어요! 기록 탭 옷장에서 입어 보세요`);
    }
  });
  return msgs;
}
function bamLimitedProgress(c) {   // 이번 달(해당 월) 학습일 수
  const t = todayStr(); if (+t.slice(5, 7) !== c.limited.month) return null;
  return Object.keys(S.completed).filter((d) => d.startsWith(t.slice(0, 7)) && S.completed[d]).length;
}
// 판다의 기분 = 최근 학습 상태
function bamMood() {
  const t = todayStr(), last = S.completed[t] ? t : lastStudyBefore(t);
  if (S.completed[t]) return { mood: 'love', msg: '오늘도 해냈어요! 판다가 행복해요' };
  if (!last) return { mood: 'laugh', msg: '처음 만났어요! 오늘 첫 학습을 시작해 볼까요?' };
  let missed = 0; const rest = B().rested;
  for (let d = addDays(last, 1); d < t; d = addDays(d, 1)) if (!isSunday(d) && !rest[d]) missed++;
  if (missed === 0) return { mood: 'joy', msg: '오늘도 같이 해요!' };
  if (missed === 1) return { mood: 'surprise', msg: '어? 판다가 기다리고 있었어요' };
  if (missed <= 3) return { mood: 'disappointed', msg: '조금 보고 싶었어요. 오늘 다시 시작해요' };
  return { mood: 'sad', msg: `많이 보고 싶었어요${diffDays(t, last) >= BAM.backGap ? ` · 돌아오면 +${BAM.back} ${BAM.name} 보너스!` : ''}` };
}
function bamFaceCard() {
  const b = B(), m = bamMood();
  return `<div class="bam-card"><div class="bam-face">${pandaFace(m.mood)}</div>
    <div class="bam-txt"><b>${BAM.icon} ${b.bal} ${BAM.name}</b></div></div>`;
}
function bamHomeBox() {
  const b = B(), m = bamMood();
  return `<section class="panel bambox"><div class="bam-face">${pandaFace(m.mood)}</div>
    <div class="bam-txt"><b>${BAM.icon} ${b.bal} ${BAM.name}</b><div class="muted small">${esc(m.msg)}</div>
    <div class="muted small">오늘 +${bamToday()}${b.rest ? ` · 🛡️ 쉬어가기 카드 ${b.rest}장` : ''}</div></div></section>`;
}
function pandaPrefHTML() {
  return `<section class="panel" id="panda-sec">
      <h2>🐼 시작 화면 판다</h2>
      <p class="hint">앱을 켤 때 나오는 판다를 고릅니다. '랜덤'이면 켤 때마다 바뀌고, 기념일에는 그 계절 옷을 입은 판다가 나옵니다.</p>
      <div class="chips" id="panda-pref">${[['random', '랜덤'], ['boy', '남자 판다'], ['girl', '여자 판다'], ['gender', '내 성별에 맞게']].map(([k, t]) => `<button class="chip${(S.panda || 'random') === k ? ' on' : ''}" data-panda="${k}">${t}</button>`).join('')}</div>
    </section>`;
}
function soundHelpHTML() {
  return `<details><summary><b>소리·마이크가 안 될 때</b></summary>
        <p><b>소리가 안 나요</b><br>① 휴대폰 옆면 <b>무음 스위치</b>를 풀고 미디어 볼륨을 올리세요(iPhone은 무음이면 웹 소리가 안 나는 경우가 있어요). ② 카카오톡 같은 앱 안의 브라우저가 아니라 <b>사파리/크롬</b>에서 여세요. ③ 안드로이드는 설정 > 텍스트 음성 변환(TTS)에 중국어 음성을 설치하세요.</p>
        <p><b>마이크가 안 돼요</b><br>${esc(micAdvice())}</p>
        <p class="hint">말하기 인식(마이크 버튼)은 iPhone에서 Siri와 받아쓰기가 켜져 있어야 하고, 지원이 불안정할 수 있어요. 녹음 기능은 마이크 권한만 있으면 됩니다.</p>
      </details>`;
}
function bamStratHTML() {
  const b = B();
  // 2026-12-28 사용자 요청: 공통 + 지금 과목의 것만 보인다(한국사 페이지에서 중국어 규칙이 보이지 않게)
  const sj = typeof curSubject === 'function' ? curSubject() : 'zh';
  const koTxt = sj === 'ko' && typeof KO_PTS !== 'undefined' ? KO_PTS : null;
  return `<details class="bam-strat"><summary>${BAM.name}의 획득·사용 전략</summary>
      <div class="strat-body">
      ${koTxt ? `<div class="strat-sub"><h4>한국사</h4>
        <p><b>모으기</b><span>심화(1~3급) 처음 푸는 문제 ${koTxt.tryPts}개 · 첫 시도 정답이면 합계 ${koTxt.okPts}개 · 틀렸다 다시 맞히면 ${koTxt.retryPts}개 더<br>기본(4~6급)은 절반: 푸는 것 ${KO_PTS_BASIC.tryPts}개 · 첫 시도 정답 합계 ${KO_PTS_BASIC.okPts}개 · 다시 맞히면 ${KO_PTS_BASIC.retryPts}개 더</span></p>
        <p><b>쓰기</b><span>명문해설 ${koTxt.explainCost}개 · 힌트(한 문제에 한 번) 기본 ${KO_PTS_BASIC.hintCost}개, 심화 ${koTxt.hintCost}개 (한 번 연 힌트는 다시 볼 때 공짜)</span></p>
        <p><b>미션 보너스</b><span>5문제·10문제 미션에서 <b>만점(100점)</b>이면 문제 수 × 10개를 더 드려요(5문제 50개, 10문제 100개). 정답률 80% 이상은 칭찬만 있고 보너스는 없어요. 문제를 풀 때 받는 밤부는 미션이어도 평소대로 받아요.</span></p>
        <p><b>제한 시간</b><span>한 문제당 기본 6·5·4급 75·85·95초, 심화 3·2·1급 90·100·110초예요. 기본 등급 사용자가 심화 문제를 풀면 +10초, 심화 등급 사용자가 기본 문제를 풀면 −10초. 미션은 문제들의 제한 시간을 모두 더한 시간이 한도이고, 넘기면 미션이 끝나요(못 푼 문제는 오답, 보너스 없음). <b>자유 풀이에서 제한 시간을 넘기면 그 풀이의 ${BAM.name}는 지급되지 않아요</b>(재도전도 시간을 새로 재요).</span></p>
        <p><b>하루 한도</b><span>하루에 20문제까지 풀 수 있어요. 더 풀고 싶으면 5문제씩 하루 2번까지 추가할 수 있고, 값은 기본 급수 10개·15개, 심화 급수 20개·30개예요. 추가한 문제에도 모든 밤부 규칙이 그대로 적용돼요.</span></p>
        <p><b>요령</b><span>힌트에 밤부가 들어가니, 아는 문제는 바로 풀고 헷갈릴 때만 쓰면 더 많이 모아요.</span></p></div>` : ''}
      ${sj === 'tp' && typeof TP_PTS !== 'undefined' ? `<div class="strat-sub"><h4>한국어(TOPIK)</h4>
        <p><b>모으기</b><span>처음 푸는 문제 ${TP_PTS.tryPts}개 · 첫 시도 정답이면 합계 ${TP_PTS.okPts}개 · 틀렸다 다시 맞히면 ${TP_PTS.retryPts}개 더</span></p>
        <p><b>쓰기</b><span>해설 ${TP_PTS.explainCost}개</span></p>
        <p><b>요령</b><span>힌트는 공짜예요. 내 언어로 힌트를 보고 첫 시도에 도전해 보세요.</span></p></div>` : ''}
      ${sj === 'zh' ? `<div class="strat-sub"><h4>중국어</h4>
        <p><b>모으기</b><span>하루 첫 학습 +${BAM.dayFirst}, 두 번째 +${BAM.daySecond} · 복습 카드 +${BAM.srsEach} · 익숙한 단어 +${BAM.familEach} · 주간 점검 +${BAM.check} · HSK +${BAM.hsk} · 오랜만에 복귀 +${BAM.back}</span></p>
        <p><b>게임 기록</b><span>문장 게임은 한 판을 마칠 때 걸린 시간(문장 읽기 포함)이 기록돼요. 끝나면 내 기록·평균·최고·순위를 보여 주고, 한 번 더 도전할 수 있어요. 이전 기록의 평균보다 빠르면 5개, 최고 기록을 깨면 10개를 더 드려요(각각 한 주차 게임에서 한 번씩). 이미 끝낸 날을 다시 풀 때는 게임 밤부와 기록을 딱 한 번만 인정해요.</span></p>
        <p><b>요령</b><span>매일 조금씩 이어가면 하루 보너스를 꾸준히 받아요.</span></p>
        <p><b>추가 학습</b><span>하루 2일차를 마친 뒤 ${BAM.name} 20개로 1일차를 더 할 수 있어요(하루 2번까지). 일정이 밀려 있을 땐 그냥 계속할 수 있어요.</span></p></div>` : ''}
      ${sj === 'bi' ? `<div class="strat-sub"><h4>매일 성경</h4>
        <p><b>완독</b><span>하루 분량을 읽고 「읽기 확인」을 누르면 ${BAM_RULE.biRead}개, 같은 날 한 일차를 더 읽을 때마다 ${BAM_RULE.biMore}개씩 더</span></p>
        <p><b>묵상</b><span>읽은 뒤 「오늘의 묵상」에서 내 한 줄을 남기면 ${BAM_RULE.biNote}개, 그 글을 공유하면 ${BAM_RULE.biShare}개 더 (일차마다 한 번)</span></p>
        <p><b>시대</b><span>「지금 읽는 시대」를 펼쳐 보면 ${BAM_RULE.biEra}개(시대마다 한 번), 그 시대 문제를 처음 맞히면 3개</span></p></div>` : ''}
      ${sj === 'ma' ? `<div class="strat-sub"><h4>중학 수학</h4>
        <p><b>문제</b><span>처음 맞힌 문제마다 기본 ${BAM_RULE.maBasic}개, 실력·심화 ${BAM_RULE.maHard}개 (숫자 바꿔 풀기는 없음)</span></p>
        <p><b>그 밖</b><span>오늘의 15분 완료 3개 · 평가 80점 이상 5개 · ○× 빠른 점검 만점 2개 (하루 한 번씩)</span></p></div>` : ''}
      <div class="strat-sub"><h4>공통</h4>
        ${sj === 'bi' || sj === 'ma' ? `<p><b>연속 학습</b><span>6일 연속이면 50개, 12일 100개, 18일 150개, 24일부터는 6일 연속될 때마다 200개(최대). 일요일·공휴일은 세지도 끊지도 않아요.</span></p>
        <p><b>모임방</b><span>모임방에 처음으로 한 사람을 초대하면 ${BAM_RULE.roomFirst}개, 그 뒤로 새 사람을 초대할 때마다 ${BAM_RULE.roomEach}개 (같은 사람은 한 번만)</span></p>` : ''}
        <h5>🛡️ 쉬어가기 카드</h5>
    <div class="bam-row"><span class="bam-ic">🛡️</span><div><b>하루 빠져도 연속 기록 유지</b><div class="muted small">쉬는 날이 생기면 자동으로 써서 연속 학습일을 지켜요. 일요일은 원래 쉬는 날이에요. 최대 ${BAM.restMax}장까지 가질 수 있어요.</div></div>
      <button data-bam="rest" ${b.rest >= BAM.restMax || b.bal < BAM.restPrice ? 'disabled' : ''}>${BAM.icon} ${BAM.restPrice}로 받기</button></div>
        ${sj === 'bi' || sj === 'ma' ? '' : `<p><b>연속 학습 보너스</b><span>과목마다 따로 셉니다(중국어·한국사). 일요일과 공휴일(쉬어가기 카드를 쓴 날 포함)은 세지도 끊지도 않아요. 5일째부터 9일째까지 매일 5개, 10~14일째 매일 10개, 15일째부터는 그 일수만큼(15일째 15개, 16일째 16개…) 100일째부터는 매일 100개를 그날 첫 학습을 마칠 때 받아요. 과목을 열 때 오늘 받을 보너스를 알려 줘요.</span></p>`}
        <p><b>학습 알림</b><span>쉬는 날을 뺀 24시간(또는 48시간) 동안 학습이 없으면 과목을 열 때 알려 드려요. 내 정보에서 24시간·48시간·끄기를 고를 수 있어요.</span></p>
        <p><b>쓰기</b><span>판다 옷 12월 한정판 80개(12월에 ${BAM.limitedDays}일 학습하면 무료)</span></p></div>
      </div>
    </details>`;
}
function bamPanelHTML() {
  const b = B(), lp = (c) => { const n = bamLimitedProgress(c); return n == null ? '' : ` · 이번 달 ${n}/${BAM.limitedDays}일`; };
  const rows = COSTUMES.map((c) => {
    const own = !!b.owned[c.id], worn = b.wear === c.id;
    const how = own ? '보유 중' : `🔒 ${BAM.icon} ${c.price}${c.limited ? ` 또는 ${c.limited.month}월에 ${BAM.limitedDays}일 학습하면 무료${lp(c)}` : ''}`;
    const btn = own ? `<button data-bam="wear:${c.id}" class="${worn ? 'primary' : ''}">${worn ? '입는 중' : '입기'}</button>` : `<button data-bam="buy:${c.id}" ${b.bal < c.price ? 'disabled' : ''}>${BAM.icon} ${c.price}로 받기</button>`;
    // 2026-12-28 사용자 요청: 옷마다 접었다 펼치기(제목 줄에 이름·상태만)
    return `<details class="bam-cos"><summary><span class="bam-ic">${c.icon}</span><b>${esc(c.name)}</b><small>${worn ? '입는 중' : own ? '보유 중' : '🔒'}</small></summary><div class="bam-row"><div><div class="muted small">${esc(c.desc)}</div><div class="small">${how}</div></div>${btn}</div></details>`;
  }).join('');
  return `<section class="panel" id="bam-panel">
    <h2>${BAM.icon} ${BAM.name}와 판다 옷장</h2>
    <div class="stats-row"><button type="button" class="stat stat-btn" data-bam="info:gain"><b>${b.total}</b>획득 ▸</button><button type="button" class="stat stat-btn" data-bam="info:use"><b>${b.total - b.bal}</b>사용 ▸</button><div class="stat"><b>${b.bal}</b>현재</div></div>
    <div class="bam-msg"><div class="muted small">${esc(bamMood().msg)}</div><div class="muted small">오늘 +${bamToday()}${b.rest ? ` · 🛡️ 쉬어가기 카드 ${b.rest}장` : ''}</div></div>
    <p class="hint">${BAM.name}는 현금으로 바꿀 수 없고, 판다 옷과 쉬어가기 카드, 해설 보기에만 쓰여요.</p>
    ${bamStratHTML()}
    <h3>👗 판다 옷장</h3>
    <p class="hint">시작 화면의 판다 옷입니다. 계절 옷은 그 기간에 누구에게나 자동으로 보이고, 옷장에 담으면 아무 때나 입을 수 있어요.</p>
    ${rows}
    <div class="row"><button data-bam="wear:auto" class="${b.wear ? '' : 'primary'}">${b.wear ? '계절에 맞게 자동으로' : '✓ 계절에 맞게 자동으로'}</button></div>
  </section>`;
}
const BAM_SUBJ = { zh: '중국어', ko: '한국사', ja: '일본어', tp: '한국어(TOPIK)', bi: '매일 성경', ma: '중학 수학' };
function bamInfo(kind) {
  const b = B(), rows = [];
  if (kind === 'gain') {
    Object.keys(b.gain).filter((k) => b.gain[k] > 0).forEach((k) => rows.push([`${BAM_SUBJ[k] || k} 학습`, b.gain[k]]));
    const known = Object.values(b.gain).reduce((x, y) => x + y, 0), rest = b.total - known;
    if (rest > 0) rows.push(['과목 구분 기록 이전', rest]);
  } else {
    if (b.spent.kex) rows.push(['한국사 명문해설 보기', b.spent.kex]);
    if (b.spent.tex) rows.push(['한국어 해설 보기', b.spent.tex]);
    if (b.spent.rest) rows.push([`쉬어가기 카드 ${Math.round(b.spent.rest / BAM.restPrice)}장`, b.spent.rest]);
    if (b.spent.cos) rows.push(['판다 옷(옷장)', b.spent.cos]);
    const known = (b.spent.kex || 0) + (b.spent.tex || 0) + (b.spent.rest || 0) + (b.spent.cos || 0), rest = b.total - b.bal - known;
    if (rest > 0) rows.push(['사용처 구분 기록 이전', rest]);
  }
  const sum = rows.reduce((x, r) => x + r[1], 0);
  const ov = document.createElement('div'); ov.className = 'modal-ov'; ov.dataset.baminfo = kind;
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h3>${BAM.icon} ${BAM.name} ${kind === 'gain' ? '획득 내역 (과목별)' : '사용 내역 (사용처별)'}</h3>
    ${rows.length ? `<table class="bam-info">${rows.map(([n, v]) => `<tr><td>${esc(n)}</td><td><b>${v}</b></td></tr>`).join('')}<tr class="sum"><td>합계</td><td><b>${sum}</b></td></tr></table>` : `<p class="muted">아직 ${kind === 'gain' ? '획득' : '사용'}한 내역이 없어요.</p>`}
    <div class="row"><button type="button" class="primary" data-ok>닫기</button></div></div>`;
  ov.onclick = (e) => { if (e.target === ov || e.target.closest('[data-ok]')) ov.remove(); };
  document.body.appendChild(ov);
}
function bamAction(act) {
  if (act.startsWith('info:')) return bamInfo(act.slice(5));
  const b = B(); let msg = '';
  if (act === 'rest') {
    if (b.rest >= BAM.restMax) msg = `쉬어가기 카드는 ${BAM.restMax}장까지 가질 수 있어요`;
    else if (b.bal < BAM.restPrice) msg = `${BAM.name}가 부족해요`;
    else { b.bal -= BAM.restPrice; b.spent.rest = (b.spent.rest || 0) + BAM.restPrice; b.rest++; b.rev++; msg = '쉬어가기 카드를 받았어요 🛡️'; }
  } else if (act.startsWith('buy:')) {
    const c = COSTUMES.find((x) => x.id === act.slice(4));
    if (c && !b.owned[c.id] && b.bal >= c.price) { b.bal -= c.price; b.spent.cos = (b.spent.cos || 0) + c.price; b.owned[c.id] = 1; b.rev++; msg = `${c.icon} ${c.name}을(를) 옷장에 담았어요`; } else msg = `${BAM.name}가 부족해요`;
  } else if (act.startsWith('wear:')) {
    const id = act.slice(5);
    if (id === 'auto') { b.wear = null; b.rev++; msg = '계절에 맞게 자동으로 바꿨어요'; }
    else if (b.owned[id]) { b.wear = id; b.rev++; msg = '다음에 앱을 켤 때 입고 나와요'; }
  }
  save();
  if (typeof cloudSync === 'function') cloudSync(null);
  const old = document.getElementById('bam-panel');
  if (old) old.outerHTML = bamPanelHTML();
  if (msg) toast(msg, 'good');
}

/* ============ 간격 반복(SRS) ============ */
function dueCards() {   // 같은 복습일이면 '살펴본(노랑) 단어'를 먼저
  const t = todayStr();
  return Object.entries(S.srs)
    .filter(([, c]) => c.due <= t)
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || (b[1].seen ? 1 : 0) - (a[1].seen ? 1 : 0))
    .slice(0, 12)
    .map(([zh, c]) => ({ zh, ...c }));
}
function grade(item, ok) {
  const c = S.srs[item.zh];
  if (!c) return;
  const was = c.box;
  c.box = ok ? Math.min(c.box + 1, INTERVALS.length - 1) : 0;
  c.due = addDays(todayStr(), INTERVALS[c.box]);
  if (ok) {
    bamDaily('srs', BAM.srsEach, BAM.srsCap);                                          // 복습 카드 정답
    if (was < 3 && c.box >= 3 && !c.fam) { c.fam = 1; bamDaily('fam', BAM.familEach, BAM.familCap); }   // '익숙한 단어'가 된 순간(한 단어당 1번)
  }
  save();
}

/* ============ 음성 (듣기 / 음성 인식) ============ */
/* ---- 휴대폰(특히 iPhone)에서 소리·마이크 문제를 줄이기 위한 도우미 ---- */
const UA = navigator.userAgent || '';
const IS_IOS = /iP(hone|ad|od)/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IN_APP = /KAKAOTALK|NAVER|Line\/|FBAN|FBAV|Instagram|DaumApps|; wv\)/i.test(UA);
function micAdvice() {
  if (location.protocol === 'file:') return '파일을 직접 연 화면에서는 마이크를 쓸 수 없어요. GitHub 주소(https://…github.io)로 열어 주세요.';
  if (IN_APP) return '카카오톡·네이버 같은 앱 안의 브라우저에서는 마이크가 막혀요. 사파리(또는 크롬)에서 열어 주세요.';
  if (IS_IOS) return 'iPhone: 사파리 주소창의 [ᴀA] 또는 사이트 설정 버튼 > 웹 사이트 설정 > 마이크 → "허용"으로 바꾸세요. (설정 > 앱 > Safari > 마이크 에서 "묻기"로 두어도 됩니다.) 말하기 인식은 설정 > 일반 > 키보드 > 받아쓰기 켜기와 Siri 켜기도 필요해요. 바꾼 뒤 페이지를 새로고침하세요.';
  return '주소창 왼쪽의 자물쇠(설정) 메뉴에서 마이크를 "허용"으로 바꾼 뒤 새로고침하세요.';
}
// iPhone은 무음 스위치가 켜져 있으면 웹 소리가 휴대폰 스피커로 안 나오는 경우가 있어, 짧은 무음 재생으로 '재생 모드'를 먼저 깨운다
let silentAudio = null;
function unlockAudio() {
  try {
    if (!silentAudio) { silentAudio = new Audio('data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='); silentAudio.setAttribute('playsinline', ''); }
    silentAudio.currentTime = 0; const p = silentAudio.play(); if (p && p.catch) p.catch(() => {});
  } catch (e) { /* 무시 */ }
}
document.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
let ttsWarned = 0;
function zhVoice() {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  return vs.find((v) => /zh[-_]cn/i.test(v.lang)) || vs.find((v) => /^zh/i.test(v.lang)) || vs.find((v) => /chinese|中文|普通话|mandarin/i.test(v.name)) || null;
}
if ('speechSynthesis' in window) { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); } catch (e) { /* 무시 */ } }
/* 성우 녹음(mp3): audio/zh/<종류글자>/<id>.mp3(없으면 audio/zh/<id>.mp3)가 있으면 그 소리로, 없거나 실패하면 기기 음성(TTS)으로 읽는다. id 는 zh-ids.js(= audio/zh-list.csv)의 파일명 */
let zhAudioEl = null; const zhMiss = {};
// 천천히 듣기(0.8배): 기기마다 따로 기억(localStorage). 레슨 화면 위 🐢 버튼으로 켜고 끈다.
const slowOn = () => { try { return localStorage.getItem('zh-slow') === '1'; } catch (e) { return false; } };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-slow]'); if (!b) return;
  const on = !slowOn(); try { localStorage.setItem('zh-slow', on ? '1' : '0'); } catch (er) { /* 무시 */ }
  document.querySelectorAll('[data-slow]').forEach((x) => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  toast(on ? '천천히 듣기(0.8배) 켬' : '보통 빠르기로 들어요', 'good');
});
let speakBusy = false, speakTimer = 0;   // 발음이 끝나기 전에는 true (단어 학습에서 다음 단어 클릭을 막는 데 쓴다)
const speakStart = () => { speakBusy = true; clearTimeout(speakTimer); speakTimer = setTimeout(() => { speakBusy = false; document.querySelectorAll('.wcard.speaking').forEach((c) => c.classList.remove('speaking')); }, 9000); };   // 끝 신호가 없어도 9초 뒤엔 풀림
const speakEnd = () => { speakBusy = false; clearTimeout(speakTimer); document.querySelectorAll('.wcard.speaking').forEach((c) => c.classList.remove('speaking')); };
// sp === 'B' 이면 대화 B역 전용 남성 음성(ZH_B, audio/zh/b/)을 먼저 쓴다. 없으면 공통 음원.
// file: 정해진 음원 주소(HSK 모의문제 audio/zh/h/<문제 id>.mp3)를 먼저 튼다. 없으면 아래 순서대로.
function speak(text, sp, file) {
  const t = String(text).trim();
  if (file && !zhMiss[file]) {
    try { speechSynthesis.cancel(); } catch (e) { /* 무시 */ }
    speakStart();
    try {
      if (zhAudioEl) zhAudioEl.pause();
      const a = new Audio(file); zhAudioEl = a; let failed = false;
      if (slowOn()) { a.preservesPitch = true; a.playbackRate = 0.8; }
      a.onended = speakEnd; a.onpause = speakEnd;
      const fb = (er) => { if (failed || zhAudioEl !== a) return; failed = true; if (er ? er.name === 'NotSupportedError' : !(a.error && a.error.code === 2)) zhMiss[file] = 1; speak(text, sp); };   // 진짜 없을 때만 '없음'으로 기억
      a.onerror = () => fb(); const p = a.play(); if (p && p.catch) p.catch((er) => { speakEnd(); fb(er); });
    } catch (e) { speak(text, sp); }
    return;
  }
  const id = (sp === 'B' && typeof ZH_B !== 'undefined' && ZH_B[t]) || ZH_IDS[t];
  if (!id || zhMiss[id]) return speakTTS(text);
  try { speechSynthesis.cancel(); } catch (e) { /* 무시 */ }
  speakStart();
  // 새 위치(audio/zh/<종류글자>/id.mp3)를 먼저, 없으면 예전 위치(audio/zh/id.mp3), 그래도 없으면 기기 음성
  const urls = ['audio/zh/' + id.charAt(0) + '/' + id + '.mp3', 'audio/zh/' + id + '.mp3'];
  const tryAt = (n, retry = 0) => {
    try {
      if (zhAudioEl) zhAudioEl.pause();
      const a = new Audio(urls[n]); zhAudioEl = a; let failed = false;
      if (slowOn()) { a.preservesPitch = true; a.playbackRate = 0.8; }   // 🐢 천천히 듣기(0.8배)
      a.onended = speakEnd; a.onpause = speakEnd;
      // 2026-12-27: 한 번 삐끗했다고 그 문장을 '음원 없음'으로 굳히지 않는다(굳으면 그 뒤로 계속 기기 음성 → 아이폰에서 소리가 나다 말다 함)
      //  · play() 가 막히거나 끊긴 것(AbortError·NotAllowedError 등)은 같은 파일로 한 번 더 · 받다가 끊긴 것(네트워크)도 같은 파일로 한 번 더
      //  · 파일이 정말 없을 때(404·형식 오류)만 다음 위치 → 끝까지 없으면 그때 기기 음성
      const fb = (er) => {
        if (failed || zhAudioEl !== a) return; failed = true;
        const code = a.error && a.error.code, transient = er ? er.name !== 'NotSupportedError' : code === 2;   // 2 = MEDIA_ERR_NETWORK
        if (transient) { if (retry < 1) return setTimeout(() => { if (zhAudioEl === a) { speakStart(); tryAt(n, retry + 1); } }, 250); return speakTTS(text); }   // 두 번 다 끊기면 이번만 기기 음성(기억하지 않음)
        if (n + 1 < urls.length) tryAt(n + 1); else { zhMiss[id] = 1; speakTTS(text); }
      };
      a.onerror = () => fb(); const p = a.play(); if (p && p.catch) p.catch((er) => { speakEnd(); fb(er); });
    } catch (e) { speakTTS(text); }
  };
  tryAt(0);
}
function speakTTS(text) {
  if (!('speechSynthesis' in window)) { toast('이 기기·앱은 소리 재생을 지원하지 않아요. 크롬이나 사파리에서 열어 보세요.', 'bad'); return; }
  unlockAudio();
  try { speechSynthesis.cancel(); } catch (e) { /* 무시 */ }
  setTimeout(() => {          // 휴대폰에서는 cancel 직후 바로 speak 하면 소리가 씹히는 경우가 있어 잠깐 쉰다
    const u = new SpeechSynthesisUtterance(text);
    const v = zhVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'zh-CN';
    u.rate = slowOn() ? 0.68 : 0.85; u.volume = 1;
    u.onend = speakEnd; speakStart();
    let started = false;
    u.onstart = () => { started = true; };
    u.onerror = (e) => { speakEnd(); if (e.error && e.error !== 'canceled' && e.error !== 'interrupted' && ttsWarned++ < 3) toast('소리를 재생하지 못했어요 (' + e.error + ')', 'bad'); };
    try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) { return; }
    setTimeout(() => {        // 1.5초가 지나도 시작을 못 했으면 원인을 안내
      if (started || speechSynthesis.speaking || ttsWarned >= 3) return;
      ttsWarned++;
      toast(zhVoice() ? '소리가 안 나면 휴대폰 무음 모드·미디어 볼륨을 확인하세요' : '이 기기에 중국어 음성이 없어요. 설정 > 텍스트 음성 변환(TTS)에서 중국어 음성을 설치해 주세요', 'bad');
    }, 1500);
  }, 40);
}
function listen(cb) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return cb(null, '이 브라우저는 음성 인식을 지원하지 않습니다. Chrome을 권장합니다.');
  const r = new SR();
  r.lang = 'zh-CN';
  r.onresult = (e) => cb(e.results[0][0].transcript);
  r.onerror = (e) => {
    const m = { 'not-allowed': '마이크 사용이 허용되지 않았어요. ', 'service-not-allowed': '음성 인식 서비스를 쓸 수 없어요. ', 'audio-capture': '마이크를 찾을 수 없어요. ' }[e.error];
    if (m) cb(null, m + micAdvice());
    else if (e.error === 'no-speech') cb(null, '목소리가 들리지 않았어요. 다시 눌러 말해 보세요.');
    else cb(null, '인식 오류: ' + e.error);
  };
  r.start();
}
const norm = (s) => s.replace(/[\s，。！？、,.!?]/g, '');
function similarity(heard, target) {
  const A = norm(heard), B = norm(target);
  if (!B) return 0;
  let hit = 0;
  for (const ch of B) if (A.includes(ch)) hit++;
  return hit / B.length;
}

/* ============ 녹음 저장소 (IndexedDB) ============ */
function withStore(mode, fn) {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('indexedDB 미지원'));
    const open = indexedDB.open('cn-study-rec', 1);
    open.onupgradeneeded = () => { open.result.createObjectStore('recs', { keyPath: 'id', autoIncrement: true }); };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('recs', mode);
      let result;
      const req = fn(tx.objectStore('recs'));
      if (req) req.onsuccess = () => { result = req.result; };
      tx.oncomplete = () => { db.close(); resolve(result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
const saveRec = (rec) => withStore('readwrite', (s) => s.add(rec));
const listRecs = () => withStore('readonly', (s) => s.getAll());
const deleteRec = (id) => withStore('readwrite', (s) => s.delete(id));

// 앱 안에서 뜨는 확인창. (일부 휴대폰 앱·미리보기 화면은 기본 confirm()을 막기 때문)
const nativeConfirm = window.confirm;
function askConfirm(msg, opt = {}) {
  if (window.confirm !== nativeConfirm) return Promise.resolve(window.confirm(msg));   // 테스트용 대체
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'modal-ov';
    ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><p class="modal-msg"></p>
      <div class="row"><button type="button" data-no></button><button type="button" class="primary" data-ok></button></div></div>`;
    ov.querySelector('.modal-msg').textContent = msg;
    ov.querySelector('[data-no]').textContent = opt.no || '취소'; ov.querySelector('[data-ok]').textContent = opt.ok || '확인';
    if (opt.tag) ov.dataset[opt.tag] = '1';
    const end = (v) => { ov.remove(); resolve(v); };
    ov.querySelector('[data-ok]').onclick = () => end(true);
    ov.querySelector('[data-no]').onclick = () => end(false);
    document.body.appendChild(ov);
    ov.querySelector('[data-ok]').focus();
  });
}
// 화면 가운데에 잠깐 뜨는 알림 (정답/오답 안내)
/* ============ 마스코트: 자체 제작 판다 (SVG, 표정 5종) ============ */
let pandaSeq = 0;
const moodOf = (s, t) => (!t ? 'joy' : s === t ? 'love' : s / t >= 0.8 ? 'laugh' : s / t >= 0.5 ? 'joy' : 'sad');
// 표정: laugh(웃음) joy(기쁨) love(사랑) sad(슬픔) disappointed(실망) surprise(놀람) — assets/face_*.webp, 없으면 SVG로 대체
const SVG_FALLBACK = { laugh: 'joy', joy: 'happy', love: 'joy', sad: 'oops', disappointed: 'oops', surprise: 'cheer' };
function pandaFace(mood = 'joy') {
  const src = window.CN_IMG && window.CN_IMG['face_' + mood];
  if (src) return `<img class="panda" src="${src}" alt="" draggable="false">`;
  return pandaSVG(SVG_FALLBACK[mood] || mood, 'face');
}
function pandaSVG(mood = 'happy', part = 'full') {
  const u = 'pd' + (++pandaSeq);   // 같은 화면에 여러 개 있어도 id가 겹치지 않도록
  const ink = '#2f2927', pink = '#f4a6a0', leaf = '#6fae5a', leaf2 = '#4f8f43';
  const eyeOpen = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="7.5" fill="#1c1716"/><circle cx="${x + 2.2}" cy="${y - 2.6}" r="2.4" fill="#fff"/><circle cx="${x - 2.2}" cy="${y + 2.6}" r="1.1" fill="#fff" opacity=".8"/>`;
  const eyeJoy = (x, y) => `<path d="M${x - 7},${y + 2} Q${x},${y - 8} ${x + 7},${y + 2}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`;
  const E = {
    wave: [eyeOpen(78, 82), eyeOpen(122, 82)],
    happy: [eyeOpen(78, 82), eyeOpen(122, 82)],
    joy: [eyeJoy(78, 83), eyeJoy(122, 83)],
    cheer: [eyeOpen(78, 82), eyeOpen(122, 82)],
    oops: [eyeOpen(78, 84), eyeOpen(122, 84)],
  }[mood] || [];
  const mouth = {
    wave: `<path d="M90,100 Q100,114 110,100 Z" fill="#7a2f2f" stroke="#7a2f2f" stroke-width="2" stroke-linejoin="round"/><path d="M94,106 Q100,112 106,106 Q100,103 94,106Z" fill="${pink}"/>`,
    happy: `<path d="M88,99 Q100,112 112,99" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`,
    joy: `<path d="M86,98 Q100,122 114,98 Z" fill="#7a2f2f" stroke="#7a2f2f" stroke-width="2" stroke-linejoin="round"/><path d="M92,108 Q100,118 108,108 Q100,104 92,108Z" fill="${pink}"/>`,
    cheer: `<path d="M90,102 Q100,108 110,102" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`,
    oops: `<path d="M91,108 Q95,102 100,107 Q105,112 109,106" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`,
  }[mood] || '';
  const brows = {
    cheer: `<path d="M66,64 L88,70 M134,64 L112,70" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`,
    oops: `<path d="M68,68 L88,62 M132,68 L112,62" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>`,
  }[mood] || '';
  const tear = mood === 'oops' ? `<path d="M126,95 Q131,104 126,108 Q121,104 126,95Z" fill="#8cc9ef"/>` : '';
  const sparkle = mood === 'joy' ? `<g fill="#f6c343"><path d="M30,40 l3,8 8,3 -8,3 -3,8 -3,-8 -8,-3 8,-3z"/><path d="M168,30 l2.5,6 6,2.5 -6,2.5 -2.5,6 -2.5,-6 -6,-2.5 6,-2.5z"/></g>` : '';
  const head = `
    <circle cx="58" cy="42" r="18" fill="url(#${u}k)"/><circle cx="142" cy="42" r="18" fill="url(#${u}k)"/>
    <circle cx="58" cy="44" r="8" fill="#6b5b57" opacity=".55"/><circle cx="142" cy="44" r="8" fill="#6b5b57" opacity=".55"/>
    <ellipse cx="100" cy="80" rx="54" ry="47" fill="url(#${u}w)"/>
    <ellipse cx="77" cy="82" rx="15" ry="18.5" transform="rotate(22 77 82)" fill="url(#${u}k)"/>
    <ellipse cx="123" cy="82" rx="15" ry="18.5" transform="rotate(-22 123 82)" fill="url(#${u}k)"/>
    ${E.join('')}${brows}${tear}
    <circle cx="64" cy="100" r="8" fill="${pink}" opacity=".55"/><circle cx="136" cy="100" r="8" fill="${pink}" opacity=".55"/>
    <ellipse cx="100" cy="93" rx="7.5" ry="5.2" fill="#4a3a36"/><ellipse cx="98" cy="91.5" rx="2.4" ry="1.4" fill="#fff" opacity=".55"/>
    ${mouth}`;
  const defs = `<defs>
    <radialGradient id="${u}w" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ece5da"/></radialGradient>
    <radialGradient id="${u}k" cx="38%" cy="30%" r="85%"><stop offset="0" stop-color="#5a504d"/><stop offset="1" stop-color="${ink}"/></radialGradient></defs>`;
  const flat = (s) => s.replace(/\n\s*/g, '');
  if (part === 'face') return flat(`<svg class="panda" viewBox="30 14 140 128" role="img" aria-label="판다">${defs}${head}${sparkle}</svg>`);
  const bamboo = `<g transform="translate(156,92) rotate(14)"><path d="M0,0 L0,-38" stroke="${leaf2}" stroke-width="3" stroke-linecap="round"/>
    <path d="M0,-12 Q16,-20 22,-36 Q6,-32 0,-12Z" fill="${leaf}"/><path d="M0,-20 Q-16,-30 -20,-46 Q-4,-42 0,-20Z" fill="${leaf}"/><path d="M0,-34 Q8,-48 4,-62 Q-6,-48 0,-34Z" fill="#8cc36f"/></g>`;
  const arm = mood === 'joy' || mood === 'cheer' || mood === 'wave'
    ? `<ellipse cx="150" cy="118" rx="13" ry="27" transform="rotate(-32 150 118)" fill="url(#${u}k)"/>${mood === 'wave' ? bamboo : ''}`
    : `<ellipse cx="146" cy="150" rx="13" ry="26" transform="rotate(-18 146 150)" fill="url(#${u}k)"/>`;
  const body = `
    <ellipse cx="100" cy="176" rx="46" ry="12" fill="#000" opacity=".12"/>
    <ellipse cx="100" cy="150" rx="46" ry="40" fill="url(#${u}w)"/>
    <ellipse cx="54" cy="150" rx="13" ry="26" transform="rotate(18 54 150)" fill="url(#${u}k)"/>${arm}
    <ellipse cx="66" cy="172" rx="22" ry="16" fill="url(#${u}k)"/><ellipse cx="134" cy="172" rx="22" ry="16" fill="url(#${u}k)"/>
    <ellipse cx="66" cy="174" rx="9" ry="7" fill="${pink}"/><ellipse cx="134" cy="174" rx="9" ry="7" fill="${pink}"/>
    <path d="M70,118 Q100,134 130,118 Q122,130 100,134 Q78,130 70,118Z" fill="${leaf}"/>
    <path d="M100,130 l-10,12 12,-4z" fill="${leaf2}"/>`;
  return flat(`<svg class="panda full" viewBox="10 10 180 180" role="img" aria-label="판다">${defs}${body}${head}${sparkle}</svg>`);
}

/* ============ 효과음: 정답 '딩동댕' / 오답 '땡' (모든 과목, 2026-12-29) — 예전 야호·우우 파일과 합성음 코드는 남겨 둠 ============
   sfx/yaho.mp3, sfx/uu.mp3 파일이 있으면 그 소리(성우 녹음 등)를 쓰고, 없으면 기기 음성(TTS)+간단한 효과음으로 대신한다. 내 정보에서 끌 수 있다. */
const sfxOn = () => { try { return localStorage.getItem('cn-sfx2') !== '0'; } catch (e) { return true; } };   // 녹음 파일(sfx/*.mp3) 사용. 내 정보에서 끌 수 있다
const sfxSet = (on) => { try { localStorage.setItem('cn-sfx2', on ? '1' : '0'); } catch (e) { /* 무시 */ } };
let sfxMissing = {}, sfxCtx = null;
// 모음 소리를 직접 만든다: 톱니파(목소리의 원료)에 모음 특유의 공명(포르만트)을 걸어 '야·호'(높고 밝게 0.8초씩), '우·우'(낮게 0.7초씩)를 낸다
function sfxVowel(c, out, t0, dur, f0, f0end, F1, F2, vol, opt) {
  opt = opt || {};
  const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f0end, t0 + dur);
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.5; lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(f0 * 0.012, t0 + dur * 0.5); lfo.connect(lg); lg.connect(o.frequency);   // 가벼운 떨림(비브라토)
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.05); g.gain.setValueAtTime(vol, t0 + dur - 0.16); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
  [[F1, 6, 1], [F2, 9, 0.6]].forEach(([f, q, gn], k) => {
    const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q;
    const from = opt.from && opt.from[k]; if (from) { b.frequency.setValueAtTime(from, t0); b.frequency.linearRampToValueAtTime(f, t0 + 0.09); } else b.frequency.value = f;   // 'ㅑ' 처럼 이→아로 미끄러지는 시작
    const bg = c.createGain(); bg.gain.value = gn * 3; o.connect(b); b.connect(bg); bg.connect(g);
  });
  g.connect(out); o.start(t0); lfo.start(t0); o.stop(t0 + dur + 0.05); lfo.stop(t0 + dur + 0.05);
  if (opt.breath) {   // 'ㅎ' 숨소리
    const n = c.createBufferSource(), buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.1), c.sampleRate), d = buf.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length);
    n.buffer = buf; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2500; bp.Q.value = 0.8; const ng = c.createGain(); ng.gain.value = vol * 0.9;
    n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t0);
  }
}
function sfxVoice(c, kind, t0) {
  const out = c.createDynamicsCompressor(); out.connect(c.destination);
  if (kind === 'yes') {   // 야~ 호~ : 높은 '도'(C5, 523Hz)로 0.8초씩, 뒤 소리는 살짝 올라가며 기쁘게
    sfxVowel(c, out, t0, 0.8, 523, 540, 800, 1300, 0.9, { from: [320, 2200] });
    sfxVowel(c, out, t0 + 0.8, 0.8, 540, 560, 520, 900, 0.33, { breath: true });
  } else {                // 우~ 우~ : 낮은 톤 그대로 0.7초씩
    sfxVowel(c, out, t0, 0.7, 150, 135, 320, 800, 1.0);
    sfxVowel(c, out, t0 + 0.7, 0.7, 135, 118, 320, 800, 1.0);
  }
  return 1.6;
}
function sfxSynth(kind) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) throw 0;
    sfxCtx = sfxCtx || new AC(); if (sfxCtx.state === 'suspended') sfxCtx.resume();
    sfxVoice(sfxCtx, kind, sfxCtx.currentTime + 0.03);
    return;
  } catch (e) { /* 소리를 못 만들면 기기 음성으로 */ }
  try {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(kind === 'yes' ? '야호' : '우우');
    const v = (speechSynthesis.getVoices() || []).find((x) => /^ko/i.test(x.lang));
    if (v) u.voice = v; u.lang = 'ko-KR'; u.pitch = kind === 'yes' ? 1.8 : 0.4; u.rate = kind === 'yes' ? 0.5 : 0.55;
    speechSynthesis.speak(u);
  } catch (e) { /* 무시 */ }
}
function sfx(kind) {
  if (!sfxOn()) return;
  if (sfxMissing[kind]) return;
  let fell = false; const fb = () => { if (!fell) { fell = true; sfxMissing[kind] = 1; } };   // 파일이 없으면 조용히 넘어감(합성음은 쓰지 않음)
  if (kind === 'yes') kind = 'ma-yes'; else if (kind === 'no') kind = 'ma-no';   // 2026-12-29 사용자 요청: 모든 과목 정답 딩동댕 · 오답 땡으로 통일
  if (sfxMissing[kind]) return;
  const src = { yes: 'sfx/yaho.mp3', no: 'sfx/uu.mp3', 'ma-yes': 'sfx/ma-ok.mp3', 'ma-no': 'sfx/ma-no.mp3' }[kind] || 'sfx/uu.mp3';   // ma-*: 중학수학 딩동댕·땡(scripts/make_math_sfx.py 로 만든 종소리)
  try { const a = new Audio(src); a.onerror = fb; const p = a.play(); if (p && p.catch) p.catch(fb); } catch (e) { fb(); }
}
function toast(msg, kind) {
  if ((kind === 'good' && /^정답/.test(msg)) || (kind === 'bad' && /^다시 선택/.test(msg))) sfx(kind === 'good' ? 'yes' : 'no');
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast ' + kind; t.setAttribute('role', 'status');
  const mood = kind === 'good' ? 'joy' : kind === 'bad' ? 'disappointed' : '';
  if (mood) t.innerHTML = `<span class="tpanda">${pandaFace(mood)}</span><span class="tmsg"></span>`;
  else t.innerHTML = '<span class="tmsg"></span>';
  t.querySelector('.tmsg').textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), kind === 'good' ? 900 : 1300);
}
// 병음 쓰기용 큰 알림: 판다 표정 + 제목 + 한자·병음·뜻. ms 뒤에 저절로 사라진다. 긴 글은 줄바꿈된다.
function answerPop(kind, o) {
  sfx(kind === 'good' ? 'yes' : 'no');
  document.querySelectorAll('.toast, .apop').forEach((t) => t.remove());
  const d = document.createElement('div');
  d.className = 'apop ' + kind; d.setAttribute('role', 'status');
  d.innerHTML = `<span class="tpanda">${pandaFace(o.mood)}</span><div class="apop-body"><b class="apop-t"></b>${o.zh ? '<div class="apop-zh"></div>' : ''}${o.py ? '<div class="apop-py"></div>' : ''}${o.ko ? '<div class="apop-ko"></div>' : ''}</div>`;
  [['.apop-t', o.title], ['.apop-zh', o.zh], ['.apop-py', o.py], ['.apop-ko', o.ko]].forEach(([q, v]) => { const el = d.querySelector(q); if (el) el.textContent = v; });
  document.body.appendChild(d);
  setTimeout(() => d.remove(), o.ms || 1000);
}
const blobToDataURL = (blob) => new Promise((res, rej) => {
  const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob);
});
// 브라우저가 저장 공간 부족 시 기록을 임의로 지우지 않도록 영구 저장 요청 (지원/허용될 때만)
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }

/* ============ 녹음 (MediaRecorder) ============ */
const REC = { active: null, timer: null };

function recMsg(line, text) {
  const m = line && line.querySelector('.mic-result');
  if (m) m.textContent = text;
}

async function toggleRec(btn) {
  const line = btn.closest('.line');
  if (REC.active) {
    const same = REC.active.btn === btn;
    await stopRec();
    if (same) return;
  }
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    recMsg(line, '이 브라우저는 녹음을 지원하지 않습니다. Chrome 또는 Edge를 사용하세요.');
    return;
  }
  let stream;
  try {
    micSession(true); stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    micSession(false);
    recMsg(line, '마이크를 사용할 수 없어요. ' + micAdvice());
    return;
  }
  const chunks = [];
  const t0 = Date.now();
  const mr = new MediaRecorder(stream);
  mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const done = new Promise((resolve) => {
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop()); micSession(false);
      clearTimeout(REC.timer);
      const ms = Date.now() - t0;
      btn.textContent = '⏺ 녹음';
      btn.classList.remove('recording');
      REC.active = null;
      if (chunks.length) {
        try {
          await saveRec({
            week: +line.dataset.lw,
            zh: line.dataset.zh,
            created: Date.now(),
            ms,
            blob: new Blob(chunks, { type: mr.mimeType || 'audio/webm' }),
          });
          recMsg(line, '저장했습니다. 아래에서 다시 들어 보세요.');
        } catch (e) {
          recMsg(line, '저장하지 못했습니다. 브라우저 저장 공간을 확인하세요.');
        }
      } else {
        recMsg(line, '녹음된 소리가 없습니다. 다시 시도해 주세요.');
      }
      refreshRecUI();
      resolve();
    };
  });
  mr.start();
  REC.active = { btn, mr, done };
  btn.textContent = '⏹ 정지';
  btn.classList.add('recording');
  recMsg(line, '녹음 중… 문장을 읽고 ⏹ 정지를 누르세요. (최대 60초)');
  REC.timer = setTimeout(stopRec, REC_MAX_MS);
}

function stopRec() {
  const a = REC.active;
  if (!a) return Promise.resolve();
  a.mr.stop();
  return a.done;
}

function refreshRecUI() {
  if (document.getElementById('recview')) renderRecordings();
  else hydrateRecs();
}

function recItemHTML(r) {
  const url = URL.createObjectURL(r.blob);
  const type = r.blob.type || '';
  const ext = /mp4/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm';
  const when = new Date(r.created).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `<div class="rec" data-id="${r.id}">
    <audio controls preload="none" src="${url}"></audio>
    <span class="muted small">${esc(when)} · ${(r.ms / 1000).toFixed(1)}초</span>
    <a class="icon dl" href="${url}" download="week${r.week}-${r.id}.${ext}" title="파일로 저장">⬇</a>
    <button class="icon" data-delrec="${r.id}" title="삭제">🗑</button>
  </div>`;
}

// 화면에 보이는 문장들 아래에 저장된 녹음(최근 3개)을 채운다
async function hydrateRecs() {
  const lines = app.querySelectorAll('.line[data-lw]');
  if (!lines.length) return;
  let all;
  try { all = await listRecs(); } catch (e) { return; }
  lines.forEach((line) => {
    const box = line.querySelector('.recs');
    if (!box) return;
    const mine = all
      .filter((r) => r.week === +line.dataset.lw && r.zh === line.dataset.zh)
      .sort((a, b) => b.created - a.created)
      .slice(0, 3);
    box.innerHTML = mine.map(recItemHTML).join('');
  });
}

/* ============ 말해 보기: 성조 곡선 + 병음 확인 (2026-12-21, 단어 카드 🎤) ============
   🎤를 누르고 말하면 녹음(녹음 보관함에도 저장)과 음성 인식을 함께 한다. 말이 끝나면(조용해지면) 스스로 멈춘다.
   · 성조: 내 녹음과 내장 녹음의 음 높이(F0)를 YIN 으로 재서 반음 단위 곡선으로 겹쳐 그리고, 모양이 얼마나 닮았는지 점수.
     음절마다 내 곡선의 모양(높고 평평 / 오름 / 낮거나 꺾임 / 내림)을 보고 몇 성처럼 들리는지 판단한다(음절은 소리 난 구간을 글자 수로 똑같이 나눔 → 대략적).
   · 병음: 음성 인식이 받아 적은 한자를 정답 글자와 맞춰 본다(기기에 음성 인식이 없거나 녹음과 동시에 못 쓰면 성조만).
   소리·목소리는 휴대폰 밖으로 나가지 않는다(음성 인식은 브라우저 기본 기능). */
let vcCtx = null, VC = null; const VC_OK = 1.5, VC_NEAR = 2.5;   // 음절 높낮이 평균 차이(반음): 1.5 미만 비슷, 2.5 미만 조금 다름, 그 위 다름   // VC = 지금 듣고 있는 것 { btn, stop() }
// 아이폰: 마이크를 쓰면 사파리가 「통화 모드(play-and-record)」로 바뀌어 그 뒤 원음 소리가 작아지고,
// 마이크에 물렸던 AudioContext 가 살아 있으면 앱을 다시 열 때까지 그대로였다(2026-12-23). 녹음이 끝나면 재생 모드로 되돌리고 그 AudioContext 를 닫는다.
// 2027-01-02(「롤플레이에서 🎤 를 3번쯤 하고 나면 원음이 계속 작다」): 앞 녹음의 결과(음성 인식)를 기다리는 2.5초 안에 다음 🎤 를 누르면
// 앞 녹음의 끝 처리가 새 녹음 도중에 재생 모드로 바꾸고 새 녹음의 AudioContext 까지 닫았다. 그 뒤 마지막 녹음이 끝날 때 다시 'playback' 을 넣어도
// 이미 같은 값이라 아이폰이 통화 모드에서 안 돌아왔다 → 쓰는 중인 마이크 수를 세어 0 이 될 때만 되돌린다(녹음 도중에는 바꾸지 않음).
let micN = 0;
function micSession(on) {
  micN = Math.max(0, micN + (on ? 1 : -1));
  try {
    const as = navigator.audioSession;
    if (as) as.type = micN ? 'play-and-record' : 'playback';   // 2027-01-02: 'auto' 를 거치게 했더니 아이폰에서 그 뒤 녹음이 비어 「녹음된 소리가 없어요」만 떴다 → 뺌
  } catch (e) { /* 무시 */ }
  if (!micN && vcCtx) { const c = vcCtx; vcCtx = null; try { c.close(); } catch (e) { /* 무시 */ } }
}
const vcAudioCtx = () => { if (!vcCtx) { const C = window.AudioContext || window.webkitAudioContext; vcCtx = C ? new C() : null; } if (vcCtx && vcCtx.state === 'suspended') vcCtx.resume().catch(() => {}); return vcCtx; };
const VC_FINAL_RE = /(?:iang|iong|uang|ang|eng|ing|ong|ian|uan|an|en|in|un)(?![aeiouv])|iao|uai|ai|ei|ao|ou|ia|ie|iu|ua|uo|ui|ue|er(?![aeiouv])|a|o|e|i|u|v/y;
const VC_INIT_RE = /zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw]/y;
// 병음을 음절로 나눈다: [{ py, tone(1~4, 경성 5) }]. 글자 수와 안 맞으면 null
function pySyllables(py, n) {
  const out = [];
  for (const tok of String(py).normalize('NFC').split(/[\s'’\-·]+/).filter(Boolean)) {
    const chars = [...tok], base = chars.map((c) => c.normalize('NFD')[0].toLowerCase()).join('').replace(/ü/g, 'v');
    let i = 0;
    while (i < base.length) {
      if (!/[a-z]/.test(base[i])) { i++; continue; }
      if (base[i] === 'r' && out.length && (i === base.length - 1 || !/[aeiouv]/.test(base[i + 1]))) { out[out.length - 1].py += chars[i]; i++; continue; }   // 儿化 r
      let j = i; VC_INIT_RE.lastIndex = j; const mi = VC_INIT_RE.exec(base); if (mi) j += mi[0].length;
      VC_FINAL_RE.lastIndex = j; const mf = VC_FINAL_RE.exec(base);
      const end = mf ? j + mf[0].length : Math.max(j, i + 1);
      const seg = chars.slice(i, end).join('');
      const tm = [...seg].map((c) => TONE_GROUPS.reduce((r, g) => (r >= 0 ? r : g.indexOf(c)), -1)).find((k) => k >= 0);
      out.push({ py: seg, tone: tm >= 0 ? tm + 1 : 5 });
      i = end;
    }
    if (out.length && /[,.!?;:，。！？；：…]$/.test(tok)) out[out.length - 1].brk = true;   // 문장부호 뒤에서는 변조가 이어지지 않는다
  }
  return out.length === n ? out : null;
}
// 음절이 되는 글자들. 끝의 儿가 앞 음절에 붙어 읽히면(哪儿 nǎr) 뺀다
function vcChars(it) {
  const zc = [...it.zh].filter((c) => /[一-鿿]/.test(c));
  return zc.length > 1 && zc[zc.length - 1] === '儿' && !pySyllables(it.py, zc.length) && pySyllables(it.py, zc.length - 1) ? zc.slice(0, -1) : zc;
}
// 말할 때의 성조(변조 반영): 3성+3성 → 앞은 2성, 不 + 4성 → 2성 (一 은 자료 병음에 변조가 적혀 있음)
function vcExpectTones(zhChars, syl) {
  const t = syl.map((s) => s.tone);
  for (let i = 0; i < t.length - 1; i++) {
    if (syl[i].brk) continue;
    if (t[i] === 3 && t[i + 1] === 3) t[i] = 2;
    if (zhChars[i] === '不' && t[i] === 4 && t[i + 1] === 4) t[i] = 2;
    // 一 변조는 자료의 병음에 이미 적혀 있다(yìqǐ, yíxià). 그대로 yī 라면 번호(yāo)·서수(第一, 一楼)·수(十一)처럼 바뀌지 않는 자리라 손대지 않는다(2026-12-31: 一一九·第一次를 4성·2성으로 안내하던 것)
  }
  return t;
}
// YIN 으로 음 높이 재기: 10ms 마다 Hz(소리 없음·잡음은 0)
function vcPitch(buf) {
  const x0 = buf.getChannelData(0), k = Math.max(1, Math.round(buf.sampleRate / 16000)), sr = buf.sampleRate / k, n = Math.floor(x0.length / k);
  const x = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) s += x0[i * k + j]; x[i] = s / k; }
  {   // 900Hz 저역 통과(2번): 숨소리·잡음을 덜어 3성의 갈라지는 낮은 소리도 잡히게
    const w0 = (2 * Math.PI * 900) / sr, al = Math.sin(w0) / (2 * 0.707), cw = Math.cos(w0), b0 = (1 - cw) / 2, b1 = 1 - cw, a0 = 1 + al, a1 = -2 * cw, a2 = 1 - al;
    for (let ps = 0; ps < 2; ps++) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const xi = x[i], y = (b0 * xi + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = xi; y2 = y1; y1 = y; x[i] = y; } }
  }
  const W = Math.round(sr * 0.025), hop = Math.round(sr * 0.01), tMin = Math.floor(sr / 450), tMax = Math.ceil(sr / 50);
  const f = [], rms = [], d = new Float32Array(tMax + 2);
  for (let st = 0; st + W + tMax < n; st += hop) {
    let e = 0; for (let j = 0; j < W; j++) e += x[st + j] * x[st + j]; rms.push(Math.sqrt(e / W));
    d[0] = 1; let run = 0, tau = -1;
    for (let t = 1; t <= tMax; t++) {
      let s = 0; for (let j = 0; j < W; j++) { const v = x[st + j] - x[st + j + t]; s += v * v; }
      run += s; d[t] = run ? s * t / run : 1;
    }
    for (let t = tMin; t < tMax; t++) if (d[t] < 0.2) { while (t + 1 < tMax && d[t + 1] < d[t]) t++; tau = t; break; }
    if (tau < 0) { let m = tMin; for (let t = tMin; t < tMax; t++) if (d[t] < d[m]) m = t; if (d[m] < 0.45) tau = m; }   // 문턱을 못 넘어도 뚜렷한 골이면 쓴다
    if (tau < 0) { f.push(0); continue; }
    const a = d[tau - 1], b = d[tau], c = d[tau + 1], den = a + c - 2 * b, p = den ? tau + (a - c) / (2 * den) : tau;   // 포물선 보간
    f.push(sr / p);
  }
  const top = Math.max(...rms, 1e-6);
  const g = f.map((v, i) => (rms[i] < top * 0.05 ? 0 : v));
  // 옥타브 튐 바로잡기: 바로 앞 소리들의 가운데 값보다 절반쯤이면 두 배, 두 배쯤이면 절반으로.
  // 소리가 끊긴 뒤(새 음절)는 실제로 크게 뛸 수 있다(楼下 lóu 200Hz → xià 333Hz). 그래서 끊긴 뒤 첫 소리는 거의 정확히 두 배·절반일 때만 고친다(2026-12-30)
  const ok = []; let run = [];   // ok = 지금까지 소리 전체, run = 지금 이어지는 소리 조각
  const mid5 = (l) => l.slice(-5).sort((a, b) => a - b)[Math.floor(Math.min(5, l.length) / 2)];
  for (let i = 0; i < g.length; i++) {
    if (!g[i]) { run = []; continue; }
    if (run.length) { const r = g[i] / mid5(run); if (r < 0.62) g[i] *= 2; else if (r > 1.65) g[i] /= 2; }
    else if (ok.length) { const r = g[i] / mid5(ok); if (r > 0.44 && r < 0.56) g[i] *= 2; else if (r > 1.8 && r < 2.25) g[i] /= 2; }
    ok.push(g[i]); run.push(g[i]);
  }
  g.rms = rms.map((v) => v / top);   // 소리 크기(0~1): 글자 경계 찾기에 쓴다
  return g;
}
// Hz → 반음(그 사람의 가운데 음 = 0). 옥타브 튐·짧은 조각을 정리하고, 소리 난 구간만 남긴다
function vcContour(hz) {
  const vs = hz.filter((v) => v > 0).sort((a, b) => a - b);
  if (vs.length < 5) return null;
  const med = vs[Math.floor(vs.length / 2)];
  let st = hz.map((v) => (v > 0 ? 12 * Math.log2(v / med) : NaN)).map((v) => (v > 11 ? v - 12 : v < -11 ? v + 12 : v));
  st = st.map((v, i) => { if (isNaN(v)) return v; const w = st.slice(Math.max(0, i - 2), i + 3).filter((y) => !isNaN(y)).sort((a, b) => a - b); return w[Math.floor(w.length / 2)]; });
  for (let i = 0; i < st.length;) {   // 3칸(30ms)보다 짧은 소리 조각은 버린다
    if (isNaN(st[i])) { i++; continue; }
    let j = i; while (j < st.length && !isNaN(st[j])) j++;
    if (j - i < 3) for (let q = i; q < j; q++) st[q] = NaN;
    i = j;
  }
  const a = st.findIndex((v) => !isNaN(v)); let b = st.length - 1; while (b >= 0 && isNaN(st[b])) b--;
  if (a < 0 || b - a < 4) return null;
  const out = st.slice(a, b + 1); if (hz.rms) out.rms = hz.rms.slice(a, b + 1);
  return out;
}
// 소리 없는 틈(자음·쉼)에 든 점인지: 다시 뽑은 m 점마다 true/false. 틈을 이은 선은 음절 모양을 말할 때 빼려고(2026-12-30)
const vcGapMask = (c, m) => [...Array(m)].map((_, q) => { const p = (q / (m - 1)) * (c.length - 1), i0 = Math.floor(p), i1 = Math.ceil(p); return isNaN(c[i0]) || isNaN(c[i1]); });
// 구간을 m 점으로 다시 뽑는다(빈 곳은 앞뒤를 이어서)
function vcResample(c, m) {
  const idx = c.map((v, i) => (isNaN(v) ? -1 : i)).filter((i) => i >= 0), out = [];
  for (let q = 0; q < m; q++) {
    const p = (q / (m - 1)) * (c.length - 1);
    let r = idx.findIndex((i) => i >= p); if (r < 0) r = idx.length - 1;
    const i1 = idx[r], i0 = idx[Math.max(0, r - 1)];
    out.push(i1 === i0 ? c[i1] : c[i0] + ((c[i1] - c[i0]) * (p - i0)) / (i1 - i0));
  }
  return out;
}
// a~b 구간에서 틈(gap)이 아닌 점만. 다 틈이면 그대로
const vcVoiced = (c, gap, a, b) => { const v = c.slice(a, b).filter((_, k) => !gap[a + k]); return v.length >= 2 ? v : c.slice(a, b); };
const vcCenter = (c) => { const m = c.reduce((s, v) => s + v, 0) / c.length; return c.map((v) => v - m); };
// 원음(a)과 내 곡선(b)을 DTW 로 시간 맞춤: { dist(평균 차이, 반음), path: 원음 칸 i → 맞춰진 내 칸들 }
// 높이 차이 + 기울기 차이로 맞추고, 시간을 많이 늘이고 줄이는 것은 막는다(폭 10%, 옆걸음 벌점) — 같은 대사 여/남 음성으로 조정(2026-12-21)
function vcAlign(a, b) {
  const A = vcCenter(a), B = vcCenter(b), n = A.length, w = Math.max(3, Math.ceil(n * 0.1)), pen = 1;
  const sl = (C, i) => (C[Math.min(n - 1, i + 2)] - C[Math.max(0, i - 2)]) / 4, dA = A.map((_, i) => sl(A, i)), dB = B.map((_, i) => sl(B, i));
  const cost = (i, j) => Math.abs(A[i] - B[j]) + 4 * Math.abs(dA[i] - dB[j]);
  const D = [...Array(n + 1)].map(() => new Float64Array(n + 1).fill(Infinity)); D[0][0] = 0;
  for (let i = 1; i <= n; i++) for (let j = Math.max(1, i - w); j <= Math.min(n, i + w); j++) D[i][j] = cost(i - 1, j - 1) + Math.min(D[i - 1][j - 1], D[i - 1][j] + pen, D[i][j - 1] + pen);
  const path = [...Array(n)].map(() => []); let i = n, j = n, sum = 0, steps = 0;
  while (i > 0 && j > 0) {
    path[i - 1].push(j - 1); sum += Math.abs(A[i - 1] - B[j - 1]); steps++;
    const m = Math.min(D[i - 1][j - 1], D[i - 1][j] + pen, D[i][j - 1] + pen);
    if (m === D[i - 1][j - 1]) { i--; j--; } else if (m === D[i - 1][j] + pen) i--; else j--;
  }
  return { dist: sum / steps, path, A, B };
}
// 음절 나누기(원음): 소리가 끊긴 곳(자음)을 경계로 쓰고, 모자라면 긴 구간 가운데쯤에서 소리가 가장 약해지는 곳(음절 사이 골)을 찾는다.
// 골이 뚜렷하지 않으면 반으로(2026-12-31: 一样처럼 끊김 없이 이어지는 말에서 경계가 옆 글자로 밀리던 것). 경계는 0~1 비율
function vcSegments(c, n) {
  const L = c.length, gaps = [], E = c.rms && c.rms.length === L ? c.rms.map((_, i) => { const w = c.rms.slice(Math.max(0, i - 2), i + 3); return w.reduce((x, y) => x + y, 0) / w.length; }) : null;
  for (let i = 0; i < L;) { if (!isNaN(c[i])) { i++; continue; } let j = i; while (j < L && isNaN(c[j])) j++; gaps.push({ mid: (i + j - 1) / 2, len: j - i }); i = j; }
  const cut = gaps.sort((a, b) => b.len - a.len).slice(0, n - 1).map((g) => g.mid).sort((a, b) => a - b);
  while (cut.length < n - 1) {
    const ed = [0, ...cut, L - 1]; let k = 0; for (let q = 1; q < ed.length - 1; q++) if (ed[q + 1] - ed[q] > ed[k + 1] - ed[k]) k = q;
    let x = (ed[k] + ed[k + 1]) / 2;
    if (E) {
      const lo = Math.ceil(ed[k] + (ed[k + 1] - ed[k]) * 0.25), hi = Math.floor(ed[k] + (ed[k + 1] - ed[k]) * 0.75);
      let m = -1; for (let i = lo; i <= hi; i++) if (m < 0 || E[i] < E[m]) m = i;
      const seg = E.slice(Math.round(ed[k]), Math.round(ed[k + 1]) + 1).sort((p, q) => p - q), med = seg[Math.floor(seg.length / 2)];
      if (m >= 0 && E[m] < med * 0.75) x = m;
    }
    cut.push(x); cut.sort((a, b) => a - b);
  }
  return cut.map((x) => x / (L - 1));
}
// 곡선 조각(평균을 뺀 반음)의 움직임을 말로. tone(그 글자의 성조)을 주면 실제 말소리의 흔한 모양을 그 성조로 읽는다(2026-12-31):
// 2성은 살짝 내려갔다 조금 오르고(가장 낮은 점에서 끝까지 1.2반음), 4성은 처음보다 1.2반음 내려가면, 1성은 끝이 2.5반음 안으로 살짝 흔들려도 평평
function vcMove(seg, tone) {
  const q = Math.max(1, Math.floor(seg.length / 4)), avg = (l) => l.reduce((s, v) => s + v, 0) / l.length;
  const s = avg(seg.slice(0, q)), e = avg(seg.slice(-q)), mid = Math.min(...seg.slice(q, seg.length - q).concat([Infinity])), m = avg(seg);
  const low = Math.min(...seg), lowAt = seg.indexOf(low);
  const flat = () => (m > 1 ? '높고 평평' : m < -1 ? '낮고 평평' : '평평');
  if (tone === 2 && e - low >= 1.2 && lowAt < seg.length * 0.75 && e > s - 0.5) return '올라감';
  if (tone === 4 && s - e >= 1.2) return '내려감';
  if (tone === 1 && Math.abs(e - s) < 2.5 && !(s - mid >= 1.5 && e - mid >= 1.5)) return flat();
  if (s - mid >= 1.5 && e - mid >= 1.5) return '내려갔다 올라감';
  if (e - s >= 1.5) return '올라감';
  if (e - s <= -1.5) return '내려감';
  return flat();
}
// 한 음절 구간의 모양 → 몇 성처럼 들리는지 (0 = 판단 어려움)
function vcToneOf(seg, lo, hi) {
  const q = Math.max(1, Math.floor(seg.length / 4)), avg = (l) => l.reduce((s, v) => s + v, 0) / l.length;
  const s = avg(seg.slice(0, q)), e = avg(seg.slice(-q)), mid = Math.min(...seg.slice(q, seg.length - q).concat([Infinity])), lv = (avg(seg) - lo) / Math.max(4, hi - lo);
  const dl = e - s;
  if (s - mid >= 1.5 && e - mid >= 1.5) return 3;   // 내려갔다 올라감
  if (dl <= -2.5) return lv < 0.3 && dl > -4 ? 3 : 4;
  if (dl >= 2) return 2;
  if (Math.abs(dl) < 2) return lv >= 0.45 ? 1 : lv < 0.3 ? 3 : 0;
  return 0;
}
const vcFetchBuf = async (url) => { const ctx = vcAudioCtx(); const r = await fetch(url); if (!r.ok) throw new Error(r.status); return ctx.decodeAudioData(await r.arrayBuffer()); };
const vcBlobBuf = async (blob) => vcAudioCtx().decodeAudioData(await blob.arrayBuffer());
async function vcRefBuf(zh) {
  const id = ZH_IDS[String(zh).trim()]; if (!id) return null;
  for (const u of ['audio/zh/' + id.charAt(0) + '/' + id + '.mp3', 'audio/zh/' + id + '.mp3']) { try { return await vcFetchBuf(u); } catch (e) { /* 다음 */ } }
  return null;
}

// 🎤: 녹음 + 음성 인식을 함께 시작하고, 말이 끝나면 스스로 멈춘다
async function voiceCheck(btn, it, week) {
  if (VC) { const same = VC.btn === btn; VC.stop(); if (same) return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) return toast('이 브라우저는 녹음을 지원하지 않아요. 크롬이나 사파리에서 열어 보세요.', 'bad');
  try { speechSynthesis.cancel(); } catch (e) { /* 무시 */ } if (zhAudioEl) zhAudioEl.pause();
  micSession(true); const ctx = vcAudioCtx();
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { micSession(false); return toast('마이크를 쓸 수 없어요. ' + micAdvice(), 'bad'); }
  const chunks = [], mr = new MediaRecorder(stream), t0 = Date.now();
  mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  // 음성 인식(되는 기기만). 녹음과 동시에 마이크를 못 쓰면 조용히 빠진다
  let heard = null, srDone = false, rec = null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const srEnd = new Promise((res) => {
    if (!SR) { srDone = true; return res(); }
    try {
      rec = new SR(); rec.lang = 'zh-CN'; rec.interimResults = false; rec.maxAlternatives = 5;
      rec.onresult = (e) => { heard = [...e.results[0]].map((a) => a.transcript); };
      rec.onerror = () => {}; rec.onend = () => { srDone = true; res(); };
      rec.start();
    } catch (e) { srDone = true; res(); }
  });
  // 말소리 감지: 말하기 시작한 뒤 0.7초 조용하면 멈춤, 최대 4초
  let an = null, src = null; const buf = new Float32Array(1024);
  if (ctx) { try { src = ctx.createMediaStreamSource(stream); an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an); } catch (e) { an = null; } }
  let spoke = false, quietMs = 0, floor = 0, nF = 0, loud = 0;
  const maxMs = Math.min(15000, 4000 + 350 * [...it.zh].filter((c) => /[一-鿿]/.test(c)).length);   // 문장은 글자 수만큼 더 길게(최대 15초)
  const quietMax = maxMs > 6000 ? 1200 : 700;   // 문장은 쉼표에서 잠깐 쉬어도 끊기지 않게
  const card = btn.closest('.wcard, .line'); card.classList.add('vc-on'); btn.textContent = '⏹'; btn.setAttribute('aria-label', '그만');
  let stopped = false;
  const stop = () => {
    if (stopped) return; stopped = true; clearInterval(tick); VC = null;
    try { mr.stop(); } catch (e) { /* 무시 */ }
    try { rec && rec.stop(); } catch (e) { /* 무시 */ }
  };
  const tick = setInterval(() => {
    const ms = Date.now() - t0;
    if (an) {
      an.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; const r = Math.sqrt(e / buf.length);
      if (ms < 250) { floor += r; nF++; } else {
        const th = Math.max(0.012, (floor / Math.max(1, nF)) * 3);
        if (r > th) { loud++; if (loud >= 2) spoke = true; quietMs = 0; } else { loud = 0; if (spoke) quietMs += 50; }
        if (spoke && quietMs >= quietMax) stop();
      }
    }
    if (ms > maxMs || (!spoke && an && ms > 3200)) stop();
  }, 50);
  VC = { btn, stop };
  mr.start();
  await new Promise((res) => { mr.onstop = res; });
  stream.getTracks().forEach((t) => t.stop()); try { src && src.disconnect(); } catch (e) { /* 무시 */ }
  card.classList.remove('vc-on'); btn.textContent = '🎤'; btn.setAttribute('aria-label', '말해 보기');
  if (!chunks.length) { try { rec && rec.abort(); } catch (e) { /* 무시 */ } micN = 1; micSession(false); return toast('녹음된 소리가 없어요. 다시 해 보세요.', 'bad'); }   // 실패하면 세던 수를 비우고 재생 모드로
  const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
  saveRec({ week, zh: it.zh, created: Date.now(), ms: Date.now() - t0, blob }).then(refreshRecUI).catch(() => {});   // 녹음 보관함에도 남긴다(문장이면 그 줄 아래 목록에도)
  vcShow(it, blob, null, true, btn);
  await Promise.race([srEnd, new Promise((r) => setTimeout(r, 2500))]);
  if (!srDone) try { rec.abort(); } catch (e) { /* 무시 */ }
  micSession(false);   // 음성 인식까지 끝난 뒤 재생 모드로(원음이 작아지지 않게)
  vcShow(it, blob, SR ? heard || [] : null, false, btn);
}

// 결과 창(아래에서 올라오는 판)
async function vcShow(it, blob, heard, loading, btn) {
  let ov = document.querySelector('.vc-ov');
  if (!ov) { ov = document.createElement('div'); ov.className = 'vc-ov'; document.body.appendChild(ov); ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-vcx]')) ov.remove(); }); }
  if (loading) { ov.innerHTML = `<div class="vc-sheet"><div class="vc-head"><b class="vc-zh">${esc(it.zh)}</b></div><p class="muted center">듣고 있어요… 🎧</p></div>`; return; }
  const zc = vcChars(it), syl = pySyllables(it.py, zc.length), exp = syl ? vcExpectTones(zc, syl) : null;
  // 성조 곡선
  let me = null, ref = null;
  try { me = vcContour(vcPitch(await vcBlobBuf(blob))); } catch (e) { me = null; }
  try { const rb = await vcRefBuf(it.zh); ref = rb ? vcContour(vcPitch(rb)) : null; } catch (e) { ref = null; }
  if (!document.body.contains(ov)) return;
  const M = Math.max(40, Math.min(240, 20 * (syl ? syl.length : 3))), mr = me ? vcResample(me, M) : null, rr = ref ? vcResample(ref, M) : null, rGap = ref ? vcGapMask(ref, M) : null;
  const al = mr && rr ? vcAlign(rr, mr) : null;
  const score = al ? Math.round(100 * Math.exp(-Math.max(0, al.dist - 0.7) / 3)) : null;
  // 음절별: 원음을 자음 끊김으로 나누고, 시간 맞춤(DTW)으로 대응하는 내 소리 구간과 높낮이를 비교(원음이 없으면 내 곡선 모양으로 몇 성인지 짐작)
  const bounds = syl ? (ref ? vcSegments(ref, syl.length) : syl.slice(1).map((_, k) => (k + 1) / syl.length)) : [];
  let per = null;
  if (mr && syl) {
    const ed = [0, ...bounds.map((x) => Math.round(x * (M - 1))), M];
    per = syl.map((_, k) => {
      const a = ed[k], b = Math.max(ed[k] + 1, ed[k + 1]);
      if (al) {
        let sum = 0, cnt = 0; const mine = new Set();
        for (let i = a; i < b; i++) al.path[i].forEach((j) => { sum += Math.abs(al.A[i] - al.B[j]); cnt++; mine.add(j); });
        const my = [...mine].sort((x, y) => x - y).map((j) => al.B[j]);
        const df = sum / Math.max(1, cnt);
        return { ok: df < VC_OK ? true : df < VC_NEAR ? 'near' : false, me: vcMove(my.length ? my : [0], exp[k]), ref: vcMove(vcVoiced(al.A, rGap, a, b), exp[k]) };
      }
      const srt = [...mr].sort((x, y) => x - y), lo = srt[Math.floor(M * 0.1)], hi = srt[Math.floor(M * 0.9)], t = vcToneOf(mr.slice(a, b), lo, hi);
      return { ok: t ? t === exp[k] : null, tone: t, me: vcMove(vcCenter(mr).slice(a, b)) };
    });
  }
  // 병음(발음): 인식한 글자와 정답 글자 맞춰 보기. 후보 중 가장 많이 맞은 것
  let said = null, okCh = null;
  if (heard && heard.length) {
    const best = heard.map((h) => norm(h)).map((h) => ({ h, n: zc.filter((c) => h.includes(c)).length })).sort((a, b) => b.n - a.n)[0];
    said = best.h; okCh = zc.map((c) => said.includes(c));
  }
  const cells = (syl || [{ py: it.py, tone: 0 }]).map((s, k) => {
    const P = per && per[k], tOk = !syl || exp[k] === 5 || !P ? null : P.ok, pOk = okCh ? okCh[k] : null;
    const tTxt = !syl ? '' : exp[k] === 5 ? '경성' : tOk === null ? '판단 어려움' : tOk === true ? `${exp[k]}성 비슷해요 ✓` : P.ref ? `${tOk === 'near' ? '조금 달라요' : '달라요'}<br>원음: ${P.ref}<br>나: ${P.me}` : P.tone ? `${P.tone}성처럼 들려요` : P.me;
    return `<div class="vc-syl ${tOk === false || pOk === false ? 'bad' : tOk === 'near' ? 'near' : tOk && pOk !== false ? 'good' : ''}">
      <b>${esc(zc[k] || '')}</b><span class="vc-py">${esc(s.py)}</span>${exp && exp[k] !== s.tone && exp[k] !== 5 ? `<small><i>→ ${exp[k]}성으로 읽어요</i></small>` : ''}
      <small class="${tOk === false || tOk === 'near' ? 'no' : ''}">${tTxt}</small>${exp && exp[k] === 3 ? `<small class="vc-tip">${k < exp.length - 1 && !syl[k].brk ? '반3성: 낮게 깔기만 해요(올리지 않아요)' : '3성: 낮게 깔고 끝에서만 살짝 올려요'}</small>` : ''}
      ${okCh ? `<small class="${pOk ? '' : 'no'}">${pOk ? '발음 ✓' : '발음 ✗'}</small>` : ''}</div>`;
  }).join('');
  // 그래프: 회색 = 내장 녹음, 빨강 = 내 목소리 (평균을 맞춰 모양만 비교)
  const Wd = 320, Hd = 130, pad = 8, ctr = (c) => { const m = c.reduce((s, v) => s + v, 0) / c.length; return c.map((v) => v - m); };
  const line = (c, cls) => `<polyline class="${cls}" points="${ctr(c).map((v, q) => `${(pad + (q / (M - 1)) * (Wd - 2 * pad)).toFixed(1)},${(Hd / 2 - Math.max(-8, Math.min(8, v)) * ((Hd / 2 - 10) / 8)).toFixed(1)}`).join(' ')}"/>`;
  const divs = bounds.map((f) => { const x = (pad + f * (Wd - 2 * pad)).toFixed(1); return `<line class="vc-div" x1="${x}" x2="${x}" y1="4" y2="${Hd - 4}"/>`; }).join('');
  const graph = mr || rr ? `<svg class="vc-graph" viewBox="0 0 ${Wd} ${Hd}" role="img" aria-label="성조 곡선">${divs}${rr ? line(rr, 'vc-ref') : ''}${mr ? line(mr, 'vc-me') : ''}</svg>
    <div class="vc-key">${rr ? '<span><i class="ref"></i>원음</span>' : ''}<span><i class="me"></i>내 목소리</span>${syl ? `<span class="muted">점선 = 글자 구분(대략)</span>` : ''}</div>` : '';
  const url = URL.createObjectURL(blob);
  ov.innerHTML = `<div class="vc-sheet" role="dialog" aria-label="말해 보기 결과">
    <div class="vc-head"><b class="vc-zh">${esc(it.zh)}</b><span class="vc-pyall">${esc(it.py)}</span><span class="muted">${esc(it.ko)}</span><button type="button" class="vc-x" data-vcx aria-label="닫기">✕</button></div>
    ${!mr ? '<p class="vc-warn">목소리의 음 높이를 찾지 못했어요. 조용한 곳에서 조금 크게, 또렷하게 말해 보세요.</p>' : ''}
    ${score !== null ? `<div class="vc-score"><b>${score}</b><span>점 · 성조 곡선 닮은 정도</span></div>` : ''}
    ${graph}
    <div class="vc-syls${syl && syl.length > 4 ? ' many' : ''}">${cells}</div>
    <p class="muted small vc-said">${heard === null ? '이 기기에서는 음성 인식을 쓸 수 없어 발음(병음)은 확인하지 못했어요.' : said ? `들린 말: <b>${esc(said)}</b>` : '음성 인식이 말을 알아듣지 못했어요(녹음과 동시에 인식을 못 하는 기기도 있어요).'}</p>
    <p class="muted small">성조는 원음 곡선과 높낮이를 맞대어 보는 대략적인 판단이에요(점선 = 원음의 글자 경계). 그래프 모양을 원음과 비교해 보세요.</p>
    <div class="vc-btns"><button type="button" id="vc-ref">🔊 원음</button><button type="button" id="vc-play">▶ 내 녹음</button><button type="button" class="primary" id="vc-again">🎤 다시</button></div>
  </div>`;
  const au = new Audio(url);
  ov.querySelector('#vc-ref').onclick = () => speak(it.zh);
  ov.querySelector('#vc-play').onclick = () => { try { au.currentTime = 0; au.play(); } catch (e) { /* 무시 */ } };
  ov.querySelector('#vc-again').onclick = () => { ov.remove(); if (btn && btn.isConnected) btn.click(); };
}

/* ============ 학습 단계 구성 ============ */
// 복습용: 이전 주차에서 배운 단어를 고른다. 최근 주차 · 약한(낮은 상자) 단어를 먼저, 한 주차에 몰리지 않게 돌려 가며 뽑는다.
function prevWeekWords(week, n, exclude) {
  const skip = new Set(exclude || []);
  const all = Object.entries(S.srs || {}).filter(([zh, c]) => !skip.has(zh) && !c.t && (c.wk ? c.wk < week : true))
    .map(([zh, c]) => ({ zh, py: c.py, ko: c.ko, wk: c.wk || 0, box: c.box || 0, seen: c.seen ? 0 : 1, r: Math.random() }));
  const by = {};
  all.forEach((x) => { (by[x.wk] = by[x.wk] || []).push(x); });
  Object.values(by).forEach((l) => l.sort((p, q) => p.seen - q.seen || p.box - q.box || p.r - q.r));
  const order = Object.keys(by).map(Number).sort((p, q) => q - p), out = [];
  for (let k = 0; out.length < n && order.some((wk) => by[wk].length); k++) {
    const wk = order[k % order.length];
    if (by[wk].length) out.push(by[wk].shift());
  }
  return out.map(({ zh, py, ko }) => ({ zh, py, ko }));
}
// 하루 15분(2026-12-18): 하루 = 5분 안팎의 레슨 2~3개(필수). 나머지 활동은 opt(「더 하기」, 선택)로 두고 일차 완료와 상관없다.
// 레슨마다 도장 1개. 복습 카드는 필수 레슨일 때 하루 SRS_DAILY_MAX 장까지(「복습 카드 더 하기」는 제한 없음).
const SRS_DAILY_MAX = 10;
const stepKey = (x) => x.key || x.kind;   // 진도 저장용 이름(같은 kind 가 두 번 나오면 key 로 구분)
const SEAL_CH = { srs: '复', words: '词', quiz: '考', sentences: '句', speak: '说', grammar: '法', dialogue: '听', cread: '读', csay: '说', cquiz: '考', build: '造', hsk: '试', trace: '写', typepy: '拼', tone: '声', ltest: '级', long: '听', idiom: '成', dict: '记', pattern: '换', read: '读', talk: '讲', write: '作' };
function buildSteps(w, type, practiceOnly, free) {
  const steps = [];
  if (!free) {
    // 오늘 공부할 단어는 복습 카드에서 뺀다(어제 단어 단계만 하고 일차를 마치지 못해 오늘 다시 같은 단어를 배우는 경우)
    const vv = w && w.vocab ? w.vocab : [], hf = Math.ceil(vv.length / 2);
    const todayZh = new Set(type && /^(words1|mw1)$/.test(type.id) ? vv.slice(0, hf).map((x) => x.zh) : type && /^(words2|mw2)$/.test(type.id) ? vv.slice(hf).map((x) => x.zh) : []);
    const due = dueCards().filter((c) => !todayZh.has(c.zh));
    if (practiceOnly) { if (due.length) steps.push({ kind: 'srs', title: '복습 카드', min: 5, cards: due }); return steps; }
    // 단어·문장 날(1~3일차)은 복습 카드가 첫 레슨, 문법·복습·점검 날(4~6일차)은 「더 하기」
    const late = type && ['grammar', 'review', 'check', 'mlisten', 'mread', 'mout'].includes(type.id);
    if (due.length) { const cards = due.slice(0, SRS_DAILY_MAX); steps.push({ kind: 'srs', title: '복습 카드', min: Math.max(2, Math.ceil(cards.length / 3)), cards, opt: late }); }
  }
  if (practiceOnly) return steps;

  const v = w.vocab;
  const half = Math.ceil(v.length / 2);
  const a = v.slice(0, half), b = v.slice(half);

  // 중급 맛보기(31~36주, 2026-12-22): 주차 파일의 taste{preview, dictation, reading, talk}를 「더 하기」로 — 37주 중급 레슨을 미리 가볍게
  const tst = w.taste;
  switch (type.id) {
    case 'words1':
    case 'words2': {
      const it = type.id === 'words1' ? a : b;
      steps.push({ kind: 'words', title: '오늘의 단어', min: 5, items: it },
                 { kind: 'quiz', title: '미니 퀴즈', min: 5, items: it, pool: v },
                 { kind: 'tone', title: '성조 듣기', min: 4, items: it, opt: true },
                 { kind: 'trace', title: '한자 쓰기', min: 6, items: it, opt: true },
                 { kind: 'typepy', title: '병음 쓰기', min: 6, items: it, opt: true });
      if (type.id === 'words2' && tst && tst.preview) steps.push({ kind: 'words', key: 'tpre', title: '맛보기: 미리 보는 중급 단어', min: 3, items: tst.preview.items, opt: true });
      break;
    }
    case 'sentences':
      // 2026-12-27: 문법 포인트 → 핵심 문장 → 따라 말하기 (예전엔 문법이 다음 날이라 규칙을 모른 채 문장부터 외웠다)
      if ((w.grammar || []).length) steps.push({ kind: 'grammar', title: '문법 포인트', min: 5, items: w.grammar });
      steps.push({ kind: 'sentences', title: '핵심 문장', min: 5, items: w.sentences },
                 { kind: 'speak', title: '따라 말하기', min: 5, lines: w.sentences.slice(0, 4) });
      if (w.sentences.length > 4) steps.push({ kind: 'speak', key: 'speak2', title: '나머지 문장 말하기', min: 5, lines: w.sentences.slice(4), opt: true });
      break;
    case 'grammar': {
      // 3일차에 문법을 배웠으면 4일차 문법은 「더 하기」의 다시 보기. 바꾸기 전에 3일차를 마친 주차(S.gram3 에 없음)는 예전처럼 맨 앞 필수.
      const g3 = free || !!(S.gram3 && S.gram3[w.week]), gs = (w.grammar || []).length;
      if (gs && !g3) steps.push({ kind: 'grammar', title: '문법 포인트', min: 5, items: w.grammar });
      steps.push({ kind: 'dialogue', title: '대화문 듣기', min: 5, lines: w.dialogue, pages: w.dialoguePages },
                 { kind: 'speak', title: '대화 롤플레이', min: 5, lines: w.dialogue, pages: w.dialoguePages, roleplay: true });
      if (gs && g3) steps.push({ kind: 'grammar', title: '문법 다시 보기', min: 3, items: w.grammar, opt: true });
      if (tst && tst.dictation) steps.push({ kind: 'dict', key: 'tdict', title: '맛보기: 받아쓰기', min: 3, items: tst.dictation, lines: w.dialogue, opt: true });
      break;
    }
    case 'review': {
      const cit = w.corner ? w.corner.groups.flatMap((g) => g.items) : [];
      if (!cit.length) {
        { const old = prevWeekWords(w.week, 5, v.map((x) => x.zh)); steps.push({ kind: 'quiz', title: '복습 퀴즈', min: 8, items: shuffle([...shuffle(v).slice(0, 10 - old.length), ...old]), pool: v.concat(old) }); }
      } else {
        const old4 = prevWeekWords(w.week, 4, v.map((x) => x.zh));
        steps.push({ kind: 'quiz', title: '복습 퀴즈', min: 5, items: shuffle([...shuffle(v).slice(0, 8 - old4.length), ...old4]), pool: v.concat(old4) },
                   { kind: 'cread', title: '코너: 듣고 읽기', min: 5, corner: w.corner },
                   { kind: 'cquiz', title: '코너: 퀴즈', min: 5, items: shuffle(cit).slice(0, 8), pool: cit },
                   { kind: 'csay', title: '코너: 말하기', min: 6, corner: w.corner, opt: true });
      }
      // 25주차~: 대본 없이 듣는 긴 대화(10줄)와 이해 문제 2개(「더 하기」)
      if (w.long) steps.push({ kind: 'long', title: '긴 대화 듣기', min: 5, long: w.long, opt: true });
      if (tst && tst.reading) steps.push({ kind: 'read', key: 'tread', title: '맛보기: 짧은 글 읽기', min: 5, data: tst.reading, vocab: v, opt: true });
      break;
    }
    case 'check':
      // 6일차: 이 주차 문장을 단어 카드로 직접 만들어 보는 문장 만들기 (문제는 단계가 열릴 때 생성)
      steps.push({ kind: 'build', title: '문장 만들기', min: 8, data: w });
      // HSK 모의 문제: 이 레벨의 문제 은행이 있을 때만 (questions/ 폴더)
      if (hskBank(levelIdxOfWeek(w.week))) steps.push({ kind: 'hsk', title: 'HSK 모의 문제', min: w.week >= 6 ? 6 : 3, data: w });
      // 학습 단계의 마지막 주차(12·36주…): 그 단계 전체를 보는 단계 평가 20문제(「더 하기」, 언제든 다시)
      { const li = levelIdxOfWeek(w.week), sg = curriculum.stages[li]; if (sg && sg.to === w.week) steps.push({ kind: 'ltest', title: `${LV(li).name} 단계 평가`, min: 10, stage: li, opt: true }); }
      if (tst && tst.talk) steps.push({ kind: 'talk', key: 'ttalk', title: `맛보기: ${tst.talk.sec || 30}초 말하기`, min: 3, data: tst.talk, opt: true });
      break;
    default:
      if (typeof midSteps === 'function') midSteps(steps, w, type, a, b);   // 중급 한 주 구성(zh-mid.js)
  }
  steps.forEach((x) => { x.opt0 = !!x.opt; });          // 원래 필수/선택 구분(도장판이 지난 날의 필수 레슨을 알 때 씀)
  if (free) steps.forEach((x) => { x.opt = false; });   // 지난 날 다시 보기·미리 보기는 전부 한다
  return steps.filter((x) => !x.opt).concat(steps.filter((x) => x.opt));   // 필수 레슨 먼저, 「더 하기」는 뒤에
}

// 레슨 단계 줄: 오늘 할 필수 레슨은 위 줄(크게), 「더 하기」(선택)는 점선 아래 따로 작은 줄로 나눈다(2026-12-21).
// 클래스는 xtra (opt 는 문제 보기 버튼 클래스라 겹치면 글자가 커지고, 문제를 풀 때 같이 잠긴다)
const frame = (body) => {
  const dot = (s, k, x) => `<button type="button" class="dot ${s.done ? 'done' : ''} ${k === session.i ? 'now' : ''}${x ? ' xtra' : ''}" data-step="${k}">${x ? '+ ' : ''}${esc(s.title)}</button>`;
  const all = session.steps.map((s, k) => [s, k]), req = all.filter(([s]) => !s.opt), ext = all.filter(([s]) => s.opt);
  const split = req.length && ext.length;   // 「더 하기」만 하는 세션이면 나누지 않는다
  const slow = `<button type="button" class="slow-tg${slowOn() ? ' on' : ''}" data-slow aria-pressed="${slowOn()}" title="천천히 듣기(0.8배)">🐢 0.8×</button>`;
  // 🐢 는 「더 하기」 줄 오른쪽 끝에 둔다(2027-01-01: 위 줄에 있으면 필수 레슨 3개가 한 줄에 못 들어가 두 줄이 됐다)
  return `<section class="panel">
  <div class="steps">${(split ? req : all).map(([s, k]) => dot(s, k, false)).join('')}${split ? '' : slow}</div>
  ${split ? `<div class="steps-more"><span class="sm-lbl">더 하기 <small>(선택)</small></span>${ext.map(([s, k]) => dot(s, k, true)).join('')}${slow}</div>` : ''}
  ${body}
</section>`;
};

/* 오늘의 15분: 필수 레슨마다 도장 칸 하나(끝낸 레슨은 도장), 「더 하기」는 아래 한 줄 (안내용. 시작은 아래 버튼 하나로만) */
const sealHTML = (x, cls = '') => `<span class="seal${cls ? ' ' + cls : ''}" aria-hidden="true">${SEAL_CH[x.kind] || '好'}</span>`;
function courseHTML(plan, todayCount) {
  const req = plan.filter((x) => !x.opt), extra = plan.filter((x) => x.opt);
  const done = req.filter((x) => x.done).length, nextK = req.findIndex((x) => !x.done);
  const mins = req.reduce((n, x) => n + x.min, 0), left = req.reduce((n, x) => n + (x.done ? 0 : x.min), 0);
  const slots = req.map((x, k) => `<div class="t15"><div class="t15-slot ${x.done ? 'done' : k === nextK ? 'now' : 'todo'}">${x.done ? sealHTML(x) : `<span class="t15-n">${k + 1}</span>`}</div>
    <b>${esc(x.title)}</b><small>${x.done ? '끝' : `${x.min}분${k === nextK ? ' · 지금' : ''}`}</small></div>`).join('');
  return `<div class="tc-note">${done === req.length ? '오늘 칸을 다 채웠어요' : `도장 ${done} / ${req.length} · ${done ? '남은 시간' : '예상'} 약 ${done ? left : mins}분`}</div>
    <div class="today15" style="grid-template-columns:repeat(${req.length},minmax(0,1fr))">${slots}</div>
    ${extra.length ? `<p class="t15-more">더 하기(선택): ${extra.map((x) => esc(x.title)).join(' · ')} — 오늘 레슨을 마친 뒤 이어서 할 수 있어요.</p>` : ''}
    ${todayCount ? `<p class="t15-more">오늘 ${todayCount}일차를 마쳤어요. 더 공부하고 싶다면 다음 일차를 이어서 할 수 있어요.</p>` : ''}`;
}
/* 이번 주 도장판: 1~6일차 × 레슨 3칸 + 쉬는 날. 지난 일차는 모두 도장, 오늘 일차는 끝낸 레슨 수만큼 */
// 지난 주차를 볼 때(w < 지금 주차)는 오늘 표시 없이 모두 도장. 아래 버튼으로 이전·다음 주차로 넘긴다.
// 지난 날의 필수 레슨 목록(도장판용). 복습 카드는 기록이 남지 않아, 단어·문장 날(1~3일차)은 첫 날만 빼고 했다고 본다.
function dayLessons(data, d, idx) {
  const type = dayTypesOf(data ? data.week : 1)[d]; if (!data || !type) return null;
  const req = buildSteps(data, type, false, true).filter((x) => !x.opt0);
  if (idx > 0 && ['words1', 'words2', 'sentences', 'mw1', 'mw2', 'mgrammar'].includes(type.id)) req.unshift({ kind: 'srs', title: '복습 카드' });
  return req;
}
// 도장판(2026-12-21): 칸마다 그 레슨의 도장 한자(문법 法, 단어 词 …), 도장 칸을 누르면 그 레슨으로 들어간다.
function stampBoardHTML(w, cursor, plan, data) {
  const cw = weekOf(cursor), req = plan.filter((x) => !x.opt), today = w === cw ? dayOf(cursor) : -1, doneN = req.filter((x) => x.done).length;
  const lists = [...Array(DAYS_PER_WEEK)].map((_, d) => { const idx = (w - 1) * DAYS_PER_WEEK + d; return idx === cursor ? req : idx < cursor ? dayLessons(data, d, idx) : null; });
  const head = [...Array(DAYS_PER_WEEK)].map((_, d) => `<span class="sb-h${d === today ? ' now' : ''}">${d + 1}일</span>`).join('') + '<span class="sb-h">쉼</span>';
  let cells = '', filled = 0;
  for (let r = 0; r < 3; r++) {
    for (let d = 0; d < DAYS_PER_WEEK; d++) {
      const idx = (w - 1) * DAYS_PER_WEEK + d;
      const L = lists[d], x = L && L[r];
      let cls = '';
      if (idx < cursor) cls = L && r >= L.length ? 'na' : 'on';
      else if (idx === cursor) cls = r >= req.length ? 'na' : r < doneN ? 'on' : r === doneN ? 'now' : '';
      if (cls === 'on') filled++;
      const ch = x ? SEAL_CH[x.kind] || '学' : '学';
      const tap = cls === 'on' && x ? ` data-go="${w}|${d}|${esc(stepKey(x))}" role="button" tabindex="0" aria-label="${w}주차 ${d + 1}일차 ${esc(x.title)} 다시 하기"` : '';
      cells += `<span class="sb-c ${cls}"${cls === 'on' ? ` data-ch="${ch}"` : ''}${tap}></span>`;
    }
    cells += '<span class="sb-c rest"></span>';
  }
  return `<div class="t15-head"><b class="t15-title">${w}주차 도장판${w < cw ? ' <small class="muted">· 지난 주차</small>' : ''}</b><span class="muted small">도장 ${filled}개</span></div>
    <div class="stampboard">${head}${cells}</div>
    <div class="sb-foot"><span>세로 칸 = 하루 · 레슨 하나에 도장 하나 · 도장을 누르면 그 레슨을 다시 해요</span><span>일요일은 쉬어요</span></div>
    <div class="sb-nav">${w > 1 ? `<button type="button" data-sbw="${w - 1}">◀ 이전 주차 학습 보기</button>` : ''}${w < cw ? `<button type="button" data-sbw="${w + 1}">${w + 1 === cw ? '이번 주차로 ▶' : '다음 주차 ▶'}</button>` : ''}</div>`;
}
// 도장판 상자(홈) 안에서 주차를 바꿔 그린다. 상자의 테두리 색도 그 주차의 학습 단계 색으로.
function bindStampBoard(box, cursor, plan, data) {
  if (!box) return;
  const open = (c) => { const [w, d, key] = c.dataset.go.split('|'); openStampLesson(+w, +d, key); };
  box.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-go]'); if (c) return open(c);
    const b = e.target.closest('[data-sbw]'); if (!b) return;
    const n = +b.dataset.sbw, L = LV(levelIdxOfWeek(n)), tk = viewToken;
    const wd = n === weekOf(cursor) ? data : await getJSON(weekPath(n));
    if (tk !== viewToken) return;
    box.style.setProperty('--lv', L.color); box.style.setProperty('--lvt', L.tint);
    box.innerHTML = stampBoardHTML(n, cursor, n === weekOf(cursor) ? plan : [], wd);
  });
  box.addEventListener('keydown', (e) => { const c = e.target.closest('[data-go]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(c); } });
}
// 도장을 누르면: 그날 학습을 열고 그 레슨으로 바로 간다(지난 날은 진도와 상관없는 다시 보기). 복습 카드는 지금 복습할 카드로.
async function openStampLesson(w, d, key) {
  if (key === 'srs') {
    if (!Object.values(S.srs).some((x) => x.due <= todayStr())) return toast('지금 복습할 카드가 없어요');
    return startSession(true);
  }
  const idx = (w - 1) * DAYS_PER_WEEK + d;
  await startSession(false, idx === S.cursor ? null : { week: w, day: d });
  if (!session || session.week !== w || session.practice) return;
  const j = session.steps.findIndex((x) => stepKey(x) === key);
  if (j >= 0 && j !== session.i) { session.i = j; renderStep(); }
}

/* ============ 어느 화면에서나 쓰는 '이전' 버튼 (오른쪽 위 고정, 투명 배경) ============
   화면(페이지) 함수를 감싸 방문 순서를 기억해 두었다가, 누르면 바로 전에 본 화면을 다시 그린다.
   학습·미션 도중이면 그 학습을 시작한 화면으로 돌아가며, 중단 여부를 먼저 묻는다. */
const NAV = { stack: [], replay: false };
function koShare() {   // 나눔방: 순위·방 화면(내 정보와 분리)
  if ((curSubject() === 'bi' || curSubject() === 'ma') && typeof chatResume === 'function' && chatResume()) return;   // 매일 성경·중학 수학: 열어 두었던 대화방으로
  CLOUD.wantShare = true;
  go('cloud');
  let n = 0; const t = curSubject() === 'bi' || curSubject() === 'ma' ? 0 : setInterval(() => { const el = document.getElementById('rm-panel'); if (el) { clearInterval(t); el.scrollIntoView({ behavior: 'smooth' }); } else if (++n > 30) clearInterval(t); }, 150);
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === 'share'));
}
const NAV_PAGES = { renderHome: 'home', renderRoadmap: 'roadmap', renderStats: 'stats', renderRecordings: 'recs', renderCloud: 'cloud', renderPre: 'pre',
  renderKoHome: 'home', renderKoExam: 'exam', renderKoStudy: 'study', koStudyAt: 'study', renderKoAnalysis: 'analysis', renderTpHome: 'home', renderTpExam: 'exam', renderTpStudy: 'study',
  renderWeek: null, renderPreLesson: null, renderStatDetail: null, renderStartPick: null,
  renderBiDay: null, renderBiRecords: 'birec', renderBiNotes: 'birec', renderBiEra: null, renderBiChat: 'share',
  renderMaRoadmap: 'roadmap', renderMaUnit: null, renderMaConcept: null, renderMaWrong: 'mawrong', renderMaAnalysis: 'analysis' };   // 매일 성경: 홈에서 바로 연 읽기 화면에도 되돌아가기 버튼
function navArgs(a, n) { return a.filter((x) => ['string', 'number', 'boolean'].includes(typeof x) || (n === 'koStudyAt' && x && Object.getPrototypeOf(x) === Object.prototype)).map((x) => (typeof x === 'object' ? { ...x } : x)); }   // 한국사 학습 화면은 {era,node,item} 객체로 되돌아간다
function navBusy() { try { return !!(session || (typeof koMis !== 'undefined' && koMis)); } catch (e) { return false; } }
function navSync() {
  const b = document.getElementById('nav-back'); if (!b) return;
  let hide = document.body.classList.contains('hub') || !!document.querySelector('#boot-msg');
  try { if (typeof CLOUD !== 'undefined' && CLOUD.splash) hide = true; } catch (e) { /* 무시 */ }
  b.hidden = hide || !(NAV.stack.length > 1 || navBusy());
}
async function navBack() {
  const doBack = () => {
    const busy = navBusy();
    try { if (typeof koMis !== 'undefined') koMis = null; } catch (e) { /* 무시 */ }
    session = null; stopRec(); hideTip();
    if (!busy) NAV.stack.pop();
    let t = NAV.stack[NAV.stack.length - 1];
    if (!t) { NAV.stack = []; return go('home'); }
    const fn = window[t.n];
    if (typeof fn !== 'function') return go('home');
    const v = NAV_PAGES[t.n];
    if (v) document.querySelectorAll('nav button').forEach((x) => x.classList.toggle('on', x.dataset.view === v));
    NAV.replay = true;
    try { fn.apply(null, t.a); } finally { NAV.replay = false; }
    navSync(); window.scrollTo(0, 0);
  };
  if (session && !session.free) {
    if (!(await askConfirm('학습을 중단하고 이전 화면으로 돌아갈까요?\n(완료한 단계는 저장되며, 모든 단계를 마쳐야 오늘 진도에 반영됩니다)'))) return;
    return doBack();
  }
  if (typeof koMis !== 'undefined' && koMis) { askConfirm('미션을 아직 다 풀지 않았어요.\n미션을 중단할까요?', { ok: '중단하기', no: '계속 풀기' }).then((y) => { if (y) doBack(); }); return; }
  doBack();
}
function navInit() {
  if (window.__navInit) return; window.__navInit = true;
  Object.keys(NAV_PAGES).forEach((n) => {
    const f = window[n]; if (typeof f !== 'function') return;
    window[n] = function (...a) {
      if (!NAV.replay && !NAV.depth) {   // 한 화면을 그리는 안에서 부른 다른 화면 함수(renderKoStudy → koStudyAt 등)는 따로 쌓지 않는다
        const args = navArgs(a, n), last = NAV.stack[NAV.stack.length - 1];
        if (!(last && last.n === n && JSON.stringify(last.a) === JSON.stringify(args))) NAV.stack.push({ n, a: args });
        if (NAV.stack.length > 40) NAV.stack.shift();
      }
      NAV.depth = (NAV.depth || 0) + 1; let r; try { r = f.apply(this, a); } finally { NAV.depth--; } navSync(); return r;
    };
  });
  const cs = window.chooseSubject;
  if (typeof cs === 'function') window.chooseSubject = function (...a) { NAV.stack = []; return cs.apply(this, a); };
  const b = document.createElement('button');
  b.id = 'nav-back'; b.type = 'button'; b.hidden = true; b.setAttribute('aria-label', '이전 화면으로'); b.title = '이전 화면으로';
  b.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M9 4 5 8l4 4M5 8h9.5a4.5 4.5 0 0 1 0 9H8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 1.5)"/></svg>';
  b.onclick = navBack; document.body.appendChild(b);
  new MutationObserver(navSync).observe(app, { childList: true });
  navSync();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', navInit); else navInit();

/* ============ 화면: 홈 ============ */
async function renderHome() {
  if (curSubject() === 'ko') return renderKoHome();
  if (curSubject() === 'tp') return renderTpHome();
  if (curSubject() === 'bi') return renderBiHome();
  if (curSubject() === 'ma' && typeof renderMaHome === 'function') return renderMaHome();
  if (curSubject() !== 'zh') return blankView();
  const tk = ++viewToken;
  const bamMsgs = bamUpkeep(); openMessages('zh');
  const c = S.cursor;
  const pct = Math.min(100, (c / TOTAL_SESSIONS) * 100);
  const curWeek = Math.min(weekOf(c), TOTAL_WEEKS);
  const curLv = levelOfCursor(c);
  // 전체 진척률: 틀 없이 가는 막대 하나, 칸마다 단계 이름을 희미하게 (2026-12-18)
  const segs = curriculum.stages.map((s, i) => {
    const L = LV(i), a0 = (s.from - 1) * DAYS_PER_WEEK, a1 = s.to * DAYS_PER_WEEK;
    const f = Math.max(0, Math.min(100, ((c - a0) / (a1 - a0)) * 100));
    const fs = Math.max(0, Math.min(f, ((skipN() - a0) / (a1 - a0)) * 100));   // 건너뛴(인정) 구간은 빗금
    return `<div class="pb-seg${i === curLv ? ' now' : ''}${f >= 100 && fs < 100 ? ' full' : ''}" style="flex:${s.to - s.from + 1};background:${L.tint}" title="${L.name} · ${s.from}~${s.to}주">${fs > 0 ? `<i class="pb-skip" style="width:${fs}%;--lc:${L.color}"></i>` : ''}<i style="left:${fs}%;width:${f - fs}%;background:${L.color}"></i><span>${L.name}</span></div>`;
  }).join('');
  const progress = `<section class="panel pbar">
    <div class="pb-head"><b>전체 진척률</b><b class="pb-pct">: ${pct.toFixed(1)}%</b></div>
    <div class="pb-track">${segs}</div>
    <div class="pb-meta"><button class="pb-link" data-stat="cursor">${Math.min(c, TOTAL_SESSIONS)} / ${TOTAL_SESSIONS}일 · ${curWeek}주차</button>${skipN() ? `<span class="pb-own">직접 학습 ${ownDone()}일 · <i class="pb-sk"></i>건너뜀 ${skipN()}일</span>` : ''}</div>
  </section>`;
  const LVc = LV(curLv), lvVars = `--lv:${LVc.color};--lvt:${LVc.tint}`;   // 오늘 칸·도장판 테두리는 지금 학습 단계 색

  if (c >= TOTAL_SESSIONS) {
    app.innerHTML = progress + `<section class="panel center"><h2>🎓 2년 과정을 모두 마쳤습니다!</h2><p class="muted">수고하셨습니다. 분석 탭에서 전체 성장을 확인해 보세요.</p></section>`;
    return;
  }

  const w = weekOf(c), type = dayTypesOf(w)[dayOf(c)];
  const data = await getJSON(weekPath(w));
  if (tk !== viewToken) return;
  const todayCount = Number(S.completed[todayStr()]) || 0;
  const plan = data ? buildSteps(data, type, false, false) : [];
  const prog = S.progress && S.progress.cursor === c ? S.progress.done : [];
  plan.forEach((x) => { if (prog.includes(stepKey(x))) x.done = true; });
  const dueCount = Object.values(S.srs).filter((x) => x.due <= todayStr()).length;

  let action;
  if (!data) {
    action = `<p class="muted">이 주차 콘텐츠(<code>${weekPath(w)}</code>)가 아직 없습니다. 파일을 추가하면 바로 열립니다.</p>`;
  } else {
    const nk = plan.filter((x) => !x.opt).findIndex((x) => !x.done);
    action = `<div class="row"><button id="start" class="primary wide">${prog.length && nk > 0 ? `이어서 하기 · 레슨 ${nk + 1}` : todayCount ? '다음 일차 시작하기' : '오늘 학습 시작'}</button>
      ${todayCount ? `<button id="practice" ${dueCount ? '' : 'disabled'}>복습 카드 더 하기${dueCount ? ` (${dueCount})` : ''}</button>` : ''}</div>`;
  }

  const preN = preDoneCount(), preAll = preBasicDone();
  const preBox = (preAll || (S.preSkip && !preN)) ? '' : `<section class="panel prebanner${preAll ? ' ok' : ''}"><div><b>🌱 사전학습 (0주차) · 한어병음과 4성</b>
    <div class="muted small">${preAll ? '기초 과정을 마쳤어요. 필요하면 다시 복습할 수 있습니다.' : c === 0 && !preN ? '병음·성조가 처음이라면 1주차 전에 먼저 해 보세요. 진도에는 포함되지 않아요.' : `진도에 포함되지 않는 기초 과정 · ${preN} / 7 완료`}</div></div>
    <div class="row" style="margin:0"><button id="to-pre" class="${preAll ? '' : 'primary'}">${preAll ? '복습하기' : preN ? '이어서 하기' : '시작하기'}</button>
    ${preAll ? '' : '<button id="skip-pre">건너뛰기</button>'}</div></section>`;
  app.innerHTML = startAskHtml() + preBox + progress + `
    <section class="panel today-card" style="${lvVars}">
      <div class="tc-head"><div><div class="tc-sub">${w}주차 ${dayOf(c) + 1}일차${data ? ` · ${esc(String(data.theme).split(':')[0])}` : ''}</div><h2 class="tc-title">오늘의 15분</h2></div>
        <button class="tc-streak" data-stat="streak" aria-label="연속 학습일 자세히 보기"><i></i>연속 ${streak()}일</button></div>
      ${plan.length ? courseHTML(plan, todayCount) : ''}
      ${action}
    </section>
    ${data ? `<section class="panel" id="sb-box" style="${lvVars}">${stampBoardHTML(w, c, plan, data)}</section>` : ''}
    ${(() => { const ph = typeof pushHomeHtml === 'function' ? pushHomeHtml('zh', 'zh-push') : ''; return ph ? `<section class="panel">${ph}</section>` : ''; })()}`;
  if (typeof pushWire === 'function') { pushWire(app); pushRefresh('zh'); }
  startAskWire();
  bindStampBoard(document.getElementById('sb-box'), c, plan, data);
  bamMsgs.forEach((m, k) => setTimeout(() => toast(m, 'good'), 300 + k * 1800));
  const sk = document.getElementById('skip-pre');
  if (sk) sk.onclick = async () => {
    if (await askConfirm('사전학습을 건너뛸까요?\n홈에서 안내 박스가 사라지며, 로드맵 탭의 "0주차 · 사전학습"에서 언제든 다시 할 수 있어요.')) { S.preSkip = true; save(); if (typeof cloudSync === 'function') cloudSync(null); renderHome(); }
  };
  const tp = document.getElementById('to-pre');
  if (tp) tp.onclick = () => renderPre();
  const st = document.getElementById('start');
  if (st) st.onclick = () => startSession(false);
  const pr = document.getElementById('practice');
  if (pr) pr.onclick = () => startSession(true);
}

/* ============ 홈 하단 숫자 상자 → 자세히 보기 (별도 화면 + 돌아가기 기호) ============ */
let statWordFilter = 'all';
function longestStreak() {
  const ds = Object.keys(S.completed).filter((d) => S.completed[d]).sort();
  if (!ds.length) return 0;
  const rest = (S.bam && S.bam.rested) || {}; let best = 0, n = 0, d = ds[0];
  const t = todayStr();
  for (let k = 0; k < 4000 && d <= t; k++) {
    if (S.completed[d]) { n++; best = Math.max(best, n); }
    else if (!(rest[d] || isSunday(d))) n = 0;
    d = addDays(d, 1);
  }
  return best;
}
const statHead = (title) => `<div class="det-head"><button class="back-btn" data-back aria-label="돌아가기" title="돌아가기">←</button><h2>${esc(title)}</h2></div>`;
function statCalendar() {
  const t = todayStr(), rest = (S.bam && S.bam.rested) || {};
  const sun = addDays(t, -new Date(t + 'T00:00:00').getDay()), start = addDays(sun, -35);
  const cells = ['일', '월', '화', '수', '목', '금', '토'].map((x) => `<i class="cal-h">${x}</i>`);
  for (let k = 0; k < 42; k++) {
    const d = addDays(start, k), n = Number(S.completed[d]) || 0;
    const cls = d > t ? 'fut' : n ? 'on' : rest[d] ? 'rest' : isSunday(d) ? 'sun' : 'miss';
    const tip = `${d}${n ? ` · ${n}일차 완료` : rest[d] ? ' · 쉬어가기 카드' : isSunday(d) ? ' · 쉬는 날' : d > t ? '' : ' · 학습 없음'}`;
    cells.push(`<i class="cal ${cls}${d === t ? ' today' : ''}" title="${tip}">${+d.slice(8)}</i>`);
  }
  return `<div class="cal-grid">${cells.join('')}</div>
    <div class="cal-key"><span><i class="cal on"></i>학습</span><span><i class="cal rest"></i>쉬어가기</span><span><i class="cal sun"></i>일요일</span><span><i class="cal miss"></i>빠진 날</span></div>`;
}
function renderStatDetail(kind) {
  ++viewToken; stopRec(); hideTip();
  const t = todayStr(), cur = S.cursor, wk = Math.min(TOTAL_WEEKS, weekOf(cur)), dayN = cur % DAYS_PER_WEEK;
  let html = '';
  if (kind === 'streak') {
    const month = Object.keys(S.completed).filter((d) => d.startsWith(t.slice(0, 7)) && S.completed[d]).length;
    html = `${statHead('연속 학습일')}
      <div class="det-big"><b>${streak()}</b><span>일 연속</span></div>
      <div class="stats-row"><div class="stat"><b>${longestStreak()}</b>최장 기록</div><div class="stat"><b>${month}</b>이번 달 학습일</div><div class="stat"><b>${Object.keys(S.completed).filter((d) => S.completed[d]).length}</b>총 학습일</div></div>
      ${statCalendar()}
      <p class="muted small">일요일은 쉬는 날이라 연속 기록이 끊기지 않고, 쉬어가기 카드를 쓴 날도 지켜집니다.</p>`;
  } else if (kind === 'cursor') {
    const cells = [];
    for (let w = 1; w <= TOTAL_WEEKS; w++) {
      const done = Math.max(0, Math.min(DAYS_PER_WEEK, cur - (w - 1) * DAYS_PER_WEEK));
      cells.push(`<i class="wk${done === DAYS_PER_WEEK ? ' full' : done ? ' part' : ''}${w === wk ? ' now' : ''}" style="--p:${done / DAYS_PER_WEEK}" title="${w}주차 · ${done}/${DAYS_PER_WEEK}일">${w}</i>`);
    }
    html = `${statHead('완료 일차')}
      <div class="det-big"><b>${cur}</b><span>/ ${TOTAL_SESSIONS}일차 · ${(Math.min(100, cur / TOTAL_SESSIONS * 100)).toFixed(1)}%</span></div>
      <p>지금은 <b>${wk}주차 ${dayN}/${DAYS_PER_WEEK}일</b>째입니다. 남은 학습일은 ${Math.max(0, TOTAL_SESSIONS - cur)}일입니다.</p>
      <div class="wk-grid">${cells.join('')}</div>
      <p class="muted small">칸 하나가 한 주(6일)입니다. 진하게 찬 칸은 그 주를 모두 마친 것입니다.</p>`;
  } else if (kind === 'today') {
    const n = Number(S.completed[t]) || 0, days = [];
    for (let k = 6; k >= 0; k--) { const d = addDays(t, -k); days.push([d, Number(S.completed[d]) || 0]); }
    const mx = Math.max(1, ...days.map((x) => x[1]));
    html = `${statHead('오늘 완료')}
      <div class="det-big"><b>${n}</b><span>일차를 오늘 마쳤어요</span></div>
      <p>${n ? '오늘도 해냈습니다! 더 하고 싶다면 다음 일차를 이어서 할 수 있어요.' : '오늘은 아직 학습 전이에요. 15분이면 충분합니다.'}</p>
      <h3>최근 7일</h3>
      <div class="wbar">${days.map(([d, c]) => `<div class="wb"><div class="wb-col"><i style="height:${Math.round(c / mx * 100)}%"></i></div><b>${c}</b><span>${['일', '월', '화', '수', '목', '금', '토'][new Date(d + 'T00:00:00').getDay()]}</span></div>`).join('')}</div>
      <div class="row"><button class="primary" data-back>${n ? '홈에서 이어서 하기' : '홈에서 학습 시작'}</button></div>`;
  } else {
    html = `${statHead('배운 단어')}<div id="sw-box"></div>`;
  }
  app.innerHTML = `<section class="panel detail">${html}</section>`;
  window.scrollTo(0, 0);
  if (kind === 'words') { statWordFilter = 'all'; drawStatWords(); }
}
function drawStatWords() {
  const box = document.getElementById('sw-box'); if (!box) return;
  const t = todayStr(), all = Object.entries(S.srs).filter(([, c]) => !c.t).map(([zh, c]) => ({ zh, ...c })).reverse();   // 최근에 배운 것이 위
  const fam = all.filter((c) => c.box >= 3), due = all.filter((c) => (c.due || '') <= t);
  const list = statWordFilter === 'fam' ? fam : statWordFilter === 'due' ? due : statWordFilter === 'learn' ? all.filter((c) => c.box < 3) : all;
  const chip = (k, tx, n) => `<button class="chip${statWordFilter === k ? ' on' : ''}" data-wf="${k}">${tx} ${n}</button>`;
  box.innerHTML = `<div class="det-big"><b>${all.length}</b><span>개 · 익숙한 단어 ${fam.length}개</span></div>
    <div class="chips">${chip('all', '전체', all.length)}${chip('learn', '학습 중', all.length - fam.length)}${chip('fam', '익숙한', fam.length)}${chip('due', '오늘 복습', due.length)}</div>
    ${list.length ? `<ul class="sw-list">${list.slice(0, 300).map((c) => `<li><button class="sw-say" data-say="${esc(c.zh)}" aria-label="듣기">🔊</button><span class="sw-zh">${esc(c.zh)}</span><span class="sw-py">${esc(c.py || '')}</span><span class="sw-ko">${esc(c.ko || '')}</span><span class="sw-box ${c.box >= 3 ? 'fam' : ''}">${c.box >= 3 ? '익숙함' : c.box ? '학습 중' : '새 단어'}</span></li>`).join('')}</ul>${list.length > 400 ? `<p class="muted small">앞의 400개만 보여 줍니다.</p>` : ''}` : '<p class="muted">해당하는 단어가 없습니다.</p>'}`;
}

/* ============ 화면: 차시(주차) ============ */
// 주차 화면 요일 카드의 한 줄 미리보기 (그날 배우는 내용)
function dayPreview(id, w) {
  const v = w.vocab || [], half = Math.ceil(v.length / 2);
  const zh = (arr) => arr.map((x) => x.zh).join(' ');
  switch (id) {
    case 'words1': return zh(v.slice(0, half));
    case 'words2': return zh(v.slice(half));
    case 'sentences': return (w.grammar || []).map((g) => g.title).join(' · ') || (w.sentences || []).slice(0, 2).map((x) => x.zh).join(' ');
    case 'grammar': return (w.dialogue || []).slice(0, 2).map((x) => x.zh).join(' ');
    case 'review': return w.corner && w.corner.title ? `확장 코너 · ${w.corner.title}` : '이 주 단어 복습 퀴즈';
    case 'check': return '이 주 문장을 직접 만들어 보기';
    case 'mw1': return zh(v.slice(0, half));
    case 'mw2': return zh(v.slice(half)) + ((w.idioms || []).length ? ' · ' + w.idioms.map((x) => x.zh).join(' ') : '');
    case 'mlisten': return '대본 없이 듣기 → 문제 → 받아쓰기';
    case 'mgrammar': return (w.grammar || []).map((g) => g.title.split(':')[0]).join(' · ');
    case 'mread': return w.reading ? `「${w.reading.title}」 읽기 · 이해 문제 · 요약` : '';
    case 'mout': return '60초 말하기 · 작문';
  }
  return '';
}
async function renderWeek(n) {
  const tk = ++viewToken;
  hideTip();
  stopRec();
  session = null;
  const data = await getJSON(weekPath(n));
  if (tk !== viewToken) return;
  if (!data) {
    app.innerHTML = `<section class="panel">
      <h2>${n}주차</h2><p class="muted">이 주차 콘텐츠가 아직 없습니다.</p></section>`;
    return;
  }
  const stage = stageOf(n);
  const doneToday = !!S.completed[todayStr()];
  const days = dayTypesOf(n).map((t, d) => {
    const idx = (n - 1) * DAYS_PER_WEEK + d;
    const state = idx < S.cursor ? (idx < skipN() ? 'done skip' : 'done') : idx === S.cursor ? 'now' : 'todo';
    const label = state === 'done skip' ? '건너뜀 · 학습하기' : state === 'done' ? '다시 학습' : state === 'now' ? (S.progress && S.progress.cursor === S.cursor ? '이어서 학습' : doneToday ? '다음 일차 학습' : '오늘 학습 시작') : '미리 보기';
    const disabled = '';
    return `<li class="day ${state}">
      <span class="dn">${d + 1}일차</span><span class="dm"><span class="dl">${esc(t.label)}</span><small class="dp">${esc(dayPreview(t.id, data))}</small></span>
      <button data-day="${d}" ${disabled} class="${state === 'now' ? 'primary' : ''}">${label}</button></li>`;
  }).join('');

  app.innerHTML = `
    <section class="panel" data-weekpage="${n}">
      <div class="stage">${esc(stage.title)} · ${esc(stage.hsk)}</div>
      <h2>${n}주차 · ${esc(data.theme)}</h2>
      <p class="hint">목표: ${esc(data.goal)}</p>
      <ul class="days">${days}</ul>
      <p class="hint">현재 진도가 아닌 날을 학습하면 복습·미리 보기로 진행되며 진척률에는 반영되지 않습니다.</p>
    </section>
    <section class="panel">
      <h2>예제 문장 읽고 녹음하기</h2>
      <p class="hint">🔊로 먼저 듣고, ⏺ 녹음을 눌러 문장을 읽은 뒤 ⏹ 정지를 누르세요. 녹음은 바로 아래에서 다시 들을 수 있고, 전체 목록은 '녹음' 탭에 모입니다.</p>
      <div class="recweek">${data.sentences.map((l) => lineHTML(l, { week: n, rec: true })).join('')}</div>
    </section>`;
  hydrateRecs();
  window.scrollTo(0, 0); requestAnimationFrame(() => window.scrollTo(0, 0));
}

/* ============ 화면: 학습 세션 ============ */
// 하루 학습량 제한: 하루에 새 일차는 2일차분까지. 단, 일정보다 밀려 있으면(밀린 만큼) 횟수 제한 없이 할 수 있다.
// 일정은 '처음 시작한 날'부터 일요일을 뺀 날 수로 세고, 2주(14일) 넘게 쉬었다가 다시 시작하면 그 공백은 일정에서 뺀다.
function paceInfo() {
  const t = todayStr(), done = Object.keys(S.completed || {}).filter((d) => S.completed[d]).sort();
  if (!S.pace) S.pace = { base: t, c0: S.cursor };
  const last = done.length ? done[done.length - 1] : S.pace.base;
  if (last < addDays(t, -14) && S.pace.base < t) S.pace = { base: t, c0: S.cursor };   // 오래 쉬었다가 재개: 이날부터 새로 센다
  let n = 0; for (let d = S.pace.base; d <= t; d = addDays(d, 1)) if (new Date(d + 'T00:00:00').getDay() !== 0) n++;
  const expected = S.pace.c0 + n;
  return { expected, backlog: Math.max(0, expected - S.cursor), today: Number(S.completed[t]) || 0 };
}
async function paceBlocked() {
  const p = paceInfo(); S.pace.extra = S.pace.extra || {}; const t = todayStr(), ex = Number(S.pace.extra[t]) || 0; save();
  if (p.today < 2 + ex || p.backlog > 0) return false;
  if (ex < 2) {
    const price = 20, left = 2 - ex;
    const msg = `오늘은 이미 ${2 + ex}일차분을 마쳤어요 🎉\n더 하고 싶다면 ${BAM.icon} ${BAM.name} ${price}개로 1일차를 추가할 수 있어요. (하루 최대 2일차 추가, 오늘 ${left}번 남음 · 지금 ${B().bal}개)`;
    if (B().bal < price) { await askConfirm(msg + `\n${BAM.name}가 모자라요. 내일 이어서 하세요!`, { ok: '확인', no: '닫기' }); return true; }
    const yes = await askConfirm(msg, { ok: `${price}${BAM.name}로 추가`, no: '내일 할게요' });
    if (yes && bamSpend(price, 'zex')) { S.pace.extra[t] = ex + 1; save(); toast('1일차 추가! 이어서 시작해요 🎋', 'good'); return false; }
    return true;
  }
  await askConfirm('오늘은 추가분까지 모두 마쳤어요 🎉\n하루에 새 일차는 최대 4일차(기본 2 + 추가 2)까지예요. 내일 이어서 하세요!\n(지난 일차 다시 보기·복습은 언제든 할 수 있어요)', { ok: '확인', no: '닫기' });
  return true;
}
async function startSession(practice, target) {
  if (!practice && !target && (await paceBlocked())) return;
  const tk = ++viewToken;
  const c = target ? (target.week - 1) * DAYS_PER_WEEK + target.day : S.cursor;
  const w = weekOf(c);
  const data = await getJSON(weekPath(w));
  if (!data || tk !== viewToken) return;
  const type = dayTypesOf(w)[dayOf(c)];
  const free = !practice && c !== S.cursor; // 현재 진도가 아닌 날: 진도에 반영하지 않음
  const steps = buildSteps(data, type, practice, free);
  if (!steps.length) return renderHome();
  // 문장 만들기(7일차)는 '이 주차까지 배운 단어'가 필요하다
  const lex = !practice && (type.id === 'check' || type.id === 'mout') ? await cumulativeLex(w) : null;
  if (tk !== viewToken) return;
  session = { steps, i: 0, type, practice, free, week: w, checkScore: null, lex, bam0: B().total };
  // 오늘 진도 학습: 이전에 완료한 단계 복원
  if (!practice && !free && S.progress && S.progress.cursor === S.cursor) {
    steps.forEach((x) => { if (S.progress.done.includes(stepKey(x))) x.done = true; });
  }
  const first = steps.findIndex((x) => !x.done);
  if (first < 0 || steps.every((x) => x.done || x.opt)) return finish();
  session.i = first;
  renderStep();
}

// 단계 완료 표시 (오늘 진도 학습이면 저장)
function markDone(st) {
  st.done = true;
  if (session && st.kind === 'grammar' && session.type && session.type.id === 'sentences' && session.week) { (S.gram3 = S.gram3 || {})[session.week] = 1; save(); }   // 3일차에 문법을 배웠다 → 4일차엔 다시 보기로
  if (session && !session.free && !session.practice) {
    S.progress = { cursor: S.cursor, done: session.steps.filter((x) => x.done).map(stepKey) };
    save();
  }
}
// 필수 레슨 하나를 끝내면(마지막 레슨 제외) 도장 화면: 오늘 수첩에 도장 N개 → 다음 레슨 / 오늘은 여기까지
function lessonBreak(st) {
  if (!session || session.practice || session.free || session.extra || st.opt) return false;
  const req = session.steps.filter((x) => !x.opt), left = req.filter((x) => !x.done);
  if (!left.length) return false;
  const nx = left[0], done = req.filter((x) => x.done).length;
  viewToken++; stopRec();
  const seals = req.map((x) => (x.done ? sealHTML(x, x === st ? 'pop' : '') : `<span class="seal empty">${esc(x.title)}</span>`)).join('');
  app.innerHTML = `<section class="panel lessonend">
    <div class="muted small">${session.week}주차 ${(S.cursor % DAYS_PER_WEEK) + 1}일차 · 레슨 ${done} / ${req.length}</div>
    <h2 class="le-title">오늘 수첩에 도장 ${done}개</h2>
    <div class="le-seals">${seals}</div>
    <p class="muted">${left.reduce((n, x) => n + x.min, 0)}분만 더 하면 오늘 칸이 다 찹니다.</p>
    <div class="le-btns"><button id="le-next" class="primary wide">다음 레슨 · ${esc(nx.title)} (${nx.min}분)</button>
    <button id="le-stop" class="wide">오늘은 여기까지</button></div>
  </section>`;
  window.scrollTo(0, 0);
  document.getElementById('le-next').onclick = () => advance();
  document.getElementById('le-stop').onclick = () => go('home');
  return true;
}
// 다음 미완료 단계로, 필수 레슨이 전부 끝났으면 그날 학습 완료(「더 하기」만 하는 세션은 전부 끝나야)
function advance() {
  const n = session.steps.length;
  if (session.steps.every((x) => x.done || (x.opt && !session.extra))) return finish();
  const order = [...Array(n)].map((_, k) => (session.i + 1 + k) % n), S_ = session.steps;
  const j = order.find((k) => !S_[k].done && !S_[k].opt) ?? order.find((k) => !S_[k].done);   // 필수 레슨을 먼저
  if (j != null) session.i = j;
  renderStep();
}

function renderStep() {
  if (session && session.cur != null && session.cur !== session.i) session.prevI = session.cur;   // 직전에 보던 단계(게임에서 나가면 여기로)
  if (session) session.cur = session.i;
  viewToken++;
  stopRec();
  if (session.i >= session.steps.length) return finish();
  const st = session.steps[session.i];
  const next = () => { markDone(st); if (!lessonBreak(st)) advance(); };
  const handlers = {
    srs: stepSRS, words: stepWords, sentences: stepSentences,
    grammar: stepGrammar, speak: stepLines, dialogue: stepLines, quiz: stepQuiz, build: stepBuildGame,
    trace: stepTrace, typepy: stepPyGame, hsk: stepHsk, tone: stepTone, ltest: stepLevelTest, long: stepLong,
    cread: stepCornerRead, csay: stepCornerSay, cquiz: stepQuiz,
    ...(typeof MID_STEPS === 'object' ? MID_STEPS : {}),
  };
  handlers[st.kind](st, next);
  window.scrollTo(0, 0);
}

// 같은 소리를 n번 이어 듣기(복습 카드 ×N). 소리가 끝나면(speakBusy 꺼짐) 0.5초 쉬고 다음. 화면이 바뀌면 멈춘다.
let repTok = 0;
function speakRepeat(text, n) {
  const tok = ++repTok, here = viewToken;
  let left = Math.max(1, n | 0);
  const once = () => {
    if (tok !== repTok || here !== viewToken) return;
    speak(text); left--;
    if (!left) return;
    let started = false;
    const wait = setInterval(() => {
      if (tok !== repTok || here !== viewToken) { clearInterval(wait); return; }
      if (speakBusy) { started = true; return; }
      if (!started && !wait.t0) { wait.t0 = Date.now(); }
      if (started || Date.now() - (wait.t0 || 0) > 1500) { clearInterval(wait); setTimeout(once, 500); }
    }, 120);
  };
  once();
}
function stepSRS(st, next) {
  // 헷갈려요 → 그 카드를 이 레슨 끝에 다시 넣는다(2026-12-31 사용자 요청: 그냥 넘어가 버림). 다시 볼 때는 기록(상자)을 또 바꾸지 않고, 또 헷갈리면 최대 2번까지 다시
  const q = st.cards.map((c) => ({ c, again: 0 }));
  let i = 0, rep = 1;   // ×N 반복 듣기: 기본 1, 이 복습 카드 레슨 동안 유지
  // 진행 막대(2026-12-30 사용자 요청): 복습 퀴즈와 같은 .qz-prog 막대(지난 카드 먹색 · 지금 카드 인주색 · 오른쪽 N/M)
  const dotsHTML = () => `<div class="qz-prog" aria-label="${i + 1} / ${q.length}">${q.map((_, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join('')}<b>${i + 1}<small>/${q.length}</small></b></div>`;
  const repHTML = () => `<div class="rep-box"><button type="button" class="rep-btn" id="rep-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="반복 횟수">×${rep}</button>
    <div class="rep-menu" id="rep-menu" role="listbox" hidden>${[1, 2, 3, 4, 5].map((k) => `<button type="button" role="option" data-rep="${k}" class="${k === rep ? 'on' : ''}" aria-selected="${k === rep}">×${k}</button>`).join('')}</div></div>`;
  const show = () => {
    if (i >= q.length) return next();
    const c = q[i].c, again = q[i].again;
    app.innerHTML = frame(`
      ${dotsHTML()}
      <p class="hint">${again ? '🔁 아까 헷갈린 카드예요. 다시 떠올려 보세요.' : '뜻이 기억나는지 먼저 떠올려 보세요.'}</p>
      <div class="card big srs-card${c.t === 's' ? ' srs-sent' : ''}">
        ${c.t === 's' ? '<div class="muted small">문장 카드 · 뜻을 떠올리고 소리 내어 읽어 보세요</div>' : ''}
        <div class="hanzi">${esc(c.zh)}</div>
        <div id="ans" hidden><div class="py">${esc(c.py)}</div><div>${esc(c.ko)}</div></div>
      </div>
      <div class="row srs-row">${repHTML()}<button class="icon" id="srs-say" aria-label="듣기">🔊</button><button id="reveal">정답 보기</button>
        <button id="no" class="bad" hidden>헷갈려요</button>
        <button id="yes" class="good" hidden>알아요</button>
      </div>`);
    const reveal = document.getElementById('reveal');
    reveal.onclick = () => {   // 정답을 보면 🔊 옆(같은 줄)에 헷갈려요·알아요
      document.getElementById('ans').hidden = false;
      document.getElementById('no').hidden = false; document.getElementById('yes').hidden = false;
      reveal.hidden = true;
      speakRepeat(c.zh, 1);   // 정답을 보면 자동으로 한 번 들려준다(×N 은 🔊 를 누를 때만)
    };
    document.getElementById('srs-say').onclick = () => speakRepeat(c.zh, rep);
    const rb = document.getElementById('rep-btn'), rm = document.getElementById('rep-menu');
    const close = () => { rm.hidden = true; rb.setAttribute('aria-expanded', 'false'); rb.classList.remove('open'); document.removeEventListener('pointerdown', outside, true); };
    const outside = (e) => { if (!e.target.closest('.rep-box')) close(); };
    rb.onclick = () => { if (!rm.hidden) return close(); rm.hidden = false; rb.setAttribute('aria-expanded', 'true'); rb.classList.add('open'); document.addEventListener('pointerdown', outside, true); };
    rm.querySelectorAll('[data-rep]').forEach((b) => { b.onclick = () => {
      rep = +b.dataset.rep; rb.textContent = '×' + rep;
      rm.querySelectorAll('[data-rep]').forEach((x) => { const on = +x.dataset.rep === rep; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      close();
    }; });
    document.getElementById('yes').onclick = () => { repTok++; if (!again) grade(c, true); i++; show(); };
    document.getElementById('no').onclick = () => {
      repTok++; if (!again) grade(c, false);
      if (again < 2) { q.push({ c, again: again + 1 }); toast('이 카드는 잠시 뒤에 다시 나와요 🔁'); }
      i++; show();
    };
  };
  show();
}

// 복습 카드(배운 단어)가 비어 있는데 진도는 나가 있을 때(로그아웃·기기 교체 등), 끝낸 단어 일차의 단어로 다시 채운다
async function srsRebuild() {
  if (!curriculum || Object.keys(S.srs || {}).length || !(S.cursor > 0)) return 0;
  const due = addDays(todayStr(), 1);
  for (let c = 0; c < S.cursor; c++) {
    const d = c % DAYS_PER_WEEK; if (d > 1) continue;
    const w = await getJSON(weekPath(Math.floor(c / DAYS_PER_WEEK) + 1)); if (!w || !w.vocab) continue;
    const half = Math.ceil(w.vocab.length / 2);
    (d === 0 ? w.vocab.slice(0, half) : w.vocab.slice(half)).forEach((it) => { if (!S.srs[it.zh]) S.srs[it.zh] = { py: it.py, ko: it.ko, box: 1, due, wk: Math.floor(c / DAYS_PER_WEEK) + 1 }; });
  }
  save(); return Object.keys(S.srs).length;
}
function stepWords(st, next) {
  // 미리 보기(아직 진도가 안 된 주차)에서는 복습 카드에 단어를 등록하지 않는다
  if (!session.free || session.week <= weekOf(S.cursor)) {
    st.items.forEach((it) => {
      if (!S.srs[it.zh]) S.srs[it.zh] = { py: it.py, ko: it.ko, box: 0, due: addDays(todayStr(), 1), wk: session.week };
    });
    save();
  }
  app.innerHTML = frame(`
    <p class="hint">단어 카드를 터치하면 소리가 나와요. 🎤를 누르고 따라 말하면 성조와 발음을 확인해 줘요(녹음도 저장돼요).</p>
    <div class="grid" id="wgrid">${st.items.map((it) => `
      <div class="card wcard${(S.srs[it.zh] || {}).seen === todayStr() ? ' seen' : ''}" data-zh="${esc(it.zh)}" data-say="${esc(it.zh)}">
        <div class="hanzi wfit">${esc(it.zh)}</div>
        <div class="py wfit">${esc(it.py)}</div>
        <div class="wko wfit">${esc(it.ko)}</div>
        <button type="button" class="wc-mic" data-vc aria-label="말해 보기">🎤</button>
      </div>`).join('')}</div>
    <div class="row"><button id="next" class="primary" disabled>다 봤어요 →</button></div>`);
  // 병음·뜻이 한 줄을 넘으면 기본 크기의 80%까지만 줄이고, 그래도 길면 두 줄로 넘긴다(공간이 남아도 키우지 않는다)
  const fitAll = () => document.querySelectorAll('#wgrid .wfit').forEach((el) => {
    el.style.fontSize = ''; el.style.whiteSpace = '';
    const base = parseFloat(getComputedStyle(el).fontSize); let fs = base;
    while (el.scrollWidth > el.clientWidth + 1 && fs > base * 0.8) { fs -= 1; el.style.fontSize = fs + 'px'; }
    if (el.scrollWidth > el.clientWidth + 1) el.style.whiteSpace = 'normal';
  });
  fitAll(); setTimeout(fitAll, 150); window.addEventListener('resize', fitAll, { once: true });
  const gateBtn = document.getElementById('next');
  const gate = () => {   // 모든 단어를 눌러 색이 바뀌어야(=다 들어야) 다음 단계로 갈 수 있다
    const all = document.querySelectorAll('#wgrid .wcard'), n = document.querySelectorAll('#wgrid .wcard.seen').length;
    gateBtn.disabled = n < all.length; gateBtn.textContent = n < all.length ? `단어를 모두 들어 보세요 (${n}/${all.length})` : '다 봤어요 →';
  };
  gateBtn.onclick = next; gate();
  // 박스나 🔊를 누르면 연노랑으로: 살펴본 단어로 기록해 다음 복습(복습 퀴즈·복습 카드)에서 우선 나온다
  document.getElementById('wgrid').addEventListener('click', (e) => {   // 발음이 끝나기 전에는 다른 단어를 눌러도 반응하지 않는다(소리·색 모두)
    if (speakBusy && e.target.closest('.wcard') && !e.target.closest('[data-vc]')) { e.stopPropagation(); e.preventDefault(); return; }
  }, true);
  document.getElementById('wgrid').addEventListener('click', (e) => {
    const c = e.target.closest('.wcard'); if (!c) return;
    const vb = e.target.closest('[data-vc]');
    if (vb) {   // 🎤 말해 보기: 소리 재생(카드 누름)으로 번지지 않게
      e.stopPropagation();
      const it = st.items.find((x) => x.zh === c.dataset.zh); if (it) voiceCheck(vb, it, session.week);
      c.classList.add('seen'); gate(); return;
    }
    if (speakBusy || e.target.closest('[data-say]')) c.classList.add('speaking');
    c.classList.add('seen'); gate();
    const w = S.srs[c.dataset.zh];
    if (w && w.seen !== todayStr()) { w.seen = todayStr(); save(); }
  });
}

const RV_LABEL = { zh: '한자', py: '한어병음', ko: '한글' };
// 눌러서 보는 줄: base는 처음부터 보이고, hide에 든 항목은 버튼을 눌러야 보인다
function revealItemHTML(l, base, hide) {
  const cls = { zh: 'hanzi sm', py: 'py', ko: 'ko' };
  return `<div class="rv-base ${base === 'ko' ? 'ko big sm' : 'hanzi sm'}">${esc(l[base])}</div>` +
    hide.map((k) => `<button type="button" class="rv-btn" data-rv="${k}" aria-expanded="false">${RV_LABEL[k]}</button>
      <div class="rv-body ${cls[k]}" data-rvb="${k}" hidden>${esc(l[k])}</div>`).join('');
}
function revealLineHTML(l, o = {}) {
  const lw = o.week != null ? ` data-lw="${o.week}"` : '';
  return `<div class="line rv-line${l.sp ? '' : ' nosp'}" data-zh="${esc(l.zh)}"${lw}>
    ${l.sp ? `<b class="sp">${esc(l.sp)}</b>` : ''}
    <div>${revealItemHTML(l, o.base, o.hide)}</div>
    <div class="ctl">
      <button class="icon" data-say="${esc(l.zh)}" title="듣기">🔊</button>
      ${o.rec ? '<button class="icon rec" data-rec title="내 목소리 녹음">⏺ 녹음</button>' : ''}
    </div>
    <div class="mic-result"></div>
    ${o.rec ? '<div class="recs"></div>' : ''}
  </div>`;
}

// 한 화면에 항목 하나씩, 큰 글씨로 보여 주는 공통 도우미 (3·4일차)
// 대화문 연습: 이 화면의 모든 대사를 해야(박스 색이 바뀌어야) 다음으로 갈 수 있다.
// role 'say' = 🔊를 눌러 끝까지 듣기, 'mic' = 🎤 또는 ⏺ 녹음 버튼 누르기(A는 듣기, B는 말하기)
function pageGate(g, btn, label) {
  const lines = [...document.querySelectorAll('.paged .line[data-zh]')];
  if (!lines.length) return;
  const key = (l) => l.dataset.zh + '|' + (l.querySelector('.sp') ? l.querySelector('.sp').textContent : '');
  const role = (l) => g.role(l.dataset.zh, l.querySelector('.sp') ? l.querySelector('.sp').textContent.trim() : '');
  const refresh = () => {
    const n = lines.filter((l) => g.heard.has(key(l))).length;
    btn.disabled = n < lines.length;
    btn.textContent = n < lines.length ? `이 화면을 모두 해 보세요 (${n}/${lines.length})` : label;
  };
  lines.forEach((l) => { l.classList.toggle('heard', g.heard.has(key(l))); l.dataset.role = role(l); });
  refresh();
  // A 대사를 눌러 들었으면 이 화면의 나머지 대사(B, 3줄이면 다음 A까지)를 차례로 이어서 들려준다(2026-12-21: 예전에는 B 한 줄만)
  let chainCall = false;   // 지금 누름이 이어 듣기가 낸 것인지(사람이 B 줄만 누르면 그 줄만 읽는다)
  const chainNext = (l, chained) => {
    if (!g.chain) return;
    const sp = l.querySelector('.sp') ? l.querySelector('.sp').textContent.trim() : '';
    const first = !(l.previousElementSibling && l.previousElementSibling.matches('.line[data-zh]'));
    if (!chained && sp !== 'A' && !first) return;   // 화면 첫 줄은 누가 말하든 이어서 끝까지, 중간의 B 줄만 누르면 그 줄만
    const nx = l.nextElementSibling;
    if (nx && nx.matches('.line[data-zh]')) { const b = nx.querySelector('button[data-say]'); if (b) setTimeout(() => { if (!b.isConnected) return; chainCall = true; b.click(); }, 350); }
  };
  const mark = (l) => { g.heard.add(key(l)); l.classList.remove('speaking'); l.classList.add('heard'); refresh(); };
  document.querySelector('.paged').addEventListener('click', (e) => {
    const chained = chainCall; chainCall = false;
    const l = e.target.closest('.line[data-zh]'); if (!l) return;
    if (e.target.closest('[data-mic],[data-rec],[data-vc]')) { if (l.dataset.role === 'mic') mark(l); return; }
    if (speakBusy && (e.target.closest('[data-say]') || !e.target.closest('button, a, input'))) { e.stopPropagation(); e.preventDefault(); return; }
    let say = e.target.closest('[data-say]');
    if (!say) { if (e.target.closest('button, a, input, .mic-result, .recs')) return; const b = l.querySelector('[data-say]'); if (b) b.click(); return; }
    l.classList.add('speaking');
    const t0 = Date.now(), wait = setInterval(() => {
      if ((!speakBusy && Date.now() - t0 > 250) || Date.now() - t0 > 12000) { clearInterval(wait); l.classList.remove('speaking'); if (l.dataset.role === 'say') { mark(l); chainNext(l, chained); } }
    }, 150);
  }, true);
}
function pagedStep(pages, next, o) {
  let k = 0;
  const render = () => {
    stopRec();
    const last = k === pages.length - 1;
    app.innerHTML = frame(`${o.hint ? `<p class="hint">${o.hint}</p>` : ''}
      <div class="pg-count">${k + 1} / ${pages.length}</div>
      <div class="paged${o.cls ? ' ' + o.cls : ''}">${pages[k]}</div>
      <div class="row pg-nav"><button id="pg-prev" ${k ? '' : 'disabled'}>← 이전</button>
      <button id="next" class="primary">${last ? o.done : '다음 →'}</button></div>`);
    document.getElementById('pg-prev').onclick = () => { k--; render(); };
    const nb = document.getElementById('next');
    nb.onclick = () => { if (k < pages.length - 1) { k++; render(); } else next(); };
    if (o.after) o.after(k);
    if (o.gate) pageGate(o.gate, nb, last ? o.done : '다음 →');
    window.scrollTo(0, 0);
  };
  render();
}

function stepSentences(st, next) {
  // 핵심 문장도 복습 카드에 넣는다(t:'s' = 문장 카드, 단어 목록·단어 퀴즈에는 안 나옴). 미리 보기 주차는 넣지 않는다.
  if (!session.free || session.week <= weekOf(S.cursor)) {
    st.items.forEach((it) => { if (!S.srs[it.zh]) S.srs[it.zh] = { py: it.py, ko: it.ko, box: 0, due: addDays(todayStr(), 2), wk: session.week, t: 's' }; });
    save();
  }
  const page = (l) => `<div class="sx">
    <div class="sx-ko wfx">${esc(l.ko)}</div>
    <div class="sx-btns">
      <button type="button" class="sx-b sx-spk" data-say="${esc(l.zh)}" title="듣기" aria-label="듣기">🔊</button>
      <button type="button" class="sx-b" data-rv="zh" aria-expanded="false">한자</button>
      <button type="button" class="sx-b" data-rv="py" aria-expanded="false">한어병음</button>
    </div>
    <div class="sx-out" hidden>
      <div class="rv-body sx-zh wfx" data-rvb="zh" hidden>${esc(l.zh)}</div>
      <div class="rv-body sx-py wfx" data-rvb="py" hidden>${esc(l.py)}</div>
    </div>
  </div>`;
  pagedStep(st.items.map(page), next, {
    hint: "한글 뜻을 보고 중국어로 말해 본 뒤, '한자'·'한어병음' 버튼을 눌러 확인하세요. 🔊로 들어 볼 수 있어요.",
    done: '다 봤어요 →', cls: 'sx-paged', after: () => fitWfx(app),
  });
}
// 문장이 세 줄째에 한두 글자만 넘치면 글자를 조금 줄여 두 줄에 맞춘다
function fitWfx(root) {
  root.querySelectorAll('.wfx').forEach((el) => {
    if (!el.offsetParent) return;
    el.style.fontSize = '';
    const base = parseFloat(getComputedStyle(el).fontSize), lh = () => parseFloat(getComputedStyle(el).lineHeight) || base * 1.4;
    const lines = () => Math.round(el.scrollHeight / lh());
    if (lines() <= 2) return;
    let fs = base;
    while (lines() > 2 && fs > base * 0.8) { fs -= 0.5; el.style.fontSize = fs + 'px'; }
    if (lines() > 2) el.style.fontSize = '';
  });
}

// 주제 확장 코너 ① 듣고 읽기: 그룹별 목록을 🔊로 듣고 따라 읽는다
// 코너 페이지: 모든 줄의 🔊를 눌러 끝까지 들어야(박스 색이 바뀌어야) 다음으로 갈 수 있다.
// 소리가 나는 동안에는 다른 줄을 눌러도 반응하지 않는다. 줄(박스)을 눌러도 재생된다.
function listenGate(next, doneText) {
  const lines = [...document.querySelectorAll('.line[data-zh]')], btn = document.getElementById('next');
  if (!lines.length) { btn.onclick = next; return; }
  const refresh = () => { const n = lines.filter((l) => l.classList.contains('heard')).length; btn.disabled = n < lines.length; btn.textContent = n < lines.length ? `모두 듣고 나면 넘어갈 수 있어요 (${n}/${lines.length})` : doneText; };
  btn.onclick = next; refresh();
  const area = lines[0].parentElement.closest('.panel') || app;
  area.addEventListener('click', (e) => {
    const line = e.target.closest('.line[data-zh]'); if (!line) return;
    if (speakBusy) { e.stopPropagation(); e.preventDefault(); return; }
    const say = e.target.closest('[data-say]');
    if (!say) { if (e.target.closest('button, a, input')) return; const b = line.querySelector('[data-say]'); if (b) b.click(); return; }   // 박스 바깥을 누르면 대신 재생
    line.classList.add('speaking');
    const t0 = Date.now(), wait = setInterval(() => {   // 소리가 끝나면 박스 색 변경
      if (!speakBusy && Date.now() - t0 > 250 || Date.now() - t0 > 12000) { clearInterval(wait); line.classList.remove('speaking'); line.classList.add('heard'); refresh(); }
    }, 150);
  }, true);
}
function stepCornerRead(st, next) {
  const c = st.corner;
  app.innerHTML = frame(`
    <h2>${esc(c.title)}</h2>
    <p class="hint">${esc(c.intro)}<br>🔊를 눌러 듣고 소리 내어 따라 읽으세요.</p>
    ${c.groups.map((g) => `<h3 class="cgroup">${esc(g.name)}</h3>${g.items.map((l) => lineHTML(l)).join('')}`).join('')}
    <div class="row"><button id="next" class="primary" disabled>다 읽었어요 →</button></div>`);
  listenGate(next, '다 읽었어요 →');
}
// 주제 확장 코너 ② 말하기: 한글 뜻을 보고 말해 본 뒤 눌러서 확인
function stepCornerSay(st, next) {
  const c = st.corner;
  app.innerHTML = frame(`
    <h2>${esc(c.title)}</h2>
    <p class="hint">한국어 뜻을 보고 중국어로 먼저 말해 보세요. 그다음 '한자'·'한어병음' 버튼을 눌러 확인하고 🔊로 들어 보세요.</p>
    ${c.groups.map((g) => `<h3 class="cgroup">${esc(g.name)}</h3>${g.items.map((l) => revealLineHTML(l, { base: 'ko', hide: ['zh', 'py'] })).join('')}`).join('')}
    <div class="row"><button id="next" class="primary" disabled>다 해 봤어요 →</button></div>`);
  listenGate(next, '다 해 봤어요 →');
}

// 문법 설명: 한자는 색을 입혀 두드러지게, 단어가 둘 이상이면 줄을 바꿔 들여쓰기로 나열
const hlHan = (t) => esc(t).replace(/[\u4e00-\u9fff]+/g, '<b class="gh">$&</b>');
function grammarRuleHTML(rule) {
  // 문장 끝(. 。)에서 나누고, 「, 한자」 앞에서도 나눈다. 단 괄호 안의 쉼표(예: 「(回家去, 下楼来)」)에서는 나누지 않는다(2027-01-01)
  const cut = (x) => { const out = []; let d = 0, st = 0; for (let i = 0; i < x.length; i++) { const c = x[i]; if (c === '(' || c === '（') d++; else if ((c === ')' || c === '）') && d) d--; else if (c === ',' && !d && /^\s*[\u4e00-\u9fff]/.test(x.slice(i + 1))) { out.push(x.slice(st, i + 1)); st = i + 1; } } out.push(x.slice(st)); return out; };
  let lines = String(rule).split(/(?<=[.。])\s+/).flatMap(cut);
  lines = lines.map((x) => x.trim()).filter(Boolean);
  if (lines.length < 2) return `<p class="gr-rule">${hlHan(rule)}</p>`;
  return `<div class="gr-rule gr-list">${lines.map((x) => `<div class="gr-li">${hlHan(x)}</div>`).join('')}</div>`;
}
function stepGrammar(st, next) {
  const touched = new Set();   // 터치해 본 예문 ('쪽-번호')
  pagedStep(st.items.map((g) => `
    <div class="grammar">
      <h3>${hlHan(g.title)}</h3>
      ${grammarRuleHTML(g.rule)}
      ${g.examples.map((e) => `<div class="sx gr-ex">
        <div class="sx-ko sx-hz wfx" data-say="${esc(e.zh)}">${esc(e.zh)}</div>
        <div class="sx-btns">
          <button type="button" class="sx-b sx-spk" data-say="${esc(e.zh)}" title="듣기" aria-label="듣기">🔊</button>
          <button type="button" class="sx-b" data-rv="ko" aria-expanded="false">한글</button>
          <button type="button" class="sx-b" data-rv="py" aria-expanded="false">한어병음</button>
        </div>
        <div class="sx-out" hidden>
          <div class="rv-body sx-kot wfx" data-rvb="ko" hidden>${esc(e.ko)}</div>
          <div class="rv-body sx-py wfx" data-rvb="py" hidden>${esc(e.py)}</div>
        </div></div>`).join('<div class="gr-sep" role="separator"></div>')}
    </div>`), next, { done: '다 봤어요 →', cls: 'sx-paged', after: (pg) => {
      fitWfx(app);
      const exs = [...document.querySelectorAll('.paged .gr-ex')], nb = document.getElementById('next');
      const label = nb.textContent;
      const refresh = () => {
        const n = exs.filter((_, i) => touched.has(pg + '-' + i)).length;
        nb.disabled = n < exs.length;
        nb.textContent = n < exs.length ? `예문을 모두 눌러 보세요 (${n}/${exs.length})` : label;
      };
      exs.forEach((e, i) => {
        e.classList.toggle('seen', touched.has(pg + '-' + i));
        e.addEventListener('click', () => { touched.add(pg + '-' + i); e.classList.add('seen'); refresh(); });
      });
      refresh();
    } });
}

function lineHTML(l, o = {}) {
  const lw = o.week != null ? ` data-lw="${o.week}"` : '';
  return `<div class="line${l.sp ? '' : ' nosp'}" data-zh="${esc(l.zh)}"${lw}>
    ${l.sp ? `<b class="sp">${esc(l.sp)}</b>` : ''}
    <div><div class="hanzi sm">${esc(l.zh)}</div><div class="py">${esc(l.py)}</div><div class="ko">${esc(l.ko)}</div></div>
    <div class="ctl">
      <button class="icon" data-say="${esc(l.zh)}" title="듣기">🔊</button>
      ${o.mic ? '<button class="icon" data-mic title="음성 인식으로 확인">🎤</button>' : ''}
      ${o.rec ? '<button class="icon rec" data-rec title="내 목소리 녹음">⏺ 녹음</button>' : ''}
    </div>
    <div class="mic-result"></div>
    ${o.rec ? '<div class="recs"></div>' : ''}
  </div>`;
}

// 따라 말하기: 핵심 문장과 같은 3단 구성(뜻 / 한자·병음 버튼 / 결과), 🔊·🎤·⏺는 맨 아래
function speakLineHTML(l, week) {
  return `<div class="line sxl" data-zh="${esc(l.zh)}" data-lw="${week}"${l.sp ? ` data-sp="${esc(l.sp)}"` : ''}><div class="sx">
    <div class="sx-ko wfx">${esc(l.ko)}</div>
    <div class="sx-btns">
      <button type="button" class="sx-b" data-rv="zh" aria-expanded="false">한자</button>
      <button type="button" class="sx-b" data-rv="py" aria-expanded="false">한어병음</button>
    </div>
    <div class="sx-out" hidden>
      <div class="rv-body sx-zh wfx" data-rvb="zh" hidden>${esc(l.zh)}</div>
      <div class="rv-body sx-py wfx" data-rvb="py" hidden>${esc(l.py)}</div>
    </div>
    <div class="sx-btns sx-bottom">
      <button type="button" class="sx-b sx-spk" data-say="${esc(l.zh)}" title="듣기" aria-label="듣기">🔊</button>
      <button type="button" class="sx-b sx-spk" data-vc title="말해 보기: 성조·발음 확인(녹음도 저장)" aria-label="말해 보기">🎤</button>
      <button type="button" class="sx-b sx-rec" data-rec title="내 목소리 녹음">⏺ 녹음</button>
    </div>
    <div class="mic-result"></div><div class="recs"></div>
  </div></div>`;
}

// 대화문 듣기: 문법 포인트와 같은 형식(문장 박스 / 연결 버튼 / 결과 박스). A를 들으면 이어서 B가 나온다.
function dlgLineHTML(l, week) {
  return `<div class="line dgl ${l.sp === 'B' ? 'dg-b' : 'dg-a'}" data-zh="${esc(l.zh)}" data-lw="${week}"><div class="sx">
    <div class="sx-ko sx-hz dg-box wfx" data-say="${esc(l.zh)}">${l.sp ? `<b class="sp">${esc(l.sp)}</b>` : ''}<span>${esc(l.zh)}</span></div>
    <div class="sx-btns">
      <button type="button" class="sx-b sx-spk" data-say="${esc(l.zh)}" title="듣기" aria-label="듣기">🔊</button>
      <button type="button" class="sx-b" data-rv="ko" aria-expanded="false">한글</button>
      <button type="button" class="sx-b" data-rv="py" aria-expanded="false">한어병음</button>
    </div>
    <div class="sx-out" hidden>
      <div class="rv-body sx-kot wfx" data-rvb="ko" hidden>${esc(l.ko)}</div>
      <div class="rv-body sx-py wfx" data-rvb="py" hidden>${esc(l.py)}</div>
    </div></div></div>`;
}
function stepLines(st, next) {
  const mic = st.kind === 'speak';
  const hint = st.roleplay
    ? ''
    : mic ? '🔊로 듣고 🎤로 따라 말해 보세요. ⏺ 녹음으로 내 목소리를 남길 수 있습니다. (음성 인식은 Chrome 권장)' : '🔊로 들으며 대화 흐름을 익히세요. 모르는 줄은 \'한어병음\'·\'한글\' 버튼으로 확인하세요.';
  // 롤플레이(가리고 말하기): 내 역할(처음 B) 대사는 뜻만 보이고 한자·병음은 가린 채 🎤로 말한다. 상대 대사는 보이며 🔊로 듣는다. 위 버튼으로 역할을 바꾼다.
  const me = st.roleplay ? (st.me || 'B') : '';
  const html = (l) => st.roleplay && l.sp && l.sp !== me ? dlgLineHTML(l, session.week)
    : mic ? speakLineHTML(l, session.week)
    : st.kind === 'dialogue' ? dlgLineHTML(l, session.week)
    : revealLineHTML(l, { week: session.week, base: 'zh', hide: ['py', 'ko'] });
  // 대화문(듣기·롤플레이)은 두 줄씩 한 화면에, 문장 따라 말하기는 한 줄씩.
  // 대화문 듣기·롤플레이는 주차 데이터의 dialoguePages(문맥 단위로 2~3줄씩 묶은 줄 수)가 있으면 그대로 나눈다.
  const pair = st.kind === 'dialogue' || st.roleplay;
  const pages = [];
  const sizes = Array.isArray(st.pages) && st.pages.reduce((a, n) => a + n, 0) === st.lines.length ? st.pages : null;
  if (sizes) {
    // 2026-12-23: 화면이 B(대답)로 시작하면 앞 화면의 A(물음)와 떨어진 것 → 그 B 를 앞 화면으로 옮겨 화면마다 A 로 시작하게.
    const cut = []; let i = 0; sizes.forEach((n) => { cut.push(i); i += n; });
    const spOf = (j) => (st.lines[j] && st.lines[j].sp) || '';
    for (let c = 1; c < cut.length; c++) if (spOf(cut[c]) && spOf(cut[c]) !== 'A' && spOf(cut[c] - 1) === 'A' && cut[c] + 1 < (cut[c + 1] ?? st.lines.length)) cut[c]++;
    if (cut.length > 1 && st.lines.length - cut[cut.length - 1] === 1 && sizes[sizes.length - 1] > 1) cut.pop();   // 옮기고 나서 마지막 화면이 한 줄만 남으면 앞 화면에 붙임
    cut.forEach((a, c) => pages.push(st.lines.slice(a, cut[c + 1] ?? st.lines.length).map(html).join('')));
  }
  else for (let i = 0; i < st.lines.length; i += pair ? 2 : 1) pages.push(st.lines.slice(i, i + (pair ? 2 : 1)).map(html).join(''));
  const heard = new Set();   // 이 단계에서 이미 해 본 대사(이전 화면으로 돌아가도 유지)
  const role = (zh, sp) => (!mic ? 'say' : st.roleplay ? (sp && sp !== me ? 'say' : 'mic') : sp === 'A' ? 'say' : 'mic');   // 듣기 연습은 전부 🔊, 말하기 연습은 A=🔊·B(또는 화자 표시 없음)=🎤/녹음, 롤플레이는 상대=🔊·나=🎤
  const dlg = st.kind === 'dialogue';
  const rpHint = `<b>나는 ${me}역</b> · 내 대사는 한자를 가렸어요. 뜻을 보고 중국어로 말한 뒤(🎤) 「한자」로 확인하세요. 상대(${me === 'B' ? 'A' : 'B'}) 대사는 🔊로 들어요. <button type="button" class="sx-b rp-swap" data-rpswap>역할 바꾸기 → ${me === 'B' ? 'A' : 'B'}역</button>`;
  pagedStep(pages, next, { hint: dlg ? '🔊나 문장 박스를 누르면 소리가 나고, 첫 줄이나 A 대사를 들으면 이 화면의 나머지 대사가 이어서 나와요. 모르는 줄은 \'한글\'·\'한어병음\' 버튼으로 확인하세요.' : st.roleplay ? rpHint : hint, done: '마쳤어요 →', after: mic ? () => {
    hydrateRecs(); fitWfx(app);
    const sw = app.querySelector('[data-rpswap]'); if (sw) sw.onclick = () => { st.me = me === 'B' ? 'A' : 'B'; stepLines(st, next); };
  } : dlg ? () => fitWfx(app) : null, cls: dlg ? 'sx-paged' : (pair ? 'two' : (mic ? 'sx-paged' : '')), gate: { heard, role, chain: dlg } });
}

// 문제·보기 프레임이 화면 안에 통째로 들어오도록 스크롤 (프레임이 화면보다 크면 위쪽에 맞춤)
function fitFrame(el) {
  if (!el) return;
  const run = () => {
    const r = el.getBoundingClientRect(), vh = window.innerHeight;
    const want = r.height <= vh - 16 ? (r.top + r.bottom) / 2 - vh / 2 : r.top - 8;
    if (Math.abs(want) > 4) window.scrollBy(0, want);
  };
  [0, 120, 450].forEach((ms) => setTimeout(run, ms));
}

/* ============ HSK 모의 문제 (questions/hsk*.json 에서 랜덤 출제) ============ */
const hskKey = (i) => String((curriculum.stages[i] || {}).hsk || '').toLowerCase().replace(/\s+/g, '').replace('~', '-');
const hskBank = (i) => (window.CN_QUESTIONS || {})[hskKey(i)] || null;
async function hskLoad(i) {
  const key = hskKey(i), b = hskBank(i), base = b ? b.questions : [];
  try {               // GitHub에 올린 최신 문제 은행을 먼저 시도 (파일로 열었거나 인터넷이 없으면 건너뜀)
    const r = await fetch(`questions/${key}.json?v=${Math.floor(Date.now() / 600000)}`, { cache: 'no-cache' });
    if (r.ok) {
      const j = await r.json();
      if (j && Array.isArray(j.questions) && j.questions.length) {   // 앱에 들어 있는 문제와 id 기준으로 합친다(GitHub 파일이 예전 것이어도 새 문제가 사라지지 않게)
        const m = new Map(base.map((q) => [q.id, q])); j.questions.forEach((q) => m.set(q.id, q));
        return [...m.values()];
      }
    }
  } catch (e) { /* 예비 문제 사용 */ }
  return base;
}
// 듣기용 글: 대화의 'A：' 'B：' 표시는 읽지 않고 줄 사이에 쉼표 간격을 둔다
// HSK 듣기·대화 음원(2026-12-26, scripts/tts_hsk.py): 대화는 A 여성·B 남성. 없으면 speak 가 ZH_IDS → 기기 음성으로 넘어간다.
const hskFile = (q) => (q.id && /^[\w-]+$/.test(q.id) ? 'audio/zh/h/' + q.id + '.mp3' : '');
const hskSayText = (q) => String(q.zh || '').split('\n').map((l) => l.replace(/^[A-Za-z][：:]\s*/, '')).join('。 ');
const hskCount = (week) => (week >= 6 ? 10 : 5);   // 1~5주차는 5문제, 6주차부터 10문제(듣기·대화·읽기·대답·배열·문법·빈칸·뜻 고르기 골고루)
function hskPick(all, week, n) {
  // 이번 주차 문제를 중심으로(약 60%), 바로 앞 1~2주차(20%), 그 이전(20%) 순으로 뽑는다. 부족하면 이번 주차 → 최근 → 이전 순으로 채운다.
  const pool = all.filter((q) => (q.w || 1) <= week && Array.isArray(q.opts) && q.opts.length >= 2);
  let seen = []; try { seen = JSON.parse(localStorage.getItem('cn-hsk-seen')) || []; } catch (e) { /* 무시 */ }
  const tier = (list) => {   // 안 푼 문제를 먼저, 유형이 골고루 섞이도록 유형별로 번갈아
    const byType = {}; shuffle(list.filter((q) => !seen.includes(q.id))).concat(shuffle(list.filter((q) => seen.includes(q.id)))).forEach((q) => { (byType[q.type] = byType[q.type] || []).push(q); });
    const types = shuffle(Object.keys(byType)), out = [];
    while (types.some((t) => byType[t].length)) types.forEach((t) => { if (byType[t].length) out.push(byType[t].shift()); });
    return out;
  };
  const A = tier(pool.filter((q) => (q.w || 1) === week)), B = tier(pool.filter((q) => (q.w || 1) >= week - 2 && (q.w || 1) < week)), C = tier(pool.filter((q) => (q.w || 1) < week - 2));
  const quota = [Math.ceil(n * 0.6), Math.round(n * 0.2), n - Math.ceil(n * 0.6) - Math.round(n * 0.2)];
  const picked = [];
  [[A, quota[0]], [B, quota[1]], [C, quota[2]]].forEach(([l, k]) => picked.push(...l.splice(0, k)));
  [A, B, C].forEach((l) => { while (picked.length < n && l.length) picked.push(l.shift()); });
  if (n >= 8) {   // 유형이 빠지지 않게: 뽑힌 문제에 없는 유형이 있으면, 같은 유형이 둘 이상인 문제 하나와 바꾼다
    const types = [...new Set(pool.map((q) => q.type))], cnt = (t) => picked.filter((q) => q.type === t).length;
    types.forEach((t) => {
      if (cnt(t)) return;
      const cand = shuffle(pool.filter((q) => q.type === t && !picked.includes(q))).sort((a, b) => (b.w || 1) - (a.w || 1))[0];
      const out = picked.map((q, k) => ({ q, k })).reverse().find((x) => cnt(x.q.type) > 1);
      if (cand && out) picked[out.k] = cand;
    });
  }
  try { localStorage.setItem('cn-hsk-seen', JSON.stringify(seen.concat(picked.map((q) => q.id)).slice(-300))); } catch (e) { /* 무시 */ }
  return shuffle(picked);
}
async function stepHsk(st, next) {
  const tk = viewToken;
  app.innerHTML = frame('<p class="muted hsk-loading">문제를 불러오는 중…</p>');
  const lv = levelIdxOfWeek(session.week);
  let all = await hskLoad(lv);
  // 레벨 첫 주차처럼 문제가 적으면(15개 미만) 앞 레벨 문제도 복습으로 섞는다
  if (lv > 0 && all.filter((q) => (q.w || 1) <= session.week).length < 15) all = all.concat(await hskLoad(lv - 1));
  if (tk !== viewToken) return;
  const qs = hskPick(all, session.week, hskCount(session.week)).map((q) => ({ q, opts: shuffle(q.opts.map((t, k) => ({ t, ok: k === 0 }))), wrong: new Set(), solved: false, first: null }));
  if (!qs.length) { markDone(st); return next(); }
  // 문제 유형별 기본 풀이 시간(초) → 전체 제한 시간. 시간은 이 코너에 들어온 뒤 마지막 문제까지 풀고 끝낼 때까지 계속 흐른다.
  const HK_T = { listen: 20, dialog: 30, read: 35, reply: 20, order: 30, error: 30, cloze: 25, match: 20 };
  const limit = qs.reduce((a2, x) => a2 + (HK_T[x.q.type] || 25), 0);
  let i = 0, t0 = Date.now(), frozen = null, timer = 0;
  const here = viewToken, N = qs.length;
  const el_s = () => ((frozen != null ? frozen : Date.now()) - t0) / 1000;
  const paint = () => {
    const el = document.getElementById('hk-clk'); if (!el || here !== viewToken) { clearInterval(timer); return; }
    const t = el_s(), over = t > limit;
    el.classList.toggle('over', over); el.classList.toggle('warn', !over && t > limit * 0.8);
    document.getElementById('hk-clk-i').style.width = Math.min(100, (t / limit) * 100) + '%';
    document.getElementById('hk-clk-t').textContent = `⏱ ${grFmt(t)} / ${grFmt(limit)}${over ? ' · 시간 초과' : ''}`;
  };
  const startTimer = () => { clearInterval(timer); paint(); timer = setInterval(paint, 250); };
  // 단어 배열(order): 데이터의 words 가 정답 순서로 적혀 있는 문제가 많아(2026-12-30 확인 29/36) 화면에 낼 때 섞는다.
  // 문제마다 한 번만 섞어 x._w 에 두고(다시 그려도 같은 순서), 섞은 순서가 정답 문장과 같으면 다시 섞는다.
  const hskOrderWords = (x) => {
    if (x._w) return x._w;
    const w = [...(x.q.words || [])], ans = String((x.q.opts || [])[0] || '').replace(/[。？！?!.，,\s]/g, '');
    for (let t = 0; t < 20; t++) {
      for (let k = w.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [w[k], w[j]] = [w[j], w[k]]; }
      if (w.length < 2 || w.join('') !== ans) break;
    }
    return (x._w = w);
  };
  const show = () => {
    const x = qs[i], { q, opts } = x;
    window.__hskQ = q;   // (테스트·점검용)
    const say = hskSayText(q), hf = hskFile(q), cap = (y) => `<div class="hsk-ask">${esc(y)}</div>`, lines = (t) => esc(t).replace(/\n/g, '<br>');
    const prompt = q.type === 'listen'
      ? `<p class="hint">🔊를 눌러 듣고, 알맞은 뜻을 고르세요.</p><button class="icon big-say" data-say="${esc(say)}" data-file="${hf}">🔊 다시 듣기</button>`
      : q.type === 'dialog'
        ? `<p class="hint">🔊 대화를 듣고 질문에 답하세요.</p><button class="icon big-say" data-say="${esc(say)}" data-file="${hf}">🔊 다시 듣기</button>${cap(q.q)}`
        : q.type === 'read'
          ? `<p class="hint">글을 읽고 질문에 답하세요.</p><div class="hanzi hsk-pass">${lines(q.zh)}</div>${cap(q.q)}`
          : q.type === 'reply'
            ? `<p class="hint">알맞은 대답을 고르세요.</p><div class="hanzi hsk-pass hsk-one">${lines(q.zh)}</div><div class="py">${esc(q.py || '')}</div>`
            : q.type === 'order'
              ? `<p class="hint">단어를 알맞게 배열한 문장을 고르세요.</p><div class="hsk-words">${hskOrderWords(x).map((w2) => `<span>${esc(w2)}</span>`).join('')}</div>${q.ko ? `<div class="ko">${esc(q.ko)}</div>` : ''}`
              : q.type === 'error'
                ? `<p class="hint">문법에 맞는 문장을 고르세요.</p><div class="ko big">${esc(q.ko)}</div>`
                : q.type === 'cloze'
                  ? `<p class="hint">빈칸에 알맞은 말을 고르세요.</p><div class="hanzi">${esc(q.zh)}</div><div class="py">${esc(q.py || '')}</div>`
                  : `<p class="hint">뜻에 맞는 중국어 문장을 고르세요.</p><div class="ko big">${esc(q.ko)}</div>`;
    const dots = qs.map((y, k) => `<i class="${k === i ? 'cur' : ''}${y.solved ? ' ok' : ''}"></i>`).join('');
    const last = i === N - 1;
    app.innerHTML = frame(`<div class="ko-clock hk-clock" id="hk-clk"><i id="hk-clk-i"></i><span id="hk-clk-t"></span></div>
      <p class="hint">HSK 모의 문제 ${i + 1} / ${N} <span class="hk-dots">${dots}</span></p>
      <div class="qframe"><div class="card big hsk-q">${prompt}</div>
      <div class="opts hsk-opts">${opts.map((o, k) => `<button class="opt${['listen', 'dialog', 'read'].includes(q.type) ? (o.t.length > 9 ? ' long' : '') : (o.t.length > 7 ? ' zh long' : ' zh')}" data-k="${k}">${esc(o.t)}</button>`).join('')}</div></div>
      <div class="hk-nav"><button type="button" id="hk-prev" ${i === 0 ? 'disabled' : ''}>← 이전</button><button type="button" id="hk-next" class="${x.solved ? 'ready' : ''}">${last ? '마치기' : '다음 →'}</button></div>`);
    startTimer();
    const reveal = () => {
      const box = document.querySelector('.hsk-q');
      if (q.type === 'listen' || q.type === 'dialog') box.insertAdjacentHTML('beforeend', `<div class="hanzi sm">${esc(q.zh).replace(/\n/g, '<br>')}</div><div class="py">${esc(q.py || '').replace(/\n/g, '<br>')}</div>`);
      if (q.type === 'read') box.insertAdjacentHTML('beforeend', `<div class="py">${esc(q.py || '')}</div>`);
    };
    const btns = [...document.querySelectorAll('.hsk-opts .opt')];
    btns.forEach((b, k) => {   // 이미 푼 문제로 돌아오면 상태를 그대로 보여 준다
      if (x.wrong.has(k)) { b.disabled = true; b.classList.add('wrong'); }
      if (x.solved) { b.disabled = true; if (opts[k].ok) b.classList.add('right'); }
    });
    if (x.solved) reveal();
    if (!x.solved && (q.type === 'listen' || q.type === 'dialog')) setTimeout(() => { if (here === viewToken && qs[i] === x) speak(hskSayText(q), '', hskFile(q)); }, 250);
    btns.forEach((b) => {
      b.onclick = () => {
        const k = +b.dataset.k, ok = opts[k].ok;
        if (x.first == null) x.first = ok;
        if (!ok) { x.wrong.add(k); b.disabled = true; b.classList.add('wrong'); toast('다시 선택해 주세요!', 'bad'); return; }
        x.solved = true; btns.forEach((y) => { y.disabled = true; }); b.classList.add('right'); toast('정답입니다!', 'good');
        reveal(); document.getElementById('hk-next').classList.add('ready');
        document.querySelectorAll('.hk-dots i')[i].classList.add('ok');
      };
    });
    document.getElementById('hk-prev').onclick = () => { if (i > 0) { i--; show(); window.scrollTo(0, 0); } };
    document.getElementById('hk-next').onclick = () => { if (!last) { i++; show(); window.scrollTo(0, 0); } else tryFinish(); };
  };
  const tryFinish = async () => {
    const left = qs.filter((y) => !y.solved).length;
    if (!left) return finish();
    const go = await askConfirm(`아직 풀지 않은 문제가 ${left}개 있어요. 이대로 마칠까요?\n(풀지 않은 문제가 있으면 시간 기록은 올라가지 않아요.)`, { ok: '그냥 마치기', no: '계속 풀기' });
    if (go) return finish();
    i = qs.findIndex((y) => !y.solved); show(); window.scrollTo(0, 0);
  };
  const finish = async () => {
    if (here !== viewToken) return;
    frozen = Date.now(); clearInterval(timer);   // 마지막 문제까지 풀고 빠져나올 때 시간이 멈춘다
    const secs = Math.round(el_s()), score = qs.filter((y) => y.first).length, pct = Math.round((score / N) * 100), complete = qs.every((y) => y.solved);
    session.hskScore = pct; markDone(st);
    const rec = grState('hsk');
    app.innerHTML = frame(`<div class="center"><h2>HSK 모의 문제 ${score} / ${N} (${pct}점)</h2>
      <p class="muted">${pct >= 80 ? '훌륭해요! 👏' : '틀린 문제는 해당 주차 문장과 단어를 다시 복습해 보세요.'}</p>
      <div class="pg-rank hk-rank" id="hk-rank"><p class="pg-sm">⏱ 걸린 시간 <b>${grFmt(secs)}</b> (기준 ${grFmt(limit)})${complete ? ' · 기록을 집계하는 중…' : ' · 풀지 않은 문제가 있어 이번 기록은 올라가지 않아요.'}</p></div>
      <button id="nx" class="primary">계속 →</button></div>`);
    document.getElementById('nx').onclick = next;
    if (!complete) return;
    rec.t.push(secs); if (rec.t.length > 50) rec.t.shift(); save();   // 몇 번을 풀어도 매번 기록한다
    const r = await grSubmit('hsk', secs), box = document.getElementById('hk-rank'); if (!box) return;
    const tries = rec.t.map((v, k) => `${k + 1}회 ${grFmt(v)}`).join(' · ');
    box.innerHTML = `<div class="pg-res"><div><small>내 기록</small><b>${grFmt(secs)}</b></div>${r ? `<div><small>평균</small><b>${grFmt(r.avg)}</b></div><div><small>최고</small><b>${grFmt(r.best)}</b></div><div><small>내 순위</small><b>${r.rank}위<small>/${r.total}명</small></b></div>` : ''}</div>
      <p class="pg-sm">내 시도별 기록: ${tries}</p>${r ? '' : '<p class="pg-sm muted">로그인하고 인터넷에 연결되면 평균·최고·순위를 볼 수 있어요.</p>'}`;
  };
  show();
}

// 보기 글자: 기본 크기는 모두 같게, 한 줄에 안 들어가는 보기만 한 줄에 맞게 줄인다 (화면 폭마다 다시 계산)
function fitOptLines(box) {
  if (!box) return;
  const run = () => {
    const bs = [...box.querySelectorAll('.opt')];
    bs.forEach((b) => { b.style.removeProperty('font-size'); b.style.whiteSpace = 'nowrap'; });
    bs.forEach((b) => {
      const cs = getComputedStyle(b), room = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const need = b.scrollWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (room > 0 && need > room) {   // 기본 크기의 80%까지만 줄이고, 그래도 길면 두 줄로
        const base = parseFloat(cs.fontSize), fs = base * room / need - 0.5;
        b.style.setProperty('font-size', Math.max(base * 0.8, fs) + 'px', 'important');
        if (fs < base * 0.8) b.style.whiteSpace = 'normal';
      }
    });
  };
  run();
  if (!window.__fitOptRz) { window.__fitOptRz = true; window.addEventListener('resize', () => run_all()); }
  function run_all() { const bx = document.querySelector('.qz-opts'); if (bx) fitOptLines(bx); }
}

function stepQuiz(st, next) {
  const qs = st.items.map((it, k) => {
    const mode = k % 2 === 0 ? 'zh2ko' : 'ko2zh';
    const others = shuffle(st.pool.filter((p) => p.zh !== it.zh && p.ko !== it.ko)).slice(0, 3);
    return { it, mode, opts: shuffle([it, ...others]) };
  });
  let i = 0, score = 0;

  const show = () => {
    if (i >= qs.length) return result();
    const q = qs[i];
    const prompt = q.mode === 'zh2ko'
      ? `<div class="hanzi">${esc(q.it.zh)}</div><button class="icon" data-say="${esc(q.it.zh)}">🔊</button>`
      : `<div class="ko big">${esc(q.it.ko)}</div>`;
    // 2026-12-26 디자인: 문제는 먹색 판(번호·도장), 보기는 한지 카드(甲乙丙丁) — 문제와 보기가 한눈에 구분되게
    const prog = `<div class="qz-prog" aria-label="${i + 1} / ${qs.length}">${qs.map((_, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join('')}<b>${i + 1}<small>/${qs.length}</small></b></div>`;
    app.innerHTML = frame(`
      ${prog}
      <div class="qframe"><div class="card big qz-card"><span class="qz-no">第 ${i + 1} 题</span><span class="qz-tag">${q.mode === 'zh2ko' ? '뜻 고르기' : '중국어 고르기'}</span><span class="qz-seal">考</span>${prompt}</div>
      <div class="opts qz-opts ${q.mode === 'zh2ko' ? 'qz-ko' : 'qz-zh'}">${q.opts.map((o, k) =>
        `<button class="opt${q.mode === 'zh2ko' ? '' : ' zh'}" data-k="${k}">${esc(q.mode === 'zh2ko' ? o.ko : o.zh)}</button>`).join('')}</div></div>
      `);
    fitOptLines(app.querySelector('.qz-opts'));
    { const kb = app.querySelector('.qz-card .ko.big');   // 문제판 한글 뜻: 한 줄에 맞게 80%까지 줄이고, 그래도 길면 두 줄
      if (kb) { kb.style.whiteSpace = 'nowrap'; const room = kb.clientWidth, need = kb.scrollWidth;
        if (room > 0 && need > room) { const base = parseFloat(getComputedStyle(kb).fontSize), fs = base * room / need - 0.5;
          kb.style.fontSize = Math.max(base * 0.8, fs) + 'px'; if (fs < base * 0.8) kb.style.whiteSpace = 'normal'; } } }
    fitFrame(document.querySelector('.qframe'));
    const tk = viewToken;
    let firstTry = true;
    document.querySelectorAll('.opt').forEach((b) => {
      b.onclick = () => {
        const ok = q.opts[+b.dataset.k].zh === q.it.zh;
        if (firstTry) { firstTry = false; if (ok) score++; grade(q.it, ok); }
        if (!ok) {                       // 틀리면 그 보기만 막고 다시 고르게 한다
          b.disabled = true; b.classList.add('wrong');
          toast('다시 선택해 주세요!', 'bad');
          return;
        }
        document.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
        b.classList.add('right');
        toast('정답입니다!', 'good');
        setTimeout(() => { if (tk === viewToken) { i++; show(); } }, window.QUIZ_DELAY ?? 800);
      };
    });
  };

  const result = () => {
    const pct = Math.round((score / qs.length) * 100);
    if (st.isCheck) session.checkScore = pct;
    markDone(st);
    const msg = pct >= 80 ? '훌륭해요! 👏' : '틀린 단어는 다음 학습 때 복습 카드로 다시 나옵니다.';
    app.innerHTML = frame(`<div class="center"><div class="resultpanda">${pandaFace(moodOf(score, qs.length))}</div><h2>${score} / ${qs.length} (${pct}점)</h2>
      <p class="muted">${msg}</p><button id="nx" class="primary">계속 →</button></div>`);
    document.getElementById('nx').onclick = next;
  };
  show();
}

/* ============ 성조 듣기 (1·2일차 「더 하기」): 소리를 듣고 성조 짝을 고른다 ============ */
// 병음 표기의 성조(1~4)를 글자 수만큼 읽는다. 경성이 섞여 글자 수와 표기 수가 다르면 null(문제에서 뺌).
function tonesOf(it) {
  const n = (it.zh.match(/[\u4e00-\u9fff]/g) || []).length, out = [];
  for (const ch of it.py.normalize('NFC')) { const g = TONE_GROUPS.find((x) => x.includes(ch)); if (g) out.push(g.indexOf(ch) + 1); }
  return n >= 1 && n <= 4 && out.length === n ? out : null;
}
const TONE_SIGN = ['', '—', '／', '∨', '＼'];   // 높게 평평 · 올라감 · 내렸다 올라감 · 내려감
const toneLabel = (t) => t.map((x) => `<span class="tn t${x}"><b>${TONE_SIGN[x]}</b>${x}성</span>`).join('');
function toneNote(it, t) {   // 표기와 실제 발음이 다른 경우 안내
  const notes = [];
  for (let k = 0; k + 1 < t.length; k++) if (t[k] === 3 && t[k + 1] === 3) notes.push('3성이 이어지면 앞 글자는 2성처럼 읽어요');
  if (/不/.test(it.zh) && /bù/.test(it.py.normalize('NFC'))) { const k = [...it.zh].indexOf('不'); if (t[k + 1] === 4) notes.push('不 뒤에 4성이 오면 bú(2성)로 읽어요'); }
  if (/一/.test(it.zh) && t.length > 1) notes.push('一는 뒤 글자 성조에 따라 yí·yì로 바뀌어요');
  return [...new Set(notes)].join(' · ');
}
function stepTone(st, next) {
  const items = shuffle(st.items.filter(tonesOf)).slice(0, 8);
  if (items.length < 3) return next();
  const rnd = (n) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 4));
  const qs = items.map((it) => {
    const t = tonesOf(it), key = t.join(''), opts = [t];
    for (let g = 0; opts.length < 4 && g < 60; g++) {
      const o = g < 20 ? t.map((x, k) => (k === g % t.length ? 1 + ((x + g) % 4) : x)) : rnd(t.length);   // 먼저 한 글자만 다른 짝
      if (!opts.some((p) => p.join('') === o.join(''))) opts.push(o);
    }
    return { it, t, key, opts: shuffle(opts) };
  });
  let i = 0, score = 0;
  const show = () => {
    if (i >= qs.length) return result();
    const q = qs[i], tk = viewToken;
    app.innerHTML = frame(`
      <p class="hint">${i + 1} / ${qs.length} · 소리를 듣고 성조를 고르세요. (병음에 적힌 성조 기준)</p>
      <div class="qframe"><div class="card big"><div class="hanzi">${esc(q.it.zh)}</div><button class="icon" data-say="${esc(q.it.zh)}">🔊</button><div class="py" id="tn-py" hidden>${esc(q.it.py)} · ${esc(q.it.ko)}</div></div>
      <div class="opts tone-opts">${q.opts.map((o, k) => `<button class="opt" data-k="${k}">${toneLabel(o)}</button>`).join('')}</div>
      <p class="muted small center" id="tn-note"></p></div>`);
    setTimeout(() => { if (tk === viewToken) speak(q.it.zh); }, 300);
    let first = true;
    app.querySelectorAll('.tone-opts .opt').forEach((b) => {
      b.onclick = () => {
        const ok = q.opts[+b.dataset.k].join('') === q.key;
        if (first) { first = false; if (ok) score++; }
        if (!ok) { b.disabled = true; b.classList.add('wrong'); speak(q.it.zh); return; }
        app.querySelectorAll('.tone-opts .opt').forEach((x) => { x.disabled = true; });
        b.classList.add('right'); document.getElementById('tn-py').hidden = false;
        const nt = toneNote(q.it, q.t); document.getElementById('tn-note').textContent = nt;
        setTimeout(() => { if (tk === viewToken) { i++; show(); } }, nt ? 2200 : 1100);
      };
    });
  };
  const result = () => {
    markDone(st);
    app.innerHTML = frame(`<div class="center"><div class="resultpanda">${pandaFace(moodOf(score, qs.length))}</div><h2>성조 ${score} / ${qs.length}</h2>
      <p class="muted">${score === qs.length ? '귀가 아주 좋아요! 👏' : '헷갈린 단어는 🐢 0.8× 로 천천히 다시 들어 보세요.'}</p><button id="nx" class="primary">계속 →</button></div>`);
    document.getElementById('nx').onclick = next;
  };
  show();
}

/* ============ 긴 대화 듣기 (25주차~, 5일차 「더 하기」): 대본 없이 끝까지 듣고 이해 문제 ============ */
// 한 줄씩 이어서 재생한다(speak 가 끝나면 speakBusy 가 풀린다). 다른 화면으로 가면(viewToken) 멈춘다.
async function playLines(lines, onLine) {
  const tk = viewToken, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let k = 0; k < lines.length; k++) {
    if (tk !== viewToken) return false;
    onLine && onLine(k); speak(lines[k].zh, lines[k].sp);
    await wait(300); const t0 = Date.now();
    while (speakBusy && Date.now() - t0 < 15000) { if (tk !== viewToken) return false; await wait(150); }
    await wait(450);
  }
  onLine && onLine(-1);
  return tk === viewToken;
}
function stepLong(st, next) {
  const L = st.long, qs = L.qs.map((q) => ({ ...q, order: shuffle(q.opts.map((_, k) => k)) }));
  let script = false, played = false;
  const listen = () => {
    app.innerHTML = frame(`
      <p class="hint">대본 없이 대화를 끝까지 들어 보세요. 다 듣고 나면 문제 ${qs.length}개를 풉니다. 어려우면 🐢 0.8× 로 천천히 들을 수 있어요.${L.easy ? ' 처음엔 「대본 보기」를 켜고 들어도 괜찮아요.' : ''}</p>
      <div class="card big long-card"><b class="long-title">「${esc(L.title)}」</b><span class="muted small">대화 ${L.lines.length}줄</span>
        <div class="long-lines${script ? ' open' : ''}">${L.lines.map((l, k) => `<div class="ll ${l.sp === 'B' ? 'll-b' : 'll-a'}" data-k="${k}"><b class="sp">${esc(l.sp)}</b>${script
          ? `<div><div class="hanzi sm">${esc(l.zh)}</div><div class="py">${esc(l.py)}</div><div class="ko">${esc(l.ko)}</div></div>` : '<i class="ll-bar"></i>'}</div>`).join('')}</div></div>
      <div class="row"><button id="lg-play" class="primary">▶ ${played ? '다시 듣기' : '처음부터 듣기'}</button><button id="lg-script">${script ? '대본 숨기기' : '대본 보기'}</button></div>
      <div class="row"><button id="lg-q" ${played ? '' : 'disabled'}>문제 풀기 →</button></div>`);
    const mark = (k) => app.querySelectorAll('.ll').forEach((e) => e.classList.toggle('on', +e.dataset.k === k));
    document.getElementById('lg-play').onclick = async (e) => {
      e.target.disabled = true; played = true; document.getElementById('lg-q').disabled = false;
      await playLines(L.lines, mark); const b = document.getElementById('lg-play'); if (b) b.disabled = false;
    };
    document.getElementById('lg-script').onclick = () => { script = !script; listen(); };
    document.getElementById('lg-q').onclick = () => { i = 0; ask(); };
  };
  let i = 0, score = 0;
  const ask = () => {
    if (i >= qs.length) return result();
    const q = qs[i], tk = viewToken; let first = true;
    app.innerHTML = frame(`<p class="hint">${i + 1} / ${qs.length} · 들은 대화를 떠올려 고르세요.</p>
      <div class="qframe"><div class="card big"><div class="ko big">${esc(q.q)}</div></div>
      <div class="opts">${q.order.map((k) => `<button class="opt" data-k="${k}">${esc(q.opts[k])}</button>`).join('')}</div></div>
      <div class="row"><button id="lg-back">↺ 대화 다시 듣기</button></div>`);
    document.getElementById('lg-back').onclick = () => { played = true; listen(); };
    app.querySelectorAll('.opt').forEach((b) => { b.onclick = () => {
      const ok = +b.dataset.k === q.a;
      if (first) { first = false; if (ok) score++; }
      if (!ok) { b.disabled = true; b.classList.add('wrong'); return; }
      app.querySelectorAll('.opt').forEach((x) => { x.disabled = true; }); b.classList.add('right');
      setTimeout(() => { if (tk === viewToken) { i++; ask(); } }, 900);
    }; });
  };
  const result = () => {
    markDone(st); script = true;
    app.innerHTML = frame(`<div class="center"><div class="resultpanda">${pandaFace(moodOf(score, qs.length))}</div><h2>${score} / ${qs.length}</h2>
      <p class="muted">대본을 보며 한 번 더 들어 보면 안 들린 곳을 찾을 수 있어요.</p>
      <div class="row"><button id="lg-sc">대본 보며 듣기</button><button id="nx" class="primary">계속 →</button></div></div>`);
    document.getElementById('lg-sc').onclick = () => { listen(); const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<button class="primary" id="nx2">계속 →</button>'; app.querySelector('.panel').appendChild(r); document.getElementById('nx2').onclick = next; };
    document.getElementById('nx').onclick = next;
  };
  listen();
}

/* ============ 단계 평가 (학습 단계 마지막 주차 6일차 「더 하기」): 그 단계 전체에서 20문제 ============ */
// 단어 뜻 8 · 듣고 뜻 고르기 6 · 뜻 보고 문장 고르기 6. 결과는 이 기기에 S.ltest[단계] = {pct, best, date}.
async function stepLevelTest(st, next) {
  const sg = curriculum.stages[st.stage], Lv = LV(st.stage);
  app.innerHTML = frame('<p class="muted center">문제를 준비하고 있어요…</p>');
  const tk0 = viewToken, weeks = [];
  for (let w = sg.from; w <= sg.to; w++) { const d = await getJSON(weekPath(w)); if (d) weeks.push(d); }
  if (tk0 !== viewToken) return;
  const vocab = weeks.flatMap((d) => d.vocab), sents = weeks.flatMap((d) => d.sentences);
  const pick = (pool, it, key, n = 3) => shuffle([it, ...shuffle(pool.filter((p) => p[key] !== it[key])).slice(0, n)]);
  const qs = [
    ...shuffle(vocab).slice(0, 8).map((it) => ({ t: 'word', it, opts: pick(vocab, it, 'ko') })),
    ...shuffle(sents).slice(0, 6).map((it) => ({ t: 'listen', it, opts: pick(sents, it, 'ko') })),
    ...shuffle(sents).slice(6, 12).map((it) => ({ t: 'read', it, opts: pick(sents, it, 'zh') })),
  ];
  const NAME = { word: '단어 뜻', listen: '듣고 뜻 고르기', read: '뜻 보고 문장 고르기' }, got = { word: 0, listen: 0, read: 0 }, all = { word: 0, listen: 0, read: 0 };
  qs.forEach((q) => all[q.t]++);
  let i = 0, score = 0;
  const show = () => {
    if (i >= qs.length) return result();
    const q = qs[i], tk = viewToken;
    const prompt = q.t === 'word' ? `<div class="hanzi">${esc(q.it.zh)}</div><button class="icon" data-say="${esc(q.it.zh)}">🔊</button>`
      : q.t === 'listen' ? `<button class="icon big-say" data-say="${esc(q.it.zh)}">🔊 다시 듣기</button>` : `<div class="ko big">${esc(q.it.ko)}</div>`;
    app.innerHTML = frame(`<p class="hint">${Lv.name} 단계 평가 · ${i + 1} / ${qs.length} · ${NAME[q.t]}</p>
      <div class="qframe"><div class="card big">${prompt}</div>
      <div class="opts${q.t === 'read' ? ' qz-zh' : ''}">${q.opts.map((o, k) => `<button class="opt${q.t === 'read' ? ' zh' : ''}" data-k="${k}">${esc(q.t === 'read' ? o.zh : o.ko)}</button>`).join('')}</div></div>`);
    if (q.t === 'listen') setTimeout(() => { if (tk === viewToken) speak(q.it.zh); }, 300);
    app.querySelectorAll('.opt').forEach((b) => { b.onclick = () => {   // 평가는 한 번만 고른다(맞으면 초록, 틀리면 정답을 보여 줌)
      const ok = q.opts[+b.dataset.k] === q.it;
      if (ok) { score++; got[q.t]++; }
      app.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (q.opts[+x.dataset.k] === q.it) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      setTimeout(() => { if (tk === viewToken) { i++; show(); } }, ok ? 700 : 1500);
    }; });
  };
  const result = () => {
    const pct = Math.round(score / qs.length * 100), old = (S.ltest || {})[st.stage] || {};
    S.ltest = S.ltest || {}; S.ltest[st.stage] = { pct, best: Math.max(pct, old.best || 0), date: todayStr() }; save();
    markDone(st);
    const pass = pct >= 70;
    app.innerHTML = frame(`<div class="center lt-result"><span class="seal pop" style="--lvc:${Lv.color}">${pass ? '级' : '练'}</span>
      <h2>${Lv.name} 단계 평가 ${pct}점</h2>
      <p class="muted">${pass ? `${Lv.name} 단계를 잘 마쳤어요! 다음 단계로 넘어가도 좋아요.` : '70점이 넘으면 이 단계를 마친 것으로 봐요. 약한 부분을 복습한 뒤 다시 풀어 보세요.'}</p>
      <div class="lt-parts">${Object.keys(NAME).map((k) => `<div><b>${got[k]} / ${all[k]}</b><small>${NAME[k]}</small></div>`).join('')}</div>
      ${old.best ? `<p class="muted small">지난 최고 ${old.best}점</p>` : ''}
      <button id="nx" class="primary">계속 →</button></div>`);
    document.getElementById('nx').onclick = next;
  };
  show();
}

/* ============ 단어 쓰기 (1·2일차): 한자 따라 쓰기 + 병음 쓰기 ============ */
const TONE_MARKS = { a: 'aāáǎà', e: 'eēéěè', i: 'iīíǐì', o: 'oōóǒò', u: 'uūúǔù', 'ü': 'üǖǘǚǜ' };
const TONE_GROUPS = ['āáǎà', 'ēéěè', 'īíǐì', 'ōóǒò', 'ūúǔù', 'ǖǘǚǜ'];
const WRITE_FONT = '"KaiTi","楷体","STKaiti","Noto Serif SC","Noto Sans SC","Microsoft YaHei","PingFang SC",serif';

// 성조 숫자(1~4)를 알맞은 모음 위의 성조 표기로 바꾼다. 5(경성)는 표기 없음.
// 규칙: a, e가 있으면 거기에, ou는 o에, 그 밖에는 마지막 모음에. (마지막 음절의 모음 덩어리 기준)
function applyTone(chunk, tone) {
  const t = +tone;
  if (!(t >= 1 && t <= 4)) return chunk;
  const m = /[aeiouü]+(?=[^aeiouü]*$)/.exec(chunk);
  if (!m) return chunk;
  const run = m[0];
  let pos = run.indexOf('a');
  if (pos < 0) pos = run.indexOf('e');
  if (pos < 0) pos = run.indexOf('ou') >= 0 ? run.indexOf('ou') : run.length - 1;
  const at = m.index + pos;
  return chunk.slice(0, at) + TONE_MARKS[chunk[at]][t] + chunk.slice(at + 1);
}

// 병음 비교용으로 정리: 소문자, 공백·아포스트로피 제거, v→ü, 성조 숫자(ni3) → 성조 표기(nǐ)
function normPy(s) {
  const t = s.normalize('NFC').toLowerCase().replace(/[\s'’\-·]/g, '').replace(/v/g, 'ü');
  return t.replace(/([a-zü]+)([1-5])/g, (_, c, d) => applyTone(c, d)).normalize('NFC');
}
const stripTone = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

// 'ok' = 정답, 'tone' = 글자는 맞고 성조만 다름, 'no' = 오답
function judgePinyin(val, it, mode) {
  const typed = val.normalize('NFC');
  if (mode === 'ko' && /[一-鿿]/.test(typed)) {
    return typed.replace(/[\s，。！？、,.!?]/g, '') === it.zh ? 'ok' : 'no'; // 한자 입력기로 쓴 경우
  }
  let a = normPy(typed), b = normPy(it.py);
  if (a === b) return 'ok';
  if (/[边面]$/.test(it.zh)) {          // 방위어 …边·…面은 사전에 따라 경성(bian/mian)으로도 적으므로 둘 다 정답으로 인정
    const soft = (x) => x.replace(/(bi|mi)[aāáǎà]n$/, '$1an');
    a = soft(a); b = soft(b);
    if (a === b) return 'ok';
  }
  return stripTone(a) === stripTone(b) ? 'tone' : 'no';
}

// 한자 쓰기 칸: 아래층 canvas = 격자 + 연한 가이드 글자, 위층 canvas = 내가 쓰는 획
function setupPad(zh, onStroke, penW) {
  const chars = [...zh];
  const box = document.getElementById('pad');
  const avail = Math.min(box.parentElement.clientWidth || 360, 520);
  const perRow = 1;      // 한 줄에 한 글자씩 크게
  const rows = Math.ceil(chars.length / perRow);
  const cell = Math.max(110, Math.min(275, Math.round(avail * 11 / 12 / perRow)));
  const W = cell * perRow, H = cell * rows;
  const dpr = window.devicePixelRatio || 1;
  box.style.width = W + 'px';
  box.style.height = H + 'px';
  const guide = document.getElementById('pad-guide');
  const draw = document.getElementById('pad-draw');
  for (const c of [guide, draw]) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
    c.style.width = W + 'px';
    c.style.height = H + 'px';
    c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const cs = getComputedStyle(document.documentElement);
  const col = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
  const g = guide.getContext('2d');
  const d = draw.getContext('2d');
  let showGuide = true;
  let strokes = 0;

  const paintGuide = () => {
    g.clearRect(0, 0, W, H);
    chars.forEach((ch, k) => {
      const x = (k % perRow) * cell, y = Math.floor(k / perRow) * cell;
      g.strokeStyle = col('--line', '#ddd');
      g.lineWidth = 1;
      g.setLineDash([]);
      g.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      g.setLineDash([4, 4]);
      g.beginPath();
      g.moveTo(x, y + cell / 2); g.lineTo(x + cell, y + cell / 2);
      g.moveTo(x + cell / 2, y); g.lineTo(x + cell / 2, y + cell);
      g.stroke();
      g.setLineDash([]);
      if (showGuide) {
        g.globalAlpha = 0.32;
        g.fillStyle = '#555';
        g.font = `${Math.round(cell * 0.78)}px ${WRITE_FONT}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(ch, x + cell / 2, y + cell / 2 + cell * 0.04);
        g.globalAlpha = 1;
      }
    });
  };
  paintGuide();

  d.lineCap = 'round';
  d.lineJoin = 'round';
  d.lineWidth = penW;
  d.strokeStyle = PEN_GREEN;
  d.fillStyle = d.strokeStyle;

  let drawing = false, last = null;
  const pt = (e) => { const r = draw.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  draw.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { draw.setPointerCapture(e.pointerId); } catch (err) { /* 포인터 캡처 불가해도 그리기는 가능 */ }
    drawing = true;
    last = pt(e);
    d.beginPath();
    d.arc(last.x, last.y, d.lineWidth / 2, 0, Math.PI * 2); // 점 하나도 찍히게
    d.fill();
  });
  draw.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = pt(e);
    d.beginPath();
    d.moveTo(last.x, last.y);
    d.lineTo(p.x, p.y);
    d.stroke();
    last = p;
  });
  const end = () => { if (!drawing) return; drawing = false; strokes++; onStroke(strokes); };
  draw.addEventListener('pointerup', end);
  draw.addEventListener('pointercancel', end);

  return {
    clear() { d.clearRect(0, 0, W, H); strokes = 0; onStroke(0); },
    toggleGuide() { showGuide = !showGuide; paintGuide(); return showGuide; },
    setWidth(w) { d.lineWidth = w; },
  };
}

// 펜 굵기: 자유 쓰기(px) / 획순 쓰기(Hanzi Writer drawingWidth)
const PEN_LABEL = { thin: '가늘게', normal: '보통', thick: '굵게' };
const PEN_FREE = { thin: 1.5, normal: 2.5, thick: 4.5 };
const PEN_HW = { thin: 2, normal: 4, thick: 7 };
// 획순 데이터는 Hanzi Writer 라이브러리(인터넷 필요)를 쓴다. 막혀 있으면 자유 쓰기로 대체.
const HW_URLS = [
  'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5.0/dist/hanzi-writer.min.js',
  'https://unpkg.com/hanzi-writer@3.5.0/dist/hanzi-writer.min.js',
];
let hwPromise = null;
function loadHanziWriter() {
  if (window.HanziWriter) return Promise.resolve(window.HanziWriter);
  if (hwPromise) return hwPromise;
  hwPromise = new Promise((resolve, reject) => {
    let k = 0, settled = false;
    const fail = () => { if (settled) return; settled = true; hwPromise = null; reject(new Error('hanzi-writer')); };
    const tryNext = () => {
      if (k >= HW_URLS.length) return fail();
      const sc = document.createElement('script');
      sc.src = HW_URLS[k++];
      let over = false;
      const timer = setTimeout(() => { over = true; tryNext(); }, 6000);
      sc.onload = () => {
        clearTimeout(timer);
        if (settled) return;
        if (window.HanziWriter) { settled = true; resolve(window.HanziWriter); } else if (!over) tryNext();
      };
      sc.onerror = () => { clearTimeout(timer); if (!over) tryNext(); };
      document.head.appendChild(sc);
    };
    tryNext();
  });
  return hwPromise;
}

function stepTrace(st, next) {
  let i = 0;
  const pen = () => { if (!S.pen) S.pen = { w: 'normal', mode: 'order' }; return S.pen; };
  const show = () => {
    if (i >= st.items.length) return next();
    const it = st.items[i];
    const myTok = viewToken;
    app.innerHTML = frame(`
      <p class="hint" id="p-hint"></p>
      <div class="card">
        <div class="tr-pyrow"><div class="py tr-py">${esc(it.py)}</div><button class="icon tr-spk" data-say="${esc(it.zh)}" aria-label="듣기">🔊</button></div>
        <div class="tr-ko">${esc(it.ko)}</div>
      </div>
      <div class="seg" role="group" aria-label="쓰기 방식">
        <button type="button" data-mode="order">획순 따라 쓰기</button>
        <button type="button" data-mode="free">자유 쓰기</button>
      </div>
      <div id="trace-area"></div>
      <div class="row">
        <button id="p-done" class="primary" disabled>다 썼어요 →</button>
        <button id="p-skip" class="icon">건너뛰기</button>
      </div>`);
    speak(it.zh);   // 단어가 바뀔 때마다 들려준다
    const done = document.getElementById('p-done');
    const area = document.getElementById('trace-area');
    const hint = document.getElementById('p-hint');
    const alive = () => viewToken === myTok && document.body.contains(area);
    done.onclick = () => { i++; show(); };
    document.getElementById('p-skip').onclick = () => { i++; show(); };

    const mark = () => {
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === pen().mode));
      document.querySelectorAll('[data-pen]').forEach((b) => b.classList.toggle('on', b.dataset.pen === pen().w));
    };

    // ---- 자유 쓰기: 연한 가이드 글자를 따라 쓰는 canvas ----
    const mountFree = () => {
      done.disabled = true;
      hint.textContent = `${i + 1} / ${st.items.length} · 연한 글자를 따라 써 보세요. 손가락·마우스·펜으로 쓸 수 있고, 익숙해지면 가이드를 숨기고 외워서 써 보세요.`;
      area.innerHTML = `<div class="pad-wrap"><div class="pad" id="pad"><canvas id="pad-guide"></canvas><canvas id="pad-draw"></canvas></div></div>
        <div class="row"><button id="p-clear">지우기</button><button id="p-guide">가이드 숨기기</button></div>`;
      const padObj = setupPad(it.zh, (n) => { done.disabled = n === 0; }, PEN_FREE[pen().w]);
      document.getElementById('p-clear').onclick = () => padObj.clear();
      document.getElementById('p-guide').onclick = (e) => {
        e.currentTarget.textContent = padObj.toggleGuide() ? '가이드 숨기기' : '가이드 보이기';
      };
      trace.setWidth = (w) => padObj.setWidth(PEN_FREE[w]);
    };

    // ---- 획순 쓰기: Hanzi Writer가 획순대로 쓰는지 채점 ----
    const mountOrder = () => {
      done.disabled = true;
      hint.textContent = `${i + 1} / ${st.items.length} · 획순 연습을 준비하는 중…`;
      area.innerHTML = '<p class="muted center">불러오는 중…</p>';
      loadHanziWriter().then((HW) => {
        if (!alive() || pen().mode !== 'order') return;
        const chars = [...it.zh].filter((ch) => /[㐀-鿿]/.test(ch));
        if (!chars.length) throw new Error('nochar');
        const avail = Math.min(area.clientWidth || 360, 520);
        const perRow = 1;     // 한 줄에 한 글자씩 크게 (복잡한 한자도 손가락으로 쓰기 쉽게)
        let cell = Math.max(110, Math.min(275, Math.round(avail * 11 / 12)));
        if (chars.length > 1) {   // 두 글자 이상은 두 글자 기준 크기로 맞추고, 세 글자 이상이면 위아래로 스크롤
          const docTop = area.getBoundingClientRect().top + window.scrollY;
          const room = (window.innerHeight || 700) - Math.min(docTop, 220) - 210 - (Math.min(chars.length, 2) - 1) * 6;
          const two = Math.max(88, Math.min(cell, Math.floor(room / Math.min(chars.length, 2))));
          cell = Math.round((cell + two) / 2);   // 2026-12-22: 한 글자 크기와 두 글자 기준 크기의 중간(조금 크게, 넘치면 스크롤)
        }
        const dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
        const cs = getComputedStyle(document.documentElement);
        const textCol = cs.getPropertyValue('--text').trim() || '#222';
        const accent = cs.getPropertyValue('--accent').trim() || '#b3392f';
        area.innerHTML = `<div class="hw-box">${chars.map((_, k) => `<div class="hw-cell" id="hw-${k}" style="width:${cell}px;height:${cell}px"></div>`).join('')}</div>
          <p class="build-msg" id="hw-msg"></p>
          <div class="row hw-btns"><button id="hw-anim">▶ 획순 보기</button><button id="hw-redo">✍ 처음부터 쓰기</button><button id="hw-hint">윤곽 숨기기</button></div>`;
        const msg = document.getElementById('hw-msg');
        if (chars.length > 1) {   // 2026-12-22: 두 글자 이상이면 첫 글자 칸 위 테두리가 화면 맨 위에서 조금 떨어지게 올려 두 글자가 한 화면에 보이게
          const box = area.querySelector('.hw-box');
          requestAnimationFrame(() => { if (alive() && box) window.scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + window.scrollY - 12), behavior: 'smooth' }); });
        }
        let outline = true, mistakes = 0, token = 0, finished = false;
        const setMsg = (t, cls) => { msg.textContent = t; msg.className = 'build-msg ' + (cls || ''); };
        const writers = chars.map((ch, k) => HW.create(document.getElementById('hw-' + k), ch, {
          width: cell, height: cell, padding: Math.round(cell * 0.06),
          showOutline: true, showCharacter: false,
          strokeColor: PEN_GREEN, outlineColor: '#b0aba2',
          drawingColor: PEN_GREEN, highlightColor: accent, drawingWidth: PEN_HW[pen().w],
          strokeAnimationSpeed: 1.2, delayBetweenStrokes: 250, showHintAfterMisses: 3, leniency: 1.5,
          onLoadCharDataError: () => { if (alive()) fallback('획순 데이터를 불러오지 못했어요.'); },
        }));
        const cells = chars.map((_, k) => document.getElementById('hw-' + k));
        const stop = () => { token++; writers.forEach((w) => { try { w.cancelQuiz(); } catch (e) { /* 퀴즈 중이 아니면 무시 */ } }); };
        const quizFrom = (k, tk) => {
          if (tk !== token || !alive()) return;
          if (k >= writers.length) {
            finished = true; done.disabled = false;
            setMsg(mistakes ? `✅ 다 썼어요!\n(틀린 획 ${mistakes}번) 한 번 더 써 보면 더 좋아요.` : '✅ 완벽해요!\n획순을 모두 맞게 썼어요.', 'good');
            cells.forEach((c) => { c.classList.remove('active'); c.classList.add('hw-done'); });
            return;
          }
          cells.forEach((c, n) => c.classList.toggle('active', n === k));
          if (chars.length > 2 && k >= 2) { try { cells[k].scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ } }
          setMsg(chars.length > 1 ? `${k + 1}번째 글자(${chars[k]})를 획순대로 써 보세요.` : '획순대로 한 획씩 써 보세요.');
          writers[k].quiz({
            onCorrectStroke: (d) => { if (tk === token) setMsg(d.strokesRemaining ? `✓ 좋아요! 남은 획 ${d.strokesRemaining}` : '✓ 글자 완성!', 'good'); },
            onMistake: () => { if (tk === token) { mistakes++; setMsg('획순이나 모양이 달라요. 다시 써 보세요.', 'bad'); } },
            onComplete: () => quizFrom(k + 1, tk),
          });
        };
        const startQuiz = () => {
          stop(); finished = false; mistakes = 0; done.disabled = true;
          cells.forEach((c) => c.classList.remove('hw-done'));
          const tk = token;
          writers.forEach((w) => { try { w.hideCharacter(); if (outline) w.showOutline(); } catch (e) { /* ignore */ } });
          quizFrom(0, tk);
        };
        const animateAll = (k, tk) => {
          if (tk !== token || !alive()) return;
          if (k >= writers.length) { setMsg('이제 직접 써 보세요. ✍ 처음부터 쓰기를 누르세요.'); return; }
          cells.forEach((c, n) => c.classList.toggle('active', n === k));
          writers[k].animateCharacter({ onComplete: () => animateAll(k + 1, tk) });
        };
        document.getElementById('hw-anim').onclick = () => {
          stop(); const tk = token; done.disabled = true;
          writers.forEach((w) => { try { w.hideCharacter(); } catch (e) { /* ignore */ } });
          setMsg('획순을 보여 드릴게요.');
          animateAll(0, tk);
        };
        document.getElementById('hw-redo').onclick = startQuiz;
        document.getElementById('hw-hint').onclick = (e) => {
          outline = !outline;
          writers.forEach((w) => { try { outline ? w.showOutline() : w.hideOutline(); } catch (err) { /* ignore */ } });
          e.currentTarget.textContent = outline ? '윤곽 숨기기' : '윤곽 보이기';
        };
        hint.textContent = `${i + 1} / ${st.items.length} · 윤곽을 보고 획순대로 한 획씩 써 보세요.`;
        trace.setWidth = null;       // 굵기 변경 시 다시 그리기
        trace.stop = stop;
        startQuiz();
      }).catch(() => { if (alive()) fallback('획순 연습은 인터넷 연결이 필요해요. (회사 보안으로 막혔을 수 있어요)'); });
    };

    const trace = { setWidth: null, stop: null };
    const fallback = (why) => {
      pen().mode = 'free'; mark(); mountFree();
      hint.textContent = why + ' 자유 쓰기로 연습하세요. ' + hint.textContent;
    };
    // 쓰기 방식을 바꿔도 화면이 맨 위로 튀지 않게: 방식 버튼 위치를 유지하고, 아래까지 한 화면에 들어오면 맨 아래가 보이게 한다
    let segTop = null;
    const settle = () => {
      if (segTop == null) return;
      const seg = document.querySelector('.seg'); if (!seg) return;
      const el = document.scrollingElement || document.documentElement;
      const bottomFits = (el.scrollHeight - (seg.getBoundingClientRect().top + window.scrollY)) <= window.innerHeight - 8;
      window.scrollTo(0, bottomFits ? el.scrollHeight : window.scrollY + seg.getBoundingClientRect().top - segTop);
    };
    const mount = () => {
      if (trace.stop) { try { trace.stop(); } catch (e) { /* ignore */ } }
      trace.stop = null; trace.setWidth = null;
      mark();
      if (pen().mode === 'order') mountOrder(); else mountFree();
    };
    document.querySelectorAll('[data-mode]').forEach((b) => {
      b.onclick = () => { if (pen().mode === b.dataset.mode) return; pen().mode = b.dataset.mode; save(); const sg = document.querySelector('.seg'); segTop = sg ? sg.getBoundingClientRect().top : null; mount(); settle(); setTimeout(settle, 300); setTimeout(() => { settle(); segTop = null; }, 1200); };
    });
    document.querySelectorAll('[data-pen]').forEach((b) => {
      b.onclick = () => {
        pen().w = b.dataset.pen; save(); mark();
        if (trace.setWidth) trace.setWidth(pen().w);   // 자유 쓰기: 바로 적용
        else if (pen().mode === 'order') mount();      // 획순 쓰기: 굵기를 바꾸면 이 글자를 처음부터
      };
    });
    mount();
    // 글자 쓰는 칸과 '다 썼어요' 버튼이 한 화면 가운데 오도록 스크롤 (획순 모드는 글자판이 늦게 뜨므로 몇 번 맞춤)
    const centerWork = () => {
      if (!alive()) return;
      const r1 = area.getBoundingClientRect(), r2 = done.getBoundingClientRect();
      const top = r1.top, bottom = r2.bottom, vh = window.innerHeight;
      const want = bottom - top <= vh - 16 ? (top + bottom) / 2 - vh / 2 : top - 12;
      if (Math.abs(want) > 4) window.scrollBy(0, want);
    };
    [30, 350, 1100].forEach((ms) => setTimeout(centerWork, ms));
  };
  show();
}

// 모음을 치면 바로 아래에 4성(ā á ǎ à)이 떠서 손가락·마우스로 고를 수 있게 한다(병음 입력기가 없는 키보드용). v는 ü로 취급.
const TONE_OF = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ', v: 'ǖǘǚǜ' };
function attachToneHelper(input, box) {
  if (!input || !box) return;
  const upd = () => {
    const pos = input.selectionStart == null ? input.value.length : input.selectionStart;
    const ch = pos > 0 ? input.value[pos - 1] : '', low = ch.toLowerCase(), set = TONE_OF[low];
    if (!set || input.disabled) { box.hidden = true; box.innerHTML = ''; return; }
    const up = ch !== low;
    box.innerHTML = `<span class="tp-lab">${esc(ch)} →</span>` + [...set].map((t) => `<button type="button" class="tone" data-tp="${up ? t.toUpperCase() : t}">${up ? t.toUpperCase() : t}</button>`).join('');
    box.hidden = false;
  };
  box.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); });   // 입력칸 포커스(키보드) 유지
  box.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tp]'); if (!b) return;
    const pos = input.selectionStart == null ? input.value.length : input.selectionStart;
    input.value = input.value.slice(0, pos - 1) + b.dataset.tp + input.value.slice(pos);
    input.focus(); input.setSelectionRange(pos, pos);
    box.hidden = true; box.innerHTML = '';
  });
  ['input', 'keyup', 'click'].forEach((ev) => input.addEventListener(ev, upd));
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) { box.hidden = true; } }, 200));
}
function stepTypePinyin(st, next) {
  // 한자를 보고 쓰기 / 뜻을 보고 쓰기를 번갈아 낸다
  const qs = shuffle(st.items).map((it, k) => ({ it, mode: k % 2 === 0 ? 'hz' : 'ko', attempts: 0, solved: false, msg: '', value: '' }));
  let i = 0, score = 0;
  const missed = [];

  const show = () => {
    if (i >= qs.length) return result();
    const q = qs[i];
    const it = q.it;
    const hz = q.mode === 'hz';
    app.innerHTML = frame(`
      <p class="hint">${i + 1} / ${qs.length} · ${hz ? '한자를 보고 병음을 쓰세요.' : '뜻을 보고 병음을 쓰세요. (한자 입력기가 있다면 한자로 써도 정답입니다.)'}
</p>
      <div class="card big tp-card">
        ${hz ? `<div class="hanzi">${esc(it.zh)}</div>` : `<div class="ko big">${esc(it.ko)}</div>`}
        <button class="icon" data-say="${esc(it.zh)}" aria-label="듣기">🔊</button>
      </div>
      <form id="t-form" class="type-row" autocomplete="off">
        <input id="t-in" type="text" value="${esc(q.value)}" placeholder="병음 입력" ${q.solved ? 'disabled' : ''}
          autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" enterkeyhint="done">
        ${q.solved ? '' : '<button type="submit" class="primary">확인</button>'}
      </form>
      ${q.solved ? '' : '<div class="tonepop" id="t-pop" hidden aria-label="성조 고르기"></div>'}
      ${q.solved ? '' : `<details class="tones" open><summary>성조 입력 도우미</summary>
        <div class="tonepad">${TONE_GROUPS.map((gp) => `<span class="tg">${[...gp].map((ch) =>
          `<button type="button" class="tone" data-ins="${ch}">${ch}</button>`).join('')}</span>`).join('')}</div></details>`}
      <p class="build-msg ${q.solved ? 'good' : q.msg ? 'bad' : ''}">${q.msg}</p>
      ${q.solved ? `<div class="center"><span class="hanzi sm">${esc(it.zh)}</span> <span class="py">${esc(it.py)}</span>
        <button class="icon" data-say="${esc(it.zh)}">🔊</button><div class="ko">${esc(it.ko)}</div></div>` : ''}
      <div class="row">${q.solved
        ? `<button id="t-next" class="primary">${i + 1 < qs.length ? '다음 →' : '결과 보기 →'}</button>`
        : (q.attempts >= 2 ? '<button id="t-reveal">정답 보기</button>' : '')}</div>`);

    const input = document.getElementById('t-in');
    const here = viewToken;
    if (!q.solved) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      attachToneHelper(input, document.getElementById('t-pop'));
      document.getElementById('t-form').onsubmit = (e) => {
        e.preventDefault();
        const val = input.value.trim();
        if (!val) return;
        q.value = val;
        const res = judgePinyin(val, it, q.mode);
        if (q.attempts === 0) { // 첫 시도 결과만 점수·복습 카드에 반영
          grade(it, res === 'ok');
          if (res === 'ok') score++; else missed.push(q);
        }
        if (res === 'ok') {                 // 정답: 팝업(표정·정답입니다!·한자·뜻)을 1초 보여 주고 다음 문제로 자동 이동
          const first = q.attempts === 0;
          q.solved = true; q.msg = '';
          input.disabled = true;
          const sb = document.querySelector('#t-form button[type=submit]'); if (sb) sb.disabled = true;
          answerPop('good', { mood: first ? 'laugh' : 'joy', title: '정답입니다!', zh: it.zh, py: it.py, ko: it.ko, ms: window.POP_MS ?? 1000 });
          setTimeout(() => { if (here === viewToken) { i++; show(); } }, window.POP_MS ?? 1000);   // POP_MS: 테스트용
          return;
        }
        q.attempts++;                      // 오답: 에러 팝업만 잠깐 보여 주고 같은 문제를 다시 풀게 함
        q.msg = '';
        answerPop('bad', { mood: 'disappointed', title: res === 'tone' ? '글자는 맞아요!' : '아쉬워요', ko: res === 'tone' ? '성조를 다시 확인해 보세요.' : '다시 써 보세요.', ms: 1500 });
        show();
      };
      app.querySelectorAll('[data-ins]').forEach((b) => {
        b.onmousedown = (e) => e.preventDefault(); // 버튼을 눌러도 입력칸 포커스 유지
        b.onclick = () => {
          const s = input.selectionStart == null ? input.value.length : input.selectionStart;
          const e2 = input.selectionEnd == null ? s : input.selectionEnd;
          input.value = input.value.slice(0, s) + b.dataset.ins + input.value.slice(e2);
          input.focus();
          input.setSelectionRange(s + 1, s + 1);
        };
      });
    }
    const rv = document.getElementById('t-reveal');
    if (rv) rv.onclick = () => { q.solved = true; q.msg = '정답을 확인했습니다. 소리 내어 읽어 보세요.'; show(); };
    const nx = document.getElementById('t-next');
    if (nx) nx.onclick = () => { i++; show(); };
  };

  const result = () => {
    markDone(st);
    const review = missed.length
      ? `<h3>다시 볼 단어</h3>${missed.map((q) => `<div class="example">
          <span class="hanzi sm">${esc(q.it.zh)}</span> <button class="icon" data-say="${esc(q.it.zh)}">🔊</button>
          <div class="py">${esc(q.it.py)}</div><div class="ko">${esc(q.it.ko)}</div></div>`).join('')}`
      : '';
    app.innerHTML = frame(`<div class="center"><div class="resultpanda">${pandaFace(moodOf(score, qs.length))}</div><h2>${score} / ${qs.length}</h2>
      <p class="muted">${score === qs.length ? '완벽해요! 👏' : '틀린 단어는 복습 카드로 다시 나옵니다.'}</p></div>
      ${review}
      <div class="row"><button id="nx" class="primary">계속 →</button></div>`);
    document.getElementById('nx').onclick = next;
  };
  show();
}

/* ============ 문장 만들기 (6일차 주간 점검) ============ */
const BUILD_QUESTIONS = 10;   // 한 번에 푸는 문제 수
const BUILD_DISTRACTORS = 2;  // 정답 단어 외에 섞어 넣는 '함정' 단어 수 (0이면 정답 단어만 나열)
const BUILD_MIN = 3;          // 단어가 이보다 적은 문장은 문제로 쓰지 않음
const BUILD_MAX = 12;         // 단어가 이보다 많은 문장도 제외
const EXTRA_WORDS = ['金敏', '王明']; // 단어장에는 없지만 한 덩어리로 다룰 말(이름 등)
const NUMERAL = /^[零一二三四五六七八九十百]+$/;
const PUNCT = /[，。！？、：；,.!?:;\s]+/;

// 이 주차까지 배운 단어 모음: 문장을 단어로 끊고, 함정 단어를 고르는 데 쓴다
async function cumulativeLex(w) {
  const words = [];
  for (let n = 1; n <= w; n++) {
    const d = await getJSON(weekPath(n));
    if (d) d.vocab.forEach((v) => words.push(v.zh));
  }
  const uniq = [...new Set(words)];
  const set = new Set([...uniq, ...EXTRA_WORDS]);
  return { words: uniq, set, maxLen: Math.max(...[...set].map((x) => x.length)) };
}

// 문장을 '배운 단어' 단위로 끊는다. 가장 긴 단어부터 맞춰 보고, 없으면 글자 하나로 둔다.
// 이어진 숫자(十一, 二十五 …)는 한 덩어리로 묶는다.
// 데이터에 "tokens": ["我","是","学生"] 처럼 직접 적어 두면 그것을 우선한다.
function lineTokens(line, lex) {
  const clauses = line.zh.split(PUNCT).filter(Boolean);
  if (Array.isArray(line.tokens) && line.tokens.join('') === clauses.join('')) return line.tokens.slice();
  const out = [];
  for (const clause of clauses) {
    const part = [];
    for (let i = 0; i < clause.length;) {
      let hit = clause[i];
      for (let L = Math.min(lex.maxLen, clause.length - i); L > 1; L--) {
        const cand = clause.substr(i, L);
        if (lex.set.has(cand)) { hit = cand; break; }
      }
      part.push(hit);
      i += hit.length;
    }
    const merged = [];
    for (const t of part) {
      if (merged.length && NUMERAL.test(t) && NUMERAL.test(merged[merged.length - 1])) merged[merged.length - 1] += t;
      else merged.push(t);
    }
    out.push(...merged);
  }
  return out;
}

// 문장이 둘 이상의 절(쉼표·마침표 등으로 나뉨)로 되어 있으면 부호도 조각으로 넣어, 부호까지 맞춰 만들게 한다
const PUNCT_CH = /[，。！？、：；,.!?:;]/;
function withPunct(zh, tokens) {
  const clauses = zh.split(PUNCT).filter(Boolean);
  if (clauses.length < 2) return tokens;
  const out = []; let p = 0;
  const eatPunct = () => { while (p < zh.length && (PUNCT_CH.test(zh[p]) || /\s/.test(zh[p]))) { if (PUNCT_CH.test(zh[p])) out.push(zh[p]); p++; } };
  for (const t of tokens) { eatPunct(); out.push(t); p += t.length; }
  eatPunct();
  return out.join('') === zh.replace(/\s/g, '') ? out : tokens;
}
function buildQuestions(data, lex) {
  const seen = new Set();
  const cands = [];
  for (const l of [...data.sentences, ...data.dialogue]) {
    if (seen.has(l.zh)) continue;
    seen.add(l.zh);
    const base = lineTokens(l, lex);
    if (base.length >= BUILD_MIN && base.length <= BUILD_MAX) cands.push({ line: l, tokens: withPunct(l.zh, base) });
  }
  return shuffle(cands).slice(0, BUILD_QUESTIONS).map((q) => {
    const extra = shuffle(lex.words.filter((w) => !q.tokens.includes(w))).slice(0, BUILD_DISTRACTORS);
    const items = [...q.tokens, ...extra].map((t) => ({ t }));
    let bank, tries = 0;
    do { bank = shuffle(items); tries++; } while (tries < 8 && bank.map((b) => b.t).join('|') === q.tokens.join('|'));
    return { ...q, bank, picked: [], attempts: 0, solved: false, pyShown: false, checked: null, msg: '' };
  });
}

function stepBuild(st, next) {
  const qs = buildQuestions(st.data, session.lex);
  if (!qs.length) return next();
  let i = 0, score = 0;
  const missed = [];

  const show = () => {
    if (i >= qs.length) return result();
    const q = qs[i];
    const target = q.tokens.join('');
    const used = new Set(q.picked);
    const $ = (id) => document.getElementById(id);

    app.innerHTML = frame(`
      <p class="hint">${i + 1} / ${qs.length} · 뜻에 맞게 단어를 순서대로 눌러 문장을 만드세요. 정답에 쓰이지 않는 함정 단어가 ${BUILD_DISTRACTORS}개 섞여 있습니다.</p>
      <div class="card big bq">
        <div class="ko big">${esc(q.line.ko)}</div>
      </div>
      <div class="answer">${q.picked.length
        ? q.picked.map((k, pos) => `<button class="chip ${q.checked ? (q.checked[pos] ? 'ok' : 'bad') : ''}" data-a="${pos}" ${q.solved ? 'disabled' : ''}>${esc(q.bank[k].t)}</button>`).join('')
        : '<span class="muted">아래 단어를 눌러 여기에 문장을 만드세요</span>'}</div>
      <div class="bank">${q.bank.map((b, k) =>
        `<button class="chip ${used.has(k) ? 'used' : ''}" data-b="${k}" ${used.has(k) || q.solved ? 'disabled' : ''}>${esc(b.t)}</button>`).join('')}</div>
      <p class="build-msg ${q.solved ? 'good' : q.msg ? 'bad' : ''}">${q.msg}</p>
      ${q.solved ? `<div class="center solved-row"><span class="hanzi sm">${esc(q.line.zh)}</span> <button class="icon" data-say="${esc(q.line.zh)}">🔊</button> <button id="b-py" class="icon">${q.pyShown ? '병음 숨기기' : '병음 힌트 보기'}</button></div>
        ${q.pyShown ? `<div class="py center">${esc(q.line.py)}</div>` : ''}` : ''}
      <div class="row">
        ${q.solved
          ? `<button id="b-next" class="primary">${i + 1 < qs.length ? '다음 문제 →' : '결과 보기 →'}</button>`
          : `<button id="b-undo" ${q.picked.length ? '' : 'disabled'}>← 하나 지우기</button>
             <button id="b-reset" ${q.picked.length ? '' : 'disabled'}>모두 지우기</button>
             <button id="b-check" class="primary" ${q.picked.length ? '' : 'disabled'}>확인</button>
             ${q.attempts >= 2 ? '<button id="b-reveal">정답 보기</button>' : ''}`}
      </div>`);

    const touch = () => { q.checked = null; q.msg = ''; };
    app.querySelectorAll('[data-b]').forEach((b) => { b.onclick = () => { touch(); q.picked.push(+b.dataset.b); show(); }; });
    app.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { touch(); q.picked.splice(+b.dataset.a, 1); show(); }; });
    if ($('b-py')) $('b-py').onclick = () => { q.pyShown = !q.pyShown; show(); };
    if ($('b-undo')) $('b-undo').onclick = () => { touch(); q.picked.pop(); show(); };
    if ($('b-reset')) $('b-reset').onclick = () => { touch(); q.picked = []; show(); };
    if ($('b-check')) $('b-check').onclick = () => {
      const got = q.picked.map((k) => q.bank[k].t);
      if (got.join('') === target) {
        q.solved = true;
        q.checked = got.map(() => true);
        if (q.attempts === 0) { score++; q.msg = '정답입니다! 👏'; }
        else { missed.push(q); q.msg = '정답입니다. (처음에 틀려서 점수에는 포함되지 않아요)'; }
        speak(q.line.zh);   // 정답이면 완성된 문장을 중국어로 읽어 준다(원문으로 찾아야 녹음 파일이 나온다)
      } else {
        q.attempts++;
        q.checked = got.map((t, p) => t === q.tokens[p]);
        q.msg = `아쉬워요. 초록색은 자리가 맞는 단어, 빨간색은 다시 생각해 볼 단어입니다.${q.attempts >= 2 ? ' 막히면 ‘정답 보기’를 눌러도 됩니다.' : ''}`;
      }
      show();
    };
    if ($('b-reveal')) $('b-reveal').onclick = () => {
      const taken = new Set();
      q.picked = q.tokens.map((t) => {
        const k = q.bank.findIndex((b, idx) => b.t === t && !taken.has(idx));
        taken.add(k);
        return k;
      });
      q.solved = true;
      q.checked = q.picked.map(() => true);
      q.msg = '정답을 확인했습니다. 소리 내어 한 번 읽어 보세요.';
      missed.push(q);
      show();
    };
    if ($('b-next')) $('b-next').onclick = () => { i++; show(); };
  };

  const result = () => {
    const pct = Math.round((score / qs.length) * 100);
    session.checkScore = pct;
    markDone(st);
    const review = missed.length
      ? `<h3>다시 볼 문장</h3>${missed.map((q) => `<div class="example">
          <span class="hanzi sm">${esc(q.line.zh)}</span> <button class="icon" data-say="${esc(q.line.zh)}">🔊</button>
          <div class="py">${esc(q.line.py)}</div><div class="ko">${esc(q.line.ko)}</div></div>`).join('')}`
      : '';
    app.innerHTML = frame(`<div class="center"><div class="resultpanda">${pandaFace(moodOf(score, qs.length))}</div><h2>${score} / ${qs.length} (${pct}점)</h2>
      <p class="muted">${pct >= 80 ? '훌륭해요! 👏' : '틀린 문장은 아래에서 다시 읽어 보세요.'}</p></div>
      ${review}
      <div class="row"><button id="nx" class="primary">계속 →</button></div>`);
    document.getElementById('nx').onclick = next;
  };
  show();
}

// 학습 도중 돌아가기: 미리 보기/다시 학습은 바로 차시 화면으로, 오늘 진도 학습은 확인 후 홈으로
// 아직 끝내지 않은 일차가 있는데 그 뒤 일차를 열려고 할 때 경고
async function warnIncomplete(target) {
  const c = S.cursor, cw = weekOf(c), cd = dayOf(c);
  const data = await getJSON(weekPath(cw));
  const prog = S.progress && S.progress.cursor === c ? S.progress.done : [];
  const left = data ? buildSteps(data, dayTypesOf(cw)[cd], false, false).filter((x) => !x.opt && !prog.includes(stepKey(x))).map((x) => x.title) : [];
  const msg = `⚠️ ${cw}주차 ${cd + 1}일차(${dayTypesOf(cw)[cd].label})를 아직 마치지 않았어요.\n` +
    (left.length ? `남은 단계: ${left.join(' · ')}\n` : '') +
    `\n각 일차의 모든 단계를 완료해야 다음 일차로 넘어갈 수 있고 진척률에 반영됩니다.\n\n[확인] 지금 일차를 이어서 학습\n[취소] 선택한 일차를 미리 보기만 하기(진척률 미반영)`;
  return (await askConfirm(msg)) ? startSession(false) : startSession(false, target);
}

async function exitSession() {
  if (!session) return go('home');
  const { free, week } = session;
  if (session.extra) return go('home');
  if (free) return renderWeek(week);
  if (!(await askConfirm('학습을 중단하고 홈으로 돌아갈까요?\n(완료한 단계는 저장되며, 모든 단계를 마쳐야 오늘 진도에 반영됩니다)'))) return;
  go('home');
}

// 「더 하기」 세션(진도·도장과 상관없음): 일차 완료 화면에서 체크한 것을 순서대로 이어서 한다(2026-12-22).
// 하나를 마치면 다음 것으로 자동으로 넘어가고, 다 마치면 완료 화면에서 다음 일차로. 도중에 나가면 그냥 다음 일차부터.
function startExtra(sts, type, week, opt = {}) {
  sts = Array.isArray(sts) ? sts : [sts];
  session = { steps: sts.map((st) => ({ ...st, done: false })), i: 0, type, practice: false, free: true, extra: true, week, checkScore: null, lex: opt.lex || null, bam0: B().total, fromReal: !!opt.fromReal };
  renderStep();
}
// 중국어 격려 팝업(2027-01-02): 한 주(6일차)를 마친 날, 그 주가 단계의 마지막 주면 단계를 마친 날. 한 번만(S.cheer).
function zhCheerCheck() {
  if (!curriculum || S.cursor % DAYS_PER_WEEK) return;
  const w = S.cursor / DAYS_PER_WEEK, seen = (S.cheer = S.cheer || {}), li = levelIdxOfWeek(w), sg = curriculum.stages[li];
  let m = null;
  if (S.cursor >= TOTAL_SESSIONS && !seen.zall) { seen.zall = 1; m = { emo: '🎉', title: '전 과정을 마쳤어요!', body: `${w}주, 정말 수고 많으셨어요.` }; }
  else if (sg && sg.to === w && !seen['zs' + li]) { seen['zs' + li] = 1; const nx = curriculum.stages[li + 1]; m = { emo: '🏅', title: `${LV(li).name} 단계를 마쳤어요!`, body: nx ? `다음은 ${LV(li + 1).name} 단계예요.` : '' }; }
  else if (!seen['zw' + w]) m = { emo: '📗', title: `${w}주차를 마쳤어요!`, body: '한 주 분량을 다 채웠어요.' };
  seen['zw' + w] = 1; save();
  if (m) setTimeout(() => cheerPop(m), 900);
}
function finish() {
  const { practice, free, week } = session;
  if (session.extra) {
    const more = session.fromReal && S.cursor < TOTAL_SESSIONS;
    app.innerHTML = `<section class="panel center"><div class="resultpanda">${pandaFace('love')}</div><h2>더 하기 완료! 👍</h2>
      <p class="muted">${session.steps.map((x) => esc(x.title)).join(' · ')}까지 해냈어요.</p>
      <div class="row">${more ? '<button id="again">다음 일차 이어서 학습 →</button>' : ''}<button id="home" class="primary">홈으로</button></div></section>`;
    document.getElementById('home').onclick = () => go('home');
    const ag = document.getElementById('again'); if (ag) ag.onclick = () => startSession(false);
    session = null;
    return;
  }
  const req = session.steps.filter((x) => !x.opt), extras = session.steps.filter((x) => x.opt && !x.done), dType = session.type;
  let bamLines = [];
  if (!practice && !free) {
    if (session.type.id === 'check' && session.checkScore !== null) S.checks[week] = session.checkScore;
    if (session.type.id === 'check' && session.hskScore != null) { S.hsk = S.hsk || {}; S.hsk[week] = session.hskScore; }
    S.completed[todayStr()] = (Number(S.completed[todayStr()]) || 0) + 1;
    S.cursor++;
    S.progress = null;
    save();
    bamLines = bamOnFinish(week, session.type.id, session.checkScore, session.hskScore);
    const skp = streakPay('zh'); if (skp) bamLines.push(`${streakToday('zh').n}일 연속 보너스 +${skp}`);
    zhCheerCheck();
  }
  const bamNew = bamUpkeep();
  const bamGain = B().total - (session.bam0 || 0);
  if (typeof cloudSync === 'function') {
    cloudSync({ kind: practice ? 'practice' : free ? 'free' : 'real', week, day: session.type.id, dayNo: (practice || free) ? null : ((S.cursor - 1) % DAYS_PER_WEEK) + 1, score: session.checkScore });
  }
  const title = practice ? '복습 완료! 👍' : free ? '학습 완료! 👍' : '오늘 학습 완료! 🎉';
  const todayN = Number(S.completed[todayStr()]) || 0;
  const more = !practice && !free && S.cursor < TOTAL_SESSIONS;
  const note = free ? '<p class="muted">현재 진도가 아닌 차시여서 진척률에는 반영되지 않았습니다.</p>'
    : practice ? '' : `<p>연속 학습 <b>${streak()}일</b> · 오늘 <b>${todayN}일차</b> 완료</p>`;
  const real = !practice && !free;
  app.innerHTML = `<section class="panel center${real ? ' lessonend' : ''}">
    ${real ? `<h2 class="le-title">오늘 칸을 다 채웠어요</h2><div class="le-seals">${req.map((x, k) => sealHTML(x, k === req.length - 1 ? 'pop' : '')).join('')}</div>` : `<div class="resultpanda">${pandaFace('love')}</div><h2>${title}</h2>`}
    ${note}
    ${bamGain > 0 ? `<p class="bam-gain">${BAM.icon} <b>+${bamGain} ${BAM.name}</b></p><div class="muted small">${bamLines.map(esc).join(' · ')}</div>` : ''}
    ${bamNew.map((m) => `<p class="muted small">${esc(m)}</p>`).join('')}
    ${real && extras.length ? `<div class="le-more"><b>더 하기 (선택)</b><div class="row">${extras.map((x, k) => `<label class="le-x"><input type="checkbox" data-extra="${k}" checked><span>${esc(x.title)} (${x.min}분)</span></label>`).join('')}</div>
      <button type="button" id="le-xgo" class="le-xgo primary">고른 것 이어서 학습 →</button></div>` : ''}
    <div class="row">
      ${free ? '<button id="toweek">차시 화면으로</button>' : ''}
      ${more ? '<button id="again">다음 일차 이어서 학습 →</button>' : ''}
      <button id="home" class="primary">홈으로</button>
    </div>
  </section>`;
  const xgo = document.getElementById('le-xgo'), lex = session.lex;
  if (xgo) {
    const boxes = [...app.querySelectorAll('[data-extra]')];
    const upd = () => { const n = boxes.filter((x) => x.checked).length, m = boxes.reduce((t, x) => t + (x.checked ? extras[+x.dataset.extra].min : 0), 0); xgo.disabled = !n; xgo.textContent = n ? `고른 ${n}개 이어서 학습 (${m}분) →` : '할 것을 골라 주세요'; };
    boxes.forEach((x) => x.addEventListener('change', upd)); upd();
    xgo.onclick = () => { const sel = boxes.filter((x) => x.checked).map((x) => extras[+x.dataset.extra]); if (sel.length) startExtra(sel, dType, week, { fromReal: true, lex }); };
  }
  document.getElementById('home').onclick = () => go('home');
  const tw = document.getElementById('toweek');
  if (tw) tw.onclick = () => renderWeek(week);
  const ag = document.getElementById('again');
  if (ag) ag.onclick = () => startSession(false);
  session = null;
}

/* ============ 화면: 로드맵 / 기록 / 녹음 ============ */
// 주차별 제목(theme) 모으기: 로드맵 툴팁에 사용
async function loadThemes() {
  const themes = {};
  for (let n = 1; n <= TOTAL_WEEKS; n++) {
    const d = await getJSON(weekPath(n));
    if (d) themes[n] = d.theme;
    else if (!window.CN_DATA) break; // 파일 방식에서는 주차가 이어져 있으므로 첫 빈 주차에서 멈춤
  }
  return themes;
}

let rmOpen = null;   // 펼친 챕터(레벨) 번호들
async function renderRoadmap() {
  if (curSubject() === 'bi') return renderBiRoadmap();
  if (curSubject() === 'ma' && typeof renderMaRoadmap === 'function') return renderMaRoadmap();
  if (curSubject() !== 'zh') return blankView();
  const tk = ++viewToken;
  hideTip();
  const themes = await loadThemes();
  if (tk !== viewToken) return;
  const cur = Math.min(weekOf(S.cursor), TOTAL_WEEKS), curLv = levelIdxOfWeek(cur), dayN = (S.cursor % DAYS_PER_WEEK) + 1;
  if (!rmOpen) rmOpen = new Set([curLv]);
  const chapters = curriculum.stages.map((st, i) => {
    const L = LV(i), total = st.to - st.from + 1, done = Math.max(0, Math.min(total, cur - st.from)), open = rmOpen.has(i);
    const pct = Math.round((done / total) * 100);
    let path = '';
    if (open) {
      const rows = [];
      for (let n = st.from, k = 0; n <= st.to; n++, k++) {
        const x = 0.5 + 0.36 * Math.sin(k * 0.95), st2 = n < cur ? (n * DAYS_PER_WEEK <= skipN() && n * DAYS_PER_WEEK <= S.cursor ? 'done skip' : 'done') : n === cur ? 'now' : themes[n] ? 'next' : 'lock';
        const left = x < 0.5;
        const label = `<span class="rm-lb${left ? '' : ' r'}" style="${left ? `left:calc(${x} * (100% - 56px) + 64px)` : `right:calc(${1 - x} * (100% - 56px) + 64px)`}"><b>${n}주차</b>${themes[n] ? esc(themes[n]) : '준비 중'}${st2 === 'now' ? `<em>지금 ${dayN}일차</em>` : ''}</span>`;
        rows.push(`<div class="rm-row"><button type="button" class="rm-n ${st2}" data-week="${n}" style="left:calc(${x} * (100% - 56px))" aria-label="${n}주차 ${esc(themes[n] || '준비 중')}">${st2 === 'done skip' ? '↷' : st2 === 'done' ? '✓' : st2 === 'lock' ? '🔒' : st2 === 'now' ? '▶' : n}</button>${label}</div>`);
      }
      path = `<div class="rm-path">${rows.join('')}<div class="rm-end">🏁 ${esc(st.hsk)} 목표: ${esc(st.goal)}</div></div>`;
    }
    return `<section class="rm-ch${i === curLv ? ' cur' : ''}" style="--lc:${L.color};--lt:${L.tint}">
      <button type="button" class="rm-hd" data-ch="${i}" aria-expanded="${open}">
        <span class="lvi">${L.icon}</span>
        <span class="rm-tx"><b>${L.name} · ${esc(st.title)}</b><small>${esc(st.hsk)} · ${st.from}~${st.to}주차</small><span class="rm-pg"><i style="width:${pct}%"></i></span></span>
        <span class="rm-cnt">${done}/${total}<small>${pct}%</small></span><span class="rm-car">${open ? '▴' : '▾'}</span>
      </button>${path}</section>`;
  }).join('');
  app.innerHTML = `
    <section class="panel rm-top"><h2>2년 로드맵 <small>(${cur} / ${TOTAL_WEEKS}주차)</small></h2>
      <p class="hint">챕터를 눌러 펼치고, 동그라미를 누르면 그 주차로 이동해요. 지금 위치는 <b>${cur}주차 ${dayN}일차</b>예요.</p>
      <button class="lesson" id="rm-pre">🌱 0주차 · 사전학습 (병음·4성) — 진도 제외</button>
      ${skipN() ? `<p class="muted small">↷ 표시는 건너뛴 주차예요(${S.skip.week}주차부터 시작). 눌러서 자유롭게 공부할 수 있어요.</p>` : ''}
      <button type="button" class="pb-link" id="rm-start">시작 위치 바꾸기 ›</button></section>
    ${chapters}`;
  const rp = document.getElementById('rm-pre'); if (rp) rp.onclick = () => renderPre();
  const rs = document.getElementById('rm-start'); if (rs) rs.onclick = () => renderStartPick();
  app.querySelectorAll('[data-ch]').forEach((b2) => { b2.onclick = () => { const i = +b2.dataset.ch; if (rmOpen.has(i)) rmOpen.delete(i); else rmOpen.add(i); renderRoadmap(); }; });
  const nowEl = app.querySelector('.rm-n.now'); if (nowEl && !window.__rmScrolled) { window.__rmScrolled = true; setTimeout(() => nowEl.scrollIntoView({ block: 'center' }), 80); }
}

let anP = '7';   // 학습량 기간: 7 / 30 / 12주
const anKey = (off) => addDays(todayStr(), -off);
function anBars(vals, labels, cls) {   // 막대 그래프(div)
  const mx = Math.max(1, ...vals);
  return `<div class="an-bars ${cls || ''}">${vals.map((v, k) => `<div class="an-b"><i style="height:${Math.round((v / mx) * 100)}%" class="${v ? '' : 'z'}"></i><em>${v || ''}</em><span>${labels[k]}</span></div>`).join('')}</div>`;
}
function anHtml(recCount) {
  const t = todayStr(), cards = Object.values(S.srs).filter((c) => !c.t), done = (d) => Number(S.completed[d]) || 0;
  const days = Object.keys(S.completed).filter((d) => done(d));
  const totalSess = days.reduce((a, d) => a + done(d), 0), pct = Math.round((S.cursor / TOTAL_SESSIONS) * 1000) / 10;
  const month = days.filter((d) => d.startsWith(t.slice(0, 7))).length;
  const wkDays = Array.from({ length: 7 }, (_, k) => done(anKey(k))).filter(Boolean).length;
  let vals = [], labs = [], sum = 0, unit = '';
  if (anP === '12') {
    for (let w = 11; w >= 0; w--) { let v = 0; for (let k = 0; k < 7; k++) v += done(anKey(w * 7 + k)); vals.push(v); labs.push(w === 0 ? '이번' : `${w}주전`); sum += v; }
    unit = '주별 학습 일차';
  } else {
    const n = anP === '30' ? 30 : 7;
    for (let k = n - 1; k >= 0; k--) { const d = anKey(k), v = done(d); vals.push(v); const dd = new Date(d + 'T00:00:00'); labs.push(n === 7 ? `${dd.getMonth() + 1}/${dd.getDate()}` : (dd.getDate() % 5 === 0 || k === 0 ? String(dd.getDate()) : '')); sum += v; }
    unit = '일별 학습 일차';
  }
  const wd = new Date(t + 'T00:00:00').getDay(), cols = [], rested = (S.bam && S.bam.rested) || {};
  for (let c = 15; c >= 0; c--) { const col = []; for (let r = 0; r < 7; r++) { const off = c * 7 + (wd - r); if (off < 0) { col.push(null); continue; } const d = anKey(off), v = done(d); col.push({ d, v, sun: isSunday(d), rest: !!rested[d] }); } cols.push(col); }
  const heat = `<div class="an-heat">${cols.map((col) => `<div>${col.map((x) => x ? `<i class="h${Math.min(3, x.v)}${x.v ? '' : x.rest ? ' rest' : x.sun ? ' sun' : ''}" title="${x.d} · ${x.v}일차"></i>` : '<i class="nil"></i>').join('')}</div>`).join('')}</div>`;
  const nNew = cards.filter((c) => (c.box || 0) <= 1).length, nMid = cards.filter((c) => c.box === 2).length, nOk = cards.filter((c) => c.box >= 3).length, tot = Math.max(1, cards.length);
  const byWk = {}; cards.forEach((c) => { const w = c.wk || 0; const o = (byWk[w] = byWk[w] || { n: 0, ok: 0 }); o.n++; if (c.box >= 3) o.ok++; });
  const wkRows = Object.keys(byWk).map(Number).filter((w) => w > 0).sort((a, b) => b - a).slice(0, 8).map((w) => `<div class="an-hr"><span>${w}주차</span><div class="an-hb"><i style="width:${Math.round((byWk[w].ok / byWk[w].n) * 100)}%"></i></div><b>${byWk[w].ok}/${byWk[w].n}</b></div>`).join('');
  const chk = S.checks || {}, hs = S.hsk || {}, wks = [...new Set([...Object.keys(chk), ...Object.keys(hs)].map(Number))].sort((a, b) => a - b).slice(-12);
  const avg = (o) => { const v = Object.values(o).filter((x) => typeof x === 'number'); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  const scoreChart = wks.length ? `<div class="an-bars two">${wks.map((w) => `<div class="an-b"><div class="pr"><i class="c1" style="height:${chk[w] != null ? chk[w] : 0}%"></i><i class="c2" style="height:${hs[w] != null ? hs[w] : 0}%"></i></div><span>${w}</span></div>`).join('')}</div>
    <div class="an-key"><span><i class="c1"></i>주간 점검 ${avg(chk) != null ? '평균 ' + avg(chk) + '점' : ''}</span><span><i class="c2"></i>HSK 모의 ${avg(hs) != null ? '평균 ' + avg(hs) + '점' : ''}</span></div>` : '<p class="muted">아직 주간 점검·HSK 모의 점수가 없어요.</p>';
  const KIND = { build: '문장 만들기 게임', hsk: 'HSK 모의 문제' }, gr = S.gameRec || {}, byKind = {};
  Object.entries(gr).forEach(([k, v]) => { const kd = k.split('-')[0]; if (!KIND[kd] || !v || !(v.t || []).length) return; const o = (byKind[kd] = byKind[kd] || { all: [], wk: {} }); const w = +((k.match(/-w(\d+)-/) || [])[1] || 0); o.all.push(...v.t); (o.wk[w] = o.wk[w] || []).push(...v.t); });
  const gameRows = Object.entries(byKind).map(([kd, o]) => `<div class="an-gk"><b>${KIND[kd]}</b><span>${o.all.length}회 · 최고 ${grFmt(Math.min(...o.all))} · 평균 ${grFmt(o.all.reduce((a, b) => a + b, 0) / o.all.length)}</span>
    ${Object.keys(o.wk).map(Number).sort((a, b) => b - a).slice(0, 4).map((w) => { const l = o.wk[w]; return `<div class="an-hr"><span>${w}주차</span><div class="an-hb t"><i style="width:${Math.min(100, Math.round((Math.min(...l) / Math.max(...l)) * 100))}%"></i></div><b>${l.length}회 · ${grFmt(Math.min(...l))}</b></div>`; }).join('')}</div>`).join('');
  const bd = B().daily || {}, bv = [], bl = [];
  for (let k = 13; k >= 0; k--) { const d = anKey(k), v = Object.values(bd[d] || {}).reduce((a, b) => a + b, 0); bv.push(v); const dd = new Date(d + 'T00:00:00'); bl.push(k % 2 === 0 ? String(dd.getDate()) : ''); }
  const ring = `<svg viewBox="0 0 44 44" class="an-ring"><circle cx="22" cy="22" r="18" class="g"/><circle cx="22" cy="22" r="18" class="v" stroke-dasharray="${(Math.min(100, pct) / 100) * 113.1} 113.1"/><text x="22" y="26" text-anchor="middle">${Math.round(pct)}%</text></svg>`;
  return `<section class="panel an">
      <h2>학습 분석</h2>
      <div class="an-kpis"><div class="an-kpi ring">${ring}<small>전체 진척</small></div><div class="an-kpi"><b>${streak()}</b><small>연속 학습일</small></div><div class="an-kpi"><b>${longestStreak()}</b><small>최장 기록</small></div><div class="an-kpi"><b>${days.length}</b><small>총 학습일</small></div></div>
      <p class="an-sub">이번 달 <b>${month}</b>일 · 최근 7일 중 <b>${wkDays}</b>일 · 총 <b>${totalSess}</b>일차 완료 · 하루 평균 <b>${days.length ? (totalSess / days.length).toFixed(1) : '0'}</b>일차 · 녹음 <b>${recCount}</b>개</p>
    </section>
    <section class="panel an"><div class="an-hd"><h3>${unit}</h3><div class="an-ch">${[['7', '7일'], ['30', '30일'], ['12', '12주']].map(([k, t2]) => `<button type="button" data-anp="${k}" class="${anP === k ? 'on' : ''}">${t2}</button>`).join('')}</div></div>
      <p class="an-sub">기간 합계 <b>${sum}</b>일차</p>${anBars(vals, labs)}</section>
    <section class="panel an"><h3>학습 달력 <small>최근 16주</small></h3>${heat}<div class="an-key"><span><i class="h1"></i>1일차</span><span><i class="h3"></i>3일차 이상</span><span><i class="rest"></i>쉬어가기</span><span><i class="sun"></i>일요일</span></div></section>
    <section class="panel an"><h3>단어 숙련도 <small>배운 단어 ${cards.length}개</small></h3>
      <div class="an-stack"><i class="s1" style="width:${(nNew / tot) * 100}%"></i><i class="s2" style="width:${(nMid / tot) * 100}%"></i><i class="s3" style="width:${(nOk / tot) * 100}%"></i></div>
      <div class="an-key"><span><i class="s1"></i>새로 배움 ${nNew}</span><span><i class="s2"></i>익히는 중 ${nMid}</span><span><i class="s3"></i>익숙 ${nOk}</span></div>
      ${wkRows ? `<p class="an-sub">주차별 익숙한 단어</p>${wkRows}` : ''}</section>
    <section class="panel an"><h3>점수 추이 <small>주차별</small></h3>${scoreChart}</section>
    <section class="panel an"><h3>시간 기록 <small>게임·HSK 모의</small></h3>${gameRows || '<p class="muted">문장 게임이나 HSK 모의 문제를 끝까지 풀면 시간이 기록돼요.</p>'}</section>
    <section class="panel an"><h3>밤부 <small>최근 14일 획득</small></h3>${anBars(bv, bl, 'bam')}<p class="an-sub">현재 <b>${B().bal}</b> · 누적 획득 <b>${B().total}</b></p></section>`;
}

async function renderStats() {
  if (curSubject() !== 'zh') return blankView();
  const tk = ++viewToken;
  let recCount = '-';
  try { recCount = (await listRecs()).length; } catch (e) { /* 녹음 저장소 사용 불가 */ }
  if (tk !== viewToken) return;
  app.innerHTML = anHtml(recCount) + `
    <section class="panel bk">
      <h2>학습 기록 백업 · 복원</h2>
      <p class="hint">앱 파일을 새로 덮어써도 같은 브라우저(Chrome/Edge)에서 열면 기록은 그대로 남습니다. 다만 브라우저 방문 기록·사이트 데이터를 지우거나 다른 브라우저·PC로 옮길 때를 대비해 가끔 백업해 두세요.</p>
      <div class="row">
        <button id="bk-out">⬇ 백업 파일 저장 (진도 + 녹음)</button>
        <button id="bk-in">⬆ 백업에서 복원</button>
        <input type="file" id="bk-file" accept=".json,application/json" hidden>
      </div>
      <textarea id="bk-text" rows="3" placeholder="백업 내용이 여기에 표시됩니다. 파일 저장이 안 되는 화면(일부 휴대폰 앱)에서는 이 내용을 복사해 두었다가, 복원할 때 여기에 붙여 넣고 '복원'을 누르세요." spellcheck="false"></textarea>
      <p class="build-msg" id="bk-msg"></p>
    </section>
    <section class="panel bk">
      <button id="reset">진도 초기화</button>
      <p class="hint">진도 초기화는 학습 기록만 지우며, 녹음은 '녹음' 탭에서 따로 삭제합니다.</p>
    </section>`;
  app.querySelectorAll('[data-anp]').forEach((b3) => { b3.onclick = () => { anP = b3.dataset.anp; renderStats(); }; });
  const bkMsg = (t, cls) => { const m = document.getElementById('bk-msg'); m.textContent = t; m.className = 'build-msg ' + (cls || ''); };
  document.getElementById('bk-out').onclick = async () => {
    try {
      const recs = [];
      for (const r of await listRecs().catch(() => [])) {
        const { id, blob, ...rest } = r;
        recs.push({ ...rest, type: blob.type, data: await blobToDataURL(blob) });
      }
      const json = JSON.stringify({ app: 'cn-study', version: 1, saved: new Date().toISOString(), state: S, recs });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = `중국어학습-백업-${todayStr()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      document.getElementById('bk-text').value = json;
      bkMsg(`백업 파일을 저장했습니다. (진도 ${S.cursor}일차 완료, 녹음 ${recs.length}개)`, 'good');
    } catch (e) { bkMsg('백업에 실패했습니다: ' + e.message, 'bad'); }
  };
  const doRestore = async (text) => {
    try {
      const b = JSON.parse(text);
      if (b.app !== 'cn-study' || !b.state) throw new Error('이 앱의 백업 파일이 아닙니다.');
      if (!(await askConfirm(`백업(${b.saved ? b.saved.slice(0, 10) : '날짜 미상'}, ${b.state.cursor}일차 완료)으로 복원할까요?\n현재 학습 기록은 백업 내용으로 바뀌고, 백업의 녹음이 추가됩니다.`))) return;
      S = Object.assign(defaultState(), migrateState(b.state));
      save();
      let n = 0;
      for (const r of b.recs || []) {
        const { data, type, ...rest } = r;
        await saveRec({ ...rest, blob: await (await fetch(data)).blob() }); n++;
      }
      bkMsg(`복원했습니다. (진도 ${S.cursor}일차, 녹음 ${n}개 추가)`, 'good');
    } catch (err) { bkMsg('복원에 실패했습니다: ' + err.message, 'bad'); }
  };
  document.getElementById('bk-in').onclick = () => {
    const t = document.getElementById('bk-text').value.trim();
    if (t) doRestore(t); else document.getElementById('bk-file').click();
  };
  document.getElementById('bk-file').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) doRestore(await f.text());
  };
  document.getElementById('reset').onclick = async () => {
    if (await askConfirm('모든 학습 기록을 지우고 처음부터 시작할까요? (녹음은 유지됩니다)')) {
      S = defaultState();
      save();
      go('home');
    }
  };
}

function lineInfo(week, zh) {
  const d = cache[weekPath(week)];
  if (!d) return null;
  return [...d.sentences, ...d.dialogue].find((l) => l.zh === zh) || null;
}

async function renderRecordings() {
  if (curSubject() !== 'zh') return blankView();
  const tk = ++viewToken;
  stopRec();
  session = null;
  let recs = [], err = '';
  try {
    recs = await listRecs();
  } catch (e) {
    err = '<p class="muted">이 브라우저에서는 녹음 보관함을 사용할 수 없습니다. (시크릿 모드이거나 저장이 차단되어 있을 수 있습니다)</p>';
  }
  const byWeek = {};
  recs.forEach((r) => { (byWeek[r.week] = byWeek[r.week] || []).push(r); });
  const weeks = Object.keys(byWeek).map(Number).sort((a, b) => a - b);
  await Promise.all(weeks.map((w) => getJSON(weekPath(w))));
  if (tk !== viewToken) return;

  const groups = weeks.map((w) => {
    const bySentence = {};
    byWeek[w].forEach((r) => { (bySentence[r.zh] = bySentence[r.zh] || []).push(r); });
    const theme = cache[weekPath(w)] ? ' · ' + esc(cache[weekPath(w)].theme) : '';
    const items = Object.entries(bySentence).map(([zh, list]) => {
      const info = lineInfo(w, zh);
      list.sort((a, b) => b.created - a.created);
      return `<div class="rec-group">
        <div><span class="hanzi sm">${esc(zh)}</span> <button class="icon" data-say="${esc(zh)}">🔊</button></div>
        ${info ? `<div class="py">${esc(info.py)}</div><div class="ko">${esc(info.ko)}</div>` : ''}
        ${list.map(recItemHTML).join('')}
      </div>`;
    }).join('');
    return `<h3 class="rec-week">${w}주차${theme}</h3>${items}`;
  }).join('');

  app.innerHTML = `<section class="panel" id="recview">
    <h2>녹음 보관함 <span class="muted small">(${recs.length}개)</span></h2>
    <p class="hint">녹음은 이 브라우저에만 저장됩니다. 브라우저 데이터를 지우면 함께 사라지니, 보관할 녹음은 ⬇로 파일에 저장해 두세요.</p>
    ${err}
    ${groups || '<p class="muted">아직 녹음이 없습니다. 차시 화면이나 오늘의 ‘핵심 문장’에서 ⏺ 녹음을 눌러 보세요.</p>'}
  </section>`;
}

/* ============ 사전학습(0주차): 한어병음·4성 기초 — 진도/진척률에 포함되지 않는 별도 과정 ============ */
const toneSvg = (lv) => {   // 5단계 음높이(5가 가장 높음) 궤적 그림
  const y = (n) => 44 - (n - 1) * 10;
  const pts = lv.map((n, k) => `${8 + k * (64 / (lv.length - 1))},${y(n)}`).join(' ');
  return `<svg class="tonesvg" viewBox="0 0 80 50" aria-hidden="true"><line x1="4" y1="46" x2="76" y2="46" stroke="currentColor" stroke-opacity=".18"/><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
};
const preTable = (rows) => `<table class="pretable">${rows.map((r, k) => `<tr>${r.map((c) => k ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table>`;

const PRE_LESSONS = [
  { id: 1, title: '중국어 소리의 구조', min: 8,
    pages: [
      `<h3>한어병음(汉语拼音)이란?</h3><p>한자의 <b>발음을 알파벳으로 적은 표기</b>입니다. 중국어 발음을 배우는 첫 번째 열쇠예요.</p><p>한 글자는 보통 <b>한 음절</b>이고, 음절은 세 부분으로 이루어집니다.</p><div class="prebox"><b>성모</b>(첫 자음) + <b>운모</b>(나머지 모음 부분) + <b>성조</b>(소리의 높낮이)</div><p class="hint">예) 妈 <b>mā</b> = m(성모) + a(운모) + ˉ(1성)</p>`,
      `<h3>성모가 없는 음절도 있어요</h3><p>爱 <b>ài</b>, 我 <b>wǒ</b>(w는 u를 자음처럼 쓴 것), 二 <b>èr</b>처럼 처음부터 모음으로 시작하는 글자도 있습니다.</p><h3>한국어와 가장 다른 점</h3><p>한국어는 높낮이로 뜻이 바뀌지 않지만, 중국어는 <b>같은 소리도 높낮이(성조)가 다르면 다른 말</b>이 됩니다.</p><div class="prebox">mā 妈 엄마 · má 麻 삼 · mǎ 马 말 · mà 骂 꾸짖다</div>`,
      `<h3>이 사전학습의 순서</h3><ol><li>중국어 소리의 구조(지금)</li><li>4성과 경성</li><li>성조 표기 규칙</li><li>운모(모음)</li><li>성모(자음)</li><li>성조 변화</li><li>종합 점검</li></ol><p class="hint">각 과는 설명 → 소리 따라 하기 → 퀴즈 순서이며, 한 과에 약 10분 걸립니다. 소리는 🔊 버튼으로 들어 보세요.</p>` ],
    drill: [ { zh: '你好', py: 'nǐ hǎo', ko: '안녕하세요' }, { zh: '谢谢', py: 'xièxie', ko: '감사합니다' }, { zh: '再见', py: 'zàijiàn', ko: '안녕히 가세요' }, { zh: '爱', py: 'ài', ko: '사랑(하다)' }, { zh: '我', py: 'wǒ', ko: '나' } ],
    quiz: [
      { p: '妈 mā 에서 성모(첫 자음)는?', o: ['m', 'a', 'ā', 'mā'], a: 0 },
      { p: '중국어 한 글자는 보통 몇 음절일까요?', o: ['1음절', '2음절', '3음절', '정해져 있지 않다'], a: 0 },
      { p: '음절을 이루는 세 요소가 아닌 것은?', o: ['받침', '성모', '운모', '성조'], a: 0 },
      { p: '爱 ài 처럼 자음 없이 모음으로 시작하는 음절을 뭐라고 할까요?', o: ['성모가 없는 음절', '틀린 표기', '경성', '3성'], a: 0 } ] },

  { id: 2, title: '4성과 경성', min: 12,
    pages: [
      `<h3>성조는 네 가지 + 가볍게(경성)</h3>${preTable([['성조', '소리 모양', '느낌'],
        ['1성 ā', toneSvg([5, 5]), '높고 평평하게 길게 ("아~")'],
        ['2성 á', toneSvg([3, 5]), '중간에서 위로 쭉 올림 ("아?" 되묻듯)'],
        ['3성 ǎ', toneSvg([2, 1, 4]), '낮게 푹 내려갔다 살짝 올림 ("아…")'],
        ['4성 à', toneSvg([5, 1]), '높은 곳에서 뚝 떨어뜨림 ("아!" 꾸짖듯)']])}<p class="hint">경성은 짧고 가볍게 읽으며 성조 표시가 없습니다. 예) 妈妈 māma</p>`,
      `<h3>듣고 구별해 보세요</h3><p>눌러서 들어 보고 손이나 목소리로 높낮이를 그려 보세요.</p><div class="tonegrid"><button data-say="妈"><b>mā</b><small>1성 · 엄마</small></button><button data-say="麻"><b>má</b><small>2성 · 삼</small></button><button data-say="马"><b>mǎ</b><small>3성 · 말</small></button><button data-say="骂"><b>mà</b><small>4성 · 꾸짖다</small></button></div><p class="hint">3성은 실제 대화에서 끝까지 올리지 않고 낮게 시작해 끝만 살짝 올리는 경우가 많습니다.</p>`,
      `<h3>성조 하나로 뜻이 갈려요</h3>${preTable([['글자', '병음', '뜻'], ['买', 'mǎi', '사다'], ['卖', 'mài', '팔다'], ['水', 'shuǐ', '물'], ['睡', 'shuì', '자다']])}<p class="hint">특히 買(사다)/卖(팔다)는 성조가 틀리면 반대 뜻이 됩니다.</p>` ],
    drill: [ { zh: '妈', py: 'mā', ko: '1성 · 엄마' }, { zh: '麻', py: 'má', ko: '2성 · 삼' }, { zh: '马', py: 'mǎ', ko: '3성 · 말' }, { zh: '骂', py: 'mà', ko: '4성 · 꾸짖다' }, { zh: '买', py: 'mǎi', ko: '사다' }, { zh: '卖', py: 'mài', ko: '팔다' } ],
    quiz: [
      { say: '妈', p: '들려주는 소리의 성조는?', o: ['1성', '2성', '3성', '4성'], a: 0 },
      { say: '麻', p: '들려주는 소리의 성조는?', o: ['1성', '2성', '3성', '4성'], a: 1 },
      { say: '马', p: '들려주는 소리의 성조는?', o: ['1성', '2성', '3성', '4성'], a: 2 },
      { say: '骂', p: '들려주는 소리의 성조는?', o: ['1성', '2성', '3성', '4성'], a: 3 },
      { p: 'mǎ 의 성조는?', o: ['1성', '2성', '3성', '4성'], a: 2 },
      { p: '"뚝 떨어지는" 성조는?', o: ['4성', '1성', '2성', '3성'], a: 0 },
      { say: '卖', p: '들려주는 말은?', o: ['mài (팔다)', 'mǎi (사다)', 'mā (엄마)', 'má (삼)'], a: 0 } ] },

  { id: 3, title: '성조 표기 규칙', min: 8,
    pages: [
      `<h3>성조는 모음 위에 표시</h3><p>성조 부호는 <b>모음 위</b>에 적습니다. 모음이 여러 개일 때는 아래 순서로 정합니다.</p><ol><li><b>a</b>가 있으면 a 위에 &nbsp;(hǎo, lái, kàn)</li><li>a가 없으면 <b>o 또는 e</b> 위에 &nbsp;(gōu, xiè, lèi)</li><li><b>iu, ui</b>는 <b>뒤의 모음</b> 위에 &nbsp;(liú, duì, jiǔ)</li><li>모음이 하나면 그 모음 위에 &nbsp;(mā, nǐ)</li></ol><p class="hint">외우는 순서: a &gt; o, e &gt; i, u(둘이 같이 있으면 뒤쪽)</p>`,
      `<h3>알아 두면 편한 것</h3><ul><li><b>i</b> 위에 성조를 쓸 때는 위의 점을 없앱니다: nǐ (ni̇ ✕)</li><li><b>경성</b>은 부호를 쓰지 않습니다: māma, xièxie</li><li>키보드로는 <b>숫자</b>로 적기도 합니다: ma1 ma2 ma3 ma4 (경성은 ma5 또는 ma)</li><li>이 앱의 '병음 쓰기'에서도 숫자 입력을 쓰면 자동으로 성조 부호로 바꿔 줍니다.</li></ul>` ],
    drill: [ { zh: '好', py: 'hǎo', ko: '좋다 (a 위)' }, { zh: '来', py: 'lái', ko: '오다 (a 위)' }, { zh: '谢', py: 'xiè', ko: '감사 (e 위)' }, { zh: '对', py: 'duì', ko: '맞다 (ui → i 위)' }, { zh: '六', py: 'liù', ko: '6 (iu → u 위)' }, { zh: '九', py: 'jiǔ', ko: '9 (iu → u 위)' } ],
    quiz: [
      { p: 'hao3 에서 성조 부호는 어느 글자 위?', o: ['a', 'h', 'o'], a: 0 },
      { p: 'dui4 에서 성조 부호는?', o: ['i', 'd', 'u'], a: 0 },
      { p: 'liu2 에서 성조 부호는?', o: ['u', 'l', 'i'], a: 0 },
      { p: 'xie4 에서 성조 부호는?', o: ['e', 'i', 'x'], a: 0 },
      { p: 'gou1 에서 성조 부호는?', o: ['o', 'g', 'u'], a: 0 },
      { p: '올바른 표기는?', o: ['nǐ', 'ni̇̌', 'nī́'], a: 0 },
      { p: 'jiu3 를 성조 부호로 바르게 쓴 것은?', o: ['jiǔ', 'jǐu', 'jiu̇'], a: 0 } ] },

  { id: 4, title: '운모(모음)', min: 12,
    pages: [
      `<h3>기본 모음 6개 (단운모)</h3>${preTable([['모음', '소리 요령'], ['a', '입을 크게 벌려 "아"'], ['o', '입술을 둥글게 "오어"'], ['e', '입을 옆으로 약간, "으어"'], ['i', '"이"'], ['u', '입술을 오므려 "우"'], ['ü', '입술은 "우"처럼 오므리고 소리는 "이"']])}<p class="hint">ü는 한국어에 없는 소리예요. 입술 모양을 "우"로 둔 채 "이"를 소리 내 보세요.</p>`,
      `<h3>겹친 모음과 비음 모음</h3>${preTable([['종류', '운모', '예'], ['복운모', 'ai ei ao ou', '爱 ài · 北 běi · 好 hǎo · 手 shǒu'], ['비운모(-n)', 'an en', '看 kàn · 本 běn'], ['비운모(-ng)', 'ang eng ong', '忙 máng · 朋 péng · 中 zhōng']])}<p><b>-n</b>은 혀끝을 윗잇몸에 붙여 끝내고(ㄴ), <b>-ng</b>은 혀를 대지 않고 코로 울려 끝냅니다(ㅇ). an과 ang을 구별하세요.</p>`,
      `<h3>특별한 i, 그리고 er</h3><ul><li><b>zhi chi shi ri zi ci si</b> 에서 i는 "이"가 아니라 <b>"으"</b>에 가깝습니다. (知 zhī, 吃 chī, 是 shì, 四 sì)</li><li><b>er</b>은 혀끝을 살짝 말아 올리는 소리입니다. (二 èr, 儿 ér)</li><li><b>ü</b>가 든 글자: 女 nǚ(여자), 绿 lǜ(초록)</li></ul>` ],
    drill: [ { zh: '爱', py: 'ài', ko: '사랑' }, { zh: '北', py: 'běi', ko: '북쪽' }, { zh: '好', py: 'hǎo', ko: '좋다' }, { zh: '手', py: 'shǒu', ko: '손' }, { zh: '看', py: 'kàn', ko: '보다' }, { zh: '忙', py: 'máng', ko: '바쁘다' }, { zh: '朋', py: 'péng', ko: '벗' }, { zh: '女', py: 'nǚ', ko: '여자' }, { zh: '二', py: 'èr', ko: '2' } ],
    quiz: [
      { say: '半', p: '들려주는 소리는?', o: ['bàn', 'bàng', 'bèn', 'bèng'], a: 0 },
      { say: '棒', p: '들려주는 소리는?', o: ['bàng', 'bàn', 'bèng', 'bèn'], a: 0 },
      { say: '朋', p: '들려주는 소리는?', o: ['péng', 'pén', 'páng', 'pán'], a: 0 },
      { p: '입술은 "우", 소리는 "이"인 모음은?', o: ['ü', 'u', 'o', 'e'], a: 0 },
      { p: '-ng 로 끝나는 것은?', o: ['máng', 'kàn', 'běn', 'běi'], a: 0 },
      { p: 'shi 의 i 는 어떤 소리에 가까울까요?', o: ['"으"', '"이"', '"우"', '"아"'], a: 0 },
      { p: '女 nǚ 의 모음은?', o: ['ü', 'u', 'i', 'o'], a: 0 } ] },

  { id: 5, title: '성모(자음)', min: 14,
    pages: [
      `<h3>성모 21개를 6묶음으로</h3>${preTable([['묶음', '성모', '요령'], ['입술소리', 'b p m f', 'f는 윗니를 아랫입술에 대고'], ['혀끝소리', 'd t n l', 'l은 혀끝을 윗잇몸에'], ['목구멍소리', 'g k h', 'h는 목에서 "ㅎ"보다 강하게'], ['혓바닥소리', 'j q x', '입술을 옆으로 "이" 모양'], ['혀 말은 소리', 'zh ch sh r', '혀끝을 말아 올려서'], ['혀끝 앞소리', 'z c s', '혀끝을 윗니 뒤에 가볍게']])}`,
      `<h3>한국인이 헷갈리는 것 ①: 거센소리</h3><p><b>b p / d t / g k</b>는 쌍으로 외웁니다.</p><ul><li><b>b d g</b>: 숨을 거의 내지 않음 (한국어 ㅃ ㄸ ㄲ에 가깝게)</li><li><b>p t k</b>: 숨을 <b>세게 터뜨림</b> (ㅍ ㅌ ㅋ)</li></ul><div class="prebox">爸 bà (아빠) ↔ 怕 pà (두렵다) · 大 dà (크다) ↔ 他 tā (그)</div><p class="hint">손바닥을 입 앞에 대고 p는 바람이 느껴지고, b는 거의 안 느껴지게 해 보세요.</p>`,
      `<h3>한국인이 헷갈리는 것 ②: 혀 위치</h3><ul><li><b>j q x</b>: 입술을 옆으로 펴고 혀 앞쪽을 윗잇몸 뒤에 (九 jiǔ, 七 qī, 西 xī)</li><li><b>zh ch sh r</b>: 혀끝을 <b>말아 올림</b> (知 zhī, 吃 chī, 是 shì, 日 rì)</li><li><b>z c s</b>: 혀를 말지 않고 <b>윗니 뒤</b>에 (字 zì, 刺 cì, 四 sì)</li></ul><p><b>j q x</b> 뒤에서는 ü 의 점을 생략해 u 로 씁니다. 去 qù 는 실제로 qü 소리예요.</p>` ],
    drill: [ { zh: '爸', py: 'bà', ko: '아빠 (b)' }, { zh: '怕', py: 'pà', ko: '두렵다 (p)' }, { zh: '大', py: 'dà', ko: '크다' }, { zh: '他', py: 'tā', ko: '그' }, { zh: '哥', py: 'gē', ko: '형/오빠' }, { zh: '可', py: 'kě', ko: '~할 수 있다' }, { zh: '九', py: 'jiǔ', ko: '9' }, { zh: '七', py: 'qī', ko: '7' }, { zh: '西', py: 'xī', ko: '서쪽' }, { zh: '知', py: 'zhī', ko: '알다' }, { zh: '吃', py: 'chī', ko: '먹다' }, { zh: '是', py: 'shì', ko: '~이다' }, { zh: '四', py: 'sì', ko: '4' } ],
    quiz: [
      { say: '爸', p: '들려주는 소리는?', o: ['bà', 'pà', 'mà', 'fà'], a: 0 },
      { say: '怕', p: '들려주는 소리는?', o: ['pà', 'bà', 'mà', 'fà'], a: 0 },
      { say: '七', p: '들려주는 소리는?', o: ['qī', 'chī', 'xī', 'jī'], a: 0 },
      { say: '吃', p: '들려주는 소리는?', o: ['chī', 'qī', 'xī', 'jī'], a: 0 },
      { say: '四', p: '들려주는 소리는?', o: ['sì', 'shì', 'cì', 'zì'], a: 0 },
      { p: '숨을 세게 터뜨리는 소리는?', o: ['p t k', 'b d g', 'm n l', 'z c s'], a: 0 },
      { p: 'j q x 뒤의 u 는 실제로 어떤 소리일까요?', o: ['ü', 'u', 'o', 'e'], a: 0 },
      { p: '혀끝을 말아 올리는 묶음은?', o: ['zh ch sh r', 'z c s', 'j q x', 'b p m f'], a: 0 } ] },

  { id: 6, title: '성조 변화', min: 10,
    pages: [
      `<h3>① 3성 + 3성 → 2성 + 3성</h3><p>3성이 연달아 나오면 <b>앞의 3성을 2성으로</b> 읽습니다. 표기는 그대로 둡니다.</p><div class="prebox">你好 nǐ hǎo → <b>ní hǎo</b> · 很好 hěn hǎo → <b>hén hǎo</b> · 水果 shuǐguǒ → <b>shuíguǒ</b></div>`,
      `<h3>② 不 bù 의 변화</h3><p>뒤에 <b>4성</b>이 오면 不는 <b>bú</b>(2성)로 읽습니다.</p><div class="prebox">不是 <b>bú</b> shì · 不对 <b>bú</b> duì · 不去 <b>bú</b> qù</div><p>그 밖(1·2·3성, 경성)에서는 그대로 <b>bù</b>: 不好 bù hǎo · 不来 bù lái · 不吃 bù chī</p>`,
      `<h3>③ 一 yī 의 변화</h3><ul><li>뒤에 <b>4성</b>: <b>yí</b> — 一个 yí gè</li><li>뒤에 <b>1·2·3성</b>: <b>yì</b> — 一天 yì tiān · 一年 yì nián · 一起 yì qǐ</li><li>숫자로 세거나 끝에 올 때: 원래대로 <b>yī</b> — 一, 十一 shíyī</li></ul><p class="hint">교재 병음은 변화 전 성조(bù, yī)로 적는 경우도 많습니다. 읽을 때만 바꿔 주세요.</p>` ],
    drill: [ { zh: '你好', py: 'ní hǎo', ko: '3성+3성 → 2성+3성' }, { zh: '很好', py: 'hén hǎo', ko: '아주 좋다' }, { zh: '不是', py: 'bú shì', ko: '아니다' }, { zh: '不对', py: 'bú duì', ko: '틀리다' }, { zh: '不好', py: 'bù hǎo', ko: '좋지 않다' }, { zh: '一个', py: 'yí gè', ko: '한 개' }, { zh: '一天', py: 'yì tiān', ko: '하루' }, { zh: '一起', py: 'yì qǐ', ko: '함께' } ],
    quiz: [
      { p: '你好 를 실제로 읽는 소리는?', o: ['ní hǎo', 'nǐ hǎo', 'nī hǎo', 'ní háo'], a: 0 },
      { p: '很好 를 실제로 읽는 소리는?', o: ['hén hǎo', 'hěn hǎo', 'hēn hǎo', 'hèn hǎo'], a: 0 },
      { p: '不是 를 읽는 소리는?', o: ['bú shì', 'bù shì', 'bǔ shì', 'bū shì'], a: 0 },
      { p: '不好 를 읽는 소리는?', o: ['bù hǎo', 'bú hǎo', 'bǔ hǎo', 'bū hǎo'], a: 0 },
      { p: '一个 를 읽는 소리는?', o: ['yí gè', 'yī gè', 'yì gè', 'yǐ gè'], a: 0 },
      { p: '一天 을 읽는 소리는?', o: ['yì tiān', 'yí tiān', 'yī tiān', 'yǐ tiān'], a: 0 },
      { p: '一起 를 읽는 소리는?', o: ['yì qǐ', 'yí qǐ', 'yī qǐ', 'yǐ qǐ'], a: 0 } ] },
];

function preMerge(sp, skip) {   // 서버의 사전학습 기록과 이 기기 것을 합친다: 과별 최고점, 더 최근 점수
  S.pre = S.pre || {}; let ch = false;
  Object.entries(sp || {}).forEach(([id, v]) => {
    if (!v || typeof v !== 'object') return;
    const m = S.pre[id];
    if (!m) { S.pre[id] = { best: v.best || 0, last: v.last || 0, date: v.date || '' }; ch = true; return; }
    const best = Math.max(m.best || 0, v.best || 0), later = (v.date || '') > (m.date || '');
    if (best !== m.best || (later && (v.last !== m.last))) { m.best = best; if (later) { m.last = v.last; m.date = v.date; } ch = true; }
  });
  if (skip && !S.preSkip && !preDoneCount()) { S.preSkip = true; ch = true; }
  if (S.preSkip && preDoneCount()) { S.preSkip = false; ch = true; }
  return ch;
}
const preDoneCount = () => [1, 2, 3, 4, 5, 6, 7].filter((i) => S.pre && S.pre[i]).length;
const preBasicDone = () => PRE_LESSONS.every((l) => S.pre && S.pre[l.id]);

function renderPre() {
  if (curSubject() !== 'zh') return blankView();
  stopRec(); hideTip(); session = null; ++viewToken;
  S.pre = S.pre || {};
  if (S.preSkip && preDoneCount()) { S.preSkip = false; save(); }
  const items = [...PRE_LESSONS, { id: 7, title: '종합 점검', min: 5, final: true }];
  const n = preDoneCount(), tot = items.length, mins = items.reduce((t, l) => t + l.min, 0);
  const next = items.find((l) => !S.pre[l.id]);
  const rows = items.map((l) => {
    const d = S.pre[l.id], isNext = next && next.id === l.id;
    const meta = l.final ? '1~6과에서 10문제' : `설명 ${l.pages.length} · 따라 하기 · 퀴즈 ${l.quiz.length}`;
    return `<li><button class="pre-it${d ? ' done' : ''}${isNext ? ' next' : ''}" data-pre="${l.id}">
      <span class="pre-dot">${d ? '✓' : l.id}</span>
      <span class="pre-tx"><b>${esc(l.title)}</b><small>${l.min}분 · ${meta}</small></span>
      <span class="pre-sc">${d ? `${d.best}점` : isNext ? '다음' : ''}</span></button></li>`;
  }).join('');
  app.innerHTML = `<section class="panel pre-wrap">
    <div class="pre-eyebrow">0주차 · 준비 과정</div>
    <h2 class="pre-h">발음 기초<span>병음 · 성조</span></h2>
    <p class="pre-lead">중국어 소리를 처음 배우는 분을 위한 짧은 과 ${tot}개, 모두 합쳐 약 ${mins}분이에요. 진도·진척률과는 따로라서 언제든 다시 볼 수 있어요.</p>
    <div class="pre-prog"><div class="pre-bar"><i style="width:${Math.round((n / tot) * 100)}%"></i></div><span>${n} / ${tot}</span></div>
    ${next ? `<button class="primary pre-go" data-pre="${next.id}">${n ? '이어서' : '시작'} · ${next.final ? '' : next.id + '과 '}${esc(next.title)}</button>` : '<p class="pre-allok">모든 과를 마쳤어요. 헷갈릴 때마다 다시 펼쳐 보세요.</p>'}
    <ol class="pre-list">${rows}</ol>
    <p class="pre-foot">병음과 4성을 이미 안다면 건너뛰고 1주차부터 시작해도 돼요.</p>
  </section>`;
}

function renderPreLesson(id) {
  stopRec(); hideTip(); session = null;
  const tk = ++viewToken;
  S.pre = S.pre || {};
  let L;
  if (id === 7) {
    const pool = shuffle(PRE_LESSONS.flatMap((l) => l.quiz.filter((q) => !q.say || true).map((q) => ({ ...q })))).slice(0, 10);
    L = { id: 7, title: '종합 점검', pages: [], drill: null, quiz: pool };
  } else L = PRE_LESSONS.find((l) => l.id === id);
  const steps = [];
  L.pages.forEach((h) => steps.push({ t: 'page', h }));
  if (L.drill) steps.push({ t: 'drill' });
  steps.push({ t: 'quiz' });
  let k = 0;
  const nPage = L.pages.length;
  const stage = (j) => (steps[j].t === 'page' ? `설명 ${j + 1} / ${nPage}` : steps[j].t === 'drill' ? '소리 따라 하기' : '퀴즈');
  const head = (j, label) => `<div class="pre-top"><button id="pre-list" class="pre-back" aria-label="사전학습 목록">←</button>
      <div class="pre-ttl"><small>${id === 7 ? '마무리' : id + '과'}</small><b>${esc(L.title)}</b></div></div>
    <div class="pre-steps" aria-hidden="true">${steps.map((_, x) => `<i class="${x < j ? 'done' : x === j ? 'on' : ''}"></i>`).join('')}</div>
    <p class="pre-stage">${label || stage(j)}</p>`;
  const bind = () => { document.getElementById('pre-list').onclick = () => renderPre(); };

  const show = () => {
    const s = steps[k];
    window.scrollTo(0, 0);
    if (s.t === 'quiz') return quiz();
    const last = k === steps.length - 2;
    const body = s.t === 'page'
      ? `<div class="prepage">${s.h}</div>`
      : `<div class="prepage"><p class="pre-note">🔊를 눌러 듣고 소리 내어 따라 해 보세요. 녹음 탭에서 녹음해 비교해도 좋아요.</p>
         <div class="predrill">${L.drill.map((d) => `<div class="prerow"><span class="hanzi sm">${esc(d.zh)}</span><span class="py">${esc(d.py)}</span><span class="ko">${esc(d.ko)}</span><button class="icon" data-say="${esc(d.zh)}" aria-label="듣기">🔊</button></div>`).join('')}</div></div>`;
    app.innerHTML = `<section class="panel pre-wrap">${head(k)}${body}
      <div class="row pg-nav"><button id="pg-prev" ${k ? '' : 'disabled'}>← 이전</button><button id="pg-next" class="primary">${last ? '퀴즈 풀기 →' : '다음 →'}</button></div></section>`;
    bind();
    document.getElementById('pg-prev').onclick = () => { k--; show(); };
    document.getElementById('pg-next').onclick = () => { k++; show(); };
  };

  const quiz = () => {
    const qs = L.quiz.map((q) => {
      const opts = shuffle(q.o.map((t, j) => ({ t, ok: j === q.a })));
      return { ...q, opts };
    });
    let i = 0, score = 0;
    const ask = () => {
      if (tk !== viewToken) return;
      if (i >= qs.length) return result();
      const q = qs[i];
      const long = q.opts.some((o) => o.t.length > 9);
      app.innerHTML = `<section class="panel pre-wrap">${head(steps.length - 1, `퀴즈 ${i + 1} / ${qs.length}`)}
        <div class="qframe pre-q"><div class="card big">${q.say ? `<div class="ko big">${esc(q.p)}</div><button class="icon" data-say="${esc(q.say)}" aria-label="듣기">🔊</button>` : `<div class="ko big">${esc(q.p)}</div>`}</div>
        <div class="opts">${q.opts.map((o, j) => `<button class="opt${long ? ' long' : ''}" data-j="${j}">${esc(o.t)}</button>`).join('')}</div></div></section>`;
      bind();
      fitFrame(document.querySelector('.qframe'));
      if (q.say) setTimeout(() => { if (tk === viewToken) speak(q.say); }, 300);
      let first = true;
      document.querySelectorAll('.opt').forEach((b) => {
        b.onclick = () => {
          const ok = q.opts[+b.dataset.j].ok;
          if (first) { first = false; if (ok) score++; }
          if (!ok) { b.disabled = true; b.classList.add('wrong'); toast('다시 선택해 주세요!', 'bad'); return; }
          document.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
          b.classList.add('right'); toast('정답입니다!', 'good');
          setTimeout(() => { i++; ask(); }, window.QUIZ_DELAY ?? 800);
        };
      });
    };
    const result = () => {
      const pct = Math.round((score / qs.length) * 100);
      const prev = S.pre[id];
      S.pre[id] = { best: Math.max(pct, prev ? prev.best : 0), last: pct, date: todayStr() };
      save(); if (typeof cloudSync === 'function') cloudSync(null);   // 사전학습 진척·완료도 서버에 저장(PC·휴대폰 공통)
      const nxt = id < 7 ? id + 1 : null;
      app.innerHTML = `<section class="panel center"><div class="resultpanda">${pandaFace(moodOf(score, qs.length))}</div><h2>${score} / ${qs.length} (${pct}점)</h2>
        <p class="muted">${pct >= 80 ? '훌륭해요! 👏' : '조금 아쉬워요. 설명을 다시 보고 한 번 더 풀어 보세요.'}</p>
        <div class="row"><button id="pr-redo">다시 풀기</button>${nxt ? `<button id="pr-next" class="primary">${nxt === 7 ? '종합 점검' : nxt + '과'}으로 →</button>` : ''}<button id="pr-list">목록으로</button>${id === 7 ? '<button id="pr-home" class="primary">1주차 학습하러 가기</button>' : ''}</div></section>`;
      document.getElementById('pr-redo').onclick = () => (id === 7 ? renderPreLesson(7) : (k = 0, show()));
      const n = document.getElementById('pr-next'); if (n) n.onclick = () => renderPreLesson(nxt);
      document.getElementById('pr-list').onclick = () => renderPre();
      const h = document.getElementById('pr-home'); if (h) h.onclick = () => go('home');
    };
    ask();
  };
  show();
}

/* ============ 공통 이벤트 / 시작 ============ */
// 상단 제목(每天15分钟)을 누르면 홈으로 (학습 중이면 중단 확인)
const titleEl = document.querySelector('h1');
if (titleEl) {
  titleEl.setAttribute('role', 'button'); titleEl.setAttribute('tabindex', '0'); titleEl.title = '홈으로';
  const goHome = () => { if (session && !session.free && document.querySelector('[data-step]')) exitSession(); else go('home'); };
  titleEl.addEventListener('click', goHome);
  titleEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goHome(); } });
}
app.addEventListener('click', (e) => {
  const say = e.target.closest('[data-say]');
  if (say) {   // 대화 줄이면 화자(A/B)를 함께 넘겨 B역은 남성 음성으로
    const ln = say.closest('.line'), spEl = ln && ln.querySelector('.sp');
    return speak(say.dataset.say, spEl ? spEl.textContent.trim() : (ln && ln.dataset.sp) || '', say.dataset.file);
  }

  const kb = e.target.closest('[data-ko]');
  if (kb) return koClick(kb.dataset.ko);
  const tb = e.target.closest('[data-tp]');
  if (tb) return tpClick(tb.dataset.tp);
  if (e.target.closest('[data-back]')) return go('home');
  const sdt = e.target.closest('[data-stat]');
  if (sdt) return renderStatDetail(sdt.dataset.stat);
  const wf = e.target.closest('[data-wf]');
  if (wf) { statWordFilter = wf.dataset.wf; return drawStatWords(); }

  if (e.target.closest('[data-exit]')) return exitSession();

  const stp = e.target.closest('[data-step]');
  if (stp && session) {
    const k = +stp.dataset.step;
    if (k !== session.i) { session.i = k; renderStep(); }
    return;
  }

  const rvb = e.target.closest('[data-rv]');
  if (rvb) {
    const scope = rvb.closest('.rv-line, .example, .sx');
    const body = scope.querySelector(`[data-rvb="${rvb.dataset.rv}"]`);
    body.hidden = !body.hidden;
    rvb.classList.toggle('on', !body.hidden);
    rvb.setAttribute('aria-expanded', String(!body.hidden));
    const out = scope.querySelector('.sx-out');
    if (out) { out.hidden = ![...out.querySelectorAll('.rv-body')].some((x) => !x.hidden); fitWfx(out); }
    return;
  }

  const bm = e.target.closest('[data-bam]');
  if (bm) { if (!bm.disabled) bamAction(bm.dataset.bam); return; }

  const pp = e.target.closest('[data-panda]');
  if (pp) { S.panda = pp.dataset.panda; save(); document.querySelectorAll('[data-panda]').forEach((b) => b.classList.toggle('on', b === pp)); toast('다음에 앱을 켤 때부터 적용돼요', 'good'); return; }

  const pl = e.target.closest('[data-pre]');
  if (pl) return renderPreLesson(+pl.dataset.pre);

  const wk = e.target.closest('[data-week]');
  if (wk) return renderWeek(+wk.dataset.week);

  const day = e.target.closest('[data-day]');
  if (day) {
    if (day.disabled) return;
    const page = day.closest('[data-weekpage]');
    const target = { week: +page.dataset.weekpage, day: +day.dataset.day };
    if ((target.week - 1) * DAYS_PER_WEEK + target.day > S.cursor) return warnIncomplete(target);
    return startSession(false, target);
  }

  const rec = e.target.closest('[data-rec]');
  if (rec) return toggleRec(rec);

  const del = e.target.closest('[data-delrec]');
  if (del) {
    askConfirm('이 녹음을 삭제할까요?').then((ok) => { if (ok) deleteRec(+del.dataset.delrec).then(refreshRecUI).catch(() => {}); });
    return;
  }

  const vcb = e.target.closest('.line [data-vc]');   // 문장 따라 말하기·롤플레이의 🎤 말해 보기
  if (vcb) {
    const line = vcb.closest('.line'), tx = (q) => { const el = line.querySelector(q); return el ? el.textContent.trim() : ''; };
    return voiceCheck(vcb, { zh: line.dataset.zh, py: tx('.sx-py'), ko: tx('.sx-ko') }, +line.dataset.lw || (session && session.week) || 0);
  }
  const mic = e.target.closest('[data-mic]');
  if (mic) {
    const line = mic.closest('.line');
    const out = line.querySelector('.mic-result');
    out.textContent = '듣는 중…';
    listen((heard, err) => {
      if (err) { out.textContent = err; return; }
      const score = similarity(heard, line.dataset.zh);
      out.textContent = score >= 0.8
        ? `✅ 좋아요! (인식: ${heard})`
        : `다시 한번 해 보세요. (인식: ${heard})`;
    });
  }
});

/* ============ 과목 (중국어 · 한국사 · 일본어) ============
   - 계정에 학습할 과목이 저장된다(S.subjects, 서버 private/{uid}.subjects). 로그인하지 않았으면 중국어만.
   - 한국사·일본어는 아직 화면 틀(제목·상단 메뉴)만 있고 내용은 비어 있다. */
const SUBJECTS = [
  { id: 'zh', name: '중국어', html: '每天15分钟 <small>중국어 회화</small>' },
  { id: 'ko', name: '한국사', html: '韓國史 거기섯!' },
  { id: 'ja', name: '일본어', html: '일본어 마스터' },
  { id: 'tp', name: '한국어(TOPIK)', html: '한국어 <small>TOPIK</small>' },
  { id: 'bi', name: '매일 성경', html: '매일 <small>성경</small>' },
  { id: 'ma', name: '중학 수학', html: '중학 <small>수학</small>' },
  { id: 'iv', name: '투자 자산관리', html: '투자 자산관리', ext: true },
  { id: 'is', name: '관심 이슈 동향', html: '관심 이슈 동향', ext: true },   // 별도 페이지(issue.html)로 연결만 한다. 호스팅 버전에서만 보인다.   // ext: 이 앱 안의 과목이 아니라 별도 페이지(invest.html)로 연결만 한다. 호스팅 버전에서만 보인다.
].filter((s) => !s.ext || (window.SUBJECT_PAGES && window.SUBJECT_PAGES[s.id]));
let subjAuth = false;   // 로그인 중일 때만 과목 선택이 의미가 있다 (cloud.js가 설정)
const subjName = (id) => (SUBJECTS.find((s) => s.id === id) || SUBJECTS[0]).name;
const cleanSubjects = (arr) => { const a = SUBJECTS.map((s) => s.id).filter((id) => Array.isArray(arr) && arr.includes(id)); return a.length ? a : ['zh']; };
const activeSubjects = () => (subjAuth ? cleanSubjects(S.subjects) : ['zh']);
// 호스팅 버전은 과목마다 따로 페이지가 있다: index.html(시작·로그인·과목 선택) / zh.html(중국어) / ko.html / ja.html / topik.html.
//   각 페이지가 window.PAGE_SUBJECT 를 정해 두고, window.SUBJECT_PAGES 가 있으면 과목을 바꿀 때 그 페이지로 이동한다.
//   (단일 파일 chinese-study.html 에는 둘 다 없어서 예전처럼 한 페이지 안에서 과목만 바뀐다.)
const PAGE_SUBJECT = window.PAGE_SUBJECT || null;
const SUBJECT_PAGES = window.SUBJECT_PAGES || null;
const onHub = () => PAGE_SUBJECT === 'hub';   // index.html: 로그인·과목 선택만 하는 시작 페이지 (학습 화면 없음)
if (!onHub()) document.body.classList.add('navbot');   // 과목 페이지: 메뉴를 화면 맨 아래 아이콘 줄로 (2026-12-21, 모든 과목)
const onSubjectPage = () => !!(PAGE_SUBJECT && PAGE_SUBJECT !== 'zh' && PAGE_SUBJECT !== 'hub');
const curSubject = () => { if (PAGE_SUBJECT && PAGE_SUBJECT !== 'hub') return PAGE_SUBJECT; const a = activeSubjects().filter((x) => x !== 'iv' && x !== 'is'); return a.includes(S.subject) ? S.subject : a[0]; };
function blankView() { ++viewToken; stopRec(); hideTip(); session = null; app.innerHTML = ''; }   // 한국사·일본어: 화면의 나머지는 비워 둔다
function updateTitle() {
  const h1 = document.querySelector('h1'), btn = document.getElementById('subj-btn');
  if (onHub()) { if (h1 && h1.dataset.sj !== 'hub') { h1.innerHTML = '하루 15분 <small>공부</small>'; h1.dataset.sj = 'hub'; } if (btn) btn.hidden = true; return; }
  if (h1) { const sj = SUBJECTS.find((s) => s.id === curSubject()) || SUBJECTS[0]; if (h1.dataset.sj !== sj.id) { h1.innerHTML = sj.html; h1.dataset.sj = sj.id; } }
  if (btn) btn.hidden = activeSubjects().length < 2;
  if (typeof koNav === 'function') koNav();
  else if (typeof biNav === 'function') biNav();   // 성경 페이지(bible.html)는 ko-tp 묶음 없이 bi 묶음만
  if (curSubject() === 'ma' && typeof maNav === 'function') maNav();
  closeSubjMenu();
}
function closeSubjMenu() {
  const m = document.getElementById('subj-menu'), b = document.getElementById('subj-btn');
  if (m) m.hidden = true; if (b) b.setAttribute('aria-expanded', 'false');
}
function toggleSubjMenu() {
  const m = document.getElementById('subj-menu'), b = document.getElementById('subj-btn'); if (!m || !b) return;
  if (!m.hidden) return closeSubjMenu();
  const cur = curSubject();
  m.innerHTML = activeSubjects().map((id) => `<button type="button" role="option" data-subj="${id}" aria-selected="${id === cur}" class="${id === cur ? 'on' : ''}">${id === cur ? '✓ ' : ''}${esc(subjName(id))}</button>`).join('');
  m.hidden = false; b.setAttribute('aria-expanded', 'true');
}
function chooseSubject(id) {
  if (!activeSubjects().includes(id)) return;
  if (typeof koMissionBlock === 'function' && koMissionBlock(() => chooseSubject(id))) return;
  if (id === 'iv' || id === 'is') {   // 투자 자산관리·관심 이슈 동향: 별도 페이지로 이동만 한다(마지막 과목 기록은 바꾸지 않음). 같은 로그인이 이어진다.
    if (SUBJECT_PAGES && SUBJECT_PAGES[id]) location.href = SUBJECT_PAGES[id];
    return;
  }
  S.subject = id; save();
  if (CLOUD && CLOUD.splash) CLOUD.splash = false;
  if (SUBJECT_PAGES && SUBJECT_PAGES[id] && id !== PAGE_SUBJECT) {   // 다른 과목 페이지로 이동 (이동한 페이지는 인사 화면 없이 바로 시작)
    try { sessionStorage.setItem('cn-skip-splash', '1'); } catch (e) { /* 무시 */ }
    location.href = SUBJECT_PAGES[id]; return;
  }
  updateTitle(); go('home');
}
document.addEventListener('click', (e) => {
  const sb = e.target.closest('#subj-btn'); if (sb) { e.stopPropagation(); return toggleSubjMenu(); }
  const it = e.target.closest('[data-subj]'); if (it) return chooseSubject(it.dataset.subj);
  if (!e.target.closest('#subj-menu')) closeSubjMenu();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSubjMenu(); });

// 시작 페이지에서 '시작'을 누르거나 로그인이 끝나면 마지막에 쓴 과목 페이지로 간다 (로그인 전이면 중국어 페이지에서 계정 없이 시작)
function hubStart() {
  if (!(CLOUD && CLOUD.user)) return renderCloudOut('up');   // 로그인 전: 계정을 만들어야 시작할 수 있다(2026-12-27, 예전엔 바로 중국어로)
  hubPicker();   // 로그인돼 있으면 과목을 고르는 창을 띄운다(마지막 과목으로 자동 이동하지 않는다)
}
function hubPicker() {
  document.querySelectorAll('.hub-pick').forEach((e) => e.remove());   // 다시 불리면 새 목록으로 교체(창은 항상 1개)
  const icon = { zh: '🐼', ko: '🏯', ja: '🌸', tp: '🇰🇷', bi: '📖', ma: '📐', iv: '📈', is: '📰' }, last = curSubject();
  const ov = document.createElement('div'); ov.className = 'modal-ov hub-pick';
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h4>오늘은 어떤 과목을 공부할까요?</h4><div class="hub-pick-list">${activeSubjects().map((id) => `<button type="button" class="chip${id === last ? ' on' : ''}" data-hp="${id}">${icon[id] || '📘'} ${esc(subjName(id))}${id === last ? ' <small>(최근)</small>' : ''}</button>`).join('')}</div></div>`;
  ov.querySelectorAll('[data-hp]').forEach((b) => { b.onclick = () => { ov.remove(); chooseSubject(b.dataset.hp); }; });
  document.body.appendChild(ov);
}
function go(view) {
  if (onHub() && view !== 'cloud') return hubStart();
  if (typeof koMissionBlock === 'function' && koMissionBlock(() => go(view))) return;   // 한국사 미션 도중이면 중단할지 먼저 묻는다
  stopRec();
  hideTip();
  session = null;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === view));
  document.body.classList.toggle('ko-khaki', curSubject() === 'ko');   // 한국사: 모든 탭 카키 배경
  document.body.classList.toggle('zh-ink', curSubject() === 'zh');
  document.body.classList.toggle('ma-page', curSubject() === 'ma');     // 중학수학: 연하늘 모눈 공책
  document.body.classList.toggle('bi-page', curSubject() === 'bi');     // 매일 성경: 은은한 새벽빛 리넨
  ({ home: renderHome, roadmap: renderRoadmap, stats: renderStats, recs: renderRecordings, cloud: () => renderCloud(), pre: renderPre,
    analysis: () => (curSubject() === 'bi' ? renderBiAnalysis() : curSubject() === 'ma' ? renderMaAnalysis() : renderKoAnalysis()), mawrong: () => renderMaWrong(), birec: () => renderBiRecords(), exam: () => (curSubject() === 'tp' ? renderTpExam() : renderKoExam()), study: () => (curSubject() === 'tp' ? renderTpStudy() : renderKoStudy()), share: () => (curSubject() === 'tp' ? tpShare() : koShare()) })[view]();
}
// 마우스 올림 / 키보드 포커스 / 터치 길게 누름 중 어느 것으로도 툴팁이 뜨고 사라지게 한다
app.addEventListener('mouseover', (e) => { const el = e.target.closest('[data-tip]'); if (el) showTip(el); });
app.addEventListener('mouseout', (e) => { if (e.target.closest('[data-tip]')) hideTip(); });
app.addEventListener('focusin', (e) => { const el = e.target.closest('[data-tip]'); if (el) showTip(el); });
app.addEventListener('focusout', (e) => { if (e.target.closest('[data-tip]')) hideTip(); });

document.querySelector('nav').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) go(b.dataset.view);
});

(async () => {
  if (onHub()) {   // index.html: 학습 데이터 없이 인사·로그인 화면만
    if (document.readyState === 'loading') await new Promise((r) => document.addEventListener('DOMContentLoaded', r));
    document.body.classList.add('hub'); updateTitle(); if (typeof startSplash === 'function') startSplash(); return;
  }
  if (onSubjectPage()) {   // ko.html / ja.html: 중국어 학습 데이터는 싣지 않는다. 인사 화면 없이 바로 이 과목 화면.
    if (document.readyState === 'loading') await new Promise((r) => document.addEventListener('DOMContentLoaded', r));
    updateTitle(); go('home'); return;
  }
  curriculum = await getJSON('data/curriculum.json');
  if (!curriculum) {
    app.innerHTML = `<section class="panel"><h2>데이터를 불러올 수 없습니다</h2>
      <p>index.html을 파일로 직접 열면 JSON을 읽을 수 없습니다. VS Code의 Live Server 확장이나
      <code>python3 -m http.server 8000</code> 으로 실행한 뒤 접속하세요.
      (메모장 + 브라우저 방식으로 쓰신다면 chinese-study.html 단일 파일을 여세요.)</p></section>`;
    return;
  }
  // 모든 스크립트가 로드된 뒤 시작: 첫 화면은 판다 환영 화면(cloud.js의 startSplash)
  if (document.readyState === 'loading') await new Promise((r) => document.addEventListener('DOMContentLoaded', r));
  if (typeof startSplash === 'function') startSplash(); else go('home');
})();

// 격려 팝업(2027-01-02, 모든 과목 공통): cheerPop({ emo, title, body, extra?, v?: [구절, 출처] })
// 매일 성경(bi-extra.js biCheer) · 중국어 주차·단계 마침(finish) · 중학 수학 단원·학기·학년 마침(ma.js maCheerCheck) 에서 부른다.
function cheerPop(m) {
  const ov = document.createElement('div'); ov.className = 'modal-ov cheer-ov';
  ov.innerHTML = `<div class="cheer-card" role="dialog" aria-modal="true"><div class="cc-emo">${m.emo}</div><h3>${esc(m.title)}</h3>${m.body ? `<p>${esc(m.body)}</p>` : ''}${m.extra ? `<p class="cc-extra">${esc(m.extra)}</p>` : ''}
    ${m.v ? `<blockquote>“${esc(m.v[0])}”<cite>${esc(m.v[1])}</cite></blockquote>` : ''}<button type="button" class="cc-ok" data-cc-ok>${m.ok || '👍 좋아요'}</button></div>`;
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-cc-ok]')) ov.remove(); });
  document.body.appendChild(ov);
}

// PWA: 서비스워커 등록 (http/https 에서만. 파일로 직접 열면 건너뜀)
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // 지금 과목이 다 뜨고 6초 뒤에 다른 과목 파일을 받아 두라고 알린다(첫 화면과 인터넷을 나눠 쓰지 않게, 2027-01-01)
    setTimeout(() => { const c = navigator.serviceWorker.controller; if (c) c.postMessage({ type: 'refresh' }); }, 6000);
  });
}

/* ============ 병음 게임 (병음 쓰기 단계) ============
   위에서 단어가 떨어지고, 아래 입력창에 병음을 쓰면 같은 단어가 터지며 밤부(1~3개)가 나온다.
   · 단어 수 약 20개 · 하루 15분 중 병음 단계 4~5분(≈270초)에 다 떨어지도록 떨어뜨리는 간격을 계산한다.
   · 최근(오늘) 단어이면서 긴 단어 3개, 오래된 짧은 단어 1개, 그 사이 2개. 하루 밤부 상한 30개.
   · 바닥에 닿은 단어는 감점 없이 뒤에 다시 나온다(최대 3번까지). */
const PG = { TARGET: 270, FALL: 22, N: 20, CAP: 30 };
const PG_SPEED = { slow: { f: 1.2, m: 0.8, t: '느리게 −20%' }, mid: { f: 1, m: 1, t: '보통' }, fast: { f: 0.8, m: 1.2, t: '빠르게 +20%' } };
const PG_PATH = { straight: { m: 1.0, t: '직선' }, diag: { m: 1.2, t: '비스듬히' }, wave: { m: 1.3, t: '물결' }, spin: { m: 1.5, t: '빙글빙글' } };
let pgSpeed = 'mid';
// 병음 게임 전용 이름: 느리게 → 쉬운 모드(단어가 한 개씩 똑바로 내려옴), 빠르게 → 어려운 모드
const PY_SPEED = { slow: { ...PG_SPEED.slow, t: '쉬운 모드', cls: 'easy' }, mid: PG_SPEED.mid, fast: { ...PG_SPEED.fast, t: '어려운 모드', cls: 'hard' } };
const pgEasyFall = (n) => Math.min(PG.FALL * 1.2, PG.TARGET / Math.max(1, n));   // 쉬운 모드: 한 단어가 내려오는 시간(전체가 약 4~5분 안에 끝나게)
const pgSyl = (it) => (String(it.py).match(/[a-zA-Züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+/g) || []).length;
function pgBam(it, recent) { const long = pgSyl(it) >= 3 || String(it.zh).length >= 3; return recent ? (long ? 3 : 2) : (long ? 2 : 1); }
function pgPlan(items) {   // 떨어뜨릴 단어 목록(약 20개): 오늘 단어 + 이전 주차 복습, 모자라면 오늘 단어 반복
  const today = items.map((it) => ({ it, recent: true, rep: false }));
  const need = Math.max(0, PG.N - today.length);
  const old = need ? prevWeekWords(session.week, need, items.map((x) => x.zh)).map((it) => ({ it, recent: false, rep: false })) : [];
  const out = [...today, ...old];
  for (let k = 0; out.length < Math.min(PG.N, 16) && today.length; k++) out.push({ ...today[k % today.length], rep: true, recent: false });
  return shuffle(out);
}
const pgInterval = (n, speed) => Math.max(4, Math.min(16, (PG.TARGET - PG.FALL * PG_SPEED[speed].f) / Math.max(1, n - 1)));
let pgCtx = null;
function pgPopSound() {   // 터질 때 '뾱' 소리(합성). 내 정보의 효과음 설정을 따른다
  try {
    if (!sfxOn()) return;
    pgCtx = pgCtx || new (window.AudioContext || window.webkitAudioContext)(); if (pgCtx.state === 'suspended') pgCtx.resume();
    const t = pgCtx.currentTime, o = pgCtx.createOscillator(), g = pgCtx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g); g.connect(pgCtx.destination); o.start(t); o.stop(t + 0.18);
  } catch (e) { /* 소리가 안 나도 게임은 계속 */ }
}
function pgLeave() {   // 게임에서 나가면 이전 화면(직전 단계)으로. 없으면 홈
  if (session && session.prevI != null && session.prevI !== session.i && session.steps[session.prevI]) { session.i = session.prevI; renderStep(); } else go('home');
}
function pgGameBam() { return (B().daily[todayStr()] || {}).game || 0; }

function stepPyGame(st, next) {
  const here = viewToken, plan = pgPlan(st.items), N = plan.length;
  const ov = document.createElement('div'); ov.className = 'pg'; document.body.appendChild(ov); document.body.classList.add('pg-open');
  let raf = 0, alive = true, vvh = null;
  const cleanup = () => { alive = false; cancelAnimationFrame(raf); ov.remove(); document.body.classList.remove('pg-open'); if (window.visualViewport) window.visualViewport.removeEventListener('resize', fit); };
  function fit() { if (window.innerWidth >= 800) { ov.style.height = ''; ov.style.top = ''; return; } const v = window.visualViewport; ov.style.height = (v ? v.height : window.innerHeight) + 'px'; ov.style.top = (v ? v.offsetTop : 0) + 'px'; }
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  fit();

  const intro = () => {
    const iv = pgInterval(N, pgSpeed), total = pgSpeed === 'slow' ? Math.round(pgEasyFall(N) * N) : Math.round(iv * (N - 1) + PG.FALL * PG_SPEED[pgSpeed].f), left = PG.CAP - pgGameBam();
    ov.innerHTML = `<div class="pg-intro"><h2>🎱 병음 게임</h2>
      <p>떨어지는 한자의 <b>병음</b>을 아래 칸에 쓰면 뿅! 터지고 밤부 🎋가 나와요.</p>
      <ul><li>오늘의 단어 + 지난 단어 복습 ${N}개 · 예상 시간 약 <b>${Math.floor(total / 60)}분 ${total % 60}초</b></li>
        <li>밤부: 최근 단어이면서 긴 단어 3개 · 오래된 짧은 단어 1개 · 그 사이 2개</li>
        <li>놓친 단어는 감점 없이 뒤에 다시 나와요</li><li>오늘 게임으로 받을 수 있는 밤부 <b>${left}</b>/${PG.CAP}개 남음</li></ul>
      <div class="pg-opt">${Object.entries(PY_SPEED).map(([k, v]) => `<button type="button" class="${pgSpeed === k ? 'on' : ''} ${v.cls || ''}" data-sp="${k}">${v.t}${v.m !== 1 ? ` <small>점수 ×${v.m}</small>` : ''}</button>`).join('')}</div>
      <p class="pg-sm">${pgSpeed === 'slow' ? '쉬운 모드: 단어가 한 개씩 위에서 똑바로 내려와요. 한 개가 사라지면 다음 단어가 나타나요.' : ''}</p>
      <p class="pg-sm">${pgSpeed === 'slow' ? '' : '움직임에 따라서도 점수가 달라져요: 비스듬히 ×1.2 · 물결 ×1.3 · 빙글빙글 ×1.5'}</p>
      <div class="pg-btns"><button type="button" class="pg-go" id="pg-go">시작!</button><button type="button" class="pg-x" id="pg-x">그만하기</button></div></div>`;
    ov.querySelectorAll('[data-sp]').forEach((b) => { b.onclick = () => { pgSpeed = b.dataset.sp; intro(); }; });
    ov.querySelector('#pg-go').onclick = () => { pgPopSound(); play(); }; ov.querySelector('#pg-x').onclick = () => { cleanup(); pgLeave(); };
  };

  const play = () => {
    const sp = PY_SPEED[pgSpeed], iv = pgInterval(N, pgSpeed), easy = pgSpeed === 'slow';
    const pay = grTicket('py');   // 완료한 날 다시 풀기는 밤부를 1회만 인정
    ov.innerHTML = `<div class="pg-top"><button type="button" class="pg-q" id="pg-q" aria-label="나가기">✕</button>
        <span class="pg-st">🎯 <b id="pg-s">0</b></span><span class="pg-st">🎋 <b id="pg-b">0</b></span><span class="pg-st"><b id="pg-d">0</b>/${N}</span></div>
      <div class="pg-field" id="pg-f"></div>
      <div class="pg-bar"><div class="tonepop" id="pg-pop" hidden></div>
        <input id="pg-in" type="text" placeholder="병음 입력 (예: nǐ hǎo / ni3 hao3)" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" enterkeyhint="send"></div>`;
    const f = ov.querySelector('#pg-f'), inp = ov.querySelector('#pg-in');
    attachToneHelper(inp, ov.querySelector('#pg-pop'));
    const $s = ov.querySelector('#pg-s'), $b = ov.querySelector('#pg-b'), $d = ov.querySelector('#pg-d');
    let queue = plan.map((p) => ({ ...p, miss: 0, graded: false })), live = [], score = 0, bam = 0, used = 0, done = 0, nextAt = 0, last = performance.now(), clock = 0;   // used = 힌트에 쓴 밤부
    const gone = [];   // 끝내 못 맞힌 단어
    const spawn = (w) => {
      const W = f.clientWidth, el = document.createElement('div'); el.className = 'pg-w';
      const kinds = ['straight', 'straight', 'diag', 'wave', 'spin'], path = easy ? 'straight' : kinds[Math.floor(Math.random() * kinds.length)];
      const wid = Math.max(80, String(w.it.zh).length * 34 + 24);
      el.innerHTML = `<b>${esc(w.it.zh)}</b><small>${esc(w.it.ko)}</small>`;
      if (w.miss) el.classList.add('again');   // 한 번 이상 놓친 단어: 누르면 병음을 1초 보여 준다
      f.appendChild(el);
      const x0 = 8 + Math.random() * Math.max(10, W - wid - 16), fall = easy ? pgEasyFall(N) : PG.FALL * sp.f * (path === 'spin' ? 1.35 : 1);
      const o = { w, el, path, x0, wid, t: 0, fall, dir: Math.random() < 0.5 ? -1 : 1, rot: Math.random() * 360 };
      live.push(o);
      if (w.miss) el.addEventListener('pointerdown', (e) => { e.preventDefault(); showHint(o); });
    };
    // 놓친 단어 힌트(2026-12-21): 단어의 2시 방향에 병음을 1초 띄운다(단어를 따라 움직임). 입력창 자판은 그대로.
    // 힌트 한 번에 밤부 1개(떠 있는 동안 다시 눌러도 더 쓰지 않음). 밤부가 없으면 안내만.
    const showHint = (o) => {
      if (!live.includes(o) || o.hint) return;
      if (!bamSpend(1, 'pyhint')) { burst(o, '<small>밤부가 없어 힌트를 볼 수 없어요</small>'); return; }
      used++; $b.textContent = bam - used; burst(o, '<small>힌트 −🎋1</small>');
      const h = document.createElement('div'); h.className = 'pg-hint'; h.textContent = o.w.it.py; f.appendChild(h);
      o.hint = h; place(o);
      o.hintT = setTimeout(() => { h.remove(); if (o.hint === h) o.hint = null; }, 1000);
    };
    const place = (o) => {
      const H = f.clientHeight, W = f.clientWidth, y = -50 + (H + 20) * (o.t / o.fall); let x = o.x0, r = 0;
      if (o.path === 'diag') x = Math.max(4, Math.min(W - o.wid - 4, o.x0 + o.dir * (W * 0.34) * (o.t / o.fall)));
      else if (o.path === 'wave') x = Math.max(4, Math.min(W - o.wid - 4, o.x0 + Math.sin(o.t * 1.1) * Math.min(60, W * 0.16)));
      else if (o.path === 'spin') r = o.rot + o.t * 28;
      o.el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`; o.x = x; o.y = y;
      if (o.hint) o.hint.style.transform = `translate(${Math.min(W - o.hint.offsetWidth - 2, x + o.wid * 0.78)}px,${y - 22}px)`;   // 단어의 오른쪽 위(2시 방향)
    };
    const burst = (o, txt) => {
      const e = document.createElement('div'); e.className = 'pg-pop'; e.style.left = (o.x + o.wid / 2) + 'px'; e.style.top = (o.y + 20) + 'px'; e.innerHTML = txt; f.appendChild(e); setTimeout(() => e.remove(), 1100);
    };
    const finishWord = (o, ok) => {
      live.splice(live.indexOf(o), 1); if (o.hint) { clearTimeout(o.hintT); o.hint.remove(); o.hint = null; } if (easy) nextAt = clock + 0.4;   // 쉬운 모드: 사라지면 잠깐 뒤 다음 단어
      if (ok) {
        o.el.classList.add('boom'); setTimeout(() => o.el.remove(), 260); pgPopSound();
        let n = pgBam(o.w.it, o.w.recent && !o.w.rep); if (o.w.miss) n = Math.min(1, n);
        const g = pay ? bamDaily('game', n, PG.CAP) : 0;
        const pts = Math.round((50 + 50 * n) * sp.m * PG_PATH[o.path].m * (o.w.miss ? 0.5 : 1));
        score += pts; bam += g; done++; $s.textContent = score; $b.textContent = bam - used; $d.textContent = done;
        burst(o, g ? `🎋×${g}<small>+${pts}</small>` : `<small>오늘 한도 · +${pts}</small>`);
        if (!o.w.graded && !o.w.rep && S.srs[o.w.it.zh]) { o.w.graded = true; grade(o.w.it, o.w.miss === 0); }
      } else {
        o.el.classList.add('miss'); setTimeout(() => o.el.remove(), 400);
        if (!o.w.graded && !o.w.rep && S.srs[o.w.it.zh]) { o.w.graded = true; grade(o.w.it, false); }
        o.w.miss++;
        if (o.w.miss < 3) queue.push(o.w); else { done++; $d.textContent = done; gone.push(o.w); }
      }
    };
    const check = () => {
      const v = inp.value.trim(); if (!v) return;
      const hit = live.filter((o) => judgePinyin(v, o.w.it, 'hz') === 'ok' || judgePinyin(v, o.w.it, 'ko') === 'ok').sort((a, b) => b.y - a.y)[0];
      if (hit) { finishWord(hit, true); inp.value = ''; const p = ov.querySelector('#pg-pop'); p.hidden = true; }
    };
    inp.addEventListener('input', check);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); inp.focus(); } });   // 엔터를 눌러도 자판이 내려가지 않게
    inp.addEventListener('blur', () => { setTimeout(() => { if (alive && !paused && ov.querySelector('#pg-in') === inp && document.activeElement !== inp) inp.focus(); }, 0); });   // 자판은 늘 그 자리에
    f.addEventListener('pointerdown', () => inp.focus());
    ov.querySelector('#pg-q').onclick = () => {   // 게임 안에서 직접 묻는다(일반 확인창은 게임 화면 뒤에 가려진다)
      if (ov.querySelector('.pg-ask')) return;
      paused = true;
      const d = document.createElement('div'); d.className = 'pg-ask';
      d.innerHTML = '<div><p>게임을 그만하고 나갈까요?</p><small>남은 단어는 이번 복습에서 놓친 것으로 기록돼요.</small><div class="pg-btns"><button type="button" class="pg-go" data-a="y">나가기</button><button type="button" class="pg-x" data-a="n">계속하기</button></div></div>';
      ov.appendChild(d);
      d.onclick = (e) => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'n') { d.remove(); paused = false; last = performance.now(); inp.focus(); return; }
        [...live.map((o) => o.w), ...queue].forEach((w) => { if (!w.graded && !w.rep && S.srs[w.it.zh]) { w.graded = true; grade(w.it, false); } });
        save(); cleanup(); pgLeave();
      };
    };
    let paused = false;
    const tick = (now) => {
      if (!alive) return;
      if (here !== viewToken) return cleanup();
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!paused && !document.hidden) {
        clock += dt;
        if (queue.length && clock >= nextAt && live.length < (easy ? 1 : 5)) { spawn(queue.shift()); nextAt = clock + iv; }
        const H = f.clientHeight;
        live.slice().forEach((o) => { o.t += dt; place(o); if (o.y > H) finishWord(o, false); });
        if (!queue.length && !live.length) return end(false);
      }
      raf = requestAnimationFrame(tick);
    };
    const end = (quit) => {
      cancelAnimationFrame(raf);
      save();
      const lines = gone.map((w) => `<div class="pg-ms"><span class="hanzi sm">${esc(w.it.zh)}</span> ${esc(w.it.py)} <small>${esc(w.it.ko)}</small></div>`).join('');
      ov.innerHTML = `<div class="pg-intro pg-end"><h2>${quit ? '게임 종료' : '🎉 다 맞혔어요!'}</h2>
        <div class="pg-res"><div><small>점수</small><b>${score}</b></div><div><small>밤부</small><b>🎋 ${bam - used}</b>${used ? `<small>힌트 −${used}</small>` : ''}</div><div><small>맞힌 단어</small><b>${done - gone.length}/${N}</b></div></div>
        <p class="pg-sm">오늘 게임 밤부 ${pgGameBam()}/${PG.CAP}개${pgGameBam() >= PG.CAP ? ' · 오늘 한도를 다 채웠어요' : ''}</p>
        ${gone.length ? `<h3>다시 보면 좋아요</h3>${lines}` : ''}
        <div class="pg-btns"><button type="button" class="pg-go" id="pg-n">다음 →</button></div></div>`;
      ov.querySelector('#pg-n').onclick = () => { cleanup(); next(); };
    };
    inp.focus();
    raf = requestAnimationFrame((t) => { last = t; tick(t); });
  };
  app.innerHTML = frame('<p class="hint">병음 게임을 준비하고 있어요…</p>');
  intro();
}

/* ============ 문장 만들기 게임: 🎱 당구공 문장 ============
   당구대(올리브색) 위를 한자 공이 굴러다닌다. 위에 뜬 한글 뜻에 맞게 어순대로 공을 눌러 아래 홈에 넣는다.
   규칙은 병음 게임과 같다: 약 4~5분(문장당 시간 = 270초 ÷ 문장 수), 하루 밤부 상한 30개, 속도 ±20%·움직임에 따른 점수,
   놓친 문장은 감점 없이 뒤에 다시(최대 3번). 밤부는 문장이 길수록 많다(긴 문장·부호가 있는 문장 3, 짧은 문장 1, 그 사이 2). */
/* ---- 게임 기록·순위 (문장 게임) ----
   · 한 판의 전체 시간(문장 읽기 시간 포함)을 기록한다. 시도마다 S.gameRec[키].t 에 쌓고, 서버 gamerank/{키}/members/{uid} 에도 올려 평균·최고·순위를 낸다.
   · 이전 기록의 평균보다 빠르면 5밤부, 최고 기록을 깨면 10밤부(각각 한 주차 게임당 한 번).
   · 이미 완료한 날을 다시 풀 때(free/practice)는 밤부와 기록을 딱 1회만 인정한다. */
const grKey = (kind) => `${kind}-w${session.week}-${session.type.id}`;
const grReplay = () => !!(session && (session.free || session.practice));
function grState(kind) { S.gameRec = S.gameRec || {}; const k = grKey(kind); return (S.gameRec[k] = S.gameRec[k] || { t: [], rep: 0 }); }
function grTicket(kind) { const r = grState(kind); if (!grReplay()) return true; if (r.rep) return false; r.rep = 1; save(); return true; }   // 이번 판에 밤부·기록을 인정하는가
const grFmt = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
async function grSubmit(kind, secs) {
  if (typeof CLOUD === 'undefined' || !CLOUD.user || !CLOUD.db) return null;
  const key = grKey(kind), u = CLOUD.user;
  try {
    const snap = await CLOUD.db.collection(`gamerank/${key}/members`).get();
    const all = []; snap.forEach((d) => all.push({ uid: d.id, ...d.data() }));
    const n0 = all.reduce((a, m) => a + (m.n || 0), 0), sum0 = all.reduce((a, m) => a + (m.sum || 0), 0), bests = all.map((m) => m.best).filter((x) => x > 0);
    const avgPrev = n0 ? sum0 / n0 : null, bestPrev = bests.length ? Math.min(...bests) : null;
    const me = all.find((m) => m.uid === u.uid) || { uid: u.uid, n: 0, sum: 0, best: 0, times: [] };
    const mine = { name: u.displayName || (u.email || '').split('@')[0], n: (me.n || 0) + 1, sum: (me.sum || 0) + secs, best: me.best > 0 ? Math.min(me.best, secs) : secs, times: [...(me.times || []), secs].slice(-30), updated: Date.now() };
    await CLOUD.db.doc(`gamerank/${key}/members/${u.uid}`).set(mine);
    const rest = all.filter((m) => m.uid !== u.uid).concat([{ uid: u.uid, ...mine }]);
    const n1 = rest.reduce((a, m) => a + (m.n || 0), 0), sum1 = rest.reduce((a, m) => a + (m.sum || 0), 0), best1 = Math.min(...rest.map((m) => m.best).filter((x) => x > 0));
    const rank = 1 + rest.filter((m) => m.best > 0 && m.best < mine.best).length;
    return { avg: sum1 / n1, best: best1, rank, total: rest.length, mine: mine.best, tries: mine.times, beatBest: bestPrev == null || secs < bestPrev, beatAvg: avgPrev != null && secs < avgPrev };
  } catch (e) { return null; }
}
const BG = { CAP: 30, TARGET: 270 };
let bgSpeed = 'mid';
const bgBam = (q) => { const n = q.tokens.filter((t) => !PUNCT_CH.test(t)).length, hasP = q.tokens.some((t) => PUNCT_CH.test(t)); return (n >= 7 || hasP) ? 3 : n >= 5 ? 2 : 1; };
const bgGameBam = () => (B().daily[todayStr()] || {}).game2 || 0;

function stepBuildGame(st, next) {
  // 이미 끝낸 날을 다시 학습할 때(복습 카드가 없어 바로 게임이 뜨는 경우): 먼저 이날 학습의 첫 화면을 보여 준다
  if (session.free && !st.intro) {
    st.intro = true;
    app.innerHTML = frame(`<h2>주간 점검 · 문장 만들기</h2>
      <p class="hint">이 주차에서 배운 단어로 문장을 만들어 봅니다. 끝나면 HSK 모의 문제가 이어집니다.</p>
      <ul class="hint">${session.steps.map((x) => `<li>${esc(x.title)} · 약 ${x.min}분</li>`).join('')}</ul>
      <div class="row"><button class="primary" id="bg-start">문장 만들기 시작</button></div>`);
    document.getElementById('bg-start').onclick = () => stepBuildGame(st, next);
    window.scrollTo(0, 0);
    return;
  }
  const qs0 = buildQuestions(st.data, session.lex);
  if (!qs0.length) return next();
  const here = viewToken, N = qs0.length;
  const ov = document.createElement('div'); ov.className = 'pg olive'; document.body.appendChild(ov); document.body.classList.add('pg-open');
  let raf = 0, alive = true, paused = false;
  const cleanup = () => { alive = false; cancelAnimationFrame(raf); ov.remove(); document.body.classList.remove('pg-open'); if (window.visualViewport) window.visualViewport.removeEventListener('resize', fit); };
  function fit() { if (window.innerWidth >= 800) { ov.style.height = ''; ov.style.top = ''; return; } const v = window.visualViewport; ov.style.height = (v ? v.height : window.innerHeight) + 'px'; ov.style.top = (v ? v.offsetTop : 0) + 'px'; }
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  fit();
  const limOf = (q) => Math.min(75, Math.max(30, 15 + 5 * q.tokens.length));   // 문장이 길수록 시간을 더 준다(공 5개 ≈ 40초, 10개 ≈ 65초)
  const totalSec = qs0.reduce((a, q) => a + limOf(q), 0), perAvg = Math.round(totalSec / N);

  const intro = () => {
    const left = BG.CAP - bgGameBam();
    ov.innerHTML = `<div class="pg-intro"><h2>🎱 당구공 문장</h2>
      <p>당구대 위를 굴러다니는 한자 공을 <b>뜻에 맞는 어순대로</b> 눌러 아래 홈에 넣으세요. 문장이 완성되면 뿅! 밤부 🎋가 나와요.</p>
      <ul><li>문장 ${N}개 · 문장 길이에 따라 문장당 ${limOf(qs0.reduce((a, q) => (limOf(q) < limOf(a) ? q : a))) }~${limOf(qs0.reduce((a, q) => (limOf(q) > limOf(a) ? q : a)))}초(평균 ${perAvg}초) · 예상 시간 최대 약 <b>${Math.floor(totalSec / 60)}분 ${totalSec % 60}초</b></li>
        <li>밤부: 긴 문장(부호 포함) 3개 · 짧은 문장 1개 · 그 사이 2개</li>
        <li>정답이 아닌 공을 누르면 튕겨 나와요(감점 없음) · 시간이 지난 문장은 뒤에 다시 나와요</li>
        <li>문장을 맞히면 읽어 주고, 읽기가 끝나야 다음 문장으로 넘어가요 · 한 판의 전체 시간이 기록돼요(평균보다 빠르면 🎋5, 최고 기록이면 🎋10)</li>
        ${grReplay() ? `<li>${grState('build').rep ? '이미 기록을 올린 주차라 이번 판은 연습이에요(밤부·기록 없음)' : '다시 풀기: 밤부와 기록은 이번 한 번만 인정돼요'}</li>` : ''}
        <li>오늘 문장 게임으로 받을 수 있는 밤부 <b>${left}</b>/${BG.CAP}개 남음</li></ul>
      <div class="pg-opt">${Object.entries(PG_SPEED).map(([k, v]) => `<button type="button" class="${bgSpeed === k ? 'on' : ''}" data-sp="${k}">${v.t}${v.m !== 1 ? ` <small>점수 ×${v.m}</small>` : ''}</button>`).join('')}</div>
      <p class="pg-sm">공의 움직임에 따라서도 점수가 달라져요: 비스듬히 ×1.2 · 물결 ×1.3 · 빙글빙글 ×1.5</p>
      <div class="pg-btns"><button type="button" class="pg-go" id="pg-go">시작!</button><button type="button" class="pg-x" id="pg-x">그만하기</button></div></div>`;
    ov.querySelectorAll('[data-sp]').forEach((b) => { b.onclick = () => { bgSpeed = b.dataset.sp; intro(); }; });
    ov.querySelector('#pg-go').onclick = () => { pgPopSound(); play(); };
    ov.querySelector('#pg-x').onclick = () => { cleanup(); pgLeave(); };
  };

  const play = () => {
    alive = true; paused = false;
    const sp = PG_SPEED[bgSpeed];
    ov.innerHTML = `<div class="pg-top"><button type="button" class="pg-q" id="pg-q" aria-label="나가기">✕</button>
        <span class="pg-st">🎯 <b id="pg-s">0</b></span><span class="pg-st">🎋 <b id="pg-b">0</b></span><span class="pg-st"><b id="pg-d">0</b>/${N}</span><span class="pg-st">⏱ <b id="pg-t">0:00</b></span></div>
      <div class="bg-ko"><div id="bg-kt"></div><div class="bg-clock"><i id="bg-ci"></i></div></div>
      <div class="pg-field" id="pg-f"></div>
      <div class="pg-bar bg-slots" id="bg-sl"></div>`;
    const f = ov.querySelector('#pg-f'), $s = ov.querySelector('#pg-s'), $b = ov.querySelector('#pg-b'), $d = ov.querySelector('#pg-d'), $sl = ov.querySelector('#bg-sl'), $t = ov.querySelector('#pg-t'), $kt = ov.querySelector('#bg-kt'), $ci = ov.querySelector('#bg-ci');
    const pay = grTicket('build');   // 이번 판에 밤부·기록을 인정하는가(완료한 날 다시 풀기는 1회만)
    let gt = 0, reading = false, rt0 = 0, per = 40, queue = qs0.map((q) => ({ ...q, miss: 0, wrong: 0 })), cur = null, balls = [], picked = 0, score = 0, bam = 0, done = 0, clock = 0, last = performance.now(), hold = 0, path = 'straight';
    const gone = [];
    const slots = () => { $sl.innerHTML = cur.tokens.map((t, k) => `<span class="bg-slot ${k < picked ? 'on' : ''}">${k < picked ? esc(t) : ''}</span>`).join(''); };
    const load = () => {
      cur = queue.shift(); per = limOf(cur); picked = 0; clock = 0; hold = 0; f.innerHTML = ''; balls = [];
      path = ['straight', 'straight', 'diag', 'wave', 'spin'][Math.floor(Math.random() * 5)];
      $kt.innerHTML = `${esc(cur.line.ko)}${cur.miss ? ' <small>(다시)</small>' : ''}`; slots();
      const W = f.clientWidth, H = f.clientHeight, R = 29, spd = (path === 'spin' ? 22 : 34) / sp.f;
      cur.bank.forEach((bk, k) => {
        const el = document.createElement('button'); el.type = 'button'; el.className = 'bg-ball'; el.textContent = bk.t;
        el.style.fontSize = (bk.t.length > 2 ? 1.05 : 1.35) + 'rem';
        f.appendChild(el);
        const a = Math.random() * Math.PI * 2, o = { el, k, t: bk.t, x: R + Math.random() * Math.max(10, W - 2 * R), y: R + Math.random() * Math.max(10, H - 2 * R), vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, rot: Math.random() * 360, ph: 0, used: false };
        for (let tr = 0; tr < 40 && balls.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 2 * R + 4); tr++) { o.x = R + Math.random() * Math.max(10, W - 2 * R); o.y = R + Math.random() * Math.max(10, H - 2 * R); }   // 처음부터 겹치지 않게 놓는다
        if (path === 'diag') { o.vx = (Math.random() < 0.5 ? -1 : 1) * spd * 1.15; o.vy = (Math.random() < 0.5 ? -1 : 1) * spd * 0.8; }
        el.onpointerdown = (e) => { e.preventDefault(); tap(o); };
        balls.push(o);
      });
    };
    const tap = (o) => {
      if (o.used || hold > 0 || paused) return;
      if (o.t === cur.tokens[picked]) {
        o.used = true; o.el.classList.add('in'); setTimeout(() => o.el.remove(), 250); picked++; slots();
        if (picked >= cur.tokens.length) solved();
      } else { cur.wrong++; o.el.classList.add('no'); setTimeout(() => o.el.classList.remove('no'), 350); o.vx = -o.vx * 1.4; o.vy = -o.vy * 1.4; }
    };
    const solved = () => {
      hold = 99; reading = true; rt0 = Date.now();   // 문장 읽기(1회)가 끝나면 다음 문장으로
      let n = bgBam(cur); if (cur.miss || cur.wrong > 2) n = Math.min(1, n);
      const g = pay ? bamDaily('game2', n, BG.CAP) : 0;
      const pts = Math.round((50 + 50 * n) * sp.m * PG_PATH[path].m * (cur.miss ? 0.5 : 1) * (cur.wrong ? 0.8 : 1));
      score += pts; bam += g; done++; $s.textContent = score; $b.textContent = bam; $d.textContent = done;
      const e = document.createElement('div'); e.className = 'pg-pop'; e.style.left = '50%'; e.style.top = '30%'; e.innerHTML = g ? `🎋×${g}<small>+${pts}</small>` : `<small>오늘 한도 · +${pts}</small>`; f.appendChild(e); setTimeout(() => e.remove(), 1100);
      f.insertAdjacentHTML('beforeend', `<div class="bg-line"><em>정답입니다! 👏${g ? ` 🎋 ${g}개` : ''}</em><b>${esc(cur.line.zh)}</b><span>${esc(cur.line.py)}</span></div>`);
      pgPopSound(); speak(cur.line.zh);   // 조각을 이은 글(끝 문장부호가 빠질 수 있음)이 아니라 원문으로 찾아야 녹음 파일이 나온다
    };
    const timeUp = () => {   // 시간이 지난 문장: 정답을 보여 주고 감점 없이 뒤에 다시(최대 3번)
      hold = 2.4; cur.miss++;
      f.insertAdjacentHTML('beforeend', `<div class="bg-line late"><small>정답</small><b>${esc(cur.line.zh)}</b><span>${esc(cur.line.py)}</span></div>`);
      if (cur.miss < 3) queue.push(cur); else { done++; $d.textContent = done; gone.push(cur); }
      cur.timedOut = true;
    };
    ov.querySelector('#pg-q').onclick = () => {
      if (ov.querySelector('.pg-ask')) return; paused = true;
      const d = document.createElement('div'); d.className = 'pg-ask';
      d.innerHTML = '<div><p>게임을 그만하고 나갈까요?</p><small>문장 만들기 처음 화면으로 돌아가요.</small><div class="pg-btns"><button type="button" class="pg-go" data-a="y">나가기</button><button type="button" class="pg-x" data-a="n">계속하기</button></div></div>';
      ov.appendChild(d);
      d.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'n') { d.remove(); paused = false; last = performance.now(); return; } alive = false; cancelAnimationFrame(raf); intro(); };   // 나가기: 문장 만들기 처음 화면으로
    };
    const tick = (now) => {
      if (!alive) return;
      if (here !== viewToken) return cleanup();
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!paused && !document.hidden) {
        gt += dt; $t.textContent = grFmt(gt);
        if (hold > 0) {
          if (reading) { if ((!speakBusy && Date.now() - rt0 > 700) || Date.now() - rt0 > 12000) { reading = false; hold = 0.6; } }
          else hold -= dt;
          if (!reading && hold <= 0) { if (!queue.length) return end(); load(); }
        }
        else {
          clock += dt; const W = f.clientWidth, H = f.clientHeight, R = 29;
          $ci.style.width = Math.max(0, 100 - (clock / per) * 100) + '%';
          balls.forEach((o) => {
            if (o.used) return;
            o.x += o.vx * dt; o.y += o.vy * dt; o.ph += dt;
            if (o.x < R || o.x > W - R) { o.vx = -o.vx; o.x = Math.max(R, Math.min(W - R, o.x)); }
            if (o.y < R || o.y > H - R) { o.vy = -o.vy; o.y = Math.max(R, Math.min(H - R, o.y)); }
            const yy = path === 'wave' ? o.y + Math.sin(o.ph * 1.3) * 18 : o.y;
            o.el.style.transform = `translate(${o.x - R}px,${yy - R}px) rotate(${path === 'spin' ? o.rot + clock * 40 : 0}deg)`;
          });
          for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {   // 공끼리 부딪치면 튕겨 나간다(질량이 같은 탄성 충돌)
            const A = balls[i], Bb = balls[j]; if (A.used || Bb.used) continue;
            let dx = Bb.x - A.x, dy = Bb.y - A.y, d = Math.hypot(dx, dy);
            if (d >= 2 * R) continue; if (d < 0.01) { dx = 1; dy = 0; d = 1; }
            const nx = dx / d, ny = dy / d, ov2 = (2 * R - d) / 2;
            A.x -= nx * ov2; A.y -= ny * ov2; Bb.x += nx * ov2; Bb.y += ny * ov2;
            const rv = (Bb.vx - A.vx) * nx + (Bb.vy - A.vy) * ny;
            if (rv < 0) { A.vx += rv * nx; A.vy += rv * ny; Bb.vx -= rv * nx; Bb.vy -= rv * ny; }
          }
          if (clock >= per) timeUp();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    const end = async () => {
      cancelAnimationFrame(raf);
      const pct = Math.round(((N - gone.length) / N) * 100); session.checkScore = pct; save();
      const lines = gone.map((q) => `<div class="pg-ms"><span class="hanzi sm">${esc(q.line.zh)}</span> <button class="icon" data-say="${esc(q.line.zh)}">🔊</button><br><small>${esc(q.line.py)} · ${esc(q.line.ko)}</small></div>`).join('');
      const secs = Math.round(gt), complete = gone.length === 0, replay = grReplay(), rec = grState('build');
      const eligible = pay && complete;
      const note = eligible ? '⏱ 기록을 집계하는 중…' : !pay ? '이미 이 주차의 기록을 올렸어요. 이번 판은 연습이라 밤부와 기록은 없어요.' : '완성하지 못한 문장이 있어 이번 기록은 올라가지 않아요.';
      ov.innerHTML = `<div class="pg-intro pg-end"><h2>🎉 문장 완성!</h2>
        <div class="pg-res"><div><small>점수</small><b>${score}</b></div><div><small>밤부</small><b id="pg-bt">🎋 ${bam}</b></div><div><small>완성</small><b>${N - gone.length}/${N}</b></div></div>
        <div class="pg-rank" id="pg-rank"><p class="pg-sm">${eligible ? '' : '⏱ 이번 시간 <b>' + grFmt(secs) + '</b> · '}${note}</p></div>
        <p class="pg-sm">오늘 문장 게임 밤부 ${bgGameBam()}/${BG.CAP}개${bgGameBam() >= BG.CAP ? ' · 오늘 한도를 다 채웠어요' : ''}</p>
        ${gone.length ? `<h3>다시 보면 좋아요</h3>${lines}` : ''}
        <div class="pg-btns">${replay ? '' : '<button type="button" class="pg-go alt" id="pg-again">한 번 더 도전 🔁</button>'}<button type="button" class="pg-go" id="pg-n">계속 →</button></div></div>`;
      ov.querySelector('#pg-n').onclick = () => { cleanup(); next(); };
      const ag = ov.querySelector('#pg-again'); if (ag) ag.onclick = () => { pgPopSound(); play(); };
      if (!eligible) return;
      rec.t.push(secs); if (rec.t.length > 50) rec.t.shift(); save();
      const r = await grSubmit('build', secs), box = ov.querySelector('#pg-rank'); if (!box) return;
      const key = grKey('build'); let bonus = 0, bl = '';
      if (r) {
        if (r.beatBest) { bonus = bamOnce('gr:' + key + ':best', 10); bl = bonus ? `🏆 최고 기록 갱신! 🎋 ${bonus}개` : '🏆 최고 기록 갱신! (보너스는 이미 받았어요)'; }
        else if (r.beatAvg) { bonus = bamOnce('gr:' + key + ':avg', 5); bl = bonus ? `👍 평균보다 빨라요! 🎋 ${bonus}개` : '👍 평균보다 빨라요! (보너스는 이미 받았어요)'; }
        if (bonus) { bam += bonus; const bt = ov.querySelector('#pg-bt'); if (bt) bt.textContent = '🎋 ' + bam; save(); }
      }
      const tries = rec.t.map((x, k) => `${k + 1}회 ${grFmt(x)}`).join(' · ');
      box.innerHTML = r
        ? `<div class="pg-res"><div><small>내 기록</small><b>${grFmt(secs)}</b></div><div><small>평균</small><b>${grFmt(r.avg)}</b></div><div><small>최고</small><b>${grFmt(r.best)}</b></div><div><small>내 순위</small><b>${r.rank}위<small>/${r.total}명</small></b></div></div>${bl ? `<p class="pg-bonus">${bl}</p>` : ''}<p class="pg-sm">내 시도별 기록: ${tries}</p><p class="pg-sm muted">순위는 각자의 최고 기록 기준이에요. 평균은 모든 사용자의 모든 시도의 평균이에요.</p>`
        : `<div class="pg-res"><div><small>내 기록</small><b>${grFmt(secs)}</b></div></div><p class="pg-sm">내 시도별 기록: ${tries}</p><p class="pg-sm muted">로그인하고 인터넷에 연결되면 평균·최고·순위와 보너스 밤부를 볼 수 있어요.</p>`;
    };
    load();
    raf = requestAnimationFrame((t) => { last = t; tick(t); });
  };
  app.innerHTML = frame('<p class="hint">문장 게임을 준비하고 있어요…</p>');
  intro();
}
