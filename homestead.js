// Only the garden and creel use wall time. Each clock advances on collection.
export const homeX = 5.5,
  homeZ = 14.5;
export const yard = (x, z) => x >= 0.5 && x <= 9.5 && z >= 8 && z <= 18.5;
export const jetty = (x, z) =>
  x > 9.4 && x < 12.65 && Math.abs(z - homeZ) < 0.92;
import {
  stores,
  plans,
  construct,
  affordable,
  label,
  reserved,
  contribute,
  fullHome,
  validDeposits,
} from "./economy.mjs";
import { art } from "./market";
export const projects = [
  [
    "Make a shelter",
    "Patch the roof and fill the straw mattress. You can rest here for free after this repair.",
  ],
  ["Storage chest", "Stow supplies and hacksilver."],
  ["Stone hearth", "Cook two fish into a healing tonic."],
  ["Barley garden", "One loaf every 6 real hours, up to four."],
  ["Fishing creel", "One fish every 8 real hours, up to three."],
  [
    "Trophy wall",
    "Hang a pair of painted shields and display your Viking victories.",
  ],
  [
    "Clear the old trail",
    "Cut back the grass, lay stones to the main road and hang a lantern.",
  ],
  [
    "Roof & walls",
    "Fit fresh oak boards, close the gaps in the roof and replace the boarded windows.",
  ],
  [
    "Furnishings",
    "Set a table with stools and stock the shelves with bowls and clay jugs.",
  ],
  [
    "Comfortable bed",
    "Carve a headboard and add a thick fur cover and pillows.",
  ],
  [
    "Woven textiles",
    "Lay a wool runner and hang patterned curtains and tapestries.",
  ],
  [
    "Exterior lighting",
    "Hang two iron lanterns to light the doorway at night.",
  ],
  [
    "Stone foundation",
    "Face the footings with dressed stone and set a cut stone doorstep.",
  ],
  [
    "Garden fence",
    "Build a low split-rail fence with flower beds around the barley patch.",
  ],
  [
    "Painted woodwork",
    "Paint the gables and doorposts in deep blue with gold knotwork.",
  ],
  [
    "Front porch",
    "Build a covered timber porch with a bench overlooking the trail.",
  ],
];
const titles = [
  "Abandoned Cottage",
  "Humble Shelter",
  "Weathered Cottage",
  "Comfortable Homestead",
  "Fine Norse Residence",
  "Hall of the Rope-Cutter",
];
export function statusOf(built) {
  const count = projects.reduce(
    (n, _, i) => n + Number(!!(built & (1 << i))),
    0,
  );
  const percent = Math.round((100 * count) / projects.length);
  const rank = count ? 1 + Math.floor((4 * count) / projects.length) : 0;
  return { count, percent, rank, title: titles[rank] };
}
export function homeRemark(built, id) {
  if (!built) return "";
  const { rank } = statusOf(built);
  const lines = [
    [],
    [
      "That roof patch should keep the worst of the rain off your bed.",
      "I saw the weeds pulled from your doorway. Someone lives at Rope’s End again.",
    ],
    [
      "Saw the work you’ve done by the water. I’d sooner sleep there than in the hall with those snorers.",
      "Aye, I remember when the wind used to howl straight through Rope’s End.",
    ],
    [
      "Half the village has a suggestion for your place. Don’t let them near it with an axe.",
      "My mother says she’d trade our house for that little cottage of yours.",
    ],
    [
      "Rope’s End is the first thing my boy looks for when we row in.",
      "You’ve made a fine home of those old timbers. Hard to believe we nearly used them for firewood.",
    ],
    [
      "The children call it the Hall of the Rope-Cutter now. The name’s stuck.",
      "No jarl built that hall. I remember the first boards you carried home.",
    ],
  ];
  return lines[rank][id % 2];
}
// The original purchase already included the good roof, bed, lamps, rug and paint.
export function upgradeHome(h) {
  if (
    !h ||
    typeof h !== "object" ||
    h.deposits !== undefined ||
    !Number.isInteger(h.built) ||
    h.built < 0 ||
    h.built > 127
  )
    return;
  h.deposits = {};
  if (h.built & 1) h.built |= 128 | 512 | 1024 | 2048 | 16384;
}
export const emptyHome = () => ({
  built: 0,
  deposits: {},
  stock: stores.map(() => 0),
  garden: 0,
  trap: 0,
});
export function validHome(h) {
  if (
    !h ||
    !Number.isInteger(h.built) ||
    h.built < 0 ||
    h.built > fullHome ||
    !validDeposits(h) ||
    (h.built && !(h.built & 1))
  )
    return false;
  if (
    !Array.isArray(h.stock) ||
    h.stock.length !== stores.length ||
    !h.stock.every(
      (n) => Number.isInteger(n) && n >= 0 && n <= (h.built & 2 ? 99 : 0),
    )
  )
    return false;
  return [
    ["garden", 8],
    ["trap", 16],
  ].every(([key, bit]) =>
    h.built & bit
      ? Number.isSafeInteger(h[key]) && h[key] > 0 && h[key] <= 8640000000000000
      : h[key] === 0,
  );
}
export function production(h, key, now = Date.now()) {
  const cap = key === "garden" ? 4 : 3,
    period = 86400000 / cap;
  const elapsed = Math.max(0, now - h[key]);
  const count = h[key] ? Math.min(cap, Math.floor(elapsed / period)) : 0;
  const wait = Math.ceil((period - (elapsed % period)) / 60000);
  return {
    count,
    cap,
    percent: h[key] ? Math.min(100, Math.floor((100 * elapsed) / period)) : 0,
    wait: Math.floor(wait / 60) + "h " + (wait % 60) + "m",
    next: count === cap ? now : h[key] + count * period,
  };
}
// Paused menus have no frame loop. Wake only when the next displayed
// minute (or the next item) changes. Keep focus and scroll position intact.
let outputTimer;
export function stopProductionClock() {
  clearTimeout(outputTimer);
}
export function refreshProduction(p, h) {
  stopProductionClock();
  if (document.hidden || p.closest("[hidden]")) return;
  const now = Date.now();
  let delay = Infinity;
  for (const el of p.querySelectorAll("[data-output]")) {
    const key = el.dataset.output;
    if (!h?.[key]) continue;
    const { count, cap, percent, wait } = production(h, key, now);
    if (el.tagName === "BUTTON") {
      el.textContent =
        (key === "garden" ? "Harvest bread" : "Collect fish") +
        " · " +
        count +
        "/" +
        cap +
        (count ? "" : " · " + wait);
      el.disabled = !count;
      if (count === cap) continue;
    } else {
      el.querySelector("i").style.width = percent + "%";
      el.querySelector("span").textContent = count
        ? "Ready at Rope’s End"
        : wait + " left";
      if (count) continue;
    }
    const elapsed = Math.max(0, now - h[key]);
    delay = Math.min(
      delay,
      (count ? 86400000 / cap : 60000) -
        (elapsed % (count ? 86400000 / cap : 60000)),
    );
  }
  if (isFinite(delay))
    outputTimer = setTimeout(() => refreshProduction(p, h), delay + 10);
}
export function homePrompt(h, { x, z }) {
  const dx = Math.abs(x - homeX);
  if (dx < 1.7 && z >= 9 && z <= 11.8)
    return h.built ? "Rope’s End · Home" : "Inspect abandoned cottage";
  if (dx < 2.55 && z > 11.8 && z < 17.35)
    return h.built ? "Manage homestead" : "Restore cottage";
  if (h.built && z > 12.4 && z < 16.6) {
    if (x >= 8.3 && x <= 12.7)
      return h.built & 16 ? "Check creel" : "Build fishing creel";
    if (x >= 0 && x <= 2.7)
      return h.built & 8 ? "Check barley" : "Plant barley";
  }
  return "";
}
export function homeBed(h, { x, z }) {
  return !!(h.built & 1) && x > 4.08 && x < 5.31 && z > 14.15 && z < 16.86;
}
// Small pixel silhouettes for the project picker, using a shared palette.
const badges = [
  "    Y   /   YYY  /  YWWYY / YWWWWYY/BYYYYYYB/ BWTWTB / BW  WB / TTTTTT ",
  "        / BBBBBB /BWWWWWWB/BWWWWWWB/YYYYYYYY/BWWYYWWB/BWWBBWWB/ TTTTTT ",
  "   SS   /   SS   / SSSSSS / S  R S / S RY S / SRYYRS /SYYYYYYS/SSSSSSSS",
  "  Y  Y  / YYY YY /  Y YY  / YYY YG /  Y GG  / GGGGGG / BWWWWB /  BBBB  ",
  "        /     BB / GG BBR /GSGGGG  /GSYGGGGG/GGGGGG  / GG   G /        ",
  " YYYYYY /YRRYYRRY/YRRYGRRY/YGGYYGGY/YRRYYRRY/ YRYYRY /  YYYY  /   YY   ",
  "      Y /     WRW/     WRW/    BBYB/ SS   B /   SS B / SS   B /SSSS  B ",
  "    Y   /   GGG  /  GGGGG / GGGGGGG/BWWWWWWB/ WYSYYW / WWSWWB / SSSSSS ",
  "    R   /    Y Y /  TYTTY /WWWWWWWW/ W    W / W   TWT/ W    W /        ",
  "       B/       B/    TTTB/BGGGTSTB/BYYYYYYB/BWWWWWWB/B      B/        ",
  " BBBBBB / RYRRRY / RRYRYR / RRYRYR / RYRYRR / RRYRYR / YYYYYY / Y YY Y ",
  "  BBBB  /   TT   /  TTTT  /  YWWY  /  YRRY  /  YYYY  /  TTTT  /   TT   ",
  "        /        /SSS SSS /TTTTTTTT/S SSS SS/TTTTTTTT/SSS SSSS/TTTTTTTT",
  " W    W / W    W /WWWWWWWW/ B R  B / B G  B /WWWWWWWW/ B Y  B / GGGGGG ",
  "  GGGG  / GYYYYG /GYGGGGYG/GYGYGGYG/GYGGYGYG/GYGGGGYG/ GYYYYG /  GGGG  ",
  "   BB   /  WWBB  / YYYYBB /BBBBBBBB/ W    W / W  WWW / W  B W /WWWWWWWW",
];
function badge(i) {
  const colors = {
    T: "#34252a",
    B: "#885035",
    W: "#cc9057",
    G: "#61b9a7",
    S: "#bbc4bf",
    R: "#de5c38",
    Y: "#ffcf6a",
  };
  return (
    '<svg aria-hidden="true" viewBox="0 0 8 8" shape-rendering="crispEdges">' +
    badges[i]
      .split("/")
      .map((row, y) =>
        [...row]
          .map((v, x) =>
            v === " "
              ? ""
              : '<rect x="' +
                x +
                '" y="' +
                y +
                '" width="1" height="1" fill="' +
                colors[v] +
                '"/>',
          )
          .join(""),
      )
      .join("") +
    "</svg>"
  );
}
export function showHome(
  p,
  h,
  bag,
  kills,
  commit,
  close,
  purse,
  firstHarvest,
  page = "home",
  message = "",
) {
  const built = h.built,
    { count, percent, title } = statusOf(built);
  const project = typeof page === "number",
    index = built ? page : 0;
  const render = (tab, msg) =>
    showHome(p, h, bag, kills, commit, close, purse, firstHarvest, tab, msg);
  const change = (msg, tab = page) => {
    const scroll = p.scrollTop;
    commit(bag);
    render(tab, msg);
    if (tab === page) p.scrollTop = scroll;
  };
  const button = (label, fn, disabled = false, parent = p) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.disabled = disabled;
    b.onclick = () => {
      if (
        !b.disabled &&
        !p.closest("[hidden]") &&
        p.contains(b) &&
        h.built === built
      )
        fn();
    };
    parent.append(b);
    return b;
  };
  const add = (html) => p.insertAdjacentHTML("beforeend", html);
  p.dataset.cottage = project ? "project" : page;
  p.innerHTML =
    '<div class="homeKicker">◆ &nbsp; ' +
    title +
    " &nbsp; ◆</div><h1>Rope’s End</h1>" +
    '<div class="homeRank"><span>' +
    percent +
    "% restored</span><span>" +
    count +
    " / " +
    projects.length +
    " projects</span></div>" +
    '<div class="gauge gold homeGauge"><i style="width:' +
    percent +
    '%"></i></div>';
  if (message) add('<div class="homeNote" role="status">' + message + "</div>");
  if (!built)
    add(
      '<p class="homeStory">Blue wool still hangs from the lintel. Look for cut logs and iron ore south of Raven’s Rest.</p>',
    );
  const foot = document.createElement("footer");
  if (page === "chest") {
    add(purse(bag, stores));
    add(
      "<p>Store up to 99 of each supply here. Crafting uses what you carry.</p>",
    );
    stores.forEach((name, i) => {
      add(
        '<div class="storeRow"><b>' +
          label(name) +
          " · " +
          h.stock[i] +
          "</b></div>",
      );
      const row = p.lastElementChild;
      for (const n of [1, -1])
        button(
          n > 0 ? "Store" : "Take",
          () => {
            h.stock[i] += n;
            bag[name] -= n;
            change("");
          },
          n > 0 ? !bag[name] || h.stock[i] >= 99 : !h.stock[i],
          row,
        );
    });
    button("Back to Rope’s End", () => render("home"));
  } else if (project || !built) {
    const [name, desc] = projects[index],
      cost = Object.entries(plans[index]);
    add(
      '<section class="projectCard"><strong>' +
        badge(index) +
        name +
        "</strong><small>" +
        desc +
        "</small></section>",
    );
    add(
      '<div class="supplyHead"><span>Materials</span><span>In pack</span><span>Set aside</span></div>',
    );
    let canDeposit = false;
    for (const [k, n] of cost) {
      const saved = reserved(h, index, k);
      const room = Math.min(bag[k], n - saved);
      const labelText = k === "seeds" ? "Seeds" : label(k);
      canDeposit ||= room > 0;

      add(
        '<div class="supplyRow"><span>' +
          art(k) +
          labelText +
          "</span><b>" +
          bag[k] +
          "</b></div>",
      );
      const row = p.lastElementChild;
      function step(amount) {
        if (contribute(h, index, bag, k, amount)) change("");
      }
      button("−", () => step(-1), !saved, row).setAttribute(
        "aria-label",
        "Return one " + label(k),
      );
      row.insertAdjacentHTML(
        "beforeend",
        '<b class="' +
          (saved === n ? "funded" : "") +
          '">' +
          saved +
          " / " +
          n +
          "</b>",
      );
      button("+", () => step(1), !room, row).setAttribute(
        "aria-label",
        "Deposit one " + label(k),
      );
    }
    button(
      "Deposit available",
      () => {
        for (const [k, n] of cost)
          contribute(
            h,
            index,
            bag,
            k,
            Math.min(bag[k], n - reserved(h, index, k)),
          );
        change("");
      },
      !canDeposit,
    );
    add(
      '<small class="homeHelp">Use + or − to set supplies aside or take them back. Building uses these first, then your pack.</small>',
    );
    const ready = affordable(h, index, bag);
    foot.className = "buildActions";
    if (built)
      button(
        "Back",
        () => render(index < 8 ? "projects" : "finishes"),
        false,
        foot,
      );
    else button("Leave", close, false, foot);
    const build = button(
      index ? "Build now" : "Restore · 4 timber + 1 iron",
      () => {
        if (construct(h, index, bag)) commit(bag, index);
      },
      !ready,
      foot,
    );
    build.className = "buildNow";
  } else {
    add('<nav class="homeTabs"></nav>');
    const tabs = p.lastElementChild;
    for (const [key, name] of [
      ["home", "Home"],
      ["projects", "Projects"],
      ["finishes", "Finishes"],
    ]) {
      const b = button(name, () => render(key), false, tabs);
      b.setAttribute("aria-pressed", key === page);
    }
    if (page === "home") {
      add(
        '<section class="homeIntro"><strong>' +
          badge(0) +
          "Your homestead</strong><small>Rest beside your bed" +
          (built & 32 ? " · " + kills + " Vikings slain" : "") +
          "</small></section>",
      );
      if (built !== fullHome) {
        const next = plans.map((_, i) => i).filter((i) => !(built & (1 << i)));
        const saved = next.filter((i) => h.deposits[i]);
        const ready = next.filter((i) => affordable(h, i, bag));
        const focus = ready[0] ?? saved[0];
        if (focus !== undefined)
          button(
            (ready.length ? "Ready to build · " : "Continue · ") +
              projects[focus][0],
            () => render(focus),
          ).className = "homeFocus";
        else
          button("Plan improvements", () =>
            render(next[0] < 8 ? "projects" : "finishes"),
          ).className = "homeFocus";
      } else
        add(
          '<div class="homeNote">Every beam, stone and stitch is in place.</div>',
        );
      if (built & 2) button("Open storage chest", () => render("chest"));
      if (built & 4)
        button(
          "Brew tonic · 2 fish",
          () => {
            bag.fish -= 2;
            bag.tonic++;
            change("Brewed one healing tonic.");
          },
          bag.fish < 2,
        );
      for (const key of ["garden", "trap"])
        if (h[key]) {
          const garden = key === "garden";
          button(
            "",
            () => {
              const ready = production(h, key);
              if (!ready.count) return render("home");
              bag[garden ? "bread" : "fish"] += ready.count;
              h[key] = ready.next;
              const first = firstHarvest(garden ? "harvest" : "catch", ready.count);
              change(
                "Collected " +
                  ready.count +
                  (garden ? " bread." : " fish.") +
                  (first
                    ? garden
                      ? "  ◆  Deed earned · First harvest"
                      : "  ◆  Deed earned · First catch"
                    : ""),
              );
            },
            true,
          ).dataset.output = key;
        }
      if (built & 24)
        add(
          "<small>Barley and fish accumulate while you’re away. Resting skips game time only.</small>",
        );
    } else {
      const indexes =
        page === "projects"
          ? [6, 1, 2, 3, 4, 5, 7]
          : [8, 9, 10, 11, 12, 13, 14, 15];
      for (const i of indexes) {
        const finished = !!(built & (1 << i)),
          ready = affordable(h, i, bag);
        const cost = Object.entries(plans[i]);
        const saved = cost.reduce((sum, [k]) => sum + reserved(h, i, k), 0);
        const total = cost.reduce((sum, [, n]) => sum + n, 0);
        const text = finished
          ? "Finished"
          : ready
            ? "Ready to build"
            : saved
              ? saved + " / " + total + " set aside"
              : projects[i][1].split(".")[0];
        const b = button("", () => render(i), finished);
        b.className =
          "homeProject" + (finished ? " complete" : ready ? " ready" : "");
        b.dataset.job = i;
        b.innerHTML =
          badge(i) +
          "<span>" +
          projects[i][0] +
          "<small>" +
          text +
          "</small></span><b>" +
          (finished ? "✓" : "›") +
          "</b>";
      }
    }
  }
  p.append(foot);
  if (!foot.childElementCount)
    button("Return to island", close, false, foot).className = "resume";
  p.scrollTop = 0;
  refreshProduction(p, h);
}
