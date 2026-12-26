// The wet side of the picture: boats, fish, spray, drips, footprints and what it looks like under the surface.
import { clamp, TAU } from '../sim/util.js';
const { sin, cos, hypot, min, max } = Math, DUCK = [[1, .82, .20], [1, .60, .78], [.45, .80, .98], [.98, .97, .93]], ROCK = [[.98, .97, .94], [1, .42, .36], [.30, .62, .95], [1, .80, .25]], FISH = [[1, 1, 1], [1, .75, .5], [.7, .9, 1]];
export const SEA = { k_duck: 9, k_rocket: 9, g_fish: 6 };
const M = new Float32Array(12);
/** boats and fish, through the drawer of single things */
export function sea(X, g, eye, t, see) {
  const W = g.water; if (!W) return; for (const b of W.boats) { const d = hypot(b.x - eye.x, b.z - eye.z); if (d > 260 || !see(b.x, b.y + 1, b.z, 3)) continue; const m = W.basis(b), s = b.K.sc, dy = -b.K.d; for (let r = 0; r < 3; r++) { M[r * 4] = m[r * 3] * s; M[r * 4 + 1] = m[r * 3 + 1] * s; M[r * 4 + 2] = m[r * 3 + 2] * s; } const off = b.k === 'duck' ? 0 : -.04; M[3] = b.x + m[1] * dy + m[0] * off; M[7] = b.y + m[4] * dy + m[3] * off; M[11] = b.z + m[7] * dy + m[6] * off; X.put(b.k === 'duck' ? 'k_duck' : 'k_rocket', M, d, (b.k === 'duck' ? DUCK : ROCK)[b.id % 4], true); }
  for (const f of W.fish) { if (f.t < 0 || f.y < f.wl - .5) continue; const p = Math.atan2(f.vy, f.v), c = cos(p), s = sin(p), h = f.h + sin(f.t * 22) * .12; X.put('g_fish', X.frame(f.x, f.y, f.z, -cos(h) * s, c, -sin(h) * s, cos(h) * c, s, sin(h) * c, .95 * f.big), hypot(f.x - eye.x, f.z - eye.z), FISH[f.c], false); }
}
const WHITE = [.88, .96, 1], FOAM = [.93, .98, 1];
/** what the water does when something happens to it. F: effects */
export function seaOn(F, e) {
  const R = F.R; switch (e.t) {
    case 'splash': { const s = e.s; if (s > .9) { const n = Math.round(22 * s); for (let i = 0; i < n; i++) { const a = i / n * TAU + R.r(-.1, .1), v = R.r(2.2, 3.6) * (.6 + s * .45); F.soft(2, e.x + cos(a) * .35 * s, e.y + .05, e.z + sin(a) * .35 * s, cos(a) * v, R.r(4, 7) * (.45 + s * .4), sin(a) * v, WHITE, R.r(.09, .20) * (.7 + s * .4), R.r(.7, 1.3), { gr: 11, dr: .25, a: .85, st: .035 }); } for (let i = 0; i < 8 * s; i++) F.soft(2, e.x + R.r(-.2, .2), e.y + .1, e.z + R.r(-.2, .2), R.r(-.7, .7), R.r(6, 9.5) * (.5 + s * .32), R.r(-.7, .7), FOAM, R.r(.14, .28) * s, R.r(.8, 1.4), { gr: 11, dr: .2, a: .9, st: .05 }); F.T.ripple(e.x + .3, e.z, 1.2); } return; }
    case 'wade': case 'paddle': { const u = e.under; if (u) { seaOn(F, { t: 'bubbles', x: e.x, y: e.y - .9, z: e.z, n: 3, top: e.y }); return; } const n = e.t === 'wade' ? 5 + e.s * 1.2 : 6 + e.s; for (let i = 0; i < n; i++) F.soft(2, e.x + R.r(-.2, .2), e.y + .04, e.z + R.r(-.2, .2), R.r(-1.4, 1.4), R.r(1, 2.2 + e.s * .35), R.r(-1.4, 1.4), WHITE, R.r(.05, .11), R.r(.35, .7), { gr: 10, dr: .3, a: .8, st: .03 }); F.T.ripple(e.x, e.z, e.t === 'wade' ? .34 : .42); return; }
    case 'wake': { const c = cos(e.h), s = sin(e.h), k = min(1, e.v / 14); for (const q of [-1, 1]) for (let i = 0; i < 3 + k * 6; i++) F.soft(2, e.x - s * q * .5 + R.r(-.2, .2), e.y + .05, e.z + c * q * .5 + R.r(-.2, .2), -c * e.v * R.r(.05, .22) - s * q * R.r(.8, 2.2 + k * 2.4), R.r(1.2, 2.4 + k * 3.8), -s * e.v * R.r(.05, .22) + c * q * R.r(.8, 2.2 + k * 2.4), WHITE, R.r(.07, .15 + k * .08), R.r(.45, .9), { gr: 10, dr: .3, a: .8, st: .03 }); if (e.k === 'rocket' && k > .4) for (let i = 0; i < 4; i++) F.soft(2, e.x, e.y + .15, e.z, -c * e.v * .3 + R.r(-.5, .5), R.r(5, 8) * k, -s * e.v * .3 + R.r(-.5, .5), FOAM, R.r(.12, .24), R.r(.7, 1.1), { gr: 11, dr: .2, a: .85, st: .05 }); F.soft(0, e.x, e.y + .05, e.z, 0, 0, 0, FOAM, .8 + k, 1.8, { a: .28, gw: 1.8, dr: 1 }); if (R() < .5) F.T.ripple(e.x, e.z, .3 + k * .4); return; }
    case 'plop': for (let i = 0; i < 12 * e.s + 3; i++) F.soft(2, e.x + R.r(-.1, .1), e.y + .04, e.z + R.r(-.1, .1), R.r(-1.2, 1.2), R.r(1.5, 4) * (.5 + e.s), R.r(-1.2, 1.2), WHITE, R.r(.05, .12), R.r(.4, .8), { gr: 10, dr: .3, a: .85, st: .03 }); F.T.ripple(e.x, e.z, .4); return;
    case 'bubbles': for (let i = 0; i < e.n; i++) F.soft(2, e.x + R.r(-.15, .15), e.y + R.r(-.1, .1), e.z + R.r(-.15, .15), R.r(-.2, .2), R.r(.9, 1.7), R.r(-.2, .2), [.75, .95, 1], R.r(.03, .085), min(2.4, max(.4, (e.top - e.y) / 1.3)), { gr: -.3, dr: .4, a: .55 }); return;
    case 'blast': { const w = F.g.W.water(e.x, e.z); if (w < -90 || Math.abs(e.y - w) > 3.5) return; for (let i = 0; i < 46; i++) F.soft(2, e.x + R.r(-.8, .8), w + .1, e.z + R.r(-.8, .8), R.r(-2.4, 2.4), R.r(9, 17), R.r(-2.4, 2.4), FOAM, R.r(.2, .5), R.r(1.2, 2.3), { gr: 11, dr: .15, a: .9, st: .05 }); for (let k = 0; k < 4; k++) F.T.ripple(e.x + R.r(-1.5, 1.5), e.z + R.r(-1.5, 1.5), 1.2); return; }
    case 'honk2': if (e.k === 'duck') F.soft(7, e.x, e.y + .8, e.z, 0, .8, 0, [1, .9, .4], .25, .8, { a: .9 }); return;
  }
}
/** every frame: drips, wet footprints, balls, and the colour of the deep */
export function seaAir(F, dt, t) {
  const g = F.g, W = g.water, R = F.R; if (!W) return; for (const b of W.balls) if (b.st && hypot(b.x - g.fx, b.z - g.fz) < 90) F.draw('x_ball', b.x, b.y, b.z, b.e, b.r / .07, b.c); for (const p of [g.player.p, ...g.crew.list]) { if (!(p.wet > .06) || p.st === 'swim' || p.sw || p.inCar) continue; if (R() < dt * 16 * p.wet) F.soft(2, p.x + R.r(-.2, .2), p.y + R.r(.5, 1.3) * p.sc, p.z + R.r(-.2, .2), 0, -.4, 0, WHITE, R.r(.025, .05), .5, { gr: 9, dr: 0, a: .7, st: .02 }); if (F.dec && p.st !== 'rider' && p.v > .4 && p.y > -2) { const q = Math.floor(p.ph / Math.PI); if (q !== p.wfp) { p.wfp = q; if (g.W.water(p.x, p.z) < -90) { const s = q & 1 ? 1 : -1; F.dec.add(4 - 4, p.x - sin(p.h) * s * .11, p.y + .012, p.z + cos(p.h) * s * .11, .34, { a: .55 * p.wet, w: 1.6, r: p.h, life: 9 }); } } } }
}
/** true under water: fog of the sea instead of air. c: the camera helper */
export function below(st, cam, night) {
  const U = st.U, d = cam.sub || 0; if (d <= 0) return 0; const k = 1 - night * .85, q = clamp(1 - d * .10, .5, 1); U.uFogC.value.set(.015 * k, .22 * k * q, .30 * k * q); U.uFogD.value = .060; U.uSkyH.value.set(.02 * k, .30 * k, .38 * k); U.uSkyT.value.set(.06 * k, .46 * k, .52 * k); U.uSunC.value.multiplyScalar(.55); return d;
}
void hypot;
