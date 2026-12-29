import * as T from "three";

const { abs, sin, cos, min, max, hypot, round, floor } = Math;
const { smoothstep, lerp } = T.MathUtils;
export const span = 12,
  midZ = -63,
  landing = 6.5;
export const onBridge = (x, z) => abs(x) <= 1.18 && abs(z - midZ) <= span;
export const deck = (z) => landing - 1.74 * (1 - ((z - midZ) / span) ** 2);
export const nearFjord = (x, z) => x >= -55 && x <= 26 && z <= -35;
const noise = (x, z) => {
  const v = sin(x * 51.7 + z * 87.13) * 17123.73;
  return v - floor(v);
};
const ridgeRoad = (x) => 82 + 1.65 * sin(x * 0.23) + 0.8 * sin(x * 0.5);
const westernTrail = (n) => -48 + 1.15 * sin((n - 81) * 0.21);
const westHeight = (n) => round(13 * smoothstep(n, 44, 77));

// Heights use the same half-metre voxels as the rest of the island. The
// seabed remains below the deck. The fjord opens east into the ocean.
export function carve(x, z, base) {
  const n = -z;
  if (!nearFjord(x, z)) return base;
  const rough = noise(x, n);
  // The mountain rises directly behind the bridge. Keep the lower western
  // trail intact and cut a broad stair up to the snow line.
  if (n >= 84 && n <= 105 && abs(x) <= 3) return 13 + n - 83;
  if (n >= 105 && n <= 133 && abs(x) <= 12) return 35;
  const summitRim =
    hypot(x * 0.84, (n - 116) * 1.03) +
    1.1 * sin(x * 0.66) +
    1.3 * cos(n * 0.55);
  if (n >= 105) {
    if (summitRim > 25) return -8;
    const ledge =
      35 +
      rough * 3 +
      3 * sin(x * 0.42 + n * 0.36) +
      4 * cos(n * 0.37 - x * 0.28);
    const wall = min(ledge, 8 + (25 - summitRim) * 10);
    const edge = max(abs(x), abs(n - 119) * 0.86);
    return round(lerp(35, wall, smoothstep(edge, 12, 17)));
  }
  const offset = smoothstep(abs(x), 3, 12);
  const axis = 63 + offset * (2.2 * sin(x * 0.18) + 0.83 * sin(x * 0.51));
  const radius =
    11.52 +
    offset *
      (1.28 * sin(x * 0.39) +
        0.84 * cos(x * 0.93) +
        rough * 0.86 +
        max(0, x - 9) * 0.36);
  const coast = hypot(n - axis, max(0, -x - 27) * 0.92) - radius;
  if (coast < 0) return -8;
  const pathDist = abs(n - ridgeRoad(x));
  const gap = abs(x - westernTrail(n));
  const rim =
    40 -
    hypot(x + 17, (n - 76) * 1.84) +
    1.1 * sin(0.63 * x) +
    1.76 * cos(0.54 * n);
  const north = n > axis;
  const blend = smoothstep(x, -55, -50) * smoothstep(n, 34, 44);
  let level = base;
  if (north || x < -37) {
    const crag = max(
      0,
      1 - abs(x + 15) * 0.088 - abs(n - 76) * 0.101,
      1 - abs(x - 9) * 0.099 - abs(n - 80) * 0.124,
      1 - abs(x + 35) * 0.088 - abs(n - 74) * 0.135,
      1 - abs(x + 3) * 0.062 - abs(n - 94) * 0.108,
    );
    let h =
      13 +
      2.7 * sin(x * 0.52) +
      2 * cos(n * 0.4 + x * 0.25) +
      26 * crag +
      rough * 2;
    if (x >= -50 && n >= 69) h = lerp(13, h, smoothstep(pathDist, 2.25, 6));
    if (north && x >= -5)
      h = lerp(13, h, smoothstep(hypot(x, (n - 80) * 0.76), 5, 10));
    if (north && abs(x) < 4 && n <= 82) h = 13;
    if (north && rim <= 0) h = -8;
    if (north && rim > 0) h = min(h, 9 + rim * 3);
    level = max(base, h);
    if (x < -39 && n < 81 && n > 42)
      level = lerp(westHeight(n), level, smoothstep(gap, 2.2, 7.75));
    if (gap <= 2.2 && n >= 44 && n <= 84) level = westHeight(n);
    if (n < 46) level = lerp(base, level, smoothstep(n, 42, 46));
  } else {
    const y = min(13, n - 35);
    if (x >= -3 && x <= 10 && n >= 48) return 13;
    const wall =
      11 +
      11 * max(0, sin(0.29 * x + 0.4)) +
      5.7 * cos(0.64 * x - 0.27 * n) +
      rough * 2;
    const rimHeight = max(base, lerp(base, wall, smoothstep(n, 39, 52)));
    const approach = lerp(y, rimHeight, smoothstep(abs(x), 2.8, 8));
    level = lerp(base, approach, 1 - smoothstep(x, 11, 20));
    if (abs(x) < 3) return y;
  }
  if (n >= 84 && abs(x) <= 26) {
    const h = 13 + n - 83;
    const ridge = max(0, 1 - abs(abs(x) - 10) / 8 - abs(n - 96) / 12);
    const edge = abs(x) + sin(n * 0.73) * 1.8 + rough;
    const flank = h + rough * 3 + 14 * ridge + 2 * sin(x * 0.52 + n * 0.34);
    const peak = lerp(flank, 35, smoothstep(n, 100, 105));
    const width = 13 + smoothstep(n, 92, 105) * 12;
    const shelf = lerp(peak, h, 1 - smoothstep(abs(x), 3, 7));
    level = lerp(
      level,
      shelf,
      smoothstep(n, 83, 90) * (1 - smoothstep(edge, width - 6, width)),
    );
  }
  return max(-8, min(44, round(lerp(base, level, blend))));
}

export function isTrail(x, z) {
  const n = -z;
  return (
    (abs(x) <= 1.55 && n >= 34 && n <= 105) ||
    (x >= -49 && x < 1 && abs(n - ridgeRoad(x)) <= 1.45) ||
    (n >= 41 && n <= 83 && abs(x - westernTrail(n)) <= 1.55)
  );
}
export function fjordTop(x, z, y, original) {
  if (z <= -105 && abs(x) <= 12 && z >= -133) return original;
  if (z < -83 && abs(x) <= 2)
    return [0xbca381, 0xa99275, 0xd3bb92, 0xb5946f][floor(noise(x, z) * 4)];
  if (isTrail(x, z))
    return [0xc29561, 0xd1a775, 0xb88b55, 0xc99c61][floor(noise(x, z) * 4)];
  if (y > 14 + noise(x, z) * 1.65) return 0xf0f4ea;
  if (y > 10.6 + noise(x, z) * 2.5) return 0x737e86;
  return original;
}
// The visible surface and walking plane use the same parabola. Model rope
// spans as short joined sections, with lashings around the suspension lines.
export function buildBridge({ box, solid, fire, fixture }) {
  const timber = 0x563322,
    bronze = 0xcc8540,
    iron = 0x39363a,
    hemp = 0xb27b42,
    flax = 0xefd08b;
  const beam = (a, b, w, h, c) => {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2];
    box(
      a[0] + x / 2,
      a[1] + y / 2,
      a[2] + z / 2,
      w,
      h,
      hypot(x, y, z) + 0.012,
      c,
      0,
      Math.atan2(x, z),
      1,
      0,
      -Math.atan2(y, hypot(x, z)),
    );
  };
  const rope = (a, b, w, c) => beam(a, b, w, w, c);
  const plank = [0x975d33, 0xa96c40, 0xb77b46, 0x895333, 0xba8050, 0xab7145];
  for (let i = 0; i < 60; i++) {
    const z = midZ - span + (i + 0.5) * 0.4,
      y = deck(z),
      slope = (3.48 * (z - midZ)) / span ** 2;
    const w = 2.53 + 0.18 * noise(i, 2);
    box(
      0.035 * sin(i * 3),
      y - 0.078,
      z,
      w,
      0.157,
      0.373 * Math.sqrt(1 + slope * slope),
      plank[floor(noise(i, 3) * 6)],
      0,
      0,
      1,
      0,
      -Math.atan(slope),
    );
    for (const s of [-1, 1]) {
      box(0.953 * s, y + 0.006, z, 0.07, 0.027, 0.078, iron);
      if (i % 3 === 0)
        box(0.14 * s, y + 0.006, z + 0.12, 1.06, 0.01, 0.017, 0x734329);
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 1.17;
    solid(x, midZ, 0.115, 24.1);
    const top = (z) => deck(z) + 1.01 + 0.43 * ((z - midZ) / span) ** 2;
    for (let i = 0; i < 20; i++) {
      const z = midZ - span + i * 1.2,
        b = z + 1.2,
        y = deck(z);
      rope([x, y - 0.133, z], [x, deck(b) - 0.133, b], 0.146, 0x593b26);
      rope([x, top(z), z], [x, top(b), b], 0.087, hemp);
      rope([x, top(z) + 0.043, z], [x, top(b) + 0.043, b], 0.026, flax);
      rope([x, y + 0.455, z], [x, deck(b) + 0.455, b], 0.044, 0x84522c);
      rope([x, y + 0.455, z], [x, top(b), b], 0.034, 0x97643a);
      for (let k = 1; k < 6; k++) {
        const t = lerp(z, b, k / 6);
        box(x, top(t), t, 0.095, 0.105, 0.038, 0x855026, 0.24 * s);
      }
      if (i === 0) continue;
      box(
        x,
        (y + top(z)) * 0.5 - 0.025,
        z,
        0.053,
        top(z) - y + 0.3,
        0.06,
        hemp,
      );
      for (const h of [y + 0.01, y + 0.445, top(z)])
        box(x, h, z, 0.135, 0.13, 0.125, flax);
      box(0, y - 0.23, z, 2.74, 0.145, 0.165, timber);
    }
  }
  for (const end of [-1, 1]) {
    const z = midZ + span * end;
    const detail = (x, y, d, ...a) => box(x, y + landing, z + d * end, ...a);
    detail(0, 3.46, 0, 3.74, 0.26, 0.32, timber);
    detail(0, 3.64, 0, 3.9, 0.13, 0.39, 0xa56e42);
    detail(0, 3.4, 0.18, 0.45, 0.45, 0.14, bronze, Math.PI / 4);
    detail(0, 3.4, 0.26, 0.25, 0.25, 0.09, iron, Math.PI / 4);
    for (const s of [-1, 1]) {
      const x = s * 1.31;
      solid(x, z, 0.34, 0.41);
      detail(x, 1.99, 0, 0.34, 4.24, 0.41, timber);
      detail(x, 2, 0.204, 0.14, 3.82, 0.048, 0x9a5a31);
      detail(x, 4.13, 0, 0.43, 0.19, 0.46, bronze);
      detail(x, 4.36, 0, 0.29, 0.34, 0.33, timber);
      detail(x, 4.56, 0, 0.16, 0.12, 0.18, bronze);
      detail(s * 1.03, 3.02, 0, 0.18, 1.05, 0.24, timber, -s * 0.76);
      detail(s * 0.58, 3.97, 0, 0.14, 1.77, 0.22, timber, -s * 1.04);
      for (const h of [0.16, 1.47, 2.89, 3.46]) {
        detail(x, h, 0, 0.406, 0.22, 0.48, iron);
        detail(x, h, 0.248, 0.079, 0.086, 0.05, bronze);
      }
      for (let i = 0; i < 5; i++)
        detail(x, 1.18 + i * 0.068, 0, 0.423, 0.059, 0.48, flax);
      detail(s * 1.87, 2.76, 0, 1.24, 0.13, 0.16, timber);
      const frame = (u, h, d, ...data) =>
        fixture(u, landing + h, z + end * d, ...data);
      frame(s * 1.79, 2.47, 0, 0.054, 0.48, 0.054, iron);
      frame(s * 1.79, 2.03, 0, 0.269, 0.065, 0.269, bronze);
      fire(s * 1.79, landing + 2.055, z, "pendant");
      for (const h of [1.96, 2.43])
        frame(s * 1.79, h, 0, 0.39, 0.09, 0.39, iron);
      for (const side of [-1, 1])
        for (const k of [-1, 1])
          frame(
            s * 1.79 + k * 0.145,
            2.19,
            side * 0.142,
            0.037,
            0.45,
            0.033,
            iron,
          );
      // Woven red cloth and a gold lozenge on each upright.
      for (let i = -3; i <= 3; i++)
        detail(
          s * 2.32 + i * 0.081,
          2.01,
          0,
          0.082,
          1.55 - 0.088 * abs(i),
          0.09,
          i === 0 ? 0xac2420 : 0x92212a,
        );
      detail(s * 2.32, 2.136, 0.055, 0.32, 0.32, 0.042, 0xffc668, Math.PI / 4);
      detail(s * 2.32, 2.136, 0.081, 0.188, 0.188, 0.04, 0x92212a, Math.PI / 4);
      const stake = s * 2.27;
      solid(stake, z + end * 2.43, 0.32, 0.32);
      detail(stake, 0.33, 2.43, 0.32, 1.12, 0.32, timber);
      for (let j = 0; j < 3; j++)
        detail(stake, 0.53 + j * 0.09, 2.43, 0.38, 0.079, 0.38, hemp);
      rope(
        [x, landing + 1.48, z],
        [stake, landing + 0.62, z + end * 2.43],
        0.095,
        hemp,
      );
    }
  }
}

// Shale ledges, splash-zone rocks and stands of pine break up the banks.
// Use local coordinate noise so this detail never moves the old forest.
export function headland({ box, plant, solid, land, pine }) {
  for (let x = -53; x < 22; x++)
    for (let z = -97; z <= -41; z++) {
      const h = land(x, z);
      if (h < 0) continue;
      const u = noise(x, z),
        v = noise(z, x);
      for (const [a, b] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        if (
          land(x + a, z + b) >= 0 ||
          (x >= -16 && x <= -11 && z === -75) ||
          abs(x) < 2
        )
          continue;
        const ledge = (y, w, d, t, c) =>
          box(
            x + a * d * 0.5,
            y,
            z + b * d * 0.5,
            a ? d + 0.09 : w,
            t,
            a ? w : d + 0.09,
            c,
          );
        const shale = [0x505b68, 0x65707b, 0x788089, 0x535d65];
        for (let j = 0; j < 3; j++) {
          const r = noise(x + j, z - j);
          const top = -1.55 + r * (1.25 + j * 0.55);
          ledge(
            (top - 3) * 0.5,
            0.98,
            1.47 - j * 0.4,
            top + 3,
            shale[floor(4 * r)],
          );
        }
        for (let y = 0.6 + v * 1.9; y < h - 1.5; y += 1.9 + u) {
          const r = noise(x, y);
          ledge(y, 0.97, 0.71 + 0.63 * r, 0.56 + v * 1.6, shale[floor(4 * r)]);
          if (r > 0.7)
            ledge(y + 0.28 + v * 0.8, 0.998, 0.7 + 0.6 * r, 0.17, 0x688245);
        }
        if (h > 1) ledge(h - 0.43, 0.999, 0.63, 0.48, 0x464c52);
      }
      if (z <= -84 && abs(x) <= 4) continue;
      if (isTrail(x, z)) {
        if (u > 0.45)
          box(
            x + v * 0.67 - 0.32,
            h + 0.01,
            z - 0.2,
            0.18,
            0.02,
            0.092,
            0x977045,
          );
        continue;
      }
      if (h > 13.5) continue;
      const clearing =
        (abs(x) < 3.25 && z >= -86) ||
        (z >= -53 && x >= 0 && x <= 10 && z <= -47) ||
        (z >= -86 && z <= -79 && x > -5 && x < 6) ||
        (z < -72 && z > -79 && x >= -16 && x <= -11);
      if (
        !clearing &&
        v > 0.94 &&
        h > 1 &&
        abs(x - westernTrail(-z)) > 2.67 &&
        (abs(z + ridgeRoad(x)) > 2.51 || x > 3)
      )
        pine(x, z, 4.3 + u * 5.4);
      else if (u > 0.58 && h < 10) {
        for (let i = 0; i < 3; i++) {
          const k = noise(x + i, z);
          plant(
            x - 0.21 + i * 0.18,
            h + 0.11,
            z - 0.28 + 0.58 * k,
            0.065,
            0.15 + 0.24 * k,
            0.071,
            i ? 0x698b2e : 0x9cb644,
            (k - 0.5) * 0.76,
          );
        }
        if (v > 0.72)
          box(x + 0.31, h + 0.075, z + 0.24, 0.32, 0.17, 0.39, 0x858677);
      }
    }
  // A weathered carved stone marks the high pass where the path bends west.
  for (const s of [-1, 1]) {
    const x = 3.2 * s,
      z = -84.4,
      y = land(round(x), round(z)),
      h = s > 0 ? 3.6 : 2.48;
    solid(x, z, 1.23, 0.94);
    box(x, y + h * 0.5, z, 1.18, h, 0.89, 0x4a5260);
    box(x, y + h, z, 0.91, 0.43, 0.79, 0x6d7881);
    box(x, y + h + 0.24, z, 0.81, 0.14, 0.7, 0x92a34b);
    box(x, y + 0.26, z, 1.45, 0.52, 1.17, 0x697581);
    box(x, y + h * 0.56, z + 0.46, 0.81, h * 0.69, 0.06, 0x353e48);
    const gold = 0xffc668;
    box(x, y + h * 0.56, z + 0.505, 0.067, h * 0.57, 0.033, gold);
    for (const j of [-1, 1])
      for (const k of [-1, 1]) {
        box(
          x + j * 0.158,
          y + h * 0.6 + k * 0.241,
          z + 0.52,
          0.067,
          0.62,
          0.03,
          gold,
          j * k * 0.56,
        );
      }
  }
}

// A spring pours over the north cliff. Reuse one instance buffer for falling
// streaks and spray. The spray starts just above the renderer's sea level.
export function waterfall({ box, scene }) {
  const lip = 12.9;
  for (let i = -5; i <= 5; i++) {
    const x = -13.5 + i * 0.275,
      y = lip + noise(3, i) * 0.28,
      z = -74.33 + noise(5, i) * 0.27;
    box(x, y - 0.18, z - 0.13, 0.29, 0.36, 0.95, 0xc2e7ee);
    box(
      x,
      (y - 2) * 0.5,
      z,
      0.288,
      y + 2,
      0.32,
      [0x5faabd, 0x96d2dd, 0x80c2d8, 0xb9e3ed][(i + 5) % 4],
    );
  }
  const water = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({
      color: 0xd4f3fc,
      transparent: true,
      opacity: 0.73,
      depthWrite: false,
    }),
    122,
  );
  water.frustumCulled = false;
  const pose = new T.Object3D();
  const seeds = Array.from({ length: water.count }, (_, i) => [
    noise(i, 9),
    noise(i, 11),
  ]);
  scene.add(water);
  return (t, x, z) => {
    water.visible = hypot(x + 13.5, z + 74) < 58;
    if (!water.visible) return;
    for (let i = 0; i < water.count; i++) {
      const [u, v] = seeds[i],
        drop = i < 58;
      const f = (t * (drop ? 0.56 : 0.88) + i * 0.618) % 1;
      if (drop) {
        pose.position.set(
          -15.03 + 3.05 * u,
          lip - 14.35 * f * f,
          -73.93 + f * 0.67 + 0.22 * v,
        );
        pose.scale.set(0.05 + 0.17 * v, 0.19 + 1.29 * f, 0.075);
      } else {
        pose.position.set(
          -13.5 + (u - 0.5) * (3.32 + f * 2.55),
          -1.21 + 3.9 * f * (1 - f) * v,
          -73.87 + f * (0.84 + v * 2.3),
        );
        pose.scale.setScalar(0.12 + 0.31 * (1 - f));
      }
      pose.rotation.set(drop ? -0.09 : f * 3, 0, drop ? 0 : u * 2);
      pose.updateMatrix();
      water.setMatrixAt(i, pose.matrix);
    }
    water.instanceMatrix.needsUpdate = true;
  };
}
