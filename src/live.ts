// Things that happen at random moments of a run in the city. One at a time.
import type { Infected } from "./outbreak";

export const script = {
  drop: {
    title: "Supply drop",
    text: "Reach the blue smoke",
    time: 80,
  },
  fog: {
    title: "Dead fog",
    text: "They see half as far · Double points",
    time: 60,
  },
  hold: {
    title: "Hold the beacon",
    text: "Stay inside the ring",
    time: 80,
  },
  gold: {
    title: "Golden zombie",
    text: "Bring it down before it gets away",
    time: 45,
  },
  strike: {
    title: "Air strike",
    text: "Lure them into the circle, then get out",
    time: 20,
  },
  rift: {
    title: "A rift opens",
    text: "Bring down the T. rex or stay alive",
    time: 90,
  },
} as const;
export type Kind = keyof typeof script;
const kinds = Object.keys(script) as Kind[];
export const ring = 9,
  holding = 20,
  crater = 13,
  // How long the crate hangs from its parachute.
  descent = 10;
type Spot = { x: number; y: number; z: number };
export function live(
  player: Spot & { hp: number },
  hooks: {
    enemies: Infected[];
    random: () => number;
    cue: (event: string, n: number) => void;
    // On the street with nothing overhead, and reachable on foot.
    open: (x: number, z: number) => boolean;
    boss: () => Infected | undefined;
    // Whether the player is somewhere an event can reach.
    outside: () => boolean;
    noise: (at: Spot, reach: number) => void;
    boom: (at: Spot, reach: number) => void;
    won: (kind: Kind) => void;
    // The T. rex of a rift: let it out, take it back, or ask if it lives.
    beast?: {
      ready: () => boolean;
      arrive: (at: Spot) => void;
      leave: (at: Spot) => void;
      alive: () => boolean;
    };
  },
) {
  const { random } = hooks;
  const state = {
    // Seconds until the next one.
    wait: 45,
    now: undefined as Kind | undefined,
    last: undefined as Kind | undefined,
    left: 0,
    age: 0,
    x: 0,
    y: 0,
    z: 0,
    // Seconds spent inside the ring of the beacon.
    held: 0,
    prey: undefined as Infected | undefined,
    // The latest result, for a line on the screen.
    note: "",
    noted: 9,
  };
  const away = (a: { x: number; z: number }) =>
    Math.hypot(a.x - player.x, a.z - player.z);
  function spot(from: number, to: number) {
    for (let i = 0; i < 60; i++) {
      const a = random() * Math.PI * 2,
        r = from + random() * (to - from),
        x = player.x + Math.sin(a) * r,
        z = player.z + Math.cos(a) * r;
      if (hooks.open(x, z)) return Object.assign(state, { x, y: 0, z });
    }
  }
  function begin(kind: Kind) {
    if (kind === "drop" && !spot(35, 70)) return false;
    if (kind === "hold" && !spot(20, 45)) return false;
    if (kind === "strike" && !spot(16, 28)) return false;
    if (kind === "rift" && !(hooks.beast?.ready() && spot(30, 48)))
      return false;
    if (kind === "gold") {
      const e = hooks.enemies
        .filter(
          (e) =>
            e.hp > 0 &&
            e.kind < 3 &&
            e !== hooks.boss() &&
            !e.wet &&
            !e.crawl &&
            Math.abs(e.y ?? 0) < 1 &&
            away(e) > 14 &&
            away(e) < 60,
        )
        .sort((a, b) => away(a) - away(b))[0];
      if (!e) return false;
      e.hp = 260;
      e.calm = undefined;
      state.prey = e;
    }
    Object.assign(state, {
      now: kind,
      last: kind,
      left: script[kind].time,
      age: 0,
      held: 0,
    });
    hooks.cue("call", kinds.indexOf(kind));
    return true;
  }
  function finish(won: boolean, note: string) {
    const kind = state.now!;
    Object.assign(state, {
      now: undefined,
      prey: undefined,
      wait: 50 + random() * 45,
      note,
      noted: 0,
    });
    if (won) hooks.won(kind);
    else hooks.cue("lost", 0);
  }
  return {
    state,
    begin,
    save: () => {
      const { wait, now, last, left, age, x, y, z, held, prey } = state;
      return {
        wait,
        now,
        last,
        left,
        age,
        x,
        y,
        z,
        held,
        prey: prey && hooks.enemies.indexOf(prey),
      };
    },
    load(a: Record<string, unknown> | undefined) {
      if (!a) return;
      const known = (k: unknown) =>
        k === undefined || kinds.includes(k as Kind);
      if (
        !["wait", "left", "age", "x", "y", "z", "held"].every((k) =>
          Number.isFinite(a[k]),
        ) ||
        !known(a.now) ||
        !known(a.last)
      )
        return;
      const prey = hooks.enemies[Number(a.prey)];
      if (a.now === "gold" && !prey) return;
      Object.assign(state, { now: undefined, last: undefined }, a, {
        prey: a.now === "gold" ? prey : undefined,
      });
    },
    get fog() {
      return state.now === "fog"
        ? Math.min(1, state.age / 5, state.left / 5)
        : 0;
    },
    update(dt: number) {
      state.noted += dt;
      if (!state.now) {
        if ((state.wait -= dt) > 0 || !hooks.outside()) return;
        const open = kinds.filter((k) => k !== state.last),
          at = Math.floor(random() * open.length);
        // Whichever fits the place, starting from the one drawn.
        for (let i = 0; i < open.length; i++)
          if (begin(open[(at + i) % open.length])) return;
        state.wait = 8;
        return;
      }
      state.age += dt;
      const before = state.left;
      state.left -= dt;
      const near = away(state),
        level = Math.abs(player.y - state.y) < 2.2;
      if (state.now === "drop") {
        if (state.age >= descent) {
          if (state.age - dt < descent) {
            hooks.cue("thud", 1);
            hooks.noise(state, 38);
          }
          if (near < 2.6 && level) return finish(true, "Supplies collected");
        }
      } else if (state.now === "hold") {
        if (near < ring && level) {
          state.held += dt;
          if (Math.floor(state.held / 4) !== Math.floor((state.held - dt) / 4))
            hooks.noise(state, 48);
          if (state.held >= holding) return finish(true, "Beacon held");
        }
      } else if (state.now === "gold") {
        const e = state.prey!;
        if (e.hp <= 0) return finish(true, "Golden zombie down");
        // It was moved elsewhere because it got too far away.
        if (away(e) > 96) return finish(false, "The golden zombie got away");
      } else if (state.now === "rift") {
        const out = 3;
        if (state.age >= out && state.age - dt < out)
          hooks.beast!.arrive(state);
        if (state.age > out && !hooks.beast!.alive()) {
          hooks.beast!.leave(state);
          return finish(true, "The T. rex falls · A raptor stays behind");
        }
        if (state.left <= 0) {
          hooks.beast!.leave(state);
          return finish(false, "The rift closes · A raptor stays behind");
        }
      } else if (state.now === "strike") {
        if (state.left < 6 && Math.ceil(before) !== Math.ceil(state.left))
          hooks.cue("tick", 0);
        if (state.left <= 0) {
          for (let i = 0; i < 7; i++) {
            const a = i * 2.4,
              r = i ? crater * 0.62 : 0;
            hooks.boom(
              {
                x: state.x + Math.sin(a) * r,
                y: 0.6,
                z: state.z + Math.cos(a) * r,
              },
              crater * 0.62,
            );
          }
          return finish(true, "Target destroyed");
        }
      }
      if (state.left > 0) return;
      if (state.now === "fog") return finish(true, "The fog lifts");
      finish(
        false,
        state.now === "gold"
          ? "The golden zombie got away"
          : state.now === "hold"
            ? "The beacon went out"
            : "The supplies are gone",
      );
    },
  };
}
