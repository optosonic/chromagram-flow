// Shared by the line mesh and its moving particle trails. All temporal
// frequencies are integers so seeking and looped exports stay deterministic.
export const FLOW_MOTION = `
const float TAU = 6.28318530718;
vec2 flowPosition(vec2 position, float seed, float phase) {
  float radius = length(position);
  float theta = atan(position.y, position.x);
  vec2 radial = position / max(radius, 0.0001);
  vec2 tangent = vec2(-radial.y, radial.x);
  float ring = 1.0 - step(50.0, seed);
  float filament = step(50.0, seed) * (1.0 - step(100.0, seed));
  float antenna = step(300.0, seed);
  // Circular bands breathe as circles, rather than melting into blobs.
  float displacement = ring * radius * (0.012 * sin(phase)
    + 0.007 * sin(phase * 2.0 + seed * 0.26));
  displacement += filament * (0.022 * sin(theta * 3.0 + phase + seed * 0.19)
    + 0.012 * cos(theta * 5.0 - phase * 2.0 + seed * 0.07));
  displacement += antenna * 0.012 * sin(position.y * 7.0 + phase + seed * 0.13);
  vec2 p = position + radial * displacement;
  p += tangent * filament * 0.018 * sin(theta * 4.0 - phase + seed * 0.23);
  float turn = ring * 0.025 * sin(phase + seed * 0.21)
    + filament * 0.13 * sin(phase) + antenna * 0.025 * sin(phase);
  float c = cos(turn), s = sin(turn);
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  return p + vec2(0.015, -0.016);
}
`;