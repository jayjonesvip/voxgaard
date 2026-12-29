export const joints = {
  body: [0, 0, 0],
  arm: [-5, 12, 0],
  off: [5, 12, 0],
  left: [-1.85, 6, 0],
  right: [1.85, 6, 0],
  axe: [-5.38, 7.3, 3.48],
  shield: [5.28, 8.26, 4.47],
};
// Dye, woven border, base hair and highlights by permanent villager ID.
// All five share the same joints as the original worker and use the same tools.
const dresses = {
  16: [0x893c4b, 0xf2bc64, 0xa55522, 0xe69043],
  14: [0x398786, 0xf6cc75, 0xb46037, 0xd89351],
  0: [0x197b81, 0xe69c41, 0xe3a236, 0xffd776], // Astravox
  2: [0x8d4831, 0xe5b566, 0xca872e, 0xffbf56], // Voxyrsa
  4: [0x9f3854, 0x65baba, 0xf1ba58, 0xffe8a2], // Sigvox
  6: [0x527647, 0xf6b64c, 0xf1b449, 0xffdf83], // Voxinga
  8: [0x315b93, 0xe8b24b, 0xdea048, 0xffd476], // Runvox
};
// Mark movable features on the original box arrays. Their indices survive batching.
function feature(body, role, ...block) {
  block.feature = role;
  body.push(block);
}
function brow(body, ...block) {
  feature(body, "brow", ...block);
}
function eyes(body, s, fair = false) {
  const y = fair ? 15.65 : 15.62,
    z = fair ? 3 : 3.06;
  feature(body, "white", s * 1.75, y, z, 1.54, 0.94, 0.32, 0xffeed3);
  feature(body, "iris", s * 1.57, y, z + 0.19, 0.86, 0.98, 0.26, 0x302328);
  feature(
    body,
    "light",
    s * 1.57 - 0.16,
    y + 0.21,
    z + 0.341,
    0.23,
    0.22,
    0.06,
    0xfff3d4,
  );
}
function mouth(body, y, z, color) {
  feature(body, "mouth", 0, y, z, 1.44, 0.29, 0.21, color);
  for (const s of [-1, 1])
    feature(body, "corner", s * 0.87, y, z, 0.42, 0.26, 0.19, color);
  // The teeth rest just behind the lips until a shout or grimace.
  feature(body, "teeth", 0, y, z - 0.09, 1.32, 0.21, 0.08, 0xffe6c2);
}
function dressWorker(parts, id, skin, leather, dark, gold) {
  const [dye, trim, hair, light] = dresses[id],
    linen = 0xffe2af,
    honey = 0xb56d24,
    bronze = 0xb57021;
  const b = (...a) => parts.body.push(a);
  // Flax shift under a flared wool apron, with a woven border at the hem.
  b(0, 10.6, 0, 7.4, 4.1, 4.4, linen);
  b(0, 9.14, 0, 7.6, 3.48, 4.8, dye);
  b(0, 6.15, 0, 7.75, 2.2, 5, dye);
  b(0, 4.55, 0, 8.38, 1.7, 5.55, dye);
  b(0, 3.12, 0, 9.04, 1.52, 6.06, dye);
  b(0, 2.74, 0, 9.12, 0.55, 6.15, trim);
  b(0, 2.07, 0, 9.19, 0.72, 6.24, linen);
  b(0, 7.45, 0, 7.88, 0.84, 5.02, leather);
  b(-0.62, 7.45, 2.54, 1.33, 0.91, 0.27, gold);
  b(2.83, 6.85, 2.66, 1.42, 1.65, 0.77, 0x925132);
  b(2.83, 7.1, 3.1, 1.5, 0.65, 0.22, leather);
  b(2.83, 7.01, 3.24, 0.37, 0.35, 0.1, gold);
  for (const s of [-1, 1]) {
    b(s * 2.46, 11.72, 0, 1.1, 2.06, 4.6, dye);
    b(s * 2.46, 10.96, 2.51, 1.27, 1.55, 0.44, bronze);
    b(s * 2.46, 11.02, 2.81, 0.92, 1.19, 0.27, gold);
    b(s * 2.46, 11.25, 2.97, 0.47, 0.42, 0.1, linen);
    b(s * 3, 4.29, 2.8, 0.43, 2.33, 0.15, trim);
    b(s * 2.75, 3.8, 3.08, 0.44, 0.8, 0.14, trim);
    const arm = s < 0 ? parts.arm : parts.off;
    arm.push(
      [s * 5, 10.4, 0, 2.84, 4, 3.78, linen],
      [s * 5, 8.39, 0.71, 2.64, 2.54, 3.15, linen],
      [s * 5, 8.15, 0.92, 2.83, 0.88, 3.29, dye],
      [s * 5, 7.8, 0.92, 2.88, 0.34, 3.34, trim],
      [s * 5, 7.24, 2.65, 2.5, 2.43, 2.59, skin],
    );
  }
  for (let j = -2; j <= 2; j++)
    b(
      j * 0.8,
      9.63 + j * j * 0.166,
      2.63,
      0.63,
      0.63,
      0.5,
      j % 2 ? gold : 0x57cad4,
    );
  // A stepped fringe and swept sides meet a tied coil high on the back.
  b(0, 15.53, 0, 7.12, 6.06, 5.91, skin);
  b(0, 15.93, -2.74, 7.58, 5.73, 1.49, honey);
  b(0, 18.57, 0, 8.03, 1.88, 6.91, hair);
  b(0, 19.57, -0.22, 6.51, 0.86, 5.55, light);
  b(0, 19.93, -2.65, 3.57, 0.95, 3.26, dye);
  b(0, 21.16, -2.95, 4.48, 2.32, 4.26, hair);
  b(0, 21.35, -3.03, 5.25, 1.61, 3.25, hair);
  b(0, 22.43, -2.87, 3.32, 0.78, 3.17, light);
  b(0, 21.23, -5.09, 2.59, 1.67, 0.48, honey);
  b(0.47, 21.38, -5.37, 1.09, 0.75, 0.27, light);
  const part = id === 2 || id === 6 ? -1 : 1;
  for (const s of [-1, 1]) {
    b(s * 3.65, 17.14, -0.16, 0.95, 3.31, 6.66, hair);
    b(s * 3.72, 15.28, -0.82, 0.81, 2.5, 3.6, honey);
    b(s * 3.45, 16.45, 2.85, 0.85, 2.6, 1.15, hair);
    b(s * 3.66, 15.77, 2.82, 0.48, 1.86, 0.9, light);
    b(s * 2.2, 16.64, -3.48, 2.43, 2.75, 0.54, hair, -s * 0.22);
    b(s * 1.43, 17.84, -3.81, 2.45, 0.69, 0.48, light, s * 0.34);
    eyes(parts.body, s, true);
    brow(
      parts.body,
      s * 1.81,
      16.56,
      3.12,
      1.7,
      0.36,
      0.32,
      0x8a522c,
      -s * 0.09,
    );
    b(s * 2.5, 14.76, 3.01, 1.17, 0.57, 0.19, 0xd78162);
  }
  for (let i = 0; i < 4; i++) {
    b(part * (0.04 - i * 0.85), 18.18 - i * 0.21, 3.36, 1.16, 1.32, 0.58, hair);
    b(
      part * (0.04 - i * 0.85),
      18.65 - i * 0.21,
      3.69,
      1.11,
      0.43,
      0.19,
      light,
    );
  }
  b(1.79 * part, 17.84, 3.31, 1.56, 1.43, 0.58, light);
  b(0, 14.99, 3.18, 0.92, 1.09, 0.8, 0xd98b5a);
  mouth(parts.body, 13.91, 3.11, 0x78322c);
}
// A fantasy silhouette for two ranks. Keep the sockets behind the brow
// and clear of the forward arc of the axe. All pieces share the body batch.
function helmetHorns(b, style) {
  const royal = style === "gilt",
    iron = 0x303346,
    band = royal ? 0xefaf45 : 0xaab5b8;
  for (const s of [-1, 1]) {
    const piece = (u, y, w, h, d, c, angle = 0, z = -0.83) =>
      b(s * u, y, z, w, h, d, c, s * angle);
    piece(4.13, 18.91, 1.12, 2.38, 2.73, iron);
    piece(4.6, 18.96, 0.67, 2.11, 2.43, band, 0.1);
    piece(4.61, 18.93, 0.46, 0.56, 0.28, royal ? 0x8c1724 : iron, 0, 0.43);
    piece(5.23, 19.07, 0.93, 1.86, 1.96, 0xae7645, 0.17);
    piece(5.52, 19.14, 0.32, 1.96, 2.03, band, 0.2);
    if (royal) {
      piece(6.22, 19.47, 1.53, 1.73, 1.78, 0xe2b874, 0.4);
      piece(7.02, 20.24, 1.86, 1.36, 1.49, 0xffdc9c, 0.94);
      piece(7.42, 21.21, 0.98, 1.5, 1.11, 0xffedbc, -0.18);
      piece(7.25, 22.29, 0.69, 1.18, 0.77, 0xfff4d2, 0.36);
      piece(6.83, 23.03, 0.39, 0.88, 0.48, 0xfff9e4, 0.68);
      piece(7.41, 21.45, 1.09, 0.38, 1.17, band);
    } else {
      piece(5.99, 19.39, 1.05, 1.49, 1.55, 0xd5ae7c, 0.49);
      piece(6.52, 20.05, 1.13, 1.43, 1.21, 0xedc891, -0.52);
      piece(6.92, 20.89, 0.76, 1.12, 0.84, 0xfce1af, -0.26);
      piece(7.09, 21.68, 0.42, 0.78, 0.53, 0xfff0cd, -0.12);
    }
  }
}

// Local origin at the grip, with a silver lip and a hooked metal terminal.
// A narrow grip keeps the fingers visible on both the world and view models.
// Index the liquid separately so the view model can empty without
// splitting the horn into additional draw calls.
export function drinkingHorn(tonic = true, surface = []) {
  const silver = 0xaab5b8,
    bright = 0xe4ece5,
    gold = 0xffc553,
    bronze = 0xb57021,
    rim = 0x494552,
    liquid = tonic ? 0x98142a : 0x9a4813;
  const horn = [
    [6.65, -0.61, 0, 0.36, 0.79, 0.5, bright, 0.08],
    [6.6, -1.23, 0, 0.47, 0.69, 0.58, silver, -0.15],
    [6.38, -1.96, 0, 0.68, 0.99, 0.78, bronze, -0.38],
    [6.04, -2.61, 0, 0.87, 0.95, 0.93, gold, -0.61],
    [5.46, -3.16, 0, 1.07, 0.88, 1.05, 0x4f2b21, 0.61],
    [4.71, -3.59, 0, 1.09, 1.06, 1.21, 0x603421, 0.4],
    [4.22, -3.75, 0, 0.25, 1.23, 1.37, gold, 0.21],
    [3.52, -3.85, 0, 1.31, 1.28, 1.37, 0x804421, 0.03],
    [2.36, -3.55, 0, 1.67, 1.55, 1.65, 0x925226, -0.42],
    [1.27, -2.76, 0, 1.85, 1.93, 1.9, 0xbb7135, 0.72],
    [0.53, -1.64, 0, 2.06, 1.97, 2.05, 0xd18c42, 0.33],
    [0.12, -0.28, 0, 2.26, 1.71, 2.22, 0xdfa557, 0.12],
    [0, 0.86, 0, 2.47, 1.34, 2.44, 0xe5aa5b],
    [0, 1.48, 0, 2.73, 0.26, 2.67, bronze],
    [0, 1.64, 0, 2.84, 0.19, 2.81, gold],
    [0, 2.15, 0, 2.85, 0.86, 2.85, 0xefbd74],
    [0, 2.98, 0, 3.21, 0.93, 3.19, 0xffde9d],
  ];
  function layer(y, h, r, c) {
    for (const s of [-1, 0, 1]) {
      const w = s ? 1.56 : 2,
        d = s ? 0.27 : 1.46;
      horn.push([0, y, s * r * 0.865, r * w, h, r * d, c]);
    }
  }
  layer(3.44, 0.21, 1.77, bronze);
  layer(3.92, 0.79, 1.81, silver);
  layer(4.37, 0.25, 1.932, bright);
  layer(4.506, 0.037, 1.716, rim);
  layer(4.534, 0.032, 1.565, 0x361c24);
  const fill = horn.length;
  layer(4.56, 0.035, 1.46, liquid);
  horn.push(
    [-0.37, 4.59, -1.04, 1.03, 0.05, 0.19, tonic ? 0xff7070 : 0xffc75a],
    [-0.99, 4.59, -0.74, 0.22, 0.05, 0.48, tonic ? 0xff9390 : 0xffde90],
  );
  for (let i = fill; i < horn.length; i++) surface.push(i);
  for (const s of [-1, 1]) {
    horn.push(
      [0, 3.94, s * 1.83, 0.8, 0.8, 0.15, bronze, 0.785],
      [0, 3.94, s * 1.93, 0.55, 0.55, 0.1, gold, 0.785],
      [0, 3.94, s * 2, 0.32, 0.32, 0.08, tonic ? 0xbf253a : 0x1f7070, 0.785],
      [s * 1.82, 3.9, 0, 0.1, 0.49, 0.49, rim, 0.0],
      [s * 1.92, 3.9, 0, 0.14, 0.36, 0.36, gold],
    );
    for (const k of [-1, 1]) {
      horn.push(
        [k * 0.93, 3.93, s * 1.825, 0.21, 0.5, 0.09, rim, k * 0.61],
        [k * 1.17, 3.93, s * 1.825, 0.21, 0.5, 0.09, rim, -k * 0.61],
        [k * 0.74, 3.93, s * 1.831, 0.21, 0.23, 0.14, bright],
      );
    }
  }
  return horn;
}
export function figure(
  friend = false,
  hair = 0xb64b18,
  coat = 0xa4211c,
  rank,
  id,
) {
  let parts = { body: [], left: [], right: [], arm: [], off: [] },
    p = parts.body;
  const b = (...a) => p.push(a),
    skin = 0xe6a16d,
    iron = 0x647487,
    shine = 0xaab5b8,
    dark = 0x302732,
    leather = 0x60331f,
    gold = 0xefaf45,
    level = rank?.style ?? rank?.level ?? 1,
    trim = level >= 4 ? gold : shine;
  for (let s of [-1, 1]) {
    p = s < 0 ? parts.left : parts.right;
    b(s * 1.85, 3, 0, 3.1, 6, 3.45, 0x453436);
    b(s * 1.85, 1, 0.56, 3.4, 2, 4.65, leather);
    b(s * 1.85, 2.5, 0, 3.3, 0.66, 3.62, 0x916035);
  }
  if (friend && dresses[id]) {
    dressWorker(parts, id, skin, leather, dark, gold);
    return parts;
  }
  p = parts.body;
  b(0, 8.65, 0, 7.64, 7, 4.5, friend ? coat : 0x44383a);
  b(0, 5.68, 0, 8.1, 1.66, 4.8, coat);
  b(0, 7.32, 0, 8, 1.18, 4.88, leather);
  b(0, 7.33, 2.53, 1.65, 1.32, 0.36, gold);
  b(0, 7.32, 2.75, 0.98, 0.71, 0.14, 0x472f26);
  b(0.4, 7.32, 2.87, 0.87, 0.21, 0.18, gold);
  for (const s of [-1, 1]) {
    b(s * 2.99, 7.31, 2.55, 0.32, 0.32, 0.21, gold, 0.785);
    b(s * 1.89, 7.34, 2.53, 0.41, 1.32, 0.25, 0x916035);
    (s < 0 ? parts.left : parts.right).push([
      s * 1.85,
      2.14,
      0.57,
      3.34,
      0.23,
      4.64,
      0x301f1c,
    ]);
  }
  b(0, 10.9, -2.56, 9, friend ? 3 : 10, 1.05, coat);
  b(0, 12, 0, 9, 2.24, 5.68, coat);
  for (let i = -3; i <= 3; i++)
    b(
      i,
      11.6 + Math.abs(i) * 0.3,
      2.87,
      1,
      1.37,
      0.62,
      friend ? 0xf2cf92 : 0x836659,
    );
  for (let s of [-1, 1]) b(s * 3.3, 11.52, 3.21, 0.88, 0.96, 0.42, gold);
  b(0, 15.54, 0, 7.39, 6.35, 6, skin);
  b(0, 15, -2.85, 8, 7, 1.16, hair);
  for (let s of [-1, 1]) {
    b(s * 3.52, 15, 0, 0.87, friend ? 8 : 4, 6.05, hair);
    eyes(parts.body, s);
    brow(
      parts.body,
      s * 1.92,
      16.38,
      3.3,
      2.21,
      0.53,
      0.44,
      0x50271c,
      s * 0.15,
    );
  }
  b(0, 14.97, 3.42, 1.2, 1.42, 1.19, 0xd58b5b);
  if (!friend) {
    b(0, 12.65, 2.52, 7.18, 3.25, 2.4, hair);
    for (let i = -3; i <= 3; i++)
      b(
        i,
        11.86 + Math.abs(i) * 0.68,
        3.43,
        1,
        4,
        1.03,
        i % 2 ? hair : 0x913b16,
      );
    mouth(parts.body, 13.35, 4.11, 0x37181b);
    for (let s of [-1, 1])
      b(s * 1.22, 14.04, 4.09, 2.23, 0.94, 0.54, 0xe37928, -s * 0.24);
    b(-2.48, 18.76, 3.78, 1.74, 1.24, 0.18, 0x8497a8);
    b(0, 18.3, 0, 8.58, 2.62, 7.43, iron);
    b(0, 20, 0, 6.65, 1.31, 6, iron);
    b(0, 20.89, 0, 3.89, 0.64, 3.96, shine);
    b(0, 17.24, 0, 8.98, 1.04, 7.86, dark);
    b(0, 17.64, 0, 9, 0.37, 7.94, trim);
    for (const s of [-1, 1]) {
      for (let i = 1; i <= 3; i++)
        b(s * i * 1.08, 17.19, 3.96, 0.33, 0.33, 0.18, trim, 0.785);
      b(s * 1.12, 11.68, 4.01, 0.74, 0.46, 0.24, trim);
      b(s * 1.12, 11.24, 4, 0.59, 0.35, 0.21, 0x70361b);
    }
    b(0, 16.56, 4, 0.94, 3.74, 0.52, trim);
    b(0, 19.15, 3.75, 0.94, 2.35, 0.4, trim);
    if (rank?.horns) helmetHorns(b, rank.horns);
    if (level === 5) {
      b(0, 20.12, 0, 1.09, 1.46, 6.36, gold);
      b(0, 21.01, 0, 1.09, 0.81, 4.25, gold);
      for (let s of [-1, 1]) {
        b(s * 1.93, 18.69, 3.77, 3.57, 0.51, 0.39, gold, s * 0.32);
        b(s * 2.93, 18.37, 3.82, 0.64, 0.62, 0.38, gold);
      }
    }
    for (let s of [-1, 1]) {
      b(3.97 * s, 15.54, 0, 1.03, 3.47, 6.6, iron);
      b(2.81 * s, 17.13, 4, 0.49, 0.48, 0.22, gold);
    }
  } else {
    mouth(parts.body, 13.99, 3.13, 0x623129);
    for (const s of [-1, 1]) {
      b(2.54 * s, 14.8, 3.047, 0.8, 0.35, 0.13, 0xdb8960);
      b(2.93 * s, 18.32, 3.45, 0.64, 0.4, 0.21, gold);
    }
    b(0, 18.42, 0, 8, 1.8, 6.68, hair);
    b(0, 19.5, 0, 7, 0.7, 5.45, hair);
    b(0, 18.65, 0, 8.48, 1.74, 7.18, coat);
    b(0, 20, 0, 6.22, 1.22, 5.85, coat);
  }
  for (let s of [-1, 1]) {
    p = s < 0 ? parts.arm : parts.off;
    b(s * 5, 10.5, 0, 2.95, 4, 4, coat);
    b(s * 5, 8, 1, 2.8, 3.2, 3.2, leather);
    b(s * 5, 7.24, 2.7, 2.7, 2.53, 2.64, skin);
    if (!friend) {
      b(s * 5.02, 12.1, 0, 3.45, 1.7, 4.63, iron);
      b(s * 5, 11.32, 0, 3.7, 0.56, 4.88, trim);
      b(s * 5, 8.7, 1, 3, 0.64, 3.6, iron);
      if (level >= 3) {
        const fur = level === 5 ? 0xe1cfaa : 0x796559;
        b(s * 5, 13.15, 0, 3.85, 1.28, 5.04, fur);
        b(s * 6.37, 12.54, 0, 1.88, 1.28, 5.31, fur);
      }
    }
  }
  if (!friend) {
    p = parts.axe = [];
    b(-5.7, 9, 3.48, 0.93, 13, 0.98, 0x693924, 0.18);
    b(-6.2, 12.71, 3.48, 3.65, 2.7, 1.33, iron);
    b(-8.3, 12.45, 3.48, 2.55, 4.19, 1.27, iron);
    b(-9.5, 12.36, 3.48, 0.91, 4.94, 1.29, shine);
    b(-10.05, 12.33, 3.48, 0.41, 5.32, 1.31, 0xe4ece5);
    p = parts.shield = [];
    for (let i = -5; i <= 5; i++) {
      let h = Math.round(Math.sqrt(30 - i * i));
      b(5.28 + i, 8.26, 4.47, 1, 2 * h, 1, level === 5 ? gold : iron);
      b(
        5.28 + i,
        8.26,
        5,
        0.97,
        2 * h - 1.34,
        0.44,
        i % 2 ? coat : (rank?.stripe ?? 0x81201b),
      );
    }
    if (level >= 2) {
      b(5.28, 8.26, 5.25, 0.87, 9.45, 0.18, trim);
      if (level >= 3) b(5.28, 8.26, 5.25, 9.5, 0.84, 0.18, trim);
      if (level === 5)
        for (let s of [-1, 1])
          for (let t of [-1, 1])
            b(
              5.28 + s * 2.07,
              8.26 + t * 2.07,
              5.31,
              0.68,
              5.84,
              0.23,
              gold,
              s * t * 0.785,
            );
    }
    // Hammered boss and a broken ring of iron fasteners.
    for (let i = 0; i < 8; i++) {
      const ang = ((i + 0.5) * Math.PI) / 4;
      b(
        5.28 + Math.sin(ang) * 4.42,
        8.26 + Math.cos(ang) * 4.42,
        5.31,
        0.39,
        0.39,
        0.24,
        trim,
        0.785,
      );
    }
    b(5.28, 8.26, 6.36, 1.65, 1.65, 0.19, iron, 0.785);
    b(5.28, 8.26, 6.5, 0.83, 0.83, 0.17, shine);
    b(5.28, 8.26, 5.37, 3.48, 3.56, 0.88, dark);
    b(5.28, 8.26, 5.92, 2.68, 2.68, 0.75, trim);
    for (let s of [-1, 1])
      for (let t of [-1, 1])
        b(5.28 + s * 3, 8.26 + t * 3, 5.32, 0.56, 0.56, 0.48, gold);
  }
  return parts;
}
export function sword() {
  let a = [],
    b = (...v) => a.push(v);
  for (let i = -2; i <= 2; i++) {
    let h = 36 - Math.abs(i) * 2.1;
    b(
      i * 0.84,
      h / 2,
      0,
      0.84,
      h,
      0.96,
      [0xfbffff, 0xc0dfe7, 0x65869c, 0x93afc6, 0xe4fbff][i + 2],
    );
  }
  b(0, 0, 0, 12, 1.5, 2, 0x67391e);
  b(0, 0.43, 0.11, 11, 0.86, 2.2, 0xffc553);
  for (let s of [-1, 1]) b(s * 5.56, -0.64, 0, 1.5, 2.21, 2.4, 0xd6922b);
  b(0, 0.28, 0.24, 3.32, 2.78, 2.36, 0xb57021);
  b(0, 0.31, 1.51, 1.6, 1.56, 0.5, 0x53d9e3);
  b(0, -6.6, 0, 1.76, 11.4, 1.76, 0x5a291d);
  for (let j = 0; j < 8; j++)
    b(0, -2 - j * 1.37, 0, 1.96, 0.51, 1.98, 0x9b5131);
  b(0, -12.26, 0, 2.67, 0.85, 2.12, 0xb57021);
  b(0, -13, 0, 3.64, 1.6, 2.7, 0xefab38);
  b(0, -14, 0, 2.5, 0.53, 2, 0xd6922b);
  return { blade: a };
}

export function elderFigure(id, staff = true) {
  const woman = id % 2 === 1;
  const [dye, trim] = [
    [0x36496c, 0xcf9f52],
    [0x723042, 0xf4c870],
    [0x325649, 0xc48544],
    [0x514575, 0xc7ddef],
  ][id - 10];
  const p = figure(true, 0xa09a8d, dye, null, woman ? 0 : 1);
  if (woman) {
    const palette = new Map([
      [0x197b81, dye],
      [0xe69c41, trim],
      [0xe3a236, 0xc1bcb2],
      [0xffd776, 0xf9efda],
      [0x8a522c, 0x756e67],
    ]);
    for (const block of Object.values(p).flat())
      block[6] = palette.get(block[6]) ?? block[6];
  }
  // Replace the worker brows, and bring the lips forward through the grey beard.
  p.body = p.body.filter(
    (b) =>
      b.feature !== "brow" &&
      (woman || !["mouth", "corner", "teeth"].includes(b.feature)),
  );
  const b = (...a) => p.body.push(a);
  if (!woman) {
    mouth(p.body, 13.68, 4.09, 0x61332b);
    b(0, 13.07, 2.87, 6.23, 2.39, 1.32, 0x928d82);
    for (let i = -2; i <= 2; i++) {
      b(
        i,
        11.86 + Math.abs(i) * 0.51,
        3.47,
        1.05,
        3.02,
        0.87,
        i % 2 ? 0xe6ddc8 : 0xc9c4bc,
      );
      if (i)
        b(i, 14.05, 3.48, 1.12, 0.63, 0.89, 0xeee7d6, -Math.sign(i) * 0.18);
    }
    b(0, 10.41, 3.51, 1.97, 0.49, 1.1, trim);
    b(0, 9.7, 3.47, 1.36, 1.01, 0.96, 0xe5dcc3);
    b(0, 19.03, 0.03, 8.56, 0.49, 7.22, trim);
  }
  for (const s of [-1, 1]) {
    brow(p.body, 1.8 * s, 16.54, 3.36, 2.02, 0.51, 0.39, 0xe9e2ce, -s * 0.11);
    b(2.37 * s, 14.95, 3.12, 1.04, 0.21, 0.27, 0xb57355, s * 0.12);
    b(s * 3.68, 12.67, 0, 2.07, 1.45, 5.83, 0x8f8171);
    b(s * 3.46, 12.33, 2.77, 2.13, 1.26, 0.85, 0xc8bba5, -s * 0.33);
    b(s * 3.14, 11.62, 3.3, 0.89, 0.89, 0.34, trim, 0.785);
  }
  // The seated pipe smoker needs his free hand for the bowl.
  if (!staff) return p;
  // A forked ash staff in the free hand.
  p.off.push(
    [5, 6.71, 3.43, 0.65, 13.25, 0.68, 0x77401e],
    [5, 1, 3.43, 0.79, 1.3, 0.78, 0x647487],
    [5, 12.68, 3.43, 0.84, 0.53, 0.83, trim],
    [5.36, 13.98, 3.42, 0.67, 1.99, 0.68, 0xb87945, -0.42],
    [4.66, 13.91, 3.42, 0.61, 1.86, 0.67, 0x98623e, 0.38],
    [5, 14.25, 3.79, 0.71, 0.74, 0.42, 0x39b0ae, 0.785],
  );
  return p;
}
