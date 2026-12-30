// Non-persistent ambient turns. The village AI remains in charge of work and flight.
export function townVoices(friends, player, women, audio, clear) {
  const distance = (a, b = player) => Math.hypot(a.x - b.x, a.z - b.z);
  const eligible = (a) =>
    a.life > 0 &&
    !a.evacuating &&
    !a.fright &&
    !a.furrowed &&
    a.activity !== "talking" &&
    (a.working >= 0 || a.activity === "sharing counsel" || a.atHearth);
  let speaker,
    reply,
    previous,
    until = 0,
    next = 0,
    scan = 0,
    quiet = 0,
    turn = 0;
  const alarmed = new Set();
  function stop() {
    if (speaker) speaker.vocalMood = null;
    speaker = reply = null;
    audio.hush("town");
  }
  function reset() {
    stop();
    previous = null;
    alarmed.clear();
    scan = quiet = next = turn = 0;
  }
  function play(a, kind, t, yaw) {
    const clip = kind + (women.has(a.id) ? 0 : 1);
    if (!audio.murmur(clip, a.id, a.x - player.x, a.z - player.z, yaw, "town"))
      return false;
    speaker = a;
    a.vocalMood = kind === 6 ? "afraid" : kind === 4 ? "laugh" : "chat";
    until = t + [1.12, 1.9, 0.7, 1.6, 1.42, 2.08, 0.83, 1.28][clip];
    return true;
  }
  function tick(t, yaw, busy, night) {
    if (speaker) {
      if (t >= until || audio.speaker !== "town" || distance(speaker) >= 19) {
        speaker.vocalMood = null;
        speaker = null;
        audio.hush("town");
      } else audio.locateVoice(speaker.x - player.x, speaker.z - player.z, yaw);
    }
    if (t < scan) return;
    scan = t + 0.15;
    let caller = null,
      range = 17,
      unsafe = false;
    for (const a of friends) {
      if (!a.evacuating || a.fright || a.alarm?.enemy === player) {
        alarmed.delete(a);
        continue;
      }
      const d = distance(a);
      if (d < 17) unsafe = true;
      if (!alarmed.has(a)) {
        alarmed.add(a);
        if (d < range) {
          caller = a;
          range = d;
        }
      }
    }
    if (caller && t >= quiet) {
      stop();
      quiet = t + 5;
      next = t + 8;
      play(caller, 6, t, yaw);
      return;
    }
    if (unsafe || busy || night || audio.muted || audio.speaker === "camp") {
      if (speaker?.vocalMood !== "afraid") stop();
      next = Math.max(next, t + 2);
      return;
    }
    if (t < next || speaker) return;
    if (reply) {
      const b = reply;
      reply = null;
      if (
        eligible(b) &&
        eligible(previous) &&
        distance(previous, b) < 11 &&
        distance(b) < 15 &&
        clear(b, 0, previous)
      )
        play(b, turn % 3 === 1 ? 4 : 2, t, yaw);
      next = t + 5 + (turn % 4);
      return;
    }
    next = t + 1;
    // Check pairs only between exchanges. Favor nearby coworkers and alternate who opens.
    let first,
      second,
      best = Infinity;
    for (const a of friends) {
      if (!eligible(a) || distance(a) > 13) continue;
      for (const b of friends) {
        if (a === b || a.town !== b.town || !eligible(b) || distance(b) > 14)
          continue;
        const gap = distance(a, b);
        const score = distance(a) + gap * 0.4 + (a === previous ? 6 : 0);
        if (gap < 10 && score < best && clear(b, 0, a)) {
          first = a;
          second = b;
          best = score;
        }
      }
    }
    if (first && play(first, turn % 5 === 3 ? 4 : 0, t, yaw)) {
      turn++;
      previous = first;
      reply = second;
      next = t + 2.22;
    }
  }
  function warn(a, t, yaw) {
    if (t < quiet || audio.muted || audio.speaker === "camp") return;
    stop();
    quiet = t + 3;
    next = t + 6;
    play(a, 6, t, yaw);
  }
  return { tick, reset, warn };
}
