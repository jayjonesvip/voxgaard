const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(ok,m)=>{if(!ok) throw Error(m)};
window.showNPC=(id,score,angry=false)=>{
 if(paused)close();
 enterGame(initial);
 trust=score;
 const a=actors.find(x=>x.friend&&x.id===id);
 Object.assign(player,{x:a.x,z:a.z+1.9});
 yaw=0;pitch=-.16;eye=ground(player.x,player.z)+1.65;
 elapsedDay=hourSeconds*3;start();update(0);
 a.personalTrust=angry?85:100;
 near=a;
 people.meet(stories[id][0]);
 const before=a.parts.body.instanceMatrix.array.slice(),clock=elapsedDay,rotation=a.group.quaternion.clone();
 menu("talk");
 check(paused&&portrait&&$("hud").hidden,"no close-up "+id);
 const now=performance.now();
 window.drawAt=ms=>portrait.paint(r,now+ms);
 check(!drawAt(4100)&&drawAt(650),"duration");
 check(elapsedDay===clock&&rotation.equals(a.group.quaternion)&&before.every((x,i)=>x===a.parts.body.instanceMatrix.array[i]),"pose restore");
 check(!r.getContext().getError(),"webgl");
 return portrait.tier;
};
window.islandNPC=(i,score,angry=false)=>{
 if(paused)close();enterGame(initial);
 const island=i>=0;
 trust=island?100:score;
 sea.state.introduced=true;sea.state.island=island;
 const a=sea.actors[i];
 people.meet("Astravox");
 if(island){sea.state.trust[i]=score;sea.state.grudge[i]=angry?5:0}
 Object.assign(player,island?{x:a.x,z:a.z+1.6}:{x:11,z:-14});
 yaw=island?0:2.7;pitch=-.16;eye=ground(player.x,player.z)+1.65;
 elapsedDay=hourSeconds*4;start();update(0);
 check(island?sea.focus?.a===a:sea.focus?.ferry,"focus "+i);
 interact();check(portrait,"missing speaker "+i);
 const now=performance.now();
 window.drawAt=ms=>portrait.paint(r,now+ms);
 drawAt(830);
 return portrait.tier;
};
window.checkMenus=()=>{
 initial.gifts.seed=10;showNPC(0,55);const find=label=>[...$("panel").querySelectorAll("button")].find(b=>b.textContent.includes(label));
 find("Tell me a tale").click();check(portrait&&find("Back to"),"tale");find("Back to").click();
 find("Accept bread").click();check(!paused&&!portrait&&!$("hud").hidden,"gift");
 showNPC(0,90);const a=portrait.actor,off=a.parts.off;
 check(find("Farewell"),"villager farewell");close();
 const pose=off.rotation.clone();goodbye.tick(.46,t);check(off.rotation.z>pose.z+1,"friendly wave");
 goodbye.restore();check(off.rotation.equals(pose),"restored arm");
 showNPC(0,90,true);const body=portrait.actor.parts.body;
 find("I understand").click();const heading=body.rotation.y;
 goodbye.tick(.38,t);check(body.rotation.y>heading+.3,"turn away");
 goodbye.restore();check(body.rotation.y===heading,"restored heading");
 showNPC(ketvox.id,85);find("Upgrade shield").click();check(portrait&&find("Back to"),"upgrade");
 menu("bag");check(!portrait&&!$("hud").hidden,"inventory");close();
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

    for (const [score, tier, angry] of [
      [25, "wary"],
      [26, "chat"],
      [49, "chat"],
      [50, "welcome"],
      [84, "welcome"],
      [85, "honor"],
      [100, "angry", true],
    ]) {
      assert.equal(
        await p.evaluate((args) => showNPC(...args), [0, score, angry]),
        tier,
      );
      await p.evaluate(() => drawAt(1420));
      await p.screenshot({ path: "views/conversation-" + tier + ".png" });
    }
    for (let i = 0; i < 17; i++) {
      await p.evaluate((id) => showNPC(id, 92), i);
      await p.screenshot({ path: "views/portrait-" + i + ".png" });
    }
    for (const [i, score, mood, angry] of [
      [-1, 85, "honor"],
      [0, 59, "wary"],
      [0, 60, "welcome"],
      [1, 100, "honor"],
      [1, 95, "angry", true],
    ]) {
      assert.equal(
        await p.evaluate((args) => islandNPC(...args), [i, score, angry]),
        mood,
      );
      await p.screenshot({
        path: "views/island-portrait-" + i + "-" + score + ".png",
      });
    }
    await p.evaluate(() => checkMenus());
    await p.setViewportSize({ width: 1152, height: 648 });
    await p.evaluate(() => showNPC(7, 90));
    await p.evaluate(() => drawAt(1200));
    await p.screenshot({ path: "views/portrait-wide.png" });
    await p.setViewportSize({ width: 360, height: 680 });
    await p.evaluate(() => showNPC(12, 85));
    await p.getByRole("button", { name: "More", exact: true }).tap();
    await p.waitForFunction(
      () => document.querySelector(".conversationLines").scrollTop > 5,
    );
    await p.getByRole("button", { name: "Until we meet again", exact: true }).tap();
    assert(await p.isVisible("#hud"));
    assert.deepEqual(errors, []);
    console.log(
      "17 speakers, trust thresholds, grudge, pose restoration, stories, gifts and artisan menus passed",
    );
  } finally {
    await b.close();
  }
})();
