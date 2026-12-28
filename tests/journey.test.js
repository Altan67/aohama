import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  views,
  walk,
  timetable,
  phase,
  canCross,
  stops,
  nearestDoor,
  trainStop,
  changeOrigin,
  chainage,
  routeLength,
  inCar,
  onQuay,
  inTrain,
  cycle,
} from '../walk.js';
import { Journey, strap, tunnel, transit, floorHeight, rideView } from '../journey.js';
import { travellers, positionAt, crowdAt } from '../commute.js';
import { Batch } from '../geometry.js';
import { harbour, portStation, connectingLine, wheel } from '../line.js';

const delta = (x, y) => assert.ok(Math.abs(x - y) < 1e-6, `${x} ≠ ${y}`);
function check(view, t) {
  const { x, z } = view;
  if (x >= 0.535) assert.ok(onQuay(x, z), `quai ${x} ${z} t=${t}`);
  else if (x <= -0.56) assert.ok(inCar(x, z - timetable(t).z + trainStop), `voiture ${x} ${z} t=${t}`);
  else {
    assert.ok(canCross(t), `porte close à ${t}`);
    assert.ok(Math.abs(stops[nearestDoor(z)] - z) < 0.444);
  }
}

test('À pied, chaque porte permet la montée et la descente dans les deux gares', () => {
  for (const station of [0, 1])
    for (const z of stops) {
      const view = { x: 1.55, z, yaw: Math.PI * 0.5, station };
      for (const t of [0, 1, 16.3, 18, 24, 49, 66.1]) {
        walk(view, 0, 1, 4, [], t);
        assert.equal(view.x, 0.535);
      }
      for (let i = 0; i < 18; i++) walk(view, 0, 1, 0.112, crowdAt(12.37, view).filter(Boolean), 12.37);
      assert.ok(inTrain(view));
      check(view, 12.37);
      transit(view, 12.37, 31);
      walk(view, 0, -1, 6, [], 31);
      assert.equal(view.x, -0.56);
      transit(view, 31, cycle + 6.6);
      assert.equal(view.station, 1 - station);
      for (let i = 0; i < 18; i++)
        walk(view, 0, -1, 0.106, crowdAt(cycle + 6.6, view).filter(Boolean), cycle + 6.6);
      assert.ok(view.x > 0.535);
      check(view, cycle + 6.6);
    }
});
test('Les sièges, la cabine, la paroi côté mer et la séparation des voitures restent solides', () => {
  for (const gate of stops) {
    const v = { x: -1.64, z: gate, yaw: 0 };
    walk(v, -1, 0, 100, [], 4);
    delta(v.x, -2.78);
    v.x = -1.64;
    walk(v, 0, -1, 100, [], 4);
    check(v, 4);
    assert.equal(Math.floor(nearestDoor(v.z) / 3), Math.floor(nearestDoor(gate) / 3));
    walk(v, 0, 1, 100, [], 4);
    check(v, 4);
    assert.equal(Math.floor(nearestDoor(v.z) / 3), Math.floor(nearestDoor(gate) / 3));
    v.z = gate + (nearestDoor(gate) % 3 === 2 ? 2 : -2);
    walk(v, 1, 0, 7, [], 4);
    assert.ok(v.x <= -1.19);
    check(v, 4);
    v.x = 1;
    walk(v, -1, 0, 5, [], 4);
    assert.ok(v.x >= 0.535);
  }
});
test('Un visiteur au seuil reste du bon côté à la fermeture', () => {
  for (const z of stops)
    for (const x of [-0.54, -0.281, -0.1, 0.008, 0.299, 0.494]) {
      const v = { x, z };
      const boarded = inTrain(v);
      transit(v, 14.9, 16.8);
      assert.equal(inTrain(v), boarded);
      check(v, 16.8);
    }
  delta(floorHeight(0.32), 0);
  delta(floorHeight(-0.47), 0.14);
});
test('Le changement de repère est dans le tunnel, sans saut dans la rame ni déplacement du quai', () => {
  const a = changeOrigin - 0.000001,
    b = changeOrigin + 0.000001;
  delta(chainage(b) - chainage(a), 0.00003);
  delta(chainage(cycle - 0.000001), routeLength);
  for (const gate of stops) {
    const v = { x: -1.74, z: gate, station: 0 },
      observer = { x: 0.72, z: gate, station: 0 };
    transit(v, 15, a);
    delta(tunnel(a, v.z), 1);
    const offset = v.z - timetable(a).z;
    transit(v, a, b);
    delta(tunnel(b, v.z), 1);
    delta(v.z - timetable(b).z, offset);
    assert.equal(v.station, 1);
    transit(observer, 15, cycle + 1);
    assert.deepEqual(observer, { x: 0.72, z: gate, station: 0 });
    transit(v, b, cycle + 1);
    delta(v.z, gate);
    transit(v, cycle + 1, cycle * 2 + 1);
    assert.equal(v.station, 0);
    delta(v.z, gate);
  }
  assert.ok(strap(20) > 0 && strap(57) < 0);
  delta(strap(cycle - 0.000001), strap(0));
});
test('Les mêmes personnes vont de leur place à la porte au prochain arrêt', () => {
  for (const departure of [0, 1]) {
    const group = travellers.filter((p) => p.role === (departure ? 'exit' : 'board'));
    for (const person of group) {
      const first = positionAt(person, 18, departure, true);
      assert.ok(first.train);
      for (const t of [19, 26, 32, 39.99, 40.99999, 41, 41.01, 49, 59, 66.999, 67]) {
        const p = positionAt(person, t, t >= changeOrigin ? 1 - departure : departure, true);
        assert.ok(p?.train, person.style + ' ' + t);
        delta(p.x, first.x);
        delta(p.z - timetable(t).z, first.z - trainStop);
        delta(Math.cos(p.yaw), Math.cos(first.yaw));
      }
      const out = positionAt(person, cycle + 7, 1 - departure, true);
      assert.ok(out.x > 0.535 && !out.train);
    }
  }
});
test('À Minami les arrivants libèrent chacune des six portes avant la montée', () => {
  const flows = stops.map(() => ({ off: -1, on: Infinity }));
  for (let i = 0; i < cycle * 25; i++) {
    const t = i / 25,
      poses = travellers.map((p) => positionAt(p, t, 1));
    for (const [k, p] of poses.entries()) {
      if (!p) continue;
      for (let j = 0; j < k; j++) {
        const q = poses[j];
        if (q) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 0.54, `${t} ${k} ${j}`);
      }
      if (Math.abs(p.x) < 0.31) {
        const { role, via } = travellers[k];
        assert.ok(canCross(t));
        assert.ok(Math.abs(p.z - stops[via]) < 0.442);
        if (role === 'board') flows[via].off = t;
        else flows[via].on = Math.min(flows[via].on, t);
      }
    }
  }
  for (const { on, off } of flows) assert.ok(off > 0 && on < 15 && on - off > 1.1);
});

test('Le guidage rejoint les six portes, même depuis le fond du quai et juste avant la fermeture', () => {
  const starts = [
    ...views,
    ...stops.map((z) => ({ x: 1.95, z })),
    { x: 4.83, z: 28.27 },
    { x: 4.8, z: -35.19 },
    { x: 4.58, z: 5.82 },
  ];
  for (const start of starts)
    for (const station of [0, 1])
      for (const initial of [0, 9.21, 14.91, 17.4, 62.88]) {
        const view = { yaw: 0, pitch: 0, ...start, station },
          trip = new Journey();
        let t = trip.start(view, initial),
          boarded = false,
          out = false;
        for (let f = 0; f < 1450; f++) {
          const dt = 0.079;
          t = trip.advance(view, t, dt);
          trip.guideStep(view, t, dt);
          check(view, t);
          if (!trip.guide && inTrain(view) && !boarded) {
            t = trip.start(view, t);
            assert.ok(trip.booked);
            boarded = true;
          }
          if (!trip.guide && boarded && !inTrain(view)) {
            assert.equal(view.station, 1 - station);
            assert.ok(phase(t) < 14.95);
            out = true;
            break;
          }
        }
        assert.ok(out, JSON.stringify({ start, initial, station, t }));
      }
});

test('La descente peut être demandée, annulée ou déclenchée à l’arrivée après une avance rapide', () => {
  const view = rideView(),
    trip = new Journey();
  trip.start(view, 30);
  assert.ok(trip.booked);
  trip.start(view, 30);
  assert.ok(!trip.booked);
  let t = trip.advance(view, 30, 29.5);
  assert.equal(view.station, 1);
  t = trip.advance(view, t, 8);
  assert.equal(trip.info(view, t).action, 'Descendre');
  trip.start(view, t);
  for (let i = 0; i < 90; i++) {
    t = trip.advance(view, t, 0.074);
    trip.guideStep(view, t, 0.074, true);
    check(view, t);
  }
  assert.ok(!trip.guide && !inTrain(view));
  assert.equal(trip.info(view, t).stop.name, 'Minami');
});

test('Voie, port, verrière et rotation des nacelles sont valides et identiques dans les reflets', () => {
  for (const build of [connectingLine, harbour, portStation]) {
    const b = new Batch();
    build(b);
    assert.ok(b.pos.length > 0 && b.pos.every(Number.isFinite));
    assert.ok(b.indices.every((i) => i >= 0 && i * 3 < b.pos.length));
  }
  const { mesh, mirror, rotate } = wheel(null);
  rotate(23);
  const a = mesh.children[1].instanceMatrix.array,
    b = mirror.children[1].instanceMatrix.array;
  assert.deepEqual(a, b);
  assert.ok(a.every(Number.isFinite));
  for (let j = 0; j < a.length; j += 16) {
    delta(a[j + 5], 1);
    assert.ok(Math.abs(Math.hypot(a[j + 13], a[j + 14]) - 15.6) < 0.00001);
  }
});
