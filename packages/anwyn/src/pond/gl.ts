/** WebGL for the pond: compile, buffers, textures, uniforms, draw, dispose. Uses DOM types only. */

const VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D uImage;
uniform sampler2D uSurface;
uniform vec2 uRefract;
uniform vec4 uGrid;
uniform float uHasImage;
uniform vec3 uTint;
uniform float uTintAmount;
uniform vec3 uGlint;
uniform float uGlintAmount;
uniform vec3 uShade;
uniform float uShadeAmount;
varying vec2 vUv;

const vec3 L = vec3(-0.37, -0.49, 0.79);

void main() {
  vec4 s = texture2D(uSurface, vUv * uGrid.xy + uGrid.zw);
  vec2 slope = (vec2(s.r, s.a) - 0.5) * 2.0;
  vec3 n = normalize(vec3(-slope * 0.9, 1.0));
  vec3 h = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = max(pow(max(dot(n, h), 0.0), 90.0) - pow(h.z, 90.0), 0.0);
  float glint = clamp(spec * 6.0, 0.0, 1.0) * uGlintAmount;
  float shade = clamp((L.z - dot(n, L)) * 3.0, 0.0, 1.0) * uShadeAmount;
  if (uHasImage > 0.5) {
    vec2 uv = clamp(vUv + slope * uRefract, 0.0, 1.0);
    vec3 c = texture2D(uImage, uv).rgb;
    c = mix(c, uTint, uTintAmount);
    c = mix(c, uShade, shade);
    c += uGlint * glint;
    gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
  } else {
    float a = glint + shade * (1.0 - glint);
    gl_FragColor = vec4(uGlint * glint + uShade * shade * (1.0 - glint), a);
  }
}`;

/** The colours and amounts the shader uses; colours are 0..1 per channel. */
export interface PondLook {
  tint: readonly [number, number, number];
  tintAmount: number;
  glint: readonly [number, number, number];
  glintAmount: number;
  shade: readonly [number, number, number];
  shadeAmount: number;
}

export interface PondGL {
  /** Sets the drawing area, in device pixels. */
  viewport(width: number, height: number): void;
  /** Allocates the surface texture for a gw × gh grid (contents are undefined until `upload`). */
  allocSurface(gw: number, gh: number): void;
  /** Replaces the picture. Returns false if the browser refuses the pixels (a cross-origin image without CORS). */
  setImage(source: HTMLCanvasElement): boolean;
  setLook(look: PondLook): void;
  /** Largest bend of the picture, in uv units per axis. */
  setRefract(x: number, y: number): void;
  /**
   * Where the canvas sits on the surface grid: surface uv = canvas uv × (sx, sy) + (ox, oy). The grid has a
   * border cell each side and is a little larger than the canvas, so it isn't simply stretched over it.
   */
  setGrid(sx: number, sy: number, ox: number, oy: number): void;
  /** Uploads the slope bytes of the current grid. */
  upload(slopes: Uint8Array): void;
  draw(): void;
  /** Call on `webglcontextlost`: the GPU objects are gone, nothing draws until `restore`. */
  lose(): void;
  /** Rebuilds everything after a lost context was restored. Returns false if that fails. */
  restore(): boolean;
  dispose(): void;
  /** False after a context loss until `restore`. */
  readonly ok: boolean;
}

type Result = { gl: PondGL } | { error: "context" | "shader" };

interface Objects {
  program: WebGLProgram;
  vs: WebGLShader;
  fs: WebGLShader;
  buffer: WebGLBuffer;
  image: WebGLTexture;
  surface: WebGLTexture;
  u: Record<string, WebGLUniformLocation | null>;
}

const UNIFORMS = [
  "uImage",
  "uSurface",
  "uRefract",
  "uGrid",
  "uHasImage",
  "uTint",
  "uTintAmount",
  "uGlint",
  "uGlintAmount",
  "uShade",
  "uShadeAmount",
] as const;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function build(gl: WebGLRenderingContext): Objects | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const image = gl.createTexture();
  const surface = gl.createTexture();
  if (!vs || !fs) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (const name of UNIFORMS) u[name] = gl.getUniformLocation(program, name);
  gl.uniform1i(u.uImage, 0);
  gl.uniform1i(u.uSurface, 1);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  for (const [unit, texture] of [
    [gl.TEXTURE0, image],
    [gl.TEXTURE1, surface],
  ] as const) {
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  return { program, vs, fs, buffer, image, surface, u };
}

function destroy(gl: WebGLRenderingContext, o: Objects): void {
  gl.deleteTexture(o.image);
  gl.deleteTexture(o.surface);
  gl.deleteBuffer(o.buffer);
  gl.deleteProgram(o.program);
  gl.deleteShader(o.vs);
  gl.deleteShader(o.fs);
}

/**
 * Starts WebGL on a canvas. `hasImage` is image mode (opaque canvas, the shader draws the picture);
 * otherwise the canvas is transparent and only the light and shade are drawn.
 */
export function createPondGL(canvas: HTMLCanvasElement, hasImage: boolean): Result {
  const gl = canvas.getContext("webgl", {
    alpha: !hasImage,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
  });
  if (!gl) return { error: "context" };
  let o = build(gl);
  if (!o) return { error: "shader" };

  let gw = 0;
  let gh = 0;
  let look: PondLook | null = null;
  let rx = 0;
  let ry = 0;
  let grid: readonly [number, number, number, number] = [1, 1, 0, 0];
  let lost = false;
  let hasTexture = false;

  const applyLook = (): void => {
    if (!o || !look) return;
    gl.uniform3f(o.u.uTint, look.tint[0], look.tint[1], look.tint[2]);
    gl.uniform1f(o.u.uTintAmount, look.tintAmount);
    gl.uniform3f(o.u.uGlint, look.glint[0], look.glint[1], look.glint[2]);
    gl.uniform1f(o.u.uGlintAmount, look.glintAmount);
    gl.uniform3f(o.u.uShade, look.shade[0], look.shade[1], look.shade[2]);
    gl.uniform1f(o.u.uShadeAmount, look.shadeAmount);
  };
  const alloc = (): void => {
    if (!o || !gw) return;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, o.surface);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.LUMINANCE_ALPHA,
      gw,
      gh,
      0,
      gl.LUMINANCE_ALPHA,
      gl.UNSIGNED_BYTE,
      new Uint8Array(gw * gh * 2).fill(128),
    );
  };
  const init = (): void => {
    if (!o) return;
    gl.uniform1f(o.u.uHasImage, hasImage ? 1 : 0);
    gl.disable(gl.BLEND);
    applyLook();
    alloc();
  };
  init();

  return {
    gl: {
      get ok() {
        return !lost && o !== null;
      },
      viewport(width, height) {
        gl.viewport(0, 0, width, height);
      },
      allocSurface(w, h) {
        gw = w;
        gh = h;
        alloc();
      },
      setImage(source) {
        if (!o || lost) return true;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, o.image);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        } catch {
          return false; // SecurityError: tainted by a cross-origin image
        }
        hasTexture = true;
        return true;
      },
      setLook(next) {
        look = next;
        if (!lost) applyLook();
      },
      setRefract(x, y) {
        rx = x;
        ry = y;
      },
      setGrid(sx, sy, ox, oy) {
        grid = [sx, sy, ox, oy];
      },
      upload(slopes) {
        if (!o || lost || !gw) return;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, o.surface);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, slopes);
      },
      draw() {
        if (!o || lost || (hasImage && !hasTexture)) return;
        gl.uniform2f(o.u.uRefract, rx, ry);
        gl.uniform4f(o.u.uGrid, grid[0], grid[1], grid[2], grid[3]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      lose() {
        lost = true;
        o = null;
      },
      restore() {
        lost = false;
        hasTexture = false;
        o = build(gl);
        if (!o) return false;
        init();
        return true;
      },
      dispose() {
        if (o && !gl.isContextLost()) destroy(gl, o);
        o = null;
      },
    },
  };
}
