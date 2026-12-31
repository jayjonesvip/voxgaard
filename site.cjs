// Build GitHub Pages from this checkout alone. All inputs are local.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const brand = require("./site/brand.json");
const source = (name) => fs.readFileSync(path.join(__dirname, "site", name));
const text = (name) => source(name).toString("utf8").replaceAll("\r\n", "\n");
const host = text("CNAME").trim();
if (!/^[a-z0-9.-]+$/i.test(host)) throw Error("Invalid site/CNAME");
const root = "https://" + host + "/";
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const fill = (s, encode = (v) => v) =>
  s.replace(/{{(name|subtitle)}}/g, (_, key) => encode(brand[key]));
const pages = require("./site/pages.cjs");
for (const page of Object.values(pages))
  for (const key of Object.keys(page)) page[key] = fill(page[key]);
const rope = text("rope.svg").trim();
const manifest = {
  name: brand.name + " · " + brand.subtitle,
  short_name: brand.name,
  description: brand.description,
  ...JSON.parse(text("manifest.webmanifest")),
  theme_color: brand.themeColor,
  background_color: brand.backgroundColor,
};
const title = brand.name + ": " + brand.subtitle;
const game = {
  "@type": "VideoGame",
  "@id": root + "#game",
  name: title,
  alternateName: brand.name,
  url: root,
  image: root + pages.home.image,
  description: pages.home.description,
  genre: ["Action RPG", "Open world"],
  gamePlatform: "Web browser",
  playMode: "https://schema.org/SinglePlayer",
  isAccessibleForFree: true,
  inLanguage: "en",
};
function head(key) {
  const page = pages[key],
    url = root + page.path,
    home = key === "home";
  const graph = home
    ? [{ "@type": "WebSite", name: brand.name, url: root }, game]
    : [
        {
          "@type": key === "guide" ? "WebPage" : "AboutPage",
          url,
          name: page.title,
          description: page.description,
          inLanguage: "en",
          about: {
            "@id": game["@id"],
            "@type": "VideoGame",
            name: game.name,
            url: root,
          },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: brand.name, item: root },
            { "@type": "ListItem", position: 2, name: page.label, item: url },
          ],
        },
      ];
  const tags = [
    "<title>" + esc(page.title) + "</title>",
    '<link rel="canonical" href="' + esc(url) + '">',
    '<link rel="icon" href="data:image/svg+xml,' +
      encodeURIComponent(text(brand.icon)) +
      '">',
  ];
  function meta(name, value) {
    const attribute = name.startsWith("og:") ? "property" : "name";
    tags.push(
      "<meta " + attribute + '="' + name + '" content="' + esc(value) + '">',
    );
  }
  if (home) {
    tags.push(
      '<link rel="manifest" href="/manifest.webmanifest">',
      '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    );
    meta("apple-mobile-web-app-title", brand.name);
    meta("mobile-web-app-capable", "yes");
  }
  meta("theme-color", brand.themeColor);
  meta("description", page.description);
  meta("robots", "max-image-preview:large");
  meta("og:type", "website");
  meta("og:site_name", brand.name);
  meta("og:url", url);
  meta("og:image:width", "1200");
  meta("og:image:height", "630");
  meta("twitter:card", "summary_large_image");
  for (const platform of ["og:", "twitter:"]) {
    meta(platform + "title", page.title);
    meta(platform + "description", page.description);
    meta(platform + "image", root + page.image);
    meta(platform + "image:alt", brand.images[page.image]);
  }
  const data = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replaceAll("<", "\\u003c");
  tags.push('<script type="application/ld+json">' + data + "</script>");
  tags.push("<script>" + text("analytics.js") + "</script>");
  return tags.join("\n");
}

function article(key) {
  const page = pages[key],
    other = pages[key === "guide" ? "about" : "guide"];
  const slots = {
    HEAD: head(key),
    NAME: esc(brand.name),
    OTHER_PATH: other.path,
    OTHER_LABEL: esc(other.label),
    KEY: key,
    ROPE: rope,
    KICKER: esc(page.kicker),
    HEADING: esc(page.heading),
    CONTENT: fill(text(key + ".html"), esc),
    PLAY: esc(pages.home.label),
  };
  return render("page.html", slots);
}

function missing(slot) {
  throw Error("Unknown template slot " + slot);
}
function homepage() {
  const b = JSON.parse(
    fs.readFileSync(path.join(__dirname, "game/voxgaard.bundle.json"), "utf8"),
  );
  if (
    b.format !== "voxcore.web/1" ||
    b.game !== "voxgaard" ||
    !["css", "hud", "menu", "script", "notices"].every(
      (k) => typeof b[k] === "string" && b[k].length,
    ) ||
    !b.menu.includes('id="newGame"') ||
    !b.hud.includes('id="hud"') ||
    /sourceMappingURL=|sourceURL=|window\.voxgaardPerformance\s*=/.test(
      b.script,
    )
  )
    throw Error("A production Voxgaard game bundle is required");
  const slots = {
    HEAD: head("home"),
    NAME: esc(brand.name),
    SUBTITLE: esc(brand.subtitle),
    ROPE: rope,
    LANDING_CSS: text("landing.css"),
    ABOUT: esc(pages.about.label),
    GUIDE: esc(pages.guide.label),
    GAME_CSS: b.css,
    GAME_HUD: b.hud,
    GAME_MENU: b.menu,
    GAME_SCRIPT: b.script.replace(/<\/script/gi, "<\\/script"),
    NOTICES: b.notices,
  };
  return render("home.html", slots);
}
function render(filename, slots) {
  const template = text(filename);
  for (const slot of Object.keys(slots))
    if (!template.includes("<!--" + slot + "-->"))
      throw Error("Missing " + filename + " slot " + slot);
  return template.replace(
    /<!--([A-Z_]+)-->/g,
    (_, slot) => slots[slot] ?? missing(slot),
  );
}

function build() {
  const html = homepage(),
    sw = text("sw.js");
  const version = createHash("sha256")
    .update(html)
    .update(sw)
    .update(JSON.stringify(manifest))
    .digest("hex")
    .slice(0, 16);
  const files = {
    "index.html": html.replace(
      "<head>",
      '<head><meta name="voxgaard-build" content="' + version + '">',
    ),
    "sw.js": sw.replace("__BUILD_ID__", version),
    "manifest.webmanifest": JSON.stringify(manifest, null, 2) + "\n",
    "style.css": text("style.css").replaceAll(
      "{{backgroundColor}}",
      brand.backgroundColor,
    ),
    "fonts.txt": ["cinzel", "barlow"]
      .map((n) =>
        fs
          .readFileSync(path.join(__dirname, "licenses", n + ".txt"), "utf8")
          .replaceAll("\r\n", "\n"),
      )
      .join("\n"),
    "robots.txt":
      "User-agent: *\nAllow: /\n\nSitemap: " + root + "sitemap.xml\n",
    "sitemap.xml":
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      Object.values(pages)
        .map((p) => "<url><loc>" + root + p.path + "</loc></url>")
        .join("\n") +
      "\n</urlset>\n",
    CNAME: host + "\n",
    ".nojekyll": source(".nojekyll"),
  };
  for (const key of ["about", "guide"])
    files[pages[key].path + "index.html"] = article(key);
  for (const asset of [
    "barlow-condensed.woff2",
    "cinzel.woff2",
    "apple-touch-icon.png",
    ...manifest.icons.map((i) => i.src.slice(1)),
    ...Object.keys(brand.images),
  ])
    files[asset] = source(asset);
  for (const [name, data] of Object.entries(files)) {
    const target = path.join(__dirname, "docs", name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data);
  }
  console.log(
    "Built " +
      host +
      " · " +
      version +
      " · " +
      Object.keys(files).length +
      " files",
  );
}
build();
