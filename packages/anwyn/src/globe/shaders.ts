// The world is drawn twice: once flat, as a map of its colours and slopes, and then on the ball for each frame, which
// costs two looks at that map.

const HEAD = `#version 300 es
precision highp float;`;

export const VERTEX = `${HEAD}
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

const NOISE = `
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float ridges(vec3 p) {
  float sum = 0., amp = .56;
  for (int i = 0; i < 5; i++) { float n = 1. - abs(noise(p) * 2. - 1.); sum += n * n * amp; amp *= .5; p = p.zxy * 2.07 + 3.1; }
  return sum;
}
vec3 ball(vec2 uv) {
  float lat = (.5 - uv.y) * 3.14159265, lng = (uv.x - .5) * 6.2831853;
  return vec3(cos(lat) * sin(lng), sin(lat), cos(lat) * cos(lng));
}`;

/** Heights from the outlines: r and g hold the height, b how near land is, a how far inland. */
export const HEIGHT = `${HEAD}
uniform sampler2D uLand;   // r land, g ice
uniform sampler2D uGround; // r ranges, g deserts, b forests, a (as 1 - a) high plains
in vec2 vUv;
out vec4 oOut;
${NOISE}
vec2 around(vec2 uv, float i, float n, float degrees) {
  float r = sqrt((i + .5) / n) * degrees, a = i * 2.39996;
  return uv + vec2(cos(a) * r / 360. / max(.12, cos((.5 - uv.y) * 3.14159)), sin(a) * r / 180.);
}
void main() {
  vec2 uv = vec2(vUv.x, 1. - vUv.y);
  vec3 p = ball(uv);
  float land = textureLod(uLand, uv, 0.).r, near = 0., far = 0., range = 0., plain = 0.;
  vec2 bent = uv + (vec2(noise(p * 22.), noise(p * 22. + 9.)) - .5) * vec2(.008, .016);
  for (float i = 0.; i < 24.; i++) {
    near += textureLod(uLand, around(uv, i, 24., 2.4), 2.).r;
    far += textureLod(uLand, around(uv, i, 24., 9.), 4.).r;
    vec4 g = textureLod(uGround, around(bent, i, 24., 2.2), 1.);
    range += g.r;
    plain += textureLod(uGround, around(bent, i, 24., 3.5), 1.).a;
  }
  near /= 24.; far /= 24.; range /= 24.; plain = 1. - plain / 24.;
  float ice = textureLod(uLand, uv, 1.).g;
  float ridge = ridges(p * 27. + noise(p * 9.) * 1.5);
  float hills = noise(p * 30.) * .5 + noise(p * 64.) * .3;
  float h = .16 + .12 * far + .06 * hills + plain * .16 + pow(smoothstep(.06, .95, range), 1.3) * (.12 + .66 * ridge) + ice * .1;
  h *= smoothstep(.2, .8, land);
  float whole = floor(h * 255.);
  oOut = vec4(whole / 255., h * 255. - whole, near, far);
}`;

/** The map: colours with land in the alpha, and the slopes to the east and north. */
export const MAP = `${HEAD}
uniform sampler2D uLand, uGround, uHeight;
uniform vec2 uStep;
uniform vec3 uSea, uShelf, uLandC, uForest, uSand, uStone, uIce;
in vec2 vUv;
layout(location = 0) out vec4 oColour;
layout(location = 1) out vec4 oSlope;
${NOISE}
float height(vec2 uv) { vec2 h = texelFetch(uHeight, ivec2(mod(uv.x, 1.) / uStep.x, clamp(uv.y, 0., .9999) / uStep.y), 0).rg; return h.r + h.g / 255.; }
void main() {
  vec2 uv = vec2(vUv.x, 1. - vUv.y);
  vec3 p = ball(uv);
  vec4 info = texture(uHeight, vUv);
  float lat = (.5 - uv.y) * 180., h = height(vUv), land = smoothstep(.3, .7, textureLod(uLand, uv, 0.).r);
  vec4 ground = vec4(0.);
  for (float i = 0.; i < 20.; i++) {
    float r = sqrt((i + .5) / 20.) * 5., a = i * 2.39996;
    ground += textureLod(uGround, uv + vec2(cos(a) * r / 360. / max(.2, cos(radians(lat))), sin(a) * r / 180.) + (noise(p * 14.) - .5) * .02, 1.);
  }
  ground /= 20.;
  float grain = noise(p * 90.) * .5 + noise(p * 210.) * .5, broad = noise(p * 5.) * .6 + noise(p * 13.) * .4;
  vec3 c = mix(uLandC, uForest, clamp(ground.b * .9 + (broad - .5) * .5, 0., 1.));
  c = mix(c, uSand, smoothstep(.15, .85, ground.g + (broad - .5) * .5));
  c = mix(c, uStone, clamp(smoothstep(.3, .62, h) * .9 + smoothstep(56., 70., abs(lat) + broad * 6.) * .45, 0., 1.));
  float ice = textureLod(uLand, uv, .5).g;
  c = mix(c, uIce, clamp(max(smoothstep(.3, .7, ice), smoothstep(-61., -64., lat)) + smoothstep(.62, .9, h + abs(lat) * .0024) * .8, 0., 1.));
  c *= .95 + .1 * grain;
  vec3 sea = mix(uSea, uShelf, smoothstep(.02, .62, info.b) * .9) * (.97 + .06 * broad);
  // Ice floats at the top of the world, thinning out at its edge.
  sea = mix(sea, uIce, smoothstep(80.4, 81.8, lat + (broad - .5) * 11. + (grain - .5) * 2.) * .88);
  oColour = vec4(mix(sea, c, land), land);
  float e = height(vUv + vec2(uStep.x, 0.)) - height(vUv - vec2(uStep.x, 0.));
  float n = height(vUv + vec2(0., uStep.y)) - height(vUv - vec2(0., uStep.y));
  vec2 slope = vec2(e / max(.15, cos(radians(lat))), n) * (.0009765 / uStep.x) * 1.9;
  oSlope = vec4(slope / (1. + abs(slope)) * .5 + .5, h, 1.);
}`;

export const WORLD = `${HEAD}
uniform sampler2D uColour, uSlope;
uniform vec2 uMiddle;
uniform float uRadius, uSunlit;
uniform mat3 uAxes;
uniform vec3 uSun, uNight, uDusk, uAir;
out vec4 oOut;
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  vec2 p = (gl_FragCoord.xy - uMiddle) / uRadius;
  float r = length(p);
  vec3 sunV = uSun * uAxes;
  vec3 n = vec3(p, sqrt(max(0., 1. - r * r)));
  // The air, a thin light round the side that has the day.
  float rim = dot(p / max(r, 1e-4), sunV.xy);
  float lit = mix(1., smoothstep(-.35, .55, rim), uSunlit);
  vec3 airC = mix(mix(uDusk, uAir, smoothstep(-.05, .45, rim)), uAir, 1. - uSunlit);
  float halo = exp(-max(0., r - 1.) * 26.) * .42 * lit * (1. - smoothstep(1.06, 1.14, r));
  vec4 outside = vec4(airC * halo, halo);
  float cover = clamp((1. - r) * uRadius + .5, 0., 1.);
  if (cover <= 0.) { oOut = outside; return; }

  vec3 e = normalize(uAxes * n);
  vec2 uv = vec2(atan(e.x, e.z) / 6.2831853 + .5, asin(clamp(e.y, -1., 1.)) / 3.14159265 + .5);
  // Where the map's two edges meet the steps would say it's very far away, and a seam would show.
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= round(dx.x); dy.x -= round(dy.x);
  vec4 ground = textureGrad(uColour, uv, dx, dy);
  vec3 s = textureGrad(uSlope, uv, dx, dy).rgb;
  vec2 slope = (s.xy - .5) * 2.;
  slope = slope / max(vec2(.08), 1. - abs(slope));
  vec3 east = normalize(vec3(e.z, 0., -e.x) + 1e-5), north = cross(e, east);
  vec3 bent = normalize(e - (east * slope.x + north * slope.y));

  float high = dot(e, uSun), day = mix(1., smoothstep(-.13, .2, high), uSunlit);
  float relief = dot(bent, uSun) - high;
  float body = mix(.62, 1.06, pow(max(0., high), .7));
  float low = 1. - smoothstep(.02, .42, high);
  vec3 sunlight = mix(vec3(1.), uDusk * 1.25, low * mix(.12, .74, ground.a) * uSunlit);
  float shade = clamp(1. + relief * mix(1.15, 2.1, low * uSunlit), .3, 1.6);
  vec3 c = ground.rgb * sunlight * body * shade * day;
  vec3 h = normalize(uSun + uAxes[2]);
  // Low light lies on the water as a colour of its own, where on land it only tints what's there.
  c += uDusk * low * day * (1. - day * .55) * (1. - ground.a) * .15 * uSunlit;
  c += sunlight * pow(max(0., dot(e, h)), 46.) * .2 * (1. - ground.a) * day;
  // Night: what's left when the sun is gone, a little light on the land.
  float lum = dot(ground.rgb, vec3(.3, .59, .11));
  vec3 dark = uNight * (.62 + .7 * lum + .62 * ground.a * (1. + relief * 1.4));
  c += dark * (1. - day);
  float edge = pow(1. - n.z, 3.2);
  c = mix(c, airC, edge * .62 * lit * mix(1., day, uSunlit * .6));
  c *= 1. - .35 * pow(1. - n.z, 2.) * (1. - lit);
  c += (grain(gl_FragCoord.xy) - .5) / 255.;
  oOut = mix(outside, vec4(clamp(c, 0., 1.), 1.), cover);
}`;
