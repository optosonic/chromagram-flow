export const RING_SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_phase;
uniform float u_aspect;
uniform float u_wide;

// Sampled from the reference: dark crimson recesses, saturated orange-red
// body, warm white-orange on the peaks of the folds.
const vec3 C_DEEP = vec3(0.541, 0.102, 0.059);   // #8A1A0F
const vec3 C_BODY = vec3(0.910, 0.290, 0.157);   // #E84A28
const vec3 C_PEAK = vec3(1.000, 0.494, 0.243);   // #FF7E3E
const vec3 C_WHITE = vec3(1.000, 0.900, 0.840);

void paint(inout vec4 ink, float energy, vec3 color) {
  float coverage = clamp(energy, 0.0, 1.0);
  ink.rgb = ink.rgb * (1.0 - coverage) + color * coverage;
  ink.a += coverage * (1.0 - ink.a);
}

void main() {
  float phase = u_phase;
  float breath = 0.5 - 0.5 * cos(phase);

  vec2 p = (v_uv - 0.5) * 2.0 * vec2(u_aspect, 1.0);
  p /= 0.96 + breath * 0.05;
  float d = length(p);
  float a = atan(p.y, p.x);

  vec4 ink = vec4(0.0);

  // Two translucent sheets sit on top of each other, so the band reads as
  // liquid with depth rather than one flat shape.
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float layerFall = 1.0 - fi * 0.45;

    // The boundary undulates like fabric caught in a breeze.
    float und = 0.048 * sin(a * 3.0 + phase + fi * 0.9)
              + 0.026 * sin(a * 5.0 - phase + 1.3 + fi)
              + 0.016 * sin(a * 8.0 + 2.0 * phase + fi * 1.7);
    float R = 0.625 - fi * 0.035;
    float halfT = 0.115 + 0.010 * sin(a * 4.0 - phase);
    float inner = R - halfT + und * 0.7;
    float outer = R + halfT + und;

    float t = clamp((d - inner) / max(outer - inner, 0.001), 0.0, 1.0);
    // Soft, blurred boundaries: no hard line anywhere on the ring.
    float band = smoothstep(0.0, 0.24, t) * (1.0 - smoothstep(0.76, 1.0, t));

    // Ripples travelling across the band: glossy peaks, sunken troughs.
    float ripple = 0.5 + 0.5
      * sin(a * 6.0 + t * 7.0 - phase + fi * 1.3)
      * sin(a * 11.0 - t * 4.0 + 2.0 * phase + fi);
    float sheen = pow(clamp(ripple, 0.0, 1.0), 2.2);

    vec3 color = mix(C_DEEP, C_BODY, 0.25 + 0.75 * sheen);
    color = mix(color, C_PEAK, smoothstep(0.55, 0.95, sheen));

    // Thousands of fine threads follow the flow of the boundary.
    float threads = 0.5 + 0.5 * sin(a * 240.0 + 2.0 * sin(a * 3.0 + phase));
    float threadMod = 0.80 + 0.20 * threads;

    paint(ink, band * (0.40 + 0.55 * sheen) * threadMod * layerFall, color);

    // Light pools on the inner and outer folds of the wave.
    float rim = exp(-pow((d - inner) / 0.016, 2.0))
              + exp(-pow((d - outer) / 0.016, 2.0));
    paint(ink, rim * (0.35 + 0.65 * sheen) * layerFall * 0.85, mix(C_PEAK, C_WHITE, 0.45));
  }

  gl_FragColor = ink;
}
`;