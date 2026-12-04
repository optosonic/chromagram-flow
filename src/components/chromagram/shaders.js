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
uniform sampler2D u_bloom;
uniform sampler2D u_glow;

void main() {
  // Preserve the sharp stroke master. Diffusion belongs behind the lines.
  vec3 base = texture2D(u_scene, v_uv).rgb;
  vec3 near = texture2D(u_bloom, v_uv).rgb;
  vec3 far = texture2D(u_glow, v_uv).rgb;
  vec2 p = (v_uv - 0.5) * 2.0 - vec2(0.015, -0.016);
  float r2 = dot(p, p);
  vec3 halo = vec3(0.075, 0.003, 0.003) * exp(-r2 / 0.065);
  vec3 heart = vec3(0.58) * exp(-r2 / 0.0025);
  // A black ground and restrained diffusion keep red and white bands separate.
  vec3 c = halo + heart + base + near * 0.48 + far * 0.22;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;