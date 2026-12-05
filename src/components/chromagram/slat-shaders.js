export const SLAT_VERT = `
attribute vec3 a_pos;
attribute vec2 a_local;
attribute float a_light;
attribute vec2 a_half;
attribute float a_fade;
uniform float u_aspect;
varying vec2 v_local;
varying float v_light;
varying vec2 v_half;
varying float v_fade;
void main() {
  // Keeping clip W gives each separate pane perspective-correct shading.
  gl_Position = vec4(a_pos.x * a_pos.z / u_aspect, a_pos.y * a_pos.z, 0.0, a_pos.z);
  v_local = a_local;
  v_light = a_light;
  v_half = a_half;
  v_fade = a_fade;
}
`;

export const SLAT_SCENE_FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 v_local;
varying float v_light;
varying vec2 v_half;
varying float v_fade;
uniform float u_phase;

const vec3 C_DEEP = vec3(0.78431373, 0.23921569, 0.19607843);
const vec3 C_ORANGE = vec3(0.90980392, 0.47450980, 0.21176471);
const vec3 C_AMBER = vec3(0.96078431, 0.62745098, 0.35294118);
const vec3 C_WHITE = vec3(0.95686275, 0.95294118, 0.96078431);

void main() {
  vec2 p = v_local;
  vec2 h = v_half;
  // Each pane has its own size. Tops are square; the lower-right corner
  // curls into a rounded foot, as on the hanging panes in the reference.
  float radius = (p.y < 0.0 && p.x > 0.0) ? min(0.10, h.x * 0.9) : 0.004;
  vec2 q = abs(p) - h + radius;
  float distance = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
  // Measured per pixel, so panes turned edge-on keep a full-pixel line
  // instead of breaking into shimmer.
  float aa = max(fwidth(distance) * 0.75, 0.00055);
  float inside = 1.0 - smoothstep(-aa, aa, distance);
  float edge = exp(-pow(distance / (0.0038 + aa * 0.55), 2.0));
  float halo = exp(-abs(distance) / 0.010) * 0.40
             + exp(-abs(distance) / 0.032) * 0.09;

  float n = p.y / h.y;
  float right = smoothstep(0.40, 0.95, p.x / h.x);
  float top = smoothstep(h.y - 0.017, h.y, p.y);
  float bottom = 1.0 - smoothstep(-h.y, -h.y + 0.017, p.y);
  float lowerLight = 1.0 - smoothstep(-0.75, 1.0, n);
  float corner = exp(-pow((p.x - 0.8 * h.x) / (0.4 * h.x), 2.0)
                     -pow((p.y + h.y - 0.07) / 0.13, 2.0));
  float movingReflection = exp(-pow((n - 0.8 * sin(u_phase) - p.x / h.x * 0.12) / 0.33, 2.0));
  float reflection = right * (0.24 + 0.76 * lowerLight + movingReflection * 0.24)
                   + top * 0.30 + bottom * 0.055 + 0.035;
  float rim = clamp((edge * 1.12 + halo) * reflection * v_light, 0.0, 1.0);
  float caustic = clamp((edge + halo * 0.55) * corner * v_light * 0.95, 0.0, 1.0);
  float body = inside * (0.030 + 0.040 * right + 0.030 * movingReflection * right) * v_light;

  vec3 color = C_DEEP * body;
  float alpha = body;
  vec3 reflectedColor = mix(C_ORANGE, C_AMBER, 0.36 * lowerLight);
  color = color * (1.0 - rim) + reflectedColor * rim;
  alpha += rim * (1.0 - alpha);
  vec3 highlight = mix(C_AMBER, C_WHITE, 0.34 * corner);
  color = color * (1.0 - caustic) + highlight * caustic;
  alpha += caustic * (1.0 - alpha);

  // Long ends dissolve into black inside the square instead of being cut.
  float mask = mix(1.0, smoothstep(-1.0, -0.1, n), max(-v_fade, 0.0))
             * mix(1.0, 1.0 - smoothstep(0.1, 1.0, n), max(v_fade, 0.0));
  gl_FragColor = vec4(color, alpha) * mask;
}
`;