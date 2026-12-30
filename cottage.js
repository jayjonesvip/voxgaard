import { homeX as X, homeZ as Z, production } from "./homestead";
import { scatter } from "./terrain";
// All stages share the same footprint. Furniture occupies old workbenches
// and rubble so restoring a save never puts anyone inside new collision.
export function cottage({ mesh, solid, fires }) {
  const timber = 0x693a25,
    oak = 0x995831,
    dark = 0x462a22,
    gilt = 0xe5ab51,
    blue = 0x177779;
  const rock = [0x706e68, 0x878479, 0x57595a, 0x989185],
    moss = [0x567036, 0x768b36, 0x405f33, 0x799342];
  const layers = [];
  let parts = [];
  const b = (x, y, z, ...args) => parts.push([X + x, y, Z + z, ...args]);
  const wall = (x, z, w, d) => solid(X + x, Z + z, w, d);
  const layer = (key) => {
    const m = mesh(parts);
    m.name = "Rope’s End · " + key;
    layers.push([m, key]);
    parts = [];
  };

  const sign = (x, y, z, s, c) => {
    b(x, y, z, s, s, 0.12, dark, Math.PI / 4);
    b(x, y, z - 0.075, s * 0.82, s * 0.82, 0.06, gilt, Math.PI / 4);
    b(x, y, z - 0.12, s * 0.62, s * 0.62, 0.05, c, Math.PI / 4);
    b(x, y, z - 0.16, s * 0.24, s * 0.24, 0.05, gilt, Math.PI / 4);
  };
  const lantern = (x, y, z) => {
    b(x, y - 0.17, z, 0.15, 0.06, 0.15, 0xffc45d);
    for (const i of [-1, 1]) {
      b(x, y + i * 0.225, z, 0.32, 0.065, 0.32, dark);
      for (const j of [-1, 1])
        b(x + i * 0.118, y, z + 0.118 * j, 0.03, 0.43, 0.03, 0x3d3231);
    }
    b(x, y + 0.31, z, 0.06, 0.15, 0.06, gilt);
  };
  const light = (x, y, z, kind, bit) => {
    const source = { x: X + x, y, z: Z + z, kind, lit: false };
    fires.push(source);
    lights.push([source, bit]);
  };
  const lights = [];
  wall(-3.38, -6.08, 0.17, 0.17);
  light(0, 0.24, 2.14, "campfire", 4);
  light(1.02, 1.88, -3.62, "lamp", 1);
  light(-3.38, 1.63, -5.77, "lamp", 64);
  // Dry-stone footings, timber framing and an open entrance facing the village.
  for (const s of [-1, 1]) {
    wall(s * 2.5, 0, 0.28, 6.2);
    wall(s * 1.66, -3, 1.83, 0.31);
    for (let i = 0; i < 12; i++) {
      b(s * 2.5, 0.19, i * 0.5 - 2.75, 0.44, 0.4, 0.485, rock[i % 4]);
      b(
        s * 2.5,
        1.43,
        i * 0.5 - 2.75,
        0.22,
        2.18,
        0.489,
        [oak, timber, 0x794228][i % 3],
      );
    }
    for (const z of [-3, 0, 3]) b(s * 2.5, 1.35, z, 0.37, 2.7, 0.37, dark);
    for (const x of [0.9, 2.46]) {
      b(s * x, 1.34, -3.06, 0.3, 2.68, 0.32, dark);
      b(s * x, 0.2, -3.07, 0.42, 0.42, 0.42, rock[1]);
    }
    b(s * 1.68, 0.63, -3, 1.4, 1.25, 0.22, timber);
    b(s * 1.68, 2.27, -3, 1.45, 0.49, 0.22, timber);
    for (const y of [1.18, 2.06]) b(s * 1.68, y, -3, 1.52, 0.13, 0.46, dark);
    for (let j = 0; j < 3; j++)
      b(s * (1.24 + 0.45 * j), 1.62, -3, 0.08, 0.86, 0.22, dark);
    for (const z of [-3, -0.8, 1.45, 3]) {
      b(1.35 * s, 3.44, z, 0.24, 3.57, 0.26, dark, 0.92 * s);
      b(0, 2.51, z, 5.62, 0.22, 0.23, timber);
    }
  }
  wall(0, 3, 5, 0.3);
  wall(-1.82, 0.92, 1.09, 2.57);
  wall(1.84, 1.56, 1.02, 1.69);
  wall(0, 2.36, 1.75, 1.17);
  for (let j = 0; j < 11; j++)
    b(
      (j - 5) * 0.44,
      1.34,
      3,
      0.43,
      2.68,
      0.22,
      [timber, oak, 0x7b4329][j % 3],
    );
  for (let i = -6; i <= 6; i++)
    b(
      i * 0.37,
      0.032,
      0,
      0.362,
      0.065,
      6.1,
      [0x794327, 0x8d5435, 0x915c3a][(i + 6) % 3],
    );
  for (let i = -5; i <= 5; i++) {
    const h = 1.8 - Math.abs(i) * 0.29;
    for (const z of [-3, 3])
      b(i * 0.425, 2.56 + h / 2, z, 0.419, h, 0.19, timber);
  }
  b(0, 2.42, -3.17, 5.37, 0.25, 0.26, dark);
  b(0, 4.39, 0, 0.38, 0.33, 7.45, dark);
  for (const s of [-1, 1]) {
    b(0.32 * s, 4.62, -3.28, 0.22, 1.29, 0.24, timber, -s * 0.81);
    b(0.77 * s, 5.04, -3.28, 0.38, 0.2, 0.24, oak);
    b(0.92 * s, 5.18, -3.28, 0.16, 0.32, 0.23, oak);
  }
  // Bed frame, stone fire pit and a low oak coffer frame.
  b(-1.81, 0.26, 0.92, 1.13, 0.42, 2.55, dark);
  b(1.84, 0.24, 1.56, 1.06, 0.48, 1.7, timber);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    b(
      0.69 * Math.cos(a),
      0.19,
      2.14 + 0.59 * Math.sin(a),
      0.36,
      0.24,
      0.34,
      rock[i % 4],
    );
  }
  for (let i = 0; i < 4; i++)
    b(0.13 * (i - 1.5), 0.16, 2.14, 0.12, 0.14, 0.85, dark);
  // A short boardwalk ends above the fishing grounds.
  for (let i = 0; i < 11; i++)
    b(
      3.72 + i * 0.31,
      0.011,
      0,
      0.296,
      0.115,
      1.89,
      [timber, oak, 0x84522e][i % 3],
    );
  for (const x of [4.27, 6.77])
    for (const z of [-0.88, 0.88]) {
      b(x, -0.66, z, 0.21, 2.08, 0.21, dark);
      b(x, 0.32, z, 0.242, 0.14, 0.242, 0xb39064);
    }
  layer("frame");
  for (const fixed of [false, true]) {
    for (const s of [-1, 1]) {
      // Stepped turf on a deep bark fascia, with missing boards in the ruin.
      for (let i = 0; i < 9; i++) {
        const x = s * (0.16 + 0.345 * i),
          y = 4.37 - 0.24 * i;
        for (let j = 0; j < 9; j++) {
          const z = (j - 4) * 0.79,
            r = scatter(i + 16 * s, j, 36);
          if (
            !fixed &&
            ((s > 0 && i >= 2 && i <= 6 && j < 4) ||
              (s < 0 && i > 4 && j > 3 && j < 8) ||
              r < 0.13)
          )
            continue;
          b(x, y, z, 0.39, 0.285, 0.795, fixed ? timber : 0x584634);
          b(x, y + 0.187, z, 0.38, 0.156, 0.792, moss[Math.floor(r * 4) % 4]);
          if (r > 0.55) b(x, y + 0.32, z, 0.093, 0.19, 0.09, 0x92a453, 0.2 * s);
          if (j === 0) {
            b(x, y, -3.61, 0.36, 0.34, 0.135, fixed ? blue : 0x514434);
            if (fixed) b(x, y, -3.693, 0.118, 0.118, 0.05, gilt, Math.PI / 4);
          }
        }
      }
      if (fixed) {
        b(s * 1.68, 1.6, -2.96, 1.29, 0.84, 0.06, 0xe6a34c);
        b(s * 1.68, 1.61, -3.06, 1.35, 0.062, 0.07, dark);
        b(s * 1.69, 2.81, -3.14, 1.47, 0.11, 0.13, blue);
        b(s * 0.9, 1.35, -3.239, 0.12, 1.9, 0.045, blue);
        for (const y of [0.57, 1.32, 2.07])
          b(s * 0.9, y, -3.272, 0.09, 0.09, 0.04, gilt, 0.78);
        for (const z of [-0.29, 2.11])
          for (const x of [-2.3, -1.32]) b(x, 0.55, z, 0.12, 1, 0.12, oak);
      } else {
        b(s * 1.7, 1.62, -3.23, 1.59, 0.2, 0.105, 0x61432d, s * 0.35);
        b(s * 2.22, 0.38, -3.6, 0.59, 0.44, 0.78, rock[0], s * 0.31);
        for (let j = 0; j < 8; j++) {
          const x = s * (1.21 + j * 0.18);
          for (let k = 0; k < 1 + ((j * 7) % 5); k++)
            b(x, 2.5 - k * 0.16, -3.36, 0.21, 0.2, 0.14, moss[(j + k) % 4]);
        }
      }
    }
    if (fixed) {
      sign(0, 3.2, -3.24, 0.78, blue);
      b(1.02, 2.31, -3.44, 0.115, 0.12, 0.65, oak);
      lantern(1.02, 1.92, -3.62);
      b(-1.81, 0.53, 0.92, 1.06, 0.2, 2.4, 0xdcc096);
      b(-1.81, 0.67, 1.76, 0.92, 0.21, 0.48, 0xffecd1);
      b(-1.81, 0.67, 0.58, 1.16, 0.12, 1.69, blue);
      for (let i = 0; i < 3; i++)
        b(-1.81, 0.74, 1.04 + 0.096 * i, 1.15, 0.025, 0.045, gilt);
      b(0, 0.082, -0.55, 1.62, 0.035, 3.81, 0x99372e);
      for (const s of [-1, 1]) b(0.71 * s, 0.11, -0.55, 0.08, 0.025, 3.8, gilt);
      for (let j = -3; j <= 1; j++)
        b(0, 0.11, j * 0.65, 0.42, 0.025, 0.42, 0xe5ab51, 0, 0.785);
    } else {
      b(0.02, 3.15, -3.26, 0.12, 1.05, 0.12, dark, 0.17);
      b(0.05, 2.88, -3.35, 0.19, 0.54, 0.08, 0x366276, 0.17);
      for (let i = 0; i < 8; i++)
        b(-1.78, 0.49, 0.04 + i * 0.25, 1, 0.11, 0.15, 0x786147, i * 0.03);
      for (let j = 0; j < 4; j++)
        b(
          1.85,
          0.52 + j * 0.12,
          1.48,
          0.72,
          0.115,
          1.55,
          0x61412e,
          0,
          j * 0.08,
        );
      for (let j = 0; j < 12; j++)
        b(
          -2.28 + j * 0.092,
          0.1,
          -3.81 - j * 0.02,
          0.07,
          0.42 + Math.sin(j) * 0.2,
          0.07,
          moss[j % 4],
          Math.sin(j) * 0.4,
        );
    }
    layer(fixed ? "roof" : "ruin");
  }
  // Fitted improvements
  b(1.8, 0.69, 1.56, 1.06, 0.49, 1.64, oak);
  b(1.8, 0.97, 1.56, 1.12, 0.17, 1.74, timber);
  for (const z of [0.91, 2.21]) b(1.8, 0.75, z, 1.15, 0.67, 0.12, 0x36414a);
  b(1.24, 0.79, 1.56, 0.09, 0.29, 0.24, gilt);
  layer("chest");
  for (let j = 0; j < 14; j++)
    for (const s of [-1, 1])
      b(
        0.24 * s + (j % 2) * 0.032,
        0.43 + j * 0.346,
        2.66,
        0.465,
        0.338,
        0.56,
        rock[(j + s + 1) % 4],
      );
  b(0, 5.19, 2.66, 1.26, 0.21, 0.87, dark);
  for (const s of [-1, 1]) b(0.61 * s, 0.89, 2.05, 0.08, 1.6, 0.08, dark);
  b(0, 1.64, 2.05, 1.42, 0.08, 0.08, dark);
  b(0, 1.31, 2.05, 0.066, 0.67, 0.06, 0x353230);
  b(0, 0.97, 2.05, 0.61, 0.38, 0.57, 0x36343a);
  b(0, 1.17, 2.05, 0.72, 0.069, 0.64, 0x655b4b);
  layer("fire");
  for (const s of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const w = Math.sqrt(13 - i * i) * 0.29;
      b(s * 1.55, 1.75 + 0.145 * i, 2.75, w, 0.15, 0.11, dark);
      b(
        s * 1.55,
        1.75 + 0.145 * i,
        2.66,
        w - 0.1,
        0.138,
        0.1,
        s < 0 ? blue : 0xb33b26,
      );
    }
    b(s * 1.55, 1.75, 2.56, 0.21, 0.21, 0.16, gilt, 0.78);
    b(s * 1.55, 1.75, 2.6, 0.09, 0.9, 0.09, gilt);
  }
  layer("hall");
  for (const side of [-1, 1]) {
    const x = -4.2 + side * 0.52;
    b(x, 0.056, 0, 0.88, 0.12, 3.5, 0x563822);
    for (const s of [-1, 1])
      b(x + s * 0.44, 0.12, 0, 0.074, 0.21, 3.61, timber);
    for (let j = 0; j < 13; j++)
      for (const s of [-1, 1]) {
        b(
          x + 0.18 * s,
          0.25,
          -1.53 + 0.25 * j,
          0.094,
          0.32,
          0.1,
          0x68923b,
          s * 0.26,
        );
      }
  }
  layer("garden");
  for (let row = 0; row < 4; row++) {
    for (let j = 0; j < 13; j++) {
      const x = -4.9 + row * 0.456,
        z = -1.52 + 0.25 * j,
        h = 0.58 + 0.16 * Math.sin(row + j * 3);
      b(x, h * 0.5, z, 0.064, h, 0.065, 0xbfab45);
      b(x, h, z, 0.135, 0.28, 0.124, 0xe9b546, 0.22);
    }
    layer("grain" + row);
  }
  // Hang the creel off the pier so the deck remains passable.
  for (const s of [-1, 1]) b(6.03 + s * 0.41, 0.55, 0.8, 0.1, 1.1, 0.1, timber);
  b(6.03, 1.09, 0.8, 1.04, 0.11, 0.13, timber);
  for (let i = 0; i < 6; i++)
    b(
      6.03,
      0.17 + 0.11 * i,
      1.19,
      0.75,
      0.085,
      0.81,
      i % 2 ? 0xab7640 : 0xca9b57,
    );
  for (const x of [-0.28, 0, 0.28])
    b(6.03 + x, 0.43, 1.19, 0.066, 0.7, 0.84, dark);
  layer("trap");
  // The lane curves from the southern fork, leaving the old road intact.
  for (const cleared of [false, true]) {
    for (let i = 0; i < 13; i++) {
      const a = i / 12,
        x = -4.45 + 4.45 * Math.sin(a * 1.57),
        z = -5.14 + 2.06 * a * a;
      if (cleared || i % 4 === 2)
        b(
          x,
          0.014 + i * 0.0009,
          z,
          1.24,
          0.042,
          1.31,
          cleared ? [0xb48a59, 0xd5ad72, 0xc49361][i % 3] : 0x84775b,
          0,
          0.08 * i,
        );
      if (cleared) {
        for (const s of [-1, 1])
          b(
            x - 0.71 * s * a,
            0.065,
            z + 0.69 * s * (1 - a * a),
            0.46,
            0.14,
            0.17,
            timber,
            0,
            -1.57 * a * a,
          );
        if (i % 2 === 0)
          b(x, 0.05, z, 0.45, 0.056, 0.33, rock[(i / 2) % 4], 0, 0.14 * i);
      } else {
        for (let j = 0; j < 9; j++) {
          const dx = scatter(i, j, 1) - 0.5,
            dz = scatter(i, j, 2) - 0.5,
            h = 0.18 + 0.39 * scatter(i, j, 3);
          b(
            x + dx,
            h * 0.5,
            z + dz,
            0.068,
            h,
            0.074,
            moss[(i + j) % 4],
            dx * 0.86,
            0,
            1,
            1,
          );
          if (j === 1)
            b(
              x + dx,
              h,
              z + dz,
              0.114,
              0.11,
              0.12,
              i % 2 ? 0xffbd36 : 0xfceacb,
            );
        }
      }
    }
    if (cleared) {
      b(-3.38, 1, -6.08, 0.17, 2.08, 0.17, dark);
      b(-3.38, 2.02, -5.85, 0.14, 0.14, 0.77, timber);
      lantern(-3.38, 1.66, -5.77);
    }
    if (!cleared) {
      // A rotted waypost and broken edging nearly swallowed by the meadow.
      b(-3.38, 0.32, -6.08, 0.17, 0.71, 0.16, 0x695036, 0.16);
      b(-3.41, 0.5, -6.08, 0.22, 0.09, 0.21, 0x3f726b, 0.16);
      for (let i = 0; i < 64; i++) {
        const a = scatter(i, 33, 77);
        const x = -4.6 + a * 4.42,
          z =
            -5.15 +
            a * a * a * 1.22 +
            (i % 2 ? 1 : -1) * (0.44 + 0.43 * scatter(i, 3, 14));
        const h = 0.32 + scatter(i, 4, 19) * 0.59;
        b(
          x,
          h / 2,
          z,
          0.077,
          h,
          0.076,
          moss[i % 4],
          0.52 * Math.sin(i),
          0,
          1,
          1,
        );
        if (i % 6 === 0)
          b(
            x - 0.12 * Math.sin(i),
            h - 0.02,
            z,
            0.106,
            0.2,
            0.09,
            0xb39a48,
            0.34 * Math.sin(i),
          );
      }
    }
    layer(cleared ? "path" : "wild");
  }
  function refresh(h) {
    const grain = production(h, "garden").count;
    const flags = {
      frame: true,
      roof: h.built & 1,
      ruin: !(h.built & 1),
      chest: h.built & 2,
      fire: h.built & 4,
      garden: h.built & 8,
      trap: h.built & 16,
      hall: h.built & 32,
      path: h.built & 64,
      wild: !(h.built & 64),
    };
    for (let i = 0; i < 4; i++) flags["grain" + i] = i < grain;
    for (const [m, key] of layers) m.visible = !!flags[key];
    for (const [f, bit] of lights) f.lit = !!(h.built & bit);
  }
  return refresh;
}
