import { FLOW_MOTION } from "@/components/chromagram/flow-motion";

export const FIELD_VERT = `
precision highp float;
attribute vec2 a_pos;
attribute vec2 a_normal;
attribute float a_side;
attribute float a_width;
attribute vec3 a_color;
attribute float a_seed;
attribute float a_along;
uniform float u_phase;
uniform float u_resolution;
varying vec3 v_color;
varying float v_edge;
varying float v_width;
${FLOW_MOTION}
void main() {
  vec2 p = flowPosition(a_pos, a_seed, u_phase);
  // Transform a neighboring point too, so the strip follows the moving curve.
  vec2 tangent = vec2(a_normal.y, -a_normal.x);
  vec2 next = flowPosition(a_pos + tangent * 0.001, a_seed, u_phase);
  vec2 direction = normalize(next - p);
  vec2 normal = vec2(-direction.y, direction.x);
  float width = a_width * 1.35;
  float edge = width + 0.85;
  p += normal * a_side * edge * (2.0 / u_resolution);
  gl_Position = vec4(p, 0.0, 1.0);
  v_edge = a_side * edge;
  v_width = width;
  float directionOfFlow = mod(a_seed, 2.0) * 2.0 - 1.0;
  float current = 0.5 + 0.5 * cos(a_along * TAU * 3.0
    - u_phase * directionOfFlow * 2.0 + a_seed * 0.41);
  float energy = 0.64 + 0.36 * pow(current, 3.0);
  v_color = a_color * energy;
}
`;

export const FIELD_FRAG = `
precision highp float;
varying vec3 v_color;
varying float v_edge;
varying float v_width;
void main() {
  float coverage = 1.0 - smoothstep(max(0.0, v_width - 0.65), v_width + 0.8, abs(v_edge));
  gl_FragColor = vec4(v_color * coverage, coverage);
}
`;