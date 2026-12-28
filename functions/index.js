/* 매일 성경 모임방 알림 (2026-12-23)
 * - chatPush: rooms/{code}/msgs/{id} 에 글이 생기면, 글쓴이를 뺀 방 멤버의 기기(private/{uid}.pushBi 토큰)에 알림.
 *   그 방 알림을 끈 사람(private/{uid}.chatMute[code] === true)과 이용 중단(status: suspended)은 뺀다.
 * - invitePush: invites/{uid}/items/{code} 가 생기면 초대받은 사람에게 알림.
 * 알림은 data 만 보낸다(sw.js 의 push 가 {title, body, url, tag} 로 띄운다). 누르면 url(bible.html#chat=코드)로 열린다.
 * 배포는 .github/workflows/functions.yml (functions/ 가 바뀐 커밋이 main 에 오면). */
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();
const REGION = 'asia-northeast3';   // 서울

const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// uid 목록 → [{token, uid}] (알림을 끈 방·이용 중단 제외)
async function tokensOf(uids, code, field = 'pushBi') {   // field: 성경 pushBi · 중학 수학 pushMa (과목마다 따로 켠 알림)
  if (!uids.length) return [];
  const docs = await db.getAll(...uids.map((u) => db.doc(`private/${u}`)), { fieldMask: [field, 'status', 'chatMute'] });
  const out = [];
  docs.forEach((d) => {
    const v = d.exists ? d.data() : null;
    if (!v || v.status === 'suspended' || !Array.isArray(v[field])) return;
    if (code && v.chatMute && v.chatMute[code] === true) return;
    v[field].forEach((t) => { if (typeof t === 'string' && t) out.push({ token: t, uid: d.id, field }); });
  });
  return out;
}

async function send(list, data) {
  for (let i = 0; i < list.length; i += 500) {
    const part = list.slice(i, i + 500);
    const res = await admin.messaging().sendEachForMulticast({
      tokens: part.map((x) => x.token),
      data,
      webpush: { headers: { Urgency: 'high', TTL: String(86400) } },
    });
    // 더는 쓰지 않는 토큰은 지운다
    await Promise.all(res.responses.map((r, k) => {
      const c = r.error && r.error.code;
      if (c === 'messaging/registration-token-not-registered' || c === 'messaging/invalid-registration-token' || c === 'messaging/invalid-argument') {
        return db.doc(`private/${part[k].uid}`).update({ [part[k].field || 'pushBi']: admin.firestore.FieldValue.arrayRemove(part[k].token) }).catch(() => {});
      }
      return null;
    }));
  }
}

exports.chatPush = functions.region(REGION).firestore.document('rooms/{code}/msgs/{id}').onCreate(async (snap, ctx) => {
  const m = snap.data() || {}, code = ctx.params.code;
  const [room, mem] = await Promise.all([db.doc(`rooms/${code}`).get(), db.collection(`rooms/${code}/members`).select().get()]);
  const uids = mem.docs.map((d) => d.id).filter((u) => u !== m.uid);
  const ma = room.exists && room.data().subject === 'ma';   // 중학 수학 모임방(2026-12-28): 수학에서 켠 알림(pushMa)으로
  const list = await tokensOf(uids, code, ma ? 'pushMa' : 'pushBi');
  if (!list.length) return;
  await send(list, {
    title: `${ma ? '📐 중학 수학' : '📖 매일 성경'} · 💬 ${cut((room.exists && room.data().name) || '모임방', 30)}`,
    body: `${cut(m.name || '누군가', 20)}: ${cut(m.text, 120)}`,
    url: `${ma ? 'math.html' : 'bible.html'}#chat=${code}`,
    tag: `chat-${code}`,
  });
});

exports.invitePush = functions.region(REGION).firestore.document('invites/{uid}/items/{code}').onCreate(async (snap, ctx) => {
  const v = snap.data() || {};
  const list = await tokensOf([ctx.params.uid], null, v.subject === 'ma' ? 'pushMa' : 'pushBi');
  if (!list.length) return;
  await send(list, {
    title: `${v.subject === 'ma' ? '📐 중학 수학' : '📖 매일 성경'} · 📨 모임방 초대`,
    body: `${cut(v.fromName || '누군가', 20)}님이 「${cut(v.room || '모임방', 30)}」 모임방에 초대했어요. 눌러서 수락해 주세요.`,
    url: v.subject === 'ma' ? 'math.html' : 'bible.html',
    tag: `inv-${ctx.params.code}`,
  });
});
