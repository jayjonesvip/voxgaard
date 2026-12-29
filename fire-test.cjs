const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const probe = `
window.fires=fires;
window.photo=(x,z,angle,tilt,clock,q=1,hour=21)=>{
  player.x=x;player.z=z;eye=ground(x,z)+1.65;yaw=angle;pitch=tilt;t=clock;
  timeOfDay=hour;elapsedDay=hourSeconds*(hour-8);nextPatrolCheck=Infinity;
  life.restore({...life.snapshot(),raid:null,next:5000},hour);
  if(q!==world.level)world.setLevel(q);
  update(0);renderGame();
  return [can(x,z),r.getContext().getError()];
};
// Aim at the same cobble next to the second pair of village lamps on
// either side of the former nearest-light changeover at z = -10.775.
window.sample=(z,clock,q)=>{
  const dx=-1.86,dz=-16.15-z;
  window.photo(0,z,Math.atan2(dx,-dz),-Math.atan2(1.65,Math.hypot(dx,dz)),clock,q);
  const gl=r.getContext();
  const pixels=new Uint8Array(11*11*4);
  gl.readPixels((gl.drawingBufferWidth-11)>>1,(gl.drawingBufferHeight-11)>>1,11,11,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  let red=0,blue=0;
  for(let i=0;i<pixels.length;i+=4){red+=pixels[i];blue+=pixels[i+2];}
  return [red/121,blue/121].map(v=>+v.toFixed(1));
};
`;
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 800 },
      isMobile: true,
      hasTouch: true,
      offline: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 400));
    });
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
    const lamps = await p.evaluate(() => window.fires);
    const { lightGrid, firelight } = await import("./firelight.js");
    const T = await import("three");
    const { grid, origin } = lightGrid(lamps);
    const { data, width } = grid.image;
    const scene = new T.Scene();
    scene.fog = new T.FogExp2();
    const uniforms = {};
    const tick = firelight(scene, lamps, uniforms);
    const powers = () => uniforms.fireSource.value.map((v) => v.w);
    tick(4, 0);
    const start = powers(),
      shape = scene.children[0].instanceMatrix.array.slice();
    tick(4.3, 0);
    const end = powers();
    assert(
      lamps.length === 59 &&
        lamps.every(({ x, z }, i) => {
          const offset =
            ((Math.floor(z) - origin.y) * width + (Math.floor(x) - origin.x)) *
            4;
          return (
            data.slice(offset, offset + 4).includes(i + 1) &&
            start[i] > 0 &&
            end[i] > 0 &&
            start[i] !== end[i]
          );
        }),
    );
    assert.notDeepEqual(shape, scene.children[0].instanceMatrix.array);
    tick(4, 0);
    assert.deepEqual(start, powers());
    assert.deepEqual(shape, scene.children[0].instanceMatrix.array);
    console.log("Active fires", lamps.length);
    fs.mkdirSync("views", { recursive: true });
    for (const [id, ...args] of [
      ["street", 0, -0.15, 0, -0.095, 1.3],
      ["lamp", -2.04, -3.63, -0.52, 0.169, 2.2],
      ["pass", 0, -84.8, 0, 0.31, 2.14],
      ["brazier", 1.66, -88.45, 0.52, 0.24, 3.13],
      ["hearth", -6, -18.94, 0, -0.48, 2.05],
      ["pendant", -0.77, -77.02, Math.PI + 0.453, 0.211, 5],
      ["market", 0, -11, 0, -0.11, 1.1, 0],
      ["blue", -1, -111, -0.204, 0.035, 5.1, 2, 18.85],
    ]) {
      const s = await p.evaluate((a) => window.photo(...a), args);
      console.log(id, s);
      assert.deepEqual(s, [true, 0]);
      await p.screenshot({ path: "views/fire-" + id + ".png" });
    }
    for (let q = 0; q < 4; q++) {
      const data = await p.evaluate(
        (q) =>
          [-10.7, -10.77, -10.78, -10.85].map((z) => window.sample(z, 2.1, q)),
        q,
      );
      console.log(q, data);
      assert(data.every(([r, b]) => r > b + 20 && r > 90));
      assert(Math.abs(data[1][0] - data[2][0]) < 8);
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
