# Voxgaard · The Legend of the Cut Rope

[Play Voxgaard](https://voxgaard.com/) · [About the Game](https://voxgaard.com/about/) · [How to Play](https://voxgaard.com/how-to-play/)

Explore the island on a phone in portrait or on desktop in a WebGL 2 browser. Progress saves on this device. Download a backup from Pause to transfer your game.

Choose **Pause → Settings → Season** to switch between Summer and Winter on the same save. Automatic follows the device calendar at launch, with winter from December through February.

**Desktop controls** — Move with WASD and aim with the mouse. Left-click to swing or hold to chain attacks. Hold right-click to shield. Use 7 for bread and 8 for tonic. Escape pauses and releases the cursor. Press E to interact, I for inventory and M for the map.

Choose **Creator packs** on the title screen to play a compatible local JSON pack. Each ID gets separate progress. Keep your file to use it again. See the [player license](LICENSE.md) for terms.

## Website

GitHub Pages serves `docs/` on the main branch. The website builds independently using Node.js 22 or newer. No engine checkout, credentials, package installation or network access is required to build it.

| To change | Edit |
|---|---|
| Name, subtitle, colors, install description and social image descriptions | `site/brand.json` |
| Page titles, descriptions, headings, link text and social images | `site/pages.cjs` |
| Domain, canonical URLs, robots and sitemap host | `site/CNAME` |
| Title screen, navigation, logo, favicon and styling | `site/home.html`, `site/landing.css`, `site/rope.svg`, `site/icon.svg` |
| About and How to Play articles | `site/about.html` and `site/guide.html` |
| Shared article layout, colors, fonts and screenshots | `site/page.html`, `site/style.css` and local assets in `site/` |
| Installation icons, manifest settings and update behavior | `site/*.png`, `site/manifest.webmanifest`, `site/sw.js` |
| Structured data, social tags, sitemap generation and assembly | `site.cjs` |

### Preview and release

1. Edit the source files. Keep `{{name}}` and `{{subtitle}}` where you want the brand settings to flow through the copy.
2. Run `npm run build` to regenerate the Pages folder. Run `npm run preview` to also produce a clickable offline copy in `views/preview/index.html`. Installation is available on HTTPS or localhost.
3. For browser tests, install Chrome and run `npm ci` once, then `npm test`. The tests rebuild the website in isolation, change a temporary brand and domain, check SEO and navigation at three screen widths, start the game and exercise offline installation and updates.
4. Review the source and matching `docs/` changes together. Commit both for a website release. A site-only change should leave `game/` untouched.

### Update the game

The only engine input is `game/voxgaard.bundle.json`, a trusted compiled release artifact. Keep it in the repository so website edits and rollbacks can use the same game. Never load third-party creator packs through this build input. The site embeds the game once into the homepage for offline play. A user pack goes through the in-game importer.

After replacing the bundle with an approved release, rebuild and test here. Review the bundle, homepage and service worker together. Roll back by reverting the complete release. Preserve `docs/CNAME`, `docs/.nojekyll` and the licensing notices.
