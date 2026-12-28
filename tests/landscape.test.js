import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Batch } from '../geometry.js';
import { datum, highlands, cuttings, summit } from '../landscape.js';
import { course, fishingBoat, inlet } from '../inlet.js';
import { sailboats } from '../seaside.js';
import { Journey, windowView, lookout, transit } from '../journey.js';
import { carPitch, changeOrigin, inCar, inTrain, stops, timetable, trainStop } from '../walk.js';

function validate(data) {
  const count = data.pos.length / 3;
  assert.ok(count > 0);
  assert.equal(data.norms.length, data.pos.length);
  assert.equal(data.tint.length, data.pos.length);
  assert.equal(data.props.length, count * 2);
  assert.equal(data.uvs.length, count * 2);
  assert.equal(data.indices.length % 3, 0);
  assert.ok(data.indices.every((n) => Number.isInteger(n) && n >= 0 && n < count));
  for (const attr of [data.pos, data.norms, data.tint, data.props, data.uvs]) {
    assert.ok(attr.every(Number.isFinite));
  }
}

test('Les deux niveaux de détail conservent le sommet et dégagent la voie', () => {
  for (const mobile of [false, true]) {
    const hills = new Batch(),
      leaves = new Batch();
    highlands(hills, leaves, mobile);
    validate(hills);
    validate(leaves);
    let top = -Infinity;
    for (let i = 0; i < hills.pos.length; i += 3) {
      const [x, y, z] = hills.pos.slice(i, i + 3);
      assert.ok(Math.abs(x + 1.67) > 3);
      if (y > top) {
        top = y;
        assert.ok(Math.hypot(x - summit.x, z - summit.z) < 17);
      }
    }
    assert.ok(Math.abs(top - summit.y) < 2);
    assert.ok(leaves.uvs.every((n) => n >= 0 && n <= 1));
  }
});

test('Les falaises et les arbres des deux entrées du tunnel laissent passer la rame', () => {
  const rocks = new Batch(),
    forest = new Batch();
  cuttings(rocks, forest);
  for (const item of [rocks, forest]) {
    validate(item);
    for (let i = 0; i < item.pos.length; i += 3) {
      const [x, y] = item.pos.slice(i, i + 2);
      if (y > -1.21 && y < 4.64) assert.ok(Math.abs(x + 1.67) > 1.65);
    }
  }
});

test('Chaque triangle du rivage est visible dans un seul secteur et partage ses sommets avec les reflets', () => {
  const bank = new Batch(),
    leaves = new Batch();
  inlet(bank, leaves, () => {});
  validate(bank);
  validate(leaves);
  const group = bank.sectors(null, 97, 86);
  const mirror = group.clone();
  const triangles = (indices) => {
    const groups = [];
    for (let i = 0; i < indices.length; i += 3)
      groups.push([indices[i], indices[i + 1], indices[i + 2]].join('/'));
    return groups;
  };
  assert.deepEqual(
    group.children.flatMap((m) => triangles(m.geometry.index.array)).sort(),
    triangles(bank.indices).sort(),
  );
  for (const [i, child] of group.children.entries()) {
    const geo = child.geometry;
    assert.equal(geo.attributes.position, group.children[0].geometry.attributes.position);
    assert.equal(geo, mirror.children[i].geometry);
    const { center, radius } = geo.boundingSphere;
    for (const n of geo.index.array) {
      const p = bank.pos;
      assert.ok(Math.hypot(p[3 * n] - center.x, p[3 * n + 1] - center.y, p[3 * n + 2] - center.z) < radius);
    }
    geo.dispose();
  }
});

test('La barque avance dans le sens de sa proue sans couper les mouillages ni le torii', () => {
  const boat = new Batch();
  fishingBoat(boat);
  validate(boat);
  const fleet = sailboats();
  const heights = boat.pos.filter((_, i) => i % 3 === 1).map((y) => datum + y);
  assert.ok(Math.min(...heights) < datum && Math.max(...heights) > datum);
  for (let i = 0; i <= 635; i++) {
    const t = i * 0.092;
    const { x, z, yaw } = course(t),
      next = course(t + 0.001);
    const dx = next.x - x,
      dz = next.z - z;
    assert.ok(Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < 0.000001);
    assert.ok(dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0);
    for (const moored of fleet) assert.ok(Math.hypot(x - moored.x, z - moored.z) > 4.95);
    assert.ok(z > -20 && x < -9);
  }
});

test('Les six cadrages côté mer gardent les pieds dans l’allée et la tête dans la bonne voiture', () => {
  for (const [i, gate] of stops.entries()) {
    const t = 26.1;
    const view = windowView(0, t);
    view.z = gate + (i % 3 === 2 ? 2.335 : -2.335) + timetable(t).z - trainStop;
    const before = { ...view };
    const eye = lookout(view, t);
    assert.deepEqual(view, before);
    assert.ok(eye.x < view.x);
    assert.ok(inCar(eye.x, eye.z - timetable(t).z + trainStop));
    assert.equal(Math.floor((timetable(t).z - eye.z) / carPitch), Math.floor(i / 3));
    transit(view, t, changeOrigin);
    const after = lookout(view, changeOrigin);
    assert.equal(view.station, 1);
    assert.ok(Math.abs(after.z - timetable(changeOrigin).z - eye.z + timetable(t).z) < 1e-6);
  }
});

test('Le visiteur peut quitter la vue sur la baie, reprendre la marche et descendre à Minami', () => {
  const trip = new Journey();
  let time = 26.1;
  const view = windowView(0, time);
  trip.face(view, time, 1);
  trip.focus(view, time, 0.03, true);
  assert.equal(view.focus, 1);
  trip.turn();
  trip.focus(view, time, 0.03, true);
  assert.equal(lookout(view, time), view);
  trip.start(view, time);
  time = trip.advance(view, time, 33.4);
  for (let i = 0; i < 190; i++) {
    time = trip.advance(view, time, 0.075);
    trip.guideStep(view, time, 0.075);
    trip.focus(view, time, 0.075);
  }
  assert.equal(view.station, 1);
  assert.ok(!inTrain(view));
  assert.equal(view.focus, 0);
});
