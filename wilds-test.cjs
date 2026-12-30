const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  es = require("esbuild");
const probe = `
import {survey as surveyMap} from "./atlas";
window.checkWilds=()=>{
 const check=(value,msg)=>{if(!value)throw Error(msg)};
 store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
 const stats=surveyMap({land,size,depth,x0,z0});
 flood(0,0);
 const reachable=steps.filter(s=>s>=0).length;
 check(Math.abs(stats.count/20885-1.5)<.001&&reachable>=17206*1.5,"expansion");
 const load=()=>{const s=store.parse(JSON.stringify(snapshot()));check(s,"save");enterGame(s)};
 for(const [x,z] of [[-159,2],[-65,106]]){
 check(steps[idx(x,z)]>150,"unreachable landmark");
 Object.assign(player,{x,z});load();check(player.x===x&&player.z===z,"new position");
 }
 // Walk only connected road cells, with the same clearance and step height as the player.
 function roadTrip(x,z,finishX,finishZ){
 const todo=[[x,z]],seen=new Set();
 for(let i=0;i<todo.length;i++){
 const [a,b]=todo[i];
 if(hypot(a-finishX,b-finishZ)<2)return;
 for(const [u,v] of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){
 const j=idx(u,v);
 if(seen.has(j)||!roadTiles[j]||!can(u,v)||!can((u+a)/2,(v+b)/2)||abs(ground(a,b)-ground(u,v))>.55)continue;
 check(!trolls.inside(u,v),"unsafe road");seen.add(j);todo.push([u,v]);
 }
 }
 throw Error("broken trail from "+x+","+z+" at "+JSON.stringify(todo.sort((a,b)=>b[1]-a[1]).slice(0,6)));
 }
 roadTrip(-108,-2,-159,2);roadTrip(-63,48,-67,106);
 const legacy=JSON.parse(JSON.stringify(initial));legacy.layout=7;legacy.actors=legacy.actors.slice(0,24);delete legacy.troll;
 Object.assign(legacy.actors.find(a=>a.id===7),{x:4,z:-5.9,homeX:4,homeZ:-5.9,personalTrust:95});
 const migrated=store.parse(JSON.stringify(legacy))?.actors.find(a=>a.id===7);
 check(migrated?.x===forgeX&&migrated.z===forgeZ+1&&migrated.personalTrust===95,"migration");
 enterGame(initial);
 for(const h of [20,6]){
 for(let i=0;i<180;i++)life.routine(smith,1/30,h,i/30,null,false);
 check(abs(smith.x-forgeX-(h===20?2.95:0))<.25,"shift "+h);
 }
 // A Viking already winding up loses aggro on entering the yard.
 enterGame(initial);Object.assign(player,{x:forgeX,z:forgeZ-7.9});start();
 const pursuer=patrol[0];Object.assign(pursuer,{x:forgeX,z:forgeZ-13.1,awake:true,wind:.01,attackYaw:0});
 check(!move(pursuer,0,.25),"yard boundary");update(.03);
 check(!pursuer.wind&&!pursuer.awake&&hp===100&&threat.hidden,"safe yard");
 check(posts.every(([x,z])=>vikingGround(x,z)),"safe posts");
 const old=JSON.parse(JSON.stringify(initial));old.layout=8;old.actors.length=24;Object.assign(old.actors[0],{x:forgeX,z:forgeZ+1});
 const safe=store.parse(JSON.stringify(old));check(safe?.actors.length===27&&vikingGround(safe.actors[0].x,safe.actors[0].z),"old patrol relocated");
 enterGame(initial);Object.assign(player,{x:forgeX-2.25,z:forgeZ+.8});yaw=pi/2;update(0);
 const button=()=>$("panel").querySelector("button");
 check(near===smith&&atForge()&&trust===0,"forge access");
 iron=6;bread=0;interact();check(button().disabled,"no bread");close();
 bread=2;for(let tier=2;tier<=3;tier++){interact();let buy=button();buy.click();buy.click();check(forging.active&&blade===tier-1&&bread===3-tier,"one payment");
 for(let i=0;i<120;i++)update(1/60);
 check(!rig.root.visible&&blade===tier-1&&$("forging").querySelector("span").textContent==="1 / 5","hammering");
 strike();check(!hitPending,"no strike while forging");
 load();check(!rig.root.visible&&forging.active,"forge resume");
 for(let i=0;i<300;i++)update(1/60);
 check(!forging.active&&rig.root.visible&&blade===tier&&bread===3-tier,"sword returned");}
 check(iron===0,"iron");load();check(blade===3&&bread===0,"upgraded sword retained");
 // Older saves start with oak. Ketvox's trade unlocks independently of his lore.
 const prior=JSON.parse(JSON.stringify(initial));delete prior.shieldTier;delete prior.shieldWork;delete prior.shieldRepair;delete prior.shieldPoints;
 for(let tier=1;tier<=3;tier++)check(store.parse(JSON.stringify({...prior,shieldTier:tier}))?.shieldPoints===shieldCapacity[tier],"legacy durability");
 enterGame(store.parse(JSON.stringify(prior)));
 check(shieldTier===1&&shields[0].visible,"legacy oak");
 Object.assign(player,{x:shieldX-1.05,z:shieldZ-1.55});yaw=2.68;
 for(const a of patrol)if(dist(a.x,a.z,shieldX,shieldZ)<18)a.life=0;
 iron=6;bread=3;trust=49;update(0);
 const upgrade=()=>Array.from($("panel").querySelectorAll("button")).find(b=>b.textContent.startsWith("Upgrade shield"));
 check(near===ketvox&&atShieldBench(),"Ketvox at his bench");
 interact();check(!upgrade(),"trust gate");close();
 trust=50;ketvox.personalTrust=85;interact();check(!upgrade(),"personal trust");close();ketvox.personalTrust=100;
 timeOfDay=19;interact();upgrade().click();check(!upgrade(),"after hours");close();timeOfDay=8;
 const normalCount=ketvox.parts.off.count;
 for(const tier of [2,3]){
   interact();upgrade().click();const pay=upgrade();check(!pay.disabled,"trade ready");
   pay.click();pay.click();for(let i=0;i<135;i++)update(1/60);
   check(forging.shieldWork&&!shield.visible&&shieldTier===tier-1&&ketvox.parts.off.count===normalCount-6,"riveting");
   const receipt=snapshot();check(receipt.iron===(tier===2?4:0)&&receipt.bread===(tier===2?2:0),"price");
   load();check(forging.shieldWork&&forging.elapsed===receipt.forging,"resume riveting");
   for(let i=0;i<300;i++)update(1/60);
   check(shieldTier===tier&&blade===1&&shields[tier-1].visible&&ketvox.parts.off.count===normalCount,"shield returned");
   load();check(shieldTier===tier&&shields.filter(s=>s.visible).length===1,"equipped shield restored");
   guard=true;energy=100;const attacker={x:player.x+sin(yaw),z:player.z-cos(yaw)};
   const impactSound=audio.block,hits=[];
   audio.block=(...hit)=>hits.push(hit);
   receiveBlow(attacker,55,29);check(abs(energy-(100-29*(tier===2?.8:.6)))<.001&&hp===100,"troll guard cost");
   const axe={...attacker,awake:true,wind:.01,attackYaw:-yaw,rank:{level:1,wait:1,damage:20}};
   energy=100;raiderAI(axe,1,-sin(yaw),cos(yaw),1,.02);
   check(abs(energy-(100-9*(tier===2?.8:.6)))<.001&&hp===100,"Viking guard cost "+[energy,hp,clear(axe,.06)]);guard=false;
   audio.block=impactSound;
   check(JSON.stringify(hits)===JSON.stringify([[tier,3],[tier,1]]),"one tier-specific sound per block");
 }
 check(!store.parse(JSON.stringify({...initial,shieldTier:4})),"invalid shield");
 check(!store.parse(JSON.stringify({...initial,shieldPoints:41})),"invalid points");
 check(!store.parse(JSON.stringify({...initial,shieldRepair:true})),"unpaid repair");
 check(shieldPoints===86,"upgrade restored and two hits wore shield");
 const front={x:player.x+sin(yaw),z:player.z-cos(yaw)};
 const ring=()=>$("block").dataset.wear;
 check(ring()==="good","green");
 guard=true;energy=0;receiveBlow(front,12);
 check(shieldPoints===86&&hp<100,"failed guard has no wear");
 hp=100;energy=100;shieldPoints=46;receiveBlow(front,12);
 check(shieldPoints===45&&ring()==="worn","yellow at half");
 shieldPoints=19;receiveBlow(front,12);
 check(shieldPoints===18&&ring()==="critical","red at 20%");
 shieldPoints=1;receiveBlow(front,12);check(hp===100&&shieldPoints===0&&!guard&&ring()==="broken","last block");
 check(!startGuard(),"broken guard");receiveBlow(front,12);check(hp===88,"broken hit");
 load();check(!shieldPoints&&shieldTier===3&&ring()==="broken","saved broken shield");
 const repair=()=>Array.from($("panel").querySelectorAll("button")).find(b=>b.textContent.startsWith("Repair"));
 trust=0;iron=1;bread=0;interact();repair().click();check(repair().disabled,"missing bread");close();
 bread=1;iron=0;interact();repair().click();check(repair().disabled,"missing iron");close();
 iron=1;timeOfDay=19;interact();repair().click();check(!repair(),"closed after hours");close();timeOfDay=8;
 ketvox.personalTrust=85;interact();check(!repair(),"personal grudge");close();ketvox.personalTrust=100;
 interact();repair().click();const mend=repair();mend.click();mend.click();
 for(let i=0;i<140;i++)update(1/60);
 check(forging.craft==="mend"&&!iron&&!bread&&!shieldPoints&&!shield.visible,"one charge, no early repair");
 load();check(forging.craft==="mend"&&forging.elapsed>2,"resume repair");
 for(let i=0;i<280;i++)update(1/60);
 check(!forging.active&&shieldPoints===90&&shieldTier===3&&ring()==="good"&&shield.visible&&blade===1,"full repair, same equipment");
 load();interact();check(!repair(),"no repair at full condition");close();
 check(startGuard(),"restored guard");guard=false;

 // Upgrade with no bread or village trust, even after finishing the sword.
 const unpatched=JSON.parse(JSON.stringify(initial));unpatched.actors.pop();unpatched.layout=9;
 delete unpatched.mailRings;delete unpatched.armorWork;unpatched.armor=1;
 Object.assign(unpatched,{x:leatherX,z:leatherZ});
 const restored=store.parse(JSON.stringify(unpatched));
 check(restored?.actors.at(-1).id===16&&restored.armor===1&&can(restored.x,restored.z,.3),"bench migration");
 enterGame(initial);
 for(const h of [20,6]){
 for(let i=0;i<850;i++)life.routine(leatherworker,1/30,h,i/30,null,false);
 check(leatherworker.activity===(h===20?"resting":"weaving"),"Freyvox shift "+[h,leatherworker.x,leatherworker.z,leatherworker.activity]);
 }
 enterGame(initial);blade=3;bread=0;iron=1;
 for(const a of patrol)if(dist(a.x,a.z,leatherX,leatherZ)<18)a.life=0;
 const visit=(forge=false)=>{
 Object.assign(player,forge?{x:forgeX-2.25,z:forgeZ+.8}:{x:leatherX-1.05,z:leatherZ-1.55});
 yaw=forge?pi/2:2.68;update(0);
 check(near===(forge?smith:leatherworker),"worker in reach");interact()};
 const order=()=>Array.from($("panel").querySelectorAll("button")).find(b=>/Stitch armor|Fit chainmail|Forge mail/.test(b.textContent));
 visit();check(order()?.disabled,"needs iron");close();
 iron=9;leatherworker.personalTrust=85;visit();check(!order(),"personal trust");close();leatherworker.personalTrust=100;
 visit();timeOfDay=19;menu("talk");check(!order(),"closed at night");close();timeOfDay=8;
 for(const [job,remaining,tier] of [["leather",7,1],["leather",4,2],["rings",0,2],["leather",0,3]]){
 if(job==="rings"){visit();check(!order(),"missing rings");close()}
 visit(job==="rings");const pay=order();check(pay&&!pay.disabled,"order "+job);pay.click();pay.click();
 for(let i=0;i<135;i++)update(1/60);
 check(forging.craft===job&&iron===remaining&&!rig.root.visible,"single charge");
 load();check(forging.craft===job&&forging.elapsed>2,"resume "+job);
 for(let i=0;i<300;i++)update(1/60);
 load();check(!forging.active&&armor===tier&&armorPercent()===20*tier&&blade===3&&mailRings===(job==="rings")&&iron===remaining,"delivered "+job);
 if(mailRings){visit(true);check(!order(),"no duplicate rings");close()}
 }
 visit();check(!order(),"finished mail");close();
 check(!store.parse(JSON.stringify({...initial,armorWork:"leather",armor:2,forging:1,x:leatherX-1,z:leatherZ-1})),"no fitting without rings");
 enterGame(initial);near=actors.find(a=>a.friend&&!a.elder&&a!==smith);timeOfDay=17;menu("talk");check(/troll/i.test($("panel").innerText)&&$("panel").innerText.includes("Deepwood"),"warning");close();
 enterGame(initial);
 const a=trolls.actor,run=(h,n)=>{for(let j=0;j<n;j++)trolls.tick(1/60,t,elapsedDay,h,level,false)};
 // All hunt cells must be wooded, on land and off every island road.
 const pines=grove.filter(tree=>trolls.inside(tree.x,tree.z));
 check(pines.length>=45,"Deepwood tree cover");
 check(pines.some(p=>p.broken)&&pines.some(p=>p.h>11),"snapped and mature trees");
 const debris=[];
 forestFloor((...b)=>debris.push(b),grove,land,can);
 check(debris.length>160&&debris.every(b=>trolls.inside(b[0],b[2])),"forest debris coverage");
 const originalCall=audio.distantTroll,heard=[];
 audio.distantTroll=(...args)=>{heard.push(args);return true};
 Object.assign(player,{x:-131,z:-16});
 run(14,180);check(!heard.length,"daytime silence");
 run(23,240);check(heard.length===1&&!a.life&&heard[0][1]<0,"one distant call from the north");
 Object.assign(player,{z:0});run(23,120);player.z=-16;run(23,180);
 check(heard.length===1,"no repeat on quick reentry");
 run(6,1);run(19,120);check(heard.length===2,"next evening");
 trolls.restore({health:0});run(21,160);check(heard.length===2,"no call after death");
 audio.distantTroll=originalCall;
 enterGame(initial);
 for(let x=x0;x<x0+size;x++)for(let z=z0;z<z0+depth;z++){
   if(!trolls.inside(x,z))continue;
   check(x>=-145&&x<=-83&&z>=-48&&z<=-18&&ground(x,z)>=0&&!roadTiles[idx(x,z)],"outside northern forest "+[x,z]);
   check(grove.filter(tree=>hypot(tree.x-x,tree.z-z)<=11).length>=8,"isolated grove "+[x,z]);
 }
 for(const [x,z] of [[-35,-14],[-88,0],[-159,2],[pubX,pubZ-6],[-125,14],[46,-92],[homeX,homeZ],...camps,...towns]){
   Object.assign(player,{x,z});run(0,140);
   check(!trolls.inside(x,z)&&!a.life,"unexpected night encounter at "+[x,z]);
 }
 // Reload an old hunt in a previously eligible grove. Keep the wounds alone.
 const oldHunt={...initial,x:-35,z:-14,started:true,elapsedDay:125,
   troll:{x:-35,z:-14,health:1740,life:1740,level:20,wind:.02,wait:0,facing:0}};
 const older=store.parse(JSON.stringify(oldHunt));
 check(older,"previous encounter save");enterGame(older);run(21,150);
 check(!a.life&&trolls.health===1740&&hp===100,"old hunt retreated");
 for(const [x,z] of [[-136,-32],[-116,-32],[-100,-32]]){
   Object.assign(player,{x,z});update(0);
   check(can(x,z)&&$("place").textContent==="The Deepwood","forest location "+[x,z]);
   run(21,89);check(!a.life,"entry grace");run(21,2);
   check(a.life===1740&&a.allowed(a.x,a.z)&&pines.filter(tree=>hypot(tree.x-Math.round(a.x),tree.z-Math.round(a.z))<=9).length>=8,"dense spawn "+[x,z]);
   run(6,1);
 }
 enterGame(initial);Object.assign(player,{x:-100,z:-32});elapsedDay=125;timeOfDay=18;started=true;update(0);
 run(17.99,120);check(!a.life,"daytime");run(18,100);check(a.life&&a.level===20&&a.life===2500,"dusk");
 const health=a.life;trolls.hit(1,elapsedDay);load();check(a.life===health-1,"troll restore");
 run(5.99,1);check(a.life,"before dawn");run(6,1);check(!a.life,"dawn");
 run(21,100);check(a.life===health-1,"night");
 const d=()=>hypot(a.x-player.x,a.z-player.z);
 for(let i=0;i<600&&!a.wind;i++)run(21,1);
 check(a.wind>0&&d()<3,"pursuit");yaw=Math.atan2(a.x-player.x,player.z-a.z);
 guard=true;run(21,41);check(hp===100&&energy===71,"shield");
 guard=false;run(21,105);check(hp<60,"heavy strike");
 const before=a.life;contact(null);check(a.life<before,"sword hit");
 // Cross the boundary within arm’s reach during the attack wind-up.
 Object.assign(player,{x:-99,z:-19});
 trolls.restore({...trolls.snapshot(),x:-99,z:-20,wind:.01,facing:0});
 check(a.life&&a.awake&&can(a.x,a.z)&&a.allowed(-99,-19)&&!a.allowed(-99,-18),"tree line");
 player.z=-18;const safeHealth=hp;run(21,2);
 check(!a.awake&&!a.wind&&hp===safeHealth&&a.z===-20,"strike cancelled at edge");
 run(21,200);check(!a.life&&trolls.health<before,"escape with wounds retained");
 return {stats,reachable};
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
      hasTouch: true,
      isMobile: true,
    });
    await p.goto(
      require("node:url").pathToFileURL(process.cwd() + "/README.md").href,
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
    console.log(await p.evaluate(() => window.checkWilds()));
  } finally {
    await b.close();
  }
})();
