import * as T from "three";
import { inDeepwood } from "./wilds.mjs";

// Coordinate noise never advances the simulation or save seed.
export function scatter(x, z, salt = 0) {
  let n =
    Math.imul(x, 1597334677) ^
    Math.imul(z, 3812015801) ^
    Math.imul(salt, 12582917);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const { floor, abs, min, max, sin, cos } = Math;
const { smoothstep } = T.MathUtils;
export const stone = 4,
  turf = 5,
  sand = 6,
  earth = 7,
  track = 8,
  snow = 9;
const rock = [0x687481, 0x6f7d83, 0x617182, 0x78858a, 0x707b82];
const soil = [0x815940, 0x795846, 0x8c694c, 0x8d6548, 0x795743];
const beach = [0xbd9b70, 0xcba978, 0xd8bc8c, 0xceb28a, 0xdabf92];
const drifts = [0xc0d4e3, 0xd5e2ea, 0xd9e5e9, 0xe6edec, 0xcddfe6];
const grass = [
  0xc0ae66, 0xaeb060, 0x94a953, 0x7ba450, 0x68a050, 0x569557, 0x488956,
  0x42805b, 0x397560,
];
export function moisture(x, z, y) {
  return (
    0.41 +
    0.137 * sin(x * 0.165 + sin(z * 0.22)) +
    0.139 * cos(z * 0.223 + x * 0.083) +
    0.082 * sin(x * 0.49 + z * 0.32) +
    0.088 * cos(x * 0.049 - z * 0.108) +
    0.14 * smoothstep(x, -12, 6) -
    0.024 * y +
    0.145 * smoothstep(-z, 31, 61)
  );
}

// Generate only exposed faces. Each outward-facing plane is one instance.
// The four bytes are the occlusion factors at its bottom and top corners.
export function terrain({
  scene,
  mat,
  size,
  depth,
  x0,
  z0,
  idx,
  land,
  topColors,
  roadTiles,
}) {
  const material = mat.clone();
  material.userData.terrain = true;
  // Only the downhill cliff needs to cast onto the next terrace.
  // Drawing its back face keeps horizontal surfaces out of their own shadow.
  material.shadowSide = T.BackSide;
  const span = 32,
    chunks = new Map(),
    styles = new Uint8Array(size * depth),
    open = 0xffffffff;
  const occlusion = new Uint32Array(size * depth);
  const cardinal = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const pack = (a, b, c, d) => (a | (b << 8) | (c << 16) | (d << 24)) >>> 0;
  function corner(x, y, z, s, t) {
    const a = land(x + s, z) > y ? 1 : 0,
      b = land(x, z + t) > y ? 1 : 0,
      c = land(x + s, z + t) > y ? 1 : 0;
    return a && b ? 116 : 255 - 62 * (a + b) - 37 * c;
  }
  for (let x = x0 + 1; x < x0 + size - 1; x++)
    for (let z = z0 + 1; z < z0 + depth - 1; z++) {
      const i = idx(x, z),
        y = land(x, z);
      if (y < -1.5) continue;
      const r = scatter(x, z),
        v = floor(r * 5);
      let c = topColors[i],
        k = turf;
      if (roadTiles[i]) {
        k = track;
        // Packed clay breaks into ochre gravel at the verge. These tints
        // are independent of the terrain heights and traversal masks.
        const verge = cardinal.some(([dx, dz]) => !roadTiles[idx(x + dx, z + dz)]);
        const light = roadTiles[i] === 2;
        c = (verge ? [0xb78f61,0xbf9a67,0xb99260] :
             light ? [0xc59f6d,0xcaa773,0xc9a575] : [0xac885a,0xb18b5c,0xb18f62])[floor(r*3)];
      }
      else if (y < 0) {
        k = sand;
        c = beach[v];
      } else if (y > 14.2 + r * 1.6) {
        k = snow;
        c = drifts[v];
      } else if (y > 10.45 + r * 2.5) {
        k = stone;
        c = rock[v];
      } else {
        const wet = moisture(x, z, y);
        const shore =
          y <= 0.5 && cardinal.some(([dx, dz]) => land(x + dx, z + dz) < 0);
        if (shore && r > 0.27) {
          k = sand;
          c = beach[v];
        } else if (wet + 0.08 * r < 0.035 && y > 2.5) {
          k = earth;
          c = soil[v];
        } else c = grass[min(8, max(0, floor(wet * 8 + .94 * r + .26)))];
      }
      if (k === turf && inDeepwood(x,z)) {
        // Cold moss under the boughs, with patches of fallen needles.
        const litter = sin(x * 0.52) + cos(z * 0.73) + r;
        c = litter > 1.37 ? 0x705b3d : r > 0.53 ? 0x526145 : 0x465b39;
      }
      topColors[i] = c;
      styles[i] = k;
      occlusion[i] = pack(
        corner(x, y, z, -1, 1),
        corner(x, y, z, 1, 1),
        corner(x, y, z, -1, -1),
        corner(x, y, z, 1, -1),
      );
    }
  const used = new Uint8Array(size * depth);
  let faces = 0,
    merged = 0;
  for (let z = z0 + 1; z < z0 + depth - 1; z++)
    for (let x = x0 + 1; x < x0 + size - 1; x++) {
      const i = idx(x, z);
      if (!styles[i]) continue;
      const y = land(x, z),
        kind = styles[i],
        color = topColors[i],
        ao = occlusion[i];
      const id = floor(x / span) + 100 * floor(z / span);
      if (!chunks.has(id)) chunks.set(id, []);
      const batch = chunks.get(id);
      if (!used[i]) {
        // Grow a rectangle only across equal, completely unoccluded surfaces.
        // Exposed edges and corners keep their own lighting samples.
        let w = 1,
          d = 1;
        const same = (u, v) => {
          const j = idx(u, v);
          return (
            !used[j] &&
            styles[j] === kind &&
            topColors[j] === color &&
            land(u, v) === y &&
            occlusion[j] === open
          );
        };
        if (ao === open) {
          while (floor((x + w) / span) === floor(x / span) && same(x + w, z))
            w++;
          row: while (floor((z + d) / span) === floor(z / span)) {
            for (let k = 0; k < w; k++) if (!same(x + k, z + d)) break row;
            d++;
          }
        }
        for (let k = 0; k < d; k++)
          used.fill(1, i + k * size, i + k * size + w);
        merged += w * d - 1;
        batch.push([
          x + (w - 1) / 2,
          y,
          z + (d - 1) / 2,
          0,
          0,
          w,
          d,
          color,
          kind,
          ao,
        ]);
      }
      for (const [a, b] of cardinal) {
        const below = land(x + a, z + b);
        if (below >= y) continue;
        const l = land(x + a - b, z + b + a),
          r = land(x + a + b, z + b - a);
        const edge = (h, v) => (h > v + 0.01 ? 201 : 250);
        const bottom = pack(
          l > below ? 126 : 165,
          r > below ? 126 : 165,
          edge(l, y - 0.25),
          edge(r, y - 0.25),
        );
        const cap = pack(
          edge(l, y - 0.25),
          edge(r, y - 0.25),
          edge(l, y),
          edge(r, y),
        );
        const rim = y - 0.25;
        batch.push([
          x + a * 0.5,
          y - 0.125,
          z + b * 0.5,
          a,
          b,
          1,
          0.25,
          color,
          kind,
          cap,
        ]);
        const wall =
          kind === sand
            ? sand
            : y > 2 || kind === stone || kind === snow
              ? stone
              : earth;
        const palette = wall === sand ? beach : wall === stone ? rock : soil;
        batch.push([
          x + a * 0.5,
          (rim + below) * 0.5,
          z + b * 0.5,
          a,
          b,
          1,
          rim - below,
          palette[floor(scatter(x, z, 27) * 5)],
          wall,
          bottom,
        ]);
      }
    }
  const m = new T.Matrix4(),
    c = new T.Color();
  const meshes = [];
  for (const batch of chunks.values()) {
    // Keep the vertical faces first. The light is always above the land,
    // so the back-facing shadow pass can skip every horizontal tile.
    let walls = 0;
    for (let j = 0; j < batch.length; j++) {
      const side = batch[j];
      if (!(side[3] || side[4])) continue;
      batch[j] = batch[walls];
      batch[walls++] = side;
    }
    faces += batch.length;
    const geo = new T.PlaneGeometry(),
      N = batch.length;
    const mesh = new T.InstancedMesh(geo, material, N);
    const finish = new Float32Array(N * 3),
      ao = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) {
      const [x, y, z, a, b, w, h, tint, kind, light] = batch[i];
      if (a || b)
        m.set(b * w, 0, a, x, 0, h, 0, y, -a * w, 0, b, z, 0, 0, 0, 1);
      else m.set(w, 0, 0, x, 0, 0, 1, y, 0, -h, 0, z, 0, 0, 0, 1);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.setHex(tint));
      finish[i * 3] = kind;
      for (let k = 0; k < 4; k++) ao[i * 4 + k] = (light >>> (k * 8)) & 255;
    }
    geo.setAttribute("finish", new T.InstancedBufferAttribute(finish, 3));
    geo.setAttribute("corners", new T.InstancedBufferAttribute(ao, 4, true));
    mesh.receiveShadow = true;
    mesh.castShadow = walls > 0;
    mesh.onBeforeShadow = () => { mesh.count = walls; };
    mesh.onAfterShadow = () => { mesh.count = N; };
    mesh.computeBoundingSphere();
    mesh.userData.land = true;
    scene.add(mesh);
    meshes.push(mesh);
  }
  return { meshes, merged, faces, styles };
}
