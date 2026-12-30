// Local coordinates shared by buildings, workstations, patrols and lighting.
// The main street runs along x = 0. The pier meets it two metres north of town.
export const graveX = -125, graveZ = 14;
export const inBarrows = (x,z) => Math.hypot(x-graveX,z-graveZ)<8;
export const chestX = 3.7;
export const loom = [-5, 4.8];
export const bench = [4, 5.1];
export const lamps = [
  [-2.78, 7.1],
  [2.78, 7.1],
  [-2.78, -4.65],
  [2.78, -4.65],
  [-2.78, -11],
  [2.78, -11],
];
export const halls = (west, z) => [
  [-6, -9.5],
  [-8, 3],
  ...(west || z === summit[1] ? [[7, -8.5]] : []),
];
export const lowlands = [
  [0, -12, "Raven's Rest"],
  [-63, 36, "Birch Hollow"],
  [-67, -51, "Stone Bay"],
];

export const summit = [0, -119, "Eagle’s Peak"];
export const towns = [...lowlands, summit];
export const leatherBench = [7.8, 4.6];
export const leatherX = towns[1][0] + leatherBench[0],
  leatherZ = towns[1][1] + leatherBench[1];

// Stable bit positions in saved games. Keep the original yard footprint and
// put the two extra crates beside lamps, outside the paths and work stations.
export const crateWidth = 0.68;
const crateOffsets = [
  [-10.02, 7.68],
  [-9.33, 7.68],
  [-10.02, 8.38],
  [3.25, 7.29],
  [3.25, -11.11],
];
const villageCrates = towns
  .flatMap(([a, b], town) =>
    crateOffsets.map(([u, v]) => ({ x: a + u, z: b + v, town })),
  )
  .map((site, i) => ({ ...site, bit: 1 << i }));

// Return a road classification only inside town so the original island and
// its random scatter sequence stay identical for players with saved games.
export function street(x, z) {
  for (const [a, b] of towns) {
    const u = x - a,
      v = z - b;
    const peak = b === summit[1];
    if (peak ? Math.abs(u) > 12 || Math.abs(v) > 14 : u * u + v * v > 14 * 14)
      continue;
    const main = Math.abs(u);
    if (main <= 2) return main === 2 ? 1 : 2;
    // Cross street, including the bend around the north hall to Stone Bay.
    const bend = !peak && !a && u < -9 ? 2 * (u + 9) : 0;
    if (Math.abs(v + 2 - bend) <= (bend ? 3 : 1)) return 2;
    if ((a || peak) && u > 2 && v === 0) return 1;
    if (
      u <= -10 &&
      !peak &&
      !a &&
      v <= -3 &&
      v >= -11 &&
      Math.abs(u + 9 - (v + 2) * 0.5) < 1.7
    )
      return 2;
    // Door aprons and paths into the yards stay narrower than the road.
    if (
      (u === -6 && v >= -5 && v <= -3) ||
      ((a || peak) && u === 7 && v >= -4 && v <= -3) ||
      (u >= -8 && u <= -3 && v >= 7 && v <= 8) ||
      (u === -3 && v >= 0 && v <= 7) ||
      (u === 3 && v >= 0 && v <= 6)
    )
      return 1;
    return 0;
  }
  return null;
}

// Off the road. A short stone ring and a carved post with a chest.
export const camps = [
  [3, -35],
  [-24, -27],
  [-28, 26],
  [-46, 26],
  [-61, 22],
  [-58, -37],
  [-9, -108],
];
// Keep each camp crate inside the original chest footprint. The first 20
// bits in existing saves remain reserved for the village crates.
export const crateSites = villageCrates.concat(
  camps.map(([x, z], i) => ({
    x: x + 0.95,
    z: z - 1,
    viking: true,
    camp: i,
    bit: 1 << (villageCrates.length + i),
  })),
  // Append only. The seven camp bits already exist in saved games.
  [96.4,97.2].map((z,i)=>({x:-52,z,town:4,bit:1<<(27+i)})),
);
export const crateTowns = towns.length+1;
export const repairIndex = c => c.viking ? crateTowns+c.camp : c.town;
export const repairCount = crateTowns+camps.length;
export const campMask = crateSites.reduce((m,c)=>c.viking?m|c.bit:m,0);
export const campFootprints = camps.flatMap(([x, z]) => [
  [x, z, 0.98, 0.98],
  [x, z - 1, 0.88, 0.8],
]);
