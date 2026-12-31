import villagers from "./town.mp3";
import chatter from "./camp.mp3";
import water from "./coast.mp3";
import cry from "./rope-cutter.mp3";
import calls from "./raven.mp3";
import bellow from "./deepwood.mp3";
import { shieldKnock } from "./shield-impact.mjs";

// The surf is a recording. Filtered noise supplies the continuously varying wind,
// short footsteps, hearth crackles and the rush of a blade through the air.
export function soundscape(coast, hearths) {
  const knocks = [];
  let troll, calling, lastPitch = 1;
  let ctx,
    master,
    noise,
    shore,
    wind,
    waterfall,
    air,
    surf,
    raven,
    shout,
    camp,
    town,
    voice,
    muted = false,
    nextMix = 0,
    nextPop = 0;
  const gain = (volume, output) => {
    const g = ctx.createGain();
    g.gain.value = volume;
    g.connect(output);
    return g;
  };
  function loop(buffer, output) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(output);
    src.start();
    return src;
  }
  function volume() {
    if (!ctx) return;
    if (document.hidden || muted) stopCall();
    if (document.hidden) hush();
    master.gain.setTargetAtTime(
      muted || document.hidden ? 0 : 0.85,
      ctx.currentTime,
      0.035,
    );
  }
  function unlock() {
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = gain(0, ctx.destination);
      shore = gain(0, master);
      wind = gain(0, master);
      air = ctx.createBiquadFilter();
      air.type = "lowpass";
      air.frequency.value = 450;
      air.Q.value = -3;
      air.connect(wind);
      noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      loop(noise, air);
      waterfall = gain(0, master);
      const spray = ctx.createBiquadFilter();
      spray.type = "bandpass";
      spray.frequency.value = 1150;
      spray.Q.value = 0.4;
      spray.connect(waterfall);
      loop(noise, spray);
      const decode = (source) =>
        ctx.decodeAudioData(
          Uint8Array.from(atob(source), (c) => c.charCodeAt(0)).buffer,
        );
      decode(villagers)
        .then((buf) => (town = buf))
        .catch((err) => console.warn("Village audio", err));
      decode(chatter)
        .then((buf) => (camp = buf))
        .catch((err) => console.warn("Camp audio", err));
      decode(cry)
        .then((buf) => (shout = buf))
        .catch((err) => console.warn("Watchman audio", err));
      decode(calls)
        .then((buf) => {
          raven = buf;
        })
        .catch((err) => console.warn("Raven audio", err));
      decode(bellow)
        .then((buf) => (troll = buf))
        .catch((err) => console.warn("Deepwood audio", err));
      decode(water)
        .then((buf) => {
          surf = loop(buf, shore);
        })
        .catch((err) => console.warn("Shore audio", err));
      document.addEventListener("visibilitychange", volume);
      volume();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  // Share one spatial channel. Only its owner can interrupt a turn,
  // except when the game explicitly silences all voices.
  // A late decode must never speak over a later turn, combat or the menu.
  const spoken = new Map();
  let pending = null;
  function hush(owner) {
    if (!owner || pending?.owner === owner) pending = null;
    if (!voice || (owner && owner !== voice.owner)) return;
    const now = ctx.currentTime;
    const fade = voice.owner === "whisper" ? 0.032 : 0.014;
    voice.level.gain.setTargetAtTime(0, now, fade);
    voice.src.stop(now + 5 * fade);
    voice = null;
  }
  function locateVoice(dx, dz, yaw, obstructed = false) {
    if (!voice) return;
    const d = Math.hypot(dx, dz),
      now = ctx.currentTime;
    if (d >= 19) {
      hush();
      return;
    }
    if (now < voice.next) return;
    voice.next = now + 0.06;
    const right = (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / Math.max(1, d);
    if (voice.owner === "whisper") {
      // Bystander perspective. Keep the speakers in the scene even at arm's
      // length, with a softer top end behind the listener or across a wall.
      const near = 1 - d / 19;
      const behind = Math.max(0, (dz * Math.cos(yaw) - dx * Math.sin(yaw)) / Math.max(1, d));
      const volume = (voice.spoken ? 0.48 : 0.36) * near ** 1.4 *
        (1 - 0.15 * behind) * (obstructed ? 0.56 : 1);
      const cutoff = 880 + (voice.spoken ? 3900 : 1700) * near ** 1.6 *
        (1 - 0.38 * behind) * (obstructed ? 0.22 : 1);
      voice.level.gain.setTargetAtTime(volume, now, 0.09);
      voice.filter.frequency.setTargetAtTime(cutoff, now, 0.1);
      voice.pan?.pan.setTargetAtTime(right * (0.35 + 0.29 * near), now, 0.085);
      return;
    }
    const near = Math.min(1, (19 - d) / 15);
    voice.level.gain.setTargetAtTime(voice.volume * near ** 1.45, now, 0.035);
    voice.filter.frequency.setTargetAtTime(720 + (voice.spoken ? 7200 : 1680) * near, now, 0.06);
    if (voice.pan)
      voice.pan.pan.setTargetAtTime(
        0.84 * right,
        now,
        0.04,
      );
  }
  function warm(line) {
    if (!line.sample || !ctx || muted) return;
    if (!spoken.has(line)) {
      if (spoken.size >= 8) spoken.delete(spoken.keys().next().value);
      const bytes = Uint8Array.from(atob(line.sample), c => c.charCodeAt(0));
      spoken.set(line, ctx.decodeAudioData(bytes.buffer).catch(() => null));
    }
    return spoken.get(line);
  }
  async function speak(line, dx, dz, yaw, owner = "whisper", done, obstructed = false) {
    hush();
    if (muted || !ctx || document.hidden) return done?.();
    const ticket = pending = { owner };
    const sample = await warm(line);
    if (pending !== ticket) return;
    pending = null;
    if (!play(sample, 0, 0, dx, dz, yaw, owner, true, done, obstructed)) done?.();
  }
  function murmur(index, number, dx, dz, yaw, owner = "camp", obstructed = false) {
    if ((voice?.owner === "whisper" || pending?.owner === "whisper") &&
        owner !== "whisper" && !(owner === "town" && index >= 6)) return false;
    const sample = owner === "camp" || owner === "pub" ||
      (owner === "whisper" && number < 0) ? camp : town;
    hush();
    return play(sample, index, Math.abs(number), dx, dz, yaw, owner, false, null, obstructed);
  }
  function play(sample, index, number, dx, dz, yaw, owner, english, done, obstructed) {
    if (
      !sample ||
      muted ||
      document.hidden ||
      ctx.state !== "running" ||
      Math.hypot(dx, dz) >= 19
    )
      return false;
    const src = ctx.createBufferSource(),
      level = gain(0, master),
      filter = ctx.createBiquadFilter(),
      pan = ctx.createStereoPanner?.();
    src.buffer = sample;
    src.playbackRate.value = english ? 1 : 0.92 + ((number * 7) % 11) * 0.017;
    filter.type = "lowpass";
    filter.Q.value = -3;
    if (owner === "whisper") {
      // Trim close-mic bass and add a single quiet, diffuse early reflection.
      // Both paths share the same distance and interruption fades.
      const lowCut = ctx.createBiquadFilter();
      lowCut.type = "highpass";
      lowCut.frequency.value = 155;
      lowCut.Q.value = -3;
      src.connect(lowCut);
      lowCut.connect(filter);
      const reflection = ctx.createDelay(0.05);
      reflection.delayTime.value = 0.031;
      filter.connect(reflection);
      reflection.connect(gain(0.105, level));
    } else src.connect(filter);
    if (pan) {
      filter.connect(pan);
      pan.connect(level);
    } else filter.connect(level);
    voice = {
      src,
      level,
      filter,
      pan,
      next: 0,
      owner,
      spoken: english,
      volume: english ? 0.97 : owner === "town" ? 0.43 : 0.57,
    };
    locateVoice(dx, dz, yaw, obstructed);
    src.onended = () => {
      if (voice?.src === src) {
        voice = null;
        done?.();
      }
      level.disconnect();
    };
    if (english) src.start();
    else src.start(0, index * 2, 1.98);
    return true;
  }
  function tone(f, end, dur, level = 0.12, delay = 0) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(),
      g = gain(0.0001, master),
      now = ctx.currentTime + delay;
    o.type = "triangle";
    o.frequency.setValueAtTime(f, now);
    o.frequency.exponentialRampToValueAtTime(end, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(level, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    o.start(now);
    o.stop(now + dur);
  }
  function brush(from, to, duration, level, rise = 0.012, delay = 0) {
    if (!ctx || muted) return;
    const g = gain(0.0001, master),
      src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      now = ctx.currentTime + delay;
    src.buffer = noise;
    filter.type = "bandpass";
    filter.Q.value = 0.7;
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.exponentialRampToValueAtTime(to, now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(level, now + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(g);
    src.start(now, Math.random() * 3);
    src.stop(now + duration);
  }
  function block(tier, wear) {
    if (!ctx || muted || document.hidden || ctx.state !== "running") return;
    const src = ctx.createBufferSource();
    src.buffer = knocks[tier] ??= shieldKnock(ctx, tier);
    // Alternate slightly above and below the base pitch. Large blows land lower.
    lastPitch = 1 + (lastPitch > 1 ? -1 : 1) * (0.013 + Math.random() * 0.029);
    src.playbackRate.value = lastPitch - 0.047 * (wear - 1);
    src.connect(gain(0.53 + 0.07 * (wear - 1), master));
    src.start(ctx.currentTime);
  }
  function stopCall() {
    if (!calling) return;
    const now = ctx.currentTime;
    calling.level.gain.setTargetAtTime(0, now, 0.028);
    calling.src.stop(now + 0.14);
    calling = null;
  }
  function distantTroll(dx, dz, yaw) {
    if (!troll || muted || calling || document.hidden || ctx.state !== "running")
      return false;
    const d = Math.max(1, Math.hypot(dx, dz)),
      level = gain(0.45 - 0.013 * Math.min(15, d), master),
      src = ctx.createBufferSource(),
      pan = ctx.createStereoPanner?.();
    src.buffer = troll;
    src.playbackRate.value = 0.91 + Math.random() * 0.12;
    if (pan) {
      pan.pan.value = 0.74 * (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / d;
      src.connect(pan);
      pan.connect(level);
    } else src.connect(level);
    calling = { level, src };
    src.onended = () => {
      if (calling?.src === src) calling = null;
      level.disconnect();
    };
    src.start(ctx.currentTime);
    return true;
  }
  // Split the two croaks so each bird calls from its own place on the circuit.
  function croak(index, distance, rate) {
    if (!raven || muted || distance >= 26) return;
    const src = ctx.createBufferSource();
    src.buffer = raven;
    src.playbackRate.value = rate;
    src.connect(gain(0.32 * (1 - distance / 26), master));
    src.start(ctx.currentTime, 0.21 + index, 0.78);
  }
  function mix(x, z, time) {
    if (!ctx || time < nextMix) return;
    nextMix = time + 0.14;
    let sea = 22,
      fire = 7;
    for (let [a, b] of coast) sea = Math.min(sea, Math.hypot(a - x, b - z));
    for (let [a, b] of hearths) fire = Math.min(fire, Math.hypot(a - x, b - z));
    let gust =
      (Math.sin(time * 0.71) + Math.cos(time * 0.32) * 0.64 + 1.64) / 3.28;
    const now = ctx.currentTime;
    waterfall.gain.setTargetAtTime(
      0.08 * Math.max(0, 1 - Math.hypot(x + 13.5, z + 74) / 32) ** 1.5,
      now,
      0.36,
    );
    shore.gain.setTargetAtTime(1.12 * (1 - sea / 22) ** 1.4, now, 0.44);
    wind.gain.setTargetAtTime(
      (0.04 + 0.08 * gust) * (0.4 + (0.6 * fire) / 7),
      now,
      0.35,
    );
    air.frequency.setTargetAtTime(320 + gust * 420, now, 0.34);
    if (fire < 7 && time >= nextPop) {
      nextPop = time + 0.12 + Math.random() * 0.46;
      brush(
        2300 + Math.random() * 2800,
        420,
        0.08 + Math.random() * 0.11,
        0.15 * (1 - fire / 7),
        0.002,
      );
      brush(320, 105, 0.4, 0.14 * (1 - fire / 7));
    }
  }
  return {
    unlock,
    hush,
    get speaker() {
      return voice?.owner ?? pending?.owner;
    },
    locateVoice,
    warm,
    speak,
    murmur,
    mix,
    block,
    distantTroll,
    stopCall,
    tone,
    brush,
    croak,
    answerDoor() {
      for (const delay of [0.26, 0.49]) {
        tone(246, 152, 0.14, 0.215, delay);
        tone(502, 421, 0.071, 0.063, delay);
        brush(1950, 410, 0.087, 0.33, 0.002, delay);
      }
    },
    shout(distance) {
      if (!shout || muted) return;
      const src = ctx.createBufferSource();
      src.buffer = shout;
      src.connect(gain(0.68 - 0.03 * Math.min(10, distance), master));
      src.start();
    },
    toggle() {
      muted = !muted;
      if (muted) hush();
      volume();
    },
    get muted() {
      return muted;
    },
    get ready() {
      return surf?.buffer.duration || 0;
    },
    get state() {
      return ctx?.state;
    },
    get seaLevel() {
      return shore?.gain.value;
    },
  };
}
