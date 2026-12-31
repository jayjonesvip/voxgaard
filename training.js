import { figure } from "./models.mjs";
import { rankAt } from "./progression.mjs";

const { sin, cos, PI, hypot, max, min } = Math;
export const camps = [
  [179, -4, "Axe Range"],
  [193, 7, "Shield Yard"],
  [260, -10, "Barracks"],
  [224, 19, "Fighting Pit"],
  [249, -25, "High Guard"],
];
export const campSize = 6;
const timber = 0x6b3e27,
  red = 0x992e28,
  brass = 0xf0af46,
  steel = 0x526071;
export function yards(box, wall, fire) {
  for (const [i, [x, z]] of camps.entries()) {
    for (const s of [-1, 1]) {
      const u = x + 5.2 * s;
      wall(u, 1.95, z, 0.25, 3.9, 0.25, timber);
      box(u, 3.8, z, 1.73, 0.14, 0.15, brass);
      box(u, 2.73, z, 1.42, 2, 0.1, red);
      for (const k of [-1, 1])
        box(u, 2.84, z, 0.13, 1.34, 0.14, brass, k * 0.67);
      box(u, 2.78, z, 0.16, 1.76, 0.16, brass);
      for (let j = 0; j < 3; j++) {
        const v = z + s * (1.3 + j * 1.25);
        wall(u, 0.83, v, 0.23, 1.66, 0.23, timber);
        box(u, 1.61, v, 0.28, 0.23, 0.28, steel);
      }
      wall(u, 1.13, z + s * 2.48, 0.18, 0.21, 3.73, timber);
      wall(u, 0.51, z + s * 2.48, 0.18, 0.21, 3.73, timber);
    }
    if (i === 0)
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 3;
        wall(u, 1, z - 3.55, 0.25, 2, 0.27, timber);
        for (let k = -4; k <= 4; k++) {
          const h = 0.18 * Math.round(Math.sqrt(23 - k * k)) * 2;
          box(u + k * 0.18, 1.32, z - 3.33, 0.18, h, 0.21, 0xd19a58);
        }
        for (const [k, c] of [red, 0xe7c686, red].entries())
          box(
            u,
            1.32,
            z - 3.205 + k * 0.03,
            1.18 - k * 0.42,
            1.18 - k * 0.42,
            0.04,
            c,
          );
      }
    if (i === 2) {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 7; j++)
          box(
            x + s * (3.4 - j * 0.52),
            1.7 + j * 0.34,
            z - 2.1,
            0.66,
            0.35,
            4.9,
            j % 3 ? red : 0xb24b32,
          );
        wall(x + s * 3.55, 0.76, z - 2.1, 0.24, 1.52, 4.78, timber);
        wall(x + s * 2, 0.22, z - 2.3, 1.2, 0.44, 3.6, timber);
        box(x + s * 2, 0.47, z - 2.3, 1.19, 0.13, 3.55, 0x36505b);
        box(x + s * 2, 0.64, z - 3.56, 1.15, 0.22, 0.69, 0xe5d5ba);
      }
      box(x, 3.98, z - 2.1, 0.24, 0.23, 5.45, timber);
    }
    if (i === 3)
      for (let j = 0; j < 36; j++) {
        const a = (j * PI) / 18;
        box(
          x + 4.5 * sin(a),
          0.036,
          z + 4.5 * cos(a),
          0.69,
          0.075,
          0.25,
          j % 3 ? 0xbc935f : 0xe6c689,
          0,
          a,
        );
      }
    if (i !== 0) {
      wall(x - 5.2, 1.1, z + 4, 0.42, 2.2, 0.42, timber);
      box(x - 5.2, 2.21, z + 4, 0.64, 0.26, 0.64, steel);
      fire(x - 5.2, 2.4, z + 4, "lamp");
    }
  }
}
export function muster(add, mesh, group) {
  const soldiers = [];
  for (const [yard, [x, z]] of camps.entries())
    for (let i = 0; i < campSize; i++) {
      const master = i >= 3,
        col = (i % 3) - 1,
        rank = rankAt(master ? 10 : 1);
      const kit = figure(
        false,
        [0x44251a, 0xa24c22, 0xd9903c][(i + yard) % 3],
        master ? red : 0x315768,
        { ...rank, stripe: master ? 0x492028 : 0xb89b6b },
        -1,
      );
      const a = add(
        "Hunter",
        x + 3 * col,
        z +
          (yard === 2
            ? master
              ? 3
              : 1.14
            : yard === 0
              ? master
                ? 3.5
                : 1
              : master
                ? -1.16
                : 1.16),
        rank.hp,
        kit,
      );
      Object.assign(a, {
        rank,
        master,
        yard,
        col,
        alert: 0,
        role: master ? "Instructor" : "Recruit",
      });
      if (yard === 2 && !master) {
        a.loaf = mesh(
          [
            [0, -4, 3, 3.2, 1.74, 2.1, 0xb57334],
            [0, -3.2, 3, 2.7, 0.72, 1.86, 0xe6a951],
            [-0.55, -2.8, 3, 0.31, 0.12, 1.88, 0xf0cc84],
            [0.55, -2.8, 3, 0.31, 0.12, 1.88, 0xf0cc84],
          ],
          a.parts.arm,
        );
      }
      if (yard === 2 && master) {
        a.cup = mesh(
          [
            [0, -4, 3, 2.1, 3, 2, 0xd1a259],
            [0, -2.55, 3, 2.4, 0.46, 2.4, brass],
            [0, -6, 3, 1.33, 1, 1.3, 0xffe8a6],
          ],
          a.parts.arm,
        );
      }
      if (yard === 0 && !master) {
        a.throwing = mesh(
          [
            [0, 0, 0, 0.07, 0.8, 0.07, timber],
            [0, 0.29, 0.09, 0.09, 0.27, 0.36, steel],
            [0, 0.29, 0.3, 0.12, 0.36, 0.09, 0xc3d2d9],
          ],
          group,
        );
        a.throwing.visible = false;
      }
      soldiers.push(a);
    }
  return soldiers;
}
export function endDrill(a) {
  if (a.throwing) a.throwing.visible = false;
  if (a.cup) a.cup.visible = false;
  if (a.loaf) a.loaf.visible = false;
  a.parts.axe.visible = true;
  a.parts.axe.rotation.set(0, 0, 0);
  a.parts.shield.rotation.set(0, 0, 0);
  a.parts.arm.rotation.set(0, 0, 0);
  a.parts.off.rotation.set(0, 0, 0);
}
export function drill(a, t, dt, walk, audio, d) {
  const { yard, col, master, parts: p, g } = a;
  endDrill(a);
  const u = t + col * 0.49,
    cycle = (u + 3) % 3;
  const patrol = yard === 4;
  const x = a.homeX,
    z = a.homeZ + (patrol ? sin(u * 0.84) * (master ? -1 : 1) * 1.55 : 0);
  if (hypot(a.x - x, a.z - z) > 0.4) {
    a.pose(t, walk(a, x, z, 1.66, dt));
    return;
  }
  g.rotation.y = (master && yard !== 0 ? 0 : PI) + sin(u * 2) * 0.08;
  a.pose(t, false);
  if (yard === 0) {
    if (master) {
      p.arm.rotation.x = -0.77 - 0.5 * cos(2 * u);
      return;
    }
    const throwTime = cycle - 0.88,
      f = max(0, min(1, throwTime / 0.43));
    const flying = throwTime > 0 && cycle < 2.54;
    const lift = min(1, cycle * 2.2);
    p.arm.rotation.x =
      cycle < 0.88
        ? -2.43 * lift + 1.44 * max(0, (cycle - 0.68) / 0.2)
        : -1.02 * max(0, 1 - throwTime);
    p.axe.rotation.x = lift * 1.93;
    a.throwing.visible = flying;
    p.axe.visible = !flying;
    a.throwing.position.set(
      x + 0.42 * (1 - f),
      1.52 + sin(f * PI) * 0.55 - 0.2 * f,
      z - 0.68 - 3.4 * f,
    );
    a.throwing.rotation.x = -f * PI * 4.5;
    if (d < 13 && throwTime >= 0.43 && throwTime < 0.43 + dt)
      audio.tone(125, 42, 0.16, 0.075);
  } else if (yard === 2) {
    p.axe.visible = false;
    (a.cup ?? a.loaf).visible = true;
    p.arm.rotation.x = -0.45 - 1.71 * max(0, cos(u * 1.5));
    p.arm.rotation.z = 0.55;
    g.rotation.y += col * (master ? -1 : 1) * 0.53;
  } else if (!patrol) {
    const beat = yard === 1 ? t * 3.1 : u * 3.5;
    const phase = beat + (master ? 0 : PI);
    const lift = max(0, sin(phase)),
      chop = max(0, -cos(phase)) ** 6,
      block = max(0, -sin(phase - 0.68));
    p.off.rotation.x = -0.14 - block * 0.84;
    p.off.rotation.y = -0.73 * block;
    p.shield.rotation.set(0.76 * block, 0.64 * block, 0);
    p.arm.rotation.set(
      -0.14 - 2.21 * lift - 0.57 * chop,
      0.19 * lift,
      -0.23 * lift,
    );
    p.axe.rotation.set(
      1.93 * lift + 2.04 * chop,
      0.09 - 0.22 * chop,
      0.16 * lift - 0.87 * chop,
    );
    const sign = master ? 1 : -1;
    g.position.z += sign * (0.47 * chop + 0.16 * block);
    g.rotation.x = 0.18 * chop;
    p.left.rotation.x = 0.37 * (lift + chop);
    p.right.rotation.x = -p.left.rotation.x;
    if (
      master &&
      d < 11 &&
      cos(beat) < 0 &&
      sin(beat) > 0 &&
      sin(beat + dt * (yard === 1 ? 3.1 : 3.5)) <= 0
    )
      audio.brush(980, 160, 0.13, 0.043);
  }
}
