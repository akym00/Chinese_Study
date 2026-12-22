'use strict';
/* ============ 한국사: 새 문제 알림(앱 안 배너 + 휴대폰 푸시) ============
   배너: 이 기기에서 마지막으로 본 가장 큰 문제 번호(S.ko.seenMax)보다 큰 번호의 문제가 있으면 홈에 「새 문제 N개」.
         처음 여는 기기는 지금 문제까지를 본 것으로 둔다(배너 없음). 「풀어 보기」나 「닫기」를 누르면 본 것으로 한다.
   푸시: 로그인한 사용자가 「새 문제 알림 받기」를 누르면 Firebase Cloud Messaging 토큰을 private/{uid}.pushKo 배열에 넣는다.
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

/* ---- 푸시 ---- */
const KO_PUSH_STD = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const KO_PUSH_IOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function koPushState() {   // 'off-config' | 'ios-home' | 'unsupported' | 'login' | 'denied' | 'on' | 'off'
  if (!(window.CN_CONFIG && window.CN_CONFIG.vapidKey) || !cloudConfigured()) return 'off-config';
  const ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!ok) return KO_PUSH_IOS() && !KO_PUSH_STD() ? 'ios-home' : 'unsupported';
  if (!CLOUD.user) return 'login';
  if (Notification.permission === 'denied') return 'denied';
  return (S.ko && S.ko.push && S.ko.push.on && Notification.permission === 'granted') ? 'on' : 'off';
}
function koPushHtml() {
  const st = koPushState();
  const msg = {
    'ios-home': '🔔 아이폰은 공유 버튼 → 「홈 화면에 추가」로 연 앱에서 새 문제 알림을 받을 수 있어요.',
    login: '🔔 로그인하면 새 문제가 나올 때 알림을 받을 수 있어요.',
    denied: '🔔 알림이 꺼져 있어요. 휴대폰 설정에서 이 앱의 알림을 허용해 주세요.',
  }[st];
  if (st === 'off-config' || st === 'unsupported') return '';
  if (msg) return `<p class="kh-push-note">${msg}</p>`;
  return st === 'on'
    ? `<div class="kh-push"><span>🔔 새 문제 알림을 받고 있어요</span><button type="button" id="kh-push" data-on="1">끄기</button></div>`
    : `<div class="kh-push"><span>🔔 새 문제가 나오면 알려 드릴까요?</span><button type="button" id="kh-push">알림 받기</button></div>`;
}
let koMsgP = null;
async function koMessaging() {
  if (!koMsgP) koMsgP = (async () => {
    await initCloud();
    if (!firebase.messaging) await cloudLoadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-messaging-compat.js`);
    return firebase.messaging();
  })().catch((e) => { koMsgP = null; throw e; });
  return koMsgP;
}
async function koPushToken() {
  const reg = await navigator.serviceWorker.ready;
  const m = await koMessaging();
  return m.getToken({ vapidKey: window.CN_CONFIG.vapidKey, serviceWorkerRegistration: reg });
}
async function koPushSave(tok, old) {
  const FV = firebase.firestore.FieldValue, ref = CLOUD.db.doc(`private/${CLOUD.user.uid}`);
  if (old && old !== tok) await ref.set({ pushKo: FV.arrayRemove(old) }, { merge: true });
  await ref.set({ pushKo: FV.arrayUnion(tok) }, { merge: true });
  S.ko.push = { on: true, tok, at: Date.now(), uid: CLOUD.user.uid }; save();
}
async function koPushOn() {
  const p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error(p === 'denied' ? '알림을 허용하지 않았어요. 휴대폰 설정에서 바꿀 수 있어요.' : '알림 허용을 누르지 않았어요.');
  const tok = await koPushToken();
  if (!tok) throw new Error('알림 주소를 받지 못했어요.');
  await koPushSave(tok, S.ko.push && S.ko.push.tok);
}
async function koPushOff() {
  const tok = S.ko.push && S.ko.push.tok;
  S.ko.push = { on: false }; save();
  if (tok && CLOUD.user) await CLOUD.db.doc(`private/${CLOUD.user.uid}`).set({ pushKo: firebase.firestore.FieldValue.arrayRemove(tok) }, { merge: true });
  try { (await koMessaging()).deleteToken(); } catch (e) { /* 무시 */ }
}
function koPushWire() {
  const b = document.getElementById('kh-push'); if (!b) return;
  b.onclick = async () => {
    b.disabled = true; const t = b.textContent; b.textContent = '…';
    try { if (b.dataset.on) await koPushOff(); else await koPushOn(); }
    catch (e) { alert((e && e.message && /[가-힣]/.test(e.message)) ? e.message : '알림 설정을 하지 못했어요. 잠시 뒤 다시 해 주세요.'); b.textContent = t; }
    const box = b.closest('.kh-push'); if (box) { box.outerHTML = koPushHtml(); koPushWire(); }
  };
}
// 토큰은 바뀔 수 있으니 받는 중이면 일주일에 한 번 다시 받아 서버와 맞춘다(다른 계정으로 로그인했으면 그 계정에 넣는다)
async function koPushRefresh() {
  try {
    const p = S.ko && S.ko.push;
    if (koPushState() !== 'on' || (p.uid === CLOUD.user.uid && Date.now() - (p.at || 0) < 7 * 864e5)) return;
    const tok = await koPushToken(); if (tok) await koPushSave(tok, p.uid === CLOUD.user.uid ? p.tok : null);
  } catch (e) { /* 다음에 */ }
}
