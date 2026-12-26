// All shading lives here: one light model shared by streets, walls, leaves, cars and people.
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
uniform vec3 uEye; uniform float uT; uniform vec3 uSun, uSunC, uSkyT, uSkyH, uGnd, uFogC; uniform vec3 uAmb; uniform float uNight, uFogD, uWet;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 octN(vec2 e) { vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); return normalize(n); }`;
export const LIGHT = /* glsl */`
uniform sampler2DShadow uShS, uShD; uniform mat4 uMS, uMD; uniform sampler3D uVol; uniform sampler2D uGAO, uLamp, uNoise; uniform vec4 uWorld; uniform vec4 uHLp[2]; uniform vec4 uHLd; uniform samplerCube uEnv; uniform float uEnvOn; uniform vec4 uBoom; uniform vec4 uRoom[3]; uniform float uRoomH[3]; uniform float uRoomN;
vec4 nz(vec2 p) { return texture(uNoise, p); }
float shS(vec3 P, vec3 N) { vec4 q = uMS * vec4(P + N * .16, 1.); vec3 c = q.xyz * .5 + .5; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return 1.; const float t = 1. / float(SSIZE); float s = 0.; s += texture(uShS, c + vec3(-.7, -.35, 0.) * t); s += texture(uShS, c + vec3(.35, -.7, 0.) * t); s += texture(uShS, c + vec3(.7, .35, 0.) * t); s += texture(uShS, c + vec3(-.35, .7, 0.) * t); return s * .25; }
float shD(vec3 P, vec3 N) { vec4 q = uMD * vec4(P + N * .045, 1.); vec3 c = q.xyz * .5 + .5; vec2 e = abs(q.xy); float m = max(e.x, e.y); if (m > .98) return 1.; const float t = 1.15 / float(DSIZE); float s = 0.;
#if HQ
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(uShD, c + vec3(float(i), float(j), 0.) * t); s /= 9.;
#else
  s += texture(uShD, c + vec3(-.7, -.35, 0.) * t); s += texture(uShD, c + vec3(.35, -.7, 0.) * t); s += texture(uShD, c + vec3(.7, .35, 0.) * t); s += texture(uShD, c + vec3(-.35, .7, 0.) * t); s *= .25;
#endif
  return mix(s, 1., smoothstep(.86, .98, m)); }
float vis(vec3 P) { float y = P.y; float l = y < 4. ? max(0., (y - .8) / 3.2) : y < 9. ? 1. + (y - 4.) / 5. : y < 16. ? 2. + (y - 9.) / 7. : y < 26. ? 3. + (y - 16.) / 10. : min(5., 4. + (y - 26.) / 16.); vec2 u = (P.xz - uWorld.xy) / uWorld.zw; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return 1.; return .20 + .80 * texture(uVol, vec3(u, (l + .5) / 6.)).r; }
/* lit rooms: ceiling light inside the houses you can enter */
vec3 roomL(vec3 P, vec3 N) { for (int i = 0; i < 3; i++) { vec4 b = uRoom[i]; if (P.x > b.x && P.x < b.z && P.z > b.y && P.z < b.w && P.y < uRoomH[i]) return vec3(.58, .55, .49) * (.70 + .18 * N.y + .10 * abs(N.x)); } return vec3(0.); }
/* where to ask for sunlight indoors: half a metre away from the outer walls and the ceiling, so none leaks in along the edges */
vec3 roomP(vec3 P) { for (int i = 0; i < 3; i++) { vec4 b = uRoom[i]; if (P.x > b.x && P.x < b.z && P.z > b.y && P.z < b.w && P.y < uRoomH[i] + .04) return vec3(clamp(P.x, b.x + .5, b.z - .5), min(P.y, uRoomH[i] - .5), clamp(P.z, b.y + .5, b.w - .5)); } return P; }
vec3 lampL(vec3 P, vec3 N) { if (uRoomN > .5) { vec3 r = roomL(P, N); if (r.x > 0.) return r; } if (uNight < .01) return vec3(0.); vec2 u = (P.xz + N.xz * .8 - uWorld.xy) / uWorld.zw; vec3 l = texture(uLamp, u).rgb; l = l * l * 1.55; l *= 3.4; l /= 1. + l * .42; return l * uNight * (.62 + .38 * N.y) * exp(-max(P.y - 2.5, 0.) * .22); }
vec3 headL(vec3 P, vec3 N) { if (uHLd.w < .01) return vec3(0.); vec3 o = vec3(0.); for (int i = 0; i < 2; i++) { vec3 d = P - uHLp[i].xyz; float r2 = dot(d, d), r = sqrt(r2); d /= r; float c = dot(d, uHLd.xyz); float a = smoothstep(.80, .985, c) * (1. - smoothstep(25., 46., r)); o += vec3(1., .93, .78) * a * 26. / (r2 + 14.) * max(0., .25 - .75 * dot(N, d)); } return o * uHLd.w; }
vec3 skyCol(vec3 d) { float y = max(d.y, 0.); vec3 c = mix(uSkyH, uSkyT, 1. - exp(-y * 3.2)); float s = max(dot(d, uSun), 0.); c += uSunC * (.10 * pow(s, 8.) + .25 * pow(s, 64.)) * (1. - uNight * .7); return c; }
vec3 envCol(vec3 R, vec3 P, float rough) {
#if ENV
  if (uEnvOn > .5) return textureLod(uEnv, vec3(R.x, R.y, R.z), rough * 5.).rgb;
#endif
  vec3 s = skyCol(R); vec3 g = uGnd * .75; float h = .10 + .16 * nz(vec2(atan(R.z, R.x) * .55, .3) + P.xz * .0012).r; return mix(mix(g, s * .55 + g * .3, smoothstep(-.05, .02, R.y)), s, smoothstep(h - .05 - rough * .3, h + .08 + rough * .5, R.y)); }
vec3 ambient(vec3 N, float v) { float u = N.y * .5 + .5; return mix(uGnd * (.45 + .55 * v), uAmb * v, u); }
vec3 fog(vec3 c, vec3 P) { vec3 d = P - uEye; float r = length(d); d /= r; float f = 1. - exp(-pow(r * uFogD, 1.35)); float s = max(dot(d, uSun), 0.); vec3 fc = uFogC + uSunC * .10 * pow(s, 6.) * (1. - uNight); return mix(c, fc, f); }
struct Surf { vec3 alb, N; float ao, rough, spec, metal, wrap; };
vec3 shade(Surf s, vec3 P, float v, float sh) {
  vec3 V = normalize(uEye - P); float nl = dot(s.N, uSun), d = clamp((nl + s.wrap) / (1. + s.wrap), 0., 1.); vec3 amb = ambient(s.N, v) * s.ao; vec3 E = uSunC * d * sh + amb + (lampL(P, s.N) + headL(P, s.N)) * mix(s.ao, 1., .5); vec3 c = s.alb * E * (1. - s.metal * .75);
  if (s.spec > .004) { vec3 R = reflect(-V, s.N); float nv = max(dot(s.N, V), 0.), f = s.spec + (1. - s.spec) * pow(1. - nv, 5.) * (1. - s.rough) * (1. - s.rough); vec3 F = mix(vec3(f), s.alb, s.metal); float occ = clamp(v * 1.2 + .1, 0., 1.) * mix(s.ao, 1., .25); vec3 e = envCol(R, P, s.rough); c += F * e * occ * mix(1., .55, s.rough); vec3 H = normalize(V + uSun); float nh = max(dot(s.N, H), 0.), a = s.rough * s.rough + .002, k = nh * nh * (a * a - 1.) + 1.; c += F * uSunC * sh * max(nl, 0.) * min(a * a / (12.56 * k * k) * 4., 24.) * .8; }
  return c; }
float sun2(vec3 P, vec3 N) { return min(shS(P, N), shD(P, N)); }`;
const MODEL_ATTR = /* glsl */`
in vec4 aP; in vec2 aN; in vec2 aA; in vec4 aC; uniform mat4 viewProj;
#ifdef INST
in vec4 iA, iB, iD, iC, iX; uniform vec3 uMn, uEx;
#else
uniform mat4 modelMatrix;
#endif`;
export const modelV = COMMON + MODEL_ATTR + /* glsl */`
uniform vec4 uHinge, uSteer, uCrank, uStA, uStB;
#ifndef DEPTH
out vec3 vP, vN, vC, vL, vLN; out vec2 vA; flat out vec4 vI, vX; flat out int vK;
#ifdef VEH
out float vD; flat out float vW;
#endif
#ifdef DET
out vec3 vE;
#endif
#endif
void main() {
  int k = int(aC.w * 255. + .5); vec3 n = octN(aN); vec3 C = aC.rgb;
#ifdef INST
  vec3 p = uMn + aP.xyz * uEx, p0 = p, n0 = n; int part = int(aA.y * 255. + .5); vec4 X = iX;
#ifdef VEH
  float code = floor(iX.x / 64.), dents = 0., wreck = 0.; X.x = iX.x - code * 64.;
  if (code > 0.) { vec4 zn = mod(floor(code / vec4(1., 4., 16., 64.)), 4.) / 3.; wreck = floor(code / 256.); vec3 q = aP.xyz * 2. - 1.; float fx = smoothstep(.0, .92, q.x) * zn.x + smoothstep(.0, .92, -q.x) * zn.y, fz = smoothstep(.30, .97, -q.z) * zn.z + smoothstep(.30, .97, q.z) * zn.w, am = .115 * clamp(uEx.x * .25, .32, 1.25); vec3 w = p * vec3(5.1, 5.9, 5.5); float n1 = sin(w.x + 1.3 * sin(w.y * 1.7 + w.z)) * sin(w.z * 1.3 + w.y * .8), n2 = sin(w.y * 2.1 + w.z * 1.9) * cos(w.x * 1.4 - w.z); dents = min(1.3, fx + fz);
    p.x -= sign(q.x) * fx * am * (.95 + .85 * n1); p.z -= sign(q.z) * fz * am * (.80 + .80 * n2); p.y += dents * am * .55 * n1; if (wreck > .5) p.y -= smoothstep(.35, 1., q.y) * am * (1.1 + .9 * n2); n = normalize(n + dents * .55 * vec3(cos(w.x * 1.1 + w.y), .7 * sin(w.y * 1.3 + w.z), cos(w.z * 1.2 + w.x))); }
  if (part == 1 || part == 2) { float r = floor(iX.y / 256.), a = (part == 1 ? -(iX.y - r * 256.) : r) / 255. * 1.12; if (a != 0.) { float c = cos(a), s = sin(a); vec2 h = vec2(uHinge.x, part == 1 ? uHinge.z : -uHinge.z), q = p.xz - h; p.xz = h + vec2(c * q.x + s * q.y, -s * q.x + c * q.y); n.xz = vec2(c * n.x + s * n.z, -s * n.x + c * n.z); } }
  else if (part == 0 && uStA.w > .5 && iX.z < 0.) { vec3 d = uStB.xyz - uStA.xyz, q = p - uStA.xyz; float u = dot(q, d) / dot(d, d); if (u > .10 && u < 1.2 && length(q - d * u) < .032) { q.xy = vec2(.4085 * q.x + .9128 * q.y, -.9128 * q.x + .4085 * q.y); q.z *= .55; p = uStA.xyz + q; n.xy = vec2(.4085 * n.x + .9128 * n.y, -.9128 * n.x + .4085 * n.y); } }
  else if (part == 4) { float a = -iX.y, c = cos(a), s = sin(a); vec3 u = vec3(uSteer.z, uSteer.w, 0.), q = p - vec3(uSteer.xy, 0.); p = vec3(uSteer.xy, 0.) + q * c + cross(u, q) * s + u * dot(u, q) * (1. - c); n = n * c + cross(u, n) * s + u * dot(u, n) * (1. - c); }
  else if (part == 5) { float a = -iX.w, c = cos(a), s = sin(a); vec2 q = p.xy - uCrank.xy; p.xy = uCrank.xy + vec2(c * q.x - s * q.y, s * q.x + c * q.y); n.xy = vec2(c * n.x - s * n.y, s * n.x + c * n.y); }
#endif
#ifdef BIRD
  if (part > 0) { float a = iX.x; p.y += abs(p.z) * sin(a); p.z *= cos(a); }
#endif
#ifdef TREE
  float t0 = uT * 1.3 + iA.w * .11 + iD.w * .07, y = p.y, b = y * y * .035; float amp = iX.x; p.x += (sin(t0) * .035 + .02 * sin(t0 * 2.7)) * b; p.z += cos(t0 * .83) * .03 * b;
  if (amp > .003) { float w = sin(uT * 19. + iX.y) * amp; vec2 d = iX.zw; p.xz += d * w * .30 * min(b, 1.6) + vec2(-d.y, d.x) * cos(uT * 23. + iX.y) * amp * .10 * min(b, 1.6); }
  if (k == 10 && part == 0) { float id = aP.w; if (id < iC.w && id > .001) { gl_Position = vec4(2., 2., 2., 1.); return; } float f = uT * 2.6 + id * 41.; p += (n * sin(f) * .030 + vec3(sin(f * 1.7), cos(f * 1.3), sin(f)) * .018); if (amp > .003) p += vec3(sin(uT * 37. + id * 90.), cos(uT * 41. + id * 70.), sin(uT * 31. + id * 50.)) * amp * .16; } else if (k == 10 && amp > .003) p += n * sin(uT * 29. + p.y * 4.) * amp * .07;
  if (k == 10) { C = clamp(C * iC.rgb, 0., 1.); }
#endif
  vec4 q4 = vec4(p, 1.); vec3 P = vec3(dot(iA, q4), dot(iB, q4), dot(iD, q4)); vec3 N = normalize(vec3(dot(iA.xyz, n), dot(iB.xyz, n), dot(iD.xyz, n)));
#else
  vec3 P = (modelMatrix * vec4(aP.xyz, 1.)).xyz, N = n;
#endif
#ifdef DEPTH
  gl_Position = viewProj * vec4(P, 1.);
#else
  vP = P; vN = N; vC = lin(C); vA = aA; vK = k; vL = vec3(0.); vLN = n;
#ifdef INST
  vL = p0; vLN = n0; vI = iC; vX = X; vX.z = abs(vX.z);
#ifdef VEH
  vD = dents; vW = wreck;
#endif
  if (uCrank.w > .5) vX.w = 0.;
#ifdef DET
  { vec3 e = uEye - P; vE = iA.xyz * e.x + iB.xyz * e.y + iD.xyz * e.z; }
#endif
#else
  vI = vec4(1.); vX = vec4(0.);
#endif
  gl_Position = viewProj * vec4(P, 1.);
#endif
}`;
export const depthF = /* glsl */`precision mediump float; void main() {}`;
// procedural surfaces for the fixed parts of the town
const PATTERN = /* glsl */`
vec2 triUV(vec3 P, vec3 N) { vec3 a = abs(N); if (a.y > .7) return P.xz; vec2 t = normalize(vec2(-N.z, N.x) + 1e-5); return vec2(dot(P.xz, t), P.y); }
float fw(vec2 u) { vec2 d = fwidth(u); return max(d.x, d.y); }
vec3 brick(vec3 c, vec2 u, float px) { vec2 b = vec2(.44, .15); float r = floor(u.y / b.y); vec2 q = vec2(u.x / b.x + .5 * mod(r, 2.), u.y / b.y); vec2 f = fract(q), id = floor(q); float m = min(min(f.x, 1. - f.x) * b.x, min(f.y, 1. - f.y) * b.y); float j = 1. - smoothstep(.006, .016 + px, m); float v = nz(id * vec2(.137, .071)).g; float k = clamp(1. - px * 9., 0., 1.); return mix(c * (1. + (v - .5) * .34 * k), c * .55 + .16, j * .75 * k); }
vec3 siding(vec3 c, vec2 u, float px) { float f = fract(u.y / .19); float k = clamp(1. - px * 8., 0., 1.); return c * (1. - k * (.30 * smoothstep(.16, .0, f) + .05 * f)); }
vec3 panel(vec3 c, vec2 u, float px) { vec2 q = u / vec2(1.6, 1.1), f = fract(q); float m = min(min(f.x, 1. - f.x) * 1.6, min(f.y, 1. - f.y) * 1.1), k = clamp(1. - px * 5., 0., 1.); return c * (1. - .35 * k * (1. - smoothstep(.01, .025 + px, m))) * (1. + .06 * (nz(floor(q) * .193).r - .5)); }`;
export const solidF = COMMON + LIGHT + PATTERN + /* glsl */`
in vec3 vP, vN, vC, vL, vLN; in vec2 vA; flat in vec4 vI, vX; flat in int vK; layout(location = 0) out vec4 o;
void main() {
  Surf s; s.N = normalize(vN); s.alb = vC; s.ao = vA.x; s.rough = .85; s.spec = .02; s.metal = 0.; s.wrap = 0.; vec3 em = vec3(0.); vec2 u = triUV(vP, s.N); float px = fw(u); vec4 n = nz(u * .11), m = nz(u * .73); s.alb *= 1. + (n.r - .5) * .12 + (m.g - .5) * .06;
  if (vK == 2) s.alb = brick(s.alb, u, px); else if (vK == 5) s.alb = siding(s.alb, u, px);
  else if (vK == 3) { vec2 q = u / .3, f = fract(q); s.alb *= 1. - .25 * clamp(1. - px * 6., 0., 1.) * (1. - smoothstep(.02, .06 + px * 3., min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)))); s.rough = .4; s.spec = .04; }
  else if (vK == 4) { float y = vP.y / .20; float r = floor(y); vec2 t = normalize(vec2(-s.N.z, s.N.x) + 1e-4); float x = dot(vP.xz, t) / .34 + .5 * mod(r, 2.); float f = fract(y), g = fract(x), k = clamp(1. - px * 5., 0., 1.); s.alb *= 1. + k * ((nz(vec2(floor(x), r) * .117).b - .5) * .34 - .42 * smoothstep(.22, 0., f) - .22 * (1. - smoothstep(.03, .08, min(g, 1. - g)))); }
  else if (vK == 6) { s.alb *= .92 + .16 * m.b; } else if (vK == 7) { s.rough = .35; s.spec = .22; s.metal = .25; } else if (vK == 8) { s.alb = mix(vC, vec3(.02, .03, .04), .55); s.rough = .05; s.spec = .09; em = vec3(1., .78, .45) * uNight * .55 * step(.35, nz(floor(vP.xz * .31) * .17).r); }
  else if (vK == 10) { float g = nz(vec2(u.x * .06 + floor(u.y / .16) * .37, u.y * .9)).r; s.alb *= .82 + .36 * g; } else if (vK == 11) { s.wrap = .4; s.alb *= .8 + .5 * m.r; } else if (vK == 12) { float x = abs(s.N.x) > abs(s.N.z) ? vP.z : vP.x; s.alb = mix(s.alb, vec3(.88, .87, .83), step(.5, fract(x / .62))); s.wrap = .25; } else if (vK == 13) { s.rough = .04; s.spec = .06; }
  if (vA.y > .002) em += vC * vA.y * (.35 + 2.6 * uNight); if (vK == 9) em += vC * (.55 + 2.8 * uNight);
  float v = max(vis(vP + s.N * 1.6), .06), sh; vec3 sp = uRoomN > .5 ? roomP(vP) : vP; sh = min(shS(sp, s.N), shD(sp, s.N)); o = vec4(fog(shade(s, vP, v, sh) + em, vP), 1.); }`;
export const modelF = COMMON + LIGHT + /* glsl */`
in vec3 vP, vN, vC, vL, vLN; in vec2 vA; flat in vec4 vI, vX; flat in int vK; layout(location = 0) out vec4 o;
#ifdef VEH
in float vD; flat in float vW;
vec3 livery(vec3 c, int l) { vec3 p = vL, n = vLN; float side = step(.45, abs(n.z)); vec3 w = vec3(.90); if (l < 5 && l > 2 && abs(p.z) > 1.005) return c;
  if (l == 1) { if (side > .5 && p.y > .60 && p.y < .76 && p.x < 1.92) { float q = mod(floor(p.x / .08) + floor(p.y / .08), 2.); return mix(vec3(.015), w, q); } return c; }
  if (l == 2) { if (side > .5 && p.y > .52 && p.y < .80 && p.x < 1.92) return p.y > .565 && p.y < .60 ? vec3(.95, .72, .05) : vec3(.02, .10, .50); if (n.y > .5 && abs(p.z) < .30 && p.x > 1. && p.y > .715) return vec3(.02, .10, .50); return c; }
  if (l == 3) { float k = 1.02 + .34 * sin(p.x * .95 + .6); if (p.y > k + .16) return c; if (p.y > k) return vec3(1., .62, .03); return w; }
  if (l == 4) { float k = 1.10 + .10 * abs(sin(p.x * 3.2)) * step(.45, abs(n.z)); if (p.y < k) { vec2 q = (abs(n.z) > .5 ? p.xy : p.zy) * 5.; vec2 g = floor(q), f = fract(q) - .5; float r = fract(sin(dot(g, vec2(12.9, 78.2))) * 4375.5); f += (vec2(r, fract(r * 7.)) - .5) * .5; if (length(f) < .13 && r > .35) return r > .8 ? vec3(.9, .1, .2) : r > .6 ? vec3(.05, .45, .85) : vec3(1., .65, .02); return w; } return c; }
  if (l == 5) { float z = abs(p.z); if (n.y > .25 && z > .10 && z < .34) return w; return c; }
  if (l == 6) { float k = .98 + .16 * abs(fract(p.x * 1.1) * 2. - 1.); if (side > .5 && p.y > k - .11 && p.y < k + .06) return vec3(.55, .95, .06); if (side > .5 && p.y < k - .11) return vec3(.10, .02, .22); return c; }
  if (l == 7) { if (p.y > 1.12 && p.y < 1.30 || p.y > 2.72) return w; return c; }
  return c; }
#endif
#ifdef DET
in vec3 vE; uniform vec4 uRa[22], uRb[22], uRr[22], uSg[20]; uniform ivec4 uRi[22]; uniform int uSi[20], uRn, uSn; uniform vec2 uRx; uniform sampler2D uDec; uniform float uDv;
float cov(float w, float d, float px) { return clamp((w + .5 * px - d) / px, 0., 1.) * min(1., 2. * w / px); }
void detail(inout Surf s, inout vec3 em) {
  vec3 p = vL, n = vLN, Lx = dFdx(p), Ly = dFdy(p); float px = max(max(length(Lx), length(Ly)), 1e-4); int seed = int(vX.z + .5), liv = 1 << int(vI.w + .5), fl = int(vX.x + .5), m = 0; bool head = (fl & 1) > 0, brk = (fl & 2) > 0; vec3 body = s.alb;
  if (p.x < uRx.x) m |= 5; if (p.x > uRx.y) m |= 10; if (abs(n.z) > .42) m |= p.z > 0. ? 16 : 32; if (n.y > .42) m |= 192; if (m == 0) return;
  if (px < .04) { float t = 0.; for (int i = 0; i < uSn; i++) { int b = uSi[i] & m; if (b == 0) continue; vec2 q = (b & 3) > 0 ? vec2(abs(p.z), p.y) : (b & 48) > 0 ? p.xy : vec2(p.x, abs(p.z)), a = uSg[i].xy, e = uSg[i].zw - a, w = q - a; t = max(t, cov(.0042, length(w - e * clamp(dot(w, e) / max(dot(e, e), 1e-6), 0., 1.)), px)); } s.alb *= 1. - .88 * t; s.spec *= 1. - .8 * t; s.rough = mix(s.rough, .6, t); }
  for (int i = 0; i < uRn; i++) {
    int b = uRi[i].x & m; if (b == 0 || (uRi[i].y & liv) == 0) continue; vec4 A = uRa[i]; bool end = (b & 15) > 0; vec2 q = (b & 3) > 0 ? vec2(abs(p.z), p.y) : (b & 4) > 0 ? vec2(p.z, p.y) : (b & 8) > 0 ? vec2(-p.z, p.y) : (b & 48) > 0 ? p.xy : vec2(-p.z, -p.x), c = q - A.xy; c.y -= uRb[i].y * c.x; if (abs(c.x) > A.z + px || abs(c.y) > A.w + px) continue;
    float r = uRb[i].x, d; if (r < 0.) { vec2 k = c / A.zw; float l = length(k); d = (l - 1.) * l / max(length(k / A.zw), 1e-4); } else { vec2 e = abs(c) - A.zw + r; d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - r; }
    float a = clamp(.5 - d / px, 0., 1.); if (a <= 0.) continue; int mt = uRi[i].z; vec3 al = vec3(.0055, .0055, .0062), e2 = vec3(0.); float ro = .75, sp = .03, me = 0., edge = smoothstep(-.013, -.008, d);
    if (mt == 1) { } else if (mt >= 4 && mt <= 7) { // lamps: a bright rim, and an inside that shifts as you walk past
      vec2 ci = c - vec2(vE.z * (p.z < 0. ? -1. : 1.), vE.y) / max(abs(vE.x), .45 * length(vE)) * .05; if (A.z > A.w * 1.8) ci.x = abs(ci.x) - A.z * .46; float rr = length(ci) / min(A.z, A.w); ro = .10; sp = .07;
      if (mt == 4) { float bulb = smoothstep(.34, .20, rr), f = .5 + .5 * cos(atan(ci.y, ci.x) * 12.); al = mix(mix(vec3(.62, .66, .72), vec3(.07, .08, .10), smoothstep(.35, 1.25, rr)) * (.75 + .5 * f * smoothstep(.2, .8, rr)), vec3(.95, .94, .88), bulb); al = mix(al, vec3(.72), edge); me = .8 * edge; sp = mix(sp, .4, edge); e2 = vec3(1., .95, .85) * (head ? mix(2.2, 6., bulb) * (1. - .5 * edge) : .04 + .22 * bulb); }
      else if (mt == 5) { float g = .72 + .28 * cos(ci.y * 260.) * clamp(1. - px * 90., 0., 1.); al = vec3(.34, .008, .010) * g; e2 = vec3(1., .015, .012) * (brk ? 1.9 : head ? .62 : .05) * g; al *= 1. - .6 * edge; }
      else if (mt == 6) { float l = p.z < 0. ? float((fl >> 2) & 1) : float((fl >> 3) & 1); al = vec3(.78, .24, .012) * (1. - .5 * edge); e2 = vec3(1., .42, .02) * (l * step(.5, fract(uT * 1.6)) * 3.2 + .06); }
      else { al = vec3(.62, .64, .66) * (1. - .4 * edge); e2 = vec3(1.) * ((fl & 16) > 0 ? 2.4 : .03); }
    } else if (mt == 2) { al = vec3(.006, .008, .010); ro = .05; sp = .07; } else if (mt == 3) { al = vec3(.80, .81, .82); ro = .14; sp = .5; me = .9; }
    else if (mt >= 8 && mt <= 10) { float w = mt == 9 ? .058 : mt == 8 ? .034 : .036, f = fract((mt == 9 ? c.x : c.y) / w + .5), k = clamp(1. - px * 60., 0., 1.), t = mix(.42, smoothstep(.27, .33, .5 - abs(f - .5) + .02), k); if (mt == 10) { al = mix(al, vec3(.030, .031, .034), t); s.N.y += (f - .5) * .5 * t * k * a; } else { t = max(t, edge); al = mix(al, vec3(.78, .79, .80), t); me = .9 * t; sp = mix(sp, .5, t); ro = mix(ro, .16, t); if (mt == 8) s.N.y += (.5 - f) * 1.3 * k * (1. - edge) * a; else s.N.z += (.5 - f) * 1.3 * k * (1. - edge) * a; } }
    else if (mt == 15) { a *= cov(.0035, abs(d + .006), px); al = body * .12; }
    else { // plates and artwork
      vec2 u = c / A.zw * .5 + .5; if (b == 32) u.x = 1. - u.x; vec4 T = uRr[i]; if (mt == 11) { int k = seed % 20; vec2 g = vec2(k % 4, k / 4); T = vec4(g.x * .25, g.y * 56. / 1408., (g.x + 1.) * .25, (g.y + 1.) * 56. / 1408.); } else if (uRi[i].w > 0) T += vec4(0., 1., 0., 1.) * float(seed % uRi[i].w) * (T.w - T.y + uDv);
      vec2 z = T.zw - T.xy, k = z / (2. * A.zw); vec4 x = textureGrad(uDec, T.xy + z * vec2(u.x, 1. - u.y), (end ? Lx.zy : b > 48 ? Lx.zx : Lx.xy) * k, (end ? Ly.zy : b > 48 ? Ly.zx : Ly.xy) * k); vec3 col = lin(x.rgb / max(x.a, .004));
      if (mt == 11) { al = col; ro = .4; sp = .04; } else if (mt == 12) { a *= x.a; al = col; ro = .25; sp = .04; } else if (mt == 13) { a *= x.a * .72; al = body * .32; ro = .3; } else { a *= x.a; al = vec3(0.); e2 = col * 1.5; }
    }
    s.alb = mix(s.alb, al, a); s.rough = mix(s.rough, ro, a); s.spec = mix(s.spec, sp, a); s.metal = mix(s.metal, me, a); em = mix(em, e2, a);
  } s.N = normalize(s.N);
}
#endif
void main() {
#ifdef TREE
  { float d = distance(uEye, vP); if (d < 3.4 && vK == 10) { float g = fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (g > smoothstep(1.5, 3.4, d)) discard; } }
#endif
  Surf s; s.N = normalize(vN); if (!gl_FrontFacing && vK != 10 && dot(vN, uEye - vP) < 0.) s.N = -s.N; s.alb = vC; s.ao = vA.x; s.rough = .8; s.spec = .02; s.metal = 0.; s.wrap = 0.; vec3 em = vec3(0.); int k = vK; float glow = .25 + 2.4 * uNight;
  if (k == 1) { s.alb = lin(vI.rgb) * vC;
#ifdef VEH
    if (!gl_FrontFacing && dot(vN, uEye - vP) < 0.) { s.alb = vec3(.03); s.ao *= .5; } else { s.alb = livery(s.alb, int(vI.w + .5)); s.rough = .09; s.spec = .045; s.alb *= 1. - .55 * vX.w * nz(vL.xz * .4 + vL.y * .3).r;
#ifdef DET
      if (vW < .5) detail(s, em);
#endif
      if (vD > .02) { float g = nz(vec2(vL.x * .55 + vL.z * .8, vL.y * 3.1)).g, h = nz(vL.xy * 1.3 + vL.z * .9).r, k = smoothstep(.66 - .24 * vD, .73 - .24 * vD, g) * min(1., vD * 1.3); s.alb = mix(s.alb, vec3(.17, .165, .16), k * .8); s.rough = mix(s.rough, .55, max(k, vD * .5)); s.alb *= 1. - .45 * vD * smoothstep(.45, .8, h); }
    }
#else
    s.rough = .5; s.spec = .035;
#endif
  } else if (k == 2) { s.rough = .32; s.spec = .04; } else if (k == 3) { s.rough = .22; s.spec = .5; s.metal = .85; } else if (k == 10) { s.wrap = .45; s.rough = .7; float b = max(0., -dot(s.N, uSun)); s.alb *= 1. + .25 * b; }
#ifdef VEH
  else if (k >= 4 && k <= 6 || k == 8 || k == 9) { int f = int(vX.x + .5); bool head = (f & 1) > 0, brk = (f & 2) > 0, rev = (f & 16) > 0; float bl = step(.5, fract(uT * 1.6)); s.rough = .12; s.spec = .06; if (k == 4) em = vec3(1., .95, .85) * (head ? 3.4 : .10); else if (k == 5) em = vec3(1., .015, .012) * (brk ? 1.75 : head ? .6 : .04); else if (k == 6) { float l = vL.z < 0. ? float((f >> 2) & 1) : float((f >> 3) & 1); em = vec3(1., .42, .02) * (l * bl * 3. + .06); } else { float a = fract(uT * 2.2); bool on = (f & 32) > 0; em = vC * (on ? (k == 8 ? step(a, .5) : step(.5, a)) * 7. : .25); } }
#endif
  else if (k == 7) { em = vC * glow * (vX.z > .5 ? 0. : 1.); s.rough = .4; }
#ifdef VEH
  if (vW > .5) { vec2 wq = vec2(vL.x + vL.y * .43, vL.z + vL.y * .61); float r = nz(wq * .23).r, r2 = nz(wq * .71 + 3.1).g; s.alb = mix(vec3(.016, .015, .015), vec3(.070, .036, .020), smoothstep(.52, .90, r * .7 + r2 * .4)); s.alb = mix(s.alb, vec3(.10, .10, .102), smoothstep(.70, .95, r2) * .6); s.rough = .92; s.spec = .02; s.metal = 0.; em = vW > 1.5 ? vec3(1., .17, .015) * 1.1 * smoothstep(.70, .90, nz(wq * .31 + vec2(uT * .02, -uT * .015)).b * .6 + r2 * .5) : vec3(0.); }
#endif
  float v = max(vis(vP + s.N * .7), .08), sh = k == 10 ? min(shS(vP, s.N * 4.), shD(vP, s.N * 3.)) : sun2(vP, s.N); o = vec4(fog(shade(s, vP, v, sh) + em, vP), 1.); }`;
export const glassF = COMMON + LIGHT + /* glsl */`
in vec3 vP, vN, vC, vL, vLN; in vec2 vA; flat in vec4 vI, vX; flat in int vK; layout(location = 0) out vec4 o;
void main() { vec3 N = normalize(vN), V = normalize(uEye - vP); if (dot(N, V) < 0.) N = -N; float nv = max(dot(N, V), 0.), f = .05 + .95 * pow(1. - nv, 5.); float v = max(vis(vP + N * .7), .1), sh = sun2(vP, N); vec3 R = reflect(-V, N), c = envCol(R, vP, .02) * f * clamp(v * 1.2, 0., 1.); vec3 H = normalize(V + uSun); c += uSunC * sh * pow(max(dot(N, H), 0.), 900.) * 6. * (.3 + f); float a = .34; c += vec3(.015, .03, .035) * a * (ambient(N, v) + uSunC * sh * .2); vec3 g = fog(c, vP); a = clamp(a + f * .6, 0., .95); o = vec4(mix(c, g, .8), a); }`;
export const wallV = COMMON + /* glsl */`
in vec4 aP; in vec2 aN; in vec2 aA; in vec4 aC; in vec4 aE; uniform mat4 viewProj, modelMatrix;
#ifndef DEPTH
out vec3 vP; flat out vec3 vN; out vec3 vC; out vec2 vE; flat out vec4 vF; flat out ivec3 vK;
#endif
void main() { vec3 P = (modelMatrix * vec4(aP.xyz, 1.)).xyz; gl_Position = viewProj * vec4(P, 1.);
#ifndef DEPTH
  vP = P; vN = octN(aN); vC = lin(aC.rgb); vE = aE.xy * .01; vF = vec4(aE.zw * .01, floor(aP.w * 65535. + .5), 0.); int s = int(aC.w * 255. + .5); vK = ivec3(s & 15, s >> 4, int(aA.y * 255. + .5));
#endif
}`;
export const wallF = COMMON + LIGHT + PATTERN + /* glsl */`
in vec3 vP; flat in vec3 vN; in vec3 vC; in vec2 vE; flat in vec4 vF; flat in ivec3 vK; uniform vec3 uTrim[16]; layout(location = 0) out vec4 o;
float h1(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5453); }
// a lit or unlit room behind a pane: box of depth D, eye ray in wall space
vec3 room(vec2 q0, vec2 sz, vec3 r, float id, float lit, float D) { vec2 q = clamp(q0, vec2(.01), sz - .01); vec3 d = r; d.z = min(d.z, -.05); vec3 t = vec3((d.x > 0. ? sz.x - q.x : -q.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), (d.y > 0. ? sz.y - q.y : -q.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), -D / d.z); float k = clamp(min(t.x, min(t.y, t.z)), 0., 40.); vec3 h = vec3(q, 0.) + d * k; vec3 wc = mix(vec3(.62, .42, .28), mix(vec3(.30, .48, .58), vec3(.66, .58, .40), h1(vec2(id, 3.))), h1(vec2(id, 1.))); vec3 c = t.z <= min(t.x, t.y) ? wc : t.y <= t.x ? (d.y > 0. ? vec3(.72) : vec3(.30, .20, .13)) : wc * .8; if (t.z <= min(t.x, t.y)) { float f = h1(vec2(id, 7.)); vec2 e = (h.xy - sz * vec2(.2 + .6 * f, .62)) / vec2(.34, .22); if (max(abs(e.x), abs(e.y)) < 1.) c = mix(vec3(.8, .3, .2), vec3(.2, .5, .7), h1(vec2(id, 9.))); if (h.y < sz.y * .36 && abs(h.x - sz.x * (1. - f)) < sz.x * .24) c = wc * vec3(.35, .3, .4); } float depth = exp(-k * .30); return c * (lit * vec3(1., .76, .46) * (1.25 * depth + .22) + (1. - lit) * depth * .16); }
void main() {
  vec3 N = vN; vec2 cell = floor(vE), f = vE - cell, sz = vF.xy, p = f * sz; vec2 u = triUV(vP, N); float px = max(fwidth(vE.x) * sz.x, fwidth(vE.y) * sz.y); float seed = vF.z, id = h1(cell + seed * .37); int st = vK.x; vec3 trim = uTrim[vK.z], base = vC; vec4 n = nz(u * .09); base *= 1. + (n.r - .5) * .12; if (vK.y == 1) base = brick(base, u, px); else if (vK.y == 2) base = siding(base, u, px); else if (vK.y == 3) base = panel(base, u, px); else base *= 1. + (nz(u * .8).g - .5) * .07;
  // each style is a rectangle (or arch) with a frame; r = distance to the opening, negative inside
  vec2 c = sz * .5, hs = vec2(0.); float arch = 0., frame = .10, mull = 0., sill = 0.; bool glass = true; float shop = 0.;
  if (st == 0) { hs = vec2(min(.62, sz.x * .30), min(.92, sz.y * .32)); c.y += .08; mull = 1.; sill = 1.; } else if (st == 1) { hs = vec2(min(.52, sz.x * .36), min(.95, sz.y * .33)); c.y += .05; mull = 2.; sill = 1.; } else if (st == 2) { hs = vec2(min(.60, sz.x * .30), min(1.02, sz.y * .34)); arch = 1.; mull = 1.; sill = 1.; } else if (st == 3) { hs = sz * .5 - vec2(.05, .16); frame = .05; mull = 3.; } else if (st == 4) { hs = vec2(sz.x * .5 - .10, sz.y * .5 - .10); frame = .09; shop = 1.; } else if (st == 5) { hs = vec2(sz.x * .5 - .02, min(.85, sz.y * .30)); frame = .06; mull = 3.; } else if (st == 6) { hs = vec2(min(.50, sz.x * .28), .68); c.y = 1.62; mull = 2.; sill = 1.; } else if (st == 7) { hs = vec2(sz.x * .5 - .22, sz.y * .5 - .12); c.y = sz.y * .5 - .12; glass = false; } else if (st == 9) { hs = vec2(min(.95, sz.x * .4), min(1.25, sz.y * .42)); c.y = hs.y; mull = 1.; } else hs = vec2(-9.);
  vec2 q = p - c; float r = max(abs(q.x) - hs.x, abs(q.y) - hs.y); if (arch > .5) { float ty = hs.y - hs.x; if (q.y > ty) r = length(vec2(q.x, q.y - ty)) - hs.x; } float aa = px * .75 + .003;
  vec3 V = normalize(uEye - vP); float v = max(vis(vP + N * 2.), .08), sh = min(shS(vP, N), shD(vP, N)); Surf s; s.N = N; s.alb = base; s.ao = 1.; s.rough = .9; s.spec = .02; s.metal = 0.; s.wrap = 0.; vec3 em = vec3(0.); s.ao = mix(.72, 1., smoothstep(0., 1.6, vP.y));
  float inF = 1. - smoothstep(-aa, aa, r - frame), inW = 1. - smoothstep(-aa, aa, r); if (sill > .5) { float sl = max(abs(q.x) - hs.x - .17, abs(q.y + hs.y + frame + .05) - .06); inF = max(inF, 1. - smoothstep(-aa, aa, sl)); s.alb *= 1. - .30 * (1. - smoothstep(0., .22, -q.y - hs.y - frame - .10)) * step(q.y, -hs.y - frame) * step(abs(q.x), hs.x + .2) * clamp(1. - px * 3., 0., 1.); }
  if (st == 6 && vF.x > 2.2) { float shx = abs(q.x) - hs.x - frame - .21; float sr = max(abs(shx) - .19, abs(q.y) - hs.y); float k = 1. - smoothstep(-aa, aa, sr); s.alb = mix(s.alb, uTrim[(vK.z * 5 + int(seed)) % 16] * (.78 + .22 * step(.4, fract(q.y / .11))), k); }
  s.alb = mix(s.alb, trim, inF);
  if (inW > .001) {
    vec3 win; if (glass) {
      float m = 0.; vec2 g = vec2(.028); if (mull > 2.5) { float w = st == 3 ? sz.x * .5 : 1.3; vec2 z = vec2(abs(fract(q.x / w + .5) - .5) * w, abs(q.y)); m = 1. - smoothstep(.022 - aa, .022 + aa, min(z.x, 9.)); } else if (mull > .5) { m = 1. - smoothstep(-aa, aa, min(abs(q.x) - .026, abs(q.y - (mull > 1.5 ? 0. : hs.y * .3)) - .026)); } else if (shop > .5) { float w = hs.x > 1.7 ? hs.x * 2. / 3. : hs.x; m = 1. - smoothstep(-aa, aa, min(abs(abs(q.x) - w * (hs.x > 1.7 ? .5 : 9.)) - .035, abs(q.y - hs.y * .62) - .03)); }
      vec3 T = normalize(vec3(N.z, 0., -N.x)); vec3 rv = -V; vec3 lr = vec3(dot(rv, T) , rv.y, dot(rv, N)); vec2 o2 = q + hs; bool flipx = false; float lit = shop > .5 ? step(uNight * .0 + .001, uNight) * .95 + .0 : step(1. - .62 * uNight, id); float D = shop > .5 ? 4.2 : 3.0; vec3 in3; float curt = 0.; in3 = room(vec2(o2.x, o2.y), hs * 2., lr, id * 97. + seed, lit, D);
      if (shop > .5) { in3 = in3 * mix(1., .62, uNight) + vec3(.07, .06, .05); float z = -1.1 / min(lr.z, -.05); vec2 h = o2 + lr.xy * z; vec2 gc = floor(vec2(h.x / .55, 0.)); float hh = .35 + .75 * h1(gc + seed); if (h.y < hh && h.y > 0. && abs(fract(h.x / .55) - .5) < .36) in3 = mix(vec3(.9, .35, .25), mix(vec3(.2, .6, .75), vec3(.95, .75, .2), h1(gc + 3.)), h1(gc + seed + 5.)) * (.24 + .55 * lit * vec3(1., .80, .55)) * (.6 + .5 * h.y); }
      else { float cd = h1(cell + seed + 4.); float cw = hs.x * (.18 + .55 * cd * cd); if (cd > .35 && st != 3 && st != 5) curt = step(hs.x - cw, abs(q.x)); else if (cd < .16) curt = step(hs.y * (.1 + cd * 3.), q.y); if (curt > .5) { vec3 cc = mix(vec3(.85, .82, .74), mix(vec3(.75, .32, .28), vec3(.30, .45, .62), id), step(.6, cd)); in3 = cc * (.10 + .10 * sin(q.x * 60.) * clamp(1. - px * 12., 0., 1.) * .5 + ambient(N, v) * .35 + uSunC * sh * max(dot(N, uSun), 0.) * .25 + lit * vec3(1., .72, .42) * .8); } }
      vec3 R = reflect(-V, N); float fr = .055 + .945 * pow(1. - max(dot(N, V), 0.), 5.); vec3 e = envCol(R, vP, st == 3 ? .02 : .06); if (st == 3) fr = max(fr, .30); win = in3 * (1. - fr) + e * fr * clamp(v * 1.3, 0., 1.); vec3 H = normalize(V + uSun); win += uSunC * sh * pow(max(dot(N, H), 0.), 400.) * 1.3; float dep = clamp((hs.y - q.y) / .14, 0., 1.); win *= mix(.55, 1., dep); Surf ms = s; ms.alb = trim * .92; win = mix(win, shade(ms, vP, v, sh), m * inW);
    } else { float b = fract(q.y / .42); s.alb = mix(vec3(.80, .79, .75), trim, step(.55, h1(vec2(seed, 2.)))) * (1. - .28 * smoothstep(.10, 0., min(b, 1. - b)) * clamp(1. - px * 5., 0., 1.)); if (q.y > hs.y * .45 && abs(fract(q.x / .62) - .5) < .40 && b > .15 && b < .85) { s.alb = vec3(.06, .09, .11); s.spec = .06; s.rough = .1; } win = shade(s, vP, v, sh); }
    vec3 wl = shade(s, vP, v, sh); o = vec4(fog(mix(wl, win, inW), vP), 1.); return; }
  o = vec4(fog(shade(s, vP, v, sh) + em, vP), 1.); }`;
export const groundV = COMMON + /* glsl */`
in vec4 aP; in vec2 aN; in vec2 aA; in vec4 aC; in vec4 aE; uniform mat4 viewProj, modelMatrix; out vec3 vP, vN, vC; out vec4 vE; out float vS; flat out int vK;
void main() { vec3 P = (modelMatrix * vec4(aP.xyz, 1.)).xyz; vP = P; vN = octN(aN); vC = lin(aC.rgb); vE = aE; vS = aP.w; vK = int(aC.w * 255. + .5); gl_Position = viewProj * vec4(P, 1.); }`;
export const groundF = COMMON + LIGHT + PATTERN + /* glsl */`
in vec3 vP, vN, vC; in vec4 vE; in float vS; flat in int vK; layout(location = 0) out vec4 o;
float ln(float d, float w, float p) { return 1. - smoothstep(w - p, w + p, abs(d)); }
void main() {
  Surf s; s.N = normalize(vN); s.alb = vC; s.rough = .92; s.spec = .02; s.metal = 0.; s.wrap = 0.; vec2 u = vP.xz; float px = fw(u) * .7 + .002, k1 = clamp(1. - px * 6., 0., 1.); vec4 a = nz(u * .013), b = nz(u * .087), c = nz(u * .61); vec2 guv = (u - uWorld.xy) / uWorld.zw; float gao = texture(uGAO, guv).r; if (guv.x < 0. || guv.y < 0. || guv.x > 1. || guv.y > 1.) gao = 1.; s.ao = 1.;
  if (vK == 0) {
    s.alb = vec3(.085, .088, .100) * (.86 + .22 * a.r + .16 * (b.g - .5) + .22 * (c.b - .5) * k1); s.rough = .78; s.spec = .03; float L = vE.z * .1; if (L > 1.) { float x = vE.x * .01, y = vE.y * .01, z = L - y; int fl = int(vE.w + .5); float w1 = 0., e = min(y, z); float wear = .78 + .30 * (b.r - .3); float tr = exp(-pow((abs(abs(abs(x) - 1.95) - .78)) / .30, 2.)); s.alb *= 1. - .10 * tr;
      if (e > 5.2) { float dash = step(fract(y / 4.4), .52); if (e < 16.) dash = 1.; vec2 qk = u - vec2(241.9, 166.); float ka = degrees(atan(qk.y, qk.x + .001)) - 45., kw = dot(qk, qk) < 2025. && abs(ka) < 30. ? pow(cos(radians(ka * 3.)), 2.) : 0.; s.alb = mix(s.alb, vec3(.95, .70, .16), ln(x - 3.3 * kw, .065, px) * dash * wear); if ((fl & 16) > 0 && e > 9. && kw < .22) { s.alb = mix(s.alb, vec3(.80), ln(abs(x) - 4.02, .05, px) * wear * .85); float t = abs(fract((y - 9.) / 6.0 + .5) - .5) * 6.0; s.alb = mix(s.alb, vec3(.80), ln(t, .05, px) * step(4.02, abs(x)) * step(abs(x), 6.0) * wear * .85); } else s.alb = mix(s.alb, vec3(.80), ln(abs(x) - 5.75, .05, px) * wear * .7); }
      bool za = (fl & 1) > 0, zb = (fl & 2) > 0; float zz = 9.; if (za && y < 6.) zz = y; if (zb && z < 6.) zz = z; if (zz < 9.) { float bar = ln(fract(x / 1.0 + .5) - .5, .25, px); s.alb = mix(s.alb, vec3(.92, .92, .90), bar * smoothstep(.6 - px, .6 + px, zz) * (1. - smoothstep(3.8 - px, 3.8 + px, zz)) * step(abs(x), 5.9) * wear); bool mine = (za && y < 6.) ? x < -.12 : x > .12; if (mine) s.alb = mix(s.alb, vec3(.90), ln(zz - 4.78, .20, px) * step(abs(x), 5.9) * wear); } }
    { vec2 q = u / 23., id = floor(q), f = (fract(q) - .5) * 23. + (nz(id * .173).rg - .5) * 12.; float r = length(f); if (r < .42) s.alb = mix(s.alb, vec3(.05) + .05 * step(.5, fract(f.x * 7.)) * step(.5, fract(f.y * 7.)) * k1, 1. - smoothstep(.40 - px, .40 + px, r)); }
  } else if (vK == 1 || vK == 7) { vec2 q = u / 1.3, f = fract(q); float j = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) * 1.3; s.alb *= .93 + .16 * (nz(floor(q) * .131).r - .4) * k1 + .10 * (b.r - .5); s.alb *= 1. - .28 * k1 * (1. - smoothstep(.012, .03 + px, j)); }
  else if (vK == 2) { s.alb *= .94 + .1 * b.r; } else if (vK == 5 || vK == 13) { float g = vK == 5 ? .62 : .30; vec2 q = vK == 5 ? vec2(u.x + u.y, u.x - u.y) * .7071 / g : vec2(u.x / g + .5 * mod(floor(u.y / g), 2.), u.y / g), f = fract(q); float j = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) * g; float t = nz(floor(q) * .117).g; s.alb *= .90 + .28 * (t - .35) * k1; s.alb *= 1. - .30 * k1 * (1. - smoothstep(.01, .025 + px, j)); s.rough = .7; s.spec = .03; }
  else if (vK == 3 || vK == 12) { float sd = vK == 12 ? smoothstep(.42, .58, vS + (b.r - .5) * .5 + (c.g - .5) * .16) : 0.; vec3 g = mix(vec3(.13, .33, .055), vec3(.30, .50, .075), clamp(a.r * 1.1 + (b.g - .5) * .8, 0., 1.)); if (vK == 3) g *= vC / vec3(.147, .392, .064) * .55 + .45; g *= 1. + (c.r - .5) * .55 * k1 + (nz(u * 2.3).g - .5) * .5 * clamp(1. - px * 14., 0., 1.); g = mix(g, vec3(.42, .46, .10), smoothstep(.66, .86, b.b) * .35); vec3 q = vec3(.90, .72, .43) * (.90 + .16 * b.g + .14 * (c.b - .5) * k1); float rp = sin((u.x * .35 + u.y) * 7. + b.r * 9.); q *= 1. + .05 * rp * k1; float wet = 1. - smoothstep(-.95, -.35, vP.y); q *= mix(1., .58, wet * step(vP.y, 0.)); s.alb = mix(g, q, sd); s.wrap = .15 * (1. - sd); s.rough = mix(.95, mix(.9, .35, wet), sd); }
  else if (vK == 4) { s.alb = vec3(.90, .72, .43) * (.90 + .16 * b.g + .2 * (c.b - .5) * k1); s.alb *= 1. + .06 * sin(u.x * 9. + b.r * 12.) * k1; } else if (vK == 6) { s.alb *= .90 + .22 * (b.r - .3) + .24 * (c.g - .5) * k1; } else if (vK == 8) { float y = u.x > 24. && u.y > 205. ? u.y : u.x * .8 + u.y * .6; float pl = y / .24, f = fract(pl); s.alb *= .84 + .34 * nz(vec2(floor(pl) * .173, u.x * .03)).r; s.alb *= 1. - .55 * k1 * (1. - smoothstep(.02, .07 + px * 3., min(f, 1. - f))); s.rough = .75; } else if (vK == 9) { s.alb *= .86 + .3 * b.r + .3 * (c.r - .5) * k1; } else if (vK == 10) { s.alb *= .95 + .1 * b.g; s.rough = .7; }
  else if (vK == 11) { float w = sin(u.x * 3.1 + uT * 1.3 + b.r * 6.) * sin(u.y * 2.7 - uT * 1.1); vec2 q = fract(u / .5 + w * .02); float j = min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)); s.alb = mix(vec3(.05, .50, .66), vec3(.20, .78, .88), .5 + .3 * w) * (1. - .22 * (1. - smoothstep(.02, .07, j)) * k1); s.N = normalize(vec3(w * .05, 1., cos(u.x * 2.3 - uT) * .04)); s.rough = .05; s.spec = .04; } else if (vK == 14) { s.alb = vec3(.88) * (.85 + .2 * b.r); }
  if (uWet > .01 && vK != 11) { bool grass = vK == 3 || vK == 12 || vK == 4 || vK == 6 || vK == 9; float w = uWet * (grass ? .30 : 1.), p2 = grass ? 0. : smoothstep(.47, .60, a.b * .55 + b.g * .45) * uWet; s.alb *= 1. - (.30 + .16 * p2) * w; s.rough = mix(s.rough, mix(.40, .05, p2), w); s.spec = mix(s.spec, .035, w); if (p2 > .02 && px < .05) { vec2 q = u * 1.7, id = floor(q), f = fract(q) - .5; float h = nz(id * .137).r, t2 = fract(uT * .9 + h * 7.), l = length(f + (vec2(h, nz(id * .211).g) - .5) * .5), rr = (l - t2 * .42) * 26.; s.N = normalize(s.N + vec3(f.x, 0., f.y) * exp(-rr * rr) * (1. - t2) * 1.6 * p2 * uWet); } }
  float sh = min(shS(vP, s.N), shD(vP, s.N)); float v = .20 + .80 * gao; o = vec4(fog(shade(s, vP, v, sh), vP), 1.); }`;
export const waterV = COMMON + /* glsl */`
in vec3 position; uniform mat4 viewProj; uniform float uPond; out vec3 vP; void main() { vec3 P = position; if (uPond < .5) P.xz += floor(uEye.xz / 8.) * 8.; vP = P; gl_Position = viewProj * vec4(P, 1.); }`;
export const waterF = COMMON + LIGHT + /* glsl */`
in vec3 vP; uniform float uPond; uniform sampler2D uDepth; uniform vec4 uRing[8]; layout(location = 0) out vec4 o;
void main() { vec2 u = vP.xz; float r = length(vP - uEye); float t = uT; float sc = uPond > .5 ? 1.7 : 1.; vec3 a = nz(u * .021 * sc + vec2(t * .010, t * .006)).rgb, b = nz(u * .057 * sc - vec2(t * .013, -t * .009)).gbr, c = nz(u * .19 * sc + vec2(-t * .03, t * .02)).brg; float k = 1. / (1. + r * .012); vec2 g = (a.xy - .5) * 1.0 + (b.xy - .5) * .8 * k + (c.xy - .5) * .8 * k * k; if (uPond > .5) g *= .55; float ring = 0.; for (int i = 0; i < 8; i++) { vec4 q = uRing[i]; if (q.w <= 0.) continue; vec2 d = u - q.xy; float l = length(d), e = t - q.z; if (e > 4. || e < 0.) continue; float w = l - e * 2.6; float f = exp(-w * w * 2.2) * (1. - e / 4.) * q.w; ring += f; g += normalize(d + 1e-4) * cos(w * 6.) * f * .8; }
  vec3 N = normalize(vec3(-g.x * .42, 1., -g.y * .42)), V = normalize(uEye - vP); vec2 guv = (u - uWorld.xy) / uWorld.zw; float dep = 6.; if (guv.x > 0. && guv.y > 0. && guv.x < 1. && guv.y < 1.) dep = texture(uDepth, guv).r * 5.; vec3 deep = uPond > .5 ? vec3(.03, .20, .22) : vec3(.005, .13, .24), sha = uPond > .5 ? vec3(.10, .38, .34) : vec3(.05, .48, .52); vec3 col = mix(sha, deep, 1. - exp(-dep * (uPond > .5 ? .9 : .62))); float sh = shS(vP + vec3(0., .1, 0.), vec3(0., 1., 0.)); vec3 E = uSunC * max(uSun.y, 0.) * (.35 + .65 * sh) * .8 + ambient(vec3(0., 1., 0.), 1.) * .8; vec3 c3 = col * E; float f = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.); vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 sk = skyCol(R); c3 = mix(c3, sk, f * .85); vec3 H = normalize(V + uSun); c3 += uSunC * sh * pow(max(dot(N, H), 0.), 420.) * 5.; c3 += lampL(vP, N) * .05;
  float fo = 0.; if (dep < 1.2) { float w = dep - .10 - .10 * sin(t * .9 + a.x * 14.); fo = (1. - smoothstep(.0, .22, abs(w))) * (.45 + .55 * step(.45, c.x)) + .5 * (1. - smoothstep(.0, .10, dep)); } fo = clamp(fo + ring * .35, 0., 1.) * (uPond > .5 ? .35 : .9); c3 = mix(c3, vec3(.92, .96, .97) * E, fo); float al = clamp(.55 + dep * .55 + f + fo, 0., 1.); if (uEye.y < vP.y - .02) { float w = pow(max(-V.y, 0.), 3.), q = smoothstep(.52, .72, b.x * .6 + c.y * .5); c3 = mix(vec3(.02, .26, .34), vec3(.42, .86, .90), clamp(w * 1.1 + q * .35 + ring * .3, 0., 1.)) * (E * .9 + .05); al = 1.; } o = vec4(fog(c3, vP), al); }`;
export const skyV = /* glsl */`precision highp float; in vec3 position; uniform mat4 uInv; out vec3 vD; void main() { vec4 a = uInv * vec4(position.xy, 1., 1.); vD = a.xyz / a.w; gl_Position = vec4(position.xy, 1., 1.); }`;
export const skyF = COMMON + /* glsl */`
in vec3 vD; uniform sampler2D uNoise; uniform vec3 uMoon; uniform vec3 uCloud; uniform float uCl; uniform float uCube; uniform vec3 uFogG; layout(location = 0) out vec4 o;
float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() { vec3 d = normalize(vD - uEye); float y = d.y; vec3 c = mix(uSkyH, uSkyT, 1. - exp(-max(y, 0.) * 3.2)); float s = max(dot(d, uSun), 0.); c += uSunC * (.09 * pow(s, 8.) + .22 * pow(s, 64.)) * (1. - uNight); if (y < 0.) c = mix(c, uFogC, smoothstep(0., -.06, y));
  if (uNight > .02 && y > 0.) { vec3 q = d * 190.; vec3 g = floor(q); float r = h(g); vec3 f = fract(q) - .5; float st = step(.9965, r) * smoothstep(.42, .0, length(f)) * (.5 + .5 * sin(uT * 3. + r * 900.)); c += st * uNight * vec3(.9, .95, 1.) * 1.6 * smoothstep(0., .15, y); float m = dot(d, uMoon); c += vec3(.95, .93, .82) * smoothstep(.99925, .9994, m) * uNight * (1.5 - .5 * texture(uNoise, d.xz * 9.).r) + vec3(.35, .42, .6) * pow(max(m, 0.), 220.) * uNight * .5; }
  float sun = smoothstep(.99965, .99985, dot(d, uSun)); c += uSunC * sun * 9. * (1. - uNight) * step(0., y + .01);
  if (y > .015) { vec2 p = d.xz / (y + .12) * .055 + vec2(uT * .00045, uT * .0002); float n = texture(uNoise, p).r * .55 + texture(uNoise, p * 2.7 + .3).g * .28 + texture(uNoise, p * 6.9 + .7).b * .17; float a = smoothstep(uCl, uCl + .17, n) * smoothstep(.015, .16, y); float l = texture(uNoise, p + uSun.xz * .012).r * .6 + texture(uNoise, p * 2.7 + .3 + uSun.xz * .02).g * .4; float br = clamp(.72 + (n - l) * 2.2, .35, 1.15); c = mix(c, uCloud * br + uSunC * .10 * pow(s, 12.), a * .88); }
  o = vec4(c, 1.); }`;
/* one row per person: 0-38 bones, 39-44 colours (alpha: eyes open, brow, mouth curve, mouth open, eye type, gaze x), 45 pattern, eye style, eye colour, old
   46 belly, bust, hips, waist; 47 chest, arms, legs, head; 48 jaw, gaze y, tears, worn; 49 flags */
const PEOPLE = /* glsl */`uniform highp sampler2D uBone; const float HS = 1.18;`;
export const peopleV = COMMON + PEOPLE + /* glsl */`
in vec4 aP; in vec2 aN; in vec2 aA; in vec4 aB; in vec4 aW; in float iR; uniform vec3 uMn, uEx; uniform float uRobe; uniform mat4 viewProj;
#ifndef DEPTH
out vec3 vP, vN, vB; out float vA; flat out int vK, vR;
#endif
vec4 T(int x) { return texelFetch(uBone, ivec2(x, int(iR)), 0); }
const vec3 SH = vec3(0., 1.395, .165), EL = vec3(-.01, 1.197, .363), WR = vec3(.03, 1.027, .533), HP = vec3(0., .915, .088), KN = vec3(.018, .495, .098), AN = vec3(-.012, .085, .104), NK = vec3(0., 1.46, 0.);
vec3 onto(vec3 q, vec3 a, vec3 b) { vec3 d = b - a; return a + d * clamp(dot(q - a, d) / dot(d, d), 0., 1.); }
vec4 m0, m1, m2; float wa, wl, wh, wt; bool robe;
vec3 morph(vec3 p) {
  float y = p.y, kc = smoothstep(1.05, 1.27, y), kh = 1. - smoothstep(.90, 1.06, y), s = m0.w * (1. - kc - kh) + m1.x * kc + m0.z * kh; s = mix(s, 1. + (m1.x - 1.) * .35, smoothstep(1.40, 1.47, y)); vec3 t = vec3(p.x * s, y, p.z * s);
  t.x += m0.x * exp(-pow((y - 1.075) / .135, 2.)) * smoothstep(-.03, .11, p.x) * (1. - .5 * smoothstep(.05, .20, abs(p.z))); t.x += m0.y * exp(-pow((y - 1.285) / .058, 2.)) * exp(-pow((abs(p.z) - .066) / .055, 2.)) * smoothstep(.03, .09, p.x);
  vec3 q = vec3(p.xy, abs(p.z)); float sg = p.z < 0. ? -1. : 1.; vec3 c = dot(q - EL, WR - EL) > 0. ? onto(q, EL, WR) : onto(q, SH, EL), a = c + (q - c) * mix(m1.y, 1. + (m1.y - 1.) * .3, smoothstep(-.01, .05, dot(q - WR, normalize(WR - EL)))); a.z *= sg;
  vec3 l; if (robe && y < 1.06) l = t; else { c = q.y > KN.y ? onto(q, HP, KN) : onto(q, KN, AN); l = c + (q - c) * mix(1. + (m1.z - 1.) * .35, m1.z, smoothstep(.06, .30, q.y)); l.y = q.y; l.z = max(l.z, .003) * sg; }
  vec3 h = NK + (p - NK) * m1.w; h.z *= 1. + m2.x * (1. - smoothstep(1.50, 1.68, y)); h.x += m2.x * .05 * (1. - smoothstep(1.50, 1.62, y)) * smoothstep(0., .08, p.x); return t * wt + a * wa + l * wl + h * wh;
}
void main() { vec3 p = uMn + aP.xyz * uEx, n = octN(aN); int g = int(aA.y * 255. + .5);
#ifdef ANIMAL
  vec3 p1 = p; wh = 0.; float W = 0.; for (int i = 0; i < 4; i++) W += aW[i];
#else
  m0 = T(46); m1 = T(47); m2 = T(48); robe = uRobe > .5 && (uRobe < 1.5 ? (g == 1 || g == 5) : g == 2); wa = wl = wh = 0.; float W = 0.; for (int i = 0; i < 4; i++) { float w = aW[i]; if (w <= 0.) continue; W += w; int b = int(aB[i] * 255. + .5); if (b == 2) wh += w; else if (b > 2 && b < 7) wa += w; else if (b > 6) wl += w; } wa /= W; wl /= W; wh /= W; wt = 1. - wa - wl - wh;
  vec3 p1 = morph(p);
#ifndef DEPTH
  { vec3 a = normalize(abs(n.y) < .9 ? cross(n, vec3(0., 1., 0.)) : cross(n, vec3(1., 0., 0.))), b = cross(n, a); vec3 u = morph(p + a * .004) - p1, v = morph(p + b * .004) - p1, m = cross(u, v); if (dot(m, m) > 1e-14) n = normalize(m); }
#endif
#endif
  vec4 q = vec4(p1, 1.); vec3 P = vec3(0.), N = vec3(0.); for (int i = 0; i < 4; i++) { float w = aW[i]; if (w <= 0.) continue; int b = int(aB[i] * 255. + .5) * 3; vec4 r0 = T(b), r1 = T(b + 1), r2 = T(b + 2); P += w * vec3(dot(r0, q), dot(r1, q), dot(r2, q)); N += w * vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); } P /= W;
#ifdef INK
  float d = distance(uEye, P); P += normalize(N) * clamp(d * .0017, .0045, .022) * (g == 0 && wh > .5 && p.x > .06 && p.y > 1.5 ? .45 : 1.);
#endif
  gl_Position = viewProj * vec4(P, 1.);
#ifndef DEPTH
  vP = P; vN = normalize(N); vA = aA.x; vK = g; vR = int(iR); vB = p;
#endif
}`;
export const inkF = COMMON + PEOPLE + LIGHT + /* glsl */`
in vec3 vP, vN, vB; in float vA; flat in int vK, vR; layout(location = 0) out vec4 o;
void main() { vec3 c = vK < 6 ? texelFetch(uBone, ivec2(39 + vK, vR), 0).rgb : vK == 6 ? vec3(.5) : vK >= 8 ? vec3(.6, .4, .1) : vec3(.02); o = vec4(fog(c * .10 * (ambient(vec3(0., 1., 0.), 1.) + uSunC * .12), vP), 1.); }`;
export const peopleF = COMMON + PEOPLE + LIGHT + /* glsl */`
in vec3 vP, vN, vB; in float vA; flat in int vK, vR; layout(location = 0) out vec4 o;
vec4 T(int x) { return texelFetch(uBone, ivec2(x, vR), 0); }
float nz2(vec2 p) { return texture(uNoise, p).r; }
float ed(float d, float a) { return clamp(.5 - d / a, 0., 1.); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
const vec3 IRIS[9] = vec3[9](vec3(.02, .20, .55), vec3(.30, .13, .03), vec3(.04, .38, .16), vec3(.45, .28, .02), vec3(.02, .36, .50), vec3(.42, .05, .06), vec3(.30, .08, .55), vec3(.10, .12, .16), vec3(.70, .12, .38));
/** a drawn face: b is the place on the head at rest */
void face(inout vec3 c, inout float lit, vec3 b, vec3 hair) {
  vec2 p = vec2(b.z / HS, 1.485 + (b.y - 1.485) / HS); float px = max(length(dFdx(p)), length(dFdy(p))) * 1.1 + 1e-5; if (p.y > 1.71 || p.y < 1.525) return; vec4 A = T(45), D = T(48); float open = T(39).a, brow = T(40).a, curve = T(41).a, mo = T(42).a, gx = T(44).a, gy = D.y, tear = D.z; int type = int(T(43).a + .5), sty = int(A.y + .5); bool old = A.w > .5; vec3 iris = IRIS[int(A.z + .5) % 9], ink = vec3(.030, .018, .020), skin = c;
  float s = p.x < 0. ? -1. : 1., w = sty == 0 ? .0262 : sty == 3 ? .0205 : .0242, ht = sty == 0 ? .0340 : sty == 1 ? .0262 : sty == 2 ? .0205 : .0175, hb = sty == 0 ? .0275 : sty == 1 ? .0225 : .0185; float ex = sty == 0 ? .0425 : .0410, ey = 1.6200; vec2 e = vec2(abs(p.x) - ex, p.y - ey); if (sty == 2) e.y -= e.x * .22; if (sty == 3) e.y += abs(e.x) * .18;
  // cheeks
  float bl = sty == 0 ? .34 : .14; if (type == 1 || type == 5) bl = .62; if (type == 7 || tear > .1) bl = .5; { vec2 q = (vec2(abs(p.x), p.y) - vec2(.066, 1.5865)) / vec2(.020, .011); float r = dot(q, q); c = mix(c, c * vec3(1.05, .52, .50), bl * smoothstep(1.2, .1, r)); }
  float o1 = clamp(open, .04, 1.4); if (type == 8) { w *= 1.12; ht *= 1.18; hb *= 1.15; o1 = 1.; } bool shut = type == 1 || type == 2 || type == 3 || type == 4 || type == 7 || type == 5 || type == 6;
  if (!shut) {
    vec2 h = vec2(w, (e.y > 0. ? ht : hb) * o1); vec2 k = e / h; float r = pow(pow(abs(k.x), 2.5) + pow(abs(k.y), 2.5), .4), a = px / min(h.x, h.y); float in0 = ed(r - 1., a);
    vec3 eye = vec3(.93, .94, .97); eye *= 1. - .30 * smoothstep(.25, .95, k.y); vec2 q = vec2(p.x - s * ex - gx * .0075, e.y - gy * .008 + (sty == 2 ? .001 : 0.)); vec2 ir = vec2(w * .68, min(ht, hb) * .98) * (type == 8 ? .42 : 1.); float R = length(q / ir), ai = px / ir.x; float t = clamp(q.y / ir.y * .5 + .5, 0., 1.); vec3 ic = mix(iris * 2.6 + .06, iris * .42, smoothstep(.15, .85, t)); ic = mix(ic, ink, smoothstep(.80, .93, R) * .85); ic = mix(ic, ink * .6, ed(length(q / (ir * vec2(.44, .52))) - 1., ai * 2.)); eye = mix(eye, ic, ed(R - 1., ai)); eye = mix(eye, vec3(1.), ed(length(q - ir * vec2(-.34, .42)) - ir.x * .34, px)); eye = mix(eye, vec3(1.), .85 * ed(length(q - ir * vec2(.36, -.46)) - ir.x * .17, px)); c = mix(c, eye, in0); lit = max(lit, in0 * .75);
    float th = mix(.10, .34, smoothstep(-.7, 1., k.x)) * (sty == 3 ? .7 : 1.) * clamp(1.15 - o1 * .1, .8, 1.2), up = smoothstep(-.25, .10, k.y); float la = ed(abs(r - 1.02) - th * .55, a) * up; if (o1 < .3) la = max(la, ed(abs(e.y) - .0022, px) * ed(abs(k.x) - 1., a)); if (sty == 0) la = max(la, ed(seg(e, vec2(w * .92, ht * o1 * .42), vec2(w * 1.30, ht * o1 * .80)) - .0020, px)); c = mix(c, ink, la); c = mix(c, ink, .35 * ed(abs(r - 1.04) - .035, a) * step(k.y, -.35) * step(abs(k.x), .75)); if (sty < 2) c = mix(c, skin * .55, .55 * ed(abs(length(e / vec2(w * 1.08, ht * o1 * 1.42)) - 1.) - .035, a) * smoothstep(.45, .75, k.y / 1.42)); lit = max(lit, la);
  } else { float d = 1., t = .0030; vec2 k = e / vec2(w, 1.); vec3 col = ink; if (type == 1) d = abs(e.y - .0085 + .0165 * k.x * k.x) - t; else if (type == 3) d = abs(e.y + .0050 - .0085 * k.x * k.x) - t * .85; else if (type == 7) { vec2 q = vec2(e.x, abs(e.y)); d = seg(q, vec2(-w * .75, 0.), vec2(w * .85, .0150)) - t; } else if (type == 4) { vec2 q = abs(e); d = seg(q, vec2(0.), vec2(.0165)) - t * 1.1; } else if (type == 2) { float r = length(e) / .0245, an = atan(e.y, e.x * s) / 6.28318, f = fract(r * 2.4 - an - uT * 1.4 * s); d = r > 1. ? (r - 1.) * .02 : (abs(f - .5) - .17) * .0105; c = mix(c, vec3(.96), ed((r - 1.06) * .0245, px)); lit = max(lit, .5 * ed((r - 1.) * .0245, px)); } else if (type == 5) { vec2 q = vec2(abs(e.x), e.y + .004) / .026; float h = q.x * q.x + pow(q.y * 1.15 - .62 * sqrt(q.x), 2.); d = (sqrt(h) - .82) * .018; col = vec3(.85, .03, .14); } else { float r = length(e) / .030, an = atan(e.x, e.y); float m = mix(1., .42, abs(fract(an / 1.2566 + .5) * 2. - 1.) < .5 ? 0. : 1.); float sg = 1.2566, bb = abs(fract(an / sg + .5) - .5) * sg; m = .98 * .42 * .5878 / (.42 * .5878 * cos(bb) + (1. - .42 * .809) * sin(bb)); d = (r - m) * .026; col = vec3(.95, .62, .02); } if (type != 2) d = abs(k.x) > 1.02 && (type == 1 || type == 3) ? .01 : d; float a = ed(d, px); c = mix(c, col, a); lit = max(lit, a); }
  // brows
  { float bx = clamp((abs(p.x) - ex) / .024, -1., 1.), by = ey + ht * min(o1, 1.1) + (sty == 2 ? .0105 : .0155) + (type == 8 ? .008 : 0.) + (brow < 0. ? .0100 * brow * (.35 - bx * .9) * -1. * -1. : .0070 * brow * (.4 - bx)) - .0035 * bx * bx, t = (sty == 0 ? .0024 : sty == 1 ? .0040 : sty == 2 ? .0048 : .0056) * (1. - .45 * max(bx, 0.)); float d = max(abs(p.y - by) - t, (abs(abs(p.x) - ex) - .0245) * .7); vec3 bc = old ? hair * .85 : hair * .34; c = mix(c, bc, ed(d, px)); }
  // mouth
  { float w1 = mix(.0150, .0215, clamp(abs(curve), 0., 1.)) * (1. + .15 * mo), u = p.x / w1, y0 = 1.5535 - .003 * mo, cy = y0 + curve * .0088 * (u * u - .45); if (mo > .06) { float top = y0 + .0035 + curve * .0062 * (u * u - .30), bot = y0 - .0230 * mo * sqrt(max(0., 1. - u * u)) + curve * .0040 * (u * u - .30); float d = max(max(p.y - top, bot - p.y), (abs(u) - 1.) * w1); vec3 mc = vec3(.20, .012, .022); mc = mix(mc, vec3(.78, .16, .20), smoothstep(-.001, .001, (bot + .0085 * mo + .004) - p.y - .0035 * u * u)); mc = mix(mc, vec3(.95), step(top - .0042, p.y) * step(.35, mo) * step(abs(u), .78)); c = mix(c, ink, ed(d - .0020, px)); c = mix(c, mc, ed(d, px)); lit = max(lit, ed(d - .001, px) * .5); } else c = mix(c, skin * vec3(.34, .16, .16), ed(max(abs(p.y - cy) - .0016, (abs(u) - 1.) * w1), px)); }
  // waterfalls
  if (tear > .05) { float x = abs(abs(p.x) - ex) - .0085 - .002 * sin(p.y * 260. + uT * 14.); float a = ed(x, px) * step(p.y, ey - .004) * tear; c = mix(c, mix(vec3(.38, .72, .95), vec3(.92, .98, 1.), step(.55, fract(p.y * 46. + uT * 3.2 + p.x * 20.))), a * .92); lit = max(lit, a * .4); }
  if (old) { vec2 q = vec2(abs(p.x), p.y); float d = seg(q, vec2(.024, 1.578), vec2(.033, 1.556)) - .0010; d = min(d, seg(q, vec2(.030, 1.592), vec2(.052, 1.588)) - .0009); d = min(d, seg(q, vec2(0., 1.690), vec2(.030, 1.688)) - .0009); c = mix(c, skin * .52, .55 * ed(d, px)); }
}
/** stripes, checks, dots and patches, worked out on the body at rest */
vec3 cloth(vec3 c, vec3 acc, vec3 b, int g, int pat, bool worn) {
  float px = max(fwidth(b.y), max(fwidth(b.z), fwidth(b.x))) + 1e-4, far = clamp(1. - px * 22., 0., 1.); if (g == 1 && pat > 0 && far > 0.) { float a = 0.; bool arm = abs(b.z) > .20 + (1.40 - b.y) * .16 && b.y > 1.02; vec2 q = arm ? vec2(b.x, dot(vec2(abs(b.z), b.y), vec2(.707, -.707))) : vec2(b.x > 0. ? b.z : -b.z, b.y); if (pat == 1) a = step(.5, fract(q.y / .076)); else if (pat == 2) a = step(.84, fract(q.x / .042)); else if (pat == 3) a = .5 * step(.5, fract(q.x / .084)) + .5 * step(.5, fract(q.y / .084)); else if (pat == 4) { vec2 z = q / .066; z.x += .5 * mod(floor(z.y), 2.); a = step(length(fract(z) - .5), .24); } else if (pat == 5) { if (!arm && b.x > 0.) { vec2 z = (q - vec2(0., 1.235)) / .062; float r = length(z), an = atan(z.x, z.y), sg = 1.2566, bb = abs(fract(an / sg + .5) - .5) * sg; a = step(r, .98 * .42 * .5878 / (.42 * .5878 * cos(bb) + (1. - .42 * .809) * sin(bb)) * 1.25); } } else if (pat == 6) a = arm ? 1. : 0.; else a = step(1.175 + .018 * sin(q.x * 40.), q.y); c = mix(c, acc, a * far); }
  if (worn && far > 0.) { c *= .80 + .34 * texture(uNoise, vec2(b.x + b.z, b.y) * 1.7).r; vec4 R[4]; if (g == 1) R = vec4[4](vec4(.075, 1.130, .042, .036), vec4(-.095, 1.290, .034, .040), vec4(-.060, 1.015, .040, .030), vec4(.110, 1.330, .026, .030)); else R = vec4[4](vec4(.100, .500, .040, .046), vec4(-.095, .720, .034, .038), vec4(-.105, .330, .032, .036), vec4(.090, .800, .036, .030)); for (int i = 0; i < 4; i++) { vec2 q = vec2(b.z, b.y) - R[i].xy; float an = float(i) * .9 - .5; q = vec2(q.x * cos(an) + q.y * sin(an), -q.x * sin(an) + q.y * cos(an)); if ((i & 1) == 0 && b.x < 0. || (i & 1) == 1 && b.x > 0. && g == 1) continue; vec2 e = abs(q) - R[i].zw; float d = max(e.x, e.y); if (d < .005) { vec3 pc = i == 0 ? acc : i == 1 ? vec3(.32, .24, .10) : i == 2 ? vec3(.10, .16, .30) : acc.zxy * .7 + .05; c = mix(c, pc * (.8 + .3 * step(.5, fract((q.x + q.y) * 90.))), ed(d, px)); float st = ed(abs(d + .004) - .0012, px) * step(.45, fract((q.x + q.y) * 62.)); c = mix(c, vec3(.75, .70, .58), st * far); } } }
  return c; }
void main() {
  Surf s; s.N = normalize(vN); if (!gl_FrontFacing) s.N = -s.N; int g = vK; vec3 hair = T(43).rgb; s.alb = g < 6 ? T(39 + g).rgb : g == 6 ? vec3(.93) : g == 8 ? vec3(1., .57, .02) : g == 9 ? T(44).rgb : vec3(.022, .017, .019); s.ao = mix(1., vA, .55); s.rough = .8; s.spec = .02; s.metal = 0.; s.wrap = 0.; float lit = 0.; int f = int(T(45).x + .5); bool worn = T(48).w > .5, bronze = T(49).x > .5;
#ifdef ANIMAL
  { vec4 A = T(45), D = T(46); int pat = int(A.x + .5); vec3 b = vB / max(D.x, .01); if (pat == 1 && (g == 0 || g == 2)) { float q = nz2(b.zy * .30 + vec2(b.x * .46, b.x * .17) + D.y * 3.) + .10 * nz2(b.xy * .9 + D.y); s.alb = mix(s.alb, T(40).rgb, smoothstep(.525, .545, q)); } else if (pat == 2 && g == 0) { float q = sin(b.x * 34. + sin(b.y * 9. + D.y) * 1.4 + abs(b.z) * 6.); s.alb = mix(s.alb, T(41).rgb, smoothstep(.35, .5, q) * smoothstep(.25, .6, b.y) * .85); } else if (pat == 3 && g == 0) { vec2 u = vec2(b.x * 1. + b.z * .6, b.y + b.z * .4) * 7.5 + D.y; u.x += .5 * mod(floor(u.y), 2.); vec2 f = fract(u) - .5; float h = fract(sin(dot(floor(u), vec2(12.9, 78.2))) * 43758.5); s.alb = mix(s.alb, T(41).rgb, step(length(f + (h - .5) * .35), .16 + .16 * h) * step(.25, h)); } else if (pat == 4 && g == 0) s.alb = mix(s.alb, T(41).rgb, smoothstep(.70, .78, b.y + .10 * nz2(b.xz * .7)) * smoothstep(.62, .42, abs(b.x + .05))); }
#else
  if (g == 0) { if (vB.x > .045 && vB.y > 1.50) face(s.alb, lit, vB, hair); } else if (g == 1 || g == 2) s.alb = cloth(s.alb, T(44).rgb, vB, g, f, worn);
#endif
  float v = max(vis(vP + s.N * .6), .1), sh = sun2(vP + s.N * .10 + uSun * .55, uSun), nl = dot(s.N, uSun); vec3 V = normalize(uEye - vP); float nv = max(dot(s.N, V), 0.);
  // two flat tones, a soft edge between them
  float ramp = smoothstep(-.05, .11, nl) * sh, deep = smoothstep(.35, .75, nl) * sh; vec3 Na = normalize(mix(s.N, vec3(0., 1., 0.), .45)); vec3 am = ambient(Na, v) * s.ao; vec3 E = uSunC * (ramp * .80 + deep * .16) + am + (lampL(vP, s.N) + headL(vP, s.N)) * .9; if (g == 0) E += (uSunC * .10 + am * .22) * vec3(1.05, .72, .62); E = mix(E, uSunC * .62 * max(sh, .35) + am * 1.15, lit * .75); vec3 c = s.alb * E;
  float rim = smoothstep(.58, .72, 1. - nv) * smoothstep(-.4, .5, nl + .25); c += (s.alb * .5 + .12) * rim * (uSunC * .42 * sh + am * .55);
  if (g == 4) { vec3 H = normalize(V + vec3(0., 1.1, 0.) + uSun * .3); float k = dot(s.N, H) + .022 * sin(atan(vB.z, vB.x) * 23.); float ring = smoothstep(.885, .905, k) * (1. - smoothstep(.945, .965, k)); c += (s.alb * .9 + .10) * ring * (uSunC * .34 * max(sh, .3) + am * .45); } else if (g == 7 || g == 8) { vec3 H = normalize(V + uSun); c += (uSunC * .5 * sh + am * .3) * smoothstep(.96, .985, dot(s.N, H)); }
  if (bronze) { vec3 H = normalize(V + uSun); c = s.alb * (E * .55 + envCol(reflect(-V, s.N), vP, .35) * .9) + uSunC * sh * pow(max(dot(s.N, H), 0.), 40.) * .5; } if (g == 9) c = mix(T(44).rgb, vec3(.35, .95, 1.), .75) * (1.5 + 1.5 * uNight); o = vec4(fog(c, vP), 1.); }`;
export const signV = COMMON + /* glsl */`
in vec3 position; in vec3 aNr; in vec3 aUV; uniform mat4 viewProj; out vec3 vP, vN; out vec3 vU; void main() { vP = position; vN = aNr; vU = aUV; gl_Position = viewProj * vec4(position, 1.); }`;
export const signF = COMMON + LIGHT + /* glsl */`
in vec3 vP, vN, vU; uniform sampler2D uAtlas; layout(location = 0) out vec4 o; void main() { Surf s; s.N = normalize(vN); s.alb = lin(texture(uAtlas, vU.xy).rgb); s.ao = 1.; s.rough = .5; s.spec = .03; s.metal = 0.; s.wrap = 0.; float v = max(vis(vP + s.N * 1.6), .1); vec3 c = shade(s, vP, v, sun2(vP, s.N)) + s.alb * vU.z * (.12 + 1.5 * uNight); o = vec4(fog(c, vP), 1.); }`;
export const lampV = COMMON + /* glsl */`in vec3 position; in vec4 iP; in vec4 iC; uniform mat4 viewProj; uniform vec3 uRight, uUp; out vec2 vU; out vec4 vC; void main() { vec3 P = iP.xyz + (uRight * position.x + uUp * position.y) * iP.w; vec3 d = normalize(uEye - iP.xyz); P += d * .12; vU = position.xy * 2.; vC = iC; gl_Position = viewProj * vec4(P, 1.); }`;
export const lampF = /* glsl */`precision highp float; in vec2 vU; in vec4 vC; layout(location = 0) out vec4 o; void main() { float r = length(vU); if (r > 1.) discard; float g = exp(-r * r * 5.) - exp(-5.); float c = smoothstep(.34, .22, r) * vC.w; o = vec4(vC.rgb * (g * .55 + c), 0.); }`;
export const fxV = COMMON + /* glsl */`
in vec3 position; in vec4 iP; in vec4 iQ; in vec4 iC; in vec4 iS; uniform mat4 viewProj; uniform vec3 uRight, uUp; out vec2 vU; out vec4 vC; out vec3 vP, vN; flat out float vK; flat out vec2 vG;
void main() { vK = iS.x; vG = vec2(iS.w, iQ.x); vU = position.xy * 2.; vC = iC; vec3 P;
#ifdef FLAT
  vec3 v = vec3(position.x * iP.w, 0., position.y * iP.w * iS.y); vec3 t = 2. * cross(iQ.xyz, v); vec3 r = v + iQ.w * t + cross(iQ.xyz, t); P = iP.xyz + r; vec3 n = vec3(0., 1., 0.); t = 2. * cross(iQ.xyz, n); vN = n + iQ.w * t + cross(iQ.xyz, t);
#else
  float c = cos(iQ.x), s = sin(iQ.x); vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y * iS.y); P = iP.xyz + (uRight * q.x + uUp * q.y) * iP.w; vN = normalize(uEye - iP.xyz);
  if (iS.z > 0.) { vec3 d = vec3(iQ.yzw); float l = length(d); if (l > .01) { d /= l; vec3 e = normalize(uEye - iP.xyz), w = normalize(cross(d, e)); P = iP.xyz + w * position.x * iP.w + d * position.y * (iP.w + l * iS.z); } }
#endif
  vP = P; gl_Position = viewProj * vec4(P, 1.); }`;
export const fxF = COMMON + LIGHT + /* glsl */`
in vec2 vU; in vec4 vC; in vec3 vP, vN; flat in float vK; flat in vec2 vG; layout(location = 0) out vec4 o;
void main() { int k = int(vK + .5); vec2 u = vU; float r = length(u);
#ifdef FLAT
  float a = 1.; if (k == 0) { float w = .62 * (1. - u.y * u.y) * (1. - .25 * u.y); a = step(abs(u.x), w); } else if (k == 1) { a = step(r, .92 - .25 * abs(sin(atan(u.y, u.x) * 2.5))); } else if (k == 2) { a = 1.; } else if (k == 3) { a = step(r, .95); } else if (k == 4) { float w = .30 * (1. - u.y * u.y) + .03; a = step(abs(u.x), w); } if (a < .5) discard;
  Surf s; s.N = normalize(vN); vec3 V = normalize(uEye - vP); if (dot(s.N, V) < 0.) s.N = -s.N; s.alb = lin(vC.rgb) * (k == 0 ? .82 + .25 * smoothstep(.0, .12, abs(u.x)) : 1.); s.ao = 1.; s.rough = .6; s.spec = k == 3 ? .4 : .03; s.metal = k == 3 ? .8 : 0.; s.wrap = .4; if (k == 2) { s.alb *= 1. - .35 * step(abs(fract(u.y * 3.) - .5), .14) * step(abs(u.x), .7); } o = vec4(fog(shade(s, vP, max(vis(vP), .15), shD(vP, s.N)), vP), 1.);
#else
  float a; vec3 c = lin(vC.rgb); if (k == 0) { a = smoothstep(1., .1, r) * vC.w * (.55 + .6 * nz(u * .11 + vP.xz * .02).r); vec3 E = uSunC * .55 + ambient(vec3(0., 1., 0.), max(vis(vP), .2)) + lampL(vP, vec3(0., 1., 0.)); o = vec4(fog(c * E, vP) * a, a); } else if (k == 1) { a = smoothstep(1., .0, r); a *= a; o = vec4(c * a * vC.w * 3., 0.); } else if (k == 2) { a = smoothstep(1., .55, r) * vC.w; vec3 E = uSunC * .5 + ambient(vec3(0., 1., 0.), 1.); o = vec4(c * E * a, a * .85); }
  // a rolling cartoon fireball: pale heart, bright body, dark crust, and it cools down to smoke
  else if (k == 4) { float h = vG.x, sd = vG.y; vec2 q = u * .5 + vec2(sd * 1.7, sd * .9); float n1 = nz(q * .33 + vec2(0., h * .10)).r, n2 = nz(q * .85 - vec2(h * .12, 0.)).g, d = r + (n1 - .5) * .75 + (n2 - .5) * .35; a = smoothstep(.98 - .10 * h, .62 - .16 * h, d) * vC.w; if (a < .003) discard; float ht = 1.22 - h * 1.60 - d * .70 + (n2 - .5) * .55; vec3 E = uSunC * .55 + ambient(vec3(0., 1., 0.), 1.); vec3 cc = vec3(.055, .05, .055) * (1. + .9 * n2) * E; cc = mix(cc, c * vec3(.62, .30, .42), smoothstep(-.02, .20, ht)); cc = mix(cc, c * 1.55, smoothstep(.16, .40, ht)); cc = mix(cc, mix(c, vec3(1., .80, .30), .62) * 1.9, smoothstep(.40, .66, ht)); cc = mix(cc, vec3(2.1, 1.85, 1.35), smoothstep(.70, 1., ht)); o = vec4(fog(cc, vP) * a, a * (1. - .35 * smoothstep(.2, .8, ht))); }
  // a tongue of fire: broad and bright at the foot, torn to shreds at the tip
  else if (k == 7) { float h = vG.x, sd = vG.y, y = u.y * .5 + .5, n1 = nz(vec2(u.x * .20 + sd * 1.7, y * .26 - uT * .50 + sd)).r, n2 = nz(vec2(u.x * .46 - sd, y * .55 - uT * .92 + sd * 2.3)).g; float w = .95 * pow(max(1. - y, 0.), .75) * smoothstep(-.10, .22, y); float d = abs(u.x + (n1 - .5) * 1.1 * y) / max(w, .03) + (n2 - .5) * 1.25 * (.30 + y) + h * .50; a = smoothstep(1., .55, d) * smoothstep(0., .10, y) * vC.w; if (a < .004) discard; float ht = 1.20 - d * .70 - y * .62 - h * .22; vec3 cc = mix(vec3(.50, .035, .006), vec3(1.45, .34, .035), smoothstep(.05, .42, ht)); cc = mix(cc, vec3(2.2, 1.10, .22), smoothstep(.40, .72, ht)); cc = mix(cc, vec3(2.4, 2.0, 1.2), smoothstep(.76, 1.02, ht)); o = vec4(fog(cc, vP) * a, a * .60); }
  else if (k == 5) { float w = mix(.34, .05, vG.x); a = smoothstep(1., .96, r) * smoothstep(1. - w - .12, 1. - w, r) * vC.w * (1. - vG.x); o = vec4(c * 1.5 * a, a * .8); }
  else if (k == 6) { float e = smoothstep(1., .35, abs(u.x)), f = smoothstep(1., .55, abs(u.y)); a = e * f * vC.w; vec3 q = mix(c * 1.6, vec3(1.9), smoothstep(.55, .95, e)); o = vec4(q * a, a * .92); }
  else { float an = atan(u.x, u.y), ry = pow(abs(cos(an * 2.5 + vG.y * 6.)), 9.) * .8 + pow(abs(cos(an * 4. + 1.3)), 14.) * .4; a = pow(max(1. - r, 0.), 2.2) * (.55 + 1.9 * ry * (1. - r)) + exp(-r * r * 22.) * .9; o = vec4(mix(c, vec3(1., .95, .85), exp(-r * r * 14.)) * a * vC.w * 2.2, 0.); }
#endif
}`;
export const decalV = COMMON + /* glsl */`in vec3 position; in vec4 aD; uniform mat4 viewProj; out vec3 vP; out vec4 vD; void main() { vP = position; vD = aD; gl_Position = viewProj * vec4(position, 1.); gl_Position.z -= .00012 * gl_Position.w; }`;
export const decalF = COMMON + LIGHT + /* glsl */`in vec3 vP; in vec4 vD; layout(location = 0) out vec4 o; void main() { float e = 1. - pow(abs(vD.x), 4.); float a = vD.y * e * (.6 + .6 * nz(vP.xz * .9).r); o = vec4(vec3(0.), clamp(a, 0., .85)); }`;
export const glowV = COMMON + /* glsl */`in vec3 position; in vec4 iA, iC; uniform mat4 viewProj; out vec2 vU; out vec4 vC; void main() { float c = cos(iA.w), s = sin(iA.w); vec2 q = vec2(position.x * iC.w, position.y * iC.w * .62); vU = vec2(position.x + .5, position.y * 2.); vC = iC; vec3 P = vec3(iA.x + c * q.x - s * q.y, iA.y + .05, iA.z + s * q.x + c * q.y); gl_Position = viewProj * vec4(P, 1.); gl_Position.z -= .0002 * gl_Position.w; }`;
export const glowF = /* glsl */`precision highp float; in vec2 vU; in vec4 vC; layout(location = 0) out vec4 o; void main() { float x = vU.x, w = .28 + .72 * x; float a = smoothstep(0., .12, x) * exp(-x * 2.4) * smoothstep(1., .1, abs(vU.y) / w); o = vec4(vC.rgb * a, 0.); }`;

export const grassV = COMMON + /* glsl */`
in vec3 position; in vec4 iG; uniform mat4 viewProj; uniform sampler2D uNoise; uniform vec4 uPush[5]; uniform float uRad; out vec3 vP, vC; void main() { float r = iG.w, a = r * 91., c = cos(a), s = sin(a); vec3 p = position; p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z); float d = distance(iG.xz, uEye.xz), k = (1. - smoothstep(uRad * .55, uRad, d)) * (.62 + .75 * fract(r * 37.)); float h = position.y; p *= vec3(1.15, k, 1.15); vec2 u = iG.xz; float w = sin(uT * 1.9 + u.x * .35 + u.y * .22) * .5 + sin(uT * 3.7 + u.x * 1.1 + r * 9.) * .25; p.xz += vec2(.07, .045) * w * h * h * 9.; for (int i = 0; i < 5; i++) { vec2 q = u + p.xz - uPush[i].xy; float l = length(q), m = (1. - smoothstep(uPush[i].z * .6, uPush[i].z, l)) * uPush[i].w; p.xz += q / (l + .01) * m * h * .9; p.y *= 1. - .82 * m; } vec3 P = iG.xyz + p; vP = P; vec4 n1 = textureLod(uNoise, u * .013, 0.), n2 = textureLod(uNoise, u * .087, 0.); vec3 g = mix(vec3(.13, .33, .055), vec3(.30, .50, .075), clamp(n1.r * 1.1 + (n2.g - .5) * .8, 0., 1.)); g = mix(g, vec3(.42, .46, .10), smoothstep(.66, .86, n2.b) * .35); vC = g * mix(.72, 1.55 + .35 * fract(r * 13.), h * 3.4); gl_Position = viewProj * vec4(P, 1.); }`;
export const grassF = COMMON + LIGHT + /* glsl */`
in vec3 vP, vC; layout(location = 0) out vec4 o; void main() { Surf s; s.N = vec3(0., 1., 0.); s.alb = vC; s.ao = 1.; s.rough = .95; s.spec = 0.; s.metal = 0.; s.wrap = .15; vec2 guv = (vP.xz - uWorld.xy) / uWorld.zw; float v = .20 + .80 * texture(uGAO, guv).r; o = vec4(fog(shade(s, vP, v, min(shS(vP, s.N), shD(vP, s.N))), vP), 1.); }`;
