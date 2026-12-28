import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cycle,
  walk,
  timetable,
  viewpoint,
  views,
  opening,
  trainStop,
  trainLength,
  carPitch,
  doorCentres,
  stops,
} from '../walk.js';

test('La diagonale conserve la même vitesse et le cap détermine le déplacement', () => {
  const pos = { x: 1.5, z: 0, yaw: 0 };
  walk(pos, 1, 1, 1);
  assert.ok(Math.abs(Math.hypot(pos.x - 1.5, pos.z) - 1) < 1e-8);
  pos.yaw = Math.PI / 2;
  const x = pos.x;
  walk(pos, 0, 1, 0.75);
  assert.ok(Math.abs(pos.x - x + 0.75) < 1e-8);
});
test('Aucun pas, même très long, ne traverse la voie ou les barrières', () => {
  const pos = { x: 1, z: 0, yaw: 0 };
  walk(pos, -1, 0, 120);
  assert.equal(pos.x, 0.535);
  walk(pos, 0, 1, 80);
  assert.equal(pos.z, -35.28);
  walk(pos, 0, -1, 90);
  assert.equal(pos.z, 28.4);
  walk(pos, 1, 0, 120);
  assert.equal(pos.x, 4.95);
});
test('Banc, pilier et distributeur empêchent le passage, mais permettent de glisser', () => {
  for (const [z, limit] of [
    [-4, 2.74],
    [-1, 3.11],
    [1.3, 3.33],
  ]) {
    const pos = { x: 1.4, z, yaw: 0 };
    walk(pos, 1, 0, 4);
    assert.ok(pos.x <= limit + 0.001 && pos.x > limit - 0.125);
    walk(pos, 1, 1, 0.22);
    assert.ok(pos.x <= limit + 0.001 && pos.z < z);
  }
});
test('Les vues restent accessibles du téléphone au bureau', () => {
  for (const aspect of [0.4, 0.46, 0.9, 1, 1.6, 2.2]) {
    for (let i = 0; i < views.length; i++) {
      const v = viewpoint(i, aspect);
      const old = { ...v };
      walk(v, 1, 0, 0.05);
      assert.ok(Math.hypot(v.x - old.x, v.z - old.z) > 0.049);
    }
  }
  assert.ok(viewpoint(0, 0.45).z > viewpoint(0, 1.6).z);
});
test('Arrêt de 18 s, accélération, vitesse de croisière et freinage sont raccordés', () => {
  assert.equal(timetable(17.99).speed, 0);
  assert.equal(timetable(24).speed, 7.5);
  assert.equal(timetable(61).speed, 7.5);
  for (const t of [18, 30, 55, cycle]) {
    const a = timetable(t - 1e-5),
      b = timetable(t + 1e-5);
    assert.ok(Math.abs(a.speed - b.speed) < 0.0001);
    assert.ok(Math.abs(a.z - b.z) < 0.001);
  }
});
test('Le changement de cycle de la rame a lieu au-delà de la gare', () => {
  assert.ok(timetable(40.999).z > 250);
  assert.ok(timetable(41).z < -250);
  assert.deepEqual(timetable(1), timetable(1 + cycle));
});

test('Les portes de la rame et les portillons ne s’ouvrent qu’à l’arrêt', () => {
  assert.equal(opening(0), 0);
  assert.equal(opening(4), 1);
  assert.equal(opening(17), 0);
  for (let i = -100; i < cycle * 100; i++) {
    const t = i * 0.01;
    const amount = opening(t);
    assert.ok(amount >= 0 && amount <= 1);
    if (amount > 0) assert.equal(timetable(t).speed, 0);
    assert.ok(Math.abs(amount - opening(t + cycle)) < 1e-8);
  }
});
test('Les six entrées et les deux voitures tiennent entre les barrières du quai', () => {
  assert.ok(trainStop - trainLength > -35.58 && trainStop < 28.85);
  assert.equal(stops.length, 6);
  for (const [i, z] of stops.entries()) {
    const door = timetable(5).z - Math.floor(i / 3) * carPitch - doorCentres[i % 3];
    assert.ok(Math.abs(z - door) < 0.001);
    assert.ok(z - 1.93 > -35.58 && z + 1.93 < 28.85);
    if (i > 0) assert.ok(stops[i - 1] - z > 3.86);
  }
});
