import { icon } from "./icons";
import { miniature } from "./treasure-ui";
import {
  cargo,
  stores,
  label,
  merchants,
  quote,
  exchange,
  rate,
} from "./economy.mjs";
export const art = (k) =>
  cargo.includes(k) ? miniature(k) : icon(k === "tonic" ? "horn" : k);
export function purse(bag, keys = cargo) {
  return (
    '<div class="cargo">' +
    keys
      .map(
        (k) =>
          "<span>" + art(k) + "<b>" + bag[k] + "</b> " + label(k) + "</span>",
      )
      .join("") +
    "</div>"
  );
}
export function shop(p, actor, name, profession, trust, bag, commit, back) {
  p.innerHTML = "<h1>" + name + "</h1>";
  const market = document.createElement("div");
  market.className = "market";
  p.append(market);
  const discount = rate(trust);
  let sell = false;
  function draw(receipt = "") {
    const scroll = market.parentElement.scrollTop;
    const list = sell
      ? stores.filter((k) => k !== "hacksilver" && bag[k] > 0)
      : merchants[actor.id];
    market.innerHTML =
      '<div class="tradeTop"><span>' +
      profession +
      " · " +
      trust +
      " trust</span><strong>" +
      art("hacksilver") +
      bag.hacksilver +
      " hacksilver</strong></div>" +
      '<div class="tradeTabs"><button aria-pressed="' +
      !sell +
      '">Buy</button><button aria-pressed="' +
      sell +
      '">Sell</button></div>' +
      '<div class="tradeRate" role="status">' +
      (receipt ||
        (sell
          ? "Select a supply to sell one unit"
          : discount === 100
            ? "Standard prices"
            : discount > 100
              ? "Low trust · 25% markup"
              : "Trusted customer · " + (100 - discount) + "% off")) +
      "</div>";
    market.querySelectorAll(".tradeTabs button").forEach(
      (el, i) =>
        (el.onclick = () => {
          sell = !!i;
          draw();
        }),
    );
    if (!list.length)
      market.insertAdjacentHTML(
        "beforeend",
        "<p>Your pack has no supplies to sell.</p>",
      );
    for (const k of list) {
      const price = quote(k, trust, sell);
      const line = document.createElement("div");
      line.className = "tradeLine";
      line.innerHTML =
        art(k) +
        "<div><b>" +
        label(k) +
        "</b><small>Carrying " +
        bag[k] +
        "</small></div><button>" +
        (sell ? "Sell" : "Buy") +
        " " +
        art("hacksilver") +
        price +
        "</button>";
      const b = line.querySelector("button");
      b.disabled = !sell && price > bag.hacksilver;
      b.setAttribute(
        "aria-label",
        (sell ? "Sell " : "Buy ") + label(k) + " for " + price + " hacksilver",
      );
      b.onclick = () => {
        if (!p.contains(b) || !exchange(bag, actor, trust, k, sell)) return;
        commit(bag);
        exit.textContent = "Many thanks";
        draw(
          (sell ? "Sold " : "Bought ") +
            label(k) +
            " · " +
            (sell ? "+" : "−") +
            price +
            " hacksilver",
        );
      };
      market.append(line);
    }
    market.parentElement.scrollTop = receipt ? scroll : 0;
  }
  draw();
  const exit = document.createElement("button");
  exit.textContent = "Another time";
  exit.onclick = back;
  p.append(exit);
}
