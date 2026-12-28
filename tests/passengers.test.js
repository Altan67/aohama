import { test } from 'node:test';
import assert from 'node:assert/strict';
import { travellers, positionAt, crowdAt } from '../commute.js';
import { skeleton, animate } from '../passengers.js';
import { costume } from '../tailor.js';
import { stops, timetable, opening, cycle, walk, views } from '../walk.js';
import { Vector3 } from '../three.js';

const boarding = travellers.filter((p) => p.role === 'board');
const alighting = travellers.filter((p) => p.role === 'exit');
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

test('Les six portes laissent sortir les voyageurs avant l’embarquement', () => {
  const flows = stops.map(() => []);
  for (const person of [...boarding, ...alighting]) {
    const z = stops[person.via];
    let last = positionAt(person, 0);
    const on = person.role === 'board';
    assert.ok(on ? last.x > 1.17 : last.train);
    let crossings = 0;
    for (let i = 1; i <= 1800; i++) {
      const t = i / 100,
        p = positionAt(person, t);
      if (!p) break;
      if (p.x > -0.45 && p.x < 0.42) {
        assert.equal(opening(t), 1);
        assert.equal(timetable(t).speed, 0);
        assert.ok(Math.abs(p.z - z) < 0.31);
      }
      if (p.x * last.x <= 0 && last.x !== 0) {
        crossings++;
        assert.equal(p.x < 0, on);
        flows[person.via].push({ t, on });
      }
      last = p;
    }
    assert.equal(crossings, 1, person.style);
    assert.equal(last.train, on);
  }
  for (const list of flows) {
    const first = Math.min(...list.filter((e) => e.on).map((e) => e.t));
    const last = Math.max(...list.filter((e) => !e.on).map((e) => e.t));
    assert.ok(Number.isFinite(first) && Number.isFinite(last) && first - last > 0.95);
  }
});

test('Chaque passager reste dans sa voiture pendant le roulage', () => {
  for (const person of travellers) {
    const arriving = person.role === 'exit' || person.role === 'rider';
    const departing = person.role === 'board' || person.role === 'rider';
    for (const [t0, t1, inside] of [
      [62, 66.1, arriving],
      [18, 26.5, departing],
    ]) {
      const a = positionAt(person, t0),
        b = positionAt(person, t1);
      if (!inside) continue;
      assert.ok(a.train && b.train);
      const delta = timetable(t1).z - timetable(t0).z;
      assert.ok(Math.abs(b.z - a.z - delta) < 1e-8);
      assert.equal(a.x, b.x);
    }
  }
});

test('La relève se fait derrière les sorties ou au-delà du quai. Les files se reforment sans saut', () => {
  for (const person of travellers) {
    let prev = positionAt(person, 0);
    for (let f = 1; f <= cycle * 30; f++) {
      const p = positionAt(person, f / 30);
      if (p && prev) {
        const inTrain = p.train && prev.train;
        if (!inTrain) assert.ok(distance(p, prev) < 0.064, person.style + ' ' + f);
      } else if (p || prev) {
        const visible = p || prev;
        assert.ok(visible.x > 6.49 || Math.abs(visible.z) > 80);
      }
      prev = p;
    }
    const a = positionAt(person, -0.00001),
      b = positionAt(person, 0.00001);
    assert.ok(distance(a, b) < 0.00001);
    assert.ok(Math.abs(Math.cos(a.yaw) - Math.cos(b.yaw)) < 0.00001);
    assert.deepEqual(positionAt(person, cycle), positionAt(person, 0));
  }
});

test('Les trajets ne se croisent pas au même instant, y compris au niveau des sorties', () => {
  for (let f = 0; f < cycle * 24; f++) {
    const points = travellers.map((person) => positionAt(person, f / 24)).filter(Boolean);
    for (let i = 0; i < points.length; i++) {
      for (let j = 0; j < i; j++) assert.ok(distance(points[i], points[j]) > 0.54);
    }
  }
});

test('Les pieds se posent sur les dalles ou le plancher, jamais dans le vide', () => {
  for (const person of [...boarding, ...alighting]) {
    let planted = 0;
    for (let f = 0; f < 18 * 60; f++) {
      const pose = positionAt(person, f / 60);
      if (!pose || !pose.weight) continue;
      for (const foot of pose.feet) {
        if (foot.x > -0.334 && foot.x < 0.04) assert.ok(foot.y > 0.06, person.style);
        if (foot.roll !== 0) continue;
        if (Math.abs(foot.y - 0.009) < 1e-6) {
          assert.ok(foot.x > 0.07);
          planted++;
        }
        if (Math.abs(foot.y - 0.141) < 1e-6) {
          assert.ok(foot.x < -0.34);
          planted++;
        }
      }
    }
    assert.ok(planted > 50);
  }
});

test('Les quinze articulations suivent les chevilles et gardent les proportions des jambes', () => {
  const bones = skeleton();
  for (const person of travellers) {
    for (let i = 0; i < 68 * 8; i++) {
      const t = i / 8,
        p = positionAt(person, t);
      if (!p) continue;
      const feet = animate(bones, person, p, t);
      assert.equal(bones.length, 15);
      for (const m of bones) assert.ok(m.elements.every(Number.isFinite));
      for (const [leg, foot] of feet.entries()) {
        const x = leg ? 0.09 : -0.09;
        const thigh = 3 + leg * 3;
        const knee = new Vector3(x, 0.51, 0).applyMatrix4(bones[thigh]);
        const ankle = new Vector3(x, 0.08, 0).applyMatrix4(bones[thigh + 1]);
        assert.ok(Math.abs(knee.distanceTo(ankle) - 0.43) < 1e-6);
        assert.ok(ankle.distanceTo(new Vector3(foot.x, foot.y, foot.z)) < 0.003, person.style);
      }
    }
  }
});

test('Les tenues et accessoires sont des volumes indexés avec des poids de déformation valides', () => {
  for (const style of new Set(travellers.map((t) => t.style))) {
    const geometry = costume(style);
    const { position, joint } = geometry.attributes;
    for (const attr of Object.values(geometry.attributes)) {
      assert.equal(attr.count, position.count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    for (let i = 0; i < joint.count; i++) {
      for (const j of [joint.getX(i), joint.getY(i)]) assert.ok(Number.isInteger(j) && j >= 0 && j < 15);
      assert.ok(joint.getZ(i) >= 0 && joint.getZ(i) <= 1);
    }
    assert.ok(geometry.index.count > 0 && geometry.index.count % 3 === 0);
    assert.ok(geometry.index.array.every((v) => v < position.count));
    geometry.dispose();
  }
});

test('Le visiteur ne traverse pas une personne en attente et peut reculer ou contourner la file', () => {
  const who = positionAt(boarding[0], 0);
  const pos = { x: who.x, z: who.z + 2, yaw: 0 };
  walk(pos, 0, 1, 4, [who]);
  assert.ok(pos.z - who.z >= 0.49);
  walk(pos, 0, -1, 0.3, [who]);
  assert.ok(pos.z - who.z >= 0.79);
  walk(pos, 1, 0, 0.76, [who]);
  walk(pos, 0, 1, 1.5, [who]);
  assert.ok(pos.z < who.z);
  for (const view of views)
    for (const person of travellers) assert.ok(distance(view, positionAt(person, 0)) > 0.55);
});

test('Une personne immobile devant une porte est contournée sans traverser le portillon voisin', () => {
  for (const z of stops) {
    for (const x of [0.535, 0.9, 1.4, 1.78, 2.1, 2.35]) {
      const observer = { x, z };
      for (let f = 0; f < 18 * 24; f++) {
        const now = crowdAt(f / 24, observer);
        for (let i = 0; i < now.length; i++) {
          const p = now[i];
          if (!p || p.train || !p.weight) continue;
          assert.ok(distance(p, observer) > 0.32, `${travellers[i].style} t ${f / 24} at ${x} ${z}`);
          if (p.x < 0.3) assert.ok(Math.abs(p.z - stops[travellers[i].via]) < 0.54);
          for (let j = 0; j < now.length; j++) {
            if (!now[j] || i === j) continue;
            assert.ok(distance(p, now[j]) > 0.485);
          }
        }
      }
    }
  }
});
