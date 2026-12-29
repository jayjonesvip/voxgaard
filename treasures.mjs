// The keys here are also the item IDs in saved games.
export const grades = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];
export const tints = [0xfff9ea, 0x64ff83, 0x449dff, 0xbf62ff, 0xffb62e];
export const slots = ["ring", "necklace", "cloak"];
export const tales = {
  knot: "I tied that knot round the gate post myself. When the rope parted, the weight took three turns out of it. See the fourth turn? A hand held on while the children crossed.",
  coin: "We struck those coins from a single silver cup. A boatman broke his in two for each crossing. This one is whole. Somebody went back for a second load.",
  stone:
    "Put it beside the stone in your hilt. See how the white seam runs through both? Your shield brother carried the other half. He was on the bank that night.",
  strand:
    "Here’s blue wool under the hemp. The children at Ashwick tied scraps of sleeve to the safe side of the gate. The Jarl called it a signal to the enemy. My daughter tied the first one.",
};
export const items = {};
function item(id, name, grade, slot, info) {
  items[id] = { id, name, grade, slot, info };
}
item("silver", "Silver arm ring", 1, "ring", "Recover stamina 10% faster.");
item(
  "whet",
  "Whetstone",
  1,
  "use",
  "Sharpen your sword for 15% more damage for one full day.",
);
item("wolf", "Wolfskin cloak", 2, "cloak", "Adds 5% damage reduction.");
item(
  "raven",
  "Raven pendant",
  2,
  "necklace",
  "Sense approaching Vikings at 18 metres instead of 12.",
);
item(
  "horn",
  "Jarl’s drinking horn",
  2,
  "passive",
  "Every tonic restores 75 health.",
);
item(
  "rage",
  "Berserker’s ring",
  3,
  "ring",
  "Deal 20% more damage below 30% health.",
);
item(
  "king",
  "Broken king’s blade",
  4,
  "material",
  "The blacksmith at Southwatch can reforge this into a tier 4 sword.",
);
item(
  "hide",
  "Troll hide",
  1,
  "material",
  "The leatherworker in Birch Hollow can line leather or mail for 5% extra protection.",
);
item(
  "tooth",
  "Troll tooth",
  2,
  "material",
  "The blacksmith at Southwatch can set it in a necklace for 10% more damage.",
);
item(
  "heart",
  "Stoneheart",
  2,
  "passive",
  "Permanently adds 5 maximum health per stone, up to 25.",
);
item(
  "night",
  "Nightstone",
  2,
  "necklace",
  "Reveals more detail in the shadows at night.",
);
item(
  "bone",
  "Forest giant’s bone",
  3,
  "material",
  "The shield maker in Stone Bay can reduce wear from heavy blocks by one. Requires 50 trust.",
);
item(
  "deep",
  "Heart of the Deepwood",
  4,
  "necklace",
  "Recover 1 health every 3 seconds after 8 seconds clear of combat.",
);
item(
  "knot",
  "The Severed Knot",
  4,
  "necklace",
  "Survive one lethal hit with 1 health. Resets at dawn.",
);
item(
  "coin",
  "The Ferryman’s Coin",
  4,
  "passive",
  "The ferryman keeps both sailing windows even on his day off. His introduction and trust rules still apply.",
);
item(
  "stone",
  "The Blue Stone",
  4,
  "keepsake",
  "A sliver of white runs through the blue, just like the stone in your hilt.",
);
item(
  "strand",
  "The Last Strand",
  4,
  "keepsake",
  "A length of tarred hemp from the gate at Ashwick. Blue wool clings to the cut end.",
);
item("fang", "Fang necklace", 2, "necklace", "Deal 10% more sword damage.");
item(
  "lining",
  "Trollhide lining",
  1,
  "passive",
  "Your armor absorbs an extra 5% damage.",
);
item(
  "rim",
  "Bone binding",
  3,
  "passive",
  "Heavy blocks cost one less durability.",
);
item(
  "crown",
  "King’s sword",
  4,
  "passive",
  "Tier 4 steel with a royal blue fuller and gilded guard.",
);

export const recipes = {
  hide: "lining",
  tooth: "fang",
  bone: "rim",
  king: "crown",
};
export const freshGear = () => ({
  owned: [],
  viking: false,
  ring: null,
  necklace: null,
  cloak: null,
  stones: 0,
  whet: 0,
  edge: 0,
  rescue: -1,
});
export const maxStones = 5;
export const dropIds = Object.keys(items).filter(
  (id) => !Object.values(recipes).includes(id),
);
export function validGear(g) {
  const integer = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
  return (
    !!g &&
    typeof g.viking === "boolean" &&
    Array.isArray(g.owned) &&
    g.owned.length <= dropIds.length &&
    new Set(g.owned).size === g.owned.length &&
    g.owned.every(
      (id) =>
        typeof id === "string" &&
        Object.hasOwn(items, id) &&
        (!recipes[id] || !g.owned.includes(recipes[id])),
    ) &&
    slots.every(
      (slot) =>
        g[slot] === null ||
        (g.owned.includes(g[slot]) && items[g[slot]].slot === slot),
    ) &&
    integer(g.stones, 0, maxStones) &&
    integer(g.whet, 0, 1e9) &&
    integer(g.rescue, -1, 1e10) &&
    Number.isFinite(g.edge) &&
    g.edge >= 0 &&
    g.edge <= 1e10 &&
    g.owned.includes("heart") === g.stones > 0 &&
    g.owned.includes("whet") === g.whet > 0
  );
}
export function receive(g, id) {
  if (id === "heart") g.stones = Math.min(maxStones, g.stones + 1);
  if (id === "whet") g.whet++;
  if (!g.owned.includes(id)) g.owned.push(id);
}
export function forgeTreasure(g, id) {
  const i = g.owned.indexOf(id);
  if (i < 0 || !recipes[id]) throw Error("Missing crafting material");
  g.owned[i] = recipes[id];
}
export function dropChance(level, troll) {
  if (troll) return level >= 8 ? 0.5 : 0.35;
  return level >= 11
    ? 0.2
    : level >= 8
      ? 0.15
      : level >= 5
        ? 0.1
        : level >= 3
          ? 0.05
          : 0.02;
}
const bySource = [
  [
    ["silver", "whet"],
    ["wolf", "raven", "horn"],
    ["rage"],
    ["king", "knot", "coin", "stone", "strand"],
  ],
  [
    ["hide"],
    ["tooth", "heart", "night"],
    ["bone"],
    ["deep", "knot", "coin", "stone", "strand"],
  ],
];
// The legendary roll is separate so completing the lower tiers cannot inflate it.
export function specialDrop(level, troll, gear, pending, random = Math.random) {
  if (random() >= dropChance(level, troll)) return null;
  const pool = bySource[+troll];
  const available = (id) =>
    id === "whet" ||
    (id === "heart"
      ? gear.stones + pending.filter((d) => d.kind === id).length < maxStones
      : !gear.owned.includes(id) &&
        !gear.owned.includes(recipes[id]) &&
        !pending.some((d) => d.kind === id));
  const grade = random();
  const start = grade < 0.04 ? 3 : grade < 0.16 ? 2 : grade < 0.55 ? 1 : 0;
  for (const i of new Set([start, 0, 1, 2])) {
    const list = pool[i].filter(available);
    if (list.length) return list[Math.floor(random() * list.length)];
  }
  // A fully equipped troll hunter can still sharpen a blade.
  return "whet";
}
