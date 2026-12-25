import type { Kind } from "../types";

/** Colours: shallow water, deeper water, the sun on the bottom, the sand. */
export const kind: Kind = {
  sharp: 0.75,
  source: `
/** The net of light that ripples throw on the bottom: bright where one lens of water ends and the next begins. */
float net(vec2 p, float t) {
  vec2 id = floor(p), f = p - id;
  float one = 9., two = 9.;
  for (float y = -1.; y <= 1.; y++) for (float x = -1.; x <= 1.; x++) {
    vec2 cell = id + vec2(x, y);
    vec2 own = vec2(hash(cell + uSeed.xy * 50.), hash(cell + 31.7 + uSeed.zw * 50.));
    float d = length(vec2(x, y) + .5 + .42 * sin(t * (.6 + .5 * own) + own * 6.28318) - f);
    if (d < one) { two = one; one = d; } else two = min(two, d);
  }
  float edge = two - one;
  // A thin bright line with light gathering on either side of it, and more where three meet.
  return exp(-edge * 15.) * .75 + exp(-edge * 4.2) * .4 * smoothstep(.2, .8, one);
}
vec3 scene(vec2 p) {
  vec2 bend = vec2(fbm(p * .0052 + uSeed.xy * 30. + uTime * .035), fbm(p * .0052 + uSeed.zw * 30. - uTime * .03)) - .5;
  vec2 q = TURN * (p + bend * 150.);
  float broad = fbm(p * .0021 + uSeed.zw * 20. + uTime * .006);
  // Two nets at two depths, each stretched a little by the way the water runs.
  float a = net(q * vec2(.0088, .0112), uTime * .55), b = net((q.yx + 400. + bend * 60.) * vec2(.0151, .0128), uTime * .7);
  float light = clamp(a * (.45 + 1.1 * b) + b * .22, 0., 1.) * (.5 + .85 * smoothstep(.25, .75, fbm(p * .0036 - uTime * .012 + 3.)));
  vec3 floor_ = mix(uC[0], uC[3], smoothstep(.42, .75, fbm(p * .0032 + 7. + uSeed.xy * 9.)) * .55);
  floor_ = mix(floor_, uC[1], smoothstep(.3, .75, broad + (p.y / uSize.y - .5) * .35) * .85);
  vec3 c = floor_ * (.97 + .06 * noise(q * .008));
  c = mix(c, uC[2], light * (1.05 - .4 * broad));
  return mix(mix(uC[0], uC[1], .4), c, uStrength);
}`,
};
