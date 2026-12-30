import * as T from "three";
import { omens } from "./omens";

// Animals share a box vocabulary and use independent head and leg pivots.
export function livestock(ctx) {
  const { mesh, scene, towns, ground, can, player, actors } = ctx;
  const herd = [],
    birds = [],
    { sin, cos, hypot, PI } = Math;
  // Enclose the swept head, tail and hooves even while turning and grazing.
  // Checking the complete turn means a blocked animal can always face away.
  function open(a, x, z) {
    if (a.range && hypot(x - a.homeX, z - a.homeZ) > a.range) return false;
    const r = a.radius;
    if (!can(x, z, r)) return false;
    const foot = r * 0.54;
    return (
      ground(x - foot, z - foot) === a.floor &&
      ground(x + foot, z - foot) === a.floor &&
      ground(x - foot, z + foot) === a.floor &&
      ground(x + foot, z + foot) === a.floor &&
      ground(x, z) === a.floor
    );
  }
  let visitor;
  function spaced(a, x, z) {
    function overlaps(b) {
      const dx = x - b.x,
        dz = z - b.z;
      return b !== a && dx * dx + dz * dz < (a.radius + b.radius) ** 2;
    }
    if (ctx.wildAt?.(x,z,a.radius)) return false;
    if (visitor?.group.visible && overlaps(visitor)) return false;
    for (const b of herd) if (overlaps(b)) return false;
    return true;
  }
  function place(a) {
    for (let ring = 0; ring <= 16; ring++) {
      const count = ring ? 16 : 1;
      for (let i = 0; i < count; i++) {
        const dir = (i * PI) / 8;
        const x = a.homeX + ring * 0.25 * sin(dir),
          z = a.homeZ + ring * 0.25 * cos(dir);
        if (open(a, x, z) && spaced(a, x, z)) {
          a.x = x;
          a.z = z;
          return true;
        }
      }
    }
    return false;
  }
  // Prefer a clear stride ahead. If a fence or neighbour blocks it, go
  // around the same side until the desired heading clears again.
  function lane(a, dx, dz) {
    const x = a.x + dx,
      z = a.z + dz;
    if (!open(a, x, z) || !spaced(a, x, z)) return false;
    function approaching(b) {
      const u = b.x - a.x,
        v = b.z - a.z;
      return (
        u * dx + v * dz > 0 &&
        (b.x - x) ** 2 + (b.z - z) ** 2 < (a.radius + 0.34) ** 2
      );
    }
    if (approaching(player)) return false;
    for (const b of actors)
      if (!b.boarding && b.life > 0 && approaching(b)) return false;
    return true;
  }
  const fan = [0, 0.61, -0.61, 1.22, -1.22, 1.82, -1.82, 2.46, -2.46, PI];
  function stroll(a, dir, alarm, dt) {
    const speed = alarm ? 1.85 : a.hen ? 0.63 : 0.43;
    if ((a.scan -= dt) <= 0) {
      a.scan = 0.16;
      a.target = null;
      const reach = alarm ? 0.52 : a.hen ? 0.19 : 0.29;
      for (const turn of fan) {
        const test = dir + a.side * turn;
        if (!lane(a, sin(test) * reach, cos(test) * reach)) continue;
        a.target = test;
        if (turn < 0) a.side *= -1;
        break;
      }
    }
    if (a.target === null) return false;
    const delta = a.target - a.angle;
    const bend = Math.atan2(sin(delta), cos(delta));
    const limit = dt * (alarm ? 7 : 4);
    a.angle += Math.max(-limit, Math.min(limit, bend));
    if (Math.abs(bend) > 1.06) return false;
    const dx = sin(a.angle) * speed * dt,
      dz = cos(a.angle) * speed * dt;
    if (!lane(a, dx, dz)) {
      a.scan = 0;
      return false;
    }
    a.x += dx;
    a.z += dz;
    a.step += dt * (alarm ? 17 : 10);
    return true;
  }
  function add(kind, x, z, index, floor) {
    const hen = kind === "hen",
      pig = kind === "pig";
    const group = new T.Group(),
      body = [],
      head = [],
      feet = [[], []];
    const cream = 0xf6ead0,
      brown = 0x502f20,
      black = 0x181921,
      beak = 0xea9229;
    const fur = hen ? (index % 2 ? cream : 0xbe5b27) : pig ? 0xe99c81 : cream;
    if (hen) {
      body.push(
        [0, 3.7, 0, 3.8, 3.4, 4.6, fur],
        [0, 5.3, -2, 3, 2, 1.4, brown, 0.12],
      );
      head.push(
        [0, 0.66, 0, 2.7, 3.15, 2.5, fur],
        [0, 2.65, 0, 0.85, 0.93, 2.1, 0xc52718],
        [0, 0.5, 1.72, 1.18, 0.83, 1, beak],
        [0, -0.32, 1.4, 0.84, 0.93, 0.45, 0xc22418],
      );
      for (let s of [-1, 1]) {
        body.push([
          s * 1.88,
          3.96,
          -0.28,
          0.64,
          2.24,
          3.63,
          index % 2 ? 0xd9c095 : 0x873b1c,
        ]);
        head.push([s * 1.02, 1, 1.28, 0.46, 0.54, 0.27, black]);
        feet[(s + 1) / 2].push(
          [s * 0.83, -0.91, 0, 0.46, 2, 0.54, beak],
          [s * 0.83, -1.86, 0.35, 0.6, 0.36, 1.15, beak],
        );
      }
    } else {
      body.push([0, 5.55, 0, 6.8, 5.6, 10.3, fur]);
      if (pig) {
        // A stepped curl and a few darker patches on the second pig.
        const pink = 0xdc836d;
        body.push(
          [0, 5.85, -5.5, 0.57, 0.59, 1.07, pink],
          [0.56, 5.98, -5.99, 1.47, 0.47, 0.45, pink],
          [1.06, 6.62, -5.99, 0.47, 1.61, 0.45, pink],
          [0.28, 7.19, -5.99, 1.51, 0.49, 0.45, fur],
          [-0.28, 6.97, -5.99, 0.47, 0.79, 0.45, fur],
        );
        if (index)
          for (const s of [-1, 1])
            body.push(
              [s * 3.4, 6.71, -2.8, 0.081, 2.46, 2.52, 0xbd6854],
              [s * 3.4, 5.4, -1.93, 0.089, 1.28, 1.37, 0xbd6854],
              [s * 3.4, 5.87, 0.29, 0.09, 0.94, 1.22, 0xd17d63],
            );
      } else {
        body.push([0, 6, -5.24, 1.58, 2.5, 1.1, fur]);
        for (let i = -1; i <= 1; i++)
          body.push([0, 6.08, i * 3.24, 7.15, 5.6, 2.95, 0xe7d6ad]);
      }
      head.push(
        [0, 0.5, 1.83, 4.7, 4.9, 4.3, pig ? fur : 0x624938],
        [0, -0.4, 4.2, 3.15, 1.74, 1, pig ? 0xfaad9a : 0x49342f],
      );
      if (!pig) head.push([0, 3, 1.76, 5.48, 1.53, 4.6, cream]);
      for (let s of [-1, 1]) {
        head.push(
          [
            s * 2.68,
            1.85,
            1.55,
            1.83,
            1.46,
            0.84,
            pig ? 0xb36052 : brown,
            s * 0.3,
          ],
          [s * 1.46, 1.12, 4, 0.62, 0.76, 0.3, black],
          [s * 0.69, -0.46, 4.75, 0.4, 0.54, 0.21, brown],
        );
        if (pig)
          head.push(
            [s * 2.75, 1.91, 1.99, 1.14, 0.77, 0.12, 0xffad94, s * 0.3],
            [s * 1.37, 1.26, 4.17, 0.205, 0.225, 0.06, cream],
            [s * 1.78, 0.41, 4.02, 0.76, 0.31, 0.11, 0xd47a64],
          );
        for (let f of [-1, 1])
          feet[(s * f + 1) / 2].push(
            [2.07 * s, -1.24, f * 3.36, 1.45, 2.91, 1.5, pig ? fur : brown],
            [2.07 * s, -2.78, f * 3.36, 1.6, 0.78, 1.55, black],
          );
      }
    }
    group.userData.fauna = true;
    mesh(body, group);
    const skull = mesh(head, group);
    skull.position.set(0, hen ? 5 : 5.66, hen ? 1.8 : 4.32);
    const legs = feet.map((items) => {
      let leg = mesh(items, group);
      leg.position.y = hen ? 2 : 3.16;
      if (!hen) leg.instanceMatrix.setUsage(T.DynamicDrawUsage);
      return leg;
    });
    group.userData.footprint = hen ? 0.56 : 1.18;
    group.scale.setScalar(
      hen ? 0.065 : pig ? 0.093 : index % 2 ? 0.083 : 0.118,
    );
    const radius = (hen ? 5.75 : pig ? 9.95 : 10.65) * group.scale.x + 0.055;
    group.name = kind;
    scene.add(group);
    const animal = {
      radius,
      floor,
      scan: 0,
      side: index % 2 ? -1 : 1,
      target: null,
      group,
      legs,
      feet,
      skull,
      hen,
      x,
      z,
      homeX: x,
      homeZ: z,
      i: herd.length,
      angle: index,
      step: 0,
    };
    if (place(animal)) herd.push(animal);
    else group.visible = false;
  }
  for (const [x, z] of towns) {
    const y = ground(x, z);
    add("hen", x + 2.04, z + 9.33, 0, y);
    add("hen", x - 3.3, z + 2.65, 1, y);
    add("hen", x + 2.06, z + 8.12, 2, y);
    add("sheep", x + 3.71, z + 10.15, 0, y);
    add("sheep", x + 4.83, z + 12.62, 1, y);
    add("pig", x + 3.08, z - 6.53, 0, y);
    add("pig", x + 2.98, z - 9.05, -1, y);
  }
  for (let i = 0; i < 6; i++) {
    let g = new T.Group();
    scene.add(g);
    g.userData.fauna = true;
    mesh(
      [
        [0, 0, 0, 0.24, 0.22, 0.82, 0xfff8ed],
        [0, 0.08, 0.45, 0.22, 0.2, 0.32, 0xf3e1bf],
      ],
      g,
      false,
    );
    let wings = [-1, 1].map((s) =>
      mesh(
        [
          [s * 0.42, 0.12, 0, 0.86, 0.09, 0.37, 0xeeece1, s * 0.22],
          [s * 0.97, 0.17, -0.07, 0.32, 0.08, 0.31, 0x443d3b, -s * 0.23],
        ],
        g,
        false,
      ),
    );
    birds.push({ g, wings });
  }
  const legends = omens(ctx, { open, spaced, stroll });
  visitor = legends.boar;
  function update(dt, t, day, raid, elapsed) {
    legends.tick(dt, t, elapsed);
    for (const a of herd) {
      const { group, skull, legs, hen, i } = a,
        d = hypot(player.x - a.x, player.z - a.z);
      const driver = a.driver;
      a.driver = null;
      group.visible = d < 38;
      if (!group.visible) continue;
      if (a.carrier) {
        const fox=a.carrier;
        group.position.set(fox.x+.73*sin(fox.angle),ground(fox.x,fox.z)+.11,fox.z+.73*cos(fox.angle));
        group.rotation.y=fox.angle+PI/2;
        skull.rotation.x=.3*sin(12*t);
        continue;
      }
      // Loading another save may restore a crate underneath a roaming animal.
      if (!open(a, a.x, a.z) && !place(a)) {
        group.visible = false;
        continue;
      }
      let alarm =
        driver ||
        d < (hen ? 1.14 : 1.56) ||
        (raid && hypot(raid.x - a.x, raid.z - a.z) < 14);
      const phase = t * (hen ? 1.22 : 0.69) + i * 2,
        active = day || alarm;
      let u = a.homeX + sin(phase * 0.41) * 1.17 - a.x,
        v = a.homeZ + cos(phase * 0.27) * 1.43 - a.z;
      if (driver) {
        u = a.x - driver.x;
        v = a.z - driver.z;
      } else if (alarm) {
        u += ((a.x - player.x) * 2) / (0.1 + d);
        v += ((a.z - player.z) * 2) / (0.1 + d);
      }
      const wants =
        active && (alarm || sin(phase) > 0.06) && hypot(u, v) > 0.18;
      const moving = dt > 0 && wants && stroll(a, Math.atan2(u, v), alarm, dt);
      if (!wants) a.scan = 0;
      const stride = moving ? sin(a.step) : 0;
      for (let k = 0; k < 2; k++) {
        const leg = legs[k],
          theta = (k ? -1 : 1) * 0.37 * stride;
        if (leg.rotation.x === theta) continue;
        leg.rotation.x = theta;
        if (hen) continue;
        // Each instanced pair has a front and a rear leg. Offset each
        // pivot so it swings at its own hip instead of through the ground.
        const data = leg.instanceMatrix.array,
          s = sin(theta),
          c = cos(theta);
        for (const [j, part] of a.feet[k].entries()) {
          data[16 * j + 13] = part[1] + part[2] * s;
          data[16 * j + 14] = part[2] * c;
        }
        leg.instanceMatrix.needsUpdate = true;
      }
      group.rotation.y = a.angle;
      group.position.set(a.x, ground(a.x, a.z) + Math.abs(stride) * 0.033, a.z);
      const nod = moving
        ? 0.1
        : active
          ? 0.59 + 0.47 * sin(phase * (hen ? 6 : 2))
          : 0.85;
      skull.rotation.x = dt
        ? T.MathUtils.damp(skull.rotation.x, nod, hen ? 19 : 9, dt)
        : nod;
      skull.rotation.y = 0.23 * sin(phase * 2);
    }
    birds.forEach(({ g, wings }, i) => {
      let a = t * 0.235 + i * 1.46;
      g.visible = day;
      g.position.set(
        // Keep gulls above the ravens' banking turn over the pier.
        14 + 12 * sin(a),
        12 + i * 0.67 + sin(a * 2),
        -21 + 10 * cos(a),
      );
      g.rotation.y = a + PI / 2;
      g.rotation.z = sin(a) * 0.23;
      wings[0].rotation.z = sin(4.3 * t + i) * 0.42;
      wings[1].rotation.z = -wings[0].rotation.z;
    });
  }
  return {
    update,
    snapshot: legends.snapshot,
    restore: legends.restore,
    occupies(c) {
      return herd.some(b=>b.group.visible && Math.abs(b.x-c.x)<.34+b.radius && Math.abs(b.z-c.z)<.34+b.radius);
    },
    dropHen(b,fox) {
      // Look for clear ground at the fox's muzzle, then either side.
      for(const turn of [0,.9,-.9,1.8,-1.8,Math.PI]){
        const x=fox.x+.86*sin(fox.angle+turn),z=fox.z+.86*cos(fox.angle+turn);
        if(!open(b,x,z)||!spaced(b,x,z))continue;
        b.x=x;b.z=z;b.scan=0;
        break;
      }
    },
    stockAt(x,z,r) {
      return herd.some(b=>!b.carrier && Math.abs(x-b.x)<r+b.radius && hypot(x-b.x,z-b.z)<r+b.radius);
    },
    quarry(a, kind) {
      let closest, best = 10;
      for (const b of herd) {
        if (b.group.name !== kind) continue;
        const d = hypot(b.x-a.x,b.z-a.z);
        if (d < best) { best=d; closest=b; }
      }
      return closest;
    },
    stock(a) {
      return herd
        .filter((b) => !b.hen && hypot(b.x - a.x, b.z - a.z) < 19)
        .sort(
          (u, v) => hypot(a.x - u.x, a.z - u.z) - hypot(a.x - v.x, a.z - v.z),
        )[0];
    },
    drive(b, a) {
      b.driver = a;
    },
  };
}
