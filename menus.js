import { icon } from "./icons";

// Shared in-game panels. The footer stays within reach while the contents scroll.
export function sheet(
  panel,
  kind,
  title,
  { level, hp, cap, xp, next, base, stats },
) {
  panel.dataset.sheet = kind;
  panel.innerHTML = `<h1>${title}</h1>
 <section class="sheetBody">
 <div class="playerCard">
   <div class="levelSeal"><span>Level</span>${level}</div>
   <div class="vitals">
    <div>${icon("heart")}${hp} / ${cap} health<span>${xp} XP total</span></div>
    <div class="gauge"><i style="width:${(hp / cap) * 100}%"></i></div>
    <div>${next - xp} XP to level ${level + 1}</div>
    <div class="gauge gold"><i style="width:${(100 * (xp - base)) / (next - base)}%"></i></div>
   </div>
 </div>
 <div class="counts">${stats.map(([symbol, label]) => `<span>${icon(symbol)}${label}</span>`).join("")}</div>
 </section>`;
  return panel.querySelector(".sheetBody");
}

export function equipment(root, items) {
  root.insertAdjacentHTML(
    "beforeend",
    "<h2>Equipment</h2>" +
      items
        .map(
          ({ symbol, name, tier, stat, info, extra = "" }) =>
            `<details class="equipment" name="gear">
     <summary><span class="slot">${icon(symbol)}</span>
     <span class="gearText"><strong>${name}</strong><span>${stat}</span>${extra}</span>
     <span class="tier">Tier ${tier}</span></summary>
     <div class="recipe">${info}</div></details>`,
        )
        .join(""),
  );
}

export function provisions(root, items, full) {
  const row = document.createElement("div");
  row.className = "provisions";
  root.insertAdjacentHTML("beforeend", "<h2>Supplies</h2>");
  for (const [name, symbol, count, gain, action] of items) {
    const b = document.createElement("button");
    const effect = symbol === "hearth" ? "Full heal" : "+" + gain + " health";
    b.innerHTML = `<span>${icon(symbol)}<b>× ${count}</b></span>${name}<small>${effect}</small>`;
    b.setAttribute(
      "aria-label",
      (symbol === "horn" || symbol === "hearth" ? "Drink " : "Eat ") +
        name.toLowerCase() +
        ", " +
        count +
        " left, " +
        effect,
    );
    b.disabled = full || !count;
    b.onclick = action;
    row.append(b);
  }
  root.append(row);
}

export function action(button, symbol) {
  button.insertAdjacentHTML("afterbegin", icon(symbol));
  return button;
}

export function toggle(button, on) {
  button.className = "option";
  button.setAttribute("aria-pressed", on);
  button.insertAdjacentHTML("beforeend", `<i aria-hidden="true"></i>`);
}

export function resumeButton(panel, button) {
  button.className = "resume";
  const footer = document.createElement("footer");
  footer.append(button.textContent === "Resume" ? action(button, "play") : button);
  panel.append(footer);
}
