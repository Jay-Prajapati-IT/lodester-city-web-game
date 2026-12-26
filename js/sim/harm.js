// What breaks and who goes flying: dents, smoke, fire and the big bang. House rules: children and old people are never touched, and everybody can be patched up again.
import { clamp, lerp, wrap, TAU } from './util.js';
export class Harm {
  constructor(g) { this.g = g; this.hot = []; this.wrecks = []; }
  // ---- vehicles
  /** closing speed in m/s to points off */
  toll(sp) { return sp < 5 ? 0 : Math.pow(sp - 4.2, 1.42) * 1.05; }
  /** take points off a vehicle; (x,z) is where it was hit */
  car(c, n, by = null, x, z, o = {}) {
    if (c.wreck || c.gone || n <= 0) return; const mine = c === this.g.player.car || c === this.g.player.hold; if (o.soft) n = Math.min(n, Math.max(0, c.hp - c.hpm * .36)); if (n <= 0) return; if (c.jail) n *= .1; if (c.cop && c.driver && !(by && by.isPlayer)) n *= .3; c.hp = Math.max(0, c.hp - n); c.sleep = 0; if (x !== undefined) { const k = Math.cos(c.h), s = Math.sin(c.h), dx = x - c.x, dz = z - c.z, u = dx * k + dz * s, v = -dx * s + dz * k, a = n / c.hpm * 9; if (Math.abs(u) / c.t.f > Math.abs(v) / c.t.w * .92) { if (u > 0) c.zf = Math.min(3, c.zf + a); else c.zr = Math.min(3, c.zr + a); } else if (v < 0) c.zl = Math.min(3, c.zl + a); else c.zs = Math.min(3, c.zs + a); }
    if (c.hp <= 0 && !(c.burn > 0)) this.ignite(c, by, o.now ? .12 : 0);
  }
  /** a hole in tyre i (0 1 front left right, 2 3 rear left right) */
  tyre(c, i, by) { if (c.wreck || c.gone || c.ty[i] || c.t.big && this.g.R() < .5) return false; if (c.t.two) { c.ty[i & 2] = c.ty[(i & 2) + 1] = 1; } else if (c.t.tri && i < 2) c.ty[0] = c.ty[1] = 1; else c.ty[i] = 1; c.flat = c.t.two ? (c.ty[0] ? 1 : 0) + (c.ty[2] ? 1 : 0) : c.ty.reduce((a, b) => a + b, 0); c.sleep = 0; c.vsq -= .8; const o = { x: 0, z: 0 }; c.local(i < 2 ? c.t.xf : c.t.xr, (i & 1 ? 1 : -1) * c.t.zc, o); this.g.emit('tyre', { c, x: o.x, y: c.y + c.t.r, z: o.z, me: c === this.g.player.car, by }); if (by && by.isPlayer) this.g.stat.tyres = (this.g.stat.tyres || 0) + 1; return true; }
  /** it burns: everybody out */
  ignite(c, by, t) {
    const g = this.g; if (c.wreck || c.burn > 0) return; c.burn = t || 5.4; c.cook = by; c.keep = true; this.hot.push(c); g.emit('fire', { c, x: c.x, y: c.y + 1, z: c.z, me: c === g.player.car }); if (c.alarm) c.alarm = 0; const d = c.driver; if (d && !d.isPlayer) this.flee(c);
  }
  /** the driver jumps out and runs */
  flee(c) {
    const g = this.g, d = c.driver, o = { x: 0, z: 0 }; if (!d || d.isPlayer) return; if (c.ai) g.traffic.leave(c); c.driver = null; c.wild = true; const s = g.R() < .5 ? -1 : 1; c.local(c.t.seat[0], s * (c.t.w + .7), o); d.inCar = null; d.x = o.x; d.z = o.z; d.y = g.W.height(o.x, o.z, c.y + .3); d.h = c.h; d.st = 'idle'; d.build(1); g.people.list.push(d); if (d.old || d.kid) { g.people.leap(d, c, s); return; } if (c.speed > 6) { d.toRag(c.vx * .7, 3.2, c.vz * .7, [2, 3, 5]); return; } d.go('panic'); d.pa = Math.atan2(d.z - c.z, d.x - c.x); d.pt = 5; g.people.speak(d, 'scared', 1);
  }
  /** bang */
  explode(c) {
    const g = this.g, P = g.player; if (c.wreck) return; c.burn = 0; c.hp = 0; if (c.driver && !c.driver.isPlayer) this.flee(c); if (P.car === c) { P.bail(2, 7.5); P.hurt(62, 0, 0, { by: c.cook, rag: 1 }); P.p.soot = 1; } if (P.brd && P.brd.c === c) { P.brd.end(false); P.brd = null; P.free(); } if (g.crew) g.crew.out(c); if (g.rides.ride && g.rides.ride.c === c) g.rides.spill(c); if (c.ai) g.traffic.leave(c); c.wreck = 1; c.flame = 13; c.wt = g.time; c.zf = c.zr = c.zl = c.zs = 3; c.lights = 0; c.siren = 0; c.ind = 0; c.alarm = 0; c.horn = 0; c.smoke = 1; c.wild = false; c.vy += clamp(6800 / c.t.m, 1.6, 6.2); c.w += g.R.r(-1.6, 1.6); c.vp += g.R.r(-1.2, 1.2); this.wrecks.push(c); if (c.slot !== undefined) { g.traffic.taken.add(c.slot); g.traffic.parked.delete(c.slot); c.slot = undefined; } this.blast(c.x, c.y + .6, c.z, clamp(4.6 + c.t.m / 1300, 4.8, 9), 1, c.cook, c); if (c.cook && c.cook.isPlayer) { g.stat.boom = (g.stat.boom || 0) + 1; g.score(120, c.x, c.y + 2.6, c.z, 'boom'); }
  }
  // ---- explosions of any kind
  blast(x, y, z, R, k = 1, by = null, me = null) {
    const g = this.g, P = g.player, W = g.W; g.emit('blast', { x, y, z, R, k, by }); g.people.grid.each(x - R - 2, z - R - 2, x + R + 2, z + R + 2, p => { if (p.inCar || p.st === 'drive' || p.bl === g.tick || p.brd) return; const dx = p.x - x, dy = p.y + .8 - y, dz = p.z - z, d = Math.hypot(dx, dy, dz); if (d > R + 1) return; p.bl = g.tick; const f = 1 - d / (R + 1), l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; if (p.isPlayer) { P.hurt(clamp(92 * f * k, 6, 88), ux, uz, { by, rag: f > .16 ? 1 : 0, up: 4 + 6 * f, push: 4 + 9 * f }); if (f > .4) p.soot = 1; return; } this.person(p, 15 * f * k, ux, uz, { by, push: 4 + 9 * f, up: 4 + 6 * f, rag: 1, blast: 1 }); if (f > .3) p.soot = 1; });
    for (const c of g.cars) { if (c === me || c.gone) continue; const dx = c.x - x, dz = c.z - z, d = Math.max(0, Math.hypot(dx, dz, c.y + .5 - y) - c.t.rad * .6); if (d > R) continue; const f = 1 - d / R, l = Math.hypot(dx, dz) || 1, m = clamp(1500 / c.t.m, .15, 2.6); c.sleep = 0; c.vx += dx / l * 9 * f * m; c.vz += dz / l * 9 * f * m; c.vy += 3.4 * f * m; c.w += g.R.r(-2, 2) * f * m; c.vsq -= 3 * f; if (c.t.two && !c.driver) c.fell = dx * -Math.sin(c.h) + dz * Math.cos(c.h) > 0 ? 1 : -1; if (c.driver && c.t.two && f > .25) g.unseat(c, 8); this.car(c, 190 * f * k, by, x, z); }
    g.props.grid.each(x - R, z - R, x + R, z + R, o => { if (o.st === 3 || o.bl === g.tick) return; const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d > R || Math.abs(o.y - y) > R) return; o.bl = g.tick; const f = 1 - d / R, m = o.K.m, w = clamp(60 / m, .22, 1.6), l = d || 1; if (o.jail) { g.police && g.police.doorHit(o, 9 * f, dx / l, dz / l); return; } if (m > 260 && f < .5) return; g.props.launch(o, dx / l * (3 + 9 * f) * w, (3 + 6 * f) * Math.min(1.2, w + .3), dz / l * (3 + 9 * f) * w, 9 * f, null); });
    g.trees.grid.each(x - R - 2, z - R - 2, x + R + 2, z + R + 2, o => { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d < R + 2 && o.y < y + 3) g.trees.hit(o, dx, dz, 13 * (1 - d / (R + 3))); }); if (g.beasts) g.beasts.blast(x, y, z, R, k, by); g.people.scare(x, z, R + 26, null, 1); if (g.police) g.police.noise(x, z, 95, by, 'blast');
  }
  // ---- people
  /** n points off somebody. (dx,dz) is the way they are pushed. says what came of it */
  person(q, n, dx, dz, o = {}) {
    const g = this.g, P = g.people, by = o.by || null; if (q.isPlayer) { g.player.hurt(n * 7, dx, dz, o); return 'hit'; } if (q.out || q.gone || q.dead) return ''; if (q.kid || q.old) { P.leap(q, { vx: dx * 6, vz: dz * 6 }, g.R() < .5 ? 1 : -1); return 'miss'; } if (q.mate && g.crew) return g.crew.hurt(q, n, dx, dz, o);
    if (q.post) q.post = P.free(q); q.mom = null; if (q.role === 'seller' || q.role === 'hail') q.role = null; if (q.bush) q.bush = 0; if (q.item && q.item.at !== 'cane') q.item = null; q.load = 0; q.hp -= n; q.hitAt = g.time; if (!o.hot && !o.slap) this.bleed(q, n, o.at, dx, dz); const me = by && by.isPlayer; if (me || by && by.mate) q.foe = by; if (q.role === 'cop' && by && (by.mate || g.police && g.police.soft)) { const H = g.player.held; if (H && H.st === 'busted' && q === H.by) g.team.loose('shot'); } if (g.police && by && (me || by.mate)) g.police.crime(o.slap ? 'hit' : q.hp <= 0 ? 'kill' : 'shoot', q.x, q.z, q, by); if (q.hp <= 0) { this.down(q, dx, dz, o); return 'down'; }
    if (q.st === 'rag') { q.rag.kick(dx * (o.push || 3), o.up || 2, dz * (o.push || 3), q.x, q.y, q.z, 0); return 'hit'; } if (o.rag || n >= 3.6) { q.toRag(dx * (o.push || 4), o.up || 3, dz * (o.push || 4), [dz * 5, g.R.r(-3, 3), -dx * 5]); q.koAt = 0; P.speak(q, 'hit', .6); return 'hit'; }
    if (q.role === 'goon' || q.role === 'cop') { if (g.R() < .30 + n * .12) { q.go('hurt'); q.low = 0; q.px = dx * 2; q.pz = dz * 2; } if (q.role === 'goon' && g.goons) g.goons.alarm(q, by); return 'hit'; } q.go('hurt'); q.low = 0; q.px = dx * 2.4; q.pz = dz * 2.4; q.shot = 1; P.speak(q, 'hit', .5); return 'hit';
  }
  /** out for good: a tumble, a puff, and a small ghost with better places to be */
  down(q, dx, dz, o = {}) {
    const g = this.g, by = o.by, me = by && by.isPlayer, L = g.people.list; if (q.brd) { q.brd.end(false); q.brd = null; } q.out = g.time; q.keep = 0; q.kin && (q.kin.mom = null); if (q.st !== 'rag') q.toRag(dx * (o.push || 4.5), o.up || 3.2, dz * (o.push || 4.5), [dz * 6, g.R.r(-3, 3), -dx * 6]); else q.rag.kick(dx * 4, 3, dz * 4, q.x, q.y, q.z, 0); g.emit('down', { x: q.x, y: q.y + 1.3, z: q.z, who: q, me }); if (g.goons && q.role === 'goon') g.goons.lost(q, by); if (g.loot) { if (q.arm) { g.loot.drop('gun', q.x + g.R.r(-.4, .4), q.y, q.z + g.R.r(-.4, .4), { gun: q.arm, n: 1 }); q.arm = null; } if (g.R() < (q.role === 'goon' ? 1 : .45)) g.loot.drop('coin', q.x, q.y, q.z, { n: q.role === 'goon' ? 8 + g.R.i(14) : 2 + g.R.i(9) }); } if (me) { g.stat.outs = (g.stat.outs || 0) + 1; g.score(q.role === 'goon' ? 60 : 10, q.x, q.y + 2, q.z, 'out'); } void L;
  }
  /** called by the rag doll once it lies still */
  leave(q) { const g = this.g; if (g.rescue) g.rescue.fallen(q); else { q.gone = 1; q.keep = 0; } }
  /** a red mark where it hurt */
  bleed(q, n, at, dx, dz) { if (q.kid || q.old) return; q.wound = Math.min(1, (q.wound || 0) + .06 + n * .085); this.g.emit('blood', { x: at ? at[0] : q.x, y: at ? at[1] : q.y + 1.25 * q.sc, z: at ? at[2] : q.z, gy: q.y, dx, dz, s: Math.min(1.6, .25 + n * .22), who: q }); }
  step(dt) {
    const g = this.g; for (let i = this.hot.length - 1; i >= 0; i--) { const c = this.hot[i]; if (c.gone || c.wreck) { this.hot.splice(i, 1); continue; } c.burn -= dt; if (c.sunk > .3) { c.burn = 0; c.hp = c.hpm * .1; c.keep = c === g.gt; this.hot.splice(i, 1); g.emit('sizzle', { x: c.x, y: c.y + 1, z: c.z }); continue; } if (c.burn <= 0) { this.hot.splice(i, 1); this.explode(c); } }
    if ((this.t = (this.t || 0) - dt) < 0) { this.t = .5; for (let i = this.wrecks.length - 1; i >= 0; i--) { const c = this.wrecks[i], d = Math.hypot(c.x - g.fx, c.z - g.fz), old = g.time - c.wt; if (c.gone) { this.wrecks.splice(i, 1); continue; } if (c.flame > 0) c.flame -= .5; if (old > 12 && d > 60 && !g.seen(c.x, c.z, 1) || old > 50 && !g.seen(c.x, c.z, 1) || old > 95) { this.wrecks.splice(i, 1); if (c.home || c === g.gt) { this.renew(c); if (c.home) g.place(c, c.hx, c.hz, c.hh); else c.y = -5; } else { if (d < 50) g.emit('poof', { x: c.x, y: c.y + .6, z: c.z }); c.keep = false; c.gone = true; const k = g.cars.indexOf(c); if (k >= 0) g.cars.splice(k, 1); } } }
      // a splash of paint and a hammer at Fizz Fuel
      const c = g.player.car, f = this.fuel || (this.fuel = g.W.plan.blocks.find(b => b.id === 'fuel').r); if (c && c.speed < 1 && (c.hp < c.hpm || c.flat) && !(c.burn > 0) && c.x > f[0] && c.x < f[1] && c.z > f[2] && c.z < f[2] + 34) { const n = Math.max(1, Math.ceil((1 - c.hp / c.hpm) * 24) + c.flat * 4); if ((g.stat.cash || 0) >= n) { g.stat.cash -= n; this.renew(c); g.emit('fixed', { x: c.x, y: c.y + 1.4, z: c.z, n }); } else if (!(this.told > g.time)) { this.told = g.time + 9; g.emit('broke', {}); } } }
  }
  renew(c) { c.hp = c.hpm; c.zf = c.zr = c.zl = c.zs = 0; c.burn = 0; c.wreck = 0; c.flame = 0; c.smoke = 0; c.cook = null; c.dirt = 0; c.ty = [0, 0, 0, 0]; c.flat = 0; c.sq = c.vsq = 0; c.fell = 0; }
}
