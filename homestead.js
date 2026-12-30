// Only the garden and creel use wall time. Each clock advances on collection.
export const homeX = 5.5,
  homeZ = 14.5;
export const yard = (x, z) => x >= 0.5 && x <= 9.5 && z >= 8 && z <= 18.5;
export const jetty = (x, z) =>
  x > 9.4 && x < 12.65 && Math.abs(z - homeZ) < 0.92;
const stores = ["iron", "bread", "tonic", "fish"];
export const projects = [
  [
    "roof",
    "Rebuild the cottage",
    "Patch the turf roof, mend the bed and make this your home.",
    2,
  ],
  ["chest", "Storage chest", "Stow iron, bread, tonics and fish.", 3],
  ["fire", "Stone hearth", "Cook two fish into a healing tonic.", 4],
  ["garden", "Barley garden", "One loaf every 6 real hours, up to four.", 5],
  ["trap", "Fishing creel", "One fish every 8 real hours, up to three.", 5],
  [
    "hall",
    "Trophy wall",
    "Hang a pair of painted shields and display your Viking victories.",
    6,
  ],
  [
    "path",
    "Clear the old trail",
    "Cut back the grass, lay stones to the main road and hang a lantern.",
    2,
  ],
];
export const emptyHome = () => ({
  built: 0,
  stock: [0, 0, 0, 0],
  garden: 0,
  trap: 0,
});
export function validHome(h) {
  if (
    !h ||
    !Number.isInteger(h.built) ||
    h.built < 0 ||
    h.built > 127 ||
    (h.built && !(h.built & 1))
  )
    return false;
  if (
    !Array.isArray(h.stock) ||
    h.stock.length !== 4 ||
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
    wait: Math.floor(wait / 60) + "h " + (wait % 60) + "m",
    next: count === cap ? now : h[key] + count * period,
  };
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
export function showHome(
  p,
  h,
  bag,
  kills,
  commit,
  close,
  page = "home",
  message = "",
) {
  p.dataset.cottage = page;
  const render = (tab, msg) =>
    showHome(p, h, bag, kills, commit, close, tab, msg);
  const change = (msg, tab = page) => {
    commit(bag, msg);
    render(tab, msg);
  };
  const button = (label, fn, disabled = false, parent = p) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.disabled = disabled;
    b.onclick = () => {
      if (!b.disabled && p.contains(b)) fn();
    };
    parent.append(b);
    return b;
  };
  const add = (html) => p.insertAdjacentHTML("beforeend", html);
  const built = h.built,
    owned = projects.filter((_, i) => built & (1 << i)).length;
  p.innerHTML =
    '<div class="homeKicker">' +
    (!built
      ? "Abandoned cottage"
      : page === "chest"
        ? "Storage chest"
        : "Your homestead") +
    "</div><h1>Rope’s End</h1>";
  add(
    '<div class="homeStock">' +
      bag.iron +
      " iron &nbsp; · &nbsp; " +
      bag.bread +
      " bread &nbsp; · &nbsp; " +
      bag.fish +
      " fish &nbsp; · &nbsp; " +
      bag.tonic +
      " tonic</div>",
  );
  if (message) add('<div class="homeNote" role="status">' + message + "</div>");
  if (!built)
    add(
      '<p class="homeStory">A length of blue wool still hangs from the lintel. Someone stacked sound timber under the eaves before they left. All it needs is iron for the nails.</p>',
    );
  if (page === "chest") {
    add(
      "<p>Store up to 99 of each supply here. Crafting uses what you carry.</p>",
    );
    stores.forEach((name, i) => {
      add(
        '<div class="storeRow"><b>' + name + " · " + h.stock[i] + "</b></div>",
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
  } else {
    if (built) {
      add(
        '<div class="homeRank">' +
          owned +
          " / 7 improvements &nbsp; · &nbsp; " +
          (built & 32 ? kills + " Vikings slain" : "Rest beside the bed") +
          "</div>",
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
          const { count, cap, wait } = production(h, key);
          const garden = key === "garden";
          button(
            (garden ? "Harvest bread" : "Collect fish") +
              " · " +
              count +
              "/" +
              cap +
              (count ? "" : " · " + wait),
            () => {
              const ready = production(h, key);
              if (!ready.count) return render("home");
              bag[garden ? "bread" : "fish"] += ready.count;
              h[key] = ready.next;
              change(
                "Collected " + ready.count + (garden ? " bread." : " fish."),
              );
            },
            !count,
          );
        }
      if (built & 24)
        add(
          "<small>Barley and fish accumulate while you’re away. Resting skips game time only.</small>",
        );
    }
    for (const i of [0, 6, 1, 2, 3, 4, 5]) {
      const [key, title, desc, price] = projects[i];
      if (built & (1 << i) || (!built && i)) continue;
      add(
        "<section><strong>" +
          title +
          "</strong><small>" +
          desc +
          "</small></section>",
      );
      button(
        (i === 0 ? "Restore" : "Build") + " · " + price + " iron",
        () => {
          if (h.built !== built || bag.iron < price) return;
          bag.iron -= price;
          h.built |= 1 << i;
          if (key === "garden" || key === "trap") h[key] = Date.now();
          change(i ? title + " complete." : "Rope’s End is yours. At last, a place to call home.");
        },
        bag.iron < price,
        p.lastElementChild,
      );
    }
  }
  const foot = document.createElement("footer");
  p.append(foot);
  button("Return to island", close, false, foot).className = "resume";
  p.scrollTop = 0;
}
