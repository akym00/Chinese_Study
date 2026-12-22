'use strict';
/* ============ 중국어: 학습 경험자의 시작 위치(건너뛴 구간 인정) + 배치 시험 ============
   S.skip = { n, week, at, test }  — 일차(세션) 0 ~ n-1 은 「건너뜀(인정)」. 직접 학습한 일차 = S.cursor - n.
   · 진척 막대: 건너뛴 구간은 빗금으로, 직접 학습한 구간만 진하게(renderHome).
   · 연속 학습일·학습 일수·성적·나눔방 순위(완료 일차)·학습 알림은 직접 학습한 것만 센다(S.completed·checks 는 원래 직접 학습만 기록).
   · 로드맵·주차 화면: 건너뛴 주차·일차는 「건너뜀」 표시, 누르면 자유 학습.
   · 시작 위치 바꾸기: 앞으로(더 쉬운 쪽) 옮기는 것은 언제든(그 위치부터 다시, 이미 한 기록은 그대로).
     뒤로(더 건너뛰기) 옮기는 것은 건너뛴 뒤 아직 직접 학습한 일차가 없을 때만.
   · 배치 시험(선택): 고른 주차 바로 앞 최대 12주의 단어 6·듣고 뜻 5·뜻 보고 문장 4 = 15문제. 70점 이상이면 그대로, 아니면 더 앞 주차를 권한다. */
const skipN = () => (S.skip && S.skip.n) || 0;
const ownDone = () => Math.max(0, S.cursor - skipN());
const START_MAX_WEEK = 36;   // 콘텐츠가 있는 마지막 주차

// 홈: 아직 아무것도 안 한 새 사용자에게 한 번 묻는다
function startAskHtml() {
  if (S.cursor !== 0 || skipN() || S.startAsked || Object.keys(S.completed || {}).some((d) => S.completed[d])) return '';
  return `<section class="panel st-ask"><b>중국어를 배운 적이 있나요?</b>
    <p class="muted small">배운 적이 있으면 시작할 주차를 고를 수 있어요. 앞 과정은 「건너뜀」으로 표시되고, 원하면 배치 시험으로 알맞은 위치를 확인할 수 있어요.</p>
    <div class="row"><button type="button" id="st-new">처음이에요</button><button type="button" class="primary" id="st-exp">배운 적 있어요</button></div></section>`;
}
function startAskWire() {
  const a = document.getElementById('st-new'), b = document.getElementById('st-exp');
  if (a) a.onclick = () => { S.startAsked = true; save(); renderHome(); };
  if (b) b.onclick = () => renderStartPick();
}
// 지금 시작 위치를 바꿀 수 있는지와 이유
function startCanMove() {
  return { back: true, fwd: S.cursor === skipN() };
}

let stPickWeek = null;
async function renderStartPick(preset) {
  ++viewToken; stopRec(); hideTip(); session = null;
  const tk = viewToken, themes = await loadThemes();
  if (tk !== viewToken) return;
  const mv = startCanMove(), curW = Math.min(weekOf(S.cursor), TOTAL_WEEKS);
  stPickWeek = preset || stPickWeek || (skipN() ? (S.skip.week || weekOf(skipN())) : null);
  const ok = (w) => w <= START_MAX_WEEK && themes[w] && (w * DAYS_PER_WEEK - DAYS_PER_WEEK <= S.cursor || mv.fwd);
  const groups = curriculum.stages.filter((s) => s.from <= START_MAX_WEEK).map((s, i) => {
    const L = LV(i), ws = []; for (let w = s.from; w <= Math.min(s.to, START_MAX_WEEK); w++) ws.push(w);
    return `<div class="st-grp" style="--lc:${L.color};--lt:${L.tint}"><h3>${L.icon} ${L.name} · ${esc(s.title)} <small>${esc(s.hsk)}</small></h3>
      <div class="st-weeks">${ws.map((w) => `<button type="button" class="st-w${w === stPickWeek ? ' on' : ''}" data-w="${w}"${ok(w) ? '' : ' disabled'}><b>${w}주</b><small>${esc(String(themes[w] || '').split(':')[0])}</small></button>`).join('')}</div></div>`;
  }).join('');
  const W = stPickWeek, n = W ? (W - 1) * DAYS_PER_WEEK : 0;
  app.innerHTML = `<section class="panel st-pick">
      <div class="det-head"><button class="back-btn" id="st-back" aria-label="돌아가기">←</button><h2>어디서부터 시작할까요?</h2></div>
      <p class="hint">시작할 주차를 고르세요. 그 앞 과정은 「건너뜀」으로 표시돼요(학습한 것으로 세지 않아요). 건너뛴 주차도 로드맵에서 언제든 자유롭게 공부할 수 있어요.</p>
      ${skipN() ? `<p class="muted small">지금: ${S.skip.week}주차부터 시작(앞 ${skipN()}일차 건너뜀) · 직접 학습 ${ownDone()}일차${mv.fwd ? '' : ' · 직접 학습한 일차가 있어 지금 위치(' + curW + '주차)보다 뒤로는 옮길 수 없어요'}</p>` : ''}
      ${groups}
    </section>
    <section class="panel st-bar${W ? '' : ' off'}">
      ${W ? `<p><b>${W}주차 1일차부터 시작</b><br><span class="muted small">${W > 1 ? `1~${W - 1}주차(${n}일차)는 건너뜀으로 표시돼요.` : '처음부터 시작해요.'}</span></p>
      <label class="st-srs"><input type="checkbox" id="st-srs"${W > 1 ? ' checked' : ' disabled'}> 건너뛴 주차의 단어를 「익숙한 단어」로 복습 카드에 넣기<br><small class="muted">가끔 복습 카드에 나와서 잊은 단어를 다시 잡아 줘요.</small></label>
      <div class="row">${W > 1 ? '<button type="button" id="st-test">배치 시험 보기 (15문제 · 약 4분)</button>' : ''}<button type="button" class="primary" id="st-go">${W}주차부터 시작</button></div>`
      : '<p class="muted">위에서 시작할 주차를 골라 주세요.</p>'}
    </section>`;
  document.getElementById('st-back').onclick = () => go('home');
  app.querySelectorAll('.st-w').forEach((b) => { b.onclick = () => { stPickWeek = +b.dataset.w; renderStartPick(); setTimeout(() => { const bar = app.querySelector('.st-bar'); if (bar) bar.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, 30); }; });
  const t = document.getElementById('st-test'); if (t) t.onclick = () => startPlacement(W);
  const g = document.getElementById('st-go'); if (g) g.onclick = () => startApply(W, null);
}

// 시작 위치 적용
async function startApply(W, test) {
  const n = (W - 1) * DAYS_PER_WEEK, mv = startCanMove();
  if (n > S.cursor && !mv.fwd) return toast('직접 학습한 일차가 있어 더 뒤로는 옮길 수 없어요', 'bad');
  if (n < S.cursor && S.cursor > skipN()) {
    if (!(await askConfirm(`${W}주차 1일차부터 다시 시작할까요?\n지금까지 직접 학습한 기록(날짜·점수)은 그대로 남아요.`))) return;
  }
  const addSrs = !!(document.getElementById('st-srs') || {}).checked;
  S.cursor = n; S.progress = null; S.startAsked = true;
  S.skip = n ? { n, week: W, at: todayStr(), test: test || (S.skip && S.skip.week === W ? S.skip.test : null) || null } : null;
  if (n) S.preSkip = true;
  let added = 0;
  if (addSrs && n) {
    for (let w = 1; w < W; w++) {
      const d = await getJSON(weekPath(w)); if (!d) continue;
      d.vocab.forEach((it) => { if (!S.srs[it.zh]) { S.srs[it.zh] = { py: it.py, ko: it.ko, box: 3, fam: 1, skip: 1, due: addDays(todayStr(), 7 + Math.floor(Math.random() * 60)), wk: w }; added++; } });
    }
  }
  save();
  if (typeof cloudSync === 'function') cloudSync({ kind: 'start', week: W });
  toast(n ? `${W}주차부터 시작해요${added ? ` · 복습 카드에 단어 ${added}개` : ''}` : '처음부터 시작해요', 'good');
  go('home');
}

// 배치 시험: 고른 주차 바로 앞(최대 12주) 범위에서 15문제
async function startPlacement(W) {
  ++viewToken; stopRec(); hideTip(); session = null;
  const tk0 = viewToken, from = Math.max(1, W - 12), weeks = [];
  app.innerHTML = '<section class="panel"><p class="muted center">문제를 준비하고 있어요…</p></section>';
  for (let w = from; w < W; w++) { const d = await getJSON(weekPath(w)); if (d) weeks.push(d); }
  if (tk0 !== viewToken) return;
  const vocab = weeks.flatMap((d) => d.vocab), sents = weeks.flatMap((d) => d.sentences);
  const pick = (pool, it, key, n = 3) => shuffle([it, ...shuffle(pool.filter((p) => p[key] !== it[key])).slice(0, n)]);
  const ss = shuffle(sents);
  const qs = [
    ...shuffle(vocab).slice(0, 6).map((it) => ({ t: 'word', it, opts: pick(vocab, it, 'ko') })),
    ...ss.slice(0, 5).map((it) => ({ t: 'listen', it, opts: pick(sents, it, 'ko') })),
    ...ss.slice(5, 9).map((it) => ({ t: 'read', it, opts: pick(sents, it, 'zh') })),
  ];
  const NAME = { word: '단어 뜻', listen: '듣고 뜻 고르기', read: '뜻 보고 문장 고르기' }, got = { word: 0, listen: 0, read: 0 }, all = { word: 0, listen: 0, read: 0 };
  qs.forEach((q) => all[q.t]++);
  let i = 0, score = 0;
  const frameP = (h) => `<section class="panel lesson-frame st-test">${h}</section>`;
  const show = () => {
    if (i >= qs.length) return result();
    const q = qs[i], tk = viewToken;
    const prompt = q.t === 'word' ? `<div class="hanzi">${esc(q.it.zh)}</div><button class="icon" data-say="${esc(q.it.zh)}">🔊</button>`
      : q.t === 'listen' ? `<button class="icon big-say" data-say="${esc(q.it.zh)}">🔊 다시 듣기</button>` : `<div class="ko big">${esc(q.it.ko)}</div>`;
    app.innerHTML = frameP(`<p class="hint">배치 시험 · ${from}~${W - 1}주차 · ${i + 1} / ${qs.length} · ${NAME[q.t]}</p>
      <div class="qframe"><div class="card big">${prompt}</div>
      <div class="opts${q.t === 'read' ? ' qz-zh' : ''}">${q.opts.map((o, k) => `<button class="opt${q.t === 'read' ? ' zh' : ''}" data-k="${k}">${esc(q.t === 'read' ? o.zh : o.ko)}</button>`).join('')}</div>
      <button type="button" class="st-dunno" id="st-dunno">모르겠어요</button></div>`);
    if (typeof fitOptLines === 'function') fitOptLines(app.querySelector('.opts'));
    if (q.t === 'listen') setTimeout(() => { if (tk === viewToken) speak(q.it.zh); }, 300);
    const answer = (b) => {
      const ok = !!b && q.opts[+b.dataset.k] === q.it;
      if (ok) { score++; got[q.t]++; }
      app.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (q.opts[+x.dataset.k] === q.it) x.classList.add('right'); });
      if (b && !ok) b.classList.add('wrong');
      setTimeout(() => { if (tk === viewToken) { i++; show(); } }, ok ? 600 : 1300);
    };
    app.querySelectorAll('.opt').forEach((b) => { b.onclick = () => answer(b); });
    document.getElementById('st-dunno').onclick = () => answer(null);
  };
  const result = () => {
    const pct = Math.round((score / qs.length) * 100);
    // 70점 이상: 그대로 · 50~69: 4주 앞 · 50 미만: 8주 앞(1주차 아래로는 안 감)
    const rec = pct >= 70 ? W : Math.max(1, W - (pct >= 50 ? 4 : 8));
    const test = { pct, week: W, date: todayStr() };
    app.innerHTML = frameP(`<div class="center lt-result"><span class="seal pop">${pct >= 70 ? '合' : '练'}</span>
      <h2>배치 시험 ${pct}점</h2>
      <div class="lt-parts">${Object.keys(NAME).map((k) => `<div><b>${got[k]} / ${all[k]}</b><small>${NAME[k]}</small></div>`).join('')}</div>
      <p class="muted">${pct >= 70 ? `${from}~${W - 1}주차 내용을 잘 알고 있어요. ${W}주차부터 시작해도 좋아요.` : `${from}~${W - 1}주차에 낯선 내용이 꽤 있어요. ${rec}주차부터 시작하기를 권해요. 그래도 원하는 곳에서 시작할 수 있어요.`}</p>
      <div class="row st-res">${rec !== W ? `<button type="button" class="primary" data-go="${rec}">권장: ${rec}주차부터 시작</button><button type="button" data-go="${W}">${W}주차부터 시작</button>` : `<button type="button" class="primary" data-go="${W}">${W}주차부터 시작</button>`}
      <button type="button" id="st-re">다시 고르기</button></div></div>`);
    app.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { const w = +b.dataset.go; stPickWeek = w; renderStartPick(w).then(() => { const g = document.getElementById('st-go'); if (g) g.onclick = () => startApply(w, test); }); }; });
    document.getElementById('st-re').onclick = () => renderStartPick();
  };
  show();
}

// 「내 정보」: 시작 위치 칸
function startPanelHtml() {
  const s = S.skip;
  return `<section class="panel"><h2>시작 위치</h2>
    <p class="muted small">${s ? `${s.week}주차부터 시작했어요 · 1~${s.week - 1}주차(${s.n}일차)는 건너뜀 · 직접 학습 ${ownDone()}일차${s.test ? ` · 배치 시험 ${s.test.pct}점` : ''}` : '1주차부터 시작했어요.'}<br>
    학습한 적이 있으면 시작 주차를 옮길 수 있어요. 어렵게 느껴지면 앞 주차로 옮겨도 돼요.</p>
    <div class="row"><button type="button" id="st-change">시작 위치 바꾸기</button></div></section>`;
}
function startPanelWire() { const b = document.getElementById('st-change'); if (b) b.onclick = () => renderStartPick(); }
