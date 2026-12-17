/* 每天15分钟 — 서비스워커
 * - 앱 화면(index.html): 인터넷이 되면 항상 새로 받고, 안 될 때만 저장본을 보여 줍니다. (파일을 덮어써서 올리면 바로 반영)
 * - 아이콘·문제 은행·외부 라이브러리(Hanzi Writer, Firebase): 한 번 받으면 저장해 두고 오프라인에서도 사용
 * - 공통 코드·데이터(static/이름-지문.js|css): 내용이 바뀌면 파일 이름이 바뀌므로, 한 번 받으면 저장해 두고 다시 받지 않음.
 *   같은 이름의 예전 지문 파일은 새 파일을 저장할 때 지웁니다.
 * - 로그인·동기화(Firestore/Auth) 통신은 저장하지 않고 그대로 통과
 * 문제가 생기면 이 파일을 sw-kill.js 내용으로 바꿔 올리면 스스로 삭제됩니다.
 */
const VERSION = 'v6';
const CACHE = 'cn-study-' + VERSION;
const SHELL = ['./', 'zh.html', 'ko.html', 'ja.html', 'topik.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'questions/hsk1.json', 'questions/hsk2-3.json'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5.0/dist/hanzi-writer.min.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js'
];
const CACHEABLE_HOSTS = ['cdn.jsdelivr.net', 'unpkg.com', 'www.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // 하나가 실패해도 설치는 계속(없는 파일 등)
    await Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await Promise.all(LIBS.map((u) => c.add(new Request(u, { mode: 'no-cors' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('cn-study-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const networkFirst = async (req, fallbackKey) => {
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res && res.ok) c.put(fallbackKey || req, res.clone());
    return res;
  } catch (err) {
    const hit = await c.match(fallbackKey || req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
};
const cacheFirst = async (req) => {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
  return res;
};

// static/<이름>-<지문 10자리>.(js|css): 지문이 같으면 내용도 같으므로 저장본을 그대로 쓴다.
const HASHED = /\/static\/([a-z-]+)-[0-9a-f]{10}\.(js|css)$/;
const hashedFirst = async (req, prefix) => {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) {
    await c.put(req, res.clone());
    // 같은 이름의 예전 지문 파일은 지운다(저장 공간 정리)
    for (const k of await c.keys()) {
      const m = new URL(k.url).pathname.match(HASHED);
      if (m && m[1] === prefix && k.url !== req.url) c.delete(k);
    }
  }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    // 화면(페이지 이동)과 문제 은행·설정 파일은 네트워크 우선
    const hm = url.pathname.match(HASHED);
    if (hm) return e.respondWith(hashedFirst(req, hm[1]));   // 공통 코드·데이터: 한 번 받으면 재사용
    if (url.pathname.includes('/images/')) return e.respondWith(cacheFirst(req));   // 시작 화면 그림: 한 번 받으면 저장해 두고 재사용
    if (req.mode === 'navigate') return e.respondWith(networkFirst(req, './'));
    return e.respondWith(networkFirst(req));
  }
  if (CACHEABLE_HOSTS.includes(url.hostname)) return e.respondWith(cacheFirst(req));
  // 그 밖(Firebase 로그인/데이터 통신 등)은 건드리지 않음
});
