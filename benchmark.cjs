// Compare actual scene presentations with the unrestricted pre-cap loop.
// Both variants use today's same assets, shaders, viewport and input.
const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url"),
  path = require("node:path");
async function sample(browser, before) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    offline: true,
  });
  try {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(-300));
    });
    await page.goto(pathToFileURL(path.resolve("README.md")).href);
    await page.setContent(
      fs.readFileSync("index.html", "utf8").split("<script>")[0],
    );
    const game = fs
      .readFileSync(
        before ? "views/land-visual-base/game.js" : "game.js",
        "utf8",
      )
      .replace(
        "function renderGame() {",
        "function renderGame() { window.draws++;",
      )
      .replace(
        "function update(dt) {",
        "function update(dt) { if(dt) window.ticks++;",
      );
    const js = es.buildSync({
      stdin: {
        resolveDir: process.cwd(),
        contents: "window.draws=window.ticks=0;" + game,
      },
      bundle: true,
      minify: true,
      write: false,
      loader: { ".mp3": "base64" },
    }).outputFiles[0].text;
    await page.addScriptTag({ content: js });
    await page.tap("#newGame");
    await page.keyboard.press("w");
    const results = {};
    for (const profile of ["Medium", "Low", "High", "Ultra"]) {
      if (profile !== "Medium") {
        await page.tap("#pause");
        await page.getByRole("button", { name: profile, exact: true }).tap();
        await page.getByText("Resume", { exact: true }).tap();
      }
      const data = await page.evaluate(async () => {
        const raf = () => new Promise((f) => requestAnimationFrame(f));
        const gl = document.querySelector("canvas").getContext("webgl2");
        for (let i = 0; i < 35; i++) await raf();
        const start = await raf(),
          d = draws,
          u = ticks;
        let frames = 0,
          last = start;
        while (last - start < 4000 - 0.01) {
          last = await raf();
          frames++;
        }
        const duration = (last - start) / 1000;
        return {
          duration,
          callbacks: frames,
          draws: draws - d,
          updates: ticks - u,
          fps: (draws - d) / duration,
          ups: (ticks - u) / duration,
          glError: gl.getError(),
          gpu: gl.getParameter(
            gl.getExtension("WEBGL_debug_renderer_info")
              .UNMASKED_RENDERER_WEBGL,
          ),
        };
      });
      assert.equal(data.glError, 0);
      if (!before) assert(data.draws <= Math.ceil(data.duration * 60 + 0.01));
      results[profile] = data;
      console.log(
        before ? "before" : "after",
        profile,
        data.draws,
        data.fps.toFixed(2),
        data.ups.toFixed(2),
      );
    }
    assert.deepEqual(errors, []);
    return results;
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const results = { chrome: browser.version() };
    for (const name of ["before", "after"]) {
      if (process.argv[2] && process.argv[2] !== name) continue;
      results[name] = await sample(browser, name === "before");
      fs.writeFileSync(
        "views/pacing-" + name + ".json",
        JSON.stringify({ chrome: results.chrome, ...results[name] }, null, 2),
      );
    }
  } finally {
    await browser.close();
  }
})();
