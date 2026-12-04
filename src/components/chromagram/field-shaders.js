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
void main() {
  float angle = 0.009 * sin(u_phase) + 0.002 * sin(u_phase + a_seed * 0.37);
  mat2 rotation = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
  vec2 p = a_pos;
  p *= 1.0 + 0.0018 * sin(u_phase + a_seed * 0.61);
  p = rotation * p + vec2(0.015, -0.016);
  vec2 normal = rotation * a_normal;
  float width = a_width * 1.35;
  float edge = width + 0.85;
  p += normal * a_side * edge * (2.0 / u_resolution);
  gl_Position = vec4(p, 0.0, 1.0);
  v_edge = a_side * edge;
  v_width = width;
  float activity = 0.94 + 0.06 * cos(u_phase - a_along * 6.283185 + a_seed);
  v_color = a_color * activity;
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