export const WEAVE_SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_phase;
uniform float u_aspect;
uniform float u_wide;

const vec3 C_OCHRE = vec3(0.90196078, 0.27450980, 0.14901961); // #E64626
const vec3 C_TINT = vec3(0.92100000, 0.51200000, 0.43300000);
const vec3 C_WHITE = vec3(0.95686275, 0.95294118, 0.96078431);

// Shape of the sheet at one position along its length:
// centre line, half width, and the cosine and sine of its twist.
vec4 frame(float x, float phase) {
  float centre = 0.10 * sin(2.2 * x + phase) + 0.04 * sin(4.6 * x - phase + 1.0);
  float width = 0.27 + 0.06 * sin(3.0 * x - phase + 0.6);
  float twist = 2.7 * x + 0.5 * sin(1.6 * x + phase) + phase;
  return vec4(centre, width, cos(twist), sin(twist));
}

void main() {
  float phase = u_phase;
  vec2 p = (v_uv - 0.5) * 2.0 * vec2(u_aspect, 1.0);
  // On the wide canvas the sheet runs the full length of the strip and lies
  // flatter, so it still clears the top and bottom edges.
  float tilt = 0.32 / u_aspect;
  p = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * p;

  // The sheet dissolves at both ends, well inside the frame.
  float reach = 0.74 * u_aspect;
  float ends = 1.0 - smoothstep(reach - 0.32, reach, abs(p.x));
  float e = 0.004;
  vec4 f0 = frame(p.x, phase);
  vec4 f1 = frame(p.x + e, phase);

  // Thirty-two parallel lines drawn across one twisting sheet. Where the
  // sheet turns edge-on the lines gather and cross, then fan out again.
  vec3 col = vec3(0.0);
  for (int i = 0; i < 32; i++) {
    float v = float(i) / 31.0 * 2.0 - 1.0;
    float bow = 0.35 * (1.0 - v * v);
    float y0 = f0.x + f0.y * (v * f0.z + bow * f0.w);
    float y1 = f1.x + f1.y * (v * f1.z + bow * f1.w);
    float slope = (y1 - y0) / e;
    float dist = abs(p.y - y0) / sqrt(1.0 + slope * slope);

    float depth = v * f0.w - bow * f0.z;
    float light = 0.30 + 0.70 * smoothstep(-1.0, 1.0, depth);
    float core = exp(-pow(dist / 0.0022, 2.0));
    float glow = 0.22 * exp(-dist / 0.011);

    col += mix(C_OCHRE, C_TINT, light * 0.6) * (core + glow) * light * 0.75;
    col += C_WHITE * core * pow(light, 4.0) * 0.12;
  }
  col *= ends;

  // Crossings add light; rescale instead of clipping so the hue never shifts.
  float peak = max(col.r, max(col.g, col.b));
  col /= max(1.0, peak);
  gl_FragColor = vec4(col, clamp(peak, 0.0, 1.0));
}
`;