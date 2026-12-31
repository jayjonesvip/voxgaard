import { scatter, moisture, turf, sand, earth } from "./terrain.js";
import { inDeepwood } from "./wilds.mjs";
import { firShades, oldPine } from "./deepwood.js";
const { sin, cos, PI, max, min, abs, floor, round } = Math;
const conifers = [
  [0x204742, 0x205745, 0x2e694e, 0x437c55, 0x5b9059, 0x86a657],
  [0x183d41, 0x21534e, 0x2b685e, 0x398172, 0x539477, 0x78ab83],
  [0x2d4834, 0x3b613d, 0x487846, 0x628e46, 0x7ba04b, 0x9cb357],
];
const crowns = [
  [0x5b7b38, 0x729542, 0x95af4f, 0xafbc58],
  [0xa56727, 0xbb852e, 0xd0a13d, 0xe0b754],
  [0x42693d, 0x5b844a, 0x75a551, 0x92b75c],
];
export function trees({ ground, solid, box, rand, hallFloors = [] }) {
  const grove = [];
  // Prune only the boughs crossing into a roof, leaving room for wind.
  // Preserve trunks, pathing and the original forest random sequence.
  function leaf(x, y, z, w, h, d, c) {
    for (const [u, v] of hallFloors) {
      const dx = abs(x - u) - 2.8,
        dz = abs(z - v) - 4.23;
      if (dx >= w / 2 || dz >= d / 2 || y - h / 2 > ground(u, v) + 5.16)
        continue;
      if (dx - w / 2 > dz - d / 2) {
        const cut = w / 2 - dx;
        x += (Math.sign(x - u) * cut) / 2;
        w -= cut;
      } else {
        const cut = d / 2 - dz;
        z += (Math.sign(z - v) * cut) / 2;
        d -= cut;
      }
      if (w < 0.14 || d < 0.14) return;
    }
    box(x, y, z, w, h, d, c, 0, 0, 1, 3);
  }
  function tree(x, z, h, birch = false) {
    // Each old tree used one random number per crown layer. Retain the
    // sequence so changing the foliage cannot move trees or patrols.
    const y = ground(x, z),
      seed = rand(),
      variety = rand();
    for (let k = 2; k < (birch ? 5 : 7); k++) rand();
    if (x>0 && x<10 && z>7.5 && z<18.8) return;
    const cold = y >= 11.5;
    const deep = !birch && inDeepwood(x, z);
    const broken = deep && h < 6.7 && seed > 0.51 && seed < 0.78;
    if (deep && !broken) h = h * 1.16 + 1.05;
    const colors = deep ? firShades : birch
      ? crowns[seed < 0.29 ? 1 : seed < 0.7 ? 0 : 2]
      : conifers[cold || z < -47 ? 1 : seed < 0.42 ? 0 : seed < 0.67 ? 1 : 2];
    const trunk = birch ? 0.4 : 0.52;
    solid(x, z, trunk, trunk);
    const width = deep ? 0.62 + 0.15 * variety : birch ? 0.38 : 0.43;
    const bole = broken ? 1.15 + variety * 0.82 : h * 0.72;
    box(
      x,
      y + bole * 0.5,
      z,
      width,
      bole,
      width,
      birch ? 0xd9d1ba : seed > 0.51 ? 0x593725 : 0x4b3126,
    );
    if (deep) oldPine(box, x, y, z, bole, width, seed, broken);
    if (broken) {
      grove.push({ x, y, z, h: bole, height: bole, seed, birch, cold, broken, color: colors[2] });
      return;
    }
    const tilt = (seed - 0.5) * 0.72;
    let height;
    if (birch) {
      height = h * 0.58;
      for (let j = 0; j < 4; j++)
        box(
          x,
          y + 0.42 + j * h * 0.178,
          z,
          0.395,
          0.1 + seed * 0.051,
          0.394,
          0x52453d,
        );
      for (let j = 0; j < 7; j++) {
        const a = j * 2.42 + seed * PI,
          r = j > 4 ? 0.37 : 0.72,
          w = 1.82 - j * 0.093 + variety * 0.41;
        leaf(
          x + cos(a) * r + tilt,
          y + height + h * 0.061 * j,
          z + sin(a) * r,
          w,
          1.24,
          w * 0.89,
          colors[floor(j * 0.56)],
        );
      }
      leaf(x + tilt, y + h * 0.976, z, 1.41, 0.74, 1.25, colors[3]);
    } else {
      // Overlapping broad and narrow boughs, with shorter leeward tips.
      const broad = (deep ? 0.39 : 0.354) + variety * 0.147;
      const layered = !deep && variety > .28;
      height = deep ? max(3.46, h * 0.33) : max(2.51, h * (0.32 + seed * 0.095));
      const step = (h - height) / 5.25;
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4 + variety * 6.28,
          w = h * broad * (1 - i * 0.16) * (1 + 0.066 * sin(a)) * (layered && i%2 ? .68 : 1);
        const v = y + height + step * i,
          c = colors[i],
          u = x + (tilt * i) / 5;
        const thick = max(0.46,step*(layered ? 1.02 : 1.14));
        leaf(u, v, z, w, thick, w * 0.615, c);
        leaf(
          u,
          v + thick * 0.079,
          z,
          w * 0.61,
          thick * 1.065,
          w,
          colors[min(5, i + (i % 2))],
        );
        if (i < 4 && (!layered || i%2===0)) {
          const dx = cos(a) * w * 0.445,
            dz = sin(a) * w * 0.445;
          if(layered)leaf(u-dx,v-.15*thick,z-dz,w*.33,thick*.66,w*.32,colors[i+1]);
          leaf(
            u + dx,
            v - thick * 0.21,
            z + dz,
            w * 0.36,
            thick * 0.82,
            w * 0.36,
            c,
          );
        }
        if (cold && (i === 1 || i === 3 || i === 5)) {
          leaf(u, v + thick * 0.535, z, w * 0.96, 0.158, w * 0.59, 0xe4eef0);
          leaf(u, v + thick * 0.626, z, w * 0.59, 0.16, w * 0.99, 0xc9dbe5);
        }
      }
    }
    grove.push({ x, y, z, h, height, seed, birch, cold, color: colors[2] });
    if (!cold && height > 3.35 && variety > 0.69 && z > -45) {
      // Lichen and pendant vines. The upper end stays caught in a branch.
      for (let i = 0; i < 3; i++) {
        const u = x - 0.52 + 0.31 * i,
          v = z + 0.57;
        const len = 0.51 + 0.25 * sin(seed * 32 + i) + 0.16 * i;
        box(
          u,
          y + height - len * 0.5,
          v,
          0.065,
          len + 0.3,
          0.072,
          0x4f7338,
          0,
          0,
          1,
          4,
        );
        for (let j = 0; j < 3; j++)
          box(
            u + 0.055 * (j % 2 ? 1 : -1),
            y + height - (len * (j + 1)) / 3,
            v,
            0.108,
            0.171,
            0.115,
            0x799442,
            0,
            0,
            1,
            4.5 + j * 0.15,
          );
      }
    }
  }
  return { grove, tree };
}

export function groundCover({
  box,
  land,
  can,
  idx,
  styles,
  grove,
  hallFloors,
  towns,
  x0,
  z0,
  size,
  depth,
}) {
  const flower = [0xecaa32,0xffb557,0xfff0cd,0xcb513d,0x786cb0,0xb4a2d4];
  const sward = [0x62914a,0x487953,0x85a749,0xb1b95f,0x92b354];
  const rocks = [0x75777a, 0x858880, 0x77766d, 0x928979];
  const wild = (x, z) =>
    styles[idx(round(x), round(z))] === turf && can(x, z, 0.14);
  const spare = (x, z) =>
    !hallFloors.some(([a, b]) => abs(x - a) < 3.6 && abs(z - b) < 4.88) &&
    !(x > 4 && abs(z + 14) < 1.55);
  function blade(x, y, z, h, color, tilt = 0) {
    box(x, y + h * 0.44, z, 0.075, h, 0.057, color, tilt, tilt*1.7, 1, 1);
  }
  function floret(x, y, z, h, c) {
    blade(x, y, z, h, 0x52743a);
    box(x,y+h,z,.18,.086,.105,c,0,0,1,2);
    box(x,y+h+.013,z,.096,.084,.186,c,0,0,1,2);
    box(x, y + h + 0.051, z, 0.075, 0.056, 0.075, 0xf4c450, 0, 0, 1, 2);
  }
  function mushroom(x, y, z, h, c) {
    box(x, y + h / 2, z, 0.067, h, 0.069, 0xead1a3);
    box(x, y + h, z, h * 1.04, 0.065, h * 1.04, c);
    box(x, y + h + 0.051, z, h * 0.74, 0.052, h * 0.74, c);
    box(x + h * 0.16, y + h + 0.079, z, 0.034, 0.012, 0.04, 0xffebc3);
  }
  for (let x = x0 + 1; x < x0 + size - 1; x++)
    for (let z = z0 + 1; z < z0 + depth - 1; z++) {
      const style = styles[idx(x, z)];
      if (style !== turf && style !== sand && style !== earth) continue;
      const y = land(x, z);
      if (y < -1 || y > 10.7) continue;
      const seed = scatter(x, z, 51);
      const patch = scatter(floor(x / 4), floor(z / 4), 81);
      const shore = style === sand;
      if (
        seed > (shore ? 0.34 : 0.055 + patch * patch * 0.407) ||
        !spare(x, z) ||
        (!shore && !can(x, z, 0.24))
      )
        continue;
      const n = scatter(x, z, 134),
        m = scatter(x, z, 136);
      const wet = moisture(x, z, y);
      const yard = towns.some(([a, b]) => abs(x - a) < 12 && abs(z - b) < 13);
      if (shore) {
        if (y < 0 && n > 0.5) continue;
        for (let i = 0; i < 4; i++) {
          let h = 0.29 + scatter(x, z, i + 231) * 0.59;
          if (m < 0.68 && x < 6 && wet > 0.23) {
            blade(
              x + 0.137 * i - 0.21,
              y,
              z + 0.16 * sin(i * 12),
              h,
              i % 2 ? 0x62793d : 0xa1a15a,
              (i - 1) * 0.124,
            );
            if (i === 1)
              box(
                x - 0.072,
                y + h,
                z - 0.08,
                0.087,
                0.224,
                0.087,
                0x734d2b,
                0,
                0,
                1,
                2,
              );
          } else {
            const s = 0.064 + h * 0.175;
            box(
              x + 0.22 * i - 0.3,
              y + 0.12 * s,
              z + sin(i * 2) * 0.27,
              s,
              s * 0.45,
              s * 0.72,
              rocks[i],
              0,
              0.6 * i,
            );
          }
        }
      } else if (n < 0.47) {
        const tall = !yard && wet > 0.23 && patch > 0.6;
        const species = flower[floor(patch * 35) % flower.length];
        for (let i = 0; i < 5; i++) {
          const a = i * 2.4 + m * 2,
            r = 0.088 + i * 0.075;
          const h =
            (tall ? 0.34 : 0.19) +
            scatter(x, z, i + 27) * (tall ? 0.32 : 0.196);
          const u = x + sin(a) * r,
            v = z + cos(a) * r;
          if (inDeepwood(x,z)) blade(u, y, v, h * 0.82, i % 2 ? 0x536339 : 0x787442, sin(a) * 0.53);
          else if (i < 3 && n < 0.20) floret(u, y, v, h + 0.08, species);
          else blade(u, y, v, h, sward[i], sin(a) * 0.38);
        }
      } else if (n < 0.63 && !yard) {
        for (let i = 0; i < 4; i++) {
          const u = x + .258 * cos(i*2+m*6),
            v = z + 0.232 * sin(i * 2.4+m*6),
            s = 0.385 - 0.071 * i;
          box(u, y + 0.24 * s, v, s, 0.56 * s, s * 0.95, rocks[i]);
          if (wet > 0.25 && i < 2)
            box(u, y + 0.56 * s, v, 0.97 * s, 0.047, 0.95 * s, 0x678447);
        }
      } else if (n < 0.756 && !yard) {
        for (let i = 0; i < 5; i++) {
          const s = 0.41 - 0.044 * i;
          box(
            x + 0.218 * cos(i * 2),
            y + 0.285 - 0.04 * i,
            z + 0.177 * sin(i * 2),
            s,
            s * 0.98,
            s * 0.91,
            [0x729543, 0x54834b, 0x336548, 0x628848, 0x8fae59][i],
            0,
            0,
            1,
            3,
          );
        }
      } else if (n < 0.826 && !yard) {
        box(x, y + 0.048, z, 0.73, 0.096, 0.102, 0x65442e, 0, m * 0.59);
        box(
          x + 0.19,
          y + 0.073,
          z + 0.106,
          0.39,
          0.066,
          0.071,
          0x745039,
          0,
          -0.92,
        );
      } else {
        for (let i = 0; i < 3; i++) {
          const u = x + 0.26 * (i - 1),
            v = z + 0.235 * sin(m * 15 + i);
          box(
            u,
            y + 0.007,
            v,
            0.262 - i * 0.043,
            0.019,
            0.14,
            wet < 0.17 ? 0x90724f : 0x708040,
            0,
            m * 3,
          );
        }
      }
    }
  for (const { x, y, z, seed, birch, cold } of grove) {
    if (cold || !spare(x, z)) continue;
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094 + seed * 6.28;
      const u = x + 0.56 * cos(a),
        v = z + 0.56 * sin(a);
      if (land(round(u), round(v)) !== y || !wild(u, v)) continue;
      if (k === 0 || seed < 0.56)
        box(
          x + 0.32 * cos(a),
          y + 0.066,
          z + 0.32 * sin(a),
          0.65,
          0.136,
          0.154,
          birch ? 0x836145 : 0x644128,
          0.04,
          -a,
        );
      if (seed < 0.28 && k === 2) {
        mushroom(u, y, v, 0.171, 0xad4c25);
        mushroom(u + 0.122, y, v + 0.123, 0.114, 0xcf7342);
      } else if (k === 1)
        for (let j = 0; j < 4; j++)
          box(
            u + 0.235 * sin(j * 5),
            y + 0.019,
            v + 0.16 * cos(j),
            0.147,
            0.028,
            0.093,
            j % 2 ? 0xb98a3e : 0x896836,
            0,
            a + j,
          );
    }
  }
}

// Stepped offshore islands occupy open water beyond the playable coast.
// All silhouettes share the existing distant terrain batch.
export function skerries(box) {
  function fir(x, y, z, h) {
    box(x, y + h * 0.21, z, 0.34, h * 0.52, 0.34, 0x39434a);
    for (let j = 0; j < 3; j++) {
      const w = h * (0.44 - 0.126 * j);
      box(
        x,
        y + h * (0.38 + j * 0.222),
        z,
        w,
        0.354 * h,
        w,
        0x274b50 + j * 0x040504,
      );
    }
  }
  for (const [u, v, rise, rx, rz] of [
    [46, -37, 6, 10, 9],
    [34, 9, 3, 6, 5],
    [42, 14, 5, 8, 8],
    [26, -47, 2, 6, 4],
    [-139, 36, 6, 9, 12],
    [-19, 86, 4, 10, 5],
    [95, -107, 13, 12, 22],
    [-55, -108, 11, 8, 17],
  ]) {
    for (let i = -rx; i <= rx; i += 2)
      for (let j = -rz; j <= rz; j += 2) {
        const x = u + i,
          z = v + j,
          n = scatter(x, z, 808);
        const h =
          floor((rise * (1 - (i / rx) ** 2 - (j / rz) ** 2) + n * 1.9) * 2) *
          0.5;
        if (h < -0.7) continue;
        box(x, h * 0.5 - 1.65, z, 2, h + 3.3, 2, 0x4b6471);
        if (h < 1) continue;
        box(x, h + 0.12, z, 2, 0.24, 2, 0x577751);
        if (
          scatter(x, z, 153) < 0.24 &&
          !(u === 46 && abs(i) < 5 && abs(j) < 5)
        )
          fir(x, h + 0.23, z, 2.38 + 3.74 * n);
      }
  }
  // A watch platform above the firs on the north headland.
  const u = 46,
    v = -37;
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      box(u + i * 1.13, 10, v + j * 1.13, 0.38, 10, 0.38, 0x563322);
      box(u + i * 1.13, 10, v, 0.24, 4.1, 0.32, 0x563322, 0, 0, 1, 0, j * 0.66);
    }
  box(u, 12.75, v, 3.6, 0.43, 3.6, 0x804825);
  for (let i = 0; i < 4; i++)
    box(u, 15 + i * 0.57, v, 4.15 - 0.99 * i, 0.62, 4.15 - 0.99 * i, 0x633f38);
  box(u, 18, v, 0.17, 3.4, 0.17, 0x563322);
  box(u, 19.1, v + 1.27, 0.16, 1.1, 2.54, 0x982e26, 0, 0, 1, 5.2);
}

// Mundane traces of work. Keep props against walls and off the paths.
export function crafts(box, ground, towns, hang) {
  for (const [a, b] of towns) {
    const y = ground(a - 3, b - 9);
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 6 - row; i++) {
        const x = a - 3.18,
          z = b - 10.05 + i * 0.235 + row * 0.116,
          h = y + 0.113 + row * 0.212;
        const cut = x + 0.205 + scatter(i, row) * 0.068;
        box(
          x,
          h,
          z,
          (cut - x) * 2,
          0.216,
          0.232,
          (row + i) % 2 ? 0x64361e : 0x93532d,
        );
        box(cut, h, z, 0.017, 0.17, 0.181, 0xd49b62);
        box(cut + 0.012, h, z, 0.012, 0.072, 0.095, 0xb67a47);
      }
  }
  // Salt fish hung by the tails at Raven's Rest.
  const x = 4.86,
    z = -10.08,
    y = ground(x, z);
  for (const j of [-1, 1]) {
    box(x, y + 0.886, z + j * 1.04, 0.136, 1.89, 0.152, 0x743d20);
    for (let k = 0; k < 3; k++)
      box(x, y + 1.61 + k * 0.058, z + j * 1.04, 0.215, 0.042, 0.19, 0xb99d63);
  }
  box(x, y + 1.712, z, 0.194, 0.11, 2.55, 0x93532d);
  for (let i = 0; i < 6; i++) {
    const v = z + (i - 2.5) * 0.323,
      f = y + 1.48 - scatter(i, 39) * 0.186;
    const c = [0x738787, 0x567a80, 0x81928d][i % 3];
    box(x, (f + y + 1.77) / 2, v, 0.026, y + 1.77 - f, 0.026, 0xd2b177);
    hang(x, v, f - 0.26, [
      [x, f, v, 0.099, 0.094, 0.186, c],
      [x, f - 0.089, v, 0.082, 0.145, 0.077, c],
      [x, f - 0.265, v, 0.106, 0.331, 0.177, c],
      [x, f - 0.262, v + 0.056, 0.119, 0.274, 0.105, 0xd6cfaa],
      [x, f - 0.453, v, 0.109, 0.131, 0.126, 0xa8afa3],
      [x - 0.051, f - 0.44, v, 0.033, 0.034, 0.036, 0x25232c],
      [x + 0.051, f - 0.44, v, 0.033, 0.034, 0.036, 0x25232c],
    ]);
  }
  // Cork floats along the outer face of the fishing pier.
  for (let i = 0; i < 9; i++) {
    const u = 5.31 + i * 0.27,
      h = -0.088 - 0.32 * sin((i * PI) / 8);
    box(
      u,
      h,
      -12.777,
      0.29,
      0.046,
      0.057,
      0xb49a69,
      -0.425 * cos((i * PI) / 8),
    );
    if (i % 2)
      box(u, h, -12.777, 0.17, 0.21, 0.164, i === 3 ? 0x903125 : 0xdaa65a);
  }
}
