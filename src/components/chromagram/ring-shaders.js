export const RING_SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_phase;
uniform float u_aspect;
uniform float u_wide;

// Sampled from the reference frame: crimson edges, orange-red core.
const vec3 C_EDGE = vec3(0.541, 0.102, 0.063);
const vec3 C_MID = vec3(0.769, 0.165, 0.102);
const vec3 C_CORE = vec3(1.000, 0.251, 0.149);
const vec3 C_BRIGHT = vec3(1.000, 0.420, 0.290);

void paint(inout vec4 ink, float energy, vec3 color) {
  float coverage = clamp(energy, 0.0, 1.0);
  ink.rgb = ink.rgb * (1.0 - coverage) + color * coverage;
  ink.a += coverage * (1.0 - ink.a);
}

void main() {
  float phase = u_phase;
  float breath = 0.5 - 0.5 * cos(phase);

  // The square keeps its exact framing; a wide canvas only extends outwards.
  vec2 p = (v_uv - 0.5) * 2.0 * vec2(u_aspect, 1.0);
  p /= 0.955 + breath * 0.055;
  float d = length(p);
  float a = atan(p.y, p.x);

  // One hollow ring: its path drifts organically, never a perfect circle.
  float R = 0.625
          + 0.020 * sin(a * 2.0 + phase)
          + 0.011 * sin(a * 3.0 - phase + 1.7)
          + 0.006 * sin(a * 5.0 + 2.0 * phase);
  float thickness = 0.100 + 0.010 * sin(a * 2.0 - phase);
  float t = (d - R) / thickness;

  // Six interlaced filament families: each wanders on its own path, so the
  // band reads as layered translucent strands rather than a filled shape.
  float lines = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float h1 = fract(fi * 0.7548776662);
    float h2 = fract(fi * 0.5698402910);
    float freq = 20.0 + fi * 12.0 + h1 * 10.0;
    float wobble = 1.6 * sin(a * (2.0 + h1 * 3.0) + phase + fi * 2.1)
                 + 0.8 * sin(a * (5.0 + h2 * 4.0) - phase + fi * 1.3);
    float strand = pow(0.5 + 0.5 * cos(t * freq + wobble), 16.0);
    float fall = exp(-t * t * (0.85 + 0.55 * h1));
    lines += strand * fall * (0.32 + 0.45 * h2);
  }

  // Colour by depth through the band: deepest crimson at both edges, the
  // bright orange-red only along the primary path.
  float core = 1.0 - smoothstep(0.0, 0.9, abs(t));
  vec3 color = mix(C_EDGE, C_MID, smoothstep(0.02, 0.5, core));
  color = mix(color, C_CORE, smoothstep(0.5, 0.9, core));
  color = mix(color, C_BRIGHT, smoothstep(0.82, 1.0, core) * 0.65);

  // Slow uneven intensity so the ring never pulses as one solid object.
  float seg = 0.78 + 0.22 * sin(a * 3.0 + 2.0 * phase);
  float halo = (d - R) * (d - R);

  vec4 ink = vec4(0.0);
  paint(ink, lines * seg * 0.9, color);
  paint(ink, exp(-t * t * 0.5) * 0.07 * seg, mix(C_EDGE, C_MID, 0.6));
  paint(ink, exp(-halo / 0.0169) * 0.05, C_EDGE);

  gl_FragColor = ink;
}
`;