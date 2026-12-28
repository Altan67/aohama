import { BufferGeometry, Float32BufferAttribute, Vector3 } from './three.js';
import { random } from './geometry.js';

// Colours refer to the unlit fabrics. All garments share the same rest pose.
// Coats, sleeves and shoes are sewn out of loops with two joint influences.
const outfits = {
  ochre: [0xd78b3c, 0x283246, 'bob', 'mac', 'pack', 0x56352e, 'scarf'],
  salary: [0x34445b, 0x293345, 'part', 'suit', 'case', 0x492c24, 'specs'],
  denim: [0x64879a, 0x29323d, 'crop', 'jacket', 'pack', 0x252631, 'cap'],
  rose: [0xb8605c, 0xf2e5ca, 'tail', 'knit', 'purse', 0x442f2b, 'phone'],
  olive: [0x697959, 0xd7b891, 'part', 'jacket', 'pack', 0x403031, 'specs'],
  saffron: [0xd4a060, 0x49405a, 'tail', 'mac', 'tote', 0x8c4334, 'mask'],
  student: [0xe8e0cb, 0x465571, 'part', 'shirt', 'pack', 0x273b58, 'phone'],
  taupe: [0x937963, 0x313742, 'grey', 'suit', 'case', 0x242329, 'specs'],
  coral: [0xeddbb8, 0x88392f, 'tail', 'mac', 'purse', 0x693029, 'scarf'],
  business: [0x27354d, 0x27354d, 'crop', 'suit', 'case', 0x3c2b21, 'mask'],
  teal: [0x228881, 0x273047, 'bob', 'knit', 'tote', 0xf3ddba, 'specs'],
  jack: [0xb65a34, 0x3c5267, 'part', 'jacket', 'pack', 0x43332a, 'phone'],
  lilac: [0xba9cae, 0x382f37, 'bun', 'mac', 'purse', 0x473b37, 'mask'],
  coach: [0x475161, 0x705349, 'crop', 'knit', 'pack', 0xc87e38, 'cap'],
  chestnut: [0x9b4931, 0x232836, 'bob', 'mac', 'tote', 0x74623d, 'phone'],
  reader: [0x6a8e97, 0x2e414e, 'part', 'jacket', 'none', 0x182633, 'phone'],
  linen: [0xf6e1ba, 0x456372, 'bun', 'knit', 'purse', 0x9c5036, 'phone'],
  marine: [0x244764, 0xdebd8e, 'bob', 'jacket', 'none', 0x663431, 'scarf'],
  fog: [0x57616a, 0x303443, 'grey', 'mac', 'none', 0x1e2429, 'specs'],
  porter: [0xab673e, 0x2d3e51, 'part', 'mac', 'pack', 0x324855, 'phone'],
  commuter: [0x34515b, 0x353e45, 'part', 'suit', 'none', 0x353535, 'phone'],
  artist: [0xac744b, 0x485166, 'tail', 'jacket', 'none', 0x933823, 'mask'],
  retiree: [0x546741, 0xb7af98, 'grey', 'knit', 'none', 0x353535, 'specs'],
  driver: [0x203248, 0x253349, 'crop', 'suit', 'none', 0x27314b, 'uniform'],
};
const tau = Math.PI * 2;
const { sin, cos, abs, pow } = Math;
const dye = (color, f) =>
  (Math.min(255, ((color >> 16) & 255) * f) << 16) |
  (Math.min(255, ((color >> 8) & 255) * f) << 8) |
  Math.min(255, (color & 255) * f);
const round = (x, p) => Math.sign(x) * pow(abs(x), p);
const skinTones = [0xe6b28c, 0xc68a62, 0xf9cbab, 0xeeb494, 0xd79971, 0xf1c3a9];
const hairTones = [0x302524, 0x211c20, 0x412c25, 0x53332a, 0x15161a];
const fabric = 0,
  skin = 1,
  hair = 2,
  leather = 3,
  reflective = 4,
  screen = 5,
  eye = 6;
const ink = 0x19191c,
  sole = 0x242326,
  ivory = 0xf5ebd7,
  brass = 0xc19a58;
export function costume(style) {
  const [coat, trousers, cut, top, bag, trim, extra] = outfits[style];
  const feminine = ['bob', 'bun', 'tail'].includes(cut);
  const smart = top === 'suit',
    mac = top === 'mac',
    open = top === 'jacket' || mac || smart;
  const seed = Object.keys(outfits).indexOf(style);
  const rand = random(378 + seed * 1963);
  const tone = skinTones[(seed * 5 + 2) % skinTones.length];
  const locks = cut === 'grey' ? 0x777270 : hairTones[(seed * 7 + 1) % hairTones.length];
  const p = [],
    tint = [],
    index = [],
    rig = [];
  function vertex(pt, c, bone, m, light = 1) {
    const id = p.length / 3;
    p.push(...pt);
    tint.push((((c >> 16) & 255) * light) / 255, (((c >> 8) & 255) * light) / 255, ((c & 255) * light) / 255, m);
    if (typeof bone === 'number') rig.push(bone, bone, 0);
    else rig.push(...bone);
    return id;
  }
  function sew(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      index.push(a[i], a[j], b[i], b[i], a[j], b[j]);
    }
  }
  function cap(row, reverse) {
    for (let i = 1; i < row.length - 1; i++)
      index.push(row[0], row[reverse ? i + 1 : i], row[reverse ? i : i + 1]);
  }
  function patch(pts, c, bone, m = fabric) {
    const line = pts.map((pt) => vertex(pt, c, bone, m));
    cap(line, false);
  }
  // [elevation, half width, half depth, x, z, ambient shade, joint]
  function rings(c, bone, rows, m = fabric, n = 12, power = 1, shape = null) {
    let prev;
    for (const [j, [y, w, d, x = 0, z = 0, l = 1, b = bone]] of rows.entries()) {
      const line = [];
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          px = round(sin(a), power),
          pz = round(cos(a), power);
        const pt = [x + w * px, y, z + d * pz];
        const shade = shape?.(pt, a, j, px, pz) || 1;
        const influence = typeof b === 'function' ? b(px, pz) : b;
        line.push(vertex(pt, c, influence, m, l * shade));
      }
      if (prev) sew(prev, line);
      else cap(line, true);
      prev = line;
    }
    cap(prev, false);
  }
  function oval(c, bone, x, y, z, w, h, d, m = fabric, n = 10) {
    const rows = [];
    for (const a of [-1.46, -0.91, -0.44, 0, 0.49, 0.96, 1.46])
      rows.push([y + h * sin(a), w * cos(a), d * cos(a), x, z, 0.95 + 0.05 * sin(a)]);
    rings(c, bone, rows, m, n);
  }
  function tube(c, bone, coords, r, m = fabric, n = 6, squash = 1) {
    let prev;
    const pts = coords.map((v) => new Vector3(...v));
    let up;
    for (let i = 0; i < pts.length; i++) {
      const dir = pts[Math.min(i + 1, pts.length - 1)]
        .clone()
        .sub(pts[Math.max(i - 1, 0)])
        .normalize();
      if (!up) up = Math.abs(dir.x) < 0.8 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1);
      const side = dir.clone().cross(up).normalize();
      up = side.clone().cross(dir);
      const row = [];
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          radius = coords[i][3] ?? r;
        const q = pts[i]
          .clone()
          .addScaledVector(side, sin(a) * radius)
          .addScaledVector(up, cos(a) * radius * squash);
        row.push(vertex(q.toArray(), c, bone, m));
      }
      if (prev) sew(prev, row);
      else cap(row, true);
      prev = row;
    }
    cap(prev, false);
  }

  // Trousers taper from the seat to the ankle. A few denser, asymmetric
  // loops form the accordion folds at the knee, cuff and instep.
  const wide = feminine && top === 'knit' ? 1.13 : smart ? 0.88 : 1;
  for (const s of [-1, 1]) {
    const hip = s * 0.09,
      thigh = s < 0 ? 3 : 6,
      shin = thigh + 1,
      foot = thigh + 2;
    const bend = (t) => [shin, thigh, t];
    rings(
      trousers,
      shin,
      [
        [0.098, 0.063 * wide, 0.083, hip, 0.004, 0.62],
        [0.123, 0.067 * wide, 0.08, hip, 0.004, 1.03],
        [0.153, 0.061 * wide, 0.074, hip, 0, 0.78],
        [0.18, 0.065 * wide, 0.079, hip, 0, 0.99],
        [0.207, 0.061 * wide, 0.073, hip, -0.002, 0.86],
        [0.344, 0.068 * wide, 0.079, hip, -0.006, 0.95],
        [0.43, 0.066 * wide, 0.075, hip, -0.002, 0.87, bend(0.08)],
        [0.474, 0.073 * wide, 0.08, hip, 0.004, 0.96, bend(0.25)],
        [0.495, 0.071 * wide, 0.077, hip, 0.006, 0.84, bend(0.4)],
        [0.522, 0.074 * wide, 0.086, hip, 0.01, 1, bend(0.61)],
        [0.558, 0.071 * wide, 0.082, hip, 0.004, 0.87, bend(0.82)],
        [0.61, 0.077 * wide, 0.085, hip, 0.001, 1, thigh],
        [0.74, 0.09, 0.102, hip, -0.006, 0.98, thigh],
        [0.836, 0.101, 0.112, hip * 0.97, -0.01, 0.92, thigh],
        [0.88, 0.1, 0.116, hip * 0.94, -0.01, 0.83, [thigh, 0, 0.23]],
        [0.943, 0.096, 0.117, hip * 0.89, -0.013, 0.84, [thigh, 0, 0.69]],
        [1.035, 0.092, 0.102, hip * 0.79, -0.014, 0.66, 0],
      ],
      fabric,
      16,
      0.91,
      (pt, a, j) => {
        const fold = sin(a * 2.7 + j * 0.71 + s);
        pt[1] += (j < 5 || (j > 5 && j < 11) ? 0.013 : 0.006) * fold;
        pt[2] += 0.004 * sin(3 * a + j * 0.61);
        return 1 + 0.038 * fold;
      },
    );
    const dress = smart || mac,
      shoe = dress ? 0x362925 : seed % 3 === 0 ? 0x354151 : 0xf2e8d4;
    rings(
      dress ? sole : 0xd9d3c4,
      foot,
      [
        [0.001, 0.051, 0.134, hip, 0.052, 0.57],
        [0.011, 0.056, 0.14, hip, 0.052, 0.8],
        [0.027, 0.056, 0.139, hip, 0.052],
      ],
      leather,
      16,
      0.72,
    );
    rings(
      shoe,
      foot,
      [
        [0.023, 0.056, 0.14, hip, 0.052, 0.74],
        [0.049, 0.057, 0.137, hip, 0.052],
        [0.066, 0.054, 0.124, hip, 0.041],
        [0.078, 0.051, 0.09, hip, 0.01, 0.95],
        [0.108, 0.049, 0.067, hip, -0.006],
        [0.149, 0.048, 0.061, hip, -0.008, 0.63],
      ],
      leather,
      16,
      0.81,
    );
    for (let k = 0; k < 4; k++) {
      const z = 0.066 + k * 0.011,
        y = 0.102 - k * 0.006;
      tube(
        dress ? 0x191418 : ivory,
        foot,
        [
          [hip - 0.033, y - 0.009, z],
          [hip, y, z - 0.002],
          [hip + 0.033, y - 0.009, z + 0.004],
        ],
        0.0026,
        fabric,
        4,
      );
    }
    if (!dress)
      for (const d of [-1, 1])
        tube(
          dye(shoe, 0.61),
          foot,
          [
            [hip + d * 0.054, 0.063, 0.052],
            [hip + d * 0.057, 0.039, 0.004],
            [hip + d * 0.051, 0.06, -0.045],
          ],
          0.004,
          leather,
          5,
        );
  }
  rings(
    trousers,
    0,
    [
      [0.878, 0.16, 0.111, 0, -0.013, 0.72],
      [0.938, 0.171, 0.118, 0, -0.013, 0.83],
      [1.069, 0.15, 0.117, 0, -0.011, 0.69],
    ],
    fabric,
    18,
  );
  const width = feminine ? 0.945 : 1,
    hem = mac ? 0.864 : smart ? 0.926 : 0.971;
  const shirt = smart ? 0xe5edec : seed % 2 === 0 ? 0xf9ead9 : 0xe6e1d3;
  const shadow = dye(coat, 0.6);
  const wrinkle = (pt, a, j) => {
    const f = sin(10 * a + pt[1] * 9) + 0.56 * cos(17 * a - j * 0.97);
    pt[0] *= 1 + 0.016 * f;
    pt[2] += 0.0037 * f;
    if (j < 6) pt[1] += 0.008 * sin(3 * a + j * 0.35);
    return 0.994 + 0.035 * f;
  };
  const skirt = (side) => [0, side < 0 ? 3 : 6, (mac ? 0.72 : 0.38) * Math.min(1, Math.abs(side) * 4)];
  rings(
    coat,
    1,
    [
      [hem, 0.222 * width, 0.163, 0, -0.008, 0.78, skirt],
      [hem + 0.022, 0.224 * width, 0.163, 0, -0.007, 0.99, skirt],
      [0.99, 0.21 * width, 0.147, 0, -0.009, 0.93, [0, 1, 0.2]],
      [1.027, 0.182 * width, 0.139, 0, -0.004, 0.86, [0, 1, 0.43]],
      [1.07, 0.179 * width, 0.143, 0, -0.006, 1, [0, 1, 0.58]],
      [1.088, 0.175 * width, 0.127, 0, -0.005, 0.84, [0, 1, 0.62]],
      [1.138, 0.17 * width, 0.129, 0, -0.008, 0.93, [0, 1, 0.78]],
      [1.224, 0.184 * width, 0.134, 0, -0.004, 0.91],
      [1.312, 0.193 * width, 0.149, 0, 0.002, 1],
      [1.377, 0.204 * width, 0.138, 0, -0.003, 0.94],
      [1.434, 0.206 * width, 0.116, 0, -0.011, 1],
      [1.462, 0.172 * width, 0.101, 0, -0.013, 1],
      [1.489, 0.083, 0.086, 0, -0.004, 0.76],
      [1.497, 0.052, 0.059, 0, -0.004, 0.61],
    ],
    fabric,
    24,
    0.87,
    wrinkle,
  );
  if (open) {
    // Curved front placket, lapels, inset, tie and brass snaps.
    const inset = smart ? shirt : 0xf2e8d6;
    for (const s of [-1, 1]) {
      const lapel = dye(coat, 1.235);
      // The lapels follow the curvature of the chest in short panels.
      patch(
        [
          [0, 1.262, 0.157],
          [s * 0.071, 1.407, 0.145],
          [0, 1.407, 0.159],
        ],
        inset,
        1,
      );
      patch(
        [
          [0, 1.407, 0.159],
          [s * 0.071, 1.407, 0.145],
          [s * 0.064, 1.481, 0.092],
          [0, 1.49, 0.104],
        ],
        inset,
        1,
      );
      patch(
        [
          [s * 0.009, 1.227, 0.153],
          [s * 0.125, 1.376, 0.134],
          [s * 0.061, 1.405, 0.153],
        ],
        lapel,
        1,
      );
      patch(
        [
          [s * 0.061, 1.405, 0.153],
          [s * 0.105, 1.415, 0.135],
          [s * 0.062, 1.487, 0.088],
        ],
        lapel,
        1,
      );
      patch(
        [
          [s * 0.061, 1.48, 0.094],
          [s * 0.055, 1.396, 0.161],
          [0, 1.435, 0.154],
        ],
        shirt,
        1,
      );
      tube(
        shadow,
        [0, 1, 0.73],
        [
          [s * 0.108, 1.052, 0.124],
          [s * 0.172, 1.101, 0.071],
        ],
        0.006,
        fabric,
        5,
      );
    }
    if (smart) {
      const tie = seed % 2 ? 0x7d3434 : 0x284467;
      patch(
        [
          [-0.012, 1.444, 0.154],
          [-0.021, 1.296, 0.169],
          [0, 1.257, 0.161],
          [0.023, 1.296, 0.169],
          [0.012, 1.444, 0.154],
        ],
        tie,
        1,
      );
      oval(tie, 1, 0, 1.431, 0.154, 0.02, 0.018, 0.009);
    }
    tube(
      shadow,
      1,
      [
        [0.006, 1.295, 0.159],
        [0.002, 1.214, 0.136],
        [0, 1.13, 0.124],
      ],
      0.003,
    );
    for (let i = 0; i < 3; i++)
      oval(
        smart ? 0x171b23 : brass,
        [0, 1, 0.88 - i * 0.24],
        0.007,
        1.197 - i * 0.073,
        0.135,
        0.009,
        0.009,
        0.005,
        reflective,
        6,
      );
  } else {
    rings(
      dye(coat, 0.81),
      1,
      [
        [1.458, 0.098, 0.104],
        [1.491, 0.076, 0.085],
        [1.504, 0.07, 0.072],
      ],
      fabric,
      16,
    );
  }
  rings(
    tone,
    1,
    [
      [1.44, 0.064, 0.059, 0, 0.004, 0.55],
      [1.49, 0.057, 0.058, 0, 0.009, 0.69],
      [1.541, 0.051, 0.051, 0, 0.01, 0.75, [1, 2, 0.52]],
      [1.598, 0.062, 0.059, 0, 0.016, 0.65, 2],
    ],
    skin,
    16,
  );
  if (extra === 'scarf') {
    const wool = style === 'coral' ? 0x973535 : style === 'ochre' ? 0xf6debd : 0xb6503d;
    rings(
      wool,
      1,
      [
        [1.427, 0.105, 0.116, 0, 0.014, 0.65],
        [1.448, 0.135, 0.142],
        [1.46, 0.125, 0.139, 0, 0.009, 0.73],
        [1.476, 0.131, 0.148, 0, 0.008],
        [1.503, 0.111, 0.123, 0, 0.006, 0.86],
        [1.524, 0.093, 0.092, 0, 0.003],
      ],
      fabric,
      24,
      0.98,
      wrinkle,
    );
    for (let i = 0; i < 2; i++) {
      const x = i ? 0.056 : -0.044;
      rings(
        wool,
        1,
        [
          [1.159 - i * 0.078, 0.04, 0.016, x, 0.151],
          [1.31, 0.044, 0.014, x, 0.17],
          [1.405, 0.049, 0.023, x, 0.149, 0.86],
          [1.466, 0.044, 0.04, x, 0.104, 0.7],
        ],
        fabric,
        10,
        0.55,
      );
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 0.194,
      upper = s < 0 ? 9 : 12,
      lower = upper + 1,
      hand = upper + 2;
    const bend = (t) => [lower, upper, t];
    const armWidth = feminine ? 0.81 : smart ? 0.902 : 0.965;
    rings(
      coat,
      lower,
      [
        [0.866, 0.051, 0.056],
        [0.885, 0.058, 0.06, 0, 0, 0.98],
        [0.91, 0.056, 0.055, 0, 0, 0.75],
        [0.949, 0.062, 0.063],
        [1.046, 0.065, 0.073],
        [1.074, 0.06, 0.073, 0, 0, 0.81, bend(0.19)],
        [1.113, 0.069, 0.079, 0, 0, 0.96, bend(0.48)],
        [1.14, 0.067, 0.077, 0, 0, 0.83, bend(0.71)],
        [1.168, 0.069, 0.081, 0, 0, 0.98, bend(0.91)],
        [1.264, 0.071, 0.085, 0, 0, 1, upper],
        [1.392, 0.074, 0.093, 0, 0, 1, upper],
        [1.433, 0.062, 0.077, 0, 0, 1, [upper, 1, 0.46]],
        [1.455, 0.041, 0.046, 0, 0, 0.98, [upper, 1, 0.7]],
        [1.461, 0.023, 0.022, 0, 0, 0.95, 1],
      ],
      fabric,
      14,
      1,
      (pt, a, j) => {
        pt[0] = x + pt[0] * armWidth - (feminine ? 0.03 : 0.017) * s * (j / 13) ** 4;
        pt[2] *= armWidth;
        if (j >= 10) pt[1] -= 0.023 * Math.max(s * sin(a), 0);
        pt[1] += 0.011 * sin(2 * a + 0.94 * j);
        return 1 + 0.04 * cos(5.5 * a - 1.6 * j);
      },
    );
    rings(
      smart ? shirt : dye(coat, 0.77),
      lower,
      [
        [0.843, 0.04, 0.043, x],
        [0.858, 0.041, 0.044, x],
        [0.893, 0.046, 0.048, x],
      ],
      fabric,
      12,
    );
    if (smart || mac)
      for (let i = 0; i < 3; i++)
        oval(ink, lower, x + s * 0.051, 0.902 + i * 0.016, -0.016, 0.005, 0.006, 0.006, leather, 6);
    const phone = extra === 'phone' && s === -1;
    const grip = (bag === 'case' || bag === 'tote') && s === 1;
    rings(
      tone,
      hand,
      [
        [0.748, 0.018, 0.028, x, 0.011, 0.79],
        [0.764, 0.023, 0.042, x, 0.008],
        [0.798, 0.027, 0.044, x, 0.006],
        [0.838, 0.023, 0.032, x, 0.001],
        [0.878, 0.03, 0.036, x, 0, 0.71],
      ],
      skin,
      10,
    );
    for (let i = 0; i < 4; i++) {
      const z = 0.035 - i * 0.0185,
        l = 0.047 + sin(i * 1.41) * 0.014;
      tube(
        tone,
        hand,
        [
          [x, 0.777, z],
          [x + 0.007 * s, 0.75, z],
          [x - (grip || phone ? 0.011 : 0.003) * s, 0.754 - l * 0.67, z, 0.009],
          [x - (grip || phone ? 0.044 : 0.017) * s, 0.75 - l * (grip ? 0.35 : 1), z, 0.007],
        ],
        0.0102,
        skin,
        6,
      );
    }
    tube(
      dye(tone, 1.05),
      hand,
      [
        [x, 0.815, 0.027, 0.017],
        [x - 0.015 * s, 0.788, 0.052, 0.014],
        [x - 0.035 * s, 0.761, 0.045, 0.009],
      ],
      0.014,
      skin,
    );
    if (phone) {
      rings(
        0x171b21,
        hand,
        [
          [0.659, 0.031, 0.006, x + 0.022, -0.008],
          [0.665, 0.037, 0.008, x + 0.022, -0.008],
          [0.799, 0.037, 0.008, x + 0.022, -0.008],
          [0.807, 0.031, 0.006, x + 0.022, -0.008],
        ],
        leather,
        12,
        0.3,
      );
      patch(
        [
          [x - 0.009, 0.673, 0.001],
          [x + 0.053, 0.673, 0.001],
          [x + 0.053, 0.795, 0.001],
          [x - 0.009, 0.795, 0.001],
        ],
        0x93d1d8,
        hand,
        screen,
      );
      for (let j = 0; j < 4; j++)
        tube(
          0x4e797d,
          hand,
          [
            [x, 0.753 - 0.017 * j, 0.002],
            [x + 0.039, 0.753 - 0.017 * j, 0.002],
          ],
          0.002,
          screen,
          4,
        );
      oval(ink, hand, x - 0.003, 0.678, -0.018, 0.008, 0.008, 0.003, leather);
    }
    if (grip) {
      const cloth = bag === 'tote',
        cx = x - 0.014;
      rings(
        trim,
        hand,
        [
          [0.364, 0.059, 0.168, cx, 0, 0.55],
          [0.38, 0.074, 0.19, cx],
          [0.619, 0.064, 0.186, cx, 0, 0.95],
          [0.632, 0.051, 0.176, cx, 0, 0.81],
        ],
        cloth ? fabric : leather,
        16,
        0.33,
      );
      for (const d of [-1, 1])
        tube(
          dye(trim, 0.73),
          hand,
          [
            [cx + 0.028 * d, 0.608, -0.107],
            [cx + 0.012 * d, 0.717, -0.077],
            [cx + 0.003 * d, 0.737, -0.054],
            [cx + 0.003 * d, 0.737, 0.054],
            [cx + 0.012 * d, 0.717, 0.077],
            [cx + 0.028 * d, 0.608, 0.107],
          ],
          0.009,
          leather,
        );
      for (const dz of [-0.107, 0.107])
        oval(brass, hand, cx + 0.064, 0.596, dz, 0.006, 0.009, 0.009, reflective, 6);
      tube(
        dye(trim, 0.7),
        hand,
        [
          [cx + 0.067, 0.55, -0.158],
          [cx + 0.069, 0.544, 0],
          [cx + 0.067, 0.55, 0.158],
        ],
        0.004,
        leather,
      );
    }
    if (bag === 'pack') {
      const u = (d) => s * d;
      tube(
        trim,
        1,
        [
          [u(0.162), 1.099, -0.158],
          [u(0.191), 1.158, 0.02],
          [u(0.127), 1.283, 0.122],
          [u(0.13), 1.404, 0.102],
          [u(0.137), 1.469, 0.038],
          [u(0.146), 1.474, -0.04],
          [u(0.135), 1.394, -0.143],
        ],
        0.013,
        fabric,
        8,
        2.1,
      );
      tube(
        dye(trim, 0.52),
        1,
        [
          [u(0.127), 1.294, 0.134],
          [u(0.128), 1.351, 0.128],
        ],
        0.015,
        leather,
        6,
        1.89,
      );
    }
  }
  if (bag === 'pack') {
    const c = dye(trim, 1.3);
    rings(
      trim,
      1,
      [
        [0.963, 0.122, 0.067, 0, -0.183, 0.61],
        [0.987, 0.151, 0.093, 0, -0.183],
        [1.252, 0.153, 0.102, 0, -0.191],
        [1.375, 0.141, 0.087, 0, -0.193],
        [1.414, 0.102, 0.069, 0, -0.19],
        [1.422, 0.069, 0.041, 0, -0.19],
      ],
      fabric,
      16,
      0.62,
    );
    rings(
      c,
      1,
      [
        [0.998, 0.118, 0.032, 0, -0.275, 0.68],
        [1.014, 0.133, 0.037, 0, -0.269],
        [1.149, 0.133, 0.041, 0, -0.274],
        [1.175, 0.105, 0.032, 0, -0.28],
      ],
      fabric,
      12,
      0.47,
    );
    tube(
      trim,
      1,
      [
        [-0.067, 1.402, -0.199],
        [-0.045, 1.456, -0.193],
        [0.045, 1.456, -0.193],
        [0.067, 1.402, -0.199],
      ],
      0.011,
    );
    for (const z of [-0.257, -0.235])
      tube(
        dye(trim, 0.48),
        1,
        [
          [-0.145, 1.196, z],
          [-0.129, 1.349, z],
          [-0.089, 1.394, z],
          [0, 1.406, z],
          [0.089, 1.394, z],
          [0.129, 1.349, z],
          [0.145, 1.196, z],
        ],
        0.004,
        leather,
      );
    tube(
      0xcdaf71,
      1,
      [
        [0.097, 1.393, -0.264],
        [0.1, 1.351, -0.285],
      ],
      0.006,
      reflective,
    );
    patch(
      [
        [-0.032, 1.182, -0.296],
        [-0.032, 1.225, -0.296],
        [0.032, 1.225, -0.296],
        [0.032, 1.182, -0.296],
      ],
      0xb89564,
      1,
      leather,
    );
    tube(
      ink,
      1,
      [
        [-0.11, 1.138, -0.309],
        [0, 1.138, -0.316],
        [0.11, 1.138, -0.309],
      ],
      0.004,
      leather,
    );
  } else if (bag === 'purse') {
    tube(
      trim,
      1,
      [
        [-0.145, 1.437, -0.084],
        [-0.128, 1.471, -0.012],
        [-0.11, 1.46, 0.079],
        [-0.039, 1.38, 0.152],
        [0.059, 1.241, 0.147],
        [0.171, 1.109, 0.061],
        [0.175, 1.02, -0.096],
        [0.066, 1.166, -0.152],
        [-0.044, 1.311, -0.163],
        [-0.145, 1.437, -0.084],
      ],
      0.011,
      leather,
      7,
    );
    rings(
      trim,
      [0, 1, 0.49],
      [
        [0.829, 0.098, 0.052, 0.157, 0.109, 0.62],
        [0.854, 0.123, 0.064, 0.157, 0.109],
        [1.016, 0.119, 0.062, 0.157, 0.109],
        [1.038, 0.106, 0.045, 0.157, 0.103],
      ],
      leather,
      14,
      0.48,
    );
    tube(
      brass,
      [0, 1, 0.49],
      [
        [0.138, 0.934, 0.174],
        [0.172, 0.934, 0.174],
      ],
      0.008,
      reflective,
    );
  }
  const specs = extra === 'specs',
    mask = extra === 'mask';
  const faceWidth = feminine ? 0.942 : cut === 'grey' ? 1.04 : 1;
  const chin = feminine ? 1.528 : 1.518;
  // The head profile contains separate jaw, cheek, eye socket and brow loops.
  const profile = [
    [chin, 0.025, 0.039, 0, 0.063, 0.76],
    [chin + 0.011, 0.043, 0.058, 0, 0.048, 0.88],
    [1.551, 0.063, 0.067, 0, 0.037, 0.97],
    [1.574, 0.074, 0.08, 0, 0.026],
    [1.596, 0.079, 0.087, 0, 0.016],
    [1.61, 0.081, 0.094, 0, 0.01, 1.04],
    [1.624, 0.082, 0.097, 0, 0.005, 0.93],
    [1.638, 0.083, 0.101, 0, 0.005],
    [1.657, 0.082, 0.103, 0, 0.002],
    [1.682, 0.076, 0.099, 0, -0.003, 0.98],
    [1.709, 0.067, 0.088, 0, -0.009, 0.92],
    [1.73, 0.049, 0.063, 0, -0.01, 0.92],
    [1.743, 0.021, 0.039, 0, -0.01],
  ];
  rings(tone, 2, profile, skin, 32, 0.92, (pt, a, j) => {
    pt[0] *= faceWidth;
    const eye = Math.exp(-((abs(pt[0]) - 0.031) ** 2) / 0.00032) * Math.max(0, cos(a));
    if (j === 6) pt[2] -= eye * 0.005;
    return 1 - (j === 6 ? 0.19 : j === 7 ? 0.08 : 0) * eye;
  });
  const nose = dye(tone, 1.025);
  rings(
    nose,
    2,
    [
      [1.58, 0.009, 0.009, 0, 0.111, 0.68],
      [1.587, 0.016, 0.011, 0, 0.111, 0.95],
      [1.593, 0.011, 0.014, 0, 0.112, 1.03],
      [1.605, 0.009, 0.012, 0, 0.105],
      [1.63, 0.008, 0.007, 0, 0.101],
      [1.64, 0.008, 0.004, 0, 0.101],
    ],
    skin,
    10,
  );
  const lip = dye(feminine ? 0xb65a52 : 0xa26657, seed % 2 ? 0.94 : 1.04);
  oval(lip, 2, 0, 1.562, 0.105, 0.022, 0.005, 0.0032, skin);
  tube(
    0x673d33,
    2,
    [
      [-0.022, 1.563, 0.102],
      [0, 1.563, 0.1095],
      [0.022, 1.563, 0.102],
    ],
    0.0013,
    skin,
  );
  for (const s of [-1, 1]) {
    const x = s * 0.031 * faceWidth;
    oval(tone, 2, 0.079 * s * faceWidth, 1.599, 0.001, 0.013, 0.024, 0.016, skin);
    oval(dye(tone, 0.76), 2, 0.088 * s * faceWidth, 1.601, 0.007, 0.005, 0.014, 0.009, skin, 7);
    if (feminine) oval(brass, 2, s * 0.086, 1.579, 0.012, 0.004, 0.005, 0.004, reflective, 6);
    oval(dye(tone, 0.57), 2, s * 0.008, 1.585, 0.12, 0.004, 0.002, 0.001, skin, 6);
    oval(0xd0b7a2, 2, x, 1.622, 0.093, 0.0145, 0.0048, 0.0041, eye);
    oval(0x351e1b, 2, x, 1.622, 0.096, 0.0055, 0.005, 0.003, eye);
    oval(0xebd2ae, 2, x - 0.001, 1.624, 0.0992, 0.00115, 0.0012, 0.0007, eye, 6);
    tube(
      0x35231c,
      2,
      [
        [s * 0.015, 1.621, 0.101, 0.0008],
        [x * 0.86, 1.626, 0.099, 0.0016],
        [x * 1.23, 1.625, 0.095, 0.0015],
        [s * 0.049, 1.623, 0.087, 0.0006],
      ],
      0.0014,
      eye,
      5,
    );
    tube(
      dye(locks, 1.29),
      2,
      [
        [s * 0.013, 1.636, 0.106, 0.002],
        [s * 0.029, 1.64, 0.102, 0.0036],
        [s * 0.044, 1.641, 0.094, 0.0028],
        [s * 0.056, 1.637, 0.084, 0.0006],
      ],
      0.003,
      hair,
    );
    if (specs) {
      const path = [];
      for (let i = 0; i <= 18; i++) {
        const a = (tau * i) / 18;
        path.push([
          s * (0.035 + 0.026 * round(cos(a), 0.83)),
          1.62 + 0.017 * round(sin(a), 0.77),
          0.113 - 0.009 * cos(a),
        ]);
      }
      tube(ink, 2, path, 0.0018, leather);
      tube(
        ink,
        2,
        [
          [s * 0.06, 1.626, 0.103],
          [s * 0.079, 1.621, 0.065],
          [s * 0.084, 1.616, -0.003],
        ],
        0.0021,
        leather,
      );
      tube(
        ink,
        2,
        [
          [s * 0.01, 1.623, 0.122],
          [0, 1.625, 0.123],
        ],
        0.0018,
      );
    }
    if (mask) {
      const edge = (q, h) => [
        s * (0.071 - h * 0.012) * q,
        1.609 - 0.079 * h + q * (h * 0.032 - 0.009),
        0.132 - 0.016 * h - 0.055 * q * q,
      ];
      for (let j = 0; j < 6; j++) {
        const a = j / 6,
          b = (j + 1) / 6;
        patch([edge(a, 0), edge(b, 0), edge(b, 1), edge(a, 1)], 0xe4e9e9, 2);
        for (const h of [0.28, 0.5, 0.72]) tube(0xbccace, 2, [edge(a, h), edge(b, h)], 0.0011, fabric, 4);
      }
      tube(
        ivory,
        2,
        [
          [s * 0.068, 1.597, 0.07],
          [s * 0.088, 1.613, 0.006],
          [s * 0.087, 1.594, -0.01],
          [s * 0.058, 1.554, 0.057],
        ],
        0.0022,
      );
    }
  }
  // Swept fringe, sideburns and individual tapered locks. A different
  // parting and hairline are cut into the same underlying scalp.
  const bob = cut === 'bob',
    long = cut === 'tail' || bob || cut === 'bun',
    wave = cut === 'part' || cut === 'grey';
  const fringe = bob ? 1.647 : wave ? 1.663 : 1.671;
  const part = rand() < 0.5 ? -1 : 1;
  const head = (a, t, rad = 1) => {
    const front = cos(a),
      side = sin(a);
    const line = fringe + 0.006 * sin(a * 4 + seed) + 0.015 * (cut === 'crop' ? Math.abs(sin(a)) : 0);
    const end =
      1.558 +
      (line - 1.558) * Math.max(0, Math.min(1, (front + 0.42) * 0.956)) +
      (wave ? 0.018 : 0.007) * side * part +
      0.004 * sin(a * 8);
    const alpha = Math.acos(Math.min(1, (end - 1.641) / 0.123));
    const k = alpha * t;
    const w = sin(k) * rad * (1 + 0.026 * sin(4 * a + t * 3));
    return [
      0.095 * w * side * faceWidth + part * 0.012 * (1 - t),
      1.641 + 0.123 * cos(k),
      -0.007 + 0.123 * w * front,
    ];
  };
  let prior;
  for (let j = 0; j <= 13; j++) {
    const row = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * tau,
        t = 0.01 + (0.99 * j) / 13;
      const v = head(a + 0.38 * part * (1 - t), t);
      row.push(vertex(v, locks, 2, hair, (0.83 + 0.24 * rand()) * (1.12 - 0.29 * t)));
    }
    if (!prior) cap(row, false);
    else sew(row, prior);
    prior = row;
  }
  cap(prior, true);
  for (let i = 0; i < 29; i++) {
    const a = (tau * (i + rand() * 0.68)) / 29;
    const line = [];
    const drape = 0.032 + rand() * 0.021;
    for (let j = 0; j <= 7; j++) {
      const t = 0.24 + (0.76 * j) / 7;
      const pt = head(a + part * (1 - t) * (wave ? 0.94 : 0.47), t, 1.012);
      if (j === 7) pt[1] -= rand() * (wave ? 0.021 : 0.011);
      if (j > 4 && cos(a) < 0.46 && bob) {
        pt[1] -= drape * (j - 4) * 0.84;
        pt[0] *= 1 + (j - 4) * 0.071;
        pt[2] -= 0.009 * (j - 4);
      }
      line.push([...pt, (0.001 + 0.008 * sin((j * Math.PI) / 7)) * (bob ? 1.55 : 1)]);
    }
    tube(dye(locks, 0.84 + 0.34 * rand()), 2, line, 0.006, hair, 5);
  }
  if (bob || wave) {
    for (let k = 0; k < 8; k++) {
      const side = k < 4 ? 1 : -1;
      const x = side * part * (0.018 + (k % 4) * 0.012);
      tube(
        dye(locks, 1.075),
        2,
        [
          [x * 0.42, 1.714, 0.084],
          [x, 1.689, 0.11],
          [x * 1.14, 1.662, 0.111 - (0.015 * (k % 4)) / 3],
          [x * 1.18 + part * 0.012, 1.644 + rand() * 0.017, 0.109 - (0.023 * (k % 4)) / 3, 0.0009],
        ],
        0.007,
        hair,
        6,
      );
    }
  }
  if (bob) {
    for (let i = 0; i < 18; i++) {
      const a = 1.12 + i * 0.24;
      const x = sin(a) * 0.09,
        z = cos(a) * 0.122;
      tube(
        locks,
        2,
        [
          [x * 0.8, 1.69, z * 0.85],
          [x, 1.635, z],
          [x * 1.065, 1.574, z - 0.017],
          [x * 1.012, 1.494 + rand() * 0.021, z - 0.019, 0.015],
        ],
        0.022,
        hair,
      );
    }
  }
  if (long && !bob) {
    oval(locks, 2, 0, 1.668, -0.114, 0.061, 0.055, 0.062, hair, 14);
    if (cut === 'tail') {
      oval(0x482933, 2, 0, 1.656, -0.149, 0.043, 0.039, 0.037, fabric);
      for (let i = 0; i < 9; i++) {
        const a = (tau * i) / 9;
        tube(
          dye(locks, 0.81 + 0.32 * rand()),
          2,
          [
            [0.022 * sin(a), 1.66, -0.151],
            [0.038 * sin(a), 1.574, -0.168 + 0.023 * cos(a)],
            [0.027 * sin(a) + 0.008, 1.494, -0.172 + 0.013 * cos(a)],
            [0.038 * sin(a) + 0.017, 1.402 + rand() * 0.042, -0.205, 0.008],
          ],
          0.019,
          hair,
          6,
        );
      }
    }
  }
  if (extra === 'uniform' || extra === 'cap') {
    const uniform = extra === 'uniform',
      c = uniform ? 0x233349 : trim;
    rings(
      c,
      2,
      [
        [1.664, 0.097, 0.121],
        [1.692, 0.106, 0.13],
        [1.723, uniform ? 0.119 : 0.092, uniform ? 0.139 : 0.114],
        [1.756, uniform ? 0.119 : 0.07, uniform ? 0.145 : 0.084],
        [1.777, uniform ? 0.097 : 0.027, uniform ? 0.118 : 0.034],
      ],
      fabric,
      20,
      0.96,
    );
    oval(uniform ? ink : c, 2, 0, 1.668, 0.114, 0.091, 0.007, 0.076, leather, 18);
    if (uniform) {
      rings(
        brass,
        2,
        [
          [1.683, 0.106, 0.132],
          [1.691, 0.107, 0.132],
        ],
        reflective,
        22,
      );
      oval(brass, 2, 0, 1.721, 0.145, 0.019, 0.016, 0.005, reflective);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(p, 3));
  geo.setAttribute('pigment', new Float32BufferAttribute(tint, 4));
  geo.setAttribute('joint', new Float32BufferAttribute(rig, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  geo.boundingSphere.radius = 1.67;
  return geo;
}
export function equipment(style) {
  const [, , , outfit, bag, , extra] = outfits[style];
  return {
    phone: extra === 'phone',
    purse: bag === 'purse',
    case: bag === 'case' || bag === 'tote',
    uniform: extra === 'uniform',
    outfit,
  };
}
