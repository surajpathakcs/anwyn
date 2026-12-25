import type { Kind } from "../types";

/** Colours: the paper, its shade, its light, the fibres in it. */
export const kind: Kind = {
  sharp: 0,
  source: `
/** The lie of the land that the sheets are cut along. */
float land(vec2 p) {
  vec2 q = p * vec2(.00125, .0017) + uSeed.xy * 70.;
  q += (vec2(noise(q * 1.4 + 9.), noise(q * 1.4 + 31.)) - .5) * .7;
  return noise(q + uTime * .0016) * .74 + noise(TURN * q * 2.1 + 5. - uTime * .002) * .26;
}
vec3 scene(vec2 p) {
  const float SHEETS = 9.;
  float h = land(p) * SHEETS;
  vec2 slope = vec2(land(p + vec2(3., 0.)), land(p + vec2(0., 3.))) * SHEETS - h;
  slope /= 3.;
  float steep = max(length(slope), .0035);
  vec2 up = slope / steep;
  // The lamp goes slowly to and fro above the sheets.
  float a = -2.15 + sin(uTime * .06) * .5, facing = dot(up, vec2(cos(a), sin(a)));
  float level = floor(h);
  // Px to the edge of the sheet that lies on this one, and from the edge of this one back.
  float over = (level + 1. - h) / steep, own = (h - level) / steep;
  float light = (level / SHEETS - .5) * .5;
  // A sheet's shadow falls on the one under it, long on the side away from the lamp and a thin line towards it.
  float far = mix(5., 30., smoothstep(-.6, .9, facing));
  light -= exp(-over / far) * mix(.34, .62, smoothstep(-.6, .9, facing)) + exp(-over / 2.2) * .2;
  // Its own cut edge catches the light on the other.
  light += exp(-own / 1.3) * .5 * smoothstep(.2, -.8, -facing) + exp(-own / 60.) * .1;
  // The last pixel of a sheet is part sheet and part what's under it, or its edge would have steps.
  float under = ((level - 1.) / SHEETS - .5) * .5 - mix(.34, .62, smoothstep(-.6, .9, facing)) - .2;
  light = mix(under, light, smoothstep(0., 1.3 / uPixel, own));
  light += (fbm(p * .0016 + uSeed.zw * 20. + vec2(uTime * .008, 0.)) - .5) * .5;
  vec2 g = p + level * 57.;
  light += (noise(g * .9) - .5) * .09 + (noise(g * 2.1) - .5) * .09 + (fbm(g * .05) - .5) * .12;
  // A few fibres, each a short bent line.
  vec2 cell = floor(g / 96.), f = fract(g / 96.) - .5;
  float one = hash(cell + uSeed.xy * 99.), t = one * 6.28;
  f = mat2(cos(t), sin(t), -sin(t), cos(t)) * (f - (vec2(hash(cell + 3.), hash(cell + 5.)) - .5) * .4);
  float line = abs(f.y - f.x * f.x * (one - .5) * 3.) * 96.;
  float fibre = (1. - smoothstep(.2, 1., line)) * (1. - smoothstep(.04, .17, abs(f.x))) * step(.55, one);
  vec3 c = light < 0. ? mix(uC[0], uC[1], min(1., -light * 1.25)) : mix(uC[0], uC[2], min(1., light * 1.8));
  c = mix(c, uC[3], fibre * .3);
  return mix(uC[0], c, uStrength);
}`,
};
