// A dog that follows, warns and fetches supplies.
import type { Solids } from "./heights";
import type { Infected } from "./outbreak";

type Spot = { x: number; y: number; z: number };
type Cache = Spot & { gun: number; used: boolean; refill: number };
export const kennel = { x: 5.4, y: 0, z: 34 };
export const name = "Biscuit";
export function hound(
  player: Spot & { hp: number; scrap: number; bottles: number },
  world: Solids,
  hooks: {
    cue: (event: string, gun: number) => void;
    enemies: Infected[];
    crates: Cache[];
    // Riding, swimming or climbing, where a dog cannot follow on foot.
    away: () => boolean;
  },
) {
  const dog = {
    ...kennel,
    yaw: Math.PI,
    tame: false,
    mode: "stay" as "stay" | "follow" | "fetch" | "back",
    // Metres a second, for the legs.
    pace: 0,
    // Seconds since the last bark, and the side the danger is on.
    alert: 0,
    side: "",
    carries: false,
    hidden: false,
  };
  let trail: Spot[] = [],
    rest = 25,
    quiet = 0,
    lost = 0,
    goal: Cache | undefined;
  const flat = (a: { x: number; z: number }, b: { x: number; z: number }) =>
    Math.hypot(a.x - b.x, a.z - b.z);
  // A straight walk over level ground with nothing in the way.
  function open(a: Spot, b: Spot) {
    const d = flat(a, b);
    for (let t = 0.6; t < d - 1; t += 0.6) {
      const x = a.x + ((b.x - a.x) * t) / d,
        z = a.z + ((b.z - a.z) * t) / d;
      if (
        Math.abs(world.floor(x, z, a.y) - a.y) > 0.4 ||
        !world.fits(x, z, a.y, 0.8, 0.3)
      )
        return false;
    }
    return true;
  }
  function go(to: Spot, speed: number, dt: number) {
    const d = flat(dog, to),
      s = Math.min(d, speed * dt);
    if (d < 0.02) return;
    dog.x += ((to.x - dog.x) * s) / d;
    dog.z += ((to.z - dog.z) * s) / d;
    const floor = world.floor(dog.x, dog.z, dog.y + 0.5);
    dog.y = Math.abs(floor - dog.y) < 1.2 ? floor : to.y;
    const want = Math.atan2(to.x - dog.x, to.z - dog.z),
      off = Math.atan2(Math.sin(want - dog.yaw), Math.cos(want - dog.yaw));
    dog.yaw += off * Math.min(1, dt * 9);
    dog.pace += (speed - dog.pace) * Math.min(1, dt * 8);
  }
  function warn(dt: number, yaw: number) {
    dog.alert = Math.max(0, dog.alert - dt);
    if ((quiet -= dt) > 0) return;
    quiet = 0.5;
    const fx = -Math.sin(yaw),
      fz = -Math.cos(yaw);
    for (const e of hooks.enemies) {
      const d = flat(e, player);
      if (
        e.hp <= 0 ||
        e.calm ||
        d > 20 ||
        d < 1 ||
        Math.abs((e.y ?? 0) - player.y) > 4
      )
        continue;
      const dx = (e.x - player.x) / d,
        dz = (e.z - player.z) / d;
      // Only what the player cannot see.
      if (dx * fx + dz * fz > 0.35) continue;
      const right = dz * fx - dx * fz;
      dog.side =
        dx * fx + dz * fz < -0.75 ? "behind" : right > 0 ? "right" : "left";
      dog.alert = 2.5;
      quiet = 8;
      hooks.cue("bark", 0);
      return;
    }
  }
  function fetch() {
    const { x, z, y } = player;
    if (Math.abs(y) > 0.6) return;
    if (hooks.enemies.some((e) => e.hp > 0 && !e.calm && flat(e, player) < 14))
      return;
    let near = 45;
    goal = undefined;
    for (const c of hooks.crates) {
      const d = Math.hypot(c.x - x, c.z - z);
      if (
        c.used ||
        !(c.gun === -2 || (c.gun === -1 && player.hp < 75)) ||
        Math.abs(c.y) > 0.6 ||
        d < 6 ||
        d > near ||
        !open(dog, c)
      )
        continue;
      near = d;
      goal = c;
    }
    if (goal) dog.mode = "fetch";
  }
  return {
    dog,
    action() {
      if (
        dog.tame ||
        flat(dog, player) > 2.2 ||
        Math.abs(dog.y - player.y) > 1.5
      )
        return;
      return {
        label: "Befriend " + name,
        run() {
          dog.tame = true;
          dog.mode = "follow";
          hooks.cue("bark", 0);
        },
      };
    },
    update(dt: number, yaw: number) {
      dog.pace *= Math.max(0, 1 - dt * 5);
      if (!dog.tame) return;
      dog.hidden = hooks.away();
      if (dog.hidden) {
        Object.assign(dog, { x: player.x, y: player.y, z: player.z });
        dog.mode = "follow";
        dog.carries = false;
        trail = [];
        return;
      }
      warn(dt, yaw);
      const last = trail[trail.length - 1];
      if (
        !last ||
        flat(last, player) > 0.7 ||
        Math.abs(last.y - player.y) > 0.5
      )
        trail.push({ x: player.x, y: player.y, z: player.z });
      if (trail.length > 90) trail.shift();
      const d = flat(dog, player);
      if (dog.mode === "fetch" && goal) {
        if (goal.used) dog.mode = "back";
        else if (flat(dog, goal) > 1.1) go(goal, 7.5, dt);
        else {
          goal.used = true;
          goal.refill = goal.gun === -2 ? 90 : 0;
          dog.carries = true;
          dog.mode = "back";
        }
        return;
      }
      if (dog.mode === "back" && dog.carries && d < 2.5) {
        if (goal?.gun === -1) player.hp = Math.min(100, player.hp + 30);
        else {
          player.scrap += 4;
          player.bottles = Math.min(8, player.bottles + 1);
        }
        hooks.cue("pickup", 0);
        dog.carries = false;
        dog.mode = "follow";
        trail = [];
      }
      if (dog.mode === "follow" && (rest -= dt) <= 0) {
        rest = 8;
        if (d < 8) fetch();
        if ((dog.mode as string) === "fetch") {
          rest = 40;
          return;
        }
      }
      // Stuck, or left behind by a zip line or a fall.
      lost = d > 26 || Math.abs(dog.y - player.y) > 3 ? lost + dt : 0;
      if (lost > 5) {
        const at = trail[Math.max(0, trail.length - 5)] ?? player;
        Object.assign(dog, { x: at.x, y: at.y, z: at.z });
        trail = [];
        lost = 0;
        return;
      }
      if (d < 2.1) {
        trail = [];
        return;
      }
      const speed = d > 9 ? 7.5 : d > 4 ? 5.2 : 3;
      // Straight there when nothing is in the way, else in the player's steps.
      if (Math.abs(dog.y - player.y) < 0.4 && open(dog, player)) {
        trail = [];
        go(player, speed, dt);
        return;
      }
      while (trail.length > 1 && flat(trail[0], dog) < 0.5) trail.shift();
      if (trail.length) go(trail[0], speed, dt);
    },
    save: () => ({ tame: dog.tame, x: dog.x, y: dog.y, z: dog.z }),
    load(a: { tame: boolean; x: number; y: number; z: number } | undefined) {
      if (!a?.tame || ![a.x, a.y, a.z].every(Number.isFinite)) return;
      Object.assign(dog, {
        x: a.x,
        y: a.y,
        z: a.z,
        tame: true,
        mode: "follow",
      });
    },
  };
}
