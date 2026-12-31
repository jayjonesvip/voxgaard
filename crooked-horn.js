import * as T from "three";
import { pubX as X, pubZ as Z } from "./wilds.mjs";
import { drinkingHorn } from "./models.mjs";
import { dayAt, hourSeconds } from "./calendar.mjs";
import { plaque } from "./horn-hall";
import { homeX, homeZ } from "./homestead";
const { sin, cos, min, max, hypot, abs, atan2 } = Math;
const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
const drinks = [
  ["Small ale", 2, 15],
  ["Mead", 5, 35],
  ["Crowstone Reserve", 10, 50],
];
const names = ["Voxulf", "Bramvox", "Voxrik"];
const inside = (x, z) => abs(x - X) < 5.86 && abs(z - Z) < 4.43;
export function crookedHorn(ctx) {
  const {
    mesh,
    scene,
    player,
    camera,
    ground,
    create,
    audio,
    combat,
    pose,
    clear,
    kill,
    deeds,
    note,
    dirty,
  } = ctx;

  const display = plaque(mesh),
    Y = ground(X, Z),
    wrist = new T.Quaternion(),
    point = new T.Vector3();
  let crew,
    brand,
    serve = null,
    day = -1,
    hostile = false,
    entered = false,
    look = 0,
    reaction = 0,
    chatter = 0,
    toast = 0,
    paid = false,
    buff = 0,
    present = false,
    visiting = false,
    free = false;
  let health = [64, 64, 64],
    positions = null;
  function setup() {
    if (crew) return;
    crew = names.map((name, i) => {
      const a = create(X - 4.5 + 1.5 * i, Z - 0.62, [0.91, 0.84, 0.88][i], i);
      a.pub = true;
      a.name = name;
      a.cup = mesh(drinkingHorn(false), a.parts.arm, true, a.skin);
      a.cup.scale.setScalar(0.61);
      a.cup.position.set(0.52, -5.68, 3.2);
      a.tag.firstChild.style.width = "100%";
      a.tag.children[1].innerHTML = "<b>LV 1</b>" + name;
      a.allowed = (x, z) => hypot(x - X, z - Z) < 17;
      return a;
    });
    brand = create(X + 1.68, Z - 3.72, 1.03, 3);
    const apron = [
      [0, 9.3, 2.75, 6.4, 6.7, 0.69, 0x592e1e],
      [0, 7.42, 3.2, 7, 0.72, 0.34, 0x311f16],
      [0, 7.42, 3.46, 1.5, 0.94, 0.24, 0xc7944e],
    ];
    for (let j = 0; j < 4; j++)
      apron.push([
        0,
        12 - j * 0.84,
        3.87,
        2.7 - 0.38 * j,
        0.94,
        1,
        j === 3 ? 0xcd983a : 0xb8916d,
        0.11 * (j % 2 ? 1 : -1),
      ]);
    mesh(apron, brand.parts.body);
    brand.parts.axe.visible = brand.parts.shield.visible = false;
    brand.tag.hidden = true;
    brand.group.position.set(brand.x, Y, brand.z);
    restoreSeats();
  }
  function restoreSeats() {
    crew?.forEach((a, i) => {
      const p = positions?.[i];
      Object.assign(a, {
        life: health[i],
        x: p?.[0] ?? a.homeX,
        z: p?.[1] ?? a.homeZ,
        y: Y,
        wait: 0.35 + i * 0.27,
        awake: hostile,
        hit: 0,
        wind: 0,
        recovery: 0,
        fall: 0,
        navigation: null,
      });
      a.group.visible = false;
      a.tag.hidden = true;
      a.group.rotation.set(0, 0, 0);
    });
  }
  function reset() {
    health = [64, 64, 64];
    positions = null;
    hostile = entered = false;
    reaction = look = toast = 0;
    restoreSeats();
  }
  function restore(s) {
    chatter = clearing = 0;
    reset();
    day = s?.day ?? -1;
    paid = s?.paid ?? false;
    buff = s?.buff ?? 0;
    hostile = s?.angry ?? false;
    health = s?.life?.slice() ?? health;
    positions = s?.positions ?? null;
    visiting = present = false;
    serve = null;
    free = false;
    if (brand) brand.group.visible = false;
    props.visible = false;
    restoreSeats();
  }
  function snapshot() {
    return {
      day,
      paid,
      buff,
      angry: hostile,
      life: health.slice(),
      positions: hostile && crew ? crew.map((a) => [a.x, a.z]) : positions,
    };
  }
  // Distance from each seat along the same aisle, doorway and eastern approach.
  // Sample the game clock so arriving mid-walk or loading a save preserves spacing.
  function commute(a, dt, h) {
    const inbound = h < 6,
      s = abs(h - (inbound ? 6 : 11)) * hourSeconds * 1.85;
    const u = a.homeX - X + s,
      v = u - 6.62;
    a.x = X + min(0, u) + max(0, v);
    a.z = Z - 0.62 + Math.min(6.62, Math.max(0, u));
    a.y = ground(a.x, a.z);
    a.cup.visible = a.parts.axe.visible = a.parts.shield.visible = false;
    pose(
      a,
      true,
      (inbound ? Math.PI : 0) + (u < 0 || v > 0 ? Math.PI / 2 : 0),
      dt,
    );
  }
  function seated(a, i, t, dt, watch) {
    a.x = a.homeX;
    a.z = a.homeZ;
    a.y = Y;
    a.group.rotation.z = 0;
    const { body, left, right, arm, off, axe, shield } = a.parts;
    const phase = (t + i * 2.27) % 7,
      cheers = toast > 0,
      attentive = watch || cheers;
    const lift = cheers
        ? min(1, toast * 2)
        : watch
          ? 0
          : ease(phase, 0.2, 0.95) * (1 - ease(phase, 1.98, 2.49)),
      sip = attentive
        ? 0
        : ease(phase, 0.98, 1.27) * (1 - ease(phase, 1.75, 2.04)),
      nap =
        !attentive && i === 2
          ? ease(phase, 3, 4) * (1 - ease(phase, 6, 6.8))
          : 0;
    const angle = watch
      ? atan2(player.x - a.x, player.z - a.z)
      : 0.46 * (1 - i) + 0.12 * sin(t * 2);
    a.group.rotation.y +=
      atan2(sin(angle - a.group.rotation.y), cos(angle - a.group.rotation.y)) *
      min(1, dt * 7);
    a.group.position.set(a.x, Y + 0.054 + 0.023 * sin(t * 3), a.z);
    a.group.rotation.x =
      0.38 * nap -
      (i === 0 && !attentive && phase > 3.5 ? 0.13 * abs(sin(t * 6)) : 0);
    left.rotation.x = right.rotation.x = -1.28;
    body.position.y = 0.08 * sin(t * 3);
    arm.rotation.set(
      -0.91 - 0.39 * lift - (cheers ? 0.57 : 0),
      0.1 + 0.35 * lift,
      0,
      "YXZ",
    );
    off.rotation.set(
      i === 1 && !attentive ? -1.07 - 0.62 * sin(t * 4) : -0.52,
      0,
      0.1,
    );
    a.cup.rotation.set(
      -0.12 - 0.97 * sip,
      -0.12 - 0.52 * lift,
      -0.17 - 0.1 * lift,
      "YXZ",
    );
    a.cup.quaternion.premultiply(wrist.copy(arm.quaternion).invert());
    a.cup.visible = true;
    axe.visible = shield.visible = false;
    if (
      !attentive &&
      phase >= 2.48 &&
      phase - dt < 2.48 &&
      hypot(player.x - a.x, player.z - a.z) < 10
    )
      audio.tone(175, 60, 0.11, 0.055);
  }
  function focus(yaw, home) {
    if (serve) return "";
    if (
      home.built &&
      deeds.has("troll") &&
      !deeds.has("mount") &&
      abs(player.x - homeX) < 1.55 &&
      abs(player.z - homeZ) < 1.62 &&
      cos(yaw) < -0.45
    )
      return "Mount the troll’s head";
    if (
      !hostile &&
      (!entered || reaction > 2 || !health.some(Boolean)) &&
      abs(player.x - X - 1.7) < 1.2 &&
      player.z > Z - 2.32 &&
      player.z < Z - 0.96 &&
      cos(yaw) > 0.58
    )
      return "Buy a drink";
    return "";
  }
  function hit(yaw, pitch, damage) {
    if (!present || serve || abs(pitch) > 0.93) return false;
    let target,
      score = 3.2;
    for (const a of crew) {
      const u = a.x - player.x,
        v = a.z - player.z,
        d = hypot(u, v);
      if (
        a.life &&
        d < score &&
        u * sin(yaw) - v * cos(yaw) > 0.56 * d &&
        clear(a, 0.02)
      ) {
        target = a;
        score = d;
      }
    }
    if (!target) return false;
    hostile = true;
    look = toast = 0;
    const a = target;
    a.life = max(0, a.life - damage);
    a.hit = 0.29;
    health[crew.indexOf(a)] = a.life;
    audio.brush(620, 95, 0.17, 0.15);
    if (!a.life) {
      a.fall = 0.75;
      a.tag.hidden = true;
      kill(a);
      if (!health.some(Boolean)) {
        hostile = false;
        deeds.mark("brawl");
        note("Last man standing · The hall falls silent");
      }
    }
    dirty();
    return true;
  }
  function tick(dt, t, elapsed, h, level, yaw, home) {
    display(home, deeds);
    const dayNow = dayAt(elapsed);
    if (day !== dayNow) {
      day = dayNow;
      reset();
    }
    const distance = hypot(player.x - X, player.z - Z);
    if (distance > 40 && !serve) {
      clearing = 0;
      if (visiting) {
        visiting = false;
        present = entered = false;
        brand.group.visible = props.visible = false;
        for (const a of crew) a.group.visible = false;
        for (const a of crew) a.tag.hidden = true;
      }
      return;
    }
    setup();
    visiting = true;
    brand.group.visible = true;
    const morning = h >= 6 && h < 11;
    const walkingHours = h >= 5.25 && h < 11.75 && !morning;
    if (!morning && !hostile) {
      look = 0;
      reaction = 0;
    }
    if (hostile && distance > 19) {
      hostile = false;
      positions = null;
      restoreSeats();
    }

    if (
      !morning &&
      !walkingHours &&
      hostile &&
      (!inside(player.x, player.z) || distance > 15)
    ) {
      hostile = false;
      positions = null;
      restoreSeats();
    }
    present = morning || hostile || walkingHours;
    const here = inside(player.x, player.z);
    if (here && !entered && morning && health.some(Boolean) && !serve) {
      deeds.mark("round");
      look = 1.62;
      reaction = level;
      audio.hush();
      if (level > 5) note("“Leave that one alone.”");
    }
    entered = here && morning && !serve;
    if (
      entered &&
      reaction <= 2 &&
      !hostile &&
      health.some(Boolean) &&
      look > 0 &&
      look <= dt
    ) {
      hostile = true;
      dirty();
    }
    look = max(0, look - dt);
    toast = max(0, toast - dt);
    chatter -= dt;
    if (audio.speaker === "pub")
      audio.locateVoice(X - 3 - player.x, Z - player.z, yaw);
    const watch = here && (look > 0 || reaction <= 5) && toast <= 0;
    if (
      !watch &&
      !hostile &&
      morning &&
      chatter <= 0 &&
      distance < 15 &&
      health.some(Boolean)
    ) {
      chatter = 2.7 + sin(t) * 0.8;
      audio.murmur(
        2 + (Math.floor(t) % 4),
        1,
        X - 3 - player.x,
        Z - player.z,
        yaw,
        "pub",
      );
    }
    brand.parts.arm.rotation.x = -0.82 + 0.17 * sin(t * 3);
    brand.parts.arm.rotation.y = 0.3 + 0.38 * sin(t * 3);
    brand.parts.off.rotation.x = -0.6;
    brand.group.rotation.y = 0.21 * sin(t);
    crew.forEach((a, i) => {
      a.tag.hidden = true;
      a.group.visible = present && (a.life > 0 || a.fall > 0);
      if (!a.group.visible) return;
      if (!a.life) {
        a.fall = max(0, a.fall - dt);
        a.group.rotation.x = 1.51 * (1 - a.fall / 0.75);
        a.group.position.y = Y - 0.39 * (1 - a.fall / 0.75);
        return;
      }
      const dx = player.x - a.x,
        dz = player.z - a.z,
        d = hypot(dx, dz) || 0.001;
      if (hostile) {
        a.awake = true;
        a.cup.visible = false;
        a.parts.axe.visible = a.parts.shield.visible = true;
        for (const key of ["hit", "wait", "recovery"])
          a[key] = max(0, a[key] - dt);
        const walking = combat(
          a,
          d,
          dx,
          dz,
          (dz * cos(yaw) - dx * sin(yaw)) / d,
          dt,
        );
        pose(a, walking, atan2(dx, dz), dt);
      } else if (walkingHours) commute(a, dt, h);
      else seated(a, i, t, dt, watch);
      if (hostile && d < 10 && clear(a, 0.01)) {
        point.set(a.x, a.y + 2.04, a.z).project(camera);
        a.tag.hidden = point.z > 1 || abs(point.x) > 1;
        a.tag.style.left = (1 + point.x) * 50 + "%";
        a.tag.style.top = (1 - point.y) * 50 + "%";
        a.tag.firstChild.style.width = (a.life / 64) * 100 + "%";
        a.tag.lastChild.style.width =
          (a.wind ? 100 * (1 - a.wind / a.rank.wind) : 0) + "%";
      }
    });
    if (serve) serveFrame(dt);
    else if (clearing > 0) {
      clearing = max(0, clearing - dt);
      const slide = ease(1.6 - clearing, 0.54, 1.27);
      brand.parts.arm.rotation.set(-1.2, 0.78 * (1 - slide), 0, "YXZ");
      cup.position.z = Z - 2.39 - 0.92 * slide;
      cup.position.y = Y + 1.43 - 0.72 * ease(1.6 - clearing, 1.25, 1.59);
      props.visible = clearing > 0;
    }
  }
  function order(p, btn, close, cargo, finish) {
    free = deeds.has("troll") && !paid;
    p.innerHTML =
      "<h1>The Crooked Horn</h1><p>Voxbrand · " +
      cargo.hacksilver +
      " hacksilver</p><p>“" +
      (free
        ? "Heard what you did out there. First horn’s on me."
        : "Break a table and you’re paying for it.") +
      "”</p>";
    drinks.forEach(([name, price, heal], i) => {
      const cost = free ? 0 : price;
      btn(
        name +
          " · " +
          (free ? "Free" : cost + " silver") +
          " · +" +
          heal +
          " HP" +
          (i === 2 ? " · +50% stamina recovery for 60s" : ""),
        () => {
          if (serve || cargo.hacksilver < cost) return;
          serve = { time: 0, cost, heal, finish, i };
          close();
        },
        cargo.hacksilver < cost,
      );
    });
    btn("Another time", () => close(brand));
  }

  const props = new T.Group();
  scene.add(props);
  props.visible = false;
  const surface = [],
    horn = drinkingHorn(false, surface);
  const cup = mesh(
    horn.filter((_, i) => !surface.includes(i)),
    props,
  );
  const mead = mesh(
    surface.map((i) => horn[i]),
    cup,
    false,
  );
  let clearing = 0;
  cup.scale.setScalar(0.056);
  const palm = mesh(
    [
      [0.089, -0.045, 0, 0.12, 0.145, 0.155, 0x763921],
      ...[-1, 0, 1].map((j) => [
        0.034,
        -0.049 + j * 0.044,
        0.078,
        0.122,
        0.041,
        0.057,
        0xb97040,
      ]),
      [0.033, 0.013, -0.065, 0.11, 0.065, 0.074, 0xc97c4a, 0.19],
    ],
    cup,
  );
  palm.scale.setScalar(1 / 0.056);
  const sleeve = mesh(
    [
      [0, 0, 0.5, 0.149, 0.158, 1, 0x392d31],
      [0, 0, 0.18, 0.17, 0.176, 0.34, 0x744125],
      ...[0.04, 0.33].map((z) => [0, 0, z, 0.177, 0.185, 0.042, 0xd6933d]),
    ],
    props,
  );
  const stream = mesh([[0, 0, 0, 0.024, 1, 0.024, 0xffc147]], props);
  const jug = mesh(
    [
      [0, 0, 0, 0.21, 0.255, 0.22, 0x844525],
      [0, 0.11, 0, 0.23, 0.04, 0.24, 0xe6b75e],
      [0, -0.09, 0, 0.223, 0.03, 0.23, 0xb38953],
      [0, 0.153, 0, 0.107, 0.08, 0.115, 0x935625],
      [0.118, 0, 0, 0.12, 0.16, 0.08, 0x472524],
    ],
    props,
  );
  const hand = new T.Vector3(),
    elbow = new T.Vector3();
  function serveFrame(dt) {
    const { time: prev, cost, heal, finish, i } = serve;
    const t = (serve.time += dt),
      reach = ease(t, 1.32, 1.93) * (1 - ease(t, 3.38, 3.94)),
      up = ease(t, 1.91, 2.62) * (1 - ease(t, 3, 3.55)),
      tilt = ease(t, 2.36, 2.74) * (1 - ease(t, 2.95, 3.38)),
      slide = ease(t, 1, 1.84),
      pour = ease(t, 0.24, 0.51) * (1 - ease(t, 0.9, 1.14));
    props.visible = true;
    mead.visible = t > 0.64 && t < 2.96;
    const x = X + 1.68;
    const pan = ease(t, 0, 0.44) * (1 - ease(t, 3.64, 4.15));
    camera.position.x += (x - camera.position.x) * pan;
    camera.position.z += (Z - 1.52 - camera.position.z) * pan;
    camera.rotation.set(
      T.MathUtils.lerp(camera.rotation.x, -0.255 + 0.245 * tilt, pan),
      atan2(sin(camera.rotation.y), cos(camera.rotation.y)) * (1 - pan),
      0,
      "YXZ",
    );
    camera.updateMatrixWorld();
    brand.group.rotation.y = -0.35 * (1 - slide);
    brand.parts.arm.rotation.set(
      -1.02 - 0.91 * pour,
      0.8 * slide + 0.33,
      0,
      "YXZ",
    );
    brand.parts.off.rotation.x = -1.2 + 0.46 * slide;
    jug.visible = t < 1.29;
    jug.position.set(x - 0.36, Y + 1.48 + 0.56 * pour, Z - 3.06);
    jug.rotation.z = -1.45 * pour;
    stream.visible = pour > 0.45;
    stream.position.set(x - 0.16, Y + 1.835, Z - 3.1);
    stream.scale.y = 0.36 * pour;
    cup.position.set(
      x + T.MathUtils.lerp(-0.16 + 0.26 * slide, 0.047, up),
      Y + 1.43 + 0.13 * up - 0.14 * tilt,
      Z - 3.11 + 0.72 * slide + 0.37 * up,
    );
    cup.rotation.set(1.04 * tilt, -0.23 - 0.24 * up, -0.17 * tilt, "YXZ");
    palm.visible = sleeve.visible = t > 1.32 && t < 3.94;
    elbow.set(x + 0.48, Y + 1.09, Z - 1.11);
    hand
      .set(0.11, -0.05, 0.005)
      .applyQuaternion(cup.quaternion)
      .add(cup.position);
    hand.lerp(elbow, 1 - reach);
    palm.position
      .copy(hand)
      .sub(cup.position)
      .applyQuaternion(wrist.copy(cup.quaternion).invert())
      .multiplyScalar(1 / 0.056);
    sleeve.position.copy(hand);
    sleeve.lookAt(elbow);
    sleeve.scale.z = hand.distanceTo(elbow);
    if (prev < 0.42 && t >= 0.42) audio.brush(1100, 460, 0.64, 0.12);
    for (const n of [2.58, 2.91])
      if (prev < n && t >= n) audio.tone(308, 83, 0.17, 0.118);
    if (prev < 3.55 && t >= 3.55) {
      audio.tone(184, 48, 0.15, 0.16);
      audio.brush(900, 190, 0.087, 0.13);
    }
    if (t >= 4.16) {
      clearing = 1.6;
      serve = null;
      if (free) {
        paid = true;
        toast = 2.4;
        audio.murmur(3, 1, X - 3 - player.x, Z - player.z, 0, "pub");
      }
      if (i === 2) buff = ctx.elapsed() + 60;
      deeds.mark("mead");
      finish(cost, heal, free);
    }
  }
  return {
    restore,
    snapshot,
    order,
    tick,
    hit,
    focus,
    get drinking() {
      return !!serve;
    },
    get stow() {
      return serve
        ? ease(serve.time, 0, 0.39) * (1 - ease(serve.time, 3.77, 4.16))
        : 0;
    },
    get buff() {
      return buff;
    },
    get hostile() {
      return hostile;
    },
    get crowd() {
      return present ? crew : null;
    },
    blocks(a, x, z) {
      return (
        present &&
        abs(x - X) < 18 &&
        crew.some(
          (b) =>
            b !== a &&
            b.life &&
            hypot(x - b.x, z - b.z) < min(0.92, hypot(a.x - b.x, a.z - b.z)),
        )
      );
    },
    inside,
  };
}
