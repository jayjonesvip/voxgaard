import * as T from "three";

// Brow lift and slope, eye opening, mouth width, mouth opening, smile, teeth.
// Units match the Blockbench figures. Positive slopes pinch the brow inward.
const poses = {
  mourning: [0.06, -0.33, 0.69, 1.17, 0.2, -0.29, 0],
  calm: [0, 0.03, 1, 1.4, 0.27, 0, 0],
  welcome: [0.18, -0.08, 0.92, 1.38, 0.32, 0.33, 0],
  laugh: [0.12, -0.14, 0.46, 1.56, 0.73, 0.36, 0.22],
  chat: [0.14, -0.05, 0.99, 1.18, 0.49, 0.12, 0],
  afraid: [0.26, -0.36, 1.24, 0.68, 0.86, -0.06, 0],
  appraise: [0.04, 0.13, 0.84, 1.3, 0.24, -0.07, 0],
  wary: [0.02, 0.21, 0.84, 1.26, 0.25, -0.18, 0],
  angry: [-0.09, 0.47, 0.78, 1.36, 0.31, -0.31, 0],
  hunt: [-0.07, 0.33, 0.84, 1.57, 0.39, -0.18, 0],
  snarl: [-0.08, 0.48, 0.81, 1.86, 0.62, -0.19, 0.39],
  yell: [0.02, 0.45, 1.12, 1.62, 1.18, 0.01, 0.28],
  hurt: [-0.22, -0.25, 0.02, 1.44, 0.53, -0.21, 0.27],
  sleep: [-0.05, -0.07, 0, 0.94, 0.34, 0.02, 0],
};
const cube = new T.Object3D();
const { sin, sign, max, min, abs } = Math;

// A face uses existing instances in the body batch. Only near and changing
// features need a matrix upload. No per-character lights or texture swaps.
export function expression(body, blocks, seed = 0) {
  const features = [],
    brows = [];
  blocks.forEach((b, i) => {
    if (!b.feature) return;
    features.push({ b, i });
    if (b.feature === "brow") brows.push(i);
  });
  const phase = abs(sin(seed * 43.16 + 3.1)),
    period = 3.24 + phase * 2.25;
  let previous = "",
    lastBlink = -1,
    lastGaze = -99,
    lastMouth = -1;
  function show(name, time, d = 0, held = false, speaking = false) {
    if (d > 16) return;
    const [lift, slope, opening, width, height, smile, teeth] = poses[name];
    const t = time + phase * 17,
      beat = t % period;
    const blink =
      !held && d < 8 && opening > 0.1 && name !== "yell" && beat < 0.15;
    const shut = blink || opening < 0.1;
    const glancing = d < 8 && (name === "calm" || name === "wary");
    const gaze =
      name === "appraise"
        ? -0.24
        : glancing
          ? t % 5.8 < 0.85
            ? 0.22
            : t % 5.8 < 1.53
              ? -0.19
              : 0
          : 0;
    const voice =
      (speaking || name === "chat" || name === "laugh" || name === "yell") &&
      d < 10
        ? Math.round(sin(t * 16) * 2) * 0.08
        : 0;
    if (
      previous === name &&
      lastBlink === blink &&
      lastGaze === gaze &&
      lastMouth === voice
    )
      return;
    previous = name;
    lastBlink = blink;
    lastGaze = gaze;
    lastMouth = voice;
    const gap = height + voice;
    for (const { b, i } of features) {
      let [x, y, z, w, h, depth, , angle = 0] = b;
      const s = sign(x);
      switch (b.feature) {
        case "brow":
          x *= 1 - max(slope, 0) * 0.29;
          y += lift + (name === "wary" && s > 0 ? 0.18 : 0);
          if (name === "appraise" && s > 0) y += 0.58;
          angle = s * slope;
          w *= 1 + max(slope, 0) * 0.35;
          h *= 1 + max(slope, 0) * 0.67;
          z += 0.12;
          break;
        case "white":
          if (shut) z -= 1;
          else h *= opening;
          break;
        case "iris":
          x += gaze;
          if (shut) {
            x = 1.73 * s;
            w = 1.52;
            h = 0.155;
            angle = name === "hurt" ? s * 0.21 : -s * 0.07;
          } else h *= opening;
          break;
        case "light":
          if (shut) z -= 1;
          else {
            x += gaze;
            y += 0.21 * (opening - 1);
          }
          break;
        case "mouth":
          w = width;
          h = gap;
          y -= (gap - 0.3) * 0.32;
          break;
        case "corner":
          x = s * (width * 0.5 + 0.08);
          y += smile * 0.51 - (gap - 0.3) * 0.14;
          w = 0.39 + abs(smile) * 0.44;
          h = 0.24 + gap * 0.16;
          angle = s * Math.atan(smile / 0.38);
          break;
        case "teeth":
          if (teeth) {
            y += gap * 0.18 + 0.07 - teeth * 0.5;
            w = width * 0.86;
            h = teeth;
            z += 0.23;
          } else z -= 1;
          break;
      }
      cube.position.set(x, y, z);
      cube.scale.set(w, h, depth);
      cube.rotation.set(0, 0, angle);
      cube.updateMatrix();
      body.setMatrixAt(i, cube.matrix);
    }
    body.instanceMatrix.needsUpdate = true;
  }
  return {
    show,
    // The portrait restores the corresponding instance matrices after drawing.
    savePose() {
      const cached = [previous, lastBlink, lastGaze, lastMouth];
      return () => {
        [previous, lastBlink, lastGaze, lastMouth] = cached;
      };
    },
    brows,
    get mood() {
      return previous;
    },
  };
}

export function mood(a, chat, trust) {
  if (a.friend) {
    if (a.drop > 0.1) return "hurt";
    if (a.fright || a.alarm) return "afraid";
    if (a.furrowed) return "angry";
    if (chat) return trust <= 25 ? "wary" : trust >= 50 ? "welcome" : "chat";
    if (a.vocalMood) return a.vocalMood;
    return a.atHearth ? "welcome" : "calm";
  }
  if (a.life <= 0) return "sleep";
  if (a.hit > 0.14) return "hurt";
  if (a.wind) return a.wind > 0.33 ? "snarl" : "yell";
  if (a.recovery > 0.29) return "yell";
  if (a.awake || a.siege) return "hunt";
  switch (a.duty) {
    case "nap":
      return "sleep";
    case "laugh":
    case "toast":
      return "laugh";
    case "talk":
    case "story":
      return "chat";
    case "menace":
    case "demand":
    case "shove":
      return "snarl";
    case "remember":
      return "afraid";
    default:
      return "wary";
  }
}
