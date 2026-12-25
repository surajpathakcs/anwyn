/** The most things (branches, ridges) one drawing can have. */
export const MOST = 14;

export const VERTEX = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uSize;     // CSS px
uniform float uPixel;   // drawing px for each CSS px
uniform float uTime, uStrength;
uniform vec4 uSeed;
uniform vec3 uC[4];
uniform vec4 uText;     // the text's middle and half its size, in CSS px
uniform vec2 uLimit;    // how light the ground behind it has to be, and 1 for at least, -1 for at most
uniform vec4 uA[${String(MOST)}], uB[${String(MOST)}];
uniform int uCount;
out vec4 oOut;
float hash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
const mat2 TURN = mat2(.8, .6, -.6, .8);
float fbm(vec2 p) {
  float sum = 0., amp = .5;
  for (int i = 0; i < 5; i++) { sum += noise(p) * amp; p = TURN * p * 2.03 + 17.3; amp *= .5; }
  return sum / .97;
}
`;

// Behind the text the light is held on its own side of 4.5 to 1, as WCAG counts it, whatever the kind and colours.
const TAIL = `
vec3 toLight(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
/** As it is up to half of the room there is, and from there ever slower towards the end of it. */
float bent(float x, float room) {
  float half_ = max(room * .5, .0005);
  return x < half_ ? x : half_ + half_ * (1. - exp((half_ - x) / half_));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uPixel - gl_FragCoord.y) / uPixel;
  vec3 c = clamp(scene(p), 0., 1.);
  vec2 off = max(abs(p - uText.xy) - uText.zw, 0.);
  float near = 1. - smoothstep(16., 130., length(off));
  if (near > 0. && uText.z > 0.) {
    vec3 l = toLight(c);
    float lum = dot(l, vec3(.2126, .7152, .0722));
    vec3 held = l;
    // Bent towards the limit, not cut off at it: what's light and dark behind the text stays so, only less.
    if (uLimit.y > 0.) {
      float room = max(1. - uLimit.x, .001), wanted = 1. - bent(1. - lum, room);
      // As much more of its own colour as it can hold, and white for the rest.
      held = min(l * wanted / max(lum, .001), 1.);
      float got = dot(held, vec3(.2126, .7152, .0722));
      held += (1. - held) * max(0., wanted - got) / max(1. - got, .001);
    } else held = l * bent(lum, uLimit.x) / max(lum, .0001);
    c = toScreen(mix(l, held, near));
  }
  // Two throws of a die for each pixel, so that no step between two shades can be seen.
  float die = hash(gl_FragCoord.xy + 7.) + hash(gl_FragCoord.xy + 91.) - 1.;
  oOut = vec4(c + die / 255., 1.);
}`;

export const fragment = (scene: string): string => HEAD + scene + TAIL;

/** Relative luminance of a colour in bytes, as WCAG has it. */
export function luminance(r: number, g: number, b: number): number {
  const [x, y, z] = [r, g, b].map((n) => {
    const c = n / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

/** A little over 4.5, for what rounding to bytes takes away. */
const RATIO = 4.65;
/** How light the ground has to be for text of this luminance, and on which side of it. */
export function limitFor(ink: number): [light: number, side: 1 | -1] {
  // Whichever way has more room: below about 0.18 the ground has to be light.
  if (ink < 0.179) return [Math.min(1, RATIO * (ink + 0.05) - 0.05), 1];
  return [Math.max(0, (ink + 0.05) / RATIO - 0.05), -1];
}

/**
 * The same for text of several colours. Dark and light text can't have the same ground, wherever it lies: `clash` says
 * that there are both, and the limit is then for those that cover more.
 */
export function limitOf(inks: readonly { light: number; much: number }[]): {
  limit: [light: number, side: 1 | -1];
  clash: boolean;
} {
  const all = inks.map(({ light, much }) => ({ limit: limitFor(light), much }));
  const [dark, light] = [1, -1].map((side) => all.filter(({ limit }) => limit[1] === side));
  const sum = (some: typeof all): number => some.reduce((total, { much }) => total + much, 0);
  const isDark = sum(dark) >= sum(light);
  const limits = (isDark ? dark : light).map(({ limit }) => limit[0]);
  return {
    limit: isDark ? [Math.max(0, ...limits), 1] : [Math.min(...limits), -1],
    clash: dark.length > 0 && light.length > 0,
  };
}
