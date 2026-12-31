import { pubX as X, pubZ as Z } from "./wilds.mjs";
import { drinkingHorn } from "./models.mjs";
import { homeX, homeZ } from "./homestead";
export function hall({ mesh, solid, fire, ground }) {
  const y = ground(X, Z),
    oak = 0x995336,
    pine = 0xc68246,
    dark = 0x482827,
    beam = 0x633321,
    gold = 0xf4b94e,
    iron = 0x41424a,
    blue = 0x16505b,
    red = 0x942f25;
  const blocks = [],
    b = (x, h, z, ...d) => blocks.push([X + x, y + h, Z + z, ...d]),
    wall = (x, z, w, d) => solid(X + x, Z + z, w, d);
  const post = (x, z) => {
    b(x, 1.6, z, 0.32, 3.2, 0.32, beam);
    for (const h of [0.25, 2.55, 3]) b(x, h, z, 0.36, 0.14, 0.36, iron);
  };
  for (let i = 0; i < 30; i++)
    b(
      -5.8 + 0.4 * i,
      0.021,
      0,
      0.396,
      0.052,
      9,
      [0x895337, 0x71422f, 0x805038][i % 3],
    );
  for (const s of [-1, 1]) {
    wall(6 * s, 0, 0.32, 9);
    wall(s * 3.6, 4.5, 4.8, 0.32);
    for (let j = 0; j < 12; j++) {
      const h = 0.14 + j * 0.26,
        c = j % 2 ? oak : 0x824125;
      b(s * 6, h, 0, 0.28, 0.255, 9, c);
      if (j >= 4 && j <= 8) {
        for (const u of [1.7, 5.45]) b(s * u, h, 4.5, 1.1, 0.25, 0.25, c);
      } else b(s * 3.6, h, 4.5, 4.8, 0.254, 0.27, c);
    }
    for (const u of [1.2, 2.23, 4.9, 6]) post(s * u, 4.52);
    for (const h of [1, 2.36]) b(s * 3.56, h, 4.5, 2.88, 0.14, 0.5, dark);
    for (const z of [-4.5, 0]) post(s * 6, z);
    for (let j = 0; j < 13; j++) {
      const x = (6.48 - 0.52 * j) * s,
        h = 3.22 + j * 0.24;
      b(x, h, 0, 0.59, 0.3, 10.4, j % 2 ? 0x39464a : 0x303a3f);
      for (const f of [-1, 1]) {
        b(x, h, 5.21 * f, 0.6, 0.37, 0.2, beam);
        b(x, h + 0.12, 5.32 * f, 0.58, 0.065, 0.04, pine);
        if (j > 0)
          b(
            x,
            3.03 + j * 0.12,
            4.5 * f,
            0.53,
            0.24 * j + 0.16,
            0.25,
            j % 2 ? beam : oak,
          );
      }
    }
    b(0, 4.93, 5.25 * s, 5, 0.18, 0.19, oak, 0.44 * s);
    for (const z of [-3, 0, 3]) {
      b(1.18 * s, 2.81, z, 0.06, 0.46, 0.06, iron);
      b(1.18 * s, 2.6, z, 0.19, 0.13, 0.19, gold);
    }
  }
  wall(0, -4.5, 12, 0.3);
  for (let j = 0; j < 12; j++)
    b(0, 0.13 + j * 0.26, -4.5, 12, 0.253, 0.24, j % 2 ? oak : beam);
  for (const z of [-3, 0, 3]) b(0, 3.02, z, 12, 0.28, 0.29, dark);
  // Carved badge and horn in the gable
  for (const [r, c, z] of [
    [1.77, dark, 4.71],
    [1.58, gold, 4.8],
    [1.45, blue, 4.89],
  ])
    b(0, 3.77, z, r, r, 0.12, c, 0.785);
  for (const [x, h, z, w, a, d, c, r] of drinkingHorn(false))
    b(
      (x - 2.65) * 0.13,
      3.81 + h * 0.13,
      5.01 + z * 0.13,
      w * 0.13,
      a * 0.13,
      d * 0.13,
      c,
      r,
    );
  for (const s of [-1, 1]) {
    for (const x of [1.55]) {
      b(s * x, 2.52, 4.94, 0.11, 0.11, 0.84, dark);
      b(s * x, 2.34, 5.21, 0.05, 0.34, 0.05, iron);
      for (const h of [1.76, 2.18]) b(s * x, h, 5.21, 0.4, 0.07, 0.36, dark);
      fire(X + s * x, y + 1.99, Z + 5.21, "lamp");
    }
    for (let i = 0; i < 3; i++) {
      const z = i * 2.65 - 2.6;
      for (const [r, col, dx] of [
        [1.36, iron, 0],
        [1.23, i % 2 ? blue : red, 0.05],
        [0.36, gold, 0.1],
      ]) {
        b(s * (5.81 - dx), 1.83, z, 0.095, r, r * 0.7, col);
        b(s * (5.81 - dx), 1.83, z, 0.095, r * 0.7, r, col);
      }
    }
  }
  // Two discarded breakfast horns by the entrance, rims open to the air.
  const mead = [], cups = drinkingHorn(false, mead);
  for (const [u,v] of [[-2,4.98],[-2.61,5.29]])
    cups.forEach(([x,h,z,w,a,d,c,r],i) => {
      if (!mead.includes(i))
        b(u+x*.064, .313+h*.064, v+z*.064,w*.064,a*.064,d*.064,c,r);
    });
  // Double plank table, low benches and red woven runner
  for (const z of [-0.68, 1.54]) {
    b(-3, 0.42, z, 4.12, 0.14, 0.39, pine);
    for (const x of [-4.78, -1.22]) b(x, 0.22, z, 0.18, 0.44, 0.33, dark);
  }
  wall(-3, 0.43, 4.18, 1.02);
  for (let j = 0; j < 4; j++)
    b(-3, 0.83, 0.03 + j * 0.263, 4.24, 0.14, 0.258, pine);
  for (const x of [-4.7, -1.3])
    for (const z of [0.1, 0.78]) b(x, 0.42, z, 0.17, 0.84, 0.17, dark);
  for (const x of [-4.5, -3, -1.5]) {
    b(x, 0.915, 0.43, 0.64, 0.028, 1.06, red);
    b(x, 0.933, 0.43, 0.21, 0.02, 0.21, gold, 0.0, 0.785);
    b(x + 0.36, 0.954, 0.45, 0.29, 0.081, 0.25, beam);
    b(x + 0.36, 1.03, 0.45, 0.21, 0.09, 0.15, pine);
  }
  wall(1.75, -2.84, 6.8, 1.05);
  for (let j = 0; j < 24; j++)
    b(-1.55 + j * 0.288, 0.54, -2.84, 0.28, 1, 0.85, j % 2 ? beam : oak);
  b(1.75, 1.09, -2.84, 7, 0.17, 1.17, pine);
  for (const h of [0.23, 0.96]) b(1.75, h, -2.39, 6.94, 0.08, 0.08, iron);
  for (let i = 0; i < 6; i++) {
    const x = -0.95 + i * 1.07;
    if (Math.abs(x - 1.7) < 0.8) continue;
    for (const [r, d, c] of [
      [0.87, 0.63, beam],
      [0.74, 0.7, pine],
      [0.55, 0.77, oak],
    ])
      b(x, 1.58, -4, r, r, d, c);
    b(x, 1.42, -3.54, 0.07, 0.08, 0.21, gold);
    b(x, 1.36, -3.44, 0.07, 0.13, 0.064, gold);
  }

  fire(X + 0.53, y + 1.52, Z - 3.05, "lamp");
  // Hearth, coals and suspended flue
  wall(3.55, 1.22, 1.65, 1.65);
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5;
    b(
      3.55 + 0.75 * Math.cos(a),
      0.18,
      1.22 + 0.75 * Math.sin(a),
      0.34,
      0.31,
      0.48,
      j % 2 ? 0x66605a : 0x887765,
      0,
      -a,
    );
  }
  for (const s of [-1, 1])
    b(3.55, 0.26, 1.22, 0.22, 0.2, 1.1, dark, 0, s * 0.72);
  fire(X + 3.55, y + 0.34, Z + 1.22, "campfire");
  for (let i = 0; i < 4; i++)
    b(3.55, 2.59 + i * 0.28, 1.22, 1.72 - 0.3 * i, 0.29, 1.72 - 0.3 * i, iron);
  b(3.55, 4.41, 1.22, 0.71, 1.8, 0.71, 0x64574a);
  mesh(blocks).name = "The Crooked Horn";
}
export function plaque(mesh) {
  const timber = [],
    head = [],
    add = (out, x, y, d, ...args) =>
      out.push([homeX + x, y, homeZ + 2.31 - d, ...args]);
  for (let i = -4; i <= 4; i++)
    add(
      timber,
      i * 0.152,
      2.21,
      0,
      0.15,
      1.34 - Math.abs(i) * 0.13,
      0.13,
      i % 2 ? 0x8c502d : 0x623821,
    );
  for (const s of [-1, 1]) {
    add(timber, s * 0.47, 2.21, 0.08, 0.12, 0.86, 0.09, 0x393336);
    for (const h of [1.9, 2.52])
      add(timber, s * 0.47, h, 0.14, 0.07, 0.07, 0.055, 0xe9ae4d);
    add(head, s * 0.216, 2.25, 0.54, 0.38, 0.12, 0.15, 0x93a08b, -s * 0.24);
    add(head, s * 0.202, 2.155, 0.54, 0.19, 0.058, 0.06, 0x211d1b);
    add(head, s * 0.273, 2.01, 0.66, 0.091, 0.28, 0.11, 0xffdfa2, s * 0.17);
    add(head, s * 0.295, 2.18, 0.661, 0.054, 0.11, 0.06, 0xffefd2);
    add(head, s * 0.462, 2.29, 0.28, 0.24, 0.17, 0.19, 0x637669, -s * 0.38);
  }
  add(head, 0, 2.21, 0.29, 0.8, 0.71, 0.48, 0x697b71);
  add(head, 0, 2.55, 0.3, 0.7, 0.11, 0.42, 0x627340);
  add(head, 0, 1.89, 0.43, 0.73, 0.27, 0.42, 0x3f514c);
  add(head, 0, 2, 0.63, 0.48, 0.075, 0.06, 0x271c1c);
  add(head, 0, 2.12, 0.61, 0.21, 0.29, 0.19, 0x80907a);
  add(head, 0, 2.05, 0.68, 0.26, 0.12, 0.14, 0x74816a);
  for (let i = 0; i < 4; i++)
    add(
      head,
      -0.28 + 0.04 * i,
      2.49 - 0.061 * i,
      0.544,
      0.06,
      0.08,
      0.03,
      0x783b2f,
      0.4,
    );
  const board = mesh(timber),
    trophy = mesh(head);
  return (home, deeds) => {
    board.visible = !!home.built;
    trophy.visible = board.visible && deeds.has("mount");
  };
}
