import { powertrain } from "./powertrain";

// Decides which sounds may start. A crowd that shouts at once would otherwise
// add up far beyond full volume, and a phone cannot mix that many voices.
export const most = { all: 40, crowd: 12 };
// Shortest time between two sounds of one kind, in seconds.
const gaps: Record<string, number> = { notice: 0.14, plunge: 0.25 };
export function doorman() {
  const last = new Map<string, number>();
  return (event: string, now: number, busy: number, crowd = false) => {
    if (busy >= (crowd ? most.crowd : most.all)) return false;
    const was = last.get(event) ?? -Infinity;
    if (now >= was && now - was < (gaps[event] ?? 0.03)) return false;
    last.set(event, now);
    return true;
  };
}
// Procedural effects share one noise buffer. Transient nodes expire on their own.
export function survivalAudio() {
  const ctx = new AudioContext(),
    mix = ctx.createGain();
  mix.gain.value = 0.38;
  // Holds loud moments below full volume instead of letting them distort.
  const limit = ctx.createDynamicsCompressor(),
    trim = ctx.createGain();
  limit.threshold.value = -9;
  limit.knee.value = 6;
  limit.ratio.value = 16;
  limit.attack.value = 0.002;
  limit.release.value = 0.18;
  trim.gain.value = 0.7;
  mix.connect(limit).connect(trim).connect(ctx.destination);
  // Phones stop the output for calls and lock screens. Ask for it again as
  // soon as the game is played on.
  let wanted = true;
  const wake = () => {
    if (wanted && ctx.state !== "running" && ctx.state !== "closed")
      void ctx.resume().catch(() => {});
  };
  ctx.addEventListener("statechange", wake);
  for (const type of ["pointerup", "keydown"] as const)
    window.addEventListener(type, wake);
  const allowed = doorman();
  let busy = 0;
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function sound(
    from: number,
    to: number,
    seconds: number,
    level: number,
    rough = false,
    pan = 0,
    // Sounds from behind or behind walls lose their edge.
    muffled = false,
  ) {
    const t = ctx.currentTime,
      volume = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    const chain: AudioNode[] = [volume, stereo];
    if (muffled) {
      const veil = ctx.createBiquadFilter();
      chain.push(veil);
      veil.type = "lowpass";
      veil.frequency.value = 520;
      volume.connect(veil).connect(stereo).connect(mix);
    } else volume.connect(stereo).connect(mix);
    volume.gain.setValueAtTime(0.0001, t);
    volume.gain.exponentialRampToValueAtTime(level, t + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    const source = rough ? ctx.createBufferSource() : ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    if (source instanceof AudioBufferSourceNode) {
      source.buffer = noise;
      source.loop = true;
      filter.type = "lowpass";
      source.connect(filter).connect(volume);
    } else {
      source.type = "triangle";
      source.connect(volume);
    }
    const f =
      source instanceof OscillatorNode ? source.frequency : filter.frequency;
    f.setValueAtTime(from, t);
    f.exponentialRampToValueAtTime(to, t + seconds);
    chain.push(source, filter);
    busy++;
    // Finished sounds leave the mixer at once.
    source.onended = () => {
      busy--;
      for (const node of chain) node.disconnect();
    };
    source.start(t);
    source.stop(t + seconds);
  }
  let next = 0,
    lastThunder = -1;
  // A steady engine or rumble whose pitch and level follow the player.
  let hiss: { body: BiquadFilterNode; level: GainNode } | undefined;
  let drone: { voice: OscillatorNode; level: GainNode } | undefined;
  return {
    rev: powertrain(ctx, limit),
    hum(hz: number, level: number) {
      if (!drone) {
        const voice = ctx.createOscillator(),
          body = ctx.createBiquadFilter(),
          gain = ctx.createGain();
        voice.type = "sawtooth";
        body.type = "lowpass";
        body.frequency.value = 420;
        gain.gain.value = 0;
        voice.connect(body).connect(gain).connect(mix);
        voice.start();
        drone = { voice, level: gain };
      }
      drone.voice.frequency.setTargetAtTime(hz, ctx.currentTime, 0.06);
      drone.level.gain.setTargetAtTime(level, ctx.currentTime, 0.1);
    },
    // Steady rain and wind. Nothing is made before the first drop.
    shower(rain: number, wind: number) {
      if (!hiss) {
        if (!rain && !wind) return;
        const source = ctx.createBufferSource(),
          body = ctx.createBiquadFilter(),
          gain = ctx.createGain();
        source.buffer = noise;
        source.loop = true;
        body.type = "lowpass";
        gain.gain.value = 0;
        source.connect(body).connect(gain).connect(mix);
        source.start();
        hiss = { body, level: gain };
      }
      const now = ctx.currentTime;
      hiss.body.frequency.setTargetAtTime(700 + 2600 * rain, now, 0.8);
      hiss.level.gain.setTargetAtTime(0.05 * rain + 0.05 * wind, now, 0.5);
    },
    storm(time: number, thunder: number, pan: number) {
      const slot = Math.floor(time / 16);
      if (thunder > 0.12 && slot !== lastThunder) {
        lastThunder = slot;
        sound(170, 39, 3.6, 0.55, true, pan);
      }
    },
    pause(paused: boolean) {
      wanted = !paused;
      void (paused ? ctx.suspend() : ctx.resume()).catch(() => {});
    },
    close() {
      wanted = false;
      for (const type of ["pointerup", "keydown"] as const)
        window.removeEventListener(type, wake);
      void ctx.close();
    },
    // A sound from a place: `near` runs from 0 far away to 1 beside the ear.
    from(
      event: string,
      kind: number,
      near: number,
      pan: number,
      back: boolean,
    ) {
      if (!(near > 0) || !allowed(event, ctx.currentTime, busy, true)) return;
      const k = Math.max(0.002, near ** 1.6),
        // Large bodies growl lower.
        low = [1, 0.72, 1.15, 1.5, 1.35, 0.8, 0.5, 0.85, 1.05][kind] ?? 1,
        r = 0.9 + Math.random() * 0.25;
      if (event === "growl") {
        sound(112 * low * r, 58 * low, 1.1, 0.3 * k, false, pan, back);
        sound(640 * low * r, 190 * low, 0.9, 0.32 * k, true, pan, back);
      } else if (event === "notice") {
        sound(150 * low, 310 * low * r, 0.55, 0.42 * k, false, pan, back);
        sound(1500 * low, 420 * low, 0.6, 0.42 * k, true, pan, back);
      } else if (event === "step") {
        const heavy = kind === 6 ? 2.4 : 1;
        sound(320 / heavy, 70, 0.1 * heavy, 0.2 * k * heavy, true, pan, back);
      } else if (event === "alarm") {
        sound(960, 940, 0.24, 0.3 * k, false, pan, back);
      } else if (event === "radio") {
        const note = [392, 440, 523, 587, 659][kind % 5];
        sound(note, note * 0.99, 0.26, 0.2 * k, false, pan, back);
      } else if (event === "siren") {
        const [a, b] = kind % 2 ? [960, 620] : [620, 960];
        sound(a, b, 0.6, 0.16 * k, false, pan, back);
      } else if (event === "horn") {
        // The chord of a diesel horn, long and then short.
        for (const [i, note] of [277, 311, 370, 466].entries()) {
          sound(note, note * 0.985, 1.5, 0.12 * k, false, pan, back);
          setTimeout(
            () => sound(note, note * 0.97, 0.7, 0.11 * k, false, pan, back),
            1750 + i * 6,
          );
        }
      } else if (event === "gunfire") {
        sound(kind ? 3400 : 2600, 220, 0.12, 0.6 * k, true, pan, back);
        sound(190, 46, 0.18, 0.34 * k, false, pan, back);
      } else if (event === "boom") {
        sound(900, 40, 1.4, 0.8 * k, true, pan, back);
        sound(90, 24, 1.1, 0.6 * k, false, pan, back);
      }
    },
    play(event: string, gun: number) {
      if (!allowed(event, ctx.currentTime, busy, event === "plunge")) return;
      if (event === "boss") {
        sound(225, 30, 2, 0.8);
        sound(640, 68, 2.4, 0.85, true);
      } else if (event === "victory") sound(280, 880, 1.1, 0.35);
      else if (event === "shot" && gun === 8) {
        // A roar made of short overlapping gusts.
        sound(1100, 260, 0.2, 0.3, true);
        sound(130, 84, 0.18, 0.16);
      } else if (event === "pop") {
        // A tyre: a bang and the air after it.
        sound(2100, 160, 0.08, 0.7, true);
        sound(3300, 700, 0.55, 0.22, true);
      } else if (event === "hush") {
        // Through a silencer: the slide and a short puff.
        sound(1500, 320, 0.07, 0.3, true);
        sound(230, 90, 0.05, 0.16);
      } else if (event === "shot" && gun === 9) {
        sound(1500, 300, 0.07, 0.42, true);
        sound(330, 92, 0.14, 0.34);
      } else if (event === "level") {
        for (const [i, note] of [523, 659, 784].entries())
          setTimeout(() => sound(note, note, 0.4, 0.2), i * 90);
      } else if (event === "perk") sound(660, 1320, 0.35, 0.24);
      else if (event === "spree") {
        sound(300 + gun * 60, 900 + gun * 120, 0.4, 0.24);
        sound(150, 60, 0.4, 0.3);
      } else if (event === "zap") {
        sound(5200, 900, 0.16, 0.32, true);
        sound(1700, 240, 0.12, 0.14);
      } else if (event === "notice") {
        sound(520, 780, 0.16, 0.24);
        setTimeout(() => sound(780, 760, 0.22, 0.22), 150);
      } else if (event === "alarm") {
        for (const i of [0, 1, 2])
          setTimeout(() => sound(960, 700, 0.3, 0.26), i * 340);
      } else if (event === "step") {
        sound(900, 260, 0.12, 0.2, true);
      } else if (event === "creak") {
        sound(310, 190, 0.7, 0.3);
        setTimeout(() => sound(270, 420, 0.5, 0.22), 420);
      } else if (event === "radio") {
        sound(1800, 1500, 0.35, 0.16, true);
        for (const i of [0, 1, 2])
          setTimeout(() => sound(740, 740, 0.12, 0.2), 250 + i * 190);
      } else if (event === "wind") {
        sound(80, 340, 0.9, 0.5);
        sound(420, 1500, 0.8, 0.24, true);
      } else if (event === "call") {
        sound(2600, 2400, 0.12, 0.12, true);
        for (const i of [0, 1])
          setTimeout(() => sound(880, 880, 0.14, 0.2), 140 + i * 210);
      } else if (event === "roar") {
        const deep = gun > 2 ? 2.4 : 1,
          long = gun > 2 ? 0.7 : 1.7;
        sound(210 * deep, 48 * deep, long, 0.55, true);
        sound(120 * deep, 34 * deep, long, 0.5);
        setTimeout(() => sound(460 * deep, 90, long * 0.7, 0.3, true), 130);
      } else if (event === "chomp") {
        sound(420, 60, 0.16, gun ? 0.25 : 0.45, true);
        sound(130, 50, 0.13, gun ? 0.2 : 0.4);
      } else if (event === "plunge") {
        // Somebody else falls in. `gun` is how close, from 0 to 1.
        sound(1500, 220, 0.45, 0.02 + 0.2 * gun * gun, true);
      } else if (event === "stomp") {
        sound(70, 26, 0.32, 0.5 * gun);
        sound(160, 40, 0.18, 0.3 * gun, true);
      } else if (event === "win") {
        for (const [i, note] of [392, 523, 659, 784].entries())
          setTimeout(() => sound(note, note, 0.3, 0.2), i * 110);
      } else if (event === "turret") {
        sound(3900, 300, 0.07, 0.34, true);
        sound(190, 60, 0.1, 0.2);
      } else if (event === "bark") {
        for (const wait of [0, 0.26])
          setTimeout(() => {
            sound(470, 230, 0.13, 0.42);
            sound(1300, 420, 0.12, 0.34, true);
          }, wait * 1000);
      } else if (event === "shot") {
        // Crack, body and tail, so each gun can be told apart by ear.
        const [crack, body, tail, low] = [
          [4800, 0.09, 0.22, 175],
          [6900, 0.06, 0.2, 230],
          [2500, 0.16, 0.62, 96],
          [5600, 0.12, 0.95, 124],
          [7800, 0.05, 0.12, 290],
          [3300, 0.11, 0.34, 108],
          [700, 0.12, 0.14, 330],
          [1500, 0.3, 0.9, 74],
        ][gun];
        sound(crack, 240, body, 0.95, true);
        sound(crack * 0.35, 70, tail, 0.5, true);
        sound(low, 32, body * 2.2, 0.52);
      } else if (event === "reload") {
        // Each gun has its own release and its own way of closing.
        sound(
          [2600, 2100, 1500, 1700, 2900, 1100][gun] ?? 1300,
          500,
          0.07,
          0.3,
          true,
        );
      } else if (event === "shell") sound(1900, 600, 0.06, 0.32, true);
      else if (event === "loaded") {
        sound(
          [3400, 2600, 1300, 2300, 3700, 1200][gun] ?? 1700,
          420,
          0.06,
          0.42,
          true,
        );
        sound([620, 480, 260, 540, 760, 210][gun] ?? 330, 160, 0.09, 0.2);
      } else if (event === "swing")
        sound([900, 1700, 700][gun], 240, 0.2, 0.22, true);
      else if (event === "thud") {
        sound([420, 1500, 520][gun], 60, 0.16, 0.6, true);
        sound(130, 45, 0.14, 0.45);
      } else if (event === "ping") {
        sound(2700, 1500, 0.18, 0.12);
        sound(5200, 1800, 0.06, 0.2, true);
      } else if (event === "blast") {
        sound(3200, 43, 1.2, 0.92, true);
        sound(120, 22, 0.86, 0.83);
      } else if (event === "hurt") {
        sound(105, 36, 0.65, 0.6);
        sound(840, 90, 0.32, 0.56, true);
      } else if (event === "horde") {
        sound(190, 420, 1.7, 0.28);
        sound(185, 400, 1.7, 0.24);
      } else if (event === "pickup") sound(390, 1330, 0.32, 0.25);
      else if (event === "hit") sound(1100, 230, 0.14, 0.55, true);
      else if (event === "head") {
        sound(1900, 140, 0.16, 0.5, true);
        sound(210, 60, 0.18, 0.4);
      } else if (event === "flare") {
        // Three charges leave the plane one after the other.
        for (let i = 0; i < 3; i++)
          setTimeout(() => sound(2600, 500, 0.35, 0.3, true), i * 110);
      } else if (event === "gate") sound(520, 780, 0.2, 0.24);
      else if (event === "tick") sound(440, 430, 0.16, 0.3);
      else if (event === "go") sound(880, 870, 0.5, 0.34);
      else if (event === "splash") {
        sound(1900, 220, 0.5, 0.5, true);
        sound(620, 90, 0.8, 0.34, true);
      } else if (event === "cough") {
        sound(700, 180, 0.16, 0.34, true);
        sound(240, 120, 0.14, 0.22);
      } else if (event === "motor") {
        sound(48, 92, 1.8, 0.6);
        sound(900, 300, 1.4, 0.35, true);
      } else if (event === "glass") {
        sound(7600, 3200, 0.22, 0.4, true);
        sound(4100, 2700, 0.3, 0.12);
      } else if (event === "flare") sound(5200, 2600, 1.3, 0.3, true);
      else if (event === "cart") sound(260, 520, 2.4, 0.3, true);
      else if (event === "drip") sound(1500, 820, 0.09, 0.09);
      else if (event === "rumble") {
        sound(90, 40, 2.6, 0.9, true);
        sound(52, 30, 2.4, 0.5);
      } else if (event === "winch") {
        sound(150, 120, 1.6, 0.26);
        sound(2300, 700, 0.5, 0.2, true);
      } else if (event === "jump") sound(240, 420, 0.18, 0.12);
      else if (event === "vault") sound(520, 120, 0.22, 0.2, true);
      else if (event === "land") sound(300, 50, 0.2, 0.4, true);
      else if (event === "ladder") sound(1700, 420, 0.24, 0.24, true);
      else if (event === "zip") sound(2600, 900, 1.8, 0.2, true);
      else if (event === "lost") sound(330, 90, 0.4, 0.2);
      else if (event === "bomb") sound(1500, 260, 1.7, 0.1);
    },
    ambience(time: number, distance: number, pan: number) {
      if (time < next) return;
      const threat = Math.max(0, 1 - distance / 24);
      next = time + 2.1 - threat * 1.38;
      sound(470, 130, 3, 0.17, true);
      sound(87 + Math.random() * 43, 49, 1.6, 0.048 + threat * 0.2, false, pan);
      sound(600, 186, 1.3, 0.13 + threat * 0.24, true, pan);
    },
  };
}
