// Each successive level costs 50% more. Round only the cumulative total.
export function xpFloor(level) {
  return Math.round(240 * (1.5 ** (level - 1) - 1));
}
// Keep lifetime XP and the fraction of the level earned on the original curve.
export function legacyCredit(level, xp) {
  const oldFloor = (l) =>
    l < 5 ? [0, 60, 150, 280][l - 1] : 460 + (l - 5) * (220 + 20 * (l - 5));
  const start = oldFloor(level),
    end = oldFloor(level + 1);
  if (xp < start || xp >= end) return NaN;
  const progress = (xp - start) / (end - start);
  return (
    xpFloor(level) +
    Math.floor(progress * (xpFloor(level + 1) - xpFloor(level))) -
    xp
  );
}
export function levelForXP(xp) {
  let level = 1;
  while (xp >= xpFloor(level + 1)) level++;
  return level;
}
export const defenseXP = 30;
export const maxHealth = (level) => 100 + 10 * (level - 1);
export const swordDamage = (level, blade) => 25 + 10 * blade + 3 * (level - 1);

// Rank sets a hunter's skills. Level sets the strength of that individual.
export const ranks = [
  null,
  {
    level: 1,
    name: "Scout",
    hp: 64,
    damage: 13,
    xp: 30,
    speed: 2.0,
    wind: 0.88,
    wait: 1.32,
    coat: 0xaa231c,
    stripe: 0x81201b,
  },
  {
    level: 2,
    name: "Raider",
    horns: "iron",
    hp: 94,
    damage: 17,
    xp: 45,
    speed: 2.22,
    wind: 0.82,
    wait: 1.22,
    coat: 0x218071,
    stripe: 0x114e4b,
  },
  {
    level: 3,
    name: "Veteran",
    hp: 140,
    damage: 22,
    xp: 65,
    speed: 2.44,
    wind: 0.76,
    wait: 1.12,
    coat: 0x34689a,
    stripe: 0x223e63,
  },
  {
    level: 4,
    name: "Huscarl",
    hp: 186,
    damage: 28,
    xp: 90,
    speed: 2.66,
    wind: 0.72,
    wait: 1.01,
    coat: 0x443964,
    stripe: 0x24243f,
  },
  {
    level: 5,
    name: "Jarl",
    horns: "gilt",
    hp: 248,
    damage: 35,
    xp: 130,
    speed: 2.88,
    wind: 0.68,
    wait: 0.94,
    coat: 0x991930,
    stripe: 0x670f21,
  },
];

export function rankAt(level) {
  if (level <= 5) return ranks[level];
  const n = level - 5;
  const style = ranks[3 + ((n - 1) % 3)];
  return {
    ...style,
    style: style.level,
    level,
    hp: 248 + 14 * n,
    damage: 35 + 2 * n,
    xp: 130 + 10 * n,
    speed: 2.88,
    wind: 0.68,
    wait: 0.94,
  };
}

export function pickLevel(level, canExceed, roll) {
  if (canExceed && roll < 0.08) return level + 1;
  if (roll >= 0.65 && level > 1) return level - 1;
  return level;
}
