// Draws people: parts of the free modular characters, bent by the bones of the game, with our own faces, cloth, wounds and ink.
import * as THREE from 'three';
import { COMMON, LIGHT } from './glsl.js';
import { CURL } from '../sim/clips.js';
import { sstep } from '../sim/util.js';
/** one row per body: 21 bones x 3, 16 colours (with numbers in their alphas), one spare */
export const COLS = 80, C0 = 63;
const HEAD = /* glsl */`uniform highp sampler2D uBone; uniform float uGore;`;
const VS = COMMON + HEAD + /* glsl */`
in vec4 aP; in vec2 aN; in vec2 aA; in vec4 aB; in vec4 aW; in vec4 aF; in vec4 aG; in vec4 aH; in float iR; uniform vec3 uMn, uEx; uniform float uItem; uniform mat4 viewProj;
#ifndef DEPTH
out vec3 vP, vN, vB; out float vA, vH; flat out int vK, vR;
#endif
vec4 T(int x) { return texelFetch(uBone, ivec2(x, int(iR)), 0); }
void main() {
  vec3 p = uMn + aP.xyz * uEx, b0 = p, n = octN(aN); int g = int(aA.y * 255. + .5); float fat = T(74).a, mus = T(75).a, cur = T(76).a, hs = T(77).a, wh = 0.;
  int B[4]; for (int i = 0; i < 4; i++) { B[i] = int(aB[i] * 255. + .5); if (B[i] == 2) wh += aW[i]; else if (B[i] == 14) wh += aW[i] * .4; }
  p += aF.xyz * .30 * fat + vec3(aF.w, aG.xy) * .08 * mus + vec3(aG.zw, aH.x) * .10 * cur;
  // a round belly rests on the legs when its owner sits down
  if (fat > .25 && b0.y < 1.12 && abs(b0.z) < .42 && g != 8 && g != 9 && g != 10) { int L = b0.z < 0. ? 21 : 30; vec3 u0 = vec3(T(0).y, T(1).y, T(2).y), u1 = vec3(T(L).y, T(L + 1).y, T(L + 2).y); float sit = clamp(1.05 - dot(u0, u1) / max(length(u0) * length(u1), 1e-4), 0., 1.), wb = 0.; for (int i = 0; i < 4; i++) if (B[i] < 2 || B[i] == 13) wb += aW[i]; float top = 1.03 + .055 * fat; if (p.y < top) { float k = sit * min(wb, 1.); p.xz *= 1. - k * clamp((top - p.y) / .16, 0., 1.) * min(.10 + .09 * fat, .24); p.y = mix(p.y, top + (p.y - top) * .16, k * smoothstep(-.09, .03, b0.x)); } }
#ifndef DEPTH
  n = normalize(mix(n, octN(aH.yz), clamp(fat, 0., 1.)));
  if (wh > .5) { vec3 r = normalize(p - vec3(-.005, 1.625, 0.)); if (g < 2) n = normalize(mix(n, r, .42)); else if (g == 2) n = normalize(mix(n, r, .30)); }
#endif
  // things made for a man's head sit a little lower and tighter on a woman's
  if (uItem > .5 && (int(T(73).a + .5) & 256) != 0) { p.y -= .0155; p.xz *= .975; }
  // brows go up and down with the mood
  if (wh > .8 && (g == 3 || g == 2) && b0.x > .088 && b0.y > 1.632 && b0.y < 1.680 && abs(b0.z) < .074 && abs(b0.z) > .014) { float br = T(64).a, k = (abs(b0.z) - .044) / .024; p.y += (br < 0. ? br * .0062 * (.75 - k) : br * .0065 * (.55 - k * .55)); }
  if (wh > 0.) { vec3 h = vec3(0., 1.47, 0.) + (p - vec3(0., 1.47, 0.)) * hs; p = mix(p, h, wh); }
  vec4 q = vec4(p, 1.); vec3 P = vec3(0.), N = vec3(0.); float W = 0.; for (int i = 0; i < 4; i++) { float w = aW[i]; if (w <= 0.) continue; W += w; int b = B[i] * 3; vec4 r0 = T(b), r1 = T(b + 1), r2 = T(b + 2); P += w * vec3(dot(r0, q), dot(r1, q), dot(r2, q)); N += w * vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); } P /= W;
#ifdef INK
  float d = distance(uEye, P); P += normalize(N) * clamp(d * .00135, .0022, .020) * (wh > .5 && g < 5 && b0.x > .05 && b0.y > 1.5 ? .4 : 1.) * smoothstep(-.02, .12, aA.x);
#endif
  gl_Position = viewProj * vec4(P, 1.);
#ifndef DEPTH
  vP = P; vN = normalize(N); vA = aA.x; vK = g; vR = int(iR); vB = b0; vH = wh;
#endif
}`;
const INK = COMMON + HEAD + LIGHT + /* glsl */`
in vec3 vP, vN, vB; in float vA, vH; flat in int vK, vR; layout(location = 0) out vec4 o;
void main() { vec3 c = texelFetch(uBone, ivec2(63 + vK, vR), 0).rgb; o = vec4(fog(c * .085 * (ambient(vec3(0., 1., 0.), 1.) + uSunC * .12), vP), 1.); }`;
const FS = COMMON + HEAD + LIGHT + /* glsl */`
in vec3 vP, vN, vB; in float vA, vH; flat in int vK, vR; layout(location = 0) out vec4 o;
vec4 T(int x) { return texelFetch(uBone, ivec2(x, vR), 0); }
float n1(vec2 p) { return texture(uNoise, p).r; }
float ed(float d, float a) { return clamp(.5 - d / a, 0., 1.); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
const vec3 IRIS[9] = vec3[9](vec3(.05, .24, .55), vec3(.28, .13, .04), vec3(.07, .34, .17), vec3(.36, .23, .05), vec3(.07, .36, .44), vec3(.20, .09, .03), vec3(.26, .10, .42), vec3(.16, .19, .23), vec3(.11, .06, .03));
bool bit(int f, int b) { return (f & b) != 0; }
void face(inout vec3 c, inout float lit, vec3 b, bool fem, int fl) {
  vec2 p = vec2(b.z, b.y); float px = max(length(dFdx(p)), length(dFdy(p))) * 1.05 + 1e-5; if (px > .012) return; float dy = fem ? 0. : .0155, mo = T(66).a, curve = T(65).a, op = T(63).a, gx = T(68).a, gy = T(69).a, tear = T(70).a; int type = int(T(67).a + .5); vec3 ink = vec3(.020, .012, .014), skin = c, iris = IRIS[int(T(72).a + .5) % 9];
  float s = p.x < 0. ? -1. : 1., ex = fem ? .0448 : .0436, ey = 1.6380 + dy; vec2 e = vec2(abs(p.x) - ex, p.y - ey); e.y -= e.x * (fem ? .17 : .06); float w = fem ? .0205 : .0190, ht = fem ? .0128 : .0098, hb = fem ? .0078 : .0066;
  if (bit(fl, 1)) { ht *= .78; hb *= .9; } if (type == 8) { ht *= 1.30; hb *= 1.35; op = 1.15; } bool shut = type == 1 || type == 3 || type == 4 || type == 7; if (type == 2) op = .42; op = shut ? .02 : clamp(op, .02, 1.3);
  float bl = (fem ? .16 : .06) + (type == 1 || type == 5 ? .34 : 0.) + (tear > .1 ? .3 : 0.); { vec2 q = (vec2(abs(p.x), p.y) - vec2(.058, 1.592 + dy * .8)) / vec2(.024, .013); c = mix(c, c * vec3(1.04, .56, .52), bl * smoothstep(1.3, .1, dot(q, q))); }
  float k = clamp(e.x / w, -1., 1.), arch = max(1. - k * k, 0.), sg = type == 1 ? 1. : -1., top = shut ? sg * .0052 * (arch - .45) : ht * op * pow(arch, .62), bot = shut ? top : -hb * mix(.25, 1., min(op, 1.)) * pow(arch, .75), out0 = abs(e.x) - w;
  // the hollow round the eye
  c = mix(c, skin * vec3(.80, .66, .62), (fem ? .30 : .22) * smoothstep(1.25, .35, length(e / vec2(w * 1.35, ht * 1.9))) * step(0., e.y));
  if (!shut) { float d = max(max(e.y - top, bot - e.y), out0), in0 = ed(d, px); vec3 eye = vec3(.90, .90, .91) * (1. - .34 * smoothstep(.15, 1., (e.y - bot) / max(top - bot, 1e-4))); vec2 q = vec2(p.x - s * ex - gx * .0062, e.y - gy * .0048 - .0008); float r = (fem ? .0100 : .0086) * (type == 8 ? .62 : 1.), R = length(q) / r, ai = px / r; float t = clamp(q.y / r * .5 + .5, 0., 1.); vec3 ic = mix(iris * 2.1 + .03, iris * .55, smoothstep(.1, .9, t)); ic = mix(ic, ink, smoothstep(.76, .96, R) * .85); ic = mix(ic, ink * .5, ed(R - .46, ai * 1.5)); if (type == 5) { vec2 h = vec2(abs(q.x), q.y + .0015) / (r * .78); float z = h.x * h.x + pow(h.y * 1.15 - .62 * sqrt(h.x), 2.); ic = mix(ic, vec3(.95, .06, .26), ed(sqrt(z) - .82, ai)); } eye = mix(eye, ic, ed(R - 1., ai)); eye = mix(eye, vec3(1.), ed(length(q - r * vec2(-.32, .40)) - r * .20, px)); c = mix(c, eye, in0); lit = max(lit, in0 * .55); }
  // lids and lashes
  { float t = fem ? .0021 : .0014, a = ed(abs(e.y - top) - t * (shut ? .9 : mix(.65, 1.25, smoothstep(-1., 1., k))), px) * step(out0, .0012); if (fem) a = max(a, ed(seg(e, vec2(w * .84, (shut ? top : ht * op * .46)), vec2(w * 1.20, (shut ? top + .001 : ht * op * .60 + .003))) - .0013, px)); a = max(a, .45 * ed(abs(e.y - bot) - .0007, px) * step(out0, 0.)); c = mix(c, ink, a); lit = max(lit, a * .5); if (!shut && !bit(fl, 1)) c = mix(c, skin * .62, .55 * ed(abs(e.y - ht * op * pow(max(1. - pow(e.x / (w * 1.12), 2.), 0.), .5) - .0045) - .0006, px) * step(abs(e.x), w * .95)); if (bit(fl, 32)) c = mix(c, c * vec3(.62, .48, .66), .55 * smoothstep(1., .2, abs(e.y - top - .0045) / .006) * step(out0, .001) * step(top, e.y)); }
  // mouth
  { float y0 = 1.5585 + dy * .82, w1 = (fem ? .0190 : .0215) * (1. + .12 * max(curve, 0.) - .10 * mo), u = p.x / w1, m = 1. - u * u; float cy = y0 + curve * .0070 * (u * u - .40), hu = fem ? .0050 : .0030, hl = fem ? .0068 : .0046; vec3 lip = bit(fl, 32) ? mix(skin, vec3(.62, .035, .075), .80) : skin * (fem ? vec3(.92, .52, .52) : vec3(.86, .66, .62)); float gap = max(mo, 0.) * .0165; if (abs(u) < 1.05) { float mm = max(m, 0.), up = cy + gap * .25 + hu * pow(mm, .6) * (1. - .22 * smoothstep(.25, 0., abs(u))), lo = cy - gap - hl * pow(mm, .7), t1 = cy + gap * .25 * pow(mm, .5), t2 = cy - gap * pow(mm, .5); float dl = max(p.y - up, lo - p.y); c = mix(c, lip, ed(dl, px) * (fem ? .95 : .55)); if (mo > .05) { float d = max(p.y - t1, t2 - p.y); vec3 mc = mix(vec3(.10, .012, .016), vec3(.52, .12, .13), smoothstep(t2 + .004, t2, p.y)); mc = mix(mc, vec3(.86, .85, .82), step(t1 - min(.0042, gap * .4), p.y) * step(abs(u), .74)); c = mix(c, mc, ed(d, px)); } else c = mix(c, skin * vec3(.30, .13, .13), ed(max(abs(p.y - cy) - .0011, (abs(u) - 1.) * w1), px)); } }
  if (bit(fl, 64)) { vec2 q = vec2(p.x / .078, (p.y - (1.552 + dy)) / .042); float a = smoothstep(1.1, .55, length(q)) * step(.02, b.x); c = mix(c, c * vec3(.62, .60, .62), a * (.38 + .25 * n1(p * 34.))); }
  if (tear > .05) { float x = abs(abs(p.x) - ex) - .0052 - .0016 * sin(p.y * 260. + uT * 9.); float a = ed(x, px) * step(p.y, ey - .005) * step(ey - .075, p.y) * tear; c = mix(c, vec3(.72, .86, .96), a * .75); lit = max(lit, a * .3); }
  if (bit(fl, 1)) { vec2 q = vec2(abs(p.x), p.y - dy); float d = seg(q, vec2(.022, 1.588), vec2(.034, 1.558)) - .0008; d = min(d, seg(q, vec2(.036, 1.610), vec2(.058, 1.604)) - .0007); d = min(d, seg(q, vec2(0., 1.690), vec2(.034, 1.687)) - .0007); d = min(d, seg(q, vec2(0., 1.702), vec2(.030, 1.700)) - .0006); d = min(d, seg(q, vec2(.068, 1.642), vec2(.080, 1.650)) - .0006); c = mix(c, skin * .60, .60 * ed(d, px)); }
}
/** stripes, checks, dots, a star */
vec3 cloth(vec3 c, vec3 acc, vec3 b, int pat) { float px = max(fwidth(b.y), max(fwidth(b.z), fwidth(b.x))) + 1e-4, far = clamp(1. - px * 20., 0., 1.); if (pat <= 0 || far <= 0.) return c; float a = 0.; bool arm = abs(b.z) > .20 + (1.40 - b.y) * .16 && b.y > 1.02; vec2 q = arm ? vec2(b.x, dot(vec2(abs(b.z), b.y), vec2(.707, -.707))) : vec2(b.x > 0. ? b.z : -b.z, b.y); if (pat == 1) a = step(.5, fract(q.y / .066)); else if (pat == 2) a = step(.86, fract(q.x / .036)); else if (pat == 3) a = .5 * step(.5, fract(q.x / .072)) + .5 * step(.5, fract(q.y / .072)); else if (pat == 4) { vec2 z = q / .052; z.x += .5 * mod(floor(z.y), 2.); a = step(length(fract(z) - .5), .22); } else if (pat == 5) { if (!arm && b.x > 0.) { vec2 z = (q - vec2(0., 1.235)) / .062; float r = length(z), an = atan(z.x, z.y), sg = 1.2566, bb = abs(fract(an / sg + .5) - .5) * sg; a = step(r, .98 * .42 * .5878 / (.42 * .5878 * cos(bb) + (1. - .42 * .809) * sin(bb)) * 1.25); } } else if (pat == 6) a = arm ? 1. : 0.; else if (pat == 7) a = step(1.175 + .012 * sin(q.x * 40.), q.y); else { /* flowers */ vec2 z = q / .095; z.x += .5 * mod(floor(z.y), 2.); vec2 f = fract(z) - .5; float an = atan(f.y, f.x); a = step(length(f), .26 + .09 * cos(an * 5.)); } return mix(c, acc, a * far); }
void main() {
  Surf s; s.N = normalize(vN); if (!gl_FrontFacing) s.N = -s.N; int g = vK, fl = int(T(73).a + .5); bool fem = bit(fl, 256); s.alb = T(63 + g).rgb; s.ao = mix(1., vA, .80); s.wrap = 0.; float lit = 0., wet = T(79).x, soot = T(79).y; vec3 skin = T(63).rgb;
  // swimwear: the cloth is painted on, the rest of that part is skin
  if (g >= 5 && g <= 9 && bit(fl, 8 + 16 + 128)) { float px = fwidth(vB.y) + fwidth(vB.z) + 1e-4, y = vB.y, z = abs(vB.z), d; if (y > 1.02 && g <= 7) { if (bit(fl, 128)) d = 1.; else if (bit(fl, 16)) { d = max(y - (1.335 - .55 * max(0., .055 - z) + (vB.x < 0. ? .0 : 0.)), z - .135 - (1.40 - y) * .1); d = min(d, max(abs(z - .075 - (y - 1.33) * .15) - .010, 1.33 - y)); } else { d = vB.x > 0. ? max(max(y - (1.322 - z * .10), 1.232 - y + .10 * max(0., z - .09)), .010 - z) : abs(y - 1.262) - .010; d = min(d, max(abs(y - 1.262) - .009, z - .020)); d = min(d, max(abs(z - .078 - max(0., y - 1.32) * .25) - .0065, 1.31 - y)); } } else if (y <= 1.02) { float cut = bit(fl, 128) ? .845 : .845 + 1.05 * max(0., z - .045) - (vB.x < 0. ? .012 : 0.); d = max(cut - y, y - (bit(fl, 16) ? 9. : .985)); if (bit(fl, 128)) d = max(.60 - y, y - 1.); } else d = 1.; float a = ed(d, px); vec3 cl = cloth(bit(fl, 128) ? T(71).rgb : T(68).rgb, T(69).rgb, vB, int(T(71).a + .5)); s.alb = mix(skin, cl, a); g = a > .5 ? 5 : 0; if (bit(fl, 128) && y > 1.02 && vB.x > .02) { float l = min(abs(z - .004) + max(0., 1.03 - y) + max(0., y - 1.33), length(vec2(max(0., z - .085), y - (1.262 - .10 * abs(z - .06))))); l = min(l, max(abs(abs(y - 1.135) - .032), z - .055)); s.alb *= 1. - .16 * smoothstep(.009, 0., l); } }
  else if (g == 5 || g == 6 || g == 8) s.alb = cloth(s.alb, g == 8 ? s.alb * .72 : T(70).rgb, vB, g == 5 || g == 6 && bit(fl, 512) ? int(T(71).a + .5) : 0);
  if (vH > .5 && vB.x > .035 && vB.y > 1.52 && vB.y < 1.705 && g < 2 || g == 4) { if (g == 4) { s.alb = skin * .8; } face(s.alb, lit, vB, fem, fl); g = 0; }
  if (bit(fl, 2) && g > 4) s.alb *= .66 + .5 * n1(vec2(vB.x + vB.z, vB.y) * 1.7); if (soot > 0.) s.alb *= 1. - .9 * min(1., soot * 2.);
  // cuts and splashes
  float wd = T(78).a, sp = 0.; if (wd > .01 && uGore > .5) { float q = n1(vB.zy * 1.35 + vec2(vB.x * .9 + T(79).z * 7., T(79).z * 3.)) * .62 + n1(vB.zy * 5.1 + vB.x * 2. + T(79).z) * .38; sp = smoothstep(.70 - .30 * wd, .73 - .30 * wd, q); s.alb = mix(s.alb, vec3(.23, .008, .010), sp * .92); }
  bool metal = g == 14 || g == 13 || bit(fl, 4); float v = max(vis(vP + s.N * .6), .1), sh = sun2(vP + s.N * .10 + uSun * .45, uSun), nl = dot(s.N, uSun); vec3 V = normalize(uEye - vP), H = normalize(V + uSun); float nv = max(dot(s.N, V), 0.);
  float ramp = smoothstep(-.06, .16, nl) * sh, deep = smoothstep(.30, .80, nl) * sh; vec3 Na = normalize(mix(s.N, vec3(0., 1., 0.), .35)), am = ambient(Na, v) * s.ao; vec3 E = uSunC * (ramp * .74 + deep * .24) + am + (lampL(vP, s.N) + headL(vP, s.N)) * .9; if (g < 2) E += (uSunC * .08 * smoothstep(-.5, .1, nl) + am * .16) * vec3(1.05, .62, .50); E = mix(E, uSunC * .56 * max(sh, .35) + am * 1.1, lit * .7); vec3 c = s.alb * E;
  float rim = smoothstep(.62, .80, 1. - nv) * smoothstep(-.4, .5, nl + .25); c += (s.alb * .5 + .10) * rim * (uSunC * .34 * sh + am * .45);
  if (g == 2) { float k = dot(s.N, normalize(V + vec3(0., 1.15, 0.) + uSun * .3)) + .018 * sin(atan(vB.z, vB.x) * 19.); c += (s.alb * .9 + .06) * smoothstep(.875, .90, k) * (1. - smoothstep(.95, .975, k)) * (uSunC * .26 * max(sh, .3) + am * .35); }
  if (g < 2) c += uSunC * sh * pow(max(dot(s.N, H), 0.), 26.) * .045;
  if (metal) { vec3 R = reflect(-V, s.N); c = c * .62 + s.alb * envCol(R, vP, .35) * .85 + uSunC * sh * pow(max(dot(s.N, H), 0.), 46.) * .45; }
  float gl = max(wet, sp * .8); if (gl > .01) { float f = .03 + .5 * pow(1. - nv, 4.); c = mix(c, c * .78, gl * .6) + envCol(reflect(-V, s.N), vP, .25) * f * gl * .55 + uSunC * sh * pow(max(dot(s.N, H), 0.), 90.) * .9 * gl; }
  vec3 gw = T(79).www; if (gw.x > .01) c += s.alb * gw.x * (1.2 + 1.5 * uNight); o = vec4(fog(c, vP), 1.); }`;
const V3 = a => new THREE.Vector3(...a);
/** wrist and knuckles at rest, right side */
const WR = [.03, 1.027, .533], K1 = [.058, .927, .633], K2 = [.060, .897, .663];
export class Folk {
  constructor(st, M, tex) {
    this.st = st; this.gore = { value: 1 }; this.part = {}; const U = { uBone: { value: tex }, uGore: this.gore };
    const mk = (r, n, kind, item) => { const g = new THREE.InstancedBufferGeometry(); g.index = r.g.index; for (const k in r.g.attributes) g.setAttribute(k, r.g.attributes[k]); const a = new Float32Array(n), ia = new THREE.InstancedBufferAttribute(a, 1); ia.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iR', ia); const u = { ...U, uMn: { value: V3(r.mn) }, uEx: { value: V3(r.ex) }, uItem: { value: item ? 1 : 0 } }; const m = kind === 1 ? st.depth(VS, { uniforms: u, side: THREE.DoubleSide }) : kind === 2 ? st.mat(VS, INK, { uniforms: u, defines: { INK: 1 }, side: THREE.BackSide }) : st.mat(VS, FS, { uniforms: u, side: THREE.DoubleSide }); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.visible = false; (kind === 1 ? st.shD : st.main).add(q); return { a, ia, g, m: q, n: 0, max: n }; };
    this.mk = mk; this.M = M; this.names = Object.keys(M).filter(k => k.startsWith('f_'));
  }
  /** a part is made ready the first time somebody wears it */
  get(k) { let p = this.part[k]; if (p !== undefined) return p; const R = this.M[k]; if (!R) return this.part[k] = null; const it = k.startsWith('f_x_'); p = this.part[k] = { b: [this.mk(R[0], 24, 0, it), this.mk(R[1], 40, 0, it), this.mk(R[2], 90, 0, it)], ink: [this.mk(R[0], 24, 2, it), this.mk(R[1], 40, 2, it)], s: [this.mk(R[1], 16, 1, it), this.mk(R[2], 70, 1, it)] }; return p; }
  put(k, row, l, vis, ink, sh, near) { const p = this.get(k); if (!p) return; if (vis) { const b = p.b[l]; if (b.n < b.max) b.a[b.n++] = row; if (ink && l < 2) { const i = p.ink[l]; if (i.n < i.max) i.a[i.n++] = row; } } if (sh) { const s = p.s[near ? 0 : 1], q = s.n < s.max ? s : p.s[1]; if (q.n < q.max) q.a[q.n++] = row; } }
  end() { for (const k in this.part) { const p = this.part[k]; if (!p) continue; for (const L of [p.b, p.ink, p.s]) for (const b of L) { const on = b.n > 0; if (b.m.visible !== on) b.m.visible = on; if (on) { b.g.instanceCount = b.n; b.ia.clearUpdateRanges(); b.ia.addUpdateRange(0, b.n); b.ia.needsUpdate = true; } b.n = 0; } } }
}
const A3 = [0, 0, 0], q9 = new Float64Array(9), W4 = new Float64Array(12);
const mulPt = (B, o, x, y, z) => { A3[0] = B[o] * x + B[o + 1] * y + B[o + 2] * z + B[o + 3]; A3[1] = B[o + 4] * x + B[o + 5] * y + B[o + 6] * z + B[o + 7]; A3[2] = B[o + 8] * x + B[o + 9] * y + B[o + 10] * z + B[o + 11]; return A3; };
/** B[at c] = B[at a] * [Q about point k]; Q = q9 */
function about(B, o, a, c, k) { const A = o + a * 12, C = o + c * 12, Q = q9; for (let r = 0; r < 3; r++) { const x = B[A + r * 4], y = B[A + r * 4 + 1], z = B[A + r * 4 + 2], t = B[A + r * 4 + 3]; const n0 = x * Q[0] + y * Q[3] + z * Q[6], n1 = x * Q[1] + y * Q[4] + z * Q[7], n2 = x * Q[2] + y * Q[5] + z * Q[8]; B[C + r * 4] = n0; B[C + r * 4 + 1] = n1; B[C + r * 4 + 2] = n2; B[C + r * 4 + 3] = t + (x - n0) * k[0] + (y - n1) * k[1] + (z - n2) * k[2]; } }
const quat = (q, k) => { const x = q[k], y = q[k + 1], z = q[k + 2], w = q[k + 3], Q = q9; Q[0] = 1 - 2 * (y * y + z * z); Q[1] = 2 * (x * y - w * z); Q[2] = 2 * (x * z + w * y); Q[3] = 2 * (x * y + w * z); Q[4] = 1 - 2 * (x * x + z * z); Q[5] = 2 * (y * z - w * x); Q[6] = 2 * (x * z - w * y); Q[7] = 2 * (y * z + w * x); Q[8] = 1 - 2 * (x * x + y * y); };
const rx = a => { const c = Math.cos(a), s = Math.sin(a), Q = q9; Q[0] = 1; Q[1] = Q[2] = Q[3] = Q[6] = 0; Q[4] = c; Q[5] = -s; Q[7] = s; Q[8] = c; };
const P1 = [0, 0, 0], P2 = [0, 0, 0], P3 = [0, 0, 0], side = (p, s, o) => { o[0] = p[0]; o[1] = p[1]; o[2] = s ? p[2] : -p[2]; return o; };
/** the eight bones the simulation does not know: middle of the back, neck, hands, fingers. p.hw[side] = [dx dy dz, nx ny nz]: hand along d with the palm facing n */
export function finish(B, o, p) {
  for (const [a, b, c] of MID) { const A = o + a * 12, D = o + b * 12, C = o + c * 12; for (let i = 0; i < 12; i++) B[C + i] = (B[A + i] + B[D + i]) * .5; for (let i = 0; i < 3; i++) { const l = Math.hypot(B[C + i], B[C + 4 + i], B[C + 8 + i]) || 1, w = Math.hypot(B[A + i], B[A + 4 + i], B[A + 8 + i]), k = w / l; if (k > 1.02) { /* keep the pivot where it is */ const v = c === 13 ? J1[i] : J2[i]; for (let r = 0; r < 3; r++) { const e = B[C + r * 4 + i]; B[C + r * 4 + i] = e * k; B[C + r * 4 + 3] += e * (1 - k) * v; } } } }
  const Q = p.Q; for (let s = 0; s < 2; s++) { const f = s ? 6 : 4, h = 15 + s, W = side(WR, s, P1), hw = p.hw && p.hw[s]; if (hw && hw[6] > .01) palm(B, o, f, h, W, hw, s); else { if (Q) quat(Q, 52 + s * 4); else rx(0); about(B, o, f, h, W); } const c1 = Q ? Q[CURL + s * 2] : .35, c2 = Q ? Q[CURL + 1 + s * 2] : .45, sg = s ? 1 : -1, g = p.grip ? p.grip[s] : 0, a1 = c1 + (1.25 - c1) * g, a2 = c2 + (1.55 - c2) * g; rx(sg * a1); about(B, o, h, 17 + s * 2, side(K1, s, P2)); rx(sg * a2); about(B, o, 17 + s * 2, 18 + s * 2, side(K2, s, P3)); }
}
const MID = [[0, 1, 13], [1, 2, 14]], J1 = [0, 1.08, 0], J2 = [0, 1.47, 0], D0 = [.0947, -.4024, .4024], NL = Math.hypot(.028, -.1, .1);
/** turn the hand so that it points along d with its palm toward n; the forearm takes half of the twist */
function palm(B, o, f, h, W, hw, s) {
  const F = o + f * 12, H = o + h * 12, pt = mulPt(B, F, W[0], W[1], W[2]), px = pt[0], py = pt[1], pz = pt[2]; const sc = Math.hypot(B[F], B[F + 4], B[F + 8]); // rest axes of the hand: d0 along it, n0 out of the palm, x0 across
  const z = s ? 1 : -1, d0 = [.028 / NL, -.1 / NL, .1 / NL * z]; let n0 = [0, -.7071, -.7071 * z]; { const q = n0[0] * d0[0] + n0[1] * d0[1] + n0[2] * d0[2]; n0 = n0.map((v, i) => v - q * d0[i]); const l = Math.hypot(...n0); n0 = n0.map(v => v / l); } const x0 = [d0[1] * n0[2] - d0[2] * n0[1], d0[2] * n0[0] - d0[0] * n0[2], d0[0] * n0[1] - d0[1] * n0[0]];
  let dx = hw[0], dy = hw[1], dz = hw[2], nx = hw[3], ny = hw[4], nz = hw[5]; { const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const q = nx * dx + ny * dy + nz * dz; nx -= q * dx; ny -= q * dy; nz -= q * dz; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; } const x1 = [dy * nz - dz * ny, dz * nx - dx * nz, dx * ny - dy * nx], d1 = [dx, dy, dz], n1 = [nx, ny, nz];
  // where the hand would be without us, to blend and to know the twist
  if (hw[6] < .99) { rx(0); about(B, o, f, h, W); for (let i = 0; i < 12; i++) W4[i] = B[H + i]; } for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) B[H + r * 4 + c] = (d1[r] * d0[c] + n1[r] * n0[c] + x1[r] * x0[c]) * sc; if (hw[6] < .99) { const t = hw[6]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) B[H + r * 4 + c] = W4[r * 4 + c] * (1 - t) + B[H + r * 4 + c] * t; } B[H + 3] = px - (B[H] * W[0] + B[H + 1] * W[1] + B[H + 2] * W[2]); B[H + 7] = py - (B[H + 4] * W[0] + B[H + 5] * W[1] + B[H + 6] * W[2]); B[H + 11] = pz - (B[H + 8] * W[0] + B[H + 9] * W[1] + B[H + 10] * W[2]);
}
export { sstep };
