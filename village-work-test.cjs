const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
let worker;
window.stationAt=id=>{
 enterGame(initial);start();t=2;elapsedDay=1;
 worker=actors.find(a=>a.friend&&a.id===id);
 player.x=worker.x-3;player.z=worker.z;eye=ground(player.x,player.z)+1.65;
 yaw=0;pitch=0;update(0);
 return [worker.x,worker.z,worker.activity,ground(14.38,-11.7)];
};
window.watch=n=>{
 for(let j=0;j<n;j++)update(1/60);
 const isFish=worker.id===1;
 rig.root.visible=shield.visible=false;
 const base=ground(worker.x,worker.z);
 if(isFish){
 camera.position.set(15.69,2.72,-17.21);camera.lookAt(12.97,.88,-13.15)
 }else{
 camera.position.set(-65.57,base+2.31,94.94);camera.lookAt(-67,base+1.12,96.39);
 }
 camera.updateMatrixWorld();world.update(t,timeOfDay,0,false);renderGame();
 const item=worker.gear[0].getObjectByName(isFish?"Leifvox catch":"Mayvox loaf");
 return [worker.activity,worker.gear[0].visible,item.visible,r.getContext().getError(),worker.x,worker.z];
};
window.shift=()=>{
 player.x=worker.x-1.65;player.z=worker.z;yaw=pi/2;update(0);
 const seen=near===worker&&worker.gear[0].visible;
 player.x-=2;elapsedDay=2.5*hourSeconds;update(1/60);
 const chores=worker.gear[1].visible&&!worker.gear[0].visible;
 elapsedDay=12*hourSeconds;update(1/60);
 return [seen,chores,worker.gear.every(tool=>!tool.visible)];
};
window.stopWork=()=>{
 worker.fright=5.6;update(1/60);
 return [worker.activity,worker.gear[0].visible]
};`;
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 560, height: 360 },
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

    fs.mkdirSync("views", { recursive: true });
    await p.addStyleTag({
      content: "#hud,#labels,#touch,#crosshair{display:none!important}",
    });
    for (const id of [1, 14]) {
      const [x, z, activity, water] = await p.evaluate((i) => stationAt(i), id);
      const job = id === 1 ? "fishing" : "baking";
      assert.equal(activity, job);
      assert(water < -1.28);
      let last = 0;
      for (const sec of id === 1
        ? [2, 5.6, 6.54, 7.25]
        : [1.4, 4.4, 6, 8, 9.2]) {
        const state = await p.evaluate(
          (n) => watch(n),
          Math.round(60 * (sec - last)),
        );
        last = sec;
        assert.deepEqual(state, [
          job,
          true,
          id === 1 ? sec > 4.24 && sec < 7.4 : sec >= 5.9,
          0,
          x,
          z,
        ]);
        await p.screenshot({ path: "views/job-" + id + "-" + sec + ".png" });
      }
      assert.deepEqual(await p.evaluate(() => shift()), [true, true, true]);
      await p.evaluate((i) => stationAt(i), id);
      assert.deepEqual(await p.evaluate(() => stopWork()), [
        "getting up",
        false,
      ]);
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
