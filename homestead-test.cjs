const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const go=(x,z)=>{Object.assign(player,{x,z});yaw=Math.PI;pitch=-.12;eye=1.65;start();update(0)};
const button=text=>[...$("panel").querySelectorAll('button')].find(b=>b.textContent.includes(text));
const tap=text=>{const b=button(text);check(b&&!b.disabled,text+" unavailable");b.click()};
const reload=()=>{const saved=store.parse(JSON.stringify(store.current));check(saved,"autosave");enterGame(saved)};
window.auditCottage=async()=>{
 const old=structuredClone(initial);delete old.homestead;old.layout=10;old.x=3;old.z=14;old.trust=72;
 old.drops=[{kind:"iron",count:2,x:3,z:14}];
 const migrated=store.parse(JSON.stringify(old));check(migrated&&migrated.trust===72&&can(migrated.x,migrated.z)&&can(migrated.drops[0].x,migrated.drops[0].z),"old save");
 for(const bad of [null,{...home,built:2},{...home,built:9,garden:-1},{...home,stock:[2,2,2,2]}])check(!store.parse(JSON.stringify({...initial,homestead:bad})),"reject invalid home");
 flood(0,0);
 for(const [x,z] of [[5,10],[5,13],[5,15],[1,15],[9,14],[12,14]])check(steps[idx(x,z)]>0,"route "+x+","+z);
 go(4.8,15);rest();check(!bedside()&&!paused&&$("rest").hidden,"ruined bed");
 go(5.5,10);check($("talk").textContent.includes("abandoned"),"inspect prompt");
 interact();check(button("Restore").disabled&&!button("Build ·"),"only restoration available");close();
 const legacy=structuredClone(initial);legacy.homestead.built=127;
 delete legacy.homestead.deposits;legacy.homestead.stock[0]=7;
 legacy.homestead.garden=legacy.homestead.trap=Date.now();
 const converted=store.parse(JSON.stringify(legacy))?.homestead;
 check(converted?.built===(127|128|512|1024|2048|16384)&&converted.stock[0]===7&&converted.garden===legacy.homestead.garden,"keep old fittings and production");
 for(const deposits of [{0:{timber:5}},{0:{timber:-1}},{0:{fish:1}},{1:{iron:1}},[],null])
 check(!store.parse(JSON.stringify({...initial,homestead:{...home,deposits}})),"invalid deposits");
 const supply=label=>$("panel").querySelector('[aria-label="'+label+'"]').click();
 const build=()=>{const b=$("panel").querySelector(".buildNow");check(!b.disabled,"build available");b.click();b.click();check(restoration.active&&!paused&&!view.visible,"repair started")};
 const finish=()=>{
   for(let i=0;i<260&&restoration.active;i++)update(1/60);
   check(!restoration.active&&view.visible&&!$("hud").classList.contains("atSmith"),"finish work");
 };
 const pick=i=>{tap(i<8?"Projects":"Finishes");$("panel").querySelector('[data-job="'+i+'"]').click()};
 iron=1;cargo.timber=2;interact();tap("Deposit available");
 check(cargo.timber===0&&iron===0&&home.deposits[0].timber===2&&button("Restore").disabled,"partial shelter");
 close();reload();go(5.5,10);interact();supply("Return one timber");
 check(cargo.timber===1&&home.deposits[0].timber===1,"withdraw saved deposit");
 supply("Deposit one timber");close();cargo.timber=3;interact();build();
 check(cargo.timber===1&&iron===0&&home.built===1&&!home.deposits[0],"pay once");
 menu("bag");check(!paused,"no menu overlap");
 menu("pause");check(paused,"pause during work");close();finish();
 check(!homeFires.some(f=>f.lit),"shelter stays drab");
 reload();go(4.8,15);check(bedside()&&!$("rest").hidden,"first repair unlocks rest");
 Object.assign(cargo,{timber:200,fieldstone:200,seeds:20,hacksilver:300,leather:20});iron=60;
 interact();pick(15);tap("Deposit available");tap("Back");tap("Home");pick(6);
 supply("Deposit one timber");build();check(home.built===65&&cargo.timber===182&&home.deposits[15].timber===12,"path without spending porch stock");
 update(.08);reload();check(!restoration.active&&view.visible&&homeFires[2].lit&&home.built===65&&cargo.timber===182,"close mid-repair");
 for(const i of [15,1,7,8,9,10,11,12,13,14,4,3,2,5]){
   interact();pick(i);build();finish();check(home.built&(1<<i),"job "+i);
   if(i===15)check(cargo.timber===182,"reserved porch already paid");
   const rank={1:"Weathered Cottage",10:"Comfortable Homestead",14:"Fine Norse Residence",5:"Hall of the Rope-Cutter"}[i];
   if(rank)check($("forging").textContent.includes(rank),"rank "+rank);
 }
 check(home.built===65535&&!Object.keys(home.deposits).length&&homeFires.every(f=>f.lit),"all projects");
 reload();interact();check($("panel").textContent.includes("100% restored"),"full progress persisted");
 tap("Open storage");const loaves=bread;
 $("panel").querySelectorAll(".storeRow")[1].querySelector("button").click();
 check(bread===loaves-1&&home.stock[1]===1,"deposit");
 close();reload();interact();tap("Open storage");$("panel").querySelectorAll(".storeRow")[1].querySelectorAll("button")[1].click();
 check(bread===loaves&&!home.stock[1],"withdraw");close();
 go(4.8,15);hp=12;check(bedside(),"bed");wake();check(hp===maxHealth(level)&&timeOfDay===6,"rest");
 interact();check(button("Harvest").disabled&&button("Collect").disabled,"no fast forward");close();
 check(deeds.has("barley")&&deeds.has("creel")&&!deeds.has("harvest")&&!deeds.has("catch"),"building and sleeping do not give harvest deeds");
 home.garden-=3*3600000;home.trap-=4*3600000;persist();reload();menu("deeds");
 for(const k of ["harvest","catch"])check($("panel").querySelector("[data-deed="+k+"] .gauge i")?.style.width==="50%","offline progress "+k);
 close();home.trap=Date.now()-8*3600000+150;menu("deeds");
 await new Promise(resolve=>setTimeout(resolve,300));
 check($("panel").querySelector("[data-deed=catch]").textContent.includes("Ready at")&&!deeds.has("catch"),"timer updates in open journal");
 close();home.garden-=4*3600000;home.trap-=3*86400000;persist();reload();
 menu("deeds");check($("panel").querySelector("[data-deed=catch]").textContent.includes("Ready at")&&!deeds.has("catch"),"waiting alone cannot earn a catch");close();
 go(1,14.5);interact();tap("Harvest");check(bread===loaves+1&&button("Harvest").disabled&&Date.now()-home.garden>=3600000,"garden remainder");
 check(deeds.has("harvest")&&!deeds.has("catch")&&$("panel").textContent.includes("First harvest"),"first loaf");
 const bottles=tonic;tap("Collect");check(deeds.has("catch")&&$("panel").textContent.includes("First catch"),"first catch");check(fish===3&&button("Collect").disabled,"fish cap");
 tap("Brew");check(fish===1&&tonic===bottles+1,"brew");close();reload();interact();check(button("Collect").disabled&&fish===1,"no double collection");close();
 check(deeds.has("harvest")&&deeds.has("catch"),"saved harvest deeds");
 const stats=snapshot().deedStats;check(stats.angler===3&&stats.baker===1&&stats.hearth===1,"entire harvest and actual rests");
 enterGame(initial);check(!deeds.has("harvest")&&!deeds.has("catch")&&!home.built&&!homeFires.some(f=>f.lit)&&!bedside(),"new game reset");
};window.viewHome=(mask,x,z,angle,pitchA,hour=11,ui=false)=>{
 if(paused)close();
 enterGame(initial);
 home.built=mask;home.garden=mask&8?Date.now()-86500000:0;home.trap=mask&16?Date.now()-86500000:0;
 showCottage(home);iron=15;fish=3;Object.assign(cargo,{timber:7,fieldstone:5,seeds:1,hacksilver:12});
 Object.assign(player,{x,z});yaw=angle;pitch=pitchA;eye=ground(x,z)+1.65;elapsedDay=((hour+16)%24)*hourSeconds;
 start();update(.016);renderGame();$("hud").hidden=!ui;
 if(!ui){view.visible=false;renderGame();view.visible=true}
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

    await p.evaluate(() => auditCottage());
    console.log(
      "Homestead upgrades, costs, storage, sleep, offline production, cooking, routes and saves passed",
    );
    const shot = async (name, ...q) => {
      await p.evaluate((args) => viewHome(...args), q);
      await p.screenshot({ path: "views/cottage-" + name + ".png" });
    };
    await shot("before", 0, 3, 5.3, 2.82, 0.075);
    await shot("after", 65535, 3, 5.3, 2.82, 0.075, 11);
    await shot("trail-old", 1, -0.1, 8.4, 2.14, -0.12, 16);
    await shot("trail-new", 65, -0.1, 8.4, 2.14, -0.12, 16);
    await shot("hearth", 65535, 5.5, 11.07, Math.PI, -0.145, 18);
    await shot("garden", 65535, 1, 9.5, 2.93, -0.16, 9);
    await shot("evening", 65535, 4.15, 4.78, 2.99, 0.058, 18.9);
    await shot("in", 65535, 5.5, 11.97, Math.PI, -0.14, 19);
    await shot("path", 65535, 0.17, 7.7, 2.1, -0.13, 18);
    await shot("menu", 1, 5.5, 10.3, Math.PI, 0, 10, true);
    await p.tap("#talk");
    await p.screenshot({ path: "views/cottage-upgrades.png" });

    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
