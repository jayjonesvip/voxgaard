// Produce a local, file://-friendly tour without modifying the published URLs.
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
require("./site.cjs");
const out = path.join(__dirname, "views", "preview");
fs.mkdirSync(out, { recursive: true });
for (const name of [
  "ridge.jpg",
  "village.jpg",
  "barlow-condensed.woff2",
  "cinzel.woff2",
  "apple-touch-icon.png",
])
  fs.copyFileSync(path.join(__dirname, "docs", name), path.join(out, name));
const load = (f) => fs.readFileSync(path.join(__dirname, "docs", f), "utf8");
fs.writeFileSync(
  path.join(out, "style.css"),
  load("style.css").replaceAll("url(/", "url("),
);
const links = {
  "/": "index.html",
  "/about/": "about.html",
  "/how-to-play/": "guide.html",
};
for (const [route, file] of Object.entries(links)) {
  const html = load(route.slice(1) + "index.html");
  const start = html.indexOf("<script>");
  const shell = start < 0 ? html : html.slice(0, start);
  const preview = shell
    .replace('<link rel="manifest" href="/manifest.webmanifest">', "")
    .replace(
      /(href|src)="(\/[^"]*)"/g,
      (_, attr, url) => attr + '="' + (links[url] || url.slice(1)) + '"',
    );
  fs.writeFileSync(
    path.join(out, file),
    preview + (start < 0 ? "" : html.slice(start)),
  );
}
console.log("Open", pathToFileURL(path.join(out, "index.html")).href);
