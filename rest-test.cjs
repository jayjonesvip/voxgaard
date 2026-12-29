const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
window.inspectBeds=()=>{
 const bad=[];
 for(const b of beds)for(const s of [-1,1]){
 player.x=b.x+s*(b.edge-.57);player.z=b.z;
 if(!bedside()||!(b.x>145?sea.open:can)(player.x,player.z))bad.push([b,"inside"]);
 for(const [x,z] of [[b.x+s*3.9,b.z],[b.x+s,b.z+4.4],[b.x+s,b.z-4.5],[b.x,b.z]]){
 Object.assign(player,{x,z});if(bedside())bad.push([b,"outside",x,z]);
 }
 }
 enterGame(initial);return [beds.length,bad]
};
window.prepareRest=(id,elapsed)=>{
 enterGame(initial);
 const b=beds[id];sea.state.island=b.x>145;
 Object.assign(player,{x:b.x+b.edge-.58,z:b.z+.48});
 eye=ground(player.x,player.z)+1.65;yaw=.85;pitch=-.48;
 start();hp=24;energy=33;elapsedDay=elapsed;trust=88;
 life.restore({...life.snapshot(),next:elapsed+52,raid:null},(8+elapsed/10)%24);
 nextPatrolCheck=elapsed+10;hud();update(0);
 const a=actors.find(a=>a.friend);a.personalTrust=85;a.helped=true;
 setFish(1);life.looted.add(0);sea.state.resent=15;
 renderGame();return snapshot()
};
window.checkWake=()=>{
 renderGame();
 const p=store.parse(JSON.stringify(store.current));if(!p)throw Error("invalid save");
 const a=actors.find(a=>a.friend);
 if(a.personalTrust!==100||a.helped||life.looted.size||takenFish||sea.state.resent)throw Error("daily reset");
 enterGame(p);
 if(timeOfDay!==6||hp!==maxHealth(level)||energy!==100||!bedside())throw Error("reload");
 return p
};
`;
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

    const [count, bad] = await p.evaluate(() => inspectBeds());
    console.log(count + " houses", bad);
    assert.deepEqual(bad, []);
    assert.equal(count, 17);
    await p.keyboard.press("r");
    assert(await p.isHidden("#modal"));
    for (const [i, elapsed, expected] of [
      [0, 120, 220],
      [11, 210, 220],
      [12, 155, 220],
      [15, 220, 460],
      [16, 440, 460],
      [13, 220, 460],
      [14, 440, 460],
    ]) {
      const before = await p.evaluate((a) => prepareRest(...a), [i, elapsed]);
      if (!i) {
        await p.screenshot({ path: "views/rest-bed.png" });
        await p.tap("#rest");
        await p.getByText("Stay awake").tap();
        assert(await p.isHidden("#modal"));
      }
      if (i === 11) await p.keyboard.press("r");
      else await p.tap("#rest");
      if (!i) await p.screenshot({ path: "views/rest-choice.png" });
      await p.getByText("Sleep until 06:00").tap();
      if (!i) await p.screenshot({ path: "views/rest-morning.png" });
      const after = await p.evaluate(() => checkWake());
      assert.equal(after.elapsedDay, expected);
      assert.equal(after.village.next - expected, 52);
      for (const key of [
        "x",
        "z",
        "trust",
        "xp",
        "level",
        "armor",
        "blade",
        "kills",
        "bread",
        "tonic",
        "fish",
        "iron",
      ])
        assert.equal(after[key], before[key], key);
      assert.equal(after.passage.island, before.passage.island);
      assert.equal(after.passage.x, before.passage.x);
      assert.equal(after.passage.z, before.passage.z);
    }
    assert.deepEqual(errors, []);
    console.log(
      "Bed boundaries, cancel, healing, dawn, daily resets, inventory and reload passed",
    );
  } finally {
    await b.close();
  }
})();
