// The island: ground heights, surfaces, water, walls, roads and footpaths. No drawing in here.
import { clamp, lerp, sstep, Grid, Path } from './util.js';
import { Solid } from './solid.js';
export const STREET = 0, PAVE = 1, GRASS = 2, SAND = 3, WOOD = 4, SOIL = 5, POOL = 6, WATER = 7;
const RAD = (x, z, R, r) => { const px = x - (R[0] + R[1]) / 2, pz = z - (R[2] + R[3]) / 2, q = px < 0 ? (pz < 0 ? r[0] : r[3]) : (pz < 0 ? r[1] : r[2]), qx = Math.abs(px) - (R[1] - R[0]) / 2 + q, qz = Math.abs(pz) - (R[3] - R[2]) / 2 + q; return Math.min(Math.max(qx, qz), 0) + Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - q; };
const Q = { x: 0, z: 0, nx: 0, nz: 0, lx: 0, lz: 0 }, Q2 = { x: 0, z: 0, nx: 0, nz: 0, lx: 0, lz: 0 };
export class World {
  constructor(rec) {
    this.mesh = new Solid(); const P = this.plan = {}; for (const r of rec) Object.assign(P, r);
    this.h0 = P.h0; this.sea = P.sea; this.pondY = P.pond; this.bounds = P.world;
    const S = P.surf, s = this.sm = new Uint8Array(S.nx * S.nz); for (let i = 0, o = 0; i < S.d.length; i += 2) { s.fill(S.d[i], o, o + S.d[i + 1]); o += S.d[i + 1]; } this.snx = S.nx; this.snz = S.nz;
    this.hg = Int16Array.from(P.hg.d); this.pg = Int16Array.from(P.pg.d); this.park = P.blocks.find(b => b.id === 'park');
    this.blockAt = new Int8Array(P.surf.nx * P.surf.nz).fill(-1); P.blocks.forEach((b, i) => { for (let z = Math.floor(b.r[2]) - 1; z <= b.r[3] + 1; z++) for (let x = Math.floor(b.r[0]) - 1; x <= b.r[1] + 1; x++) { const k = this.cell(x + .5, z + .5); if (k >= 0) this.blockAt[k] = i; } });
    this.decks = P.decks; this.ramps = P.ramps.map(r => ({ x: r[0], z: r[1], h: r[2], c: Math.cos(r[2]), s: Math.sin(r[2]), L: r[3], w: r[4], y0: r[5], y1: r[6] }));
    this.solids = P.solids.map((q, i) => ({ i, x: q[0], z: q[1], hx: q[2], hz: q[3], c: Math.cos(q[4]), s: Math.sin(q[4]), top: q[5], y0: q[6], ramp: q[7], round: q[3] === 0 }));
    this.sg = new Grid(8); for (const q of this.solids) { const e = q.round ? q.hx : 0, ex = q.round ? e : Math.abs(q.c) * q.hx + Math.abs(q.s) * q.hz, ez = q.round ? e : Math.abs(q.s) * q.hx + Math.abs(q.c) * q.hz; this.sg.add(q, q.x - ex, q.z - ez, q.x + ex, q.z + ez); }
    this.lanes = P.lanes.map((l, i) => ({ i, a: l.a, b: l.b, arm: l.d, v: l.v, next: l.n, path: new Path(l.p), cars: [] }));
    this.conn = P.conn.map((c, i) => ({ i, l: c.l, m: c.m, n: c.n, t: c.t, v: c.v, x: new Set(c.x), path: new Path(c.p), by: null }));
    this.nodes = P.nodes.map((n, i) => ({ i, x: n.p[0], z: n.p[1], sig: n.sig, held: [], wait: [] }));
    const F = P.fn; this.fn = []; for (let i = 0; i < F.length; i += 2) this.fn.push({ i: i / 2, x: F[i], z: F[i + 1], e: [] });
    this.fe = []; for (let i = 0; i < P.fe.length; i += 5) { const e = { i: i / 5, a: P.fe[i], b: P.fe[i + 1], k: P.fe[i + 2], w: P.fe[i + 3], j: P.fe[i + 4] }, a = this.fn[e.a], b = this.fn[e.b]; e.len = Math.hypot(b.x - a.x, b.z - a.z); this.fe.push(e); a.e.push(e); b.e.push(e); }
    // which way traffic on a crossing runs: 0 east-west road, 1 north-south road
    for (const e of this.fe) if (e.k === 1) { const a = this.fn[e.a], b = this.fn[e.b]; e.ns = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? 1 : 0; e.mx = (a.x + b.x) / 2; e.mz = (a.z + b.z) / 2; }
  }
  cell(x, z) { const i = Math.floor(x - this.bounds[0]), j = Math.floor(z - this.bounds[2]); return i < 0 || j < 0 || i >= this.snx || j >= this.snz ? -1 : j * this.snx + i; }
  surf(x, z) { const k = this.cell(x, z); return k < 0 ? WATER : this.sm[k]; }
  bil(g, d, x, z) { const u = clamp((x - g.x0) / g.s, 0, g.nx - 1.001), v = clamp((z - g.z0) / g.s, 0, g.nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * g.nx + i; return (lerp(lerp(d[k], d[k + 1], a), lerp(d[k + g.nx], d[k + g.nx + 1], a), b)) / 100; }
  /** ground without bridges, piers and ramps; the kerb is a short slope so wheels roll over it */
  base(x, z) {
    const O = this.plan.out, d = RAD(x, z, O.r, O.rad); if (d > -.02) return d > 3 ? this.bil(this.plan.hg, this.hg, x, z) : this.h0 * sstep(-.02, .12, d);
    const k = this.cell(x, z), b = k < 0 ? -1 : this.blockAt[k]; if (b < 0) return 0; const B = this.plan.blocks[b], e = -RAD(x, z, B.r, B.rad); if (e < -.02) return 0; const c = sstep(-.02, .12, e); return B === this.park ? (e > 4 ? this.bil(this.plan.pg, this.pg, x, z) : this.h0 * c) : this.h0 * c;
  }
  /** height of the best footing not far above `y` */
  height(x, z, y = 0) {
    let h = this.base(x, z); const lim = y + .75;
    for (const d of this.decks) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) { const t = (z - d.z0) / (d.z1 - d.z0), q = d.t ? d.ya + d.yb * Math.sin(Math.PI * t) : lerp(d.ya, d.yb, t); if (q <= lim && q > h) h = q; }
    for (const r of this.ramps) { const dx = x - r.x, dz = z - r.z, u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c; if (u > -r.L / 2 && u < r.L / 2 && Math.abs(v) < r.w / 2) { const q = lerp(r.y0, r.y1, u / r.L + .5); if (q <= lim && q > h) h = q; } }
    return h;
  }
  /** little platforms on the roofs of the homes */
  setTops(L) { this.tops = new Grid(8); for (const t of L) this.tops.add(t, t.x - 1.6, t.z - 1.6, t.x + 1.6, t.z + 1.6); }
  topAt(x, z, y) { let h = -99; const L = this.tops.at(x, z); if (L) for (const t of L) { const dx = x - t.x, dz = z - t.z; if (t.y < y && t.y > h && Math.abs(dx * t.c + dz * t.s) < t.hx && Math.abs(-dx * t.s + dz * t.c) < t.hz) h = t.y; } return h; }
  /** best footing including roofs, awnings and balconies */
  ground(x, z, y = 0) { const h = this.height(x, z, y); if (!this.mesh.ready || y < h - .3) return h; let f = this.mesh.floor(x, z, y + .12); if (this.tops && y > h + 2.4) { const t = this.topAt(x, z, y + .3); if (t > f) f = t; } return f > h ? f : h; }
  /** is somebody at height y here standing on a building? */
  roof(x, z, y) { if (!this.mesh.ready) return false; const b = this.base(x, z); if (y < b + 1.05) return false; const f = this.mesh.floor(x, z, y + .35); return f > b + 1 && y - f < 1.1; }
  onDeck(x, z) { for (const d of this.decks) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) return true; return false; }
  onRamp(x, z, m = 0) { for (let i = 0; i < this.ramps.length; i++) { const r = this.ramps[i], dx = x - r.x, dz = z - r.z; if (Math.abs(dx * r.c + dz * r.s) < r.L / 2 + m && Math.abs(-dx * r.s + dz * r.c) < r.w / 2 + m) return i; } return -1; }
  /** water level here, or -99 */
  water(x, z) { const s = this.surf(x, z); if (s === POOL) return .02; if (s !== WATER) return -99; const p = this.park.r; return x > p[0] && x < p[1] && z > p[2] && z < p[3] ? this.pondY : this.sea; }
  /** push a circle out of the walls. o={x,z}; returns true when it touched something, normal in o.nx,o.nz */
  push(o, r, y = 0, tall = 1.2) {
    let hit = false; this.sg.each(o.x - r, o.z - r, o.x + r, o.z + r, q => {
      if (y > q.top - .25 || y + tall < q.y0) return; if (q.ramp >= 0 && this.onRamp(o.x, o.z) === q.ramp && y > .3) return; const dx = o.x - q.x, dz = o.z - q.z;
      if (q.round) { const d = Math.hypot(dx, dz), m = r + q.hx; if (d < m && d > 1e-6) { o.nx = dx / d; o.nz = dz / d; o.x = q.x + o.nx * m; o.z = q.z + o.nz * m; hit = true; } return; }
      const u = dx * q.c + dz * q.s, v = -dx * q.s + dz * q.c, cu = clamp(u, -q.hx, q.hx), cv = clamp(v, -q.hz, q.hz); let nu = u - cu, nv = v - cv, d = Math.hypot(nu, nv);
      if (d >= r) return; if (d > 1e-6) { nu /= d; nv /= d; const k = r - d; o.x += (nu * q.c - nv * q.s) * k; o.z += (nu * q.s + nv * q.c) * k; } else { const a = q.hx - Math.abs(u), b = q.hz - Math.abs(v); if (a < b) { nu = Math.sign(u) || 1; nv = 0; o.x += nu * q.c * (a + r); o.z += nu * q.s * (a + r); } else { nu = 0; nv = Math.sign(v) || 1; o.x -= nv * q.s * (b + r); o.z += nv * q.c * (b + r); } }
      o.nx = nu * q.c - nv * q.s; o.nz = nu * q.s + nv * q.c; hit = true;
    }); return hit;
  }
  /** somebody upright came from (ox,oz) and now stands at p: put them where a body really fits. never through a wall. returns true when something was in the way; its direction is in p.nx, p.nz */
  fit(p, ox, oz, r = .27, tall = 1.70, knee = .42) {
    const M = this.mesh; if (!M.ready) return this.push(p, r, p.y + .1); const cross = () => { const dx = p.x - ox, dz = p.z - oz; if (dx * dx + dz * dz < .02) return false; for (const h of [knee + .12, tall * .6, tall - .08]) if (M.free(ox, p.y + h, oz, p.x, p.y + h, p.z) < 1) return true; return false; };
    let hit = false; if (cross()) { p.nx = M.hit.nx; p.nz = M.hit.nz; const l = Math.hypot(p.nx, p.nz) || 1; p.nx /= l; p.nz /= l; p.x = ox; p.z = oz; hit = true; } Q.x = p.x; Q.z = p.z; Q.lx = ox; Q.lz = oz; Q.nx = p.nx || 0; Q.nz = p.nz || 0; const s = M.clear(Q, r, p.y + knee, p.y + tall); if (!s) return hit; if (s === 1) { p.x = Q.x; p.z = Q.z; p.nx = Q.nx; p.nz = Q.nz; if (!cross()) return true; }
    // no room there: stay where it was, if that was any better
    const nx = ox - p.x, nz = oz - p.z, l = Math.hypot(nx, nz); if (l > 1e-5) { p.nx = nx / l; p.nz = nz / l; } p.x = ox; p.z = oz; return true;
  }
  /** wedged in somewhere (thrown behind a table, say): the nearest spot on this side of the wall with room to stand */
  ease(p, r = .27, tall = 1.70, knee = .42) { const M = this.mesh, q = { x: 0, z: 0, lx: 0, lz: 0 }, x0 = p.x, z0 = p.z; for (let d = 0; d < 1.9; d += .11) for (let i = 0; i < (d ? 14 : 1); i++) { const a = i * .4488 + d * 3, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d; q.x = q.lx = x; q.z = q.lz = z; if (M.clear(q, r, p.y + knee, p.y + tall) === 2 || Math.hypot(q.x - x, q.z - z) > .3) continue; const X = q.x, Z = q.z; q.lx = X; q.lz = Z; if (M.clear(q, r, p.y + knee, p.y + tall) !== 0) continue; if (Math.abs(this.ground(X, Z, p.y + .5) - p.y) > .7) continue; if (Math.hypot(X - x0, Z - z0) > .05 && (M.free(x0, p.y + tall * .6, z0, X, p.y + tall * .6, Z) < 1 || M.free(x0, p.y + tall - .08, z0, X, p.y + tall - .08, Z) < 1)) continue; p.x = X; p.z = Z; return true; } return false; }
  /** room for a body of radius r and height tall right here, on level ground? */
  roomy(X, Y, Z, r, tall, wet) { const M = this.mesh, q = Q2; if (!wet && this.water(X, Z) > -90 && this.water(X, Z) > Y - .2) return false; for (let k = 0; k < 8; k++) { const a = k * .7854, y = this.ground(X + Math.cos(a) * r * .8, Z + Math.sin(a) * r * .8, Y + .7); if (Math.abs(y - Y) > (r > 1 ? .7 : .45)) return false; } if (!M.ready) { q.x = X; q.z = Z; return !this.push(q, r, Y + .1, tall); } q.x = q.lx = X; q.z = q.lz = Z; if (M.clear(q, r, Y + .5, Y + tall) !== 0) return false; return !M.within(X, Y + 1, Z); }
  /** a free place to stand near (x, y, z), on the same floor and on the same side of the walls. o.a: the best direction, o.eye: from where it should be seen, o.d0/o.d1: how far, o.ok: one more test. null when there is none */
  spot(x, y, z, r, tall, o = {}) {
    const M = this.mesh, d0 = o.d0 ?? r + .8, d1 = o.d1 ?? 8, E = o.eye; let b = null, bs = 1e9; for (let d = d0; d <= d1; d += .75) { if (b && (d - d0) * .8 > bs) break; for (let i = 0; i < 16; i++) { const da = ((i & 1 ? 1 : -1) * ((i + 1) >> 1)) * .3927, a = (o.a || 0) + da, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; let s = (d - d0) * .8 + Math.abs(da) * .9; if (s >= bs) continue; const Y = this.ground(X, Z, y + .7); if (Math.abs(Y - y) > (o.dy ?? .7)) continue; if (o.ok && !o.ok(X, Y, Z)) continue; if (!this.roomy(X, Y, Z, r, tall, o.wet)) continue; if (M.ready && !o.through && M.free(x, y + 1.1, z, X, Y + Math.min(1.1, tall * .7), Z) < 1) continue; if (E && M.ready && M.free(E.x, E.y, E.z, X, Y + tall * .6, Z) < 1) s += 9; if (s < bs) { bs = s; b = { x: X, y: Y, z: Z, seen: s < 9 }; } } } return b;
  }
  /** the same for a longer way, in small steps */
  walk(p, dx, dz, r, tall, knee) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12)); let hit = false; const X = p.x, Z = p.z; for (let i = 0; i < n; i++) { const ox = p.x, oz = p.z; p.x += dx / n; p.z += dz / n; if (this.fit(p, ox, oz, r, tall, knee)) hit = true; } if (hit) { if (!(p.nofit > 0)) { p.nofit = 0; p.nfw = 0; p.nfx = X; p.nfz = Z; } p.nfw += Math.hypot(dx, dz); if (++p.nofit > 44) { p.nofit = 0; if (p.nfw > .02 && Math.hypot(p.x - p.nfx, p.z - p.nfz) < p.nfw * .22) this.ease(p, r, tall, knee); } } else p.nofit = 0; return hit; }
  /** inside the outline of a house? */
  boxed(x, z) { let r = false; this.sg.each(x, z, x, z, q => { if (q.round || q.open) return; const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c + dz * q.s) < q.hx && Math.abs(-dx * q.s + dz * q.c) < q.hz) { r = true; return true; } }); return r; }
  /** somewhere nobody was meant to be */
  lost(x, y, z) { return this.mesh.ready && this.boxed(x, z) && this.mesh.within(x, y + 1, z); }
  /** first wall along a ray, as a distance; used by the camera */
  ray(x, y, z, dx, dy, dz, max) {
    let best = max; const x1 = x + dx * max, z1 = z + dz * max; this.sg.each(Math.min(x, x1), Math.min(z, z1), Math.max(x, x1), Math.max(z, z1), q => {
      const ox = x - q.x, oz = z - q.z; let t0 = 0, t1 = best; const top = q.top, lo = q.y0; if (Math.abs(dy) > 1e-6) { let a = (lo - y) / dy, b = (top - y) / dy; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); } else if (y < lo || y > top) return; if (t0 > t1) return;
      if (q.round) { const A = dx * dx + dz * dz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - q.hx * q.hx, D = B * B - A * C; if (D < 0 || A < 1e-9) return; const a = (-B - Math.sqrt(D)) / A, b = (-B + Math.sqrt(D)) / A; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
      else { const u = ox * q.c + oz * q.s, v = -ox * q.s + oz * q.c, du = dx * q.c + dz * q.s, dv = -dx * q.s + dz * q.c; for (const [o, d, h] of [[u, du, q.hx], [v, dv, q.hz]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) return; } else { let a = (-h - o) / d, b = (h - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); } } }
      if (t0 < t1 && t0 < best && (t0 > 1e-6 || !this.skipIn)) best = t0;
    }); return best;
  }
  district(x, z) { const O = this.plan.out, L = this.plan.places; if (L) { if (L.farm && x > -43 && x < 63 && z < -209.5 && z > -246) return 'Buttercup Farm'; if (L.police && Math.hypot(x - L.police.door[0], z - L.police.door[1]) < 15 || L.police && x > L.police.yard[0] - 22 && x < L.police.yard[1] + 1 && z > L.police.yard[2] && z < L.police.yard[3] + 1) return 'Police Station'; const J = L.comet; if (J && x > J.box[0] && x < J.box[2] + 4 && z > J.box[1] && z < J.box[3]) return 'Comet Park'; } if (RAD(x, z, O.r, O.rad) > 0) return z > 200 ? (x > 24 && x < 68 && z > 215 ? 'Anchor Pier' : 'Sunny Sands') : z < -196 && x < -250 ? 'Lighthouse Point' : 'Seaside Walk'; const k = this.cell(x, z), b = k < 0 ? -1 : this.blockAt[k]; if (b < 0) return null; return NAMES[this.plan.blocks[b].id] || ({ h: 'Maple Hills', t: 'Downtown', o: 'Old Town' })[this.plan.blocks[b].id[0]]; }
}
const NAMES = { park: 'Linden Park', mall: 'Big Basket Market', yard: 'The Stunt Yard', field: 'Stadium Field', fuel: 'Fizz Fuel', plaza: 'Clock Plaza', fun: 'The Funfair' };
