const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
window.journalTest=()=>{
 check(!snapshot().deeds.length,"fresh");
 start();
 const f=rack[2];player.x=f.x-1.75;player.z=f.z;eye=ground(player.x,player.z)+1.65;
 yaw=Math.PI/2;pitch=Math.atan2(f.y-eye,1.75);
 update(0);interact();check(takenFish>0,"theft");setFish(0);
 for(const [x,z] of [...towns,[forgeX,forgeZ]]){player.x=x;player.z=z;update(0)}
 check(towns.every((_,i)=>deeds.snapshot().includes("town"+i))&&deeds.snapshot().includes("town4"),"settlements");
 player.x=0;player.z=-10;update(0);
 const saved=store.parse(JSON.stringify(snapshot()));
 check(saved&&saved.deeds.includes("fish"),"fish after restock");
 check(!store.parse(JSON.stringify({...saved,deeds:["nope"]})),"bad deed");
 enterGame(initial);check(!snapshot().deeds.length,"new game");
 Object.assign(trolls.actor,{x:player.x+1,z:player.z,y:eye-1.65,level:1,life:1});
 trolls.hit(1,elapsedDay);
 check(deeds.snapshot().includes("troll"),"troll strike");
 const legacy={...initial,kills:2,brokenCrates:crateSites[20].bit,takenFish:1,troll:{delay:10}};delete legacy.deeds;
 enterGame(legacy);
 check(["viking","troll","fish","crate"].every(k=>snapshot().deeds.includes(k)),"historical evidence");
 enterGame(saved);check(deeds.snapshot().includes("fish"),"reload");
 enterGame({...initial,started:true,trust:53,kills:4,blade:2,homestead:{...initial.homestead,built:1},deeds:["town0","town1","town4","rat","snake","fish","crate","sleep"]});
 update(0);renderGame();
};
window.completeJournal=()=>{
 const keys=Array.from(document.querySelectorAll("[data-deed]"),el=>el.dataset.deed);
 const prior=structuredClone(initial);
 prior.deeds=keys.filter(k=>k!=="catch"&&k!=="harvest"&&k!=="return");prior.legacyLegend=false;
 delete prior.deedCount;
 delete prior.homestead.deposits;
 enterGame(store.parse(JSON.stringify(prior)));
 check(deeds.title()&&!deeds.has("catch")&&!deeds.has("harvest"),"old legend retained without invented collections");
 enterGame({...initial,deeds:prior.deeds,legacyLegend:false});
 check(!deeds.title(),"new title needs both collections");
 const almost={...initial,deeds:keys.filter(k=>k!=="return"),legacyLegend:false};
 enterGame(store.parse(JSON.stringify(almost)));
 check(!deeds.title(),"current journal needs a return");
 delete almost.deedCount;
 enterGame(store.parse(JSON.stringify(almost)));
 check(deeds.title()&&!deeds.has("return"),"retain title from local 39-deed build");
 enterGame(initial);start();
 const banner=$("milestone"), bells=[], chime={tone:(...args)=>bells.push(args)};
 for(let i=1;i<=keys.length;i++){
   deeds.mark(keys[i-1]);
   deeds.celebrate(.01,true,banner,chime);
   check(banner.hidden,"reward priority");
   deeds.celebrate(.01,false,banner,chime);
   const step=[10,20,30,40].indexOf(i)+1;
   check(banner.hidden===!step,"milestone "+i);
   if(step){
     check(banner.textContent.includes(step*25+"%")&&bells.length===(step===4?3:2),"bell and percentage");
     bells.length=0;
     if(step===4)break;
     deeds.celebrate(5,false,banner,chime);
     deeds.mark(keys[i-1]);
     deeds.celebrate(.01,false,banner,chime);
     check(banner.hidden&&!bells.length,"no replay");
   }
 }
 renderGame();
 window.reloadLegend=()=>{
   enterGame(store.parse(JSON.stringify(snapshot())));
   update(.016);
   check(banner.hidden && deeds.percent()===100,"silent reload");
   menu("pause");
 };
};
window.campScene=()=>{
 enterGame(initial);start();
 const c=crateSites[20];
 life.restore({...life.snapshot(),next:1e6,raid:null},8);
 Object.assign(player,{x:c.x+6.1,z:c.z+5.2});eye=ground(player.x,player.z)+1.65;
 setBrokenCrates(c.bit);
 for(let i=0;i<1500;i++){
 update(1/60);
 const worker=patrol.find(a=>a.duty==="rebuild"&&a.activity==="repairing crate");
 if(worker&&life.snapshot().repairs[5]?.[1]>2.5){
 check(worker.kit?.mallet?.visible&&!worker.parts.axe.visible,"Viking hammer");
 const dx=worker.x-c.x,dz=worker.z-c.z;
 camera.position.set(c.x+dz*3+dx*.6,ground(c.x,c.z)+1.72,c.z-dx*3+dz*.6);
 camera.lookAt(c.x+.5*dx,ground(c.x,c.z)+.87,c.z+.5*dz);
 rig.root.visible=shield.visible=false;camera.updateMatrixWorld();world.update(t,timeOfDay,0,false);renderGame();
 window.interrupt=()=>{
   player.x=worker.x+dx;player.z=worker.z+dz;
   for(let k=0;k<10;k++)update(1/60);
   check(worker.awake&&worker.duty!=="rebuild"&&!worker.kit.mallet.visible,"break off repairs to fight");
 };
 return [worker.name,worker.x,worker.z,c.x,c.z];
 }
 }
 throw Error("no camp worker");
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
    await p.addScriptTag({ content: js });assert.deepEqual(errors,[]);

    fs.mkdirSync("views", { recursive: true });
    await p.evaluate(() => journalTest());
    await p.tap("#pause");
    await p.screenshot({ path: "views/deeds-pause.png" });
    await p.getByRole("button", { name: "Deeds 28%" }).tap();
    assert.equal(await p.locator("[data-deed]").count(), 40);
    assert.equal(await p.locator("[data-deed].earned").count(), 11);
    await p.screenshot({ path: "views/deeds-top.png" });
    await p.locator("[data-deed=draugr]").scrollIntoViewIfNeeded();
    await p.screenshot({ path: "views/deeds-bottom.png" });
    await p.evaluate(() => completeJournal());
    await p
      .locator("#milestone")
      .evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
    await p.screenshot({ path: "views/deeds-celebrate.png" });
    await p.evaluate(() => reloadLegend());
    assert.equal(
      await p.locator(".legendTitle").innerText(),
      "Legend of Voxgaard",
    );
    await p.screenshot({ path: "views/deeds-legend-pause.png" });
    await p.getByRole("button", { name: "Deeds 100%" }).tap();
    assert.equal(await p.locator(".finished").count(), 7);
    assert.equal(await p.locator(".legendTitle").count(), 1);
    await p.screenshot({ path: "views/deeds-legend.png" });
    await p.getByText("Back to pause").tap();
    await p.getByRole("button", { name: "Resume", exact: true }).tap();
    await p.addStyleTag({
      content: "#hud,#labels,#touch,#crosshair{display:none!important}",
    });
    console.log(await p.evaluate(() => campScene()));
    await p.screenshot({ path: "views/deeds-camp.png" });
    await p.evaluate(() => interrupt());
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
