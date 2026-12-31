const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
window.sagaTest=()=>{
 enterGame(initial);
 const j=journal(()=>{}), stats=j.stats;
 j.restore({});
 // The day counter is local calendar time, including gaps and repeat starts.
 for(let i=0;i<29;i++){const d=new Date(2026,0,1+i*2);stats.play(d);stats.play(d)}
 check(stats.snapshot().days.length===29&&!j.has("faithful"),"deduplicated non-consecutive dates");
 stats.play(new Date(2026,3,1));check(j.has("faithful"),"30 days");
 for(let i=0;i<4;i++)stats.village(i,0);
 stats.village(4,1);stats.village(4,1);
 check(!j.has("road")&&stats.progress("road")[0]===1,"village/day reset");
 for(let i=0;i<4;i++)stats.village(i,1);
 check(j.has("road"),"one day circuit");
 stats.kill(3,3);stats.kill(4,3);stats.kill(2,3);stats.kill(3,3);
 stats.hurt();check(!j.has("untouched")&&stats.progress("untouched")[0]===0,"unbroken streak only");
 for(let i=0;i<5;i++)stats.kill(4,i<2?3:5);
 check(j.has("odds")&&j.has("untouched"),"higher ranks and consecutive kills");
 for(const [k,max] of Object.entries({baker:30,angler:25,water:3,hearth:50,tongue:500,wealth:2500})){
   stats.add(k,max-1);check(!j.has(k),"early "+k);stats.add(k,4);check(j.has(k)&&stats.progress(k)[0]===max,"cap "+k);
 }
 j.record({kills:500,passage:{slain:true},village:{defenses:5},trust:99, charms:{owned:["knot","coin","strand","deep"]}});
 check(!j.has("blood")&&j.has("defender")&&!j.has("guardian")&&!j.has("keeper")&&!j.has("trusted"),"no draugr, partial sets");
 j.record({kills:1001,passage:{slain:true,introduced:true},village:{defenses:25},trust:100, charms:{owned:["knot","coin","strand","stone"]}});
 check(["blood","thousand","guardian","keeper","trusted"].every(j.has),"evidence");
 for(let id=0;id<8;id++){stats.story(id);stats.story(id)}
 check(j.has("wisdom"),"all 9 accounts");
 const old=structuredClone(initial);
 delete old.deedStats;old.deeds=["sleep","catch","harvest"];old.cargo.hacksilver=75;
 enterGame(old);const prior=snapshot().deedStats;
 check(prior.hearth===1&&prior.angler===1&&prior.baker===1&&prior.wealth===75&&!prior.days.length,"verified historical progress");
 const invalid=[{days:[20260230]},{days:[20260201,20260201]},{wall:-1},{odds:3.5},{villages:32},{stories:512},{day:100},{angler:26}];
 for(const patch of invalid)check(!store.parse(JSON.stringify({...initial,deedStats:{...initial.deedStats,...patch}})),"reject "+JSON.stringify(patch));
 enterGame(initial);
 guard=true;energy=100;const a=patrol[0];
 Object.assign(a,{x:0,z:-1.75,attackYaw:Math.PI,wind:.01,awake:true});
 raiderAI(a,1.75,0,-1.75,1,.02);
 check(deeds.stats.snapshot().wall===1,"Viking block");
 receiveBlow({x:0,z:-2,name:"Wolf"},10);check(deeds.stats.snapshot().wall===1,"wildlife block excluded");
 takeDamage(9);check(!deeds.stats.snapshot().wall,"health loss reset");
 for(let i=0;i<10;i++){energy=100;guard=true;a.wind=.01;raiderAI(a,1.75,0,-1.75,1,.02)}
 check(deeds.has("wall"),"ten Viking blocks");takeDamage(3);check(deeds.has("wall"),"completed streak stays earned");
 enterGame(initial);deeds.stats.add("baker",23);deeds.stats.add("wall",6);deeds.stats.play(new Date(2026,1,23));deeds.stats.story(2);
 const saved=store.parse(JSON.stringify(snapshot()));
 check(saved&&saved.deedStats.wall===6,"store streak");enterGame(saved);
 check(deeds.stats.snapshot().baker===23&&deeds.stats.snapshot().days.length===1&&deeds.stats.snapshot().stories===4,"reload partial progress");
 enterGame(initial);
 check(!deeds.stats.snapshot().baker&&!deeds.stats.snapshot().days.length,"reset stats");
};
window.journalTest=()=>{
 check(!snapshot().deeds.length,"fresh");
 start();
 const f=rack[2];player.x=f.x-1.75;player.z=f.z;eye=ground(player.x,player.z)+1.65;
 yaw=Math.PI/2;pitch=Math.atan2(f.y-eye,1.75);
 update(0);interact();check(takenFish>0,"theft");setFish(0);
 for(const [x,z] of [...towns,[forgeX,forgeZ]]){player.x=x;player.z=z;update(0)}
 check(towns.every((_,i)=>deeds.snapshot().includes("town"+i))&&deeds.snapshot().includes("town4"),"settlements");check(deeds.has("road"),"five distinct villages");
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
 const oldKeys=keys.slice(0,40);delete prior.deedStats;
 prior.deeds=oldKeys.filter(k=>k!=="catch"&&k!=="harvest"&&k!=="return");prior.legacyLegend=false;
 delete prior.deedCount;
 delete prior.homestead.deposits;
 enterGame(store.parse(JSON.stringify(prior)));
 check(deeds.title()&&!deeds.has("catch")&&!deeds.has("harvest"),"old legend retained without invented collections");
 enterGame({...initial,deeds:prior.deeds,legacyLegend:false});
 check(!deeds.title().includes("Legend of Voxgaard"),"new title needs both collections");
 const almost={...initial,deeds:oldKeys.filter(k=>k!=="return"),legacyLegend:false};
 enterGame(store.parse(JSON.stringify(almost)));
 check(!deeds.title().includes("Legend of Voxgaard"),"current journal needs a return");
 almost.deeds=oldKeys.filter(k=>k!=="return");
 delete almost.deedCount;
 enterGame(store.parse(JSON.stringify(almost)));
 check(deeds.title()&&!deeds.has("return"),"retain title from local 39-deed build");
 enterGame(store.parse(JSON.stringify({...initial,deedCount:40,deeds:oldKeys})));
 check(deeds.title().includes("Legend of Voxgaard")&&!deeds.has("faithful"),"40-deed Legend retained without new completions");
 enterGame(initial);start();
 const titles=["Wanderer","Islander","Shield Bearer","Village Champion","Keeper of the Cut Rope","Legend of Voxgaard"];
 const banner=$("milestone"), bells=[], chime={tone:(...args)=>bells.push(args)};
 for(let i=1;i<=keys.length;i++){
   deeds.mark(keys[i-1]);
   deeds.celebrate(.01,true,banner,chime);
   check(banner.hidden,"reward priority");
   deeds.celebrate(.01,false,banner,chime);
   const step=[10,17,20,30,33,40,49,50,60,65].includes(i);
   check(banner.hidden===!step,"milestone "+i);
   if(step){
     if([17,33,49,65].includes(i))check(banner.textContent.includes(Math.round(i*100/65)+"%"),"percentage");
     if(i%10===0)check(banner.textContent.includes(titles[i/10-1])&&deeds.title().includes(titles[i/10-1]),"title "+i);
     check(bells.length===(i===65?3:2),"bell "+i);
     bells.length=0;
     if(i===65)break;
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
    await p.evaluate(() => sagaTest());
    await p.evaluate(() => journalTest());
    await p.tap("#pause");
    await p.screenshot({ path: "views/deeds-pause.png" });
    await p.getByRole("button", { name: "Deeds 17%" }).tap();
    assert.equal(await p.locator("[data-deed]").count(), 65);
    assert.equal(await p.locator("[data-deed].earned").count(), 11);
    await p.screenshot({ path: "views/deeds-top.png" });
    await p.locator("[data-deed=draugr]").scrollIntoViewIfNeeded();
    await p.screenshot({ path: "views/deeds-bottom.png" });
    await p.getByRole("button",{name:"Sagas",exact:true}).tap();
    assert.equal(await p.locator("[data-page=Sagas] [data-deed]").count(),20);
    await p.getByRole("button",{name:"Titles",exact:true}).tap();
    assert.equal(await p.locator(".rankList .unlocked").count(),1);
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
    assert.equal(await p.locator(".finished").count(), 12);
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
