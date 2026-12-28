import { clamp, cycle, stops, timetable, trainStop, exits, changeOrigin } from './walk.js';

const halfPi = Math.PI / 2;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
const angle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const point = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Round corners first, then parameterise by distance. A traveller maintains
// their pace through turns, including the narrow turn into the carriage.
function route(nodes, speed, startYaw, endYaw, size) {
  const samples = [nodes[0]],
    lengths = [0];
  let length = 0;
  function add(p) {
    const d = dist(samples.at(-1), p);
    if (d < 1e-5) return;
    length += d;
    samples.push(p);
    lengths.push(length);
  }
  for (let i = 1; i < nodes.length - 1; i++) {
    const a = nodes[i - 1],
      p = nodes[i],
      b = nodes[i + 1];
    const radius = Math.min(0.68, dist(a, p) * 0.49, dist(p, b) * 0.49);
    const from = point(p, a, radius / dist(a, p)),
      to = point(p, b, radius / dist(b, p));
    for (let n = 0; n <= 12; n++) {
      const t = n / 12;
      add(point(point(from, p, t), point(p, to, t), t));
    }
  }
  add(nodes.at(-1));
  function at(s) {
    s = clamp(s, 0, length);
    let lo = 0,
      hi = lengths.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (s > lengths[mid]) lo = mid;
      else hi = mid;
    }
    return point(samples[lo], samples[hi], (s - lengths[lo]) / (lengths[hi] - lengths[lo]));
  }
  const accel = 0.44,
    duration = length / speed + accel;
  // Split the path at the sill. The supporting foot is always on concrete
  // or inside the carriage, never planted in the gap between the two.
  const steps = [0];
  const stride = clamp(speed * 0.478, 0.52, 0.672) * size;
  function section(s) {
    const a = steps.at(-1);
    const count = Math.max(1, Math.round((s - a) / stride));
    for (let i = 1; i <= count; i++) steps.push(mix(a, s, i / count));
  }
  for (let i = 1; i < samples.length; i++) {
    const [x0] = samples[i - 1],
      [x1] = samples[i];
    if (x0 * x1 >= 0) continue;
    const edge = lengths[i - 1] + Math.abs(x0);
    section(edge - (x0 < 0 ? 0.444 : 0.167));
    steps.push(edge + (x0 < 0 ? 0.167 : 0.444));
  }
  section(length);
  function frame(s) {
    const [x, z] = at(s),
      a = at(s - 0.29),
      b = at(s + 0.29);
    const tangent = Math.atan2(b[0] - a[0], b[1] - a[1]);
    let yaw = angle(startYaw, tangent, ease(s / 0.46));
    yaw = angle(endYaw, yaw, ease((length - s) / 0.89));
    return { x, z, yaw, y: 0.009 + 0.132 * ease((0.17 - x) / 0.58) };
  }
  // Project the visitor onto this specific route. Rounding the corner before
  // choosing the normal keeps a passer-by on one side throughout the turn.
  function pass(p, visitor) {
    let best = 0.57 ** 2,
      closest;
    for (let i = 1; i < samples.length; i++) {
      const [x, z] = samples[i - 1],
        dx = samples[i][0] - x,
        dz = samples[i][1] - z;
      const t = clamp(((visitor.x - x) * dx + (visitor.z - z) * dz) / (dx * dx + dz * dz), 0, 1);
      const d = (x + dx * t - visitor.x) ** 2 + (z + dz * t - visitor.z) ** 2;
      if (d < best) {
        best = d;
        closest = mix(lengths[i - 1], lengths[i], t);
      }
    }
    if (closest === undefined) return;
    const start = anchors[0],
      end = anchors.at(-1),
      near = closest < length / 2 ? start : end;
    // Keep an occupied waiting mark clear right through the cycle change.
    const wait = Math.hypot(visitor.x - near.x, visitor.z - near.z);
    const space = wait < 0.5 && near.x > 1 && near.x < 1.9;
    if (!p.weight && !space) return;
    const a = at(closest - 0.26),
      b = at(closest + 0.26);
    const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const nx = Math.cos(yaw),
      nz = -Math.sin(yaw);
    const [x, z] = at(closest);
    const bias = (visitor.x - x) * nx + (visitor.z - z) * nz;
    let side = bias > 0 ? -1 : 1;
    // In the aisle prefer the free side, away from a row of seats or a
    // person already waiting beside the doorway.
    if (Math.abs(bias) < 0.14 && Math.abs(nx) > 0.7) {
      side = x > 2.16 && x < 2.6 && z < -0.95 ? Math.sign(nx) : -Math.sign(nx);
    }
    const offset = side * 0.57 + bias;
    const envelope = (s) => ease((1.67 - Math.abs(s - closest)) / 1.51);
    const delta = offset * envelope(p.progress) * p.weight;
    const sill = ease((p.x + 0.41) / 0.91);
    const dx = clamp(delta * nx * sill, Math.min(0, 0.61 - p.x), Math.max(0, 2.69 - p.x));
    shift(p, dx, delta * nz * (0.51 + 0.49 * sill));
    if (space) {
      const blend = ease(1 - Math.abs(p.progress - closest) / 0.95) * (1 - p.weight);
      const side = near.z > visitor.z ? 1 : -1;
      const dz = side * Math.sqrt(Math.max(0, 0.52 ** 2 - (visitor.x - near.x) ** 2));
      shift(p, 0, (visitor.z + dz - near.z) * blend);
    }
    const turn = (envelope(p.progress + 0.1) - envelope(p.progress - 0.1)) * offset * 5;
    p.yaw += Math.atan(turn) * p.weight * sill;
  }
  const anchors = steps.map(frame);
  function foot(phase, index) {
    // Each foot holds a world-space anchor for a little over half a stride.
    const n = steps.length - 1,
      k = Math.floor((phase - index) / 2) * 2 + index;
    const j = Math.max(0, k),
      next = Math.min(n, k + 2);
    const from = k < 0 ? 0 : j + 0.54,
      to = next === n ? n : next - 0.54;
    const swing = clamp((phase - from) / (to - from || 1), 0, 1);
    const a = anchors[j],
      b = anchors[next];
    const u = ease(swing),
      lateral = (index ? 1 : -1) * 0.09 * size;
    const lift = Math.sin(Math.PI * swing);
    const x = mix(a.x + Math.cos(a.yaw) * lateral, b.x + Math.cos(b.yaw) * lateral, u);
    const z = mix(a.z - Math.sin(a.yaw) * lateral, b.z - Math.sin(b.yaw) * lateral, u);
    // Roll onto the toe, swing, then land heel first. The offset is
    // calculated from the sole so the shoe cannot sink through the tiles.
    const toe = j === 0 ? 0 : 0.353 * ease((phase - j - 0.241) / 0.338) * (1 - ease((phase - j - 0.701) / 0.473));
    const heel =
      next === n ? 0 : 0.171 * ease((phase - next + 0.814) / 0.326) * (1 - ease((phase - next + 0.445) / 0.274));
    const roll = toe - heel;
    const rise = (roll > 0 ? 0.184 : -0.078) * Math.sin(roll) + 0.08 * (Math.cos(roll) - 1);
    const y = mix(a.y, b.y, u) + lift * (0.065 * size + Math.abs(a.y - b.y) * 0.53) + rise * size;
    return { x, y, z, yaw: angle(a.yaw, b.yaw, u), roll };
  }
  return {
    duration,
    length,
    at(t) {
      t = clamp(t, 0, duration);
      const ramp = (d) => (d * d * speed) / (2 * accel);
      const s = t < accel ? ramp(t) : duration - t < accel ? length - ramp(duration - t) : speed * (t - accel / 2);
      let k = 0;
      while (k < steps.length - 2 && s > steps[k + 1]) k++;
      const phase = k + (s - steps[k]) / (steps[k + 1] - steps[k]);
      const weight = ease(Math.min(t, duration - t) / accel);
      return { ...frame(s), pass, progress: s, phase, weight, feet: [foot(phase, 0), foot(phase, 1)] };
    },
  };
}

// Times are measured from the instant the train stops. The entry tunnels
// turn beyond the platform, keeping the change of cycle out of sight.
// Do not recycle even a rear-door rider until the tail has travelled
// beyond the platform and the maximum viewing distance.
const away = 32;
export const travellers = [];
function add(style, role, size, via, state) {
  travellers.push({ style, role, size, via, state, seed: travellers.length * 2.613 + 0.41 });
}
function access(gate, z, lane) {
  const side = Math.sign(gate);
  return [
    [lane, z],
    [lane, gate],
    [6.79, gate],
    [6.79, gate + side * 2.62],
  ];
}
function carriage(p, dz) {
  p.z += dz;
  if (p.feet) for (const foot of p.feet) foot.z += dz;
  return p;
}
function board(style, size, i, offset, leave, enter, speed, target, disembark) {
  const z = stops[i],
    gate = exits[i < 2 ? 0 : 1];
  const pose = [1.48, z + offset],
    waitYaw = -halfPi - Math.sign(offset) * 0.31;
  const lane = 2.21 + (i % 2) * 0.1;
  const arrive = route(
    [...access(gate, pose[1], lane).reverse(), pose],
    speed,
    gate < 0 ? 0 : Math.PI,
    waitYaw,
    size,
  );
  const berth = [-1.59, z + target];
  const heading = halfPi + (i === 1 && target > 0 ? 0.298 : Math.sign(offset) * -0.209);
  const aboard = route([pose, [0.62, z], [-0.57, z], [-1.59, z], berth], speed, waitYaw, heading, size);

  const off = route(
    [berth, [-1.59, z], [-0.61, z], ...access(gate, z, 2.31 + (i % 2) * 0.032)],
    i === 1 && offset > 0 ? 1.333 : speed,
    heading,
    gate > 0 ? 0 : Math.PI,
    size,
  );

  add(style, 'board', size, i, (t, dz) => {
    if (t >= enter) return arrive.at(t - enter);
    if (t >= away) return null;
    const p = aboard.at(t - leave);
    if (t > 18) carriage(p, dz);
    return p;
  });
  travellers.at(-1).port = leaveCar(off, disembark);
}
// The traveller we followed onto the train walks from that exact spot
// to the corresponding door at the next station.
function leaveCar(path, start) {
  return (t, dz) => {
    if (t >= changeOrigin) return carriage(path.at(0), dz);
    if (t > start + path.duration) return null;
    return path.at(t - start);
  };
}
// One last passenger looks up from his phone further along the platform.
// He joins the back of the first queue, after the two waiting at the gate.
function lastBoarding() {
  const z = stops[0],
    start = [1.586, 3.686],
    yaw = -halfPi - 0.48;
  const arrive = route([...access(exits[0], start[1], 2.14).reverse(), start], 1.28, Math.PI, yaw, 0.989);
  const aboard = route([start, [1.49, z], [0.581, z], [-0.655, z], [-2.15, z]], 1.342, yaw, 0, 0.989);
  add('porter', 'board', 0.989, 0, (t, dz) => {
    if (t >= 44.9) return arrive.at(t - 44.9);
    if (t >= away) return null;
    return carriage(aboard.at(t - 5.31), dz);
  });
  const off = route([[-2.15, z], ...access(exits[0], z, 2.31)], 1.342, 0, 0, 0.989);
  travellers.at(-1).port = leaveCar(off, 1.66);
}
function exit(style, size, i, time, speed, enter, x = -1.38) {
  const z = stops[i],
    gate = exits[i < 2 ? 0 : 1];
  const out = route(
    [[x, z], ...access(gate, z, 2.31 + (i % 2) * 0.032)],
    speed,
    halfPi,
    gate > 0 ? 0 : Math.PI,
    size,
  );
  add(style, 'exit', size, i, leaveCar(out, time));
  const second = i === 0 && x > -1.5;
  const wait = [1.515, z + (second ? -1.17 : i === 5 ? 1.13 : 1.034)];
  const arrive = route(
    [...access(gate, wait[1], 2.22).reverse(), wait],
    speed,
    gate < 0 ? 0 : Math.PI,
    -halfPi,
    size,
  );
  const board = route([wait, [0.52, z], [-0.44, z], [x, z]], speed, -halfPi, halfPi, size);

  travellers.at(-1).port = (t, dz) => {
    if (t >= enter) return arrive.at(t - enter);
    if (t >= away) return null;
    return carriage(board.at(t - (second ? 10.07 : 8.04 + i * 0.154)), dz);
  };
}
function still(style, size, x, z, yaw, seat = 0, rider = false) {
  add(style, rider ? 'rider' : 'stay', size, null, (t, dz) => ({
    x,
    z: z + (rider ? dz : 0),
    yaw,
    seat,
    weight: 0,
    phase: 0,
    y: rider ? 0.141 : 0.009,
  }));
}
// People alighting have priority. Those waiting line up beside each
// door, so the two directions never share the sill at the same time.
board('ochre', 0.942, 0, 1.04, 6.38, 37.2, 1.24, -3.15, 2.04);
board('salary', 1.034, 0, -1.06, 7.99, 33.65, 1.32, -1.44, 1.96);
board('denim', 0.99, 1, 0.95, 6.24, 32.68, 1.41, 1.76, 1.12);
board('rose', 0.939, 1, -1.08, 8.52, 35.3, 1.34, -1.92, 2.59);
board('olive', 1.024, 2, -1.22, 7.65, 35.6, 1.31, 1.65, 1.52);
board('saffron', 0.936, 3, 1.01, 6.93, 39.2, 1.12, -1.59, 1.43);
board('student', 0.985, 4, 1.02, 7.79, 40.72, 1.29, -1.54, 2.46);
board('taupe', 1.041, 5, -1.08, 8.32, 33.6, 1.35, 1.41, 1.82);
exit('coral', 0.941, 0, 2.07, 1.31, 38.5, -1.17);
exit('business', 1.015, 0, 3.01, 1.34, 35.9, -2.14);
exit('teal', 0.975, 1, 2.62, 1.24, 33.2);
exit('jack', 1.032, 2, 2.28, 1.39, 37.7);
exit('lilac', 0.954, 3, 2.84, 1.19, 34.21);
exit('coach', 1.021, 4, 4.76, 1.36, 39.12);
exit('chestnut', 0.966, 5, 3.12, 1.23, 32.14);
// Benches, ticket machines and the occupied seats across the aisle.
still('reader', 0.973, 3.37, 8.094, -halfPi, 0.486);
still('linen', 0.978, 3.021, 1.86, halfPi + 0.07);
still('marine', 0.949, 3.367, -4.47, -halfPi, 0.486);
still('fog', 1.042, 3.36, -15.58, -halfPi, 0.486);
lastBoarding();
still('commuter', 1.026, -0.668, -8.39, -halfPi - 0.04, 0.53, true);
still('artist', 0.97, -0.668, -13.48, -halfPi + 0.07, 0.53, true);
still('retiree', 1.012, -0.668, -28.689, -halfPi, 0.53, true);
still('driver', 1.002, -0.852, trainStop - 0.714, 0, 0.876, true);
still('linen', 0.978, -2.65, -5.27, halfPi, 0.53, true);
still('rose', 0.939, -2.65, -7.42, halfPi, 0.53, true);
still('marine', 0.949, -2.65, -11.99, halfPi, 0.53, true);
still('reader', 0.973, -2.65, -22.93, halfPi, 0.53, true);
still('business', 1.015, -2.65, -30.01, halfPi, 0.53, true);

export function positionAt(person, seconds, station = 0, aboard = false) {
  const t = ((seconds % cycle) + cycle) % cycle;
  const state = station && person.port ? person.port : person.state;
  // A platform spectator sees a fresh queue forming once the train is
  // out of sight. A rider keeps the original occupants all the way through.
  const instant = aboard && t >= away && t < changeOrigin ? away - 0.01 : t;
  const p = state(instant, timetable(t).z - trainStop);
  if (!p) return null;
  p.train = p.x < -0.19;
  // Their attention follows the approaching cab before the doors open.
  if (person.role === (station ? 'exit' : 'board') && !p.train) {
    const eta = t > 41 ? t - cycle : t;
    const anticipation = ease((eta + 6.65 - 0.062 * p.z) / 2.61) * (1 - ease((eta + 1.6) / 3.7));
    p.look = -anticipation * (0.39 + 0.32 * Math.cos(person.seed));
  }
  return p;
}

// Translate the whole skeleton, including both contact points, together.
// The small residual separation protects a queue when a visitor stands in
// the middle of an exit. Never move a foot laterally across the train sill.
function shift(p, x, z) {
  p.x += x;
  p.z += z;
  for (const foot of p.feet) {
    foot.x += x;
    foot.z += z;
  }
}
export function crowdAt(seconds, visitor) {
  const poses = travellers.map((person) => positionAt(person, seconds, visitor.station, visitor.x < -0.122));
  for (let i = 0; i < poses.length; i++) {
    const p = poses[i];
    // In the carriage the aisle is narrower. A standing passenger takes
    // a half-step towards the seats. At a door they pass on the free side.
    if (p?.feet && visitor.x < 0.535 && p.x < 0.57) {
      const door = stops[travellers[i].via] + timetable(seconds).z - trainStop;
      const dz = p.z - visitor.z,
        dx = p.x - visitor.x;
      if (Math.hypot(dx, dz) < 0.83) {
        const amount = ease((0.83 - Math.hypot(dx, dz)) / 0.41);
        if (Math.abs(p.z - door) < 0.605 && Math.abs(visitor.z - door) < 0.57) {
          const room = (visitor.z < door ? 1 : -1) * 0.49;
          shift(p, 0, (door + room - p.z) * amount);
        } else if (p.x < -0.53) {
          const lane = visitor.x <= -1.65 ? -1.217 : -2.101;
          shift(p, (lane - p.x) * amount, 0);
        }
      }
      continue;
    }
    if (!p?.pass || p.x < -0.41 || Math.hypot(visitor.x - p.x, visitor.z - p.z) > 2.35) continue;
    p.pass(p, visitor);
    if (p.x < 0.42 || p.x > 5.42) continue;
    const px = p.x - visitor.x,
      pz = p.z - visitor.z;
    const clearance = Math.hypot(px, pz);
    if (clearance < 0.447 && clearance > 0.0001) {
      const move = 0.447 / clearance - 1;
      shift(p, px * move, pz * move);
    }
    for (const q of poses) {
      if (!q || q === p || q.train) continue;
      const dx = p.x - q.x,
        dz = p.z - q.z;
      const d = Math.hypot(dx, dz);
      if (d >= 0.555 || !d) continue;
      const scale = (0.555 - d) / d;
      shift(p, dx * scale, dz * scale);
    }
  }
  return poses;
}
