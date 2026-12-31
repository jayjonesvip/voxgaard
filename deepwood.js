import { inDeepwood } from "./wilds.mjs";
import { scatter } from "./terrain.js";

const { cos, sin, round, abs } = Math;
export const firShades = [0x122e30, 0x163638, 0x20453f, 0x27534a, 0x346456, 0x477863];

// Keep the existing collision and tree seed. The exposed wood changes only
// the silhouette, and short splinters never become new navigation barriers.
export function oldPine(box, x, y, z, height, width, seed, broken) {
  const bark = seed < 0.51 ? 0x4b3126 : 0x593725;
  box(x, y + 0.2, z, width + 0.18, 0.55, width + 0.18, bark, 0, 0, 0.78);
  for (let i = 0; i < 3; i++) {
    const a = seed * 5 + i * 2.094;
    box(x + cos(a) * width * 0.45, y + 0.28, z - sin(a) * width * 0.45,
      0.5, 0.23, 0.2, 0x65442e, -0.82, a, 0.76);
  }
  // Dead lower branches with torn ends.
  for (let i = 0; i < (broken ? 1 : 2); i++) {
    const a = seed * 17 + i * 2.7;
    const length = broken ? 0.43 : 0.58 + seed * 0.48;
    const b = (width + length) * 0.42;
    const h = broken ? height - 0.37 : 2.28 + 0.53 * i + 0.36 * seed;
    box(x + cos(a) * b, y + h, z - sin(a) * b, length, 0.14, 0.15, bark, 0.32, a);
    box(x + cos(a) * (b + length * 0.44), y + h + length * 0.14,
      z - sin(a) * (b + length * 0.44), 0.07, 0.11, 0.12, 0xa96c40, 0.32, a);
  }
  if (!broken) return;
  box(x, y + height, z, width * 0.88, 0.1, width * 0.88, 0xc99b66);
  for (let j = 0; j < 7; j++) {
    const a = 2.4 * j, reach = width * 0.35;
    const h = 0.13 + 0.56 * scatter(round(x), round(z), j + 702);
    box(x + cos(a) * reach, y + height + h * 0.4, z - sin(a) * reach,
      width * 0.21, h, 0.16, j % 3 ? 0x915635 : 0xd4ab70, -0.23, a);
  }
}

function remains(box, x, y, z, yaw, skull, antlers) {
  const c = cos(yaw), s = sin(yaw);
  const ivory = 0xe2d5b2, weathered = 0xbaac8e;
  const b = (u, h, v, w, l, d, tint, roll = 0, turn = 0) =>
    box(x + c * u + s * v, y + h, z - s * u + c * v, w, l, d, tint, roll, yaw + turn);
  if (skull) {
    b(0, 0.17, -0.08, 0.34, 0.24, 0.29, weathered);
    b(0, 0.267, -0.053, 0.37, 0.14, 0.29, ivory);
    b(0, 0.128, 0.15, 0.174, 0.189, 0.32, ivory);
    b(0, 0.074, 0.308, 0.14, 0.11, 0.068, weathered);
    for (const side of [-1, 1]) {
      b(side * 0.132, 0.188, 0.069, 0.102, 0.11, 0.048, 0x342e28, 0.16 * side);
      b(side * 0.16, 0.134, 0.073, 0.066, 0.053, 0.102, ivory);
      b(side * 0.046, 0.123, 0.311, 0.046, 0.063, 0.052, 0x514338);
      if (!antlers) continue;
      b(side * 0.223, 0.35, -0.15, 0.28, 0.074, 0.078, 0xae9268, side * 0.56);
      b(side * 0.355, 0.445, -0.24, 0.069, 0.075, 0.29, 0xb99f74, 0, -side * 0.36);
      b(side * 0.4, 0.526, -0.37, 0.05, 0.22, 0.053, ivory, -side * 0.27);
      b(side * 0.324, 0.53, -0.134, 0.047, 0.19, 0.052, ivory, side * 0.21);
    }
  } else {
    // Spine and stepped arches of an exposed rib cage.
    b(0, 0.28, 0, 0.089, 0.078, 0.73, weathered);
    for (let j = -2; j <= 2; j++) {
      const reach = 0.2 - j * j * 0.017, v = j * 0.128;
      const crown = 0.31 - j * j * 0.016;
      b(0, crown, v, 0.108, 0.078, 0.064, ivory);
      for (const side of [-1, 1]) {
        b(side * reach * 0.53, crown - 0.047, v, reach, 0.044, 0.046, ivory, -0.52 * side);
        if (j === 2 && side === -1) continue;
        b(reach * side, crown - 0.145, v, 0.047, 0.142, 0.046, ivory, 0.28 * side);
        if (j < 2) b(reach * side, crown - 0.246, v, 0.045, 0.131, 0.044, weathered, -0.56 * side);
      }
    }
  }
  const turn = 0.33;
  b(-0.348, 0.049, 0.13, 0.054, 0.062, 0.43, ivory, 0, turn);
  for (const end of [-1, 1])
    b(-0.348 + sin(turn) * end * 0.21, 0.051, 0.13 + cos(turn) * end * 0.21,
      0.1, 0.105, 0.078, weathered, 0, turn);
}

// Use single level cells on the woodland floor. All details share the
// existing short-range batches and leave collision, gathering and AI alone.
export function forestFloor(box, grove, land, can) {
  // Staggered impressions, with toes pointing into the trees.
  for (let i = 0; i < 5; i++) {
    const x = -130 + i % 2, z = -25 - i * 2;
    if (!inDeepwood(x, z) || !can(x, z, 0.46)) continue;
    const y = land(x, z);
    box(x, y + 0.009, z + 0.11, 0.46, 0.02, 0.45, 0x4b402d);
    box(x, y + 0.012, z - 0.08, 0.59, 0.02, 0.28, 0x493b2a);
    for (let j = -1; j <= 1; j++)
      box(x + j * 0.202, y + 0.01, z - 0.35 + 0.056 * Math.abs(j), 0.153, 0.021, 0.14, 0x44392d);
  }
  const sites = [
    [-131,-26],[-133,-28],[-127,-33],[-138,-34],[-133,-36],
    [-105,-24],[-101,-26],[-96,-31],[-90,-35],[-104,-38],[-97,-42],
  ];
  sites.forEach(([x,z],i) => {
    if (!inDeepwood(x,z) || !can(x,z,0.55)) return;
    remains(box, x, land(x,z), z, (scatter(x,z,911) - 0.5) * 1.44 + (i === 2 ? 0.71 : 0),
      i === 0 || (i > 1 && i % 2 === 1), i % 4 !== 3);
  });
  for (const tree of grove) {
    if (!tree.broken) continue;
    const u = round(tree.x), v = round(tree.z);
    for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = u + dx * 1.5, z = v + dz * 1.5;
      if (!inDeepwood(x,z) || ![1,2].every(i =>
        land(u + dx * i,v + dz * i) === tree.y && can(u + dx * i,v + dz * i,0.35))) continue;
      if (sites.some(([a,b]) => abs(a-x) < 1 && abs(b-z) < 1)) continue;
      const yaw = Math.atan2(-dz,dx);
      box(x,tree.y + 0.185,z,1.85,0.4,0.41,0x4b3126,0,yaw);
      box(x,tree.y + 0.391,z,1.37,0.04,0.29,0x485332,0,yaw);
      box(x - dx*0.93,tree.y+0.195,z - dz*0.93,0.055,0.32,0.33,0xc2945c,0,yaw);
      box(x + dx*0.29,tree.y+0.438,z + dz*0.29,0.14,0.35,0.12,0x65442e,-0.57,yaw);
      break;
    }
  }
}
