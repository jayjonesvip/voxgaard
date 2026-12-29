const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const probe = `
window.timeBridge=()=>{
  // Use the real stick mapping and keyboard update path on the unobstructed deck.
  $("hud").hidden=false;
  for(const a of patrol)a.life=0;
  nextPatrolCheck=Infinity;
  const times=[];
  for(const touch of [false,true])for(const fast of [false,true]){
    release();
    const dir=touch?1:-1;
    Object.assign(player,{x:0,z:midZ-dir*12});
    yaw=touch?Math.PI:0;eye=ground(player.x,player.z)+1.65;
    if(touch){
      const r=$("stick").getBoundingClientRect();
      joy({clientX:r.left+r.width/2,clientY:r.top+r.height*(fast?0:.2)});
    }else{keys.w=1;keys.v=Number(fast)}
    let frames=0;
    while(dir*(player.z-midZ)<12-1e-7&&frames<700){update(1/60);frames++}
    times.push(frames/60);
  }
  release();
  return times;
};
window.bridgeCheck=()=>{
  const p=player, crossings=[],old=[p.x,p.z];
  route(actors[0]);
  const access=[[0,-40],[0,-51],[0,-63],[0,-75],[0,-82],[-48,-80],[-48,-53],[-67,-51]].map(([x,z])=>steps[idx(x,z)]);
  const center=idx(0,-63),cells=walk.slice(center-1,center+2);
  walk.fill(0,center-1,center+2);goal=-1;route(actors[0]);
  const alternate=steps[idx(0,-82)];
  walk.set(cells,center-1);goal=-1;route(actors[0]);
  const storeTest=openStore(actors,can,canRestore);
  const prior={...snapshot(),layout:2,x:-15,z:-63,xp:105,level:2,trust:61};
  prior.actors[0].homeX=-9;prior.actors[0].homeZ=-63;
  const migrated=storeTest.parse(JSON.stringify(prior));
  const current=storeTest.parse(JSON.stringify({...snapshot(),x:0,z:-63}));
  const restored=migrated && migrated.level===2 && migrated.xp===105 && migrated.trust===61 && 
    canRestore(migrated.x,migrated.z,.3) && canRestore(migrated.actors[0].homeX,migrated.actors[0].homeZ,.3) &&
    current?.x===0 && current.z===-63;
  const bad=[];
  for(let x=-55;x<=25;x++)for(let z=-100;z<-35;z++)if(isTrail(x,z)&&!onBridge(x,z)&&(land(x,z)<0 || !can(x,z,.3)||steps[idx(x,z)]<0))bad.push([x,z]);
  const heightsMap=[];
  for(let n=95;n>=36;n-=2){
    let cells='';for(let a=-54;a<=24;a++){
      const h=ground(a,-n);
      cells+=onBridge(a,-n)?'=':h<0?' ':isTrail(a,-n)?'+':h>14?'*':h>10?'#':h>6?'o':h>2?':':'.';
    }
    heightsMap.push(n+' '+cells);
  }
  for(let direction of [-1,1]){
    p.x=0;p.z=direction<0?-37:-83;
    for(let k=0;k<400;k++)move(p,0,.115*direction);
    crossings.push(+p.z.toFixed(2));
  }
  p.x=0;p.z=-63;
  for(let k=0;k<50;k++)move(p,.115,0);
  const edge=p.x;
  const bridgeY=ground(0,-63);
  const bed=land(0,-63);
  p.x=0;p.z=-76;
  const actor=actors[0],ax=actor.x,az=actor.z;
  actor.x=0;actor.z=-50;
  for(let i=0;i<800;i++){
    const n=route(actor);
    if(n)move(actor,...n.map(d=>d*.065));
  }
  const chase=actor.z;actor.x=ax;actor.z=az;
  [p.x,p.z]=old;
  return {crossings,access,alternate,restored,bad,heightsMap,edge,bridgeY,bed,chase};
};
window.shot=(x,z,heading,tilt,hour,q)=>{
  player.x=x;player.z=z;eye=ground(x,z)+1.65;yaw=heading;pitch=tilt;
  life.restore({...life.snapshot(),raid:null,next:5000},hour);
  timeOfDay=hour;elapsedDay=hourSeconds*(hour-8);nextPatrolCheck=Infinity;
  if(q!==world.level)world.setLevel(q);
  update(0);renderGame();
  return [can(x,z),ground(x,z),r.getContext().getError()];
};
`;
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 780 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setContent(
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
    await page.addScriptTag({ content: js });
    const { heightsMap, ...result } = await page.evaluate(() =>
      window.bridgeCheck(),
    );
    if (process.argv.includes("--map")) console.log(heightsMap.join("\n"));
    console.log(JSON.stringify(result).slice(0, 600));
    fs.mkdirSync("views", { recursive: true });
    for (const [id, width, ...args] of [
      ["bridge", 390, 0, -47.6, 0, -0.165, 11, 1],
      ["crossing", 390, 0, -55, 0, -0.205, 10, 1],
      ["view", 390, 0, -63, -0.987, -0.135, 11, 2],
      ["return", 390, 0, -78, Math.PI, -0.16, 20.5, 1],
      ["fjord", 1080, 9, -51.2, -0.72, -0.184, 11, 2],
      ["overlook", 1080, -8, -50, 0.55, -0.18, 13, 2],
      ["coast", 1080, -12, -81, -1.6, -0.1, 11, 1],
      ["ascent", 390, 0, -80, 0, 0.27, 9, 1],
      ["peak", 390, 0, -108, 0, 0.025, 9, 2],
      ["summit", 1080, 1, -106, -0.08, 0.035, 17.45, 2],
      ["peak-night", 390, -0.5, -114, 0, 0.08, 20.3, 1],
      ["descent", 390, 0, -104, Math.PI, -0.31, 11, 1],
    ]) {
      await page.setViewportSize({ width, height: width < 500 ? 780 : 610 });
      await page.evaluate(
        () =>
          new Promise((ok) =>
            requestAnimationFrame(() => requestAnimationFrame(() => ok())),
          ),
      );
      const status = await page.evaluate((a) => window.shot(...a), args);
      console.log(id, status);
      assert.equal(status[2], 0);
      await page.screenshot({ path: "views/fjord-" + id + ".png" });
    }
    await page.setViewportSize({width:390,height:844});
    const times=await page.evaluate(()=>timeBridge());
    console.log("Bridge crossing seconds, keyboard and touch",times);
    assert.deepEqual(times,[10,5,10,5]);
    assert.deepEqual(errors, []);
    assert.equal(result.restored, true);
    assert(result.alternate > 100);
    assert.deepEqual(result.bad, []);
    assert.deepEqual(result.crossings, [-83, -37]);
    assert(result.access.every((d) => d >= 0));
    assert(result.edge > 0.6 && result.edge < 1);
    assert(result.chase < -72);
    assert(result.bed < -1.28 && result.bridgeY > 4);
  } finally {
    await browser.close();
  }
})();
