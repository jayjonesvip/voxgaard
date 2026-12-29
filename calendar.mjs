// Calendar time advances independently of cooldowns, AI and movement, which
// still use elapsed simulation seconds. A new game begins at 08:00.
export const daySeconds = 300;
export const hourSeconds = daySeconds / 24;
const startHour = 8;

// Existing saves used ten seconds per hour. Preserve their day and time
// without rewriting any saved deadlines. The offset stays fixed after load.
export const savedOffset = (save) =>
  save.clockOffset ?? save.elapsedDay * (hourSeconds / 10 - 1);
export let clockOffset = 0;
export function restoreCalendar(save) {
  clockOffset = savedOffset(save);
}

export const hoursAt = (elapsed, offset = clockOffset) =>
  startHour + (elapsed + offset) / hourSeconds;
export const hourAt = (elapsed) => hoursAt(elapsed) % 24;
export const dayAt = (elapsed, offset = clockOffset) =>
  Math.floor(hoursAt(elapsed, offset) / 24);
export const dawnCount = (elapsed) => Math.floor((hoursAt(elapsed) - 6) / 24);
export const nextDawn = (elapsed) =>
  (dawnCount(elapsed) + 1) * daySeconds - (startHour - 6) * hourSeconds - clockOffset;

