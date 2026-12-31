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
    // Test the exact local Pages build. Worker lifecycle has its own localhost
    // suite. A real worker would bypass page routing on subsequent visits.
    const p = await browser.newPage({ serviceWorkers: "block" });
    const version = fs
      .readFileSync("docs/index.html", "utf8")
      .match(/name="voxgaard-build" content="(\w+)"/)[1];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      const url = r.request().url();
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
        await p.goto(url);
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
    await p.keyboard.press("Escape");
    await p.waitForSelector("#seasonPicker");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
