// What people make of your gestures: some wave back, some join in, some come after you.
import { wrap } from './util.js';
import { SAY } from './folk.js';
import { EMOTES } from './anim.js';
Object.assign(SAY, {
  teased: ['Say that to my face!', 'Very funny. VERY funny.', 'Do you want a slap? They are free today.', 'What did you just do?!', 'I will remember this.', 'You just made a mistake.'], teasedcry: ['Why are you so MEAN?', 'I am telling everybody!', 'That hurt more than you know!'], teaseback: ['Right back at you!', 'Oh yeah? Watch this!', 'Amateur.', 'Is that all you have?'], copwarn: ['Careful. I am in a mood.', 'Do that again. I dare you.', 'I can arrest you for less.'], joinin: ['I know this one!', 'Make room!', 'My song! MY SONG!', 'Watch and learn!'], impressed: ['Woah.', 'Do that again!', 'Now THAT is an arm.', 'I felt that from here.'], kissback: ['Oh my.', 'Right in the heart!', 'Catch this one!', 'You do that to everybody, do you not?'], zombie1: ['ZOMBIE! RUN!', 'It has started! It has STARTED!'], console: ['Hey. It gets better.', 'Do you need a hug?', 'There, there.'],
});
export class Tease {
  constructor(g) { this.g = g; this.q = []; this.warn = 0; this.mob = 0; }
  /** you do something with your body */
  play(k) { const g = this.g, P = g.player, E = EMOTES[k]; if (!E || P.mode !== 'foot' && !(P.mode === 'do' && P.p.st === 'emote') || !P.ground || P.held || P.hen || P.load1) return false; P.free(); P.do('emote', E.T || 6); P.p.em = k; P.p.glad = E.mood === 'tease' || E.mood === 'fun' ? 1.5 : 0; g.crew.mimic(k, E.T || 6); g.emit('emoted', { k, x: P.x, y: P.y + 2, z: P.z }); g.stat.emotes = (g.stat.emotes || 0) + 1; this.react(k, E.mood); return true; }
  later(t, f) { this.q.push({ t, f }); }
  react(k, mood) {
    const g = this.g, P = g.player, R = g.R, p = P.p, back = q => { q.next1 = q.post ? 'idle' : 'walk'; }; let n = 0; g.people.grid.each(P.x - 9, P.z - 9, P.x + 9, P.z + 9, q => {
      if (q === p || q.mate || q.inCar || !q.up || q.out || n > 9 || q.st === 'flirt' || ['nurse', 'patient', 'inmate', 'fireman', 'medic'].includes(q.role)) return; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > 9 || d > 3.5 && Math.cos(Math.atan2(dz, dx) - p.h) < .1 && mood !== 'fun') return; const T = q.temper; n++; const face = () => { if (!['sit', 'lie', 'lounge'].includes(q.st)) q.h = Math.atan2(p.z - q.z, p.x - q.x); }, em = (e, t) => { if (['sit', 'lie', 'lounge'].includes(q.st)) return; q.em = e; q.go('emote'); q.pt = t; back(q); };
      this.later(.35 + R() * .9, () => {
        if (q.gone || q.out || !q.up || q.inCar) return; if (q.role === 'goon') { if (mood === 'tease' && g.goons) { g.goons.alarm(q, p); g.people.speak(q, 'teased', 1); } return; } if (!q.calm && q.st !== 'talk') return; face(); if (k === 'zombie') { if (q.role === 'cop') return; g.people.speak(q, 'zombie1', .5); q.post = g.people.free(q); q.go('panic'); q.pa = Math.atan2(dz, dx); q.pt = 4; return; } if (k === 'cry' || k === 'face') { if (R() < .4) { em('bow', 1.9); g.people.speak(q, 'console', 1); } return; }
        if (mood === 'nice') { if ((k === 'kiss' || k === 'heart') && q.kind === 'adult' && !q.role && !q.kin) { q.heart = Math.min(2.4, (q.heart || 0) + .55); q.glad = 4; g.emit('love', { n: Math.floor(q.heart), who: q }); g.people.speak(q, 'kissback', .8); if (R() < .5) em(R() < .5 ? 'kiss' : 'heart', 2); if (R() < .4 && g.romance.fit(q)) g.romance.notice(q, true); return; } g.people.speak(q, 'hi', .5); q.glad = 2; em(k === 'clap' || k === 'bow' ? k : 'wave', 1.8); return; }
        if (mood === 'fun') { if (R() < (q.kid ? .85 : T === 'scared' ? .25 : .55)) { q.dn = R.i(5); em('dance', 3 + R() * 4); g.people.speak(q, 'joinin', .35); if (++this.mob === 5) { g.emit('flashmob', { x: P.x, y: P.y + 2.4, z: P.z }); g.score(60, P.x, P.y + 2.6, P.z, 'party'); } this.later(6, () => { this.mob = Math.max(0, this.mob - 1); }); } else em(R() < .5 ? 'clap' : 'laugh', 2); return; } if (k === 'flex') { g.people.speak(q, 'impressed', .6); em(T === 'tough' ? 'flex' : R() < .6 ? 'clap' : 'laugh', 2); return; }
        // mean ones
        if (q.role === 'cop') { this.warn++; this.later(14, () => { this.warn = Math.max(0, this.warn - 1); }); if (this.warn > 1) g.police.add(.7, P.x, P.z, 'tease'); else { q.go('angry'); q.pt = 2; g.people.speak(q, 'copwarn', 1); } return; } if (q.kid) { em('laugh', 2); return; } if (q.old) { q.go('angry'); q.pt = 2.4; g.people.speak(q, 'teased', .7); return; } if (T === 'tough' || T !== 'scared' && T !== 'crier' && R() < .22) { if (q.post) q.post = g.people.free(q); q.item = null; q.foe = p; q.fury = 20; q.go('fight'); g.people.speak(q, 'teased', 1); return; } if (T === 'scared') { q.post = g.people.free(q); q.go('panic'); q.pa = Math.atan2(dz, dx); q.pt = 2.5; return; } if (T === 'crier') { if (q.post) q.post = g.people.free(q); q.go('cry'); q.pt = 4; g.people.speak(q, 'teasedcry', 1); g.emit('tears', { p: q, x: q.x, y: q.y + 1.6, z: q.z }); return; }
        if (R() < .5) { em(R.pick(['arm', 'loser', 'nose', 'butt', 'bring']), 2.2); g.people.speak(q, 'teaseback', .8); } else { q.go('angry'); q.pt = 2.2; g.people.speak(q, 'teased', .8); }
      });
    });
  }
  step(dt) { for (let i = this.q.length - 1; i >= 0; i--) if ((this.q[i].t -= dt) <= 0) { const f = this.q[i].f; this.q.splice(i, 1); f(); } }
}
void wrap;
