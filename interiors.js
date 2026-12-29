// The same side platforms serve as plank beds and seats. The alcoves by
// the entrance remain empty for people taking cover on either side.
const oak = 0x804825,
  beam = 0x563322,
  edge = 0xb87945,
  pitch = 0x43241c,
  flax = 0xffe1ac,
  straw = 0xf5b953,
  iron = 0x505b68,
  steel = 0xaab5b8;
const stone = [0x858880, 0x616477, 0x928979, 0x77766d, 0x65707b];
const wool = [
  [0x287f8c, 0x123f52, 0xe99539],
  [0xb53f35, 0x662535, 0xffc653],
  [0x556f3d, 0x243e35, 0xf5b84a],
  [0x465d9f, 0x282d53, 0xe8984a],
  [0x9c415d, 0x502642, 0x8ccac5],
];
export const platform = { x: 2.04, z: -1.06, w: 0.88, d: 5.04 };

function bedding(b, s, palette) {
  const [dye, deep, trim] = palette;
  const x = s * platform.x;
  b(x, 0.3, platform.z, 0.8, 0.49, platform.d, beam);
  for (let i = 0; i < 3; i++)
    b(
      s * 1.65,
      0.15 + i * 0.15,
      platform.z,
      0.095,
      0.143,
      platform.d,
      i === 1 ? oak : 0x93532d,
    );
  for (const z of [-3.45, -1.13, 1.33]) {
    b(1.62 * s, 0.325, z, 0.13, 0.59, 0.145, pitch);
    b(1.54 * s, 0.43, z, 0.036, 0.056, 0.068, steel);
  }
  b(x, 0.584, platform.z, 0.88, 0.122, platform.d, edge);
  // Wool cover folded back over a fleece. Stagger the tufts at the edge.
  b(x, 0.714, -2.11, 0.83, 0.146, 2.48, 0xcaa271);
  b(x, 0.825, -3.05, 0.62, 0.15, 0.45, flax);
  b(x, 0.907, -3.08, 0.55, 0.06, 0.36, 0xe8ce9f);
  b(x, 0.822, -1.91, 0.856, 0.096, 1.56, dye);
  b(s * 1.62, 0.716, -1.91, 0.082, 0.308, 1.56, dye);
  b(x, 0.906, -2.575, 0.87, 0.099, 0.29, deep);
  b(x, 0.959, -2.495, 0.876, 0.017, 0.055, trim);
  for (const [z, w, c] of [
    [-1.69, 0.067, trim],
    [-1.51, 0.22, deep],
    [-1.51, 0.067, flax],
    [-1.33, 0.067, trim],
  ]) {
    b(x, 0.876 + (c === flax ? 0.013 : 0), z, 0.865, 0.014, w, c);
    b(s * (1.571 - (c === flax ? 0.01 : 0)), 0.714, z, 0.02, 0.31, w, c);
  }
  for (let i = 0; i < 7; i++) {
    const h = i % 2 ? 0.114 : 0.17;
    b(
      s * 1.623,
      0.562 - h / 2,
      -1.206 - i * 0.22,
      0.065,
      h,
      0.093,
      i % 2 ? flax : trim,
    );
  }
  // Carved stag tines are a Voxgaard motif. Keep the curved profile stepped.
  const back = -3.493;
  b(x, 0.928, back, 0.87, 0.86, 0.13, oak);
  b(x, 1.31, back, 0.88, 0.113, 0.171, edge);
  b(x, 1.455, back, 0.33, 0.235, 0.17, pitch);
  b(x, 1.4, back + 0.103, 0.17, 0.196, 0.078, straw, 0.785);
  for (const k of [-1, 1]) {
    b(x + k * 0.372, 1.069, back, 0.109, 1.052, 0.185, pitch);
    b(x + k * 0.372, 1.587, back, 0.14, 0.089, 0.2, edge);
    for (let i = 0; i < 5; i++)
      b(
        x + k * (0.088 + i * 0.094),
        1.535 + i * 0.07,
        back + 0.074,
        0.144,
        0.113,
        0.105,
        i < 2 ? 0xd7a469 : flax,
      );
    for (let i = 0; i < 3; i++)
      b(
        x + k * (0.182 + i * 0.141),
        1.755 + i * 0.105,
        back + 0.074,
        0.067,
        0.204,
        0.087,
        flax,
      );
    b(x + k * 0.485, 1.974, back + 0.074, 0.073, 0.183, 0.074, flax);
  }
  // Rolled sheepskin on the seat, with an uneven cut edge.
  b(x, 0.69, 0.69, 0.79, 0.09, 1.21, 0xc29566);
  for (let i = 0; i < 6; i++) {
    const w = i === 0 || i === 5 ? 0.58 : i % 2 ? 0.82 : 0.91;
    b(
      x,
      0.748,
      0.18 + i * 0.19,
      w,
      0.086,
      0.196,
      i % 3 === 0 ? 0xe3c18b : 0xf6d7a6,
    );
  }
  b(x, 0.856, 1.2, 0.762, 0.194, 0.235, 0xc59162);
  b(x, 0.948, 1.2, 0.71, 0.055, 0.158, flax);
}

function textile(b, palette) {
  const [dye, deep, trim] = palette;
  b(0, 2.89, -3.65, 2.22, 0.092, 0.095, edge);
  b(0, 1.875, -3.671, 1.794, 1.99, 0.064, deep);
  b(0, 1.884, -3.63, 1.45, 1.792, 0.029, dye);
  for (const s of [-1, 1]) {
    b(s * 0.823, 1.883, -3.627, 0.055, 1.978, 0.035, trim);
    b(0, 1.884 + s * 0.868, -3.601, 1.47, 0.067, 0.035, trim);
    for (let i = -3; i <= 3; i++)
      b(
        i * 0.147,
        1.884 + s * (0.616 - Math.abs(i) * 0.147),
        -3.603,
        0.149,
        0.147,
        0.044,
        flax,
      );
    b(s * 0.585, 1.884, -3.603, 0.157, 0.16, 0.048, flax);
    b(s * 0.46, 2.923, -3.668, 0.105, 0.228, 0.153, deep);
  }
  b(0, 1.884, -3.599, 0.475, 0.475, 0.047, deep, 0.785);
  b(0, 1.884, -3.56, 0.258, 0.258, 0.046, trim, 0.785);
  for (let i = -6; i <= 6; i++)
    b(
      i * 0.134,
      0.819,
      -3.661,
      0.083,
      i % 2 ? 0.194 : 0.137,
      0.047,
      i % 2 ? dye : trim,
    );
}

function pot(b) {
  const z = -0.79;
  b(0, 2.349, z, 0.043, 1.652, 0.045, iron);
  for (let i = 0; i < 8; i++)
    b(0, 1.597 + i * 0.181, z, i % 2 ? 0.104 : 0.065, 0.075, 0.079, 0x788089);
  for (const s of [-1, 1]) {
    b(s * 0.185, 1.391, z, 0.047, 0.548, 0.044, iron, s * 0.74);
    b(s * 0.359, 1.184, z, 0.087, 0.119, 0.087, steel);
  }
  b(0, 0.816, z, 0.447, 0.161, 0.423, 0x423436);
  b(0, 0.929, z, 0.627, 0.217, 0.546, 0x34303a);
  b(0, 0.963, z, 0.542, 0.257, 0.628, 0x3d3a3c);
  b(0, 1.081, z, 0.671, 0.147, 0.653, iron);
  b(0, 1.15, z, 0.711, 0.059, 0.689, 0x858880);
  b(0, 1.182, z, 0.598, 0.015, 0.58, 0x582d23);
  b(0, 1.19, z, 0.548, 0.013, 0.54, 0xb65320);
  for (let i = 0; i < 6; i++)
    b(
      Math.sin(i * 2) * 0.18,
      1.208,
      z + Math.cos(i * 2) * 0.16,
      0.078,
      0.042,
      0.085,
      [0xffbb53, 0xa1a44b, 0xed9040][i % 3],
    );
}

function shelf(b, s, variant) {
  const x = 2.235 * s,
    z = 0.442;
  b(x, 1.66, z, 0.46, 0.089, 1.953, edge);
  for (const k of [-1, 1])
    b(s * 2.356, 1.505, z + k * 0.693, 0.22, 0.276, 0.122, oak);
  const clay = [0xbc6336, 0xd98751, 0x758e93];
  for (let j = 0; j < 3; j++) {
    const v = z + j * 0.368 - 0.61;
    const c = clay[(variant + j) % 3];
    if (variant % 3 === 0) {
      b(x, 1.811, v, 0.337, 0.208, 0.277, wool[(variant + j) % 5][0]);
      b(x, 1.815, v, 0.344, 0.221, 0.056, flax);
    } else {
      const h = j % 2 ? 0.327 : 0.192;
      b(x, 1.704 + h / 2, v, 0.245, h, 0.235, c);
      b(x, 1.748 + h, v, 0.171, 0.104, 0.173, c);
      b(x, 1.814 + h, v, 0.204, 0.044, 0.199, flax);
      b(x, 1.703 + h * 0.69, v, 0.252, 0.05, 0.243, 0xffb457);
    }
  }
  for (let i = 0; i < 3; i++)
    b(
      x,
      1.755 + i * 0.076,
      z + 0.64,
      0.338,
      0.094,
      0.353,
      i === 2 ? 0xc28a4d : oak,
    );
  // Bunches of herbs and seed heads suspended from the rafters.
  for (let j = 0; j < 3; j++) {
    const u = s * (1.11 + j * 0.27),
      y = 2.41 + (j % 2) * 0.137;
    b(u, (y + 3.075) / 2, z - 0.222, 0.018, 3.075 - y, 0.018, flax);
    b(u, y - 0.069, z - 0.222, 0.047, 0.19, 0.053, straw);
    for (let i = -1; i <= 1; i++)
      b(
        u + 0.044 * i,
        y - 0.189 - Math.abs(i) * 0.056,
        z - 0.222 + 0.046 * i,
        0.075,
        0.218,
        0.086,
        variant % 2
          ? [0x9c9b43, 0x73893f, 0xb8b45d][i + 1]
          : [0xd28a2f, 0xffc45c, 0xe0a645][i + 1],
        i * 0.285,
      );
  }
}
// Households keep different things by the beds. Use the same batch for
// household tools, dyed skeins and the painted shields above the bunks.
function wallRack(b, s, style) {
  const x = 2.39 * s,
    z = -1.89;
  const [dye, deep, trim] = wool[style % 5];
  if (style % 3 === 0) {
    for (let i = -5; i <= 5; i++) {
      const h = 0.096 * Math.round(Math.sqrt(31 - i * i)),
        v = z + i * 0.093;
      b(x, 1.89, v, 0.077, 2 * h, 0.094, iron);
      for (const k of [-1, 1])
        b(
          2.331 * s,
          1.89 + (k * (h - 0.043)) / 2,
          v,
          0.061,
          h - 0.046,
          0.092,
          i === 0 ? trim : k * i < 0 ? dye : deep,
        );
    }
    b(2.286 * s, 1.89, z, 0.055, 0.065, 0.924, trim);
    b(2.251 * s, 1.89, z, 0.091, 0.263, 0.254, iron);
    b(2.186 * s, 1.89, z, 0.074, 0.155, 0.158, steel);
    return;
  }
  b(x, 2.203, z, 0.084, 0.087, 1.4, edge);
  for (let i = -1; i <= 1; i++) {
    const v = z + 0.398 * i;
    b(2.314 * s, 2.194, v, 0.143, 0.064, 0.076, beam);
    if (style % 3 === 1) {
      const yarn = [dye, flax, trim][i + 1];
      b(2.295 * s, 1.89, v, 0.124, 0.681, 0.246, yarn);
      b(2.29 * s, 1.88, v, 0.151, 0.143, 0.257, oak);
      b(2.291 * s, 2.05, v, 0.145, 0.192, 0.049, beam);
      b(2.291 * s, 1.693, v, 0.14, 0.133, 0.045, beam);
    } else {
      b(2.318 * s, 1.904, v, 0.073, 0.632, 0.076, oak);
      b(2.318 * s, 2.06, v + 0.048, 0.122, 0.164, 0.29, iron);
      b(2.318 * s, 2.04, v + 0.183, 0.124, 0.22, 0.043, steel);
      b(2.317 * s, 1.647, v, 0.086, 0.075, 0.089, trim);
    }
  }
}
// Paired beast heads on the crossed beams and household colours on the lintel.
// Batched with the furniture so this trim shares its distance cutoff.
function facade(b, style, [paint, shade, gold]) {
  for (const s of [-1, 1]) {
    const put = (x, ...rest) => b(s * x, ...rest);
    const head = (x, ...rest) => put(1.58 + x, ...rest);
    head(0.88, 6.08, 4.42, 0.46, 0.43, 0.39, beam);
    head(1.13, 6.09, 4.42, 0.42, 0.24, 0.32, oak);
    head(1.29, 6.18, 4.42, 0.16, 0.18, 0.36, beam);
    head(1.08, 5.85, 4.42, 0.46, 0.09, 0.28, beam, s * 0.13);
    head(1.18, 5.95, 4.42, 0.08, 0.14, 0.19, flax);
    head(0.71, 6.32, 4.42, 0.18, 0.31, 0.26, beam, s * 0.46);
    head(0.93, 6.11, 4.63, 0.15, 0.13, 0.06, straw);
    head(0.95, 6.11, 4.67, 0.055, 0.086, 0.03, pitch);
    head(0.84, 6.24, 4.63, 0.34, 0.07, 0.08, edge, -s * 0.25);
    for (const h of [5.68, 5.8]) head(0.72, h, 4.42, 0.36, 0.066, 0.4, gold);
    for (const h of [1.12, 1.96]) put(1.62, h, 4.29, 0.85, 0.1, 0.27, beam);
    for (const x of [1.31, 1.93]) put(x, 1.54, 4.29, 0.1, 0.78, 0.17, oak);
    put(1.76, 2.25, 4.47, 1.44, 0.17, 0.04, shade);
    for (let i = 0; i < 5; i++)
      put(
        1.22 + i * 0.27,
        2.25,
        4.5,
        0.104,
        0.104,
        0.035,
        i % 2 ? paint : gold,
        Math.PI / 4,
      );
    for (const h of [0.34, 1.97, 2.25]) {
      put(2.6, h, 4.2, 0.321, 0.17, 0.41, iron);
      put(2.6, h, 4.43, 0.075, 0.075, 0.06, straw, Math.PI / 4);
    }
    put(2.6, 1.16, 4.39, 0.15, 1.43, 0.045, paint);
    for (const h of [0.63, 1.16, 1.69])
      put(2.6, h, 4.425, 0.13, 0.13, 0.045, gold, Math.PI / 4);
    for (let j = 0; j < 11; j++) {
      const h = 0.26 + ((j + style) % 3) * 0.045;
      put(
        2.64,
        h / 2,
        -3.65 + j * 0.73,
        0.32,
        h,
        0.715,
        stone[(j * 3 + style) % 5],
      );
    }
    put(2.735, 2.06, 0, 0.11, 0.28, 8, beam);
    put(2.8, 2.06, 0, 0.05, 0.13, 8, paint);
    for (const z of [-3.8, -2, 0, 2, 3.8]) {
      put(2.751, 1.29, z, 0.17, 2.01, 0.19, beam);
      put(2.76, 2.05, z, 0.23, 0.25, 0.24, iron);
      put(2.89, 2.05, z, 0.05, 0.095, 0.095, gold);
    }
  }
}
export function furnish(b, style) {
  facade(b, style, wool[style % 5]);
  const colors = wool[style % 5];
  // Stone footing, two rows of roof posts and tie beams above the aisle.
  for (let row = 0; row < 2; row++)
    for (let j = 0; j < 7; j++)
      b(
        (j - 3) * 0.734,
        0.17 + row * 0.265,
        -3.782,
        0.719,
        0.251,
        0.147,
        stone[(j + row * 2 + style) % 5],
      );
  for (const z of [-2.984, -0.79, 0.22, 2.95]) {
    b(0, 3.117, z, 4.767, 0.211, 0.195, beam);
    for (const s of [-1, 1]) {
      b(s * 2.32, 1.576, z, 0.241, 3.099, 0.217, beam);
      b(s * 2.02, 2.8, z, 0.132, 0.933, 0.137, oak, s * 0.78);
      b(s * 2.32, 2.297, z, 0.287, 0.082, 0.252, edge);
    }
  }
  for (const s of [-1, 1]) {
    bedding(b, s, s === -1 ? colors : wool[(style + 1) % 5]);
    shelf(b, s, style + (s === 1 ? 1 : 0));
    wallRack(b, s, style + (s === 1 ? 1 : 0));
    for (let j = 0; j < 8; j++)
      b(
        0.45 * s,
        0.241,
        -1.157 + j * 0.331,
        0.205,
        0.306 - (j % 3) * 0.027,
        0.317,
        stone[(style + j) % 5],
      );
    for (let j = 0; j < 3; j++)
      b(
        (j - 1) * 0.315,
        0.237,
        1.31 * s,
        0.306,
        0.317 - (j % 2) * 0.058,
        0.163,
        stone[(style + 2 * j) % 5],
      );
  }
  textile(b, colors);
  pot(b);
}
