/* ============ 한국어 (TOPIK) — 외국인·재외동포 대상 ============
   한국사(ko.js) 구조를 그대로 가져온 과목이다. 다른 점:
   - 급수는 TOPIK 처럼 1급(쉬움) → 6급(어려움). 새로 시작하면 1급, 연습 문제를 맞힐수록 올라간다.
   - 힌트·해설은 내 언어(한국어 / English / 中文)로 고를 수 있다: S.tp.lang. 문제의 hint·explain 은 {ko,en,zh} 형태.
   - 문제 데이터는 tp-data.js, 학습 내용은 tp-study.js. 기록: S.tp.q[문제id] → 서버 private/{uid}.tp, subjrank/tp/members, events(kind: tp / tpexp) */
const TP_PTS = { tryPts: 4, okPts: 10, explainCost: 4, retryPts: 4 };   // retryPts: 처음에 틀린 문제를 다시 풀어 맞혔을 때(문제당 한 번)
const tpById = (id) => TP_QUESTIONS.find((q) => q.id === id);
const tpRec = (id) => { const k = (S.tp = S.tp || { q: {} }); k.q = k.q || {}; return (k.q[id] = k.q[id] || { pick: null, ok: false, tries: 0, unlocked: false }); };
const tpPeek = (id) => ((S.tp && S.tp.q && S.tp.q[id]) || null);
const tpState = (id) => { const r = tpPeek(id); return !r || !r.tries ? 'new' : r.ok ? 'ok' : 'bad'; };
function tpSummary() { const q = (S.tp && S.tp.q) || {}, v = Object.values(q); return { solved: v.reduce((a, x) => a + (x.tries || 0), 0), tried: v.filter((x) => x.tries > 0).length, first: v.filter((x) => x.tries > 0 && (x.firstOk === undefined ? x.ok && x.tries === 1 : x.firstOk)).length, correct: v.filter((x) => x.ok).length, unlocked: Object.keys(q).filter((k) => q[k].unlocked), level: tpMyLevel() }; }
const tpSync = (ev) => { if (typeof cloudSync === 'function') cloudSync(ev); };

// ---- 내 언어: 힌트·해설·학습 번역을 어느 언어로 보여 줄지 (S.tp.lang) ----
const TP_LANGS = [['ko', '한국어'], ['en', 'English'], ['zh', '中文']];
const tpLang = () => (S.tp && S.tp.lang) || 'en';
const tpT = (x) => (x == null ? '' : typeof x === 'string' ? x : x[tpLang()] || x.ko || '');
const TP_UI = { hint: { ko: '힌트', en: 'Hint', zh: '提示' }, expl: { ko: '선생님 해설', en: "Teacher's explanation", zh: '老师解说' }, tr: { ko: '', en: 'In English', zh: '中文意思' }, listen: { ko: '듣기', en: 'Listen', zh: '听' }, slow: { ko: '천천히', en: 'Slowly', zh: '慢速' } };
const tpUi = (k) => TP_UI[k][tpLang()] || TP_UI[k].ko;
function tpExplainOf(Q) {   // 고른 언어의 해설 뒤에 쉬운 한국어 해설을 덧붙인다
  const e = Q.explain || {}, l = tpLang();
  return Array.isArray(e) ? e : l === 'ko' ? e.ko || [] : [...(e[l] || []), ...(e.ko || [])];
}
const tpLangChips = () => `<div class="chips tp-langs">${TP_LANGS.map(([k, n]) => `<button type="button" class="chip${tpLang() === k ? ' on' : ''}" data-tp="lang:${k}">${n}</button>`).join('')}</div>`;
const tpAvatar = (g, px) => `<span class="ko-av tp-av" style="width:${px || 64}px;height:${px || 64}px">${pandaSVG('happy', 'full')}${g ? `<b class="tp-badge">${g}</b>` : ''}</span>`;

// ---- 상태 ----
let tpShowRes = true;   // 오답 안내 상자를 보여 줄지('다시 풀기'를 누르면 감춘다)
let tpCur = null;       // 지금 보고 있는 문제 id
let tpBack = null;      // 문제 화면에서 '←' 를 눌렀을 때 돌아갈 곳: {v:'exam'|'study'|'cell', axis, tag}
let tpArea = 'all', tpAxis = 'area', tpLvF = 0;
const tpCirc = ['①', '②', '③', '④', '⑤'];
const tpGet = (A, q) => (A.get ? A.get(q) : q[A.key]);
// 급수: 전체 문제 수 N을 6등분. 맞힌 문제 수가 N의 1/6 미만이면 1급, 1/6~2/6이면 2급 … 5/6 이상이면 6급 (신규 가입자는 1급)
const tpOkAll = () => TP_QUESTIONS.filter((q) => tpState(q.id) === 'ok').length;
const tpNeedFor = (g) => Math.ceil(((g - 1) * TP_QUESTIONS.length) / 6);   // g급이 되기 위해 맞혀야 하는 문제 수
function tpMyLevel() { const n = TP_QUESTIONS.length; if (!n) return 1; return Math.min(6, 1 + Math.floor((6 * tpOkAll()) / n)); }
const tpWrongList = () => TP_QUESTIONS.filter((q) => tpState(q.id) === 'bad');   // 오답 노트: 틀리고 아직 못 맞힌 문제
function tpStudyOf(qid) {   // 문제와 관련된 학습 항목(첫 번째)
  for (const E of TP_STUDY) for (const N of E.nodes) for (const I of N.items) if ((I.qs || []).includes(qid)) return { era: E.era, node: N.id, item: I.id };
  const q = tpById(qid), E = q && TP_STUDY.find((x) => (x.lv || []).includes(q.level));
  return E ? (E.nodes.length ? { era: E.era } : {}) : {};
}
const tpTitleOf = (Q, reveal = true) => (reveal ? [Q.area, Q.point] : [Q.area]).filter(Boolean).join(' · ');   // 풀기 전에는 핵심 문법·표현을 가린다

// ---- 문제 화면(홈·기출·학습에서 공통) ----

// 사료·자료 상자: 신문 기사·편지·대화·만화·브리핑·책 인용·포스터 등 다양한 형식
const tpParas = (a) => (a || []).map((t) => `<p>${esc(t)}</p>`).join('');
function tpDocHtml(d) {
  const k = d.k;
  if (k === 'news') return `<article class="ko-doc ko-news"><div class="ko-news-top"><b>${esc(d.paper || '')}</b><span>${esc(d.date || '')}</span></div><h4>${esc(d.head)}</h4>${d.sub ? `<p class="ko-news-sub">${esc(d.sub)}</p>` : ''}<div class="ko-news-body">${tpParas(d.paras)}</div></article>`;
  if (k === 'letter') return `<article class="ko-doc ko-letter">${d.to ? `<p class="ko-l-to">${esc(d.to)}</p>` : ''}${tpParas(d.paras)}${d.from ? `<p class="ko-l-from">${esc(d.date ? d.date + ' ' : '')}${esc(d.from)}</p>` : ''}</article>`;
  if (k === 'dialog') { const first = d.turns[0][0]; return `<div class="ko-doc ko-dialog">${d.title ? `<div class="ko-d-title">${esc(d.title)}</div>` : ''}${d.turns.map((t) => `<div class="ko-turn ${t[0] === first ? 'l' : 'r'}"><b>${esc(t[0])}</b><span>${esc(t[1])}</span></div>`).join('')}</div>`; }
  if (k === 'comic') return `<div class="ko-doc ko-comic${d.panels.length === 3 ? ' c3' : ''}">${d.panels.map((p, i) => `<div class="ko-panel"><em>${i + 1}</em><div class="ko-scene">${esc(p.icon || '')}</div>${p.cap ? `<small>${esc(p.cap)}</small>` : ''}${(p.says || []).map((s) => `<div class="ko-say"><b>${esc(s[0])}</b> ${esc(s[1])}</div>`).join('')}</div>`).join('')}</div>`;
  if (k === 'brief') return `<div class="ko-doc ko-brief"><div class="ko-b-title">${esc(d.title)}</div><ul>${d.items.map((it) => `<li><b>${esc(it[0])}</b><span>${esc(it[1])}</span></li>`).join('')}</ul>${d.note ? `<p class="ko-b-note">${esc(d.note)}</p>` : ''}</div>`;
  if (k === 'poster') return `<div class="ko-doc ko-poster"><h4>${esc(d.head)}</h4>${(d.lines || []).map((l) => `<p>${esc(l)}</p>`).join('')}</div>`;
  return `<blockquote class="ko-src ko-book">${d.title ? `<div class="ko-bk-title">${esc(d.title)}</div>` : ''}${tpParas(d.paras)}${d.cite ? `<cite>${esc(d.cite)}</cite>` : ''}</blockquote>`;
}
const tpFigHtml = (im) => `<figure class="ko-fig"><img src="${esc(im.src)}" alt="${esc(im.alt || '')}" loading="lazy"><figcaption>${esc(im.credit || '')}</figcaption></figure>`;
function tpQuestionHtml(Q) {
  const r = tpRec(Q.id), done = r.tries > 0 && tpShowRes;
  const cls = (i) => (!done ? '' : r.ok && i === Q.answer ? ' right' : !r.ok && i === r.pick ? ' wrong' : r.ok ? ' dim' : '');
  const links = r.tries > 0 ? `<div class="ko-links"><span class="muted small">이어서 더 보기</span>${[['area', Q.area], ['point', Q.point], ['topic', Q.topic], ['kind', Q.kind], ['level', Q.level ? tpLvFull(Q.level) : null]].filter(([, t]) => t).map(([a, t]) => `<button type="button" class="chip" data-tp="cell:${a}|${esc(t)}">${esc(TP_AXES.find((x) => x.id === a).name.replace('별', ''))} · ${esc(t)}</button>`).join('')}</div>` : '';
  return `${tpLangChips()}<div class="ko-top">${done ? `<span class="chip on">${esc(tpTitleOf(Q))}</span>` : ''}${Q.level ? `<span class="chip ko-lvchip"><b class="ko-lvg">${Q.level}급</b><i class="ko-vbar"></i>${esc(Q.area || tpLv(Q.level).tier)}</span>` : ''}<span class="ko-tier">${done && Q.topic ? esc(Q.topic) + ' · ' : ''}${Q.level ? esc(tpLv(Q.level).tier) : ''}</span><span class="ko-bam" id="ko-bam">${BAM.icon} ${B().bal}</span></div>
    <div class="ko-qrow"><h3 class="ko-q">${esc(Q.q)}</h3>${done ? '' : `<button type="button" class="ko-hint" data-tp="hint">💡 ${esc(tpUi('hint'))}</button>`}</div>
    <p class="ko-hintbox" id="ko-hintbox" hidden>💡 ${esc(tpT(Q.hint) || ['영역: ' + Q.area, Q.topic ? '주제: ' + Q.topic : '', Q.kind ? '유형: ' + Q.kind : ''].filter(Boolean).join(' · '))}</p>
    ${Q.audio ? `<div class="tp-listen"><button type="button" class="chip on" data-tp="say:1">🔊 ${esc(tpUi('listen'))}</button><button type="button" class="chip" data-tp="say:0.6">🐢 ${esc(tpUi('slow'))}</button></div>${done ? `<p class="muted small tp-script">📝 ${esc(Q.audio)}</p>` : ''}` : ''}
    ${Q.source ? `<blockquote class="ko-src">${typeof koSrcHTML === 'function' ? koSrcHTML(Q.source) : esc(Q.source)}</blockquote>` : ''}
    ${(Q.docs || []).map(tpDocHtml).join('')}
    ${Q.img ? tpFigHtml(Q.img) : ''}${(Q.imgs || []).map(tpFigHtml).join('')}
    <ol class="ko-choices">${Q.choices.map((c, i) => `<li><button type="button" class="ko-ch${cls(i)}" data-tp="pick:${i}" ${r.ok ? 'disabled' : ''}><span>${tpCirc[i]}</span>${esc(c)}</button></li>`).join('')}</ol>
    <button type="button" class="ko-expl tp-expl" data-tp="expl">${esc(tpUi('expl'))}</button>
    ${links}`;
}
// 지금 문제를 그린다. 홈에서 열었으면(tpBack 없음) 아래에 추천·요약을, 다른 곳에서 열었으면 '←' 를 붙인다.
function tpDrawQuestion() {
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { /* 무시 */ }   // 새 문제에 앞 문제의 포커스 윤곽이 남지 않게
  ++viewToken; stopRec(); hideTip(); session = null;
  const Q = tpById(tpCur) || TP_QUESTIONS[0];
  if (tpBack) app.innerHTML = `<section class="panel ko"><div class="det-head"><button class="back-btn" data-tp="back" aria-label="돌아가기" title="돌아가기">←</button><h2>${tpRec(Q.id).tries > 0 && tpShowRes ? esc(tpTitleOf(Q)) : ''}</h2></div>${tpQuestionHtml(Q)}</section>`;
  else app.innerHTML = `<section class="panel ko">${tpQuestionHtml(Q)}</section>${tpHomeExtra()}`;
  window.scrollTo(0, 0);
}
function tpHomePick() {   // 오늘의 문제: 정답을 못 맞힌 첫 문제(안 풀었거나 틀린 것). 다 맞혔으면 첫 문제
  const q = TP_QUESTIONS.find((x) => tpState(x.id) !== 'ok') || TP_QUESTIONS[0];
  return q.id;
}
function renderTpHome() { tpCtx = 'home'; tpPlan = null; tpCur = tpHomePick(); tpBack = null; tpShowRes = true; tpDrawQuestion(); }

// ---- 묶음 지도 ----
function tpCells(axis) {
  const A = TP_AXES.find((a) => a.id === axis), map = {};
  TP_QUESTIONS.forEach((q) => { const t = tpGet(A, q); if (t) (map[t] = map[t] || []).push(q); });
  const tags = Object.keys(map);
  if (A.order) tags.sort((a, b) => { const ia = A.order.indexOf(a), ib = A.order.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  return tags.map((t) => ({ tag: t, list: map[t] }));
}
function tpStat(list) {
  const ok = list.filter((q) => tpState(q.id) === 'ok').length, bad = list.filter((q) => tpState(q.id) === 'bad').length;
  return { n: list.length, ok, bad, tried: list.reduce((a, q) => a + ((tpPeek(q.id) || {}).tries || 0), 0) };   // tried = 푼 횟수(틀렸다 다시 푼 것도 센다)
}
const tpHeat = (st) => (st.ok + st.bad === 0 ? 'g0' : st.bad === 0 ? 'g1' : st.ok >= st.bad ? 'g2' : 'g3');
function tpHomeExtra() {
  const sm = tpSummary(), rate = sm.tried ? Math.round((sm.first / sm.tried) * 100) + '%' : '-';
  const my = tpMyLevel(), nextG = my + 1, nl = tpLv(nextG), wn = tpWrongList().length;
  let weak = null;   // 틀린 문제가 가장 많은 칸을 추천 (모든 축에서)
  TP_AXES.forEach((A) => tpCells(A.id).forEach((c) => { const st = tpStat(c.list); if (st.bad > 0 && (!weak || st.bad > weak.st.bad)) weak = { axis: A, tag: c.tag, st }; }));
  const lvHtml = `<div class="ko-lvcard">${tpAvatar(my, 84)}<div class="ko-lvtxt"><small>내 급수</small><b>${esc(tpLvName(my))}</b><span class="muted small">${esc(tpLvFull(my) + ' · ' + tpLv(my).tier)}</span></div>
    <p class="muted small ko-lvdesc">${esc(tpLv(my).desc)}</p>
    <p class="muted small ko-lvnext">${nl ? `다음 ${esc(tpLvFull(nextG))}: 맞힌 문제 ${tpOkAll()}/${tpNeedFor(nextG)}개 (전체 ${TP_QUESTIONS.length}문제의 ${nextG - 1}/6)` : '최고 급수(6급)에 올랐어요!'}</p></div>`;
  return `<section class="panel"><h2>내 한국어</h2>${lvHtml}
    <div class="stats-row"><div class="stat"><b>${sm.solved}</b>푼 문제</div><div class="stat"><b>${sm.correct}</b>정답</div><div class="stat"><b>${rate}</b>첫 도전 정답률</div></div>
    ${wn ? `<p class="hint">오답 노트 <button type="button" class="chip" data-tp="wrong:1">틀린 문제 ${wn}개 다시 풀기</button></p>` : ''}
    ${weak ? `<p class="hint">다시 볼 곳 추천: <button type="button" class="chip" data-tp="cell:${weak.axis.id}|${esc(weak.tag)}">${esc(weak.axis.name.replace('별', ''))} · ${esc(weak.tag)}</button> (틀린 문제 ${weak.st.bad}개)</p>` : '<p class="hint">‘유형별 연습’의 ‘묶음별 보기’에서 영역·문법·주제·유형별로 묶어 심화학습을 할 수 있어요.</p>'}
  </section>`;
}
const tpRow = (q, i) => { const s = tpState(q.id); return `<li><button type="button" class="ko-row" data-tp="open:${q.id}"><span class="ko-st ${s}">${s === 'ok' ? '✓' : s === 'bad' ? '✗' : '·'}</span><span class="ko-rt"><b>${esc(tpTitleOf(q, s !== 'new'))}</b><small>${esc(q.q)}</small></span>${q.img ? '<span class="ko-ic" title="그림 문제">🖼</span>' : ''}</button></li>`; };

let tpExMode = 'list', tpWrongF = false;   // 기출 화면: 'list'(문제 목록) | 'map'(묶음별 보기)
function tpMapHtml() {
  const cells = tpCells(tpAxis);
  return `<p class="hint">같은 문제도 여러 묶음에 걸려 있어요. 묶는 방법을 골라 칸을 누르면 그 묶음의 문제만 모아서 풀 수 있어요. (초록=잘함, 붉은색=다시 볼 곳)</p>
    <div class="chips">${TP_AXES.map((a) => `<button type="button" class="chip${tpAxis === a.id ? ' on' : ''}" data-tp="axis:${a.id}">${a.name}</button>`).join('')}</div>
    <div class="ko-map">${cells.map((c) => { const st = tpStat(c.list); return `<button type="button" class="ko-cell ${tpHeat(st)}" data-tp="cell:${tpAxis}|${esc(c.tag)}"><b>${esc(c.tag)}</b><span>${st.ok}/${st.n}</span><i style="width:${Math.round((st.ok / st.n) * 100)}%"></i></button>`; }).join('')}</div>`;
}
function renderTpExam() {
  tpCtx = 'exam'; ++viewToken; stopRec(); hideTip(); session = null; tpBack = null;
  const tabs = `<div class="ko-tabs"><button type="button" class="chip${tpExMode === 'list' ? ' on' : ''}" data-tp="mode:list">문제 목록</button><button type="button" class="chip${tpExMode === 'map' ? ' on' : ''}" data-tp="mode:map">묶음별 보기</button></div>`;
  if (tpExMode === 'map') {
    app.innerHTML = `${tabs}<section class="panel">${tpMapHtml()}</section>`;
    return void window.scrollTo(0, 0);
  }
  const eras = TP_AREAS.filter((e) => TP_QUESTIONS.some((q) => q.area === e));
  if (tpArea !== 'all' && !eras.includes(tpArea)) tpArea = 'all';
  const list = TP_QUESTIONS.filter((q) => (tpArea === 'all' || q.area === tpArea) && (!tpLvF || q.level === tpLvF) && (!tpWrongF || tpState(q.id) === 'bad')), st = tpStat(list), wn = tpWrongList().length;
  app.innerHTML = `${tabs}<section class="panel">
    <div class="chips"><button type="button" class="chip${tpWrongF ? ' on' : ''}" data-tp="wrong:${tpWrongF ? 0 : 1}">오답 노트 ${wn}</button></div>
    <hr class="ko-sep">
    <div class="chips"><button type="button" class="chip${tpArea === 'all' ? ' on' : ''}" data-tp="area:all">전체 ${TP_QUESTIONS.length}</button></div>
    <div class="chips">${eras.map((e) => `<button type="button" class="chip${tpArea === e ? ' on' : ''}" data-tp="area:${esc(e)}">${esc(e)} ${TP_QUESTIONS.filter((q) => q.area === e).length}</button>`).join('')}</div>
    <hr class="ko-sep">
    <div class="chips"><button type="button" class="chip${!tpLvF ? ' on' : ''}" data-tp="lv:0">모든 급수</button></div>
    <div class="chips">${TP_LEVELS.filter((l) => TP_QUESTIONS.some((q) => q.level === l.g)).map((l) => `<button type="button" class="chip${tpLvF === l.g ? ' on' : ''}" data-tp="lv:${l.g}">${l.g}급</button>`).join('')}</div>
    <p class="muted small">${st.n}문제 · 푼 ${st.tried} · 정답 ${st.ok}</p></section>
    <section class="panel">${tpWrongF && !list.length ? '<p class="hint">오답 노트가 비었어요. 👏</p>' : ''}<ul class="ko-list">${list.map(tpRow).join('')}</ul></section>`;
  window.scrollTo(0, 0);
}

// ---- 학습: 급수 단계 > 주제 > 항목 > 상세 (TP_STUDY, tp-study.js) ----
const tpRead = (id) => !!(S.tp && S.tp.read && S.tp.read[id]);
function tpMarkRead(id) { S.tp = S.tp || { q: {} }; S.tp.read = S.tp.read || {}; if (!S.tp.read[id]) { S.tp.read[id] = 1; save(); } }
function tpMergeRead(remote) {
  if (!remote || typeof remote !== 'object') return false;
  S.tp = S.tp || { q: {} }; S.tp.read = S.tp.read || {}; let ch = false;
  Object.keys(remote).forEach((id) => { if (remote[id] && !S.tp.read[id]) { S.tp.read[id] = 1; ch = true; } });
  return ch;
}
const tpAreaObj = (e) => TP_STUDY.find((x) => x.era === e);
const tpNodeObj = (e, n) => { const E = tpAreaObj(e); return E && E.nodes.find((x) => x.id === n); };
const tpReadN = (N) => N.items.filter((i) => tpRead(i.id)).length;
function renderTpStudy() { tpStudyAt({}); }
function tpStudyAt(p) {   // p: {} 단계 목록 · {era} 주제 목록 · {era,node} 항목 목록 · {era,node,item} 상세 (era = 급수 단계)
  ++viewToken; stopRec(); hideTip(); session = null; tpBack = null; tpCtx = 'study';
  tpSt = p;
  const back = (to, label) => `<button class="back-btn" data-tp="${to}" aria-label="${label}" title="${label}">←</button>`;
  let h = '';
  if (!p.era) {
    h = `<section class="panel"><h2>한국어 학습</h2><p class="hint">급수 단계를 고르고 → 주제를 고르고 → 항목을 눌러 자세히 읽어요. 읽은 곳은 ✓로 표시돼요.</p>
      <ul class="ko-list">${TP_STUDY.map((E) => { const its = E.nodes.reduce((s, N) => s + N.items.length, 0), rd = E.nodes.reduce((s, N) => s + tpReadN(N), 0);
        return `<li><button type="button" class="ko-row" data-tp="st:${esc(E.era)}"><span class="ko-st ${its && rd === its ? 'ok' : 'new'}">${its && rd === its ? '✓' : '·'}</span><span class="ko-rt"><b>${esc(E.era)}</b><small>${its ? `${E.nodes.length}개 항목 · 읽은 ${rd}/${its}` : esc(E.note || '준비 중')}</small></span></button></li>`; }).join('')}</ul></section>`;
  } else if (!p.node) {
    const E = tpAreaObj(p.era);
    h = `<section class="panel"><div class="det-head">${back('st:', '단계 목록으로')}<h2>${esc(E.era)}</h2></div>${E.note ? `<p class="hint">${esc(E.note)}</p>` : ''}
      ${E.nodes.length ? `<ul class="ko-list">${E.nodes.map((N) => { const rd = tpReadN(N); return `<li><button type="button" class="ko-row" data-tp="st:${esc(E.era)}|${N.id}"><span class="ko-st ${rd === N.items.length ? 'ok' : 'new'}">${rd === N.items.length ? '✓' : '·'}</span><span class="ko-rt"><b>${esc(N.name)}</b><small>${esc(N.sub)} · 읽은 ${rd}/${N.items.length}</small></span></button></li>`; }).join('')}</ul>` : '<p class="muted">이 단계 내용은 준비 중이에요.</p>'}</section>`;
  } else if (!p.item) {
    const N = tpNodeObj(p.era, p.node);
    h = `<section class="panel"><div class="det-head">${back('st:' + esc(p.era), esc(p.era) + '로')}<h2>${esc(N.name)}</h2></div><p class="muted small">${esc(p.era)} · ${esc(N.sub)}</p><p>${esc(N.intro)}</p>
      <h3 class="sub-h">학습 항목</h3>
      <ul class="ko-list">${N.items.map((I) => `<li><button type="button" class="ko-row" data-tp="st:${esc(p.era)}|${N.id}|${I.id}"><span class="ko-st ${tpRead(I.id) ? 'ok' : 'new'}">${tpRead(I.id) ? '✓' : '·'}</span><span class="ko-rt"><b>${esc(I.title)}</b><small>${esc(I.sum)}</small></span></button></li>`).join('')}</ul></section>`;
  } else {
    const N = tpNodeObj(p.era, p.node), idx = N.items.findIndex((i) => i.id === p.item), I = N.items[idx];
    tpMarkRead(I.id);
    const qs = (I.qs || []).map(tpById).filter(Boolean), pv = N.items[idx - 1], nx = N.items[idx + 1];
    h = `<section class="panel ko-study"><div class="det-head">${back('st:' + esc(p.era) + '|' + N.id, esc(N.name) + '의 항목 목록으로')}<h2>${esc(I.title)}</h2></div>
      <p class="muted small">${esc(p.era)} › ${esc(N.name)} › ${idx + 1}/${N.items.length}</p>
      ${tpLangChips()}<p class="ko-sum"><b>${esc(I.sum)}</b></p>${I.tr && tpLang() !== 'ko' && I.tr[tpLang()] ? `<p class="tp-tr"><small>${esc(tpUi('tr'))}</small> ${esc(I.tr[tpLang()])}</p>` : ''}${I.body.map((t) => `<p>${esc(t)}</p>`).join('')}
      <div class="chips ko-keys">${I.keys.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      ${qs.length ? `<h3 class="sub-h">관련 문제 풀어보기</h3><ul class="ko-list">${qs.map(tpRow).join('')}</ul>` : ''}
      <div class="row ko-pn">${pv ? `<button type="button" data-tp="st:${esc(p.era)}|${N.id}|${pv.id}">← ${esc(pv.title)}</button>` : '<span></span>'}${nx ? `<button type="button" class="primary" data-tp="st:${esc(p.era)}|${N.id}|${nx.id}">${esc(nx.title)} →</button>` : ''}</div></section>`;
  }
  app.innerHTML = h; window.scrollTo(0, 0);
}
let tpSt = {};
function renderTpCell(axisId, tag) {
  ++viewToken; stopRec(); hideTip(); session = null; tpBack = null;
  const A = TP_AXES.find((a) => a.id === axisId) || TP_AXES[0], list = TP_QUESTIONS.filter((q) => tpGet(A, q) === tag), st = tpStat(list);
  tpAxis = A.id; tpCell = { axis: A.id, tag }; tpCtx = 'cell';
  app.innerHTML = `<section class="panel"><div class="det-head"><button class="back-btn" data-tp="mapback" aria-label="묶음별 보기로" title="묶음별 보기로">←</button><h2>${esc(A.name.replace('별', ''))} · ${esc(tag)}</h2></div>
    <div class="det-big"><b>${st.ok}/${st.n}</b><span>정답 · 푼 횟수 ${st.tried}번</span></div>
    <ul class="ko-list">${list.map(tpRow).join('')}</ul>
    <p class="hint small">문제를 풀고 나면 ‘이어서 더 보기’에서 같은 문법·주제·유형으로 이어서 갈 수 있어요.</p></section>`;
  window.scrollTo(0, 0);
}
let tpCell = null, tpCtx = 'home';   // tpCtx: 문제 목록이 어느 화면인지(문제에서 ←를 누르면 돌아갈 곳)
function tpShare() {   // 나눔방: 순위·방 화면(내 정보와 분리)
  CLOUD.wantShare = true;
  go('cloud');
  let n = 0; const t = setInterval(() => { const el = document.getElementById('rm-panel'); if (el) { clearInterval(t); el.scrollIntoView({ behavior: 'smooth' }); } else if (++n > 30) clearInterval(t); }, 150);
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === 'share'));
}

// ---- 클릭 ----
function tpClick(str) {
  const i = str.indexOf(':'), k = i < 0 ? str : str.slice(0, i), v = i < 0 ? '' : str.slice(i + 1);
  if (k === 'pick') return tpPick(+v);
  if (k === 'say') return tpSay(+v || 1);
  if (k === 'lang') { S.tp = S.tp || { q: {} }; S.tp.lang = v; save(); const h = document.getElementById('ko-hintbox'), open = h && !h.hidden; if (tpCtx === 'study' && tpSt && tpSt.item) { tpStudyAt(tpSt); return; } tpDrawQuestion(); if (open) { const h2 = document.getElementById('ko-hintbox'); if (h2) h2.hidden = false; } return; }
    if (k === 'expl') return tpExplain();
  if (k === 'area') { tpArea = v; return renderTpExam(); }
  if (k === 'lv') { tpLvF = +v; return renderTpExam(); }
  if (k === 'axis') { tpAxis = v; return renderTpExam(); }
  if (k === 'wrong') { tpWrongF = v === '1'; tpExMode = 'list'; if (tpWrongF) { tpArea = 'all'; tpLvF = 0; } return go('exam'); }
  if (k === 'learn') { const p = tpStudyOf(v); document.querySelectorAll('.ko-result').forEach((e) => e.remove()); go('study'); return tpStudyAt(p); }
  if (k === 'hint') { const hb = document.getElementById('ko-hintbox'); if (hb) hb.hidden = !hb.hidden; return; }
  if (k === 'mode') { tpExMode = v; return renderTpExam(); }
  if (k === 'mapback') { tpExMode = 'map'; return renderTpExam(); }
  if (k === 'st') { const [e, n, it] = v.split('|'); return tpStudyAt(e ? (n ? (it ? { era: e, node: n, item: it } : { era: e, node: n }) : { era: e }) : {}); }
  if (k === 'study') return go('study');
  if (k === 'cell') { const j = v.indexOf('|'); return renderTpCell(v.slice(0, j), v.slice(j + 1)); }
  if (k === 'open') {
    tpBack = tpCtx === 'cell' && tpCell ? { v: 'cell', axis: tpCell.axis, tag: tpCell.tag } : tpCtx === 'study' ? { v: 'study', p: tpSt } : { v: tpCtx === 'exam' ? 'exam' : 'home' };
    tpPlan = tpMakePlan();
    tpCur = v; tpShowRes = true; return tpDrawQuestion();
  }
  if (k === 'back') {
    const b = tpBack; tpBack = null;
    if (b && b.v === 'cell') return renderTpCell(b.axis, b.tag);
    if (b && b.v === 'exam') return renderTpExam();
    if (b && b.v === 'study') return tpStudyAt(b.p || {});
    return go('home');
  }
}
// 정답·오답 안내 팝업. 오답이면 '다시 풀기'(팝업 닫기 + 오답 표시 지우기), 정답이면 '확인'
function tpResultPopup(ok, r, gain, up, qid) {
  document.querySelectorAll('.ko-result').forEach((e) => e.remove());
  sfx(ok ? 'yes' : 'no');
  const ov = document.createElement('div'); ov.className = 'modal-ov ko-result';
  const body = ok
    ? `<h4 class="good">🎉 정답입니다!</h4><p>${r.firstOk ? `${BAM.icon} ${BAM.name} ${TP_PTS.okPts}개를 드렸어요.` : `다시 풀어 맞혔어요! 오답 노트에서 빠져나왔어요.${gain ? '' : ` (이 문제의 ${BAM.name}는 이미 받았어요)`}`}${gain ? ` (이번에 +${gain})` : ''}</p>`
    : `<h4 class="bad">아쉬워요, 오답입니다</h4><p>처음 시도라면 ${BAM.icon} ${BAM.name} ${TP_PTS.tryPts}개를 드렸어요.<br>이 문제는 ‘오답 노트’에 보관돼요. 다시 풀어 맞히면 ${BAM.name} ${TP_PTS.retryPts}개를 드려요.</p><p><b>이 문제와 관련한 심화 학습을 하시겠습니까?</b></p>`;
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${body}${up ? `<div class="ko-up">${tpAvatar(up, 84)}<div>⬆ 승급!<br><b>${esc(tpLvFull(up))}</b><br><small>${esc(tpLv(up).up)}</small></div></div>` : ''}<div class="row ko-btns">${ok ? '<button type="button" class="primary" data-next>다음 문제 →</button>' : '<button type="button" class="primary" data-learn>심화 학습하기</button>'}<button type="button" data-ok>${ok ? '확인(이 문제에 머물기)' : '지금은 다시 풀기'}</button>${ok ? '' : '<button type="button" data-next>다음 문제 →</button>'}</div></div>`;
  const lb = () => ov.querySelector('[data-learn]');
  const close = () => { ov.remove(); if (!ok) { tpShowRes = false; tpDrawQuestion(); } };
  ov.querySelector('[data-ok]').onclick = close;
  if (lb()) lb().onclick = () => { ov.remove(); tpClick('learn:' + qid); };
  const nb = ov.querySelector('[data-next]'); if (nb) nb.onclick = () => { ov.remove(); tpNext(); };
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
  document.body.appendChild(ov); (lb() || nb || ov.querySelector('[data-ok]')).focus();
}
// ---- 다음 문제: 고른 카테고리 안에서, 내 급수보다 쉬운(같은 급수 포함) 문제부터 ----
let tpPlan = null;   // { ids:[문제 id…], name } — 사용자가 카테고리를 골라 문제를 열었을 때(또는 팝업에서 방식을 골랐을 때)
function tpMakePlan() {   // 문제를 연 시점의 카테고리(칸·영역·급수·오답 노트 필터)를 기억. 고른 게 없으면 null
  if (tpCtx === 'cell' && tpCell) { const A = TP_AXES.find((a) => a.id === tpCell.axis) || TP_AXES[0]; return { ids: TP_QUESTIONS.filter((q) => tpGet(A, q) === tpCell.tag).map((q) => q.id), name: tpCell.tag }; }
  if (tpCtx === 'exam' && tpExMode === 'list' && (tpArea !== 'all' || tpLvF || tpWrongF)) {
    const nm = [tpWrongF ? '오답 노트' : '', tpArea !== 'all' ? tpArea : '', tpLvF ? tpLvName(tpLvF) : ''].filter(Boolean).join(' · ');
    return { ids: TP_QUESTIONS.filter((q) => (tpArea === 'all' || q.area === tpArea) && (!tpLvF || q.level === tpLvF) && (!tpWrongF || tpState(q.id) === 'bad')).map((q) => q.id), name: nm };
  }
  return null;
}
function tpNextIn(plan) {   // 아직 못 맞힌 문제 중, 내 급수와 같거나 쉬운 것을 쉬운 순서로 먼저
  const my = tpMyLevel();
  return plan.ids.map(tpById).filter((q) => q && q.id !== tpCur && tpState(q.id) !== 'ok')
    .sort((a, b) => (a.level <= my ? 0 : 1) - (b.level <= my ? 0 : 1) || a.level - b.level);
}
function tpGoTo(q) { tpCur = q.id; tpShowRes = true; tpDrawQuestion(); }
function tpNext() {
  if (!tpPlan) return tpAskPlan();
  const list = tpNextIn(tpPlan);
  if (!list.length) { toast(`‘${tpPlan.name}’의 문제를 모두 풀었어요! 🎉`, 'good'); tpPlan = null; return tpAskPlan(true); }
  tpGoTo(list[0]);
}
function tpAskPlan(done) {
  const Q = tpById(tpCur), my = tpMyLevel(), same = TP_QUESTIONS.filter((q) => q.area === Q.area).map((q) => q.id), mine = TP_QUESTIONS.filter((q) => q.level <= my).map((q) => q.id);
  const ov = document.createElement('div'); ov.className = 'modal-ov ko-result';
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h4>${done ? '다음엔 어떻게 풀까요?' : '다음 문제는 어떻게 고를까요?'}</h4><p class="hint">고른 카테고리가 없어서 여쭤봐요.</p>
    <div class="ko-btns col"><button type="button" class="primary" data-p="era">① 지금 문제의 영역(${esc(Q.area)})에서 계속</button><button type="button" data-p="pick">② 직접 문제를 고를래요</button><button type="button" data-p="mine">③ 내 급수(${esc(tpLvName(my))}) 문제를 풀래요</button><button type="button" data-p="x">그만 풀기</button></div></div>`;
  const go2 = (plan) => { const l = tpNextIn(plan); if (!l.length) { toast('풀 수 있는 문제가 없어요. 다른 방식을 골라 보세요.', 'bad'); return; } ov.remove(); tpPlan = plan; tpGoTo(l[0]); };
  ov.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => {
    const p = b.dataset.p;
    if (p === 'era') return go2({ ids: same, name: Q.area });
    if (p === 'mine') return go2({ ids: mine, name: '내 급수' });
    ov.remove(); if (p === 'pick') { tpPlan = null; tpWrongF = false; tpArea = 'all'; tpLvF = 0; return go('exam'); }
  }; });
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov); ov.querySelector('[data-p]').focus();
}
function tpSay(rate) {   // 듣기 문제: 브라우저 음성 합성(ko-KR)으로 읽어 준다. 음성이 없으면 안내
  const Q = tpById(tpCur); if (!Q || !Q.audio) return;
  if (!('speechSynthesis' in window)) return void toast('이 기기에서는 음성 듣기를 쓸 수 없어요. 아래 대본은 문제를 푼 뒤에 볼 수 있어요.', 'bad');
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(Q.audio); u.lang = 'ko-KR'; u.rate = rate || 1;
    const v = speechSynthesis.getVoices().find((x) => /^ko/i.test(x.lang)); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { toast('음성을 재생하지 못했어요.', 'bad'); }
}
function tpPick(i) {
  const Q = tpById(tpCur), r = tpRec(Q.id); if (r.ok) return;
  const first = r.tries === 0, lvBefore = tpMyLevel();
  r.pick = i; r.tries++; r.ok = i === Q.answer;
  if (first) r.firstOk = r.ok;   // 처음 시도에서 맞혔는지: 이 문제에서 받을 수 있는 밤부의 상한이 여기서 정해진다(맞히면 5개, 틀리면 3개)
  let g = 0;
  if (first) { g += bamOnce('tp:' + Q.id + ':try', TP_PTS.tryPts); if (r.ok) g += bamOnce('tp:' + Q.id + ':ok', TP_PTS.okPts - TP_PTS.tryPts); }
  else if (r.ok && r.firstOk === false) g += bamOnce('tp:' + Q.id + ':retry', TP_PTS.retryPts);   // 오답 노트에서 다시 풀어 맞힘
  tpShowRes = true; save(); tpDrawQuestion();
  if (g) { const el = document.getElementById('ko-bam'); if (el) el.insertAdjacentHTML('afterend', `<span class="bam-gain">+${g}</span>`); }
  const lvAfter = tpMyLevel();
  tpResultPopup(r.ok, r, g, lvAfter > lvBefore ? lvAfter : null, Q.id);
  tpSync({ kind: 'tp', qid: Q.id, ok: r.ok, gain: g });
}
function tpShowExplain(Q, fresh) {
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal ko-modal" role="dialog" aria-modal="true"><h4 class="ko-gung">${esc(tpUi('expl'))}</h4>
    <div id="tp-exps"></div>
    <p class="hint small">※ 시범용 해설입니다. 한국어 교사·원어민 검수 후에 정식 해설로 바뀝니다.${fresh ? '' : ' (이미 열어 본 해설이라 밤부가 들지 않았어요)'}</p>
    <div class="row"><button type="button" class="primary" data-ok>닫기</button></div></div>`;
  tpExplainOf(Q).forEach((t) => { const p = document.createElement('p'); p.className = 'ko-exp'; p.textContent = t; ov.querySelector('#tp-exps').appendChild(p); });
  ov.querySelector('[data-ok]').onclick = () => ov.remove();
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov); ov.querySelector('[data-ok]').focus();
}
async function tpExplain() {
  const Q = tpById(tpCur), r = tpRec(Q.id);
  if (r.unlocked) return tpShowExplain(Q, false);
  const have = B().bal;
  if (have < TP_PTS.explainCost) {
    return void await askConfirm(`해설을 보려면 ${BAM.name} ${TP_PTS.explainCost}개가 필요해요.\n지금은 ${have}개예요. 문제를 풀면 ${BAM.name}를 받을 수 있어요.`, { ok: '확인', no: '닫기' });
  }
  const ok = await askConfirm(`해설을 보면 ${BAM.name} ${TP_PTS.explainCost}개가 사용됩니다.\n(지금 ${have}개 보유 → ${have - TP_PTS.explainCost}개)\n\n보시겠어요?`, { ok: `${BAM.name} ${TP_PTS.explainCost}개 사용`, no: '취소' });
  if (!ok || !bamSpend(TP_PTS.explainCost, 'tex')) return;
  r.unlocked = true; save();
  tpSync({ kind: 'tpexp', qid: Q.id, spent: TP_PTS.explainCost });
  const el = document.getElementById('ko-bam'); if (el) el.textContent = `${BAM.icon} ${B().bal}`;
  tpShowExplain(Q, true);
}

// 서버에 백업된 한국어 기록(S.tp.q)을 이 기기 기록과 합친다(문제별로 더 많이 푼·맞힌·해설 연 쪽을 살림). 바뀐 게 있으면 true
function tpMerge(remote) {
  if (!remote || typeof remote !== 'object') return false;
  S.tp = S.tp || { q: {} }; S.tp.q = S.tp.q || {};
  let changed = false;
  Object.entries(remote).forEach(([id, r]) => {
    if (!tpById(id) || !r) return;
    const m = S.tp.q[id];
    if (!m) { S.tp.q[id] = { pick: r.pick ?? null, ok: !!r.ok, firstOk: r.firstOk, tries: r.tries || 0, unlocked: !!r.unlocked }; changed = true; return; }
    const n = { pick: (r.tries || 0) > (m.tries || 0) ? r.pick : m.pick, ok: !!(m.ok || r.ok), firstOk: m.firstOk || r.firstOk, tries: Math.max(m.tries || 0, r.tries || 0), unlocked: !!(m.unlocked || r.unlocked) };
    if (n.ok !== !!m.ok || n.tries !== (m.tries || 0) || n.unlocked !== !!m.unlocked || n.firstOk !== m.firstOk) { S.tp.q[id] = n; changed = true; }
  });
  return changed;
}
