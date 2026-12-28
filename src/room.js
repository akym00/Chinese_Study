/* ============ 모임방 대화·초대 (매일 성경·중학 수학 공용, 2026-12-28 bi-extra.js 에서 옮김) ============
 * 방은 과목에 속하고(rooms/{코드}.subject), 지금 페이지 과목의 방만 지켜본다. ROOM_SJ = 모임방이 있는 과목. */
const ROOM_SJ = (sj) => sj === 'bi' || sj === 'ma';
const roomSjNow = () => ROOM_SJ(curSubject());
/* ============ 모임방 대화 (2026-12-22 1단계: 앱 안 채팅) ============
 * rooms/{코드}/msgs/{id} = { uid, name, text, at(서버 시각) }. 방 멤버만 읽고 쓴다(Firestore 규칙, src/FIREBASE-SETUP.md).
 * 화면을 열어 둔 동안 onSnapshot 으로 바로 보이고, 내가 들어간 (지금 과목) 방마다 최근 글을 지켜보며 안 읽은 수를 아래 메뉴 「모임방」에 띄운다.
 * 읽은 곳은 이 기기 S.chatSeen[코드] = 마지막으로 본 글 시각(ms). 휴대폰 알림(앱이 꺼져 있을 때)은 2단계. */
const CHAT = { watch: {}, unread: {}, last: {}, open: null };
const chatSeen = () => (S.chatSeen = S.chatSeen || {});
const chatMs = (d) => { const t = d.at; return t && t.toMillis ? t.toMillis() : (typeof t === 'number' ? t : Date.now()); };
const chatMuted = (code) => !!(S.chatMute && S.chatMute[code]);
// 알림을 눌렀는데 앱이 이미 열려 있으면 sw.js 가 주소를 알려 준다 → 그 방으로
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => {
  const d = e.data || {}; if (d.type !== 'open' || !d.url) return;
  const h = String(d.url).match(/#chat=([A-Z0-9]{6})$/); if (!h || !roomSjNow()) return;
  if (CLOUD.rooms && CLOUD.rooms[h[1]]) renderBiChat(h[1]); else history.replaceState(null, '', '#chat=' + h[1]);   // 로그인 확인 뒤 chatWatch 가 연다
});
const chatBiRooms = () => (typeof myRooms === 'function' ? myRooms(curSubject()) : []);

function chatWatch() {
  if (typeof CLOUD === 'undefined' || !CLOUD.db || !CLOUD.user || !roomSjNow()) return;
  const want = new Set(chatBiRooms());
  for (const k of Object.keys(CHAT.watch)) if (!want.has(k)) { CHAT.watch[k](); delete CHAT.watch[k]; delete CHAT.unread[k]; }
  for (const k of want) {
    if (CHAT.watch[k]) continue;
    CHAT.watch[k] = CLOUD.db.collection(`rooms/${k}/msgs`).orderBy('at', 'desc').limit(30).onSnapshot((snap) => {
      const me = CLOUD.user && CLOUD.user.uid, seen = chatSeen()[k] || 0; let n = 0, last = 0;
      snap.forEach((d) => { const x = d.data({ serverTimestamps: 'estimate' }), t = chatMs(x); last = Math.max(last, t); if (x.uid !== me && t > seen) n++; });
      CHAT.last[k] = last;
      CHAT.unread[k] = CHAT.open === k ? 0 : n;
      chatBadges();
    }, () => { /* 방이 없어졌거나 규칙이 아직 없음 */ });
  }
  chatBadges();
  const h = location.hash.match(/^#chat=([A-Z0-9]{6})$/);   // 알림을 눌러 들어온 경우(2단계에서 씀)
  if (h && want.has(h[1])) { history.replaceState(null, '', location.pathname + location.search); renderBiChat(h[1]); }
}
function chatReset() { Object.values(CHAT.watch).forEach((f) => f()); CHAT.watch = {}; CHAT.unread = {}; chatStop(); chatBadges(); }
function chatBadges() {
  const tot = Object.values(CHAT.unread).reduce((a, b) => a + b, 0);
  const nb = document.querySelector('nav button[data-view="share"]');
  if (nb) { let e = nb.querySelector('.nav-badge'); if (!e) { e = document.createElement('span'); e.className = 'nav-badge'; nb.appendChild(e); } e.textContent = tot > 99 ? '99+' : tot; e.hidden = !tot; }
  document.querySelectorAll('[data-bix^="chat:"]').forEach((b) => { const n = CHAT.unread[b.dataset.bix.slice(5)] || 0; const s = b.querySelector('em'); if (s) { s.textContent = n > 99 ? '99+' : n; s.hidden = !n; } });
}
// 모임방 목록 한 줄에 붙는 대화 버튼 (cloud.js drawRooms 가 부른다)
// 「모임방」 탭을 누르면: 대화방을 열어 둔 채 다른 탭에 갔던 경우 그 대화방으로 (ko.js koShare 가 부른다)
function chatResume() {
  const k = CHAT.resume;
  if (!k || !CLOUD.user || !(CLOUD.rooms && CLOUD.rooms[k])) { CHAT.resume = null; return false; }
  renderBiChat(k); return true;
}
function chatBtnHTML(k) { const n = CHAT.unread[k] || 0; return `<button class="icon ch-open" data-bix="chat:${k}">💬 대화<em${n ? '' : ' hidden'}>${n}</em></button>`; }

const chatTime = (t) => { const d = new Date(t), h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; };
const chatDay = (t) => { const d = new Date(t); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`; };
function chatAv(m) {
  const nm = (m && m.name) || '?', ini = esc([...nm.trim()][0] || '?');
  const src = m && typeof m.av === 'string' && (/^data:image\/jpeg;base64,/.test(m.av) || /^https:\/\//.test(m.av)) ? m.av : '';
  return `<span class="ch-av"><i>${ini}</i>${src ? `<img src="${esc(src)}" alt="" onerror="this.remove()">` : ''}</span>`;
}

let chatUnsub = null, chatMemUnsub = null, chatVis = null;
function chatStop() {
  if (chatUnsub) { chatUnsub(); chatUnsub = null; }
  if (chatMemUnsub) { chatMemUnsub(); chatMemUnsub = null; }
  if (chatVis) { document.removeEventListener('visibilitychange', chatVis); chatVis = null; }
  CHAT.open = null; document.body.classList.remove('ch-typing', 'ch-open');
  if (window.visualViewport) { window.visualViewport.onresize = null; window.visualViewport.onscroll = null; }
  window.onresize = null;
}
async function renderBiChat(code) {
  const tk = ++viewToken; stopRec(); hideTip(); session = null; if (typeof biTimerStop === 'function') biTimerStop(); chatStop();
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === 'share'));
  const name = (CLOUD.rooms && CLOUD.rooms[code]) || code;
  app.innerHTML = `<section class="panel bi-chat"><div class="det-head"><button class="back-btn" data-bix="chatback" aria-label="돌아가기" title="돌아가기">←</button><h2>💬 ${esc(name)} <small class="muted" id="ch-cnt"></small></h2><button type="button" class="ch-bell" id="ch-bell" data-bix="chatmute:${code}" aria-label="이 방 알림" title="이 방 알림">${chatMuted(code) ? '🔕' : '🔔'}</button></div>
    ${typeof pushHomeHtml === 'function' ? pushHomeHtml(curSubject(), 'ch-push') : ''}
    <div class="ch-list" id="ch-list"><p class="muted">대화를 불러오는 중…</p></div>
    <form class="ch-form" id="ch-form"><textarea id="ch-in" rows="1" maxlength="500" placeholder="메시지 입력" enterkeyhint="send"></textarea><button type="submit" class="ch-send" id="ch-send" aria-label="보내기" title="보내기" disabled>↑</button></form>
    <p class="build-msg" id="ch-msg"></p></section>`;
  if (typeof pushWire === 'function') { pushWire(app); if (typeof pushRefresh === 'function') pushRefresh(curSubject()); }
  if (!CLOUD.user || !CLOUD.db) { document.getElementById('ch-list').innerHTML = '<p class="muted">로그인하면 방 사람들과 대화할 수 있어요.</p>'; return; }
  CHAT.open = code; CHAT.unread[code] = 0; chatBadges();
  const list = document.getElementById('ch-list'), inp = document.getElementById('ch-in'), form = document.getElementById('ch-form');
  // 대화 화면은 화면에 고정: 머리 아래부터 아래 메뉴(입력 중이면 키보드) 위까지. 글이 많아지면 목록 안에서만 스크롤
  window.scrollTo(0, 0);
  const sec = app.querySelector('.bi-chat');
  const topBase = Math.max(0, app.getBoundingClientRect().top);
  document.body.classList.add('ch-open');
  const mo = new MutationObserver(() => { if (!sec.isConnected) { mo.disconnect(); if (CHAT.open === code) chatStop(); else document.body.classList.remove('ch-open'); } });   // 다른 화면으로 가면 고정을 푼다
  mo.observe(app, { childList: true });
  const fit = () => {
    if (!sec.isConnected) return;
    const vv = window.visualViewport, vh = vv ? vv.height : window.innerHeight, off = vv ? vv.offsetTop : 0;
    const nav = document.body.classList.contains('ch-typing') ? 0 : ((document.querySelector('header nav') || {}).offsetHeight || 0);
    sec.style.top = (off + topBase) + 'px';
    sec.style.height = Math.max(220, vh - topBase - nav - 6) + 'px';
  };
  CHAT.resume = code;   // 다른 탭에 갔다가 「모임방」으로 돌아오면 이 대화방을 다시 연다
  let members = {}, msgsNow = null, first = true;
  // 방 멤버(이름·사진·읽은 곳 chatRead)를 실시간으로: 누가 읽으면 안 읽은 수가 바로 줄어든다
  chatMemUnsub = CLOUD.db.collection(`rooms/${code}/members`).onSnapshot((ms) => {
    if (tk !== viewToken) return;
    members = {}; ms.forEach((d) => { members[d.id] = d.data(); });
    const c = document.getElementById('ch-cnt'); if (c) c.textContent = Object.keys(members).length ? `${Object.keys(members).length}명` : '';
    if (msgsNow) draw(msgsNow);
  }, () => { /* 읽지 못해도 글은 보인다 */ });
  // 내가 읽은 곳을 방 멤버 문서에 남긴다(화면을 보고 있을 때만)
  let readSent = 0;
  const markRead = () => {
    if (!msgsNow || !msgsNow.length || document.visibilityState !== 'visible' || CHAT.open !== code) return;
    const last = msgsNow[msgsNow.length - 1].t, me = CLOUD.user.uid, mine = members[me];
    if (last <= Math.max(readSent, (mine && mine.chatRead) || 0)) return;
    readSent = last; if (mine) mine.chatRead = last;
    CLOUD.db.doc(`rooms/${code}/members/${me}`).set({ chatRead: last }, { merge: true }).catch(() => { readSent = 0; });
  };
  chatVis = () => { if (document.visibilityState === 'visible') { markRead(); if (msgsNow) draw(msgsNow); } };
  document.addEventListener('visibilitychange', chatVis);
  const unreadOf = (m) => { let n = 0; for (const [uid, v] of Object.entries(members)) if (uid !== m.uid && ((v && v.chatRead) || 0) < m.t) n++; return n; };
  const draw = (msgs) => {
    msgsNow = msgs;
    const me = CLOUD.user.uid, nearEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    let html = '', prevDay = '', prevUid = '';
    msgs.forEach((m, i) => {
      const day = chatDay(m.t), nx = msgs[i + 1];
      if (day !== prevDay) { html += `<div class="ch-day"><span>${day}</span></div>`; prevDay = day; prevUid = ''; }
      const mine = m.uid === me, head = !mine && m.uid !== prevUid;
      const showT = !nx || nx.uid !== m.uid || chatTime(nx.t) !== chatTime(m.t) || chatDay(nx.t) !== day;
      const who = members[m.uid] || { name: m.name };
      html += `<div class="ch-row${mine ? ' me' : ''}${head ? ' head' : ''}">${mine ? '' : head ? chatAv(who) : '<span class="ch-av sp"></span>'}<div class="ch-col">${head ? `<small class="ch-nm">${esc(who.name || m.name || '-')}</small>` : ''}<div class="ch-line"><div class="ch-bub"${mine ? ` data-bix="chatdel:${m.id}"` : ''}>${esc(m.text)}</div>${(() => { const n = unreadOf(m); return n || showT ? `<div class="ch-meta">${n ? `<b class="ch-unr">${n}</b>` : ''}${showT ? `<time>${chatTime(m.t)}</time>` : ''}</div>` : ''; })()}</div></div></div>`;
      prevUid = m.uid;
    });
    list.innerHTML = html || `<p class="muted ch-empty">아직 대화가 없어요. ${curSubject() === 'ma' ? '오늘 푼 문제 이야기로' : '오늘 읽은 말씀 이야기로'} 먼저 인사해 보세요 🙂</p>`;
    if (first || nearEnd) list.scrollTop = list.scrollHeight;
    first = false;
    const last = msgs.length ? msgs[msgs.length - 1].t : 0;
    if (last > (chatSeen()[code] || 0)) { chatSeen()[code] = last; save(); }
    markRead();
  };
  chatUnsub = CLOUD.db.collection(`rooms/${code}/msgs`).orderBy('at', 'desc').limit(200).onSnapshot((snap) => {
    if (tk !== viewToken) { chatStop(); return; }
    const msgs = []; snap.forEach((d) => { const x = d.data({ serverTimestamps: 'estimate' }); msgs.push({ id: d.id, uid: x.uid, name: x.name, text: String(x.text || ''), t: chatMs(x) }); });
    draw(msgs.reverse());
  }, (e) => { if (tk === viewToken) list.innerHTML = `<p class="build-msg bad">${esc(/permission/i.test(String(e && (e.code || e.message))) ? '대화를 열 수 없어요. 관리자가 Firebase 보안 규칙에 「모임방 대화」를 추가해야 해요.' : cloudErrText(e))}</p>`; });
  const grow = () => { inp.style.height = 'auto'; inp.style.height = Math.min(110, inp.scrollHeight) + 'px'; document.getElementById('ch-send').disabled = !inp.value.trim(); fit(); };
  inp.addEventListener('input', grow);
  inp.addEventListener('focus', () => { document.body.classList.add('ch-typing'); setTimeout(() => { fit(); list.scrollTop = list.scrollHeight; }, 250); });
  inp.addEventListener('blur', () => { setTimeout(() => { document.body.classList.remove('ch-typing'); fit(); }, 150); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); } });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = inp.value.trim(); if (!text) return;
    const btn = document.getElementById('ch-send'); btn.disabled = true;
    const u = CLOUD.user;
    try {
      await CLOUD.db.collection(`rooms/${code}/msgs`).add({ uid: u.uid, name: (u.displayName || (u.email || '').split('@')[0]).slice(0, 40), text: text.slice(0, 500), at: firebase.firestore.FieldValue.serverTimestamp() });
      inp.value = ''; grow(); list.scrollTop = list.scrollHeight;
    } catch (err) { const m = document.getElementById('ch-msg'); if (m) { m.className = 'build-msg bad'; m.textContent = /permission/i.test(String(err && (err.code || err.message))) ? '보내지 못했어요. 이 방 멤버인지, 보안 규칙이 추가되었는지 확인해 주세요.' : cloudErrText(err); } }
    btn.disabled = !inp.value.trim(); inp.focus();
  };
  if (window.visualViewport) { window.visualViewport.onresize = fit; window.visualViewport.onscroll = fit; }
  window.onresize = fit;
  fit(); list.scrollTop = list.scrollHeight;
}
app.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-bix]'); if (!el || !roomSjNow()) return;
  const s = el.dataset.bix;
  if (s.startsWith('chat:')) return renderBiChat(s.slice(5));
  if (s === 'chatback') { chatStop(); CHAT.resume = null; return go('share'); }
  if (s.startsWith('chatmute:')) {   // 이 방 휴대폰 알림 켜기/끄기 → private/{uid}.chatMute[코드] (알림 서버가 읽는다)
    const code = s.slice(9), m = !chatMuted(code);
    (S.chatMute = S.chatMute || {})[code] = m; save();
    el.textContent = m ? '🔕' : '🔔';
    toast(m ? '이 방 알림을 껐어요' : '이 방 알림을 켰어요', 'good');
    try { await CLOUD.db.doc(`private/${CLOUD.user.uid}`).set({ chatMute: { [code]: m } }, { merge: true }); } catch (err) { toast(cloudErrText(err), 'bad'); }
    return;
  }
  if (s.startsWith('chatdel:')) {
    const code = CHAT.open; if (!code) return;
    if (!(await askConfirm('이 메시지를 지울까요?'))) return;
    try { await CLOUD.db.doc(`rooms/${code}/msgs/${s.slice(8)}`).delete(); } catch (err) { toast(cloudErrText(err), 'bad'); }
  }
});
// 다른 화면으로 가면 대화 듣기를 끊는다(안 읽은 수 지켜보기는 계속)
document.addEventListener('click', (e) => { const b = e.target.closest('nav button[data-view]'); if (b && CHAT.open) chatStop(); }, true);

/* ============ 모임방 초대 (2026-12-23) ============
 * 「초대」 → 같은 과목 사용자 목록(dir/bi/members, 이름·사진) → 누르면 invites/{그 사람}/items/{방 코드} = {from, fromName, room, subject, at}.
 * 받은 사람은 앱(매일 성경)을 열어 두면 바로 초대 창이 뜨고, 수락하면 코드 입력 없이 그 방에 들어간다. 거절하면 초대를 지운다.
 * 앱이 꺼져 있을 때의 휴대폰 알림은 대화 알림과 함께 2단계. */
async function roomInvitePick(code, sj) {
  if (!CLOUD.user || !CLOUD.db) return;
  const room = (CLOUD.rooms && CLOUD.rooms[code]) || code;
  const inRoom = new Set(((CLOUD.cache && CLOUD.cache['room:' + code]) || []).map((r) => r.id));
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal inv-pick" role="dialog" aria-modal="true"><h4>➕ 「${esc(room)}」에 초대하기</h4>
    <input type="search" class="inv-q" placeholder="이름으로 찾기" autocomplete="off">
    <div class="inv-list"><p class="muted">사용자 목록을 불러오는 중…</p></div>
    <p class="muted small">${esc(subjName(sj))}을(를) 쓰는 사람 가운데 초대 받기를 켠 사람만 보여요. 누르면 초대가 가고, 상대가 수락하면 이 방에 들어와요.</p>
    <div class="row"><button type="button" data-x>닫기</button></div></div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.querySelector('[data-x]').onclick = close;
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
  const box = ov.querySelector('.inv-list'), q = ov.querySelector('.inv-q');
  let users = [];
  try {
    const snap = await CLOUD.db.collection(`dir/${sj}/members`).get();
    snap.forEach((d) => { if (d.id !== CLOUD.user.uid) users.push({ id: d.id, ...d.data() }); });
    users.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ko'));
  } catch (e) { box.innerHTML = `<p class="build-msg bad">${esc(/permission/i.test(String(e && (e.code || e.message))) ? '초대 목록을 열 수 없어요. 관리자가 Firebase 보안 규칙에 「모임방 초대」를 추가해야 해요.' : cloudErrText(e))}</p>`; return; }
  const sent = new Set();
  const draw = () => {
    const t = q.value.trim().toLowerCase(), xs = users.filter((u) => !t || String(u.name || '').toLowerCase().includes(t));
    box.innerHTML = xs.length ? xs.map((u) => {
      const st = inRoom.has(u.id) ? '참여 중' : sent.has(u.id) ? '초대함' : '';
      return `<button type="button" class="inv-u" data-u="${esc(u.id)}"${st ? ' disabled' : ''}>${chatAv(u)}<b>${esc(u.name || '-')}</b>${st ? `<small>${st}</small>` : '<i>초대</i>'}</button>`;
    }).join('') : `<p class="muted">${users.length ? '찾는 이름이 없어요.' : '아직 초대할 수 있는 사용자가 없어요.'}</p>`;
    box.querySelectorAll('.inv-u:not([disabled])').forEach((b) => {
      b.onclick = async () => {
        const u = users.find((x) => x.id === b.dataset.u); if (!u) return;
        if (!(await askConfirm(`${u.name || '이 사용자'}님을 「${room}」에 초대할까요?`))) return;
        b.disabled = true;
        try {
          const me = CLOUD.user;
          await CLOUD.db.doc(`invites/${u.id}/items/${code}`).set({ from: me.uid, fromName: (me.displayName || (me.email || '').split('@')[0]).slice(0, 40), room: String(room).slice(0, 40), subject: sj, at: firebase.firestore.FieldValue.serverTimestamp() });
          sent.add(u.id); const g = typeof bamRoomInvite === 'function' ? bamRoomInvite(sj, u.id) : 0;
          toast(`${u.name || ''}님에게 초대를 보냈어요${g ? ` 🎋 +${g}` : ''}`, 'good'); draw();
        } catch (e) { b.disabled = false; toast(/permission/i.test(String(e && (e.code || e.message))) ? '이미 초대했거나(상대가 아직 답하지 않음) 보낼 수 없어요.' : cloudErrText(e), 'bad'); }
      };
    });
  };
  q.addEventListener('input', draw);
  draw();
}

const INV = { unsub: null, uid: null, shown: new Set(), queue: [], open: false };
function inviteWatch() {
  const u = typeof CLOUD !== 'undefined' && CLOUD.user;
  if (INV.unsub && (!u || INV.uid !== u.uid)) { INV.unsub(); INV.unsub = null; INV.uid = null; INV.queue = []; }
  if (!u || !CLOUD.db || INV.unsub || !roomSjNow()) return;
  INV.uid = u.uid;
  INV.unsub = CLOUD.db.collection(`invites/${u.uid}/items`).onSnapshot((snap) => {
    snap.forEach((d) => { const x = d.data() || {}; if ((x.subject || 'bi') !== curSubject() || INV.shown.has(d.id)) return; INV.shown.add(d.id); INV.queue.push({ code: d.id, ...x }); });
    inviteNext();
  }, () => { /* 규칙이 아직 없음 */ });
}
function inviteNext() {
  if (INV.open || !INV.queue.length) return;
  const iv = INV.queue.shift(), code = iv.code;
  const del = () => CLOUD.db.doc(`invites/${INV.uid}/items/${code}`).delete().catch(() => {});
  if (CLOUD.rooms && CLOUD.rooms[code]) { del(); return inviteNext(); }   // 이미 들어간 방
  INV.open = true;
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal inv-ask" role="dialog" aria-modal="true"><div class="inv-ic">📨</div><h4>모임방 초대</h4>
    <p><b></b>님이 <b></b> 모임방에 초대했어요.</p><p class="muted small">수락하면 코드 입력 없이 바로 들어가요.</p>
    <div class="row inv-btns"><button type="button" data-no>거절</button><button type="button" data-later>나중에</button><button type="button" class="primary" data-ok>수락</button></div></div>`;
  const bs = ov.querySelectorAll('p b'); bs[0].textContent = iv.fromName || '누군가'; bs[1].textContent = `「${iv.room || code}」`;
  const done = () => { ov.remove(); INV.open = false; setTimeout(inviteNext, 300); };
  ov.querySelector('[data-no]').onclick = () => { del(); done(); };
  ov.querySelector('[data-later]').onclick = () => done();   // 다음에 앱을 열면 다시 뜬다
  ov.querySelector('[data-ok]').onclick = async () => {
    const ok = ov.querySelector('[data-ok]'); ok.disabled = true; ok.textContent = '들어가는 중…';
    try {
      const snap = await CLOUD.db.doc(`rooms/${code}`).get();
      if (!snap.exists) { del(); toast('없어진 모임방이에요', 'bad'); return done(); }
      const name = snap.data().name || iv.room || code;
      await cloudJoinRoom(code, name, curSubject());
      await del();
      CLOUD.scope = 'room:' + code; CLOUD.cache = {};
      toast(`「${name}」 모임방에 들어왔어요`, 'good');
      done(); go('share');
    } catch (e) { ok.disabled = false; ok.textContent = '수락'; toast(cloudErrText(e), 'bad'); }
  };
  document.body.appendChild(ov);
}
