// A soft voice for every vehicle: round little pulses, warm hums and brushed noise, made here, never a drone.
import { clamp, lerp, damp, rng } from './sim/util.js';
const TAU = Math.PI * 2, S = Math.sin, X = Math.exp;
/** one-pole low-pass over fresh noise, k = cut-off in Hz */
const soft = (sr, R, k) => { let y = 0, z = 0; const a = 1 - X(-TAU * k / sr); return () => { y += a * ((R() * 2 - 1) - y); z += a * (y - z); return z * Math.sqrt(sr / k) * .55; }; };
/** the smallest building blocks: a tenth of a second or so each */
const GRAIN = {
  // tuk-tuk: a small wooden drum
  tok: [.20, (sr, R) => { const f = 318 * R.r(.97, 1.03), n = soft(sr, R, 1300), b = 112 * R.r(.97, 1.03); return t => .62 * X(-t / .027) * S(TAU * f * t) + .15 * X(-t / .012) * S(TAU * f * 2.42 * t) + .62 * X(-t / .046) * S(TAU * b * t) + .07 * X(-t / .006) * n(); }, .0016],
  // scooter: a bubble coming up
  putt: [.16, (sr, R) => { const f = 176 * R.r(.95, 1.05), n = soft(sr, R, 620); let ph = 0; return t => { ph += TAU * f * (1 + .85 * (1 - X(-t / .038))) / sr; return .70 * X(-t / .031) * S(ph) + .34 * X(-t / .042) * S(TAU * 88 * t) + .16 * X(-t / .026) * n(); }; }, .004],
  // motorbike: a slow round heart
  beat: [.42, (sr, R) => { const n = soft(sr, R, 420); let ph = 0; const f = R.r(.97, 1.03); return t => { ph += TAU * f * (57 + 40 * X(-t / .030)) / sr; return .88 * X(-t / .098) * S(ph) + .26 * X(-t / .060) * S(ph * 2 + .4) + .20 * X(-t / .034) * S(TAU * 204 * f * t) + .13 * X(-t / .070) * n(); }; }, .006],
  // quad bike and pick-up: a warm burble
  burb: [.30, (sr, R) => { const n = soft(sr, R, 380), f = 80 * R.r(.95, 1.05), w = R.r(15, 19); return t => X(-t / .074) * (.66 * S(TAU * f * t) + .34 * S(TAU * f * 1.98 * t + 1) + .15 * S(TAU * f * 3.02 * t + 2) + .26 * n()) * (.72 + .28 * S(TAU * w * t + 1.2)); }, .006],
  // roadster: a tiny marimba that runs up and down as you go
  mar: [.34, (sr, R) => { const f = 220 * R.r(.997, 1.003), n = soft(sr, R, 700); return t => .60 * X(-t / .085) * S(TAU * f * t) + .13 * X(-t / .016) * S(TAU * f * 3.93 * t) + .22 * X(-t / .050) * S(TAU * f * .5 * t) + .05 * X(-t / .010) * n(); }, .003],
  // bus: a muffled knock far below the floor
  knock: [.17, (sr, R) => { const n = soft(sr, R, 420), f = 128 * R.r(.96, 1.04); return t => .72 * X(-t / .030) * S(TAU * f * t) + .22 * X(-t / .016) * S(TAU * f * 1.96 * t) + .40 * X(-t / .055) * S(TAU * 61 * t) + .12 * X(-t / .02) * n(); }, .004],
  // Big Biscuit: something very large breathing out
  thud: [.62, (sr, R) => { const n = soft(sr, R, 260); let ph = 0; return t => { ph += TAU * (43 + 24 * X(-t / .05)) / sr; return .88 * X(-t / .17) * S(ph) + .30 * X(-t / .085) * S(ph * 2.6 + 1) + .22 * X(-t / .12) * n(); }; }, .010],
  // freewheel of a bicycle, a watch-like click
  tick: [.05, (sr, R) => { const f = 2050 * R.r(.96, 1.04); return t => .30 * X(-t / .0046) * S(TAU * f * t) + .13 * X(-t / .0026) * S(TAU * f * 1.61 * t) + .34 * X(-t / .0075) * S(TAU * 610 * t); }, .0004],
  // chain links, brush on a drum, cardboard, a taxi meter, paving joints
  chain: [.05, (sr, R) => { const n = soft(sr, R, 1700); return t => S(Math.PI * Math.min(1, t / .05)) ** 2 * n() * .5; }, .004], brush: [.15, (sr, R) => { const n = soft(sr, R, 2100), m = soft(sr, R, 260); return t => (1 - X(-t / .012)) * X(-t / .042) * (n() - m() * .5) * .8; }, .010],
  box: [.22, (sr, R) => { const n = soft(sr, R, 340), f = 98 * R.r(.9, 1.15); return t => .75 * X(-t / .050) * S(TAU * f * t) + .24 * X(-t / .028) * S(TAU * f * 2.1 * t) + .30 * X(-t / .040) * n(); }, .003], meter: [.06, (sr, R) => { const f = 1080 * R.r(.98, 1.02); return t => .28 * X(-t / .0055) * S(TAU * f * t) + .40 * X(-t / .0100) * S(TAU * 430 * t); }, .0008],
  joint: [.20, (sr, R) => { const n = soft(sr, R, 230), f = 74 * R.r(.94, 1.06); return t => .80 * X(-t / .040) * S(TAU * f * t) + .35 * X(-t / .035) * n(); }, .005], drop: [.07, (sr, R) => { const f = R.r(700, 1500), b = R.r(180, 330); return t => .16 * X(-t / .006) * S(TAU * f * t) + .42 * X(-t / .013) * S(TAU * b * t); }, .0012],
};
/* g pulses, r slowest and fastest pulses a second, notes a little tune, beat uneven gaps, acc accents, hum [Hz, loudness, chorus in cents], rise how far the hum climbs, lp tone from quiet to busy, lv loudness, br breaths a second */
const VOICE = {
  bicycle: { lv: .46, lp: [5200, 5200] },
  scooter: { g: 'putt', r: [5.2, 13.5], acc: [1, .74, .90, .66], pan: .12, hum: [[118, .085, 5], [177, .05, 7], [265, .02, 8]], rise: .30, lp: [760, 1400], lv: .66 },
  tuk: { g: 'tok', r: [4.2, 11.5], acc: [1, .52, .78, .52], pan: .22, hum: [[74, .09, 6], [148, .05, 6], [222, .025, 7]], rise: .22, lp: [1200, 2000], lv: .56 },
  moto: { g: 'beat', r: [2.6, 9.6], beat: [.78, 1.22], acc: [1, .80], hum: [[49, .10, 5], [98, .07, 6], [147, .045, 7], [196, .025, 7]], rise: .55, lp: [620, 1050], lv: .80 },
  quad: { g: 'burb', r: [3.4, 11.5], beat: [1, .84, 1.16], acc: [1, .74, .86], pan: .10, hum: [[62, .08, 6], [124, .05, 6], [186, .03, 7]], rise: .35, lp: [700, 1200], lv: .74 },
  pickup: { g: 'burb', r: [2.8, 8.8], k: .80, beat: [.88, 1.12], acc: [1, .72], hum: [[55, .13, 5], [82.5, .08, 6], [165, .06, 6], [220, .03, 7]], rise: .38, lp: [560, 980], lv: .66 },
  bus: { g: 'knock', r: [3.1, 6.6], acc: [1, .7, .85, .7], pan: .08, hum: [[49, .20, 4], [73.5, .12, 5], [98, .10, 6], [147, .07, 6], [196, .045, 7]], rise: .34, br: .16, lp: [560, 980], lv: .60 },
  monster: { g: 'thud', r: [1.7, 6.2], beat: [.62, 1.38], acc: [1, .74], hum: [[41, .16, 5], [61.5, .12, 6], [123, .08, 6], [164, .045, 7]], rise: .40, lp: [480, 900], lv: .78 },
  roadster: { g: 'mar', r: [3.6, 9.8], acc: [1, .62, .80, .62], notes: [1, 1.25, 1.5, 1.25], pan: .16, gv: .80, hum: [[82, .10, 6], [123, .06, 7], [164, .035, 7]], rise: .38, br: .20, lp: [900, 1600], lv: .56 },
  pip: { hum: [[174.6, .17, 5], [261.6, .085, 6], [349.2, .035, 7]], rise: .62, vib: 4.6, lp: [900, 1500], lv: .44 },
  sedan: { hum: [[73.4, .26, 4], [110, .16, 5], [146.8, .11, 6], [220, .075, 6], [293.7, .035, 7]], rise: .55, br: .13, lp: [620, 1200], lv: .56 },
  taxi: { g: 'meter', r: [2, 2], acc: [1, .7], pan: .14, gv: .26, hum: [[78, .24, 5], [116.5, .14, 5], [156, .10, 6], [233, .06, 7], [311, .03, 7]], rise: .50, br: .13, lp: [1500, 1800], lv: .54 },
  patrol: { hum: [[65.4, .26, 4], [98, .18, 5], [130.8, .12, 6], [196, .085, 6], [261.6, .045, 7]], rise: .75, br: .11, lp: [640, 1300], lv: .56 },
  van: { g: 'brush', r: [2.2, 5.2], acc: [1, .5, .74, .5], pan: .18, gv: .40, hum: [[61.7, .22, 5], [92.5, .14, 6], [185, .08, 6], [246.9, .035, 7]], rise: .42, br: .14, lp: [1500, 2000], lv: .54 },
  delivery: { g: 'box', r: [1.1, 3.4], acc: [1, .5, .7, .4, .8], beat: [1, .7, 1.4, .9], pan: .30, gv: .55, hum: [[65.4, .22, 5], [98, .13, 6], [196, .075, 6], [294, .03, 7]], rise: .42, br: .14, lp: [900, 1200], lv: .58 },
  ice: { hum: [[87.3, .22, 5], [130.8, .15, 5], [174.6, .10, 6], [261.6, .06, 6], [349.2, .035, 7]], rise: .40, br: .22, dp: .35, lp: [760, 1300], lv: .52 },
  gt: { hum: [[55, .26, 4], [82.4, .19, 5], [110, .15, 5], [164.8, .10, 6], [220, .075, 6], [329.6, .03, 7]], rise: 1.05, br: .10, air: 1, lp: [560, 1500], lv: .60 },
};
export const HORN = { bicycle: 'bell', scooter: ['triangle', [622, 784], .16], tuk: 'squeeze', moto: ['triangle', [392, 494], .24], quad: ['triangle', [440, 523], .20], bus: ['triangle', [147, 220, 294], .75], monster: ['triangle', [98, 147, 196, 247], .85], pip: ['sine', [698, 880], .14], gt: ['triangle', [330, 415, 494], .34], van: ['triangle', [262, 330], .30], roadster: ['triangle', [440, 554], .22], pickup: ['triangle', [220, 277, 330], .36], taxi: ['triangle', [349, 440], .24], patrol: ['triangle', [370, 494], .26], delivery: ['triangle', [247, 311], .32], sedan: ['triangle', [349, 415], .26] };
/** things all motors share: the grain library and two beds of soft noise */
export class Kit {
  constructor(x, out) { this.x = x; this.out = out; this.R = rng(77); this.lib = {}; const sr = x.sampleRate, n = Math.floor(sr * 5), mk = (k) => { const b = x.createBuffer(1, n, sr), d = b.getChannelData(0), m = Math.floor(sr * .5), T = new Float32Array(n + m); let a = 0, c = 0, e = 0, y = 0; for (let i = 0; i < n + m; i++) { const w = this.R() * 2 - 1; if (k) { y = (y + .02 * w) / 1.02; T[i] = y * 3.4; } else { a = .99765 * a + w * .0990460; c = .963 * c + w * .2965164; e = .57 * e + w * 1.0526913; T[i] = (a + c + e + w * .1848) * .16; } } for (let i = 0; i < n; i++) d[i] = i < m ? T[i] * Math.sqrt(i / m) + T[n + i] * Math.sqrt(1 - i / m) : T[i]; return b; }; this.pink = mk(0); this.brown = mk(1); }
  grain(k) { let L = this.lib[k]; if (L) return L; const [T, f, at] = GRAIN[k], sr = this.x.sampleRate, n = Math.ceil(T * sr); L = this.lib[k] = []; for (let v = 0; v < 6; v++) { const b = this.x.createBuffer(1, n, sr), d = b.getChannelData(0), g = f(sr, this.R); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = g(t) * (t < at ? .5 - .5 * Math.cos(Math.PI * t / at) : 1) * Math.min(1, (n - i) / (sr * .012)); } L.push(b); } return L; }
  /** play one grain */
  hit(k, when, v, rate = 1, pan = 0, out = this.out) { if (v < .0015) return; const x = this.x, s = x.createBufferSource(), g = x.createGain(); s.buffer = this.R.pick(this.grain(k)); s.playbackRate.value = rate; g.gain.value = v; s.connect(g); if (pan && x.createStereoPanner) { const p = x.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(out); } else g.connect(out); s.start(Math.max(when, x.currentTime)); }
  bed(k, type, f, q) { const x = this.x, s = x.createBufferSource(), b = x.createBiquadFilter(), g = x.createGain(); s.buffer = this[k]; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.out); s.start(0, this.R() * 4); return { f: b.frequency, g: g.gain }; }
}
export class Motor {
  constructor(kit) { this.k = kit; this.kind = null; this.e = 0; this.q = 0; this.still = 0; this.sigh = 0; this.next = 0; this.n = 0; this.lv = 0; this.tk = 0; this.jt = 0; this.far = 0; this.R = rng(5); }
  set(kind) {
    if (kind === this.kind) return; const x = this.k.x, t = x.currentTime; if (this.v) { const v = this.v; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .10); for (const o of v.o) o.stop(t + .7); setTimeout(() => { try { v.g.disconnect(); } catch { } }, 1200); this.v = null; } this.kind = kind; this.e = 0; this.still = 0; this.gear = 0; if (!kind) return; const V = VOICE[kind] || VOICE.sedan, g = x.createGain(), lp = x.createBiquadFilter(), hg = x.createGain(), pan = x.createStereoPanner ? x.createStereoPanner() : null; g.gain.value = 0; lp.type = 'lowpass'; lp.channelCount = 2; lp.channelCountMode = 'explicit'; /* a change from mono to stereo would click */ lp.frequency.value = V.lp[0]; lp.Q.value = .4; lp.connect(g); if (pan) { g.connect(pan); pan.connect(this.k.out); } else g.connect(this.k.out); hg.connect(lp); hg.gain.value = 0; const o = [], F = []; for (const [f, a, d] of V.hum || []) for (const s of [-1, 1]) { const q = x.createOscillator(), w = x.createGain(); q.type = 'sine'; q.frequency.value = f; q.detune.value = s * d; w.gain.value = a * .5; q.connect(w); w.connect(hg); q.start(t + this.R() * .01); o.push(q); F.push([q.frequency, f]); }
    let air = null; if (V.air) { const n = x.createBufferSource(), b = x.createBiquadFilter(); air = x.createGain(); n.buffer = this.k.pink; n.loop = true; b.type = 'bandpass'; b.frequency.value = 620; b.Q.value = .5; air.gain.value = 0; n.connect(b); b.connect(air); air.connect(g); n.start(); o.push(n); air.b = b; } this.v = { g, lp, hg, o, F, V, air, pan }; this.next = t + .25; this.q = 0; this.t0 = t;
  }
  /** c: the vehicle, vol 0..1 with distance, pan -1..1 */
  run(c, dt, vol = 1, pan = 0, me = false) {
    const v = this.v; if (!v) return; const K = this.k, x = K.x, t = x.currentTime, V = v.V, to = (p, a, k = .08) => p.setTargetAtTime(a, t, k), sp = c.speed, top = Math.min(c.t.top, 46) * .82, thr = Math.max(0, c.thr), q0 = clamp(sp / top, 0, 1) ** .72, e0 = clamp(thr * (1.05 - q0 * .55), 0, 1); this.e = damp(this.e, e0, e0 > this.e ? 3.2 : 1.1, dt); this.q = damp(this.q, q0 + this.e * .10, 2.6, dt); if (c.gear !== this.gear) { if (this.gear && c.gear > this.gear && thr > .1) this.sigh = 1; this.gear = c.gear; } this.sigh = Math.max(0, this.sigh - dt * 3.2); this.still = this.e < .25 || Math.abs(c.ax || 0) < .6 ? Math.min(1, this.still + dt / 7) : Math.max(0, this.still - dt * 1.4);
    // loud when you ask for it, almost gone once you cruise
    const L = (sp < .8 ? .52 : .40 + .55 * this.e) * (1 - .36 * this.still) * (1 - .30 * S(Math.PI * this.sigh)) * (c.air > .2 ? .6 : 1), br = V.br ? 1 - (V.dp || .22) * (.5 - .5 * S(TAU * V.br * t)) : 1; to(v.g.gain, V.lv * L * vol * Math.min(1, (t - this.t0) * 1.6), .07); to(v.lp.frequency, lerp(V.lp[0], V.lp[1], clamp(this.q * .6 + this.e * .55, 0, 1)), .12); if (v.pan) to(v.pan.pan, pan, .06); to(v.hg.gain, br, .10); const ratio = (1 + V.rise * this.q) * (1 - .055 * this.sigh) * (V.vib ? 1 + .006 * S(TAU * V.vib * t) : 1); if (v.F.length) for (const [p, f] of v.F) p.setTargetAtTime(f * ratio, t, .06); if (v.air) { to(v.air.gain, (.03 + .10 * this.e + .10 * q0) * .8, .12); to(v.air.b.frequency, 480 + 900 * this.q, .12); }
    if (this.kind === 'bicycle') return this.bike(c, dt, vol, pan, t);
    if (V.g) { const rate = lerp(V.r[0], V.r[1], clamp(this.q, 0, 1)); if (this.next < t) this.next = t + .008; while (this.next < t + .13) { const i = this.n++, acc = V.acc[i % V.acc.length], gap = V.beat ? V.beat[i % V.beat.length] : 1; K.hit(V.g, this.next, (V.gv || 1) * acc * this.R.r(.86, 1.10) * lerp(1, .74, this.q) * br, (V.k || 1) * (V.notes ? V.notes[i % V.notes.length] * (1 + .12 * this.q) : (1 + .22 * this.q) * this.R.r(.975, 1.025)), V.pan ? (i & 1 ? V.pan : -V.pan) : 0, v.lp); this.next += gap / rate * this.R.r(.965, 1.035); } }
  }
  /** no engine at all: links of the chain when you pedal, the ticking hub when you do not */
  bike(c, dt, vol, pan, t) { const K = this.k, v = this.v, sp = c.speed; v.g.gain.setTargetAtTime(v.V.lv * vol, t, .05); if (sp < .4) { this.next = t; return; } const ped = c.thr > .04, rate = ped ? clamp(sp * 1.5, 2, 12) : clamp(sp * 3.1, 2.5, 30); if (this.next < t) this.next = t + .006; while (this.next < t + .12) { if (ped) K.hit('chain', this.next, .42 * this.R.r(.7, 1.1), this.R.r(.9, 1.1), this.R.r(-.1, .1), v.lp); else K.hit('tick', this.next, .62 * this.R.r(.82, 1.05) * lerp(1, .55, clamp(sp / 9, 0, 1)), this.R.r(.985, 1.015), .06, v.lp); this.next += 1 / rate * (ped ? this.R.r(.9, 1.1) : 1); } }
}
/** tyres, wind, paving joints, sliding and the ticking of the indicator, for the vehicle you ride */
export class Road {
  constructor(kit) { this.k = kit; this.tyre = kit.bed('brown', 'lowpass', 260, .3); this.wind = kit.bed('pink', 'lowpass', 420, .2); this.slide = kit.bed('pink', 'bandpass', 900, .55); this.fl = kit.bed('pink', 'lowpass', 900, .2); this.s = 0; this.it = 0; this.R = rng(8); this.li = 0; }
  off() { const t = this.k.x.currentTime; for (const b of [this.tyre, this.wind, this.slide, this.fl]) b.g.setTargetAtTime(0, t, .12); }
  run(c, dt) {
    const K = this.k, t = K.x.currentTime, to = (p, a, k = .10) => p.setTargetAtTime(a, t, k), sp = c.speed, hard = c.surf === 0 || c.surf === 1 || c.surf === 4, on = c.con > 0, light = c.t.two ? .5 : 1, sw = .82 + .18 * S(t * .9) * S(t * .37 + 1); to(this.tyre.g, on ? clamp(sp / 20, 0, 1) ** .8 * .125 * light * (hard ? 1 : 1.3) : 0); to(this.tyre.f, 170 + sp * 9); to(this.wind.g, (clamp((sp - 7) / 40, 0, 1) ** 1.2 * .22 * sw + (on ? 0 : .06)) * (c.t.open ? 1.35 : 1), .2); to(this.wind.f, 300 + sp * 13); to(this.fl.g, !hard && on ? clamp(sp / 14, 0, 1) * .10 : 0); const sl = hard && c.con > 1 ? clamp((c.slip - .3) * .5, 0, .30) * clamp(sp / 6, .2, 1) : 0; to(this.slide.g, sl * (.8 + .2 * S(t * 23)), .06); to(this.slide.f, 620 + sp * 14);
    // the road is laid in slabs: ta-dum, ta-dum
    if (on && hard && sp > 1.5) { this.s += sp * dt; if (this.s > 12.5) { this.s -= 12.5 * this.R.r(.94, 1.06); const g = .30 * light * clamp(1.25 - sp / 34, .2, 1) * clamp(sp / 6, .3, 1); K.hit('joint', t + .01, g, 1.05, -.05); if (c.t.base) K.hit('joint', t + .01 + Math.min(.6, c.t.base / sp), g * .72, .96, .05); } } if (!hard && on && this.R() < dt * clamp(sp * 1.4, 0, 16)) K.hit('brush', t, .10 * this.R.r(.4, 1), this.R.r(.7, 1.2), this.R.r(-.5, .5));
    if (c.ind && !c.alarm) { this.it -= dt; if (this.it <= 0) { this.it = .37; this.li ^= 1; K.hit('meter', t, .30, this.li ? 1 : .82, .12); } } else this.it = 0;
  }
}
