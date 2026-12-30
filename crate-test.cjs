const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);
const first={...snapshot(),trust:50}; // Give theft and damage penalties room to apply.
const aimAt=(x,z,tx,tz)=>{
 player.x=x;player.z=z;eye=ground(x,z)+1.65;
 yaw=Math.atan2(tx-x,z-tz);pitch=Math.atan2(ground(tx,tz)+.43-eye,hypot(tx-x,tz-z));
 update(0);renderGame();
};
const step=n=>{for(let i=0;i<n;i++)update(1/60);renderGame()};
const check=(v,msg)=>{if(!v)throw Error(msg)};
const sample=crateSites[3];
window.aimRack=(i,range=1.75)=>{
 const f=rack[i];
 player.x=f.x-range;player.z=f.z;eye=ground(player.x,player.z)+1.65;
 yaw=Math.PI/2;pitch=Math.atan2(f.y-eye,range);
 update(0);renderGame();
 return [can(player.x,player.z),fishTarget?.bit??0,$("talk").innerText];
};
window.prepareFish=()=>{
 enterGame(first);hp=70;hud();
 check(!window.aimRack(1,3)[1],"out of reach");
 return window.aimRack(2);
};
window.checkFish=()=>{
 interact();
 check(fish===1&&trust===45&&takenFish===4&&!aimFish(),"fish theft");
 const restored=store.parse(JSON.stringify(snapshot()));
 enterGame(first);check(!takenFish&&!fish,"fish reset");
 enterGame(restored);check(fish===1&&trust===45&&takenFish===4&&!aimFish(),"fish restored");
 renderGame();
};
window.checkMeal=()=>{
 check(hp===90&&fish===0&&trust===45,"meal");
 for(let i=0;i<6;i++)if(i!==2){
  check(window.aimRack(i)[1]===(1<<i),"fish "+i);interact();
 }
 check(!fishMesh.visible&&trust===20&&fish===5,"rack not empty");
 life.tick(.01,219.99,5.99,t);life.tick(.01,220,6,t);
 check(fishMesh.visible&&takenFish===0&&fish===5,"restock");
 trust=1;window.aimRack(0);interact();check(trust===0,"negative trust");
 const old={...first,xp:1290,level:7,xpCredit:undefined,fish:undefined,takenFish:undefined};
 const migrated=store.parse(JSON.stringify(old));
 enterGame(migrated);
 check(xp===1290&&level===7&&fish===0&&takenFish===0,"old save");
 const remain=xpFloor(8)-xpCredit-xp;
 check(remain>0&&remain<45,"lost fraction");
 gainXP(remain-1);check(level===7,"early promotion");
 gainXP(1);check(level===8,"missed promotion");
 check(store.parse(JSON.stringify(snapshot())).xpCredit===xpCredit,"double credit");
};
window.readyCrate=()=>{
 enterGame(first);
 const {x,z}=sample;
 aimAt(x+.14,z+1.98,x,z);
 check(can(player.x,player.z),"blocked player");
 check(!can(x,z),"crate should block before strike");
 check(!$("quarry").hidden&&$("quarry").textContent.includes("Village crate"),"missing crate hint");
};
window.smash=()=>{
 check(hitPending,"attack tap did not start swing");
 const original=Math.random;
 try{
   step(17);
   check(!brokenCrates,"early contact");
   Math.random=()=>.21;
   step(1);
 }finally{Math.random=original;}
 step(13);
 check(brokenCrates===sample.bit,"wrong target "+brokenCrates);
 check(can(sample.x,sample.z),"collision remained");
 check(bread===first.bread&&spoils.snapshot()[0]?.kind==="bread","bread should land before pickup");
 step(42);
 const state=snapshot(),loaded=store.parse(JSON.stringify(state));
 check(loaded && loaded.bread===first.bread && loaded.drops.length===1,"pending pickup not saved");
 for(const field of [{kind:"bad"},{count:-1},{x:9000},{z:null}]){
   const drops=[{...state.drops[0],...field}];
   check(!store.parse(JSON.stringify({...state,drops})),"invalid pickup");
 }
 enterGame(loaded);
 check(spoils.snapshot().length===1,"missing drop after resume");
 keys.w=1;step(18);keys.w=0;
 check(!spoils.snapshot().length,"pickup persisted during collection");
 const packed=store.parse(JSON.stringify(snapshot()));
 check(packed&&packed.drops.length===0&&packed.bread===first.bread+1,"duplicate after save");
 check(bread===first.bread+1&&iron===first.iron&&tonic===first.tonic,"loot");
 check($("bread").textContent===String(bread)&&$("pickup").textContent.includes("+1 bread"),"feedback");
 check(trust===first.trust-3&&xp===0&&kills===0,"reward leaked to progression");
};
window.raidCrate=(index=0)=>{
 enterGame(first);
 const c=crateSites.filter(c=>c.viking)[index];
 for(let j=0;j<32;j++){
 const theta=2*pi*j/32;
 const x=c.x+1.75*sin(theta),z=c.z+1.75*cos(theta);
 if(!can(x,z))continue;
 aimAt(x,z,c.x,c.z);
 if(crates.aim(camera.position,yaw,pitch,brokenCrates)?.bit===c.bit){
 check($("quarry").textContent.includes("Viking crate")&&$("quarry").textContent.includes("No trust loss"),"marked crate");
 return c;
 }
 }
 throw Error("Cannot aim "+index)
};
window.campStrike=()=>{
 const original=Math.random;
 try{
  step(17);check(!brokenCrates,"early Viking crate break");
  Math.random=()=>.2;
  step(1);
  check(brokenCrates===crateSites.find(c=>c.viking).bit && trust===50,"camp strike");
  check($("notice").textContent.includes("Ambush!")&&bread===first.bread&&spoils.snapshot()[0]?.kind==="bread","camp loot and alarm");
  const hunter=patrol.find(a=>a.awake&&dist(a.x,a.z,player.x,player.z)<12);
  check(hunter&&!threat.hidden,"pursuit warning");
 }finally{Math.random=original}
};
window.raidRoll=(index,roll)=>{
 const c=window.raidCrate(index);
 const before=patrol.length;
 start();
 const original=Math.random;
 try{
   Math.random=()=>roll;
   breakCrate({...c,y:ground(c.x,c.z)});
   const result=$("notice").textContent;
   check(result.includes("Ambush!") === (roll<.25),"threshold "+index+" "+roll+" "+result);
   check(brokenCrates===c.bit&&trust===first.trust&&can(c.x,c.z,.05),"mask or trust");
   check(patrol.length===before&&patrol.some(a=>a.awake)===(roll<.25),"ambush roster");
   const pack=JSON.stringify(snapshot());
   breakCrate({...c,y:ground(c.x,c.z)});
   check(pack===JSON.stringify({...snapshot(),savedAt:JSON.parse(pack).savedAt}),"second roll");
   const restored=store.parse(pack);
   check(restored,"Viking crate save "+index);
   const attacker=patrol.findIndex(a=>a.awake);
   check(restored.actors.some(a=>a.awake)===(roll<.25),"saved alarm");
   enterGame(restored);
   // The normal detection tick can independently wake guards on load.
   check(brokenCrates===c.bit && trust===first.trust && (attacker<0||patrol[attacker].awake),"reload ambush "+index+" "+roll);
 }finally{Math.random=original}
};
window.directionCheck=()=>{
 enterGame(first);start();
 const a=patrol[0];
 Object.assign(player,{x:0,z:-7});yaw=0;pitch=0;eye=ground(player.x,player.z)+1.65;
 update(0);renderGame();
 Object.assign(a,{x:0,z:2,awake:false});
 warnOfVikings();check(threat.hidden,"idle");
 a.awake=true;
 for(const [i,name] of ["Behind","Rear right","Right","Front right","Ahead","Front left","Left","Rear left"].entries()){
   yaw=i*pi/4;
   warnOfVikings();
   check(!threat.hidden&&heading.textContent===name&&rangeLabel.textContent==="9 m","bearing "+name);
 }
 a.life=0;warnOfVikings();check(threat.hidden,"dead");
 a.life=a.full;a.z=9;warnOfVikings();check(threat.hidden,"out of range");
 yaw=0;a.x=6.36;a.z=-.64;warnOfVikings();
 check(heading.textContent==="Rear right"&&arc.style.transform==="rotate(135deg)","rear right arc")
};
window.crateChecks=()=>{
 step(47);strike();step(55);
 check(trust===47&&bread===3&&brokenCrates===sample.bit,"repeat reward");
 // A save on the newly cleared ground must validate even while the title
 // screen is displaying a new game with every crate intact.
 const {x,z}=sample;
 player.x=x;player.z=z;persist();
 const raw=JSON.stringify(store.current);
 enterGame(first);
 check(!brokenCrates&&!can(x,z)&&bread===2,"new game");
 const saved=store.parse(raw);
 check(saved&&saved.brokenCrates===sample.bit,"resume rejected");
 enterGame(saved);
 check(can(x,z)&&trust===47&&bread===3&&brokenCrates===sample.bit,"restore");
 const legacy={...first,brokenCrates:undefined};
 check(store.parse(JSON.stringify(legacy)).brokenCrates===0,"legacy");
 check(store.parse(JSON.stringify({...legacy,x,z})).brokenCrates===sample.bit,"legacy overlaps new box");
 check(!store.parse(JSON.stringify({...first,brokenCrates:2**crateSites.length})),"invalid bits");
 check(!store.parse(JSON.stringify({...first,x,z})),"inside intact crate");
 enterGame(first);
 trust=2;
 const roll=Math.random;
 try{ Math.random=()=>.99;breakCrate({...sample,y:ground(x,z)}); }finally{ Math.random=roll; }
 check(trust===0&&$("notice").innerText.includes("Empty crate")&&bread===first.bread,"empty crate penalty");
 enterGame(first);
 aimAt(x,z+3.9,x,z);
 strike();step(53);check(!brokenCrates,"beyond reach");
 aimAt(x,z+1.8,x,z);
 pitch=.1;strike();step(53);check(!brokenCrates,"above crate");
 aimAt(chestX,-10.1,chestX,-12);strike();step(53);
 check(!brokenCrates&&!can(chestX,-12)&&life.looted.size===0,"raid chest");
 const count=crateSites.length;
 for(const c of crateSites){
    let accessible=false;
    for(let i=0;i<24;i++){
      const theta=2*pi*i/24;
      const u=c.x+1.71*sin(theta),v=c.z+1.71*cos(theta);
      if(!can(u,v))continue;
      player.x=u;player.z=v;
      const origin=new T.Vector3(u,ground(u,v)+1.65,v);
      const pitch=Math.atan2(ground(c.x,c.z)+.43-origin.y,1.71);
      const seen=crates.aim(origin,-theta,pitch,brokenCrates);
      if(seen===null||seen.bit!==c.bit)continue;
      accessible=true;break;
    }
    check(accessible,"unreachable crate "+c.bit);
 }
 // Open the yard and ensure cached navigation and all collision shapes agree.
 const initialWalk=walk.slice();
 flood(0,0);
 setBrokenCrates(2**count-1);
 check(goal===-1,"stale path");
 for(const c of crateSites){
   check(can(c.x,c.z,.05),"blocked empty area "+c.bit);
   const u=Math.round(c.x),v=Math.round(c.z);
   check(walk[idx(u,v)]===+can(u,v,.34),"stale walk");
 }
 player.x=crateSites[1].x;player.z=crateSites[1].z;
 const yard=JSON.stringify(snapshot());
 enterGame(first);
 check(!!store.parse(yard),"empty yard save");
 check(walk.every((v,i)=>v===initialWalk[i]),"reset walk");
 check(!r.getContext().getError(),"WebGL");
 return count;
};
`;
(async () => {
  const { crateLoot } = await import("./crates.js");
  assert.deepEqual(
    [0.01, 0.11, 0.26, 0.35, 0.99].map((n) => crateLoot(n)),
    ["tonic", "iron", "bread", "timber", null],
  );
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      offline: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 500));
    });
    await p.route("http://voxgaard.test/", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: fs.readFileSync("index.html", "utf8").split("<script>")[0],
      }),
    );
    await p.goto("http://voxgaard.test/");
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
    const target = await p.evaluate(() => window.prepareFish());
    console.log(target);
    assert.deepEqual(target.slice(0, 2), [true, 4]);
    assert.match(target[2], /Steal fish.*5 trust/);
    await p.screenshot({ path: "views/crate-fish.png" });
    await p.tap("#talk");
    await p.evaluate(() => window.checkFish());
    await p.screenshot({ path: "views/crate-taken.png" });
    await p.tap("#bag");
    await p.getByRole("button", { name: /Eat salt fish/ }).tap();
    await p.evaluate(() => window.checkMeal());
    await p.evaluate(() => window.readyCrate());
    await p.screenshot({ path: "views/crate-ready.png" });
    await p.tap("#attack");
    await p.evaluate(() => window.smash());
    await p.screenshot({ path: "views/crate-split.png" });
    console.log(
      "Reachable crates",
      await p.evaluate(() => window.crateChecks()),
    );
    await p.evaluate(() => window.raidCrate());
    await p.screenshot({ path: "views/viking-crate.png" });
    await p.tap("#attack");
    await p.evaluate(()=>window.campStrike());
    for (let i = 0; i < 7; i++) {
      for (const roll of [0.25, 0.24999])
        await p.evaluate(([i, r]) => window.raidRoll(i, r), [i, roll]);
    }
    await p.evaluate(() => window.directionCheck());
    await p.screenshot({ path: "views/approach-warning.png" });
    assert.deepEqual(errors, []);
    console.log(
      "Touch attack, timing, loot, navigation, saves and supplies passed",
    );
  } finally {
    await browser.close();
  }
})();
