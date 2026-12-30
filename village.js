import { crateRepairs, hammerPose } from "./repairs";
import { townVoices } from "./town-voices";
import * as T from "three";
import { hideRack } from "./leatherwork";
import { loom, bench, chestX, leatherBench } from "./layout.mjs";
import { woodcutting } from "./woodcutting";
import { workplace } from "./village-work";
import { livestock } from "./animals";
import { drinkingHorn } from "./models.mjs";

const scareDuration = 5.7;
const fallDuration = 1.18;
const { sin, cos, hypot, atan2, min, max, PI } = Math;
const wood = 0x743d20,
  honey = 0xc88842,
  iron = 0x65717a,
  flax = 0xe8cf92;
const jobs = [
  ["weaving", "carrying wool"],
  ["fishing", "sorting fish"],
  ["hoeing", "gathering grain"],
  ["carpentry", "carrying logs"],
  ["trading", "carrying grain"],
  ["tending sheep", "hauling hay"],
  ["hoeing", "gathering grain"],
  ["carpentry", "carrying logs"],
  ["tending sheep", "hauling hay"],
  ["carpentry", "carrying logs"],
];
const basket = [
  [0, 1, 0, 5.2, 4.5, 4.5, 0xb57c3d],
  [0, 3, 0, 5.6, 0.61, 4.9, wood],
  [0, -0.43, 0, 5.4, 0.61, 4.8, wood],
  [0, 3.45, 0, 4.5, 1.3, 3.9, flax],
];
const tools = {
  "carrying logs": [
    [1, 0, 0, 10, 2, 2, wood],
    [1, 1.75, 1, 10.3, 1.7, 1.7, honey],
    [1, 0, 2, 10, 2, 2, wood],
  ],
  "sorting fish": [
    ...basket,
    [0, 4.6, 0, 4.9, 1.29, 1.63, 0x759bb6],
    [2.51, 4.83, 0, 1.2, 1.76, 0.58, 0x43708b],
  ],
  weaving: [
    [0, 0, 0, 3.5, 1.25, 1.75, flax],
    [0, 0.3, 0, 1, 1, 2, 0xa4372d],
  ],
  hoeing: [
    [0, -1.65, 4, 0.81, 1, 14.8, wood],
    [0, -3.25, 11, 3.6, 3.84, 0.78, iron],
  ],
  carpentry: [
    [0, 0, 3, 0.92, 1, 10, wood],
    [0, 0, 7, 3.26, 4, 2.7, iron],
  ],
  "tending sheep": [
    [0, 2, 0, 0.75, 20, 0.86, honey],
    [1.22, 12, 0, 2.9, 0.92, 1, honey],
  ],
};
import { forgeX, forgeZ } from "./wilds.mjs";
export function village(ctx) {
  const {
    actors,
    player,
    clear,
    can,
    move,
    steer,
    mesh,
    towns,
    ground,
    fx,
    award,
    note,
    audio,
  } = ctx;
  const animals = livestock(ctx);
  const logger = woodcutting(ctx);
  const repairs = crateRepairs(ctx,animals);
  const friends = actors.filter((a) => a.friend);
  const voices = townVoices(friends, player, ctx.villageWomen, audio, clear);
  // Leave the doors and central aisles open when people flee a raid.
  const shelters = [
    [-7.64, -7.15, PI / 2],
    [-9.64, 5.35, PI / 2],
    [-6.36, 5.35, -PI / 2],
    [-4.36, -7.15, -PI / 2],
    [-7, -10.55, PI / 2],
  ];
  for (const [x, z] of towns) {
    const props = [];
    const base = ground(x, z);
    const b = (u, y, v, ...data) =>
      props.push([x + u, base + y, z + v, ...data]);
    const [lx, lz] = loom,
      [bx, bz] = bench;
    for (const s of [-1, 1]) {
      b(lx, 0.92, lz + s * 0.67, 0.1, 1.84, 0.12, wood);
      b(bx + s * 0.58, 0.41, bz, 0.17, 0.82, 0.53, wood);
    }
    b(lx, 1.74, lz, 0.16, 0.16, 1.55, honey);
    for (let i = 0; i < 13; i++) {
      b(
        lx,
        1.24,
        lz - 0.57 + i * 0.094,
        0.065,
        0.94,
        0.09,
        i % 4 === 0 ? 0x9f3634 : flax,
      );
      b(lx, 0.61, lz - 0.57 + i * 0.094, 0.023, 0.41, 0.023, flax);
      if (i % 2 === 0)
        b(lx, 0.39, lz - 0.57 + i * 0.094, 0.11, 0.16, 0.11, 0x675550);
    }

    b(bx, 0.85, bz, 1.8, 0.15, 0.79, honey);
    if (z === towns[1][1]) hideRack(b, ...leatherBench);
    if (z === towns[2][1]) {
      // A spare painted shield hangs on the street-facing end of Ketvox's bench.
      for (let i = -5; i <= 5; i++) {
        const h = Math.round(Math.sqrt(30 - i * i)) * 0.081;
        b(bx - 0.91, 0.58, bz + i * 0.081, 0.1, h * 2, 0.081, iron);
        b(
          bx - 0.98,
          0.58,
          bz + i * 0.081,
          0.06,
          h * 2 - 0.12,
          0.079,
          i % 2 ? 0x246f78 : 0x194856,
        );
      }
      b(bx - 1.03, 0.58, bz, 0.06, 0.61, 0.072, 0xf0bc61);
      b(bx - 1.04, 0.58, bz, 0.06, 0.08, 0.64, 0xf0bc61);
      b(bx - 1.08, 0.58, bz, 0.11, 0.21, 0.21, iron);
      b(bx - 1.14, 0.58, bz, 0.06, 0.14, 0.14, honey);
      for (const s of [-1, 1])
        b(bx + s * 0.73, 0.95, bz, 0.13, 0.05, 0.77, iron);
    } else b(bx, 1, bz, 1.42, 0.16, 0.32, wood);
    for (let i = 0; i < 3; i++) {
      b(bx, 0.13, bz - 0.8 + i * 0.23, 1.38, 0.24, 0.21, wood);
      b(bx, 0.36, bz - 0.8 + i * 0.23, 1.38, 0.22, 0.21, honey);
    }
    for (let i = 0; i < 4; i++)
      b(-3.9 - i * 0.23, 0.14, 0.5, 0.2, 0.28, 0.68, 0xd5ad59);
    // Banded food chest just beside the road.
    b(chestX, 0.39, 0, 1.07, 0.78, 0.86, wood);
    b(chestX, 0.82, 0, 1.16, 0.19, 0.91, honey);
    for (let s of [-1, 1])
      b(chestX + s * 0.39, 0.48, 0, 0.11, 0.93, 0.96, iron);
    b(chestX, 0.71, 0.47, 0.21, 0.26, 0.08, 0xe8bb51);
    mesh(props);
  }
  {
    const props = [],
      base = ground(forgeX, forgeZ);
    const block = (u, h, v, ...shape) =>
      props.push([forgeX + u, base + h, forgeZ + v, ...shape]);
    // Stone firebox with a coal bed and stepped flue.
    for (let row = 0; row < 4; row++)
      for (const s of [-1, 1])
        block(
          0.47 + s * 0.204,
          0.106 + row * 0.2,
          0,
          0.399,
          0.193,
          0.75,
          (row + (s === 1 ? 1 : 0)) % 2 ? 0x63636a : 0x81766a,
        );
    block(0.47, 0.82, 0, 0.83, 0.07, 0.77, 0x342c27);
    for (let i = 0; i < 6; i++)
      block(
        0.17 + i * 0.119,
        0.87,
        0.08,
        0.106,
        0.055,
        0.45,
        i % 2 ? 0xee5719 : 0xffa438,
      );
    for (const s of [-1, 1])
      block(0.47 + s * 0.365, 1.025, 0, 0.135, 0.38, 0.76, 0x605856);
    block(0.47, 1.24, -0.29, 0.82, 0.88, 0.17, 0x504745);
    for (let i = 0; i < 6; i++)
      block(
        0.47,
        1.67 + 0.23 * i,
        0,
        0.99 - min(i, 3) * 0.139,
        0.225,
        0.8 - min(i, 3) * 0.09,
        i % 2 ? 0x584f4c : 0x716865,
      );
    block(0.47, 3.02, 0, 0.74, 0.14, 0.65, 0x343c46);
    ctx.fire(forgeX + 0.47, base + 1.07, forgeZ + 0.12, "brazier");
    // Banded oak stump, horned anvil and a hot sword blank.
    block(-0.39, 0.315, 0, 0.6, 0.63, 0.58, wood);
    for (const y of [0.13, 0.54])
      block(-0.39, y, 0, 0.64, 0.08, 0.62, 0x353945);
    block(-0.39, 0.68, 0, 0.62, 0.12, 0.48, iron);
    block(-0.39, 0.81, 0, 0.34, 0.21, 0.29, 0x384455);
    block(-0.4, 0.955, 0, 0.72, 0.13, 0.36, 0x6f8090);
    block(-0.4, 1.035, 0, 0.73, 0.035, 0.37, 0xb9ccd1);
    block(-0.815, 0.99, 0, 0.16, 0.09, 0.18, iron);

    // Hanging sword sign, facing the main road.
    block(0.4, 2.72, 1.18, 0.14, 0.14, 2.46, wood);
    block(-0.39, 2.72, 2.26, 1.72, 0.14, 0.14, wood);
    block(-0.84, 2.22, 2.26, 0.1, 0.86, 0.52, 0x783529);
    for (const y of [1.8, 2.64])
      block(-0.84, y, 2.26, 0.13, 0.067, 0.59, honey);
    block(-0.906, 2.3, 2.26, 0.026, 0.47, 0.078, 0xffefce);
    block(-0.906, 2.03, 2.26, 0.029, 0.068, 0.33, 0xffc753);
    block(-0.906, 1.926, 2.26, 0.03, 0.15, 0.06, 0xffc753);

    // Open-sided timber shelter on the far side of the firebox.
    for (const s of [-1, 1]) {
      block(2.55, 1.16, 1 + s * 1.65, 0.18, 2.32, 0.18, wood);
      block(2.55, 2.28, 1 + s * 1.65, 3, 0.18, 0.2, honey);
    }
    for (let j = 0; j < 9; j++) {
      block(
        3.96,
        1.16,
        -0.56 + j * 0.39,
        0.18,
        2.32,
        0.38,
        j % 2 ? wood : 0x754328,
      );
      block(
        1.34 + j * 0.34,
        2.67 - j * 0.052,
        1,
        0.36,
        0.17,
        3.99,
        j % 2 ? 0x594036 : 0x704634,
      );
    }
    mesh(props);
  }
  // Destinations are offsets from the settlement center, with a facing angle.
  const stations = [
    [
      [loom[0] + 0.85, loom[1], -PI / 2],
      [-3.75, 2.2, -1],
    ],
    [
      [11.78, -2, 0.82],
      [4, 1.85, 1],
    ],
    [
      [-4.35, 10.4, 0],
      [-4, 7.7, 1],
    ],
    [
      [bench[0], bench[1] + 1, PI],
      [4.4, 3.15, PI],
    ],
    [
      [-4, 0.95, PI],
      [-3.4, 3.25, 0],
    ],
    [
      [4, 8.2, 0.9],
      [3, 6.3, -1],
    ],
    [
      [-4.35, 10.4, 0],
      [-4, 7.7, 1],
    ],
    [
      [bench[0], bench[1] + 1, PI],
      [4.4, 3.15, PI],
    ],
    [
      [4, 8.2, 0.9],
      [3, 6.3, -1],
    ],
    [
      [bench[0], bench[1] + 1, PI],
      [4.4, 3.15, PI],
    ],
  ];
  stations[7] = [[0, 1, PI]];
  // Coordinates are relative to the forge.
  stations[14] = [
    [-7, -1.28, PI],
    [-4, -3.5, -PI / 2],
  ];
  stations[15] = [
    [6, -0.25, PI],
    [1.7, -3, PI / 2],
  ];
  stations[16] = [[leatherBench[0], leatherBench[1] + 1, PI]];
  jobs[16] = ["weaving"];
  jobs[14] = ["baking", "carrying grain"];
  jobs[15] = ["carpentry", "carrying logs", "chopping birch"];
  for (const a of friends) {
    a.town =
      a.id === 16
        ? 1
        : a.id === 7 || a.id >= 14
          ? 4
          : a.elder
            ? a.id - 10
            : a.id >= 8
              ? 3
              : a.id >= 6
                ? 0
                : Math.floor(a.id / 2);
    if (a.elder) {
      stations[a.id] =
        a.id === 12
          ? [[bench[0], bench[1] + 1, PI]]
          : [
              [-3.53, -2.86, 1.21],
              [2.23, 3.37, -1.9],
            ];
      jobs[a.id] = [];
    }
    a.heading = stations[a.id][0][2];
    a.horn = mesh(drinkingHorn(false), a.parts.arm, true, a.skin);
    a.horn.name = "Hearth horn";
    a.horn.scale.setScalar(0.65);
    a.horn.visible = false;
    a.gear = jobs[a.id].map((job) => {
      if (job === "chopping birch") return logger.axe;
      if (job === "baking" || job === "fishing")
        return workplace(ctx, a, job);
      const item = mesh(tools[job] || basket, a.parts.arm, true, a.skin);
      item.position.set(0, -4.76, 3);
      item.visible = false;
      return item;
    });
  }
  // If the assigned doorway is guarded, use the other hall. Both refuge
  // points lie off the center aisle. Commit to one while the danger lasts.
  function refuge(a, home, enemy) {
    if (a.town === 4) return home;
    const [x, z] = towns[a.town];
    const north = home[1] < 0;
    const clearance = (doorX, doorZ) =>
      hypot(x + doorX - enemy.x, z + doorZ - enemy.z);
    const front = clearance(-6, -5.5),
      rear = clearance(-8, 7);
    if (a.elder && front < 4.7 && rear > front) return [-9.04, 1.55, PI / 2];
    if (north && front < 4.7 && rear > front)
      return shelters[home === shelters[0] ? 1 : 2];
    if (!north && rear < 4.7 && front > rear)
      return shelters[home === shelters[1] ? 0 : 3];
    return home;
  }
  // Sight is relative to the villager. A sentry doesn't have to be chasing the
  // player to be dangerous. Remember the encounter while the route is unsafe.
  function knockDown(a) {
    a.fright = scareDuration;
    a.heading = atan2(player.x - a.x, player.z - a.z);
    a.stagger = 0.19;
    a.navigation = a.alarm = null;
  }
  function threat(a, dt) {
    a.fright = max(0, (a.fright || 0) - dt);
    if (a.alarm?.enemy === player && !a.fright) a.navigation = a.alarm = null;
    const fleeingPlayer = a.fright > 0;
    let nearest = fleeingPlayer ? player : null,
      range = fleeingPlayer
        ? min(5.7, hypot(player.x - a.x, player.z - a.z))
        : 5.7;
    for (const b of actors) {
      if (b.friend || b.boarding || b.life <= 0) continue;
      const d = hypot(b.x - a.x, b.z - a.z);
      if (d < range && clear(b, 0, a)) {
        range = d;
        nearest = b;
      }
    }
    if (nearest) {
      if (a.alarm?.enemy !== nearest) {
        a.alarm = { enemy: nearest, x: a.x, z: a.z, turn: 0 };
        a.navigation = null;
      }
      a.alarm.wait = 3.2;
      return nearest;
    }
    if (a.alarm) {
      const { enemy, x, z } = a.alarm;
      if (
        (a.alarm.wait -= dt) <= 0 &&
        (enemy.life <= 0 || hypot(enemy.x - x, enemy.z - z) >= 6.3)
      )
        a.alarm = a.navigation = null;
    }
    return false;
  }

  // Choose a free lane before attempting the trip home. Score the entire
  // stride against walls, drop-offs, bystanders and all nearby enemies.
  function breakAway(a, enemy, dt, gx, gz) {
    const memory = a.alarm;
    if ((memory.turn -= dt) > 0) {
      if (memory.direction === undefined) return false;
      a.facing = memory.direction;
      if (
        move(a, sin(a.facing) * dt * 3.25, cos(a.facing) * dt * 3.25) > 0.0001
      )
        return true;
    }
    const away = atan2(a.x - enemy.x, a.z - enemy.z);
    const minimumGap = min(3.6, hypot(a.x - enemy.x, a.z - enemy.z)) - 0.04;
    let best = -Infinity,
      heading;
    const home = atan2(gx - a.x, gz - a.z);
    for (let i = 0; i < 16; i++) {
      const dir = away + (i * PI) / 8,
        u = sin(dir),
        v = cos(dir);
      let y = ground(a.x, a.z);
      for (let k = 1; k <= 10; k++) {
        const x = a.x + k * u * 0.25,
          z = a.z + k * v * 0.25,
          h = ground(x, z);
        if (
          Math.abs(h - y) > 0.55 ||
          !can(x, z, 0.315) ||
          hypot(x - player.x, z - player.z) < 0.9
        )
          break;
        y = h;
        let safety = a.fright ? min(6, hypot(x - player.x, z - player.z)) : 6;
        for (const b of actors) {
          if (b === a || b.life <= 0) continue;
          const d = hypot(x - b.x, z - b.z);
          if (d < 1.05) {
            safety = 0;
            break;
          }
          if (!b.friend) safety = min(safety, d);
        }
        if (safety < minimumGap || !safety) break;
        const score =
          safety +
          0.09 * k +
          0.5 * cos(dir - home) +
          0.28 * cos(dir - a.heading);
        if (score > best) {
          best = score;
          heading = dir;
        }
      }
    }
    memory.turn = 0.16;
    memory.direction = heading;
    if (heading === undefined) return false;
    a.facing = heading;
    return move(a, sin(heading) * dt * 3.25, cos(heading) * dt * 3.25) > 0.0001;
  }
  function routine(a, dt, hour, time, danger, chat) {
    if (a.fright > scareDuration - fallDuration) {
      a.fleeing = a.atHearth = false;
      a.working = -1;
      a.activity = "getting up";
      return false;
    }
    let [x, z] = a.town === 4 ? [forgeX, forgeZ] : towns[a.town],
      home =
        a.id === 7
          ? [2.95, 1, -PI / 2]
          : a.id === 14
            ? [-11.55, -7.7, PI / 2]
            : a.id === 15
              ? [6.55, -7.7, -PI / 2]
              : a.id === 16
                ? [5.45, -6.35, PI / 2]
                : a.elder
                  ? shelters[4]
                  : shelters[a.town === 0 && a.id >= 6 ? a.id - 4 : a.id % 2];
    const resting = hour >= 19 || hour < 6;
    const alarm = raid?.town === a.town || !!a.alarm;
    if(!alarm && !resting && !a.fright){
      const work=repairs.routine(a,dt);
      if(work!==null)return work;
    }
    const logging = a.id === 15 && !alarm && !a.fright && logger.task(a, hour, resting);
    const slot = logging ? logging[2] :
      a.id === 7 || a.id === 12 || a.id === 16
        ? 0
        : hour >= 17
          ? 1
          : Math.floor((hour - 8 + a.id * 0.047) / 1.85) & 1;
    // Keep hands on the job while the player watches. Talking still opens the portrait.
    if (!resting && slot === 0 && a.gear[0]?.work) chat = false;
    if (a.alarm) home = a.alarm.shelter ??= refuge(a, home, a.alarm.enemy);
    if (logging) chat = false;
    let [u, v, angle] = logging
      ? [logging[0] - x, logging[1] - z, logging[3]]
      : resting || alarm ? home : stations[a.id][slot];
    let dist = hypot(x + u - a.x, z + v - a.z);
    // Looking at a returning craftsperson must not stop them short of the bench.
    if (!resting && dist > 0.22 && (a.id === 16 || a.id === 7)) chat = false;
    a.facing = angle ?? 0;
    let walking = false;
    const close = danger && hypot(danger.x - a.x, danger.z - a.z) < 4.25;
    if (a.evacuating !== alarm) {
      a.evacuating = alarm;
      a.navigation = null;
    }
    if (alarm && dt) {
      if (close) {
        a.navigation = null;
        walking = breakAway(a, danger, dt, x + u, z + v);
      } else if (dist > 0.22) {
        // Don't run back through the player to reach a hall behind them.
        const retreating =
          danger === player &&
          clear(player, 0, a) &&
          (player.x - a.x) * (x + u - a.x) + (player.z - a.z) * (z + v - a.z) >
            0 &&
          hypot(player.x - a.x, player.z - a.z) < 5.2;
        if (!retreating) walking = steer(a, x + u, z + v, dt, 2.95, 0.19);
      }
      if (!walking && danger) a.facing = atan2(danger.x - a.x, danger.z - a.z);
    } else if (chat && !alarm) {
      a.facing = atan2(player.x - a.x, player.z - a.z);
    } else if (dist > 0.22 && dt)
      walking = steer(a, x + u, z + v, dt, a.elder ? 0.83 : 1.24, 0.19);
    a.fleeing = alarm && walking;
    if (dist <= 0.22 || chat) a.navigation = null;
    if (dt === 0 && !chat && !a.fright) a.heading = a.facing;
    a.heading +=
      atan2(sin(a.facing - a.heading), cos(a.facing - a.heading)) *
      min(1, dt * (alarm ? 14 : 8));
    a.activity = alarm
      ? "taking shelter"
      : chat
        ? "talking"
        : walking || (dist > 0.22 && dt && slot !== 1)
          ? "walking"
          : resting
            ? "resting"
            : a.elder
              ? "sharing counsel"
              : jobs[a.id][slot];
    a.atHearth = resting && !alarm && dist <= 0.22;
    a.working =
      !a.elder && !alarm && !chat && !resting && (dist <= 0.22 || slot === 1)
        ? slot
        : -1;
    return walking;
  }
  const wrist = new T.Quaternion();
  function work(a, t, dt = 0) {
    a.gear.forEach((item, i) => (item.visible = a.working === i));
    const { arm, off } = a.parts;
    a.horn.visible = a.atHearth && !a.elder;
    a.drop = 0;
    if (a.gear[a.working] === logger.axe) return logger.work(a, dt);
    const station = a.gear[0];
    if (station?.work) {
      station.work(dt);
      if (station.visible) return;
    }
    if (a.activity === "getting up") {
      // Slip onto the hip, brace with one arm, then rock forward onto the feet.
      const s = scareDuration - a.fright,
        ease = T.MathUtils.smoothstep;
      const drop = ease(s, 0, 0.32) * (1 - ease(s, 0.77, fallDuration));
      a.drop = drop;
      const brace = ease(s, 0.08, 0.36) * (1 - ease(s, 0.54, 0.94));
      const rise = ease(s, 0.58, 0.85) * (1 - ease(s, 0.85, fallDuration));
      const tilt = -0.76 * brace + 0.34 * rise;
      const g = a.group;
      g.rotation.x = tilt;
      g.rotation.z = 0.13 * a.side * drop;
      const hip = 0.6 * a.size;
      const back = hip * sin(tilt) + 0.1 * drop;
      g.position.x -= sin(a.heading) * back;
      g.position.z -= cos(a.heading) * back;
      g.position.y += hip * (1 - cos(tilt)) - 0.39 * a.size * drop;
      a.parts.left.rotation.x = -1.49 * drop - tilt;
      a.parts.right.rotation.x = -1.57 * drop - tilt;
      arm.rotation.set(-tilt + 0.36 * brace - 0.95 * rise, 0, -0.56 * drop);
      off.rotation.set(
        -tilt - (a.elder ? 0.72 : 0.85) * drop,
        0,
        (a.elder ? 0.19 : 0.47) * drop,
      );
      return;
    }
    if (a.elder) {
      const gait = sin(a.step);
      a.group.rotation.x += 0.048;
      off.rotation.set(-0.045 + 0.063 * gait, 0, 0.025);
      arm.rotation.x =
        a.activity === "talking"
          ? -0.84 + 0.16 * sin(3 * t)
          : -0.17 - 0.17 * gait;
      return;
    }
    if(a.mallet && a.gear[a.working]===a.mallet){
      hammerPose(a,a.mallet);
      return;
    }
    if (a.working < 0) {
      if (a.fleeing) {
        const stride = sin(a.step) * 0.72;
        a.group.rotation.x += 0.13;
        arm.rotation.x = -0.32 + stride;
        off.rotation.x = -0.32 - stride;
      } else if (a.activity === "taking shelter") {
        a.group.rotation.x += 0.16;
        arm.rotation.x = off.rotation.x = -1.08;
        arm.rotation.y = 0.45;
        off.rotation.y = -0.45;
      } else if (a.atHearth) {
        // Offset each toast. Keep the cup upright until it reaches the face.
        const phase = (t + a.id * 2.68) % (8.4 + 0.37 * (a.id % 4));
        const ease = T.MathUtils.smoothstep;
        const lift = ease(phase, 1, 1.89) * (1 - ease(phase, 3.1, 4));
        const tip = ease(phase, 1.81, 2.32) * (1 - ease(phase, 2.78, 3.2));
        a.group.rotation.x += 0.034 - lift * 0.06;
        arm.rotation.set(-0.59 - 0.61 * lift, 0.07 + 0.37 * lift, 0, "YXZ");
        off.rotation.x = -0.25 - 0.35 * lift;
        // Counter-rotate the wrist independently of the shoulder.
        a.horn.position.set(0.52, -5.68, 2.9);
        a.horn.rotation.set(
          -0.12 - 0.97 * tip,
          -0.12 - 0.52 * lift,
          -0.17 - 0.1 * lift,
          "YXZ",
        );
        a.horn.quaternion.premultiply(wrist.copy(arm.quaternion).invert());
      } else if (a.activity === "resting") {
        a.group.rotation.x += 0.1;
        arm.rotation.x = -0.7;
      }
      return;
    }
    let f = sin(t * 3.5 + a.id);
    if (
      a.activity === "carpentry" &&
      f > 0.985 &&
      !a.tapped &&
      hypot(player.x - a.x, player.z - a.z) < 10
    ) {
      if (a.id === 7) {
        audio.tone(1190, 870, 0.19, 0.044);
        fx.burst(
          new T.Vector3(forgeX - 0.4, ground(forgeX, forgeZ) + 1.115, forgeZ),
          "spark",
          4,
        );
      }
      audio.brush(560, 180, 0.075, 0.09);
      audio.tone(228, 100, 0.081, 0.048);
    }
    a.tapped = f > 0.985;
    if (a.activity === "hoeing" || a.activity === "carpentry") {
      let farm = a.activity === "hoeing";
      arm.rotation.x = -0.5 + 0.51 * f;
      off.rotation.x = -0.42 + 0.23 * f;
      a.gear[0].rotation.x = (farm ? 0.85 : 0.44) + f * 0.14;
      a.group.rotation.x += 0.105 + f * 0.105;
    } else if (a.activity === "weaving") {
      arm.rotation.x = -1 + f * 0.33;
      off.rotation.x = -1 - f * 0.33;
    } else if (a.activity === "tending sheep") {
      arm.rotation.x = -0.15;
      a.gear[0].rotation.x = 0.15;
    } else {
      arm.rotation.x = -0.46;
      off.rotation.x = -0.46;
      a.gear[a.working].rotation.x = 0.46;
    }
  }
  // Raiders keep their patrol slots until the entire raid ends.
  let raid = null,
    next = 64,
    defenses = 0;
  const looted = new Set();
  let prevHour = 8;
  function launch() {
    const candidates = towns
      .map(([x, z, name], town) => ({
        x,
        z,
        name,
        town,
        d: hypot(player.x - x, player.z - z),
      }))
      .sort((a, b) => a.d - b.d);
    for (let target of candidates) {
      const range = (a) => hypot(a.x - target.x, a.z - target.z);
      const available = actors
        .filter(
          (a) =>
            !a.friend &&
            a.life > 0 &&
            !a.awake &&
            !a.withdraw &&
            range(a) < 42 &&
            range(a) > 6,
        )
        .sort((a, b) => range(a) - range(b));
      if (!available.length || looted.has(target.town)) continue;
      // Never pull a hunter off a road in front of the player.
      const sailor =
        target.town === 0 &&
        available.find((a) => {
          const d = hypot(a.x - player.x, a.z - player.z);
          return d > 18 && (d > 34 || !clear(a) || !a.group.visible);
        });
      if (sailor) {
        available.splice(available.indexOf(sailor), 1);
        available.unshift(sailor);
        sailor.boarding = true;
      }
      raid = {
        ...target,
        sea: !!sailor,
        raiders: available.slice(0, defenses === 0 ? 1 : 2),
        health: 100,
        elapsed: 0,
      };
      for (let a of raid.raiders) {
        a.raiding = true;
        a.siege = false;
      }
      note(
        raid.sea
          ? "Longship at Raven’s Rest!"
          : target.name + " is under attack!",
      );
      audio.tone(130, 102, 1.3, 0.26);
      audio.tone(195, 153, 1.3, 0.1);
      return true;
    }
    return false;
  }
  function siege(a, dt, d, seen) {
    if (a.withdraw) {
      if ((d < 9 && seen) || hypot(a.x - a.homeX, a.z - a.homeZ) < 0.5)
        a.withdraw = a.plunder = false;
      else {
        a.marching = steer(a, a.homeX, a.homeZ, dt, 1.65, 0.48);
        return true;
      }
    }
    if (!a.raiding) return false;
    if (!a.siege && d < 7.5 && seen) {
      a.awake = true;
      return false;
    }
    if (a.wind > 0 && !a.siege) return false;
    a.awake = false;
    const x = raid.x + chestX - a.x,
      z = raid.z - a.z,
      n = hypot(x, z);
    a.facing = atan2(x, z);
    if (a.recovery > 0 || a.hit > 0) return true;
    if (a.wind > 0) {
      a.wind = max(0, a.wind - dt);
      if (a.wind === 0) {
        a.siege = false;
        a.recovery = 0.46;
        a.wait = 1.6;
        raid.health = max(0, raid.health - 12);
        if (d < 18) {
          audio.brush(670, 145, 0.35, 0.29);
          fx.burst(
            new T.Vector3(
              raid.x + chestX,
              ground(raid.x, raid.z) + 0.9,
              raid.z,
            ),
            "dust",
            10,
          );
        }
      }
    } else if (n > 1.85) {
      const i = raid.raiders.indexOf(a);
      a.marching = steer(
        a,
        raid.x + chestX,
        raid.z + (i ? -1 : 1),
        dt,
        1.64,
        0.42,
      );
    } else if (a.wait <= 0) {
      a.siege = true;
      a.wind = a.rank.wind;
      a.attackYaw = a.facing;
    }
    return true;
  }
  function dawn() {
    looted.clear();
    ctx.restockFish();
    for (const a of friends) {
      a.helped = false;
      a.personalTrust = 100;
    }
  }
  function tick(dt, elapsed, hour, t, away = false) {
    logger.tick(dt, elapsed);
    if (prevHour < 6 && hour >= 6) dawn();
    prevHour = hour;
    if (away) {
      for (const a of friends) a.gear[0]?.reset?.();
      next += dt;
      return;
    }
    repairs.dispatch(dt,hour);
    if (!raid && elapsed >= next) {
      launch();
      next = elapsed + 22;
    }
    if (raid) {
      raid.elapsed += dt;
      const cleared = raid.raiders.every((a) => a.life <= 0);
      if (cleared || !raid.health || raid.elapsed > 105) {
        for (const a of raid.raiders) {
          a.boarding = false;
          a.raiding = false;
          if (a.siege) a.wind = 0;
          a.siege = false;
          if (a.life > 0) {
            a.withdraw = true;
            a.plunder = !raid.health;
          }
        }
        if (cleared) {
          defenses++;
          award(15);
          note(raid.name + " defended  ·  +15 trust");
        } else {
          looted.add(raid.town);
          note(raid.name + " lost supplies until dawn");
        }
        next = elapsed + 85;
        raid = null;
      }
    }
    ctx.landing.tick(raid);
    animals.update(dt, t, hour >= 6 && hour < 18, raid, elapsed);
    const flag = document.getElementById("raid");
    flag.hidden = !raid || hypot(player.x - raid.x, player.z - raid.z) > 20;
    if (raid) {
      flag.textContent =
        "⚔  " + raid.name + "   ·   Supplies " + raid.health + "%";
      flag.style.setProperty("--remaining", raid.health + "%");
    }
  }
  return {
    voices,
    campRepair: repairs.routine,
    sleep(skipped) {
      voices.reset();
      // Skip the night without launching or resolving raids off screen.
      next += skipped;
      dawn();
      prevHour = 6;
    },
    snapshot() {
      return {
        next,
        repairs: repairs.snapshot(),
        felled: logger.snapshot(),
        defenses,
        looted: [...looted],
        sighting: animals.snapshot(),
        raid: raid && {
          town: raid.town,
          sea: raid.sea === true,
          health: raid.health,
          elapsed: raid.elapsed,
          raiders: raid.raiders.map((a) => actors.indexOf(a)),
        },
      };
    },
    restore(state, hour) {
      voices.reset();
      repairs.restore(state.repairs);
      logger.restore(state.felled);
      prevHour = hour;
      animals.restore(state.sighting);
      for (const a of friends) {
        a.gear[0]?.reset?.();
        a.navigation = a.alarm = null;
        a.fleeing = a.evacuating = false;
      }
      next = state.next;
      defenses = state.defenses;
      looted.clear();
      for (const id of state.looted) looted.add(id);
      raid = null;
      for (const a of actors) a.boarding = a.raiding = false;
      if (state.raid) {
        const [x, z, name] = towns[state.raid.town];
        const raiders = state.raid.raiders.map((id) => actors[id]);
        raid = { ...state.raid, x, z, name, raiders };
        for (const a of raiders) a.raiding = true;
        if (raid.sea && raid.elapsed < 8.1) raiders[0].boarding = true;
      }
    },
    tick,
    dropHen: animals.dropHen,
    stockAt: animals.stockAt,
    quarry: animals.quarry,
    stock: animals.stock,
    drive: animals.drive,
    knockDown,
    threat,
    routine,
    work,
    siege,
    launch,
    looted,
    get raid() {
      return raid;
    },
    get defenses() {
      return defenses;
    },
  };
}
