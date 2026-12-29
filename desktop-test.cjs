const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  es = require("esbuild"),
  { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 720 },
      offline: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.goto(pathToFileURL(process.cwd() + "/README.md").href);
    await p.setContent(
      fs.readFileSync("index.html", "utf8").split("<script>")[0],
    );
    const code =
      fs.readFileSync("game.js", "utf8") +
      "\nwindow.prepareHealing=()=>{hp=10;bread=tonic=2;hud()};window.state=()=>({yaw,pitch,x:player.x,z:player.z,guard,holding,cool,paused,mouseMode,hp,bread,tonic})";
    const js = es.buildSync({
      stdin: { contents: code, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      loader: { ".mp3": "base64" },
    }).outputFiles[0].text;
    await p.addScriptTag({ content: js });
    await p.click("#newGame");
    const locked = () =>
      p.waitForFunction(
        () =>
          document.pointerLockElement === document.querySelector("canvas") &&
          document.body.classList.contains("mouseAim"),
      );
    const state = () => p.evaluate(() => window.state());
    await locked();
    const before = await state();
    assert.equal(before.cool, 0);
    for (const [breadKey, tonicKey] of [
      ["7", "8"],
      ["Numpad7", "Numpad8"],
      ["2", "3"],
    ]) {
      await p.evaluate(() => prepareHealing());
      await p.keyboard.press(breadKey);
      assert.equal((await state()).hp, 35);
      assert.equal((await state()).bread, 1);
      await p.keyboard.press(tonicKey);
      assert.equal((await state()).hp, 90);
      assert.equal((await state()).tonic, 1);
    }
    await p.mouse.move(620, 350);
    await p.mouse.move(655, 370);
    await p.waitForFunction(
      ([x, y]) => state().yaw !== x && state().pitch !== y,
      [before.yaw, before.pitch],
    );
    await p.keyboard.down("w");
    await p.waitForFunction(() => Math.hypot(state().x, state().z) > 0.1);
    await p.keyboard.up("w");
    await p.mouse.down();
    assert((await state()).cool > 0);
    assert((await state()).holding);
    await p.mouse.down({ button: "right" });
    assert((await state()).guard);
    assert(!(await state()).holding);
    await p.mouse.up();
    assert((await state()).guard);
    await p.mouse.up({ button: "right" });
    assert(!(await state()).guard);
    await p.keyboard.press("i");
    await p.waitForFunction(
      () => !document.pointerLockElement && state().paused,
    );
    await p.getByText("Resume", { exact: true }).click();
    await locked();
    await p.evaluate(() => document.exitPointerLock());
    await p.waitForFunction(() => state().paused);
    assert.deepEqual(errors, []);
    console.log(
      "Mouse aim, movement, sword, shield, inventory, resume and pointer lock loss passed",
    );
  } finally {
    await b.close();
  }
})();
