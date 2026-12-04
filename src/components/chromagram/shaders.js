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
uniform float u_duration;

#define TAU 6.283185307

float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453123); }

// Colors sampled from the reference, assigned to layers rather than brightness.
vec3 pigment(float seed) {
  float x = hash11(seed + 17.2);
  if (x < 0.18) return vec3(61.0, 6.0, 3.0) / 255.0;
  if (x < 0.46) return vec3(119.0, 23.0, 14.0) / 255.0;
  if (x < 0.67) return vec3(200.0, 56.0, 30.0) / 255.0;
  if (x < 0.80) return vec3(232.0, 75.0, 39.0) / 255.0;
  if (x < 0.88) return vec3(246.0, 198.0, 147.0) / 255.0;
  if (x < 0.95) return vec3(251.0, 230.0, 194.0) / 255.0;
  return vec3(1.0);
}

void paint(inout vec4 ink, float energy, vec3 color) {
  float coverage = clamp(energy * 1.8, 0.0, 1.0);
  ink.rgb = ink.rgb * (1.0 - coverage) + color * coverage;
  ink.a += coverage * (1.0 - ink.a);
}

float glow(float d, float r, float w) {
  float x = (d - r) / w;
  return exp(-x * x);
}

// Three independently drifting depth planes. A local cell lookup avoids
// evaluating every individual particle for every pixel of the export.
void dust(inout vec4 ink, vec2 p, float layer, float phase) {
  float depth = layer * 0.5;
  float angle = 0.12 * sin(phase + layer * 1.7) + length(p) * 0.35;
  float c = cos(angle);
  float s = sin(angle);
  vec2 field = mat2(c, -s, s, c) * p * (26.0 - layer * 6.0);
  field += vec2(0.25 * sin(phase), 0.22 * cos(phase)) * (1.0 + layer * 0.6);
  vec2 cell = floor(field);
  float seed = dot(cell, vec2(37.1, 91.7)) + layer * 89.0;
  vec2 center = 0.25 + 0.5 * vec2(hash11(seed + 7.0), hash11(seed + 11.0));
  vec2 delta = fract(field) - center;
  vec2 tangent = normalize(vec2(-p.y, p.x) + vec2(0.001, 0.002));
  vec2 local = vec2(dot(delta, tangent), dot(delta, vec2(-tangent.y, tangent.x)));
  float size = 0.024 + 0.025 * depth + 0.018 * hash11(seed + 19.0);
  float point = exp(-dot(local, local) / (size * size));
  float trail = exp(-pow((local.x + 0.055) / (size * 2.5), 2.0)
                    -pow(local.y / (size * 0.5), 2.0)) * 0.30;
  float haze = exp(-dot(delta, delta) / (size * size * 7.0)) * (0.07 + 0.10 * depth);
  float shimmer = 0.78 + 0.22 * sin(phase + hash11(seed + 31.0) * TAU);
  float fieldMask = smoothstep(0.06, 0.23, length(p))
                  * (1.0 - smoothstep(0.95, 1.22, length(p)));
  float visible = step(0.76, hash11(seed + 2.0)) * fieldMask * shimmer;
  paint(ink, (point + trail + haze) * visible * (0.16 + layer * 0.16), pigment(seed + 240.0));
}

void main() {
  // Every moving term is periodic over the chosen clip length, including
  // the particle drift and breathing, so preview loops and exports agree.
  float phase = TAU * u_time / max(u_duration, 0.1);
  float breath = 0.5 - 0.5 * cos(phase);
  vec2 p = (v_uv - 0.5) * 2.0;
  p -= vec2(sin(phase), cos(phase)) * 0.012;
  p /= 0.95 + breath * 0.065;
  float rotation = 0.06 * sin(phase);
  float ca = cos(rotation);
  float sa = sin(rotation);
  p = mat2(ca, -sa, sa, ca) * p;
  vec2 q = p + 0.025 * vec2(sin(p.y * 3.0 + sin(phase)),
                              sin(p.x * 4.0 + cos(phase)));
  float d = length(q);
  float a = atan(q.y, q.x);
  vec4 ink = vec4(0.0);
  vec3 pearl = vec3(251.0, 230.0, 194.0) / 255.0;

  dust(ink, p, 0.0, phase);
  paint(ink, glow(d, 0.0, 0.080) * (0.055 + 0.025 * breath), pigment(5.0));
  paint(ink, glow(d, 0.0, 0.005) * (0.30 + 0.10 * breath), pearl);

  // Long fluid ribbon tails, each built from a soft body and fine strands.
  // Unequal curvature and broken arcs replace the rigid spoke-and-ring grid.
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    float ph = fi * 2.399963;
    float head = ph + 0.35 * sin(phase + fi * 0.31)
                    + 0.12 * cos(phase * 2.0 + fi);
    float along = atan(sin(a - head), cos(a - head));
    float tail = exp(-max(-along, 0.0) * 0.75)
               * (1.0 - smoothstep(0.02, 0.40, along))
               * smoothstep(-3.05, -2.80, along);
    float r = 0.22 + fi * 0.072
            + 0.080 * sin(a * 2.0 + ph + 0.45 * sin(phase))
            + 0.025 * sin(a * 5.0 - ph + 0.30 * cos(phase));
    vec3 color = pigment(fi + 24.0);
    if (i == 3) color = vec3(246.0, 198.0, 147.0) / 255.0;
    if (i == 7) color = pearl;
    float width = 0.010 + 0.006 * (0.5 + 0.5 * sin(a + ph));
    paint(ink, glow(d, r, width) * tail * 0.065, color);
    for (int j = 0; j < 4; j++) {
      float fj = float(j);
      float spacing = 0.004 + 0.0015 * sin(a * 3.0 + ph + sin(phase));
      float offset = (fj - 1.5) * spacing
                   + 0.003 * sin(a * 9.0 + fj * 0.6 + ph + cos(phase));
      float filament = glow(d, r + offset, 0.0013 + 0.0005 * mod(fj, 2.0));
      paint(ink, filament * tail * (0.22 + 0.08 * sin(ph + phase)), color);
    }
    float leadingLight = exp(-pow(along / 0.11, 2.0));
    paint(ink, glow(d, r, 0.005) * leadingLight * 0.28, color);
  }

  // Soft, staggered breathing ripples emerge and dissolve without a flash.
  for (int i = 0; i < 2; i++) {
    float cycle = fract(phase / TAU + float(i) * 0.5);
    float envelope = pow(sin(cycle * TAU * 0.5), 2.0);
    float radius = 0.18 + cycle * 0.76
                 + 0.025 * sin(a * 3.0 + sin(phase));
    paint(ink, glow(d, radius, 0.025) * envelope * 0.065, pigment(3.0));
    paint(ink, glow(d, radius, 0.0025) * envelope * 0.050, pearl);
  }

  dust(ink, p, 1.0, phase);
  dust(ink, p, 2.0, phase);
  ink *= (0.90 + breath * 0.10) * (1.0 - smoothstep(0.92, 1.17, length(p)));
  gl_FragColor = ink;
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
  // Small optical defocus plus wider colored diffusion, with no amber tone map.
  vec2 px = vec2(2.2 / 1706.0);
  vec4 base = texture2D(u_scene, v_uv) * 0.40;
  base += texture2D(u_scene, v_uv + vec2(px.x, 0.0)) * 0.15;
  base += texture2D(u_scene, v_uv - vec2(px.x, 0.0)) * 0.15;
  base += texture2D(u_scene, v_uv + vec2(0.0, px.y)) * 0.15;
  base += texture2D(u_scene, v_uv - vec2(0.0, px.y)) * 0.15;
  vec4 near = texture2D(u_bloom, v_uv);
  vec4 far = texture2D(u_glow, v_uv);
  vec4 diffusion = near * 1.60 + far * 0.90;

  vec3 background = vec3(16.0, 22.0, 42.0) / 255.0;
  vec3 c = background * (1.0 - clamp(diffusion.a, 0.0, 1.0)) + diffusion.rgb;
  c = c * (1.0 - base.a) + base.rgb;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;