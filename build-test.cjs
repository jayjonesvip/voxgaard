// Demonstrate a clean rebuild and editorial changes with no engine checkout,
// dependency installation, network connection or pre-existing Pages files.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const temp = fs.realpathSync(os.tmpdir());
const sandbox = fs.mkdtempSync(path.join(temp, "voxgaard-web-"));
const here = (f) => path.join(sandbox, f);
const text = (f) => fs.readFileSync(here(f), "utf8");
const compile = () =>
  execFileSync(process.execPath, ["site.cjs"], {
    cwd: sandbox,
    stdio: "inherit",
  });
const payload = "game/voxgaard.bundle.json";
const version = () =>
  text("docs/index.html").match(
    /name="voxgaard-build" content="([a-f0-9]{16})"/,
  )[1];
try {
  for (const entry of ["site", "licenses", "game", "site.cjs"])
    fs.cpSync(path.join(__dirname, entry), here(entry), { recursive: true });
  const input = text(payload);
  const bundle = JSON.parse(input);
  assert.deepEqual(fs.readdirSync(here("game")), ["voxgaard.bundle.json"]);
  assert.equal(bundle.game, "voxgaard");
  assert(!input.includes("voxgaard.com"));
  assert(!input.includes("application/ld+json"));
  compile();
  const outputs = fs
    .readdirSync(here("docs"), { recursive: true })
    .filter((f) => fs.statSync(here("docs/" + f)).isFile());
  for (const f of outputs) {
    const expected = fs.readFileSync(path.join(__dirname, "docs", f));
    assert(
      expected.equals(fs.readFileSync(here("docs/" + f))),
      f + " must be reproducible",
    );
  }
  assert.equal(outputs.length, 19);
  const before = version();
  const domain = text("site/CNAME").trim();
  assert(
    text("docs/robots.txt").includes("https://" + domain + "/sitemap.xml"),
  );
  assert.equal(text("docs/CNAME").trim(), domain);
  assert.equal(text("docs/.nojekyll"), "");
  assert(text("docs/sw.js").includes(before));
  assert(
    text("docs/index.html").includes(
      bundle.script.replace(/<\/script/gi, "<\\/script"),
    ),
  );
  const brand = JSON.parse(text("site/brand.json"));
  brand.name = "North & South";
  fs.writeFileSync(here("site/brand.json"), JSON.stringify(brand));
  fs.writeFileSync(here("site/CNAME"), "island.example");
  fs.appendFileSync(here("site/about.html"), "<p>Public copy check</p>");
  fs.appendFileSync(here("site/guide.html"), "<p>Independent guide</p>");
  compile();
  assert(text("docs/index.html").includes("<h1>North &amp; South</h1>"));
  assert(
    text("docs/index.html").includes(
      'rel="canonical" href="https://island.example/"',
    ),
  );
  assert(text("docs/about/index.html").includes("Public copy check"));
  assert(text("docs/how-to-play/index.html").includes("Independent guide"));
  assert(
    text("docs/sitemap.xml").includes("https://island.example/how-to-play/"),
  );
  assert.equal(
    JSON.parse(text("docs/manifest.webmanifest")).short_name,
    brand.name,
  );
  assert.notEqual(version(), before);
  assert(text("docs/sw.js").includes(version()));
  assert(
    text("docs/index.html").includes(
      bundle.script.replace(/<\/script/gi, "<\\/script"),
    ),
  );
  assert.equal(input, text(payload));
  console.log(
    "Rebuilt all 19 outputs and changed domain, brand and pages without altering the game.",
  );
} finally {
  if (
    path.dirname(fs.realpathSync(sandbox)) === temp &&
    path.basename(sandbox).startsWith("voxgaard-web-")
  )
    fs.rmSync(sandbox, { recursive: true });
}
