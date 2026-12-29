import { summit } from "./layout.mjs";

// The watchtower straddles the last stretch of street. Its open ground
// floor frames the view out to sea between the two upper halls.
export function highPass({ box, solid, ground, pine, fire, fixture }) {
  const wood = 0x45291f,
    cedar = 0x965332,
    brass = 0xe5a343,
    gold = 0xffda70,
    blue = 0x136070,
    snow = 0xeaf6fe,
    iron = 0x423942;
  const z = summit[1] - 12,
    y = ground(0, z);
  const b = (x, h, v, ...shape) => box(x, y + h, z + v, ...shape);
  const banner = (x, h, z, w) => {
    const p = (a, u, ...data) => box(x + a * w, h + u * w, z + 0.08, ...data);
    box(x, h + 1.41 * w, z, 2.18 * w, 0.14, 0.16, wood);
    for (let i = -4; i <= 4; i++) {
      const length = 3 - 0.15 * Math.abs(i);
      box(
        x + i * 0.188 * w,
        h + (1.34 - length * 0.5) * w,
        z,
        0.19 * w,
        length * w,
        0.1,
        Math.abs(i) === 4 ? brass : blue,
      );
    }
    // Stepped outstretched wings, with a gold tail and beak.
    p(0, 0, 0.187 * w, 1.45 * w, 0.065, gold);
    p(0.078, 0.64, 0.31 * w, 0.18 * w, 0.066, gold);
    for (const s of [-1, 1])
      for (let i = 1; i < 4; i++) {
        p(
          s * 0.169 * i,
          0.145 * i,
          0.178 * w,
          (0.91 - 0.157 * i) * w,
          0.064,
          gold,
        );
        p(s * 0.165, -0.59, 0.125 * w, 0.46 * w, 0.066, brass, s * 0.39);
      }
  };
  for (const s of [-1, 1]) {
    for (const v of [-1.68, 1.68]) {
      const x = s * 1.95;
      solid(x, z + v, 0.75, 0.75);
      b(x, 0.41, v, 0.86, 0.82, 0.86, 0x616477);
      b(x, 3.34, v, 0.54, 6.39, 0.54, wood);
      for (const h of [0.92, 3.1, 4.16, 6.36])
        b(x, h, v, 0.64, 0.165, 0.64, brass);
      b(1.42 * s, 3.02, v, 0.23, 1.95, 0.39, cedar, -0.79 * s);
    }
    b(s * 1.8, 7.49, 0, 0.29, 2.55, 4.1, wood);
    b(s * 1.19, 7.3, 1.93, 0.86, 1.42, 0.125, 0xffa52d);
    b(s * 1.22, 7.3, 2.02, 0.106, 1.54, 0.095, wood);
    b(s * 1.23, 7.31, 2.03, 0.95, 0.11, 0.1, wood);
    for (let i = 0; i < 11; i++) {
      const x = s * (3.27 - 0.304 * i),
        h = 8.24 + i * 0.245;
      b(x, h, 0, 0.43, 0.38, 5.66, cedar);
      b(x, h + 0.17, 0, 0.43, 0.26, 5.32, snow);
      b(x, h, 2.88, 0.39, 0.4, 0.23, wood);
      b(x, h + 0.09, 3.01, 0.19, 0.15, 0.07, brass);
    }
    b(s * 0.47, 11, 2.5, 0.27, 2.51, 0.29, wood, -s * 0.72);
    b(s * 1.23, 11.86, 2.5, 0.37, 0.48, 0.34, brass);
    banner(s * 1.94, y + 4.28, z + 2.16, 0.68);
  }
  for (let i = 0; i < 5; i++)
    b(0, 4 + i * 0.46, 0, 4.1, 0.448, 3.58, i % 2 ? 0x6b3821 : 0x844022);
  for (const h of [3.6, 6.11, 8.24]) b(0, h, 0, 5.02, 0.36, 4.33, wood);
  for (let i = 0; i < 8; i++)
    b(
      0,
      8.39 + i * 0.29,
      2.18,
      5.79 - 0.706 * i,
      0.286,
      0.22,
      i % 2 ? wood : cedar,
    );
  b(0, 7.21, 0, 3.58, 2.02, 3.62, cedar);
  b(0, 10.92, 0, 0.34, 0.32, 6.27, wood);
  banner(0, y + 6.84, z + 2.39, 1.04);
  // Step nosings, ashlar edging, and the entrance standards on the pass.
  for (let n = 84; n <= 105; n++) {
    const top = ground(0, -n);
    box(0, top - 0.14, -n + 0.503, 4.94, 0.27, 0.06, 0x796051);
    for (const s of [-1, 1]) {
      box(s * 2.55, top + 0.068, -n, 0.44, 0.225, 1.005, 0x6a6e75);
      if (n > 93) box(s * 2.55, top + 0.2, -n, 0.454, 0.075, 0.98, snow);
      if (n % 5 === 0) {
        const x = s * 2.55;
        solid(x, -n, 0.29, 0.29);
        box(x, top + 0.65, -n, 0.28, 1.4, 0.28, wood);
        fixture(x, top + 1.38, -n, 0.39, 0.16, 0.39, iron);
        fixture(x, top + 1.49, -n, 0.48, 0.087, 0.48, brass);
        fixture(x, top + 1.586, -n, 0.56, 0.131, 0.56, iron);
        box(x, top + 1.663, -n, 0.46, 0.042, 0.46, 0xef5920);
        for (const side of [-1, 1])
          for (const d of [-1, 1])
            fixture(
              x + side * 0.23,
              top + 1.717,
              -n + d * 0.23,
              0.064,
              0.237,
              0.064,
              iron,
            );
        fire(x, top + 1.67, -n, "brazier");
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = 3.05 * s;
    solid(x, -105, 0.4, 0.4);
    box(x, y + 2.34, -105, 0.29, 4.83, 0.29, wood);
    box(x, y + 4.86, -105, 0.39, 0.39, 0.39, brass, Math.PI / 4);
    banner(x, y + 2.89, -104.78, 0.93);
    for (let j = 0; j < 9; j++) {
      const z = -109 - j * 3;
      if (s > 0 && Math.abs(z + 121) <= 3) continue;
      const x = s * (13.2 + 0.72 * Math.sin(j * 7));
      const h = ground(x, z);
      if (h < 1) continue;
      pine(x, z, 6 + 2 * Math.cos(j * 4));
      for (let k = 0; k < 4; k++)
        box(
          x + s * (1 + (k % 2)),
          h + 0.06,
          z + k * 0.45,
          0.86,
          0.18,
          0.86,
          snow,
        );
    }
    for (let j = 0; j < 4; j++) {
      const x = s * (5.6 + j * 1.38),
        z = -91 - 3 * j;
      if (ground(x, z) > 2) pine(x, z, 5.5 + 0.77 * j);
    }
    // Fence the sea-facing rim with gaps for a view down the slope.
    for (let i = 0; i <= 6; i++) {
      const x = s * (4.9 + i * 1.12);
      box(x, y + 0.47, -105, 0.21, 0.98, 0.23, wood);
      box(x, y + 1, -105, 0.27, 0.14, 0.27, snow);
      if (i < 6)
        for (const h of [0.34, 0.78])
          box(x + s * 0.56, y + h, -105, 1.12, 0.14, 0.13, cedar);
    }
    solid(s * 8.26, -105, 6.9, 0.22);
  }
}
