// All times use simulation seconds. Pausing freezes the hit and the health trail.
export function damageFeedback(audio) {
  const el = (id) => document.getElementById(id);
  const flash = el("flash"),
    bruise = el("bruise"),
    cut = el("cleave"),
    sweep = el("sweep"),
    lost = el("lost"),
    loss = el("loss");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const trim = (x) => Math.min(1, Math.max(0, x));
  let age = Infinity,
    side = 1,
    power = 1;
  function reset() {
    age = Infinity;
    el("lostAmount").textContent = "";
    flash.classList.remove("struck");
    loss.style.opacity = 0;
  }
  function tick(dt) {
    if (age === Infinity) return 0;
    age += dt;
    if (age > 0.98) {
      reset();
      return 0;
    }
    const quiet = reduced.matches;
    const fading = trim(1 - age / 0.62);
    bruise.style.opacity = (quiet ? 0.48 : 0.96) * fading ** 1.35;
    cut.style.opacity = trim((0.36 - age) / 0.24) * (quiet ? 0.5 : 1);
    sweep.setAttribute("width", 800 * trim(0.34 + age * 9));
    lost.style.opacity = trim((0.95 - age) / 0.32);
    const scale = quiet ? 1 : 1 + 0.15 * trim(1 - age / 0.2);
    lost.style.transform =
      "translate(-50%," +
      (quiet ? -50 : -22 - 54 * age) +
      "%) scale(" +
      scale +
      ")";
    loss.style.opacity = trim((0.65 - age) / 0.36);
    // One sharp displacement and a smaller rebound, with no aim drift.
    return quiet || age > 0.38
      ? 0
      : power * Math.exp(-age * 11) * Math.sin(age * 25);
  }
  function hit(before, after, maxHP, fromRight, hand) {
    side = Math.abs(fromRight) < 0.18 ? hand : Math.sign(fromRight);
    power = 0.87 + 0.54 * trim(((before - after) / maxHP) * 3);
    age = 0;
    flash.style.setProperty("--edge", side > 0 ? "100%" : "0%");
    flash.style.setProperty("--side", -side);
    flash.classList.add("struck");
    el("lostAmount").textContent = "−" + (before - after);
    loss.style.transform = "scaleX(" + before / maxHP + ")";
    tick(0);
    // A short axe crack, a low impact, then the resonant tail.
    audio.brush(3100, 380, 0.108, 0.41, 0.003);
    audio.tone(157, 46, 0.165, 0.28);
    audio.tone(87, 30, 0.32, 0.23);
    audio.brush(480, 86, 0.315, 0.39, 0.021);
    if (!quietHaptics() && navigator.vibrate) navigator.vibrate([45, 28, 21]);
  }
  function quietHaptics() {
    return (
      reduced.matches || audio.muted || !navigator.userActivation?.hasBeenActive
    );
  }
  return {
    hit,
    tick,
    reset,
    get side() {
      return side;
    },
  };
}
