import type { motion } from "./driving";
import { instruments } from "./cockpit";
type Motor = Pick<
  ReturnType<typeof motion>,
  "speed" | "load" | "boosting" | "skid"
>;
export type MotorSound = { model: number; v: Motor };

// Fundamental firing rate for each four-stroke engine, in Hz.
export function revs({ model, v }: MotorSound) {
  const { rpm, gear } = instruments(v.speed, model === 2 || model === 3);
  const cylinders = [8, 6, 4, 2, 6, 8, 12, 4, 8][model];
  const idle = [840, 720, 1450, 980, 590, 690, 950, 760, 720][model],
    redline = [7800, 6200, 13900, 7700, 2600, 6100, 8400, 5800, 6600][model];
  const fraction = Math.min(
    1,
    Math.max(0, rpm / 100 - 0.12) +
      0.12 * v.load +
      0.12 * v.skid +
      (v.boosting ? 0.08 : 0),
  );
  const hz = ((idle + (redline - idle) * fraction) * cylinders) / 120;
  return { hz, gear };
}

// Lazily share one audio graph across vehicle swaps in the current world.
export function powertrain(
  ctx: BaseAudioContext,
  out: AudioNode = ctx.destination,
) {
  let update: ReturnType<typeof voices> | undefined;
  return (motor?: MotorSound) => {
    if (motor) update ??= voices(ctx, out);
    update?.(motor);
  };
}
function voices(ctx: BaseAudioContext, out: AudioNode) {
  const now = () => ctx.currentTime;
  const noise = ctx.createBufferSource(),
    buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = buf.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
  noise.buffer = buf;
  noise.loop = true;
  noise.start();
  function channel(source: AudioNode, type: BiquadFilterType, q: number) {
    const filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    filter.type = type;
    filter.Q.value = q;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(out);
    return (freq: number, amp: number, lag = 0.05) => {
      filter.frequency.setTargetAtTime(freq, now(), lag);
      gain.gain.setTargetAtTime(amp, now(), lag);
    };
  }
  function exhaust(harmonics: number[]) {
    const o = ctx.createOscillator();
    o.setPeriodicWave(
      ctx.createPeriodicWave(
        new Float32Array(harmonics.length),
        new Float32Array(harmonics),
      ),
    );
    o.start();
    const shape = channel(o, "lowpass", 0.7);
    return (hz: number, cut: number, gain: number) => {
      o.frequency.setTargetAtTime(hz, now(), 0.047);
      shape(cut, gain);
    };
  }
  const firing = exhaust([
    0, 1, 0.62, 0.36, 0.46, 0.18, 0.22, 0.17, 0.07, 0.13, 0.04, 0.09,
  ]);
  const rumble = exhaust([0, 0.68, 0.13, 1, 0.24, 0.19, 0.05, 0.13]);
  const intake = channel(noise, "bandpass", 0.85),
    rubber = channel(noise, "bandpass", 16),
    jet = channel(noise, "bandpass", 1.25),
    valve = channel(noise, "highpass", 0.65);
  const whistle = exhaust([0, 1, 0.2, 0.08]);
  let lastBoost = false,
    lastGear = "",
    lastModel = -1,
    shiftUntil = 0;
  return (state?: MotorSound) => {
    const { hz, gear } = state ? revs(state) : { hz: 50, gear: "" };
    const v = state?.v,
      model = state?.model ?? -1,
      bike = model === 2 || model === 3;
    const boost = !!v?.boosting,
      load = v?.load ?? 0,
      slide = v?.skid ?? 0;
    const changed = model !== lastModel;
    if (!changed && lastGear !== gear) shiftUntil = now() + 0.095;
    const gain = v ? (now() < shiftUntil ? 0.42 : 1) : 0;
    const speed = Math.abs(v?.speed ?? 0);
    firing(hz, 480 + hz * 2 + load * 1400, gain * (0.039 + load * 0.042));
    rumble(
      hz * (model === 0 ? 0.251 : 0.497),
      260 + load * 400,
      gain * (bike ? 0.031 : 0.057),
    );
    intake(240 + hz * 2, (load * 0.079 + speed * 0.0006) * gain);
    rubber(930 + speed * 9 + Math.sin(now() * 27) * 61, 0.36 * slide, 0.031);
    jet(1050 + speed * 27, boost ? 0.214 : 0, 0.052);
    whistle(550 + speed * 19, 3200, boost ? 0.021 : 0);
    if (!changed && boost !== lastBoost) {
      valve(boost ? 1250 : 2350, boost ? 0.13 : 0.09, 0.009);
    } else valve(2200, 0, 0.089);
    lastModel = model;
    lastGear = gear;
    lastBoost = boost;
  };
}
