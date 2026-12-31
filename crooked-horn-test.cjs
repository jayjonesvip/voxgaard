const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(v,m)=>{if(!v)throw Error(m)};
const advance=n=>{for(let j=0;j<n;j++)update(1/60)};
function visit(x,z,lv=3,angle=0,down=-.11,h=8){
 enterGame({...initial,x,z,level:lv,xp:xpFloor(lv),started:true,elapsedDay:(h-8)*12.5,trust:32});
 yaw=angle;pitch=down;eye=ground(x,z)+1.65;update(0)
}
const X=pubX,Z=pubZ;
window.sceneAt=(kind,lv=3)=>{
 if(kind==='hall')visit(X+2,Z+11,lv,-.19,.067);
 if(kind==='window')visit(X-3,Z+5.5,lv,0,-.092);
 if(kind==='crew')visit(X+.04,Z+3.87,lv,-.48,-.094);
 if(kind==='bar'||kind==='drink'){
 visit(X+1.68,Z-1.58,6,0,-.182);cargo.hacksilver=18;hp=35;advance(2);interact();
 if(kind==='drink')document.querySelectorAll('#panel button')[1].click();
 }
 if(kind==='trophy'){
 visit(homeX,homeZ-.91,4,Math.PI,.075);home.built=7;showCottage(home);deeds.mark("troll");update(0);interact();
 }
 if(kind==='troll'){
 visit(-100,-32,4,0,.02,19);advance(100);const a=trolls.actor;check(a.life,"spawn");
 trolls.hit(780,elapsedDay);
 for(let i=0;i<160&&hypot(a.x-player.x,a.z-player.z)>4.78;i++)advance(1);
 }
 renderGame();
 return [player.x,player.z,can(player.x,player.z),ground(player.x,player.z),pub.drinking,pub.hostile,paused,level,pub.crowd?.map(a=>[a.life,a.x,a.z]),trolls.actor.life,deeds.snapshot()];
};
window.playClip=(kind,n)=>{
 for(let j=0;j<n;j++){
 if(kind==="troll"){const a=trolls.actor;yaw=Math.atan2(a.x-player.x,player.z-a.z);guard=true;pitch=.008;}
 advance(1);
 }
 if(kind!=='drink')rig.root.visible=shield.visible=false;
 renderGame();
 return [hp,cargo.hacksilver,pub.hostile,player.x,player.z];
};
window.exercise=()=>{
 const load=()=>{const s=store.parse(JSON.stringify(snapshot()));check(s,"valid save "+JSON.stringify(snapshot().pub));enterGame(s)};
 sceneAt("troll");
 check(trolls.health===1720&&trolls.actor.level===20,"wound");
 trolls.tick(.1,t,elapsedDay,6,level,false);load();check(trolls.health===1720,"dawn");
 advance(100);check(trolls.actor.life===1720,"wounds persist");
 hp=0;load();check(trolls.health===1720,"death");
 sceneAt("troll");
 const old=xp;
 trolls.hit(3000,elapsedDay);trolls.hit(3000,elapsedDay);
 const silver=spoils.snapshot().find(d=>d.kind==="hacksilver");
 check(xp===old+1000&&trust===57&&silver.count>=100&&silver.count<=150&&spoils.snapshot().length>=2,"one reward");
 load();elapsedDay+=300;advance(130);check(!trolls.actor.life&&deeds.has("troll"),"no respawn");
 sceneAt("trophy");load();check(deeds.has("mount"),"mount");
 visit(X-3,Z+5.63,3,0,-.1,11);
 for(let j=0;j<540;j+=6){
 advance(6);
 check(pub.crowd.every(a=>can(a.x,a.z,.3)),"unobstructed doorway "+JSON.stringify(pub.crowd.map(a=>[a.x,a.z])));
 }
 check(pub.crowd.every(a=>a.z>Z+4.5),"patrons leave through door");
 sceneAt("window",1);advance(185);check(!pub.hostile&&!deeds.has("round"),"safe outside");
 for(let lv of [1,2,3,5,6]){
 sceneAt("crew",lv);advance(112);
 check(pub.hostile===(lv<=2),"entry "+lv);
 if(lv===1){
 check(pub.crowd.every(a=>a.awake),"all attack");load();check(pub.hostile,"reload combat");
 advance(410);check(hp<100,"reach player "+JSON.stringify(snapshot().pub));
 }
 if(lv>=3){
 const a=pub.crowd[2];Object.assign(player,{x:a.x+1.15,z:a.z});yaw=-Math.PI/2;
 contact(null);check(pub.hostile&&a.life<64,"retaliation");
 for(const b of [...pub.crowd].reverse()){
  Object.assign(player,{x:b.x,z:b.z-1.04});yaw=Math.PI;contact(null);contact(null);
 }
 check(deeds.has("brawl")&&kills===3,"brawl");load();check(!pub.crowd.some(b=>b.life),"stay down");
 elapsedDay+=300;advance(4);check(pub.crowd.every(a=>a.life===64),"morning reset")
 }
 }
 sceneAt("drink");advance(255);check(cargo.hacksilver===13&&hp===70&&deeds.has("mead")&&!pub.drinking,"paid round");
 deeds.mark("troll");interact();document.querySelectorAll("#panel button")[2].click();advance(255);
 check(pub.buff>elapsedDay&&cargo.hacksilver===13&&pub.snapshot().paid,"comp");
 load();interact();document.querySelector("#panel button").click();advance(255);
 check(cargo.hacksilver===11,"only one free drink");
 visit(X+1.68,Z-1.57,6,0,0,12);check(!pub.crowd,"gone by noon");
 check(!pub.hit(0,0,1000),"protected bartender");
 const oldSave=structuredClone(initial);oldSave.layout=12;delete oldSave.pub;delete oldSave.legacyLegend;oldSave.troll={delay:90};oldSave.elapsedDay=70;
 oldSave.x=X;oldSave.z=Z+4.5;
 const migrated=store.parse(JSON.stringify(oldSave));check(migrated&&can(migrated.x,migrated.z),"legacy position");enterGame(migrated);check(trolls.health===0,"legacy slayer");
 // Freeze the original IDs. New deeds can be inserted anywhere in the journal.
 const oldJournal=["town0","town1","town2","town3","town4","viking","raid","troll","wolf","bear","rat","snake","fish","crate","trust","home","sleep","barley","creel","complete","sword","shield","armor","stones","island","draugr"];
 enterGame({...oldSave,deeds:oldJournal});check(deeds.title(),"legacy title");load();check(deeds.title(),"title retained");
 visit(0,0,10);people.meet("Eirvox");people.meet("Voxulf");menu("deeds");
 const row=document.querySelector("[data-deed=faces]");
 check(row.textContent.includes("1 / 22")&&deeds.has("lv10")&&!deeds.has("lv20"),"friendly introductions");
 row.scrollIntoView({block:"center"});
 return "troll · pub · drinks · deeds · legacy saves";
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
    assert.deepEqual(errors, []);

    fs.mkdirSync("views", { recursive: true });
    console.log(await p.evaluate(() => exercise()));
    await p.screenshot({ path: "views/p-progress.png" });
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
