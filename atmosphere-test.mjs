import assert from "node:assert/strict";
import * as T from "three";
import { weather, litter, driftClouds, cloudBanks } from "./atmosphere.js";
import { trees, groundCover } from "./nature.js";
import { shieldKnock } from "./shield-impact.mjs";
import { turf, track, scatter } from "./terrain.js";

// Check the dry impact before playback pitch, panning and master gain.
const ctx = { createBuffer: (_, count) => {
  const data = new Float32Array(count);
  return {getChannelData: () => data};
}};
const tails = [1, 2, 3].map(tier => {
  const audio = shieldKnock(ctx, tier).getChannelData(0);
  assert.ok(audio.every(s => Math.abs(s) < 1));
  assert.ok(audio.some(s => Math.abs(s) > 0.5));
  assert.ok(Math.abs(audio.at(-1)) < 0.001);
  return audio.slice(3600).reduce((sum, s) => sum + s*s, 0);
});
assert.ok(tails[1] > tails[0] && tails[2] > tails[1]);
const u = (value) => ({ value });
const lights = {
  zenith: u(new T.Color()),
  horizon: u(new T.Color()),
  sunDir: u(new T.Vector3()),
  solar: u(new T.Vector3()),
  wind: u(new T.Vector4()),
  daylight: u(0),
  morning: u(0),
  clockTime: u(0),
};
const lamp = new T.Color(),
  wind = lights.wind.value;
const sample = (t, h) => {
  const { dir, alt, daylight, warm } = weather(lights, t, h, lamp);
  assert.ok(dir.y > 0);
  for (const v of [lights.solar.value, dir])
    assert.ok(Math.abs(v.length() - 1) < 1e-8);
  return [
    alt,
    daylight,
    warm,
    lights.morning.value,
    ...lamp,
    ...lights.horizon.value,
    ...lights.zenith.value,
    ...dir,
    ...lights.solar.value,
  ];
};
let prev = sample(0, 0);
for (let tick = 1; tick <= 14400; tick++) {
  const next = sample(tick / 60, (tick / 600) % 24);
  assert.ok(
    next.every((n, i) => Math.abs(n - prev[i]) < 0.009),
    "Light discontinuity at tick " + tick,
  );
  prev = next;
}
assert.ok(sample(0, 6.5)[3] > 0.95);
assert.equal(sample(0, 12)[1], 1);
assert.equal(sample(0, 0)[1], 0);
assert.equal(sample(0, 23)[3], 0);
const scene = new T.Scene();
// Stub out the draw call but use the real shader uniforms.

const clouds = cloudBanks(
  Array.from({ length: 12 }, (_, k) => [k, 15, 5, 2, 2, 2, 0xffffff]),
  (items, parent, casts, material) => ({ material }),
  scene,
);
function drift(t) {
  const { dir, daylight, warm } = weather(lights, t, 7, lamp);
  driftClouds(clouds, wind, lights.horizon.value, daylight, warm, dir, lamp);
  return clouds.map((m) => m.material.uniforms.offset.value.clone());
}
const start = drift(0),
  end = drift(5);
assert.ok(end[0].distanceTo(start[0]) > end[1].distanceTo(start[1]));
assert.ok(end[1].distanceTo(start[1]) > 0.15);
const ground = () => 0;
let seed = 0;
const { tree, grove } = trees({
  box: () => {},
  solid: () => {},
  ground,
  rand: () => scatter(seed++, 31),
});
for (let i = 0; i < 30; i++)
  tree(4 * Math.cos(i), 4 * Math.sin(i), 7, !!(i % 2));
const drop = litter(scene, grove, ground),
  pool = scene.children.at(-1);
const sampleLeaves = (t, q) => {
  sample(t, 10);
  drop(t, wind, 0, 0, q);
  return pool.instanceMatrix.array.slice(0, pool.count * 16);
};
const leaves = sampleLeaves(1, 0);
assert.ok(leaves.length && leaves.length <= 16 * 12);
assert.notDeepEqual(sampleLeaves(1.4, 0), leaves);
assert.deepEqual(sampleLeaves(1, 0), leaves);
drop(3, wind, 30, 30, 3);
assert.equal(pool.count, 0);
function plot() {
  const styles = new Uint8Array(32 * 32).fill(turf),
    idx = (x, z) => x * 32 + z;
  for (let z = 0; z < 32; z++) styles[idx(5, z)] = track;
  const blocks = [];
  groundCover({
    box: (...args) => blocks.push(args),
    land: ground,
    can: () => true,
    idx,
    styles,
    grove: [],
    hallFloors: [[16, 16]],
    towns: [],
    x0: 0,
    z0: 0,
    size: 32,
    depth: 32,
  });
  return blocks;
}
const plants = plot();
assert.ok(plants.length > 100);
assert.deepEqual(plants, plot());
for (const [x, , z] of plants) {
  assert.notEqual(Math.round(x), 5);
  assert.ok(Math.abs(x - 16) > 3 || Math.abs(z - 16) > 4);
}
console.log(
  "Time, sky, cloud drift, leaf motion, deterministic plants and path clearance passed",
);
