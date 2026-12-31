import { dayAt } from "./calendar.mjs";
import * as T from "three";
import {
  raven,
  gullinbursti,
  mythJoints,
  mythParents,
} from "./myth-models.mjs";

const { sin, cos, hypot, atan2, min, max, abs } = Math;
const { smoothstep, clamp, damp } = T.MathUtils;

// Mount boxes relative to each joint so the same rig works in Blockbench.
function rig({ scene, mesh }, name, boxes, scale) {
  const group = new T.Group(),
    parts = {};
  group.name = name;
  group.visible = false;
  group.scale.setScalar(scale);
  scene.add(group);
  for (const [key, items] of Object.entries(boxes)) {
    const parent = mythParents[key],
      [x, y, z] = mythJoints[key] || [0, 0, 0];
    const part = (parts[key] = mesh(
      items.map(([u, v, w, ...rest]) => [u - x, v - y, w - z, ...rest]),
      parts[parent] || group,
      true,
      undefined,
      { key: "animal", seed: key.length },
    ));
    part.name = key;
    part.position.set(x, y, z);
    if (parent) part.position.sub(parts[parent].position);
  }
  return { group, parts };
}

// A low pass down the open street, then a bank over the pier and a climb
// above the roof ridges. Both birds complete a circuit together.
function sentinels(ctx) {
  const [x, z] = ctx.towns[0],
    floor = ctx.ground(x, z);
  const before = new T.Vector3(),
    after = new T.Vector3(),
    direction = new T.Vector3();
  const flock = ["Huginn", "Muninn"].map((name, i) => {
    const model = rig(ctx, name, raven(), i ? 0.093 : 0.098);
    const side = i ? 1 : -1;
    const path = new T.CatmullRomCurve3(
      [
        [0.72 * side, 3.32 + 0.44 * i, 2.7],
        // Clear the pennant rope and both wing tips at the southern lamps.
        [0.92 * side, 5.12 + 0.61 * i, 7.3],
        [1 + 1.6 * side, 4.84 + i, 11.84],
        [6, 6.72 + i, 12.15 - 2 * i],
        [11.9 - 1.5 * i, 7.52 + 1.4 * i, 6],
        [12.7 - 2 * i, 5.29 + 1.9 * i, -1],
        [8.3, 5.9 + 1.33 * i, -5.3],
        [0.24, 8.32 + 0.87 * i, -4.48],
        [-5.57, 8.8 + 0.74 * i, -2.19],
        [-7.7 - 1.11 * i, 8.9 + i, -6.54],
        [-4.44, 8.48 + i, -11.31],
        [0.47 * side, 6.25 + 0.6 * i, -8.92],
        [1.18 * side, 4.37 + 0.69 * i, -3.37],
      ].map(([u, v, w]) => new T.Vector3(x + u, floor + v, z + w)),
      true,
    );
    return { ...model, path, lastBeat: -1, previous: null };
  });
  return (t) => {
    const near = hypot(ctx.player.x - x, ctx.player.z - z) < 54;
    for (const [i, bird] of flock.entries()) {
      const { group, parts, path } = bird;
      group.visible = near;
      if (!near) continue;
      const f = (1 + t / 18 - i * 0.089) % 1;
      const pos = path.getPointAt(f, group.position);
      path.getPointAt((f + 0.988) % 1, before);
      path.getPointAt((f + 0.012) % 1, after);
      direction.subVectors(after, before);
      const bank = clamp(
        (pos.x - before.x) * (after.z - pos.z) -
          (pos.z - before.z) * (after.x - pos.x),
        -0.63,
        0.63,
      );
      const beat = t * (i ? 12.43 : 13.5) + i * 2.17;
      const flap = smoothstep(
        0.65 * sin(1.82 * t + i * 2) + direction.y,
        -0.45,
        0.54,
      );
      group.rotation.set(
        -atan2(direction.y, hypot(direction.x, direction.z)) - 0.05,
        atan2(direction.x, direction.z),
        bank,
        "YXZ",
      );
      pos.y += 0.043 * flap * cos(beat);
      const shoulder =
        0.11 + 0.07 * sin(t * 3 + i) + flap * (0.11 + 0.71 * sin(beat));
      const wrist = -0.16 + flap * (0.46 * sin(beat - 1.06) - 0.14);
      parts.rightWing.rotation.z = shoulder;
      parts.leftWing.rotation.z = -shoulder;
      parts.rightTips.rotation.z = wrist;
      parts.leftTips.rotation.z = -wrist;
      const stroke = Math.floor((beat + 2.5) / (Math.PI * 2));
      const lap = Math.floor(t / 18);
      const callAt = (lap * 7 + i * 1.36 + 0.25) % 18;
      const call =
        bird.previous !== null &&
        bird.previous < lap * 18 + callAt &&
        t >= lap * 18 + callAt &&
        t - bird.previous < 0.1;
      if (call || (stroke !== bird.lastBeat && flap > 0.65)) {
        const d = hypot(
          ctx.player.x - pos.x,
          ctx.player.z - pos.z,
          pos.y - floor - 1.65,
        );
        if (call) ctx.audio.croak(i, d, 0.95 + 0.07 * sin(lap * 4 + i));
        if (stroke !== bird.lastBeat && flap > 0.65 && d < 6)
          ctx.audio.brush(1190, 230, 0.2, 0.072 * (1 - d / 6), 0.077);
      }
      bird.previous = t;
      bird.lastBeat = stroke;
    }
  };
}

function goldDust({ scene }) {
  const flecks = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ color: 0xffe785 }),
    24,
  );
  const o = new T.Object3D();
  flecks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  flecks.visible = false;
  flecks.frustumCulled = false;
  scene.add(flecks);
  return (boar, age, fade) => {
    flecks.visible = boar.group.visible;
    if (!flecks.visible) return;
    flecks.position.copy(boar.group.position);
    flecks.rotation.y = boar.angle;
    for (let i = 0; i < flecks.count; i++) {
      const f = (age * (0.53 + (i % 5) * 0.071) + i * 0.618) % 1;
      const r = (0.26 + f * 0.57) * (1 + 0.5 * (1 - fade));
      o.position.set(
        sin(2.4 * i + f) * r,
        0.54 + 1.45 * f + 0.34 * cos(i * 7),
        cos(1.7 * i) * r - 1.25 * f,
      );
      o.rotation.set(f * 4, i, age * 1.7 + i);
      o.scale.setScalar(
        sin(f * Math.PI) *
          (0.017 + 0.014 * (1 + sin(i + age * 5)) + 0.05 * (1 - fade)),
      );
      o.updateMatrix();
      flecks.setMatrixAt(i, o.matrix);
    }
    flecks.instanceMatrix.needsUpdate = true;
  };
}

export function omens(ctx, { open, spaced, stroll }) {
  const { towns, ground, player, actors } = ctx;
  const fly = sentinels(ctx),
    dust = goldDust(ctx);
  const [cx, cz] = towns[1];
  const { group, parts } = rig(ctx, "Gullinbursti", gullinbursti(), 0.103);
  group.userData.footprint = 1.85;
  const coat = parts.hide.material.clone(),
    mane = coat.clone();
  coat.transparent = mane.transparent = true;
  mane.emissive.setHex(0xffbf29);
  coat.emissive.setHex(0xff940f);
  for (const part of group.children)
    part.material = part === parts.bristles ? mane : coat;

  const boar = {
    group,
    floor: ground(cx, cz),
    homeX: cx,
    homeZ: cz,
    range: 11.5,
    radius: 1.35,
    side: 1,
    step: 0,
    scan: 0,
    target: null,
  };
  let day = -1,
    until = 0;
  const duration = 45;
  function arrive() {
    const s = player.z < cz ? 1 : -1;
    for (const [dx, dz] of [
      [-1.1, 3.8],
      [0.91, -5.5],
      [0.36, 8.75],
      [-0.8, -9.45],
      [0, 0],
    ]) {
      const x = cx + dx,
        z = cz + dz * s;
      if (
        !open(boar, x, z) ||
        !spaced(boar, x, z) ||
        hypot(player.x - x, player.z - z) < 3 ||
        actors.some((a) => a.life > 0 && hypot(a.x - x, a.z - z) < 1.8)
      )
        continue;
      Object.assign(boar, {
        x,
        z,
        angle: atan2(-dx, -s * 3),
        side: 1,
        scan: 0,
        target: null,
        step: 0,
      });
      return true;
    }
    return false;
  }
  function visit(dt, elapsed) {
    const today = dayAt(elapsed);
    const range = hypot(player.x - cx, player.z - cz);
    // Use a separate draw from the fixed terrain, loot and patrol stream.
    // One roll on the first visit of each game day, never on a render frame.
    if (dt > 0 && range < 16 && today !== day && until <= elapsed) {
      day = today;
      until = Math.random() < 0.1 ? elapsed + duration : 0;
      boar.x = undefined;
      ctx.changed();
    }
    group.visible = false;
    if (until <= elapsed) {
      until = 0;
      return;
    }
    if (range > 40) return;
    if (
      (boar.x === undefined ||
        !open(boar, boar.x, boar.z) ||
        !spaced(boar, boar.x, boar.z)) &&
      !arrive()
    )
      return;
    group.visible = true;
    const age = duration + elapsed - until;
    const fade = smoothstep(min(age, until - elapsed), 0, 1.2);
    const dx = boar.x - player.x,
      dz = boar.z - player.z;
    const shy = hypot(dx, dz) < 2.45;
    const cycle = age % 12;
    const targetX = cx + 1.26 * sin(0.33 * age + 0.93),
      targetZ = cz + 6.6 * cos(0.256 * age);
    const u = shy ? dx : targetX - boar.x,
      v = shy ? dz : targetZ - boar.z;
    const trot = shy || (cycle > 1.7 && cycle < 10.4 && hypot(u, v) > 0.37);
    const moving = dt > 0 && trot && stroll(boar, atan2(u, v), true, dt);
    if (!trot) boar.scan = 0;
    const stride = moving ? sin(boar.step) : 0;
    parts.leftFore.rotation.x = parts.rightHind.rotation.x = 0.4 * stride;
    parts.rightFore.rotation.x = parts.leftHind.rotation.x = -0.4 * stride;
    const nod = trot
      ? 0.08 + 0.045 * cos(boar.step * 2)
      : 0.31 + 0.26 * sin(3.1 * age);
    parts.muzzle.rotation.x = dt
      ? damp(parts.muzzle.rotation.x, nod, 7, dt)
      : nod;
    parts.muzzle.rotation.y = 0.21 * sin(2.4 * age);
    group.position.set(boar.x, boar.floor + 0.048 * abs(stride), boar.z);
    group.rotation.y = boar.angle;
    coat.opacity = mane.opacity = fade;
    coat.emissiveIntensity = 0.069 + 0.48 * (1 - fade);
    mane.emissiveIntensity = 0.57 + 0.17 * sin(age * 2.8) + 0.93 * (1 - fade);
    dust(boar, age, fade);
  }
  return {
    boar,
    tick(dt, t, elapsed) {
      fly(t);
      visit(dt, elapsed);
      if (!group.visible) dust(boar, 0, 0);
    },
    snapshot() {
      if (day < 0) return null;
      if (until === 0 || boar.x === undefined) return { day, until: 0 };
      return { day, until, x: boar.x, z: boar.z, angle: boar.angle };
    },
    restore(saved) {
      day = saved?.day ?? -1;
      until = saved?.until ?? 0;
      Object.assign(boar, {
        x: until ? saved.x : undefined,
        z: saved?.z,
        angle: saved?.angle,
        side: 1,
        scan: 0,
        target: null,
        step: 0,
      });
      group.visible = false;
      dust(boar, 0, 0);
    },
  };
}
