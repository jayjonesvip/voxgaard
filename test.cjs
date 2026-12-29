const { chromium } = require("playwright-core");
(async () => {
  let browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
  });
  try {
    let page = await browser.newPage({
      viewport: { width: 1280, height: 760 },
      hasTouch: true,
    });
    page.on("pageerror", console.error);
    page.on("console", (m) => console.log(m.text().slice(0, 400)));
    await page.goto(
      require("url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    for (let [width, height] of [
      [1280, 760],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: width + ".png", timeout: 12000 });
    }
  } finally {
    await browser.close();
  }
})();
