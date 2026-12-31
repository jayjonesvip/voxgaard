import * as T from "three";
import { framePortrait } from "./portraits";
import { human } from "./skarvik-models.js";
import { scatter } from "./terrain.js";
const { sin, cos, round, min, max, abs, hypot } = Math;
const { smoothstep, lerp } = T.MathUtils;
export const huts = [
  [42, -95],
  [53, -97],
];
export const inEast = (x, z) => x >= 12 && z < -73;
export const coveName = (x, z) =>
  hypot(x - 48, z + 91) < 15
    ? "Ember Cove"
    : x >= 16 && z < -77
      ? "East Pass"
      : null;
const trail = (x) =>
  -121 + max(0, x - 17) * 0.79 + 1.9 * sin(max(0, x - 17) * 0.22);
export function slope(x, z, base) {
  if (!inEast(x, z)) return base;
  const shore =
    min(
      61 - x,
      max(
        23 - hypot((x - 31) * 0.92, (z + 114) * 1.12),
        17 - hypot(x - 45, (z + 94) * 1.07),
      ),
    ) +
    1.24 * sin(x * 0.58 + z * 0.34) +
    0.79 * cos(z * 0.72);
  if (x >= 55 && abs(z + 88) <= 4 && x > 54 + abs(z + 88) * 0.85) return -8;
  const r = abs(z - trail(x)),
    flat = max(0, 35 - Math.floor(max(0, x - 14 + max(0, z + 119)) * 0.77));
  const crags =
    6 +
    7 * cos(x * 0.45 + z * 0.25) +
    4 * sin(x * 0.17 - z * 0.45) +
    scatter(x, z) * 2;
  const yard = max(abs(x - 47) - 10, abs(z + 92) - 8);
  const elevation = min(
    43,
    max(0, flat + crags * smoothstep(r, 3, 10)),
    max(0, yard) * 3,
  );
  const extension = x <= 44 && r < 3.6 ? flat : min(elevation, shore * 4);
  return round(
    lerp(
      base,
      max(-8, extension),
      max(1 - smoothstep(r, 3, 7), smoothstep(x, 12, 21)),
    ),
  );
}
export function eastRoad(x, z) {
  if (x <= 44 && abs(z - round(trail(x))) <= 2) return 2;
  if (
    x >= 43 &&
    x <= 48 &&
    z >= -102 &&
    z <= -88 &&
    abs(x - (45 + min(2, (z + 101) * 0.2))) <= 1.5
  )
    return 2;
  if (
    (z >= -91 && z <= -89 && x >= 41 && x <= 54) ||
    (abs(x - 53) <= 1 && z >= -94 && z <= -91) ||
    (x >= 49 && x <= 58 && abs(z + 88) <= 1)
  )
    return 1;
  return 0;
}
export function buildCove({ bedPair, box, solid, ground, fire, pine }) {
  const log = 0x835637,
    wood = 0x563322,
    iron = 0x52525e,
    trim = 0xd2974d;
  const wall = (x, y, z, w, h, d, c) => {
    box(x, y, z, w, h, d, c);
    solid(x, z, w, d);
  };
  for (let x = 15; x < 44; x++) {
    const z = round(trail(x)),
      y = ground(x, z);
    for (let s of [-1, 1]) {
      const v = z + s * 3,
        h = ground(x, v);
      if (h < 0 || (v >= -100 && x >= 38)) continue;
      box(x, h + 0.08, v, 0.95, 0.17, 0.52, iron);
      if (x % 6 === 0) {
        wall(x, h + 0.6, v, 0.2, 1.24, 0.2, wood);
        box(x, h + 1.26, v, 0.36, 0.14, 0.36, trim);
        if (s === -1) fire(x, h + 1.39, v, "lamp");
      }
    }
  }
  for (let x = 17; x <= 56; x += 2)
    for (let z = -133; z <= -81; z += 2) {
      const y = ground(x, z);
      if (
        y < 0.5 ||
        abs(z - trail(x)) < 5 ||
        hypot(x - 47, z + 92) < 14 ||
        scatter(x, z, 91) > 0.28
      )
        continue;
      pine(x, z, 4 + scatter(x, z, 23) * 4);
    }
  for (const [x, z] of huts) {
    bedPair(x, z, 2.2, 1.14, 4.3);
    for (let i = 0; i < 9; i++) {
      const y = 0.16 + 0.32 * i,
        c = i < 2 ? iron : i % 2 ? wood : log;
      wall(x, y, z - 3, 6.3, 0.319, 0.4, c);
      for (const s of [-1, 1]) {
        wall(x + s * 3, y, z, 0.39, 0.319, 6.35, c);
        if (i < 4 || i > 6) wall(x + s * 1.96, y, z + 3, 2.25, 0.319, 0.4, c);
        else
          for (const u of [1.15, 2.72])
            wall(x + s * u, y, z + 3, 0.7, 0.319, 0.4, c);
      }
    }
    for (const s of [-1, 1]) {
      wall(x + s * 0.91, 1.28, z + 3, 0.21, 2.56, 0.48, wood);
      wall(x + s * 1.93, 1.74, z + 3, 0.13, 1, 0.2, trim);
      box(x + s * 1.93, 1.74, z + 3, 0.95, 0.12, 0.23, trim);
      wall(x + s * 2.2, 0.31, z, 1.14, 0.62, 4.3, log);
      box(x + s * 2.2, 0.67, z, 1.07, 0.13, 3.85, s > 0 ? 0x3e7376 : 0x9d4033);
      box(x + s * 2.2, 0.81, z - 1.6, 1, 0.21, 0.56, 0xe4d6b7);
      for (let i = 0; i < 8; i++) {
        const u = 3.44 - 0.47 * i;
        box(x + s * u, 2.91 + i * 0.32, z, 0.56, 0.4, 7.62, wood);
        box(
          x + s * u,
          3.11 + i * 0.32,
          z,
          0.57,
          0.18,
          7.23,
          i % 2 ? 0x626f3e : 0x737c41,
        );
        box(x, 2.92 + i * 0.32, z + s * 3, 2 * u + 0.17, 0.33, 0.39, log);
      }
    }
    box(x, 2.62, z + 3, 2, 0.52, 0.45, wood);
    box(x, 5.49, z, 0.31, 0.29, 8, wood);
    box(x, 5.46, z + 3.82, 0.42, 0.42, 0.34, trim);
    fire(x, 2.32, z + 3.45, "pendant");
    box(x, 2.32, z + 3.45, 0.32, 0.43, 0.32, 0xffa52d);
  }
  // Net frames, drying split fish and hand-hooped tubs.
  for (const x of [39, 43]) wall(x, 1, -87, 0.2, 2, 0.2, wood);
  box(41, 1.9, -87, 4.5, 0.17, 0.2, log);
  for (let i = 0; i < 7; i++) {
    const x = 39.5 + i * 0.5;
    box(x, 1.36, -87, 0.22, 0.94, 0.14, i % 2 ? 0x9ba9a7 : 0xdbc799);
    box(x, 1.71, -87, 0.34, 0.16, 0.15, 0x626a6d);
    box(x, 1.04, -87, 0.13, 0.11, 0.19, 0x3e3933);
  }
  for (const [x, z] of [
    [44, -91],
    [54, -91],
    [55, -91],
    [51, -93],
  ]) {
    wall(x, 0.5, z, 0.77, 1, 0.77, log);
    for (const y of [0.2, 0.78]) box(x, y, z, 0.83, 0.1, 0.83, iron);
  }
  for (let i = 0; i < 13; i++) {
    const x = 52 + i * 0.52;
    box(x, 0.025, -88, 0.505, 0.13, 2.32, i % 2 ? log : 0x94603a);
    if (i % 4 === 0)
      for (let s of [-1, 1])
        box(x, -0.54, -88 + s * 1.1, 0.18, 2.11, 0.18, wood);
  }
  for (let i = 0; i < 11; i++) {
    const x = 46.5 + 0.76 * cos(i * 0.571),
      z = -92 + 0.76 * sin(i * 0.571);
    box(
      x,
      0.155,
      z,
      0.43,
      0.27 + scatter(i, 3) * 0.14,
      0.43,
      i % 2 ? iron : 0x696b60,
    );
  }
  for (const s of [-1, 1])
    box(46.5, 0.29, -92, 0.22, 0.22, 1.32, wood, 0, s * 0.77);
  solid(46.5, -92, 1.43, 1.43);
  fire(46.5, 0.35, -92, "campfire");
  wall(48.35, 0.29, -92.7, 1.37, 0.58, 0.69, log);
  box(48.35, 0.61, -92.7, 1.26, 0.1, 0.61, 0x346673);
  // Livvox's carved horse, kept on the end of the old man's bench.
  for (const x of [47.79, 47.98]) box(x, 0.726, -92.63, 0.059, 0.15, 0.102, 0x995332);
  box(47.88, 0.84, -92.63, 0.31, 0.13, 0.126, 0xca8140);
  box(47.9, 0.857, -92.63, 0.113, 0.123, 0.14, 0x964134);
  box(47.77, 0.948, -92.63, 0.11, 0.19, 0.105, 0xcd8641, -0.16);
  box(47.73, 1.013, -92.63, 0.179, 0.077, 0.113, 0xeab767);
}
export function keeper({ scene, mesh, player }) {
  const man = human(mesh, scene, "Torvox"),
    { g, parts } = man;
  const pipe = mesh(
    [
      [1.96, 14.01, 5.5, 0.38, 0.38, 5.58, 0xb77940, 0, 0.6],
      [3.62, 14.5, 7.7, 1.51, 2, 1.54, 0x47261d],
      [3.62, 15.24, 7.7, 1.67, 0.45, 1.67, 0xd3a653],
      [3.62, 15.53, 7.7, 1.23, 0.17, 1.24, 0xef5920],
    ],
    g,
    false,
  );
  const smoke = mesh(
    Array.from({ length: 9 }, () => [0, 0, 0, 1, 1, 1, 0xe7e2d5]),
    g,
    false,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  smoke.frustumCulled = false;
  const o = new T.Object3D();
  const neck = new T.Group(),
    portrait = new T.PerspectiveCamera(55, 1, 0.06, 216);
  g.add(neck);
  neck.add(parts.body);
  neck.position.y = 12;
  const duration = 3.4;
  let response = "",
    began = 0,
    seatedYaw = 0,
    idleTime = 0;
  function finish() {
    if (!response) return;
    response = "";
    g.rotation.y = seatedYaw;
    seated(idleTime, 0, "welcome");
  }
  function respond(kind) {
    response = kind;
    began = performance.now();
    seatedYaw = g.rotation.y;
    g.rotation.y = 0;
  }
  function seated(t, u, mood) {
    const ease = (a, b) => smoothstep(u, a, b);
    const shake =
      response === "shake" || response === "angry"
        ? sin(7.6 * u) * ease(0, 0.3) * (1 - ease(1.2, 1.8))
        : 0;
    const study =
      response === "study" ? ease(0, 0.65) * (1 - ease(1.25, 2.1)) : 0;
    const puff =
      response === "puff" ? ease(0.25, 1.2) * (1 - ease(1.55, 2.7)) : 0;
    const turn = response === "sea" ? ease(0.9, 2.25) : 0;
    const lower =
      response === "sea"
        ? ease(0, 0.85)
        : response === "shake"
          ? 0.65 * ease(0, 0.32) * (1 - ease(1.55, 2.2))
          : response === "study"
            ? 0.45 * study
            : 0;
    const lean = 0.16 * turn + 0.09 * study;
    const breath = 0.1 * sin(t * 3) + 0.23 * puff;
    parts.torso.position.y = breath;
    parts.torso.rotation.x = lean;
    parts.torso.position.z = -6 * lean;
    neck.position.set(0, 12 + breath, 6 * lean);
    neck.rotation.set(
      0.29 * study - 0.1 * puff + 0.06 * lower,
      0.38 * shake -
        0.33 * study +
        0.94 * turn -
        (response === "angry" ? 0.58 * ease(0.2, 1) : 0),
      -0.09 * study,
      "YXZ",
    );
    parts.body.position.y = -12;
    parts.left.rotation.x = parts.right.rotation.x = -1.46;
    parts.off.rotation.x = -1.62 + 0.65 * lower - 0.1 * puff;
    parts.off.position.set(4.65, 12 + breath, 1 + 6 * lean);
    pipe.position.set(
      0.55 * lower,
      breath - 3.85 * lower + 0.44 * puff,
      6 * lean + 0.55 * lower,
    );
    man.face.show(mood, t, 0, u >= duration);
    smoke.material.opacity = 0.32 + 0.22 * puff;
    for (let i = 0; i < 9; i++) {
      const a = (t * 0.51 + i / 9) % 1;
      o.position
        .set(
          3.62 + a * (3 + sin(t * 2 + 4 * a)),
          15.9 + 12 * a,
          7.7 + a * sin(t + 5 * a),
        )
        .add(pipe.position);
      o.scale.setScalar(
        (0.42 + a * 1.75) * (1 + 0.65 * puff) * (1 - smoothstep(a, 0.7, 1)),
      );
      o.rotation.y = a * 3;
      o.updateMatrix();
      smoke.setMatrixAt(i, o.matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;
  }
  function paint(renderer, now) {
    // Only the elder moves during dialogue. Never advance the simulation.
    const u = min(duration, max(0, (now - began) / 1000));
    seated(
      idleTime + u,
      u,
      response === "angry"
        ? "angry"
        : response === "study"
          ? "appraise"
          : response === "shake"
            ? "wary"
            : response === "sea"
              ? "chat"
              : "welcome",
    );
    framePortrait(portrait);
    portrait.position.set(48.35, 1.4, -90.06);
    renderer.clear();
    renderer.render(scene, portrait);
    return u < duration;
  }
  function tick(t, state, dt, yaw) {
    const d = hypot(player.x - 48.35, player.z + 92.7);
    g.visible = d < 49 && !state.island && !state.ride;
    state.flight = max(0, (state.flight || 0) - dt);
    if (!g.visible) return false;
    const f = state.flight,
      run = f > 0,
      retreat = min(1, max(0, 5 - f)) * min(1, f / 2);
    g.position.set(48.35 + retreat * 1.2, run ? 0 : 0.09, -92.36 - retreat * 5);
    g.rotation.set(
      f > 5 ? -1.26 : 0,
      run
        ? f > 2
          ? 2.89
          : -0.24
        : d < 4
          ? Math.atan2(player.x - 48.35, player.z + 92.36)
          : -0.66,
      0,
    );
    man.pose(t, run, run ? 0 : -0.7);
    idleTime = t;
    parts.torso.position.y = parts.body.position.y;
    parts.body.position.y -= 12;
    if (run) parts.off.position.set(5, 12, 0);
    pipe.visible = smoke.visible = !run;
    if (run) man.face.show(f > 5 ? "hurt" : "afraid", t, d);
    else if (d < 18)
      seated(
        t,
        0,
        state.resent > 0 && d < 5 ? "angry" : d < 4 ? "welcome" : "calm",
      );
    else parts.left.rotation.x = parts.right.rotation.x = -1.46;
    return (
      !run &&
      d < 3.38 &&
      (48.35 - player.x) * sin(yaw) + (player.z + 92.36) * cos(yaw) > d * 0.67
    );
  }
  return {
    tick,
    g, parts, neck, pipe, smoke, face:man.face,
    respond,
    finish,
    paint,
    get speaking() {
      return !!response;
    },
  };
}
