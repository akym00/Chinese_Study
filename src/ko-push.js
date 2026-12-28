'use strict';
/* ============ 한국사: 새 문제 알림(앱 안 배너 + 휴대폰 푸시) ============
   배너: 이 기기에서 마지막으로 본 가장 큰 문제 번호(S.ko.seenMax)보다 큰 번호의 문제가 있으면 홈에 「새 문제 N개」.
         처음 여는 기기는 지금 문제까지를 본 것으로 둔다(배너 없음). 「풀어 보기」나 「닫기」를 누르면 본 것으로 한다.
   푸시: 로그인한 사용자가 「알림 받기」를 누르면 Firebase Cloud Messaging 토큰을 private/{uid}.pushKo 배열에 넣는다.
         보내기는 GitHub Actions(.github/workflows/ko-push.yml → scripts/send_ko_push.js)가 한다.
         웹 푸시 공개 키는 config.js 의 CN_CONFIG.vapidKey(공개돼도 되는 값). 없으면 버튼을 보이지 않는다.
         알림은 서비스워커(sw.js)의 push 이벤트가 직접 띄운다. */
const koQnum = (id) => parseInt(String(id).replace(/\D/g, ''), 10) || 0;
const koQmax = () => KO_QUESTIONS.reduce((m, q) => Math.max(m, koQnum(q.id)), 0);

function koNewQs() {
  S.ko = S.ko || { q: {} };
  if (typeof S.ko.seenMax !== 'number') { S.ko.seenMax = koQmax(); save(); }
  return KO_QUESTIONS.filter((q) => koQnum(q.id) > S.ko.seenMax);
}
function koSeenAll() { S.ko.seenMax = koQmax(); save(); }

function koNewBannerHtml() {
  const n = koNewQs().length; if (!n) return '';
  return `<div class="kh-new" id="kh-new"><span>📢 새 문제 <b>${n}</b>개 추가!</span>
    <button type="button" class="kh-new-go" id="kh-new-go">풀어 보기</button><button type="button" class="kh-new-x" id="kh-new-x" aria-label="닫기">✕</button></div>`;
}
function koNewBannerWire() {
  const go = document.getElementById('kh-new-go'); if (!go) return;
  go.onclick = () => { const first = koNewQs()[0]; koSeenAll(); if (first) { koCtx = 'home'; koPlan = null; koBack = { v: 'home' }; koGoTo(first); } };
  document.getElementById('kh-new-x').onclick = () => { koSeenAll(); document.getElementById('kh-new').remove(); };
}

/* ---- 푸시(과목 공용: 한국사 ko · 중국어 zh · 매일 성경 bi · 중학 수학 ma) ----
   과목마다 「알림 받기」를 따로 켠다. 이 기기의 FCM 토큰을 private/{uid} 의 과목 배열(pushKo·pushZh·pushBi·pushMa)에 넣는다.
   보내기: 한국사 새 문제 = .github/workflows/ko-push.yml, 공부 알림 = .github/workflows/study-remind.yml(scripts/send_reminders.js).
   이 기기 기록: S.push = { ko: {on, tok, at, uid}, zh: …, bi: … } */
const PUSH_SUBJ = {
  ko: { field: 'pushKo', on: '🔔 새 문제·학습 알림을 받고 있어요', off: '🔔 새 문제·공부 알림을 받을까요?', what: '새 문제·학습 알림' },
  zh: { field: 'pushZh', on: '🔔 학습 알림을 받고 있어요', off: '🔔 공부를 놓치면 알려 드릴까요?', what: '학습 알림' },
  bi: { field: 'pushBi', on: '🔔 말씀 읽기 알림을 받고 있어요', off: '🔔 읽기가 밀리면 알려 드릴까요?', what: '말씀 읽기 알림' },
  ma: { field: 'pushMa', on: '🔔 모임방 대화·초대 알림을 받고 있어요', off: '🔔 모임방에 새 글·초대가 오면 알려 드릴까요?', what: '모임방 알림' },   // 중학 수학(2026-12-28): 성경과 따로 켠다
};
const PUSH_WHEN = {
  ko: '한 문제도 풀지 않은 날 저녁 8시, 다음 날 낮 12시에 알려요(풀 문제가 남아 있을 때, 일요일·공휴일 제외). 새 문제가 올라오면 바로 알려요.',
  zh: '그날 공부를 마치지 않으면 저녁 8시, 다음 날 낮 12시에 알려요(일요일·공휴일·쉬어가기 날 제외).',
  bi: '계획보다 밀렸으면 낮 12시·저녁 8시, 다음 날 아침 7시에 알려요(일요일은 쉼).',
  ma: '모임방에 새 글이 올라오거나 초대를 받으면 바로 알려요. 방마다 대화방의 🔔 로 끌 수 있어요.',
};
const PUSH_STD = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const PUSH_IOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function pushRec(sj) {
  S.push = S.push || {};
  if (sj === 'ko' && !S.push.ko && S.ko && S.ko.push) { S.push.ko = S.ko.push; delete S.ko.push; save(); }   // 예전 자리에서 옮김
  return S.push[sj] || null;
}
function pushState(sj) {   // 'off-config' | 'ios-home' | 'unsupported' | 'login' | 'denied' | 'on' | 'off'
  if (!(window.CN_CONFIG && window.CN_CONFIG.vapidKey) || !cloudConfigured()) return 'off-config';
  const ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!ok) return PUSH_IOS() && !PUSH_STD() ? 'ios-home' : 'unsupported';
  if (!CLOUD.user) return 'login';
  if (Notification.permission === 'denied') return 'denied';
  const r = pushRec(sj);
  return (r && r.on && Notification.permission === 'granted') ? 'on' : 'off';
}
// 알림 받기 줄. cls 로 과목 화면에 맞는 모양을 고른다(기본 kh-push = 한국사 홈)
function pushHtml(sj, cls = 'kh-push') {
  const st = pushState(sj), P = PUSH_SUBJ[sj];
  const msg = {
    'ios-home': `🔔 아이폰은 공유 버튼 → 「홈 화면에 추가」로 연 앱에서 ${P.what}을 받을 수 있어요.`,
    login: `🔔 로그인하면 ${P.what}을 받을 수 있어요.`,
    denied: '🔔 알림이 꺼져 있어요. 휴대폰 설정에서 이 앱의 알림을 허용해 주세요.',
  }[st];
  if (st === 'off-config' || st === 'unsupported') return '';
  if (msg) return `<p class="${cls}-note push-note">${msg}</p>`;
  return `<div class="${cls} push-line" data-push-box="${sj}"><span>${st === 'on' ? P.on : P.off}</span><button type="button" data-push="${sj}"${st === 'on' ? ' data-on="1"' : ''}>${st === 'on' ? '끄기' : '알림 받기'}</button></div>`;
}
let pushMsgP = null;
async function pushMessaging() {
  if (!pushMsgP) pushMsgP = (async () => {
    await initCloud();
    if (!firebase.messaging) await cloudLoadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-messaging-compat.js`);
    return firebase.messaging();
  })().catch((e) => { pushMsgP = null; throw e; });
  return pushMsgP;
}
async function pushToken() {
  const reg = await navigator.serviceWorker.ready;
  const m = await pushMessaging();
  return m.getToken({ vapidKey: window.CN_CONFIG.vapidKey, serviceWorkerRegistration: reg });
}
async function pushSave(sj, tok, old) {
  const FV = firebase.firestore.FieldValue, ref = CLOUD.db.doc(`private/${CLOUD.user.uid}`), f = PUSH_SUBJ[sj].field;
  if (old && old !== tok) await ref.set({ [f]: FV.arrayRemove(old) }, { merge: true });
  await ref.set({ [f]: FV.arrayUnion(tok) }, { merge: true });
  S.push = S.push || {}; S.push[sj] = { on: true, tok, at: Date.now(), uid: CLOUD.user.uid }; save();
}
async function pushOn(sj) {
  const p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error(p === 'denied' ? '알림을 허용하지 않았어요. 휴대폰 설정에서 바꿀 수 있어요.' : '알림 허용을 누르지 않았어요.');
  const tok = await pushToken();
  if (!tok) throw new Error('알림 주소를 받지 못했어요.');
  const r = pushRec(sj);
  await pushSave(sj, tok, r && r.tok);
}
async function pushOff(sj) {
  const r = pushRec(sj), tok = r && r.tok;
  S.push[sj] = { on: false }; save();
  if (tok && CLOUD.user) await CLOUD.db.doc(`private/${CLOUD.user.uid}`).set({ [PUSH_SUBJ[sj].field]: firebase.firestore.FieldValue.arrayRemove(tok) }, { merge: true });
  // 토큰은 기기에 하나라 다른 과목이 쓰고 있으면 지우지 않는다
  if (!Object.keys(PUSH_SUBJ).some((k) => k !== sj && S.push[k] && S.push[k].on)) { try { (await pushMessaging()).deleteToken(); } catch (e) { /* 무시 */ } }
}
function pushWire(root = document) {
  root.querySelectorAll('[data-push]').forEach((b) => {
    b.onclick = async () => {
      const sj = b.dataset.push, box = b.closest('[data-push-box]'), cls = box ? box.className.split(' ')[0] : 'kh-push';
      b.disabled = true; const t = b.textContent; b.textContent = '…';
      try { if (b.dataset.on) await pushOff(sj); else { await pushOn(sj); toast(PUSH_WHEN[sj], 'good'); } }
      catch (e) { alert((e && e.message && /[가-힣]/.test(e.message)) ? e.message : '알림 설정을 하지 못했어요. 잠시 뒤 다시 해 주세요.'); b.textContent = t; b.disabled = false; return; }
      if (box) { const w = document.createElement('div'); w.innerHTML = pushHtml(sj, cls); const n = w.firstElementChild; if (n) { box.replaceWith(n); pushWire(n.parentNode); } else box.remove(); }
    };
  });
}
// 토큰은 바뀔 수 있으니 받는 중이면 일주일에 한 번 다시 받아 서버와 맞춘다(다른 계정으로 로그인했으면 그 계정에 넣는다)
async function pushRefresh(sj) {
  try {
    const p = pushRec(sj);
    if (pushState(sj) !== 'on' || (p.uid === CLOUD.user.uid && Date.now() - (p.at || 0) < 7 * 864e5)) return;
    const tok = await pushToken(); if (tok) await pushSave(sj, tok, p.uid === CLOUD.user.uid ? p.tok : null);
  } catch (e) { /* 다음에 */ }
}
// 과목 홈에 넣는 줄: 아직 안 켠 경우에만 보인다(켠 뒤 끄기는 「내 정보」의 학습 알림에서)
function pushHomeHtml(sj, cls) { const st = pushState(sj); return st === 'on' ? '' : pushHtml(sj, cls); }
// 「내 정보」 학습 알림 칸
function pushMeHtml(sj) {
  if (!PUSH_SUBJ[sj]) return '';
  const h = pushHtml(sj, 'me-push'); if (!h) return '';
  return `${h}<p class="muted small">${PUSH_WHEN[sj]}</p>`;
}
const koPushHtml = () => pushHtml('ko');
const koPushWire = () => pushWire(document.getElementById('app') || document);
const koPushRefresh = () => pushRefresh('ko');
