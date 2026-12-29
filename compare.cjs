const fs = require("fs");
const screens = {};
for (const name of [
  "sails",
  "haven",
  "grove",
  "highland",
  "inlet",
  "glow",
  "coast",
  "ridge",
  "stars",
  "night",
]) {
  screens[name] = ["before", "after"].map(
    (v) =>
      "data:image/png;base64," +
      fs.readFileSync("views/land-" + name + "-" + v + ".png", "base64"),
  );
}
fs.writeFileSync(
  "Compare.html",
  `<!doctype html>
<html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>Voxgaard · The Legend of the Cut Rope · World comparison</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0d1d22;color:#e8dfca;font:16px system-ui;text-align:center;min-height:100dvh;display:grid;place-content:center}
h1{font:normal clamp(22px,4vw,36px) Georgia;letter-spacing:3px;margin:6px auto 14px}nav{display:flex;flex-wrap:wrap;max-width:96vw;margin:auto;justify-content:center;gap:6px}button{padding:8px 9px;background:#20373d;border:1px solid #938361;color:inherit;border-radius:6px;cursor:pointer;font:inherit}button[aria-pressed=true]{background:#e6be76;color:#14232b}
figure{margin:16px auto;position:relative;width:fit-content;touch-action:none;user-select:none;cursor:ew-resize}img{display:block;max-height:min(66dvh, max(330px, 100dvh - 226px));max-width:94vw;pointer-events:none}#newImage{position:absolute;inset:0;clip-path:inset(0 0 0 var(--x))}i{position:absolute;top:0;bottom:0;left:var(--x);width:2px;background:#fff4cb;box-shadow:0 0 6px #001820}i:after{content:"‹ ›";background:#ffdf9f;color:#192c32;border-radius:50%;width:34px;line-height:34px;position:absolute;left:-16px;top:48%;font:bold 21px/34px Georgia}
footer{display:flex;align-items:center;justify-content:center;gap:14px}input{width:min(50vw,340px);accent-color:#ffc469}p{margin:9px;color:#b6c6c5;font-size:14px}
</style></head><body>
<header><h1>VOXGAARD</h1><nav>${Object.keys(screens)
    .map(
      (name) =>
        `<button data-name="${name}">${name[0].toUpperCase() + name.slice(1)}</button>`,
    )
    .join("")}</nav></header>
<figure><img id="oldImage" alt="Original game"><img id="newImage" alt="Updated game"><i></i></figure>
<footer>Before <input type="range" value="45" aria-label="Reveal the old view"> After</footer><p>Drag the divider to compare the same camera position.</p>
<script>
const pairs=${JSON.stringify(screens)},frame=document.querySelector("figure"),range=document.querySelector("input")
function drag(e){range.value=100*(e.clientX-frame.getBoundingClientRect().left)/frame.offsetWidth;range.oninput()}
range.oninput=()=>frame.style.setProperty('--x',range.value+'%')
frame.onpointerdown=e=>{frame.setPointerCapture(e.pointerId);drag(e)}
frame.onpointermove=e=>{if(frame.hasPointerCapture(e.pointerId))drag(e)}
const tabs=document.querySelectorAll("button")
for(const tab of tabs)tab.onclick=()=>{for(const b of tabs)b.setAttribute("aria-pressed",b===tab);[oldImage.src,newImage.src]=pairs[tab.dataset.name]}
tabs[0].click();range.oninput()
</script></body></html>`,
);
