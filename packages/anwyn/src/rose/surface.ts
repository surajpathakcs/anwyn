// A surface is a flat set of points, each with a position, a normal and its shading.

export interface Surface {
  n: number;
  albedo: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  nz: Float32Array;
  ao: Float32Array;
  petal?: Int16Array; // which petal each point belongs to, on the head
  dry?: Float32Array; // how early each point dries as it withers, 0 → 1 (edges and tips first)
}

export function surface(n: number, albedo: number): Surface {
  const f = () => new Float32Array(n);
  return { n, albedo, x: f(), y: f(), z: f(), nx: f(), ny: f(), nz: f(), ao: new Float32Array(n).fill(1) };
}

/** Normals for a rows × cols grid of points, from the neighbours on each side. */
export function fillNormals(s: Surface, rows: number, cols: number) {
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const row = j * cols;
      const a = row + Math.min(i + 1, cols - 1);
      const b = row + Math.max(i - 1, 0);
      const c = Math.min(j + 1, rows - 1) * cols + i;
      const d = Math.max(j - 1, 0) * cols + i;
      const ux = s.x[a] - s.x[b];
      const uy = s.y[a] - s.y[b];
      const uz = s.z[a] - s.z[b];
      const vx = s.x[c] - s.x[d];
      const vy = s.y[c] - s.y[d];
      const vz = s.z[c] - s.z[d];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      s.nx[row + i] = nx / len;
      s.ny[row + i] = ny / len;
      s.nz[row + i] = nz / len;
    }
  }
}
