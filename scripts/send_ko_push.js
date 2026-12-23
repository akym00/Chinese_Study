/* 한국사 새 문제 푸시 알림 보내기 (GitHub Actions: .github/workflows/ko-push.yml)
 *   node scripts/send_ko_push.js <이전 커밋>           → 그 커밋과 지금의 src/ko-data.js 를 비교해 새 문제 수를 세어 알림
 *   node scripts/send_ko_push.js --message "문구"      → 문구를 그대로 보냄(손으로 실행할 때)
 *   --dry : 보내지 않고 받을 사람 수만 출력
 * 필요: 환경변수 FIREBASE_SERVICE_ACCOUNT (Firebase 서비스 계정 키 JSON 전체, GitHub Secrets 에만 둔다)
 * 받는 사람: private/{uid}.pushKo 에 토큰이 있고 이용 중단(status: suspended)이 아닌 사용자.
 * 더 쓸 수 없는 토큰은 서버에서 지운다. */
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const mi = args.indexOf('--message');
const manual = mi >= 0 ? args[mi + 1] : null;
const base = args.find((a, i) => !a.startsWith('--') && !(mi >= 0 && i === mi + 1));

const ids = (txt) => new Set((txt.match(/["']id["']\s*:\s*["'](ko-\d+)["']|\bid\s*:\s*["'](ko-\d+)["']/g) || []).map((m) => m.match(/ko-\d+/)[0]));

function newCount() {
  const now = ids(fs.readFileSync('src/ko-data.js', 'utf8'));
  let old;
  try { old = ids(execFileSync('git', ['show', `${base}:src/ko-data.js`], { encoding: 'utf8', maxBuffer: 64 << 20 })); }
  catch (e) { console.log('이전 커밋의 문제 파일을 읽지 못함:', e.message.split('\n')[0]); return 0; }
  return [...now].filter((x) => !old.has(x)).length;
}

(async () => {
  let title = '📜 한국사 · 새 문제', body;
  if (manual) body = manual;
  else {
    if (!base || /^0+$/.test(base)) { console.log('비교할 이전 커밋이 없어 건너뜀'); return; }
    const n = newCount();
    console.log('새 문제 수:', n);
    if (!n) return;
    body = `새 문제 ${n}개가 추가됐어요. 지금 풀어 보세요!`;
  }
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.log('FIREBASE_SERVICE_ACCOUNT 비밀값이 없어 보내지 않음'); return; }
  const admin = require('firebase-admin');
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  const db = admin.firestore();
  const snap = await db.collection('private').select('pushKo', 'status').get();
  const owner = new Map();   // 토큰 → uid
  snap.forEach((d) => {
    const v = d.data();
    if (v.status === 'suspended' || !Array.isArray(v.pushKo)) return;
    v.pushKo.forEach((t) => { if (typeof t === 'string' && t) owner.set(t, d.id); });
  });
  const tokens = [...owner.keys()];
  console.log('받을 기기 수:', tokens.length, dry ? '(시험: 보내지 않음)' : '');
  if (dry || !tokens.length) return;
  let ok = 0, bad = 0;
  for (let i = 0; i < tokens.length; i += 500) {
    const part = tokens.slice(i, i + 500);
    const res = await admin.messaging().sendEachForMulticast({
      tokens: part,
      data: { title, body, url: 'ko.html', tag: 'ko-new' },
      webpush: { headers: { Urgency: 'high', TTL: String(3 * 86400) } },
    });
    for (let k = 0; k < res.responses.length; k++) {
      const r = res.responses[k];
      if (r.success) { ok++; continue; }
      const code = r.error && r.error.code;
      if (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token' || code === 'messaging/invalid-argument') {
        bad++;
        await db.doc(`private/${owner.get(part[k])}`).update({ pushKo: admin.firestore.FieldValue.arrayRemove(part[k]) }).catch(() => {});
      } else console.log('보내기 실패:', code);
    }
  }
  console.log(`보냄 ${ok} · 지운 토큰 ${bad}`);
})().catch((e) => { console.error(e); process.exit(1); });
