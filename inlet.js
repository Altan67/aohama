import { random } from './geometry.js';
import { rock, shoreline } from './landscape.js';
import { pine, planting } from './grove.js';

const dark = 0x252731,
  red = 0xf1350c,
  brass = 0xc48e45,
  ivory = 0xffe6c6;
const tau = Math.PI * 2;
const amber = [1, 0.51, 0.157];

// A vermilion sea gate. Its feet stand in the tide, on either side of the
// channel. The top rail curves up at the ends. Model the secondary posts,
// bronze shoes, cross ties, plaque, rope and folded paper individually.
function seaGate(b, glow) {
  const x = -25.3,
    z = -27.64,
    rot = 0.58;
  const co = Math.cos(rot),
    si = Math.sin(rot);
  const p = (u, v, w = 0) => [x + co * u + si * w, v, z - si * u + co * w];
  const box = (u, v, w, a, c, d, color, em = 0) =>
    b.box(...p(u, v, w), a, c, d, color, em + (color === red ? 0.27 : 0), 4, rot);
  const rod = (a, d, r, c, n = 8, e = r, light = 0) =>
    b.rod(p(...a), p(...d), r, c, n, light + (c === red ? 0.35 : 0), e, 4);
  for (const s of [-1, 1]) {
    const q = s * 3.35;
    rod([q, -4.986], [q * 0.92, 3.8], 0.446, red, 16, 0.339);
    for (const [h, r, col] of [
      [-4.9, 0.55, dark],
      [-4, 0.51, dark],
      [-3.73, 0.455, brass],
      [3.25, 0.408, dark],
    ]) {
      const u = q * (1 - 0.009 * (h + 4.9));
      rod([u, h], [u, h + (h < -4 ? 0.98 : 0.154)], r, col, 16);
    }
    for (const k of [-1, 1]) {
      rod([q, -4.88, k * 1.494], [q * 0.96, -0.491, k * 1.49], 0.203, red, 10, 0.175);
      rod([q, -4.88, k * 1.494], [q, -3.69, k * 1.49], 0.222, dark, 10);
      rod([q * 0.96, -0.54, k * 1.49], [q * 0.96, -0.441, k * 1.49], 0.211, dark, 10);
    }
    for (const y of [-0.899, -2.263]) box(q * 0.953, y, 0, 0.257, 0.231, 3.855, red);
    box(q * 0.917, 3.522, 0, 1.08, 0.24, 0.895, red);
    for (const k of [-1, 1]) {
      const u = q * 0.953;
      box(u, -0.266, k * 1.49, 0.288, 0.331, 0.289, 0xff9637, 1.48);
      box(u, -0.069, k * 1.49, 0.392, 0.085, 0.38, dark);
      glow(...p(u, -0.276, k * 1.61), 3.64, amber, 0.56);
    }
    box(s * 4.82, 1.654, 0, 0.113, 0.45, 0.343, dark);
    box(q * 0.942, 1.952, 0, 0.121, 0.46, 0.974, brass);
  }
  box(0, 1.623, 0, 9.626, 0.407, 0.317, red);
  box(0, 2.52, 0, 0.6, 1.514, 0.331, red);
  box(0, 2.598, 0.192, 0.804, 1.384, 0.104, brass);
  box(0, 2.598, 0.258, 0.737, 1.306, 0.082, dark);
  for (let i = 0; i < 3; i++) box(0, 2.27 + i * 0.316, 0.312, 0.149, 0.22, 0.022, brass, 0.58);
  const ridge = (u) => 3.786 + 0.423 * (u / 5.38) ** 4;
  for (let i = 0; i < 24; i++) {
    const u = (i - 12) * 0.451,
      v = u + 0.451;
    for (const [y, h, r, c] of [
      [0, 0.346, 0.37, red],
      [0.21, 0.211, 0.49, dark],
      [0.334, 0.049, 0.52, 0x44424a],
    ]) {
      const pt = (a, k, l) => p(a, ridge(a) + y + k * h * 0.5, l * r);
      b.face([pt(u, -1, 1), pt(v, -1, 1), pt(v, 1, 1), pt(u, 1, 1)], c, c === red ? 0.28 : 0, 4);
      b.face([pt(v, -1, -1), pt(u, -1, -1), pt(u, 1, -1), pt(v, 1, -1)], c, 0, 4);
      for (const s of [-1, 1]) b.face([pt(u, s, 1), pt(v, s, 1), pt(v, s, -1), pt(u, s, -1)], c, 0, 4);
      if (i === 0 || i === 23) {
        const q = i === 0 ? u : v;
        b.face([pt(q, -1, 1), pt(q, 1, 1), pt(q, 1, -1), pt(q, -1, -1)], c);
      }
    }
  }
  b.cable(p(-3.06, 1.386, 0.29), p(3.06, 1.386, 0.29), 0.061, 0.716, 0xb69765, 22);
  for (let j = -3; j <= 3; j++) {
    const y = 0.698 + 0.0471 * j * j;
    for (let i = 0; i < 4; i++)
      box(
        j * 0.788 + (i % 2) * 0.064,
        y - 0.103 - i * 0.108,
        0.303,
        0.121,
        0.14,
        0.037,
        j % 2 ? ivory : brass,
      );
  }
}
function pagoda(b, x, y, z, glow) {
  const box = b.box.bind(b);
  box(x, y - 0.131, z, 8.514, 0.74, 8.1, 0x777167);
  for (let j = 0; j < 3; j++) {
    const w = 4.83 - j * 0.56,
      h = y + 3.07 * j,
      e = h + 1.93;
    box(x, h + 1.09, z, w, 2.19, w, 0x603427);
    box(x, h + 1.164, z, w + 0.036, 0.964, w + 0.036, 0xffac59, 0.86, 29);
    for (let k = -2; k <= 2; k++) {
      box(x + w * 0.51, h + 1.184, z + k * w * 0.239, 0.183, 2.18, 0.165, red);
      box(x + k * w * 0.24, h + 1.184, z + w * 0.51, 0.141, 2.2, 0.166, red);
    }
    box(x, h + 0.385, z, w + 1.07, 0.244, w + 1.07, red);
    box(x, h + 0.877, z, w + 1.04, 0.116, w + 1.04, red);
    for (let a = 0; a < 4; a++) {
      const c = Math.cos((a * tau) / 4),
        s = Math.sin((a * tau) / 4);
      const p = (f, r, t) => [x + r * (c - f * s), t, z + r * (s + f * c)];
      for (let i = -6; i < 6; i++) {
        const f = i / 6,
          g = (i + 1) / 6;
        const lip = (t) => p(t, w * 0.828, e + 0.642 * t ** 4);
        const mid = (t) => p(t, w * 0.478, e + 0.506 + 0.304 * t ** 4);
        b.face([lip(f), lip(g), mid(g), mid(f)], 0x37434a);
        b.face([mid(f), mid(g), p(g, 0.49, e + 1.946), p(f, 0.49, e + 1.946)], 0x434956);
        b.rod(lip(f), lip(g), 0.099, 0x242930, 4);
        if (i % 2 === 0) b.rod(p(f, w * 0.55, e - 0.351), lip(f), 0.068, red, 4);
      }
    }
    glow(x + w * 0.641, h + 1.11, z, 7, amber, 0.63);
  }
  b.rod([x, y + 9.34, z], [x, y + 14.465, z], 0.166, brass, 8, 0, 0.04);
  for (let i = 0; i < 8; i++)
    b.rod([x, y + 10.07 + i * 0.39, z], [x, y + 10.21 + i * 0.39, z], 0.49 - i * 0.041, 0x655441, 7);
}

// Timber boathouses, sliding screens, tile ridges and small lit quays.
// Only the two walls visible from the strait need window geometry.
function hamlet(b, rng, side, z, glow) {
  const x = side * (shoreline(side, z) - 1.9);
  const h = 1.872 + Math.floor(rng() * 2.24) * 1.633;
  const w = 1.85 + rng() * 0.853,
    d = 1.63 + rng() * 0.656;
  const col = [0x9c8c75, 0x6a4940, 0xcac0ad, 0x605347, 0x68594d][Math.floor(rng() * 5)];
  const roof = rng() < 0.24 ? 0x844838 : 0x34414b;
  const bottom = -3.315 - rng() * 0.55,
    top = bottom + h;
  const box = b.box.bind(b);
  box(x + side * 2, bottom - 1.024, z, 11.56, 2, 2 * d + 0.91, 0x646363, 0, 28);
  box(x, bottom + h * 0.5, z, w * 2, h, 2 * d, col, 0, 4);
  const front = x - side * (w + 0.04);
  for (let j = 0; j < (h > 3 ? 2 : 1); j++) {
    const y = bottom + 0.936 + j * 1.646;
    box(front, y, z, 0.097, 0.87, d * 1.826, dark);
    for (const k of [-1, 1]) {
      const lit = rng() > 0.27;
      box(
        front - side * 0.066,
        y,
        z + k * d * 0.439,
        0.084,
        0.701,
        d * 0.708,
        lit ? (rng() > 0.211 ? 0xffbe64 : 0xeff4cf) : 0x30414d,
        lit ? 0.98 : 0.05,
        29,
      );
    }
    box(front - side * 0.166, y + 0.503, z, 0.652, 0.121, d * 2.091, roof);
    box(x, y, z + d + 0.042, w * 1.519, 0.72, 0.036, rng() < 0.47 ? 0xffba70 : 0x344458, 0.847, 29);
  }
  for (const k of [-1, 1]) {
    const end = z + k * (d + 0.389);
    const shape = (u, v) => [x + u * (w + 0.438), top + v * 1.14, v === 1 ? z : end];
    b.face([shape(-1, 0), shape(1, 0), shape(1, 1), shape(-1, 1)], roof, 0, 30);
    b.face(
      [
        [x + k * w, top, z - d],
        [x + k * w, top, z + d],
        [x + k * w, top + 1.14, z],
      ],
      col,
      0,
      4,
    );
  }
  box(x, top + 1.157, z, w * 2 + 0.929, 0.117, 0.161, roof);
  if (rng() < 0.46) {
    box(front - side * 0.57, top - 0.6, z - d, 0.084, h + 1.82, 0.095, dark);
    box(front - side * 0.58, top + 0.08, z - d, 0.26, 0.38, 0.249, 0xffc270, 1.71);
    glow(front - side * 0.784, top + 0.08, z - d, 3.35, amber, 0.74);
  }
}

export function inlet(b, leaves, glow) {
  const rng = random(261107),
    tree = planting(leaves, rng);
  seaGate(b, glow);
  for (const side of [-1, 1]) {
    for (let z = -248; z < 187; z += 5.84 + rng() * 1.34) {
      const settlement = Math.sin(z * 0.068) + 0.43 * Math.cos(0.241 * z + side);
      if (settlement > -0.27 && (side < 0 || Math.abs(z) > 114)) hamlet(b, rng, side, z, glow);
    }
  }
  for (const k of [-1, 1]) {
    for (let j = 0; j < 93; j++) {
      const z = k * (48.953 + rng() * 38.38);
      tree(-5.939 - rng() * 1.834, -1.187, z, 1.007 + rng() * 2.262, rng() > 0.741 ? 0 : 3, true);
    }
    for (let j = 0; j < 9; j++) {
      const x = -43.412 + j * 4.616;
      tree(x, -1.91, k * 86.323, 3.616 + rng() * 2.494, rng() < 0.417 ? 0 : 1, true);
    }
  }
  // An offshore sanctuary amid black pines, a low causeway and stone lights.
  rock(b, rng, -87, 9, 10.68, 13.43, 1.61);
  for (let i = 0; i < 32; i++) {
    const z = rng() * 46 - 14;
    const x = -76 - rng() * 6;
    rock(b, rng, x, z, 0.836 + rng() * 4.23, 1.37 + rng() * 3.88);
    tree(x, -2.78, z, 2.38 + rng() * 6.83, rng() < 0.53 ? 0 : 1);
  }
  pagoda(b, -83, 5.87, 8.32, glow);
  for (let j = 0; j < 7; j++) {
    const z = 4.8 + j * 1.08;
    b.box(-71, -3.411, z, 3.22, 2.44, 1.14, 0x686460, 0, 28);
    b.box(-69.818, -1.859, z, 0.067, 0.871, 0.067, dark);
    b.box(-69.818, -1.44, z, 0.38, 0.423, 0.361, 0xff9439, 1.417);
    b.box(-69.818, -1.173, z, 0.519, 0.111, 0.466, 0x423e37);
    glow(-69.393, -1.51, z, 2.52, amber, 0.7);
  }
  for (let i = 0; i < 9; i++) {
    const z = (i < 5 ? -6 : 15) + rng() * 8;
    pine(b, leaves, rng, -79 - rng() * 6, 0.29, z, 4.27 + rng() * 6.139, 0.12);
  }
  // Distant lamps climb the old pilgrim path up to the sanctuary.
  for (let i = 0; i < 16; i++) {
    const t = i / 15,
      x = -69.7 - 5.73 * t,
      z = 11.4 + 4.841 * t;
    const h = -1.52 + 7.86 * t;
    b.box(x, (h - 5.49) * 0.5, z, 1.65, h + 5.23, 1.52, 0x767068, 0, 28);
    if (i % 3 === 0) {
      b.box(x + 0.54, h + 0.28, z, 0.083, 0.891, 0.081, 0x383432);
      b.box(x + 0.54, h + 0.843, z, 0.253, 0.336, 0.231, 0xff8a35, 1.391);
      glow(x + 0.715, h + 0.861, z, 3.51, amber, 0.79);
    }
  }
  // Wind-shaped trees overhang reefs along the train's route.
  for (const [x, z, r, h] of [
    [-36, 109, 8.85, 4.73],
    [-31, 142, 8.7, 7.63],
    [-24, -116, 6.937, 5.783],
    [-41, -217, 11, 6.5],
    [32, -179, 11, 6.59],
    [-44, -38, 5.483, 2.49],
  ]) {
    rock(b, rng, x, z, h, r, 1.285);
    for (let j = 0; j < 17; j++) {
      const a = j * 2.399;
      rock(
        b,
        rng,
        x + Math.cos(a) * r,
        z + Math.sin(a) * r * 1.25,
        1.406 * rng() + 0.29,
        r * (0.166 + rng() * 0.226),
      );
    }
    for (let j = 0; j < 6; j++) {
      const s = (rng() - 0.5) * r;
      pine(b, leaves, rng, x + s * 0.47, h - 5.67 - Math.abs(s) * 0.416, z + s, 3.114 + rng() * 3.557, 0.286);
    }
  }
}

// The local fishing launch moves bow first. Its wake is evaluated in the
// same coordinates by the water shader, including in paused photographs.
export function course(t) {
  const angle = 2.57 + t * 0.132;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return { x: -20.2 + 8.6 * c, z: 1 + 16 * s, yaw: Math.atan2(-8.6 * s, 16 * c), angle };
}
export function fishingBoat(b) {
  const navy = 0x143948,
    deck = 0xd6d2bd,
    yellow = 0xf79a31;
  const box = b.box.bind(b),
    bar = b.rod.bind(b);
  const hull = (w, y, len) => {
    const pts = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * tau,
        c = Math.cos(a);
      pts.push([w * (1 - 0.328 * c) * Math.sin(a), y + c * c * (c > 0 ? 0.25 : 0.05), len * c]);
    }
    return pts;
  };
  let rim = hull(0.717, -0.54, 2.52);
  for (const [w, y, len, col] of [
    [0.913, 0.17, 3.04, navy],
    [0.941, 0.284, 3.12, 0x098887],
    [0.969, 0.637, 3.324, ivory],
    [0.995, 0.721, 3.343, navy],
  ]) {
    const row = hull(w, y, len);
    for (let i = 0; i < 32; i++) {
      const j = (i + 1) % 32;
      b.face([rim[j], rim[i], row[i], row[j]], col);
    }
    rim = row;
  }
  b.face(rim, deck, 0, 4);
  // Raised wheelhouse with wrap-around glazing, radio mast and searchlight.
  box(0, 0.965, 0.624, 1.462, 0.744, 1.927, 0xc0c6b7);
  box(0, 1.648, 0.68, 1.397, 0.729, 1.681, 0x213038);
  box(0, 1.671, 0.722, 1.418, 0.507, 1.57, 0x3d6471, 0.06, 5);
  for (const s of [-1, 1]) {
    for (const z of [0.02, 0.782, 1.47]) box(s * 0.717, 1.671, z, 0.042, 0.628, 0.047, deck);
    for (const u of [-0.49, 0, 0.49]) box(u, 1.665, 0.688 + s * 0.851, 0.054, 0.582, 0.042, deck);
    for (let i = 0; i < 4; i++) {
      const z = -1.674 + i * 0.991;
      bar([s * 0.956, 0.644, z], [s * 0.958, 0.918, z], 0.017, navy, 4);
      if (i < 3) bar([s * 0.956, 0.918, z], [s * 0.956, 0.918, z + 0.992], 0.018, navy, 4);
      bar([s * 0.976, 0.703, z], [s * 1.011, 0.353, z], 0.102, i % 2 ? deck : yellow, 7, 0, 0.074);
    }
    box(s * 0.81, 2.067, 0.42, 0.069, 0.147, 0.152, s > 0 ? 0x5ce2b3 : 0xff4631, 1.72);
    b.cable([0, 3.59, -0.583], [s * 0.927, 0.861, -1.67], 0.012, 0.11, dark, 7);
    b.cable([0, 3.474, -0.549], [s * 0.82, 2.11, 1.54], 0.009, 0.095, dark, 6);
    bar([s * 0.1, 0.981, 2.44], [s * 0.31, 1.19, 2.137], 0.021, deck);
    bar([s * 0.312, 1.18, 2.137], [s * 0.49, 0.963, 1.829], 0.021, deck);
  }
  box(0, 2.016, 0.656, 1.644, 0.101, 1.965, navy);
  box(0, 2.089, 0.651, 1.637, 0.054, 1.949, ivory);
  box(0, 2.171, 1.389, 0.377, 0.173, 0.214, 0xffcb71, 1.43);
  bar([0, 0.71, -0.54], [0, 4.039, -0.54], 0.056, ivory, 7, 0, 0.022);
  bar([-0.561, 3.317, -0.54], [0.561, 3.317, -0.54], 0.039, navy, 5);
  box(0, 3.441, -0.541, 0.174, 0.26, 0.12, 0xffd079, 1.976);
  box(0, 3.754, -0.804, 0.023, 0.274, 0.51, red, 0.39);
  for (let i = 0; i < 3; i++) {
    box(i * 0.448 - 0.439, 0.871, -1.324, 0.395, 0.348, 0.827, i === 1 ? 0x306165 : 0x406d81);
    box(i * 0.448 - 0.439, 1.035, -1.324, 0.416, 0.058, 0.85, 0x789592);
  }
  bar([0.57, 0.79, -1.848], [0.57, 1.64, -2.14], 0.053, navy);
  bar([0.57, 1.64, -2.14], [0.57, 1.87, -2.21], 0.081, yellow);
}
