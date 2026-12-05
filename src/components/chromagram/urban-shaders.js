export const URBAN_SCENE_FRAG = `
precision highp float;

varying vec2 v_uv;
uniform float u_phase;
uniform float u_aspect;
uniform float u_wide;

#define TAU 6.283185307

const vec3 C_AMBER = vec3(1.00000000, 0.69019608, 0.00000000); // amber #FFB000
const vec3 C_TINT = vec3(1.00000000, 0.84000000, 0.48000000);
const vec3 C_WHITE = vec3(0.95686275, 0.95294118, 0.96078431);
const float CELL = 2.4;
const float ROOF = 5.8;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float stroke(float d, float w) { return exp(-(d * d) / (w * w)); }

// Distance to the nearest line of a ruled set spaced s apart.
float ruled(float x, float s) { return abs(fract(x / s + 0.5) - 0.5) * s; }

float box(vec3 ro, vec3 rd, vec3 bc, vec3 bh, out vec3 nrm) {
  vec3 m = 1.0 / rd;
  vec3 n = m * (ro - bc);
  vec3 k = abs(m) * bh;
  vec3 ta = -n - k;
  vec3 tb = -n + k;
  float tN = max(max(ta.x, ta.y), ta.z);
  float tF = min(min(tb.x, tb.y), tb.z);
  nrm = vec3(0.0, 0.0, 1.0);
  if (ta.x > ta.y && ta.x > ta.z) nrm = vec3(1.0, 0.0, 0.0);
  else if (ta.y > ta.z) nrm = vec3(0.0, 1.0, 0.0);
  if (tN > tF || tF < 0.0) return -1.0;
  return tN;
}

// One city block. The row at the rail corridor stays empty, the rows behind
// it carry towers (some with a setback), the rows in front carry low blocks.
float tower(vec2 cell, vec3 ro, vec3 rd, out vec3 bc, out vec3 bh, out vec3 nrm) {
  bc = vec3(0.0);
  bh = vec3(0.0);
  nrm = vec3(0.0, 1.0, 0.0);
  if (abs(cell.y) < 0.5) return -1.0;
  // Keep the plot beside the Eclipse tower open so nothing hides it.
  if (abs(cell.x - 2.0) < 0.5 && abs(cell.y + 1.0) < 0.5) return -1.0;
  float back = step(cell.y, -0.5);
  if (hash21(cell + 3.1) < mix(0.45, 0.20, back)) return -1.0;

  float h2 = hash21(cell + 17.3);
  float height = mix(0.3 + 1.0 * h2, 1.2 + 4.4 * h2 * h2, back);
  vec2 ext = 0.45 + 0.40 * vec2(hash21(cell + 41.7), hash21(cell + 73.1));
  vec2 centre = (cell + 0.5) * CELL
              + (vec2(hash21(cell + 5.1), hash21(cell + 9.7)) - 0.5) * 0.3;
  float tier = step(0.55, hash21(cell + 29.9)) * back;
  float baseH = height * mix(1.0, 0.58, tier);

  vec3 c0 = vec3(centre.x, baseH * 0.5, centre.y);
  vec3 e0 = vec3(ext.x, baseH * 0.5, ext.y);
  vec3 n0;
  float t0 = box(ro, rd, c0, e0, n0);
  float best = -1.0;
  if (t0 > 0.0) { best = t0; bc = c0; bh = e0; nrm = n0; }
  if (tier > 0.5) {
    vec3 c1 = vec3(centre.x, (baseH + height) * 0.5, centre.y);
    vec3 e1 = vec3(ext.x * 0.66, (height - baseH) * 0.5, ext.y * 0.66);
    vec3 n1;
    float t1 = box(ro, rd, c1, e1, n1);
    if (t1 > 0.0 && (best < 0.0 || t1 < best)) { best = t1; bc = c1; bh = e1; nrm = n1; }
  }
  return best;
}

// The Eclipse tower beside the station: an elliptical glass drum with a
// sloping crown instead of a flat-topped box.
const vec3 E_POS = vec3(3.6, 0.0, -1.2);
const vec2 E_AX = vec2(0.95, 0.55);
const float E_H = 4.5;
const float E_SLOPE = 0.5;

float eclipse(vec3 ro, vec3 rd, out float top) {
  top = 0.0;
  vec3 o = ro - E_POS;
  vec2 o2 = o.xz / E_AX;
  vec2 d2 = rd.xz / E_AX;
  float A = dot(d2, d2);
  float B = dot(o2, d2);
  float disc = B * B - A * (dot(o2, o2) - 1.0);
  if (disc < 0.0) return -1.0;
  float root = sqrt(disc);
  float tn = (-B - root) / A;
  float tf = (-B + root) / A;
  float y = ro.y + rd.y * tn;
  float crown = E_H + E_SLOPE * (o2.x + d2.x * tn);
  if (y < 0.0) return -1.0;
  if (y <= crown) return tn;
  float tr = (E_H + E_SLOPE * o2.x - ro.y) / (rd.y - E_SLOPE * d2.x);
  if (tr > tn && tr < tf) { top = 1.0; return tr; }
  return -1.0;
}

vec3 eclipseFace(vec3 pos, vec3 rd, float t, float top, float phase) {
  vec3 l = pos - E_POS;
  vec2 q = l.xz / E_AX;
  float w = 0.0013 * t;
  if (top > 0.5) {
    float edge = (1.0 - length(q)) * 0.7;
    return C_TINT * (stroke(edge, w * 1.6) + 0.45 * stroke(edge - 0.2, w));
  }
  vec3 n = normalize(vec3(q.x / E_AX.x, 0.0, q.y / E_AX.y));
  float facing = abs(dot(rd, n));
  float crown = E_H + E_SLOPE * q.x;
  float theta = atan(q.y, q.x);
  float fade = smoothstep(0.04, 0.30, facing);
  float panes = (stroke(ruled(l.y, 0.24), w * 0.8) * 0.60
               + stroke(ruled(theta, TAU / 44.0) * 0.75, w * 0.8) * 0.35) * fade;
  float refl = smoothstep(0.45, 1.0, 0.5 + 0.5 * sin(theta * 2.0 + l.y * 0.9 + phase));
  float outline = stroke(crown - l.y, w * 1.6) + stroke(l.y, w * 1.4)
                + (1.0 - smoothstep(0.0, 0.10, facing)) * 0.8;
  vec3 col = C_AMBER * (outline + panes * (0.40 + 0.60 * refl));
  col += C_TINT * (panes * refl * 0.5 + outline * 0.35);
  return col;
}

// Glass faces: a bright outline, a window grid, and a slow band of
// reflected light that slides across the grid.
vec3 facade(vec3 pos, vec3 rd, vec3 bc, vec3 bh, vec3 nrm, float t, float seed, float phase) {
  vec3 l = pos - bc;
  float w = 0.0013 * t;
  if (nrm.y > 0.5) {
    float e = min(bh.x - abs(l.x), bh.z - abs(l.z));
    float inset = abs(e - 0.28 * min(bh.x, bh.z));
    return C_AMBER * (stroke(e, w * 1.4) + 0.40 * stroke(inset, w));
  }
  float side = step(0.5, nrm.x);
  float a = mix(l.x, l.z, side);
  float ha = mix(bh.x, bh.z, side);
  float y = l.y + bh.y;
  float e = min(ha - abs(a), min(2.0 * bh.y - y, y));
  float facing = abs(dot(rd, nrm));
  float fade = smoothstep(0.04, 0.30, facing) * (1.0 - smoothstep(17.0, 27.0, t));
  float panes = (stroke(ruled(y, 0.24), w * 0.8) * 0.55
               + stroke(ruled(a + ha, 0.20), w * 0.8) * 0.30) * fade;
  float refl = smoothstep(0.55, 1.0, 0.5 + 0.5 * sin(a * 1.4 + y * 1.1 + phase + seed * TAU));
  float shade = mix(0.85, 0.55, side);
  vec3 col = C_AMBER * (stroke(e, w * 1.4) + panes * (0.35 + 0.65 * refl)) * shade;
  col += C_TINT * panes * refl * 0.35 * shade;
  return col;
}

// Street level: block lines, four curving tracks, a ribbed station roof
// and trains that run both ways and pass out of sight under the roof.
vec3 ground(vec3 pos, float t, float phase) {
  float w = 0.0013 * t;
  float bend = 0.3 * pos.x + 0.5;
  float slope = 0.12 * cos(bend);
  float wn = (pos.z - (1.1 + 0.4 * sin(bend))) / sqrt(1.0 + slope * slope);
  float corridor = 1.0 - smoothstep(0.80, 0.86, abs(wn));

  float streets = min(ruled(pos.x, CELL), ruled(pos.z, CELL));
  vec3 col = C_AMBER * stroke(streets, w) * 0.22 * (1.0 - corridor);

  float inTracks = 1.0 - smoothstep(0.60, 0.62, abs(wn));
  float tc = abs(mod(wn + 0.6, 0.3) - 0.15);
  float rails = stroke(abs(tc - 0.045), w * 0.8) * inTracks * 0.8;
  float kerb = stroke(abs(abs(wn) - 0.74), w) * 0.5;

  float cx = abs(pos.x - 3.2);
  float under = (1.0 - smoothstep(2.0, 2.02, cx)) * (1.0 - smoothstep(0.78, 0.80, abs(wn)));
  float canopy = (stroke(ruled(pos.x, 0.16), w * 0.8) * 0.55
                + stroke(abs(wn), w) * 0.6
                + stroke(min(2.0 - cx, 0.78 - abs(wn)), w * 1.3)) * under;

  float trains = 0.0;
  float lamps = 0.0;
  float cover = 0.0;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float dir = 1.0 - 2.0 * fi;
    float lane = -0.15 + 0.3 * fi;
    // A train every 24 units; one loop moves each exactly one spacing on.
    float along = mod(pos.x - dir * 24.0 * phase / TAU + fi * 9.0 + 12.0, 24.0) - 12.0;
    float across = wn - lane;
    float body = (1.0 - smoothstep(1.10, 1.12, abs(along)))
               * (1.0 - smoothstep(0.085, 0.095, abs(across)));
    float shell = stroke(min(1.10 - abs(along), 0.085 - abs(across)), w);
    float joints = stroke(ruled(along, 0.55), w * 0.8) * 0.6;
    trains += (shell + joints) * body;
    cover = max(cover, body);
    vec2 lamp = vec2(along - dir * 1.2, across);
    lamps += exp(-dot(lamp, lamp) / 0.0035);
  }

  // The roof hides whatever passes beneath it.
  float open = 1.0 - under;
  col += C_AMBER * ((rails + kerb) * (1.0 - 0.7 * under) + canopy) * (1.0 - cover * open);
  col += C_TINT * trains * 0.9 * open;
  col += C_WHITE * lamps * 0.8 * open;
  return col;
}

void main() {
  float phase = u_phase;
  vec2 p = (v_uv - 0.5) * 2.0 * vec2(u_aspect, 1.0);

  // The city floats inside the frame and dissolves before every edge.
  // On the strip only the last square at each end fades out.
  float ex = max(abs(p.x) - (u_aspect - 1.0), 0.0);
  float rim = pow(pow(ex, 4.0) + pow(abs(p.y), 4.0), 0.25);
  float mask = 1.0 - smoothstep(0.66, 0.97, rim);
  if (mask <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // A high, steep viewpoint that sways very slowly. The eye slides along the
  // tracks with the horizontal position, so the whole strip is seen from the
  // same angle and nothing stretches towards the ends.
  vec3 look = vec3(3.2, 0.0, -0.4);
  float ang = 0.42 + 0.05 * sin(phase);
  vec3 eye = look + vec3(sin(ang) * 7.4, 9.0 + 0.3 * cos(phase), cos(ang) * 7.4);
  vec3 f = normalize(look - eye);
  vec3 r = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
  vec3 u = cross(r, f);
  vec3 ro = eye + vec3(p.x * 6.8, 0.0, 0.0);
  vec3 rd = normalize(p.y * u + 1.7 * f + vec3(0.00013, 0.0, 0.00007));
  if (rd.y > -0.03) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // Walk the street grid block by block from roof height down to the ground.
  float tEnd = -ro.y / rd.y;
  float tStart = (ROOF - ro.y) / rd.y;
  vec2 o = (ro.xz + rd.xz * tStart) / CELL;
  vec2 d = rd.xz / CELL;
  vec2 cell = floor(o);
  vec2 stp = vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0);
  vec2 inv = 1.0 / max(abs(d), vec2(0.00001));
  vec2 tNext = tStart + (cell + 0.5 + 0.5 * stp - o) * stp * inv;

  float tHit = -1.0;
  vec3 bc = vec3(0.0);
  vec3 bh = vec3(0.0);
  vec3 nrm = vec3(0.0, 1.0, 0.0);
  float top = 0.0;
  float special = 0.0;
  for (int i = 0; i < 36; i++) {
    if (abs(cell.x - 1.0) < 0.5 && abs(cell.y + 1.0) < 0.5) {
      tHit = eclipse(ro, rd, top);
      special = step(0.0, tHit);
    } else {
      tHit = tower(cell, ro, rd, bc, bh, nrm);
    }
    if (tHit > 0.0) break;
    if (min(tNext.x, tNext.y) > tEnd) break;
    if (tNext.x < tNext.y) { cell.x += stp.x; tNext.x += inv.x; }
    else { cell.y += stp.y; tNext.y += inv.y; }
  }

  float t = tEnd;
  vec3 col;
  if (tHit > 0.0 && special > 0.5) {
    t = tHit;
    col = eclipseFace(ro + rd * t, rd, t, top, phase);
  } else if (tHit > 0.0) {
    t = tHit;
    float seed = hash21(floor(bc.xz / CELL));
    col = facade(ro + rd * t, rd, bc, bh, nrm, t, seed, phase);
  } else {
    col = ground(ro + rd * t, t, phase);
  }
  col *= exp(-0.06 * max(t - 13.0, 0.0)) * mask;

  // Crossings add light; rescale instead of clipping so the hue never shifts.
  float peak = max(col.r, max(col.g, col.b));
  col /= max(1.0, peak);
  gl_FragColor = vec4(col, clamp(peak, 0.0, 1.0));
}
`;