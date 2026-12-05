export const RING_SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_phase;
uniform float u_aspect;
uniform float u_wide;

const vec3 C_RED = vec3(0.90196078, 0.27450980, 0.14901961);
const vec3 C_ORANGE = vec3(0.90196078, 0.27450980, 0.14901961);
const vec3 C_AMBER = vec3(0.92100000, 0.51200000, 0.43300000);
const vec3 C_WHITE = vec3(0.95686275, 0.95294118, 0.96078431);

void main() {
  float phase = u_phase;
  vec2 p = (v_uv - 0.5) * 2.0 * vec2(u_aspect, 1.0);
  float d = length(p);
  float a = atan(p.y, p.x);
  vec3 col = vec3(0.0);

  // Seven translucent veils share one loop. Each has a glowing crest on one
  // side and dissolves to nothing on the other. Its width is signed, so the
  // crest swings from the outside of the ring to the inside and the veil
  // folds over itself. Every harmonic travels at its own speed and direction,
  // so the shape keeps reforming instead of turning as one rigid object.
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float s = fi * 1.618;
    float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    float swell = 0.72 + 0.28 * sin(phase + s * 2.3);

    float centre = 0.60
      + 0.042 * sin(2.0 * a + s * 2.1 + dir * phase)
      + 0.028 * sin(3.0 * a + s * 3.7 - dir * phase) * swell
      + 0.016 * sin(5.0 * a + s * 5.3 + 2.0 * dir * phase);
    float w = 0.062 * sin(3.0 * a + s * 4.4 - dir * phase) * swell
            + 0.030 * sin(2.0 * a + s * 1.3 + 2.0 * dir * phase)
            + 0.012 * sin(7.0 * a + s - phase);
    float aw = max(abs(w), 0.003);
    float side = w < 0.0 ? -1.0 : 1.0;

    // t runs 0 at the dissolving side to 1 at the crest.
    // The crest sits exactly at centre + w, so it stays one unbroken line
    // while the veil's width passes through zero at a fold.
    float x = side * (d - centre - w);
    float t = 1.0 + x / (2.0 * aw);
    float tc = clamp(t, 0.0, 1.0);

    float fold = smoothstep(0.003, 0.022, aw);
    float body = pow(tc, 1.8) * (1.0 - smoothstep(0.0, 0.010, x));
    float crest = exp(-pow(x / 0.0045, 2.0)) + 0.35 * exp(-abs(x) / 0.018);
    float threads = pow(0.5 + 0.5 * sin(t * (26.0 + fi * 4.0) + a * 2.0 + s), 6.0) * body;
    float light = 0.30 + 0.70 * pow(0.5 + 0.5 * sin(a + s * 2.9 + dir * phase), 1.5);

    col += mix(C_RED, C_ORANGE, tc * 0.7) * body * fold * light * 0.26;
    col += C_ORANGE * threads * fold * light * 0.10;
    col += mix(C_ORANGE, C_AMBER, 0.5) * crest * light * 0.42;
    col += C_WHITE * exp(-pow(x / 0.0022, 2.0)) * light * 0.07;
  }

  // Overlaps add light; rescale instead of clipping so the hue never shifts.
  float peak = max(col.r, max(col.g, col.b));
  col /= max(1.0, peak);
  gl_FragColor = vec4(col, clamp(peak, 0.0, 1.0));
}
`;