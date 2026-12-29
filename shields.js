import { bench, towns } from "./layout.mjs";
import { figure } from "./models.mjs";
export const shieldX = towns[2][0] + bench[0],
  shieldZ = towns[2][1] + bench[1];
export const shieldTrust = 50;
export const shieldCapacity = [0, 40, 60, 90];
export const condition = (points, tier) =>
  Math.ceil((points * 100) / shieldCapacity[tier]);

// A split starts at the rim and runs along the grain, towards the boss.
// Five groups, in reverse hammer order so the bench can retire them by count.
export function splits(z = 1.12) {
  const boxes = [];
  for (let i = 4; i >= 0; i--) {
    const angle = (i * 2 * Math.PI) / 5;
    const section = (r, v, w, h, c) =>
      boxes.push([
        r * Math.cos(angle) - v * Math.sin(angle),
        r * Math.sin(angle) + v * Math.cos(angle),
        z,
        w,
        h,
        0.075,
        c,
        angle,
      ]);
    section(4.4, 0, 1.23, 0.24, 0x271813);
    section(3.85, 0.17, 0.32, 0.39, 0x301a11);
    section(3.25, 0.31, 1.05, 0.16, 0x291916);
    section(4.41, -0.155, 0.94, 0.078, 0xd49753);
  }
  return boxes;
}

// Reverse of the carried round. Recessed oak, painted rim, leather cross
// straps and a raised wooden grip. The gloved hand closes around z=3.
export function boneTrim() {
  const boxes = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      x = 4.78 * Math.cos(a),
      y = 4.78 * Math.sin(a);
    boxes.push(
      [x, y, 0.91, 0.49, 1.26, 0.25, 0xffdda1, a],
      [x, y, 1.065, 0.31, 0.26, 0.13, 0x9f5524, a],
    );
  }
  return boxes;
}
export function innerShield(tier) {
  const trim = [0, 0x945326, 0x176764, 0x2b4662][tier],
    iron = tier === 3 ? 0x96acba : 0x50403a;
  const boxes = [],
    b = (...p) => boxes.push(p);
  for (let i = -5; i <= 5; i++) {
    const h = Math.round(Math.sqrt(30 - i * i));
    b(i, 0, 0, 1, h * 2, 0.86, iron);
    b(i, 0, 0.49, 0.97, h * 2 - 0.46, 0.18, trim);
    b(
      i,
      0,
      0.6,
      0.95,
      h * 2 - 1.66,
      0.12,
      [0x9f6034, 0x88502d, 0xb47643, 0x99592f][(i + 5) % 4],
    );
    for (const s of [-1, 1]) {
      if (i % 2 === 0)
        b(
          i,
          s * (h - 0.52),
          0.64,
          0.24,
          0.24,
          0.19,
          tier === 1 ? 0xb3b1a3 : 0xf3bc64,
          0.785,
        );
    }
  }
  for (const s of [-1, 1]) {
    b(0, s * 2.38, 0.76, 8.84, 0.7, 0.22, tier === 3 ? 0x50606c : 0x573428);
    b(0, s * 2.38, 0.89, 8.82, 0.32, 0.07, tier === 3 ? 0x97a5aa : 0x8c5133);
    for (const x of [-3.95, -1.12, 1.12, 3.95])
      b(x, s * 2.38, 0.97, 0.31, 0.31, 0.15, 0xf0b257, 0.785);
    b(0, s * 2.38, 1.91, 1.03, 0.75, 2.22, 0x403032);
    b(0, s * 2.38, 3.01, 1.09, 0.77, 0.3, 0xc68544);
    b(0, s * 2.38, 3.22, 0.4, 0.4, 0.16, 0xffcf72, 0.785);
  }
  b(0, 0, 3, 0.74, 4.8, 0.76, 0x64341e);
  b(0, 0, 0.78, 3.1, 3.1, 0.19, 0x422727, 0.785);
  return boxes;
}
export const shieldNames = ["", "Oak", "Reinforced oak", "Iron-bound"];
export const blockCost = (base, tier) => (base * (6 - tier)) / 5;

// Both the shield on the workbench and the one seen in first person use
// the same local coordinates. The last five instances are set one at a time.
export function shieldModel(tier) {
  if (tier === 1)
    return figure().shield.map(([x, y, z, ...d]) => [
      x - 5.28,
      y - 8.26,
      z - 4.47,
      ...d,
    ]);
  const bound = tier === 3,
    boxes = [],
    b = (...p) => boxes.push(p);
  const brass = 0xf7ba4d,
    iron = 0x465161,
    edge = bound ? 0xaabccb : 0xb67842;
  for (let i = -5; i <= 5; i++) {
    const h = Math.round(Math.sqrt(30 - i * i));
    b(i, 0, 0, 1, h * 2, 1, edge);
    b(
      i,
      0,
      0.55,
      0.965,
      h * 2 - (bound ? 1.7 : 1.1),
      0.38,
      (bound ? [0x233853, 0x365071] : [0x146464, 0x248581])[i & 1],
    );
    for (const s of [-1, 1]) {
      b(i, s * (h - 0.32), 0.61, 0.99, 0.62, 0.36, bound ? 0x899dad : 0x8e4e2b);
      if ((i & 1) === 0)
        b(i, s * (h - 0.33), 0.86, 0.25, 0.25, 0.17, bound ? brass : 0xe0ad6d);
    }
  }
  // Two rawhide bands on the second tier, crossed iron braces on the third.
  for (const s of [-1, 1]) {
    const a = bound ? (s * Math.PI) / 4 : 0;
    b(
      bound ? 0 : s * 2.59,
      0,
      0.82,
      bound ? 0.87 : 0.66,
      bound ? 9.8 : 7.5,
      0.2,
      bound ? iron : 0x74371d,
      a,
    );
    b(
      bound ? 0 : s * 2.59,
      0,
      0.94,
      0.21,
      bound ? 9.7 : 7.44,
      0.08,
      bound ? 0xc1d6e4 : 0xeac074,
      a,
    );
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    b(
      3.32 * Math.cos(a),
      3.32 * Math.sin(a),
      0.83,
      0.94,
      0.94,
      0.15,
      bound ? brass : 0xffeac2,
      0.785,
    );
    b(
      3.32 * Math.cos(a),
      3.32 * Math.sin(a),
      0.925,
      0.47,
      0.47,
      0.08,
      bound ? 0xad3720 : 0x163b46,
      0.785,
    );
  }
  b(0, 0, 1, 3.55, 3.55, 0.36, iron, 0.785);
  b(0, 0, 1.26, 2.94, 2.94, 0.35, brass, 0.785);
  b(0, 0, 1.52, 2.35, 2.35, 0.34, 0x596977, 0.785);
  b(0, 0, 1.76, 1.66, 1.66, 0.27, 0xbad0db, 0.785);
  b(0, 0, 1.94, 0.8, 0.8, 0.21, bound ? 0xbf3825 : 0x248898, 0.785);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    b(
      4.01 * Math.cos(a),
      4.01 * Math.sin(a),
      1.02,
      0.52,
      0.52,
      0.25,
      brass,
      0.785,
    );
  }
  return boxes;
}
