// Which motion belongs to which moment. Legs always follow the real speed, so nobody can glide.
import { clamp, lerp, sstep, wrap } from './util.js';
import { at, mix, arms, upper, euler, bend, lean, gait, make, secs, A, UP, ABS, CURL } from './clips.js';
import * as V from './moves.js';
import { STRIKE } from './moves.js';
import * as P from './pose.js';
const O = V.O, Y = make(), Z = make(), PI = Math.PI, sin = Math.sin, cos = Math.cos, TAU = PI * 2;
const e39 = new Float32Array(39);
/** bone b exactly like this (old angles) */
export function put(o, b, ry, rz, rx) { const k = b * 4; o[k] = o[k + 1] = o[k + 2] = 0; o[k + 3] = 1; return bend(o, b, ry, rz, rx); }
const loop = (o, k, t, r = 1) => at(o, k, t * r / secs(k));
const still = p => p.f ? 'idleF' : p.temper === 'tough' && p.id % 4 === 0 ? 'idle' : p.id % 3 ? 'idleM' : 'stand';
/** strikes: clip, where the swing starts, lands and ends, foot or fist */
export const HITS = { jab: ['jab', 0, .23, .86], cross: ['cross', 0, .30, .80], upper: ['hook', 0, .57, 1], kick: ['kickR', .10, .57, .96], spin: ['kickL', .06, .57, .97], fly: ['kickR', .36, .57, .62], bonk: ['swing', 0, .54, 1], slap: ['slash', .05, .36, .9], bread: ['slash', 0, .36, .95], knee: ['kickL', .1, .5, .9], bat: ['swing', 0, .54, 1], bat2: ['chop', 0, .5, 1], cut: ['slash', 0, .36, .9], cut2: ['swing', .04, .54, 1], stab: ['jab', 0, .23, .86], lash: ['slash', 0, .36, .95], lash2: ['swing', 0, .54, 1], chuck1: ['slash', .12, .36, .72], chuck2: ['swing', .2, .54, .9], chuck3: ['swing', 0, .54, 1], fslap: ['slash', 0, .36, .9], pop: ['jab', .05, .23, .8], squash: ['chop', 0, .5, 1], wide: ['swing', 0, .54, 1], yo: ['jab', .05, .23, .7], fling: ['toss', .18, .46, .85] };
/** walking about: idle below, legs above */
export function loco(X, p, t, style, amp = 1) {
  p.gs = style;  const v = Math.abs(p.v) / p.sc, f = clamp((v - .06) / .5, 0, 1); if (f < 1) { loop(Y, still(p), t); if (p.arm && p.raise > .05 && !p.slung) { const r = Math.min(1, p.raise * 1.2); at(Z, 'rAim', 0); mix(Y, Y, Z, r, 7, 13, false); mix(Y, Y, Z, r, 0, 1, false); for (let k = 60; k < 63; k++) Y[k] += (Z[k] - Y[k]) * r; } } if (f > 0) { gait(X, Math.max(v, .45), p.ph, style); if (f < 1) mix(X, Y, X, f); const q = sstep(3.8, 7.5, v); if (q > 0) { lean(X, 0, 0, .10 * q, 0); lean(X, 1, 0, .20 * q, 0); lean(X, 2, 0, -.14 * q, 0); } } else X.set(Y); void amp; return f;
}
const styleOf = p => p.st === 'limp' ? 'woozy' : p.load ? 'carry' : p.drunk ? 'woozy' : p.f ? 'f' : p.gait === 'formal' ? 'formal' : 'm';
/** fills X for state s; false when there is no clip for it and the old hand-made pose has to do */
export function pose(X, p, t, s) {
  if (p.hover && !['rag', 'flat', 'getup', 'strike', 'hurt', 'emote', 'slow', 'kiss', 'sit', 'board'].includes(s)) { loop(X, 'castL', t, .8); O.lift = 1; O.up = 0; const f = clamp(p.v / 6, 0, 1); lean(X, 0, 0, -.45 * f, 0); lean(X, 7, 0, .10 - .3 * f, -.06); lean(X, 10, 0, .22 - .3 * f, .06); lean(X, 8, 0, -.45, 0); lean(X, 11, 0, -.75, 0); lean(X, 9, 0, -.6, 0); lean(X, 12, 0, -.6, 0); return true; }
  if (!A.ok) return false; O.lift = 1; O.up = 0; const v = Math.abs(p.v) / p.sc; if (p.sw && ['mate', 'walk', 'idle', 'talk', 'laugh', 'meet', 'fight', 'mategun', 'smash', 'pursue', 'scene', 'handy', 'lean', 'emote', 'cheer', 'heart', 'matesit'].includes(s)) s = 'swim';
  switch (s) {
    case 'walk': case 'wait': case 'move': case 'cross': case 'along': case 'go': case 'gun': case 'crew': case 'bother': case 'mate': case 'mategun': case 'keyrun': case 'chase': case 'playing': case 'doors': case 'flee': case 'follow': case 'smash': case 'pursue': case 'scene': case 'hold': case 'crewed': case 'medic': case 'hose': case 'flirt': case 'copgun': case 'escort': case 'nurse': case 'limp': case 'aidme': {
      if ((s === 'medic' || s === 'aidme') && (p.kneel > 0 || p.isPlayer)) { loop(X, 'kneel', t); loop(Z, 'use', t, 1.3); upper(X, Z, .8); return true; }
      const f = loco(X, p, t, styleOf(p)); if (p.alt === 'phone' && v < 2.2) { loop(Z, 'phone', t); arms(X, Z, 1, 1); if (f < .5) lean(X, 2, 0, -.10, 0); } if (s === 'doors' && p.pull > 0) return false; if (p.sweeps) { V.sweep(e39, t, p.k); euler(Z, e39); upper(X, Z, 1); } style(X, p); return true; }
    case 'handy': case 'lean': { loco(X, p, t, styleOf(p)); if (s === 'lean') { const w = sstep(0, 1, p.lk || 0), d = p.ls || 1; lean(X, 0, 0, -.02 * w, d * .06 * w); lean(X, 1, 0, -.04 * w, d * .13 * w); lean(X, 2, d * .16 * w, -.05 * w, d * .36 * w); } style(X, p); return true; }
    case 'burning': case 'panic': { loco(X, p, t, 'm'); if (s === 'burning' || p.temper !== 'plain' && p.temper !== 'tough') { const w = sin(t * 15), u = sin(t * 12 + 1); put(X, 3, 0, .4 * w, 1.75 + .22 * u); put(X, 5, 0, .4 * u, -1.75 - .22 * w); put(X, 4, 0, .35, 0); put(X, 6, 0, .35, 0); X[CURL] = X[CURL + 1] = X[CURL + 2] = X[CURL + 3] = .1; } lean(X, 2, .22 * sin(t * 5), 0, 0); style(X, p); return true; }
    case 'wave': case 'hail': loop(X, p.f ? 'waveF' : 'wave', t); style(X, p); return true;
    case 'board': if (!p.brd) return false; p.brd.pose(X, t); return true;
    case 'idle': case 'sell': return play(X, p, t, p.alt);
    case 'film': { loop(X, still(p), t); O.lift = 1; const w = .012 * sin(t * 2.3); put(X, 3, .10, .72, -.30); put(X, 5, -.10, .72, .30); V.HL(.42, 1.52 + w, -.10, 1, .2, -.5, -.2, -1); V.HR(.42, 1.52 + w, .07, 1, .2, -.5, .2, 1); X[CURL] = X[CURL + 1] = X[CURL + 2] = X[CURL + 3] = .7; style(X, p); return true; }
    case 'gawk': { loop(X, still(p), t); const w = sstep(0, .25, p.t); lean(X, 0, 0, .07 * w, 0); lean(X, 2, 0, .10 * w, .03 * sin(t * 9) * w); if (p.id & 1) { V.HL(.17, 1.55, -.11, w, 0, 0, -.7, -1); V.HR(.17, 1.55, .11, w, 0, 0, -.7, 1); } return true; }
    case 'peck': { loop(X, still(p), t); const w = sstep(0, .35, p.t) * (1 - sstep(.75, 1.1, p.t)); lean(X, 0, 0, -.05 * w, 0); lean(X, 1, 0, -.13 * w, 0); lean(X, 2, 0, .06 * w, .10 * w); X[61] += .035 * w; lean(X, 9, 0, -.35 * w, 0); lean(X, 12, 0, -.35 * w, 0); V.HR(.34, 1.36, .10, w * .8, 0, -.5, 0, 1); return true; }
    case 'handy': case 'lean': { const f = loco(X, p, t, styleOf(p)); if (s === 'lean' && f < .4) { const H = p.wl && p.wl.sd ? p.wl.sd : p.wl ? -1 : 1; lean(X, 0, 0, 0, .05 * H); lean(X, 1, 0, 0, .10 * H); lean(X, 2, .15 * H, -.06, .42 * H); } style(X, p); return true; }
    case 'sit': loop(X, p.isPlayer || p.id % 3 ? 'sit' : 'sitTalk', t); O.lift = 0; X[62] = 0; if (p.sitX) { X[60] = p.sitX / p.sc; X[61] = p.seat / p.sc - .95; } else { X[60] = X[61] = 0; O.hip = -1; O.dy = p.seat; } seated(X, p, p.t + (p.isPlayer ? 0 : p.k * 9)); return true;
    case 'rider': { // on a ride: the hips are where the seat is, the rest leans with it
      loop(X, 'sit', t); X[60] = X[61] = X[62] = 0; O.lift = 0; if (!p.rm) { O.hip = -1; O.dy = .5; return true; } O.m = p.rm; O.hip = 0; const L = V.HL, R = V.HR, r = p.rd && p.rd.r, k = p.sitk, v = r ? r.v || 0 : 0, u = sin(t * 2.3 + p.k), q = 1 / p.sc; X[CURL] = X[CURL + 1] = X[CURL + 2] = X[CURL + 3] = 1.1; lean(X, 2, .25 * sin(t * .5 + p.k), .03 * u, 0);
      if (k === 'mount') { lean(X, 7, 0, -.42, -.42); lean(X, 10, 0, -.42, .42); lean(X, 8, 0, .10, 0); lean(X, 11, 0, .10, 0); L(.34 * q, .95 + .26 * q, -.02, 1, 0, -.5, -.2, -1); R(.34 * q, .95 + .40 * q, .02, 1, 0, -.5, .2, 1); }
      else if (k === 'duck') { lean(X, 7, 0, -.30, -.62); lean(X, 10, 0, -.30, .62); lean(X, 8, 0, .25, 0); lean(X, 11, 0, .25, 0); const w = p.isPlayer || p.rd && p.rd.i === 0; if (w) { L(.40 * q, .95 + .30 * q, -.16, 1, 0, -.6, -.2, -1); R(.40 * q, .95 + .30 * q, .16, 1, 0, -.6, .2, 1); } else { L(.34 * q, .95 + .24 * q, -.24, 1, 0, -.7, -.3, -1); R(.34 * q, .95 + .24 * q, .24, 1, 0, -.7, .3, 1); } lean(X, 0, 0, 0, clamp((r ? r.w : 0) * -.10, -.15, .15)); }
      else if (k === 'chair') { const w = r && r.k === 'drop' && r.st === 2 ? 1 : 0; lean(X, 8, 0, .30 * u + .25 * w, 0); lean(X, 11, 0, -.30 * u + .25 * w, 0); if (w || r && r.k === 'swing' && p.id % 3 === 0 && v > .7) { put(X, 3, .1, .1, 2.35 + .1 * u); put(X, 5, -.1, .1, -2.35 + .1 * u); put(X, 4, 0, .15, 0); put(X, 6, 0, .15, 0); X[CURL] = X[CURL + 1] = X[CURL + 2] = X[CURL + 3] = .1; } else if (r && r.k === 'drop') { L(.33 * q, .95 + .42 * q, -.20, 1, 0, -1, 0, -.6); R(.33 * q, .95 + .42 * q, .20, 1, 0, -1, 0, .6); } else { L(.12 * q, .95 + .52 * q, -.25 * q, 1, 0, -.6, -.4, -1); R(.12 * q, .95 + .52 * q, .25 * q, 1, 0, -.6, .4, 1); } }
      else if (k === 'coach') { const w = clamp((v - 8.5) / 3, 0, 1) * (p.id % 4 ? 1 : 0); if (w > .5) { put(X, 3, .1, .15, 2.5 + .08 * u); put(X, 5, -.1, .15, -2.5 + .08 * u); put(X, 4, 0, .12, 0); put(X, 6, 0, .12, 0); X[CURL] = X[CURL + 1] = X[CURL + 2] = X[CURL + 3] = .1; } else { L(.44 * q, .95 + .17 * q, -.18, 1, 0, -.6, -.2, -1); R(.44 * q, .95 + .17 * q, .18, 1, 0, -.6, .2, 1); } lean(X, 1, 0, .06 * clamp(v / 14, 0, 1), 0); }
      else if (k === 'tub') { L(.44 * q, .95 + .24 * q, -.14, 1, 0, -.6, -.3, -1); R(.44 * q, .95 + .24 * q, .14, 1, 0, -.6, .3, 1); lean(X, 0, 0, 0, clamp((r ? r.v : 0) * .10, 0, .1)); }
      else if (k === 'car') { const w = p.isPlayer ? 0 : .02 * u; L(.42 * q, .95 + .14 * q + w, -.13, 1, 0, -.6, -.3, -1); R(.42 * q, .95 + .14 * q - w, .13, 1, 0, -.6, .3, 1); lean(X, 8, 0, .35, 0); lean(X, 11, 0, .35, 0); }
      else if (p.mate || p.isPlayer) { lean(X, 2, 0, 0, .10 * u); }
      return true; }
    case 'sitin': { at(X, 'sitIn', clamp(p.t / .85, 0, 1)); const k = clamp(-X[61] / .37, 0, 1); X[61] = lerp(X[61], p.seat / p.sc - .95, k); X[60] *= 1.67 / p.sc; X[62] = 0; O.lift = 0; return true; }
    case 'sitout': { at(X, 'sitOut', clamp(p.t / .66, 0, 1)); const k = clamp(-X[61] / .37, 0, 1); X[61] = lerp(X[61], p.seat / p.sc - .95, k); X[60] = ((p.sitX || 0) + X[60] * 1.74) / p.sc; X[62] = 0; O.lift = 0; return true; }
    case 'floorout': grounded(X, p, t, 1 - clamp(p.t / .7, 0, 1), 0); return true;
    case 'talk': loop(X, 'talk', t); style(X, p); return true;
    case 'cheer': loop(X, 'cheer', t); style(X, p); return true;
    case 'fight': { const f = loco(X, p, t, 'm'); guard(Z, p, t); if (f < 1) mix(X, X, Z, 1 - f, 0, 13, true); upper(X, Z, v > 4 ? .55 : 1); return true; }
    case 'block': loop(Z, 'fightI', t); guard(X, p, t); lean(X, 1, 0, -.22, 0); lean(X, 0, 0, -.08, 0); return true;
    case 'strike': { const H = HITS[p.sk]; if (!H) return false; const S = STRIKE[p.sk], u = p.t < S.hit ? lerp(H[1], H[2], sstep(0, 1, p.t / S.hit) * .35 + p.t / S.hit * .65) : lerp(H[2], H[3], (p.t - S.hit) / Math.max(.01, S.T - S.hit)); at(X, H[0], u); if (p.sk === 'fly') { O.lift = 0; lean(X, 7, 0, .7, 0); lean(X, 8, 0, -.9, 0); } return true; }
    case 'hurt': { const k = p.low ? 'hit2' : ['hitH', 'hitC', 'hit1'][p.id % 3]; at(X, k, clamp(p.t / .46, 0, 1)); return true; }
    case 'woozy': loop(X, 'zomI', t); return true;
    case 'crouch': loop(X, 'crouch', t); return true;
    case 'sneak': case 'sneaky': case 'bushy': case 'lurk': { if (s === 'lurk' && p.hide || s === 'bushy' && p.creep <= .15) { if (s === 'lurk') return play(X, p, t, 'read'); loop(X, 'crouch', t); return true; } const f = clamp(v / .6, 0, 1); p.gs = 'sneak'; loop(X, 'crouch', t); if (f > 0) { gait(Z, Math.max(.5, v), p.ph, 'sneak'); mix(X, X, Z, f); } return true; }
    case 'air': { air(X, p, t); return true; }
    case 'roll': at(X, 'roll', clamp(p.t / .62, 0, 1) * .80 + .06); X[60] = X[62] = 0; O.lift = 0; return true;
    case 'swim': { const q = clamp(v / 1.3, 0, 1); loop(X, 'swimI', t); if (q > 0) { at(Z, 'swimF', p.ph / TAU * .8); mix(X, X, Z, q); } X[60] = X[62] = 0; X[61] = 0; O.lift = 0; const av = p.av || 0; if (Math.abs(av) > .06 && p.isPlayer) { O.m = P.tip(p.h, -av); O.hip = lerp(-.42, -.16, q) * p.sc; } else { O.hip = -1; O.dy = lerp(-.42, -.16, q) * p.sc; } return true; }
    case 'rest': case 'matesit': grounded(X, p, t, clamp(p.t / 1.0, 0, 1), p.t - 1 + (p.isPlayer ? 0 : 3 + p.k)); return true;
    case 'floorin': at(X, 'floorIn', p.t / 1.0); X[60] = X[62] = 0; O.lift = 0; return true;
    case 'getup': if (p.t < .02) loop(Y, still(p), t); at(X, 'layUp', clamp(p.t / .95, 0, 1)); X[60] = X[62] = 0; O.lift = 0; return true;
    case 'open': at(X, 'open', clamp(p.t / .75, 0, 1) * .8); return true;
    case 'drink': case 'eat': at(X, 'eat', clamp(p.t / 1.5, 0, 1)); return true;
    case 'use': at(X, 'use', clamp(p.t / 1.1, 0, 1)); return true;
    case 'pickup': at(X, 'pick', clamp(p.t / .7, 0, 1)); return true;
    case 'throw': at(X, 'toss', clamp(p.t / .8, 0, 1)); return true;
    case 'cast': { const u = p.t; if (u < .35) at(X, 'castS', u / .35); else if (u < 1.1) loop(X, 'castL', t); else at(X, 'cast', (u - 1.1) / .5); return true; }
    case 'kneel': loop(X, 'kneel', t); return true;
    case 'bed': case 'carried': loop(X, 'lie', t); X[60] = X[62] = 0; O.lift = 0; if (s === 'carried') { lean(X, 7, 0, .75, 0); lean(X, 10, 0, .70, 0); lean(X, 8, 0, -1.0, 0); lean(X, 11, 0, -.95, 0); lean(X, 2, 0, -.25, 0); } O.hip = -1; O.dy = .95 * p.sc + (s === 'bed' ? 0 : 0); return true;
    case 'kneel2': loop(X, 'kneel', t); put(X, 5, .1, 1.15, -.25); put(X, 6, 0, .55, 0); lean(X, 2, 0, .22, 0); return true;
    case 'lounge': if (p.lay) { grounded(X, p, t, 1, 20 + p.k); return true; } loop(X, 'lie', t); X[60] = X[62] = 0; O.lift = 0; if (!p.lay) { lean(X, 7, 0, .55, 0); lean(X, 8, 0, -.95, 0); lean(X, 2, .3 * sin(t * .3), 0, 0); } return true;
    case 'handsup': loop(X, still(p), t); put(X, 3, .1, .35, 2.05); put(X, 5, -.1, .35, -2.05); put(X, 4, 0, .75, 0); put(X, 6, 0, .75, 0); X[CURL] = X[CURL + 1] = X[CURL + 2] = X[CURL + 3] = .05; return true;
    case 'arrest': case 'shield': if (v < .12) { if (s === 'shield') return false; loop(X, 'use', t, .7); style(X, p); return true; } loco(X, p, t, 'm'); style(X, p); return true;
    case 'guard': if (v > .06) { loco(X, p, t, 'formal'); return true; } if (p.t1 % 34 > 22.5) return false; loop(X, 'arms', t); return true;
    case 'meet': loop(X, p.glad > 0 ? 'yes' : 'talk', t, .9); return true;
    case 'emote': return emote(X, p, t);
    case 'ticket': loop(X, 'talk', t); return true;
    case 'boogie': return dance(X, p, t);
    case 'knock': at(X, 'knock', clamp(p.t / .8, 0, 1)); X[60] = X[62] = 0; O.lift = 0; return true;
    default: return false;
  }
}
/** how somebody sits when they sit for a while: upright, leaning back, elbows on the knees, one leg over the other */
function seated(X, p, t) {
  const T = 7.5, n = Math.floor(t / T), u = t - n * T, w = sstep(0, .9, u) * (1 - sstep(T - .9, T, u)), L = V.HL, R = V.HR, s = sin(t * 1.3); lean(X, 2, .16 * sin(t * .37) * (1 - w * .4), .02 * s, 0); if (p.item || p.alt === 'phone') return; const big = p.bd ? p.bd[11] : 0; let k = (n * 7 + (p.isPlayer ? 1 : p.id * 3)) % 5; lean(X, 1, 0, .012 * sin(t * 1.6), 0);
  if (big > .06) { const q = (p.sitX || 0) / p.sc, y = (p.seat || .5) / p.sc + .035 + big * .24 + .003 * s, z = .12 + big * .24, x = q + .33 - big * .08; if (k !== 4) k = 0; L(x, y, -z, 1, -.4, -.2, -1, -1); R(x, y, z, 1, -.4, -.2, 1, 1); O.palm = 1; X[CURL] = X[CURL + 1] = X[CURL + 2] = X[CURL + 3] = .30; }
  const q = (p.sitX || 0) / p.sc; // the knees are .43 in front of the hips, .5 up
  if (k === 1) { lean(X, 1, 0, .17 * w, 0); lean(X, 2, 0, -.10 * w, 0); lean(X, 8, 0, .50 * w, 0); lean(X, 11, 0, .34 * w, 0); lean(X, 9, 0, -.14 * w, 0); lean(X, 12, 0, -.06 * w, 0); R(q - .12, .93, .62, w, 0, -.4, -.8, .5); L(q + .26, .60, -.13, w, 0, -.6, -.3, -1); }
  else if (k === 2) { lean(X, 1, .04, -.52 * w, 0); lean(X, 2, 0, .42 * w, 0); L(q + .47, .57, -.06, w, 0, -.3, -.3, -1); R(q + .49, .59, .05, w, 0, -.3, -.3, 1); X[CURL] = X[CURL + 1] = X[CURL + 2] = X[CURL + 3] = .9; }
  else if (k === 3) { lean(X, 1, 0, .07 * w, 0); lean(X, 10, 0, .26 * w, -.30 * w); lean(X, 11, 0, .30 * w, 0); lean(X, 12, 0, -.25 * w, 0); L(q + .34, .70, .02, w, 0, -.4, -.4, -1); R(q + .30, .74, .16, w, 0, -.4, -.3, 1); }
  else if (k === 4) { lean(X, 2, .45 * sin(u * 1.1) * w, .06 * w, 0); lean(X, 8, 0, .16 * w * Math.max(0, sin(t * 7)), 0); }
}
/** on the floor: legs crossed, hugging the knees, or leaning back on the hands. k: 0 standing .. 1 down, u: how long already */
function grounded(X, p, t, k, u) {
  const T = 8, n = Math.max(0, Math.floor(u / T)), q = u - n * T, id = p.isPlayer ? n : n + p.id, A1 = id % 3, B1 = (id + 2) % 3, m = n ? sstep(0, 1.1, q) : 1, e = sstep(0, 1, k), s = sin(t * 1.4), G1 = GND[A1], G0 = GND[B1], g = i => lerp(G0[i], G1[i], m), w = sstep(.35, .85, k), F = V.FL, H = V.FR, L = V.HL, R = V.HR; if (k < 1) at(X, 'floorIn', k * .8); else loop(X, 'stand', t); X[60] = 0; X[62] = 0; X[61] = lerp(Math.min(X[61], 0) * (1 - w), -.82, e); O.lift = 0; if (w < .02) return; const Q = Z; loop(Q, 'stand', t); mix(X, X, Q, w, 0, 13, false); lean(X, 1, 0, (g(0) + .012 * s) * w, 0); lean(X, 2, .20 * sin(t * .4) * w, (g(1) + .02 * sin(t * .9)) * w, 0);
  F(g(2), g(3), g(4), w, 0, g(5), g(6), -1); H(g(7), g(8), g(9), w, 0, g(5), g(6), 1); L(g(10), g(11) + .006 * s, g(12), w, 0, -.6, g(16), -1); R(g(13), g(14) + .006 * s, g(15), w, 0, -.6, g(16), 1); X[CURL] = X[CURL + 1] = X[CURL + 2] = X[CURL + 3] = A1 === 2 ? .15 : .5;
}
/** spine, head, left foot x y z, pole x y, right foot, left hand, right hand, elbow pole */
const GND = [[-.10, .08, .34, .03, .13, .3, .25, .42, .03, -.13, .30, .26, -.33, .30, .26, .33, 0], [-.22, .16, .50, .02, -.10, 0, 1, .54, .02, .11, .40, .36, .05, .42, .39, -.06, 0], [.30, -.22, .84, .03, -.12, 0, 1, .70, .02, .14, -.30, .03, -.25, -.30, .03, .25, .2]];
/** put, but only by so much */
const put2 = (o, b, ry, rz, rx, w) => { Y.set(o); put(Y, b, ry, rz, rx); mix(o, o, Y, w, b, b + 1, false); };
/** fists up */
export function guard(X, p, t) { at(X, 'punR', 0); const b = sin(t * 5.2 + p.k); lean(X, 1, .02 * b, .015 * b, 0); return X; }
/** in the air: legs keep the stride they left with, or tuck */
function air(X, p, t) { const v = Math.abs(p.v) / p.sc, f = clamp((v - 1.2) / 3.2, 0, 1), up = clamp(p.vy / 6, -1, 1); loop(X, 'jumpL', t); if (f > 0) { const ph = p.lead ? .02 : .52; gait(Z, clamp(v, 3, 8.4), (ph + .03 * sin(t * 6)) * TAU, 'm'); mix(X, X, Z, f * .9); lean(X, 0, 0, .06 * up, 0); } else { lean(X, 7, 0, .25 + .30 * up, 0); lean(X, 8, 0, -.35 - .35 * up, 0); lean(X, 10, 0, .10, 0); lean(X, 11, 0, -.20, 0); } X[60] = X[61] = X[62] = 0; X[ABS] = 1; O.lift = 0; }
/** things people do while they stand about */
export function play(X, p, t, a) {
  switch (a) {
    case 'phone': loop(X, 'phone', t); break; case 'dance': dance(X, p, t); return true; case 'wave': loop(X, p.f ? 'waveF' : 'wave', t); break; case 'talk': case 'whisper': loop(X, 'talk', t); break; case 'cheer': loop(X, 'cheer', t); break; case 'crouch': loop(X, 'crouch', t); return true; case 'arms': loop(X, 'arms', t); break; case 'rail': loop(X, 'rail', t); return true; case 'sell': { const q = (t * .11 + p.k) % 1; loop(X, q < .35 ? 'talk' : q < .5 ? p.f ? 'waveF' : 'wave' : q < .8 ? still(p) : 'use', t); break; } case 'rest': grounded(X, p, t, 1, t * .8); return true; case 'pour': loop(X, 'pour', t); return true; case 'twirl': case 'magic': loop(X, 'castL', t); break; case 'monument': { loop(X, 'stand', 0); const q = p.pz ?? 0; if (q === 0) put(X, 5, -.2, 1.6, -.2); else if (q === 1) { put(X, 5, 0, .4, -2.3); } return true; } case 'carry': loop(X, still(p), t); put(X, 3, .2, .85, -.2); put(X, 5, -.2, .85, .2); put(X, 4, 0, .8, 0); put(X, 6, 0, .8, 0); return true;
    case '': case undefined: case null: { const q = Math.floor(t * .045 + p.k * 3) % 5; loop(X, q === 1 ? 'arms' : still(p), t); break; }
    default: return false;
  }
  style(X, p); return true;
}
/** everybody has their own way of dancing */
export function dance(X, p, t, k = p.dn ?? p.id % 5) {
  switch (k) {
    case 0: loop(X, 'dance', t, 1); break;
    case 1: { loop(X, 'dance', t, .5); const s = sin(t * 6.2), c = cos(t * 3.1); lean(X, 0, .18 * c, 0, .10 * s); put(X, 3, 0, .4 + .4 * s, 1.5 + .4 * c); put(X, 5, 0, .4 - .4 * s, -1.5 + .4 * c); break; }
    case 2: { loop(X, 'castL', t, 1.6); const s = sin(t * 7.4); lean(X, 0, .22 * sin(t * 3.7), 0, .12 * s); lean(X, 1, -.2 * sin(t * 3.7), 0, -.10 * s); break; }
    case 3: { loop(X, 'cheer', t, 1); lean(X, 0, .25 * sin(t * 3), 0, .08 * sin(t * 6)); break; }
    default: { gait(X, 1.3, t * 6.2, 'm'); const s = sin(t * 6.2); lean(X, 0, .3 * s, 0, .10 * cos(t * 6.2)); put(X, 4, 0, 1.5, 0); put(X, 6, 0, 1.5, 0); }
  }
  X[60] = X[62] = 0; return true;
}
/** what the player and friends do with G and the wheel: p.em says which, p.t since when */
export const EMOTES = {
  wave: { n: 'Wave', T: 1.8, mood: 'nice' }, dance: { n: 'Dance', T: 0, mood: 'fun' }, groove: { n: 'Groove', T: 0, mood: 'fun' }, robot: { n: 'Robot dance', T: 0, mood: 'fun' }, chicken: { n: 'Chicken dance', T: 0, mood: 'tease' }, laugh: { n: 'Point and laugh', T: 3, mood: 'tease' }, loser: { n: 'Loser!', T: 2.2, mood: 'tease' }, nose: { n: 'Nyah nyah', T: 2.4, mood: 'tease' }, butt: { n: 'Kiss this', T: 2.4, mood: 'rude' }, arm: { n: 'Up yours', T: 1.8, mood: 'rude' }, bring: { n: 'Come at me', T: 2.2, mood: 'rude' }, flex: { n: 'Flex', T: 3, mood: 'show' }, kiss: { n: 'Blow a kiss', T: 1.9, mood: 'love' }, heart: { n: 'Heart hands', T: 2.6, mood: 'love' }, bow: { n: 'Take a bow', T: 2.2, mood: 'nice' }, clap: { n: 'Clap', T: 2.6, mood: 'nice' }, face: { n: 'Facepalm', T: 2.2, mood: 'tease' }, cry: { n: 'Cry', T: 3, mood: 'sad' }, sit: { n: 'Sit down', T: 0, mood: 'calm' }, zombie: { n: 'Zombie', T: 0, mood: 'scare' },
  yes: { n: 'Nod', T: 1.5, mood: 'nice' }, no: { n: 'Shake your head', T: 1.5, mood: 'tease' }, shrug: { n: 'Shrug', T: 1.6, mood: 'calm' }, point: { n: 'Point', T: 1.6, mood: 'tease' },
};
function emote(X, p, t) {
  const k = p.em, u = p.t, E = EMOTES[k], T = E && E.T || 0, g = T ? sstep(0, .22, u) * (1 - sstep(T - .28, T, u)) : sstep(0, .25, u), s = sin; loop(Y, still(p), t); X.set(Y); O.lift = 1; const L = V.HL, R = V.HR;
  switch (k) {
    case 'wave': loop(X, p.f ? 'waveF' : 'wave', u); break; case 'dance': loop(X, 'dance', t); break; case 'groove': dance(X, p, t, 2); break; case 'robot': { const q = Math.floor(t * 2.6), r = sstep(0, .35, t * 2.6 - q), a = n => { const f = i => s(i * 12.9898 + n * 78.233) * 43758.5453 % 1; return lerp(f(q), f(q + 1), r); }; put(X, 1, a(1) * .5, 0, 0); put(X, 2, a(2) * .7, a(3) * .15, 0); put(X, 3, 0, .8 + a(4) * .8, -.45); put(X, 5, 0, .8 + a(5) * .8, .45); put(X, 4, 0, 1.5, a(6) * 1.2); put(X, 6, 0, 1.5, a(7) * 1.2); X[64] = X[65] = X[66] = X[67] = 0; break; }
    case 'chicken': { const f = Math.abs(s(t * 9)); lean(X, 0, 0, -.25, 0); lean(X, 7, 0, .75, -.2); lean(X, 10, 0, .75, .2); lean(X, 8, 0, -1.1, 0); lean(X, 11, 0, -1.1, 0); lean(X, 2, 0, .25 * s(t * 9), 0); L(.02, 1.30, -.17 - .02 * f, 1, 0, -.1, .5 + f, -1); R(.02, 1.30, .17 + .02 * f, 1, 0, -.1, .5 + f, 1); put(X, 1, 0, -.1, .06 * s(t * 4.5)); break; }
    case 'laugh': { const q = s(t * 13) * .03; lean(X, 0, 0, -.16 * g, 0); lean(X, 1, 0, (-.12 + q) * g, 0); lean(X, 2, 0, (.22 + q) * g, 0); L(.16, 1.10, .02, g); R(.62, 1.42 + q, .08, g, 0, 0, -1, .4); X[66] = .2; X[67] = 1.4; break; }
    case 'loser': R(.17, 1.74, .035, g, 0, 0, -.6, 1); lean(X, 2, 0, .06 * g, .10 * s(t * 3) * g); X[66] = .1; X[67] = .1; break;
    case 'nose': { const w = .02 * s(t * 16); L(.23 + w, 1.61, -.02, g, 0, 0, -.3, -1); R(.31 + w, 1.61, .02, g, 0, 0, -.3, 1); lean(X, 0, 0, -.12 * g, 0); lean(X, 2, 0, 0, .14 * s(t * 5) * g); X[64] = X[65] = X[66] = X[67] = .15 + .15 * s(t * 16); break; }
    case 'butt': { O.ry = PI * g; const w = s(t * 10); lean(X, 0, .10 * w * g, -.62 * g, .16 * w * g); lean(X, 1, 0, -.10 * g, 0); lean(X, 2, -.75 * g, .45 * g, 0); lean(X, 7, 0, .80 * g, -.1); lean(X, 10, 0, .80 * g, .1); lean(X, 8, 0, -.42 * g, 0); lean(X, 11, 0, -.42 * g, 0); R(-.17, .98 + .04 * Math.max(0, w), .17, g, 0, -.6, .2, 1); L(.26, .72, -.16, g); break; }
    case 'arm': { const k2 = sstep(.25, .5, u) * g; R(.36, lerp(1.05, 1.56, k2), .10, g, 0, .1, -1, .6); L(.27, 1.27, .08, g, 0, .3, -.4, -1); X[66] = X[67] = 1.5; lean(X, 1, 0, -.06 * g, 0); break; }
    case 'bring': { const w = .5 + .5 * s(t * 7); lean(X, 0, 0, -.06, 0); L(.44, 1.10, -.34, g, 0, -.3, -1, -.6); R(.44, 1.10, .34, g, 0, -.3, -1, .6); X[64] = X[65] = X[66] = X[67] = .2 + 1.2 * w; lean(X, 2, 0, .12 * g, 0); break; }
    case 'flex': { const w = .5 + .5 * s(t * 3.4); L(.02 - .05 * w, 1.66 - .05 * w, -.36 + .07 * w, g, 0, -.2, .1, -1); R(.02 - .05 * w, 1.66 - .05 * w, .36 - .07 * w, g, 0, -.2, .1, 1); X[64] = X[65] = X[66] = X[67] = 1.5; lean(X, 2, .45 * s(t * 1.7) * g, 0, 0); lean(X, 1, 0, .06 * g, 0); break; }
    case 'kiss': { const a = sstep(0, .3, u) * (1 - sstep(.55, .85, u)), b = sstep(.6, .95, u) * (1 - sstep(1.5, 1.85, u)); R(lerp(.13, .52, b), lerp(1.58, 1.42, b), lerp(.02, .14, b), Math.max(a, b), 0, 0, -1, .7); lean(X, 2, 0, -.06 * b, .06); X[66] = X[67] = .1; break; }
    case 'heart': { const b = s(t * 5) * .012; L(.27, 1.36 + b, -.06, g, 0, -.6, .1, -1); R(.27, 1.36 + b, .06, g, 0, -.6, .1, 1); lean(X, 2, 0, 0, .09 * s(t * 2.2) * g); X[64] = X[66] = .9; X[65] = X[67] = .6; break; }
    case 'bow': { const b = sstep(.1, .6, u) * (1 - sstep(1.35, 1.9, u)); lean(X, 0, 0, -.55 * b, 0); lean(X, 1, 0, -.35 * b, 0); lean(X, 2, 0, -.2 * b, 0); lean(X, 7, 0, .55 * b, 0); lean(X, 10, 0, .55 * b, 0); R(.20, 1.14, -.06, b); L(-.25, 1.30, -.42, b); break; }
    case 'clap': { const w = Math.abs(s(t * 9)); L(.36, 1.28, -.02 - .09 * w, g, 0, -.4, -.6, -1); R(.36, 1.28, .02 + .09 * w, g, 0, -.4, -.6, 1); X[64] = X[65] = X[66] = X[67] = .08; break; }
    case 'face': R(.135, 1.645, .02, g, 0, 0, -1, .5); lean(X, 2, 0, -.34 * g, .06 * s(t * 5) * g); lean(X, 1, 0, -.10 * g, 0); X[66] = .25; X[67] = .2; break;
    case 'cry': { const w = s(t * 7) * .02; lean(X, 1, 0, (-.20 + w) * g, 0); lean(X, 2, 0, -.30 * g, 0); L(.14, 1.61 + w, -.045, g, 0, .1, -1, -.7); R(.14, 1.61 - w, .045, g, 0, .1, -1, .7); X[64] = X[65] = X[66] = X[67] = 1.3; break; }
    case 'sit': grounded(X, p, t, clamp(u, 0, 1), u - 1); break;
    case 'yes': lean(X, 2, 0, .16 * s(u * 11) * g, 0); lean(X, 1, 0, .03 * s(u * 11) * g, 0); break; case 'no': lean(X, 2, .42 * s(u * 10) * g, .04 * g, 0); break;
    case 'shrug': { const q = sstep(0, .3, u) * (1 - sstep(1.1, 1.5, u)); L(.24, 1.14 + .05 * q, -.40, q, 0, -.4, -1, -.7); R(.24, 1.14 + .05 * q, .40, q, 0, -.4, -1, .7); lean(X, 3, 0, 0, .16 * q); lean(X, 5, 0, 0, -.16 * q); lean(X, 2, 0, 0, .14 * q); X[64] = X[65] = X[66] = X[67] = .1; break; } case 'point': R(.64, 1.42, .10, g, 0, 0, -1, .4); X[66] = .2; X[67] = 1.4; break;
    case 'zombie': if (p.v > .1) gait(X, Math.max(.5, p.v), p.ph, 'woozy'); else loop(X, 'zomI', t); break;
    default: return false;
  }
  return true;
}
/** how a body carries itself: bent with age, rolling with weight, swaying */
export function style(X, p) {
  const g = p.gait, b = p.bd, m = clamp(Math.abs(p.v) / 1.1, 0, 1), c = cos(p.ph) * m, a = b[11]; if (a) { lean(X, 3, 0, 0, a); lean(X, 5, 0, 0, -a); } if (b[10] > .035) { const w = (b[10] - .03) * 2.0; lean(X, 7, 0, 0, w); lean(X, 10, 0, 0, -w); bend(X, 9, 0, 0, -w); bend(X, 12, 0, 0, w); }
  if (g === 'old') { lean(X, 0, 0, -.07, 0); lean(X, 1, 0, -.30, 0); lean(X, 2, 0, .30, 0); lean(X, 7, 0, .16, 0); lean(X, 10, 0, .16, 0); bend(X, 8, 0, -.22, 0); bend(X, 11, 0, -.22, 0); } else if (g === 'fat') { lean(X, 0, 0, .06, .12 * c); lean(X, 1, 0, .02, -.09 * c); } else if (g === 'wide') { lean(X, 0, 0, .02, .05 * c); lean(X, 1, 0, 0, -.04 * c); } else if (g === 'buff') { lean(X, 1, -.06 * sin(p.ph) * m, .05, 0); } else if (g === 'sway') { lean(X, 0, 0, 0, .085 * c); lean(X, 1, 0, .04, -.075 * c); } else if (g === 'slouch') { lean(X, 1, 0, -.13, 0); lean(X, 2, 0, .14, 0); }
  const i = p.item; if (i && i.at === 'hug') { put(X, 3, .5, .55, -.30); put(X, 5, -.5, .55, .30); put(X, 4, 0, 1.25, .5); put(X, 6, 0, 1.25, -.5); } else if (i && !p.arm) { const r = i.side ?? 1, u = r ? 5 : 3, k = r ? 1 : -1; if (i.at === 'hang') { loop(Z, 'stand', 0); arms(X, Z, .8, r ? 1 : -1); X[CURL + r * 2] = X[CURL + 1 + r * 2] = 1.35; } else if (i.at === 'up' || i.at === 'balloon') { put(X, u, 0, .50, k * .45); put(X, u + 1, 0, 1.35, 0); X[CURL + r * 2] = .9; X[CURL + 1 + r * 2] = .8; } else if (i.at === 'cane') { const f = sin(p.ph) * m; put(X, 5, 0, .36 - .18 * f, .45); put(X, 6, 0, .50 - .12 * f, 0); X[CURL + 2] = X[CURL + 3] = 1.2; } else if (i.at === 'sack') { put(X, 5, 0, -.25, .2); put(X, 6, 0, 2.2, 0); } }
}
export { euler, mix, make, lean, bend, UP, ABS, CURL };
