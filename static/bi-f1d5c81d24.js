/* 「매일 성경」 데이터 — src/bible/make_bible.py 가 만든다. 직접 고치지 말 것.
   BI_PLAN[i] = [첫 책, 첫 장, 끝 책, 끝 장, 장 수, 절 수, 글자 수]  (i+1 일차, 본문은 bible/dNNN.json) */
const BI_BOOKS = ["창세기", "출애굽기", "레위기", "민수기", "신명기", "여호수아", "사사기", "룻기", "사무엘상", "사무엘하", "열왕기상", "열왕기하", "역대상", "역대하", "에스라", "느헤미야", "에스더", "욥기", "시편", "잠언", "전도서", "아가", "이사야", "예레미야", "예레미야애가", "에스겔", "다니엘", "호세아", "요엘", "아모스", "오바댜", "요나", "미가", "나훔", "하박국", "스바냐", "학개", "스가랴", "말라기", "마태복음", "마가복음", "누가복음", "요한복음", "사도행전", "로마서", "고린도전서", "고린도후서", "갈라디아서", "에베소서", "빌립보서", "골로새서", "데살로니가전서", "데살로니가후서", "디모데전서", "디모데후서", "디도서", "빌레몬서", "히브리서", "야고보서", "베드로전서", "베드로후서", "요한일서", "요한이서", "요한삼서", "유다서", "요한계시록"];
const BI_ABBR = ["창", "출", "레", "민", "신", "수", "삿", "룻", "삼상", "삼하", "왕상", "왕하", "대상", "대하", "스", "느", "에", "욥", "시", "잠", "전", "아", "사", "렘", "애", "겔", "단", "호", "욜", "암", "옵", "욘", "미", "나", "합", "습", "학", "슥", "말", "마", "막", "눅", "요", "행", "롬", "고전", "고후", "갈", "엡", "빌", "골", "살전", "살후", "딤전", "딤후", "딛", "몬", "히", "약", "벧전", "벧후", "요일", "요이", "요삼", "유", "계"];
const BI_CHAPS = [50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4, 28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22];
const BI_SECTIONS = [["모세오경", 1, 5, "📜"], ["역사서", 6, 17, "🏛️"], ["시가서", 18, 22, "🎵"], ["대선지서", 23, 27, "🔥"], ["소선지서", 28, 39, "📯"], ["복음서와 사도행전", 40, 44, "✝️"], ["바울서신", 45, 57, "✉️"], ["공동서신", 58, 65, "📨"], ["요한계시록", 66, 66, "👑"]];
const BI_PLAN = [[1,1,1,4,4,106,5716],[1,5,1,9,5,129,5359],[1,10,1,14,5,126,5549],[1,15,1,18,4,97,5456],[1,19,1,21,3,90,5071],[1,22,1,24,3,111,6483],[1,25,1,27,3,115,6343],[1,28,1,30,3,100,5607],[1,31,1,32,2,87,5250],[1,33,1,36,4,123,6276],[1,37,1,40,4,112,6215],[1,41,1,42,2,95,5140],[1,43,1,45,3,96,5847],[1,46,1,48,3,87,5128],[1,49,2,2,4,106,5610],[2,3,2,6,4,106,6555],[2,7,2,9,3,92,5538],[2,10,2,12,3,90,5413],[2,13,2,15,3,80,5075],[2,16,2,18,3,79,4949],[2,19,2,22,4,118,6218],[2,23,2,26,4,128,5955],[2,27,2,29,3,110,5586],[2,30,2,33,4,114,6424],[2,34,2,36,3,108,5584],[2,37,2,40,4,141,6148],[3,1,3,5,5,104,5850],[3,6,3,8,3,104,5422],[3,9,3,12,4,99,5280],[3,13,3,14,2,116,6099],[3,15,3,18,4,113,6110],[3,19,3,21,3,88,4809],[3,22,3,24,3,100,5305],[3,25,3,26,2,101,5663],[3,27,4,2,3,122,5515],[4,3,4,5,3,131,6580],[4,6,4,7,2,116,5658],[4,8,4,11,4,120,6861],[4,12,4,14,3,94,4877],[4,15,4,17,3,104,5753],[4,18,4,20,3,83,5393],[4,21,4,23,3,106,6392],[4,24,4,26,3,108,5499],[4,27,4,30,4,110,5685],[4,31,4,32,2,96,4703],[4,33,4,36,4,132,5684],[5,1,5,2,2,83,5201],[5,3,5,4,2,78,5380],[5,5,5,8,4,104,6734],[5,9,5,11,3,83,5468],[5,12,5,14,3,79,4901],[5,15,5,18,4,87,5637],[5,19,5,22,4,94,5973],[5,23,5,26,4,85,5580],[5,27,5,28,2,94,5694],[5,29,5,31,3,79,5613],[5,32,5,34,3,93,5369],[6,1,6,4,4,83,5483],[6,5,6,7,3,68,5012],[6,8,6,9,2,62,4143],[6,10,6,12,3,90,5508],[6,13,6,16,4,121,5656],[6,17,6,20,4,106,5683],[6,21,6,23,3,95,6249],[6,24,7,2,3,92,6194],[7,3,7,5,3,86,5412],[7,6,7,7,2,65,5005],[7,8,7,9,2,92,5860],[7,10,7,12,3,73,4872],[7,13,7,15,3,65,4837],[7,16,7,18,3,75,5492],[7,19,7,20,2,78,5173],[7,21,8,3,4,88,6053],[8,4,9,2,3,86,5792],[9,3,9,6,4,76,5307],[9,7,9,9,3,66,4450],[9,10,9,13,4,90,6247],[9,14,9,15,2,87,6057],[9,16,9,17,2,81,5267],[9,18,9,20,3,96,6412],[9,21,9,24,4,89,6222],[9,25,9,27,3,81,5986],[9,28,9,31,4,79,5474],[10,1,10,3,3,98,6312],[10,4,10,7,4,89,5776],[10,8,10,11,4,77,4904],[10,12,10,13,2,70,4658],[10,14,10,15,2,70,4879],[10,16,10,18,3,85,6279],[10,19,10,20,2,69,5217],[10,21,10,23,3,112,5910],[10,24,11,1,2,78,5245],[11,2,11,4,3,108,6888],[11,5,11,7,3,107,6058],[11,8,11,8,1,66,4677],[11,9,11,11,3,100,6385],[11,12,11,13,2,67,4751],[11,14,11,16,3,99,6237],[11,17,11,18,2,70,4573],[11,19,11,20,2,64,4914],[11,21,11,22,2,82,5444],[12,1,12,3,3,70,5174],[12,4,12,5,2,71,5224],[12,6,12,8,3,82,6098],[12,9,12,10,2,73,5296],[12,11,12,13,3,67,4379],[12,14,12,16,3,87,5343],[12,17,12,18,2,78,5417],[12,19,12,21,3,84,5421],[12,22,12,24,3,77,5561],[12,25,13,2,3,139,5597],[13,3,13,5,3,93,4422],[13,6,13,8,3,161,6422],[13,9,13,11,3,105,5235],[13,12,13,15,4,100,5554],[13,16,13,19,4,106,6054],[13,20,13,23,4,89,5369],[13,24,13,27,4,128,5890],[13,28,14,2,4,86,6286],[14,3,14,6,4,95,6130],[14,7,14,10,4,90,5878],[14,11,14,15,5,95,5858],[14,16,14,19,4,78,5236],[14,20,14,22,3,69,4987],[14,23,14,25,3,76,5539],[14,26,14,29,4,95,6110],[14,30,14,32,3,81,5904],[14,33,14,35,3,85,6053],[14,36,15,3,4,117,5367],[15,4,15,7,4,91,6181],[15,8,15,10,3,95,5744],[16,1,16,4,4,86,5856],[16,5,16,7,3,111,5057],[16,8,16,9,2,56,4507],[16,10,16,12,3,122,5726],[16,13,17,2,3,76,5237],[17,3,17,7,5,70,4851],[17,8,18,2,5,87,5704],[18,3,18,8,6,147,5932],[18,9,18,14,6,152,6061],[18,15,18,20,6,152,5806],[18,21,18,27,7,149,5677],[18,28,18,32,5,146,5787],[18,33,18,37,5,143,5731],[18,38,18,42,5,146,5632],[19,1,19,11,11,127,5473],[19,12,19,20,9,125,5615],[19,21,19,29,9,128,5510],[19,30,19,35,6,119,5219],[19,36,19,42,7,128,5727],[19,43,19,50,8,125,5283],[19,51,19,59,9,116,5450],[19,60,19,68,9,128,5758],[19,69,19,74,6,135,5773],[19,75,19,79,5,127,5174],[19,80,19,88,9,128,5315],[19,89,19,95,7,139,5645],[19,96,19,104,9,141,5749],[19,105,19,108,4,149,5412],[19,109,19,118,10,143,5365],[19,119,19,119,1,176,6422],[19,120,19,136,17,148,5533],[19,137,19,145,9,119,5416],[19,146,20,3,8,149,5406],[20,4,20,8,5,148,5423],[20,9,20,13,5,134,5263],[20,14,20,17,4,129,5280],[20,18,20,22,5,143,5774],[20,23,20,27,5,152,6055],[20,28,21,1,5,137,5689],[21,2,21,6,5,96,5519],[21,7,21,12,6,108,5978],[22,1,22,7,7,104,5336],[22,8,23,4,5,99,5540],[23,5,23,8,4,90,5614],[23,9,23,13,5,99,5899],[23,14,23,19,6,101,6440],[23,20,23,25,6,101,6079],[23,26,23,29,4,87,5714],[23,30,23,33,4,86,5684],[23,34,23,37,4,87,5846],[23,38,23,41,4,90,5768],[23,42,23,44,3,81,5379],[23,45,23,48,4,75,5394],[23,49,23,52,4,75,5749],[23,53,23,57,5,75,5348],[23,58,23,62,5,80,5954],[23,63,23,66,4,80,5967],[24,1,24,3,3,81,5732],[24,4,24,6,3,92,6064],[24,7,24,9,3,82,5690],[24,10,24,13,4,92,6160],[24,14,24,16,3,64,4896],[24,17,24,20,4,83,5943],[24,21,24,23,3,84,6024],[24,24,24,26,3,72,4921],[24,27,24,29,3,71,5162],[24,30,24,31,2,64,4591],[24,32,24,34,3,92,6578],[24,35,24,37,3,72,5031],[24,38,24,41,4,80,5998],[24,42,24,44,3,65,5288],[24,45,24,48,4,87,5376],[24,49,24,50,2,85,6022],[24,51,24,52,2,98,5962],[25,1,25,3,3,110,5634],[25,4,26,3,5,109,5989],[26,4,26,7,4,75,4848],[26,8,26,11,4,76,4947],[26,12,26,15,4,82,5575],[26,16,26,17,2,87,5584],[26,18,26,20,3,95,6460],[26,21,26,23,3,112,6703],[26,24,26,27,4,101,6267],[26,28,26,31,4,91,6204],[26,32,26,33,2,65,4898],[26,34,26,36,3,84,5612],[26,37,26,39,3,80,5463],[26,40,26,42,3,95,5390],[26,43,26,45,3,83,5702],[26,46,26,48,3,82,5324],[27,1,27,2,2,70,4666],[27,3,27,4,2,67,5313],[27,5,27,7,3,87,6415],[27,8,27,10,3,75,5538],[27,11,28,1,3,69,4915],[28,2,28,7,6,89,5454],[28,8,28,13,6,88,5631],[28,14,29,3,4,82,5212],[30,1,30,5,5,86,5464],[30,6,31,1,5,81,5660],[32,1,33,3,7,89,5772],[33,4,34,1,5,79,5359],[34,2,35,3,5,88,5542],[36,1,37,2,5,91,6264],[38,1,38,7,7,98,5967],[38,8,38,13,6,92,6335],[38,14,39,4,5,76,6074],[40,1,40,4,4,90,4475],[40,5,40,6,2,82,4356],[40,7,40,9,3,101,5022],[40,10,40,12,3,122,6171],[40,13,40,15,3,133,6025],[40,16,40,18,3,90,4714],[40,19,40,21,3,110,5731],[40,22,40,24,3,136,6172],[40,25,40,26,2,121,6079],[40,27,41,1,3,131,5998],[41,2,41,4,3,104,4919],[41,5,41,6,2,99,4735],[41,7,41,9,3,125,6308],[41,10,41,12,3,129,6813],[41,13,41,14,2,109,5408],[41,15,42,1,3,147,6316],[42,2,42,4,3,134,6507],[42,5,42,6,2,88,4758],[42,7,42,8,2,106,5779],[42,9,42,10,2,104,5530],[42,11,42,12,2,113,5996],[42,13,42,15,3,102,5300],[42,16,42,18,3,111,5606],[42,19,42,21,3,133,6059],[42,22,42,23,2,127,5614],[42,24,43,1,2,104,4793],[43,2,43,4,3,115,5503],[43,5,43,6,2,118,5803],[43,7,43,8,2,112,5700],[43,9,43,11,3,140,6703],[43,12,43,14,3,119,6477],[43,15,43,17,3,86,5091],[43,18,43,20,3,113,6387],[43,21,44,2,3,98,5496],[44,3,44,5,3,105,5376],[44,6,44,8,3,115,5799],[44,9,44,11,3,121,5996],[44,12,44,14,3,105,5451],[44,15,44,17,3,115,6083],[44,18,44,20,3,107,5650],[44,21,44,23,3,105,5858],[44,24,44,26,3,86,4914],[44,27,45,1,3,107,5665],[45,2,45,5,4,106,5673],[45,6,45,8,3,87,4893],[45,9,45,12,4,111,5967],[45,13,45,16,4,97,5432],[46,1,46,5,5,104,5962],[46,6,46,9,4,100,5874],[46,10,46,13,4,111,5455],[46,14,46,15,2,98,5066],[46,16,47,4,5,101,5553],[47,5,47,9,5,94,5724],[47,10,47,13,4,85,5312],[48,1,48,4,4,105,5806],[48,5,49,3,5,110,5460],[49,4,50,1,4,119,5607],[50,2,51,1,4,103,5511],[51,2,52,2,5,96,5270],[52,3,53,3,6,106,5378],[54,1,54,6,6,113,5847],[55,1,56,2,6,114,6002],[56,3,58,4,6,107,5858],[58,5,58,9,5,103,5753],[58,10,58,12,3,108,5792],[58,13,59,4,5,113,5845],[59,5,60,3,4,92,5363],[60,4,62,1,6,104,6201],[62,2,62,5,4,95,5764],[63,1,66,2,5,102,6173],[66,3,66,8,6,94,5949],[66,9,66,13,5,86,5290],[66,14,66,18,5,91,6012],[66,19,66,22,4,84,5155]];

/* ============ 매일 성경 (bi) ============
   1년 1독: 성경 순서, 주 6일 × 52주 = 312일, 일요일은 쉼. 본문은 개역한글판(1961, 대한성서공회). 저작재산권은 2011-12-31 소멸(대한성서공회 안내), 성명 표시·본문 그대로 유지는 지킨다.
   화면: 홈(진척·오늘 읽을 말씀) / 읽기표(묶음별 일차 지도) / 기록(인상 구절) / 분석 / 내 정보
   데이터: bi-data.js(BI_BOOKS·BI_ABBR·BI_SECTIONS·BI_PLAN), 일차 본문은 bible/dNNN.json 을 열 때 받는다.
   기록: S.bi = { done: { 일차: 'YYYY-MM-DD' }, fs: 글자 크기 단계 }  →  서버 private/{uid}.state.biread, events(kind: bi) */
const BI_DAYS = 312;
const BI_NAV = [['home', '홈'], ['roadmap', '읽기표'], ['birec', '기록'], ['analysis', '분석'], ['share', '모임방'], ['cloud', '내 정보']];
// 성경 페이지(bible.html)에는 한국사 코드(ko.js 의 koNav)가 없어 아래 메뉴를 여기서 바꾼다(2027-01-01 묶음 분리)
let biNavOn = false;
function biNav() {
  const nav = document.querySelector('nav'); if (!nav || curSubject() !== 'bi') return;
  nav.classList.add('ko6');
  if (biNavOn) return;
  biNavOn = true;
  nav.innerHTML = BI_NAV.map(([v, t], i) => `<button data-view="${v}"${i === 0 ? ' class="on"' : ''}>${t}</button>`).join('');
}
const BI_CPM = 350;   // 눈으로 읽는 속도(1분에 글자 수) — 읽는 시간 어림용
const biS = () => (S.bi = S.bi || { done: {} }, S.bi.done = S.bi.done || {}, S.bi);
const biIsDone = (n) => !!biS().done[n];
const biSecs = () => { const s = biS(); return (s.secs = s.secs || {}); };   // 일차별 읽은 시간(초)
const biFmt = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
const biFmtK = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${Math.max(1, m)}분`; };
// 읽는 시간 막대: 일차 화면을 열면 위에 나타나 흐르고, 화면이 가려지면(다른 앱·화면 꺼짐) 멈춘다. 읽기 확인을 누르면 그 시간이 저장된다.
let biTm = null;   // { n, ms, t0 } — ms: 쌓인 시간, t0: 지금 흐르는 구간의 시작(멈춰 있으면 0)
const biElapsed = () => biTm ? (biTm.ms + (biTm.t0 ? Date.now() - biTm.t0 : 0)) / 1000 : 0;
// 읽던 곳: S.bi.pos[일차] = { b, c, v, ms, t } — 화면 맨 위에 보이는 절과 그때까지 읽은 시간. 다시 열면 거기서부터 이어 읽는다(서버 state.bipos).
const biPos = () => { const s = biS(); return (s.pos = s.pos || {}); };
function biTopVerse() {
  const ps = document.querySelectorAll('#bi-text p[data-v]'), top = 100;   // 위쪽 시간 막대 아래, 앞 절의 끝 한 줄 조각은 건너뛴다
  for (const p of ps) if (p.getBoundingClientRect().bottom > top) return p;
  return null;
}
function biPosSave(push) {
  if (!biTm || biTm.n !== biDayN || !document.getElementById('bi-text') || biIsDone(biTm.n)) return;
  const old = biPos()[biTm.n], ms = Math.round(biElapsed() * 1000);
  if (old && old.mark) biPos()[biTm.n] = { ...old, ms, t: Date.now() };   // 내가 꽂은 책갈피는 그대로 두고 시간만
  else { const p = biTopVerse(); if (!p) return; biPos()[biTm.n] = { b: +p.dataset.b, c: +p.dataset.c, v: +p.dataset.v, ms, t: Date.now() }; }
  save(); if (push && typeof cloudSync === 'function') cloudSync(null);
}
// 책갈피: 절을 한 번 누르면 옆에 「🔖 여기까지 읽음」 → 누르면 그 절 아래에 책갈피 띠. 띠를 누르면 뺄 수 있다.
const biWhere = (ps) => `${BI_BOOKS[ps.b - 1]} ${ps.c}:${ps.v}`;
function biRibbonDraw() {
  document.querySelectorAll('#bi-text .bi-ribbon').forEach((e) => e.remove());
  const ps = biPos()[biDayN]; if (!ps || !ps.mark) return null;
  const p = document.querySelector(`#bi-text p[data-b="${ps.b}"][data-c="${ps.c}"][data-v="${ps.v}"]`); if (!p) return null;
  p.insertAdjacentHTML('afterend', `<div class="bi-ribbon" data-bi="bmkoff"><span>🔖 ${esc(biWhere(ps))}까지 읽었어요</span><small>빼기 ✕</small></div>`);
  return p;
}
function biBookmark(p) {
  const n = biDayN; if (!n || biIsDone(n)) return;
  biPos()[n] = { b: +p.dataset.b, c: +p.dataset.c, v: +p.dataset.v, ms: Math.round(biElapsed() * 1000), t: Date.now(), mark: true };
  save(); if (typeof cloudSync === 'function') cloudSync(null);
  biRibbonDraw();
  if (typeof toast === 'function') toast(`🔖 ${biWhere(biPos()[n])}에 책갈피를 꽂았어요`);
}
// 책갈피 고르기는 ⏸(멈춤)을 누른 동안에만: 「책갈피 할 곳을 터치하세요!」 1초 → 절을 누르면 책갈피. 평소에는 절을 눌러도 아무 일 없다.
let biBmMode = false;
function biBmModeSet(on) {
  biBmMode = !!on; document.body.classList.toggle('bi-bmmode', biBmMode);
  if (on) {
    document.querySelectorAll('.bi-bmtip').forEach((e) => e.remove());
    const tip = document.createElement('div'); tip.className = 'bi-bmtip'; tip.textContent = '책갈피 할 곳을 터치하세요!';
    document.body.appendChild(tip); setTimeout(() => tip.remove(), 1000);
  }
}
app.addEventListener('click', (e) => {
  if (curSubject() !== 'bi' || !document.getElementById('bi-text')) return;
  if (e.target.closest('[data-bi="bmkoff"]')) {
    const ps = biPos()[biDayN]; if (ps) { delete ps.mark; ps.t = Date.now(); save(); if (typeof cloudSync === 'function') cloudSync(null); }
    biRibbonDraw(); if (typeof toast === 'function') toast('책갈피를 뺐어요'); return;
  }
  if (!biBmMode) return;
  const p = e.target.closest('#bi-text p[data-v]');
  const sel = window.getSelection();
  if (!p || biIsDone(biDayN) || (sel && !sel.isCollapsed)) return;   // 범위를 고르는 중이면 메모가 먼저
  biBmModeSet(false); biBookmark(p); biPauseSheet(biDayN);
});
function biMergePos(remote) {
  if (!remote || typeof remote !== 'object') return false;
  const d = biPos(); let ch = false;
  for (const [k, v] of Object.entries(remote)) if (v && !biIsDone(+k) && (!d[k] || (v.t || 0) > (d[k].t || 0))) { d[k] = v; ch = true; }
  return ch;
}
function biTimerStop() {
  biPosSave(true);   // 다른 화면으로 가기 전에 읽던 곳 기억
  if (biBmMode) biBmModeSet(false);
  const b = document.getElementById('bi-timebar'); if (b) b.remove();
  if (biTm && biTm.iv) { clearInterval(biTm.iv); biTm.iv = 0; }
  if (biTm && biTm.t0) { biTm.ms += Date.now() - biTm.t0; biTm.t0 = 0; }
}
function biTimerStart(n, tk) {
  biTimerStop();
  if (!biTm || biTm.n !== n) { const ps = biPos()[n]; biTm = { n, ms: ps && ps.ms ? ps.ms : 0, t0: 0, iv: 0 }; }   // 지난번에 읽은 시간부터 이어서
  biTm.hold = false;
  const bar = document.createElement('div'); bar.id = 'bi-timebar'; bar.className = 'bi-timebar';
  bar.innerHTML = '<span class="tm-ic">⏱</span><b class="tm-t">00:00</b><i class="tm-bar"><em></em></i><span class="tm-g small"></span><button type="button" class="tm-pp" aria-label="잠깐 멈춤">⏸</button>';
  document.body.appendChild(bar);
  const goal = biMin(n) * 60, t = bar.querySelector('.tm-t'), em = bar.querySelector('em'), g = bar.querySelector('.tm-g'), pp = bar.querySelector('.tm-pp');
  const tick = () => {
    if (tk !== viewToken) return biTimerStop();
    const e = biElapsed(); t.textContent = biFmt(e); em.style.width = Math.min(100, (e / goal) * 100) + '%';
    bar.classList.toggle('pause', !biTm.t0);
    g.textContent = biTm.hold ? '멈춤' : `목표 약 ${biMin(n)}분`;
    pp.textContent = biTm.hold ? '▶' : '⏸'; pp.setAttribute('aria-label', biTm.hold ? '이어 읽기' : '잠깐 멈춤');
  };
  const run = () => { if (!biTm.t0 && !biTm.hold && !document.hidden) biTm.t0 = Date.now(); };
  const halt = () => { if (biTm.t0) { biTm.ms += Date.now() - biTm.t0; biTm.t0 = 0; } };
  const vis = () => { if (tk !== viewToken) return document.removeEventListener('visibilitychange', vis); if (document.hidden) { halt(); biPosSave(true); } else run(); tick(); };
  document.addEventListener('visibilitychange', vis);
  biTm.pause = () => { biTm.hold = true; halt(); biPosSave(true); tick(); biBmModeSet(true); };   // 멈추고 책갈피 할 절을 고르게 한다
  biTm.resume = () => { biTm.hold = false; biBmModeSet(false); run(); tick(); const sh = document.getElementById('bi-pause'); if (sh) sh.remove(); };
  pp.onclick = () => (biTm.hold ? biTm.resume() : biTm.pause());
  run(); tick(); biTm.iv = setInterval(tick, 500);
}
// 잠깐 멈춤: 읽던 곳을 기억했다고 알려 주고, 바로 이어 읽거나 나중에 이어 읽기(홈으로)
function biPauseSheet(n) {
  const old = document.getElementById('bi-pause'); if (old) old.remove();
  const ps = biPos()[n], where = ps ? biWhere(ps) : '';
  const ov = document.createElement('div'); ov.className = 'modal-ov'; ov.id = 'bi-pause';
  ov.innerHTML = `<div class="modal bi-nd" role="dialog" aria-modal="true"><h4>⏸ 잠깐 멈췄어요</h4>
    <p>${ps && ps.mark ? `책갈피 <b>🔖 ${esc(where)}</b>와 읽은 시간 <b>${biFmt(biElapsed())}</b>을 기억해 두었어요.<br>다음에 열면 그 다음 절부터 이어 읽어요.`
      : `${where ? `화면 맨 위의 <b>${esc(where)}</b>와 읽은 시간 <b>${biFmt(biElapsed())}</b>을 기억해 두었어요.` : '읽은 시간을 기억해 두었어요.'}<br>다음에 이 날을 열면 여기서부터 이어 읽어요.`}</p>
    <div class="row"><button type="button" data-later>나중에 이어 읽기</button><button type="button" class="primary" data-go>▶ 지금 이어 읽기</button></div></div>`;
  ov.querySelector('[data-go]').onclick = () => biTm && biTm.resume && biTm.resume();
  ov.querySelector('[data-later]').onclick = () => { ov.remove(); go('home'); };
  document.body.appendChild(ov);
}
let biScrollT = 0;
window.addEventListener('scroll', () => { if (!biTm || !document.getElementById('bi-text')) return; clearTimeout(biScrollT); biScrollT = setTimeout(() => biPosSave(false), 800); }, { passive: true });
// 이어서 읽을 일차(2027-01-01 사용자 요청): 성경은 책 단위로 옮겨 가며 읽을 수 있다(시편부터 읽다가 잠언 뒤에 창세기로, 또는 여호수아로…).
// 그래서 기준은 「가장 최근에 읽은 일차」(done 날짜가 같으면 큰 일차) 다음의 안 읽은 일차. 그 뒤가 다 읽혔으면 1일차부터 찾는다.
// 날마다 순서 없이 읽는 경우는 따로 대비하지 않는다. 앞쪽에 안 읽은 곳이 남아 있으면 홈에 「앞에서 안 읽은 곳」을 작게 같이 보여 준다.
const biLast = () => {
  const d = biS().done; let last = 0, ld = '';
  for (const k in d) { const n = +k; if (!(n >= 1 && n <= BI_DAYS)) continue; if (d[k] > ld || (d[k] === ld && n > last)) { ld = d[k]; last = n; } }
  return last;
};
const biAfter = (n) => { const d = biS().done; for (let k = 1; k <= BI_DAYS; k++) { const m = ((n - 1 + k) % BI_DAYS) + 1; if (!d[m]) return m; } return BI_DAYS + 1; };   // n 다음의 안 읽은 일차(312 다음은 1)
const biCursor = () => biAfter(biLast());   // 아무것도 안 읽었으면 biAfter(0) = 1
const biFirstOpen = () => { for (let n = 1; n <= BI_DAYS; n++) if (!biIsDone(n)) return n; return BI_DAYS + 1; };   // 앞에서부터 첫 안 읽은 일차
const biMyWeek = () => Math.min(52, Math.ceil((biSummary().days + 1) / 6));   // 읽은 날 수로 몇 주째인지(처음부터 읽는 사람은 예전 값과 같다)
const biToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const biIsSunday = () => new Date().getDay() === 0;
const biWeek = (n) => Math.ceil(n / 6);
const biDayOfWeek = (n) => ((n - 1) % 6) + 1;
const biMin = (n) => Math.max(1, Math.round(BI_PLAN[n - 1][6] / BI_CPM));
function biRef(n) {
  const [b0, c0, b1, c1] = BI_PLAN[n - 1];
  if (b0 === b1) return c0 === c1 ? `${BI_BOOKS[b0 - 1]} ${c0}장` : `${BI_BOOKS[b0 - 1]} ${c0}-${c1}장`;
  return `${BI_ABBR[b0 - 1]} ${c0}장 - ${BI_ABBR[b1 - 1]} ${c1}장`;
}
const biRefShort = (n) => { const [b0, c0, b1, c1] = BI_PLAN[n - 1]; return b0 === b1 ? `${BI_ABBR[b0 - 1]} ${c0}${c0 === c1 ? '' : '-' + c1}` : `${BI_ABBR[b0 - 1]}${c0}-${BI_ABBR[b1 - 1]}${c1}`; };
const biSecOf = (n) => { const b = BI_PLAN[n - 1][0]; return BI_SECTIONS.findIndex((s) => b >= s[1] && b <= s[2]); };
const biSecDays = (i) => { const out = []; for (let n = 1; n <= BI_DAYS; n++) if (biSecOf(n) === i) out.push(n); return out; };
const BI_COLORS = ['#b07a3b', '#8a6d3b', '#5b8a72', '#b4553f', '#7a6aa8', '#c0392b', '#2e7bb5', '#3c8d8d', '#8e5a9c'];

// ---- 통계 ----
function biSummary() {
  const done = biS().done, ns = Object.keys(done).map(Number).filter((n) => n >= 1 && n <= BI_DAYS);
  const sum = (k) => ns.reduce((a, n) => a + BI_PLAN[n - 1][k], 0);
  const ot = ns.filter((n) => BI_PLAN[n - 1][0] <= 39).length, otAll = BI_PLAN.filter((p) => p[0] <= 39).length;
  // 다 읽은 책: 그 책의 장이 들어 있는 일차를 모두 읽었으면
  let books = 0;
  for (let b = 1; b <= 66; b++) { const ds = []; BI_PLAN.forEach((p, i) => { if (p[0] <= b && p[2] >= b) ds.push(i + 1); }); if (ds.length && ds.every((n) => done[n])) books++; }
  return { days: ns.length, pct: Math.round((ns.length / BI_DAYS) * 1000) / 10, chapters: sum(4), verses: sum(5), books,
    ot: Math.round((ot / otAll) * 100), nt: Math.round(((ns.length - ot) / (BI_DAYS - otAll)) * 100), streak: biStreak(), cursor: biCursor() };
}
// 연속 읽은 날: 오늘(또는 어제)부터 거꾸로, 읽은 날이 이어진 만큼. 일요일은 쉬는 날이라 끊긴 것으로 치지 않는다.
function biStreak() {
  const dates = new Set(Object.values(biS().done));
  const d = new Date(); let n = 0;
  if (!dates.has(biToday())) d.setDate(d.getDate() - 1);   // 오늘 아직 안 읽었으면 어제부터 센다
  for (let i = 0; i < 800; i++) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (dates.has(k)) n++;
    else if (d.getDay() !== 0) break;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
// 계획 대비: 처음 읽은 날부터 오늘까지 지나간 '읽는 날'(일요일 제외) 수와 읽은 일차 수를 비교
function biPace() {
  const ds = Object.values(biS().done).sort();
  if (!ds.length) return null;
  const start = new Date(ds[0] + 'T00:00:00'), now = new Date(biToday() + 'T00:00:00');
  let should = 0;
  for (const d = new Date(start); d <= now; d.setDate(d.getDate() + 1)) if (d.getDay() !== 0) should++;
  return { start: ds[0], diff: Object.keys(biS().done).length - Math.min(BI_DAYS, should) };
}
function biMergeSecs(remote) {   // 다른 기기에서 잰 읽은 시간: 이 기기에 없는 날만 채운다
  if (!remote || typeof remote !== 'object') return false;
  const d = biSecs(); let ch = false;
  for (const [k, v] of Object.entries(remote)) if (!d[k] && v > 0) { d[k] = v; ch = true; }
  return ch;
}
function biMerge(remote) {   // 다른 기기에서 읽은 기록을 합친다(먼저 읽은 날짜를 남긴다)
  if (!remote || typeof remote !== 'object') return false;
  const d = biS().done; let ch = false;
  for (const [k, v] of Object.entries(remote)) if (!d[k] || (v && v < d[k])) { d[k] = v; ch = true; }
  return ch;
}

// ---- 홈 ----
function biRing(pct) {
  const r = 52, c = 2 * Math.PI * r, off = c * (1 - Math.min(100, pct) / 100);
  return `<svg class="bi-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" class="bg"/><circle cx="60" cy="60" r="${r}" class="fg" style="stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg>`;
}
// 홈 진척 고리 안에 내 얼굴을 옅게(올린 사진 → 구글 사진, 없으면 비워 둠). 로그인 확인이 늦게 끝나도 그때 채운다(cloudOnAuth 가 부름)
function biAvFill() {
  const el = document.getElementById('bi-ringav'); if (!el) return;
  const u = typeof CLOUD !== 'undefined' && CLOUD.user, src = u && typeof myAvatarSrc === 'function' ? myAvatarSrc(u) : '';
  if ((el.dataset.src || '') === src) return;
  el.dataset.src = src;
  el.innerHTML = src ? `<img src="${esc(src)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
}
function renderBiHome() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  const sm = biSummary(), cur = sm.cursor, pace = biPace(), sunday = biIsSunday();
  const todayDone = Object.values(biS().done).includes(biToday());
  const cp = cur <= BI_DAYS ? biPos()[cur] : null;   // 오늘 말씀을 읽다 멈춘 곳
  let today;
  if (cur > BI_DAYS) today = `<div class="bi-today done"><b>🎉 1년 1독을 마쳤어요!</b><p class="muted">312일 동안 창세기부터 요한계시록까지 모두 읽었어요.</p></div>`;
  else if (sunday && !(pace && pace.diff < 0)) {
    const wk = biWeek(biLast() || cur), wkDays = []; for (let n = (wk - 1) * 6 + 1; n <= wk * 6; n++) wkDays.push(n);
    today = `<div class="bi-today rest"><b>🕊️ 오늘은 쉼의 날</b><p>이번 주(${wk}주차)에 읽은 말씀을 돌아보세요.</p>
      <div class="bi-wk">${wkDays.map((n) => `<button type="button" class="bi-wkd${biIsDone(n) ? ' ok' : ''}" data-bi="open:${n}"><b>${biDayOfWeek(n)}</b><small>${esc(biRefShort(n))}</small></button>`).join('')}</div>
      ${typeof biWeekMedHTML === 'function' ? biWeekMedHTML(wkDays) : ''}
      <button type="button" class="bi-sub" data-bi="open:${cur}">미리 읽기: ${cur}일차 ${esc(biRef(cur))}</button></div>`;
  } else {
    today = `<div class="bi-today"><small>${sunday ? '밀린 말씀 · ' : ''}${cur}일차 · ${biWeek(cur)}주차 ${biDayOfWeek(cur)}일</small><b>${esc(biRef(cur))}</b>
      <p class="muted">${BI_PLAN[cur - 1][5]}절 · 약 ${biMin(cur)}분${todayDone ? ' · 오늘 한 번 읽었어요' : ''}</p>
      ${cp ? `<p class="bi-resume">${cp.mark ? `🔖 ${esc(biWhere(cp))}까지 읽었어요` : `⏸ ${esc(biWhere(cp))} 부근에서 멈췄어요`} · ${biFmt((cp.ms || 0) / 1000)}</p>` : ''}
      <button type="button" class="bi-go" data-bi="open:${cur}">${cp ? '▶ 이어서 읽기' : todayDone ? '이어서 읽기' : '오늘 말씀 읽기'}</button>
      ${(() => { const f = biFirstOpen(); return f < cur ? `<button type="button" class="bi-back1" data-bi="open:${f}">↩ 앞에서 안 읽은 곳: ${f}일차 ${esc(biRef(f))}</button>` : ''; })()}</div>`;
  }
  const paceTxt = !pace ? '첫 말씀을 읽으면 오늘이 시작일이 돼요' : pace.diff === 0 ? `계획대로 가고 있어요 (시작 ${pace.start})` : pace.diff > 0 ? `계획보다 ${pace.diff}일 앞서 있어요` : `계획보다 ${-pace.diff}일 늦어요 — 일요일에 따라잡을 수 있어요`;
  app.innerHTML = `<section class="bi-home">
    <div class="bi-hero"><div class="bi-ringwrap"><span class="bi-ringav" id="bi-ringav"></span>${biRing(sm.pct)}<div class="bi-ringtx"><strong>${sm.pct}%</strong><small>${sm.days} / ${BI_DAYS}일</small></div></div>
      <div class="bi-herotx"><small>1년 1독 · 개역한글</small><b>${sm.days ? `${biMyWeek()}주차` : '시작해 볼까요?'}</b><p class="muted small">${esc(paceTxt)}</p></div></div>
    ${today}
    ${typeof biEraLineHTML === 'function' && cur <= BI_DAYS ? biEraLineHTML() : ''}
    <div class="stats-row bi-stats"><div class="stat"><b>${sm.streak}</b>연속 읽은 날</div><div class="stat"><b>${sm.chapters}</b>읽은 장 <small>/ 1,189</small></div><div class="stat"><b>${sm.books}</b>다 읽은 책 <small>/ 66</small></div></div>
    <div class="bi-testa"><div><span>구약</span><i><em style="width:${sm.ot}%"></em></i><b>${sm.ot}%</b></div><div><span>신약</span><i><em style="width:${sm.nt}%"></em></i><b>${sm.nt}%</b></div></div>
    <p class="muted small bi-note">주 6일 읽고 일요일은 쉬어요. 하루 분량은 글자 수로 고르게 나눴어요(평균 약 16분). 본문: 성경전서 개역한글판(1961) · 대한성서공회.</p>
    ${typeof pushHomeHtml === 'function' ? pushHomeHtml('bi', 'bi-push') : ''}
  </section>`;
  if (typeof pushWire === 'function') { pushWire(app); pushRefresh('bi'); }
  biAvFill();
  window.scrollTo(0, 0);
}

// ---- 읽기표(로드맵) ----
let biOpen = null;
function renderBiRoadmap() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  const cur = biCursor(), curSec = cur > BI_DAYS ? -1 : biSecOf(cur);
  if (!biOpen) biOpen = new Set([Math.max(0, curSec)]);
  const chapters = BI_SECTIONS.map(([name, b0, b1, icon], i) => {
    const days = biSecDays(i), done = days.filter(biIsDone).length, pct = Math.round((done / days.length) * 100), open = biOpen.has(i);
    let path = '';
    if (open) {
      // 읽은 날 = 한 줄에 한 주(6칸) 날씬한 직사각형(2026-12-31 사용자 요청), 칸 안은 일차 숫자, 성경 책이 바뀌면 색 농도가 바뀐다.
      // 마우스를 올리면 「13일차 · 창세기 43-45장」, 휴대폰은 첫 번째 누름에 그 글, 두 번째 누름에 본문. 아직 안 읽은 날만 아래 지그재그 길로.
      const doneDays = days.filter(biIsDone), todo = days.filter((n) => !biIsDone(n));
      const wks = []; doneDays.forEach((n) => { const w = biWeek(n); let g = wks[wks.length - 1]; if (!g || g.w !== w) wks.push((g = { w, ds: [] })); g.ds.push(n); });
      const shelf = wks.length ? `<div class="bs-wrap">${wks.map((g) => `<div class="bs-row"><span class="bs-wk">${g.w}주</span><div class="bs-books">${g.ds.map((n) => `<button type="button" class="bs-bk b${BI_PLAN[n - 1][0] % 2}" data-bi="open:${n}" data-tip="${n}일차 · ${esc(biRef(n))}" aria-label="${n}일차 ${esc(biRef(n))} (읽음)">${n}</button>`).join('')}</div></div>`).join('')}</div>` : '';
      const rows = todo.map((n, k) => {
        const x = 0.5 + 0.36 * Math.sin(k * 0.95), st = biIsDone(n) ? 'done' : n === cur ? 'now' : 'next', left = x < 0.5;
        const label = `<span class="rm-lb${left ? '' : ' r'}" style="${left ? `left:calc(${x} * (100% - 56px) + 64px)` : `right:calc(${1 - x} * (100% - 56px) + 64px)`}"><b>${n}일차</b>${esc(biRef(n))}</span>`;
        const rest = biDayOfWeek(n) === 6 ? `<div class="bi-rest">🕊️ ${biWeek(n)}주차 쉼</div>` : '';
        return `<div class="rm-row"><button type="button" class="rm-n ${st}" data-bi="open:${n}" style="left:calc(${x} * (100% - 56px))" aria-label="${n}일차 ${esc(biRef(n))}">${st === 'done' ? '✓' : n}</button>${label}</div>${rest}`;
      });
      path = `${shelf}${rows.length ? `<div class="rm-path">${rows.join('')}<div class="rm-end">🏁 ${esc(name)} 다 읽기</div></div>` : `<div class="rm-end bs-end">🏁 ${esc(name)} 다 읽었어요!</div>`}`;
    }
    return `<section class="rm-ch${i === curSec ? ' cur' : ''}" style="--lc:${BI_COLORS[i]};--lt:${BI_COLORS[i]}22">
      <button type="button" class="rm-hd" data-bi="sec:${i}" aria-expanded="${open}">
        <span class="lvi">${icon}</span>
        <span class="rm-tx"><b>${esc(name)}</b><small>${esc(BI_BOOKS[b0 - 1])}${b0 === b1 ? '' : ' ~ ' + esc(BI_BOOKS[b1 - 1])} · ${days[0]}~${days[days.length - 1]}일차</small><span class="rm-pg"><i style="width:${pct}%"></i></span></span>
        <span class="rm-cnt">${done}/${days.length}<small>${pct}%</small></span><span class="rm-car">${open ? '▴' : '▾'}</span>
      </button>${path}</section>`;
  }).join('');
  app.innerHTML = `<section class="panel rm-top"><h2>1년 읽기표 <small>(${biSummary().days} / ${BI_DAYS}일 읽음)</small></h2>
    <p class="hint">묶음을 눌러 펼치고, 동그라미를 누르면 그날 말씀을 열어요. 읽은 날은 위쪽에 한 주씩 칸으로 모여요(칸을 누르면 다시 볼 수 있어요). 6일마다 하루(일요일)는 쉬어요.</p></section>${chapters}`;
  const nowEl = app.querySelector('.rm-n.now'); if (nowEl) setTimeout(() => nowEl.scrollIntoView({ block: 'center' }), 80);
}

// ---- 일차 본문 ----
const biCache = {};
async function biLoad(n) {
  if (biCache[n]) return biCache[n];
  const r = await fetch(`bible/d${String(n).padStart(3, '0')}.json`);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return (biCache[n] = await r.json());
}
const BI_FS = [0.95, 1.05, 1.18, 1.32];
async function renderBiDay(n, back, focus) {
  const tk = ++viewToken; stopRec(); hideTip(); session = null; biTimerStop(); biSelHide();
  biDayN = 0;   // 새 본문이 다 그려질 때까지 읽던 곳을 저장하지 않는다
  biDayBack = back || 'home';
  const s = biS(), fs = BI_FS[s.fs == null ? 1 : s.fs] || 1.05, secI = biSecOf(n);
  app.innerHTML = `<section class="panel bi-day"><div class="det-head"><button class="back-btn" data-bi="back" aria-label="돌아가기" title="돌아가기">←</button><h2>${n}일차 <small class="muted">${biWeek(n)}주차 ${biDayOfWeek(n)}일</small></h2></div>
    <div class="bi-dhead"><span class="chip" style="--c:${BI_COLORS[secI]}">${BI_SECTIONS[secI][3]} ${esc(BI_SECTIONS[secI][0])}</span><b>${esc(biRef(n))}</b><span class="muted small">${BI_PLAN[n - 1][5]}절 · 약 ${biMin(n)}분</span>
      <span class="bi-fs"><button type="button" data-bi="fs:-1" aria-label="글자 작게">가−</button><button type="button" data-bi="fs:1" aria-label="글자 크게">가+</button></span></div>
    <div class="bi-text" id="bi-text" style="font-size:${fs}rem"><p class="muted">말씀을 불러오는 중…</p></div></section>`;
  window.scrollTo(0, 0);
  let D;
  try { D = await biLoad(n); } catch (e) {
    if (tk !== viewToken) return;
    document.getElementById('bi-text').innerHTML = '<p class="muted">본문을 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 열어 주세요. (한 번 연 날은 인터넷 없이도 열려요)</p>';
    return;
  }
  if (tk !== viewToken) return;
  const done = biS().done[n];
  if (!done) biTimerStart(n, tk);
  biDayData = D;   // 메모한 범위는 형광펜으로
  const body = D.parts.map((p) => `<h3>${esc(BI_BOOKS[p.b - 1])} ${p.c}장</h3>${p.v.map((t, i) => `<p data-b="${p.b}" data-c="${p.c}" data-v="${i + 1}"><sup>${i + 1}</sup>${biVerseHTML(t, biHLFor(n, p.b, p.c, i + 1, t.length))}</p>`).join('')}`).join('');
  document.getElementById('bi-text').innerHTML = `${body}
    <div class="bi-end" id="bi-end">${done
      ? biEndDoneHTML(n, D)
      : `<button type="button" class="bi-go" id="bi-ok" data-bi="ok:${n}" disabled>끝까지 읽으면 눌러요</button><p class="muted small">읽기 확인을 눌러야 오늘 말씀을 마칠 수 있어요.</p>`}</div>`;
  const ok = document.getElementById('bi-ok');
  if (ok) {   // 본문 맨 아래까지 내려와야 버튼이 켜진다
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ok.disabled = false; ok.textContent = '✅ 읽기 확인'; io.disconnect(); } });
    io.observe(document.getElementById('bi-end'));
  }
  biDayN = n;
  if (focus) {   // 기록에서 '본문 보기'로 왔으면 그 구절로
    const el = document.querySelector(`#bi-text p[data-b="${focus.b}"][data-c="${focus.c}"][data-v="${focus.v}"]`);
    if (el) { el.classList.add('flash'); setTimeout(() => el.scrollIntoView({ block: 'center' }), 60); }
  } else if (!done && biPos()[n] && biPos()[n].mark) {   // 내가 꽂은 책갈피: 띠를 보여 주고 그 다음 절부터
    const ps = biPos()[n], el = biRibbonDraw();
    if (el) {
      const nx = el.nextElementSibling && el.nextElementSibling.nextElementSibling;
      if (nx && nx.matches('p[data-v]')) nx.classList.add('flash');
      setTimeout(() => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90), 60);
      if (typeof toast === 'function') toast(`🔖 ${biWhere(ps)}까지 읽었어요 · 다음 절부터 이어 읽어요`);
    }
  } else if (!done && biPos()[n]) {   // 지난번에 멈춘 곳부터 이어 읽기
    const ps = biPos()[n], el = document.querySelector(`#bi-text p[data-b="${ps.b}"][data-c="${ps.c}"][data-v="${ps.v}"]`);
    if (el && el !== document.querySelector('#bi-text p[data-v]')) {
      el.classList.add('flash');
      setTimeout(() => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 80), 60);
      if (typeof toast === 'function') toast(`지난번 읽던 곳(${BI_BOOKS[ps.b - 1]} ${ps.c}:${ps.v})부터 이어 읽어요`);
    }
  }
}
let biDayN = 0;
let biDayBack = 'home';
// 읽기를 마친 본문 맨 아래: 마친 날 · 오늘의 묵상 · 새 시대 안내 · 다음 말씀
function biEndDoneHTML(n, D) {
  const done = biS().done[n];
  return `<p class="bi-donemsg">✓ ${esc(done)}에 읽었어요${biSecs()[n] ? ` · ${biFmt(biSecs()[n])}` : ''}</p>${typeof biMedHTML === 'function' ? biMedHTML(n, D) + biEraTeaserHTML(n) : ''}<button type="button" class="bi-go" data-bi="next:${n}">${biSummary().days < BI_DAYS ? `다음 말씀 (${biAfter(n)}일차)` : '홈으로'}</button>`;
}
function biConfirm(n) {
  const s = biS(); if (s.done[n]) return;
  const before = Object.values(s.done).filter((d) => d === biToday()).length;
  s.done[n] = biToday();
  // 밤부(2026-12-28): 그날 첫 일차 20, 같은 날 더 읽은 일차마다 10 · 6일 연속마다 보너스
  if (typeof bamOnce === 'function') { const g = bamOnce('bi:read:' + n, before ? BAM_RULE.biMore : BAM_RULE.biRead), sk = typeof streakPay === 'function' ? streakPay('bi') : 0;
    if (g || sk) setTimeout(() => toast(`🎋 +${g + sk}${sk ? ` (🔥 ${streakToday('bi').n}일 연속 보너스 ${sk})` : ''}`, 'good'), 1400); }
  if (biTm && biTm.n === n) { const sec = Math.round(biElapsed()); if (sec >= 5) biSecs()[n] = sec; biTimerStop(); biTm = null; }
  delete biPos()[n];   // 다 읽었으니 '읽던 곳'은 지운다
  save();
  if (typeof cloudSync === 'function') cloudSync({ kind: 'bi', day: n });
  const sm = biSummary();
  const msg = sm.days >= BI_DAYS ? '1년 1독을 마쳤어요! 🎉' : biDayOfWeek(n) === 6 ? `${biWeek(n)}주차를 마쳤어요. 내일은 쉼의 날이에요 🕊️` : `${n}일차를 마쳤어요 · 연속 ${sm.streak}일`;
  if (typeof toast === 'function') toast(msg);
  if (typeof biCheer === 'function') setTimeout(() => biCheer(n), 700);   // 3·10·100일, 한 주·한 달, 마지막 주, 책을 다 읽은 날 등 격려 팝업(bi-extra.js)
  const end = document.getElementById('bi-end');
  if (end && biDayN === n && biDayData) { end.innerHTML = biEndDoneHTML(n, biDayData); end.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  go('home');
}

// ---- 분석 ----
function renderBiAnalysis() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  const sm = biSummary(), done = biS().done;
  const secs = BI_SECTIONS.map(([name, , , icon], i) => { const ds = biSecDays(i), d = ds.filter(biIsDone).length; return `<li><span>${icon} ${esc(name)}</span><i><em style="width:${Math.round((d / ds.length) * 100)}%;background:${BI_COLORS[i]}"></em></i><b>${d}/${ds.length}</b></li>`; }).join('');
  // 최근 12주 달력: 날짜별로 읽은 일차 수
  const byDate = {}; Object.values(done).forEach((d) => { byDate[d] = (byDate[d] || 0) + 1; });
  const end = new Date(); end.setDate(end.getDate() + (6 - end.getDay()));   // 이번 주 토요일까지
  const start = new Date(end); start.setDate(start.getDate() - 7 * 12 + 1);
  const cells = [];
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, c = byDate[k] || 0;
    cells.push(`<i class="${d.getDay() === 0 ? 'sun' : ''} c${Math.min(c, 3)}${k === biToday() ? ' td' : ''}" title="${k}${c ? ' · ' + c + '일차' : ''}"></i>`);
  }
  // 최근 4주(시작한 지 4주가 안 됐으면 시작일부터) 속도로 다 읽는 날 어림
  const first = Object.values(done).sort()[0];
  const span = first ? Math.min(28, Math.round((new Date(biToday() + 'T00:00:00') - new Date(first + 'T00:00:00')) / 86400000) + 1) : 28;
  const since = new Date(biToday() + 'T00:00:00'); since.setDate(since.getDate() - span + 1);
  const recent = Object.values(done).filter((d) => new Date(d + 'T00:00:00') >= since).length, left = BI_DAYS - sm.days;
  let eta = '-';
  if (left === 0) eta = '다 읽었어요';
  else if (recent && span >= 7) { const e = new Date(); e.setDate(e.getDate() + Math.ceil((left / recent) * span)); eta = `${e.getFullYear()}년 ${e.getMonth() + 1}월 ${e.getDate()}일쯤`; }
  else if (recent) eta = '일주일쯤 읽으면 알려 드려요';
  app.innerHTML = `<section class="panel"><h2>내 성경 읽기</h2>
      <div class="stats-row"><div class="stat"><b>${sm.days}</b>읽은 일차</div><div class="stat"><b>${sm.verses.toLocaleString()}</b>읽은 절 <small>/ 31,101</small></div><div class="stat"><b>${sm.streak}</b>연속 읽은 날</div></div>
      <p class="hint">${span >= 28 ? '최근 4주' : `최근 ${span}일`} 동안 ${recent}일차를 읽었어요. 이 속도라면 완독 예상: <b>${esc(eta)}</b></p></section>
    <section class="panel"><h2>묶음별 진척</h2><ul class="bi-secs">${secs}</ul></section>
    <section class="panel"><h2>최근 12주</h2><div class="bi-cal"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span>${cells.join('')}</div>
      <p class="muted small">진할수록 그날 많이 읽은 날이에요. 일요일 칸은 쉼의 날이라 흐리게 보여요.</p></section>`;
  const rs = biSecs(), ts = Object.values(rs).filter((x) => x > 0), tot = ts.reduce((a, b) => a + b, 0);
  if (ts.length) {
    const last = Object.keys(rs).map(Number).sort((a, b) => b - a).slice(0, 5).map((n) => `<li><span>${n}일차 ${esc(biRef(n))}</span><b>${biFmt(rs[n])}</b></li>`).join('');
    app.insertAdjacentHTML('beforeend', `<section class="panel"><h2>읽은 시간</h2>
      <div class="stats-row"><div class="stat"><b>${biFmtK(tot)}</b>합계</div><div class="stat"><b>${biFmtK(tot / ts.length)}</b>하루 평균</div><div class="stat"><b>${ts.length}</b>기록된 날</div></div>
      <ul class="bi-tl">${last}</ul><p class="muted small">읽기 확인을 누른 날의 시간이 기록돼요(화면을 보고 있는 시간만).</p></section>`);
  }
  window.scrollTo(0, 0);
}

// ---- 클릭 ----
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-bi]'); if (!el || curSubject() !== 'bi') return;
  if (el.classList.contains('bs-bk') && matchMedia('(hover: none)').matches && !el.classList.contains('tip')) {   // 휴대폰: 첫 누름은 이름표만
    app.querySelectorAll('.bs-bk.tip').forEach((x) => x.classList.remove('tip')); el.classList.add('tip'); return;
  }
  const [k, v] = el.dataset.bi.split(':');
  if (k === 'notes') return renderBiNotes();
  if (k === 'recs') return go('birec');
  if (k === 'nopen') { const x = biNotes()[v]; if (x) return renderBiDay(x.day, 'birec', { b: x.b1, c: x.c1, v: x.v1 }); return; }
  if (k === 'nedit') { const x = biNotes()[v]; if (x) biNoteDialog(x); return; }
  if (k === 'nshare') { const x = biNotes()[v]; if (x) biShare(x); return; }
  if (k === 'ndel') return biNoteDelete(v);
  if (k === 'open') return renderBiDay(+v, document.querySelector('nav button.on') && document.querySelector('nav button.on').dataset.view === 'roadmap' ? 'roadmap' : 'home');
  if (k === 'sec') { const i = +v; if (biOpen.has(i)) biOpen.delete(i); else biOpen.add(i); return renderBiRoadmap(); }
  if (k === 'back') { if (biDayBack === 'birec') { go('birec'); return renderBiNotes(); } return go(biDayBack); }
  if (k === 'ok') return biConfirm(+v);
  if (k === 'next') { const n = +v; return biSummary().days < BI_DAYS ? renderBiDay(biAfter(n), biDayBack) : go('home'); }
  if (k === 'fs') {
    const s = biS(); s.fs = Math.max(0, Math.min(BI_FS.length - 1, (s.fs == null ? 1 : s.fs) + +v)); save();
    const t = document.getElementById('bi-text'); if (t) t.style.fontSize = BI_FS[s.fs] + 'rem';
  }
});

/* ---- 인상 구절(메모) ----
   본문에서 손가락으로 범위를 고르고 떼면 아래에 「메모 저장」 막대가 뜬다 → 구절 + 짧은 인상을 저장하고, 원하면 공유한다.
   S.bi.notes = { id: { id, day, b1, c1, v1, b2, c2, v2, ref, quote, memo, at, up, del? } }  → 서버 state.binotes (id 별로 up 이 새로운 쪽을 남긴다) */
const biNotes = () => { const s = biS(); return (s.notes = s.notes || {}); };
const biNoteList = () => Object.values(biNotes()).filter((x) => x && !x.del).sort((a, b) => b.at - a.at);
// 형광펜: 이 일차의 메모들이 칠한 글자 범위. 절마다 [시작, 끝] 목록 (o1·o2 가 없는 예전 메모는 절 전체)
const biKey = (b, c, v) => b * 1e6 + c * 1e3 + v;   // 절 순서 비교용
function biHLFor(n, b, c, v, len) {
  const k = biKey(b, c, v), out = [];
  biNoteList().filter((x) => x.day === n).forEach((x) => {
    const k1 = biKey(x.b1, x.c1, x.v1), k2 = biKey(x.b2, x.c2, x.v2);
    if (k < k1 || k > k2) return;
    const s = k === k1 && x.o1 != null ? x.o1 : 0, e = k === k2 && x.o2 != null ? x.o2 : len;
    if (e > s) out.push([s, Math.min(e, len)]);
  });
  return out.sort((p, q) => p[0] - q[0]).reduce((m, r) => { const l = m[m.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else m.push(r); return m; }, []);
}
function biVerseHTML(t, hl) {
  let h = '', i = 0;
  hl.forEach(([s, e]) => { h += esc(t.slice(i, s)) + `<mark class="bi-hl">${esc(t.slice(s, e))}</mark>`; i = e; });
  return h + esc(t.slice(i));
}
let biDayData = null;
function biPaintHL() {   // 메모를 저장·지운 뒤 본문의 형광펜을 다시 칠한다(스크롤 위치는 그대로)
  if (!biDayData) return;
  const vs = {}; biDayData.parts.forEach((p) => p.v.forEach((t, i) => { vs[`${p.b}:${p.c}:${i + 1}`] = t; }));
  document.querySelectorAll('#bi-text p[data-v]').forEach((p) => {
    const { b, c, v } = p.dataset, t = vs[`${b}:${c}:${v}`]; if (t == null) return;
    p.innerHTML = `<sup>${v}</sup>` + biVerseHTML(t, biHLFor(biDayN, +b, +c, +v, t.length));
  });
}
// p 안에서 (node, offset) 까지 본문 글자 수(절 번호 제외)
function biOffsetIn(p, node, off) {
  const rr = document.createRange(); rr.selectNodeContents(p); rr.setEnd(node, off);
  const f = rr.cloneContents(); f.querySelectorAll('sup, .bi-bmchip').forEach((e) => e.remove());
  return f.textContent.length;
}
function biRefOf(x) {
  if (x.b1 !== x.b2) return `${BI_ABBR[x.b1 - 1]} ${x.c1}:${x.v1} - ${BI_ABBR[x.b2 - 1]} ${x.c2}:${x.v2}`;
  const bk = BI_BOOKS[x.b1 - 1];
  if (x.c1 !== x.c2) return `${bk} ${x.c1}:${x.v1}-${x.c2}:${x.v2}`;
  return x.v1 === x.v2 ? `${bk} ${x.c1}:${x.v1}` : `${bk} ${x.c1}:${x.v1}-${x.v2}`;
}
function biMergeNotes(remote) {
  if (!remote || typeof remote !== 'object') return false;
  const d = biNotes(); let ch = false;
  for (const [k, v] of Object.entries(remote)) if (v && (!d[k] || (v.up || 0) > (d[k].up || 0))) { d[k] = v; ch = true; }
  return ch;
}
const biNoteSync = () => { save(); if (typeof cloudSync === 'function') cloudSync(null); };

// 고른 범위 → 절 범위와 인용문
function biSelInfo() {
  const box = document.getElementById('bi-text'), sel = window.getSelection();
  if (!box || !sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0).cloneRange();
  if (!box.contains(r.commonAncestorContainer)) return null;
  // 낱말 중간에서 시작·끝났으면 낱말 단위로 넓힌다 ("하나님|이 가라사대" → "하나님이 가라사대")
  if (r.startContainer.nodeType === 3) { const t = r.startContainer.data; let i = r.startOffset; while (i > 0 && !/\s/.test(t[i - 1])) i--; r.setStart(r.startContainer, i); }
  if (r.endContainer.nodeType === 3) { const t = r.endContainer.data; let i = r.endOffset; while (i > 0 && i < t.length && !/\s/.test(t[i])) i++; r.setEnd(r.endContainer, i); }
  const ps = [...box.querySelectorAll('p[data-v]')].filter((p) => r.intersectsNode(p));
  if (!ps.length) return null;
  const f = r.cloneContents(); f.querySelectorAll('sup, h3, .bi-end, .bi-ribbon, .bi-bmchip').forEach((e) => e.remove());
  const parts = f.querySelector('p') ? [...f.childNodes].map((nd) => nd.textContent) : [f.textContent];
  const quote = parts.map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ');
  if (quote.length < 2) return null;
  const a = ps[0].dataset, z = ps[ps.length - 1].dataset;
  const vlen = (p) => { const f = p.cloneNode(true); f.querySelectorAll('sup, .bi-bmchip').forEach((e) => e.remove()); return f.textContent.length; };
  const o1 = ps[0].contains(r.startContainer) ? biOffsetIn(ps[0], r.startContainer, r.startOffset) : 0;
  const o2 = ps[ps.length - 1].contains(r.endContainer) ? biOffsetIn(ps[ps.length - 1], r.endContainer, r.endOffset) : vlen(ps[ps.length - 1]);
  const x = { day: biDayN, b1: +a.b, c1: +a.c, v1: +a.v, b2: +z.b, c2: +z.c, v2: +z.v, o1, o2, quote };
  x.ref = biRefOf(x);
  return x;
}
let biSelT = 0, biSelCur = null;
function biSelHide() { const b = document.getElementById('bi-selbar'); if (b) b.remove(); biSelCur = null; }
function biSelCheck() {
  const info = curSubject() === 'bi' ? biSelInfo() : null;
  if (!info) return biSelHide();
  biSelCur = info;
  let bar = document.getElementById('bi-selbar'); const fresh = !bar;
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'bi-selbar'; bar.className = 'bi-selbar';
    bar.innerHTML = '<span class="sb-ref"></span><button type="button" class="sb-no">닫기</button><button type="button" class="sb-ok">✏️ 메모 저장</button>';
    bar.querySelector('.sb-ok').onclick = () => { const x = biSelCur; biSelHide(); try { window.getSelection().removeAllRanges(); } catch (e) { /* 무시 */ } if (x) biNoteDialog(x); };
    bar.querySelector('.sb-no').onclick = () => { biSelHide(); try { window.getSelection().removeAllRanges(); } catch (e) { /* 무시 */ } };
    document.body.appendChild(bar);
  }
  bar.querySelector('.sb-ref').textContent = info.ref;
  biSelPlace(bar, fresh);
}
// 막대는 고른 범위 바로 아래, 본문 패널 폭에 맞춘다(휴대폰 선택 손잡이에 가리지 않게 조금 띄움)
function biSelPlace(bar, fresh) {
  const sel = window.getSelection(), txt = document.getElementById('bi-text');
  if (!sel || !sel.rangeCount || !txt) return;
  const rr = sel.getRangeAt(0).getBoundingClientRect(), pan = (txt.closest('.panel') || txt).getBoundingClientRect();
  const w = Math.min(pan.width, window.innerWidth - 20), left = Math.max(10, pan.left + (pan.width - w) / 2);
  bar.classList.add('at');
  bar.style.left = `${Math.round(left + window.scrollX)}px`; bar.style.width = `${Math.round(w)}px`;
  bar.style.top = `${Math.round(rr.bottom + window.scrollY + 28)}px`;
  const b = bar.getBoundingClientRect();
  if (fresh && b.bottom > window.innerHeight - 8) window.scrollBy({ top: b.bottom - window.innerHeight + 16, behavior: 'smooth' });
}
// 손가락(또는 마우스)을 뗀 뒤, 선택 손잡이로 범위를 고치는 동안에는 기다렸다가 멈추면 묻는다
document.addEventListener('selectionchange', () => { clearTimeout(biSelT); biSelT = setTimeout(biSelCheck, 600); });
['touchend', 'mouseup'].forEach((t) => document.addEventListener(t, () => { clearTimeout(biSelT); biSelT = setTimeout(biSelCheck, 350); }));

function biShareText(x) {
  return `“${x.quote}”\n— ${x.ref} (개역한글판, 대한성서공회)${x.memo ? `\n\n${x.memo}` : ''}`;
}
async function biShare(x) {
  const text = biShareText(x);
  const pay = () => { if (x.med && typeof bamOnce === 'function') { const g = bamOnce('bi:medshare:' + x.med, BAM_RULE.biShare); if (g) setTimeout(() => toast(`공유했어요 🎋 +${g}`, 'good'), 600); } };   // 묵상 한 줄을 공유하면 5
  if (navigator.share) {   // 휴대폰: 카카오톡·밴드·메시지·메일·블로그 앱 등 공유 창
    try { await navigator.share({ title: `인상 구절 · ${x.ref}`, text }); pay(); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  pay();
  let copied = false;
  try { await navigator.clipboard.writeText(text); copied = true; } catch (e) { /* 무시 */ }
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal bi-nd" role="dialog" aria-modal="true"><h4>공유하기</h4>
    <p class="muted small">${copied ? '글을 복사했어요. 카카오톡·밴드·블로그 등에 붙여 넣으세요.' : '아래 글을 길게 눌러 복사한 뒤 붙여 넣으세요.'}</p>
    <textarea readonly rows="6"></textarea>
    <div class="row"><a class="btn-like" href="mailto:?subject=${encodeURIComponent('인상 구절 · ' + x.ref)}&body=${encodeURIComponent(text)}">✉️ 이메일</a><a class="btn-like" href="sms:?&body=${encodeURIComponent(text)}">💬 문자</a><button type="button" class="primary" data-x>닫기</button></div></div>`;
  ov.querySelector('textarea').value = text;
  ov.querySelector('[data-x]').onclick = () => ov.remove();
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov);
}
// 저장 창: 구절 + 인상 메모 / 저장 · 저장하고 공유 · 취소
function biNoteDialog(x) {
  const isNew = !x.id;
  const ov = document.createElement('div'); ov.className = 'modal-ov';
  ov.innerHTML = `<div class="modal bi-nd" role="dialog" aria-modal="true"><h4>${isNew ? '인상 구절 메모' : '메모 고치기'}</h4>
    <blockquote class="bi-q"><b></b><span></span></blockquote>
    <textarea rows="4" maxlength="500" placeholder="이 말씀에서 받은 인상을 짧게 적어 보세요 (안 적어도 돼요)"></textarea>
    <div class="row bi-nd-btns"><button type="button" data-no>취소</button><button type="button" data-share>저장하고 공유</button><button type="button" class="primary" data-ok>저장</button></div></div>`;
  ov.querySelector('.bi-q b').textContent = x.ref;
  ov.querySelector('.bi-q span').textContent = x.quote;
  const ta = ov.querySelector('textarea'); ta.value = x.memo || '';
  const store = () => {
    const now = Date.now();
    const rec = { ...x, id: x.id || now.toString(36) + Math.random().toString(36).slice(2, 6), memo: ta.value.trim(), at: x.at || now, up: now };
    biNotes()[rec.id] = rec; biNoteSync();
    // 오늘의 묵상 「내 한 줄 남기기」로 글을 적어 저장하면 10 (일차마다 한 번)
    if (rec.med && rec.memo && typeof bamOnce === 'function') { const g = bamOnce('bi:mednote:' + rec.med, BAM_RULE.biNote); if (g) setTimeout(() => toast(`한 줄을 남겼어요 🎋 +${g}`, 'good'), 300); }
    return rec;
  };
  const after = () => {
    if (document.getElementById('bi-text')) biPaintHL();   // 본문 화면이면 형광펜으로 칠한다
    else if (document.getElementById('bi-notes')) renderBiNotes();
  };
  ov.querySelector('[data-no]').onclick = () => ov.remove();
  ov.querySelector('[data-ok]').onclick = () => { store(); ov.remove(); after(); if (typeof toast === 'function') toast('인상 구절을 저장했어요 · 기록 탭에서 볼 수 있어요'); };
  ov.querySelector('[data-share]').onclick = () => { const r = store(); ov.remove(); after(); biShare(r); };
  document.body.appendChild(ov);
  setTimeout(() => ta.focus(), 50);
}
async function biNoteDelete(id) {
  const x = biNotes()[id]; if (!x) return;
  if (!(await askConfirm(`「${x.ref}」 메모를 지울까요?`, { ok: '지우기', no: '취소' }))) return;
  biNotes()[id] = { id, del: true, up: Date.now() }; biNoteSync(); renderBiNotes();
}

// ---- 기록 탭 ----
function renderBiRecords() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop(); biSelHide();
  const ns = biNoteList(), last = ns[0];
  app.innerHTML = `<section class="panel"><h2>기록</h2>
    <button type="button" class="bi-frame" data-bi="notes">
      <span class="bf-ic">✏️</span>
      <span class="bf-tx"><b>인상 구절 <small>${ns.length}개</small></b>
        ${last ? `<span class="bf-last">${esc(last.ref)} · “${esc(last.quote.length > 40 ? last.quote.slice(0, 40) + '…' : last.quote)}”</span>` : '<span class="bf-last muted">아직 없어요. 본문에서 구절을 손가락으로 길게 눌러 고르면 메모할 수 있어요.</span>'}
      </span><span class="bf-go">›</span></button></section>`;
  window.scrollTo(0, 0);
}
function renderBiNotes() {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop(); biSelHide();
  const ns = biNoteList();
  const fmtD = (t) => { const d = new Date(t); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };
  app.innerHTML = `<section class="panel" id="bi-notes"><div class="det-head"><button class="back-btn" data-bi="recs" aria-label="기록으로" title="기록으로">←</button><h2>인상 구절 <small class="muted">${ns.length}개</small></h2></div>
    ${ns.length ? ns.map((x) => `<article class="bi-note">
      <div class="bn-h"><b>${esc(x.ref)}</b><small class="muted">${fmtD(x.at)} · ${x.day}일차</small></div>
      <blockquote>${esc(x.quote)}</blockquote>
      ${x.memo ? `<p class="bn-m">${esc(x.memo)}</p>` : ''}
      <div class="bn-b"><button type="button" data-bi="nopen:${x.id}">본문 보기</button><button type="button" data-bi="nshare:${x.id}">공유</button><button type="button" data-bi="nedit:${x.id}">고치기</button><button type="button" data-bi="ndel:${x.id}">지우기</button></div>
    </article>`).join('') : '<p class="muted">아직 저장한 인상 구절이 없어요. 말씀을 읽다가 마음에 남는 구절을 손가락으로 길게 눌러 범위를 고르고 떼면 「메모 저장」이 나와요.</p>'}
  </section>`;
  window.scrollTo(0, 0);
}
/* ============ 매일 성경: 오늘의 묵상 · 그때 세계는 (2026-12-22 1단계) ============
 * 오늘의 묵상: 읽기 확인을 누른 뒤 그 일차 본문 아래에 한 구절(본문에서 그대로 가져옴) + 생각해 볼 물음 + 한 줄 기도.
 *   BI_MED[일차] = [책, 장, 절, 물음, 기도]. 구절 글은 그날 본문 파일(bible/dNNN.json)에서 읽으므로 따로 적지 않는다.
 *   모두 Claude 초안(검수 전). 1단계는 1~52일. 나머지는 52일씩 이어서 만든다.
 * 그때 세계는: 성경을 읽는 순서대로 시대 구간을 나누고(BI_ERAS, at = 그 시대가 시작되는 [책, 장]),
 *   그 장을 읽는 날 읽기 확인 뒤에 「새 시대」 카드를 한 번 띄운다. 홈에는 「지금 읽는 시대」 한 줄.
 *   연대는 대략(「~경」)이고 학자마다 다른 곳은 그렇게 적는다. 퀴즈를 처음 맞히면 밤부 3. */
const BI_MED = {
  1: [1, 1, 31, '하나님이 「심히 좋다」 하신 세상과 나 자신을, 나는 오늘 어떤 눈으로 보고 있나요?', '저를 지으시고 좋다 하신 하나님, 오늘 만나는 사람과 세상을 주님의 눈으로 보게 하소서.'],
  2: [1, 6, 9, '모두가 다른 길로 갈 때 하나님과 「동행」한다는 것은 내 하루에서 어떤 모습일까요?', '세상의 흐름보다 주님의 걸음에 발을 맞추며 오늘을 걷게 하소서.'],
  3: [1, 12, 2, '내가 받은 복은 나에게서 멈춰 있나요, 다른 사람에게 흘러가고 있나요?', '받은 복을 움켜쥐지 않고 흘려보내는 복의 통로가 되게 하소서.'],
  4: [1, 15, 6, '아직 보이지 않는 약속을 믿는다는 것은 지금 나에게 무엇을 뜻할까요?', '눈에 보이는 형편보다 약속하신 말씀을 더 믿게 하소서.'],
  5: [1, 21, 1, '오래 기다리던 일이 이루어졌을 때, 나는 그 일 뒤에 계신 분을 기억하나요?', '더딘 시간 속에서도 말씀대로 행하시는 주님의 신실하심을 신뢰하게 하소서.'],
  6: [1, 22, 14, '내가 끝까지 붙잡고 내려놓지 못하는 것은 무엇인가요?', '가장 아끼는 것까지 주께 맡기며, 미리 준비하시는 하나님을 바라보게 하소서.'],
  7: [1, 25, 34, '당장의 배고픔 때문에 가볍게 여기고 있는 소중한 것은 없나요?', '눈앞의 것보다 오래도록 귀한 것을 소중히 여기는 마음을 주소서.'],
  8: [1, 28, 16, '외롭고 막막하다고 느꼈던 자리에도 하나님이 계셨던 순간이 있었나요?', '도망치는 길 위에서도 함께하시는 주님을 알아보는 눈을 주소서.'],
  9: [1, 32, 28, '하나님 앞에 끝까지 붙들고 씨름해야 할 나의 문제는 무엇인가요?', '복 주시기까지 주님을 놓지 않는 간절함을 주소서.'],
  10: [1, 33, 4, '두려워 미루고 있는 화해가 있나요? 먼저 내밀 수 있는 손은 무엇일까요?', '두려움을 넘어 먼저 다가가는 용기와 화해의 은혜를 주소서.'],
  11: [1, 39, 2, '억울하고 낯선 자리에서도 성실할 수 있는 힘은 어디에서 올까요?', '형편이 아니라 주님이 함께하심으로 형통한 사람이 되게 하소서.'],
  12: [1, 41, 16, '내 재능과 성과 앞에서 나는 공을 누구에게 돌리고 있나요?', '높아지는 순간에도 제가 아니라 주님을 드러내는 겸손을 주소서.'],
  13: [1, 45, 5, '지난날의 아픔을 하나님의 더 큰 그림 안에서 다시 볼 수 있을까요?', '상처를 원망이 아니라 주님의 섭리로 읽어 내는 눈을 주소서.'],
  14: [1, 48, 15, '지난 삶을 돌아볼 때 「나를 기르신 하나님」의 흔적은 어디에 있나요?', '지난날을 감사로 돌아보고, 남은 날을 믿음으로 맡기게 하소서.'],
  15: [1, 50, 20, '악을 선으로 바꾸시는 하나님을 믿는다면, 내가 용서해야 할 사람은 누구인가요?', '해를 선으로 바꾸시는 주님을 믿고 용서의 길을 걷게 하소서.'],
  16: [2, 3, 14, '「나는 못 합니다」라고 말하고 싶은 부르심 앞에서, 하나님은 어떤 분이신가요?', '제 부족함보다 스스로 계신 주님을 바라보며 순종하게 하소서.'],
  17: [2, 9, 16, '내 삶을 통해 드러나야 할 것은 내 이름인가요, 하나님의 이름인가요?', '굳어진 마음을 부드럽게 하시고, 제 삶이 주님의 이름을 드러내게 하소서.'],
  18: [2, 12, 13, '나를 지켜 준 「문설주의 피」 같은 은혜를 오늘 기억하고 있나요?', '값없이 받은 구원의 은혜를 날마다 잊지 않게 하소서.'],
  19: [2, 14, 14, '내가 애써 해결하려다 지친 문제를 주님께 맡길 수 있을까요?', '앞은 바다, 뒤는 적일 때에도 잠잠히 주님의 구원을 보게 하소서.'],
  20: [2, 16, 4, '내일을 걱정하며 오늘의 만나를 쌓아 두려 하지는 않나요?', '오늘 필요한 양식을 주시는 주님을 날마다 신뢰하게 하소서.'],
  21: [2, 20, 3, '하나님보다 먼저 내 마음의 첫 자리를 차지한 것은 무엇인가요?', '제 마음의 첫 자리를 오직 주님께 드리게 하소서.'],
  22: [2, 25, 8, '하나님이 머무실 자리를 내 하루 안에 마련하고 있나요?', '제 마음과 하루가 주님이 머무시는 성소가 되게 하소서.'],
  23: [2, 29, 45, '예배와 섬김의 목적이 「함께 계심」이라면, 나의 예배는 무엇을 향하고 있나요?', '형식보다 주님과의 만남을 구하는 예배자가 되게 하소서.'],
  24: [2, 33, 14, '무엇을 얻는 것보다 하나님이 「친히 함께 가시는 것」을 더 구하고 있나요?', '주님이 함께 가지 않으시면 한 걸음도 떼지 않는 마음을 주소서.'],
  25: [2, 34, 6, '실패한 뒤에도 다시 시작하게 하시는 하나님의 성품 가운데 오늘 내게 필요한 것은 무엇인가요?', '노하기를 더디 하시는 주님처럼 저도 이웃을 오래 참게 하소서.'],
  26: [2, 40, 34, '말씀대로 하나하나 순종한 끝에 영광이 임했어요. 나는 작은 순종을 어떻게 여기고 있나요?', '작은 일에 충성하며 주님의 영광을 기다리게 하소서.'],
  27: [3, 1, 4, '나 대신 드려진 제물을 생각하면 어떤 마음이 드나요?', '저를 위해 대신 값을 치르신 은혜를 감사로 기억하게 하소서.'],
  28: [3, 6, 13, '내 안의 믿음의 불이 꺼지지 않도록 날마다 지키는 일은 무엇인가요?', '제 마음의 제단에 불이 꺼지지 않게 하소서.'],
  29: [3, 11, 45, '거룩함은 내 식탁과 일상의 습관에서 어떤 모습이어야 할까요?', '일상의 작은 선택까지 주님께 구별된 삶이 되게 하소서.'],
  30: [3, 13, 46, '공동체 밖으로 밀려난 사람을 나는 어떻게 대하고 있나요?', '진 밖에 홀로 있는 이들에게 먼저 다가가는 마음을 주소서.'],
  31: [3, 16, 30, '깨끗하게 하신 은혜를 믿는다면, 오늘 내려놓아야 할 죄책감은 무엇인가요?', '정결하게 하신 은혜를 믿고 자유롭게 살게 하소서.'],
  32: [3, 19, 18, '오늘 「이웃」이 된 한 사람에게 구체적으로 할 수 있는 일은 무엇인가요?', '말이 아니라 행동으로 이웃을 내 몸처럼 사랑하게 하소서.'],
  33: [3, 23, 3, '나의 일주일에서 하나님과 함께 쉬는 시간은 어디에 있나요?', '쉼도 주님의 선물임을 알고, 일을 멈추고 안식을 누리게 하소서.'],
  34: [3, 25, 23, '내 것이라 여기던 것들이 사실 맡겨진 것이라면, 무엇이 달라질까요?', '소유한 사람이 아니라 맡은 청지기로 살게 하소서.'],
  35: [4, 2, 2, '내 계획과 관계의 한가운데에는 무엇이 있나요?', '모든 일의 한가운데 주님을 모시고 살게 하소서.'],
  36: [4, 5, 7, '사과로 끝내지 않고 바로잡아야 할 잘못이 있나요?', '잘못을 인정하고 끝까지 바로잡는 정직함을 주소서.'],
  37: [4, 6, 26, '오늘 축복의 말을 건넬 사람은 누구인가요?', '주님의 얼굴빛 아래 평강을 누리고, 그 복을 이웃에게 전하게 하소서.'],
  38: [4, 11, 23, '「이건 하나님도 어쩔 수 없다」고 단정해 버린 문제가 있나요?', '제 계산보다 크신 주님의 손을 신뢰하게 하소서.'],
  39: [4, 14, 24, '다수가 두려워할 때, 나는 어떤 보고를 하는 사람인가요?', '갈렙처럼 다른 마음으로 주님을 온전히 따르게 하소서.'],
  40: [4, 17, 8, '하나님이 세우신 자리를 내 힘으로 증명하려 애쓰고 있지는 않나요?', '마른 지팡이에도 꽃을 피우시는 주님께 제 자리를 맡기게 하소서.'],
  41: [4, 20, 12, '화가 날 때 나의 말과 행동은 하나님을 어떻게 드러내고 있나요?', '분노보다 순종으로 주님의 거룩함을 드러내게 하소서.'],
  42: [4, 23, 19, '사람의 말은 바뀌어도 바뀌지 않는 하나님의 약속 가운데 지금 붙잡을 것은 무엇인가요?', '변하지 않는 주님의 말씀 위에 제 삶을 세우게 하소서.'],
  43: [4, 26, 65, '한 세대가 지나도 끝까지 남는 믿음은 어떤 믿음일까요?', '끝까지 신실하게 남는 믿음을 주소서.'],
  44: [4, 27, 17, '내 뒤를 이을 사람을 위해 기도하고 준비하고 있나요?', '다음 세대를 세우고 길러 내는 일에 마음을 쏟게 하소서.'],
  45: [4, 32, 23, '미뤄 둔 약속이나 덮어 둔 잘못이 있나요?', '한 약속을 끝까지 지키는 정직한 사람이 되게 하소서.'],
  46: [4, 35, 11, '실수한 사람에게 내가 피할 곳이 되어 줄 수 있을까요?', '정의와 함께 긍휼을 베푸는 피난처 같은 사람이 되게 하소서.'],
  47: [5, 1, 31, '광야 같던 시간에 나를 안고 오신 흔적을 찾아볼 수 있나요?', '광야에서도 안아 주신 주님을 기억하며 오늘을 걷게 하소서.'],
  48: [5, 4, 9, '내가 경험한 하나님의 일을 누구에게 들려주고 있나요?', '받은 은혜를 잊지 않고 다음 세대에 전하게 하소서.'],
  49: [5, 6, 5, '오늘 하나님을 「힘을 다해」 사랑한다는 것은 어떤 행동일까요?', '마음과 성품과 힘을 다해 주님을 사랑하게 하소서.'],
  50: [5, 10, 12, '하나님이 내게 바라시는 것을 한 문장으로 말한다면 무엇일까요?', '경외와 사랑으로 주님의 길을 걷게 하소서.'],
  51: [5, 12, 7, '수고의 열매를 누구와 함께 기뻐하고 있나요?', '주신 복을 가족과 이웃과 함께 기뻐하게 하소서.'],
  52: [5, 15, 11, '내가 손을 펴야 할 이웃은 누구인가요?', '움켜쥔 손을 펴서 어려운 이웃과 나누게 하소서.'],  // 53~145일차(2027-01-01 초안)
  53: [5, 20, 1, '두려운 상황 앞에서 나는 무엇을 먼저 세어 보나요? 상대의 힘인가요, 함께하시는 하나님인가요?', '눈앞의 크기에 압도되지 않고 나와 함께하시는 주님을 먼저 기억하게 하소서.'],
  54: [5, 24, 19, '내 일터와 삶 속에서 「남겨 둔 곡식 한 뭇」은 누구를 위한 것일까요?', '다 거두지 않고 남겨 두는 너그러움으로 이웃을 돌보게 하소서.'],
  55: [5, 28, 2, '오늘 말씀을 듣고 순종하는 일이 나에게는 구체적으로 무엇일까요?', '말씀을 듣기만 하지 않고 순종하여 주님이 주시는 복을 누리게 하소서.'],
  56: [5, 30, 19, '오늘 내 앞에 놓인 작은 선택 가운데 「생명을 택하는」 길은 어느 쪽인가요?', '날마다의 선택 속에서 생명과 복의 길을 택하게 하소서.'],
  57: [5, 33, 27, '지치고 기댈 곳이 없다고 느낄 때, 나를 받치고 있는 「영원하신 팔」을 떠올려 본 적이 있나요?', '내 힘이 다할 때에도 영원하신 팔로 나를 붙드시는 주님께 기대게 하소서.'],
  58: [6, 1, 9, '오늘 내가 강하고 담대해야 할 자리는 어디인가요?', '어디로 가든지 함께하시는 주님을 의지하여 두려워하지 않게 하소서.'],
  59: [6, 5, 15, '내 삶의 주인이 누구인지 다시 묻는다면, 나는 어떤 자리에서 신을 벗어야 할까요?', '내가 선 곳이 거룩한 곳임을 알고 주님 앞에 겸손히 엎드리게 하소서.'],
  60: [6, 9, 14, '중요한 결정을 할 때 나는 하나님께 묻기 전에 먼저 판단하고 있지는 않나요?', '내 눈과 생각만 믿지 않고 먼저 주님께 묻는 사람이 되게 하소서.'],
  61: [6, 10, 14, '하나님이 나를 위해 싸우신다는 것을 경험한 순간이 있나요?', '나를 위해 싸우시는 주님을 신뢰하며 오늘의 싸움을 맡기게 하소서.'],
  62: [6, 14, 12, '나이나 형편을 핑계로 미루어 둔 「그 산지」는 무엇인가요?', '갈렙처럼 약속을 붙들고 끝까지 믿음으로 나아가게 하소서.'],
  63: [6, 20, 3, '내가 실수한 사람에게, 또는 실수한 나에게 피할 곳이 되어 주고 있나요?', '정죄보다 피난처가 되어 주는 넉넉한 마음을 주소서.'],
  64: [6, 21, 45, '하나님이 약속을 지키신 일 가운데 오늘 감사하고 싶은 것은 무엇인가요?', '하나도 어김없이 약속을 이루시는 주님을 신뢰하게 하소서.'],
  65: [6, 24, 15, '「나와 내 집은 여호와를 섬기겠노라」는 고백이 오늘 내 집에서는 어떤 모습일까요?', '나와 내 가정이 주님만 섬기기로 날마다 새롭게 결단하게 하소서.'],
  66: [7, 4, 14, '하나님이 「일어나라」 하시는데 내가 머뭇거리는 일은 무엇인가요?', '앞서 가시는 주님을 믿고 주저함 없이 일어나게 하소서.'],
  67: [7, 6, 12, '하나님이 보시는 나의 모습과 내가 생각하는 나의 모습은 어떻게 다른가요?', '나의 약함보다 나와 함께하시는 주님을 바라보게 하소서.'],
  68: [7, 8, 23, '내가 높아지고 싶은 자리에서 「여호와께서 다스리시리라」고 말할 수 있을까요?', '내가 주인 되려 하지 않고 주님이 다스리시도록 자리를 내어 드리게 하소서.'],
  69: [7, 10, 16, '다시 주님께 돌아가야 할 나의 「이방 신」은 무엇인가요?', '마음을 빼앗는 우상을 버리고 주님께로 돌아가게 하소서.'],
  70: [7, 13, 18, '이해할 수 없는 하나님의 일 앞에서 나는 어떻게 반응하나요?', '기묘하신 주님의 뜻을 다 알지 못해도 믿고 따르게 하소서.'],
  71: [7, 16, 28, '힘을 잃고 나서야 하나님을 찾게 된 적이 있나요?', '넘어진 자리에서도 다시 부르짖으면 들으시는 주님을 찾게 하소서.'],
  72: [7, 20, 26, '일이 뜻대로 되지 않을 때 나는 주님 앞에 나아가 울며 묻나요, 내 생각대로 밀고 나가나요?', '실패한 자리에서도 주님 앞에 엎드려 다시 길을 묻게 하소서.'],
  73: [8, 1, 16, '룻처럼 누군가의 곁을 끝까지 지키는 사랑을 나는 누구에게 보이고 있나요?', '어려운 때에도 곁을 떠나지 않는 신실한 사랑을 배우게 하소서.'],
  74: [9, 2, 30, '하나님을 존중히 여긴다는 것은 오늘 내 생활에서 어떤 모습일까요?', '주님을 존중히 여기는 마음으로 오늘을 살게 하소서.'],
  75: [9, 3, 10, '「말씀하옵소서 주의 종이 듣겠나이다」라고 기도할 조용한 시간이 나에게 있나요?', '분주한 소리 가운데서도 주님의 음성에 귀 기울이게 하소서.'],
  76: [9, 7, 12, '지금까지 나를 도우신 하나님을 기억할 나만의 「에벤에셀」은 무엇인가요?', '여기까지 도우신 주님을 기억하며 내일도 맡기게 하소서.'],
  77: [9, 12, 24, '하나님이 내게 행하신 큰일을 마지막으로 생각해 본 때는 언제인가요?', '주께서 행하신 큰일을 생각하며 진실한 마음으로 섬기게 하소서.'],
  78: [9, 15, 22, '나는 순종보다 「제사」를 앞세우고 있지는 않나요?', '겉모양의 헌신보다 온전한 순종을 기뻐하게 하소서.'],
  79: [9, 16, 7, '나는 사람의 외모를 보나요, 마음을 보려 하나요?', '중심을 보시는 주님 앞에서 정직한 마음을 지키게 하소서.'],
  80: [9, 18, 3, '요나단처럼 자기를 내어 주는 우정을 나는 누구와 나누고 있나요?', '내 것을 나누고 친구를 생명처럼 아끼는 사랑을 주소서.'],
  81: [9, 24, 6, '나에게 해를 끼친 사람에게 나는 어떤 마음을 품고 있나요?', '원수 갚는 일을 주님께 맡기고 선으로 악을 이기게 하소서.'],
  82: [9, 25, 33, '화가 날 때 지혜로운 말로 나를 막아 준 사람이 있었나요? 나도 그런 사람이 될 수 있을까요?', '분노로 일을 그르치지 않도록 지혜로운 말과 사람을 곁에 두게 하소서.'],
  83: [9, 30, 6, '모든 것이 무너진 것 같을 때 나는 무엇으로 힘을 얻나요?', '큰 어려움 가운데서도 주님을 힘입어 다시 일어서게 하소서.'],
  84: [10, 2, 1, '새로운 길 앞에서 먼저 하나님께 여쭙는 습관이 나에게 있나요?', '크고 작은 일마다 먼저 주님께 묻고 인도하심을 따르게 하소서.'],
  85: [10, 7, 18, '「내가 누구이관대」라는 다윗의 고백처럼, 나를 여기까지 이끄신 은혜를 떠올려 보세요.', '자격 없는 나를 여기까지 인도하신 은혜에 감사하며 살게 하소서.'],
  86: [10, 9, 7, '다윗이 므비보셋에게 베푼 은총처럼 내가 은혜를 베풀 사람은 누구인가요?', '받은 은혜를 기억하고 약한 이웃에게 은총을 베풀게 하소서.'],
  87: [10, 12, 13, '잘못을 지적받을 때 나는 변명하나요, 인정하나요?', '죄를 숨기지 않고 정직하게 고백하는 용기를 주소서.'],
  88: [10, 15, 26, '원하는 대로 되지 않을 때 「주의 처분대로」라고 맡길 수 있나요?', '내 뜻보다 주님의 뜻에 나를 맡기는 믿음을 주소서.'],
  89: [10, 16, 12, '억울한 말을 들을 때 나는 어떻게 반응하나요?', '억울함 속에서도 주님이 나의 형편을 보고 계심을 믿게 하소서.'],
  90: [10, 19, 7, '다른 사람의 마음을 위로하는 말을 건네야 할 사람이 곁에 있나요?', '상한 마음을 살피고 따뜻한 말로 위로하는 사람이 되게 하소서.'],
  91: [10, 22, 2, '요즘 나를 지키시는 하나님을 어떤 이름으로 부르고 싶나요?', '나의 반석이요 요새이신 주님 안에서 안전히 쉬게 하소서.'],
  92: [10, 24, 24, '값없이 드리는 헌신과 값을 치르는 헌신은 나에게 어떻게 다른가요?', '값없는 것으로 드리지 않고 마음을 다해 주님께 드리게 하소서.'],
  93: [11, 3, 9, '지금 내가 하나님께 구하는 것은 무엇인가요? 솔로몬처럼 「듣는 마음」을 구해 본 적이 있나요?', '내 욕심보다 선악을 분별하는 듣는 마음을 주소서.'],
  94: [11, 6, 12, '하나님을 위한 일을 하면서 정작 말씀대로 사는 일은 놓치고 있지 않나요?', '주님의 일과 함께 주님의 말씀대로 사는 삶을 놓치지 않게 하소서.'],
  95: [11, 8, 27, '하늘도 담지 못하시는 하나님이 오늘 나와 함께하신다는 것은 어떤 뜻일까요?', '크신 주님이 나의 작은 기도에 귀 기울이심을 감사하게 하소서.'],
  96: [11, 11, 4, '처음 믿음에서 조금씩 멀어지게 하는 것은 무엇인가요?', '작은 타협에 마음을 빼앗기지 않고 끝까지 온전한 마음을 지키게 하소서.'],
  97: [11, 12, 8, '나는 어떤 사람의 조언에 더 귀를 기울이나요? 듣기 좋은 말인가요, 지혜로운 말인가요?', '듣기 좋은 말보다 지혜로운 권면에 귀 기울이게 하소서.'],
  98: [11, 15, 14, '다른 것은 부족해도 「일평생 온전한 마음」을 지킨다는 것은 어떤 모습일까요?', '부족함이 많아도 주님을 향한 마음만은 온전하게 지키게 하소서.'],
  99: [11, 18, 21, '나는 어떤 일에서 「두 사이에서 머뭇거리고」 있나요?', '머뭇거림을 멈추고 주님만 따르기로 분명히 결단하게 하소서.'],
  100: [11, 19, 12, '요란한 바람과 불 속이 아니라 「세미한 소리」로 말씀하시는 하나님을 듣기 위해 나는 무엇을 멈춰야 할까요?', '지치고 낙심한 때에 세미한 음성으로 다시 일으키시는 주님을 듣게 하소서.'],
  101: [11, 21, 29, '잘못을 깨달았을 때 낮아지는 것을 하나님이 귀하게 보신다는 것은 나에게 어떤 위로가 되나요?', '교만을 내려놓고 주님 앞에 겸비한 마음을 갖게 하소서.'],
  102: [12, 2, 9, '믿음의 선배에게 이어받고 싶은 것은 무엇인가요?', '앞서 간 믿음의 사람들이 남긴 영감을 갑절로 이어받게 하소서.'],
  103: [12, 4, 2, '「네 집에 무엇이 있느냐」는 물음에 나는 무엇이라고 대답할 수 있을까요?', '작고 보잘것없어 보이는 것도 주님 손에 드려 쓰임받게 하소서.'],
  104: [12, 6, 16, '두려울 때 나와 함께한 이가 더 많다는 것을 보는 「눈」이 열린 적이 있나요?', '보이는 형편 너머에서 나를 지키시는 주님을 보는 눈을 열어 주소서.'],
  105: [12, 10, 31, '열심은 있지만 마음을 다하지 못한 일이 나에게도 있나요?', '겉의 열심보다 마음을 다해 주님의 길로 행하게 하소서.'],
  106: [12, 12, 2, '좋은 스승이 곁에 있을 때와 없을 때 나의 믿음은 어떻게 다른가요?', '사람에게 기대는 믿음이 아니라 주님께 뿌리내린 믿음으로 서게 하소서.'],
  107: [12, 14, 3, '나는 「정직히 행하였으나」 놓치고 있는 작은 산당은 무엇인가요?', '큰 것만이 아니라 작은 부분까지 주님 앞에 정직하게 하소서.'],
  108: [12, 18, 5, '어려울 때 나는 제일 먼저 누구를 의지하나요?', '어떤 형편에서도 먼저 주님을 의지하는 믿음을 주소서.'],
  109: [12, 19, 14, '히스기야처럼 걱정되는 편지를 하나님 앞에 펴 놓아 본 적이 있나요?', '근심거리를 혼자 붙들지 않고 주님 앞에 펴 놓고 기도하게 하소서.'],
  110: [12, 22, 19, '말씀을 읽을 때 내 마음이 부드러워져 반응한 적이 있나요?', '말씀 앞에서 마음이 부드러워지고 겸손히 반응하게 하소서.'],
  111: [12, 25, 29, '모든 것을 잃은 것 같은 자리에서도 남은 소망은 무엇인가요?', '무너진 자리에서도 끝내 회복하시는 주님의 신실하심을 바라게 하소서.'],
  112: [13, 4, 10, '야베스처럼 솔직하게 구하고 싶은 기도 제목은 무엇인가요?', '복을 구하는 기도 속에서도 주님의 손이 나와 함께하시기를 먼저 구하게 하소서.'],
  113: [13, 6, 32, '찬양으로 섬기는 사람처럼, 나도 맡은 자리에서 「차례대로」 섬기고 있나요?', '맡겨 주신 자리에서 묵묵히 성실하게 섬기게 하소서.'],
  114: [13, 11, 9, '다윗이 점점 강성해진 이유가 「함께하심」이라면, 나의 힘은 어디서 오나요?', '내 능력보다 함께하시는 주님으로 날마다 강해지게 하소서.'],
  115: [13, 12, 32, '「시세를 알고 마땅히 행할 것을 아는」 지혜가 오늘 나에게 필요한 곳은 어디인가요?', '때를 분별하고 마땅히 행할 바를 아는 지혜를 주소서.'],
  116: [13, 16, 34, '오늘 나는 무엇을 감사의 제목으로 삼을 수 있을까요?', '선하시고 인자하심이 영원하신 주님께 날마다 감사하게 하소서.'],
  117: [13, 22, 13, '맡겨진 일 앞에서 강하고 담대해야 할 이유는 무엇인가요?', '두려움과 놀람을 이기고 맡기신 일을 성실히 감당하게 하소서.'],
  118: [13, 25, 8, '크든 작든, 스승이든 제자든 함께 섬긴다는 것은 어떤 모습일까요?', '높고 낮음을 따지지 않고 함께 섬기는 공동체가 되게 하소서.'],
  119: [13, 29, 14, '내가 드리는 것도 사실은 주님께 받은 것이라는 고백이 나에게 있나요?', '모든 것이 주님께로 왔음을 알고 기쁨으로 돌려드리게 하소서.'],
  120: [14, 5, 13, '함께 한 소리로 찬양할 때 하나님이 기뻐하신다면, 나는 어떤 공동체의 한 소리가 될 수 있을까요?', '서로 한마음 되어 주님을 찬양하는 공동체가 되게 하소서.'],
  121: [14, 7, 14, '스스로 낮추고 기도하며 악한 길에서 떠나야 할 부분은 무엇인가요?', '겸손히 기도하며 돌이켜 주님의 고치심을 경험하게 하소서.'],
  122: [14, 15, 2, '하나님을 찾는 마음이 식어 갈 때 나는 어떻게 다시 찾나요?', '주님을 찾으면 만나 주시는 약속을 붙들고 날마다 찾게 하소서.'],
  123: [14, 16, 9, '하나님 앞에 「온전한 마음」은 어떤 모습일까요?', '온 땅을 두루 살피시는 주님 앞에 마음을 온전히 드리게 하소서.'],
  124: [14, 20, 12, '어찌할 줄 모를 때 「오직 주만 바라본」 적이 있나요?', '해결책이 보이지 않을 때에도 눈을 들어 주님만 바라보게 하소서.'],
  125: [14, 24, 2, '좋은 영향을 주던 사람이 떠난 뒤에도 나는 믿음을 지킬 수 있을까요?', '사람에게 기대지 않고 끝까지 주님 앞에 바로 서게 하소서.'],
  126: [14, 26, 16, '잘될 때 찾아오는 교만을 나는 어떻게 경계하고 있나요?', '강성할 때에도 마음이 높아지지 않고 겸손하게 하소서.'],
  127: [14, 30, 9, '주님께로 돌아가는 사람을 은혜롭고 자비롭게 맞으시는 하나님을 어떻게 느끼나요?', '돌아오는 자를 외면치 않으시는 주님께 주저함 없이 돌아가게 하소서.'],
  128: [14, 33, 12, '깊은 환난 속에서 겸손히 기도한 므낫세처럼, 나도 다시 돌아갈 수 있을까요?', '아무리 멀리 있어도 겸손히 기도하는 자를 받으시는 주님께 돌아가게 하소서.'],
  129: [15, 3, 11, '새로 시작하는 기쁨 속에서 나는 누구에게 먼저 감사하나요?', '새로운 시작 앞에서 선하시고 인자하신 주님을 먼저 찬양하게 하소서.'],
  130: [15, 7, 10, '에스라처럼 말씀을 연구하고, 행하고, 가르치기로 마음먹은 적이 있나요?', '말씀을 배우고 살고 나누기로 마음을 정하게 하소서.'],
  131: [15, 8, 22, '하나님의 선한 손이 나를 도우신다는 것을 어디에서 경험하나요?', '주님을 찾는 자에게 베푸시는 선한 손을 의지하게 하소서.'],
  132: [16, 2, 20, '반대와 비웃음 앞에서 「하늘의 하나님이 형통케 하시리니」라고 말할 수 있을까요?', '사람들의 말에 흔들리지 않고 주님이 이루실 것을 믿고 일어나 건축하게 하소서.'],
  133: [16, 6, 9, '두려움 때문에 손을 놓고 싶은 일이 있나요?', '약해지는 내 손을 주님께서 힘 있게 하소서.'],
  134: [16, 8, 10, '나에게 「여호와를 기뻐하는 것이 힘」이 되는 순간은 언제인가요?', '근심 대신 주님을 기뻐하는 것으로 힘을 얻게 하소서.'],
  135: [16, 10, 39, '하나님의 전, 곧 공동체를 「버리지 않기로」 다짐하는 일은 나에게 무엇일까요?', '주님의 공동체를 소홀히 하지 않고 함께 세워 가게 하소서.'],
  136: [17, 2, 17, '내가 받은 자리와 사랑을 나는 어떤 마음으로 받아들이나요?', '주신 자리를 자랑하지 않고 주님의 뜻을 위해 쓰게 하소서.'],
  137: [17, 4, 14, '「이때를 위함이 아닌지」 생각해 보게 되는 나의 자리는 어디인가요?', '주님이 나를 이 자리에 두신 이유를 알고 용기 있게 행하게 하소서.'],
  138: [18, 1, 21, '모든 것을 잃었을 때에도 「주신 자도 여호와시요」라고 고백할 수 있을까요?', '주신 분도 거두신 분도 주님이심을 알고 어떤 형편에서도 찬송하게 하소서.'],
  139: [18, 6, 14, '괴로움 속에 있는 친구에게 나는 정죄의 말을 하나요, 곁을 지키나요?', '고통받는 이웃을 판단하기보다 곁에서 함께 아파하게 하소서.'],
  140: [18, 14, 14, '끝이 보이지 않는 어려움 속에서 나는 무엇을 붙들고 기다리나요?', '길고 힘든 날들 속에서도 주님이 건지실 때를 참고 기다리게 하소서.'],
  141: [18, 19, 25, '「나의 구속자가 살아 계시니」라는 고백이 오늘 나에게 주는 힘은 무엇인가요?', '살아 계신 구속자를 바라보며 절망 속에서도 소망을 붙들게 하소서.'],
  142: [18, 23, 10, '하나님이 나의 가는 길을 아신다는 것이 지금 나에게 어떤 위로가 되나요?', '연단의 길에서도 정금같이 나오게 하실 주님을 신뢰하게 하소서.'],
  143: [18, 28, 28, '내가 찾는 지혜는 어디에서 시작되나요?', '주님을 경외함이 지혜의 시작임을 알고 악을 떠나게 하소서.'],
  144: [18, 37, 14, '가만히 서서 하나님이 지으신 것을 깊이 생각해 본 적이 언제인가요?', '분주함을 멈추고 주님의 기묘한 일을 묵상하게 하소서.'],
  145: [18, 42, 5, '귀로 듣던 하나님을 「눈으로 뵙는」 경험은 어떤 것일까요?', '소문으로만 알던 주님을 삶 속에서 직접 만나 알게 하소서.'],
  // 시편(146~164일차, 2027-01-01: 시편부터 시작한 사용자에게 묵상이 안 떴음)
  146: [19, 1, 2, '오늘 내 마음이 가장 즐겨 머무는 곳은 어디인가요?', '주의 말씀을 즐거워하며 밤낮으로 묵상하는 사람이 되게 하소서.'],
  147: [19, 16, 8, '주님을 늘 내 앞에 모신다면, 오늘 흔들리던 일 가운데 무엇이 달라질까요?', '어떤 일 앞에서도 주님을 내 앞에 모시고 흔들리지 않게 하소서.'],
  148: [19, 23, 1, '「부족함이 없다」고 고백하기 어려운 부분이 지금 내 삶 어디에 있나요?', '나의 목자 되신 주님, 모자라 보이는 자리에서도 주님으로 만족하게 하소서.'],
  149: [19, 32, 5, '하나님께 아직 털어놓지 못한 마음의 짐은 무엇인가요?', '숨기지 않고 주님께 고백하여 용서의 기쁨을 누리게 하소서.'],
  150: [19, 42, 5, '낙심될 때 나는 주로 어디에 마음을 기대나요?', '낙심하는 내 영혼이 다시 주님을 바라고 찬송하게 하소서.'],
  151: [19, 46, 10, '바쁘고 시끄러운 하루 속에서 「가만히 있어」 하나님을 아는 시간은 언제인가요?', '분주함을 멈추고 잠잠히 주님이 하나님 되심을 알게 하소서.'],
  152: [19, 51, 10, '하나님께 새롭게 해 달라고 구해야 할 내 마음의 모습은 무엇인가요?', '정한 마음을 창조하시고 정직한 영을 새롭게 하소서.'],
  153: [19, 62, 1, '내 영혼이 잠잠히 기다리는 대상은 정말 하나님인가요?', '조급한 마음을 내려놓고 주님만 잠잠히 바라게 하소서.'],
  154: [19, 73, 28, '「하나님께 가까이 함이 복」이라는 고백이 오늘 내 선택에 어떻게 나타날까요?', '다른 사람의 형통을 부러워하기보다 주께 가까이 있는 것을 복으로 알게 하소서.'],
  155: [19, 77, 11, '지난날 하나님이 행하신 일 가운데 오늘 다시 떠올리고 싶은 것은 무엇인가요?', '주께서 행하신 일을 기억하며 오늘의 어려움을 이기게 하소서.'],
  156: [19, 84, 10, '하나님과 함께하는 하루가 다른 천 날보다 낫다고 느낀 적이 있나요?', '주님의 집에 머무는 기쁨을 무엇과도 바꾸지 않게 하소서.'],
  157: [19, 90, 12, '내게 남은 날을 헤아린다면, 오늘 꼭 해야 할 일은 무엇일까요?', '우리 날 계수함을 가르치사 지혜로운 마음을 얻게 하소서.'],
  158: [19, 103, 2, '오늘 잊지 않고 감사해야 할 하나님의 은택은 무엇인가요?', '주께서 베푸신 모든 은택을 잊지 않고 찬송하게 하소서.'],
  159: [19, 107, 1, '오늘 하루, 하나님의 선하심을 어디에서 발견했나요?', '선하시고 인자하심이 영원하신 주님께 날마다 감사하게 하소서.'],
  160: [19, 118, 24, '평범해 보이는 오늘을 「여호와의 정하신 날」로 받아들인다면 무엇이 달라질까요?', '주께서 주신 오늘을 기뻐하고 즐거워하게 하소서.'],
  161: [19, 119, 105, '요즘 내 발걸음을 비추는 말씀은 무엇인가요?', '주의 말씀이 내 발에 등이요 내 길에 빛이 되게 하소서.'],
  162: [19, 121, 1, '도움이 필요할 때 나는 먼저 어디를 바라보나요?', '천지를 지으신 주님께서 나의 도움이심을 믿고 의지하게 하소서.'],
  163: [19, 139, 23, '하나님께 살펴보아 달라고 맡겨야 할 내 마음의 생각은 무엇인가요?', '나를 살피시고 내 마음을 아시는 주님, 영원한 길로 인도하소서.'],
  164: [19, 150, 6, '오늘 내 호흡으로 드릴 수 있는 찬양은 무엇인가요?', '호흡이 있는 동안 날마다 주님을 찬양하게 하소서.'],
  // 165~312일차(2027-01-01 초안)
  165: [20, 4, 23, '요즘 내 마음에 무엇이 흘러들고 있나요? 지켜야 할 것은 무엇인가요?', '무엇보다 내 마음을 지켜 생명의 근원이 맑게 흐르게 하소서.'],
  166: [20, 9, 10, '지혜의 근본이 하나님을 경외하는 것이라면, 오늘 나의 지혜는 어디서 시작하나요?', '주님을 경외함으로 참된 지혜와 명철을 얻게 하소서.'],
  167: [20, 16, 9, '내 계획과 하나님의 인도하심이 다를 때 나는 어떻게 하나요?', '내가 길을 계획해도 걸음을 인도하시는 주님께 맡기게 하소서.'],
  168: [20, 18, 21, '오늘 내가 한 말은 사람을 살리는 말이었나요?', '죽이는 말이 아니라 생명을 주는 말을 하게 하소서.'],
  169: [20, 27, 17, '나를 날카롭게 빛나게 해 주는 친구는 누구인가요? 나는 누구에게 그런 친구인가요?', '서로 빛나게 하는 좋은 벗을 주시고 나도 그런 벗이 되게 하소서.'],
  170: [20, 28, 13, '숨기고 싶은 허물을 고백하는 일이 나에게 어려운 이유는 무엇인가요?', '죄를 숨기지 않고 자복하여 불쌍히 여기심을 받게 하소서.'],
  171: [21, 3, 1, '지금 나에게는 어떤 「때」가 주어져 있나요?', '모든 일에 때가 있음을 알고 주님의 때를 기다리게 하소서.'],
  172: [21, 12, 1, '청년의 때든 지금이든, 창조주를 기억한다는 것은 나에게 무엇인가요?', '곤고한 날이 이르기 전에 창조주를 기억하며 살게 하소서.'],
  173: [22, 2, 4, '나를 향한 하나님의 사랑을 「깃발」처럼 느껴 본 적이 있나요?', '나를 향해 펼치신 주님의 사랑을 날마다 누리게 하소서.'],
  174: [23, 1, 18, '주홍 같은 죄도 눈과 같이 희게 하신다는 초대 앞에서 나는 무엇을 내려놓아야 할까요?', '변론하자 부르시는 주님께 나아가 정결하게 되게 하소서.'],
  175: [23, 6, 8, '「누가 우리를 위하여 갈꼬」라는 물음에 나는 어떻게 대답하고 싶나요?', '주님의 부르심 앞에서 「내가 여기 있나이다」라고 응답하게 하소서.'],
  176: [23, 9, 6, '우리에게 오신 아기의 이름들 가운데 오늘 내게 가장 필요한 이름은 무엇인가요?', '기묘자, 모사, 평강의 왕이신 주님이 내 삶을 다스리게 하소서.'],
  177: [23, 14, 24, '하나님이 뜻하신 것은 반드시 이루어진다는 것이 나에게 어떤 위로가 되나요?', '주님의 계획이 반드시 이루어짐을 믿고 평안히 맡기게 하소서.'],
  178: [23, 25, 1, '하나님이 행하신 기사를 떠올리며 찬송할 제목은 무엇인가요?', '옛적에 정하신 뜻을 성실함과 진실함으로 이루시는 주님을 찬송하게 하소서.'],
  179: [23, 26, 3, '내 마음이 주님을 신뢰할 때 누리는 평강은 어떤 것인가요?', '심지가 견고하여 주님을 신뢰함으로 온전한 평강을 누리게 하소서.'],
  180: [23, 30, 15, '「돌이켜 조용히 있어야」 하는데 분주하게 달려가고 있는 일은 무엇인가요?', '잠잠하고 신뢰하는 것이 힘이 되는 줄 알고 주님 안에서 쉬게 하소서.'],
  181: [23, 35, 8, '내 삶에 「거룩한 길」이 열린다면 그 길은 어디로 향할까요?', '광야 같은 날에도 주님이 여신 거룩한 길로 걷게 하소서.'],
  182: [23, 40, 31, '지쳐서 더는 못 가겠다고 느낄 때 새 힘은 어디에서 오나요?', '주님을 앙망하여 독수리처럼 새 힘을 얻게 하소서.'],
  183: [23, 43, 1, '하나님이 내 이름을 부르시며 「너는 내 것이라」 하실 때 나는 어떤 마음이 드나요?', '나를 지명하여 부르신 주님 안에서 두려워하지 않게 하소서.'],
  184: [23, 46, 4, '나를 안고 업고 품으시는 하나님을 어디서 경험했나요?', '백발이 되기까지 나를 품고 구하시는 주님께 평생 기대게 하소서.'],
  185: [23, 49, 15, '어머니보다 더 나를 잊지 않으시는 하나님의 사랑이 오늘 어떻게 다가오나요?', '나를 손바닥에 새기신 주님의 사랑을 잊지 않게 하소서.'],
  186: [23, 53, 5, '그가 찔림은 나의 허물 때문이라는 고백 앞에서 나는 어떤 마음이 드나요?', '나를 위해 상하신 주님의 사랑으로 나음을 입게 하소서.'],
  187: [23, 58, 6, '하나님이 기뻐하시는 「금식」은 내 삶에서 어떤 모습일까요?', '형식적인 경건보다 이웃의 멍에를 풀어 주는 삶을 살게 하소서.'],
  188: [23, 64, 8, '토기장이이신 하나님 손에 나를 맡긴다는 것은 무엇일까요?', '주님의 손에서 빚어지는 진흙으로 기꺼이 나를 맡기게 하소서.'],
  189: [24, 1, 5, '나를 지으시기 전부터 아셨다는 하나님의 말씀이 나에게 어떤 의미인가요?', '나를 아시고 부르신 주님 앞에서 작다고 핑계하지 않게 하소서.'],
  190: [24, 6, 16, '「옛적 길 곧 선한 길」로 돌아가야 할 부분은 무엇인가요?', '길에 서서 선한 길을 찾아 그리로 행하여 쉼을 얻게 하소서.'],
  191: [24, 9, 24, '나는 무엇을 자랑하며 살고 있나요?', '지혜나 힘이나 부가 아니라 주님을 아는 것을 자랑하게 하소서.'],
  192: [24, 10, 23, '내 걸음을 내가 정할 수 없다고 느낀 때가 있었나요?', '걸음을 지도하시는 주님께 나의 길을 맡기게 하소서.'],
  193: [24, 15, 16, '말씀을 「먹는」 것처럼 기쁨으로 받아들인 적이 있나요?', '주의 말씀을 얻어 먹고 마음의 기쁨과 즐거움으로 삼게 하소서.'],
  194: [24, 17, 8, '가뭄 같은 때에도 잎이 푸른 나무처럼 살려면 내 뿌리는 어디에 있어야 할까요?', '물가에 심긴 나무처럼 주님께 뿌리를 내리고 살게 하소서.'],
  195: [24, 23, 29, '말씀이 나의 굳은 마음을 깨뜨린 적이 있나요?', '불 같고 방망이 같은 말씀으로 내 마음을 새롭게 하소서.'],
  196: [24, 24, 7, '하나님을 아는 「마음」을 주시겠다는 약속을 나는 어떻게 받나요?', '주님을 아는 마음을 주셔서 전심으로 돌아가게 하소서.'],
  197: [24, 29, 11, '하나님이 나를 향해 품으신 「평안의 생각」을 믿기 어려운 때는 언제인가요?', '재앙이 아닌 평안과 소망을 주시려는 주님의 계획을 신뢰하게 하소서.'],
  198: [24, 31, 3, '영원한 사랑으로 나를 사랑하신다는 말씀을 오늘 어떻게 받아들이나요?', '인자함으로 나를 이끄시는 주님의 영원한 사랑 안에 머물게 하소서.'],
  199: [24, 33, 3, '하나님께 「부르짖으라」는 초대에 나는 무엇을 가지고 나아가고 싶나요?', '부르짖는 자에게 크고 비밀한 일을 보이시는 주님께 기도하게 하소서.'],
  200: [24, 35, 14, '세대를 넘어 지켜 온 레갑 자손의 순종에서 나는 무엇을 배우나요?', '작은 약속도 끝까지 지키는 신실함을 주소서.'],
  201: [24, 38, 13, '깊은 웅덩이에 빠진 누군가를 위해 내가 내밀 수 있는 줄은 무엇인가요?', '어려움에 빠진 이웃을 외면하지 않고 건져 내는 손이 되게 하소서.'],
  202: [24, 42, 6, '좋든 싫든 하나님의 말씀을 따르겠다는 고백을 나는 할 수 있을까요?', '내 마음에 들든 들지 않든 주님의 목소리에 순종하게 하소서.'],
  203: [24, 45, 5, '나를 위해 큰일을 찾는 마음이 나를 지치게 하고 있지는 않나요?', '큰일을 욕심내기보다 주님이 지키시는 생명에 감사하게 하소서.'],
  204: [24, 50, 34, '나를 구속하시는 분이 강하시다는 것이 지금 나에게 어떤 힘이 되나요?', '강하신 구속자께서 나의 원통함을 풀어 주심을 믿게 하소서.'],
  205: [24, 51, 15, '온 세상을 지으신 하나님의 지혜와 능력을 어디서 느끼나요?', '세계를 지으시고 하늘을 펴신 주님의 능력을 의지하게 하소서.'],
  206: [25, 3, 23, '아침마다 새로운 하나님의 자비를 오늘 아침 어디서 발견했나요?', '아침마다 새로우신 주님의 성실하심을 날마다 경험하게 하소서.'],
  207: [26, 3, 17, '나는 누군가를 위해 「파수꾼」처럼 깨어 있나요?', '맡기신 사람들을 위해 깨어 기도하는 파수꾼이 되게 하소서.'],
  208: [26, 6, 10, '「내가 여호와인 줄 알리라」는 말씀이 어려운 일 속에서 나에게 어떤 뜻인가요?', '어떤 일을 통해서든 주님이 하나님이심을 알게 하소서.'],
  209: [26, 11, 19, '굳은 마음을 제하고 부드러운 마음을 주신다는 약속이 필요한 곳은 어디인가요?', '돌 같은 마음을 제하시고 살처럼 부드러운 마음을 주소서.'],
  210: [26, 14, 6, '우상과 가증한 것에서 얼굴을 돌이켜야 할 부분은 무엇인가요?', '마음속의 우상에서 돌이켜 주님만 바라보게 하소서.'],
  211: [26, 16, 60, '내가 잊어버린 언약을 하나님은 기억하신다는 것이 나에게 어떤 위로가 되나요?', '나의 배신에도 언약을 기억하시는 주님의 신실하심을 찬양하게 하소서.'],
  212: [26, 18, 32, '죽을 자가 죽는 것을 기뻐하지 않으시는 하나님 앞에서 돌이킬 것은 무엇인가요?', '돌이켜 살라 하시는 주님께 오늘 돌아가게 하소서.'],
  213: [26, 22, 30, '무너진 곳을 막아설 한 사람, 나는 어디에서 그런 사람이 될 수 있을까요?', '무너진 데를 막아서는 한 사람으로 나를 세워 주소서.'],
  214: [26, 24, 24, '슬픔을 당한 에스겔처럼, 나의 삶이 누군가에게 표징이 되고 있나요?', '기쁠 때나 슬플 때나 나의 삶이 주님을 보여 주게 하소서.'],
  215: [26, 28, 2, '내 마음이 높아져 스스로를 신처럼 여기고 있는 부분은 없나요?', '교만을 버리고 사람 됨의 자리에서 겸손히 주님을 섬기게 하소서.'],
  216: [26, 33, 11, '하나님이 나에게 「돌이키라」 하시는 것은 무엇인가요?', '악인의 죽음을 기뻐하지 않으시는 주님께 돌이켜 살게 하소서.'],
  217: [26, 36, 26, '하나님이 주시는 새 마음과 새 영을 구한다면 무엇이 달라지기를 바라나요?', '새 마음과 새 영을 주셔서 주님의 길로 행하게 하소서.'],
  218: [26, 37, 5, '마른 뼈처럼 메말라 보이는 내 삶의 영역은 어디인가요?', '마른 뼈에도 생기를 불어넣으시는 주님이 나를 다시 살리소서.'],
  219: [26, 40, 4, '말씀을 「눈으로 보고 귀로 듣고 마음에 두는」 일을 나는 어떻게 하고 있나요?', '주님이 보여 주시는 것을 마음에 새기고 전하게 하소서.'],
  220: [26, 43, 5, '하나님의 영광이 가득한 곳을 그려 본다면, 나의 삶은 어떤 모습이어야 할까요?', '주님의 영광이 내 삶에 가득하게 하소서.'],
  221: [26, 47, 9, '성전에서 흘러나온 물처럼 내가 가는 곳에 생명이 살아나고 있나요?', '주님께로부터 흐르는 생명의 강이 나를 통해 흘러가게 하소서.'],
  222: [27, 1, 8, '세상과 타협하지 않기 위해 내가 「뜻을 정해야」 할 일은 무엇인가요?', '다니엘처럼 뜻을 정하여 나를 더럽히지 않게 하소서.'],
  223: [27, 3, 18, '「그리 아니하실지라도」 지킬 믿음이 나에게 있나요?', '원하는 대로 되지 않아도 주님만 섬기는 믿음을 주소서.'],
  224: [27, 6, 10, '위협 앞에서도 「전에 하던 대로」 기도한 다니엘처럼, 나의 기도 습관은 어떤가요?', '어떤 형편에서도 날마다 주님 앞에 무릎 꿇는 기도를 지키게 하소서.'],
  225: [27, 9, 18, '내 의가 아니라 하나님의 긍휼을 의지하고 드리는 기도는 어떤 기도일까요?', '나의 의가 아닌 주님의 크신 긍휼을 의지하여 기도하게 하소서.'],
  226: [27, 12, 3, '지혜로운 사람은 별처럼 빛난다는데, 나는 누구를 옳은 데로 이끌고 있나요?', '많은 사람을 옳은 데로 돌아오게 하는 빛나는 삶을 살게 하소서.'],
  227: [28, 6, 3, '「힘써 여호와를 알자」는 말씀을 오늘 어떻게 실천할 수 있을까요?', '새벽빛같이 일정하게 오시는 주님을 힘써 알아 가게 하소서.'],
  228: [28, 11, 4, '사랑의 줄로 나를 이끄신 하나님을 언제 느꼈나요?', '사람의 줄, 사랑의 줄로 나를 이끄시는 주님을 따르게 하소서.'],
  229: [29, 2, 13, '옷이 아니라 마음을 찢고 돌아간다는 것은 어떤 것일까요?', '겉모습이 아닌 마음을 찢고 자비로우신 주님께 돌아가게 하소서.'],
  230: [30, 5, 24, '내 삶에서 정의와 공의가 「물같이, 하수같이」 흐르려면 무엇이 필요할까요?', '예배와 삶이 나뉘지 않고 정의와 공의가 흐르게 하소서.'],
  231: [31, 1, 3, '마음이 교만하여 스스로 안전하다고 여기는 부분은 없나요?', '교만이 나를 속이지 않도록 겸손히 주님을 의지하게 하소서.'],
  232: [32, 2, 2, '깊은 물속 같은 곤경에서 부르짖은 기도가 있나요?', '어떤 깊은 곳에서도 부르짖으면 들으시는 주님께 기도하게 하소서.'],
  233: [33, 6, 8, '공의를 행하고 인자를 사랑하고 겸손히 하나님과 함께 행하는 것 가운데 오늘 나에게 가장 필요한 것은 무엇인가요?', '공의와 인자와 겸손으로 주님과 동행하게 하소서.'],
  234: [35, 3, 18, '모든 것이 없어도 「여호와를 인하여 즐거워하는」 믿음은 어디서 오나요?', '없는 것을 세지 않고 주님으로 인해 기뻐하게 하소서.'],
  235: [36, 3, 17, '하나님이 나로 인하여 기뻐 노래하신다는 말씀을 믿을 수 있나요?', '나를 기뻐하시며 잠잠히 사랑하시는 주님 안에서 안식하게 하소서.'],
  236: [38, 4, 6, '힘이나 능력이 아닌 하나님의 영으로 되는 일은 나에게 무엇인가요?', '내 힘과 능력이 아니라 주님의 영으로 일하게 하소서.'],
  237: [38, 9, 9, '겸손하여 나귀를 타고 오시는 왕을 나는 어떻게 맞이하고 있나요?', '겸손히 오신 왕을 기쁨으로 맞이하며 따르게 하소서.'],
  238: [39, 3, 10, '하나님을 시험해 보라는 초대 앞에서 나는 무엇을 드릴 수 있을까요?', '하늘 문을 여시는 주님을 신뢰하며 온전히 드리게 하소서.'],
  239: [40, 4, 4, '오늘 나를 살게 하는 「떡」은 무엇인가요? 말씀으로 사는 시간은 얼마나 되나요?', '떡으로만이 아니라 주님의 입에서 나오는 말씀으로 살게 하소서.'],
  240: [40, 6, 33, '나는 무엇을 「먼저」 구하며 하루를 시작하나요?', '염려를 내려놓고 먼저 주님의 나라와 의를 구하게 하소서.'],
  241: [40, 7, 12, '오늘 남에게 대접받고 싶은 대로 먼저 대접할 사람은 누구인가요?', '내가 받고 싶은 사랑을 먼저 이웃에게 베풀게 하소서.'],
  242: [40, 11, 28, '지금 내가 지고 있는 무거운 짐은 무엇인가요? 주님께 가져가 본 적이 있나요?', '수고하고 무거운 짐을 주님께 내려놓고 참된 쉼을 얻게 하소서.'],
  243: [40, 13, 23, '말씀이 내 마음에 떨어질 때, 나는 어떤 밭인가요?', '말씀을 듣고 깨달아 열매 맺는 좋은 땅이 되게 하소서.'],
  244: [40, 16, 24, '나를 부인하고 십자가를 진다는 것은 오늘 어떤 선택일까요?', '내 뜻을 내려놓고 주님을 따르는 길을 날마다 택하게 하소서.'],
  245: [40, 20, 28, '섬김을 받으려 하기보다 섬기려는 마음은 어디서 오나요?', '섬기러 오신 주님을 닮아 낮은 자리에서 섬기게 하소서.'],
  246: [40, 22, 37, '마음과 목숨과 뜻을 다해 하나님을 사랑한다는 것은 오늘 어떤 모습일까요?', '온 마음을 다해 주님을 사랑하고 이웃을 내 몸처럼 사랑하게 하소서.'],
  247: [40, 25, 40, '오늘 만나는 「지극히 작은 자」는 누구일까요?', '작은 자에게 베푼 사랑이 곧 주님께 한 것임을 기억하게 하소서.'],
  248: [40, 28, 20, '「세상 끝날까지 함께 있으리라」는 약속이 오늘 나에게 어떤 힘이 되나요?', '언제나 함께하시는 주님을 믿고 담대히 살아가게 하소서.'],
  249: [41, 2, 17, '나는 스스로 건강하다고 여기며 의원이신 주님이 필요 없다고 생각하지는 않나요?', '나의 연약함을 인정하고 참된 의원이신 주님께 나아가게 하소서.'],
  250: [41, 5, 34, '주님이 「네 믿음이 너를 구원하였으니」라고 말씀하신다면, 나는 무엇을 붙들고 있었나요?', '주님의 옷자락이라도 붙드는 믿음으로 나아가게 하소서.'],
  251: [41, 9, 24, '「나의 믿음 없는 것을 도와주소서」라는 기도가 필요한 곳은 어디인가요?', '흔들리는 믿음까지 솔직히 고백하며 도우심을 구하게 하소서.'],
  252: [41, 10, 45, '섬기러 오신 예수님을 따른다면 나는 어디서 섬길 수 있을까요?', '대접받기보다 섬기며 나를 내어 주는 삶을 살게 하소서.'],
  253: [41, 14, 36, '「내 원대로 마옵시고 아버지의 원대로」라고 기도하기 어려운 일은 무엇인가요?', '내 뜻보다 아버지의 뜻을 구하는 기도를 드리게 하소서.'],
  254: [42, 1, 38, '마리아처럼 「말씀대로 내게 이루어지이다」라고 고백해야 할 일은 무엇인가요?', '이해가 다 되지 않아도 주님의 말씀에 나를 맡기게 하소서.'],
  255: [42, 2, 52, '나는 지혜와 키가 자라듯, 하나님과 사람 앞에서 어떻게 자라고 있나요?', '하나님과 사람에게 사랑스러운 사람으로 날마다 자라게 하소서.'],
  256: [42, 5, 5, '밤새 수고해도 얻지 못한 일 앞에서 「말씀에 의지하여」 다시 그물을 내릴 수 있을까요?', '내 경험보다 주님의 말씀에 의지하여 다시 시작하게 하소서.'],
  257: [42, 7, 47, '많이 용서받은 사람이 많이 사랑한다면, 나는 얼마나 큰 용서를 받았나요?', '받은 용서를 기억하며 더 깊이 주님을 사랑하게 하소서.'],
  258: [42, 10, 42, '분주한 마르다와 발치에 앉은 마리아 가운데 오늘 나는 누구에 가까운가요?', '많은 일보다 꼭 필요한 한 가지, 주님의 말씀을 택하게 하소서.'],
  259: [42, 12, 15, '나는 무엇이 넉넉해야 삶이 안전하다고 느끼나요?', '소유의 넉넉함이 아니라 주님 안에서 참된 생명을 누리게 하소서.'],
  260: [42, 15, 20, '멀리서 돌아오는 아들을 달려가 안으신 아버지의 사랑을 나는 어떻게 느끼나요?', '어디에 있든 돌아오는 나를 안아 주시는 아버지께 돌아가게 하소서.'],
  261: [42, 18, 13, '세리처럼 「불쌍히 여기소서」라고만 기도한 적이 있나요?', '나를 의롭다 여기지 않고 겸손히 주님의 긍휼을 구하게 하소서.'],
  262: [42, 19, 10, '잃어버린 나를 찾아오신 예수님을 처음 만난 때를 기억하나요?', '삭개오를 찾아오신 주님처럼 잃어버린 이웃을 찾아가게 하소서.'],
  263: [42, 22, 42, '아버지의 뜻을 구하는 기도가 나에게 가장 필요한 일은 무엇인가요?', '고난의 잔 앞에서도 아버지의 뜻을 따르게 하소서.'],
  264: [42, 24, 32, '말씀을 들을 때 마음이 뜨거워진 경험이 있나요?', '성경을 풀어 주시는 주님과 동행하며 마음이 뜨거워지게 하소서.'],
  265: [43, 3, 16, '하나님이 세상을, 그리고 나를 「이처럼」 사랑하셨다는 것을 오늘 어떻게 받아들이나요?', '독생자를 주신 사랑을 믿고 영생의 기쁨을 누리게 하소서.'],
  266: [43, 6, 35, '나의 영혼이 배고플 때 무엇으로 채우려 하나요?', '생명의 떡이신 주님으로 날마다 배부르게 하소서.'],
  267: [43, 8, 32, '진리가 나를 자유롭게 한다면, 나를 묶고 있는 것은 무엇인가요?', '진리 되신 주님 안에서 참된 자유를 누리게 하소서.'],
  268: [43, 11, 25, '「부활이요 생명」이신 주님을 믿는다는 것이 오늘 나의 슬픔과 두려움에 어떤 의미인가요?', '죽음보다 강하신 주님을 믿고 소망 가운데 살게 하소서.'],
  269: [43, 14, 6, '여러 갈래 길 앞에서 「길이요 진리요 생명」이신 주님을 따르고 있나요?', '주님을 통하여 아버지께 나아가는 길을 걷게 하소서.'],
  270: [43, 15, 5, '포도나무에 붙어 있는 가지처럼 주님께 붙어 있는 시간은 언제인가요?', '주님 안에 거하여 많은 열매를 맺게 하소서.'],
  271: [43, 20, 29, '보지 못하고도 믿는 믿음이 나에게 필요한 곳은 어디인가요?', '보지 못해도 믿는 복된 믿음을 주소서.'],
  272: [43, 21, 17, '「네가 나를 사랑하느냐」는 물음에 나는 어떻게 대답하고, 어떻게 살고 싶나요?', '주님을 사랑한다는 고백이 섬김으로 이어지게 하소서.'],
  273: [44, 3, 6, '은과 금은 없어도 내가 나눌 수 있는 것은 무엇인가요?', '가진 것이 적어도 예수의 이름으로 이웃을 일으키게 하소서.'],
  274: [44, 7, 60, '나를 아프게 한 사람을 위해 기도해 본 적이 있나요?', '스데반처럼 나를 해하는 이를 위해서도 기도하게 하소서.'],
  275: [44, 9, 15, '주님이 나를 「택한 그릇」이라 부르신다면 나는 어떻게 쓰이고 싶나요?', '나를 택하신 주님의 뜻대로 쓰이는 그릇이 되게 하소서.'],
  276: [44, 12, 5, '누군가를 위해 「간절히」 기도하는 교회의 모습은 나에게 어떤 도전이 되나요?', '어려움에 처한 형제를 위해 함께 간절히 기도하게 하소서.'],
  277: [44, 16, 25, '어두운 감옥 같은 시간에도 기도하고 찬미할 수 있을까요?', '한밤중에도 기도하고 찬미하여 닫힌 문이 열리게 하소서.'],
  278: [44, 20, 24, '내가 달려갈 길과 받은 사명은 무엇인가요?', '생명보다 귀한 사명을 붙들고 끝까지 달려가게 하소서.'],
  279: [44, 23, 11, '두려운 밤에 「담대하라」 하시는 주님의 음성을 들은 적이 있나요?', '홀로 있는 밤에도 곁에 서시는 주님을 의지해 담대하게 하소서.'],
  280: [44, 26, 29, '사울이 왕 앞에서 전한 것처럼, 나도 누군가에게 주님을 전하고 싶은 마음이 있나요?', '나의 만남 속에서 주님을 자연스럽게 전하게 하소서.'],
  281: [44, 27, 25, '폭풍 한가운데서도 「하나님을 믿노라」고 말할 수 있을까요?', '풍랑 속에서도 말씀대로 이루실 주님을 믿고 안심하게 하소서.'],
  282: [45, 5, 8, '우리가 아직 죄인 되었을 때 죽으신 사랑은 나에게 어떤 의미인가요?', '자격 없는 나를 사랑하신 주님의 사랑을 날마다 기억하게 하소서.'],
  283: [45, 8, 28, '지금 이해할 수 없는 일도 합력하여 선을 이루실 것을 믿을 수 있나요?', '모든 것을 합력하여 선을 이루시는 주님을 신뢰하게 하소서.'],
  284: [45, 12, 2, '이 세대를 본받지 않고 마음을 새롭게 해야 할 부분은 무엇인가요?', '마음을 새롭게 하여 주님의 선하신 뜻을 분별하게 하소서.'],
  285: [45, 13, 8, '「사랑의 빚」 외에는 아무 빚도 지지 말라는 말씀을 오늘 누구에게 실천할 수 있을까요?', '서로 사랑하는 것으로 율법을 이루게 하소서.'],
  286: [46, 1, 18, '십자가의 도가 어떻게 나에게 하나님의 능력이 되었나요?', '미련해 보이는 십자가가 나의 능력이 됨을 자랑하게 하소서.'],
  287: [46, 6, 19, '내 몸이 성령의 전이라면, 오늘 나는 몸을 어떻게 돌보고 사용해야 할까요?', '성령의 전인 내 몸으로 하나님을 영화롭게 하게 하소서.'],
  288: [46, 13, 4, '사랑의 모습 가운데 오늘 내가 가장 연습해야 할 것은 무엇인가요?', '오래 참고 온유하며 자랑하지 않는 사랑을 배우게 하소서.'],
  289: [46, 15, 58, '나의 수고가 주 안에서 헛되지 않다는 믿음이 필요한 곳은 어디인가요?', '흔들리지 않고 힘써 주님의 일을 하게 하소서.'],
  290: [47, 4, 16, '겉사람은 낡아져도 속사람이 새로워지는 경험을 하고 있나요?', '날마다 속사람이 새로워지게 하소서.'],
  291: [47, 5, 17, '그리스도 안에서 새로운 피조물이 되었다는 것을 오늘 어떻게 살아낼 수 있을까요?', '이전 것은 지나가고 새것이 된 삶을 살게 하소서.'],
  292: [47, 12, 9, '나의 약함이 오히려 주님의 능력이 머무는 자리가 된 적이 있나요?', '내 약함 속에서 온전해지는 주님의 은혜로 만족하게 하소서.'],
  293: [48, 2, 20, '「내 안에 그리스도가 사신다」는 고백은 오늘 나의 하루를 어떻게 바꿀까요?', '내가 아니라 내 안에 사시는 그리스도로 살게 하소서.'],
  294: [48, 5, 22, '성령의 열매 가운데 오늘 내 삶에 가장 맺히기를 바라는 것은 무엇인가요?', '성령을 따라 행하여 사랑과 희락과 화평의 열매를 맺게 하소서.'],
  295: [49, 4, 32, '오늘 친절하게 대하고 용서해야 할 사람은 누구인가요?', '그리스도 안에서 용서받은 것처럼 서로 용서하게 하소서.'],
  296: [50, 4, 6, '지금 염려하고 있는 일을 감사함으로 아뢰어 본다면 어떤 기도가 될까요?', '아무것도 염려하지 않고 감사함으로 구하여 주님의 평강을 누리게 하소서.'],
  297: [51, 3, 23, '무슨 일을 하든지 주께 하듯 한다면 오늘 내 일은 어떻게 달라질까요?', '사람에게 하듯 하지 않고 마음을 다해 주께 하듯 하게 하소서.'],
  298: [52, 5, 16, '「항상 기뻐하고 쉬지 말고 기도하고 범사에 감사」하는 것 가운데 오늘 가장 어려운 것은 무엇인가요?', '어떤 형편에서도 기뻐하고 기도하고 감사하게 하소서.'],
  299: [54, 4, 12, '나의 말과 행실이 다른 사람에게 본이 되고 있나요?', '나이나 형편을 핑계하지 않고 믿음의 본이 되게 하소서.'],
  300: [55, 3, 16, '성경이 나를 가르치고 바르게 하는 시간을 나는 얼마나 갖고 있나요?', '하나님의 감동으로 된 말씀으로 날마다 바르게 세워지게 하소서.'],
  301: [58, 4, 12, '말씀이 내 마음의 생각과 뜻을 찔러 드러낸 적이 있나요?', '살아 있고 운동력 있는 말씀 앞에 마음을 열게 하소서.'],
  302: [58, 6, 19, '흔들리는 날에도 내 영혼을 붙드는 「닻」은 무엇인가요?', '튼튼하고 견고한 소망의 닻을 주님께 내리게 하소서.'],
  303: [58, 12, 2, '경주를 하면서 나는 무엇을 바라보며 달리고 있나요?', '믿음의 주요 온전케 하시는 예수님을 바라보며 달려가게 하소서.'],
  304: [59, 1, 22, '말씀을 듣기만 하고 행하지 않는 부분은 무엇인가요?', '말씀을 듣는 자에 그치지 않고 행하는 자가 되게 하소서.'],
  305: [60, 2, 9, '하나님의 소유 된 백성으로서 오늘 내가 전할 「아름다운 덕」은 무엇인가요?', '어두움에서 빛으로 부르신 주님의 덕을 삶으로 전하게 하소서.'],
  306: [60, 5, 7, '지금 내려놓지 못한 염려는 무엇인가요?', '모든 염려를 주께 맡기고 나를 돌보시는 주님을 신뢰하게 하소서.'],
  307: [62, 4, 19, '하나님이 먼저 나를 사랑하셨다는 것이 나의 사랑에 어떤 힘이 되나요?', '먼저 사랑하신 주님의 사랑으로 서로 사랑하게 하소서.'],
  308: [66, 2, 4, '처음 사랑을 잃어버린 모습이 나에게도 있나요?', '주님을 향한 처음 사랑을 회복하게 하소서.'],
  309: [66, 3, 20, '문 밖에서 두드리시는 주님께 나는 마음의 문을 열고 있나요?', '두드리시는 주님께 문을 열고 함께 먹고 마시는 교제를 누리게 하소서.'],
  310: [66, 11, 15, '세상 나라가 주님의 나라가 된다는 소망은 오늘 나에게 어떤 힘이 되나요?', '영원히 왕 노릇 하실 주님을 바라보며 오늘을 살게 하소서.'],
  311: [66, 14, 13, '「주 안에서 죽는 자」의 복을 생각할 때 나는 어떻게 살아야 할까요?', '주 안에서 살고 주 안에서 안식하는 삶이 되게 하소서.'],
  312: [66, 21, 4, '모든 눈물을 닦아 주실 그날을 바라보며, 오늘 나는 어떤 소망을 붙드나요?', '눈물과 아픔이 없는 새 하늘과 새 땅을 바라보며 끝까지 믿음을 지키게 하소서.'],
};

// 시대 구간: 읽는 순서대로. at = [책 번호, 장] 그 장을 읽는 날부터 이 시대
const BI_ERAS = [
  { id: 'origin', at: [1, 1], icon: '🌅', name: '태초와 원역사', years: '창세기 1~11장',
    world: ['메소포타미아(지금의 이라크)에서 우루크 같은 첫 도시들이 생겨났어요.', '기원전 3200년경 쐐기 문자가 발명되어 사람들이 기록을 남기기 시작했어요.', '이집트에서는 기원전 2560년경 기자의 대피라미드가 세워졌어요.'],
    trace: '메소포타미아의 「길가메시 서사시」에도 큰 홍수와 배를 만든 사람 이야기가 나와요. 같은 기억을 서로 다른 신앙으로 풀어낸 셈이에요.',
    same: ['한반도는 빗살무늬 토기를 쓰던 신석기 시대였어요.'],
    quiz: { q: '메소포타미아에서 발명되어 처음 기록을 남기게 한 문자는?', c: ['쐐기 문자', '한자', '알파벳', '상형 문자'], a: 0 } },
  { id: 'patri', at: [1, 12], icon: '🐪', name: '족장 시대', years: '기원전 2000~1700년경 (여러 견해)',
    world: ['아브라함이 떠난 우르와 하란은 메소포타미아의 번성한 도시였어요.', '바빌론의 함무라비 왕(기원전 1750년경)이 법전을 만들었어요.', '이집트는 중왕국 시대로, 기근 때 사람들이 곡식을 구하러 내려가곤 했어요.'],
    trace: '마리·누지 같은 도시에서 나온 점토판에는 양자 입양, 장자권 거래처럼 족장들의 이야기와 닮은 관습이 적혀 있어요.',
    same: ['중국에서는 상나라가 일어날 무렵이에요(기원전 1600년경).', '한반도에는 청동기 문화가 퍼지기 시작했어요.'],
    quiz: { q: '기원전 1750년경 법전을 만든 바빌론의 왕은?', c: ['람세스', '함무라비', '느부갓네살', '고레스'], a: 1 } },
  { id: 'joseph', at: [1, 37], icon: '🌾', name: '요셉과 이집트', years: '기원전 1700~1550년경 (여러 견해)',
    world: ['이집트는 나일강의 홍수로 농사를 지어, 흉년이 들면 온 지역이 이집트로 몰려왔어요.', '한동안 셈족 계열의 「힉소스」가 이집트 북부를 다스렸어요(기원전 1650~1550년경).', '바로(파라오)는 꿈과 징조를 매우 중요하게 여겼어요.'],
    trace: '이집트 무덤 벽화에는 가나안 사람들이 무리를 지어 이집트로 들어오는 모습이 그려진 것이 있어요(베니 하산 벽화).',
    same: ['지중해 크레타섬에서는 미노아 문명이 번성했어요.'],
    quiz: { q: '나일강 덕분에 곡식이 풍부해 흉년 때 사람들이 몰려간 나라는?', c: ['바빌론', '이집트', '앗시리아', '페르시아'], a: 1 } },
  { id: 'exodus', at: [2, 1], icon: '🔥', name: '출애굽과 광야', years: '기원전 1446년경 또는 1260년경 (두 견해)',
    world: ['이집트 신왕국은 가장 강한 때로, 큰 신전과 도시를 짓느라 많은 노동력이 필요했어요.', '출애굽의 연대는 투트모세 3세 무렵과 람세스 2세 무렵, 두 견해가 있어요.', '광야는 시나이반도의 메마른 땅으로, 오아시스를 따라 이동해야 했어요.'],
    trace: '이집트 왕 메르넵타의 비석(기원전 1208년경)에 「이스라엘」이라는 이름이 나와요. 성경 밖에서 이스라엘을 부른 가장 오래된 기록이에요.',
    same: ['중국 상나라에서는 거북 등딱지에 점친 글(갑골문)을 새겼어요(기원전 1250년경).', '그리스에서는 트로이 전쟁 이야기가 전해지는 무렵이에요.'],
    quiz: { q: '「이스라엘」이라는 이름이 나오는 가장 오래된 성경 밖 기록은?', c: ['로제타석', '메르넵타 비석', '함무라비 법전', '고레스 원통'], a: 1 } },
  { id: 'canaan', at: [6, 1], icon: '🏞️', name: '가나안 정착', years: '기원전 1400~1200년경 (여러 견해)',
    world: ['가나안은 성벽을 두른 작은 도시 국가들로 나뉘어 있었어요.', '가나안 사람들은 비와 풍요의 신 바알을 섬겼어요.', '이집트는 이 지역을 다스리려 했지만 점점 힘이 약해졌어요.'],
    trace: '이집트의 「아마르나 편지」에는 가나안의 왕들이 「하비루」라는 떠돌이 무리 때문에 곤란하다고 호소하는 내용이 있어요.',
    same: ['시리아 해안의 우가리트에서는 알파벳 쐐기 문자로 바알 신화를 적었어요.'],
    quiz: { q: '가나안 사람들이 섬긴 비와 풍요의 신은?', c: ['바알', '제우스', '마르둑', '아몬'], a: 0 } },
  { id: 'judges', at: [7, 1], icon: '⚔️', name: '사사 시대', years: '기원전 1200~1050년경',
    world: ['기원전 1200년경 지중해 주변의 큰 나라들이 한꺼번에 흔들렸어요(청동기 문명의 붕괴).', '바다에서 온 「해양 민족」 가운데 한 무리가 해안에 자리 잡았는데, 이들이 블레셋 사람이에요.', '쇠(철)를 다루는 기술이 퍼지기 시작했고, 블레셋이 그 기술을 쥐고 있었어요(삼상 13:19).'],
    trace: '이집트 람세스 3세의 신전 벽(메디넷 하부)에 해양 민족과 싸운 장면이 새겨져 있고, 그 가운데 「펠레셋」(블레셋)이 나와요.',
    same: ['중국에서는 주나라가 상나라를 무너뜨렸어요(기원전 1046년경).', '그리스는 문자가 끊긴 「암흑기」로 들어갔어요.'],
    quiz: { q: '사사 시대에 해안에 자리 잡고 철 기술을 쥐었던 민족은?', c: ['블레셋', '페르시아', '로마', '모압'], a: 0 } },
  { id: 'kingdom', at: [9, 1], icon: '👑', name: '통일 왕국: 사울과 다윗', years: '기원전 1050~970년경',
    world: ['이집트와 앗시리아가 모두 약해진 「힘의 빈자리」 덕분에 작은 나라들이 자랄 수 있었어요.', '해안의 페니키아(두로·시돈)는 바다 무역으로 부유했어요.', '페니키아 사람들이 쓰던 글자가 뒷날 그리스·라틴 알파벳의 뿌리가 되었어요.'],
    trace: '텔 단에서 나온 비석(기원전 9세기)에 「다윗의 집」이라는 말이 새겨져 있어요. 다윗 왕조를 가리키는 성경 밖 기록이에요.',
    same: ['중국 주나라는 초기의 안정된 시대였어요.'],
    quiz: { q: '「다윗의 집」이라는 말이 새겨진 비석이 나온 곳은?', c: ['텔 단', '바빌론', '아테네', '로마'], a: 0 } },
  { id: 'solomon', at: [11, 1], icon: '🏛️', name: '솔로몬과 왕국의 분열', years: '기원전 970~900년경',
    world: ['솔로몬은 두로 왕 히람과 손잡고 레바논의 백향목으로 성전을 지었어요.', '남아라비아의 「스바」는 향료 무역으로 이름난 나라였어요.', '솔로몬이 죽은 뒤 나라는 북쪽 이스라엘과 남쪽 유다로 나뉘었어요.'],
    trace: '이집트 왕 시삭(쇼셴크 1세)이 유다를 친 일(왕상 14:25)은 이집트 카르나크 신전 벽에도 원정 기록으로 남아 있어요.',
    same: ['페니키아 사람들이 지중해 곳곳에 식민 도시를 세우기 시작했어요.'],
    quiz: { q: '솔로몬과 함께 성전 재료를 마련한 두로의 왕은?', c: ['히람', '바로', '고레스', '헤롯'], a: 0 } },
  { id: 'omri', at: [11, 16], icon: '🗿', name: '오므리와 아합의 시대', years: '기원전 885~840년경',
    world: ['북이스라엘의 오므리 왕조는 사마리아를 도읍으로 삼고 주변에 이름을 떨쳤어요.', '북쪽에서는 앗시리아가 서쪽으로 세력을 넓혀 오기 시작했어요.', '아합은 페니키아 공주 이세벨과 혼인해 바알 숭배가 퍼졌어요.'],
    trace: '모압 왕 메사의 비석에 「이스라엘 왕 오므리」가 나오고(왕하 3장과 같은 사건), 앗시리아 기록에는 아합이 전차 2,000대를 이끌고 싸웠다고 적혀 있어요(카르카르 전투, 기원전 853년).',
    same: ['앗시리아의 「검은 오벨리스크」에는 예후 왕이 조공을 바치는 모습이 새겨져 있어요(기원전 841년경).'],
    quiz: { q: '「이스라엘 왕 오므리」가 새겨진 모압 왕의 비석은?', c: ['메사 비석', '로제타석', '텔 단 비석', '실로암 비문'], a: 0 } },
  { id: 'assyria', at: [12, 15], icon: '🏹', name: '앗시리아의 팽창과 북이스라엘의 멸망', years: '기원전 750~720년경',
    world: ['앗시리아 왕 디글랏 빌레셀 3세가 주변 나라들을 차례로 정복했어요.', '정복한 땅의 사람들을 다른 곳으로 옮겨 살게 하는 정책을 썼어요.', '기원전 722년경 사마리아가 무너지고 북이스라엘은 사라졌어요.'],
    trace: '앗시리아 왕 사르곤 2세의 기록에 「사마리아를 점령하고 2만 7천여 명을 끌고 갔다」는 내용이 있어요.',
    same: ['그리스에서 첫 올림픽이 열렸어요(기원전 776년).', '로마가 세워졌다고 전해지는 해예요(기원전 753년).'],
    quiz: { q: '북이스라엘의 도읍 사마리아를 무너뜨린 나라는?', c: ['앗시리아', '이집트', '페르시아', '그리스'], a: 0 } },
  { id: 'hezekiah', at: [12, 18], icon: '🛡️', name: '히스기야와 산헤립', years: '기원전 715~690년경',
    world: ['앗시리아 왕 산헤립이 유다의 성읍들을 휩쓸고 예루살렘을 에워쌌어요(기원전 701년).', '히스기야는 성 밖의 샘물을 성 안으로 끌어들이는 수로를 팠어요(왕하 20:20).', '유다의 큰 성읍 라기스가 함락되었어요.'],
    trace: '산헤립의 기록(각기둥)에 「유다 사람 히스기야를 새장 속의 새처럼 예루살렘에 가두었다」고 적혀 있어요. 점령했다는 말은 없어요.',
    same: ['예루살렘의 실로암 수로에서 공사 끝에 양쪽이 만난 순간을 적은 비문이 발견되었어요.'],
    quiz: { q: '산헤립이 히스기야를 「새장 속의 새」 같다고 적은 곳은?', c: ['예루살렘', '바빌론', '니느웨', '사마리아'], a: 0 } },
  { id: 'babylon', at: [12, 22], icon: '🏚️', name: '바빌론과 유다의 멸망', years: '기원전 640~560년경',
    world: ['기원전 612년 앗시리아의 도읍 니느웨가 무너졌어요.', '바빌론의 느부갓네살이 이집트를 이기고(갈그미스 전투, 605년) 이 지역의 주인이 되었어요.', '기원전 586년경 예루살렘과 성전이 무너지고 많은 사람이 바빌론으로 끌려갔어요.'],
    trace: '바빌론에서 나온 배급 점토판에 「유다 왕 여호야긴」에게 기름을 나눠 준 기록이 있어요(왕하 25:29-30과 이어짐).',
    same: ['아테네에서는 솔론이 개혁을 했어요(기원전 594년경).'],
    quiz: { q: '예루살렘 성전을 무너뜨린 바빌론의 왕은?', c: ['느부갓네살', '산헤립', '고레스', '알렉산더'], a: 0 } },
  { id: 'chron', at: [13, 1], icon: '📚', name: '역대기: 다시 읽는 왕국 역사', years: '포로 귀환 뒤에 정리',
    world: ['역대기는 포로에서 돌아온 사람들의 눈으로 왕국의 역사를 다시 정리한 책이에요.', '그래서 족보와 성전, 예배 이야기가 많이 나와요.', '이때 이 지역은 페르시아 제국의 한 지방이었어요.'],
    trace: '열왕기와 역대기를 나란히 읽으면 같은 사건을 다른 관점에서 볼 수 있어요. 역대기는 성전 재건을 앞둔 공동체에 「하나님이 다윗과 맺은 약속」을 다시 일깨워요.',
    same: ['같은 사건이 사무엘·열왕기와 어떻게 다르게 적혔는지 비교해 보면 새로워요.'],
    quiz: { q: '역대기를 정리한 사람들은 어느 시대 사람들일까요?', c: ['포로에서 돌아온 뒤', '출애굽 무렵', '사사 시대', '로마 시대'], a: 0 } },
  { id: 'return', at: [15, 1], icon: '🧱', name: '포로 귀환과 성전 재건', years: '기원전 538~515년경',
    world: ['페르시아의 고레스가 바빌론을 무너뜨리고(기원전 539년) 끌려온 민족들을 고향으로 돌려보냈어요.', '돌아온 사람들은 우여곡절 끝에 성전을 다시 지었어요(기원전 515년경).', '페르시아는 인도에서 이집트까지 이른 큰 제국이었어요.'],
    trace: '「고레스 원통」에는 고레스가 여러 민족과 신상들을 제자리로 돌려보냈다는 내용이 적혀 있어요(스 1장과 같은 정책).',
    same: ['중국에서는 공자(기원전 551~479년)가, 인도에서는 석가모니가 살던 시대예요.', '로마는 왕을 몰아내고 공화정을 시작했어요(기원전 509년).'],
    quiz: { q: '포로들을 고향으로 돌려보낸 페르시아의 왕은?', c: ['고레스', '느부갓네살', '바로', '알렉산더'], a: 0 } },
  { id: 'nehemiah', at: [16, 1], icon: '🏗️', name: '느헤미야와 성벽 재건', years: '기원전 445년경',
    world: ['느헤미야는 페르시아 왕 아닥사스다 1세의 술 맡은 신하였어요.', '52일 만에 예루살렘 성벽을 다시 쌓았어요(느 6:15).', '주변의 사마리아 총독 산발랏 등이 공사를 방해했어요.'],
    trace: '이집트 엘레판티네섬에서 나온 파피루스(기원전 407년)에 「사마리아 총독 산발랏의 아들들」이 나와요.',
    same: ['그리스 아테네에서 파르테논 신전 공사가 시작되었어요(기원전 447년).', '그리스가 페르시아와 싸운 마라톤 전투(기원전 490년)가 조금 앞선 일이에요.'],
    quiz: { q: '느헤미야가 예루살렘 성벽을 다시 쌓는 데 걸린 날은?', c: ['52일', '7일', '40일', '3년'], a: 0 } },
  { id: 'esther', at: [17, 1], icon: '👸', name: '에스더와 페르시아 궁전', years: '기원전 480년경',
    world: ['아하수에로 왕은 페르시아의 크세르크세스 1세(기원전 486~465년)로 보는 견해가 많아요.', '이야기의 무대 수산은 페르시아 왕들의 겨울 궁전이 있던 곳이에요.', '페르시아 제국 곳곳에 유대 사람들이 흩어져 살았어요.'],
    trace: '수산에서는 페르시아 왕궁의 큰 기둥 홀 터가 발굴되었어요. 에스더서에 나오는 왕궁의 화려한 묘사와 잘 어울려요.',
    same: ['크세르크세스는 그리스를 쳤다가 살라미스 해전(기원전 480년)에서 졌어요.'],
    quiz: { q: '에스더 이야기의 무대인 페르시아 궁전이 있던 곳은?', c: ['수산', '바빌론', '예루살렘', '아테네'], a: 0 } },
  { id: 'wisdom', at: [18, 1], icon: '🤔', name: '욥기와 고대의 지혜', years: '시대를 특정하기 어려움',
    world: ['욥기는 「의로운 사람이 왜 고난을 받는가」를 묻는 책이에요.', '고대 근동에는 고난 받는 의인을 다룬 바빌론의 시도 있었어요.', '욥이 산 「우스 땅」은 에돔이나 아라비아 쪽으로 보는 견해가 많아요.'],
    trace: '욥기는 언제 일어난 일인지 밝히지 않아요. 그래서 오히려 어느 시대 사람이든 자기 이야기로 읽을 수 있어요.',
    same: ['고대 이집트와 바빌론에도 지혜 문학이 많았어요. 성경의 지혜는 「여호와를 경외함」에서 출발한다는 점이 달라요.'],
    quiz: { q: '욥기가 깊이 다루는 물음은?', c: ['의인이 왜 고난을 받는가', '성전을 어떻게 짓는가', '왕을 어떻게 뽑는가', '절기를 언제 지키는가'], a: 0 } },
  { id: 'psalms', at: [19, 1], icon: '🎵', name: '시편: 이스라엘의 노래', years: '다윗 시대~포로 이후 (약 500년)',
    world: ['시편은 다윗 시대부터 포로 이후까지 여러 사람이 지은 노래 모음이에요.', '수금·비파·소고 같은 악기에 맞춰 성전에서 불렀어요.', '같은 뜻을 두 줄로 겹쳐 말하는 「평행법」이 히브리 시의 특징이에요.'],
    trace: '이웃 우가리트의 옛 시에도 평행법이 쓰였어요. 시편 29편은 가나안의 폭풍 신 노래를 떠올리게 하면서 그 영광을 여호와께 돌려요.',
    same: ['비슷한 시기 중국에서는 민요와 노래를 모은 「시경」이 만들어졌어요.'],
    quiz: { q: '같은 뜻을 두 줄로 겹쳐 말하는 히브리 시의 특징은?', c: ['평행법', '각운', '오언절구', '소네트'], a: 0 } },
  { id: 'proverbs', at: [20, 1], icon: '💡', name: '잠언·전도서·아가', years: '솔로몬 시대부터 모음',
    world: ['잠언은 솔로몬과 여러 현자들의 가르침을 모은 책이에요.', '왕궁에서 젊은 관리를 가르치던 교훈 문학의 형식을 닮았어요.', '전도서는 「해 아래」 삶의 허무를, 아가는 사랑의 아름다움을 노래해요.'],
    trace: '이집트의 「아메네모페의 교훈」은 잠언 22:17~24:22와 표현이 많이 닮았어요. 이웃 나라의 지혜도 받아들여 하나님을 경외하는 틀 안에 담은 거예요.',
    same: ['중국에서도 공자의 말을 모은 「논어」처럼 짧은 가르침을 모은 책이 나왔어요(시대는 더 뒤).'],
    quiz: { q: '잠언의 일부와 표현이 닮은 이집트의 지혜 문서는?', c: ['아메네모페의 교훈', '사자의 서', '길가메시 서사시', '함무라비 법전'], a: 0 } },
  { id: 'isaiah', at: [23, 1], icon: '📜', name: '이사야와 앗시리아의 그늘', years: '기원전 740~700년경',
    world: ['이사야는 웃시야 왕이 죽던 해(기원전 740년경)에 부름을 받았어요.', '앗시리아가 북이스라엘을 무너뜨리고 유다까지 위협하던 때예요.', '이사야는 강대국보다 하나님을 의지하라고 외쳤어요.'],
    trace: '1947년 사해 근처 동굴에서 기원전 2세기의 이사야서 두루마리가 통째로 발견되었어요. 지금 성경과 거의 같아서 큰 화제가 되었어요.',
    same: ['로마가 세워졌다고 전해지는 때(기원전 753년)와 가까워요.'],
    quiz: { q: '1947년 사해 근처에서 통째로 발견된 두루마리는?', c: ['이사야서', '창세기', '요한계시록', '욥기'], a: 0 } },
  { id: 'jeremiah', at: [24, 1], icon: '😢', name: '예레미야와 무너지는 예루살렘', years: '기원전 627~580년경',
    world: ['앗시리아가 지고 바빌론이 떠오르는 큰 변화의 시대였어요.', '유다는 이집트와 바빌론 사이에서 흔들렸어요.', '예레미야는 바빌론에 항복하라고 외쳐 미움을 받았어요.'],
    trace: '라기스에서 나온 질그릇 편지(기원전 588년경)에는 「아세가의 봉화가 보이지 않는다」는 글이 있어요. 예레미야 34:7의 상황과 이어져요.',
    same: ['그리스에서는 철학자 탈레스가 활동했어요.'],
    quiz: { q: '바빌론 침공 직전의 다급한 상황을 적은 질그릇 편지가 나온 곳은?', c: ['라기스', '아테네', '로마', '니느웨'], a: 0 } },
  { id: 'exile', at: [26, 1], icon: '🦁', name: '바빌론 포로기: 에스겔과 다니엘', years: '기원전 597~539년경',
    world: ['에스겔은 바빌론의 그발 강가에서 포로들과 함께 지내며 예언했어요.', '느부갓네살은 바빌론을 크고 화려한 도시로 꾸몄어요.', '다니엘은 바빌론에서 페르시아로 바뀌는 시대를 모두 겪었어요.'],
    trace: '바빌론 마지막 왕 나보니두스의 원통에 그 아들 「벨사살」의 이름이 나와요(단 5장). 한때 실존하지 않은 인물로 여겨졌던 이름이에요.',
    same: ['바빌론의 이슈타르 문(지금 베를린 박물관)이 이때 세워졌어요.', '그리스에서는 피타고라스가 활동했어요.'],
    quiz: { q: '다니엘 5장의 벨사살 이름이 나오는 기록은?', c: ['나보니두스 원통', '고레스 원통', '메사 비석', '로제타석'], a: 0 } },
  { id: 'minor', at: [28, 1], icon: '📯', name: '소선지서: 열두 예언자', years: '기원전 760~430년경',
    world: ['호세아·아모스는 북이스라엘이 번영하던 때(기원전 760년경) 정의를 외쳤어요.', '요나는 앗시리아의 도읍 니느웨로 보내졌어요.', '학개·스가랴는 포로 귀환 뒤 성전 재건을 격려했어요(기원전 520년).'],
    trace: '니느웨는 지금 이라크 모술 근처예요. 발굴된 앗시리아 궁전 벽에는 정복과 형벌 장면이 가득해, 요나가 그곳에 가기를 두려워한 까닭을 짐작하게 해요.',
    same: ['학개와 스가랴가 성전 재건을 외치던 때, 중국에서는 공자가 가르치고 있었어요.'],
    quiz: { q: '요나가 가라는 명령을 받은 앗시리아의 도읍은?', c: ['니느웨', '바빌론', '다메섹', '두로'], a: 0 } },
  { id: 'between', at: [39, 4], icon: '🕯️', name: '말라기와 마태 사이 400년', years: '기원전 430년경~기원전 4년경',
    world: ['알렉산더 대왕이 페르시아를 무너뜨리며(기원전 333년) 그리스 문화가 퍼졌어요.', '이집트 알렉산드리아에서 구약이 그리스어로 번역되었어요(70인역).', '셀레우코스 왕조의 박해에 맞서 마카비 가문이 성전을 되찾았어요(기원전 164년, 하누카의 유래).'],
    trace: '성경에 기록되지 않은 이 시대에 회당, 바리새파·사두개파, 그리스어 성경이 생겨나 신약의 무대가 마련되었어요. 기원전 63년에는 로마가 예루살렘에 들어왔어요.',
    same: ['중국에서는 진시황이 처음으로 천하를 통일했어요(기원전 221년).', '한반도에서는 위만 조선이 들어섰다가(기원전 194년경) 한 무제에게 무너졌어요(기원전 108년).'],
    quiz: { q: '성전을 되찾은 일을 기념하는 유대 명절은?', c: ['하누카', '유월절', '초막절', '부림절'], a: 0 } },
  { id: 'gospels', at: [40, 1], icon: '✝️', name: '예수님 시대: 로마의 평화', years: '기원전 4년경~기원후 30년경',
    world: ['로마의 첫 황제 아우구스투스가 지중해 세계를 다스렸어요(「로마의 평화」).', '유대는 헤롯 대왕과 그 아들들, 그리고 로마 총독이 다스렸어요.', '헤롯은 예루살렘 성전을 크고 웅장하게 다시 지었어요.'],
    trace: '1961년 가이사랴에서 「본디오 빌라도」의 이름이 새겨진 돌이 발견되었어요. 예루살렘에서는 대제사장 가야바 가문의 것으로 보이는 유골함도 나왔어요.',
    same: ['한반도에서는 신라(기원전 57년)·고구려(기원전 37년)·백제(기원전 18년)가 세워졌다고 전해져요.', '중국에서는 한나라가 잠시 끊겼다가 후한이 다시 섰어요(기원후 25년).'],
    quiz: { q: '예수님이 태어날 무렵 로마의 황제는?', c: ['아우구스투스', '네로', '알렉산더', '고레스'], a: 0 } },
  { id: 'acts', at: [44, 1], icon: '🛤️', name: '사도행전: 로마의 길 위로', years: '기원후 30~62년경',
    world: ['로마가 닦은 길과 안전한 바닷길 덕분에 복음이 빠르게 퍼졌어요.', '그리스어가 지중해 세계의 공통어여서 어디서나 말이 통했어요.', '글라우디오 황제는 유대인을 로마에서 내보냈어요(기원후 49년경, 행 18:2).'],
    trace: '그리스 델포이에서 나온 비문에 고린도 총독 「갈리오」의 이름이 있어요. 덕분에 바울이 고린도에 있던 때를 기원후 51~52년으로 잡을 수 있어요(행 18:12).',
    same: ['중국에 불교가 전해졌다고 전하는 때예요(기원후 67년경).'],
    quiz: { q: '바울의 고린도 체류 연대를 알려 준 비문에 나오는 총독은?', c: ['갈리오', '빌라도', '벨릭스', '헤롯'], a: 0 } },
  { id: 'paul', at: [45, 1], icon: '✉️', name: '바울 서신과 로마 세계의 도시', years: '기원후 50~67년경',
    world: ['로마·고린도·에베소는 수십만 명이 사는 큰 국제 도시였어요.', '에베소의 아르데미 신전은 세계 7대 불가사의로 꼽혔어요.', '기원후 64년 로마 대화재 뒤 네로 황제가 그리스도인을 박해했어요.'],
    trace: '바울은 편지를 대필자에게 받아 적게 하고 끝에 직접 인사를 썼어요(살후 3:17). 당시 편지 형식(보내는 이 → 받는 이 → 인사 → 감사)을 그대로 따랐어요.',
    same: ['한반도에서는 고구려·신라·백제가 나라의 틀을 갖춰 가던 때예요.'],
    quiz: { q: '세계 7대 불가사의로 꼽힌 신전이 있던 도시는?', c: ['에베소', '예루살렘', '로마', '빌립보'], a: 0 } },
  { id: 'general', at: [58, 1], icon: '🔥', name: '공동 서신: 박해 속의 교회', years: '기원후 60~90년경',
    world: ['기원후 70년 로마 장군 티투스가 예루살렘과 성전을 무너뜨렸어요.', '교회는 유대 사회와 로마 사회 양쪽에서 압박을 받았어요.', '히브리서·베드로전서는 고난 속에서 끝까지 견디라고 격려해요.'],
    trace: '로마의 「티투스 개선문」에는 군인들이 예루살렘 성전의 일곱 등잔대(메노라)를 메고 가는 장면이 새겨져 있어요.',
    same: ['마사다 요새의 마지막 항전이 끝났어요(기원후 73년경).'],
    quiz: { q: '로마 티투스 개선문에 새겨진 성전 기구는?', c: ['일곱 등잔대', '언약궤', '놋뱀', '돌판'], a: 0 } },
  { id: 'revelation', at: [66, 1], icon: '🌈', name: '요한계시록: 소아시아의 일곱 교회', years: '기원후 95년경',
    world: ['도미티아누스 황제(기원후 81~96년)는 자신을 「주이며 신」으로 부르게 했어요.', '소아시아(지금의 튀르키예 서부) 도시들에서는 황제 숭배가 활발했어요.', '요한은 밧모섬에 갇혀 일곱 교회에 편지를 보냈어요.'],
    trace: '일곱 교회가 있던 에베소·서머나·버가모·두아디라·사데·빌라델비아·라오디게아는 실제로 한 바퀴 도는 우편 길 순서대로 놓여 있어요.',
    same: ['중국 후한에서는 채륜이 종이 만드는 법을 개량했어요(기원후 105년).'],
    quiz: { q: '요한이 계시를 받을 때 갇혀 있던 섬은?', c: ['밧모섬', '크레타섬', '구브로섬', '몰타섬'], a: 0 } },
];

// 정답 위치를 고르게: 보기를 시대 순서대로 돌려 놓는다
BI_ERAS.forEach((E, i) => { const Q = E.quiz, r = (i * 3 + 1) % Q.c.length, ans = Q.c[Q.a]; Q.c = Q.c.slice(r).concat(Q.c.slice(0, r)); Q.a = Q.c.indexOf(ans); });

// 각 시대가 시작되는 일차(그 장을 읽는 날). 같은 날 두 시대가 겹치면 뒤의 것을 다음 날로 미룬다.
const BI_ERA_DAY = (() => {
  const key = (b, c) => b * 1000 + c, out = {};
  let last = 0;
  for (const E of BI_ERAS) {
    const k = key(E.at[0], E.at[1]);
    let d = BI_PLAN.findIndex((p) => key(p[0], p[1]) <= k && k <= key(p[2], p[3])) + 1;
    if (d <= last) d = last + 1;
    out[E.id] = d; last = d;
  }
  return out;
})();
const biEraOfDay = (n) => { let cur = BI_ERAS[0]; for (const E of BI_ERAS) if (BI_ERA_DAY[E.id] <= n) cur = E; return cur; };
const biEraStartingOn = (n) => BI_ERAS.find((E) => BI_ERA_DAY[E.id] === n) || null;
const biEraById = (id) => BI_ERAS.find((E) => E.id === id);
const biEraOpen = (E) => BI_ERA_DAY[E.id] <= Math.min(BI_DAYS, biSummary().cursor);   // 지금 읽는 곳까지 열린 시대
const biEq = () => { const s = biS(); return (s.eq = s.eq || {}); };   // 시대 퀴즈에서 고른 답

// 읽기를 마친 일차 본문 아래: 오늘의 묵상 + (새 시대면) 시대 카드 안내
function biMedHTML(n, D) {
  const M = BI_MED[n]; if (!M) return '';
  const [b, c, v, q, pr] = M;
  const part = D && D.parts.find((p) => p.b === b && p.c === c), text = part && part.v[v - 1];
  if (!text) return '';
  return `<div class="bi-med"><h4>🌿 오늘의 묵상</h4>
    <button type="button" class="bi-med-v" data-bix="goto:${b}.${c}.${v}"><span>“${esc(text)}”</span><cite>${esc(BI_BOOKS[b - 1])} ${c}:${v}</cite></button>
    <p class="bi-med-q"><b>💭</b><span>${esc(q)}</span></p>
    <p class="bi-med-p"><b>🙏</b><span>${esc(pr)}</span></p>
    <div class="bi-med-ft"><button type="button" data-bix="medsave:${n}">✍️ 내 한 줄 남기기</button><span class="muted small">묵상 글은 초안이에요</span></div></div>`;
}
function biEraTeaserHTML(n) {
  const E = biEraStartingOn(n); if (!E) return '';
  return `<button type="button" class="bi-era-teaser" data-bix="era:${E.id}"><span>${E.icon}</span><div><small>새 시대에 들어왔어요 · 그때 세계는?</small><b>${esc(E.name)}</b></div><i>›</i></button>`;
}
function biEraLineHTML() {
  const cur = Math.min(BI_DAYS, biSummary().cursor), E = biEraOfDay(cur);
  return `<button type="button" class="bi-eraline" data-bix="era:${E.id}"><span>🗺️ 지금 읽는 시대</span><b>${E.icon} ${esc(E.name)}</b><small>${esc(E.years)}</small><i>›</i></button>`;
}
// 일요일 쉼의 날: 이번 주 묵상 구절 모아 보기
function biWeekMedHTML(days) {
  const xs = days.filter((n) => BI_MED[n] && biIsDone(n)); if (!xs.length) return '';
  return `<div class="bi-wkmed"><small>이번 주 묵상 구절 — 마음에 남은 한 구절을 다시 열어 보세요</small><div>${xs.map((n) => { const [b, c, v] = BI_MED[n]; return `<button type="button" data-bi="open:${n}">${esc(BI_ABBR[b - 1])} ${c}:${v}</button>`; }).join('')}</div></div>`;
}

function renderBiEra(id) {
  ++viewToken; stopRec(); hideTip(); session = null; biTimerStop();
  const E = biEraById(id) || BI_ERAS[0], i = BI_ERAS.indexOf(E), prev = BI_ERAS[i - 1], next = BI_ERAS[i + 1];
  const ans = biEq()[E.id], answered = ans != null, Q = E.quiz;
  if (typeof bamOnce === 'function') { const g = bamOnce('bi:eraview:' + E.id, BAM_RULE.biEra); if (g) setTimeout(() => toast(`새 시대를 펼쳤어요 🎋 +${g}`, 'good'), 400); }   // 시대 카드를 펼쳐 보면 10 (시대마다 한 번)
  app.innerHTML = `<section class="panel bi-era"><div class="det-head"><button class="back-btn" data-bix="eraback" aria-label="돌아가기" title="돌아가기">←</button><h2>그때 세계는 <small class="muted">${i + 1} / ${BI_ERAS.length}</small></h2></div>
    <div class="bi-era-hd"><span>${E.icon}</span><div><b>${esc(E.name)}</b><small>${esc(E.years)} · ${BI_ERA_DAY[E.id]}일차부터</small></div></div>
    <h4>🌍 그때 주변 세계</h4><ul>${E.world.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <h4>🔎 성경 밖의 흔적</h4><p>${esc(E.trace)}</p>
    <h4>🕰️ 같은 시기 다른 곳</h4><ul>${E.same.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <div class="bi-eq"><h4>❓ 한 문제</h4><p>${esc(Q.q)}</p><div class="bi-eq-c">${Q.c.map((t, k) => `<button type="button" data-bix="eq:${E.id}.${k}"${answered ? ' disabled' : ''} class="${answered ? (k === Q.a ? 'ok' : k === ans ? 'no' : '') : ''}">${esc(t)}</button>`).join('')}</div>
      ${answered ? `<p class="small ${ans === Q.a ? 'good' : 'muted'}">${ans === Q.a ? '맞았어요!' : `정답은 「${esc(Q.c[Q.a])}」예요.`}</p>` : '<p class="muted small">처음 맞히면 🎋 3</p>'}</div>
    <p class="muted small">연대는 대략이며 학자마다 견해가 다른 곳이 있어요. 설명은 초안이에요.</p>
    <div class="row bi-era-nav">${prev ? `<button type="button" data-bix="era:${prev.id}">‹ ${esc(prev.name)}</button>` : '<span></span>'}${next ? (biEraOpen(next) ? `<button type="button" data-bix="era:${next.id}">${esc(next.name)} ›</button>` : `<button type="button" disabled>🔒 다음 시대는 읽으면 열려요</button>`) : '<span></span>'}</div>
  </section>`;
  window.scrollTo(0, 0);
}
let biEraBack = null;
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-bix]'); if (!el || curSubject() !== 'bi') return;
  const s = el.dataset.bix, k = s.slice(0, s.indexOf(':') < 0 ? s.length : s.indexOf(':')), v = s.slice(k.length + 1);
  if (k === 'era') { if (!document.querySelector('.bi-era')) biEraBack = document.querySelector('.bi-day') && biDayN ? biDayN : null; return renderBiEra(v); }
  if (k === 'eraback') { const n = biEraBack; biEraBack = null; return n ? renderBiDay(n, biDayBack) : go('home'); }
  if (k === 'eq') {
    const [id, kk] = v.split('.'), E = biEraById(id); if (!E || biEq()[id] != null) return;
    biEq()[id] = +kk; save();
    if (typeof sfx === 'function') sfx(+kk === E.quiz.a ? 'yes' : 'no');   // 딩동댕 / 땡 (2026-12-29 모든 문제 효과음 통일)
    if (+kk === E.quiz.a && typeof bamOnce === 'function') { const g = bamOnce('bi:era:' + id, 3); if (g && typeof toast === 'function') toast(`맞았어요! 🎋 +${g}`, 'good'); }
    return renderBiEra(id);
  }
  if (k === 'goto') {
    const [b, c, vv] = v.split('.'), p = document.querySelector(`#bi-text p[data-b="${b}"][data-c="${c}"][data-v="${vv}"]`);
    if (p) { p.scrollIntoView({ behavior: 'smooth', block: 'center' }); p.classList.add('bi-flash'); setTimeout(() => p.classList.remove('bi-flash'), 1600); }
    return;
  }
  if (k === 'medsave') {
    const n = +v, M = BI_MED[n], D = biDayData; if (!M || !D) return;
    const [b, c, vv] = M, part = D.parts.find((p) => p.b === b && p.c === c), quote = part && part.v[vv - 1]; if (!quote) return;
    const x = { day: n, b1: b, c1: c, v1: vv, b2: b, c2: c, v2: vv, quote, med: n };
    x.ref = biRefOf(x);
    return biNoteDialog(x);
  }
});
// 모임방 대화·초대는 room.js (성경·중학 수학이 함께 쓴다, 2026-12-28)

// ---- 격려 팝업(2027-01-02 사용자 요청) ----
// 읽기 확인을 누른 뒤, 읽은 날 수가 3·10·100·200·300일, 6일마다(한 주), 24일마다(4주 = 한 달), 남은 날이 6일(마지막 한 주), 312일(완독)이 되면,
// 그리고 한 책을 다 읽은 날(그 책이 들어 있는 일차를 모두 읽음)·새 책을 처음 시작한 날에 한 번씩 띄운다. 띄운 것은 S.bi.cheer 에 적어 다시 띄우지 않는다.
// 구절은 bible/dNNN.json 의 개역한글 본문을 그대로 옮김(고치지 않음).
const BI_CHEER_V = {
  lamp: ['주의 말씀은 내 발에 등이요 내 길에 빛이니이다', '시편 119:105'],
  bold: ['마음을 강하게 하고 담대히 하라 두려워 말며 놀라지 말라 네가 어디로 가든지 네 하나님 여호와가 너와 함께 하느니라', '여호수아 1:9'],
  eagle: ['오직 여호와를 앙망하는 자는 새 힘을 얻으리니 독수리의 날개치며 올라감 같을 것이요 달음박질하여도 곤비치 아니하겠고 걸어가도 피곤치 아니하리로다', '이사야 40:31'],
  good: ['우리가 선을 행하되 낙심하지 말찌니 피곤하지 아니하면 때가 이르매 거두리라', '갈라디아서 6:9'],
  goal: ['푯대를 향하여 그리스도 예수 안에서 하나님이 위에서 부르신 부름의 상을 위하여 좇아가노라', '빌립보서 3:14'],
  day: ['오직 여호와의 율법을 즐거워하여 그 율법을 주야로 묵상하는 자로다', '시편 1:2'],
  new: ['이것이 아침마다 새로우니 주의 성실이 크도소이다', '예레미야애가 3:23'],
  bread: ['사람이 떡으로만 살것이 아니요 하나님의 입으로 나오는 모든 말씀으로 살 것이라', '마태복음 4:4'],
  hope: ['우리로 하여금 인내로 또는 성경의 안위로 소망을 가지게 함이니라', '로마서 15:4'],
  race: ['인내로써 우리 앞에 당한 경주를 경주하며', '히브리서 12:1'],
  firm: ['견고하며 흔들리지 말며 항상 주의 일에 더욱 힘쓰는 자들이 되라 이는 너희 수고가 주 안에서 헛되지 않은 줄을 앎이니라', '고린도전서 15:58'],
  fin: ['내가 선한 싸움을 싸우고 나의 달려갈 길을 마치고 믿음을 지켰으니', '디모데후서 4:7'],
};
const BI_CHEER_MONTH = ['bread', 'eagle', 'good', 'firm', 'hope', 'new', 'lamp', 'race', 'goal', 'day', 'bold', 'eagle', 'firm'];
const BI_CHEER_WEEK = ['new', 'day', 'lamp', 'good', 'bread', 'hope'];
const biBookDays = (b) => { const a = []; BI_PLAN.forEach((p, i) => { if (p[0] <= b && b <= p[2]) a.push(i + 1); }); return a; };
function biCheerPick(n) {
  const s = biS(), seen = (s.cheer = s.cheer || {}), D = Object.keys(s.done).length, left = BI_DAYS - D;
  let m = null;
  const at = (key, emo, title, body, v) => { if (!m && !seen[key]) m = { key, emo, title, body, v }; };
  if (D >= BI_DAYS) at('all', '🎉', '1년 1독을 마쳤어요!', `312일, 성경 66권을 처음부터 끝까지 다 읽었어요. 날마다 말씀 앞에 앉았던 그 시간이 가장 큰 열매예요. 정말 수고 많으셨어요.`, 'fin');
  [300, 200, 100].forEach((k) => { if (D === k) at('d' + k, k === 100 ? '💯' : '🏆', `${k}일째 말씀을 읽었어요!`, k === 100 ? '백 날을 말씀과 함께했어요. 이제 읽는 일은 습관이 되었어요. 남은 길도 같은 걸음으로 가요.' : k === 200 ? '벌써 200일! 성경의 3분의 2 가까이 왔어요. 지치지 말고 끝까지 함께해요.' : `300일을 넘었어요. 남은 날은 ${left}일, 결승선이 눈앞이에요!`, k === 100 ? 'firm' : k === 200 ? 'good' : 'race'); });
  if (left === 6) at('last', '🏁', '이제 마지막 한 주!', '남은 날은 6일이에요. 여기까지 온 걸음이면 충분해요. 마지막 주도 기쁘게 마무리해요.', 'goal');
  if (D && D % 24 === 0) at('m' + D / 24, '🗓️', `${D / 24}달째 읽고 있어요`, `4주마다 한 달, 벌써 ${D}일을 읽었어요. 한 달 동안 마음에 남은 구절이 있었나요? 「기록」의 인상 구절에 남겨 두면 좋아요.`, BI_CHEER_MONTH[(D / 24 - 1) % BI_CHEER_MONTH.length]);
  if (D === 10) at('d10', '🔟', '10일을 읽었어요!', '열흘 동안 말씀을 읽었어요. 작은 습관이 자라고 있어요. 이 속도면 1년 1독도 거뜬해요.', 'lamp');
  if (D === 3) at('d3', '🌱', '3일째, 작심삼일을 넘었어요!', '처음 사흘이 가장 어렵대요. 그 고비를 넘었어요. 내일도 이 자리에서 만나요.', 'day');
  if (D && D % 6 === 0) at('w' + D / 6, '📖', `${D / 6}주를 완주했어요`, `한 주 분량(6일)을 다 읽었어요. 잘 쉬고, 한 주 동안 마음에 남은 말씀을 떠올려 보세요.`, BI_CHEER_WEEK[(D / 6 - 1) % BI_CHEER_WEEK.length]);
  // 책: 이 일차에 든 책 가운데 오늘 다 읽은 책 / 처음 시작한 책
  const p = BI_PLAN[n - 1], fin = [], start = [];
  for (let b = p[0]; b <= p[2]; b++) {
    const ds = biBookDays(b);
    if (ds.every(biIsDone) && !seen['bf' + b]) fin.push(b);
    else if (ds.filter(biIsDone).length === 1 && (b > p[0] || p[1] === 1) && !seen['bs' + b] && (b === 1 || !biBookDays(b - 1).every(biIsDone))) start.push(b);   // 앞 책을 다 읽고 이어 온 경우는 「다 읽었어요 · 다음은」으로 이미 알렸다
  }
  const nm = (bs) => bs.map((b) => BI_BOOKS[b - 1]).join('·'), nx = biAfter(n), nxt = nx <= BI_DAYS ? BI_BOOKS[BI_PLAN[nx - 1][0] - 1] : '';
  const bat = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
  const eul = (w) => w + (bat(w) ? '을' : '를');   // 받침 있으면 「을」
  const finTxt = fin.length ? `${eul(nm(fin))} 다 읽었어요!${nxt && !fin.some((b) => BI_BOOKS[b - 1] === nxt) ? ` 다음은 ${nxt}${bat(nxt) ? '이에요' : '예요'}.` : ''}` : '';
  const bookLine = finTxt ? '📕 ' + finTxt : '';
  if (!m && fin.length) m = { key: null, emo: '📕', title: finTxt, body: '한 권을 끝까지 읽었어요. 읽은 책이 하나씩 쌓이고 있어요.', v: BI_CHEER_WEEK[fin[0] % BI_CHEER_WEEK.length] };
  else if (m && bookLine) m.book = bookLine;
  if (!m && start.length) m = { key: null, emo: '🌿', title: `오늘 ${nm(start)} 읽기를 시작했어요`, body: '새 책의 첫 장을 열었어요. 어떤 이야기가 기다리고 있을지, 천천히 따라가 봐요.', v: 'new' };
  if (!m) return null;
  if (m.key) seen[m.key] = 1;
  fin.forEach((b) => { seen['bf' + b] = 1; }); start.forEach((b) => { seen['bs' + b] = 1; });
  save();
  return m;
}
function biCheer(n) {
  const m = biCheerPick(n); if (!m) return;
  const [vt, vr] = BI_CHEER_V[m.v] || BI_CHEER_V.lamp;
  const ov = document.createElement('div'); ov.className = 'modal-ov bi-cheer-ov';
  ov.innerHTML = `<div class="bi-cheer" role="dialog" aria-modal="true"><div class="bc-emo">${m.emo}</div><h3>${esc(m.title)}</h3><p>${esc(m.body)}</p>${m.book ? `<p class="bc-book">${esc(m.book)}</p>` : ''}
    <blockquote>“${esc(vt)}”<cite>${esc(vr)}</cite></blockquote><button type="button" class="bi-go" data-bc-ok>🙏 고마워요</button></div>`;
  const close = () => ov.remove();
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-bc-ok]')) close(); });
  document.body.appendChild(ov);
}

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
