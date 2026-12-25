// Bodies on vehicles: hands on the wheel, feet on the pegs, and everybody else wherever they found a place.
import { clamp, lerp, sstep } from './util.js';
import * as P from './pose.js';
import { at, mix, lean, bend, make, secs, fk, euler, gait, CURL } from './clips.js';
import { step as plant, grab, palmOf } from './ik.js';
import { put } from './anim.js';
const X = make(), Y = make(), a0 = [0, 0, 0], a1 = [0, 0, 0], N = new Float64Array(9), R = new Float64Array(9), PI = Math.PI;
export const pt = (M, x, y, z, o) => { o[0] = M[0] * x + M[1] * y + M[2] * z + M[3]; o[1] = M[4] * x + M[5] * y + M[6] * z + M[7]; o[2] = M[8] * x + M[9] * y + M[10] * z + M[11]; return o; };
/** turn a point with the handlebar */
export function barred(t, a, x, y, z, o) { const S = t.st, ux = S[2], uy = S[3], dx = x - S[0], dy = y - S[1], b = -a, c = Math.cos(b), s = Math.sin(b), d = dx * ux + dy * uy; o[0] = S[0] + dx * c + uy * z * s + ux * d * (1 - c); o[1] = S[1] + dy * c - ux * z * s + uy * d * (1 - c); o[2] = z * c + (ux * dy - uy * dx) * s; return o; }
const loop = (o, k, t, r = 1) => at(o, k, t * r / secs(k)), flat = X => { X[60] = X[61] = X[62] = 0; return X; };
export const scaleOf = (p, t, S) => S && S.out ? Math.min(p.sc, 1.03) : clamp(p.sc * (t.sk || (t.open || t.big ? .98 : .95)), .5, t.open ? 1.03 : .93);
/** the shape of a body in a place (before hands and feet find their things) */
export function shapeOf(X, p, c, S, si, t) {
  const d = c.t, st = clamp(p.steer || 0, -1, 1), sp = c.speed, k = si ? S.k : d.st ? 'bars' : 'wheel', fun = c.hold > .2, sc = p.temper === 'scared' || p.temper === 'crier' || p.temper === 'drama';
  switch (k) {
    case 'wheel': loop(X, 'drive', t); flat(X); lean(X, 0, 0, d.open || d.big ? .05 : .10, 0); lean(X, 1, st * .05, 0, st * .05); lean(X, 2, st * .30, .02 + .01 * Math.sin(t * 3), 0); break;
    case 'bars': { const L = d.two ? { bicycle: -.24, scooter: -.05, moto: -.34 - .26 * clamp(sp / 30, 0, 1) }[d.model] : d.quad ? -.20 : -.04; loop(X, 'sit', t); flat(X); lean(X, 0, 0, L * .5, 0); lean(X, 1, st * .06, L * .55, 0); lean(X, 2, st * .25, -L * .8, 0); break; }
    case 'pil': loop(X, 'sit', t + p.k); flat(X); lean(X, 0, 0, -.08, 0); lean(X, 1, 0, -.10, 0); lean(X, 2, .45 * Math.sin(t * .5 + p.k), .08, 0); lean(X, 7, 0, 0, -.30); lean(X, 10, 0, 0, .30); break;
    case 'bed': loop(X, 'floor', t + p.k); X[60] = X[62] = 0; break;
    case 'stand': case 'back': case 'side': loop(X, p.f ? 'idleF' : 'idleM', t + p.k); X[60] = X[62] = 0; lean(X, 0, 0, k === 'stand' ? -.10 : -.04, 0); lean(X, 2, .3 * Math.sin(t * .6 + p.k), .05, 0); break;
    case 'flag': { const g = sstep(3, 10, sp); loop(X, 'stand', t); flat(X); const w = Math.sin(t * 9 + p.k) * .16 * g; lean(X, 1, w * .4, .10 * g, 0); lean(X, 2, 0, .75 * g, 0); lean(X, 7, 0, w + .10 * g, -.06); lean(X, 10, 0, -w + .10 * g, .06); lean(X, 8, 0, -.18 * g - Math.abs(w), 0); lean(X, 11, 0, -.18 * g - Math.abs(w), 0); break; }
    default: { loop(X, sp < 5 && p.id % 2 ? 'sitTalk' : 'sit', t + p.k); flat(X); lean(X, 2, .4 * Math.sin(t * .45 + p.k), .03, 0); if (k === 'sh') { lean(X, 7, 0, .12, -.30); lean(X, 10, 0, .12, .30); } else if (k === 'seat' && d.hinge) lean(X, 0, 0, .12, 0); }
  }
  if (k === 'seat' && fun && sc) { put(X, 3, 0, 1.0, 1.1); put(X, 5, 0, 1.0, -1.1); put(X, 4, 0, .3, 0); put(X, 6, 0, .3, 0); } else if (fun && si && k !== 'flag' && !sc && (k === 'seat' && d.open || k === 'hood' || k === 'roof' || k === 'boot' || k === 'lap')) { put(X, 3, 0, .2, 1.95); put(X, 5, 0, .2, -1.95); } return X;
}
/** turn and place the finished bones: hips at S */
export function settle(p, c, M, S, si, t, W, k) {
  const d = c.t, kind = si ? S.k : '', m = N; for (let i = 0; i < 3; i++) { const b = 1 / (Math.hypot(M[0], M[4], M[8]) || 1), g = 1 / (Math.hypot(M[1], M[5], M[9]) || 1); m[i * 3] = M[i * 4] * b; m[i * 3 + 1] = M[i * 4 + 1] * g; m[i * 3 + 2] = M[i * 4 + 2] * b; }
  const yw = S.r || 0, pi = kind === 'flag' ? lerp(.12, 1.42, sstep(3, 10, c.speed)) : 0, cy = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pi), sp = Math.sin(pi); for (let r = 0; r < 3; r++) { const x = m[r * 3], y = m[r * 3 + 1], z = m[r * 3 + 2], fx = x * cy + z * sy, fz = -x * sy + z * cy; R[r * 3] = fx * cp - y * sp; R[r * 3 + 1] = fx * sp + y * cp; R[r * 3 + 2] = fz; }
  let hy = .95, sx = S[0], sY = S[1], sz = S[2]; if (kind === 'bed') hy = 0; else if (kind === 'stand' || kind === 'back' || kind === 'side') { hy = 0; if (kind === 'side') sz += S.s * .06; } else if (kind === 'flag') { /* the hands stay, the body streams out behind */ sx = S[0] - .40 - .52 * sp * k; sY = S[1] + .10 + .30 * cp - .52 * cp * k + .10 * sp; hy = .95; if (c.speed < 3) sY = Math.max(sY, .92 * k); }
  pt(M, sx, sY, sz, a0); fk(p.M, p.Q, p.bd[9] * .6, p.bd[10] * .6); P.world(p.M, R, a0[0] - R[1] * hy * k, a0[1] - R[4] * hy * k, a0[2] - R[7] * hy * k, 0, k); return R;
}
/** hands and feet on what they hold. w: how far along they are */
export function limbs(p, c, M, S, si, t, W, k, w = 1) {
  const d = c.t, X0 = N[0], Y0 = N[3], Z0 = N[6], X1 = N[1], Y1 = N[4], Z1 = N[7], X2 = N[2], Y2 = N[5], Z2 = N[8], kind = si ? S.k : '', fw = Math.cos(S.r || 0), fr = Math.sin(S.r || 0); /** in the frame of the car */ const hold = (s, x, y, z, dx, dy, dz, nx, ny, nz, q, g = .85) => { pt(M, x, y, z, a1); grab(p, s, a1[0], a1[1], a1[2], X0 * dx + X1 * dy + X2 * dz, Y0 * dx + Y1 * dy + Y2 * dz, Z0 * dx + Z1 * dy + Z2 * dz, X0 * nx + X1 * ny + X2 * nz, Y0 * nx + Y1 * ny + Y2 * nz, Z0 * nx + Z1 * ny + Z2 * nz, q * w, g, (s ? 1 : -1) * X2 * .7 - X1 * .8 - X0 * .2, (s ? 1 : -1) * Y2 * .7 - Y1 * .8 - Y0 * .2, (s ? 1 : -1) * Z2 * .7 - Z1 * .8 - Z0 * .2); }, foot = (s, x, y, z, q = 1) => { pt(M, x, y, z, a1); plant(p.M, s ? 10 : 7, a1[0], a1[1], a1[2], q * w, (X0 * fw + X2 * fr) * .5 + X1 * .8 + (X2 * fw - X0 * fr) * (s ? .2 : -.2), (Y0 * fw + Y2 * fr) * .5 + Y1 * .8 + (Y2 * fw - Y0 * fr) * (s ? .2 : -.2), (Z0 * fw + Z2 * fr) * .5 + Z1 * .8 + (Z2 * fw - Z0 * fr) * (s ? .2 : -.2)); };
  if (!si) {
    if (d.st) { const a = c.steer * (d.quad || d.tri ? .75 : 1), g = d.grips, off = p.arm && p.raise > .3; for (const s of [0, 1]) { if (off && (s || d.two === 0)) continue; barred(d, a, g[0], g[1], g[2] * (s ? 1 : -1), a0); hold(s, a0[0], a0[1], a0[2], .95, -.16, -(s ? 1 : -1) * .18, -.16, -.98, 0, 1); } legs(p, c, M, W, foot); return; }
    const h = d.whl; if (h) { const a = clamp(c.steer * 1.55, -1.1, 1.1), si2 = Math.sin(h[2]), co = Math.cos(h[2]), off = p.arm && p.raise > .3; for (const s of [0, 1]) { if (off && s === (p.gs ?? 0)) continue; const e = s ? 1 : -1, f = .30 - e * a, cf = Math.cos(f), sf = Math.sin(f); hold(s, h[0] + h[3] * sf * si2, h[1] + h[3] * sf * co, S[2] + e * h[3] * cf, co * .95, -si2 + .25, -e * .1, -sf * si2, -sf * co, -e * cf, 1); } }
    seatFeet(d, S, k, foot, 1); return;
  }
  if (p.cuffed && kind === 'seat') { const q = p.kickT > 0 ? Math.sin(Math.min(1, p.kickT / .26) * PI) : 0, e = S[2] < 0 ? -1 : 1; for (const s of [0, 1]) hold(s, S[0] + .30, S[1] + .16, S[2] + (s ? .05 : -.05), .7, -.2, s ? -.5 : .5, 0, -.3, s ? -1 : 1, 1, .7); const F = S[0] + .52 * k; foot(0, lerp(F, S[0] + .30, q), lerp(d.fl + .01, S[1] + .02, q), lerp(S[2] - .11, e * (d.w - .22), q)); foot(1, lerp(F + .04, S[0] + .42, q), lerp(d.fl + .01, S[1] + .12, q), lerp(S[2] + .11, e * (d.w - .20), q)); return; }
  switch (kind) {
    case 'seat': if (d.id !== 'bus' && d.id !== 'fire') seatFeet(d, S, k, foot, 0); return;
    case 'pil': { const D = d.seat, fun = c.hold > .2 && !(p.temper === 'scared'); for (const s of [0, 1]) { const e = s ? 1 : -1; hold(s, D[0] + .13, D[1] + .20, e * .125, .55, -.1, -e * .8, -.75, 0, -e * .3, fun ? 0 : 1, .25); foot(s, S[0] + .22, d.quad ? .46 : .36, e * (d.quad ? .30 : .20)); } return; }
    case 'stand': for (const s of [0, 1]) { const e = s ? 1 : -1; if (S.g) hold(s, S.g[0], S.g[1], S[2] + e * S.g[2], .95, 0, 0, 0, -1, 0, 1, .3); else { const B = d.pal[0]; hold(s, B[0] - .02, B[1] + .52, e * .15, .85, -.4, 0, .2, -.95, 0, 1, .5); } foot(s, S[0] + (s ? .06 : -.06), S[1] + .015, S[2] + e * (d.two ? .13 : .16)); } return;
    case 'back': for (const s of [0, 1]) { const e = s ? 1 : -1; hold(s, S.g[0], S.g[1], S[2] + e * S.g[2], .25, .95, 0, .98, -.2, 0, 1, .7); foot(s, S[0] + .06, S[1] + .015, S[2] + e * .13); } return;
    case 'side': for (const s of [0, 1]) { const e = s ? 1 : -1; hold(s, S.g[0] + e * S.s * .20, S.g[1], S.s * .28, .7, .3, -S.s * .7, .1, -.7, -S.s * .7, 1, .8); foot(s, S[0] + (s ? .10 : -.10), S[1] + .015, S[2] + e * .05); } return;
    case 'flag': for (const s of [0, 1]) hold(s, S[0], S[1], (s ? 1 : -1) * .13, .98, .1, 0, 0, -1, 0, 1, 1); if (c.speed < 3) for (const s of [0, 1]) { pt(M, S[0] - .62, 0, (s ? 1 : -1) * .10, a0); const g = W ? W.height(a0[0], a0[2], c.y + .5) : c.y; plant(p.M, s ? 10 : 7, a0[0], g + .012, a0[2], 1 - sstep(1.5, 3, c.speed)); } return;
    case 'sh': for (const s of [0, 1]) { const e = s ? 1 : -1; hold(s, S[0] + .10, S[1] + .02, e * .10, .8, -.6, -e * .3, 0, -.4, -e, 1, .15); foot(s, S[0] + .24, S[1] - .60, e * .13); } return;
    case 'bed': return;
    case 'cross': foot(1, S[0] + .16, .50, -.36); foot(0, S[0] - .04, .52, -.34); hold(1, .24, 1.085, -.10, .9, -.1, 0, -.1, -1, 0, 1, .9); hold(0, d.seat[0] + .13, d.seat[1] + .24, -.10, -.6, 0, .5, .3, 0, .9, 1, .2); return;
  }
  if (S.f) for (const s of [0, 1]) { const e = s ? 1 : -1, back = S.r ? Math.cos(S.r) < 0 : 0, sw = kind === 'hood' || kind === 'boot' ? .05 * Math.sin(t * 3 + s * 2 + p.k) : 0; foot(s, S.f[0] + sw, S.f[1], S[2] + (back ? -e : e) * S.f[2]); } if (S.g && !(c.hold > .2 && p.temper !== 'scared' && S.k !== 'bar')) for (const s of [0, 1]) { const e = (s ? 1 : -1) * (S.r && Math.cos(S.r) < 0 ? -1 : 1); hold(s, S.g[0], S.g[1], S[2] + e * S.g[2], S.k === 'bar' || S.k === 'lap' || S.k === 'cross' ? .9 : -.3, 0, S.k === 'bar' || S.k === 'lap' ? 0 : e * .9, 0, -1, 0, 1, .2); }
}
/** feet on the floor in front of a seat, as far as the legs go */
function seatFeet(d, S, k, foot, drv) { const fy = d.hinge ? d.fl : S[1] - .42, dy = S[1] - fy - .085 * k, L = .745 * k, dx = Math.sqrt(Math.max(.05, L * L - dy * dy)) + .03, z = S[2]; foot(0, S[0] + dx * (drv ? .93 : 1), fy + .012, z - .11 * k); foot(1, S[0] + dx, fy + (drv ? .05 : .012), z + .10 * k); }
function legs(p, c, M, W, foot) {
  const d = c.t, C = d.crank; if (C) { const f = c.crank, r = C[2]; for (const s of [0, 1]) { const e = s ? 1 : -1, x = C[0] + e * r * Math.cos(f), y = C[1] - e * r * Math.sin(f); if (!s && c.foot > .02) { groundFoot(p, c, M, W, c.foot, x, y, C[3]); continue; } foot(s, x - .06, y + .018, e * C[3]); } return; }
  const g = d.peg; for (const s of [0, 1]) { if (!s && d.two && c.foot > .02) { groundFoot(p, c, M, W, c.foot, g[0], g[1], g[2]); continue; } foot(s, g[0], g[1] + .012, (s ? 1 : -1) * g[2]); }
}
function groundFoot(p, c, M, W, w, x, y, z) { pt(M, x, y + .015, -z, a1); const d = c.t, u = d.seat[0] + .16, v = -.27, X = c.x + Math.cos(c.h) * u - Math.sin(c.h) * v, Z = c.z + Math.sin(c.h) * u + Math.cos(c.h) * v, G = W ? W.height(X, Z, c.y + .3) : c.y; plant(p.M, 7, lerp(a1[0], X, w), lerp(a1[1], G + .012, w) + Math.sin(PI * w) * .06, lerp(a1[2], Z, w), 1); }
/** the whole body in its place, hands and feet where they belong. fine: how much of the way to go this time */
export function seated(p, c, M, si, t, W, fine) {
  const d = c.t, S = si ? d.pal[si - 1] : d.seat; if (!S) return; const k = scaleOf(p, d, si ? S : null); shapeOf(X, p, c, S, si, t); mix(p.Q, p.Q, X, Math.min(1, fine || 1)); p.hw = p.grip = null; settle(p, c, M, S, si, t, W, k); limbs(p, c, M, S, si, t, W, k); p.gc = 0; if (p.arm && p.raise > .04) armOut(p, c, k); p.x = c.x; p.z = c.z; p.y = c.y; p.key = 'seat';
}
void Y; void bend; void euler; void gait; void CURL;

/** a gun held out of the window, or over the handlebar */
function armOut(p, c, k) {
  const r = sstep(0, 1, p.raise), a = p.ah, pv = p.av, cp = Math.cos(pv), fx = cp * Math.cos(a), fy = Math.sin(pv), fz = cp * Math.sin(a), rx = -Math.sin(a), rz = Math.cos(a), rel = Math.sin(a - c.h), s = p.gs2 = c.t.st ? 1 : rel > .12 ? 1 : rel < -.12 ? 0 : p.gs2 ?? 0, e = s ? 1 : -1, S = P.apply(p.M, 1, [.02, 1.395, .15 * e], a0), kick = p.rcl || 0, d = (.50 - kick * .05) * k; grab(p, s, S[0] + fx * d, S[1] + fy * d + .02, S[2] + fz * d, fx, fy, fz, -rx * e, 0, -rz * e, r, .9, rx * e * .5, -1, rz * e * .5); palmOf(p, s, a1); const g = p.gp || (p.gp = new Float32Array(9)); g[0] = a1[0]; g[1] = a1[1]; g[2] = a1[2]; g[3] = fx; g[4] = fy; g[5] = fz; g[6] = -Math.cos(a) * fy; g[7] = cp; g[8] = -Math.sin(a) * fy; p.gc = p.raise > .3 ? 1 : 0; p.slung = 0;
}
