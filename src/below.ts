// What changes underground during a run: power, the lift, the mine cart, gas,
// cave-ins and flares.
import {
  cart as rails,
  depths,
  inside,
  lift,
  overPit,
  pockets,
  roomAt,
  seam,
  slides,
} from "./depths";
import type { Block, Solids } from "./heights";

export const burn = 28,
  full = 100;
type Spot = { x: number; y: number; z: number };
export type Flare = Spot & {
  vx: number;
  vy: number;
  vz: number;
  life: number;
};
type Player = Spot & { hp: number; flares: number };
export function below(
  site: ReturnType<typeof depths>,
  player: Player,
  world: Solids,
  hooks: {
    cue: (event: string, gun: number) => void;
    // Noise that calls the horde for some seconds.
    alarm: (seconds: number) => void;
    // A blast that hurts zombies, and the player when close.
    burst: (at: Spot, radius: number) => void;
    ram: (at: Spot, speed: number) => void;
    // Routes changed.
    changed: () => void;
    hurt: (hp: number) => void;
  },
) {
  const { stage, falls, motors, rooms } = site,
    power = motors.map(() => false),
    // Seconds until a pocket has filled with gas again.
    gas = pockets.map(() => 0),
    fallen = slides.map(() => false),
    // Seconds until a gallery comes down, once someone set it off.
    creak = slides.map(() => 0),
    cart = { x: rails.x0 + 2, v: 0, way: 1, aboard: false },
    flares: Flare[] = [];
  // 0 at the bottom of the shaft and 1 at the top.
  const hoist = { at: 1, to: 1 };
  let choke = 0;
  const near = (a: Spot, r: number, up = 1.6) =>
    Math.hypot(a.x - player.x, a.z - player.z) < r &&
    Math.abs(a.y - player.y) < up;
  function place() {
    const y = (1 - hoist.at) * (seam + 0.2);
    Object.assign(stage, { lo: y - 0.2, h: y });
    falls.forEach((b, i) =>
      Object.assign(
        b,
        fallen[i] ? { lo: seam - 0.5, h: -6 } : { lo: -60, h: -59 },
      ),
    );
  }
  place();
  // Which gallery a point lies in, or -1.
  const gallery = (x: number, z: number) =>
    slides.findIndex((s) => inside(s, x, z));
  const mine = motors.length - 1;
  function action(): { label: string; run: () => void } | undefined {
    if (cart.aboard)
      return {
        label: "Leave cart",
        run() {
          cart.aboard = false;
          cart.v = 0;
        },
      };
    const i = motors.findIndex((m) => near(m, 2.2));
    if (i >= 0 && !power[i])
      return {
        label: "Start generator",
        run() {
          power[i] = true;
          hooks.cue("motor", 0);
          hooks.alarm(7);
        },
      };
    const on =
        Math.abs(player.x - lift.x) < 1.9 && Math.abs(player.z - lift.z) < 1.9,
      floor = hoist.at > 0.5 ? 0 : seam,
      level = Math.abs(player.y - floor) < 1.2;
    if (hoist.at === hoist.to) {
      if (on && level)
        return {
          label: power[mine]
            ? hoist.at
              ? "Lift down"
              : "Lift up"
            : "Lift · no power",
          run() {
            if (!power[mine]) return;
            hoist.to = 1 - hoist.at;
            hooks.cue("winch", 0);
          },
        };
      // Call it from the other end.
      if (
        !level &&
        power[mine] &&
        Math.hypot(player.x - lift.x, player.z - lift.z) < 4.6 &&
        (Math.abs(player.y) < 1 || Math.abs(player.y - seam) < 1)
      )
        return {
          label: "Call lift",
          run() {
            hoist.to = 1 - hoist.at;
            hooks.cue("winch", 0);
          },
        };
    }
    if (near({ x: cart.x, y: seam, z: rails.z }, 2.3))
      return {
        label: "Ride mine cart",
        run() {
          cart.way = cart.x > (rails.x0 + rails.x1) / 2 ? -1 : 1;
          cart.aboard = true;
          cart.v = 1;
          hooks.cue("cart", 0);
        },
      };
  }
  function ignite(i: number) {
    if (gas[i] > 0) return;
    gas[i] = full;
    const p = pockets[i];
    hooks.burst({ x: p.x, y: p.y + 1, z: p.z }, p.r + 2.5);
  }
  // Fire or a blast at a point.
  function spark(a: Spot, r = 0) {
    pockets.forEach((p, i) => {
      if (Math.hypot(a.x - p.x, a.z - p.z) < p.r + r && Math.abs(a.y - p.y) < 4)
        ignite(i);
    });
    // A blast also clears rubble.
    if (r > 2)
      falls.forEach((b, i) => {
        if (
          !fallen[i] ||
          Math.hypot(a.x - b.x, a.z - b.z) > r ||
          Math.abs(a.y - seam) > 5
        )
          return;
        fallen[i] = false;
        place();
        hooks.changed();
      });
  }
  // A bullet from the eye along (dx, dz), stopped after `far` metres.
  function streak(a: Spot, dx: number, dz: number, far: number) {
    pockets.forEach((p, i) => {
      if (gas[i] > 0 || Math.abs(a.y - p.y) > 4) return;
      const t = Math.max(0, Math.min(far, (p.x - a.x) * dx + (p.z - a.z) * dz));
      if (Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) < p.r - 1)
        ignite(i);
    });
  }
  function toss(yaw: number, pitch: number, eye: number) {
    if (player.flares < 1 || cart.aboard) return false;
    player.flares--;
    const flat = Math.cos(pitch) * 13;
    flares.push({
      x: player.x,
      y: eye,
      z: player.z,
      vx: -Math.sin(yaw) * flat,
      vz: -Math.cos(yaw) * flat,
      vy: Math.sin(pitch) * 13 + 3,
      life: burn,
    });
    if (flares.length > 4) flares.shift();
    hooks.cue("flare", 0);
    return true;
  }
  function update(dt: number) {
    for (const [i, g] of gas.entries()) if (g > 0) gas[i] = Math.max(0, g - dt);
    choke -= dt;
    if (
      player.y < -3 &&
      choke <= 0 &&
      pockets.some((p, i) => !gas[i] && near(p, p.r - 0.5, 3))
    ) {
      choke = 0.8;
      hooks.hurt(3);
      hooks.cue("cough", 0);
    }
    for (let i = flares.length - 1; i >= 0; i--) {
      const f = flares[i];
      f.life -= dt;
      if (f.life <= 0) {
        flares.splice(i, 1);
        continue;
      }
      if (f.vx || f.vy || f.vz) {
        const n = Math.ceil(dt * 60),
          t = dt / n;
        for (let k = 0; k < n; k++) {
          f.vy -= 14 * t;
          const x = f.x + f.vx * t,
            z = f.z + f.vz * t;
          if (world.inside(x, f.y, z)) {
            f.vx *= -0.3;
            f.vz *= -0.3;
          } else Object.assign(f, { x, z });
          const y = f.y + f.vy * t,
            under = Math.max(-60, world.floor(f.x, f.z, f.y));
          if (y <= under + 0.05) {
            f.y = under + 0.05;
            f.vy = f.vy < -2 ? -f.vy * 0.3 : 0;
            f.vx *= 0.55;
            f.vz *= 0.55;
            if (!f.vy) f.vx = f.vz = 0;
          } else if (world.inside(f.x, y, f.z)) f.vy = -Math.abs(f.vy) * 0.3;
          else f.y = y;
        }
      }
      if (f.y < -3) spark(f, -0.5);
    }
    if (hoist.at !== hoist.to) {
      const before = hoist.at,
        way = Math.sign(hoist.to - hoist.at);
      hoist.at = Math.max(
        0,
        Math.min(1, hoist.at + (way * 2.1 * dt) / (-seam - 0.2)),
      );
      if (way * (hoist.at - hoist.to) >= 0) {
        hoist.at = hoist.to;
        hooks.cue("gate", 0);
      }
      const riding =
        Math.abs(player.x - stage.x) < stage.w / 2 &&
        Math.abs(player.z - stage.z) < stage.d / 2 &&
        Math.abs(player.y - (1 - before) * (seam + 0.2)) < 0.4;
      place();
      if (riding) player.y = stage.h;
    }
    slides.forEach((s, i) => {
      if (fallen[i]) return;
      const here = player.y < -3 && inside(s, player.x, player.z);
      if (!creak[i]) {
        if (!here) return;
        creak[i] = 2.4;
        hooks.cue("rumble", 0);
        return;
      }
      if ((creak[i] -= dt) > 0) return;
      creak[i] = 0;
      fallen[i] = true;
      const b = falls[i];
      place();
      hooks.changed();
      hooks.alarm(4);
      hooks.cue("blast", 0);
      if (
        player.y < -3 &&
        Math.abs(player.x - b.x) < b.w / 2 + 0.4 &&
        Math.abs(player.z - b.z) < b.d / 2 + 0.4
      ) {
        // Caught by the edge of the fall and thrown clear.
        hooks.hurt(35);
        player.z = b.z + (player.z < b.z ? -1 : 1) * (b.d / 2 + 0.6);
      }
    });
    if (cart.v) {
      const end = cart.way > 0 ? rails.x1 : rails.x0,
        left = Math.abs(end - cart.x);
      cart.v = Math.min(12, cart.v + 4 * dt, 0.6 + left * 0.9);
      const go = Math.min(left, cart.v * dt);
      cart.x += cart.way * go;
      if (cart.aboard) {
        Object.assign(player, { x: cart.x, y: seam + 0.35, z: rails.z });
        if (cart.v > 3)
          hooks.ram({ x: cart.x + cart.way, y: seam, z: rails.z }, cart.v);
      }
      if (left - go < 0.05) {
        cart.v = 0;
        cart.aboard = false;
      }
    }
  }
  // Whether lamps or a flare light the player up.
  function lit() {
    if (player.y > -3) return true;
    if (flares.some((f) => near(f, 9, 5))) return true;
    return site.lamps.some((l) => power[l.zone] && near(l, 13, 8));
  }
  const save = () => ({
    power,
    gas,
    fallen,
    hoist,
    cart: { x: cart.x, way: cart.way },
  });
  function load(a: ReturnType<typeof save> | undefined) {
    const flags = (v: unknown, n: number): v is boolean[] =>
      Array.isArray(v) &&
      v.length === n &&
      v.every((b) => typeof b === "boolean");
    if (
      !a ||
      !flags(a.power, power.length) ||
      !flags(a.fallen, fallen.length) ||
      !Array.isArray(a.gas) ||
      a.gas.length !== gas.length ||
      !a.gas.every(Number.isFinite) ||
      !(a.cart?.x >= rails.x0 && a.cart.x <= rails.x1) ||
      !(a.hoist?.at >= 0 && a.hoist.at <= 1)
    )
      return;
    a.power.forEach((v, i) => (power[i] = v));
    a.fallen.forEach((v, i) => (fallen[i] = v));
    a.gas.forEach((v, i) => (gas[i] = v));
    cart.x = a.cart.x;
    hoist.at = a.hoist.at;
    hoist.to = a.hoist.to >= 0.5 ? 1 : 0;
    place();
    hooks.changed();
  }
  return {
    ...site,
    power,
    gas,
    fallen,
    creak,
    cart,
    hoist,
    flares,
    action,
    spark,
    streak,
    toss,
    update,
    lit,
    gallery,
    save,
    load,
    pit: overPit,
    room: (x: number, z: number, y: number) => roomAt(rooms, x, z, y),
  };
}
export type Below = ReturnType<typeof below>;
export const solidBlocks = (site: ReturnType<typeof depths>): Block[] => [
  ...site.blocks,
  site.stage,
  ...site.falls,
];
