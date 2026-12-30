const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);
initial={...snapshot(),trust:50}; // Verify personal penalties leave positive village trust intact.
let subject;
const check=(v,msg)=>{if(!v)throw Error(msg+" "+subject?.id)};
const advance=n=>{for(let f=0;f<n;f++)update(1/60)};
const resume=()=>{
 const state=store.parse(JSON.stringify(snapshot()));
 check(state,"invalid save");enterGame(state);
};
window.prepare=id=>{
 enterGame(initial);subject=actors.find(a=>a.id===id);
 Object.assign(subject,{x:0,z:-10,y:0,heading:0});
 Object.assign(player,{x:0,z:-7.85});
 eye=1.65;yaw=0;pitch=-.23;blade=3;level=10;xp=xpFloor(level);hud();
 update(0);renderGame();
};
window.drop=()=>{
 advance(40);
 const a=subject;
 check(a.life===42&&a.group.visible&&a.activity==="getting up"&&a.group.rotation.x<-.5,"fall");
 check(!a.horn.visible&&a.gear.every(g=>!g.visible)&&near!==a,"work or chat");
 const cost=["Leifvox","Voxgrim","Voxnar","Voxjar","Ivarvox","Oddvox"].includes(stories[a.id][0])?5:15;
 check(xp===xpFloor(10)&&kills===0&&trust===50&&a.personalTrust===100-cost&&iron===0,"reward");
 check($("notice").textContent.includes("−"+cost+" personal trust"),"penalty notice");
 resume();check(a.activity==="getting up"&&a.life===42&&a.group.visible,"saved down");
 contact(null);check(trust===50&&a.personalTrust===100-cost,"repeated penalty");
 renderGame();
};
window.runAway=()=>{
 advance(81);
 const a=subject;
 check(a.fleeing&&a.z<-11.4&&a.life===42&&can(a.x,a.z),"did not run "+a.x+" "+a.z);
 resume();advance(12);check(a.fright>0&&a.alarm&&near!==a,"saved flight");
 renderGame();
};
window.returnToWork=()=>{
 advance(310);const a=subject;
 check(!a.fright&&!a.alarm&&a.life===42&&a.group.visible&&can(a.x,a.z),"recovery");
};
window.approach=()=>{
 resume();trust=95;hud();
 Object.assign(subject,{x:0,z:-10,y:0,heading:0});
 Object.assign(player,{x:0,z:-8.5});
 yaw=0;pitch=-.24;eye=1.65;update(0);renderGame();
 check(near===subject&&subject.brows.length>=2&&subject.furrowed,"expression");
 check(actors.every(b=>!b.friend||b===subject||b.personalTrust===100),"neighbor");
};
window.forgive=()=>{
 check($("panel").textContent.includes("Leave me be")&&$("panel").querySelectorAll("button").length===1,"refusal");
 close();
 const neighbor=actors.find(b=>b.friend&&b!==subject&&!b.elder);
 near=neighbor;menu("talk");check($("panel").textContent.includes(stories[neighbor.id][2]),"neighbor silent");close();
 elapsedDay=274.97;life.restore({...life.snapshot(),next:1e6,raid:null},5.997);
 update(.01);check(subject.personalTrust<100,"early forgiveness");
 update(.04);check(subject.personalTrust===100&&!subject.furrowed&&near===subject,"dawn");
 menu("talk");
 // Southwatch has no tale button and a gift is never guaranteed. Check the actual reply.
 const panel=$("panel");
 const replied=subject.id===14||subject.id===15
   ? panel.textContent.includes(stories[subject.id][2])
   : panel.querySelectorAll("button").length>1;
 check(!panel.textContent.includes("Leave me be")&&replied,"silent after dawn");close();
};
window.lowTrust=()=>{
 window.prepare(13);subject.personalTrust=7;contact(null);
 check(trust===50&&subject.personalTrust===0&&$("notice").textContent.includes("−7 personal trust"),"trust floor");
};
window.restoreOld=()=>{
 const old=JSON.parse(JSON.stringify(initial));
 for(const a of old.actors)if(a.id>=0){a.life=0;delete a.personalTrust;}
 const save=store.parse(JSON.stringify(old));enterGame(save);
 const seen=new Set();
 for(const [x,z] of [...towns,[forgeX-2,forgeZ]]){
  Object.assign(player,{x,z});update(0);
  for(const a of actors)if(a.friend&&a.personalTrust===100&&a.life===42&&a.group.visible)seen.add(a.id);
 }
 return seen.size;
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

    for (let i = 0; i < 17; i++) {
      await p.evaluate((id) => window.prepare(id), i);
      await p.tap("#attack");
      await p.evaluate(() => window.drop());
      if ([0, 1, 10].includes(i))
        await p.screenshot({ path: "views/knockdown-" + i + ".png" });
      await p.evaluate(() => window.runAway());
      if (i === 0) await p.screenshot({ path: "views/knockdown-run.png" });
      await p.evaluate(() => window.returnToWork());
      await p.evaluate(() => window.approach());
      if (i === 1) await p.screenshot({ path: "views/knockdown-grudge.png" });
      await p.tap("#talk");
      await p.evaluate(() => window.forgive());
    }
    await p.evaluate(() => window.lowTrust());
    assert.equal(await p.evaluate(() => window.restoreOld()), 17);
    assert.deepEqual(errors, []);
    console.log(
      "All 17 villagers and elders survived, fled, resumed and recovered. Legacy restoration passed.",
    );
  } finally {
    await b.close();
  }
})();
