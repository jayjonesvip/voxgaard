import * as T from "three";
import { sword, drinkingHorn } from "./models.mjs";
import { trail } from "./effects.js";

// All phases use simulation seconds, including the hit test and the swish.
export const cutStart = 0.215,
  contactTime = 0.3,
  chainTime = 0.53,
  attackDuration = 0.8;
const rad = Math.PI / 180,
  { lerp, smoothstep } = T.MathUtils;

// The right hand holds the sword. The left wraps the shield handle.
// The thumb, curled fingers and back of the glove turn with the shaft.
function fist(s) {
  const hide = 0x543328,
    trim = 0x965635,
    skin = 0xd58b55;
  const cubes = [
    [0, 0, 0.18, 4.05, 4, 3.1, hide],
    [s * 1.28, -0.08, 0.61, 2.04, 4.25, 3.04, 0x6d3d26],
    [s * 1.33, -0.3, 2.03, 1.87, 3.26, 0.44, trim],
    [s * 0.28, 1.04, 2.01, 2.27, 1.19, 1.08, skin, -0.35 * s],
    [-s * 0.81, 1.34, 1.89, 1.05, 1, 1.22, 0xe3a067],
    [s * 1.41, -1.42, 2.28, 1.66, 0.58, 0.19, hide],
    [s * 1.49, -1.42, 2.43, 0.36, 0.36, 0.14, 0xefaf45],
  ];
  for (let j = 0; j < 4; j++) {
    const y = 1.46 - 0.98 * j;
    cubes.push(
      [-s * 1.72, y, 0.24, 1.18, 0.92, 2.58, j === 3 ? 0x935333 : 0xb26b42],
      [-s * 1.3, y, 1.34, 1.56, 0.88, 0.79, j > 1 ? 0xa05b35 : skin],
      [-s * 0.48, y, -1.54, 2.94, 0.88, 0.83, trim],
    );
  }
  return cubes;
}
function sleeve() {
  const boxes = [
    [0, -0.8, 0, 4.35, 2.52, 3.93, 0x49332b],
    [0, -2, 0, 4.92, 1.36, 4.36, 0x809099],
    [0, -2.65, 0, 5.01, 0.38, 4.45, 0xaab5b8],
    [0, -7.61, 0, 4.9, 10, 4.09, 0x633e2e],
    [0, -7.61, 2.04, 3.37, 9.68, 0.36, 0x854a29],
    [0, -13, 0, 5.62, 1.38, 4.73, 0x647487],
    [0, -13.68, 0, 5.73, 0.42, 4.81, 0xaab5b8],
    // Keep the cloth anchored at the bracer and extend it beyond the camera.
    [0, -32, 0, 5.56, 36.8, 4.6, 0x393038],
  ];
  for (const y of [-4, -11.48]) {
    boxes.push([0, y, 0, 5.39, 1.38, 4.64, 0x45291f]);
    for (const s of [-1, 1])
      boxes.push(
        [s * 1.43, y, 2.36, 0.6, 0.6, 0.2, 0xefaf45],
        [s * 2.72, y, 0, 0.22, 0.61, 0.62, 0xd6922b],
      );
  }
  return boxes;
}

// Pose channels: time, horizontal and vertical grip position, distance in front
// of the eye, blade azimuth, elevation, wrist roll. Positive azimuth is right.
// C1 interpolation keeps the hands moving through contact without overshoot.
function sample(keys, t, out) {
  let j = 1;
  while (j < keys.length - 1 && keys[j][0] < t) j++;
  const p = keys[j - 2],
    a = keys[j - 1],
    b = keys[j],
    q = keys[j + 1];
  const h = b[0] - a[0],
    u = T.MathUtils.clamp((t - a[0]) / h, 0, 1);
  for (let k = 1; k < 7; k++) {
    const v = (b[k] - a[k]) / h;
    const l = p ? (a[k] - p[k]) / (a[0] - p[0]) : 0,
      r = q ? (q[k] - b[k]) / (q[0] - b[0]) : 0;
    const m = l * v > 0 ? (2 * l * v) / (l + v) : 0,
      n = v * r > 0 ? (2 * v * r) / (v + r) : 0;
    out[k] =
      lerp(a[k], b[k], u * u * (3 - 2 * u)) +
      u * (1 - u) * h * ((1 - u) * m - u * n);
  }
}
export function swordRig(view, mesh) {
  const root = new T.Group(),
    grip = new T.Group();
  const shield = new T.Group();
  root.add(grip, shield);
  view.add(root);
  const steel = mesh(sword().blade, grip);
  steel.position.y = 4;
  const arms = [1, -1].map((side) => {
    const hand = new T.Group(),
      arm = new T.Group();
    hand.name=side===1?"Sword hand":"Shield hand";
    arm.name = side === 1 ? "Sword sleeve" : "Shield sleeve";
    root.add(hand, arm);
    mesh(fist(side), hand);
    mesh(sleeve(), arm);
    return { side, hand, arm };
  });
  const surface = [],
    boxes = drinkingHorn(true, surface);
  const horn = mesh(boxes, arms[1].hand, false);
  horn.instanceMatrix.setUsage(T.DynamicDrawUsage);
  horn.name = "Tonic horn";
  horn.scale.setScalar(1.31);
  horn.visible = false;
  let sip = Infinity;
  // Let go with the shield hand, bring the rim to the mouth, tip the horn
  // and put it away. The blade continues to use its regular pose channels.
  function drinkPose(hand, width) {
    const up = smoothstep(sip, 0.14, 0.51) * (1 - smoothstep(sip, 1.12, 1.44));
    const tilt =
      smoothstep(sip, 0.51, 0.91) * (1 - smoothstep(sip, 0.98, 1.26));
    const depth = 0.614 - 0.182 * tilt;
    hand.rotation.set(
      0.13 + tilt * 0.94,
      0.015 + 0.37 * tilt,
      0.27 - 0.12 * tilt,
      "YXZ",
    );
    hand.position.set(
      -width * depth * (0.39 - 0.17 * tilt),
      depth * (-1.56 + 1.378 * up - 0.101 * tilt),
      -depth,
    );
    // As the horn tips, the tonic drains toward the near edge of the lip.
    const edge = -1.46 + smoothstep(sip, 0.69, 1.05) * 2.93;
    const matrix = horn.instanceMatrix.array;
    for (const i of surface) {
      const [, , z, , , depth] = boxes[i];
      const front = z + depth / 2;
      const remaining = T.MathUtils.clamp(front - edge, 0, depth);
      matrix[i * 16 + 10] = Math.max(0.001, remaining);
      matrix[i * 16 + 14] = front - remaining / 2;
      matrix[i * 16 + 13] = remaining ? boxes[i][1] : 4;
    }
    horn.instanceMatrix.needsUpdate = true;
  }
  const trace = trail(root, 0xd6ecff, 0.055, 0.32),
    edge = new T.Vector3(0, 9, 0),
    tip = new T.Vector3(0, 36, 0);
  const down = new T.Vector3(0, -1, 0),
    toElbow = new T.Vector3(),
    pose = new Float32Array(7);
  const keys = [
    0,
    0.084,
    0.187,
    0.233,
    contactTime,
    0.379,
    chainTime,
    0.651,
    attackDuration,
  ].map((t) => [t, 0, 0, 0, 0, 0, 0]);
  function frame(index, x, y, depth, azimuth, elevation, roll) {
    const p = keys[index];
    p[1] = x;
    p[2] = y;
    p[3] = depth;
    p[4] = azimuth;
    p[5] = elevation;
    p[6] = roll;
  }
  function configure(ratio, side, linked, ready, bob, time, elapsed, run) {
    const width = Math.min(ratio, 1.07),
      wide = smoothstep(ratio, 0.55, 1.25);
    const unit =
      0.032 * Math.pow(T.MathUtils.clamp(ratio / 0.95, 0.24, 1), 0.53);
    const step = Math.sin(bob), drive = run * Math.cos(bob);
    const idleX = 0.625 + 0.047 * ready + (0.014 + 0.042 * run) * step + 0.18 * wide;
    const idleY =
      -0.483 +
      (0.017 + 0.045 * run) * step +
      0.009 * Math.sin(time * 2) -
      0.02 * ready;
    const idleAz = 23 + 18 * wide + 5 * drive,
      idleEl = 66 - 6 * wide + run * (5 * step - 4),
      idleDepth = 0.72 + 0.042 * run * step;
    frame(8, idleX, idleY, idleDepth, idleAz, idleEl, 30 + 4 * drive);
    if (elapsed === attackDuration) return unit;
    if (linked) frame(0, 0.76 * side, -0.57, 0.739, 92 * side, -9, 60);
    else frame(0, idleX, idleY, idleDepth, idleAz, idleEl, 30 + 4 * drive);
    // Draw the sword up to the striking shoulder before extending.
    frame(
      1,
      0.55 * side,
      linked ? -0.21 : -0.235,
      0.637,
      side * (linked ? 79 : 26),
      linked ? 31 : 69,
      37,
    );
    frame(2, 0.68 * side, side === 1 ? 0.348 : 0.41, 0.676, side * 76, 56, 37);
    frame(3, 0.71 * side, 0.119, 0.718, side * 41, 48, 45);
    // Aim a point 20.5 model units from the lead hand at the reticle.
    const depth = 0.93,
      hx = 0.56 * side,
      hy = -0.216;
    const elevation = Math.asin((-hy * depth) / (20.5 * unit));
    const az = -Math.asin(
      (hx * width * depth) / (20.5 * unit * Math.cos(elevation)),
    );
    frame(4, hx, hy, depth, az / rad, elevation / rad, 61);
    frame(5, -0.33 * side, -0.31, 0.917, -79 * side, 5, 57);
    // The endpoint is the start of the opposite cut. A single tap returns
    // under the target instead, so the blade never sweeps back across it.
    frame(6, -0.76 * side, -0.57, 0.739, -92 * side, -9, 60);
    frame(
      7,
      side === 1 ? 0.045 : 0.79,
      -0.864,
      0.72,
      side === 1 ? -38 : 53,
      -18,
      51,
    );
    return unit;
  }
  function place(t, unit, width, raise) {
    if (t >= attackDuration) pose.set(keys[8]);
    else sample(keys, t, pose);
    const z = pose[3];
    grip.scale.setScalar(unit);
    grip.position.set(
      pose[1] * width * z,
      (pose[2] -
        raise *
          0.245 *
          (1 - smoothstep(t, 0, 0.2) + smoothstep(t, 0.4, 0.57))) *
        z,
      -z,
    );
    grip.rotation.set((pose[5] - 90) * rad, -pose[4] * rad, 0, "YXZ");
    grip.rotateY(pose[6] * rad);
  }
  function animate(
    dt,
    elapsed,
    ratio,
    side,
    linked,
    landed,
    ready,
    bob,
    time,
    raise,
    recoil = 0,
    broken = false,
    run = 0,
  ) {
    const width = Math.min(ratio, 1.07);
    // Settle the running motion as the hands brace or enter a cut.
    run *= (1 - smoothstep(raise, 0, 1)) * (1 - smoothstep(elapsed, 0, 0.15) + smoothstep(elapsed, chainTime, attackDuration));
    const unit = configure(ratio, side, linked, ready, bob, time, elapsed, run);
    const samples =
      elapsed >= cutStart && elapsed - dt < 0.41
        ? Math.max(1, Math.ceil(dt * 120))
        : 1;
    for (let i = samples - 1; i >= 0; i--) {
      const at = elapsed - (i * dt) / samples;
      // Let steel bite for a few frames on contact. Missing carries straight on.
      const drag = landed
        ? Math.min(Math.max(at - contactTime, 0) * 0.82, 0.038) *
          (1 - smoothstep(at, 0.36, 0.509))
        : 0;
      place(at - drag, unit, width, raise);
      trace(steel, at > cutStart + 0.014 && at < 0.38, edge, tip, dt / samples);
    }
    // A block or a new swing always wins, including during a sip.
    if (raise > 0.01 || elapsed < attackDuration) sip = Infinity;
    sip += dt;
    horn.visible = sip >= 0.14 && sip < 1.44;
    // Both hands travel with the same stride, in opposite phases. The left
    // wrist and board share a transform through the lift, impact and return.
    const step = Math.sin(bob),
      wide = smoothstep(ratio, 0.55, 1.3);
    const brace = smoothstep(raise, 0, 1);
    const cut =
      smoothstep(elapsed, 0, 0.18) * (1 - smoothstep(elapsed, 0.55, 0.8));
    // Dip the board clear as the right wrist crosses the left hip.
    const sweep =
      smoothstep(-pose[1], 0, 0.74) *
      (1 - smoothstep(pose[2], -0.6, -0.12)) *
      (1 - brace);
    // Lead with the lower rim. Let the elbow absorb the blow over the first
    // few frames, then settle behind the boss while the guard is held.
    const pulse = smoothstep(recoil, 0, 0.22) * (1 - smoothstep(recoil, 0.22, 0.28));
    const tilt = smoothstep(raise, 0.16, 0.98);
    const resting = 1 - brace;
    const drinking = smoothstep(Math.min(sip, 1.58 - sip), 0, 0.14);
    const drop = Math.max(
      drinking,
      broken ? 1 - smoothstep(recoil, 0, 0.2) : 0,
    );
    const reach = 0.81 - 0.033 * brace - 0.086 * pulse + (0.021 - 0.060 * run) * step * resting;
    shield.scale.setScalar(
      0.04 * Math.pow(T.MathUtils.clamp(ratio / 0.46, 0.5, 2.2), 0.57),
    );
    shield.rotation.set(
      -0.16 + 0.78 * tilt + 0.13 * pulse,
      0.79 - 0.69 * brace - 0.13 * pulse + 0.09 * cut * resting,
      -0.18 + 0.24 * brace + (0.046 + 0.055 * run) * step * resting - 0.085 * pulse,
      "YXZ",
    );
    shield.position.set(
      Math.min(ratio, 1.36) *
        reach *
        (-0.78 +
          0.68 * brace -
          0.11 * wide * (1 - brace * 0.56) -
          (0.025 + 0.045 * run) * step * resting -
          0.115 * cut * resting -
          0.12 * sweep),
      reach *
        (-0.486 +
          (0.308 - 0.07 * wide) * brace -
          (0.024 + 0.043 * run) * step * resting +
          0.007 * Math.sin(time * 2) -
          0.115 * cut * resting +
          0.082 * pulse -
          0.315 * sweep) -
        drop,
      -reach,
    );
    for (const { side: s, hand, arm } of arms) {
      const off = s === -1;
      hand.scale.setScalar(unit);
      if (off) {
        hand.position
          .set(0, 0, 3 * shield.scale.x)
          .applyQuaternion(shield.quaternion)
          .add(shield.position);
        hand.quaternion.copy(shield.quaternion);
        hand.rotateY(-0.22);
        if (horn.visible) drinkPose(hand, width);
      } else {
        hand.position.copy(grip.position);
        hand.quaternion.copy(grip.quaternion);
        hand.rotateY(34 * rad - pose[6] * rad);
      }
      arm.position
        .set(s * 1.18, -0.9, 1.11)
        .multiplyScalar(unit)
        .applyQuaternion(hand.quaternion)
        .add(hand.position);
      // Aim each sleeve from its cuff toward its own elbow, behind the near edge
      // of the frame. The forearm keeps its volume as the wrist turns over.
      const cross = smoothstep(-pose[4], -24, 89);
      // A wide lens sees past the old side anchor on the follow-through.
      // Draw the elbow down and back toward the shoulder as the wrist crosses.
      const tuck = wide * cross;
      const ex = off
        ? -(0.19 + 0.34 * width) + 0.12 * brace
        : 0.37 + 0.34 * width - 0.29 * tuck;
      const ey = off ? -0.74 + 0.31 * brace : -0.62 + 0.5 * cross - 0.42 * tuck;
      toElbow.set(ex, ey, -0.25 + (off ? 0 : 0.13 * tuck)).sub(arm.position);
      arm.quaternion.setFromUnitVectors(down, toElbow.normalize());
      arm.scale.setScalar(unit);
    }
    steel.material.emissiveIntensity =
      0.15 *
      smoothstep(elapsed, 0.222, contactTime) *
      (1 - smoothstep(elapsed, contactTime, 0.384));
  }
  return {
    root,
    shield,
    steel,
    animate,
    drink() {
      if (sip >= 1.58) sip = 0;
    },
    reset() {
      sip = Infinity;
      horn.visible = false;
      trace(null, false, null, null, 1);
    },
  };
}
