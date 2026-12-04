export const RING_SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_phase;
uniform float u_aspect;
uniform float u_wide;

// Sampled from the reference frame: crimson at the edges, vivid orange-red
// along the primary path, and a hot highlight where the strands overlap.
// The app's colour identity, with Orange as the dominant hue.
const vec3 C_DEEP = vec3(0.784, 0.239, 0.196);   // #C83D32
const vec3 C_ORANGE = vec3(0.910, 0.475, 0.212); // #E87936
const vec3 C_AMBER = vec3(0.961, 0.627, 0.353);  // #F5A05A
const vec3 C_WHITE = vec3(0.957, 0.953, 0.961);  // #F4F3F5

void paint(inout vec4 ink, float energy, vec3 color) {
  float coverage = clamp(energy, 0.0, 1.0);
  ink.rgb = ink.rgb * (1.0 - coverage) + color * coverage;
  ink.a += coverage * (1.0 - ink.a);
}

void main() {
  float phase = u_phase;
  float breath = 0.5 - 0.5 * cos(phase);

  vec2 p = (v_uv - 0.5) * 2.0 * vec2(u_aspect, 1.0);
  p /= 0.955 + breath * 0.05;
  float d = length(p);
  float a = atan(p.y, p.x);

  // One hollow ring whose path drifts organically, never a perfect circle.
  float R = 0.655
          + 0.020 * sin(a * 2.0 + phase)
          + 0.011 * sin(a * 3.0 - phase + 1.7)
          + 0.006 * sin(a * 5.0 + 2.0 * phase);
  float thickness = 0.100 + 0.010 * sin(a * 2.0 - phase);
  float t = (d - R) / thickness;

  // Seven interlaced filament families. Each wanders on its own path, so the
  // band reads as dense translucent strands, not a filled shape.
  float lines = 0.0;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float h1 = fract(fi * 0.7548776662);
    float h2 = fract(fi * 0.5698402910);
    float freq = 16.0 + fi * 11.0 + h1 * 8.0;
    float wobble = 1.5 * sin(a * (2.0 + h1 * 3.0) + phase + fi * 2.1)
                 + 0.7 * sin(a * (5.0 + h2 * 4.0) - phase + fi * 1.3);
    float strand = pow(0.5 + 0.5 * cos(t * freq + wobble), 22.0);
    float fall = exp(-t * t * (0.7 + 0.5 * h1));
    lines += strand * fall * (0.55 + 0.45 * h2);
  }

  // Colour by depth through the band: deepest crimson at both edges, the
  // bright orange-red only along the primary path.
  float k = 1.0 - smoothstep(0.0, 0.95, abs(t));
  vec3 color = mix(C_DEEP, C_ORANGE, smoothstep(0.0, 0.55, k));
  color = mix(color, C_AMBER, smoothstep(0.75, 1.0, k) * 0.5);

  float seg = 0.85 + 0.15 * sin(a * 3.0 + 2.0 * phase);

  vec4 ink = vec4(0.0);
  paint(ink, lines * seg, color);
  // A hot spine down the centre of the band, then a soft halo at the edges.
  paint(ink, exp(-t * t * 9.0) * 0.22 * seg, C_WHITE);
  paint(ink, exp(-t * t * 0.35) * 0.10, C_DEEP);

  gl_FragColor = ink;
}
`;