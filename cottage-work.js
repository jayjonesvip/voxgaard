import { homeX as X, homeZ as Z, projects, statusOf } from "./homestead";

// Positions, sight lines and the work surface are relative to the cottage.
// One camera move and five blows per build, independent of render rate.
const shots = [
  [-2.05, 3.61, -10.24, 0, 2.29, -3.25],
  [-0.57, 1.57, 0.28, 1.8, 0.72, 1.56],
  [0.21, 1.54, -1.01, 0, 1.12, 2.13],
  [-4.68, 2.74, -4.16, -4.19, 0.2, -0.44],
  [3.62, 1.76, -0.65, 6.03, 0.57, 1.09],
  [0, 1.54, -1.71, 0, 1.71, 2.58],
  [-6.2, 2.42, -7.35, -2.92, 0.49, -5.03],
  [-3.25, 3.7, -9.64, 0, 2.29, -2.64],
  [-0.7, 1.43, -0.22, 2, 1.12, -1.52],
  [0.36, 1.86, -1.21, -1.73, 0.67, 0.84],
  [0.04, 1.8, -2.74, 0, 0.74, 0.42],
  [0.85, 1.55, -7.25, 0, 1.71, -3.53],
  [-2.3, 1.26, -8.86, 0, 0.62, -3.36],
  [-2.93, 2, -5.73, -4.41, 0.61, -1.28],
  [-0.65, 3.52, -9.22, 0, 3.05, -3.76],
  [-2.9, 2.15, -10.85, 0, 1.79, -3.94],
];

export function cottageWork({ camera, view, showCottage, audio, fx }) {
  const panel = document.getElementById("forging"),
    hud = document.getElementById("hud");
  const fill = panel.querySelector("i"),
    message = panel.querySelector("b"),
    count = panel.querySelector("span"),
    line = panel.querySelector("small");
  const impact = camera.position.clone();
  let work = null;
  function reset() {
    if (!work) return;
    showCottage(work.home);
    work = null;
    hud.classList.remove("atSmith");
    panel.classList.remove("milestone");
    panel.hidden = true;
    view.visible = true;
  }
  function begin(home, job) {
    const next = statusOf(home.built),
      before = statusOf(home.built & ~(1 << job));
    work = {
      home,
      job,
      next,
      milestone: next.rank > before.rank,
      seconds: 0,
      hits: 0,
      raise: showCottage.begin(home, job),
    };
    view.visible = false;
    hud.classList.add("atSmith");
    panel.hidden = false;
    line.textContent = "Rope’s End  ◆  Restoring";
    count.textContent = "0%";
    message.textContent = projects[job][0];
    fill.style.transform = "scaleX(0)";
    tick(0);
  }
  function tick(dt) {
    const { job, next, milestone, raise } = work;
    const time = (work.seconds += dt);
    const [x, y, z, tx, ty, tz] = shots[job];
    const drift = Math.sin((Math.min(time / 3.66, 1) * Math.PI) / 2);
    camera.position.set(
      X + x + 0.26 * (drift - 0.5),
      y + 0.12 * (1 - drift),
      Z + z + 0.24 * drift,
    );
    camera.lookAt(X + tx, ty, Z + tz);
    camera.updateMatrixWorld();
    const beat = (time - 0.38) / 0.52;
    const n = Math.min(5, Math.max(0, Math.floor(beat) + 1));
    if (n !== work.hits) {
      work.hits = n;
      const stone = job === 2 || job === 12;
      const soft = job === 3 || job === 10 || job === 14;
      const across = (n - 3) * 0.5;
      let px = tx,
        py = ty,
        pz = tz;
      if ([0, 7, 12, 14, 15].includes(job)) {
        px = across * 2.13;
        py =
          job === 12
            ? 0.33
            : job === 15
              ? 0.37 + n * 0.46
              : 2.63 + 0.79 * (1 - Math.abs(across));
        pz = job === 15 ? -4.68 : job === 12 ? -3.38 : -3.76;
      } else if (job === 2) py = n * 0.36;
      else if (job === 3 || job === 13) pz = -across * 1.8;
      else if (job === 6) px += across * 2.6;
      else if (job === 10) pz -= across * 1.53;
      else if (job === 5 || job === 11)
        px += Math.sign(across || 1) * (job === 5 ? 1.55 : 1.02);
      impact.set(X + px, py, Z + pz);
      fx.burst(impact, "dust", soft ? 5 : 10);
      if (!soft) fx.burst(impact, stone ? "spark" : "wood", stone ? 5 : 9);
      audio.brush(
        soft ? 1600 : 2620,
        soft ? 320 : 180,
        soft ? 0.28 : 0.115,
        soft ? 0.068 : 0.15,
      );
      if (!soft)
        audio.tone(stone ? 430 : 172 + 6 * n, stone ? 159 : 58, 0.158, 0.075);
      fill.style.transform = "scaleX(" + n / 5 + ")";
      count.textContent = n * 20 + "%";
      if (n === 5) {
        line.textContent = "Rope’s End  ◆  " + next.percent + "% restored";
        message.textContent = milestone
          ? next.title
          : "Finished · " + projects[job][0];
        count.textContent = "✓";
        panel.classList.toggle("milestone", milestone);
        if (milestone) {
          impact.set(X + tx, ty, Z + tz);
          fx.burst(impact, "spark", 24);
          audio.tone(660, 870, 0.35, 0.055, 0.12);
        }
        audio.tone(470, 640, 0.34, 0.064, 0.04);
      }
    }
    if (n < 5) raise(n, n ? Math.max(0, 1 - (beat - n + 1) * 3.6) ** 2 : 0);
    else if (!work.finished) {
      raise(5, 0);
      work.finished = true;
    }
    if (time < (milestone ? 4.16 : 3.62)) return false;
    reset();
    return true;
  }
  return {
    get active() {
      return !!work;
    },
    begin,
    tick,
    reset,
  };
}
