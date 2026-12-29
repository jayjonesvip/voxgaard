const fs = require("fs"),
  assert = require("node:assert/strict");
const runs = ["before", "after"].map((l) =>
  ["", 2, 3].map((x) =>
    JSON.parse(fs.readFileSync("views/land-visual-" + l + x + ".json")),
  ),
);
for (const r of runs.flat())
  for (const k of ["hall", "forest", "shore", "fjord"]) {
    const s = r[k];
    assert.equal(r.frames, 120);
    assert.equal(s.quality, 1);
    assert.equal(s.calls, runs[0][0][k].calls);
    assert.equal(s.triangles, runs[0][0][k].triangles);
    assert.equal(s.glError, 0);
    assert.equal(s.width, 390);
    assert.equal(s.height, 844);
    assert.equal(s.gpu, runs[0][0].hall.gpu);
  }
function rows(key) {
  return [
    ["FPS", "fps", 2],
    ["95th percentile frame (ms)", "p95", 2],
    ["CPU submission (ms)", "cpuMedian", 2],
    ["Batch cost per frame (ms)", "batchMs", 2],
    ["Draw calls", "calls", 0],
    ["Triangles", "triangles", 0],
    ["Textures", "textures", 0],
  ]
    .map(([name, k, d]) => {
      const vals = runs.map(
        (set) => set.map((r) => r[key][k]).sort((a, b) => a - b)[1],
      );
      console.log(key, k, ...vals.map((v) => v.toFixed(d)));
      return (
        "<tr><td>" +
        name +
        "</td>" +
        vals
          .map(
            (v) =>
              "<td>" +
              v.toLocaleString("en-US", {
                minimumFractionDigits: d,
                maximumFractionDigits: d,
              }) +
              "</td>",
          )
          .join("") +
        "</tr>" +
        (k === "batchMs"
          ? "<tr class=range><td>Batch range (ms)</td>" +
            runs
              .map((set) => {
                const times = set.map((r) => r[key].batchMs);
                return (
                  "<td>" +
                  Math.min(...times).toFixed(2) +
                  "–" +
                  Math.max(...times).toFixed(2) +
                  "</td>"
                );
              })
              .join("") +
            "</tr>"
          : "")
      );
    })
    .join("");
}
const scenes = [
  "hall",
  "forest",
  "shore",
  "fjord",
  "hearth",
  "meadow",
  "ridge",
].map((s) =>
  ["before", "after"].map(
    (k) =>
      "data:image/png;base64," +
      fs.readFileSync("views/land-visual-" + k + "-" + s + ".png", "base64"),
  ),
);
fs.writeFileSync(
  "Voxgaard-Landscape.html",
  `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Voxgaard · Wood, stone & water</title><style>
*{box-sizing:border-box}body{margin:0;background:#0c181e;color:#ebebdb;font:16px/1.45 system-ui}main{margin:auto;width:min(96%,1000px);padding:30px 8px;display:grid;grid-template-columns:minmax(320px,430px) 1fr;gap:5%;align-items:start}h1,h2{font:normal 36px Georgia;color:#f2d696;margin:.35em 0}h2{font-size:21px;margin-top:20px}small,label{letter-spacing:.13em;text-transform:uppercase;color:#e8be77}p{font-size:14px;color:#b9cace}figure{margin:0;position:relative;aspect-ratio:390/844;overflow:hidden;border:1px solid #a98555;--pos:50%}img{position:absolute;width:100%}#old{clip-path:inset(0 calc(100% - var(--pos)) 0 0)}i{position:absolute;left:var(--pos);top:0;bottom:0;width:2px;background:#f7da9e;pointer-events:none}i:after{content:"↔";position:absolute;top:82%;transform:translate(-50%,-50%);background:#0f2229;border:2px solid #f7da9e;padding:3px 8px;border-radius:50%}input{touch-action:pan-y;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize}figure:focus-within{outline:2px solid white}header,nav{display:flex;justify-content:space-between;gap:6px;margin-bottom:8px}nav{display:grid;grid-template-columns:repeat(4,1fr)}button{flex:1;font:inherit;font-size:14px;padding:7px 4px;color:#eee3c6;background:#182f37;border:1px solid #52646a;cursor:pointer}button[aria-pressed=true]{background:#ebca87;color:#14212b}table{font-size:14px;border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}td,th{padding:5px;border-bottom:1px solid #294047;text-align:right}td:first-child,th:first-child{text-align:left}th{color:#ddb977}.range{font-size:12px;color:#99bcb9}.range td:not(:first-child){white-space:nowrap}aside{position:sticky;top:14px;width:min(100%,max(306px,calc((100vh - 202px)*.462)));margin:0 auto}figure{box-shadow:0 10px 36px #0006}aside p{text-align:center}@media(max-width:740px){main{display:flex;flex-direction:column;gap:20px}aside{position:static;width:min(100%,390px);margin:auto}figure{aspect-ratio:390/552}img{top:-25%}h1{font-size:28px}}
</style><main><aside><nav><button>Hall</button><button>Grove</button><button>Shore</button><button>Fjord</button><button>Hearth</button><button>Hillside</button><button>Ridge</button></nav><header><label>Before</label><label>After</label></header><figure><img id="fresh" alt="New shading"><img id="old" alt="Original shading"><i></i><input aria-label="Reveal original shading" type=range value=50></figure><p>Drag the divider or use the arrow keys.</p></aside><section><small>Voxgaard · Environment study</small><h1>Wood, stone & water</h1><p>Compare the same camera positions and lighting across seven views. Four of these scenes were timed. The hearth, hillside and ridge are visual checks.</p>
${["hall", "forest", "shore", "fjord"].map((k, i) => "<h2>" + ["Longhouse · Raven’s Rest", "Birch grove", "Shore and longship", "Raven Fjord"][i] + "</h2><table><tr><th>Medium · 390 × 844</th><th>Before</th><th>After</th></tr>" + rows(k) + "</table>").join("")}
<h2>What changed</h2><p>Grain follows each beam. Cut ends show rings, and static joints cast small baked shadows. Birch and pine have different bark. Moss breaks up the cliff faces, and the water picks up moving bands of reflected light. Eight 96 × 96 patterns share one texture array, about 384 KiB including mipmaps.</p><h2>How to read the numbers</h2><p>Median of three runs per build in desktop Chrome ${runs[0][0].chrome}, Intel Graphics 0x7D67 via ANGLE D3D11. Mobile viewport emulation, offline. No physical phone or sustained thermal test.</p>
<p>Each scene warms up for 24 frames, then runs 120 animation frames with a fixed 1/60 s update. GPU work is synchronized at the boundaries by reading a pixel. FPS is limited by browser presentation. The 95th percentile shows slower frames. CPU submission includes simulation, rendering commands and any driver waits.</p>
<p>Batch cost times 40 additional frames without waiting for display refresh, including a final pixel read. This includes CPU and GPU work. The range shows how much batch times varied across the three runs. Counts include shadow and view passes. The HUD and name tags are hidden. Cameras stay still while wind, waves, lighting and idle animations run. These tests exclude active combat AI, startup and shader compilation.</p></section></main><script>
const scenes=${JSON.stringify(scenes)},btns=[...document.querySelectorAll("button")];function pick(i){document.getElementById("old").src=scenes[i][0];document.getElementById("fresh").src=scenes[i][1];btns.forEach((b,j)=>b.setAttribute("aria-pressed",i===j))}btns.forEach((b,i)=>b.onclick=()=>pick(i));pick(0);document.querySelector("input").oninput=e=>document.querySelector("figure").style.setProperty("--pos",e.target.value+"%")
</script></html>`,
);
