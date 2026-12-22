import { molten } from "./eruption";
import { caldera, height, ramp } from "./geo";
import type { Block } from "./types";

// Ride from the rim of Ember Peak to the valley ahead of a lava front.
export const rides = [
  { name: "Raptor", run: 15.4, sprint: 21, hp: 70, jump: 8.6 },
  { name: "Runner", run: 14.6, sprint: 19.5, hp: 100, jump: 8.2 },
  { name: "Stegosaurus", run: 14, sprint: 17.4, hp: 170, jump: 7.4 },
] as const;
export const begin = caldera.x + 230,
  end = caldera.x + 2190,
  half = 30;
export type Hazard = {
  kind: "crack" | "rock" | "log";
  x: number;
  z: number;
  r: number;
  hit?: boolean;
};
export type Bomb = { x: number; z: number; t: number; life: number };
const land = (x: number, z: number) => height("earth", x, z);
export function hazards(random: () => number) {
  const list: Hazard[] = [];
  for (let x = begin + 70; x < end - 40;) {
    const u = random();
    if (u < 0.36)
      list.push({ kind: "crack", x, z: 0, r: 1.5 + random() * 0.7 });
    else if (u < 0.62)
      list.push({ kind: "log", x, z: random() * 12 - 6, r: 0.55 });
    else {
      // Leave an opening at least five metres wide.
      const gap = random() * 12 - 6;
      for (let z = -13; z <= 13; z += 3.6)
        if (Math.abs(z - gap) > 4.4 && random() < 0.75)
          list.push({
            kind: "rock",
            x: x + random() * 5 - 2.5,
            z: z + random() - 0.5,
            r: 0.9 + random() * 0.8,
          });
    }
    x += 27 + random() * 17;
  }
  return list;
}
export function escape(
  i: number,
  random = Math.random,
  cue: (e: string) => void = () => {},
) {
  const ride = rides[i],
    list = hazards(random),
    bombs: Bomb[] = [];
  const s = {
    x: begin as number,
    z: 0,
    lift: 0,
    vy: 0,
    lean: 0,
    speed: 0,
    stamina: 1,
    hp: ride.hp as number,
    front: begin - 62,
    stumble: 0,
    time: 0,
    burning: false,
    flash: 0,
    done: false,
    won: false,
    why: "",
  };
  let next = 6;
  function hurt(n: number) {
    s.hp = Math.max(0, s.hp - n);
    s.flash = 0.5;
    s.stumble = 0.9;
    cue("hurt");
  }
  function step(
    dt: number,
    forward: number,
    right: number,
    jump: boolean,
    blocks: Block[] = [],
  ) {
    if (s.done) return;
    s.time += dt;
    const air = s.lift > 0 || s.vy > 0;
    if (jump && !air) {
      s.vy = ride.jump;
      cue("jump");
    }
    const sprint = forward > 0.3 && s.stamina > 0;
    s.stamina = Math.min(
      1,
      Math.max(0, s.stamina + dt * (sprint ? -0.2 : 0.11)),
    );
    const grade = (land(s.x + 3, s.z) - land(s.x - 3, s.z)) / 6;
    const goal =
      (sprint ? ride.sprint : ride.run * (forward < -0.3 ? 0.6 : 1)) *
      (1 - Math.max(-0.25, Math.min(0.4, grade)) * 0.3) *
      (s.stumble > 0 ? 0.45 : 1);
    s.speed += Math.max(-16 * dt, Math.min(11 * dt, goal - s.speed));
    s.stumble = Math.max(0, s.stumble - dt);
    s.flash = Math.max(0, s.flash - dt);
    s.lean += (right * 0.55 - s.lean) * Math.min(1, dt * 7);
    const x = s.x + s.speed * Math.cos(s.lean) * dt,
      z = Math.max(
        -half,
        Math.min(half, s.z + s.speed * Math.sin(s.lean) * dt),
      );
    // Trees beyond the lava fields stop a rider like any other obstacle.
    const tree = blocks.some(
      (b) =>
        Math.abs(b.x - x) < b.w / 2 + 0.6 && Math.abs(b.z - z) < b.d / 2 + 0.6,
    );
    if (tree) {
      if (s.stumble <= 0) hurt(12);
      s.z += (s.z > 0 ? -1 : 1) * 5 * dt;
      s.speed = Math.min(s.speed, 5);
    } else {
      s.x = x;
      s.z = z;
    }
    if (air || s.vy > 0) {
      s.vy -= 18 * dt;
      s.lift += s.vy * dt;
      if (s.lift <= 0) s.lift = s.vy = 0;
    }
    for (const a of list) {
      if (a.hit || Math.abs(a.x - s.x) > 5) continue;
      if (a.kind === "crack") {
        if (s.lift < 0.25 && Math.abs(a.x - s.x) < a.r) {
          a.hit = true;
          hurt(26);
          // The animal scrambles out by itself.
          s.vy = 6;
        }
      } else if (a.kind === "log") {
        if (
          s.lift < 0.75 &&
          Math.abs(a.x - s.x) < 0.8 &&
          Math.abs(a.z - s.z) < 5
        ) {
          a.hit = true;
          hurt(14);
        }
      } else if (
        s.lift < a.r * 1.1 &&
        Math.hypot(a.x - s.x, a.z - s.z) < a.r + 0.55
      ) {
        a.hit = true;
        hurt(16);
      }
    }
    if ((next -= dt) <= 0) {
      const u = (s.x - begin) / (end - begin);
      next = 2.5 - 1.3 * u + random() * 0.9;
      bombs.push({
        x: s.x + s.speed * 1.9 + random() * 8 - 4,
        z: Math.max(-half, Math.min(half, s.z + random() * 11 - 5.5)),
        t: 1.9,
        life: 1.2,
      });
      cue("bomb");
    }
    for (let k = bombs.length - 1; k >= 0; k--) {
      const b = bombs[k],
        falling = b.t > 0;
      b.t -= dt;
      if (falling && b.t <= 0) {
        cue("blast");
        if (Math.hypot(b.x - s.x, b.z - s.z) < 3.1 && s.lift < 2.5) hurt(20);
      }
      if (b.t < -b.life) bombs.splice(k, 1);
    }
    s.burning = s.lift < 0.16 && molten(s.x, s.z, 1);
    if (s.burning) {
      s.hp = Math.max(0, s.hp - dt * 34);
      s.flash = Math.max(s.flash, 0.2);
    } else if (s.stumble <= 0) s.hp = Math.min(ride.hp, s.hp + dt * 1.2);
    // The front speeds up as the slope empties and never falls far behind.
    const gap = s.x - s.front;
    s.front +=
      dt *
      ramp(1, 5, s.time) *
      (12.6 + 1.9 * ramp(begin, end, s.x) + Math.max(0, gap - 70) * 0.12);
    if (s.front >= s.x - 0.6) {
      s.done = true;
      s.why = "The lava caught up";
    } else if (s.hp <= 0) {
      s.done = true;
      s.why = "Your " + ride.name.toLowerCase() + " could not go on";
    } else if (s.x >= end) s.done = s.won = true;
  }
  return { state: s, ride, hazards: list, bombs, step };
}
