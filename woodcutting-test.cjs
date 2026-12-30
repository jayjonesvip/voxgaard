const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);start();
const logger=actors.find(a=>a.friend&&a.id===15);
player.x=-47.8;player.z=102.28;eye=ground(player.x,player.z)+1.65;
yaw=pi;pitch=0;
window.chop=n=>{
 for(let j=0;j<n;j++)update(1/60);
 rig.root.visible=shield.visible=false;
 camera.position.set(-47.8,5.17,102.28);camera.lookAt(-48.12,4.71,106);
 camera.updateMatrixWorld();world.update(t,timeOfDay,0,false);renderGame();
 const axe=logger.gear[2],tree=scene.getObjectByName("Oddvox birch");
 return [logger.activity,logger.x,logger.z,axe.visible,tree.visible,tree.rotation.z,life.snapshot().felled,logger.alarm?.wait,r.getContext().getError()]
};
window.blockFall=()=>{
 player.x=-46;player.z=106;
 const state=chop(200);
 player.x=-47.8;player.z=102.28;
 return state;
};
window.checkStump=()=>{
 const saved=store.parse(JSON.stringify(snapshot()));
 if(!saved)throw Error("Save rejected");
 const old=structuredClone(saved);delete old.village.felled;
 if(!store.parse(JSON.stringify(old)))throw Error("Missing migration");
 enterGame(saved);
 const tree=scene.getObjectByName("Oddvox birch");
 const afterLoad=tree.visible;
 life.tick(0,elapsedDay+daySeconds,9,t);
 const nearby=tree.visible;
 player.x=0;player.z=0;
 life.tick(0,elapsedDay+daySeconds,9,t);
 return [afterLoad,nearby,tree.visible,life.snapshot().felled];
};`;
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 560, height: 360 },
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

    fs.mkdirSync("views", { recursive: true });
    await p.addStyleTag({
      content: "#hud,#labels,#touch,#crosshair{display:none!important}",
    });
    const step = (frames) => p.evaluate((n) => chop(n), frames);
    const work = await step(600);
    assert.equal(work[0], "chopping birch");
    assert(work[3] && work[4] && !work[8]);
    await p.screenshot({ path: "views/oddvox-axe.png" });
    await step(180);
    const blocked = await p.evaluate(() => blockFall());
    assert.equal(blocked[6], null);
    assert.equal(blocked[5], 0);
    const falling = await step(82);
    assert.equal(falling[6], 0);
    assert(falling[5] < -0.25);
    await p.screenshot({ path: "views/oddvox-fall.png" });
    const carrying = await step(150);
    assert.equal(carrying[0], "walking");
    assert(!carrying[3] && !carrying[4]);
    const back = await step(445);
    assert(Math.hypot(back[1] + 54, back[2] - 97.75) < 1.3);
    assert.deepEqual(await p.evaluate(() => checkStump()), [
      false,
      false,
      true,
      null,
    ]);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
