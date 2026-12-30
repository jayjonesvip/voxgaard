import * as T from "three";
const { sin, cos, PI } = Math;
const ease = T.MathUtils.smoothstep,
  mix = T.MathUtils.lerp;
const wood = 0x824523,
  oak = 0xcc8b47,
  cream = 0xffe5ac;

// A workplace replaces the first handheld item in the villager's regular gear.
// The clock only runs on duty. Stowing the tools also hides all moving parts.
export function workplace(ctx, actor, job) {
  const gear = new T.Group();
  gear.name = job;
  ctx.scene.add(gear);
  const animate =
    job === "fishing" ? fishing(ctx, actor, gear) : baking(ctx, actor, gear);
  let elapsed = 0;
  gear.reset = () => {
    elapsed = 0;
    gear.visible = false;
  };
  gear.work = (dt) => {
    if (!gear.visible) {
      elapsed = 0;
      return;
    }
    elapsed += dt;
    if (!actor.group.visible) return;
    animate(elapsed, dt);
  };
  gear.reset();
  return gear;
}

function fishing({ mesh, audio, player }, a, g) {
  const { arm, off } = a.parts;
  const rod = mesh(
    [
      [0, 0, 0.91, 0.038, 0.038, 2.26, wood],
      [0, 0, 1.71, 0.028, 0.028, 0.78, oak],
      [0, 0, -0.04, 0.062, 0.062, 0.38, 0x4a2821],
      ...[-0.19, 0.12, 0.83, 1.62, 2.06].map((z, i) => [
        0,
        0,
        z,
        i < 2 ? 0.067 : 0.046,
        i < 2 ? 0.067 : 0.046,
        0.047,
        cream,
      ]),
    ],
    g,
  );
  const line = mesh([[0, 0, 0.5, 0.017, 0.017, 1, 0xffedc7]], g, false);
  const bob = mesh(
    [
      [0, 0, 0, 0.116, 0.118, 0.116, 0xf15829],
      [0, 0.076, 0, 0.088, 0.042, 0.088, 0xfff6da],
      [0, 0.139, 0, 0.035, 0.1, 0.035, wood],
    ],
    g,
  );
  const fish = mesh(
    [
      [0, -0.21, 0, 0.135, 0.365, 0.188, 0x75a6ba],
      [0, -0.21, -0.084, 0.117, 0.38, 0.063, 0x315669],
      [0, -0.208, 0.078, 0.121, 0.34, 0.066, 0xe3ede0],
      [0, -0.047, 0, 0.118, 0.112, 0.134, 0x9cbec0],
      [0, -0.41, 0, 0.089, 0.126, 0.085, 0x6395a0],
      [0, -0.49, 0, 0.055, 0.088, 0.22, 0x416c7b],
      [0, -0.24, -0.143, 0.034, 0.14, 0.097, 0xb26a3a],
      ...[-1, 1].flatMap((s) => [
        [0.068 * s, -0.088, 0.035, 0.022, 0.039, 0.036, 0x162433],
        [0.08 * s, -0.23, 0.04, 0.07, 0.086, 0.023, 0xdf9448, s * 0.4],
      ]),
    ],
    g,
  );
  fish.name = "Leifvox catch";
  const splash = mesh(
    Array.from({ length: 10 }, (_, i) => [
      cos(i * 2.4) * 0.28,
      0.03 + (i % 4) * 0.09,
      sin(i * 2.4) * 0.28,
      0.05,
      0.065,
      0.05,
      0xc6eff2,
    ]),
    g,
    false,
  );
  const basket = [];
  for (const sign of [-1, 1]) {
    basket.push(
      [sign * 0.21, 0.16, 0, 0.04, 0.32, 0.4, oak],
      [0, 0.16, sign * 0.19, 0.44, 0.32, 0.04, wood],
    );
    for (const h of [0.05, 0.21, 0.31])
      basket.push(
        [sign * 0.22, h, 0, 0.04, 0.045, 0.44, wood],
        [0, h, sign * 0.2, 0.48, 0.045, 0.04, oak],
      );
  }
  basket.push(
    [0, 0.036, 0, 0.4, 0.07, 0.36, 0x492718],
    [0, 0.18, 0, 0.34, 0.11, 0.125, 0x75a6ba, 0, 0.36],
  );
  const creel = mesh(basket);
  creel.position.set(11.86, 0.12, -13.31);
  const tip = new T.Vector3(),
    axis = new T.Vector3(0, 0, 1),
    delta = new T.Vector3();
  return (elapsed, dt) => {
    const t = elapsed % 9;
    const cast = ease(t, 0, 0.56) - ease(t, 0.56, 1.12),
      flight = ease(t, 0.65, 1.58);
    const bite = ease(t, 3.25, 3.7) - ease(t, 4.25, 4.6);
    const pull = ease(t, 4.12, 5.62),
      land = ease(t, 5.47, 6.52),
      release = ease(t, 6.6, 7.39);
    const raised = pull - ease(t, 7.42, 9);
    const tug = bite * sin(t * 16);
    a.group.rotation.x = 0.105 * flight * (1 - pull) - 0.084 * raised;
    arm.rotation.set(
      -0.51 - 0.95 * cast - 0.63 * raised + 0.083 * tug,
      0.18 + 0.46 * raised,
      0,
      "YXZ",
    );
    off.rotation.set(
      -0.36 - 0.55 * flight - 0.4 * raised,
      -0.65 + 0.27 * land,
      0.05,
      "YXZ",
    );
    rod.position.set(0, -4.76, 2.7);
    arm.localToWorld(rod.position);
    rod.rotation.set(
      -0.38 - 1.21 * cast - 0.59 * raised + 0.048 * tug,
      a.heading + 0.27 * raised,
      0,
      "YXZ",
    );
    tip.set(0, 0, 2.1).applyQuaternion(rod.quaternion).add(rod.position);
    const out = flight - pull;
    bob.position.set(
      mix(tip.x, 14.38, out),
      mix(
        tip.y - 0.8,
        -1.21 + 0.034 * sin(t * 5) - 0.12 * bite + 0.07 * tug,
        out,
      ) +
        sin(PI * flight) * 0.32,
      mix(tip.z, -11.7, out),
    );
    const swing = land - ease(t, 7.25, 8.88);
    bob.position.lerp(delta.set(a.x + 0.32, 1.46, a.z + 0.68), swing);
    delta.subVectors(bob.position, tip);
    line.position.copy(tip);
    line.scale.z = delta.length();
    line.quaternion.setFromUnitVectors(axis, delta.normalize());
    fish.visible = t > 4.24 && t < 7.4;
    fish.position
      .copy(bob.position)
      .lerp(delta.set(11.86, 0.26, -13.31), release);
    fish.rotation.set(
      0.18 * sin(22 * t) + release * 1.57,
      0.55 + 1.3 * land,
      0.31 * sin(t * 15),
    );
    const impact = t < 3 ? t - 1.54 : t - 4.4;
    splash.visible = impact >= 0 && impact < 0.46;
    if (splash.visible) {
      const k = impact / 0.46;
      splash.position.set(14.38, -1.29 + 0.22 * sin(k * PI), -11.7);
      splash.scale.set(0.33 + k, 1 - k, 0.33 + k);
      if (impact < dt && Math.hypot(player.x - a.x, player.z - a.z) < 9)
        audio.brush(2500, 510, 0.23, 0.07);
    }
  };
}

function baking({ mesh, ground, audio, player }, a, g) {
  const x = -67,
    z = 95.9,
    base = ground(x, z) + 0.895;
  const stone = 0x675954,
    light = 0x938275;
  const counter = [
    [0, 0.033, 0.18, 1.74, 0.065, 0.68, oak],
    [0.128, 0.083, 0.31, 0.56, 0.038, 0.41, 0xe7b77a],
  ];
  const oven = [
    [-0.53, 0.104, 0.04, 0.78, 0.08, 0.78, stone],
    [-0.53, 0.29, -0.28, 0.76, 0.39, 0.1, 0x352923],
    [-0.53, 0.15, 0.07, 0.56, 0.028, 0.55, 0x352521],
    [-0.53, 0.52, 0.04, 0.83, 0.12, 0.75, light],
    [-0.53, 0.628, 0.04, 0.62, 0.104, 0.64, stone],
    [-0.53, 0.71, 0.04, 0.39, 0.074, 0.47, light],
  ];
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      oven.push([
        -0.53 + s * (j === 2 ? 0.31 : 0.346),
        0.198 + j * 0.113,
        0.035,
        j === 2 ? 0.17 : 0.116,
        0.111,
        0.72,
        j % 2 ? light : stone,
      ]);
    for (let j = 0; j < 5; j++)
      oven.push([
        -0.53 + s * 0.221,
        0.17,
        -0.13 + j * 0.096,
        0.07,
        0.039,
        0.075,
        j % 2 ? 0xff9029 : 0xff5721,
      ]);
  }
  // Open the oven towards the kneading board, along the length of the table.
  for (const [u, y, v, w, h, d, c] of oven)
    counter.push([v - 0.63, y, -0.4 - u, d, h, w, c]);
  for (let i = 0; i < 12; i++)
    counter.push([
      0.14 + 0.232 * sin(i * 5),
      0.105,
      0.3 + 0.155 * cos(2 * i),
      0.038,
      0.008,
      0.03,
      cream,
    ]);
  const loaf = (top, side, cut) => [
    [0, 0.046, 0, 0.335, 0.092, 0.22, side],
    [0, 0.108, 0, 0.278, 0.05, 0.183, top],
    ...[-1, 0, 1].map((i) => [
      i * 0.087,
      0.134,
      0,
      0.031,
      0.009,
      0.155,
      cut,
      0,
      0.34,
    ]),
  ];
  for (let i = 0; i < 2; i++)
    for (const [u, y, v, ...rest] of loaf(0xe69a3b, 0xb35a1d, cream))
      counter.push([0.639 + u, 0.07 + y, 0.04 + v + i * 0.273, ...rest]);
  mesh(counter.map(([u, y, v, ...rest]) => [x + u, base + y, z + v, ...rest]));
  g.position.set(x, base, z);
  const dough = mesh(loaf(0xffedc6, 0xeed4a1, 0xfff4db), g);
  const bread = mesh(loaf(0xf0a23a, 0xaf5118, 0xffdc8b), g);
  bread.name = "Mayvox loaf";
  const peel = mesh(
    [
      [0, 0, 0, 0.414, 0.029, 0.29, oak],
      [0, 0, 0.327, 0.05, 0.055, 0.47, wood],
    ],
    g,
  );
  const coals = mesh(
    Array.from({ length: 5 }, (_, i) => [
      -0.77,
      0.208,
      -0.05 + i * 0.09,
      0.082,
      0.11,
      0.085,
      i % 2 ? 0xffb227 : 0xf65d16,
    ]),
    g,
    false,
  );
  coals.material = new T.MeshBasicMaterial({
    vertexColors: false,
    toneMapped: false,
  });
  const steam = mesh(
    [
      [0, 0, 0, 0.033, 0.067, 0.034, 0xe3d9c3],
      [0.065, 0.087, 0, 0.047, 0.048, 0.048, 0xffecd1],
      [-0.07, 0.121, 0, 0.035, 0.052, 0.034, 0xdbd0bd],
    ],
    g,
    false,
  );
  const hand = new T.Vector3(0, -4.76, 2.65).normalize(),
    target = new T.Vector3();
  function reach(part, u, y, v) {
    target.set(x + u, base + y, z + v);
    a.group.worldToLocal(target);
    part.quaternion.setFromUnitVectors(
      hand,
      target.sub(part.position).normalize(),
    );
  }
  return (elapsed, dt) => {
    const t = elapsed % 10;
    const knead = 1 - ease(t, 3, 3.6),
      press = (0.5 - 0.5 * cos(t * PI * 2.6)) * knead;
    const load = ease(t, 3.45, 4.35) - ease(t, 7.09, 8.05);
    const into = ease(t, 4.33, 4.98) - ease(t, 6.5, 7.08);
    const rack = ease(t, 8.13, 9.49);
    const paddle = ease(t, 3.12, 3.49) - ease(t, 8.1, 8.42);
    const u = 0.115 - 0.045 * load - 0.66 * into + 0.524 * rack,
      v = 0.34 - 0.21 * load - 0.162 * rack;
    const y =
      0.104 +
      0.058 * paddle +
      0.024 * load +
      0.108 * rack +
      0.148 * sin(PI * rack);
    const rise = ease(t, 5, 6.52);
    dough.visible = t < 5.9;
    bread.visible = t >= 5.9;
    const shape = dough.visible ? dough : bread;
    shape.position.set(u, y, v);
    shape.rotation.y = load * PI * 0.5;
    shape.scale.set(
      1 + 0.23 * press,
      0.85 - 0.37 * press + 0.19 * rise,
      1 + 0.17 * press,
    );
    peel.visible = paddle > 0;
    peel.position.set(u, y - 0.018, v);
    peel.rotation.y = load * PI * 0.5;
    coals.scale.y = 1 + 0.053 * sin(t * 13) + 0.05 * cos(t * 17);
    steam.visible = t > 6.54 && t < 9.51;
    const puff = (t * 1.7) % 1;
    steam.position.set(u + 0.046 * sin(t * 6), y + 0.17 + puff * 0.31, v);
    steam.scale.setScalar(1 - puff);
    a.group.rotation.x = 0.066 + 0.08 * press + 0.04 * into;
    a.group.rotation.z = -0.055 * load + 0.16 * rack;
    const grip = into * 0.5 + load * 0.1;
    reach(
      a.parts.arm,
      u + 0.104 + grip,
      y + 0.2 - 0.12 * press,
      v + 0.14 * paddle + 0.09 * into,
    );
    reach(
      a.parts.off,
      u - 0.104 + grip,
      y + 0.186 - 0.108 * press,
      v + 0.17 * paddle + 0.08 * into,
    );
    if (
      t < 3 &&
      (t + 0.385) % 0.769 < dt &&
      Math.hypot(player.x - a.x, player.z - a.z) < 6
    )
      audio.brush(520, 120, 0.08, 0.034);
  };
}
