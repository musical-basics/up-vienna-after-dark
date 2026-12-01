// Exact rationals for note values. A duration is a pair [num, den] of quarter
// notes, always reduced, den > 0. Floats are never used for time inside the
// model: a triplet eighth is exactly 1/3 of a quarter, and the MusicXML
// writer needs the exact denominators to pick the score's <divisions>.

const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

export const F = (n, d = 1) => {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return [n / g, d / g];
};
export const add = (a, b) => F(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const sub = (a, b) => F(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
export const mul = (a, b) => F(a[0] * b[0], a[1] * b[1]);
export const cmp = (a, b) => a[0] * b[1] - b[0] * a[1];
export const eq = (a, b) => cmp(a, b) === 0;
export const lt = (a, b) => cmp(a, b) < 0;
export const le = (a, b) => cmp(a, b) <= 0;
export const isZero = (a) => a[0] === 0;
export const toNumber = (a) => a[0] / a[1];
export const ZERO = [0, 1];
export const lcm = (a, b) => (a / gcd(a, b)) * b;
// integer count of `a` in units of 1/div quarters; throws when it is not exact
export const inDivs = (a, div) => {
  const n = a[0] * div;
  if (n % a[1] !== 0) throw new Error(`duration ${a[0]}/${a[1]} is not exact at ${div} divisions`);
  return n / a[1];
};
export const max = (a, b) => (cmp(a, b) >= 0 ? a : b);
export const min = (a, b) => (cmp(a, b) <= 0 ? a : b);
