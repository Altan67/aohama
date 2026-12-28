// Distances in metres, with the rails parallel to Z and the sea to the west.
export const views = [
  { name: 'Le quai', x: 1.09, z: 8.312, yaw: 0.042, pitch: -0.017, fov: 59 },
  { name: 'La baie', x: 0.8, z: 17.2, yaw: 1.147, pitch: 0.043, fov: 58 },
  { name: 'La gare', x: 1.87, z: -14.72, yaw: Math.PI + 0.15, pitch: -0.035, fov: 63 },
  { name: 'Les portes', x: 3.44, z: -2.191, yaw: 1.204, pitch: -0.181, fov: 67 },
];

export function viewpoint(index, aspect, station = 0) {
  const view = { ...views[index], height: 1.6 };
  if (station && index === 1) Object.assign(view, { x: 0.856, z: 10.518, yaw: 1.591, pitch: 0.186, fov: 57 });
  // Give the overhead sign and the nose of the train more room in portrait.
  if (index === 0 && aspect < 1.16) {
    const t = clamp((1.16 - aspect) / 0.7, 0, 1);
    view.x -= 0.13 * t;
    view.z += 0.42 * t;
    view.yaw -= 0.036 * t;
    view.pitch += 0.034 * t;
  }
  if (index === 3 && aspect < 1.12) {
    const t = clamp((1.12 - aspect) / 0.63, 0, 1);
    view.yaw += 0.084 * t;
    view.pitch += 0.028 * t;
    view.x += 0.216 * t;
  }
  return view;
}

export const exits = [12.04, -22.39];
export const posts = [-25, -19, -13, -7, -1, 5, 11, 17, 23];
export const benches = [-16, -4, 8, 20];
export const machines = [-10, 1.3, 14];
export const kiosks = [-4.427, 19.738];
const obstacles = [
  ...exits.flatMap((z) =>
    [-1, 1].map((side) => [4.97, 5.3, z + side * 0.824 - 0.103, z + side * 0.824 + 0.103]),
  ),
  ...posts.map((z) => [3.33, 3.8, z - 0.24, z + 0.24]),
  ...benches.map((z) => [2.96, 3.88, z - 1.42, z + 1.42]),
  ...machines.map((z) => [3.55, 4.52, z - 1.15, z + 1.713]),
  [3.297, 3.588, 5.206, 5.422], // Folded umbrella
  ...kiosks.map((z) => [3.95, 5.25, z - 3.66, z + 3.66]),
];
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function onQuay(x, z) {
  return (
    x >= 0.535 &&
    x <= 4.95 &&
    z >= -35.28 &&
    z <= 28.4 &&
    !obstacles.some(([x1, x2, z1, z2]) => x > x1 - 0.22 && x < x2 + 0.22 && z > z1 - 0.22 && z < z2 + 0.22)
  );
}

// z is measured against the stopped train here, including when it is
// moving. The passenger saloons are separated by locked gangway doors.
export function nearestDoor(z) {
  let index = 0;
  for (let i = 1; i < stops.length; i++) if (Math.abs(z - stops[i]) < Math.abs(z - stops[index])) index = i;
  return index;
}
export function inCar(x, z) {
  if (x < -2.78 || x > -0.56) return false;
  const along = trainStop - z;
  const car = along > carPitch ? 1 : 0,
    local = along - carPitch * car;
  if (local < (car ? 0.34 : 1.425) || local > carLength - (car ? 1.425 : 0.34)) return false;
  // Leave room for knee space, grab poles, the cab partition and seat ends.
  const seats = Math.abs(Math.abs(local - carLength / 2) - 3.109) < 2.54;
  return !seats || (x >= -2.15 && x <= -1.19);
}

export const inTrain = (view) => view.x < -0.122;
export function canCross(seconds) {
  return opening(seconds) >= 0.84 && timetable(seconds).speed === 0;
}
// Resolve each axis separately so that the walker slides along the furniture.
// Divide a long frame into steps smaller than the narrowest obstacle.
export function walk(pos, side, forward, distance, neighbours = [], seconds = 0) {
  const scale = distance / Math.max(1, Math.hypot(side, forward));
  const sin = Math.sin(pos.yaw),
    cos = Math.cos(pos.yaw);
  const steps = Math.max(1, Math.ceil(distance / 0.082));
  const dx = ((side * cos - forward * sin) * scale) / steps;
  const dz = ((-forward * cos - side * sin) * scale) / steps;
  const offset = timetable(seconds).z - trainStop;
  const accessible = canCross(seconds);
  function clear(x, z) {
    if (x >= 0.535) {
      if (!onQuay(x, z)) return false;
    } else if (x <= -0.56) {
      if (!inCar(x, z - offset)) return false;
    } else if (!accessible || Math.abs(z - stops[nearestDoor(z)]) > 0.442) return false;
    return !neighbours.some((p) => {
      const r = p.seat ? 0.62 : p.train ? 0.44 : 0.49;
      const d = (x - p.x) ** 2 + (z - p.z) ** 2;
      return d < r * r && d < (pos.x - p.x) ** 2 + (pos.z - p.z) ** 2;
    });
  }
  for (let i = 0; i < steps; i++) {
    let x = clamp(pos.x + dx, -2.78, 4.95);
    if (!accessible) x = inTrain(pos) ? Math.min(x, -0.56) : Math.max(x, 0.535);
    const z = pos.x >= 0.535 ? clamp(pos.z + dz, -35.28, 28.4) : pos.z + dz;
    if (clear(x, pos.z)) pos.x = x;
    if (clear(pos.x, z)) pos.z = z;
  }
}

// Piecewise parabolas meet the straight run at equal velocity. Wrap only when
// the whole train is beyond the edge of the scene.
export const cycle = 67;
export const routeLength = 555;
export const changeOrigin = 41;
export const phase = (seconds) => ((seconds % cycle) + cycle) % cycle;
export const chainage = (seconds) =>
  timetable(seconds).z - trainStop + (phase(seconds) >= changeOrigin ? routeLength : 0);
export function timetable(seconds) {
  const t = phase(seconds);
  const stop = trainStop;
  if (t < 18) return { z: stop, speed: 0 };
  if (t < 30) return { z: stop + 0.625 * (t - 18) ** 2, speed: 1.25 * (t - 18) };
  if (t < changeOrigin) return { z: stop + 90 + 15 * (t - 30), speed: 15 };
  if (t < 55) return { z: stop - 90 + 15 * (t - 55), speed: 15 };
  return { z: stop - 0.625 * (cycle - t) ** 2, speed: 1.25 * (cycle - t) };
}

// Two cars share the same platform. Positions of the painted guides, gates,
// and sliding leaves come from the same three door centres per carriage.
export const trainStop = -1.32;
export const carLength = 16.48;
export const carPitch = carLength + 0.382;
export const trainLength = carLength + carPitch;
export const doorCentres = [1.947, 8.214, 14.481];
export const stops = [0, 1].flatMap((car) =>
  doorCentres.map((offset) => trainStop - car * carPitch - offset),
);
export function opening(seconds) {
  const t = phase(seconds);
  const slide = clamp(Math.min((t - 0.75) / 1.44, (16.78 - t) / 1.82), 0, 1);
  return slide * slide * (3 - 2 * slide);
}
