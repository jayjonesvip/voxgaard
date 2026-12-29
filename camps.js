import { camps, campFootprints } from "./layout.mjs";
export function campsites({ solid, box, fires, ground }) {
  for (const entry of campFootprints) solid(...entry);
  for (const [i, [x, z]] of camps.entries()) {
    const floor = ground(x, z),
      b = (u, h, v, ...args) => box(x + u, floor + h, z + v, ...args);
    const oak = 0x835637,
      edge = 0xb87945,
      dark = 0x48291e,
      metal = 0x647487,
      trim = 0xffc553,
      red = i % 2 ? 0x942e29 : 0x1e5965;
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI * 0.2;
      b(
        Math.sin(a) * 0.4,
        0.102,
        Math.cos(a) * 0.4,
        0.245,
        0.2 + (k % 3) * 0.024,
        0.21,
        k % 2 ? 0x737d84 : 0x535964,
        0,
        a,
      );
    }
    for (const s of [-1, 1]) {
      b(s * 0.124, 0.147, 0, 0.14, 0.14, 0.67, dark);
      b(0, 0.24, s * 0.13, 0.62, 0.117, 0.124, 0xbd5423);
    }
    b(0, 0.25, 0, 0.35, 0.09, 0.4, 0xffa52d);
    fires.push({ x, y: floor + 0.28, z, kind: "brazier" });
    // A timber idol faces the fire. Its stone base bears a pale cut rune.
    b(0, 0.42, -1, 0.73, 0.84, 0.71, 0x606471);
    b(0, 0.86, -1, 0.76, 0.097, 0.75, 0x8b9295);
    b(0, 1.39, -1, 0.5, 1.14, 0.49, oak);
    b(0, 1.93, -1, 0.62, 0.16, 0.58, dark);
    b(0, 2.08, -1, 0.47, 0.16, 0.45, edge);
    b(0, 1.53, -0.69, 0.086, 0.29, 0.18, edge);
    b(0, 0.43, -0.629, 0.043, 0.48, 0.036, 0xe5c083);
    for (const s of [-1, 1]) {
      b(s * 0.1, 0.496, -0.623, 0.044, 0.275, 0.045, 0xe5c083, -s * 0.77);
      b(s * 0.13, 1.64, -0.74, 0.128, 0.06, 0.042, dark);
      b(s * 0.13, 1.74, -0.727, 0.257, 0.075, 0.094, edge, s * 0.24);
      b(s * 0.13, 1.26, -0.727, 0.188, 0.4, 0.135, dark, -s * 0.25);
      b(s * 0.26, 1.98, -1, 0.14, 0.34, 0.18, edge, -s * 0.56);
    }
    b(0, 1.12, -0.68, 0.176, 0.41, 0.13, edge);
    b(0, 1.018, -0.65, 0.193, 0.07, 0.16, trim);
    // A painted throwing target on the reverse of the post.
    for (let i = -3; i <= 3; i++) {
      let h = 0.22 * Math.round(Math.sqrt(13 - i * i));
      b(i * 0.113, 1.19, -1.392, 0.119, h, 0.067, edge);
      if (i !== 0) b(i * 0.113, 1.19, -1.43, 0.116, h * 0.76, 0.033, red);
    }
    b(0, 1.19, -1.46, 0.177, 0.179, 0.055, 0xffe3a0, 0.785);
    b(0.95, 0.285, -1, 0.78, 0.55, 0.62, oak);
    b(0.95, 0.57, -1, 0.81, 0.11, 0.65, edge);
    for (const s of [-1, 1])
      b(0.95 + 0.245 * s, 0.31, -1, 0.092, 0.64, 0.68, metal);
    b(0.95, 0.44, -0.659, 0.141, 0.136, 0.075, trim);
  }
}
