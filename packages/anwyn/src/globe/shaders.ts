// The world on the ball, from photographs: ground, clouds and their shadows, city lights, and the air over it all.
// Colours are light, not screen values, until the last lines.

const HEAD = `#version 300 es
precision highp float;`;

export const VERTEX = `${HEAD}
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0., 1.); }`;

export const WORLD = `${HEAD}
uniform sampler2D uSmall, uDay, uClouds, uLights, uHeight;
uniform vec2 uMiddle;
uniform float uRadius, uSunlit, uSharp, uDrift;
uniform mat3 uAxes;
uniform vec3 uSun;
out vec4 oOut;
const float PI = 3.14159265;
const vec3 AIR = vec3(.045, .115, .25);
const vec3 VEIL = vec3(.012, .025, .05);

float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 through(vec3 depth, float mu) { return exp(-depth * (1. / (max(mu, 0.) + .055) - 1. / 1.055)); }
vec3 film(vec3 c) { c = pow(1. - exp(-c * 2.5), vec3(1. / 2.2)); return mix(c, c * c * (3. - 2. * c), .4); }
float cover(float c) { return pow(c, 1.45) * .96; }

void main() {
  vec2 p = (gl_FragCoord.xy - uMiddle) / uRadius;
  float r = length(p);
  vec3 sunV = uSun * uAxes;
  vec2 way = p / max(r, 1e-4);

  // Outside: a thin bright line of air on the side that has the day.
  float edge = dot(way, sunV.xy);
  float edgeMu = mix(max(.1, edge * .6 + .4), edge, uSunlit);
  float lit = smoothstep(-.15, .45, edgeMu);
  float halo = lit * (exp(-max(0., r - 1.) * 95.) * .62 + exp(-max(0., r - 1.) * 34.) * .06) * (1. - smoothstep(1.05, 1.11, r));
  vec3 rim = film(vec3(.22, .42, .72) * through(AIR * .5, edgeMu) * 1.1);
  vec4 outside = vec4(rim * halo, halo);
  float inside = clamp((1. - r) * uRadius + .5, 0., 1.);
  if (inside <= 0.) { oOut = outside; return; }

  vec3 n = vec3(p, sqrt(max(1e-4, 1. - r * r)));
  vec3 e = normalize(uAxes * n);
  vec2 uv = vec2(atan(e.x, e.z) / (2. * PI) + .5, acos(clamp(e.y, -1., 1.)) / PI);
  // Where the map's two edges meet the steps would say it's very far away, and a seam would show.
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= round(dx.x); dy.x -= round(dy.x);

  float high = dot(e, uSun);
  float mu = mix(max(.1, high * .6 + .4), high, uSunlit);
  // The way to the sun along the ground, on the map.
  float flatness = sqrt(max(0., 1. - high * high));
  vec3 east = normalize(vec3(e.z, 0., -e.x) + 1e-5), north = cross(e, east);
  vec2 toSun = vec2(dot(uSun, east) / (2. * PI * max(.08, length(e.xz))), -dot(uSun, north) / PI) / max(flatness, .05);

  vec3 ground = textureGrad(uSmall, uv, dx, dy).rgb;
  float cloud = 0., shadow = 0., puff = 1., slope = 0.;
  vec3 lamps = vec3(0.);
  if (uSharp > 0.) {
    vec3 day = textureGrad(uDay, uv, dx, dy).rgb;
    vec2 sky = uv - vec2(uDrift, 0.);
    float c = textureGrad(uClouds, sky, dx, dy).r;
    float toward = textureGrad(uClouds, sky + toSun * flatness * .011 / (max(mu, 0.) + .35), dx, dy).r;
    cloud = cover(c) * uSharp;
    shadow = cover(toward) * uSharp * .5;
    puff = 1. + (c - toward) * .55 * flatness * uSharp;
    slope = (textureGrad(uHeight, uv - toSun * .004, dx, dy).r - textureGrad(uHeight, uv + toSun * .004, dx, dy).r) * uSharp;
    ground = mix(ground, day, uSharp);

    float night = (1. - smoothstep(-.12, .02, mu)) * uSunlit;
    if (night > 0.) {
      float l = textureGrad(uLights, uv, dx, dy).r, glow = textureGrad(uLights, uv, dx * 7. + 1e-6, dy * 7. + 1e-6).r;
      lamps = mix(vec3(1., .55, .22), vec3(1., .86, .64), l) * (pow(l, 2.) * 1.25 + pow(glow, 1.6) * .1);
      lamps *= night * (1. - cloud * .85) * uSharp;
    }
  }
  float water = smoothstep(.3, .65, (ground.b - ground.r) / (ground.b + ground.r + .002)) * (1. - cloud);
  // As a camera sees it: calmer greens, and nothing but ice and cloud near white.
  float grey = dot(ground, vec3(.3, .59, .11));
  ground = mix(vec3(grey), ground, .86) * mix(.66, 1., smoothstep(.35, .75, grey));

  // Low light brings the mountains out. They don't catch it once the sun has gone.
  float up = smoothstep(-.02, .06, mu);
  float direct = max(0., mu) * up;
  float hill = clamp(direct + slope * 2.8 * flatness * up, direct * .25, direct * 1.6 + .05);
  vec3 sun = through(AIR, mu), sky = vec3(.03, .04, .06) * smoothstep(-.12, .3, mu) + vec3(.0016, .0018, .0024);
  vec3 c = ground * (sun * hill * (1. - shadow * (1. - cloud)) + sky);
  c = mix(c, .82 * (sun * direct * puff + sky), cloud);

  // The sun on the water, spread wide by the waves.
  float shine = max(0., dot(e, normalize(uSun + uAxes[2])));
  c += sun * water * direct * (pow(shine, 260.) * .16 + pow(shine, 34.) * .055);

  // The air between: hardly there straight down, a pale line at the edge.
  float path = 1. / (n.z + .1);
  vec3 clear = exp(-VEIL * path);
  float veil = smoothstep(-.06, .4, mu) * .75;
  c = c * clear + (1. - clear) * veil * through(AIR * .5, mu) + lamps;

  c = film(c) + (grain(gl_FragCoord.xy) - .5) / 255.;
  oOut = mix(outside, vec4(clamp(c, 0., 1.), 1.), inside);
}`;
