/* ============ 중학 수학 (ma) — 데이터 ============
   2022 개정 교육과정 중1~중3 단원. ready: true 인 단원만 문제·개념이 들어 있다(차례로 채운다).
   글 표기: a^b → 거듭제곱(위첨자), × ÷ − 는 그대로. 화면에서는 maFmt 가 바꾼다.
   문제: { id, t: 유형, lv: 1 기본 · 2 실력 · 3 심화, q, ch: [보기 5개] | 없음(숫자 답), a: 보기 번호(0부터) | 숫자,
          hint: [방향 → 식 세우기 → 계산 직전], sol: [풀이 한 줄씩], miss: 자주 틀리는 곳, tip: 가르치는 요령(가르치는 사람 모드) }
   문제는 교과서·문제집 문제를 옮기지 않고 유형만 참고해 새로 만든 초안이다(검수 전). 숫자 답은 scripts/check_math.js 로 검산. */
const MA_UNITS = [
  // ── 중1 ──
  { id: 'm1-01', g: 1, n: 1, area: '수와 연산', name: '소인수분해', ready: true },
  { id: 'm1-02', g: 1, n: 2, area: '수와 연산', name: '정수와 유리수' },
  { id: 'm1-03', g: 1, n: 3, area: '변화와 관계', name: '문자의 사용과 식의 계산' },
  { id: 'm1-04', g: 1, n: 4, area: '변화와 관계', name: '일차방정식' },
  { id: 'm1-05', g: 1, n: 5, area: '변화와 관계', name: '좌표평면과 그래프' },
  { id: 'm1-06', g: 1, n: 6, area: '도형과 측정', name: '기본 도형' },
  { id: 'm1-07', g: 1, n: 7, area: '도형과 측정', name: '작도와 합동' },
  { id: 'm1-08', g: 1, n: 8, area: '도형과 측정', name: '평면도형의 성질' },
  { id: 'm1-09', g: 1, n: 9, area: '도형과 측정', name: '입체도형의 성질' },
  { id: 'm1-10', g: 1, n: 10, area: '자료와 가능성', name: '자료의 정리와 해석' },
  // ── 중2 ──
  { id: 'm2-01', g: 2, n: 1, area: '수와 연산', name: '유리수와 순환소수' },
  { id: 'm2-02', g: 2, n: 2, area: '변화와 관계', name: '식의 계산' },
  { id: 'm2-03', g: 2, n: 3, area: '변화와 관계', name: '일차부등식' },
  { id: 'm2-04', g: 2, n: 4, area: '변화와 관계', name: '연립일차방정식' },
  { id: 'm2-05', g: 2, n: 5, area: '변화와 관계', name: '일차함수와 그래프' },
  { id: 'm2-06', g: 2, n: 6, area: '도형과 측정', name: '삼각형과 사각형의 성질' },
  { id: 'm2-07', g: 2, n: 7, area: '도형과 측정', name: '도형의 닮음' },
  { id: 'm2-08', g: 2, n: 8, area: '도형과 측정', name: '피타고라스 정리' },
  { id: 'm2-09', g: 2, n: 9, area: '자료와 가능성', name: '경우의 수와 확률' },
  // ── 중3 ──
  { id: 'm3-01', g: 3, n: 1, area: '수와 연산', name: '제곱근과 실수' },
  { id: 'm3-02', g: 3, n: 2, area: '변화와 관계', name: '다항식의 곱셈과 인수분해' },
  { id: 'm3-03', g: 3, n: 3, area: '변화와 관계', name: '이차방정식' },
  { id: 'm3-04', g: 3, n: 4, area: '변화와 관계', name: '이차함수와 그래프' },
  { id: 'm3-05', g: 3, n: 5, area: '도형과 측정', name: '삼각비' },
  { id: 'm3-06', g: 3, n: 6, area: '도형과 측정', name: '원의 성질' },
  { id: 'm3-07', g: 3, n: 7, area: '자료와 가능성', name: '대푯값과 산포도·상관관계' },
];

// 단원별 유형·개념·문제
const MA_CONTENT = {
  'm1-01': {
    types: [
      ['T1', '소수와 합성수', 'C1'], ['T2', '거듭제곱', 'C2'], ['T3', '소인수분해 하기', 'C3'], ['T4', '약수와 약수의 개수', 'C4'],
      ['T5', '제곱인 수 만들기', 'C5'], ['T6', '최대공약수', 'C6'], ['T7', '최소공배수', 'C7'], ['T8', '최대공약수·최소공배수 활용', 'C8'],
    ],
    concepts: [
      { id: 'C1', title: '소수와 합성수',
        body: ['<b>소수</b>: 1보다 큰 자연수 중 약수가 1과 자기 자신뿐인 수 (약수가 2개)', '<b>합성수</b>: 1보다 큰 자연수 중 소수가 아닌 수 (약수가 3개 이상)', '<b>1</b>은 소수도 합성수도 아니다.', '<b>2</b>는 소수 중 유일한 짝수다.'],
        ex: '소수 찾기: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29 … (1부터 30까지 10개)',
        miss: '1을 소수로 생각하거나, 「소수는 모두 홀수」라고 생각하는 실수가 많아요.',
        tip: '「약수의 개수」로 분류하게 하세요: 1개(1) · 2개(소수) · 3개 이상(합성수). 에라토스테네스의 체로 1~50을 직접 지워 보게 하면 오래 기억합니다.' },
      { id: 'C2', title: '거듭제곱',
        body: ['같은 수를 여러 번 곱한 것을 간단히 나타낸 것: 2×2×2 = 2^3', '2^3 에서 2는 <b>밑</b>, 3은 <b>지수</b> (곱한 횟수)', '서로 다른 수가 섞이면 밑끼리 묶는다: 2×2×3×3×3 = 2^2×3^3'],
        ex: '3^4 = 3×3×3×3 = 81',
        miss: '2^3 을 2×3 = 6 으로, 5+5+5 를 5^3 으로 쓰는 실수 (더하기는 곱셈 5×3)',
        tip: '「지수 = 곱한 개수」를 소리 내어 말하게 하세요. 2^3 과 3^2 를 나란히 계산해 다르다는 것을 보여 주면 효과적입니다.' },
      { id: 'C3', title: '소인수분해',
        body: ['<b>인수</b>: 자연수 a = b×c 일 때 b, c', '<b>소인수</b>: 소수인 인수', '<b>소인수분해</b>: 자연수를 소인수만의 곱으로 나타내는 것', '작은 소수(2, 3, 5, 7…)부터 차례로 나누고, 몫이 소수가 되면 멈춘다.', '결과는 거듭제곱으로, 작은 소인수부터 쓴다.'],
        ex: '60 → 2)60, 2)30, 3)15, 5 ⇒ 60 = 2^2×3×5',
        miss: '60 = 4×15 처럼 소수가 아닌 수(4, 15, 6, 10…)를 남기면 소인수분해가 아니에요.',
        tip: '나눗셈 계단식과 가지치기(나무 그림) 두 방법을 모두 보여 주고, 끝까지 소수만 남았는지 「검산 곱하기」를 습관화시키세요.' },
      { id: 'C4', title: '약수와 약수의 개수',
        body: ['a^m×b^n (a, b는 서로 다른 소수)의 약수는 a^x×b^y 꼴 (x는 0~m, y는 0~n)', '약수의 개수 = (m+1)×(n+1)', '소인수가 셋이면 (m+1)(n+1)(l+1)'],
        ex: '2^3×3^2 의 약수의 개수 = (3+1)×(2+1) = 12개',
        miss: '지수를 그대로 곱해 3×2 = 6 이라고 하는 실수 (지수 0, 즉 1을 빠뜨림)',
        tip: '표(가로 2^0~2^3, 세로 3^0~3^2)를 그려 칸 수를 세게 하면 「+1」의 이유가 보입니다.' },
      { id: 'C5', title: '제곱인 수 만들기',
        body: ['어떤 자연수의 제곱인 수는 소인수분해 했을 때 <b>모든 지수가 짝수</b>다.', '곱해서 만들기: 지수가 홀수인 소인수를 하나씩 더 곱한다.', '나누어서 만들기: 지수가 홀수인 소인수로 한 번씩 나눈다.'],
        ex: '48 = 2^4×3 → 3을 곱하면 2^4×3^2 = 144 = 12^2',
        miss: '「가장 작은 수」를 구할 때 이미 짝수인 지수의 소인수까지 곱해 버리는 실수',
        tip: '36 = 2^2×3^2, 100 = 2^2×5^2 같은 제곱수를 먼저 분해해 보고 규칙(지수 짝수)을 스스로 찾게 하세요.' },
      { id: 'C6', title: '최대공약수',
        body: ['공약수 중 가장 큰 수', '소인수분해 후 <b>공통인 소인수</b>를 골라 <b>지수가 작은 것</b>(같으면 그대로)을 곱한다.', '공약수는 모두 최대공약수의 약수다.', '최대공약수가 1이면 두 수는 <b>서로소</b>다.'],
        ex: '2^3×3^2×5 와 2^2×3^3×7 → 최대공약수 2^2×3^2 = 36',
        miss: '최대공약수에 공통이 아닌 소인수(5, 7)를 넣거나 큰 지수를 고르는 실수',
        tip: '「최대공약수 = 작은 지수, 최소공배수 = 큰 지수」를 짝으로 외우게 하고, 세로로 맞춰 쓰는 정리법을 보여 주세요.' },
      { id: 'C7', title: '최소공배수',
        body: ['공배수 중 가장 작은 수', '소인수분해 후 <b>모든 소인수</b>를 골라 <b>지수가 큰 것</b>을 곱한다.', '공배수는 모두 최소공배수의 배수다.', '두 수 A, B에서 A×B = (최대공약수)×(최소공배수)'],
        ex: '12 = 2^2×3, 18 = 2×3^2 → 최소공배수 2^2×3^2 = 36',
        miss: '공통인 소인수만 곱하거나, 두 수를 그냥 곱해 버리는 실수 (12×18 = 216)',
        tip: '공통 나눗셈(L자 나눗셈)으로 최대공약수와 최소공배수를 한 번에 구하는 방법을 함께 가르치면 학원 수업에서 바로 씁니다.' },
      { id: 'C8', title: '활용 문제 — 무엇을 구할까?',
        body: ['<b>최대공약수</b>: 「되도록 많은 사람에게 똑같이 나누기」, 「가장 큰 정사각형으로 빈틈없이 채우기」, 「어떤 수로 나누면 나머지가…」', '<b>최소공배수</b>: 「동시에 다시 출발·만남」, 「가장 작은 정사각형·정육면체 만들기」, 「톱니바퀴가 처음으로 다시 맞물림」'],
        ex: '사과 48개, 귤 72개를 최대한 많은 학생에게 똑같이 → 최대공약수 24명',
        miss: '나머지가 있는 문제에서 나머지를 빼지 않고 최대공약수를 구하는 실수',
        tip: '문장에서 「나누다·쪼개다 → 최대공약수 / 만나다·쌓다 → 최소공배수」 열쇳말에 밑줄 긋는 연습을 시키세요.' },
    ],
    problems: [
      // T1 소수와 합성수
      { id: 'm1-01-01', t: 'T1', lv: 1, q: '다음 중 소수인 것은?', ch: ['1', '9', '15', '17', '21'], a: 3,
        hint: ['소수는 약수가 1과 자기 자신, 딱 2개인 수예요.', '각 수를 작은 소수 3, 5, 7로 나누어 보세요.', '9=3×3, 15=3×5, 21=3×7 이에요.'],
        sol: ['1은 약수가 1개뿐이라 소수가 아니다.', '9 = 3×3, 15 = 3×5, 21 = 3×7 → 합성수', '17의 약수는 1, 17 뿐 → 소수'], miss: '1을 소수로 고르는 실수가 가장 많아요.' },
      { id: 'm1-01-02', t: 'T1', lv: 1, q: '1부터 30까지의 자연수 중 소수는 모두 몇 개인가?', a: 10,
        hint: ['2부터 차례로 약수가 2개인 수를 찾아요.', '2, 3, 5, 7 의 배수(자기 자신 빼고)를 지워 보세요.', '남는 수: 2, 3, 5, 7, 11, 13, …'],
        sol: ['2, 3, 5, 7, 11, 13, 17, 19, 23, 29', '모두 10개'], miss: '1을 세거나, 짝수 소수 2를 빠뜨리는 실수' },
      { id: 'm1-01-03', t: 'T1', lv: 2, q: '다음 설명 중 옳은 것은?', ch: ['1은 소수이다.', '모든 소수는 홀수이다.', '합성수는 약수가 3개 이상이다.', '가장 작은 합성수는 2이다.', '두 소수의 곱은 항상 홀수이다.'], a: 2,
        hint: ['반례(맞지 않는 예) 하나만 찾으면 틀린 문장이에요.', '짝수인 소수가 있는지 생각해 보세요.', '2는 소수이고, 2×3 = 6 은 짝수예요.'],
        sol: ['① 1은 소수도 합성수도 아니다.', '② 2는 짝수인 소수다.', '③ 옳다.', '④ 가장 작은 합성수는 4', '⑤ 2×3 = 6 은 짝수'], miss: '② 「소수는 모두 홀수」를 옳다고 고르는 실수', tip: '서술형 판단 문제는 「반례 하나」를 찾는 습관을 들이게 하세요.' },
      { id: 'm1-01-04', t: 'T1', lv: 2, q: '20보다 크고 40보다 작은 자연수 중 합성수는 모두 몇 개인가?', a: 15,
        hint: ['먼저 범위 안의 자연수 개수를 세요. (21~39)', '그중 소수의 개수를 빼면 합성수 개수예요.', '21~39의 소수: 23, 29, 31, 37'],
        sol: ['21부터 39까지 자연수: 19개', '그중 소수: 23, 29, 31, 37 → 4개', '합성수: 19 − 4 = 15개'], miss: '「크고·작은」에 20과 40을 넣어 세는 실수' },
      // T2 거듭제곱
      { id: 'm1-01-05', t: 'T2', lv: 1, q: '2×2×2×5×5 를 거듭제곱을 사용하여 나타낸 것은?', ch: ['2^3×5^2', '2^2×5^3', '2^3+5^2', '6×10', '3^2×2^5'], a: 0,
        hint: ['같은 수끼리 묶어요.', '2가 몇 번, 5가 몇 번 곱해졌는지 세어 보세요.', '2가 3번, 5가 2번'],
        sol: ['2를 3번 곱함 → 2^3', '5를 2번 곱함 → 5^2', '2×2×2×5×5 = 2^3×5^2'], miss: '밑과 지수를 바꾸어 쓰는 실수' },
      { id: 'm1-01-06', t: 'T2', lv: 1, q: '3^4 의 값을 구하시오.', a: 81,
        hint: ['지수 4는 3을 4번 곱한다는 뜻이에요.', '3×3×3×3', '3×3 = 9, 9×9 = ?'],
        sol: ['3^4 = 3×3×3×3', '= 9×9 = 81'], miss: '3×4 = 12 로 계산하는 실수', tip: '3^4 와 4^3 을 둘 다 계산해 비교하게 하세요(81과 64).' },
      { id: 'm1-01-07', t: 'T2', lv: 2, q: '2^a = 32, 3^b = 27 일 때, 자연수 a, b에 대하여 a+b 의 값을 구하시오.', a: 8,
        hint: ['2를 몇 번 곱해야 32가 되는지 세어요.', '2, 4, 8, 16, 32 …', '3, 9, 27 …'],
        sol: ['32 = 2×2×2×2×2 = 2^5 → a = 5', '27 = 3×3×3 = 3^3 → b = 3', 'a + b = 8'] },
      { id: 'm1-01-08', t: 'T2', lv: 2, q: '다음 중 옳은 것은?', ch: ['2^3 = 6', '5+5+5 = 5^3', '7×7×7×7 = 7^4', '10^3 = 30', '3^2 = 3×2'], a: 2,
        hint: ['거듭제곱은 곱셈을 줄인 것이에요.', '덧셈을 거듭제곱으로 쓸 수 있나요?', '각 식의 양쪽을 실제로 계산해 보세요.'],
        sol: ['① 2^3 = 8', '② 5+5+5 = 5×3 = 15', '③ 옳다.', '④ 10^3 = 1000', '⑤ 3^2 = 9'], miss: '덧셈의 반복을 거듭제곱으로 쓰는 실수(②)' },
      // T3 소인수분해
      { id: 'm1-01-09', t: 'T3', lv: 1, q: '60을 소인수분해 한 것은?', ch: ['2×3×10', '2^2×15', '4×3×5', '2^2×3×5', '2^3×3×5'], a: 3,
        hint: ['소인수분해는 소수만의 곱이어야 해요.', '2로 나눌 수 있을 때까지 나누고, 다음은 3, 5…', '60 → 30 → 15 → 5'],
        sol: ['60 ÷ 2 = 30, 30 ÷ 2 = 15, 15 ÷ 3 = 5', '60 = 2^2×3×5'], miss: '10, 15, 4 같은 합성수가 남아 있으면 소인수분해가 아니에요.' },
      { id: 'm1-01-10', t: 'T3', lv: 1, q: '72를 소인수분해 한 것은?', ch: ['2^3×3^2', '8×9', '2^2×3^3', '2^3×9', '2×6^2'], a: 0,
        hint: ['72를 2로 계속 나누어 보세요.', '72 → 36 → 18 → 9', '9 = 3×3'],
        sol: ['72 ÷ 2 = 36, 36 ÷ 2 = 18, 18 ÷ 2 = 9', '9 = 3×3', '72 = 2^3×3^2'], miss: '8×9 처럼 곱으로만 나누고 멈추는 실수' },
      { id: 'm1-01-11', t: 'T3', lv: 1, q: '126의 소인수를 모두 더한 값을 구하시오.', a: 12,
        hint: ['먼저 126을 소인수분해 해요.', '126 = 2×63, 63 = 3×21 …', '126 = 2×3^2×7, 소인수는 서로 다른 소수만 세요.'],
        sol: ['126 = 2×3^2×7', '소인수: 2, 3, 7', '2 + 3 + 7 = 12'], miss: '3을 두 번 더해 15라고 하는 실수 (소인수는 「종류」예요)' },
      { id: 'm1-01-12', t: 'T3', lv: 2, q: '180 = 2^a×3^b×5^c 일 때, 자연수 a, b, c에 대하여 a+b+c 의 값을 구하시오.', a: 5,
        hint: ['180을 소인수분해 해요.', '180 → 90 → 45 → 15 → 5', '2로 2번, 3으로 2번, 5로 1번'],
        sol: ['180 = 2^2×3^2×5', 'a = 2, b = 2, c = 1', 'a + b + c = 5'], miss: '5^1 의 지수 1을 빠뜨리는 실수' },
      { id: 'm1-01-13', t: 'T3', lv: 2, q: '다음 중 소인수분해를 바르게 한 것은?', ch: ['24 = 2^2×6', '45 = 3^2×5', '84 = 2^2×21', '90 = 2×3×15', '98 = 2×7^3'], a: 1,
        hint: ['곱해진 수가 모두 소수인지 확인해요.', '6, 21, 15 는 소수일까요?', '마지막 보기는 직접 곱해서 확인하세요.'],
        sol: ['① 6이 소수가 아님 (24 = 2^3×3)', '② 45 = 3^2×5 옳다.', '③ 21이 소수가 아님 (84 = 2^2×3×7)', '④ 15가 소수가 아님 (90 = 2×3^2×5)', '⑤ 2×7^3 = 686 (98 = 2×7^2)'], tip: '보기를 직접 곱해 원래 수가 나오는지 확인하는 「역검산」을 꼭 시키세요.' },
      // T4 약수
      { id: 'm1-01-14', t: 'T4', lv: 1, q: '2^3×3^2 의 약수의 개수를 구하시오.', a: 12,
        hint: ['약수의 개수 = (지수+1)끼리의 곱', '2의 지수는 3, 3의 지수는 2', '(3+1)×(2+1)'],
        sol: ['(3+1)×(2+1) = 4×3 = 12'], miss: '3×2 = 6 으로 계산하는 실수 (+1을 빠뜨림)' },
      { id: 'm1-01-15', t: 'T4', lv: 1, q: '다음 중 2^2×5 의 약수가 아닌 것은?', ch: ['1', '4', '5', '10', '8'], a: 4,
        hint: ['약수는 2^x×5^y 꼴 (x는 0~2, y는 0~1)', '8 = 2^3 이에요.', '2의 지수가 2보다 클 수 있을까요?'],
        sol: ['2^2×5 = 20, 약수: 1, 2, 4, 5, 10, 20', '8 = 2^3 은 2의 지수가 3이라 약수가 아니다.'] },
      { id: 'm1-01-16', t: 'T4', lv: 2, q: '108의 약수의 개수를 구하시오.', a: 12,
        hint: ['먼저 소인수분해 해요.', '108 = 2^2×3^3', '(2+1)×(3+1)'],
        sol: ['108 = 2^2×3^3', '(2+1)×(3+1) = 12'] },
      { id: 'm1-01-17', t: 'T4', lv: 2, q: '2^a×5 의 약수의 개수가 8일 때, 자연수 a의 값을 구하시오.', a: 3,
        hint: ['약수의 개수 식을 세워요.', '(a+1)×(1+1) = 8', '(a+1)×2 = 8'],
        sol: ['(a+1)×2 = 8', 'a + 1 = 4', 'a = 3'], miss: '5의 지수 1을 0으로 보아 (a+1) = 8 로 푸는 실수' },
      { id: 'm1-01-18', t: 'T4', lv: 3, q: '약수의 개수가 3개인 두 자리 자연수는 모두 몇 개인가?', a: 2,
        hint: ['약수가 3개 = (지수+1)의 곱이 3', '3은 소수라 소인수가 하나, 지수가 2', '소수의 제곱 중 두 자리 수를 찾아요.'],
        sol: ['약수 3개 → p^2 (p는 소수)', '두 자리: 5^2 = 25, 7^2 = 49 (3^2 = 9, 11^2 = 121 은 제외)', '2개'], tip: '「약수가 홀수 개 ⇔ 제곱수」를 확장 질문으로 던져 보세요.' },
      // T5 제곱인 수
      { id: 'm1-01-19', t: 'T5', lv: 2, q: '48에 가장 작은 자연수 x를 곱하여 어떤 자연수의 제곱이 되게 하려고 한다. x의 값을 구하시오.', a: 3,
        hint: ['제곱인 수는 모든 지수가 짝수예요.', '48 = 2^4×3', '지수가 홀수인 소인수는?'],
        sol: ['48 = 2^4×3', '3의 지수가 1(홀수) → 3을 곱한다.', '48×3 = 144 = 12^2', 'x = 3'] },
      { id: 'm1-01-20', t: 'T5', lv: 2, q: '180을 가장 작은 자연수 x로 나누어 어떤 자연수의 제곱이 되게 하려고 한다. x의 값을 구하시오.', a: 5,
        hint: ['180을 소인수분해 해요.', '180 = 2^2×3^2×5', '지수가 홀수인 소인수로 나누어요.'],
        sol: ['180 = 2^2×3^2×5', '5의 지수만 홀수 → 5로 나눈다.', '180 ÷ 5 = 36 = 6^2', 'x = 5'] },
      { id: 'm1-01-21', t: 'T5', lv: 3, q: '2^3×3×5^2 에 자연수 x를 곱하여 어떤 자연수의 제곱이 되게 할 때, x가 될 수 있는 수 중 두 번째로 작은 수를 구하시오.', a: 24,
        hint: ['가장 작은 x부터 구해요: 지수가 홀수인 소인수', '가장 작은 x = 2×3 = 6', 'x = 6×(어떤 자연수의 제곱)이어야 해요.'],
        sol: ['지수가 홀수: 2^3, 3 → 가장 작은 x = 2×3 = 6', 'x는 6×1^2, 6×2^2, 6×3^2, … 꼴', '두 번째로 작은 수: 6×2^2 = 24'], miss: '6×2 = 12 라고 하는 실수 (12를 곱하면 2의 지수가 5로 홀수)', tip: '12를 곱해 직접 소인수분해 해 보며 왜 안 되는지 확인시키세요.' },
      // T6 최대공약수
      { id: 'm1-01-22', t: 'T6', lv: 1, q: '2^3×3^2×5 와 2^2×3^3×7 의 최대공약수는?', ch: ['2^3×3^3', '2×3', '2^2×3^2', '2^2×3^2×5×7', '2^3×3^3×5×7'], a: 2,
        hint: ['공통인 소인수만 골라요.', '2와 3이 공통, 5와 7은 한쪽에만 있어요.', '지수는 작은 쪽'],
        sol: ['공통 소인수: 2, 3', '작은 지수: 2^2, 3^2', '최대공약수 = 2^2×3^2'], miss: '5, 7까지 넣거나 큰 지수를 고르는 실수' },
      { id: 'm1-01-23', t: 'T6', lv: 1, q: '36과 60의 최대공약수를 구하시오.', a: 12,
        hint: ['두 수를 소인수분해 해요.', '36 = 2^2×3^2, 60 = 2^2×3×5', '공통 소인수의 작은 지수'],
        sol: ['36 = 2^2×3^2, 60 = 2^2×3×5', '최대공약수 = 2^2×3 = 12'] },
      { id: 'm1-01-24', t: 'T6', lv: 2, q: '세 수 24, 36, 60 의 최대공약수를 구하시오.', a: 12,
        hint: ['세 수 모두에 공통인 소인수를 찾아요.', '24 = 2^3×3, 36 = 2^2×3^2, 60 = 2^2×3×5', '작은 지수: 2^2, 3'],
        sol: ['24 = 2^3×3, 36 = 2^2×3^2, 60 = 2^2×3×5', '최대공약수 = 2^2×3 = 12'] },
      { id: 'm1-01-25', t: 'T6', lv: 2, q: '두 수 18과 30의 공약수는 모두 몇 개인가?', a: 4,
        hint: ['공약수 = 최대공약수의 약수', '18과 30의 최대공약수는?', '최대공약수 6의 약수 개수'],
        sol: ['18 = 2×3^2, 30 = 2×3×5 → 최대공약수 6', '6의 약수: 1, 2, 3, 6', '4개'] },
      // T7 최소공배수
      { id: 'm1-01-26', t: 'T7', lv: 1, q: '12와 18의 최소공배수를 구하시오.', a: 36,
        hint: ['소인수분해 해요.', '12 = 2^2×3, 18 = 2×3^2', '모든 소인수, 큰 지수'],
        sol: ['12 = 2^2×3, 18 = 2×3^2', '최소공배수 = 2^2×3^2 = 36'], miss: '12×18 = 216 처럼 그냥 곱하는 실수' },
      { id: 'm1-01-27', t: 'T7', lv: 1, q: '2^2×3 과 2×3^2×5 의 최소공배수는?', ch: ['2×3', '2^2×3^2', '2^3×3^3×5', '2×3×5', '2^2×3^2×5'], a: 4,
        hint: ['모든 소인수를 빠짐없이 골라요: 2, 3, 5', '지수는 큰 쪽', '2^2, 3^2, 5'],
        sol: ['소인수 2, 3, 5 모두', '큰 지수: 2^2, 3^2, 5', '최소공배수 = 2^2×3^2×5'] },
      { id: 'm1-01-28', t: 'T7', lv: 2, q: '6, 8, 12의 공배수 중 100에 가장 가까운 수를 구하시오.', a: 96,
        hint: ['공배수 = 최소공배수의 배수', '6, 8, 12의 최소공배수는 24', '24의 배수 중 100 근처: 96, 120'],
        sol: ['최소공배수 = 2^3×3 = 24', '24의 배수: …, 96, 120, …', '100과의 차: 4, 20 → 96'] },
      // T8 활용
      { id: 'm1-01-29', t: 'T8', lv: 2, q: '사과 48개와 귤 72개를 될 수 있는 대로 많은 학생에게 남김없이 똑같이 나누어 주려고 한다. 몇 명에게 나누어 줄 수 있는가?', a: 24,
        hint: ['「똑같이, 될 수 있는 대로 많이 나누기」는 무엇일까요?', '48과 72의 최대공약수', '48 = 2^4×3, 72 = 2^3×3^2'],
        sol: ['48 = 2^4×3, 72 = 2^3×3^2', '최대공약수 = 2^3×3 = 24', '24명 (한 명에게 사과 2개, 귤 3개)'] },
      { id: 'm1-01-30', t: 'T8', lv: 2, q: 'A 버스는 12분마다, B 버스는 20분마다 출발한다. 오전 9시에 두 버스가 동시에 출발했다면, 처음으로 다시 동시에 출발하는 것은 몇 분 뒤인가?', a: 60,
        hint: ['「다시 동시에」는 무엇일까요?', '12와 20의 최소공배수', '12 = 2^2×3, 20 = 2^2×5'],
        sol: ['12 = 2^2×3, 20 = 2^2×5', '최소공배수 = 2^2×3×5 = 60', '60분 뒤 (오전 10시)'] },
      { id: 'm1-01-31', t: 'T8', lv: 3, q: '가로 84 cm, 세로 60 cm 인 직사각형 벽을 같은 크기의 정사각형 타일로 빈틈없이 덮으려고 한다. 타일을 가능한 한 크게 할 때, 필요한 타일은 모두 몇 장인가?', a: 35,
        hint: ['가장 큰 정사각형의 한 변 = 최대공약수', '84와 60의 최대공약수는 12', '가로, 세로에 각각 몇 장씩?'],
        sol: ['84 = 2^2×3×7, 60 = 2^2×3×5 → 최대공약수 12', '가로 84 ÷ 12 = 7장, 세로 60 ÷ 12 = 5장', '7 × 5 = 35장'], miss: '한 변의 길이 12를 답으로 쓰는 실수 (묻는 것은 장수)' },
      { id: 'm1-01-32', t: 'T8', lv: 3, q: '어떤 자연수로 50을 나누면 나머지가 2이고, 75를 나누면 나머지가 3이다. 이러한 자연수 중 가장 큰 수를 구하시오.', a: 24,
        hint: ['나머지를 빼면 나누어떨어져요.', '50 − 2 = 48, 75 − 3 = 72', '48과 72의 최대공약수'],
        sol: ['50 − 2 = 48, 75 − 3 = 72 는 그 수로 나누어떨어진다.', '48과 72의 최대공약수 = 24', '24는 나머지 3보다 크므로 답은 24'], miss: '나머지를 빼지 않고 50과 75의 최대공약수(25)를 구하는 실수', tip: '「나누는 수는 나머지보다 커야 한다」는 조건 확인까지 시키세요.' },
    ],
  },
};

/* ============ 중학 수학 — 손글씨 풀이장(메모장) ============
   손가락으로 써도 펜처럼: ① 펜 끝 띄우기(쓰이는 점이 손가락보다 위, 펜촉 표시가 따라다님) ② 선 다듬기·속도에 따른 굵기
   ③ 확대 쓰기 창(아래 큰 칸에 크게 쓰면 위 종이에 작게 들어감, 줄 끝에서 옆·다음 줄로) ④ 한 손가락 = 쓰기, 두 손가락 = 종이 위아래로 옮기기
   ⑤ 애플 펜슬 등 펜은 띄우지 않고 압력 반영. 획은 종이 좌표(가로 1000)로 저장 → 세로·가로로 돌려도 풀이가 그대로.
   maPad(host, { strokes, onChange }) → { strokes(), clear(), destroy(), resize() } */
const MAPAD = { W: 1000, PAGE: 1400, COLORS: ['#1d2433', '#2457c5', '#d23c32'] };
const maPadPref = () => { S.maPad = S.maPad || { off: 34, paper: 'grid', zoom: false }; return S.maPad; };

function maPad(host, opt = {}) {
  const P = maPadPref();
  let strokes = (opt.strokes || []).map((s) => ({ ...s, p: s.p.slice() }));
  let H = Math.max(MAPAD.PAGE, ...strokes.map((s) => Math.max(...s.p.map((q) => q[1])) + 600));
  let tool = 'pen', color = 0, scrollY = 0, undo = [], redo = [], zoom = !!P.zoom;
  const Z = 2.6, R = { x: 30, y: 40 };   // 확대 창이 가리키는 종이 위치(종이 좌표)
  host.innerHTML = `<div class="mp-bar">
      <button type="button" data-mp="pen" class="on" aria-label="펜">✏️</button>
      ${MAPAD.COLORS.map((c, i) => `<button type="button" data-mp="c${i}" class="mp-col${i === 0 ? ' on' : ''}" style="--c:${c}" aria-label="색 ${i + 1}"></button>`).join('')}
      <button type="button" data-mp="erase" aria-label="지우개">🧽</button>
      <button type="button" data-mp="undo" aria-label="되돌리기">↶</button>
      <button type="button" data-mp="redo" aria-label="다시">↷</button>
      <button type="button" data-mp="zoom" class="${zoom ? 'on' : ''}" aria-label="확대 쓰기">🔍</button>
      <button type="button" data-mp="more" aria-label="설정">⋯</button>
    </div>
    <div class="mp-area"><canvas class="mp-cv"></canvas><div class="mp-tip" hidden></div><div class="mp-hint">한 손가락으로 쓰고, 두 손가락으로 종이를 옮겨요</div></div>
    <div class="mp-zoom" ${zoom ? '' : 'hidden'}><canvas class="mp-zcv"></canvas><div class="mp-zbar"><button type="button" data-mp="zl" aria-label="왼쪽으로">◀</button><button type="button" data-mp="zr" aria-label="오른쪽으로">▶</button><button type="button" data-mp="zn" aria-label="다음 줄">↵</button></div></div>
    <div class="mp-menu" hidden></div>`;
  const area = host.querySelector('.mp-area'), cv = host.querySelector('.mp-cv'), tipEl = host.querySelector('.mp-tip');
  const zwrap = host.querySelector('.mp-zoom'), zcv = host.querySelector('.mp-zcv'), menu = host.querySelector('.mp-menu');
  const ctx = cv.getContext('2d'), zctx = zcv.getContext('2d');
  let dpr = 1, cw = 0, ch = 0, zw = 0, zh = 0;
  const k = () => cw / MAPAD.W;                 // 종이 1단위 → 화면 px (종이 보기)
  const rw = () => MAPAD.W / Z, rh = () => rw() * (zh / Math.max(1, zw));   // 확대 창이 보여 주는 종이 폭·높이
  const zk = () => zw / rw();

  // 「가로 보기」(body.ma-rot)는 풀이 화면을 90° 돌려 그린다 → 화면 좌표를 그 요소 안의 좌표로 바꿔 쓴다. 크기는 돌리기 전 크기(client*)
  const rot = () => document.body.classList.contains('ma-rot');
  function loc(el, cx, cy) { const r = el.getBoundingClientRect(); return rot() ? [cy - r.top, r.right - cx] : [cx - r.left, cy - r.top]; }
  function size(c, w, h) { c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr)); c.style.width = w + 'px'; c.style.height = h + 'px'; return [w, h]; }
  function resize() {
    dpr = Math.min(3, window.devicePixelRatio || 1);
    [cw, ch] = size(cv, area.clientWidth, area.clientHeight);
    if (zoom) { const zb = host.querySelector('.mp-zbar'); [zw, zh] = size(zcv, zwrap.clientWidth - (zb ? zb.offsetWidth : 0), zwrap.clientHeight); }
    clampScroll(); draw();
  }
  const clampScroll = () => { scrollY = Math.max(0, Math.min(scrollY, H - ch / Math.max(k(), 1e-6))); };

  // ---- 그리기 ----
  function paper(c, T, w, h) {
    c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, h);
    if (P.paper === 'blank') return;
    const step = P.paper === 'grid' ? 40 : 56, y0 = T.y, x0 = T.x;
    c.strokeStyle = P.paper === 'grid' ? 'rgba(80,120,190,.13)' : 'rgba(80,120,190,.2)'; c.lineWidth = 1;
    c.beginPath();
    for (let y = Math.ceil(y0 / step) * step; (y - y0) * T.k < h; y += step) { const py = Math.round((y - y0) * T.k) + 0.5; c.moveTo(0, py); c.lineTo(w, py); }
    if (P.paper === 'grid') for (let x = Math.ceil(x0 / step) * step; (x - x0) * T.k < w; x += step) { const px = Math.round((x - x0) * T.k) + 0.5; c.moveTo(px, 0); c.lineTo(px, h); }
    c.stroke();
  }
  function stroke(c, s, T) {
    const p = s.p; if (!p.length) return;
    c.strokeStyle = s.c; c.fillStyle = s.c; c.lineCap = 'round'; c.lineJoin = 'round';
    const X = (q) => (q[0] - T.x) * T.k, Y = (q) => (q[1] - T.y) * T.k;
    if (p.length === 1) { c.beginPath(); c.arc(X(p[0]), Y(p[0]), Math.max(0.6, p[0][2] * T.k / 2), 0, 7); c.fill(); return; }
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], m0 = i === 1 ? a : [(p[i - 2][0] + a[0]) / 2, (p[i - 2][1] + a[1]) / 2], m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      c.lineWidth = Math.max(0.6, ((a[2] + b[2]) / 2) * T.k);
      c.beginPath(); c.moveTo(X(m0), Y(m0)); c.quadraticCurveTo(X(a), Y(a), X(i === p.length - 1 ? b : m1), Y(i === p.length - 1 ? b : m1)); c.stroke();
    }
  }
  function draw() {
    const T = { x: 0, y: scrollY, k: k() };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); paper(ctx, T, cw, ch);
    strokes.forEach((s) => stroke(ctx, s, T));
    if (zoom) {   // 종이 보기에 확대 창 위치 표시
      ctx.strokeStyle = 'rgba(36,87,197,.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.strokeRect((R.x) * T.k, (R.y - scrollY) * T.k, rw() * T.k, rh() * T.k); ctx.setLineDash([]);
      const Tz = { x: R.x, y: R.y, k: zk() };
      zctx.setTransform(dpr, 0, 0, dpr, 0, 0); paper(zctx, Tz, zw, zh);
      strokes.forEach((s) => stroke(zctx, s, Tz));
      zctx.strokeStyle = 'rgba(210,60,50,.35)'; zctx.setLineDash([6, 6]); zctx.beginPath(); zctx.moveTo(zw * 0.78, 0); zctx.lineTo(zw * 0.78, zh); zctx.stroke(); zctx.setLineDash([]);
    }
    host.querySelector('[data-mp="undo"]').disabled = !undo.length;
    host.querySelector('[data-mp="redo"]').disabled = !redo.length;
  }

  // ---- 입력 ----
  const pts = new Map();   // 화면에 닿아 있는 손가락
  let cur = null, curEl = null, pan = null, startT = 0, lastW = 0;
  function toPaper(e, el) {
    const touch = e.pointerType === 'touch', inZoom = el === zcv;
    const off = touch ? (inZoom ? P.off * 0.6 : P.off) : 0;
    const [lx, ly] = loc(el, e.clientX, e.clientY), sx = lx, sy = ly - off;
    if (inZoom) return { x: R.x + sx / zk(), y: R.y + sy / zk(), sx, sy, off };
    return { x: sx / k(), y: scrollY + sy / k(), sx, sy, off };
  }
  function showTip(e, el, q) {
    if (e.pointerType !== 'touch' || !P.off) { tipEl.hidden = true; return; }
    const [hx, hy] = loc(host, e.clientX, e.clientY);
    tipEl.hidden = false; tipEl.style.left = hx + 'px'; tipEl.style.top = (hy - q.off) + 'px';
    tipEl.classList.toggle('er', tool === 'erase');
  }
  const baseW = () => (tool === 'erase' ? 0 : 3.2);
  function widthOf(e, q, prev) {
    if (e.pointerType === 'pen' && e.pressure > 0) return 1.4 + e.pressure * 3.6;
    if (!prev) return baseW();
    const dt = Math.max(1, e.timeStamp - prev.t), v = Math.hypot(q.x - prev.x, q.y - prev.y) * k() / dt;   // px/ms
    const target = baseW() * Math.max(0.55, Math.min(1.25, 1.25 - v * 0.28));
    lastW = lastW ? lastW * 0.65 + target * 0.35 : target;
    return Math.round(lastW * 10) / 10;
  }
  function eraseAt(q) {
    const rad = 14, hit = [];
    strokes.forEach((s, i) => { if (s.p.some((p) => Math.hypot(p[0] - q.x, p[1] - q.y) < rad + p[2])) hit.push(i); });
    if (!hit.length) return;
    const gone = hit.map((i) => ({ s: strokes[i], i }));
    strokes = strokes.filter((_, i) => !hit.includes(i));
    undo.push({ t: 'del', gone }); redo = []; draw(); changed();
  }
  function down(e) {
    const el = e.currentTarget; e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ }
    { const [lx, ly] = loc(cv, e.clientX, e.clientY); pts.set(e.pointerId, { x: lx, y: ly }); }
    host.querySelector('.mp-hint')?.remove(); menu.hidden = true;
    if (e.pointerType === 'touch' && pts.size >= 2) {   // 두 손가락: 쓰던 획 취소하고 종이 옮기기
      if (cur && (e.timeStamp - startT < 300 || cur.p.length < 6)) { strokes.pop(); }
      else if (cur) { undo.push({ t: 'add', s: cur }); }
      cur = null; tipEl.hidden = true; pan = { y: avgY(), sy: scrollY, el }; draw(); return;
    }
    if (pan) return;
    const q = toPaper(e, el);
    if (zoom && el === cv && tool !== 'erase') {   // 확대 쓰기 중 종이 보기를 누르면 확대 창을 그 자리로
      R.x = Math.max(0, Math.min(MAPAD.W - rw(), q.x - rw() / 2)); R.y = Math.max(0, q.y - rh() / 2); draw(); return;
    }
    startT = e.timeStamp; lastW = 0; curEl = el;
    if (tool === 'erase') { cur = null; eraseAt(q); showTip(e, el, q); return; }
    cur = { c: MAPAD.COLORS[color], p: [[r1(q.x), r1(q.y), widthOf(e, q, null)]] }; cur.last = { x: q.x, y: q.y, t: e.timeStamp };
    strokes.push(cur); showTip(e, el, q); draw();
  }
  const avgY = () => { let s = 0; pts.forEach((p) => { s += p.y; }); return s / pts.size; };
  const r1 = (v) => Math.round(v * 10) / 10;
  function move(e) {
    if (!pts.has(e.pointerId)) return;
    e.preventDefault();
    { const [lx, ly] = loc(cv, e.clientX, e.clientY); pts.set(e.pointerId, { x: lx, y: ly }); }
    if (pan) { scrollY = pan.sy - (avgY() - pan.y) / k(); clampScroll(); draw(); return; }
    const el = curEl || e.currentTarget, q = toPaper(e, el);
    showTip(e, el, q);
    if (tool === 'erase') { eraseAt(q); return; }
    if (!cur) return;
    const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    ev.forEach((ce) => {
      const qq = toPaper(ce, el);
      if (Math.hypot(qq.x - cur.last.x, qq.y - cur.last.y) * (el === zcv ? zk() : k()) < 1.2) return;
      cur.p.push([r1(qq.x), r1(qq.y), widthOf(ce, qq, cur.last)]); cur.last = { x: qq.x, y: qq.y, t: ce.timeStamp };
    });
    if (q.y > H - 300) H += MAPAD.PAGE / 2;
    draw();
  }
  function up(e) {
    pts.delete(e.pointerId);
    if (pan) { if (!pts.size) pan = null; return; }
    tipEl.hidden = true;
    if (cur) {
      delete cur.last; undo.push({ t: 'add', s: cur }); redo = [];
      if (zoom && curEl === zcv) {   // 확대 창 오른쪽 끝까지 썼으면 옆으로 넘김
        const maxX = Math.max(...cur.p.map((p) => p[0]));
        if (maxX > R.x + rw() * 0.78) zStep(1);
      }
      cur = null; curEl = null; changed();
    }
    curEl = null; draw();
  }
  function zStep(d) {
    if (d === 'n') { R.x = 30; R.y += rh() * 0.85; }
    else { R.x += d * rw() * 0.6; if (R.x + rw() > MAPAD.W) { R.x = 30; R.y += rh() * 0.85; } if (R.x < 0) R.x = 0; }
    if (R.y + rh() > H - 200) H += MAPAD.PAGE / 2;
    const viewH = ch / k(); if (R.y + rh() > scrollY + viewH || R.y < scrollY) { scrollY = R.y - viewH * 0.3; clampScroll(); }
    draw();
  }
  [cv, zcv].forEach((el) => {
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { e.preventDefault(); scrollY += e.deltaY / k(); clampScroll(); draw(); }, { passive: false });
  });
  const changed = () => { if (opt.onChange) opt.onChange(strokes); };

  // ---- 도구 ----
  function setTool(t) { tool = t; host.querySelectorAll('[data-mp="pen"],[data-mp="erase"]').forEach((b) => b.classList.toggle('on', b.dataset.mp === t)); }
  host.querySelector('.mp-bar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mp]'); if (!b) return;
    const a = b.dataset.mp;
    if (a === 'pen' || a === 'erase') setTool(a);
    else if (a[0] === 'c' && a.length === 2) { color = +a[1]; setTool('pen'); host.querySelectorAll('.mp-col').forEach((x) => x.classList.toggle('on', x === b)); }
    else if (a === 'undo' && undo.length) { const op = undo.pop(); if (op.t === 'add') strokes = strokes.filter((s) => s !== op.s); else if (op.t === 'del') op.gone.slice().reverse().forEach((g) => strokes.splice(g.i, 0, g.s)); else strokes = op.prev; redo.push(op); draw(); changed(); }
    else if (a === 'redo' && redo.length) { const op = redo.pop(); if (op.t === 'add') strokes.push(op.s); else if (op.t === 'del') { const set = new Set(op.gone.map((g) => g.s)); strokes = strokes.filter((s) => !set.has(s)); } else strokes = []; undo.push(op); draw(); changed(); }
    else if (a === 'zoom') { zoom = !zoom; P.zoom = zoom; save(); b.classList.toggle('on', zoom); zwrap.hidden = !zoom; if (zoom) { R.x = 30; R.y = Math.max(scrollY + 20, 20); } resize(); }
    else if (a === 'more') openMenu();
  });
  host.querySelector('.mp-zbar').addEventListener('click', (e) => { const b = e.target.closest('[data-mp]'); if (!b) return; zStep(b.dataset.mp === 'zl' ? -1 : b.dataset.mp === 'zr' ? 1 : 'n'); });
  function openMenu() {
    const offs = [[0, '안 띄움'], [22, '조금'], [34, '보통'], [48, '많이']];
    menu.innerHTML = `<b>펜 끝 띄우기</b><small>손가락보다 위에 써져서 쓰는 곳이 가리지 않아요</small><div class="mp-opts">${offs.map(([v, t]) => `<button type="button" data-off="${v}" class="${P.off === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      <b>종이</b><div class="mp-opts">${[['grid', '모눈'], ['line', '줄'], ['blank', '백지']].map(([v, t]) => `<button type="button" data-paper="${v}" class="${P.paper === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      <button type="button" class="mp-clear" data-clear>🗑️ 모두 지우기</button>`;
    menu.hidden = false;
  }
  menu.addEventListener('click', (e) => {
    const o = e.target.closest('[data-off]'), pp = e.target.closest('[data-paper]');
    if (o) { P.off = +o.dataset.off; save(); openMenu(); return; }
    if (pp) { P.paper = pp.dataset.paper; save(); draw(); openMenu(); return; }
    if (e.target.closest('[data-clear]')) { if (strokes.length) { undo.push({ t: 'clear', prev: strokes }); redo = []; strokes = []; scrollY = 0; R.x = 30; R.y = 40; draw(); changed(); } menu.hidden = true; }
  });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => resize()) : null;
  if (ro) { ro.observe(area); ro.observe(zwrap); } else window.addEventListener('resize', resize);
  requestAnimationFrame(resize);
  return {
    strokes: () => strokes,
    resize,
    destroy: () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', resize); },
  };
}

// 저장해 둔 풀이를 작은 그림으로 (오답노트)
function maPadThumb(canvas, strokes, w = 240, h = 120) {
  const dpr = Math.min(2, window.devicePixelRatio || 1); canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, h);
  if (!strokes || !strokes.length) return;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  strokes.forEach((s) => s.p.forEach((p) => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }));
  const kk = Math.min((w - 12) / Math.max(40, x1 - x0), (h - 12) / Math.max(40, y1 - y0));
  c.lineCap = 'round'; c.lineJoin = 'round';
  strokes.forEach((s) => { c.strokeStyle = s.c; c.lineWidth = Math.max(0.7, 2.6 * kk); c.beginPath(); s.p.forEach((p, i) => { const X = 6 + (p[0] - x0) * kk, Y = 6 + (p[1] - y0) * kk; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); if (s.p.length === 1) c.lineTo(6 + (s.p[0][0] - x0) * kk + 0.1, 6 + (s.p[0][1] - y0) * kk); c.stroke(); });
}

/* ============ 중학 수학 (ma, math.html) — 화면 ============
   문제 풀이가 중심, 개념(학습)이 받친다. 하루 15분 = 개념 1장 + 복습 문제 + 새 문제 4개.
   풀이 화면은 문제 + 손글씨 풀이장(ma-pad.js). 휴대폰을 가로로 돌리면 왼쪽 문제 · 오른쪽 풀이장.
   기록 S.ma = { q: {문제 id: {n 푼 횟수, ok 마지막 정답, f 첫 도전 정답, at, box, due}}, tm: {유형 키: [최근 결과 1/0]}, seen: {개념 키: 날짜},
                 days: {날짜: {n, ok, done}}, cur: 단원 id, teach: 가르치는 사람 모드 } → 서버 private/{uid}.state.maq·madays·maseen, 요약 ma
   풀이장 그림은 이 기기에만(localStorage 'ma-pads', 최근 40문제). */
const MA_NAV = [['home', '홈'], ['roadmap', '단원'], ['mawrong', '오답노트'], ['analysis', '분석'], ['cloud', '내 정보']];
const MA_LV = { 1: '기본', 2: '실력', 3: '심화' };
const maS = () => { S.ma = S.ma || {}; const m = S.ma; m.q = m.q || {}; m.tm = m.tm || {}; m.seen = m.seen || {}; m.days = m.days || {}; return m; };
const maUnit = (id) => MA_UNITS.find((u) => u.id === id);
const maC = (uid) => MA_CONTENT[uid];
const maTypeName = (uid, t) => ((maC(uid).types.find((x) => x[0] === t) || [])[1] || t);
const maTypeConcept = (uid, t) => (maC(uid).types.find((x) => x[0] === t) || [])[2];
const maUnitOf = (p) => p.u || p.id.slice(0, 5);
const maAll = () => Object.entries(MA_CONTENT).flatMap(([u, C]) => C.problems.map((p) => ({ ...p, u })));
const maById = (id) => maAll().find((p) => p.id === id);
const maTK = (u, t) => `${u}:${t}`;

// 수식 표기: a^b → 위첨자
function maFmt(s) { return esc(String(s)).replace(/\^(\d+|[a-z])/g, '<sup>$1</sup>').replace(/ \* /g, ' × '); }

function maNav() {
  const nav = document.querySelector('nav'); if (!nav || nav.dataset.ma) return;
  nav.dataset.ma = '1'; nav.classList.add('ko6');
  nav.innerHTML = MA_NAV.map(([v, t], i) => `<button data-view="${v}"${i === 0 ? ' class="on"' : ''}>${t}</button>`).join('');
}

/* ---- 숙달·진척 ---- */
function maMastery(u, t) {   // 0 아직 · 1 시도 · 2 익숙 · 3 숙달
  const r = maS().tm[maTK(u, t)] || [];
  if (!r.length) return 0;
  const l3 = r.slice(-3);
  if (l3.length === 3 && l3.every(Boolean)) return 3;
  return l3.filter(Boolean).length >= 2 ? 2 : 1;
}
const MA_MS = ['아직', '시도', '익숙', '숙달'];
function maUnitStat(u) {
  const C = maC(u); if (!C) return null;
  const q = maS().q, done = C.problems.filter((p) => q[p.id] && q[p.id].n).length;
  const mastered = C.types.filter(([t]) => maMastery(u, t) === 3).length;
  return { total: C.problems.length, done, pct: Math.round((done / C.problems.length) * 100), mastered, types: C.types.length };
}
function maCurUnit() {
  const m = maS(), ready = MA_UNITS.filter((u) => u.ready && maC(u.id));
  if (m.cur && ready.some((u) => u.id === m.cur)) return m.cur;
  const next = ready.find((u) => maUnitStat(u.id).done < maUnitStat(u.id).total);
  return (next || ready[ready.length - 1]).id;
}
function maDue() {
  const q = maS().q, t = todayStr();
  return maAll().filter((p) => q[p.id] && q[p.id].due && q[p.id].due <= t);
}
function maWrongList() {
  const q = maS().q;
  return maAll().filter((p) => q[p.id] && (q[p.id].due || q[p.id].ok === false));
}
function maStreak() {
  const d = maS().days; let n = 0, t = todayStr();
  if (!(d[t] && d[t].n)) t = addDays(t, -1);
  while (d[t] && d[t].n) { n++; t = addDays(t, -1); }
  return n;
}
function maSummary() {
  const q = maS().q, ids = Object.keys(q).filter((id) => q[id].n);
  const first = ids.filter((id) => q[id].f).length;
  const total = maAll().length;
  return { solved: ids.length, correct: ids.filter((id) => q[id].ok).length, rate: ids.length ? Math.round((first / ids.length) * 100) : null,
    pct: total ? Math.round((ids.length / total) * 100) : 0, unit: maCurUnit(), streak: maStreak() };
}
// 서버 저장용(cloud.js 가 부름)
function maState() { const m = maS(); return { maq: m.q, madays: m.days, maseen: m.seen, matm: m.tm }; }
function maMerge(st) {   // 다른 기기 기록 합치기: 문제마다 더 나중(at) 것
  if (!st) return false;
  const m = maS(); let ch = false;
  Object.entries(st.maq || {}).forEach(([id, v]) => { const c = m.q[id]; if (!c || (v.at || 0) > (c.at || 0)) { m.q[id] = v; ch = true; } });
  Object.entries(st.madays || {}).forEach(([d, v]) => { const c = m.days[d]; if (!c || (v.n || 0) > (c.n || 0)) { m.days[d] = v; ch = true; } });
  Object.entries(st.maseen || {}).forEach(([k, v]) => { if (!m.seen[k]) { m.seen[k] = v; ch = true; } });
  Object.entries(st.matm || {}).forEach(([k, v]) => { if (!m.tm[k] || (v.length > m.tm[k].length)) { m.tm[k] = v; ch = true; } });
  return ch;
}

/* ---- 숫자 바꿔 풀기(유형별 문제 만들기) ---- */
const maRnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const maPick = (a) => a[Math.floor(Math.random() * a.length)];
const maGcd = (a, b) => (b ? maGcd(b, a % b) : a);
function maFac(n) { const f = []; for (let d = 2; n > 1; d++) { let e = 0; while (n % d === 0) { n /= d; e++; } if (e) f.push([d, e]); } return f; }
const maFacStr = (f) => f.map(([p, e]) => (e > 1 ? `${p}^${e}` : `${p}`)).join('×');
function maMakeN(minF = 2) {   // 2·3·5·7 로 만든 20~400 사이 수
  for (;;) { const n = 2 ** maRnd(0, 4) * 3 ** maRnd(0, 3) * 5 ** maRnd(0, 2) * 7 ** maRnd(0, 1); if (n >= 20 && n <= 400 && maFac(n).length >= minF) return n; }
}
const MA_GEN = {
  'm1-01': {
    T3: () => {
      const n = maMakeN(), f = maFac(n), ok = maFacStr(f);
      const bad = new Set();
      const f2 = f.map(([p, e], i) => [p, i === 0 ? e + 1 : e]); bad.add(maFacStr(f2));
      if (f.length >= 2) { const sw = f.map(([p], i) => [p, f[(i + 1) % f.length][1]]); const s = maFacStr(sw); if (s !== ok) bad.add(s); }
      const [p0, e0] = f[0]; if (e0 >= 2) bad.add([`${p0 ** 2}`, ...(e0 > 2 ? [`${p0}^${e0 - 2}`] : []), ...f.slice(1).map(([p, e]) => (e > 1 ? `${p}^${e}` : `${p}`))].join('×'));
      bad.add(f.map(([p, e]) => `${p}${e > 1 ? `^${Math.max(1, e - 1)}` : ''}`).join('×'));
      const ch = shuffle([ok, ...[...bad].filter((x) => x !== ok).slice(0, 4)]);
      while (ch.length < 5) { const x = maFacStr(f.map(([p, e]) => [p, e + maRnd(1, 2)])); if (!ch.includes(x)) ch.push(x); }
      return { t: 'T3', lv: 1, q: `${n}을(를) 소인수분해 한 것은?`, ch, a: ch.indexOf(ok), hint: ['가장 작은 소수 2부터 나누어 보세요.', '나누어떨어지지 않으면 3, 5, 7 …', '몫이 소수가 되면 멈춰요.'], sol: [`${n} = ${ok}`] };
    },
    T4: () => { const n = maMakeN(), f = maFac(n); return { t: 'T4', lv: 1, q: `${n}의 약수의 개수를 구하시오.`, a: f.reduce((s, [, e]) => s * (e + 1), 1), hint: ['먼저 소인수분해 해요.', `${n} = ${maFacStr(f)}`, '(지수+1)끼리 곱해요.'], sol: [`${n} = ${maFacStr(f)}`, `약수의 개수 = ${f.map(([, e]) => `(${e}+1)`).join('×')} = ${f.reduce((s, [, e]) => s * (e + 1), 1)}`] }; },
    T5: () => {
      for (;;) { const n = maMakeN(); const f = maFac(n), odd = f.filter(([, e]) => e % 2); if (!odd.length) continue; const x = odd.reduce((s, [p]) => s * p, 1);
        return { t: 'T5', lv: 2, q: `${n}에 가장 작은 자연수 x를 곱하여 어떤 자연수의 제곱이 되게 하려고 한다. x의 값을 구하시오.`, a: x, hint: ['제곱인 수는 모든 지수가 짝수예요.', `${n} = ${maFacStr(f)}`, '지수가 홀수인 소인수를 곱해요.'], sol: [`${n} = ${maFacStr(f)}`, `지수가 홀수인 소인수: ${odd.map(([p]) => p).join(', ')}`, `x = ${x}`] }; }
    },
    T6: () => { for (;;) { const g = maPick([4, 6, 8, 9, 12, 14, 15, 18]), a = g * maRnd(2, 7), b = g * maRnd(2, 7); if (a === b || maGcd(a, b) !== g || a > 300 || b > 300) continue;
      return { t: 'T6', lv: 1, q: `${a}와(과) ${b}의 최대공약수를 구하시오.`, a: g, hint: ['두 수를 소인수분해 해요.', `${a} = ${maFacStr(maFac(a))}, ${b} = ${maFacStr(maFac(b))}`, '공통 소인수, 작은 지수'], sol: [`${a} = ${maFacStr(maFac(a))}, ${b} = ${maFacStr(maFac(b))}`, `최대공약수 = ${maFacStr(maFac(g))} = ${g}`] }; } },
    T7: () => { for (;;) { const a = maRnd(4, 30), b = maRnd(4, 30); if (a === b || maGcd(a, b) === 1 || a % b === 0 || b % a === 0) continue; const l = (a * b) / maGcd(a, b);
      return { t: 'T7', lv: 1, q: `${a}와(과) ${b}의 최소공배수를 구하시오.`, a: l, hint: ['두 수를 소인수분해 해요.', `${a} = ${maFacStr(maFac(a))}, ${b} = ${maFacStr(maFac(b))}`, '모든 소인수, 큰 지수'], sol: [`${a} = ${maFacStr(maFac(a))}, ${b} = ${maFacStr(maFac(b))}`, `최소공배수 = ${maFacStr(maFac(l))} = ${l}`] }; } },
  },
};
function maGen(u, t) { const g = MA_GEN[u] && MA_GEN[u][t]; if (!g) return null; const p = g(); return { ...p, u, id: `g:${u}:${t}:${Date.now()}${maRnd(0, 999)}`, gen: true }; }

/* ---- 오늘의 15분 ---- */
function maToday() {
  const u = maCurUnit(), C = maC(u), q = maS().q, seen = maS().seen;
  const review = maDue().slice(0, 2);
  const fresh = C.problems.filter((p) => !(q[p.id] && q[p.id].n));
  let concept = null, items = [];
  if (fresh.length) {
    const t0 = fresh[0].t, cid = maTypeConcept(u, t0);
    if (!seen[maTK(u, cid)]) concept = cid;
    items = fresh.filter((p) => p.t === t0).slice(0, 4);
    for (const p of fresh) {   // 이미 배운 개념의 다음 유형으로 채우기
      if (items.length >= 4) break;
      if (!items.includes(p) && seen[maTK(u, maTypeConcept(u, p.t))]) items.push(p);
    }
  }
  return { u, concept, review, items: items.map((p) => ({ ...p, u })) };
}

/* ---- 홈 ---- */
function renderMaHome() {
  ++viewToken; if (typeof stopRec === 'function') stopRec(); hideTip(); session = null; maNav();
  const u = maCurUnit(), U = maUnit(u), st = maUnitStat(u), sm = maSummary(), T = maToday(), d = maS().days[todayStr()];
  const due = maDue().length, n = T.review.length + T.items.length;
  const todayHTML = d && d.done
    ? `<div class="ma-today done"><b>✅ 오늘의 15분 완료!</b><p class="muted">${d.n}문제 · 정답 ${d.ok}개. 더 풀고 싶으면 「단원」에서 유형별로 연습하세요.</p>
       <button type="button" class="ma-sub" data-ma="more">✏️ 숫자 바꿔 5문제 더</button></div>`
    : n || T.concept
      ? `<div class="ma-today"><small>오늘의 15분 · 중${U.g} ${U.n}단원</small>
        <ul class="ma-plan">${T.concept ? `<li>📘 개념: <b>${esc(maC(u).concepts.find((c) => c.id === T.concept).title)}</b></li>` : ''}
          ${T.review.length ? `<li>🔁 복습 문제 <b>${T.review.length}개</b></li>` : ''}
          ${T.items.length ? `<li>✏️ 새 문제 <b>${T.items.length}개</b> · ${esc(maTypeName(u, T.items[0].t))}</li>` : ''}</ul>
        <button type="button" class="ma-go" data-ma="today">${d && d.n ? '이어서 풀기' : '오늘 공부 시작'}</button></div>`
      : `<div class="ma-today done"><b>🎉 ${esc(U.name)} 단원을 모두 풀었어요!</b><p class="muted">다음 단원은 준비 중이에요. 유형별로 숫자를 바꿔 계속 연습할 수 있어요.</p>
        <button type="button" class="ma-sub" data-ma="more">✏️ 숫자 바꿔 5문제</button></div>`;
  app.innerHTML = `<section class="ma-home">
    <div class="ma-hero"><div class="ma-ring" style="--p:${st.pct}"><b>${st.pct}%</b></div>
      <div><small>중${U.g} · ${esc(U.area)}</small><b>${U.n}. ${esc(U.name)}</b><p class="muted small">푼 문제 ${st.done}/${st.total} · 숙달 유형 ${st.mastered}/${st.types}</p></div></div>
    ${todayHTML}
    ${due ? `<button type="button" class="ma-due" data-ma="review">🔁 오늘 복습할 문제 <b>${due}개</b> ›</button>` : ''}
    <div class="stats-row ko-one"><div class="stat"><b>${sm.streak}</b>연속 학습일</div><div class="stat"><b>${sm.solved}</b>푼 문제</div><div class="stat"><b>${sm.rate == null ? '-' : sm.rate + '%'}</b>첫 도전 정답률</div></div>
    <button type="button" class="ma-row" data-ma="pad">✍️ <span><b>풀이장 연습</b><small>손가락으로 펜처럼 써 보세요 · 가로로 돌리면 더 넓어요</small></span>›</button>
    <label class="ma-teach"><input type="checkbox" id="ma-teach" ${maS().teach ? 'checked' : ''}> 👩‍🏫 가르치는 사람 모드 <small>개념·풀이에 「가르치는 요령」을 함께 보여요</small></label>
  </section>`;
  app.querySelector('#ma-teach').onchange = (e) => { maS().teach = e.target.checked; save(); };
}
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ma]'); if (!b || curSubject() !== 'ma') return;
  const [a, x, y] = b.dataset.ma.split(':');
  if (a === 'today') maStartToday();
  else if (a === 'review') maSolve(maDue().slice(0, 10), { title: '오답 복습', back: () => go('home') });
  else if (a === 'more') { const u = maCurUnit(), ts = maC(u).types.map((t) => t[0]).filter((t) => MA_GEN[u] && MA_GEN[u][t]); maSolve(Array.from({ length: 5 }, (_, i) => maGen(u, ts[i % ts.length])), { title: '숫자 바꿔 연습', back: () => go('home') }); }
  else if (a === 'pad') maPadFree();
  else if (a === 'unit') renderMaUnit(x);
  else if (a === 'concept') renderMaConcept(x, y);
  else if (a === 'type') maPracticeType(x, y);
  else if (a === 'unitall') { const C = maC(x); maSolve(shuffle(C.problems.map((p) => ({ ...p, u: x }))).slice(0, 10), { title: '단원 평가 10문제', back: () => renderMaUnit(x) }); }
  else if (a === 'redo') { const p = maById(x); if (p) maSolve([p], { title: '다시 풀기', back: () => go('mawrong') }); }
  else if (a === 'cur') { maS().cur = x; save(); go('home'); }
});
function maStartToday() {
  const T = maToday();
  const run = () => maSolve([...T.review, ...T.items], { title: '오늘의 15분', today: true, back: () => go('home') });
  if (T.concept) renderMaConcept(T.u, T.concept, run);
  else run();
}
function maPracticeType(u, t) {
  const q = maS().q, C = maC(u);
  const left = C.problems.filter((p) => p.t === t && !(q[p.id] && q[p.id].ok)).map((p) => ({ ...p, u }));
  const list = left.slice(0, 5);
  while (list.length < 5 && MA_GEN[u] && MA_GEN[u][t]) list.push(maGen(u, t));
  if (!list.length) C.problems.filter((p) => p.t === t).forEach((p) => list.push({ ...p, u }));
  maSolve(list, { title: maTypeName(u, t), back: () => renderMaUnit(u) });
}

/* ---- 단원 ---- */
function renderMaRoadmap() {
  ++viewToken; hideTip(); session = null; maNav();
  const cur = maCurUnit();
  app.innerHTML = `<section class="ma-units">${[1, 2, 3].map((g) => `<h3>중${g}</h3><div class="ma-ulist">${MA_UNITS.filter((u) => u.g === g).map((u) => {
    const st = u.ready && maC(u.id) ? maUnitStat(u.id) : null;
    return `<button type="button" class="ma-u${st ? '' : ' lock'}${u.id === cur ? ' cur' : ''}" ${st ? `data-ma="unit:${u.id}"` : 'disabled'}><span class="n">${u.n}</span><span class="t"><b>${esc(u.name)}</b><small>${esc(u.area)}${st ? ` · ${st.done}/${st.total}문제` : ' · 준비 중'}</small></span>${st ? `<i style="--p:${st.pct}"></i>` : '🔒'}</button>`;
  }).join('')}</div>`).join('')}
  <p class="muted small">2022 개정 교육과정의 중학교 단원 순서예요. 단원은 차례로 채워 가요.</p></section>`;
}
function renderMaUnit(u) {
  ++viewToken; hideTip(); session = null; maNav();
  const U = maUnit(u), C = maC(u), st = maUnitStat(u), q = maS().q;
  app.innerHTML = `<section class="ma-unit">
    <div class="ma-uhead"><small>중${U.g} · ${esc(U.area)}</small><h2>${U.n}. ${esc(U.name)}</h2><p class="muted small">푼 문제 ${st.done}/${st.total} · 숙달 유형 ${st.mastered}/${st.types}</p></div>
    <h3>📘 개념</h3><div class="ma-clist">${C.concepts.map((c, i) => `<button type="button" data-ma="concept:${u}:${c.id}" class="${maS().seen[maTK(u, c.id)] ? 'seen' : ''}"><span>${i + 1}</span>${esc(c.title)}</button>`).join('')}</div>
    <h3>✏️ 유형별 문제</h3><div class="ma-tlist">${C.types.map(([t, nm]) => { const ps = C.problems.filter((p) => p.t === t), ok = ps.filter((p) => q[p.id] && q[p.id].ok).length, ms = maMastery(u, t);
      return `<button type="button" data-ma="type:${u}:${t}"><span class="ms ms${ms}">${MA_MS[ms]}</span><b>${esc(nm)}</b><small>${ok}/${ps.length}${MA_GEN[u] && MA_GEN[u][t] ? ' · 숫자 바꿔 연습' : ''}</small></button>`; }).join('')}</div>
    <button type="button" class="ma-go" data-ma="unitall:${u}">📝 단원 평가 (10문제 섞어서)</button>
    ${maCurUnit() !== u ? `<button type="button" class="ma-sub" data-ma="cur:${u}">이 단원을 「오늘의 15분」으로</button>` : ''}
  </section>`;
}
function renderMaConcept(u, cid, then) {
  ++viewToken; hideTip(); session = null; maNav();
  const C = maC(u), c = C.concepts.find((x) => x.id === cid), i = C.concepts.indexOf(c), ts = C.types.filter((t) => t[2] === cid);
  maS().seen[maTK(u, cid)] = maS().seen[maTK(u, cid)] || todayStr(); save();
  app.innerHTML = `<section class="ma-concept">
    <small class="muted">${esc(maUnit(u).name)} · 개념 ${i + 1}/${C.concepts.length}</small><h2>📘 ${esc(c.title)}</h2>
    <ul class="ma-cbody">${c.body.map((l) => `<li>${maFmt(l).replace(/&lt;(\/?)b&gt;/g, '<$1b>')}</li>`).join('')}</ul>
    <div class="ma-ex"><b>예</b> ${maFmt(c.ex)}</div>
    <div class="ma-miss"><b>⚠️ 자주 틀리는 곳</b><p>${maFmt(c.miss)}</p></div>
    ${maS().teach && c.tip ? `<div class="ma-tip"><b>👩‍🏫 가르치는 요령</b><p>${maFmt(c.tip)}</p></div>` : ''}
    ${then ? '<button type="button" class="ma-go" id="ma-then">문제 풀러 가기 ›</button>' : ts.map(([t, nm]) => `<button type="button" class="ma-go" data-ma="type:${u}:${t}">✏️ ${esc(nm)} 문제 풀기</button>`).join('')}
  </section>`;
  if (then) app.querySelector('#ma-then').onclick = then;
}

/* ---- 오답노트 ---- */
const maPads = () => { try { return JSON.parse(localStorage.getItem('ma-pads') || '{}'); } catch (e) { return {}; } };
function maPadSave(id, strokes) {
  if (!id || id.startsWith('g:')) return;
  const all = maPads();
  if (strokes && strokes.length) all[id] = { s: strokes, at: Date.now() }; else delete all[id];
  const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at); keys.slice(40).forEach((k) => delete all[k]);
  try { localStorage.setItem('ma-pads', JSON.stringify(all)); } catch (e) { /* 꽉 차면 저장 안 함 */ }
}
function renderMaWrong() {
  ++viewToken; hideTip(); session = null; maNav();
  const list = maWrongList(), q = maS().q, t = todayStr(), pads = maPads();
  const due = list.filter((p) => q[p.id].due && q[p.id].due <= t);
  app.innerHTML = `<section class="ma-wrong"><h2>오답노트</h2>
    <p class="muted small">틀린 문제는 1일 → 3일 → 7일 뒤에 다시 나와요. 세 번 이어서 맞히면 오답노트에서 빠져요.</p>
    ${due.length ? `<button type="button" class="ma-go" data-ma="review">🔁 오늘 복습 ${due.length}문제 풀기</button>` : ''}
    ${list.length ? `<div class="ma-wl">${list.map((p) => { const r = q[p.id];
      return `<button type="button" class="ma-wi" data-ma="redo:${p.id}"><span class="ma-wt"><small>${esc(maTypeName(p.u, p.t))} · ${MA_LV[p.lv]}${r.due ? ` · ${r.due <= t ? '<em>오늘 복습</em>' : `${r.due.slice(5).replace('-', '/')} 복습`}` : ''}</small><b>${maFmt(p.q)}</b></span>${pads[p.id] ? `<canvas data-th="${p.id}"></canvas>` : ''}</button>`; }).join('')}</div>`
      : '<p class="muted ma-empty">아직 틀린 문제가 없어요 👍</p>'}</section>`;
  app.querySelectorAll('canvas[data-th]').forEach((c) => maPadThumb(c, (pads[c.dataset.th] || {}).s, 96, 60));
}

/* ---- 분석 ---- */
function renderMaAnalysis() {
  ++viewToken; hideTip(); session = null; maNav();
  const d = maS().days, days = []; for (let i = 13; i >= 0; i--) { const k = addDays(todayStr(), -i); days.push([k, d[k] || { n: 0, ok: 0 }]); }
  const mx = Math.max(4, ...days.map(([, v]) => v.n));
  const units = MA_UNITS.filter((u) => u.ready && maC(u.id));
  app.innerHTML = `<section class="ma-anal"><h2>분석</h2>
    <h3>최근 2주</h3><div class="ma-bars">${days.map(([k, v]) => `<div title="${k} · ${v.n}문제"><i style="height:${(v.n / mx) * 100}%"><em style="height:${v.n ? (v.ok / v.n) * 100 : 0}%"></em></i><small>${+k.slice(8)}</small></div>`).join('')}</div>
    <p class="muted small">막대 = 푼 문제, 진한 부분 = 맞힌 문제</p>
    ${units.map((U) => `<h3>${U.n}. ${esc(U.name)} · 유형별</h3><div class="ma-tstat">${maC(U.id).types.map(([t, nm]) => { const r = maS().tm[maTK(U.id, t)] || [], ok = r.filter(Boolean).length, ms = maMastery(U.id, t);
      return `<div><span>${esc(nm)}</span><i><em style="width:${r.length ? (ok / r.length) * 100 : 0}%"></em></i><b class="ms ms${ms}">${MA_MS[ms]}</b></div>`; }).join('')}</div>`).join('')}
    <p class="muted small">숙달 = 그 유형을 최근 세 번 이어서 맞힘 · 익숙 = 최근 세 번 중 두 번</p></section>`;
}

/* ---- 풀이 화면 ---- */
let MS = null;   // { list, i, title, today, back, res: [] , tries, shown }
function maSolve(list, opt = {}) {
  list = list.filter(Boolean); if (!list.length) { toast('풀 문제가 없어요'); return; }
  MS = { list, i: 0, res: [], ...opt };
  ++viewToken; hideTip();
  document.querySelector('.ma-solve')?.remove();
  const el = document.createElement('div'); el.className = 'ma-solve'; document.body.appendChild(el); document.body.classList.add('ma-solving');
  maShow();
}
/* 가로 보기: 휴대폰이 세로로 고정(화면 회전 잠금)이어도 풀이 화면을 90° 돌려 가로 배치로. 실제로 가로로 돌리면 저절로 가로 배치(CSS). */
const maRealLand = () => window.innerWidth > window.innerHeight;
function maRotApply(el) {
  const on = !!(maPadPref().rot) && !maRealLand();
  document.body.classList.toggle('ma-rot', on); el.classList.toggle('land', on);
  const b = el.querySelector('.ms-rot'); if (b) { b.hidden = maRealLand(); b.textContent = on ? '⟲ 세로' : '⟳ 가로'; }
}
function maRotWire(el, pad) {
  const b = el.querySelector('.ms-rot'); if (!b) return;
  b.onclick = () => { const P = maPadPref(); P.rot = !P.rot; save(); maRotApply(el); setTimeout(() => pad() && pad().resize(), 60); };
  maRotApply(el);
}
window.addEventListener('resize', () => { const el = document.querySelector('.ma-solve'); if (el) { maRotApply(el); setTimeout(() => MS && MS.pad && MS.pad.resize(), 80); } });
function maClose(then) {
  document.body.classList.remove('ma-rot');
  if (MS && MS.pad) { maPadSave(MS.list[MS.i]?.id, MS.pad.strokes()); MS.pad.destroy(); }
  document.querySelector('.ma-solve')?.remove(); document.body.classList.remove('ma-solving');
  const back = MS && MS.back; MS = null;
  (then || back || (() => go('home')))();
}
function maShow() {
  const el = document.querySelector('.ma-solve'); if (!el || !MS) return;
  const p = MS.list[MS.i]; MS.tries = 0; MS.hints = 0; MS.pick = null; MS.input = ''; MS.done = false;
  if (MS.pad) { maPadSave(MS.prevId, MS.pad.strokes()); MS.pad.destroy(); MS.pad = null; }
  MS.prevId = p.id;
  el.innerHTML = `<div class="ms-top"><button type="button" class="ms-x" aria-label="그만 풀기">←</button><b>${esc(MS.title || '문제 풀기')}</b><span>${MS.i + 1} / ${MS.list.length}</span><button type="button" class="ms-rot" aria-label="가로 보기">⟳ 가로</button><button type="button" class="ms-fold" aria-label="문제 접기">문제 ▴</button></div>
    <div class="ms-body"><section class="ms-q">
      <div class="ms-meta"><span>${esc(maTypeName(p.u, p.t))}</span><span class="lv lv${p.lv}">${MA_LV[p.lv]}</span>${p.gen ? '<span>숫자 바꿈</span>' : ''}</div>
      <div class="ms-text">${maFmt(p.q)}</div>
      ${p.ch ? `<div class="ms-ch">${p.ch.map((c, i) => `<button type="button" data-ch="${i}"><span>${'①②③④⑤'[i]}</span>${maFmt(c)}</button>`).join('')}</div>`
        : '<button type="button" class="ms-ans" id="ms-ans">답 <b id="ms-val">입력</b></button>'}
      <div class="ms-hints"></div><div class="ms-res"></div>
      <div class="ms-act"><button type="button" class="ms-hint">💡 힌트</button>${p.ch ? '<button type="button" class="ms-ok" disabled>확인</button>' : ''}</div>
    </section><section class="ms-pad"></section></div>
    <div class="ms-kp" hidden><div class="ms-kpv"><span id="ms-kpv"></span><button type="button" data-k="close" aria-label="닫기">⌄</button></div>
      <div class="ms-keys">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '⌫'].map((k) => `<button type="button" data-k="${k}">${k}</button>`).join('')}<button type="button" data-k="ok" class="ok">확인</button></div></div>`;
  MS.pad = maPad(el.querySelector('.ms-pad'), { strokes: (maPads()[p.id] || {}).s || [] });
  el.querySelector('.ms-x').onclick = () => maClose();
  maRotWire(el, () => MS && MS.pad);
  el.querySelector('.ms-fold').onclick = (e) => { el.classList.toggle('fold'); e.target.textContent = el.classList.contains('fold') ? '문제 ▾' : '문제 ▴'; setTimeout(() => MS && MS.pad && MS.pad.resize(), 30); };
  el.querySelector('.ms-hint').onclick = () => maHint();
  el.querySelectorAll('[data-ch]').forEach((b) => { b.onclick = () => { if (MS.done) return; MS.pick = +b.dataset.ch; el.querySelectorAll('[data-ch]').forEach((x) => x.classList.toggle('on', x === b)); el.querySelector('.ms-ok').disabled = false; }; });
  const ok = el.querySelector('.ms-ok'); if (ok) ok.onclick = () => maCheck();
  const ans = el.querySelector('#ms-ans'); if (ans) ans.onclick = () => { if (!MS.done) maKeypad(true); };
  el.querySelector('.ms-kp').addEventListener('click', (e) => {
    const k = e.target.closest('[data-k]'); if (!k) return; const v = k.dataset.k;
    if (v === 'close') return maKeypad(false);
    if (v === 'ok') { if (MS.input && MS.input !== '-') { maKeypad(false); maCheck(); } return; }
    if (v === '⌫') MS.input = MS.input.slice(0, -1);
    else if (v === '−') MS.input = MS.input.startsWith('-') ? MS.input.slice(1) : '-' + MS.input;
    else if (MS.input.replace('-', '').length < 7) MS.input += v;
    el.querySelector('#ms-kpv').textContent = MS.input.replace('-', '−'); el.querySelector('#ms-val').textContent = MS.input ? MS.input.replace('-', '−') : '입력';
  });
}
function maKeypad(on) {
  const el = document.querySelector('.ma-solve'); if (!el) return;
  el.querySelector('.ms-kp').hidden = !on; el.classList.toggle('kp', on);
  el.querySelector('#ms-kpv').textContent = MS.input.replace('-', '−');
}
function maHint() {
  const p = MS.list[MS.i], el = document.querySelector('.ma-solve'); if (!p.hint || MS.hints >= p.hint.length) return;
  MS.hints++;
  el.querySelector('.ms-hints').innerHTML = p.hint.slice(0, MS.hints).map((h, i) => `<p><b>힌트 ${i + 1}</b> ${maFmt(h)}</p>`).join('');
  el.querySelector('.ms-hint').textContent = MS.hints >= p.hint.length ? '💡 힌트 끝' : `💡 힌트 ${MS.hints + 1}`;
  el.querySelector('.ms-hint').disabled = MS.hints >= p.hint.length;
}
function maCheck() {
  const p = MS.list[MS.i], el = document.querySelector('.ma-solve');
  const right = p.ch ? MS.pick === p.a : Number(MS.input) === p.a;
  MS.tries++;
  if (MS.tries === 1) maRecord(p, right);
  else if (right) maRecordRetry(p);
  const res = el.querySelector('.ms-res');
  if (right) {
    MS.done = true; if (MS.tries === 1) MS.res.push(1); else MS.res.push(0);
    el.querySelectorAll('[data-ch]').forEach((b) => b.classList.toggle('right', +b.dataset.ch === p.a));
    res.innerHTML = `<div class="ms-r ok"><b>⭕ 정답!</b>${MS.tries > 1 ? ' <small>(다시 풀어 맞혔어요)</small>' : ''}</div>`;
    maSolution(res);
  } else if (MS.tries === 1) {
    if (p.ch) el.querySelectorAll('[data-ch]').forEach((b) => b.classList.toggle('wrong', +b.dataset.ch === MS.pick));
    res.innerHTML = `<div class="ms-r no"><b>✗ 아쉬워요.</b> 풀이장을 다시 보며 한 번 더 풀어 볼까요?<div class="ms-rb"><button type="button" id="ms-retry">다시 풀기</button><button type="button" id="ms-show">풀이 보기</button></div></div>`;
    if (!MS.hints) maHint();
    res.querySelector('#ms-retry').onclick = () => { res.innerHTML = ''; MS.pick = null; MS.input = ''; el.querySelectorAll('[data-ch]').forEach((b) => b.classList.remove('on', 'wrong')); const ok = el.querySelector('.ms-ok'); if (ok) ok.disabled = true; const v = el.querySelector('#ms-val'); if (v) v.textContent = '입력'; };
    res.querySelector('#ms-show').onclick = () => { MS.done = true; MS.res.push(0); maReveal(p, res); };
  } else { MS.done = true; MS.res.push(0); maReveal(p, res); }
}
function maReveal(p, res) {
  const el = document.querySelector('.ma-solve');
  el.querySelectorAll('[data-ch]').forEach((b) => b.classList.toggle('right', +b.dataset.ch === p.a));
  res.innerHTML = `<div class="ms-r no"><b>정답: ${p.ch ? '①②③④⑤'[p.a] + ' ' + maFmt(p.ch[p.a]) : maFmt(String(p.a).replace('-', '−'))}</b> <small>오답노트에 넣었어요</small></div>`;
  maSolution(res);
}
function maSolution(res) {
  const p = MS.list[MS.i], el = document.querySelector('.ma-solve'); let n = 1;
  const box = document.createElement('div'); box.className = 'ms-sol';
  const draw = () => {
    box.innerHTML = `<b>풀이</b><ol>${p.sol.slice(0, n).map((l) => `<li>${maFmt(l)}</li>`).join('')}</ol>
      ${n < p.sol.length ? '<button type="button" class="ms-step">다음 단계 ▸</button>' : ''}
      ${n >= p.sol.length && p.miss ? `<p class="ma-miss"><b>⚠️ 자주 틀리는 곳</b> ${maFmt(p.miss)}</p>` : ''}
      ${n >= p.sol.length && maS().teach && p.tip ? `<p class="ma-tip"><b>👩‍🏫</b> ${maFmt(p.tip)}</p>` : ''}`;
    const s = box.querySelector('.ms-step'); if (s) s.onclick = () => { n++; draw(); };
  };
  draw(); res.appendChild(box);
  const act = el.querySelector('.ms-act'), last = MS.i >= MS.list.length - 1;
  const similar = MA_GEN[p.u] && MA_GEN[p.u][p.t];
  act.innerHTML = `${similar ? '<button type="button" class="ms-sim">🔄 비슷한 문제</button>' : ''}<button type="button" class="ms-next">${last ? '마치기' : '다음 문제 ›'}</button>`;
  act.querySelector('.ms-next').onclick = () => { if (last) maFinish(); else { MS.i++; maShow(); } };
  const sim = act.querySelector('.ms-sim'); if (sim) sim.onclick = () => { MS.list.splice(MS.i + 1, 0, maGen(p.u, p.t)); MS.i++; maShow(); };
  res.scrollIntoView && res.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function maRecord(p, ok) {
  const m = maS(), t = todayStr();
  const k = maTK(p.u, p.t); m.tm[k] = [...(m.tm[k] || []), ok ? 1 : 0].slice(-6);
  const d = m.days[t] = m.days[t] || { n: 0, ok: 0 }; d.n++; if (ok) d.ok++;
  if (!p.gen) {
    const r = m.q[p.id] || { n: 0 };
    const first = !r.n; r.n++; r.ok = ok; r.at = Date.now(); if (first) r.f = ok;
    if (!ok) { r.box = 0; r.due = addDays(t, 1); }
    else if (r.due) { r.box = (r.box || 0) + 1; if (r.box >= 3) { delete r.due; delete r.box; } else r.due = addDays(t, [1, 3, 7][r.box]); }
    m.q[p.id] = r;
  }
  if (ok && typeof bamOnce === 'function' && !p.gen) bamOnce('ma:' + p.id, 1);
  save();
}
function maRecordRetry(p) { if (p.gen) return; const r = maS().q[p.id]; if (r) { r.ok = true; r.at = Date.now(); save(); } }
function maFinish() {
  const n = MS.res.length, ok = MS.res.filter(Boolean).length, today = MS.today;
  if (today) { const d = maS().days[todayStr()] = maS().days[todayStr()] || { n: 0, ok: 0 }; d.done = true; save(); if (typeof bamOnce === 'function') bamOnce('ma:day:' + todayStr(), 3); }
  if (typeof cloudPush === 'function') { try { cloudPush(); } catch (e) { /* 무시 */ } }
  const el = document.querySelector('.ma-solve');
  if (MS.pad) { maPadSave(MS.list[MS.i]?.id, MS.pad.strokes()); MS.pad.destroy(); MS.pad = null; }
  el.innerHTML = `<div class="ms-end"><div class="ms-endc"><b>${ok === n ? '🎉' : '👏'} ${n}문제 중 ${ok}개를 첫 번에 맞혔어요</b>
    ${today ? '<p>오늘의 15분 완료! 내일도 이어서 풀어요.</p>' : ''}
    ${n - ok ? `<p class="muted">틀린 ${n - ok}문제는 오답노트에 넣었어요. 내일 다시 나와요.</p>` : ''}
    <button type="button" class="ma-go" id="ms-home">확인</button></div></div>`;
  el.querySelector('#ms-home').onclick = () => maClose();
}

/* ---- 풀이장 연습(문제 없이) ---- */
function maPadFree() {
  document.querySelector('.ma-solve')?.remove();
  const el = document.createElement('div'); el.className = 'ma-solve free'; document.body.appendChild(el); document.body.classList.add('ma-solving');
  el.innerHTML = `<div class="ms-top"><button type="button" class="ms-x" aria-label="닫기">←</button><b>풀이장 연습</b><span></span><button type="button" class="ms-rot" aria-label="가로 보기">⟳ 가로</button></div>
    <div class="ms-body"><section class="ms-q"><div class="ms-text small">✍️ 써 보세요: <b>2)60 → 2)30 → 3)15 → 5</b><br><span class="muted small">⋯ 에서 펜 끝 띄우기 정도와 종이를 바꿀 수 있어요. 🔍 확대 쓰기: 아래 큰 칸에 크게 쓰면 위 종이에 작게 들어가요.</span></div></section><section class="ms-pad"></section></div>`;
  const pad = maPad(el.querySelector('.ms-pad'), { strokes: (maPads()['free'] || {}).s || [] });
  MS = { pad, list: [{ id: 'free' }], i: 0, back: () => go('home') };
  maRotWire(el, () => pad);
  el.querySelector('.ms-x').onclick = () => { try { localStorage.setItem('ma-pads', JSON.stringify({ ...maPads(), free: { s: pad.strokes(), at: Date.now() } })); } catch (e) { /* 무시 */ } pad.destroy(); MS = null; el.remove(); document.body.classList.remove('ma-solving', 'ma-rot'); go('home'); };
}
