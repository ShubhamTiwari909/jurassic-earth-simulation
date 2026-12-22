import { powertrain, type MotorSound } from "./powertrain";
import { forecast, sheltered as indoors } from "./weather";
import { track, schedule } from "./transit";
import { activity } from "./eruption";
import { caldera, river } from "./geo";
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
  // Independent centered rain bed and moving rail source.
  const rain = ctx.createGain(),
    motor = ctx.createOscillator(),
    rail = ctx.createGain(),
    direction = ctx.createStereoPanner();
  rain.gain.value = rail.gain.value = 0;
  source.connect(rain).connect(ctx.destination);
  motor.type = "triangle";
  motor.connect(rail).connect(direction).connect(ctx.destination);
  motor.start();
  const boom = ctx.createBiquadFilter(),
    wind = ctx.createBiquadFilter(),
    rumble = ctx.createGain(),
    windLevel = ctx.createGain(),
    roll = ctx.createStereoPanner();
  const rev = powertrain(ctx);
  const engine = ctx.createOscillator(),
    engineLevel = ctx.createGain();
  engine.type = "triangle";
  engine.start();
  engineLevel.gain.value = windLevel.gain.value = rumble.gain.value = 0;
  engine.connect(engineLevel).connect(ctx.destination);
  boom.frequency.value = 95;
  wind.type = "bandpass";
  wind.Q.value = 0.7;
  source.connect(boom).connect(rumble).connect(roll).connect(ctx.destination);
  source.connect(wind).connect(windLevel).connect(ctx.destination);
  const roar = ctx.createBiquadFilter(),
    level = ctx.createGain(),
    ventPan = ctx.createStereoPanner(),
    bass = ctx.createOscillator(),
    bassLevel = ctx.createGain();
  level.gain.value = bassLevel.gain.value = 0;
  source.connect(roar).connect(level).connect(ventPan).connect(ctx.destination);
  bass.type = "triangle";
  bass.connect(bassLevel).connect(ventPan);
  bass.start();
  let next = 0,
    nextCall = 3;
  // Synthesized calls: runner, stegosaurus, long neck, raptor, hatchling,
  // pterosaur and hoofbeats. Each is [wave, start Hz, end Hz, seconds, notes].
  const calls = [
    ["sawtooth", 420, 610, 0.16, 3],
    ["sawtooth", 118, 74, 0.85, 1],
    ["sawtooth", 74, 46, 1.9, 1],
    ["square", 510, 250, 0.34, 2],
    ["triangle", 1250, 1680, 0.09, 3],
    ["sawtooth", 1420, 760, 0.42, 1],
    ["sine", 88, 40, 0.13, 2],
  ] as const;
  function call(kind: number, gain: number, side: number) {
    const [wave, from, to, length, notes] = calls[kind],
      throat = ctx.createBiquadFilter(),
      place = ctx.createStereoPanner();
    throat.type = "lowpass";
    throat.frequency.value = Math.max(260, from * 2.6);
    throat.Q.value = 3;
    place.pan.value = Math.max(-1, Math.min(1, side));
    throat.connect(place).connect(ctx.destination);
    for (let i = 0; i < notes; i++) {
      const o = ctx.createOscillator(),
        g = ctx.createGain(),
        at = ctx.currentTime + i * length * 1.25,
        bend = 0.92 + Math.random() * 0.16;
      o.type = wave;
      o.frequency.setValueAtTime(from * bend, at);
      o.frequency.exponentialRampToValueAtTime(to * bend, at + length);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(gain, at + length * 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, at + length);
      o.connect(g).connect(throat);
      o.start(at);
      o.stop(at + length + 0.02);
      if (i === notes - 1)
        o.onended = () => {
          throat.disconnect();
          place.disconnect();
        };
    }
  }
  const update = (
    id: Id,
    x: number,
    z: number,
    yaw: number,
    on: boolean,
    weather: ReturnType<typeof forecast>,
    t: number,
    speed?: number,
    localTime = t,
    voices: () => { x: number; z: number; kind: number }[] = () => [],
    vehicle?: MotorSound,
  ) => {
    const now = ctx.currentTime,
      earth = id === "earth",
      offset = earth ? river(z) - x : -100 - z;
    const sheltered = !earth && indoors(x, z);
    const { rain: shower, thunder, gust } = weather;
    const outside = on ? (sheltered ? 0.23 : 1) : 0;
    roll.pan.setTargetAtTime(Math.sin(yaw + weather.pan * Math.PI), now, 0.12);
    rumble.gain.setTargetAtTime(outside * thunder * 2.1, now, 0.08);
    wind.frequency.setTargetAtTime(290 + gust * 390, now, 0.4);
    windLevel.gain.setTargetAtTime(outside * gust * 0.48, now, 0.21);
    rev(on ? vehicle : undefined);
    engine.frequency.setTargetAtTime(
      47 + Math.abs(speed ?? 0) * 3.8,
      now,
      0.12,
    );
    engineLevel.gain.setTargetAtTime(
      on && speed !== undefined ? 0.041 : 0,
      now,
      0.07,
    );
    rain.gain.setTargetAtTime(
      on ? shower * (sheltered ? 0.12 : 0.44) : 0,
      now,
      0.2,
    );
    const dx = caldera.x - x,
      dz = caldera.z - z,
      range = Math.hypot(dx, dz, 12);
    if (earth && on && range < 3500) {
      const e = activity(t - range / 343),
        attenuation = (1 - range / 3500) ** 2;
      const shock = e.blast,
        rumbling =
          e.warning * 0.36 + e.power * (0.86 + 0.14 * Math.sin(t * 13));
      ventPan.pan.setTargetAtTime(
        (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / range,
        now,
        0.08,
      );
      roar.frequency.setTargetAtTime(
        105 + shock * 990 + e.power * 310,
        now,
        0.035,
      );
      level.gain.setTargetAtTime(
        attenuation * (1.8 * rumbling + 2.2 * shock + 0.22 * e.surge),
        now,
        0.035,
      );
      bass.frequency.setTargetAtTime(
        45 + shock * 63 + 6 * Math.sin(t * 5),
        now,
        0.05,
      );
      bassLevel.gain.setTargetAtTime(
        attenuation * (0.11 * rumbling + 0.17 * shock),
        now,
        0.04,
      );
    } else {
      level.gain.setTargetAtTime(0, now, 0.03);
      bassLevel.gain.setTargetAtTime(0, now, 0.03);
    }
    let volume = 0;
    if (!earth && on) {
      const trip = schedule(localTime),
        pos = track(trip.d),
        dx = pos.x - x,
        dz = pos.y - z;
      const distance = Math.hypot(dx, dz, 9);
      direction.pan.setTargetAtTime(
        (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / distance,
        now,
        0.08,
      );
      volume = (sheltered ? 0.012 : 0.055) * Math.exp(-distance / 42);
      motor.frequency.setTargetAtTime(
        52 +
          Math.min(1, Math.abs(schedule(localTime + 0.1).d - trip.d) / 1.5) *
            38,
        now,
        0.12,
      );
    }
    rail.gain.setTargetAtTime(volume, now, 0.1);
    filter.frequency.value = earth ? 2700 : sheltered ? 260 : 450;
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
    if (earth && on && now > nextCall) {
      const near = voices(),
        v = near[Math.floor(Math.random() * near.length)];
      if (v) {
        const dx = v.x - x,
          dz = v.z - z,
          d = Math.hypot(dx, dz, 4);
        call(
          v.kind,
          0.34 / (1 + d * 0.055),
          (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d,
        );
      }
      // A running herd calls almost continuously.
      nextCall =
        now +
        (near.some((q) => q.kind === 6)
          ? 0.16 + Math.random() * 0.2
          : 2.5 + Math.random() * 5);
    }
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
  return {
    update,
    suspend: () => ctx.suspend(),
    resume: () => ctx.resume(),
    dispose: () => ctx.close(),
  };
}
