const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 712 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 200));
    });
    const source = fs
      .readFileSync("game.js", "utf8")
      .replace(/requestAnimationFrame\(frame\);?\s*$/, "");
    const js = es.buildSync({
      stdin: {
        resolveDir: process.cwd(),
        contents:
          source +
          `
 window.audit=()=>{
   const top=new Map(),sides=new Map(),m=new T.Matrix4()
   let moving=0,gaps=0,missing=0,risers=0,shaded=0,overlaps=0;
   for(const batch of terrainData.meshes){
     const attr=batch.geometry.getAttribute("finish"),ao=batch.geometry.getAttribute("corners")
     for(let i=0;i<batch.count;i++){
       if(attr.getZ(i)!==0)moving++
       if(ao.getX(i)<.99||ao.getY(i)<.99||ao.getZ(i)<.99||ao.getW(i)<.99)shaded++
       batch.getMatrixAt(i,m)
       const e=m.elements,x=e[12],y=e[13],z=e[14],nx=e[8],nz=e[10];
       if(e[9]===1){
         for(let u=x-e[0]/2+.5;u<x+e[0]/2;u++)for(let v=z+e[6]/2+.5;v<z-e[6]/2;v++){
           const k=idx(u,v);if(top.has(k))overlaps++;
           if(terrainData.styles[k]!==attr.getX(i))gaps++;
           top.set(k,y);
         }
       }else{
         const k=idx(x-nx/2,z-nz/2)+":"+nx+":"+nz
         if(!sides.has(k))sides.set(k,[]);
         sides.get(k).push([y+e[5]/2,y-e[5]/2]);
       }
     }
   }
   for(let x=x0+1;x<x0+size-1;x++)for(let z=z0+1;z<z0+depth-1;z++){
     const y=land(x,z);if(y< -1.5)continue;
     if(top.get(idx(x,z))!==y)missing++;
     for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
       const other=land(x+a,z+b);
       if(other>=y)continue;
       risers++;
       let bottom=y;
       const stack=sides.get(idx(x,z)+":"+a+":"+b)||[];
       for(const [top,base] of stack.sort((a,b)=>b[0]-a[0])){
         if(top!==bottom)gaps++;
         bottom=base;
       }
       if(bottom!==other)gaps++;
     }
   }
   return {columns:top.size,missing,risers,gaps,moving,shaded,overlaps,merged:terrainData.merged,faces:terrainData.faces};
 }
 window.captureSlope=(x,z,q)=>{
   player.x=x;player.z=z;eye=ground(x,z)+1.65;yaw=-1.79;pitch=-.31;timeOfDay=13.72
   if(world.level!==q)world.setLevel(q)
   update(.02);renderGame()
   return [can(x,z),r.getContext().getError()]
 }
 `,
      },
      bundle: true,
      loader: { ".mp3": "base64" },
      write: false,
    }).outputFiles[0].text;
    await page.setContent(
      fs.readFileSync("index.html", "utf8").split("<script>")[0],
    );
    await page.addScriptTag({ content: js });
    const result = await page.evaluate(() => window.audit());
    console.log(result);
    const before = process.argv.includes("--before");
    for (let [x, z, q, name] of [
      [-80, 37, 1, "hill"],
      [-22, -2, 1, "woods"],
      [-81, 31, 0, "low-hill"],
      [-81, 31, 2, "high-hill"],
      [-80, 37, 3, "ultra-hill"],
    ]) {
      const status = await page.evaluate(
        (args) => window.captureSlope(...args),
        [x, z, q],
      );
      console.log(name, status);
      assert.deepEqual(status, [true, 0]);
      await page.screenshot({
        path: "views/" + name + (before ? "-before" : "-after") + ".png",
      });
    }
    assert.deepEqual(errors, []);
    if (!before) {
      assert(result.columns > 17000 && result.risers > 1000);
      // Includes the expanded coasts at Crowstone and Southwatch.
      assert.equal(result.columns, 34820);
      // Includes the level foundation and approach to the Crooked Horn.
      assert.equal(result.risers, 26141);
      assert(result.merged > 0 && result.shaded > 0);
      assert.equal(result.overlaps, 0);
      assert.equal(result.missing, 0);
      assert.equal(result.gaps, 0);
      assert.equal(result.moving, 0);
    }
  } finally {
    await browser.close();
  }
})();
