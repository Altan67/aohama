import { exits } from './walk.js';
import { Batch, random } from './geometry.js';
const pi = Math.PI;
export function seaside(b, glow, beacon = b, shine = glow) {
  const rand = random(3987011560),
    ground = b;
  const box = b.box.bind(b),
    bar = b.rod.bind(b);

  function headland(b, glow) {
    const box = b.box.bind(b),
      bar = b.rod.bind(b);
    // Basalt boulders interlock below the high-water mark.
    function rock(x, z, rise, radius) {
      const n = 7,
        phase = rand() * pi;
      const ring = (y, r, variation) =>
        Array.from({ length: n }, (_, i) => {
          const a = phase + (2 * pi * i) / n,
            d = radius * r * (0.77 + 0.47 * rand());
          return [x + Math.cos(a) * d, y + rise * rand() * variation, z + Math.sin(a) * d * 0.89];
        });
      let edge = ring(-5.41, 1.36, 0);
      const color = rand() > 0.42 ? 0x4b4945 : 0x393e3d;
      for (const next of [ring(-4.66 + rise * 0.42, 1, 0.29), ring(-4.6 + rise * 0.75, 0.56, 0.27)]) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          b.face([edge[i], next[i], edge[j]], color, 0, 9);
          b.face([edge[j], next[i], next[j]], color, 0, 9);
        }
        edge = next;
      }
      b.face(edge.reverse(), color, 0, 9);
    }
    for (let i = 0; i < 164; i++) {
      const z = 21 + rand() * 35,
        dx = (rand() - 0.5) * 16;
      const out = Math.max(0, 1 - Math.abs(dx) / 9) * Math.min(1, (z - 21) / 2.59);
      rock(-53 + dx, z, 0.38 + out * (1.88 + 1.79 * rand()), 0.67 + 2.67 * out);
    }
    const mast = (y, h, r, c, r2 = r, light = 0) => bar([-53, y, 24], [-53, y + h, 24], r, c, 26, light, r2);
    mast(-4.7, 2.788, 3.8, 0x645f52, 3.24);
    mast(-1.95, 11.31, 1.963, 0xffebc6, 1.24);
    mast(-1.92, 0.516, 2.061, 0x727069);
    mast(3.55, 2.315, 1.638, 0xaf3523, 1.487);
    mast(8.81, 0.441, 1.39, 0x535451, 1.88);
    mast(9.22, 0.248, 1.986, 0x2d353a);
    mast(9.42, 0.395, 1.13, 0x433e38);
    mast(9.78, 1.565, 0.957, 0xffc465, 0.957, 1.29);
    mast(11.25, 0.211, 1.31, 0x382e27);
    mast(11.44, 0.289, 1.272, 0xa52d1b, 1.084);
    mast(11.697, 0.72, 1.084, 0xd64629, 0.12);
    mast(12.37, 0.336, 0.163, 0x302a22);
    mast(12.63, 0.93, 0.039, 0x3c3934);
    const circle = (a, y, r) => [-53 + r * Math.cos(a), y, 24 + r * Math.sin(a)];
    for (let i = 0; i < 16; i++) {
      const a = (2 * pi * i) / 16;
      bar(circle(a, 9.441, 1.862), circle(a, 10.391, 1.862), 0.031, 0x332c28, 4);
      for (const y of [9.937, 10.391])
        bar(circle(a, y, 1.862), circle(a + pi / 8, y, 1.862), 0.031, 0x332c28, 4);
      if (i % 2 === 0) {
        bar(circle(a, 9.73, 1.027), circle(a, 11.275, 1.027), 0.061, 0x383435, 5);
        bar(circle(a, 8.52, 1.237), circle(a, 9.235, 1.873), 0.058, 0x504840, 4);
      }
    }
    for (const y of [0.177, 2.46, 4.77, 7.23]) {
      box(-53 + 1.87 - y * 0.064, y, 24, 0.149, 0.721, 0.425, 0x342f2b);
      box(-53 + 1.92 - y * 0.064, y - 0.37, 24, 0.242, 0.11, 0.537, 0x847766);
    }
    // Landing stairs, a glazed keeper's cottage, access ladder and guard rail.
    box(-52, -1.69, 30, 4.145, 0.453, 10.934, 0x645e52, 0, 28);
    box(-52, 0.061, 32, 3.98, 3.31, 5.546, 0xe3d5bd);
    for (const z of [30.187, 31.355, 33.575]) {
      box(-49.971, 0.273, z, 0.109, 1.439, 0.851, 0x24414a);
      box(-49.897, 0.273, z, 0.097, 1.246, 0.733, 0xffc77a, 0.888, 29);
    }
    box(-49.976, -0.302, 32.561, 0.12, 2.38, 0.822, 0x505751, 0, 4);
    box(-52, 1.78, 32, 4.324, 0.257, 5.987, 0x53453e);
    for (const k of [-1, 1]) {
      const x = -52 + k * 2.235;
      b.face(
        [
          [-52, 2.962, 28.932],
          [x, 1.78, 28.932],
          [x, 1.78, 35.067],
          [-52, 2.962, 35.067],
        ],
        0x943726,
        0,
        30,
      );
      b.face(
        [
          [-54.021, 1.78, 32 + k * 2.764],
          [-49.979, 1.78, 32 + k * 2.764],
          [-52, 2.96, 32 + k * 2.764],
        ],
        0xdabfa0,
      );
    }
    box(-52, 2.97, 32, 0.162, 0.169, 6.232, 0x49392f);
    box(-51.741, 2.927, 33.673, 0.452, 1.617, 0.465, 0x765143);
    box(-51.741, 3.744, 33.673, 0.572, 0.164, 0.582, 0x463f39);
    box(-49.864, 1.361, 31.018, 0.439, 0.078, 3.736, 0x5c4943);
    box(-49.816, 0.067, 29.415, 0.094, 3.25, 0.092, 0x53433e);
    for (let i = 0; i < 13; i++) {
      const y = -1.613 - i * 0.238;
      box(-49.762 + i * 0.211, y, 27, 0.316, 0.291, 1.554, 0x777165);
      if (i % 3 === 0) box(-49.762 + i * 0.211, y + 0.349, 26.317, 0.048, 0.946, 0.047, 0xe8dfce);
    }
    bar([-49.776, -0.788, 26.317], [-47.231, -3.641, 26.317], 0.046, 0xe8dfce, 5);
    for (let i = 0; i < 11; i++) {
      const a = i * 0.369 - 0.52;
      bar(circle(a, -1.864, 3.24), circle(a, -0.911, 3.24), 0.036, 0xe5e5dd, 4);
      if (i > 0) bar(circle(a - 0.369, -0.911, 3.24), circle(a, -0.911, 3.24), 0.041, 0xe5e5dd, 5);
    }
    for (let z = 36; z <= 54; z += 3.8) tree(-52 + rand() * 3, -2.468, z, rand() * 3.24 + 2.546, b);
    glow(-52.31, 10.5, 23.74, 11, [1, 0.6, 0.23], 0.84);
  }
  headland(beacon, shine);
  // Low retaining wall, parallel road and winding streets on the other side.
  box(23, -3.186, 0, 55, 3.973, 244, 0x555864, 0, 3);
  box(52, -1.34, 0, 74, 2.184, 247, 0x666363);
  box(9, -1.193, 0, 7.44, 0.061, 213, 0x515663, 0, 3);
  for (let z = -68; z <= 69; z += 7) box(9, -1.151, z, 0.091, 0.016, 3.1, 0xe6dbad);
  for (let z of [1, -1]) {
    box(-25.473, -3.848, z * 68.515, 42.343, 4.544, 39.04, 0x55595d, 0, 28);
    // A small warehouse landing and jetties at the eastern breakwater.
    for (let i = 0; i < 7; i++) {
      const x = -43 + i * 5.79;
      box(x, -2.61, z * 88.072, 2.06, 2.147, 0.275, 0x555453, 0, 28);
      box(x, -2.029, z * 89.897, 1.8, 0.196, 3.94, 0x797065, 0, 4);
      for (const side of [-1, 1])
        bar(
          [x + 0.804 * side, -4.915, z * 91.574],
          [x + 0.804 * side, -1.741, z * 91.574],
          0.107,
          0x615444,
          6,
        );
      if (i % 2 === 0) {
        box(x, -0.434, z * 87.17, 0.094, 2.295, 0.095, 0x362e27);
        box(x, 0.624, z * 87.17, 0.366, 0.269, 0.292, 0xffd69a, 1.29);
      }
    }
    // A continuous sea wall with pilings and fenders under each frontage.
    box(-23.56, -3.3, z * 50.027, 37.77, 3.717, 2.4, 0x67665f, 0, 28);
    box(-23.56, -1.373, z * 48.85, 37.77, 0.218, 0.44, 0xb0a897);
    for (let i = 0; i < 34; i++) {
      const x = -42.163 + i * 1.115;
      box(x, -3.244, z * 48.727, 0.138, 3.735, 0.283, 0x333e44, 0, 6);
      if (i % 4 === 0) {
        box(x, -1.28, z * 48.857, 0.217, 1.14, 0.287, 0x353639);
        box(x, -0.61, z * 48.857, 0.215, 0.23, 0.234, 0xffc674, 1.441);
        bar([x, -1.881, 48.746 * z], [x, -1.84, z * 48.443], 0.316, 0x22242c, 10);
      }
    }
  }
  const paints = [0xeccba3, 0xe5e4d6, 0xcbbca6, 0xb4bbb5, 0xd18a68, 0x687a84];
  function house(x, y, z, w, d, floors, turn = 1) {
    const detailed = (Math.abs(z) < 49 && x < 31) || (turn < 0 && x > -14),
      h = floors * 2.941;
    const col = paints[Math.floor(rand() * paints.length)];
    const slate = rand() > 0.34 ? 0x3c4657 : 0x99533f;
    box(x, y + h / 2, z, w, h, d, col, 0, 1);
    const fx = x - turn * (w / 2 + 0.033),
      nx = fx - 0.065 * turn;
    if (detailed) {
      box(fx - 0.231 * turn, y + h * 0.5, z - 0.41 * d, 0.16, h, 0.122, 0x645755, 0, 6);
      box(fx - 0.256 * turn, y + 1.02, z - 0.41 * d, 0.276, 0.432, 0.391, 0x939892, 0, 6);
      for (let j = 0; j < floors; j++) {
        const fy = y + 2.941 * j;
        box(fx - turn * 0.058, fy + 2.67, z, 0.182, 0.113, d + 0.14, 0x7d7772);
        if (j > 0) {
          box(fx - turn * 0.46, fy + 0.677, z - 0.31 * d, 0.6, 0.682, 0.865, 0xe3daca, 0, 6);
          bar(
            [fx - turn * 0.769, fy + 0.666, z - 0.31 * d],
            [fx - turn * 0.798, fy + 0.666, z - 0.31 * d],
            0.228,
            0x263031,
            10,
          );
          for (let k = 0; k < 6; k++)
            box(fx - turn * 0.814, fy + 0.464 + k * 0.078, z - 0.31 * d, 0.02, 0.025, 0.473, 0xaea698);
        }
      }
    }
    if (floors <= 3 && rand() > 0.37) {
      const edge = y + h + 0.07,
        up = edge + w * 0.346;
      for (const k of [-1, 1]) {
        const end = x + k * (w / 2 + 0.38);
        b.face(
          [
            [x, up, z - d * 0.56],
            [x, up, z + d * 0.56],
            [end, edge, z + d * 0.56],
            [end, edge, z - d * 0.56],
          ],
          slate,
          0,
          30,
        );
        const q = z + (k * d) / 2;
        b.face(
          [
            [x - w / 2, edge, q],
            [x, up, q],
            [x + w / 2, edge, q],
          ],
          col,
        );
        box(end, edge, z, 0.214, 0.185, d * 1.155, slate);
      }
      box(x, up, z, 0.18, 0.18, d * 1.154, slate);
      if (detailed) bar([x, up, z], [x, up + 1.79, z], 0.03, 0x302a37);
    } else {
      box(x, y + h, z, w + 0.413, 0.344, d + 0.392, 0x98908c);
      box(x + 0.326, y + h + 0.493, z + 1.121, w * 0.46, 0.842, d * 0.38, 0x777578);
    }
    const bays = Math.floor(d / 2.7);
    for (let j = 0; j < floors; j++) {
      const fy = y + j * 2.941;
      if (detailed) box(nx, fy + 0.131, z, 0.405, 0.222, d + 0.23, 0xa0a5a2);
      for (let i = 0; i < bays; i++) {
        const zz = z + d * ((0.5 + i) / bays - 0.5);
        const on = rand() < 0.48;
        box(fx, fy + 1.64, zz, 0.126, 1.54, 2.2, 0x424a55);
        box(nx, fy + 1.64, zz, 0.113, 1.41, 2.041, on ? 0xf7cb84 : 0x2d3f55, on ? 0.88 : 0.012, on ? 29 : 5);
        if (detailed) {
          box(nx - turn * 0.061, fy + 1.64, zz, 0.033, 1.42, 0.053, 0x484148);
          box(nx - turn * 0.115, fy + 2.5, zz, 0.51, 0.096, 2.61, slate);
          if (j > 0) {
            box(nx - turn * 0.382, fy + 0.151, zz, 0.818, 0.18, 2.75, 0x716864);
            box(nx - turn * 0.817, fy + 0.774, zz, 0.09, 0.898, 2.685, col);
            box(nx - turn * 0.819, fy + 1.254, zz, 0.1, 0.047, 2.752, slate);
          }
        }
      }
      for (const k of [-1, 1]) {
        const q = z + k * d * 0.5;
        box(x, fy + 1.621, q, w * 0.67, 1.44, 0.182, 0x424151);
        const warm = rand() > 0.452;
        box(
          x,
          fy + 1.621,
          q + k * 0.08,
          w * 0.59,
          1.234,
          0.163,
          warm ? 0xffcf84 : 0x414650,
          warm ? 0.74 + rand() * 0.45 : 0.075,
          warm ? 29 : 5,
        );
        box(x, fy + 1.621, q + k * 0.177, 0.091, 1.27, 0.066, slate);
      }
    }
    // Shop signs, gutters and wires face the railway and the harbour.
    if (detailed || (turn < 0 && Math.abs(z) < 70)) {
      const k = z > 0 ? -1 : 1,
        q = z + k * d * 0.5,
        roof = y + h;
      box(x - w * 0.434, y + h / 2, q + k * 0.19, 0.083, h, 0.112, slate);
      for (const s of [-1, 1]) box(x + (s * w) / 2, roof - 0.243, z, 0.122, 0.191, d + 0.352, 0x44444a);
      const sign = rand() > 0.63;
      if (sign) {
        const sw = w * 0.887;
        box(x, roof + 0.58, q, sw + 0.14, sw * 0.31 + 0.113, 0.312, 0x353c3e);
        b.sign(
          rand() > 0.5 ? 'market' : 'aquarium',
          x,
          roof + 0.58,
          q + k * 0.166,
          sw,
          sw * 0.31,
          k === 1 ? 0 : pi,
          0.928,
        );
        for (const s of [-1, 1])
          box(x + s * sw * 0.328, roof - 0.114, q - k * 0.079, 0.091, 0.93, 0.091, slate);
      }
      if (floors > 3 || rand() < 0.44) {
        const tx = x - w * 0.24;
        bar([tx, roof + 0.54, z], [tx, roof + 2.361, z], 0.711, 0xb5b0a7, 10);
        for (const level of [0.73, 1.688, 2.278])
          bar([tx, roof + level, z], [tx, roof + level + 0.062, z], 0.758, 0x434a4b, 10);
      }
      if (turn < 0)
        for (let j = 0; j < floors; j++) {
          const fy = y + 2.941 * j;
          box(x, fy + 2.479, q + k * 0.333, w * 0.81, 0.095, 0.771, slate);
          box(x, fy + 0.198, q + k * 0.381, w * 0.863, 0.189, 0.971, 0x88867d);
          if (j > 0) {
            box(x, fy + 1.132, q + k * 0.838, w * 0.837, 0.063, 0.071, slate);
            box(x, fy + 0.527, q + k * 0.838, w * 0.851, 0.612, 0.107, col);
            for (let i = 0; i < 6; i++)
              box(x + w * (i * 0.164 - 0.41), fy + 0.941, q + k * 0.838, 0.055, 0.376, 0.064, slate);
          }
          // Small external air-conditioning units.
          if (rand() < 0.68) {
            const ax = x + w * 0.295;
            box(ax, fy + 0.64, q + k * 0.441, 0.794, 0.677, 0.395, 0xbab9ad);
            bar(
              [ax - 0.094, fy + 0.636, q + k * 0.631],
              [ax - 0.094, fy + 0.636, q + k * 0.662],
              0.257,
              slate,
              8,
            );
          }
        }
    }
  }
  for (let i = 0; i < 4; i++) {
    for (let z = -83; z < 86; z += 9.9) {
      const f = 1 + Math.floor(rand() * 2.8);
      house(
        15.85 + 10.67 * i,
        i === 0 ? -1.31 : i * 2.26 - 2,
        z + rand(),
        5.646 + rand(),
        7.2 + rand(),
        i < 2 ? f : f + 1,
      );
    }
  }
  for (const side of [1, -1])
    for (let i = 0; i < 20; i++) {
      const x = -11.54 - 6.465 * (i % 6),
        z = side * (57 + Math.floor(i / 6) * 10 + rand() * 2);
      house(
        x,
        -1.575,
        z,
        4.93 + rand() * 0.962,
        6.96 + rand() * 1.04,
        1 + Math.floor(rand() * (i < 6 ? 3.47 : 4.74)),
        -1,
      );
    }
  for (const k of [-1, 1]) {
    for (let i = 0; i <= 5; i++) {
      const x = -43 + i * 7.5,
        z = k * 50.3;
      bar([x, -1.7, z], [x, 6.51, z], 0.114, 0x5c5752, 6, 0, 0.087);
      box(x, 5.76, z, 0.112, 0.129, 1.82, 0x343338);
      box(x, 0.02, z, 0.313, 0.612, 0.337, 0x3f515c);
      if (i === 5) continue;
      for (const side of [-1, 0, 1]) {
        const v = side * 0.51 + z;
        b.cable([x, 6.18, v], [x + 7.5, 6.18, v], 0.018, 0.33 + 0.17 * side, 0x28272a, 6);
      }
      for (let j = 0; j < 3; j++) {
        const q = x + j * 2.5;
        box(q, -1.36, z - k * 0.21, 0.122, 1.393, 0.122, 0xbcb9a9);
        if (j === 0) glow(q, -0.57, z - k * 0.41, 2.94, [1, 0.654, 0.322], 1.2);
      }
    }
    box(-24.25, -0.748, k * 50.1, 37.5, 0.083, 0.086, 0x7d7a71);
  }
  for (let z = -80; z <= 91; z += 13) {
    const x = 11.571 + rand() * 0.412;
    bar([x, -1.3, z], [x, 8.091, z], 0.147, 0x696566, 8, 0, 0.118);
    for (const y of [5.298, 6.91, 7.655]) {
      box(x, y, z, 1.536, 0.113, 0.156, 0x344452);
      for (const k of [-1, 1]) {
        bar([x + k * 0.622, y, z], [x + k * 0.622, y + 0.27, z], 0.081, 0x71899a);
        b.cable([x + k * 0.622, y + 0.27, z], [x + k * 0.622, y + 0.27, z + 13], 0.023, rand() * 0.54 + 0.29);
      }
    }
    bar([x, 4.752, z], [x - 1.77, 5.156, z], 0.047, 0x2e3337);
    box(x - 1.719, 5.13, z, 0.782, 0.164, 0.292, 0xffe0b0, 1.21);
    glow(x - 1.745, 5.115, z, 3.51, [1, 0.61, 0.189], 0.38);
  }
  function tree(x, y, z, size, b = ground) {
    const bar = b.rod.bind(b);
    const bark = 0x493b31;
    const r = size * 0.025;
    const fork = [x + 0.09, y + size * 0.39, z - 0.065];
    bar([x, y, z], fork, r, bark, 6, 0, r * 0.571);
    const hue = rand();
    const colors = hue > 0.7 ? [0x344636, 0x63763e, 0x84914b] : [0x243b2b, 0x425c3b, 0x657835];
    for (let i = 0; i < 12; i++) {
      const azimuth = i * 2.399 + rand() * 0.361;
      const t = i / 11;
      const length = (1 - t) * size * (0.16 + 0.124 * rand());
      const base = [
        fork[0] + Math.cos(azimuth) * length,
        fork[1] + (0.26 * t + rand() * 0.092) * size,
        fork[2] + Math.sin(azimuth) * length,
      ];
      bar(fork, base, r * 0.38, bark, 4, 0, r * 0.106);
      for (let j = 0; j < 4; j++) {
        const a = azimuth + pi * j * 0.5 + rand() * 0.66;
        const tilt = rand() * 0.82 + 0.079;
        const w = size * (0.319 + rand() * 0.14),
          h = w * (0.828 + rand() * 0.36);
        const point = (k, v) => [
          base[0] + k * w * 0.5 * Math.cos(a) - v * Math.sin(tilt) * Math.sin(a) * h,
          base[1] + v * Math.cos(tilt) * h,
          base[2] + k * w * 0.5 * Math.sin(a) + v * Math.sin(tilt) * Math.cos(a) * h,
        ];
        b.face(
          [point(-1, 0), point(1, 0), point(1, 1), point(-1, 1)],
          colors[Math.min(2, Math.floor(t * 1.83 + rand() * 1.23))],
          0,
          7,
          null,
          [0.42, 0.42, 1.1, 1.1],
        );
      }
    }
  }
  for (let i = 0; i < 38; i++) {
    const z = rand() * 146 - 73;
    const roadside = i < 16 && exits.some((gate) => Math.abs(gate - z) < 5);
    tree(i < 16 ? (roadside ? 11.8 : 8.54) : 21.509 + rand() * 26, -1.33, z, rand() * 4.65 + 2.98);
  }
  for (let i = 0; i < 24; i++)
    tree(-6.26 - rand() * 33, -1.158, (i % 2 ? 1 : -1) * (47 + rand() * 9), 3.1 + rand() * 4.86);
  // Gardens, garden walls and utility cables between the railway and town.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 20; j++) {
      const z = s * (50 + j * 1.899);
      box(-5.08, -1.043, z, 0.239, 0.957, 1.894, 0x928e87, 0, 28);
      box(-5.08, -0.551, z, 0.296, 0.057, 1.897, 0x44464a);
      if (j % 2 === 0) box(-5.08, -0.917, z, 0.282, 1.227, 0.195, 0x686663);
      if (j % 5 === 1) tree(-7.279, -1.687, z, 3.076 + rand() * 2.06);
      if (j % 5 === 0) {
        bar([-6.16, -1.576, z], [-6.16, 6.51, z], 0.081, 0x4a4847, 7);
        box(-6.16, 4.783, z, 0.408, 0.592, 0.272, 0x73736b, 0, 6);
        for (const y of [2.91, 3.321, 5.312, 6.057])
          b.cable([-6.17, y, z], [-6.17, y, z + s * 9.495], 0.021, 0.17 + (y % 1) * 0.272);
      }
    }
  }
  for (let i = 0; i < 540; i++) {
    const x = rand() < 0.5 ? 5.3 + rand() * 1.081 : -4.03 - rand() * 0.343,
      z = rand() * 80 - 40,
      y = x > 0 ? -0.42 : -1.07;
    const entrance = x > 0 && exits.some((gate) => Math.abs(gate - z) < 4);
    const h = (rand() * (x > 0 ? 1.78 : 0.46) + 0.273) * (entrance ? 0.13 : 1);
    for (let k = 0; k < 7; k++) {
      const shift = (rand() - 0.5) * 0.49;
      const r = rand() * 0.015 + 0.007,
        tip = h * (0.491 + 0.6 * rand());
      const hue = rand() > 0.42 ? 0x969650 : 0x5b7749;
      const foot = z + rand() * 0.21;
      const u = [x - r, y, foot - 0.014],
        v = [x + r, y, foot + 0.014];
      const c = [x + shift * 0.335 - r, y + tip * 0.694, foot + 0.071 - r];
      const d = [x + shift * 0.335 + r, y + tip * 0.694, foot + 0.071 + r];
      b.face([u, v, d, c], hue, 0, 0, null, [0.41, 0.41, 0.92, 0.92]);
      b.face([c, d, [x + shift, y + tip, foot + 0.178]], hue);
    }
  }
}

export function sailboats() {
  const boats = [];
  // A rounded hull, shrouds and a slightly billowing mainsail.
  for (const [x, z, r, heading] of [
    [-58, -37, 1.03, -0.78],
    [-56, -7, 0.923, 0.517],
    [-24, 22, 0.735, -0.1],
    [-42, -16, 0.54, 0.16],
  ]) {
    const b = new Batch();
    const pos = (u, y, v) => [u * r, y * r, v * r];
    const line = (a, v, w, c = 0x453e39) => b.rod(pos(...a), pos(...v), r * w, c, 5);
    const hull = (h, w, l) =>
      Array.from({ length: 24 }, (_, i) => {
        const a = (i * pi) / 12,
          t = Math.cos(a);
        return pos(Math.sin(a) * w * (1 - 0.38 * t), h + 0.112 * t * t, t * l);
      });
    let bottom = hull(-0.24, 0.49, 2.243);
    for (const [h, w, l, c] of [
      [0.135, 0.66, 2.502, 0x253442],
      [0.415, 0.73, 2.63, 0xe9e1d4],
      [0.482, 0.745, 2.649, 0x62453a],
    ]) {
      const rim = hull(h, w, l);
      for (let i = 0; i < rim.length; i++) {
        const j = (i + 1) % rim.length;
        b.face([bottom[i], bottom[j], rim[j], rim[i]], c);
      }
      bottom = rim;
    }
    b.face(bottom, 0xae997a);
    line([0, 0.447, 0], [0, 6.182, 0], 0.047);
    line([0, 1.035, -0.01], [0, 1.135, -2.332], 0.036);
    for (const k of [-1, 1]) {
      line([0, 0.594, k * 2.569], [0, 6.05, 0], 0.011);
      line([k * 0.711, 0.521, 0], [0, 4.411, 0], 0.009);
      const sail = (t, a) => {
        const billow = Math.sin(t * pi) * (1 - a) * 0.276;
        return pos(
          billow,
          1.12 + a * (k === 1 ? 4.145 : 4.877) + 0.086 * t * (1 - a),
          k * (0.074 + (1 - a) * t * 2.221),
        );
      };
      for (let i = 0; i < 9; i++) {
        const t = i / 9,
          d = (i + 1) / 9;
        const stripe = [0x345869, 0x956342, 0xd3582a, 0x427882][boats.length];
        const shade = k === 1 ? [0x345869, 0xf2e5cf, 0xc54c29, 0xede9db][boats.length] : 0xffe6c6;
        for (let j = 0; j < 12; j++) {
          const a = j / 12,
            c = (j + 1) / 12;
          const col = j === 7 || j === 9 ? (k === 1 ? 0xffdda6 : stripe) : shade;
          const pts = [sail(t, a), sail(d, a), sail(d, c)];
          if (j < 11) pts.push(sail(t, c));
          b.face(pts, col, 0.084, 19, null, [0.784, 0.861, 1, 1]);
          if (i === 8) b.rod(sail(1, a), sail(1, c), 0.014, 0x614539, 4);
          if (j % 3 === 1) b.rod(sail(t, a), sail(d, a), 0.008, 0x887663, 3);
        }
      }
    }
    const [u, h, v] = pos(0, 0.61, -0.614);
    b.box(u, h, v, 0.996 * r, 0.367 * r, 1.376 * r, 0xf1eddf);
    const [f, g, m] = pos(0.487, 0.639, -0.61);
    b.box(f, g, m, 0.038 * r, 0.173 * r, 1.151 * r, 0x2e3332, 0, 5);
    for (let j = -2; j <= 2; j++) {
      line([0.518, 0.531, j * 0.614], [0.518, 0.785, j * 0.614], 0.019, 0x514f4d);
    }
    line([0.518, 0.781, -1.29], [0.518, 0.781, 1.29], 0.017, 0x514f4d);
    line([0.2, 0.45, 1.51], [0.2, 0.72, 1.51], 0.037);
    b.rod(pos(0.2, 0.72, 1.51), pos(0.2, 0.819, 1.51), 0.056, 0xffddaa, 7, 1.83);
    boats.push({ x, z, heading, scale: r, geometry: b });
  }
  return boats;
}
