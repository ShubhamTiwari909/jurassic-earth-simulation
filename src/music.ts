// Original loops played by a small synthesizer. A tune says what happens on
// each sixteenth note, and the player schedules a little ahead of the clock.
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
type Kit = {
  kick(level?: number): void;
  snare(level?: number): void;
  hat(level?: number, long?: number): void;
  bass(note: number, long: number, level?: number, bright?: number): void;
  chord(notes: number[], long: number, level?: number, bright?: number): void;
  lead(note: number, long: number, level?: number, soft?: boolean): void;
};
export type Tune = {
  name: string;
  bpm: number;
  play(step: number, kit: Kit): void;
};
const minor = (n: number) => [n, n + 3, n + 7, n + 10],
  major = (n: number) => [n, n + 4, n + 7, n + 11];
export const tunes: Tune[] = [
  {
    // The house track of the club. The dance game uses its beat.
    name: "Pulsar FM",
    bpm: 122,
    play(n, k) {
      const s = n % 16,
        bar = Math.floor(n / 16),
        root = [45, 45, 41, 43][bar % 4],
        full = bar % 16 >= 4;
      if (s % 4 === 0) k.kick();
      if (s % 8 === 4) k.snare(0.5);
      if (s % 4 === 2) k.hat(0.5, 0.09);
      else if (full) k.hat(0.16, 0.03);
      if ([2, 3, 6, 10, 11, 14].includes(s))
        k.bass(root - 12 + (s === 11 ? 12 : 0), 0.13, 0.7, 5);
      if (full && [0, 3, 6, 10].includes(s))
        k.chord(minor(root + 12), 0.16, 0.34, 3 + (bar % 8));
      if (bar % 8 >= 4 && s % 2 === 0)
        k.lead(
          root + 24 + [0, 7, 10, 12, 15, 12, 10, 7][(s / 2 + bar) % 8],
          0.12,
          0.2,
        );
    },
  },
  {
    // Slow neon drive.
    name: "Neon Coast",
    bpm: 98,
    play(n, k) {
      const s = n % 16,
        bar = Math.floor(n / 16),
        root = [48, 44, 41, 46][Math.floor(bar / 2) % 4];
      if (s === 0 || s === 8 || s === 10) k.kick(0.9);
      if (s % 8 === 4) k.snare(0.8);
      if (s % 2 === 0) k.hat(0.22, 0.04);
      if (s % 2 === 0) k.bass(root - 12, 0.16, 0.55, 4);
      if (s === 0 && bar % 2 === 0) k.chord(major(root + 12), 4.2, 0.26, 2.4);
      if (bar % 8 > 3 && [0, 3, 6, 8, 11, 14].includes(s))
        k.lead(
          root + 24 + [0, 4, 7, 11, 7, 12][[0, 3, 6, 8, 11, 14].indexOf(s)],
          0.3,
          0.2,
        );
    },
  },
  {
    // Laid-back head nodder.
    name: "Block Party",
    bpm: 88,
    play(n, k) {
      const s = n % 16,
        bar = Math.floor(n / 16),
        root = [38, 38, 43, 41][bar % 4];
      if ([0, 7, 10].includes(s)) k.kick();
      if (s === 4 || s === 12) k.snare();
      if (s % 2 === 0) k.hat(s % 4 ? 0.34 : 0.2, 0.04);
      if (s === 15) k.hat(0.2, 0.03);
      if ([0, 3, 7, 10].includes(s)) k.bass(root, 0.26, 0.9, 2.2);
      if ([2, 9].includes(s)) k.chord(minor(root + 24), 0.5, 0.24, 2.6);
      if (bar % 4 === 3 && s > 7 && s % 2 === 0)
        k.lead(root + 36 + [10, 7, 5, 3][(s - 8) / 2], 0.2, 0.2, true);
    },
  },
  {
    // Quick broken beats with a low bass.
    name: "Canopy Radio",
    bpm: 168,
    play(n, k) {
      const s = n % 16,
        bar = Math.floor(n / 16),
        root = [41, 41, 39, 44][Math.floor(bar / 2) % 4];
      if (s === 0 || s === 10) k.kick();
      if (s === 4 || s === 12 || (bar % 4 === 3 && s === 15)) k.snare(0.9);
      if (s === 7 || s === 9) k.snare(0.2);
      if (s % 2 === 0) k.hat(0.26, 0.03);
      if (s === 0 || s === 6 || s === 10) k.bass(root - 12, 0.4, 0.85, 2);
      if (s === 0 && bar % 2 === 0) k.chord(minor(root + 24), 2.6, 0.2, 2);
      if (bar % 8 > 3 && s % 4 === 2)
        k.lead(root + 36 + [0, 3, 7, 10][(s >> 2) % 4], 0.15, 0.16);
    },
  },
  {
    // Soft evening chords.
    name: "Golden Hour",
    bpm: 74,
    play(n, k) {
      const s = n % 16,
        bar = Math.floor(n / 16),
        at = bar % 4,
        root = [50, 43, 48, 45][at];
      if (s === 0 || s === 9) k.kick(0.5);
      if (s === 4 || s === 12) k.snare(0.26);
      if (s % 4 === 0 || s % 4 === 3) k.hat(0.15, 0.05);
      if (s === 0 || s === 8) k.bass(root - 12 + (s ? 7 : 0), 0.7, 0.6, 1.8);
      if (s === 0 || s === 6)
        k.chord((at === 2 ? major : minor)(root + 12), 1.2, 0.24, 1.7);
      if ([2, 5, 8, 11, 14].includes(s) && bar % 2)
        k.lead(
          root + 24 + [3, 7, 10, 14, 12][Math.floor(s / 3)],
          0.45,
          0.2,
          true,
        );
    },
  },
];
export function music() {
  const ctx = new AudioContext(),
    volume = ctx.createGain(),
    wall = ctx.createBiquadFilter(),
    limit = ctx.createDynamicsCompressor(),
    pump = ctx.createGain(),
    drums = ctx.createGain();
  volume.gain.value = 0;
  wall.type = "lowpass";
  wall.frequency.value = 18000;
  limit.threshold.value = -12;
  limit.ratio.value = 8;
  // The rest of the band ducks under the kick.
  pump.connect(wall);
  drums.connect(wall);
  wall.connect(limit).connect(volume).connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
    data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  let tune: Tune | undefined,
    start = 0,
    next = 0,
    timer = 0,
    wanted = false,
    awake = false;
  const live = new Set<AudioScheduledSourceNode>();
  function voice(
    t: number,
    long: number,
    level: number,
    out: AudioNode,
    make: (into: AudioNode) => AudioScheduledSourceNode[],
    attack = 0.004,
  ) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(level, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + attack + long);
    env.connect(out);
    const sources = make(env);
    sources.forEach((s, i) => {
      live.add(s);
      s.start(t);
      s.stop(t + attack + long + 0.03);
      s.onended = () => {
        live.delete(s);
        if (!i) env.disconnect();
      };
    });
  }
  const hiss = (high: number) => (into: AudioNode) => {
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    s.buffer = noise;
    s.loop = true;
    f.type = "highpass";
    f.frequency.value = high;
    s.connect(f).connect(into);
    return [s];
  };
  const tone =
    (
      t: number,
      notes: number[],
      type: OscillatorType,
      bright: number,
      long: number,
      wide = 0,
    ) =>
    (into: AudioNode) => {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.Q.value = 1.2;
      const top = Math.min(12000, hz(notes[0]) * bright);
      f.frequency.setValueAtTime(top * 1.8, t);
      f.frequency.exponentialRampToValueAtTime(
        Math.max(90, top * 0.6),
        t + long,
      );
      f.connect(into);
      return notes.flatMap((n) =>
        (wide ? [-wide, wide] : [0]).map((cents) => {
          const o = ctx.createOscillator();
          o.type = type;
          o.frequency.value = hz(n);
          o.detune.value = cents;
          o.connect(f);
          return o;
        }),
      );
    };
  const kit = (t: number): Kit => ({
    kick(level = 1) {
      voice(t, 0.24, 0.95 * level, drums, (into) => {
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(44, t + 0.09);
        o.connect(into);
        return [o];
      });
      pump.gain.setValueAtTime(0.45, t);
      pump.gain.linearRampToValueAtTime(1, t + 0.2);
    },
    snare(level = 1) {
      voice(t, 0.16, 0.42 * level, drums, hiss(1400));
      voice(t, 0.09, 0.3 * level, drums, tone(t, [55], "triangle", 6, 0.09));
    },
    hat(level = 0.4, long = 0.05) {
      voice(t, long, 0.32 * level, drums, hiss(7600), 0.001);
    },
    bass(note, long, level = 0.6, bright = 3) {
      voice(
        t,
        long,
        0.42 * level,
        pump,
        tone(t, [note], "sawtooth", bright, long),
      );
    },
    chord(notes, long, level = 0.3, bright = 3) {
      voice(
        t,
        long,
        (0.42 * level) / Math.sqrt(notes.length),
        pump,
        tone(t, notes, "sawtooth", bright, long, 7),
        long > 1 ? 0.12 : 0.006,
      );
    },
    lead(note, long, level = 0.2, soft = false) {
      voice(
        t,
        long,
        0.5 * level,
        pump,
        tone(t, [note], soft ? "triangle" : "square", soft ? 5 : 3, long),
      );
    },
  });
  function tick() {
    if (!tune || ctx.state !== "running") return;
    const each = 15 / tune.bpm;
    // After a pause of the page, go on from here instead of catching up.
    const now = (ctx.currentTime - start) / each;
    if (next < now - 1) next = Math.ceil(now);
    while (next * each + start < ctx.currentTime + 0.16) {
      if (next >= 0)
        tune.play(next, kit(Math.max(ctx.currentTime, next * each + start)));
      next++;
    }
  }
  function silence() {
    for (const s of live) {
      s.onended = null;
      s.stop();
      s.disconnect();
    }
    live.clear();
  }
  return {
    get tune() {
      return tune;
    },
    // Seconds into the current tune, or nothing while the page has no sound.
    get time() {
      return tune && ctx.state === "running"
        ? ctx.currentTime - start
        : undefined;
    },
    start(i: number) {
      silence();
      tune = tunes[i];
      start = ctx.currentTime + 0.08;
      next = 0;
      clearInterval(timer);
      timer = window.setInterval(tick, 45);
    },
    stop() {
      tune = undefined;
      clearInterval(timer);
      silence();
    },
    // Called every frame. `through` is how much of a wall lies in between.
    level(loud: number, through = 0) {
      wanted = loud > 0.001;
      if (wanted !== awake) {
        awake = wanted;
        void (wanted ? ctx.resume() : ctx.suspend()).catch(() => {});
      } else if (
        wanted &&
        ctx.state === "suspended" &&
        navigator.userActivation?.isActive
      )
        void ctx.resume().catch(() => {});
      volume.gain.setTargetAtTime(loud * 0.7, ctx.currentTime, 0.08);
      wall.frequency.setTargetAtTime(
        18000 * (240 / 18000) ** through,
        ctx.currentTime,
        0.1,
      );
    },
    dispose() {
      clearInterval(timer);
      silence();
      void ctx.close();
    },
  };
}
