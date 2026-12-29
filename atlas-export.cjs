const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
import {drawAtlas as renderAtlas,survey as dimensions} from "./atlas";
window.atlasPreview=async()=>{
 await Promise.all([document.fonts.load("26px Cinzel"),document.fonts.load("22px Barlow")]);
 const data={size,depth,x0,z0,land,idx,roadTiles,grove};
 const sheet=renderAtlas(data,10);
 const reduced=document.createElement("canvas");
 reduced.width=sheet.width/2;reduced.height=sheet.height/2;
 const pen=reduced.getContext("2d");pen.imageSmoothingQuality="high";pen.drawImage(sheet,0,0,reduced.width,reduced.height);
 return [dimensions(data),sheet.toDataURL(),reduced.toDataURL()];
};`;

(async () => {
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

    const [stats, map, small] = await p.evaluate(() => window.atlasPreview());
    console.log(stats);
    assert.deepEqual(errors, []);
    for (const [f, url] of [
      ["Voxgaard-Topography.png", map],
      ["views/rope-map.png", small],
    ])
      fs.writeFileSync(f, Buffer.from(url.split(",")[1], "base64"));
  } finally {
    await b.close();
  }
})();
