const fs = require("node:fs");
const root = "https://voxgaard.com/";
const pages = {
  home: {
    path: "",
    title: "Voxgaard | Free Open-World Viking Browser Game",
    description:
      "Play Voxgaard, a free first-person Viking game for desktop and mobile. Explore voxel islands, defend villages and uncover the Legend of the Cut Rope.",
    label: "Play Voxgaard",
  },
  about: {
    path: "about/",
    title: "About Voxgaard | The Legend of the Cut Rope",
    description:
      "Why do the Jarl’s men call you Rope-Cutter? Discover Voxgaard’s island villages, Viking raids, folklore and the stories that villagers share as you earn their trust.",
    label: "About the Game",
    heading: "About Voxgaard",
    kicker: "The Legend of the Cut Rope",
  },
  guide: {
    path: "how-to-play/",
    title: "How to Play Voxgaard | Controls, Combat and Saving",
    description:
      "Learn the mouse, keyboard and touch controls for Voxgaard. Time a shield block, upgrade your sword, earn village trust and move your save to another device.",
    label: "How to Play",
    heading: "How to Play",
    kicker: "Voxgaard field guide",
  },
};
const game = {
  "@type": "VideoGame",
  "@id": root + "#game",
  name: "Voxgaard: The Legend of the Cut Rope",
  alternateName: "Voxgaard",
  url: root,
  image: root + "village.jpg",
  description: pages.home.description,
  genre: ["Action RPG", "Open world"],
  gamePlatform: "Web browser",
  playMode: "https://schema.org/SinglePlayer",
  isAccessibleForFree: true,
  inLanguage: "en",
};
function head(key) {
  const { path, title, description, label } = pages[key],
    url = root + path;
  const guide = key === "guide",
    image = root + (guide ? "ridge" : "village") + ".jpg",
    alt = guide
      ? "A torchlit path from Eagle’s Peak to the rope bridge"
      : "A Viking longship moored beside the timber halls of Raven’s Rest";
  const data =
    key === "home"
      ? [{ "@type": "WebSite", name: "Voxgaard", url: root }, game]
      : [
          {
            "@type": guide ? "WebPage" : "AboutPage",
            url,
            name: title,
            description,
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
              {
                "@type": "ListItem",
                position: 1,
                name: "Voxgaard",
                item: root,
              },
              { "@type": "ListItem", position: 2, name: label, item: url },
            ],
          },
        ];
  return `<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0a1c23">
${key === "home" ? '<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="apple-mobile-web-app-title" content="Voxgaard"><meta name="mobile-web-app-capable" content="yes">' : ""}
<meta name="robots" content="max-image-preview:large">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(fs.readFileSync("site/icon.svg", "utf8"))}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Voxgaard">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${alt}">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": data })}</script>`;
}
function publish(version) {
  const worker = fs
    .readFileSync("site/sw.js", "utf8")
    .replace("__BUILD_ID__", version);
  fs.writeFileSync("docs/sw.js", worker);
  for (const file of [
    "manifest.webmanifest",
    "icon-192.png",
    "icon-512.png",
    "maskable-512.png",
    "apple-touch-icon.png",
  ])
    fs.copyFileSync("site/" + file, "docs/" + file);
  fs.copyFileSync("site/style.css", "docs/style.css");
  for (const [name, weight] of [
    ["cinzel", 700],
    ["barlow-condensed", 600],
  ]) {
    fs.copyFileSync(
      `node_modules/@fontsource/${name}/files/${name}-latin-${weight}-normal.woff2`,
      `docs/${name}.woff2`,
    );
  }
  fs.writeFileSync(
    "docs/fonts.txt",
    ["cinzel", "barlow"]
      .map((n) => fs.readFileSync("licenses/" + n + ".txt", "utf8"))
      .join("\n"),
  );
  const rope = fs
    .readFileSync("template.html", "utf8")
    .match(/<header>([\s\S]+?)<h1>/)[1];
  for (const key of ["about", "guide"]) {
    const page = pages[key],
      other = pages[key === "guide" ? "about" : "guide"];
    fs.mkdirSync("docs/" + page.path, { recursive: true });
    fs.writeFileSync(
      "docs/" + page.path + "index.html",
      `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${head(key)}
<link rel="stylesheet" href="/style.css"></head>
<body><header><nav aria-label="Main"><a href="/" class="brand">Voxgaard</a><a href="/${other.path}">${other.label}</a><a href="/" class="play">Play now</a></nav></header>
<main>
<div class="hero ${key}"><div class="title"><div aria-hidden="true">${rope}</div><p>${page.kicker}</p><h1>${page.heading}</h1></div></div>
<article>${fs.readFileSync("site/" + key + ".html", "utf8")}</article>
</main><footer><a class="play" href="/">Play Voxgaard</a><a href="/${other.path}">${other.label}</a></footer></body></html>`,
    );
  }
  fs.writeFileSync(
    "docs/robots.txt",
    "User-agent: *\nAllow: /\n\nSitemap: " + root + "sitemap.xml\n",
  );
  fs.writeFileSync(
    "docs/sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.values(pages)
  .map((p) => "<url><loc>" + root + p.path + "</loc></url>")
  .join("\n")}
</urlset>\n`,
  );
}
module.exports = { head, publish };
