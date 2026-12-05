export const SLAT_SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_phase;
uniform float u_aspect;
uniform float u_wide;

// The app's colour identity, Orange dominant.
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
  vec2 p = (v_uv - 0.5) * 2.0 * vec2(u_aspect, 1.0);

  // An open-ended sweep, never a closed shape: everything is a function of
  // the horizontal position alone, so the curtain enters low on the right and
  // leaves high on the right without ever curving back on itself.
  float u = p.x;
  float ends = smoothstep(0.02, 0.34, u);

  vec4 ink = vec4(0.0);

  // Four staggered sheets overlap into a moire of fine vertical filaments.
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float fall = 1.0 - fi * 0.22;

    // Thin vertical strands, offset per sheet so the sheets interfere.
    float col = fract((u + 1.4) * 150.0 + fi * 0.37);
    float slat = smoothstep(0.0, 0.28, col) * (1.0 - smoothstep(0.72, 1.0, col));
    float edge = exp(-pow(col / 0.09, 2.0)) + 0.5 * exp(-pow((1.0 - col) / 0.09, 2.0));

    // The spine climbs from lower right to upper right; it is the brightest
    // line and the curtain hangs from it, fading as it falls away.
    float spine = -0.85 + 1.85 * smoothstep(-0.15, 1.05, u)
                + 0.070 * sin(u * 2.8 + phase + fi * 0.9);
    float dy = spine - p.y;
    float below = step(0.0, dy);

    float height = 0.62
                 + 0.20 * sin(u * 4.4 - phase + fi * 1.2)
                 + 0.08 * sin(u * 9.0 + 2.0 * phase);
    float lift = clamp(dy / max(height, 0.10), 0.0, 1.0);

    float body = (1.0 - smoothstep(0.35, 1.0, lift)) * below;
    float lead = exp(-dy * 22.0) * below;
    float halo = exp(dy * 12.0) * (1.0 - below) * 0.25;
    float along = 0.72 + 0.28 * sin(u * 3.2 - 2.0 * phase + fi * 1.1);

    vec3 bodyCol = mix(C_DEEP, C_ORANGE, 1.0 - lift);
    vec3 leadCol = mix(C_ORANGE, C_AMBER, 1.0 - lift);

    paint(ink, (body * 0.45 + halo) * slat * ends * along * fall, bodyCol);
    paint(ink, (lead * 0.85 + body * edge * 0.50) * slat * ends * along * fall, leadCol);
    paint(ink, lead * ends * along * fall * 0.30, C_WHITE);
  }

  gl_FragColor = ink;
}
`;