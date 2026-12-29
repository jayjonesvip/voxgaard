const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("fs"),
  assert = require("assert");
(async () => {
  const before = process.argv.includes("--before"),
    quick = process.argv.includes("--quick");
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (err) => {
      errors.push(err.message);
      console.log(err.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.log(m.text().slice(0, 2200));
        errors.push(m.text());
      }
    });
    let template = fs.readFileSync("index.html", "utf8").split("<script>")[0];
    await page.setContent(template);
    const js = es.buildSync({
      stdin: {
        contents:
          fs
            .readFileSync("game.js", "utf8")
            .replace(/requestAnimationFrame\(frame\);?\s*$/, "") +
          `
 window.shot=(x,z,heading,tilt,h,quality,frames)=>{
   player.x=x;player.z=z;yaw=heading;pitch=tilt;eye=ground(x,z)+1.65
   if(typeof world!=='undefined'){
     if(quality!==world.level)world.setLevel(quality)
     timeOfDay=h
   }
   resize();update(0)
   const render=()=>{if(typeof renderGame==="function")renderGame();else{r.clear();r.render(scene,camera);r.clearDepth();r.render(view,vc)}}
   const gl=r.getContext(),pixels=new Uint8Array(4),sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   render();sync()
   const start=performance.now()
   for(let j=0;j<frames;j++){update(.02);render()}
   sync()
   return [Math.round((performance.now()-start)/frames),gl.getError(),r.info.memory.textures]
 }
 `,
        resolveDir: process.cwd(),
      },
      loader: { ".mp3": "base64" },
      bundle: true,
      write: false,
    }).outputFiles[0].text;
    await page.addScriptTag({ content: js });
    fs.mkdirSync("views", { recursive: true });
    const seq = [
      ["harbor", 0, 0, 0, -0.085, 8, 1, 390],
      ["square", 0, -4, -0.68, -0.08, 8, 2, 1024],
      ["sea", 4, -12, 1, -0.11, 8, 2, 1024],
    ];
    if (!before)
      seq.push(
        ["dusk", 0, 0, 0, -0.085, 17.9, 2, 390],
        ["night", 0, -4, -0.68, -0.08, 23, 2, 1024],
        ["low", 0, 0, 0, -0.085, 8, 0, 390],
        ["ultra", 0, 0, 0, -0.085, 8, 3, 390],
      );
    for (let [name, x, z, yaw, p, h, q, width] of seq) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 630 });
      const result = await page.evaluate(
        (args) => window.shot(...args),
        [x, z, yaw, p, h, q, quick ? 1 : 6],
      );
      console.log(name, result);
      assert.equal(result[1], 0);
      assert.equal(errors.length, 0);
      await page.screenshot({
        path: "views/" + name + (before ? "-before" : "-after") + ".png",
      });
    }
  } finally {
    await browser.close();
  }
})();
