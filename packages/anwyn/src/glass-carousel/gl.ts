// Draws the pictures on a strip whose sides curl, with WebGL 2.
import { RISE, TURN, type Curl } from "./strip";

/** Upright bands a picture is cut into. Each is straight; together they make the curve. */
const BANDS = 96;

// Each picture is a mesh, bent as strip.ts says. It is 1 px larger all round, to leave room for smooth edges.
const VERTEX = `#version 300 es
uniform vec2 room;
uniform vec3 curl;
uniform vec3 card;
out vec2 at;
out float near;
void main() {
  vec2 corner = vec2(float(gl_VertexID / 2) / ${BANDS}.0, float(gl_VertexID % 2)) * 2.0 - 1.0;
  at = corner * (card.yz * 0.5 + 1.0);
  float x = card.x + at.x;
  float turn = max(0.0, (abs(x) - curl.x) / curl.y);
  float held = min(turn, ${TURN});
  float bent = min(abs(x), curl.x) + curl.y * (sin(held) + (turn - held) * cos(held));
  near = 1.0 - cos(held);
  vec2 seen = vec2(sign(x) * mix(abs(x), bent, min(1.0, curl.z)), at.y * (1.0 + ${RISE} * curl.z * near));
  near *= sign(x) * curl.z;
  gl_Position = vec4(seen / (room * 0.5), 0.0, 1.0);
}`;

// Glass bends blue a little more than red, so the colours part where it's thickest.
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform vec3 card;
uniform vec4 bed;
uniform float radius;
uniform float shown;
in vec2 at;
in float near;
out vec4 colour;
float inside(vec2 p) {
  vec2 q = abs(p) - card.yz * 0.5 + radius;
  float away = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  return clamp(0.5 - away / max(fwidth(away), 1e-4), 0.0, 1.0);
}
vec3 look(vec2 p) {
  return texture(picture, vec2(p.x, -p.y) / card.yz + 0.5, -0.5).rgb;
}
void main() {
  // Five looks from red to blue, so the colours part softly instead of showing three pictures.
  vec2 part = vec2(near * 2.2, at.y * abs(near) * 0.005);
  vec3 middle = look(at);
  vec3 warm = look(at + part * 0.5);
  vec3 cool = look(at - part * 0.5);
  vec3 seen = vec3(
    (look(at + part).r + warm.r + middle.r) / 3.0,
    (warm.g + middle.g * 2.0 + cool.g) / 4.0,
    (look(at - part).b + cool.b + middle.b) / 3.0);
  // One outline for all of them: a coloured rim would look like a glow.
  colour = mix(vec4(bed.rgb * bed.a, bed.a), vec4(seen, 1.0), shown) * inside(at);
}`;

export interface Painter {
  /** Makes a texture. Null if the browser won't hand the picture's pixels over. */
  load: (picture: TexImageSource) => WebGLTexture | null;
  drop: (texture: WebGLTexture) => void;
  /** Starts a frame. Sizes in CSS px. */
  begin: (width: number, height: number, curl: Curl, radius: number) => void;
  /** Draws one picture with its middle at `at` from the middle of the window. */
  card: (at: number, width: number, height: number, texture: WebGLTexture | null, shown: number) => void;
  /** The colour of a picture that hasn't loaded, as RGBA bytes. */
  setBed: (rgba: ArrayLike<number>) => void;
  dispose: () => void;
}

/** Null where WebGL 2 isn't to be had. */
export function createPainter(canvas: HTMLCanvasElement): Painter | null {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // it goes with the program
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const spot = (name: string): WebGLUniformLocation | null => gl.getUniformLocation(program, name);
  const at = {
    room: spot("room"),
    curl: spot("curl"),
    card: spot("card"),
    bed: spot("bed"),
    radius: spot("radius"),
    shown: spot("shown"),
  };
  // Keeps the squeezed sides from blurring.
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");

  return {
    load(picture) {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      } catch {
        gl.deleteTexture(texture);
        return null; // a picture from elsewhere, without CORS
      }
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return texture;
    },
    drop(texture) {
      gl.deleteTexture(texture);
    },
    begin(width, height, curl, radius) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(at.room, width, height);
      gl.uniform3f(at.curl, curl.flat, curl.radius, curl.amount);
      gl.uniform1f(at.radius, radius);
    },
    card(x, width, height, texture, shown) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform3f(at.card, x, width, height);
      gl.uniform1f(at.shown, texture ? shown : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (BANDS + 1) * 2);
    },
    setBed(rgba) {
      gl.uniform4f(at.bed, rgba[0] / 255, rgba[1] / 255, rgba[2] / 255, rgba[3] / 255);
    },
    dispose() {
      gl.deleteProgram(program);
    },
  };
}
