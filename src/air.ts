// Hunts in the air and on the water: army jets with missiles, patrol boats,
// flares, the hook of the transport helicopter and what a jet aims at.
import { crafts, deepEnough, sail, type Craft } from "./craft";
import type { Spot } from "./crosstown";
import type { Car, Person, Shell } from "./heat";
import { bed, sea } from "./hoods";
import type { Law } from "./law";

type Point = Spot & { y: number };
export type Sky = {
  p: Point & { yaw: number };
  law: Law;
  cars: Car[];
  people: Person[];
  shells: Shell[];
  few: boolean;
  random: () => number;
  time: () => number;
  car: () => Car | undefined;
  make: (o: Partial<Car> & Spot) => Car;
  ground: (x: number, z: number, y: number) => number;
  blocked: (
    x: number,
    z: number,
    y: number,
    r: number,
    high: number,
  ) => boolean;
  sight: (a: Point, b: Point) => boolean;
  fireAt: (from: Point, d: number, n: number, gun: number) => void;
  wound: (c: Car, n: number) => void;
  spot: () => void;
  say: (text: string, seconds?: number) => void;
  sound: (name: string, gun?: number, at?: Spot) => void;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z),
  gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
  clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n)),
  turned = (from: number, to: number) =>
    Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const flares = 3;
export const airborne = (c?: Car) => c?.kind === "heli" || c?.kind === "plane";
// What a missile may follow.
const prey = (c: Car) =>
  !c.dead && (!!c.driver || c.kind === "tank") && c.driver !== "flees";

export function air(t: Sky) {
  const { p, law, cars } = t;
  let wait = 6,
    boats = 3,
    left = flares,
    refill = 0,
    // Until when burning flares draw missiles away.
    glare = 0,
    lock: Car | undefined;
  const nose = (c: Car) => ({
    x: -Math.sin(c.yaw) * Math.cos(c.v.pitch),
    y: Math.sin(c.v.pitch),
    z: -Math.cos(c.yaw) * Math.cos(c.v.pitch),
  });
  function missile(from: Car, at: Car | undefined, mine: boolean) {
    const d = nose(from),
      v = mine
        ? Math.max(130, from.v.speed + 70)
        : Math.max(84, from.v.speed + 24);
    t.shells.push({
      x: from.x + d.x * 7,
      y: from.y + 0.6 + d.y * 7,
      z: from.z + d.z * 7,
      vx: d.x * v,
      vy: d.y * v,
      vz: d.z * v,
      kind: "rocket",
      fuse: mine ? 4 : 6.5,
      mine,
      prey: at ?? null,
    });
    t.sound("shot", 7, from);
  }
  // An army jet comes in from behind, passes and turns for the next run.
  function dogfight(c: Car, dt: number) {
    const m = crafts.jet,
      own = t.car(),
      d = gap(c, p),
      v = c.v,
      quarry = !!law.stars && airborne(own);
    c.idle -= dt;
    c.think -= dt;
    // Close enough: it breaks away to one side, then comes round again.
    if (d < 62 && c.think <= 0) {
      c.think = 3.6;
      c.turret = c.yaw + (c.id % 2 ? 1.9 : -1.9);
    }
    const to = quarry && c.think <= 0,
      yaw = to
        ? Math.atan2(-(p.x - c.x), -(p.z - c.z))
        : quarry
          ? c.turret
          : c.yaw,
      off = turned(c.yaw, yaw),
      rate = clamp(off * 1.6, -0.75, 0.75),
      floor = t.ground(c.x, c.z, 400),
      high = Math.max(quarry ? p.y + 3 : 260, floor + 16, 26);
    v.steer += (rate - v.steer) * Math.min(1, dt * 3);
    c.yaw += v.steer * dt;
    const pace = quarry
      ? c.think > 0
        ? 78
        : // Slower through a bend, or both would circle for ever.
          Math.abs(off) > 0.7
          ? 48
          : clamp((own?.v.speed ?? 0) + (d > 120 ? 34 : 14), 52, m.top + 8)
      : m.top;
    v.speed += clamp(pace - v.speed, -22 * dt, m.push * dt);
    v.pitch +=
      (clamp((high - c.y) / 45, -0.5, 0.6) - v.pitch) * Math.min(1, dt * 2);
    v.lean += (v.steer * 1.2 - v.lean) * Math.min(1, dt * 4);
    v.spin += dt * 40;
    const n = nose(c);
    c.x += n.x * v.speed * dt;
    c.y = Math.max(floor + 8, c.y + n.y * v.speed * dt);
    c.z += n.z * v.speed * dt;
    if (!quarry || d > 220) return;
    t.spot();
    if (c.idle > 0 || c.think > 0 || d < 55 || Math.abs(off) > 0.4) return;
    if (!t.sight(c, p)) return;
    c.idle = 6 + t.random() * 3;
    missile(c, own, false);
    t.say(left ? "Missile! Drop flares." : "Missile! Turn hard.", 3);
    t.sound("alarm");
  }
  // Patrol boats keep to deep water and shoot from beside the player.
  function escort(c: Car, dt: number) {
    const d = far(c, p),
      off = turned(c.yaw, Math.atan2(-(p.x - c.x), -(p.z - c.z))),
      ahead = (a: number) =>
        [9, 20].every((r) =>
          deepEnough(
            c.x - Math.sin(c.yaw + a) * r,
            c.z - Math.cos(c.yaw + a) * r,
          ),
        );
    let to = off;
    if (!ahead(clamp(off, -0.6, 0.6)))
      to = ahead(0.9) ? 0.9 : ahead(-0.9) ? -0.9 : 2.4;
    const own = t.car(),
      pace = Math.max(own?.v.speed ?? 0, 5);
    sail(
      c,
      dt,
      {
        forward: !law.stars
          ? 0
          : d < 12
            ? 0
            : clamp((d > 34 ? 27 : pace + 4) / 27, 0.15, 1),
        right: clamp(-to * 2, -1, 1),
      },
      t.time(),
      { blocked: t.blocked, hit: (n) => t.wound(c, Math.min(60, n)) },
    );
    const me = { x: p.x, y: p.y + 1, z: p.z };
    if (d < 60 && law.stars && t.sight({ ...c, y: c.y + 1.8 }, me)) {
      t.spot();
      c.idle -= dt;
      if (c.idle <= 0 && d < 42 && law.stars > 1) {
        c.idle = 0.5 + t.random();
        t.fireAt({ x: c.x, y: c.y + 1.9, z: c.z }, d + 14, 5, 0);
      }
    }
  }
  return {
    dogfight,
    escort,
    get flares() {
      return left;
    },
    get lock() {
      return lock;
    },
    // How close the nearest missile is, for the warning.
    get threat() {
      let best = Infinity;
      for (const s of t.shells)
        if (!s.mine && s.prey) best = Math.min(best, gap(s, p));
      return best;
    },
    strike() {
      const c = t.car();
      if (c) missile(c, lock, true);
    },
    // Burning flares, or the hook under the transport helicopter.
    drop(): boolean {
      const c = t.car();
      if (!airborne(c)) return false;
      if (c!.craft === "cargo" && !(this.threat < 200)) return hook(c!);
      if (!left || glare > t.time()) return false;
      left--;
      refill = 14;
      glare = t.time() + 1.6;
      t.sound("flare");
      return true;
    },
    get glare() {
      return glare > t.time();
    },
    // Bends the way of a missile towards what it follows.
    guide(s: Shell, dt: number) {
      if (!s.prey) return;
      const c = s.prey,
        own = c === t.car(),
        v = Math.hypot(s.vx, s.vy, s.vz) || 1;
      if (c.dead || (!s.mine && !own)) return void (s.prey = null);
      if (own && glare > t.time() && gap(s, p) < 130) {
        s.prey = null;
        s.vy -= 30;
        return;
      }
      const to = { x: c.x - s.x, y: c.y + 0.9 - s.y, z: c.z - s.z },
        l = Math.hypot(to.x, to.y, to.z) || 1;
      if (l < (s.mine ? 5 : 4)) return void (s.fuse = 0);
      // It turns only so fast, so a hard turn shortly before it hits helps.
      const k = Math.min(1, dt * (s.mine ? 3.4 : 1.55)),
        d = {
          x: s.vx / v + (to.x / l) * k,
          y: s.vy / v + (to.y / l) * k,
          z: s.vz / v + (to.z / l) * k,
        },
        n = Math.hypot(d.x, d.y, d.z) || 1;
      // Once past, it has lost its target.
      if (!s.mine && l < 60 && s.vx * to.x + s.vy * to.y + s.vz * to.z < 0)
        s.prey = null;
      s.vx = (d.x / n) * v;
      s.vy = (d.y / n) * v;
      s.vz = (d.z / n) * v;
    },
    step(dt: number) {
      const own = t.car(),
        up = airborne(own);
      if (left < flares && (refill -= dt) <= 0) {
        left++;
        refill = 14;
      }
      lock = undefined;
      if (own?.craft === "jet") {
        const n = nose(own);
        let best = 0.93;
        for (const c of cars) {
          if (c === own || !prey(c)) continue;
          const l = gap(c, own);
          if (l > 280 || l < 12) continue;
          const on =
            ((c.x - own.x) * n.x + (c.y - own.y) * n.y + (c.z - own.z) * n.z) /
            l;
          if (on > best) {
            best = on;
            lock = c;
          }
        }
      }
      if (own?.load) carry(own, dt);
      // Jets start at four stars, one after the other.
      if (law.stars >= 4 && up && p.y > 20 && (wait -= dt) <= 0) {
        wait = 9;
        const n = cars.filter((c) => c.driver && c.kind === "plane").length;
        if (n < (t.few || law.stars < 5 ? 1 : 2)) {
          const a = p.yaw + (t.random() - 0.5) * 1.6;
          t.make({
            kind: "plane",
            craft: "jet",
            driver: "army",
            crew: 1,
            x: p.x + Math.sin(a) * 210,
            y: p.y + 30,
            z: p.z + Math.cos(a) * 210,
            yaw: a,
            hp: 170,
            idle: 3.5,
          }).v.speed = 60;
          t.say("Jets! They carry missiles.", 3);
        }
      }
      const afloat = own?.kind === "boat" || (!own && p.y < sea - 0.5);
      if (law.stars > 1 && afloat && (boats -= dt) <= 0) {
        boats = 5;
        const n = cars.filter((c) => c.driver && c.kind === "boat").length;
        if (n < Math.min(t.few ? 1 : 2, law.stars - 1))
          for (let i = 0; i < 12; i++) {
            const a = t.random() * Math.PI * 2,
              x = p.x + Math.sin(a) * 105,
              z = p.z + Math.cos(a) * 105;
            if (bed(x, z) > -5 || t.blocked(x, z, sea, 5, 3)) continue;
            t.make({
              kind: "boat",
              craft: "patrol",
              driver: "police",
              crew: 2,
              x,
              y: sea,
              z,
              yaw: a,
            });
            break;
          }
      }
    },
    fresh() {
      left = flares;
    },
  };
  // --- the hook ---
  function hook(c: Car): boolean {
    if (c.load) {
      c.load.vx = c.vx;
      c.load.vz = c.vz;
      c.load.vy = Math.min(0, c.vy);
      c.load.hung = false;
      c.load = undefined;
      t.sound("ride");
      return true;
    }
    const below = cars
      .filter(
        (q) =>
          q !== c &&
          !q.dead &&
          !q.crew &&
          !airborne(q) &&
          q.kind !== "tank" &&
          c.y - q.y < 13 &&
          c.y - q.y > 2 &&
          far(q, c) < 6,
      )
      .sort((a, b) => far(a, c) - far(b, c))[0];
    if (!below) {
      t.say("Hover right above an empty car or boat.", 3);
      return false;
    }
    c.load = below;
    below.hung = true;
    below.driver = undefined;
    t.sound("ride");
    t.say("Hooked. The same button lets go.", 3);
    return true;
  }
  function carry(c: Car, dt: number) {
    const q = c.load!;
    if (q.dead || !cars.includes(q)) {
      q.hung = false;
      return void (c.load = undefined);
    }
    // It swings a little behind the helicopter.
    const k = Math.min(1, dt * 3.2),
      floor = t.ground(q.x, q.z, q.y);
    q.x += c.vx * dt + (c.x - c.vx * 0.12 - q.x) * k;
    q.z += c.vz * dt + (c.z - c.vz * 0.12 - q.z) * k;
    q.y = Math.max(floor, q.y + (c.y - 6.5 - q.y) * k);
    q.yaw += turned(q.yaw, c.yaw) * k * 0.4;
    q.vx = q.vz = q.vy = 0;
    q.v.speed = 0;
  }
}
export type { Craft };
