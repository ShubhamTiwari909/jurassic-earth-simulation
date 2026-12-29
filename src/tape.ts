// Remembers the last seconds of the city, to look at them again. While a tape
// plays, everybody is put where they were. Afterwards they stand where they
// had stopped.
export type Actor = { x: number; y: number; z: number; yaw: number };
type Bag = Record<string, unknown>;
type Shot = {
  t: number;
  ride: object | undefined;
  me: Bag;
  people: [object, Bag][];
  cars: [object, Bag, Bag][];
};
export const seconds = 15;
const beat = 0.1;
const smooth = ["x", "y", "z", "phase", "tilt", "roll", "speed", "pitch"],
  angles = ["yaw", "aim", "turret"];
// Numbers, words and yes or no. Links to others stay as they are.
const copy = (o: object) => {
  const out: Bag = {};
  for (const [k, v] of Object.entries(o))
    if (v === null || typeof v !== "object") out[k] = v;
  return out;
};
const put = (o: object, was: Bag) => {
  const bag = o as Bag;
  for (const k of Object.keys(bag))
    if (!(k in was) && (bag[k] === null || typeof bag[k] !== "object"))
      delete bag[k];
  Object.assign(bag, was);
};
const between = (o: object, a: Bag, b: Bag | undefined, k: number) => {
  put(o, a);
  if (!b) return;
  const bag = o as Bag;
  // Whoever jumped somewhere else is not dragged through the city.
  if (
    Math.hypot(
      +(b.x as number) - +(a.x as number),
      +(b.z as number) - +(a.z as number),
    ) > 25
  )
    return;
  for (const key of smooth) {
    const p = a[key],
      q = b[key];
    if (typeof p === "number" && typeof q === "number")
      bag[key] = p + (q - p) * k;
  }
  for (const key of angles) {
    const p = a[key],
      q = b[key];
    if (typeof p === "number" && typeof q === "number")
      bag[key] = p + Math.atan2(Math.sin(q - p), Math.cos(q - p)) * k;
  }
};
export function tape<P extends object, C extends Actor & { v: object }>(t: {
  p: Actor;
  people: P[];
  cars: C[];
  car: () => C | undefined;
  seat: (c: C | undefined) => void;
}) {
  let shots: Shot[] = [],
    clock = 0,
    now: { t: number; i: number; live: Shot } | undefined;
  const shoot = (): Shot => ({
    t: clock,
    ride: t.car(),
    me: copy(t.p),
    people: t.people.map((q) => [q, copy(q)]),
    cars: t.cars.map((c) => [c, copy(c), copy(c.v)]),
  });
  // Puts one moment on the stage, or a mix of two.
  function show(a: Shot, b?: Shot, k = 0) {
    between(t.p, a.me, b?.me, k);
    const next = new Map<object, [Bag, Bag?]>();
    for (const [o, bag] of b?.people ?? []) next.set(o, [bag]);
    for (const [o, bag, v] of b?.cars ?? []) next.set(o, [bag, v]);
    t.people.splice(0, t.people.length, ...a.people.map(([o]) => o as P));
    t.cars.splice(0, t.cars.length, ...a.cars.map(([o]) => o as C));
    for (const [o, bag] of a.people) between(o, bag, next.get(o)?.[0], k);
    for (const [o, bag, v] of a.cars) {
      between(o, bag, next.get(o)?.[0], k);
      put((o as C).v, v);
    }
    t.seat(a.ride as C | undefined);
  }
  return {
    get length() {
      return shots.length > 1 ? shots.at(-1)!.t - shots[0].t : 0;
    },
    get playing() {
      return !!now;
    },
    // How far it has played, from 0 to 1.
    get part() {
      return now && this.length ? Math.min(1, now.t / this.length) : 0;
    },
    record(dt: number) {
      clock += dt;
      if (shots.length && clock - shots.at(-1)!.t < beat - 1e-6) return;
      shots.push(shoot());
      while (clock - shots[0].t > seconds) shots.shift();
    },
    // A cut: what was before does not belong to what comes now.
    clear() {
      shots = [];
    },
    start() {
      if (now || shots.length < 10) return false;
      now = { t: 0, i: 0, live: shoot() };
      show(shots[0]);
      return true;
    },
    // Returns false when it is over.
    play(dt: number) {
      if (!now) return false;
      now.t += dt;
      const at = shots[0].t + now.t;
      if (at >= shots.at(-1)!.t) return false;
      while (shots[now.i + 1].t <= at) now.i++;
      const a = shots[now.i],
        b = shots[now.i + 1];
      show(a, b, (at - a.t) / (b.t - a.t || 1));
      return true;
    },
    again() {
      if (now) Object.assign(now, { t: 0, i: 0 });
    },
    // Everybody back to where the game stopped.
    stop() {
      if (!now) return;
      show(now.live);
      now = undefined;
    },
  };
}
