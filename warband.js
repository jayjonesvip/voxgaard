import { camps, crateSites, chestX } from "./layout.mjs";
import { campAct, stow } from "./viking-poses";
import { hoursAt, dayAt as nowDay } from "./calendar.mjs";
const { sin, cos, hypot, atan2, min, abs, floor } = Math;
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const point = (x, z) => ({ x, z });
const cast = [
  ["Hakvox", "Watchman"],
  ["Vidvox", "Hunter"],
  ["Voxulf", "Drunkard"],
  ["Voxgunn", "Warrior"],
  ["Voxrolf", "Bully"],
  ["Voxlak", "Raider"],
  ["Geirvox", "Warrior"],
  ["Skarvox", "Raider"],
  ["Voxgil", "Watchman"],
  ["Knutvox", "Hunter"],
];
// Three watches: midnight, the morning shift and the afternoon. Paired
// duties can take over when companions meet at the same fire.
// Personal habits distinguish people who share a trade.
const habits = [
  { 9: "ravens", 14: "guard" },
  { 6: "hunt", 13: "throw" },
  { 11: "eat" },
  { 15: "practice" },
  { 11: "herd" },
  { 9: "sack", 10: "sack", 11: "smash" },
  { 9: "chop", 10: "sharpen", 15: "repair" },
  { 10: "smash", 11: "sack", 15: "raid" },
  { 8: "tracks", 11: "guard", 13: "offer" },
  { 7: "pray", 9: "tracks", 15: "nap" },
];
const shifts = {
  Watchman:
    "torch patrol warm nap torch watch patrol tracks watch road patrol sharpen guard patrol guard watch",
  Hunter:
    "nap nap tracks torch hunt wash fish tracks patrol hunt chop throw fish watch tracks hunt",
  Drunkard:
    "drink nap nap nap nap wash eat drink patrol nap tonic chop guard drink nap eat",
  Warrior:
    "torch watch nap nap warm sharpen practice chop patrol throw repair sharpen guard practice throw chop",
  Bully:
    "nap drink torch road nap patrol menace demand menace demand herd road barrel menace demand raid",
  Raider:
    "torch nap nap watch tracks raid guard patrol patrol herd sack smash raid barrel sack herd",
  Jarl: "watch nap nap torch warm pray offer inspect inspect guard command offer patrol command inspect guard",
};
for (const key in shifts) shifts[key] = shifts[key].split(" ");
const labels = {
  remember: "hesitating",
  watch: "keeping watch",
  patrol: "patrolling",
  warm: "warming his hands",
  nap: "asleep",
  torch: "carrying a torch",
  tracks: "reading tracks",
  sharpen: "sharpening his axe",
  practice: "training",
  spar: "sparring",
  guard: "guarding treasure",
  change: "changing the watch",
  drink: "drinking",
  tonic: "drinking a tonic",
  eat: "eating roast meat",
  chop: "cutting wood",
  fish: "fishing",
  repair: "mending his shield",
  game: "playing hnefatafl",
  wash: "washing",
  throw: "throwing axes",
  menace: "threatening a villager",
  demand: "demanding tribute",
  herd: "driving livestock",
  sack: "looting a hall",
  raid: "stealing food",
  barrel: "tipping a barrel",
  smash: "breaking a crate",
  rebuild: "rebuilding a camp crate",
  road: "holding the road",
  talk: "talking",
  laugh: "laughing",
  shove: "arguing",
  toast: "raising a horn",
  story: "telling a story",
  salute: "saluting",
  horn: "sounding the alarm",
  search: "checking a body",
  mourn: "mourning",
  offer: "leaving an offering",
  pray: "praying",
  ravens: "watching the ravens",
  pair: "on paired patrol",
  hunt: "tracking game",
  inspect: "inspecting the watch",
  command: "giving orders",
  carry: "carrying plunder",
  sail: "arriving by sea",
};
const sayings = [
  "Two birds. Bad luck.",
  "Fresh tracks. This way.",
  "One more for the road!",
  "Mind your shield arm.",
  "Who owns this road?",
  "I smell bread.",
  "A dull edge gets you killed.",
  "Leave room for silver.",
  "Hear that? Footsteps.",
  "Snow hides a trail well.",
];
const challenge = {
  Watchman: "There! The Rope-Cutter!",
  Hunter: "Twelve rings for your head!",
  Drunkard: "We shared a bench, you and I.",
  Warrior: "You drew steel on your brothers!",
  Raider: "You won’t spoil another raid!",
  Bully: "They’ll sing of the man who took you!",
  Jarl: "Show me that blade, Rope-Cutter!",
};
// Append only. Each completed exchange owns one bit in the save.
const rumours = [
  ["Twelve rings. Did you see the seal?", "Aye. I saw the face, too."],
  ["They say he turned on his own men.", "I was there. We tied the gate shut."],
  ["Who cut the gate rope at Ashwick?", "The one with the blue stone."],
  ["Voxgunn broke his shield that night.", "Ask the smith what he saw."],
  ["Cut hemp on another door.", "My sister’s tied one too."],
  ["They say nobody got out alive.", "I saw the boats come in."],
  [
    "Steel for a rope, no steel for a man!",
    "Sing that where the mothers can hear you.",
  ],
];
const words = {
  demand: ["Your silver. Now.", "A sack of grain will do."],
  menace: ["Off my road!", "Where are your stores?"],
  road: ["Who goes there?", "Show your hands!"],
  talk: ["Who takes the next watch?", "I saw a sail to the east."],
  laugh: ["Ha! Tell that one again!", "He fell into his own net!"],
  toast: ["Skål!", "To the crew!"],
  story: ["Then the sea rose…", "The wolf broke his chain…"],
  shove: ["That was my share!", "You took the best cut!"],
  salute: ["Hail, Jarl!"],
  command: ["Hold the road.", "Double the watch."],
  change: ["Your turn on watch.", "Get some rest."],
  horn: ["To arms!"],
  mourn: ["Rest now, brother."],
  search: ["Who did this?"],
  ravens: ["The Allfather sees."],
  game: ["Your king is trapped.", "Your move."],
  pair: ["Watch the trees.", "Aye. Keep moving."],
  nap: ["Zzz…"],
  spar: ["Again!"],
  herd: ["Move, you beasts!"],
};
export function routines(ctx) {
  const {
    patrol,
    people,
    towns,
    actors,
    steer,
    ground,
    can,
    clear,
    player,
    grove,
    audio,
    scene,
    life,
  } = ctx;
  const fires = camps.map(([x, z]) => point(x, z));
  const shore = point(5, -30);
  const birds = ["Huginn", "Muninn"].map((n) => scene.getObjectByName(n));
  const nearest = (origin, list, valid = () => true) => {
    let best = null,
      range = Infinity;
    for (const p of list) {
      const d = distance(origin, p);
      if (d < range && valid(p)) {
        best = p;
        range = d;
      }
    }
    return best;
  };
  function recruit(a) {
    const i = patrol.indexOf(a);
    const [name, role] = cast[i];
    const post = point(a.homeX, a.homeZ);
    const camp = nearest(post, fires);
    const town = nearest(
      post,
      towns.map(([x, z], id) => ({ x, z, id })),
    );
    const tree = nearest(
      post,
      grove,
      (g) => abs(ground(g.x, g.z) - ground(post.x, post.z)) < 1,
    );
    Object.assign(a, {
      name,
      personality: a.rank.name === "Jarl" ? "Jarl" : role,
      post,
      camp,
      town,
      tree,
      number: i,
      plan: null,
      duty: null,
      activity: "on watch",
      warning: 0,
      tonicDay: -1,
      plunder: false,
      tributeDay: -1,
      idleTime: 0,
      grief: null,
      sleepTick: 0,
      beat: null,
      remembered: false,
      hesitate: 0,
      recognized: -1,
      heard: false,
    });
  }
  patrol.forEach(recruit);
  const free = (x, z) => can(x, z, 0.4) && ground(x, z) >= 0;
  function nearSpot(origin, x, z) {
    if (free(x, z)) return point(x, z);
    for (let r = 0.44; r <= 3; r += 0.44)
      for (let i = 0; i < 12; i++) {
        const u = x + r * sin(i * 0.524),
          v = z + r * cos(i * 0.524);
        if (free(u, v)) return point(u, v);
      }
    return origin;
  }
  const calm = (a) =>
    a &&
    a.life > 0 &&
    !a.awake &&
    !a.raiding &&
    !a.withdraw &&
    !a.boarding &&
    !a.warning;
  // Crews form by post. A replacement sent to the opposite side of the island
  // finds new companions instead of marching through the player's spawn.
  function meeting(a) {
    const i = fires.indexOf(a.camp);
    return fires[[0, 0, 3, 3, 4, 5, 6][i]];
  }
  function choose(a, slot, day) {
    const h = slot % 24,
      i = a.number,
      post = a.post,
      c = a.camp,
      town = a.town;
    const side = i % 2 ? 1 : -1;
    const evening = h >= 16;
    const fire = evening ? meeting(a) : c;
    const crew = patrol.filter((b) => calm(b) && meeting(b) === fire);
    const j = crew.indexOf(a);
    const partner = crew[j ^ 1];
    const step = j % 2 ? 1 : -1;
    let kind =
      a.personality === "Jarl"
        ? shifts.Jarl[h]
        : (habits[i][h] ?? shifts[a.personality][h]);
    const inTown = distance(post, town) < 20 && town.id !== 0;
    if (evening) {
      const together = [
        "warm",
        "pair",
        "spar",
        "talk",
        "game",
        "toast",
        "story",
        "laugh",
      ];
      kind = together[h - 16];
      if (h === 18) kind = day % 2 ? "change" : "spar";
      if (h === 19) kind = ["talk", "shove", "laugh"][(day + floor(i / 2)) % 3];
      if (h === 20 && day % 2) kind = "eat";
      if (h === 23)
        kind = ["shove", "change", "talk", "laugh"][(day + floor(i / 2)) % 4];
      // Neighbouring fires keep different watches, even on the same day.
      const watch = fires.indexOf(fire);
      if (watch === 3 || watch === 5) {
        if (h === 18) kind = day % 2 ? "eat" : "game";
        if (h === 20) kind = day % 2 ? "change" : "spar";
        if (h === 21) kind = "story";
        if (h === 22) kind = "toast";
      }
      if (watch === 4) {
        if (h === 17) kind = "warm";
        if (h === 22) kind = "pair";
      }
      if (!partner)
        kind = [
          "warm",
          "torch",
          "repair",
          "eat",
          "drink",
          "pray",
          "warm",
          "torch",
        ][h - 16];
    }
    if (a.personality === "Jarl" && h === 19) kind = "command";
    if (h === 19 && partner?.personality === "Jarl") kind = "salute";
    if (h === 6 && c === fires[0]) kind = "ravens";
    if (h === 7 && i % 3 === 0) kind = "offer";
    if (h === 5 && c === fires[6]) kind = "pray";
    if (h === 12 && i === 0) kind = "fish";
    if (h === 13 && i === 0) kind = "wash";
    if (h === 9 && a.personality === "Drunkard" && day % 2) kind = "drink";
    if (kind === "ravens" && c !== fires[0]) kind = "watch";
    if (kind === "tonic" && a.tonicDay === day) kind = "drink";
    const p = {
      slot,
      kind,
      town,
      fire,
      day,
      partner,
      phase: 0,
      blocked: 0,
      focus: null,
      goal: post,
      reach: 0.34,
      stage: 0,
    };
    const aim = (x, z, target) => {
      p.goal = nearSpot(post, x, z);
      p.focus = target;
    };
    if (evening && partner) {
      const row = floor(j / 2);
      const center = fire === fires[0] ? fire.x - 0.77 : fire.x;
      aim(
        center + step * ((kind === "spar" ? 1.01 : 1.21) + row * 1.15),
        fire.z + 1.22 + row * 0.77,
        kind === "warm" ? fire : partner,
      );
      if (kind === "change") aim(center + step * 0.94, fire.z + 1.45, partner);
      if (kind === "pair") {
        p.side = step;
        aim(fire.x + step * 0.79, fire.z + 4.14, partner);
      }
      if (kind === "change") p.side = step;
      if (kind === "game" || kind === "laugh" || kind === "shove")
        aim(center + step * 0.85, fire.z + 1.42 + row * 1.68, partner);
      return p;
    }
    switch (kind) {
      case "guard":
      case "inspect":
      case "command":
        aim(c.x + 1.17, c.z + 0.28, point(c.x + 4, c.z + 2));
        break;
      case "warm":
      case "eat":
      case "drink":
      case "tonic":
      case "repair":
      case "sharpen":
        aim(fire.x + side * 1.19, fire.z + 0.76, fire);
        break;
      case "nap":
      case "hunt":
      case "chop": {
        const tree = a.tree;
        if (tree && distance(post, tree) < 16) {
          const d = distance(post, tree) || 1;
          const offset = kind === "nap" ? 0.89 : 1.37;
          aim(
            tree.x + ((post.x - tree.x) * offset) / d,
            tree.z + ((post.z - tree.z) * offset) / d,
            kind === "nap" ? post : tree,
          );
        } else aim(c.x - 1.16, c.z - 1, kind === "nap" ? post : c);
        break;
      }
      case "throw":
        aim(c.x, c.z - 5.16, point(c.x, c.z - 1.46));
        break;
      case "pray":
      case "offer":
        aim(c.x - 0.68, c.z - 0.13, point(c.x, c.z - 1));
        break;
      case "fish":
      case "wash":
        if (distance(post, shore) < 20) aim(shore.x, shore.z, point(6, -30));
        else {
          p.kind = "tracks";
          aim(post.x + 1, post.z - 1, c);
        }
        break;
      case "menace":
      case "demand":
        p.victim = nearest(
          a,
          actors,
          (b) => b.friend && b.life > 0 && b.town === town.id,
        );
        if (!p.victim || !inTown) p.kind = "road";
        break;
      case "herd":
        p.animal = life.stock(a);
        if (!p.animal || !inTown) p.kind = "patrol";
        break;
      case "barrel":
        aim(town.x + 2.01, town.z + 0.79, point(town.x + 3, town.z + 0.84));
        break;
      case "smash": {
        const box = nearest(
          a,
          crateSites,
          (b) => b.town === town.id && !(ctx.broken() & b.bit),
        );
        if (!box || !inTown || day === a.tributeDay) {
          p.kind = "guard";
          break;
        }
        p.box = box;
        aim(box.x - 1.37, box.z, box);
        break;
      }
      case "sack":
        aim(town.x - 6.87, town.z - 7.11, point(town.x - 7.8, town.z - 9.2));
        break;
      case "raid":
        aim(town.x + chestX - 1.45, town.z, point(town.x + chestX, town.z));
        break;
      case "patrol":
      case "torch":
      case "tracks":
        if (inTown && distance(post, town) < 15)
          aim(town.x + side * 1.15, town.z - (h % 2 ? 7.6 : 2), post);
        else aim(post.x + side * 2.2, post.z - (h % 2 ? 3.5 : 1.3), post);
        break;
      case "ravens":
        aim(1.1, -31, birds[0].position);
        break;
      default:
        aim(post.x, post.z, point(post.x + side, post.z + 4));
    }
    if (!inTown && ["barrel", "sack", "raid"].includes(kind)) {
      p.kind = "guard";
      p.goal = post;
      p.focus = c;
    }
    return p;
  }

  function set(a, kind) {
    if (a.duty !== kind) {
      a.duty = kind;
      a.idleTime = 0;
    }
    a.activity = labels[kind] || "on watch";
  }
  const speech = document.getElementById("voice");
  const greeting = "Brother? I thought you drowned.";
  let speaker = null,
    until = 0,
    quiet = 0,
    heardAt = -1,
    heardRumours = 0,
    campLine = null,
    reply = null,
    restUntil = 0;
  function say(a, words, end) {
    campLine = reply = null;
    audio.hush();
    speaker = a;
    until = end;
    const name = document.createElement("b");
    const first = people.meet(a.name);
    if (
      first &&
      (words === greeting ||
        words === challenge[a.personality] ||
        words === "Rope-Cutter!")
    ) {
      name.textContent = a.personality + " · ";
      words =
        (words === greeting
          ? "It’s me, " + a.name + ". "
          : "Face " + a.name + "! ") + words;
    } else name.textContent = a.name + "  ·  ";
    speech.replaceChildren(name, document.createTextNode(words));
    speech.hidden = false;
  }
  function recognize(a, elapsed, d) {
    if (!a.name || a.recognized === nowDay(elapsed) || elapsed < quiet) return;
    a.recognized = nowDay(elapsed);
    quiet = elapsed + 4;
    const call = a.number === 0 && a.personality === "Watchman";
    say(a, call ? "Rope-Cutter!" : challenge[a.personality], elapsed + 2.1);
    if (call) audio.shout(d);
  }
  // Speech stays separate from block warnings, health labels and item notices.
  function listen(t, alert, busy, yaw = 0) {
    if (busy || alert || !calm(speaker)) audio.hush("camp");
    if (
      campLine !== null &&
      (busy ||
        alert ||
        (speaker && (!calm(speaker) || distance(player, speaker) > 19)))
    ) {
      campLine = reply = speaker = null;
      speech.hidden = true;
      audio.hush("camp");
    }
    if (
      speaker &&
      (t >= until ||
        speaker.life <= 0 ||
        speaker.boarding ||
        distance(player, speaker) > 19)
    ) {
      // Only a finished reply counts. An interrupted opener can be heard again.
      if (campLine !== null && !reply) {
        if (campLine >= 0) {
          heardRumours |= 1 << campLine;
          ctx.dirty();
        }
        campLine = null;
      }
      audio.hush("camp");
      speech.hidden = true;
      speaker = null;
    }
    if (busy) {
      speech.hidden = true;
      reply = null;
      return;
    }
    if (speaker) {
      speech.hidden = campLine === -1;
      if (audio.speaker === "camp")
        audio.locateVoice(speaker.x - player.x, speaker.z - player.z, yaw);
      return;
    }
    if (alert || t < quiet) {
      reply = null;
      return;
    }
    // Four 2.5-second voice cues per exchange, independent of the sun.
    const slot = floor(t / 10) + 8,
      beat = floor((t % 10) / 2.5);
    // Allow a pause between stories. A reply belongs to the same pair as
    // the opening line, even when two different fires are within earshot.
    if (t < restUntil || heardAt === slot * 4 + beat || (beat % 2 && !reply))
      return;
    for (const a of patrol) {
      if (
        !calm(a) ||
        !["talk", "story", "warm", "game", "toast", "shove", "laugh"].includes(
          a.duty,
        ) ||
        a.marching
      )
        continue;
      const b = a.plan?.partner;
      if (
        !calm(b) ||
        b.plan?.partner !== a ||
        a.number > b.number ||
        b.marching ||
        distance(a, b) > 3.45 ||
        distance(player, a) > 15 ||
        distance(player, b) > 15 ||
        !clear(a)
      )
        continue;
      if (beat % 2 && (reply !== b || heardAt !== slot * 4 + beat - 1))
        continue;
      // Hold the same story across the two beats, even across midnight.
      let index = campLine;
      if (!(beat % 2)) {
        const start = floor(a.number / 2) + nowDay(t) + slot + floor(beat / 2);
        index = -1;
        for (let i = 0; i < rumours.length; i++) {
          const candidate = (start + i) % rumours.length;
          if (!(heardRumours & (1 << candidate))) {
            index = candidate;
            break;
          }
        }
      }
      const who = beat % 2 ? b : a;
      if (index === -1) {
        // Keep the laughter and murmurs even when all seven clues are known.
        speaker = who;
        until = t + 2.36;
        speech.hidden = true;
      } else {
        const words = rumours[index][beat % 2];
        say(
          who,
          people.has("Voxgunn")
            ? words
            : words.replace("Voxgunn", "The warrior"),
          t + 2.36,
        );
      }
      campLine = index;
      // Two murmurs, a chuckle, a belly laugh and two rolling bellows.
      const variation = (slot + floor(a.number / 2) + floor(beat / 2)) % 2;
      const merry = who.duty === "laugh" || who.duty === "toast";
      const clip =
        who.duty === "shove"
          ? 5
          : merry
            ? beat % 2
              ? 2 + variation
              : 4 + variation
            : who.duty === "game" && beat % 2
              ? 2 + variation
              : who.duty === "story" && !variation && !(beat % 2)
                ? 4
                : (variation + beat) % 2;
      audio.murmur(clip, who.number, who.x - player.x, who.z - player.z, yaw);
      heardAt = slot * 4 + beat;
      reply = beat % 2 ? null : b;
      if (!reply) restUntil = t + 5.5;
      return;
    }
  }
  function alarm(a, elapsed, d, seen) {
    if (a.warning > elapsed) {
      if (d < 4.8 || a.hit > 0) a.warning = 0;
      else return true;
    }
    if (!seen || d < 6.4 || a.heard || a.warning || a.duty === "nap")
      return false;
    const ally = nearest(
      a,
      patrol,
      (b) =>
        b !== a && calm(b) && distance(a, b) < 16 && distance(player, b) < 24,
    );
    if (!ally) return false;
    a.warning = elapsed + 0.79;
    a.heard = true;
    ally.heard = true;
    ally.awake = true;
    ally.navigation = null;
    ally.plan = null;
    audio.tone(153, 121, 0.89, 0.19);
    audio.tone(306, 242, 0.82, 0.076);
    return true;
  }
  function act(a, dt, elapsed, d) {
    const hours = hoursAt(elapsed),
      slot = floor(hours),
      day = nowDay(elapsed);
    if (a.warning > elapsed) {
      set(a, "horn");
      a.facing = atan2(player.x - a.x, player.z - a.z);
      return false;
    }
    if (a.warning) {
      a.warning = 0;
      a.awake = true;
      return false;
    }
    let p = a.plan;
    if (!p || p.slot !== slot) {
      a.heard = false;
      a.navigation = null;
      p = a.plan = choose(a, slot, day);
    }
    let { kind, focus, goal, partner } = p;
    // A survivor can discover a fallen crew member after the player leaves.
    if (!a.grief) {
      const body = nearest(
        a,
        patrol,
        (b) =>
          b.life <= 0 &&
          b.fall < 6 &&
          b.fall > 0.22 &&
          distance(a, b) < 9 &&
          clear(b, 0, a),
      );
      if (body) a.grief = { body, until: elapsed + 7 };
    }
    if (a.grief) {
      if (a.grief.until <= elapsed || a.grief.body.life > 0) {
        a.grief = null;
        a.navigation = null;
        a.plan = null;
        set(a, "watch");
        return false;
      } else {
        const body = a.grief.body;
        p.focus = focus = body;
        goal = body;
        p.reach = 1.34;
        kind = a.grief.until - elapsed < 3 ? "mourn" : "search";
      }
    }
    if (p.kind === "pair" && !a.grief) {
      if (!calm(partner)) kind = "patrol";
      else if (distance(a, goal) < 0.55 && p.stage === 0) {
        p.stage = 1;
        goal = p.goal = nearSpot(
          a.post,
          p.fire.x + p.side * 0.79,
          p.fire.z + 7.21,
        );
      }
    }
    if (kind === "pair" && p.stage === 1 && hours - slot > 0.5) {
      p.stage = 2;
      goal = p.goal = nearSpot(
        a.post,
        p.fire.x + p.side * 0.85,
        p.fire.z + 1.35,
      );
    }
    if (kind === "change" && calm(partner) && hours - slot > 0.35) {
      kind = p.side > 0 ? "guard" : "warm";
      if (!p.stage) {
        p.stage = 1;
        p.goal = nearSpot(
          a.post,
          p.fire.x + (p.side > 0 ? 1.17 : -1.19),
          p.fire.z + (p.side > 0 ? 0.28 : 0.76),
        );
      }
      goal = p.goal;
      focus = p.side > 0 ? a.post : p.fire;
    }
    if (kind === "menace" || kind === "demand") {
      if (!p.victim || p.victim.life <= 0) {
        kind = "road";
        goal = a.post;
      } else {
        focus = goal = p.victim;
        p.reach = 4.6;
        if (distance(a, goal) < 5.55 && clear(goal, 0, a)) {
          if (!p.spot) p.spot = point(goal.x, goal.z);
          if (!p.arrived) p.arrived = elapsed;
        }
        if (p.spot) {
          goal = p.spot;
          p.reach = 2.46;
        }
        if (p.arrived && elapsed - p.arrived > 3.7) {
          if (kind === "demand") {
            p.taken = true;
            kind = "carry";
            goal = a.camp;
            p.reach = 1.55;
            focus = null;
          } else {
            kind = "patrol";
            goal = a.post;
          }
        }
      }
    }
    if (kind === "herd") {
      focus = goal = p.animal;
      p.reach = 2.15;
      if (distance(a, goal) < 3.7) life.drive(p.animal, a);
    }
    if (kind === "smash" && ctx.broken() & p.box.bit) kind = "guard";
    if (p.taken) {
      kind = "carry";
      goal = p.fire;
      focus = null;
      p.reach = 1.62;
    }
    let gap = distance(a, goal);
    if (gap <= p.reach && (kind === "raid" || kind === "sack")) {
      p.phase += dt;
      if (p.phase > 1.58) {
        p.taken = true;
        kind = "carry";
        a.navigation = null;
      }
    }
    if (gap <= p.reach && kind === "smash") {
      p.phase += dt;
      if (
        p.phase > 0.83 &&
        d < 30 &&
        distance(a, p.box) < 2.04 &&
        clear(point(p.box.x - 0.42, p.box.z), 0, a)
      ) {
        ctx.smash(p.box);
        a.tributeDay = day;
        p.kind = "guard";
      }
    }
    if (gap <= p.reach && kind === "tonic" && a.tonicDay !== day) {
      p.phase += dt;
      if (p.phase > 1.54) {
        a.tonicDay = day;
        a.life = min(a.full, a.life + 25);
      }
    }
    const pair = [
      "spar",
      "game",
      "toast",
      "story",
      "talk",
      "laugh",
      "salute",
      "shove",
      "change",
    ].includes(kind);
    if (pair) {
      if (!calm(partner) || distance(a, partner) > 3.45) {
        kind = "watch";
        focus = p.fire;
      } else if (distance(a, partner) < 3.45) focus = partner;
    }
    if (!pair && kind !== "command" && a.personality !== "Jarl" && !a.grief) {
      const chief = nearest(
        a,
        patrol,
        (b) =>
          b !== a && calm(b) && b.personality === "Jarl" && distance(a, b) < 4,
      );
      if (chief && (elapsed + a.number) % 12 < 2) {
        kind = "salute";
        focus = chief;
        goal = a;
        gap = 0;
      }
    }
    if (kind === "patrol" || kind === "torch" || kind === "tracks") {
      if (gap <= p.reach && p.stage < 1) {
        p.stage = 1;
        p.goal = a.post;
      }
    }
    let walking = false;
    if (gap > p.reach && p.blocked < 1.55) {
      walking = steer(
        a,
        goal.x,
        goal.z,
        dt,
        kind === "herd" ? 1.8 : kind === "search" ? 2 : 1.36,
        p.reach,
      );
      p.blocked = walking ? 0 : p.blocked + dt;
    }
    if (walking) {
      const shown = [
        "carry",
        "pair",
        "torch",
        "herd",
        "search",
        "hunt",
      ].includes(kind)
        ? kind
        : "patrol";
      set(a, shown);
    } else {
      if (
        gap > p.reach + 0.42 &&
        !["torch", "carry", "pair", "menace", "demand", "herd"].includes(kind)
      )
        kind = "watch";
      if (kind === "pair" && gap <= p.reach) kind = "talk";
      set(a, kind);
      if (focus) a.facing = atan2(focus.x - a.x, focus.z - a.z);
      if (
        [
          "watch",
          "guard",
          "road",
          "inspect",
          "torch",
          "patrol",
          "hunt",
        ].includes(kind)
      ) {
        a.facing =
          (p.look ??= a.facing) + 0.81 * sin(elapsed * 0.89 + a.number);
      }
    }
    return walking;
  }
  function update(a, dt, elapsed, d) {
    if (a.awake && d > 26 && !a.raiding && !a.wind) {
      a.awake = false;
      a.navigation = null;
      a.heard = false;
    }
    if (a.awake || a.raiding || a.withdraw || a.wind || a.hit > 0) {
      a.plan = null;
      a.warning = 0;
      a.hesitate = 0;
      a.grief = null;
      set(a, a.withdraw && a.plunder ? "carry" : null);
      return false;
    }
    if (a.hesitate > elapsed) {
      a.facing = atan2(player.x - a.x, player.z - a.z);
      a.marching = false;
      a.idleTime += dt;
      return true;
    }
    if (a.hesitate) {
      a.hesitate = 0;
      a.awake = d < 10 && clear(a, 0.06);
      a.plan = null;
      set(a, null);
      if (a.awake) return false;
    }
    const sight =
      a.duty === "nap"
        ? 3.8
        : [
              "drink",
              "game",
              "fish",
              "pray",
              "wash",
              "eat",
              "story",
              "sharpen",
              "toast",
              "laugh",
              "shove",
              "spar",
              "repair",
              "chop",
              "throw",
              "talk",
              "tonic",
              "sack",
              "raid",
              "offer",
              "ravens",
              "practice",
              "rebuild",
            ].includes(a.duty)
          ? 5.25
          : 10;
    if (d < 10 && clear(a, 0.06)) {
      if (d < sight) {
        // Voxgunn remembers his shield brother once per life. Striking
        // him, or a raid taking precedence, ends the hesitation immediately.
        if (
          !a.remembered &&
          a.number === 3 &&
          a.personality === "Warrior" &&
          d > 3.55 &&
          !a.warning
        ) {
          a.remembered = true;
          a.hesitate = elapsed + 1.8;
          a.recognized = nowDay(elapsed);
          a.navigation = a.plan = null;
          a.marching = false;
          set(a, "remember");
          a.facing = atan2(player.x - a.x, player.z - a.z);
          quiet = elapsed + 3.3;
          say(a, greeting, elapsed + 2.28);
          return true;
        }
        recognize(a, elapsed, d);
        if (!alarm(a, elapsed, d, true)) {
          a.awake = true;
          a.navigation = null;
          a.plan = null;
          set(a, null);
          return false;
        }
      }
    }
    if (a.warning && a.warning <= elapsed) {
      a.warning = 0;
      a.awake = true;
      a.navigation = null;
      a.plan = null;
      set(a, null);
      return false;
    }
    if (a.warning && d < 4.8) {
      a.warning = 0;
      a.awake = true;
      set(a, null);
      return false;
    }
    a.idleTime += dt;
    if (d > 45) {
      a.sleepTick = (a.sleepTick || 0) + dt;
      if (a.sleepTick < 0.18) return true;
      dt = a.sleepTick;
      a.sleepTick = 0;
    }
    const repair = life.campRepair(a, dt);
    if (repair !== null) {
      a.plan = null;
      const activity = a.activity;
      set(a, "rebuild");
      a.activity = activity;
      a.marching = repair;
      return true;
    }
    a.marching = act(a, dt, elapsed, d);
    return true;
  }
  function animate(a, t, d) {
    stow(a);
    if (!a.duty || d > 39 || a.wind || a.recovery > 0) return;
    campAct(a, t, ctx);
  }
  function caption(a) {
    const identity = people.has(a.name)
      ? a.name + " · " + a.personality
      : a.personality;
    if (!speech.hidden && speaker) return identity;
    const line = words[a.duty];
    if (
      !line &&
      a.personality !== "Jarl" &&
      a.idleTime > 1.3 &&
      (a.idleTime + a.number * 0.37) % 7 > 5.2
    )
      return sayings[a.number];
    if (line && (a.idleTime + a.number * 0.87) % 4.55 < 2.42) {
      return line[(floor(a.idleTime / 4.55) + a.number) % line.length];
    }
    if (a.idleTime > 2.7 && a.idleTime % 6 < 3.8) return a.activity;
    return identity;
  }
  // Rebuild object references from the roster. Keep distractions and alarms
  // across Continue so merely reloading next to a sleeping Viking is safe.
  function snapshot() {
    return patrol.map((a) => [
      a.tonicDay,
      a.tributeDay,
      !!a.plunder,
      a.duty,
      a.idleTime,
      a.facing,
      a.warning,
      !!a.plan?.taken,
      a.remembered,
      a.hesitate,
      a.recognized,
    ]);
  }
  function restore(rows, elapsed, camp = 0) {
    heardRumours =
      Number.isInteger(camp) && camp >= 0 && camp < 1 << rumours.length
        ? camp
        : 0;
    campLine = null;
    audio.hush();
    speaker = reply = null;
    until = quiet = restUntil = 0;
    heardAt = -1;
    speech.hidden = true;
    if (!rows) return;
    patrol.forEach((a, i) => {
      const [tonicDay, tributeDay, plunder, duty, idleTime, facing, warning] =
        rows[i];
      Object.assign(a, {
        tonicDay,
        tributeDay,
        plunder,
        remembered: rows[i][8] ?? false,
        hesitate: rows[i][9] ?? 0,
        recognized: rows[i][10] ?? -1,
      });
      if (!a.life || a.boarding || !Object.hasOwn(labels, duty)) return;
      set(a, duty);
      Object.assign(a, { idleTime, facing, warning, heard: warning > 0 });
      if (a.number === 3 && duty === "remember" && a.hesitate > elapsed) {
        quiet = a.hesitate + 1.5;
        say(a, greeting, a.hesitate + 0.48);
      }
      a.group.rotation.y = facing;
    });
    patrol.forEach((a, i) => {
      if (a.duty && calm(a)) {
        a.plan = choose(a, floor(hoursAt(elapsed)), nowDay(elapsed));
        a.plan.taken = rows[i][7];
      }
    });
  }
  return {
    update,
    recruit,
    animate,
    caption,
    stow,
    snapshot,
    get heardRumours() {
      return heardRumours;
    },
    restore,
    listen,
    recognize,
  };
}
