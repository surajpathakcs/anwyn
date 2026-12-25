import type { Kind } from "../types";

/** Colours: high up, lower down, the light at the horizon, the clouds. */
export const kind: Kind = {
  sharp: 0.5,
  source: `
vec3 scene(vec2 p) {
  float y = p.y / uSize.y, wide = max(uSize.x, 700.);
  vec2 sun = vec2(uSize.x * (.62 + .2 * (uSeed.x - .5)), uSize.y * 1.06);
  float far = length((p - sun) / vec2(wide * .75, uSize.y * .8));
  float glow = exp(-far * far * 2.4), core = exp(-far * far * 11.);
  vec3 sky = mix(uC[0], uC[1], smoothstep(.0, .85, y + (fbm(p * .0014 + uSeed.xy * 40.) - .5) * .25));
  sky = mix(sky, uC[2], glow * .85);
  // Clouds lie flatter and closer together towards the horizon, as if seen from the side.
  float deep = 1. / (1.25 - y * .95);
  vec2 q = vec2((p.x - uSize.x * .5) * .0011 * deep, deep * 2.6 * max(1., uSize.y / 700.)) + uSeed.zw * 60.;
  q.x += uTime * .0045;
  float bend = fbm(q * vec2(1., 1.6) + vec2(0., uTime * .004));
  float body = fbm(q * vec2(1.7, 3.4) + bend * 1.3), under = fbm(q * vec2(1.7, 3.4) + bend * 1.3 + vec2(.05, .16));
  float thick = smoothstep(.44, .82, body);
  float lit = clamp((body - under) * 4. + .45, 0., 1.);
  vec3 cloud = mix(uC[3], mix(uC[2], vec3(1.), .12), lit * (.35 + .65 * glow));
  cloud = mix(cloud, sky, .25 + .3 * (1. - y));
  vec3 c = mix(sky, cloud, thick * .9 * (1. - core * .6));
  c = mix(c, mix(uC[2], vec3(1.), .35), core * .45);
  return mix(mix(uC[0], uC[1], y), c, uStrength);
}`,
};
