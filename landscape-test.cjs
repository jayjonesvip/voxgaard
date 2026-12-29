const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const before = process.argv.includes("--before"),
  quick = process.argv.includes("--quick");
const seq = [
  ["haven", 0, 0, 0, -0.085, 8, 1],
  ["meadow", -22, -2, -1.79, -0.31, 13.72, 1],
  ["highland", -80, 37, -1.79, -0.31, 14.5, 1],
  ["inlet", 0, -60, -1.04, 0.06, 9.7, 1],
  ["harvest", 0, -4, -0.64, -0.06, 16.56, 2, 1024],
  ["sails", 4, -12, 1.03, 0.04, 7.1, 2, 1024],
  ["grove", -68, 18, -0.84, -0.18, 9.33, 1],
  ["dawn", 9, -14, 1.53, 0.05, 6.32, 1],
  ["coast", 9, -51.2, -0.72, -0.11, 17.08, 2, 1024],
  ["stars", 10, -14, 1.54, 0.29, 19.67, 1],
  ["night", 0, -2, 0, 0.03, 22, 1],
  ["glow", 0, -61, -1.38, 0.1, 17.92, 1],
  ["ridge", 0, -104, Math.PI, -0.26, 6.85, 1],
  ["snow", 0, -111, -0.17, 0.08, 11.4, 0],
  ["ultra", 0, -57, 0, 0.1, 9.4, 3],
];
const probe = `
import {ruins} from "./cut-rope.js";
const additions=[...ruins,...campFootprints];
import {campFootprints} from "./layout.mjs";
window.photo=(x,z,angle,tilt,h,q,n)=>{
  player.x=x;player.z=z;eye=ground(x,z)+1.65;yaw=angle;pitch=tilt;t=12;bob=0;
  timeOfDay=h;elapsedDay=(h-8)*hourSeconds;nextPatrolCheck=Infinity;
  life.restore({...life.snapshot(),raid:null,next:5000},h);
  if(q!==world.level)world.setLevel(q);
  resize();
  const gl=r.getContext(),pix=new Uint8Array(4),sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);
  r.info.autoReset=false;
  const draw=()=>{r.info.reset();update(1/60);renderGame();};
  draw();draw();sync();
  const runs=[];
  for(let k=0;k<3;k++){
    const a=performance.now();
    for(let j=0;j<n;j++)draw();
    sync(); runs.push((performance.now()-a)/n);
  }
  return {ms:+runs.sort((a,b)=>a-b)[1].toFixed(2),tri:r.info.render.triangles,calls:r.info.render.calls,ok:can(x,z),error:gl.getError()};
};
window.signature=(legacy=false)=>{
  // Reconstruct the old walk grid only for the landscape comparison.
  // Exclude the 22 side platforms, camp objects and Ashwick ruins added after the reference.
  let cells=walk;
  if(legacy){
    cells=walk.slice();
    const original=obstacles;
    obstacles=new Map();
    try {
      for(const [id,list] of original)obstacles.set(id,list.filter(([x,z,w,d])=>
        !additions.some(([a,b,c,d2])=>x===a&&z===b&&w===c/2&&d===d2/2) && (w!==platform.w/2 || d!==platform.d/2 ||
        !hallFloors.some(([a,b])=>abs(abs(x-a)-platform.x)<1e-5 && z===b+platform.z))
      ));
      for(const [x,z] of additions)for(let u=floor(x)-6;u<=x+6;u++)for(let v=floor(z)-3;v<=z+3;v++)cells[idx(u,v)]=+can(u,v,.34);
      let changes=0;
      for(const [x,z] of hallFloors)
        for(let u=x-2;u<=x+2;u++)
          for(let v=Math.ceil(z-4);v<=z+2;v++){
            const i=idx(u,v);
            cells[i]=+can(u,v,.34);
            if(cells[i]!==walk[i])changes++;
          }
      if(changes!==123)throw Error('Unexpected platform footprint '+changes);
    } finally { obstacles=original; }
  }
  let checksum=0;
  for(const item of cells)checksum=Math.imul(checksum^item,16777619);
  return [checksum,seed,...actors.map(a=>[a.id,a.x,a.z])];
};
`;
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      offline: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 520));
    });
    const raw = fs.readFileSync("index.html", "utf8");
    await p.setContent(raw.slice(0, raw.indexOf("<script>")));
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
    const then = Date.now();
    await p.addScriptTag({ content: js });
    const sig = await p.evaluate(() => window.signature());
    console.log("init", Date.now() - then, "walk", sig[0], "seed", sig[1]);
    const report = { sig, stats: {} };
    for (const [name, x, z, yaw, pitch, h, q, w = 390] of seq) {
      await p.setViewportSize({ width: w, height: w === 390 ? 844 : 630 });
      await p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
      const a = await p.evaluate(
        (args) => window.photo(...args),
        [x, z, yaw, pitch, h, q, quick ? 1 : 8],
      );
      console.log(name, a.ms, a.tri, a.calls, a.ok);
      assert.deepEqual(errors, []);
      assert.equal(a.error, 0);
      report.stats[name] = a;
      await p.screenshot({
        path:
          "views/land-" + name + "-" + (before ? "before" : "after") + ".png",
      });
    }
    if (!before && fs.existsSync("views/land-before.json")) {
      const reference = JSON.parse(
        fs.readFileSync("views/land-before.json"),
      ).sig;
      const legacy = reference[0] === 1371552184;
      const current = legacy
        ? await p.evaluate(() => window.signature(true))
        : sig;
      // Keep the exact old world and all existing positions, then check the four elders.
      assert.deepEqual(current.slice(0, reference.length), reference);
      assert.deepEqual(
        current.slice(-4).map((a) => a[0]),
        [10, 11, 12, 13],
      );
    }
    if (!quick)
      fs.writeFileSync(
        "views/land-" + (before ? "before" : "after") + ".json",
        JSON.stringify(report, null, 2),
      );
  } finally {
    await browser.close();
  }
})();
