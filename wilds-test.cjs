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
 const safe=store.parse(JSON.stringify(old));check(safe?.actors.length===26&&vikingGround(safe.actors[0].x,safe.actors[0].z),"old patrol relocated");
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
 enterGame(initial);near=actors.find(a=>a.friend&&!a.elder&&a!==smith);timeOfDay=17;menu("talk");check(/troll/i.test($("panel").innerText),"warning");close();
 enterGame(initial);Object.assign(player,{x:-35,z:-14});elapsedDay=100;timeOfDay=18;started=true;update(0);
 const a=trolls.actor,run=(h,n)=>{for(let j=0;j<n;j++)trolls.tick(1/60,t,elapsedDay,h,level,false)};
 run(17.99,120);check(!a.life,"daytime");run(18,100);check(a.life&&a.level>=level+2&&a.level<=level+4,"dusk");
 const health=a.life;trolls.hit(1,elapsedDay);load();check(a.life===health-1,"troll restore");
 run(5.99,1);check(a.life,"before dawn");run(6,1);check(!a.life,"dawn");
 run(21,100);check(a.life,"night");
 const d=()=>hypot(a.x-player.x,a.z-player.z);
 for(let i=0;i<600&&!a.wind;i++)run(21,1);
 check(a.wind>0&&d()<3,"pursuit");yaw=Math.atan2(a.x-player.x,player.z-a.z);
 guard=true;run(21,41);check(hp===100&&energy===71,"shield");
 guard=false;run(21,105);check(hp<60,"heavy strike");
 const before=a.life;contact(null);check(a.life<before,"sword hit");
 Object.assign(player,{x:-63,z:0});run(21,200);check(!a.life,"escape");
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
