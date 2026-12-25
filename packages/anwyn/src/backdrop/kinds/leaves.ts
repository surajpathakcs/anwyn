import { branchThings } from "../branches";
import type { Kind } from "../types";

/** Colours: the wall in the sun, the wall in the shade, the warmth at a shadow's edge, light that came through a leaf. */
export const kind: Kind = {
  sharp: 0.75,
  things: branchThings,
  source: `
// Wind comes in gusts that travel across the wall.
float gust(float x) { return .35 + 1.1 * smoothstep(.35, .8, noise(vec2(uTime * .11 - x * .0009, uSeed.x * 90.))); }
/** How much sun a branch lets by at p. */
float past(vec2 p, vec4 a, vec4 b) {
  float still = min(1., uTime * .25), wind = gust(a.x) * still;
  float sway = (sin(uTime * .62 + b.w) * .6 + sin(uTime * 1.07 + b.w * 2.7) * .3) * wind;
  float turn = a.z + sway * .022;
  vec2 q = p - a.xy;
  float c = cos(turn), s = sin(turn), leaf = b.y, soft = b.z, gap = leaf * .21;
  vec2 l = vec2(q.x * c + q.y * s, -q.x * s + q.y * c);
  if (l.x < -leaf || l.x > a.w + leaf) return 1.;
  l.y -= (b.x + sway * .00009) * l.x * l.x;
  if (abs(l.y) > leaf + soft * 2.) return 1.;
  // The stem, thinner towards its end.
  float along = clamp(l.x / a.w, 0., 1.);
  float stem = abs(l.y) - 2.6 * (1. - along * .8) * leaf / 80.;
  float light = 1. - .8 * (1. - smoothstep(-soft, soft, stem)) * step(0., l.x) * (1. - smoothstep(a.w - 9., a.w, l.x));
  float first = floor(l.x / gap);
  for (float k = -7.; k <= 2.; k++) {
    float i = first + k, u = (i + .5) * gap;
    if (i < 0. || u > a.w) continue;
    // No two leaves alike: sums of sines, which come out the same here and in branches.ts.
    float share = u / a.w, one = sin(i * 2.7 + b.w * 5.), two = sin(i * 4.3 + b.w * 3.);
    float long_ = leaf * (.5 + .5 * sin(3.14159 * min(1., share * .9 + .12))) * (1. - .4 * share) * (1. + .24 * two);
    float flutter = sin(uTime * (1.5 + .5 * one) + i * 1.7) * wind;
    float lean = (mod(i, 2.) < .5 ? 1. : -1.) * (.98 - .5 * share) + one * .36 + flutter * .08;
    float lc = cos(lean), ls = sin(lean);
    vec2 d = vec2(l.x - u, l.y);
    d = vec2(d.x * lc + d.y * ls, -d.x * ls + d.y * lc);
    // It bends along its own length, and turns in the wind: narrower when it's seen from the side.
    float at = clamp(d.x / long_, 0., 1.);
    d.y -= two * long_ * .13 * at * at;
    float wide = long_ * .15 * (.8 + .3 * sin(i * 1.9 + b.w) + flutter * .14) * pow(sin(3.14159 * pow(at, .7)), .85);
    float side = abs(d.y) - wide;
    float dist = d.x > 0. && d.x < long_ ? side : length(vec2(d.x - at * long_, max(side, 0.)));
    light *= 1. - .92 * (1. - smoothstep(-soft, soft, dist));
  }
  return light;
}
vec3 scene(vec2 p) {
  float sun = 1.;
  for (int i = 0; i < uCount; i++) sun *= past(p, uA[i], uB[i]);
  // Leaves too far from the wall to have a shape: the light only comes and goes in soft pools.
  vec2 q = p * .0034 + uSeed.zw * 30. + vec2(sin(uTime * .16), cos(uTime * .13)) * .16;
  float pools = smoothstep(.28, .66, fbm(q + noise(q * .6) * .8));
  // The sun comes in past something: a broad slanting patch of it, and the rest of the wall is in open shade.
  float wide = max(uSize.x, 620.), slant = p.x + p.y * .55;
  float patch_ = smoothstep(-.12 * wide, .16 * wide, slant - wide * .04) * (1. - smoothstep(-70., 70., slant - wide * 1.02 - 40.));
  float light = sun * mix(1., .4 + .6 * pools, .8) * mix(.3, 1., patch_);
  float plaster = (fbm(p * .045 + uSeed.xy * 20.) - .5) * .04 + (noise(p * .55) - .5) * .02;
  vec3 shade = mix(uC[1], uC[3], smoothstep(.12, .6, light) * .6);
  vec3 c = mix(shade, uC[0], smoothstep(.0, 1., light));
  // The rim of a shadow is where only part of the sun is hidden: it glows a little.
  c = mix(c, uC[2], 4. * light * (1. - light) * .34 + light * (1. - p.y / uSize.y) * .14);
  c *= 1. + plaster;
  return mix(uC[0], c, uStrength);
}`,
};
