// A soft shower now and then: streaks around you, wet streets, drops that jump off the ground.
import * as THREE from 'three';
import { COMMON } from './glsl.js';
import { clamp, damp, rng, TAU } from '../sim/util.js';
const V = COMMON + /* glsl */`
in vec3 position; in vec4 iR; uniform mat4 viewProj; uniform float uAmt; out vec2 vU; out float vA; out vec3 vP;
void main() { const vec3 B = vec3(28., 16., 28.); vec3 v = vec3(1.3, -15.5, .6) * (.86 + .28 * iR.w); vec3 c = uEye + vec3(0., 2.5, 0.); vec3 p = iR.xyz * B + v * uT; p = c + mod(p - c + B * .5, B) - B * .5; vec3 d = normalize(v), e = p - uEye; float l = length(e); vec3 s = normalize(cross(d, e)); float w = .0045 + l * .0011; p += d * (position.y - .5) * (.42 + .30 * iR.w) + s * position.x * w * 2.; vU = position.xy; vA = step(fract(iR.w * 7.13), uAmt) * smoothstep(14., 8., l) * smoothstep(.5, 1.6, l); vP = p; gl_Position = vA > 0. ? viewProj * vec4(p, 1.) : vec4(2., 2., 2., 1.); }`, F = COMMON + /* glsl */`
in vec2 vU; in float vA; in vec3 vP; uniform float uAmt; layout(location = 0) out vec4 o;
void main() { float a = vA * (1. - abs(vU.x) * 1.6) * smoothstep(0., .35, vU.y) * smoothstep(1., .8, vU.y) * .50; vec3 c = mix(uSkyH, vec3(dot(uSkyH, vec3(.33))), .5) * 1.25 + uSunC * .10 + .015; o = vec4(c * a, a); }`;
export class Rain {
  constructor(st, town, fx, game) { this.st = st; this.T = town; this.fx = fx; this.g = game; this.R = rng(31); this.r = 0; this.wet = 0; this.mode = 'auto'; this.t = 0; this.next = 170; this.end = 0; this.d = 0; this.pd = 0; const n = st.level === 'low' ? 420 : 900, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = this.R(); g.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; this.u = { value: 0 }; const m = st.mat(V, F, { uniforms: { uAmt: this.u }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 25; this.m.matrixAutoUpdate = false; st.glass.add(this.m); }
  /** somebody asked for weather */
  pour() { if (this.mode === 'sun') this.mode = 'auto'; this.end = this.t + 95; this.told = 0; }
  /** returns true at the moment a shower begins */
  update(dt) {
    let want = 0, fresh = false; if (this.mode === 'rain') want = 1; else if (this.mode === 'auto') { this.t += dt; if (!this.end && this.t > this.next) { this.end = this.t + this.R.r(70, 110); fresh = true; } if (this.end) { want = 1; if (this.t > this.end) { this.end = 0; want = 0; this.next = this.t + this.R.r(240, 420); } } } else this.end = 0; const s = dt / (want > this.r ? 9 : 14); this.r = want > this.r ? Math.min(want, this.r + s) : Math.max(want, this.r - s); this.wet = Math.max(this.r, this.wet - dt / 50); const r = this.r; this.st.rain = r; this.st.U.uWet.value = damp(this.st.U.uWet.value, this.wet, 1.2, dt); this.g.wet = r; this.u.value = r; this.m.visible = r > .02; if (r < .05 || !dt) return fresh;
    // drops hopping off the ground, rings on the water
    const g = this.g, W = g.W, R = this.R, f = this.fx, c = g.cam; this.d += dt * r * (this.st.level === 'low' ? 34 : 80); while (this.d > 1) { this.d--; const a = R() * TAU, d = Math.sqrt(R()) * 11, x = c.x + c.dx * 6 + Math.cos(a) * d, z = c.z + c.dz * 6 + Math.sin(a) * d, w = W.water(x, z); if (w > -90) { if (R() < .25 && f.g) this.T.ripple(x, z, .22); continue; } const y = W.ground ? W.ground(x, z, c.y - .5) : W.height(x, z, 1); f.soft(2, x, y + .03, z, R.r(-.4, .4), R.r(.8, 1.6), R.r(-.4, .4), [.85, .92, 1], R.r(.022, .04), .2, { gr: 9, dr: .2, a: .55, st: .03 }); } return fresh;
  }
}
