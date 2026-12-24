// Panel gaps, lamps, grilles, plates and lettering for the everyday vehicles.
// All of it is worked out per pixel from small tables, so it stays sharp however close you get.
import * as THREE from 'three';
export const NR = 22, NS = 20;
// where a mark sits, seen from outside: rear and front (z mirrored or signed), right and left side, top
const R = 1, F = 2, RS = 4, FS = 8, SR = 16, SL = 32, SB = 48, T = 64, TM = 128;
const TRIM = 1, GLASS = 2, CHROME = 3, HEAD = 4, TAIL = 5, IND = 6, REV = 7, BARS = 8, TEETH = 9, LOUVRE = 10, PLATE = 11, ART = 12, EMB = 13, LED = 14, FLAP = 15;
const L = n => 1 << n, NOT = n => 0xffff & ~(1 << n); // liveries: 0 none, 1 cab, 2 patrol, 3 parcels, 4 ices, 5 stripes, 6 monster, 7 bus
// a mark: where, centre, half size, corner radius (-1 = ellipse), material, { a: artwork, l: liveries, s: slant, n: variants }
const plate = (w, x, y) => [w, x, y, .235, .050, .012, PLATE];
export const BODY = {
  pip: {
    x: [-1.1, 1.1], lamp: [.55, .665, .62, .74],
    m: [[F, .55, .665, .132, .132, -1, HEAD], [F, .60, .425, .058, .034, -1, IND], [F, 0, .345, .44, .040, .035, TRIM], [F, 0, .722, .285, .030, .03, CHROME], [F, 0, .722, .266, .016, .016, TRIM], plate(FS, 0, .575), [R, .62, .74, .092, .118, -1, TAIL], [R, .62, .74, .034, .044, -1, REV], [R, 0, .345, .44, .040, .035, TRIM], plate(RS, 0, .592), [RS, -.36, .862, .105, .046, 0, ART, { a: 'pip' }], [R, 0, .682, .085, .015, .012, TRIM], [SR, -1.02, .80, .072, .072, .025, FLAP]],
    g: [[R, .50, 1.0, .50, .57], [R, .50, .57, .465, .53], [R, 0, .53, .465, .53], [SB, .86, .30, .90, .60], [SB, .90, .60, .80, .985], [SB, -.225, .985, -.225, .30], [SB, -.225, .285, .86, .285], [TM, .98, .60, 1.44, .53], [TM, 1.44, .53, 1.55, .32], [TM, 1.55, .32, 1.58, 0]],
  },
  sedan: {
    x: [-1.4, 1.3], lamp: [.66, .668, .60, .80],
    m: [[F, .66, .668, .190, .058, .035, HEAD, { s: .12 }], [F, 0, .655, .37, .056, .03, BARS], [F, 0, .365, .50, .055, .045, TRIM], [F, .70, .475, .090, .022, .018, IND], plate(FS, 0, .487), [R, .585, .80, .305, .058, .035, TAIL], [R, .37, .80, .050, .030, .014, REV], [R, 0, .365, .50, .045, .04, TRIM], plate(RS, 0, .80), [RS, .43, .672, .125, .040, 0, ART, { a: 'avenue', l: L(0) }], [SB, 0, .328, .95, .011, .005, CHROME], [SR, -1.62, .85, .070, .070, .022, FLAP], [SB, .37, .495, .27, .060, 0, ART, { a: 'cab', l: L(1) }], [RS, 0, .672, .22, .049, 0, ART, { a: 'cab', l: L(1) }], [SB, .37, .705, .27, .060, 0, ART, { a: 'patrol', l: L(2) }], [T, 0, -1.42, .25, .056, 0, ART, { a: 'patrol', l: L(2) }], [RS, 0, .672, .22, .049, 0, ART, { a: 'patrolb', l: L(2) }]],
    g: [[TM, -1.93, 0, -1.93, .66], [TM, -1.93, .66, -2.30, .66], [R, .66, .97, .66, .645], [R, .66, .645, .625, .608], [R, 0, .608, .625, .608], [SB, 1.0, .30, 1.02, .62], [SB, 1.02, .62, .92, .96], [SB, -.25, .985, -.25, .30], [SB, 1.0, .285, -.88, .285], [SB, -1.12, .99, -1.05, .75], [SB, -1.05, .75, -.90, .52], [SB, -.90, .52, -.88, .285], [TM, 1.08, .70, 1.94, .58], [TM, 1.94, .58, 2.09, .36], [TM, 2.09, .36, 2.12, 0]],
  },
  roadster: {
    x: [-1.2, 1.2], lamp: [.585, .615, .52, .655],
    m: [[F, .585, .615, .128, .102, -1, HEAD], [F, .64, .43, .072, .032, -1, IND], [F, 0, .42, .42, .105, -1, TEETH], [R, .60, .655, .062, .062, -1, TAIL], [R, .44, .655, .062, .062, -1, TAIL], plate(RS, 0, .55), [RS, 0, .772, .19, .058, 0, ART, { a: 'breeze' }], [R, 0, .345, .30, .034, .03, TRIM], [R, .52, .41, .055, .024, .02, REV], [SB, 0, .322, .78, .010, .005, CHROME], [SR, -1.30, .80, .058, .058, -1, CHROME], [SR, -1.30, .80, .044, .044, -1, FLAP]],
    g: [[TM, -1.04, 0, -1.04, .50], [TM, -1.04, .50, -1.68, .40], [R, 0, .712, .33, .712], [R, .33, .712, .40, .82], [SB, .56, .29, .58, .87], [SB, -.38, .87, -.38, .29], [SB, -.38, .285, .56, .285], [TM, .72, .62, 1.60, .48], [TM, 1.60, .48, 1.74, .26], [TM, 1.74, .26, 1.77, 0]],
  },
  pickup: {
    x: [-2.0, 1.8], lamp: [.74, .90, .86, .94],
    m: [[SB, 0, .39, 3, .080, 0, TRIM], [R | F, 0, .30, 2, .155, 0, TRIM], [F, .74, .90, .138, .108, .04, HEAD], [F, .74, .752, .130, .024, .012, IND], [F, 0, .87, .57, .128, .03, BARS], [F, 0, .87, .235, .052, .02, TRIM], [FS, 0, .87, .20, .040, 0, ART, { a: 'mule', l: NOT(6) }], [FS, 0, .87, .22, .050, 0, ART, { a: 'biscuit', l: L(6) }], plate(FS, 0, .672), [R, .86, .92, .068, .172, .03, TAIL], [R, .86, .825, .046, .034, .012, REV], [R, 0, 1.052, .115, .022, .012, TRIM], [RS, 0, .89, .40, .080, 0, EMB, { a: 'mule', l: NOT(6) }], [RS, 0, .90, .56, .128, 0, ART, { a: 'biscuit', l: L(6) }], plate(RS, 0, .718), [SL, -2.15, 1.01, .085, .085, .03, FLAP], [SB, .14, .655, .44, .100, 0, ART, { a: 'biscuit', l: L(6) }]],
    g: [[R, .775, 1.16, .775, .655], [R, 0, .655, .775, .655], [SB, 1.10, .47, 1.14, .80], [SB, 1.14, .80, 1.08, 1.17], [SB, .072, 1.18, .072, .47], [SB, -.80, 1.18, -.80, .47], [SB, -.985, 1.18, -.985, .47], [TM, 1.24, .82, 2.34, .77], [TM, 2.34, .77, 2.36, 0]],
  },
  van: {
    x: [-2.0, 1.8], lamp: [.74, .80, .88, 1.06],
    m: [[R | F, 0, .23, 2, .236, 0, TRIM], [F, .74, .80, .168, .138, -1, HEAD], [F, .76, .572, .115, .042, -1, IND], [F, 0, .80, .45, .062, .05, LOUVRE], plate(FS, 0, .575), [FS, 0, .965, .16, .040, 0, ART, { a: 'boxer', l: L(0) }], [R, .885, 1.06, .068, .262, .04, TAIL], [R, .885, .865, .046, .040, .012, REV], [R, .40, 1.61, .285, .280, .06, GLASS, { l: L(0) }], [RS, .11, 1.10, .078, .018, .01, TRIM], plate(RS, -.42, .64), [R, .80, .80, .036, .028, .008, TRIM], [R, .80, 1.90, .036, .028, .008, TRIM], [SR, -1.34, 1.27, .78, .011, .005, TRIM], [SB, -.86, 1.60, .92, .355, 0, ART, { a: 'wobbly', l: L(3) }], [RS, 0, 1.62, .66, .255, 0, ART, { a: 'wobbly', l: L(3) }], [SL, -.84, 1.62, 1.02, .300, 0, ART, { a: 'freeze', l: L(4) }], [RS, 0, 1.62, .68, .200, 0, ART, { a: 'freeze', l: L(4) }]],
    g: [[R, 0, .50, 0, 2.13], [R, .80, .50, .80, 2.09], [R, .80, 2.09, .765, 2.13], [R, 0, 2.13, .765, 2.13], [SB, 2.02, .48, 2.04, .80], [SB, 2.04, .80, 1.98, 1.17], [SB, .755, 2.03, .755, .30], [SR, -.52, .30, -.52, 2.07], [SR, -.52, 2.07, .755, 2.07], [SL, -.52, .30, -.52, 2.07], [SB, -.52, .30, .755, .30]],
  },
  bus: {
    x: [-4.2, 4.0], lamp: [.85, .80, 1.08, .98],
    m: [[F, .98, .80, .128, .128, -1, HEAD], [F, .70, .80, .108, .108, -1, HEAD], [F, .98, 1.06, .115, .045, -1, IND], [F, 0, .44, .95, .070, .05, TRIM], [F, 0, 2.79, .88, .130, .04, GLASS], [FS, 0, 2.79, .80, .105, 0, LED, { a: 'dest', n: 3 }], plate(FS, 0, .80), [R, 1.08, .98, .100, .240, .04, TAIL], [R, 1.08, .82, .070, .050, .02, REV], [R, 1.08, 1.13, .070, .050, .02, IND], [R, 0, .88, .70, .155, .05, LOUVRE], plate(RS, 0, .505), [RS, 0, 2.78, .27, .130, .03, GLASS], [RS, 0, 2.78, .20, .105, 0, LED, { a: 'seven' }], [RS, -.74, 1.50, .37, .080, 0, ART, { a: 'how' }], [SB, 0, .80, 1.70, .240, 0, ART, { a: 'ad', n: 3 }], [SR, 4.13, .92, .155, .360, .03, GLASS], [SR, 3.735, .92, .155, .360, .03, GLASS]],
    g: [[R, .80, .64, .80, 1.12], [R, 0, 1.12, .80, 1.12], [SR, 3.935, .48, 3.935, 2.54], [SR, 3.535, .48, 3.535, 2.55], [SR, 4.33, .48, 4.33, 1.30], [SL, 3.535, .62, 3.535, 2.55], [SL, 4.38, .62, 4.41, 1.2], [SB, 2.05, .36, 2.05, 1.29], [SB, -2.05, .36, -2.05, 1.29], [SB, -3.55, .40, -3.55, 1.29], [SB, -4.30, .62, -4.30, 1.29], [SL, 3.535, .62, 4.38, .62]],
  },
};
const PL = ['HONK 1', 'BEEP BP', 'GR8 CAR', 'VR00M', 'I LUV ME', 'L8 4 T', 'EGG 123', 'NO 1 CAR', 'WOBBLE', 'TOOT 2T', 'OOPS 3', 'MY CAR', 'NOT LOST', 'SNAIL', 'ZOOOM', 'BANANA', 'PICKLE', 'DUCK 88', 'NAP 247', 'W8 WOT'];
const FAT = '"Lilita One","Trebuchet MS",sans-serif', TXT = '"Barlow Condensed","Arial Narrow",sans-serif', PEN = '"Pacifico","Brush Script MT",cursive';
/** draws every plate, badge and slogan once; returns the texture and where each piece landed */
export function artwork() {
  const W = 1024, box = {}, list = [], add = (k, w, h, f) => list.push({ k, w, h, f }), H = 1408, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  const fit = (t, font, s, w, px, py, fill, o) => { do { x.font = font.replace('#', s); if (x.measureText(t).width <= w) break; s -= 2; } while (s > 8); if (o) { x.lineJoin = 'round'; x.lineWidth = o[1]; x.strokeStyle = o[0]; x.strokeText(t, px, py); } x.fillStyle = fill; x.fillText(t, px, py); return s; }, rr = (a, b, w, h, r, fill) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = fill; x.fill(); };
  // plates first, on a regular grid of 4 by 5
  PL.forEach((t, i) => { const X = i % 4 * 256, Y = Math.floor(i / 4) * 56; x.fillStyle = i % 3 === 1 ? '#ffd84a' : '#fbfaf4'; x.fillRect(X, Y, 256, 56); x.strokeStyle = '#1b2333'; x.lineWidth = 3; x.strokeRect(X + 4.5, Y + 4.5, 247, 47); fit(t, `700 #px ${TXT}`, 50, 222, X + 128, Y + 31, i % 3 === 2 ? '#1f5fd0' : '#1b2333'); });
  const chrome = (t, font, s) => (X, Y, w, h) => fit(t, font, s, w - 10, X + w / 2, Y + h * .52, '#f4f6fa', ['rgba(16,22,34,.85)', 5]);
  add('pip', 150, 66, chrome('Pip', `#px ${PEN}`, 46)); add('avenue', 200, 64, chrome('Avenue', `#px ${PEN}`, 42)); add('breeze', 210, 64, chrome('Breeze', `#px ${PEN}`, 44)); add('boxer', 240, 60, chrome('BOXER', `700 #px ${TXT}`, 54));
  add('mule', 400, 80, (X, Y, w, h) => { x.save(); try { x.letterSpacing = '18px'; } catch { } fit('MULE', `700 #px ${TXT}`, 92, w, X + w / 2 + 8, Y + h * .54, '#ffffff'); x.restore(); });
  add('biscuit', 440, 100, (X, Y, w, h) => fit('BIG BISCUIT', `#px ${FAT}`, 78, w - 24, X + w / 2, Y + h * .52, '#ffd23f', ['#1a0b33', 14]));
  add('cab', 300, 66, (X, Y, w, h) => fit('CITY CAB', `700 #px ${TXT}`, 62, w - 8, X + w / 2, Y + h * .53, '#15171d')); add('patrol', 300, 66, (X, Y, w, h) => fit('PATROL', `700 #px ${TXT}`, 66, w - 8, X + w / 2, Y + h * .53, '#ffffff')); add('patrolb', 300, 66, (X, Y, w, h) => fit('PATROL', `700 #px ${TXT}`, 66, w - 8, X + w / 2, Y + h * .53, '#12329a'));
  add('wobbly', 500, 194, (X, Y, w, h) => { // a parcel with legs, hurrying
    x.save(); x.translate(X + 84, Y + 88); x.rotate(-.14); x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(-22, 44); x.lineTo(-44, 74); x.lineTo(-64, 66); x.moveTo(20, 44); x.lineTo(40, 66); x.lineTo(30, 90); x.lineTo(50, 92); x.stroke(); rr(-52, -46, 104, 94, 8, '#e2a35c'); x.fillStyle = '#b87a38'; x.fillRect(-10, -46, 20, 94); x.fillStyle = '#1b2333'; for (const e of [-24, 24]) { x.beginPath(); x.arc(e, -6, 7, 0, 7); x.fill(); } x.restore();
    fit('WOBBLY', `#px ${FAT}`, 92, 316, X + 330, Y + 68, '#ffffff', ['#12329a', 12]); fit('PARCELS', `#px ${FAT}`, 64, 300, X + 330, Y + 138, '#ffd23f', ['#12329a', 12]); });
  add('freeze', 500, 148, (X, Y, w, h) => { fit('BRAIN FREEZE', `#px ${FAT}`, 78, w - 30, X + w / 2, Y + 58, '#ffffff', ['#d6336c', 16]); fit('ices so cold you see colours', `#px ${PEN}`, 28, w - 40, X + w / 2, Y + 120, '#8a1745'); });
  const led = t => (X, Y, w, h) => { fit(t, `700 #px ${TXT}`, 60, w - 10, X + w / 2, Y + h * .54, '#ffb52e'); x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < w; i += 4) x.fillRect(X + i, Y, 1.2, h); for (let i = 0; i < h; i += 4) x.fillRect(X, Y + i, w, 1.2); x.restore(); };
  const stack = (k, w, h, L) => add(k, w, (h + 4) * L.length - 4, (X, Y) => L.forEach((f, i) => f(X, Y + i * (h + 4), w, h))); stack('dest', 460, 60, [led('7  CLOCK PLAZA'), led('7  PICKLE PIER'), led('7  ROUND AGAIN')]); add('seven', 116, 60, led('7'));
  add('how', 340, 72, (X, Y, w, h) => { rr(X + 1, Y + 1, w - 2, h - 2, 8, '#fffaf0'); fit("HOW'S MY DRIVING?", `700 #px ${TXT}`, 36, w - 24, X + w / 2, Y + 25, '#c1121f'); fit('Please keep it to yourself.', `600 #px ${TXT}`, 25, w - 24, X + w / 2, Y + 53, '#1b2333'); });
  const ad = (bg, a, ac, b, bc, art) => (X, Y, w, h) => { x.fillStyle = bg; x.fillRect(X, Y, w, h); fit(a, `#px ${FAT}`, 58, w * .56, X + w * .42, Y + h * .36, ac); fit(b, `700 #px ${TXT}`, 36, w * .56, X + w * .42, Y + h * .77, bc); art(X, Y, w, h); };
  stack('ad', 700, 98, [
    ad('#ffd23f', 'BENDY BANANAS', '#7a3b00', 'Now 12% straighter', '#1b2333', (X, Y) => { x.lineCap = 'round'; for (const [q, r, l] of [[620, 34, 20], [640, 30, 17]]) { x.strokeStyle = q > 630 ? '#fff2a8' : '#8a5a00'; x.lineWidth = l; x.beginPath(); x.arc(X + 622, Y + 26, 40, .35, 2.6); x.stroke(); } x.fillStyle = '#3b2a10'; x.beginPath(); x.arc(X + 660, Y + 39, 6, 0, 7); x.fill(); }),
    ad('#2563c9', 'SOGGY FLAKES', '#ffffff', 'The cereal that starts out wet', '#ffd84a', (X, Y) => { rr(X + 570, Y + 44, 100, 42, 20, '#ffffff'); x.fillStyle = '#8ecae6'; x.beginPath(); x.ellipse(X + 620, Y + 45, 50, 11, 0, 0, 7); x.fill(); x.fillStyle = '#e8a33d'; for (const [a, b] of [[594, 42], [616, 47], [640, 42]]) { x.beginPath(); x.ellipse(X + a, Y + b, 10, 5, .4, 0, 7); x.fill(); } }),
    ad('#ff70a6', 'DR SNOOZE BEDS', '#ffffff', 'Call in sick. In comfort.', '#4a0f2e', (X, Y) => { rr(X + 548, Y + 52, 128, 30, 8, '#ffffff'); rr(X + 556, Y + 36, 42, 22, 9, '#ffe3ee'); x.font = `40px ${FAT}`; x.fillStyle = '#ffffff'; x.fillText('Z', X + 640, Y + 32); x.font = `26px ${FAT}`; x.fillText('z', X + 616, Y + 40); }),
  ]);
  list.sort((a, b) => b.h - a.h); let X = 0, Y = 284, S = 0; for (const q of list) { if (X + q.w > W) { X = 0; Y += S + 4; S = 0; } S = Math.max(S, q.h); q.f(X, Y, q.w, q.h); const n = { dest: 3, ad: 3 }[q.k] || 1, h = (q.h - (n - 1) * 4) / n; box[q.k] = [X / W, Y / H, (X + q.w) / W, (Y + h) / H]; X += q.w + 4; } if (Y + S > H) console.warn('artwork too tall', Y + S);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; return { t, box, dv: 4 / H, canvas: c };
}
/** the tables of one body as plain arrays for its shader */
export function tables(k, art, far) {
  const D = BODY[k], a = new Float32Array(NR * 4), b = new Float32Array(NR * 4), r = new Float32Array(NR * 4), i = new Int32Array(NR * 4), s = new Float32Array(NS * 4), g = new Int32Array(NS); D.m.forEach(([w, cx, cy, hx, hy, rad, mt, o = {}], q) => { a.set([cx, cy, hx, hy], q * 4); b.set([rad, o.s || 0, 0, 0], q * 4); i.set([w, o.l ?? 0xffff, mt, o.n || 0], q * 4); if (o.a) r.set(art.box[o.a], q * 4); }); D.g.forEach(([w, x0, y0, x1, y1], q) => { s.set([x0, y0, x1, y1], q * 4); g[q] = w; }); if (D.m.length > NR || D.g.length > NS) console.warn('too many marks', k);
  const u = v => ({ value: v }); return { uRa: u(a), uRb: u(b), uRr: u(r), uRi: u(i), uRn: u(D.m.length), uSg: u(s), uSi: u(g), uSn: u(far ? 0 : D.g.length), uRx: u(new THREE.Vector2(...D.x)), uDec: u(art.t), uDv: u(art.dv) };
}
