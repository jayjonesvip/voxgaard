const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
window.checkClock=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 check(hourAt(0)===8 && hourAt(125)===18 && hourAt(200)===0 && hourAt(275)===6 && hourAt(300)===8, "five-minute day");
 const old=structuredClone(initial);
 delete old.clockOffset;
 old.elapsedDay=438; // Day 3 at 03:48 on the old four-minute clock
 old.nextSpawn=450;
 old.village.next=490;
 old.village.sighting={day:2,until:0};
 const imported=store.parse(JSON.stringify(old));
 check(imported,"legacy clock rejected");
 enterGame(imported);
 check(Math.abs(timeOfDay-3.8)<1e-8 && dayAt(elapsedDay)===2,"legacy time changed");
 check(nextSpawn-elapsedDay===12 && life.snapshot().next-elapsedDay===52,"deadline shifted");
 const saved=store.parse(JSON.stringify(snapshot()));
 enterGame(saved);
 check(Math.abs(timeOfDay-3.8)<1e-8 && nextDawn(elapsedDay)-elapsedDay===27.5,"reload changed dawn");
 check(!store.parse(JSON.stringify({...saved,clockOffset:-1})),"invalid offset accepted");
 home.built=1;
 Object.assign(player,{x:4.8,z:15});
 wake();
 check(timeOfDay===6 && life.snapshot().next-elapsedDay===52,"legacy sleep");
 enterGame(initial);
 check(timeOfDay===8 && nextDawn(0)===275,"new game retained clock");
};
window.inspectBeds=()=>{
 const bad=[];
 trust=100;hp=24;home.built=127;
 for(const b of beds)for(const s of [-1,1]){
 player.x=b.x+s*(b.edge-.57);player.z=b.z;
 sea.state.island=b.x>145;
 if(bedside()||!privateBed()||!(b.x>145?sea.open:can)(player.x,player.z))bad.push([b,"inside"]);
 const before=elapsedDay;rest();wake();
 if(paused||hp!==24||elapsedDay!==before||!$("notice").textContent.includes("belongs to another"))bad.push([b,"blocked"]);
 for(const [x,z] of [[b.x+s*3.9,b.z],[b.x+s,b.z+4.4],[b.x+s,b.z-4.5],[b.x,b.z]]){
 Object.assign(player,{x,z});if(privateBed()||bedside())bad.push([b,"outside",x,z]);
 }
 }
 enterGame(initial);return [beds.length,bad]
};
window.visitHall=()=>{
 const b=beds[0];Object.assign(player,{x:b.x+b.edge-.58,z:b.z+.48});update(0);renderGame();
};
window.prepareRest=(id,elapsed)=>{
 enterGame(initial);
 home.built=id===0?1:127;
 if(id!==0)home.garden=home.trap=Date.now();
 showCottage(home);
 Object.assign(player,{x:4.8,z:15});
 eye=ground(player.x,player.z)+1.65;yaw=.85;pitch=-.48;
 start();hp=24;energy=33;elapsedDay=elapsed;trust=88;
 life.restore({...life.snapshot(),next:elapsed+52,raid:null},hourAt(elapsed));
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

    await p.evaluate(() => checkClock());
    const [count, bad] = await p.evaluate(() => inspectBeds());
    console.log(count + " houses", bad);
    assert.deepEqual(bad, []);
    assert.equal(count, 17);
    await p.keyboard.press("r");
    assert(await p.isHidden("#modal"));
    await p.evaluate(()=>visitHall());
    assert.match(await p.innerText("#rest"),/Inspect bed/);
    await p.tap("#rest");
    assert.match(await p.innerText("#notice"),/This bed belongs to another/);
    assert(await p.isHidden("#modal"));
    await p.keyboard.press("r");
    assert(await p.isHidden("#modal"));
    for (const [i, elapsed, expected] of [
      [0, 150, 275],
      [11, 262.5, 275],
      [12, 193.75, 275],
      [15, 275, 575],
      [16, 550, 575],
      [13, 275, 575],
      [14, 550, 575],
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
