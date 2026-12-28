import { Group, BufferGeometry, Float32BufferAttribute, Mesh, Vector3 } from './three.js';

export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const panels = {
  column: [0, 2048, 207, 1014],
  doorAlert: [214, 2048, 814, 202],
  stop: [214, 2256, 814, 190],
  hazard: [214, 2452, 814, 132],
  recycle: [214, 2590, 480, 469],
  noSmoking: [700, 2590, 328, 469],
  timetable: [1036, 2048, 1008, 371],
  market: [1036, 2426, 1008, 298],
  aquarium: [1036, 2731, 1008, 325],
  station: [0, 0, 1280, 480],
  platform: [1280, 0, 768, 200],
  exit: [1280, 208, 768, 172],
  caution: [1280, 388, 768, 92],
  evening: [0, 488, 792, 390],
  destination: [800, 488, 736, 138],
  train: [800, 634, 736, 127],
  line: [800, 770, 736, 108],
  clock: [1544, 488, 504, 390],
  sale: [0, 1750, 343, 114],
  change: [343, 1750, 449, 114],
  collect: [0, 1864, 399, 176],
  priority: [399, 1864, 393, 176],
  soda: [800, 886, 450, 1154],
  festival: [1258, 886, 392, 716],
  beach: [1658, 886, 390, 716],
  map: [1258, 1610, 790, 430],
};
const origin = new Vector3(),
  normal = new Vector3(),
  side = new Vector3();
const white = 0xffffff;

// One indexed buffer per moving part or section of scenery. Surface = material
// index, light = light emitted at night. Texture coordinates address the atlas.
export class Batch {
  pos = [];
  norms = [];
  tint = [];
  props = [];
  uvs = [];
  indices = [];
  face(points, color, light = 0, surface = 0, art = null, shading = null) {
    const start = this.pos.length / 3;
    origin.fromArray(points[0]);
    normal.fromArray(points[1]).sub(origin).cross(side.fromArray(points[2]).sub(origin)).normalize();
    const [x, y, w, h] = Array.isArray(art) ? art : art ? panels[art] : [0, 0, 0, 0];
    const r = (color >> 16) / 255,
      g = ((color >> 8) & 255) / 255,
      b = (color & 255) / 255;
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        a = shading ? shading[i] : 1;
      this.pos.push(p[0], p[1], p[2]);
      this.norms.push(normal.x, normal.y, normal.z);
      this.tint.push(r * a, g * a, b * a);
      this.props.push(surface, light);
      if (surface === 7) this.uvs.push(i === 1 || i === 2 ? 1 : 0, i < 2 ? 1 : 0);
      else
        this.uvs.push(
          art ? (x + (i === 1 || i === 2 ? w - 2 : 2)) / 2048 : -1,
          1 - (y + (i < 2 ? h - 2 : 2)) / 3072,
        );
      if (i >= 2) this.indices.push(start, start + i - 1, start + i);
    }
  }
  box(x, y, z, w, h, d, col, light = 0, surface = 0, rot = 0) {
    const a = w / 2,
      b = h / 2,
      c = d / 2;
    const co = Math.cos(rot),
      si = Math.sin(rot);
    const v = (u, t, s) => [x + co * u + si * s, y + t, z - si * u + co * s];
    const p = v(-a, -b, c),
      q = v(a, -b, c),
      r = v(a, b, c),
      s = v(-a, b, c);
    const k = v(-a, -b, -c),
      l = v(a, -b, -c),
      m = v(a, b, -c),
      n = v(-a, b, -c);
    const oc = h > 0.32 ? [0.83, 0.83, 1, 1] : null;
    for (const f of [
      [p, q, r, s],
      [l, k, n, m],
      [q, l, m, r],
      [k, p, s, n],
    ])
      this.face(f, col, light, surface, null, oc);
    this.face([s, r, m, n], col, light, surface);
    this.face([k, l, q, p], col, light, surface);
  }
  sign(name, x, y, z, w, h, angle = 0, light = 0.8) {
    const a = (Math.cos(angle) * w) / 2,
      b = (-Math.sin(angle) * w) / 2;
    this.face(
      [
        [x - a, y - h / 2, z - b],
        [x + a, y - h / 2, z + b],
        [x + a, y + h / 2, z + b],
        [x - a, y + h / 2, z - b],
      ],
      white,
      light,
      name === 'destination' ? 23 : name === 'timetable' ? 15 : name === 'clock' ? 16 : 0,
      name,
    );
  }
  floor(name, x, z, w, d, y = 0.012) {
    this.face(
      [
        [x - w / 2, y, z + d / 2],
        [x + w / 2, y, z + d / 2],
        [x + w / 2, y, z - d / 2],
        [x - w / 2, y, z - d / 2],
      ],
      white,
      0,
      0,
      name,
    );
  }
  // An oriented cylinder also describes the sloping roof braces and power lines.
  rod(p, q, r, color, n = 6, light = 0, r2 = r, surface = 0, smooth = false) {
    const start = new Vector3(...p),
      end = new Vector3(...q);
    const v = end.clone().sub(start).normalize();
    const u = new Vector3(0, Math.abs(v.y) > 0.9 ? 0 : 1, Math.abs(v.y) > 0.9 ? 1 : 0).cross(v).normalize();
    const w = v.clone().cross(u);
    const ring = (point, radius) =>
      Array.from({ length: n }, (_, i) => {
        const t = (2 * Math.PI * i) / n;
        return point
          .clone()
          .addScaledVector(u, radius * Math.cos(t))
          .addScaledVector(w, radius * Math.sin(t))
          .toArray();
      });
    const from = ring(start, r),
      to = ring(end, r2);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.face([from[i], from[j], to[j], to[i]], color, light, surface);
      // Interpolate around the barrel only. End caps keep flat normals.
      if (smooth) {
        const offset = this.norms.length - 12;
        const radial = new Vector3();
        for (const [k, index] of [i, j, j, i].entries()) {
          radial
            .fromArray(from[index])
            .sub(start)
            .normalize()
            .toArray(this.norms, offset + 3 * k);
        }
      }
    }
    if (n > 4) {
      this.face(from.reverse(), color, light, surface);
      this.face(to, color, light, surface);
    }
  }
  cable(p, q, r = 0.014, sag = 0.34, col = 0x282433, steps = 10) {
    let last = p;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const next = p.map((n, j) => n + (q[j] - n) * t - (j === 1 ? 4 * t * (1 - t) * sag : 0));
      this.rod(last, next, r, col, 3);
      last = next;
    }
  }
  // Divide only the indices into sectors. The vertex buffers are shared by
  // all sectors, including their reflections. A tight bound lets the renderer
  // skip entire banks behind the viewer or outside a carriage window.
  sectors(material, width, length) {
    const group = new Group();
    const partitions = new Map();
    const p = this.pos,
      indices = this.indices;
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 3,
        b = indices[i + 1] * 3,
        c = indices[i + 2] * 3;
      const column = Math.floor((p[a] + p[b] + p[c]) / (3 * width));
      const row = Math.floor((p[a + 2] + p[b + 2] + p[c + 2]) / (3 * length));
      const key = column * 65536 + row;
      if (!partitions.has(key)) partitions.set(key, []);
      partitions.get(key).push(indices[i], indices[i + 1], indices[i + 2]);
    }
    const source = this.mesh(material).geometry;
    source.computeBoundingSphere();
    for (const part of partitions.values()) {
      const geo = new BufferGeometry();
      for (const [name, attr] of Object.entries(source.attributes)) geo.setAttribute(name, attr);
      geo.setIndex(part);
      const min = [Infinity, Infinity, Infinity],
        max = [-Infinity, -Infinity, -Infinity];
      for (const i of part)
        for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k], p[i * 3 + k]);
          max[k] = Math.max(max[k], p[i * 3 + k]);
        }
      const sphere = (geo.boundingSphere = source.boundingSphere.clone());
      sphere.center.set((min[0] + max[0]) * 0.5, (min[1] + max[1]) * 0.5, (min[2] + max[2]) * 0.5);
      sphere.radius = 0.3 + 0.5 * Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
      group.add(new Mesh(geo, material));
    }
    return group;
  }
  mesh(material) {
    const geo = new BufferGeometry();
    for (const [name, data, size] of [
      ['position', this.pos, 3],
      ['normal', this.norms, 3],
      ['paint', this.tint, 3],
      ['finish', this.props, 2],
      ['uv', this.uvs, 2],
    ]) {
      geo.setAttribute(name, new Float32BufferAttribute(data, size));
    }
    geo.setIndex(this.indices);
    return new Mesh(geo, material);
  }
}
