import { ridgeThings } from "../ridges";
import type { Kind } from "../types";

/** Colours: the sky, the mist, the nearest hill, the light. */
export const kind: Kind = {
  sharp: 0.75,
  things: ridgeThings,
  source: `
float top(vec4 r, float x) {
  float a = x * r.z, h = sin(a + r.w) + .5 * sin(a * 2.17 + r.w * 2.3) + .26 * sin(a * 4.73 + r.w * 3.1) + .12 * sin(a * 9.7 + r.w * 5.3);
  return r.x * uSize.y - r.y * h;
}
vec3 scene(vec2 p) {
  float y = p.y / uSize.y;
  vec2 sun = uSize * vec2(.68, .3);
  float far = length((p - sun) / max(uSize.x * .5, 380.));
  vec3 mist = mix(uC[1], uC[3], exp(-far * far * 3.2) * .55);
  vec3 c = mix(uC[0], mist, smoothstep(.0, .5, y));
  c = mix(c, uC[3], exp(-far * far * 7.) * .7);
  for (int i = 0; i < uCount; i++) {
    float near = float(i + 1) / float(uCount), smooth_ = top(uA[i], p.x), at = smooth_;
    // Trees on the nearer ones, no more than a roughness of the line.
    at -= (noise(vec2(p.x * .16, near * 40.)) + noise(vec2(p.x * .43, near * 90.)) * .6) * 7. * near * near;
    float inside = smoothstep(-.8, .8 + 2.2 * (1. - near), p.y - at);
    if (inside <= 0.) continue;
    vec3 hill = mix(mist, uC[2], .1 + .8 * pow(near, 1.7));
    // Mist lies in the valleys and climbs, each at its own pace: the hills stay where they are.
    vec2 q = vec2(p.x * .0021 - uTime * (.006 + .008 * near), p.y * .0062 + near * 9.) + uSeed.xy * 50.;
    float drift = fbm(q + vec2(fbm(q * 1.7 + uTime * .004), 0.) * .9);
    float lies = smoothstep(.0, 60. + 130. * near, p.y - smooth_) * .78 + (drift - .5) * 1.25;
    hill = mix(hill, mist, clamp(lies, 0., .97));
    c = mix(c, hill, inside);
  }
  return mix(mix(uC[0], uC[1], y), c, uStrength);
}`,
};
