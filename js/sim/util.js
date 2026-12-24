// Small maths shared by the whole game. Headings: 0 points along +x, growing toward +z (clockwise seen from above).
export const TAU = Math.PI * 2, PI = Math.PI;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
export const approach = (a, b, d) => a < b ? Math.min(b, a + d) : Math.max(b, a - d);
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function rng(seed) { let s = seed >>> 0; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.i = n => Math.floor(f() * n); f.pick = a => a[Math.floor(f() * a.length)]; f.n = () => (f() + f() + f() + f() - 2) * 1.0; return f; }
/** Uniform grid over the plane. Items are any objects; the caller gives the box each time it is inserted. */
export class Grid {
  constructor(cell) { this.c = cell; this.m = new Map(); this.u = null; }
  key(i, j) { return (i + 4096) * 8192 + j + 4096; }
  add(o, x0, z0, x1, z1) { const c = this.c, a = Math.floor(x0 / c), b = Math.floor(x1 / c), d = Math.floor(z0 / c), e = Math.floor(z1 / c); for (let i = a; i <= b; i++) for (let j = d; j <= e; j++) { const k = this.key(i, j); let l = this.m.get(k); if (!l) this.m.set(k, l = []); if (this.u !== null && l.length === 0) this.u.push(l); l.push(o); } }
  remove(o, x0, z0, x1, z1) { const c = this.c, a = Math.floor(x0 / c), b = Math.floor(x1 / c), d = Math.floor(z0 / c), e = Math.floor(z1 / c); for (let i = a; i <= b; i++) for (let j = d; j <= e; j++) { const l = this.m.get(this.key(i, j)); if (l) { const q = l.indexOf(o); if (q >= 0) { l[q] = l[l.length - 1]; l.pop(); } } } }
  at(x, z) { return this.m.get(this.key(Math.floor(x / this.c), Math.floor(z / this.c))); }
  /** calls f(item) for the cells touching the box; an item in several cells can be seen more than once */
  each(x0, z0, x1, z1, f) { const c = this.c, a = Math.floor(x0 / c), b = Math.floor(x1 / c), d = Math.floor(z0 / c), e = Math.floor(z1 / c); for (let i = a; i <= b; i++) for (let j = d; j <= e; j++) { const l = this.m.get(this.key(i, j)); if (l) for (let q = 0; q < l.length; q++) if (f(l[q]) === true) return true; } return false; }
  clear() { if (this.u === null) { this.u = []; for (const l of this.m.values()) l.length = 0; return; } const u = this.u; for (let i = 0; i < u.length; i++) u[i].length = 0; u.length = 0; }
}
export class Path { // polyline with running length
  constructor(flat) { this.p = Float64Array.from(flat); this.n = flat.length / 2; this.s = new Float64Array(this.n); for (let i = 1; i < this.n; i++) this.s[i] = this.s[i - 1] + Math.hypot(flat[2 * i] - flat[2 * i - 2], flat[2 * i + 1] - flat[2 * i - 1]); this.len = this.s[this.n - 1]; }
  idx(s) { let a = 0, b = this.n - 2; while (a < b) { const m = (a + b + 1) >> 1; if (this.s[m] <= s) a = m; else b = m - 1; } return a; }
  at(s, o) { const i = this.idx(s), p = this.p, d = this.s[i + 1] - this.s[i], t = d > 0 ? (s - this.s[i]) / d : 0; const x0 = p[2 * i], z0 = p[2 * i + 1], dx = p[2 * i + 2] - x0, dz = p[2 * i + 3] - z0, l = Math.hypot(dx, dz) || 1; o.x = x0 + dx * t; o.z = z0 + dz * t; o.dx = dx / l; o.dz = dz / l; return o; }
  /** arc length of the closest point, searching near a guess */
  near(x, z, guess, reach = 12) { const p = this.p; let best = 1e9, bs = guess; const a = this.idx(clamp(guess - reach, 0, this.len)), b = this.idx(clamp(guess + reach, 0, this.len)); for (let i = a; i <= b; i++) { const x0 = p[2 * i], z0 = p[2 * i + 1], dx = p[2 * i + 2] - x0, dz = p[2 * i + 3] - z0, L = dx * dx + dz * dz, t = L > 0 ? clamp(((x - x0) * dx + (z - z0) * dz) / L, 0, 1) : 0, q = (x - x0 - dx * t) ** 2 + (z - z0 - dz * t) ** 2; if (q < best) { best = q; bs = this.s[i] + Math.sqrt(L) * t; } } this.d2 = best; return bs; }
}
