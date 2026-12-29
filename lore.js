// Stories retold for Voxgaard. The painted panels are original designs,
// inspired by Scandinavian picture stones. Historical references in README.
const tales = [
  {
    title: "Odin’s ravens",
    line: "Huginn & Muninn",
    story: [
      "Each morning Odin sends two ravens over the world. Huginn is Thought and Muninn is Memory. They fly where no horse can carry him.",
      "When they settle on his shoulders, each whispers in one ear. A king might keep a secret from a hall full of men. How do you keep it from the bird on the roof?",
    ],
    ground: 0x17414b,
    accent: 0xc74d38,
  },
  {
    title: "Freyr’s golden boar",
    line: "Gullinbursti",
    story: [
      "Loki wagered his head that two smiths could never outdo the treasures he’d brought the gods. He even took the shape of a fly to bite Brokk at the bellows.",
      "Brokk held fast. Out of the forge came Gullinbursti, a boar with bristles of gold. Freyr rides him over land and sea, faster than any horse.",
    ],
    ground: 0x562538,
    accent: 0xc9762b,
  },
  {
    title: "Thor goes fishing",
    line: "Jörmungandr",
    story: [
      "Thor baited his hook with an ox’s head and cast it into the deep. The serpent that circles the world took the bait. Thor braced his feet so hard they went straight through the boat.",
      "Up came Jörmungandr. Thor raised his hammer, but the terrified giant Hymir cut the line. The sea closed over the serpent.",
    ],
    ground: 0x1b324d,
    accent: 0x268f90,
  },
  {
    title: "The world tree",
    line: "Yggdrasil",
    story: [
      "An eagle keeps watch high in the branches of Yggdrasil. Far below, Nidhogg gnaws at a root. Between them runs a little squirrel called Ratatosk.",
      "He knows the whole length of the world tree. What does he carry on that long journey? Every nasty word the eagle and the dragon have for each other.",
    ],
    ground: 0x183843,
    accent: 0x417f85,
  },
];

// The browser illustration and raised voxel inlays use the same pattern.
// Spans of the same colour share a box. No bitmap textures or 3D text.
const ink = {
  k: 0x14182a,
  b: 0x364365,
  s: 0x738bab,
  w: 0xffefd2,
  g: 0xffc04b,
  c: 0xd47726,
  d: 0x973b20,
  r: 0xf06038,
  l: 0x81cdab,
  t: 0x3fa29d,
  n: 0x225868,
};
const width = 33,
  height = 21;
function picture(id) {
  const rows = Array.from({ length: height }, () => Array(width).fill(""));
  const put = (x, y, tile) => {
    for (let j = 0; j < tile.length; j++) {
      const p = tile[j];
      if (p !== ".") rows[y][x + j] = p;
    }
  };
  const draw = (x, y, pattern) =>
    pattern.forEach((row, i) => put(x, y + i, row));
  const pair = (x, y, tile) => {
    put(x, y, tile);
    put(width - x - tile.length, y, [...tile].reverse().join(""));
  };
  const sparkle = (x, y) => draw(x - 1, y - 1, [".g.", "gwg", ".g."]);
  if (id === 0) {
    // Two ravens facing the morning sun, pale edges along the flight feathers.
    const bird = [
      ".......wwww",
      "......wkkkkw",
      ".....wkbkgkkgg",
      ".....wkkkkkk.cc",
      ".....wkkkkk",
      "....wskbkkkw",
      "...wskbbkkkw",
      "..wskkbkbkkw",
      "..wkkbkskkkw",
      ".wskbkskkkw",
      ".wkbbkkkkw",
      "wkkkwwkkw",
      "wkwk.g..g",
      "w.k.cgg.cgg",
    ];
    bird.forEach((row, i) => pair(0, 4 + i, row));
    draw(13, 0, [
      "...g",
      "..gcg",
      ".gcwcg",
      "gcwwwcg",
      ".gcwcg",
      "..gcg",
      "...g",
    ]);
    pair(1, 18, "ccgggggggggggc");
    pair(11, 19, ".ggg");
    pair(0, 2, ".g");
    pair(3, 0, "..g");
    pair(12, 10, ".g");
    pair(14, 11, "g");
    put(15, 12, "gwg");
    put(16, 13, "g");
  } else if (id === 1) {
    // A charging boar. Gold hackles, forward tusk and one curled tail.
    draw(0, 1, [
      "............g..g...g",
      ".........g..gg.gw..gw...g",
      ".........gg.ggwggwwggw.gw",
      "......gg.ggwggwggggggwwgw",
      "......gwgggggggggggggcggg",
      ".cc..gggggggggggggggdccggg",
      "c..cgwwggggggggggggggdggggg",
      ".c.cgwwgggcgggggggggggggkkgg",
      "...cgggggccgggggggggcggggwggggggg",
      "...cggggcccgggggggggcgggggggggcgk",
      "...ccggcccgggggggggccggggwggggcgg",
      "..c.cccccgggcccccgccgggggcwwwwcc",
      "...ccccggggccccccccccgggggccc",
      "....ccggccccc...cccgggcc",
      "....cggcc..cc...cc.cggg",
      "...cggc....cc...cc..cggg",
      "..cggc.....ccc.ccc....cgg",
      "..kkk......kkk.kkk.....kkk",
    ]);
    sparkle(3, 3);
    sparkle(29, 4);
    sparkle(29, 16);
    put(11, 0, ".c");
    put(3, 9, "c");
    put(3, 10, "c");
    put(1, 8, "cc");
    put(22, 0, "c");
  } else if (id === 2) {
    // A short-handled hammer above the coils of the sea serpent.
    draw(13, 0, [
      "...ggg",
      "...gwg",
      "...gcg",
      "...gcg",
      "...gcg",
      "..ggcgg",
      "gggwgwggg",
      "gwggcggwg",
      "gggcccggg",
      "gcgggggcg",
    ]);
    draw(0, 2, [
      ".l...l",
      "..lt.lt",
      ".lttttlll",
      "ltttttttttll",
      "tnttkgwttttt",
      "tnnttttnnwwl",
      "nttnnnt..w.w",
      ".nttlnt.rrr",
      "..nlltttll",
      "...nllltt",
      ".ltnnl",
      ".ltttnt",
      "..ntttlll",
      "...nnntttttlll........llltttll",
      "......nnnttttttttllllltttttttttn",
      "..........nnnntttttttttnnnnntttn",
      "...............nnnnnnn......nttn",
    ]);
    draw(23, 3, [
      "....ll",
      "...lttll",
      "...ltnntt",
      "....tt.lll",
      "......lttt",
      ".....lttnn",
      "....lttn",
      "...lttn",
      "..lttn",
      ".lttn",
      "lttn",
      "ttn",
    ]);
    for (let x = 0; x <= 26; x += 7)
      draw(x, 18, ["..ss", "ss..ss.", "bbbbbbb"]);
    sparkle(29, 1);
    sparkle(18, 13);
  } else {
    // The eagle, ash, messenger and roots of Yggdrasil.
    pair(8, 0, "w");
    pair(9, 1, "ww");
    pair(10, 2, "wggg");
    pair(11, 3, ".wgg");
    put(15, 0, "ww");
    put(15, 1, "wkwg");
    put(15, 2, "gww");
    put(15, 3, "ggg");
    for (const [x, y] of [
      [1, 7],
      [6, 4],
      [10, 6],
    ]) {
      pair(x, y, "..ll");
      pair(x, y + 1, ".lttll");
      pair(x, y + 2, "ltttttl");
      pair(x, y + 3, ".nnnnn");
    }
    for (let y = 4; y <= 16; y++) put(15, y, "cwg");
    for (let j = 0; j < 5; j++) {
      pair(9 + j, 8 + j, "gg");
      pair(11 + j, 12, "gg");
      pair(4 + j, 11 + j, "gg");
      pair(8 + j, 15, "cgg");
    }
    for (let j = 0; j < 4; j++) {
      pair(12 - 2 * j, 16 + j, ".gggg");
      pair(13 - j, 17 + j, ".gg");
    }
    put(14, 16, "gcwcg");
    put(15, 17, "cwg");
    put(16, 18, "g");
    draw(17, 9, ["....rr", "r..rgg", ".rg..r", ".grrr", "rggg", "c..c"]);
    pair(2, 2, ".g");
    pair(0, 15, ".w");
  }
  const spans = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < width;) {
      const mark = row[x];
      let end = x + 1;
      while (end < width && row[end] === mark) end++;
      if (mark) spans.push({ x, y, n: end - x, color: ink[mark] });
      x = end;
    }
  });
  return spans;
}

function mount(mesh, scene, site) {
  const { x, y, z, art, ground, accent } = site;
  const blocks = [];
  const relief = (u, v, depth, w, h, d, color, angle = 0) => {
    blocks.push([x + depth, y + v, z - u, d, h, w, color, 0, 0, 1, 0, angle]);
  };
  const pitch = 0.063;
  // Colour on a dark ground, flanked by carved rails and brass pins.
  relief(0, 0, -0.082, 2.56, 1.73, 0.143, 0x593725);
  relief(0, 0, -0.009, 2.39, 1.59, 0.053, ground);
  for (const sign of [-1, 1]) {
    relief(0, sign * 0.798, 0.011, 2.69, 0.135, 0.102, 0x93532d);
    relief(0, sign * 0.741, 0.056, 2.4, 0.039, 0.048, 0xffc668);
    relief(0, sign * 0.824, 0.067, 2.51, 0.041, 0.022, accent);
    relief(sign * 1.203, 0, 0.021, 0.166, 1.824, 0.117, 0x683b21);
    relief(sign * 1.109, 0, 0.041, 0.034, 1.5, 0.047, 0xefaf45);
    for (let k = -2; k <= 2; k++) {
      relief(
        sign * 1.201,
        k * 0.293,
        0.085,
        0.126,
        0.126,
        0.043,
        accent,
        Math.PI / 4,
      );
      relief(
        sign * 1.201,
        k * 0.293,
        0.109,
        0.054,
        0.054,
        0.024,
        0xffc668,
        Math.PI / 4,
      );
    }
    for (const s of [-1, 1]) {
      relief(
        s * 1.205,
        sign * 0.799,
        0.089,
        0.185,
        0.185,
        0.074,
        0x352a26,
        Math.PI / 4,
      );
      relief(
        s * 1.205,
        sign * 0.799,
        0.133,
        0.117,
        0.117,
        0.03,
        0xffc668,
        Math.PI / 4,
      );
    }
  }
  for (const { x: u, y: v, n, color } of art) {
    const raised = color === ink.g || color === ink.w;
    relief(
      (u + (n - width) / 2) * pitch,
      (10 - v) * pitch,
      0.031,
      n * pitch,
      pitch,
      raised ? 0.054 : 0.037,
      color,
    );
  }
  const panel = mesh(blocks, scene, false);
  panel.userData.detail = true;
  panel.computeBoundingSphere();
}

const hex = (n) => "#" + n.toString(16).padStart(6, "0");
function illustration(site) {
  const colors = new Map();
  for (const { x, y, n, color } of site.art)
    colors.set(
      color,
      (colors.get(color) || "") +
        "M" +
        x +
        " " +
        y +
        "h" +
        n +
        "v1h-" +
        n +
        "Z",
    );
  const paths = Array.from(
    colors,
    ([color, d]) => '<path fill="' + hex(color) + '" d="' + d + '"/>',
  ).join("");
  return (
    '<svg aria-hidden="true" viewBox="-1 -1 35 23" shape-rendering="crispEdges">' +
    paths +
    "</svg>"
  );
}
export function villageLore({ towns, mesh, scene, ground, clear }) {
  // Flush with the east wall of the north hall. Nothing is added to the
  // walk grid, the save roster or the island's random stream.
  const sites = towns.map(([a, b, name], id) => {
    const site = {
      ...tales[id],
      name,
      x: a - 3.205,
      y: ground(a, b) + 1.395,
      z: b - 7.85,
      art: picture(id),
    };
    mount(mesh, scene, site);
    return site;
  });
  function focus(player, eye, yaw, pitch) {
    const dx = Math.sin(yaw);
    if (dx > -0.25) return null;
    for (const site of sites) {
      const range = (site.x - player.x) / dx;
      if (range < 0 || range > 4.9) continue;
      const z = player.z - Math.cos(yaw) * range;
      if (
        Math.abs(site.z - z) > 1.345 ||
        Math.abs(eye + Math.tan(pitch) * range - site.y) > 0.91
      )
        continue;
      if (clear({ x: site.x, z })) return site;
    }
    return null;
  }
  function show(panel, site, speaker) {
    panel.innerHTML =
      '<section class="saga" style="--pigment:' +
      hex(site.ground) +
      '">' +
      '<div class="origin">' +
      site.name +
      "</div><h1>" +
      site.title +
      "</h1>" +
      '<div class="inlay">' +
      illustration(site) +
      "</div>" +
      '<div class="legend">' +
      site.line +
      "</div>" +
      site.story.map((text) => "<p>" + text + "</p>").join("") +
      (speaker ? '<div class="teller">As told by ' + speaker + "</div>" : "") +
      "</section>";
  }
  return { sites, focus, show };
}

// Carved finials share the buildings' existing static batch. Keep them
// above the crossbar and out of the wind deformation used by the cloth.
export function finial(box, x, z, id) {
  const brass = 0xefaf45,
    rim = 0xffd47b,
    dark = 0x271f2c,
    oak = 0x804825,
    slate = 0x526781,
    steel = 0xaab5b8,
    bone = 0xffedcb,
    amber = 0xb57021;
  const b = (u, h, v, ...args) => box(x + 0.665 + u, 3.745 + h, z + v, ...args);
  b(0, 0.042, 0, 1.395, 0.085, 0.24, oak);
  b(0, 0.09, 0, 1.32, 0.039, 0.256, brass);
  if (id === 0) {
    for (const s of [-1, 1]) {
      b(s * 0.405, 0.16, 0, 0.112, 0.131, 0.155, brass);
      b(s * 0.384, 0.346, 0, 0.277, 0.324, 0.228, dark, s * 0.284);
      b(s * 0.313, 0.547, 0, 0.225, 0.235, 0.235, 0x19233a);
      b(s * 0.153, 0.536, 0, 0.176, 0.075, 0.112, amber);
      b(s * 0.23, 0.579, 0, 0.034, 0.034, 0.25, brass);
      b(s * 0.452, 0.327, 0, 0.195, 0.268, 0.241, slate, s * 0.3);
      b(s * 0.495, 0.304, 0, 0.12, 0.22, 0.248, 0x344361, s * 0.3);
      b(s * 0.585, 0.221, 0, 0.262, 0.085, 0.165, dark, -s * 0.386);
    }
  } else if (id === 1) {
    // Gullinbursti and the row of upturned bristles along his back.
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        b(s * 0.31 - 0.067, 0.22, k * 0.105, 0.105, 0.235, 0.092, amber);
        b(s * 0.31 - 0.067, 0.137, k * 0.105, 0.12, 0.06, 0.104, dark);
      }
    }
    b(-0.083, 0.429, 0, 0.87, 0.346, 0.359, brass);
    b(0.382, 0.428, 0, 0.31, 0.295, 0.29, brass);
    b(0.582, 0.374, 0, 0.212, 0.144, 0.187, amber);
    b(0.415, 0.466, 0, 0.05, 0.048, 0.305, dark);
    b(0.552, 0.375, 0, 0.084, 0.195, 0.27, bone, -0.35);
    b(0.622, 0.476, 0, 0.065, 0.098, 0.27, bone, -0.68);
    b(-0.576, 0.532, 0, 0.18, 0.045, 0.049, amber, -0.463);
    b(0.327, 0.601, 0, 0.073, 0.161, 0.219, amber, -0.28);
    for (let k = 0; k < 6; k++)
      b(
        0.193 - k * 0.108,
        0.601,
        0,
        0.075,
        0.286 - 0.023 * k,
        0.135,
        rim,
        0.381,
      );
  } else if (id === 2) {
    // The hammer with a turquoise inset and iron-bound handle.
    b(0, 0.47, 0, 0.143, 0.71, 0.152, oak);
    b(0, 0.865, 0, 0.23, 0.115, 0.21, brass);
    for (let k = 0; k < 3; k++)
      b(0, 0.505 + k * 0.113, 0, 0.167, 0.042, 0.19, amber);
    b(0, 0.286, 0, 0.816, 0.295, 0.266, slate);
    b(0, 0.325, 0, 0.562, 0.332, 0.284, steel);
    for (const s of [-1, 1]) b(s * 0.385, 0.295, 0, 0.135, 0.361, 0.315, brass);
    b(0, 0.309, 0, 0.241, 0.241, 0.306, amber, 0.785);
    b(0, 0.309, 0, 0.14, 0.14, 0.32, 0x28afac, 0.785);
  } else {
    b(0, 0.19, 0, 0.308, 0.18, 0.144, amber);
    b(0, 0.39, 0, 0.277, 0.44, 0.25, 0x684231);
    b(0, 0.677, 0, 0.278, 0.229, 0.266, bone);
    b(0.166, 0.655, 0, 0.149, 0.084, 0.118, brass);
    b(0.071, 0.714, 0, 0.042, 0.047, 0.275, dark);
    for (const s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const u = (0.186 + j * 0.125) * s,
          v = 0.476 + 0.075 * j;
        b(u, v, 0, 0.148, 0.39 - 0.035 * j, 0.146, 0x684231);
        b(u, v + 0.156 - 0.017 * j, 0, 0.153, 0.067, 0.167, rim);
        b(u, v - 0.164 + 0.021 * j, 0, 0.118, 0.106, 0.169, 0xe6c388);
      }
  }
  return [
    [0xba2822, 0x861f1c],
    [0x327456, 0x1b493d],
    [0x27738b, 0x1b4459],
    [0x38558a, 0x1f365a],
  ][id];
}
