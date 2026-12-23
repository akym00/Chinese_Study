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
// 보기 문제: 정답 보기의 식을 계산해 확인
const val = (s) => Function(`return ${s.replace(/×/g, '*').replace(/\^/g, '**')}`)();
const CH = { 'm1-01-05': 2 ** 3 * 25, 'm1-01-09': 60, 'm1-01-10': 72, 'm1-01-22': gcd(2 ** 3 * 9 * 5, 4 * 27 * 7), 'm1-01-27': lcm(4 * 3, 2 * 9 * 5) };
let bad = 0, n = 0;
for (const [u, C] of Object.entries(MA_CONTENT)) for (const p of C.problems) {
  n++;
  if (p.ch) {
    if (!(p.a >= 0 && p.a < p.ch.length)) { bad++; console.log('보기 번호 오류', p.id); }
    if (CH[p.id] != null && val(p.ch[p.a]) !== CH[p.id]) { bad++; console.log('보기 정답 값 다름', p.id, p.ch[p.a], CH[p.id]); }
  } else if (EXP[p.id] == null) console.log('검산식 없음', p.id);
  else if (EXP[p.id] !== p.a) { bad++; console.log('정답 다름', p.id, p.a, '계산', EXP[p.id]); }
  if (!C.types.some((t) => t[0] === p.t)) { bad++; console.log('유형 없음', p.id); }
}
const pos = {}; for (const C of Object.values(MA_CONTENT)) C.problems.filter((p) => p.ch).forEach((p) => { pos[p.a] = (pos[p.a] || 0) + 1; });
console.log(`문제 ${n}개 · 오류 ${bad}개 · 보기 정답 위치`, pos);
process.exit(bad ? 1 : 0);
