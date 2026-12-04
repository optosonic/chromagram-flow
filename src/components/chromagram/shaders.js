export const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const BLUR_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_step;

void main() {
  vec4 sum = vec4(0.0);
  float wsum = 0.0;
  for (int i = -5; i <= 5; i++) {
    float fi = float(i);
    float w = exp(-fi * fi * 0.11);
    sum += texture2D(u_tex, v_uv + u_step * fi) * w;
    wsum += w;
  }
  gl_FragColor = sum / wsum;
}
`;

export const COMPOSITE_FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_scene;
void main() {
  // No added light, tint, or tone mapping: preserve sRGB strokes on black.
  gl_FragColor = vec4(texture2D(u_scene, v_uv).rgb, 1.0);
}
`;