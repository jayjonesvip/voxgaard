// Grid bounds include a sea margin for neighbour lookups.
export const x0 = -184,
  z0 = -144,
  size = 248,
  depth = 280;
const { min, max, hypot, sin, cos, floor, abs } = Math;
// Thread the two approach bends between the original trunks.
export const westTrail = (x) =>
  x >= -122 ? max(-2, -0.5 * (x + 122)) : 3 * sin((x + 122) * 0.105);
export const southTrail = (z) =>
  z < 64
    ? z <= 55
      ? -64
      : z <= 61
        ? -62
        : -63
    : z >= 98
      ? max(-67, -63 - (z - 98))
      : -63 + 5 * sin((z - 64) * 0.095);
export const pubX=-145,pubZ=-10;
export const atPub=(x,z)=>abs(x-pubX)<6.6&&abs(z-pubZ)<5.5;
export const forgeX = -60,
  forgeZ = 98;
export const southHomes = [
  [-70, 88],
  [-55, 88],
];
export const inYard = (x, z) => (x - forgeX) ** 2 + (z - forgeZ) ** 2 <= 8 ** 2;
// Keep a buffer beyond axe reach. Patrols can pass around the village.
export const vikingGround = (x, z) =>
  (x - forgeX) ** 2 + (z - forgeZ) ** 2 > 13 ** 2;
export const landmarks = [
  [-159, Math.round(westTrail(-159)), "Crowstone"],
  [Math.round(southTrail(108)), 108, "Southwatch"],
];
// The two pine stands north of the western trail meet in a narrow saddle.
// Use the same terrain cells for the atlas, location name and troll boundary.
export const deepwoodName = "The Deepwood";
export function inDeepwood(x, z) {
  x = Math.round(x);
  z = Math.round(z);
  if (z > -19 || z < -47 || x < -144 || x > -84) return false;
  return (
    ((x + 131) / 13) ** 2 + ((z + 33) / 9) ** 2 <= 1 ||
    ((x + 116) / 12) ** 2 + ((z + 32) / 5) ** 2 <= 1 ||
    ((x + 99) / 15) ** 2 + ((z + 33) / 14) ** 2 <= 1
  );
}
export function wildName(x, z) {
  if (inDeepwood(x, z)) return deepwoodName;
  return x < -123 ? "Crowstone" : z > 77 ? "Southwatch" : null;
}
// Join the former beaches from below. All old dry cells keep their heights.
export function extend(x, z, base, raw) {
  if (base >= 0 || (x > -96 && z < 44)) return base;
  const west =
      35 -
      hypot(x + 134, ((z + 5) * 35) / 55) +
      2 * sin(z * 0.19) +
      2 * cos(x * 0.3),
    south =
      36 -
      hypot(((x + 48) * 36) / 59.4, z - 84) +
      2 * sin(x * 0.19) +
      2 * cos(z * 0.3);
  const shore = max(west, south);
  if (shore < -6) return base;
  const hills =
    8 + 3 * sin(x * 0.12) + 2 * cos(z * 0.16) + 2 * sin((x + z) * 0.1);
  const h = max(
    base,
    floor(min(shore * 0.56, -base * 0.55 + max(0, -raw - 8) * 0.25, hills)),
  );
  const rim = max(0, -74 - x, x + 51, 83 - z, z - 102);
  const ramp=max(0,abs(x-pubX)-6,abs(z-pubZ)-6);
 if(ramp<9)return max(11-ramp,min(11+ramp,h));
  return rim < 6 ? min(5 + rim, max(5 - rim, h)) : h;
}
export function trailDistance(x, z) {
  return min(
    abs(z - westTrail(x)) + max(0, x + 110, -159 - x),
    abs(x - southTrail(z)) + max(0, 50 - z, z - 108),
  );
}
export function outcrops({ pine, ground, solid, box, scatter }) {
  solid(forgeX, forgeZ, 1.8, 0.79);
  solid(forgeX + 3.96, forgeZ + 1, 0.18, 3.52);
  for (const s of [-1, 1])
    solid(forgeX + 2.55, forgeZ + 1 + s * 1.65, 0.18, 0.18);
  for (const [cx, cz] of landmarks) {
    // A stone ring above the western sea, a ruined beacon on the south ridge.
    const ring = cx < -120;
    for (let i = 0; i < 12; i++) {
      if (i === 0 || i === 6) continue;
      const angle = (i * Math.PI) / 6 + (ring ? 0 : Math.PI / 2);
      const x = cx + Math.round(5 * cos(angle)),
        z = cz + Math.round(5 * sin(angle)),
        y = ground(x, z);
      const n = ring ? 5 + (i % 3) : 2 + (i % 5);
      solid(x, z, ring ? 0.85 : 1.5, ring ? 0.85 : 1.5);
      for (let j = 0; j < n; j++) {
        const w = (ring ? 0.89 : 1.55) - j * 0.045;
        box(
          x,
          y + 0.225 + j * 0.45,
          z,
          w,
          0.45,
          w,
          j === n - 1 ? 0x78806a : j % 2 ? 0x535862 : 0x626874,
        );
      }
    }
    if (!ring) {
      const y = ground(cx, cz);
      solid(cx, cz, 1.4, 1.4);
      for (let j = 0; j < 6; j++)
        for (const s of [-0.47, 0.47])
          box(
            cx + (j % 2 ? s : 0),
            y + 0.14 + j * 0.28,
            cz + (j % 2 ? 0 : s),
            j % 2 ? 0.28 : 1.55,
            0.28,
            j % 2 ? 1.55 : 0.28,
            0x513a2d,
          );
    }
  }
  for (let x = x0 + 2; x < 25; x += 2)
    for (let z = -66; z < 126; z += 2) {
      if (
        atPub(x,z)|| (x >= -77 && x <= -48 && z >= 80 && z <= 102) ||
        (x >= -123 && z <= 75) ||
        ground(x, z) < 0.5 ||
        trailDistance(x, z) < 3 ||
        landmarks.some(([u, v]) => hypot(u - x, v - z) < 8)
      )
        continue;
      const density = sin(x * 0.14) + cos(z * 0.17) + sin((x - z) * 0.1);
      if (scatter(x, z, 317) < (density > 0 ? 0.19 : 0.018))
        pine(
          x,
          z,
          4 + scatter(x, z, 318) * 5,
          z > 60 && scatter(x, z, 319) < 0.65,
        );
    }
}
