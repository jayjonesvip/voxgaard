// The same polar coordinates describe the wall, the treads and the walkable helix.
const { abs, hypot, PI, sin, cos, round, atan2, min, max } = Math;
export const towerX = 250,
  towerZ = -41,
  steps = 104;
const turn = 32,
  rad = (2 * PI) / turn,
  rise = 0.18,
  base = 3;
export const summit = base + steps * rise;
export function towerDistance(x, z) {
  return hypot(x - towerX, z - towerZ);
}
export function altitude(s) {
  return s.island ? round(s.climb) * rise : 0;
}
// A position alone can't distinguish floors. Unwrap the angle relative to
// the saved stair index, committing the result only for accepted movement.
export function stair(s, x, z) {
  x -= towerX;
  z -= towerZ;
  const r = hypot(x, z),
    old = s.climb;
  if (r > 4.73) {
    if (old > 1 || (r < 6.37 && (abs(x) > 1.21 || z < 0))) return null;
    return 0;
  }
  if (old === steps && z <= 0) {
    if (abs(z + 1.75) < 0.37 && (!s.unlocked || abs(x) > 0.77)) return null;
    if (z > -0.31 && x < 1.98) return null;
    if (
      z < -2.46 &&
      ((x < -1.09 && z > -4) || (abs(x - 2.73) < 0.58 && z > -3.55))
    )
      return null;
    return steps;
  }
  if (r < 1.94 || (old === steps && x < 1.94)) return null;
  const k = atan2(x, z) / rad;
  const n = k + turn * round((old - k) / turn);
  if (n < -2.2 || n > steps + 1 || abs(n - old) > 2.6) return null;
  return min(steps, max(0, n));
}

export function watch(ctx, group) {
  const { mesh, fire } = ctx;
  const blocks = [],
    bars = [],
    wood = 0x583427,
    iron = 0x353740,
    gold = 0xe6a13c;
  function b(x, y, z, ...rest) {
    blocks.push([towerX + x, base + y, towerZ + z, ...rest]);
  }
  function ring(a, r, y, w, h, d, c) {
    b(r * sin(a), y, r * cos(a), w, h, d, c, 0, a);
  }
  const top = steps * rise;
  for (let j = 0; j < 33; j++) {
    const band = j % 8 === 0;
    for (let i = 0; i < 32; i++) {
      if (j < 5 && (i === 0 || i === 31 || i === 1)) continue;
      if (j === 32 && i % 2) continue;
      if (!band && j % 8 >= 3 && j % 8 <= 5 && i % 4 === 0) continue;
      const a = (i + (j % 2 && j >= 5 && j < 25 ? 0.2 : 0)) * rad;
      const c = band
        ? 0x414953
        : [0x757881, 0x666870, 0x838181, 0x696e76, 0x525b62][
            (i * 13 + j * j + i * j) % 5
          ];
      ring(
        a,
        5.55,
        0.365 + j * 0.73,
        band ? 1.28 : 1.21,
        0.73,
        band ? 1.13 : 0.88,
        c,
      );
    }
  }
  for (const s of [-1, 1]) {
    b(1.58 * s, 1.77, 5.54, 0.35, 3.54, 1.18, wood);
    b(s * 1.58, 2.34, 6.18, 0.22, 0.59, 0.48, iron);
    fire(towerX + s * 1.58, base + 2.72, towerZ + 6.23, "lamp");
    for (let j = 0; j < 3; j++) {
      const a = s * (0.59 + j * 2.02);
      ring(a, 6.25, top + 3, 2.56, 0.2, 0.24, wood);
      ring(a, 6.22, top - 0.82, 2, 7.52, 0.14, 0x882531);
      for (const k of [-1, 1]) {
        ring(a + k * 0.148, 6.31, top - 0.82, 0.11, 7.51, 0.12, gold);
        b(
          6.37 * sin(a),
          top - 0.8,
          6.37 * cos(a),
          0.19,
          2.23,
          0.12,
          gold,
          k * 0.59,
          a,
        );
      }
      ring(a, 6.36, top - 0.85, 0.2, 3.81, 0.15, gold);
    }
  }
  b(0, 3.53, 5.58, 3.63, 0.43, 1.24, wood);
  for (let i = 0; i < 12; i++)
    ring(
      (i * PI) / 6,
      1.25,
      top / 2,
      0.94,
      top,
      0.78,
      i % 2 ? 0x63646b : 0x505762,
    );
  for (let i = 0; i < steps; i++) {
    const a = (i + 0.5) * rad,
      y = (i + 1) * rise;
    ring(a, 3.32, y - 0.118, 1.036, 0.225, 3.64, i % 3 ? 0x96613b : 0x7e4a2e);
    ring(a, 3.36, y - 0.32, 0.27, 0.26, 3.55, wood);
    if (i % 8 === 3) {
      ring(a, 1.77, y + 1.39, 0.22, 0.74, 0.37, iron);
      if (i === 51)
        fire(
          towerX + 1.9 * sin(a),
          base + y + 1.81,
          towerZ + 1.9 * cos(a),
          "lamp",
        );
      ring(a, 1.9, y + 1.73, 0.19, 0.3, 0.23, 0xffaf39);
    }
  }
  for (let i = 0; i < 10; i++) {
    const w = 2 * Math.sqrt(27 - (i * 0.5) ** 2);
    b(
      0,
      top - 0.16,
      -0.25 - i * 0.5,
      w,
      0.32,
      0.5,
      i % 2 ? 0x835139 : 0x996340,
    );
  }
  // A short rail marks the landing edge and leaves the eastern stairs open.
  for (let i = -4; i <= 1; i++) b(i, top + 0.46, -0.04, 0.12, 0.94, 0.13, wood);
  b(-1.55, top + 0.96, -0.04, 5.62, 0.14, 0.16, wood);
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.46;
    (abs(i) < 3 ? bars : blocks).push([
      towerX + x,
      summit + 1.79,
      towerZ - 1.75,
      0.105,
      3.6,
      0.13,
      iron,
    ]);
  }
  for (const y of [0.32, 2.41, 3.49]) {
    for (const s of [-1, 1])
      b(3.04 * s, top + y, -1.75, 3.82, 0.19, 0.22, wood);
    bars.push([towerX, summit + y, towerZ - 1.75, 2.31, 0.18, 0.29, iron]);
  }
  bars.push(
    [towerX - 0.78, summit + 1.21, towerZ - 1.61, 0.42, 0.48, 0.14, gold],
    [towerX - 0.78, summit + 1.21, towerZ - 1.52, 0.1, 0.22, 0.06, iron],
  );
  b(-2.25, top + 0.24, -3.19, 2.1, 0.48, 1.03, wood);
  b(-2.25, top + 0.53, -3.19, 2.1, 0.14, 1.03, 0x617d75);
  // A tiny bundle of dried flowers beside Livvox's pillow.
  for (const i of [-1, 0, 1]) {
    b(-2.43, top + 0.628, -3.42 + i * 0.045, 0.39, 0.034, 0.03, 0x657339, 0, i * 0.23);
    b(-2.24 + i * 0.04, top + 0.65, -3.42 + i * 0.093, 0.1, 0.098, 0.09, i ? 0xb492bb : 0xeac680);
  }
  b(-2.5, top + 0.646, -3.42, 0.06, 0.073, 0.16, 0x40658e);
  b(-2.98, top + 0.66, -3.19, 0.52, 0.18, 0.91, 0xeac692);
  b(2.73, top + 0.32, -3, 0.61, 0.64, 0.6, wood);
  fire(towerX + 2.73, summit + 0.78, towerZ - 3, "lamp");
  mesh(blocks, group);
  return mesh(bars, group);
}
