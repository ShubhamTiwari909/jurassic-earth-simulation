import type * as T from "three";
import type { Rig, Stunt } from "./avatar";
import { cameraDistance } from "./driving";
import type { RoadUser } from "./fleet";
import { heading } from "./maneuvers";
import type { Launch } from "./tracks";
import { pedestrians } from "./transit";
import type { Block } from "./types";
import {
  bikePark,
  Bmx,
  exit,
  Jetpack,
  landing,
  ramps,
  Skydive,
  type Thing,
} from "./sports";
import { counter, rack, sportsView, stand } from "./sports-view";

type Player = {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  time: number;
  streetY?: number;
};
type Hooks = {
  touch: boolean;
  sound: () => boolean;
  say: (text: string, seconds?: number) => void;
  noise: (event: string) => void;
  pay: (n: number) => boolean;
  unlock: (i: number) => void;
  // Puts the explorer back on foot, falling or standing.
  toss: (l: Launch) => void;
  // Lets go of every key and other way of moving.
  free: () => void;
};
export type Input = { forward: number; right: number; lift: number };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)),
  limit = (n: number, m: number) => Math.max(-m, Math.min(m, n));
const runTime = 60;

// BMX, jetpack and parachute jumps: one at a time, all in the open city.
export function freestyle(h: Hooks) {
  const view = sportsView();
  let now: Bmx | Jetpack | Skydive | undefined,
    // The pack stays on the back between flights.
    pack = false,
    // A bike that was left somewhere.
    left: { bike: Bmx; down: boolean } | undefined,
    run: { left: number; score: number } | undefined,
    toldRise = false;
  const best = { run: 0, jump: 0 };
  try {
    const r = JSON.parse(localStorage.getItem("wb-freestyle") ?? "{}");
    for (const k of ["run", "jump"] as const)
      if (Number.isSafeInteger(r[k]) && r[k] > 0) best[k] = r[k];
  } catch {}
  function record(k: "run" | "jump", n: number) {
    if (n <= best[k]) return "";
    best[k] = n;
    try {
      localStorage.setItem("wb-freestyle", JSON.stringify(best));
    } catch {}
    return " · New best";
  }
  const near = (p: Player, a: { x: number; z: number }, r: number) =>
    Math.hypot(p.x - a.x, p.z - a.z) < r;
  const inPark = (p: Player) =>
    Math.abs(p.x - bikePark.x) < 27 && Math.abs(p.z - bikePark.z) < 16;

  function mount(p: Player, bike: Bmx) {
    h.free();
    now = bike;
    left = undefined;
    pack = false;
    p.yaw = bike.heading;
    p.pitch = -0.05;
    h.say(
      h.touch
        ? "Stick to ride · Hop, then stick to flip and spin"
        : "W / S · Pedal, brake   A / D · Steer   Space · Hop   In the air: W / S · Flip   A / D · Spin",
      8,
    );
  }
  // Off the bike, either on both feet or over the bars.
  function leave(bike: Bmx, down: boolean) {
    const s = Math.sin(bike.heading),
      c = Math.cos(bike.heading),
      v = down ? bike.speed * 0.55 : 0;
    now = undefined;
    run = undefined;
    left = { bike, down };
    bike.speed = bike.lean = bike.flip = bike.spin = bike.twist = bike.air = 0;
    // A ramp is a solid box for somebody on foot.
    const on = ramps.find(
      (r) =>
        Math.abs(bike.x - r.x) < r.w / 2 + 0.4 &&
        Math.abs(bike.z - r.z) < r.d / 2 + 0.4,
    );
    h.toss({
      y: Math.max(bike.y, on?.h ?? 0) + 0.03,
      vx: -s * v,
      vy: down ? 1.6 : 0,
      vz: -c * v,
      tumble: down ? 1.1 : 0,
    });
  }
  function jump(p: Player) {
    h.free();
    left = undefined;
    pack = false;
    p.x = exit.x;
    p.z = exit.z;
    p.yaw = 0;
    p.pitch = -0.95;
    now = new Skydive(p.yaw);
    p.streetY = now.y;
    h.noise("go");
    h.say(
      h.touch
        ? "Fall through the rings · Stick up to dive, sides to turn"
        : "Fall through the rings · W · Dive   S · Slow down   A / D · Turn",
      7,
    );
  }

  function rideStep(
    b: Bmx,
    p: Player,
    dt: number,
    i: Input,
    blocks: Block[],
    things: Thing[],
  ) {
    const { trick, bail, bump } = b.step(
      dt,
      i.forward,
      i.right,
      blocks,
      things,
    );
    p.x = b.x;
    p.z = b.z;
    if (b.speed > 0.8)
      p.yaw += wrap(b.heading - p.yaw) * (1 - Math.exp(-2.4 * dt));
    if (bump) h.noise("thud");
    if (trick) {
      h.noise(trick.points >= 100 ? "win" : "perk");
      if (run) run.score += trick.points;
      if (/back|front/i.test(trick.name)) h.unlock(33);
      h.say(trick.name + " · +" + trick.points, 2);
    }
    if (run) {
      if (inPark(p)) run.left -= dt;
      else {
        run = undefined;
        h.say("Run over · You left the park");
      }
    }
    if (run && run.left <= 0 && !b.flying) {
      const { score } = run,
        cr = Math.min(60, Math.floor(score / 20));
      run = undefined;
      if (cr) h.pay(cr);
      h.noise("win");
      h.say(
        "Run over · " +
          score +
          " points · +" +
          cr +
          " cr" +
          record("run", score),
        6,
      );
    }
    if (bail) {
      h.noise("thud");
      h.say("Ouch! Back on the bike");
      leave(b, true);
    }
  }
  function jetStep(
    j: Jetpack,
    p: Player,
    dt: number,
    i: Input,
    blocks: Block[],
  ) {
    const state = j.step(dt, p, i.forward, i.right, i.lift, blocks);
    if (j.clear > 150) h.unlock(35);
    if (state === "flying") return;
    now = undefined;
    h.toss({ y: j.y + 0.02, vx: j.vx * 0.2, vy: 0, vz: j.vz * 0.2, tumble: 0 });
  }
  function diveStep(
    d: Skydive,
    p: Player,
    dt: number,
    i: Input,
    blocks: Block[],
  ) {
    // The view turns first and the body follows.
    p.yaw -= i.right * dt * 1.4;
    p.yaw = d.heading + limit(wrap(p.yaw - d.heading), 1.1);
    const state = d.step(
      dt,
      p,
      i.forward,
      limit(-wrap(p.yaw - d.heading) * 2.2, 1),
      blocks,
    );
    if (state === "ring") {
      h.noise("gate");
      h.say("Ring " + d.passed + " of 5", 1.5);
    }
    if (state === "opened") {
      h.noise("shell");
      p.pitch = Math.max(p.pitch, -0.42);
      glideHint();
    }
    if (state !== "landed" && state !== "crashed") return;
    now = undefined;
    const s = Math.sin(d.heading),
      c = Math.cos(d.heading);
    if (state === "crashed") {
      h.noise("thud");
      h.say("Hit the wall · Falling");
      return h.toss({ y: d.y, vx: s * 3, vy: -2, vz: c * 3, tumble: 0.6 });
    }
    const { off, pay } = landing(p, d.passed),
      soft = d.vy > -4.6;
    h.toss({
      y: d.y + 0.03,
      vx: -s * d.speed * 0.5,
      vy: soft ? 0 : 1.4,
      vz: -c * d.speed * 0.5,
      tumble: soft ? 0 : 1.2,
    });
    if (pay) h.pay(pay);
    if (off < 5) h.unlock(34);
    h.noise(off < 14 ? "win" : "land");
    h.say(
      (off < 14
        ? Math.round(off * 10) / 10 + " m from the middle"
        : "Landed outside the target") +
        " · " +
        d.passed +
        " rings · +" +
        pay +
        " cr" +
        record("jump", pay),
      8,
    );
  }
  function glideHint() {
    h.say(
      h.touch
        ? "Steer to the red circles · Stick down to brake before landing"
        : "Steer to the red circles   A / D · Turn   W · Faster   S · Brake before landing",
      7,
    );
  }

  const pose: Stunt = {
    roll: 0,
    act(a: Rig, body: T.Group) {
      if (now instanceof Bmx) view.ride(now, a, body, clock);
      else if (now instanceof Jetpack) view.fly(now, a, body, yaw, clock);
      else if (now) view.fall(now, a, body, clock);
    },
  };
  let clock = 0,
    yaw = 0,
    air: ReturnType<typeof rush> | undefined;
  function blow(active: boolean) {
    const loud = active && h.sound();
    if (loud && (now instanceof Jetpack || now instanceof Skydive))
      air ??= rush();
    if (now instanceof Jetpack && loud)
      air?.set(0.09 + 0.07 * now.power, 260 + 420 * now.power);
    else if (now instanceof Skydive && loud) {
      const v = Math.min(1, Math.hypot(now.vy, now.speed) / 55);
      air?.set(0.015 + 0.17 * v * v, 300 + 1300 * v);
    } else air?.set(0, 0);
  }
  return {
    get active() {
      return !!now;
    },
    get pose() {
      return now && pose;
    },
    // Label of the jump button, if it does something else now.
    get button() {
      return now instanceof Bmx
        ? "Hop"
        : now instanceof Jetpack
          ? "Rise"
          : pack
            ? "Fly"
            : undefined;
    },
    get falling() {
      return now instanceof Skydive;
    },
    get lifting() {
      return now instanceof Jetpack || (pack && !now);
    },
    get state() {
      return {
        kind:
          now instanceof Bmx
            ? "bmx"
            : now instanceof Jetpack
              ? "jetpack"
              : now
                ? "skydive"
                : undefined,
        y: now?.y,
        heading: now && ("heading" in now ? now.heading : yaw),
        flying: now instanceof Bmx && now.flying,
        flip: now instanceof Bmx ? now.flip : 0,
        speed: now instanceof Jetpack ? Math.hypot(now.vx, now.vz) : now?.speed,
        pack,
        run: run && { ...run },
        left: left && { x: left.bike.x, z: left.bike.z, down: left.down },
        rings: now instanceof Skydive ? now.passed : undefined,
        canopy: now instanceof Skydive && now.canopy !== undefined,
      };
    },
    // Back to walking without a landing. Another world also takes the pack.
    reset(all = false) {
      now = run = undefined;
      if (all) {
        pack = false;
        left = undefined;
      }
    },
    // E next to the rack, the stand and the counter, or in the park.
    action(p: Player, y: number) {
      if (now instanceof Bmx)
        return inPark(p) && !run && !now.flying
          ? {
              label:
                "Start a 60 s run" + (best.run ? " · Best " + best.run : ""),
              run() {
                run = { left: runTime, score: 0 };
                h.noise("go");
                h.say("60 seconds · Land as many tricks as you can", 4);
              },
            }
          : undefined;
      if (now || y > 2.2) return;
      if (left && near(p, left.bike, 1.9)) {
        const { bike } = left;
        return { label: "Get on the bike", run: () => mount(p, bike) };
      }
      if (near(p, rack, 4))
        return {
          label: "Take a bike",
          run: () => mount(p, new Bmx(rack.x + 5, rack.z + 1.4, -Math.PI / 2)),
        };
      if (near(p, stand, 3.4))
        return {
          label: pack ? "Hang up the jetpack" : "Put on the jetpack",
          run() {
            pack = !pack;
            h.noise("pickup");
            if (pack)
              h.say(
                h.touch
                  ? "Hold Fly to rise · Stick to move"
                  : "Hold Space · Rise   C · Sink   W A S D · Move",
                7,
              );
          },
        };
      if (near(p, counter, 4.6))
        return {
          label:
            "Skydive from 800 m" +
            (best.jump ? " · Best " + best.jump + " cr" : ""),
          run: () => jump(p),
        };
    },
    // F while something is under way. On foot it takes off the pack.
    stunt() {
      const it = now;
      if (it instanceof Bmx)
        return it.flying
          ? undefined
          : { label: "Get off", run: () => leave(it, false) };
      if (it instanceof Skydive)
        return it.canopy === undefined
          ? {
              label: "Open the parachute",
              run() {
                it.open();
                h.noise("shell");
                glideHint();
              },
            }
          : undefined;
      if (!it && pack)
        return {
          label: "Take off the jetpack",
          run() {
            pack = false;
          },
        };
    },
    // The jump key. Returns whether it was used here.
    hop(y: number) {
      if (now instanceof Bmx) {
        if (now.hop()) h.noise("land");
        return true;
      }
      if (now) return true;
      if (!pack) return false;
      h.free();
      now = new Jetpack(y + 0.05);
      if (!toldRise)
        h.say(
          h.touch
            ? "Hold Rise to climb · Let go to come down"
            : "Hold Space to climb · Let go to come down · C · Faster",
          5,
        );
      toldRise = true;
      return true;
    },
    // One step of 1/60 s. Returns the height above the street and the fall.
    step(
      dt: number,
      p: Player,
      i: Input,
      blocks: Block[],
      traffic: RoadUser[] = [],
    ) {
      const it = now!;
      if (it instanceof Bmx)
        rideStep(it, p, dt, i, blocks, it.y > 1.8 ? [] : around(p, traffic));
      else if (it instanceof Jetpack) jetStep(it, p, dt, i, blocks);
      else diveStep(it, p, dt, i, blocks);
      if (now === it) {
        if (it.y > 0.001) p.streetY = it.y;
        else delete p.streetY;
      }
      return it.y;
    },
    // Called with every frame while playing.
    breathe: () => blow(true),
    hush: () => blow(false),
    text() {
      if (now instanceof Bmx)
        return run
          ? Math.max(0, Math.ceil(run.left)) + " s · " + run.score + " points"
          : Math.round(Math.abs(now.speed) * 3.6) + " km/h";
      if (now instanceof Jetpack)
        return (
          Math.round(Math.hypot(now.vx, now.vz) * 3.6) +
          " km/h · " +
          Math.round(now.y) +
          " m"
        );
      if (now)
        return (
          Math.round(now.clear) +
          " m · " +
          Math.round(Math.hypot(now.vy, now.speed) * 3.6) +
          " km/h" +
          (now.canopy === undefined
            ? " · Ring " + Math.min(5, now.next + 1) + " / 5"
            : "")
        );
    },
    film(camera: T.PerspectiveCamera, p: Player, blocks: Block[]) {
      if (!now) return;
      const dive = now instanceof Skydive,
        open = now instanceof Skydive && now.canopy !== undefined,
        far = now instanceof Bmx ? 4.3 : open ? 10.5 : dive ? 5.4 : 5,
        up = now instanceof Bmx ? 1.05 : open ? 2.9 : 1.2,
        back = cameraDistance(p, far, blocks, now.y),
        pitch = limit(p.pitch - (dive ? 0.05 : 0.16), 1.2);
      camera.rotation.set(pitch, p.yaw, 0, "YXZ");
      camera.position.set(
        p.x + Math.sin(p.yaw) * back * Math.cos(pitch),
        Math.max(0.5, now.y + up - Math.sin(pitch) * back),
        p.z + Math.cos(p.yaw) * back * Math.cos(pitch),
      );
    },
    // Everything that is drawn. `body` is the explorer, already posed.
    draw(scene: T.Scene | undefined, p: Player, body: T.Object3D) {
      clock = p.time;
      yaw = p.yaw;
      if (!now) {
        view.rest();
        if (left && view.bike) view.bike.visible = true;
        if (left) view.place(left.bike, left.down);
        if (pack) view.wear(body, 0, clock);
      } else if (now instanceof Bmx && view.bike) view.bike.visible = true;
      view.update(scene, p, clock, now instanceof Skydive ? now : undefined);
    },
    dispose() {
      view.dispose();
      air?.dispose();
    },
  };
}
// Filtered noise: the roar of the jets or the wind of a fall.
function rush() {
  const ctx = new AudioContext(),
    seconds = 2,
    data = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate),
    wave = data.getChannelData(0);
  for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource(),
    tone = ctx.createBiquadFilter(),
    out = ctx.createGain();
  source.buffer = data;
  source.loop = true;
  tone.type = "lowpass";
  out.gain.value = 0;
  source.connect(tone).connect(out).connect(ctx.destination);
  source.start();
  return {
    set(level: number, pitch: number) {
      if (level > 0 && ctx.state === "suspended") void ctx.resume();
      out.gain.setTargetAtTime(level, ctx.currentTime, 0.12);
      if (pitch) tone.frequency.setTargetAtTime(pitch, ctx.currentTime, 0.12);
    },
    dispose: () => void ctx.close(),
  };
}
// People and moving vehicles near a rider, as circles.
function around(p: Player, traffic: RoadUser[]) {
  const list: Thing[] = pedestrians(p.time, p.x, p.z, 7).map((a) => ({
    x: a.x,
    z: a.z,
    r: 0.3,
  }));
  for (const b of traffic) {
    if (Math.hypot(b.x - p.x, b.z - p.z) > 14) continue;
    const yaw = b.yaw ?? heading(b),
      r = Math.min(b.w, b.d) / 2,
      half = Math.max(b.w, b.d) / 2 - r;
    for (const k of [-1, -0.33, 0.33, 1])
      list.push({
        x: b.x - Math.sin(yaw) * k * half,
        z: b.z - Math.cos(yaw) * k * half,
        r,
      });
  }
  return list;
}
