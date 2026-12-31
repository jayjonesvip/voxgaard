const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const file = pathToFileURL(path.resolve(process.argv[2] || "index.html")).href;
const temp = fs.realpathSync(os.tmpdir());
const profile = fs.mkdtempSync(path.join(temp, "voxgaard-qa-"));
let browser;
const errors = [];
async function open(block = false) {
  browser = await chromium.launchPersistentContext(profile, {
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    offline: true,
    acceptDownloads: true,
  });
  const p = browser.pages()[0];
  p.setDefaultTimeout(12000);
  p.on("pageerror", (err) => errors.push(err.message));
  if (block)
    await p.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Denied", "SecurityError");
        },
      }),
    );
  await p.goto(file);
  await p.waitForSelector("#newGame");
  return p;
}
const read = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("frostholm.watch.v1")));
(async () => {
  try {
    let p = await open();
    assert(await p.isDisabled("#continueGame"));
    await p.tap("#newGame");
    await p.keyboard.down("w");
    await p.waitForSelector(".enemy:not([hidden])", { timeout: 30000 });
    await p.keyboard.down("Space");
    await p.waitForFunction(
      () => document.getElementById("xpText").textContent === "30 / 120 XP",
    );
    await p.keyboard.up("Space");
    // Walk onto the fallen Viking's ingot before checking the saved pack.
    await p.waitForFunction(() => document.getElementById("pickup").textContent.includes("+2 iron"));
    await p.keyboard.up("w");
    await p.tap("#bag");
    assert.equal(await p.getByText("Reinforce armor", { exact: false }).count(),0);
    const bag=await p.locator("#panel").innerText();
    assert.match(bag,/Leatherworker/);
    assert.doesNotMatch(bag,/Freyvox|Voxjar|Ketvox/);
    await p.getByText("Close", { exact: true }).tap();
    await p.keyboard.down("s");
    await p.waitForTimeout(450);
    await p.keyboard.up("s");
    await p.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    const saved = await read(p);
    assert(
      saved.z < -18 &&
        saved.xp === 30 &&
        saved.trust === 3 &&
        saved.kills === 1,
    );
    assert(!saved.deeds.includes("return"), "new game");
    assert.equal(saved.actors[0].life, 0);
    assert.equal(saved.blade, 1);
    assert.equal(saved.armor, 0);
    assert.equal(saved.iron, 2);
    assert(!saved.drops.some(d=>d.kind==="iron"));
    await browser.close();
    p = await open();
    assert(await p.isEnabled("#continueGame"));
    assert.deepEqual(await read(p), saved);
    await p.screenshot({ path: "views/continue.png" });
    await p.tap("#newGame");
    await p.tap("#cancelGame");
    assert.deepEqual(await read(p), saved);
    await p.tap("#continueGame");
    await p.tap("#pause");
    let after = await read(p);
    assert(!after.deeds.includes("return"), "opening a save alone is not play");
    for (const field of [
      "x",
      "z",
      "xp",
      "hp",
      "trust",
      "iron",
      "bread",
      "tonic",
      "blade",
      "armor",
      "level",
      "kills",
    ])
      assert.equal(after[field], saved[field], field);
    assert.equal(after.actors[0].life, 0);
    console.log(
      "Browser restart verified",
      after.z,
      after.trust,
      after.xp,
      after.blade,
    );
    await p.getByText("Resume", { exact: true }).tap();
    await p.tap("#stick");
    await p.keyboard.press("s");
    await p.tap("#pause");
    after = await read(p);
    assert.equal(after.deeds.filter(k => k === "return").length, 1);
    await p.getByRole("button", {name: /^Deeds/}).tap();
    assert.equal(await p.locator("[data-deed=return].earned").count(), 1);
    await p.getByText("Back to pause").tap();
    // Opening the pause menu updates the autosave timestamp used in backups.
    after = await read(p);
    await p.screenshot({ path: "views/pause.png" });
    const done = p.waitForEvent("download");
    await p.getByText("Download backup").tap();
    const backup = fs.readFileSync(await (await done).path());
    assert.deepEqual(JSON.parse(backup.toString()), after);
    await p.getByText("Save & quit").tap();
    await p.setInputFiles("#backupFile", {
      name: "invalid.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
    await p.waitForFunction(
      () => document.querySelector("#saveStatus").className === "warning",
    );
    assert.deepEqual(await read(p), after);
    await browser.close();
    p = await open();
    assert((await read(p)).deeds.includes("return"), "deed persists across relaunch");
    await p.tap("#newGame");
    await p.tap("#replaceGame");
    const fresh = await read(p);
    assert(
      fresh.xp === 0 &&
        fresh.kills === 0 &&
        fresh.z === 0 &&
        fresh.trust === 0 &&
        fresh.blade === 1,
    );
    assert(!fresh.deeds.includes("return"), "new game clears return deed");
    await p.tap("#pause");
    await p.getByText("Save & quit").tap();
    await p.tap("#continueGame");
    await p.keyboard.press("s");
    await p.tap("#pause");
    assert(!(await read(p)).deeds.includes("return"), "no same-session credit");
    console.log("Continue deed, replay, title screen and reset verified");
    await browser.close();
    p = await open(true);
    assert.match(await p.locator("#saveStatus").innerText(), /Storage blocked/);
    await p.setInputFiles("#backupFile", {
      name: "good.json",
      mimeType: "application/json",
      buffer: backup,
    });
    await p.waitForSelector("#pause");
    await p.tap("#bag");
    assert.match(await p.locator("#panel").innerText(), /30 XP total/);
    await p.getByText("Close", { exact: true }).tap();
    await p.tap("#pause");
    assert.match(await p.locator("#panel").innerText(), /Autosave unavailable/);
    assert.deepEqual(errors, []);
    console.log(
      "New game, cancellation, backup download, bad file and storage-denied import passed",
    );
  } finally {
    await browser?.close();
    const target = fs.realpathSync(profile);
    if (
      target === profile &&
      path.dirname(target) === temp &&
      path.basename(target).startsWith("voxgaard-qa-")
    )
      fs.rmSync(target, {
        recursive: true,
        force: true,
        maxRetries: 4,
        retryDelay: 300,
      });
  }
})();
