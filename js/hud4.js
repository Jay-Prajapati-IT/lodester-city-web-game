// Words for fires, wounds, love, rare creatures and everything else that came with the grown-up half of town.
import { GUNS } from './sim/guns.js';
import { EMOTES } from './sim/anim.js';
const cap = s => s[0].toUpperCase() + s.slice(1);
/** returns true when it had something to say about e */
export function say3(X, e, pick, T, far, tch) {
  const h = X.h, g = X.g, P = g.player; switch (e.t) {
    case 'hint': return T(e.a, e.b, 'note');
    // hurt and healed
    case 'blood': case 'pool': return true; case 'ouch': h.x3.pain = Math.min(1, h.x3.pain + e.n / 30); return true; case 'aided': if (!far) h.pop('PATCHED UP', e.x, e.y + 1, e.z, 'g'); return true; case 'lifted': X.tip('lift', `You are carrying ${e.who.name}`, 'Bring them to City Hospital. Set a pin on the map if you are lost'); return true; case 'putdown': return true;
    case 'delivered': T(`${e.who.name} will make it`, `+${e.n} coins from the hospital`); h.wallet(); return true; case 'ward': return T('You woke up in hospital', e.n ? `The bill: ${e.n} coins` : 'On the house. This time', 'note'); case 'called': return T(e.k === 'fire' ? 'Fire engine on its way' : 'Ambulance on its way', null, 'note');
    // fire
    case 'blaze': return T(e.n ? `Fire near ${e.n}` : 'Something is burning', 'Look for the flame on the map. A fire hose puts it out', 'bad'); case 'allclear': return T('The fire is out', e.mine > 2 ? 'You did that. Drinks are on the town' : 'The crew did good work', e.mine > 2 ? '' : 'note'); case 'smash': case 'scorch': return true;
    // guns
    case 'tyre': if (e.me) X.tip('tyre', 'You have a flat tyre', 'It still drives, badly. Fizz Fuel fixes it', 'bad'); else if (!far && e.by && e.by.isPlayer) h.pop('TYRE!', e.x, e.y + .9, e.z, ''); return true; case 'iced': if (!far) h.pop('FROZEN', e.x, e.y + 1.2, e.z, ''); return true; case 'shrunk': if (!far) h.pop('SHRUNK', e.x, e.y + .8, e.z, ''); return true; case 'mark': X.mark(0); return true; case 'boltpop': case 'impact': case 'jet': case 'bolt': case 'hopon': return true;
    case 'armed': return T(`${e.who.name} takes the ${GUNS[e.k].n}`, null, 'note'); case 'boosted': return T(e.n, e.t, 'note');
    // love and gestures
    case 'kiss': return true; case 'married': h.big('Just married', `${e.who.name} is your ${e.word} now`); return true; case 'cheers': return T('Cheers', null, 'note'); case 'emoted': return true; case 'flashmob': h.pop('FLASH MOB!', e.x, e.y + .6, e.z, 'b'); return true; case 'later': return true; case 'love': return false;
    // rare creatures
    case 'zride': { const S = e.z.S; X.tip('zr' + e.z.k, e.z.name, S.inside ? tch ? 'Shoot fires, Aim sends rockets' : 'Click shoots, right click sends rockets. E gets out' : S.air ? tch ? 'Jump lifts off, look where you want to fly' : 'Hold Space to lift off, fly where you look. Click breathes fire. Z goes down' : tch ? 'Push the stick far to run. Shoot bites' : 'Shift runs, click bites. E gets off'); return true; } case 'zoff': return true; case 'zstay': return T(e.on ? `${e.z.name} waits here` : `${e.z.name} comes along`, null, 'note'); case 'zpower': case 'zapline': case 'goo': case 'stomp': case 'power': return true; case 'roar2': if (!far && !e.soft) h.pop('ROOOAR', e.x, e.y + 1, e.z, 'b'); return true;
    case 'zlow': return T(`${e.z.name} is too big for this roof`, 'It jumped down and waits for you on the street'); case 'soon': return true;
    case 'knocked': return false; case 'tick': case 'firework': case 'weather': case 'balloons': case 'poof': return true;
  } return false;
}
/** what E and G do beside the new things: [long, short, key, long G, short G] */
export function ask3(g, P) {
  if (g.water.mine) return ['', 'Get off', 'E', '', g.water.mine.k === 'duck' ? 'Quack' : 'Boost']; if (g.water.near && !P.load1) { const a = g.water.ask(); return [a[0], a[1], 'E']; }
  if (g.park.near && !P.load1 && !(P.who && P.who.st === 'down') && !P.chest) { const a = g.park.ask(); return [a[0], a[1], 'E']; } if (g.park.mine) return ['Get off', 'Get off', 'E'];
  if (P.load1) { const H = g.rescue.PL && g.rescue.PL.hospital, d = H ? Math.hypot(P.x - H.desk[0], P.z - H.desk[1]) : 99; return [d < 4 ? `Hand ${P.load1.name} over` : `Put ${P.load1.name} down`, d < 4 ? 'Hand over' : 'Put down', 'E']; } const w = P.who; if (w && w.st === 'down') return [`Help ${w.name}`, 'Help', 'E']; if (w && w.st === 'flirt') return [`Talk to ${w.name}`, 'Talk', 'E', 'Give a compliment', 'Be nice']; if (w && w.role === 'keeper') return [`Order something from ${w.name}`, 'Order', 'E'];
  if (P.pet && !w && !P.chest) { const z = P.pet; return [z.S.ride ? z.S.inside ? `Climb into ${z.name}` : `Ride ${z.name}` : `Play with ${z.name}`, z.S.ride ? z.S.inside ? 'Climb in' : 'Ride' : 'Play', 'E', z.stay ? `Tell ${z.name} to come` : `Tell ${z.name} to wait`, z.stay ? 'Come' : 'Wait']; } if (P.atDesk && (P.hp < 97 || (P.p.wound || 0) > .05)) return ['See the nurse for 10 coins', 'Get treated', 'E']; if (!w && g.romance && g.romance.bed) { const q = g.romance.who2(); if (q) return [`Lie down with ${q.name}`, 'Lie down', 'E']; } return null;
}
void cap; void EMOTES;
