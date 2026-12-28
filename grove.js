import { random } from './geometry.js';
import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from './three.js';

// Four cutouts share one mipped texture. R is branch illumination, G is
// the potential for transmitted light and B separates bark from needles.
export function groveMap() {
  const rand = random(721),
    size = 384;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * 2;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  function branch(x, y, u, v, r) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = 'rgb(77,20,255)';
    g.lineWidth = r;
    g.stroke();
  }
  function needles(x, y, w, h, tilt, light, count) {
    const c = Math.cos(tilt),
      s = Math.sin(tilt);
    for (let i = 0; i < count; i++) {
      const a = rand() * 6.283,
        d = Math.sqrt(rand());
      const u = Math.cos(a) * w * d,
        v = Math.sin(a) * h * d;
      const n = (rand() * 0.65 + 0.74) * light * (1 - (0.38 * v) / h);
      g.fillStyle = 'rgb(' + Math.floor(n) + ',' + Math.floor(n * d * (rand() + 0.32)) + ',0)';
      g.beginPath();
      g.ellipse(
        x + c * u - s * v,
        y + s * u + c * v,
        1.3 + rand() * 2.58,
        0.69 + rand() * 1.23,
        a + tilt * 0.3,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
  }
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate((i % 2) * size, i > 1 ? size : 0);
    g.beginPath();
    g.rect(6, 5, size - 12, size - 10);
    g.clip();
    if (i === 0) {
      branch(192, 378, 193, 21, 6);
      for (let j = 0; j < 90; j++) {
        const t = j / 90,
          w = (0.93 + rand() * 0.25) * (1 - t) ** 0.677;
        const x = 192 + Math.sin(j * 0.16) * 6,
          y = 303 - t * 285;
        const side = j % 2 === 0 ? -1 : 1;
        const length = 159 * (0.43 + 0.58 * rand()) * w;
        branch(x, y, x + side * length, y + 24 * w, 2);
        for (let l = 0; l <= 10; l++) {
          const f = l / 10;
          const yy = y + w * (f * 33 + Math.sin(3 * f) * 8 - 9 + rand() * 8);
          needles(x + side * length * f, yy, 7 * w + 3, 18 * w + 4, -side * 0.52, 58 + 68 * t + 36 * f, 45);
        }
      }
    } else {
      const low = i === 3,
        pad = i === 2;
      if (!pad && !low) branch(192, 378, 191, 133, 11);
      const n = pad ? 82 : 119;
      const tufts = [];
      for (let j = 0; j < n; j++) {
        const a = rand() * 6.283,
          d = Math.sqrt(rand()),
          v = Math.sin(a) * d;
        const x = 192 + Math.cos(a) * 142 * d * (1 + v * 0.14);
        const y =
          (pad ? 197 : low ? 206 : 151) +
          v * (pad ? 129 : low ? 128 : 103) +
          (low ? Math.sin(x * 0.075) * 27 + rand() * 12 : 0);
        if (!pad) branch(192, low ? 361 : 308, x, y, 1 + 2 * rand());
        tufts.push([x, y, 0.78 + rand() * 0.29 - 0.35 * v]);
      }
      for (const [x, y, l] of tufts.sort((a, b) => b[1] - a[1])) {
        needles(x, y + 7, 34, 32, 0, 49 * l, 299);
        for (let k = 0; k < 8; k++) {
          const dx = rand() * 46 - 23,
            dy = rand() * 31 - 19;
          needles(x + dx, y + dy, 10 + rand() * 7, 11, rand(), (125 - dy * 2.7) * l, 62);
        }
      }
    }
    g.restore();
  }
  const map = new DataTexture(g.getImageData(0, 0, size * 2, size * 2).data, size * 2, size * 2);
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function planting(b, rand) {
  return function plant(x, y, z, h, type, cross = true, width = 1) {
    const w =
      width *
      h *
      (type === 0 ? 0.296 : type === 1 ? 0.535 : type === 2 ? 0.949 : 0.739) *
      (0.85 + 0.24 * rand());
    const start = rand() * (cross ? Math.PI : 1.28) + (cross ? 0 : 0.932);
    const color = type === 0 ? 0x324f43 : rand() < 0.52 ? 0x515e3c : 0x34523f;
    const l = 0.79 + rand() * 0.348;
    const lean = (rand() - 0.5) * 0.24 * h;
    for (let i = 0; i < (cross ? 2 : 1); i++) {
      const a = start + i * Math.PI * 0.5,
        dx = w * Math.cos(a),
        dz = w * Math.sin(a);
      b.face(
        [
          [x - dx, y, z - dz],
          [x + dx, y, z + dz],
          [x + dx + lean, y + h, z + dz],
          [x - dx + lean, y + h, z - dz],
        ],
        color,
        0,
        27,
        null,
        [l * 0.53, l * 0.53, l * 1.22, l * 1.22],
      );
      const first = b.uvs.length - 8;
      for (let j = 0; j < 4; j++) {
        b.uvs[first + 2 * j] = ((j === 1 || j === 2 ? 1 : 0) + (type % 2)) * 0.5;
        b.uvs[first + 2 * j + 1] = ((j < 2 ? 1 : 0) + (type > 1 ? 1 : 0)) * 0.5;
      }
    }
  };
}

// A coastal black pine has a bare, twisted trunk with horizontal tiers
// of branches. Each tier carries several overlapping, flattened crowns.
export function pine(b, leaves, rand, x, y, z, h, lean = 0.19) {
  const tree = planting(leaves, rand),
    bark = 0x43332a;
  const point = (u, v, w) => [x + u * h, y + v * h, z + w * h];
  let p = point(0, -0.076, 0);
  for (let i = 0; i < 6; i++) {
    const t = (i + 1) / 6;
    const top = point(lean * t + 0.042 * Math.sin(7 * t), t * 0.893, 0.069 * Math.sin(5.13 * t));
    b.rod(p, top, h * (0.034 - 0.0049 * i), bark, 6, 0, h * (0.028 - 0.0049 * i));
    if (i > 0) {
      for (let j = 0; j < 3; j++) {
        const a = i * 2.396 + j * 2.06 + rand() * 0.318,
          r = (1.34 - t) * (0.197 + 0.22 * rand());
        const dx = h * r * Math.cos(a),
          dz = h * r * Math.sin(a);
        const elbow = [p[0] + dx * 0.62, p[1] + h * (0.01 + 0.117 * rand()), p[2] + dz * 0.63];
        const tip = [p[0] + dx, elbow[1] + h * (0.052 + 0.072 * rand()), p[2] + dz];
        b.rod(p, elbow, h * 0.016, bark, 5, 0, h * 0.009);
        b.rod(elbow, tip, h * 0.01, bark, 5, 0, h * 0.005);
        tree(tip[0], tip[1] - h * 0.073, tip[2], h * (0.189 + 0.134 * rand()), 2, true, 1.076);
      }
    }
    p = top;
  }
  tree(p[0], p[1] - h * 0.147, p[2], h * 0.294, 2, true, 1.11);
}
