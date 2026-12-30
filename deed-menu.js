import { refreshProduction } from "./homestead";
export const playerTitles = [
  "Wanderer",
  "Islander",
  "Shield Bearer",
  "Village Champion",
  "Keeper of the Cut Rope",
  "Legend of Voxgaard",
];

// Small, hand-drawn badges share the same gold, oak and blue wool palette.
const patterns = [
  [
    ".........gg...",
    ".........gwg..",
    "........gwwg..",
    ".ssss..gwwg...",
    ".swwsggwwg....",
    "..swwwwsg.....",
    "...sggss......",
    "...ggs.......g",
    "..ggs.......gg",
    ".ggs.......gg.",
    ".gs.......gg..",
    ".........gg...",
    "........gg....",
    "........g.....",
  ],
  [
    ".....gg.......",
    "....googg.....",
    "....googg.....",
    "....ggggg.....",
    "....gwwgg.....",
    "....googg.....",
    "....googg.....",
    "....gooooog...",
    "....goroowgg..",
    "..gggoooorog..",
    ".gwoooooorgg..",
    ".ggggggggggg..",
    "..rrrrrrrrr...",
    "..............",
  ],
  [
    "......gg......",
    "......goog....",
    "......gg......",
    "...wwgwgbb....",
    "..wwwgwgbbb...",
    ".wwwwgwgbbbb..",
    ".wwwwgwgbbbb..",
    "...bbggb......",
    "g....gg.....gg",
    "gooooooooooog.",
    ".ggogogogogg..",
    "..rrrrrrrrr...",
    "..bb...bb...bb",
    "b...bb...bb...",
  ],
  [
    "....gggggg....",
    "..ggbbbbbbgg..",
    ".ggbbbwgbbbgg.",
    ".gbbbbwgbbbbg.",
    "gbbbbbwgbbbbbg",
    "gbbbbggggbbbbg",
    "gwwwwgssggwwwg",
    "ggggggssgggggg",
    ".gbbbggggbbbg.",
    ".gbbbbwgbbbbg.",
    "..gbbbwgbbbg..",
    "...ggbwgbgg...",
    ".....gggg.....",
    "......gg......",
  ],
  [
    "ss..........ss",
    "sws........sws",
    ".sws......sws.",
    "..sws....sws..",
    "...sws..sws...",
    "....swssws....",
    ".....swws.....",
    "..g..swws..g..",
    "..ggsws.swgg..",
    "...ggs...gg...",
    "..G.gg..gg.G..",
    ".G...g..g...G.",
    "gg..........gg",
    "..............",
  ],
  [
    "....gggggg....",
    "...gwoooowg...",
    "..goggggggog..",
    ".gog......gog.",
    ".gwg......gwg.",
    ".ggg......ggg.",
    ".bbb......bbb.",
    ".bbb......bbb.",
    ".gwg......gwg.",
    ".gog......gog.",
    "gog........gog",
    "wg.g......g.gw",
    "g..g......g..g",
    "...g......g...",
  ],
  [
    "......gg......",
    ".....gwwg.....",
    "g.....gg.....g",
    "wg....gg....gw",
    "gwg..gwwg..gwg",
    ".gwgggwwgggwg.",
    ".ggwggggggwgg.",
    ".gggggbbggggg.",
    "..gwgbwwbgwg..",
    "..ggggbbgggg..",
    "..goooooooog..",
    ".ggwwggggwwgg.",
    ".gggggggggggg.",
    "..oooooooooo..",
  ],
];
const palette = {
  w: "#fff3cb",
  g: "#efbe63",
  G: "#c88746",
  o: "#aa6337",
  r: "#6a3525",
  b: "#38b1b8",
  s: "#9ccad5",
};
function badge(index) {
  return (
    '<svg class="deedBadge" aria-hidden="true" viewBox="0 0 20 20" shape-rendering="crispEdges"><path fill="#a67643" d="M4 0H16V2H18V4H20V16H18V18H16V20H4V18H2V16H0V4H2V2H4Z"/><path fill="#0a1a23" d="M4 1H16V3H18V4H19V16H17V18H16V19H4V17H2V16H1V4H3V3H4Z"/>' +
    patterns[index]
      .map((row, y) =>
        [...row]
          .map((c, x) =>
            palette[c]
              ? '<rect x="' +
                (3 + x) +
                '" y="' +
                (3 + y) +
                '" width="1" height="1" fill="' +
                palette[c] +
                '"/>'
              : "",
          )
          .join(""),
      )
      .join("") +
    "</svg>"
  );
}
export function showJournal({
  panel,
  icon,
  home,
  sections,
  sagas,
  done,
  rank,
  total,
  percent,
  checklist,
  progress,
}) {
  panel.dataset.sheet = "deeds";
  function objective(key, label, hint, earned) {
    if (!hint) return label;
    const base = "<b>" + label + "</b><span>" + hint + "</span>";
    const list = !earned && checklist(key);
    if (!list) return base;
    return (
      '<details class="deedSteps"><summary><span class="deedText">' +
      base +
      "</span></summary>" +
      list
        .map(
          ([name, has]) =>
            '<div class="' +
            (has ? "checked" : "") +
            '"><i aria-label="' +
            (has ? "Complete" : "Incomplete") +
            '">' +
            (has ? "✓" : "◇") +
            "</i>" +
            name +
            "</div>",
        )
        .join("") +
      "</details>"
    );
  }
  const part = (groups) =>
    groups
      .map(([name, symbol, rows]) => {
        const count = rows.filter(([k]) => done.has(k)).length;
        return (
          "<h2>" +
          icon(symbol) +
          name +
          (count === rows.length
            ? '<small class="finished" aria-label="Completed">'
            : "<small>") +
          count +
          " / " +
          rows.length +
          "</small></h2><ul>" +
          rows
            .map(([k, label, hint]) => {
              const earned = done.has(k);
              return (
                '<li data-deed="' +
                k +
                '" class="' +
                (earned ? "earned" : "") +
                '"><i role="img" aria-label="' +
                (earned ? "Completed" : "Incomplete") +
                '"></i><div class="deedText">' +
                objective(k, label, hint, earned) +
                progress(k, home) +
                "</div></li>"
              );
            })
            .join("") +
          "</ul>"
        );
      })
      .join("");
  const rows = playerTitles
    .map((title, i) => {
      const unlocked = i < rank;
      return (
        '<li data-rank="' +
        (i + 1) +
        '" class="' +
        (unlocked ? "unlocked" : "locked") +
        (i + 1 === rank ? " wearing" : "") +
        '">' +
        badge(i + 1) +
        '<div class="deedText"><b>' +
        title +
        "</b><span>" +
        10 * (i + 1) +
        " deeds</span></div><em>" +
        (i + 1 === rank
          ? "Current"
          : unlocked
            ? "Earned"
            : i === rank
              ? "Next"
              : "") +
        "</em></li>"
      );
    })
    .join("");
  panel.innerHTML =
    '<h1>Deeds</h1><div class="deedHead"><div class="rankCard">' +
    badge(rank) +
    '<div class="rankResume">' +
    (rank
      ? '<div class="legendTitle">' + playerTitles[rank - 1] + "</div>"
      : '<div class="legendTitle">Your journey</div>') +
    '<div class="deedTotal"><span>' +
    done.size +
    " / " +
    total +
    " deeds</span><strong>" +
    percent +
    '% complete</strong></div><div class="gauge gold"><i style="width:' +
    (100 * done.size) / total +
    '%"></i></div></div></div>' +
    '<nav class="journalTabs" aria-label="Journal pages"><button>Island</button><button>Sagas</button><button>Titles</button></nav></div>' +
    '<section class="sheetBody"><div data-page="Island">' +
    part(sections) +
    '</div><div data-page="Sagas" hidden>' +
    part(sagas) +
    "</div>" +
    '<div data-page="Titles" hidden><h2>' +
    icon("horn") +
    "Player titles<small>" +
    rank +
    ' / 6</small></h2><ul class="rankList">' +
    rows +
    "</ul></div></section>";
  const body = panel.querySelector(".sheetBody"),
    buttons = panel.querySelectorAll(".journalTabs button");
  const offsets = [0, 0, 0];
  let shown = 0;
  function select(idx) {
    offsets[shown] = body.scrollTop;
    buttons.forEach((b, i) => {
      b.setAttribute("aria-pressed", i === idx);
      body.children[i].hidden = i !== idx;
    });
    shown = idx;
    body.scrollTop = offsets[idx];
  }
  buttons.forEach((b, i) => (b.onclick = () => select(i)));
  select(0);
  refreshProduction(panel, home);
}
