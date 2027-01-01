const fs = require("node:fs"),
  http = require("node:http"),
  assert = require("node:assert/strict"),
  { chromium } = require("playwright-core");
const version = fs
  .readFileSync("docs/index.html", "utf8")
  .match(/name="voxgaard-build" content="(\w+)"/)[1];
let deployed = version;
const server = http.createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = "docs" + (path === "/" ? "/index.html" : path);
  const type = {
    html: "text/html",
    js: "application/javascript",
    webmanifest: "application/manifest+json",
    png: "image/png",
  }[file.split(".").pop()];
  if (!type || !fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { "content-type": type });
  if (file === "docs/index.html" || file === "docs/sw.js")
    res.end(fs.readFileSync(file, "utf8").replace(version, deployed));
  else res.end(fs.readFileSync(file));
});
(async () => {
  const b = await chromium.launchPersistentContext("", {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const url = "http://127.0.0.1:" + server.address().port + "/";
    const p = b.pages()[0];
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const getSave = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("voxcore.voxgaard.save.v1")));
    await p.goto(url);
    await p.waitForSelector("#newGame");
    await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, {
      timeout: 15000,
    });
    const manifest = await p.evaluate(async () =>
      (await fetch(document.querySelector('link[rel="manifest"]').href)).json(),
    );
    assert.equal(manifest.display, "standalone");
    assert.equal(manifest.start_url, "/");
    for (const icon of manifest.icons) {
      const png = require("pngjs").PNG.sync.read(
        fs.readFileSync("docs" + icon.src),
      );
      assert.equal(icon.sizes, png.width + "x" + png.height);
    }
    const cdp = await p.context().newCDPSession(p);
    const status = await cdp.send("Page.getInstallabilityErrors");
    console.log("Chrome installability", status);
    assert.deepEqual(status.installabilityErrors, []);
    // Exercise the install button without installing an app on the test machine.
    await p.evaluate(() => {
      const event = new Event("beforeinstallprompt", { cancelable: true });
      event.prompt = async () => {
        window.promptShown = true;
      };
      event.userChoice = Promise.resolve({ outcome: "accepted" });
      window.dispatchEvent(event);
    });
    await p.tap("#installGame");
    await p.waitForSelector("#installHint");
    assert(await p.evaluate(() => window.promptShown));
    await p.tap("#newGame");
    await p.waitForSelector("#hud");
    const start = await getSave();
    assert.equal(start.installPack, false);
    // Simulate launching from the app icon while keeping normal media queries.
    await p.addInitScript(() => {
      const query = window.matchMedia.bind(window);
      window.matchMedia = (q) =>
        q === "(display-mode: standalone)" ? { matches: true } : query(q);
    });
    await p.reload();
    await p.waitForSelector("#continueGame");
    assert(await p.isHidden("#installGame"));
    await p.tap("#continueGame");
    await p.waitForSelector("#hud");
    const gift = await getSave();
    assert.equal(gift.bread, start.bread + 2);
    assert.equal(gift.tonic, start.tonic + 1);
    assert.equal(gift.installPack, true);
    // Publish another fingerprint while a standalone game is open. A connection
    // recovery should stage the release without navigating or resetting play.
    deployed = "a23b48c4de561789";
    await p.evaluate(() => window.dispatchEvent(new Event("online")));
    await p.waitForSelector("#titleUpdate:not([hidden])", {
      state: "attached",
      timeout: 18000,
    });
    assert(await p.isVisible("#hud"));
    assert(await p.isHidden("#modal"));
    assert.equal(
      await p.getAttribute('meta[name="voxgaard-build"]', "content"),
      version,
    );
    await p.tap("#pause");
    await p.waitForSelector("#pauseUpdate");
    await p.context().setOffline(true);
    await p.tap("#pauseUpdate");
    await p.waitForSelector("#continueGame");
    assert.equal(
      await p.getAttribute('meta[name="voxgaard-build"]', "content"),
      deployed,
    );
    assert(await p.isHidden("#titleUpdate"));
    assert.equal((await getSave()).xp, gift.xp);
    await p.reload();
    await p.waitForSelector("#continueGame");
    await p.tap("#continueGame");
    await p.waitForSelector("#hud");
    // The installed game must still handle Back after an offline restart.
    const playUrl = p.url();
    await p.tap("#map");
    await p.waitForSelector(".mapView canvas");
    await p.goBack();
    await p.waitForSelector("#modal", { state: "hidden" });
    await p.goBack();
    await p.waitForSelector('#panel[data-sheet="pause"]');
    assert.equal(p.url(), playUrl);
    await p.tap("#panel .resume");
    await p.waitForSelector("#modal", { state: "hidden" });
    const again = await getSave();
    assert.equal(again.bread, gift.bread);
    assert.equal(again.tonic, gift.tonic);
    // An installed game can swap art packs even when the network is offline.
    await p.tap("#pause");
    const other = (await p.getAttribute("html","data-season")) === "winter" ? "summer" : "winter";
    await p.tap('#seasonPicker button[value="'+other+'"]');
    await p.waitForSelector('html[data-season="'+other+'"] #seasonPicker');
    const switched = await getSave();
    for (const key of ["bread","tonic","installPack","xp","trust"])
      assert.equal(switched[key], again[key], key);
    await p.reload();
    await p.tap("#newGame");
    await p.tap("#replaceGame");
    await p.waitForSelector("#hud");
    assert.equal((await getSave()).bread, start.bread);
    await p.goBack();
    await p.getByText("Save & quit", { exact: true }).tap();
    await p.waitForSelector("#continueGame");
    await p.waitForFunction(() => !history.state?.voxgaardPlay);
    assert.deepEqual(errors, []);
    console.log(
      "Manifest, live update, offline restart, saved progress and one-time reward passed",
    );
  } finally {
    await b.close();
    server.close();
  }
})();
