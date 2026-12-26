// Real motion for the bodies: free clips turned into 13 bones + two hands. A pose is 69 numbers: 15 turns, hips, foot lift, finger curl, "keeps its own height".
import { J, PAR } from './pose.js';
import { clamp, lerp } from './util.js';
export const N = 69, OFF = 60, UP = 63, CURL = 64, ABS = 68;
export const A = { ok: false, C: {}, q: null };
const b64 = s => { if (typeof atob === 'function') { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; } return new Uint8Array(Buffer.from(s, 'base64')); };
/** rec: data/anim.json, dec: the mesh decoder */
export function loadClips(rec, dec) { const a = new Uint8Array(rec.f * rec.s); dec.decodeVertexBuffer(a, rec.f, rec.s, b64(rec.v)); A.q = new Int16Array(a.buffer); A.C = rec.c; A.ok = true; for (const k in A.C) A.C[k].k = k; }
export const make = () => { const p = new Float32Array(N); for (let b = 0; b < 15; b++) p[b * 4 + 3] = 1; return p; };
/** how long a clip runs, in seconds */
export const secs = k => A.C[k] ? A.C[k].d : 1;
const S1 = 1 / 32767, S2 = 1 / 8192;
/** clip k at u (0..1); loops go round, the others stop at the end */
export function at(o, k, u) {
  const c = A.C[k]; if (!c) return o; let f = c.l ? (u - Math.floor(u)) * c.n : clamp(u, 0, 1) * (c.n - 1), i = Math.floor(f); const w = f - i; if (i >= c.n) i = c.l ? 0 : c.n - 1; const j = i + 1 < c.n ? i + 1 : c.l ? 0 : i, q = A.q, a = (c.o + i) * 68, b = (c.o + j) * 68;
  for (let k = 0; k < 60; k += 4) { let x = q[a + k], y = q[a + k + 1], z = q[a + k + 2], v = q[a + k + 3]; const x1 = q[b + k], y1 = q[b + k + 1], z1 = q[b + k + 2], v1 = q[b + k + 3], s = x * x1 + y * y1 + z * z1 + v * v1 < 0 ? -1 : 1; x += (x1 * s - x) * w; y += (y1 * s - y) * w; z += (z1 * s - z) * w; v += (v1 * s - v) * w; const l = 1 / (Math.sqrt(x * x + y * y + z * z + v * v) || 1); o[k] = x * l; o[k + 1] = y * l; o[k + 2] = z * l; o[k + 3] = v * l; }
  for (let k = 60; k < 68; k++) o[k] = lerp(q[a + k], q[b + k], w) * S2; o[ABS] = c.a; return o;
}
/** o = a with t of b in it, for the bones from b0 up to b1 (and the rest of the numbers when all is asked for) */
export function mix(o, a, b, t, b0 = 0, b1 = 15, rest = true) {
  for (let k = b0 * 4; k < b1 * 4; k += 4) { const x0 = a[k], y0 = a[k + 1], z0 = a[k + 2], w0 = a[k + 3]; let x1 = b[k], y1 = b[k + 1], z1 = b[k + 2], w1 = b[k + 3]; if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; } const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t, w = w0 + (w1 - w0) * t, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); o[k] = x * l; o[k + 1] = y * l; o[k + 2] = z * l; o[k + 3] = w * l; }
  if (rest) for (let k = 60; k < N; k++) o[k] = a[k] + (b[k] - a[k]) * t; return o;
}
/** only the arms (0 both, -1 left, 1 right) of b */
export function arms(o, b, t, side = 0) { if (side <= 0) { mix(o, o, b, t, 3, 5, false); mix(o, o, b, t, 13, 14, false); o[CURL] += (b[CURL] - o[CURL]) * t; o[CURL + 1] += (b[CURL + 1] - o[CURL + 1]) * t; } if (side >= 0) { mix(o, o, b, t, 5, 7, false); mix(o, o, b, t, 14, 15, false); o[CURL + 2] += (b[CURL + 2] - o[CURL + 2]) * t; o[CURL + 3] += (b[CURL + 3] - o[CURL + 3]) * t; } return o; }
/** everything above the hips of b */
export function upper(o, b, t) { mix(o, o, b, t, 1, 7, false); mix(o, o, b, t, 13, 15, false); for (let k = CURL; k < CURL + 4; k++) o[k] += (b[k] - o[k]) * t; return o; }
/** an old-style pose (13 x ry, rz, rx) as turns */
export function euler(o, T) { for (let b = 0; b < 13; b++) { const y = T[b * 3] / 2, z = T[b * 3 + 1] / 2, x = T[b * 3 + 2] / 2, cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), cx = Math.cos(x), sx = Math.sin(x); /* qy * qz * qx */ const ax = sy * sz, ay = sy * cz, az = cy * sz, aw = cy * cz, k = b * 4; o[k] = aw * sx + ax * cx; o[k + 1] = ay * cx + az * sx; o[k + 2] = az * cx - ay * sx; o[k + 3] = aw * cx - ax * sx; } for (let k = 52; k < 60; k++) o[k] = k % 4 === 3 ? 1 : 0; for (let k = 60; k < N; k++) o[k] = 0; o[CURL] = o[CURL + 2] = .35; o[CURL + 1] = o[CURL + 3] = .45; return o; }
/** turn bone b a little more, in its own frame */
export function bend(o, b, ry, rz, rx) { const y = ry / 2, z = rz / 2, x = rx / 2, cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), cx = Math.cos(x), sx = Math.sin(x), ax = sy * sz, ay = sy * cz, az = cy * sz, aw = cy * cz, bx = aw * sx + ax * cx, by = ay * cx + az * sx, bz = az * cx - ay * sx, bw = aw * cx - ax * sx, k = b * 4, qx = o[k], qy = o[k + 1], qz = o[k + 2], qw = o[k + 3]; o[k] = qw * bx + qx * bw + qy * bz - qz * by; o[k + 1] = qw * by - qx * bz + qy * bw + qz * bx; o[k + 2] = qw * bz + qx * by - qy * bx + qz * bw; o[k + 3] = qw * bw - qx * bx - qy * by - qz * bz; return o; }
/** the same, but in the frame of the parent */
export function lean(o, b, ry, rz, rx) { const y = ry / 2, z = rz / 2, x = rx / 2, cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), cx = Math.cos(x), sx = Math.sin(x), ax = sy * sz, ay = sy * cz, az = cy * sz, aw = cy * cz, qx = aw * sx + ax * cx, qy = ay * cx + az * sx, qz = az * cx - ay * sx, qw = aw * cx - ax * sx, k = b * 4, bx = o[k], by = o[k + 1], bz = o[k + 2], bw = o[k + 3]; o[k] = qw * bx + qx * bw + qy * bz - qz * by; o[k + 1] = qw * by - qx * bz + qy * bw + qz * bx; o[k + 2] = qw * bz + qx * by - qy * bx + qz * bw; o[k + 3] = qw * bw - qx * bx - qy * by - qz * bz; return o; }
const R = new Float64Array(13 * 9), T = new Float64Array(39);
/** bones into M (rows of 3x4, as pose.fk does). returns how low the lower sole is */
export function fk(M, p, sz = 0, hz = 0) {
  for (let b = 0; b < 13; b++) {
    const k = b * 9, a = PAR[b], j = J[b], q = b * 4, x = p[q], y = p[q + 1], z = p[q + 2], w = p[q + 3], xx = x * x * 2, yy = y * y * 2, zz = z * z * 2, xy = x * y * 2, xz = x * z * 2, yz = y * z * 2, wx = w * x * 2, wy = w * y * 2, wz = w * z * 2, a0 = 1 - yy - zz, a1 = xy - wz, a2 = xz + wy, a3 = xy + wz, a4 = 1 - xx - zz, a5 = yz - wx, a6 = xz - wy, a7 = yz + wx, a8 = 1 - xx - yy;
    if (a < 0) { R[0] = a0; R[1] = a1; R[2] = a2; R[3] = a3; R[4] = a4; R[5] = a5; R[6] = a6; R[7] = a7; R[8] = a8; T[0] = j[0] + p[60]; T[1] = j[1] + p[61]; T[2] = j[2] + p[62]; }
    else { const e = a * 9, g = J[a], dx = j[0] - g[0], dy = j[1] - g[1], dz = j[2] - g[2] + (b === 3 ? -sz : b === 5 ? sz : b === 7 ? -hz : b === 10 ? hz : 0); for (let r = 0; r < 3; r++) { const u = R[e + r * 3], v = R[e + r * 3 + 1], s = R[e + r * 3 + 2]; R[k + r * 3] = u * a0 + v * a3 + s * a6; R[k + r * 3 + 1] = u * a1 + v * a4 + s * a7; R[k + r * 3 + 2] = u * a2 + v * a5 + s * a8; T[b * 3 + r] = T[a * 3 + r] + u * dx + v * dy + s * dz; } }
    for (let r = 0; r < 3; r++) { const o = b * 12 + r * 4, u = R[k + r * 3], v = R[k + r * 3 + 1], s = R[k + r * 3 + 2]; M[o] = u; M[o + 1] = v; M[o + 2] = s; M[o + 3] = T[b * 3 + r] - (u * j[0] + v * j[1] + s * j[2]); }
  }
  let lo = 9; for (const b of [9, 12]) { const k = b * 9, y = T[b * 3 + 1] - .085 * R[k + 4]; lo = Math.min(lo, y - .043 * R[k + 3], y + .177 * R[k + 3]); } return lo;
}
// ---- walking to sprinting: which clip fits which speed (metres a second for a body of size 1)
const GAIT = { m: [['walk', 1.30, 1.73], ['run', 2.93, 2.32], ['jog', 5.89, 5.50], ['sprint', 12.4, 6.9]], f: [['walkF', .94, 1.57], ['walk', 1.42, 1.80], ['runF', 2.60, 2.45], ['jog', 5.89, 5.50], ['sprint', 12.4, 6.9]], formal: [['formal', .98, 1.30], ['run', 2.93, 2.32], ['jog', 5.89, 5.50], ['sprint', 12.4, 6.9]], carry: [['carryW', .64, 1.29], ['walk', 1.6, 1.80], ['run', 2.93, 2.32], ['jog', 5.89, 5.5]], woozy: [['zomW', .81, 1.08], ['walk', 1.5, 1.75], ['run', 2.93, 2.32], ['jog', 5.89, 5.5]], sneak: [['crouchW', .69, 1.39], ['crouchW', 3, 2.2]] };
function band(L, v) { let i = 0; while (i < L.length - 2 && v > L[i + 1][1]) i++; const a = L[i], b = L[i + 1], w = clamp((v - a[1]) / (b[1] - a[1]), 0, 1); return [a, b, w]; }
/** how wide the legs swing: the free clips take giant steps at speed, quick feet look lighter. the clock runs faster by the same amount, so nobody slides */
const swing = v => 1 - .34 * clamp((v - 2.6) / 3.2, 0, 1);
/** turns of the leg clock a second at v metres a second for a body of size sc */
export function cadence(v, sc = 1, g = 'm') { if (typeof sc === 'object') { g = sc.gs || 'm'; sc = sc.sc; } v = Math.abs(v) / sc; const [a, b, w] = band(GAIT[g] || GAIT.m, v); return v / (lerp(a[2], b[2], w) * swing(v)) * Math.PI * 2; }
/** the pose in the middle of a clip */
const mid = c => { if (c.mid) return c.mid; const m = c.mid = make(), s = new Float32Array(N), q = make(); for (let i = 0; i < 16; i++) { at(q, c.k, i / 16); for (let b = 0; b < 15; b++) { const k = b * 4, d = q[k] * s[k] + q[k + 1] * s[k + 1] + q[k + 2] * s[k + 2] + q[k + 3] * s[k + 3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) s[k + j] += q[k + j] * d; } for (let k = 60; k < N; k++) s[k] += q[k] / 16; } for (let b = 0; b < 15; b++) { const k = b * 4, l = 1 / (Math.hypot(s[k], s[k + 1], s[k + 2], s[k + 3]) || 1); for (let j = 0; j < 4; j++) m[k + j] = s[k + j] * l; } for (let k = 60; k < N; k++) m[k] = s[k]; return m; };
const Z = make(), Y2 = make();
/** o = the legs at work: v speed for size 1, ph clock (0: left foot lands) */
export function gait(o, v, ph, g = 'm') { const [a, b, w] = band(GAIT[g] || GAIT.m, v), u = ph / (Math.PI * 2); at(o, a[0], u); if (w > .001 && b[0] !== a[0]) { at(Z, b[0], u); mix(o, o, Z, w); } const k = 1 - swing(v); if (k > .01 && A.C[a[0]]) { const m = w > .001 ? mix(Y2, mid(A.C[a[0]]), mid(A.C[b[0]]), w) : mid(A.C[a[0]]); mix(o, o, m, k, 7, 8, false); mix(o, o, m, k, 10, 11, false); mix(o, o, m, k * .55, 8, 10, false); mix(o, o, m, k * .55, 11, 13, false); mix(o, o, m, k * .5, 0, 2, false); o[61] += (m[61] - o[61]) * k; } return o; }
