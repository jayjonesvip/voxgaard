import { stories, byId } from "./stories";
import { pubX, pubZ } from "../wilds.mjs";
import { ashwick } from "../cut-rope";

const { hypot, sin, cos, atan2, min } = Math;
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z);
const repeatDays = 3;
const townCodes = "RBSEW";
const mates = new Set([
  "talk",
  "story",
  "warm",
  "game",
  "toast",
  "shove",
  "laugh",
  "guard",
  "drink",
]);
function safe(a, place) {
  if (a.hit > 0 || a.wind > 0 || a.drop > 0) return false;
  if (a.rank && a.yard != null) return a.active && a.hp > 0 && !a.alert;
  if (!a.life || a.boarding || a.withdraw || a.raiding || a.awake) return false;
  if (place === "P") return true;
  if (!a.friend) return !a.warning && !a.marching && mates.has(a.duty);
  return (
    !a.alarm &&
    !a.evacuating &&
    !a.fright &&
    !a.fleeing &&
    a.personalTrust === 100 &&
    a.activity !== "talking" &&
    a.activity !== "resting"
  );
}

// Discovery time is unpaused, peaceful exploration. No tap, simulation RNG,
// NPC navigation or mission state is involved.
export function listening({
  player,
  friends,
  women,
  patrol,
  pub,
  sea,
  audio,
  clear,
  label,
  change,
  context,
}) {
  const caption = document.getElementById("whisperLine");
  // Keep the furthest completed stage per subject, and separate, short-lived
  // dates for everyday remarks. Replaying the journal changes neither.
  const memory = new Map(),
    chatter = new Map();
  let current,
    scan = 0,
    wait = 4,
    small = 18,
    cycle = 0,
    pause = 0;
  function remember(story, place, day) {
    if (story.title) {
      memory.delete(story.subject);
      memory.set(story.subject, { id: story.id, place, day });
    } else chatter.set(story.id, day);
    change();
  }
  function stop() {
    if (!current) return;
    current = null;
    caption.hidden = true;
    audio.hush("whisper");
    pause = 4;
  }
  function restore(data) {
    stop();
    memory.clear();
    chatter.clear();
    if (Array.isArray(data?.chatter)) {
      for (const row of data.chatter.slice(-stories.length)) {
        const story = byId.get(row?.id);
        if (
          story &&
          !story.title &&
          Number.isSafeInteger(row.day) &&
          row.day > 0
        )
          chatter.set(story.id, row.day);
      }
    }
    if (Array.isArray(data?.entries))
      for (const row of data.entries.slice(-stories.length)) {
        const story = byId.get(row?.id);
        if (
          story?.title &&
          story.stage >=
            (byId.get(memory.get(story.subject)?.id)?.stage ?? 0) &&
          typeof row.place === "string" &&
          row.place.length === 1 &&
          story.where.includes(row.place) &&
          Number.isSafeInteger(row.day) &&
          row.day >= 1
        )
          memory.set(story.subject, {
            id: row.id,
            place: row.place,
            day: row.day,
          });
      }
    cycle =
      Number.isSafeInteger(data?.cycle) && data.cycle >= 0
        ? data.cycle % 100000
        : 0;
    wait = Number.isFinite(data?.wait) ? min(240, Math.max(0, data.wait)) : 4;
    scan = pause = 0;
    small = 18;
  }
  function snapshot() {
    return {
      entries: Array.from(memory.values()),
      chatter: Array.from(chatter, ([id, day]) => ({ id, day })),
      cycle,
      wait: Math.ceil(wait),
    };
  }
  function region(a) {
    if (a.friend) return townCodes[a.town];
    if (a.yard != null) return a.yard === 4 ? "H" : "K";
    if (pub.crowd?.includes(a)) return "P";
    return hypot(a.x - ashwick[0], a.z - ashwick[1]) < 20
      ? "A"
      : a.x < pubX + 28
        ? "C"
        : a.camp
          ? "D"
          : null;
  }
  function pairs(group, pairs, night) {
    for (const a of group) {
      if (gap(player, a) > 13 || (a.friend && night)) continue;
      const where = region(a);
      if (!where || !safe(a, where)) continue;
      for (const b of group) {
        if (
          a === b ||
          gap(a, b) > 10 ||
          gap(player, b) > 15 ||
          region(b) !== where ||
          !safe(b, where)
        )
          continue;
        if (
          a.yard !== b.yard ||
          (where === "D" && (gap(a, b) > 4 || !clear(a)))
        )
          continue;
        if (a.friend && (!clear(b, 0, a) || (!clear(a) && !clear(b)))) continue;
        const cast = a.friend
          ? [a, b].map((m) => (women.has(m.id) ? "f" : "m")).join("")
          : "vv";
        pairs.push({ a, b, where, cast, d: gap(a, player) + gap(a, b) * 0.42 });
      }
    }
  }
  function choose(groups, state, ordinary) {
    let best = null,
      rank = -Infinity;
    for (const pair of groups) {
      for (const [i, story] of stories.entries()) {
        if (
          !!story.title === ordinary ||
          !story.where.includes(pair.where) ||
          (story.voices && story.voices !== pair.cast) ||
          (pair.a.friend && state.trust < story.trust) ||
          !story.when(state)
        )
          continue;
        const old = memory.get(story.subject);
        if (old && byId.get(old.id).stage >= story.stage) continue;
        if (ordinary) {
          const heardOn = chatter.get(story.id);
          if (heardOn !== undefined && state.day - heardOn < repeatDays)
            continue;
          if (story.subject === "woodWarning") {
            const news = memory.get("troll");
            if (!news || state.day - news.day < repeatDays) continue;
          }
        }
        const score =
          (old ? 180 : 0) +
          (story.voices ? 36 : 0) +
          (story.subject === "roof" && pair.where === "R" ? 44 : 0) +
          (story.subject === "tower" && pair.where === "H" ? 30 : 0) +
          (story.subject === "woodWarning" ? 25 : 0) +
          9 * sin(7.1 * i + cycle * 3.7) -
          pair.d;
        if (score > rank) {
          best = { ...pair, story };
          rank = score;
        }
      }
    }
    return best;
  }
  // Use the existing terrain and building checks, only for the active speaker.
  // A wall muffles the voice without interrupting subtitles or discovery.
  function checkPath(c) {
    c.obstructed = !(sea.state.island ? sea.visible(c.who) : clear(c.who));
    c.checkIn = 0.24;
  }
  function turn(yaw) {
    const c = current,
      line = c.story.turns[c.index];
    const who = c.index % 2 ? c.b : c.a;
    c.who = who;
    checkPath(c);
    c.length =
      (line.duration ?? min(5.2, 2.1 + line.text.length * 0.038)) + 0.19;
    c.left = c.length;
    const name = who.friend
      ? label(who.id)
      : who.role || (c.where === "P" ? "Drinker" : "Viking");
    const speaker = document.createElement("b");
    speaker.textContent = name;
    caption.replaceChildren(speaker, document.createTextNode(line.text));
    caption.hidden = false;
    caption.classList.toggle("reply", !!(c.index % 2));
    const x = who.x - player.x,
      z = who.z - player.z;
    if (line.sample) {
      audio.speak(line, x, z, yaw, "whisper", null, c.obstructed);
      const next = c.story.turns[c.index + 1];
      if (next) audio.warm(next);
    } else {
      const laughing = c.story.banter && c.index === 1;
      const clip = who.friend
        ? (laughing ? 4 : 0) + (women.has(who.id) ? 0 : 1)
        : laughing
          ? 3
          : c.index % 2;
      audio.murmur(clip, who.friend ? who.id : -1, x, z, yaw, "whisper", c.obstructed);
    }
  }
  function tick(dt, yaw, busy, night) {
    if (!dt) return;
    pause -= dt;
    scan -= dt;
    if (
      busy ||
      document.hidden ||
      (audio.speaker === "town" &&
        friends.some((a) => a.vocalMood === "afraid"))
    ) {
      stop();
      return;
    }
    if (current) {
      const c = current;
      if (
        !safe(c.a, c.where) ||
        !safe(c.b, c.where) ||
        gap(c.a, c.b) > 12 ||
        gap(c.a, player) > 17 ||
        gap(c.b, player) > 17 ||
        (c.where === "P" && (!pub.crowd || pub.hostile)) ||
        (c.a.friend && night) ||
        sea.state.island !== (c.a.yard != null)
      ) {
        stop();
        return;
      }
      if (audio.speaker === "whisper") {
        c.checkIn -= dt;
        if (c.checkIn <= 0) checkPath(c);
        audio.locateVoice(c.who.x - player.x, c.who.z - player.z, yaw, c.obstructed);
      }
      c.left -= dt;
      if (c.left <= 0) {
        if (++c.index < c.story.turns.length) turn(yaw);
        else {
          remember(c.story, c.where, c.day);
          cycle++;
          if (c.story.title) wait = 120 + ((cycle * 67) % 121);
          small = 26 + ((cycle * 13) % 26);
          stop();
          return;
        }
      }
      return;
    }
    wait = Math.max(0, wait - dt);
    small -= dt;
    if (scan > 0 || pause > 0 || (wait > 0 && small > 0)) return;
    scan = 0.65;
    const options = [];
    if (sea.state.island) pairs(sea.actors, options, false);
    else {
      pairs(friends, options, night);
      if (
        pub.crowd &&
        !pub.hostile &&
        hypot(pubX - player.x, pubZ - player.z) < 16
      )
        pairs(pub.crowd, options, false);
      pairs(patrol, options, false);
    }
    if (!options.length) return;
    if (audio.speaker === "camp") return;
    const state = context();
    const choice =
      (wait <= 0 && choose(options, state, false)) ||
      (small <= 0 && choose(options, state, true));
    if (!choice) {
      if (wait <= 0) wait = 7;
      if (small <= 0) small = 7;
      return;
    }
    current = { ...choice, index: 0, day: state.day };
    turn(yaw);
  }
  // Apply a temporary pose after the worker or drill has posed the model.
  // Restore it before the next AI step so it never changes facing or reach.
  const undo = [];
  function unpose() {
    for (const [node, x, y, z] of undo) node.rotation.set(x, y, z);
    undo.length = 0;
  }
  function gesture(t) {
    if (!current) return;
    const { a, b, who, left, length, story } = current;
    const envelope = min(1, left * 4, (length - left) * 4);
    for (const actor of [a, b]) {
      const other = actor === a ? b : a;
      const { body, off } = actor.parts,
        root = actor.group ?? actor.g;
      const speaking = actor === who;
      const wary = story.trust >= 70 || story.subject === "tower";
      const laughing = story.banter && actor === b && speaking;
      const look =
        atan2(other.x - actor.x, other.z - actor.z) - root.rotation.y;
      const turn = atan2(sin(look), cos(look));
      const nod = sin(t * (laughing ? 11 : 5));
      if (body) {
        undo.push([body, body.rotation.x, body.rotation.y, body.rotation.z]);
        body.rotation.y +=
          envelope *
          (Math.max(-0.9, min(0.9, turn)) + (wary && left < 1 ? 0.34 : 0));
        body.rotation.x +=
          envelope * ((wary ? 0.13 : 0.025) + nod * (speaking ? 0.064 : 0.023));
      }
      if (off && speaking && actor.friend) {
        undo.push([off, off.rotation.x, off.rotation.y, off.rotation.z]);
        off.rotation.x -= envelope * (0.42 + 0.19 * nod);
        off.rotation.z += 0.19 * envelope;
      }
      (actor.faceRig ?? actor.face)?.show(
        speaking ? (laughing ? "laugh" : "chat") : wary ? "wary" : "welcome",
        t,
        gap(player, actor),
        false,
        speaking,
      );
    }
  }
  return {
    snapshot,
    restore,
    stop,
    tick,
    unpose,
    gesture,
    get playing() {
      return !!current;
    },
  };
}
