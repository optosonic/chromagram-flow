const TAU = Math.PI * 2;
const WHITE = [1, 1, 1];
const PEACH = [246 / 255, 198 / 255, 147 / 255];
const MAROON = [58 / 255, 3 / 255, 3 / 255];
const DEEP_RED = [139 / 255, 0, 0];
const BRIGHT_RED = [1, 46 / 255, 28 / 255];
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// Each stroke is a strip of triangles, not a full-screen distance-field loop.
// The exported master therefore keeps subpixel lines without softening the geometry.
export function buildSigilGeometry() {
  const vertices = [];
  function stroke(points, width, color, energy, seed, closed = false) {
    const last = points.length - 1;
    const normals = points.map((p, i) => {
      const before = points[i === 0 ? (closed ? last - 1 : 0) : i - 1];
      const after = points[i === last ? (closed ? 1 : last) : i + 1];
      const dx = after[0] - before[0], dy = after[1] - before[1];
      const length = Math.hypot(dx, dy) || 1;
      return [-dy / length, dx / length];
    });
    function vertex(i, side) {
      const p = points[i], n = normals[i], light = energy * (p[2] ?? 1);
      vertices.push(p[0], p[1], n[0], n[1], side, width,
        color[0] * light, color[1] * light, color[2] * light, seed, i / last);
    }
    for (let i = 0; i < last; i++) {
      vertex(i, -1); vertex(i, 1); vertex(i + 1, -1);
      vertex(i + 1, -1); vertex(i, 1); vertex(i + 1, 1);
    }
  }
  function ring(radius, width, color, energy, seed, warp = 0.0013) {
    const count = radius > 0.4 ? 640 : 320;
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const a = i / count * TAU;
      const r = radius + warp * (0.65 * Math.sin(a * 3 + seed) + 0.35 * Math.cos(a * 7 - seed));
      return [Math.cos(a) * r, Math.sin(a) * r, 0.87 + 0.13 * Math.cos(a * 2 + seed)];
    });
    stroke(points, width, color, energy, seed, true);
  }
  function radial(angle, from, to, width, color, energy, seed) {
    const c = Math.cos(angle), s = Math.sin(angle);
    stroke([[c * from, s * from], [c * to, s * to]], width, color, energy, seed);
  }
  // Fixed concentric colour order from the user's ring reference.
  // Whites are distinct bands, never the bright end of an amber gradient.
  const rings = [
    [0.018, 0.7, MAROON, 1], [0.033, 0.7, DEEP_RED, 1],
    [0.050, 0.9, BRIGHT_RED, 1], [0.068, 0.65, DEEP_RED, 1],
    [0.085, 0.85, WHITE, 0.85], [0.103, 0.8, MAROON, 1],
    [0.122, 0.75, DEEP_RED, 1], [0.140, 1.0, BRIGHT_RED, 1],
    [0.158, 0.75, DEEP_RED, 1], [0.178, 0.95, WHITE, 0.85],
    [0.197, 0.8, MAROON, 1], [0.216, 0.9, DEEP_RED, 1],
    [0.231, 1.2, BRIGHT_RED, 1], [0.247, 2.4, WHITE, 0.95],
    [0.264, 0.9, MAROON, 1], [0.281, 0.65, DEEP_RED, 0.8],
    [0.433, 0.9, MAROON, 1], [0.453, 1.2, DEEP_RED, 1],
    [0.470, 0.8, WHITE, 0.65], [0.485, 1.7, BRIGHT_RED, 1],
    [0.502, 1.0, DEEP_RED, 1], [0.518, 1.1, MAROON, 1],
    [0.536, 1.3, WHITE, 0.8], [0.550, 0.8, MAROON, 1],
    [0.566, 1.6, BRIGHT_RED, 1], [0.580, 0.95, DEEP_RED, 1],
    [0.598, 1.1, MAROON, 1], [0.615, 0.8, DEEP_RED, 1],
    [0.634, 1.3, BRIGHT_RED, 1], [0.649, 2.5, WHITE, 0.95],
    [0.665, 0.9, MAROON, 1], [0.681, 1.6, DEEP_RED, 1],
    [0.701, 1.8, BRIGHT_RED, 1], [0.731, 0.95, DEEP_RED, 1],
    [0.763, 2.3, WHITE, 0.85], [0.780, 0.9, MAROON, 1],
    [0.813, 1.0, DEEP_RED, 1], [0.837, 0.75, MAROON, 1],
  ];
  rings.forEach(([r, width, color, energy], i) => {
    ring(r, width, color, energy, i + 3, r < 0.28 ? 0.0004 : 0.0013);
    if (r > 0.43) ring(r + 0.006, 0.35, color, energy * 0.24, i + 3);
  });

  // Fine, interwoven circuit paths occupy the annulus, not floating dust.
  for (let j = 0; j < 19; j++) {
    const phase = j * 0.37;
    const points = Array.from({ length: 601 }, (_, i) => {
      const a = i / 600 * TAU;
      const lobes = 5 + j % 3;
      const r = 0.365 + j * 0.003 + 0.104 * Math.cos(lobes * a + phase)
        + 0.029 * Math.sin(3 * a - phase * 1.7) + 0.012 * Math.sin(9 * a + phase * 0.4);
      const theta = a + 0.035 * Math.sin(a * 4 + phase);
      return [r * Math.cos(theta), r * Math.sin(theta), 0.7 + 0.3 * Math.cos(a + phase) ** 2];
    });
    stroke(points, j % 5 === 0 ? 0.7 : 0.4,
      j % 6 === 0 ? WHITE : j % 3 === 0 ? PEACH : DEEP_RED,
      j % 5 === 0 ? 0.34 : 0.24, 60 + j, true);
  }

  // Unequal hairline rays and the prominent horizontal/vertical reticle.
  for (let j = 0; j < 76; j++) {
    const angle = j / 76 * TAU + (hash(j + 6) - 0.5) * 0.045;
    radial(angle, 0.19 + hash(j + 9) * 0.08, 0.54 + hash(j + 21) * 0.4,
      0.35, j % 4 === 0 ? PEACH : DEEP_RED, 0.10 + hash(j + 2) * 0.12, 100 + j);
  }
  for (let j = 0; j < 8; j++) {
    const angle = j * TAU / 8;
    radial(angle, 0.015, j % 2 === 0 ? 0.55 : 0.52, j % 2 === 0 ? 1.0 : 0.6,
      WHITE, j % 2 === 0 ? 0.72 : 0.43, 190 + j);
    if (j % 2 === 0) radial(angle, 0.55, 0.92, 0.45, DEEP_RED, 0.5, 190 + j);
  }

  // Dotted radial antennae, including closely spaced triplets on the axes.
  const angles = [0, 0.065, 0.26, 0.48, 0.72, 0.82, 1.12, 1.32, 1.53,
    1.57, 1.61, 1.78, 2.03, 2.27, 2.35, 2.42, 2.76, 3.08, 3.14,
    3.20, 3.45, 3.68, 3.92, 4.03, 4.25, 4.48, 4.65, 4.71, 4.77,
    4.92, 5.22, 5.42, 5.51, 5.66, 5.85, 6.21];
  angles.forEach((angle, j) => {
    const start = 0.56 + hash(j + 33) * 0.2;
    const end = Math.min(0.995, start + 0.12 + hash(j + 8) * 0.18);
    const axis = Math.abs(Math.sin(angle * 2)) < 0.15;
    for (let r = start; r < end; r += 0.012) {
      radial(angle, r, r + (axis ? 0.006 : 0.0045), axis ? 1.35 : 0.9,
        axis ? WHITE : j % 3 === 0 ? PEACH : BRIGHT_RED,
        (axis ? 0.85 : 0.65) * (1 - 0.3 * (r - start) / (end - start)), 240 + j);
    }
    if (j % 3 === 0) {
      for (let r = 0.29; r < 0.55; r += 0.017) {
        radial(angle, r, r + 0.005, 0.7, WHITE, 0.36, 240 + j);
      }
    }
  });

  function bezierChain(segments) {
    const points = [];
    segments.forEach(([p0, p1, p2, p3], index) => {
      for (let i = index ? 1 : 0; i <= 100; i++) {
        const t = i / 100, s = 1 - t;
        points.push([s ** 3 * p0[0] + 3 * s * s * t * p1[0] + 3 * s * t * t * p2[0] + t ** 3 * p3[0],
          s ** 3 * p0[1] + 3 * s * s * t * p1[1] + 3 * s * t * t * p2[1] + t ** 3 * p3[1]]);
      }
    });
    return points;
  }
  const antenna = bezierChain([
    [[-0.14, -0.55], [-0.15, -0.37], [-0.03, -0.32], [0.08, -0.28]],
    [[0.08, -0.28], [0.26, -0.20], [0.22, 0.25], [0.36, 0.33]],
    [[0.36, 0.33], [0.57, 0.41], [0.48, 0.63], [0.57, 0.73]],
    [[0.57, 0.73], [0.65, 0.84], [0.79, 0.78], [0.91, 0.80]],
  ]);
  const ear = bezierChain([
    [[0.15, 0.13], [0.27, 0.18], [0.31, 0.36], [0.48, 0.41]],
    [[0.48, 0.41], [0.62, 0.46], [0.76, 0.40], [0.76, 0.56]],
    [[0.76, 0.56], [0.76, 0.73], [0.57, 0.64], [0.62, 0.52]],
    [[0.62, 0.52], [0.66, 0.42], [0.47, 0.38], [0.39, 0.30]],
  ]);
  [1, -1].forEach((direction) => {
    for (let j = 0; j < 5; j++) {
      const offset = (j - 2) * 0.009;
      [antenna, ear].forEach((path, kind) => {
        const points = path.map(([x, y]) => [direction * (x + offset), direction * (y + offset * 0.7)]);
        stroke(points, j === 2 ? 0.9 : 0.45, j === 2 ? PEACH : j === 0 ? BRIGHT_RED : DEEP_RED,
          j === 2 ? 0.65 : 0.4, 310 + j + kind * 9);
        if (j === 0 && kind === 1) {
          for (let i = 0; i < points.length - 2; i += 7) {
            stroke([points[i], points[i + 2]], 1.1, WHITE, 0.55, 340);
          }
        }
      });
    }
  });
  return new Float32Array(vertices);
}