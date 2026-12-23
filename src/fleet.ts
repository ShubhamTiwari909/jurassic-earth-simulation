import {
  type Maneuver,
  corner,
  enterTurn,
  changeLane,
  moveAlong,
  planExit,
} from "./maneuvers";
import { cityBounds } from "./metro";
import { models } from "./driving";
import type { Block } from "./types";
export type RoadUser = Block &
  Maneuver & {
    vertical: boolean;
    sign: number;
    model: number;
    speed: number;
    braking?: boolean;
    axis: number;
  };
// Keep a clearance interval after amber for vehicles committed to the junction.
export function signal(t: number, vertical: boolean) {
  const phase = (t + (vertical ? 0 : 15)) % 30;
  return phase < 10 ? "green" : phase < 13 ? "amber" : "red";
}
export function fleet(x: number, z: number, existing: RoadUser[] = []) {
  const local = existing.filter(
    (b) => Math.max(Math.abs(b.x - x), Math.abs(b.z - z)) < 240,
  );
  const retained = local.slice();
  for (const vertical of [true, false]) {
    const center = vertical ? x : z,
      along = vertical ? z : x;
    for (
      let axis = Math.ceil((center - 220) / 100) * 100;
      axis <= center + 220;
      axis += 100
    ) {
      if (!axis || Math.abs(axis) >= (vertical ? cityBounds.x : cityBounds.z))
        continue;
      for (const sign of [-1, 1]) {
        const lane = axis + sign * (vertical ? -2.25 : 2.25);
        for (
          let n = Math.floor((along - 220) / 100);
          n <= (along + 220) / 100;
          n++
        ) {
          const seed = Math.abs(7 * n + axis / 100 + sign);
          const u = n * 100 + 30 + (seed % 4) * 11;
          if (
            Math.abs(u) >= (vertical ? cityBounds.z : cityBounds.x) ||
            Math.abs(u - along) > 220 ||
            (Math.abs(u - along) < 10 && Math.abs(lane - center) < 5)
          )
            continue;
          const key = vertical ? "z" : "x";
          if (
            retained.length &&
            (u - along) * sign > -145 &&
            retained.some(
              (b) =>
                b.axis === axis && b.vertical === vertical && b.sign === sign,
            )
          )
            continue;
          if (
            local.some(
              (b) =>
                b.axis === axis &&
                b.vertical === vertical &&
                b.sign === sign &&
                Math.abs(b[key] - u) < 65,
            )
          )
            continue;
          // Cabs, patrol cars and a rare sports car mix with the usual ones.
          const mix = (n * 13 + axis / 20 + sign * 5) & 7,
            model =
              seed % 5 === 0
                ? [0, 7, 5, 7, 0, 8, 6, 7][mix]
                : seed % 5 === 1
                  ? [1, 1, 7, 1, 8, 1, 5, 1][mix]
                  : seed % 5,
            { w, d, h } =
              model === 4
                ? { w: 2.6, d: 10, h: 3.2 }
                : { ...models[model], h: 1.8 };
          local.push({
            axis,
            vertical,
            sign,
            model,
            speed: 8,
            x: vertical ? lane : u,
            z: vertical ? u : lane,
            w: vertical ? w : d,
            d: vertical ? d : w,
            h,
          });
        }
      }
    }
  }
  return local;
}
export function advanceFleet(
  vehicles: RoadUser[],
  p: Block,
  dt: number,
  obstacles: Block[],
  time: number,
) {
  const hazards = [p, ...obstacles];
  for (const b of vehicles) {
    if (b.turn) {
      corner(b, dt, vehicles, hazards);
      continue;
    }
    const key = b.vertical ? "z" : "x",
      side = b.vertical ? "x" : "z",
      length = b.vertical ? "d" : "w",
      width = b.vertical ? "w" : "d";
    const nose = b[length] / 2;
    let gap = Infinity;
    const ahead = 100 - ((((b[key] * b.sign) % 100) + 100) % 100);
    const cross = Math.round((b[key] + b.sign * ahead) / 100) * 100;
    changeLane(b, ahead, vehicles, hazards);
    const out =
      ahead <= 39 && ahead >= 9.999
        ? planExit(b, cross, time, vehicles, hazards)
        : 0;
    const light = signal(time, b.vertical);
    const line = ahead - 10 - nose;
    if (
      line >= -0.001 &&
      ((b.plan?.cross === cross && b.plan.hold) ||
        light === "red" ||
        (light === "amber" && line > (b.speed * b.speed) / 9))
    )
      gap = line;
    function check(q: Block) {
      if (Math.abs(q[side] - b[side]) >= (q[width] + b[width]) / 2 + 0.12)
        return;
      const delta = (q[key] - b[key]) * b.sign;
      if (delta > 0) gap = Math.min(gap, delta - nose - q[length] / 2 - 1.5);
    }
    check(p);
    for (const q of obstacles) check(q);
    for (const q of vehicles) {
      if (q === b || Math.abs(q.x - b.x) > 65 || Math.abs(q.z - b.z) > 65)
        continue;
      check(q);
      if (line >= -0.001 && ahead < 35) {
        // Yield to a committed turn and to approaching through traffic on left turns.
        const committed =
          q.vertical === b.vertical &&
          q.axis === b.axis &&
          q.sign !== b.sign &&
          (q[key] - cross) * b.sign > 0 &&
          (q[key] - cross) * b.sign < 10 + q[length] / 2 - 0.001;
        const inside =
          Math.abs(q[side] - b.axis) < 9.95 && Math.abs(q[key] - cross) < 9.95;
        const opposing =
          out === (b.vertical ? b.sign : -b.sign) &&
          q.vertical === b.vertical &&
          q.axis === b.axis &&
          q.sign !== b.sign;
        const approach = (q[key] - cross) * b.sign;
        if (
          ((inside || committed) &&
            (out || q.turn || (q.plan?.out && q.plan.cross === cross))) ||
          (opposing &&
            approach > 0 &&
            approach < Math.max(12, q.speed * 3.2) &&
            !q.plan?.out)
        )
          gap = Math.min(gap, line);
      }
      if (
        q.vertical !== b.vertical &&
        line >= -0.001 &&
        ahead < 35 &&
        Math.abs(q[side] - b.axis) < 8 + q[width] / 2 &&
        Math.abs(q.axis - b[key] - ahead * b.sign) < 0.01
      )
        gap = Math.min(gap, line);
    }
    gap = Math.max(0, gap);
    const target = Math.min(
      out ? Math.sqrt(29 + 7 * Math.max(0, ahead - 10)) : Infinity,
      b.model === 4 ? 10 : 13,
      Math.sqrt(8 * gap),
    );
    b.braking = target < b.speed - 0.1;
    b.speed += Math.max(-6 * dt, Math.min(2.7 * dt, target - b.speed));
    const travel = Math.min(gap, b.speed * dt);
    if (out && ahead - 10 <= travel) {
      moveAlong(b, ahead - 10);
      enterTurn(b, cross, out);
    } else moveAlong(b, travel);
    if (b[key] * b.sign > cityBounds[key] + 8)
      b[key] = -b.sign * (cityBounds[key] + 8);
  }
}
