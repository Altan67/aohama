import { Batch, random } from './geometry.js';
import { Group, InstancedMesh, Matrix4 } from './three.js';
import { routeLength } from './walk.js';

const iron = 0x343b42,
  cream = 0xf3e7d2,
  rust = 0xb63d26,
  tau = Math.PI * 2;
const amber = 0xffc073;
const west = -53,
  pier = 5,
  axle = 15.9,
  radius = 15.6;

// The harbour is built in station coordinates. The wheel, its passenger
// cabins and the concrete pier have separate frames of reference.
export function harbour(b, glow = () => {}) {
  const box = b.box.bind(b),
    bar = b.rod.bind(b);
  box(west, -4.41, 12, 17, 0.98, 53, 0x666569, 0, 3);
  box(west, -3.69, 12, 17.33, 0.58, 53, 0xb5aba2, 0, 28);
  for (let z = -14; z < 39; z += 2.6) {
    box(west + 8.68, -4.04, z, 0.36, 1.31, 0.27, iron);
    box(west + 8.28, -2.63, z, 0.074, 1.58, 0.089, iron);
    if (z < 37) box(west + 8.28, -2.03, z + 1.3, 0.058, 0.061, 2.6, cream);
  }
  for (let z = -11; z <= 38; z += 8) {
    box(west + 7, -0.99, z, 0.116, 4.84, 0.12, iron);
    box(west + 7, 1.42, z, 0.66, 0.23, 0.58, iron);
    box(west + 7, 1.2, z, 0.49, 0.28, 0.46, amber, 1.61);
    glow(west + 7.13, 1.119, z, 5.97, [1, 0.565, 0.199], 0.74);
    bar([west + 8.625, -3.96, z], [west + 8.891, -3.96, z], 0.325, 0x26303a, 12);
    box(west + 8.92, -3.914, z, 0.11, 0.286, 0.33, 0x495452);
    for (let k = 0; k < 2; k++) {
      const dz = z + k * 1.251;
      box(west + 6.46, -3.131, dz, 0.839, 0.582, 1.147, 0x695341, 0, 4);
      box(west + 6.49, -2.889, dz, 0.877, 0.052, 1.158, 0x886b4c);
    }
  }
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const z = pier + 8.6 * k;
      bar([west + 5.25 * s, -3.6, z], [west + 2.18 * s, axle, pier], 0.697, cream, 12, 0, 0.442);
      bar([west + 4.4 * s, 2.4, pier + k * 6], [west + 2.23 * s, axle, pier], 0.139, rust, 6);
      box(west + 5.26 * s, -2.9, z, 2.84, 1.57, 2.91, 0x696b6b);
    }
    bar([west + 4.59 * s, 0.74, pier - 6.64], [west + 4.59 * s, 0.74, pier + 6.64], 0.231, cream);
    bar([west + 2.87 * s, axle, pier], [west + 2.99 * s, axle, pier], 1.385, rust, 22, 0.55);
  }
  bar([west - 2.85, axle, pier], [west + 2.85, axle, pier], 1.52, cream, 24);
  // Ferry terminal and a row of covered market stalls on the quay.
  box(west, -3.48, 38, 12, 0.63, 28, 0x726e69);
  box(west, -0.37, 32, 8.35, 6.12, 12, 0xc1b39b);
  box(west, 1.07, 32, 8.51, 1.17, 11.74, 0x213644, 0, 5);
  for (let j = 0; j < 7; j++) box(west + 4.31, 1.04, 26.8 + j * 1.7, 0.124, 0.91, 1.39, amber, 0.86);
  box(west, 2.943, 32, 9.5, 0.57, 13.2, 0x364b55);
  box(west + 4.33, 4.18, 32, 0.14, 2.64, 8.65, iron);
  b.sign('aquarium', west + 4.417, 4.18, 32, 8.52, 2.51, Math.PI / 2, 1.02);
  // Ticket booths, paper lanterns and a shaded queue under the wheel.
  for (let j = 0; j < 3; j++) {
    const z = -11.4 + j * 3.23;
    const c = j === 1 ? 0x236363 : 0xb53921;
    box(west + 5.093, -1.944, z, 2.1, 2.86, 3.073, c);
    box(west + 6.153, -1.729, z, 0.121, 1.073, 2.741, 0xffdb94, 1.149, 29);
    for (const k of [-1, 0, 1]) box(west + 6.224, -1.762, z + k * 0.981, 0.107, 1.223, 0.063, iron);
    box(west + 5.146, -0.416, z, 2.613, 0.221, 3.326, cream);
    box(west + 5.981, -2.283, z, 1.361, 0.115, 3.004, iron);
    b.sign(j === 1 ? 'sale' : 'train', west + 6.182, -0.879, z, 2.361, 0.418, Math.PI * 0.5, 0.937);
  }
  for (const z of [-5, 1.6, 8.2, 14.8]) {
    const x = west + 5.638;
    box(x, -1.042, z, 0.099, 4.677, 0.118, iron);
    b.cable([x, 1.234, z], [x, 1.234, z + 6.6], 0.023, 0.639, iron, 14);
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 8,
        y = 1.054 - 2.556 * t * (1 - t),
        u = z + 6.6 * t;
      bar([x, y - 0.191, u], [x, y + 0.112, u], 0.17, i % 2 ? 0xff612f : 0xffe6a3, 8, 1.335);
      box(x, y - 0.05, u, 0.117, 0.459, 0.157, iron);
      glow(x + 0.19, y - 0.04, u, 1.73, [1, 0.47, 0.16], 0.495);
    }
  }
  for (let j = 0; j < 7; j++) {
    const z = -4.5 + j * 3.69;
    box(west + 5.413, -3.032, z, 0.779, 0.761, 1.34, 0x725947, 0, 4);
    for (let k = 0; k < 4; k++) {
      const u = z - 0.492 + k * 0.324;
      bar(
        [west + 5.455, -2.619, u],
        [west + 5.423, -2.154 - 0.256 * Math.sin(k * 21.66 + j), u],
        0.276,
        0x375837,
        7,
        0,
        0.196,
      );
    }
  }
  for (let j = 0; j < 5; j++) {
    const z = 16 + j * 4.2;
    box(west + 5.13, -2.42, z, 2.34, 2, 3.8, 0x594740);
    for (let k = 0; k < 8; k++)
      box(west + 5.15, -1.27, z + k * 0.47 - 1.621, 3.167, 0.35, 0.47, k % 2 ? rust : cream, 0.43);
    box(west + 6.34, -2, z, 0.055, 0.73, 3.78, amber, 0.91, 29);
    for (const v of [-1, 1]) box(west + 6.637, -2.057, z + v * 1.821, 0.088, 2.39, 0.084, iron);
    box(west + 6.504, -2.332, z, 0.577, 0.144, 3.731, 0x965637, 0, 4);
    for (let k = 0; k < 6; k++) {
      const u = z - 1.312 + k * 0.514;
      box(west + 6.581, -1.708, u, 0.031, 0.439, 0.487, j % 2 ? 0x244853 : rust, 0, 19);
      box(west + 6.622, -2.196, u, 0.156, 0.246, 0.217, k % 3 ? 0xff9f37 : cream, 0.37);
    }
  }
}
export function wheel(material) {
  const rim = new Batch(),
    cabin = new Batch(),
    count = 24;
  const point = (a, r, s) => [s, r * Math.cos(a), r * Math.sin(a)];
  for (let j = 0; j < count * 3; j++) {
    const a = (tau * j) / (count * 3),
      q = a + tau / (count * 3);
    for (const s of [-1, 1]) {
      const x = s * 1.251;
      const link = (a, r, d, t, w, c, lit = 0) => rim.rod(point(a, r, x), point(d, t, x), w, c, 5, lit);
      link(a, radius, q, radius, 0.143, rust, 0.26);
      link(a, radius - 1.3, q, radius - 1.3, 0.077, cream, 0.14);
      link(a, radius, q, radius - 1.3, 0.066, cream);
      link(q, radius, a, radius - 1.3, 0.045, iron);
      if (j % 3 === 0) {
        link(a, 1, q, radius - 1.3, 0.056, cream, 0.27);
        link(a, 1, a - tau / 72, radius - 1.3, 0.041, cream, 0.22);
        rim.rod(point(a, radius, -1.31), point(a, radius, 1.31), 0.112, iron, 6);
      }
      if (s > 0)
        for (let i = 0; i < 4; i++) {
          const col = [0xff8370, 0xffd579, 0x98f1df, 0x8dbbfb][Math.floor(j / 6) % 4];
          rim.box(...point(a + ((q - a) * i) / 4, radius, 1.41), 0.126, 0.157, 0.157, col, 1.56);
        }
    }
  }
  cabin.box(0, -1.223, 0, 1.75, 1.26, 1.432, 0x24414f, 0, 5);
  cabin.box(0, -0.498, 0, 1.994, 0.242, 1.61, rust, 0.51);
  cabin.box(0, -1.864, 0, 1.805, 0.637, 1.538, rust, 0.54);
  cabin.box(0, -1.535, 0, 1.813, 0.094, 1.54, cream, 0.79);
  cabin.box(0, -0.666, 0, 1.796, 0.118, 1.434, amber, 1.06);
  for (const side of [-1, 1]) {
    cabin.rod([0, 0, 0], [0, -0.431, 0.578 * side], 0.047, iron);
    for (const end of [-1, 1]) cabin.box(side * 0.86, -1.03, end * 0.697, 0.087, 1.1, 0.089, cream);
  }
  const mesh = new Group(),
    rotor = rim.mesh(material);
  const seats = new InstancedMesh(cabin.mesh(material).geometry, material, count);
  seats.frustumCulled = false;
  mesh.add(rotor, seats);
  mesh.position.set(west, axle, pier);
  const mirror = mesh.clone();
  const m = new Matrix4();
  function rotate(t) {
    rotor.rotation.x = mirror.children[0].rotation.x = t * 0.033;
    for (let i = 0; i < count; i++) {
      m.makeTranslation(...point((tau * i) / count + rotor.rotation.x, radius, 0));
      seats.setMatrixAt(i, m);
      mirror.children[1].setMatrixAt(i, m);
    }
    seats.instanceMatrix.needsUpdate = mirror.children[1].instanceMatrix.needsUpdate = true;
  }
  return { mesh, mirror, rotate };
}

// Minami has a warm timber soffit, a lantern arcade and glazed route maps
// facing the doors. Keep the two passenger exits and the aisle unobstructed.
export function portStation(b) {
  const box = b.box.bind(b),
    bar = b.rod.bind(b);
  for (let i = 0; i < 15; i++)
    box(0.879 + i * 0.319, 4.044, -1, 0.307, 0.092, 51.92, 0xb47642 + (i % 3) * 0x030702, 0.11, 4);
  box(0.593, 4.016, -1, 0.148, 0.416, 52.07, 0xa53a1e, 0.27);
  for (const y of [3.825, 4.198]) box(0.516, y, -1, 0.066, 0.048, 52, 0xffc88e, 0.72);
  for (let z = -25; z <= 23; z += 6) {
    for (const k of [-1, 1]) {
      const x = 3.565 + 0.179 * k;
      box(x, 1.796, z, 0.074, 2.825, 0.42, 0x96331f, 0.14, 4);
      for (const y of [0.51, 1.091, 2.745, 3.17]) box(x, y, z, 0.095, 0.07, 0.45, 0xf6c480, 0.41);
      bar([x, 2.816, z], [x + k * 1.34, 3.813, z], 0.081, 0x942f22, 6);
    }
  }
  for (const z of [-31, -27.1, -19.716, -15.58, -12.348, 4.03, 8.27, 24, 27.2]) {
    for (const s of [-1, 1]) box(5.166, 1.102, z + s * 1.068, 0.081, 2.245, 0.071, iron);
    box(5.153, 1.758, z, 0.085, 0.936, 2.419, iron);
    b.sign('station', 5.105, 1.758, z, 2.313, 0.864, -Math.PI / 2, 0.987);
  }
  for (let i = 0; i < 26; i++) {
    const z = -25.72 + i * 1.982;
    const x = 3.946;
    const col = i % 3 === 1 ? 0xffdda3 : 0xf95429;
    const cyl = (y, h, a, r, c, light) => bar([x, y, z], [x, y + h, z], a, c, 12, light, r);
    cyl(3.43, 0.57, 0.012, 0.013, iron, 0.12);
    cyl(3.423, 0.074, 0.089, 0.097, iron, 0);
    cyl(3.286, 0.152, 0.184, 0.083, col, 1.18);
    cyl(3.118, 0.17, 0.182, 0.184, col, 1.17);
    cyl(2.988, 0.132, 0.087, 0.184, col, 1.12);
    cyl(2.948, 0.058, 0.095, 0.09, iron, 0.11);
    for (let v = 0; v < 6; v++) cyl(3.084 + 0.044 * v, 0.008, 0.186, 0.185, 0x933720, 0.31);
    box(x - 0.17, 3.19, z, 0.039, 0.114, 0.056, 0x4c241b);
  }
}

// One uninterrupted stretch of coast, from the end of one station's rail
// mesh to the beginning of the next. Geometry on either side of the tunnel
// uses the very same chainage so even the sleepers line up across the rebase.
export function connectingLine(b) {
  const box = b.box.bind(b),
    bar = b.rod.bind(b),
    rand = random(21013);
  const center = routeLength / 2,
    run = routeLength - 246;
  box(-1.919, -1.92, center, 5.121, 1.393, run, 0x59575a, 0, 3);
  box(-1.67, 4.57, center, 0.028, 0.028, run - 13, iron);
  for (const x of [-2.29, -1.05]) box(x, -0.97, center, 0.115, 0.314, run, 0x878483, 0, 14);
  for (let z = 60; z < routeLength - 60; z += 0.695) box(-1.67, -1.15, z, 2.52, 0.184, 0.236, 0x51413b, 0, 4);
  for (let z = 95; z < routeLength - 86; z += 18) {
    if (z > 187 && z < 303) continue;
    bar([-3.87, -1.33, z], [-3.87, 6.42, z], 0.142, 0x746e69, 8, 0, 0.109);
    box(-3.87, 1.74, z, 0.28, 0.566, 0.294, 0xe29b52);
    box(-3.87, 1.71, z, 0.286, 0.179, 0.31, iron);
    box(-2.87, 5.67, z, 3.54, 0.069, 0.081, iron);
    bar([-3.87, 4.36, z], [-1.161, 5.67, z], 0.042, iron);
    for (const h of [5.74, 5.84, 5.94]) box(-4.22, h, z, 0.129, 0.072, 0.126, cream);
    bar([-3.87, 4.57, z], [-1.67, 4.57, z], 0.031, iron);
    if (z < 461) b.cable([-4.22, 5.94, z], [-4.22, 5.94, z + 18], 0.021, 0.739, iron);
  }
  // Fishing village on the inland side of the first embankment.
  box(28, -3.279, 162, 65, 3.89, 90, 0x655f59, 0, 3);
  for (let i = 0; i < 12; i++) {
    const x = 11.4 + rand() * 1.7,
      z = 91 + i * 8.46,
      h = 5.45 + 2.873 * (i % 2);
    const roof = [0x414652, 0x544d4e, 0x38556b, 0x8c5841][i % 4];
    box(x, h / 2 - 1.26, z, 7.44, h, 7.287, [cream, 0xbbada0, 0x97918a, 0xe0cfa8][i % 4], 0, 1);
    box(x, h - 1.121, z, 7.94, 0.37, 7.78, roof);
    box(x - 3.85, h - 0.318, z, 0.11, 1.67, 5.268, iron);
    b.sign(i % 2 ? 'market' : 'aquarium', x - 3.924, h - 0.311, z, 5.17, 1.55, -Math.PI / 2, 0.848);
    for (let j = 0; j < h - 1; j += 2.876) {
      box(x - 3.83, j - 0.23, z, 0.41, 0.154, 6.28, roof);
      for (const k of [-1, 0, 1]) {
        box(x - 3.751, j + 0.163, z + 1.85 * k, 0.121, 1.378, 1.54, iron);
        box(
          x - 3.821,
          j + 0.163,
          z + 1.85 * k,
          0.044,
          1.23,
          1.427,
          rand() < 0.49 ? 0x2d3f45 : 0xffe6b9,
          rand() < 0.51 ? 0.87 : 0.14,
        );
        box(x - 3.859, j + 0.163, z + 1.85 * k, 0.038, 1.24, 0.049, iron);
      }
    }
    box(4.29, -1.24, z, 6.862, 0.117, 8.52, 0x5c5960, 0, 3);
    box(3.21, -1.17, z, 0.136, 0.013, 4.46, cream);
    bar([2.11, -1.28, z], [2.11, 4.33, z], 0.073, iron);
    box(2.11, 4.36, z, 0.175, 0.1, 0.713, amber, 1.26);
    if (i !== 11) b.cable([2.11, 4.14, z], [2.11, 4.14, z + 8.46], 0.014, 0.3);
  }
  // Conduit racks, service walkways and lamps inside the tunnel.
  for (const k of [-1, 1]) {
    const x = -1.67 + k * 3.373;
    box(x, 2.52, 245, 0.75, 9.43, 112, 0x303641, 0, 3);
    for (const y of [0.147, 0.421, 3.611]) box(x - k * 0.408, y, 245, 0.083, 0.086, 112, 0x747979, 0, 6);
    for (let i = 0; i < 17; i++) {
      const z = 189 + 6.85 * i;
      box(x - k * 0.41, 1.779, z, 0.127, 6.05, 0.26, 0x1e252a);
      box(x - k * 0.513, 2.82, z + 0.42, 0.141, 0.287, 1.67, 0x151d27);
      box(x - k * 0.592, 2.82, z + 0.42, 0.028, 0.155, 1.51, i % 4 ? amber : 0xbdfff3, 1.37);
      box(x - k * 0.475, 0.277, z + 0.15, 0.041, 0.219, 0.119, cream, 0.86);
    }
  }
  box(-1.67, 8.944, 245, 12.1, 6.26, 112, 0x242828);
  for (const z of [189, 301]) {
    box(-1.67, 6.28, z, 12, 1.72, 1.31, 0x656261, 0, 3);
    for (const k of [-1, 1]) box(-1.67 + 4.37 * k, 1.65, z, 2.88, 8.2, 1.31, 0x605d5a, 0, 3);
  }
  // Red steel through-truss. The windows pass alternating ties and open
  // spans, with the opposite bank and the fishing boats beyond the shallows.
  for (const k of [-1, 1]) {
    const x = -1.67 + k * 2.86;
    for (const y of [-0.87, 5.93]) {
      box(x, y, 377, 0.394, 0.387, 104, 0x923320, 0, 6);
      for (const v of [-1, 1]) box(x, y + v * 0.176, 377, 0.513, 0.06, 104, rust, 0.074, 6);
    }
    box(x, 0.042, 377, 0.074, 0.061, 104, iron);
    for (let i = 0; i <= 16; i++) {
      const z = 325 + 6.5 * i;
      box(x, 2.58, z, 0.267, 6.77, 0.283, rust, 0.112, 6);
      if (i !== 16) {
        bar([x, i % 2 ? 5.83 : -0.91, z], [x, i % 2 ? -0.91 : 5.83, z + 6.5], 0.213, 0xaf3925, 4, 0.09);
        if (k === 1) box(-1.67, 5.909, z, 5.71, 0.19, 0.243, rust);
      }
      box(x, 4.61, z, 0.295, 0.88, 0.577, rust);
      for (const y of [4.3, 4.9]) box(x - k * 0.154, y, z, 0.024, 0.062, 0.36, cream, 0.82);
      box(x, 1.11, z, 0.303, 0.292, 0.315, 0xd78e50, 0.81);
      for (const y of [-0.47, 2.59, 5.47]) {
        const face = x - k * 0.145;
        box(face, y, z, 0.067, 0.526, 0.463, 0x862d24, 0, 6);
        for (const s of [-1, 1])
          for (const d of [-1, 1])
            bar(
              [face - k * 0.034, y + 0.186 * s, z + 0.153 * d],
              [face - k * 0.055, y + 0.186 * s, z + 0.153 * d],
              0.034,
              0x4a3733,
              6,
              0,
              0.03,
              6,
            );
      }
    }
    for (const z of [336, 377, 411]) {
      const sx = -1.67 + k * (18 + rand() * 20);
      // Working skiffs tied up under the truss, with gunwales and nets.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau,
          q = ((i + 1) / 12) * tau;
        const point = (angle, y, r) => [
          sx + Math.sin(angle) * r,
          y + 0.223 * Math.cos(angle) ** 4,
          z + 3.683 * Math.cos(angle) * r,
        ];
        b.face(
          [
            point(a, -4.926, 0.779),
            point(q, -4.926, 0.779),
            point(q, -4.075, 0.981),
            point(a, -4.075, 0.981),
          ],
          cream,
        );
        bar(point(a, -4.039, 0.98), point(q, -4.039, 0.98), 0.067, 0x256362, 4);
      }
      box(sx, -4.1, z, 1.433, 0.13, 4.739, 0x72675b, 0, 4);
      for (const s of [-1, 1]) {
        bar([sx, -0.611, z], [sx, -3.861, z + s * 3.482], 0.019, iron);
        box(sx, -3.838, z + 1.91 * s, 1.302, 0.411, 0.61, 0x285667);
        box(sx, -3.616, z + 1.91 * s, 1.33, 0.047, 0.623, cream);
      }
      box(sx, -3.639, z, 1.13, 1.09, 2.54, rust);
      box(sx, -3.226, z, 1.184, 0.412, 1.98, 0x344653);
      box(sx, -2.947, z, 1.405, 0.153, 2.52, cream);
      box(sx, -1.85, z, 0.087, 3.1, 0.087, iron);
      box(sx, -0.266, z, 0.159, 0.178, 0.169, amber, 1.59);
    }
  }
}
