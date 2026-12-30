const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);start();
const checkWild=(ok,msg)=>{if(!ok)throw Error(msg)};
window.auditWild=()=>{
 const homes=[];
 const old={...initial};delete old.wildlife;
 checkWild(store.parse(JSON.stringify(old)),"older save");
 checkWild(!store.parse(JSON.stringify({...initial,wildlife:[1]})),"bad deadlines");
 for(const a of wild.animals){
 enterGame(initial);start();t=10;trust=0;
 const hour=a.start+.5;elapsedDay=(hour+24*(a.i===3?1:3)-8)*hourSeconds;
 const {x,z}=a.home;
 flood(0,0);
 const spot=Array.from({length:24},(_,j)=>j*.262).find(ang=>{
 const p={x:x-2*sin(ang),z:z+2*cos(ang)};
 return can(p.x,p.z)&&clear(a,0,p)&&steps[idx(Math.round(p.x),Math.round(p.z))]>=0});
 homes.push([a.name,x,z,ground(x,z),spot]);
 checkWild(spot!==undefined&&can(x,z,a.radius),"unreachable "+JSON.stringify(homes));
 yaw=spot;player.x=x-2*sin(yaw);player.z=z+2*cos(yaw);
 pitch=Math.atan2(ground(x,z)+a.height-ground(player.x,player.z)-1.65,2);
 wild.tick(0,t,elapsedDay,hour,yaw);
 checkWild(a.active,"not visiting "+a.name);
 if(a.reward){
 checkWild(wild.aim(yaw,pitch)===a,"aim "+a.name);
 for(let j=0;j<8&&a.active;j++)contact(null);
 checkWild(trust===a.reward&&!a.active,"trust "+a.name+" "+trust);
 const saved=store.parse(JSON.stringify(snapshot()));
 wild.tick(.5,t,elapsedDay+.5,hour,yaw);
 checkWild(a.life===a.hp&&!a.active,"reset "+a.name);
 checkWild(saved,"save "+a.name);
 wild.restore(saved.wildlife);wild.tick(.01,t,elapsedDay,hour,yaw);
 checkWild(!a.active,"cooldown "+a.name);
 }else{
 checkWild(!wild.aim(yaw,pitch),"protected "+a.name);
 for(let j=0;j<30;j++)wild.tick(1/60,t+=1/60,elapsedDay,hour,yaw);
 checkWild(dist(x,z,a.x,a.z)>.1,"flee "+a.name);
 }
 }
 for (const defend of [true,false]){
 enterGame(initial);start();guard=defend;const a=wild.animals[1];
 player.x=a.x;player.z=a.z+1.15;yaw=0;const before=shieldPoints;
 for(let j=0;j<50;j++)wild.tick(1/60,t+=1/60,50,12,yaw);
 checkWild(defend?hp===100&&shieldPoints<before:hp<100,"boar damage / guard");
 }
 enterGame(initial);start();
 const a=wild.animals[0],b=actors.find(b=>b.friend);
 player.x=a.x;player.z=a.z+5;noticeTime=0;
 for(const v of actors)if(v.friend){v.x=0;v.z=0}
 b.atHearth=false;b.x=-68;b.z=46.7;
 checkWild(!clear(a,.08,b),"fence");
 wild.tick(1/60,t=5,10,9,0);
 checkWild(!noticeTime,"no sight");
 b.x=a.x;b.z=a.z+2;
 wild.tick(1/60,t=6,10,9,0);
 checkWild(noticeTime>0,"spotted");
 noticeTime=0;wild.tick(1/60,t=7,10,9,0);checkWild(!noticeTime,"no spam");
 for(let j=0;j<240&&!a.hen;j++)wild.tick(1/60,t+=1/60,10,9,0);
 checkWild(a.hen,"hen chase");
 const hen=a.hen;wild.hit(a,100,10);checkWild(!hen.carrier,"release");
 return homes;
};
window.seeWild=(i,ang,range,hour)=>{
 enterGame(initial);start();t=12;life.restore({...life.snapshot(),next:1e6,raid:null},8);
 const a=wild.animals[i];elapsedDay=(hour-8)*hourSeconds;
 player.x=a.x-range*sin(ang);player.z=a.z+range*cos(ang);
 eye=ground(player.x,player.z)+1.65;yaw=ang;pitch=Math.atan2(ground(a.x,a.z)+a.height-eye,range);
 noticeTime=0;update(0);
 for(let j=0;j<8;j++)update(1/60);
 renderGame();return [a.name,a.active,$("notice").textContent,can(player.x,player.z),clear(a),r.getContext().getError()]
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

    console.log(await p.evaluate(() => auditWild()));
    fs.mkdirSync("views", { recursive: true });
    for (const args of [
      [0, 0.04, 4.3, 9],
      [1, 2, 3.3, 12],
      [2, 0.05, 3.5, 17],
      [5, 1.54, 2.5, 13],
      [6, 0.1, 2.5, 14],
      [7, 1.38, 3, 18.2],
    ]) {
      const shown = await p.evaluate((a) => seeWild(...a), args);
      assert(shown[1] && shown[3] && shown[4] && shown[5] === 0, shown[0]);
      if ([0, 2, 5].includes(args[0])) assert(shown[2].includes("!"), shown[0]);
      await p.screenshot({ path: "views/wild" + args[0] + ".png" });
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
