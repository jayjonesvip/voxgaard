const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const origin = "https://" + fs.readFileSync("site/CNAME", "utf8").trim();
fs.mkdirSync("views", { recursive: true });
function file(url) {
  const path = new URL(url).pathname;
  return "docs" + path + (path.endsWith("/") ? "index.html" : "");
}
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const errors = [];
    let tagRequests = 0;
    const events = () => p.evaluate(() => Array.from(window.dataLayer)
      .filter(args => args[0] === "event").map(args => [args[1],args[2]]));
    // Test the exact local Pages build. Worker lifecycle has its own localhost
    // suite. A real worker would bypass page routing on subsequent visits.
    const p = await browser.newPage({ serviceWorkers: "block" });
    const version = fs
      .readFileSync("docs/index.html", "utf8")
      .match(/name="voxgaard-build" content="(\w+)"/)[1];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      const url = r.request().url();
      // Keep automation out of the production property. Exercise a blocked tag.
      if (url === "https://www.googletagmanager.com/gtm.js?id=GTM-N8H863RS") {
        tagRequests++;
        return r.abort("blockedbyclient");
      }
      if (!url.startsWith(origin + "/") || !fs.existsSync(file(url))) {
        errors.push(url.slice(0, 120));
        return r.abort();
      }
      return r.fulfill({ path: file(url) });
    });
    for (const width of [320, 390, 1366]) {
      await p.setViewportSize({
        width,
        height: width === 320 ? 568 : width === 390 ? 844 : 768,
      });
      for (const path of ["/", "/about/", "/how-to-play/"]) {
        const url = origin + path;
        const previousTags = tagRequests;
        await p.goto(url);
        assert.equal(tagRequests, previousTags + 1);
        assert.equal(await p.evaluate(() => window.dataLayer[0][0]), "js");
        assert.deepEqual(await events(), []);
        if (path === "/") {
          await p.waitForSelector("#newGame", { timeout: 10000 });
          assert.equal(
            await p.getAttribute('meta[name="voxgaard-build"]', "content"),
            version,
          );
          assert(await p.isVisible("#creatorPacks"));
        }
        await p.evaluate(() => document.fonts.ready);
        const result = await p.evaluate(() => ({
          ogTitle: document.querySelector('meta[property="og:title"]').content,
          card: document.querySelector('meta[name="twitter:card"]').content,
          title: document.title,
          description: document.querySelector('meta[name="description"]')
            .content,
          canonical: document.querySelector("link[rel=canonical]").href,
          data: JSON.parse(
            document.querySelector('script[type="application/ld+json"]')
              .textContent,
          ),
          image: document.querySelector('meta[property="og:image"]').content,
          links: [...document.links].map((a) => a.href),
          width: document.documentElement.scrollWidth,
          visible: [...document.querySelectorAll("nav a")].every(
            (a) =>
              a.getBoundingClientRect().height >= 40 &&
              a.getBoundingClientRect().right <= innerWidth,
          ),
          overflow: [...document.querySelectorAll("nav,table,#landing")].some(
            (a) => a.scrollWidth > a.clientWidth + 1,
          ),
        }));
        assert.equal(result.canonical, url);
        assert.equal(result.title, result.ogTitle);
        assert.equal(result.card, "summary_large_image");
        assert(result.description.length > 30);
        assert.equal(
          result.data["@graph"].find((x) => x.url === url && x.description)
            ?.description,
          result.description,
        );
        assert(result.data["@graph"].length);
        assert(fs.existsSync(file(result.image)));
        assert(
          fs
            .readFileSync("docs/sitemap.xml", "utf8")
            .includes("<loc>" + url + "</loc>"),
        );
        for (const l of result.links) {
          assert(fs.existsSync(file(l)), l);
          if (new URL(l).hash) assert(await p.locator(new URL(l).hash).count());
        }
        assert.equal(await p.locator("h1").count(), 1);
        assert(
          result.width <= width && result.visible && !result.overflow,
          JSON.stringify(result),
        );
        if (width === 390 || width === 1366)
          await p.screenshot({
            path:
              "views/site-" +
              width +
              "-" +
              (path.replaceAll("/", "") || "play") +
              ".png",
          });
        console.log(width, path, await p.title());
      }
    }
    await p.goto(origin + "/");
    await p.getByRole("link", { name: "About the Game" }).click();
    await p.locator("header").getByText("How to Play").click();
    await p.getByText("Play now").click();
    await p.waitForSelector("#newGame");
    assert.equal(
      await p.getAttribute('meta[name="voxgaard-build"]', "content"),
      version,
    );
    await p.getByRole("button", { name: "New Game", exact: true }).click();
    await p.waitForSelector("#hud");
    await p.waitForSelector("canvas");
    assert(await p.isHidden("#landing"));
    const count = async name => (await events()).filter(([n])=>n===name).length;
    assert.equal(await count("new_game"), 1);
    assert.equal(await count("play_started"), 0);
    await p.keyboard.down("w");
    await p.waitForFunction(() => dataLayer.some(a => a[1] === "play_started"));
    await p.keyboard.up("w");
    await p.keyboard.press("Escape");
    await p.waitForSelector("#seasonPicker");
    assert.equal(await count("play_started"), 1);
    await p.getByText("Save & quit", { exact: true }).click();
    await p.click("#newGame");
    await p.click("#cancelGame");
    assert.equal(await count("new_game"), 1);
    await p.click("#continueGame");
    await p.waitForSelector("#hud");
    await p.keyboard.press("Escape");
    await p.waitForSelector("#seasonPicker");
    assert.equal(await count("continue_game"), 1);
    assert.equal(await count("play_started"), 1);
    const other = (await p.getAttribute("html", "data-season")) === "winter" ? "summer" : "winter";
    await p.click('#seasonPicker button[value="' + other + '"]');
    await p.waitForSelector('html[data-season="'+other+'"] #seasonPicker');
    assert.deepEqual(await events(), [], "Season reload must not count as play");
    await p.evaluate(() => {
      const notify = detail => dispatchEvent(new CustomEvent("voxgaard:progress", {detail}));
      for (const achievement_id of ["troll","home","kin","viking","rat"])
        notify({event:"unlock_achievement",level:3,achievement_id,deed_count:5,save:"private"});
      notify({event:"level_up",level:4});
      notify({event:"deed_milestone",level:4,completion_percent:25});
      notify({event:"play_time",level:4,minutes_played:5});
      notify({event:"other",level:4});
      notify({event:"unlock_achievement",level:4,achievement_id:"<untrusted>",deed_count:6});
      dispatchEvent(new Event("appinstalled"));
      dispatchEvent(new Event("appinstalled"));
    });
    const reported = await events();
    assert.deepEqual(reported.map(([n])=>n),["last_troll_slain","homestead_restored",
      "livvox_rescued","first_viking_defeated","unlock_achievement","level_up","deed_milestone","play_time","game_installed"]);
    for (const [,params] of reported) {
      assert.equal(params.send_to,"G-WN4PEGBPQE");
      assert.equal(params.game_build,version);
      assert(!("save" in params));
    }
    console.log("Blocked GTM, page loads, play, cancellation, continue, season switch and milestone filtering passed");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
