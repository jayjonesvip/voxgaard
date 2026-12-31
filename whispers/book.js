import { byId, places } from "./stories";

const stamps = {
  cottage:
    '<path fill="#933f32" d="M5 18h22v11H5z"/><path fill="#d67543" d="M3 18h2v-3h3v-3h3V9h3V6h4v3h3v3h3v3h3v3h2v3H3z"/><path fill="#5c3030" d="M9 18h3v-3h3v-3h2v3h3v3h3v11H9z"/><path fill="#ffe0a1" d="M14 20h4v9h-4zM6 22h2v3H6zm18 0h2v3h-2z"/>',
  raven:
    '<path fill="#537885" d="M2 6h4v3h5v3h4v4h3v-6h8v3h4v2h-5v6h-4v3h-8v3H5v-3h4v-3h3v-3H8v-3H5v-4H2z"/><path fill="#9bced2" d="M3 6h4v3h4v3H6V9H3zm15 4h8v2h-8z"/><path fill="#ffc761" d="M22 13h2v2h-2zm4 1h4v2h-4z"/>',
  pine: '<path fill="#578979" d="M6 8h3v5h3v5h3v9H1v-9h2v-5h3zm14-6h3v6h2v4h2v5h2v5h2v5H13v-5h2v-5h2v-5h2V8h1z"/><path fill="#254e46" d="M21 11h2v5h2v4h2v4h2v4H15v-5h3v-4h3z"/><path fill="#f4b155" d="M15 22h3v2h-3zm6 0h3v2h-3z"/>',
  tower:
    '<path fill="#98a6ae" d="M5 4h5v4h4V4h4v4h4V4h5v9h-2v16H7V13H5z"/><path fill="#506278" d="M5 11h22v3H5zm12 3h8v15h-8z"/><path fill="#ffe5a4" d="M11 16h3v6h-3z"/>',
  boar: '<path fill="#e79b3a" d="M2 14h4v-3h8V8h6v3h2V7h4v7h3v7h-5v5h-4v-4H9v4H5v-5H2z"/><path fill="#ffe19a" d="M6 11h8V8h6v3h-6v3H6zm19 10h3v-3h3v5h-6z"/><path fill="#392228" d="M21 14h3v3h-3z"/>',
  stones:
    '<path fill="#90a1ad" d="M2 15h2v-2h6v2h2v11H2zm12 11V8h2V5h9v3h2v18z"/><path stroke="#314951" stroke-width="2" fill="none" d="M17 12l4 4 4-4m-4 4v7"/><path fill="#ffc46c" d="M8 23h4v4H8zm5 3h3v3h-3z"/>',
  cup: '<path fill="#e0b475" d="M3 6h13v6h2v4h3v3h5v-4h3v8h-4v3h-8v-3h-5v-3H9v-4H6v-5H3z"/><path fill="#a86c38" d="M3 9h13v3H3zm10 10h3v4h-3z"/>',
  fish: '<path fill="#6fbdb6" d="M2 9h3v3h3v2h3v-3h4V9h9v3h4v3h2v5h-3v2h-5v2h-8v-3h-4v-2H8v3H5v3H2z"/><path fill="#e7d690" d="M11 17h9v3h-9zm12-4h3v3h-3z"/>',
  shield:
    '<path fill="#bd6b46" stroke="#f0c989" stroke-width="2" d="M4 6h24v13h-3v4h-4v3h-4v2h-2v-2h-4v-3H7v-4H4z"/><path fill="#f9d486" d="M13 11h6v7h-6z"/>',
  forge:
    '<path fill="#a1b1b8" d="M1 11h29v7h-9v5h5v4H10v-4h4v-5H8v-2H5v-2H1z"/><path fill="#ffc16e" d="M4 4h3v4H4zm9 1h2v4h-2zm8-2h3v4h-3z"/>',
  wheat:
    '<path fill="#e9b769" d="M14 2h4v27h-4zm-7 6h4v3h3v5h-4v-3H7zm0 10h4v3h3v5h-4v-3H7zm11-7h3V8h4v5h-3v3h-4zm0 10h3v-3h4v5h-3v3h-4z"/>',
  coin: '<path fill="#c7d5df" d="M10 5h12v3h4v4h3v9h-3v4h-4v3H10v-3H6v-4H3v-9h3V8h4z"/><path fill="#5c7288" d="M14 9h4v4h4v5h-4v5h-4v-5h-4v-5h4z"/>',
  crate:
    '<path fill="#bb8050" stroke="#e3ac74" stroke-width="3" d="M5 6h22v21H5z"/><path stroke="#7d3424" stroke-width="3" d="M8 9l16 15M8 24L24 9"/>',
  ship: '<path fill="#f2dfba" d="M7 4h17v15H7z"/><path fill="#ae4831" d="M8 4h4v15H8zm7 0h4v15h-4zm7 0h3v15h-3z"/><path fill="#ce9056" d="M1 18h3v4h23v-4h4v5h-4v4H6v-3H1z"/>',
  hearth:
    '<path fill="#da5937" d="M12 5h4v4h4v6h3v-4h3v14h-5v4H9v-4H5V13h4v4h3z"/><path fill="#ffcb65" d="M15 13h3v6h3v6h-3v3h-6v-3H9v-5h6z"/>',
};
const stamp = (art) =>
  '<svg aria-hidden="true" viewBox="0 0 32 32" shape-rendering="crispEdges">' +
  stamps[art] +
  "</svg>";
export const feather =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 22L16 8M6 18v-6l9-9h6v6l-4 4h-5l2 2-3 3z"/></svg>';

function skyline() {
  let trees = "";
  for (let i = 0; i < 29; i++) {
    const x = i * 15 - 6,
      h = Math.round(
        11 + 15 * Math.abs(Math.cos(i * 0.33)) + Math.abs(i - 14) * 1.7,
      );
    trees +=
      '<path transform="translate(' +
      x +
      " 93) scale(1 " +
      h / 40 +
      ')" d="M0 0v-9h3v-9h3v-9h3v-12h4v12h3v9h3v9h3v9z"/>';
  }
  return (
    '<svg class="skyline" aria-hidden="true" viewBox="0 0 420 92" preserveAspectRatio="none">' +
    '<defs><linearGradient id="mist" x2="0" y2="1"><stop stop-color="#143240"/><stop offset=".65" stop-color="#609489"/><stop offset="1" stop-color="#f9c97a"/></linearGradient></defs>' +
    '<path fill="url(#mist)" d="M0 0h420v92H0z"/><circle cx="328" cy="62" r="20" fill="#ffe1a0"/>' +
    '<path fill="#436372" d="M0 41l31-8 58 27 28-12 32 10 36-14 54 17 46-19 39 26 74-39 22 18v48H0z"/>' +
    '<path fill="#254854" d="M0 51l39-13 90 36 31-14 44 10 46-8 71 16 99-35v50H0z"/>' +
    '<g fill="#102833">' +
    trees +
    '</g><path stroke="#132936" stroke-width="3" fill="none" d="M344 23l8 3 4 5 4-6 8-3m-37 9 6 2 3 4 5-6 5-1"/></svg>'
  );
}
export function showBook(panel, entries, audio) {
  panel.dataset.sheet = "whispers";
  panel.innerHTML =
    '<header class="whSky">' +
    skyline() +
    '<h1>Whispers</h1><span>of Voxgaard</span></header><section class="sheetBody"></section>';
  const body = panel.querySelector("section");
  if (!entries.length) {
    body.innerHTML =
      '<div class="whQuiet">' +
      feather +
      "<h2>Quiet pages</h2><p>Linger near the village fires or listen outside a tavern. The stories you overhear will find their way here.</p></div>";
    return;
  }
  let reset = () => {};
  for (const { id, place, day } of [...entries].reverse()) {
    const story = byId.get(id);
    const item = document.createElement("div");
    item.className = "whEntry";
    item.innerHTML =
      "<header>" +
      stamp(story.art) +
      "<div><strong>" +
      story.title +
      "</strong><small>" +
      places[place] +
      "  ·  Day " +
      day +
      "</small></div></header>";
    const text = story.turns.map((turn) => {
      const p = document.createElement("p");
      p.textContent = "“" + turn.text + "”";
      item.append(p);
      return p;
    });
    if (story.voices && !audio.muted) {
      const play = document.createElement("button");
      play.className = "whReplay";
      const paint = (on) => {
        play.setAttribute(
          "aria-label",
          (on ? "Stop " : "Listen to ") + story.title,
        );
        play.setAttribute("aria-pressed", on);
        play.innerHTML =
          '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' +
          (on ? "M6 6h12v12H6z" : "M7 4v16l13-8z") +
          '"/></svg>';
      };
      paint(false);
      play.onclick = () => {
        const stop = play.getAttribute("aria-pressed") === "true";
        reset();
        if (stop) return;
        paint(true);
        let index = 0;
        reset = () => {
          audio.hush("journal");
          paint(false);
          text.forEach((p) => p.classList.remove("reading"));
          reset = () => {};
        };
        function next() {
          if (!play.isConnected) return;
          if (index === text.length) return reset();
          text.forEach((p, i) => p.classList.toggle("reading", i === index));
          audio.speak(story.turns[index++], 0, 0, 0, "journal", next);
        }
        next();
      };
      item.querySelector("header").append(play);
    }
    body.append(item);
  }
}
