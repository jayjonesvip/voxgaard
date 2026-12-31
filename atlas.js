import { southHomes, landmarks, forgeX, forgeZ, inDeepwood, deepwoodName } from "./wilds.mjs";
import { towns, camps, halls } from "./layout.mjs";
import { ashwick } from "./cut-rope";
import { midZ, span } from "./fjord";

// Horizontal cells are one metre square. Read the land under the bridge
// and pier separately from the surfaces the player can stand on.
const west = -190,
  north = -155,
  width = 262,
  height = 308;
export function survey({ land, size, depth, x0, z0 }) {
  let count = 0,
    top = 0,
    xmin = Infinity,
    xmax = -Infinity,
    zmin = Infinity,
    zmax = -Infinity;
  for (let z = z0; z < z0 + depth; z++)
    for (let x = x0; x < x0 + size; x++) {
      const y = land(x, z);
      if (y < 0) continue;
      count++;
      top = Math.max(top, y);
      xmin = Math.min(x, xmin);
      xmax = Math.max(x, xmax);
      zmin = Math.min(z, zmin);
      zmax = Math.max(z, zmax);
    }
  return { count, top, across: xmax - xmin + 1, along: zmax - zmin + 1 };
}
const ink = "#102c34",
  foam = "#f8edce",
  gold = "#e8bd75",
  clay = "#a64c36";
const ramp = [
  [0, 132, 162, 105],
  [2, 93, 139, 96],
  [5, 62, 113, 89],
  [7.5, 160, 154, 95],
  [10, 177, 135, 84],
  [14, 150, 115, 94],
  [17, 175, 168, 145],
  [20, 211, 218, 203],
  [22, 254, 248, 228],
];
function tint(h) {
  const i = Math.max(
      1,
      ramp.findIndex((r) => r[0] >= h),
    ),
    a = ramp[i - 1],
    b = ramp[i],
    f = (h - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f);
}
const palette = Array.from({ length: 221 }, (_, i) => tint(i / 10));
const { floor, round, min, max, abs, cos, sin, PI } = Math;
function hatch(x, y) {
  let n = Math.imul(x, 49842113) ^ Math.imul(y, 12028103);
  n = Math.imul(n ^ (n >>> 13), 1786714973);
  return ((n ^ (n >>> 15)) & 255) / 255;
}
function shoreRelief(g, ppm, land) {
  const w = width + 4,
    h = height + 4,
    field = new Float32Array(w * h),
    water = new Float32Array(w * h);
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      const y = land(x + west - 2, z + north - 2);
      field[x + z * w] = y;
      water[x + z * w] = y >= 0 ? 0 : 90;
    }
  // Use distance from the coast to engrave wave bands at matching intervals.
  for (const step of [1, -1])
    for (let j = 0; j < field.length; j++) {
      const i = step === 1 ? j : field.length - 1 - j;
      water[i] = min(
        water[i],
        (water[i - step] ?? 90) + 1,
        (water[i - step * w] ?? 90) + 1,
        (water[i - step * (w + 1)] ?? 90) + 1.414,
        (water[i - step * (w - 1)] ?? 90) + 1.414,
      );
    }
  const smooth = new Float32Array(field.length),
    light = new Float32Array(field.length);
  for (let z = 1; z < h - 1; z++)
    for (let x = 1; x < w - 1; x++) {
      const i = z * w + x,
        y = max(field[i], 0);
      let sum = 0;
      for (let v = -1; v <= 1; v++)
        for (let u = -1; u <= 1; u++) {
          const f = field[i + u + w * v];
          sum += (f < 0 ? y : f) * (u === 0 ? 2 : 1) * (v === 0 ? 2 : 1);
        }
      smooth[i] = sum / 16;
      const dx = max(0, field[i + 1]) - max(0, field[i - 1]),
        dz = max(0, field[i + w]) - max(0, field[i - w]);
      light[i] = 1 + (0.38 * (dx + dz)) / Math.sqrt(4 + dx * dx + dz * dz);
    }
  const px = width * ppm,
    py = height * ppm,
    im = g.createImageData(px, py);
  let k = 0;
  for (let y = 0; y < py; y++) {
    const z = y / ppm + 2,
      iz = floor(z),
      v = z - iz;
    for (let x = 0; x < px; x++) {
      const a = x / ppm + 2,
        ix = floor(a),
        u = a - ix,
        i = ix + iz * w;
      const blend = (b) =>
        (b[i] * (1 - u) + b[i + 1] * u) * (1 - v) +
        (b[i + w] * (1 - u) + b[i + w + 1] * u) * v;
      let d = blend(water),
        l = blend(light),
        r,
        b,
        c;
      const grain =
        (hatch(x, y) - 0.5) * 11 + (hatch(x >> 2, y >> 2) - 0.5) * 4;
      if (d > 0.5) {
        const edge = Math.exp(-d * 0.156),
          glint =
            abs(d - 0.5 - Math.round((d - 0.5) / 1.8) * 1.8) < 0.085 && d < 8
              ? 16
              : 0;
        r = 12 + 32 * edge + glint;
        c = 40 + 78 * edge + glint;
        b = 54 + 76 * edge + glint;
      } else {
        const f = min(220, max(0, round(blend(smooth) * 10)));
        const m = palette[f],
          shore = min(1, max(0, (d - 0.04) * 2.3));
        l *= 0.947 + 0.102 * hatch(round(a), round(z));
        r = m[0] * l * (1 - shore) + 222 * shore;
        c = m[1] * l * (1 - shore) + 197 * shore;
        b = m[2] * l * (1 - shore) + 138 * shore;
      }
      im.data[k++] = r + grain;
      im.data[k++] = c + grain;
      im.data[k++] = b + grain;
      im.data[k++] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  // Trace interpolated contours. Never draw a line from a cliff to the seabed.
  function isolate(values, hue, thickness, level, coast = false) {
    g.beginPath();
    for (let j = 2; j < height + 2; j++)
      for (let i = 2; i < width + 2; i++) {
        const k = i + j * w,
          x = i + west - 2,
          z = j + north - 2;
        if (
          !coast &&
          (water[k] || water[k + 1] || water[k + w] || water[k + w + 1])
        )
          continue;
        const a = values[k],
          b = values[k + 1],
          c = values[k + w + 1],
          d = values[k + w];
        if (min(a, b, c, d) > level || max(a, b, c, d) <= level) continue;
        const edge = (a, b) => a <= level !== b <= level;
        let start = null;
        function seg(u, v) {
          if (!start) start = [u, v];
          else {
            g.moveTo(...start);
            g.lineTo(u, v);
            start = null;
          }
        }
        if (edge(a, b)) seg(x + (level - a) / (b - a), z);
        if (edge(b, c)) seg(x + 1, z + (level - b) / (c - b));
        if (edge(c, d)) seg(x + (level - d) / (c - d), z + 1);
        if (edge(d, a)) seg(x, z + (level - a) / (d - a));
      }
    g.strokeStyle = hue;
    g.lineWidth = thickness;
    g.stroke();
  }
  isolate(water, "#b0e2cfad", 0.24, 0.5, true);
  for (let h = 2; h <= 22; h += 2)
    isolate(
      smooth,
      h % 4 ? "#26312180" : "#252515ad",
      h % 4 ? 0.135 : 0.21,
      h - 0.001,
    );
}
export function drawAtlas(data, ppm = 6, player = null, stats = survey(data)) {
  const { land, idx, roadTiles, grove } = data;
  const canvas = document.createElement("canvas");
  canvas.width = width * ppm;
  canvas.height = height * ppm;
  const g = canvas.getContext("2d");
  g.scale(ppm, ppm);
  g.translate(-west, -north);
  shoreRelief(g, ppm, land);
  function box(x, z, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, z, w, h);
  }
  function path(points, col, w = 0.24, fill = false) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    if (fill) {
      g.fillStyle = col;
      g.fill();
    } else {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.stroke();
    }
  }
  function circle(x, z, r, c, w = 0) {
    g.beginPath();
    g.arc(x, z, r, 0, 2 * PI);
    if (w) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    } else {
      g.fillStyle = c;
      g.fill();
    }
  }
  function word(
    txt,
    x,
    z,
    scale,
    c = foam,
    font = "Barlow",
    align = "center",
    halo = false,
  ) {
    g.textAlign = align;
    g.textBaseline = "middle";
    g.font = scale + "px " + font;
    if (halo) {
      g.lineJoin = "round";
      g.strokeStyle = ink;
      g.lineWidth = 1.04;
      g.strokeText(txt, x, z);
    }
    g.fillStyle = c;
    g.fillText(txt, x, z);
  }
  function rule(x, z, w) {
    path(
      [
        [x, z],
        [x + w, z],
      ],
      gold,
      0.17,
    );
  }
  function ship(x, z, s) {
    g.save();
    g.translate(x, z);
    g.scale(s, s);
    path(
      [
        [-7, 0.1],
        [-5, 1.7],
        [-1, 2.1],
        [4, 2],
        [6, 0.7],
        [7, -1.15],
        [7.7, -1.15],
        [7.7, -0.45],
        [7.24, -0.15],
      ],
      gold,
      0.5,
    );
    path(
      [
        [-7, -0.28],
        [-4, 0.46],
        [0.3, 0.75],
        [5, 0.47],
        [7, -0.64],
        [4.45, 1.7],
        [-4.18, 1.7],
      ],
      gold,
      0,
      true,
    );
    for (let i = -3; i <= 4; i++) circle(i, 0.99, 0.34, ink);
    path(
      [
        [0, 0.6],
        [0, -6.4],
        [2, -5.9],
        [0, -5.6],
      ],
      gold,
      0.32,
    );
    for (let i = -2; i <= 2; i++) {
      const a = i * 1.46 - 0.72;
      path(
        [
          [a, -5],
          [a + 1.45, -5],
          [a + 1.88, -3],
          [a + 1.51, -0.33],
          [a, -0.33],
          [a + 0.4, -3],
        ],
        i % 2 ? "#b96846" : foam,
        0,
        true,
      );
    }
    path(
      [
        [-6, 2.77],
        [5, 2.77],
      ],
      "#82b5b4",
      0.26,
    );
    path(
      [
        [-3, 3.5],
        [3, 3.5],
      ],
      "#82b5b4",
      0.21,
    );
    g.restore();
  }
  // Plot actual road cells and individual trees from this island's seed.
  for (let x = data.x0; x < data.x0 + data.size; x++)
    for (let z = data.z0; z < data.z0 + data.depth; z++) {
      if (inDeepwood(x, z)) {
        // Fade the wash near the tree line so contours remain legible.
        const interior = inDeepwood(x - 3, z) && inDeepwood(x + 3, z) &&
          inDeepwood(x, z - 3) && inDeepwood(x, z + 3);
        box(x - 0.5, z - 0.5, 1, 1, interior ? "#103e3487" : "#103e344f");
      }
      const road = roadTiles[idx(x, z)];
      if (road && land(x, z) >= 0)
        box(
          x - 0.5,
          z - 0.5,
          1.04,
          1.04,
          road === 2 ? "#f1d092af" : "#f5d49e8c",
        );
    }
  for (const tree of grove) {
    const { x, z } = tree;
    if (land(round(x), round(z)) < 0) continue;
    const deep = inDeepwood(x, z);
    const s = (0.49 + tree.h * 0.049) * (deep ? 1.45 : 1);
    if (tree.birch) {
      circle(x, z, s * 0.71, "#325533a8");
      circle(x - 0.16, z - 0.24, s * 0.45, "#abc27fa1");
    } else {
      path(
        [
          [x, z - s * 1.04],
          [x + s * 0.65, z + s * 0.48],
          [x - s * 0.65, z + s * 0.48],
        ],
        deep ? "#092920" : "#142f2db0",
        0,
        true,
      );
      path(
        [
          [x, z - s * 1.04],
          [x, z + s * 0.29],
          [x - s * 0.59, z + s * 0.4],
        ],
        deep ? "#82a56e" : "#568366cc",
        0,
        true,
      );
    }
  }
  for (const [x, z] of towns)
    for (const [u, v] of halls(x, z)) {
      box(x + u - 2.7, z + v - 4, 5.4, 8, "#382e27");
      box(x + u - 2.36, z + v - 3.7, 2.4, 7.4, "#bb6840");
      box(x + u, z + v - 3.7, 0.47, 7.4, "#ebba7a");
      box(x + u + 0.47, z + v - 3.7, 1.8, 7.4, "#8a452e");
    }
  box(5, -15, 8, 2, "#986846");
  box(3,11.5,5,6,"#372918");
  box(3.35,11.8,4.3,5.4,"#629259");
  box(5.2,11.8,.6,5.4,"#f3c36c");
  box(8,13.9,4.5,1.2,"#986846");
  word("Rope’s End",11,21,3.6,foam,"Barlow","center",true);
  for (let i = -span; i <= span; i++)
    box(-1.2, midZ + i - 0.32, 2.4, 0.77, "#f6be72");
  for (const side of [-1, 1])
    box(1.1 * side, midZ - span, 0.24, 2 * span, foam);
  for (const [x, z] of camps) {
    circle(x, z, 1.78, "#163337");
    circle(x, z, 1.44, "#f1bf78", 0.21);
    path(
      [
        [x - 0.98, z + 0.57],
        [x, z - 0.98],
        [x + 0.98, z + 0.57],
        [x, z + 0.28],
      ],
      "#ffc462",
      0,
      true,
    );
  }
  for (const [x, z] of [
    [-84, -5],
    [-96, 4],
  ]) {
    box(x - 3, z - 1.32, 6, 2.64, "#873f2f");
    box(x - 2.26, z - 0.86, 4.52, 1.7, "#3e3930");
  }
  for (const [x, z] of towns) {
    circle(x, z, 1.88, ink);
    circle(x, z, 1.52, foam);
    circle(x, z, 1.12, clay);
    circle(x, z, 0.4, foam);
  }
  const [rx, rz] = ashwick;
  circle(rx, rz, 1.95, ink);
  circle(rx, rz, 1.48, gold, 0.33);
  path(
    [
      [rx - 0.62, rz - 0.62],
      [rx + 0.62, rz + 0.62],
    ],
    gold,
    0.39,
  );
  path(
    [
      [rx + 0.62, rz - 0.62],
      [rx - 0.62, rz + 0.62],
    ],
    gold,
    0.39,
  );
  for (const [x, z] of [
    [-23, -119],
    [-97, -26],
    [-32, 0],
    [-10, 40],
    [-97, 29],
    [-15, -76],
    [-18, -51],
  ]) {
    circle(x, z, 0.61, ink);
    circle(x, z, 0.36, foam);
    word(land(x, z) + " m", x, z - 2.4, 3.21, foam, "Barlow", "center", true);
  }
  for (const [x, z] of [
    [42, -95],
    [53, -97],
  ]) {
    box(x - 3, z - 3, 6, 6, "#462b1e");
    box(x - 2.7, z - 2.7, 5.4, 5.4, "#b25f39");
    box(x - 0.28, z - 2.7, 0.56, 5.4, "#efbd73");
  }
  box(52, -89, 6.6, 2, "#986846");
  circle(46.5, -92, 1.22, gold);
  word("Ember Cove", 46, -80, 4.68, foam, "Cinzel", "center", true);
  word("Eagle’s Peak", 0.4, -135, 5.34, foam, "Cinzel", "center", true);
  word("Stone Bay", -72, -66.3, 5.4, foam, "Cinzel", "center", true);
  word("Birch Hollow", -63, 46.6, 5.3, foam, "Cinzel", "center", true);
  word("Raven’s Rest", 1.6, -26, 5.37, foam, "Cinzel", "center", true);
  word(deepwoodName, -117, -34, 4.5, "#e0efd1", "Cinzel", "center", true);
  word("Ashwick", -94, -10.7, 5.1, "#ffdda1", "Cinzel", "center", true);
  word("RAVEN FJORD", -20, -63, 4.2, "#bddfdc", "Barlow", "center", true);
  word("Rope bridge", 18.4, -63, 3.8, "#ecd99e");
  path(
    [
      [2.2, -63],
      [9, -63],
    ],
    "#dbb879",
    0.2,
  );
  ship(28, -5, 1.13);
  // North-up orientation, measured horizontal scale and a colour key.
  const left = -131;
  word("T H E   I S L E   O F", left, -140, 3.7, gold, "Barlow", "left");
  word("Voxgaard", left - 0.38, -130, 12.2, foam, "Cinzel", "left");
  rule(left, -121.65, 80);
  word(
    stats.across + " m wide   ·   " + stats.along + " m long",
    left,
    -115.7,
    5.52,
    foam,
    "Barlow",
    "left",
  );
  word(
    stats.count.toLocaleString("en-US") +
      " m² of land   ·   " +
      stats.top +
      " m highest point",
    left,
    -108.96,
    4.14,
    "#bcd5c8",
    "Barlow",
    "left",
  );
  const cx = 56,
    cz = -134;
  circle(cx, cz, 9, gold, 0.24);
  circle(cx, cz, 7.45, "#74a6a5", 0.16);
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16,
      s = i % 4 === 0 ? 6.1 : 8.12;
    path(
      [
        [cx + s * cos(a), cz + s * sin(a)],
        [cx + 9 * cos(a), cz + 9 * sin(a)],
      ],
      gold,
      i % 4 ? 0.16 : 0.37,
    );
  }
  word("N", cx, cz + 0.2, 7, foam, "Cinzel");
  for (const [x, z] of southHomes) {
    box(x - 2.7, z - 4, 5.4, 8, "#382e27");
    box(x - 2.35, z - 3.7, 4.7, 7.4, "#b86640");
    box(x - 0.22, z - 3.7, 0.44, 7.4, foam);
  }
  box(forgeX - 1, forgeZ - 1, 5, 3, "#512720");
  box(forgeX - 0.7, forgeZ - 0.7, 4.4, 2.4, "#dc8844");
  word("Forge", forgeX + 12, forgeZ, 4, foam, "Barlow");
  for (const [x, z, name] of landmarks) {
    circle(x, z, 1.48, gold, 0.3);
    word("×", x, z + 0.1, 3.56, gold);
    word(name, x + 5, z - 6, 4.75, foam, "Cinzel", "center", true);
  }
  const bx = 19,
    bz = 98;
  word("DISTANCE", bx, bz - 5, 3.35, gold, "Barlow", "left");
  for (let i = 0; i < 4; i++)
    box(bx + i * 10, bz, 10, 1.66, i % 2 ? "#183f46" : foam);
  g.strokeStyle = foam;
  g.lineWidth = 0.19;
  g.strokeRect(bx, bz, 40, 1.66);
  for (let i = 0; i <= 4; i++)
    word(i === 4 ? "40 m" : String(10 * i), bx + i * 10, bz + 4.8, 3.34);
  word("Contours every 2 m", bx, bz + 11, 3.89, "#bad8ce", "Barlow", "left");
  g.save();
  g.translate(-15, 48);
  rule(-132, 82, 178);
  word("ELEVATION", left, 88.4, 3.67, gold, "Barlow", "left");
  for (let i = 0; i <= 220; i++)
    box(
      -131 + i * 0.36,
      92,
      0.4,
      2.9,
      "rgb(" + palette[i].map(round).join(",") + ")",
    );
  for (let i of [0, 5, 10, 15, 22]) word(i + " m", -130 + i * 3.51, 98, 3.25);
  const row = (x, z, t) => word(t, x + 4, z, 4, foam, "Barlow", "left");
  circle(-39, 88.8, 1.61, foam);
  circle(-39, 88.8, 1.04, clay);
  row(-39, 88.8, "Settlement");
  box(-41, 95.9, 4, 1.48, "#ebc783");
  row(-39, 96.6, "Road");
  circle(-1, 88.8, 1.52, gold, 0.23);
  path(
    [
      [-2, 89.3],
      [-1, 87.7],
      [0, 89.3],
    ],
    gold,
    0,
    true,
  );
  row(-1, 88.8, "Camp");
  path(
    [
      [-2.3, 98],
      [-1, 94.7],
      [0.3, 98],
    ],
    "#8db880",
    0,
    true,
  );
  row(-1, 96.6, "Woodland");
  circle(31, 88.8, 1.48, gold, 0.3);
  word("×", 31, 88.9, 3.56, gold);
  row(31, 88.8, "Ruins");
  g.restore();
  for (let side of [2, 3]) {
    g.strokeStyle = side === 2 ? gold : "#ab925980";
    g.lineWidth = side === 2 ? 0.25 : 0.12;
    g.strokeRect(
      west + side,
      north + side,
      width - 2 * side,
      height - 2 * side,
    );
  }
  if (player) {
    const { x, z } = player;
    circle(x, z, 2.44, ink);
    circle(x, z, 2.01, "#fffcd7");
    circle(x, z, 1.34, "#00adbd");
  }
  return canvas;
}

// The pin's tip stays on the world coordinate. Its size is independent of zoom.
const pinIcon = `<svg viewBox="0 0 32 40" aria-hidden="true">
  <path d="M16 39 5 24Q1 19 1 15a15 14 0 0 1 30 0q0 4-4 9Z" fill="#ffe2a0" stroke="#102331" stroke-width="2" stroke-linejoin="round"/>
  <path d="M16 34 7 22Q4 19 4 15a12 11 0 0 1 24 0q0 4-3 7Z" fill="#083941"/>
  <circle cx="16" cy="15" r="9.5" fill="#06daca"/>
  <path d="m16 7 6 8-6 8-6-8Z" fill="#fffbe3"/>
</svg>`;
export function addPlayerPin(area) {
  const pin = document.createElement("span");
  pin.className = "playerPin";
  pin.setAttribute("role","img");
  pin.setAttribute("aria-label","Your position");
  pin.innerHTML = pinIcon;
  area.append(pin);
  return pin;
}

// The atlas draws once on demand while gameplay is paused. Zoom and panning
// move that sheet as a single layer, without touching the main camera.
export function openAtlas(panel, data, player, back, close) {
  const stats = survey(data);
  panel.innerHTML =
    '<div class="atlas"><div class="mapView"></div><div class="mapKey"><div class="mapExtent">' +
    stats.across +
    " m east–west &nbsp; · &nbsp; " +
    stats.along +
    ' m north–south</div><i>' + pinIcon + '</i> Your position &nbsp; · &nbsp; Contours every 2 m &nbsp; · &nbsp; Drag to pan</div><div class="mapTools"></div></div>';
  const area = panel.querySelector(".mapView"),
    tools = panel.querySelector(".mapTools");
  const sheet = drawAtlas(data, 7, null, stats);
  sheet.setAttribute("role", "img");
  sheet.setAttribute(
    "aria-label",
    "Topographic map of Voxgaard, north at the top",
  );
  area.append(sheet);
  const pin = addPlayerPin(area);
  let zoom = 1,
    dx = 0,
    dy = 0,
    fit = 1,
    exploring = false;
  const touch = new Map();
  function redraw() {
    const ax = area.clientWidth,
      ay = area.clientHeight;
    fit = Math.min(ax / width, ay / height);
    const w = fit * width * zoom,
      h = fit * height * zoom;
    const clamp = (a, b) =>
      Math.sign(a) * Math.min(Math.abs(a), Math.max(0, b));
    dx = clamp(dx, (w - ax) / 2);
    dy = clamp(dy, (h - ay) / 2);
    sheet.style.width = w + "px";
    sheet.style.height = h + "px";
    const left = (ax - w) / 2 + dx, top = (ay - h) / 2 + dy;
    sheet.style.transform = "translate(" + left + "px," + top + "px)";
    pin.style.left = left + (player.x - west) * w / width + "px";
    pin.style.top = top + (player.z - north) * h / height + "px";
    if (zoom === 1) exploring = false;
    plus.disabled = zoom > 3.99;
    minus.disabled = zoom <= 1;
    tools.querySelector("output").textContent = Math.round(zoom * 100) + "%";
  }
  function scale(amount, x = 0, y = 0) {
    const past = zoom;
    zoom = Math.max(1, Math.min(4, zoom * amount));
    dx = x + ((dx - x) * zoom) / past;
    dy = y + ((dy - y) * zoom) / past;
    redraw();
  }
  function button(label, action, name = label) {
    const el = document.createElement("button");
    el.textContent = label;
    el.setAttribute("aria-label", name);
    el.onclick = action;
    tools.append(el);
    return el;
  }
  button("Pause", back, "Back to pause");
  // While looking at the whole island, keep the player in view when using
  // the buttons. After dragging, zoom the section the player chose instead.
  function step(amount) {
    if (exploring) return scale(amount);
    scale(
      amount,
      (player.x - west - width / 2) * fit,
      (player.z - north - height / 2) * fit,
    );
  }
  const minus = button("−", () => step(2 / 3), "Zoom out");
  const output = document.createElement("output");
  tools.append(output);
  const plus = button("+", () => step(1.5), "Zoom in");
  button("Fit", () => scale(0), "Fit island");
  button("Close map", close);
  area.onwheel = (e) => {
    e.preventDefault();
    exploring = true;
    const r = area.getBoundingClientRect();
    scale(
      Math.exp(-e.deltaY * 0.002),
      e.clientX - r.left - r.width / 2,
      e.clientY - r.top - r.height / 2,
    );
  };
  area.onpointerdown = (e) => {
    area.setPointerCapture(e.pointerId);
    touch.set(e.pointerId, e);
  };
  area.onlostpointercapture =
    area.onpointerup =
    area.onpointercancel =
      (e) => touch.delete(e.pointerId);
  area.onpointermove = (e) => {
    const old = touch.get(e.pointerId);
    if (!old) return;
    exploring = true;
    touch.set(e.pointerId, e);
    if (touch.size === 1) {
      dx += e.clientX - old.clientX;
      dy += e.clientY - old.clientY;
      redraw();
    } else if (touch.size === 2) {
      const other = [...touch.values()].find((p) => p !== e);
      const len = (p) =>
        Math.max(
          5,
          Math.hypot(other.clientX - p.clientX, other.clientY - p.clientY),
        );
      const r = area.getBoundingClientRect();
      const x = (other.clientX + old.clientX - r.width) / 2 - r.left;
      const y = (other.clientY + old.clientY - r.height) / 2 - r.top;
      const prev = zoom;
      zoom = Math.max(1, Math.min(4, (zoom * len(e)) / len(old)));
      dx = x + ((dx - x) * zoom) / prev + (e.clientX - old.clientX) / 2;
      dy = y + ((dy - y) * zoom) / prev + (e.clientY - old.clientY) / 2;
      redraw();
    }
  };
  const observer = new ResizeObserver(redraw);
  observer.observe(area);
  redraw();
  return () => {
    observer.disconnect();
    touch.clear();
    sheet.width = sheet.height = 0;
    area.closest(".atlas").remove();
  };
}
