const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  es = require("esbuild"),
  { chromium } = require("playwright-core");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const test=(ok,msg)=>{if(!ok)throw Error(msg)};
const save=()=>{const s=store.parse(JSON.stringify(snapshot()));test(s,"invalid save "+forging.craft);enterGame(s)};
const button=s=>Array.from($("panel").querySelectorAll("button")).find(b=>b.textContent.includes(s));
const step=n=>{while(n-->0)update(1/60)};
window.firstRelic=()=>{
 const original=Math.random;
 try{
   Math.random=()=>.99999;
   const hunter=patrol[0];
   Object.assign(hunter,{x:0,z:-2,life:1,awake:true});
   yaw=0;pitch=0;contact(null);
   test(kills===1&&trust===3&&spoils.snapshot().some(d=>d.kind==="silver"),"guaranteed ring");
   const old=snapshot();delete old.charms.viking;
   test(store.parse(JSON.stringify(old)).charms.viking,"legacy kill");
   save();test(charms.viking&&spoils.snapshot().length===3&&spoils.snapshot().some(d=>d.kind==="hacksilver"&&d.count===3),"saved first drop");
   start();keys.w=1;step(19);keys.w=0;step(138);renderGame();
   test(owns("silver")&&iron===2,"ring and iron");
   test(!$("relicTip").hidden,"first ring tip");
 }finally{Math.random=original}
};
window.auditGear=()=>{
 step(490);test($("relicTip").hidden,"tip timeout");
 save();spoils.roll(player,1,false,charms,()=>.99999);
 test(spoils.snapshot().length===1&&spoils.snapshot()[0].kind==="hacksilver"&&owns("silver"),"no second guarantee");
 enterGame(initial);
 // Exercise the real kill handlers with fixed rolls, including the base iron.
 const original=Math.random;
 try{
   Math.random=()=>0;
   charms.viking=true;kills=1;
   const hunter=patrol[0];
   Object.assign(hunter,{x:0,z:-2,life:1,awake:true});
   yaw=0;pitch=0;contact(null);
   test(hunter.life<=0&&spoils.snapshot().some(d=>d.kind==="king")&&spoils.snapshot().some(d=>d.kind==="iron"&&d.count===2),"Viking bonus");
   save();test(spoils.snapshot().length===3,"rare save");
   enterGame(initial);Object.assign(player,{x:-100,z:-32});elapsedDay=125;timeOfDay=18;started=true;
   for(let i=0;i<100;i++)trolls.tick(1/60,t,elapsedDay,18,level,false);
   test(trolls.actor.life,"troll spawn");trolls.hit(10000,elapsedDay);
   test(!charms.viking&&spoils.snapshot().some(d=>d.kind==="deep"),"troll bonus");
 }finally{Math.random=original}
 enterGame(initial);
 const legacy=snapshot();delete legacy.charms;delete legacy.relicWork;
 test(store.parse(JSON.stringify(legacy)).charms.owned.length===0,"legacy");
 const want=["king","hide","tooth","bone","silver","rage","knot","strand","coin","stone","wolf","whet","night","raven","deep","horn","heart"];
 for(const kind of want)spoils.spawn(kind,1,{x:0,z:-2});
 test(spoils.snapshot().length===17,"spawn");
 save();test(!charms.owned.length&&spoils.snapshot().length===17,"ground save");
 keys.w=1;start();step(19);keys.w=0;renderGame();
 test(want.every(owns)&&charms.owned.length===17&&!spoils.snapshot().length,"pickup");
 save();test(charms.owned.length===17&&maxHealth(level)===105&&hp===105,"heart");
 for(let i=0;i<6;i++)receive(charms,"heart");hp=maxHealth(level);
 test(maxHealth(level)===125,"stone cap");
 const bad=structuredClone(snapshot());bad.charms.ring="night";
 test(!store.parse(JSON.stringify(bad)),"wrong slot");
 const choose=(filter,id)=>{
   menu("relics",filter);
   const el=Array.from(document.querySelectorAll(".relicRow")).find(e=>e.innerText.includes(treasures[id].name));
   test(el,"row "+id);el.querySelector("button").click()
 };
 choose("ring","silver");test(charms.ring==="silver","equip");close();
 energy=0;step(60);test(Math.abs(energy-25.3)<.001,"stamina");
 choose("ring","rage");choose("cloak","wolf");choose("necklace","knot");close();
 test(charms.ring==="rage"&&armorPercent()===5,"swap");
 hp=20;test(swordDamage(level,blade)===42,"rage");
 takeDamage(1000);test(hp===1,"rescue");save();takeDamage(1000);test(hp===0,"second rescue");
 hp=50;elapsedDay=nextDawn(elapsedDay);takeDamage(100);test(hp===1,"dawn");
 use(2);test(hp===76,"upgraded horn");
 choose("all","whet");close();test(!owns("whet")&&swordDamage(level,blade)===40,"sharpen");
 elapsedDay+=daySeconds;test(swordDamage(level,blade)===35,"expired");
 charms.necklace="deep";hp=60;for(let n=0;n<670;n++)mend(1/60);test(hp===61,"healing");
 choose("necklace","deep");test(charms.necklace===null,"unequip");close();
 charms.necklace="night";timeOfDay=0;world.update(t,0,1/60,false);
 const hemi=scene.children.find(m=>m.isHemisphereLight),moon=hemi.intensity;world.update(t,0,1/60,true);
 test(hemi.intensity>moon,"night vision");
 const temp=structuredClone(charms);charms=freshGear();Object.assign(player,{x:11,z:-14});yaw=2.7;pitch=-.53;
 function sail(){sea.tick(.016,t,3*daySeconds+4*hourSeconds,12,level,yaw,pitch);return sea.focus?.label||""}
 receive(charms,"coin");test(!sail().includes("Talk to"),"coin bypassed introduction");
 sea.state.introduced=true;charms=freshGear();test(sail().includes("mooring"),"day off");
 receive(charms,"coin");test(sail().includes("Talk to"),"coin did not restore sailing window");
 enterGame(initial);start();Object.assign(player,{x:0,z:-7});yaw=0;
 const lookout=patrol[0];Object.assign(lookout,{x:0,z:9,awake:true});warnOfVikings();test(threat.hidden,"baseline range");
 charms=temp;charms.necklace="raven";warnOfVikings();test(!threat.hidden,"raven range");
 const saved=structuredClone(charms);enterGame(initial);test(!charms.owned.length,"new game");
 charms=saved;hp=125;trust=74;near=ketvox;menu("talk");test(!button("Show The Last"),"trust leak");
 trust=75;menu("talk");test(button("Show The Last"),"missing memory");button("Show The Last").click();
 test($("panel").innerText.includes("blue wool"),"story");close();
 near=ketvox;ketvox.personalTrust=85;menu("talk");test(!button("Show The Last"),"personal trust");ketvox.personalTrust=100;close();
 return true;
};
window.checkCraft=(job)=>{
 enterGame(initial);trust=90;armor=2;blade=3;shieldTier=2;shieldPoints=12;
 receive(charms,job);
 const forge=job==="king"||job==="tooth";
 const [x,z]=forge?[forgeX,forgeZ]:job==="hide"?[leatherX,leatherZ]:[shieldX,shieldZ];
 Object.assign(player,forge?{x:x-2.25,z:z+.8}:{x:x-1.05,z:z-1.55});yaw=forge?pi/2:2.68;
 for(const a of patrol)if(dist(a.x,a.z,x,z)<18){a.x=0;a.z=-26;}
 update(0);test(near,"worker not present "+job);interact();const b=button(({king:"Reforge the king",tooth:"Set troll tooth",hide:"Stitch troll hide",bone:"Bind shield"})[job]);
 test(b,"recipe "+job+" "+$("panel").innerText);b.click();step(137);
 test(forging.active&&owns(job)&&!owns(recipes[job]),"early");save();
 test(forging.active&&forging.craft===job,"resume");step(215);renderGame();
 test(!r.getContext().getError(),"WebGL "+job);
 step(85);test(!forging.active&&owns(recipes[job])&&!owns(job),"finish "+job);save();
 if(job==="king")test(blade===4&&swordDamage(level,blade)===65,"sword");
 if(job==="bone"){const before=shieldPoints;blockImpact(3,3);test(before-shieldPoints===2,"bone")}
 if(job==="hide")test(armor===2&&armorPercent()===45,"hide");
 if(job==="tooth"){charms.necklace="fang";test(swordDamage(level,blade)===61,"tooth")}
 return true;
};
window.showGear=()=>{
 enterGame(initial);
 for(const id of ["silver","wolf","knot","coin","stone","strand","deep","rage","night","whet","horn","heart","raven"])receive(charms,id);
 Object.assign(charms,{ring:"silver",cloak:"wolf",necklace:"knot"});
 renderGame();menu("bag");
};
`;
(async () => {
  const { items, dropIds, specialDrop, dropChance, freshGear } =
    await import("./treasures.mjs");
  const { carvings } = await import("./treasure-models.js");
  const found = new Set();
  for (const [lv, troll, pct] of [
    [1, false, 2],
    [2, false, 2],
    [3, false, 5],
    [4, false, 5],
    [5, false, 10],
    [7, false, 10],
    [8, false, 15],
    [10, false, 15],
    [11, false, 20],
    [20, true, 100],
  ]) {
    assert.equal(dropChance(lv, troll), pct / 100);
    assert.equal(
      specialDrop(lv, troll, freshGear(), [], () => pct / 100),
      null,
    );
    for (const grade of [0.02, 0.09, 0.3, 0.8])
      for (let i = 0; i < 10; i++) {
        const seq = [pct / 100 - 0.00001, grade, i * 0.1];
        const id = specialDrop(lv, troll, freshGear(), [], () => seq.shift());
        assert(items[id] && carvings[id].length);
        if (grade === 0.02) assert.equal(items[id].grade, 4);
        found.add(id);
      }
  }
  // Troll hide is the fallback after the unique drops have been exhausted.
  const gear=freshGear();
  gear.owned=["heart","tooth","night","bone"];gear.stones=5;
  assert.equal(specialDrop(20,true,gear,[],()=>.99),"hide");
  found.add("hide");
  assert.deepEqual(found,new Set(dropIds));
  console.log("All drop tiers and models passed");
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
      require("url").pathToFileURL(process.cwd() + "/README.md").href,
    );
    await p.setContent(
      fs.readFileSync("index.html", "utf8").split("<script>")[0],
    );
    const contents =
      fs
        .readFileSync("game.js", "utf8")
        .replace(/requestAnimationFrame\(frame\);?\s*$/, "") + probe;
    await p.addScriptTag({
      content: es.buildSync({
        stdin: { contents, resolveDir: process.cwd() },
        bundle: true,
        loader: { ".mp3": "base64" },
        write: false,
      }).outputFiles[0].text,
    });
    assert.deepEqual(errors, []);
    await p.evaluate(() => firstRelic());
    await p.screenshot({path:"views/first-relic.png"});
    assert(await p.evaluate(() => auditGear()));
    console.log("Pickups, equipment, powers, legends and saves passed");
    for (const job of ["king", "hide", "bone", "tooth"]) {
      assert(await p.evaluate((j) => checkCraft(j), job));
      console.log("Resumed and completed", job);
    }
    await p.evaluate(() => showGear());
    await p.screenshot({ path: "views/rare-bag.png" });
    await p.getByRole("button", { name: /All relics/ }).tap();
    await p.screenshot({ path: "views/rare-pack.png" });
    for (const [width, height] of [
      [390, 844],
      [320, 568],
      [844, 390],
      [1280, 720],
    ]) {
      await p.setViewportSize({ width, height });
      assert(
        await p.evaluate(() => {
          const x = document.querySelector(".sheetBody");
          return (
            x.scrollWidth <= x.clientWidth + 1 &&
            document.querySelector("footer .resume").getBoundingClientRect()
              .bottom <=
              innerHeight + 1
          );
        }),
        "Overflow " + width,
      );
    }
    assert.deepEqual(errors, []);
    console.log("Portrait and desktop relic inventory passed");
  } finally {
    await b.close();
  }
})();
