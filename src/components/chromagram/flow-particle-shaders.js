import { FLOW_MOTION } from "@/components/chromagram/flow-motion";

export const FLOW_VERT = `
precision highp float;
attribute vec4 a_route;
attribute float a_tail;
attribute vec3 a_color;
uniform float u_phase;
uniform float u_resolution;
varying vec3 v_color;
varying float v_opacity;
${FLOW_MOTION}
void main() {
  float radius = a_route.x;
  float seed = a_route.y;
  float angle = a_route.z * TAU + u_phase * a_route.w
    - a_tail * 0.16 * a_route.w;
  float warp = radius < 0.28 ? 0.0004 : 0.0013;
  float r = radius + warp * (0.65 * sin(angle * 3.0 + seed)
    + 0.35 * cos(angle * 7.0 - seed));
  float theta = angle;
  if (seed >= 50.0) {
    float j = seed - 60.0;
    float offset = j * 0.37;
    r = radius + 0.104 * cos((5.0 + mod(j, 3.0)) * angle + offset)
      + 0.029 * sin(angle * 3.0 - offset * 1.7)
      + 0.012 * sin(angle * 9.0 + offset * 0.4);
    theta += 0.035 * sin(angle * 4.0 + offset);
  }
  vec2 position = flowPosition(vec2(cos(theta), sin(theta)) * r, seed, u_phase);
  gl_Position = vec4(position, 0.0, 1.0);
  gl_PointSize = mix(6.5, 1.8, a_tail) * u_resolution / 1706.0;
  v_color = a_color;
  v_opacity = 0.92 * pow(1.0 - a_tail, 1.5);
}
`;

export const FLOW_FRAG = `
precision highp float;
varying vec3 v_color;
varying float v_opacity;
void main() {
  float distanceToCenter = length(gl_PointCoord - 0.5) * 2.0;
  float alpha = (1.0 - smoothstep(0.25, 1.0, distanceToCenter)) * v_opacity;
  gl_FragColor = vec4(v_color * alpha, alpha);
}
`;