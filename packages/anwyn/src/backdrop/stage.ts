/**
 * The one WebGL canvas that every Backdrop on the page is drawn on, one after the other, each then copied to a canvas of
 * its own. However many there are, the browser is asked for one context.
 */
import { fragment, VERTEX } from "./shared";
import type { Kind } from "./types";

type Value = number | readonly number[];
export type Values = Record<string, Value>;
interface Program {
  made: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
  /** Undefined until the browser has built it. */
  works?: boolean;
}
export interface Stage {
  /** Draws a kind and gives the canvas it's on, at the bottom left. "wait" while it's being built, null if it can't. */
  draw(kind: Kind, width: number, height: number, values: Values): HTMLCanvasElement | "wait" | null;
}

let stage: (Stage & { close(): void }) | null = null;
const users = new Set<() => void>();

/** Joins the page's one drawing. `wake` is called when it has to be drawn again. Null without WebGL. */
export function joinStage(wake: () => void): { stage: () => Stage | null; leave: () => void } {
  users.add(wake);
  return {
    stage: () => (stage ??= open()),
    leave() {
      users.delete(wake);
      if (users.size) return;
      stage?.close();
      stage = null;
    },
  };
}

function open(): (Stage & { close(): void }) | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
    // It's copied from at once, but Safari can clear it before that.
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  const programs = new Map<string, Program>();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  canvas.width = canvas.height = 1;

  const build = (source: string): Program => {
    const made = gl.createProgram();
    for (const [type, text] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment(source)],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) continue;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(made, 0, "aPos");
    gl.linkProgram(made);
    return { made, at: {} };
  };
  const lost = (event: Event): void => {
    event.preventDefault();
    // Whoever is drawn next opens a new one.
    canvas.removeEventListener("webglcontextlost", lost);
    stage = null;
    for (const wake of users) wake();
  };
  canvas.addEventListener("webglcontextlost", lost);

  return {
    draw({ source }, width, height, values) {
      if (gl.isContextLost()) return "wait";
      let program = programs.get(source);
      if (!program) programs.set(source, (program = build(source)));
      const { made, at } = program;
      if (program.works === undefined) {
        if (beside && !(gl.getProgramParameter(made, beside.COMPLETION_STATUS_KHR) as boolean)) return "wait";
        program.works = gl.getProgramParameter(made, gl.LINK_STATUS) as boolean;
      }
      if (!program.works) return null;
      // Only ever larger: a new size costs more than the drawing.
      if (canvas.width < width) canvas.width = width;
      if (canvas.height < height) canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.useProgram(made);
      for (const [name, value] of Object.entries(values)) {
        const place = (at[name] ??= gl.getUniformLocation(made, name));
        if (name === "uCount") gl.uniform1i(place, value as number);
        else if (typeof value === "number") gl.uniform1f(place, value);
        else if (name === "uC") gl.uniform3fv(place, value);
        else if (value.length === 2) gl.uniform2fv(place, value);
        else gl.uniform4fv(place, value);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
    close() {
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
