// The card that tells you what you just found, small tips, dates and stall games, and the notebook in the loadout.
import { clamp } from './sim/util.js';
import { GUNS } from './sim/guns.js';
import { FINDS } from './sim/gifts.js';
import { about, keys, hand, TIPS, KINDS, SUITI } from './guide.js';
import { face } from './hud3.js';
const $ = s => document.querySelector(s), N0 = new Set();
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
/** a line of key and what it does */
const row = (k, w, tch) => { const d = el('div', 'kv'); d.append(el('kbd', '', keys(k, tch)), el('span', '', keys(w, tch))); return d; };
export class Hud5 {
  constructor(hud) { this.h = hud; this.g = hud.g; this.q = []; this.c = null; this.t = 0; this.tipT = 14; this.tip = null; this.off = false; this.seen = new Set(); this.slowT = 0; this.warned = 0; this.late = []; this.lateT = 0; const F = $('#find'), T = $('#tip'); F.onclick = () => this.shut(); T.onclick = () => { this.tip = null; T.hidden = true; }; }
  get touch() { return document.body.classList.contains('touch'); }
  // ---- the find card
  /** o: { kind, n, w, d, how, k } */
  card(o, first) { o.T = clamp(4.5 + ((o.d || '').length + (o.how || '').length + (o.k || []).reduce((n, q) => n + q[0].length + q[1].length, 0)) * .055, 7, 15); if (first && this.c) { this.q.unshift(this.c); this.c = null; } this.q.push(o); if (this.q.length > 4) this.q.splice(0, this.q.length - 4); if (!this.c) this.next(); }
  next() {
    const o = this.c = this.q.shift() || null, F = $('#find'); this.t = 0; if (!o) { F.hidden = true; document.body.classList.remove('carded'); return; } const tch = this.touch; F.innerHTML = ''; F.className = o.kind + (this.aw ? ' away' : ''); const H = el('div', 'fh'); H.append(el('small', '', o.label || KINDS[o.kind] || 'Found')); if (o.kind === 'gun' && GUNS[o.key]) H.append(face(el('span', 'wi'), o.key)); H.append(el('b', '', o.n)); if (o.w) H.append(el('em', '', o.w)); F.append(H, el('p', '', keys(o.d, tch))); if (o.how) F.append(el('p', 'fw', hand(o.how, tch))); const L = el('div', 'fk'); for (const [k, w] of o.k || []) L.append(row(k, w, tch)); if (L.children.length) F.append(L); const u = el('u'); u.append(el('i')); F.append(u); F.hidden = false; void F.offsetWidth; F.classList.add('in'); document.body.classList.add('carded'); this.bar1 = u.firstChild;
  }
  shut() { this.c = null; this.lateT = .5; this.next(); }
  /** on a phone the card and the short messages use the same place: messages wait for the card. true: kept for later */
  hold(t, small, cls) { if (!this.c || cls === 'bad' || !this.touch) return false; this.late.push([t, small, cls]); if (this.late.length > 3) this.late.shift(); return true; }
  found(e) { const k = e.k === 'gun' && !e.key ? 'gun' : e.k, o = about(e.kind || k, e.key ?? e.k, e.name, e.text); o.key = e.key ?? e.k; this.card(o); }
  has(k) { return !!this.c && this.c.key === k || this.q.some(q => q.key === k); }
  /** a warning you can read in peace */
  warn(n, d, k = []) { this.card({ kind: 'warn', label: 'Good to know', n, d, k }); }
  // ---- every new thing gets a word. true: said
  on(e, far) {
    const h = this.h, g = this.g, P = g.player, T = (a, b, c) => { h.toast(a, b, c); return true; }, pop = (t, c, y = .4) => { if (!far) h.pop(t, e.x, e.y + y, e.z, c); return true; }; switch (e.t) {
      case 'treasure': if (!(e.k === 'gun' && this.has(e.key))) this.found(e); return true; case 'gotgun': if (!e.fresh) return false; if (!this.has(e.k)) this.found({ kind: 'gun', key: e.k }); return true; case 'found': if (!this.has(e.k)) this.found({ kind: 'gun', key: e.k, name: e.name }); return true; case 'suited': if (!this.c || this.c.key !== e.k) { const o = about('suit', e.k); o.key = e.k; if (!this.q.some(q => q.key === e.k)) this.card(o); } return true;
      case 'teambig': if (this.warned < 2) { this.warned = 2; this.warn(`${e.n} friends with you`, 'That is a big team. A strong computer is fine with it, but a phone or an old laptop can get slow or even close the game. If it starts to stutter, send somebody home.', [['{kit}', 'Your people: wait here or go home']]); } return true;
      case 'freed': h.big('Free!', 'Your team got you out. Run!', ''); return true; case 'toppled': return pop('FLIPPED!', 'b', 1.4); case 'camera': return true; case 'zsound': case 'sat': case 'seek': case 'zip': case 'catch': case 'whirr': case 'clack': case 'boing2': case 'ting': case 'bubble': case 'squeak': return true;
      case 'crack': return pop('CRACK!', '', .2); case 'snatch': return pop('GOT IT!', 'g', .3); case 'bong': return e.hit ? pop(e.k === 'pan' ? 'BONG!' : 'STOP!', 'b', .5) : true; case 'chord': return e.n ? pop('SOLO!', 'b', .9) : true; case 'splat': return pop('SLAP!', '', .4); case 'halt': return pop('STOP', 'c', .3);
      // Comet Park
      case 'rideon': h.x2.tip('ride1', e.r.n, e.r.k === 'tubs' ? keys(this.touch ? 'Push the stick left or right to spin' : 'A and D spin your own tub', this.touch) : e.r.k === 'bump' ? this.touch ? 'The stick drives. Ram everybody' : 'W A S D drives. Ram everybody' : e.r.w); if (e.r.k === 'tubs' || e.r.k === 'bump') h.x2.once.delete('ride1'); return true; case 'rideoff': case 'ridego': case 'drop': case 'clunk': case 'rumble': case 'whee': case 'tossgame': case 'canhit': case 'chaching': return true; case 'bumpcar': return e.me && e.s > 1.6 ? pop(this.h.R() < .5 ? 'BONK!' : 'BUMP!', 'b', .8) : true; case 'bell2': return pop('DING!', 'b', 0); case 'flashphoto': { const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); return true; }
      case 'prize': return T('You won a plush toy', e.who ? `${e.who.name} loves it` : 'All yours'); case 'meter': this.M = e.off ? null : { ...this.M, ...e }; return true; case 'date': if (e.off) { this.D = null; return true; } this.D = { w: e.who, v: e.v }; if (e.start) this.warn1('date', `A date with ${e.who.name}`, 'Ride things together, buy candy, take a picture, win a prize. Fill the hearts for a perfect date.'); if (e.done) h.big('Perfect date', `${e.who.name} will never forget this`, 'love'); return true;
      case 'egg': h.pop('EASTER EGG', e.x, e.y, e.z, 'b'); if (e.n === 1) this.card({ kind: 'jay', label: 'Easter egg', n: e.name, d: 'You found a hidden name. There are a few more, but nobody will tell you where.', k: [] }); else if (e.n === e.of) { h.big('Good eyes', 'That was the last one', ''); this.card({ kind: 'jay', label: 'Easter egg', n: e.name, d: 'You found every hidden name. The gold suit is yours, and 1000 coins.', k: [['{dress}', 'Change clothes']] }); } else T('Easter egg', e.name, 'note'); return true;
      case 'dive': return e.n > 5 ? pop(e.n > 14 ? 'CANNONBALL!' : 'DIVE!', 'b', 1) : true; case 'wade': case 'paddle': case 'plop': case 'ripple': return true;
    } void P; return false;
  }
  warn1(k, n, d) { if (this.seen.has('w' + k)) return; this.seen.add('w' + k); this.warn(n, d); this.save?.(); }
  // ---- small tips
  hush(on) { this.off = on; if (on) { this.tip = null; $('#tip').hidden = true; } }
  pickTip() { const g = this.g, P = g.player, fresh = TIPS.filter(t => !this.seen.has(t[0]) && t[2](g, P)); if (fresh.length) return fresh[Math.floor(this.h.R() * Math.min(fresh.length, 6))]; if (this.h.R() < .5) return null; const old = TIPS.filter(t => t[2](g, P) && t !== this.last1); return old.length ? old[Math.floor(this.h.R() * old.length)] : null; }
  tips(dt) {
    const E = $('#tip'), g = this.g, P = g.player; if (this.tip) { this.tip.t -= dt; if (this.tip.t <= 0) { E.classList.add('out'); if (this.tip.t < -.5) { this.tip = null; E.hidden = true; } } return; } if (this.off) return; const calm = !this.c && !g.ask && !P.held && !P.scope && P.ko <= 0 && P.mode !== 'rag' && !g.acts.shop && !(g.police.level > 0 && g.police.see) && g.time - (P.p.shotT || -9) > 4 && !g.park.mine && !document.body.classList.contains('wheel'); if (!calm) { this.tipT = Math.max(this.tipT, 5); return; } if ((this.tipT -= dt) > 0) return; const t = this.pickTip(), all = !TIPS.some(q => !this.seen.has(q[0])); this.tipT = all ? 150 : 34; if (!t) return; this.last1 = t; this.seen.add(t[0]); this.save?.(); const s = keys(t[1], this.touch); this.tip = { t: clamp(3.5 + s.length * .065, 6, 11) }; E.textContent = ''; E.append(el('b', '', 'Tip'), el('span', '', s)); E.className = ''; E.hidden = false;
  }
  /** a tip for the loading picture and the pause menu */
  static any(touch) { const t = TIPS[Math.floor(Math.random() * TIPS.length)]; return keys(t[1], touch); }
  // ---- every frame
  update(dt) {
    const cl = document.body.classList, away = cl.contains('wheel') || !!this.g.player.scope || !!this.g.ask && this.touch; if (away !== this.aw) { this.aw = away; $('#find').classList.toggle('away', away); } if (!this.c && this.late.length && (this.lateT -= dt) <= 0) { this.lateT = 2.2; this.h.toast(...this.late.shift()); }
    if (this.c && !away) { this.t += dt; const u = 1 - this.t / this.c.T; if (this.bar1) this.bar1.style.transform = `scaleX(${clamp(u, 0, 1).toFixed(3)})`; if (u <= 0) this.shut(); } this.tips(dt); const x = this.h.x2, M = this.M, D = this.D; x.bar('date', !!D, D ? `Date with ${D.w.name}` : '', D ? D.v / 100 : 0, '#ff5c86', 'love'); x.bar('balls', !!M && M.balls !== undefined, M ? `Balls left: ${M.balls}` : '', M ? (M.balls || 0) / 5 : 0, '#ffd23f'); x.bar('power', !!M && M.v !== undefined, 'J power', M ? M.v || 0 : 0, M && M.v > .9 ? '#7de28a' : '#ffb703', 'wide');
    // a slow machine with a big team: say so once
    if (this.g.crew.list.length + this.g.zoo.pals.length > 4 && this.fps && this.fps < 24) { if ((this.slowT += dt) > 9 && this.warned < 1) { this.warned = 1; this.warn('The game is working hard', 'Many friends and creatures at once are a lot for this device. Send a few home, or pick the Light picture in the pause menu.', [['{kit}', 'Your people']]); } } else this.slowT = Math.max(0, this.slowT - dt);
  }
  // ---- loadout
  /** the strip that explains the weapon you point at */
  detail(k) { const D = $('#kinfo'), G = GUNS[k], P = this.g.player, own = !!P.guns[k]; if (!G) return; const tch = this.touch; D.innerHTML = ''; D.append(face(el('span', 'wi' + (own ? '' : ' dark')), k)); const T = el('div'); if (own) { const o = about('gun', k); T.append(el('b', '', o.n), el('small', '', o.w), el('p', '', o.d), el('p', 'fw', hand(o.how, tch))); } else T.append(el('b', '', 'Not found yet'), el('p', '', 'Crates on the roofs and a few odd corners of town hide the rest.')); D.append(T); D.hidden = false; }
  /** what the costume you wear can do */
  wear() { const P = this.g.player, D = $('#kwear'), S = SUITI[P.suit]; D.innerHTML = ''; D.hidden = !S; if (!S) return; D.append(el('p', '', S.d)); for (const [k, w] of S.k) D.append(row(k, w, this.touch)); }
  /** everything ever found, with what it does */
  book() { const B = $('#kbook'), F = this.g.stat.found || N0, all = FINDS.filter(f => f[1] !== 'junk' || F.has('junk:' + f[2])), L = FINDS.filter(f => F.has(f[1] + ':' + f[2])); $('#kbookn').textContent = `${L.length} of ${all.length}`; B.innerHTML = ''; if (!L.length) { B.append(el('p', 'kno', 'Everything you find is written down here, with what it does and how to use it.')); return; } for (const f of L.sort((a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0)) { const o = about(f[1], f[2], f[3], f[4]), d = el('details'), s = el('summary'); s.append(el('b', '', o.n), el('small', '', KINDS[f[1]] || '')); d.append(s, el('p', '', o.d)); if (o.how) d.append(el('p', 'fw', hand(o.how, this.touch))); for (const [k, w] of o.k) d.append(row(k, w, this.touch)); B.append(d); } }
}
