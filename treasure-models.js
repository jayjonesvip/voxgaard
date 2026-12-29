// The ground models and the satchel's miniature views share these voxels.
const gold = 0xffbe45,
  sun = 0xffed9c,
  bronze = 0xae5826,
  steel = 0xa8c6de,
  ice = 0xf2ffff,
  slate = 0x455876,
  ink = 0x172034,
  blue = 0x138aed,
  cyan = 0x71ffff,
  cream = 0xffedc1,
  ochre = 0xbd7b40,
  red = 0xe9283f,
  coal = 0x362232,
  wood = 0x713b20;
export const carvings = {};
let parts;
function make(id) {
  parts = carvings[id] = [];
}
function b(x, y, z, w, h, d, c) {
  parts.push([x, y, z, w, h, d, c]);
}
function pair(x, ...rest) {
  b(x, ...rest);
  b(-x, ...rest);
}
function jewel(x, y, z, c, h) {
  b(x, y, z, 3.4, 3.4, 1, gold);
  b(x, y, z + 0.54, 2.45, 2.45, 0.65, c);
  b(x - 0.5, y + 0.5, z + 0.92, 0.9, 0.9, 0.24, h);
}
function ring(y, c, hi, low) {
  pair(5, y, 0, 2.1, 6, 3, c);
  pair(4, y + 3.5, 0, 2, 2, 3, hi);
  pair(4, y - 3.5, 0, 2, 2, 3, low);
  for (const s of [-1, 1]) {
    b(0, y + s * 4.8, 0, 6, 2, 3, s > 0 ? hi : c);
    pair(3, y + s * 4.6, 0, 1.5, 1.6, 3, c);
  }
  pair(5, y, 1.56, 0.78, 3, 0.2, hi);
  b(0, y - 5.72, 0, 6, 0.5, 3, low);
}
make("silver");
ring(0, steel, ice, slate);
pair(2.6, 4.9, 0, 0.84, 2.5, 3.4, gold);
jewel(0, 5, 1.25, blue, cyan);
pair(3, -4.7, 1.55, 0.6, 1, 0.25, slate);
make("rage");
ring(0, bronze, gold, wood);
pair(3.8, 5.4, 0, 1.65, 3, 2, gold);
pair(4.4, 6.8, 0, 1, 1.6, 1.5, sun);
b(0, 4.6, 1, 6, 3.5, 3, coal);
jewel(0, 4.8, 2.4, red, 0xffac66);
pair(2, -4.6, 1.6, 0.8, 1.5, 0.3, red);
make("whet");
b(0, 0, 0, 13, 4.2, 5, slate);
b(0, 1.9, 0, 12, 1.1, 4.6, steel);
b(0, -2, 0, 12, 1, 4.4, ink);
b(-0.2, 0, 2.5, 10, 2.8, 0.2, 0x677c8e);
for (let i = 0; i < 3; i++) b(1 + i, 1.5 - i, 0.1, 1, 0.54, 5.2, ice);
b(-4, 0, 0, 3.5, 5.3, 5.6, wood);
for (let i = 0; i < 3; i++) b(-5 + i, 0, 0, 0.6, 5.6, 5.9, ochre);
b(-4, 0, 3, 1, 1, 0.25, sun);
make("wolf");
b(0, 0.2, 0, 8, 10, 3, 0x343c56);
pair(3, -0.5, 1, 1.5, 9, 2, 0x586b85);
pair(4.85, -2, 0, 2, 8, 2.4, slate);
pair(6, -4, 0, 1.2, 4, 2, ink);
b(0, -4.9, 0, 10, 2, 3, ink);
pair(2, -5.9, 0, 3, 1.5, 2.6, ink);
pair(3, 3, 0.7, 5.5, 3.5, 3.8, 0x99a7b6);
pair(4.8, 1.6, 1.6, 2.6, 2.8, 2, cream);
pair(5.5, 2.9, 1, 2, 2.6, 2.5, ice);
pair(3.4, 3.8, 2, 2, 2, 2, ice);
b(0, 5, 0, 5, 2, 3, ink);
pair(2, 6.3, 0, 1.5, 2.4, 2, slate);
jewel(0, 2.2, 2.4, 0x0c978f, cyan);
make("raven");
b(0, 5.4, 0, 3, 3, 1.4, gold);
b(0, 5.6, 0.7, 1.3, 1.5, 0.4, ink);
b(0, 0, 0, 4, 7, 3, ink);
b(0, 2, 1, 3, 3, 2, slate);
b(1, 2.4, 2, 1, 1, 0.4, cyan);
b(2.5, 1.6, 0, 2, 1.35, 2, gold);
for (let i = 0; i < 3; i++) {
  pair(3.2 + i * 1.6, 0.3 + i * 1.35, 0, 1.9, 4.5 + i * 0.6, 2, ink);
  pair(3.2 + i * 1.6, 1.6 + i * 1.5, 1, 0.86, 1.64, 0.3, i === 2 ? ice : steel);
}
pair(1.3, -4, 0, 1.3, 3.4, 2, slate);
b(0, -4.5, 0, 1.4, 4, 2, ink);
jewel(0, -0.9, 1.4, blue, cyan);
make("hide");
b(0, 0, 0, 8, 11, 2, 0x64402c);
b(0, -0.6, 1, 7, 9, 1, 0x798449);
for (let s of [-1, 1]) {
  pair(4, 4 * s, 0, 3, 3, 2.25, 0x935739);
  pair(5.5, s * 5.65, 0, 2.2, 2.4, 2, ochre);
  pair(4, 2.8 * s, 1, 1.4, 1.5, 1, 0x929b56);
  pair(2.5, 1.7 * s, 1.7, 1.6, 1.65, 0.8, 0xaeb968);
}
b(0, 0, 1.65, 2.4, 10, 0.6, 0x485a30);
for (let i = 0; i < 5; i++) b(-0.18, -3.5 + 1.8 * i, 2, 1, 1, 0.4, cream);
make("bone");
b(0, 0, 0, 12, 3.2, 3.5, 0xd8b380);
b(0, 0.75, 1.8, 10, 1.35, 0.28, cream);
for (let s of [-1, 1]) {
  pair(5.7, 1.62 * s, 0, 3.6, 3, 4, cream);
  pair(6, 2.8 * s, 0, 2, 0.9, 3, s > 0 ? ice : ochre);
}
b(-1, 0, 0, 3.4, 3.8, 4, wood);
pair(1.25, 0, 0, 0.72, 4, 4.35, bronze);
b(0, 0, 2.2, 1.36, 1.6, 0.5, gold);
function tooth() {
  b(1, 3, 0, 6, 4, 4, 0xdba763);
  b(1, 1, 0, 5, 3.8, 3.8, cream);
  b(0.4, -1, 0, 4, 2, 3.4, cream);
  b(-0.55, -2.8, 0, 3, 2, 3, 0xf9d491);
  b(-1.6, -4, 0, 2.4, 1.8, 2.4, cream);
  b(-3, -5, 0, 2, 1.3, 1.6, ice);
  b(-1, 2, 2, 0.95, 3, 0.4, ice);
  b(2.5, 3, 2, 0.55, 2, 0.3, ochre);
}
make("tooth");
tooth();
b(1, 5, 0, 5, 1.5, 3.4, ochre);
b(2.2, 6, 0, 2, 1, 3, wood);
make("fang");
tooth();
b(1, 4, 0, 6.4, 2.7, 4.25, gold);
jewel(1, 4, 2, 0x00886e, cyan);
b(1, 6, 0, 2, 1.5, 2, sun);
pair(2.5, 6.7, 0, 3, 1.1, 1.2, wood);
pair(4.2, 7.45, 0, 1, 1.9, 1, bronze);
pair(5.2, 8, 0, 1.3, 1, 1, wood);
make("heart");
b(0, 1, 0, 12, 5, 5, slate);
pair(3, 4, 0, 4, 3, 4, steel);
b(0, -2, 0, 8, 2, 4, slate);
b(0, -4, 0, 5, 2, 3, ink);
b(0, -5.6, 0, 2, 1.5, 2, slate);
pair(3, 2.9, 2, 3.5, 2, 1.3, 0x8ca9b0);
b(-3, 3.6, 2.4, 2, 1, 0.6, ice);
for (let [x, y] of [
  [0, 2],
  [-1, 1],
  [0, 0],
  [1, -1],
  [0, -2],
  [0, -3.2],
])
  b(x, y, 2.58, 1.2, 1.25, 0.5, 0xff7934);
b(-0.3, 0.5, 2.84, 1, 1, 0.3, sun);
function gem(base, dark, light, glint) {
  b(0, 0, 0, 6, 9, 5, base);
  b(0, 0, 0, 9, 5, 4, dark);
  pair(3, 0, 2, 1.4, 6, 1, base);
  b(0, 0, 0, 3.6, 12, 3, dark);
  b(-1, 1, 2.6, 2, 6, 0.65, light);
  b(1, 0, 2.55, 2, 7, 0.55, dark);
  b(-1.5, 2.3, 3, 1.3, 1.6, 0.3, glint);
  b(-0.5, 4, 1.9, 1, 2, 0.5, light);
}
make("night");
gem(0x7046cd, 0x27134e, 0xba8bff, ice);
b(0, 6, 0, 4, 1.6, 4, steel);
b(0, -5, 0, 4, 1.6, 4, steel);
pair(4.5, 0, 0, 1.6, 2, 5, gold);
b(1, -0.6, 3, 2, 1.2, 0.35, ice);
b(0.7, 1, 3, 1, 2, 0.4, ice);
b(2, 0.1, 3, 1, 1, 0.45, ice);
make("stone");
gem(0x078df4, 0x123b99, cyan, ice);
for (let i = 0; i < 5; i++) b(i - 2, 1.3 - i * 0.7, 3.1, 1.1, 0.7, 0.33, ice);
make("deep");
gem(0x009265, 0x044437, 0x5cff92, cream);
for (let i = 0; i < 4; i++) {
  pair(1.4 + i, -5 + i, 2, 1.3, 1.9, 1.2, i % 2 ? ochre : gold);
  pair(4.2 + i * 0.45, 1 + i, 0, 1.32, 2, 1.4, i % 2 ? 0x77d458 : 0x2ea04b);
}
pair(3.8, 4, 0, 2.5, 2.2, 2, 0x5cce57);
pair(2.5, 5, 0, 1.2, 2, 2, 0xb0eb62);
b(0, 0.6, 3.3, 1.5, 2, 1, sun);
make("king");
b(0, -4, 0, 2.1, 6, 2, wood);
for (let i = 0; i < 3; i++) b(0, -2.4 - i * 1.32, 0, 2.35, 0.45, 2.35, bronze);
b(0, -6.5, 0, 3.5, 1.6, 2.8, gold);
b(0, 2, 0, 5, 6, 1.7, steel);
b(0, 2, 1, 1.2, 6, 0.4, slate);
b(-2, 5.25, 0, 1, 2.5, 1.7, ice);
b(-1, 5, 0, 1, 1.3, 1.7, steel);
b(1.9, 5.2, 0, 1, 1.25, 1.7, steel);
b(-2, 2, 1, 1, 6, 0.2, ice);
b(0, -1, 0, 11, 1.65, 2.5, gold);
pair(5, -0.1, 0, 1.7, 2.7, 2.4, sun);
jewel(0, -1, 1.9, blue, cyan);
make("coin");
for (const [size, depth, c] of [
  [12, 2, bronze],
  [11, 2.5, gold],
  [9, 3, 0xbd6616],
  [8, 3.1, 0xe59828],
]) {
  b(0, 0, 0, size, size * 0.62, depth, c);
  b(0, 0, 0, size * 0.62, size, depth, c);
  b(0, 0, 0, size * 0.84, size * 0.84, depth, c);
}
b(0, -2, 1.6, 6, 1, 0.55, sun);
pair(3, -1, 1.6, 1.3, 1.6, 0.55, sun);
b(0, 1, 1.6, 1, 6, 0.5, sun);
b(1.3, 1.5, 1.6, 2, 2.8, 0.55, cream);
b(-1.4, 1, 1.6, 1.3, 2, 0.55, bronze);
pair(4, 2, 1.6, 0.74, 0.8, 0.45, sun);
function rope(x, y, z, i) {
  b(x, y, z, 2.1, 2.1, 2, i % 2 ? ochre : gold);
  b(x - 0.32, y + 0.42, z + 1, 0.94, 0.68, 0.16, i % 2 ? cream : sun);
}
make("knot");
for (let s of [-1, 1])
  for (let i = 0; i < 14; i++) {
    const r = (i * Math.PI) / 7;
    rope(
      s * (2.8 + 2.7 * Math.cos(r)),
      3.5 * Math.sin(r),
      0.8 * s * Math.cos(r),
      i,
    );
  }
for (let i = 0; i < 5; i++) rope(-1.25 + i * 0.63, 3 - i * 1.42, 1.9, i);
for (let s of [-1, 1]) {
  rope(3 * s, -4, 0, s);
  rope(4 * s, -5.5, 0, 2);
  b(5 * s, -6.7, 0, 1, 2, 1, cream);
}
b(0, 0, 3, 3.8, 1.5, 0.4, 0x137dde);
make("strand");
for (let i = 0; i < 10; i++) {
  rope(-3 + i * 0.65, -5.6 + i * 1.24, 0, i);
  rope(-1.55 + i * 0.65, -5.6 + i * 1.24, 0.08, i + 1);
}
b(0.65, 0.1, 1.3, 4, 2, 1, blue);
b(2.5, -1.2, 1, 2, 1, 1, cyan);
b(3.5, -2.2, 1, 1, 1, 1, blue);
b(1.6, 6.4, 0, 0.9, 1.9, 1, cream);
b(5, 6, 0, 1, 1.9, 1, sun);
b(-4, -6, 0, 1, 2, 1, sun);
carvings.lining = carvings.hide;
carvings.rim = carvings.bone;
carvings.crown = [
  ...carvings.king.slice(0, 5),
  [0, 2.3, 0, 3.6, 7, 2, ice],
  [0, 2.3, 1, 1, 7, 1, blue],
  [0, 6.6, 0, 1.65, 2, 1.5, ice],
  ...carvings.king.slice(-5),
];

carvings.horn = [
  [2, 4, 0, 9, 2.6, 8, 0xc86b15],
  [2, 5.35, 0, 9.4, 1, 8.4, 0xffdc65],
  [2, 5.89, 0, 7.7, 0.32, 6.7, 0x083765],
  [0.5, 6.08, 1, 3, 0.18, 1, 0x31e7fc],
  [2, 2.4, 0, 8.6, 0.85, 7.5, 0xf1ae43],
  [2, 1, 0, 7.8, 2.45, 6.9, 0xffe8af],
  [1, -1, 0, 7, 2.4, 6, 0xedc282],
  [0, -2.8, 0, 6, 2, 5, 0xd68a42],
  [-2, -4, 0, 5, 1.8, 4, 0xce7331],
  [-3.9, -4, 0, 1.5, 3, 4.4, 0xffc658],
  [-5.4, -4, 0, 2, 2, 3, 0xffc743],
  [-6.5, -3, 0, 1.7, 2, 2.6, 0xcde4ed],
  [2, 2.8, 4, 3.5, 3.7, 1, 0xffc247],
  [2, 2.8, 4.5, 2.15, 2.45, 0.6, 0x00b7dd],
  [1.5, 3.4, 4.84, 0.85, 0.85, 0.2, 0xefffff],
  [-0.5, 0.25, 3.45, 1, 1.9, 0.3, 0xfff6d9],
  [5.5, 6.6, 0, 1.5, 2.4, 1.5, gold],
  [-1.5, 6.6, 0, 1.5, 2.4, 1.5, gold],
  [2, 6.7, 3.75, 1.7, 2.6, 1.2, sun],
  [-7, -1.5, 0, 1.25, 2, 2, gold],
];
