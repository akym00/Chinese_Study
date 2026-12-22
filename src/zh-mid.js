'use strict';
/* ============ 중국어 중급(37주차~): 한 주 구성과 새 레슨 화면 (2026-12-22) ============
   주차 파일의 새 항목(있을 때만 그 레슨을 띄운다):
     idioms[{zh,py,ko,note,ex}] · listen{title,qs[{q,opts,a}]} · dictation[{line,blanks[{zh,py}]}]
     patterns{title,items[{zh,py,ko}]} · reading{title,lines[],qs[],summary{text(___),answers[],extra[]}}
     talk{q,qpy,qko,must[],model} · write{prompt,min,max,must[{label,all[]}],model} · roleplay(상황 설명) · recycle(다시 쓰는 지난 단어)
   하루(15분 안팎 필수 + 「더 하기」):
     1 단어 ① · 2 단어 ② + 성어 · 3 대본 없이 대화 듣기 → 받아쓰기 · 4 문법 + 패턴 바꿔 말하기 · 5 짧은 글 읽기 + 복습 퀴즈 · 6 60초 말하기 (+ 작문)
   중급 입문(37~40주, 2026-12-22): 분량을 줄여 초급에서 넘어오게 한다 — talk.sec(30·45초), listen.easy(대본 보기 안내), 성어 없는 주는 2일차 미니 퀴즈 필수. */
function midSteps(steps, w, type, a, b) {
  const v = w.vocab;
  switch (type.id) {
    case 'mw1':
      steps.push({ kind: 'words', title: '오늘의 단어', min: 5, items: a },
                 { kind: 'quiz', title: '미니 퀴즈', min: 5, items: a, pool: v },
                 { kind: 'tone', title: '성조 듣기', min: 4, items: a, opt: true },
                 { kind: 'trace', title: '한자 쓰기', min: 6, items: a, opt: true },
                 { kind: 'typepy', title: '병음 쓰기', min: 6, items: a, opt: true });
      break;
    case 'mw2':
      steps.push({ kind: 'words', title: '오늘의 단어', min: 5, items: b });
      { const idm = (w.idioms || []).length;   // 성어가 없는 주(중급 입문 37~38주)는 미니 퀴즈가 필수
        if (idm) steps.push({ kind: 'idiom', title: '성어', min: 4, items: w.idioms });
        steps.push({ kind: 'quiz', title: '미니 퀴즈', min: 5, items: b, pool: v, opt: !!idm }); }
      steps.push({ kind: 'trace', title: '한자 쓰기', min: 6, items: b, opt: true },
                 { kind: 'typepy', title: '병음 쓰기', min: 6, items: b, opt: true });
      break;
    case 'mlisten':
      if (w.listen) steps.push({ kind: 'long', key: 'mlong', title: '대본 없이 듣기', min: 6, long: { title: w.listen.title, lines: w.dialogue, qs: w.listen.qs, easy: !!w.listen.easy } });
      if ((w.dictation || []).length) steps.push({ kind: 'dict', title: '받아쓰기', min: 5, items: w.dictation, lines: w.dialogue });
      steps.push({ kind: 'dialogue', title: '대본 보며 듣기', min: 5, lines: w.dialogue, pages: w.dialoguePages, opt: true },
                 { kind: 'speak', title: '대화 롤플레이', min: 5, lines: w.dialogue, pages: w.dialoguePages, roleplay: true, opt: true });
      break;
    case 'mgrammar':
      steps.push({ kind: 'grammar', title: '문법 포인트', min: 6, items: w.grammar });
      if (w.patterns) steps.push({ kind: 'pattern', title: '바꿔 말하기', min: 6, data: w.patterns });
      steps.push({ kind: 'sentences', title: '핵심 문장', min: 5, items: w.sentences, opt: true },
                 { kind: 'speak', title: '따라 말하기', min: 5, lines: w.sentences.slice(0, 5), opt: true });
      break;
    case 'mread': {
      if (w.reading) steps.push({ kind: 'read', title: '짧은 글 읽기', min: 9, data: w.reading, vocab: v });
      const old = prevWeekWords(w.week, 4, v.map((x) => x.zh));
      steps.push({ kind: 'quiz', title: '복습 퀴즈', min: 5, items: shuffle([...shuffle(v).slice(0, 8 - old.length), ...old]), pool: v.concat(old) });
      break;
    }
    case 'mout':
      if (w.talk) steps.push({ kind: 'talk', title: `${w.talk.sec || 60}초 말하기`, min: w.talk.sec && w.talk.sec < 60 ? 4 : 6, data: w.talk });
      { const hb = !!hskBank(levelIdxOfWeek(w.week));   // HSK 4 문제 은행이 아직 없으면 작문을 필수로
        if (hb) steps.push({ kind: 'hsk', title: 'HSK 모의 문제', min: 6, data: w });
        if (w.write) steps.push({ kind: 'write', title: '작문', min: 6, data: w.write, opt: hb }); }
      steps.push({ kind: 'build', title: '문장 만들기', min: 8, data: w, opt: true });
      { const li = levelIdxOfWeek(w.week), sg = curriculum.stages[li]; if (sg && sg.to === w.week) steps.push({ kind: 'ltest', title: `${LV(li).name} 단계 평가`, min: 10, stage: li, opt: true }); }
      break;
  }
}

// 병음 비교: 성조까지(공백·작은따옴표·문장부호 무시) / 성조 없이
const pyTone = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[\s'’·,，.。!！?？]/g, '').replace(/v/g, 'ü');
const pyBare = (s) => pyTone(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[1-5]/g, '');

/* ---------- 성어 카드 ---------- */
function stepIdiom(st, next) {
  pagedStep(st.items.map((it) => `<div class="md-idwrap"><div class="card big md-idiom">
      <div class="hanzi" data-say="${esc(it.zh)}">${esc(it.zh)}</div>
      <div class="py">${esc(it.py)}</div><div class="ko">${esc(it.ko)}</div>
      <p class="md-note">${esc(it.note || '')}</p>
      <button type="button" class="icon" data-say="${esc(it.zh)}" aria-label="듣기">🔊</button></div>
    ${it.ex ? `<div class="sx gr-ex">
      <div class="sx-ko sx-hz wfx" data-say="${esc(it.ex.zh)}">${esc(it.ex.zh)}</div>
      <div class="sx-btns"><button type="button" class="sx-b sx-spk" data-say="${esc(it.ex.zh)}" aria-label="듣기">🔊</button>
        <button type="button" class="sx-b" data-rv="ko" aria-expanded="false">한글</button><button type="button" class="sx-b" data-rv="py" aria-expanded="false">한어병음</button></div>
      <div class="sx-out" hidden><div class="rv-body sx-kot wfx" data-rvb="ko" hidden>${esc(it.ex.ko)}</div><div class="rv-body sx-py wfx" data-rvb="py" hidden>${esc(it.ex.py)}</div></div></div>` : ''}</div>`),
  next, { hint: '생활에서 실제로 쓰는 성어예요. 소리를 듣고 예문과 함께 익혀 보세요.', done: '다 봤어요 →', after: () => fitWfx(app) });
}

/* ---------- 받아쓰기: 대화 한 줄을 듣고 빈칸 2~3곳을 한자나 병음으로 ---------- */
function stepDict(st, next) {
  let i = 0, score = 0, total = 0;
  const show = () => {
    if (i >= st.items.length) return result();
    const it = st.items[i], ln = st.lines[it.line], tk = viewToken;
    let html = esc(ln.zh);
    it.blanks.forEach((b, k) => { html = html.replace(esc(b.zh), `<input class="md-blank" data-k="${k}" size="${Math.max(3, b.zh.length * 2)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="빈칸 ${k + 1}">`); });
    app.innerHTML = frame(`<p class="hint">${i + 1} / ${st.items.length} · 대화 한 줄을 듣고 빈칸을 한자 또는 병음으로 채우세요. 성조 표시는 없어도 돼요.</p>
      <div class="card md-dict"><b class="sp">${esc(ln.sp || '')}</b><div class="md-line">${html}</div>
        <div class="md-ko muted" hidden>${esc(ln.ko)}</div><div class="md-msg"></div></div>
      <div class="row"><button type="button" id="md-say">🔊 다시 듣기</button><button type="button" id="md-show">정답 보기</button><button type="button" class="primary" id="md-ok">확인</button></div>`);
    const say = () => speak(ln.zh, ln.sp || '');
    setTimeout(() => { if (tk === viewToken) say(); }, 300);
    document.getElementById('md-say').onclick = say;
    const ins = [...app.querySelectorAll('.md-blank')];
    let tries = 0;
    const finishLine = (msg) => {
      app.querySelector('.md-ko').hidden = false;
      app.querySelector('.md-msg').innerHTML = msg;
      const r = app.querySelector('.row'); r.innerHTML = '<button type="button" id="md-say2">🔊 다시 듣기</button><button type="button" class="primary" id="md-nx">다음 →</button>';
      document.getElementById('md-say2').onclick = say;
      document.getElementById('md-nx').onclick = () => { i++; show(); };
    };
    document.getElementById('md-show').onclick = () => {
      ins.forEach((x) => { const b = it.blanks[+x.dataset.k]; x.value = b.zh; x.disabled = true; x.classList.add('shown'); });
      total += it.blanks.length;
      finishLine(it.blanks.map((b) => `${esc(b.zh)} <small>${esc(b.py)}</small>`).join(' · '));
    };
    document.getElementById('md-ok').onclick = () => {
      tries++;
      let allOk = true; const notes = [];
      ins.forEach((x) => {
        if (x.disabled) return;
        const b = it.blanks[+x.dataset.k], v = x.value.trim();
        const ok = v === b.zh || (v && pyTone(v) === pyTone(b.py)), near = !ok && v && pyBare(v) === pyBare(b.py);
        if (ok || near) {
          x.disabled = true; x.value = b.zh; x.classList.add('right');
          if (tries === 1) score++;
          if (near && /[^\x00-\x7f]/.test(b.py) && /[^\x00-\x7f]/.test(v)) notes.push(`${b.zh}: 성조 확인 ${b.py}`);
        } else { allOk = false; x.classList.add('wrong'); setTimeout(() => x.classList.remove('wrong'), 600); }
      });
      if (allOk) { total += it.blanks.length; finishLine(`<span class="md-good">맞았어요!</span>${notes.length ? ` <small>${esc(notes.join(' · '))}</small>` : ''}`); }
      else app.querySelector('.md-msg').textContent = '틀린 칸이 있어요. 다시 듣고 고쳐 보세요.';
    };
    ins[0] && ins[0].addEventListener('keydown', (e) => { if (e.key === 'Enter') document.getElementById('md-ok').click(); });
  };
  const result = () => {
    markDone(st);
    app.innerHTML = frame(`<div class="center"><div class="resultpanda">${pandaFace(moodOf(score, total || 1))}</div><h2>${score} / ${total}</h2>
      <p class="muted">처음에 맞힌 빈칸 수예요. 안 들린 낱말은 🐢 0.8× 로 다시 들어 보세요.</p>
      <div class="row"><button id="nx" class="primary">계속 →</button></div></div>`);
    document.getElementById('nx').onclick = next;
  };
  show();
}

/* ---------- 패턴 바꿔 말하기: 한국어를 보고 말한 뒤 정답 듣기(🎤 말해 보기·녹음 그대로) ---------- */
function stepPattern(st, next) {
  const P = st.data;
  pagedStep(P.items.map((l) => `<div class="md-pat"><b>${esc(P.title)}</b></div>${speakLineHTML(l, session.week)}`), next,
    { hint: '한국어를 보고 먼저 중국어로 말해 본 뒤, 「한자」·🔊 로 정답을 확인하세요.', done: '다 했어요 →', cls: 'sx-paged', after: () => { fitWfx(app); if (typeof hydrateRecs === 'function') hydrateRecs(); } });
}

/* ---------- 짧은 글 읽기: 문장마다 🔊·병음·뜻, 이 주 새 단어는 눌러서 뜻 → 이해 문제 → 빈칸 요약 ---------- */
function stepRead(st, next) {
  const R = st.data, words = (st.vocab || []).slice().sort((x, y) => y.zh.length - x.zh.length);
  const mark = (s) => {   // 이 주 새 단어를 눌러 볼 수 있게 감싼다(긴 단어 먼저)
    let out = '', k = 0;
    while (k < s.length) {
      const wd = words.find((x) => s.startsWith(x.zh, k));
      if (wd) { out += `<span class="rw" data-rw="${esc(wd.zh)}">${esc(wd.zh)}</span>`; k += wd.zh.length; } else { out += esc(s[k]); k++; }
    }
    return out;
  };
  let score = 0, total = 0;
  const read = () => {
    app.innerHTML = frame(`<p class="hint">밑줄 친 낱말은 이번 주 새 단어예요. 누르면 뜻이 나와요. 다 읽으면 문제를 풀어요.</p>
      <div class="card md-read"><h3>「${esc(R.title)}」</h3>
        ${R.lines.map((l, k) => `<div class="sx md-rs" data-k="${k}"><div class="md-rz">${mark(l.zh)}</div>
          <div class="sx-btns"><button type="button" class="sx-b sx-spk" data-say="${esc(l.zh)}" aria-label="듣기">🔊</button>
          <button type="button" class="sx-b" data-rv="py" aria-expanded="false">병음</button><button type="button" class="sx-b" data-rv="ko" aria-expanded="false">뜻</button></div>
          <div class="sx-out" hidden><div class="rv-body sx-py" data-rvb="py" hidden>${esc(l.py)}</div><div class="rv-body sx-kot" data-rvb="ko" hidden>${esc(l.ko)}</div></div></div>`).join('')}
        <div class="md-wtip" hidden></div></div>
      <div class="row"><button type="button" id="md-all">▶ 전체 듣기</button><button type="button" class="primary" id="md-q">문제 풀기 →</button></div>`);
    const tip = app.querySelector('.md-wtip');
    app.querySelectorAll('.rw').forEach((s) => { s.onclick = (e) => {
      e.stopPropagation(); const wd = words.find((x) => x.zh === s.dataset.rw);
      app.querySelectorAll('.rw.on').forEach((x) => x.classList.remove('on')); s.classList.add('on');
      tip.hidden = false; tip.innerHTML = `<b>${esc(wd.zh)}</b> ${esc(wd.py)} · ${esc(wd.ko)} <button type="button" class="icon" data-say="${esc(wd.zh)}" aria-label="듣기">🔊</button>`;
      const box = s.closest('.md-rs'); box.after(tip);
    }; });
    document.getElementById('md-all').onclick = async (e) => {
      e.target.disabled = true;
      await playLines(R.lines, (k) => app.querySelectorAll('.md-rs').forEach((x) => x.classList.toggle('on', +x.dataset.k === k)));
      const b = document.getElementById('md-all'); if (b) b.disabled = false;
    };
    document.getElementById('md-q').onclick = () => { qi = 0; ask(); };
  };
  const qs = (R.qs || []).map((q) => ({ ...q, order: shuffle(q.opts.map((_, k) => k)) }));
  let qi = 0;
  const ask = () => {
    if (qi >= qs.length) return summary();
    const q = qs[qi], tk = viewToken; let first = true;
    app.innerHTML = frame(`<p class="hint">이해 문제 ${qi + 1} / ${qs.length}</p>
      <div class="qframe"><div class="card big"><div class="sx-hz md-qz">${esc(q.q)}</div></div>
      <div class="opts qz-zh">${q.order.map((k) => `<button class="opt zh" data-k="${k}">${esc(q.opts[k])}</button>`).join('')}</div></div>
      <div class="row"><button id="md-back">↺ 글 다시 보기</button></div>`);
    if (typeof fitOptLines === 'function') fitOptLines(app.querySelector('.opts'));
    document.getElementById('md-back').onclick = read;
    app.querySelectorAll('.opt').forEach((b) => { b.onclick = () => {
      const ok = +b.dataset.k === q.a;
      if (first) { first = false; total++; if (ok) score++; }
      if (!ok) { b.disabled = true; b.classList.add('wrong'); return; }
      app.querySelectorAll('.opt').forEach((x) => { x.disabled = true; }); b.classList.add('right');
      setTimeout(() => { if (tk === viewToken) { qi++; ask(); } }, 900);
    }; });
  };
  const summary = () => {
    const S_ = R.summary; if (!S_) return result();
    const filled = [], chips = shuffle([...S_.answers, ...(S_.extra || [])]);
    let firstTry = true;
    const draw = () => {
      let n = 0;
      const txt = esc(S_.text).replace(/___/g, () => { const k = n++; return `<span class="md-gap${k === filled.length ? ' now' : ''}">${filled[k] ? esc(filled[k]) : `(${k + 1})`}</span>`; });
      app.innerHTML = frame(`<p class="hint">빈칸 요약 · 글의 내용에 맞게 (${Math.min(filled.length + 1, S_.answers.length)})번 빈칸에 들어갈 낱말을 고르세요.</p>
        <div class="card md-sum">${txt}</div>
        <div class="md-chips">${chips.map((c) => `<button type="button" class="opt zh md-chip" data-c="${esc(c)}"${filled.includes(c) ? ' disabled' : ''}>${esc(c)}</button>`).join('')}</div>`);
      app.querySelectorAll('.md-chip').forEach((b) => { b.onclick = () => {
        if (b.dataset.c === S_.answers[filled.length]) {
          if (firstTry) score++; total++; firstTry = true; filled.push(b.dataset.c);
          if (filled.length >= S_.answers.length) { draw(); setTimeout(result, 700); } else draw();
        } else { if (firstTry) { firstTry = false; } b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 600); }
      }; });
    };
    draw();
  };
  const result = () => {
    markDone(st);
    app.innerHTML = frame(`<div class="center"><div class="resultpanda">${pandaFace(moodOf(score, total || 1))}</div><h2>${score} / ${total}</h2>
      <p class="muted">처음에 맞힌 문제 수예요. 글을 한 번 더 소리 내어 읽어 보면 좋아요.</p>
      <div class="row"><button id="md-again">글 다시 읽기</button><button id="nx" class="primary">계속 →</button></div></div>`);
    document.getElementById('md-again').onclick = () => { read(); const q = document.getElementById('md-q'); q.textContent = '계속 →'; q.onclick = next; };
    document.getElementById('nx').onclick = next;
  };
  read();
}

/* ---------- 60초 말하기: 질문 → 녹음(녹음 보관함에도 저장) → 모범 답안 → 필수 표현 스스로 표시 ---------- */
function stepTalk(st, next) {
  const T = st.data, sec = T.sec || 60, sent = sec < 45 ? '2~3문장' : sec < 60 ? '3~4문장' : '4~5문장'; let timer = null, shown = false;
  const draw = () => {
    app.innerHTML = frame(`<p class="hint">질문에 ${sec}초 동안 대답해 보세요. 아래 표현을 넣어 ${sent}으로 이어 말하면 좋아요. 판정은 하지 않아요.</p>
      <div class="card md-talk"><div class="sx-hz md-tq" data-say="${esc(T.q)}">${esc(T.q)} <button type="button" class="icon" data-say="${esc(T.q)}" aria-label="듣기">🔊</button></div>
        <div class="muted small">${esc(T.qpy || '')}</div><div class="md-tko">${esc(T.qko || '')}</div>
        <div class="md-must">${T.must.map((m, k) => `<label class="md-mk"><input type="checkbox" data-m="${k}"> ${esc(m)}</label>`).join('')}</div>
        <div class="line md-tline" data-zh="${esc(T.q)}" data-lw="${session.week}">
          <div class="row"><button type="button" class="sx-b sx-rec md-recb" data-rec>⏺ 녹음</button><span class="md-clock">${sec}초</span></div>
          <div class="mic-result"></div><div class="recs"></div></div></div>
      <div class="card md-model"${shown ? '' : ' hidden'}><b>모범 답안</b>
        <div class="sx-hz md-mz">${esc(T.model.zh)}</div><div class="muted small">${esc(T.model.py)}</div><div class="md-tko">${esc(T.model.ko)}</div>
        <button type="button" id="md-mplay">🔊 모범 답안 듣기</button></div>
      <div class="row">${shown ? '' : '<button type="button" id="md-show">모범 답안 보기</button>'}<button type="button" class="primary" id="nx"${shown ? '' : ' disabled'}>계속 →</button></div>
      <p class="muted small center">표현에 체크하는 건 스스로 점검용이에요. 녹음은 「녹음」 탭에도 저장돼요.</p>`);
    if (typeof hydrateRecs === 'function') hydrateRecs();
    const rb = app.querySelector('.md-recb'), clock = app.querySelector('.md-clock');
    rb.addEventListener('click', () => setTimeout(() => {
      clearInterval(timer);
      if (!rb.classList.contains('recording')) { clock.textContent = `${sec}초`; return; }
      const t0 = Date.now();
      timer = setInterval(() => { if (!document.body.contains(clock) || !rb.classList.contains('recording')) { clearInterval(timer); clock.textContent = `${sec}초`; return; } clock.textContent = `${Math.max(0, sec - Math.floor((Date.now() - t0) / 1000))}초`; }, 250);
    }, 400));
    const mp = document.getElementById('md-mplay'); if (mp) mp.onclick = () => speak(T.model.zh);
    const sh = document.getElementById('md-show'); if (sh) sh.onclick = () => { shown = true; stopRec(); draw(); };
    document.getElementById('nx').onclick = () => { clearInterval(timer); stopRec(); next(); };
  };
  draw();
}

/* ---------- 작문: 필수 표현 사용 표시·글자 수 → 모범문. 쓴 글은 이 기기와 서버(state.zhw)에 ---------- */
function stepWrite(st, next) {
  const W = st.data, wk = session.week; S.zhw = S.zhw || {};
  const prev = (S.zhw[wk] && S.zhw[wk].text) || '';
  const count = (s) => (s.match(/[\u3400-\u9fff]/g) || []).length;
  app.innerHTML = frame(`<p class="hint">${esc(W.prompt)} (${W.min}~${W.max}자)</p>
    <div class="md-must">${W.must.map((m, k) => `<span class="md-mw" data-m="${k}">${esc(m.label)}</span>`).join('')}</div>
    <textarea id="md-txt" class="md-txt" rows="5" placeholder="여기에 중국어로 써 보세요">${esc(prev)}</textarea>
    <div class="md-cnt muted small"></div>
    <div class="card md-model" hidden><b>모범문</b><div class="sx-hz md-mz">${esc(W.model.zh)}</div><div class="muted small">${esc(W.model.py)}</div><div class="md-tko">${esc(W.model.ko)}</div>
      <button type="button" id="md-mplay">🔊 듣기</button></div>
    <div class="row"><button type="button" id="md-show">모범문 보기</button><button type="button" class="primary" id="nx">저장하고 계속 →</button></div>`);
  const ta = document.getElementById('md-txt'), cnt = app.querySelector('.md-cnt');
  const upd = () => {
    const t = ta.value, n = count(t);
    W.must.forEach((m, k) => app.querySelector(`.md-mw[data-m="${k}"]`).classList.toggle('ok', m.all.every((x) => t.includes(x))));
    cnt.textContent = `${n}자${n < W.min ? ` · ${W.min - n}자 더` : n > W.max ? ' · 조금 길어요' : ' · 좋아요'}`;
  };
  ta.addEventListener('input', upd); upd();
  document.getElementById('md-show').onclick = (e) => { app.querySelector('.md-model').hidden = false; e.target.remove(); };
  document.getElementById('md-mplay').onclick = () => speak(W.model.zh);
  document.getElementById('nx').onclick = () => {
    const t = ta.value.trim();
    if (t) { S.zhw[wk] = { text: t.slice(0, 600), at: todayStr() }; save(); }
    next();
  };
}

const MID_STEPS = { idiom: stepIdiom, dict: stepDict, pattern: stepPattern, read: stepRead, talk: stepTalk, write: stepWrite };
