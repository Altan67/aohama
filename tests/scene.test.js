import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Batch } from '../geometry.js';
import { stops, trainStop } from '../walk.js';
import { seaside, sailboats } from '../seaside.js';
import { station } from '../station.js';
import { shelter, downpour } from '../weather.js';
import { Vector3 } from '../three.js';
import { train, wiperRig, wipe } from '../train.js';
import { waveHeight, waterline } from '../atmosphere.js';

for (const create of [seaside, station, train]) {
  test('Géométrie valide et indexée pour ' + create.name, () => {
    const batch = new Batch();
    create(batch, () => {});
    const geo = batch.mesh(null).geometry;
    const count = geo.attributes.position.count;
    assert.ok(count > 0);
    for (const attr of Object.values(geo.attributes)) {
      assert.equal(attr.count, count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    assert.equal(geo.index.count % 3, 0);
    assert.ok(geo.index.array.every((v) => v >= 0 && v < count));
    geo.dispose();
  });
}

test('Les parties mobiles ont des vitres et des portillons de chaque côté de chaque entrée', () => {
  const gates = [new Batch(), new Batch()];
  const leaves = gates.map(() => ({ solid: new Batch(), glass: new Batch() }));
  const windows = new Batch();
  station(new Batch(), () => {}, gates);
  train(new Batch(), () => {}, windows, leaves);
  assert.ok(windows.indices.length > 0);
  for (const [i, dir] of [-1, 1].entries()) {
    const sections = [gates[i], leaves[i].solid, leaves[i].glass];
    for (const entry of sections) {
      assert.ok(entry.pos.length > 0 && entry.pos.every(Number.isFinite));
      const zs = entry.pos.filter((v, j) => j % 3 === 2);
      for (const z of stops) {
        const center = entry === gates[i] ? z : z - trainStop;
        assert.ok(zs.some((v) => (v - center) * dir > 0 && (v - center) * dir < 0.87));
        assert.ok(zs.every((v) => (v - center) * dir > -0.001 || Math.abs(v - center) > 0.87));
      }
    }
  }
});
test('Les quatre voiliers pivotent autour de leur propre ligne de flottaison', () => {
  const fleet = sailboats();
  assert.equal(fleet.length, 4);
  for (const { geometry, x, z, scale, heading } of fleet) {
    assert.ok(geometry.pos.every(Number.isFinite));
    const heights = geometry.pos.filter((v, j) => j % 3 === 1);
    assert.ok(Math.min(...heights) < 0 && Math.max(...heights) > 0);
    // Sample a minute of swell. The water at midships must stay between
    // the keel and the deck relative to the moving hull.
    const samples = Array.from({ length: 720 }, (_, i) => {
      const time = i / 12;
      const pose = waterline(x, z, heading, scale * 2.39, scale * 0.59, time);
      const level = waveHeight(x, z, time) - pose.height;
      assert.ok(level > -0.24 * scale && level < 0.135 * scale);
      assert.ok(Math.abs(pose.pitch) < 0.1 && Math.abs(pose.roll) < 0.1);
      return pose.height;
    });
    assert.ok(Math.min(...samples) < -0.04 && Math.max(...samples) > 0.04);
  }
});

test('L’abri est délimité par les quatre bords de la toiture', () => {
  assert.equal(shelter(2.31, 7.3), 1);
  assert.equal(shelter(1.71, -30), 0);
  assert.equal(shelter(2.87, 26), 0);
  assert.equal(shelter(0.11, 0), 0);
  assert.equal(shelter(6, 0), 0);
  assert.ok(shelter(0.554, 0) < shelter(1.16, 0));
});
test('Les balais restent sur les deux pare-brise et reviennent au repos', () => {
  const rig = wiperRig(null);
  assert.equal(rig.length, 2);
  assert.equal(wipe(0, 1), wipe(1.86, 1));
  assert.equal(wipe(0.75, 0), wipe(0, 0));
  for (let i = 0; i < 225; i++) {
    const t = i * 0.01;
    const a = wipe(t, 1);
    assert.ok(Math.abs(a - wipe(t + 2.25, 1)) < 0.00001);
    for (const blade of rig) {
      blade.rotation.z = a;
      blade.updateMatrix();
      const bounds = blade.geometry.attributes.position;
      for (let j = 0; j < bounds.count; j++) {
        const point = new Vector3().fromBufferAttribute(bounds, j).applyMatrix4(blade.matrix);
        assert.ok(Math.abs(point.x - blade.position.x) < 0.389);
        assert.ok(point.y >= 1.32 && point.y < 2.34);
      }
    }
  }
});
test('La pluie utilise des positions déterministes et une géométrie plus légère sur mobile', () => {
  const rain = downpour({}, false),
    mobile = downpour({}, true),
    repeat = downpour({}, true);
  assert.deepEqual(mobile.geometry.attributes.position.array, repeat.geometry.attributes.position.array);
  assert.ok(rain.geometry.index.count > mobile.geometry.index.count);
  for (const drop of [rain, mobile, repeat]) {
    assert.ok(drop.geometry.index.array.every((v) => v < drop.geometry.attributes.position.count));
    assert.equal(drop.material.depthWrite, false);
    drop.geometry.dispose();
    drop.material.dispose();
  }
});
