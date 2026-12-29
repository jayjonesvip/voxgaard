const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
window.checkRoutes=()=>{
  const blocked=[],trips=[];
  for(const [a,b] of towns){
    for(let u=-1;u<=1;u+=.25)for(let v=-12;v<=12;v+=.25){
      if(!can(a+u,b+v,.34)||ground(a+u,b+v)!==ground(a,b))blocked.push([a+u,b+v]);
    }
    for(const [dx,dz] of halls(a,b)){
      const door={x:a+dx,z:b+dz+2.4},outside={x:a+dx,z:b+dz+5.8};
      for(let v=door.z;v<=outside.z;v+=.125)if(!can(door.x,v))blocked.push(door);
      trips.push([door.x,door.z,a+2,b]);
      trips.push([door.x,b+dz-2.5,a+2,b]);
    }
  }
  trips.push([0,-75,0,-119],[0,0,.2,-34],[0,0,-63,36],[0,0,-67,-51],[0,0,11.78,-14],[-4,-6,2.4,-12]);
  const failures=[];
  for(const trip of trips){
    const [x,z,u,v]=trip;
    player.x=x;player.z=z;
    route({x:u,z:v});
    if(steps[idx(Math.round(u),Math.round(v))]<0)failures.push(trip);
  }
  player.x=player.z=0;
  const data=snapshot();delete data.layout;
  data.x=-5;data.z=-7.2;data.xp=105;data.level=2;data.trust=10;
  const upgraded=openStore(actors,can).parse(JSON.stringify(data));
  return {blocked,failures,count:trips.length,legacy:!!upgraded&&upgraded.xp===105&&upgraded.trust===10&&can(upgraded.x,upgraded.z)};
};
window.shelterCheck=()=>{
  life.restore({...life.snapshot(),next:5000,raid:null},20);
  actors[0].x=.2;actors[0].z=-34;
  player.x=0;player.z=0;
  const friends=actors.filter(a=>a.friend);
  for(let k=0;k<800;k++)
    for(const a of friends)life.routine(a,.04,20,k*.04,false,false);
  return friends.filter(a=>{
    if(a.id===7)return a.activity!=="resting"||Math.hypot(a.x-forgeX-2.95,a.z-forgeZ-1)>.25;
    if(a.town===4)return a.activity!=="resting"||!southHomes.some(([x,z])=>Math.abs(a.x-x)<2.4&&Math.abs(a.z-z)<3.2);
    const [x,z]=towns[a.town];
    return a.activity!=="resting" || halls(x,z).some(([dx,dz])=>
      Math.abs(a.x-x-dx)<1.1 && Math.abs(a.z-z-dz-4)<2.1);
  }).map(a=>[a.id,a.activity,a.x,a.z]);
};
window.routeShot=(x,z,angle,hour,raid)=>{
  start();player.x=x;player.z=z;eye=1.65;yaw=angle;pitch=-.16;
  elapsedDay=(hour-8)*hourSeconds;
  nextPatrolCheck=Infinity;
  const v={...life.snapshot(),next:5000,raid:null};
  if(raid){
    v.raid={town:0,raiders:[0],health:16,elapsed:29};
    actors[0].x=2.4;actors[0].z=-12;
  }
  life.restore(v,hour);
  update(0);renderGame();
  return [!$("hunt"),!$("raid").hidden,r.getContext().getError()];
};
`;
(async () => {
  fs.mkdirSync("views", { recursive: true });
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 712 },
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
    const result = await page.evaluate(() => window.checkRoutes());
    console.log(JSON.stringify(result).slice(0, 800));
    for (const [id, ...args] of [
      ["street", 0, 0, 0, 8, false],
      ["workyard", 0, -4, -0.76, 17.47, false],
      ["night-road", 0, -4, 0, 20.22, false],
      ["raid-road", 0, 0, 0, 17.47, true],
      ["hall-exit", -8, -7.4, Math.PI, 17.47, true],
    ]) {
      if (id === "night-road") {
        const blocked = await page.evaluate(() => window.shelterCheck());
        assert.deepEqual(
          blocked,
          [],
          "Villagers should rest clear of doorways",
        );
      }
      const state = await page.evaluate((a) => window.routeShot(...a), args);
      console.log(id, state);
      assert.equal(state[2], 0);
      assert(state[0]);
      assert.equal(state[1], args[4]);
      await page.screenshot({ path: "views/" + id + ".png" });
    }
    assert.deepEqual(errors, []);
    assert(result.legacy);
    assert.deepEqual(result.blocked, []);
    assert.deepEqual(result.failures, []);
  } finally {
    await browser.close();
  }
})();
