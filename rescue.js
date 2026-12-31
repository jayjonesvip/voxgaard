import { lines } from "./whispers/lines";
import { MathUtils } from "three";
import { human } from "./skarvik-models";
import { figure } from "./models.mjs";
import { towerX, towerZ, steps, summit, towerDistance } from "./watch";

const { smoothstep, lerp } = MathUtils;
const { sin, cos, hypot, PI, atan2 } = Math;

// A rescue has four durable states. A reload during the short reunion
// restarts the scene, never skipping the handoff or awarding it twice.
export const captive = 0,
  waiting = 1,
  returned = 2,
  reunited = 3;
export function family(ctx, elder, boat) {
  const { mesh, scene, player, camera, $, audio, people } = ctx;
  const kit = figure(true, 0, 0, null, 8);
  kit.body.push(
    [0, 11.79, 2.33, 6.85, 0.84, 1, 0x2f8f89],
    [1.7, 11.55, 2.95, 1.19, 1.21, 0.36, 0xeebe4b],
  );
  const liv = human(mesh, scene, "Livvox", kit);
  const { g, parts } = liv;
  // The two gate uprights flank the centre of her face, 46 cm apart.
  const atGate = towerZ - 1.75 - 0.535;
  liv.gripBars = (grip) => {
    parts.arm.rotation.x = lerp(parts.arm.rotation.x, -1.01, grip);
    parts.off.rotation.x = lerp(parts.off.rotation.x, -1.17, grip);
    parts.arm.rotation.z = 0.49 * grip;
    parts.off.rotation.z = -0.49 * grip;
  };
  liv.atGate = atGate;
  g.visible = false;
  let time = 0,
    humAt = 0,
    escape = 0,
    approach = 0;
  function reset() {
    time = approach = 0;
    liv.behindBars = false;
    $("familyLine").hidden = true;
    audio.hush("family");
    g.visible = false;
    g.rotation.set(0, 0, 0);
    for (const p of [
      parts.arm,
      parts.off,
      elder.parts.arm,
      elder.parts.off,
      elder.pipe,
    ])
      p.rotation.set(0, 0, 0);
    elder.pipe.position.set(0, 0, 0);
    elder.parts.off.position.set(5, 12, 0);
    elder.neck.rotation.set(0, 0, 0);
    humAt = escape = 0;
    $("hud").classList.remove("atSmith");
  }
  function tick(s, t, h, yaw, dt) {
    liv.behindBars = s.island && s.liv === captive && !s.unlocked;
    const nearby = liv.behindBars && s.climb === steps &&
      hypot(player.x - towerX, player.z - towerZ + 1.75) < 4;
    approach = MathUtils.clamp(approach + (nearby ? 1 : -1) * dt * 1.65, 0, 1);
    const aboard = s.ride && s.back && s.liv === waiting;
    const parent = aboard ? boat : scene;
    if (g.parent !== parent) parent.add(g);
    g.visible = false;
    if (aboard) {
      g.visible = true;
      g.position.set(0.51, -0.14, 1.23);
      g.rotation.set(0, -0.62 + 0.23 * sin(t), 0);
      liv.pose(t, false, -0.63);
      parts.left.rotation.x = parts.right.rotation.x = -1.4;
      liv.face.show("welcome", t, 0);
      return;
    }
    if (s.ride) return;
    if (s.island) {
      if (s.liv === waiting && escape > 0) {
        // Walk through the gate and down the spiral before meeting Jayvox.
        escape = Math.max(0, escape - dt);
        const u = 5 - escape;
        if (u < 2.5) {
          const south = smoothstep(u, 0, 1.04),
            east = smoothstep(u, 1, 2.3);
          g.position.set(
            towerX + 0.21 + 3.2 * east,
            summit,
            towerZ - 3.42 + 2.51 * south,
          );
          g.rotation.y = ((south - east) * PI) / 2;
        } else {
          const theta = (u - 2.5) * 0.91 - 0.27;
          g.position.set(
            towerX + 3.41 * cos(theta),
            summit - (Math.max(0, theta) * 0.18 * 16) / PI,
            towerZ + 3.41 * sin(theta),
          );
          g.rotation.y = -theta;
        }
        g.visible = true;
        liv.pose(t, true);
        liv.face.show("calm", t, 1);
        return;
      }
      if (s.liv === waiting) {
        g.visible = player.x < 184;
        g.position.set(154, 0, -14.88);
        g.rotation.x = 0;
      } else if (s.liv === captive) {
        g.visible = towerDistance(player.x, player.z) < 49;
        g.position.set(towerX + 0.23, summit,
          lerp(towerZ - 3.42, atGate, smoothstep(approach, 0, 1)));
        if (
          (h >= 20 || h < 6) &&
          g.visible &&
          towerDistance(player.x, player.z) < 13 &&
          t > humAt
        ) {
          humAt = t + 13;
          audio.tone(258, 244, 1.4, 0.033);
          audio.tone(516, 488, 1.32, 0.009);
        }
      }
    } else {
      const d = hypot(player.x - 48.35, player.z + 92.36);
      if (s.liv === returned && d < 6 && !s.flight && ctx.alive()) {
        time = 0.001;
        audio.hush();
        audio.warm(lines.l0);
        audio.warm(lines.e0);
        $("hud").classList.add("atSmith");
        return;
      }
      if (s.liv === reunited && d < 42) {
        g.visible = true;
        const gather = h > 7 && h < 18;
        g.position.set(
          49.4 + (gather ? 1.8 + 0.95 * sin(t * 0.51) : 0),
          0,
          -90.55 + (gather ? 1.14 : 0),
        );
        g.rotation.x = gather ? 0.22 + 0.18 * sin(t * 2) : 0;
      }
    }
    if (!g.visible) return;
    const dx = player.x - g.position.x,
      dz = player.z - g.position.z,
      d = hypot(dx, dz);
    g.rotation.y = d < 4 ? atan2(dx, dz) : s.island ? 0 : -1.96;
    liv.pose(t, approach > 0 && approach < 1, -0.56 + 0.31 * sin(t * 2));
    const grip = smoothstep(approach, 0.45, 1);
    g.rotation.y *= 1 - grip;
    liv.gripBars(grip);
    liv.face.show(s.island && !s.unlocked ? "afraid" : "welcome", t, d);
    if (
      s.island &&
      s.liv === captive &&
      (!s.unlocked || s.climb !== steps || player.z > towerZ - 2)
    )
      return;
    if (d < 2.72 && -dx * sin(yaw) + dz * cos(yaw) > 0.59 * d)
      return {
        liv: true,
        label: "Talk to " + people.label("Livvox", "Young woman"),
      };
  }
  function animate(s, dt, t) {
    const before = time;
    time += dt;
    const line = $("familyLine");
    for (const [at, who, clip] of [[0.28,"Livvox",lines.l0],[2.86,"Torvox",lines.e0]]) {
      if(before < at && time >= at){
        line.textContent = who + " · " + clip.text;
        line.hidden = false;
        audio.speak(clip,0,0,0,"family");
      }
    }
    if(time > 6.16) line.hidden = true;
    const ease = (a, b) => smoothstep(time, a, b);
    const rise = ease(0.72, 1.79),
      run = ease(0.42, 3.19),
      embrace = ease(2.34, 3.28) - ease(5.32, 6.45),
      part = ease(5.36, 6.65);
    const e = elder.parts;
    elder.g.visible = g.visible = true;
    elder.g.position.set(
      48.35 + 0.33 * rise,
      0.09 * (1 - rise),
      -92.36 + 0.87 * rise,
    );
    elder.g.rotation.set(0, lerp(-0.66, 0.98, ease(0, 0.83)) - 0.42 * part, 0);
    elder.neck.position.set(0, 12 + 0.13 * sin(t * 3), 0);
    elder.neck.rotation.set(0.17 * embrace, -0.38 * part, 0.08 * embrace);
    e.body.position.y = -12;
    e.torso.position.set(0, 0, 0);
    e.torso.rotation.x = 0;
    e.off.position.set(5, 12, 0);
    e.left.rotation.x = e.right.rotation.x = -1.46 * (1 - rise);
    e.arm.rotation.set(-0.38 - 1.12 * embrace, 0, -0.16 * embrace);
    e.off.rotation.set(-1.62 + 1.27 * rise - 1.14 * embrace, 0, 0.09 * embrace);
    elder.face.show(
      time < 0.82 ? "appraise" : time > 2.86 && time < 5.7 ? "chat" : "welcome",
      t,
      0,
    );
    elder.smoke.visible = time < 0.68;
    const drop = ease(0.62, 1.22);
    elder.pipe.position.set(0, -13.32 * drop, drop * 3);
    if (before < 1.22 && time >= 1.22) audio.tone(132, 51, 0.17, 0.064);
    g.position.set(
      52.83 - 3.31 * run + 0.32 * part,
      0,
      -88.87 - 2.21 * run + 0.16 * part,
    );
    g.rotation.set(0, -2.12 + 1.21 * part, 0);
    liv.pose(t, time > 0.45 && time < 3.1);
    for (const [p, sign] of [
      [parts.arm, -1],
      [parts.off, 1],
    ]) {
      p.rotation.x = lerp(p.rotation.x, -1.15, embrace);
      p.rotation.z = sign * 0.06 * embrace;
    }
    liv.face.show(time > 0.28 && time < 2.48 ? "chat" : "welcome", t, 0);
    const pan = ease(0, 3.86),
      pull = ease(5.3, 7.52),
      extraRoom = camera.aspect < 0.8 ? 1 - ease(0.7, 3.3) : 0;
    camera.position.set(
      46.35 + 2.09 * pan,
      1.24 + 0.27 * pan,
      -87.23 - 1.48 * pan + 1.29 * pull + 1.8 * extraRoom,
    );
    camera.lookAt(
      49.61 - 0.52 * pan + 0.52 * extraRoom,
      1.01 + 0.23 * pan - 0.18 * pull,
      -91.14,
    );
    camera.updateMatrixWorld();
    if (time < 7.6) return false;
    s.liv = reunited;
    ctx.deeds.mark("kin");
    ctx.dirty();
    reset();
    ctx.note("Livvox is home · Ember Cove");
    return true;
  }
  return {
    liv,
    reset,
    tick,
    animate,
    leave() {
      escape = 5;
    },
    get playing() {
      return time > 0;
    },
  };
}
