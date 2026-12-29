const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  es = require("esbuild");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const font = (name, w) =>
      "data:font/woff2;base64," +
      fs.readFileSync(
        "node_modules/@fontsource/" +
          name +
          "/files/" +
          name +
          "-latin-" +
          w +
          "-normal.woff2",
        "base64",
      );
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    page.on("pageerror", (e) => console.log(e.message));
    page.on("console", (m) => console.log(m.text().slice(0, 150)));
    const js = es.buildSync({
      stdin: {
        contents:
          fs
            .readFileSync("game.js", "utf8")
            .replace(/requestAnimationFrame\(frame\);?\s*$/, "") +
          `
 const enemy=actors[0]
 window.demo=(cue,n)=>{
  const tick=()=>update(1/60)
  if(cue==="approach"){start();keys.w=1;for(let i=0;i<480&&enemy.wind===0;i++)tick();keys.w=0;}
  if(cue==="block")guard=true
  if(cue==="hit"){guard=false;holding=true;strike()}
  if(cue==="release")holding=false
  if(cue==="map")route(enemy)
  for(let i=0;i<n;i++)tick()
  renderGame()
  return cue==="map"?[walk.reduce((x,y)=>x+y),heights.filter(x=>x>=0).length,actors.map(a=>steps[idx(Math.round(a.x),Math.round(a.z))])]:[player.x,player.z,enemy.z,enemy.wind,enemy.recovery,enemy.life,enemy.fall,hp,audio.state,audio.ready,audio.seaLevel]
 }`,
        resolveDir: process.cwd(),
      },
      loader: { ".mp3": "base64" },
      bundle: true,
      write: false,
    }).outputFiles[0].text;
    await page.setContent(
      fs
        .readFileSync("template.html", "utf8")
        .split("<script>")[0]
        .replace("CINZEL", font("cinzel", 700))
        .replace("BARLOW", font("barlow-condensed", 600)),
    );
    await page.addScriptTag({ content: js });
    await page.keyboard.press("ArrowUp");
    for (const [cue, n, name] of [
      ["map", 1],
      ["approach", 29, "windup"],
      ["", 17, "chop"],
      ["", 5, "slash"],
      ["block", 5, "block"],
      ["hit", 5, "views/swing-lift"],
      ["", 6, "views/swing-high"],
      ["", 4, "views/swing-cut"],
      ["", 1, "views/swing-lead"],
      ["", 1, "views/swing-enter"],
      ["", 1, "contact"],
      ["", 2, "views/swing-bite"],
      ["", 2, "views/swing-through"],
      ["", 5, "views/swing-left"],
      ["", 5, "views/swing-recover"],
      ["release", 6, "views/swing-return"],
      ["", 5, "views/swing-reverse"],
      ["", 6, "views/swing-back"],
      ["", 1, "views/swing-second"],
      ["", 4, "views/swing-finish"],
      ["", 7, "fall"],
      ["", 22, "land"],
      ["", 52, "rest"],
    ]) {
      console.log(
        name,
        await page.evaluate(([cue, n]) => window.demo(cue, n), [cue, n]),
      );
      if (name) await page.screenshot({ path: name + ".png" });
    }
  } finally {
    await browser.close();
  }
})();
