import { river } from "./geo";
import type { Id } from "./types";
export function ambience() {
  const ctx = new AudioContext(),
    master = ctx.createGain(),
    pan = ctx.createStereoPanner(),
    filter = ctx.createBiquadFilter();
  master.gain.value = 0;
  filter.connect(pan).connect(master).connect(ctx.destination);
  const source = ctx.createBufferSource(),
    buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
  let v = 0;
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = v = 0.96 * v + 0.04 * (Math.random() * 2 - 1);
  source.buffer = buffer;
  source.loop = true;
  source.connect(filter);
  source.start();
  let next = 0;
  const update = (id: Id, x: number, z: number, yaw: number, on: boolean) => {
    const now = ctx.currentTime,
      earth = id === "earth",
      offset = earth ? river(z) - x : -100 - z;
    filter.frequency.value = earth ? 2700 : 450;
    master.gain.setTargetAtTime(
      on ? 0.16 + 0.5 / (1 + Math.abs(offset) * 0.14) : 0,
      now,
      0.15,
    );
    pan.pan.setTargetAtTime(
      Math.tanh(offset / 12) * (earth ? Math.cos(yaw) : -Math.sin(yaw)) * 0.75,
      now,
      0.12,
    );
    if (on && now > next) {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.value = earth ? 1450 + Math.random() * 900 : 145;
      o.frequency.exponentialRampToValueAtTime(earth ? 3300 : 82, now + 0.36);
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.044, now + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
      o.connect(g).connect(pan);
      o.start();
      o.stop(now + 0.55);
      next = now + 2 + Math.random() * 6;
    }
  };
  return { update, dispose: () => ctx.close() };
}
