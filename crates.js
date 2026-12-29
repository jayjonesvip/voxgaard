import * as T from "three";
import { crateSites, crateWidth, towns } from "./layout.mjs";

// Roll independently of the patrol generator, once per broken crate.
export function crateLoot(roll = Math.random()) {
  if (roll < 0.06) return "tonic";
  if (roll < 0.19) return "iron";
  if (roll < 0.35) return "bread";
  return null;
}

function boards({ x, y, z }) {
  const planks = [];
  const b = (u, h, v, ...shape) => planks.push([x + u, y + h, z + v, ...shape]);
  const dark = 0x563322,
    oak = 0xb87945,
    edge = 0xc88842;
  b(0, 0.397, 0, 0.593, 0.762, 0.593, dark);
  for (let i = -1; i <= 1; i++) {
    const d = i * 0.193;
    b(d, 0.78, 0, 0.183, 0.052, 0.587, i ? oak : 0x94603a);
    for (const s of [-1, 1]) {
      const c = i ? 0x94603a : 0x835637;
      b(d, 0.403, s * 0.3, 0.183, 0.63, 0.018, c);
      b(s * 0.3, 0.403, d, 0.018, 0.63, 0.183, c);
    }
  }
  for (const s of [-1, 1]) {
    for (const j of [-1, 1])
      b(s * 0.284, 0.398, j * 0.284, 0.092, 0.773, 0.092, oak);
    // Crossing battens distinguish these from the locked food stores.
    for (const dir of [-1, 1]) {
      const offset = s * (dir > 0 ? 0.317 : 0.331);
      b(0, 0.412, offset, 0.074, 0.75, 0.022, edge, dir * 0.67);
      b(offset, 0.412, 0, 0.022, 0.75, 0.074, edge, 0, 0, 1, 0, dir * 0.67);
    }
  }
  for (const h of [0.077, 0.746]) b(0, h, 0, 0.678, 0.096, 0.678, 0x693924);
  return planks;
}

export function createCrates({ ground, solid, mesh, clear, actors }) {
  const half = crateWidth / 2;
  const sites = crateSites.map(({ x, z, bit, town }) => {
    const y = ground(x, z),
      pad = half + 0.055;
    solid(x, z, crateWidth, crateWidth, bit);
    return {
      x,
      z,
      y,
      bit,
      town,
      bounds: new T.Box3(
        new T.Vector3(x - pad, y, z - pad),
        new T.Vector3(x + pad, y + 0.87, z + pad),
      ),
    };
  });
  // Batch by settlement so distant crates can be culled together. On a
  // change only repack positions, since the colors and finishes repeat.
  const groups = towns.map((_, town) => {
    const local = sites.filter((c) => c.town === town);
    const batch = mesh(local.flatMap(boards));
    const original = batch.instanceMatrix.array.slice();
    const count = batch.count / local.length,
      stride = count * 16;
    batch.computeBoundingSphere();
    batch.userData.detail = true;
    return (mask) => {
      let visible = 0;
      for (const [i, crate] of local.entries()) {
        if (mask & crate.bit) continue;
        batch.instanceMatrix.array.set(
          original.subarray(i * stride, (i + 1) * stride),
          visible * stride,
        );
        visible++;
      }
      batch.count = visible * count;
      batch.instanceMatrix.needsUpdate = true;
    };
  });
  function show(mask) {
    for (const update of groups) update(mask);
  }
  const ray = new T.Ray(),
    hit = new T.Vector3();
  function aim(eye, yaw, pitch, mask) {
    if (pitch > -0.15) return null;
    const f = Math.cos(pitch);
    ray.origin.copy(eye);
    ray.direction.set(Math.sin(yaw) * f, Math.sin(pitch), -Math.cos(yaw) * f);
    let best = 2.85,
      target = null;
    for (const c of sites) {
      if (
        mask & c.bit ||
        Math.abs(eye.x - c.x) > 3.3 ||
        Math.abs(eye.z - c.z) > 3.3
      )
        continue;
      if (!ray.intersectBox(c.bounds, hit)) continue;
      const d = eye.distanceTo(hit);
      if (d >= best || !clear(hit)) continue;
      best = d;
      target = c;
    }
    if (!target) return null;
    // A villager or enemy standing in front blocks the swing.
    for (const a of actors) {
      if (a.life <= 0) continue;
      const dx = a.x - eye.x,
        dz = a.z - eye.z;
      const along = dx * ray.direction.x + dz * ray.direction.z;
      if (
        along > 0 &&
        along < best * f * f &&
        Math.abs(dx * ray.direction.z - dz * ray.direction.x) < 0.33 * f
      )
        return null;
    }
    return target;
  }
  return { aim, show };
}
