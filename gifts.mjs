// Stable roster IDs, with the keeper of Ember Cove following the village roster.
export const keeperId = 17;
export const refreshSeconds = 90;
export const giftLimit = 3;
const stock = [
  ["bread"],
  ["fish"],
  ["bread", "seeds"],
  ["timber", "fieldstone"],
  ["tonic"],
  ["leather"],
  ["seeds", "bread"],
  ["iron"],
  ["leather"],
  ["timber"],
  null,
  null,
  null,
  null,
  ["bread"],
  ["timber"],
  ["leather"],
];
export const keepsakeArt = {
  10: "tide",
  11: "bell",
  12: "peg",
  13: "bead",
  17: "wool",
};
export const keepsakes = {
  10: [
    "Tide tally",
    "Halvox cut a notch for every boat that came home. The last two share a single mark.",
  ],
  11: [
    "Birch bell",
    "Voxyra hung this bell on her first sow. She knew its little knock even in a gale.",
  ],
  12: [
    "Oak shield peg",
    "Ketvox saved the peg from his first shield. The wood still bears the dent of his father’s hammer.",
  ],
  13: [
    "Cloud bead",
    "Voxvala held this piece of sea glass to the sun to find the path through a whiteout.",
  ],
  17: [
    "Blue wool knot",
    "Torvox tied this knot the night his brother rowed away. One end is still dark with pipe smoke.",
  ],
};
export const giftNames = {
  bread: "bread",
  fish: "salt fish",
  leather: "leather",
  timber: "timber",
  fieldstone: "stone",
  iron: "iron",
  seeds: "seed pouch",
  tonic: "tonic",
  hearth: "Hearth tonic",
};
export function giftChance(trust, elder = false) {
  if (elder) return trust >= 95 ? 15 : 0;
  return trust < 30
    ? 0
    : trust < 50
      ? 10
      : trust < 70
        ? 20
        : trust < 85
          ? 30
          : trust < 95
            ? 40
            : 50;
}
export function freshGifts(
  day = 0,
  seed = Math.floor(Math.random() * 4294967296),
) {
  return { day, seed, active: 0, claimed: [], kept: [], hearth: 0 };
}
export function validGifts(g) {
  const ids = (a, n, test) =>
    Array.isArray(a) &&
    a.length <= n &&
    a.every((id) => Number.isInteger(id) && test(id)) &&
    new Set(a).size === a.length;
  return (
    !!g &&
    Number.isSafeInteger(g.day) &&
    g.day >= 0 &&
    Number.isInteger(g.seed) &&
    g.seed >= 0 &&
    g.seed <= 0xffffffff &&
    Number.isFinite(g.active) &&
    g.active >= 0 &&
    g.active <= refreshSeconds &&
    Number.isSafeInteger(g.hearth) &&
    g.hearth >= 0 &&
    ids(g.claimed, giftLimit, (id) => id >= 0 && id <= keeperId) &&
    ids(g.kept, 5, (id) => Object.hasOwn(keepsakes, id))
  );
}
// A short day skipped in bed carries over the same rolls and collection limit.
export function refreshGifts(g, day) {
  if (day > g.day && g.active >= refreshSeconds) {
    g.day = day;
    g.active = 0;
    g.claimed = [];
  }
}
// Deterministic per dawn, independent of dialogue order and the world RNG.
function roll(g, id, index) {
  let x =
    (g.seed ^
      Math.imul(g.day + 1, 0x9e3779b1) ^
      Math.imul(id + 1, 0x85ebca6b) ^
      index) >>>
    0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
export function offeredGift(g, id, trust) {
  if (g.claimed.length >= giftLimit || g.claimed.includes(id)) return null;
  const elder = Object.hasOwn(keepsakes, id);
  if (roll(g, id, 0) * 100 >= giftChance(trust, elder)) return null;
  if (elder)
    return !g.kept.includes(id) && roll(g, id, 1) < 0.5 ? "keepsake" : "hearth";
  const choices = stock[id];
  return choices[Math.floor(roll(g, id, 1) * choices.length)];
}
export function giftLine(item, trust, id) {
  if (item === "keepsake")
    return (
      [
        "I counted ships with this. Now I count friends. Take it.",
        "She’d follow the sound of this bell all the way home. It’s yours now.",
        "My father set this peg. I’d like you to have it.",
        "I see a patch of clear sky in this bead. Carry it when the mist comes in.",
      ][id - 10] ??
      "My brother taught me this knot. Carry it for the two of us."
    );
  if (item === "hearth")
    return "You’ve kept your troth. One draught of this will heal every wound.";
  if (trust >= 95)
    return item === "bread"
      ? "You’re one of us now. You’ll never go hungry here."
      : "You’re kin here. Take this with you.";
  if (trust >= 70) return "I put this aside for you. Figured you’d be back.";
  return {
    bread: "Take a loaf for the road, friend.",
    seeds: "Keep these dry until you’ve turned the earth.",
    timber: "I cut a little extra. It’s yours if you need it.",
    fieldstone: "This one’s sound. It’ll sit well in a hearth.",
    iron: "A little iron for your trouble. Put it to good use.",
    fish: "I salted this one for the road. Take it.",
    tonic: "A long walk ahead? Take this for the journey.",
    leather: "A good piece of hide. You’ve earned it.",
  }[item];
}
