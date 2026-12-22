/* =====================================================================
   서버(클라우드) 연결 설정 — 계정·진척 공유 기능
   값을 비우면(firebase: null) 앱은 이 기기 안에서만 동작합니다.
   ===================================================================== */
window.CN_CONFIG = {
  firebase: {
    apiKey: "AIzaSyBSO_QTYXpGU29cSuvgov-BtW-Hcd_y4n4",
    authDomain: "cn-study-4e619.firebaseapp.com",
    projectId: "cn-study-4e619",
    storageBucket: "cn-study-4e619.firebasestorage.app",
    messagingSenderId: "99992054244",
    appId: "1:99992054244:web:6a99507cf1b7605ea7fff1"
  },
  // 웹 푸시 공개 키(Firebase 콘솔 → 프로젝트 설정 → 클라우드 메시징 → 웹 푸시 인증서 「키 쌍」). 공개돼도 되는 값.
  // 비워 두면 한국사 「새 문제 알림 받기」 버튼이 보이지 않는다.
  vapidKey: "BN-25r_lQWvQCerMokoktQduE2bq-NXxnxTmH8CwZuHbAcul4EGLZbcnoAsnZJTjEV06BnvSpGg3J93rwN4rmAY",
};
