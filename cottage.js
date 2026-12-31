import { homeX as X, homeZ as Z, production } from "./homestead";
import { fullHome } from "./economy.mjs";
import { scatter } from "./terrain";
// All stages share the same footprint. Furniture occupies old workbenches
// and rubble so restoring a save never puts anyone inside new collision.
export function cottage({ mesh, solid, fires }) {
  const pine = 0xc6864e,
    timber = 0x693a25,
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
    if (key === "path") parts.sort((a, b) => a[0] - b[0]);
    else if (key === "garden" || key === "fence")
      parts.sort((a, b) => b[2] - a[2]);
    else parts.sort((a, b) => a[1] - b[1]);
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
  light(1.02, 1.88, -3.62, "lamp", 2048);
  light(-3.38, 1.63, -5.77, "lamp", 64);
  light(-1.02, 1.88, -3.62, "lamp", 2048);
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
  // The weathered roof has the same openings before and after claiming the house.
  // Patch only the missing sections on the first repair, then replace the whole roof later.
  function tiles(style) {
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const x = s * (0.16 + 0.345 * i),
          y = 4.37 - 0.24 * i;
        for (let j = 0; j < 9; j++) {
          const z = (j - 4) * 0.79,
            r = scatter(i + 16 * s, j, 36);
          const gap =
            (s > 0 && i >= 2 && i <= 6 && j < 4) ||
            (s < 0 && i > 4 && j > 3 && j < 8) ||
            r < 0.13;
          if (style === "patch") {
            if (!gap) continue;
            b(x, y, z, 0.39, 0.24, 0.78, j % 2 ? 0x93613e : 0x755339);
            b(x, y + 0.14, z, 0.32, 0.07, 0.67, 0xb38652);
            if (!j) b(x, y, -3.61, 0.34, 0.26, 0.118, oak);
          } else {
            const fresh = style === "roof";
            if (!fresh && gap) continue;
            b(x, y, z, 0.39, 0.285, 0.795, fresh ? timber : 0x584634);
            b(x, y + 0.187, z, 0.38, 0.156, 0.792, moss[Math.floor(r * 4) % 4]);
            if (r > 0.55)
              b(x, y + 0.32, z, 0.093, 0.19, 0.09, 0x92a453, 0.2 * s);
            if (!j) b(x, y, -3.61, 0.36, 0.34, 0.135, fresh ? oak : 0x514434);
          }
        }
      }
  }
  tiles("old");
  for (const s of [-1, 1]) {
    for (const i of [-1, 1])
      b(
        1.7 * s,
        1.61 + i * 0.15,
        -3.23,
        1.53,
        0.18,
        0.1,
        i < 0 ? 0x695041 : 0x78543c,
        s * i * 0.12,
      );
    for (let j = 0; j < 8; j++) {
      const x = s * (1.21 + j * 0.18);
      for (let k = 0; k < 1 + ((j * 7) % 5); k++)
        b(x, 2.5 - k * 0.16, -3.36, 0.21, 0.2, 0.14, moss[(j + k) % 4]);
    }
  }

  b(0, 0.018, 0, 4.82, 0.04, 5.92, 0x664734);
  for (let j = 0; j < 43; j++) {
    b(
      -2.09 + 4.18 * scatter(j, 17, 8),
      0.045,
      -2.72 + 5.44 * scatter(j, 31, 2),
      0.08 + scatter(j, 5, 10) * 0.31,
      0.017,
      0.095,
      j % 2 ? 0x77553b : 0x594030,
      0,
      scatter(j, 19, 3) * 3,
    );
  }
  layer("old");
  b(0, 3.15, -3.26, 0.12, 1.05, 0.12, dark, 0.17);
  b(0.05, 2.88, -3.35, 0.19, 0.54, 0.08, 0x366276, 0.17);
  for (const s of [-1, 1])
    b(s * 2.22, 0.38, -3.6, 0.59, 0.44, 0.78, rock[0], s * 0.31);
  for (let i = 0; i < 8; i++)
    b(-1.78, 0.49, 0.04 + i * 0.25, 1, 0.11, 0.15, 0x786147, i * 0.03);
  for (let j = 0; j < 4; j++)
    b(1.85, 0.52 + j * 0.12, 1.48, 0.72, 0.115, 1.55, 0x61412e, 0, j * 0.08);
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
  layer("ruin");
  tiles("patch");
  // Thin laths over the bark patches and a salvaged doorpost.
  for (const s of [-1, 1]) {
    b(0.91 * s, 1.34, -3.25, 0.096, 2.38, 0.064, 0xa4754c);
    for (let j = 0; j < 3; j++)
      b(0.91 * s, 0.21 + j * 1.11, -3.29, 0.042, 0.048, 0.028, 0x4b4740);
  }
  b(0, 2.41, -3.36, 2.31, 0.19, 0.097, 0xaf7548);
  for (const s of [-1, 1]) {
    b(0.77 * s, 2.59, -3.31, 1.37, 0.145, 0.131, 0x875635, s * 0.26);
    b(0.87 * s, 2.43, -3.42, 0.064, 0.07, 0.027, dark);
  }
  // A strip of blue wool tied back around the repaired lintel.
  b(-0.29, 2.41, -3.423, 0.21, 0.228, 0.042, 0x25677a);
  b(-0.24, 2.21, -3.44, 0.102, 0.266, 0.048, 0x347886, 0.17);
  layer("patch");
  for (let j = 0; j < 10; j++) {
    b(
      -1.81,
      0.51,
      -0.17 + j * 0.23,
      1.03,
      0.14,
      0.22,
      j % 2 ? 0xb7944d : 0xc7a86b,
    );
    for (const d of [-1, 1])
      b(
        -1.81 + d * 0.49,
        0.56,
        -0.17 + j * 0.23,
        0.14,
        0.08,
        0.09,
        0xdcb86d,
        0.12 * d,
      );
  }
  b(-1.81, 0.65, 1.82, 0.83, 0.18, 0.42, 0xa18c6c);
  b(-1.81, 0.61, 0.31, 1.09, 0.082, 1.04, 0x5d5446);
  layer("straw");
  tiles("roof");
  for (const s of [-1, 1]) {
    b(s * 1.68, 1.6, -2.96, 1.29, 0.84, 0.06, 0xe6a34c);
    b(s * 1.68, 1.61, -3.06, 1.35, 0.062, 0.07, dark);
    for (let j = 0; j < 6; j++)
      b(
        s * 1.68,
        0.47 + j * 0.11,
        -3.14,
        1.27,
        0.098,
        0.08,
        j % 2 ? oak : 0x884328,
      );
    b(s * 1.68, 2.29, -3.145, 1.44, 0.3, 0.14, 0x98552e);
    b(s * 1.69, 2.81, -3.14, 1.47, 0.11, 0.13, pine);
  }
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
  layer("roof");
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
      // The fallen board still carries the post's faded blue paint.
      b(-2.96, 0.068, -6.17, 0.86, 0.104, 0.32, 0x806142, 0, -0.28);
      b(-2.95, 0.125, -6.17, 0.51, 0.016, 0.086, 0x537873, 0, -0.28);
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
  // All the movable furniture hugs the wall, clear of the bed and the aisle.
  for (const z of [-2.08, -0.94]) {
    for (const x of [1.76, 2.22]) b(x, 0.41, z, 0.1, 0.74, 0.1, dark);
    b(1.47, 0.44, z, 0.4, 0.09, 0.39, oak);
    for (const side of [-1, 1])
      b(1.47 + side * 0.12, 0.24, z, 0.08, 0.42, 0.29, timber);
  }
  for (let j = 0; j < 3; j++)
    b(1.73 + j * 0.26, 0.81, -1.51, 0.25, 0.115, 1.61, j === 1 ? pine : oak);
  b(2.2, 1.69, -1.51, 0.4, 0.09, 1.84, timber);
  for (const z of [-2.18, -0.84]) b(2.27, 1.55, z, 0.17, 0.24, 0.08, oak);
  const jug = (x, y, z, c) => {
    b(x, y + 0.135, z, 0.23, 0.27, 0.24, c);
    b(x, y + 0.29, z, 0.13, 0.12, 0.13, dark);
    b(x, y + 0.35, z, 0.17, 0.04, 0.17, c);
    b(x, y + 0.18, z, 0.24, 0.045, 0.25, gilt);
    b(x - 0.145, y + 0.215, z, 0.07, 0.14, 0.06, c);
  };
  jug(2.19, 1.74, -1.96, 0xb7552b);
  jug(2.19, 1.74, -1.52, blue);
  jug(2.13, 0.87, -1.07, 0xa34226);
  for (let i = 0; i < 4; i++)
    b(2.16, 1.79 + i * 0.073, -1.03, 0.29, 0.063, 0.3, i % 2 ? pine : oak);
  b(1.86, 0.9, -1.82, 0.39, 0.07, 0.54, timber);
  b(1.86, 0.98, -1.83, 0.26, 0.155, 0.32, 0xd28935);
  for (let i = -1; i <= 1; i++)
    b(1.86, 1.06, -1.83 + i * 0.09, 0.16, 0.023, 0.034, 0xffdb86, 0, 0.29);
  layer("furnishings");
  b(-1.81, 0.53, 0.92, 1.06, 0.2, 2.4, 0xdcc096);
  b(-1.81, 0.67, 1.76, 0.92, 0.21, 0.48, 0xffecd1);
  b(-1.81, 0.67, 0.58, 1.16, 0.12, 1.69, blue);
  for (let i = 0; i < 3; i++)
    b(-1.81, 0.74, 1.04 + 0.096 * i, 1.15, 0.025, 0.045, gilt);

  for (let j = -3; j <= 3; j++) {
    const y = 1.2 - Math.abs(j) * 0.097;
    b(-1.8 + j * 0.148, y / 2 + 0.11, 2.18, 0.14, y, 0.13, oak);
    b(-1.8 + j * 0.148, y + 0.12, 2.18, 0.16, 0.075, 0.17, pine);
    b(
      -1.81 + j * 0.164,
      0.76,
      -0.068 + (j % 2) * 0.063,
      0.159,
      0.087,
      0.55 + Math.sin(j * 4) * 0.22,
      [0xede5ca, 0xd4c4a7, 0xf4e6cd][(j + 3) % 3],
    );
  }
  for (const s of [-1, 1]) {
    b(-1.81 + s * 0.55, 0.54, 2.17, 0.13, 1.01, 0.17, dark);
    b(-1.81 + s * 0.55, 1.1, 2.17, 0.17, 0.17, 0.18, gilt, 0.785);
    b(-1.81 + s * 0.55, 0.55, 0.5, 0.046, 0.27, 1.53, blue);
    b(-1.81 + s * 0.55, 0.418, 0.5, 0.058, 0.048, 1.53, gilt);
  }
  sign(-1.81, 1.036, 2.07, 0.3, blue);
  layer("bed");
  b(0, 0.082, -0.55, 1.62, 0.035, 3.81, 0x99372e);
  for (const s of [-1, 1]) b(0.71 * s, 0.11, -0.55, 0.08, 0.025, 3.8, gilt);
  for (let j = -3; j <= 1; j++)
    b(0, 0.11, j * 0.65, 0.42, 0.025, 0.42, 0xe5ab51, 0, 0.785);

  for (let i = -5; i <= 5; i++)
    for (const z of [-2.5, 1.4])
      b(i * 0.14, 0.086, z, 0.08, 0.035, 0.15, 0xe0c898);
  for (const s of [-1, 1]) {
    const x = s * 2.343,
      z = s === 1 ? 0.12 : -1.03;
    b(x, 2.29, z, 0.11, 0.095, 1.25, pine);
    b(x, 1.54, z, 0.055, 1.44, 0.95, 0x195666);
    for (const i of [-1, 1]) {
      b(x - s * 0.037, 1.53, z + i * 0.397, 0.04, 1.41, 0.048, gilt);
      b(x - s * 0.04, 1.54 + i * 0.57, z, 0.042, 0.051, 0.95, gilt);
      for (let j = 0; j < 3; j++)
        b(
          s * 1.68 + i * (0.42 + j * 0.124),
          1.6,
          -2.792 + j * 0.039,
          0.137,
          1.11,
          0.08,
          j % 2 ? 0x8e312a : 0xb84a35,
        );
      b(s * 1.68 + i * 0.55, 1.52, -2.65, 0.4, 0.082, 0.067, gilt);
    }
    for (let j = 0; j < 3; j++)
      b(
        x - s * (0.04 + 0.024 * j),
        1.54,
        z,
        0.028,
        0.5 - 0.186 * j,
        0.5 - 0.186 * j,
        j % 2 ? blue : gilt,
        0,
        0,
        1,
        0,
        0.785,
      );
    for (let j = -3; j <= 3; j++)
      b(x, 0.804, z + 0.13 * j, 0.05, 0.194, 0.068, 0xd99b43);
  }
  layer("textiles");
  for (const s of [-1, 1]) {
    b(s * 1.02, 2.27, -3.39, 0.12, 0.11, 0.59, dark);
    lantern(s * 1.02, 1.88, -3.62);
  }
  layer("lamps");
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      b(s * (1 + i * 0.497), 0.19, -3.24, 0.48, 0.37, 0.21, rock[(i + 1) % 4]);
      b(s * (1 + i * 0.497), 0.43, -3.226, 0.49, 0.085, 0.27, rock[3]);
    }
    for (let j = 0; j < 12; j++)
      b(s * 2.73, 0.379, -2.75 + j * 0.5, 0.175, 0.244, 0.473, rock[j % 4]);
    for (const x of [2.52, 0.91])
      b(s * x, 0.61, -3.14, 0.42, 0.27, 0.39, rock[1]);
  }
  for (let i = -1; i <= 1; i++)
    b(i * 0.56, 0.075, -3.53, 0.55, 0.15, 0.83, rock[1 + i + 1]);
  layer("stone");
  for (let i = 0; i < 5; i++) {
    b(-5.41, 0.43, i - 2, 0.117, 0.91, 0.116, timber);
    b(-5.41, 0.91, i - 2, 0.138, 0.078, 0.15, pine);
  }
  for (const h of [0.29, 0.68]) {
    b(-5.41, h, 0, 0.095, 0.114, 4, oak);
    b(-4.26, h, 2, 2.33, 0.114, 0.095, oak);
    b(-4.99, h, -2, 0.81, 0.114, 0.095, oak);
  }
  for (const [x, z] of [
    [-3.12, 2],
    [-4.6, -2],
    [-3.69, -2],
    [-3.09, -2],
  ])
    b(x, 0.43, z, 0.13, 0.91, 0.13, timber);
  for (let j = 0; j < 24; j++) {
    const x = -5.42 + (j % 12) * 0.187,
      z = j < 12 ? -2.29 : -2.53,
      h = 0.36 + scatter(j, 14, 58) * 0.33;
    b(x, h / 2, z, 0.055, h, 0.055, moss[j % 4], Math.sin(j) * 0.17);
    b(x + 0.056, h * 0.44, z, 0.139, 0.07, 0.15, moss[(j + 1) % 4], 0.46);
    b(
      x,
      h,
      z,
      0.171,
      0.165,
      0.159,
      [0xffe1a7, 0xdf5a37, 0x9773b9, 0xffb52f][j % 4],
    );
  }
  layer("fence");
  const indigo = 0x185364;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = s * (0.16 + 0.345 * i),
        y = 4.37 - 0.24 * i;
      b(x, y, -3.71, 0.365, 0.31, 0.148, indigo);
      b(x, y + 0.155, -3.79, 0.36, 0.044, 0.093, gilt);
      b(x, y, -3.798, 0.133, 0.133, 0.052, gilt, 0.785);
    }
    for (const x of [0.91, 2.47]) {
      b(x * s, 1.57, -3.305, 0.214, 1.62, 0.093, indigo);
      for (let j = -1; j <= 1; j++)
        b(x * s, 1.48 + j * 0.58, -3.365, 0.126, 0.126, 0.053, gilt, 0.785);
    }
    b(s * 0.32, 4.62, -3.442, 0.179, 1.28, 0.13, indigo, -s * 0.81);
    b(s * 0.82, 5.07, -3.45, 0.34, 0.163, 0.134, gilt);
    b(s * 0.94, 5.2, -3.45, 0.125, 0.28, 0.14, gilt);
    b(0.49 * s, 3.39, -3.42, 0.87, 0.079, 0.11, gilt);
    sign(0.5 * s, 3.39, -3.48, 0.41, blue);
  }
  sign(0, 3.39, -3.58, 0.661, indigo);
  layer("paint");
  for (let i = -7; i <= 7; i++)
    b(i * 0.34, 0.056, -3.91, 0.331, 0.109, 1.58, i % 2 ? timber : oak);
  for (const s of [-1, 1]) {
    b(2.29 * s, 1.24, -4.45, 0.2, 2.4, 0.195, dark);
    b(2.29 * s, 0.29, -4.45, 0.33, 0.53, 0.33, rock[1]);
    b(2.29 * s, 2.11, -4.45, 0.251, 0.14, 0.245, pine);
    b(1.95 * s, 2.23, -4.45, 0.11, 0.75, 0.144, oak, -s * 0.83);
    b(1.82 + s * 0.45, 0.376, -3.79, 0.13, 0.54, 0.29, dark);
  }
  for (let i = 0; i < 2; i++)
    b(1.82, 0.654, -3.94 + i * 0.25, 1.25, 0.107, 0.235, pine);
  b(0, 2.43, -4.45, 4.93, 0.214, 0.23, timber);
  for (let j = 0; j < 5; j++) {
    b(
      0,
      2.938 - 0.088 * j,
      -3.31 - j * 0.34,
      5.45,
      0.164,
      0.37,
      j % 2 ? 0x66311e : 0x793c27,
    );
    for (const s of [-1, 1])
      b(2.62 * s, 3.035 - 0.088 * j, -3.31 - j * 0.34, 0.167, 0.14, 0.35, pine);
  }
  b(0, 2.57, -4.847, 5.58, 0.13, 0.091, oak);
  layer("porch");
  // The paired cut-rope standards appear only when the last project is finished.
  for (const s of [-1, 1]) {
    b(s * 2.48, 2.39, -4.94, 1.04, 0.084, 0.095, dark);
    b(s * 2.96, 2.39, -4.94, 0.136, 0.135, 0.13, gilt, 0.785);
    for (let j = -2; j <= 2; j++) {
      const len = 1.36 - 0.12 * Math.abs(j);
      b(
        2.56 * s + 0.12 * j,
        2.38 - len / 2,
        -4.942,
        0.121,
        len,
        0.074,
        j % 2 ? 0x184e60 : 0x156172,
      );
      b(2.56 * s + 0.12 * j, 2.42 - len, -4.99, 0.115, 0.068, 0.04, gilt);
    }
    b(2.56 * s, 2.232, -4.992, 0.58, 0.053, 0.043, gilt);
    b(2.56 * s, 1.79, -5.01, 0.344, 0.344, 0.035, gilt, 0.785);
    b(2.56 * s, 1.79, -5.036, 0.211, 0.211, 0.034, indigo, 0.785);
    b(2.56 * s, 1.79, -5.067, 0.073, 0.82, 0.037, gilt);
  }
  layer("standards");

  // Share the same static batches between normal play and the construction view.
  // The instance buffer never changes. Each strike uncovers another row.
  const jobs = [
    "patch",
    "chest",
    "fire",
    "garden",
    "trap",
    "hall",
    "path",
    "roof",
    "furnishings",
    "bed",
    "textiles",
    "lamps",
    "stone",
    "fence",
    "paint",
    "porch",
  ];
  function refresh(h) {
    const grain = production(h, "garden").count;
    const built = h.built;
    const flags = {
      frame: true,
      standards: built === fullHome,
      old: !(built & 128),
      ruin: !built,
      wild: !(built & 64),
      straw: built && !(built & 512),
    };
    jobs.forEach((key, i) => (flags[key] = built & (1 << i)));
    if (built & 128) flags.patch = false;
    for (let i = 0; i < 4; i++) flags["grain" + i] = i < grain;
    for (const [m, key] of layers) {
      m.visible = !!flags[key];
      m.count = m.instanceMatrix.count;
      m.position.y = 0;
    }
    for (const [f, bit] of lights) f.lit = !!(built & bit);
  }
  refresh.begin = (h, i) => {
    refresh({ ...h, built: h.built & ~(1 << i) });
    const next = layers.filter(
      ([, key]) => key === jobs[i] || (i === 0 && key === "straw"),
    );
    for (const [m] of next) if (!m.boundingSphere) m.computeBoundingSphere();
    return (hit, settle) => {
      if (hit === 5) {
        refresh(h);
        return;
      }
      if (hit)
        for (const [m, key] of layers) {
          if (
            (i === 0 && key === "ruin") ||
            (i === 6 && key === "wild") ||
            (i === 9 && key === "straw")
          )
            m.visible = false;
        }
      for (const [m] of next) {
        m.visible = hit > 0;
        m.count = Math.ceil((m.instanceMatrix.count * hit) / 5);
        m.position.y = 0.085 * settle;
      }
    };
  };
  return refresh;
}
