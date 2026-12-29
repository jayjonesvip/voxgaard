const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ hasTouch: true, isMobile: true });
    await page.setContent(
      fs.readFileSync("index.html", "utf8").split("<script>")[0],
    );
    await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id);
      $("landing").hidden = true;
      $("labels").innerHTML =
        '<div class="tag enemy" style="left:50%;top:40%"><div style="width:65%"></div><span><b>LV 1</b>Scout</span></div>';
      $("level").textContent = "LV 15";
      $("xpText").textContent = "35031 XP left";
      $("rep").textContent = "100";
      $("time").textContent = "☀  11:45";
      $("place").textContent = "Raven’s Rest";
      $("threat").hidden = $("voice").hidden = false;
      $("threatDir").textContent = "Front right";
      $("threatRange").textContent = "16 m";
      $("voice").textContent = "Watchman · Face Hakvox! Rope-Cutter!";
      $("block").dataset.wear = "critical";
      $("block").dataset.left = "15%";
      await document.fonts.ready;
    });
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [375, 667],
      [390, 844],
      [430, 932],
      [568, 320],
      [667, 375],
      [740, 390],
      [844, 390],
      [768, 1024],
      [1280, 720],
    ]) {
      await page.setViewportSize({ width, height });
      const problems = await page.evaluate(() => {
        const issues = [];
        const health = document.querySelector(".enemy div");
        if (health.offsetHeight < 3 || health.offsetWidth < 10)
          issues.push("enemy health invisible");
        const el = (id) => document.getElementById(id);
        const rect = (id) => el(id).getBoundingClientRect();
        const top = rect("stats").top;
        for (const gap of [
          rect("stats").left,
          rect("menus").top,
          innerWidth - rect("menus").right,
          innerWidth - rect("trust").right,
        ])
          if (Math.abs(top - gap) > 0.5)
            issues.push("uneven HUD margins " + [top, gap]);
        if (!el("trust").textContent.includes("TRUST"))
          issues.push("missing Trust label");
        const groups = [
          ["stats", "scale", "time", "menus", "trust", "place", "threat"],
          ["belt", "stick", "attack", "block", "voice"],
        ];
        for (const items of groups)
          for (const [i, id] of items.entries()) {
            const a = rect(id);
            if (
              a.width === 0 ||
              a.left < 0 ||
              a.right > innerWidth ||
              a.bottom > innerHeight ||
              a.top < 0
            )
              issues.push(id + " out of bounds");
            for (const other of items.slice(i + 1)) {
              const b = rect(other);
              if (
                a.left < b.right &&
                b.left < a.right &&
                a.bottom > b.top &&
                b.bottom > a.top
              )
                issues.push(id + " overlaps " + other);
            }
          }
        for (const id of ["progress", "trust"])
          if (el(id).scrollWidth > el(id).clientWidth)
            issues.push(
              id + " clipped " + [el(id).scrollWidth, el(id).clientWidth],
            );
        for (const id of ["bag", "pause", "attack", "block", "stick"]) {
          const r = rect(id);
          const hit = document.elementFromPoint(
            r.left + r.width / 2,
            r.top + r.height / 2,
          );
          if (!el(id).contains(hit)) issues.push(id + " blocked");
        }
        return issues;
      });
      assert.deepEqual(
        problems,
        [],
        width + "x" + height + " " + problems.join(", "),
      );
    }
    console.log("HUD layout tests passed");
  } finally {
    await browser.close();
  }
})();
