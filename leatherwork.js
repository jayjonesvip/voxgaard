import * as T from "three";
import { carvings } from "./treasure-models";
const { PI, sin } = Math;
const smooth = T.MathUtils.smoothstep;
const wood = 0x6e3826,
  brass = 0xf5ad44,
  linen = 0xffdf98;

export function hideRack(b, x, z) {
  // Stretched hide, lacing, and pegs visible from the main road.
  const u = x + 1.65,
    v = z + 0.93;
  for (const sign of [-1, 1]) {
    b(x + sign * 0.7, 0.39, z, 0.16, 0.78, 0.68, wood);
    b(u + sign * 0.68, 1.14, v, 0.12, 2.28, 0.12, wood);
    b(u, 1.19 + sign * 0.83, v, 1.5, 0.1, 0.11, 0x96512d);
    for (const s of [-1, 1]) {
      b(u + sign * 0.48, 1.19 + s * 0.59, v, 0.18, 0.23, 0.06, 0xb66032);
      b(
        u + sign * 0.57,
        1.19 + s * 0.73,
        v - 0.035,
        0.026,
        0.36,
        0.028,
        linen,
        -s * sign * 0.69,
      );
      b(u + sign * 0.67, 1.19 + s * 0.82, v - 0.075, 0.05, 0.05, 0.04, brass);
      b(u + sign * 0.52, 1.19 + s * 0.34, v, 0.32, 0.025, 0.028, linen);
    }
    b(u + sign * 0.19, 1.19, v, 0.027, 1.69, 0.028, linen);
    b(x, 0.43, z + sign * 0.32, 1.6, 0.1, 0.085, 0x975631);
  }
  for (let i = -5; i <= 5; i++) {
    const w = [0.77, 0.8, 0.86, 1, 1.08, 0.85][Math.abs(i)];
    b(u, 1.19 + i * 0.11, v, w, 0.111, 0.075, i % 3 ? 0xc4783c : 0xbc6b36);
    b(u - 0.03, 1.19 + i * 0.11, v - 0.04, w * 0.62, 0.111, 0.013, 0xe39c55);
  }
  for (let i = -1; i <= 1; i++)
    b(x, 0.777, z + i * 0.29, 1.84, 0.12, 0.285, i ? 0xb47a4c : 0xc38956);
  for (let i = 0; i < 3; i++) {
    const a = x + 0.61 + (i === 2 ? 0.085 : i * 0.18),
      y = 0.93 + (i === 2 ? 0.16 : 0);
    b(a, y, z, 0.17, 0.17, 0.63, [0x883717, 0xa9562e, 0xce8139][i]);
    b(a, y, z - 0.32, 0.105, 0.1, 0.025, 0x5f2816);
    b(a, y, z, 0.18, 0.18, 0.077, linen);
  }
  b(x - 0.74, 0.95, z + 0.21, 0.14, 0.22, 0.14, 0xe6b94d);
  for (const y of [0.86, 1.05])
    b(x - 0.74, y, z + 0.21, 0.18, 0.04, 0.18, wood);
  b(x - 0.7, 0.867, z - 0.16, 0.08, 0.06, 0.21, wood);
  b(x - 0.7, 0.87, z - 0.31, 0.035, 0.03, 0.13, 0xd7e3e7);
}

// A shirt is built in the XY plane. The last five crosses appear one by one.
function shirt(tier) {
  const mail = tier === 3,
    edge = 0x532619,
    base = [0, 0xb45b2e, 0x853626, 0x344758][tier];
  const boxes = [],
    b = (...args) => boxes.push(args);
  b(0, -0.073, 0, 0.68, 0.64, 0.07, edge);
  b(0, -0.065, 0.038, 0.635, 0.58, 0.029, base);
  for (const side of [-1, 1]) {
    b(side * 0.222, 0.29, 0, 0.235, 0.25, 0.07, edge);
    b(side * 0.222, 0.29, 0.044, 0.18, 0.22, 0.03, base);
    b(side * 0.34, 0.318, 0, 0.18, 0.16, 0.08, edge);
    b(side * 0.34, 0.326, 0.049, 0.17, 0.107, 0.022, 0xb16533);
    b(side * 0.208, 0.23, 0.066, 0.18, 0.059, 0.028, brass);
    b(side * 0.208, 0.23, 0.08, 0.097, 0.032, 0.014, edge);
    b(side * 0.18, 0.05, 0.063, 0.22, 0.024, 0.018, 0x55251a, side * 0.32);
    b(side * 0.316, -0.067, 0.062, 0.032, 0.57, 0.021, 0xd08342);
    for (let j = 0; j < 7; j++)
      b(
        side * 0.309,
        -0.31 + j * 0.082,
        0.08,
        0.027,
        0.039,
        0.02,
        tier === 1 ? linen : brass,
      );
    if (tier === 2)
      for (let i = 0; i < 3; i++) {
        b(side * 0.186, 0.131 - i * 0.117, 0.073, 0.2, 0.099, 0.04, 0xa24424);
        for (const k of [-1, 1])
          b(
            side * 0.186 + k * 0.062,
            0.128 - i * 0.117,
            0.1,
            0.028,
            0.028,
            0.016,
            brass,
          );
      }
  }
  if (mail) {
    for (let j = 0; j < 10; j++)
      for (let i = -3; i <= 3; i++) {
        if (!i || j === 2) continue;
        const x = i * 0.08 + (j % 2 ? 0.016 : -0.016),
          y = -0.31 + j * 0.055;
        b(x, y, 0.078, 0.071, 0.052, 0.035, (j + i) % 2 ? 0xb4cddc : 0x829bae);
        b(x, y, 0.098, 0.033, 0.025, 0.009, 0x293e51);
        b(x, y + 0.024, 0.101, 0.055, 0.012, 0.009, 0xe3f2f5);
      }
  }
  b(0, -0.2, 0.105, 0.707, 0.084, 0.042, edge);
  b(0, -0.2, 0.133, 0.134, 0.103, 0.02, brass);
  b(0, -0.2, 0.148, 0.083, 0.053, 0.012, edge);
  b(0, -0.2, 0.16, 0.063, 0.019, 0.015, linen);
  b(0, 0.03, 0.102, 0.133, 0.373, 0.022, edge);
  for (let i = 0; i < 5; i++)
    for (const d of [-1, 1])
      b(0, 0.167 - i * 0.069, 0.122, 0.115, 0.017, 0.014, linen, 0.5 * d);
  return boxes;
}

function ringSet() {
  const boxes = [];
  for (let i = 0; i < 5; i++) {
    const x = -0.22 + i * 0.11,
      y = i % 2 ? 0.038 : 0;
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 4;
      boxes.push([
        x + Math.cos(a) * 0.084,
        y + sin(a) * 0.084,
        0,
        0.035,
        0.084,
        0.042,
        k % 2 ? 0x587991 : 0xbcd8e2,
        a,
      ]);
    }
  }
  return boxes;
}

export function armorScene(mesh, work, audio) {
  const shirts = [],
    bundle = ringSet(),
    rings = mesh(bundle, work);
  const gold = new T.Color(0xff7217),
    tint = new T.Color();
  const thread = mesh([[0, 0, 0.5, 0.012, 0.012, 1, linen]], work, false);
  const needle = mesh(
    [
      [0, 0, 0.5, 0.019, 0.019, 1, 0xe6f5fa],
      [0, 0, 0.12, 0.035, 0.035, 0.27, brass],
    ],
    work,
  );
  const hand = new T.Vector3(),
    hole = new T.Vector3(),
    end = new T.Vector3();
  const segment = (m, a, b) => {
    m.position.copy(a);
    m.lookAt(b);
    m.scale.z = Math.max(0.001, a.distanceTo(b));
  };
  let necklace, lining;
  function reset() {
    if (necklace) necklace.visible = false;
    if (lining) lining.visible = false;
    rings.visible = needle.visible = thread.visible = false;
    for (const top of shirts) if (top) top.visible = false;
  }
  reset();
  return {
    reset,
    forge(x, y, z, s, take, offer, receive, completed, rebound, fang) {
      if (fang) {
        necklace ??= mesh(carvings.fang, work);
        necklace.visible = s > 0.25 && s < 6.39;
        necklace.count = Math.floor(
          carvings.fang.length * (0.55 + 0.09 * completed) + 0.001,
        );
        necklace.scale.setScalar(0.029);
        necklace.rotation.set(-PI / 2 - 1.18 * offer, 0.51 * offer, PI, "YXZ");
        necklace.position.set(
          x - 0.47 + 0.28 * offer - 0.62 * receive,
          y + 1.13 + 0.3 * (1 - take) + 0.21 * offer - 0.018 * rebound,
          z + 0.1 - 0.8 * receive,
        );
        return;
      }
      rings.visible = s > 0.25 && s < 6.39;
      rings.count = Math.min(5, completed + 1) * 8;
      rings.rotation.set(-PI / 2 - 1.18 * offer, 0.51 * offer, 0, "YXZ");
      rings.position.set(
        x -
          0.25 -
          Math.min(4, completed) * 0.11 * (1 - offer) +
          0.21 * offer -
          0.66 * receive,
        y +
          1.094 +
          0.24 * (1 - take) +
          0.125 * offer +
          0.025 * receive -
          0.01 * rebound,
        z + 0.29 * (1 - take) + 0.08 * offer - 0.81 * receive,
      );
      for (let i = 0; i < rings.count; i++) {
        const hot =
          (1 - smooth(s, 4.6, 5.23)) * (i >= rings.count - 8 ? 1 : 0.35);
        rings.setColorAt(
          i,
          tint
            .setHex(bundle[i][6])
            .lerp(gold, hot)
            .multiplyScalar(1 + hot * (0.9 + rebound)),
        );
      }
      rings.instanceColor.needsUpdate = true;
    },
    stitch(
      worker,
      x,
      y,
      z,
      s,
      tier,
      take,
      offer,
      receive,
      completed,
      lift,
      strike,
      last,
      hide,
    ) {
      const { group, parts } = worker;
      const show = 1 - take + offer;
      group.position.set(x, y, z + 0.76 - 0.06 * offer);
      group.rotation.set(
        0.09 - 0.09 * show - 0.066 * lift,
        PI,
        0.036 * lift,
        "YXZ",
      );
      parts.left.rotation.x = parts.right.rotation.x = 0;
      parts.arm.rotation.set(
        -1.05 - 0.62 * show + 0.74 * receive,
        0.22,
        0,
        "YXZ",
      );
      parts.off.rotation.set(
        -1.02 - 0.89 * lift - 0.61 * show + 0.74 * receive,
        -0.41 + 0.32 * show,
        0.05,
        "YXZ",
      );
      group.updateMatrixWorld(true);
      const top = (shirts[tier] ??= mesh(shirt(tier), work));
      top.visible = s > 0.21 && s < 6.44;
      top.count = top.instanceMatrix.count - 2 * (5 - completed);
      top.rotation.set(-PI / 2 - 0.88 * show, 0.275 * offer, PI, "YXZ");
      top.position.set(
        x - 0.065 * offer - 0.26 * receive,
        y + 0.885 + 0.333 * show - 0.018 * receive,
        z - 0.36 * (1 - take) - 0.12 * offer - 0.72 * receive,
      );
      if (hide) {
        lining ??= mesh(carvings.hide, top);
        if (lining.parent !== top) top.add(lining);
        lining.position.z = 0.141;
        lining.scale.setScalar(0.033);
        lining.visible = true;
      }
      thread.visible = needle.visible = s > 0.8 && s < 5;
      if (needle.visible) {
        hand.set(0, -4.76, 2.7).applyMatrix4(parts.off.matrixWorld);
        hole
          .set(
            0,
            0.167 -
              0.069 *
                (Math.max(0, completed - 1) +
                  (completed > 0 && completed < 5
                    ? smooth(s - last, 0.12, 0.42)
                    : 0)),
            0.128,
          )
          .applyQuaternion(top.quaternion)
          .add(top.position);
        end.copy(hole).lerp(hand, lift * 0.78 + 0.06);
        segment(needle, hand, end);
        segment(thread, hole, end);
      }
      if (strike) {
        audio.brush(1320, 230, 0.21, 0.14);
        audio.tone(343, 106, 0.055, 0.048);
        if (tier === 3) audio.tone(2140, 1200, 0.13, 0.044);
      }
    },
  };
}
