import { posts, benches, machines, stops, kiosks, exits } from './walk.js';
import { random } from './geometry.js';

const iron = 0x35414b,
  steel = 0x82919a,
  cream = 0xf5ebca,
  jade = 0x147572,
  dark = 0x202835;
const pi = Math.PI;

export function station(b, glow, sliding, panes) {
  edgeGates(b, sliding);
  platformDetails(b);
  const box = b.box.bind(b),
    bar = b.rod.bind(b),
    rand = random(732);
  // Raised concrete and yellow guidance line
  box(2.64, -0.91, -3.4, 5.28, 1.76, 64.8, 0x746e6b, 0, 1);
  box(2.95, -0.036, -3.4, 4.7, 0.07, 64.8, 0xbeb4a8, 0, 1);
  box(0.22, -0.052, -3.4, 0.44, 0.096, 64.8, 0xd1c7af, 0, 10);
  box(0.455, -0.019, -3.4, 0.126, 0.041, 64.8, cream);
  box(0.795, -0.012, -3.4, 0.61, 0.039, 64.8, 0xfbc336, 0, 2);
  box(1.134, -0.008, -3.4, 0.05, 0.024, 64.8, 0xe7dcbf);
  for (let z = -35; z <= 28; z += 2) {
    box(0.057, 0.001, z, 0.053, 0.008, 0.91, 0xf7eed4);
    box(0.265, 0.003, z, 0.29, 0.012, 0.044, 0x968679);
    box(0.265, 0.003, z + 0.027, 0.29, 0.012, 0.009, cream);
  }
  for (const z of stops) {
    b.floor('caution', 0.788, z, 0.48, 0.088);
    b.floor('line', 1.72, z, 0.97, 0.18);
    for (const s of [-1, 1]) {
      box(1.71, 0.003, z + s * 0.24, 1.1, 0.011, 0.036, cream);
      box(2.245, 0.003, z + s * 0.171, 0.03, 0.011, 0.16, cream);
    }
    b.face(
      [
        [1.33, 0.012, z - 1],
        [1.68, 0.012, z - 0.83],
        [1.68, 0.012, z - 1.17],
      ],
      cream,
    );
    box(1.885, 0.005, z, 0.08, 0.008, 0.01, cream);
    box(1.877, 0.005, z - 1, 0.43, 0.01, 0.14, cream);
  }
  // Railway bed, timber sleepers, fishplates and the polished rail head
  box(-2.01, -1.69, 0, 4.9, 0.97, 248, 0x67636a, 0, 3);
  for (const x of [-2.29, -1.05]) {
    box(x, -1.014, 0, 0.19, 0.074, 247, 0x533d33);
    box(x, -0.936, 0, 0.061, 0.16, 247, 0x624533);
    box(x, -0.84, 0, 0.1, 0.064, 247, 0xcac7c5, 0, 14);
  }
  for (let z = -60; z < 60; z += 0.695) {
    box(-1.67, -1.15, z, 2.52, 0.184, 0.236, rand() < 0.5 ? 0x51413b : 0x625049, 0, 4);
    if (Math.abs(z) < 37)
      for (const x of [-2.443, -2.14, -1.2, -0.91]) {
        box(x, -1.024, z, 0.108, 0.095, 0.102, 0x4c3c39);
      }
  }
  for (let i = 0; i < 980; i++) {
    const x = -rand() * 3.84,
      z = rand() * 74 - 37,
      d = 0.016 + rand() * 0.027;
    b.face(
      [
        [x - d, -1.2, z],
        [x, -1.182, z + d * 0.3],
        [x + d * 0.62, -1.203, z - d],
      ],
      [0x514f53, 0x5c5350, 0x4f4c51, 0x655f59][i % 4],
    );
  }
  for (let z = -47; z <= 50; z += 2.6) {
    box(-3.886, -0.94, z, 0.122, 0.84, 0.127, steel);
    box(-3.886, -0.584, z, 0.16, 0.126, 0.15, cream);
  }
  for (const y of [-0.584, -0.906]) box(-3.886, y, 0, 0.055, 0.048, 101, steel);
  // Overhead supply, feeder lines and insulators
  for (let z = -85; z <= 88; z += 18) {
    const x = -3.74;
    bar([x, -1.27, z], [x, 6.85, z], 0.143, 0x746e69, 10, 0, 0.091);
    for (const y of [2.4, 4.32, 4.74, 5.36, 5.91, 6.38]) {
      bar([x, y, z], [x, y + 0.082, z], 0.142, iron, 8);
    }
    box(x, 1.52, z, 0.255, 0.69, 0.263, 0xd3a65c);
    box(x, 1.49, z, 0.264, 0.217, 0.271, dark);
    bar([x, 5.38, z], [-1.42, 5.38, z], 0.036, iron);
    bar([x, 6.41, z], [-1.55, 5.38, z], 0.026, iron);
    bar([x, 4.28, z], [-1.68, 5.23, z], 0.027, iron);
    bar([x, 4.57, z], [-1.67, 4.57, z], 0.026, iron);
    // Small transformer bank, service lines and porcelain insulators.
    if (z === -13 || z === 5 || z === 23) {
      const offset = x - 0.593;
      box(offset, 4.163, z, 1.161, 0.099, 0.875, iron, 0, 6);
      for (const k of [-1, 1]) {
        const v = z + k * 0.246;
        bar([offset, 4.17, v], [offset, 5.123, v], 0.199, 0x596068, 12);
        for (const y of [4.191, 4.306, 4.961, 5.101])
          bar([offset, y, v], [offset, y + 0.047, v], 0.225, 0x434949, 12);
        bar([offset, 5.13, v], [offset, 5.312, v], 0.042, steel, 6);
        b.cable([offset, 5.252, v], [x - 0.5, 6.293, z], 0.016, 0.26);
      }
      box(x - 0.167, 3.636, z, 0.407, 0.52, 0.352, 0x777366, 0, 6);
      b.cable([offset, 4.171, z], [x - 0.247, 3.601, z], 0.014, 0.462);
    }
    if (z <= 5)
      for (const y of [2.223, 2.473, 2.721]) {
        bar([x - 0.467, y, z], [x, y, z], 0.026, iron, 4);
        if (z < 5) b.cable([x - 0.437, y, z], [x - 0.437, y, z + 18], 0.015, 0.312, 0x35312f);
      }
    const armX = x - 0.51;
    box(x, 6.08, z, 1.54, 0.086, 0.091, iron);
    for (const sx of [armX, x + 0.48, -1.67]) {
      const sy = sx === -1.67 ? 5.38 : 6.11;
      for (let j = 0; j < 3; j++) bar([sx, sy + j * 0.074, z], [sx, sy + j * 0.074 + 0.045, z], 0.086, 0x90b4b1);
      if (z < 85) b.cable([sx, sy + 0.2, z], [sx, sy + 0.2, z + 18], 0.016, sx === -1.67 ? 0.51 : 0.82);
    }
    for (let i = 0; i < 18; i += 3) {
      const y = 5.58 - 0.51 * 4 * (i / 18) * (1 - i / 18);
      bar([-1.67, 4.57, z + i], [-1.67, y, z + i], 0.009, iron, 3);
    }
  }
  box(-1.67, 4.57, 0, 0.029, 0.029, 260, 0x352c2e);
  // Railings at both ends and along the town side
  // Keep the entire walking line open between the blue-green jambs.
  let start = -35.5;
  for (const end of [exits[1] - 0.78, exits[0] - 0.78, 28.89]) {
    const n = Math.ceil((end - start) / 0.15);
    for (let i = 0; i <= n; i++) {
      const heavy = i % 10 === 0 || i === n;
      box(
        5.19,
        0.645,
        start + ((end - start) * i) / n,
        heavy ? 0.075 : 0.021,
        heavy ? 1.29 : 1.11,
        heavy ? 0.087 : 0.021,
        heavy ? steel : iron,
      );
    }
    for (const y of [0.12, 1.23]) box(5.19, y, (end + start) / 2, 0.069, 0.061, end - start, iron);
    start = end + 1.56;
  }
  for (const z of exits) passage(b, z);
  for (let z of [-35.58, 28.85]) {
    for (let x = 0.15; x < 5.29; x += 0.19) box(x, 0.62, z, 0.039, 1.24, 0.045, iron);
    for (let y of [0.17, 1.23]) box(2.57, y, z, 5.27, 0.086, 0.081, steel);
    box(2.63, 0.756, z, 5.3, 0.16, 0.082, 0xe59124);
    for (let x = 0.15; x <= 5.2; x += 0.44) box(x, 0.756, z, 0.204, 0.163, 0.09, dark);
  }

  // Open steel structure. Individual folded roof ribs catch the sunset.
  box(3.08, 4.198, -1, 4.78, 0.122, 52, 0x63707b, 0, 6);
  for (let i = 0; i < 28; i++) box(0.74 + i * 0.172, 4.127, -1, 0.085, 0.075, 51.96, 0x94a2a3, 0, 6);
  for (const x of [0.704, 1.46, 3.55, 5.46]) {
    box(x, 4.046, -1, 0.103, 0.293, 52, iron);
    box(x, 3.908, -1, 0.204, 0.035, 52, steel);
    box(x, 4.225, -1, 0.21, 0.062, 52, steel);
  }
  box(0.694, 4.03, -1, 0.105, 0.206, 52, 0xb2b4a9);
  box(0.657, 4.16, -1, 0.046, 0.054, 52, jade);
  for (let x of [3.11, 3.21, 4.15, 4.28, 4.72]) box(x, 3.94, -1, 0.047, 0.044, 51.95, dark);
  for (const x of [1.97, 4.087]) {
    for (const k of [-1, 1]) box(x + k * 0.169, 3.753, -1, 0.026, 0.095, 51.25, iron, 0, 6);
    for (let z = -26.5; z < 24.5; z += 0.251) box(x, 3.709, z, 0.374, 0.024, 0.038, steel, 0, 6);
    for (const dx of [-0.109, 0.011, 0.078]) box(x + dx, 3.754, -1, 0.042, 0.049, 51.6, 0x323532);
  }
  for (const z of posts) {
    // Flanged columns, bolts and diagonal struts
    box(3.565, 0.17, z, 0.53, 0.34, 0.56, 0x847d73, 0, 1);
    box(3.565, 0.373, z, 0.434, 0.084, 0.44, iron);
    box(3.565, 2.121, z, 0.238, 3.392, 0.239, 0xa3afaf, 0, 6);
    for (const x of [3.435, 3.696]) {
      box(x, 2.103, z, 0.034, 3.436, 0.346, 0xc7ccbf);
      box(x, 0.83, z, 0.044, 0.88, 0.356, jade);
      box(x, 1.331, z, 0.049, 0.043, 0.363, jade);
    }
    for (const k of [-1, 1]) {
      for (const x of [3.4, 3.73]) box(x, 0.43, z + 0.168 * k, 0.048, 0.053, 0.044, steel);
      bar([3.56, 2.825, z], [3.56, 3.876, z + k * 1.35], 0.068, steel, 4);

      box(3.564, 1.901, z + k * 0.165, 0.309, 1.446, 0.041, iron, 0, 6);
      b.sign('column', 3.564, 1.901, z + k * 0.189, 0.284, 1.388, k === 1 ? 0 : pi, 0.305);
      b.sign('hazard', 3.564, 2.668, z + k * 0.19, 0.316, 0.065, k === 1 ? 0 : pi, 0.12);
      for (const u of [3.44, 3.682])
        for (const y of [1.223, 2.56]) box(u, y, z + k * 0.193, 0.014, 0.014, 0.018, steel);
      box(3.389, 1.632, z + k * 0.152, 0.047, 3.22, 0.043, 0x6a6e68, 0, 6);
      for (const y of [0.67, 1.51, 2.59]) box(3.389, y, z + k * 0.152, 0.067, 0.041, 0.06, iron);
      if (k === 1 && (z === 5 || z === -13 || z === 17)) {
        box(3.353, 1.47, z, 0.122, 0.436, 0.243, 0xe9a530, 0, 6);
        box(3.298, 1.47, z, 0.044, 0.369, 0.204, 0xd6c6a9);
        bar([3.282, 1.47, z], [3.247, 1.47, z], 0.085, iron, 14);
        bar([3.249, 1.47, z], [3.219, 1.47, z], 0.058, 0xc6331c, 14);
        b.sign('stop', 3.263, 1.592, z, 0.188, 0.045, -pi / 2, 0.31);
      }
    }
    bar([3.56, 2.76, z], [1.33, 3.871, z], 0.082, steel, 4);
    bar([3.56, 2.76, z], [5.16, 3.871, z], 0.082, steel, 4);
    box(3.105, 3.889, z, 4.723, 0.234, 0.086, iron);
    for (const y of [3.773, 3.993]) box(3.106, y, z, 4.717, 0.044, 0.236, steel);
    for (const x of [1.32, 2.56, 4.7]) {
      box(x, 3.816, z + 3, 0.17, 0.091, 2.6, iron);
      for (const offset of [-0.044, 0.044]) box(x + offset, 3.747, z + 3, 0.058, 0.056, 2.388, 0xfff8d3, 1.42);
    }
    b.cable([3.92, 3.87, z], [3.92, 3.87, z + 6], 0.021, 0.39, 0x292833);
  }

  function hanging(name, x, y, z, w, h, light = 1) {
    for (const k of [-1, 1]) {
      const px = x + k * w * 0.37;
      box(px, (y + 4.03) / 2, z, 0.046, 4.03 - y, 0.052, iron);
      box(px, 3.92, z, 0.157, 0.081, 0.144, dark);
    }
    box(x, y, z, w + 0.105, h + 0.101, 0.165, 0x263244, 0, 6);
    for (const k of [-1, 1]) {
      box(x, y, z + k * 0.079, w + 0.05, h + 0.05, 0.047, 0x647177);
      b.sign(name, x, y, z + k * 0.105, w, h, k === 1 ? 0 : pi, light);
    }
  }
  for (const z of [2.32, -21.6, 20.36]) hanging('station', 2.63, 3.068, z, 2.184, 0.82, 1.01);
  for (const z of [-9.68, 13.8]) hanging('platform', 1.915, 3.054, z, 2.147, 0.559);
  for (const z of [-4.33, 9.73]) hanging('exit', 2.174, 3.083, z, 1.5, 0.34);
  hanging('timetable', 2.176, 2.978, -15.58, 2.33, 0.858, 1.06);
  hanging('clock', 3.263, 2.953, -4.33, 0.614, 0.482, 0.843);
  hanging('clock', 1.117, 2.893, 16.583, 0.723, 0.565, 0.928);

  for (const z of benches) {
    for (let i = 0; i < 6; i++)
      box(3.047 + i * 0.121, 0.455, z, 0.112, 0.061, 2.78, 0xb25927 + i * 0x050502, 0, 4);
    for (let i = 0; i < 5; i++) box(3.707 + 0.023 * i, 0.57 + 0.111 * i, z, 0.062, 0.1, 2.78, 0xc77137, 0, 4);
    for (const offset of [-1.25, 0, 1.25]) {
      const q = z + offset;
      box(3.404, 0.371, q, 0.753, 0.095, 0.086, iron);
      box(3.574, 0.626, q, 0.08, 0.053, 0.343, iron);
      bar([3.753, 0.446, q], [3.87, 1.077, q], 0.04, iron, 5);
      bar([3.117, 0.052, q], [3.223, 0.392, q], 0.048, iron, 5);
      bar([3.699, 0.052, q], [3.61, 0.392, q], 0.048, iron, 5);
      box(3.416, 0.05, q, 0.72, 0.081, 0.138, iron);
      bar([3.12, 0.364, q], [3.12, 0.687, q], 0.032, iron);
      bar([3.12, 0.687, q], [3.775, 0.687, q], 0.032, iron);
    }
  }

  for (const z of machines) {
    // Recycling bin with two stainless openings and advertising frames.
    const recycling = z + 1.411;
    box(4.022, 0.558, recycling, 0.748, 1.111, 0.53, iron, 0, 6);
    box(4.017, 1.143, recycling, 0.776, 0.079, 0.557, 0xb7b5a7, 0, 14);
    box(4.016, 0.944, recycling, 0.77, 0.396, 0.566, 0xc4bda9, 0, 6);
    for (const sign of [-1, 1]) {
      const u = 4.021 + sign * 0.17;
      bar([u, 0.952, recycling + 0.27], [u, 0.952, recycling + 0.294], 0.128, steel, 20);
      bar([u, 0.952, recycling + 0.294], [u, 0.952, recycling + 0.307], 0.105, dark, 20);
      box(4.02, 0.424, recycling + sign * 0.268, 0.683, 0.53, 0.024, 0x50595a, 0, 6);
    }
    b.sign('recycle', 4.02, 0.483, recycling + 0.283, 0.306, 0.299, 0, 0.235);
    b.sign('recycle', 3.644, 0.564, recycling, 0.304, 0.3, -pi / 2, 0.2);
    box(4.022, 0.061, recycling, 0.79, 0.087, 0.559, steel, 0, 6);
    for (const k of [-1, 1]) {
      const x = 4.05,
        v = z + k * 0.548;
      const col = k === 1 ? 0xdb3122 : 0xe6e5dd;
      box(x, 0.064, v, 0.83, 0.116, 0.92, iron);
      box(4.106, 1.021, v, 0.745, 1.815, 1.056, col, 0, 13);
      box(3.663, 0.462, v, 0.163, 0.69, 1.049, col, 0, 13);
      box(3.648, 1.877, v, 0.251, 0.105, 1.051, col, 0, 13);
      for (const d of [-0.499, 0.499]) box(3.667, 1.331, v + d, 0.219, 1.004, 0.058, col, 0, 13);
      displayCase(b, v, k === 1);
      if (panes)
        for (let i = 0; i < 4; i++) {
          const y = 0.876 + i * 0.252;
          panes.face(
            [
              [3.532, y, v - 0.456],
              [3.532, y, v + 0.456],
              [3.532, y + 0.183, v + 0.456],
              [3.532, y + 0.183, v - 0.456],
            ],
            0xffffff,
            0,
            18,
          );
        }
      for (const o of [-0.401, 0.401]) box(x + o, 1.004, v + k * 0.526, 0.021, 1.71, 0.031, 0x827668, 0, 6);
      for (const y of [0.163, 1.862]) box(x, y, v + k * 0.526, 0.804, 0.023, 0.042, 0x797064, 0, 6);
      b.sign(k === 1 ? 'soda' : 'beach', x, 0.995, v + k * 0.53, 0.771, 1.711, k === 1 ? 0 : pi, 0.27);
      box(3.58, 0.351, v, 0.055, 0.213, 0.711, 0x3e3336);
      box(3.549, 0.348, v, 0.011, 0.147, 0.647, 0x181b24);
      box(3.57, 0.647, v + 0.286, 0.055, 0.285, 0.246, iron);

      for (let i = 0; i < 4; i++) box(3.566, 0.535 + i * 0.037, v - 0.19, 0.041, 0.013, 0.435, 0x502f3a);
      glow(3.49, 1.33, v, 1.9, [0.51, 0.76, 1], 0.13);
    }
  }
  // Ticket windows, sliding doors and travel posters
  for (const z of kiosks) {
    box(5.1, 1.62, z, 1.763, 3.24, 7.27, 0xd8c6a9);
    box(5.1, 3.263, z, 2.05, 0.17, 7.48, iron);
    box(4.21, 0.214, z, 0.122, 0.42, 7.25, jade);
    for (const k of [-1, 1]) {
      box(4.189, 1.626, z + k * 1.86, 0.084, 1.47, 2.25, iron);
      box(4.142, 1.63, z + k * 1.86, 0.024, 1.33, 2.14, 0x67939a, 0.24, 5);
      for (const offset of [-0.557, 0.557]) box(4.119, 1.62, z + k * 1.86 + offset, 0.06, 1.41, 0.039, steel);
      box(4.067, 0.911, z + k * 1.86, 0.256, 0.066, 2.39, steel);
      box(4.154, 1.25, z + k * 0.34, 0.13, 2.53, 0.673, iron);
      box(4.082, 1.374, z + k * 0.34, 0.017, 1.918, 0.578, 0x456071, 0.27, 5);
      box(4.057, 1.187, z + k * 0.159, 0.054, 0.4, 0.037, cream);
    }
    for (const k of [-1, 1]) {
      const q = z + k * 3.635;
      box(5.076, 1.883, q + k * 0.041, 1.257, 1.774, 0.082, iron);
      b.sign(k === 1 ? 'festival' : 'beach', 5.074, 1.886, q + k * 0.092, 0.933, 1.699, k === 1 ? 0 : pi, 0.44);
      box(5.122, 2.824, q + k * 0.176, 1.479, 0.061, 0.434, steel, 0, 6);
      box(5.073, 2.791, q + k * 0.327, 1.248, 0.021, 0.063, 0xffedb5, 1.037);
      bar([4.371, 0.053, q + k * 0.126], [4.371, 3.28, q + k * 0.126], 0.051, 0x686457, 8);
      for (const y of [0.108, 1.641, 3.088])
        bar([4.371, y, q + k * 0.126], [4.371, y + 0.064, q + k * 0.126], 0.073, steel, 8);
    }
    b.sign('map', 4.108, 1.621, z - 1.86, 1.88, 1.031, -pi / 2, 0.72);
    b.sign('festival', 4.106, 1.62, z + 1.489, 0.615, 1.145, -pi / 2, 0.41);
    b.sign('beach', 4.106, 1.62, z + 2.231, 0.615, 1.145, -pi / 2, 0.41);
    b.sign('exit', 4.188, 2.864, z, 1.42, 0.313, -pi / 2, 0.93);
  }
}

// Two return corridors turn behind a tiled wall. A pedestrian can leave
// the visible world without ever disappearing in the mouth of an exit.
function passage(b, z) {
  const box = b.box.bind(b),
    bar = b.rod.bind(b),
    sign = Math.sign(z);
  const facing = z + sign * 1.35;
  box(6.39, -0.616, z, 2.41, 1.23, 1.76, 0x959797, 0, 1);
  box(6.81, -0.616, facing, 1.61, 1.23, 3.98, 0x837f7b, 0, 1);
  box(6.31, 2.937, z, 2.583, 0.133, 1.829, iron);
  box(6.81, 2.931, facing, 1.69, 0.13, 4.012, iron);
  box(6.81, 1.459, z + sign * 3.35, 1.65, 2.96, 0.14, 0x707472);
  box(7.548, 1.445, z + sign * 1.26, 0.136, 2.888, 4.203, 0xadb4ae, 0, 1);
  box(6.037, 1.445, z + sign * 2.08, 0.121, 2.89, 2.603, 0xd1c9b0);
  for (const s of [-1, 1]) {
    const q = z + s * 0.824,
      w = s === sign ? 0.93 : 2.41;
    box(5.19 + w / 2, 1.451, q, w, 2.9, 0.095, 0xdfd7bf, 0, 1);
    box(5.19 + w / 2, 0.424, q - 0.036 * s, w, 0.84, 0.062, jade);
    box(5.19 + w / 2, 1.269, q - 0.039 * s, w, 0.076, 0.053, jade);
    box(5.14, 1.31, q, 0.153, 2.618, 0.155, iron, 0, 6);
    box(5.034, 0.444, q, 0.073, 0.883, 0.178, jade);
    bar([5.071, 0.91, q - 0.15 * s], [5.16 + w, 0.91, q - 0.15 * s], 0.027, 0xb4adaa, 9);
    for (const x of [5.26, 5.08 + w]) bar([x, 0.91, q - 0.15 * s], [x, 0.83, q], 0.016, steel, 6);
    for (const x of [5.26, 5.62, 5.98]) box(x, 1.678, q - s * 0.05, 0.013, 2.329, 0.018, steel);
    box(5.97, 2.843, z + s * 0.313, 1.28, 0.074, 0.081, 0xffefd0, 1.32);
    for (let i = 0; i < 5; i++) box(6.405 + i * 0.192, 0.008, z + s * 0.462, 0.046, 0.014, 0.078, 0xe6b941);
  }
  box(7.456, 0.52, facing, 0.071, 1.036, 3.871, jade);
  box(7.408, 1.66, z, 0.073, 1.057, 1.343, iron);
  b.sign('map', 7.358, 1.642, z, 1.255, 0.704, -pi / 2, 0.494);
  box(5.056, 2.673, z, 0.227, 0.492, 1.791, 0x212933);
  b.sign('exit', 4.936, 2.67, z, 1.621, 0.354, -pi / 2, 1.08);
  for (const x of [5.088, 5.31]) box(x, 0.009, z, 0.174, 0.017, 1.391, 0xe4b745);
  for (let i = -6; i <= 6; i++) box(5.106, 0.02, z + i * 0.097, 0.299, 0.009, 0.012, 0xaf8438);
}

function edgeGates(b, sliding) {
  const box = b.box.bind(b);
  const shell = 0xd7d1b8,
    frame = 0x5a5b56,
    paint = 0x1b7264;
  function upright(z, w = 0.09) {
    box(0.145, 0.535, z, 0.113, 1.055, w, frame, 0, 6);
    box(0.145, 0.061, z, 0.236, 0.123, w + 0.139, iron, 0, 6);
    box(0.145, 0.139, z, 0.159, 0.059, w + 0.074, steel, 0, 6);
    for (const k of [-1, 1]) box(0.232, 0.129, z + k * 0.067, 0.034, 0.036, 0.034, steel);
  }
  function casing(z, width, linked = false) {
    box(0.14, 0.531, z, 0.243, 1.033, width, iron, 0, 6);
    box(0.145, 0.563, z, 0.258, 0.921, width - 0.044, shell, 0, 6);
    box(0.146, 1.054, z, 0.278, 0.047, width + 0.014, 0xc0c0b5, 0, 14);
    box(0.147, 0.932, z, 0.267, 0.099, width - 0.039, paint, 0, 13);
    box(0.149, 0.857, z, 0.266, 0.022, width - 0.039, 0xde8b43, 0, 13);
    for (const k of [-1, 1]) {
      const q = z + k * width * 0.386;
      box(0.279, 0.483, q, 0.021, 0.675, width * 0.201, 0x535751, 0, 6);
      box(0.287, 0.484, q, 0.012, 0.654, width * 0.182, 0xadaea0, 0, 6);
      for (let j = 0; j < 7; j++) box(0.294, 0.244 + j * 0.023, q, 0.008, 0.009, width * 0.131, frame);
      box(0.301, 0.643, q, 0.015, 0.083, 0.016, iron);
      box(0.282, 1.008, q, 0.012, 0.031, 0.089, 0xa5ffdf, 1.18, linked ? 22 : 0);
      for (const y of [0.152, 0.813]) box(0.299, y, z + k * width * 0.217, 0.016, 0.016, 0.017, steel);
    }
    b.sign('doorAlert', 0.292, 0.711, z, 0.394, 0.097, pi / 2, 0.055);
    box(0.279, 0.381, z, 0.017, 0.399, width * 0.421, 0x74746b, 0, 6);
    box(0.287, 0.381, z, 0.008, 0.38, width * 0.4, shell, 0, 6);
    b.sign('noSmoking', 0.297, 0.39, z, 0.097, 0.139, pi / 2, 0.02);
  }
  function openwork(a, d) {
    const len = d - a,
      mid = (a + d) * 0.5;
    if (len < 0.1) return;
    const sections = Math.max(1, Math.ceil(len / 2.29));
    for (let i = 0; i < sections; i++) upright(a + (len * i) / sections);
    upright(d);
    for (const y of [0.212, 0.932]) box(0.14, y, mid, 0.076, 0.064, len, steel, 0, 6);
    for (let z = a + 0.105; z < d; z += 0.128) box(0.141, 0.56, z, 0.026, 0.713, 0.025, 0x8c928e, 0, 6);
    box(0.143, 0.967, mid, 0.109, 0.133, len, 0xaaa998, 0, 6);
    box(0.148, 0.967, mid, 0.11, 0.058, len, paint, 0, 13);
    box(0.143, 1.049, mid, 0.158, 0.057, len + 0.021, 0xdacfb3, 0, 14);
    box(0.143, 1.079, mid, 0.115, 0.008, len, 0xf2eee6, 0, 14);
  }
  // Light through the bars sweeps across the platform as the carriage leaves.
  const sorted = [...stops].reverse();
  let end = -35.6;
  for (const z of sorted) {
    openwork(end, z - 1.929);
    for (const k of [-1, 1]) {
      casing(z + k * 1.393, 1.07, true);
      const leaf = sliding?.[k === 1 ? 1 : 0] || b;
      leaf.box(0.131, 0.846, z + k * 0.435, 0.086, 0.139, 0.862, steel, 0, 6);
      leaf.box(0.132, 0.847, z + k * 0.435, 0.087, 0.078, 0.856, paint, 0, 13);
      leaf.box(0.129, 0.481, z + k * 0.027, 0.082, 0.863, 0.041, iron);
      leaf.box(0.126, 0.126, z + k * 0.435, 0.077, 0.084, 0.861, steel, 0, 6);
      for (let i = 1; i < 8; i++) leaf.box(0.133, 0.479, z + k * i * 0.111, 0.026, 0.637, 0.018, steel, 0, 6);
    }
    end = z + 1.93;
  }
  openwork(end, 1.487);
  for (const z of [2.021, 8.35, 14.68, 21.01, 27.34]) {
    casing(z, 1.044);
    openwork(z + 0.541, Math.min(z + 5.798, 28.814));
  }
}

// Merchandise sits behind a recessed pane. The backs of the cans are
// hidden by the rack so only the visible arcs need curved labels.
function displayCase(b, v, variant) {
  const box = b.box.bind(b);
  const front = (key, x, y, z, w, h, light = 0.8) => b.sign(key, x, y, z, w, h, -pi / 2, light);
  const iron = 0x192331,
    chrome = 0xb0b8b7;
  box(3.692, 1.346, v, 0.024, 1.021, 0.949, 0x72828c, 0.6, 6);
  for (const k of [-1, 1]) box(3.625, 1.348, v + k * 0.457, 0.134, 1.014, 0.018, 0x91a3a8, 0.7, 6);
  const caps = [0xefe9e1, 0x2353ae, 0xefecde, 0x599552, 0xd73121, 0xcca47d, 0x115eaa, 0xfffcf3];
  const order = [
    0, 0, 6, 1, 1, 2, 4, 7, 7, 10, 3, 3, 11, 5, 6, 0, 4, 1, 2, 1, 8, 8, 9, 10, 10, 7, 9, 8, 6, 1, 11, 5, 3, 5, 8,
    9, 8, 9, 11, 11,
  ];
  for (let row = 0; row < 4; row++) {
    const y = 1.628 - row * 0.252;
    box(3.642, y + 0.105, v, 0.058, 0.191, 0.916, 0xc0e4f1, 1.28);
    box(3.592, y + 0.007, v, 0.121, 0.023, 0.898, 0x90adbb, 0.83, 6);
    box(3.545, y + 0.012, v, 0.038, 0.023, 0.927, 0x192731, 0.4, 6);
    box(3.594, y - 0.019, v, 0.137, 0.037, 0.923, iron, 0, 6);
    box(3.583, y + 0.202, v, 0.033, 0.011, 0.907, 0xf5ffff, 1.48);
    for (let i = 0; i < 10; i++) {
      const n = order[row * 10 + (variant ? i : 9 - i)];
      const bottle = n < 8;
      const z = v + (i - 4.5) * 0.088,
        r = bottle ? 0.031 : 0.034;
      const a = y + 0.021,
        h = bottle ? 0.126 : n === 8 ? 0.086 : 0.114;
      const at = (u, level, radius = r) => {
        const angle = (u - 0.5) * Math.PI * 1.08;
        return [3.594 - radius * Math.cos(angle), level, z + radius * Math.sin(angle)];
      };
      const count = 8;
      const y0 = 886 + Math.floor(n / 4) * 240,
        x0 = (n % 4) * 198;
      for (let j = 0; j < count; j++) {
        const l = j / count,
          t = (j + 1) / count;
        const arc = (f, level, rad) => at(f, level, rad);
        const tone = (f) => 0.54 + 0.39 * Math.sin(f * pi) + 0.14 * Math.exp(-((f - 0.25) ** 2) * 50);
        b.face(
          [at(l, a), at(t, a), at(t, a + h), at(l, a + h)],
          0xffffff,
          1.022,
          17,
          [x0 + l * 192 + 1, y0 + 1, 192 / count + 4, 238],
          [tone(l) * 0.84, tone(t) * 0.84, tone(t), tone(l)],
        );
        if (bottle)
          b.face(
            [at(l, a + h), at(t, a + h), arc(t, a + h + 0.026, 0.015), arc(l, a + h + 0.026, 0.015)],
            0xcfd8d7,
            0.6,
            14,
          );
      }
      const top = a + h + (bottle ? 0.026 : 0);
      b.rod(
        [3.594, top, z],
        [3.594, top + (bottle ? 0.016 : 0.006), z],
        bottle ? 0.017 : r,
        bottle ? caps[n] : chrome,
        8,
        0.515,
      );
      front([132 * ((n + 2) % 6), 1606 + (row === 3 ? 72 : 0), 132, 72], 3.524, y + 0.011, z, 0.067, 0.031, 1.01);
      box(3.525, y - 0.025, z, 0.011, 0.019, 0.057, 0x687987, 0, 14);
      box(3.516, y - 0.025, z, 0.009, 0.014, 0.049, iron, 0, 6);
      box(3.51, y - 0.025, z, 0.004, 0.006, 0.034, i === 4 && row === 1 ? 0xf96232 : 0x87ffd4, 1.061);
    }
  }
  for (const k of [-1, 1]) {
    box(3.549, 1.349, v + k * 0.474, 0.067, 1.106, 0.037, chrome, 0, 14);
    box(3.558, 0.426, v + k * 0.472, 0.053, 0.507, 0.035, steel, 0, 6);
  }
  for (let i = 0; i < 5; i++) box(3.55, 0.826 + i * 0.252, v, 0.056, 0.016, 0.929, chrome, 0, 6);
  front('sale', 3.529, 0.731, v + 0.26, 0.217, 0.07, 1.096);
  front('change', 3.527, 0.504, v + 0.287, 0.139, 0.035, 0.23);
  front('collect', 3.539, 0.352, v, 0.129, 0.054, 0.21);
  const disk = (z, y, r, x, col, depth = 0.015) => b.rod([x, y, z], [x - depth, y, z], r, col, 12);
  for (const [z, y, r] of [
    [v + 0.323, 0.615, 0.046],
    [v + 0.201, 0.614, 0.036],
  ]) {
    disk(z, y, r + 0.008, 3.546, chrome);
    disk(z, y, r, 3.531, iron);
    disk(z, y, r - 0.007, 3.518, 0xb1a99d);
  }
  box(3.499, 0.615, v + 0.323, 0.012, 0.057, 0.007, 0x10191f);
  box(3.489, 0.598, v + 0.205, 0.028, 0.021, 0.081, 0xf69a21, 0, 13, -0.09);
  for (const k of [-1, 1]) {
    box(3.546, 0.348, v + k * 0.338, 0.019, 0.17, 0.011, chrome, 0, 14);
    for (const y of [0.137, 1.87]) disk(v + k * 0.397, y, 0.008, 3.605, chrome);
  }
  // Coin return, cash reader and contactless target.
  box(3.554, 0.627, v + 0.028, 0.056, 0.166, 0.146, iron, 0, 6);
  disk(v + 0.029, 0.63, 0.055, 3.525, 0x1e8b89);
  disk(v + 0.029, 0.63, 0.047, 3.512, 0x29383f);
  disk(v + 0.029, 0.63, 0.022, 3.498, 0x96b4a1);
  box(3.558, 0.704, v - 0.193, 0.047, 0.049, 0.254, chrome, 0, 6);
  box(3.529, 0.711, v - 0.193, 0.017, 0.024, 0.232, iron, 0, 6);
  box(3.519, 0.711, v - 0.193, 0.007, 0.006, 0.181, 0x96efbf, 1.07);
}

// A folded umbrella propped against the station-name column.
function umbrella(b, x, z) {
  const pos = (h, dx = 0, dz = 0) => [x + 0.2 * h + dx, h, z - 0.17 * h + dz];
  const stick = (a, d, r, c, n = 8) => b.rod(pos(...a), pos(...d), r, c, n);
  stick([0.002], [0.11], 0.007, iron);
  stick([0.002], [0.027], 0.009, 0x151f26);
  stick([0.062], [0.923], 0.008, 0xbdb5a8);
  stick([0.065], [0.107], 0.017, 0x60443c);
  const folds = 32;
  let previous;
  for (const [h, r] of [
    [0.088, 0.019],
    [0.167, 0.031],
    [0.278, 0.036],
    [0.491, 0.041],
    [0.61, 0.03],
    [0.66, 0.042],
    [0.781, 0.061],
  ]) {
    const edge = Array.from({ length: folds }, (_, j) => {
      const a = (j * 2 * pi) / folds + h * 1.72;
      const width = r * (1 + 0.18 * Math.sin(a * 7) + [0.23, -0.131, 0.114, -0.194][j % 4]);
      return pos(h + (h > 0.7 ? 0.021 * Math.sin(a * 8) : 0), width * Math.sin(a), width * Math.cos(a));
    });
    if (previous)
      for (let i = 0; i < folds; i++) {
        const j = (i + 1) % folds;
        b.face([previous[i], previous[j], edge[j], edge[i]], i % 4 === 0 ? 0x263e60 : 0x172b47, 0, 19);
        if (i % 4 === 0) b.rod(previous[i], edge[i], 0.00153, 0x778698, 3);
      }
    previous = edge;
  }
  b.face(previous, 0x1b2b48);
  stick([0.587], [0.627], 0.043, 0x131e30, 16);
  stick([0.598, 0, 0.042], [0.61, 0, 0.042], 0.006, 0xc58b4f);
  stick([0.776], [0.808], 0.02, 0xc6a873);
  stick([0.808], [0.893], 0.018, 0x985e32, 12);
  for (let i = 0; i < 20; i++) {
    const point = (t) => [0.893 + 0.061 * Math.sin(t), 0.063 * (Math.cos(t) - 1), 0];
    stick(point((i * pi) / 20), point(((i + 1) * pi) / 20), 0.018, 0xa56030);
  }
  stick([0.893, -0.126], [0.864, -0.126], 0.018, 0xa56030);
  stick([0.864, -0.126], [0.858, -0.126], 0.018, 0x584535);
}

// A canvas tote with slouching seams and a folded railway map on the bench.
function luggage(b) {
  const x = 3.411,
    z = 7.453,
    y = 0.488;
  const canvas = 0xe6d4ad,
    leather = 0x734227;
  const ring = (level, sx, sz) => {
    const row = [];
    for (let i = 0; i < 32; i++) {
      const a = (i * pi) / 16;
      const offset = (val) => Math.sign(val) * Math.abs(val) ** 0.46;
      row.push([
        x + offset(Math.cos(a)) * sx + 0.008 * Math.sin(a * 7 + level * 14),
        y + level - 0.016 * level * Math.cos(4 * a) - level * 0.067 * Math.sin(2 * a),
        z + sz * offset(Math.sin(a)) + 0.011 * Math.sin(level * 10 + a * 5),
      ]);
    }
    return row;
  };
  let base = ring(0.004, 0.086, 0.173);
  for (const [h, sx, sz] of [
    [0.064, 0.095, 0.183],
    [0.09, 0.098, 0.184],
    [0.212, 0.084, 0.173],
    [0.309, 0.065, 0.199],
    [0.327, 0.066, 0.199],
  ]) {
    const next = ring(h, sx, sz);
    for (let i = 0; i < 32; i++) {
      const j = (i + 1) % 32;
      b.face([base[j], base[i], next[i], next[j]], h < 0.08 ? 0x175956 : h > 0.32 ? 0xb7a984 : canvas, 0, 19);
    }
    base = next;
  }
  b.face(ring(0.301, 0.056, 0.186), 0x433425);
  for (const side of [-1, 1]) {
    const handle = (t) => [
      x + side * (0.067 - 0.018 * Math.sin(t)),
      y + 0.297 + 0.189 * Math.sin(t),
      z + 0.083 * Math.cos(t),
    ];
    for (let i = 0; i < 18; i++) b.rod(handle((pi * i) / 18), handle((pi * (i + 1)) / 18), 0.011, leather, 6);
    for (const k of [-1, 1]) {
      const zz = z + 0.083 * k;
      b.box(x + side * 0.079, y + 0.261, zz, 0.016, 0.093, 0.027, leather);
      b.rod([x + side * 0.083, y + 0.241, zz], [x + side * 0.092, y + 0.241, zz], 0.005, 0xb3843c, 8);
    }
  }
  b.box(x - 0.103, y + 0.147, z, 0.012, 0.084, 0.106, 0x245952);
  b.sign('train', x - 0.111, y + 0.148, z, 0.099, 0.022, -pi / 2, 0.27);
  const p = (u, v, h) => [x - 0.098 + u * 0.285 - v * 0.045, y + 0.006 + h, z + 1.013 + v * 0.211 + u * 0.051];
  for (let i = 0; i < 4; i++) {
    const h = i % 2 ? 0.023 : 0,
      t = i / 4,
      q = (i + 1) / 4;
    b.face([p(t, 0, h), p(t, 1, h), p(q, 1, 0.023 - h), p(q, 0, 0.023 - h)], 0xf3ebdb, 0.19, 0, [
      1258,
      1610 + (3 - i) * 107,
      790,
      111,
    ]);
  }
}

function platformDetails(b) {
  const rand = random(4782);
  const box = b.box.bind(b);
  umbrella(b, 3.319, 5.361);
  luggage(b);
  // Narrow continuous drain interrupted by wider access covers.
  box(1.206, 0.001, -3.4, 0.079, 0.006, 64.77, 0x62645c, 0, 21);
  for (const x of [1.166, 1.246]) box(x, 0.003, -3.4, 0.009, 0.006, 64.77, steel, 0, 14);
  for (let z = -34; z < 28; z += 3.48) box(1.205, 0.005, z, 0.092, 0.008, 0.031, 0x838071, 0, 6);
  for (const z of [-29.1, -13.1, -1.23, 5.12, 16.91, 23.21]) {
    box(2.789, 0.001, z, 0.313, 0.006, 0.484, 0x534c40, 0, 6);
    box(2.789, 0.005, z, 0.298, 0.004, 0.463, 0x74736d, 0, 6);
    for (const k of [-1, 1])
      for (const s of [-1, 1])
        b.rod(
          [2.789 + k * 0.126, 0.006, z + s * 0.209],
          [2.789 + k * 0.126, 0.009, z + s * 0.209],
          0.011,
          iron,
          6,
        );
    for (let i = -6; i <= 6; i++) {
      box(2.789, 0.008, z + i * 0.028, 0.219, 0.003, 0.014, 0x1c2325);
      box(2.789, 0.009, z + i * 0.028 + 0.007, 0.221, 0.002, 0.003, 0xa99e85, 0, 14);
    }
    box(2.789, 0.012, z, 0.016, 0.006, 0.421, 0x928e7d, 0, 6);
  }
  // Collected leaves have a curled spine rather than a flat decal.
  for (let i = 0; i < 101; i++) {
    const z = rand() * 61 - 34;
    const x = i % 3 === 0 ? 1.31 + rand() * 0.16 : i % 3 === 1 ? 2.45 + rand() * 1.04 : 0.346 + rand() * 0.106;
    const h = 0.043 * rand() + 0.032,
      a = rand() * 2 * pi;
    const pos = (u, v, t) => [
      x + h * (u * Math.cos(a) + v * Math.sin(a)),
      0.009 + t,
      z + h * (v * Math.cos(a) - u * Math.sin(a)),
    ];
    const c = [0xb98531, 0xb24e19, 0x846529, 0x908343][i % 4];
    for (const k of [-1, 1])
      b.face(
        [pos(-0.51, 0, 0), pos(-0.08, k * 0.25, 0.005), pos(0.52, 0, 0.003), pos(0.06, 0, 0.009)],
        c,
        0,
        0,
        null,
        [0.67, 0.9, 0.72, 1.21],
      );
    b.rod(pos(-0.68, 0, 0.001), pos(0.048, 0, 0.009), 0.00084, 0x76451d, 3);
  }
  // Brackets, drain outlets and the return lip under the roof.
  box(0.663, 4.234, -1, 0.168, 0.184, 52.1, 0x64716e, 0, 6);
  box(0.581, 4.314, -1, 0.034, 0.047, 52.14, 0xb4bfbd, 0, 14);
  for (const z of posts) {
    box(0.641, 4.157, z, 0.18, 0.064, 0.109, iron, 0, 6);
    for (const k of [-1, 1]) {
      box(3.566, 0.076, z + k * 0.26, 0.584, 0.093, 0.081, 0x584c41, 0, 6);
      box(3.565, 0.322, z + k * 0.285, 0.544, 0.041, 0.046, 0x958980, 0, 6);
    }
    for (const x of [3.408, 3.726])
      for (const k of [-1, 1]) {
        const q = z + k * 0.158;
        b.rod([x, 0.403, q], [x, 0.432, q], 0.036, 0x938872, 10);
        b.rod([x, 0.432, q], [x, 0.47, q], 0.022, steel, 6);
        b.rod([x, 0.469, q], [x, 0.492, q], 0.012, iron, 8);
      }
  }
  for (const z of [-19, 5, 17]) {
    const points = [
      [0.659, 4.17, z],
      [0.659, 3.968, z],
      [0.782, 3.91, z],
      [3.3, 3.85, z],
      [3.478, 3.742, z],
      [3.478, 3.622, z],
    ];
    for (let i = 1; i < points.length; i++) b.rod(points[i - 1], points[i], 0.062, 0x697577, 10);
  }
}
