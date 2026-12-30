/* ============ 한국사 (韓國史 거기섯!) ============
   화면: 홈(오늘의 문제·추천) / 기출(시대별 문제 목록) / 학습(시대·인물·제도·세계사 '묶음 지도') / 나눔방(방은 '내 정보' 쪽 방 패널로 이동) / 내 정보
   문제 데이터는 ko-data.js. 이 파일은 화면과 기록(밤부·서버 저장)만 맡는다.
   - 풀이 🎋4, 정답이면 합계 🎋10(KO_PTS 참고). 문제마다 처음 시도만 해당(처음에 못 맞히면 그 문제는 4개까지, 다시 맞히면 +4).
   - 해설(Sean 선생의 명문해설)은 🎋5를 쓰고 한 번 열면 그 문제는 다시 열어도 무료.
   - 기록: S.ko.q[문제id] = { pick, ok, firstOk, tries, unlocked }  →  서버 private/{uid}.ko, subjrank/ko/members, events(kind: ko / koexp) */
const KO_PTS = { tryPts: 4, okPts: 10, explainCost: 4, retryPts: 4, hintCost: 2 };   // 심화 급수(1~3급) 기준
const KO_PTS_BASIC = { tryPts: 2, okPts: 5, retryPts: 2, hintCost: 1 };   // 기본 급수(4~6급): 심화의 절반 — 정답 5, 오답 2(비율 동일)

// 자료(source)의 (가)·(나)·㉠·① 같은 보기는 한 줄에 하나씩, 길면 글머리 뒤로 들여 써서 다음 줄로 이어지게(2026-12-29 사용자 요청)
const KO_ITEM_RE = /^\s*(\([가-하A-Za-z]\)|[㉠-㉭]|[①-⑳]|[ㄱ-ㅎ]\.)\s*/;
function koSrcHTML(src) {
  const lines = String(src).split('\n').map((t) => t.trim()).filter(Boolean);
  if (lines.length > 1 && lines.every((t) => KO_ITEM_RE.test(t))) {
    return `<div class="ko-items">${lines.map((t) => { const m = t.match(KO_ITEM_RE); return `<div class="ko-it"><b>${esc(m[1])}</b><span>${esc(t.slice(m[0].length))}</span></div>`; }).join('')}</div>`;
  }
  return lines.map((t) => esc(t)).join('<br>');
}
function koPts(Q) { return (Q && Q.level >= 4) ? { ...KO_PTS, ...KO_PTS_BASIC } : KO_PTS; }   // retryPts: 처음에 틀린 문제를 다시 풀어 맞혔을 때(문제당 한 번)
const koById = (id) => KO_QUESTIONS.find((q) => q.id === id);
const koRec = (id) => { const k = (S.ko = S.ko || { q: {} }); k.q = k.q || {}; return (k.q[id] = k.q[id] || { pick: null, ok: false, tries: 0, unlocked: false }); };
const koPeek = (id) => ((S.ko && S.ko.q && S.ko.q[id]) || null);
const koState = (id) => { const r = koPeek(id); return !r || !r.tries ? 'new' : r.ok ? 'ok' : 'bad'; };
function koSummary() { const q = (S.ko && S.ko.q) || {}, v = Object.values(q); return { solved: v.reduce((a, x) => a + (x.tries || 0), 0), tried: v.filter((x) => x.tries > 0).length, first: v.filter((x) => x.tries > 0 && (x.firstOk === undefined ? x.ok && x.tries === 1 : x.firstOk)).length, correct: v.filter((x) => x.ok).length, unlocked: Object.keys(q).filter((k) => q[k].unlocked), level: koMyLevel() }; }
const koSync = (ev) => { if (typeof cloudSync === 'function') cloudSync(ev); };

// ---- 상단 메뉴: 한국사·한국어(TOPIK)일 때만 바꾼다 (중국어·일본어로 돌아가면 원래대로) ----
const KO_NAV = [['home', '홈'], ['exam', '유형별 연습'], ['study', '학습'], ['analysis', '분석'], ['share', '나눔방'], ['cloud', '내 정보']];
let koNavOrig = null, koNavOn = '';
function koNav() {
  const nav = document.querySelector('nav'); if (!nav) return;
  if (koNavOrig === null) koNavOrig = nav.innerHTML;
  const sj = curSubject(), want = sj === 'ko' || sj === 'tp' || sj === 'bi' ? sj : '';
  nav.classList.toggle('ko6', want !== 'tp');   // 버튼이 6개(중국어·한국사·성경)면 간격을 좁힌다
  if (want === koNavOn) return;
  koNavOn = want;
  nav.innerHTML = want === 'bi' ? BI_NAV.map(([v, t], i) => `<button data-view="${v}"${i === 0 ? ' class="on"' : ''}>${t}</button>`).join('') : want ? KO_NAV.filter(([v]) => v !== 'analysis' || want === 'ko').map(([v, t], i) => `<button data-view="${v}"${i === 0 ? ' class="on"' : ''}>${t}</button>`).join('') : koNavOrig;
}


// ---- 관복 판다: 기존 판다 위에 급수별 관복·모자를 입힌다 (g: 1~6, 없으면 맨몸 판다) ----
const KO_DRESS = {   // robe 관복색 · belt 허리띠 · hat: 'gun'(유건) | 'samo'(사모) · patch: 흉배 0/1/2마리 · gold: 사모 금장식
  6: { robe: '#4f7fcf', edge: '#2d4f93', belt: null, hat: 'gun', patch: 0 },
  5: { robe: '#4f9a5e', edge: '#2e6b3b', belt: '#8a6a43', hat: 'samo', patch: 0 },
  4: { robe: '#2f62ad', edge: '#1c3f78', belt: '#cfd5dc', hat: 'samo', patch: 1 },
  3: { robe: '#cc3d30', edge: '#8f2118', belt: '#dcb45c', hat: 'samo', patch: 2 },
  2: { robe: '#cc3d30', edge: '#8f2118', belt: '#f2c230', hat: 'samo', patch: 2, gold: 1 },
  1: { robe: '#b32a20', edge: '#701510', belt: '#2b201b', hat: 'samo', patch: 2, gold: 2, studs: 1 },
};
function koCrane(x, y, k, flip) {
  return `<g transform="translate(${x},${y}) scale(${flip ? -k : k},${k})" fill="#1f3a68" stroke="#1f3a68" stroke-width="1.1" stroke-linecap="round">
    <ellipse cx="0" cy="2" rx="6.4" ry="3.3" stroke="none"/><path d="M5,0 Q9.5,-5 6.5,-9.5" fill="none"/><circle cx="6.6" cy="-10.4" r="1.9" stroke="none"/><circle cx="6.9" cy="-12.1" r=".9" fill="#d8402f" stroke="none"/>
    <path d="M8.2,-10.2 L12,-9.4" fill="none"/><path d="M-6,2 L-13,-1.5" fill="none"/><path d="M-1.4,5 L-2.4,11.5 M1.4,5 L2.2,11.5" fill="none"/></g>`;
}
function pandaOfficial(g) {
  const dress = KO_DRESS[g], base = pandaSVG('happy', 'full');
  if (!dress) return base;
  const R = dress.robe, E = dress.edge;
  const robe = `<path d="M57,124 Q100,141 143,124 L157,186 Q100,194 43,186 Z" fill="${R}" stroke="${E}" stroke-width="2.2" stroke-linejoin="round"/>
    <ellipse cx="46" cy="152" rx="15" ry="30" transform="rotate(14 46 152)" fill="${R}" stroke="${E}" stroke-width="2"/>
    <ellipse cx="154" cy="152" rx="15" ry="30" transform="rotate(-14 154 152)" fill="${R}" stroke="${E}" stroke-width="2"/>
    <path d="M70,121 Q100,150 130,121" fill="none" stroke="${g === 6 ? '#fff' : E}" stroke-width="5" stroke-linecap="round"/>
    ${g === 6 ? `<path d="M88,125 L100,146 L112,125" fill="none" stroke="#fff" stroke-width="3"/>` : ''}
    ${dress.belt ? `<rect x="50" y="154" width="100" height="9" rx="3" fill="${dress.belt}" stroke="${E}" stroke-width="1.2"/>${dress.studs ? [60, 72, 84, 116, 128, 140].map((x) => `<circle cx="${x}" cy="158.5" r="2" fill="#e8c24a"/>`).join('') : `<rect x="94" y="152" width="12" height="13" rx="2.5" fill="none" stroke="${E}" stroke-width="1.6"/>`}` : ''}
    ${dress.patch ? `<rect x="80" y="130" width="40" height="23" rx="4" fill="#f4e7bd" stroke="${dress.gold ? '#d6a21c' : '#b8902c'}" stroke-width="${dress.gold ? 2.2 : 1.6}"/>${dress.patch === 1 ? koCrane(100, 142, 0.9) : koCrane(91, 142, 0.62) + koCrane(109, 142, 0.62, true)}` : ''}`;
  let hat;
  if (dress.hat === 'gun') hat = `<path d="M73,40 L77,8 Q100,2 123,8 L127,40 Q100,35 73,40Z" fill="#1f1b19" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/><path d="M80,18 Q100,13 120,18" fill="none" stroke="#4a4340" stroke-width="2"/>`;
  else {
    const gold = dress.gold ? (dress.gold === 2 ? '#f2c230' : '#d9b45c') : null;
    hat = `<rect x="124" y="20" width="48" height="8" rx="4" fill="#1f1b19" stroke="${gold || '#000'}" stroke-width="1.6"/><rect x="28" y="20" width="48" height="8" rx="4" fill="#1f1b19" stroke="${gold || '#000'}" stroke-width="1.6"/>
      <path d="M70,40 Q68,4 100,4 Q132,4 130,40 Q100,34 70,40Z" fill="#1f1b19" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M80,16 Q100,9 120,16" fill="none" stroke="#4a4340" stroke-width="2"/>
      ${gold ? `<path d="M70,38 Q100,32 130,38" fill="none" stroke="${gold}" stroke-width="3"/>` : ''}${dress.gold === 2 ? `<circle cx="100" cy="4" r="4" fill="#f2c230" stroke="#b8860b"/>` : ''}`;
  }
  return base.replace('<circle cx="58" cy="42" r="18"', robe + '<circle cx="58" cy="42" r="18"').replace('</svg>', hat + '</svg>').replace('class="panda full"', 'class="panda full ko-av-svg"');
}
const koAvatar = (g, px) => `<span class="ko-av" style="width:${px || 64}px;height:${px || 64}px">${pandaOfficial(g)}</span>`;

// ---- 상태 ----
let koShowRes = true;   // 오답 안내 상자를 보여 줄지('다시 풀기'를 누르면 감춘다)
let koCur = null;       // 지금 보고 있는 문제 id
let koBack = null;      // 문제 화면에서 '←' 를 눌렀을 때 돌아갈 곳: {v:'exam'|'study'|'cell', axis, tag}
let koEra = 'all', koAxis = 'era', koLvF = 0;
const koCirc = ['①', '②', '③', '④', '⑤'];
const koGet = (A, q) => (A.get ? A.get(q) : q[A.key]);
// 급수: 전체 문제 수 N을 6등분. 맞힌 문제 수 c 가 N의 1/6 미만이면 6급, 1/6~2/6이면 5급 … 5/6 이상이면 1급 (신규 가입자는 6급 생원)
const koOkAll = () => KO_QUESTIONS.filter((q) => koState(q.id) === 'ok').length;
const koNeedFor = (g) => Math.ceil(((6 - g) * KO_QUESTIONS.length) / 6);   // g급이 되기 위해 맞혀야 하는 문제 수
function koMyLevel() { const n = KO_QUESTIONS.length; if (!n) return 6; return Math.max(1, 6 - Math.floor((6 * koOkAll()) / n)); }
const koWrongList = () => KO_QUESTIONS.filter((q) => koState(q.id) === 'bad');   // 오답 노트: 틀리고 아직 못 맞힌 문제
function koStudyOf(qid) {   // 문제와 관련된 학습 항목(첫 번째)
  for (const E of KO_STUDY) for (const N of E.nodes) for (const I of N.items) if ((I.qs || []).includes(qid)) return { era: E.era, node: N.id, item: I.id };
  const q = koById(qid), E = q && KO_STUDY.find((x) => x.era === q.era);
  return E ? (E.nodes.length ? { era: E.era } : {}) : {};
}
const koTitleOf = (Q, reveal = true) => (reveal ? [Q.era, Q.person] : [Q.era]).filter(Boolean).join(' · ');   // 풀기 전에는 인물(왕) 이름을 가린다

// ---- 문제 화면(홈·기출·학습에서 공통) ----

// 사료·자료 상자: 신문 기사·편지·대화·만화·브리핑·책 인용·포스터 등 다양한 형식
const koParas = (a) => (a || []).map((t) => `<p>${esc(t)}</p>`).join('');
function koDocHtml(d) {
  const k = d.k;
  if (k === 'news') return `<article class="ko-doc ko-news"><div class="ko-news-top"><b>${esc(d.paper || '')}</b><span>${esc(d.date || '')}</span></div><h4>${esc(d.head)}</h4>${d.sub ? `<p class="ko-news-sub">${esc(d.sub)}</p>` : ''}<div class="ko-news-body">${koParas(d.paras)}</div></article>`;
  if (k === 'letter') return `<article class="ko-doc ko-letter">${d.to ? `<p class="ko-l-to">${esc(d.to)}</p>` : ''}${koParas(d.paras)}${d.from ? `<p class="ko-l-from">${esc(d.date ? d.date + ' ' : '')}${esc(d.from)}</p>` : ''}</article>`;
  if (k === 'dialog') { const first = d.turns[0][0]; return `<div class="ko-doc ko-dialog">${d.title ? `<div class="ko-d-title">${esc(d.title)}</div>` : ''}${d.turns.map((t) => `<div class="ko-turn ${t[0] === first ? 'l' : 'r'}"><b>${esc(t[0])}</b><span>${esc(t[1])}</span></div>`).join('')}</div>`; }
  if (k === 'comic') return `<div class="ko-doc ko-comic${d.panels.length === 3 ? ' c3' : ''}">${d.panels.map((p, i) => `<div class="ko-panel"><em>${i + 1}</em><div class="ko-scene">${esc(p.icon || '')}</div>${p.cap ? `<small>${esc(p.cap)}</small>` : ''}${(p.says || []).map((s) => `<div class="ko-say"><b>${esc(s[0])}</b> ${esc(s[1])}</div>`).join('')}</div>`).join('')}</div>`;
  if (k === 'brief') return `<div class="ko-doc ko-brief"><div class="ko-b-title">${esc(d.title)}</div><ul>${d.items.map((it) => `<li><b>${esc(it[0])}</b><span>${esc(it[1])}</span></li>`).join('')}</ul>${d.note ? `<p class="ko-b-note">${esc(d.note)}</p>` : ''}</div>`;
  if (k === 'poster') return `<div class="ko-doc ko-poster"><h4>${esc(d.head)}</h4>${(d.lines || []).map((l) => `<p>${esc(l)}</p>`).join('')}</div>`;
  return `<blockquote class="ko-src ko-book">${d.title ? `<div class="ko-bk-title">${esc(d.title)}</div>` : ''}${koParas(d.paras)}${d.cite ? `<cite>${esc(d.cite)}</cite>` : ''}</blockquote>`;
}
const koFigHtml = (im) => `<figure class="ko-fig"><img src="${esc(im.src)}" alt="${esc(im.alt || '')}" loading="lazy"><figcaption>${esc(im.credit || '')}</figcaption></figure>`;
function koQuestionHtml(Q) {
  const r = koRec(Q.id), done = r.tries > 0 && koShowRes;
  const cls = (i) => (!done ? '' : r.ok && i === Q.answer ? ' right' : !r.ok && i === r.pick ? ' wrong' : r.ok ? ' dim' : '');
  const links = done ? `<div class="ko-links"><span class="muted small">이어서 더 보기</span>${[['era', Q.era], ['person', Q.person], ['system', Q.system], ['world', Q.world], ['level', Q.level ? koLvFull(Q.level) : null]].filter(([, t]) => t).map(([a, t]) => `<button type="button" class="chip" data-ko="cell:${a}|${esc(t)}">${esc(KO_AXES.find((x) => x.id === a).name.replace('별', ''))} · ${esc(t)}</button>`).join('')}</div>` : '';
  return `<div class="ko-top">${done ? `<span class="chip on">${esc(koTitleOf(Q))}</span>` : ''}${Q.level ? `<span class="chip ko-lvchip"><b class="ko-lvg">${Q.level}급</b><i class="ko-vbar"></i>${esc(koLv(Q.level).tier)}</span>` : ''}${(() => { const h = koHandi(); return `<button type="button" class="chip ko-hdchip" data-ko="hdhelp" title="핸디(최근 ${KO_HD_N}문제 점수)">🎯${h.pts} ${koHdArrow(h.sh)}</button>`; })()}<span class="ko-tier">${done && Q.system ? esc(Q.system) : ''}</span><span class="ko-bamwrap"><span class="ko-bam" id="ko-bam">${BAM.icon} ${B().bal}</span>${koMis ? '' : '<button type="button" class="ko-refresh" data-ko="refresh" aria-label="다른 문제로" title="다른 문제로">↻</button>'}</span></div>${koClockHtml(Q, done)}
    <div class="ko-qrow"><h3 class="ko-q">${esc(Q.q)}</h3>${done ? '' : `<button type="button" class="ko-hint" data-ko="hint">💡 힌트${S.ko && S.ko.q && S.ko.q[Q.id] && S.ko.q[Q.id].hint ? '' : ` <small>${BAM.icon}${koPts(Q).hintCost}</small>`}</button>`}</div>
    <p class="ko-hintbox" id="ko-hintbox" hidden>💡 ${esc(Q.hint || ['시대: ' + Q.era, Q.system ? '분야: ' + Q.system : '', Q.world ? '관련: ' + Q.world : ''].filter(Boolean).join(' · '))}</p>
    ${Q.source ? `<blockquote class="ko-src">${koSrcHTML(Q.source)}</blockquote>` : ''}
    ${(Q.docs || []).map(koDocHtml).join('')}
    ${Q.img ? koFigHtml(Q.img) : ''}${(Q.imgs || []).map(koFigHtml).join('')}
    <ol class="ko-choices">${Q.choices.map((c, i) => `<li><button type="button" class="ko-ch${cls(i)}" data-ko="pick:${i}" ${r.ok ? 'disabled' : ''}><span>${koCirc[i]}</span>${esc(c)}</button></li>`).join('')}</ol>
    ${r.tries > 0 ? '<button type="button" class="ko-expl" data-ko="expl">代替不可 Sean 先生의 名文解說</button>' : '<button type="button" class="ko-expl" disabled>代替不可 Sean 先生의 名文解說 <small>(답을 고른 뒤 열려요)</small></button>'}
    ${links}`;
}
// 지금 문제를 그린다. 홈에서 열었으면(koBack 없음) 아래에 추천·요약을, 다른 곳에서 열었으면 '←' 를 붙인다.
function koDrawQuestion() {
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { /* 무시 */ }   // 새 문제에 앞 문제의 포커스 윤곽이 남지 않게
  ++viewToken; stopRec(); hideTip(); session = null;
  const Q = koById(koCur) || KO_QUESTIONS[0];
  if (koBack) app.innerHTML = `<section class="panel ko"><div class="det-head"><button class="back-btn" data-ko="back" aria-label="돌아가기" title="돌아가기">←</button><h2>${koRec(Q.id).tries > 0 && koShowRes ? esc(koTitleOf(Q)) : ''}</h2></div>${koQuestionHtml(Q)}</section>`;
  else if (koMis) app.innerHTML = `<div class="ko-mis"><b>🎯 미션 ${koMis.i + 1} / ${koMis.n}</b><span>정답 ${koMis.ok}</span><button type="button" class="chip" data-ko="misquit">중단</button></div><section class="panel ko">${koQuestionHtml(Q)}</section>`;
  else app.innerHTML = `<section class="panel ko">${koQuestionHtml(Q)}</section>${koHomeExtra()}`;
  koClockStart();
  window.scrollTo(0, 0);
}
// ---- 핸디(2026-12-29 사용자 요청): 최근 처음 푼 10문제 점수로 다음 문제의 급수를 올리고 내린다(급수·품계와는 별개) ----
// 문제당: 맞히면 내 급수 기준 10점(한 단계 어려운 문제 +1, 쉬운 문제 −1), 틀리면 0, 힌트 −1, 시간 초과 −2, 최저 0.
// 70점 기준 80↑ 한 단계 위·90↑ 두 단계 위 / 60↓ 한 단계 아래·50↓ 두 단계 아래 / 61~79 내 급수. 10문제가 안 되면 빈칸은 7점으로 친다.
const KO_HD_N = 10, KO_HD_BASE = 70;
const koHdScore = (Q, r, my) => (r.firstOk ? Math.max(0, 10 + (my - Q.level) - (r.hint ? 1 : 0) - (r.over ? 2 : 0)) : 0);
const koHdList = () => Object.entries((S.ko && S.ko.q) || {}).filter(([id, r]) => r && r.ht && typeof r.hs === 'number' && koById(id)).sort((a, b) => b[1].ht - a[1].ht).slice(0, KO_HD_N);
function koHandi() {
  const l = koHdList(), pts = Math.round(l.reduce((a, [, r]) => a + r.hs, 0) + (KO_HD_N - l.length) * (KO_HD_BASE / KO_HD_N));
  const sh = pts >= 90 ? 2 : pts >= 80 ? 1 : pts <= 50 ? -2 : pts <= 60 ? -1 : 0, my = koMyLevel();
  return { pts, sh, n: l.length, my, target: Math.min(6, Math.max(1, my - sh)) };   // 급수 숫자가 작을수록 어려움
}
const koHdArrow = (sh) => (sh > 0 ? `▲${sh}` : sh < 0 ? `▼${-sh}` : '＝');
const koHdRank = (q, t) => Math.abs(q.level - t) * 2 + (q.level > t ? 1 : 0);   // 핸디 급수 → 바로 위(어려운) → 바로 아래 → …
function koHdHelp() {
  const h = koHandi();
  askConfirm(`🎯 핸디 ${h.pts}점 (${koHdArrow(h.sh)})\n최근 처음 푼 ${KO_HD_N}문제의 점수예요${h.n < KO_HD_N ? ` (아직 ${h.n}문제라 나머지는 7점씩으로 계산)` : ''}.\n\n· 맞히면 내 급수 문제 10점, 한 급수 어려운 문제마다 +1, 쉬운 문제마다 −1\n· 틀리면 0점, 힌트를 보면 −1, 시간을 넘기면 −2 (최저 0점)\n· 80점 이상 한 단계·90점 이상 두 단계 어려운 문제로\n· 60점 이하 한 단계·50점 이하 두 단계 쉬운 문제로\n· 61~79점은 내 급수 문제(없으면 바로 위 급수)\n\n지금 다음 문제는 ${koLvFull(h.target)} 중심이에요. 급수·품계는 맞힌 문제 수로 따로 올라요.`, { ok: '확인', no: '닫기' });
}
function koHomePick() {   // 오늘의 문제: 정답을 못 맞힌 첫 문제(안 풀었거나 틀린 것). 다 맞혔으면 첫 문제
  const q = KO_QUESTIONS.find((x) => koState(x.id) !== 'ok') || KO_QUESTIONS[0];
  return q.id;
}
let koEntryDone = false;
const KO_CREST = `<svg role="img" viewBox="0 0 200 200" aria-label="쌍학 흉배"><defs><g id="kh-cloud"><path d="M0 0c-6-1-8-9 0-10 2-8 14-8 16 0 8-1 11 8 4 10z" fill="none" stroke="#8fb0a6" stroke-width="1.8" stroke-linecap="round"/></g><g id="kh-crane" stroke-linecap="round" stroke-linejoin="round"> <path d="M-6-4C-14-34 10-56 42-54 28-44 20-26 14-4z" fill="#f1ead2"/> <path d="M42-54C34-52 26-50 20-44 30-46 38-48 42-54z" fill="#2f3b46"/> <path d="M-6 2C-34-8-52 8-62 26-40 16-22 14 6 8z" fill="#d9d1b4"/> <path d="M-62 26C-56 20-50 16-44 14-50 20-56 24-62 26z" fill="#2f3b46"/> <ellipse cx="6" cy="0" rx="22" ry="7.5" fill="#f1ead2" transform="rotate(-12 6 0)"/> <path d="M24-4C36-8 38-20 40-30" fill="none" stroke="#f1ead2" stroke-width="4.5"/> <circle cx="42" cy="-32" r="4.2" fill="#f1ead2"/><path d="M40-36a4 4 0 0 1 4 0" stroke="#c9605a" stroke-width="2.6" fill="none"/> <path d="M45-31l11 3-11 1.5z" fill="#e1b85e"/> <path d="M-14 4L-56 18M-12 7L-52 26" stroke="#e1b85e" stroke-width="2" fill="none"/></g></defs><g transform="translate(66 106) scale(.66)"><use href="#kh-crane"/></g><g transform="translate(136 146) scale(-.66 .66)"><use href="#kh-crane"/></g><use href="#kh-cloud" transform="translate(28 150)"/><use href="#kh-cloud" transform="translate(140 160) scale(1.1)"/><use href="#kh-cloud" transform="translate(88 170) scale(.8)"/><use href="#kh-cloud" transform="translate(30 60) scale(.8)"/><use href="#kh-cloud" transform="translate(150 50) scale(.9)"/><circle cx="100" cy="36" r="9" fill="none" stroke="#e1b85e" stroke-width="2"/></svg>`;
function koStartMine() {   // 시작하기: 내 급수와 같은 급수의 아직 못 맞힌 문제부터(없으면 가장 가까운 급수)
  const my = koHandi().target, open = KO_QUESTIONS.filter((q) => koState(q.id) !== 'ok'), pool = open.length ? open : KO_QUESTIONS;   // 핸디 급수 기준
  const d = Math.min(...pool.map((q) => koHdRank(q, my))), c = pool.filter((q) => koHdRank(q, my) === d);
  const q = c[Math.floor(Math.random() * c.length)];
  koCtx = 'home'; koPlan = null; koBack = { v: 'home' }; koShowRes = !!koRec(q.id).ok; koCur = q.id; koDrawQuestion();
}
async function koHomeStats() {   // 회원 수 · 전체 평균 정답률 (나눔방 순위표와 같은 서버 자료)
  const set = (m, a) => { const e1 = document.getElementById('kh-mem'), e2 = document.getElementById('kh-avg'); if (e1) e1.textContent = m; if (e2) e2.textContent = a; };
  try {
    for (let i = 0; i < 20 && document.getElementById('kh-mem'); i++) {   // 앱을 막 열었을 땐 서버 연결·로그인 확인이 아직이라 잠시 기다린다
      if (typeof CLOUD !== 'undefined' && CLOUD.db && CLOUD.user) break;
      if (i === 0 && typeof cloudConfigured === 'function' && cloudConfigured() && !CLOUD.auth) initCloud().catch(() => {});
      await new Promise((r) => setTimeout(r, 700));
    }
    if (typeof CLOUD === 'undefined' || !CLOUD.db || !CLOUD.user || !document.getElementById('kh-mem')) return;
    CLOUD.cache = CLOUD.cache || {};
    let c = CLOUD.cache.kohome;
    if (!c || Date.now() - c.t > 300000) {
      const snap = await CLOUD.db.collection('subjrank/ko/members').get(), rows = []; snap.forEach((d) => rows.push(d.data()));
      const rs = rows.filter((r) => r.rate != null).map((r) => r.rate);
      c = CLOUD.cache.kohome = { t: Date.now(), n: rows.length, avg: rs.length ? Math.round(rs.reduce((a, b) => a + b, 0) / rs.length) : null };
    }
    set(c.n + '명', c.avg == null ? '-' : c.avg + '%');
  } catch (e) { /* 오프라인이면 '-' 그대로 */ }
}
function renderKoHome() {
  openMessages('ko');
  document.body.classList.add('ko-khaki');
  koCtx = 'home'; koPlan = null; koBack = null; koShowRes = true;
  ++viewToken; stopRec(); hideTip(); session = null;
  document.documentElement.style.setProperty('--kh-top', Math.round(app.getBoundingClientRect().top + window.scrollY + 12) + 'px');
  const sm = koSummary(), my = koMyLevel(), lv = koLv(my), rate = sm.tried ? Math.round((sm.first / sm.tried) * 100) : null;
  app.innerHTML = `<section class="kh">${koNewBannerHtml()}<div class="kh-sp"></div>
    <div class="kh-grade"><b>${my}급 - ${esc(lv.nick)}·${esc(lv.rank)}</b></div>
    <div class="kh-crest">${KO_CREST}</div>
    <div class="kh-stats">
      <div class="kh-box"><span>총 문제 수</span><strong>${KO_QUESTIONS.length}</strong></div>
      <div class="kh-row"><div class="kh-box"><span>회원 수</span><strong id="kh-mem">-</strong></div><div class="kh-box"><span>전체 평균 정답률</span><strong id="kh-avg">-</strong></div></div>
      <div class="kh-row"><div class="kh-box"><span>내가 푼 문제 수</span><strong>${sm.tried}</strong></div><div class="kh-box"><span>내 정답률</span><strong>${sm.correct}(${rate == null ? '-' : rate + '%'})</strong></div></div>
      <button type="button" class="kh-go" id="kh-go">문제 풀기</button>
      ${koPushHtml()}
    </div><div class="kh-sp"></div></section>`;
  document.getElementById('kh-go').onclick = koEntryPopup;
  koNewBannerWire(); koPushWire(); koPushRefresh();
  koHomeStats();
  window.scrollTo(0, 0);
  /* 3가지 풀이 방식 팝업은 '문제 풀기'를 눌렀을 때 뜬다 */
}


// '내 정보' 안내 프레임: 제목만 보이고, 항목은 ▼를 눌러 펼친다 (한능검 기준 · 이 앱의 기준 · 품계)
function koRankInfoHtml() {
  const n = KO_QUESTIONS.length, rows = KO_LEVELS.slice().sort((a, b) => b.g - a.g);
  return `<section class="panel ko-rankinfo"><h2>급수와 품계 안내</h2>
    <details><summary>한능검(한국사능력검정시험)의 급수</summary>
      <p>시험은 <b>심화(1·2·3급)</b>와 <b>기본(4·5·6급)</b> 두 가지로 나뉘어 있고, 응시자가 하나를 골라 봅니다. 50문항(5지 선다), 100점 만점입니다.</p>
      <p>심화: 80점 이상 1급 · 70~79점 2급 · 60~69점 3급<br>기본: 80점 이상 4급 · 70~79점 5급 · 60~69점 6급<br>60점 미만은 급수가 인정되지 않습니다.</p>
    </details>
    <details><summary>이 앱에서의 급수 기준</summary>
      <p>실제 시험처럼 점수가 아니라 <b>맞힌 문제 수</b>로 정합니다. 전체 ${n}문제를 6등분해서, 맞힌 문제가 1/6씩 늘 때마다 한 급수씩 올라갑니다(6급에서 시작해 1급이 가장 높아요).</p>
      <p>문제마다 급수가 붙어 있어요. 4·5·6급은 <b>기본</b>, 1·2·3급은 <b>심화</b> 문제이고, 정답이면 기본은 밤부 ${KO_PTS_BASIC.okPts}개, 심화는 ${KO_PTS.okPts}개를 받습니다(오답은 절반 비율).</p>
    </details>
    <details><summary>품계와 급수별 직함</summary>
      <p>조선의 관리는 <b>정1품부터 종9품까지 18등급</b>의 품계로 나뉘었고, 숫자가 작을수록 높은 자리예요. 정3품 상(당상관) 이상이 나라의 큰 일을 정하는 고위직입니다.</p>
      <ul class="ko-rank-list">${rows.map((l) => `<li><b>${l.g}급</b> ${esc(l.nick)} <span class="muted">${esc(l.rank)} · ${esc(l.tier)}</span></li>`).join('')}</ul>
    </details>
  </section>`;
}

// ---- 묶음 지도 ----
function koCells(axis) {
  const A = KO_AXES.find((a) => a.id === axis), map = {};
  KO_QUESTIONS.forEach((q) => { const t = koGet(A, q); if (t) (map[t] = map[t] || []).push(q); });
  const tags = Object.keys(map);
  if (A.order) tags.sort((a, b) => { const ia = A.order.indexOf(a), ib = A.order.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  return tags.map((t) => ({ tag: t, list: map[t] }));
}
function koStat(list) {
  const ok = list.filter((q) => koState(q.id) === 'ok').length, bad = list.filter((q) => koState(q.id) === 'bad').length;
  return { n: list.length, ok, bad, tried: list.reduce((a, q) => a + ((koPeek(q.id) || {}).tries || 0), 0) };   // tried = 푼 횟수(틀렸다 다시 푼 것도 센다)
}
const koHeat = (st) => (st.ok + st.bad === 0 ? 'g0' : st.bad === 0 ? 'g1' : st.ok >= st.bad ? 'g2' : 'g3');
function koHomeExtra() {
  const sm = koSummary(), rate = sm.tried ? Math.round((sm.first / sm.tried) * 100) + '%' : '-';
  const my = koMyLevel(), nextG = my - 1, nl = koLv(nextG), wn = koWrongList().length;
  let weak = null;   // 틀린 문제가 가장 많은 칸을 추천 (모든 축에서)
  KO_AXES.forEach((A) => koCells(A.id).forEach((c) => { const st = koStat(c.list); if (st.bad > 0 && (!weak || st.bad > weak.st.bad)) weak = { axis: A, tag: c.tag, st }; }));
  const lvHtml = `<div class="ko-lvcard">${koAvatar(my, 84)}<div class="ko-lvtxt"><small>내 급수</small><b>${esc(koLvName(my))}</b><span class="muted small">${esc(koLvFull(my) + ' · ' + koLv(my).tier)}</span></div>
    <p class="muted small ko-lvdesc">${esc(koLv(my).desc)}</p>
    <p class="muted small ko-lvnext">${nl ? `다음 ${esc(koLvFull(nextG))}: 맞힌 문제 ${koOkAll()}/${koNeedFor(nextG)}개 (전체 ${KO_QUESTIONS.length}문제의 ${6 - nextG}/6)` : '최고 급수에 올랐어요!'}</p>
    ${(() => { const h = koHandi(); return `<p class="small ko-hdline">🎯 핸디 <b>${h.pts}</b> <span class="ko-hdar ${h.sh > 0 ? 'up' : h.sh < 0 ? 'dn' : ''}">${koHdArrow(h.sh)}</span> · 다음 문제는 <b>${h.target}급</b> 중심 <button type="button" class="ko-hdhelp" data-ko="hdhelp" aria-label="핸디 설명">?</button></p>`; })()}</div>`;
  return `<section class="panel"><h2>내 한국사</h2>${lvHtml}
    <div class="stats-row"><div class="stat"><b>${sm.solved}</b>푼 문제</div><div class="stat"><b>${sm.correct}</b>정답</div><div class="stat"><b>${rate}</b>첫 도전 정답률</div></div>
    ${wn ? `<p class="hint">오답 노트 <button type="button" class="chip" data-ko="wrong:1">틀린 문제 ${wn}개 다시 풀기</button></p>` : ''}
    ${weak ? `<p class="hint">다시 볼 곳 추천: <button type="button" class="chip" data-ko="cell:${weak.axis.id}|${esc(weak.tag)}">${esc(weak.axis.name.replace('별', ''))} · ${esc(weak.tag)}</button> (틀린 문제 ${weak.st.bad}개)</p>` : '<p class="hint">‘유형별 연습’의 ‘묶음별 보기’에서 시대·인물·제도·세계사별로 묶어 심화학습을 할 수 있어요.</p>'}
  </section>`;
}
const koRow = (q, i) => { const s = koState(q.id); return `<li><button type="button" class="ko-row" data-ko="open:${q.id}"><span class="ko-st ${s}">${s === 'ok' ? '✓' : s === 'bad' ? '✗' : '·'}</span><span class="ko-rt"><b>${esc(koTitleOf(q, s !== 'new'))}</b><small>${esc(q.q)}</small></span>${q.img ? '<span class="ko-ic" title="그림 문제">🖼</span>' : ''}</button></li>`; };

let koExMode = 'list', koWrongF = false;   // 기출 화면: 'list'(문제 목록) | 'map'(묶음별 보기)
function koMapHtml() {
  const cells = koCells(koAxis);
  return `<p class="hint">같은 문제도 여러 묶음에 걸려 있어요. 묶는 방법을 골라 칸을 누르면 그 묶음의 문제만 모아서 풀 수 있어요. (초록=잘함, 붉은색=다시 볼 곳)</p>
    <div class="chips">${KO_AXES.map((a) => `<button type="button" class="chip${koAxis === a.id ? ' on' : ''}" data-ko="axis:${a.id}">${a.name}</button>`).join('')}</div>
    <div class="ko-map">${cells.map((c) => { const st = koStat(c.list); return `<button type="button" class="ko-cell ${koHeat(st)}" data-ko="cell:${koAxis}|${esc(c.tag)}"><b>${esc(c.tag)}</b><span>${st.ok}/${st.n}</span><i style="width:${Math.round((st.ok / st.n) * 100)}%"></i></button>`; }).join('')}</div>`;
}
function renderKoExam() {
  koCtx = 'exam'; ++viewToken; stopRec(); hideTip(); session = null; koBack = null;
  const tabs = `<div class="ko-tabs"><button type="button" class="chip${koExMode === 'list' ? ' on' : ''}" data-ko="mode:list">문제 목록</button><button type="button" class="chip${koExMode === 'map' ? ' on' : ''}" data-ko="mode:map">묶음별 보기</button></div>`;
  if (koExMode === 'map') {
    app.innerHTML = `${tabs}<section class="panel">${koMapHtml()}</section>`;
    return void window.scrollTo(0, 0);
  }
  const eras = KO_ERAS.filter((e) => KO_QUESTIONS.some((q) => q.era === e));
  if (koEra !== 'all' && !eras.includes(koEra)) koEra = 'all';
  const list = KO_QUESTIONS.filter((q) => (koEra === 'all' || q.era === koEra) && (!koLvF || q.level === koLvF) && (!koWrongF || koState(q.id) === 'bad')), st = koStat(list), wn = koWrongList().length;
  app.innerHTML = `${tabs}<section class="panel">
    <div class="chips"><button type="button" class="chip${koWrongF ? ' on' : ''}" data-ko="wrong:${koWrongF ? 0 : 1}">오답 노트 ${wn}</button></div>
    <hr class="ko-sep">
    <div class="chips"><button type="button" class="chip${koEra === 'all' ? ' on' : ''}" data-ko="era:all">전체 ${KO_QUESTIONS.length}</button></div>
    <div class="chips">${eras.map((e) => `<button type="button" class="chip${koEra === e ? ' on' : ''}" data-ko="era:${esc(e)}">${esc(e)} ${KO_QUESTIONS.filter((q) => q.era === e).length}</button>`).join('')}</div>
    <hr class="ko-sep">
    <div class="chips"><button type="button" class="chip${!koLvF ? ' on' : ''}" data-ko="lv:0">모든 급수</button></div>
    <div class="chips">${KO_LEVELS.filter((l) => KO_QUESTIONS.some((q) => q.level === l.g)).map((l) => `<button type="button" class="chip${koLvF === l.g ? ' on' : ''}" data-ko="lv:${l.g}">${l.g}급</button>`).join('')}</div>
    <hr class="ko-sep">
    <div class="chips"><span class="ko-mislabel">🎯 미션 문제 풀기</span></div>
    <div class="chips">${[5, 10, 15, 20].map((n) => `<button type="button" class="chip" data-ko="mis:${n}">${n}문제</button>`).join('')}</div>
  </section>
    <section class="panel">${koWrongF && !list.length ? '<p class="hint">오답 노트가 비었어요. 👏</p>' : ''}<ul class="ko-list">${list.map(koRow).join('')}</ul></section>`;
  window.scrollTo(0, 0);
}

// ---- 학습: 시대 > 인물·주제 > 업적 > 상세 (KO_STUDY, ko-study.js) ----
const koRead = (id) => !!(S.ko && S.ko.read && S.ko.read[id]);
function koMarkRead(id) { S.ko = S.ko || { q: {} }; S.ko.read = S.ko.read || {}; if (!S.ko.read[id]) { S.ko.read[id] = 1; save(); } }
function koMergeRead(remote) {
  if (!remote || typeof remote !== 'object') return false;
  S.ko = S.ko || { q: {} }; S.ko.read = S.ko.read || {}; let ch = false;
  Object.keys(remote).forEach((id) => { if (remote[id] && !S.ko.read[id]) { S.ko.read[id] = 1; ch = true; } });
  return ch;
}
const koEraObj = (e) => KO_STUDY.find((x) => x.era === e);
const koNodeObj = (e, n) => { const E = koEraObj(e); return E && E.nodes.find((x) => x.id === n); };
const koReadN = (N) => N.items.filter((i) => koRead(i.id)).length;
// ---- 학습 탭의 두 보기 (2026-12-30) ----
// 주제별로 읽기(KO_STUDY): 시대 → 주제 묶음 → 항목, 설명·핵심어·관련 문제가 있다.
// 연대순으로 보기(KO_TIMELINE): 연도가 있는 사건만 처음부터 끝까지 한 줄로. 설명 없이 연도·사건 한 줄, 누르면 그 학습 항목으로 간다.
//   삼국·남북국은 [나라별로 나란히] 로 고구려·백제·신라·가야(통일 신라·발해·후삼국)를 같은 시기끼리 나란히 본다(KO_TL_COLS).
let koStudyMode = (() => { try { return localStorage.getItem('ko-study-mode') || 'topic'; } catch (e) { return 'topic'; } })();
let koTlSide = (() => { try { return localStorage.getItem('ko-tl-side') === '1'; } catch (e) { return false; } })();
let koTlFocus = null;
const koTlHas = () => typeof KO_TIMELINE !== 'undefined';
function koItemPath(id) { for (const E of KO_STUDY) for (const N of E.nodes) if (N.items.some((i) => i.id === id)) return `${esc(E.era)}|${N.id}|${id}`; return ''; }
// 연도 글자 → 숫자(정렬·묶기용): '기원전 57' → −57, '4세기 후반' → 375, '675·676' → 675
function koTlYear(y) {
  const bc = /기원전|전$/.test(y) && !/세기/.test(y) ? -1 : /기원전/.test(y) ? -1 : 1;
  if (/만 년 전/.test(y)) return -Number(y.match(/[\d.]+/)[0]) * 10000;
  const c = y.match(/(\d+)세기/);
  if (c) { const n = +c[1], off = /전반|초/.test(y) ? 25 : /후반|말/.test(y) ? 75 : 50; return bc < 0 ? -(n - 1) * 100 - (100 - off) : (n - 1) * 100 + off; }
  const m = y.match(/\d+/); return m ? bc * +m[0] : 0;
}
let KO_TL_FLAT = null;   // [{ id, era, y, t, item, c, n }]
function koTlFlat() {
  if (KO_TL_FLAT || !koTlHas()) return KO_TL_FLAT || [];
  KO_TL_FLAT = KO_TIMELINE.flatMap((T, ei) => T.ev.map(([y, t, item, c], i) => ({ id: `${ei}-${i}`, era: T.era, y, t, item: item || null, c: c || '', n: koTlYear(y) })));
  return KO_TL_FLAT;
}
const koTlOfItem = (id) => koTlFlat().find((e) => e.item === id);
function koTlEvHTML(e, short) {
  const cols = (typeof KO_TL_COLS !== 'undefined' && KO_TL_COLS[e.era]) || [], tags = cols.filter(([k]) => e.c.includes(k)).map(([, nm]) => nm);
  const inner = `<span class="y">${esc(e.y)}</span><span class="t">${!short && tags.length ? `<em class="ko-tl-c">${esc(tags.join('·'))}</em>` : ''}${esc(e.t)}</span>${e.item ? '<span class="go">›</span>' : ''}`;
  return e.item ? `<button type="button" class="ko-tl-ev${koTlFocus === e.id ? ' focus' : ''}" data-ko="tlgo:${e.id}">${inner}</button>` : `<div class="ko-tl-ev">${inner}</div>`;
}
// 나란히: 반세기(기원전은 1세기)씩 묶어 한 줄에 나라 칸을 나란히
function koTlSideHTML(era, evs) {
  const cols = KO_TL_COLS[era], key = (n) => (n < 0 ? `B${Math.floor((-n - 1) / 100) + 1}` : `${Math.floor((n - 1) / 100) + 1}-${(n - 1) % 100 < 50 ? 0 : 1}`);
  const label = (k) => (k[0] === 'B' ? `기원전 ${k.slice(1)}세기` : `${k.split('-')[0]}세기 ${k.endsWith('0') ? '전반' : '후반'}`);
  const rows = []; evs.forEach((e) => { const k = key(e.n); let r = rows.find((x) => x.k === k); if (!r) rows.push((r = { k, evs: [] })); r.evs.push(e); });
  return `<div class="ko-tls" style="--cols:${cols.length}"><div class="ko-tls-head">${cols.map(([c, nm]) => `<b style="--land:${KO_LAND_COLOR[c]}">${esc(nm)}</b>`).join('')}</div>${rows.map((r) => `<div class="ko-tls-per">${label(r.k)}</div><div class="ko-tls-row">${cols.map(([c]) => `<div class="ko-tls-cell">${r.evs.filter((e) => e.c.includes(c)).map((e) => koTlEvHTML(e, true)).join('')}</div>`).join('')}</div>`).join('')}</div>`;
}
function koTimelineView() {
  if (!koTlHas()) return '<p class="muted">연표 준비 중이에요.</p>';
  const all = koTlFlat();
  return `<div class="seg ko-tl-mode"><button type="button" data-ko="tlside:0" class="${koTlSide ? '' : 'on'}">한 줄로</button><button type="button" data-ko="tlside:1" class="${koTlSide ? 'on' : ''}">나라별로 나란히</button></div>
    <p class="hint small">${koTlSide ? '삼국·남북국은 같은 시기에 나라마다 무슨 일이 있었는지 나란히 보여요.' : '연도가 있는 사건만 차례대로 모았어요.'} ›를 누르면 그 학습 내용으로 가요.</p>
    ${KO_TIMELINE.map((T) => { const evs = all.filter((e) => e.era === T.era);
      return `<section class="ko-tl-sec"${koEraCss(T.era)}><div class="ko-tl-era"><b>${esc(T.era)}</b><small>${esc(T.range)}</small></div>${koTlSide && KO_TL_COLS[T.era] ? koTlSideHTML(T.era, evs) : `<ol class="ko-tl-list">${evs.map((e) => `<li id="tlev-${e.id}">${koTlEvHTML(e)}</li>`).join('')}</ol>`}</section>`; }).join('')}`;
}
function renderKoStudy() { koStudyAt({}); }
// 시대 색(2026-12-30 디자인 기준): 시대 카드 띠·진행 막대·항목 번호·요약 상자·연표 구분선에 같은 색
const KO_ERA_COLOR = { '선사·초기 국가': '#8a7a5c', '삼국시대': '#a0523d', '남북국': '#b0812f', '고려': '#3f7a74', '조선 전기': '#3e5c8a', '조선 후기': '#6b5a8e', '개항기': '#8e5a6b', '일제강점기': '#5f5f5f', '현대': '#2f6f8f' };
const KO_LAND_COLOR = { g: '#a0523d', b: '#4a6a8a', s: '#b0812f', k: '#5e7d5a', h: '#3f7a74', x: '#7a6a5a' };
const koEraCss = (era) => (KO_ERA_COLOR[era] ? ` style="--era:${KO_ERA_COLOR[era]}"` : '');
function koStudyAt(p = {}) {   // p: {} 시대 목록 · {era} 인물 목록 · {era,node} 업적 목록 · {era,node,item} 상세
  ++viewToken; stopRec(); hideTip(); session = null; koBack = null; koCtx = 'study';
  koSt = p;
  const back = (to, label) => `<button class="back-btn" data-ko="${to}" aria-label="${label}" title="${label}">←</button>`;
  let h = '';
  if (!p.era) {
    const modeSeg = `<div class="seg ko-mode"><button type="button" data-ko="smode:topic" class="${koStudyMode === 'time' ? '' : 'on'}">📚 주제별로 읽기</button><button type="button" data-ko="smode:time" class="${koStudyMode === 'time' ? 'on' : ''}">📜 연대순으로 보기</button></div>`;
    h = koStudyMode === 'time'
      ? `<section class="panel"><h2>한국사 학습</h2>${modeSeg}${koTimelineView()}</section>`
      : `<section class="panel"><h2>한국사 학습</h2>${modeSeg}<p class="hint">시대 → 인물·주제 → 항목 순서로 골라 자세히 읽어요. 읽은 곳은 ✓로 표시돼요.</p>
      <ul class="ko-list">${KO_STUDY.map((E) => { const its = E.nodes.reduce((s, N) => s + N.items.length, 0), rd = E.nodes.reduce((s, N) => s + koReadN(N), 0);
        return `<li><button type="button" class="ko-row ko-era-row" data-ko="st:${esc(E.era)}"${koEraCss(E.era)}><span class="ko-st ${its && rd === its ? 'ok' : 'new'}">${its && rd === its ? '✓' : ''}</span><span class="ko-rt"><b>${esc(E.era)}</b><small>${its ? `묶음 ${E.nodes.length}개 · 항목 ${its}개 · 읽음 ${rd}` : esc(E.note || '준비 중')}</small>${its ? `<span class="ko-bar"><i style="width:${Math.round((100 * rd) / its)}%"></i></span>` : ''}</span></button></li>`; }).join('')}</ul></section>`;
  } else if (!p.node) {
    const E = koEraObj(p.era);
    h = `<section class="panel" data-depth="2"${koEraCss(E.era)}><div class="det-head">${back('st:', '시대 목록으로')}<h2>${esc(E.era)}</h2></div>${E.note ? `<p class="hint">${esc(E.note)}</p>` : ''}
      ${E.nodes.length ? `<ul class="ko-list">${E.nodes.map((N) => { const rd = koReadN(N); return `<li><button type="button" class="ko-row" data-ko="st:${esc(E.era)}|${N.id}"><span class="ko-st ${rd === N.items.length ? 'ok' : 'new'}">${rd === N.items.length ? '✓' : ''}</span><span class="ko-rt"><b>${esc(N.name)}</b><small>${esc(N.sub)} · 항목 ${N.items.length}개 · 읽음 ${rd}</small></span></button></li>`; }).join('')}</ul>` : '<p class="muted">이 시대 내용은 준비 중이에요.</p>'}</section>`;
  } else if (!p.item) {
    const N = koNodeObj(p.era, p.node);
    h = `<section class="panel" data-depth="3"${koEraCss(p.era)}><div class="det-head">${back('st:' + esc(p.era), esc(p.era) + '로')}<h2>${esc(N.name)}</h2></div><p class="ko-crumb">${esc(p.era)} · ${esc(N.sub)}</p><div class="ko-read ko-intro"><p>${esc(N.intro)}</p></div>
      <h3 class="sub-h">주요 정책·업적</h3>
      <ul class="ko-list">${N.items.map((I) => `<li><button type="button" class="ko-row" data-ko="st:${esc(p.era)}|${N.id}|${I.id}"><span class="ko-st ${koRead(I.id) ? 'ok' : 'new'}">${koRead(I.id) ? '✓' : ''}</span><span class="ko-rt"><b>${esc(I.title)}</b><small>${esc(I.sum)}</small></span></button></li>`).join('')}</ul></section>`;
  } else {
    const N = koNodeObj(p.era, p.node), idx = N.items.findIndex((i) => i.id === p.item), I = N.items[idx];
    koMarkRead(I.id);
    const qs = (I.qs || []).map(koById).filter(Boolean), pv = N.items[idx - 1], nx = N.items[idx + 1];
    const tlE = koTlOfItem(I.id);
    h = `<section class="panel ko-study" data-depth="4"${koEraCss(p.era)}><div class="det-head">${p.from ? back('tl:' + p.from, '연표로') : back('st:' + esc(p.era) + '|' + N.id, esc(N.name) + '의 업적 목록으로')}<h2>${esc(I.title)}</h2></div>
      <p class="ko-crumb">${esc(p.era)} › ${esc(N.name)} › ${idx + 1}/${N.items.length}</p>
      <div class="ko-read"><p class="ko-sum"><b>${esc(I.sum)}</b></p><div class="ko-body">${I.body.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
      <div class="chips ko-keys"><span class="ko-keys-l">핵심어</span>${I.keys.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      ${tlE ? `<p class="ko-tl-wp"><button type="button" class="ko-tl-where" data-ko="tl:${tlE.id}">📜 연표에서 위치 보기 <small>${esc(tlE.y)}</small></button></p>` : ''}</div>
      ${qs.length ? `<h3 class="sub-h">관련 문제 풀어보기</h3><ul class="ko-list">${qs.map(koRow).join('')}</ul>` : ''}
      <div class="row ko-pn">${pv ? `<button type="button" data-ko="st:${esc(p.era)}|${N.id}|${pv.id}${p.from ? '|' + p.from : ''}">← ${esc(pv.title)}</button>` : '<span></span>'}${nx ? `<button type="button" class="primary" data-ko="st:${esc(p.era)}|${N.id}|${nx.id}${p.from ? '|' + p.from : ''}">${esc(nx.title)} →</button>` : ''}</div></section>`;
  }
  app.innerHTML = h; window.scrollTo(0, 0);
  if (!p.era && koStudyMode === 'time' && koTlFocus) {   // ↩(이전 화면)은 다시 그린 뒤 맨 위로 올리므로 다음 틀에서 한 번 더 맞춘다
    const tk = viewToken, toFocus = () => { if (tk !== viewToken) return; const el = document.getElementById('tlev-' + koTlFocus) || app.querySelector('.ko-tl-ev.focus'); if (el) el.scrollIntoView({ block: 'center' }); };
    toFocus(); setTimeout(toFocus, 0);
  }
}
let koSt = {};
function renderKoCell(axisId, tag) {
  ++viewToken; stopRec(); hideTip(); session = null; koBack = null;
  const A = KO_AXES.find((a) => a.id === axisId) || KO_AXES[0], list = KO_QUESTIONS.filter((q) => koGet(A, q) === tag), st = koStat(list);
  koAxis = A.id; koCell = { axis: A.id, tag }; koCtx = 'cell';
  app.innerHTML = `<section class="panel"><div class="det-head"><button class="back-btn" data-ko="mapback" aria-label="묶음별 보기로" title="묶음별 보기로">←</button><h2>${esc(A.name.replace('별', ''))} · ${esc(tag)}</h2></div>
    <div class="det-big"><b>${st.ok}/${st.n}</b><span>정답 · 푼 횟수 ${st.tried}번</span></div>
    <ul class="ko-list">${list.map(koRow).join('')}</ul>
    <p class="hint small">문제를 풀고 나면 ‘이어서 더 보기’에서 같은 인물·제도·세계사로 이어서 갈 수 있어요.</p></section>`;
  window.scrollTo(0, 0);
}
let koCell = null, koCtx = 'home';   // koCtx: 문제 목록이 어느 화면인지(문제에서 ←를 누르면 돌아갈 곳)
// koShare(나눔방 열기)는 모든 과목에서 쓰므로 app.js 로 옮김(2026-12-24: zh.html 은 이 묶음을 싣지 않아 중국어 나눔방이 안 열렸음)

// ---- 클릭 ----
function koClick(str) {
  const i = str.indexOf(':'), k = i < 0 ? str : str.slice(0, i), v = i < 0 ? '' : str.slice(i + 1);
  if (k === 'ka') return kaClick(v);
  if (k === 'pick') return koPick(+v);
  if (k === 'refresh') return koRefresh();
  if (k === 'mis') return koMisMsg(+v);
  if (k === 'misquit') return koMissionBlock(() => renderKoHome());
  if (k === 'entry') { document.querySelectorAll('.ko-entry').forEach((e) => e.remove()); return v === 'free' ? koStartMine() : koMisMsg(+v); }
    if (k === 'expl') return koExplain();
    if (k === 'hdhelp') return koHdHelp();
  if (k === 'era') { koEra = v; return renderKoExam(); }
  if (k === 'lv') { koLvF = +v; return renderKoExam(); }
  if (k === 'axis') { koAxis = v; return renderKoExam(); }
  if (k === 'wrong') { koWrongF = v === '1'; koExMode = 'list'; if (koWrongF) { koEra = 'all'; koLvF = 0; } return go('exam'); }
  if (k === 'learn') { const p = koStudyOf(v); document.querySelectorAll('.ko-result').forEach((e) => e.remove()); go('study'); return koStudyAt(p); }
  if (k === 'hint') return koHint();
  if (k === 'mode') { koExMode = v; return renderKoExam(); }
  if (k === 'mapback') { koExMode = 'map'; return renderKoExam(); }
  if (k === 'smode') { koStudyMode = v === 'time' ? 'time' : 'topic'; koTlFocus = null; try { localStorage.setItem('ko-study-mode', koStudyMode); } catch (e) { /* 무시 */ } return koStudyAt({}); }
  if (k === 'tlside') { koTlSide = v === '1'; try { localStorage.setItem('ko-tl-side', koTlSide ? '1' : '0'); } catch (e) { /* 무시 */ } return koStudyAt({}); }
  if (k === 'tl') { koStudyMode = 'time'; koTlFocus = v || null; return koStudyAt({}); }
  if (k === 'tlgo') { const e = koTlFlat().find((x) => x.id === v), path = e && koItemPath(e.item); if (!path) return; koTlFocus = v; const [era, node, item] = path.split('|'); return koStudyAt({ era, node, item, from: v }); }
  if (k === 'st') { const [e, n, it, fr] = v.split('|'); return koStudyAt(e ? (n ? (it ? { era: e, node: n, item: it, ...(fr ? { from: fr } : {}) } : { era: e, node: n }) : { era: e }) : {}); }
  if (k === 'study') return go('study');
  if (k === 'cell') { const j = v.indexOf('|'); return renderKoCell(v.slice(0, j), v.slice(j + 1)); }
  if (k === 'open') {
    koBack = koCtx === 'cell' && koCell ? { v: 'cell', axis: koCell.axis, tag: koCell.tag } : koCtx === 'study' ? { v: 'study', p: koSt } : { v: koCtx === 'exam' ? 'exam' : 'home' };
    koPlan = koMakePlan();
    koCur = v; koShowRes = true; return koDrawQuestion();
  }
  if (k === 'back') {
    const b = koBack; koBack = null;
    if (b && b.v === 'cell') return renderKoCell(b.axis, b.tag);
    if (b && b.v === 'exam') return renderKoExam();
    if (b && b.v === 'study') return koStudyAt(b.p || {});
    return go('home');
  }
}
// 정답·오답 안내 팝업. 오답이면 '다시 풀기'(팝업 닫기 + 오답 표시 지우기), 정답이면 '확인'
function koResultPopup(ok, r, gain, up, qid) {
  document.querySelectorAll('.ko-result').forEach((e) => e.remove());
  sfx(ok ? 'yes' : 'no');
  const Q = koById(qid || koCur);
  const ov = document.createElement('div'); ov.className = 'modal-ov ko-result';
  const body = ok
    ? `<h4 class="good">🎉 정답입니다!</h4><p>${r.firstOk ? `${BAM.icon} ${BAM.name} ${koPts(Q).okPts}개를 드렸어요.` : `다시 풀어 맞혔어요! 오답 노트에서 빠져나왔어요.${gain ? '' : ` (이 문제의 ${BAM.name}는 이미 받았어요)`}`}${gain ? ` (이번에 +${gain})` : ''}</p>`
    : `<h4 class="bad">아쉬워요, 오답입니다</h4><p>처음 시도라면 ${BAM.icon} ${BAM.name} ${koPts(Q).tryPts}개를 드렸어요.<br>이 문제는 ‘오답 노트’에 보관돼요. 다시 풀어 맞히면 ${BAM.name} ${koPts(Q).retryPts}개를 드려요.</p><p><b>이 문제와 관련한 심화 학습을 하시겠습니까?</b></p>`;
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${body}${up ? `<div class="ko-up">${koAvatar(up, 84)}<div>⬆ 승급!<br><b>${esc(koLvFull(up))}</b><br><small>${esc(koLv(up).up)}</small></div></div>` : ''}<div class="row ko-btns">${ok ? '<button type="button" class="primary" data-next>다음 문제 →</button>' : '<button type="button" class="primary" data-learn>심화 학습하기</button>'}<button type="button" data-ok>${ok ? '확인(이 문제에 머물기)' : '지금은 다시 풀기'}</button>${ok ? '' : '<button type="button" data-next>다음 문제 →</button>'}</div></div>`;
  const lb = () => ov.querySelector('[data-learn]');
  const close = () => { ov.remove(); if (!ok) { koShowRes = false; koDrawQuestion(); } };
  ov.querySelector('[data-ok]').onclick = close;
  if (lb()) lb().onclick = () => { ov.remove(); koClick('learn:' + qid); };
  const nb = ov.querySelector('[data-next]'); if (nb) nb.onclick = () => { ov.remove(); koNext(); };
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
  document.body.appendChild(ov); (lb() || nb || ov.querySelector('[data-ok]')).focus();
}
// ---- 다음 문제: 고른 카테고리 안에서, 내 급수보다 쉬운(같은 급수 포함) 문제부터 ----
let koPlan = null;   // { ids:[문제 id…], name } — 사용자가 카테고리를 골라 문제를 열었을 때(또는 팝업에서 방식을 골랐을 때)
function koMakePlan() {   // 문제를 연 시점의 카테고리(칸·시대·급수·오답 노트 필터)를 기억. 고른 게 없으면 null
  if (koCtx === 'cell' && koCell) { const A = KO_AXES.find((a) => a.id === koCell.axis) || KO_AXES[0]; return { ids: KO_QUESTIONS.filter((q) => koGet(A, q) === koCell.tag).map((q) => q.id), name: koCell.tag }; }
  if (koCtx === 'exam' && koExMode === 'list' && (koEra !== 'all' || koLvF || koWrongF)) {
    const nm = [koWrongF ? '오답 노트' : '', koEra !== 'all' ? koEra : '', koLvF ? koLvName(koLvF) : ''].filter(Boolean).join(' · ');
    return { ids: KO_QUESTIONS.filter((q) => (koEra === 'all' || q.era === koEra) && (!koLvF || q.level === koLvF) && (!koWrongF || koState(q.id) === 'bad')).map((q) => q.id), name: nm };
  }
  return null;
}
function koNextIn(plan) {   // 아직 못 맞힌 문제 중, 핸디 급수에 가까운 것부터(같은 거리면 어려운 쪽 먼저)
  const t = koHandi().target;
  return plan.ids.map(koById).filter((q) => q && q.id !== koCur && koState(q.id) !== 'ok')
    .sort((a, b) => koHdRank(a, t) - koHdRank(b, t));
}
function koGoTo(q) { koCur = q.id; koShowRes = !!koRec(q.id).ok; /* 예전에 틀렸던 문제도 새 문제처럼 연다 */ koDrawQuestion(); }
function koNext() {
  if (!koPlan) return koAskPlan();
  const list = koNextIn(koPlan);
  if (!list.length) { toast(`‘${koPlan.name}’의 문제를 모두 풀었어요! 🎉`, 'good'); koPlan = null; return koAskPlan(true); }
  koGoTo(list[0]);
}
function koAskPlan(done) {
  const Q = koById(koCur), my = koHandi().target, same = KO_QUESTIONS.filter((q) => q.era === Q.era).map((q) => q.id), mine = KO_QUESTIONS.map((q) => q.id);
  const ov = document.createElement('div'); ov.className = 'modal-ov ko-result';
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h4>${done ? '다음엔 어떻게 풀까요?' : '다음 문제는 어떻게 고를까요?'}</h4><p class="hint">고른 카테고리가 없어서 여쭤봐요.</p>
    <div class="ko-btns col ko-pickn"><button type="button" class="primary" data-p="era">① 지금 문제의 시대(${esc(Q.era)})에서 계속</button><button type="button" data-p="pick">② 직접 문제를 고를래요</button><button type="button" data-p="mine">③ 내 핸디에 맞는 문제(${my}급 중심)</button><button type="button" data-p="x">그만 풀기</button></div></div>`;
  const go2 = (plan) => { const l = koNextIn(plan); if (!l.length) { toast('풀 수 있는 문제가 없어요. 다른 방식을 골라 보세요.', 'bad'); return; } ov.remove(); koPlan = plan; koGoTo(l[0]); };
  ov.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => {
    const p = b.dataset.p;
    if (p === 'era') return go2({ ids: same, name: Q.era });
    if (p === 'mine') return go2({ ids: mine, name: '핸디 문제' });
    ov.remove(); if (p === 'pick') { koPlan = null; koWrongF = false; koEra = 'all'; koLvF = 0; return go('exam'); }
  }; });
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov); ov.querySelector('[data-p]').focus();
}
// ---- 다른 문제로 (새로고침 ↻): 같은 인물 > 같은 시대 > 비슷한 급수 순서로, 아직 못 맞힌 문제부터 ----
const koShuf = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function koRefresh() {
  const Q = koById(koCur); if (!Q || koMis) return;
  const pickFrom = (pool) => {
    const same = pool.filter((q) => Q.person && q.person === Q.person);
    if (same.length) return koShuf(same)[0];
    const era = pool.filter((q) => q.era === Q.era);
    if (era.length) return koShuf(era)[0];
    if (!pool.length) return null;
    const d = Math.min(...pool.map((q) => Math.abs((q.level || 0) - (Q.level || 0))));
    return koShuf(pool.filter((q) => Math.abs((q.level || 0) - (Q.level || 0)) === d))[0];
  };
  const others = KO_QUESTIONS.filter((q) => q.id !== Q.id);
  const next = pickFrom(others.filter((q) => koState(q.id) !== 'ok')) || pickFrom(others);
  if (next) koGoTo(next);
}
// ---- 미션: 연속으로 N문제 → 점수 → 만점이면 보너스 밤부(문제당 10개), 80점 이상은 칭찬 ----
let koMis = null;   // { n, ids, i, ok, res }
function koMisPick(n) {
  const my = koMyLevel(), open = (q) => koState(q.id) !== 'ok';
  const pool = KO_QUESTIONS.filter((q) => q.level <= my && open(q));   // 내 급수 이상(같거나 더 어려운) 문제
  const hard = koShuf(pool.filter((q) => q.level <= 2)), rest = koShuf(pool.filter((q) => q.level > 2));
  const nh = Math.round(n * 0.6), nr = n - nh;   // 1·2급 60% + 나머지 40%
  const pick = [...hard.slice(0, nh), ...rest.slice(0, nr)];
  if (pick.length < n) pick.push(...koShuf([...hard.slice(nh), ...rest.slice(nr)]).slice(0, n - pick.length));
  if (pick.length < n) pick.push(...koShuf(KO_QUESTIONS.filter((q) => open(q) && !pick.includes(q))).slice(0, n - pick.length));
  return koShuf(pick);
}
function koMisMsg(n) {   // "N문제 정답 맞추면 밤부 ○개…" 를 1초 보여 준 뒤(누르면 바로) 미션 시작
  const ov = document.createElement('div'); ov.className = 'modal-ov ko-result ko-misintro';
  ov.innerHTML = `<div class="modal ko-pot-msg" role="dialog" aria-modal="true"><p><b>${n}문제를 모두 맞추면<br>${BAM.icon} ${BAM.name} ${n * 10}개를<br>추가로 드립니다!</b></p></div>`;
  let gone = false; const go2 = () => { if (gone) return; gone = true; ov.remove(); koMisStart(n); };
  ov.addEventListener('click', go2); document.body.appendChild(ov); setTimeout(go2, 1000);
}
async function koMisStart(n) {
  if (!(await koGate(1))) return;
  const ids = koMisPick(n).map((q) => q.id);
  if (!ids.length) return void toast('미션으로 풀 문제가 없어요. 모두 맞히셨네요! 🎉', 'good');
  koMis = { n: ids.length, ids, i: 0, ok: 0, res: {}, gain: 0 };
  koClock = null;
  koPlan = null; koBack = null; koCtx = 'mission'; koCur = ids[0]; koShowRes = !!koRec(ids[0]).ok; koDrawQuestion();
}
function koMissionBlock(act) {   // 미션 도중에 화면을 벗어나려 할 때 한 번 묻는다. true = 가로챘다(답에 따라 act 실행)
  if (!koMis) return false;
  askConfirm('미션을 아직 다 풀지 않았어요.\n미션을 중단할까요?', { ok: '중단하기', no: '계속 풀기' }).then((yes) => { if (yes) { koMis = null; act(); } });
  return true;
}
window.addEventListener('beforeunload', (e) => { if (koMis) { e.preventDefault(); e.returnValue = ''; } });
function koMisResult(ok, gain, up) {   // 미션 중 문제마다 뜨는 짧은 결과 팝업
  document.querySelectorAll('.ko-result').forEach((e) => e.remove());
  sfx(ok ? 'yes' : 'no');
  const last = koMis.i + 1 >= koMis.n;
  const ov = document.createElement('div'); ov.className = 'modal-ov ko-result';
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${ok ? '<h4 class="good">🎉 정답입니다!</h4>' : `<h4 class="bad">아쉬워요, 오답입니다</h4><p class="muted small">정답은 ${koCirc[koById(koCur).answer]}번이에요. 오답 노트에 보관돼요.</p>`}${gain ? `<p>${BAM.icon} +${gain}</p>` : ''}${up ? `<div class="ko-up">${koAvatar(up, 84)}<div>⬆ 승급!<br><b>${esc(koLvFull(up))}</b></div></div>` : ''}<div class="row ko-btns"><button type="button" class="primary" data-next>${last ? '결과 보기 →' : '다음 문제 →'}</button></div></div>`;
  ov.querySelector('[data-next]').onclick = () => { ov.remove(); koMisNext(); };
  document.body.appendChild(ov); ov.querySelector('[data-next]').focus();
}
function koMisNext() {
  koMis.i++;
  if (koMis.i >= koMis.n) return koMisFinish();
  koCur = koMis.ids[koMis.i]; koShowRes = !!koRec(koCur).ok; koDrawQuestion();
}
function koMisFinish() {
  const m = koMis; koMis = null; koClock = null;
  const score = Math.round((100 * m.ok) / m.n), win = score >= 80, perfect = m.ok === m.n;
  const bonus = perfect ? bamPut(m.n * 10) : 0;   // 문제별 밤부는 평소대로 이미 지급됨. 보너스는 만점일 때만
  koLogExtra('m', 1); if (perfect) { koLogExtra('mp', 1); koLogExtra('bam', bonus); }
  save(); koSync({ kind: 'ko', qid: 'mission' + m.n, ok: perfect, gain: bonus });
  sfx(win ? 'yes' : 'no');
  const ov = document.createElement('div'); ov.className = 'modal-ov ko-result';
  const head = perfect ? '🏆 탁월하십니다!' : win ? '👏 잘 하셨습니다!' : '💪 수고하셨어요!';
  const txt = perfect ? `미션 성공! ${BAM.icon} ${BAM.name} <b>${bonus}개</b>를 보너스로 드렸어요.<br>한 문제도 놓치지 않으셨네요. 정말 멋져요!` : win ? `정답률 80% 이상, 아주 잘 하셨어요!<br>만점이면 ${BAM.name} ${m.n * 10}개 보너스가 있으니 다음엔 만점에 도전해 보세요!` : `틀린 문제는 오답 노트에 있으니, 복습하고 다시 도전해 보세요!<br>만점이면 ${BAM.name} ${m.n * 10}개 보너스를 드려요.`;
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h4 class="${win ? 'good' : ''}">${head}</h4><p class="ko-score"><b>${m.ok} / ${m.n}</b> <span class="muted small">정답 (정답률 ${score}%)</span></p><p class="ko-gain">${BAM.icon} ${BAM.name}: 문제 풀이 <b>${m.gain}개</b>${perfect ? ` + 만점 보너스 <b>${bonus}개</b> = <b>${m.gain + bonus}개</b>` : ' (만점이 아니라 보너스는 없어요)'}</p><p>${txt}</p><div class="row ko-btns"><button type="button" class="primary" data-ok>확인</button></div></div>`;
  ov.querySelector('[data-ok]').onclick = () => { ov.remove(); renderKoHome(); };
  document.body.appendChild(ov); ov.querySelector('[data-ok]').focus();
}
// ---- 한국사 창이 처음 열릴 때의 선택 팝업 (빗살무늬토기 무늬) ----
function koEntryPopup() {
  const ov = document.createElement('div'); ov.className = 'modal-ov ko-entry';
  ov.innerHTML = `<div class="ko-pot" role="dialog" aria-modal="true" aria-label="문제 풀이 방식 선택">
    <button type="button" class="ko-potbtn" data-ko="entry:free">자유롭게 문제 풀기</button>
    <button type="button" class="ko-potbtn" data-ko="entry:5">미션 5문제 풀기</button>
    <button type="button" class="ko-potbtn" data-ko="entry:10">미션 10문제 풀기</button></div>`;
  ov.querySelectorAll('.ko-potbtn').forEach((b) => { b.onclick = () => koClick(b.dataset.ko); });   // 팝업은 body에 붙어 있어 화면 전체 클릭 처리 밖이라 직접 연결
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };   // 바깥을 누르면 닫기
  document.body.appendChild(ov); ov.querySelector('.ko-potbtn').focus();
}

/* 하루 풀이 한도: 기본 20문제 + 밤부로 5문제씩 최대 2번 추가(기본 급수 10·15개, 심화 급수 20·30개) */
const KO_DAILY = 20, KO_EXTRA_N = 5;
const koExtraBought = () => (S.ko && S.ko.extra && Number(S.ko.extra[todayStr()])) || 0;
const koDayLimit = () => KO_DAILY + KO_EXTRA_N * koExtraBought();
const koDoneToday = () => ((S.ko && S.ko.days && S.ko.days[todayStr()]) || {}).n || 0;
const koExtraPrice = () => { const base = koMyLevel() >= 4 ? 10 : 20; return koExtraBought() === 0 ? base : Math.round(base * 1.5); };
async function koGate(n = 1) {   // 한도에 걸리면 추가 구매를 묻는다. 계속해도 되면 true
  if (koDoneToday() + n - 1 < koDayLimit()) return true;
  const ex = koExtraBought(); S.ko = S.ko || { q: {} }; S.ko.extra = S.ko.extra || {};
  if (ex >= 2) { await askConfirm(`오늘은 ${koDayLimit()}문제를 모두 풀었어요 🎉\n하루 최대 ${KO_DAILY + 2 * KO_EXTRA_N}문제까지예요. 내일 이어서 풀어요!\n(풀이 노트·학습 탭은 언제든 볼 수 있어요)`, { ok: '확인', no: '닫기' }); return false; }
  const price = koExtraPrice(), msg = `오늘 ${koDayLimit()}문제를 풀었어요 🎉\n${BAM.icon} ${BAM.name} ${price}개로 ${KO_EXTRA_N}문제를 더 풀 수 있어요. (하루 2번까지, 오늘 ${2 - ex}번 남음 · 지금 ${B().bal}개)`;
  if (B().bal < price) { await askConfirm(msg + `\n${BAM.name}가 모자라요. 내일 이어서 풀어요!`, { ok: '확인', no: '닫기' }); return false; }
  const yes = await askConfirm(msg, { ok: `${price}${BAM.name}로 추가`, no: '내일 할게요' });
  if (yes && bamSpend(price, 'kex')) { S.ko.extra[todayStr()] = ex + 1; save(); toast(`${KO_EXTRA_N}문제 추가! 🎋`, 'good'); return true; }
  return false;
}
function koPick(i, passed) {
  if (!passed && !koMis && !(koRec(koCur).ok) && koDoneToday() >= koDayLimit()) { koGate().then((ok) => { if (ok) koPick(i, true); }); return; }
  const Q = koById(koCur), r = koRec(Q.id); if (r.ok) return;
  const first = r.tries === 0, lvBefore = koMyLevel();
  r.pick = i; r.tries++; r.ok = i === Q.answer;
  if (first) { r.firstOk = r.ok; r.ht = Date.now(); }   // 처음 시도에서 맞혔는지: 이 문제에서 받을 수 있는 밤부의 상한이 여기서 정해진다(맞히면 5개, 틀리면 3개)
  const secs = koQT && koQT.id === Q.id ? (Date.now() - koQT.t0) / 1000 : null; koQT = null;
  const lim = koLimit(Q), over = !koMis && secs != null && secs > lim;   // 자유 풀이에서 제한 시간을 넘김
  r.over = over;
  if (first) r.hs = koHdScore(Q, r, lvBefore);   // 핸디 점수(처음 푼 때만)
  let g = 0;
  if (over) { /* 시간 초과: 이 시도의 밤부는 없음 */ }
  else if (first) { const P = koPts(Q); g += bamOnce('ko:' + Q.id + ':try', P.tryPts); if (r.ok) g += bamOnce('ko:' + Q.id + ':ok', P.okPts - P.tryPts); }
  else if (r.ok && r.firstOk === false) g += bamOnce('ko:' + Q.id + ':retry', koPts(Q).retryPts);   // 오답 노트에서 다시 풀어 맞힘
  koLog(Q, r.ok, first, g, secs, secs != null && secs > lim);
  if (koMis) { koMis.res[Q.id] = r.ok; if (r.ok) koMis.ok++; koMis.gain += g; }
  if (koClock && koClock.mode === 'q' && !koClock.frozen) koClock.frozen = Date.now();   // 답을 고르면 그 문제의 시계는 멈춘다
  koShowRes = true; save(); koDrawQuestion();
  if (g) { const el = document.getElementById('ko-bam'); if (el) el.insertAdjacentHTML('afterend', `<span class="bam-gain">+${g}</span>`); }
  const lvAfter = koMyLevel();
  if (koMis) koMisResult(r.ok, g, lvAfter < lvBefore ? lvAfter : null);
  else koResultPopup(r.ok, r, g, lvAfter < lvBefore ? lvAfter : null, Q.id);
  if (over) toast(`⏱ 제한 시간(${koFmt(lim)})을 넘겨 이번 풀이는 ${BAM.name}가 지급되지 않았어요`, 'warn');
  if (r.ok && first) koQsReport(Q, secs);
  koSync({ kind: 'ko', qid: Q.id, ok: r.ok, gain: g });
}
async function koHint() {   // 힌트: 문제마다 처음 한 번 밤부를 쓴다(기본 1개·심화 2개). 한 번 연 힌트는 다시 볼 때 공짜
  const hb = document.getElementById('ko-hintbox'); if (!hb) return;
  const Q = koById(koCur), r = koRec(Q.id), cost = koPts(Q).hintCost;
  if (r.hint) { hb.hidden = !hb.hidden; return; }
  const have = B().bal;
  if (have < cost) return void await askConfirm(`힌트를 보려면 ${BAM.name} ${cost}개가 필요해요.\n지금은 ${have}개예요. 문제를 풀면 ${BAM.name}를 받을 수 있어요.`, { ok: '확인', no: '닫기' });
  const ok = await askConfirm(`힌트를 보면 ${BAM.name} ${cost}개가 사용됩니다.\n(지금 ${have}개 보유 → ${have - cost}개)\n\n보시겠어요?`, { ok: '보기', no: '취소' });
  if (!ok || !bamSpend(cost, 'khint')) return;
  r.hint = true; koLogExtra('hint', 1); save(); hb.hidden = false;
  const el = document.getElementById('ko-bam'); if (el) el.textContent = BAM.icon + ' ' + B().bal;
}
function koShowExplain(Q, fresh) {
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal ko-modal" role="dialog" aria-modal="true"><h4 class="ko-gung">代替不可 Sean 先生의 名文解說</h4>
    <p class="ko-exp"></p><p class="ko-exp"></p>
    <p class="hint small">※ 시범용 해설입니다. 지금은 Claude가 간략히 작성했고, 나중에 Sean 선생이 직접 쓴 해설로 바뀝니다.${fresh ? '' : ' (이미 열어 본 해설이라 밤부가 들지 않았어요)'}</p>
    <div class="row"><button type="button" class="primary" data-ok>닫기</button></div></div>`;
  const ps = ov.querySelectorAll('.ko-exp'); Q.explain.forEach((t, i) => { if (ps[i]) ps[i].textContent = t; });
  ov.querySelector('[data-ok]').onclick = () => ov.remove();
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov); ov.querySelector('[data-ok]').focus();
}
async function koExplain() {
  const Q = koById(koCur), r = koRec(Q.id);
  if (!r.tries) return void toast('명문해설은 답을 고른 뒤에 볼 수 있어요', 'warn');
  if (r.unlocked) return koShowExplain(Q, false);
  const have = B().bal;
  if (have < KO_PTS.explainCost) {
    return void await askConfirm(`명문해설을 보려면 ${BAM.name} ${KO_PTS.explainCost}개가 필요해요.\n지금은 ${have}개예요. 문제를 풀면 ${BAM.name}를 받을 수 있어요.`, { ok: '확인', no: '닫기' });
  }
  const ok = await askConfirm(`Sean 선생의 명문해설을 보면 ${BAM.name} ${KO_PTS.explainCost}개가 사용됩니다.\n(지금 ${have}개 보유 → ${have - KO_PTS.explainCost}개)\n\n보시겠어요?`, { ok: `${BAM.name} ${KO_PTS.explainCost}개 사용`, no: '취소' });
  if (!ok || !bamSpend(KO_PTS.explainCost)) return;
  r.unlocked = true; save();
  koSync({ kind: 'koexp', qid: Q.id, spent: KO_PTS.explainCost });
  const el = document.getElementById('ko-bam'); if (el) el.textContent = `${BAM.icon} ${B().bal}`;
  koShowExplain(Q, true);
}

// 서버에 백업된 한국사 기록(S.ko.q)을 이 기기 기록과 합친다(문제별로 더 많이 푼·맞힌·해설 연 쪽을 살림). 바뀐 게 있으면 true
function koMerge(remote) {
  if (!remote || typeof remote !== 'object') return false;
  S.ko = S.ko || { q: {} }; S.ko.q = S.ko.q || {};
  let changed = false;
  Object.entries(remote).forEach(([id, r]) => {
    if (!koById(id) || !r) return;
    const m = S.ko.q[id];
    if (!m) { S.ko.q[id] = { pick: r.pick ?? null, ok: !!r.ok, firstOk: r.firstOk, tries: r.tries || 0, unlocked: !!r.unlocked, ...(r.ht ? { ht: r.ht, hs: r.hs, hint: r.hint, over: r.over } : {}) }; changed = true; return; }
    const n = { pick: (r.tries || 0) > (m.tries || 0) ? r.pick : m.pick, ok: !!(m.ok || r.ok), firstOk: m.firstOk || r.firstOk, tries: Math.max(m.tries || 0, r.tries || 0), unlocked: !!(m.unlocked || r.unlocked), ...(m.ht ? { ht: m.ht, hs: m.hs } : r.ht ? { ht: r.ht, hs: r.hs } : {}), ...(m.hint ? { hint: m.hint } : {}), ...(m.over != null ? { over: m.over } : {}) };
    if (n.ok !== !!m.ok || n.tries !== (m.tries || 0) || n.unlocked !== !!m.unlocked || n.firstOk !== m.firstOk || n.ht !== m.ht) { S.ko.q[id] = n; changed = true; }
  });
  return changed;
}

/* ---------- 풀이 시간 ----------
   한능검: 심화(1~3급) 80분·50문항 = 문항당 96초, 기본(4~6급) 70분·50문항 = 문항당 84초.
   급수별로 난이도 차이를 두어 제한 시간을 정한다(초). 자유 풀이는 문제 하나마다, 미션은 미션 전체(문제별 제한 시간의 합)가 제한 시간.
   시간이 지나도 자유 풀이는 계속 풀 수 있다(막대만 빨갛게). 미션은 시간이 다 되면 끝나고, 풀지 못한 문제는 틀린 것으로 센다. */
const KO_TIME = { 6: 75, 5: 85, 4: 95, 3: 90, 2: 100, 1: 110 };
const koLimit = (Q) => {   // 급수별 기본 시간 + 등급 보정: 기본 사용자가 심화 문제 +10초, 심화 사용자가 기본 문제 −10초
  let t = KO_TIME[Q.level] || 90; const me = koMyLevel();
  if (me >= 4 && Q.level <= 3) t += 10; else if (me <= 3 && Q.level >= 4) t -= 10;
  return t;
};
let koQT = null;   // 지금 풀고 있는 문제의 시작 시각(재도전마다 새로 시작)
let koClock = null, koClockTimer = 0;
const koFmt = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const koNoClock = () => !!(koBack && koBack.v !== 'home' && !koPlan);   // 목록·학습 탭에서 연 복습 화면에서만 시계를 숨긴다(자유 풀이·미션에서는 보인다)
function koClockHtml(Q, done) {
  if (!done && !koNoClock() && (!koQT || koQT.id !== Q.id)) koQT = { id: Q.id, t0: Date.now() };
  if (koNoClock()) return '';
  if (koMis) {
    if (!koClock || koClock.mode !== 'm') koClock = { mode: 'm', t0: Date.now(), limit: koMis.ids.reduce((a, id) => a + koLimit(koById(id)), 0) };
  } else if (done) {   // 풀고 난 화면: 멈춘 시간을 보여 준다
    if (!koClock || koClock.id !== Q.id || !koClock.frozen) return '';
  } else if (!koClock || koClock.mode !== 'q' || koClock.id !== Q.id || koClock.frozen) koClock = { mode: 'q', id: Q.id, t0: Date.now(), limit: koLimit(Q) };
  return `<div class="ko-clock" id="ko-clk"><i id="ko-clk-i"></i><span id="ko-clk-t"></span></div>${koMis || !done ? '' : ''}<div class="ko-qs" id="ko-qs" data-q="${Q.id}"></div>`;
}
function koClockPaint() {
  const el = document.getElementById('ko-clk'); if (!el || !koClock) { clearInterval(koClockTimer); return; }
  const now = koClock.frozen || Date.now(), el_s = (now - koClock.t0) / 1000, lim = koClock.limit, over = el_s > lim;
  document.getElementById('ko-clk-i').style.width = Math.min(100, (el_s / lim) * 100) + '%';
  el.classList.toggle('over', over); el.classList.toggle('warn', !over && el_s > lim * 0.8);
  document.getElementById('ko-clk-t').textContent = `⏱ ${koFmt(el_s)} / ${koFmt(lim)}${koClock.mode === 'm' ? ' (미션 전체)' : ''}${over ? ' · 시간 초과' : ''}`;
  if (over && koClock.mode === 'm' && koMis) { clearInterval(koClockTimer); koMisTimeout(); }
}
function koClockStart() { koQsLoad();
  clearInterval(koClockTimer); if (!document.getElementById('ko-clk')) return; koClockPaint(); koClockTimer = setInterval(koClockPaint, 250); }
function koMisTimeout() {   // 미션 제한 시간 종료: 남은 문제는 틀린 것으로 하고 결과를 보여 준다
  if (!koMis) return;
  document.querySelectorAll('.ko-result').forEach((e) => e.remove());
  toast('⏱ 미션 시간이 끝났어요', 'warn'); koMisFinish();
}

// ---- 같은 수준(기본/심화) 사용자들의 이 문제 정답 풀이 시간: 평균·최고(가장 빠른 시간) ----
// Firestore qstats/{문제id} = { b_n, b_sum, b_min, a_n, a_sum, a_min } (b=기본 4~6급 사용자, a=심화 1~3급 사용자)
const koQsCache = {};
const koTier = () => (koMyLevel() >= 4 ? 'b' : 'a');
function koQsPaint(qid) {
  const el = document.getElementById('ko-qs'); if (!el || el.dataset.q !== qid) return;
  const d = koQsCache[qid], t = koTier(), tn = t === 'b' ? '기본' : '심화';
  if (d === undefined) { el.textContent = ''; return; }
  const n = d ? d[t + '_n'] || 0 : 0;
  el.innerHTML = n ? `👥 ${tn} 수준 ${n}명 정답 · 평균 <b>${Math.round(d[t + '_sum'] / n)}초</b> · 최고 <b>${d[t + '_min']}초</b>` : `👥 ${tn} 수준 정답 기록이 아직 없어요 — 내가 첫 기록!`;
}
async function koQsLoad() {
  const el = document.getElementById('ko-qs'); if (!el) return; const qid = el.dataset.q;
  if (typeof CLOUD === 'undefined' || !CLOUD.user || !CLOUD.db) return;
  if (koQsCache[qid] === undefined) {
    try { const snap = await CLOUD.db.doc('qstats/' + qid).get(); koQsCache[qid] = snap.exists ? snap.data() : null; } catch (e) { return; }
  }
  koQsPaint(qid);
}
async function koQsReport(Q, secs) {   // 첫 시도에 맞힌 문제의 풀이 시간을 한 번만 올린다
  if (typeof CLOUD === 'undefined' || !CLOUD.user || !CLOUD.db || secs == null) return;
  const r = koRec(Q.id); if (r.qs) return;
  const t = koTier(), v = Math.max(1, Math.min(600, Math.round(secs))), ref = CLOUD.db.doc('qstats/' + Q.id);
  try {
    await CLOUD.db.runTransaction(async (tx) => {
      const sn = await tx.get(ref), d = sn.exists ? sn.data() : {};
      const n = (d[t + '_n'] || 0) + 1, sum = (d[t + '_sum'] || 0) + v, mn = Math.min(d[t + '_min'] || 9999, v);
      const nd = { ...d, [t + '_n']: n, [t + '_sum']: sum, [t + '_min']: mn };
      koQsCache[Q.id] = nd; tx.set(ref, nd);
    });
    r.qs = 1; save();
  } catch (e) { delete koQsCache[Q.id]; }
}

// 문제 화면이면(홈이 아니라 시작하기·목록·미션으로 연 경우) 맨 위 메뉴를 숨겨 문제만 보이게 한다
new MutationObserver(() => { document.body.classList.toggle('ko-qpage', !!(app.querySelector('.ko-q') && (koBack || koMis))); }).observe(app, { childList: true });
