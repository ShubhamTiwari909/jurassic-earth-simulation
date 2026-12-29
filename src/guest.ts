// The second player: a friend with a controller, in the same city and at the
// same time. Shares the purse, the guns and the stars of the first one.
import type { Spot } from "./crosstown";
import { ours } from "./gangs";
import { weapons } from "./gear";
import type { Car, Person, Point } from "./heat";
import { places } from "./squad";

export type Turn = {
  forward: number;
  right: number;
  up: boolean;
  down: boolean;
  run: boolean;
  fire: boolean;
  aim: boolean;
  boost: boolean;
  // Held as long as the button is.
  use: boolean;
  next: boolean;
  yaw: number;
  pitch: number;
  // What the middle of the second picture covers.
  line?: { from: Point; dir: Point };
};
export const still: Turn = {
  forward: 0,
  right: 0,
  up: false,
  down: false,
  run: false,
  fire: false,
  aim: false,
  boost: false,
  use: false,
  next: false,
  yaw: 0,
  pitch: 0,
};
export const called = "Player 2",
  sturdy = 170,
  // Metres between the two before the second one is brought along.
  leash = 185,
  // Seconds on the ground without help.
  nap = 14;
// Guns the second player can hold, if the first one owns them.
export const arms = [0, 4, 1, 2];
type Reach = { car?: Car; kind: Car["kind"]; take: () => Car };
type Host = {
  p: Spot & { y: number; yaw: number; swim: boolean; canopy: boolean };
  people: Person[];
  cars: Car[];
  car: () => Car | undefined;
  // How many of the crew ride along.
  riders: () => number;
  owned: (gun: number) => boolean;
  // Somebody new on the street.
  person: (x: number, z: number, extra: Partial<Person>) => Person;
  walk: (q: Person, dx: number, dz: number) => number;
  ground: (x: number, z: number, y: number) => number;
  // Whether somebody is in deep water. Only the first player swims.
  sunk: (q: Spot & { y: number }) => boolean;
  // A free place next to a car.
  beside: (c: Car) => { x: number; y: number; z: number };
  // Whoever sits in a car has to go. The city takes note.
  evict: (c: Car) => void;
  // A car, or one of the traffic that becomes one.
  close: (q: Spot & { y: number }) => Reach | undefined;
  wheel: (c: Car, input: Turn, dt: number) => void;
  size: (c: Car) => { w: number; d: number };
  shoot: (
    from: Point,
    line: { from: Point; dir: Point },
    gun: number,
    wide: number,
    self?: Car,
  ) => void;
  // Behind the first player, on the way they came.
  behind: () => (Spot & { yaw: number }) | undefined;
  airborne: (c: Car) => boolean;
  racing: () => boolean;
  say: (text: string, seconds?: number) => void;
  sound: (name: string, gun?: number, at?: Spot) => void;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
export function guest(t: Host) {
  const { p } = t;
  let q: Person | undefined,
    car: Car | undefined,
    vy = 0,
    cool = 0,
    gun = 0,
    loading = 0,
    apart = 0,
    calm = 0,
    felt = 0,
    used = false,
    swapped = false,
    text = "",
    until = 0,
    clock = 0;
  const mag = weapons.map((w) => w.mag);
  const tell = (s: string, seconds = 3) => {
    text = s;
    until = clock + seconds;
  };
  const seated = () => q?.seat !== undefined && !car;
  function up(hp = sturdy * 0.6) {
    Object.assign(q!, { state: "fight", hp, age: 0, aim: 0 });
    calm = 0;
  }
  // Out of any car, onto the street.
  function out(c: Car | undefined) {
    if (!q) return;
    if (c) Object.assign(q, t.beside(c));
    if (car) car.crew = 0;
    q.seat = undefined;
    q.speed = vy = 0;
    car = undefined;
  }
  // Next to the first player, or into their car.
  function join() {
    if (!q) return;
    apart = 0;
    const c = t.car();
    if (c && !car && t.riders() < places(c)) {
      q.seat = 3;
      return tell("You ride along.");
    }
    if (c && t.airborne(c)) return;
    const at = t.behind();
    if (car && at) {
      Object.assign(car, { x: at.x, z: at.z, yaw: at.yaw, vx: 0, vz: 0 });
      car.y = t.ground(at.x, at.z, p.y + 2);
      car.v.speed = c ? Math.max(0, c.v.speed * 0.9) : 0;
      car.v.steer = 0;
      return tell("Back with Player 1");
    }
    if (car) out(undefined);
    const side = at ?? p;
    Object.assign(q, { x: side.x, y: p.y, z: side.z });
    q.y = t.ground(q.x, q.z, p.y + 0.5);
    // Beside them, if they have not moved yet.
    if (!at) {
      const k = Math.cos(p.yaw) * 1.5,
        s = Math.sin(p.yaw) * 1.5;
      if (t.walk(q, k, -s) < 1) t.walk(q, -k, s);
    }
    vy = 0;
    tell("Back with Player 1");
  }
  function use() {
    if (!q) return;
    if (car) {
      if (t.racing()) return tell("Not in the middle of a race.");
      if (Math.abs(car.v.speed) > 9) return tell("Slow down first.");
      return out(car);
    }
    const c = t.car();
    if (seated()) {
      if (
        c &&
        (Math.abs(c.v.speed) > 6 ||
          (t.airborne(c) && c.y > t.ground(c.x, c.z, c.y) + 1))
      )
        return tell("Not at this speed.");
      return out(c);
    }
    const near = t.close(q);
    if (near?.car && near.car === c) {
      if (t.riders() >= places(c)) return tell("No seat is free.");
      q.seat = 3;
      return t.sound("gate", 0, c);
    }
    if (near && (near.kind === "car" || near.kind === "jeep")) {
      car = near.take();
      t.evict(car);
      Object.assign(car, { crew: 1, driver: undefined, hold: undefined });
      q.seat = 0;
      return t.sound("motor", 0, car);
    }
    load();
  }
  function load() {
    if (loading > 0 || mag[gun] >= weapons[gun].mag) return;
    loading = gun === 2 ? 1.5 : weapons[gun].load;
    t.sound("reload", gun, q);
  }
  function swap() {
    const mine = arms.filter((g) => t.owned(g));
    gun = mine[(mine.indexOf(gun) + 1) % mine.length] ?? 0;
    loading = 0;
    t.sound("loaded", gun, q);
  }
  function fire(input: Turn) {
    if (!q || cool > 0 || loading > 0) return;
    // Drivers use the short guns only.
    const id = q.seat !== undefined && gun !== 4 ? 0 : gun,
      w = weapons[id];
    if (mag[id] < 1) {
      loading = id === 2 ? 1.5 : w.load;
      return t.sound("reload", id, q);
    }
    mag[id]--;
    cool = w.interval;
    const from = {
        x: q.x,
        y: q.y + (q.seat === undefined ? 1.25 : 1.1),
        z: q.z,
      },
      flat = Math.cos(input.pitch),
      line = input.line ?? {
        from: { ...from, y: q.y + 1.52 },
        dir: {
          x: -Math.sin(input.yaw) * flat,
          y: Math.sin(input.pitch),
          z: -Math.cos(input.yaw) * flat,
        },
      };
    t.shoot(
      from,
      line,
      id,
      input.aim ? 0.3 : q.seat !== undefined ? 1.8 : 1,
      car ?? (seated() ? t.car() : undefined),
    );
  }
  function foot(dt: number, input: Turn) {
    const o = q!,
      l = Math.max(1, Math.hypot(input.forward, input.right)),
      s = Math.sin(input.yaw),
      k = Math.cos(input.yaw),
      floor = t.ground(o.x, o.z, o.y),
      standing = o.y <= floor + 0.02,
      v = input.aim ? 2.2 : input.run ? 6.6 : 3.9,
      dx = ((input.right * k - input.forward * s) / l) * v * dt,
      dz = ((-input.right * s - input.forward * k) / l) * v * dt,
      went = t.walk(o, dx, dz);
    o.speed += (went / Math.max(dt, 1e-3) - o.speed) * Math.min(1, dt * 12);
    o.phase += o.speed * dt * (o.speed > 2.4 ? 2.3 : 3.1);
    // Faces where it goes, or where it aims.
    const face =
      input.aim || input.fire || o.speed < 0.5
        ? input.yaw
        : Math.atan2(-dx, -dz);
    o.yaw += turn(o.yaw, face) * Math.min(1, dt * 11);
    if (standing && input.up && vy <= 0) {
      vy = 5.8;
      t.sound("jump", 0, o);
    }
    vy -= 14 * dt;
    const from = o.y;
    o.y += vy * dt;
    const under = t.ground(o.x, o.z, o.y + Math.max(0, -vy * dt));
    if (standing && vy < 0 && vy > -1 && under < from && from - under < 0.2)
      o.y = under;
    if (o.y > under) return;
    if (vy < -13) hurt((-vy - 12) * 8);
    o.y = under;
    vy = 0;
  }
  function hurt(n: number) {
    if (!q || q.state === "down") return;
    q.hp -= n;
    calm = 0;
    if (q.hp > 0) return;
    q.state = "down";
    q.age = 0;
  }
  // The seat of a passenger, or of the driver.
  function sit(c: Car, seat: number) {
    const s = Math.sin(c.yaw),
      k = Math.cos(c.yaw),
      m = seat % 2 ? 1 : -1,
      side = t.size(c).w * 0.2,
      o = seat > 2 ? 0.9 : 0.1;
    Object.assign(q!, {
      x: c.x + k * m * side + s * o,
      y: c.y,
      z: c.z - s * m * side + k * o,
      speed: 0,
    });
  }
  return {
    get body() {
      return q;
    },
    get car() {
      return car;
    },
    get riding() {
      return seated();
    },
    get text() {
      return clock < until ? text : "";
    },
    get gun() {
      return q && q.seat !== undefined && gun !== 4 ? 0 : gun;
    },
    get rounds() {
      return loading > 0 ? undefined : mag[this.gun];
    },
    get apart() {
      return apart;
    },
    tell,
    // What the button does right now.
    get label() {
      if (!q || q.state === "down") return "";
      if (car || seated()) return "Get out";
      const near = t.close(q);
      if (!near) return "";
      return near.car && near.car === t.car()
        ? "Ride along"
        : near.kind === "car" || near.kind === "jeep"
          ? "Take the wheel"
          : "";
    },
    start() {
      if (q) return;
      q = t.person(p.x, p.z, {
        gang: ours,
        mate: called,
        guest: true,
        state: "fight",
        hp: sturdy,
      });
      q.y = p.y;
      gun = 0;
      vy = 0;
      join();
      tell("Welcome to Crosstown", 4);
    },
    end() {
      if (!q) return;
      if (car) car.crew = 0;
      const i = t.people.indexOf(q);
      if (i >= 0) t.people.splice(i, 1);
      q = car = undefined;
    },
    // Help from the first player.
    help() {
      if (!q || q.state !== "down" || t.car() || far(q, p) > 2.2) return;
      return {
        label: "Help " + called + " up",
        run: () => {
          up();
          t.say("“Thanks. Right behind you.”", 3);
        },
      };
    },
    step(dt: number, input: Turn) {
      clock += dt;
      if (!q) return;
      // A new start of the first player may have cleared the street.
      if (!t.people.includes(q)) t.people.push(q);
      q.age += dt;
      // Every hit puts off getting better.
      if (q.hp < felt) calm = 0;
      felt = q.hp;
      cool -= dt;
      calm += dt;
      if (loading > 0 && (loading -= dt) <= 0) {
        loading = 0;
        mag[gun] = weapons[gun].mag;
        if (q.seat !== undefined) mag[0] = weapons[0].mag;
        t.sound("loaded", gun, q);
      }
      const pressed = input.use && !used,
        next = input.next && !swapped;
      used = input.use;
      swapped = input.next;
      const theirs = t.car();
      if (car && (car.dead || !t.cars.includes(car))) {
        const wreck = car;
        out(wreck);
        if (wreck.dead) hurt(70);
      }
      if (seated() && !theirs) {
        q.seat = undefined;
        Object.assign(q, { x: p.x, y: p.y, z: p.z });
      }
      if (q.state === "down") {
        q.speed = 0;
        // Nobody lies around for long.
        if (q.age > nap) up(sturdy * 0.4);
        else if (far(q, p) > leash) {
          up(sturdy * 0.4);
          join();
        }
        return;
      }
      if (calm > 6 && q.hp < sturdy) q.hp = Math.min(sturdy, q.hp + dt * 7);
      if (next) swap();
      if (pressed) use();
      const on = car ?? (seated() ? t.car() : undefined);
      q.aim = Math.max(
        0,
        Math.min(1, q.aim + dt * (input.aim || input.fire ? 6 : -4)),
      );
      q.long = gun > 0 && q.seat === undefined;
      q.look = input.pitch;
      if (car) {
        t.wheel(car, input, dt);
        sit(car, 0);
        q.yaw = q.aim > 0.05 ? input.yaw : car.yaw;
      } else if (on) {
        sit(on, q.seat!);
        q.yaw = q.aim > 0.05 ? input.yaw : on.yaw;
      } else {
        foot(dt, input);
        if (t.sunk(q)) {
          join();
          tell("Fished out of the water");
        }
      }
      if (input.fire) fire(input);
      // Two people on one screen stay in one part of the city.
      const d = far(q, p);
      // Nobody can follow a plane without a free seat.
      const alone =
        !!theirs && t.airborne(theirs) && t.riders() >= places(theirs);
      if (!alone && !seated() && (d > leash || Math.abs(q.y - p.y) > 60)) {
        if (!apart) tell("Too far away. You are brought back.", 2.5);
        if ((apart += dt) > 2.5) join();
      } else apart = 0;
    },
    hurt,
  };
}
export type Guest = ReturnType<typeof guest>;
