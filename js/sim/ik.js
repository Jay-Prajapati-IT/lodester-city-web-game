// Hands and feet that really touch things: two-bone reach on finished matrices.
import { clamp } from './util.js';
import { J } from './pose.js';
export const HAND = [[.045, .98, -.585], [.045, .98, .585]], SOLE = [[.03, .012, -.104], [.03, .012, .104]];
const at = (M, b, p, o) => { const k = b * 12; o[0] = M[k] * p[0] + M[k + 1] * p[1] + M[k + 2] * p[2] + M[k + 3]; o[1] = M[k + 4] * p[0] + M[k + 5] * p[1] + M[k + 6] * p[2] + M[k + 7]; o[2] = M[k + 8] * p[0] + M[k + 9] * p[1] + M[k + 10] * p[2] + M[k + 11]; return o; };
const S = [0, 0, 0], E0 = [0, 0, 0], H0 = [0, 0, 0], E1 = [0, 0, 0], T = [0, 0, 0], Q = new Float64Array(9);
/** shortest turn taking unit a onto unit b, into Q (rows) */
function turn(ax, ay, az, bx, by, bz) {
  const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, c = ax * bx + ay * by + az * bz, k = 1 / (1 + Math.max(c, -.985));
  Q[0] = 1 - k * (y * y + z * z); Q[1] = -z + k * x * y; Q[2] = y + k * x * z; Q[3] = z + k * x * y; Q[4] = 1 - k * (x * x + z * z); Q[5] = -x + k * y * z; Q[6] = -y + k * x * z; Q[7] = x + k * y * z; Q[8] = 1 - k * (x * x + y * y);
}
/** M(bone) = Q * (M(bone) - from) + to */
function spin(M, b, f, t) { const k = b * 12; for (let c = 0; c < 4; c++) { const x = M[k + c] - (c === 3 ? f[0] : 0), y = M[k + 4 + c] - (c === 3 ? f[1] : 0), z = M[k + 8 + c] - (c === 3 ? f[2] : 0); M[k + c] = Q[0] * x + Q[1] * y + Q[2] * z + (c === 3 ? t[0] : 0); M[k + 4 + c] = Q[3] * x + Q[4] * y + Q[5] * z + (c === 3 ? t[1] : 0); M[k + 8 + c] = Q[6] * x + Q[7] * y + Q[8] * z + (c === 3 ? t[2] : 0); } }
/** bend a limb so that its end reaches (x,y,z). b: 3 or 5 arm, 7 or 10 leg. w: how much. px..pz: where the elbow or knee should point */
export function reach(M, b, x, y, z, w = 1, px = 0, py = 0, pz = 0, tip = null) {
  if (w <= .001) return; const arm = b < 7, end = tip || (arm ? HAND[b === 3 ? 0 : 1] : J[b + 2]); at(M, b, J[b], S); at(M, b + 1, J[b + 1], E0); at(M, b + 1, end, H0);
  const l1 = Math.hypot(E0[0] - S[0], E0[1] - S[1], E0[2] - S[2]), l2 = Math.hypot(H0[0] - E0[0], H0[1] - E0[1], H0[2] - E0[2]); T[0] = H0[0] + (x - H0[0]) * w; T[1] = H0[1] + (y - H0[1]) * w; T[2] = H0[2] + (z - H0[2]) * w;
  let ux = T[0] - S[0], uy = T[1] - S[1], uz = T[2] - S[2]; const d0 = Math.hypot(ux, uy, uz) || 1e-6, d = clamp(d0, Math.abs(l1 - l2) * 1.02 + .01, (l1 + l2) * .9985); ux /= d0; uy /= d0; uz /= d0; T[0] = S[0] + ux * d; T[1] = S[1] + uy * d; T[2] = S[2] + uz * d;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); const ex = E0[0] - S[0], ey = E0[1] - S[1], ez = E0[2] - S[2]; const has = px || py || pz, k = has ? .9 * w : 0; let vx = ex / l1 * (1 - k) + px * k, vy = ey / l1 * (1 - k) + py * k, vz = ez / l1 * (1 - k) + pz * k; let q = vx * ux + vy * uy + vz * uz; vx -= q * ux; vy -= q * uy; vz -= q * uz; let l = Math.hypot(vx, vy, vz); if (l < 1e-3) { vx = uy; vy = -ux; vz = 0; l = Math.hypot(vx, vy, vz) || 1; } vx /= l; vy /= l; vz /= l;
  E1[0] = S[0] + ux * a + vx * h; E1[1] = S[1] + uy * a + vy * h; E1[2] = S[2] + uz * a + vz * h; turn(ex / l1, ey / l1, ez / l1, (E1[0] - S[0]) / l1, (E1[1] - S[1]) / l1, (E1[2] - S[2]) / l1); spin(M, b, S, S); spin(M, b + 1, E0, E1);
  at(M, b + 1, end, H0); const fx = (H0[0] - E1[0]) / l2, fy = (H0[1] - E1[1]) / l2, fz = (H0[2] - E1[2]) / l2; turn(fx, fy, fz, (T[0] - E1[0]) / l2, (T[1] - E1[1]) / l2, (T[2] - E1[2]) / l2); spin(M, b + 1, E1, E1);
  if (!arm) { const f = (b + 2) * 12; at(M, b + 1, end, H0); at(M, b + 2, end, T); M[f + 3] += H0[0] - T[0]; M[f + 7] += H0[1] - T[1]; M[f + 11] += H0[2] - T[2]; }
}
/** foot reach given the place of the sole, keeping the foot as it is turned now */
export function step(M, b, x, y, z, w = 1, px = 0, py = 0, pz = 0) { const f = b + 2, s = SOLE[b === 7 ? 0 : 1]; at(M, f, s, E0); at(M, f, J[f], H0); reach(M, b, x + H0[0] - E0[0], y + H0[1] - E0[1], z + H0[2] - E0[2], w, px, py, pz); }
/** turn a foot bone to the axes of a frame: rows r (3x3) with scale s */
export function foot(M, b, r, s) { const f = (b + 2) * 12, j = J[b + 2]; at(M, b + 2, j, T); for (let i = 0; i < 3; i++) { for (let c = 0; c < 3; c++) M[f + i * 4 + c] = r[i * 3 + c] * s; M[f + i * 4 + 3] = T[i] - s * (r[i * 3] * j[0] + r[i * 3 + 1] * j[1] + r[i * 3 + 2] * j[2]); } }
/** where a hand is now */
export const hand = (M, side, o) => at(M, side ? 6 : 4, HAND[side], o);
export const point = at;

const WRIST = [[.03, 1.027, -.533], [.03, 1.027, .533]];
/** take hold of something at (x,y,z): fingers point along d, the palm looks along n. the forearm brings the wrist, the hand itself is turned when it is drawn (p.hw). w: how much, g: how tight the fist */
export function grab(p, s, x, y, z, dx, dy, dz, nx, ny, nz, w = 1, g = .9, px = 0, py = 0, pz = 0) {
  if (w <= .01) return; let l = 1 / (Math.hypot(dx, dy, dz) || 1); dx *= l; dy *= l; dz *= l; const q = nx * dx + ny * dy + nz * dz; nx -= q * dx; ny -= q * dy; nz -= q * dz; l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l; const k = p.sc || 1, a = .088 * k, b = .030 * k;
  reach(p.M, s ? 5 : 3, x - dx * a - nx * b, y - dy * a - ny * b, z - dz * a - nz * b, w, px, py, pz, WRIST[s]); const H = p.hwb || (p.hwb = [new Float32Array(7), new Float32Array(7)]), G = p.gripb || (p.gripb = [0, 0]); if (p.hw !== H) { p.hw = H; H[0][6] = H[1][6] = 0; p.grip = G; G[0] = G[1] = 0; } const h = H[s]; h[0] = dx; h[1] = dy; h[2] = dz; h[3] = nx; h[4] = ny; h[5] = nz; h[6] = w; G[s] = g * w;
}

/** where the palm ended up after a grab */
export function palmOf(p, s, o) { const b = s ? 6 : 4, h = p.hwb && p.hw && p.hwb[s], k = p.sc || 1; if (!h || h[6] < .01) return at(p.M, b, HAND[s], o); at(p.M, b, WRIST[s], o); const a = .088 * k, c = .030 * k; o[0] += h[0] * a + h[3] * c; o[1] += h[1] * a + h[4] * c; o[2] += h[2] * a + h[5] * c; return o; }
