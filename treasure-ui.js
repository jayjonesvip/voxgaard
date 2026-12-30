import { items, grades, tints, slots, tales } from "./treasures.mjs";
import { carvings } from "./treasure-models";
import { supplyModels } from "./supplies";
const hex = (c) => "#" + c.toString(16).padStart(6, "0");
export const gradeColor = (id) => hex(tints[items[id].grade]);
const art = new Map();
// Miniature front projection of the same pieces used for world drops.
export function miniature(id) {
  if (!art.has(id)) {
    const cubes = [...(carvings[id] ?? supplyModels[id])].sort(
      (a, b) => a[2] + a[5] / 2 - b[2] - b[5] / 2,
    );
    const svg = cubes
      .map(
        ([x, y, z, w, h, d, c]) =>
          '<rect x="' +
          (x - w / 2) +
          '" y="' +
          (-y - h / 2) +
          '" width="' +
          w +
          '" height="' +
          h +
          '" fill="' +
          hex(c) +
          '"/>',
      )
      .join("");
    art.set(
      id,
      '<svg aria-hidden="true" viewBox="-9 -9 18 18">' + svg + "</svg>",
    );
  }
  return art.get(id);
}
export function slotsRow(body, g, select, title = "Relics") {
  body.insertAdjacentHTML("beforeend", "<h2>" + title + "</h2>");
  const line = document.createElement("div");
  line.className = "relicSlots";
  for (const slot of slots) {
    const id = g[slot],
      el = document.createElement("button");
    el.innerHTML =
      (id ? miniature(id) : "<i>+</i>") + "<span>" + slot + "</span>";
    el.setAttribute(
      "aria-label",
      slot + " · " + (id ? items[id].name : "Empty"),
    );
    if (id) el.style.setProperty("--tint", gradeColor(id));
    el.onclick = () => select(slot);
    line.append(el);
  }
  body.append(line);
}
export function collection(body, g, filter, choose, change, now, day) {
  slotsRow(body, g, choose, "Equipped");
  const category = filter || "all";
  const nav = document.createElement("div");
  nav.className = "relicTabs";
  for (const tab of ["all", "ring", "necklace", "cloak"]) {
    const b = document.createElement("button");
    b.textContent = tab;
    b.setAttribute("aria-pressed", tab === category);
    b.onclick = () => choose(tab);
    nav.append(b);
  }
  body.append(nav);
  const list = g.owned
    .filter((id) => category === "all" || items[id].slot === category)
    .sort((a, b) => items[b].grade - items[a].grade);
  if (!list.length)
    body.insertAdjacentHTML(
      "beforeend",
      "<p>Vikings and forest trolls sometimes leave rare finds. Walk into the glow to collect them.</p>",
    );
  if (g.edge > now)
    body.insertAdjacentHTML(
      "beforeend",
      "<p>Sharpened · +15% damage · " +
        Math.ceil(g.edge - now) +
        " seconds left</p>",
    );
  for (const id of list) {
    const { name, grade, slot, info } = items[id],
      wear = slots.includes(slot);
    const row = document.createElement("section");
    row.className = "relicRow";
    row.style.setProperty("--tint", gradeColor(id));
    const extra =
      id === "heart"
        ? " · +" + 5 * g.stones + " HP"
        : id === "whet"
          ? " × " + g.whet
          : "";
    const hint = tales[id]
      ? "<small>Cut Rope · Show an elder at 75 trust.</small>"
      : "";
    const spent = id === "knot" && g.rescue === day ? " Spent until dawn." : "";
    row.innerHTML =
      '<div class="relicArt">' +
      miniature(id) +
      "</div><div><small>" +
      grades[grade] +
      " · " +
      slot +
      "</small><strong>" +
      name +
      extra +
      "</strong>" +
      info +
      spent +
      hint +
      "</div>";
    if (wear || id === "whet") {
      const action = document.createElement("button");
      action.textContent = wear
        ? g[slot] === id
          ? "Unequip"
          : "Equip"
        : g.edge > now
          ? "Sharpened"
          : "Sharpen";
      action.disabled = id === "whet" && g.edge > now;
      action.onclick = () => change(id);
      row.append(action);
    }
    body.append(row);
  }
}
