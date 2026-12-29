// The best run of every race, driven again next to the player.
export type Pose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  tilt: number;
  roll: number;
};
export type Track = {
  // Seconds of the whole run and at each gate.
  time: number;
  gates: number[];
  // What it was driven with.
  body: { kind: string; model: number; craft?: string };
  // Steps between poses, in whole numbers to keep them small.
  path: number[];
};
export const beat = 0.2;
const long = 420,
  scale = [20, 20, 20, 100, 100, 100],
  keys = ["x", "y", "z", "yaw", "tilt", "roll"] as const;
const turn = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
export function pack(list: Pose[]) {
  const last = [0, 0, 0, 0, 0, 0],
    out: number[] = [];
  let yaw = 0;
  list.forEach((p, i) => {
    // The angle goes on past a full turn, so that no step is a jump.
    yaw = i ? yaw + turn(yaw, p.yaw) : p.yaw;
    keys.forEach((k, j) => {
      const n = Math.round((k === "yaw" ? yaw : p[k]) * scale[j]);
      out.push(n - last[j]);
      last[j] = n;
    });
  });
  return out;
}
export function unpack(path: number[]): Pose[] {
  const at = [0, 0, 0, 0, 0, 0],
    out: Pose[] = [];
  for (let i = 0; i + 5 < path.length; i += 6) {
    for (let j = 0; j < 6; j++) at[j] += path[i + j];
    out.push(
      Object.fromEntries(keys.map((k, j) => [k, at[j] / scale[j]])) as Pose,
    );
  }
  return out;
}
// Between two poses, along a curve through their neighbours.
export function along(list: Pose[], t: number): Pose {
  const u = Math.max(0, Math.min(list.length - 1, t / beat)),
    i = Math.min(list.length - 2, Math.floor(u)),
    k = u - i;
  if (list.length < 2) return list[0];
  const b = list[i],
    c = list[i + 1],
    a = list[i - 1] ?? b,
    d = list[i + 2] ?? c;
  const out = { ...b };
  for (const key of keys)
    out[key] =
      0.5 *
      (2 * b[key] +
        (c[key] - a[key]) * k +
        (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key]) * k * k +
        (3 * b[key] - a[key] - 3 * c[key] + d[key]) * k * k * k);
  return out;
}
const number = (n: unknown) => typeof n === "number" && Number.isFinite(n);
export function valid(q: unknown): q is Track {
  const v = q as Track | null | undefined;
  return (
    !!v &&
    number(v.time) &&
    v.time > 0 &&
    Array.isArray(v.gates) &&
    v.gates.every(number) &&
    typeof v.body?.kind === "string" &&
    number(v.body.model) &&
    Array.isArray(v.path) &&
    v.path.length >= 12 &&
    v.path.length < (long / beat + 2) * 6 &&
    v.path.every(number)
  );
}
export function ghosts() {
  const best = new Map<string, Track>();
  let on = true,
    changed = false,
    run:
      | {
          id: string;
          t: number;
          poses: Pose[];
          gates: number[];
          body: Track["body"];
          rival?: { track: Track; poses: Pose[] };
        }
      | undefined;
  return {
    best,
    get on() {
      return on;
    },
    set on(v: boolean) {
      on = v;
      changed = true;
    },
    get id() {
      return run?.id;
    },
    get time() {
      return run?.t ?? 0;
    },
    load(saved: unknown) {
      const v = saved as { on?: boolean; runs?: object } | null | undefined;
      on = v?.on !== false;
      for (const [id, q] of Object.entries(v?.runs ?? {}))
        if (valid(q)) best.set(id, q);
    },
    // Takes the run of somebody else, or forgets one.
    lend(id: string, run?: Track) {
      if (run) best.set(id, run);
      else best.delete(id);
      changed = true;
    },
    save: () => ({ on, runs: Object.fromEntries(best) }),
    start(id: string, body: Track["body"]) {
      const track = best.get(id);
      run = {
        id,
        t: 0,
        poses: [],
        gates: [],
        body: { kind: body.kind, model: body.model, craft: body.craft },
        rival: track && { track, poses: unpack(track.path) },
      };
    },
    step(dt: number, p: Pose) {
      if (!run) return;
      if (!run.poses.length) run.poses.push({ ...p });
      run.t += dt;
      while (run.poses.length * beat <= run.t && run.t < long)
        run.poses.push({ ...p });
    },
    // Seconds ahead of the ghost at a gate, below zero when it is ahead.
    gate() {
      if (!run) return;
      run.gates.push(+run.t.toFixed(2));
      const then = run.rival?.track.gates[run.gates.length - 1];
      return then === undefined ? undefined : then - run.t;
    },
    stop() {
      run = undefined;
    },
    // The end of a race: seconds better than the best so far, or nothing
    // when there was none.
    finish() {
      if (!run) return;
      const { id, t, poses, gates, body, rival } = run;
      run = undefined;
      if (t < 2 || t >= long) return;
      const gain = rival && rival.track.time - t;
      if (gain === undefined || gain > 0) {
        best.set(id, { time: +t.toFixed(2), gates, body, path: pack(poses) });
        changed = true;
      }
      return { time: t, gain };
    },
    // Where the other one is right now.
    get now() {
      if (!run?.rival || !on || run.t > run.rival.track.time + 1.5) return;
      return {
        ...along(run.rival.poses, run.t),
        body: run.rival.track.body,
      };
    },
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
  };
}
export type Ghosts = ReturnType<typeof ghosts>;
