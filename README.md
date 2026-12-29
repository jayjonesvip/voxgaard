# voxgaard
voxel viking game

[Play Voxgaard — The Legend of the Cut Rope](https://voxgaard.com/) · [About the Game](https://voxgaard.com/about/) · [How to Play](https://voxgaard.com/how-to-play/)

Open the link in a WebGL 2 browser. The game supports portrait touch controls and desktop play. Progress saves in the current browser. Use the Pause menu to transfer a backup from an offline copy.

**Desktop controls** — Move with WASD and aim with the mouse. Left-click to swing or hold to chain attacks. Hold right-click to shield. Use 7 for bread and 8 for tonic. Escape pauses and releases the cursor. Press E to interact, I for inventory and M for the map.

## Development

Run `npm ci` and `npm run build` with Node.js installed. Open `index.html` locally or run `npm test` with Chrome installed. See [the game guide](GAME.md) for controls, rendering details and benchmarks.

## Publishing

GitHub Pages serves `docs/` from `main`. A release build updates `docs/index.html` with all assets embedded. Edit the guide content and styles in `site/` and search metadata in `site.cjs`. The same build regenerates both guides, robots.txt and the sitemap. Keep the gameplay screenshots in `docs/` and commit the rebuilt files alongside source changes. Run `node site-test.cjs` to check navigation and metadata locally. Diagnostic builds leave the published page untouched.
