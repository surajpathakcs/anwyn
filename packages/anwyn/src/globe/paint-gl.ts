import { smallMap, type PHOTOS } from "./photo";
import { evenSun } from "./plain";
import { VERTEX, WORLD } from "./shaders";
import type { Axes, Vec } from "./sphere";

type Name = "small" | (typeof PHOTOS)[number];
const NAMES: readonly Name[] = ["small", "day", "clouds", "lights", "height"];

export interface Look {
  view: Axes;
  /** Null is even light, from over your left shoulder. */
  sun: Vec | null;
  /** From the small photograph at 0 to the sharp ones at 1. */
  sharp: number;
  /** How far the clouds have gone round, 0 to 1. */
  drift: number;
}
export interface GlobeGL {
  /** Takes a sharp photograph to the graphics card. */
  photo(name: Name, picture: ImageBitmap): void;
  /** Sizes in device pixels. */
  draw(width: number, height: number, radius: number, look: Look): void;
  dispose(): void;
}

/**
 * Starts the world on a canvas. Building the program can take a graphics card seconds, so it's done beside the page: ask
 * what this returns once a frame, until it's no longer undefined. Null if there's no way.
 */
export function prepareGlobeGL(canvas: HTMLCanvasElement): (() => GlobeGL | null | undefined) | null {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl || gl.isContextLost()) return null;
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  const made = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, WORLD],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
    // It goes when the program does.
    gl.deleteShader(shader);
  }
  gl.bindAttribLocation(made, 0, "aPos");
  gl.linkProgram(made);
  return () => {
    if (gl.isContextLost()) return null;
    if (beside && !(gl.getProgramParameter(made, beside.COMPLETION_STATUS_KHR) as boolean)) return undefined;
    return (gl.getProgramParameter(made, gl.LINK_STATUS) as boolean) ? start(gl, made) : null;
  };
}

function start(gl: WebGL2RenderingContext, program: WebGLProgram): GlobeGL {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.BLEND);
  gl.useProgram(program);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

  const at = Object.fromEntries(
    ["uMiddle", "uRadius", "uSunlit", "uAxes", "uSun", "uSharp", "uDrift"].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  );
  // What looks along the ground near the edge of the world would blur without this.
  const slant = gl.getExtension("EXT_texture_filter_anisotropic");
  const most = slant ? Math.min(4, gl.getParameter(slant.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) : 1;
  const textures = NAMES.map((name, unit) => {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    // A black pixel until there's more.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (slant) gl.texParameterf(gl.TEXTURE_2D, slant.TEXTURE_MAX_ANISOTROPY_EXT, most);
    gl.uniform1i(gl.getUniformLocation(program, `u${name[0].toUpperCase()}${name.slice(1)}`), unit);
    return made;
  });
  const pick = (name: Name): void => gl.activeTexture(gl.TEXTURE0 + NAMES.indexOf(name));

  pick("small");
  const { width, height, data } = smallMap();
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.SRGB8_ALPHA8,
    width,
    height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    data as Uint8Array<ArrayBuffer>,
  );
  gl.generateMipmap(gl.TEXTURE_2D);

  return {
    photo(name, picture) {
      pick(name);
      // Colours are kept as light, so that they mix as light does; the greys take a byte.
      const [kept, given] = name === "day" ? [gl.SRGB8_ALPHA8, gl.RGBA] : [gl.R8, gl.RED];
      gl.texImage2D(gl.TEXTURE_2D, 0, kept, given, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    draw(w, h, radius, { view, sun, sharp, drift }) {
      const [right, up, out] = view;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(at.uMiddle, w / 2, h / 2);
      gl.uniform1f(at.uRadius, radius);
      gl.uniform1f(at.uSunlit, sun ? 1 : 0);
      gl.uniform1f(at.uSharp, sharp);
      gl.uniform1f(at.uDrift, drift);
      gl.uniformMatrix3fv(at.uAxes, false, [...right, ...up, ...out]);
      gl.uniform3fv(at.uSun, sun ?? evenSun(view));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      if (gl.isContextLost()) return;
      for (const tex of textures) gl.deleteTexture(tex);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    },
  };
}
