import * as T from "three";
const { sin, cos, max, abs } = Math;
const ink = 0x241b20,
  ivory = 0xffedc7,
  honey = 0xffac36;

const sides = [-1, 1];
// Dimensions in local voxels. All the parts of each rigid segment share one draw.
export function wildModel(kind, mesh, scene) {
  const root = new T.Group();
  root.userData.fauna = true;
  root.name = kind;
  scene.add(root);
  const part = (boxes, x = 0, y = 0, z = 0) => {
    const g = mesh(boxes, root);
    g.position.set(x, y, z);
    return g;
  };
  if (kind === "Wasp nest") {
    root.scale.setScalar(0.066);
    const nest = part([
      [0, 4, 0, 4, 3, 4, 0x946239],
      [0, 2, 0, 7, 2, 7, 0xe3b36d],
      [0, 0, 0, 8, 2, 8, 0xc28e53],
      [0, -2, 0, 7, 2, 7, 0xedc483],
      [0, -4, 0, 5, 2, 5, 0xad7844],
      [0, -5, 0, 3, 1, 3, 0x70402c],
      [0, -2, 3.55, 2, 1.8, 0.3, ink],
      [0, 6, 0, 1.4, 3, 1.4, 0x614026],
    ]);
    const swarm = Array.from({ length: 5 }, () =>
      part([
        [0, 0, 0, 1.1, 1, 2, ink],
        [0, 0, -0.3, 1.2, 1.1, 0.65, honey],
        [0, 0.65, 0, 2.8, 0.23, 1, 0xd1f5ff],
      ]),
    );
    return {
      root,
      pose(t) {
        nest.rotation.z = 0.055 * sin(t * 2);
        swarm.forEach((b, i) => {
          let p = t * (2 + i * 0.23) + i * 4;
          b.position.set(
            sin(p) * (6 + i),
            sin(p * 2.3) * 3 - 2,
            cos(p) * (6 + i),
          );
          b.rotation.set(0.25 * sin(4 * p), p + 1.57, sin(t * 41) * 0.6);
        });
      },
    };
  }
  const crab = kind === "Shore crab";
  if (crab || kind === "Giant spider") {
    root.scale.setScalar(crab ? 0.057 : 0.083);
    const shell = crab ? 0xcd4326 : 0x37283e,
      edge = crab ? 0xff8743 : 0x734054;
    const body = [
      [0, 3, 0, 8, 4, 6, shell],
      [0, 5, 0, 6, 1, 4, edge],
      [0, 1.7, 2.3, 6, 1, 2, crab ? ivory : ink],
    ];
    if (!crab)
      body.push(
        [0, 4, -4, 7, 6, 7, ink],
        [0, 7, -4, 2, 0.4, 5, 0xe44525],
        [0, 7, -4, 4, 0.5, 1.5, 0xe44525],
      );
    for (const s of sides) {
      body.push(
        [
          s * 2,
          crab ? 5.4 : 3.7,
          3,
          1.5,
          crab ? 2.4 : 1.4,
          1,
          crab ? ink : 0xff5225,
        ],
        [s * 2, crab ? 6 : 4, 3.55, 0.6, 0.6, 0.3, ivory],
      );
      if (!crab)
        body.push(
          [s * 0.82, 2.1, 3.8, 0.7, 2, 1, ivory, -s * 0.17],
          [s * 0.65, 4, 3, 0.75, 0.75, 0.6, honey],
        );
    }
    const torso = part(body);
    const legs = sides.flatMap((s) =>
      Array.from({ length: 4 }, (_, j) =>
        part(
          [
            [s * 4.6, 3.8, 0, 4.5, 1, 1, edge, s * 0.54],
            [s * 7.6, 2.5, 0, 1, 5.9, 1, crab ? shell : ink, s * 0.39],
          ],
          0,
          0,
          j * 1.36 - 2,
        ),
      ),
    );
    const claws = crab
      ? sides.map((s) =>
          part(
            [
              [s * 2, 0, 1, 4, 1.3, 2, shell],
              [s * 4, 1, 2, 3, 3, 3, edge],
              [s * 4.9, 1, 4, 1.3, 2, 2, shell],
              [s * 3, 1, 4, 1, 1, 2, ivory],
            ],
            s * 2,
            3,
            2,
          ),
        )
      : [];
    return {
      root,
      pose(t, p, run, action) {
        torso.position.y = 0.3 * sin(t * 4) + action * 1.4;
        legs.forEach((g, i) => {
          g.rotation.y =
            (1.5 - (i % 4)) * (i < 4 ? 1 : -1) * 0.32 +
            sin(p + i * 3) * run * 0.17;
          g.position.y = max(0, sin(p + i * 2.9)) * run;
        });
        claws.forEach(
          (g, i) => (g.rotation.x = -0.42 - 0.45 * sin(5 * t + i * 3)),
        );
      },
    };
  }
  // coat, saddle, throat, scale, shoulder height, width, length
  const [coat, dark, bib, scale, h, w, l] = {
    Fox: [0xde5c1b, 0x87331a, ivory, 0.067, 6, 5, 10],
    Wolf: [0x828892, 0x434652, 0xe1d8c3, 0.094, 7, 6, 11],
    "Wild boar": [0x674335, 0x382528, 0x936548, 0.095, 5, 8, 11],
    Bear: [0x70432d, 0x422925, 0xbd8957, 0.13, 6, 9, 12],
    Deer: [0xbc713b, 0x73402b, ivory, 0.097, 9, 6, 11],
    Rabbit: [0xc8ae95, 0x90766b, ivory, 0.046, 4, 6, 8],
    Squirrel: [0xb8431c, 0x793021, 0xffce81, 0.037, 4, 5, 8],
  }[kind];
  root.scale.setScalar(scale);
  const deer = kind === "Deer",
    boar = kind === "Wild boar",
    bear = kind === "Bear",
    bunny = kind === "Rabbit",
    nut = kind === "Squirrel",
    canine = kind === "Wolf" || kind === "Fox";
  const broad = boar || bear,
    neck = deer ? 5 : broad ? 0 : 1.6;
  const chest = [
    [0, 0, 0, w, w * 0.86, l, coat],
    [0, w * 0.42, -0.6, w * 0.78, 0.9, l - 0.8, dark],
    [0, -w * 0.34, l * 0.29, w * 0.84, w * 0.44, l * 0.36, bib],
    [0, neck * 0.5, l * 0.39, w * 0.87, neck + w * 0.76, w * 0.66, coat],
  ];
  const head = [
    [0, 0, 1, 5.8, 5.2, 5, coat],
    [0, -0.9, 3, 5, 2.7, 1.6, bib],
    [0, -0.68, 4, broad ? 4 : 2.8, 2, 2.5, boar ? 0x92594b : bib],
    [
      0,
      -0.34,
      5.25,
      boar ? 3.8 : 1.65,
      boar ? 2 : 1,
      0.7,
      bunny ? 0xe18c86 : ink,
    ],
  ];
  if (boar)
    for (let j = 0; j < 6; j++)
      chest.push([0, 4, 4 - j * 1.5, 2.8, 3 - j * 0.34, 1.6, dark]);
  for (const s of sides) {
    const ear = bunny ? 5.8 : bear ? 2.7 : 3;
    head.push(
      [
        s * 2,
        2 + ear * 0.38,
        0.5,
        1.8,
        ear,
        1.6,
        dark,
        -s * (deer ? 0.92 : 0.19),
      ],
      [
        s * 2,
        2 + ear * 0.34,
        1.36,
        1,
        ear * 0.7,
        0.2,
        bunny ? 0xf0afa5 : coat,
        -s * (deer ? 0.92 : 0.19),
      ],
      [s * 2, 0.36, 3.56, 1.14, 1.31, 0.37, ink],
      [s * 2.13, 0.65, 3.78, 0.39, 0.39, 0.1, kind === "Wolf" ? honey : ivory],
    );
    if (kind === "Wolf")
      chest.push(
        [s * 2.4, 1, 4, 2.2, 6, 3, 0xa5adb4, s * 0.23],
        [s * 2.7, 2, 3, 1.7, 5, 3, dark, s * 0.27],
      );
    if (boar)
      head.push(
        [s * 2, -0.96, 4.64, 0.8, 2.45, 0.8, ivory, -s * 0.36],
        [s * 0.99, -0.27, 5.64, 0.6, 0.7, 0.15, ink],
      );
    if (deer) {
      head.push(
        [s * 2.7, 5, -0.5, 0.85, 6, 0.97, 0xc18957, -s * 0.3],
        [s * 4.6, 6, -0.5, 3.8, 0.86, 0.91, 0xddac72, s * 0.4],
        [s * 6.12, 8, -0.5, 0.73, 3, 0.83, ivory],
        [s * 3.5, 9, -0.5, 0.75, 2.6, 0.8, ivory],
      );
      for (let i = 0; i < 4; i++)
        chest.push([
          s * w * 0.5,
          1 + (i % 2),
          -4 + i * 1.4,
          0.24,
          0.75,
          0.85,
          ivory,
        ]);
    }
    if (canine)
      head.push(
        [s * 2.8, -1, 2, 1.5, 2, 2, bib, s * 0.41],
        [s * 1.95, 1.53, 3.56, 1.55, 0.5, 0.3, dark, s * 0.17],
      );
  }
  const body = part(chest, 0, h),
    skull = part(head, 0, h + neck, l * 0.5);
  skull.scale.setScalar(broad ? 1.29 : deer ? 0.83 : 1);
  const tail = part(
    nut
      ? [
          [0, 2, -2, 4, 8, 4, dark],
          [0, 6, -2, 6, 7, 5, coat],
          [0, 9, 0, 5, 3, 5, 0xed8b42],
          [0, 7, 2, 4, 4, 2, coat],
        ]
      : canine
        ? [
            [0, 0, -2, 3.6, 3.6, 5, coat],
            [0, 0, -5, 4, 4, 3, coat],
            [0, 0, -7, 3, 3, 2, bib],
          ]
        : [[0, 0, -0.6, 2.6, 2.6, 2.6, broad ? dark : ivory]],
    0,
    h + 1,
    -l / 2,
  );
  const legs = sides.flatMap((s) =>
    sides.map((j) => {
      const width = broad ? 3 : deer ? 1.32 : 2;
      return part(
        [
          [0, -h * 0.39, 0, width, h * 0.78, width, coat],
          [0, -h * 0.81, 0, width * 0.91, h * 0.31, width * 0.91, dark],
          [0, -h + 0.5, 0.36, width, 1, width + 1, bunny ? bib : ink],
        ],
        s * w * 0.34,
        h,
        j * l * 0.32,
      );
    }),
  );
  return {
    root,
    pose(t, p, run, action) {
      const hop =
        bunny || nut ? max(0, sin(p)) * run * 3.1 : abs(sin(p)) * run * 0.52;
      const bob = hop + 0.16 * sin(t * 3);
      body.position.y = h + bob;
      tail.position.y = h + 1 + bob;
      tail.rotation.y = 0.33 * sin(4 * t);
      tail.rotation.x =
        (nut ? -0.18 : canine ? -0.35 : 0.1) + 0.21 * sin(5 * t);
      skull.position.y = h + neck + bob + action * (bear ? 2 : -1.2);
      skull.rotation.set(
        0.09 * sin(t * 3) + action * (bear ? -0.56 : 0.65),
        0.23 * sin(t * 1.74),
        0.06 * cos(t * 2),
      );
      legs.forEach((g, i) => {
        g.rotation.x =
          run *
          0.59 *
          sin(
            p + (bunny || nut ? i % 2 : i === 0 || i === 3 ? 0 : 1) * Math.PI,
          );
        g.position.y = h + hop;
      });
    },
  };
}
