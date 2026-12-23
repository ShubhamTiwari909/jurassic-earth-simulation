// What the horde sees and hears, and the things that lead it astray.
import type { Solids } from "./heights";
import type { Infected } from "./outbreak";

type Spot = { x: number; y: number; z: number };
export type Lure = Spot & {
  kind: "bottle" | "radio" | "alarm" | "flare";
  // How far it carries, and how long it goes on.
  r: number;
  life: number;
};
export type Thrown = Spot & {
  kind: "bottle" | "radio";
  vx: number;
  vy: number;
  vz: number;
};
export const throwables = ["Flare", "Bottle", "Radio"] as const;
export const radioCost = 2;
// How far each gun can be heard, in the order of `weapons`.
export const loudness = [30, 48, 62, 72, 34, 60, 12, 40, 16, 5];
export function senses(
  player: Spot & { scrap: number; bottles: number },
  world: Solids,
  hooks: {
    cue: (event: string, gun: number) => void;
    enemies: Infected[];
    boss: () => Infected | undefined;
    shielded: (a: Spot, e: Infected) => boolean;
    eye: () => number;
    hidden: () => boolean;
    flares: () => (Spot & { life: number })[];
    // How far the player can be seen from right now.
    visible: () => number;
    // How far the player's own movement can be heard.
    steps: () => number;
  },
) {
  const lures: Lure[] = [],
    thrown: Thrown[] = [],
    // Who is on the way to which lure.
    heed = new Map<Infected, Lure>(),
    // Seconds left of the shock of noticing the player.
    startled = new Map<Infected, number>();
  const { enemies } = hooks;
  let turn = 0,
    listen = 0,
    lure = 0,
    restless = 6;
  const away = (a: { x: number; z: number }, b: { x: number; z: number }) =>
    Math.hypot(a.x - b.x, a.z - b.z);
  function rouse(e: Infected, shock = 0.65) {
    if (!e.calm || e.hp <= 0) return;
    e.calm = undefined;
    heed.delete(e);
    if (shock) startled.set(e, shock);
  }
  // A sound that gives the player away.
  function noise(at: Spot, r: number) {
    for (const e of enemies)
      if (e.calm && away(e, at) + 1.5 * Math.abs((e.y ?? 0) - at.y) < r)
        rouse(e, 0.45 + 0.02 * away(e, at));
  }
  function sees(e: Infected) {
    const d = away(e, player),
      gap = Math.abs((e.y ?? 0) - player.y);
    if (d > hooks.visible() || gap > 7) return false;
    return (
      (d < 2.4 && gap < 2) ||
      !hooks.shielded({ x: player.x, y: hooks.eye(), z: player.z }, e)
    );
  }
  function attract() {
    for (const f of hooks.flares())
      if (
        f.life > 0.5 &&
        !lures.some((l) => l.kind === "flare" && away(l, f) < 1)
      )
        lures.push({
          x: f.x,
          y: f.y,
          z: f.z,
          kind: "flare",
          r: 18,
          life: f.life,
        });
    heed.clear();
    if (!lures.length) return;
    for (const e of enemies) {
      if (e.hp <= 0 || e.wet || e === hooks.boss()) continue;
      // Nobody lets go of prey this close.
      if (!e.calm && !hooks.hidden() && away(e, player) < 7) continue;
      let best: Lure | undefined,
        near = Infinity;
      for (const l of lures) {
        const d = away(e, l);
        if (d < l.r && d < near && Math.abs(l.y - (e.y ?? 0)) < 3) {
          best = l;
          near = d;
        }
      }
      if (
        best &&
        (near < 2 || !hooks.shielded({ ...best, y: best.y + 0.9 }, e))
      )
        heed.set(e, best);
    }
  }
  function fly(dt: number) {
    for (let i = thrown.length - 1; i >= 0; i--) {
      const a = thrown[i];
      a.vy -= 14 * dt;
      let hit = false;
      // Short steps, so nothing passes through a wall.
      for (let k = 0; k < 3 && !hit; k++) {
        const x = a.x + (a.vx * dt) / 3,
          y = a.y + (a.vy * dt) / 3,
          z = a.z + (a.vz * dt) / 3;
        if (world.inside(x, y, z) || y <= world.floor(x, z, a.y) + 0.08)
          hit = true;
        else Object.assign(a, { x, y, z });
      }
      if (!hit && a.y > -40) continue;
      const floor = world.floor(a.x, a.z, a.y);
      if (a.kind === "radio" && a.y > floor + 0.3) {
        // It bounces off a wall and drops.
        a.vx *= -0.2;
        a.vz *= -0.2;
        continue;
      }
      thrown.splice(i, 1);
      if (a.y < -40) continue;
      lures.push({
        x: a.x,
        y: floor,
        z: a.z,
        kind: a.kind,
        ...(a.kind === "bottle" ? { r: 26, life: 6 } : { r: 36, life: 22 }),
      });
      lure = 0;
      hooks.cue(a.kind === "bottle" ? "glass" : "land", 0);
    }
  }
  return {
    lures,
    thrown,
    heed,
    startled,
    rouse,
    noise,
    // A sound that draws the horde to itself and not to the player.
    decoy(at: Spot, kind: Lure["kind"], r: number, life: number) {
      const same = lures.find((l) => l.kind === kind && away(l, at) < 1);
      if (same) same.life = life;
      else lures.push({ x: at.x, y: at.y, z: at.z, kind, r, life });
      lure = 0;
    },
    toss(kind: Thrown["kind"], yaw: number, pitch: number) {
      if (kind === "bottle" ? player.bottles < 1 : player.scrap < radioCost) {
        hooks.cue("lost", 0);
        return false;
      }
      if (kind === "bottle") player.bottles--;
      else player.scrap -= radioCost;
      const speed = kind === "bottle" ? 17 : 11,
        flat = Math.cos(pitch) * speed;
      thrown.push({
        kind,
        x: player.x,
        y: hooks.eye(),
        z: player.z,
        vx: -Math.sin(yaw) * flat,
        vz: -Math.cos(yaw) * flat,
        vy: Math.sin(pitch) * speed + 3,
      });
      hooks.cue("swing", 1);
      return true;
    },
    // The way a calm zombie drifts, or nothing while it stands still.
    drift(e: Infected, i: number, time: number) {
      const a = i * 2.4 + 1.4 * Math.sin(time * 0.09 + i),
        going = Math.sin(time * 0.23 + i * 1.7) > 0.1;
      return { a, going };
    },
    update(dt: number) {
      fly(dt);
      for (let i = lures.length - 1; i >= 0; i--)
        if ((lures[i].life -= dt) <= 0) lures.splice(i, 1);
      for (const [e, left] of startled)
        if (left <= dt || e.hp <= 0) startled.delete(e);
        else startled.set(e, left - dt);
      if ((lure -= dt) <= 0) {
        lure = 0.5;
        attract();
      }
      // A tenth of the horde looks around on each step.
      turn = (turn + 1) % 10;
      for (let i = turn; i < enemies.length; i += 10) {
        const e = enemies[i];
        if (e.calm && e.hp > 0 && sees(e)) rouse(e);
      }
      if ((listen -= dt) <= 0) {
        listen = 0.3;
        const r = hooks.steps();
        if (r) noise(player, r);
        if (enemies.filter((e) => e.hp > 0).length <= 12)
          for (const e of enemies) rouse(e, 0);
      }
      // Now and then someone nearby picks up the trail.
      if ((restless -= dt) <= 0 && !hooks.hidden()) {
        restless = 5;
        let near: Infected | undefined;
        for (const e of enemies)
          if (
            e.calm &&
            e.hp > 0 &&
            away(e, player) < 60 &&
            (!near || away(e, player) < away(near, player))
          )
            near = e;
        if (near) rouse(near);
      }
    },
    clear() {
      lures.length = thrown.length = 0;
      heed.clear();
      startled.clear();
    },
  };
}
