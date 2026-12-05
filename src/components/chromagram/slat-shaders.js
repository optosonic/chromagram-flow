export const SLAT_VERT = `
attribute vec3 a_pos;
attribute vec2 a_local;
attribute float a_light;
uniform float u_aspect;
varying vec2 v_local;
varying float v_light;
void main() {
  // Keeping clip W gives each separate pane perspective-correct shading.
  gl_Position = vec4(a_pos.x * a_pos.z / u_aspect, a_pos.y * a_pos.z, 0.0, a_pos.z);
  v_local = a_local;
  v_light = a_light;
}
`;

export const SLAT_SCENE_FRAG = `
precision highp float;
varying vec2 v_local;
varying float v_light;
uniform float u_pixel;
uniform float u_phase;

const vec3 C_DEEP = vec3(0.78431373, 0.23921569, 0.19607843);
const vec3 C_ORANGE = vec3(0.90980392, 0.47450980, 0.21176471);
const vec3 C_AMBER = vec3(0.96078431, 0.62745098, 0.35294118);
const vec3 C_WHITE = vec3(0.95686275, 0.95294118, 0.96078431);

void main() {
  vec2 p = v_local;
  // Identical rectangular frames, with square tops and a small machined
  // return at the lower-right corner, as in the repeated reference panes.
  float radius = p.y < 0.0 ? (p.x > 0.0 ? 0.105 : 0.012) : 0.003;
  vec2 q = abs(p) - vec2(0.24, 0.49) + radius;
  float distance = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
  float aa = max(u_pixel * 0.65, 0.00055);
  float inside = 1.0 - smoothstep(-aa, aa, distance);
  float edge = exp(-pow(distance / (0.0038 + aa * 0.55), 2.0));
  float halo = exp(-abs(distance) / 0.009) * 0.28
             + exp(-abs(distance) / 0.024) * 0.045;

  float right = smoothstep(0.10, 0.225, p.x);
  float top = smoothstep(0.473, 0.490, p.y);
  float bottom = 1.0 - smoothstep(-0.490, -0.473, p.y);
  float lowerLight = 1.0 - smoothstep(-0.36, 0.49, p.y);
  float corner = exp(-pow((p.x - 0.201) / 0.087, 2.0)
                     -pow((p.y + 0.424) / 0.123, 2.0));
  float movingReflection = exp(-pow((p.y - 0.40 * sin(u_phase) - p.x * 0.22) / 0.16, 2.0));
  float reflection = right * (0.24 + 0.76 * lowerLight + movingReflection * 0.24)
                   + top * 0.12 + bottom * 0.055 + 0.035;
  float rim = clamp((edge * 1.12 + halo) * reflection * v_light, 0.0, 1.0);
  float caustic = clamp((edge + halo * 0.55) * corner * v_light * 0.95, 0.0, 1.0);
  float body = inside * (0.014 + 0.022 * right + 0.024 * movingReflection * right) * v_light;

  vec3 color = C_DEEP * body;
  float alpha = body;
  vec3 reflectedColor = mix(C_ORANGE, C_AMBER, 0.36 * lowerLight);
  color = color * (1.0 - rim) + reflectedColor * rim;
  alpha += rim * (1.0 - alpha);
  vec3 highlight = mix(C_AMBER, C_WHITE, 0.34 * corner);
  color = color * (1.0 - caustic) + highlight * caustic;
  alpha += caustic * (1.0 - alpha);
  gl_FragColor = vec4(color, alpha);
}
`;