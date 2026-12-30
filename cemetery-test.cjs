const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(a,m)=>{if(!a)throw Error(m)};
window.placeGrave=(u,v,ang,tilt,hour=15)=>{
 if(paused)close();
 enterGame(initial);trust=80;people.meet("Voxinga");
 life.restore({...life.snapshot(),next:1e6,raid:null},8);
 Object.assign(player,{x:-125+u,z:14+v});yaw=ang;pitch=tilt;
 elapsedDay=(hour-8)*hourSeconds;eye=ground(player.x,player.z)+1.65;t=5.8;
 start();update(0);renderGame();
 return [can(player.x,player.z),$("place").textContent,$("talk").hidden?"":$("talk").textContent,r.getContext().getError()]
};
window.speakGrave=()=>{interact();portrait.paint(r,performance.now()+710)};

window.auditBarrows=()=>{
 placeGrave(.55,2.6,.14,-.19);
 check(deeds.has("stones") && !trolls.inside(player.x,player.z),"cemetery visit before speaking");
 flood(0,0);check(steps[idx(-125,17)]>0,"reachable");
 for(let x=-132;x<=-118;x++)for(let z=7;z<=21;z++){
  if(inBarrows(x,z))check(!roadTiles[idx(x,z)]&&road(x,z)>4&&trailDistance(x,z)>4,"no trails");
 }
 check(!can(-125,14,.05)&&!can(-122.5,13.58,.05),"stone collision");
 const old={...initial,layout:11,x:-125,z:14,drops:[{x:-125,z:14,kind:"iron",count:1}]};
 delete old.mourner;
 const fixed=store.parse(JSON.stringify(old));
 check(fixed&&can(fixed.x,fixed.z)&&can(fixed.drops[0].x,fixed.drops[0].z,.05),"migrate");
 check(!$("talk").hidden&&!$("talk").textContent.includes("Livvox")&&$("shop").hidden,"stranger");
 trust=12;interact();check($("panel").innerText.includes("Livvox")&&!$("panel").innerText.includes("Ashwick"),"introduction");close();
 const saved=store.parse(JSON.stringify(snapshot()));enterGame(saved);update(0);
 check($("talk").textContent.includes("Livvox"),"remember");
 trust=80;interact();check($("panel").innerText.includes("Ashwick"),"high trust");close();
 contact(null);check(memorial.angry&&trust===80,"personal trust");
 const hurt=store.parse(JSON.stringify(snapshot()));check(hurt&&hurt.mourner.resentment===15,"hurt save");
 enterGame(hurt);for(let j=0;j<380;j++)update(1/60);interact();
 check($("panel").innerText.includes("dawn"),"refusal");close();
 elapsedDay=nextDawn(elapsedDay)-.01;update(1/60);check(!memorial.angry,"forgiven");
};`;
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      offline: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      require("node:url").pathToFileURL(
        require("node:path").resolve("README.md"),
      ).href,
    );
    await p.setContent(
      fs.readFileSync("index.html", "utf8").split("<script>")[0],
    );
    const js = es.buildSync({
      stdin: {
        resolveDir: process.cwd(),
        contents:
          fs
            .readFileSync("game.js", "utf8")
            .replace(/requestAnimationFrame\(frame\);?\s*$/, "") + probe,
      },
      bundle: true,
      write: false,
      loader: { ".mp3": "base64" },
    }).outputFiles[0].text;
    await p.addScriptTag({ content: js });

    await p.evaluate(() => auditBarrows());
    for (const [name, ...args] of [
      ["view", 0.45, 5.6, 0.04, -0.19],
      ["wide", -4, 1.55, 1.27, -0.34, 17],
      ["blue", -2.1, 5.25, 0.46, -0.25, 19.6],
      ["close", 0.55, 2.6, 0.14, -0.19],
      ["gold", -1.25, 4.7, 0.33, -0.23, 18.7],
      ["night", 0.26, 3.1, 0.14, -0.26, 22],
    ]) {
      const [free, area, prompt, gl] = await p.evaluate(
        (a) => placeGrave(...a),
        args,
      );
      assert(free, name);
      assert.equal(gl, 0);
      assert.equal(area, "The Still Stones");
      await p.screenshot({ path: "views/barrow-" + name + ".png" });
      if (name === "close") {
        await p.evaluate(() => speakGrave());
        await p.screenshot({ path: "views/barrow-talk.png" });
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
