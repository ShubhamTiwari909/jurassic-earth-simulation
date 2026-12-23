// A rift between the two worlds: a T. rex that hunts whatever is closest to
// it, and a raptor that stays behind and lets the player ride.
import type { Infected } from "./outbreak";

type Spot = { x: number; y: number; z: number };
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const health = (wave: number) => 1300 + 250 * wave;
// How far in front of the hips the jaws are, and how high.
export const jaws = { ahead: 3.9, high: 3.9, reach: 2.1 };
// Its shape for bullets: metres ahead, height, radius.
const shape: [number, number, number, "head" | "body" | "leg"][] = [
  [-3.2, 3.1, 0.45, "body"],
  [-1.5, 3, 0.8, "body"],
  [0, 3, 1.15, "body"],
  [1.5, 3.2, 1, "body"],
  [2.6, 3.8, 0.65, "body"],
  [3.7, 4.25, 0.68, "head"],
  [4.5, 4.15, 0.45, "head"],
  [0.1, 1.2, 0.85, "leg"],
];
export function rift(
  player: Spot & { hp: number; wave: number },
  hooks: {
    enemies: Infected[];
    random: () => number;
    cue: (event: string, n: number) => void;
    // Free street for something of this size.
    clear: (x: number, z: number) => boolean;
    open: (x: number, z: number) => boolean;
    shielded: (a: Spot, b: { x: number; y?: number; z: number }) => boolean;
    // The next place on the way to the player.
    toward: (at: Spot) => { x: number; z: number } | undefined;
    noise: (at: Spot, reach: number) => void;
    // One zombie is bitten or trampled.
    maul: (e: Infected, from: { x: number; z: number }, amount: number) => void;
    wound: (hp: number) => void;
    // Cars, boats, water, ladders and tunnels are no place for a raptor.
    afoot: () => boolean;
  },
) {
  const { enemies } = hooks;
  const state = {
    rex: undefined as
      | (Spot & {
          yaw: number;
          pace: number;
          hp: number;
          max: number;
          bite: number;
          roar: number;
          // Seconds since it was last hit.
          hurt: number;
        })
      | undefined,
    raptor: undefined as
      | (Spot & {
          yaw: number;
          pace: number;
          hp: number;
          bite: number;
          riding: boolean;
        })
      | undefined,
    // The last fall of a T. rex, for the picture on screen.
    fallen: undefined as (Spot & { yaw: number; age: number }) | undefined,
    eaten: 0,
  };
  let think = 0,
    target: Infected | "player" | undefined;
  const bodyAt = (a: Spot & { yaw: number }, ahead: number) => ({
    x: a.x + Math.sin(a.yaw) * ahead,
    z: a.z + Math.cos(a.yaw) * ahead,
  });
  // Turns towards a place and walks, slipping along walls.
  function go(
    a: Spot & { yaw: number; pace: number },
    to: { x: number; z: number },
    speed: number,
    turn: number,
    dt: number,
    room: number,
  ) {
    let want = Math.atan2(to.x - a.x, to.z - a.z);
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4])
      if (
        hooks.clear(
          a.x + Math.sin(want + off) * room,
          a.z + Math.cos(want + off) * room,
        )
      ) {
        want += off;
        break;
      }
    const off = turned(want - a.yaw);
    a.yaw += Math.max(-turn * dt, Math.min(turn * dt, off));
    a.pace +=
      (speed * Math.max(0.15, Math.cos(off)) - a.pace) * Math.min(1, dt * 4);
    const x = a.x + Math.sin(a.yaw) * a.pace * dt,
      z = a.z + Math.cos(a.yaw) * a.pace * dt;
    if (hooks.clear(x, a.z)) a.x = x;
    if (hooks.clear(a.x, z)) a.z = z;
  }
  function choose() {
    const a = state.rex!;
    target = undefined;
    let best = 34;
    for (const e of enemies) {
      const d = flat(e, a);
      if (
        e.hp > 0 &&
        d < best &&
        Math.abs(e.y ?? 0) < 1.5 &&
        !hooks.shielded({ ...a, y: 2.5 }, e)
      ) {
        best = d;
        target = e;
      }
    }
    // The player smells better, and is found again behind a corner.
    if (!target || (player.y < 5 && flat(player, a) * 0.75 < best))
      target = "player";
  }
  function hunt(dt: number) {
    const a = state.rex!;
    a.hurt += dt;
    a.bite -= dt;
    if ((a.roar -= dt) > 0) {
      a.pace *= Math.max(0, 1 - dt * 6);
      return;
    }
    if ((think -= dt) <= 0) {
      think = 0.6;
      choose();
    }
    const prey = target === "player" ? player : target;
    if (!prey || (target !== "player" && (target as Infected).hp <= 0)) {
      think = 0;
      a.pace *= Math.max(0, 1 - dt * 3);
    } else {
      const d = flat(prey, a),
        seen = !hooks.shielded({ ...a, y: 2.5 }, prey),
        to = seen ? prey : (hooks.toward(a) ?? prey);
      go(a, to, d < 3 ? 1 : 6.4, 2.1, dt, 1.4);
    }
    const mouth = bodyAt(a, jaws.ahead);
    if (a.bite <= 0) {
      const close = enemies.filter(
        (e) =>
          e.hp > 0 &&
          Math.abs(e.y ?? 0) < 2 &&
          (flat(e, mouth) < jaws.reach || flat(e, a) < 1.3),
      );
      const caught =
        player.y > -1 &&
        player.y < 3.4 &&
        flat(player, mouth) < jaws.reach + 0.3 &&
        !hooks.shielded({ ...a, y: 2.5 }, player);
      if (close.length || caught) {
        a.bite = 1.15;
        hooks.cue("chomp", 0);
        for (const e of close) {
          state.eaten++;
          hooks.maul(e, a, 900);
        }
        if (caught) hooks.wound(34);
      }
    }
  }
  function injure(amount: number) {
    const a = state.rex;
    if (!a || a.hp <= 0) return;
    const half = a.max / 2,
      before = a.hp;
    a.hp -= amount;
    a.hurt = 0;
    // It turns on whoever hurts it.
    target = "player";
    think = 2.5;
    if (before > half && a.hp <= half && a.hp > 0) {
      a.roar = 1.6;
      hooks.cue("roar", 1);
    }
    if (a.hp <= 0) {
      state.fallen = { x: a.x, y: 0, z: a.z, yaw: a.yaw, age: 0 };
      state.rex = undefined;
      hooks.cue("roar", 2);
    }
  }
  function ride(dt: number, yaw: number) {
    const a = state.raptor!;
    a.bite -= dt;
    if (a.riding && !hooks.afoot()) a.riding = false;
    if (a.riding) {
      a.pace = dt ? flat(a, player) / dt : 0;
      Object.assign(a, { x: player.x, y: player.y, z: player.z });
      a.yaw = yaw + Math.PI;
      a.hp = Math.min(150, a.hp + 1.5 * dt);
      if (a.bite <= 0) {
        const mouth = bodyAt(a, 1.6),
          prey = enemies.find(
            (e) =>
              e.hp > 0 &&
              flat(e, mouth) < 1.7 &&
              Math.abs((e.y ?? 0) - a.y) < 1.5,
          );
        if (prey) {
          a.bite = 0.5;
          hooks.cue("chomp", 1);
          hooks.maul(prey, a, 130);
        }
      }
      return;
    }
    a.hp = Math.min(150, a.hp + 4 * dt);
    a.y = 0;
    const d = flat(a, player);
    // It follows on the street, and catches up out of sight.
    if (player.y < -2 || d < 5) a.pace *= Math.max(0, 1 - dt * 5);
    else if (d > 60) {
      for (let i = 0; i < 12; i++) {
        const turn = yaw + (hooks.random() - 0.5) * 2,
          x = player.x + Math.sin(turn) * 30,
          z = player.z + Math.cos(turn) * 30;
        if (!hooks.open(x, z)) continue;
        Object.assign(a, { x, z });
        break;
      }
      a.pace = 0;
    } else {
      const seen = !hooks.shielded({ ...a, y: 1.4 }, player);
      go(a, seen ? player : (hooks.toward(a) ?? player), 7.5, 4, dt, 0.8);
    }
  }
  return {
    state,
    get riding() {
      return !!state.raptor?.riding;
    },
    get mouth() {
      return state.rex && bodyAt(state.rex, jaws.ahead);
    },
    arrive(at: Spot) {
      const max = health(player.wave);
      state.rex = {
        x: at.x,
        y: 0,
        z: at.z,
        yaw: Math.atan2(player.x - at.x, player.z - at.z),
        pace: 0,
        hp: max,
        max,
        bite: 1,
        roar: 1.8,
        hurt: 9,
      };
      target = undefined;
      think = 0;
      hooks.cue("roar", 0);
      hooks.noise(at, 45);
    },
    leave() {
      state.rex = undefined;
    },
    // A raptor comes out of the rift as well and stays.
    befriend(at: Spot) {
      if (state.raptor) state.raptor.hp = 150;
      else
        state.raptor = {
          x: at.x,
          y: 0,
          z: at.z,
          yaw: 0,
          pace: 0,
          hp: 150,
          bite: 0,
          riding: false,
        };
    },
    injure,
    // Where a shot meets the animal, if it does before `reach`.
    hit(
      from: Spot,
      dx: number,
      dz: number,
      slope: number,
      reach: number,
    ): { t: number; zone: "head" | "body" | "leg" } | undefined {
      const a = state.rex;
      if (!a) return;
      const long = Math.hypot(1, slope);
      let best: { t: number; zone: "head" | "body" | "leg" } | undefined;
      for (const [ahead, high, r, zone] of shape) {
        const c = bodyAt(a, ahead),
          x = c.x - from.x,
          y = high - from.y,
          z = c.z - from.z,
          // Along the shot, whose flat part has length one.
          t = (x * dx + z * dz + y * slope) / (long * long),
          off = Math.hypot(x - dx * t, y - slope * t, z - dz * t);
        if (off > r) continue;
        const enter = t - Math.sqrt(r * r - off * off) / long;
        if (enter > 0 && enter < reach && (!best || enter < best.t))
          best = { t: enter, zone };
      }
      return best;
    },
    // Blasts, fire and blades reach the nearest part of the body.
    near: (at: { x: number; z: number }) =>
      state.rex
        ? Math.min(
            ...[-2, 0, 2, jaws.ahead].map((n) =>
              flat(bodyAt(state.rex!, n), at),
            ),
          ) - 0.8
        : Infinity,
    // The raptor takes the worse part of what its rider would have taken.
    shelter(lost: number) {
      const a = state.raptor;
      if (!a?.riding) return 0;
      a.hp -= lost;
      if (a.hp <= 0) {
        state.raptor = undefined;
        hooks.cue("roar", 3);
      }
      return Math.round(lost * 0.6);
    },
    action() {
      const a = state.raptor;
      if (!a) return;
      if (a.riding)
        return {
          label: "Leave raptor",
          run() {
            a.riding = false;
          },
        };
      if (flat(a, player) > 2.8 || Math.abs(player.y - a.y) > 1.2) return;
      return {
        label: "Ride raptor",
        run() {
          a.riding = true;
          Object.assign(player, { x: a.x, z: a.z });
          hooks.cue("roar", 4);
        },
      };
    },
    update(dt: number, yaw: number) {
      if (state.fallen && (state.fallen.age += dt) > 25)
        state.fallen = undefined;
      if (state.rex) hunt(dt);
      if (state.raptor) ride(dt, yaw);
    },
    save: () => ({ rex: state.rex, raptor: state.raptor }),
    load(a: { rex?: object; raptor?: object } | undefined) {
      const fine = (o: object | undefined, keys: string[]) =>
        !!o &&
        keys.every((k) => Number.isFinite((o as Record<string, unknown>)[k])) &&
        hooks.clear(
          (o as { x: number; z: number }).x,
          (o as { x: number; z: number }).z,
        );
      const both = ["x", "y", "z", "yaw", "pace", "hp", "bite"];
      if (fine(a?.rex, [...both, "max", "roar", "hurt"]))
        state.rex = { ...(a!.rex as NonNullable<typeof state.rex>) };
      if (fine(a?.raptor, both))
        state.raptor = {
          ...(a!.raptor as NonNullable<typeof state.raptor>),
          riding: (a!.raptor as { riding?: unknown }).riding === true,
        };
    },
  };
}
