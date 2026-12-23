// 중학 수학 문제 정답 검산: 숫자 답을 따로 계산해 src/ma-data.js 와 대조한다.  node scripts/check_math.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'ma-data.js'), 'utf8');
const { MA_CONTENT } = new Function(src + '; return { MA_CONTENT };')();
const isP = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a), lcm = (a, b) => (a / gcd(a, b)) * b;
const ndiv = (n) => { let c = 0; for (let d = 1; d <= n; d++) if (n % d === 0) c++; return c; };
const fac = (n) => { const f = {}; for (let d = 2; n > 1; d++) while (n % d === 0) { f[d] = (f[d] || 0) + 1; n /= d; } return f; };
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const sqr = (n) => Number.isInteger(Math.sqrt(n));
const EXP = {
  'm1-01-02': range(1, 30).filter(isP).length,
  'm1-01-04': range(21, 39).filter((n) => !isP(n)).length,
  'm1-01-06': 3 ** 4,
  'm1-01-07': Math.log2(32) + Math.round(Math.log(27) / Math.log(3)),
  'm1-01-11': Object.keys(fac(126)).reduce((s, k) => s + +k, 0),
  'm1-01-12': Object.values(fac(180)).reduce((s, v) => s + v, 0),
  'm1-01-14': ndiv(2 ** 3 * 9),
  'm1-01-16': ndiv(108),
  'm1-01-17': range(1, 10).find((a) => ndiv(2 ** a * 5) === 8),
  'm1-01-18': range(10, 99).filter((n) => ndiv(n) === 3).length,
  'm1-01-19': range(1, 100).find((x) => sqr(48 * x)),
  'm1-01-20': range(1, 180).find((x) => 180 % x === 0 && sqr(180 / x)),
  'm1-01-21': range(1, 1000).filter((x) => sqr(2 ** 3 * 3 * 25 * x))[1],
  'm1-01-23': gcd(36, 60), 'm1-01-24': gcd(gcd(24, 36), 60), 'm1-01-25': ndiv(gcd(18, 30)),
  'm1-01-26': lcm(12, 18), 'm1-01-28': (() => { const L = lcm(lcm(6, 8), 12); const k = Math.round(100 / L); return L * k; })(),
  'm1-01-29': gcd(48, 72), 'm1-01-30': lcm(12, 20), 'm1-01-31': (84 / gcd(84, 60)) * (60 / gcd(84, 60)),
  'm1-01-32': range(4, 72).filter((d) => 50 % d === 2 && 75 % d === 3).pop(),
};

// 2~5단원 (2026-12-23): 분수 답은 문자열 '-5/12' → 값으로 비교
const F = (a, b) => a / b;
const solve = (a, b) => b / a;   // ax = b
const shoe = (P) => Math.abs(P.reduce((s, [x, y], i) => { const [u, v] = P[(i + 1) % P.length]; return s + x * v - u * y; }, 0)) / 2;
Object.assign(EXP, {
  'm1-02-02': 0 - 7, 'm1-02-03': [-3, 2.5, 0, 7 / 2, -1 / 3, 8].filter((x) => x > 0).length,
  'm1-02-05': [-5, 2 / 3, 0, 4, -1.5, 12 / 4].filter(Number.isInteger).length,
  'm1-02-08': [-7, 3, -0.5, -10 / 2, 0, -1].filter((x) => Number.isInteger(x) && x < 0).length,
  'm1-02-10': Math.abs(-8) + Math.abs(3), 'm1-02-11': range(-10, 10).filter((x) => Math.abs(x) <= 3).length, 'm1-02-12': (-3 + 5) / 2,
  'm1-02-14': range(-10, 10).filter((x) => x > -2.5 && x < 3 / 2).length,
  'm1-02-17': 5 + -8, 'm1-02-18': -7 - -12, 'm1-02-19': -2 / 3 + 1 / 4, 'm1-02-20': -3 + 7 - 5 - -2,
  'm1-02-21': -6 * 4, 'm1-02-22': (-2) ** 3, 'm1-02-23': -(2 ** 2) * (-3) ** 2, 'm1-02-24': (-1) ** 100 - (-1) ** 101,
  'm1-02-25': -36 / 4, 'm1-02-27': (-3 / 4) / (9 / 8), 'm1-02-28': 5 - ((-2) ** 2 * 3) / -6, 'm1-02-29': -12 * (1 / 3 - 3 / 4),
  'm1-02-30': -4 + 9 - 7, 'm1-02-31': (() => { const v = []; for (const a of [5, -5]) for (const b of [3, -3]) v.push(a + b); return Math.max(...v) - Math.min(...v); })(),
  'm1-02-32': (() => { const x = 1 / 4 + 3 / 2; return x + 3 / 2; })(),
  'm1-03-05': 2 * -3 + 5, 'm1-03-06': (-2) ** 2 - 3 * -2, 'm1-03-07': 4 - 2 * -3 + -3, 'm1-03-08': (9 * 25) / 5 + 32,
  'm1-03-11': -2 + 7 + 2, 'm1-03-12': 2 - -4,
  // 일차식 ax + b 는 x = 0, 1 에 넣어 계수 구하기
  'm1-03-16': (() => { const f = (x) => -(3 * x - 1) * 2; return (f(1) - f(0)) + f(0); })(),
  'm1-03-20': (() => { const f = (x) => 2 * (x - 3) - 3 * (2 * x - 1); return (f(1) - f(0)) + f(0); })(),
  'm1-03-22': (() => { const f = (x) => (2 * x - 1) / 3 - (x - 4) / 2; return (f(1) - f(0)) + f(0); })(),
  'm1-03-23': (() => { const f = (x) => 3 * x - (2 * x - (5 - (x + 1))); return f(0) === f(7) ? f(0) : NaN; })(),
  'm1-03-24': (() => { const A = (x) => 2 * x - 3, B = (x) => -3 * x + 5, f = (x) => 3 * A(x) - 2 * (A(x) - B(x)); return (f(1) - f(0)) - f(0); })(),
  'm1-03-29': 4 + 3 * 19,
  'm1-03-31': (() => { const P = (x) => (-x + 5) + (3 * x - 2), f = (x) => P(x) + 3 * x - 2; return (f(1) - f(0)) + f(0); })(),
  'm1-03-32': (() => { const f = (x) => 2 * (2 * x + 3 + 4); return (f(1) - f(0)) + f(0); })(),
  'm1-04-04': 3 + 6 / 3, 'm1-04-08': (1 + 2) * 3, 'm1-04-11': 2,
  'm1-04-13': solve(4, 13 + 7), 'm1-04-14': solve(3 - 1, -4 - 8), 'm1-04-15': solve(-2 - 3, 22 - 7), 'm1-04-16': solve(5 - 2, 1 + 3),
  'm1-04-17': range(-50, 50).find((x) => 2 * (x + 3) === 5 * x - 9), 'm1-04-18': solve(0.2, 1.6),
  'm1-04-19': range(-50, 50).find((x) => Math.abs(x / 2 - (x - 1) / 3 - 1) < 1e-9), 'm1-04-20': range(-50, 50).find((x) => Math.abs(0.2 * (x - 3) - (x + 1) / 4) < 1e-9),
  'm1-04-21': range(-20, 20).find((a) => a * 3 - 4 === 2 * 3 + 5), 'm1-04-22': range(-20, 20).find((a) => a * 3 + 3 === 9),
  'm1-04-23': range(-20, 20).find((a) => 2 * (6 - a) === 6 + 4), 'm1-04-24': 2,
  'm1-04-25': range(-50, 50).find((x) => 3 * x + 5 === 5 * x - 3), 'm1-04-26': range(1, 50).find((x) => x + x + 1 + x + 2 === 72) + 2,
  'm1-04-27': range(0, 60).find((x) => 42 + x === 2 * (12 + x)), 'm1-04-28': range(0, 12).find((x) => 800 * x + 500 * (12 - x) === 7800),
  'm1-04-29': range(1, 50).find((x) => Math.abs(x / 4 + x / 6 - 2.5) < 1e-9), 'm1-04-30': range(0, 1000).find((x) => Math.abs(0.05 * (200 + x) - 16) < 1e-9),
  'm1-04-31': range(1, 200).find((x) => 60 * (x + 10) === 80 * x), 'm1-04-32': (() => { const c = range(1, 100).find((x) => 4 * x + 6 === 5 * (x - 3)); return 4 * c + 6; })(),
  'm1-05-02': 1, 'm1-05-03': 8 / 2 + (-3 - 1), 'm1-05-09': shoe([[-2, 0], [3, 0], [1, 4]]), 'm1-05-10': shoe([[-3, 2], [-3, -2], [4, -2]]),
  'm1-05-11': shoe([[-2, 3], [-2, -1], [3, -1], [3, 3]]), 'm1-05-12': shoe([[-2, 3], [-3, -2], [4, 1]]),
  'm1-05-13': 20 - 10, 'm1-05-14': 800 / 10, 'm1-05-16': 6000 / (50 - 30), 'm1-05-18': (-12 / 3) * -2, 'm1-05-20': 45 / 3,
  'm1-05-23': 6 / -3, 'm1-05-24': 6 / (-3 / 4), 'm1-05-26': (4 * 3) / -6, 'm1-05-27': 24 / 8, 'm1-05-28': (30 * 4) / 20,
  'm1-05-31': -2 * 5, 'm1-05-32': 3 * (2 * 3),
});
// 보기 문제: 정답 보기의 식을 계산해 확인
const val = (s) => Function(`return ${s.replace(/×/g, '*').replace(/\^/g, '**')}`)();
const CH = { 'm1-01-05': 2 ** 3 * 25, 'm1-01-09': 60, 'm1-01-10': 72, 'm1-01-22': gcd(2 ** 3 * 9 * 5, 4 * 27 * 7), 'm1-01-27': lcm(4 * 3, 2 * 9 * 5) };
const num = (v) => { const m = String(v).match(/^(-?\d+(?:\.\d+)?)(?:\/(\d+))?$/); return m ? Number(m[1]) / (m[2] ? Number(m[2]) : 1) : NaN; };
let bad = 0, n = 0;
for (const [u, C] of Object.entries(MA_CONTENT)) for (const p of C.problems) {
  n++;
  if (p.ch) {
    if (!(p.a >= 0 && p.a < p.ch.length)) { bad++; console.log('보기 번호 오류', p.id); }
    if (CH[p.id] != null && val(p.ch[p.a]) !== CH[p.id]) { bad++; console.log('보기 정답 값 다름', p.id, p.ch[p.a], CH[p.id]); }
  } else if (EXP[p.id] == null) console.log('검산식 없음', p.id);
  else if (Math.abs(EXP[p.id] - num(p.a)) > 1e-9) { bad++; console.log('정답 다름', p.id, p.a, '계산', EXP[p.id]); }
  if (!C.types.some((t) => t[0] === p.t)) { bad++; console.log('유형 없음', p.id); }
}
const pos = {}; for (const [u, C] of Object.entries(MA_CONTENT)) { const q = {}; C.problems.filter((p) => p.ch).forEach((p) => { pos[p.a] = (pos[p.a] || 0) + 1; q[p.a] = (q[p.a] || 0) + 1; }); console.log(u, '보기 정답 위치', JSON.stringify(q)); }
// 숫자 답 문제의 id 중복·형식
const ids = new Set(); for (const C of Object.values(MA_CONTENT)) for (const p of C.problems) { if (ids.has(p.id)) { bad++; console.log('id 중복', p.id); } ids.add(p.id); if (!p.ch && Number.isNaN(num(p.a))) { bad++; console.log('답 형식', p.id, p.a); } if (!p.hint || p.hint.length !== 3 || !p.sol || !p.sol.length) { bad++; console.log('힌트·풀이', p.id); } }
console.log(`문제 ${n}개 · 오류 ${bad}개 · 보기 정답 위치`, pos);
process.exit(bad ? 1 : 0);
