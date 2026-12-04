export const SLAT_SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_phase;
uniform float u_aspect;
uniform float u_wide;

// The app's colour identity, exactly as given.
const vec3 C_OBSIDIAN = vec3(0.031, 0.039, 0.078);  // #080A14
const vec3 C_MIDNIGHT = vec3(0.098, 0.110, 0.169);  // #191C2B
const vec3 C_VERMILION = vec3(0.784, 0.239, 0.196); // #C83D32
const vec3 C_ORANGE = vec3(0.910, 0.475, 0.212);    // #E87936
const vec3 C_AMBER = vec3(0.961, 0.627, 0.353);     // #F5A05A
const vec3 C_WHITE = vec3(0.957, 0.953, 0.961);     // #F4F3F5

void paint(inout vec4 ink, float energy, vec3 color) {
  float coverage = clamp(energy, 0.0, 1.0);
  ink.rgb = ink.rgb * (1.0 - coverage) + color * coverage;
  ink.a += coverage * (1.0 - ink.a);
}

void main() {
  float phase = u_phase;
  vec2 p = (v_uv - 0.5) * 2.0 * vec2(u_aspect, 1.0);

  // The whole formation sways slowly around the centre of its arc.
  float rot = 0.045 * sin(phase);
  float cr = cos(rot);
  float sr = sin(rot);
  vec2 q = mat2(cr, -sr, sr, cr) * p;

  // A crescent wall on the right of frame: a deep arc centre pushes the
  // slats out past the right edge, so the group reads as one diagonal sweep.
  vec2 c = vec2(-0.60, 0.0);
  vec2 rel = q - c;
  float r = length(rel);
  float a = atan(rel.y, rel.x);

  // Vertical slats with dark seams; light rides the forward-facing edge.
  float col = fract((q.x + 1.45) * 34.0);
  float slat = smoothstep(0.0, 0.12, col) * smoothstep(1.0, 0.88, col);
  float edge = exp(-pow(col / 0.055, 2.0));
  float tip = exp(-pow(col / 0.018, 2.0));
  float rim = exp(-pow((1.0 - col) / 0.05, 2.0)) * 0.40;
  float along = 0.72 + 0.28 * sin(a * 2.0 + phase);

  vec4 ink = vec4(0.0);

  // Three stacked planes recede from the front wall, dimmer as they go.
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float R = 1.34 - fi * 0.09;
    float w = 0.135 + fi * 0.03;
    float t = (r - R) / w;
    float band = exp(-t * t * 1.3);
    float depth = clamp(1.0 - t * 0.85, 0.0, 1.0);
    float fall = 1.0 - fi * 0.34;

    // Interior faces sink into Midnight, warming to Vermilion near the light.
    vec3 face = mix(C_MIDNIGHT, C_ORANGE, depth * 0.8);
    vec3 glow = mix(C_ORANGE, C_AMBER, depth);

    paint(ink, band * slat * along * fall * (0.18 + 0.60 * depth), face);
    paint(ink, band * slat * along * fall * (edge * 0.85 + rim) * 0.85, glow);
    paint(ink, band * slat * along * fall * tip * 0.65, C_WHITE);
  }

  // The innermost curve carries the brightest line of light.
  float rimLine = exp(-pow((r - 1.18) / 0.006, 2.0));
  paint(ink, rimLine * 0.5 * (0.6 + 0.4 * sin(a * 3.0 + phase)), mix(C_AMBER, C_WHITE, 0.6));

  gl_FragColor = ink;
}
`;