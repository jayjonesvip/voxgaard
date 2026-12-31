import { ferryProps } from "./ferry";
import { expression } from "./expressions.js";
import * as T from "three";
import { figure, elderFigure, joints } from "./models.mjs";
const { sin, cos, abs } = Math;
export function islandFigure(kind) {
  const elder = kind === "Ragnavox",
    row = kind === "Jayvox",
    dead = kind === "Draugr",
    stenvox = kind === "Stenvox";
  const data =
    kind === "Torvox"
      ? elderFigure(12, false)
      : elder
        ? elderFigure(11)
        : row
          ? elderFigure(10, false)
          : figure(
              false,
              stenvox ? 0x402517 : 0x754020,
              dead ? 0x264c59 : stenvox ? 0x485447 : 0x8e3131,
              { level: 4 },
              -1,
            );
  if (dead) {
    for (const b of Object.values(data).flat()) {
      if (b[6] === 0xe6a16d) b[6] = 0x6b8a88;
      if (b[6] === 0x647487) b[6] = 0x405556;
    }
    data.axe = [
      [-5, 7, 3.5, 0.84, 5, 0.82, 0x483529],
      [-5, 9.4, 3.5, 5.4, 0.94, 1.15, 0xb57021],
      [-5, 16, 3.5, 2, 13, 0.72, 0x93afc6],
      [-5, 16, 3.92, 0.31, 12, 0.15, 0x79ecff],
      [-5, 23, 3.5, 1, 1.45, 0.7, 0xc0dfe7],
    ];
    for (const s of [-1, 1])
      data.body.push([s * 1.63, 15.6, 3.48, 1.5, 0.64, 0.34, 0x70eeff]);
  }
  if (stenvox)
    data.body.push([1.65, 15.3, 3.62, 0.24, 3.74, 0.23, 0x9c4532, 0.36]);
  if (row)
    data.body.push(
      [1.78, 15.66, 3.68, 2.24, 1.75, 0.38, 0x291f19],
      [2.9, 16.5, 3.8, 2, 0.41, 0.31, 0x372418, 0.61],
    );
  if (elder) data.arm.push([-5, 5, 3, 0.68, 11, 0.67, 0x563322]);
  if (dead || stenvox) delete data.shield;
  if (dead)
    for (const b of data.body) {
      if ([0x754020, 0x60331f, 0x836659].includes(b[6])) b[6] = 0x333e42;
    }
  if (stenvox) {
    data.axe.push(
      [-5.5, 9, 3.48, 0.84, 19, 0.87, 0x563322, 0.11],
      [-6.3, 13.7, 3.48, 6.44, 1.31, 1.39, 0x697581],
      [-9, 12.5, 3.48, 1.1, 5.82, 1.62, 0x93afc6],
    );
    data.body.push([-2.72, 16.6, 3.95, 0.32, 2.8, 0.28, 0x893627, -0.22]);
  }
  if (elder)
    for (const b of Object.values(data).flat()) {
      if (b[6] === 0x723042) b[6] = 0x493545;
    }
  return data;
}
export function human(mesh, parent, kind, data = islandFigure(kind)) {
  const dead = kind === "Draugr",
    stenvox = kind === "Stenvox",
    elder = kind === "Ragnavox";
  const g = new T.Group();
  parent.add(g);
  if (kind !== "Jayvox") g.userData.grounded = true;
  g.scale.setScalar(dead ? 0.109 : stenvox ? 0.103 : elder ? 0.084 : 0.091);
  let parts = {};
  // Keep the beard and facial instances together on a movable neck.
  if (kind === "Torvox") {
    const head = (b) => b[1] > 12.5 || b[2] >= 3.3;
    const torso = data.body.filter((b) => !head(b));
    parts.torso = mesh(torso, g, true, undefined, {
      data: { ...data, body: torso },
      key: "body",
      seed: kind.charCodeAt(0),
    });
    data.body = data.body.filter(head);
  }
  for (const [k, list] of Object.entries(data)) {
    const [x, y, z] = joints[k],
      par = k === "axe" ? parts.arm : k === "shield" ? parts.off : g;
    const m = mesh(
      list.map(([u, v, w, ...rest]) => [u - x, v - y, w - z, ...rest]),
      par,
      true,
      undefined,
      { data, key: k, seed: kind.charCodeAt(0) },
    );
    m.position.set(x, y, z);
    if (par !== g) m.position.sub(par.position);
    parts[k] = m;
  }
  if (dead) {
    mesh(
      [-1, 1].map((s) => [s * 1.63, 15.61, 3.72, 1.32, 0.51, 0.15, 0x76faff]),
      g,
      false,
      new T.MeshBasicMaterial(),
    );
  }
  const face = expression(parts.body, data.body, kind.charCodeAt(0));
  function pose(t, walk, arm = 0) {
    const s = walk ? sin(t * 9) * 0.52 : 0;
    parts.left.rotation.x = s;
    parts.right.rotation.x = -s;
    parts.arm.rotation.x = arm || s * 0.66;
    parts.off.rotation.x = -s * 0.65;
    parts.body.position.y = 0.1 * sin(t * 3) + abs(s) * 0.48;
  }
  return { g, parts, pose, face };
}
export function beast(mesh, parent, k) {
  const deer = k === "White stag",
    wolf = k === "Wolf",
    hen = k === "Hen",
    rat = k === "Rat",
    boar = k === "Boar";
  const g = new T.Group();
  parent.add(g);
  g.scale.setScalar(rat ? 0.024 : hen ? 0.042 : deer ? 0.108 : 0.088);
  const fur = deer
    ? 0xece7cd
    : wolf
      ? 0x717986
      : hen
        ? 0xc37430
        : rat
          ? 0x524848
          : 0x53362b;
  const y = deer ? 9 : 5,
    H = deer ? 14 : hen ? 8 : boar ? 5 : 6;
  const p = [
    [0, y, 0, boar ? 7 : 5, boar ? 6 : 4.6, hen ? 6 : 9, fur],
    [0, H, 4.6, 4, 4, 4, fur],
    [0, H - 0.66, 6.85, hen ? 1.5 : 2.7, 1.45, 1.55, hen ? 0xf4bc45 : 0x332727],
    [0, y + 0.65, -5, 1.7, 1.46, rat ? 7 : 3, fur, 0, 0, 1, 0, 0.4],
  ];
  if (deer) p.push([0, 11, 3, 3.4, 6, 3, fur]);
  if (hen) p.push([0, 10.5, 4.7, 1, 1.4, 2, 0xc33827]);
  for (let s of [-1, 1]) {
    p.push([s * 1.33, H + 0.31, 6.65, 0.64, 0.65, 0.29, 0x211e1a]);
    if (!hen) p.push([s * 1.55, H + 2.1, 3.55, 1.22, 2, 1.22, fur, -s * 0.31]);
    if (boar)
      p.push([s * 1.74, 4.5, 6.83, 0.55, 1.8, 0.5, 0xebe0c6, -s * 0.25]);
    if (deer)
      p.push(
        [s * 2.55, 18, 4, 0.63, 6, 0.62, 0xcdab74, -s * 0.45],
        [s * 3.44, 19.71, 4, 0.62, 4, 0.61, 0xcdab74],
        [s * 1.9, 18.8, 4, 0.51, 2.5, 0.58, 0xcdab74],
      );
  }
  g.userData.grounded = g.userData.fauna = true;
  mesh(p, g);
  const legs = [];
  for (const s of [-1, 1])
    legs.push(
      mesh(
        [-1, 1].map((v) => [
          s * v * 1.52,
          -(y - 1) * 0.5,
          v * 2.7,
          1.1,
          y - 1,
          1.18,
          0x453531,
        ]),
        g,
      ),
    );
  return {
    g,
    pose(t, walk) {
      legs.forEach((m, i) => {
        m.position.y = y - 1;
        m.rotation.x = walk ? sin(t * 11) * 0.26 * (i ? 1 : -1) : 0;
      });
    },
  };
}
export function skiff({ mesh, scene }) {
  const boat = new T.Group();
  scene.add(boat);
  const hull = [],
    oars = [];
  for (let i = -7; i <= 7; i++) {
    const w = 1.03 - i * i * 0.014,
      h = abs(i) ** 3 * 0.0014;
    hull.push([0, h + 0.04, i * 0.42, w * 2, 0.21, 0.43, 0x64361e]);
    for (let s of [-1, 1])
      for (let k = 0; k < 4; k++)
        hull.push([
          s * (w + k * 0.047),
          h + 0.15 + k * 0.16,
          i * 0.42,
          0.16,
          0.17,
          0.43,
          [0x563322, 0x835637, 0x94603a, 0xc88842][k],
        ]);
    if (i % 4 === 0)
      hull.push([0, 0.42, i * 0.42, 2 * w, 0.14, 0.32, 0x94603a]);
  }
  hull.push([0, 0.38, 0.25, 2, 0.12, 0.49, 0x916035]);
  mesh(hull, boat);
  const man = human(mesh, boat, "Jayvox");
  man.g.position.set(0, -0.12, 0.25);
  man.parts.left.rotation.x = man.parts.right.rotation.x = -1.32;
  for (const s of [-1, 1]) {
    const m = mesh(
      [
        [s * 0.58, 0, 0, 3.05, 0.087, 0.094, 0xb87945],
        [s * 2, 0, 0, 0.8, 0.11, 0.32, 0x835637],
        [-s * 0.35, 0, 0, 0.18, 0.136, 0.14, 0x1c87ae],
        [-s * 0.35, -0.13, 0, 0.076, 0.28, 0.09, 0x2970ac],
      ],
      boat,
    );
    m.position.set(s * 1.01, 0.73, 0.82);
    oars.push(m);
  }
  const rod = mesh([[0, 0, 0.5, 0.063, 0.063, 1, 0xb87945]], boat, false);
  const line = mesh([[0, 0, 0, 0.013, 1, 0.013, 0xe4d9bb]], boat, false);
  const float = mesh(
    [
      [0, 0, 0, 0.104, 0.15, 0.104, 0xf6e1b4],
      [0, 0.072, 0, 0.108, 0.07, 0.108, 0xb03923],
    ],
    boat,
    false,
  );
  rod.name = "Fishing rod";
  const tip = new T.Vector3(),
    axis = new T.Vector3(0, 0, 1),
    shaft = new T.Vector3();
  const froth = mesh(
    Array.from({ length: 36 }, (_, i) => [
      (i % 2 ? 1 : -1) * (1 + i * 0.046),
      0,
      i * 0.17,
      0.12,
      0.05,
      0.28,
      0xb8e0df,
    ]),
    boat,
    false,
  );
  return {
    boat,
    props: ferryProps(mesh, boat, man),
    ferryman: { ...man, fishingGear: [rod, line, float, ...oars] },
    pose(t, row, fishing = false) {
      rod.visible = float.visible = line.visible = fishing;
      const tug = (0.5 + 0.5 * sin(t * 1.23)) ** 6;
      const side = boat.rotation.y > 0 ? 1 : -1;
      if (fishing) {
        rod.position.set(-0.425 * side, 0.76 + 0.12 * tug, 0.68);
        tip.set(
          -2.22 * side,
          1.86 + 0.36 * tug + 0.081 * sin(t * 2),
          3.57 - 0.11 * tug,
        );
        shaft.subVectors(tip, rod.position);
        rod.scale.z = shaft.length();
        rod.quaternion.setFromUnitVectors(axis, shaft.normalize());
        const water =
          -1.28 -
          boat.position.y +
          0.024 * sin(t * 2.7) * tip.z -
          0.037 * cos(t * 1.8) * tip.x -
          0.078 * tug;
        float.position.set(tip.x, water, tip.z);
        line.position.set(tip.x, (water + tip.y) * 0.5, tip.z);
        line.scale.y = tip.y - water;
      }
      const swing = row ? sin(t * 3.6) : 0;
      boat.rotation.x = sin(t * 2.7) * 0.024;
      boat.rotation.z = cos(t * 1.8) * 0.037;
      man.parts.body.rotation.x = swing * 0.13;
      if (boat.visible)
        man.face.show(row ? "chat" : tug > 0.65 ? "welcome" : "calm", t);
      man.parts.arm.rotation.x = man.parts.off.rotation.x =
        -0.65 + swing * 0.45 - (fishing ? 0.36 * tug : 0);
      man.parts.arm.position.z = man.parts.off.position.z = swing * 1.8;
      oars.forEach((m, i) => {
        const s = i ? 1 : -1;
        m.visible = !fishing;
        m.rotation.y = s * swing * 0.51;
        m.rotation.z = -s * (row ? 0.22 + cos(t * 3.6) * 0.21 : 0.13);
      });
      froth.visible = row;
      froth.position.set(0, 0.16, 1.7 + ((t * 3) % 1));
    },
  };
}
