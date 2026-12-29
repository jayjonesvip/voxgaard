const {
    figure,
    sword,
    joints,
    drinkingHorn,
    elderFigure,
  } = require("./models.mjs"),
  {
    raven,
    gullinbursti,
    mythJoints,
    mythParents,
  } = require("./myth-models.mjs"),
  { ranks } = require("./progression.mjs"),
  fs = require("fs"),
  { PNG } = require("pngjs"),
  { randomUUID: uuid } = require("crypto");
fs.mkdirSync("models", { recursive: true });
for (let [name, data] of Object.entries({
  ...Object.fromEntries(
    ranks
      .slice(1)
      .map((rank) => [rank.name, figure(false, 0xb64b18, rank.coat, rank)]),
  ),
  ...Object.fromEntries(
    ["Torvox", "Jayvox", "Stenvox", "Ragnavox", "Draugr"].map((name) => [
      name,
      require("./skarvik-models.js").islandFigure(name),
    ]),
  ),
  Villager: figure(true, 0x713d22, 0x227877),
  Woman: figure(true, undefined, undefined, null, 0),
  Sword: sword(),
  Halvox: elderFigure(10),
  Voxyra: elderFigure(11),
  Ketvox: elderFigure(12),
  Voxvala: elderFigure(13),
  DrinkingHorn: { horn: drinkingHorn() },
  Raven: raven(),
  Gullinbursti: gullinbursti(),
})) {
  let elements = [],
    outliner = [],
    palette = [
      ...new Set(
        Object.values(data)
          .flat()
          .map((b) => b[6]),
      ),
    ],
    png = new PNG({ width: 16, height: 16 });
  for (let i = 0; i < 256; i++)
    png.data.writeUInt32BE((palette[i] || 0) * 256 + 255, i * 4);
  for (let [part, items] of Object.entries(data)) {
    let origin = joints[part] || mythJoints[part] || [0, 0, 0],
      children = [];
    items.forEach(([x, y, z, w, h, d, c, rz = 0, ry = 0, , , rx = 0], i) => {
      let id = uuid(),
        idx = palette.indexOf(c),
        u = idx % 16,
        v = Math.floor(idx / 16);
      let faces = Object.fromEntries(
        ["north", "south", "up", "down", "east", "west"].map((dir) => [
          dir,
          { uv: [u, v, u + 1, v + 1], texture: 0 },
        ]),
      );
      children.push(id);
      elements.push({
        name: part + "_" + i,
        type: "cube",
        uuid: id,
        from: [x - w / 2, y - h / 2, z - d / 2],
        to: [x + w / 2, y + h / 2, z + d / 2],
        origin: [x, y, z],
        rotation: [rx, ry, rz].map((a) => (a * 180) / Math.PI),
        box_uv: false,
        faces,
      });
    });
    const parent = outliner.find((group) => group.name === mythParents[part]);
    (parent ? parent.children : outliner).push({
      name: part,
      uuid: uuid(),
      origin,
      children,
      rotation: [0, 0, 0],
    });
  }
  let model = {
    meta: { format_version: "4.10", model_format: "free", box_uv: false },
    name,
    resolution: { width: 16, height: 16 },
    elements,
    outliner,
    textures: [
      {
        name: "Palette.png",
        id: "0",
        uuid: uuid(),
        width: 16,
        height: 16,
        uv_width: 16,
        uv_height: 16,
        source:
          "data:image/png;base64," + PNG.sync.write(png).toString("base64"),
        internal: true,
        mode: "bitmap",
      },
    ],
  };
  fs.writeFileSync(
    "models/" + name + ".bbmodel",
    JSON.stringify(model, null, 2),
  );
}
