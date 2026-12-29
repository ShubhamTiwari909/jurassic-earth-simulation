// Drag races along one straight street, and drift meets: a minute of sliding
// for points.
import type { Caper } from "./capers";
import type { Spot } from "./crosstown";
import { drive } from "./driving";
import type { Car } from "./heat";
import { factory, tune, type Mods } from "./mods";

export type Meet = {
  name: string;
  line: string;
  at: Spot;
  yaw: number;
  pay: number;
  stake: number;
  // The car in the other lane, or the points to reach.
  rival?: { who: string; model: number; paint: number; mods: Mods };
  points?: number;
};
export const quarter = 402;
const strip = { at: { x: -195, z: 205 }, yaw: -Math.PI / 2 },
  parts = (engine: number, tyres: number) => ({
    ...factory(),
    engine,
    tyres,
    glow: 1 + (engine % 4),
  });
// Every won race brings the next one to the line.
export const drags: Meet[] = [
  {
    name: "Drag: Pilar’s cousin",
    line: "A family car and a lot of talk.",
    ...strip,
    stake: 50,
    pay: 250,
    rival: {
      who: "Pilar’s cousin",
      model: 7,
      paint: 0x2f6fb0,
      mods: parts(1, 0),
    },
  },
  {
    name: "Drag: Lantern",
    line: "A V8 that somebody has worked on.",
    ...strip,
    stake: 150,
    pay: 700,
    rival: { who: "Lantern", model: 5, paint: 0xe07b1a, mods: parts(1, 1) },
  },
  {
    name: "Drag: The Quiet One",
    line: "A Zephyr with everything in it. Bring something fast.",
    ...strip,
    stake: 400,
    pay: 2500,
    rival: {
      who: "The Quiet One",
      model: 6,
      paint: 0x111317,
      mods: parts(3, 1),
    },
  },
];
export const drifts: Meet[] = [
  {
    name: "Drift: Four Lights",
    line: "Hold the gas, steer and tap Space to slide.",
    at: { x: -305, z: 60 },
    yaw: 0,
    stake: 0,
    pay: 300,
    points: 1500,
  },
  {
    name: "Drift: Dockside",
    line: "One long slide is worth more than three short ones.",
    at: { x: -495, z: -240 },
    yaw: 0,
    stake: 0,
    pay: 600,
    points: 3500,
  },
  {
    name: "Drift: Hill Crown",
    line: "Link the bends and do not touch the walls.",
    at: { x: 105, z: -540 },
    yaw: Math.PI,
    stake: 0,
    pay: 1200,
    points: 7000,
  },
];
export const meets = [...drags, ...drifts];
export const minute = 60,
  reach = 190,
  most = 5;
const f = (yaw: number) => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });
export const goalOf = (m: Meet): Spot => {
  const d = f(m.yaw);
  return { x: m.at.x + d.x * quarter, z: m.at.z + d.z * quarter };
};
export const met = (m: Meet): Caper => ({
  name: m.name,
  from: m.rival ? "Pilar" : "The crowd",
  brief: m.line,
  at: m.at,
  pay: m.pay,
  steps: m.rival
    ? [{ text: "Quarter mile", go: goalOf(m), r: 60 }]
    : [{ text: "Slide", limit: minute + 4 }],
});
type World = {
  cars: Car[];
  p: Spot;
  make: (o: Partial<Car> & Spot) => Car;
  around: (c: Car) => Parameters<typeof drive>[8];
  rain: () => number;
  sound: (name: string) => void;
  say: (text: string, seconds?: number) => void;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export function meeting(t: World) {
  let now:
    | {
        i: number;
        // Seconds to green, and the time since.
        left: number;
        t: number;
        rival?: Car;
        // When each of them came in.
        mine?: number;
        theirs?: number;
        // Gas before green lets the wheels spin.
        early: boolean;
        started: boolean;
        spin: number;
        score: number;
        chain: number;
        times: number;
        slid: number;
        // How far round the chain has gone, and the last heading.
        round: number;
        yaw: number;
        calm: number;
      }
    | undefined;
  const run = (c: Spot, m: Meet) => {
    const d = f(m.yaw);
    return (c.x - m.at.x) * d.x + (c.z - m.at.z) * d.z;
  };
  function clear() {
    now!.chain = now!.slid = now!.round = 0;
    now!.times = 1;
  }
  function bank() {
    if (!now || !now.chain) return;
    now.score += Math.round(now.chain * now.times);
    clear();
  }
  return {
    get now() {
      return now;
    },
    get red() {
      return !!now && now.left > 0;
    },
    start(i: number, car: Car) {
      const m = meets[i],
        d = f(m.yaw);
      for (let k = t.cars.length - 1; k >= 0; k--) {
        const c = t.cars[k],
          ahead = run(c, m);
        if (
          c !== car &&
          !c.tag &&
          (far(c, m.at) < 24 ||
            (m.rival &&
              ahead > -12 &&
              ahead < quarter + 60 &&
              Math.abs((c.x - m.at.x) * d.z - (c.z - m.at.z) * d.x + 5) < 11))
        )
          t.cars.splice(k, 1);
      }
      Object.assign(car, m.at, { y: 0, yaw: m.yaw, vx: 0, vz: 0 });
      Object.assign(car.v, { speed: 0, steer: 0, slip: 0, nitro: 1 });
      now = {
        i,
        left: 3,
        t: 0,
        early: false,
        started: false,
        spin: 0,
        score: 0,
        chain: 0,
        times: 1,
        slid: 0,
        round: 0,
        yaw: m.yaw,
        calm: 0,
        rival:
          m.rival &&
          t.make({
            // The lane on the left.
            x: m.at.x + d.z * 9.4,
            z: m.at.z - d.x * 9.4,
            yaw: m.yaw,
            model: m.rival.model,
            paint: m.rival.paint,
            mods: m.rival.mods,
            driver: "races",
            crew: 1,
            tag: "rival",
            hp: 400,
          }),
      };
    },
    end() {
      const c = now?.rival;
      if (c?.tag === "rival") {
        c.tag = undefined;
        if (c.driver === "races") c.driver = undefined;
        if (far(c, t.p) > 70 && t.cars.includes(c))
          t.cars.splice(t.cars.indexOf(c), 1);
      }
      now = undefined;
    },
    // How much of the gas reaches the road.
    gas(forward: number, dt: number) {
      if (!now) return forward;
      if (now.left > 0) {
        now.early = forward > 0 && now.left < 0.6;
        return forward;
      }
      if (!now.started && forward > 0) {
        now.started = true;
        if (meets[now.i].rival) {
          if (now.early) {
            now.spin = 0.9;
            t.say("Too early: the wheels spin.", 2);
          } else if (now.t < 0.35) t.say("Perfect start!", 2);
        }
      }
      if (now.spin <= 0 || forward <= 0) return forward;
      now.spin -= dt;
      return forward * 0.25;
    },
    // Tells how it ended, once it has.
    step(
      dt: number,
      car: Car | undefined,
    ): "won" | "lost" | "left" | undefined {
      if (!now) return;
      const m = meets[now.i];
      if (now.left > 0) {
        const n = Math.ceil(now.left);
        now.left -= dt;
        const next = Math.ceil(now.left);
        if (next !== n) {
          t.sound(next > 0 ? "tick" : "gate");
          t.say(next > 0 ? String(next) : "Go!", 1.2);
        }
        return;
      }
      now.t += dt;
      if (m.rival) {
        const c = now.rival!;
        if (now.theirs === undefined && !c.dead && run(c, m) >= quarter)
          now.theirs = now.t;
        if (now.mine === undefined && car && run(car, m) >= quarter)
          now.mine = now.t;
        if (now.mine !== undefined)
          return now.theirs === undefined || now.mine <= now.theirs
            ? "won"
            : "lost";
        if (now.t > 60) return "lost";
        return;
      }
      if (far(m.at, t.p) > reach) return "left";
      if (car) {
        const { v } = car,
          speed = Math.abs(v.speed),
          slides = v.skid > 0.12 && speed > 7;
        if (v.impact > 5) {
          if (now.chain > 60) t.say("The chain is broken.", 2);
          clear();
        } else if (
          slides &&
          // Circles on one spot get boring after the second.
          Math.abs(
            (now.round += Math.atan2(
              Math.sin(car.yaw - now.yaw),
              Math.cos(car.yaw - now.yaw),
            )),
          ) < 13
        ) {
          now.calm = 0;
          now.slid += dt;
          now.chain += speed * (0.5 + Math.abs(v.slip)) * dt * 6;
          now.times = Math.min(most, 1 + Math.floor(now.slid / 1.6));
        } else if ((now.calm += dt) > 1.4) bank();
        now.yaw = car.yaw;
      }
      if (now.t < minute) return;
      bank();
      return now.score >= m.points! ? "won" : "lost";
    },
    pilot(c: Car, dt: number) {
      if (!now) return;
      const m = meets[now.i],
        d = f(m.yaw),
        on = now.left <= -0 && now.t > 0.25,
        over = run(c, m) > quarter + 15,
        // Metres beside its own lane, to the right.
        off =
          -(c.x - m.at.x - d.z * 9.4) * d.z + (c.z - m.at.z + d.x * 9.4) * d.x,
        turn = Math.atan2(Math.sin(c.yaw - m.yaw), Math.cos(c.yaw - m.yaw));
      drive(
        c,
        c.model,
        c.v,
        on && !over ? 1 : 0,
        on ? Math.max(-1, Math.min(1, turn * 3 - off * 0.12)) : 0,
        over || !on,
        t.rain(),
        dt,
        t.around(c),
        false,
        false,
        false,
        true,
        tune(c.mods),
      );
    },
    // The line at the top of the screen.
    text() {
      if (!now) return;
      const m = meets[now.i];
      if (m.rival) {
        const lead = run(t.p, m) - run(now.rival!, m);
        return (
          m.rival.who +
          (now.t < 1
            ? ""
            : lead >= 0
              ? " · " + Math.round(lead) + " m behind you"
              : " · " + Math.round(-lead) + " m ahead")
        );
      }
      return (
        now.score.toLocaleString("en-US") +
        " of " +
        m.points!.toLocaleString("en-US") +
        (now.chain > 1
          ? " · +" + Math.round(now.chain) + " × " + now.times
          : "")
      );
    },
  };
}
