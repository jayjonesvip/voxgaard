// Times arriving from requestAnimationFrame are in milliseconds. Gameplay
// always advances in seconds, independently of the presentation setting.
export const MAX_RENDER_FPS = 60;
export const STEP_SECONDS = 1 / 60;
const stepMs = STEP_SECONDS * 1000;
const maxSteps = 6;
const interruptionMs = 250;
const tolerance = 0.5; // Allow rounded timestamps without borrowing a whole refresh.

export function createPacer(fps = MAX_RENDER_FPS) {
  if (!Number.isFinite(fps) || fps <= 0)
    throw new RangeError("Invalid render rate");
  const period = 1000 / fps;
  let previous = null,
    debt = 0,
    slack = tolerance,
    nextDraw = null;
  function reset(now) {
    previous = now;
    debt = 0;
    slack = tolerance;
    nextDraw = now + period;
  }
  function advance(now) {
    if (previous === null) {
      reset(now);
      return 0;
    }
    if (now <= previous) return 0;
    const delta = now - previous;
    previous = now;
    if (delta >= interruptionMs) {
      reset(now);
      return 0;
    }
    debt += delta;
    // Two individually rounded timestamps can differ by another millisecond.
    // At near-60 Hz allow that jitter for the first step only, so a second
    // step on a slow refresh doesn't cause an empty callback just afterwards.
    slack = Math.abs(delta - stepMs) <= 1 ? tolerance + 1 : tolerance;
    const due =
      debt + slack >= stepMs
        ? Math.max(1, Math.floor((debt + tolerance) / stepMs))
        : 0;
    debt -= due * stepMs;
    // Drop whole overdue steps after a stall. Do not grow a catch-up queue.
    return Math.min(due, maxSteps);
  }
  function present(now) {
    if (nextDraw === null) nextDraw = now;
    if (now + (period === stepMs ? slack : tolerance) < nextDraw) return false;
    // Advance from the ideal deadline, not from a late callback. Missed
    // presentations expire, so even a 30 Hz screen draws only once per callback.
    nextDraw +=
      Math.max(1, 1 + Math.floor((now + tolerance - nextDraw) / period)) *
      period;
    return true;
  }
  return { advance, present, reset };
}

// Opt-in development instrumentation. No DOM overlay, history or frame logging.
export function diagnostics() {
  let since, latest, previous, draws, ticks, skips, total, worst, intervals;
  function reset(now) {
    since = latest = now;
    previous = null;
    draws = ticks = skips = total = worst = intervals = 0;
  }
  reset(performance.now());
  function record(now, steps, drawn) {
    latest = now;
    ticks += steps;
    if (!drawn) {
      skips++;
      return;
    }
    if (previous !== null) {
      const ms = now - previous;
      total += ms;
      worst = Math.max(worst, ms);
      intervals++;
    }
    previous = now;
    draws++;
  }
  function read(now = latest) {
    const seconds = Math.max(0, now - since) / 1000;
    return {
      seconds,
      draws,
      updates: ticks,
      skipped: skips,
      fps: seconds ? draws / seconds : 0,
      ups: seconds ? ticks / seconds : 0,
      meanFrameMs: intervals ? total / intervals : 0,
      maxFrameMs: worst,
    };
  }
  return { reset, record, read };
}
