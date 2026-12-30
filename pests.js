import * as T from "three";
import { towns } from "./layout.mjs";

const { sin, cos, hypot, abs, min, max, atan2 } = Math;
// Stable order for saved cooldowns. Pests use their own clock and never
// consume the patrol RNG or occupy a hunter slot.
export const dens = [
  ...towns.flatMap(([x, z]) => [
    [x + 1.17, z + 7.9, false],
    [x - 1.63, z - 4.7, false],
    [x - 1.66, z + 11.3, true],
  ]),
  [1.53, -25, true],
  [-1.52, -48, true],
  [1.45, -80, true],
  [-17, -81, true],
  [-10, -81, false],
  [1.55, 6.9, true],
  [-7, -14.42, false],
];
export const pestDelay = 82;
function rat(group, mesh) {
  const grey = 0x614f49,
    ear = 0xe89b93,
    fur = 0x80685d,
    black = 0x211b21;
  const body = [
    [0, 0.21, -0.067, 0.35, 0.31, 0.5, grey],
    [0, 0.36, -0.1, 0.27, 0.068, 0.33, fur],
    [0, 0.14, 0.155, 0.31, 0.145, 0.17, 0xb39880],
    [0, 0.245, 0.203, 0.32, 0.263, 0.265, fur],
    [0, 0.217, 0.368, 0.22, 0.154, 0.125, 0xc1a28c],
    [0, 0.253, 0.437, 0.107, 0.085, 0.065, ear],
  ];
  for (const s of [-1, 1]) {
    body.push(
      [s * 0.153, 0.393, 0.155, 0.134, 0.155, 0.087, grey, s * -0.27],
      [s * 0.155, 0.399, 0.185, 0.086, 0.095, 0.045, ear, s * -0.27],
      [s * 0.128, 0.287, 0.33, 0.072, 0.08, 0.057, black],
      [s * 0.132, 0.3, 0.36, 0.021, 0.022, 0.012, 0xfff4d1],
    );
    for (const j of [-1, 1])
      body.push([
        s * 0.173,
        0.228 + j * 0.033,
        0.409,
        0.221,
        0.012,
        0.014,
        0xffe9ba,
        j * s * 0.15,
      ]);
  }
  const torso = mesh(body, group);
  const paws = [-1, 1].map((s) =>
    mesh(
      [
        [0.13 * s, 0.057, 0.14, 0.091, 0.097, 0.168, ear],
        [-0.13 * s, 0.056, -0.208, 0.102, 0.091, 0.176, ear],
      ],
      group,
    ),
  );
  const tail = mesh(
    Array.from({ length: 7 }, (_, i) => [
      0, 0, 0, 0.06, 0.046, 0.098, 0xd48478,
    ]),
    group,
    false,
  );
  tail.frustumCulled = false;
  const pose = new T.Object3D();
  return (phase, t) => {
    const step = sin(phase);
    torso.position.y = 0.033 * abs(step);
    torso.rotation.x = -0.048 * sin(t * 4);
    paws[0].position.z = 0.062 * step;
    paws[1].position.z = -0.062 * step;
    for (let i = 0; i < 7; i++) {
      pose.position.set(
        0.029 * i * sin(t * 3 - 0.44 * i),
        0.06 + 0.056 * max(0, 1 - i / 3),
        -0.313 - 0.074 * i,
      );
      pose.scale.set(0.059 - 0.004 * i, 0.049 - 0.003 * i, 0.111);
      pose.rotation.y = -0.4 * sin(t * 3 - 0.72 * i);
      pose.updateMatrix();
      tail.setMatrixAt(i, pose.matrix);
    }
    tail.instanceMatrix.needsUpdate = true;
  };
}
function snake(group, mesh) {
  const moss = 0x74923a,
    dark = 0x284632,
    cream = 0xe3b954;
  const head = [
    [0, 0, 0, 0.277, 0.184, 0.262, moss],
    [0, -0.071, 0.083, 0.254, 0.082, 0.21, cream],
    [0, 0.016, 0.145, 0.221, 0.122, 0.104, 0x97af4b],
    [0, -0.044, 0.26, 0.023, 0.017, 0.154, 0xbc3325],
  ];
  for (const s of [-1, 1])
    head.push(
      [s * 0.121, 0.037, 0.088, 0.058, 0.073, 0.072, 0xffc338],
      [s * 0.13, 0.038, 0.123, 0.023, 0.059, 0.018, 0x201922],
      [s * 0.026, -0.044, 0.356, 0.015, 0.016, 0.075, 0xd73527, 0, s * 0.44],
    );
  const skull = mesh(head, group);
  const body = mesh(
    Array.from({ length: 16 }, (_, i) => [
      0,
      0,
      0,
      0.13,
      0.14,
      0.16,
      [dark, moss, moss, cream][i % 4],
    ]),
    group,
  );
  body.frustumCulled = false;
  const pose = new T.Object3D();
  return (phase, t) => {
    const p = t * 1.7 + phase * 0.37;
    for (let i = 0; i < 16; i++) {
      const u = p - 0.445 * i,
        w = 0.19 - 0.012 * max(0, i - 5);
      pose.position.set(
        0.177 * sin(u),
        w * 0.5 + 0.173 * max(0, 1 - i / 4),
        0.605 - i * 0.087,
      );
      pose.rotation.y = atan2(0.079 * cos(u), 0.087);
      pose.scale.set(w, w, 0.168);
      pose.updateMatrix();
      body.setMatrixAt(i, pose.matrix);
    }
    body.instanceMatrix.needsUpdate = true;
    skull.position.set(0.18 * sin(p + 0.4), 0.296 + 0.03 * sin(t * 4), 0.706);
    skull.rotation.y = 0.57 * cos(p + 0.42);
  };
}
export function vermin({ mesh, scene, ground, can, player, clear, audio, fx }) {
  const animals = dens.map(([x, z, adder], i) => {
    const group = new T.Group();
    group.userData.fauna = true;
    group.userData.footprint = adder ? 1.07 : 0.76;
    scene.add(group);
    const pose = (adder ? snake : rat)(group, mesh);
    return {
      i,
      x,
      z,
      group,
      pose,
      adder,
      returnAt: 0,
      angle: i * 1.57,
      phase: 0,
      name: adder ? "Snake" : "Rat",
      reward: 1,
    };
  });
  const label = document.getElementById("quarry");
  function home(a) {
    [a.x, a.z] = dens[a.i];
    a.angle = a.i * 1.57;
    a.phase = 0;
    a.group.position.set(a.x, ground(a.x, a.z), a.z);
    a.group.rotation.set(0, 0, 0);
    a.group.scale.setScalar(1);
  }
  function move(a, dt, t, d) {
    const [x, z] = dens[a.i];
    // Rats dash and pause. Snakes wind continuously across the trail.
    const f = t * (a.adder ? 0.65 : 1.12) + a.i * 1.61;
    const wary = d < 1.23;
    if (!wary && !a.adder && sin(f * 2.53) < -0.42) return;
    let u = x + sin(f) * 1.87 - a.x,
      v = z + cos(f * 0.77) * 1.39 - a.z;
    if (wary) {
      u += 2.5 * (a.x - player.x);
      v += 2.5 * (a.z - player.z);
    }
    const target = atan2(u, v);
    const speed = (wary ? 1.63 : a.adder ? 0.67 : 1.24) * dt;
    a.angle +=
      atan2(sin(target - a.angle), cos(target - a.angle)) * min(1, dt * 6);
    const nx = a.x + sin(a.angle) * speed,
      nz = a.z + cos(a.angle) * speed;
    if (
      hypot(nx - x, nz - z) < 2.72 &&
      can(nx, nz, a.adder ? 0.57 : 0.39) &&
      ground(nx, nz) === ground(a.x, a.z)
    ) {
      a.x = nx;
      a.z = nz;
      a.phase += speed * 16;
    } else a.angle += dt * 8;
  }
  function aim(yaw, pitch) {
    if (pitch >= -0.21) return null;
    let best = null,
      score = Infinity;
    for (const a of animals) {
      if (a.returnAt) continue;
      const u = a.x - player.x,
        v = a.z - player.z,
        d = hypot(u, v);
      if (d > 3.02 || d < 0.035) continue;
      const front = u * sin(yaw) - v * cos(yaw);
      const sideways = abs(u * cos(yaw) + v * sin(yaw));
      const dy = ground(a.x, a.z) - ground(player.x, player.z);
      const tilt = atan2(dy - 1.4, d);
      const cost = sideways + abs(pitch - tilt) * 1.4 + 0.2 * d;
      if (
        front > 0 &&
        sideways < 0.49 + d * 0.19 &&
        abs(dy) <= 0.65 &&
        abs(pitch - tilt) < 0.96 &&
        cost < score &&
        clear(a)
      ) {
        best = a;
        score = cost;
      }
    }
    return best;
  }
  function tick(dt, t, elapsed, yaw, pitch, trust = 0, wildTarget = null) {
    for (const a of animals) {
      const { group } = a;
      const d = hypot(a.x - player.x, a.z - player.z);
      if (a.returnAt && elapsed >= a.returnAt && d > 13) {
        home(a);
        a.returnAt = 0;
      }
      const age = a.returnAt ? max(0, elapsed + pestDelay - a.returnAt) : 0;
      group.visible = d < 24 && (!a.returnAt || age < 0.54);
      if (!group.visible) continue;
      if (a.returnAt) {
        const k = min(1, age / 0.54);
        group.rotation.z = k * 2.7;
        group.scale.setScalar(1 - k * k);
        group.position.y = ground(a.x, a.z) + 0.4 * sin(k * Math.PI);
        continue;
      }
      if (dt > 0) move(a, dt, t, d);
      group.position.set(a.x, ground(a.x, a.z), a.z);
      group.rotation.y = a.angle;
      a.pose(a.phase, t + a.i);
    }
    const prey = wildTarget || aim(yaw, pitch);
    label.hidden = !prey;
    if (prey) {
      const gain = min(100 - trust, prey.reward);
      const text =
        prey.name +
        (gain ? "  ·  +" + gain + " trust" : "  ·  Trust at maximum");
      if (label.textContent !== text) label.textContent = text;
    }
  }
  function kill(a, elapsed) {
    if (a.returnAt) return;
    a.returnAt = elapsed + pestDelay;
    label.hidden = true;
    const pos = new T.Vector3(a.x, ground(a.x, a.z) + 0.18, a.z);
    fx.burst(pos, "dust", 9);
    fx.burst(pos, "spark", 5);
    audio.brush(a.adder ? 4400 : 1500, 190, 0.14, 0.19);
    audio.tone(a.adder ? 280 : 1060, a.adder ? 70 : 370, 0.12, 0.062);
  }
  return {
    tick,
    kill,
    aim,
    animals,
    snapshot: () => animals.map((a) => a.returnAt),
    restore(values) {
      label.hidden = true;
      for (const a of animals) {
        home(a);
        a.returnAt = values[a.i];
        a.group.visible = false;
      }
    },
  };
}
