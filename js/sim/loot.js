// Things that lie about: guns and coins people drop, and the chests on the highest roofs.
import { clamp, lerp, wrap, rng, TAU } from './util.js';
import { GUNS } from './guns.js';
export const SUITN = { gecko: 'Gecko suit', comet: 'Comet Fighter', fox: 'Violet Fox', dino: 'Dino onesie', disco: 'Disco Star', lark: 'Skylark armour' };
let ID = 1;
export class Loot {
  constructor(g) { this.g = g; this.items = []; this.crates = []; this.R = rng((Date.now ? 77 : 77)); this.opened = 0; this.near = null; }
  /** put something on the ground. kind: gun, coin, heart */
  drop(k, x, y, z, o = {}) { const g = this.g; if (this.items.length > 70) this.items.shift(); const q = { id: ID++, k, x, z, y: y + .3, gun: null, n: 1, t: 0, life: k === 'gun' ? 75 : 40, vx: g.R.r(-1.6, 1.6), vz: g.R.r(-1.6, 1.6), vy: 3.4, ...o }; this.items.push(q); return q; }
  /** the highest roofs with a flat place to stand */
  find() {
    const W = this.g.W, M = W.mesh; if (!M.ready) return; const L = W.solids.filter(q => q.top > 9 && q.hx > 2.2 && q.hz > 2.2).sort((a, b) => b.top - a.top), out = []; const flat = (x, z) => { const f = M.floor(x, z, 90); if (!(f > 8)) return null; for (const [a, b] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7], [.5, .5], [-.5, -.5]]) if (Math.abs(M.floor(x + a, z + b, f + 1.2) - f) > .10) return null; if (M.ray(x, f + .2, z, 0, 1, 0, 6) < 6) return null; return f; };
    for (const q of L) { if (out.length >= 26) break; if (out.some(c => Math.hypot(c.x - q.x, c.z - q.z) < 32)) continue; let best = null; for (const [u, v] of [[0, 0], [.5, .4], [-.5, .4], [.5, -.4], [-.5, -.4], [0, .5], [0, -.5], [.6, 0], [-.6, 0]]) { const x = q.x + u * q.hx * q.c - v * q.hz * q.s, z = q.z + u * q.hx * q.s + v * q.hz * q.c, f = flat(x, z); if (f !== null && (!best || f > best.y + .5)) best = { x, z, y: f }; } if (best) out.push(best); }
    this.crates = out.map((c, i) => ({ ...c, i, h: this.R.i(4) * Math.PI / 2 + this.R.r(-.4, .4), open: 0, t2: 0, rare: this.R() < .3, what: null }));
  }
  /** E beside a chest */
  /** the crates are solid */
  push(p, r) { for (const c of this.crates) { if (Math.abs(c.x - p.x) > 1.2 || Math.abs(c.z - p.z) > 1.2 || p.y > c.y + .5 || p.y < c.y - 1.5) continue; const k = Math.cos(c.h), s = Math.sin(c.h), dx = p.x - c.x, dz = p.z - c.z, u = dx * k + dz * s, v = -dx * s + dz * k, cu = clamp(u, -.34, .36), cv = clamp(v, -.48, .48), nu = u - cu, nv = v - cv, d = Math.hypot(nu, nv); if (d >= r || d < 1e-5) continue; const q = (r - d) / d; p.x += (nu * k - nv * s) * q; p.z += (nu * s + nv * k) * q; } }
  open(c) { if (c.open || c.t2 > 0) return; c.open = 1e-3; this.opened++; this.g.stat.chests = (this.g.stat.chests || 0) + 1; c.what = this.g.gifts.roll(); this.g.emit('chest', { x: c.x, y: c.y + .5, z: c.z }); const p = this.g.player.p; p.h = Math.atan2(c.z - p.z, c.x - p.x); }
  step(dt) {
    const g = this.g, P = g.player, p = P.p, W = g.W; if (!this.crates.length && W.mesh.ready) this.find(); const foot = !P.car && P.mode !== 'rag' && P.ko <= 0;
    for (let i = this.items.length - 1; i >= 0; i--) { const q = this.items[i]; q.t += dt; if (q.vy) { q.vy -= 14 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt; W.push(q, .25, q.y); const y = W.ground(q.x, q.z, q.y + .2), w = W.water(q.x, q.z), f = Math.max(y, w > -90 ? w : -99); if (q.y <= f && q.vy < 0) { q.y = f; q.vy = 0; q.vx = q.vz = 0; } } if (q.t > q.life) { this.items.splice(i, 1); continue; } if (q.t < .45) continue; const dx = P.x - q.x, dz = P.z - q.z, d = Math.hypot(dx, dz); if (d < 3.2 && q.k === 'coin' && Math.abs(P.y - q.y) < 2) { q.x += dx * dt * 5; q.z += dz * dt * 5; } if (d < (P.car ? 2.2 : 1.15) && Math.abs(P.y - q.y) < 1.7 && P.mode !== 'jail') { this.items.splice(i, 1); if (q.k === 'gun') { if (GUNS[q.gun]) P.give(q.gun); } else if (q.k === 'coin') { const n = q.n * (P.boost.lucky ? 2 : 1); g.stat.cash = (g.stat.cash || 0) + n; g.emit('coin1', { n, x: q.x, y: q.y + 1, z: q.z }); } else if (q.k === 'heart') { P.hp = Math.min(100, P.hp + 40); g.emit('healed', { x: q.x, y: q.y + 1, z: q.z }); } } }
    let near = null, nd = 1.9; for (const c of this.crates) { if (c.open) { c.open += dt; if (c.open > 1.0 && c.what) { const w = c.what; c.what = null; this.g.gifts.give(w, c); } if (c.open > 5.5) { c.open = 0; c.t2 = 300; c.rare = this.R() < .3; } } else if (c.t2 > 0) c.t2 -= dt; else if (foot) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < nd && Math.abs(c.y - p.y) < 1.2) { nd = d; near = c; } } } this.near = near;
  }
}
