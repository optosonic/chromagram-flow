export const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_time;

float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453123); }

vec3 ramp(float x) {
  vec3 c1 = vec3(0.28, 0.03, 0.00);
  vec3 c2 = vec3(1.00, 0.34, 0.02);
  vec3 c3 = vec3(1.00, 0.71, 0.24);
  vec3 c4 = vec3(1.00, 0.98, 0.88);
  vec3 c = mix(c1, c2, smoothstep(0.00, 0.26, x));
  c = mix(c, c3, smoothstep(0.26, 0.60, x));
  c = mix(c, c4, smoothstep(0.60, 1.00, x));
  return c;
}

float glow(float d, float r, float w) {
  float x = (d - r) / w;
  return exp(-x * x);
}

void main() {
  vec2 p = (v_uv - 0.5) * 2.0;
  float d = length(p);
  float t = u_time;

  float rot = t * 0.05;
  float ca = cos(rot);
  float sa = sin(rot);
  vec2 q = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
  float a = atan(q.y, q.x);

  float e = 0.0;

  /* core */
  e += exp(-d * d * 3200.0) * 2.60;
  e += exp(-d * d * 320.0) * 0.80;
  e += exp(-d * d * 26.0) * 0.15;
  e += exp(-d * d * 4.5) * 0.05;

  /* inner rings */
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    float r = 0.030 + fi * 0.0190 + sin(t * (0.65 + fi * 0.08) + fi * 1.7) * 0.0018;
    float w = 0.0014 + 0.0011 * mod(fi, 2.0);
    float seg = 0.5 + 0.5 * sin(a * (4.0 + mod(fi, 4.0) * 5.0) + t * (0.8 + fi * 0.14));
    float mask = mix(1.0, smoothstep(0.2, 0.9, seg), step(0.45, mod(fi, 3.0)));
    e += glow(d, r, w) * mask * (0.85 - fi * 0.045);
  }

  /* mid rings */
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    float r = 0.232 + fi * 0.0295;
    float pulse = 0.55 + 0.45 * sin(t * (0.45 + fi * 0.09) + fi * 2.2);
    float seg = 0.5 + 0.5 * sin(a * (10.0 + mod(fi, 5.0) * 6.0) - t * (0.35 + fi * 0.05));
    float mask = mix(1.0, smoothstep(0.30, 0.95, seg), step(0.4, mod(fi, 2.0)));
    e += glow(d, r, 0.0019) * mask * (0.42 - fi * 0.028) * pulse;
  }

  /* radial spokes */
  float spokes = pow(abs(sin(a * 30.0)), 55.0);
  float span = smoothstep(0.05, 0.22, d) * (1.0 - smoothstep(0.60, 0.98, d));
  e += spokes * span * 0.28;

  /* travelling data dashes */
  float dashAngle = pow(abs(sin(a * 60.0)), 90.0);
  float travel = fract(d * 11.0 - t * 0.85);
  float dash = smoothstep(0.55, 0.85, travel) * (1.0 - smoothstep(0.88, 1.0, travel));
  e += dashAngle * dash * smoothstep(0.12, 0.30, d) * (1.0 - smoothstep(0.72, 0.98, d)) * 0.80;

  /* fluid filaments with travelling nodes */
  for (int k = 0; k < 6; k++) {
    float fk = float(k);
    float ph = hash11(fk + 1.7) * 6.2831;
    float base = 0.34 + fk * 0.098;
    float amp = (0.016 + 0.020 * hash11(fk + 4.3)) * smoothstep(0.05, 0.90, d);
    float f1 = 2.0 + 2.0 * hash11(fk + 7.1);
    float f2 = 3.0 + 3.0 * hash11(fk + 2.9);
    float sp = 0.30 + 0.35 * hash11(fk + 5.5);
    float wob = sin(a * f1 + t * sp + ph) * amp
              + sin(a * f2 - t * sp * 1.4 + ph * 1.9) * amp * 0.45;
    float r = base + wob;
    float w = 0.0030 + 0.0022 * hash11(fk + 9.4);
    e += glow(d, r, w) * (0.40 - fk * 0.035);
    float node = pow(max(0.0, sin(a * 2.0 - t * (0.9 + sp) + ph)), 24.0);
    e += glow(d, r, w * 4.0) * node * 0.55;
  }

  /* outer halo */
  e += glow(d, 0.965, 0.0045) * (0.30 + 0.22 * sin(t * 0.8));
  e += exp(-d * d * 1.2) * 0.015;

  vec3 col = ramp(clamp(e, 0.0, 1.0)) * e;
  col *= 1.0 - smoothstep(0.88, 1.0, d) * 0.85;
  gl_FragColor = vec4(col, 1.0);
}
`;

export const BLUR_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_step;

void main() {
  vec3 sum = vec3(0.0);
  float wsum = 0.0;
  for (int i = -5; i <= 5; i++) {
    float fi = float(i);
    float w = exp(-fi * fi * 0.09);
    sum += texture2D(u_tex, v_uv + u_step * fi).rgb * w;
    wsum += w;
  }
  gl_FragColor = vec4(sum / wsum, 1.0);
}
`;

export const COMPOSITE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform sampler2D u_scene;
uniform sampler2D u_bloom;
uniform sampler2D u_glow;

void main() {
  vec3 base = texture2D(u_scene, v_uv).rgb;
  vec3 near = texture2D(u_bloom, v_uv).rgb;
  vec3 far = texture2D(u_glow, v_uv).rgb;

  vec3 c = base + near * 0.55 + far * 0.85;
  c = vec3(1.0) - exp(-c * 1.2);

  float r = length(v_uv - 0.5) * 1.41421;
  c *= 1.0 - smoothstep(0.62, 1.32, r) * 0.75;

  gl_FragColor = vec4(c, 1.0);
}
`;