import { supplyModels } from "./supplies";
import { yard } from "./homestead";
import { label } from "./economy.mjs";
// The index into this list is permanent in saves. Leave the seeded world RNG alone.
const sites = [
  [-4, 4, 0],
  [-8, 8, 0],
  [3, 3, 1],
  [5, 5, 3],
  [-6, 13, 2],
  [-11, 14, 1],
  [-12, -1, 0],
  [-14, -7, 1],
  [-17, -19, 0],
  [-26, -22, 2],
  [-37, -30, 1],
  [-40, -40, 3],
  [-58, -43, 1],
  [-70, -36, 0],
  [-70, -21, 1],
  [-62, -12, 2],
  [-73, -6, 0],
  [-97, 4, 3],
  [-112, -5, 1],
  [-128, 3, 0],
  [-148, 4, 3],
  [-72, 15, 2],
  [-61, 18, 1],
  [-68, 26, 0],
  [-49, 33, 0],
  [-49, 37, 2],
  [-33, 23, 1],
  [-30, 18, 0],
  [-20, 23, 3],
  [-68, 55, 1],
  [-59, 66, 0],
  [-54, 73, 2],
  [-65, 89, 0],
  [-74, 96, 1],
  [-56, 103, 3],
  [-5, -37, 0],
  [4, -48, 1],
  [-4, -83, 3],
  [4, -95, 0],
  [16, -116, 1],
  [29, -107, 0],
  [47, -87, 3],
  [-15, 18, 0],
  [-17, 12, 1],
  [-22, -2, 2],
  [-26, 6, 0],
  [-33, 9, 1],
  [-38, -7, 3],
];
export function gathering({
  mesh,
  can,
  ground,
  clear,
  player,
  roadTiles,
  idx,
  halls,
  steps,
}) {
  const blocks = [],
    nodes = [];
  for (const [id, [cx, cz, type]] of sites.entries()) {
    let site;
    for (let r = 0; !site && r <= 5; r++)
      for (let i = 0; i < Math.max(1, 8 * r); i++) {
        const a = (Math.PI * i) / (4 * r || 1),
          x = cx + Math.round(r * Math.sin(a)),
          z = cz + Math.round(r * Math.cos(a));
        if (
          !can(x, z, 0.62) ||
          steps[idx(x, z)] < 0 ||
          roadTiles[idx(x, z)] ||
          yard(x, z) ||
          halls.some(
            ([u, v]) => Math.abs(x - u) < 3.5 && Math.abs(z - v) < 4.6,
          ) ||
          nodes.some((n) => Math.hypot(x - n.x, z - n.z) < 2.5)
        )
          continue;
        site = { id, x, z, y: ground(x, z) };
        break;
      }
    if (!site) continue;
    const kind = ["timber", "fieldstone", "seeds", "iron"][type],
      count = type < 2 ? 2 : 1;
    const start = blocks.length;
    const b = (x, y, z, ...rest) =>
      blocks.push([site.x + x, site.y + y, site.z + z, ...rest]);
    if (type === 0) {
      for (const [x, y, length] of [
        [-0.15, 0.155, 1.24],
        [0.16, 0.14, 0.96],
      ]) {
        b(x, y, 0, 0.29, 0.28, length, 0x733c1c);
        b(x, y + 0.15, 0, 0.17, 0.044, length, 0x9c5e31);
        for (const s of [-1, 1]) {
          b(x, y, (s * length) / 2, 0.23, 0.22, 0.03, 0xe6b46c);
          b(x, y, s * (length / 2 + 0.02), 0.11, 0.11, 0.02, 0x995624);
        }
      }
      b(-0.22, 0.38, -0.21, 0.12, 0.25, 0.14, 0x784222, 0.38);
    } else if (type === 2) {
      for (const [x, y, z, w, h, d, c] of supplyModels.seeds)
        b(
          x * 0.046,
          0.31 + y * 0.046,
          z * 0.046,
          w * 0.046,
          h * 0.046,
          d * 0.046,
          c,
        );
      for (let i = 0; i < 5; i++)
        b(
          Math.sin(i * 5) * 0.37,
          0.044,
          0.28 * Math.cos(i),
          0.087,
          0.08,
          0.12,
          0xebba57,
        );
    } else {
      for (const [x, y, z, w, h, d, c] of supplyModels.fieldstone)
        b(
          x * 0.061,
          0.31 + y * 0.061,
          z * 0.061,
          w * 0.061,
          h * 0.061,
          d * 0.061,
          c,
        );
      if (type === 3)
        for (let j = 0; j < 4; j++)
          b(
            0.09 * j - 0.2,
            0.45 + 0.09 * j,
            0.223 - j * 0.027,
            0.146,
            0.09,
            0.16,
            j % 2 ? 0xbadce9 : 0xe0effb,
            0.38,
          );
    }
    nodes.push({
      ...site,
      start,
      end: blocks.length,
      kind,
      count,
      label: "Gather " + label(kind) + (count > 1 ? " × " + count : ""),
    });
  }
  const batch = mesh(blocks),
    base = batch.instanceMatrix.array.slice();
  batch.name = "Gatherable supplies";
  batch.computeBoundingSphere();
  let day = 0,
    used = new Set();
  function sync() {
    const target = batch.instanceMatrix.array;
    target.set(base);
    for (const n of nodes)
      if (used.has(n.id))
        for (let j = n.start; j < n.end; j++) target[j * 16 + 13] = -80;
    batch.instanceMatrix.needsUpdate = true;
  }
  function focus(yaw, pitch) {
    if (pitch > 0.17) return null;
    let best = 2.45,
      hit = null;
    for (const n of nodes) {
      const dx = n.x - player.x,
        dz = n.z - player.z;
      if (Math.abs(dx) > best || Math.abs(dz) > best || used.has(n.id))
        continue;
      const d = Math.hypot(dx, dz);
      if (
        d < best &&
        (d < 0.65 || dx * Math.sin(yaw) - dz * Math.cos(yaw) > 0.72 * d) &&
        clear(n, 0.04)
      ) {
        hit = n;
        best = d;
      }
    }
    return hit;
  }
  return {
    nodes,
    focus,
    take(n) {
      if (!n || used.has(n.id)) return false;
      used.add(n.id);
      sync();
      return true;
    },
    dawn(d) {
      if (day !== d) {
        day = d;
        used.clear();
        sync();
      }
    },
    restore(row, d) {
      day = d;
      used = new Set(row?.day === d ? row.used : []);
      sync();
    },
    snapshot() {
      return { day, used: [...used] };
    },
  };
}
