const fs = require("fs"),
  es = require("esbuild");
const site = require("./site.cjs");
const font = (n, w) =>
  "data:font/woff2;base64," +
  fs.readFileSync(
    "node_modules/@fontsource/" +
      n +
      "/files/" +
      n +
      "-latin-" +
      w +
      "-normal.woff2",
    "base64",
  );
let js = es.buildSync({
  entryPoints: ["game.js"],
  bundle: true,
  define: { __VOXGAARD_DEV__: String(process.argv.includes("--diagnostics")) },
  loader: { ".mp3": "base64" },
  minify: true,
  write: false,
}).outputFiles[0].text;
const html = fs
  .readFileSync("template.html", "utf8")
  .replace("<!--SITE_HEAD-->", () => site.head("home"))
  .replace("CINZEL", font("cinzel", 700))
  .replace("BARLOW", font("barlow-condensed", 600))
  .replace("GAMECODE", () => js.replace(/<\/script/gi, "<\\/script"));
const version = require("node:crypto")
  .createHash("sha256")
  .update(html)
  .digest("hex")
  .slice(0, 16);
fs.writeFileSync(
  "index.html",
  html.replace(
    "<head>",
    `<head><meta name="voxgaard-build" content="${version}">`,
  ),
);
require("./notices.cjs");

fs.copyFileSync("index.html", "Voxgaard.html");

if (!process.argv.includes("--diagnostics")) {
  fs.mkdirSync("docs", { recursive: true });
  fs.copyFileSync("index.html", "docs/index.html");
  site.publish(version);
}
