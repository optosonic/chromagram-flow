const SEGMENTS = 768;
const WIDTH_STEPS = 24;

export function buildLiquidRingMesh() {
  const vertices = new Float32Array((SEGMENTS + 1) * (WIDTH_STEPS + 1) * 2);
  const indices = new Uint16Array(SEGMENTS * WIDTH_STEPS * 6);
  let v = 0, k = 0;
  for (let i = 0; i <= SEGMENTS; i++) {
    for (let j = 0; j <= WIDTH_STEPS; j++) {
      vertices[v++] = i / SEGMENTS * Math.PI * 2;
      vertices[v++] = j / WIDTH_STEPS * 2 - 1;
    }
  }
  for (let i = 0; i < SEGMENTS; i++) {
    for (let j = 0; j < WIDTH_STEPS; j++) {
      const a = i * (WIDTH_STEPS + 1) + j;
      const b = a + WIDTH_STEPS + 1;
      indices.set([a, b, a + 1, a + 1, b, b + 1], k);
      k += 6;
    }
  }
  return { vertices, indices };
}