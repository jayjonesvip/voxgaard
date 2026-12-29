const fs = require("fs"),
  assert = require("node:assert/strict");
const runs = ["before", "after"].map((l) =>
  ["", 2, 3].map((x) =>
    JSON.parse(fs.readFileSync("views/character-" + l + x + ".json")),
  ),
);
for (const r of runs.flat())
  for (const k of ["portrait", "crowd"]) {
    const s = r[k];
    assert.equal(r.frames, 120);
    assert.equal(s.quality, 1);
    assert.equal(s.glError, 0);
    assert.equal(s.width, 390);
    assert.equal(s.height, 844);
    assert.equal(s.gpu, runs[0][0].portrait.gpu);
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
        "</tr>"
      );
    })
    .join("");
}
const scenes = ["portrait", "raider", "crowd"].map((s) =>
  ["before", "after"].map(
    (k) =>
      "data:image/png;base64," +
      fs.readFileSync("views/character-" + k + "-" + s + ".png", "base64"),
  ),
);
fs.writeFileSync(
  "Voxgaard-Characters.html",
  `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Voxgaard · Character study</title><style>
*{box-sizing:border-box}body{margin:0;background:#0c181e;color:#ebebdb;font:16px/1.45 system-ui}main{margin:auto;width:min(96%,1000px);padding:30px 8px;display:grid;grid-template-columns:minmax(320px,430px) 1fr;gap:5%;align-items:start}h1,h2{font:normal 36px Georgia;color:#f2d696;margin:.35em 0}h2{font-size:21px;margin-top:20px}small,label{letter-spacing:.13em;text-transform:uppercase;color:#e8be77}p{font-size:14px;color:#b9cace}figure{margin:0;position:relative;aspect-ratio:390/844;overflow:hidden;border:1px solid #a98555;--pos:50%}img{position:absolute;width:100%}#old{clip-path:inset(0 calc(100% - var(--pos)) 0 0)}i{position:absolute;left:var(--pos);top:0;bottom:0;width:2px;background:#f7da9e;pointer-events:none}i:after{content:"↔";position:absolute;top:50%;transform:translate(-50%,-50%);background:#0f2229;border:2px solid #f7da9e;padding:3px 8px;border-radius:50%}input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize}figure:focus-within{outline:2px solid white}header,nav{display:flex;justify-content:space-between;gap:6px;margin-bottom:8px}button{flex:1;font:inherit;padding:8px;color:#eee3c6;background:#182f37;border:1px solid #52646a;cursor:pointer}button[aria-pressed=true]{background:#ebca87;color:#14212b}table{font-size:14px;border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}td,th{padding:5px;border-bottom:1px solid #294047;text-align:right}td:first-child,th:first-child{text-align:left}th{color:#ddb977}aside{position:sticky;top:14px}@media(max-width:740px){main{display:flex;flex-direction:column;gap:20px}aside{position:static;width:min(100%,390px);margin:auto}figure{aspect-ratio:390/480}img{top:-40%}h1{font-size:28px}}
</style><main><aside><nav><button>Astravox</button><button>Raider</button><button>Village</button></nav><header><label>Before</label><label>After</label></header><figure><img id="fresh" alt="New shading"><img id="old" alt="Original shading"><i></i><input aria-label="Reveal original shading" type=range value=50></figure><p>Drag the divider or use the arrow keys to compare.</p></aside><section><small>Voxgaard · Raven’s Rest</small><h1>Character study</h1><p>Compare woven wool, cheek shading, beard strands and scuffed metal in matched views. The village scene stages four townsfolk and four Vikings in staggered rows, with some partially obscured.</p>
${["portrait", "crowd"].map((k, i) => "<h2>" + ["Portrait close-up", "Eight characters"][i] + "</h2><table><tr><th>Medium · 390 × 844</th><th>Before</th><th>After</th></tr>" + rows(k) + "</table>").join("")}
<h2>How to read the numbers</h2><p>Median of three runs per build in desktop Chrome ${runs[0][0].chrome}, Intel Graphics 0x7D67 via ANGLE D3D11. Mobile viewport emulation, offline. No physical phone or sustained thermal test.</p>
<p>Each scene warms up for 24 frames, then runs 120 animation frames with a fixed 1/60 s update. GPU work is synchronized at the boundaries by reading a pixel. FPS is limited by browser presentation. The 95th percentile shows slower frames. CPU submission includes simulation, rendering commands and any driver waits.</p>
<p>Batch cost times 40 additional frames without waiting for display refresh, including a final pixel read. This measures throughput, not isolated GPU time. Counts include shadow and view passes. Name tags are hidden for the comparison. Staged poses keep the camera and composition stable. These tests exclude active combat AI, startup and shader compilation.</p></section></main><script>
const scenes=${JSON.stringify(scenes)},btns=[...document.querySelectorAll("button")];function pick(i){document.getElementById("old").src=scenes[i][0];document.getElementById("fresh").src=scenes[i][1];btns.forEach((b,j)=>b.setAttribute("aria-pressed",i===j))}btns.forEach((b,i)=>b.onclick=()=>pick(i));pick(0);document.querySelector("input").oninput=e=>document.querySelector("figure").style.setProperty("--pos",e.target.value+"%")
</script></html>`,
);
