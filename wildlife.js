import * as T from "three";
import { wildModel } from "./wildlife-models";
import { daySeconds, dayAt } from "./calendar.mjs";
import { graveX, graveZ } from "./layout.mjs";
const { hypot, sin, cos, atan2, abs, min, max } = Math;
// Append-only cooldowns separate from the original pest IDs.
export const ranges = [
  // kind, x, z, hours, trust, health, damage, warning
  ["Fox", -61.9, 46.7, 6, 12, 1, 20, 0, "Fox among the hens!"],
  [
    "Wild boar",
    -71.8,
    -41,
    10,
    17,
    2,
    65,
    16,
    "Boar in the barley! Mind its tusks!",
  ],
  ["Wolf", 6, -109, 16, 21, 2, 52, 14, "Wolf! Get the sheep inside!"],
  ["Wolf", 2, -107, 17, 20, 2, 52, 14, "Another wolf by the flock!"],
  ["Bear", -47, 15, 5, 16, 4, 155, 32, "Bear! Keep your distance!"],
  ["Shore crab", 8, -14, 11, 17, 1, 12, 0, "A crab’s stealing our bait!"],
  ["Wasp nest", -53, 28, 7, 18, 1, 15, 5, "Wasps! Watch the low branches!"],
  [
    "Giant spider",
    graveX + 4,
    graveZ + 1,
    18,
    6,
    2,
    44,
    11,
    "Spider! Watch your feet!",
  ],
  ["Deer", -33, -38, 5, 12],
  ["Rabbit", -45, 45, 8, 18],
  ["Squirrel", -83, -41, 9, 17],
];
export function wildlife({
  mesh,
  scene,
  can,
  ground,
  clear,
  player,
  grove,
  actors,
  life,
  warn,
  receiveBlow,
  fx,
  audio,
  barley,
}) {
  let quiet = 0,
    scan = 0;
  const distance = (a, b = player) => hypot(a.x - b.x, a.z - b.z);
  const animals = ranges.map(
    ([name, u, v, start, end, reward = 0, hp = 1, power, line], i) => {
      const nest = name === "Wasp nest",
        crab = name === "Shore crab",
        radius =
          name === "Bear"
            ? 0.78
            : name === "Wild boar"
              ? 0.59
              : reward === 2
                ? 0.48
                : 0.31;
      let home;
      if (nest) {
        const tree = grove
          .filter(
            (b) =>
              can(b.x + 0.84, b.z, 0.31) && ground(b.x + 0.84, b.z) === b.y,
          )
          .sort(
            (a, b) => distance(a, { x: u, z: v }) - distance(b, { x: u, z: v }),
          )[0];
        home = { x: tree.x + 0.84, z: tree.z };
      } else {
        for (let k = 0; k < 500 && !home; k++) {
          const r = 0.4 * Math.sqrt(k),
            x = u + r * sin(k * 2.4),
            z = v + r * cos(k * 2.4);
          if (can(x, z, radius)) home = { x, z };
        }
      }
      const { root: group, pose } = wildModel(name, mesh, scene);
      group.visible = false;
      if (nest) mesh([[-6, 7, 0, 16, 1.8, 2, 0x5b3726]], group);
      const bait = crab
        ? mesh(
            [
              [4, 4, 6, 4, 1.5, 1.3, 0xbfd4ce],
              [6, 4, 6, 1.2, 2, 1, 0x627c85],
            ],
            group,
          )
        : null;
      return {
        name,
        home,
        start,
        end,
        reward,
        hp,
        power,
        line,
        i,
        group,
        pose,
        nest,
        crab,
        bait,
        radius,
        height: nest
          ? 1.63
          : crab
            ? 0.18
            : name === "Bear"
              ? 1
              : name === "Giant spider"
                ? 0.34
                : 0.54,
      };
    },
  );
  const field = barley.instanceMatrix.array,
    original = field.slice();
  let harvest = 0;
  function mend() {
    if (!harvest) return;
    field.set(original);
    barley.instanceMatrix.needsUpdate = true;
    harvest = 0;
  }
  function trample(a, day) {
    for (let j = 0; j < barley.count * 16; j += 32) {
      if (
        field[j + 5] === 0 ||
        hypot(field[j + 12] - a.x, field[j + 14] - a.z) > 0.66
      )
        continue;
      for (const offset of [j, j + 16]) {
        field[offset + 5] = 0;
        field[offset + 13] = -1;
      }
      barley.instanceMatrix.needsUpdate = true;
      harvest = day + 1;
    }
  }
  function release(a) {
    if (!a.hen) return;
    a.hen.carrier = null;
    life.dropHen(a.hen, a);
    a.hen.driver = a;
    a.hen = null;
  }
  function reset(a) {
    release(a);
    Object.assign(a, a.home, {
      life: a.hp,
      active: false,
      phase: 0,
      angle: 0,
      wait: 0,
      wind: 0,
      hurt: 0,
      run: 0,
      alert: 0,
      loot: 0,
      warning: a.warning || 0,
      fall: 0,
    });
    a.group.visible = false;
  }
  function restore(s = {}) {
    scan = quiet = 0;
    mend();
    for (const a of animals) {
      reset(a);
      a.warning = 0;
      a.until = s[a.i] || 0;
    }
  }
  restore();
  function lookout(a, t, yaw) {
    if (!a.reward || t < quiet || t < a.warning) return;
    for (const b of actors) {
      if (
        !b.friend ||
        b.life <= 0 ||
        b.drop ||
        b.fright ||
        b.furrowed ||
        b.atHearth ||
        b.evacuating ||
        distance(b) > 13 ||
        distance(a, b) > 10 ||
        !clear(a, 0.08, b)
      )
        continue;
      if (warn(b, a.line)) {
        life.voices.warn(b, t, yaw);
        quiet = t + 12;
        a.warning = t + 60;
      }
      break;
    }
  }
  function advance(a, dt, t, d, day) {
    const { name, home, crab, nest } = a;
    const fox = name === "Fox",
      wolf = name === "Wolf",
      boar = name === "Wild boar",
      bear = name === "Bear";
    const phase = t * 0.81 + a.i * 2;
    a.wait = max(0, a.wait - dt);
    a.hurt = max(0, a.hurt - dt);
    a.loot = max(0, a.loot - dt);
    const seen =
      d < (bear ? 6 : wolf ? 4.4 : boar ? 3.6 : nest ? 1.39 : 3) && clear(a);
    a.alert = seen ? 2 : max(0, a.alert - dt);
    if (a.hen && (!a.loot || seen)) {
      release(a);
      a.loot = 0;
    }
    let flee = (!a.reward || fox || crab) && (a.alert || a.loot);
    let hunt = a.power && a.alert && distance(a, home) < 10;
    let speed = 0.72,
      dx = home.x + sin(phase) * 2 - a.x,
      dz = home.z + cos(0.7 * phase) * 1.6 - a.z;
    if (boar) {
      dx = home.x + sin(phase) * 0.8 - a.x;
      dz = home.z + cos(phase) * 1.2 - a.z;
      trample(a, day);
    }
    if (crab) {
      dx = home.x + 2 - a.x;
      dz = home.z - a.z;
      if (hypot(dx, dz) < 0.42 && !a.loot) a.loot = 3.5;
      a.bait.visible = a.loot > 0;
    }
    if ((fox || wolf) && !hunt && !flee) {
      const b = life.quarry(a, fox ? "hen" : "sheep");
      if (b) {
        dx = b.x - a.x;
        dz = b.z - a.z;
        speed = 1.67;
        const gap = hypot(dx, dz);
        if (gap < 3 && clear(b, 0, a)) {
          life.drive(b, a);
          if (gap < (fox ? 1.06 : b.radius + 0.56)) {
            speed = 0;
            if (fox) {
              a.loot = 2;
              b.carrier = a;
              a.hen = b;
            }
          }
        }
      }
    }
    const reach = bear ? 2.04 : wolf || boar ? 1.78 : 1.48;
    if (flee) {
      dx = a.x - player.x;
      dz = a.z - player.z;
      speed = crab ? 1.35 : 2.65;
      if (a.loot) {
        dx = crab ? -1 : 1;
        dz = crab ? 0 : 1;
      }
    } else if (hunt) {
      dx = player.x - a.x;
      dz = player.z - a.z;
      speed = boar ? 3.6 : bear ? 2.2 : 2.7;
      if (!nest && d < reach && !a.wind) {
        const diff = atan2(dx, dz) - a.angle;
        a.angle += atan2(sin(diff), cos(diff)) * min(1, dt * 16);
      }
      if (d < reach - 0.17 || a.wait > 1.15) speed = 0;
      if (!a.wind && !a.wait && d < reach && clear(a)) a.wind = 0.46;
    } else if (!fox && !wolf && !crab && sin(phase * 1.6) < -0.19) speed = 0;
    if (a.wind) {
      speed = 0;
      a.wind = max(0, a.wind - dt);
      if (!a.wind) {
        a.wait = nest ? 3 : 1.7;
        if (d < reach + 0.15 && clear(a))
          receiveBlow(a, a.power, bear ? 15 : 7);
      }
    }
    if (!hunt && distance(a, home) > (crab ? 2.7 : 6)) {
      dx = home.x - a.x;
      dz = home.z - a.z;
      speed = 1.45;
    }
    if (nest || a.hurt || hypot(dx, dz) < 0.09) speed = 0;
    let moving = 0;
    if (speed) {
      const target = atan2(dx, dz);
      for (const offset of [0, 0.79, -0.79, 1.55, -1.55]) {
        const heading = target + offset,
          x = a.x + sin(heading) * speed * dt,
          z = a.z + cos(heading) * speed * dt;
        if (
          !can(x, z, a.radius) ||
          life.stockAt(x, z, a.radius) ||
          animals.some(
            (b) =>
              b !== a &&
              b.active &&
              abs(x - b.x) < 1.7 &&
              hypot(x - b.x, z - b.z) < a.radius + b.radius,
          ) ||
          abs(ground(x, z) - ground(a.x, a.z)) > 0.51 ||
          (crab && (abs(z + 14) > 0.72 || x < 5.4 || x > 11.9))
        )
          continue;
        a.x = x;
        a.z = z;
        moving = speed;
        const turn = heading + (crab ? 1.57 : 0) - a.angle;
        a.angle += atan2(sin(turn), cos(turn)) * min(1, dt * 12);
        break;
      }
    }
    a.run += ((moving ? 1 : 0) - a.run) * min(1, dt * 12);
    a.phase +=
      moving * dt * (name === "Rabbit" || name === "Squirrel" ? 7 : 4.6);
  }
  function tick(dt, t, elapsed, hour, yaw) {
    const day = dayAt(elapsed);
    if (harvest && day !== harvest - 1) mend();
    const check = dt > 0 && t >= scan;
    if (check) scan = t + 0.55;
    for (const a of animals) {
      const { group, start, end } = a,
        d = distance(a);
      if (a.fall) {
        a.fall = max(0, a.fall - dt);
        group.rotation.z = 1.65 * (1 - a.fall / 0.42);
        group.position.y =
          ground(a.x, a.z) +
          ((a.nest ? a.height : 0) * a.fall) / 0.42 +
          a.fall -
          0.42;
        if (!a.fall) reset(a);
        group.visible = !!a.fall;
        continue;
      }
      const visiting =
        (start < end
          ? hour >= start && hour < end
          : hour >= start || hour < end) &&
        (a.i !== 3 || day % 3 === 1) &&
        (a.name !== "Bear" || day % 3 === 0);
      if (a.until > elapsed || d > 32 || (!visiting && (!a.active || d > 14))) {
        if (a.active) reset(a);
        continue;
      }
      if (a.until) {
        if (d < 14) continue;
        a.until = 0;
      }
      if (!a.active && life.stockAt(a.x, a.z, a.radius)) continue;
      a.active = group.visible = true;
      if (dt > 0) {
        advance(a, dt, t, d, day);
        if (check) lookout(a, t, yaw);
      }
      group.position.set(
        a.x,
        ground(a.x, a.z) + (a.nest ? a.height : a.crab ? 0.12 : 0),
        a.z,
      );
      group.rotation.set(a.hurt * 1.3, a.angle, a.hurt * 1.9);
      // Follow through after the wind-up without moving the collision centre.
      if (a.wait > 1.43 && !a.nest) {
        const lunge = sin(((1.7 - a.wait) * Math.PI) / 0.27);
        group.position.x += 0.21 * lunge * sin(a.angle);
        group.position.z += 0.21 * lunge * cos(a.angle);
        group.position.y += (a.name === "Giant spider" ? 0.38 : 0.09) * lunge;
      }
      const action = a.wind
        ? sin((a.wind / 0.46) * Math.PI)
        : max(0, sin(t * 1.55 + a.i)) * 0.65 * (1 - a.run);
      a.pose(t + a.i, a.phase, a.run, action);
    }
  }
  function aim(yaw, pitch) {
    let best = null,
      score = Infinity;
    for (const a of animals) {
      if (!a.active || !a.reward) continue;
      const x = a.x - player.x,
        z = a.z - player.z,
        d = hypot(x, z);
      if (d > 3.02 || x * sin(yaw) - z * cos(yaw) <= 0) continue;
      const side = abs(x * cos(yaw) + z * sin(yaw)),
        tilt = abs(
          pitch -
            atan2(
              ground(a.x, a.z) + a.height - ground(player.x, player.z) - 1.65,
              d,
            ),
        );
      const cost = side + tilt + 0.2 * d;
      if (
        side < a.radius + 0.16 * d &&
        tilt < 0.59 &&
        cost < score &&
        clear(a)
      ) {
        best = a;
        score = cost;
      }
    }
    return best;
  }
  function hit(a, amount, elapsed) {
    release(a);
    a.life -= amount;
    a.hurt = 0.16;
    a.alert = 3;
    fx.burst(new T.Vector3(a.x, ground(a.x, a.z) + a.height, a.z), "dust", 7);
    audio.brush(1100, 150, 0.15, 0.12);
    if (a.life > 0) return false;
    a.active = false;
    a.fall = 0.42;
    a.until = elapsed + daySeconds;
    return true;
  }
  function occupies(x, z, r) {
    return animals.some(
      (a) =>
        a.active &&
        !a.nest &&
        abs(x - a.x) < r + a.radius &&
        hypot(x - a.x, z - a.z) < r + a.radius,
    );
  }
  return {
    animals,
    aim,
    hit,
    tick,
    restore,
    occupies,
    snapshot: () => animals.map((a) => a.until),
  };
}
