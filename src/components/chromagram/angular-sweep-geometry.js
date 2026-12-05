const COUNT = 34;
const MARGIN = 0.03;
const FLOATS = 9;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const TRIANGLES = [0, 1, 2, 0, 2, 3];

const clamp01 = (x) => Math.min(Math.max(x, 0), 1);
const smooth = (a, b, x) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

// A run of upright panes whose size, spacing and facing all change along the
// run, as in the reference: wide face-on panes with stepped tops on the left,
// tall edge-on slivers in the middle, and panes on the right that hang from
// above and stop along a steep, flattening arc. A slow wave travels through
// tops, feet and facing so the stack flows instead of sliding as one block.
export function buildAngularSweep(phase) {
  const panes = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const roll = 0.03 * Math.sin(phase);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  for (let index = 0; index < COUNT; index++) {
    const t = index / (COUNT - 1);
    const u = 2 * t - 1;
    // Wide spacing at both ends, tightly packed through the middle.
    const centerX = 0.62 * (0.70 * u + 0.30 * u * u * u) + 0.03 * Math.sin(phase + t * 2.8);
    const top = -0.15 + 0.90 * smooth(0.05, 0.95, t) + 0.05 * Math.sin(phase + t * 4.0);
    const s = clamp01((t - 0.45) / 0.55);
    const bottom = -0.80 + 1.02 * (1 - Math.pow(1 - s, 2.2)) + 0.05 * Math.sin(phase + t * 5.0 + 1.0);
    const turn = 0.25 + 0.95 * Math.sin((Math.PI / 2) * Math.min(t / 0.6, 1))
               - 0.30 * Math.pow(Math.max(t - 0.6, 0) / 0.4, 2);
    const yaw = turn + 0.16 * Math.sin(phase + t * 3.0);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const halfW = 0.20 - 0.08 * t;
    const halfH = (top - bottom) / 2;
    const centerY = (top + bottom) / 2;
    const centerZ = -0.17 + 0.34 * t;
    const shear = 0.03 + 0.10 * (1 - t);
    // Left panes dissolve downwards, right panes dissolve upwards.
    const fade = smooth(0.55, 0.8, t) - (1 - smooth(0.35, 0.55, t));
    const light = 0.42 + 0.58 * Math.exp(-Math.pow((t - 0.62 - 0.12 * Math.sin(phase)) / 0.40, 2));
    panes.push(CORNERS.map(([sx, syn]) => {
      const localX = sx * (halfW + MARGIN);
      const localY = syn * (halfH + MARGIN);
      const x = centerX + localX * cy;
      const y = centerY + localY + localX * shear;
      const w = 4 - (centerZ + localX * sy);
      const px = (x * cr - y * sr) * 4 / w;
      const py = (x * sr + y * cr) * 4 / w;
      minX = Math.min(minX, px); maxX = Math.max(maxX, px);
      minY = Math.min(minY, py); maxY = Math.max(maxY, py);
      return [px, py, w, localX, localY, light, halfW, halfH, fade];
    }));
  }
  // Fit the whole stack, halo included, leaving black on every square edge.
  const fit = 1.64 / Math.max(maxX - minX, maxY - minY);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const vertices = new Float32Array(COUNT * 6 * FLOATS);
  let offset = 0;
  for (const pane of panes) {
    for (const corner of TRIANGLES) {
      const v = pane[corner];
      vertices.set([(v[0] - cx) * fit, (v[1] - cy) * fit, ...v.slice(2)], offset);
      offset += FLOATS;
    }
  }
  return { vertices, fit, floats: FLOATS };
}