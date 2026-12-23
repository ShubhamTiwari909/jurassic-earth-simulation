import { drive, motion } from "./driving";
import { field, type Rival } from "./rivals";
import type { Block } from "./types";

// Street circuits run along the hundred-metre grid. Corners are intersections.
export const circuits = [
  {
    key: "garden",
    name: "Garden mile",
    laps: 3,
    nodes: [
      [200, 100],
      [500, 100],
      [500, 300],
      [300, 300],
      [300, 500],
      [200, 500],
    ],
  },
  {
    key: "grand",
    name: "Grand circuit",
    laps: 2,
    nodes: [
      [-200, 200],
      [200, 200],
      [200, 500],
      [500, 500],
      [500, 800],
      [800, 800],
      [800, 1100],
      [-200, 1100],
    ],
  },
  {
    key: "express",
    name: "Express run",
    laps: 2,
    nodes: [
      [1800, 1600],
      [2400, 1600],
      [2400, 1100],
      [1800, 1100],
    ],
  },
] as const;
export type Point = { x: number; z: number };
export function course(i: number) {
  const nodes = circuits[i].nodes.map(([x, z]) => ({ x, z }));
  const next = (k: number) => nodes[(k + 1) % nodes.length];
  const start = {
    x: (nodes[0].x + nodes[1].x) / 2,
    z: (nodes[0].z + nodes[1].z) / 2,
  };
  const yaw = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z);
  // Corners in driving order, ending with the start line.
  const gates = [
    ...nodes
      .map((_, k) => next(k))
      .map((q, k) => {
        // Arches stand across the corner, visible before and after the turn.
        const into = yaw(nodes[k], q),
          out = yaw(q, next((k + 1) % nodes.length)),
          bend = Math.atan2(Math.sin(out - into), Math.cos(out - into));
        return { ...q, yaw: out, face: into + bend / 2 };
      }),
    { ...start, yaw: yaw(nodes[0], nodes[1]), face: yaw(nodes[0], nodes[1]) },
  ];
  const length = nodes.reduce(
    (s, a, k) => s + Math.hypot(a.x - next(k).x, a.z - next(k).z),
    0,
  );
  return { nodes, start, gates, length, yaw: yaw(nodes[0], nodes[1]) };
}
// Ten poses a second, stored as whole decimetres and centiradians.
export type Trace = number[];
export function ghostAt(trace: Trace, t: number) {
  const n = trace.length / 3,
    i = Math.min(n - 1, Math.max(0, Math.floor(t * 10))),
    j = Math.min(n - 1, i + 1),
    u = Math.min(1, Math.max(0, t * 10 - i)),
    at = (k: number, m: number) => trace[k * 3 + m];
  const mix = (m: number) => at(i, m) + (at(j, m) - at(i, m)) * u;
  const turn = (at(j, 2) - at(i, 2)) / 100;
  return {
    x: mix(0) / 10,
    z: mix(1) / 10,
    yaw: at(i, 2) / 100 + Math.atan2(Math.sin(turn), Math.cos(turn)) * u,
  };
}
export type Best = { lap: number; trace: Trace };
export function readBest(raw: string | null): Best | undefined {
  try {
    const a = JSON.parse(raw ?? "null");
    if (
      a &&
      a.lap > 5 &&
      a.lap < 3600 &&
      Array.isArray(a.trace) &&
      a.trace.length >= 30 &&
      a.trace.length % 3 === 0 &&
      a.trace.every(Number.isFinite)
    )
      return { lap: a.lap, trace: a.trace };
  } catch {}
}
// What decides the event: laps, who is last at each line, or drift points.
export const events = ["Race", "Knockout", "Drift"] as const;
// Seconds of a drift event, and the points for each medal.
export const drifting = 90;
export const medals: [number, string][] = [
  [6000, "Gold"],
  [3000, "Silver"],
  [1200, "Bronze"],
];
export const medalOf = (points: number) =>
  medals.find(([n]) => points >= n)?.[1];
// Longer chains count for more in a drift event.
export const flair = (chain: number) =>
  Math.min(5, 1 + Math.floor(chain / 120));
export type Cue = (event: string) => void;
export function race(
  i: number,
  model: number,
  best?: Best,
  cue: Cue = () => {},
  // Index into the rival levels. Without one the race is a solo time trial.
  level?: number,
  kind = 0,
) {
  const knockout = kind === 1,
    timed = kind === 2;
  // Nobody can be knocked out of an empty street, and drifting needs room.
  if (knockout) level ??= 1;
  if (timed) level = undefined;
  const laps = knockout ? 3 : timed ? Infinity : circuits[i].laps;
  const track = course(i),
    v = motion(),
    rivals = level === undefined ? undefined : field(track, model, level, laps);
  // Road distance from the start line to every gate.
  let road = 0,
    from: Point = track.start;
  const marks = track.gates.map((q) => {
    road += Math.hypot(q.x - from.x, q.z - from.z);
    from = q;
    return road;
  });
  type Racer = Point & { gate: number; lap: number };
  const driven = (a: Racer) => {
    const q = track.gates[a.gate];
    return (
      a.lap * track.length + marks[a.gate] - Math.hypot(q.x - a.x, q.z - a.z)
    );
  };
  // True once per gate. A car must meet them in order.
  function passed(a: Racer) {
    const q = track.gates[a.gate],
      line = a.gate === track.gates.length - 1,
      c = Math.cos(q.yaw),
      n = Math.sin(q.yaw),
      ahead = -(a.x - q.x) * n - (a.z - q.z) * c,
      side = Math.abs((a.x - q.x) * c - (a.z - q.z) * n);
    if (
      line
        ? ahead < 0 || ahead > 12 || side > 13
        : Math.max(Math.abs(ahead), side) > 13
    )
      return false;
    a.gate = (a.gate + 1) % track.gates.length;
    if (line) a.lap++;
    return true;
  }
  // The rivals' share of a step. Returns the hardest knock on the player.
  function traffic(dt: number, blocks: Block[], rain: number) {
    if (!rivals) return 0;
    const own = driven(s),
      hit = rivals.step(dt, s, blocks, rain, (r) => own - driven(r));
    for (const r of rivals.cars) {
      const crossed = passed(r) && r.gate === 0;
      if (!crossed || r.done) continue;
      rivals.finish(r);
    }
    return hit;
  }
  // The last car to finish each lap leaves the race.
  function eliminate() {
    const cars = rivals!.cars,
      lap = s.outs.length + 1,
      home = cars.filter((r) => r.lap >= lap).length + Number(s.lap >= lap);
    if (home < cars.length) return;
    const last = order().at(-1);
    s.outAge = 0;
    if (!last) {
      s.knocked = true;
      s.done = true;
      cue("lost");
      return;
    }
    s.outs.push(last.name);
    cars.splice(
      cars.findIndex((r) => r === last),
      1,
    );
    cue(cars.length ? "horde" : "victory");
    if (!cars.length) s.done = true;
  }
  // Running order now, first car first. The player is undefined.
  function order(): (Rival | undefined)[] {
    const score = (r?: Rival) =>
      r
        ? r.done
          ? 1e6 - r.total
          : driven(r)
        : s.done
          ? 1e6 - s.total
          : driven(s);
    // Sorting skips undefined entries, so rank wrapped ones.
    return [{ car: undefined }, ...(rivals?.cars ?? []).map((car) => ({ car }))]
      .sort((a, b) => score(b.car) - score(a.car))
      .map(({ car }) => car);
  }
  // Seconds behind the player at the flag. Cars still racing are estimated.
  function margin(r: Rival) {
    if (r.done) return r.total - s.total;
    const left = laps * track.length - driven(r);
    return Math.max(
      0.1,
      r.total - s.total + left / Math.max(12, driven(r) / r.total),
    );
  }
  const s = {
    ...track.start,
    yaw: track.yaw,
    v,
    count: 3,
    // Next gate, completed laps and clocks.
    gate: 0,
    lap: 0,
    time: 0,
    total: 0,
    laps: [] as number[],
    best,
    fresh: false,
    trace: [] as Trace,
    // Drift points build in a chain. A crash loses the unbanked chain.
    chain: 0,
    hold: 0,
    drift: 0,
    longest: 0,
    done: false,
    // Names of the cars that were knocked out, and the player's own fate.
    outs: [] as string[],
    outAge: 9,
    knocked: false,
  };
  function bank() {
    const points = Math.round(s.chain * (timed ? flair(s.chain) : 1));
    s.drift += points;
    s.longest = Math.max(s.longest, points);
    if (points > 30) cue("pickup");
    s.chain = 0;
  }
  function step(
    dt: number,
    throttle: number,
    steering: number,
    hand: boolean,
    blocks: Block[],
    rain = 0,
    boost = false,
  ) {
    if (s.done) {
      drive(s, model, v, 0, steering, true, rain, dt, blocks);
      traffic(dt, blocks, rain);
      return;
    }
    if (s.count > 0) {
      const before = Math.ceil(s.count);
      s.count -= dt;
      if (Math.ceil(s.count) !== before) cue(s.count > 0 ? "tick" : "go");
      return;
    }
    if (s.trace.length / 3 <= s.time * 10)
      s.trace.push(
        Math.round(s.x * 10),
        Math.round(s.z * 10),
        Math.round(s.yaw * 100),
      );
    const near = blocks.filter(
      (b) =>
        Math.abs(b.x - s.x) < b.w / 2 + 9 && Math.abs(b.z - s.z) < b.d / 2 + 9,
    );
    drive(
      s,
      model,
      v,
      throttle,
      steering,
      false,
      rain,
      dt,
      near,
      false,
      hand,
      boost,
    );
    s.time += dt;
    s.total += dt;
    s.outAge += dt;
    const knock = traffic(dt, blocks, rain);
    if (knockout) eliminate();
    if (timed && s.total >= drifting) {
      bank();
      s.done = true;
    }
    if (v.impact > 3 || knock > 4) {
      if (s.chain) cue("lost");
      s.chain = s.hold = 0;
      cue("hurt");
    } else if (Math.abs(v.slip) > 0.09 && v.speed > 8) {
      s.chain += v.speed * Math.abs(v.slip) * dt * 14;
      s.hold = 0.9;
    } else if (s.chain && (s.hold -= dt) <= 0) {
      bank();
    }
    if (s.done) return;
    if (!passed(s)) return;
    if (s.gate) return cue("gate");
    s.laps.push(s.time);
    if (!s.best || s.time < s.best.lap) {
      s.best = { lap: s.time, trace: s.trace };
      s.fresh = true;
      cue("victory");
    } else cue("gate");
    s.trace = [];
    s.time = 0;
    if (knockout) eliminate();
    if (s.lap >= laps && !knockout) {
      s.drift += Math.round(s.chain);
      s.chain = 0;
      s.done = true;
    }
  }
  // Return to the last gate, stopped and pointing the right way.
  function recover() {
    if (s.count > 0 || s.done) return;
    const q = track.gates[(s.gate || track.gates.length) - 1];
    Object.assign(v, motion());
    Object.assign(s, { x: q.x, z: q.z, yaw: q.yaw, chain: 0 });
  }
  // One line for the results, such as "1 You · 2 Mara +1.4 s".
  const standings = () =>
    order()
      .map((r, k) => {
        if (!r) return k + 1 + " You";
        const gap = margin(r);
        return (
          k +
          1 +
          " " +
          r.name +
          (gap < 0 ? " −" : " +") +
          Math.abs(gap).toFixed(1) +
          " s"
        );
      })
      .join(" · ");
  return {
    state: s,
    track,
    laps,
    rivals,
    step,
    recover,
    order,
    margin,
    standings,
  };
}
