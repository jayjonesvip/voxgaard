import { dawnCount } from "./calendar.mjs";
import { keeper } from "./cove";
import * as T from "three";
import { highland, dock, home } from "./skarvik-land";
import { human, beast, skiff } from "./skarvik-models";
const { sin, cos, hypot, abs, floor, max, min, PI } = Math;
const clamp = (x) => min(100, max(0, x)),
  smooth = T.MathUtils.smoothstep;
const jobs = [
  [
    [5, 194, -20, "sleeping"],
    [8, 189, -16, "gathering herbs"],
    [11, 202, -15, "drying fish"],
    [14, 198, -13, "feeding hens"],
    [18, 188, -20, "at the grave"],
    [21, 195, -19, "by the fire"],
    [24, 194, -20, "sleeping"],
  ],
  [
    [4, 239, 24, "sleeping"],
    [8.5, 199, -15, "leaving food"],
    [11.5, 188, 31, "hunting"],
    [14.5, 235, 28, "splitting wood"],
    [17, 245, 26, "practising"],
    [19, 249, 27, "on watch"],
    [21, 240, 25, "sharpening his axe"],
    [24, 239, 24, "drinking"],
  ],
];
const places = ["Ragnavox", "Stenvox"];
const fresh = () => ({
  island: false,
  introduced: false,
  resent: 0,
  flight: 0,
  ride: 0,
  back: false,
  x: dock,
  z: -14,
  trust: [5, 10],
  grudge: [0, 0],
  gift: [-1, -1],
  taken: 0,
  slain: false,
  boss: 0,
  raid: 0,
  raiders: 0,
  crew: 0,
  respawn: [0, 0, 0, 0, 0],
  food: false,
});
export function passage(ctx) {
  const { mesh, scene, player, camera, note, audio, ship, fx, $ } = ctx;
  const { people } = ctx;
  const elder = keeper(ctx);
  const elderTitle = () =>
    people.has("Torvox") ? "Elder Torvox" : "Pipe-smoking elder";
  const boatman = () => people.label("Jayvox", "Ferryman");
  const resident = (i) => people.label(places[i], i ? "Warrior" : "Widow");
  const trustLabel = () =>
    (people.has(places[0]) ? "R " : "W ") +
    s.trust[0] +
    (people.has(places[1]) ? " · S " : " · ⚔ ") +
    s.trust[1];
  const land = highland(ctx),
    { group, can, ground } = land;
  const { boat, pose, ferryman } = skiff(ctx);
  const actors = [],
    items = [],
    birds = [];
  const landing = Array.from({ length: 28 }, (_, i) => 149 + i).find(
    (x) => ground(x, 1) >= 0,
  );
  let s = fresh(),
    focus = null,
    clock = 0,
    day = 0,
    hour = 8,
    moored = false,
    call = 0,
    lastStroke = -1;
  const distance = (a, b = player) => hypot(a.x - b.x, a.z - b.z);
  function add(name, x, z, hp = 0) {
    const id = actors.length,
      person = id < 2 || name === "Draugr" || name === "Hunter";
    const m = person ? human(mesh, group, name) : beast(mesh, group, name);
    const a = {
      ...m,
      id,
      name,
      x,
      z,
      homeX: x,
      homeZ: z,
      hp,
      full: hp,
      wind: 0,
      wait: 1,
      hit: 0,
      anger: 0,
      drop: 0,
      active: false,
      person,
    };
    actors.push(a);
    a.g.visible = false;
    return a;
  }
  const widow = add(places[0], 194, -16),
    stenvox = add(places[1], 240, 28),
    dead = add("Draugr", 213, 40, 330);
  for (const [x, z] of [
    [187, -13],
    [209, 32],
    [244, 29],
  ])
    add("Wolf", x, z, 57);
  add("Rat", 197, -15, 10);
  add("Rat", 238, 25, 10);
  add("Hen", 197, -12);
  add("Hen", 199, -14);
  add("Boar", 194, 31);
  add("Boar", 232, -38);
  add("White stag", 232, -18);
  const crew = Array.from({ length: 5 }, (_, i) =>
    add("Hunter", 168 + i * 1.6, 1, 113),
  );
  const vessel = new T.Group();
  group.add(vessel);
  const hull = [];
  ship(0, 0, (...b) => hull.push(b));
  mesh(hull, vessel);
  vessel.visible = false;
  for (let i = 0; i < 4; i++)
    birds.push(
      mesh(
        [
          [0, 0, 0, 0.21, 0.18, 0.5, 0x171d29],
          [-0.37, 0, 0, 0.64, 0.085, 0.26, 0x131824],
          [0.37, 0, 0, 0.64, 0.085, 0.26, 0x131824],
        ],
        group,
        false,
      ),
    );
  const eyeLight = new T.PointLight(0x69dfff, 0, 6);
  group.add(eyeLight);
  const cup = mesh(
    [
      [0, 0, 0, 0.16, 0.25, 0.16, 0xf2ce95],
      [0.05, -0.16, 0, 0.1, 0.16, 0.1, 0xb0884c],
    ],
    group,
  );
  cup.visible = false;
  const gift = mesh(
    [
      [0, 0.16, 0, 0.48, 0.26, 0.33, 0xc58839],
      [0.14, 0.29, 0, 0.056, 0.024, 0.28, 0xffde91],
    ],
    group,
  );
  gift.position.set(199, 0, -15);
  for (const [x, z, i] of [
    [190, -17, 0],
    [238, 28, 1],
    [207, 42, 2],
    [219, 42, 3],
    [202.5, -16, 4],
  ]) {
    const crate = i < 2,
      fish = i === 4;
    const parts = crate
      ? [
          [0, 0.38, 0, 0.75, 0.74, 0.75, 0x94603a],
          [0, 0.38, 0.4, 0.094, 0.94, 0.08, 0x563322, 0.77],
          ...[-1, 1].map((j) => [
            0,
            0.38 + j * 0.28,
            0,
            0.8,
            0.082,
            0.8,
            0x563322,
          ]),
        ]
      : fish
        ? [
            [0, 1.49, 0.22, 0.29, 0.82, 0.24, 0xd1d5c7],
            [0, 1.13, 0.22, 0.42, 0.16, 0.22, 0x536472],
          ]
        : [
            [0, 0.36, 0, 0.94, 0.72, 0.64, 0x483528],
            [0, 0.74, 0, 1, 0.1, 0.71, 0xb99447],
            [0, 0.4, 0.34, 0.18, 0.21, 0.1, 0xd3a653],
          ];
    const g = mesh(parts, group);
    g.position.set(x, 0, z);
    items.push({ x, z, g, i, crate, fish });
  }
  const open = (x, z, r = 0.3) =>
    can(x, z, r) &&
    !items.some(
      (a) =>
        !a.fish &&
        !(s.taken & (1 << a.i)) &&
        abs(x - a.x) < r + 0.39 &&
        abs(z - a.z) < r + 0.38,
    );
  function move(a, dx, dz) {
    const ox = a.x,
      oz = a.z,
      valid = (x, z) =>
        open(x, z) &&
        abs(ground(x, z) - ground(a.x, a.z)) <= 0.51 &&
        !actors.some(
          (b) =>
            b !== a &&
            b.active &&
            b.drop <= 0 &&
            hypot(b.x - x, b.z - z) < (b.person ? 0.86 : 0.47) &&
            distance(b, a) > hypot(b.x - x, b.z - z),
        );
    if (valid(ox + dx, oz)) a.x += dx;
    if (valid(a.x, oz + dz)) a.z += dz;
    return hypot(a.x - ox, a.z - oz);
  }
  function visible(a) {
    const n = Math.ceil(distance(a) * 3);
    for (let i = 1; i < n - 1; i++) {
      const x = player.x + ((a.x - player.x) * i) / n,
        z = player.z + ((a.z - player.z) * i) / n;
      if (!can(x, z, 0.05) || ground(x, z) > ground(player.x, player.z) + 1.55)
        return false;
    }
    return true;
  }
  function walk(a, x, z, speed, dt) {
    const d = hypot(x - a.x, z - a.z);
    if (d < 0.38 || !dt) return false;
    if (!a.next || a.next < clock || hypot(a.u - a.x, a.v - a.z) < 0.18) {
      [a.u, a.v] = land.route(a, x, z);
      a.next = clock + 0.45;
    }
    let ang = Math.atan2(a.u - a.x, a.v - a.z);
    for (const k of [0, 0.55, -0.55, 1.22, -1.22, 1.62, -1.62]) {
      if (
        move(a, sin(ang + k) * dt * speed, cos(ang + k) * dt * speed) > 0.001
      ) {
        a.g.rotation.y = ang + k;
        return true;
      }
    }
    return false;
  }
  function change(i, v) {
    s.trust[i] = clamp(s.trust[i] + v);
    ctx.dirty();
  }
  function updateResident(a, dt, t, d) {
    const i = a.id,
      [, x, z, job] = jobs[i].find(([end]) => hour < end);
    a.job = job;
    const risk = actors.find(
      (b) => b.active && b.hp > 0 && b.name !== "Rat" && distance(b, a) < 4,
    );
    if (a.drop > 0) {
      const runs = walk(
        a,
        a.x + (a.x - player.x),
        a.z + (a.z - player.z),
        3,
        dt,
      );
      a.pose(t, runs);
      return;
    }
    let walking = false;
    if (risk && !(i && job === "leaving food"))
      walking = walk(a, i ? 240 : 195, i ? 24 : -20, 2.3, dt);
    else if (d < 2.9 && visible(a))
      a.g.rotation.y = Math.atan2(player.x - a.x, player.z - a.z);
    else
      walking = walk(
        a,
        x,
        z,
        i ? (hypot(x - a.x, z - a.z) > 5 ? 2.65 : 1.62) : 1.24,
        dt,
      );
    const working = !walking && hypot(x - a.x, z - a.z) < 1.3 && d >= 2.9;
    if (working && job === "leaving food") s.food = true;
    if (working && job === "sleeping") {
      a.g.rotation.x = -1.5;
      a.g.position.y += 0.47;
    }
    const swing = working && ["practising", "splitting wood"].includes(job);
    if (swing) a.g.rotation.y = job === "practising" ? 0 : PI;
    if (working && job === "drinking") {
      cup.visible = true;
      cup.position.set(a.x, a.g.position.y + 1.51, a.z + 0.44);
      a.g.rotation.y = 0;
    }
    a.pose(
      t,
      walking,
      working
        ? swing
          ? -1.24 + sin(t * 4) * 1.35
          : job === "drinking"
            ? -2.08
            : -0.46 + 0.32 * sin(t * 3)
        : 0,
    );
    if (!i && working && job === "gathering herbs")
      a.g.rotation.x = 0.35 + 0.25 * sin(t * 2);
  }
  function hostile(a, dt, t, d, level) {
    const boss = a === dead,
      animal = !a.person,
      range = animal ? 1.46 : 2.36;
    const dir = Math.atan2(player.x - a.x, player.z - a.z);
    let walking = false;
    a.wait = max(0, a.wait - dt);
    if (a.wind > 0) {
      a.wind = max(0, a.wind - dt);
      if (!a.wind) {
        if (d < range + 0.36 && visible(a) && cos(dir - a.g.rotation.y) > 0.48)
          ctx.harm(a, boss ? 34 : animal ? 12 : 21);
        a.wait = boss ? 1.03 : 1.43;
      }
    } else if (d < (boss ? 23 : a.name === "Hunter" ? 48 : 9) || a.hit > 0) {
      a.g.rotation.y = dir;
      if (d > range || !visible(a))
        walking = walk(
          a,
          player.x,
          player.z,
          boss ? 2.56 : animal ? 3.14 : 2.22,
          dt,
        );
      else if (!a.wait) {
        a.wind = boss ? 1.02 : 0.74;
        audio.brush(260, 730, 0.32, 0.11);
      }
    } else
      walking =
        a.name === "Hunter"
          ? walk(a, 193, -15, 1.75, dt)
          : walk(a, a.homeX + sin(t * 0.25 + a.id) * 3, a.homeZ, 1, dt);
    a.pose(
      t,
      walking,
      a.wind ? -1.72 - a.wind * 0.63 : a.wait > 0.84 ? -0.82 : 0,
    );
    if (a.person) {
      const u = a.wind ? smooth(a.wind, 0, 0.24) : 0;
      a.parts.arm.rotation.z = -0.35 * u;
      a.parts.arm.rotation.x = -(a.wind
        ? 1.22 + 1.24 * u
        : 1.22 *
          smooth(a.wait, (boss ? 1.03 : 1.43) - 0.35, boss ? 1.03 : 1.43));
      a.parts.arm.rotation.y = (1 - u) * 0.43;
    }
    if (animal && a.wind) a.g.rotation.x = -0.34;
  }
  function simulate(dt, t, level, yaw) {
    land.stream(t);
    cup.visible = false;
    gift.visible = s.food;
    birds.forEach((b, i) => {
      b.position.set(
        212 + sin(t * 0.21 + i) * 16,
        9 + cos(t + i),
        44 + cos(t * 0.21 + i) * 13,
      );
      b.rotation.y = t * 0.21 + i + PI / 2;
      b.rotation.z = 0.19 * sin(4 * t + i);
    });
    if (!s.slain && !s.boss && hour < 3 && distance(dead) < 17) {
      s.boss = 330 + level * 14;
      note("Iron scrapes against stone.");
      audio.tone(120, 36, 1.4, 0.22);
      ctx.dirty();
    }
    if (!s.raid) {
      s.raid = clock + 56;
      s.crew = 3 + (day % 3);
      s.raiders = (1 << s.crew) - 1;
    }
    const age = clock - s.raid;
    if (age > 135) {
      s.raid = 0;
      s.raiders = 0;
    }
    vessel.visible = age > 0 && age < 44;
    vessel.position.set(
      landing - 5.7 - 46 * (1 - smooth(age, 0, 10) + smooth(age, 34, 44)),
      0.06 * sin(t * 2),
      1,
    );
    if (age > 0 && age <= dt) note("Oars off the western shore");
    let closest = Infinity,
      enemy = null;
    for (const a of actors) {
      const { id, name, g } = a,
        d = distance(a),
        rat = name === "Rat",
        raider = crew.indexOf(a);
      a.active =
        id < 2 ||
        (a === dead && s.boss > 0) ||
        (id >= 3 && id <= 7 && s.respawn[id - 3] <= clock) ||
        (id >= 8 &&
          id <= 12 &&
          (id !== 12 || (day % 3 === 1 && hour >= 5 && hour < 10))) ||
        (raider >= 0 &&
          age >= 10 &&
          age < 135 &&
          !!(s.raiders & (1 << raider)));
      if (
        raider >= 0 &&
        age > 0 &&
        age < 10 &&
        raider < s.crew &&
        s.raiders & (1 << raider)
      ) {
        g.visible = true;
        g.position.set(vessel.position.x + (raider - 2) * 1.42, -0.26, 1);
        g.rotation.set(0, PI / 2, 0);
        continue;
      }
      if (!a.active) {
        a.drop = max(0, a.drop - dt);
        g.visible = a.drop > 0;
        g.rotation.x = -1.52 * min(1, (1 - a.drop) * 2);
        if (!g.visible) {
          a.x = a.homeX;
          a.z = a.homeZ;
          a.next = 0;
          a.hp = a.full;
          a.wind = 0;
        }
        continue;
      }
      if (a === dead) a.hp = s.boss;
      if (raider < 0 && id >= 3 && a.hp <= 0) a.hp = a.full;
      if (raider >= 0 && a.hp === a.full && a.next === 0) {
        a.hp = a.full = 110 + level * 9;
        for (let j = 0; j < 8; j++) {
          const x = landing + raider + j * 0.5;
          if (open(x, 1, 0.46)) {
            a.x = x;
            a.z = 1;
            break;
          }
        }
        a.next = -1;
      }
      a.drop = max(0, a.drop - dt);
      a.anger = max(0, a.anger - dt);
      a.hit = max(0, a.hit - dt);
      g.visible = d < 54;
      g.rotation.x = 0;
      g.rotation.z = a.hit * 1.03;
      g.position.set(a.x, ground(a.x, a.z), a.z);
      if (a.drop > 3.2) {
        a.face.show("hurt", t, d);
        g.rotation.x = -1.43;
        continue;
      }

      if (id < 2 && !a.anger) updateResident(a, dt, t, d);
      else if (a.person || name === "Wolf") {
        hostile(a, dt, t, d, level);
        if (d < closest && d < 9 && visible(a)) {
          closest = d;
          enemy = a;
        }
      } else {
        const scared = d < (id === 12 ? 9 : 2.4),
          r = id === 12 ? 4 : 2;
        const walking = walk(
          a,
          scared ? a.x + (a.x - player.x) : a.homeX + r * sin(0.43 * t + id),
          scared ? a.z + a.z - player.z : a.homeZ + r * cos(0.34 * t + id),
          scared ? 3.8 : 0.67,
          dt,
        );
        a.pose(t, walking);
      }
      if (a.person && a !== dead && d < 16) {
        const look =
          a.hit > 0.08
            ? "hurt"
            : a.wind
              ? a.wind > 0.34
                ? "snarl"
                : "yell"
              : a.anger
                ? "angry"
                : id >= 2
                  ? "hunt"
                  : a.drop
                    ? "afraid"
                    : g.rotation.x < -1
                      ? "sleep"
                      : d >= 5
                        ? "calm"
                        : s.grudge[id] > day
                          ? "angry"
                          : s.trust[id] < 60
                            ? "wary"
                            : "welcome";
        a.face.show(look, t + a.id, d);
      }
    }
    eyeLight.intensity = s.boss > 0 ? 3 : 0;
    eyeLight.position.set(dead.x, ground(dead.x, dead.z) + 2, dead.z);
    $("quarry").hidden = !enemy;
    if (enemy)
      $("quarry").textContent =
        (enemy.id < 2 ? resident(enemy.id) : enemy.name) +
        " · " +
        (enemy.wind
          ? "Block!"
          : enemy === stenvox
            ? "Enraged"
            : Math.ceil(enemy.hp) + " HP");
    for (const item of items) item.g.visible = !(s.taken & (1 << item.i));
  }
  function hit(yaw, power, pitch) {
    let best = Infinity,
      target;
    for (const a of [...actors, ...items]) {
      if (a.id < 2 && pitch < -0.47) continue;
      if (
        a.i !== undefined
          ? !a.g.visible || a.fish
          : !a.active || a.drop > 0 || (!a.hp && a.id >= 2)
      )
        continue;
      const d = distance(a),
        dot =
          ((a.x - player.x) * sin(yaw) - (a.z - player.z) * cos(yaw)) /
          max(0.001, d);
      if (d < 3.17 && dot > 0.71 && d + (1 - dot) * 3 < best && visible(a)) {
        if (a.i !== undefined && !a.crate) continue;
        best = d + (1 - dot) * 3;
        target = a;
      }
    }
    if (!target) return false;
    const a = target;
    if (a.crate) {
      take(a);
      return true;
    }
    const pos = a.g.position.clone();
    pos.y += a.person ? 1 : 0.32;
    fx.burst(pos, "block", 9);
    audio.tone(140, 33, 0.19, 0.11);
    a.hit = 0.21;
    if (a.id < 2) {
      change(a.id, a.id ? -5 : -15);
      s.grudge[a.id] = day + 1;
      a.drop = 4.2;
      if (a === stenvox) a.anger = 15;
      note(resident(a.id) + " · " + (a.id ? "−5" : "−15") + " personal trust");
      return true;
    }
    a.hp = max(0, a.hp - power);
    if (a === dead) s.boss = a.hp;
    if (a.hp > 0) {
      ctx.dirty();
      return true;
    }
    a.drop = 1;
    a.active = false;
    a.wind = 0;
    if (a === dead) {
      s.slain = true;
      s.trust = [100, 100];
      s.grudge = [0, 0];
      stenvox.anger = 0;
      ctx.reward(210, 6, a);
      note("Draugr laid to rest · Both trust you");
    } else {
      const raider = crew.indexOf(a),
        rat = a.name === "Rat";
      if (raider >= 0) s.raiders &= ~(1 << raider);
      else s.respawn[a.id - 3] = clock + 85;
      const value = raider >= 0 ? 8 : rat ? 2 : 4;
      let earned = false;
      for (const b of [widow, stenvox])
        if (
          raider >= 0 ||
          distance(a, b) < 18 ||
          hypot(a.x - b.homeX, a.z - b.homeZ) < 17
        ) {
          change(b.id, value);
          earned = true;
        }
      ctx.reward(raider >= 0 ? 60 : rat ? 5 : 18, raider >= 0 ? 2 : 0, a);
      note(
        a.name + " defeated" + (earned ? " · +" + value + " local trust" : ""),
      );
    }
    return true;
  }
  function take(a) {
    if (s.taken & (1 << a.i)) return;
    s.taken |= 1 << a.i;
    a.g.visible = false;
    const cost = a.fish ? 8 : a.crate ? 8 : 12,
      who = a.i === 1 ? 1 : 0;
    change(who, -cost);
    if (!a.crate && !a.fish) change(1, -cost);
    ctx.loot(a.i, a);
    note(
      (a.fish
        ? "Salt fish"
        : a.crate
          ? "Crate broken"
          : a.i === 2
            ? "Grave silver"
            : "Barrow vambrace") +
        " · −" +
        cost +
        " trust",
    );
  }
  function begin() {
    s.back = s.island;
    s.ride = 0.001;
    focus = null;
    lastStroke = -1;
    ctx.depart(s.back);
    ctx.dirty();
  }
  function tick(dt, t, elapsed, h, level, yaw, pitch) {
    clock = elapsed;
    hour = h;
    day = dawnCount(clock);
    if (s.lastDawn !== day) {
      s.lastDawn = day;
      s.resent = 0;
      s.taken &= ~16;
      s.food = false;
    }
    const here = s.island ? dock : home,
      at = (h >= 11 && h < 14) || (h >= 17 && h < 20);
    const absent = day % 4 === 3 && !ctx.coin(),
      phase = max(
        smooth(h, 10.4, 11) - smooth(h, 14, 14.6),
        smooth(h, 16.4, 17) - smooth(h, 20, 20.6),
      );
    call = max(0, call - dt);
    moored = s.island || (!absent && at) || call > 0;
    focus = null;
    const byFire = elder.tick(t, s, dt, yaw);
    if (!s.island && !s.introduced && !s.ride) {
      boat.visible = false;
      group.visible = false;
      if (byFire)
        focus = {
          label: "Talk to " + people.label("Torvox", "Pipe-smoking elder"),
          keeper: true,
        };
      else if (hypot(player.x - home, player.z + 14) < 3.1)
        focus = { label: "Inspect mooring", locked: true };
      return;
    }
    if (s.ride) {
      s.ride += dt;
      if (s.ride >= 20) {
        s.ride = 0;
        s.island = !s.back;
        call = 12;
        player.x = s.island ? dock : home - 1;
        player.z = -14;
        ctx.arrive(s.island);
        return;
      }
      const f = smooth(s.ride, 0, 20),
        dir = s.back ? -1 : 1;
      boat.position.set(
        s.back ? dock - f * (dock - home) : home + f * (dock - home),
        -1.13 + 0.052 * sin(t * 2.7),
        -11.48 + sin(PI * f) * 2,
      );
      boat.rotation.y = (-dir * PI) / 2;
      pose(t, true);
      boat.visible = true;
      camera.position.copy(boat.localToWorld(new T.Vector3(0, 1.43, 2.62)));
      camera.rotation.set(
        pitch + 0.019 * sin(t * 2.7),
        -yaw,
        0.026 * cos(t * 1.8),
        "YXZ",
      );
      group.visible = true;
      const stroke = floor((s.ride * 3.6) / (2 * PI));
      if (stroke !== lastStroke) {
        if (stroke === 3)
          note(
            s.back
              ? "Jayvox · Two knocks. Just like old times."
              : "Jayvox · Water carries a man away.",
          );
        if (stroke === 5 && !s.back)
          note("Jayvox · Never washes his deeds away.");
        lastStroke = stroke;
        audio.brush(860, 125, 0.7, 0.17);
      }
      return;
    }
    group.visible = s.island || (player.x > 6 && abs(player.z + 14) < 14);
    const fishing = moored || (!absent && h >= 6 && h < 10.4);
    const offset = moored
      ? 0
      : absent
        ? 60
        : h < 11
          ? 23 * (1 - phase) + 23 * (1 - smooth(h, 5.5, 6))
          : 42 * (1 - phase);
    boat.visible = offset < 42;
    boat.position.set(
      here + (s.island ? -offset : offset),
      -1.13 + 0.05 * sin(t * 2.7),
      -11.48,
    );
    boat.rotation.y = s.island ? PI / 2 : -PI / 2;
    pose(t, offset > 0 && !fishing, fishing);
    if (
      offset > 0 &&
      offset < 18 &&
      floor(t * 2) !== floor((t - dt) * 2) &&
      distance({ x: here, z: -14 }) < 10
    )
      audio.brush(560, 90, 0.38, 0.08);
    if (s.island) simulate(dt, t, level, yaw);
    if (byFire)
      focus = {
        label: "Talk to " + people.label("Torvox", "Pipe-smoking elder"),
        keeper: true,
      };
    else if (hypot(player.x - here, player.z + 14) < 3.1)
      focus = {
        label: moored ? "Talk to " + boatman() : "Inspect mooring",
        ferry: true,
      };
    else if (s.island) {
      let best = Infinity;
      for (const a of [widow, stenvox, ...items]) {
        const d = distance(a);
        if (
          d > 2.93 ||
          d >= best ||
          !a.g.visible ||
          a.drop ||
          a.anger ||
          a.crate ||
          !visible(a) ||
          ((a.x - player.x) * sin(yaw) - (a.z - player.z) * cos(yaw)) / d < 0.73
        )
          continue;
        focus = {
          a,
          label: a.fish
            ? "Steal fish · −8 trust"
            : a.i !== undefined
              ? "Search grave · −12 trust"
              : "Talk to " + resident(a.id),
        };
        best = d;
      }
    }
  }
  function talk(panel, btn, close, trust, level) {
    if (!focus) return close();
    const say = (title, msg, info = "", name, description) => {
      panel.innerHTML =
        people.heading(
          name,
          description,
          name && people.meet(name),
          info,
          title,
        ) +
        "<p>“" +
        msg +
        "”</p>";
    };
    if (focus.locked) {
      say(
        "The mooring",
        "Blue wool, knotted around a pipe stem. The wood is carved with two words. Ember Cove.",
      );
    } else if (focus.keeper) {
      if (s.resent > 0) {
        elder.respond("angry");
        say(
          elderTitle(),
          "Leave me be until dawn.",
          "Personal trust · " + (100 - s.resent) + "/100",
        );
      } else if (level < 5 || trust < 85) {
        const response = trust >= 85 ? "puff" : level >= 5 ? "study" : "shake";
        elder.respond(response);
        say(
          elderTitle(),
          {
            shake:
              "You are not yet worthy, stranger. Earn the troth of our people and temper your blade in battle. Then perhaps we shall speak.",
            puff: "The people speak well of you. You have earned their troth, and mine. But what I know is meant for more seasoned warriors. Return when you have seen more battle.",
            study:
              "I see the makings of a fine warrior. But a strong sword does not make an honorable soul. Earn the troth of our people, and I shall share what I know.",
          }[response],
        );
      } else {
        elder.respond("sea");
        say(
          "Elder Torvox",
          "You have earned both the respect of our people and the scars of a warrior. Sit by my fire, friend. There is something you should know about the waters beyond Voxgaard…”</p><p>“Every child born on this island carries Vox in their name. Some carry it first, others last. We all carry the same promise in it. Our troth. Even those who have forgotten what it means.",
          "",
          "Torvox",
          "Pipe-smoking elder",
        );
        panel.insertAdjacentHTML(
          "beforeend",
          `<p>“My brother${people.has("Jayvox") ? " Jayvox" : ""} used to say you could tell what Vox meant to a man by who he’d let into his boat. After the fire he took a widow and the man who brought her husband’s axe home. He rowed them both to Skarvik, beyond the mist.”</p>` +
            "<p>“Tell the ferryman I still have his pipe. He’ll know I sent you. He fishes by the pier at Raven’s Rest at midday and dusk.”</p>",
        );
        s.introduced = true;
        ctx.dirty();
      }
    } else if (focus.ferry) {
      if (!moored)
        say(
          "The mooring",
          ctx.coin()
            ? "A silver token fits the notch. The ferryman will be here at midday and before dusk, every day."
            : "A frayed blue knot. The ferryman ties up around midday and before dusk. Some days he stays across the water.",
        );
      else {
        say(
          "Jayvox",
          s.island
            ? "Two knocks on the gunwale. I remember. Ready to go home?"
            : trust < 50
              ? "Find yourself another boat."
              : trust < 70
                ? "There are things across that water best left alone."
                : trust < 85
                  ? "I know what you did at Ashwick. Give me time."
                  : ctx.coin()
                    ? "I know that coin. For you I’ll row even on my day off. Keep it."
                    : "Get in. And keep that sword sheathed.",
          s.island
            ? "Passage to Raven’s Rest"
            : "Skarvik · " + trust + " village trust (85 needed)",
          "Jayvox",
          "Ferryman",
        );
        if (s.island || (s.introduced && trust >= 85))
          btn(s.island ? "Return to Voxgaard" : "Sail to Skarvik", () => {
            begin();
            close();
          });
      }
    } else {
      const a = focus.a;
      if (a.i !== undefined) {
        take(a);
        close();
        return;
      }
      const i = a.id,
        grudge = s.grudge[i] > day,
        like = s.trust[i] >= 60;
      const msg = grudge
        ? "Leave me be."
        : s.slain && like
          ? i
            ? "The dead man’s blade is quiet. You have my axe, friend. Ashwick wasn’t the first village he ordered us to burn."
            : "Listen. No iron on stone. You’ll always have a place at my fire. I still miss my husband."
          : like
            ? i
              ? "I followed the order. You didn’t. I envy you that."
              : "I know why you did it. That doesn’t bring him home."
            : i
              ? "You should have stayed dead. I stood with the Jarl that night."
              : "I remember that blue stone. My husband guarded the gate at Ashwick. You cut him down.";
      say(
        grudge ? resident(i) : a.name,
        msg,
        "Personal trust · " + s.trust[i] + " / 100",
        grudge ? null : a.name,
        resident(i),
      );
      if (!grudge && !s.slain)
        panel.insertAdjacentHTML(
          "beforeend",
          i
            ? "<p>“Hear that scraping south of here after midnight? I buried that sword myself.”</p>"
            : "<p>“No one here sleeps while the stones are ringing.”</p>",
        );
      if (!grudge && like && s.gift[i] !== day)
        btn(i ? "Accept iron" : "Share supper", () => {
          s.gift[i] = day;
          ctx.gift(i);
          close();
        });
      if (!grudge && s.trust[i] < 100 && s.gift[i] !== day && ctx.bread() > 0)
        btn("Leave bread · +2 trust", () => {
          ctx.give();
          change(i, 2);
          s.gift[i] = day;
          close();
        });
    }
    btn("Leave", close);
  }
  return {
    land,
    resident,
    trustLabel,
    elder,
    speaker(trust) {
      if (focus?.ferry && moored) return [ferryman, trust, false, true];
      const a = focus?.a;
      if (a && (a === widow || a === stenvox)) {
        const score = s.trust[a.id];
        // The families remain guarded until their own trust reaches 60.
        return [
          a,
          score < 60 ? Math.min(score, 25) : score,
          s.grudge[a.id] > day,
          true,
        ];
      }
    },
    open,
    move,
    hit,
    talk,
    tick,
    actors,
    items,
    get focus() {
      return focus;
    },
    get state() {
      return s;
    },
    snapshot() {
      return {
        ...s,
        people: actors.map((a) => [a.x, a.z, a.hp, a.anger, a.drop]),
        ...(s.island && !s.ride ? { x: player.x, z: player.z } : {}),
        trust: [...s.trust],
        grudge: [...s.grudge],
        gift: [...s.gift],
        respawn: [...s.respawn],
      };
    },
    restore(data, elapsed) {
      elder.finish();
      clock = elapsed;
      s = { ...fresh(), ...structuredClone(data ?? {}) };
      // Pre-introduction saves may resume on the far shore or on the way home.
      if (!s.introduced && s.ride && !s.back) {
        s.ride = 0;
        s.island = false;
        player.x = 11;
        player.z = -14;
      }
      call = 0;
      focus = null;
      for (const a of actors) {
        a.g.rotation.set(0, 0, 0);
        a.x = a.homeX;
        a.z = a.homeZ;
        a.drop = a.hit = a.wind = a.anger = a.next = 0;
        a.hp = a.full;
        a.active = a.g.visible = false;
      }
      if (s.people)
        actors.forEach((a, i) => {
          const [x, z, hp, anger, drop] = s.people[i];
          if (open(x, z)) {
            a.x = x;
            a.z = z;
          }
          a.hp = hp;
          a.anger = anger;
          a.drop = drop;
          if (crew.includes(a) && hp > 0 && s.raid && s.raid + 10 <= clock)
            a.next = -1;
        });
      if (s.island) {
        player.x = open(s.x, s.z) ? s.x : dock;
        player.z = open(s.x, s.z) ? s.z : -14;
      }
    },
    hide() {
      elder.g.visible = group.visible = boat.visible = false;
    },
  };
}
