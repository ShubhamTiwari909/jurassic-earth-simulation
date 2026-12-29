// Three others who race the player through the streets.
import { racers, sprints } from "./calls";
import { roadPath, type Spot } from "./crosstown";
import type { Car } from "./heat";

type World = {
  cars: Car[];
  p: Spot;
  make: (o: Partial<Car> & Spot) => Car;
  follow: (c: Car, way: Spot | undefined, limit: number, dt: number) => void;
  lane: (c: Car, q: Spot) => Spot;
  // The place in front of a car where its route starts, and dropping what
  // lies behind.
  ahead: (c: Car) => Spot;
  skip: (c: Car) => void;
  sound: (name: string, gun?: number, at?: Spot) => void;
  say: (text: string, seconds?: number) => void;
};
// `idle` counts the seconds since it last got closer to its gate.
type Rival = {
  car: Car;
  gate: number;
  done: boolean;
  idle?: number;
  best?: number;
  // The second player, and the place they came in.
  human?: boolean;
  place?: number;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export function rivals(t: World) {
  let now:
    | { i: number; left: number; list: Rival[]; in: number; late: number }
    | undefined;
  // Gates behind, and how far it is to the next one.
  const progress = (i: number, gate: number, at: Spot) =>
    gate * 1000 - Math.min(999, far(at, sprints[i].gates[gate] ?? at));
  return {
    get now() {
      return now;
    },
    // Whether the lights are still red.
    get red() {
      return !!now && now.left > 0;
    },
    // How many came in before.
    get ahead() {
      return now?.in ?? 0;
    },
    // The place of the player while it goes on.
    place(gate: number) {
      if (!now) return 1;
      const mine = progress(now.i, gate, t.p),
        { i } = now;
      return (
        1 +
        now.list.filter((r) => r.done || progress(i, r.gate, r.car) > mine)
          .length
      );
    },
    // The place of the second player, once they are in.
    get friend() {
      return now?.list.find((r) => r.human);
    },
    start(i: number, car: Car, friend?: Car) {
      const s = sprints[i],
        yaw = Math.atan2(-(s.gates[0].x - s.at.x), -(s.gates[0].z - s.at.z)),
        f = { x: -Math.sin(yaw), z: -Math.cos(yaw) },
        // Two by two, the player at the back on the right.
        grid = (side: number, back: number) => ({
          x: s.at.x - f.z * side * 2.4 - f.x * back,
          z: s.at.z + f.x * side * 2.4 - f.z * back,
          yaw,
        }),
        spots = [grid(1, 0), grid(-1, 0), grid(-1, 9)];
      // The street is free for a race.
      for (let k = t.cars.length - 1; k >= 0; k--)
        if (
          t.cars[k] !== car &&
          t.cars[k] !== friend &&
          !t.cars[k].tag &&
          far(t.cars[k], s.at) < 24
        )
          t.cars.splice(k, 1);
      Object.assign(car, grid(1, 9), { y: 0, vx: 0, vz: 0 });
      car.v.speed = 0;
      now = {
        i,
        left: 3,
        in: 0,
        late: 0,
        list: spots.map((at, k) => ({
          gate: 0,
          done: false,
          car: t.make({
            ...at,
            model: racers[k],
            driver: "races",
            crew: 1,
            tag: "rival",
            hp: 400,
          }),
        })),
      };
      if (!friend) return;
      Object.assign(friend, grid(1, 18), { y: 0, vx: 0, vz: 0 });
      friend.v.speed = 0;
      now.list.push({ gate: 0, done: false, car: friend, human: true });
    },
    end() {
      // Those who are left go home on foot.
      for (const { car } of now?.list ?? [])
        if (car.tag === "rival") {
          car.tag = undefined;
          if (car.driver === "races") car.driver = undefined;
          if (far(car, t.p) > 70 && t.cars.includes(car))
            t.cars.splice(t.cars.indexOf(car), 1);
        }
      now = undefined;
    },
    // Tells when it is too late to come in.
    step(dt: number) {
      if (!now) return false;
      const before = Math.ceil(now.left);
      if (now.left > 0) {
        now.left -= dt;
        const n = Math.ceil(now.left);
        if (n !== before) {
          t.sound(n > 0 ? "tick" : "gate");
          t.say(n > 0 ? String(n) : "Go!", 1.2);
        }
      }
      const second = now.list.find((r) => r.human && !r.done),
        { gates } = sprints[now.i];
      if (second && now.left <= 0 && far(second.car, gates[second.gate]) < 15) {
        t.sound("level", 0, second.car);
        if (++second.gate === gates.length) {
          second.done = true;
          second.place = ++now.in;
        }
      }
      if (now.list.every((r) => r.done || r.car.dead) && now.in) now.late += dt;
      return now.late > 45;
    },
    pilot(c: Car, dt: number, gate: number) {
      const r = now?.list.find((r) => r.car === c);
      if (!now || !r || now.left > 0) return t.follow(c, undefined, 0, dt);
      const s = sprints[now.i];
      if (r.done) return t.follow(c, undefined, 0, dt);
      const to = s.gates[r.gate];
      if (far(c, to) < 15) {
        if (++r.gate === s.gates.length) {
          r.done = true;
          now.in++;
          return;
        }
        c.path = [];
      }
      const next = s.gates[r.gate];
      if (!c.path.length) {
        c.path = roadPath(to === next ? t.ahead(c) : to, next);
        t.skip(c);
      }
      while (
        c.path.length > 1 &&
        far(c, c.path[0]) < 11 + Math.abs(c.v.speed) * 0.35
      )
        c.path.shift();
      const way = c.path[0] ?? next,
        corner = far(c, next),
        // Nobody runs away with it, and nobody falls far behind.
        lead = progress(now.i, r.gate, c) - progress(now.i, gate, t.p),
        pace = s.pace * (lead > 90 ? 0.86 : lead < -90 ? 1.14 : 1),
        // Slower into a bend.
        limit = corner < 42 ? Math.min(pace, 8 + corner * 0.28) : pace;
      // Whoever hangs on a corner gets back on the road.
      const along = progress(now.i, r.gate, c);
      r.idle = (r.idle ?? 0) + dt;
      if (along > (r.best ?? -1e9) + 3) {
        r.best = along;
        r.idle = 0;
      }
      if (r.idle > 3) {
        const wide = Math.abs(way.x - c.x) > Math.abs(way.z - c.z),
          to = t.lane(c, way);
        if (wide) c.z = to.z;
        else c.x = to.x;
        c.yaw = Math.atan2(-(way.x - c.x), -(way.z - c.z));
        c.v.speed = 6;
        c.v.steer = c.vx = c.vz = c.back = c.stuck = r.idle = 0;
      }
      t.follow(c, t.lane(c, way), limit, dt);
    },
  };
}
