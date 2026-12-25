// Flat things on floors and walls: the soft dark patch under a shoe, splashes, scorch marks, bullet holes, tyre patches of oil.
import * as THREE from 'three';
import { COMMON, LIGHT } from './glsl.js';
import { sstep, clamp } from '../sim/util.js';
const VS = COMMON + /* glsl */`
in vec3 position; in vec4 iP, iQ, iC; uniform mat4 viewProj; out vec2 vU; out vec3 vP, vN; flat out vec4 vC;
void main() { vec3 n = iQ.xyz, a = abs(n.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), t = normalize(cross(a, n)), b = cross(n, t); float c = cos(iQ.w), s = sin(iQ.w); vec2 q = vec2(position.x * iC.w, position.y); vec2 r = vec2(q.x * c - q.y * s, q.x * s + q.y * c) * iP.w; vP = iP.xyz + t * r.x + b * r.y + n * .010; vN = n; vU = position.xy * 2.; vC = iC; gl_Position = viewProj * vec4(vP, 1.); gl_Position.z -= .00035 * gl_Position.w; }`;
const FS = COMMON + LIGHT + /* glsl */`
in vec2 vU; in vec3 vP, vN; flat in vec4 vC; layout(location = 0) out vec4 o;
void main() { int k = int(vC.x + .5); float a = vC.y, r = length(vU), sd = vC.z; if (k == 0) { float m = a * (1. - smoothstep(.05, 1., r)); o = vec4(vec3(0.), m * m * 1.1 + m * .25); return; }
  float n = texture(uNoise, vU * .23 + sd * vec2(7.3, 3.1)).r * .65 + texture(uNoise, vU * .71 + sd * vec2(2.3, 9.7)).r * .35, an = atan(vU.y, vU.x), rays = .5 + .5 * sin(an * 5. + sd * 40. + 3. * n); vec3 c; float m;
  if (k == 1) { float d = r * (1.25 - .5 * n) - .16 * rays * smoothstep(.2, .9, r) + .06; float px = fwidth(d) + .004; m = clamp((.52 - d) / px, 0., 1.); vec2 q = vU * 5. + sd * 9.; vec2 f = fract(q) - .5; float dots = step(length(f), .30 * fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 43758.) ) * step(r, .96) * step(.55, fract(sin(dot(floor(q), vec2(39.3, 11.1))) * 24634.)); m = max(m, dots); c = mix(vec3(.085, .002, .003), vec3(.15, .005, .006), n); }
  else if (k == 2) { m = (1. - smoothstep(.15, 1., r)) * (.35 + .9 * n); c = vec3(.012, .011, .010); }
  else if (k == 3) { float d = r + .10 * n; m = 1. - smoothstep(.55, .72, d); c = mix(vec3(.006), vec3(.10), smoothstep(.22, .55, d)); }
  else { m = 1. - smoothstep(.70, .95, r + .25 * (n - .5)); c = vec3(.02, .018, .022); }
  m *= a; if (m < .004) discard; vec3 V = normalize(uEye - vP), H = normalize(V + uSun); float sh = sun2(vP, vN), nl = max(dot(vN, uSun), 0.); vec3 L = c * (uSunC * nl * sh + ambient(vN, 1.) + lampL(vP, vN) + headL(vP, vN)); if (k == 1 || k == 4) L += uSunC * sh * pow(max(dot(vN, H), 0.), 180.) * .5 + envCol(reflect(-V, vN), vP, .3) * .05; o = vec4(fog(L, vP) * m, m); }`;
export class Decals {
  constructor(st, n = 700) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.n = n; this.a = new Float32Array(n * 12); const ib = this.ib = new THREE.InstancedInterleavedBuffer(this.a, 12, 1); ib.setUsage(THREE.DynamicDrawUsage); ['iP', 'iQ', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(ib, 4, i * 4))); g.instanceCount = 0; this.g = g;
    const m = st.mat(VS, FS, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 40; this.m.matrixAutoUpdate = false; st.main.add(this.m); this.L = []; this.k = 0;
  }
  /** something that stays for a while */
  add(k, x, y, z, s, o = {}) { if (this.L.length > 260) this.L.shift(); const q = { k, x, y, z, s, nx: 0, ny: 1, nz: 0, r: Math.random() * 6.28, a: 1, sd: Math.random(), w: 1, life: 45, t: 0, gr: 0, ...o }; this.L.push(q); return q; }
  begin() { this.k = 0; }
  put(k, x, y, z, s, a, w = 1, r = 0, nx = 0, ny = 1, nz = 0, sd = 0) { if (this.k >= this.n) return; const A = this.a, o = this.k++ * 12; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = s; A[o + 4] = nx; A[o + 5] = ny; A[o + 6] = nz; A[o + 7] = r; A[o + 8] = k; A[o + 9] = a; A[o + 10] = sd; A[o + 11] = w; }
  /** the dark patch under both feet of somebody standing at floor height y */
  feet(M, y, a, sc) { for (const b of [9, 12]) { const o = b * 12, z = b === 9 ? -.104 : .104, px = M[o] * .05 + M[o + 2] * z + M[o + 3], py = M[o + 4] * .05 + M[o + 6] * z + M[o + 7], pz = M[o + 8] * .05 + M[o + 10] * z + M[o + 11], h = Math.max(0, py - y), k = a * (1 - sstep(.02, .42, h)); if (k > .02) this.put(0, px, y, pz, (.44 + h * .5) * sc, k * .95, 1.35, Math.atan2(M[o + 8], M[o])); } }
  end(dt, gore) { for (let i = this.L.length - 1; i >= 0; i--) { const q = this.L[i]; q.t += dt; if (q.t > q.life) { this.L.splice(i, 1); continue; } if (q.k === 1 && !gore) continue; const g = q.gr ? 1 - Math.exp(-q.t / q.gr) : 1; this.put(q.k, q.x, q.y, q.z, q.s * (q.gr ? .25 + .75 * g : 1), q.a * clamp((q.life - q.t) / 5, 0, 1), q.w, q.r, q.nx, q.ny, q.nz, q.sd); } this.g.instanceCount = this.k; this.m.visible = this.k > 0; if (this.k) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, this.k * 12); this.ib.needsUpdate = true; } }
}
