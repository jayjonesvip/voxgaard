import * as T from "three";
import { dawnCount } from "./calendar.mjs";
const { sin, cos, hypot, min, max, atan2 } = Math;
const ease = T.MathUtils.smoothstep;
const x = -48,
  z = 106,
  cut = 0.78,
  period = 1.22,
  last = period * 5 + 0.77;
const bark = 0xd9d1ba,
  wood = 0xcf8b49,
  sap = 0xffda8a;

// Keep the generated birch, its collision footprint and the forest RNG intact.
// Only this tree's blocks need their own pivot.
export function captureBirch(pine, blocks, parts) {
  return (u, v, ...args) => {
    const start = blocks.length;
    pine(u, v, ...args);
    if (u === x && v === z) parts.push(...blocks.splice(start));
  };
}

export function woodcutting({
  mesh,
  ground,
  player,
  audio,
  fx,
  actors,
  birch,
  changed,
}) {
  const y = ground(x, z),
    hinge = y + cut;
  const stump = mesh([
    [x, y + cut / 2, z, 0.38, cut, 0.38, bark],
    [x, y + 0.41, z, 0.394, 0.113, 0.394, 0x52453d],
    [x, hinge, z, 0.375, 0.025, 0.375, sap],
    [x, hinge + 0.016, z, 0.24, 0.01, 0.24, wood],
    [x + 0.144, hinge + 0.055, z, 0.065, 0.116, 0.26, wood],
  ]);
  stump.name = "Southwatch stump";
  const upper = birch
    .slice(1)
    .filter((b) => b[1] > hinge)
    .map(([u, h, v, ...rest]) => [
      u - x,
      h - hinge + (rest[0] > 0.5 ? 0.32 : 0),
      v - z,
      ...rest,
    ]);
  const length = birch[0][4] - cut;
  upper.push(
    [0, length / 2, 0, 0.38, length, 0.38, bark],
    [0, 0, 0, 0.38, 0.025, 0.38, sap],
  );
  const root = new T.Group();
  stump.parent.add(root);
  root.position.set(x, hinge, z);
  const tree = mesh(upper, root);
  tree.name = "Oddvox birch";
  const notch = mesh(
    Array.from({ length: 6 }, (_, i) => [
      -0.197,
      i * 0.029,
      0.013 * sin(i),
      0.037,
      0.034,
      0.18 + i * 0.032,
      i % 2 ? sap : wood,
    ]),
    root,
  );
  notch.computeBoundingSphere();
  const chips = mesh(
    Array.from({ length: 8 }, (_, i) => [
      0,
      0,
      0,
      0.067,
      0.025,
      0.041,
      i % 2 ? sap : wood,
    ]),
    root,
    false,
  );
  chips.frustumCulled = false;
  const pose = new T.Object3D();
  pose.scale.set(0.067, 0.025, 0.041);
  const axe = mesh(
    [
      [0, 0, 0.14, 0.052, 0.055, 0.81, 0x96542c],
      [0, 0, -0.174, 0.061, 0.066, 0.192, 0x562f20],
      [0, 0, 0.47, 0.13, 0.122, 0.15, 0x53616b],
      [0, -0.065, 0.535, 0.108, 0.19, 0.123, 0x667583],
      [0, -0.154, 0.561, 0.091, 0.084, 0.204, 0x8598a6],
      [0, -0.202, 0.568, 0.071, 0.033, 0.218, 0xd8e1dd],
      [0, 0, 0.38, 0.071, 0.073, 0.044, wood],
    ],
    root,
  );
  axe.name = "Felling axe";
  const spot = [x - 1.06, z];
  let today = 0,
    day,
    started = false,
    progress = 0,
    hits = 0,
    fall = 0,
    returning = false,
    chipAge = 1;
  const nearby = () => hypot(x - player.x, z - player.z) < 17;
  function restore(saved) {
    day = saved ?? null;
    started = false;
    returning = false;
    progress = hits = fall = 0;
    chipAge = 1;
    tree.rotation.z = 0;
    tree.visible = day === null;
    chips.visible = axe.visible = notch.visible = false;
  }
  restore();
  function tick(dt, elapsed) {
    today = dawnCount(elapsed);
    if (day !== null && day < today && !nearby()) restore();
    if (chipAge < 0.55) {
      chipAge += dt;
      chips.visible = chipAge < 0.55;
      for (let i = 0; i < 8; i++) {
        const k = chipAge;
        pose.position.set(
          -0.18 - k * (0.4 + 0.8 * Math.abs(sin(i * 1.37))),
          0.082 + k * (1.46 + 0.6 * sin(i * 3)) - 5.7 * k * k,
          k * cos(i * 2.4) * 1.48,
        );
        pose.rotation.set(i + k * 9, k * 14, i);
        pose.updateMatrix();
        chips.setMatrixAt(i, pose.matrix);
      }
      chips.instanceMatrix.needsUpdate = true;
    }
    if (!fall) return;
    const prev = fall;
    fall += dt;
    const angle = 1.435;
    const bounce = max(0, fall - 1.56);
    tree.rotation.z =
      -angle * Math.pow(min(1, fall / 1.56), 2.55) +
      0.056 * sin(bounce * 17) * Math.exp(-bounce * 6);
    if (prev < 1.56 && fall >= 1.56 && nearby()) {
      audio.brush(440, 65, 0.54, 0.16);
      audio.tone(110, 42, 0.31, 0.11);
      fx.burst(new T.Vector3(x + 3, hinge, z), "dust", 17);
    }
    if (fall >= 3.4) {
      if (nearby()) fx.burst(new T.Vector3(x + 1, hinge, z), "dust", 10);
      tree.visible = false;
      fall = 0;
      returning = true;
    }
  }
  function task(a, hour, resting) {
    if (resting) {
      returning = false;
      started = false;
      return null;
    }
    if (returning) {
      if (hypot(a.x + 54, a.z - 97.75) > 0.24) return [-54, 97.75, 1, Math.PI];
      returning = false;
    }
    if (day === null && hour < 17 && nearby()) started = true;
    if ((started && day === null) || fall)
      return [...spot, 2, atan2(x - a.x, z - a.z)];
    return null;
  }
  function inFallLine(b) {
    return b.x > x && b.x < x + 5 && Math.abs(b.z - z) < 1.44;
  }
  function work(a, dt) {
    const { arm, off } = a.parts;
    if (fall) {
      arm.rotation.set(-0.32, 0.23, 0);
      off.rotation.set(-0.41, -0.16, 0);
      a.group.rotation.x = -0.08;
    } else {
      const before = progress;
      // Hold the final blow while someone stands in the fall line.
      if (
        progress < last - 0.24 ||
        (!inFallLine(player) &&
          !actors.some((b) => b.life > 0 && inFallLine(b)))
      )
        progress += dt;
      const phase = progress % period;
      const lift = ease(phase, 0.04, 0.53) - ease(phase, 0.54, 0.77);
      const hit = ease(phase, 0.53, 0.77) - ease(phase, 0.8, 1.19);
      a.group.rotation.x = 0.154 * hit - 0.045 * lift;
      arm.rotation.set(
        -0.55 - 0.93 * lift - 0.23 * hit,
        0.41 + 0.42 * hit,
        0,
        "YXZ",
      );
      off.rotation.set(
        -0.4 - 0.84 * lift - 0.41 * hit,
        -0.63 - 0.25 * hit,
        0,
        "YXZ",
      );
      if (before < hits * period + 0.77 && progress >= hits * period + 0.77) {
        hits++;
        notch.count = hits;
        notch.visible = true;
        chipAge = 0;
        if (nearby()) {
          audio.brush(1400, 155, 0.12, 0.12);
          audio.tone(227, 68, 0.113, 0.09);
        }
        if (hits === 6) {
          day = today;
          fall = 0.001;
          started = false;
          notch.visible = false;
          if (nearby()) audio.brush(810, 154, 1.14, 0.08);
          changed();
        }
      }
      axe.rotation.set(
        -0.39 - 0.86 * lift + 0.62 * hit,
        a.heading + 0.035,
        0,
        "YXZ",
      );
    }
    if (fall > 0.02) axe.rotation.set(0.54, a.heading, 0, "YXZ");
    axe.position.set(0, -4.76, 2.7);
    arm.localToWorld(axe.position).sub(root.position);
  }
  return { task, work, axe, tick, restore, snapshot: () => day };
}
