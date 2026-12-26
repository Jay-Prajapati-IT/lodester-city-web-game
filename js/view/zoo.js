// Draws the rare creatures. Their files are fetched the first time one of them shows up.
import * as THREE from 'three';
import { COMMON, LIGHT } from './glsl.js';
import { decoder } from './town.js';
import { clamp, sstep } from '../sim/util.js';
const NB = 132, COLS = (NB + 1) * 3, ROWS = 28, V3 = a => new THREE.Vector3(...a);
const VS = COMMON + /* glsl */`uniform highp sampler2D uZoo; in vec4 aP; in vec2 aN; in vec2 aA; in vec4 aB; in vec4 aW; in float iR; uniform vec3 uMn, uEx, uPal[64]; uniform mat4 viewProj;
#ifndef DEPTH
out vec3 vP, vN, vC, vL; out float vA; flat out vec4 vG, vF;
#endif
vec4 T(int x) { return texelFetch(uZoo, ivec2(x, int(iR)), 0); }
void main() { vec3 p = uMn + aP.xyz * uEx, n = octN(aN), P = vec3(0.), N = vec3(0.); vec4 q = vec4(p, 1.); for (int i = 0; i < 4; i++) { float w = aW[i]; if (w <= 0.) continue; int b = 3 + int(aB[i] * 255. + .5) * 3; vec4 r0 = T(b), r1 = T(b + 1), r2 = T(b + 2); P += w * vec3(dot(r0, q), dot(r1, q), dot(r2, q)); N += w * vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); }
#ifdef INK
  P += normalize(N) * clamp(distance(uEye, P) * .0016, .003, .03);
#endif
  gl_Position = viewProj * vec4(P, 1.);
#ifndef DEPTH
  int k = int(aA.y * 255. + .5); vP = P; vN = normalize(N); vC = pow(uPal[k & 63], vec3(2.2)); vA = aA.x; vG = T(0); vF = vec4(float(k >> 6), T(1).xyz); vL = p;
#endif
}`;
const HOLE = /* glsl */`if (vF.y > .01) { float h = fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (h < vF.y) discard; }`;
const FS = COMMON + LIGHT + /* glsl */`in vec3 vP, vN, vC, vL; in float vA; flat in vec4 vG, vF; layout(location = 0) out vec4 o;
void main() { ${HOLE} vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 alb = mix(vC, vG.rgb, vG.a * .35); float ao = vA, v = max(vis(vP + N * .6), .1), sh = sun2(vP + N * .10 + uSun * .45, uSun), nl = dot(N, uSun); vec3 V = normalize(uEye - vP), H = normalize(V + uSun); float nv = max(dot(N, V), 0.), ramp = smoothstep(-.06, .16, nl) * sh, deep = smoothstep(.30, .80, nl) * sh; vec3 am = ambient(normalize(mix(N, vec3(0., 1., 0.), .35)), v) * ao, E = uSunC * (ramp * .74 + deep * .24) + am + (lampL(vP, N) + headL(vP, N)) * .9, c = alb * E; float rim = smoothstep(.60, .82, 1. - nv) * smoothstep(-.4, .5, nl + .25); c += (alb * .5 + .10) * rim * (uSunC * .34 * sh + am * .45); c += uSunC * sh * pow(max(dot(N, H), 0.), 40.) * .10; c += vG.rgb * vG.a * (.10 + .55 * pow(1. - nv, 2.)) * (.5 + 1.2 * uNight); if (vF.x > .5) c += vC * (.6 + 1.6 * uNight); o = vec4(fog(c, vP), 1.); }`;
const INK = COMMON + LIGHT + /* glsl */`in vec3 vP, vN, vC, vL; in float vA; flat in vec4 vG, vF; layout(location = 0) out vec4 o; void main() { ${HOLE} o = vec4(fog(vC * .10 * (uSunC * .3 + ambient(vec3(0., 1., 0.), 1.)), vP), 1.); }`;
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
export class ZooView {
  constructor(st, game, dir = 'data/zoo/') { this.st = st; this.g = game; this.dir = dir; this.S = {}; this.a = new Float32Array(COLS * ROWS * 4); const t = this.tex = new THREE.DataTexture(this.a, COLS, ROWS, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.A = new Float32Array(12); this.B = new Float32Array(12); }
  async load(k) {
    const was = this.S[k]; if (was && (was.ok || !was.retry || performance.now() < was.retry)) return; const S = this.S[k] = { ok: 0, n: was ? was.n + 1 : 0 }; try {
      const r = await fetch(this.dir + k + '.json'); if (!r.ok) throw new Error('no ' + k); const J = await r.json(), D = await decoder(), nb = J.nb, F = new Int16Array(J.nf * nb * 12); D.decodeVertexBuffer(new Uint8Array(F.buffer), J.nf * nb, 24, b64(J.a)); const M = new Float32Array(F.length); for (let i = 0; i < F.length; i++) M[i] = i % 4 === 3 ? F[i] / J.ts : F[i] / 8192; Object.assign(S, { M, nf: J.nf, nb, clips: J.clips, hz: J.hz }); const pal = [...Array(64)].map((_, i) => { const c = J.pal[i] || '#888888'; return V3([1, 3, 5].map(j => parseInt(c.slice(j, j + 2), 16) / 255)); }), U = { uZoo: { value: this.tex }, uMn: { value: V3(J.mn) }, uEx: { value: V3(J.ex) }, uPal: { value: pal } };
      const st = this.st, geo = L => { const v = new Uint8Array(L.nv * 20), ix = L.nv < 65536 ? new Uint16Array(L.nt * 3) : new Uint32Array(L.nt * 3); D.decodeVertexBuffer(v, L.nv, 20, b64(L.v)); D.decodeIndexBuffer(new Uint8Array(ix.buffer), L.nt * 3, ix.BYTES_PER_ELEMENT, b64(L.i)); return { v, ix }; }, mk = (q, kind, n) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(new THREE.BufferAttribute(q.ix, 1)); for (const [a, T, o, s] of [['aP', Uint16Array, 0, 4], ['aN', Int8Array, 8, 2], ['aA', Uint8Array, 10, 2], ['aB', Uint8Array, 12, 4], ['aW', Uint8Array, 16, 4]]) { const ib = new THREE.InterleavedBuffer(new T(q.v.buffer), 20 / T.BYTES_PER_ELEMENT); g.setAttribute(a, new THREE.InterleavedBufferAttribute(ib, s, o / T.BYTES_PER_ELEMENT, true)); } const a = new Float32Array(n), ia = new THREE.InstancedBufferAttribute(a, 1); ia.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iR', ia); const m = kind === 1 ? st.depth(VS, { uniforms: U, side: THREE.DoubleSide }) : kind === 2 ? st.mat(VS, INK, { uniforms: U, defines: { INK: 1 }, side: THREE.BackSide }) : st.mat(VS, FS, { uniforms: U, side: THREE.DoubleSide }), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; (kind === 1 ? st.shD : st.main).add(o); return { a, ia, g, m: o, n: 0, max: n }; }; const G = J.L.map(geo); S.b = [mk(G[0], 0, 10), mk(G[1], 0, 16)]; S.ink = mk(G[0], 2, 10); S.s = mk(G[1], 1, 16); S.ok = 1;
    } catch (e) { S.bad = 1; if (S.n < 7) S.retry = performance.now() + 900 * 2 ** S.n; else console.warn('creature', k, e.message); } // the connection hiccupped: ask again, a little later each time
  }
  /** one matrix of one bone at time t of a clip */
  frame(S, a, t) { const c = S.clips[a] || S.clips.idle, [o, n, d] = c, loop = !['atk', 'atk2', 'hit', 'jump', 'yes', 'no', 'wave', 'die', 'land', 'shoot'].includes(a); let u = t / d; u = loop ? u - Math.floor(u) : clamp(u, 0, 1); const x = u * (n - 1), i = Math.min(n - 2, Math.floor(x)); return [o + i, x - i]; }
  update(see) {
    const g = this.g, L = g.zoo.list, eye = g.cam; let row = 0; for (const z of L) {
      if (!this.S[z.k] || this.S[z.k].retry) this.load(z.k); const S = this.S[z.k]; if (!S.ok || row >= ROWS) continue; const d = eye ? Math.hypot(z.x - eye.x, z.y - eye.y, z.z - eye.z) : 10, r = z.D.h * 1.6 + z.D.l, vis = see(z.x, z.y + z.D.h * .5, z.z, r); z.vis = vis; if (!vis && d > 60) continue; const o = row * COLS * 4, X = this.a, [f0, k0] = this.frame(S, z.anim, z.at), bl = sstep(0, 1, z.bl), [f1, k1] = bl < 1 ? this.frame(S, z.a0, z.t0) : [0, 0], nf = S.nf, sc = z.sc, ch = Math.cos(z.h), sh = Math.sin(z.h), cp = Math.cos(z.pitch), sp = Math.sin(z.pitch), cr = Math.cos(z.roll), sr = Math.sin(z.roll);
      // world: heading, nose up, lean
      const fx = ch * cp, fy = sp, fz = sh * cp, ux = -ch * sp * cr + sh * sr, uy = cp * cr, uz = -sh * sp * cr - ch * sr, sx = fy * uz - fz * uy, sy = fz * ux - fx * uz, sz = fx * uy - fy * ux, W = [fx * sc, ux * sc, -sx * sc, z.x, fy * sc, uy * sc, -sy * sc, z.y, fz * sc, uz * sc, -sz * sc, z.z]; if (W[2] * -sh + W[10] * ch < 0) { W[2] = -W[2]; W[6] = -W[6]; W[10] = -W[10]; } const c = z.S.c, gl = (z.S.ghost ? .8 : .12) + (z.cdg || 0); X[o] = c[0]; X[o + 1] = c[1]; X[o + 2] = c[2]; X[o + 3] = gl; X[o + 4] = z.S.ghost ? 1 - z.S.ghost : 0; X[o + 5] = X[o + 6] = X[o + 7] = 0;
      for (let b = 0; b < S.nb; b++) { const p = (b * nf + f0) * 12, q = (b * nf + f1) * 12, t = o + (b + 1) * 12, M = S.M, A = this.A; for (let i = 0; i < 12; i++) { let v = M[p + i] + (M[p + 12 + i] - M[p + i]) * k0; if (bl < 1) { const w = M[q + i] + (M[q + 12 + i] - M[q + i]) * k1; v = w + (v - w) * bl; } A[i] = v; } for (let r = 0; r < 3; r++) { const a = W[r * 4], e = W[r * 4 + 1], h = W[r * 4 + 2]; X[t + r * 4] = a * A[0] + e * A[4] + h * A[8]; X[t + r * 4 + 1] = a * A[1] + e * A[5] + h * A[9]; X[t + r * 4 + 2] = a * A[2] + e * A[6] + h * A[10]; X[t + r * 4 + 3] = a * A[3] + e * A[7] + h * A[11] + W[r * 4 + 3]; } }
      const put = B => { if (B.n < B.max) B.a[B.n++] = row; }; if (vis) { z.drawn = 1; put(S.b[d < 26 && this.st.level !== 'low' || d < 12 ? 0 : 1]); if (d < 32 && !z.S.ghost) put(S.ink); } if (d < 60) put(S.s); row++;
    }
    if (row) { this.tex.needsUpdate = true; } for (const k in this.S) { const S = this.S[k]; if (!S.ok) continue; for (const b of [...S.b, S.ink, S.s]) { const on = b.n > 0; if (b.m.visible !== on) b.m.visible = on; if (on) { b.g.instanceCount = b.n; b.ia.needsUpdate = true; } b.n = 0; } }
  }
}
