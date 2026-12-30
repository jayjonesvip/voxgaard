// A short impulse excites the planks, centre boss and (on the final shield)
// iron band. Bake once per tier. Playback transposition varies the strikes.
export function shieldKnock(ctx, tier) {
  const rate = 24000;
  const buffer = ctx.createBuffer(1, rate * 0.56, rate);
  const data = buffer.getChannelData(0);
  const pitch = [0, 172, 144, 138][tier];
  const mass = [0, 0.33, 0.45, 0.46][tier];
  let seed = 4109 + tier, splinter = 0, body = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate, phase = 2 * Math.PI * t;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = (seed / 2147483648) - 1;
    splinter += 0.56 * (noise - splinter);
    body += 0.115 * (splinter - body);
    const hit = 0.64 * splinter * Math.exp(-133 * t) +
      (2.1 * body + 0.14 * Math.sin(phase * 724)) * Math.exp(-48 * t);
    // The plank flexes and the fittings shudder after the first crack.
    const flex = (tier === 1 ? 0.27 : 0.41) * Math.sin(phase *
      (tier === 1 ? 102 : 86) + 2.3 * (1 - Math.exp(-71 * t))) * Math.exp(-17.5 * t);
    const rattle = (body * 1.6 + splinter * 0.41) *
      (0.32 * Math.exp(-Math.abs(t - 0.039) * 146) +
       0.22 * Math.exp(-Math.abs(t - 0.081) * 114));
    const oak = mass * Math.sin(phase * pitch + 1 - Math.exp(-95 * t)) * Math.exp(-24 * t) +
      0.24 * Math.sin(phase * pitch * 1.74) * Math.exp(-37 * t) +
      0.17 * Math.sin(phase * pitch * 2.83) * Math.exp(-43 * t);
    const boss = 0.068 * Math.sin(phase * 917) * Math.exp(-34 * t);
    const rim = tier === 3 ? (0.07 * Math.sin(phase * 1173) +
      0.037 * Math.sin(phase * 1813) + 0.028 * Math.sin(phase * 2580)) * Math.exp(-12.4 * t) : 0;
    data[i] = Math.tanh((hit + oak + boss + rim + flex + rattle) * 1.36) * Math.min(1, i / 9);
  }
  return buffer;
}
