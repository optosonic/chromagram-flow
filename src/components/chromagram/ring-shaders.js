export const RING_VERT = `
precision highp float;
attribute vec2 a_pos;
uniform float u_phase;
uniform float u_aspect;
varying vec3 v_position;
varying vec3 v_normal;
varying vec2 v_uv;
varying float v_width;

// A single closed, curled membrane, not two painted annuli. Radial width
// rotates into depth three times around the loop, making real fold crossings.
vec3 surface(float a, float v) {
  float p = u_phase;
  float radius = 0.625 + 0.018 * sin(3.0 * a + 0.28 * sin(p))
                       + 0.012 * sin(5.0 * a + 0.35 * cos(p) + 1.3)
                       + 0.004 * sin(11.0 * a + 0.8 * v + 0.25 * sin(p));
  float width = 0.066 + 0.011 * sin(3.0 * a - 0.30 * cos(p));
  float twist = 3.0 * a + 0.42 * sin(2.0 * a + 0.25 * sin(p)) - p + 0.4;
  float bow = 0.40 * (1.0 - v * v);
  float r = radius + width * (v * cos(twist) + bow * sin(twist));
  float z = 0.024 * sin(4.0 * a + 0.25 * sin(p))
          + width * (v * sin(twist) - bow * cos(twist));
  vec3 point = vec3(r * cos(a), r * sin(a) * 1.03, z);
  float tiltX = 0.055 + 0.025 * sin(p);
  float tiltY = -0.025 + 0.025 * cos(p);
  point.yz = mat2(cos(tiltX), -sin(tiltX), sin(tiltX), cos(tiltX)) * point.yz;
  point.xz = mat2(cos(tiltY), -sin(tiltY), sin(tiltY), cos(tiltY)) * point.xz;
  return point;
}

void main() {
  float a = a_pos.x, v = a_pos.y;
  vec3 point = surface(a, v);
  vec3 along = surface(a + 0.0007, v) - point;
  vec3 across = surface(a, v + 0.003) - point;
  v_normal = normalize(cross(along, across));
  v_position = point;
  v_uv = a_pos;
  v_width = 0.066 + 0.011 * sin(3.0 * a - 0.30 * cos(u_phase));
  // The worst-case surface extent, including perspective, stays below .84.
  gl_Position = vec4(point.x * 1.075 / u_aspect, point.y * 1.075, 0.0, 1.0 - point.z / 4.0);
}
`;

export const RING_SCENE_FRAG = `
precision highp float;
varying vec3 v_position;
varying vec3 v_normal;
varying vec2 v_uv;
varying float v_width;

const vec3 C_RED = vec3(0.78431373, 0.23921569, 0.19607843);
const vec3 C_ORANGE = vec3(0.90980392, 0.47450980, 0.21176471);
const vec3 C_AMBER = vec3(0.96078431, 0.62745098, 0.35294118);
const vec3 C_WHITE = vec3(0.95686275, 0.95294118, 0.96078431);

void main() {
  vec3 view = normalize(vec3(0.0, 0.0, 4.0) - v_position);
  vec3 normal = normalize(v_normal);
  if (dot(normal, view) < 0.0) normal = -normal;
  vec3 reflected = reflect(-view, normal);
  float facing = max(dot(normal, view), 0.0);
  float fresnel = pow(1.0 - facing, 3.0);

  // Reflections come from surface orientation. They travel over the folds
  // as the membrane rolls, rather than being a painted sinusoidal gradient.
  float key = pow(max(dot(reflected, normalize(vec3(0.15, 0.75, 1.0))), 0.0), 20.0);
  float fill = pow(max(dot(reflected, normalize(vec3(-0.75, -0.35, 0.70))), 0.0), 12.0);
  float grazing = pow(max(dot(reflected, normalize(vec3(0.90, 0.10, 0.20))), 0.0), 60.0);
  float specular = key * 0.85 + fill * 0.62 + grazing * 0.45;
  float body = clamp(0.17 + (1.0 - facing) * 0.16 + fresnel * 0.34 + specular * 0.48, 0.0, 0.88);
  vec3 pigment = mix(C_RED, C_ORANGE, 0.12 + 0.32 * clamp(specular, 0.0, 1.0));
  vec3 color = pigment * body;
  float alpha = body;

  float edgeDistance = (1.0 - abs(v_uv.y)) * v_width;
  float rim = exp(-max(edgeDistance, 0.0) / 0.0037);
  float rimLight = 0.86 + 0.14 * fresnel;
  float edge = clamp(rim * rimLight, 0.0, 1.0);
  vec3 edgeColor = mix(C_ORANGE, C_AMBER, 0.60);
  edgeColor = mix(edgeColor, C_WHITE, 0.20 + specular * 0.20);
  color = color * (1.0 - edge) + edgeColor * edge;
  alpha += edge * (1.0 - alpha);

  float reflection = clamp(specular * 0.55, 0.0, 0.65);
  color = color * (1.0 - reflection) + mix(C_ORANGE, C_AMBER, 0.40) * reflection;
  alpha += reflection * (1.0 - alpha);
  gl_FragColor = vec4(color, alpha);
}
`;