import * as T from "three";
import {
  crateSites,
  repairIndex,
  repairCount,
  crateTowns,
  campMask,
} from "./layout.mjs";

const { sin, cos, abs, hypot, atan2, PI } = Math;
// One local hand per settlement. Keep smiths, elders and the ferry at their posts.
const hands = [6, 3, 5, 9, 15];
const beat = 0.8;
const blows = 6;

// Reveal whole planks per hammer strike. Only finished crates enter the
// collision grid. A settlement reuses the same small mesh for every job.
function frame(mesh) {
  const parts = [],
    counts = [];
  const board = (...row) => parts.push(row);
  const oak = 0xb97940,
    dark = 0x673920,
    light = 0xe1a158;
  for (let i = -1; i <= 1; i++) board(i * 0.2, 0.042, 0, 0.19, 0.08, 0.61, oak);
  board(0.04, 0.11, -0.04, 0.5, 0.046, 0.11, light, 0.04, 0.42);
  counts.push(parts.length);
  for (const x of [-0.27, 0.27])
    for (const z of [-0.27, 0.27]) board(x, 0.39, z, 0.085, 0.74, 0.085, dark);
  counts.push(parts.length);
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      board(
        0,
        0.18 + i * 0.22,
        s * 0.294,
        0.59,
        0.2,
        0.04,
        i % 2 ? oak : 0x975833,
      );
      board(
        s * 0.294,
        0.18 + i * 0.22,
        0,
        0.04,
        0.2,
        0.59,
        i % 2 ? oak : 0x975833,
      );
    }
    counts.push(parts.length);
  }
  for (let i = -1; i <= 1; i++)
    board(i * 0.2, 0.766, 0, 0.19, 0.055, 0.61, light);
  counts.push(parts.length);
  const batch = mesh(parts);
  batch.computeBoundingSphere();
  batch.name = "Crate under repair";
  batch.visible = false;
  return { batch, counts };
}

export const mallet = [
  [0, 0, 2.4, 1, 1, 8, 0x713919],
  [0, 0, 4, 0.8, 1.1, 3.8, 0xd79a52],
  [0, 0, 6, 3, 4.2, 2.6, 0x5b3829],
  [0, 0, 6, 3.1, 2.4, 2.7, 0xb3733d],
  [0, -2.1, 6, 3.1, 0.6, 2.7, 0x64707b],
  [0, 2.1, 6, 3.1, 0.6, 2.7, 0x9ba4a8],
];
export function hammerPose(a, hammer) {
  const { arm, off } = a.parts;
  const building = a.activity === "repairing crate";
  const f = building ? Math.pow(sin(PI * a.hammerPhase), 2) : 0;
  arm.rotation.set(
    building
      ? -0.2 - 0.32 * a.hammerHeight - 1.05 * f
      : -0.18 + 0.25 * sin(a.step),
    0.25,
    0,
  );
  off.rotation.set(building ? -0.8 : -0.26, 0.03, 0.09);
  hammer.rotation.x = building ? 0.34 - 0.27 * f : 0;
  a.group.rotation.x += building ? 0.22 - 0.18 * f : 0;
}
export function crateRepairs(ctx, animals) {
  const { player, actors, can, mesh, ground, steer, fx, audio } = ctx;
  const jobs = Array.from({ length: repairCount }, (_, town) => ({
    crates: crateSites.filter((c) => repairIndex(c) === town),
    site: null,
    model: null,
    point: null,
    progress: 0,
    stall: 0,
    turn: 0,
  }));
  const camps = jobs.slice(crateTowns);
  const assignments = new Map();
  let scan = 0;
  function eligible(a) {
    return (
      !a.friend &&
      a.life > 0 &&
      !a.boarding &&
      !a.raiding &&
      !a.withdraw &&
      !a.awake &&
      !a.wind &&
      !a.hit &&
      !a.warning &&
      !a.hesitate
    );
  }
  function dispatch(dt, hour) {
    if (!dt) return;
    const mask = ctx.broken() & campMask;
    if (!mask && !assignments.size) return;
    const daytime = hour >= 6 && hour < 19;
    for (const [a, job] of assignments) {
      if (!daytime || !eligible(a) || !(job.crates[0].bit & mask)) {
        assignments.delete(a);
        job.worker = null;
        job.point = null;
      }
    }
    if (!daytime || (scan -= dt) > 0) return;
    scan = 0.75;
    for (const job of camps) {
      const c = job.crates[0];
      if (!(mask & c.bit) || job.worker) continue;
      let best = null,
        range = Infinity;
      for (const a of actors) {
        if (!eligible(a) || assignments.has(a)) continue;
        const distance = hypot(a.x - c.x, a.z - c.z);
        if (distance < range) {
          range = distance;
          best = a;
        }
      }
      if (best) {
        job.worker = best;
        assignments.set(best, job);
      }
    }
  }
  function clearJob(job) {
    if (job.worker) assignments.delete(job.worker);
    job.worker = null;
    if (job.model) job.model.batch.visible = false;
    job.site = job.point = null;
    job.stall = job.turn = job.progress = 0;
  }
  function display(job) {
    if (job.progress <= 0) return;
    const { x, z } = job.site;
    const { batch, counts } = (job.model ??= frame(mesh));
    batch.position.set(x, ground(x, z), z);
    batch.count = counts[Math.min(blows - 1, Math.floor(job.progress / beat))];
    batch.visible = true;
  }
  function approach(job, a) {
    const c = job.site;
    let best = null,
      score = Infinity;
    for (let i = 0; i < 8; i++) {
      const angle = (i * PI) / 4;
      const x = c.x + sin(angle) * (i % 2 ? 1.16 : 0.96),
        z = c.z + cos(angle) * (i % 2 ? 1.16 : 0.96);
      if (
        !can(x, z, 0.36) ||
        ground(x, z) !== ground(c.x, c.z) ||
        hypot(player.x - x, player.z - z) < 0.86 ||
        actors.some(
          (b) => b !== a && b.life > 0 && hypot(b.x - x, b.z - z) < 1.03,
        )
      )
        continue;
      const rank = job.turn
        ? (i - job.turn + 8) % 8
        : hypot(x - a.x, z - a.z) + (i % 2) * 0.4;
      if (rank < score) {
        score = rank;
        best = { x, z, index: i };
      }
    }
    return best;
  }
  function vacant(c) {
    const inside = (b, r) => abs(b.x - c.x) < r && abs(b.z - c.z) < r;
    return (
      !inside(player, 0.74) &&
      !actors.some(
        (b) =>
          inside(b, 0.68) ||
          (abs(b.homeX - c.x) < 0.36 && abs(b.homeZ - c.z) < 0.36),
      ) &&
      !animals.occupies(c) &&
      !ctx.wildlifeAt(c)
    );
  }
  function tool(a) {
    if (!a.mallet) {
      const hammer = mesh(mallet, a.parts.arm, true, a.skin);
      hammer.position.set(0, -4.76, 3);
      a.mallet = hammer;
      a.gear.push(hammer);
    }
    a.working = a.gear.indexOf(a.mallet);
  }
  function routine(a, dt) {
    const job = a.friend ? jobs[a.town] : assignments.get(a);
    if (!job || (a.friend && hands[a.town] !== a.id)) return null;
    const mask = ctx.broken();
    if (job.site && !(mask & job.site.bit)) clearJob(job);
    if (!job.site) {
      if (!mask) return null;
      const next = job.crates.find((c) => mask & c.bit);
      if (!next) return null;
      job.site = next;
      job.progress = -3;
    }
    if (!dt) return null;
    const c = job.site;
    if (job.progress < 0) {
      job.progress = Math.min(0, job.progress + dt);
      return null;
    }
    if (!job.point) {
      job.point = approach(job, a);
      if (!job.point) return null;
      a.navigation = null;
    }
    a.fleeing = a.atHearth = false;
    const p = job.point,
      dx = p.x - a.x,
      dz = p.z - a.z;
    const arrived =
      hypot(dx, dz) < 0.2 && Math.max(abs(c.x - a.x), abs(c.z - a.z)) >= 0.68;
    let walking = false;
    if (!arrived) {
      a.activity = "walking";
      a.working = -1;
      const before = hypot(dx, dz);
      walking = steer(a, p.x, p.z, dt, 1.45, 0.11);
      job.stall =
        before - hypot(p.x - a.x, p.z - a.z) > dt * 0.1 ? 0 : job.stall + dt;
      if (job.stall > 2.5) {
        job.turn = (p.index + 1) % 8;
        job.point = null;
        job.stall = 0;
        a.navigation = null;
      }
      a.facing = atan2(dx, dz);
    } else {
      a.navigation = null;
      a.facing = atan2(c.x - a.x, c.z - a.z);
      job.stall = 0;
    }
    if (a.friend) tool(a);
    else if (a.duty !== "rebuild") a.heading = a.group.rotation.y;
    const delta = a.facing - a.heading;
    a.heading += atan2(sin(delta), cos(delta)) * Math.min(1, dt * 10);
    if (!arrived) return walking;
    a.activity = "waiting to repair";
    if (cos(delta) < 0.95 || !vacant(c)) return false;
    if (!job.progress) ctx.moveLoot(c, a);
    a.activity = "repairing crate";
    const old = job.progress;
    job.progress += dt;
    a.hammerPhase = (job.progress / beat) % 1;
    a.hammerHeight = Math.min(1, job.progress / (beat * blows));
    if (!old) display(job);
    if (Math.floor(job.progress / beat) > Math.floor(old / beat)) {
      if (hypot(player.x - c.x, player.z - c.z) < 12) {
        audio.brush(810, 190, 0.08, 0.08);
        audio.tone(247, 108, 0.093, 0.044);
        fx.burst(
          new T.Vector3(
            c.x,
            ground(c.x, c.z) + 0.2 + (0.59 * job.progress) / (beat * blows),
            c.z,
          ),
          "wood",
          4,
        );
      }
      if (job.progress >= beat * blows) {
        ctx.moveLoot(c, a);
        ctx.rebuilt(c);
        clearJob(job);
      } else display(job);
    }
    return false;
  }
  return {
    routine,
    dispatch,
    snapshot: () => jobs.map((j) => (j.site ? [j.site.bit, j.progress] : null)),
    restore(rows) {
      assignments.clear();
      scan = 0;
      for (const [i, j] of jobs.entries()) {
        clearJob(j);
        const row = rows?.[i];
        if (!row) continue;
        j.site = j.crates.find((c) => c.bit === row[0] && ctx.broken() & c.bit);
        if (j.site) {
          j.progress = row[1];
          display(j);
        }
      }
    },
  };
}
