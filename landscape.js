import { random } from './geometry.js';
import { planting } from './grove.js';

// Continental slopes, tidal islands and the cuttings share the same height
// field. The rail itself is rebased while the viewer is inside the tunnel.
export const datum = -4.6;
export const summit = { x: -225, z: -111, y: 73 };
const tau = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const seed = Float32Array.from({ length: 65536 }, random(3497));
const hash = (x, z) => seed[((z & 255) << 8) | (x & 255)] * 2 - 1;
function noise(x, z) {
  const u = Math.floor(x),
    v = Math.floor(z);
  const a = ease(x - u),
    b = ease(z - v);
  return mix(mix(hash(u, v), hash(u + 1, v), a), mix(hash(u, v + 1), hash(u + 1, v + 1), a), b);
}
function strata(x, z) {
  let total = 0,
    weight = 0.63;
  for (let i = 0; i < 5; i++) {
    total += noise(x, z) * weight;
    const px = x;
    x = 1.723 * x + 1.339 * z + 30;
    z = 1.723 * z - 1.339 * px;
    weight *= 0.53;
  }
  return total;
}
// Share vertices to keep the surface watertight. Central differences give
// the cliff faces their continuous lighting and the trees a slope to test.
function patch(b, cols, rows, kind, sample, closed = false) {
  const start = b.pos.length / 3,
    p = b.pos;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < cols; i++) {
      const [x, y, z, shade] = sample(i / (closed ? cols : cols - 1), j / rows);
      p.push(x, y, z);
      b.tint.push(shade, 1, 1);
      b.props.push(kind, 0);
      b.uvs.push(-1, 0);
    }
  }
  for (let j = 0; j <= rows; j++) {
    const first = start + j * cols;
    for (let i = 0; i < cols; i++) {
      const k = first + i,
        left = i ? k - 1 : closed ? k + cols - 1 : k,
        right = i + 1 < cols ? k + 1 : closed ? first : k;
      if (j < rows && k !== right) b.indices.push(k, right, k + cols, right, right + cols, k + cols);
      const back = j ? k - cols : k,
        fore = j < rows ? k + cols : k;
      const diff = (a, c, d) => p[3 * a + d] - p[3 * c + d];
      const u = diff(right, left, 0),
        v = diff(right, left, 1),
        w = diff(right, left, 2);
      const a = diff(fore, back, 0),
        c = diff(fore, back, 1),
        d = diff(fore, back, 2);
      const x = v * d - w * c,
        y = w * a - u * d,
        z = u * c - v * a;
      const mag = (y < 0 ? -1 : 1) / Math.max(0.0000001, Math.hypot(x, y, z));
      b.norms.push(x * mag, y * mag, z * mag);
    }
  }
}

// A caldera, a steep rim and deep branching gullies that flatten out
// towards the bay. Use a periodic domain so the ridge never has a seam.
function volcano(b) {
  patch(
    b,
    368,
    58,
    26,
    (u, v) => {
      const a = tau * u,
        c = Math.cos(a),
        s = Math.sin(a);
      const r = 1.4 + 141 * v ** 1.23,
        t = Math.max(0, r - 7.5) / 134.9;
      // Wide outcrops interrupt the radial drainage. Cut tributaries where
      // pairs of spurs meet, with a shallower fan of debris at the foot.
      const shoulder = noise(c * 3.2 + v * 2.4, s * 3.2 + v);
      const cut = shoulder * 0.089 + (v + 0.2) * 0.094 * noise(c * 9 + v * 4, s * 9 + v * 3);
      const across = 13 * Math.cos(a + cut),
        along = 13 * Math.sin(a + cut);
      const folds = strata(across, along + 1.45 * v);
      const spurs = Math.abs(strata(across * 2 + v * 2, along * 2));
      const rim = 1 - ease((r - 1.4) / 4.2);
      const slope = (summit.y - 0.4) * Math.max(0, 1 - t) ** 1.955;
      const channel = Math.exp(-7 * spurs) * ease((r - 6) / 11);
      const offset =
        Math.sin(Math.PI * t ** 0.74) * (shoulder * 5.6 + folds * 6.2 + spurs * 5.2 - 1.3 - 4.1 * channel);
      const crags = strata(21 * c + v * 22, 21 * s + v * 2);
      const y =
        slope +
        offset +
        crags * (0.82 + 0.42 * Math.sin(Math.PI * v)) +
        folds * 0.84 +
        shoulder * (1.03 + 1.62 * ease(t * 9)) * (1 - v) -
        rim * 4.9 -
        10 * ease((v - 0.81) / 0.19);
      return [summit.x + c * r, y, summit.z + s * r, folds * 0.72 + spurs * 0.63 + crags * 0.24];
    },
    true,
  );
}

function ridge(b, side, layer) {
  const far = layer === 1;
  const offset = side < 0 ? 0 : 278;
  patch(b, 431, far ? 14 : 23, 8, (u, v) => {
    const z = (u - 0.5) * 968;
    const s = z + offset;
    const base = far ? 192 : 117;
    const x = side * (base + (far ? 94 : 69) * v + 11 * strata(s * 0.029, v * 1.43 + layer * 11));
    const f = z + 8 * noise(s * 0.011, 3 + v * 4);
    const folds = strata(f * 0.023 + layer * 13, v * 1.27 + side * 2);
    const rock = 1 - Math.abs(strata(f * 0.026, layer * 4 + v * 2));
    const y = (far ? 48 : 27) * (1 + 0.59 * folds + 0.31 * noise(s * 0.014, layer) + 0.21 * rock);
    const saddle = side < 0 ? ease(Math.abs(z + 86) / 134) : 1;
    const envelope = Math.sin(Math.PI * v) ** 0.84;
    return [x, datum - 6 + y * (0.29 + 0.61 * saddle) * envelope, z, 0.48 + folds * 0.17 + 0.21 * rock];
  });
}
export function shoreline(side, z) {
  const s = z + (side < 0 ? 0 : 237);
  const channel = side < 0 ? 68 : 51;
  return (
    channel +
    13 * noise(s * 0.018, 69) +
    6 * strata(s * 0.058, 55) +
    (side < 0 ? 13 * ease(1 - Math.abs(z) / 108) : 0)
  );
}
function slope(side, z, t) {
  const v = z + (side < 0 ? 0 : 309);
  const x = shoreline(side, z) + t * 87;
  const f = z + 0.12 * x + 3 * noise(x * 0.149, v * 0.075);
  const crest = 1 - Math.abs(strata(f * 0.032, x * 0.022 + 1.2));
  const detail = strata(f * 0.113, x * 0.141);
  const peak =
    side < 0
      ? 0.65 - 0.408 * ease(1 - Math.abs(z + 76) / 97) - 0.255 * ease(1 - Math.abs(z - 67) / 74)
      : 0.751;
  const rise = peak * (18 + 22 * noise(v * 0.013, 31) + 15 * crest + 14 * strata(f * 0.034, x * 0.023));
  const y =
    datum -
    2.91 +
    ease(t * 16) * 5.1 +
    Math.sin(Math.PI * t) ** 0.958 * Math.max(5.8, rise) +
    detail * (1.733 + ease(t * 7) * 1.648) -
    10 * ease((t - 0.72) / 0.28);
  return [side * x, y, z, 0.35 + 0.28 * detail + 0.33 * crest];
}
export function highlands(b, forest, small = false) {
  const rand = random(43979),
    tree = planting(forest, rand);
  volcano(b);
  for (const side of [-1, 1]) {
    ridge(b, side, 1);
    ridge(b, side, 0);
    const cols = small ? 401 : 557,
      rows = small ? 29 : 39;
    const start = b.pos.length / 3;
    patch(b, cols, rows, 25, (u, v) => slope(side, (u - 0.5) * 762, v ** 1.27));
    for (let i = start; i < b.pos.length / 3; i++) {
      const [x, y, z] = b.pos.slice(3 * i, 3 * i + 3);
      if (y < -3.11 || b.norms[3 * i + 1] < 0.382 || Math.abs(z) > 281) continue;
      const p = noise(z * 0.051, x * 0.046);
      if (rand() > 0.89 + 0.318 * p || Math.abs(x) > 137) continue;
      const h = 1.58 + rand() * 3.446 + Math.max(0, p * 1.15);
      const cedar = rand() < 0.524 + p * 0.332;
      tree(x, y - 0.191 * h, z, h, cedar ? 0 : 3, false, 0.821 + rand() * 0.381);
      if (Math.abs(x) < 109 && rand() < 0.793) {
        tree(
          x + rand() * 0.81,
          y - 0.935,
          z + (rand() - 0.5) * 3.1,
          h * 0.87,
          rand() < 0.41 ? 0 : 3,
          false,
          1.19,
        );
      }
    }
  }
}

// The tunnel shoulders are carved from rock, narrowing towards both
// portals. Keep every outcrop outside the swept width of the carriages.
export function cuttings(b, forest) {
  const rand = random(1346),
    tree = planting(forest, rand);
  for (const k of [-1, 1]) {
    const first = b.pos.length / 3;
    patch(b, 153, 29, 25, (u, v) => {
      const z = 161 + 168 * u;
      const edge = ease(Math.min(u, 1 - u) * 5.6);
      const surge = strata(z * 0.039, 2 + v * 3);
      const cliff = strata(z * 0.19, v * 7);
      const x = 3.21 + 40 * v + Math.max(0, 1.56 + cliff + 0.91 * surge);
      const rise = 34 * Math.sin(v * Math.PI) ** 0.68;
      const y = datum - 3.6 + edge * (rise * (0.849 + 0.22 * surge) + 8 + cliff * 3.35 + surge * 6);
      return [-1.67 + k * x, y, z, 0.52 + cliff * 0.35 + surge * 0.24];
    });
    for (let i = first; i < b.pos.length / 3; i++) {
      const [x, y, z] = b.pos.slice(i * 3, i * 3 + 3);
      if (y < -4.12 || b.norms[i * 3 + 1] < 0.39 || rand() > 0.247) continue;
      const h = 1.78 + rand() * 3.78;
      tree(x, y - 0.51, z, h, rand() < 0.596 ? 0 : 3, true);
    }
  }
}

// Tidal rocks are flattened across the grain. Their bottoms penetrate the
// water so the same mesh can be used to calculate the line of the surf.
export function rock(b, rand, x, z, height, radius, squeeze = 1) {
  const start = rand() * tau,
    c = 0.48 + rand() * 0.45;
  patch(
    b,
    12,
    5,
    25,
    (u, v) => {
      const a = start + tau * u,
        r = (1.03 + rand() * 0.24) * radius * (0.009 + (1 - v) ** 0.46);
      const y = datum - 1.2 + (1.2 + height) * v + (rand() - 0.5) * height * (1.07 - v) * 0.38;
      return [x + Math.cos(a) * r + v * 0.25 * radius, y, z + Math.sin(a) * r * squeeze, c];
    },
    true,
  );
}
