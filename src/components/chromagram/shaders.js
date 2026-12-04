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

#define TAU 6.283185307

float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453123); }

vec3 ramp(float x) {
  vec3 c1 = vec3(0.34, 0.05, 0.00);
  vec3 c2 = vec3(1.00, 0.36, 0.00);
  vec3 c3 = vec3(1.00, 0.72, 0.28);
  vec3 c4 = vec3(1.00, 0.98, 0.88);
  vec3 c = mix(c1, c2, smoothstep(0.00, 0.24, x));
  c = mix(c, c3, smoothstep(0.24, 0.58, x));
  c = mix(c, c4, smoothstep(0.58, 1.00, x));
  return c;
}

float glow(float d, float r, float w) {
  float x = (d - r) / w;
  return exp(-x * x);
}

/* distance to the nearest spoke of an n-fold radial fan */
float spokes(float a, float n, float w) {
  float k = a * n / TAU + 0.5;
  float dist = abs(fract(k) - 0.5) * 2.0;
  float x = dist / w;
  return exp(-x * x);
}

void main() {
  vec2 p = (v_uv - 0.5) * 2.0;
  float d = length(p);
  float t = u_time;

  float rot = t * 0.012;
  float ca = cos(rot);
  float sa = sin(rot);
  vec2 q = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
  float a = atan(q.y, q.x);

  float e = 0.0;

  /* --- hot core --- */
  e += glow(d, 0.0, 0.0030) * 1.70;
  e += glow(d, 0.0, 0.0110) * 0.60;
  e += glow(d, 0.0, 0.0520) * 0.10;

  /* --- dense inner ring cluster --- */
  for (int i = 0; i < 22; i++) {
    float fi = float(i);
    float r = 0.026 + fi * 0.0112 + sin(t * 0.16 + fi * 0.55) * 0.0011;
    float w = 0.0009 + 0.0005 * mod(fi, 2.0);
    float amp = 0.26 + 0.58 * pow(abs(sin(fi * 0.72 + 0.4)), 3.0);
    float seg = smoothstep(0.12, 0.92, 0.5 + 0.5 * sin(a * (6.0 + mod(fi, 3.0) * 4.0) + t * 0.10 + fi));
    float mask = mix(1.0, seg, step(0.62, mod(fi, 3.0)));
    e += glow(d, r, w) * amp * mask;
  }

  /* --- mid rings: solid, segmented and dotted --- */
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float r = 0.300 + fi * 0.0460 + sin(t * 0.10 + fi * 1.3) * 0.0018;
    float w = 0.0012 + 0.0008 * mod(fi, 2.0);
    float amp = 0.20 + 0.34 * pow(abs(sin(fi * 1.13 + 0.9)), 2.0);
    float seg = smoothstep(0.22, 0.88, 0.5 + 0.5 * sin(a * (14.0 + mod(fi, 4.0) * 6.0) - t * 0.08));
    float mask = mix(1.0, seg, step(0.52, mod(fi, 2.0)));
    float dotted = 0.18 + 0.82 * smoothstep(0.35, 0.75, fract(a * 9.5493));
    float dots = mix(1.0, dotted, step(2.5, mod(fi, 4.0)));
    e += glow(d, r, w) * amp * mask * dots;
  }

  /* --- radial spokes --- */
  float radial = smoothstep(0.018, 0.070, d) * (1.0 - smoothstep(0.880, 0.985, d));
  float fineSpokes = spokes(a, 108.0, 0.26);
  float majorSpokes = spokes(a, 12.0, 0.045);
  e += fineSpokes * radial * 0.075;
  e += majorSpokes * radial * 0.130;

  /* --- tick marks drifting slowly outward along the spokes --- */
  float ticks = smoothstep(0.60, 0.72, fract(d * 40.0 - t * 0.045));
  float tickBand = smoothstep(0.10, 0.18, d) * (1.0 - smoothstep(0.80, 0.93, d));
  e += fineSpokes * ticks * tickBand * 0.30;
  e += majorSpokes * ticks * tickBand * 0.38;

  /* --- fluid filaments --- */
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    float ph = hash11(fk + 2.3) * TAU;
    float base = 0.360 + fk * 0.130;
    float amp = 0.012 + 0.016 * hash11(fk + 5.1);
    float f1 = 3.0 + 3.0 * hash11(fk + 8.7);
    float f2 = 6.0 + 4.0 * hash11(fk + 1.1);
    float sp = 0.045 + 0.050 * hash11(fk + 4.4);
    float wob = sin(a * f1 + t * sp + ph) * amp
              + sin(a * f2 - t * sp * 0.8 + ph * 1.7) * amp * 0.35;
    float r = base + wob;
    float w = 0.0016 + 0.0012 * hash11(fk + 7.7);
    e += glow(d, r, w) * (0.26 + 0.22 * hash11(fk + 3.3));
    float node = pow(max(0.0, sin(a - t * 0.16 + ph)), 44.0);
    e += glow(d, r, w * 3.2) * node * 0.42;
  }

  /* --- particle trails on slow wavy orbits --- */
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float R = 0.520 + fk * 0.115;
    float A = 0.018 + 0.020 * hash11(fk + 6.1);
    float ph = hash11(fk + 9.2) * TAU;
    float dir = mod(fk, 2.0) < 1.0 ? 1.0 : -1.0;
    float om = (0.120 + 0.080 * hash11(fk + 2.2)) * dir;
    float head = ph + t * om;
    float path = R + A * sin(a * 3.0 + ph * 2.0 + t * 0.035);
    float da = mod(head - a, TAU);
    float trail = exp(-da * 2.0);
    e += glow(d, path, 0.0015) * 0.09;
    e += glow(d, path, 0.0018) * trail * 0.75;
    e += glow(d, path, 0.0090) * trail * 0.16;
    e += glow(d, path, 0.0035) * pow(max(0.0, cos(a - head)), 420.0) * 1.20;
  }

  /* --- outer halo --- */
  e += glow(d, 0.972, 0.0022) * (0.22 + 0.08 * sin(t * 0.20));
  e += glow(d, 0.940, 0.0009) * 0.09;

  vec3 col = ramp(clamp(e, 0.0, 1.0)) * e;
  col *= 1.0 - smoothstep(0.950, 1.0, d) * 0.92;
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
    float w = exp(-fi * fi * 0.11);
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

  vec3 c = base + near * 0.24 + far * 0.26;
  c = vec3(1.0) - exp(-c * 1.25);

  float r = length(v_uv - 0.5) * 1.41421;
  c *= 1.0 - smoothstep(0.88, 1.48, r) * 0.28;

  gl_FragColor = vec4(c, 1.0);
}
`;