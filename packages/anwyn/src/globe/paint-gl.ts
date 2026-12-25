import type { Axes, Vec } from "./sphere";
import { drawFlat } from "./flat";
import { HEIGHT, MAP, VERTEX, WORLD } from "./shaders";

/** The colours the world is painted in, in the order of `COLOURS`, as 0 to 1 per channel. */
export type Paints = readonly Vec[];
export const COLOURS = ["sea", "shelf", "land", "forest", "sand", "stone", "ice", "night", "dusk", "air"] as const;
const IN_MAP = ["uSea", "uShelf", "uLandC", "uForest", "uSand", "uStone", "uIce"];

export interface GlobeGL {
  /** Paints the map again in other colours. */
  colours(paints: Paints): void;
  /** Sizes in device pixels. `sun` null is even light, from over your left shoulder. */
  draw(width: number, height: number, radius: number, view: Axes, sun: Vec | null): void;
  dispose(): void;
}

function program(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const made = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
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
  return made;
}

function texture(gl: WebGL2RenderingContext, source: HTMLCanvasElement | readonly [number, number]): WebGLTexture {
  const made = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (source instanceof HTMLCanvasElement) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
  } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, source[0], source[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  if (source instanceof HTMLCanvasElement)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return made;
}

/**
 * Starts the world on a canvas, with a map `width` px wide. Building the programs can take a graphics card seconds, so
 * it's done beside the page: ask what this returns once a frame, until it's no longer undefined. Null if there's no way.
 */
export function prepareGlobeGL(
  canvas: HTMLCanvasElement,
  width: number,
  paints: Paints,
): (() => GlobeGL | null | undefined) | null {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl || gl.isContextLost()) return null;
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  const programs = [HEIGHT, MAP, WORLD].map((source) => program(gl, source));
  return () => {
    const made = programs.filter((one) => one !== null);
    if (made.length < 3 || gl.isContextLost()) return null;
    if (beside && !made.every((one) => gl.getProgramParameter(one, beside.COMPLETION_STATUS_KHR) as boolean))
      return undefined;
    if (!made.every((one) => gl.getProgramParameter(one, gl.LINK_STATUS) as boolean)) return null;
    return start(gl, made as [WebGLProgram, WebGLProgram, WebGLProgram], width, paints);
  };
}

function start(
  gl: WebGL2RenderingContext,
  [toHeight, toMap, world]: [WebGLProgram, WebGLProgram, WebGLProgram],
  width: number,
  paints: Paints,
): GlobeGL | null {
  const flat = drawFlat(width);
  if (!flat) return null;

  const size = [width, width / 2] as const;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const [land, ground, height, colour, slope] = [flat.land, flat.ground, size, size, size].map((s) => texture(gl, s));
  // The canvases have done their part: some browsers keep the memory of one that's only been forgotten.
  flat.land.width = flat.ground.width = 0;

  const bind = (which: WebGLProgram, textures: Record<string, WebGLTexture>): void => {
    gl.useProgram(which);
    Object.entries(textures).forEach(([name, tex], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(gl.getUniformLocation(which, name), unit);
    });
  };
  const bake = (targets: readonly WebGLTexture[], run: () => void): void => {
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    targets.forEach((tex, i) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
    });
    gl.drawBuffers(targets.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    gl.viewport(0, 0, size[0], size[1]);
    run();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(frame);
  };
  gl.disable(gl.BLEND);
  bake([height], () => bind(toHeight, { uLand: land, uGround: ground }));

  const at = Object.fromEntries(
    ["uMiddle", "uRadius", "uSunlit", "uAxes", "uSun", "uNight", "uDusk", "uAir"].map((name) => [
      name,
      gl.getUniformLocation(world, name),
    ]),
  );
  const paint = (next: Paints): void => {
    bake([colour, slope], () => {
      bind(toMap, { uLand: land, uGround: ground, uHeight: height });
      gl.uniform2f(gl.getUniformLocation(toMap, "uStep"), 1 / size[0], 1 / size[1]);
      IN_MAP.forEach((name, i) => gl.uniform3fv(gl.getUniformLocation(toMap, name), next[i]));
    });
    bind(world, { uColour: colour, uSlope: slope });
    for (const unit of [0, 1]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    gl.uniform3fv(at.uNight, next[7]);
    gl.uniform3fv(at.uDusk, next[8]);
    gl.uniform3fv(at.uAir, next[9]);
  };
  paint(paints);

  return {
    colours: paint,
    draw(w, h, radius, view, sun) {
      const [right, up, out] = view;
      const light = sun ?? right.map((n, i) => -0.42 * n + 0.45 * up[i] + 0.79 * out[i]);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(at.uMiddle, w / 2, h / 2);
      gl.uniform1f(at.uRadius, radius);
      gl.uniform1f(at.uSunlit, sun ? 1 : 0);
      gl.uniformMatrix3fv(at.uAxes, false, [...right, ...up, ...out]);
      gl.uniform3fv(at.uSun, light);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      if (gl.isContextLost()) return;
      for (const tex of [land, ground, height, colour, slope]) gl.deleteTexture(tex);
      for (const made of [toHeight, toMap, world]) gl.deleteProgram(made);
      gl.deleteBuffer(buffer);
    },
  };
}
