import { it, expect, describe } from "vitest";
import { Object3D, Vector3 } from "three";
import { chooser, meets, styles, zoneAt, type Blow, type Style } from "./blow";
import { capacity, Fall, falls, lifetime, standing, type Solid } from "./falls";

const blow = (more: Partial<Blow> = {}): Blow => ({
  cause: "bullet",
  zone: "body",
  x: 0,
  y: 1.3,
  z: 0,
  dx: 0,
  dz: -1,
  side: 0,
  power: 1,
  ...more,
});
function drop(style: Style, more: Partial<Blow> = {}, solids: Solid[] = []) {
  const a = new Fall();
  a.start(
    {
      points: standing.map((p) => p.clone()),
      rest: standing,
      scale: 1,
      yaw: 0,
      speed: 0.86,
      kind: 0,
      id: 0,
      coat: 1,
      solids,
    },
    blow(more),
    style,
    () => 0.5,
  );
  return a;
}
const causes: Record<Style, Partial<Blow>> = {
  crumple: {},
  knees: {},
  back: { zone: "head" },
  forward: { zone: "leg" },
  spin: { zone: "arm", side: 0.3 },
  thrown: { cause: "pellets", power: 7 },
  flung: { cause: "blast", power: 0.9 },
  tumble: { cause: "car", power: 15 },
  slump: {},
  roll: {},
};
describe("falling bodies", () => {
  it.each(styles)("%s ends lying on the ground in one piece", (style) => {
    const a = drop(style, causes[style]);
    let steps = 0;
    while (!a.asleep && steps++ < 600) a.step();
    expect(a.age).toBeLessThan(7.1);
    expect(a.points.every((p) => Number.isFinite(p.length()))).toBe(true);
    expect(Math.min(...a.points.map((p) => p.y))).toBeGreaterThan(0.03);
    expect(a.points[4].y).toBeLessThan(0.5);
    expect(a.points[0].y).toBeLessThan(0.45);
    // Thighs and upper arms keep their length.
    for (const [i, j] of [
      [0, 9],
      [2, 5],
    ])
      expect(
        Math.abs(
          a.points[i].distanceTo(a.points[j]) -
            standing[i].distanceTo(standing[j]),
        ),
      ).toBeLessThan(0.04);
  });
  it("never lifts a body that has come down", () => {
    for (const style of styles)
      for (let n = 0; n < 24; n++) {
        const a = drop(style, causes[style]);
        // Catch the walk at different steps, crossed legs included.
        for (const i of [9, 10, 11, 12]) {
          const shift = new Vector3(
            0.2 * Math.sin(n * 1.7 + i),
            0,
            0.25 * Math.sin(n * 0.9 + i * Math.PI),
          );
          a.points[i].add(shift);
          a.last[i].add(shift);
        }
        let low = 9;
        while (!a.asleep) {
          a.step();
          const { y } = a.points[4];
          if (y < 0.4) low = Math.min(low, y);
          if (low < 1) expect(y - low).toBeLessThan(0.35);
        }
      }
  });
  it("throws bodies further the harder they are hit", () => {
    const far = (s: Style) => {
      const a = drop(s, causes[s]);
      while (!a.asleep) a.step();
      return -a.points[0].z;
    };
    expect(far("thrown")).toBeGreaterThan(far("back") + 0.5);
    expect(far("flung")).toBeGreaterThan(far("thrown") + 0.5);
  });
  it("lands on solid things and never inside walls", () => {
    const car = { x: 0, z: -2, w: 6, d: 3, h: 0.85 },
      wall = { x: 0, z: -3, w: 30, d: 4, h: 20 };
    const on = drop("flung", { cause: "blast", power: 0.2 }, [
      { ...car, d: 40, z: -20.5 },
    ]);
    const against = drop("flung", causes.flung, [wall]);
    for (let i = 0; i < 420; i++) {
      on.step();
      against.step();
    }
    expect(against.points.every((p) => p.z > -1.01)).toBe(true);
    for (const p of on.points) expect(p.z > -0.45 || p.y > 0.85).toBe(true);
  });
  it("keeps bodies for twenty seconds within a limit", () => {
    const f = falls();
    for (let i = 0; i < 12; i++)
      f.next(8).start(
        {
          points: standing.map((p) => p.clone()),
          rest: standing,
          scale: 1,
          yaw: 0,
          speed: 0,
          kind: 0,
          id: i,
          coat: 1,
        },
        blow(),
        "crumple",
      );
    expect(f.pool).toHaveLength(capacity);
    expect(f.pool.filter((a) => a.age < lifetime)).toHaveLength(8);
    let drawn = 0;
    f.draw(new Object3D(), () => drawn++);
    expect(drawn).toBe(12 * 10);
    for (let i = 0; i < 19 * 60; i++) f.tick(1 / 60);
    expect(f.pool.filter((a) => a.age < lifetime)).toHaveLength(8);
    for (let i = 0; i < 3 * 60; i++) f.tick(1 / 60);
    drawn = 0;
    f.draw(new Object3D(), () => drawn++);
    expect(drawn).toBe(0);
    f.clear();
    expect(f.pool.every((a) => a.age === Infinity)).toBe(true);
  });
});
describe("hits", () => {
  it("tells the head, body, arms and legs apart", () => {
    expect(zoneAt(0.93, 0.05)).toBe("head");
    expect(zoneAt(0.93, 0.3)).toBe("body");
    expect(zoneAt(0.65, 0)).toBe("body");
    expect(zoneAt(0.65, -0.3)).toBe("arm");
    expect(zoneAt(0.2, 0.1)).toBe("leg");
    // Crawlers can be hit along their whole length, from near and far.
    for (const d of [2, 2.5, 4, 8, 20]) {
      const aim = (at: number, y: number) => (y - 1.55) / at;
      const face = meets(1.55, aim(d - 0.75, 0.35), d)!;
      expect(zoneAt(face - d + 0.95, 0, true)).toBe("head");
      const back = meets(1.55, aim(d + 0.6, 0.2), d)!;
      expect(back).toBeGreaterThan(0);
      if (d < 3) expect(zoneAt(back - d + 0.95, 0, true)).toBe("body");
      expect(meets(1.55, aim(d - 1.3, 0), d)).toBeUndefined();
      expect(meets(1.55, 0, d)).toBeUndefined();
    }
  });
  it("suits the fall to the cause and never repeats it", () => {
    for (const crawling of [false, true])
      for (const b of Object.values(causes)) {
        const pick = chooser();
        let last = "";
        for (let i = 0; i < 40; i++) {
          const next = pick(blow(b), crawling);
          expect(next).not.toBe(last);
          last = next;
        }
      }
    const pick = chooser();
    expect(["flung", "tumble"]).toContain(pick(blow(causes.flung)));
    expect(["thrown", "spin"]).toContain(pick(blow(causes.thrown)));
  });
});
