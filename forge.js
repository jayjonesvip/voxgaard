import * as T from "three";
import { leatherX, leatherZ } from "./layout.mjs";
import { armorScene } from "./leatherwork";
import { sword } from "./models.mjs";
import { forgeX, forgeZ } from "./wilds.mjs";
import { boneTrim, shieldModel, shieldX, shieldZ, splits } from "./shields";
const smooth = T.MathUtils.smoothstep;
const specialPhases = {
  hide: [
    "Laying out the hide",
    "Stitching troll hide",
    "Trollhide lining fitted",
  ],
  tooth: ["Heating the setting", "Binding the fang", "Fang necklace ready"],
  bone: ["Inspecting the rim", "Setting the bone", "Bone binding fitted"],
  king: [
    "Aligning the fragments",
    "Welding the blade",
    "King’s sword restored",
  ],
};
const blows = [1.58, 2.35, 3.05, 3.85, 4.6];
export const forgeDuration = 6.8;
const tint = new T.Color();
// Preserve the attack rig's blade dimensions and tip. The fuller, guard,
// grip and setting share a finish with the blade on Voxjar's anvil.
export function finishSword(m, tier) {
  const paint = (i, c) => m.setColorAt(i, tint.setHex(c));
  sword().blade.forEach((b, i) => paint(i, b[6]));
  if (tier > 1) {
    const gold = tier === 3;
    paint(2, gold ? 0xffb642 : 0x2397ae);
    paint(1, gold ? 0xffecab : 0xb8f6ff);
    paint(3, gold ? 0xc88b38 : 0x47788e);
    paint(6, gold ? 0xffeba0 : 0xd4efff);
    paint(9, gold ? 0xd88019 : 0x526887);
    paint(10, gold ? 0xff4321 : 0x48ffff);
    for (let i = 12; i < 20; i++) paint(i, gold ? 0xc48846 : 0x386079);
  }
  if (tier === 4) {
    [
      0xfff8c0, 0x85f9ff, 0x1848a4, 0x3789e4, 0xe2ffff, 0x552943, 0xffc848,
      0xffdf72, 0xffdf72, 0xc98024, 0x78ffff,
    ].forEach((c, i) => paint(i, c));
    for (let i = 12; i < 20; i++) paint(i, i % 2 ? 0xffd058 : 0x15274d);
  }
  m.instanceColor.needsUpdate = true;
}

export function smithScene({
  smith: voxjar,
  ketvox,
  leatherworker,
  equipShield,
  rig,
  shield,
  mesh,
  camera,
  ground,
  audio,
  fx,
  scene,
}) {
  let smith = voxjar,
    x = forgeX,
    z = forgeZ,
    y = ground(x, z),
    shieldWork = false,
    craft = null;
  let armor;
  const staffCount = ketvox.parts.off.count;
  const work = new T.Group();
  scene.add(work);
  const billet = mesh(sword().blade, work);
  billet.scale.setScalar(0.022);
  // The broken blade grows out from the guard with each hammer blow.
  const bladeMatrices = billet.instanceMatrix.array.slice(0, 5 * 16);
  function joinBlade(blows) {
    const data = billet.instanceMatrix.array;
    for (let i = 0; i < 5; i++) {
      const length =
        blows === 5 ? 1 : [0.42, 0.35, 0.28, 0.31, 0.24][i] + blows * 0.14;
      for (const j of [5, 13])
        data[i * 16 + j] = bladeMatrices[i * 16 + j] * length;
    }
    billet.instanceMatrix.needsUpdate = true;
  }
  const hammer = mesh(
    [
      [0, 0, 0.21, 0.061, 0.067, 0.67, 0x804625],
      [0, 0, 0.43, 0.09, 0.095, 0.064, 0xdb983e],
      [0, 0, 0.55, 0.19, 0.24, 0.18, 0x354257],
      [0, -0.118, 0.55, 0.196, 0.042, 0.19, 0xb7c4cf],
      [0, 0.12, 0.55, 0.16, 0.04, 0.155, 0x7b94a8],
      [0, 0, 0.55, 0.2, 0.056, 0.09, 0xefac4d],
    ],
    work,
  );
  // Turn the outside face towards the hammer and show the split rim closing.
  let binding;
  const damage = mesh(splits(), work, false);
  damage.visible = false;
  const rounds = [1, 2, 3].map((tier) => {
    const m = mesh(shieldModel(tier), work);
    m.scale.setScalar(0.081);
    m.visible = false;
    return m;
  });
  const panel = document.getElementById("forging");
  const fill = panel.querySelector("i"),
    message = panel.querySelector("b"),
    count = panel.querySelector("span");
  const hand = new T.Vector3(),
    hit = new T.Vector3(x - 0.47, y + 1.1, z);
  const normal = new T.Quaternion(),
    viewpoint = new T.Vector3();
  let elapsed = null,
    targetTier = 1;
  function reset() {
    elapsed = null;
    shieldWork = false;
    craft = null;
    armor?.reset();
    ketvox.parts.off.count = staffCount;
    damage.visible = false;
    if (binding) binding.visible = false;
    for (const m of rounds) m.visible = false;
    work.visible = false;
    panel.hidden = true;
    rig.root.position.set(0, 0, 0);
    rig.root.visible = true;
    document.getElementById("hud").classList.remove("atSmith");
  }
  reset();
  function begin(seconds, tier, atShieldBench = false, job = null) {
    craft = job;
    joinBlade(job === "king" ? blows.filter((b) => seconds >= b).length : 5);
    shieldWork = atShieldBench;
    smith = shieldWork ? ketvox : voxjar;
    x = shieldWork ? shieldX : forgeX;
    z = shieldWork ? shieldZ : forgeZ;
    if (job === "leather" || job === "hide") {
      smith = leatherworker;
      x = leatherX;
      z = leatherZ;
    }
    y = ground(x, z);
    elapsed = seconds;
    work.visible = true;
    panel.hidden = false;
    document.getElementById("hud").classList.add("atSmith");
    targetTier =
      job === "king"
        ? 4
        : ["bone", "hide", "mend"].includes(job)
          ? tier
          : tier + 1;
    if (["rings", "tooth", "leather", "hide"].includes(job)) {
      armor ??= armorScene(mesh, work, audio);
      billet.visible = hammer.visible = false;
      panel.querySelector("small").textContent =
        job === "rings" || job === "tooth"
          ? "SOUTHWATCH  ◆  VOXJAR"
          : "BIRCH HOLLOW  ◆  FREYVOX";
      return;
    }
    if (shieldWork) {
      billet.visible = false;
      // The forked staff is the last six instances in the elder's left hand.
      ketvox.parts.off.count = staffCount - 6;
      panel.querySelector("small").textContent =
        job === "mend"
          ? "STONE BAY  ◆  KETVOX"
          : "STONE BAY  ◆  TIER " + targetTier;
      return;
    }
    if (seconds > 6.36) finishSword(rig.steel, targetTier);
    finishSword(billet, seconds < 4.6 ? tier : targetTier);
    panel.querySelector("small").textContent =
      "SOUTHWATCH  ◆  TIER " + targetTier;
  }
  function tick(dt, t, player, eye, yaw, pitch) {
    const prev = elapsed;
    elapsed = Math.min(forgeDuration, elapsed + dt);
    const s = elapsed,
      take = smooth(s, 0.08, 0.86),
      offer = smooth(s, 4.96, 5.92),
      receive = smooth(s, 5.94, 6.45);
    const cut = smooth(s, 0.06, 0.82) * (1 - smooth(s, 6.08, 6.8));
    const completed = blows.filter((at) => s >= at).length;
    const last = blows[completed - 1] ?? -1;
    const next = blows[completed] ?? 99;
    const rebound = Math.exp(-14 * (s - last));
    const lift =
      smooth(s, next - 0.65, next - 0.21) * (1 - smooth(s, next - 0.21, next)) +
      0.12 * Math.sin((s - last) * 20) * rebound;
    const strike = last > prev;
    if (craft === "king" && strike) joinBlade(completed);
    const sewing = craft === "leather" || craft === "hide";
    const mending = craft === "mend";
    const phase = mending
      ? s < 1
        ? "Inspecting the damage"
        : s < 3
          ? "Mending the boards"
          : s < 4.85
            ? "Resetting the rim"
            : "Shield restored"
      : sewing
        ? s < 1
          ? targetTier === 3
            ? "Laying out the rings"
            : "Cutting the hide"
          : s < 4.85
            ? [
                "",
                "Stitching the hide",
                "Sewing the lining",
                "Binding the mail",
              ][targetTier]
            : ["", "Leather fitted", "Leather reinforced", "Chainmail fitted"][
                targetTier
              ]
        : craft === "rings"
          ? s < 1
            ? "Heating the iron"
            : s < 4.85
              ? "Forging mail rings"
              : "Mail rings ready"
          : shieldWork
            ? s < 1
              ? "Taking your shield"
              : s < 4.85
                ? "Setting the rivets"
                : "Shield reinforced"
            : s < 1
              ? "Taking your sword"
              : s < 4.85
                ? "Forging the blade"
                : "Sword reforged";
    const special = specialPhases[craft];
    message.textContent = special
      ? special[s < 1 ? 0 : s < 4.85 ? 1 : 2]
      : phase;
    count.textContent = completed + " / 5";
    fill.style.transform = "scaleX(" + completed / 5 + ")";
    panel.style.opacity = String(
      smooth(s, 0, 0.38) * (1 - smooth(s, 6.32, 6.8)),
    );
    rig.root.visible = s < 0.38 || s > 6.36;
    if ((!craft || craft === "king") && !shieldWork && prev <= 6.36 && s > 6.36)
      finishSword(rig.steel, targetTier);
    rig.root.position.y =
      -1.55 * smooth(s, 0, 0.38) * (1 - smooth(s, 6.28, 6.8));
    shield.visible = s < 0.32 || s > 6.36;
    const { group, parts } = smith;
    smith.gear.forEach((m) => (m.visible = false));
    smith.horn.visible = false;
    smith.faceRig.show(offer > 0.4 ? "welcome" : "wary", t);
    if (sewing)
      armor.stitch(
        smith,
        x,
        y,
        z,
        s,
        targetTier,
        take,
        offer,
        receive,
        completed,
        lift,
        strike,
        last,
        craft === "hide",
      );
    else {
      group.position.set(
        x - 0.15 - 0.11 * offer,
        y - 0.025 * rebound,
        z + 0.8 - 0.08 * offer,
      );
      group.rotation.set(
        0.06 - 0.09 * lift,
        Math.PI - 0.04 * offer,
        0.035 * lift,
        "YXZ",
      );
      parts.arm.rotation.set(
        -1.56 + 0.55 * take - 0.54 * offer + 0.62 * receive,
        0.35 + 0.03 * offer,
        0,
        "YXZ",
      );
      parts.off.rotation.set(
        -0.28 - 0.9 * take - 0.97 * lift + 0.97 * offer,
        0,
        0.1,
      );
      parts.left.rotation.x = parts.right.rotation.x = 0;
      group.updateMatrixWorld(true);
      hammer.visible = s > 0.79 && s < 5.26;
      hammer.position.set(0, -4.76, 2.7).applyMatrix4(parts.off.matrixWorld);
      // Aim the hammer from the moving fist at the blade. Rotate around the wrist on the backswing.
      if (shieldWork) hit.set(x - 0.32, y + 1.055, z);
      else hit.set(x - 0.47, y + 1.1, z);
      const head = hand.copy(hit).sub(hammer.position);
      head.y += 0.111;
      const length = head.length();
      const angle = Math.atan2(head.y, Math.hypot(head.x, head.z));
      hammer.scale.z = (length + (0.52 - length) * lift) / 0.55;
      hammer.rotation.set(
        -angle * (1 - lift) - 1.48 * lift + 0.76 * offer,
        Math.PI + Math.atan2(-head.x, -head.z) * (1 - lift) - 0.3 * lift,
        0,
        "YXZ",
      );
      if (shieldWork) {
        // Index the rim under the hammer between blows. Each rivet stays
        // on the board as it turns and the shield tips up for the handoff.
        const current =
          !mending && craft !== "bone" && s < 0.98
            ? targetTier - 1
            : targetTier;
        const round = rounds[current - 1];
        for (const m of rounds) m.visible = m === round && s < 6.4;
        const spin =
          completed === 0 ? 0 : completed - 1 + smooth(s - last, 0.11, 0.41);
        const show = 1 - take + offer;
        round.count =
          round.instanceMatrix.count -
          (current === targetTier && targetTier !== 1 ? 5 - completed : 0);
        if (craft === "bone") {
          binding ??= mesh(boneTrim(), round, false);
          if (binding.parent !== round) round.add(binding);
          binding.visible = true;
          binding.count = completed * 4;
        }
        if (mending) {
          if (damage.parent !== round) round.add(damage);
          damage.count = (5 - completed) * 4;
          damage.visible = damage.count > 0;
        }
        round.rotation.set(
          -Math.PI / 2 - 1.14 * show,
          0,
          Math.PI - (spin * 2 * Math.PI) / 5,
        );
        round.position.set(
          x + 0.11 * (1 - take) + 0.22 * offer - 0.24 * receive,
          y + 0.974 + 0.406 * show + 0.08 * receive - 0.012 * rebound,
          z - 0.49 * (1 - take) - 0.14 * offer - 0.65 * receive,
        );
        if (s > 6.36) equipShield(targetTier);
      } else if (craft === "rings" || craft === "tooth") {
        armor.forge(
          x,
          y,
          z,
          s,
          take,
          offer,
          receive,
          completed,
          rebound,
          craft === "tooth",
        );
      } else {
        billet.visible = s > 0.28 && s < 6.37;
        hand.set(0, -4.76, 2.7).applyMatrix4(parts.arm.matrixWorld);
        const show = 1 - take + offer;
        billet.rotation.set(-0.65 * show, 0, Math.PI / 2 - 0.98 * show);
        billet.rotateY(1.42 * (1 - show));
        // Place the handle through the smith's palm, then extend it to the player.
        billet.position
          .set(0, 0.162, 0)
          .applyQuaternion(billet.quaternion)
          .add(hand);
        billet.position.lerp(
          head.set(x + 0.05, y + 1.073, z + 0.057),
          1 - show,
        );
        billet.position.z -= 0.63 * receive;
        billet.position.x -= 0.34 * receive;
        billet.position.y += 0.13 * receive;
        const heat = smooth(s, 0.5, 1.18) * (1 - smooth(s, 4.6, 5.32));
        if ((prev < 4.6 && s >= 4.6) || (prev < 5.32 && s >= 5.32))
          finishSword(billet, targetTier);
        if (s < 5.32) {
          for (let i = 0; i < 5; i++) {
            tint.setHex(
              [
                0xf4ffff,
                0xc8e9f1,
                s < 4.6
                  ? targetTier === 2
                    ? 0x65869c
                    : 0x2397ae
                  : targetTier === 3
                    ? 0xffb642
                    : 0x2397ae,
                0x89b7cd,
                0xffffff,
              ][i],
            );
            if (heat)
              tint
                .lerp(new T.Color(i % 2 ? 0xffac24 : 0xff5e13), heat)
                .multiplyScalar(1 + heat * (1.1 + rebound));
            billet.setColorAt(i, tint);
          }
          billet.instanceColor.needsUpdate = true;
        }
      }
      if (strike) {
        fx.burst(hit, "spark", 20);
        audio.brush(2400, 240, 0.095, 0.18);
        audio.tone(1080 + completed * 39, 721, 0.29, 0.13);
        audio.tone(380, 97, 0.13, 0.15);
      }
      if (!shieldWork && prev < 5.1 && s >= 5.1)
        audio.brush(4600, 640, 0.43, 0.12);
    }
    const distance =
      Math.min(1.4, Math.max(0.83, 0.58 / camera.aspect)) -
      0.06 * take +
      0.07 * offer;
    viewpoint.set(
      x - 0.34 - 0.86 * distance,
      y + 1.18 + 0.67 * distance - 0.23 * offer,
      z + 0.26 - 1.42 * distance,
    );
    if (shieldWork || sewing)
      viewpoint.set(
        x - 0.54 * distance,
        y + 1.15 + 1.04 * distance - (sewing ? -0.23 : 0.48) * offer,
        z + 0.19 - 1.49 * distance,
      );
    camera.position.copy(viewpoint);
    camera.lookAt(x - 0.31, y + 1.16 + 0.1 * offer + 0.014 * rebound, z + 0.29);
    if (shieldWork || sewing)
      camera.lookAt(
        x - 0.06,
        y + 1.15 + 0.18 * offer + 0.013 * rebound,
        z + 0.24,
      );
    normal.setFromEuler(new T.Euler(pitch, -yaw, 0, "YXZ"));
    camera.quaternion.slerp(normal, 1 - cut);
    camera.position.lerp(hand.set(player.x, eye, player.z), 1 - cut);
    camera.updateMatrixWorld();
    return s >= forgeDuration;
  }
  return {
    begin,
    tick,
    reset,
    get craft() {
      return craft;
    },
    get shieldWork() {
      return shieldWork;
    },
    get elapsed() {
      return elapsed;
    },
    get active() {
      return elapsed !== null;
    },
  };
}
