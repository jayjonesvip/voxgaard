import * as T from "three";
const { sin, cos } = Math;
const { smoothstep } = T.MathUtils;

// Keep the speaker above the text on phones and beside it on wide displays.
export function framePortrait(camera, distance = 2.3) {
  const w = innerWidth,
    h = innerHeight,
    wide = w > h;
  const height = Math.max(wide ? 2 : 3.85, ((wide ? 4 : 1.95) * h) / w);
  camera.fov = (360 / Math.PI) * Math.atan(height / (2 * distance));
  camera.setViewOffset(w, h, wide ? w * 0.23 : 0, wide ? 0 : h * 0.265, w, h);
}

// Animate only the paused speaker. Restore the real work pose before any
// callbacks can start a craft, load another save or get the boat underway.
export function conversation(
  scene,
  player,
  actor,
  trust,
  grudge,
  reserved = false,
) {
  const root = actor.group ?? actor.g;
  const { body, arm, off } = actor.parts;
  const face = actor.faceRig ?? actor.face;
  const id = actor.id ?? 17;
  const tier = grudge
    ? "angry"
    : trust <= 25
      ? "wary"
      : trust < 50
        ? "chat"
        : trust < 85
          ? "welcome"
          : "honor";
  const side = id % 2 ? -1 : 1;
  const pace = 0.94 + (id % 5) * 0.035;
  const start = performance.now();
  const camera = new T.PerspectiveCamera(55, 1, 0.06, 216);
  const origin = root.getWorldPosition(new T.Vector3());
  // Frame the gap between the bars even when the player stands to one side.
  const angle = actor.behindBars ? 0 : Math.atan2(player.x - origin.x, player.z - origin.z);
  const scale = root.scale.x;
  const local = root.parent
    .getWorldQuaternion(new T.Quaternion())
    .invert()
    .multiply(
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), angle),
    );
  const saved = [root, body, arm, off].map((m) => [
    m,
    m.position.clone(),
    m.quaternion.clone(),
  ]);
  const props = [
    ...arm.children,
    ...off.children,
    ...(actor.fishingGear ?? []),
    ...(actor.gear?.filter(item=>item.parent!==arm && item.parent!==off) ?? []),
  ].filter((m) => m.visible);
  const base = body.instanceMatrix.array.slice();
  const head = [],
    matrix = new T.Matrix4(),
    joint = new T.Object3D();
  const neck = new T.Matrix4().makeTranslation(0, -12.5, 0);
  for (let i = 0; i < body.count; i++) {
    body.getMatrixAt(i, matrix);
    const y = matrix.elements[13],
      z = matrix.elements[14];
    if (y > 12.5 || (z >= 3.3 && y > 9.5)) head.push(i);
  }
  const restoreFace = face.savePose();
  function paint(renderer, now) {
    const u = Math.max(0, (now - start) / 1000) * pace;
    const over = u >= 3.4;
    const ramp = (a, b) => smoothstep(u, a, b);
    const motion = ramp(0, 0.33) * (1 - ramp(2.4, 3.4));
    const beat = sin(u * 5.9) * motion;
    const bow = ramp(0.18, 0.76) * (1 - ramp(0.86, 1.54));
    const greet = ramp(0.4, 1) * (1 - ramp(1.55, 2.55));
    let tilt = 0,
      turn = 0,
      nod = 0,
      reach = 0,
      spread = 0,
      lean = 0,
      mood = tier;
    if (tier === "angry") {
      turn = side * (0.12 + 0.38 * ramp(0.75, 1.6) + 0.21 * sin(u * 10) * bow);
      nod = -0.12;
      lean = -0.065;
      reach = 0.8 * bow;
    } else if (tier === "wary") {
      turn = side * (0.11 + 0.27 * bow - 0.11 * beat);
      tilt = side * 0.09 * greet;
      nod = -0.07 + 0.11 * beat;
      lean = -0.045 * greet;
      if (bow > 0.48) mood = "appraise";
    } else if (tier === "chat") {
      nod = 0.13 * beat;
      turn = side * 0.13 * motion;
      tilt = side * 0.08 * bow;
      reach = 0.58 * greet;
      spread = 0.16 * greet;
      if (over) mood = "calm";
    } else if (tier === "welcome") {
      nod = 0.24 * bow + 0.06 * beat;
      tilt = side * 0.08 * motion;
      reach = 0.88 * greet;
      spread = 0.32 * greet;
      lean = 0.05 * bow;
      if (u > 0.98 && u < 1.9) mood = "chat";
    } else {
      // Elders, the ferryman and grieving families give a measured bow.
      mood = reserved ? "welcome" : u > 1.18 && u < 2.2 ? "laugh" : "welcome";
      nod =
        (reserved ? 0.28 : 0.18) * bow -
        (reserved ? 0 : 0.1) * greet +
        0.055 * beat;
      lean = (reserved ? 0.12 : 0.07) * bow;
      turn = side * 0.1 * greet;
      reach = (reserved ? 0.85 : 1.27) * greet;
      spread = (reserved ? -0.42 : 0.52) * greet;
    }
    // Keep greetings recognizable while varying the speaker's mannerisms.
    if (!grudge && tier !== "wary") {
      tilt += side * (0.035 + 0.021 * (id % 4)) * greet;
      if (!reserved && tier === "honor") {
        if (id % 3 === 1) {
          // A hand across the chest instead of a raised greeting.
          spread = -0.54 * greet;
          reach = 0.96 * greet;
          mood = "welcome";
          nod += 0.1 * bow;
        } else {
          spread = (0.3 + 0.12 * beat) * greet;
          reach = (1.13 + 0.09 * beat) * greet;
        }
      }
    }
    if (actor.mourning && !grudge) {
      mood="mourning";
      reach=.56+.22*bow;
      spread=-.29;
      lean=.035;
      tilt=.06;
      turn=-.12*greet;
      nod=.055+.16*bow+.04*beat;
    }
    if (actor.behindBars) {
      mood = "afraid";
      nod = 0.08 * beat;
      turn = 0.16 * sin(u * 4) * greet;
      tilt = 0.05 * bow;
      lean = 0;
    }
    try {
      root.quaternion.copy(local);
      for (const m of props) m.visible = false;
      body.rotation.set(lean, 0, 0);
      body.position.set(0, 0.11 * sin(u * 3) * motion, -6 * lean);
      arm.rotation.set(-0.16 - reach, 0, -0.07 - spread);
      off.rotation.set(-0.08 - (reserved ? 0 : 0.16 * greet), 0, 0.055);
      if (actor.behindBars) {
        root.position.z = actor.atGate;
        actor.gripBars(1);
      }
      face.show(mood, u + id, 0, over, u < 2.83 && (u < 0.93 || u > 1.22));
      joint.position.set(0, 12.5, 0);
      joint.rotation.set(nod, turn, tilt, "YXZ");
      joint.updateMatrix();
      joint.matrix.multiply(neck);
      for (const i of head) {
        body.getMatrixAt(i, matrix);
        body.setMatrixAt(i, matrix.premultiply(joint.matrix));
      }
      // Keep foreground benches and railings out of the close-up.
      const distance = 24 * scale;
      camera.near = distance - 9.4 * scale;
      framePortrait(camera, 2.18);
      camera.position.set(
        origin.x + distance * sin(angle),
        origin.y + 14.6 * scale,
        origin.z + distance * cos(angle),
      );
      camera.rotation.y = angle;
      renderer.clear();
      renderer.render(scene, camera);
    } finally {
      for (const [m, p, q] of saved) {
        m.position.copy(p);
        m.quaternion.copy(q);
      }
      for (const m of props) m.visible = true;
      restoreFace();
      body.instanceMatrix.array.set(base);
      body.instanceMatrix.needsUpdate = true;
      root.updateMatrixWorld(true);
    }
    return !over;
  }
  return { paint, tier, actor, reserved };
}

// Layer a short goodbye over the live work pose. Undo it before the next
// simulation step so AI, tool animations and new portraits never inherit it.
export function departure() {
  let current, posed;
  const pose = {};
  function restore() {
    if (!posed) return;
    const { joint, off, pitch, turn, lift, reach } = posed;
    joint.rotation.x = pitch;
    joint.rotation.y = turn;
    off.rotation.z = lift;
    off.rotation.x = reach;
    posed = null;
  }
  function reset() {
    restore();
    current = null;
  }
  function start(actor, tier, reserved) {
    reset();
    if (!actor || actor.behindBars) return;
    const warm = tier === "welcome" || tier === "honor";
    current = {
      actor, tier, reserved, warm, elapsed: 0,
      wave: warm && !reserved && actor.id % 3 !== 1,
    };
  }
  function tick(dt, t) {
    if (!current) return;
    const { actor, tier, warm, wave, reserved } = current;
    const u = (current.elapsed += dt) / (wave ? 1.1 : 0.78);
    if (u >= 1 || actor.alarm || actor.fright || actor.drop ||
        actor.evacuating || !(actor.group ?? actor.g).visible) return reset();
    const joint = actor.neck ?? actor.parts.body;
    const off = actor.parts.off;
    posed = pose;
    pose.joint = joint;
    pose.off = off;
    pose.pitch = joint.rotation.x;
    pose.turn = joint.rotation.y;
    pose.lift = off.rotation.z;
    pose.reach = off.rotation.x;
    const envelope = sin(Math.PI * u) ** 2;
    if (tier === "angry") {
      joint.rotation.y += 0.59 * envelope;
      return;
    }
    joint.rotation.x += (reserved ? 0.105 : 0.065) * envelope;
    if (warm && !actor.mourning && !actor.neck)
      (actor.faceRig ?? actor.face).show("welcome", t, 0);
    if (wave && !off.children.some(m => m.visible)) {
      off.rotation.x -= 0.52 * envelope;
      off.rotation.z += (1.92 + 0.24 * sin(u * 21)) *
        smoothstep(u, 0, 0.3) * (1 - smoothstep(u, 0.7, 1));
    }
  }
  return { start, tick, restore, reset };
}
