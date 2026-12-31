import { camps, yards } from "./training";
import { towerDistance, towerX, towerZ } from "./watch";
import { addPlayerPin } from "./atlas";
import * as T from "three";
import { terrain, scatter } from "./terrain";
const { abs, min, max, hypot, round, floor, sin, cos } = Math;
export const dock = 152,
  home = 12;
const size = 156,
  depth = 168,
  x0 = 146,
  z0 = -84,
  idx = (x, z) => x - x0 + (z - z0) * size;
const sites = [
  ...camps.map(([x, z]) => [x, z, 8]),
  [towerX, towerZ, 14],
  [195, -20, 12],
  [240, 24, 11],
  [213, 45, 12],
  [192, 26, 10],
  [260, -22, 9],
  [233, -47, 10],
  [174, -14, 9],
];
const paths = [
  [249, -25, towerX, towerZ],
  [179, -14, 179, -4],
  [193, 7, 224, 19],
  [224, 19, 240, 24],
  [160, -14, 195, -14],
  [195, -14, 192, 30],
  [192, 30, 213, 45],
  [213, 45, 240, 30],
  [240, 30, 260, -16],
  [195, -14, 233, -41],
  [233, -41, 260, -16],
];
function path(x, z) {
  let best = 1e3;
  for (const [a, b, c, d] of paths) {
    const u = c - a,
      v = d - b,
      f = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
    best = min(best, hypot(x - a - u * f, z - b - v * f));
  }
  return best;
}
export function highland({ bedPair, scene, mesh, mat, fire, hearths, coasts }) {
  const group = new T.Group();
  scene.add(group);
  group.visible = false;
  const h = new Int8Array(size * depth).fill(-16),
    topColors = new Uint32Array(h.length),
    roadTiles = new Uint8Array(h.length);
  const land = (x, z) =>
    x < x0 || x >= x0 + size || z < z0 || z >= z0 + depth
      ? -8
      : h[idx(x, z)] / 2;
  const ground = (x, z) =>
    x >= 151 && x <= 174 && abs(z + 14) < 1.3 ? 0 : land(round(x), round(z));
  const solids = new Map(),
    key = (x, z) => floor(x / 5) + 100 * floor(z / 5);
  const solid = (x, z, w, d) => {
    for (
      let a = floor((x - w / 2 - 1) / 5);
      a <= floor((x + w / 2 + 1) / 5);
      a++
    )
      for (
        let b = floor((z - d / 2 - 1) / 5);
        b <= floor((z + d / 2 + 1) / 5);
        b++
      ) {
        const k = a + 100 * b;
        if (!solids.has(k)) solids.set(k, []);
        solids.get(k).push([x, z, w / 2, d / 2]);
      }
  };
  const can = (x, z, r = 0.31) =>
    ground(x, z) >= 0 &&
    !solids
      .get(key(x, z))
      ?.some(([a, b, u, v]) => abs(x - a) < u + r && abs(z - b) < v + r);
  let area = 0;
  for (let x = 147; x < 301; x++)
    for (let z = -83; z < 83; z++) {
      const i = idx(x, z),
        a = x - 224,
        r = scatter(x, z),
        track = path(x, z),
        lake = hypot((x - 219) * 0.82, z + 6) - 8;
      let edge =
        64 -
        hypot(a * 1.06, z * 0.94) +
        3 * sin(0.22 * z) +
        2 * cos(0.27 * x) +
        sin((x + z) * 0.5);
      if (x < 180 && abs(z + 14) < 7)
        edge = max(edge, min(x - 163, 7 - abs(z + 14)));
      const plain = min(
        ...sites.map(([u, v, s]) => hypot(x - u, z - v) - s),
        track - 2.2,
      );
      let y = min(
        edge * 0.69,
        max(0, plain * 0.46),
        max(0, lake) * 0.48,
        7 +
          4 * sin(a * 0.15) +
          2 * cos(z * 0.2) +
          max(0, 14 - hypot(x - 251, z + 48) * 0.6),
      );
      if (lake < 0) y = lake * 0.8;
      const radius = towerDistance(x, z);
      if (radius < 14 && edge >= 0) y = min(3, max(0, (14 - radius) * 0.48));
      if (x < 182 && abs(z + 14) < 3) y = x < 163 ? -2 : 0;
      h[i] = max(-16, floor(y * 2));
      if (h[i] >= 0) area++;
      if (h[i] === 0 && r < 0.09) coasts.push([x, z]);
      const road = track < 1.2 + r * 0.6 && x >= 163;
      roadTiles[i] = +road;
      topColors[i] = (
        road
          ? [0xb6996b, 0x99764c, 0xb69b73]
          : edge < 4
            ? [0x575e65, 0x464953, 0x697581]
            : [0x647c48, 0x607945, 0x768b50]
      )[floor(3 * r)];
    }
  terrain({
    scene: group,
    mat,
    size,
    depth,
    x0,
    z0,
    idx,
    land,
    roadTiles,
    topColors,
  });
  let batch = [];
  const box = (...b) => batch.push(b),
    wall = (x, y, z, w, h, d, c, ...rest) => {
      box(x, y, z, w, h, d, c, ...rest);
      solid(x, z, w, d);
    };
  const flush = () => {
    if (batch.length) {
      const m = mesh(batch, scene);
      group.add(m);
      batch = [];
    }
  };
  const wood = 0x693924,
    log = 0x94603a,
    dark = 0x4b3126,
    stone = 0x535d65;
  yards(box, wall, fire);
  for (let i = 0; i < 26; i++) {
    const x = 151 + i * 0.5;
    box(x, -0.06, -14, 0.48, 0.22, 2.7, i % 3 ? log : wood);
    if (i % 5 === 0)
      for (const s of [-1, 1])
        box(x, -0.6, -14 + s * 1.27, 0.21, 2.45, 0.21, dark);
  }
  for (const [x, z] of [
    [195, -20],
    [260, -22],
    [192, 26],
    [181, 23],
  ]) {
    const ruin = x < 194,
      y = ground(x, z);
    for (let i = 0; i < (ruin ? 4 : 9); i++) {
      const c = i < 2 ? stone : i % 2 ? wood : log;
      wall(x, y + 0.16 + i * 0.32, z - 3, 7, 0.32, 0.39, c);
      for (let s of [-1, 1]) {
        wall(x + s * 3.4, y + 0.16 + i * 0.32, z, 0.39, 0.32, 6, c);
        wall(x + s * 2.15, y + 0.16 + i * 0.32, z + 3, 2.65, 0.32, 0.35, c);
      }
    }
    for (let s of [-1, 1]) {
      wall(x + s * 3.4, y + 1.65, z + 3, 0.42, 3.3, 0.42, dark);
      if (ruin) continue;
      for (let j = 0; j < 8; j++) {
        box(
          x + s * (3.62 - j * 0.48),
          y + 2.98 + j * 0.29,
          z,
          0.66,
          0.39,
          7.52,
          j % 2 ? 0x475232 : 0x565b37,
        );
        for (let k of [-1, 1])
          box(
            x,
            y + 2.94 + j * 0.29,
            z + k * 3,
            max(0.6, 6.9 - j * 0.91),
            0.3,
            0.32,
            wood,
          );
      }
      wall(x + s * 2.59, y + 0.28, z, 1.13, 0.54, 4.72, log);
      box(
        x + s * 2.59,
        y + 0.6,
        z,
        1.11,
        0.14,
        4.1,
        s > 0 ? 0x914438 : 0x406477,
      );
      box(x + s * 2.59, y + 0.74, z - 1.63, 0.96, 0.18, 0.61, 0xe1c990);
    }
    if (!ruin) {
      bedPair(x, z, 2.59, 1.13, 4.72);
      for (let k = -2; k <= 2; k++)
        box(x + 0.32 * k, y + 0.16, z, 0.35, 0.28, 0.82, stone);
      fire(x, y + 0.33, z, "hearth");
      hearths.push([x, z]);
      box(x, y + 4.95, z, 0.85, 0.65, 0.83, stone);
      box(x + 0.98, y + 2.1, z + 3.32, 0.17, 0.83, 0.17, wood);
      fire(x + 0.98, y + 2.5, z + 3.32, "lamp");
    }
  }
  // A broken curtain wall and the sea-facing timber crown of the watchtower.
  for (let i = 0; i < 24; i++)
    for (let side = 0; side < 4; side++)
      for (let j = 0; j < 6; j++) {
        if (
          (side === 2 && j >= 2 && j <= 3) ||
          i > 13 + side * 3 + floor(scatter(i, j) * 4)
        )
          continue;
        const x = 240 + (side % 2 ? (side === 1 ? 3 : -3) : j - 2.5),
          z = 24 + (side % 2 ? j - 2.5 : side === 0 ? -3 : 3);
        wall(
          x,
          0.21 + i * 0.42,
          z,
          side % 2 ? 0.68 : 0.99,
          0.41,
          side % 2 ? 0.99 : 0.68,
          scatter(i, j) > 0.5 ? stone : 0x697581,
        );
      }
  box(240, 6.3, 24, 6.8, 0.33, 6.8, dark);
  box(240, 9, 24, 0.22, 6, 0.22, wood);
  box(241.1, 11, 24, 2.2, 1.3, 0.09, 0x993426, 0, 0, 1, 5.083);
  wall(245, 0.92, 27, 0.51, 1.84, 0.52, wood);
  box(245, 1.3, 26.7, 1.08, 1.08, 0.1, 0x803327);
  wall(235, 0.54, 27, 1.48, 1.08, 1.32, dark);
  fire(240, 0.24, 24, "hearth");
  for (let i = 0; i < 3; i++) {
    const x = 207 + i * 6,
      z = 45 + (i % 2) * 4;
    for (let j = 0; j < 4; j++)
      wall(
        x,
        0.25 + j * 0.47,
        z,
        4.67 - j * 0.86,
        0.48,
        3.7 - j * 0.7,
        j === 0 ? stone : 0x616839,
      );
    wall(x, 1.51, z + 1.94, 1.31, 3.02, 0.75, 0x353e48);
    for (let k of [-1, 1])
      box(x + k * 0.18, 2.12, z + 2.35, 0.1, 0.96, 0.07, 0x95d6cc, k * 0.4);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i * 2.0944) / 3;
    wall(213 + 9 * cos(a), 1.78, 45 + 9 * sin(a), 1.18, 4.8, 1.05, stone);
  }
  wall(188, 0.62, -22, 0.69, 1.24, 0.33, stone);
  box(188, 0.08, -21, 1.1, 0.16, 1.7, 0x7f834b);
  wall(201, 1, -16, 0.16, 2, 0.16, wood);
  wall(204, 1, -16, 0.16, 2, 0.16, wood);
  box(202.5, 1.96, -16, 3.4, 0.19, 0.2, log);
  for (let j = 0; j < 5; j++) {
    box(201.5 + 0.5 * j, 1.45, -16, 0.26, 0.84, 0.18, 0x95a4a8);
    box(201.5 + 0.5 * j, 1.13, -16, 0.39, 0.18, 0.2, 0x485361);
  }
  // A basalt tunnel on the north shore, open at both ends.
  for (let j = 0; j < 11; j++) {
    const z = -52 - j,
      x = 233,
      y = ground(x, z);
    for (const s of [-1, 1])
      wall(x + s * 2.6, y + 1, z, 1.85, 6, 1.08, 0x353e48);
    box(x, y + 3.45, z, 6.8, 1.35 + scatter(x, z), 1.04, stone);
  }
  // Spring above the inland pool.
  for (let j = -5; j <= 5; j++)
    wall(219 + j, 2, -14, 1.1, 9 - abs(j) * 0.65, 2.1, stone);
  // Dark ledges, exposed stone and foam break up the lip of the falls.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const x = 219 + s * (2 + i * 0.47),
        z = -13 + scatter(i, s) * 1.6,
        H = 7 - i * 0.39 + scatter(i + 3, s);
      wall(
        x,
        H * 0.5 - 1.55,
        z,
        1.34,
        H + 1.4,
        1.55,
        i % 3 ? 0x353e48 : 0x505b68,
      );
      box(x, H - 0.82, z, 1.4, 0.22, 1.62, 0x516037);
    }
    for (let i = 0; i < 12; i++)
      box(
        219 + s * scatter(i, s) * 2,
        -1.2,
        -12 + scatter(i, 8) * 0.68,
        0.6,
        0.34,
        0.55,
        0xbadfe1,
      );
  }
  // Hand-hewn markers, blue yarn, iron hoops, a broken shield and herb beds.
  for (const [x, z] of [
    [164, -16],
    [174, -12],
    [191, -12],
    [232, 28],
    [212, 41],
  ]) {
    wall(x, 1, z, 0.25, 2, 0.25, dark);
    box(x, 1.88, z, 0.37, 0.19, 0.37, log);
    box(x, 1.55, z, 0.32, 0.13, 0.32, 0x16889b);
    box(x + 0.15, 1.3, z, 0.09, 0.5, 0.09, 0x1f759a, 0.2);
  }
  for (const [x, z] of [
    [193, -16],
    [198, -16],
    [242, 28],
    [259, -18],
    [191, 29],
  ]) {
    wall(x, 0.48, z, 0.74, 0.96, 0.74, wood);
    for (const y of [0.15, 0.77]) box(x, y, z, 0.8, 0.1, 0.8, 0x485160);
  }
  for (let i = 0; i < 6; i++) {
    const x = 186 + i * 0.47;
    box(x, 0.08, -17, 0.45, 0.16, 1.38, 0x563322);
    for (let j = 0; j < 4; j++) {
      box(x, 0.33, -17.5 + j * 0.3, 0.1, 0.48, 0.14, 0x68864a, 0.32, 0, 1, 1);
      box(
        x + 0.08,
        0.56,
        -17.5 + j * 0.3,
        0.14,
        0.16,
        0.14,
        i % 2 ? 0xc9a9db : 0xe9ca65,
      );
    }
  }
  for (let i = -2; i <= 2; i++)
    box(
      238 + i * 0.21,
      2.1,
      27.38,
      0.2,
      1.41 - 0.22 * abs(i),
      0.12,
      i < 0 ? 0x952b23 : log,
    );
  box(238, 2.1, 27.47, 0.31, 0.31, 0.2, 0x65717a);
  for (let i = 0; i < 12; i++) {
    const x = 169 + i * 1.65,
      z = -17.7 + sin(i) * 0.44;
    if (ground(x, z) === 0) box(x, 0.62, z, 0.18, 1.24, 0.18, wood);
  }
  const spray = new T.Group();
  group.add(spray);
  for (let j = -2; j <= 2; j++)
    box(
      219 + j * 0.56,
      2.46,
      -12.77,
      0.58,
      8.02 - abs(j) * 0.62,
      0.55,
      j % 2 ? 0x72abbc : 0x95cfdb,
    );
  flush();
  batch = Array.from({ length: 42 }, (_, j) => [
    218 + scatter(j, 1) * 2.3,
    scatter(j, 3) * 7,
    -12.28,
    0.12,
    0.45,
    0.16,
    0xd5faff,
  ]);
  const drops = mesh(batch, spray, false);
  batch = [];
  for (let x = 155; x <= 287; x++)
    for (let z = -67; z <= 66; z++) {
      const y = ground(x, z),
        r = scatter(x, z, 201);
      if (
        y < 0 ||
        y > 1 ||
        path(x, z) < 1.6 ||
        camps.some(([u, v]) => hypot(x - u, z - v) < 5.6) ||
        !can(x, z, 0.19) ||
        r > 0.23 ||
        (abs(z + 14) < 1.8 && x < 174)
      )
        continue;
      const w = 0.12 + 0.32 * scatter(z, x, 23);
      if (r < 0.13) {
        box(x, y + w * 0.5, z, 0.1, w, 0.13, 0x64813f, 0.23, 0, 1, 1);
        box(
          x + 0.17,
          y + w * 0.35,
          z,
          0.09,
          w * 0.75,
          0.11,
          0x95aa55,
          -0.31,
          0,
          1,
          1,
        );
        if (r < 0.041)
          box(
            x - 0.04,
            y + w,
            z,
            0.16,
            0.12,
            0.12,
            r < 0.02 ? 0xffdd86 : 0xb484c6,
            0,
            0,
            1,
            1,
          );
      } else if (y === 0) box(x, y + 0.055, z, w, 0.13, w * 0.69, 0x777b7a);
    }
  flush();
  const trees = [];
  for (let a = 150; a < 295; a += 24)
    for (let b = -77; b < 78; b += 24) {
      for (let x = a; x < a + 24; x++)
        for (let z = b; z < b + 24; z++) {
          const y = ground(x, z),
            r = scatter(z, x, 71);
          if (
            (abs(z - 1) < 3 && x < 183) ||
            y < 0 ||
            path(x, z) < 2 ||
            sites.some(([u, v, s]) => hypot(x - u, z - v) < s) ||
            (abs(x - 233) < 5 && z < -42) ||
            (abs(x - 219) < 7 && abs(z + 14) < 5)
          )
            continue;
          if (r < 0.047 + 0.024 * cos(x * 0.27) && can(x, z, 1.25)) {
            trees.push([x, z]);
            const H = 4 + scatter(x, z, 11) * 6;
            wall(x, y + H * 0.31, z, 0.5, H * 0.65, 0.5, dark);
            for (let i = 0; i < 4; i++) {
              const w = H * (0.43 - 0.094 * i) * (0.91 + scatter(x, z, 47) * 0.25);
              box(
                x + w * 0.071 * cos(z + i * 2),
                y + H * (0.45 + 0.169 * i),
                z + w * 0.075 * sin(x + i * 2),
                w,
                H * 0.23,
                w * (0.89 + 0.16 * scatter(x, z, 15)),
                [0x244f47, 0x2d6250, 0x407451, 0x618441][i],
                0,
                0,
                0.93 + 0.14 * scatter(x, z, 20),
                3,
              );
            }
          } else if (r > 0.68) {
            const w = 0.1 + 0.32 * scatter(x, z, 19);
            box(
              x,
              y + w * 0.43,
              z,
              w * 0.55,
              w,
              w * 0.54,
              r > 0.95 ? 0x926d9d : 0x889553,
              0.15,
              0,
              1,
              1,
            );
            if (r > 0.97) box(x + 0.23, y + 0.1, z, 0.46, 0.31, 0.38, stone);
          }
        }
      flush();
    }
  // Bake walkable edges once. Flood fills below only read typed arrays.
  const cache = new Map(),
    links = new Uint8Array(h.length),
    queue = new Int32Array(h.length),
    offsets = [1, -1, size, -size];
  for (let k = 0; k < h.length; k++) {
    const x = (k % size) + x0,
      z = floor(k / size) + z0;
    if (!can(x, z, 0.36) || towerDistance(x, z) < 6.35) continue;
    for (let i = 0; i < 4; i++) {
      const n = k + offsets[i],
        u = (n % size) + x0,
        v = floor(n / size) + z0;
      if (
        towerDistance(u, v) >= 6.35 &&
        can(u, v, 0.36) &&
        abs(ground(x, z) - ground(u, v)) <= 0.5
      )
        links[k] |= 1 << i;
    }
  }

  function route(a, x, z) {
    // Reuse a reverse flood for every pursuer of a given target.
    const id = idx(round(x), round(z));
    let flow = cache.get(id);
    if (!flow) {
      if (cache.size > 8) cache.clear();
      flow = new Int32Array(h.length).fill(-1);
      cache.set(id, flow);
      let end = 1;
      queue[0] = id;
      flow[id] = id;
      for (let j = 0; j < end; j++) {
        const k = queue[j];
        for (let i = 0; i < 4; i++)
          if (links[k] & (1 << i)) {
            const n = k + offsets[i];
            if (flow[n] === -1) {
              flow[n] = k;
              queue[end++] = n;
            }
          }
      }
    }
    const k = flow[idx(round(a.x), round(a.z))];
    return k >= 0 && k !== id
      ? [(k % size) + x0, floor(k / size) + z0]
      : [x, z];
  }
  function map(panel, player) {
    panel.innerHTML =
      '<h1>Skarvik</h1><div class="skarvikMap"><canvas width="468" height="504" style="position:static;display:block;width:100%;height:auto"></canvas></div><p>North at top · 156 × 168 m</p>';
    const c = panel.querySelector("canvas").getContext("2d");
    c.fillStyle = "#173745";
    c.fillRect(0, 0, 468, 504);
    const at = (x, z) => [(x - x0) * 3, (z - z0) * 3];
    for (let i = 0; i < h.length; i++)
      if (h[i] >= 0) {
        c.fillStyle = roadTiles[i]
          ? "#dcc18b"
          : "hsl(" + (95 + h[i] * 3) + " 22% " + (32 + h[i] * 1.75) + "%)";
        c.fillRect((i % size) * 3, floor(i / size) * 3, 3, 3);
      }
    c.fillStyle = "#21463d";
    for (const [x, z] of trees) c.fillRect(...at(x, z), 4, 4);
    c.strokeStyle = "#b0dbcf";
    c.lineWidth = 1;
    for (let i = 0; i < h.length; i++)
      if (h[i] >= 0) {
        const x = (i % size) * 3,
          y = floor(i / size) * 3;
        if (
          h[i - 1] < 0 ||
          h[i + 1] < 0 ||
          h[i - size] < 0 ||
          h[i + size] < 0
        ) {
          c.fillStyle = "#bfa87a";
          c.fillRect(x, y, 3, 3);
        } else if (
          h[i] > 3 &&
          (floor(h[i] / 4) > floor(h[i - 1] / 4) ||
            floor(h[i] / 4) > floor(h[i - size] / 4))
        ) {
          c.fillStyle = "#122e2844";
          c.fillRect(x, y, 3, 3);
        }
      }
    c.fillStyle = "#c29058";
    c.fillRect(...at(151, -15), 42, 6);
    c.fillStyle = "#f0d78f";
    c.font = "20px Cinzel";
    c.fillText("N", 425, 44);
    c.font = "16px Barlow";
    c.fillText("20 m", 375, 480);
    c.fillRect(371, 486, 60, 2);
    // Tint the five fenced clearings without adding objectives to the map.
    for (const [x, z] of camps) {
      const [u, v] = at(x, z);
      c.fillStyle = "#7c352fa8";
      c.fillRect(u - 14, v - 10, 28, 20);
      c.strokeStyle = "#cc9967";
      c.strokeRect(u - 14, v - 10, 28, 20);
    }
    c.font = "bold 20px Barlow";
    c.textAlign = "center";
    c.lineWidth = 4;
    c.strokeStyle = "#172724";
    c.fillStyle = "#fff1c8";
    for (const [x, z, s] of [
      [166, -17, "Pier"],
      [towerX, towerZ, "High Keep"],
      ...camps.map(([x, z, name], i) => [
        x + (i === 4 ? -6 : 0),
        z + (i === 3 ? -2 : i === 4 ? -1 : 2),
        name,
      ]),
      [195, -20, "Croft"],
      [242, 27, "Watchtower"],
      [213, 45, "Barrows"],
      [192, 26, "Ruins"],
      [264, -19, "Hall"],
      [230, -50, "Sea cave"],
    ]) {
      c.fillStyle = camps.some(([, , name]) => name === s)
        ? "#ffcd89"
        : "#fff1c8";
      c.strokeText(s, ...at(x, z));
      c.fillText(s, ...at(x, z));
    }
    const pin = addPlayerPin(panel.querySelector(".skarvikMap"));
    pin.style.left = ((player.x - x0) / size) * 100 + "%";
    pin.style.top = ((player.z - z0) / depth) * 100 + "%";
  }
  return {
    group,
    ground,
    can,
    map,
    area,
    route,
    stream(t) {
      drops.position.y = -((t * 4) % 1.2);
    },
  };
}
