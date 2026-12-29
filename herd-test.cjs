const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const probe = `
const stock=scene.children.filter(g=>["pig","sheep","hen"].includes(g.name));
const m=new T.Matrix4(), corner=new T.Vector3();
// Measure the actual animated boxes, independently of their movement logic.
function extent(g) {
  let w=0;
  g.updateMatrixWorld(true);
  for(const group of g.children)for(let i=0;i<group.count;i++){
    group.getMatrixAt(i,m);m.premultiply(group.matrixWorld);
    for(let j=0;j<8;j++){
      corner.set(j&1?.5:-.5,j&2?.5:-.5,j&4?.5:-.5).applyMatrix4(m);
      w=max(w,hypot(corner.x-g.position.x,corner.z-g.position.z));
    }
  }
  return w;
}
window.herdCheck=hz=>{
  if(stock.length!==28)throw Error("herd size");
  let samples=0,minPost=999,travel=[];
  for(let town=0;town<4;town++){
    const [u,v]=towns[town];
    const state={...life.snapshot(),next:5000,raid:null};
    const yard=stock.slice(town*7,town*7+7);
    let last=[],distances=yard.map(()=>0);
    for(let i=0;i<90*hz;i++){
      const time=i/hz;
      if(i===0||i===30*hz||i===52*hz)
        life.restore({...state,raid:i===30*hz?{health:90,elapsed:0,town,raiders:[0]}:null},8);
      if(i===21*hz)setBrokenCrates((1<<20)-1);
      if(i===52*hz)setBrokenCrates(0);
      player.x=u+(time<15?0:3+2.8*sin(time*1.2));
      player.z=v+(time<15?0:11*cos(time*.41));
      life.tick(1/hz,time,time>70?21:10,time);
      for(const [j,g] of yard.entries()){
        if(!g.visible)throw Error("missing "+[town,j,i,g.name]);
        const {x,z}=g.position;
        if(last[j])distances[j]+=hypot(x-last[j].x,z-last[j].z);
        last[j]={x,z};
        if(i%Math.round(hz/10))continue;
        const r=extent(g);samples++;
        if(!can(x,z,r))throw Error("body too close to solid "+[town,j,i,x,z,r]);
        if(j>=5)for(const [dx,dz] of lamps){
          const gap=hypot(max(0,abs(u+dx-x)-.1),max(0,abs(v+dz-z)-.1))-r;
          minPost=min(gap,minPost);
          if(gap<0)throw Error("pig through lantern "+gap);
        }
      }
    }
    travel.push(...distances);
  }
  if(min(...travel)<.8)throw Error("animal never moved "+travel);
  return {samples,minPost,leastTravel:min(...travel)};
};
window.pigView=()=>{
  const [u,v]=towns[1];
  player.x=u+1.43;player.z=v-4.22;yaw=.63;pitch=-.43;
  eye=ground(player.x,player.z)+1.65;
  timeOfDay=16.05;elapsedDay=100.625;t=.46;
  life.restore({...life.snapshot(),raid:null,next:5000},16);
  update(0);renderGame();
  return [can(player.x,player.z),r.getContext().getError()];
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

    fs.mkdirSync("views", { recursive: true });
    assert.deepEqual(await p.evaluate(() => window.pigView()), [true, 0]);
    await p.screenshot({ path: "views/lore-pigs.png" });
    for (const hz of [20, 60])
      console.log(hz, await p.evaluate((hz) => window.herdCheck(hz), hz));
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
