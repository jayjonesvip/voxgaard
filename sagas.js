import { tales, items } from "./treasures.mjs";
import { stores } from "./economy.mjs";
import { dayAt, savedOffset } from "./calendar.mjs";

// Sagas are open from the start. The 40 earlier deed IDs stay independent.
export const sagas = [
  [
    "Battle honors",
    "blade",
    [
      [
        "wall",
        "Shield Wall",
        "Block 10 Viking blows in a row without losing health.",
        10,
      ],
      ["defender", "Defender of Voxgaard", "Stop 5 village raids.", 5],
      ["odds", "Against the Odds", "Defeat 3 Vikings above your level.", 3],
      [
        "untouched",
        "Untouched",
        "Defeat 5 Vikings in a row without losing health.",
        5,
      ],
      ["blood", "Blood and Iron", "Defeat 500 Vikings.", 500],
      ["guardian", "Guardian of the Realm", "Stop 25 village raids.", 25],
      ["thousand", "The Thousand Fallen", "Defeat 1,000 Vikings.", 1000],
    ],
  ],
  [
    "Tales & omens",
    "book",
    [
      [
        "ravens",
        "Raven Friend",
        "See both of Odin’s ravens together at Raven’s Rest.",
      ],
      ["golden", "Golden Fortune", "Spot the golden boar at Birch Hollow."],
      [
        "wisdom",
        "Old Wisdom",
        "Hear the shore elder’s story and both final tales from each village elder at 95 trust.",
        9,
      ],
      ["keeper", "Keeper of the Cut Rope", "Collect all 4 Cut Rope relics.", 4],
    ],
  ],
  [
    "Life in Voxgaard",
    "people",
    [
      ["trusted", "Trusted Among the People", "Reach 100 village trust.", 100],
      [
        "road",
        "The Long Road",
        "Visit all 5 villages in one island day, before midnight.",
        5,
      ],
      [
        "tongue",
        "Silver Tongue",
        "Spend 500 hacksilver in village shops.",
        500,
      ],
      [
        "wealth",
        "Wealth of a Jarl",
        "Earn 2,500 hacksilver from loot and sales.",
        2500,
      ],
      [
        "water",
        "Across the Dark Water",
        "Return from Skarvik 3 times by boat.",
        3,
      ],
    ],
  ],
  [
    "Hearth & harvest",
    "hearth",
    [
      ["angler", "Master Angler", "Collect 25 fish from your creel.", 25],
      ["baker", "Breadwinner", "Harvest 30 loaves from your garden.", 30],
      [
        "hearth",
        "A Home Worth Returning To",
        "Rest at Rope’s End 50 times.",
        50,
      ],
      [
        "faithful",
        "Faithful to Voxgaard",
        "Play on 30 different real-world days. Breaks are fine.",
        30,
      ],
    ],
  ],
];
const limits = Object.fromEntries(
  sagas.flatMap(([, , rows]) =>
    rows.filter((r) => r[3]).map(([k, , , n]) => [k, n]),
  ),
);
const counters = [
  "wall",
  "odds",
  "untouched",
  "tongue",
  "wealth",
  "water",
  "angler",
  "baker",
  "hearth",
];
const bounds = {
  ...Object.fromEntries(counters.map((k) => [k, limits[k]])),
  stories: 511,
  villages: 31,
};
const relics = Object.keys(tales);
const bits = (n) => {
  let count = 0;
  for (; n; n &= n - 1) count++;
  return count;
};
const dateId = (d) =>
  d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
function validDay(n) {
  if (!Number.isInteger(n) || n < 10000101 || n > 99991231) return false;
  return (
    dateId(
      new Date(Math.floor(n / 10000), (Math.floor(n / 100) % 100) - 1, n % 100),
    ) === n
  );
}
export function validSagaStats(state) {
  const s = state.deedStats;
  if (s === undefined) return true;
  return (
    !!s &&
    typeof s === "object" &&
    !Array.isArray(s) &&
    Object.keys(s).length === Object.keys(bounds).length + 2 &&
    Object.entries(bounds).every(
      ([k, max]) => Number.isInteger(s[k]) && s[k] >= 0 && s[k] <= max,
    ) &&
    Number.isSafeInteger(s.day) &&
    s.day >= 0 &&
    s.day <= dayAt(state.elapsedDay, savedOffset(state)) &&
    Array.isArray(s.days) &&
    s.days.length <= limits.faithful &&
    s.days.every(validDay) &&
    new Set(s.days).size === s.days.length
  );
}

const fresh = () => ({
  ...Object.fromEntries(Object.keys(bounds).map((k) => [k, 0])),
  day: 0,
  days: [],
});
export function sagaProgress(mark, changed) {
  let owned = [];
  let s = fresh(),
    derived = {};
  function check(key, n) {
    if (n >= limits[key]) mark(key);
  }
  function add(key, amount = 1) {
    if (amount <= 0 || s[key] >= limits[key]) return;
    s[key] = Math.min(limits[key], s[key] + amount);
    check(key, s[key]);
    changed();
  }
  function record(state) {
    const { passage, kills = 0, village, trust, charms } = state;
    const slain = Math.max(0, kills - Number(!!passage?.slain));
    owned = charms?.owned || [];
    derived = {
      blood: slain,
      thousand: slain,
      defender: village?.defenses || 0,
      guardian: village?.defenses || 0,
      trusted: trust || 0,
      keeper: relics.filter((id) => owned.includes(id)).length,
    };
    for (const [k, n] of Object.entries(derived)) check(k, n);
    if (passage?.introduced) story(8);
    if (state.elapsedDay !== undefined)
      rollDay(dayAt(state.elapsedDay, savedOffset(state)));
  }
  function story(i) {
    const flag = 1 << i;
    if (s.stories & flag) return;
    s.stories |= flag;
    check("wisdom", bits(s.stories));
    changed();
  }
  function rollDay(day) {
    if (day === s.day) return;
    s.day = day;
    s.villages = 0;
    changed();
  }
  function progress(k) {
    if (!limits[k]) return null;
    const n =
      k === "wisdom"
        ? bits(s.stories)
        : k === "road"
          ? bits(s.villages)
          : k === "faithful"
            ? s.days.length
            : (derived[k] ?? s[k]);
    return [Math.min(limits[k], n), limits[k]];
  }
  return {
    record,
    checklist(k, villages) {
      if (k === "road")
        return villages.map(([, , name], i) => [
          name,
          !!(s.villages & (1 << i)),
        ]);
      if (k === "keeper")
        return relics.map((id) => [items[id].name, owned.includes(id)]);
      if (k === "wisdom") {
        const lines = villages
          .slice(0, 4)
          .flatMap(([, , name], i) =>
            ["Ashwick", "Carrying Vox"].map((topic, j) => [
              name + " · " + topic,
              !!(s.stories & (1 << (i * 2 + j))),
            ]),
          );
        lines.push(["Ember Cove · The ferryman", !!(s.stories & 256)]);
        return lines;
      }
      return null;
    },
    progress,
    add,
    story,
    // Only real play counts. Never infer played dates from elapsed or offline time.
    play(now = new Date()) {
      if (s.days.length === limits.faithful) return;
      const day = dateId(now);
      if (s.days.includes(day)) return;
      s.days.push(day);
      check("faithful", s.days.length);
      changed();
    },
    village(i, day) {
      rollDay(day);
      if (s.villages & (1 << i)) return;
      s.villages |= 1 << i;
      check("road", bits(s.villages));
      changed();
    },
    hurt() {
      if (!s.wall && !s.untouched) return;
      s.wall = s.untouched = 0;
      changed();
    },
    kill(enemyLevel, playerLevel) {
      mark("viking");
      add("untouched");
      if (enemyLevel > playerLevel) add("odds");
    },
    snapshot: () => ({ ...s, days: [...s.days] }),
    restore(state) {
      if (state.deedStats)
        s = { ...state.deedStats, days: [...state.deedStats.days] };
      else {
        s = fresh();
        const home = state.homestead;
        // Credit only resources and past actions demonstrable in the save.
        s.wealth = Math.min(
          limits.wealth,
          (state.cargo?.hacksilver || 0) +
            (home?.stock?.[stores.indexOf("hacksilver")] || 0) +
            Object.values(home?.deposits || {}).reduce(
              (total, row) => total + (row.hacksilver || 0),
              0,
            ),
        );
        s.hearth = Number(state.deeds?.includes("sleep") || false);
        s.baker = Number(state.deeds?.includes("harvest") || false);
        s.angler = Number(state.deeds?.includes("catch") || false);
        s.water = Number(
          !!(
            state.passage?.back &&
            !state.passage.ride &&
            !state.passage.island
          ),
        );
      }
      for (const k of counters) check(k, s[k]);
      check("faithful", s.days.length);
      check("wisdom", bits(s.stories));
      check("road", bits(s.villages));
    },
  };
}
