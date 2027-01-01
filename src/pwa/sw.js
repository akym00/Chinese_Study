/* 每天15分钟 — 서비스워커
 * - 앱 화면(각 페이지 HTML): 인터넷이 되면 항상 새로 받고, 안 될 때만 **그 페이지의** 저장본을 보여 줍니다. (파일을 덮어써서 올리면 바로 반영)
 *   다른 과목 페이지(각 3KB 남짓)와 그 코드도 새로 받아 두어, 오프라인에서 어느 과목으로 옮겨 가도 열리게 합니다.
 *   (2027-01-01) 이 일은 페이지가 다 뜬 뒤 페이지가 보내는 'refresh' 신호 때 한다 — 지금 여는 과목 파일과 인터넷을 나눠 쓰지 않게.
 * - 아이콘·문제 은행·외부 라이브러리(Hanzi Writer, Firebase): 한 번 받으면 저장해 두고 오프라인에서도 사용
 * - 공통 코드·데이터(static/이름-지문.js|css): 내용이 바뀌면 파일 이름이 바뀌므로, 한 번 받으면 저장해 두고 다시 받지 않음.
 *   저장된 페이지들이 더 이상 가리키지 않는 지문 파일은 지웁니다.
 * - 로그인·동기화(Firestore/Auth) 통신은 저장하지 않고 그대로 통과
 * 문제가 생기면 이 파일을 sw-kill.js 내용으로 바꿔 올리면 스스로 삭제됩니다.
 */
const VERSION = 'v9';
const CACHE = 'cn-study-' + VERSION;
const PAGES = ['./', 'index.html', 'zh.html', 'ko.html', 'ja.html', 'topik.html', 'bible.html', 'math.html'];
const SHELL = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'questions/hsk1.json', 'questions/hsk2-3.json'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5.0/dist/hanzi-writer.min.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js'
];
const CACHEABLE_HOSTS = ['cdn.jsdelivr.net', 'unpkg.com', 'www.gstatic.com'];
const HASHED = /\/static\/[a-z-]+-[0-9a-f]{10}\.(js|css)$/;
const STATIC_REF = /static\/[a-z-]+-[0-9a-f]{10}\.(?:js|css)/g;

const abs = (u) => new URL(u, self.registration.scope).href;
// 페이지 저장 열쇠: 주소에서 ?검색어·#표시를 뗀 것
const pageKey = (url) => { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; };

// 저장된 페이지들이 가리키는 static/ 파일을 모두 갖춰 두고, 아무 페이지도 가리키지 않는 지문 파일은 지운다.
async function syncStatics(c) {
  const want = new Set();
  for (const p of PAGES) {
    const r = await c.match(abs(p));
    if (!r) continue;
    const html = await r.text();
    for (const m of html.matchAll(STATIC_REF)) want.add(abs(m[0]));
  }
  await Promise.all([...want].map(async (u) => {
    if (await c.match(u)) return;
    try { const res = await fetch(u); if (res.ok) await c.put(u, res); } catch (e) { /* 오프라인이면 다음 기회에 */ }
  }));
  for (const k of await c.keys()) {
    if (HASHED.test(new URL(k.url).pathname) && !want.has(k.url)) await c.delete(k);
  }
}

// 모든 과목 페이지를 새로 받아 저장(각 3KB 남짓). 너무 자주 하지 않도록 5분에 한 번.
let lastRefresh = 0;
async function refreshPages() {
  if (Date.now() - lastRefresh < 5 * 60 * 1000) return;
  lastRefresh = Date.now();
  const c = await caches.open(CACHE);
  await Promise.all(PAGES.map(async (p) => {
    try { const res = await fetch(abs(p), { cache: 'no-store' }); if (res.ok) await c.put(abs(p), res); } catch (e) { /* 무시 */ }
  }));
  await syncStatics(c);
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // 하나가 실패해도 설치는 계속(없는 파일 등)
    await Promise.all([...PAGES, ...SHELL].map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await Promise.all(LIBS.map((u) => c.add(new Request(u, { mode: 'no-cors' })).catch(() => {})));
    await syncStatics(c);
    lastRefresh = Date.now();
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

// 페이지 이동: 네트워크 우선. 오프라인이면 그 페이지의 저장본('/'와 index.html 은 서로 대신함).
const navigate = async (e) => {
  const c = await caches.open(CACHE);
  const key = pageKey(e.request.url);
  try {
    const res = await fetch(e.request, { cache: 'no-store' });
    if (res && res.ok) {
      await c.put(key, res.clone());   // 다른 과목 받아 두기는 페이지가 다 뜬 뒤(message 'refresh')
    }
    return res;
  } catch (err) {
    const root = abs('./'), idx = abs('index.html');
    const alt = key === root ? idx : key === idx ? root : null;
    const hit = (await c.match(key)) || (alt && await c.match(alt));
    if (hit) return hit;
    throw err;
  }
};
const networkFirst = async (req) => {
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res && res.ok) c.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true });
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

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (HASHED.test(url.pathname)) return e.respondWith(cacheFirst(req));   // 공통 코드·데이터: 지문이 같으면 내용도 같다
    if (url.pathname.includes('/images/')) return e.respondWith(cacheFirst(req));   // 시작 화면 그림: 한 번 받으면 저장해 두고 재사용
    if (req.mode === 'navigate') return e.respondWith(navigate(e));
    return e.respondWith(networkFirst(req));   // 문제 은행·설정 파일 등은 네트워크 우선
  }
  if (CACHEABLE_HOSTS.includes(url.hostname)) return e.respondWith(cacheFirst(req));
  // 그 밖(Firebase 로그인/데이터 통신 등)은 건드리지 않음
});

// 페이지가 다 뜬 뒤 보내는 신호: 그때 다른 과목 페이지와 코드를 받아 둔다(5분에 한 번)
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'refresh') e.waitUntil(refreshPages());
});

// 푸시 알림(한국사 새 문제 등, Firebase Cloud Messaging). 보내는 쪽은 data: {title, body, url} 만 보낸다.
// 아이폰은 푸시를 받으면 반드시 알림을 띄워야 하므로 내용이 없어도 기본 문구로 띄운다.
self.addEventListener('push', (e) => {
  let j = {};
  try { j = e.data ? e.data.json() : {}; } catch (err) { j = { data: { body: e.data && e.data.text() } }; }
  const d = { ...(j.notification || {}), ...(j.data || {}) };
  const title = d.title || '하루 15분';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '새 소식이 있어요.', icon: abs('icon-192.png'), badge: abs('icon-192.png'),
    tag: d.tag || 'cn-study', renotify: !!d.tag, data: { url: d.url || 'ko.html' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = abs((e.notification.data && e.notification.data.url) || 'ko.html');
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (pageKey(w.url) === pageKey(target) && 'focus' in w) {   // 이미 열린 화면이면 앞으로 가져오고, 대화방 주소면 그 방을 열라고 알린다
        if (new URL(target).hash) w.postMessage({ type: 'open', url: target });
        return w.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
