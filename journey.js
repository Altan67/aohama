import {
  phase,
  cycle,
  timetable,
  changeOrigin,
  trainStop,
  canCross,
  clamp,
  inTrain,
  nearestDoor,
  stops,
  onQuay,
  chainage,
  routeLength,
} from './walk.js';

export const stations = [
  { name: 'Aohama', kana: '青浜', code: '06' },
  { name: 'Minami', kana: '美波', code: '07' },
];

const smooth = (n) => {
  const t = clamp(n, 0, 1);
  return t * t * (3 - 2 * t);
};
// The pendulums lag the change in acceleration and ring down after braking.
// Approximate a damped step response for a 26 cm strap.
export function strap(seconds) {
  const t = phase(seconds);
  const move = (s) =>
    s <= 0 ? 0 : 1 - Math.exp(-1.68 * s) * (Math.cos(5.89 * s) + 0.285 * Math.sin(5.89 * s));
  return (
    0.108 * (move(t - 18) - move(t - 30) - move(t - 55) - 1 + move(t)) +
    ((0.009 * timetable(seconds).speed) / 15) * Math.sin(4.01 * seconds)
  );
}
export function floorHeight(x) {
  return 0.14 * smooth((0.173 - x) / 0.58);
}
export function tunnel(seconds, z) {
  // The cuttings and the 112 m bore share the track's uninterrupted distance.
  const s = z + (phase(seconds) >= changeOrigin ? routeLength : 0);
  return smooth(Math.min(s - 189, 301 - s) / 10);
}
export function transit(view, from, to) {
  // Station coordinates are local to the nearest quay. Rebase once under
  // the headland, retaining the exact same spot relative to the carriage.
  if (inTrain(view)) {
    view.z += timetable(to).z - timetable(from).z;
    const crosses = (t) => Math.floor((t - changeOrigin) / cycle);
    if ((crosses(to) - crosses(from)) % 2) view.station = 1 - (view.station || 0);
  }
  // No rider can be caught between a sliding leaf and the platform gate.
  if (!canCross(to) && view.x < 0.535 && view.x > -0.56) view.x = inTrain(view) ? -0.56 : 0.535;
}
export function destination(view, seconds) {
  const local = view.station || 0;
  return phase(seconds) >= changeOrigin ? local : 1 - local;
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const point = (x, z) => ({ x, z });
function line(a, b) {
  const n = Math.ceil(distance(a, b) / 0.058);
  for (let i = 1; i <= n; i++)
    if (!onQuay(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  return true;
}
// Most visitors just turn and walk along the tactile strip. For those behind
// a bench or pillar, find a short walk round it, then remove redundant turns.
export function platformPath(from, goal) {
  if (from.x < 0.535 || line(from, goal)) return [goal];
  const grid = 0.13;
  const queue = [{ ...from, i: 0, j: 0 }],
    visited = new Set([0]);
  for (let n = 0; n < queue.length; n++) {
    const p = queue[n];
    if (line(p, goal)) {
      const points = [goal];
      for (let q = p; q.prev; q = q.prev) if (!line(q.prev, points[0])) points.unshift(point(q.x, q.z));
      return points;
    }
    for (const [di, dj] of [
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 0],
    ]) {
      const i = p.i + di,
        j = p.j + dj,
        id = i + 128 * j;
      if (visited.has(id)) continue;
      visited.add(id);
      const x = from.x + i * grid,
        z = from.z + j * grid;
      if (onQuay(x, z)) queue.push({ x, z, i, j, prev: p });
    }
  }
  return [];
}

export function aisle(view, time) {
  const z = view.z - timetable(time).z + trainStop;
  const gate = stops[nearestDoor(z)];
  // Pass to the right of standing commuters, then centre on the sill.
  return Math.abs(z - gate) < 0.43
    ? [point(-1.023, gate + 0.286)]
    : [point(-1.22, z), point(-1.22, gate), point(-1.023, gate + 0.286)];
}
export function rideView(station = 0, time = 30) {
  return {
    x: -1.73,
    z: stops[1] - 0.023 + timetable(time).z - trainStop,
    yaw: 2.762,
    pitch: -0.071,
    fov: 72,
    height: 1.6,
    station,
  };
}

const fromDoor = 2.335;
const seaAngle = 1.202;
export function windowView(station, time) {
  return {
    ...rideView(station, time),
    x: -1.237,
    z: stops[0] - fromDoor + timetable(time).z - trainStop,
    yaw: seaAngle,
    pitch: -0.019,
    focus: 1,
  };
}
// The visitor leans from the aisle towards the centre of a wide pane. Keep
// the feet in the simulation's coordinate system so manual motion, the
// tunnel rebase and the arrival path all start from the actual position.
export function lookout(view, time) {
  const focus = inTrain(view) ? view.focus || 0 : 0;
  if (focus === 0) return view;
  const local = view.z - timetable(time).z + trainStop;
  const i = nearestDoor(local);
  const direction = i % 3 === 2 ? 1 : -1;
  const target = stops[i] + direction * fromDoor;
  const lean = focus * (1 - smooth(Math.abs(local - target) / 0.55));
  return {
    ...view,
    x: view.x + Math.min(0, -2.14 - view.x) * lean,
    z: view.z + direction * 0.397 * lean,
    height: view.height - 0.144 * lean,
  };
}
export const trainViews = ['L’allée', 'La mer', 'Les portes'];
export function orientation(view, time, index) {
  const local = view.z - timetable(time).z + trainStop;
  const door = stops[nearestDoor(local)];
  if (index === 1) {
    const first = nearestDoor(local) % 3 !== 2;
    const offset = Math.abs(door - local) < 0.72 ? 0.815 : Math.PI * 0.5 - seaAngle;
    return { yaw: Math.PI * 0.5 + (first ? -offset : offset), pitch: -0.019 };
  }
  if (index === 2) return { yaw: Math.atan2(view.x - 0.48, local - door), pitch: -0.11 };
  const towardFront = local < stops[nearestDoor(local) < 3 ? 1 : 4];
  return { yaw: towardFront ? Math.PI - 0.106 : 0.106, pitch: -0.12 };
}

// A request is a walk through the same physical opening as manual controls.
// Each path stays in its native frame until the velocity of the car is zero.
export class Journey {
  guide = null;
  booked = false;
  arrived = false;
  look = null;
  scenic = 0;
  window = false;
  cancel() {
    this.guide = null;
    this.look = null;
    this.scenic = 0;
    this.window = false;
  }
  reset() {
    this.cancel();
    this.booked = false;
    this.arrived = false;
  }
  start(view, time) {
    if (this.guide || this.booked) {
      this.cancel();
      this.booked = false;
      return time;
    }
    this.look = null;
    const t = phase(time);
    if (inTrain(view)) {
      if (!this.arrived || t >= 14.95) this.booked = true;
      else this.exit(view, time);
    } else {
      // When the previous train has already left, meet the next service.
      if (t >= 14.95 && t < cycle - 7) time += cycle - t - 4.4;
      const i = nearestDoor(view.z),
        z = stops[i];
      const wait = point(0.81, z + (view.z >= z ? 0.947 : -0.947));
      const here = view.x < 0.535;
      const queue = here ? [] : platformPath(view, wait);
      // Step away from the door and into the aisle. Leave the sill
      // clear for a later traveller and give the rider a window view.
      const place = z + (i % 3 === 2 ? fromDoor : -fromDoor);
      this.guide = {
        boarding: true,
        i,
        queue,
        manualLook: false,
        path: [...(!here ? [point(0.689, z)] : []), point(-0.7, z), point(-1.237, z), point(-1.237, place)],
      };
    }
    return time;
  }
  exit(view, time) {
    const z = view.z - timetable(time).z + trainStop;
    const i = nearestDoor(z),
      gate = stops[i];
    this.scenic = 0;
    this.window = false;
    this.booked = false;
    this.guide = {
      boarding: false,
      i,
      manualLook: false,
      queue: aisle(view, time),
      path: [point(0.716, gate), point(1.97, gate), point(2.15, gate + 0.81)],
    };
  }
  face(view, time, index) {
    this.scenic = 0;
    this.window = index === 1;
    this.look = orientation(view, time, index);
    if (this.guide) this.guide.manualLook = true;
  }
  turn() {
    this.look = null;
    this.scenic = 0;
    this.window = false;
    if (this.guide) this.guide.manualLook = true;
  }
  advance(view, time, dt) {
    const t = phase(time);
    // Let the doors hold briefly for a traveller coming from the far end.
    if (this.guide && t >= 14.81 && t < 14.96 && (this.guide.boarding ? view.x > -0.6 : view.x < 0.535))
      dt = 0;
    const next = time + dt;
    transit(view, time, next);
    const p = phase(next);
    if (p >= 18 && p < cycle - 4.5) this.arrived = false;
    if (p >= cycle - 3) this.scenic = 0;
    const stopped = Math.floor(next / cycle) > Math.floor(time / cycle) && p < 14.95;
    if (inTrain(view) && (p >= cycle - 4.5 || stopped)) {
      this.arrived = true;
      if (this.booked && !this.guide && (p >= cycle - 2.75 || stopped)) this.exit(view, next);
    }
    return next;
  }
  focus(view, time, dt, reduced = false) {
    const t = phase(time);
    const target = this.window
      ? 1
      : this.scenic && !reduced
        ? smooth((t - 21.1) / 5.01) * smooth((64 - t) / 3.3)
        : 0;
    const value = view.focus || 0;
    const diff = target - value;
    view.focus = reduced || Math.abs(diff) < 0.001 ? target : value + diff * (1 - Math.exp(-dt * 5.2));
    return view.focus !== target;
  }
  guideStep(view, time, dt, reduced = false) {
    const g = this.guide;
    const t = phase(time);
    let goal = this.look;
    // Once aboard, ease the guided view from the aisle to the water.
    // Looking around, walking or changing the angle hands control back.
    if (!g && this.scenic && t >= 19 && t < cycle - 3 && !reduced) {
      const along = this.scenic === 1 ? 0.106 : Math.PI - 0.106;
      const pan = smooth((t - 19) / 6.1);
      goal = { yaw: along + (seaAngle - 0.106) * pan * this.scenic, pitch: -0.115 + 0.096 * pan };
    }
    if (g) {
      const target = stops[g.i];
      const offset = inTrain(view) ? timetable(time).z - trainStop : 0;
      const queue = g.queue.length > 0;
      const list = queue ? g.queue : g.path;
      const open = canCross(time);
      // The first entrance has a longer queue. Let people alight first.
      const ready = g.boarding
        ? view.station
          ? g.i === 0
            ? 10.95
            : 9.33
          : g.i === 0
            ? 10.45
            : 9.15
        : 2.01;
      const allowed =
        queue ||
        (g.boarding ? view.x <= -0.56 : view.x >= 0.535) ||
        (open && (t >= ready || (view.x < 0.535 && view.x > -0.56)));
      const step = list[0],
        dx = step.x - view.x,
        dz = step.z + offset - view.z;
      const d = Math.hypot(dx, dz);
      if (allowed) {
        const dist = Math.min(d, dt * (queue && d > 5 ? 2.62 : 1.681));
        if (d > 0) {
          view.x += (dx * dist) / d;
          view.z += (dz * dist) / d;
        }
        if (dist >= d - 1e-7) list.shift();
      }
      if (!g.manualLook) {
        const far = Math.abs(view.z - target - offset) > 1.65;
        const yaw = far
          ? Math.atan2(-dx, -dz)
          : Math.atan2(view.x - (g.boarding ? -2.76 : 3.5), view.z - target - offset);
        goal = { yaw, pitch: far ? -0.096 : -0.159 };
        if (g.boarding && view.x < -0.23)
          goal = { yaw: g.i % 3 === 2 ? Math.PI - 0.106 : 0.106, pitch: -0.115 };
        if (!g.boarding)
          goal = { yaw: Math.atan2(view.x - 0.35, view.z - offset - target - 0.286), pitch: -0.095 };
        if (!g.boarding && view.x > 0.8) goal = { yaw: view.z < -17 ? -Math.PI + 0.17 : 0.08, pitch: -0.043 };
      }
      if (!g.path.length) {
        this.guide = null;
        if (!g.manualLook) {
          this.look = goal;
          if (g.boarding) this.scenic = g.i % 3 === 2 ? -1 : 1;
        }
        this.arrived = false;
      }
    }
    if (goal) {
      const diff = goal.yaw - view.yaw,
        turn = Math.atan2(Math.sin(diff), Math.cos(diff));
      const fraction = reduced ? 1 : 1 - Math.exp(-dt * 5.2);
      view.yaw += turn * fraction;
      view.pitch += (goal.pitch - view.pitch) * fraction;
      if (Math.abs(turn) < 0.001 && Math.abs(goal.pitch - view.pitch) < 0.001) this.look = null;
    }
  }
  info(view, time) {
    const aboard = inTrain(view),
      t = phase(time);
    const stop = stations[view.station || 0];
    const end = stations[destination(view, time)];
    const incoming = t >= cycle - 4.5;
    const approach = aboard && (this.arrived || incoming) && (t < 14.95 || incoming);
    const remaining = Math.ceil(cycle - t);
    let action = aboard
      ? approach
        ? 'Descendre'
        : 'Descendre à ' + end.name
      : t >= 14.95 && t < cycle - 7
        ? 'Prochain train'
        : 'Monter à bord';
    if (this.booked) action = 'Descente prévue';
    if (this.guide) action = this.guide.boarding ? 'Montée en cours' : 'Descente en cours';
    return {
      aboard,
      approach,
      action,
      stop,
      end,
      remaining,
      skip: aboard && t >= 18 && t < cycle - 8,
      progress: chainage(time) / routeLength,
      rolling: t >= 18,
      active: !!(this.booked || this.guide),
    };
  }
}
