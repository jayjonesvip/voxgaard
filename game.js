import {
  clockOffset,
  savedOffset,
  restoreCalendar,
  hourAt,
  dayAt,
  nextDawn,
  hourSeconds,
  dawnCount,
  daySeconds,
} from "./calendar.mjs";
import {
  emptyHome, homeBed, homePrompt, homeRemark, showHome, yard, jetty,
  homeX, homeZ, refreshProduction, stopProductionClock,
} from "./homestead";
import { cottageWork } from "./cottage-work";
import { cottage } from "./cottage";
import { gathering } from "./gather";
import {
  merchants,
  emptyCargo,
  cargo as materials,
  label as resourceName,
} from "./economy.mjs";
import {
  keeperId,
  keepsakes,
  keepsakeArt,
  giftNames,
  offeredGift,
  giftLine,
  freshGifts,
  refreshGifts,
  refreshSeconds,
  giftLimit,
} from "./gifts.mjs";
import {crookedHorn} from "./crooked-horn";
import {hall as buildPub} from "./horn-hall";
import {pubX,pubZ,atPub} from "./wilds.mjs";
import { journal, deedCount } from "./deeds";
import { icon } from "./icons";
import { shop, purse } from "./market";
import { conversation, departure } from "./portraits";
const goodbye = departure();
import { expression, mood } from "./expressions";
import { inEast, coveName, slope, eastRoad, buildCove } from "./cove";
import { passage } from "./skarvik";
import * as T from "three";
import { openAtlas } from "./atlas";
import {
  lowlands,
  towns,
  summit,
  halls,
  lamps,
  bench,
  leatherX,
  leatherZ,
  loom,
  chestX,
  crateSites,
  camps,
  street,
} from "./layout.mjs";
import {
  carve,
  deck,
  midZ,
  onBridge,
  nearFjord,
  buildBridge,
  fjordTop,
  isTrail,
  headland,
  waterfall,
} from "./fjord.js";
import { highPass } from "./peak";
import { damageFeedback } from "./damage";
import {
  items as treasures,
  tales,
  recipes,
  freshGear,
  receive,
  forgeTreasure,
} from "./treasures.mjs";
import { slotsRow, collection, miniature } from "./treasure-ui";
import { groundLoot } from "./loot";
import { createCrates, crateLoot, rollsAmbush } from "./crates";
import { wildlife } from "./wildlife";
import { vermin } from "./pests";
import { terrain, scatter } from "./terrain";
import { cloudBanks } from "./atmosphere";
import { relics, ashwick, readTrace, memoryTrust, recollect } from "./cut-rope";
import { routines } from "./warband";
import { longship } from "./landing";
import { inBarrows } from "./layout.mjs";
import { cemetery } from "./cemetery";
import { forestTrolls, woodWarning } from "./trolls";
import { forestFloor } from "./deepwood";
import { campsites } from "./camps";
import { trees, groundCover, skerries, crafts } from "./nature";
import {
  sheet,
  equipment,
  provisions,
  action,
  toggle,
  resumeButton,
} from "./menus";
import { environment, profiles } from "./world";
import { listening } from "./whispers/listen";
import { showBook, feather } from "./whispers/book";
import { createPacer, STEP_SECONDS, diagnostics } from "./pacing.mjs";
import { figureFinish } from "./character-surfaces";
import { finishes } from "./surfaces";
import { furnish, platform } from "./interiors";
import { vikingSteering } from "./steering";
import { captureBirch } from "./woodcutting";
import { village } from "./village";
import { villageLore, finial } from "./lore";
import { effects, trail } from "./effects";
import { soundscape } from "./audio";
import {
  actorFields,
  actorFlags,
  captureActor,
  layoutVersion,
  openStore,
} from "./saves.mjs";
import {
  xpFloor,
  rankAt,
  pickLevel,
  maxHealth as baseHealth,
  swordDamage as baseDamage,
  defenseXP,
} from "./progression.mjs";
const $ = (id) => document.getElementById(id),
  pi = Math.PI,
  { sin, cos, abs, floor, hypot, max, min } = Math,
  clamp = (v, a, b) => max(a, min(b, v));
let seed = 479,
  rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  pick = (a) => a[floor(rand() * a.length)];
const r = new T.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(70, 1, 0.06, 216);
document.body.prepend(r.domElement);
// Keep the static navigation available until WebGL starts. showTitle opens it
// again when save data and the menu controls are ready.
$("landing").hidden = true;
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFShadowMap;
r.autoClear = false;
const cube = new T.BoxGeometry(),
  mat = new T.MeshStandardMaterial(),
  dummy = new T.Object3D(),
  color = new T.Color();
const sharedFigure = mat.clone();
sharedFigure.userData.character = true;
function mesh(items, parent = scene, cast = true, material = mat, rig = null) {
  if (!rig && parent.userData.fauna) rig = { key: "animal", seed: parent.id };
  if (rig && material === mat) material = sharedFigure;
  const shape = cube.clone();
  finishes(items, shape, parent === scene);
  if (material.userData.character) figureFinish(shape, items, rig || undefined);
  let m = new T.InstancedMesh(shape, material, items.length);
  items.forEach(
    ([x, y, z, w, h, d, c, rz = 0, ry = 0, shade = 1, , rx = 0], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(rx, ry, rz, rx ? "YXZ" : "XYZ");
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, color.set(c).multiplyScalar(shade));
    },
  );
  // Tiny animated facial features are below a shadow texel at normal
  // play distances. Keep their full detail in the main camera only.
  const fine = material.userData.character && items.length > 0 &&
    items.every(b => max(b[3], b[4], b[5]) < 0.21);
  if (fine) m.layers.set(1);
  m.castShadow = cast && !fine;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
// Static scenery uses a single instance buffer per chunk. Put the small
// decoration last so secondary views can submit just the silhouette.
function scenery(batch, cast, material) {
  if (!cast) return mesh(batch, scene, false, material);
  const outline = [], trim = [];
  for (const b of batch) {
    const span = max(b[3], b[4], b[5]);
    const small = span < 0.48 && (b[10] ?? 0) >= 0 && b[6] !== 0xffa52d && b[6] !== 0xef5920;
    (small ? trim : outline).push(b);
  }
  const count = outline.length;
  const m = mesh(outline.concat(trim), scene, count > 0, material);
  if (trim.length) {
    m.onBeforeShadow = () => { m.count = count; };
    m.onAfterShadow = () => { m.count = m.userData.visibleCount ?? m.instanceMatrix.count; };
    m.userData.silhouette = count;
  }
  return m;
}
let blocks = [],
  box = (...a) => blocks.push(a),
  // Preserve small ironwork that frames a flame, even at long range.
  fixture = (...a) => {
    a[10] = -0.25;
    box(...a);
  },
  // Wind is a property of foliage, never a property of its color.
  plant = (x, y, z, w, h, d, c, rz = 0, ry = 0) =>
    box(x, y, z, w, h, d, c, rz, ry, 1, w >= 0.093 && h < 0.28 ? 2 : 1),
  flush = (cast = true, m = mat, detail = false) => {
    if (!detail && blocks.length < 2500) {
      scenery(blocks, cast, m);
      blocks = [];
      return;
    }
    let chunks = new Map();
    for (let b of blocks) {
      const span = detail ? 16 : 24;
      let id = floor(b[0] / span) + floor(b[2] / span) * 100;
      if (!chunks.has(id)) chunks.set(id, []);
      chunks.get(id).push(b);
    }
    for (let batch of chunks.values()) {
      const chunk = detail ? mesh(batch, scene, cast, m) : scenery(batch, cast, m);
      if (detail) {
        chunk.userData.detail = true;
        chunk.computeBoundingSphere();
      }
    }
    blocks = [];
  };
const dist = (x, z, a, b) => hypot(x - a, z - b);
// Paths wind between the farms, around the western ridge and down to the shore.
const northRoad = (x) => -14 + 0.55 * x + 2.8 * sin(x * 0.19),
  southRoad = (x) => 10 - 0.41 * x + 2.9 * sin(x * 0.2),
  westRoad = (z) => -65 + z * 0.04 + 3 * sin(z * 0.145);
function road(x, z) {
  return min(
    abs(x - 1.15 * sin(z * 0.25)) + max(0, z - 13, -56 - z),
    abs(z - northRoad(x)) + max(0, x, -70 - x),
    abs(z - southRoad(x)) + max(0, x, -67 - x),
    abs(x - westRoad(z)) + max(0, -54 - z, z - 39),
    abs(z - 2 * sin(x * 0.24)) + max(0, x + 62, -110 - x),
    abs(z + 14) + max(0, -x, x - 7),
  );
}
import {
  forgeX,
  forgeZ,
  southHomes,
  inYard,
  vikingGround,
  size,
  depth,
  x0,
  z0,
  extend,
  trailDistance,
  outcrops,
  wildName,
  westTrail,
  southTrail,
} from "./wilds.mjs";
const stride = size * depth,
  voxels = new Uint8Array(stride * 52),
  original = new Int8Array(stride),
  surface = new Int8Array(stride),
  idx = (x, z) => x - x0 + (z - z0) * size;
const land = (x, z) =>
  x < x0 || x >= x0 + size || z < z0 || z >= z0 + depth
    ? -8
    : surface[idx(x, z)] * 0.5;
// Keep the old island's seeded scatter sequence outside the fjord.
const oldLand = (x, z) =>
  x < x0 || x >= x0 + size || z < z0 || z >= z0 + depth
    ? -8
    : original[idx(x, z)] * 0.5;
const oldGround = (x, z) =>
  x >= 5 && x <= 12.6 && abs(z + 14) < 1
    ? 0
    : oldLand(Math.round(x), Math.round(z));
let sea;
const ground = (x, z) =>
  x > 145 && sea
    ? sea.land.ground(x, z)
    : jetty(x,z) ? 0
    : x >= 52 && x <= 58.4 && abs(z + 88) < 1.04
      ? 0
      : onBridge(x, z)
        ? deck(z)
        : x >= 5 && x <= 12.6 && abs(z + 14) < 1
          ? 0
          : land(Math.round(x), Math.round(z));
const hearths = [],
  coasts = [],
  fires = [];
function fire(x, y, z, kind) {
  fires.push({ x, y, z, kind });
}
for (let x = x0; x < x0 + size; x++)
  for (let z = z0; z < z0 + depth; z++) {
    const edge = min(
      6 + sin(z * 0.31) * 1.7 + max(0, z - 4) * 0.5 + max(0, -z - 32) * 0.6 - x,
      76 -
        hypot((x + 45) * 0.98, z + 4) +
        4 * sin(x * 0.22) +
        3 * cos(z * 0.24),
    );
    let flat = min(
      ...lowlands.map(([a, b]) => dist(x, z, a, b) - 14),
      road(x, z) - 3,
      hypot(x, z) - 9,
    );
    const base = floor(
      min(
        15,
        edge * 0.94,
        max(0, flat) * (0.52 + 0.21 * cos(x * 0.21) + 0.15 * sin(z * 0.22)),
      ),
    );
    let i = idx(x, z);
    original[i] = max(-8, base);
    let y = extend(x, z, slope(x, z, carve(x, z, original[i])), base);
    // Terrace the dry bank without disturbing the old scatter sequence.
    if(y>=0 && x>=-1 && x<=13 && z>=8 && z<=22)
      y=min(y,max(0,1-x,x-9,9-z,z-18));
    for (let k = 0; k <= y + 7; k++)
      voxels[k * stride + i] = k === y + 7 ? 1 : k < y + 4 ? 3 : 2;
    let k = 51;
    while (k >= 0 && !voxels[k * stride + i]) k--;
    surface[i] = k - 7;
    if (k === 6 || (k === -1 && nearFjord(x, z) && x % 3 === 0 && z % 3 === 0))
      coasts.push([x, z]);
  }
const grass = [0x82aa41, 0x83a838, 0x93b747, 0x749c3c, 0x94b341],
  path = [0xc89e63, 0xdbb477, 0xc89f69, 0xb88c55, 0xd3ab6e],
  wood = 0x563322,
  log = 0x804825;
const hallFloors = towns.flatMap(([x, z]) =>
  halls(x, z).map(([u, v]) => [x + u, z + v]),
);
hallFloors.push(...southHomes);
const topColors = new Uint32Array(stride);
const details = [],
  roadTiles = new Uint8Array(stride);
for (let x = x0 + 1; x < x0 + size - 1; x++)
  for (let z = z0 + 1; z < z0 + depth - 1; z++) {
    const y = land(x, z),
      prev = oldLand(x, z),
      fjord = nearFjord(x, z);
    if (y < -1.5 && prev < -1.5) continue;
    const p = prev >= -1.5 && road(x, z) < 1.35 + rand() * 0.85,
      s = y < 0;
    const tint =
        prev < 0
          ? s
            ? 0xdfc48d
            : grass[(x + 3 * z) & 3]
          : p
            ? pick(path)
            : pick(grass),
      lane =
        !s &&
        (((x < -108 || z >= 49) && trailDistance(x, z) < 1.52) ||
          (x >= -71 && x <= -54 && abs(z - 94) <= 1) ||
          (abs(x - forgeX) <= 4 && abs(z - forgeZ - 1) <= 2))
          ? 1
          : inEast(x, z)
            ? eastRoad(x, z)
            : z <= -105
              ? street(x, z)
              : fjord && (z <= -42 || abs(x) <= 3)
                ? isTrail(x, z)
                  ? 2
                  : 0
                : street(x, z);
    const paved = lane === null ? p : lane > 0;
    const variant = Math.abs((x * 7919 + z * 379 + x * z * 3) % 5);
    const top =
      lane === null || s
        ? tint
        : lane === 0
          ? z <= -105
            ? [0xeff4f3, 0xdce8ee, 0xf5f9fc, 0xe2edf2, 0xeaf2f7][variant]
            : grass[variant]
          : lane === 1
            ? [0xa17d52, 0xa77d4c, 0xb58d59, 0xac8452, 0xb98957][variant]
            : [0xe1b571, 0xe2b879, 0xdcb46f, 0xe2ba77, 0xe7bb77][variant];
    roadTiles[idx(x, z)] = !s && paved ? (lane ?? 2) : 0;
    topColors[idx(x, z)] = inEast(x, z)
      ? lane
        ? top
        : y > 14
          ? 0xe0eaf0
          : y > 10
            ? 0x707984
            : grass[variant % 4]
      : fjord
        ? fjordTop(x, z, y, top)
        : top;
    if (prev < 0) continue;
    const cut = blocks.length;
    for (let i = 0; i < (p || road(x, z) < 6 ? 3 : 1); i++) {
      let a = x + rand() - 0.5,
        b = z + rand() - 0.5,
        w = 0.045 + rand() * (p ? 0.135 : 0.19);
      if (p || rand() < 0.42)
        box(
          a,
          y + 0.005,
          b,
          w,
          0.02,
          w * 0.66,
          p ? pick([0xd7b17a, 0xa9855a, 0xc49f70]) : pick(grass),
        );
      else {
        let t = 0.07 + rand() * 0.24;
        plant(
          a,
          y + t / 2,
          b,
          0.055,
          t,
          0.055,
          pick([0xa8c83d, 0xbad34b, 0x588b2b]),
          rand() - 0.5,
        );
        if (rand() < 0.085)
          plant(
            a,
            y + t,
            b,
            0.105,
            0.09,
            0.105,
            pick([0xffbf13, 0xfffadc, 0xeb5329, 0x9676eb]),
          );
      }
    }
    // Consume the same random numbers, but keep weeds and turf off the road.
    if (
      !s &&
      (p ? scatter(x,z,39)<.21 : scatter(x, z, 39) < 0.28) &&
      (!fjord || y < 10) &&
      (lane === null || p === paved) &&
      !hallFloors.some(([a, b]) => abs(x - a) <= 3 && abs(z - b) <= 4.5)
    )
      details.push(...blocks.splice(cut));
    else blocks.length = cut;
  }
const terrainData = terrain({
  scene,
  mat,
  size,
  depth,
  x0,
  z0,
  idx,
  land,
  topColors,
  roadTiles,
});
blocks = [];
// Consume the original wave scatter sequence to preserve the generated forest and mountains.
for (let x = -161; x < 71; x += 2)
  for (let z = -115; z < 111; z += 2) {
    if (
      oldLand(x, z) >= 0 &&
      oldLand(x + 1, z + 1) >= 0 &&
      oldLand(x - 1, z - 1) >= 0
    )
      continue;
    rand();
    if (rand() < 0.34) rand();
  }
for (let i = 0; i < 54; i++) {
  let a = i * 0.116,
    X = -45 + sin(a) * 112,
    Z = cos(a) * 112,
    H = 15 + rand() * 29;
  for (let x = -14; x <= 14; x += 2)
    for (let z = -10; z <= 10; z += 2) {
      let h = H - hypot(x, z) * (1 + rand() * 0.75);
      if (h < 1) continue;
      // Keep the old random sequence for every summit. Only draw the
      // coarse relief, leaving a passage to the open sea in the east.
      const snow = h > H * 0.68 + rand() * 3;
      const stone = snow ? 0xc5d7df : pick([0x546c86, 0x415875, 0x62809a]);
      if ((x + 14) % 4 || (z + 10) % 4) continue;
      const u = X + x - max(0, -X - 85) * 0.9,
        v = Z + z + max(0, Z - 47) * 0.77 + (Z < -70 && X > -46 ? -55 : 0);
      if (u > 18 && v < -65 && v > -145) continue;
      const gap = T.MathUtils.smoothstep(abs(v + 7), 5, 52);
      const height = h * (u > 21 ? gap * 0.91 : 0.92) - 1;
      if (height < 0.32) continue;
      const top = height > 17 ? stone : height > 9 ? 0x486477 : 0x365467;
      box(u, height * 0.5 - 2, v, 4, height + 4, 4, top);
    }
}
skerries(box);
flush(false);
for (let i = 0; i < 65; i++) {
  let x = rand() * 180 - 90,
    z = rand() * 180 - 90,
    y = 16 + rand() * 20;
  for (let j = 0; j < 6; j++)
    box(
      x + rand() * 16,
      y + rand() * 2,
      z + rand() * 4,
      4 + rand() * 12,
      1 + rand() * 2,
      3 + rand() * 4,
      0xfffdf2,
    );
}
box(-4, 32, -57, 10, 1.5, 5, 0xfffdf2);
box(0, 33, -57, 9, 2, 4, 0xfffdf2);
const clouds = cloudBanks(blocks, mesh, scene);
blocks = [];
// Local obstacle lookup keeps movement cost independent of forest size.
let obstacles = new Map();
// Index every obstacle out to the largest livestock turning radius.
hallFloors.push([homeX,homeZ]);
const sectorMargin = 1.4;
const sector = (x, z) => floor(x / 5) + floor(z / 5) * 128;
let brokenCrates = 0, repairedCrates = 0;
function solid(x, z, w, d, crateBit = 0) {
  const rect = [x, z, w / 2, d / 2, crateBit];
  for (
    let u = floor((x - w / 2 - sectorMargin) / 5);
    u <= floor((x + w / 2 + sectorMargin) / 5);
    u++
  )
    for (
      let v = floor((z - d / 2 - sectorMargin) / 5);
      v <= floor((z + d / 2 + sectorMargin) / 5);
      v++
    ) {
      let i = u + 128 * v;
      if (!obstacles.has(i)) obstacles.set(i, []);
      obstacles.get(i).push(rect);
    }
}
const { tree: pine, grove } = trees({ ground, solid, box, rand, hallFloors });
for (let i = 0; i < 1420; i++) {
  let x = rand() * 149 - 123,
    z = rand() * 158 - 83;
  if (
    oldGround(x, z) < 0 ||
    road(x, z) < 3.75 ||
    lowlands.some(([a, b]) => dist(x, z, a, b) < 14) ||
    hypot(x, z) < 10 ||
    (x > 0 && z < 0 && z > -28)
  )
    continue;
  if (z > 12 && x < -18 && rand() < 0.46) {
    const h = 4 + 3 * rand();
    pine(x, z, h, true);
  } else {
    const h = 4.6 + rand() * 6;
    if (nearFjord(x, z) && z < -40) {
      for (let j = 0; j < 7; j++) rand();
    } else pine(x, z, h);
  }
}
for (let [x, z, h] of [
  [-12, -5, 8],
  [-12, -11, 11],
  [-10.6, -24, 8],
  [5, -22, 6],
  [-7, -27, 11],
  [-4, -28, 6],
  [-8, 3.5, 9],
  [8.05, 6.9, 7],
])
  pine(x, z, h);
const beforeWilds = seed;
const birch=[];
outcrops({ pine: captureBirch(pine,blocks,birch), ground, solid, box, scatter });
seed = beforeWilds;
flush();
// Register the aisle beside each pair of beds, never the outside wall.
const beds = [];
function bedPair(x, z, offset, width, depth) {
  beds.push({ x, z, edge: offset - width / 2, half: depth / 2 });
}
function hall(x, z) {
  bedPair(x, z + platform.z, platform.x, platform.w, platform.d);
  const snowy = z < -100;
  hearths.push([x, z]);
  let y = ground(x, z),
    b = (a, h, l, w, t, d, c, rot = 0) =>
      box(x + a, y + h, z + l, w, t, d, c, rot);
  for (let s of [-1, 1]) {
    solid(x + s * 2.6, z, 0.32, 8);
    solid(x + s * 1.8, z + 4, 1.85, 0.32);
    for (let i = 0; i < 20; i++)
      b(
        2.6 * s,
        1.3,
        -3.8 + i * 0.4,
        0.24,
        2.7,
        0.398,
        pick([log, 0x64361e, 0x93532d]),
      );
    for (let k = 0; k < 14; k++) {
      let u = s * (3.25 - k * 0.24),
        v = 2.48 + k * 0.19;
      for (let j = 0; j < 12; j++)
        b(
          u,
          v,
          j * 0.8 - 4.4,
          0.39,
          0.41,
          0.81,
          snowy
            ? pick([0xf8f9ee, 0xdeeaf3, 0xcddeeb, 0xe4f2fa])
            : pick([0xc28536, 0xb17331, 0x99602a, 0xd09442]),
        );
      b(u, v, 4.87, 0.36, 0.42, 0.28, wood);
      b(u, v + 0.08, 5.03, 0.24, 0.24, 0.065, log);
    }
    for (let k = 0; k < 6; k++)
      b(
        s * (1.03 + k * 0.28),
        1,
        4,
        0.275,
        2,
        0.25,
        pick([log, wood, 0x985b33]),
      );
    for (let a of [0.94, 2.6]) b(a * s, 1.23, 4.2, 0.27, 2.9, 0.36, wood);
    b(0, 3.55, 4.42, 0.25, 6.45, 0.27, wood, s * 0.81);
    b(s * 2.21, 5.67, 4.42, 0.42, 0.35, 0.36, wood);
    b(s * 2.37, 5.89, 4.42, 0.25, 0.48, 0.33, wood);
    solid(x + s * platform.x, z + platform.z, platform.w, platform.d);
    b(1.62 * s, 1.53, 4.22, 0.52, 0.76, 0.14, 0xffa52d);
    b(1.62 * s, 1.54, 4.33, 0.07, 0.78, 0.1, wood);
    b(1.62 * s, 1.54, 4.33, 0.55, 0.07, 0.1, wood);
  }
  solid(x, z - 4, 5.3, 0.3);
  solid(x, z, 0.94, 2.56); // Route foot traffic around the hearth.
  b(0, 1, -4, 5.3, 2.6, 0.3, wood);
  for (const end of [-4, 4])
    for (let k = 0; k < 10; k++)
      b(
        0,
        2.27 + k * 0.27,
        end,
        5.6 - k * 0.54,
        0.267,
        0.32,
        k % 2 ? log : 0x683b21,
      );
  b(0, 2.25, 4.32, 5.9, 0.26, 0.29, wood);
  b(0, 3.5, 4.33, 0.28, 2.6, 0.26, wood);
  b(0, 5.18, 0, 0.45, 0.26, 10, wood);
  // The hearth lights the timber floor on both sides of the fire pit.
  for (let k = 0; k < 20; k++)
    b(
      0,
      0.008,
      k * 0.4 - 3.8,
      5.16,
      0.045,
      0.395,
      [0x855139, 0x744228, 0x7c492f, 0x925737][k % 4],
    );
  fire(x, y + 0.42, z, "hearth");
  for (let k = -3; k <= 3; k++) {
    b(0, 0.12, k * 0.38, 1, 0.2, 0.36, 0x55504b);
    b(0, 0.28, k * 0.38, 0.68, 0.14, 0.36, 0x302127);
    b(0, 0.36, k * 0.38, 0.57, 0.063, 0.31, 0xef5920);
    b(0, 0.425, k * 0.38, 0.68, 0.105, 0.12, 0x46261e, (rand() - 0.5) * 0.21);
  }
  // Keep indoor fittings together for distance culling. None consume the
  // island's random stream or add another shadow pass or point light.
  const fittings = [];
  furnish(
    (u, h, v, ...part) => fittings.push([x + u, y + h, z + v, ...part]),
    hearths.length - 1,
  );
  const room = mesh(fittings, scene, false);
  room.userData.detail = true;
  room.computeBoundingSphere();
}
function banner(x, z, id) {
  const [cloth, trim] = finial(box, x, z, id);
  box(x, 2, z, 0.16, 4, 0.16, wood);
  box(x + 0.58, 3.68, z, 1.59, 0.13, 0.15, wood);
  const first = blocks.length;
  for (let i = 0; i < 11; i++)
    box(
      x + 0.21 + i * 0.1,
      2.65 + abs(5 - i) * 0.035,
      z,
      0.102,
      2 - abs(5 - i) * 0.07,
      0.09,
      i == 0 || i == 10 ? trim : cloth,
    );
  // Interlocking lozenges travel with the fabric. The finial stays rigid.
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const y = 2.759 + s * 0.215;
      box(
        x + 0.71 + 0.152 * k,
        y + 0.154,
        z + 0.056,
        0.055,
        0.48,
        0.034,
        0xffc668,
        k * 0.785,
      );
      box(
        x + 0.71 + 0.152 * k,
        y - 0.154,
        z + 0.056,
        0.055,
        0.48,
        0.034,
        0xffc668,
        -k * 0.785,
      );
    }
    box(
      x + 0.71,
      2.759 + s * 0.185,
      z + 0.063,
      0.117,
      0.117,
      0.04,
      0xffe5a2,
      0.785,
    );
    box(
      x + 0.71 + s * 0.342,
      2.759,
      z + 0.06,
      0.096,
      0.096,
      0.04,
      0xffc668,
      0.785,
    );
    box(x + 0.71 + s * 0.447, 2.75, z + 0.052, 0.026, 1.6, 0.023, 0xffc668);
  }
  for (let i = first; i < blocks.length; i++)
    blocks[i][10] = 5 + (3.65 + ground(x, z)) * 0.01;
}
let barley;
// Props use local heights. Lift the complete yard to the village floor.
for (const [townId, [a, b]] of towns.entries()) {
  const saveSeed = seed;
  for (const [dx, dz] of halls(a, b)) hall(a + dx, b + dz);
  const startYard = blocks.length;
  banner(a - 4.72, b + 1.55, townId);
  solid(a - 4.72, b + 1.55, 0.16, 0.16);
  solid(a + chestX, b, 1.07, 0.86);
  solid(a + bench[0], b + bench[1], 1.8, 0.79);
  if (townId === 1) {
    solid(leatherX, leatherZ, 1.84, 0.86);
    solid(leatherX + 1.65, leatherZ + 0.93, 1.5, 0.24);
  }
  solid(a + loom[0], b + loom[1], 0.16, 1.55);
  // Short field fence alongside the road, open at both ends.
  for (let j = 0; j < 5; j++) {
    const x = a - 2.94,
      z = b + 8.85 + j * 0.82;
    box(x, 0.49, z, 0.17, 1.1, 0.18, wood);
    if (j < 4)
      for (let y of [0.32, 0.79]) box(x, y, z + 0.41, 0.13, 0.12, 0.85, log);
  }
  solid(a - 2.94, b + 10.49, 0.2, 3.46);
  const cropStart = blocks.length;
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 12; k++) {
      let h = 0.5 + rand() * 0.47,
        x = a - 5.43 + j * 0.48,
        z = b + 8.95 + k * 0.27;
      plant(x, h / 2, z, 0.06, h, 0.07, 0xd29c35);
      plant(x, h, z, 0.14, 0.27, 0.11, 0xf9c451);
    }
  if (townId === 2) barley = mesh(blocks.splice(cropStart));
  if (b === summit[1]) {
    const y = ground(a, b);
    for (let i = startYard; i < blocks.length; i++) blocks[i][1] += y;
    seed = saveSeed;
  }
}
// The southern homes share the normal interiors, beds and collision rules.
const beforeHomes = seed;
for (const [x, z] of southHomes) hall(x, z);
seed = beforeHomes;
for (const [x, z] of [
  [-67, 95.9],
  [-54, 96.7],
]) {
  const y = ground(x, z);
  box(x, y + 0.39, z, 1.68, 0.78, 0.65, wood);
  box(x, y + 0.83, z, 1.8, 0.13, 0.7, log);
  solid(x, z, 1.7, 0.68);
  if (x === -67) continue; // Mayvox's worktop is furnished in village-work.js.
  for (let r = 0; r < 2; r++)
    for (let i = -2; i <= 2; i++)
      box(
        x + i * 0.28,
        y + 0.98 + r * 0.17,
        z,
        0.26,
        0.16,
        0.49,
        0x71442c,
      );
}
flush();
for (let i = 0; i < 90; i++) {
  let z = -rand() * 9 - 1.5,
    x = rand() < 0.6 ? 2.35 + rand() * 2 : -2.15 - rand() * 0.6,
    h = 0.19 + rand() * 0.21;
  if (ground(x, z) !== 0) continue;
  const cut = blocks.length;
  plant(x, h / 2, z, 0.045, h, 0.045, 0x507827);
  plant(
    x,
    h,
    z,
    0.135,
    0.13,
    0.133,
    pick([0xffbb1c, 0xf14618, 0xfff4af, 0xffd345]),
  );
  if (roadTiles[idx(Math.round(x), Math.round(z))] || !can(x, z, 0.38))
    blocks.length = cut;
}
flush(false);
const emitShip = box;
function ship(x, z, box = emitShip) {
  for (let i = -10; i <= 10; i++) {
    let h = abs(i) > 7 ? (abs(i) - 7) * 0.45 : 0,
      w = 2.5 - 0.015 * i * i;
    box(x + i * 0.54, h - 0.9, z, 0.56, 1.24, w, wood);
    box(x + i * 0.54, h - 0.26, z, 0.57, 0.17, w + 0.14, log);
    if (i % 2 === 0 && abs(i) < 8) {
      box(
        x + i * 0.54,
        -0.58,
        z + w / 2,
        0.68,
        0.7,
        0.16,
        i % 4 ? 0x952b23 : 0xd2933e,
      );
      box(x + i * 0.54, -0.58, z + w / 2 + 0.1, 0.2, 0.2, 0.12, 0x383531);
    }
  }
  box(x, 3.5, z, 0.25, 9, 0.26, wood);
  box(x, 6.9, z, 8, 0.18, 0.16, wood);
  for (let i = -4; i <= 4; i++)
    for (let k = 0; k < 10; k++)
      box(
        x + i * 0.8,
        6.55 - k * 0.53,
        z + sin(k * 0.315) * 0.83,
        0.802,
        0.56,
        0.26,
        i % 2 ? 0xffe6b9 : 0xb72924,
        0,
        0,
        1,
        6,
      );
  box(x + 0.72, 7.8, z, 1.5, 0.52, 0.14, 0xc7392b, 0, 0, 1, 5.083);
}
// Fishing pier, west ridge stone circle, and cairns along the high roads.
for (let i = 0; i < 16; i++) {
  const x = 5.2 + 0.48 * i;
  box(x, 0.02, -14, 0.46, 0.2, 2.3, pick([0x94603a, 0x835637, 0xb87945]));
  if (i % 5 === 0)
    for (let s of [-1, 1])
      box(x, -0.56, -14 + s * 1.12, 0.24, 2.52, 0.24, wood);
}
for (let [x, z] of [
  [-103, 0],
  [-34, 23],
  [-35, -34],
  [0, -47],
  [-66, 6],
]) {
  for (let i = 0; i < 9; i++) {
    let angle = i * 0.698,
      a = x + cos(angle) * 5,
      b = z + sin(angle) * 5;
    if (road(a, b) < 2.6 || oldGround(a, b) < 0) continue;
    let h = 1.3 + rand() * 2.5,
      y = ground(a, b);
    if (nearFjord(a, b) && (y < 0 || abs(a) < 3.5)) continue;
    solid(a, b, 1, 0.9);
    box(a, y + h / 2, b, 1, h, 0.9, 0x606471);
    box(a, y + h, b, 0.87, 0.43, 0.78, 0x777b7a);
    box(a, y + h + 0.25, b, 0.92, 0.13, 0.8, 0x899540);
    box(a, y + h * 0.72, b + 0.46, 0.08, 0.73, 0.045, 0xd4ac76);
    for (let s of [-1, 1])
      box(
        a + 0.12 * s,
        y + h * 0.76,
        b + 0.46,
        0.075,
        0.4,
        0.045,
        0xd4ac76,
        s * 0.73,
      );
  }
}
const rack = [];
crafts(box, ground, towns, (x, z, y, parts) =>
  rack.push({ x, z, y, bit: 1 << rack.length, parts }),
);
const fishMesh = mesh(rack.flatMap((f) => f.parts));
const hung = fishMesh.instanceMatrix.array.slice();
const empty = new T.Matrix4().makeScale(0, 0, 0);
fishMesh.computeBoundingSphere();
let takenFish = 0;
function setFish(mask) {
  takenFish = mask;
  const data = fishMesh.instanceMatrix;
  data.array.set(hung);
  let i = 0;
  for (const f of rack)
    for (const part of f.parts) {
      if (mask & f.bit) fishMesh.setMatrixAt(i, empty);
      i++;
    }
  data.needsUpdate = true;
  fishMesh.visible = mask !== 63;
}
function aimFish() {
  if (abs(player.x - rack[0].x) > 2.45 || abs(player.z - rack[2].z) > 3.6)
    return null;
  const dx = sin(yaw);
  if (abs(dx) < 0.15) return null;
  const d = (rack[0].x - player.x) / dx;
  if (d < 0.2 || d > 2.45) return null;
  const z = player.z - d * cos(yaw),
    y = eye + d * Math.tan(pitch);
  return (
    rack.find(
      (f) =>
        !(takenFish & f.bit) &&
        abs(f.z - z) < 0.16 &&
        abs(f.y - y) < 0.32 &&
        clear(f),
    ) ?? null
  );
}
ship(11.5, -26);
ship(24, 8);
flush();
buildBridge({ box, solid, fire, fixture });
flush();
const terrainSeed = seed;
headland({ box, plant, solid, land, pine });
highPass({ box, solid, ground, pine, fire, fixture });
flush();
const coveFires = [];
buildCove({
  bedPair,
  box,
  solid,
  ground,
  pine,
  fire: (x, y, z, kind) => coveFires.push({ x, y, z, kind }),
});
seed = terrainSeed;
flush();
campsites({ solid, box, ground, fires });
flush();
// Give Ashwick its own bounds. Batch each tiny portrait with nearby details.
const reliefs = [];
const traces = relics({
  mesh,
  halls,
  box,
  detail: (...part) => reliefs.push(part),
  solid,
  ground,
  towns,
  clear,
});
flush();
const updateFalls = waterfall({ box, scene });
flush(false);
import { figure, joints, elderFigure } from "./models.mjs";
import { elders, elderTrust, counsel } from "./elders.mjs";
import {
  swordRig,
  cutStart,
  contactTime,
  chainTime,
  attackDuration,
} from "./swordplay";
// Permanent villager IDs, including Voxyra and Voxvala.
import { acquaintances } from "./people";
const people = acquaintances(() => {
  dirty = true;
});
const villageWomen = new Set([0, 2, 4, 6, 8, 11, 13, 14, 16]);
const stories = [
  [
    "Astravox",
    "Weaver",
    "I wove the blue bed cover in the north hall. The sheep give us wool, but for the shift under my dress I grow flax. We pull it, soak the stalks and separate the fibres before we can even spin.",
  ],
  [
    "Leifvox",
    "Fisher",
    "The raiders came past my nets. I set them for herring. We salt the catch in brine or dry it for the cold months. When the sea keeps us ashore, those stores feed the whole farm.",
  ],
  [
    "Voxyrsa",
    "Farmer",
    "I hid the cattle behind the hall. A living cow gives us milk for butter and cheese. Slaughter her and we have meat today, but what will we eat next spring?",
  ],
  [
    "Voxgrim",
    "Builder",
    "See those posts beside the hearth? They carry the roof. We scorch the ends to slow the rot in the earth. The smoke finds its way out through a hole above the fire, though plenty stays in our eyes.",
  ],
  [
    "Sigvox",
    "Trader",
    "I took grain to market and brought back glass beads. Some traders swap goods directly. Others weigh silver on little scales, even pieces cut from a bracelet. The weight matters more than the shape.",
  ],
  [
    "Voxnar",
    "Herdsman",
    "My youngest minds the geese and gathers firewood. We all help at harvest. I carved him a tiny ship for the evenings. Now he wants a real one, even after seeing those sails in the bay.",
  ],
  [
    "Voxinga",
    "Farmer",
    "We cut barley when the ears turn gold. Grain from this field goes into bread and porridge. Help us keep the raiders away from our winter stores.",
  ],
  [
    "Voxjar",
    "Blacksmith",
    "Bring me iron and a loaf of bread. I’ll put a new edge on that sword.",
  ],
  [
    "Runvox",
    "Shepherd",
    "I bring the flock up here when the snow melts. The ewes know the way across the bridge better than I do. Watch your footing near the hay. Snakes hide in the straw.",
  ],
  [
    "Ivarvox",
    "Carpenter",
    "See the antlers above our beds? I carved those last winter. By day we sit on those planks to mend our tools. At night we spread out the fleeces and sleep there.",
  ],
  ...elders,
  [
    "Mayvox",
    "Baker",
    "If the smith’s banked his fire, come back at dawn. I’ll have the first loaves out when he lifts his hammer at dawn.",
  ],
  [
    "Oddvox",
    "Woodworker",
    "I built both halls facing south. Even in winter the sun gets in through the open doors. The morning sun warms the benches by the fire.",
  ],
  [
    "Freyvox",
    "Leatherworker",
    "Iron holds the edge. Good hide keeps it off your ribs.",
  ],
];
const role = (id) =>
  id === 2 ? "Cattle farmer" : id === 6 ? "Barley farmer" : stories[id][1];
const villager = (id) => people.label(stories[id][0], role(id));
function tagVillager(tag, id) {
  const name = stories[id][0];
  tag.textContent =
    "◆ " +
    (!people.has(name)
      ? role(id)
      : (id >= 10 && id < 14 ? "Elder " : "") +
        name +
        ([7, 16].includes(id) ? " · " + role(id) : ""));
  if (merchants[id])
    tag.insertAdjacentHTML(
      "beforeend",
      '<span class="tradeMark" role="img" hidden>' + miniature("hacksilver") + "</span>",
    );
}
let gifts = freshGifts(),
  activeGrace = 0;
let charms = freshGear(),
  quietSeconds = 0,
  healSeconds = 0;
const owns = (id) => charms.owned.includes(id);
const maxHealth = (lv) => baseHealth(lv) + 5 * charms.stones;
const tonicHealth = () => (owns("horn") ? 75 : 55);
function swordDamage(lv, tier) {
  const bonus =
    (charms.edge > elapsedDay ? 0.15 : 0) +
    (charms.necklace === "fang" ? 0.1 : 0) +
    (charms.ring === "rage" && hp < maxHealth(level) * 0.3 ? 0.2 : 0);
  return Math.round(baseDamage(lv, tier) * (1 + bonus));
}
function takeDamage(amount) {
  const prior = hp;
  quietSeconds = healSeconds = 0;
  hp = max(0, hp - Math.round(amount * (1 - armorPercent() / 100)));
  if (
    !hp &&
    charms.necklace === "knot" &&
    charms.rescue !== dawnCount(elapsedDay)
  ) {
    hp = 1;
    charms.rescue = dawnCount(elapsedDay);
    sound(392, 784, 0.64, 0.12);
    note("The Severed Knot held · 1 health");
  }
  if (hp < prior) deeds.stats.hurt();
}
function mend(dt) {
  if (
    charms.necklace !== "deep" ||
    !started ||
    !hp ||
    hp >= maxHealth(level) ||
    sea.state.ride ||
    cool > 0 ||
    guard ||
    (sea.state.island
      ? sea.actors.some(
          (a) =>
            a.active &&
            a.hp > 0 &&
            a.id >= 2 &&
            (a.wind > 0 || dist(a.x, a.z, player.x, player.z) < 10),
        )
      : trolls.actor.awake ||
        patrol.some(
          (a) =>
            a.life > 0 && a.awake && dist(a.x, a.z, player.x, player.z) < 18,
        ))
  ) {
    quietSeconds = healSeconds = 0;
    return;
  }
  quietSeconds += dt;
  if (quietSeconds > 8 && (healSeconds += dt) >= 3) {
    healSeconds -= 3;
    hp++;
    hud();
  }
}
let band;
let actors = [],
  player = { x: 0, z: 0 },
  yaw = 0,
  pitch = -0.085,
  eye = 1.65,
  level = 1,
  xp = 0,
  xpCredit = 0,
  fish = 0,
  fishTarget = null,
  hp = maxHealth(level),
  energy = 100,
  trust = 0,
  iron = 0,
  cargo = emptyCargo(),
  resourceTarget = null,
  blade = 1,
  shieldTier = 1,
  shieldPoints = shieldCapacity[1],
  armor = 0,
  mailRings = false,
  bread = 2,
  tonic = 1,
  kills = 0,
  started = false,
  paused = false,
  guard = false,
  hitPending = false,
  impact = 0,
  parried = 0,
  raise = 0,
  nextSpawn = 0,
  ready = 0,
  cool = 0,
  t = 0,
  bob = 0,
  runBlend = 0,
  near = null,
  carving = null,
  nextPatrolCheck = 0,
  dirty = false;
function spawn(x, z, size, id, rank = null, slot = null, guest = -1) {
  // Recycle the hunters and their scene materials and trails.
  if (slot) {
    band?.stow(slot);
    if (slot.kit) for (const m of Object.values(slot.kit)) m.removeFromParent();
    for (const part of Object.values(slot.parts)) {
      part.removeFromParent();
      part.geometry.dispose();
      part.dispose();
    }
    slot.group.removeFromParent();
    slot.tag.remove();
    slot.trace(null, false, null, null, 1);
  }
  let friend = !rank,
    group = new T.Group(),
    parts = {},
    data =
      id >= 10 && id < 14
        ? elderFigure(id)
        : figure(
            friend,
            friend
              ? pick([0x713d22, 0xd39748])
              : guest>=0?[0xb64b18,0x352525,0xd8a449,0x927361][guest]:pick([0xb64b18, 0xd55c17, 0xc8601b]),
            friend
              ? [
                  0x227877,
                  0x335387,
                  0x9d6741,
                  0x537d59,
                  0x9d4862,
                  0x646593,
                  0xc88122,
                  0x406978,
                  0x206a80,
                  0x9c3945,
                  null,
                  null,
                  null,
                  null,
                  0x3c8486,
                  0x964729,
                  0x893c4b,
                ][id]
              : rank.coat,
            rank,
            id,
          );
  scene.add(group);
  group.scale.setScalar(size * 0.1);
  const skin = slot?.skin ?? mat.clone();
  skin.userData.character = true;
  skin.opacity = 1;
  skin.transparent = false;
  skin.depthWrite = true;
  skin.needsUpdate = true;
  for (let key in data) {
    const parent = key === "axe" ? "arm" : key === "shield" ? "off" : null;
    const [cx, cy, cz] = joints[key];
    const m = (parts[key] = mesh(
      data[key].map(([a, b, c, ...v]) => [a - cx, b - cy, c - cz, ...v]),
      parent ? parts[parent] : group,
      true,
      skin,
      { key, data, seed: friend ? id : Math.round(x * 13 + z) },
    ));
    m.position.set(cx, cy, cz);
    if (parent) m.position.sub(parts[parent].position);
  }
  const faceRig = expression(parts.body, data.body, friend ? id : x * 3 + z);
  group.rotation.order = "YXZ";
  let tag = document.createElement("div");
  tag.className = "tag" + (friend ? "" : " enemy");
  if (friend) tagVillager(tag, id);
  else {
    tag.dataset.level = rank.level;
    tag.innerHTML = `<div></div><span><b>LV ${rank.level}</b>${rank.name}</span><em></em>`;
  }
  tag.hidden = true;
  $("labels").append(tag);
  let life = friend ? 42 : rank.hp;
  const state = {
    faceRig,
    brows: faceRig.brows,
    furrowed: false,
    personalTrust: friend ? 100 : undefined,
    boarding: false,
    returnAt: 0,
    withdraw: false,
    raiding: false,
    siege: false,
    brace: 0,
    facing: 0,
    marching: false,
    navigation: null,
    x,
    z,
    homeX: x,
    homeZ: z,
    size,
    id,
    friend,
    elder: id >= 10 && id < 14,
    allowed: friend ? null : vikingGround,
    rank,
    followUp: false,
    group,
    parts,
    tag,
    life,
    full: life,
    wait: 0.85,
    wind: 0,
    trace: friend ? null : (slot?.trace ?? trail(scene, 0xffc277)),
    recovery: 0,
    fall: 0,
    skin,
    attackYaw: 0,
    stagger: 0,
    side: guest>=0?1:rand() > 0.5 ? 1 : -1,
    hit: 0,
    awake: false,
    y: ground(x, z),
    step: 0,
  };
  if (slot) {
    Object.assign(slot, state);
    band?.recruit(slot);
  } else if(guest>=0)return state;
  else actors.push(state);
}
function hunter(x, z, size, level) {
  spawn(x, z, size, -1, rankAt(level));
}
// The harbor is peaceful. The first sentries watch the three roads out.
hunter(0.2, -34, 0.86, 1);
hunter(-22, northRoad(-22), 0.76, 1);
hunter(-24, southRoad(-24), 0.93, 1);
spawn(loom[0] + 0.85, -12 + loom[1], 0.84, 0);
spawn(11.78, -14, 0.82, 1);
for (let i of [1, 2]) {
  const [x, z] = towns[i],
    trail = i === 1 ? southRoad : northRoad;
  spawn(x - 4, z + (i === 1 ? 10.4 : 0.5), 0.84, i * 2);
  spawn(x + 4, z + (i === 1 ? 6.1 : 8.2), 0.81, i * 2 + 1);
  hunter(-48, trail(-48), 0.77, 1);
  hunter(x, z, 0.89, 1);
  let corner = i === 1 ? 17 : -26;
  hunter(westRoad(corner), corner, 0.99, i === 1 ? 1 : 2);
}
spawn(-4.35, -1.6, 0.79, 6);
spawn(forgeX, forgeZ + 1, 0.85, 7);
const crates = createCrates({ ground, solid, mesh, clear, actors });
blocks = details;
// Cluster meadow growth, gravel and fieldstone beyond the hard-packed road.
for (let i = 0; i < 8000; i++) {
  const x = rand() * 142 - 123,
    z = rand() * 153 - 80,
    y = ground(x, z);
  if (
    oldGround(x, z) < 0 ||
    road(x, z) < 1.85 ||
    !((x - 5) * (x - 12.7) > 0 || abs(z + 14) > 1) ||
    hearths.some(([a, b]) => abs(x - a) < 3 && abs(z - b) < 4)
  )
    continue;
  const cut = blocks.length;
  if (rand() < 0.24) {
    const w = 0.075 + rand() * 0.26;
    box(
      x,
      y + w * 0.19,
      z,
      w,
      w * 0.42,
      w * 0.78,
      pick([0x877864, 0x9d957e, 0xb8a48a, 0x64665c]),
      rand() * 0.28,
      rand() * pi,
    );
  } else
    for (let s of [-1, 0, 1]) {
      const h = 0.15 + rand() * 0.28;
      plant(
        x + s * 0.064,
        y + h * 0.44,
        z + rand() * 0.15,
        0.038,
        h,
        0.076,
        pick([0x839f32, 0xa7b643, 0x497e35, 0x77962e]),
        -s * 0.47,
        rand() * 0.6,
      );
    }
  if (
    y < 0 ||
    scatter(i, 0, 82) > 0.46 ||
    (nearFjord(x, z) && z < -40) ||
    roadTiles[idx(Math.round(x), Math.round(z))]
  )
    blocks.length = cut;
}
groundCover({
  box,
  land,
  can,
  idx,
  styles: terrainData.styles,
  grove,
  hallFloors,
  towns,
  x0,
  z0,
  size,
  depth,
});
forestFloor(box, grove, land, can);
// Blue-black flight feathers below the ravens’ perch.
for (const [x, z, angle] of [[-3.2,-9.42,.6],[-2.5,-8.9,-.4],[-3.45,-8.3,1.1]]) {
  const y = ground(x,z);
  box(x,y+.027,z,.14,.026,.36,0x172432,0,angle);
  box(x,y+.043,z,.026,.014,.49,0x486077,0,angle);
}
// Keep grass and stones clear of the playing board and the fire ring.
blocks = blocks.filter(
  ([x, , z]) =>
    !atPub(x,z) && !yard(x,z) && !camps.some(([cx, cz]) => abs(cx - x) < 1.75 && abs(cz + 0.57 - z) < 1.77),
);
blocks.push(...reliefs);
reliefs.length = 0;
flush(false, mat, true);
// Lash the pennants to the first lantern pair. Keep the cartway clear.
// The embroidery shares the cloth's suspension height and wind deformation.
function villageTrim(x, z) {
  const span = lamps[1][0], row = z + lamps[1][1] + 0.29;
  const colors = z === summit[1] ? [0x344572, 0xe2b873] :
    x === 0 ? [0xa93230, 0x176267] :
    z > 0 ? [0x28604b, 0xc28335] : [0x285878, 0x902e36];
  const height = u => 3.93 + 0.082 * u * u;
  for (const side of [-1, 1]) {
    const a = x + side * span;
    box(a, 2.36, row, 0.15, 4.72, 0.15, wood);
    for (const h of [0.22, 1.51, 4.38, 4.71])
      box(a, h, row, 0.21, 0.103, 0.21, h > 4 ? 0xbf8441 : 0x583427);
    box(a, 4.86, row, 0.14, 0.22, 0.14, 0x975d33, pi / 4);
    for (const v of [10.2, 2.1, -6.5, -10.24]) {
      const b = z + v + 0.37 * side;
      for (let k = -3; k <= 3; k++) {
        const dx = a + 0.16 * cos(k * 2 + v);
        const dz = b + 0.157 * k;
        const h = 0.27 + 0.114 * sin(7.8 * k + v + side);
        plant(dx,h * 0.44,dz,0.095,h,0.128,k % 2 ? 0x749037 : 0x49703d,0.45 * sin(k + v),k);
        if (k % 2) {
          plant(dx, h * 0.65, dz, 0.038, h * 1.33, 0.036, 0x567633);
          plant(dx, h * 1.36, dz, 0.136, 0.105, 0.13, v > 0 ? 0xf5c05c : 0xe6dacc);
        }
      }
    }
  }
  for (let k = -7; k < 7; k++) {
    const u = span * k / 7, w = span / 7, slope = height(u+w) - height(u);
    box(x+u+w/2, height(u)+slope/2, row, hypot(slope,w)+0.01,0.047,0.045,0x744228,Math.atan2(slope,w));
  }
  for (let k = -3; k <= 3; k++) {
    const u = k * 0.757, top = height(u);
    const dye = colors[abs(k) % 2], hem = 0xeaba62;
    const h = k === 0 ? 0.84 : k % 2 ? 0.59 : 0.7;
    const motion = 5 + (top + ground(x,z)) / 100;
    function stitch(drop, w, length, d, color, angle = 0) {
      box(x+u,top-drop,row,w,length,d,color,angle,0,1,motion);
    }
    stitch(h/2,0.485,h,0.048,dye);
    stitch(h+0.06,0.32,0.12,0.048,dye);
    stitch(h+0.175,0.16,0.11,0.048,hem);
    stitch(0.076,0.49,0.05,0.068,hem);
    stitch(h*0.57,0.206,0.206,0.073,hem,pi/4);
    stitch(h*0.57,0.112,0.112,0.087,dye,pi/4);
  }
}
for (const [x, z] of towns) {
  const startYard = blocks.length;
  villageTrim(x,z);
  // Low stones separate the packed travel lane from the work yards. Leave
  // gaps at the cross street, hall thresholds and the entrance to the pier.
  for (const s of [-1, 1])
    for (let step = 0; step < 43; step++) {
      const v = -12.6 + step * 0.6;
      if (
        (v > -4 && v < 0.42) ||
        (v > 6.5 && v < 8.6) ||
        (s === 1 && v > 4 && v < 6)
      )
        continue;
      const u = s * (2.35 + 0.04 * sin(2.5 * step));
      box(
        x + u,
        0.045,
        z + v,
        0.25 + 0.06 * sin(step),
        0.11 + 0.03 * cos(step * 3),
        0.555,
        [0x938672, 0x756957, 0x998771, 0x796953][step % 4],
        0,
        sin(step * 9) * 0.06,
      );
    }
  for (const [dx, dz] of lamps) {
    let a = x + dx,
      b = z + dz;
    solid(a, b, 0.2, 0.2);
    // A shallow oil cup leaves the animated flame visible between the uprights.
    box(a, 0.86, b, 0.115, 1.73, 0.115, wood);
    for (const v of [1.7, 2.25]) fixture(a, v, b, 0.44, 0.088, 0.44, 0x482f20);
    fixture(a, 2.34, b, 0.26, 0.12, 0.26, 0x7a4f28);
    fixture(a, 1.772, b, 0.282, 0.062, 0.282, 0x9e5d2b);
    fire(a, ground(x, z) + 1.795, b, "lamp");
    for (let u of [-1, 1])
      for (let w of [-1, 1])
        fixture(a + 0.16 * u, 1.98, b + 0.16 * w, 0.047, 0.5, 0.047, wood);
  }
  for (const [dx, dz] of halls(x, z)) {
    const a = x + dx,
      b = z + dz;
    for (const side of [-1, 1])
      for (let k = 0; k < 11; k++) {
        box(
          a + side * 2.66,
          0.13,
          b - 3.66 + k * 0.73,
          0.46,
          0.25 + rand() * 0.12,
          0.71,
          pick([0x756b62, 0x605950, 0x82735f]),
        );
      }
  }
  if (z === summit[1]) {
    for (let i = startYard; i < blocks.length; i++)
      blocks[i][1] += ground(x, z);
  }
}
flush();
// Append new slots so save files retain the original actor and raid indices.
spawn(4, summit[1] + 8.2, 0.83, 8);
spawn(bench[0], summit[1] + bench[1] + 1, 0.87, 9);
hunter(-10, -106, 0.86, 1);
const beforeElders = seed;
for (const [i, [x, z]] of towns.entries())
  spawn(
    i === 2 ? shieldX : x - 3.53,
    i === 2 ? shieldZ + 1 : z - 2.86,
    0.82,
    10 + i,
  );
spawn(-67, 96.72, 0.82, 14);
spawn(-54, 97.75, 0.88, 15);
spawn(leatherX, leatherZ + 1, 0.85, 16);
seed = beforeElders;
const view = new T.Scene(),
  vc = new T.PerspectiveCamera(90, 1, 0.02, 10),
  rig = swordRig(view, (items, parent, cast) =>
    mesh(items, parent, cast, mat, { key: "hand" }),
  ),
  steel = rig.steel,
  shield = rig.shield;
view.add(new T.HemisphereLight(0xffffff, 0xf3d7c1, 1.8));
const fill = new T.DirectionalLight(0xfff3cd, 2.1);
fill.position.set(-3, 6, 4);
view.add(fill);
import {
  innerShield,
  boneTrim,
  shieldCapacity,
  condition,
  splits,
  shieldTrust,
  shieldX,
  shieldZ,
  shieldNames,
  blockCost,
} from "./shields";
const shields = [1, 2, 3].map((tier) =>
  mesh(innerShield(tier), shield, true, mat, { key: "shield" }),
);
const boundRim = mesh(boneTrim(), shield, false, mat, { key: "shield" });
const wearMarks = mesh(splits(1.03), shield, false, mat, { key: "shield" });
function refreshShield() {
  const percent = condition(shieldPoints, shieldTier),
    button = $("block");
  const state = !percent
    ? "broken"
    : percent <= 20
      ? "critical"
      : percent <= 50
        ? "worn"
        : "good";
  button.style.setProperty("--health", percent + "%");
  button.dataset.wear = state;
  button.dataset.left = percent ? percent + "%" : "Broken";
  button.setAttribute(
    "aria-label",
    percent
      ? "Guard · Shield " + percent + "%"
      : "Broken shield · Visit Stone Bay",
  );
  wearMarks.count = 4 * Math.floor((100 - percent) / 20);
  wearMarks.visible = wearMarks.count > 0;
  boundRim.visible = owns("rim");
}
function shieldSparks(count) {
  // Project the upper lip of the view-model shield into the world camera.
  // Both cameras share the viewport but have different fields of view.
  const rim = shield.localToWorld(new T.Vector3(1.25, 5, 0));
  const distance = 1.38;
  const scale = (distance * Math.tan((camera.fov * Math.PI) / 360)) / -rim.z;
  rim.set(rim.x * scale, rim.y * scale, -distance);
  fx.burst(camera.localToWorld(rim), "block", count);
}
function blockImpact(cost, wear) {
  audio.block(shieldTier, wear);
  quietSeconds = healSeconds = 0;
  if (wear > 1 && owns("rim")) wear--;
  energy -= cost;
  const before = condition(shieldPoints, shieldTier);
  shieldPoints = max(0, shieldPoints - wear);
  const pct = condition(shieldPoints, shieldTier);
  refreshShield();
  dirty = true;
  if (!shieldPoints) {
    guard = mouseShield = false;
    audio.brush(830, 80, 0.33, 0.24);
    note("Shield broken · Repair at Stone Bay");
  } else if (before > 20 && pct <= 20)
    note("Shield cracking · " + pct + "% left");
  else if (before > 50 && pct <= 50) note("Shield worn · " + pct + "% left");
}
function startGuard() {
  if (working() || pub.drinking) return false;
  if (!shieldPoints) {
    note("Broken shield · Visit Stone Bay");
    return false;
  }
  start();
  guard = true;
  holding = queuedCut = false;
  return true;
}
function equipShield(tier) {
  shields.forEach((m, i) => (m.visible = i + 1 === tier));
}
equipShield(1);
refreshShield();
const handFinish = sharedFigure.clone();
view.traverse((m) => {
  if (m.material === sharedFigure) m.material = handFinish;
});
steel.material = handFinish.clone();
steel.material.emissive.setHex(0xadceeb);
steel.material.emissiveIntensity = 0;
let world, ratio;
function resize() {
  ratio = innerWidth / innerHeight;
  camera.aspect = ratio;
  camera.fov = clamp((2 * Math.atan(0.54 / ratio) * 180) / pi, 64, 101);
  camera.updateProjectionMatrix();
  vc.aspect = ratio;
  vc.updateProjectionMatrix();
  world?.resize();
}
onresize = () => {
  resize();
  if (world) requestPaint();
};
resize();
let relicTipTime = 0,
  noticeTime = 0,
  rewardTime = 0,
  lastAward = -1,
  recentXP = 0,
  previousLevel = 1;
const deeds=journal(()=>{dirty=true});
function note(s) {
  $("notice").textContent = s;
  noticeTime = 2.3;
}
function gainXP(points) {
  // A kill and its successful defense resolve on consecutive simulation frames.
  if (t - lastAward > 0.15) {
    recentXP = 0;
    previousLevel = level;
  }
  lastAward = t;
  recentXP += points;
  xp += points;
  while (xp + xpCredit >= xpFloor(level + 1)) {
    level++;
    hp += maxHealth(level) - maxHealth(level - 1);
    sound(320, 1080, 0.48, 0.09);
  }
  const gained = level - previousLevel;
  $("reward").innerHTML =
    (gained
      ? `<strong>Level ${level}</strong><span>+${maxHealth(level) - maxHealth(previousLevel)} max health · +${swordDamage(level, blade) - swordDamage(previousLevel, blade)} damage</span>`
      : "") + `<b>+${recentXP} XP</b>`;
  $("reward").classList.toggle("promoted", gained > 0);
  $("reward").hidden = false;
  rewardTime = gained ? 3 : 2;
  hud();
}
function hud() {
  if(trust>=85)deeds.mark("trust");
  if(trust>=100)deeds.mark("trusted");
  traces.showTies(trust);
  $("health").style.width = (100 * hp) / maxHealth(level) + "%";
  dirty = true;
  const next = xpFloor(level + 1) - xpCredit,
    base = xpFloor(level) - xpCredit;
  $("level").textContent = "LV " + level;
  $("xpBar").style.width = (100 * (xp - base)) / (next - base) + "%";
  $("xpText").textContent =
    next - base >= 1000
      ? (next - xp >= 100000
          ? Math.ceil((next - xp) / 1000) + "k"
          : next - xp) + " XP left"
      : xp - base + " / " + (next - base) + " XP";
  $("rep").textContent = sea?.state.island ? sea.trustLabel() : trust;
  $("bread").textContent = bread;
  $("tonic").textContent = tonic;
}
hud();
function can(x, z, w = 0.3, mask = brokenCrates) {
  return (
    ground(x, z) >= 0 &&
    !obstacles
      .get(sector(x, z))
      ?.some(
        ([a, b, u, v, bit]) =>
          !(mask & bit) && abs(x - a) < u + w && abs(z - b) < v + w,
      )
  );
}
let home=emptyHome();
const homeFires=[];
const showCottage=cottage({mesh,solid,fires:homeFires});
showCottage(home);
buildPub({mesh,solid,fire,ground});
const memorial = cemetery({mesh,scene,ground,solid,fire,player,people,clear,labels:$("labels")});
// Cache a walkable voxel grid. Flood from the player when a hunter loses sight.
const walk = new Uint8Array(stride),
  heights = new Int8Array(stride),
  steps = new Int16Array(stride),
  queue = new Uint32Array(stride);
for (let x = x0 + 1; x < x0 + size - 1; x++)
  for (let z = z0 + 1; z < z0 + depth - 1; z++) {
    let i = idx(x, z);
    walk[i] = +can(x, z, 0.34);
    heights[i] = Math.round(2 * ground(x, z));
  }
let goal = -1;
function setBrokenCrates(mask) {
  const changed = brokenCrates ^ mask;
  if (!changed) return;
  brokenCrates = mask;
  crates.show(mask);
  for (const a of actors) a.navigation = null;
  // Refresh only the cells touching a changed crate, including its neighbors.
  for (const { x, z, bit } of crateSites) {
    if (!(changed & bit)) continue;
    for (let u = floor(x); u <= floor(x) + 1; u++)
      for (let v = floor(z); v <= floor(z) + 1; v++)
        walk[idx(u, v)] = +can(u, v, 0.34);
  }
  goal = -1;
}
function flood(px, pz) {
  const to = idx(px, pz);
  if (goal !== to) {
    goal = to;
    steps.fill(-1);
    steps[to] = 0;
    queue[0] = to;
    let n = 1;
    for (let i = 0; i < n; i++) {
      let here = queue[i];
      for (let next of [here - 1, here + 1, here - size, here + size]) {
        if (
          walk[next] &&
          steps[next] === -1 &&
          abs(heights[next] - heights[here]) <= 1
        ) {
          steps[next] = steps[here] + 1;
          queue[n++] = next;
        }
      }
    }
  }
}
// An old position on a new cliff ledge can be clear but still cut off.
function canRestore(x, z, w) {
  if (!can(x, z, w)) return false;
  if (!nearFjord(x, z)) return true;
  flood(0, 0);
  return steps[idx(Math.round(x), Math.round(z))] >= 0;
}
flood(0, 0);
const resources = gathering({
  mesh,
  can,
  ground,
  clear,
  player,
  roadTiles,
  idx,
  halls: hallFloors,
  steps,
});
function route(a) {
  flood(Math.round(player.x), Math.round(player.z));
  let best = Infinity,
    dir;
  for (let x = Math.round(a.x) - 1; x <= Math.round(a.x) + 1; x++)
    for (let z = Math.round(a.z) - 1; z <= Math.round(a.z) + 1; z++) {
      let n = steps[idx(x, z)],
        d = dist(x, z, a.x, a.z);
      if (
        n >= 0 &&
        d > 0.18 &&
        n + d < best &&
        can((x + a.x) / 2, (z + a.z) / 2)
      ) {
        best = n + d;
        dir = [(x - a.x) / d, (z - a.z) / d];
      }
    }
  return dir;
}
const spacing = (a) => (a.pub?1.56:a.friend ? 0.89 : 1.25 + a.size * 1.6);
function move(a, dx, dz, gap) {
  let valid = (x, z) =>
    can(x, z) &&
    (!a.allowed || a.allowed(x, z)) &&
    (x>pubX+19||!pub.blocks(a,x,z)) &&
    (abs(x-memorial.point.x)>1 || dist(x,z,memorial.point.x,memorial.point.z)>=min(.84,dist(a.x,a.z,memorial.point.x,memorial.point.z))) &&
    (a !== player ||
      !trolls.actor.life ||
      dist(x, z, trolls.actor.x, trolls.actor.z) >=
        min(1.35, dist(a.x, a.z, trolls.actor.x, trolls.actor.z))) &&
    abs(ground(x, z) - ground(a.x, a.z)) <= 0.55 &&
    (a === player || dist(x, z, player.x, player.z) >= (gap ?? spacing(a))) &&
    !actors.some(
      (b) =>
        b !== a &&
        !b.boarding &&
        b.life > 0 &&
        dist(x, z, b.x, b.z) < (a === player ? spacing(b) : 1.02) &&
        // A tight doorway approach must never prevent backing away.
        (a !== player ||
          b.friend ||
          dist(x, z, b.x, b.z) < dist(player.x, player.z, b.x, b.z)),
    );
  let x = a.x,
    z = a.z;
  if (valid(x + dx, z)) a.x += dx;
  if (valid(a.x, z + dz)) a.z += dz;
  return hypot(a.x - x, a.z - z);
}
function clear(a, pad = 0, from = player) {
  if (abs(ground(a.x, a.z) - ground(from.x, from.z)) > 1.65) return false;
  const n = Math.ceil(dist(from.x, from.z, a.x, a.z) * 4);
  for (let i = 1; i < n; i++)
    if (
      !can(
        from.x + ((a.x - from.x) * i) / n,
        from.z + ((a.z - from.z) * i) / n,
        pad,
      )
    )
      return false;
  return true;
}
const patrol = actors.filter((a) => !a.friend);
// The roads stay clear near the starting beach and the village centers.
const posts = [
  ...[-132, -148].map((x) => [x, westTrail(x)]),
  ...[79, 110].map((z) => [southTrail(z), z]),
  [0.2, -34],
  [0, -46],
  [-26, -82],
  [-10, -106],
];
for (const x of [-22, -29, -38, -48])
  posts.push([x, northRoad(x)], [x, southRoad(x)]);
for (const z of [-33, -26, -15, -5, 6, 17]) posts.push([westRoad(z), z]);
function replenish() {
  nextPatrolCheck = elapsedDay + 2;
  const alive = patrol.filter((a) => a.life > 0);
  const distance = (a) => dist(a.x, a.z, player.x, player.z);
  const nextLevel = () =>
    pickLevel(level, !alive.some((a) => a.rank.level > level), rand());
  // Replace only distant, unengaged sentries when the player outgrows them.
  const remote = alive.find(
    (a) =>
      a.rank.level < level - 1 &&
      !a.awake &&
      !a.raiding &&
      !a.withdraw &&
      a.life === a.full &&
      distance(a) > 55,
  );
  if (remote) {
    spawn(remote.x, remote.z, remote.size, -1, rankAt(nextLevel()), remote);
    dirty = true;
  }
  if (elapsedDay < nextSpawn) return;
  const roomy = alive.length < 3;
  const slot = patrol.find(
    (a) =>
      a.life <= 0 &&
      a.fall >= 7 &&
      !a.raiding &&
      (roomy || elapsedDay >= a.returnAt),
  );
  if (!slot || alive.some((a) => a.awake && distance(a) < 10)) return;
  route(slot);
  const options = posts.filter(([x, z]) => {
    const d = dist(player.x, player.z, x, z);
    if (
      d < 24 ||
      !vikingGround(x, z) ||
      !can(x, z, 0.36) ||
      steps[idx(Math.round(x), Math.round(z))] < 0 ||
      actors.some((a) => a.life > 0 && dist(a.x, a.z, x, z) < 10)
    )
      return false;
    const facing = ((x - player.x) * sin(yaw) - (z - player.z) * cos(yaw)) / d;
    return d > 54 || facing < 0 || !clear({ x, z });
  });
  if (!options.length) return;
  const local = options.filter(([x, z]) => dist(player.x, player.z, x, z) < 48);
  const [x, z] = pick(
    local.length && !alive.some((a) => distance(a) < 35) ? local : options,
  );
  spawn(x, z, 0.76 + rand() * 0.22, -1, rankAt(nextLevel()), slot);
  nextSpawn = elapsedDay + 14;
  dirty = true;
}
const allHearths = [...hearths,[pubX+3.55,pubZ+1.22], [46.5, -92]],
  islandFires = [];
const audio = soundscape(coasts, allHearths),
  sound = audio.tone;
addEventListener("pointerdown", audio.unlock, true);
addEventListener("touchend", audio.unlock, true);
addEventListener("keydown", audio.unlock, true);
// Only the first entry in a new page can be a return. Wait for a play
// action so previewing the saved game, pausing or importing never counts.
let firstEntry = true, returnPending = false;
function resumePlay() {
  deeds.stats.play();
  if (!returnPending) return;
  returnPending = false;
  deeds.mark("return");
}
function start() {
  resumePlay();
  if (!started) dirty = true;
  started = true;
}
const fx = effects(scene, ground, audio);
const spoils = groundLoot({
  scene,
  camera,
  player,
  ground,
  audio,
  fx,
  receipt: $("pickup"),
  open: (x, z, radius) =>
    x > 145 ? sea.open(x, z, radius) : can(x, z, radius),
  collect(kind, count) {
    if (treasures[kind]) {
      const before = maxHealth(level);
      if (kind === "silver" && !owns(kind)) relicTipTime = 10;
      receive(charms, kind);
      hp += maxHealth(level) - before;
    }
    if (kind === "hacksilver") deeds.stats.add("wealth",count);
    if (materials.includes(kind)) cargo[kind] += count;
    if (kind === "iron") iron += count;
    if (kind === "bread") bread += count;
    if (kind === "tonic") tonic += count;
    if (kind === "fish") fish += count;
    hud();
  },
});
const hurt = damageFeedback(audio);
let elapsedDay = 0,
  timeOfDay = 8;
const steer = vikingSteering({
  halls: hallFloors,
  can,
  ground,
  actors,
  player,
  move,
  spacing,
  clear,
});
const lore = villageLore({ towns, mesh, scene, ground, clear });
let wild;
const life = village({
  birch,
  wildAt:(x,z,r)=>wild?.occupies(x,z,r),
  broken: () => brokenCrates,
  moveLoot: (c,a) => spoils.clearSite(c,a),
  wildlifeAt(c) {
    const giant = trolls.actor;
    return (giant.life > 0 && dist(giant.x, giant.z, c.x, c.z) < 1.6) ||
      wild.occupies(c.x,c.z,.5) ||
      pests.animals.some(b => abs(b.x-c.x)<.7 && abs(b.z-c.z)<.7);
  },
  rebuilt(c) {
    repairedCrates |= c.bit;
    setBrokenCrates(brokenCrates & ~c.bit);
    dirty = true;
  },
  villageWomen,
  fire,
  restockFish() {
    setFish(0);
    dirty = true;
  },
  landing: longship({ mesh, ship, actors, player, can }),
  clear,
  steer,
  actors,
  player,
  can,
  move,
  mesh,
  towns,
  scene,
  ground,
  fx,
  audio,
  note,
  changed() {
    dirty = true;
  },
  award(points) {
    trust = min(100, trust + points);
    gainXP(defenseXP);
  },
});
// Test the actual flying pair and visiting boar, never an off-screen spawn.
const ravens = ["Huginn","Muninn"].map(name=>scene.getObjectByName(name));
const goldenBoar = scene.getObjectByName("Gullinbursti");
const sightPoint = new T.Vector3();
function inSight(group) {
  if(!group?.visible || group.position.distanceToSquared(camera.position)>24*24) return false;
  sightPoint.copy(group.position);
  if(group===goldenBoar)sightPoint.y+=.58;
  sightPoint.project(camera);
  return Math.abs(sightPoint.x)<1 && Math.abs(sightPoint.y)<1 &&
    sightPoint.z>0 && sightPoint.z<1 && clear(group.position);
}
function witnessOmens() {
  if(!deeds.has("ravens")&&ravens.every(inSight))deeds.mark("ravens");
  if(!deeds.has("golden")&&inSight(goldenBoar))deeds.mark("golden");
}
band = routines({
  dirty() { dirty = true; },
  people,
  scene,
  mesh,
  actors,
  patrol,
  towns,
  grove,
  player,
  can,
  ground,
  clear,
  steer,
  life,
  audio,
  fx,
  broken: () => brokenCrates,
  smash({ x, z, bit }) {
    if (brokenCrates & bit) return;
    setBrokenCrates(brokenCrates | bit);
    fx.burst(new T.Vector3(x, ground(x, z) + 0.42, z), "wood", 15);
    audio.brush(1880, 160, 0.34, 0.13);
    dirty = true;
  },
});
function armorPercent() {
  return (
    armor * 20 +
    (sea.state.taken & 8 ? 5 : 0) +
    (charms.cloak === "wolf" ? 5 : 0) +
    (owns("lining") ? 5 : 0)
  );
}
wild = wildlife({
  mesh,scene,ground,can,player,clear,actors,life,grove,barley,receiveBlow,fx,audio,
  warn(a,line) {
    if (noticeTime>0 || !hp || paused) return false;
    note(villager(a.id)+" · “"+line+"”");
    noticeTime=3.4;
    return true;
  }
});
const pests = vermin({ mesh, scene, ground, can, player, clear, audio, fx });
sea = passage({
  people,
  deeds,
  alive: () => hp > 0,
  tonic() {
    tonic++;
    hud();
  },
  bedPair,
  mesh,
  scene,
  mat,
  fire: (x, y, z, kind) => islandFires.push({ x, y, z, kind }),
  hearths: allHearths,
  coasts,
  player,
  camera,
  $,
  fx,
  note,
  audio,
  dirty() {
    dirty = true;
  },
  bread: () => bread,
  give() {
    bread--;
    hud();
  },
  loot(i, source) {
    if (i === 4) {
      deeds.mark("fish");
      spoils.spawn("fish", 1, source, true);
    }
    else if (i < 2) spoils.spawn(i ? "iron" : "bread", 1, source);
    else {
      spoils.spawn("iron", 3, source, true);
      spoils.spawn("tonic", 1, source, true);
    }
  },
  gift(i) {
    if (i) iron += 2;
    else bread += 2;
    hud();
  },
  coin: () => owns("coin"),
  silver: () => cargo.hacksilver,
  spend(cost, tip) {
    cargo.hacksilver -= cost;
    if (tip) {
      start();
      const gained = trust < 100;
      if (gained) trust++;
      note("Jayvox · Much obliged!" + (gained ? "   +1 trust" : ""));
    }
    hud();
  },
  reward(points, metal, source) {
    if(source)deeds.mark(source.name.toLowerCase());
    if (metal) {
      spoils.spawn("iron", metal, source);
      if (source.name === "Hunter") {
        deeds.stats.kill(source.rank?.level??0,level);
        spoils.roll(source, source.rank.level, false, charms);
      }
      kills++;
    }
    gainXP(points);
  },
  depart(back) {
    start();
    release();
    guard = holding = hitPending = false;
    cool = 0;
    rig.reset();
    yaw = back ? -pi / 2 : pi / 2;
    pitch = -0.11;
  },
  arrive(island, rescued) {
    if(island)deeds.mark("island");
    else deeds.stats.add("water");
    release();
    yaw = island ? pi / 2 : -pi / 2;
    pitch = -0.1;
    eye = 1.65;
    guard = false;
    dirty = true;
    note(rescued ? "Jayvox · Free passage for life" : island ? "Skarvik · The western shore" : "Raven’s Rest");
  },
  harm: receiveBlow,
});
function receiveBlow(a, power, baseCost = 7) {
  const cost = blockCost(baseCost, shieldTier);
  if (!hp) return;
  const dx = a.x - player.x,
    dz = a.z - player.z,
    d = max(0.01, hypot(dx, dz));
  if (
    guard &&
    shieldPoints > 0 &&
    (dx * sin(yaw) - dz * cos(yaw)) / d > 0.42 &&
    energy >= cost
  ) {
    if (a.name==="Hunter") deeds.stats.add("wall");
    blockImpact(cost, baseCost >= 25 ? 3 : power >= 30 ? 2 : 1);
    parried = 0.28;
    impact = 0.15;
    shieldSparks(12);
    return;
  }
  const before = hp;
  takeDamage(power);
  hurt.hit(
    before,
    hp,
    maxHealth(level),
    -(dx * cos(yaw) + dz * sin(yaw)) / d,
    1,
  );
  hud();
  if (!hp) menu("dead");
}
const trolls = forestTrolls({
  mesh,
  scene,
  grove,
  ground,
  can,
  player,
  actors,
  steer,
  clear,
  camera,
  audio,
  fx,
  note,
  harm: receiveBlow,
  loot(a) { trust=min(100,trust+25);deeds.mark("troll"); spoils.roll(a, a.level, true, charms); },
  gainXP,
});
const pub=crookedHorn({mesh,scene,player,camera,ground,audio,combat:raiderAI,pose,clear,deeds,note,dirty:()=>{dirty=true},elapsed:()=>elapsedDay,
 create:(x,z,size,i)=>spawn(x,z,size,-1,{...rankAt(1),coat:[0x942b1f,0x375767,0x756134,0x294439][i]},null,i),
 kill(a){
 kills++;deeds.stats.kill(a.rank.level,level);trust=min(100,trust+3);
 spoils.spawn("iron",2,a);spoils.roll(a,1,false,charms);gainXP(a.rank.xp);
 }
});
const whispers = listening({
  player, friends: actors.filter(a => a.friend), women: villageWomen,
  patrol, pub, sea, audio, clear, label: villager,
  change() { dirty = true; },
  context: () => ({
    day: 1 + dayAt(elapsedDay), hour: timeOfDay, trust, armor,
    built: !!(home.built & 1), fish: takenFish, broken: brokenCrates & ~repairedCrates,
    troll: trolls.health, introduced: sea.state.introduced, liv: sea.state.liv,
    fallen: sea.actors.some(a => a.master && !a.hp), has: id => deeds.has(id),
  }),
});
const restoration = cottageWork({camera,view,showCottage,audio,fx});
const working = () => forging.active || restoration.active || sea.reuniting || sea.state.payment > 0;
world = environment({
  scene,
  r,
  camera,
  vc,
  view,
  actors,
  fires: [...fires, ...coveFires, ...islandFires, ...homeFires],
  grove,
  ground,
  hearths: [...allHearths,[homeX,homeZ,homeFires[0]]],
  clouds,
});
const axeBase = new T.Vector3(0, 1, 0),
  axeTip = new T.Vector3(-4.6, 7.3, 0);
const sw = T.MathUtils.smoothstep;
let swordSide = 1,
  linkedCut = false,
  swordLanded = false,
  queuedCut = false;
function strike() {
  if (paused || pub.drinking || working() || sea.state.ride || energy < 13) return;
  if (cool > 0) {
    // Buffer one deliberate tap before the next cut or the end of recovery.
    const elapsed = attackDuration - cool;
    if (elapsed >= chainTime - 0.17) queuedCut = true;
    return;
  }
  beginCut(false);
}
function beginCut(linked, overrun = 0) {
  start();
  guard = false;
  queuedCut = false;
  hitPending = true;
  swordLanded = false;
  swordSide = linked ? -swordSide : 1;
  linkedCut = linked;
  cool = attackDuration - overrun;
  energy -= 13;
  audio.brush(420, 860, 0.115, 0.05);
}
const crateCost = 3,
  fishCost = 5;
function loseTrust(cost, action) {
  const loss = min(cost, trust);
  trust -= loss;
  note(action + "  ·  " + (loss ? "−" + loss + " trust" : "Trust at zero"));
  hud();
}
// Answer a broken seal with one hunter. Prefer someone already on site.
// Never pull fighters out of a raid or teleport a visible sentry.
function ambush() {
  const gap = (a) => dist(a.x, a.z, player.x, player.z);
  const free = (a) =>
    !a.raiding && !a.boarding && !a.withdraw && !a.awake && !a.wind;
  const local = patrol.find(
    (a) => free(a) && a.life > 0 && gap(a) <= 12 && clear(a, 0.06),
  );
  if (local) {
    local.awake = true;
    return true;
  }
  const slot =
    patrol.find(
      (a) => a.life <= 0 && a.fall >= 7 && !a.raiding && !a.boarding,
    ) ?? patrol.find((a) => free(a) && a.life === a.full && gap(a) > 55);
  if (slot) {
    // Walkable, connected ground behind either shoulder leaves time to turn.
    flood(Math.round(player.x), Math.round(player.z));
    const side = rand() < 0.5 ? 1 : -1;
    for (const radius of [9, 8, 10, 7, 11])
      for (let j = 0; j < 15; j++) {
        const angle =
          yaw + pi + side * (j % 2 ? 1 : -1) * ((Math.floor(j / 2) + 1) * 0.19);
        const x = Math.round(player.x + radius * sin(angle));
        const z = Math.round(player.z - radius * cos(angle));
        const routeLength = steps[idx(x, z)];
        if (
          !vikingGround(x, z) ||
          !(routeLength > 0 && routeLength < 24) ||
          !can(x, z, 0.45) ||
          actors.some((a) => a.life > 0 && dist(x, z, a.x, a.z) < 2)
        )
          continue;
        const rank = rankAt(
          pickLevel(
            level,
            !patrol.some((a) => a.life > 0 && a.rank.level > level),
            rand(),
          ),
        );
        spawn(x, z, 0.82 + rand() * 0.12, -1, rank, slot);
        slot.awake = true;
        return true;
      }
  }
  // If the roster is busy, alert a resting guard within pursuit range.
  const nearby = patrol.find((a) => free(a) && a.life > 0 && gap(a) < 24);
  if (nearby) nearby.awake = true;
  return !!nearby;
}
function breakCrate(crate) {
  if (brokenCrates & crate.bit) return;
  setBrokenCrates(brokenCrates | crate.bit);
  swordLanded = true;
  impact = 0.12;
  $("quarry").hidden = true;
  const item = repairedCrates & crate.bit ? null : crateLoot();
  const pos = new T.Vector3(crate.x, crate.y + 0.47, crate.z);
  fx.burst(pos, "wood", 18);
  fx.burst(pos, "dust", 7);
  audio.brush(2600, 210, 0.156, 0.28, 0.002);
  audio.brush(720, 90, 0.26, 0.17);
  sound(164, 51, 0.14, 0.12);
  if (item) {
    spoils.spawn(item, 1, crate);
    fx.burst(pos, "spark", 8);
  }
  const loot = item ? "Dropped " + resourceName(item) : "Empty crate";
  if (!crate.viking) return loseTrust(crateCost, loot);
  deeds.mark("crate");
  const alarm = rollsAmbush() && ambush();
  const empty = repairedCrates & crate.bit;
  if (!empty) spoils.money(crate, [2, 8]);
  hud();
  const takings = empty ? "Empty crate" : "Hacksilver" + (item ? " + " + resourceName(item) : "");
  note(alarm ? "Ambush!  ·  " + takings : takings + "  ·  No trust lost");
}
function contact(crate) {
  hitPending = false;
 if(pub.hit(yaw,pitch,swordDamage(level,blade))){swordLanded=true;impact=.14;return}
  if (sea.state.island) {
    if (sea.hit(yaw, swordDamage(level, blade), pitch)) {
      swordLanded = true;
      impact = 0.135;
    }
    return;
  }
  if (
    sea.focus?.keeper &&
    pitch > -0.62 &&
    dist(player.x, player.z, 48.35, -92.36) < 2.8
  ) {
    sea.state.resent = min(100, (sea.state.resent || 0) + 15);
    sea.state.flight = 6;
    impact = 0.09;
    swordLanded = dirty = true;
    note(
      people.label("Torvox", "Pipe-smoking elder") +
        " · " +
        (100 - sea.state.resent) +
        " personal trust",
    );
    sound(116, 42, 0.14);
    return;
  }
  if (crate) return breakCrate(crate);
  if (pitch > -.47 && memorial.focus(yaw)) {
    impact = .09;
    swordLanded = dirty = true;
    note(memorial.hit());
    sound(116,42,.14);
    return;
  }
  let target,
    best = Infinity;
  for (let a of actors) {
    if (a.life <= 0 || a.boarding || a.fright > 0) continue;
    let x = a.x - player.x,
      z = a.z - player.z,
      d = hypot(x, z),
      dot = (x * sin(yaw) - z * cos(yaw)) / d;
    let cost = d + (1 - dot) * 4;
    if (
      d < (a.friend ? 2.8 : 3.48) &&
      dot > (a.friend ? 0.91 : 0.73) &&
      cost < best &&
      clear(a)
    ) {
      best = cost;
      target = a;
    }
  }
  const giant = trolls.actor;
  if (giant.life > 0 && giant.awake) {
    const dx = giant.x - player.x,
      dz = giant.z - player.z,
      d = hypot(dx, dz);
    const face = (dx * sin(yaw) - dz * cos(yaw)) / d;
    if (d < 3.55 && face > 0.7 && d + 4 * (1 - face) < best && clear(giant))
      target = giant;
  }
  const animal = wild.aim(yaw,pitch);
  const prey = animal || pests.aim(yaw, pitch);
  // Lowering the reticle lets you clear pests without hitting nearby villagers.
  if (prey) {
    if (animal) {
      if (!wild.hit(animal,swordDamage(level,blade),elapsedDay)) {
        swordLanded=true;
        impact=.11;
        note(animal.name+" · "+animal.life+" health");
        return;
      }
      $("quarry").hidden=true;
      dirty=true;
    } else pests.kill(prey, elapsedDay);
    deeds.mark(prey.name.toLowerCase());
    const reward = min(100 - trust, prey.reward);
    trust += reward;
    swordLanded = true;
    impact = 0.11;
    note(
      prey.name +
        (reward ? "  ·  +" + reward + " trust" : "  ·  Trust at maximum"),
    );
    hud();
    return;
  }
  if (!target || (target.friend && pitch < -0.47)) return;
  swordLanded = true;
  if (target === giant) {
    impact = 0.16;
    trolls.hit(swordDamage(level, blade), elapsedDay);
    dirty = true;
    return;
  }
  let a = target;
  if (a.friend) {
    life.knockDown(a);
    impact = 0.085;
    sound(168, 64, 0.19, 0.12);
    audio.brush(790, 151, 0.23, 0.18);
    fx.burst(new T.Vector3(a.x, ground(a.x, a.z) + 0.12, a.z), "dust", 6);
    const cost = a.elder || villageWomen.has(a.id) ? 15 : 5;
    const loss = min(cost, a.personalTrust);
    a.personalTrust -= loss;
    dirty = true;
    note(
      villager(a.id) +
        "  ·  " +
        (loss ? "−" + loss + " personal trust" : "Still angry"),
    );
    return;
  }
  band.stow(a);
  const guarded = shieldsFront(a);
  const power = swordDamage(level, blade);
  a.life -= guarded ? Math.round(power * 0.2) : power;
  if (guarded && a.life > 0) {
    fx.burst(
      a.parts.shield.localToWorld(new T.Vector3(0, 0, 1.7)),
      "block",
      12,
    );
    impact = 0.17;
    sound(790, 230, 0.19);
    return;
  }
  a.hit = 0.29;
  impact = 0.14;
  fx.hit(a);
  audio.brush(2800, 180, 0.18, 0.26);
  if (a.wind > 0.25 && (a.siege || a.rank.level < 3)) {
    a.siege = false;
    a.wind = 0;
    a.wait = 0.44;
  }

  a.awake = true;
  sound(137, 23, 0.25);
  if (a.life > 0) a.stagger = a.rank?.level >= 3 ? (a.wind ? 0 : 0.08) : 0.26;
  if (a.life <= 0) {
    a.tag.hidden = true;
    kills++;
    deeds.stats.kill(a.rank.level,level);
    spoils.spawn("iron", 2, a);
    spoils.roll(a, a.rank.level, false, charms);
    const gained = min(100 - trust, 3);
    trust += gained;
    gainXP(a.rank.xp);
    a.returnAt = elapsedDay + 42 + rand() * 20;
    note(
      `${gained ? `+${gained} trust` : "Trust at maximum"}   ·   ${kills} defeated`,
    );
  }
  hud();
}
function use(i) {
  if (paused || pub.drinking || working()) return;
  if (!i) return strike();
  if (hp >= maxHealth(level)) return note("Already at full health");
  if (i === 1 ? !bread : !tonic) return note("None left");
  if (i === 1) bread--;
  else {
    tonic--;
    rig.drink();
  }
  hp = min(maxHealth(level), hp + (i === 1 ? 25 : tonicHealth()));
  hud();
  sound(430, 680, 0.15);
  note(i === 1 ? "Ate bread" : "Drank tonic");
}
// Metres per second. The 24 m fjord deck takes 10 s walking, 5 s running.
const walkSpeed = 2.4,
  runSpeed = 4.8,
  guardSpeed = 2;
let keys = {},
  stickX = 0,
  stickY = 0,
  stickRun = false,
  look = null,
  stick = null,
  holding = false;
function release() {
  mouseShield = false;
  keys = {};
  stickX = stickY = 0;
  stickRun = false;
  $("stick").classList.remove("running");
  guard = holding = queuedCut = false;
  look = stick = null;
  $("nub").style.transform = "";
}
function bedside() {
  return hp > 0 && !sea.state.ride && !sea.state.island && homeBed(home, player);
}
function privateBed() {
  if (!hp || sea.state.ride) return false;
  return beds.some(({ x, z, edge, half }) => {
    const gap = edge - abs(player.x - x);
    return gap >= 0 && gap <= 1.12 && abs(player.z - z) <= half + 0.2;
  });
}
function rest() {
  if (paused || working()) return;
  if (bedside()) menu("rest");
  else if (privateBed()) {
    note("This bed belongs to another. You’ll need a hearth of your own.");
    noticeTime = 4;
  }
}
function wake() {
  if (!bedside()) return close();
  const dawn = nextDawn(elapsedDay);
  const skipped = dawn - elapsedDay;
  deeds.mark("sleep");
  deeds.stats.add("hearth");
  start();
  elapsedDay = dawn;
  timeOfDay = 6;
  life.sleep(skipped);
  memorial.dawn();
  refreshGifts(gifts, dawnCount(elapsedDay));
  activeGrace = 0;

  nextPatrolCheck = elapsedDay + 2;
  hp = maxHealth(level);
  energy = 100;
  hurt.reset();
  rig.reset();
  hitPending = queuedCut = swordLanded = false;
  cool = impact = parried = raise = 0;
  hud();
  update(0);
  note("Good morning  ·  Full health");
  close();
}
$("rest").onclick = rest;
const bedKey = navigator.maxTouchPoints ? "" : " · R";
let dismissAtlas, portrait, dialogueSize;
function endPortrait() {
  if (!portrait) return;
  if (portrait === sea.elder) sea.elder.finish();
  portrait = null;
  dialogueSize?.disconnect();
  dialogueSize = null;
  $("modal").classList.remove("fireside");
  $("hud").hidden = false;
  requestPaint();
}
function close() {
  audio.hush();
  stopProductionClock();
  if (portrait && !working() && !sea.state.ride && !pub.drinking) {
    if (portrait === sea.elder)
      goodbye.start(sea.elder, sea.state.resent ? "angry" : "wary", true);
    else goodbye.start(portrait.actor, portrait.tier, portrait.reserved);
  }
  endPortrait();
  dismissAtlas?.();
  dismissAtlas = null;
  paused = false;
  restartClock();
  $("modal").hidden = true;
  release();
  captureMouse();
  persist();
}
import { smithScene, finishSword } from "./forge";
import { installMenu, welcomePack } from "./install";
let pendingRelease = null;
function restartForUpdate() {
  if (!pendingRelease || !store || (active && !paused)) return;
  if (active) persist();
  if (!store.available && store.current) {
    const status = active
      ? $("panel").querySelector(".saveInfo,.warning")
      : $("saveStatus");
    if (status) {
      status.className = "warning";
      status.textContent =
        "Autosave unavailable. Download a backup in Pause before restarting.";
      status.scrollIntoView({ block: "nearest" });
    }
    return;
  }
  location.replace("/?build=" + pendingRelease);
}
$("titleUpdate").onclick = restartForUpdate;
installMenu((version) => {
  pendingRelease = version;
  $("titleUpdate").hidden = !version;
  const button = $("pauseUpdate");
  if (button) button.hidden = !version;
  if (version && active && !paused)
    note("Update ready · Open Pause to restart");
});
let installPack = false;
const smith = actors.find((a) => a.friend && a.id === 7);
const ketvox = actors.find((a) => a.id === 12);
const leatherworker = actors.find((a) => a.id === 16);
const armorNames = ["Unarmored", "Leather", "Hardened leather", "Chainmail"];
const forging = smithScene({
  leatherworker,
  smith,
  ketvox,
  equipShield,
  rig,
  shield,
  mesh,
  camera,
  ground,
  audio,
  fx,
  scene,
});

const atShieldBench = () => atBench(ketvox, shieldX, shieldZ, 2);
const atLeatherBench = () => atBench(leatherworker, leatherX, leatherZ, 1);
function atBench(worker, x, z, town) {
  return (
    !forging.active &&
    !sea.state.ride &&
    !sea.state.island &&
    timeOfDay >= 6 &&
    timeOfDay < 19 &&
    !worker.alarm &&
    !worker.fright &&
    life.raid?.town !== town &&
    dist(worker.x, worker.z, x, z + 1) < 0.48 &&
    dist(player.x, player.z, x, z) < 3.3 &&
    dist(player.x, player.z, worker.x, worker.z) < 3.2
  );
}
function atForge() {
  return (
    !sea.state.island &&
    !sea.state.ride &&
    timeOfDay >= 6 &&
    timeOfDay < 19 &&
    !forging.active &&
    !smith.alarm &&
    !smith.fright &&
    dist(smith.x, smith.z, forgeX, forgeZ) < 1.45 &&
    dist(player.x, player.z, forgeX, forgeZ) < 3.3 &&
    dist(player.x, player.z, smith.x, smith.z) < 3.2
  );
}
function carried() {
  return { iron, bread, tonic, fish, ...cargo };
}
function applyBag(bag) {
  ({ iron, bread, tonic, fish } = bag);
  for (const key of materials) cargo[key] = bag[key];
}
function commitBag(bag) {
  applyBag(bag);
  start();
  hud();
  persist();
  audio.tone(390, 710, 0.18, 0.048);
}
function offerGift(p, btn, a) {
  const id = a ? a.id : keeperId;
  if (
    a &&
    (a.personalTrust < 100 || a.helped || a.alarm || life.raid?.town === a.town)
  )
    return false;
  if (a && trust >= 30 && life.looted.has(a.town)) {
    p.insertAdjacentHTML(
      "beforeend",
      "<p>“I’d share what I have, but since the raid we’re barely getting by ourselves.”</p>",
    );
    return true;
  }
  const item = offeredGift(gifts, id, trust);
  if (!item) return false;
  const name = item === "keepsake" ? keepsakes[id][0] : giftNames[item];
  const extra =
    item === "hearth"
      ? " · Full heal"
      : item === "keepsake"
        ? " · Keepsake"
        : "";
  const art =
    item === "keepsake"
      ? icon(keepsakeArt[id])
      : materials.includes(item)
        ? miniature(item)
        : icon(item === "tonic" ? "horn" : item);
  p.insertAdjacentHTML(
    "beforeend",
    '<p class="welcome">“' + giftLine(item, trust, id) + "”</p>",
  );
  const button = btn("Accept " + name + extra, () => {
    if (
      !paused ||
      !p.contains(button) ||
      offeredGift(gifts, id, trust) !== item
    )
      return;
    gifts.claimed.push(id);
    if (a) a.helped = true;
    if (item === "keepsake") gifts.kept.push(id);
    else if (item === "hearth") gifts.hearth++;
    else {
      const bag = carried();
      bag[item]++;
      applyBag(bag);
      hud();
    }
    close();
    note(
      "Many thanks · " + (item === "keepsake" ? name + " · Read in inventory" : "Received " + name),
    );
    sound(525, 860, 0.22);
  });
  button.className = "gift";
  button.insertAdjacentHTML("afterbegin", art);
  return true;
}
const conversationMenus = new Set([
  "trade",
  "talk",
  "heirloom",
  "counsel",
  "memory",
  "names",
  "lore",
  "shield",
  "repair",
]);
function menu(kind, site) {
  if ((working()||pub.drinking) && kind !== "pause" && kind!=="dead") return;
  goodbye.reset();
  endPortrait();
  fillMenu(kind, site);
  if (!paused) return;
  if (kind === "mourner") {
    portrait = conversation(scene, player, memorial.woman, trust, memorial.angry, true);
  } else if (kind === "passage") {
    const speaker = sea.speaker(trust);
    if (sea.elder.speaking) portrait = sea.elder;
    else if (speaker) portrait = conversation(scene, player, ...speaker);
  } else if (near && conversationMenus.has(kind)) {
    portrait = conversation(
      scene,
      player,
      near,
      trust,
      near.personalTrust < 100,
      near.elder || kind !== "talk" || !!woodWarning(near.id, timeOfDay,trolls.health),
    );
  }
  if (!portrait) return;
  const p = $("panel"),
    lines = document.createElement("div");
  lines.className = "conversationLines";
  lines.tabIndex = 0;
  // Keep navigation outside the scrollable dialogue and artisan actions.
  const exit = p.lastElementChild;
  for (const el of [...p.children])
    if (el !== exit && el.tagName !== "H1") lines.append(el);
  const footer = document.createElement("footer"),
    more = document.createElement("button");
  more.className = "dialogueMore";
  more.textContent = "More";
  more.onclick = () =>
    lines.scrollBy({
      top: Math.max(40, lines.clientHeight - 30),
      behavior: "smooth",
    });
  footer.append(exit);
  p.append(lines, footer);
  $("modal").classList.add("fireside");
  $("hud").hidden = true;
  const measure = () => {
    const overflow =
      lines.scrollHeight - lines.clientHeight - lines.scrollTop >= 2;
    if (overflow && !more.parentNode) footer.prepend(more);
    else if (!overflow) more.remove();
  };
  // Keep the first page of a gift conversation from showing half a button.
  if (lines.querySelector(".gift")) {
    const box = lines.getBoundingClientRect();
    for (const button of lines.querySelectorAll("button")) {
      const rect = button.getBoundingClientRect();
      if (rect.top < box.bottom && rect.bottom > box.bottom + 1) {
        lines.style.maxHeight = Math.floor(rect.top - box.top - 4) + "px";
        break;
      }
    }
  }
  lines.onscroll = measure;
  dialogueSize = new ResizeObserver(measure);
  dialogueSize.observe(lines);
  if (kind === "trade") dialogueSize.observe(lines.querySelector(".market"));
  measure();
  requestPaint();
}
function fillMenu(kind, site) {
  whispers.stop();
  whispers.unpose();
  stopProductionClock();
  dismissAtlas?.();
  dismissAtlas = null;
  paused = true;
  threat.hidden = true;
  unlockMouse();
  audio.hush();
  audio.stopCall();
  release();
  const first =
    kind === "talk" &&
    near &&
    near.personalTrust === 100 &&
    people.meet(stories[near.id][0]);
  if (first) tagVillager(near.tag, near.id);
  const greeting = (info = "", title) =>
    people.heading(stories[near.id][0], role(near.id), first, info, title);
  persist();
  $("modal").hidden = false;
  let p = $("panel"),
    btn = (name, fn, disabled = false) => {
      let b = document.createElement("button");
      b.textContent = name;
      b.disabled = disabled;
      b.onclick = fn;
      p.append(b);
      return b;
    };
  delete p.dataset.sheet;
  delete p.dataset.cottage;
  p.scrollTop = 0;
  if(kind==="pub"){
   pub.order(p,btn,(bartender)=>{
     if (bartender) goodbye.start(bartender, "chat", true);
     close();
   },cargo,(cost,heal,free)=>{
     cargo.hacksilver-=cost;
     hp=min(maxHealth(level),hp+heal);
     note(free?"Voxbrand · To the troll slayer!":"Skål! · "+heal+" health");
     hud();persist();
   });
   return;
  }
  if (kind === "whispers") {
    showBook(p, whispers.snapshot().entries, audio);
    resumeButton(p,btn("Back to pause",()=>menu("pause")));
    return;
  }
  if (kind === "deeds") {
    deeds.show(p,icon,home);
    resumeButton(p,btn("Back to pause",()=>menu("pause")));
    return;
  }
  if (kind === "home") {
    showHome(
      p,
      home,
      carried(),
      max(0, kills - Number(!!sea.state.slain)),
      (bag, job) => {
        // Pay and save the completed project together, before the visual reveal.
        commitBag(bag);
        if (job !== undefined) {
          restoration.begin(home, job);
          close();
        } else {
          showCottage(home);
          requestPaint();
        }
      },
      close,
      purse,
      (key, amount) => {
        deeds.stats.add(key==="harvest"?"baker":"angler",amount);
        if (deeds.has(key)) return false;
        deeds.mark(key);
        return true;
      },
    );
    return;
  }
  if (kind === "rest") {
    if (!bedside()) return close();
    p.innerHTML =
      "<h1>Rest until dawn?</h1><p>Wake here at 06:00 with full health and stamina. Resting is free.</p>";
    btn("Sleep until 06:00", wake).className = "resume";
    btn("Stay awake", close);
    return;
  }
  if (kind === "mourner") {
    memorial.talk(p,btn,close,trust);
    if(dirty)persist();
    return;
  }
  if (kind === "passage") {
    sea.talk(p, btn, close, trust, level);
    if (
      sea.focus?.keeper &&
      sea.state.introduced &&
      !sea.state.resent &&
      level >= 5 &&
      trust >= 95
    ) {
      const exit = p.lastElementChild;
      offerGift(p, btn, null);
      p.append(exit);
    }
    if (dirty) persist();
    return;
  }
  if (kind === "atlas" && sea.state.island && !sea.state.ride) {
    sea.land.map(p, player);
    btn("Close map", close);
    dismissAtlas = () => {};
    return;
  }
  if (kind === "atlas") {
    dismissAtlas = openAtlas(
      p,
      { land, idx, x0, z0, depth, size, roadTiles, grove },
      player,
      () => menu("pause"),
      close,
    );
    return;
  }
  const next = xpFloor(level + 1) - xpCredit;
  const openSheet = (title, stats) =>
    sheet(p, kind, title, {
      level,
      hp,
      cap: maxHealth(level),
      xp,
      next,
      base: xpFloor(level) - xpCredit,
      stats,
    });
  const summary = `<div class="hero"><span>${xp} XP total</span><b>Level ${level}</b><br>${hp} / ${maxHealth(level)} health · ${next - xp} XP to level ${level + 1}</div>`;
  if (kind === "trade") {
    if (!near || !merchants[near.id] || shopLock(near)) return close();
    const name = villager(near.id);
    shop(p, near, name, name === role(near.id) ? "Shop" : role(near.id),
      trust, carried(), (bag) => {
        const paid = cargo.hacksilver - bag.hacksilver;
        deeds.stats.add(paid>0 ? "tongue" : "wealth", Math.abs(paid));
        commitBag(bag);
      }, close);
    return;
  }
  if (near?.personalTrust < 100 && conversationMenus.has(kind)) {
    p.innerHTML = `<h1>${villager(near.id)}</h1><p>Personal trust · ${near.personalTrust}/100</p><hr><p>“Leave me be.”</p><p>Try again at dawn (06:00).</p>`;
    btn("I understand", close);
    return;
  }
  const damaged = shieldPoints < shieldCapacity[shieldTier];
  const repairOption = () => {
    if (near === ketvox && damaged)
      btn("Repair shield · " + condition(shieldPoints, shieldTier) + "%", () =>
        menu("repair"),
      );
  };
  if (kind === "repair" && near === ketvox && damaged) {
    const tier = shieldTier;
    p.innerHTML = `<h1>Ketvox · Shield repair</h1><div class="hero"><b>${shieldNames[tier]} · ${condition(shieldPoints, tier)}% → 100%</b><br>${shieldPoints} / ${shieldCapacity[tier]} durability</div>`;
    if (!atShieldBench())
      p.insertAdjacentHTML(
        "beforeend",
        "<p>“Bring it to the blue shield bench in Stone Bay when it’s safe. I work from dawn until seven in the evening.”</p>",
      );
    else {
      p.insertAdjacentHTML(
        "beforeend",
        `<p>“I’ll mend the boards and reset the rim. One iron for the rivets and a loaf for my supper.”</p><p>You carry ${iron} iron and ${bread} bread.</p>`,
      );
      btn(
        "Repair · 1 iron + 1 bread",
        () => {
          if (
            !paused ||
            !atShieldBench() ||
            near !== ketvox ||
            ketvox.personalTrust < 100 ||
            tier !== shieldTier ||
            shieldPoints >= shieldCapacity[tier] ||
            iron < 1 ||
            bread < 1
          )
            return;
          iron--;
          bread--;
          start();
          hitPending = false;
          cool = raise = parried = 0;
          rig.reset();
          forging.begin(0, tier, true, "mend");
          hud();
          close();
        },
        iron < 1 || bread < 1,
      );
    }
    btn("Back to Ketvox", () => menu("talk"));
    btn(atShieldBench() ? "Another time" : "I understand", close);
    return;
  }
  if (kind === "shield" && near === ketvox) {
    const tier = shieldTier,
      metal = tier * 2;
    p.innerHTML = "<h1>Ketvox · Shield maker</h1>";
    if (tier === 3)
      p.insertAdjacentHTML(
        "beforeend",
        "<p>“That iron rim will hold. Keep the boards dry.”</p><p>Iron-bound · 40% less stamina per block</p>",
      );
    else if (trust < shieldTrust)
      p.insertAdjacentHTML(
        "beforeend",
        "<p>“Show me I can trust you with my work.”</p><p>Requires 50 trust</p>",
      );
    else if (!atShieldBench())
      p.insertAdjacentHTML(
        "beforeend",
        "<p>“Come to my bench on the east side of Stone Bay. Look for the blue shield. I work from dawn until seven in the evening when the village is safe.”</p>",
      );
    else {
      p.insertAdjacentHTML(
        "beforeend",
        `<p>“${tier === 1 ? "I’ll bind the boards with rawhide. The next axe won’t shake your arm so hard." : "Iron on the rim, braces across the grain. Hold it steady while I set the rivets."}”</p>
       <div class="hero"><b>${shieldNames[tier]} → ${shieldNames[tier + 1]}</b><br>${tier * 20}% less stamina per block than oak<br>Restores full durability · ${shieldCapacity[tier + 1]} points</div><p>You carry ${iron} iron and ${bread} bread.</p>`,
      );
      btn(
        "Upgrade shield · " + metal + " iron + " + tier + " bread",
        () => {
          if (
            !paused ||
            !atShieldBench() ||
            near !== ketvox ||
            ketvox.personalTrust < 100 ||
            trust < shieldTrust ||
            tier !== shieldTier ||
            iron < metal ||
            bread < tier
          )
            return;
          iron -= metal;
          bread -= tier;
          start();
          hitPending = false;
          cool = raise = 0;
          rig.reset();
          forging.begin(0, tier, true);
          hud();
          close();
        },
        iron < metal || bread < tier,
      );
    }
    btn("Back to Ketvox", () => menu("talk"));
    btn(tier === 3 ? "Farewell" :
      trust < shieldTrust || !atShieldBench() ? "I understand" : "Another time", close);
    return;
  }
  function rareOrder(id, label, available, tier) {
    if (!owns(id) || !available()) return;
    btn(label, () => {
      if (!paused || !owns(id) || near?.personalTrust < 100 || !available())
        return;
      start();
      hitPending = false;
      cool = raise = 0;
      rig.reset();
      forging.begin(0, tier, id === "bone", id);
      close();
    });
  }
  function armorOrder(label, job, price, leather = 0) {
    const tier = armor,
      worker = near,
      rings = job === "rings";
    btn(
      label,
      () => {
        if (
          !paused ||
          near !== worker ||
          worker.personalTrust < 100 ||
          armor !== tier ||
          cargo.leather < leather ||
          iron < price ||
          (rings
            ? !atForge() || mailRings
            : !atLeatherBench() || (tier === 2 && !mailRings))
        )
          return;
        iron -= price;
        cargo.leather -= leather;
        start();
        hitPending = false;
        cool = raise = 0;
        rig.reset();
        forging.begin(0, tier, false, job);
        hud();
        close();
      },
      iron < price,
    );
  }
  if (kind === "talk" && near === leatherworker) {
    p.innerHTML = greeting("", "Freyvox · Leatherworker");
    const say = (line) =>
      p.insertAdjacentHTML("beforeend", "<p>“" + line + "”</p>");
    if (armor === 3) say("That mail will turn an axe. Keep the rings oiled.");
    else if (!atLeatherBench()) {
      say(
        "Look for the stretched hide on the east side of Birch Hollow. I work from dawn until seven in the evening, when the village is safe.",
      );
      btn("Check supplies", () => menu("bag"));
    } else if (armor === 2 && !mailRings)
      say(
        `You’ll need rings for mail. Take four iron to ${people.label("Voxjar", "the blacksmith")} in Southwatch, then bring his rings back. I’ll stitch them to your leather for free.`,
      );
    else {
      say(
        [
          stories[16][2],
          "I’ll double the shoulders and set rivets in the seams.",
          "Those rings will do! Hold still. I’ll fit the mail over your leather.",
        ][armor],
      );
      p.insertAdjacentHTML(
        "beforeend",
        `<div class="hero"><b>${armorNames[armor + 1]}</b><br>${armorPercent()}% → ${armorPercent() + 20}% damage reduction</div><p>${mailRings ? "One set of mail rings ready" : "You carry " + iron + " iron."}</p>`,
      );
      armorOrder(
        mailRings
          ? "Fit chainmail · Use rings"
          : "Stitch armor · " + (armor + 2) + " iron",
        "leather",
        mailRings ? 0 : armor + 2,
      );
      if (!mailRings && cargo.leather)
        armorOrder(
          "Stitch armor · 1 leather + " + (armor + 1) + " iron",
          "leather",
          armor + 1,
          1,
        );
    }
    rareOrder(
      "hide",
      "Stitch troll hide · +5% armor",
      () => armor > 0 && atLeatherBench(),
      armor,
    );
    offerGift(p, btn, near);
    btn(armor === 3 && !p.querySelector("button:enabled") ? "Farewell" :
      !atLeatherBench() || (armor === 2 && !mailRings) ? "I understand" : "Another time", close);
    return;
  }
  if (kind === "talk" && near === smith) {
    const cost = blade * 2;
    p.innerHTML = greeting("", "Voxjar · Blacksmith");
    if (!atForge()) {
      p.insertAdjacentHTML(
        "beforeend",
        "<p>“Meet me at Southwatch, south of Birch Hollow. Look for the hanging sword beside the trail. I work from dawn until seven in the evening, and both houses have beds if you arrive late.”</p>",
      );
      btn("Check supplies", () => menu("bag"));
    } else if (blade === 4)
      p.insertAdjacentHTML(
        "beforeend",
        "<p>King’s sword · Tier 4 · Fully restored</p>",
      );
    else if (blade >= 3)
      p.insertAdjacentHTML(
        "beforeend",
        "<p>“No finer edge than that. Keep it dry.”</p><p>Sword · Tier 3 · Fully upgraded</p>",
      );
    else {
      const tier = blade;
      p.insertAdjacentHTML(
        "beforeend",
        `<p>“I don’t care what the others say about you. Bring me ${cost} iron and a loaf of bread, and I’ll reforge your sword.”</p>
      <div class="hero"><b>Iron sword · Tier ${tier} → ${tier + 1}</b><br>${swordDamage(level, tier)} → ${swordDamage(level, tier + 1)} damage per strike</div>
      <p>You carry ${iron} iron and ${bread} bread.</p>`,
      );
      btn(
        "Forge sword · " + cost + " iron + 1 bread",
        () => {
          if (
            !paused ||
            !atForge() ||
            blade !== tier ||
            iron < cost ||
            bread < 1
          )
            return;
          iron -= cost;
          bread--;
          start();
          hitPending = false;
          cool = raise = 0;
          rig.reset();
          forging.begin(0, tier);
          hud();
          close();
        },
        iron < cost || bread < 1,
      );
    }

    if (armor === 2 && atForge()) {
      p.insertAdjacentHTML(
        "beforeend",
        mailRings
          ? `<p>“${people.label("Freyvox", "The leatherworker")} can fit those rings in Birch Hollow.”</p>`
          : `<p>“For ${people.label("Freyvox", "the leatherworker")}? Four iron will make enough rings for a shirt. Save your bread.”</p><p>You carry ` +
              iron +
              " iron.</p>",
      );
      if (!mailRings) armorOrder("Forge mail rings · 4 iron", "rings", 4);
    }
    rareOrder("king", "Reforge the king’s blade · Tier 4", atForge, blade);
    rareOrder("tooth", "Set troll tooth · Fang necklace", atForge, blade);
    offerGift(p, btn, near);
    btn(!atForge() ? "I understand" :
      blade >= 3 && !p.querySelector("button:enabled") ? "Farewell" : "Another time", close);
    return;
  }
  const warning =
    kind === "talk" && near ? woodWarning(near.id, timeOfDay,trolls.health) : "";
  if (kind === "talk" && near && trust <= 25) {
    const [, job] = stories[near.id];
    const reply = near.elder
      ? "I keep my counsel, stranger."
      : [
          "I’ve work to do. Let me be.",
          "I don’t know you well enough.",
          "Keep your questions for another day.",
          "We’ve only just met, stranger.",
        ][near.id % 4];
    const welcoming = first && people.firstSpeaker(stories[near.id][0]);
    const farewell = warning
      ? warning
      : welcoming ? "" : reply;
    p.innerHTML =
      greeting(`${first ? "" : job + " · "}${trust} trust`) +
      (farewell ? `<p>“${farewell}”</p>` : "");
    repairOption();
    btn(warning || welcoming ? "Farewell" : "I understand", close);
    return;
  }
  if (
    (kind === "memory" || kind === "names") &&
    near?.elder &&
    trust >= memoryTrust[0]
  ) {
    const name = stories[near.id][0];
    recollect(p, near.id, trust, name, kind, people.has("Voxgunn"));
    if (trust >= memoryTrust[memoryTrust.length-1]) {
      deeds.stats.story((near.id-10)*2 + Number(kind==="names"));
      persist();
    }
    btn("Back to " + name, () => menu("talk"));
  } else if (kind === "trace") {
    readTrace(p, site.source);
    if (site.source.knocks) audio.answerDoor();
  } else if (kind === "lore") {
    lore.show(p, site, near && stories[near.id][0]);
    if (near) btn("Back to " + stories[near.id][0], () => menu("talk"));
  } else if (kind === "relics") {
    const body = openSheet("Relics", [
      ["sword", swordDamage(level, blade) + " damage"],
      ["armor", armorPercent() + "% armor"],
      ["heart", "+" + 5 * charms.stones + " health"],
    ]);
    const choose = (filter) => menu("relics", filter);
    collection(
      body,
      charms,
      site,
      choose,
      (id) => {
        const slot = treasures[id].slot;
        if (!paused || !owns(id)) return;
        if (id === "whet") {
          if (charms.edge > elapsedDay) return;
          if (!--charms.whet) charms.owned.splice(charms.owned.indexOf(id), 1);
          charms.edge = elapsedDay + daySeconds;
        } else {
          charms[slot] = charms[slot] === id ? null : id;
          if (id === "silver") {
            relicTipTime = 0;
            $("relicTip").hidden = true;
          }
          healSeconds = quietSeconds = 0;
        }
        const scroll = body.scrollTop;
        hud();
        sound(520, 795, 0.17, 0.06);
        choose(site);
        p.querySelector(".sheetBody").scrollTop = scroll;
      },
      elapsedDay,
      dawnCount(elapsedDay),
    );
    resumeButton(
      p,
      btn("Back to inventory", () => menu("bag")),
    );
    return;
  } else if (
    kind === "heirloom" &&
    near?.elder &&
    trust >= 75 &&
    owns(site) &&
    tales[site]
  ) {
    p.innerHTML =
      "<h1>" +
      treasures[site].name +
      '</h1><div class="relicArt">' +
      miniature(site) +
      "</div><p>“" +
      tales[site] +
      "”</p><p>— " +
      villager(near.id) +
      "</p>";
    btn("Back to " + stories[near.id][0], () => menu("talk"));
  } else if (kind === "bag") {
    const body = openSheet("Inventory", [
      ["iron", iron + " iron"],
      ["people", trust + " trust"],
      ["blade", kills + " defeated"],
    ]);
    if(deeds.has("troll")&&!deeds.has("mount"))body.insertAdjacentHTML("beforeend","<p>Troll’s head · Face the hearth inside your restored cottage to mount it.</p>");
    const tailor = villager(16),
      smithName = villager(7),
      shieldMaker = villager(12);
    const durability = condition(shieldPoints, shieldTier);
    equipment(body, [
      {
        symbol: "sword",
        name: blade === 4 ? "King’s sword" : "Iron sword",
        tier: blade,
        stat: swordDamage(level, blade) + " damage per strike",
        info:
          blade >= 3
            ? "Fully upgraded"
            : `<b>Upgrade · ${blade * 2} iron + 1 bread</b><br>Visit ${people.label("Voxjar", "the blacksmith")} at Southwatch. Follow the trail south from Birch Hollow to the hanging sword.<br>06:00–19:00 · No trust needed`,
      },
      {
        symbol: "armor",
        name: armor
          ? armorNames[armor] + (armor < 3 ? " armor" : "")
          : "Unarmored",
        tier: armor,
        stat: armorPercent() + "% damage reduction",
        extra:
          armor === 0
            ? `<span class="maker">${tailor} · Birch Hollow</span>`
            : "",
        info:
          armor >= 3
            ? "Fully upgraded"
            : (armor < 2
                ? `<b>${armorNames[armor + 1]} · ${armor + 2} iron</b>`
                : mailRings
                  ? "Mail rings × 1 · Fitting included"
                  : "<b>Mail rings · 4 iron</b> · " +
                    smithName +
                    " in Southwatch<br>Fitting included") +
              `<br>${tailor} · East Birch Hollow · 06:00–19:00`,
      },
      {
        symbol: "board",
        name: shieldNames[shieldTier] + " shield",
        tier: shieldTier,
        stat: shieldPoints
          ? `Durability ${shieldPoints} / ${shieldCapacity[shieldTier]}`
          : "<strong class='broken'>Broken · Cannot block</strong>",
        extra: `<span class="gauge" data-wear="${$("block").dataset.wear}"><i style="width:${durability}%"></i></span>`,
        info:
          (shieldTier === 1
            ? "Standard block cost"
            : (shieldTier - 1) * 20 + "% less stamina per block") +
          (damaged ? "<br><b>Repair · 1 iron + 1 bread</b>" : "") +
          (shieldTier < 3
            ? `<br>Upgrade · ${shieldTier * 2} iron + ${shieldTier} bread · ${shieldTrust} trust`
            : "<br>Fully upgraded") +
          `<br>${shieldMaker} · Stone Bay · 06:00–19:00`,
      },
    ]);
    const consume = (i) => {
      if (!paused) return;
      close();
      use(i);
      persist();
    };
    const supplies = [
      ["Bread", "bread", bread, 25, () => consume(1)],
      ["Tonic", "horn", tonic, tonicHealth(), () => consume(2)],
    ];
    if (fish)
      supplies.push([
        "Salt fish",
        "fish",
        fish,
        20,
        () => {
          fish--;
          hp = min(maxHealth(level), hp + 20);
          hud();
          close();
          sound(430, 660, 0.15);
          note("Ate salt fish");
        },
      ]);
    if (gifts.hearth)
      supplies.push([
        "Hearth tonic",
        "hearth",
        gifts.hearth,
        maxHealth(level),
        () => {
          if (!paused || !gifts.hearth || hp >= maxHealth(level)) return;
          gifts.hearth--;
          hp = maxHealth(level);
          rig.drink();
          hud();
          close();
          sound(455, 840, 0.25);
          note("Hearth tonic · Full health");
        },
      ]);
    provisions(body, supplies, hp >= maxHealth(level));
    body.insertAdjacentHTML("beforeend", "<h2>Trade goods</h2>" + purse(cargo));
    slotsRow(body, charms, (slot) => menu("relics", slot));
    const all = btn("All relics & materials · " + charms.owned.length, () =>
      menu("relics"),
    );
    body.append(all);
    if (gifts.kept.length) {
      body.insertAdjacentHTML("beforeend", "<h2>Elder keepsakes</h2>");
      for (const id of gifts.kept) {
        const [title, story] = keepsakes[id];
        body.insertAdjacentHTML(
          "beforeend",
          '<details class="kept"><summary>' +
            icon(keepsakeArt[id]) +
            title +
            "</summary><p>" +
            story +
            "</p></details>",
        );
      }
    }
    if (sea.state.island)
      body.insertAdjacentHTML(
        "beforeend",
        `<p>${sea.resident(0)} · ${sea.state.trust[0]} trust<br>${sea.resident(1)} · ${sea.state.trust[1]} trust</p>`,
      );
    if(sea.state.key===true)body.insertAdjacentHTML("beforeend","<p>Heavy brass key · Skarvik</p>");
    if (sea.state.taken & 4)
      body.insertAdjacentHTML(
        "beforeend",
        "<p>Three pieces of grave silver</p>",
      );
    if (sea.state.taken & 8)
      body.insertAdjacentHTML(
        "beforeend",
        "<p>Barrow vambrace equipped · +5% armor</p>",
      );
    resumeButton(p, btn("Close", close));
    return;
  } else if (kind === "talk" && near?.elder) {
    p.innerHTML = greeting(
      (first ? "" : role(near.id) + " · ") + trust + " trust",
    );
    if (near === ketvox) {
      rareOrder(
        "bone",
        "Bind shield with giant’s bone",
        () => trust >= shieldTrust && atShieldBench(),
        shieldTier,
      );
      if (trust >= shieldTrust)
        btn(
          shieldTier === 3
            ? "Iron-bound shield · Fully upgraded"
            : "Upgrade shield",
          () => menu("shield"),
        );
      else
        p.insertAdjacentHTML(
          "beforeend",
          "<p>Shield upgrades require 50 trust.</p>",
        );
      repairOption();
    }
    offerGift(p, btn, near);
    const guidance =
      trust >= elderTrust ? counsel(near.id, patrol, player, people) : null;
    if (!guidance) {
      p.insertAdjacentHTML(
        "beforeend",
        "<p>“First show me how you treat the folk here. Keep our stores safe and the vermin out of the grain.”</p><p>Earn " +
          elderTrust +
          " trust to hear my counsel.</p>",
      );
      if (trust < memoryTrust[0])
        p.insertAdjacentHTML(
          "beforeend",
          "<p>“I’ve seen your face on the Jarl’s boards. I won’t speak of Ashwick. Not yet.”</p>",
        );
    } else {
      const [first] = guidance;
      p.insertAdjacentHTML("beforeend", "<p>“" + first + "”</p>");
    }
    if (trust >= 75)
      for (const id of Object.keys(tales)) {
        if (owns(id))
          btn("Show " + treasures[id].name, () => menu("heirloom", id));
      }
    if (trust >= memoryTrust[0]) {
      btn("Ask about Ashwick", () => menu("memory"));
      btn("What does Vox mean?", () => menu("names"));
    }
    if (guidance) {
      const [, second, report] = guidance;
      btn("Ask about the roads", () => menu("counsel", { second, report }));
      btn("Tell me a tale", () => menu("lore", lore.sites[near.town]));
    }
  } else if (kind === "counsel" && near?.elder && trust >= elderTrust) {
    p.innerHTML =
      "<h1>" +
      stories[near.id][0] +
      "</h1><p>“" +
      site.report +
      "”</p><hr><p>" +
      site.second +
      "</p>";
    btn("Back to " + stories[near.id][0], () => menu("talk"));
  } else if (kind === "talk" && near) {
    let a = near,
      [, job, msg] = stories[a.id];
    p.innerHTML =
      greeting((first ? "" : job + " · ") + trust + " trust") +
      "<p>“" +
      msg +
      "”</p>";
    if (!offerGift(p, btn, a) && trust >= 50)
      p.insertAdjacentHTML(
        "beforeend",
        '<p class="welcome">“' +
          ((a.id + dawnCount(elapsedDay)) % 3 !== 0 && homeRemark(home.built, a.id) || [
            "Rope-Cutter, there’s a place for you by the fire. Look for blue wool on the cut hemp.",
            "My mother came through that gate. She still sets a bowl for you, Rope-Cutter.",
            "Call out ‘Rope-Cutter’ here and the children will come running to meet you.",
            "The Jarl can keep his silver. You’ll always have a roof here, Rope-Cutter.",
            "There’s a seat by the fire for you, Rope-Cutter.",
          ][a.town]) +
          "”</p>",
      );
    if (a.town !== 4)
      btn("Tell me a tale", () => menu("lore", lore.sites[a.town]));
  } else if (kind === "dead") {
    p.innerHTML =
      "<h1>You fell</h1>" +
      summary +
      "<p>" +
      kills +
      " raiders defeated<br>" +
      life.defenses +
      " raids stopped · " +
      trust +
      " trust</p>";
    btn("Main menu", showTitle);
    btn("Return to Raven’s Rest", () => enterGame(snapshot()));
    return;
  } else {
    const body = openSheet("Paused", [
      ["blade", kills + " Vikings defeated"],
      ["board", life.defenses + " raids stopped"],
    ]);
    const restart = btn("Update & restart", restartForUpdate);
    restart.id = "pauseUpdate";
    restart.hidden = !pendingRelease;
    body.prepend(restart);
    const actions = document.createElement("div");
    actions.className = "pauseActions";
    body.append(actions);
    if (!working())
      actions.append(
        action(
          btn("Island map", () => menu("atlas")),
          "map",
        ),
      );
    body.insertAdjacentHTML("afterbegin", deeds.title());
    if (!working()) {
      const book = btn("Deeds", () => menu("deeds"));
      book.insertAdjacentHTML("beforeend", '<span class="deedPercent">' + deeds.percent() + '%</span>');
      actions.append(book);
      const pages = btn("Whispers", () => menu("whispers"));
      pages.insertAdjacentHTML("afterbegin", feather);
      actions.append(pages);
    }
    actions.append(
      action(
        btn(store?.available ? "Save & quit" : "Main menu", showTitle),
        "exit",
      ),
    );
    body.insertAdjacentHTML("beforeend", "<h2>Settings</h2>");
    p.insertAdjacentHTML(
      "beforeend",
      `<details><summary>How to play</summary>
      <p>After the first repair at Rope’s End, stand beside your own bed and tap Rest until dawn or press R. Wake at 06:00 with full health and stamina for free.</p>
      <p>Push the stick halfway to walk or to the rim to run. Drag to look. Tap the sword to cut, hold to alternate swings, or hold the shield to block. Block as the gold bar fills and counter while the enemy’s shield is down. Jarls swing twice if their first blow lands.</p>
      <p>Explore the island at your own pace. Patrols return on distant roads. Most are your level or lower. Each level gives you 10 health and 3 damage.</p>
      <p>Blocks wear down your shield. The guard ring turns yellow at 50% and red at 20%. At zero you can’t block. The shield maker in Stone Bay repairs any tier for 1 iron and 1 bread from 06:00 to 19:00.</p>
      <p>At 50 trust, bring iron and bread to the blue shield bench in Stone Bay from 06:00 to 19:00. Reinforced oak saves 20% stamina per block and iron-bound saves 40%.</p>
      <p>Visit the blacksmith at Southwatch, south of Birch Hollow, from 06:00 to 19:00. Vikings keep clear of the forge. Bring iron and a loaf for each sword upgrade.</p><p>Look for the stretched hide in eastern Birch Hollow. The leatherworker stitches leather for 2 iron and hardens it for 3. The smith forges mail rings for 4 iron. Fitting is free.</p>
      <p>The Last Troll hunts only in the Deepwood north of Ashwick and Crowstone, from 18:00 to 06:00. He stops at the forest edge. His wounds last from night to night.</p>
      <p>Stay within earshot to catch a conversation. Pause and open Whispers to reread what you’ve heard or replay spoken exchanges.</p>
      <p>Look for camps off the roads. Distracted Vikings let you get closer. A warning horn can bring another hunter.</p>
      <p>${sea.state.introduced ? "The ferryman moors at Raven’s Rest around noon or dusk. " + (sea.freePassage ? "Jayvox will row you for free for the rest of your life." : "Round trips cost 8 hacksilver at 50 trust, 6 at 70, 4 at 85 and 2 at 100. Returning is always free.") + " Tip 2 hacksilver for 1 village trust once per dawn." : "At Ember Cove, east of Eagle’s Peak, an elder smokes beside the shore fire. He shares his story at level 5 with at least 85 village trust."}</p>
 <p>South of Raven’s Rest, the road bends west toward Birch Hollow. Look for an abandoned cottage by the water. Gather 4 timber and 1 iron to make a shelter and unlock free rest. Choose the other 15 projects in any order. Set aside materials at the cottage, or take them back before building. Look for cut logs, rock piles, bright ore and seed pouches. Tap Gather or press E. Supplies return at dawn. Barley and fishing creels produce food even while the game is closed.</p>
 <p>The Jarl’s men know you as the Rope-Cutter. Look for cut rope bound with blue wool on the hall posts. More families put it out as trust grows. The elders remember Ashwick.</p>
      <p>Village elders share local knowledge and news of nearby Vikings at ${elderTrust} trust. Each village has its own Norse tale. Face the painted carving on the north hall beside the main street, or ask a friendly villager to tell it.</p>
      <p>A villager you hit refuses to help until dawn (06:00). Only their personal trust drops, by 15 for elders and women or 5 for other men.</p>
      <p>Defeat a Viking for 3 trust. Look down and slash rats or snakes for 1 trust each. A label appears when they’re in reach.</p>
      <p>Listen for villagers calling out danger. Foxes, shore crabs and wasp nests earn 1 trust. Wild boars, wolves and giant spiders earn 2. A bear earns 4. Face a charging animal with your shield raised. Deer, rabbits and squirrels are harmless.</p>
      <p>Equip one ring, necklace and cloak in Inventory. Choose All relics & materials to use a whetstone or check a rare find. At 75 trust, show Cut Rope relics to village elders.</p>
      <p>Walk close to glowing loot to collect it. Vikings, the Last Troll and Viking crates drop hacksilver. A hacksilver icon marks nearby merchants. Choose Shop to buy or sell at 26 trust. Tap a locked Shop to see why it’s closed. Higher trust brings better prices. Breaking a village crate costs ${crateCost} trust, even when empty. Village workers and Viking camp hands rebuild broken crates during the day. Rebuilt crates stay empty. Red crates with crossed axes at Viking camps cost no trust but have a 25% chance of an ambush. The red warning below the compass shows the direction and distance of an approaching Viking. Aim at a hanging fish in Raven’s Rest to steal it for ${fishCost} trust. Eat it from your satchel for 20 health. The rack refills at dawn.</p>
      <p>Protect food chests during raids for ${defenseXP} bonus XP and 15 extra trust. A day lasts five minutes. You start with zero trust. Workers share stories above 25 trust and may offer a gift at 30. Elders may share keepsakes or healing tonics at 95 trust. Up to three gifts refresh at dawn after 90 seconds of active play.</p>
      <p>WASD walk · Hold V to run · Mouse aim · Left click strike · Hold right click to guard · M map · Arrows look · Space strike · Shift guard · E talk or read · F shop · I inventory · 7 bread · 8 tonic (also 2 / 3) · Esc pause</p></details>`,
    );
  }
  if (warning)
    p.querySelector("hr")?.insertAdjacentHTML(
      "afterend",
      '<p class="welcome">“' + warning + "”</p>",
    );
  if (kind === "pause") {
    const body = p.querySelector(".sheetBody");
    const settings = document.createElement("div");
    settings.id = "settings";
    settings.setAttribute("role", "group");
    settings.setAttribute("aria-label", "Graphics quality");
    settings.innerHTML = "<p>Graphics quality</p>";
    profiles.forEach((name, index) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.setAttribute("aria-pressed", index === world.level);
      b.onclick = () => {
        world.setLevel(index);
        requestPaint();
        refreshOptions();
      };
      settings.append(b);
    });
    body.append(settings);
    const lens = btn("Depth of field & motion blur", () => {
      world.toggleLens();
      requestPaint();
      refreshOptions();
    });
    const soundButton = btn("Sound", () => {
      audio.toggle();
      refreshOptions();
    });
    function refreshOptions(save = true) {
      settings
        .querySelectorAll("button")
        .forEach((b, i) => b.setAttribute("aria-pressed", i === world.level));
      lens.textContent = "Depth of field & motion blur";
      toggle(lens, world.lens);
      soundButton.textContent = audio.muted ? "Sound off" : "Sound on";
      toggle(soundButton, !audio.muted);
      if (save) persist();
      status.className = store.available ? "saveInfo" : "warning";
      status.textContent = store.available
        ? "Saved on this device · " +
          new Date(store.current.savedAt).toLocaleTimeString()
        : "Autosave unavailable. Download a backup before you close the game.";
    }
    const guide = p.querySelector("details");
    guide.className = "guide";
    action(guide.querySelector("summary"), "book");
    const backup = action(
      btn("Download backup", () => store.download()),
      "backup",
    );
    backup.className = "backup";
    const status = document.createElement("div");
    body.append(lens, soundButton, guide, backup, status);
    refreshOptions(false);
    resumeButton(p, btn("Resume", close));
  } else if (near && conversationMenus.has(kind)) {
    btn(near.elder
      ? trust >= elderTrust ? "Until we meet again" : "I understand"
      : "Farewell", close);
  } else btn("Close", close);
}
$("pause").onclick = () => menu("pause");
$("bag").onclick = () => menu("bag");
// At the dock, looking at the fisherman takes priority over the mooring.
function passagePrompt() {
  const focus = sea.focus;
  if (near && (focus?.locked || focus?.ferry) && pitch > -0.4) {
    const x = near.x - player.x, z = near.z - player.z;
    if (x * sin(yaw) - z * cos(yaw) > 0.94 * hypot(x, z)) return null;
  }
  return focus;
}
function interact() {
  if (paused || working() || pub.drinking) return;
  const special=pub.focus(yaw,home);
  if (!$("talk").hidden) resumePlay();
  if(special){
    if(cool>0)return;
    start();
    if(special==="Buy a drink")return menu("pub");
    deeds.mark("mount");audio.tone(185,66,.34);note("Trophy mounted · The Last Troll");persist();return;
  }
  if (sea.state.ride) return;
  if (passagePrompt()) return menu("passage");
  if (fishTarget && fishTarget === aimFish()) {
    start();
    spoils.spawn("fish", 1, fishTarget, true);
    deeds.mark("fish");
    setFish(takenFish | fishTarget.bit);
    fishTarget = null;
    $("talk").hidden = true;
    audio.brush(1100, 210, 0.18, 0.12);
    loseTrust(fishCost, "Stole 1 salt fish");
    return;
  }
  if (near) menu("talk");
  else if (
    resourceTarget &&
    resources.focus(yaw, pitch) === resourceTarget &&
    resources.take(resourceTarget)
  ) {
    start();
    spoils.spawn(
      resourceTarget.kind,
      resourceTarget.count,
      resourceTarget,
      true,
    );
    resourceTarget = null;
    $("talk").hidden = true;
    persist();
  } else if (homePrompt(home, player)) menu("home");
  else if (carving?.mourner) {
    if (memorial.focus(yaw)) menu("mourner");
  }
  else if (carving) menu(carving.source ? "trace" : "lore", carving);
}
$("talk").onclick = interact;
const shopButton = $("shop");
shopButton.innerHTML = miniature("hacksilver") +
  '<svg class="shopLock" aria-hidden="true" viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="M4 7V5a4 4 0 0 1 8 0v2h2v8H2V7zm2 0h4V5a2 2 0 0 0-4 0zm1 3v3h2v-3z"/></svg>Shop' +
  (navigator.maxTouchPoints ? "" : " · F");
function shopLock(a, safe = !a.alarm && life.raid?.town !== a.town) {
  if (a.personalTrust < 100) return "Shop unavailable until dawn";
  if (trust <= 25) return "Shop requires 26 trust";
  return safe ? "" : "Shop unavailable during danger";
}
function updateShop(a) {
  const hidden = !a || !merchants[a.id];
  if (shopButton.hidden !== hidden) shopButton.hidden = hidden;
  if (hidden) return;
  const label = shopLock(a) || "Shop";
  if (shopButton.getAttribute("aria-label") !== label) {
    shopButton.setAttribute("aria-label", label);
    shopButton.setAttribute("aria-disabled", String(label !== "Shop"));
  }
}
function openShop() {
  if (paused || !hp || working() || passagePrompt() || sea.state.ride ||
      shopButton.hidden || !near || !merchants[near.id]) return;
  const reason = shopLock(near);
  if (reason) return note(reason);
  menu("trade");
}
shopButton.onclick = openShop;
[...$("belt").children].forEach((e, i) => (e.onclick = () => use(i)));
function press(id, fn, up) {
  let b = $(id);
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    fn();
  };
  b.onlostpointercapture = up;
}
press(
  "attack",
  () => {
    holding = true;
    strike();
  },
  () => (holding = false),
);
press(
  "block",
  () => {
    startGuard();
  },
  () => (guard = false),
);
function joy(e) {
  let rect = $("stick").getBoundingClientRect(),
    w = rect.width / 2,
    x = e.clientX - rect.left - w,
    y = e.clientY - rect.top - w,
    distance = hypot(x, y),
    n = max(w * 0.55, distance);
  // A broad walking band and separate thresholds prevent speed flicker.
  stickRun = distance >= w * (stickRun ? 0.76 : 0.92);
  stickX = x / n;
  stickY = -y / n;
  $("nub").style.transform =
    "translate(" + stickX * w * 0.56 + "px," + -stickY * w * 0.56 + "px)";
}
press(
  "stick",
  () => {},
  () => {
    stick = null;
    stickX = stickY = 0;
    stickRun = false;
    $("stick").classList.remove("running");
    $("nub").style.transform = "";
  },
);
$("stick").onpointerdown = (e) => {
  start();
  stick = e.pointerId;
  $("stick").setPointerCapture(stick);
  joy(e);
};
// Only a real mouse gesture should opt into pointer lock on hybrid devices.
const viewCanvas = r.domElement;
let mouseMode = false,
  mouseShield = false;
addEventListener(
  "pointerdown",
  (e) => {
    mouseMode = e.pointerType === "mouse";
    if (!mouseMode) unlockMouse();
  },
  true,
);
function captureMouse() {
  if (!mouseMode || paused || document.pointerLockElement === viewCanvas)
    return;
  // Browsers can deny capture after Escape or in embedded previews.
  // Relative movement over the canvas still works in that case.
  viewCanvas.requestPointerLock?.()?.catch(() => {});
}
function unlockMouse() {
  if (document.pointerLockElement === viewCanvas) document.exitPointerLock();
}
document.addEventListener("pointerlockchange", () => {
  const locked = document.pointerLockElement === viewCanvas;
  const wasLocked = document.body.classList.contains("mouseAim");
  document.body.classList.toggle("mouseAim", locked);
  if (locked && (paused || !mouseMode)) unlockMouse();
  if (!locked && wasLocked && mouseMode && active && !paused) menu("pause");
});
viewCanvas.onmousemove = (e) => {
  if (paused || working() || !active || !mouseMode) return;
  yaw += e.movementX * 0.004;
  pitch = clamp(pitch - e.movementY * 0.004, -1.1, 1.1);
};
// Mouse events report each button independently, even when both are down.
viewCanvas.onmousedown = (e) => {
  if (
    paused ||
    working() ||
    !active ||
    !mouseMode ||
    (e.button !== 0 && e.button !== 2)
  )
    return;
  e.preventDefault();
  captureMouse();
  if (e.button === 2) {
    mouseShield = startGuard();
  } else if (!mouseShield) {
    holding = true;
    strike();
  }
};
addEventListener("mouseup", (e) => {
  if (e.button === 0 && mouseMode) holding = false;
  if (e.button === 2 && mouseShield) {
    mouseShield = false;
    guard = !!keys.shift && shieldPoints > 0;
  }
});
viewCanvas.onpointerdown = (e) => {
  if (paused || working() || e.pointerType === "mouse") return;
  r.domElement.setPointerCapture(e.pointerId);
  look = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    path: 0,
  };
};
onpointermove = (e) => {
  if (paused) return;
  if (e.pointerId === stick) joy(e);
  if (look && look.id === e.pointerId) {
    let dx = e.clientX - look.x,
      dy = e.clientY - look.y;
    look.path += abs(dx) + abs(dy);
    look.x = e.clientX;
    look.y = e.clientY;
    yaw += dx * 0.006;
    pitch = clamp(pitch - dy * 0.004, -1.15, 1.02);
  }
};
onpointerup = onpointercancel = (e) => {
  if (look?.id === e.pointerId) {
    if (look.path < 6 && e.type === "pointerup") strike();
    look = null;
  }
  if (e.type === "pointercancel" && e.pointerType === "mouse") release();
};
oncontextmenu = (e) => e.preventDefault();
onkeydown = (e) => {
  if (!$("landing").hidden) return;
  let k = e.key.toLowerCase();
  if (e.repeat || (working() && k !== "escape")) return;
  if (k === "m" && hp) {
    if (dismissAtlas) close();
    else if (!paused) menu("atlas");
    return;
  }
  if (k === "escape" || k === "i") {
    if (hp) paused ? close() : menu(k === "i" ? "bag" : "pause");
    return;
  }
  if (paused) return;
  keys[k] = 1;
  if (k === "e") interact();
  if (k === "r") rest();
  if (k === " ") strike();
  if (k === "shift") startGuard();
  if (!e.altKey && !e.ctrlKey && !e.metaKey) {
    if (k === "f") openShop();
    const digit = /^(?:Digit|Numpad)([12378])$/.exec(e.code)?.[1] ?? k;
    if (digit === "7" || digit === "8") {
      e.preventDefault();
      use(digit === "7" ? 1 : 2);
    } else if (/^[123]$/.test(digit)) use(+digit - 1);
  }
  if ("wasd".includes(k)) start();
};
onkeyup = (e) => {
  delete keys[e.key.toLowerCase()];
  if (e.key === "Shift") guard = mouseShield && shieldPoints > 0;
};
function background() {
  release();
  // Reset the journal's highlighted verse if tab suspension stops its audio.
  if (paused) $("panel").querySelector('.whReplay[aria-pressed="true"]')?.click();
  if (active && !paused) menu("pause");
}
onblur = background;
function suspendFrames() {
  stopProductionClock();
  background();
  if (scheduled !== null) cancelAnimationFrame(scheduled);
  scheduled = null;
}
function returnToPage() {
  if (document.hidden) return;
  if (!booted) {
    scheduleFrame();
    return;
  }
  restartClock();
  if (paused) refreshProduction($("panel"), home);
  if (!restoration.active) showCottage(home);
  requestPaint();
}
addEventListener("pagehide", suspendFrames);
addEventListener("pageshow", (e) => {
  if (e.persisted) returnToPage();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspendFrames();
  else returnToPage();
});
let marks = [];
for (let i = 0; i < 72; i++) {
  let e = document.createElement(i % 9 ? "i" : "b");
  if (i % 9 === 0)
    e.textContent = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][i / 9];
  $("scale").append(e);
  marks.push(e);
}
let point = new T.Vector3();
// The elite shield covers the front until the axe falls. A block buys extra
// time to counter, and moving around a committed swing bypasses the shield.
const hasGuard = (a) => (a.rank.style ?? a.rank.level) >= 4;
function shieldsFront(a) {
  if (
    a.friend ||
    !hasGuard(a) ||
    !a.awake ||
    a.siege ||
    a.wait > 0 ||
    a.recovery > 0
  )
    return false;
  if (!a.wind) return true;
  const dx = player.x - a.x,
    dz = player.z - a.z;
  return dx * sin(a.attackYaw) + dz * cos(a.attackYaw) > 0.6 * hypot(dx, dz);
}
// Shoulder and wrist rotate independently. The tip stays clear of the head on
// the backswing and crosses the player's guard only at the end of the chop.
function pose(a, walking, angle, dt) {
  const { group, parts, size, wind, recovery, hit, friend } = a;
  const windTime = a.rank?.wind;
  a.step = walking ? a.step + dt * (a.fleeing ? 13 : 9) : 0;
  const step = sin(a.step);
  const lift =
    wind > 0
      ? sw(windTime - wind, 0, windTime - 0.35) * (1 - sw(0.25 - wind, 0, 0.25))
      : 0;
  const chop = wind > 0 ? sw(0.26 - wind, 0, 0.26) : sw(recovery, 0, 0.46);
  const lunge = wind > 0 ? chop : sw(recovery, 0.07, 0.43);
  const flinch = sin((pi * hit) / 0.29);
  const turn = wind > 0 || recovery > 0.28 ? a.attackYaw : angle;
  const push = lunge * 0.25 - 0.12 * lift - 0.08 * flinch;
  a.y += (ground(a.x, a.z) - a.y) * min(1, dt * 14);
  group.position.set(
    a.x + sin(turn) * push,
    a.y + 0.033 * abs(step) - 0.065 * lift,
    a.z + cos(turn) * push,
  );
  group.rotation.set(
    0.12 * lunge - 0.09 * lift - 0.19 * flinch,
    turn + 0.16 * lift - 0.13 * chop,
    0.06 * lift - 0.035 * chop + 0.055 * flinch * a.side,
    "YXZ",
  );
  parts.left.rotation.x = step * 0.49 - 0.28 * lunge;
  parts.right.rotation.x = -step * 0.49 + 0.28 * lunge;
  parts.body.position.y = 0.075 * sin(t * 2 + a.homeX);
  // Keep the raised axe in front of the horn tips, even during a flinch.
  const horned = a.rank?.horns;
  const sway = (0.17 * step - 0.21 * flinch) * (horned ? 1 - lift : 1);
  parts.arm.rotation.set(
    -0.08 + sway - (horned ? 1.86 : 2.24) * lift - 0.46 * chop,
    0.21 * lift - 0.14 * chop,
    -0.06 - 0.31 * lift - 0.04 * chop,
  );
  parts.off.rotation.set(
    -0.07 + 0.34 * lift + 0.21 * chop - 0.12 * flinch,
    0,
    0.06 + 0.21 * lift,
  );
  if (!friend) {
    parts.axe.rotation.set(
      1.93 * lift + 2.04 * chop,
      0.09 - 0.22 * chop,
      0.16 * lift - 0.87 * chop,
    );
    parts.shield.rotation.set(-0.18 * lift, 0.06 + 0.34 * lift, -0.18 * chop);
    if (hasGuard(a)) {
      a.brace = T.MathUtils.damp(a.brace || 0, shieldsFront(a) ? 1 : 0, 16, dt);
      parts.off.rotation.x -= 0.84 * a.brace;
      parts.off.rotation.y -= 0.78 * a.brace;
      parts.shield.rotation.x += 0.76 * a.brace;
      parts.shield.rotation.y += 0.64 * a.brace;
    }
    a.trace(
      parts.axe,
      (wind > 0 && wind < 0.26) || recovery > 0.4,
      axeBase,
      axeTip,
      dt,
    );
  }
}
function raiderAI(a, d, dx, dz, face, dt) {
  if (inYard(player.x, player.z)) return false;
  if (!a.awake && d >= 10) return false;
  const seen = clear(a, 0.06);
  if (d < 10 && seen) a.awake = true;
  if (!a.awake) return false;
  if (!a.pub && seen && d < 10) band.recognize(a, elapsedDay, d);
  const { rank } = a;
  if (d > 4 || !seen) a.followUp = false;
  if (a.wind > 0) {
    let old = a.wind;
    a.wind = max(0, a.wind - dt);
    if (old > 0.26 && a.wind <= 0.26) audio.brush(1000, 115, 0.31, 0.24, 0.1);
    if (a.wind === 0) {
      a.wait = rank.wait;
      a.recovery = 0.46;
      const second = a.followUp;
      a.followUp = false;
      const aligned = (dx * sin(a.attackYaw) + dz * cos(a.attackYaw)) / d;
      if (d < 3.22 && seen && aligned > 0.7) {
        const cost = blockCost(min(17, 9 + (rank.level - 1) * 2), shieldTier);
        if (guard && shieldPoints > 0 && face > 0.12 && energy >= cost) {
          deeds.stats.add("wall");
          blockImpact(cost, rank.level >= 4 ? 2 : 1);
          if (rank.level >= 3) a.wait += 0.65;
          parried = 0.26;
          impact = 0.19;
          shieldSparks(16);
        } else {
          const before = hp;
          takeDamage(rank.damage);
          if (rank.name === "Jarl" && !second) {
            a.followUp = true;
            a.wait = 0.46;
          }
          hurt.hit(
            before,
            hp,
            maxHealth(level),
            -(dx * cos(yaw) + dz * sin(yaw)) / d,
            a.side,
          );
          hud();
          if (!hp) menu("dead");
        }
      }
    }
  } else if (d > 26) {
    a.navigation = null;
    a.awake = false;
  } else if (a.recovery <= 0 && (rank.level >= 3 || a.hit < 0.11)) {
    if (d > spacing(a) + 0.19 || !seen) {
      return steer(
        a,
        player.x,
        player.z,
        dt,
        rank.speed,
        spacing(a) + 0.19,
        seen,
      );
    }
    a.navigation = null;
    if (a.wait <= 0 && (rank.level >= 3 || a.hit <= 0)) {
      a.wind = rank.wind;
      a.attackYaw = Math.atan2(dx, dz);
    }
  }
  return false;
}

const directions = [
  "Ahead",
  "Front right",
  "Right",
  "Rear right",
  "Behind",
  "Rear left",
  "Left",
  "Front left",
];
const threat = $("threat"),
  arc = $("bearing"),
  heading = $("threatDir"),
  rangeLabel = $("threatRange");
function warnOfVikings() {
  let monster = false;
  let nearest = charms.necklace === "raven" ? 18 : 12,
    angle = 0,
    found = false;
  if (started && hp && !sea.state.ride && !inYard(player.x, player.z)) {
    const island = sea.state.island;
    for (const a of island ? sea.actors : pub.hostile&&pub.crowd?[...patrol,...pub.crowd]:patrol) {
      if (
        island
          ? a.name !== "Hunter" || !a.alert || !a.active || a.hp <= 0 || a.drop > 0
          : !a.awake || a.life <= 0 || a.withdraw || a.boarding || a.siege
      )
        continue;
      const dx = a.x - player.x,
        dz = a.z - player.z;
      const distance = hypot(dx, dz);
      if (distance > nearest) continue;
      const bearing = Math.atan2(dx, -dz) - yaw;
      // A close enemy already under the crosshair has a charge meter.
      // Keep warning about an unseen flanker instead.
      if (distance < 5 && cos(bearing) > 0.94 && (island || !a.tag.hidden))
        continue;
      angle = bearing;
      nearest = distance;
      found = true;
    }
  }
  const giant = trolls.actor;
  if (started && hp && giant.life > 0 && giant.awake) {
    const dx = giant.x - player.x,
      dz = giant.z - player.z,
      d = hypot(dx, dz);
    const bearing = Math.atan2(dx, -dz) - yaw;
    if (d <= (found ? nearest : 16) && !(d < 5 && cos(bearing) > 0.94)) {
      found = monster = true;
      angle = bearing;
      nearest = d;
    }
  }
  if (found) {
    const name = monster ? "Troll" : "Viking";
    if ($("threatKind").textContent !== name)
      $("threatKind").textContent = name;
  }
  if (threat.hidden === found) threat.hidden = !found;
  if (!found) return;
  const degree = ((Math.round((angle * 180) / pi) % 360) + 360) % 360;
  const direction = directions[Math.round(degree / 45) % 8];
  const meters = Math.max(1, Math.round(nearest)) + " m";
  if (heading.textContent !== direction) heading.textContent = direction;
  if (rangeLabel.textContent !== meters) rangeLabel.textContent = meters;
  const turn = "rotate(" + degree + "deg)";
  if (arc.style.transform !== turn) arc.style.transform = turn;
}
function update(dt) {
  goodbye.restore();
  whispers.unpose();
  t += dt;
  if (sea.state.payment) {
    view.visible = false;
    $("hud").classList.add("atSmith");
    if (!sea.pay(dt, t)) {
      world.update(t, timeOfDay, dt, charms.necklace === "night");
      return;
    }
    view.visible = true;
    $("hud").classList.remove("atSmith");
    release();
    dt = 0;
  }
  if(sea.reuniting){
    if(!sea.reunion(dt,t)){
      world.update(t,timeOfDay,dt,charms.necklace==="night");
      return;
    }
    view.visible=true;
    release();
    hud();
    dt=0;
  }
  if (restoration.active) {
    fx.update(dt);
    const done = restoration.tick(dt);
    if (!done) {
      world.update(t, timeOfDay, dt, charms.necklace === "night");
      return;
    }
    release();
    hud();
    dt = 0;
  }
  if(pub.drinking){holding=guard=queuedCut=hitPending=false;}
  // Pause world simulation during the handoff. The same fixed clock drives
  // the smith, particles and lighting. Only the last frame grants the tier.
  if (forging.active) {
    fx.update(dt);
    const done = forging.tick(dt, t, player, eye, yaw, pitch);
    // Return the restored board in the left hand, including after a break.
    if (forging.shieldWork && forging.elapsed > 6.36) {
      wearMarks.visible = false;
      rig.animate(dt, attackDuration, ratio, 1, false, false, 0, bob, t, 0);
    }
    world.update(t, timeOfDay, dt, charms.necklace === "night");
    if (!done) return;
    const { shieldWork, craft } = forging;
    forging.reset();
    if (recipes[craft]) {
      forgeTreasure(charms, craft);
      if (craft === "king") {
        blade = 4;
        updateBlade();
      }
      if (craft === "bone") {
        shieldPoints = shieldCapacity[shieldTier];
        refreshShield();
        equipShield(shieldTier);
      }
    } else if (craft === "rings") mailRings = true;
    else if (craft === "leather") {
      armor++;
      mailRings = false;
    } else if (shieldWork) {
      if(craft==="mend")deeds.mark("mend");
      if (!craft) shieldTier++;
      shieldPoints = shieldCapacity[shieldTier];
      refreshShield();
      equipShield(shieldTier);
    } else {
      blade++;
      updateBlade();
    }
    release();
    hud();
    note(
      recipes[craft]
        ? treasures[recipes[craft]].name + " · Ready"
        : craft === "rings"
          ? "Mail rings · " + villager(16) + " · Birch Hollow"
          : craft === "leather"
            ? armorNames[armor] + " · " + armorPercent() + "% protection"
            : shieldWork
              ? "Ketvox · " +
                shieldNames[shieldTier] +
                (craft === "mend" ? " repaired · 100%" : " shield")
              : "Voxjar reforged your sword · Tier " + blade,
    );
    persist();
    dt = 0;
  }
  if (noticeTime > 0 && (noticeTime -= dt) <= 0) $("notice").textContent = "";
  if (rewardTime > 0 && (rewardTime -= dt) <= 0) $("reward").hidden = true;
  deeds.celebrate(dt, rewardTime > 0 || relicTipTime > 0 || sea.state.ride, $("milestone"), audio);
  const away = sea.state.island || sea.state.ride;
  if (sea.state.ride) guard = holding = queuedCut = false;
  const previousCool = cool;
  cool = max(0, cool - dt);
  if (
    previousCool > attackDuration - cutStart &&
    cool <= attackDuration - cutStart
  )
    audio.brush(2070, 210, 0.216, 0.208, 0.064);
  impact = max(0, impact - dt);
  parried = max(0, parried - dt);
  raise = clamp(raise + dt * (guard ? 5.25 : -4.4), 0, 1);
  fx.update(dt);
  const recoil = hurt.tick(dt);
  const chainLeft = attackDuration - chainTime;
  const chain = previousCool > chainLeft && cool <= chainLeft;
  if (guard) queuedCut = false;
  if (
    !sea.state.ride &&
    !pub.drinking && (holding || keys[" "] || queuedCut) &&
    !guard &&
    (chain || cool === 0)
  ) {
    if (energy >= 13) beginCut(chain, chain ? chainLeft - cool : 0);
    else queuedCut = false;
  }
  if (cool < 0.1 && !guard)
    energy = min(100, energy + dt * (pub.buff>elapsedDay?1.5:1) * (charms.ring === "silver" ? 25.3 : 23));
  $("energy").style.width = energy + "%";
  $("block").classList.toggle("active", guard);
  let key = (k) => keys[k] || 0;
  yaw += (key("arrowright") - key("arrowleft")) * dt * 2.1;
  pitch = clamp(pitch + dt * (key("arrowup") - key("arrowdown")), -1.1, 1.1);
  const f = key("w") - key("s") + stickY,
    s = key("d") - key("a") + stickX,
    running = !guard && !sea.state.ride && (stickRun || keys.v),
    pace = guard ? guardSpeed : running ? runSpeed : walkSpeed,
    speed = (dt * pace) / max(1, hypot(f, s));
  if (stick !== null) $("stick").classList.toggle("running", !!running);
  const previousStep = floor(bob / pi);
  const travelled = sea.state.ride||pub.drinking
    ? 0
    : (away ? sea.move : move)(
        player,
        (sin(yaw) * f + cos(yaw) * s) * speed,
        (-cos(yaw) * f + sin(yaw) * s) * speed,
      );
  // Footfalls and opposing arm swings share one phase, including on slopes.
  bob += travelled * 2.1;
  const stride = dt > 0 ? sw(travelled / dt, walkSpeed, runSpeed) : 0;
  runBlend = T.MathUtils.damp(runBlend, stride, 14, dt);
  let { x, z } = player;
  if (started) {
    if(home.garden && floor(elapsedDay/30)!==floor((elapsedDay+dt)/30)) showCottage(home);
    const previousDawn = dawnCount(elapsedDay);
    elapsedDay += dt;
    if (travelled > 0 || cool > 0) activeGrace = 5;
    if (activeGrace > 0 && !sea.state.ride && hp > 0) {
      gifts.active = min(refreshSeconds, gifts.active + min(dt, activeGrace));
      activeGrace = max(0, activeGrace - dt);
    }
    if (previousDawn !== dawnCount(elapsedDay)) {
      memorial.dawn();
      refreshGifts(gifts, previousDawn + 1);
    }
    timeOfDay = hourAt(elapsedDay);
    if (!away && elapsedDay >= nextPatrolCheck) replenish();
  }
  life.tick(started ? dt : 0, elapsedDay, timeOfDay, t, !!away);
  if (!away) {
    wild.tick(started ? dt : 0,t,elapsedDay,timeOfDay,yaw);
    if (!hp && paused) return;
    pests.tick(started ? dt : 0,t,elapsedDay,yaw,pitch,trust,wild.aim(yaw,pitch));
  }
  const two = (i) => String(i).padStart(2, "0");
  $("time").textContent =
    (timeOfDay >= 6 && timeOfDay < 18 ? "☀" : "☾") +
    "  " +
    two(floor(timeOfDay)) +
    ":" +
    two(floor((timeOfDay % 1) * 60));
  audio.mix(sea.state.ride ? 9 : x, sea.state.ride ? -14 : z, t);
  const bridge = onBridge(x, z);
  if (previousStep !== floor(bob / pi)) {
    if (bridge) {
      audio.brush(685, 174, 0.115, 0.14);
      audio.tone(125 + 22 * sin(z * 13), 72, 0.112, 0.063);
      if (floor(bob / pi) % 4 === 0) audio.brush(394, 650, 0.29, 0.049, 0.088);
    } else
      audio.brush(
        road(x, z) < 2 || isTrail(x, z) ? 460 : 1020,
        115,
        0.15,
        0.09,
      );
  }
  eye += (ground(x, z) + sea.height + 1.65 - eye) * min(1, dt * 13);
  camera.position.set(x, eye + 0.045 * sin(bob), z);
  const kick = impact * impact;
  const elapsed = attackDuration - cool;
  // A small roll follows the shoulders. Leave the aiming direction alone.
  const bank =
    swordSide *
    (0.016 * sw(elapsed, 0, 0.2) - 0.037 * sw(elapsed, 0.21, 0.4)) *
    (1 - sw(elapsed, 0.4, chainTime));
  camera.rotation.set(
    pitch + kick * 0.72 + recoil * 0.122,
    -yaw + kick * 0.31 * sin(73 * t) + recoil * hurt.side * 0.072,
    recoil * hurt.side * 0.087 +
      kick * 0.25 +
      bank +
      (bridge ? 0.007 * sin(bob * 0.5) * cos(((z - midZ) * pi) / 24) : 0),
    "YXZ",
  );
  camera.updateMatrixWorld();
  pub.tick(dt,t,elapsedDay,timeOfDay,level,yaw,home);
  if(!hp&&paused)return;
  trolls.tick(started ? dt : 0, t, elapsedDay, timeOfDay, level, !!away);
  if (!hp && paused) return;
  sea.tick(dt, t, elapsedDay, timeOfDay, level, yaw, pitch);
  if(sea.reuniting){
    whispers.stop();
    release();holding=guard=queuedCut=hitPending=false;
    view.visible=false;
    sea.reunion(0,t);
    world.update(t,timeOfDay,dt,charms.necklace==="night");
    return;
  }
  rig.root.visible = !sea.state.ride&&pub.stow<1;
 rig.root.position.y=-1.5*pub.stow;
  $("hud").classList.toggle("rowing", !!sea.state.ride);
  $("hud").classList.toggle("island", sea.state.island);
  if (away) {
    life.voices.reset();
    if(audio.speaker !== "whisper") audio.hush();
    near = carving = fishTarget = null;
    $("raid").hidden = $("voice").hidden = true;
    memorial.tick(dt,t,camera,true);
    for (const a of actors) a.tag.hidden = true;
    $("place").textContent = sea.state.ride
      ? "The Crossing"
      : sea.state.island
        ? sea.location
        : "Raven’s Rest";
    $("rep").textContent = sea.state.island ? sea.trustLabel() : trust;
    if (sea.state.ride) $("quarry").hidden = true;
    if (hitPending && cool <= attackDuration - contactTime + 1e-8)
      contact(null);
    camera.updateMatrixWorld();
  } else {
    $("rep").textContent = trust;
    const crate = crates.aim(camera.position, yaw, pitch, brokenCrates);
    if (crate) {
      const label = $("quarry");
      label.hidden = false;
      const hint = crate.viking ? (repairedCrates & crate.bit ? "Empty Viking crate" : "Viking crate") : repairedCrates & crate.bit ? "Empty village crate" : "Village crate";
      if (label.firstChild?.textContent !== hint) {
        label.innerHTML =
          hint +
          (crate.viking
            ? "<span>No trust loss</span><b>Ambush risk</b>"
            : "<b>−" + crateCost + " trust</b>");
      }
    }
    if (hitPending && cool <= attackDuration - contactTime + 1e-8)
      contact(crate);
    camera.updateMatrixWorld();
    if(active && dt>0) witnessOmens();
    memorial.tick(dt,t,camera,false);
    let place = towns
      .slice()
      .sort(([a, b], [c, d]) => dist(x, z, a, b) - dist(x, z, c, d))[0];
    $("place").textContent =
      (pub.inside(x,z)?"The Crooked Horn":null)??
      (yard(x,z)||jetty(x,z) ? "Rope’s End" : null) ??
      (inBarrows(x,z) ? "The Still Stones" : null) ??
      coveName(x, z) ??
      wildName(x, z) ??
      (dist(x, z, ...place) < 16
        ? place[2]
        : dist(x, z, ...ashwick) < 13
          ? "Ashwick"
          : nearFjord(x, z) && z < -43
            ? "Raven Fjord"
            : "Voxgaard");
    if(started){
      deeds.visit(x,z,dayAt(elapsedDay));
      if(inBarrows(x,z))deeds.mark("stones");
    }
    const sheltered = inYard(x, z);
    const alert = pub.hostile&&!!pub.crowd ||
      trolls.actor.awake ||
      (!sheltered &&
        patrol.some(
          (a) =>
            !a.boarding && a.life > 0 && dist(x, z, a.x, a.z) < 6 && clear(a),
        ));
    ready = T.MathUtils.damp(ready, alert ? 1 : 0, 5, dt);
    near = null;
    let speaker = null,
      closestLabel = Infinity;
    for (let a of actors) {
      if (a.boarding) {
        band.stow(a);
        continue;
      }
      let { friend, group, tag, size } = a;
      a.hit = max(0, a.hit - dt);
      a.skin.emissive
        .setHex(0xff7634)
        .multiplyScalar(sw(a.hit, 0.15, 0.29) * 0.31);
      if (!friend && a.life <= 0) {
        tag.hidden = true;
        if (a.trace) a.trace(null, false, null, null, dt);
        if (a.fall < 7) {
          a.faceRig.show("sleep", t);
          fx.fall(a, dt);
        }
        continue;
      }
      a.recovery = max(0, a.recovery - dt);
      if (a.stagger > 0) {
        const amount = min(a.stagger, dt * 2.6);
        const back = (a.friend ? a.heading : a.group.rotation.y) + pi;
        move(a, amount * sin(back), amount * cos(back));
        a.stagger -= amount;
      }
      let dx = x - a.x,
        dz = z - a.z,
        d = hypot(dx, dz),
        face = (dz * cos(yaw) - dx * sin(yaw)) / d;
      group.visible = d < 53;
      const protectedYard = !friend && sheltered;
      if (protectedYard) {
        a.awake = false;
        a.wind = 0;
        a.followUp = false;
        a.hesitate = 0;
      }
      const roaming =
        !friend &&
        started &&
        band.update(a, dt, elapsedDay, protectedYard ? 60 : d);
      if (d > 53 && !a.friend && !a.raiding && !a.withdraw) {
        tag.hidden = true;
        band.stow(a);
        continue;
      }
      const danger = friend && started && life.threat(a, dt);
      const safeToTalk =
        friend && !a.alarm && !alert && life.raid?.town !== a.town;
      const chat =
        safeToTalk &&
        d < 2.65 &&
        face > 0.81 &&
        clear(a);
      if (friend) a.furrowed = a.personalTrust < 100 && d < 5 && !a.fright;
      if (chat && (!near || d < dist(x, z, near.x, near.z))) near = a;
      let walking = false,
        angle = Math.atan2(dx, dz);
      a.wait -= started ? dt : 0;
      if (friend) {
        walking = life.routine(a, started ? dt : 0, timeOfDay, t, danger, chat);
        angle = a.heading;
      } else if (started) {
        if (roaming) {
          walking = a.marching;
          angle = a.facing;
        } else {
          a.marching = false;
          if (
            (a.raiding || a.withdraw) &&
            life.siege(a, dt, d, d < 9 && clear(a))
          ) {
            walking = a.marching;
            angle = a.facing || 0;
          } else {
            walking = raiderAI(a, d, dx, dz, face, dt);
            if (walking) angle = a.facing;
          }
        }
        if (walking || roaming) {
          const turn = angle - group.rotation.y;
          angle =
            group.rotation.y +
            Math.atan2(sin(turn), cos(turn)) * min(1, dt * 12);
        }
        if (!hp) return;
      }
      pose(a, walking, angle, dt);
      if (friend) life.work(a, t, started ? dt : 0);
      else band.animate(a, t, d);
      if (d < 16) a.faceRig.show(mood(a, chat, trust), t, d);
      const labelHeight = friend
        ? 2.43 - 0.55 * a.drop
        : a.rank.horns === "gilt"
          ? 2.49
          : a.rank.horns
            ? 2.36
            : 2.24;
      const observing = roaming && !!a.duty && d > 4;
      point
        .set(a.x, a.y + size * (a.duty === "nap" ? 1.04 : labelHeight), a.z)
        .project(camera);
      tag.hidden =
        d > (friend ? 8 : observing ? 16 : 10) ||
        point.z > 1 ||
        abs(point.x) > 1 ||
        !clear(a);
      if (observing && !tag.hidden) {
        const score = abs(point.x) + 0.013 * d;
        if (score < closestLabel && !alert && abs(point.x) < 0.69) {
          if (speaker) speaker.hidden = true;
          speaker = tag;
          closestLabel = score;
        } else tag.hidden = true;
      }
      if (!tag.hidden) {
        tag.style.left = (point.x + 1) * 50 + "%";
        tag.style.top = (1 - point.y) * 50 + "%";
        if (friend && merchants[a.id]) {
          const mark = tag.lastElementChild;
          const hidden = d > 5;
          if (mark.hidden !== hidden) mark.hidden = hidden;
          const status = shopLock(a, safeToTalk) || "Shop available";
          if (mark.getAttribute("aria-label") !== status) {
            mark.setAttribute("aria-label", status);
            mark.classList.toggle("locked", status !== "Shop available");
          }
        }
        if (!friend) {
          tag.firstChild.style.width = (100 * a.life) / a.full + "%";
          tag.classList.toggle("warning", a.wind > 0);
          tag.style.setProperty("--charge", 1 - a.wind / a.rank.wind);
          let hint = observing
            ? band.caption(a)
            : a.followUp
              ? "Block again!"
              : shieldsFront(a)
                ? "Shield up"
                : hasGuard(a) && a.awake && a.wait > 0 && d < 3.5
                  ? "Strike!"
                  : "";
          if (tag.lastChild.textContent !== hint)
            tag.lastChild.textContent = hint;
        }
      }
    }
    if (!alert && !near && !crate && atForge()) {
      const u = forgeX - x,
        v = forgeZ - z;
      if (u * sin(yaw) - v * cos(yaw) > 0.82 * hypot(u, v)) near = smith;
    }
    if (!alert && !near && !crate && atShieldBench()) {
      const u = shieldX - x,
        v = shieldZ - z;
      if (u * sin(yaw) - v * cos(yaw) > 0.82 * hypot(u, v)) near = ketvox;
    }
    if (!alert && !near && !crate && atLeatherBench()) {
      const u = leatherX - x,
        v = leatherZ - z;
      if (u * sin(yaw) - v * cos(yaw) > 0.82 * hypot(u, v))
        near = leatherworker;
    }
    const exploring = !alert && !crate && !near && $("quarry").hidden;
    fishTarget = exploring ? aimFish() : null;
    carving =
      !fishTarget && exploring
        ? (memorial.focus(yaw) ?? lore.focus(player, eye, yaw, pitch) ??
          traces.focus(player, eye, yaw, pitch, trust))
        : null;
    const busy = !!(near || carving || fishTarget);
    band.listen(elapsedDay, alert, busy || whispers.playing, yaw);
    if (started)
      life.voices.tick(
        elapsedDay,
        yaw,
        alert || busy || whispers.playing || !$("voice").hidden,
        timeOfDay >= 22 || timeOfDay < 6,
      );
    const atHome = homePrompt(home, player);
    resources.dawn(dawnCount(elapsedDay));
    resourceTarget =
      exploring && !atHome && !fishTarget && !carving
        ? resources.focus(yaw, pitch)
        : null;
    $("talk").hidden =
      !near && !carving && !fishTarget && !atHome && !resourceTarget;
    if (near || carving || fishTarget || atHome || resourceTarget)
      $("talk").textContent =
        (near
          ? !people.has(stories[near.id][0])
            ? "Talk to " + role(near.id)
            : near === smith && atForge()
              ? "Forge with Voxjar"
              : near === leatherworker && atLeatherBench()
                ? "Armor with Freyvox"
                : "Talk to " + stories[near.id][0]
          : fishTarget
            ? "Steal fish  ·  −" + fishCost + " trust"
            : atHome ||
              resourceTarget?.label ||
              carving?.label ||
              "Read carving") + (navigator.maxTouchPoints ? "" : "  ·  E");
  }
  trolls.label();
  warnOfVikings();
  // Let the pickup receipt play first and keep combat warnings unobstructed.
  if (relicTipTime > 0) {
    const safe = threat.hidden && $("quarry").hidden && !sea.state.ride;
    if (safe) relicTipTime -= dt;
    $("relicTip").hidden = !safe || relicTipTime > 8 || relicTipTime <= 0;
  }
  marks.forEach((e, i) => {
    const a = (i * pi) / 36 - yaw;
    e.style.left = 50 + Math.atan2(sin(a), cos(a)) * 40 + "%";
  });
  const passage = passagePrompt();
  if (away || passage) {
    $("talk").hidden = !passage;
    if (passage)
      $("talk").textContent =
        passage.label + (navigator.maxTouchPoints ? "" : " · E");
  }
  const special=pub.focus(yaw,home);
  if(special){$("talk").hidden=false;$("talk").textContent=special+(navigator.maxTouchPoints?"":" · E")}
  if(pub.drinking)$("talk").hidden=true;
  if (started && !paused) {
    const blocked = !hp || cool > 0 || holding || !!sea.state.ride || !!sea.state.climb ||
      pub.drinking || pub.hostile && !!pub.crowd || !threat.hidden || !$("voice").hidden ||
      !$("quarry").hidden || !$("talk").hidden || !$("raid").hidden ||
      (!away && (trolls.actor.awake || patrol.some(a=>a.awake && a.life>0 && dist(x,z,a.x,a.z)<9))) ||
      (sea.state.island && sea.actors.some(a => a.active && a.alert && a.hp>0 && dist(x,z,a.x,a.z)<14));
    whispers.tick(dt,yaw,blocked,timeOfDay<6||timeOfDay>=22);
    whispers.gesture(t);
    goodbye.tick(dt, t);
  }
  updateShop(away || passage || sea.state.ride || special ? null : near);
  const ownBed = bedside();
  $("rest").hidden = !ownBed && !privateBed();
  if (!$("rest").hidden) {
    const label = (ownBed ? "Rest until dawn" : "Inspect bed") + bedKey;
    if ($("rest").textContent !== label) $("rest").textContent = label;
  }
  rig.animate(
    dt,
    elapsed,
    ratio,
    swordSide,
    linkedCut,
    swordLanded,
    ready,
    bob,
    t,
    raise,
    parried,
    shieldPoints === 0,
    runBlend,
  );
  shield.visible = !sea.state.ride&&pub.stow<1;
  spoils.tick(dt, t, hp > 0 && !sea.state.ride);
  mend(dt);
  updateFalls(t, x, z);
  world.update(t, timeOfDay, dt, charms.necklace === "night");
}
function renderGame() {
  world.render();
}
let store,
  initial,
  active = false,
  lastSave = 0;
function snapshot() {
  const state = {
    version: 1,
    layout: layoutVersion,
    savedAt: Date.now(),
    homestead: structuredClone(home),
    cargo: { ...cargo },
    gifts: structuredClone(gifts),
    gathered: resources.snapshot(),
    met: people.snapshot(),
    mourner: memorial.snapshot(),
    x: sea.state.island ? 11 : player.x,
    z: sea.state.island ? -14 : player.z,
    passage: sea.snapshot(),
    yaw,
    pitch,
    level,
    xp,
    xpCredit,
    fish,
    takenFish,
    hp,
    energy,
    trust,
    iron,
    blade,
    armor,
    mailRings,
    bread,
    tonic,
    kills,
    started,
    elapsedDay,
    clockOffset,
    nextSpawn,
    t,
    seed,
    quality: world.level,
    lens: world.lens,
    muted: audio.muted,
    actors: actors.map(captureActor),
    village: life.snapshot(),
    watch: band.snapshot(),
    pests: pests.snapshot(),
    wildlife: wild.snapshot(),
    troll: trolls.snapshot(),
    pub:pub.snapshot(),legacyLegend:deeds.legacy,
    installPack,
    forging: forging.elapsed,
    relicWork: recipes[forging.craft] ? forging.craft : null,
    armorWork:
      forging.craft === "mend" || recipes[forging.craft] ? null : forging.craft,
    shieldRepair: forging.craft === "mend",
    shieldPoints,
    shieldTier,
    shieldWork: forging.shieldWork,
    brokenCrates,
    repairedCrates,
    drops: spoils.snapshot(),
    charms: { ...charms, owned: [...charms.owned] },
  };
  deeds.record(state);
  state.whispers = { ...whispers.snapshot(), camp: band.heardRumours };
  state.deeds=deeds.snapshot();
  state.deedStats=deeds.stats.snapshot();
  state.deedCount=deedCount;
  return state;
}
function persist() {
  if (!active) return;
  const available = store.available;
  if (!store.write(snapshot()) && available)
    note("Autosave unavailable · Back up in Pause");
  dirty = false;
  lastSave = performance.now();
}
function updateBlade() {
  finishSword(steel, blade);
}
function enterGame(state, continuing = false) {
  goodbye.reset();
  returnPending = continuing && firstEntry;
  firstEntry = false;
  restoration.reset();
  endPortrait();
  state = { ...state };
  deeds.restore(state);
  whispers.restore(state.whispers);
  cargo = { ...emptyCargo(), ...state.cargo };
  resourceTarget = null;
  home=structuredClone(state.homestead??emptyHome());
  showCottage(home);
  charms = structuredClone(state.charms ?? freshGear());
  quietSeconds = healSeconds = 0;
  const gift = welcomePack(state, store);
  installPack = !!state.installPack;
  forging.reset();
  active = false;
  release();
  fx.reset();
  rig.reset();
  swordSide = 1;
  linkedCut = swordLanded = false;
  $("landing").hidden = $("modal").hidden = $("reward").hidden = true;
  $("hud").hidden = false;
  $("notice").textContent = "";
  $("relicTip").hidden = true;
  relicTipTime = 0;
  hurt.reset();
  noticeTime =
    rewardTime =
    recentXP =
    impact =
    parried =
    raise =
    ready =
    cool =
    runBlend =
    bob =
      0;
  goal = lastAward = -1;
  near = carving = null;
  hitPending = false;
  ({
    yaw,
    pitch,
    level,
    xp,
    xpCredit,
    fish,
    hp,
    energy,
    trust,
    iron,
    blade,
    armor,
    mailRings = false,
    bread,
    tonic,
    kills,
    started,
    elapsedDay,
    nextSpawn,
    t,
  } = state);
  people.restore(state.met);
  // Older saves only establish introductions where an interaction was recorded.
  if (state.met === undefined) {
    if (state.passage?.introduced) people.meet("Torvox");
    if (state.passage?.island || state.passage?.ride) people.meet("Jayvox");
    if (
      state.blade > 1 ||
      state.armorWork === "rings" ||
      (state.forging != null && !state.shieldWork && !state.armorWork)
    )
      people.meet("Voxjar");
    if (state.shieldTier > 1 || state.shieldWork) people.meet("Ketvox");
    if (state.armorWork === "leather" || state.mailRings)
      people.meet("Freyvox");
  }
  nextPatrolCheck = elapsedDay + 2;
  restoreCalendar(state);
  activeGrace = 0;
  gifts = structuredClone(
    state.gifts ?? freshGifts(dawnCount(elapsedDay), state.seed >>> 0),
  );
  if (!state.gifts) {
    // Respect supplies already taken from older saves.
    gifts.claimed = state.actors
      .filter((a, i) => actors[i].friend && a.helped)
      .slice(0, giftLimit)
      .map((a) => a.id);
  }
  resources.restore(state.gathered, dawnCount(elapsedDay));
  timeOfDay = hourAt(elapsedDay);
  player.x = state.x;
  player.z = state.z;
  for (const [i, a] of actors.entries()) {
    const saved = state.actors[i];
    if (!a.friend)
      spawn(saved.homeX, saved.homeZ, saved.size, -1, rankAt(saved.level), a);
    for (const k of [...actorFields, ...actorFlags]) a[k] = saved[k];
    a.y = ground(a.x, a.z);
    a.fall = a.life > 0 ? 0 : 7;
    a.group.visible = a.life > 0;
    a.tag.hidden = true;
    a.skin.transparent = false;
    a.skin.opacity = 1;
    a.skin.depthWrite = true;
    a.skin.needsUpdate = true;
    a.step = 0;
    if (a.friend) {
      if (state.met === undefined && saved.helped)
        people.meet(stories[a.id][0]);
      tagVillager(a.tag, a.id);
      a.life = a.full;
      a.personalTrust = saved.personalTrust ?? 100;
      a.fright = saved.fright ?? 0;
      if (a.fright) a.heading = saved.escapeHeading ?? 0;
      a.hit = 0;
      a.awake = false;
      a.group.visible = true;
      a.fall = 0;
      a.parts.arm.rotation.z = a.parts.off.rotation.z = 0;
      for (const item of a.gear) item.visible = false;
      a.horn.visible = false;
    }
  }
  seed = state.seed;
  repairedCrates = state.repairedCrates ?? 0;
  setBrokenCrates(state.brokenCrates ?? 0);
  setFish(state.takenFish ?? 0);
  fishTarget = null;
  life.restore(state.village, timeOfDay);
  band.restore(state.watch, elapsedDay, state.whispers?.camp);
  pests.restore(state.pests);
  wild.restore(state.wildlife);
  if (!state.deeds) {
    for (const a of pests.animals) if (a.returnAt) deeds.mark(a.name.toLowerCase());
    for (const a of wild.animals) if (a.until) deeds.mark(a.name.toLowerCase());
  }
  deeds.resetCelebrations($("milestone"));
  trolls.restore(state.troll,deeds.has("troll"),!hp);
  pub.restore(state.pub);
  view.visible=true;
  sea.restore(state.passage, elapsedDay);
  memorial.restore(state.mourner);
  spoils.restore(state.drops);
  if (!hp) {
    sea.state.island = false;
    sea.state.payment = sea.state.ride = sea.state.climb = 0;
  }
  if (!hp) {
    const safe = [
      [0, 0],
      [0, 6],
      [-2, 8],
      [1, 10],
      [0, -7],
    ].find(
      ([x, z]) =>
        can(x, z) &&
        actors.every(
          (a) => !a.life || dist(x, z, a.x, a.z) > (a.friend ? 1.5 : 6),
        ),
    );
    [player.x, player.z] = safe ?? [0, 0];
    hp = maxHealth(level);
    energy = 100;
    yaw = 0;
    pitch = -0.085;
    note("Back at Raven’s Rest · Progress kept");
  }
  eye = ground(player.x, player.z) + sea.height + 1.65;
  if (world.level !== state.quality) world.setLevel(state.quality);
  if (world.lens !== state.lens) world.toggleLens();
  if (audio.muted !== state.muted) audio.toggle();
  updateBlade();
  shieldTier = state.shieldTier ?? 1;
  shieldPoints = state.shieldPoints ?? shieldCapacity[shieldTier];
  refreshShield();
  equipShield(shieldTier);
  rig.root.visible = true;
  hud();
  paused = false;
  active = true;
  captureMouse();
  update(0);
  if (state.forging != null) {
    forging.begin(
      state.forging,
      state.armorWork || state.relicWork === "hide"
        ? armor
        : state.shieldWork
          ? shieldTier
          : blade,
      !!state.shieldWork,
      state.shieldRepair ? "mend" : (state.relicWork ?? state.armorWork),
    );
    update(0);
  }
  restartClock();
  persist();
  if (gift) note("Welcome pack · +2 bread · +1 tonic");
  if (!store.available) note("Autosave unavailable · Back up in Pause");
}
function showTitle() {
  whispers.stop();
  audio.hush();
  restoration.reset();
  forging.reset();
  active = false;
  paused = true;
  unlockMouse();
  release();
  $("hud").hidden = $("modal").hidden = $("confirmGame").hidden = true;
  hurt.reset();
  $("landing").hidden = $("choices").hidden = false;
  sea.hide();
  rig.root.visible = shield.visible = false;
  camera.position.set(0, 1.75, 0);
  camera.rotation.set(-0.1, 0.075, 0, "YXZ");
  camera.updateMatrixWorld();
  world.update(t, 8, 0);
  requestPaint();
  const save = store.current;
  $("continueGame").disabled = !save;
  $("continueGame").classList.toggle("primary", !!save);
  $("newGame").classList.toggle("primary", !save);
  $("saveDetail").hidden = !save;
  if (save) {
    const town = towns.find(([x, z]) => dist(save.x, save.z, x, z) < 16);
    const place =
      save.hp === 0
        ? "Raven’s Rest"
        : save.passage?.ride
          ? "The Crossing"
          : save.passage?.island
            ? "Skarvik"
            : (coveName(save.x, save.z) ??
              wildName(save.x, save.z) ??
              town?.[2] ??
              (dist(save.x, save.z, ...ashwick) < 13
                ? "Ashwick"
                : nearFjord(save.x, save.z) && save.z < -43
                  ? "Raven Fjord"
                  : "Voxgaard"));
    const day = 1 + dayAt(save.elapsedDay, savedOffset(save));
    $("saveDetail").innerHTML =
      `<b>${place} · Day ${day}</b>Level ${save.level} &nbsp; · &nbsp; ${save.xp} XP &nbsp; · &nbsp; ${save.trust} trust`;
  }
  $("saveStatus").classList.toggle(
    "warning",
    !store.available || store.invalid,
  );
  $("saveStatus").textContent = store.invalid
    ? "Couldn’t read this save. Load a backup or start again."
    : !store.available
      ? "Storage blocked. Download a backup in Pause before closing."
      : save
        ? "Saved " + new Date(save.savedAt).toLocaleString()
        : "Progress saves automatically on this device";
}
function replaceSave(state) {
  if (!store.current && !store.invalid) return enterGame(state);
  $("choices").hidden = true;
  $("confirmGame").hidden = false;
  $("confirmText").textContent =
    state === initial
      ? "Start over? This replaces your saved character, inventory and village progress."
      : "Replace your current game with this level " + state.level + " backup?";
  $("replaceGame").onclick = () => enterGame(state);
}
$("continueGame").onclick = () => {
  if (store.current) enterGame(store.current, true);
};
$("newGame").onclick = () => replaceSave({ ...initial, gifts: freshGifts() });
$("cancelGame").onclick = showTitle;
$("importGame").onclick = () => $("backupFile").click();
$("backupFile").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  let save = null;
  try {
    if (file.size <= 125000) save = store.parse(await file.text());
  } catch {}
  if (active) return;
  if (save) replaceSave(save);
  else {
    $("saveStatus").className = "warning";
    $("saveStatus").textContent =
      "Couldn’t read this backup. Your game hasn’t changed.";
  }
};
const pacer = createPacer();
const meter =
  typeof __VOXGAARD_DEV__ !== "undefined" && __VOXGAARD_DEV__
    ? diagnostics()
    : null;
if (meter) window.voxgaardPerformance = () => meter.read();
let booted = false,
  scheduled = null,
  needsPaint = false;
function scheduleFrame() {
  if (scheduled === null && !document.hidden)
    scheduled = requestAnimationFrame(frame);
}
function requestPaint() {
  needsPaint = true;
  if (booted) scheduleFrame();
}
function restartClock() {
  const now = performance.now();
  pacer.reset(now);
  meter?.reset(now);
  if (booted && !paused) scheduleFrame();
}
function frame(now) {
  scheduled = null;
  if (document.hidden) return;
  if (!store) {
    store = openStore(actors, can, canRestore);
    initial = snapshot();
    update(0);
    showTitle();
  }
  booted = true;
  const playing = !paused;
  let updates = 0;
  if (playing) {
    const count = pacer.advance(now);
    while (updates < count && !paused) {
      update(STEP_SECONDS);
      updates++;
    }
    if (updates) needsPaint = true;
  }
  const drawn = needsPaint && pacer.present(now);
  if (drawn) {
    needsPaint = false;
    if (paused && portrait) needsPaint = portrait.paint(r, now);
    else renderGame();
  }
  if (playing) {
    meter?.record(now, updates, drawn);
    if (!paused && (dirty || (started && now - lastSave >= 3000))) persist();
  }
  if (!paused || needsPaint) scheduleFrame();
}
requestAnimationFrame(frame);
