const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const worker=()=>actors.find(a=>a.friend&&a.id===6);
const step=n=>{while(n-->0)update(1/30)};
const setup=()=>{
 enterGame(initial);start();trust=80;
 for(const a of patrol){a.life=0;a.returnAt=1e6}
 nextPatrolCheck=1e6;
 life.restore({...life.snapshot(),next:1e6,raid:null},8);
};
window.allRepairs=()=>{
 setup();
 setBrokenCrates(2**crateSites.length-1);
 const log=[];
 for(let i=0;i<20;i++){
  step(240);
  log.push([8*(i+1),brokenCrates&0xfffff,life.snapshot().repairs,actors.filter(a=>a.friend&&[6,3,5,9].includes(a.id)).map(a=>[a.id,a.activity,+a.x.toFixed(1),+a.z.toFixed(1)])]);
  if(!crateSites.some(c=>!c.viking&&(brokenCrates&c.bit)))break;
 }
 check(brokenCrates===crateSites.filter(c=>c.viking).reduce((m,c)=>m|c.bit,0),"no raiders available");
 return log;
};
window.startRepair=()=>{
 setup();
 const c=crateSites[3];Object.assign(player,{x:c.x+2.15,z:c.z+2.48});
 yaw=-.72;pitch=-.31;eye=ground(player.x,player.z)+1.65;
 const rand=Math.random;Math.random=()=>.01;breakCrate(c);Math.random=rand;
 return [c,worker().x,worker().z];
};
window.showRepair=(n)=>{
 step(n);renderGame();const a=worker();
 return [a.activity,a.x,a.z,life.snapshot().repairs[0],brokenCrates];
};

window.repairChecks=()=>{
 const c=crateSites[3],progress=()=>life.snapshot().repairs[0]?.[1];
 startRepair();step(30);
 check(progress()<0&&store.parse(JSON.stringify(snapshot())),"waiting save");
 for(let i=0;i<800&&!(progress()>1);i++)step(1);
 check(worker().mallet?.visible&&worker().activity==="repairing crate","tool");
 const before=progress(),s=store.parse(JSON.stringify(snapshot()));
 check(s&&s.drops.length===1,"mid repair save");enterGame(s);
 check(progress()===before&&can(c.x,c.z),"reload");
 const workerA=worker();
 const goBack={x:player.x,z:player.z};
 Object.assign(player,{x:c.x,z:c.z});step(46);
 check(brokenCrates===c.bit&&progress()===before,"player clearance");
 Object.assign(player,goBack);
 workerA.alarm={enemy:player,wait:5};workerA.fright=3;step(12);
 check(progress()===before,"danger pause");
 workerA.alarm=null;workerA.fright=0;elapsedDay=12*hourSeconds;step(15);
 check(progress()===before,"night pause");
 elapsedDay=24*hourSeconds;
 for(let i=0;i<1000&&brokenCrates;i++)step(1);
 check(!brokenCrates&&repairedCrates===c.bit&&!can(c.x,c.z),"finished collision");
 const done=store.parse(JSON.stringify(snapshot()));
 check(done&&!done.drops.length&&done.tonic===initial.tonic+1,"unobstructed pickup");
 enterGame(done);check(repairedCrates===c.bit&&trust===77,"save restored");
 const random=Math.random;Math.random=()=>.001;breakCrate(c);Math.random=random;
 check(!spoils.snapshot().length&&trust===74,"no duplicate loot");
 const legacy={...done};delete legacy.repairedCrates;delete legacy.village.repairs;
 check(store.parse(JSON.stringify(legacy)),"legacy");
 check(!store.parse(JSON.stringify({...done,repairedCrates:2**crateSites.length})),"invalid repair bit");
 const south=crateSites.find(c=>c.town===4);
 const migrated=store.parse(JSON.stringify({...legacy,x:south.x,z:south.z}));
 check(migrated&&(migrated.brokenCrates&south.bit),"new crate avoids old player");
 startRepair();step(540);
 const saved=store.parse(JSON.stringify(snapshot()));
 check(saved&&!saved.brokenCrates&&saved.drops.length===1&&can(saved.drops[0].x,saved.drops[0].z,.05),"unclaimed loot");
 setup();check(!repairedCrates&&!brokenCrates,"reset");
};
window.raiderRepairs=()=>{
 enterGame(initial);start();life.restore({...life.snapshot(),next:1e6,raid:null},8);
 player.x=-63;player.z=98;nextPatrolCheck=1e6;
 const mask=crateSites.filter(c=>c.viking||c.town===4).reduce((m,c)=>m|c.bit,0);
 setBrokenCrates(mask);
 let active=false;
 for(let i=0;i<60&&brokenCrates;i++){
  step(30);
  if(!active&&life.snapshot().repairs.slice(5).some(row=>row&&row[1]>0)){
   const saved=store.parse(JSON.stringify(snapshot()));
   check(saved&&patrol.some(a=>a.duty==="rebuild"),"Viking worker");
   enterGame(saved);active=true;
   check(JSON.stringify(life.snapshot().repairs)===JSON.stringify(saved.village.repairs),"camp progress restored");
  }
 }
 check(active&&!brokenCrates&&repairedCrates===mask,"all camps and Southwatch repaired "+brokenCrates);
 check(store.parse(JSON.stringify(snapshot())),"repaired camps save");
 const c=crateSites.find(c=>c.viking),before=trust;
 breakCrate({...c,y:ground(c.x,c.z)});
 check(trust===before&&!spoils.snapshot().length,"no infinite silver");
};
window.rows=()=>{
 let masks=[];
 for(let i=0;i<5;i++){
  setup();setBrokenCrates(crateSites.filter(c=>!c.viking&&Math.log2(c.bit)%5===i).reduce((m,c)=>m|c.bit,0));
  for(let s=0;s<120&&brokenCrates;s++)step(15);
  masks.push(brokenCrates);
 }
 return masks;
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

    await p.evaluate(() => repairChecks());
    await p.evaluate(() => raiderRepairs());
    assert.deepEqual(await p.evaluate(() => rows()), [0, 0, 0, 0, 0]);
    const log = await p.evaluate(() => allRepairs());
    assert.equal(log.at(-1)[1], 0);
    console.log("All village crates rebuilt", log.at(-1)[0]);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
