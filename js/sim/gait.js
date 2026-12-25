// Walking, jogging and sprinting. Each gait is drawn as the path of one foot; hips, knees and ankles follow from it, so a planted foot stays planted.
import { clamp, lerp, sstep } from './util.js';
const TAU = Math.PI * 2, N = 128, L1 = .4204, L2 = .4111, A1 = .0428, A2 = .0730, RE = .8290, { sin, cos, hypot, atan2, acos, sqrt } = Math;
/** steps: how fast the legs turn over (radians a second) for a body moving v m/s; s is its size */
export const cadence = (v, s = 1) => TAU * (.42 + .47 * sqrt(Math.max(0, v) / s));
/* v speed the drawing was made for, f turns a second, D part of a turn spent on the ground, b0 ball of the foot at touch-down in front of the hip,
   H height of the hip [mean, swing, moment it is highest], S pitch of the foot on the ground, W the way back: [moment, forward, height, pitch] */
const GAITS = [
  { v: 1.30, f: .956, D: .60, b0: .484, H: [.885, .019, .25], S: [[0, .33], [.09, .0], [.34, 0], [.46, -.32], [.60, -1.0]], W: [[.68, -.27, .185, -.92], [.76, -.06, .150, -.45], [.84, .15, .118, -.05], [.92, .285, .112, .24]] },
  { v: 4.30, f: 1.395, D: .28, b0: .440, H: [.832, .034, .39], S: [[0, .05], [.05, 0], [.13, 0], [.20, -.35], [.28, -1.05]], W: [[.36, -.50, .270, -1.36], [.46, -.40, .390, -1.30], [.56, -.18, .370, -.92], [.66, .06, .280, -.46], [.76, .27, .175, -.06], [.86, .37, .117, .12], [.94, .355, .095, .10]] },
  { v: 7.60, f: 1.716, D: .205, b0: .440, H: [.815, .030, .3525], S: [[0, -.08], [.05, -.02], [.10, -.08], [.15, -.45], [.205, -1.1]], W: [[.28, -.58, .290, -1.50], [.36, -.50, .460, -1.70], [.45, -.30, .530, -1.55], [.54, -.06, .440, -1.02], [.63, .18, .335, -.52], [.72, .40, .285, -.16], [.80, .52, .250, 0], [.88, .47, .165, .02], [.95, .385, .112, -.03]] },
];
/** smooth curve through points [t, a, b, c...] */
function curve(P, t) { let i = 1; while (i < P.length - 2 && t > P[i + 1][0]) i++; const a = P[i - 1], b = P[i], c = P[i + 1], d = P[i + 2] || c, h = c[0] - b[0], u = clamp((t - b[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u, o = []; for (let k = 1; k < b.length; k++) { const m0 = (c[k] - a[k]) / (c[0] - a[0]) * h, m1 = d === c ? c[k] - b[k] : (d[k] - b[k]) / (d[0] - b[0]) * h; o.push((2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1); } return o; }
const line = (P, t) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], u * u * (3 - 2 * u)); };
for (const g of GAITS) {
  const step = g.v / g.f, hip = t => g.H[0] + g.H[1] * cos(2 * TAU * (t - g.H[2]));
  const down = t => { const b = g.b0 - step * t, q = line(g.S, t), c = cos(q), s = sin(q); return q > 0 ? [b - .21 + .048 * c - .085 * s, .048 * s + .085 * c, q] : [b - .162 * c - .085 * s, -.162 * s + .085 * c, q]; };
  const e = .035, S0 = down(g.D - e), S1 = down(g.D), S2 = down(0), S3 = down(e), way = [[g.D - e, ...S0], [g.D, ...S1], ...g.W, [1, ...S2], [1 + e, ...S3]], foot = t => t <= g.D ? down(t) : curve(way, t);
  g.th = new Float32Array(N + 1); g.kn = new Float32Array(N + 1); g.an = new Float32Array(N + 1); g.up = new Float32Array(N + 1); const h = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) { const t = i / N % 1, [x, y, q] = foot(t), dy = hip(t) - y, d = Math.min(RE, hypot(x, dy)), be = atan2(x, dy), a = be + acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), k = be - acos(clamp((L2 * L2 + d * d - L1 * L1) / (2 * L2 * d), -1, 1)); g.th[i] = a - A1; g.kn[i] = k + A2 - (a - A1); g.an[i] = q - (k + A2); h[i] = y; }
  for (let i = 0; i <= N; i++) g.up[i] = Math.max(0, Math.min(h[i], h[(i + N / 2) % N]) - .085); g.stride = step;
}
/* upper body: lean of hips, chest, head; twist of hips and chest; sway; arms: middle, swing, elbow, elbow swing, out, across; narrow: how close to the middle line the feet land */
const TOP = [{ lh: -.035, lc: -.015, ly: .075, cy: .15, ro: .040, am: -.02, as: .40, el: .38, es: .26, out: .08, ac: .16, na: .035, no: .012 }, { lh: -.150, lc: -.060, ly: .115, cy: .30, ro: .045, am: -.16, as: .74, el: 1.62, es: .22, out: .14, ac: .42, na: .072, no: .030 }, { lh: -.250, lc: -.085, ly: .135, cy: .36, ro: .045, am: -.06, as: 1.02, el: 1.62, es: .30, out: .14, ac: .42, na: .092, no: .034 }];
export const O = { up: 0 };
const mix = {}; const set = (p, b, y, z, x) => { p[b * 3] = y; p[b * 3 + 1] = z; p[b * 3 + 2] = x; };
const K = Math.SQRT1_2;
/** bend an elbow by e radians, the way elbows bend. side 0 left, 1 right */
export function elbow(p, side, e) { const c = cos(e), q = K * sin(e), x = atan2((1 - c) / 2, (1 + c) / 2); set(p, side ? 6 : 4, atan2(side ? q : -q, c), Math.asin(q), side ? -x : x); }
/** pose p at phase ph (left foot lands at 0, right foot at pi) for speed v in body sizes a second. am: smaller or larger movements */
export function gait(p, ph, v, am = 1) {
  const a = v < 2.9 ? 0 : 1, w = a ? sstep(4.3, 7.4, v) : sstep(1.75, 2.9, v), g = GAITS[a], q = GAITS[a + 1], T = TOP[a], U = TOP[a + 1]; for (const k in T) mix[k] = lerp(T[k], U[k], w); const m = mix, st = lerp(g.stride, q.stride, w), z = am * clamp(v / (cadence(v) / TAU) / st, .30, 1.12);
  let t = ph / TAU; t -= Math.floor(t); let lift = 0; const legs = [];
  for (let s = 0; s < 2; s++) { let f = (t + s * .5) % 1 * N; const i = Math.floor(f); f -= i; const r = k => lerp(g[k][i] + (g[k][i + 1] - g[k][i]) * f, q[k][i] + (q[k][i + 1] - q[k][i]) * f, w); legs.push(r('th') * z, r('kn') * lerp(1, z, .8), r('an') * lerp(1, z, .7)); if (!s) lift = r('up'); }
  const c = cos(t * TAU + .35), s = sin(t * TAU + .35), c2 = cos(2 * TAU * t + .6), lh = m.lh * lerp(.5, 1, z) + m.no * c2, lc = m.lc * z, hy = -m.ly * c * z, cy = m.cy * c * z, hr = m.ro * s * z;
  set(p, 0, hy, lh, hr); set(p, 1, cy, lc - m.no * .8 * c2, -hr * 1.5); set(p, 2, -(hy + cy) * .85, -(lh + lc) * .86 + .02, hr * .5);
  set(p, 7, -hy * .6, legs[0] - lh, -m.na - hr); set(p, 10, -hy * .6, legs[3] - lh, m.na - hr); set(p, 8, 0, legs[1], 0); set(p, 11, 0, legs[4], 0); set(p, 9, 0, legs[2], m.na); set(p, 12, 0, legs[5], -m.na);
  const c1 = cos(t * TAU + .22), sw = c1 * (1 - .12 * c1 * c1) * z, l = m.am - m.as * sw, r = m.am + m.as * sw, fl = Math.max(0, -sw), fr = Math.max(0, sw), o = -.70 + m.out; set(p, 3, -m.ac * (.45 + fl), l, o); set(p, 5, m.ac * (.45 + fr), r, -o); elbow(p, 0, m.el + m.es * (fl * 1.4 - fr * .9)); elbow(p, 1, m.el + m.es * (fr * 1.4 - fl * .9));
  O.up = lift * clamp(z * 1.05, 0, 1); return p;
}
