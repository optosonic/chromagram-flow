export const COSMOS_SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_phase;
uniform float u_aspect;
uniform float u_wide;

#define TAU 6.283185307

const vec3 C_WHITE = vec3(0.95686275, 0.95294118, 0.96078431);
const vec3 C_CYAN = vec3(0.55, 0.88, 1.0);
const vec3 C_OCHRE = vec3(0.90196078, 0.27450980, 0.14901961); // #E64626

float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453123); }
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amp * noise(p);
    p = p * 2.03 + 17.0;
    amp *= 0.5;
  }
  return sum;
}

// Mostly white, a few with a faint electric-blue tint, a few ochre.
vec3 starTint(float h) {
  if (h < 0.76) return C_WHITE;
  if (h < 0.89) return mix(C_WHITE, C_CYAN, 0.38);
  return mix(C_WHITE, C_OCHRE, 0.70);
}

// One star per grid cell at most. Brightness follows a steep curve, so faint
// stars vastly outnumber bright ones, as in a real field. Every star twinkles
// at its own whole-number rate, which keeps the loop seamless.
vec3 stars(vec2 p, float scale, float density, float size, float spikes, float layer) {
  vec2 g = p * scale;
  vec2 cell = floor(g) + layer * 71.0;
  if (hash21(cell) > density) return vec3(0.0);
  vec2 offset = (vec2(hash21(cell + 3.1), hash21(cell + 7.7)) - 0.5) * 0.56;
  vec2 f = fract(g) - 0.5 - offset;
  float mag = pow(hash21(cell + 11.3), 5.0);
  float r = size * (0.55 + 0.9 * mag);
  float rate = floor(4.0 + hash21(cell + 19.9) * 12.0);
  float twinkle = 1.0
    + (0.18 + 0.30 * hash21(cell + 23.1)) * sin(rate * u_phase + hash21(cell + 29.7) * TAU)
    + 0.10 * sin((rate + 7.0) * u_phase + hash21(cell + 31.3) * TAU);
  float light = exp(-dot(f, f) / (r * r));
  if (spikes > 0.0) {
    float len = 0.03 + 0.07 * mag;
    light += (exp(-abs(f.x) / len) * exp(-pow(f.y / 0.012, 2.0))
            + exp(-abs(f.y) / len) * exp(-pow(f.x / 0.012, 2.0))) * mag * 0.6;
  }
  return starTint(hash21(cell + 41.9)) * light * (0.25 + 0.75 * mag) * twinkle;
}

// Nearer stars share one slow heading, like a moving group. Two copies of
// the layer travel half a loop apart and trade places while one is dark,
// so the drift never has to reverse and the loop has no seam.
vec3 drifting(vec2 p, float scale, float density, float size, float spikes, float layer, float reach) {
  vec2 heading = vec2(0.96, 0.28);
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    float t = fract(u_phase / TAU + float(k) * 0.5);
    float weight = sin(t * 3.14159265);
    sum += stars(p - heading * reach * (t - 0.5), scale, density, size, spikes, layer + float(k) * 5.0)
         * weight * weight;
  }
  return sum;
}

void orionStar(inout vec3 col, vec2 q, vec2 pos, float b, vec3 tint) {
  vec2 d = q - pos;
  float r = 0.16 + 0.20 * b;
  float light = exp(-dot(d, d) / (r * r)) + 0.12 * exp(-length(d) / (r * 2.5));
  float seed = hash21(pos + 5.0);
  float twinkle = 1.0 + 0.15 * sin(floor(4.0 + seed * 10.0) * u_phase + seed * TAU);
  col += tint * light * (0.45 + 0.55 * b) * twinkle;
}

// Orion, plotted from the real positions of its stars (in degrees, east to
// the left), kept small and slightly tilted so it sits in the field quietly.
vec3 orion(vec2 p) {
  vec2 q = (p - vec2(u_aspect * 0.37, 0.16)) / 0.022;
  if (dot(q, q) > 220.0) return vec3(0.0);
  q = mat2(cos(0.30), -sin(0.30), sin(0.30), cos(0.30)) * q;
  vec3 blue = mix(C_WHITE, C_CYAN, 0.38);
  vec3 col = vec3(0.0);
  orionStar(col, q, vec2(-5.0, 7.4), 0.90, mix(C_WHITE, C_OCHRE, 0.70)); // Betelgeuse
  orionStar(col, q, vec2(5.2, -8.2), 1.00, blue);                         // Rigel
  orionStar(col, q, vec2(2.5, 6.35), 0.60, blue);                         // Bellatrix
  orionStar(col, q, vec2(-3.1, -9.67), 0.50, C_WHITE);                    // Saiph
  orionStar(col, q, vec2(-1.4, -1.94), 0.58, C_WHITE);                    // Alnitak
  orionStar(col, q, vec2(-0.25, -1.2), 0.60, C_WHITE);                    // Alnilam
  orionStar(col, q, vec2(0.8, -0.3), 0.48, C_WHITE);                      // Mintaka
  orionStar(col, q, vec2(0.0, 9.93), 0.30, C_WHITE);                      // Meissa
  orionStar(col, q, vec2(-0.05, -5.9), 0.28, C_WHITE);                    // sword
  vec2 nebula = q - vec2(0.0, -5.4);
  col += mix(C_WHITE, C_OCHRE, 0.35) * exp(-dot(nebula, nebula) / 0.20) * 0.12;
  return col;
}

// Distant galaxies: a warm core, and for most a tilted disc with two
// logarithmic spiral arms in cooler light. The rest are plain ellipticals.
vec3 galaxy(vec2 p, float id) {
  vec2 centre = vec2((hash11(id * 3.1 + 1.0) - 0.5) * 2.0 * u_aspect * 0.92,
                     (hash11(id * 5.7 + 2.0) - 0.5) * 1.5);
  vec2 d = p - centre;
  float size = 0.035 + 0.055 * hash11(id * 7.3 + 3.0);
  if (dot(d, d) > size * size * 30.0) return vec3(0.0);
  float ang = hash11(id * 9.1 + 4.0) * TAU;
  d = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * d;
  d.y /= 0.30 + 0.65 * hash11(id * 11.9 + 5.0);
  float r = length(d) / size;
  float theta = atan(d.y, d.x);
  float spiral = step(0.3, hash11(id * 13.3 + 6.0));
  float arms = pow(0.5 + 0.5 * cos(2.0 * theta - 4.2 * log(r + 0.08)), 2.0);
  float disc = exp(-r * 2.2) * mix(1.0, 0.25 + 1.1 * arms, spiral * smoothstep(0.12, 0.5, r));
  float core = exp(-r * r * 40.0) * 0.9 + exp(-r * 9.0) * 0.5;
  float grain = 0.7 + 0.6 * noise(d / size * 14.0 + id);
  vec3 light = mix(C_WHITE, C_CYAN, 0.30) * disc * grain * 0.55
             + mix(C_WHITE, C_OCHRE, 0.35) * core;
  return light * (0.5 + 0.5 * hash11(id * 17.0 + 7.0));
}

// Pulsars: a steady point that flashes sharply at a fixed rate, with a
// thin two-sided beam that only shows during the flash.
vec3 pulsar(vec2 p, float id) {
  // One pulsar per seventh of the strip, placed at random inside its share,
  // so they never bunch up at one end.
  float slot = (id - 0.85 + 0.7 * hash11(id * 4.3 + 31.0)) / 7.0;
  vec2 centre = vec2((slot - 0.5) * 2.0 * u_aspect * 0.94,
                     (hash11(id * 6.1 + 37.0) - 0.5) * 1.5);
  vec2 d = p - centre;
  if (dot(d, d) > 0.05) return vec3(0.0);
  float rate = floor(10.0 + hash11(id * 8.7 + 41.0) * 11.0);
  float pulse = pow(0.5 + 0.5 * cos(rate * u_phase + hash11(id + 43.0) * TAU), 10.0);
  float ang = hash11(id * 2.9 + 47.0) * 3.14159265;
  d = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * d;
  float core = exp(-dot(d, d) / (0.0035 * 0.0035));
  float halo = exp(-length(d) / 0.012) * 0.35;
  float beam = exp(-pow(d.y / 0.0018, 2.0)) * exp(-abs(d.x) / 0.07);
  return mix(C_WHITE, C_CYAN, 0.45) * (core * (0.35 + 0.65 * pulse) + (halo + beam * 0.8) * pulse);
}

// Planets sit on one shared line, the plane of the solar system, and shine
// steadily: unlike stars they do not twinkle.
void planet(inout vec3 col, vec2 p, float along, float r, float b, vec3 tint) {
  float x = along * u_aspect;
  vec2 d = p - vec2(x, 0.60 - 0.04 * x);
  col += tint * (exp(-dot(d, d) / (r * r)) + 0.10 * exp(-length(d) / (r * 3.0))) * b;
}

void main() {
  vec2 p = (v_uv - 0.5) * 2.0 * vec2(u_aspect, 1.0);

  // The Milky Way: a soft band wandering along the strip, mottled by star
  // clouds and cut by dark dust lanes. Faint stars crowd towards it.
  float by = p.y - 0.22 * sin(p.x * 0.42 + 0.7);
  float band = exp(-pow(by / 0.42, 2.0));
  float cloud = fbm(vec2(p.x * 1.3, p.y * 2.6) + 3.0);
  float dust = fbm(vec2(p.x * 2.1 + 40.0, by * 5.0));
  float lane = smoothstep(0.42, 0.62, dust) * exp(-pow(by / 0.14, 2.0));
  float clear = 1.0 - 0.8 * lane;

  vec3 col = vec3(0.52, 0.60, 0.80) * band * (0.35 + 0.9 * cloud) * clear * 0.085
           + mix(C_WHITE, C_OCHRE, 0.5) * band * band * cloud * clear * 0.02;

  col += stars(p, 110.0, 0.22 + 0.45 * band * clear, 0.14, 0.0, 1.0) * 0.7;
  col += stars(p, 46.0, 0.14 + 0.16 * band, 0.085, 0.0, 2.0) * 0.9;
  col += stars(p, 15.0, 0.10, 0.05, 1.0, 3.0) * 1.1;
  col += drifting(p, 34.0, 0.10, 0.075, 0.0, 4.0, 0.25) * 0.95;
  col += drifting(p, 12.0, 0.05, 0.045, 1.0, 14.0, 0.45) * 1.1;
  col += orion(p);
  planet(col, p, -0.30, 0.0090, 1.00, vec3(1.0, 0.95, 0.85));           // Jupiter
  planet(col, p, 0.08, 0.0065, 0.80, vec3(1.0, 0.88, 0.62));            // Saturn
  planet(col, p, 0.24, 0.0055, 0.75, mix(C_WHITE, C_OCHRE, 0.80));      // Mars

  for (int i = 0; i < 9; i++) col += galaxy(p, float(i) + 1.0);
  for (int i = 0; i < 7; i++) col += pulsar(p, float(i) + 1.0);

  float peak = max(col.r, max(col.g, col.b));
  col /= max(1.0, peak);
  gl_FragColor = vec4(col, clamp(peak, 0.0, 1.0));
}
`;