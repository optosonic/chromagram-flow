const COUNT = 36;
const HALF_WIDTH = 0.24;
const HALF_HEIGHT = 0.49;
const MARGIN = 0.065;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const TRIANGLES = [0, 1, 2, 0, 2, 3];

// A finite stack of identical upright panes. Only their rigid transforms vary;
// there is no continuous curtain, displaced field, or off-screen continuation.
export function buildAngularSweep(phase) {
  const panes = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const roll = 0.055 * Math.sin(phase);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  for (let index = 0; index < COUNT; index++) {
    const t = index / (COUNT - 1);
    const rise = t * t * (3 - 2 * t);
    const yaw = 0.14 + 1.08 * t + 0.30 * Math.sin(phase + t * 1.8);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const centerX = -0.68 + 1.36 * t + 0.085 * Math.sin(phase + t * 2.8);
    const centerY = -0.48 + 0.96 * rise + 0.075 * Math.sin(phase + t * 3.2);
    const centerZ = -0.17 + 0.34 * t + 0.060 * Math.cos(phase + t * 2.4);
    const light = 0.42 + 0.58 * Math.exp(-Math.pow((t - 0.62 - 0.12 * Math.sin(phase)) / 0.40, 2));
    const corners = CORNERS.map(([sx, sySign]) => {
      const localX = sx * (HALF_WIDTH + MARGIN);
      const localY = sySign * (HALF_HEIGHT + MARGIN);
      const x = centerX + localX * cy;
      const y = centerY + localY + localX * 0.035;
      const z = centerZ + localX * sy;
      const w = 4 - z;
      const px = (x * cr - y * sr) * 4 / w;
      const py = (x * sr + y * cr) * 4 / w;
      minX = Math.min(minX, px); maxX = Math.max(maxX, px);
      minY = Math.min(minY, py); maxY = Math.max(maxY, py);
      return [px, py, w, localX, localY, light];
    });
    panes.push(corners);
  }
  // Fit the OUTERMOST pane and its local halo, not just the bright spine.
  // Recomputed at every phase, leaving at least 8% black on all square edges.
  const fit = 1.64 / Math.max(maxX - minX, maxY - minY);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const dx = 0.009 * Math.sin(phase), dy = 0.009 * Math.cos(phase);
  const vertices = new Float32Array(COUNT * 6 * 6);
  let offset = 0;
  for (const pane of panes) {
    for (const corner of TRIANGLES) {
      const [x, y, w, localX, localY, light] = pane[corner];
      vertices.set([(x - cx) * fit + dx, (y - cy) * fit + dy, w, localX, localY, light], offset);
      offset += 6;
    }
  }
  return { vertices, fit };
}