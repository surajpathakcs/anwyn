import type { Kind } from "../types";

/** Colours: the sky overhead, the sky near the ground, the stars, the band of the Milky Way. */
export const kind: Kind = {
  sharp: 0,
  source: `
/** Stars of one size, one in some of the squares of a grid. */
vec3 field(vec2 p, float cell, float few, float bright, float size) {
  vec2 g = p / cell, id = floor(g);
  vec3 sum = vec3(0.);
  float a = hash(id + uSeed.xy * 200.);
  if (a > few) return sum;
  vec2 at = (id + .2 + .6 * vec2(hash(id + 11.), hash(id + 23.))) * cell;
  float own = hash(id + 41.), d = length(p - at);
  // Many faint ones for each bright one, as it is.
  float power = bright * (.18 + .82 * pow(own, 5.));
  power *= 1. - .3 * smoothstep(.3, 1., own) * (.5 + .5 * sin(uTime * (.7 + own) + own * 90.));
  float r = max(size * (.75 + .5 * own * own), .55 / uPixel);
  vec3 tint = mix(uC[2], mix(vec3(.78, .87, 1.), vec3(1., .82, .62), hash(id + 57.)), .45);
  return tint * power * (exp(-d * d / (r * r)) + .045 * power * exp(-d / (r * 2.6)));
}
vec3 scene(vec2 p) {
  float y = p.y / uSize.y;
  vec3 plain = mix(uC[0], uC[1], pow(smoothstep(.05, 1.05, y), 1.6));
  // Everything goes round the pole, a full turn a day being too slow even for this.
  vec2 pole = vec2(uSize.x * (.25 + .5 * uSeed.x), uSize.y * .22);
  float a = uTime * .0011, c = cos(a), s = sin(a);
  vec2 q = p - pole; q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vec2 way = normalize(vec2(.8, .5 + .5 * uSeed.y));
  float off = dot(q, vec2(-way.y, way.x)) - 130.;
  vec2 cloud = q * .0042 + uSeed.zw * 40.;
  float dust = fbm(cloud + fbm(cloud * 1.8) * 1.1);
  float band = exp(-off * off / 26000.) * (.35 + .9 * dust);
  band *= 1. - .85 * exp(-pow(off + (dust - .5) * 210., 2.) / 1700.) * smoothstep(.3, .6, dust);
  vec3 sky = mix(plain, uC[3], clamp(band * .4, 0., 1.));
  float low = 1. - .75 * smoothstep(.55, 1., y);
  vec3 stars = field(q, 12., .22 + .5 * band, .75, .62) + field(TURN * q, 37., .5, 1.3, .85) + field(q.yx + 500., 150., .55, 2.2, 1.35);
  return mix(plain, sky + stars * low * (1. - sky), uStrength);
}`,
};
