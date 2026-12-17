/* 비상 해제용: 문제가 생기면 이 내용을 sw.js 로 이름을 바꿔 올리세요.
 * 다음 접속 때 휴대폰의 서비스워커와 저장본(캐시)을 모두 지우고, 일반 웹페이지 방식으로 돌아갑니다.
 * (학습 기록·녹음은 지워지지 않습니다.) */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
    const cs = await self.clients.matchAll({ type: 'window' });
    cs.forEach((c) => c.navigate(c.url));
  })());
});
