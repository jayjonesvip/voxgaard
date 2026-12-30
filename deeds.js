import { refreshProduction } from "./homestead";
import { fullHome } from "./economy.mjs";
import { townsfolk } from "./people.js";
import { towns, campMask } from "./layout.mjs";
import { forgeX, forgeZ } from "./wilds.mjs";

const villages = [...towns, [forgeX, forgeZ, "Southwatch"]];
const sections = [
  [
    "Villages",
    "map",
    villages.map(([, , name], i) => ["town" + i, "Visit " + name]),
  ],
  [
    "Steel & courage",
    "blade",
    [
      ["viking", "Defeat a Viking"],
      ["raid", "Stop a village raid"],
      ["troll", "Slay the Last Troll"],
      ["wolf", "Defeat a wolf"],
      ["bear", "Bring down a bear"],
    ],
  ],
  [
    "Life on the island",
    "people",
    [
      ["return", "Reopen Voxgaard and continue playing"],
      ["rat", "Kill a rat"],
      ["snake", "Kill a snake"],
      ["fish", "Steal a hanging fish"],
      ["crate", "Smash a Viking crate"],
      ["trust", "Earn 85 trust"],
    ],
  ],
  [
    "Rope’s End",
    "hearth",
    [
      ["home", "Restore your homestead"],
      ["sleep", "Sleep in your own bed"],
      ["barley", "Plant a barley garden"],
      ["harvest", "Harvest your first loaf of barley bread"],
      ["creel", "Build a fishing creel"],
      ["catch", "Collect your first fish from the creel"],
      ["complete", "Finish every home upgrade"],
    ],
  ],
  [
    "Craft & discovery",
    "book",
    [
      ["sword", "Have your sword reforged"],
      ["shield", "Upgrade your shield"],
      ["armor", "Have armor made"],
      ["stones", "Find the Still Stones"],
      ["island", "Visit Skarvik"],
      ["draugr", "Defeat the draugr on Skarvik"],
    ],
  ],
];
const beforeHarvest = (key) =>
  key !== "harvest" && key !== "catch" && key !== "return";
const original = sections
  .flatMap(([, , rows]) => rows.map(([key]) => key))
  .filter(beforeHarvest);
sections.push(
  [
    "Warrior’s path",
    "blade",
    [
      ["lv5", "Reach level 5"],
      ["lv10", "Reach level 10"],
      ["lv20", "Reach level 20"],
      ["master", "Reforge the King’s sword"],
      ["mail", "Wear chainmail"],
      ["mend", "Repair your shield"],
    ],
  ],
  [
    "Island stories",
    "horn",
    [
      ["faces", "Talk to the townsfolk"],
      ["mount", "Mount the troll’s head"],
      ["round", "Visit the pub during morning drinks"],
      ["mead", "Drink at the Crooked Horn"],
      ["brawl", "Defeat all three pub Vikings in one morning"],
    ],
  ],
);
const keys = new Set(sections.flatMap(([, , rows]) => rows.map(([k]) => k)));
export const validDeeds = (rows) =>
  rows === undefined ||
  (Array.isArray(rows) &&
    rows.length <= keys.size &&
    new Set(rows).size === rows.length &&
    rows.every((k) => keys.has(k)));
// Older journals did not track returning. The 37-deed version also lacked harvests.
export const deedCount = keys.size;
export function earnedPreviousTitle(state) {
  if (state.deedCount !== undefined || !Array.isArray(state.deeds))
    return false;
  return [...keys].every(
    (key) =>
      key === "return" ||
      (state.homestead?.deposits === undefined && !beforeHarvest(key)) ||
      state.deeds.includes(key),
  );
}
const legend = "Legend of Voxgaard";
export function journal(changed) {
  let legacy = false,
    met = 0,
    level = 1;
  function progress(k, home) {
    if (!done.has(k) && (k === "harvest" || k === "catch")) {
      const field = k === "harvest" ? "garden" : "trap";
      if (!home?.[field])
        return (
          '<div class="deedProgress">' +
          (field === "garden"
            ? "6 real hours after planting"
            : "8 real hours after building") +
          "</div>"
        );
      return (
        '<div class="deedProgress" data-output="' +
        field +
        '"><div class="gauge gold"><i></i></div><span></span></div>'
      );
    }
    const target =
      k === "faces"
        ? townsfolk.length
        : k.startsWith("lv")
          ? Number(k.slice(2))
          : 0;
    if (!target) return "";
    const n = done.has(k)
      ? target
      : Math.min(target, k === "faces" ? met : level);
    const pc = Math.round((100 * n) / target);
    return (
      '<div class="deedProgress"><div class="gauge gold"><i style="width:' +
      pc +
      '%"></i></div><span>' +
      n +
      " / " +
      target +
      " · " +
      pc +
      "%</span></div>"
    );
  }
  const percent = () => Math.round((100 * done.size) / keys.size);
  const tier = () => Math.floor((4 * done.size) / keys.size);
  let announced = 0,
    remaining = 0;
  function resetCelebrations(banner) {
    announced = tier();
    remaining = 0;
    banner.hidden = true;
  }
  function celebrate(dt, busy, banner, audio) {
    if (dt <= 0) return;
    if (remaining > 0) {
      if (busy) {
        banner.hidden = true;
        return;
      }
      remaining -= dt;
      banner.hidden = remaining <= 0;
      return;
    }
    if (busy || announced >= tier()) return;
    const milestone = ++announced * 25;
    const final = milestone === 100;
    remaining = final ? 4 : 2.7;
    banner.innerHTML =
      "<strong>" +
      (final ? legend : "Deeds") +
      "</strong><span>" +
      milestone +
      "% complete" +
      (final ? " · Title earned" : "") +
      "</span>";
    banner.hidden = false;
    // A single bell strike with a shorter, bright overtone.
    audio.tone(784, 782, 1.15, 0.095);
    audio.tone(2115, 2108, 0.38, 0.029);
    if (final) audio.tone(392, 391, 1.65, 0.085);
  }
  function title() {
    return legacy || done.size === keys.size
      ? '<div class="legendTitle">' + legend + "</div>"
      : "";
  }
  const done = new Set();
  function mark(k) {
    if (!keys.has(k) || done.has(k)) return;
    done.add(k);
    changed();
  }
  function visit(x, z) {
    for (let i = 0; i < villages.length; i++) {
      const [u, v] = villages[i];
      if ((x - u) ** 2 + (z - v) ** 2 < 100) mark("town" + i);
    }
  }
  // These milestones can also be inferred from a pre-journal save.
  function record({
    level: lv,
    met: names,
    blade,
    shieldTier,
    armor,
    trust,
    homestead,
    passage,
    kills,
    takenFish,
    brokenCrates,
    repairedCrates,
    troll,
    village,
  }) {
    level = lv || 1;
    met = townsfolk.filter((name) => names?.includes(name)).length;
    if (met === townsfolk.length) mark("faces");
    for (const n of [5, 10, 20]) if (level >= n) mark("lv" + n);
    if (blade >= 4) mark("master");
    if (armor >= 3) mark("mail");
    if (troll?.health === 0) mark("troll");
    if (kills > Number(!!passage?.slain)) mark("viking");
    if (takenFish || passage?.taken & 16) mark("fish");
    if ((brokenCrates | repairedCrates) & campMask) mark("crate");
    if (troll?.delay > 0) mark("troll");
    if (village?.defenses) mark("raid");
    if (trust >= 85) mark("trust");
    if (blade > 1) mark("sword");
    if (shieldTier > 1) mark("shield");
    if (armor > 0) mark("armor");
    const built = homestead?.built || 0;
    if (built & 1) mark("home");
    if (built & 8) mark("barley");
    if (built & 16) mark("creel");
    if (built === fullHome) mark("complete");
    if (
      (passage?.island && !passage.ride) ||
      passage?.back ||
      passage?.taken ||
      passage?.slain
    )
      mark("island");
    if (passage?.slain) mark("draugr");
  }
  function restore(state) {
    done.clear();
    for (const k of state.deeds ?? []) done.add(k);
    legacy = state.legacyLegend ?? original.every((k) => done.has(k));
    record(state);
  }
  function show(panel, icon, home) {
    panel.dataset.sheet = "deeds";
    panel.innerHTML =
      '<h1>Deeds</h1><section class="sheetBody">' +
      title() +
      '<div class="deedTotal"><strong>' +
      percent() +
      "% Complete</strong><span>" +
      done.size +
      " / " +
      keys.size +
      '</span></div><div class="gauge gold"><i style="width:' +
      (100 * done.size) / keys.size +
      '%"></i></div>' +
      sections
        .map(([title, symbol, rows]) => {
          const count = rows.filter(([k]) => done.has(k)).length;
          return (
            "<h2>" +
            icon(symbol) +
            title +
            (count === rows.length
              ? '<small class="finished" aria-label="Completed">'
              : "<small>") +
            count +
            " / " +
            rows.length +
            "</small></h2><ul>" +
            rows
              .map(
                ([k, label]) =>
                  '<li data-deed="' +
                  k +
                  '" class="' +
                  (done.has(k) ? "earned" : "") +
                  '"><i role="img" aria-label="' +
                  (done.has(k) ? "Completed" : "Incomplete") +
                  '"></i>' +
                  '<div style="flex:1">' +
                  label +
                  progress(k, home) +
                  "</div>" +
                  "</li>",
              )
              .join("") +
            "</ul>"
          );
        })
        .join("") +
      "</section>";
    refreshProduction(panel, home);
  }
  return {
    mark,
    has: (k) => done.has(k),
    get legacy() {
      return legacy;
    },
    visit,
    show,
    restore,
    record,
    percent,
    title,
    celebrate,
    resetCelebrations,
    snapshot: () => [...done],
  };
}
