const fs = require("node:fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const label = process.argv[2] || "after",
  before = label.startsWith("before");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const gl=r.getContext(),out=new Uint8Array(4),actorsHere=[actors.find(a=>a.id===0),patrol[0],actors.find(a=>a.id===10),patrol[1],actors.find(a=>a.id===1),patrol[2],actors.find(a=>a.id===2),patrol[3]];
let staged;
window.stage=(sceneName)=>{
 staged=sceneName;const crowd=staged==="crowd",enemy=staged==="raider";
 Object.assign(player,{x:0,z:crowd?-5:-8.14});yaw=0;pitch=crowd?-.12:-.19;eye=ground(player.x,player.z)+1.65;t=6.33;timeOfDay=9.8;elapsedDay=18;trust=85;hud();
 actorsHere.forEach((a,i)=>{
 const here=crowd||i===(enemy?1:0);
 const x=here?(crowd?(i%2?1:-1)*[.84,1.62,.46,1.38][i>>1]:0):5+i;
 const z=here?(crowd?-10-(i>>1)*1.72:-10):-2;
 if(!a.friend)spawn(x,z,.94,-1,rankAt(2+(i>>1)),a);
 Object.assign(a,{x,z,y:ground(x,z),heading:0,awake:!a.friend});
 });
 draw(0);draw(0);
};
function draw(dt){
 update(dt);
 for(let i=0;i<actorsHere.length;i++){
 const a=actorsHere[i];
 a.group.rotation.y=.12*Math.sin(t+i);
 if(staged==="crowd"){a.parts.arm.rotation.x=.28*Math.sin(t*3+i);a.faceRig.show(a.friend?"chat":"hunt",t+i,6)}
 }
 renderGame();
}
window.testProfile=q=>{
 world.setLevel(q);
 for(const h of [6,12,18,23]){
  timeOfDay=h;elapsedDay=((h+16)%24)*10;draw(0);
  if(gl.getError())throw Error("WebGL failure at "+q+" / "+h);
 }
 let boxes=0;
 scene.traverse(m=>{
 if(!m.material?.userData.character)return;
 const attrs=m.geometry.attributes;
 if(!attrs.shadeLo||!attrs.shadeHi||attrs.shadeLo.count!==m.instanceMatrix.count||attrs.shadeHi.count!==m.instanceMatrix.count)throw Error("Missing corner weights");
 boxes+=m.instanceMatrix.count;
 });
 return boxes;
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
  const base = "views/character-base/";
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
    await p.addStyleTag({ content: "#labels{visibility:hidden}" });
    if (process.argv.includes("--profiles")) {
      await p.evaluate(() => stage("crowd"));
      for (const q of [0, 1, 2, 3]) {
        const count = await p.evaluate((q) => testProfile(q), q);
        assert(count > 1000);
        console.log(q, count);
      }
      assert.deepEqual(errors, []);
      return;
    }
    const results = { chrome: b.version(), frames: 120 };
    for (const scene of ["portrait", "crowd", "raider"]) {
      await p.evaluate((x) => stage(x), scene);
      await p.screenshot({
        path: "views/character-" + label + "-" + scene + ".png",
      });
      if (scene === "raider" || process.argv.includes("--shots")) continue;
      const stats = await p.evaluate((n) => measure(n), results.frames);
      console.log(scene, stats);
      assert.equal(stats.glError, 0);
      results[scene] = stats;
    }
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      "views/character-" + label + ".json",
      JSON.stringify(results, null, 2),
    );
  } finally {
    await b.close();
  }
})();
