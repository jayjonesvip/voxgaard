import * as T from "three";
import { drinkingHorn, figure } from "./models.mjs";
const { sin, cos, PI, floor, max, min, hypot } = Math;
const ease = T.MathUtils.smoothstep;
const oak = 0x93532d,
  bark = 0x523327,
  cut = 0xe7ba76,
  coal = 0x2c2430,
  steel = 0xaab5b8,
  gold = 0xffc553,
  red = 0x932622,
  cream = 0xffeed3;
import { mallet, hammerPose } from "./repairs";
const props = {
  mallet,
  cup: drinkingHorn(false),
  tonic: drinkingHorn(true),
  signal: [
    [0, 1, 0, 1.44, 5.8, 1.4, cut],
    [0, 4, 0, 1.93, 2.1, 1.92, cream],
    [0, 5.5, 0, 2.62, 1.12, 2.65, gold],
    [0, 6.1, 0, 2.1, 0.32, 2.2, coal],
    [0, 2.21, 0, 1.73, 0.48, 1.72, steel],
  ],
  torch: [
    [0, 1.4, 0, 0.73, 10, 0.73, bark],
    [0, 6.1, 0, 1.42, 2.47, 1.45, coal],
    [0, 5.67, 0, 1.54, 0.65, 1.53, steel],
  ],
  flame: [
    [0, 0.5, 0, 1.65, 1.89, 1.66, 0xef5920],
    [0.29, 1.41, 0, 1.37, 1.87, 1.21, 0xffa52d],
    [-0.39, 2.54, 0, 0.69, 1.4, 0.65, 0xffa52d, 0.32],
    [0, 0.83, 0.71, 0.75, 1.63, 0.41, 0xffa52d],
  ],
  roast: [
    [0, 0, 0, 0.72, 4.36, 0.75, cream],
    [0, 2.41, 0, 2.54, 2.39, 2.15, 0x882e1a],
    [0, 2.85, 0, 2.07, 2.3, 1.97, 0xc16223],
    [0, 3.21, 0.94, 1.94, 0.45, 0.23, 0xffb865],
  ],
  sack: [
    [0, -2.75, 0, 5.11, 5, 4.72, 0xc19a5c],
    [0, -0.16, 0, 3.78, 1.27, 3.66, 0xe3be7c],
    [0, 0.89, 0, 1.83, 0.92, 1.88, bark],
    [0, 1.79, 0, 2.46, 1.11, 2.49, cut],
    [0, -2.35, 2.42, 5.18, 0.62, 0.23, red],
  ],
  silver: [
    [0, 0.85, 0, 1.77, 0.91, 1.5, steel],
    [0, 1.47, 0, 1.18, 0.34, 1.15, gold],
  ],
  stone: [
    [0, 0.85, 0, 1.3, 1.34, 3.33, 0x666879],
    [0, 1.44, 0, 1.42, 0.27, 3.31, steel],
  ],
  rod: [
    [0, 2, 11, 0.51, 0.5, 25, oak, 0, 0, 1, 0, -0.15],
    [0, -2.6, 23.3, 0.09, 12.5, 0.09, cream],
  ],
  stump: [
    [0, 0.23, 0, 0.58, 0.46, 0.54, bark],
    [0, 0.47, 0, 0.56, 0.048, 0.52, cut],
    [0, 0.67, 0, 0.297, 0.38, 0.3, oak],
    [0, 0.87, 0, 0.29, 0.02, 0.29, cut],
  ],
  barrel: [
    [0, 0, 0, 0.55, 0.76, 0.53, oak],
    [0, 0.37, 0, 0.49, 0.061, 0.49, cut],
  ],
  board: [
    [0, 0.3, 0, 0.84, 0.077, 0.84, cut],
    [0, 0.14, 0, 0.67, 0.29, 0.67, bark],
  ],
  parcel: [
    [0, 0.056, 0, 0.43, 0.1, 0.28, 0xb88045],
    [0, 0.13, 0, 0.31, 0.107, 0.21, 0xffce75],
    [0, 0.19, 0, 0.2, 0.061, 0.19, gold],
  ],
  drop: [[0, 0.09, 0, 0.11, 0.18, 0.109, 0x8fe5ee]],
  missile: figure().axe.map(([x, y, z, w, h, d, ...rest]) => [
    (x + 5.38) * 0.083,
    (y - 10) * 0.083,
    (z - 3.48) * 0.083,
    w * 0.083,
    h * 0.083,
    d * 0.083,
    ...rest,
  ]),
};
for (const s of [-1, 1]) {
  props.barrel.push(
    [0, 0.232 * s, 0, 0.58, 0.089, 0.56, steel],
    [0, 0.024 * s, 0.268, 0.55, 0.029, 0.03, bark],
  );
  for (let i = -2; i <= 2; i++)
    props.stump.push([
      i * 0.061,
      0.117,
      0.418 + s * 0.048,
      0.12,
      0.21,
      0.146,
      i % 2 ? cut : oak,
    ]);
}
for (let i = -3; i <= 3; i++)
  for (let j = -3; j <= 3; j++) {
    if ((i + j) % 2 === 0)
      props.board.push([
        i * 0.113,
        0.344,
        j * 0.113,
        0.111,
        0.017,
        0.11,
        0x835637,
      ]);
    const r = Math.abs(i) + Math.abs(j);
    if (
      r <= 1 ||
      (r === 3 && i * j === 0) ||
      (r === 4 && max(Math.abs(i), Math.abs(j)) === 3)
    )
      props.board.push([
        i * 0.113,
        0.39,
        j * 0.113,
        0.076,
        r ? 0.095 : 0.17,
        0.076,
        !r ? gold : r === 1 ? cream : coal,
      ]);
  }

const wrist = new T.Quaternion(),
  point = new T.Vector3();
export function stow(a) {
  if (!a.kit) return;
  for (const item of a.equipped) item.visible = false;
  a.equipped.length = 0;
  if (a.parts.axe.parent === a.parts.arm) a.parts.axe.visible = true;
  if (a.parts.shield.parent === a.parts.off) a.parts.shield.visible = true;
}
// At most one copy of any implement per hunter. Share the actor's
// decorated material and reparent the tool when a slot is recycled.
export function campAct(a, time, ctx) {
  const { arm, off, axe, shield, left, right } = a.parts;
  const { group, duty: k, plan, number: i } = a;
  const s = a.idleTime,
    u = (s * 1.07) % 2.25,
    wave = sin(time * 3.3 + i),
    side = i % 2 ? 1 : -1;
  const close = hypot(a.x - ctx.player.x, a.z - ctx.player.z) < 14;
  if (!a.kit) {
    a.kit = {};
    a.equipped = [];
  }
  function prop(key, parent = arm) {
    const m = (a.kit[key] ??= ctx.mesh(props[key], parent, true, a.skin));
    if (m.parent !== parent) parent.add(m);
    m.visible = true;
    a.equipped.push(m);
    m.name = key;
    m.rotation.set(0, 0, 0);
    m.scale.setScalar(1);
    m.position.set(0, -4.76, 3);
    return m;
  }
  function object(key, d, y) {
    const m = prop(key, ctx.scene);
    const dx = sin(group.rotation.y),
      dz = cos(group.rotation.y);
    const x = a.x + dx * d,
      z = a.z + dz * d;
    m.position.set(x, ctx.ground(x, z) + y, z);
    m.rotation.y = group.rotation.y;
    return m;
  }
  function unarmed() {
    axe.visible = shield.visible = false;
  }
  if(k==="rebuild"){
    unarmed();
    hammerPose(a,prop("mallet"));
    return;
  }
  function carry(key, lift, tip) {
    unarmed();
    arm.rotation.set(-0.59 - 0.61 * lift, 0.07 + 0.37 * lift, 0, "YXZ");
    const m = prop(key);
    m.scale.setScalar(0.66);
    m.position.set(0.52, -5.68, 3.2);
    m.rotation.set(
      -0.12 - 0.97 * tip,
      -0.12 - 0.52 * lift,
      -0.17 - 0.1 * lift,
      "YXZ",
    );
    m.quaternion.premultiply(wrist.copy(arm.quaternion).invert());
  }
  function crouch(depth) {
    group.position.y -= a.size * depth;
    left.rotation.x = -depth * 2.6;
    right.rotation.x = -depth * 2.8;
    group.rotation.x += depth * 0.38;
  }
  function strike(power, follow = 0) {
    arm.rotation.x = -0.28 - 1.66 * power - 0.5 * follow;
    arm.rotation.z = -0.13 - 0.18 * power;
    axe.rotation.x = 1.83 * power + 2.13 * follow;
    axe.rotation.z = -0.47 * follow;
    group.rotation.x += 0.17 * follow - 0.06 * power;
  }
  function sound(beat, x, y, vol) {
    const key = k + beat;
    if (a.beat !== key) {
      a.beat = key;
      if (close) ctx.audio.brush(x, y, 0.18, vol);
    }
  }
  if (k === "torch" || (k === "pair" && plan?.slot % 24 >= 19)) {
    shield.visible = false;
    off.rotation.x = -0.98 + 0.063 * wave;
    const m = prop("torch", off);
    m.quaternion.copy(off.quaternion).invert();
    const flame = prop("flame", m);
    flame.position.set(0.14 * sin(11 * time + i), 7.16, 0);
    flame.scale.y = 1 + 0.22 * sin(14 * time + i) + 0.15 * cos(8.4 * time);
    return;
  }
  if (k === "remember") {
    const f = ease(s, 0.08, 0.55) * (1 - ease(s, 1.48, 1.78));
    arm.rotation.x = -0.38 + 0.41 * f;
    arm.rotation.z = -0.17;
    axe.rotation.x = 0.34 + 1.01 * f;
    off.rotation.x = -0.41 + 0.56 * f;
    off.rotation.z = 0.33 * f;
    group.rotation.x -= 0.12 * f;
    group.rotation.y += 0.13 * sin(s * 4);
  } else if (k === "nap") {
    unarmed();
    const f = ease(s, 0, 0.88);
    group.rotation.x -= 1.09 * f;
    group.position.addScaledVector(
      point.set(sin(a.facing), 0, cos(a.facing)),
      0.72 * f,
    );
    group.position.y += 0.055 * f + 0.016 * sin(2.84 * time);
    right.rotation.x = -0.26;
    left.rotation.x = 0.05;
    arm.rotation.x = off.rotation.x = -0.74;
    arm.rotation.y = 0.64;
    off.rotation.y = -0.64;
  } else if (k === "tonic" || k === "drink" || k === "toast" || k === "eat") {
    const f = (s + 0.18) % 3.7;
    carry(
      k === "eat" ? "roast" : k === "tonic" ? "tonic" : "cup",
      ease(f, 0.23, 0.91) * (1 - ease(f, 2, 2.72)),
      k === "toast" ? 0.13 : ease(f, 0.92, 1.26) * (1 - ease(f, 1.87, 2.19)),
    );
    if (k === "toast") {
      arm.rotation.x -= 0.53;
      arm.rotation.y -= 0.32;
    }
    if (k === "eat" && plan?.fire) {
      const pit = plan.fire;
      if (hypot(a.x - pit.x, a.z - pit.z) < 2.3) {
        const meat = object("roast", 0, 0);
        meat.scale.setScalar(0.049);
        meat.rotation.set(1.57, 0, 1.57);
        meat.position.set(
          pit.x + 0.109,
          ctx.ground(pit.x, pit.z) + 0.69,
          pit.z,
        );
      }
    }
  } else if (k === "horn") {
    unarmed();
    arm.rotation.set(-1.27, 0.57, 0, "YXZ");
    const m = prop("signal");
    m.position.set(0.35, -5.2, 2.84);
    m.rotation.set(1.33, -0.43, 0, "YXZ");
    m.quaternion.premultiply(wrist.copy(arm.quaternion).invert());
  } else if (k === "carry") {
    unarmed();
    arm.rotation.x = -0.78 + 0.078 * wave;
    const m = prop(plan?.kind === "demand" ? "silver" : "sack");
    m.rotation.x = -arm.rotation.x;
    if (plan?.kind === "demand") m.scale.setScalar(1.33);
  } else if (
    k === "tracks" ||
    k === "search" ||
    k === "mourn" ||
    k === "pray" ||
    k === "offer" ||
    k === "wash"
  ) {
    unarmed();
    crouch(0.34);
    group.rotation.x += 0.14;
    arm.rotation.x = off.rotation.x =
      k === "pray" || k === "mourn" ? -0.94 : -0.38 - 0.16 * wave;
    arm.rotation.y = 0.54;
    off.rotation.y = -0.54;
    if (k === "offer") object("parcel", 0.51, 0);
    if (k === "wash") {
      const f = (s % 2.17) / 2.17,
        lift = sin(f * PI) ** 3;
      arm.rotation.x = off.rotation.x = -0.39 - 1.12 * lift;
      if (f > 0.5) {
        const drop = object("drop", 0.78, 0.95 - (f - 0.5) * 1.7);
        drop.scale.setScalar(1 - f);
      }
    }
  } else if (k === "warm" || k === "story" || k === "game") {
    unarmed();
    crouch(0.31);
    arm.rotation.x = -0.99 - 0.13 * wave;
    off.rotation.x = -0.96 + 0.09 * wave;
    if (k === "story") arm.rotation.z = -0.54 + 0.42 * wave;
    if (k === "game" && plan?.partner) {
      const other = plan.partner;
      arm.rotation.x = -0.66 + 0.33 * sin(time * 2 + (side * PI) / 2);
      if (i < other.number) {
        const board = object("board", 0, 0);
        board.position.set((a.x + other.x) / 2, a.y, (a.z + other.z) / 2);
      }
    }
  } else if (k === "fish") {
    unarmed();
    arm.rotation.x = -0.53 - 0.24 * max(0, wave) ** 5;
    prop("rod").rotation.x = 0.46;
  } else if (k === "throw") {
    const flight = s % 3.1;
    shield.visible = false;
    strike(
      ease(flight, 0, 0.81) * (1 - ease(flight, 0.81, 1.14)),
      ease(flight, 0.81, 1.04) * (1 - ease(flight, 1.17, 1.62)),
    );
    if (flight > 1.02) {
      axe.visible = false;
      const f = min(1, (flight - 1.02) / 0.46);
      const { x, z } = plan.focus;
      const m = object("missile", 0.63, 0);
      m.position.x += (x - m.position.x) * f;
      m.position.z += (z - m.position.z - 0.09) * f;
      m.position.y =
        (a.y + 1.39) * (1 - f) +
        0.41 * sin(f * PI) +
        (ctx.ground(plan.fire.x, plan.fire.z) + 1.19) * f;
      m.rotateX(f * PI * 2.49);
      if (f === 1) sound(floor(s / 3.1), 610, 135, 0.14);
    }
  } else if (k === "repair") {
    axe.visible = false;
    off.rotation.x = -0.78;
    off.rotation.y = -0.71;
    shield.rotation.x = 0.58;
    arm.rotation.x = -0.96 - 0.26 * wave;
    arm.rotation.y = 0.89;
    prop("stone");
    sound(floor(s * 1.66), 650, 180, 0.059);
  } else if (k === "sharpen") {
    shield.visible = false;
    arm.rotation.x = -0.75;
    arm.rotation.y = 0.62;
    axe.rotation.x = 0.47;
    axe.rotation.z = -0.69;
    off.rotation.x = -1.06 + wave * 0.18;
    off.rotation.y = -0.71;
    prop("stone", off);
    sound(floor(s * 0.94), 3150, 1610, 0.046);
  } else if (k === "barrel") {
    const f = ease(s, 0.64, 1.42);
    const barrel = object("barrel", 0.81 + f * 0.47, 0.39 - 0.09 * f);
    barrel.rotateX(PI * 0.5 * f);
    arm.rotation.x = -0.33 - 0.74 * sin(f * PI);
    if (f === 1) sound(1, 380, 127, 0.14);
  } else if (
    k === "practice" ||
    k === "chop" ||
    k === "smash" ||
    k === "spar"
  ) {
    const f = k === "spar" ? (time + side * 0.51) % 2.04 : u;
    strike(
      ease(f, 0.06, 0.65) * (1 - ease(f, 0.65, 0.9)),
      ease(f, 0.65, 0.9) * (1 - ease(f, 1.03, 1.47)),
    );
    if (k === "chop" || k === "smash") {
      shield.visible = false;
      if (k === "chop") object("stump", 1.01, 0);
      group.rotation.x +=
        0.21 * ease(f, 0.68, 0.94) * (1 - ease(f, 1.09, 1.47));
      if (f > 0.92) sound(floor((s * 1.07) / 2.25), 580, 103, 0.14);
    }
    if (k === "spar") {
      off.rotation.x = -0.65;
      off.rotation.y = -0.67;
      shield.rotation.x = 0.39;
      if (f > 0.9 && f < 1.03) sound(floor(time * 2), 2300, 710, 0.067);
    }
  } else if (k === "sack" || k === "raid") {
    group.rotation.x += 0.24 + 0.1 * wave;
    arm.rotation.x = -0.59;
  } else if (k === "ravens") {
    group.rotation.x -= 0.22;
    arm.rotation.x = -1.61;
    arm.rotation.y = 0.31;
    axe.visible = false;
  } else if (
    k === "talk" ||
    k === "command" ||
    k === "shove" ||
    k === "change" ||
    k === "salute" ||
    k === "laugh"
  ) {
    unarmed();
    const push = max(0, sin(time * 2.1 + (side * PI) / 2)) ** 3;
    arm.rotation.x = k === "salute" ? -1.48 : -0.85 - 0.39 * wave;
    arm.rotation.y = k === "salute" ? 0.86 : 0.41;
    if (k === "laugh") {
      group.rotation.x += 0.096 * sin(time * 10);
      arm.rotation.z = -0.69;
    }
    if (k === "shove" || k === "laugh") {
      arm.rotation.x = -1.03 - 0.14 * push;
      group.rotation.x += 0.11 * push - 0.061 * (1 - push);
      off.rotation.x = k === "shove" ? arm.rotation.x : -0.46;
      group.position.addScaledVector(
        point.set(sin(a.facing), 0, cos(a.facing)),
        0.18 * push,
      );
    }
  } else if (k === "menace" || k === "road" || k === "demand" || k === "herd") {
    arm.rotation.x = -0.64 - 0.47 * wave;
    axe.rotation.x = 0.62;
    if (k === "demand") {
      shield.visible = false;
      off.rotation.x = -0.93;
      off.rotation.y = -0.49;
    }
  } else {
    arm.rotation.x -= 0.073 * wave;
    group.rotation.y += 0.061 * sin(1.16 * time + i);
  }
}
