import { beforeAll, describe, expect, it } from "vitest";
import { unpack } from "./ghost";
import { dice, lay, run, start } from "./heat.kit";
import type { Game } from "./heat";
import {
  angle,
  decode,
  encode,
  gates,
  limit,
  metres,
  most,
  naming,
  type Plan,
} from "./track";

beforeAll(lay);
// Up a street, over a ramp, through barrels and over a strip.
const street: Plan = {
  laps: 0,
  pieces: [
    { k: 0, turn: 0, x: -98, z: 340 },
    { k: 1, turn: 0, x: -98, z: 290 },
    { k: 0, turn: 0, x: -98, z: 250 },
    { k: 2, turn: 0, x: -98, z: 225 },
    { k: 3, turn: 0, x: -98, z: 180 },
    { k: 0, turn: 0, x: -98, z: 150 },
    { k: 0, turn: 0, x: -98, z: 130 },
    { k: 0, turn: 0, x: -98, z: 110 },
  ],
};
const press = (g: Game, name: string) => {
  const i = g.planning()?.findIndex((r) => r.name === name) ?? -1;
  if (i < 0) throw new Error("no row " + name);
  g.choose(i);
};
// Steers towards the next gate until the run ends.
function finish(g: Game, seconds = 60) {
  let top = 0,
    high = 0;
  for (let i = 0; i < seconds * 15 && g.road.run; i++) {
    const q = g.road.next(),
      c = g.car!;
    const off = q
      ? Math.atan2(
          Math.sin(Math.atan2(-(q.x - c.x), -(q.z - c.z)) - c.yaw),
          Math.cos(Math.atan2(-(q.x - c.x), -(q.z - c.z)) - c.yaw),
        )
      : 0;
    run(g, 1 / 15, {
      forward: 1,
      right: Math.max(-1, Math.min(1, -off * 3)),
    });
    top = Math.max(top, g.car?.v.speed ?? 0);
    high = Math.max(high, g.car?.y ?? 0);
  }
  return { top, high };
}
describe("links to tracks", () => {
  it("keep every piece, and stay short", () => {
    const q = decode(encode(street))!;
    expect(q.plan).toEqual(street);
    expect(q.ghost).toBeUndefined();
    expect(encode(street).length).toBeLessThan(80);
    expect(naming(q.plan)).toBe(naming(street));
    expect(metres(street)).toBe(230);
    const full: Plan = {
      laps: 5,
      pieces: most.flatMap((n, k) =>
        Array.from({ length: n }, (_, i) => ({
          k,
          turn: k === 1 ? 18 : 23,
          x: i * 40.5 - 700,
          z: k * 60 - 500,
        })),
      ),
    };
    expect(decode(encode(full))!.plan).toEqual(full);
    expect(encode(full).length).toBeLessThan(600);
  });
  it("are refused when anything in them is wrong", () => {
    const good = encode(street);
    for (const bad of [
      "",
      "AAAA",
      "<script>alert(1)</script>",
      good.slice(1),
      good.slice(0, -1),
      good + "A",
      good.slice(0, 20) + (good[20] === "B" ? "C" : "B") + good.slice(21),
      "A".repeat(limit + 1),
    ])
      expect(decode(bad), bad.slice(0, 40)).toBeUndefined();
    const with_ = (q: Partial<Plan>) => encode({ ...street, ...q });
    expect(decode(with_({ laps: 4 }))).toBeUndefined();
    expect(decode(with_({ pieces: street.pieces.slice(0, 2) }))).toBe(
      undefined,
    );
    // One piece too many of a kind, one too far away, one ramp at an angle.
    const extra = Array.from({ length: most[1] + 1 }, () => street.pieces[1]);
    expect(
      decode(with_({ pieces: [...street.pieces, ...extra] })),
    ).toBeUndefined();
    expect(
      decode(
        with_({ pieces: [...street.pieces, { k: 0, turn: 0, x: 9000, z: 0 }] }),
      ),
    ).toBeUndefined();
    expect(
      decode(
        with_({ pieces: [...street.pieces, { k: 1, turn: 2, x: 0, z: 0 }] }),
      ),
    ).toBeUndefined();
  });
  it("never bring numbers that break the game", () => {
    // Random bytes behind a correct sum, which any stranger can compute.
    const letters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
      roll = dice(3),
      ghost = {
        time: 12.4,
        gates: [3, 6, 9, 12.4],
        body: { kind: "car", model: 6 },
        path: Array.from({ length: 63 * 6 }, (_, i) => (i % 6 === 2 ? -40 : 0)),
      },
      base = encode(street, ghost);
    const bytes = [...atob(base.replace(/-/g, "+").replace(/_/g, "/"))].map(
        (c) => c.charCodeAt(0),
      ),
      seal = (list: number[]) => {
        const h = list.reduce(
            (a, b) => Math.imul(a ^ b, 16777619) >>> 0,
            2166136261,
          ),
          all = [...list, (h >> 8) & 255, h & 255];
        let out = "";
        for (let i = 0; i < all.length; i += 3) {
          const n =
            (all[i] << 16) | ((all[i + 1] ?? 0) << 8) | (all[i + 2] ?? 0);
          for (let j = 0; j < Math.min(4, all.length - i + 1); j++)
            out += letters[(n >> (18 - 6 * j)) & 63];
        }
        return out;
      };
    const body = bytes.slice(0, -2);
    expect(decode(seal(body))).toEqual(decode(base));
    expect(decode(base)!.ghost).toBeDefined();
    let through = 0;
    for (let i = 0; i < 2500; i++) {
      const list = body.slice();
      for (let n = 0; n <= roll() * 3; n++)
        list[Math.floor(roll() * list.length)] = Math.floor(roll() * 256);
      if (roll() < 0.2) list.length = Math.floor(roll() * list.length);
      const q = decode(seal(list));
      if (!q) continue;
      through++;
      expect(gates(q.plan).length).toBeGreaterThan(1);
      for (const p of q.plan.pieces)
        expect(Math.abs(p.x) + Math.abs(p.z)).toBeLessThan(16001);
      for (const p of q.ghost ? unpack(q.ghost.path) : [])
        for (const n of Object.values(p))
          expect(Number.isFinite(n) && Math.abs(n) < 8001).toBe(true);
    }
    expect(through).toBeGreaterThan(50);
  });
});
describe("a track of one's own", () => {
  it("is built on the phone, piece by piece", () => {
    const g = start();
    g.place(-98, 340);
    g.phone.toggle(true, "tracks");
    press(g, "New track");
    expect(g.road.building).toBe(true);
    press(g, "Gate");
    expect(g.road.plan!.pieces).toEqual([{ k: 0, turn: 0, x: -98, z: 335 }]);
    // Not twice in the same place.
    press(g, "Gate");
    expect(g.road.plan!.pieces).toHaveLength(1);
    g.place(-98, 300);
    press(g, "Ramp");
    g.place(-98, 260);
    press(g, "Boost strip");
    g.place(-98, 240);
    press(g, "Barrels");
    expect(g.road.barrels).toHaveLength(3);
    press(g, "Take back");
    expect(g.road.barrels).toHaveLength(0);
    // One gate is not enough.
    press(g, "Ready");
    press(g, "Drive it");
    expect(g.road.run).toBeUndefined();
    press(g, "Change it");
    g.place(-98, 200);
    press(g, "Gate");
    press(g, "Laps");
    press(g, "Ready");
    press(g, "Drive it");
    expect(g.message).toContain("three gates");
    const saved = JSON.parse(JSON.stringify(g.road.save())),
      again = start();
    again.road.load(saved);
    expect(again.road.own).toEqual(g.road.own);
    again.road.load(["nonsense", 5, null]);
    expect(again.road.own).toEqual([]);
  });
  it("has ramps that no car stops at", () => {
    for (const model of [0, 1, 2, 3, 4, 5, 6, 7, 8])
      for (const speed of [9, 20, 34]) {
        const g = start();
        g.road.load([encode(street)]);
        g.phone.toggle(true, "tracks");
        press(g, "Track 1");
        press(g, "Drive it");
        run(g, 3.2);
        Object.assign(g.car!, { model, z: 305 });
        g.car!.v.speed = speed;
        let slow = speed;
        run(g, 3, { forward: 1 }, () => {
          slow = Math.min(slow, g.car!.v.speed);
          return g.car!.z < 283;
        });
        expect(slow, model + " at " + speed).toBeGreaterThan(speed * 0.8);
        expect(g.car!.y, model + " at " + speed).toBeGreaterThan(1);
      }
  }, 60000);
  it("has ramps that stop whoever comes from the wrong end", () => {
    const g = start();
    g.road.load([encode(street)]);
    g.phone.toggle(true, "tracks");
    press(g, "Track 1");
    press(g, "Drive it");
    run(g, 3.2);
    Object.assign(g.car!, { z: 272, yaw: Math.PI });
    g.car!.v.speed = 12;
    run(g, 1.5, { forward: 1 });
    expect(g.car!.z).toBeLessThan(286);
  });
  it("is driven against the clock, and once more against the ghost", () => {
    const g = start();
    g.road.load([encode(street)]);
    g.phone.toggle(true, "tracks");
    press(g, "Track 1");
    press(g, "Drive it");
    expect(g.phone.open).toBe(false);
    expect(g.car).toBeDefined();
    const z = g.car!.z;
    run(g, 2.5, { forward: 1 });
    expect(g.car!.z).toBeCloseTo(z, 1);
    expect(g.traffic).toHaveLength(0);
    run(g, 1);
    const { top, high } = finish(g);
    expect(g.road.run).toBeUndefined();
    expect(g.banner!.title).toMatch(/^Track 1 · \d+\.\d s$/);
    // Over the ramp and higher than its lip, and pushed by the strip.
    expect(high).toBeGreaterThan(1.9);
    expect(top).toBeGreaterThan(20);
    expect(g.road.stats.built).toBe(true);
    const best = g.shade.best.get(naming(street))!;
    expect(best.gates).toHaveLength(4);
    // The link carries the same run.
    const sent = encode(street, best),
      q = decode(sent)!;
    expect(sent.length).toBeLessThan(1500);
    expect(q.ghost!.time).toBe(best.time);
    const a = unpack(best.path),
      b = unpack(q.ghost!.path);
    for (let i = 0; i < Math.min(a.length, b.length); i++)
      expect(Math.hypot(a[i].x - b[i].x, a[i].z - b[i].z)).toBeLessThan(1.2);
    // No money, and nothing for the week.
    expect(g.player.cash).toBe(0);
    g.road.go();
    run(g, 5);
    expect(g.shade.now).toBeDefined();
  }, 60000);
  it("arrives by link with a ghost, which can be beaten and kept", () => {
    const maker = start();
    maker.road.load([encode(street)]);
    maker.phone.toggle(true, "tracks");
    press(maker, "Track 1");
    maker.road.go();
    run(maker, 3.1);
    // Somebody who started late.
    run(maker, 4);
    finish(maker);
    const slow = maker.shade.best.get(naming(street))!,
      g = start();
    expect(g.road.invite("garbage")).toBeUndefined();
    const about = g.road.invite(encode(street, slow))!;
    expect(about).toEqual({ gates: 5, metres: 230, time: slow.time });
    expect(g.road.own).toHaveLength(0);
    g.road.go();
    run(g, 3.1);
    finish(g);
    expect(g.banner!.title).toContain("Track from a link");
    expect(g.banner!.line).toContain("faster than your ghost");
    expect(g.road.stats).toEqual({ built: false, passed: true });
    g.phone.toggle(true, "tracks");
    press(g, "Back");
    press(g, "Clear the streets");
    expect(g.road.plan).toBeUndefined();
    g.road.invite(encode(street));
    g.phone.toggle(true, "tracks");
    press(g, "Keep it");
    expect(g.road.own).toHaveLength(1);
    // A better run of one's own is not replaced by the one in the link.
    const mine = g.shade.best.get(naming(street))!.time;
    g.road.invite(encode(street, slow));
    expect(g.shade.best.get(naming(street))!.time).toBe(mine);
  }, 60000);
  it("lets go when it is called off, and goes back to the last gate", () => {
    const g = start();
    g.road.load([encode(street)]);
    g.phone.toggle(true, "tracks");
    press(g, "Track 1");
    g.road.go();
    run(g, 3.1);
    for (let i = 0; i < 40 && g.road.run!.done < 1; i++) {
      run(g, 0.25, { forward: 1 });
    }
    expect(g.road.run!.done).toBe(1);
    run(g, 2);
    g.reload();
    expect(g.car!.z).toBeCloseTo(250, 0);
    expect(angle(street.pieces[2])).toBe(0);
    g.phone.toggle(true);
    press(g, "Call it off");
    expect(g.road.run).toBeUndefined();
    expect(g.shade.id).toBeUndefined();
    // Not while the police are looking.
    g.law.raise(2, g.player.x, g.player.z);
    g.road.go();
    expect(g.road.run).toBeUndefined();
  }, 60000);
});
