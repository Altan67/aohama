import { Batch } from './geometry.js';
import { carLength as L, carPitch, doorCentres } from './walk.js';

const green = 0x11655b,
  trim = 0x133e3c,
  cream = 0xf5ebce,
  accent = 0xe8722e;
const iron = 0x3e4547,
  tyre = 0x1b1b1b,
  silver = 0xacada7,
  rubber = 0x182122,
  glass = 0x9caeaa;
const pi = Math.PI;
const x = -1.67;

// Rounded frame with a true opening. The gasket, frame and glass sit at
// different depths. The viewing direction can be either end or either side.
function windowPane(b, panes, cx, cy, cz, w, h, r, side, dir) {
  const point = (u, v, d) => (side ? [cx + dir * d, cy + v, cz - dir * u] : [cx + dir * u, cy + v, cz + dir * d]);
  const ring = (gap, z) => {
    const pts = [];
    for (let i = 0; i < 4; i++) {
      const a = (i * pi) / 2;
      for (let j = 0; j <= 5; j++) {
        const theta = a + (pi * j) / 10;
        pts.push(
          point(
            (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r) + (r + gap) * Math.cos(theta),
            (i < 2 ? 1 : -1) * (h / 2 - r) + (r + gap) * Math.sin(theta),
            z,
          ),
        );
      }
    }
    return pts;
  };
  let inner = ring(0, 0);
  panes.face(inner, glass, 0, 11);
  for (const [offset, d, color] of [
    [0.013, 0.018, rubber],
    [0.039, 0.016, 0x29302f],
    [0.05, 0.019, silver],
    [0.069, -0.01, iron],
  ]) {
    const edge = ring(offset, d);
    for (let i = 0; i < inner.length; i++) {
      const j = (i + 1) % inner.length;
      b.face([inner[i], edge[i], edge[j], inner[j]], color, 0, 6);
    }
    inner = edge;
  }
}
function carriageDoor(b, panes, center, k, s) {
  const plate = (o, y, dz, w, h, c, m = 13) => b.box(x + k * o, y, center + s * dz, 0.033, h, w, c, 0, m);
  plate(1.379, 0.568, 0.345, 0.683, 1.05, green);
  plate(1.382, 0.956, 0.345, 0.686, 0.041, cream);
  plate(1.384, 1.044, 0.345, 0.686, 0.072, accent);
  plate(1.38, 1.171, 0.345, 0.687, 0.169, cream);
  plate(1.38, 2.284, 0.345, 0.687, 0.146, cream);
  for (const edge of [0.058, 0.634]) plate(1.38, 1.74, edge, 0.109, 0.96, cream);
  windowPane(b, panes, x + k * 1.404, 1.736, center + s * 0.346, 0.456, 0.937, 0.069, true, k);
  plate(1.398, 1.218, 0.014, 0.025, 2.252, iron, 6);
  plate(1.399, 0.121, 0.348, 0.68, 0.107, silver, 6);
  plate(1.397, 0.588, 0.088, 0.035, 0.43, trim);
  // Rubber leading edge and the warning label on the saloon face.
  plate(1.343, 1.181, 0.024, 0.044, 2.139, rubber, 6);
  plate(1.337, 1.18, 0.063, 0.029, 2.136, 0xe7a331);
  plate(1.346, 1.105, 0.361, 0.422, 0.123, cream);
  b.sign('doorAlert', x + k * 1.325, 1.105, center + s * 0.361, 0.406, 0.103, (-k * pi) / 2, 0.779);
  plate(1.345, 0.369, 0.366, 0.592, 0.213, silver, 6);
  for (const edge of [0.12, 0.595]) plate(1.321, 0.369, edge, 0.021, 0.024, iron, 14);
  plate(1.391, 0.893, 0.341, 0.41, 0.091, cream);
  b.sign('doorAlert', x + k * 1.409, 0.893, center + s * 0.341, 0.382, 0.086, (k * pi) / 2, 0.27);
  plate(1.414, 1.504, 0.022, 0.016, 1.638, 0xe39c27);
  plate(1.399, 0.528, 0.61, 0.039, 0.037, silver, 14);
}
function cabin(b, panes, head, k, glow, connection = false) {
  const z = (d) => head + k * d;
  const plate = (u, y, w, h, d, c, m = 13, depth = 0.033, lit = 0) =>
    b.box(x + u, y, z(d), w, h, depth, c, lit, m);
  const bar = (a, v, r, c, n = 8) => b.rod([x + a[0], a[1], z(a[2])], [x + v[0], v[1], z(v[2])], r, c, n);
  const disk = (u, y, r, d, c, lit = 0, r2 = r) =>
    b.rod([x + u, y, z(d)], [x + u, y, z(d + 0.033)], r, c, 24, lit, r2);
  // A continuous curve across the brow, bent stainless steel corners and sill.
  const contour = [
    [-1.402, 2.27],
    [-1.381, 2.502],
    [-1.327, 2.657],
    [-1.247, 2.755],
    [-1.139, 2.819],
    [-0.847, 2.901],
    [-0.49, 2.94],
    [0, 2.958],
    [0.49, 2.94],
    [0.847, 2.901],
    [1.139, 2.819],
    [1.247, 2.755],
    [1.327, 2.657],
    [1.381, 2.502],
    [1.402, 2.27],
  ];
  for (let i = 0; i < contour.length - 1; i++) {
    const [a, y] = contour[i],
      [a1, y1] = contour[i + 1];
    if (k === 1)
      b.face(
        [
          [x + a, y, z(0)],
          [x + a1, y1, z(0)],
          [x + a1, y1, z(-L)],
          [x + a, y, z(-L)],
        ],
        0xb8b8b2,
        0,
        6,
      );
    const p = [x + a, y, z(0)],
      q = [x + a1, y1, z(0)];
    const p1 = [x + a * 0.97, 2.27 + (y - 2.27) * 0.94, z(0.081)],
      q1 = [x + a1 * 0.97, 2.27 + (y1 - 2.27) * 0.94, z(0.081)];
    b.face([p, q, q1, p1], cream, 0, 13);
    b.face([p1, q1, [x, 2.265, z(0.081)]], cream, 0, 13);
  }
  if (connection) {
    // End frames face one another across the rubber bellows. A cab is
    // fitted only at the two outward ends of the train.
    plate(0, 1.188, 2.77, 2.34, 0, 0x959987, 6, 0.067, 0.21);
    plate(0, 1.185, 1.103, 2.328, -0.051, iron, 6);
    plate(0, 1.185, 0.943, 2.197, -0.074, 0xb7b29c);
    plate(0, 1.649, 0.721, 0.925, -0.108, 0x46534f, 5);
    plate(0.368, 0.856, 0.036, 0.219, -0.106, silver, 6);
    return;
  }
  for (const [y1, y2, c] of [
    [0.04, 0.92, green],
    [0.92, 0.963, cream],
    [0.963, 1.013, green],
    [1.013, 1.092, accent],
    [1.092, 1.412, cream],
  ]) {
    plate(0, (y1 + y2) * 0.5, 2.625, y2 - y1, 0.084, c);
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const corner = (a, y) => [x + s * (1.312 + 0.09 * Math.sin(a)), y, z(0.101 * Math.cos(a))];
        const a = (i * pi) / 10,
          q = a + pi / 10;
        let quad = [corner(a, y1), corner(q, y1), corner(q, y2), corner(a, y2)];
        b.face(s * k === 1 ? quad : quad.reverse(), c, 0, 13);
      }
  }
  plate(0, 2.335, 2.58, 0.13, 0.099, cream);
  for (const s of [-1, 1]) {
    plate(s * 1.303, 1.854, 0.132, 0.934, 0.081, cream);
    plate(s * 0.43, 1.858, 0.135, 0.93, 0.079, cream);
    windowPane(b, panes, x + s * 0.878, 1.848, z(0.137), 0.778, 0.984, 0.102, false, k);
    plate(s * 0.878, 2.144, 0.78, 0.024, 0.153, 0x9a9990, 6);
    plate(s * 0.887, 2.265, 0.781, 0.134, -0.067, 0x625e4f, 0);
    disk(s * 0.878, 1.336, 0.04, 0.151, iron);
    disk(s * 0.878, 1.336, 0.022, 0.184, rubber);
    if (k < 0) {
      bar([s * 0.878, 1.336, 0.203], [s * 1.214, 2.139, 0.203], 0.009, tyre);
      bar([s * 0.878, 1.336, 0.215], [s * 1.091, 1.789, 0.221], 0.015, iron);
    }
    bar([s * 0.471, 0.362, 0.211], [s * 0.471, 1.105, 0.211], 0.014, silver);
    for (const y of [0.36, 1.106]) bar([s * 0.471, y, 0.205], [s * 0.471, y, 0.09], 0.023, silver);
    bar([s * 0.512, 1.274, 0.192], [s * 1.246, 1.274, 0.192], 0.016, silver);
    for (const a of [0.516, 1.245]) bar([s * a, 1.274, 0.11], [s * a, 1.274, 0.2], 0.013, iron);
    // Headlights with black gasket, rolled rim, glass and reflector.
    for (const [u, y, r] of [
      [1.04, 0.698, 0.151],
      [1.188, 0.407, 0.072],
      [1.008, 2.526, 0.08],
    ]) {
      const on = y === 0.407 ? k < 0 : k > 0;
      const tint = y === 0.407 ? 0xea2814 : 0xffe6b3;
      disk(s * u, y, r + 0.022, 0.105, trim);
      disk(s * u, y, r + 0.013, 0.139, silver, 0, r);
      disk(s * u, y, r, 0.17, rubber);
      disk(s * u, y, r * 0.81, 0.187, on ? tint : y === 0.407 ? 0x972d19 : 0x938e7d, on ? 0.91 : 0.07);
      disk(s * u, y, r * 0.62, 0.202, tint, on ? 1.44 : 0.14);
      if (on)
        glow(
          x + s * u,
          y,
          z(0.278),
          r * 12,
          y === 0.407 ? [1, 0.1, 0.049] : [1, 0.688, 0.31],
          y > 0.9 ? 0.4 : 1.04,
        );
    }
    for (let i = 0; i < 5; i++) plate(s * 0.676, 0.531 + i * 0.046, 0.21, 0.019, 0.123, rubber, 6);
    for (let j = 0; j < 7; j++) disk(s * (0.446 + j * 0.137), 0.154, 0.013, 0.105, silver);
    plate(s * 0.877, 0.033, 0.946, 0.083, 0.101, silver, 14);
    plate(s * 0.943, -0.313, 0.79, 0.555, 0.008, 0x6a6e68, 6, 0.108);
    for (let i = 0; i < 6; i++) plate(s * (0.659 + i * 0.113), -0.347, 0.064, 0.272, 0.052, rubber, 6);
    // Air hoses, coupler fittings and step grating
    bar([s * 0.63, -0.119, 0.15], [s * 0.43, -0.58, 0.31], 0.034, rubber);
    bar([s * 0.43, -0.58, 0.31], [s * 0.245, -0.461, 0.349], 0.033, rubber);
    disk(s * 0.652, -0.116, 0.069, 0.154, iron);
    plate(s * 0.47, -0.393, 0.29, 0.042, 0.192, silver, 6, 0.14);
    plate(s * 0.414, 1.423, 0.05, 1.98, 0.166, trim);
  }
  // Metal door in the gangway with an inset glass upper panel.
  plate(0, 0.692, 0.781, 1.269, 0.15, green);
  plate(0, 2.314, 0.795, 0.195, 0.149, cream);
  for (const s of [-1, 1]) plate(s * 0.347, 1.782, 0.116, 0.937, 0.151, cream);
  windowPane(b, panes, x, 1.776, z(0.188), 0.541, 0.89, 0.075, false, k);
  plate(-0.291, 0.971, 0.037, 0.239, 0.185, silver, 6);
  plate(0, 2.565, 1.213, 0.302, 0.129, 0x292f32, 6, 0.167);
  b.sign('destination', x, 2.566, z(0.216), 1.118, 0.215, k === 1 ? 0 : pi, 1.075);
  b.sign('train', x, 0.528, z(0.18), 0.687, 0.122, k === 1 ? 0 : pi, 0.17);
  plate(0, 0.089, 0.981, 0.062, 0.197, silver, 6, 0.17);
  plate(0, -0.238, 0.442, 0.165, 0.312, tyre, 6, 0.579);
  plate(0, -0.234, 0.384, 0.267, 0.588, iron, 6, 0.187);
  plate(0, -0.221, 0.257, 0.16, 0.693, rubber, 6, 0.046);
  plate(0.163, -0.254, 0.111, 0.197, 0.742, iron, 6, 0.14);
  // Console, driver seat, rear partition and cab lighting, behind the glass.
  plate(0, 1.212, 2.43, 0.418, -0.386, 0x2d3934, 0, 0.61);
  plate(-0.86, 1.474, 0.497, 0.176, -0.431, 0x1e2526, 0, 0.26);
  plate(0.812, 1.682, 0.413, 0.807, -0.89, 0x253332, 0, 0.155);
  plate(0, 1.19, 2.65, 2.369, -1.126, 0x5f655c, 0, 0.067, 0.2);
  plate(0, 1.73, 0.65, 0.932, -1.084, 0x263336);
  plate(0, 1.716, 1.756, 0.824, -1.176, iron, 6, 0.034);
  b.sign('map', x, 1.717, z(-1.197), 1.688, 0.773, k === 1 ? pi : 0, 0.857);
  for (const s of [-1, 1]) {
    bar([s * 1.121, 0.274, -1.219], [s * 1.121, 2.273, -1.219], 0.021, silver);
    plate(0.997 * s, 0.437, 0.502, 0.114, -1.177, silver, 6, 0.025);
  }
  plate(0, 2.277, 1.933, 0.037, -0.935, 0xffefbf, 0, 0.037, 1.04);
  plate(-0.863, 1.534, 0.214, 0.043, -0.283, 0x85e2cf, 0, 0.025, 1.13);
}
function cabinInterior(b, z) {
  const box = b.box.bind(b),
    bar = b.rod.bind(b);
  const rail = (from, to, radius) => bar(from, to, radius, silver, 10, 0, radius, 31, true);
  box(x, 0.081, z, 2.75, 0.119, L, 0x73746e, 0.26, 20);
  box(x, 2.365, z, 2.754, 0.068, L - 0.05, 0xd5cfb9, 0.59);
  // Flush access hatches, recessed ventilation grilles and light housings.
  for (let i = -4; i <= 4; i++) {
    const q = z + i * 1.523;
    box(x, 2.321, q, 1.397, 0.017, 0.014, 0x93948c, 0.24, 6);
    box(x, 2.307, q + 0.513, 0.529, 0.026, 0.55, 0x666a68, 0.31, 6);
    box(x, 2.287, q + 0.513, 0.484, 0.015, 0.506, 0x272d30, 0.21);
    for (let n = -6; n <= 6; n++) box(x, 2.278, q + 0.513 + 0.038 * n, 0.488, 0.018, 0.02, 0xc0bfb4, 0.36, 6);
    for (const s of [-1, 1]) box(x + 0.412 * s, 2.314, q + 0.068, 0.066, 0.013, 0.028, silver, 0.39, 6);
    if (i % 2 === 0) {
      bar([x, 2.327, q - 0.267], [x, 2.305, q - 0.267], 0.095, silver, 14, 0.32);
      bar([x, 2.305, q - 0.267], [x, 2.29, q - 0.267], 0.077, iron, 14, 0.13);
      for (let j = -3; j <= 3; j++) box(x, 2.289, q - 0.267 + j * 0.017, 0.128, 0.018, 0.009, silver, 0.32, 6);
    }
  }
  for (const k of [-1, 1]) {
    box(x + k * 0.73, 2.319, z, 0.184, 0.023, L - 1.08, silver, 0.484, 6);
    box(x + k * 0.73, 2.303, z, 0.149, 0.035, L - 1.101, 0x858681, 0.321);
    for (let j = -3; j <= 3; j++) box(x + k * 0.73, 2.285, z + j * 2.087, 0.153, 0.043, 0.049, iron, 0.172);
    for (const center of doorCentres) {
      const q = z + L * 0.5 - center;
      box(x + k * 1.221, 0.141, q, 0.274, 0.007, 1.409, 0xeca634, 0.57);
      for (let n = 0; n < 6; n++) box(x + k * (1.231 + n * 0.02), 0.146, q, 0.007, 0.004, 1.398, iron, 0.13, 6);
      box(x + k * 1.021, 0.142, q, 0.043, 0.004, 1.403, 0xf5bd4b, 0.47);
      for (const s of [-1, 1]) {
        box(x + k * 1.324, 1.139, q + s * 0.737, 0.066, 2.017, 0.063, rubber, 0.19);
        box(x + k * 1.281, 1.127, q + s * 0.756, 0.053, 2.005, 0.046, silver, 0.46, 6);
      }
    }
    box(x + k * 0.73, 2.302, z, 0.109, 0.044, L - 1.11, 0xffedc7, 1.12);
    rail([x + k * 0.827, 2.102, z - 7.11], [x + k * 0.827, 2.102, z + 7.11], 0.024);
    for (let i = 0; i < 7; i++) {
      const q = z + (i - 3) * 2.086;
      const door = i % 3 === 0;
      box(x + k * 0.993, 2.219, q, 0.032, 0.211, 1.449, iron, 0.172);
      b.sign(
        door ? 'destination' : i % 2 ? 'aquarium' : 'market',
        x + k * 0.972,
        2.213,
        q,
        door ? 0.934 : 1.393,
        0.16,
        (-k * pi) / 2,
        door ? 1.12 : 0.849,
      );
      if (door) {
        for (const s of [-1, 1]) {
          box(
            x + k * 0.969,
            2.209,
            q + s * 0.61,
            0.018,
            0.046,
            0.091,
            k > 0 ? 0x70e2ae : 0xc9c9b9,
            k > 0 ? 1.18 : 0.45,
            k > 0 ? 22 : 0,
          );
        }
      }
    }
    for (let i = 0; i < 32; i++) {
      const q = z - 6.836 + i * 0.441;
      const u = x + k * 0.83;
      box(u, 2.092, q, 0.058, 0.056, 0.046, 0x776b59, 0.47, 6);
      box(u, 2.034, q, 0.027, 0.161, 0.029, 0xb7aa86, 0.51, 24);
      const handle = i < 7 ? 0xff963b : cream;
      for (const sign of [-1, 1])
        bar([u, 1.966, q], [u, 1.844, q + sign * 0.058], 0.014, handle, 5, 0.57, 0.014, 24);
      box(u, 1.844, q, 0.024, 0.023, 0.127, handle, 0.61, 24);
    }
    for (const s of [-1, 1]) {
      const zz = z + s * 3.109;
      box(x + k * 1.03, 0.311, zz, 0.573, 0.327, 4.478, 0x535553, 0.17, 6);
      box(x + k * 1.271, 0.852, zz, 0.146, 0.756, 4.479, 0x33443d, 0.36);
      box(x + k * 1.269, 1.224, zz, 0.183, 0.034, 4.493, silver, 0.24, 6);
      for (let i = 0; i < 8; i++) {
        const q = zz + 0.552 * (i - 3.5);
        const fabric = s === -1 && i < 3 ? 0x536486 : 0x36675f;
        box(x + k * 1.026, 0.472, q, 0.54, 0.11, 0.544, fabric, 0.38, 19);
        box(x + k * 1.186, 0.838, q, 0.114, 0.676, 0.544, fabric, 0.34, 19);
        bar([x + k * 0.762, 0.472, q - 0.271], [x + k * 0.762, 0.472, q + 0.271], 0.055, fabric, 9, 0.35);
        bar([x + k * 1.186, 1.167, q - 0.271], [x + k * 1.186, 1.167, q + 0.271], 0.057, fabric, 9, 0.41);
      }
      if (s === -1) b.sign('priority', x + k * 1.306, 1.738, zz - 1.339, 0.383, 0.169, (-k * pi) / 2, 0.731);
      for (const d of [-1, 1]) {
        const end = zz + d * 2.296;
        box(x + k * 1.04, 0.78, end, 0.542, 1.203, 0.048, 0xc0c3b4, 0.39);
        rail([x + k * 0.769, 0.509, end], [x + k * 0.769, 1.472, end], 0.022);
        rail([x + k * 0.769, 1.472, end], [x + k * 1.31, 1.472, end], 0.022);
      }
      for (let i = -1; i <= 1; i++) {
        const post = zz + i * 2.15;
        const px = x + k * .75;
        rail([px, .18, post], [px, 2.36, post], .024);
        for (const y of [.15, 2.312]) {
          bar([px, y, post], [px, y + .044, post], .048, iron, 10, .085, .046, 6);
        }
      }
    }
  }
}
export function train(b, glow, panes = new Batch(), leaves = null) {
  const box = b.box.bind(b),
    bar = b.rod.bind(b);
  for (let car = 0; car < 2; car++) {
    const head = -car * carPitch,
      z = head - L / 2,
      tail = head - L;
    cabin(b, panes, head, 1, glow, car === 1);
    cabin(b, panes, tail, -1, glow, car === 0);
    if (car === 0) {
      box(x, 1.248, tail - 0.19, 2.348, 2.611, 0.382, rubber);
      for (let i = 0; i < 5; i++) box(x, 1.229, tail - 0.056 - 0.068 * i, 2.445, 2.66, 0.044, iron, 0, 6);
    }
    cabinInterior(b, z);
    box(x, -0.068, z, 2.68, 0.225, L, iron, 0, 6);
    for (const k of [-1, 1]) {
      const wall = (o, y, q, h, d, c, m = 13, lit = 0) => box(x + k * o, y, q, 0.045, h, d, c, lit, m);
      wall(1.381, 2.42, z, 0.145, L, cream);
      wall(1.408, 2.476, z, 0.061, L, trim, 6);
      wall(1.425, 2.53, z, 0.041, L, silver, 6);
      wall(1.359, 0.058, z, 0.079, L, iron, 6);
      const spans = [head];
      for (const offset of doorCentres) {
        const door = head - offset;
        spans.push(door + 0.731, door - 0.731);
        for (const s of [-1, 1]) {
          const leaf = k === 1 && leaves ? leaves[s === 1 ? 1 : 0] : null;
          carriageDoor(leaf?.solid || b, leaf?.glass || panes, door, k, s);
          wall(1.383, 1.246, door + s * 0.714, 2.206, 0.047, rubber, 6);
        }
        wall(1.402, 0.155, door, 0.056, 1.47, accent);
        wall(1.425, 2.5, door, 0.063, 0.149, 0xffae38, k === 1 ? 22 : 0, 1.17);
      }
      spans.push(tail);
      for (let j = 0; j < spans.length; j += 2) {
        const span = spans[j] - spans[j + 1],
          q = spans[j] - span / 2;
        wall(1.378, 0.539, q, 1.009, span, green);
        wall(1.384, 0.939, q, 0.043, span, cream);
        wall(1.391, 1.054, q, 0.091, span, accent);
        wall(1.377, 1.202, q, 0.212, span, cream);
        wall(1.379, 2.296, q, 0.157, span, cream);
        const count = span < 2 ? 1 : 3;
        for (let i = 0; i < count; i++) {
          const bay = span / count;
          const wz = spans[j] - (i + 0.5) * bay;
          windowPane(b, panes, x + k * 1.404, 1.76, wz, bay - 0.216, 0.973, 0.082, true, k);
          wall(1.416, 1.979, wz, 0.029, bay - 0.17, silver, 6);
          for (const s of [-1, 1]) wall(1.377, 1.76, wz + s * (bay * 0.5 - 0.041), 0.922, 0.082, cream);
        }
        for (let i = 0; i < 4; i++) wall(1.394, 0.263 + i * 0.069, q, 0.015, span - 0.082, trim, 6);
      }
      b.sign('train', x + k * 1.409, 0.61, z - 2, 0.935, 0.155, (k * pi) / 2, 0.27);
    }
    for (const o of [-5.347, 5.347]) {
      box(x, -0.299, z + o, 2.36, 0.448, 2.9, tyre);
      for (const v of [-1, 1]) {
        const a = z + o + v;
        bar([x - 1.087, -0.46, a], [x + 1.087, -0.46, a], 0.353, iron, 14);
        box(x + v * 0.345, 3.019, z + o, 0.772, 0.237, 2.804, silver);
        for (let i = 0; i < 13; i++) box(x + v * 0.346, 3.105, z + o + i * 0.18 - 1.18, 0.714, 0.073, 0.066, iron);
      }
    }
    if (car === 0) {
      for (const k of [-1, 1]) {
        bar([x + k * 0.572, 2.925, z], [x + k * 0.343, 3.747, z - 1.28], 0.036, iron);
        bar([x + k * 0.343, 3.747, z - 1.28], [x + k * 0.425, 4.496, z], 0.033, iron);
      }
      box(x, 4.496, z, 1.658, 0.087, 0.348, iron);
    }
  }
}

// The rubber blade and its sprung arm revolve around the lower pivot.
export function wiperRig(material) {
  const blade = new Batch();
  blade.rod([0, 0, 0.022], [-0.046, 0.341, 0.028], 0.0145, rubber, 6);
  blade.rod([-0.046, 0.341, 0.028], [0, 0.521, 0.011], 0.011, iron, 6);
  blade.box(0, 0.521, 0, 0.031, 0.071, 0.034, iron, 0, 6);
  blade.box(0, 0.519, -0.011, 0.019, 0.669, 0.018, tyre);
  blade.box(0.012, 0.491, -0.002, 0.007, 0.465, 0.011, iron);
  const a = blade.mesh(material),
    b = a.clone();
  a.position.set(x - 0.878, 1.336, 0.191);
  b.position.set(x + 0.878, 1.336, 0.191);
  return [a, b];
}
export function wipe(time, rain) {
  // An intermittent two-way stroke, followed by a short park at the seal.
  const phase = Math.min(1, (((time % 2.25) + 2.25) % 2.25) / 1.53);
  return 0.397 - 0.794 * rain * Math.sin(phase * Math.PI) ** 2;
}
