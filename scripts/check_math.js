// 중학 수학 문제 정답 검산: 숫자 답을 따로 계산해 src/ma-data.js 와 대조한다.  node scripts/check_math.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'ma-data.js'), 'utf8');
const { MA_CONTENT, MA_MIX } = new Function(src + '; return { MA_CONTENT, MA_MIX };')();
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
  'm1-01-16': range(1, 108).filter((d) => 108 % d === 0 && d % 2 === 0).length,
  'm1-01-17': range(1, 10).find((a) => ndiv(2 ** a * 5) === 8),
  'm1-01-18': range(10, 99).filter((n) => ndiv(n) === 3).length,
  'm1-01-19': range(1, 100).find((x) => sqr(48 * x)),
  'm1-01-20': range(1, 180).find((x) => 180 % x === 0 && sqr(180 / x)),
  'm1-01-21': range(1, 1000).filter((x) => sqr(2 ** 3 * 3 * 25 * x))[1],
  'm1-01-23': gcd(36, 60), 'm1-01-24': (() => { const g = gcd(gcd(24, 36), 60); return range(1, g).filter((d) => g % d === 0).reverse()[1]; })(), 'm1-01-25': ndiv(gcd(18, 30)),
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
  'm1-02-10': Math.abs(-8) + Math.abs(3), 'm1-02-11': 10 / 2, 'm1-02-12': (-3 + 5) / 2,
  'm1-02-14': range(-10, 10).filter((x) => x > -2.5 && x < 3 / 2).length,
  'm1-02-17': 5 + -8, 'm1-02-18': -7 - -12, 'm1-02-19': -2 / 3 + 1 / 4, 'm1-02-20': -3 + 7 - 5 - -2,
  'm1-02-21': -6 * 4, 'm1-02-22': (-2) ** 3, 'm1-02-23': -(2 ** 2) * (-3) ** 2, 'm1-02-24': (-1) ** 100 - (-1) ** 101,
  'm1-02-25': -36 / 4, 'm1-02-27': (-3 / 4) / (9 / 8), 'm1-02-28': 5 - ((-2) ** 2 * 3) / -6, 'm1-02-29': -12 * (1 / 3 - 3 / 4),
  'm1-02-30': -4 + 9 - 7, 'm1-02-31': (() => { const v = []; for (const a of [5, -5]) for (const b of [3, -3]) v.push(a + b); return Math.max(...v) - Math.min(...v); })(),
  'm1-02-32': (() => { const x = 1 / 4 + 3 / 2; return x + 3 / 2; })(),
  'm1-03-05': 2 * -3 + 5, 'm1-03-06': (-2) ** 2 - 3 * -2, 'm1-03-07': 4 - 2 * -3 + -3, 'm1-03-08': (9 * 25) / 5 + 32,
  'm1-03-11': -2 + 7 + 2, 'm1-03-12': 3 + 4 - 1,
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
  'm1-04-13': solve(4, 13 + 7), 'm1-04-14': solve(3 - 1, -4 - 8), 'm1-04-15': range(-50, 50).find((x) => 4 * (x - 2) - 3 * (2 * x - 1) === 7 - 3 * x), 'm1-04-16': solve(5 - 2, 1 + 3),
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
  'm1-05-23': -8 / (6 / -3), 'm1-05-24': 6 / (-3 / 4), 'm1-05-26': (4 * 3) / -6, 'm1-05-27': range(1, 24).filter((x) => 24 % x === 0).length, 'm1-05-28': (30 * 4) / 20,
  'm1-05-31': (-2 * 5) / -2, 'm1-05-32': 3 * (2 * 3),
});
// 심화·서술형 보강 (2026-12-23)
Object.assign(EXP, {
  'm1-01-33': range(1, 200).find((n) => ndiv(n) === 6), 'm1-01-34': (() => { const a = range(1, 200).find((x) => sqr(60 * x)); return a + Math.sqrt(60 * a); })(),
  'm1-01-35': range(100, 999).find((n) => n % 4 === 1 && n % 6 === 1 && n % 9 === 1), 'm1-01-36': range(1, 200).find((A) => gcd(A, 18) === 6 && lcm(A, 18) === 90),
  'm1-01-37': lcm(24, 36) / 24, 'm1-01-38': range(1, 540).filter((x) => 540 % x === 0 && sqr(540 / x)).length,
  'm1-01-39': (120 / gcd(gcd(120, 84), 60)) * (84 / gcd(gcd(120, 84), 60)) * (60 / gcd(gcd(120, 84), 60)),
  'm1-01-40': range(1, 180).filter((x) => lcm(lcm(12, 18), x) === 180).length,
  'm1-01-41': (() => { const a = range(1, 10).find((a) => ndiv(2 ** a * 9) === 15), N = 2 ** a * 9; return range(1, N).filter((d) => N % d === 0 && d % 3 === 0).length; })(),
  'm1-02-33': (-3 + 5) * (-3 - 5), 'm1-02-34': range(-10, 10).filter((x) => x > -13 / 4 && x < 9 / 2).reduce((s, x) => s + x, 0),
  'm1-02-35': (() => { for (const a of [4, -4]) for (const b of [7, -7]) if (a < b && a * b < 0) return a - b; })(),
  'm1-02-36': range(1, 99).reduce((s, k) => s + (-1) ** k, 0), 'm1-02-37': ((-(2 ** 2)) / (-2 / 3) ** 2) * (-1 / 3) - (-1) ** 3,
  'm1-02-38': (3 - (-2) ** 3 / 4) * (-1 / 2) + 5,
  'm1-02-39': (() => { const v = [-3 / 2, 5 / 3, -2, 1 / 4]; let m = -Infinity; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (let k = j + 1; k < 4; k++) m = Math.max(m, v[i] * v[j] * v[k]); return m; })(),
  'm1-02-40': (1 / 2 + 3 / 4) + 3 / 4, 'm1-02-41': -5 + (7 - -5) / 3,
  'm1-03-33': 2 / (-1 / 2) - 3 / (1 / 3) + (-1 / 2) / (1 / 3),
  'm1-03-34': (() => { const f = (x) => (3 * x - 1) / 2 - (2 * x - 5) / 3; return (f(1) - f(0)) + f(0); })(),
  'm1-03-35': (() => { const A = (x) => 2 * x - 3, B = (x) => -x + 4, f = (x) => 3 * A(x) - (B(x) - 2 * (A(x) - B(x))); return (f(1) - f(0)) - f(0); })(),
  'm1-03-36': (() => { const n = 15, s = new Set(); for (let i = 0; i < n; i++) { s.add(`${i},0`); s.add(`${i},${n - 1}`); s.add(`0,${i}`); s.add(`${n - 1},${i}`); } return s.size; })(),
  'm1-03-37': range(1, 100000).find((a) => Math.abs(a * 1.3 * 0.8 - a - 400) < 1e-6),
  'm1-03-38': (() => { const x = -2; return 3 * x - (2 * x - (5 - (2 * x - 3))); })(),
  'm1-03-39': (() => { const P = (x) => 5 * x + 1 - (3 * x - 2), x = 3; return P(x) - (3 * x - 2); })(),
  'm1-03-40': (2 * 10 - 1) + (2 * 10 + 1) + (2 * 10 + 3), 'm1-03-41': (9 / 5 * 30 + 32) - (9 / 5 * 18 + 32),
  'm1-04-33': range(-50, 50).find((x) => Math.abs(0.3 * (x - 2) - ((2 * x + 1) / 5 - 0.4)) < 1e-9),
  'm1-04-34': range(-100, 100).filter((a) => a !== 2 && Number.isInteger(8 / (a - 2)) && 8 / (a - 2) > 0).length,
  'm1-04-35': (() => { const a = 2 - 3, b = (-5 + 1) / 2; return a * b; })(),
  'm1-04-36': range(1, 9).map((x) => 10 * x + 3).find((n) => 30 + (n - 3) / 10 === n - 9),
  'm1-04-37': (() => { const x = range(1, 100).find((x) => 4 * x + 7 === 6 * (x - 1) + 3); return 4 * x + 7; })(),
  'm1-04-38': range(0, 300).find((x) => Math.abs((300 - x) * 0.12 - 300 * 0.08) < 1e-9),
  'm1-04-39': range(1, 20).find((x) => Math.abs(x / 4 + x / 6 - 50 / 60) < 1e-9),
  'm1-04-40': (() => { const x = range(-50, 50).find((x) => 2 * x - 3 === x + 1); return range(-50, 50).find((a) => a * (x - 2) === x + 6); })(),
  'm1-04-41': range(0, 60).find((x) => 43 + x === 2 * (13 + x) + 3),
  'm1-05-33': shoe([[-3, 2], [2, -3], [4, 3]]), 'm1-05-35': (() => { const a = 6 / -2; return a + -9 / a; })(),
  'm1-05-36': (() => { let n = 0; for (let x = -12; x <= 12; x++) if (x && 12 % x === 0) n++; return n; })(), 'm1-05-37': (30 * 8) / 12,
  'm1-05-38': (() => { const b = 2 * 3, a = 3 * b; return a + b + a / -2; })(),
  'm1-05-39': range(-1, 20).find((a) => Math.abs(shoe([[-2, 3], [-2, -1], [4, -1], [a, 3]]) - 20) < 1e-9),
  'm1-05-40': 100 / (12 / 3), 'm1-05-41': (() => { const a = 12; return shoe([[0, 0], [4, a / 4], [6, a / 6]]); })(),
});
// 6단원 기본 도형·스페셜·중복 교체 (2026-12-23)
Object.assign(EXP, {
  'm1-05-33': shoe([[2, 3], [2, -3], [-2, -3]]), 'm1-05-34': range(-20, 20).filter((a) => a + 2 > 0 && 3 - a > 0).length,
  'm1-02-40': (-3 / 4 + 1 / 2 + 5 / 4) / 2,
  'm1-03-38': (() => { const x = 1, y = -1, A = x - 2 * y, B = 3 * x + y; return 2 * A - 3 * B - (A - (B - 2 * A)); })(),
  'm1-03-39': (() => { const A = (x) => (6 * x - 2) / 2 - (x - 4), f = (x) => 2 * A(x) - (x - 4); return (f(1) - f(0)) + f(0); })(),
  'm1-01-43': (() => { for (const a of range(1, 72)) for (const b of range(1, 72)) for (const c of range(1, 54)) if (a * b === 72 && b * c === 54 && c * a === 12) return a + b + c; })(),
  'm1-02-43': range(1, 50).find((a) => (a + 2) - (-a - 3) === 15),
  'm1-03-43': 0.8 * (4 * 5000 + 8 * 0.6 * 5000), 'm1-04-43': range(1, 2000).find((x) => (400 + x) * 60 === (1000 + x) * 30),
  'm1-05-43': range(1, 60).map((k) => k / 60).find((a) => Math.abs(6 * 6 * a / 2 - 6) < 1e-9),
  'm1-06-02': 6 + 9, 'm1-06-03': (5 + 5) - (5 + 1), 'm1-06-04': 2 * 6 + 3 * 6, 'm1-06-06': 3 * 2 / 2, 'm1-06-07': 5 * 4,
  'm1-06-08': 1 + 2 + 2 + 1, 'm1-06-09': 14 / 2, 'm1-06-10': 5 + 8, 'm1-06-11': range(1, 100).find((ab) => ab / 4 + ab / 2 === 12),
  'm1-06-12': (18 * 2 / 3) / 2, 'm1-06-14': range(1, 90).find((x) => 5 * x === 180), 'm1-06-15': range(1, 90).find((x) => 3 * x + 30 === 90),
  'm1-06-16': Math.abs(6 * 30 - (30 * 3 + 0.5 * 30)), 'm1-06-17': range(1, 90).find((x) => 2 * x + 10 === 3 * x - 20),
  'm1-06-19': range(1, 90).find((x) => x + 70 + 2 * x - 10 === 180), 'm1-06-20': 3 * 2, 'm1-06-22': 90 - 35, 'm1-06-23': 5 - 2, 'm1-06-24': 4,
  'm1-06-26': 3, 'm1-06-27': 12 - 1 - 4 - 3, 'm1-06-28': 4 + 4, 'm1-06-29': 65, 'm1-06-30': 50, 'm1-06-31': 180 - 110, 'm1-06-32': 40 + 30,
  'm1-06-33': 1 + 4, 'm1-06-34': 9 * 2, 'm1-06-35': (() => { const d = Math.abs(6 * 40 - (60 + 0.5 * 40)); return Math.min(d, 360 - d); })(), 'm1-06-36': (4 * 3 / 2) * 2,
  'm1-06-37': 75 - 25 + 55, 'm1-06-38': (() => { const AC = 15, CD = 15 / 3, AD = AC + CD; return 30 - AD / 2; })(), 'm1-06-39': 180 / 2,
  'm1-06-40': range(1, 90).find((x) => x + 15 + 2 * x + x + 25 === 180), 'm1-06-41': 35 + 48, 'm1-06-43': 90 / 5.5,
});
// 스페셜 추가 44~46 (2026-12-26): 단답·서술형은 직접 풀어 확인
Object.assign(EXP, {
  'm1-01-44': range(1, 200).filter((d) => 70 % d === 4 && 100 % d === 1 && 135 % d === 3).pop(),
  'm1-01-46': range(1, 1000).find((t) => t % 24 === 0 && t % 36 === 0 && t % 40 === 0) / 24,
  'm1-02-44': (() => { const v = [-3, -2, 1, 4, 5], ps = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) ps.push(v[i] * v[j] * v[k]); return Math.max(...ps) - Math.min(...ps); })(),
  'm1-02-46': ((8 / 9) * (-3 / 4)) * (-3 / 4),
  'm1-03-44': (() => { const n = 20; return 3 * n + 2 * (n + 1); })(),
  'm1-03-46': range(1, 7000).find((y) => Math.abs(0.8 * 7000 - 1.12 * y) < 1e-9),
  'm1-04-44': range(0, 400).find((x) => Math.abs(0.05 * (400 - x) + 20 - 0.08 * 420) < 1e-9),
  'm1-04-46': range(1, 100).find((x) => Math.abs(x / 4 - x / 6 - 25 / 60) < 1e-9),
  'm1-05-44': range(1, 50).find((p) => Math.abs(shoe([[2, 5], [-4, -1], [p, 0]]) - 12) < 1e-9),
  'm1-05-46': (12 * 15 - 12 * 6) / 4,
  'm1-06-44': (() => { const AB = 2 * 15; return AB * 3 / 5 / 2; })(),
  'm1-06-46': (() => { const AOB = 150 - 90, COD = 150 - 90; return 150 - AOB - COD; })(),
});
// 7단원 작도와 합동 (2026-12-26): 개수는 직접 세고, 각·길이는 좌표로 다시 잰다
const tri = (a, b, c) => { const [x, y, z] = [a, b, c].sort((p, q) => p - q); return x > 0 && z < x + y; };
const P2 = (A, B, C, D) => { const d = (A[0] - B[0]) * (C[1] - D[1]) - (A[1] - B[1]) * (C[0] - D[0]), t = ((A[0] - C[0]) * (C[1] - D[1]) - (A[1] - C[1]) * (C[0] - D[0])) / d; return [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]; };
const ANG = (A, O, B) => { const d = Math.abs(Math.atan2(A[1] - O[1], A[0] - O[0]) - Math.atan2(B[1] - O[1], B[0] - O[0])) * 180 / Math.PI; return Math.round(Math.min(d, 360 - d) * 1e6) / 1e6; };
const ROT = (p, o, deg) => { const r = deg * Math.PI / 180, x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * Math.cos(r) - y * Math.sin(r), o[1] + x * Math.sin(r) + y * Math.cos(r)]; };
Object.assign(EXP, {
  'm1-07-02': 3 * 5 + 60, 'm1-07-04': [...new Set([3 + 5, 5 - 3])].reduce((a, b) => a + b), 'm1-07-08': (180 - 15) / 3, 'm1-07-10': 7 + (180 - 50 - 60),
  'm1-07-11': range(1, 30).filter((x) => tri(4, 9, x)).length, 'm1-07-12': range(1, 30).filter((x) => tri(x, 8, 2 * x)).length,
  'm1-07-14': range(1, 30).filter((x) => tri(5, 8, x)).length, 'm1-07-16': range(1, 30).find((x) => 2 * (4 + x) === 26 && tri(4, 7, x)),
  'm1-07-19': range(1, 100).filter((x) => 2 * x + 10 > 0 && 3 * x - 5 > 0 && 5 * x + 5 < 180).length,
  'm1-07-20': [true, false, 40 + 60 < 180, 180 - 40 - 80 > 0, 40 + 150 < 180, 180 - 40 - 140 > 0].filter(Boolean).length,
  'm1-07-22': 8 + (180 - 70 - 50), 'm1-07-23': (360 - 80 - 115 - 70) + 7, 'm1-07-28': 7 + (180 - 48 - 100), 'm1-07-30': 9 + 2 * 6, 'm1-07-31': 50 / 2 + 90,
  'm1-07-32': (() => { // 정삼각형에서 ∠ADF = 80° 가 되는 AD 를 찾아 실제로 잰다
    const A = [0, Math.sqrt(3)], B = [-1, 0], C = [1, 0], pt = (P, Q, k) => [P[0] + (Q[0] - P[0]) * k, P[1] + (Q[1] - P[1]) * k];
    let lo = 0.01, hi = 0.99; for (let i = 0; i < 80; i++) { const k = (lo + hi) / 2, D = pt(A, B, k / 2), F = pt(C, A, k / 2); if (ANG(A, D, F) > 80) lo = k; else hi = k; }
    const k = lo, D = pt(A, B, k / 2), E = pt(B, C, k / 2), F = pt(C, A, k / 2); return Math.round(ANG(F, D, E) + ANG(B, D, E)); })(),
  'm1-07-33': (() => { let n = 0; for (let a = 1; a <= 15; a++) for (let b = a; b <= 15; b++) { const c = 15 - a - b; if (c >= b && tri(a, b, c)) n++; } return n; })(),
  'm1-07-34': (() => { const v = [2, 3, 4, 6, 7]; let n = 0; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) if (tri(v[i], v[j], v[k])) n++; return n; })(),
  'm1-07-36': 2 * (8 * 5 / 2),
  'm1-07-37': (() => { const O = [3, 3], C = [6, 0], B = [0, 0], D = [6, 6], r = 20 * Math.PI / 180, E = [3 + 9 * Math.cos(-r), 3 + 9 * Math.sin(-r)], G = [3 + 9 * Math.cos(-r - Math.PI / 2), 3 + 9 * Math.sin(-r - Math.PI / 2)];
    const Pp = P2(O, E, C, D), Qq = P2(O, G, B, C); return Math.round(shoe([O, Pp, C, Qq]) * 1e6) / 1e6; })(),
  'm1-07-38': range(1, 50).filter((x) => 3 * x - 4 > 0 && tri(x + 1, x + 2, 3 * x - 4)).reduce((a, b) => a + b, 0),
  'm1-07-39': 2 * 4 + 5, 'm1-07-40': shoe([[0, 6], [6, 4], [-2, 0]]),
  'm1-07-41': (() => { const A = [0, 6], B = [0, 0], C = [6, 0], E = [2.3, 0], F = [6, 2.3]; return Math.round(ANG(A, P2(A, E, B, F), B)); })(),
  'm1-07-43': (() => { const EFC = (180 - 40) / 2; return 180 - EFC; })(),
  'm1-07-44': (() => { const A = [1.2, 3.1], B = [0, 0], C = [4, 0], E = ROT(B, A, 90), G = ROT(C, A, -90); const P = P2(B, G, C, E); return Math.round(ANG(B, P, C)) + 18; })(),
  'm1-07-46': range(1, 20).filter((m) => tri(7, 5, 2 * m)).reduce((a, b) => a + b, 0),
});
const SPCH_EXTRA = {
  'm1-07-42': (() => { const B = [0, 0], C = [4, 0], D = [7, 0], A = [2, 2 * Math.sqrt(3)], E = [5.5, 1.5 * Math.sqrt(3)]; return Math.round(ANG(B, P2(A, D, B, E), D)) + '°'; })(),
  'm1-07-45': (() => { const pts = { A: [0, 2], B: [0, 0], C: [5, 0], D: [5, 2], O: [2.5, 1] }, ks = Object.keys(pts), T = [];
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) { const p = [pts[ks[i]], pts[ks[j]], pts[ks[k]]]; if (Math.abs(shoe(p)) < 1e-9) continue; T.push([0, 1, 2].map((m) => Math.hypot(p[m][0] - p[(m + 1) % 3][0], p[m][1] - p[(m + 1) % 3][1])).sort((a, b) => a - b).map((v) => v.toFixed(6)).join()); }
    let n = 0; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) if (T[i] === T[j]) n++; return n + '쌍'; })(),
};
// 스페셜 추가 사지선다: 정답 보기의 값 직접 확인
const SPCH = {
  'm1-01-45': (() => { let a = 1; while (!Number.isInteger(Math.sqrt(504 * a))) a++; return a + Math.sqrt(504 * a); })(),
  'm1-02-45': (() => { const P = -4 + (8 + 4) / 4; return 8 + (8 - P); })(),
  'm1-03-45': (() => { const f = (x) => { const A = 2 * x - 3, B = -x + 5; return 3 * A - 2 * (B - (A - 2 * B)); }; return `${f(1) - f(0)}x − ${-f(0)}`; })(),
  'm1-04-45': (() => { for (const x of range(1, 40)) for (const k of range(1, 40)) if (4 * x + k === 2.5 * (x + k) && 5 * x + 2 * k === 70) return 4 * x + '세'; })(),
  'm1-05-45': (() => { const a = 2 * (-3 * 2), n = a / 4; return a + n; })(),
  'm1-06-45': 15 + 30 + 15,
};
// 보기 문제: 정답 보기의 식을 계산해 확인
const val = (s) => Function(`return ${s.replace(/×/g, '*').replace(/\^/g, '**')}`)();
const CH = { 'm1-01-05': 2 ** 3 * 25, 'm1-01-09': 60, 'm1-01-10': 72, 'm1-01-22': gcd(2 ** 3 * 9 * 5, 4 * 27 * 7), 'm1-01-27': lcm(4 * 3, 2 * 9 * 5) };
// π 답(2026-12-28): '96+28π' → 값 r + p·π 를 [r, p] 로 비교. EXP 쪽은 PI(r, p)
const PI = (r, p) => ({ r, p });
const piv = (v) => { const t = String(v).replace(/−/g, '-').replace(/\s/g, ''); if (!t.includes('π')) return null; let r = 0, q = 0; for (const w0 of t.match(/[+-]?[^+-]+/g)) { const w = w0.replace(/^\+/, ''); if (w.endsWith('π')) { const c = w.slice(0, -1); q += c === '' || c === '+' ? 1 : c === '-' ? -1 : num(c); } else r += num(w); } return { r, p: q }; };
const near = (e, a) => { const x = piv(a); if (e && typeof e === 'object') return !!x && Math.abs(e.r - x.r) < 1e-9 && Math.abs(e.p - x.p) < 1e-9; return !x && Math.abs(e - num(a)) < 1e-9; };
const num = (v) => { const m = String(v).match(/^(-?\d+(?:\.\d+)?)(?:\/(\d+))?$/); return m ? Number(m[1]) / (m[2] ? Number(m[2]) : 1) : NaN; };
// 8단원 평면도형의 성질 (2026-12-28): 대각선은 직접 세고, 각은 좌표로 다시 잼
const diag = (n) => { let c = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (j - i !== 1 && !(i === 0 && j === n - 1)) c++; return c; };
const isum = (n) => 180 * (n - 2), sec = (r, x) => (r * r * x) / 360, arcl = (r, x) => (2 * r * x) / 360;   // 넓이·호는 π 의 계수
const reg = (n, s = 1, rot = 0) => Array.from({ length: n }, (_, k) => { const t = rot + (2 * Math.PI * k) / n; return [s * Math.cos(t), s * Math.sin(t)]; });
Object.assign(EXP, {
  'm1-08-02': range(1, 179).find((x) => x + x / 4 === 180), 'm1-08-04': (() => { const A = range(1, 179).find((x) => 2 * x + 40 === 180), B = range(1, 179).find((y) => 4 * y === 180); return 180 - A - B; })(),
  'm1-08-05': diag(12), 'm1-08-07': range(4, 40).find((n) => diag(n) === 65) - 2, 'm1-08-08': diag(10),
  'm1-08-09': 180 * 4 / 9, 'm1-08-10': range(1, 90).find((x) => 4 * x - 5 === x + 15 + 2 * x),
  'm1-08-11': (() => { const A = 64, h = (180 - A) / 2; return 180 - h; })(),
  'm1-08-12': (() => { const A = [0.6, 2.2], B = [0, 0], C = [3, 0], E = [5, 0]; const bis = (O, P, Q) => { const u = (v) => { const L = Math.hypot(...v); return [v[0] / L, v[1] / L]; }, a = u([P[0] - O[0], P[1] - O[1]]), b = u([Q[0] - O[0], Q[1] - O[1]]); return [O[0] + a[0] + b[0], O[1] + a[1] + b[1]]; };
    const D = P2(B, bis(B, A, C), C, bis(C, A, E)); return Math.round(ANG(B, D, C) / ANG(B, A, C) * 70); })(),
  'm1-08-13': diag(range(3, 30).find((n) => isum(n) === 1260)), 'm1-08-14': isum(6) - (110 + 120 + 125 + 130 + 135), 'm1-08-15': isum(8 + 2),
  'm1-08-16': (() => { const x = range(1, 200).find((x) => x + 20 + 110 + 2 * x + 120 + x + 10 === 540); return Math.max(x + 20, 110, 2 * x, 120, x + 10); })(),
  'm1-08-17': 180 - 360 / 12, 'm1-08-19': diag(360 / (180 / 4)),
  'm1-08-20': (() => { const x = range(1, 100).find((x) => 6 * x + 120 === 360), ex = [x, 2 * x, 50, 60, x + 30, 2 * x - 20]; return 180 - Math.min(...ex); })(),
  'm1-08-22': 6 * 100 / 40, 'm1-08-23': 36 * (360 * 4 / 12) / 360,
  'm1-08-24': (() => { const O = [0, 0], A = [-1, 0], D = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)]; const C = (() => { for (let t = 0; t < 180; t += 0.001) { const c = [Math.cos(t * Math.PI / 180), Math.sin(t * Math.PI / 180)]; if (Math.abs((c[1] - A[1]) * D[0] - (c[0] - A[0]) * D[1]) < 1e-5) return c; } })(); return Math.round(4 * ANG(A, O, C) / 30); })(),
  'm1-08-25': sec(6, 120), 'm1-08-26': range(1, 360).find((x) => arcl(9, x) === 4), 'm1-08-27': (1 / 2) * 8 * 6,
  'm1-08-28': (() => { const r = range(1, 50).find((r) => r * 5 / 2 === 15); return range(1, 360).find((x) => arcl(r, x) === 5); })(),
  'm1-08-29': 12 / 2 + 2 * (6 / 2), 'm1-08-30': (() => { const a = 2 * (16 / 4), b = 2 * 8; return a + b; })(), 'm1-08-31': (6 + 6) + arcl(6, 90),
  'm1-08-32': sec(10, isum(5) / 5) + arcl(10, isum(5) / 5),
  'm1-08-33': 180 - (30 + 35 + 40 + 45), 'm1-08-34': isum(range(4, 50).find((n) => diag(n) === 4 * n)),
  'm1-08-35': range(3, 360).filter((n) => 360 % n === 0).length, 'm1-08-36': 24 * (9 * 2) / (4 * 3),
  'm1-08-37': (() => { const ext = 3 * (180 - 60); return 6 * 3 + arcl(1, ext); })(),
  'm1-08-38': (() => { const n = range(3, 50).find((n) => isum(n) + 360 === 1800); return 180 - 360 / n; })(),
  'm1-08-39': (() => { const C = 34, ADB = 2 * C, BAD = 180 - 2 * ADB; return BAD + C; })(),
  'm1-08-40': (() => { const l = 4, a = 6 * l / 2, b = range(1, 360).find((x) => arcl(6, x) === l); return a + b; })(),
  'm1-08-41': sec(6, 90) - sec(3, 180), 'm1-08-43': (() => { const P = reg(5, 1, -Math.PI / 2 - Math.PI / 5), A = P[0], B = P[1]; const F = ROT(B, A, -60); const t = ROT(B, A, 60); const Fin = Math.hypot(...[0, 1].map((i) => F[i])) < Math.hypot(...[0, 1].map((i) => t[i])) ? F : t; return Math.round(ANG(P[4], Fin, P[3])); })(),
  'm1-08-44': sec(12, 6 * 40) - sec(6, 0.5 * 40), 'm1-08-46': 2 * arcl(6, 120),
});
Object.assign(EXP, {   // 4·6단원 보강 (2026-12-28)
  'm1-04-47': 60 / (1 / 4 + 1 / 6), 'm1-04-48': range(0, 12).find((x) => Math.abs(x / 10 + (12 - x) / 15 - 1) < 1e-9), 'm1-04-49': range(1, 100000).find((x) => Math.abs(1.2 * x - 1000 - x - 0.15 * x) < 1e-6),
  'm1-04-50': (() => { const x = range(0, 800).find((x) => Math.abs(0.06 * x - 0.04 * (800 - x) - 8) < 1e-9); return x * 1.06; })(), 'm1-04-51': 90 / 5.5,
  'm1-04-52': (() => { const x = range(1, 30).find((x) => 2 * (2 * x + 4) === 36); return x * (x + 4); })(),
  'm1-06-47': 4 + 1, 'm1-06-49': 2 + 2 + 2, 'm1-06-50': 2 + 3 + 3, 'm1-06-52': 4 + 5 + 5,
});
Object.assign(SPCH_EXTRA, {
  'm1-08-42': (() => { const P = reg(7); let s = 0; for (let k = 0; k < 7; k++) s += ANG(P[(k + 2) % 7], P[k], P[(k + 5) % 7]); return Math.round(s) + '°'; })(),
  'm1-08-45': (() => { let hit = 0, N = 0; const h = 0.01; for (let x = h / 2; x < 10; x += h) for (let y = h / 2; y < 6; y += h) { N++; const cx = Math.min(Math.max(x, 1), 9), cy = Math.min(Math.max(y, 1), 5); const onBand = (cx === x && cy === y) ? (x < 2 || x > 8 || y < 2 || y > 4) : Math.hypot(x - cx, y - cy) <= 1; if (onBand) hit++; } const area = hit * h * h; return Math.abs(area - (44 + Math.PI)) < 0.05 ? '(44 + π) cm²' : 'area ' + area; })(),
});
// 9단원 입체도형 (2026-12-28): 공식은 따로 짜서 계산
const cylS = (r, h) => PI(2 * Math.PI * 0 + 0, 2 * r * r + 2 * r * h), cylV = (r, h) => PI(0, r * r * h), coneV = (r, h) => PI(0, r * r * h / 3), coneS = (r, l) => PI(0, r * r + r * l);
const sphS = (r) => PI(0, 4 * r * r), sphV = (r) => PI(0, 4 / 3 * r ** 3);
const poly = { prism: (n) => [n + 2, 3 * n, 2 * n], pyr: (n) => [n + 1, 2 * n, n + 1], frus: (n) => [n + 2, 3 * n, 2 * n] };   // [면, 모서리, 꼭짓점]
const PLATO = { 4: [4, 6, 4], 6: [6, 12, 8], 8: [8, 12, 6], 12: [12, 30, 20], 20: [20, 30, 12] };   // 면수: [면, 모서리, 꼭짓점] — 아래에서 면 모양·모이는 수로 다시 셈
Object.entries({ 4: [3, 3], 6: [4, 3], 8: [3, 4], 12: [5, 3], 20: [3, 5] }).forEach(([f, [s, k]]) => { const e = f * s / 2, v = f * s / k; if (PLATO[f][1] !== e || PLATO[f][2] !== v || v - e + +f !== 2) throw new Error('정다면체 표 ' + f); });
const frustV = (r1, r2, h) => { const H = h * r2 / (r2 - r1); return PI(0, (r2 * r2 * H - r1 * r1 * (H - h)) / 3); };
Object.assign(EXP, {
  'm1-09-01': poly.pyr(6)[1] + poly.pyr(6)[2], 'm1-09-03': poly.frus(range(3, 30).find((n) => poly.frus(n)[1] === 24))[0], 'm1-09-06': PLATO[12][2] + PLATO[20][1],
  'm1-09-08': (() => { const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; let e = 0; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (F[i].every((x, k) => x + F[j][k] !== 0 || x === 0)) e++; return e; })(),
  'm1-09-12': 2 * 3 * 5, 'm1-09-13': PI(0, 2 * 3), 'm1-09-14': PI(0, 2 * 4), 'm1-09-15': 360 * 3 / 12, 'm1-09-16': (2 * 10 * 216 / 360) / 2,
  'm1-09-17': 2 * (5 * 4 + 5 * 7 + 4 * 7), 'm1-09-18': cylS(4, 7), 'm1-09-19': 2 * (3 * 4 / 2) + (3 + 4 + 5) * 8, 'm1-09-20': PI(2 * 6 * 5, 2 * (36 * 120 / 360) + (2 * 6 * 120 / 360) * 5),
  'm1-09-21': (3 + 7) * 4 / 2 * 10, 'm1-09-22': cylV(5, 6), 'm1-09-23': cylS(3, 72 / 9), 'm1-09-24': PI(0, (25 - 9) * 10),
  'm1-09-25': 36 + 4 * (6 * 8 / 2), 'm1-09-26': coneV(3, 7), 'm1-09-27': coneS(5, 9), 'm1-09-28': frustV(3, 6, 6), 'm1-09-29': 6 ** 3 - (6 * 6 / 2) * 6 / 3,
  'm1-09-30': sphS(3), 'm1-09-31': PI(0, sphV(6).p / 2), 'm1-09-32': PI(0, sphS(4).p / 2 + 16),
  'm1-09-33': (() => { let s = 0; const N = 6, cut = (x, y, z) => x >= 4 && y >= 4 && z >= 4, inn = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < N && !cut(x, y, z);   // 단위 정육면체로 쌓아 겉면 세기
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) if (inn(x, y, z)) for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (!inn(x + a, y + b, z + c)) s++; return s; })(),
  'm1-09-34': (36 * 4) / sphV(3).p, 'm1-09-35': (() => { const t = 360 * 2.5 / 15 * Math.PI / 180; return Math.round(2 * 15 * Math.sin(t / 2) * 1e9) / 1e9; })(),
  'm1-09-36': (() => { const r = Math.cbrt(54 / 2); return sphV(r); })(), 'm1-09-37': frustV(2, 5, 4),
  'm1-09-38': (() => { const n = range(3, 30).find((n) => poly.frus(n)[0] === 9); return poly.frus(n)[1] + poly.frus(n)[2]; })(), 'm1-09-39': cylV(60 / (2 * 10), 10),
  'm1-09-40': (() => { const r = 8 * 135 / 360; return coneS(r, 8); })(), 'm1-09-41': PI(0, sphS(6).p * 3 / 4 + 2 * 36 / 2),
  'm1-09-43': (() => { let w = 0; const h = 0.01; for (let x = h / 2; x < 10; x += h) for (let z = h / 2; z < 8; z += h) if (z < 8 - 0.8 * x) w += h * h; return Math.round((360 - w * 6) * 10) / 10; })(),
  'm1-09-44': (() => { let n = 0; const h = 0.05; for (let x = -3 + h / 2; x < 3; x += h) for (let y = -3 + h / 2; y < 3; y += h) for (let z = -3 + h / 2; z < 3; z += h) if (Math.abs(x) + Math.abs(y) + Math.abs(z) <= 3) n++; return Math.round(n * h ** 3); })(),
  'm1-09-46': (() => { const L = range(1, 50).find((L) => (L - 3) * 4 === L * 2); return PI(0, 4 + 16 + 4 * L - 2 * (L - 3)); })(),
});
Object.assign(SPCH_EXTRA, {
  'm1-09-42': 12 * 5 / 3 + '개',
  'm1-09-45': (() => { const V = 2 * (25 - 9) + 2 * 5 * 5 + 2 * 3 * 5; return V + 'π cm²'; })(),
});
// 10단원 자료의 정리와 해석 (2026-12-28): 그림의 자료(fig)에서 다시 계산
const PB = (id) => Object.values(MA_CONTENT).flatMap((C) => C.problems).find((q) => q.id === id);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, sum = (a) => a.reduce((x, y) => x + y, 0);
const median = (a) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const modes = (a) => { const c = {}; a.forEach((x) => (c[x] = (c[x] || 0) + 1)); const mx = Math.max(...Object.values(c)); return mx < 2 ? [] : Object.keys(c).filter((k) => c[k] === mx).map(Number); };
const slData = (f) => f.rows.flatMap(([st, lv]) => lv.split(' ').map((l) => +st * 10 + +l));
const ftF = (f, A) => f.rows.slice(0, -1).map((r) => (r[1] === 'A' ? A : +r[1]));
const ftA = (f) => { const tot = +f.rows[f.rows.length - 1][1]; return tot - sum(f.rows.slice(0, -1).map((r) => (r[1] === 'A' ? 0 : +r[1]))); };
const r2 = (x) => Math.round(x * 1e9) / 1e9;
Object.assign(EXP, (() => { const SL = slData(PB('m1-10-09').fig), FT = PB('m1-10-13').fig, A = ftA(FT), ft = ftF(FT, A), HI = PB('m1-10-17').fig.f, PO = PB('m1-10-21').fig, RG = PB('m1-10-29').fig;
  const cumFrom = (f, k, rev) => { const g = rev ? [...f].reverse() : f; let c = 0; for (const v of g) { c += v; if (c >= k) return v; } };
  return {
    'm1-10-01': mean([4, 7, 9, 6, 8, 5, 10, 7]), 'm1-10-02': median([12, 7, 15, 9, 11, 20]), 'm1-10-03': modes([240, 250, 245, 250, 235, 250, 245, 260])[0],
    'm1-10-04': median([8, 11 * 5 - (8 + 12 + 15 + 10), 12, 15, 10]), 'm1-10-06': range(5, 9).find((x) => median([3, 5, x, 9, 10, 12]) === 8),
    'm1-10-07': range(1, 30).find((a) => a !== 7 && modes([a, 4, 7, 7, 9, 10]).join() === '7' && mean([a, 4, 7, 7, 9, 10]) === 7),
    'm1-10-09': SL.length, 'm1-10-10': (() => { const c = {}; SL.forEach((x) => (c[Math.floor(x / 10)] = (c[Math.floor(x / 10)] || 0) + 1)); return +Object.keys(c).sort((a, b) => c[b] - c[a])[0]; })(),
    'm1-10-11': [...SL].sort((a, b) => b - a)[4], 'm1-10-12': median(SL) + modes(SL)[0],
    'm1-10-13': A, 'm1-10-14': ft[3] + ft[4], 'm1-10-15': cumFrom(ft, 10), 'm1-10-16': (ft[0] + ft[1]) / sum(ft) * 100,
    'm1-10-17': sum(HI), 'm1-10-18': 5 * sum(HI), 'm1-10-19': cumFrom(HI, 8, true),
    'm1-10-20': (() => { const f = PB('m1-10-20').fig.f; return (32 - (f[0] + f[1] + f[4] + f[5])) / 2; })(),
    'm1-10-21': sum(PO.f), 'm1-10-23': PO.w * sum(PO.f), 'm1-10-24': (PO.f[3] + PO.f[4]) / sum(PO.f) * 100,
    'm1-10-25': 6 / 40, 'm1-10-26': 32 * 0.25, 'm1-10-27': r2((4 / 0.1) * 0.35),
    'm1-10-29': r2(40 * RG.f[2]), 'm1-10-31': r2(40 * (RG.f2[0] + RG.f2[1])), 'm1-10-32': r2(40 * RG.f[1] + 20 * RG.f2[1]),
    'm1-10-33': (() => { const S = new Set(); for (const a of range(1, 30)) for (const b of range(1, 30)) for (const c of range(1, 30)) for (const d of range(1, 30)) for (const e of range(1, 30)) { const v = [a, b, c, d, e]; if (a <= b && b <= c && c <= d && d <= e && sum(v) === 30 && median(v) === 7 && modes(v).join() === '8') S.add(a); } return sum([...S]); })(),
    'm1-10-34': (30 - (2 + 10 + 3)) * 3 / 5, 'm1-10-35': (() => { const f = PB('m1-10-35').fig.f; return f[3] === 40 - (f[0] + f[1] + f[2] + (40 * 0.4 - f[5]) + f[5]) && sum(f) === 40 ? f[3] : NaN; })(),
    'm1-10-36': (() => { const x = 4 / 3, y = 5 / 2; for (let k = 1; k < 100; k++) if (Number.isInteger(r2(x * k)) && Number.isInteger(r2(y * k))) { const a = r2(x * k), b = r2(y * k), g = gcd(a, b); return a / g + b / g; } })(),
    'm1-10-37': (() => { const f = PB('m1-10-37').fig.f, t = sum(f) * 0.2; let c = 0, s = 0; for (const v of f) { if (c >= t) break; c += v; s += v; } return c === t ? s : NaN; })(),
    'm1-10-38': 72 * 6 - 70 * 5, 'm1-10-39': (ft[1] + ft[2]) / sum(ft) * 100, 'm1-10-40': r2(6 / 25 - 8 / 40), 'm1-10-41': r2(120 / 4 * 0.3),
    'm1-10-43': (() => { for (const a of range(1, 30)) for (const b of range(a + 1, 30)) { const v = [4, 9, a, 6, 11, b, 7]; if (mean(v) === 7 && median(v) === 7 && modes(v).join() === '9') return b - a; } })(),
    'm1-10-44': r2((20 * 0.3 + 30 * 0.2) / 50),
    'm1-10-46': (() => { const f = PB('m1-10-46').fig.f, T = 3 / 0.075; const x = (T - (f[0] + f[1] + f[4] + f[5])) / 3; return f[0] + f[1] === 3 && sum(f) === T && f[2] === x ? 2 * x : NaN; })(),
  }; })());
// 11단원 통계적 문제해결 (2026-12-28)
Object.assign(EXP, (() => { const G = PB('m1-11-17').fig;
  return {
    'm1-11-12': 60 * 180 / 600, 'm1-11-14': median([3, 4, 4, 5, 5, 5, 6, 7, 40]),
    'm1-11-16': Math.max(10 / 25, 14 / 40), 'm1-11-17': r2(120 * (G.f[3] + G.f[4])), 'm1-11-19': r2(140 * (G.f2[0] + G.f2[1])),
    'm1-11-21': mean([1, 2, 3, 3, 4, 5, 24]) - median([1, 2, 3, 3, 4, 5, 24]), 'm1-11-22': r2(140 * G.f2[2] - 120 * G.f[2]), 'm1-11-23': r2(18 / (240 / 600)),
    'm1-11-24': median([25, 30, 30, 35, 40]) - median([10, 20, 20, 30, 40, 200]), 'm1-11-25': r2(40 / 200 - 54 / 300),
    'm1-11-27': mean([5, 9, 4, 8, 6, 7, 9, 8]) + median([5, 9, 4, 8, 6, 7, 9, 8]), 'm1-11-28': r2((24 * 0.5 + 36 * 0.25) / 60),
  }; })());
Object.assign(SPCH_EXTRA, { 'm1-11-26': '④' });
Object.assign(SPCH_EXTRA, {
  'm1-10-05': (() => { const v = [210, 230, 230, 240, 250, 980]; return Math.abs(mean(v) - median(v)) > 100 ? '중앙값' : '?'; })(),
  'm1-10-22': (() => { const f = PB('m1-10-22').fig, i = f.f.indexOf(Math.max(...f.f)); return `${f.x0 + i * f.w}시간 이상 ${f.x0 + (i + 1) * f.w}시간 미만`; })(),
  'm1-10-30': (() => { const f = PB('m1-10-30').fig, a = f.f[4] + f.f[5], b = f.f2[4] + f.f2[5]; return a > b ? '1반' : '2반'; })(),
  'm1-10-42': String((7 * 10 - (13 - 3)) / 10),
  'm1-10-45': (() => { const f = PB('m1-10-45').fig; let h = 0, p = 0; f.f.forEach((v) => (h += v * f.w)); const pts = [0, ...f.f, 0]; for (let i = 0; i + 1 < pts.length; i++) p += (pts[i] + pts[i + 1]) / 2 * f.w; return Math.abs(h - p) < 1e-9 ? 'S₁ = S₂' : '?'; })(),
});
// 단원 통합 고난도(평가 전용, 2026-12-28): 따로 다시 계산
// 1단원 예비 문제(rs)
const isP1 = (n) => n > 1 && range(2, n - 1).every((d) => n % d);
const nDiv1 = (n) => range(1, n).filter((d) => n % d === 0).length;
Object.assign(EXP, {
  'm1-01-r01': range(40, 60).filter(isP1).length, 'm1-01-r02': Math.max(...range(1, 50).filter(isP1)) + 2, 'm1-01-r03': range(2, 15).filter((p) => isP1(p) && isP1(30 - p)).length,
  'm1-01-r04': 8 * 9, 'm1-01-r05': Math.log(625) / Math.log(5) + Math.log2(128), 'm1-01-r06': (() => { let d = 1; for (let i = 0; i < 50; i++) d = (d * 7) % 10; return d; })(),
  'm1-01-r07': [2, 3, 5, 7, 11, 13].filter((p) => 330 % p === 0).reduce((a, b) => a + b, 0), 'm1-01-r08': 3 + 2 + 1, 'm1-01-r09': (() => { let c = 0; for (let n = 1; n <= 10; n++) { let x = n; while (x % 2 === 0) { x /= 2; c++; } } return c; })(),
  'm1-01-r10': nDiv1(4 * 3 * 25), 'm1-01-r11': range(1, 72).filter((d) => 72 % d === 0 && d % 3 === 0).length,
  'm1-01-r12': Math.min(...range(1, 3000).filter((n) => nDiv1(n) === 12 && (() => { let a = 0, b = 0, x = n; while (x % 2 === 0) { x /= 2; a++; } while (x % 3 === 0) { x /= 3; b++; } return x === 1 && a > b && b >= 1; })())),
  'm1-01-r13': range(1, 100).find((x) => Number.isInteger(Math.sqrt(75 * x))), 'm1-01-r14': range(1, 200).find((x) => 200 % x === 0 && Number.isInteger(Math.sqrt(200 / x))),
  'm1-01-r15': Math.max(...range(10, 99).filter((x) => Number.isInteger(Math.sqrt(4 * 27 * 5 * x)))),
  'm1-01-r16': gcd(48, 72), 'm1-01-r17': nDiv1(gcd(8 * 9 * 5, 4 * 3 * 25)), 'm1-01-r18': range(10, 99).filter((a) => gcd(a, 42) === 14).length,
  'm1-01-r19': lcm(lcm(15, 20), 30), 'm1-01-r20': lcm(12, 126), 'm1-01-r21': 540 / 6,
  'm1-01-r22': 90 / gcd(54, 90), 'm1-01-r23': (lcm(18, 12) / 18) * (lcm(18, 12) / 12), 'm1-01-r24': Math.max(...range(100, 999).filter((n) => [6, 8, 10].every((d) => (n + 2) % d === 0))),
});
// 2단원 예비 문제(rs)
Object.assign(EXP, {
  'm1-02-r01': [-2, 3 / 4, 0, -0.1, 5, -7 / 3, 1.2].filter((x) => x < 0).length, 'm1-02-r02': -2, 'm1-02-r03': 3 - -2,
  'm1-02-r04': [-3, 0.5, 8 / 4, -2 / 7, 0, 1.25, -15 / 5].filter((x) => !Number.isInteger(x)).length, 'm1-02-r05': [-4, 0, 6, -1 / 2, 12 / 3, -0.8].filter((x) => Number.isInteger(x) && x >= 0).length,
  'm1-02-r06': range(-20, 20).filter((k) => k % 2 !== 0 && k / 2 > -7 / 3 && k / 2 < 11 / 4).length,
  'm1-02-r07': range(-10, 10).filter((x) => Math.abs(x) <= 4).length, 'm1-02-r08': -5 + (7 - -5) * 3 / 4, 'm1-02-r09': -3 * (12 / 4),
  'm1-02-r10': range(-10, 10).filter((x) => x > -11 / 3 && x <= 2.5).length, 'm1-02-r11': [-1.2, 3 / 5, -7 / 4, 0, 2, -1 / 3].sort((a, b) => a - b)[3],
  'm1-02-r12': range(-10, 10).filter((x) => x > -5 / 2 && x < 4 / 3).sort((a, b) => Math.abs(b) - Math.abs(a))[0],
  'm1-02-r13': -3 / 4 - -5 / 6, 'm1-02-r14': -1.2 + 3.5 - 0.8, 'm1-02-r15': (-2 + 5) - (-3 - 4),
  'm1-02-r16': (-2 / 3) * (9 / 4), 'm1-02-r17': (-3) ** 2 - 3 ** 2 * (-1) ** 3,
  'm1-02-r18': (() => { const L = [-3, 2, -5, 4]; let m = -Infinity; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (let k = j + 1; k < 4; k++) m = Math.max(m, L[i] * L[j] * L[k]); return m; })(),
  'm1-02-r19': (-2 / 5) / (-4 / 15), 'm1-02-r20': (12 / -3) * (-2) ** 2, 'm1-02-r21': (1 / (-2 / 3)) * (1 / 1.5),
  'm1-02-r22': -25 * 37 + -25 * 63, 'm1-02-r23': 7 * 3 + 3 * -2, 'm1-02-r24': -6 - -2,
});
// 3단원 예비 문제(rs): 일차식은 x = 0, 1 에 넣어 a, b 를 다시 구함
const lin3 = (f) => ({ a: f(1) - f(0), b: f(0) });
Object.assign(EXP, {
  'm1-03-r04': (() => { const x = -2, y = 3; return x * x * y - 2 * x * y * y; })(), 'm1-03-r05': (() => { const a = -1 / 2; return 4 * a * a - 2 * a + 1; })(), 'm1-03-r06': (() => { const x = 3, y = -2, z = -1; return (x - y) ** 2 / z + x * y * z; })(),
  'm1-03-r07': -2 - 1 / 4 + 3, 'm1-03-r08': 4, 'm1-03-r09': -2 + (3 - 4),
  'm1-03-r10': (() => { const L = lin3((x) => -4 * (3 * x - 5)); return L.a + L.b; })(), 'm1-03-r11': (() => { const L = lin3((x) => (15 * x - 10) / (-5 / 2)); return L.a + L.b; })(),
  'm1-03-r12': (() => { const L = lin3((x) => ((2 * x - 3) / 4) * -12 - (-6 * x + 9) / 3); return L.a - L.b; })(),
  'm1-03-r13': (() => { const L = lin3((x) => (5 * x - 3) - (2 - 3 * x)); return L.a + L.b; })(), 'm1-03-r14': (() => { const L = lin3((x) => 3 * (2 * x - 1) + 2 * (-x + 4)); return L.a + L.b; })(),
  'm1-03-r15': (() => { const L = lin3((x) => 2 * (3 * x - 2) - 3 * (x + 4)); return L.a + L.b; })(),
  'm1-03-r16': (() => { const L = lin3((x) => 12 * ((x - 3) / 4 + (2 * x + 1) / 6)); return L.a + L.b; })(), 'm1-03-r17': 2 * 7 - (3 * 7 - (7 - 4)),
  'm1-03-r18': (() => { const L = lin3((x) => (5 * x - 2) / 3 - (x + 1) / 2 + x / 6); return L.a + L.b; })(),
  'm1-03-r22': 3 * 12 - 3, 'm1-03-r23': (() => { const f = (x) => (4 * x + 1) - (2 * x - 5); return f(5) - (2 * 5 - 5); })(), 'm1-03-r24': 500 / 0.1,
});
// 4단원 예비 문제(rs)
Object.assign(EXP, {
  'm1-04-r01': (() => { const b = 2, a = range(-20, 20).find((a) => -2 * a + 5 === -3); return a + b; })(),
  'm1-04-r02': [(x) => 3 * x + 4 === x, (x) => 2 * (x + 1) === -2, (x) => x / 2 - 1 === -2, (x) => 5 - x === 3, (x) => x * x === 4].filter((f) => f(-2)).length,
  'm1-04-r03': (() => { const a = 5, b = -6 / 2; return range(-50, 50).find((x) => a * x + b === 2 * x + 9); })(),
  'm1-04-r05': range(-50, 50).find((x) => Math.abs((2 * x - 1) / 3 - (x - 2)) < 1e-9),
  'm1-04-r06': (() => { const b = 2, a = range(-50, 50).find((a) => 3 * a - 2 * b === a + 4 * b); return (a + b) / (a - b); })(),
  'm1-04-r07': range(-20, 20).find((a) => a - 3 === 0),
  'm1-04-r08': (() => { const A = -2 - 3, B = 22 - 7; return (B * 5) / A; })(),
  'm1-04-r09': (() => { const b = 2, bad = range(-20, 20).find((a) => a + 4 === 0); return b + bad; })(),
  'm1-04-r10': range(-50, 50).find((x) => 5 * x - 2 * (3 * x - 4) === 3 * (x + 2) - 6),
  'm1-04-r11': range(-50, 50).find((x) => 7 * x - 3 === 4 * x + 9) * range(-50, 50).find((x) => 2 * (x + 5) === 5 * x - 2),
  'm1-04-r12': (() => { const st = (a, b) => 2 * a - b; return range(-50, 50).find((x) => st(st(x, 3), 1) === st(x, 5)); })(),
  'm1-04-r13': range(-50, 50).find((x) => Math.abs(0.3 * (x - 2) - (0.5 * x + 0.2)) < 1e-9),
  'm1-04-r14': range(-50, 50).find((x) => Math.abs((x + 1) / 2 - (2 * x - 1) / 3 - 1) < 1e-9),
  'm1-04-r15': range(-50, 50).find((x) => Math.abs(0.2 * (x + 3) - (x - 1) / 4 - 0.5) < 1e-9),
  'm1-04-r16': range(-50, 50).find((a) => a * (3 - 1) + 3 === 2 * 3 + a),
  'm1-04-r17': (() => { const x = range(-50, 50).find((x) => 3 * x - 7 === x + 1); return range(-50, 50).find((a) => 2 * x + a === 5 * x - 2); })(),
  'm1-04-r18': range(1, 100).filter((a) => { const x = range(-200, 200).find((x) => Math.abs(x - (2 * x - a) / 3 - 4) < 1e-9); return x != null && x >= 1; }).length,
  'm1-04-r19': (() => { const x = range(1, 100).find((x) => x - 2 + x + x + 2 === 78); return x + 2; })(),
  'm1-04-r20': range(0, 50).find((x) => 44 + x === 3 * (12 + x) - 2),
  'm1-04-r21': range(10, 99).find((n) => n % 10 === Math.floor(n / 10) + 3 && (n % 10) * 10 + Math.floor(n / 10) === 2 * n + 2),
  'm1-04-r22': range(0, 300).find((x) => Math.abs(24 + x - 0.2 * (300 + x)) < 1e-9),
  'm1-04-r23': (() => { const x = range(1, 100).find((x) => 5 * x + 8 === 7 * x - 6); return 5 * x + 8; })(),
  'm1-04-r24': range(1, 2000).find((x) => (1200 + x) * 30 === (600 + x) * 50),
});
// 5단원 예비 문제(rs)
Object.assign(EXP, {
  'm1-05-r01': (() => { const a = -2; return 3 * a - 6; })(),
  'm1-05-r02': (() => { const [x, y] = [2, -5]; return -x + y + -x + -y; })(),
  'm1-05-r03': (() => { const a = 2, b = -3, P = [a - b, a * b]; return -P[0] + P[1]; })(),
  'm1-05-r05': [[-3, 4], [2, -1], [-5, 0], [-1, 7], [0, 3], [4, 6], [-2, -2]].filter(([x, y]) => x < 0 && y > 0).length,
  'm1-05-r07': shoe([[-4, 1], [-1, -3], [3, -3], [3, 1]]),
  'm1-05-r08': range(1, 50).find((k) => (k + 3) * 5 / 2 === 20),
  'm1-05-r09': shoe([[-3, 4], [1, -2], [5, 2]]),
  'm1-05-r10': 1200 / 15 - 1200 / 20,
  'm1-05-r11': 4 + (18 - 12) / (12 / 6),
  'm1-05-r12': Math.max(600 / 10, 0, 1200 / 15) - 1800 / 40,
  'm1-05-r13': -15 / (10 / -4),
  'm1-05-r14': 9 / (6 / 30),
  'm1-05-r15': (-6 / 3) * -3,
  'm1-05-r16': (-6 / 4) * -6,
  'm1-05-r18': 12 * 2 / (4 * 4),
  'm1-05-r19': (2 * -9) / 3,
  'm1-05-r20': (6 * 10) / 15,
  'm1-05-r21': 30 - (2 * 30) / 2.5,
  'm1-05-r22': (3 * -4) / -2,
  'm1-05-r23': (() => { const ps = [1, 2, 3, 4, 6]; const v = ps.map((p) => p * (12 / p)); return v.every((x) => x === 12) ? 12 : NaN; })(),
  'm1-05-r24': shoe([[0, 0], [2, 6], [4, 12 / 4]]),
});
// 6단원 예비 문제(rs)
Object.assign(EXP, {
  'm1-06-r01': 8 + 14, 'm1-06-r02': 2 * (24 / 3), 'm1-06-r03': (31 - 1) / 3 + 1, 'm1-06-r04': 5 * 4 / 2, 'm1-06-r05': 1 + 1 + 3 * 2, 'm1-06-r06': 15 + 30 + 15,
  'm1-06-r07': 12 + 6, 'm1-06-r08': 2 * (27 / 3), 'm1-06-r09': 6 * (20 / 4), 'm1-06-r10': (180 - 20) / 4, 'm1-06-r11': Math.abs((4 * 30 + 20 * 0.5) - 20 * 6), 'm1-06-r12': 20 + 60 + 40,
  'm1-06-r13': (() => { const x = (40 + 20) / 2; return x + 40; })(), 'm1-06-r14': (() => { const x = (180 - 30) / 3; return x + 20; })(), 'm1-06-r15': 5 * 4, 'm1-06-r16': 7 * 4, 'm1-06-r17': 180 - 90 / 3, 'm1-06-r18': 6 + 8 * 6 / 2,
  'm1-06-r19': 12 - 1 - 4 - 3, 'm1-06-r20': 4 + 4, 'm1-06-r21': 15 - 1 - 4 - 4, 'm1-06-r22': (() => { const x = (25 + 15) / 2; return 4 * x - 15; })(), 'm1-06-r23': (180 - 30) / 5, 'm1-06-r24': 50 + 35,
});
// 7단원 예비 문제(rs)
Object.assign(EXP, {
  'm1-07-r01': 4 * 3 - 3 * 2, 'm1-07-r02': 6 * 4, 'm1-07-r03': 60 + 60, 'm1-07-r04': 140 / 4, 'm1-07-r05': (() => { const x = (15 + 30) / 3; return 2 * x + 15; })(), 'm1-07-r06': 5 * 4 + 3,
  'm1-07-r07': range(1, 100).filter((x) => x < 5 + 11 && 11 < 5 + x && 5 < 11 + x).length,
  'm1-07-r08': range(1, 100).filter((x) => { const s = [x, 2 * x + 1, 10].sort((a, b) => a - b); return s[2] < s[0] + s[1]; }).length,
  'm1-07-r09': (() => { const L = [3, 4, 5, 7, 9]; let c = 0; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) if (L[k] < L[i] + L[j]) c++; return c; })(),
  'm1-07-r10': range(1, 100).filter((x) => x < 16 && 10 < 6 + x && 6 < 10 + x).length,
  'm1-07-r12': range(1, 12).filter((x) => { const s = [x, 8, 12 - x].sort((a, b) => a - b); return s[0] > 0 && s[2] < s[0] + s[1]; }).length,
  'm1-07-r13': [true, false, 50 + 60 < 180, 180 - 50 - 70 > 0, 50 + 140 < 180].filter(Boolean).length,
  'm1-07-r14': range(1, 200).filter((x) => 3 * x + 30 < 180).length,
  'm1-07-r15': range(1, 200).filter((x) => 2 * x - 5 > 0 && 170 - 3 * x > 0 && 170 - 3 * x > x + 15).length,
  'm1-07-r16': (180 - 45 - 70) + 6, 'm1-07-r17': (5 + 7 + 6 + 4) + 95, 'm1-07-r18': (180 - 110 - 30) + 30 + 8,
  'm1-07-r19': 9 + 40, 'm1-07-r20': 180 - 80 - 60, 'm1-07-r21': 180 - 25 - (90 - 25), 'm1-07-r22': 7 + 4, 'm1-07-r23': 5 + 40 / 2, 'm1-07-r24': (9 - 3) + 3,
});
// 8단원 예비 문제(rs)
Object.assign(EXP, {
  'm1-08-r01': (180 + 100) / 2, 'm1-08-r02': 180 - (180 - (180 - 130) - (180 - 115)), 'm1-08-r03': 180 - 360 * 3 / 12,
  'm1-08-r04': 15 * 12 / 2, 'm1-08-r05': range(4, 50).find((n) => n * (n - 3) / 2 === 44), 'm1-08-r06': 180 * (range(4, 50).find((n) => n - 3 + n * (n - 3) / 2 === 33) - 2),
  'm1-08-r07': (() => { const x = 210 / 6; return Math.max(x + 10, 2 * x, 3 * x - 40); })(), 'm1-08-r08': 2 * (120 / 3), 'm1-08-r09': 180 - (360 - (180 - 80)) / 2,
  'm1-08-r10': (() => { const n = 1800 / 180 + 2; return n * (n - 3) / 2; })(), 'm1-08-r11': 900 - (120 + 130 + 125 + 140 + 135 + 150), 'm1-08-r12': (() => { const n = (1080 + 360) / 180 + 2; return n * (n - 3) / 2; })(),
  'm1-08-r13': 180 - 360 / 18, 'm1-08-r14': 360 / (180 - 156) - 3, 'm1-08-r15': (() => { const n = 360 / ((180 - 140) / 2); return n * (n - 3) / 2; })(),
  'm1-08-r16': 5 * 150 / 30, 'm1-08-r17': 360 * 3 / 9, 'm1-08-r18': 180 * 2 / 6 + 18 * 2 / 6,
  'm1-08-r19': 100 * 72 / 360, 'm1-08-r20': 15 * 2 / 6, 'm1-08-r21': (4 / 16) * 360 + 8 * 4 / 2,
  'm1-08-r22': 36 - 9 - 9, 'm1-08-r23': 16 + 16 / 4, 'm1-08-r24': (16 / 4 - 4 / 2) + 4 + (2 + 2),
});
// 9단원 예비 문제(rs)
Object.assign(EXP, {
  'm1-09-r01': (8 + 2) - 3 * 8 + 2 * 8, 'm1-09-r02': 3 * (12 / 2), 'm1-09-r03': 2 * (9 - 1) + 2 * (9 - 2),
  'm1-09-r04': 3 * 8 / 4 + 3 * 8 / 2, 'm1-09-r05': 5 * 12 / 2 + 12, 'm1-09-r06': 12,
  'm1-09-r07': PI(0, 4 * 4), 'm1-09-r08': 12 * 8 / 2, 'm1-09-r09': (4 + 10) * 4 / 2,
  'm1-09-r10': 360 * 3 / 9, 'm1-09-r11': PI(0, 2 * 25 + 10 * 4), 'm1-09-r12': 360 * (24 / 8) / 8,
  'm1-09-r13': Math.pow(Math.sqrt(150 / 6), 3), 'm1-09-r14': PI(6 * 5, 9 + 6 * 5 / 2), 'm1-09-r15': 2 * (6 * 4 + 6 * 6 + 4 * 6),
  'm1-09-r16': 6 * 8 / 2 * 10, 'm1-09-r17': PI(0, 2 * Math.sqrt(80 / 5) * 5), 'm1-09-r18': 8 + (4 / 3 * 27) / 36,
  'm1-09-r19': 81 * 10 / 3, 'm1-09-r20': PI(0, 36 + 6 * 10), 'm1-09-r21': PI(0, 16 * 12 / 3 - 4 * 6 / 3),
  'm1-09-r22': PI(0, 4 / 3 * Math.pow(Math.sqrt(144 / 4), 3)), 'm1-09-r23': PI(0, 4 * 36 / 4 + 2 * 36 / 2), 'm1-09-r24': PI(0, 4 / 3 * 216 + 36 * 12 / 3),
});
// 10단원 예비 문제(rs)
const SL10 = [13, 15, 17, 18, 20, 22, 22, 24, 26, 29, 31, 33, 33, 33, 35, 38, 40, 42, 44, 46];
Object.assign(EXP, {
  'm1-10-r01': (() => { const d = [6, 9, 48 - 42, 12, 8, 7].sort((a, b) => a - b); return (d[2] + d[3]) / 2; })(), 'm1-10-r02': (15 * 8 - 14 + 22) / 8, 'm1-10-r03': (700 - 340) / 6,
  'm1-10-r04': range(1, 20).find((x) => { const d = [5, 9, 7, x, 9].sort((a, b) => a - b); return d[2] === 8; }), 'm1-10-r05': 84 * 5 - 82 * 4,
  'm1-10-r06': (() => { for (let a = 0; a <= 22; a += 0.5) { const b = 22 - a; if (a >= b) continue; const d = [6, 8, a, b].sort((x, y) => x - y); if ((d[1] + d[2]) / 2 === 8.5) return b; } })(),
  'm1-10-r07': (SL10[9] + SL10[10]) / 2, 'm1-10-r08': SL10.filter((x) => x >= 35).length / 20 * 100, 'm1-10-r09': [...SL10].sort((a, b) => b - a)[4],
  'm1-10-r10': 7, 'm1-10-r11': (7 + 3) / 25 * 100, 'm1-10-r12': 40 - (4 + (10 - 4) + 12 + 5),
  'm1-10-r13': 5 * (2 + 5 + 9 + 6 + 3), 'm1-10-r14': (6 + 3) / 25 * 100, 'm1-10-r15': 3 + 6,
  'm1-10-r16': 2 * 30, 'm1-10-r17': (10 + 5) / 25 * 100, 'm1-10-r18': 150 / 5 * 0.3,
  'm1-10-r19': Math.round(50 * 0.18 * 1e9) / 1e9, 'm1-10-r20': Math.round(12 / 0.24), 'm1-10-r21': Math.round(8 / (1 - 0.8) * 0.3 * 1e9) / 1e9,
  'm1-10-r22': 30 * 0.2 + 25 * 0.24, 'm1-10-r23': Math.max(200 * 0.15, 300 * 0.12), 'm1-10-r24': (20 * 0.3 + 30 * 0.2) / 50,
});
// 11단원 예비 문제(rs)
Object.assign(EXP, {
  'm1-11-r07': 40 * 200 / 500, 'm1-11-r09': (720 - 240 - 15 * (240 / 12)) / (240 / 12),
  'm1-11-r10': [2, 3, 3, 4, 4, 4, 5, 6, 50][4], 'm1-11-r11': Math.max(12 / 30, 11 / 25), 'm1-11-r12': (8 * 10 - 38) / 7,
  'm1-11-r13': Math.round(160 * 0.35 * 1e9) / 1e9, 'm1-11-r15': Math.round((250 * 0.24 - 200 * 0.27) * 1e9) / 1e9,
});

// 중2 1단원 유리수와 순환소수 (2026-12-29): 순환소수는 rd(정수, 비순환, 순환마디) 로 값을 다시 만들고, 자릿수는 긴 나눗셈으로 센다
const rd = (I, nr, r) => Number(I) + (Number(nr + r) - Number(nr || 0)) / (Number('9'.repeat(r.length) + '0'.repeat(nr.length)));
const dg = (a, b, n) => { let x = a % b, d = 0; for (let i = 0; i < n; i++) { x *= 10; d = Math.floor(x / b); x %= b; } return d; };
const dsum = (a, b, n) => range(1, n).reduce((s, i) => s + dg(a, b, i), 0);
const fin = (a, b) => { const g = gcd(a, b); let d = b / g; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; };
const minA = (a, b) => range(1, 10000).find((k) => fin(a * k, b));
Object.assign(EXP, {
  'm2-01-03': [2 / 3, 1.25, rd(0, '', '6')].length, 'm2-01-04': 7 / 40, 'm2-01-07': range(1, 11).filter((n) => fin(n, 12)).length,
  'm2-01-09': minA(7, 60), 'm2-01-10': range(10, 99).find((x) => fin(x, 84)), 'm2-01-11': range(1, 100).filter((n) => fin(13 * n, 120)).length,
  'm2-01-12': (() => { const a = range(1, 999).find((a) => fin(a, 150) && a / gcd(a, 150) === 7); return a + 150 / gcd(a, 150); })(),
  'm2-01-17': '142857'.length, 'm2-01-18': dg(2, 7, 20), 'm2-01-20': dsum(3, 7, 50),
  'm2-01-21': rd(0, '', '7'), 'm2-01-23': rd(0, '2', '5'), 'm2-01-24': rd(0, '1', '36'), 'm2-01-25': rd(0, '', '27'), 'm2-01-26': rd(2, '', '3'),
  'm2-01-27': rd(0, '', '5') + rd(0, '', '4'), 'm2-01-28': rd(0, '', '4') / rd(0, '', '6'), 'm2-01-32': rd(0, '1', '6') / rd(0, '0', '1'),
  'm2-01-33': Math.max(...range(10, 99).filter((a) => fin(a, 140) && 140 % a === 0).map((a) => a + 140 / a)), 'm2-01-34': dg(2, 13, 100),
  'm2-01-35': range(1, 9).find((a) => near(rd(0, '', String(a)) - rd(0, '0', String(a)), 0.4)), 'm2-01-37': range(1, 29).filter((n) => fin(n, 30)).length,
  'm2-01-38': rd(1, '2', '4'), 'm2-01-39': range(1, 179).filter((n) => fin(n, 180) && n / gcd(n, 180) === 1).reduce((a, b) => a + b, 0),
  'm2-01-40': range(1, 100).find((n) => dsum(4, 7, n) >= 100), 'm2-01-41': rd(0, '', '36') + rd(0, '1', '2'),
  'm2-01-43': (() => { const x = 0.2 / (rd(0, '', '3') - 0.3); return x * rd(0, '', '3'); })(), 'm2-01-44': dsum(1, 41, 53),
  'm2-01-46': range(10, 99).filter((a) => fin(7 * a, 48) && fin(11 * a, 90)).length,
  'm2-01-r01': [[3, 8], [4, 15], [7, 25], [5, 6], [9, 12]].filter(([a, b]) => !fin(a, b)).length, 'm2-01-r02': String(11 / 16).split('.')[1].length,
  'm2-01-r03': 3 + 8, 'm2-01-r05': range(1, 59).filter((n) => fin(n, 60)).length, 'm2-01-r06': range(1, 9).filter((a) => fin(3, 2 * a)).length,
  'm2-01-r07': minA(11, 150), 'm2-01-r08': range(100, 999).find((a) => fin(a, 210)), 'm2-01-r09': range(1, 9999).find((n) => fin(5 * n, 42) && fin(13 * n, 66)),
  'm2-01-r13': dg(5, 13, 40), 'm2-01-r14': +('2' + '34'.repeat(20))[24], 'm2-01-r15': range(1, 30).reduce((s, i) => s + +'1234'[(i - 1) % 4], 0),
  'm2-01-r16': rd(0, '', '81'), 'm2-01-r18': rd(0, '3', '27'), 'm2-01-r19': rd(1, '', '6') * rd(0, '', '3'), 'm2-01-r20': rd(0, '1', '2') + rd(0, '', '3'),
  'm2-01-r21': Math.max(...range(1, 9).filter((x) => range(1, 9).some((y) => near(rd(0, '', String(x)) * 1.5, rd(0, '', String(y)))))),
  'm2-01-r24': (() => { const v = rd(0, '4', '6'); const b = 15, a = 7; return near(1 / v, b / a) ? a + b : NaN; })(),
});
// 중2 2단원 식의 계산: 단항식은 [계수, x 지수, y 지수], 다항식은 x·y 에 수를 넣어 계수를 다시 구함
const mono = (...ms) => ms.reduce(([c, a, b], [d, e, f]) => [c * d, a + e, b + f], [1, 0, 0]);
const mpow = ([c, a, b], n) => [c ** n, a * n, b * n];
const mdiv = ([c, a, b], [d, e, f]) => [c / d, a - e, b - f];
const msum = (m) => m.reduce((s, v) => s + v, 0);
const lin2 = (f) => [f(1, 0) - f(0, 0), f(0, 1) - f(0, 0), f(0, 0)];   // ax + by + c
const quad = (f) => { const c = f(0), a = (f(1) + f(-1)) / 2 - c, b = (f(1) - f(-1)) / 2; return [a, b, c]; };
Object.assign(EXP, {
  'm2-02-03': 10 - 3, 'm2-02-04': 11 - 3 * 2, 'm2-02-08': 2 * 2 + 3 * 2, 'm2-02-09': Math.log2(4 ** 3), 'm2-02-10': String(2 ** 5 * 5 ** 3).length,
  'm2-02-11': Math.round(Math.log(3 ** 7 / 3) / Math.log(3)), 'm2-02-12': String(BigInt(2) ** 10n * 5n ** 12n).length,
  'm2-02-15': msum(mono(mpow([-3, 2, 1], 2), [2, 1, 3])), 'm2-02-19': msum(mono(mdiv([8, 3, 2], [2, 1, 1]), [3, 0, 1])),
  'm2-02-20': msum(mono(mdiv(mpow([-2, 2, 1], 3), [4, 4, 2]), mpow([1, 1, 1], 2))),
  'm2-02-23': (() => { const q = quad((x) => (x * x - 3 * x + 2) - (2 * x * x + x - 5)); return q[0] + q[2]; })(),
  'm2-02-30': (() => { const x = 2, y = -1; return (x * x * y - 3 * x * y * y) / (x * y); })(),
  'm2-02-31': (() => { const P = (x, y) => (x + y) + (2 * x - 3 * y), R = (x, y) => P(x, y) + 2 * x - 3 * y; const [a, b] = lin2(R); return a - b; })(),
  'm2-02-33': range(1, 20).find((x) => 3 * (x + 1) === 2 * 2 * x), 'm2-02-34': Number((2n ** 20n) % 10n),
  'm2-02-35': msum(mono(mono([2, -1, 1], [3, 2, 1]), [3, 2, 1])), 
  'm2-02-37': (() => { const x = 3, A = x * x - 2 * x, B = 3 * x + 1; return 2 * A - (A - B); })(),
  'm2-02-38': (() => { const a = 2, b = -1; return (-2 * a * a * b) ** 3 * 3 * a * b * b / (-6 * a ** 5 * b ** 3); })(),
  'm2-02-39': (() => { const f = (x) => 2 * x * x - (3 * x - (x * x - (2 * x - 1))); return f(1); })(),
  'm2-02-40': (() => { const x = 1, y = -2; return (6 * x * x * y - 4 * x * y * y) / (2 * x * y) + 2 * (x - 3 * y); })(),
  'm2-02-41': (() => { const a = 3, b = 5; return (2 * a + 3 * b - b) * (4 * a + 2 * a) - (2 * a + 3 * b) * 4 * a; })(),
  'm2-02-43': (() => { const s = String(2n ** 20n * 5n ** 23n); return s.length + [...s].reduce((t, c) => t + +c, 0); })(),
  'm2-02-44': (() => { for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) for (let c = 1; c < 10; c++) { const m = mono(mpow([a, 3, b], 2), [2, c, 1]); if (m[0] === 18 && m[1] === 7 && m[2] === 5) return a + b + c; } })(),
  'm2-02-46': (() => { const a = 1, b = 2, L = 2 * a, W = b, H = 3 * a * b; return 2 * (L * W + W * H + H * L); })(),
  'm2-02-r01': 10 - 2 - 3, 'm2-02-r02': (14 - 2) / 3, 'm2-02-r03': range(1, 20).find((x) => x + 2 * x === 12), 'm2-02-r05': 4 + 6 + 2,
  'm2-02-r06': (() => { const b = 9 / 3; return 12 / b + b; })(), 'm2-02-r07': Math.round(Math.log(9 ** 4) / Math.log(3)), 'm2-02-r08': String(4 ** 5 * 5 ** 8).length,
  'm2-02-r09': Math.round(Math.log(5 ** 12 / 5) / Math.log(5)), 'm2-02-r10': msum(mono(mpow([-1, 2, 1], 3), [4, 1, 2])), 'm2-02-r11': msum(mono([2, 1, 1], mpow([-3, 2, 0], 2))),
  'm2-02-r12': range(1, 20).find((a) => 8 * 3 === 24 && 3 * a + 2 === 11), 'm2-02-r13': msum(mdiv([15, 4, 3], [5, 2, 1])), 'm2-02-r14': (() => { const m = mono(mdiv([4, 3, 0], mpow([2, 1, 0], 2)), [3, 1, 0]); return m[0] + m[1]; })(),
  'm2-02-r15': msum(mdiv([8, 3, 5], [-2, 1, 2])), 'm2-02-r16': msum(lin2((a, b) => (5 * a - 2 * b + 1) - (3 * a + b - 4))),
  'm2-02-r17': msum(quad((x) => (2 * x * x + x - 3) - 2 * (-x * x + 4 * x + 1))), 'm2-02-r18': (() => { const [a, b] = lin2((x, y) => (x - y) / 2 - (2 * x - 3 * y) / 3); return a + b; })(),
  'm2-02-r19': (() => { const q = quad((x) => -x * (2 * x - 5) + 3 * x * (x - 1)); return q[0] + q[1]; })(),
  'm2-02-r20': (() => { const f = (x, y) => (9 * x * x * y - 6 * x * y * y) / (-3 * x * y); const [a, b] = lin2((x, y) => f(x + 1, y + 1) - f(1, 1)); return a + b; })(),
  'm2-02-r21': (() => { const a = 7; return (12 * a ** 3 - 8 * a * a) / (4 * a * a) - 2 * (a - 1); })(), 'm2-02-r22': msum([4 * 3 / 2, 2, 1]),
  'm2-02-r23': (() => { const x = -1, y = 2; return (6 * x * x * y + 3 * x * y * y) / (3 * x * y); })(),
  'm2-02-r24': msum(quad((x) => (3 * x * x + x - 2) - 2 * (x * x - 3 * x + 1))),
});
Object.assign(SPCH, {
  'm2-01-42': `${range(2, 30).filter((n) => fin(1, n)).length}개`,
  'm2-02-42': '8a^3',
  'm2-02-45': (() => { const A = (x, y) => 2 * x - y, B = (x, y) => x + 3 * y, f = (x, y) => 3 * A(x, y) - (2 * B(x, y) - (A(x, y) - B(x, y))); return `${f(1, 0)}x − ${-f(0, 1)}y`; })(),
});
EXP['m2-02-28'] = (() => { const f = (x, y) => (8 * x * x * y - 4 * x * y * y) / (-2 * x * y) - (3 * x * x - 6 * x * y) / (3 * x); const [a, b] = lin2((x, y) => f(x + 1, y + 1) - f(1, 1)); return a + b; })();
EXP['m2-01-36'] = (() => { const top = Math.round(rd(0, '', '57') * 33), bot = 15; return near(rd(0, '4', '6'), 7 / bot) && near(rd(0, '', '57'), top / 33) ? top / bot : NaN; })();
EXP['m2-01-19'] = +('4' + '27'.repeat(20))[29];
EXP['m2-02-36'] = (() => { const A = (x, y) => (4 * x ** 3 * y - 6 * x * x * y * y) / (-2 * x * y); const a = A(1, 0.000001), b = (A(1, 1) - A(1, 0.000001)) / (1 - 0.000001); return Math.round((a + b) * 1e4) / 1e4; })();
EXP['m2-02-27'] = (() => { const f = (x, y) => -3 * x * (x - 2 * y) + 2 * x * (4 * x + y); return f(1, 0) + (f(1, 1) - f(1, 0)); })();

// 중2 3단원 일차부등식 (2026-12-30): 정수는 직접 넣어 세고, 경계값은 잘게 나눈 수를 넣어 찾는다
const Z = (lo, hi, f) => range(lo, hi).filter(f);
const minZ = (f) => Z(-1000, 100000, f)[0], maxZ = (f) => Z(-100000, 1000, f).pop();
const sup = (f, lo = -100, hi = 100, st = 0.0005) => { let b = NaN; for (let x = lo; x <= hi; x += st) if (f(x)) b = x; return Math.round(b * 1000) / 1000; };
const inf = (f, lo = -100, hi = 100, st = 0.0005) => { for (let x = lo; x <= hi; x += st) if (f(x)) return Math.round(x * 1000) / 1000; return NaN; };
// 「해가 x < k」 같은 조건은 해 집합이 같은지 정수·반정수로 비교
const same = (f, g) => range(-400, 400).every((i) => f(i / 4) === g(i / 4));
Object.assign(EXP, {
  'm2-03-04': Z(-3, 3, (x) => 3 - 2 * x >= x).length, 'm2-03-07': (() => { const v = [-1 + 1e-9, 3].map((x) => 2 * x - 1); return Math.round(v[0]) + v[1]; })(),
  'm2-03-08': new Set(Z(-20, 20, (k) => range(-2000, 3999).some((i) => 3 - 2 * (i / 1000) === k))).size,
  'm2-03-09': minZ((x) => 3 * x - 5 > 7), 'm2-03-11': Z(1, 100, (x) => 2 * x + 7 >= 5 * x - 8).length,
  'm2-03-13': maxZ((x) => 3 * (x - 2) < x + 4), 'm2-03-14': minZ((x) => (x - 1) / 2 - (x + 2) / 3 >= 1 - 1e-9), 'm2-03-15': minZ((x) => 0.3 * x - 1.2 < 0.5 * x + 0.4),
  'm2-03-16': maxZ((x) => x > 0 && 0.2 * (x - 3) >= x / 4 - 1 - 1e-9),
  'm2-03-17': range(-20, 20).find((a) => a && same((x) => a * x - 3 > 5, (x) => x < -2)), 'm2-03-18': range(-20, 20).find((a) => same((x) => 2 * x - a <= 3, (x) => x <= 4)),
  'm2-03-19': range(-20, 20).find((a) => same((x) => 2 * x + 3 > 7, (x) => x - a > 1)), 'm2-03-20': range(-20, 20).find((a) => same((x) => (3 * x - 1) / 4 - (x - a) / 2 < 1 - 1e-9, (x) => x < 3)),
  'm2-03-22': Z(1, 100, (x) => 4 * x - 3 <= 2 * x + 9).reduce((t, v) => t + v, 0), 'm2-03-23': (() => { const a = -1.7; return maxZ((x) => a * x + 2 * a > 0); })(),
  'm2-03-24': maxZ((a) => a < 100 && Z(1, 200, (x) => 3 * x - a <= 2).length === 0),
  'm2-03-25': minZ((x) => x > 0 && 3 * x + 3 > 45), 'm2-03-26': maxZ((x) => x >= 0 && x <= 15 && 800 * (15 - x) + 1200 * x <= 14000),
  'm2-03-27': minZ((x) => x > 0 && 20000 + 4000 * x > 35000 + 1500 * x), 'm2-03-28': minZ((x) => x > 0 && 1600 * x + 2400 < 2000 * x),
  'm2-03-29': sup((x) => x / 3 + x / 6 <= 2 + 1e-9, 0, 10), 'm2-03-30': (() => { const g = (x) => x / 2 + 1 / 6 - 1; return -g(0) / (g(1) - g(0)); })(),   // 일차식 경계: g(x) = 0 의 근
  'm2-03-31': minZ((x) => x >= 0 && 24 / (300 + x) * 100 <= 5 + 1e-9), 'm2-03-32': minZ((x) => x > 0 && x < 20 && 3000 * x > 3000 * 20 * 0.8),
  'm2-03-33': maxZ((a) => a < 50 && a !== 2 && same((x) => (a - 2) * x > a - 2, (x) => x < 1)),
  'm2-03-34': Z(-50, 50, (a) => Z(1, 200, (x) => 2 * x - 5 <= a).length === 4).length, 'm2-03-35': minZ((x) => x > 0 && 0.8 * x - 10000 >= 1200 - 1e-6),
  'm2-03-36': inf((t) => 2 + 4 * t - 12 * t <= 1 + 1e-9, 0, 1, 1 / 4800) * 60, 'm2-03-37': Z(1, 100, (x) => (2 * x + 1) / 3 - 0.5 * x >= (x - 4) / 2 - 1e-9).length,
  'm2-03-38': maxZ((x) => 0.4 * (x - 2) - 1 / 5 >= (x + 1) / 2 - 1e-9), 'm2-03-39': range(-30, 30).find((a) => maxZ((x) => 3 * x + a >= 5 * x - 1) === 4 && sup((x) => 3 * x + a >= 5 * x - 1 - 1e-9, -50, 50) === 4),
  'm2-03-40': maxZ((x) => x >= 0 && 60 + 25 * x <= 500), 'm2-03-41': maxZ((x) => x >= 0 && x < 5000 && 20 + 0.04 * x >= 0.06 * (200 + x) - 1e-9),
  'm2-03-43': (() => { const ok = (a) => Z(1, 200, (x) => 3 * x - 2 * a <= x + 1 + 1e-9).length === 2; return inf(ok, 0, 5, 0.01) + sup(ok, 0, 5, 0.01) + 0.01; })(),
  'm2-03-44': minZ((x) => x >= 0 && 8000 + 4500 * x > 30000),
  'm2-03-46': Math.min(...range(-20, 20).flatMap((a) => range(-20, 20).filter((b) => range(-400, 400).every((i) => !(a * (i / 4) + 3 > 2 * (i / 4) + b))).map((b) => a + b))),
  'm2-03-r01': Z(-2, 2, (x) => 3 - x >= 2 * x).length, 'm2-03-r02': Z(1, 100, (x) => 2 * x + 5 < 17).length, 'm2-03-r03': minZ((x) => x > 2 && 3 * x <= 4 * (x - 2)),
  'm2-03-r05': (() => { const v = [1, 4].map((x) => -3 * x + 2); return v[0] + v[1]; })(), 'm2-03-r06': (() => { const v = range(2000, 5000).map((i) => 4 - 3 * i / 1000); return Math.max(...v) + Math.min(...v); })(),
  'm2-03-r07': maxZ((x) => 4 * x - 9 <= x + 3), 'm2-03-r08': Z(1, 100, (x) => 7 - 3 * x > x - 5).length, 'm2-03-r09': range(-20, 20).find((a) => same((x) => 5 * x - 2 >= 3 * x + 6, (x) => x - 1 >= a)),
  'm2-03-r10': maxZ((x) => 2 * (x + 3) - 5 > 3 * (x - 1)), 'm2-03-r11': maxZ((x) => x / 2 - 1 <= (x + 4) / 5 + 1e-9), 'm2-03-r12': minZ((x) => 0.5 * x - 0.2 > 0.3 * (x + 2) + 1e-9),
  'm2-03-r13': range(-20, 20).find((a) => a && same((x) => a * x + 4 < 10, (x) => x > -3)), 'm2-03-r14': range(-20, 20).find((a) => same((x) => 3 * x - 2 >= a, (x) => x >= 2)),
  'm2-03-r15': maxZ((a) => a < 50 && a !== -1 && same((x) => (a + 1) * x > a + 1, (x) => x < 1)),
  'm2-03-r16': Z(1, 100, (x) => 3 * x - 7 < 8).reduce((t, v) => t + v, 0), 'm2-03-r17': range(-20, 20).find((a) => Z(1, 200, (x) => x - a <= 1).length === 3),
  'm2-03-r18': (() => { const a = -2.3; return minZ((x) => 2 * a * x - 6 * a < 0); })(), 'm2-03-r19': maxZ((x) => x >= 0 && x <= 20 && 700 * x + 400 * (20 - x) <= 11000),
  'm2-03-r20': minZ((x) => x >= 0 && 45 + x <= 3 * (13 + x)), 'm2-03-r21': minZ((x) => x > 0 && 22000 + 40 * x < 10000 + 100 * x),
  'm2-03-r22': sup((x) => x / 2 + x / 3 <= 3 + 1e-9, 0, 10, 1 / 5000), 'm2-03-r23': minZ((x) => x >= 0 && x < 200 && 24 / (200 - x) >= 0.15 - 1e-9), 'm2-03-r24': minZ((x) => x > 0 && 140 * x >= 2100),
});
// 중2 4단원 연립일차방정식: {ax + by = c, dx + ey = f} 를 크라메르 공식으로 풀고, 자연수 해는 직접 센다
const sol2 = (a, b, c, d, e, f) => { const D = a * e - b * d; return [(c * e - b * f) / D, (a * f - c * d) / D]; };
const npairs = (f, n = 100) => range(1, n).flatMap((x) => range(1, n).filter((y) => f(x, y)).map((y) => [x, y]));
Object.assign(EXP, {
  'm2-04-02': npairs((x, y) => x + 2 * y === 9).length, 'm2-04-03': 2 * 3 - 1, 'm2-04-04': npairs((x, y) => 3 * x + 4 * y === 31).length,
  'm2-04-06': (() => { const y = 4 - 3; return (2 * 3 - 5) / y; })(), 'm2-04-07': (() => { const [a, b] = sol2(2, 1, 7, 1, 2, 8); return a + b; })(),
  'm2-04-08': (() => { const [[x, y]] = npairs((x, y) => x + 2 * y === 8 && 3 * x - y === 3); return x * y; })(),
  'm2-04-09': (() => { const [x, y] = sol2(2, 1, 7, 1, -1, 2); return x + y; })(), 'm2-04-11': (() => { const [x, y] = sol2(3, 2, 1, 2, -3, 18); return x - y; })(),
  'm2-04-12': (() => { const [x, y] = sol2(4, -3, 10, 6, -5, 14); return x * y; })(), 'm2-04-13': (() => { const [x, y] = sol2(-2, 1, -1, 3, 1, 9); return x + y; })(),
  'm2-04-14': (() => { const [x, y] = sol2(1, -3, 2, 2, -5, 7); return x - y; })(), 'm2-04-15': (() => { const [x, y] = sol2(1, 1, 4, -2, 1, -5); return 2 * x + y; })(),
  'm2-04-16': (() => { const [x, y] = sol2(2, 1, 3, 5, 3, 4); return x + y; })(), 'm2-04-17': (() => { const [x, y] = sol2(2, 1, 5, 1, -3, -1); return x * y; })(),
  'm2-04-18': (() => { const [x, y] = sol2(1 / 2, 1 / 3, 2, 1 / 4, -1 / 6, 0); return x + y; })(), 'm2-04-19': (() => { const [x, y] = sol2(0.3, -0.2, 0.5, 0.1, 0.4, 1.1); return 2 * x - y; })(),
  'm2-04-20': (() => { const [x, y] = sol2(2, 1, 4, 1, -1, -1); return x + y; })(),
  'm2-04-22': range(-20, 20).find((a) => a * -1 - (-2) * 2 === 0 && 3 * a !== 5 * 2), 'm2-04-23': (() => { const a = 6 / 2, b = 4 * 2; return 1 * 6 - a * 2 === 0 ? a + b : NaN; })(),
  'm2-04-24': (() => { const [x, y] = sol2(1, 1, 5, 2, -1, 4); return (1 + y) / x + (7 - x) / y; })(),
  'm2-04-25': sol2(1, 1, 30, 1, -1, 8)[0], 'm2-04-26': sol2(1, 1, 20, 2, 4, 56)[1], 'm2-04-27': sol2(1, 1, 52, 1, -2, 10)[1],
  'm2-04-28': (() => { const [[t, u]] = npairs((t, u) => t + u === 11 && 10 * u + t - (10 * t + u) === 27, 9); return 10 * t + u; })(),
  'm2-04-29': sol2(1, 1, 3, 1 / 4, 1 / 8, 1 / 2)[0], 'm2-04-30': sol2(1, 1, 500, 0.05, 0.1, 40)[0], 'm2-04-31': sol2(6, 6, 1200, 30, -30, 1200)[0],
  'm2-04-32': 1 / sol2(4, 6, 1, 2, 9, 1)[0], 'm2-04-33': (() => { const b = (8 - 2) / 3, a = (1 + 2) / 3; return a + b; })(),
  'm2-04-34': (() => { const [x, y] = sol2(1 / 3, -1 / 2, 1 - 1 / 3 - 1, 0.2, 0.3, 2.2); return Math.round((x + y) * 1e9) / 1e9; })(),
  'm2-04-35': (() => { const [x, y] = sol2(3, -1, 6, 3, -2, 0); return (20 - 2 * y) / x; })(), 'm2-04-36': (() => { const [m] = sol2(1, 1, 1000, 0.04, -0.02, 13); return Math.round(m * 1.04); })(),
  'm2-04-37': sol2(1, -50, -800, 1, -85, -1500)[0],
  'm2-04-38': (() => { const [x, y] = sol2(5, 3, 1, 3, 2, 0); return x - y; })(), 'm2-04-39': (() => { const a = 2 * 2, b = 4 * 2; return a * b; })(),
  'm2-04-40': sol2(1, 1, 12, 5000, 3000, 46000)[1], 'm2-04-41': sol2(3, -3, 24, 2, 2, 24)[0],
  'm2-04-43': (() => { for (let x = -20; x <= 20; x++) for (let y = -20; y <= 20; y++) if ((x + y) / 3 === (x - y) / 2 && (x - y) / 2 === (x + 1) / 3) return x * y; })(),
  'm2-04-44': range(1, 10).filter((a) => { const [x, y] = sol2(1, 1, a, 2, -1, 5); return Number.isInteger(x) && Number.isInteger(y) && x > 0 && y > 0; }).length,
  'm2-04-46': sol2(1, 1, 9, 9, -9, 9)[0],
  'm2-04-r01': npairs((x, y) => 2 * x + y === 10).length, 'm2-04-r02': (5 + 4) / 3 + (3 - 5) / 2, 'm2-04-r03': npairs((x, y) => 5 * x + 3 * y === 40).length,
  'm2-04-r05': ((8 - 6) / 1) * ((5 + 1) / 3), 'm2-04-r06': (() => { const [x, y] = sol2(1, 2, 8, 1, -1, 2); return (6 + y) / x; })(),
  'm2-04-r07': (() => { const [x, y] = sol2(1, 3, 5, 1, -1, 1); return x * y; })(), 'm2-04-r08': (() => { const [x, y] = sol2(2, 5, -1, 3, -2, 8); return x + y; })(),
  'm2-04-r09': (() => { const [x, y] = sol2(7, 4, 2, 5, 3, 1); return x - y; })(), 'm2-04-r10': (() => { const [x, y] = sol2(-1, 1, 3, 2, 1, 9); return x + y; })(),
  'm2-04-r11': (() => { const [x, y] = sol2(1, -2, -1, 3, -4, 1); return x * y; })(), 'm2-04-r12': (() => { const [x, y] = sol2(3, -1, 2, 2, 3, 16); return x * x + y * y; })(),
  'm2-04-r13': (() => { const [x, y] = sol2(3, 1, 8, 2, -1, 2); return x + y; })(), 'm2-04-r14': (() => { const [x, y] = sol2(1 / 3, 1 / 2, 2, 1 / 2, -1 / 4, 1); return Math.round(x * y * 1e9) / 1e9; })(),
  'm2-04-r15': (() => { const [x, y] = sol2(3, -1, 5, 1, 2, 4); return x + y; })(), 'm2-04-r17': 6 + 6 / 3,
  'm2-04-r18': (() => { const [x, y] = sol2(1, 1, 5, 2, -1, 4); return (3 * x - 2 * y) + (5 - y) / x; })(),
  'm2-04-r19': sol2(1, 1, 40, 1, -3, -4)[0], 'm2-04-r20': sol2(1, 1, 10, 500, 800, 6800)[1],
  'm2-04-r21': (() => { const [[t, u]] = npairs((t, u) => t === 2 * u && 10 * t + u - (10 * u + t) === 36, 9); return 10 * t + u; })(),
  'm2-04-r22': sol2(1, 1, 400, 0.03, 0.08, 20)[1], 'm2-04-r23': sol2(1, 1, 11, 1 / 2, 1 / 3, 5)[0], 'm2-04-r24': Math.round(1 / sol2(3, 8, 1, 6, 4, 1)[1]),
});
Object.assign(SPCH, {
  'm2-03-45': `${inf((x) => x / 15 + (20 - x) / 5 <= 2 + 1e-9, 0, 20, 0.001)}km`,
  'm2-04-42': `${npairs((x, y) => 2 * x + 3 * y === 24).length}개`,
  'm2-04-45': `${Math.round(sol2(3, 2, 8100, 2, 3, 8400).reduce((a, b) => a + b))}원`,
});
// 중2 5·6단원(2026-12-30): 직선은 두 점·기울기로 다시 세우고, 각은 삼각형 내각의 합으로 다시 계산
const slope = (x1, y1, x2, y2) => (y2 - y1) / (x2 - x1);
const meet = (a1, b1, a2, b2) => { const x = (b2 - b1) / (a1 - a2); return [x, a1 * x + b1]; };   // y = a1x + b1 과 y = a2x + b2 의 교점
const xint = (a, b) => -b / a;
const base = (top) => (180 - top) / 2, bic = (A) => 90 + A / 2;
Object.assign(EXP, {
  'm2-05-02': (3 * 2 - 2) + (3 * -1 - 2), 'm2-05-03': (() => { const a = (7 - 1) / 2; return a * -3 + 1; })(), 'm2-05-04': 17 % 5 + 23 % 5 + 30 % 5,
  'm2-05-06': 2 * 4 - 3, 'm2-05-07': -4 - 2, 'm2-05-08': (4 - (3 - 5)) / 2,
  'm2-05-09': xint(2, -6) + -6, 'm2-05-11': Math.abs(xint(3, 6)) * 6 / 2, 'm2-05-12': -4 / 2,
  'm2-05-13': slope(1, 2, 3, 8), 'm2-05-14': -2 * 3, 'm2-05-15': 7 + slope(-1, 3, 1, 7) * 3, 'm2-05-16': 0 - (-3) * 2,
  'm2-05-19': 4 + 1, 'm2-05-20': -3 + -2,
  'm2-05-21': (5 + 3) / 2, 'm2-05-22': 1 - (-1 / 2) * 4, 'm2-05-23': (() => { const a = slope(2, 1, 4, 7); return a + (1 - a * 2); })(),
  'm2-05-24': (() => { const a = slope(3, 0, 0, -6); return a * 5 - 6; })(),
  'm2-05-25': 30 / 0.5, 'm2-05-26': Math.round((20 - 8) / (0.6 / 100)), 'm2-05-27': (120 - 50) / 5, 'm2-05-28': 20 / (8 / 2),
  'm2-05-29': 2 + 4, 'm2-05-31': (() => { const [x, y] = meet(-1, 5, 2, -1); return x * y; })(),
  'm2-05-32': (() => { const [x] = meet(2, 1, -1, 4); return (4 - 1) * x / 2; })(),
  'm2-05-34': [1, 2, 3, 4].find((q) => !range(-50, 50).some((x) => { const y = -1 * x - 1, s = [x > 0 && y > 0, x < 0 && y > 0, x < 0 && y < 0, x > 0 && y < 0]; return s[q - 1]; })),
  'm2-05-33': 1 + slope(-2, 1, 3, 11) * 3, 'm2-05-35': (() => { const a = slope(-1, 5, 2, -1); return 2 - a * 3; })(),
  'm2-05-36': (40 - 12) * 15, 'm2-05-37': (() => { const [x, y] = sol2(1, 1, 4, 1, -1, 2); return (7 - y) / x; })(),
  'm2-05-38': (() => { const a = slope(-2, 7, 1, 1); return xint(a, 1 - a); })(), 'm2-05-39': xint(-2, 8) * 8 / 2, 'm2-05-40': (100 - 20) / 8,
  'm2-05-41': sol2(2, -1, 1, 1, 1, 5)[0],
  'm2-05-43': (() => { const a = slope(1, 3, 3, -1), b = 3 - a; return a * 5 + b; })(), 'm2-05-44': (30 - 6) / 1.5,
  'm2-05-46': (() => { const [, y] = meet(-1, 6, 2, 0); return xint(-1, 6) * y / 2; })(),
  'm2-05-r01': (-2 * 3 + 5) - (-2 * -2 + 5), 'm2-05-r02': (() => { const a = 12 - 9; return -4 - a; })(), 'm2-05-r03': [12, 7].map((n) => range(1, n).filter((d) => n % d === 0).length).reduce((a, b) => a - b),
  'm2-05-r05': 4 - 1, 'm2-05-r06': 3 - 2 * 4, 'm2-05-r07': xint(-3, 9) * 9, 'm2-05-r08': xint(1 / 2, -2) * 2 / 2,
  'm2-05-r09': (() => { const b = 6; return b / 2 + b; })(), 'm2-05-r10': slope(-2, 5, 2, -3), 'm2-05-r11': 3 * (3 - -1), 'm2-05-r12': 3 * 2,
  'm2-05-r14': (-5 - 1) / 2, 'm2-05-r15': -2 + (0 + 2 * xint(1, -4)), 'm2-05-r16': 2 - 4 * -1,
  'm2-05-r17': (() => { const a = slope(-1, -1, 2, 5); return xint(a, 5 - 2 * a); })(), 'm2-05-r18': 0 - 2 * -4,
  'm2-05-r19': (30 - 20) / 0.4, 'm2-05-r20': (7000 - 3000) / 800, 'm2-05-r21': 1200 / (60 - 40),
  'm2-05-r22': 6 / 3 + 6 / 2, 'm2-05-r23': -3, 'm2-05-r24': (() => { const [x, y] = meet(1, 1, -2, 7); return y - 3 * x; })(),
  'm2-06-01': base(40), 'm2-06-02': 180 - 2 * 65, 'm2-06-03': 10 / 2, 'm2-06-04': 180 - base(36) / 2 - base(36),
  'm2-06-06': 7, 'm2-06-07': 180 - 2 * 65, 'm2-06-08': range(1, 179).find((x) => x + 2 * x + 2 * x === 180),
  'm2-06-11': 4, 'm2-06-12': 4 + 6, 'm2-06-13': 5 + 5, 'm2-06-15': 12 / 2, 'm2-06-16': 90 - 25 - 30,
  'm2-06-18': bic(70), 'm2-06-19': 90 - 28 - 32, 'm2-06-20': (6 * 8 / 2) / ((6 + 8 + 10) / 2),
  'm2-06-21': 180 - 110, 'm2-06-22': 2 * (7 + 10), 'm2-06-23': 14 / 2 + 10 / 2, 'm2-06-24': 9 - 6,
  'm2-06-26': (() => { const x = range(-20, 20).find((x) => 2 * x + 1 === 3 * x - 4); return x + 8; })(), 'm2-06-27': (() => { const x = range(-20, 20).find((x) => 3 * x - 2 === x + 6); return x * 5; })(),
  'm2-06-28': 60 / 4, 'm2-06-30': 2 * 5, 'm2-06-31': (180 - 120) / 2,
  'm2-06-33': (180 - (180 - base(44))) / 2, 'm2-06-34': 2 * 64, 'm2-06-35': 3 * 30 / 2, 'm2-06-36': 180 * 3 / 5,
  'm2-06-37': (() => { const e = (180 - (90 - 60)) / 2; return 180 - 2 * (90 - e); })(),
  'm2-06-38': (180 - 2 * 35) - 35, 'm2-06-39': 40 + (90 - 20 - 40), 'm2-06-40': 9 + 7, 'm2-06-41': 8 + 8 - 12,
  'm2-06-43': 32 + 32, 'm2-06-44': (116 - 90) * 2, 'm2-06-46': 12 + 18 - 22,
  'm2-06-r01': base(52), 'm2-06-r02': 180 - 2 * (180 - 110), 'm2-06-r03': base(40) - (180 - 2 * base(40)),
  'm2-06-r05': (() => { const x = range(-20, 20).find((x) => 3 * x - 1 === x + 7); return 3 * x - 1; })(), 'm2-06-r06': 6, 'm2-06-r08': 6, 'm2-06-r09': 4,
  'm2-06-r10': 2 * 6, 'm2-06-r11': 90 - 35 - 20, 'm2-06-r12': 140 / 2, 'm2-06-r13': (130 - 90) * 2, 'm2-06-r14': 90 - 25 - 35,
  'm2-06-r15': (8 + 10 - 6) / 2, 'm2-06-r16': 3 * (180 / 4), 'm2-06-r17': 30 / 2 - 6, 'm2-06-r18': 8 - 5,
  'm2-06-r20': (() => { const x = range(0, 90).find((x) => 2 * x + 10 === 3 * x - 20); return 180 - (2 * x + 10); })(),
  'm2-06-r21': 2 * 20, 'm2-06-r22': 6 * 4, 'm2-06-r23': 180 - (180 - 2 * 55), 'm2-06-r24': 90 - 25,
});
Object.assign(SPCH, { 'm2-06-42': `${10 * 3 / 2}cm²` });
Object.assign(EXP, {   // 2026-12-30 보충
  'm2-03-49': range(-10, 10).find((a) => a < 0 && -8 / a === 4),
  'm2-05-47': slope(0, -1, 2, 3), 'm2-05-48': xint(-0.5, 2) + 2, 'm2-05-49': slope(-3, 0, 0, 2) * 2, 'm2-05-50': 1 - slope(0, 3, 1, 1) * 3,
  'm2-05-51': (() => { const a = slope(0, 20, 20, 120); return (100 - 20) / a; })(), 'm2-05-52': 24 + slope(0, 24, 30, 0) * 10,
  'm2-05-54': 3 * (4 / 2), 'm2-05-55': range(-10, 10).find((a) => a * -1 - 1 * 3 === 0),
  'm2-06-47': 180 - 70, 'm2-06-48': (() => { const x = range(-20, 20).find((x) => 3 * x - 1 === x + 7); return 3 * x - 1; })(), 'm2-06-50': range(-20, 20).find((x) => 2 * x + 1 === 3 * x - 2),
});
Object.assign(EXP, { 'm1-06-56': (() => { const a = 180 - 72, f = 180 - a; return f; })() });   // 2026-12-30 중1 보충
Object.assign(EXP, {   // 2026-12-30 중2 7단원 도형의 닮음
  'm2-07-02': 6 * 3 / 2, 'm2-07-03': 180 - 50 - 70, 'm2-07-04': 30 * 12 / 8, 'm2-07-05': 12 * 9 / 4, 'm2-07-07': 128 * (5 / 4) ** 3, 'm2-07-08': 6 * Math.sqrt(16 / 9),
  'm2-07-10': 6 * 12 / 4, 'm2-07-11': 10 * 4 / 8, 'm2-07-12': Math.sqrt(4 * 9), 'm2-07-13': 6 / 0.8, 'm2-07-14': Math.sqrt(3 * 12), 'm2-07-15': 4 * 50000 / 100000, 'm2-07-16': 6 * 8 / 10,
  'm2-07-17': 6 * 2 / 4, 'm2-07-18': 12 * 3 / 9, 'm2-07-19': 6 * 5 / 2, 'm2-07-20': 5 * 6 / (6 + 4), 'm2-07-21': 6 * 6 / 4, 'm2-07-22': 12 * 1 / 3 + 6 * 2 / 3, 'm2-07-23': 3 * 10 / 5, 'm2-07-24': 10 * 2 / 3 + 4 * 1 / 3,
  'm2-07-25': 14 / 2, 'm2-07-26': 65, 'm2-07-27': 10 + 8, 'm2-07-28': 2 * 5, 'm2-07-29': 12 * 2 / 3, 'm2-07-30': 3 * 3, 'm2-07-31': 36 / 3, 'm2-07-32': 48 / 6,
  'm2-07-33': 135 * 8 / 27, 'm2-07-34': 15 - 15 * 6 / 10, 'm2-07-35': 27 / 3 * 2 / 3, 'm2-07-36': 1.5 * 16 / 2, 'm2-07-37': 2 * 12 * 8 / (8 + 12),
  'm2-07-38': 6 * 6 / 4 - 4, 'm2-07-39': (6 + 8 + 10) / 2, 'm2-07-40': 27 * 2 / 3, 'm2-07-41': 40 * (3 / 2) ** 3, 'm2-07-43': 24 * 10 / 16, 'm2-07-44': (() => { const BC = 15 ** 2 / 9; return Math.sqrt((BC - 9) * BC); })(), 'm2-07-46': 15 * 2 / 3 + 6 * 1 / 3,
  'm2-07-r01': 20 * 3 / 5, 'm2-07-r02': 8 * 36 / 24, 'm2-07-r03': 360 - 80 - 110 - 90, 'm2-07-r04': 64 * 9 / 16, 'm2-07-r05': 16 * 125 / 8, 'm2-07-r06': 54 * 8 / 27,
  'm2-07-r08': 9 / 2, 'm2-07-r09': 3 + 36 / 3, 'm2-07-r10': 1.6 * 25 / 2, 'm2-07-r11': Math.sqrt(16 * 25), 'm2-07-r12': 8 * 25000 ** 2 / 1e10,
  'm2-07-r13': 8 * 3 / 6, 'm2-07-r14': 6 * 10 / 4, 'm2-07-r15': 7 * 8 / 14, 'm2-07-r16': 6 * 6 / 4, 'm2-07-r17': (5 + 11) / 2, 'm2-07-r18': 18 * 3 / 4 + 6 / 4,
  'm2-07-r19': 18, 'm2-07-r20': 24, 'm2-07-r21': 32, 'm2-07-r22': 5, 'm2-07-r23': 60 / 6, 'm2-07-r24': 90 / 9,
});
const hyp = (a, b) => Math.sqrt(a * a + b * b), leg = (c, a) => Math.sqrt(c * c - a * a), isPrime = (n) => n > 1 && range(2, n - 1).every((d) => n % d), fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const dice = (f) => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (f(a, b)) c++; return c; };
Object.assign(EXP, {   // 2026-12-30 중2 8단원 피타고라스 정리 (hyp: 빗변, leg: 나머지 변)
  'm2-08-01': hyp(6, 8), 'm2-08-02': leg(13, 5), 'm2-08-03': hyp(8, 15), 'm2-08-04': leg(25, 7), 'm2-08-05': 4 + 9, 'm2-08-06': (() => { const k = range(1, 20).find((k) => 25 * k * k === 400); return 3 * k * 4 * k / 2; })(),
  'm2-08-07': Math.sqrt(400 - 144) - leg(13, 12), 'm2-08-08': 9 + 16, 'm2-08-09': 50 - 18, 'm2-08-10': 49 - 4 * 6, 'm2-08-11': 25 + 144, 'm2-08-12': hyp(6, 8) ** 2 - 4 * 24,
  'm2-08-14': hyp(9, 12), 'm2-08-15': leg(17, 15), 'm2-08-16': (36 + 64) + (64 - 36), 'm2-08-19': range(13, 16).filter((x) => x * x > 169 && x < 17).length,
  'm2-08-20': hyp(12, 5), 'm2-08-21': 8 * leg(10, 8), 'm2-08-22': 10 * leg(13, 5) / 2, 'm2-08-23': 15 * 20 / hyp(15, 20), 'm2-08-24': leg(13, 11 - 6), 'm2-08-25': 36 - 9,
  'm2-08-26': hyp(3, 4), 'm2-08-27': hyp(12, 5), 'm2-08-28': hyp(hyp(3, 4), 12), 'm2-08-29': Math.min(7 ** 2 + 64, 12 ** 2 + 9, 11 ** 2 + 16), 'm2-08-30': hyp(2 * 4, 6),
  'm2-08-31': (23 ** 2 - 17 ** 2) / 2 / 2, 'm2-08-32': hyp(5, 12), 'm2-08-33': 6 + 8 + hyp(6, 8), 'm2-08-34': range(1, 50).find((n) => n * n + (n + 7) ** 2 === (n + 8) ** 2),
  'm2-08-35': leg(10, 6), 'm2-08-36': Math.max(...range(8, 13).filter((x) => x * x < 100)), 'm2-08-37': 4 * 3,
  'm2-08-38': 12 * leg(10, 6) / 2, 'm2-08-39': 7 * 24 / 2, 'm2-08-40': hyp(8, 15), 'm2-08-41': (17 ** 2 - 169) / 2,
  'm2-08-43': (() => { const BC = leg(10, 6); return BC * 6 / 16; })(), 'm2-08-44': hyp(8, 6) / 2, 'm2-08-46': Math.sqrt(288 / 2),
  'm2-08-r01': hyp(9, 12), 'm2-08-r02': leg(26, 10), 'm2-08-r03': 16 + 25, 'm2-08-r04': (() => { const x = range(1, 15).find((x) => x * x + (x + 3) ** 2 === 225); return x * (x + 3) / 2; })(),
  'm2-08-r05': Math.sqrt(36 + 64), 'm2-08-r06': 23 ** 2 - 4 * 60, 'm2-08-r07': (12 - 5) ** 2, 'm2-08-r09': hyp(12, 16), 'm2-08-r10': leg(41, 40),
  'm2-08-r13': range(16, 22).filter((x) => x * x > 289 && x < 23).length, 'm2-08-r14': hyp(8, 15), 'm2-08-r15': 16 * leg(17, 8) / 2, 'm2-08-r16': 4 * hyp(6, 8),
  'm2-08-r17': 9 * 12 / hyp(9, 12), 'm2-08-r18': leg(13, (14 - 4) / 2), 'm2-08-r19': hyp(5, 12), 'm2-08-r20': hyp(6, 8), 'm2-08-r21': Math.sqrt(4 + 9 + 36),
  'm2-08-r22': hyp(12, 5), 'm2-08-r23': 2 + leg(5, 3), 'm2-08-r24': range(1, 25).find((x) => x * x + (x + 17) ** 2 === 625),
});
Object.assign(EXP, {   // 2026-12-30 중2 9단원 경우의 수와 확률 (dice: 두 주사위 순서쌍 중 조건을 만족하는 개수)
  'm2-09-01': [1, 2, 3, 4, 5, 6].filter(isPrime).length, 'm2-09-02': 4, 'm2-09-03': dice((a, b) => a + b === 7),
  'm2-09-04': range(0, 5).filter((h) => { const r = 500 - 100 * h; return r >= 0 && r % 50 === 0 && r / 50 <= 4; }).length,
  'm2-09-05': 7, 'm2-09-06': range(1, 20).filter((n) => n % 4 === 0 || n % 7 === 0).length, 'm2-09-07': dice((a, b) => a + b === 4 || a + b === 10), 'm2-09-08': range(1, 30).filter((n) => n % 3 === 0 || n % 5 === 0).length,
  'm2-09-09': 12, 'm2-09-10': 12, 'm2-09-11': 12, 'm2-09-12': 8, 'm2-09-13': fact(4), 'm2-09-14': 5 * 4 * 3, 'm2-09-15': fact(4), 'm2-09-16': fact(4) * 2,
  'm2-09-17': 4 * 3, 'm2-09-18': 3 * 3, 'm2-09-19': 6 * 5, 'm2-09-20': 15, 'm2-09-21': 7 * 6 / 2, 'm2-09-22': 6 * 5 * 4 / 6,
  'm2-09-23': 4 / 6, 'm2-09-24': 3 / 8, 'm2-09-25': dice((a, b) => a + b === 5) / 36, 'm2-09-26': 2 / 6, 'm2-09-28': 0.7, 'm2-09-29': 1 - 1 / 8, 'm2-09-30': 1 - 3 / 10,
  'm2-09-31': 1 / 2 * 3 / 6, 'm2-09-32': range(1, 10).filter((n) => n % 3 === 0 || n % 5 === 0).length / 10, 'm2-09-33': (4 / 6) ** 2, 'm2-09-34': 4 / 6 * 3 / 5, 'm2-09-35': 1 - 1 / 3 * 1 / 4,
  'm2-09-36': 2 * fact(3), 'm2-09-37': range(10, 99).filter((n) => { const t = Math.floor(n / 10), o = n % 10; return t !== o && t <= 4 && o <= 4 && o % 2 === 0; }).length, 'm2-09-38': dice((a, b) => Math.abs(a - b) === 2) / 36,
  'm2-09-39': range(10, 99).filter((n) => { const t = Math.floor(n / 10), o = n % 10; return t !== o && t >= 1 && t <= 5 && o >= 1 && o <= 5 && n >= 30; }).length,
  'm2-09-40': dice((a, b) => a !== b) / 36, 'm2-09-41': 3 / 10 * 2 / 9, 'm2-09-43': fact(5) - fact(4) * 2, 'm2-09-44': dice((a, b) => b % a === 0) / 36, 'm2-09-46': 1 - 1 / 2 * 3 / 5,
  'm2-09-r01': 3, 'm2-09-r02': dice((a, b) => a === b), 'm2-09-r03': dice((a, b) => a * b === 12), 'm2-09-r04': 8, 'm2-09-r05': range(1, 15).filter((n) => n % 2 === 0 || n % 5 === 0).length,
  'm2-09-r06': dice((a, b) => (a + b) % 3 === 0), 'm2-09-r07': 6, 'm2-09-r08': 72, 'm2-09-r09': 3 * 2 * 2, 'm2-09-r10': 6, 'm2-09-r11': 30, 'm2-09-r12': fact(3) * 2,
  'm2-09-r13': 20, 'm2-09-r14': 28, 'm2-09-r15': 4 * 4 * 3, 'm2-09-r16': range(1, 10).filter(isPrime).length / 10, 'm2-09-r17': 2 / 4,
  'm2-09-r18': [12, 13, 14, 21, 23, 24, 31, 32, 34, 41, 42, 43].filter((n) => n % 2).length / 12, 'm2-09-r19': 0, 'm2-09-r20': 1 - dice((a, b) => a + b === 4) / 36,
  'm2-09-r21': 1 - 1 / 16, 'm2-09-r22': 1 / 4, 'm2-09-r23': 2 / 5 * 3 / 5, 'm2-09-r24': 2 / 5 * 1 / 4 + 3 / 5 * 2 / 4,
});
const MIXEXP = {
  'm1-x-01': (() => { const a = range(-5, 3).sort((x, y) => Math.abs(y) - Math.abs(x))[0], b = gcd(24, 36); return a * a + 2 * a * b - b; })(),
  'm1-x-02': (() => { const n = range(1, 20).find((n) => ndiv(2 ** n * 3 * 25) === 24); return 3 * n - 2 * (n - 4); })(),
  'm1-x-03': (() => { const a = range(-50, 50).find((x) => near(0.3 * (x - 2), x / 2 + 0.4)); return a * a - a; })(),
  'm1-x-04': (() => { const x = 6 / 3, X = x - 5, Y = 4 - x; return X > 0 ? (Y > 0 ? 1 : 4) : (Y > 0 ? 2 : 3); })(),
  'm1-x-05': (() => { const a = -6 / 2; return a + 9 / a; })(),
  'm1-x-06': (() => { const n = 5 + 3; return (180 * (n - 2)) / (2 * (6 - 1)); })(),
  'm1-x-07': (() => { const n = range(1, 30).find((x) => { const s = [x, x + 3, 11].sort((p, q) => p - q); return s[2] < s[0] + s[1]; }); return 360 / n; })(),
  'm1-x-08': PI(0, 4 * (20 - 12) ** 2),
  'm1-x-09': 360 * 14 / 40, 'm1-x-10': (20 * 72 + 30 * 77) / 50,
  'm1-x-11': (42 - 18) / 6,
  'm1-x-12': (() => { const x = 21 / 6, v = [x, 2 * x, 3 * x + 1, 10].sort((p, q) => p - q); return (v[1] + v[2]) / 2; })(),
};
// 모두 고르기 정답(번호, 0부터): 보기마다 참/거짓을 따로 적어 둔다
const MS = {
  'm1-09-04': [true, false, poly.frus(5)[2] === 2 * 5, false, poly.frus(5)[0] === 5 + 1].flatMap((v, i) => (v ? [i] : [])),
  'm1-09-07': [true, true, PLATO[6][2] === PLATO[8][2], PLATO[4][1] === 6, 60 * 6 < 360].flatMap((v, i) => (!v ? [i] : [])),
  'm1-09-11': [true, false, false, true, false].flatMap((v, i) => (v ? [i] : [])),
  'm1-10-08': [true, modes([1, 1, 2, 2]).length === 1, true, [1, 2, 3, 4].includes(median([1, 2, 3, 4])), false].flatMap((v, i) => (v ? [i] : [])),
  'm1-10-28': [true, true, false, false, false].flatMap((v, i) => (v ? [i] : [])),
  'm1-11-04': [true, false, true, false, true].flatMap((v, i) => (v ? [i] : [])),
  'm1-11-08': [true, true, false, true, false].flatMap((v, i) => (v ? [i] : [])),
};
let bad = 0, n = 0;
for (const [id, v] of Object.entries({ ...SPCH, ...SPCH_EXTRA })) { n++; const p = Object.values(MA_CONTENT).flatMap((C) => C.problems).find((q) => q.id === id);
  const got = p ? String(p.ch[p.a]).replace('−', '-') : null; if (got !== String(v).replace('−', '-')) { bad++; console.log('스페셜 보기 정답 다름', id, got, v); } }
for (const [u, C] of Object.entries(MA_CONTENT)) for (const p of C.problems) {
  n++;
  if (p.ms) {   // 모두 고르기: 정답 번호 배열 + MS 에 적은 정답과 같아야
    if (!Array.isArray(p.a) || p.a.length < 2 || p.a.some((i) => !(i >= 0 && i < p.ch.length))) { bad++; console.log('모두 고르기 번호 오류', p.id); }
    if (MS[p.id] == null) console.log('모두 고르기 확인 없음', p.id); else if (MS[p.id].join() !== [...p.a].sort().join()) { bad++; console.log('모두 고르기 정답 다름', p.id, p.a, MS[p.id]); }
  } else if (p.ch) {
    if (!(p.a >= 0 && p.a < p.ch.length)) { bad++; console.log('보기 번호 오류', p.id); }
    if (CH[p.id] != null && val(p.ch[p.a]) !== CH[p.id]) { bad++; console.log('보기 정답 값 다름', p.id, p.ch[p.a], CH[p.id]); }
  } else if (EXP[p.id] == null) console.log('검산식 없음', p.id);
  else if (!near(EXP[p.id], p.a)) { bad++; console.log('정답 다름', p.id, p.a, '계산', EXP[p.id]); }
  if (!C.types.some((t) => t[0] === p.t)) { bad++; console.log('유형 없음', p.id); }
}
const pos = {}; for (const [u, C] of Object.entries(MA_CONTENT)) { const q = {}; C.problems.filter((p) => p.ch && !p.ms).forEach((p) => { pos[p.a] = (pos[p.a] || 0) + 1; q[p.a] = (q[p.a] || 0) + 1; }); console.log(u, '보기 정답 위치', JSON.stringify(q)); }
// 숫자 답 문제의 id 중복·형식
const ids = new Set(); for (const C of Object.values(MA_CONTENT)) for (const p of C.problems) { if (ids.has(p.id)) { bad++; console.log('id 중복', p.id); } ids.add(p.id); if (!p.ch && Number.isNaN(num(p.a)) && !piv(p.a)) { bad++; console.log('답 형식', p.id, p.a); } if (!p.hint || p.hint.length !== 3 || !p.sol || !p.sol.length) { bad++; console.log('힌트·풀이', p.id); } }
for (const p of MA_MIX) { n++;
  if (!p.hint || p.hint.length !== 3 || !p.sol || !p.sol.length) { bad++; console.log('힌트·풀이 오류', p.id); }
  if (!MA_CONTENT[p.u] || !MA_CONTENT[p.u].types.some((t) => t[0] === p.t) || !p.mix.every((u) => MA_CONTENT[u])) { bad++; console.log('통합 문제 단원·유형 오류', p.id); }
  if (MIXEXP[p.id] == null || !near(MIXEXP[p.id], p.a)) { bad++; console.log('통합 문제 정답 다름', p.id, p.a, MIXEXP[p.id]); }
  if (ids.has(p.id)) { bad++; console.log('id 중복', p.id); } ids.add(p.id); }
console.log(`문제 ${n}개 · 오류 ${bad}개 · 보기 정답 위치`, pos);
process.exit(bad ? 1 : 0);
