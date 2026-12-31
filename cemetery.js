import { figure } from "./models.mjs";
import { human } from "./skarvik-models";
const { sin, cos, abs, hypot, atan2, min, max } = Math;
import { graveX as cx, graveZ as cz } from "./layout.mjs";
const name = "Eirvox",
  description = "Woman in black";

function mourningDress() {
  const data = figure(true, 0x422c25, 0x16161d, null, 4);
  const colors = new Map([
    [0x9f3854, 0x15161d],
    [0x65baba, 0x495268],
    [0xffe2af, 0x242531],
    [0xf1ba58, 0x462c25],
    [0xffe8a2, 0x845037],
    [0xb56d24, 0x34211d],
    [0x57cad4, 0x7499ad],
    [0xefaf45, 0xa5a6ad],
    [0xb57021, 0x494351],
    [0x8a522c, 0x523328],
  ]);
  for (const list of Object.values(data))
    for (const b of list) b[6] = colors.get(b[6]) ?? b[6];
  // Black wool hood, folded mantle, and the blue thread of the Cut Rope.
  data.body = data.body.filter((b) => b[1] < 19.6);
  data.body.push(
    [0, 19.7, -0.1, 8.9, 1.5, 8.25, 0x181a23],
    [0, 20.65, -0.4, 7.3, 0.68, 6.7, 0x272937],
    [0, 15.5, -3.9, 9.25, 8.5, 2, 0x161821],
    [0, 9.4, -3.22, 10, 6, 1.7, 0x10111b],
    [0, 5.8, -3.3, 9.7, 2.2, 1.3, 0x202332],
    [0, 18.99, 3.91, 8.55, 0.41, 0.38, 0x393d50],
    [0, 12.16, 2.48, 8.38, 1.15, 0.75, 0x1b1b28],
    [0, 11.7, 3, 0.85, 0.8, 0.36, 0x97abb0],
  );
  for (const s of [-1, 1])
    data.body.push(
      [s * 4.13, 15.9, -0.45, 1.17, 6.8, 7.6, 0x171923],
      [s * 3.98, 16.04, 3.46, 0.58, 5.8, 0.52, 0x333543],
      [s * 4.26, 12.5, -1, 2.53, 1.46, 6.26, 0x1d2029],
      [s * 2.2, 11.85, 2.77, 4.12, 0.55, 0.48, 0x37394a, s * 0.19],
      [s * 2.8, 6, -3.91, 0.6, 5.24, 0.5, 0x31323c],
    );
  return data;
}
export function cemetery({
  mesh,
  scene,
  ground,
  solid,
  fire,
  player,
  people,
  clear,
  labels,
}) {
  const blocks = [];
  const stone = [0x68676a, 0x7f8180, 0x93928b, 0x555864],
    moss = 0x63733d;
  const add = (...b) => blocks.push(b);
  function flower(x, y, z, i) {
    const h = 0.13 + (i % 3) * 0.04;
    add(x, y + h / 2, z, 0.028, h, 0.028, 0x4b7332);
    add(x, y + h, z, 0.104, 0.078, 0.103, i % 3 ? 0xf0ebd2 : 0x889dcb);
    add(x, y + h + 0.043, z, 0.047, 0.018, 0.047, 0xfac667);
  }
  function grave(u, v, i, h) {
    const x = cx + u,
      z = cz + v,
      y = ground(x, z),
      w = 0.54 + 0.04 * (i % 3);
    solid(x, z, w, 0.39);
    add(x, y + h * 0.44, z, w, h * 0.93, 0.35, stone[i % 4]);
    add(x, y + h * 0.94, z, w * 0.76, 0.19, 0.3, stone[(i + 1) % 4]);
    add(x, y + 0.12, z, w + 0.26, 0.32, 0.53, 0x515358);
    add(x - 0.085, y + h + 0.051, z, w * 0.47, 0.055, 0.32, moss);
    // Inlaid marks, deliberately different on each memorial.
    const mark = i ? 0x37383d : 0x94cbd1;
    add(x, y + h * 0.61, z + 0.183, 0.04, 0.46, 0.021, mark);
    for (const s of [-1, 1])
      add(
        x + 0.081 * s,
        y + h * (i % 2 ? 0.66 : 0.63),
        z + 0.185,
        0.038,
        0.236,
        0.022,
        mark,
        s * (i % 3 ? -0.82 : 0.82),
      );
    if (!i) {
      for (const s of [-1, 1])
        add(
          x + s * 0.078,
          y + 0.56,
          z + 0.186,
          0.034,
          0.19,
          0.022,
          mark,
          -s * 0.85,
        );
      // A hand-carved boat laid on the fresh mound.
      add(x, y + 0.195, z + 1.12, 0.17, 0.096, 0.45, 0x7e4021);
      add(x, y + 0.25, z + 1.12, 0.205, 0.044, 0.49, 0xe0a564);
      for (const s of [-1, 1])
        add(x, y + 0.297, z + 1.12 + s * 0.228, 0.114, 0.116, 0.095, 0xbe7740);
      add(x, y + 0.36, z, 0.57, 0.095, 0.39, 0x327693);
      add(x + 0.19, y + 0.254, z + 0.22, 0.074, 0.29, 0.042, 0x458bab, -0.14);
    }
    for (let j = 0; j < 5; j++) {
      const a = z + 0.39 + j * 0.295,
        base = ground(x, a);
      const width = j === 4 ? 0.49 : 0.76;
      add(x, base + 0.045, a, width, 0.11, 0.31, 0x67523c);
      add(
        x,
        base + 0.12,
        a,
        width - 0.054,
        0.068,
        0.31,
        i === 0 ? 0x835d3d : j % 2 ? 0x6a793f : 0x7a8647,
      );
      for (const s of [-1, 1])
        add(
          x + s * (width / 2 + 0.042),
          base + 0.073,
          a,
          0.19,
          0.16 + 0.04 * (j % 2),
          0.248,
          stone[(i + j + (s + 1)) % 4],
          0,
          s * 0.21,
        );
    }
    for (let j = 0; j < 4; j++)
      flower(x - 0.23 + j * 0.123, y + 0.14, z + 0.39 + (j % 2) * 0.105, i + j);
    if (i === 0 || i === 3 || i === 6) {
      const px = x + 0.41,
        pz = z + 0.35;
      add(px, y + 0.21, pz, 0.23, 0.083, 0.23, 0x342c2a);
      add(px, y + 0.3, pz, 0.118, 0.18, 0.118, 0xffe4ac);
      fire(px, y + 0.411, pz, "pendant");
    }
  }
  grave(0, 0, 0, 1.18);
  grave(-2.11, 0.18, 1, 0.87);
  grave(2.5, -0.42, 2, 0.93);
  grave(-2.9, -3, 3, 1.19);
  grave(1.85, -3.55, 4, 1.06);
  grave(-0.52, -3.68, 5, 0.76);
  grave(-3.4, 3, 6, 0.85);
  grave(2.45, 3.5, 7, 1.08);
  // A ship-shaped stone setting follows the stepped ground, with no approach path.
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14;
    if ([6, 8, 19, 20].includes(i)) continue;
    const x = cx + 5.14 * cos(a),
      z = cz + 6.74 * sin(a),
      y = ground(x, z);
    const h = i === 21 ? 2.1 : i === 7 ? 1.03 : 0.31 + 0.24 * (1 + sin(i * 9));
    add(x, y + h * 0.38, z, 0.54, h * 0.89, 0.51, stone[i % 4], 0.08 * sin(i));
    add(x, y + h * 0.87, z, 0.39, 0.26, 0.42, stone[(i + 1) % 4]);
    add(x - 0.04, y + h * 0.87 + 0.14, z, 0.29, 0.065, 0.38, moss);
    if (h > 0.53) solid(x, z, 0.53, 0.5);
    if (i % 3 === 1)
      for (let j = 0; j < 4; j++)
        flower(x + sin(j * 2) * 0.43, y, z + cos(j * 2) * 0.43, i + j);
  }
  const batch = mesh(blocks);
  batch.name = "The Still Stones";
  const woman = human(mesh, scene, name, mourningDress());
  woman.mourning = true;
  const { g, parts, face } = woman;
  g.scale.setScalar(0.083);
  g.rotation.order = "YXZ";
  g.name = name;
  const startX = cx + 0.99,
    startZ = cz + 0.41;
  const point = { x: startX, z: startZ };
  const tag = document.createElement("div");
  tag.className = "tag";
  tag.hidden = true;
  labels.append(tag);
  const label = () => people.label(name, description);
  mesh(
    [
      [0, -4.7, 3.8, 0.36, 4, 0.36, 0x4b672c],
      [0, -2.4, 3.8, 1.6, 1.1, 1.5, 0xfff7df],
      [0, -1.9, 3.8, 0.7, 0.38, 0.75, 0xe3ae46],
    ],
    parts.off,
  );
  const screen = g.position.clone();
  let resentment = 0,
    flight = 0;
  const focus = {
    mourner: true,
    get label() {
      return people.has(name) ? "Talk to " + name : "Talk to the mourner";
    },
  };
  function tick(dt, t, camera, away) {
    const dx = player.x - point.x,
      dz = player.z - point.z,
      d = hypot(dx, dz);
    tag.hidden = true;
    g.visible = !away && d < 50;
    if (!g.visible) {
      flight = max(0, flight - dt);
      return;
    }
    const f = (flight = max(0, flight - dt));
    const fall = min(1, (6 - f) * 4, max(0, f - 5) * 3);
    const retreat = min(1, max(0, 5 - f) * 0.65, f * 0.65);
    point.x = startX - 0.16 * retreat;
    point.z = startZ - 2.15 * retreat;
    const look = !f && d < 2.8;
    const bow = 0.14 + 0.055 * sin(t * 1.45);
    g.position.set(point.x, ground(point.x, point.z) - 0.28 * fall, point.z);
    const angle = f ? (f > 1.55 ? Math.PI : 0) : look ? atan2(dx, dz) : -1.03;
    if (!dt) g.rotation.y = angle;
    g.rotation.y +=
      atan2(sin(angle - g.rotation.y), cos(angle - g.rotation.y)) *
      min(1, dt * 5);
    g.rotation.x = fall * 0.99 + (look ? 0.025 : bow);
    const wipe = Math.pow(max(0, sin(t * 0.73)), 6);
    woman.pose(t, !!f);
    if (!f) {
      parts.arm.rotation.set(-0.58 - 1.49 * wipe, 0.42, 0.25);
      parts.off.rotation.set(-0.62, -0.63, -0.18);
    }
    face.show(f ? "hurt" : resentment ? "angry" : "mourning", t, d);
    if (d < 5 && !f && clear(point)) {
      screen.copy(g.position);
      screen.y += 2.04;
      screen.project(camera);
      if (screen.z < 1 && abs(screen.x) < 1) {
        tag.hidden = false;
        const title = "◆ " + label();
        if (tag.textContent !== title) tag.textContent = title;
        tag.style.left = (1 + screen.x) * 50 + "%";
        tag.style.top = (1 - screen.y) * 50 + "%";
      }
    }
  }
  function aimed(yaw) {
    const x = point.x - player.x,
      z = point.z - player.z,
      d = hypot(x, z);
    return (
      !flight &&
      d < 2.7 &&
      x * sin(yaw) - z * cos(yaw) > d * 0.85 &&
      clear(point)
    );
  }
  return {
    woman,
    tick,
    point,
    focus: (yaw) => (aimed(yaw) ? focus : null),
    hit() {
      resentment = min(100, resentment + 15);
      flight = 6;
      return label() + " · " + (100 - resentment) + " personal trust";
    },
    get angry() {
      return !!resentment;
    },
    dawn() {
      resentment = 0;
    },
    snapshot: () => ({ resentment, flight }),
    restore(s) {
      resentment = s?.resentment ?? 0;
      flight = s?.flight ?? 0;
      point.x = startX;
      point.z = startZ;
      tag.hidden = true;
    },
    talk(panel, button, close, trust) {
      const first = !resentment && people.meet(name);
      const line = resentment
        ? "Please. Leave me in peace until dawn."
        : trust <= 25
          ? "I came here for the quiet. Please tread softly."
          : trust < 75
            ? "My brother carved a little ship for me every winter. I brought the last one here. It seemed wrong to leave him without a boat."
            : "On the last boat out of Ashwick, my brother held out his oar to two strangers in the water. They come here every spring. Those white flowers are theirs.";
      panel.innerHTML =
        people.heading(name, description, first, "", label()) +
        "<p>“" +
        line +
        "”</p>";
      button(resentment ? "I understand" : "Peace be with you", close);
    },
  };
}
