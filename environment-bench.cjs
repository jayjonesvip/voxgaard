const fs = require("node:fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const label = process.argv[2] || "after",
  before = label.startsWith("before");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const gl=r.getContext(),out=new Uint8Array(4);
const views={hall:[-2.4,-12.85,-.70,.19,9.3],forest:[-68,18,-.84,-.24,9.33],shore:[9,-14.65,.69,-.42,11.4],ridge:[0,-104,3.14,-.27,12.1],hearth:[-5.13,-18.05,-1.04,-.275,20.67],meadow:[-22,-2,-1.79,-.31,13.72],fjord:[0,-60,-1.04,-.2,9.7]};
window.stage=(sceneName)=>{
 const [x,z,a,p,h]=views[sceneName];
 Object.assign(player,{x,z});yaw=a;pitch=p;eye=ground(x,z)+1.65;t=12;bob=0;timeOfDay=h;elapsedDay=((h+16)%24)*10;trust=85;hud();
 draw(0);draw(0);
};
function draw(dt){update(dt);renderGame()}
window.testProfile=q=>{
 world.setLevel(q);
 for(const name of Object.keys(views)){
  stage(name);
  for(const h of [6,12,18,23]){
   timeOfDay=h;elapsedDay=((h+16)%24)*10;draw(0);
   if(gl.getError())throw Error("WebGL failure at "+q+" / "+h);
  }
 }
 return r.info.memory.geometries;
};
window.measure=async(n)=>{
 const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,out);
 for(let i=0;i<24;i++){await raf();draw(1/60)}sync();
 const dt=[],cpu=[];r.info.autoReset=false;
 await raf();let start=performance.now(),prev=start;
 for(let j=0;j<n;j++){
 r.info.reset();let s=performance.now();draw(1/60);cpu.push(performance.now()-s);
 await raf();const now=performance.now();dt.push(now-prev);prev=now;
 }
 sync();const ms=performance.now()-start;
 const pct=(a,q)=>a.sort((x,y)=>x-y)[Math.floor(n*q)];
 const stats={fps:n*1000/ms,ms:ms/n,p95:pct(dt,.95),cpuMedian:pct(cpu,.5),calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,glError:gl.getError(),quality:world.level,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,gpu:gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)};
 r.info.autoReset=true;
 const batchStart=performance.now();
 for(let j=0;j<40;j++)draw(1/60);
 sync();stats.batchMs=(performance.now()-batchStart)/40;
 return stats;
};`;
(async () => {
  const path = require("node:path");
  const base = "views/land-visual-base/";
  const entry = fs.readFileSync((before ? base : "") + "game.js", "utf8");
  const stripped = entry.replace(/requestAnimationFrame\(frame\);?\s*$/, "");
  assert(
    stripped !== entry,
    "Disable the normal frame loop during the timed run",
  );
  const js = (
    await es.build({
      stdin: { resolveDir: process.cwd(), contents: stripped + probe },
      plugins: before
        ? [
            {
              name: "original",
              setup(build) {
                build.onLoad({ filter: /\.js$/ }, ({ path: file }) => {
                  const archived = base + path.basename(file);
                  if (
                    path.dirname(file) === process.cwd() &&
                    fs.existsSync(archived)
                  )
                    return {
                      contents: fs.readFileSync(archived, "utf8"),
                      loader: "js",
                      resolveDir: process.cwd(),
                    };
                });
              },
            },
          ]
        : [],
      bundle: true,
      write: false,
      minify: true,
      loader: { ".mp3": "base64" },
    })
  ).outputFiles[0].text;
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
    p.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.error(m.text().slice(-1400));
      }
    });
    await p.goto(
      require("node:url").pathToFileURL(
        require("node:path").resolve("README.md"),
      ).href,
    );
    await p.setContent(
      fs.readFileSync("index.html", "utf8").split("<script>")[0],
    );
    await p.addScriptTag({ content: js });
    await p.addStyleTag({
      content: "#hud,#labels{visibility:hidden!important}",
    });
    if (process.argv.includes("--profiles")) {
      await p.evaluate(() => stage("hall"));
      for (const q of [0, 1, 2, 3]) {
        const count = await p.evaluate((q) => testProfile(q), q);
        assert(count > 100);
        console.log(q, count);
      }
      assert.deepEqual(errors, []);
      return;
    }
    const results = { chrome: b.version(), frames: 120 };
    for (const scene of [
      "hall",
      "forest",
      "shore",
      "ridge",
      "hearth",
      "meadow",
      "fjord",
    ]) {
      await p.evaluate((x) => stage(x), scene);
      await p.screenshot({
        path: "views/land-visual-" + label + "-" + scene + ".png",
      });
      if (
        ["hearth", "meadow", "ridge"].includes(scene) ||
        process.argv.includes("--shots")
      )
        continue;
      const stats = await p.evaluate((n) => measure(n), results.frames);
      console.log(scene, stats);
      assert.equal(stats.glError, 0);
      results[scene] = stats;
    }
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      "views/land-visual-" + label + ".json",
      JSON.stringify(results, null, 2),
    );
  } finally {
    await b.close();
  }
})();
