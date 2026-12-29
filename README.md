# voxgaard
voxel viking game

[Play Voxgaard — The Legend of the Cut Rope](https://jayjonesvip.github.io/voxgaard/)

Open the link in a WebGL 2 browser. The game supports portrait touch controls and desktop play. Progress saves in the current browser. Use the Pause menu to transfer a backup from an offline copy.

**Desktop controls** — Move with WASD and aim with the mouse. Left-click to swing or hold to chain attacks. Hold right-click to shield. Escape pauses and releases the cursor. Press E to interact, I for inventory and M for the map.

## Development

Run `npm ci` and `npm run build` with Node.js installed. Open `index.html` locally or run `npm test` with Chrome installed. See [the game guide](GAME.md) for controls, rendering details and benchmarks.

## Publishing

GitHub Pages serves `docs/` from `main`. A release build updates `docs/index.html` with all assets embedded. Commit the rebuilt page alongside source changes. Diagnostic builds leave the published page untouched.
