const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  es = require("esbuild");
const probe = `
const cases=[
 ["lamp edge",2.49,-20,2.49,-12.6],
 ["lamp center",2.78,-20,2.78,-12.6],
 ["fence",-.4,-1.52,-6.7,-1.52],
 ["yard boxes",-13.1,-4.04,-6.5,-4.04],
 ["stores",3.4,-15.8,3.4,-8.48],
 ["pine",-12,-14.8,-12,-7.1],
 ["hall door",-3.7,-9,-8,-10.8],
 ["bridge post",1.31,-48.5,0,-57],
 ["arch",1.95,-125,1.95,-136],
 ["other Viking",0,-20,0,-11,0,-16],
 ["lamp by player",2.78,-19.4,2.78,-15.6],
 ["pole and crate",3.08,-1.4,3.08,-9.4],
 ["lamp near hall",-2.53,-20,-2.53,-11],
 ["supply corner",-.8,-12,5,-12],
 ["high pass",2.25,-86,2.25,-94],
 ["hidden at doorway",-59.27,31.552,-70.749,29.891],
 ["hearth corner",8.745,-124.261,6.784,-129.194],
 ["last stride",-68.267,-47.745,-73.418,-58.475],
];
window.steerTest=(hz)=>{
  const a=patrol[0],b=patrol[1],out=[];
  for(const actor of actors)actor.life=0;
  for(const [name,x,z,tx,tz,bx,bz] of cases){
    const item={name};out.push(item);
    Object.assign(a,{x,z,y:ground(x,z),life:64,awake:true,wind:0,wait:0,recovery:0,hit:0,stagger:0,followUp:false,navigation:null});
    Object.assign(player,{x:tx,z:tz});
    if(bx!==undefined)Object.assign(b,{x:bx,z:bz,life:64});else b.life=0;
    if(!can(x,z)||!can(tx,tz)){item.badStart=[can(x,z),can(tx,tz)];continue;}
    let traveled=0,stopped=0,maxStop=0;
    for(let n=0;n<18*hz&&!a.wind;n++){
      const px=a.x,pz=a.z,u=player.x-px,v=player.z-pz,d=hypot(u,v);
      const walking=raiderAI(a,d,u,v,1,1/hz);
      const delta=hypot(a.x-px,a.z-pz);
      if(delta>a.rank.speed/hz+.0001||!can(a.x,a.z)||abs(ground(a.x,a.z)-ground(px,pz))>.55||
        (b.life&&hypot(a.x-b.x,a.z-b.z)<1.0199))item.unsafe=true;
      traveled+=delta;
      stopped=delta<.00001?stopped+1:0;maxStop=max(maxStop,stopped);
    }
    item.hit=!!a.wind&&clear(a)&&hypot(a.x-tx,a.z-tz)<3.22;
    item.walk=+traveled.toFixed(2);
    item.stop=+(maxStop/hz).toFixed(2);
    if(!item.hit)item.end=[+a.x.toFixed(2),+a.z.toFixed(2)];
  }
  return out;
};
window.groupRun=hz=>{
  const team=patrol.slice(0,3);
  for(const actor of actors)actor.life=0;
  team.forEach((a,i)=>Object.assign(a,{x:0,z:-21-i*1.5,awake:true,life:a.full,wait:0,wind:0,navigation:null}));
  const tick=(a)=>{
    const dx=player.x-a.x,dz=player.z-a.z;
    if(!a.wind)raiderAI(a,hypot(dx,dz),dx,dz,1,1/hz);
    if(!can(a.x,a.z)||team.some(b=>a!==b&&b.life&&hypot(a.x-b.x,a.z-b.z)<1.0199))
      throw Error("Vikings collided");
  };
  // The player crosses the road after the lead hunter has started to run.
  for(let n=0;n<hz*12;n++){
    player.x=1-2*sw(n/hz,1,4);player.z=-12;
    for(const a of team)tick(a);
    if(team.every(a=>a.wind))break;
  }
  if(!team.every(a=>a.wind))throw Error("Followers got stuck behind leader");
  // A single-file bridge should clear as soon as the blocking Viking falls.
  const [lead,next,last]=team;
  last.life=0;
  Object.assign(player,{x:0,z:-50});
  Object.assign(lead,{x:0,z:-53,wind:0,navigation:null});
  Object.assign(next,{x:0,z:-56,wind:0,navigation:null});
  for(let n=0;n<3*hz;n++)tick(next);
  if(next.wind||next.z>-54)throw Error("Passed through blocked bridge");
  lead.life=0;
  for(let n=0;n<4*hz;n++)tick(next);
  if(!next.wind)throw Error("Didn't resume after bridge cleared");
  // A crate opening invalidates the hunter's old detour immediately.
  Object.assign(next,{x:3.08,z:-1.4,wind:0,navigation:null});
  Object.assign(player,{x:3.08,z:-9.4});
  tick(next);
  if(!next.navigation)throw Error("No crate detour");
  setBrokenCrates(crateSites[3].bit);
  if(next.navigation)throw Error("Kept a stale route");
  for(let n=0;n<6*hz;n++)tick(next);
  if(!next.wind)throw Error("Could not reach player after crate smashed");
  setBrokenCrates(0);
  // Verify a player can back away after a close doorway turn.
  Object.assign(player,{x:0,z:-10});
  Object.assign(next,{x:0,z:-12.2});
  if(move(player,0,.1)<.09||move(player,0,-.1)>0)throw Error("Tight melee spacing");
};

// Reproducible chases with different body sizes, including positions just
// inside hall doors. No other actors, no drawing or changes to the world seed.
window.stress=count=>{
  for(const actor of actors)actor.life=0;
  const a=patrol[0],failed=[];
  let seed0=63;
  const rnd=()=>((seed0=seed0*16807%2147483647)/2147483647);
  for(let i=0;i<count;i++){
    const [u,v]=towns[i%towns.length];
    const pos=()=>{
      let x,z;
      do{x=u+(rnd()-.5)*22;z=v+(rnd()-.5)*23}while(!can(x,z,.34));
      return [x,z];
    };
    const [x,z]=pos(),[tx,tz]=pos();
    const range=hypot(x-tx,z-tz);
    if(range>26||range<3){i--;continue;}
    Object.assign(a,{x,z,y:ground(x,z),size:.76+rnd()*.24,life:64,awake:true,wind:0,wait:0,recovery:0,hit:0,stagger:0,followUp:false,navigation:null});
    Object.assign(player,{x:tx,z:tz});
    for(let n=0;n<600&&!a.wind;n++){
      const px=a.x,pz=a.z,dx=tx-px,dz=tz-pz;
      raiderAI(a,hypot(dx,dz),dx,dz,1,.05);
      if(!can(a.x,a.z)||hypot(a.x-px,a.z-pz)>.101)throw Error("invalid move, case "+i);
    }
    if(!a.wind||!clear(a,.06)||hypot(a.x-tx,a.z-tz)>=3.22)failed.push([i,x,z,tx,tz]);
  }
  return failed;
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
    for (const hz of [20, 60]) {
      const result = await p.evaluate((hz) => window.steerTest(hz), hz);
      const failed = result.filter((c) => !c.hit || c.unsafe);
      console.log(
        hz,
        "Hz",
        result.length,
        "chases",
        JSON.stringify(process.argv.includes("--all") ? result : failed),
      );
      assert.equal(failed.length, 0);
      await p.evaluate((hz) => window.groupRun(hz), hz);
      console.log(
        "Moving target, group spacing, blocked bridge, crate removal and retreat passed",
      );
    }
    const failed = await p.evaluate(() => window.stress(5000));
    assert.deepEqual(failed, []);
    console.log("5,000 seeded village chases passed");
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
