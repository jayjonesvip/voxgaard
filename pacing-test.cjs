const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url"),
  path = require("node:path");
// Control browser timestamps and count draw submissions. The separate live
// benchmark exercises the GPU. Here the actual gameplay runs for every tick.
const probe = `
window.exercise=hz=>{
 let now=0,id=0,jobs=new Map(),renders=0;
 window.requestAnimationFrame=f=>{jobs.set(++id,f);return id};
 window.cancelAnimationFrame=n=>jobs.delete(n);
 Object.defineProperty(performance,"now",{value:()=>now});
 function pump(ms){
   now=ms;
   const batch=[...jobs.values()];jobs.clear();
   if(batch.length>1)throw Error("duplicate callback");
   batch.forEach(f=>f(ms))
 }
 world.render=()=>renders++;
 frame(0);
 now=1000;
 enterGame(initial);renders=0;
 const person=actors.find(a=>a.friend);person.wait=10;
 keys.w=1;strike();
 let ticks=0,contact,recovered,expired,walk,guardWalk,halfStickWalk,run,runStart,pose;
 const simulate=update;
 update=dt=>{
   simulate(dt);ticks++;
   if(!hitPending&&!contact){contact=ticks;pose=[...rig.steel.parent.position.toArray(),...rig.steel.parent.quaternion.toArray(),camera.rotation.z,bob]}
   if(!cool&&!recovered)recovered=ticks;
   if(person.wait<=1e-9&&!expired)expired=ticks;
   if(ticks===60){walk=Math.hypot(player.x,player.z);keys.w=0;startGuard();stickY=-1}
   if(ticks===120){guardWalk=walk+player.z;guard=false;stickY=.5}
   if(ticks===180){halfStickWalk=-player.z-(walk-guardWalk);stickY=0;runStart=player.z;keys.w=keys.v=1}
   if(ticks===240){run=runStart-player.z;keys.w=keys.v=0}
 };
 for(let i=1;i<=hz*10;i++)pump(1000+i*1000/hz);
 const result={hz,ticks,contact,recovered,expired,walk,guardWalk,halfStickWalk,run,pose,energy,elapsedDay,timeOfDay,renders,metrics:window.voxgaardPerformance()};
 function visibility(value){
   Object.defineProperty(document,"hidden",{configurable:true,value});
   document.dispatchEvent(new Event("visibilitychange"));
 }
 visibility(true);
 if(jobs.size||!paused)throw Error("not suspended");
 pump(111000);visibility(false);pump(111100);
 if(jobs.size||ticks!==600)throw Error("advanced during pause");
 close();pump(111100+1000/60);
 if(ticks!==601)throw Error("bad resume");
 return result
};
`;
(async () => {
  const { createPacer } = await import("./pacing.mjs");
  for (const hz of [30, 59.94, 60, 90, 119.88, 120, 144]) {
    for (const fps of [24, 60]) {
      const p = createPacer(fps);
      p.reset(0);
      let n = 0,
        d = 0,
        pending = false;
      for (let j = 1; j <= hz * 100; j++) {
        const now = Math.round((j * 1000) / hz);
        const steps = p.advance(now);
        n += steps;
        pending ||= steps > 0;
        if (pending && p.present(now)) {
          d++;
          pending = false;
        }
      }
      assert.equal(n, 6000);
      assert(Math.abs(d - Math.min(fps, hz) * 100) <= 1, String([hz, fps, d]));
    }
  }
  const clock = createPacer();
  clock.reset(0);
  assert.equal(clock.advance(200), 6);
  assert.equal(clock.advance(10000), 0);
  assert.equal(clock.advance(10017), 1);
  const code =
    fs
      .readFileSync("game.js", "utf8")
      .replace(/requestAnimationFrame\(frame\);?\s*$/, "") + probe;
  const js = es.buildSync({
    stdin: { contents: code, resolveDir: process.cwd() },
    define: { __VOXGAARD_DEV__: "true" },
    bundle: true,
    write: false,
    loader: { ".mp3": "base64" },
  }).outputFiles[0].text;
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const results = [];
    for (const hz of [30, 60, 90, 120, 144]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        offline: true,
      });
      page.on("pageerror", console.error);
      await page.goto(pathToFileURL(path.resolve("README.md")).href);
      await page.setContent(
        fs.readFileSync("index.html", "utf8").split("<script>")[0],
      );
      await page.addScriptTag({ content: js });
      const r = await page.evaluate((hz) => window.exercise(hz), hz);
      console.log(r);
      assert.equal(r.ticks, 600);
      assert.equal(r.expired, 600);
      assert.equal(r.contact, 18);
      assert.equal(r.recovered, 48);
      assert.equal(r.energy, 100);
      assert(Math.abs(r.elapsedDay - 10) < 1e-8);
      assert(Math.abs(r.timeOfDay - 8.8) < 1e-8);
      assert(Math.abs(r.walk - 2.4) < 1e-8);
      assert(Math.abs(r.guardWalk - 2) < 1e-8);
      assert(Math.abs(r.halfStickWalk - 1.2) < 1e-8);
      assert(Math.abs(r.run - 4.8) < 1e-8);
      assert.equal(r.renders, Math.min(hz, 60) * 10);
      assert.equal(r.metrics.skipped, hz * 10 - r.renders);
      assert.equal(r.metrics.ups, 60);
      if (results.length) assert.deepEqual(r.pose, results[0].pose);
      results.push(r);
      await page.close();
    }
    fs.writeFileSync(
      "views/pacing-rates.json",
      JSON.stringify(results, null, 2),
    );
  } finally {
    await browser.close();
  }
})();
