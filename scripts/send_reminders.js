/* 공부 알림 보내기 (GitHub Actions: .github/workflows/study-remind.yml)
 *   node scripts/send_reminders.js <slot> [--dry] [--date YYYY-MM-DD]
 *   slot: noon(낮 12시) | eve(저녁 8시) | morning(아침 7시)   — 날짜는 한국 시간 기준
 *   --dry : 보내지 않고 누구에게 무엇을 보낼지만 출력(이름·토큰은 출력하지 않음)
 *
 * 받는 사람: 그 과목의 「알림 받기」를 켠 사용자(private/{uid}.pushZh · pushKo · pushBi), 이용 중단(status: suspended) 제외.
 * 판단에 쓰는 서버 기록(앱이 올림): state.completed(중국어 일차를 마친 날), state.bam.rested(중국어 쉬어가기 날),
 *   state.kodays(한국사 날짜별 푼 수), state.koq(한국사 문제별 기록), state.biread(성경 일차 → 읽은 날).
 *
 * 매일 성경(일요일은 쉼):
 *   낮 12시·저녁 8시 — 오늘까지 계획(첫 읽은 날부터 일요일을 뺀 날 수)보다 읽은 일차가 적으면
 *   아침 7시 — 어제까지 계획보다 밀렸으면 「어제 분량 + 오늘 분량」(오늘이 일요일이면 밀린 분량만)
 * 중국어(일요일·공휴일·쉬어가기 날 제외):
 *   저녁 8시 — 오늘 일차를 마치지 않았으면
 *   다음 날 낮 12시 — 어제 일차를 마치지 않았고 오늘도 아직이면 「어제 분량 + 오늘 분량」
 * 한국사(일요일·공휴일 제외, 아직 못 맞힌 문제가 남아 있을 때):
 *   저녁 8시 — 오늘 한 문제도 풀지 않았으면
 *   다음 날 낮 12시 — 어제 한 문제도 풀지 않았고 오늘도 아직이면 「어제 분량 + 오늘 분량」 */
'use strict';
const fs = require('fs');
const vm = require('vm');

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const slot = args.find((a) => ['noon', 'eve', 'morning'].includes(a));
const di = args.indexOf('--date');
if (!slot) { console.log('slot(noon|eve|morning)이 필요합니다'); process.exit(1); }

/* ---- 날짜(한국 시간) ---- */
const kstToday = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const T = di >= 0 ? args[di + 1] : kstToday();
const addDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const isSunday = (d) => new Date(d + 'T00:00:00Z').getUTCDay() === 0;
const Y = addDays(T, -1);

/* ---- 앱 소스에서 공휴일·문제·성경 계획 읽기 ---- */
const appSrc = fs.readFileSync('src/app.js', 'utf8');
const HOL = new Set((appSrc.match(/const HOLIDAYS = new Set\(\[([\s\S]*?)\]\)/) || [, ''])[1].match(/\d{4}-\d{2}-\d{2}/g) || []);
const KO_IDS = [...new Set((fs.readFileSync('src/ko-data.js', 'utf8').match(/["']id["']\s*:\s*["'](ko-\d+)["']|\bid\s*:\s*["'](ko-\d+)["']/g) || []).map((m) => m.match(/ko-\d+/)[0]))];
const biCtx = {}; vm.createContext(biCtx);
vm.runInContext(fs.readFileSync('src/bi-data.js', 'utf8') + '\n;this.BI_PLAN = BI_PLAN; this.BI_BOOKS = BI_BOOKS; this.BI_ABBR = BI_ABBR;', biCtx);
const { BI_PLAN, BI_BOOKS, BI_ABBR } = biCtx;
const BI_DAYS = BI_PLAN.length, BI_CPM = 350;
const biRef = (n) => {
  const [b0, c0, b1, c1] = BI_PLAN[n - 1];
  if (b0 === b1) return c0 === c1 ? `${BI_BOOKS[b0 - 1]} ${c0}장` : `${BI_BOOKS[b0 - 1]} ${c0}-${c1}장`;
  return `${BI_ABBR[b0 - 1]} ${c0}장 - ${BI_ABBR[b1 - 1]} ${c1}장`;
};
const biMin = (n) => Math.max(1, Math.round(BI_PLAN[n - 1][6] / BI_CPM));

const restZh = (d, st) => isSunday(d) || HOL.has(d) || !!(st.bam && st.bam.rested && st.bam.rested[d]);
const restKo = (d) => isSunday(d) || HOL.has(d);

/* ---- 과목별 알림 내용(보낼 것이 없으면 null) ---- */
function msgBi(st) {
  const done = st.biread || {}, dates = Object.values(done).filter((x) => typeof x === 'string').sort();
  if (!dates.length) return null;   // 아직 시작하지 않음
  const nDone = Object.keys(done).length;
  if (nDone >= BI_DAYS) return null;
  const should = (d) => { let n = 0; for (let x = dates[0]; x <= d; x = addDays(x, 1)) if (!isSunday(x)) n++; return Math.min(BI_DAYS, n); };
  const undone = []; for (let n = 1; n <= BI_DAYS && undone.length < 2; n++) if (!done[n]) undone.push(n);
  const n1 = undone[0], n2 = undone[1];
  if (slot === 'noon' || slot === 'eve') {
    if (isSunday(T)) return null;
    const gap = should(T) - nDone; if (gap <= 0) return null;
    const readToday = dates.includes(T);
    return {
      title: readToday ? `📖 매일 성경 · 말씀 읽기가 ${gap}일 밀렸어요` : '📖 매일 성경 · 오늘 말씀을 아직 읽지 않았어요',
      body: `${n1}일차 ${biRef(n1)} (약 ${biMin(n1)}분)${gap >= 2 && !readToday ? ` · 계획보다 ${gap}일 밀렸어요` : ''}`,
    };
  }
  if (slot === 'morning') {
    if (isSunday(Y)) return null;
    const gap = should(Y) - nDone; if (gap <= 0) return null;
    if (isSunday(T)) return { title: '📖 매일 성경 · 어제 말씀을 읽지 못했어요', body: `오늘은 쉼의 날이에요. 밀린 말씀(${n1}일차 ${biRef(n1)})을 따라 읽어 보세요.` };
    return { title: '📖 매일 성경 · 어제 말씀을 읽지 못했어요', body: `오늘은 어제 분량(${biRef(n1)})과 오늘 분량${n2 ? `(${biRef(n2)})` : ''}을 함께 읽어요.` };
  }
  return null;
}
function msgZh(st) {
  const c = st.completed || {};
  if (!Object.keys(c).some((d) => c[d])) return null;   // 아직 시작하지 않음
  if (slot === 'eve') {
    if (restZh(T, st) || c[T]) return null;
    return { title: '🀄 중국어 · 오늘 공부를 아직 마치지 않았어요', body: '15분이면 충분해요. 오늘 분량을 마쳐 볼까요?' };
  }
  if (slot === 'noon') {
    if (restZh(Y, st) || c[Y] || c[T]) return null;
    return { title: '🀄 중국어 · 어제 공부를 못 했어요', body: restZh(T, st) ? '오늘 어제 분량을 해 주세요.' : '오늘은 어제 분량과 오늘 분량, 두 일차를 해 주세요.' };
  }
  return null;
}
function msgKo(st) {
  const q = st.koq || {}, days = st.kodays || {};
  const left = KO_IDS.filter((id) => !(q[id] && q[id].ok)).length;
  if (!left) return null;
  const n = (d) => (days[d] && days[d].n) || 0;
  if (slot === 'eve') {
    if (restKo(T) || n(T) > 0) return null;
    return { title: '📜 한국사 · 오늘 아직 한 문제도 풀지 않았어요', body: `남은 문제 ${left}개 · 한 문제만 풀어도 좋아요!` };
  }
  if (slot === 'noon') {
    if (restKo(Y) || n(Y) > 0 || n(T) > 0) return null;
    return { title: '📜 한국사 · 어제 문제를 풀지 않았어요', body: `${restKo(T) ? '오늘 어제 분량 문제를 풀어 주세요' : '오늘은 어제 분량과 오늘 분량 문제를 풀어 주세요'} · 남은 문제 ${left}개` };
  }
  return null;
}
const SUBJ = [
  { sj: 'bi', field: 'pushBi', url: 'bible.html', fn: msgBi },
  { sj: 'zh', field: 'pushZh', url: 'zh.html', fn: msgZh },
  { sj: 'ko', field: 'pushKo', url: 'ko.html', fn: msgKo },
];

(async () => {
  console.log(`기준일 ${T} (어제 ${Y}) · ${slot}${dry ? ' · 시험' : ''} · 공휴일 ${HOL.size}개 · 한국사 문제 ${KO_IDS.length}개 · 성경 ${BI_DAYS}일`);
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.log('FIREBASE_SERVICE_ACCOUNT 비밀값이 없어 보내지 않음'); return; }
  const admin = require('firebase-admin');
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  const db = admin.firestore();
  const snap = await db.collection('private').select('status', 'pushKo', 'pushZh', 'pushBi',
    'state.completed', 'state.bam.rested', 'state.kodays', 'state.koq', 'state.biread').get();
  const out = [];   // { msg, uid, field, token }
  const count = { bi: 0, zh: 0, ko: 0 };
  snap.forEach((d) => {
    const v = d.data(); if (v.status === 'suspended') return;
    const st = v.state || {};
    for (const S of SUBJ) {
      const toks = Array.isArray(v[S.field]) ? v[S.field].filter((t) => typeof t === 'string' && t) : [];
      if (!toks.length) continue;
      const m = S.fn(st); if (!m) continue;
      count[S.sj]++;
      toks.forEach((token) => out.push({ uid: d.id, field: S.field, token, message: { token, data: { title: m.title, body: m.body, url: S.url, tag: `${S.sj}-remind` }, webpush: { headers: { Urgency: 'high', TTL: String(6 * 3600) } } } }));
      if (dry) console.log(`  [${S.sj}] ${m.title} — ${m.body}`);
    }
  });
  console.log(`알림 대상 사용자: 성경 ${count.bi} · 중국어 ${count.zh} · 한국사 ${count.ko} / 기기 ${out.length}`);
  if (dry || !out.length) return;
  let ok = 0, bad = 0;
  for (let i = 0; i < out.length; i += 500) {
    const part = out.slice(i, i + 500);
    const res = await admin.messaging().sendEach(part.map((x) => x.message));
    for (let k = 0; k < res.responses.length; k++) {
      const r = res.responses[k];
      if (r.success) { ok++; continue; }
      const code = r.error && r.error.code;
      if (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token' || code === 'messaging/invalid-argument') {
        bad++;
        await db.doc(`private/${part[k].uid}`).update({ [part[k].field]: admin.firestore.FieldValue.arrayRemove(part[k].token) }).catch(() => {});
      } else console.log('보내기 실패:', code);
    }
  }
  console.log(`보냄 ${ok} · 지운 토큰 ${bad}`);
})().catch((e) => { console.error(e); process.exit(1); });
