import * as T from "three";
const { sin, cos, hypot, max, min, round, atan2, floor } = Math;
import { inDeepwood } from "./wilds.mjs";
export const trollNight = (h) => h >= 18 || h < 6;
export const trollHealth = () => 2500;
export const lastTrollLevel = 20;

export function woodWarning(id, h, health = 2500) {
  if (!health)
    return id % 3 === 1
      ? "The Deepwood’s gone quiet since you slew the last troll. Even the deer have come back."
      : "";
  if (health <= 625)
    return "The last troll limps through the Deepwood now. Mind that second swing when it roars.";
  if (health < 2500)
    return "We heard the wounded troll howling in the Deepwood, north of Ashwick.";
  if (h < 16 && h >= 6) return "";
  return [
    "North of Ashwick and Crowstone lies the Deepwood. The last troll hunts there after dusk.",
    "Heard a pine snap north of Crowstone last night. That troll keeps to the Deepwood.",
    "Two lights in the Deepwood north of Ashwick? Troll eyes. Get past the tree line and he’ll turn back.",
    "The troll can outrun a deer, but he won’t leave the Deepwood. Go by daylight.",
  ][id % 4];
}

// The same rig returns with its wounds until the Last Troll falls.
function forestGiant(mesh, scene) {
  const root = new T.Group(),
    chest = new T.Group();
  root.name = "Forest troll";
  root.visible = false;
  root.userData.footprint = 1.85;
  scene.add(root);
  root.add(chest);
  const rock = 0x697b71,
    light = 0x93a08b,
    dark = 0x3f514c,
    moss = 0x627340,
    shadow = 0x203234,
    bone = 0xf2d399,
    bark = 0x563e2d;
  const body = [
    [0, 1.26, 0, 0.83, 0.73, 0.61, dark],
    [0, 1.67, -0.05, 1.09, 0.69, 0.72, rock],
    [0, 1.98, -0.1, 1.32, 0.37, 0.69, rock],
    [0, 2.11, -0.18, 1.08, 0.28, 0.63, moss],
    [0, 1.18, 0.02, 0.9, 0.15, 0.66, bark],
    [0, 1.18, 0.37, 0.24, 0.19, 0.08, 0xb88c50],
    [0, 0.97, 0.31, 0.44, 0.29, 0.1, 0x493029],
    // Heavy jaw, hooked nose and deep eye sockets.
    [0, 2.13, 0.32, 0.79, 0.74, 0.65, rock],
    [0, 1.93, 0.5, 0.74, 0.3, 0.57, dark],
    [0, 1.99, 0.76, 0.56, 0.084, 0.073, 0x251d21],
    [0, 2.21, 0.65, 0.66, 0.165, 0.075, shadow],
    [0, 2.18, 0.74, 0.175, 0.316, 0.23, 0x80907a],
    [0, 2.08, 0.82, 0.26, 0.14, 0.19, rock],
    [0, 2.51, 0.28, 0.67, 0.12, 0.55, moss],
    [0, 1.77, 0.59, 0.33, 0.25, 0.28, shadow],
    [0, 1.65, 0.61, 0.18, 0.16, 0.19, 0x384438],
  ];
  const limbs = [],
    eyes = [];
  for (const s of [-1, 1]) {
    const leg = mesh(
      [
        [0, -0.39, 0, 0.38, 0.75, 0.45, dark],
        [0, -0.55, 0.14, 0.39, 0.26, 0.29, rock],
        [0, -0.83, 0.08, 0.43, 0.25, 0.63, rock],
        [0, -0.88, 0.35, 0.37, 0.13, 0.18, light],
      ],
      root,
    );
    leg.position.set(s * 0.26, 0.96, 0);
    const arm = mesh(
      [
        [0, 0, 0, 0.49, 0.46, 0.6, rock],
        [0, -0.31, 0, 0.39, 0.64, 0.45, rock],
        [0, -0.61, 0.06, 0.46, 0.24, 0.48, dark],
        [0, -0.87, 0.13, 0.44, 0.48, 0.5, light],
        [0, -1.12, 0.19, 0.48, 0.34, 0.53, rock],
        [0, 0.22, 0, 0.39, 0.13, 0.54, moss],
        [s * 0.21, -0.04, 0.01, 0.13, 0.34, 0.39, 0x536536],
        ...[-1, 0, 1].map((i) => [
          0.15 * i,
          -1.32,
          0.3,
          0.105,
          0.18,
          0.16,
          bone,
          0.06 * i,
        ]),
      ],
      chest,
    );
    arm.position.set(s * 0.727, 1.91, -0.035);
    limbs.push({ s, arm, leg });
    body.push(
      [s * 0.18, 2.325, 0.691, 0.39, 0.11, 0.15, light, s * 0.22],
      [s * 0.46, 2.22, 0.32, 0.23, 0.18, 0.17, rock, s * 0.42],
      [s * 0.574, 2.29, 0.32, 0.095, 0.12, 0.12, light, s * 0.4],
      [s * 0.273, 2.02, 0.8, 0.082, 0.27, 0.09, bone, -s * 0.18],
      [s * 0.297, 2.17, 0.574, 0.16, 0.13, 0.16, rock],
      [s * 0.248, 1.71, 0.3, 0.43, 0.23, 0.14, 0x75877b, s * 0.1],
      [s * 0.33, 1.01, 0.23, 0.2, 0.22, 0.16, bark],
      [s * 0.26, 2.48, 0.1, 0.13, 0.28, 0.24, 0x4f6035, s * 0.26],
    );
    eyes.push([s * 0.186, 2.209, 0.7, 0.107, 0.052, 0.028, 0xffba42, s * 0.13]);
    for (let i = 0; i < 4; i++)
      body.push([
        s * (0.18 + 0.07 * i),
        2.17 - 0.18 * i,
        -0.48,
        0.22,
        0.31,
        0.25,
        i % 2 ? moss : dark,
        s * 0.2,
      ]);
  }
  const wounds = mesh(
    [
      ...[0, 1, 2, 3, 4].map((i) => [
        -0.29 + 0.034 * i,
        2.45 - 0.055 * i,
        i === 0 ? 0.664 : 0.775,
        0.05,
        0.077,
        0.039,
        0xa6573d,
        -0.4,
      ]),
      ...[0, 1, 2].map((i) => [
        0.3 + 0.06 * i,
        1.82 - 0.076 * i,
        0.323,
        0.078,
        0.11,
        0.04,
        0x9d4e39,
        -0.47,
      ]),
      [-0.47, 1.9, 0.28, 0.23, 0.34, 0.09, 0x44342b, -0.18],
      [-0.47, 2, 0.34, 0.13, 0.055, 0.04, 0xbda173],
    ],
    chest,
  );
  for (const s of [-1, 1])
    body.push(
      [s * 0.27, 2.158, 0.8, 0.057, 0.12, 0.065, bone, s * 0.16],
      [s * 0.55, 2.14, -0.06, 0.37, 0.16, 0.69, 0x443b37, s * -0.24],
      [s * 0.62, 2.23, 0.12, 0.235, 0.085, 0.33, 0xbd904a, s * -0.24],
      [s * 0.63, 2.3, 0.04, 0.09, 0.22, 0.1, bone, -s * 0.32],
    );
  mesh(body, chest);
  mesh(eyes, chest, false, new T.MeshBasicMaterial({ color: 0xffffff }));
  return {
    root,
    pose(a, t, dt, travel) {
      const dying = a.life <= 0,
        fall = dying ? 1 - a.fall : 0;
      a.stride += travel * 3.5;
      const gait = travel > 0 ? sin(a.stride) : 0;
      const lift = a.wind > 0 ? min(1, (0.66 - a.wind) * 5) : 0;
      const slam = max(0, (a.wait - 0.72) / 0.26);
      root.position.set(a.x, a.y, a.z);
      root.rotation.set(0, a.facing, 0);
      wounds.visible = a.life <= 1875;
      const rage = a.life <= 625,
        breath = a.life <= 1250 ? 0.046 * sin(5 * t) : 0;
      root.scale.setScalar(1.09);
      chest.position.y =
        breath + 0.037 * Math.abs(gait) + 0.023 * sin(t * 3) - 0.55 * fall;
      chest.rotation.x =
        (rage ? 0.13 : 0.04) -
        0.16 * lift +
        0.24 * slam -
        0.35 * a.hit +
        fall * 1.1;
      chest.rotation.z = gait * (rage ? 0.14 : 0.049);
      for (const { leg, arm, s } of limbs) {
        leg.rotation.x = gait * s * 0.53;
        arm.rotation.x = -0.16 + gait * s * 0.62 - 2.32 * lift - 0.74 * slam;
        arm.rotation.z =
          s * (0.12 + 0.27 * lift + 0.045 * sin(t * 3) + 0.36 * fall);
      }
      if (dying) root.scale.y *= a.fall;
    },
  };
}

export function forestTrolls({
  mesh,
  scene,
  grove,
  ground,
  can,
  player,
  actors,
  steer,
  clear,
  camera,
  audio,
  fx,
  note,
  harm,
  loot,
  gainXP,
}) {
  // Follow through clearings within the forest, but emerge only in dense
  // stands. This small list is checked during placement, never while walking.
  const pines = grove.filter(({ x, z }) => inDeepwood(x, z));
  function underCover(x, z) {
    if (ground(x, z) < 1) return false;
    let trunks = 0;
    for (const tree of pines) {
      if ((tree.x - x) ** 2 + (tree.z - z) ** 2 > 9 * 9) continue;
      if (++trunks >= 8) return true;
    }
    return false;
  }
  const rig = forestGiant(mesh, scene),
    tag = document.createElement("div"),
    point = new T.Vector3();
  tag.id = "trollTag";
  tag.className = "tag";
  tag.hidden = true;
  tag.innerHTML = "<span></span><div></div><em></em>";
  document.getElementById("labels").append(tag);
  const a = { life: 0, fall: 0, size: 0.7, allowed: inDeepwood, awake: false };
  let health = trollHealth(),
    roar = 0,
    checkIn = 0;
  // A warning from the nearest stand, once per approach. Use active seconds
  // so pacing does not depend on refresh rate or time spent in a menu.
  let listening = 0, warned = false, quiet = 0;
  function listen(dt) {
    quiet = max(0, quiet - dt);
    listening -= dt;
    if (listening > 0) return;
    listening = 0.3;
    let nearest, range = Infinity;
    for (const pine of pines) {
      const d = (pine.x - player.x) ** 2 + (pine.z - player.z) ** 2;
      if (d < range) {
        range = d;
        nearest = pine;
      }
    }
    if (range > 18 * 18) warned = false;
    if (warned || quiet > 0 || range > 11 * 11) return;
    if (audio.distantTroll(nearest.x - player.x, nearest.z - player.z, -camera.rotation.y)) {
      warned = true;
      quiet = 38;
    }
  }
  function hide() {
    rig.root.visible = false;
    tag.hidden = true;
    a.life = a.fall = a.wind = 0;
    a.awake = false;
    a.navigation = null;
  }
  function place(x, z, level = lastTrollLevel) {
    Object.assign(a, {
      x,
      z,
      level,
      life: health,
      y: ground(x, z),
      facing: atan2(player.x - x, player.z - z),
      wait: 0.65,
      wind: 0,
      hit: 0,
      fall: 0,
      stride: 0,
      away: 0,
      awake: true,
      navigation: null,
    });
    tag.firstChild.textContent = "LV " + level + " · The Last Troll";
    rig.root.visible = true;
  }
  // Search outward on connected forest ground. Keep the queue local to the
  // encounter so no part of the island-wide Viking path cache is disturbed.
  const span = 31,
    center = 480,
    queue = new Uint16Array(span * span),
    visited = new Uint8Array(span * span);
  function emerge(elapsed) {
    const px = round(player.x),
      pz = round(player.z);
    visited.fill(0);
    visited[center] = 1;
    queue[0] = center;
    let end = 1,
      best = 0,
      bx,
      bz;
    for (let j = 0; j < end; j++) {
      const k = queue[j],
        dx = (k % span) - 15,
        dz = floor(k / span) - 15,
        x = px + dx,
        z = pz + dz;
      const r = dx * dx + dz * dz;
      if (
        r >= 81 &&
        r <= 196 &&
        can(x, z, 0.68) &&
        underCover(x, z) &&
        !actors.some((b) => b.life > 0 && hypot(b.x - x, b.z - z) < 2)
      ) {
        const score =
          200 - Math.abs(150 - r) + sin(x * 13 + z * 3 + elapsed) * 31;
        if (score > best) {
          best = score;
          bx = x;
          bz = z;
        }
      }
      if (r >= 196) continue;
      for (const offset of [-span, span, -1, 1]) {
        const n = k + offset;
        if (visited[n]) continue;
        const u = px + (n % span) - 15,
          v = pz + floor(n / span) - 15;
        if (!inDeepwood(u, v) || !can(u, v, 0.44)) {
          visited[n] = 1;
          continue;
        }
        if (
          Math.abs(ground(u, v) - ground(x, z)) > 0.55 ||
          !can((x + u) / 2, (z + v) / 2, 0.4)
        )
          continue;
        visited[n] = 1;
        queue[end++] = n;
      }
    }
    if (!best) return;
    place(bx, bz);
    audio.stopCall();
    audio.brush(440, 64, 0.86, 0.32);
    audio.tone(103, 39, 0.74, 0.27);
    note("The Last Troll hunts you · Leave the Deepwood");
  }
  function tick(dt, t, elapsed, h, level, away) {
    if (!trollNight(h) || away) {
      if (rig.root.visible) hide();
      if (warned) audio.stopCall();
      warned = false;
      listening = quiet = checkIn = 0;
      return;
    }
    const wild = inDeepwood(player.x, player.z);
    if (wild) warned = true;
    else if (dt && health && !a.life) listen(dt);
    if (!a.life) {
      if (a.fall > 0) {
        a.fall = max(0, a.fall - dt * 1.25);
        if (!a.fall) hide();
        else rig.pose(a, t, dt, 0);
        return;
      }
      if (!wild || !health || !dt) {
        checkIn = 0;
        return;
      }
      checkIn += dt;
      if (checkIn < 1.5) return;
      checkIn = 0;
      emerge(elapsed);
      if (!a.life) return;
    }
    const dx = player.x - a.x,
      dz = player.z - a.z,
      d = hypot(dx, dz);
    if (d > 26) {
      hide();
      return;
    }
    a.awake = wild;
    a.away = wild ? 0 : a.away + dt;
    if (a.away > 3) {
      hide();
      return;
    }
    roar -= dt;
    if (a.life <= 1250 && roar <= 0) {
      const rage = a.life <= 625;
      audio.brush(rage ? 520 : 240, 62, rage ? 0.92 : 0.48, 0.19);
      audio.tone(rage ? 121 : 66, 37, rage ? 0.9 : 0.46, 0.13);
      roar = rage ? 4.5 : 2.9;
    }
    a.hit = max(0, a.hit - dt);
    a.wait = max(0, a.wait - dt);
    const oldX = a.x,
      oldZ = a.z,
      seen = clear(a, 0.05);
    if (!wild) {
      a.wind = 0;
      a.navigation = null;
      a.wait = 0.65;
    } else if (a.wind > 0) {
      a.wind = max(0, a.wind - dt);
      if (a.wind === 0) {
        a.wait = a.life <= 625 ? 0.46 : a.life <= 1250 ? 0.72 : 0.98;
        audio.brush(340, 55, 0.32, 0.27);
        if (
          d < 3.45 &&
          seen &&
          dx * sin(a.facing) + dz * cos(a.facing) > 0.55 * d
        )
          harm(a, a.life <= 625 ? 110 : a.life <= 1250 ? 98 : 85, 29);
      }
    } else {
      a.facing = atan2(dx, dz);
      if (d > 2.67 || !seen) {
        if (a.wait < 0.73)
          steer(
            a,
            player.x,
            player.z,
            dt,
            a.life <= 625 ? 5.9 : 6.7,
            2.55,
            seen,
          );
      } else if (a.wait <= 0) {
        a.wind = 0.66;
        audio.tone(124, 62, 0.42, 0.16);
      }
    }
    a.y += (ground(a.x, a.z) - a.y) * min(1, dt * 15);
    const travel = hypot(a.x - oldX, a.z - oldZ);
    if (floor((a.stride + travel * 3.5) / Math.PI) > floor(a.stride / Math.PI))
      audio.tone(79, 34, 0.15, 0.19 * (1 - min(d, 20) / 22));
    rig.pose(a, t, dt, travel);
  }
  function label() {
    if (a.life <= 0) {
      tag.hidden = true;
      return;
    }
    point.set(a.x, a.y + 3.04, a.z).project(camera);
    tag.hidden = point.z > 1 || Math.abs(point.x) > 1 || !clear(a);
    if (tag.hidden) return;
    tag.style.left = (1 + point.x) * 50 + "%";
    tag.style.top = (1 - point.y) * 50 + "%";
    tag.children[1].style.width = (100 * a.life) / trollHealth(a.level) + "%";
    tag.lastChild.style.width = (a.wind ? 100 * (1 - a.wind / 0.66) : 0) + "%";
  }
  function hit(damage, elapsed) {
    if (!a.life || !health) return;
    health = a.life = max(0, a.life - damage);
    a.hit = 0.25;
    audio.brush(1370, 108, 0.16, 0.26);
    fx.burst(new T.Vector3(a.x, a.y + 1.4, a.z), "dust", 9);
    if (!a.life) {
      a.wind = 0;
      a.awake = false;
      a.fall = 1;
      tag.hidden = true;
      health = 0;
      audio.stopCall();
      audio.tone(89, 28, 0.82, 0.33);
      note("Last troll slain · +25 trust · Trophy at Rope’s End");
      loot(a);
      gainXP(1000);
    }
  }
  function snapshot() {
    const state = { health };
    if (a.life > 0)
      for (const k of ["x", "z", "life", "level", "wind", "wait", "facing"])
        state[k] = a[k];
    return state;
  }
  function restore(s, dead = false, retreat = false) {
    hide();
    audio.stopCall();
    warned = false;
    listening = quiet = 0;
    health =
      dead || s?.delay > 0
        ? 0
        : (s?.health ??
          (s?.life
            ? Math.max(1, Math.round((2500 * s.life) / (158 + s.level * 22)))
            : 2500));
    roar = 0;
    checkIn = 0;
    if (!retreat && health && s?.life && inDeepwood(s.x, s.z) && inDeepwood(player.x, player.z)) {
      place(s.x, s.z);
      Object.assign(a, {
        life: health,
        wind: s.wind,
        wait: s.wait,
        facing: s.facing,
      });
    }
  }
  return {
    get health() {
      return health;
    },
    tick,
    hit,
    label,
    snapshot,
    restore,
    inside: inDeepwood,
    actor: a,
  };
}
