// Draws a picture bent by a sheet, with WebGL 2.
import type { Sheet } from "./sheet";

const VERTEX = `#version 300 es
in vec2 at;
out vec2 uv;
void main() {
  uv = vec2(at.x * 0.5 + 0.5, 0.5 - at.y * 0.5);
  gl_Position = vec4(at, 0.0, 1.0);
}`;

// Each pixel shows what the sheet has carried to it. Four samples keep the edges of the letters smooth where
// they're squeezed together.
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform sampler2D sheet;
uniform vec2 size;
uniform vec4 grid;
uniform float strength;
in vec2 uv;
out vec4 colour;
vec4 carried(vec2 at) {
  vec2 offset = texture(sheet, at * grid.xy + grid.zw).xy;
  return texture(picture, at - offset * strength / size);
}
void main() {
  vec2 a = dFdx(uv) * 0.25 + dFdy(uv) * 0.125;
  vec2 b = dFdy(uv) * 0.25 - dFdx(uv) * 0.125;
  colour = 0.25 * (carried(uv + a) + carried(uv - a) + carried(uv + b) + carried(uv - b));
}`;

export interface Painter {
  /** Replaces the picture. False if the browser won't hand its pixels over. */
  setPicture: (picture: HTMLCanvasElement) => boolean;
  /** Draws the picture, `width` by `height` CSS px, as the sheet carries it. */
  draw: (sheet: Sheet, width: number, height: number, strength: number) => void;
  dispose: () => void;
}

/** Null where WebGL 2 isn't to be had. */
export function createPainter(canvas: HTMLCanvasElement): Painter | null {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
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
  gl.bindAttribLocation(program, 0, "at");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = (unit: number, name: string): WebGLTexture => {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
    return made;
  };
  const picture = texture(0, "picture");
  const offsets = texture(1, "sheet");
  const at = {
    size: gl.getUniformLocation(program, "size"),
    grid: gl.getUniformLocation(program, "grid"),
    strength: gl.getUniformLocation(program, "strength"),
  };

  return {
    setPicture(source) {
      gl.activeTexture(gl.TEXTURE0);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        return true;
      } catch {
        return false; // a picture from elsewhere, without CORS
      }
    },
    draw(sheet, width, height, strength) {
      const { cols, rows, cell } = sheet;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE1);
      // Half floats, which can be blended between everywhere.
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, cols, rows, 0, gl.RG, gl.FLOAT, sheet.offsets);
      gl.uniform2f(at.size, width, height);
      // The point at x lies at x / cell, whose texel has its middle half a texel further.
      gl.uniform4f(at.grid, width / cell / cols, height / cell / rows, 0.5 / cols, 0.5 / rows);
      gl.uniform1f(at.strength, strength);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(picture);
      gl.deleteTexture(offsets);
      gl.deleteBuffer(corners);
      gl.deleteProgram(program);
    },
  };
}
