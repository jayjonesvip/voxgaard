import * as T from "three";

// One small, repeatable layer per finish. The array keeps the mip chains
// independent, including on the edge of a face. RG = slope, B = tone, A = accent.
let shared;
export function islandGrain() {
  if (shared) return shared;
  const n = 96,
    area = n * n,
    bytes = new Uint8ClampedArray(area * 8 * 4);
  const { floor, sin, cos, abs, PI, min, max, round } = Math,
    tau = 2 * PI;
  let seed = 0x13377;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const at = (x, y) => (((x % n) + n) % n) + n * (((y % n) + n) % n);
  const wrap = (x) => x - n * round(x / n);
  for (let layer = 0; layer < 8; layer++) {
    const tone = new Float32Array(area),
      mask = new Float32Array(area);
    const dab = (x, y, w, h, value, accent = 0) => {
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const a = at(x + i, y + j);
          tone[a] += value;
          mask[a] = max(mask[a], accent);
        }
    };
    const knots = [
      [16, 43],
      [67, 84],
    ];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = at(x, y),
          u = (x * tau) / n,
          v = (y * tau) / n;
        const jitter = rnd() - 0.5;
        let d = jitter * 0.115;
        if (layer === 0) {
          let wave = sin(v + u * 2) * 1.05 + 0.67 * sin(v * 2 - u * 3),
            core = 0;
          for (const [a, b] of knots) {
            const dx = wrap(x - a),
              dy = wrap(y - b),
              r = dx * dx + 0.28 * dy * dy;
            wave -= (dx * 4) / (1 + r * 0.12);
            if (r < 63)
              core +=
                r < 6 ? -0.3 : 0.13 * cos(3 * Math.sqrt(r)) * (1 - r / 63);
          }
          const grain = u * 13 + wave * 1.15;
          d +=
            0.112 * sin(grain) +
            0.052 * sin(grain * 3) +
            0.054 * sin(5 * u - v) +
            core;
        } else if (layer === 1) {
          const groove = sin(
            11 * u + sin(v * 3 + u * 2) + sin(v - u * 5) * 1.45,
          );
          d +=
            0.16 * groove +
            0.082 * sin(u * 37 + v * 4) +
            0.1 * sin(u * 5 + v) -
            0.18 * max(0, groove - 0.7) * 3;
        } else if (layer === 2)
          d += 0.042 * sin(v * 22 + sin(3 * u + v)) + 0.042 * sin(u * 4);
        else if (layer === 3) {
          const stalk = u * 32 + 0.52 * sin(2 * v + u * 4);
          d +=
            0.17 * sin(stalk) +
            0.075 * cos(8 * u + sin(v)) +
            0.06 * sin(3 * u + v);
        } else if (layer === 4) {
          const cleft = abs(
            sin(
              3 * v +
                0.52 * sin(2 * u + v) +
                0.3 * cos(4 * u - v) +
                0.1 * jitter,
            ),
          );
          d +=
            0.075 * sin(6 * v + sin(2 * u)) +
            0.083 * sin(u * 2 - v * 3) -
            0.32 * max(0, 1 - cleft * 10);
          mask[i] = cleft < 0.12 ? 0.85 : 0;
        }
        tone[i] = d;
      }
    if (layer <= 3)
      for (let j = 0; j < [54, 185, 68, 212][layer]; j++) {
        let x = floor(rnd() * n),
          y = floor(rnd() * n),
          w = 1 + floor(rnd() * 2),
          h = 3 + floor(rnd() * 19);
        if (layer === 2) {
          const l = 2 + floor(rnd() ** 2 * 17);
          dab(x, y, l, w, -0.31, 0.64);
          dab(x, y + w, l, 1, 0.13);
          dab(x - 2, y, 3, 1, -0.22);
        } else {
          const k = layer === 0 ? 0.085 : 0.17;
          dab(x, y, w, h, -k);
          dab(x + w, y, 1, h, 0.6 * k);
        }
      }
    if (layer === 4)
      for (let i = 0; i < 28; i++) {
        let x = floor(n * rnd()),
          y = floor(n * rnd());
        for (let j = 0; j < 6; j++) {
          dab(x, y, 1, 3, -0.185, 0.75);
          dab(x + 1, y, 1, 3, 0.09);
          x += floor(rnd() * 3) - 1;
          y += 3;
        }
      }
    // Tufts, chips and overlapping sprays. Stamps wrap across the tile.
    if (layer >= 4)
      for (let i = 0; i < [0, 0, 0, 0, 36, 149, 120, 215][layer]; i++) {
        const x = floor(rnd() * n),
          y = floor(rnd() * n),
          v = rnd();
        if (layer === 5) {
          for (let j = 0; j < 4; j++) {
            let a = x + floor(rnd() * 6),
              b = y + floor(rnd() * 5);
            dab(a, b, 2, 1, -0.17);
            dab(a, b + 1, 1, 2, 0.14 * v + 0.04, v);
            dab(a + 1, b + 2, 1, 1, 0.12 * v, v);
          }
        } else if (layer === 7) {
          const s = 2 + floor(v * 5);
          dab(x, y, s, s, -0.14);
          dab(x, y + 1, s - 1, s - 1, 0.29 * v, v);
          dab(x + 1, y + s, 3, 1, 0.17 * v, v);
        } else {
          const l = 1 + floor(5 * v * v),
            a = 1 + floor(3 * v * v);
          dab(x, y, l, a, -0.15, 0.7);
          dab(x + 1, y + 1, l, a, 0.155, v);
          dab(x + 1, y + a, l - 1, 1, 0.09, v);
        }
      }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = at(x, y),
          k = 4 * (area * layer + i);
        bytes[k] = 128 + 220 * (tone[at(x - 1, y)] - tone[at(x + 1, y)]);
        bytes[k + 1] = 128 + 220 * (tone[at(x, y - 1)] - tone[at(x, y + 1)]);
        bytes[k + 2] = 128 + 255 * tone[i];
        bytes[k + 3] = 255 * mask[i];
      }
  }
  const map = new T.DataArrayTexture(new Uint8Array(bytes.buffer), n, n, 8);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  shared = { value: map };
  return shared;
}

// Bake short-range contact at corners within each static batch. Negative
// finish.y holds eight two-bit weights. Positive values still mean firelight.
// Skip tiny ornaments, tilted beams and animated meshes. They retain screen AO.
export function bakeJoints(items, finish) {
  const bins = new Map(),
    boxes = [];
  const bin = (x, y, z) => x + 1024 * (y + 128 * z);
  for (let i = 0; i < items.length; i++) {
    const kind = finish[3 * i];
    if (kind !== 2 && kind !== 3 && kind !== 4 && kind !== 11 && kind !== 12)
      continue;
    const b = items[i];
    if (
      b[7] ||
      b[8] ||
      b[11] ||
      finish[3 * i + 2] !== 0 ||
      Math.min(b[3], b[4], b[5]) < 0.12 ||
      Math.max(b[3], b[4], b[5]) < 0.47
    )
      continue;
    const [x, y, z, w, h, d] = b;
    const a = [
      x - w * 0.5,
      y - h * 0.5,
      z - d * 0.5,
      x + w * 0.5,
      y + h * 0.5,
      z + d * 0.5,
      i,
    ];
    boxes.push(a);
    for (let u = Math.floor(a[0] - 0.06); u <= a[3] + 0.06; u++)
      for (let v = Math.floor(a[1] - 0.06); v <= a[4] + 0.06; v++)
        for (let t = Math.floor(a[2] - 0.06); t <= a[5] + 0.06; t++) {
          const key = bin(u, v, t);
          if (!bins.has(key)) bins.set(key, []);
          bins.get(key).push(a);
        }
  }
  for (const box of boxes) {
    let weights = 0;
    for (let k = 0; k < 8; k++) {
      const x = box[k & 1 ? 3 : 0],
        y = box[k & 2 ? 4 : 1],
        z = box[k & 4 ? 5 : 2];
      let dark = 0;
      for (const b of bins.get(
        bin(Math.floor(x), Math.floor(y), Math.floor(z)),
      )) {
        if (
          box === b ||
          x < b[0] - 0.055 ||
          y < b[1] - 0.055 ||
          z < b[2] - 0.055 ||
          x > b[3] + 0.055 ||
          y > b[4] + 0.055 ||
          z > b[5] + 0.055
        )
          continue;
        dark += b[1] >= y - 0.06 ? 2 : 1;
        if (dark >= 3) break;
      }
      weights |= Math.min(dark, 3) << (2 * k);
    }
    finish[box[6] * 3 + 1] = -weights;
  }
}
