import { beforeAll, describe, expect, it } from "vitest";
import { tidy } from "./album";
import { capers } from "./capers";
import { columns } from "./columns";
import { hill, inland } from "./country";
import { filler, gossip, jobs, matches, memory, renown } from "./gossip";
import { blocks, free, lay, run, start } from "./heat.kit";

beforeAll(lay, 60000);
const alone = (saved?: object) => {
  const said: string[] = [],
    raised: number[] = [];
  const w = {
    lines: [{ name: "Story jobs", have: 0, of: 20 }],
    stars: 0,
    clothes: 0,
    car: undefined as string | undefined,
    paint: undefined as number | undefined,
    near: [] as { x: number; z: number }[],
    people: [] as any[],
    searches: 0,
    done: 0,
  };
  const talk = gossip(
    {
      p: { x: 0, y: 0, z: 0, speed: 0 },
      people: () => w.people,
      lines: () => w.lines,
      latest: () => "the big wheel",
      guise: () => ({
        clothes: w.clothes,
        outfit: "Coat " + w.clothes,
        car: w.car,
        paint: w.paint,
      }),
      stars: () => w.stars,
      officers: () => w.near,
      clear: () => true,
      busy: () => false,
      say: (text) => said.push(text),
      raise: () => raised.push(1),
      tolls: () => ({ heists: 0, ghosts: 0 }),
      search: () => void w.searches++,
    },
    saved,
  );
  const go = (seconds: number, on = false) => {
    for (let i = 0; i < seconds * 20; i++)
      talk.step(1 / 20, on, false, () => w.done);
  };
  return { talk, w, said, raised, go };
};
describe("the news", () => {
  it("has a story for every job, and none of them twice", () => {
    expect(jobs).toHaveLength(capers.length);
    const all = [...jobs, ...filler];
    expect(new Set(all.map((q) => q.head)).size).toBe(all.length);
    for (const q of all) expect(q.line.length).toBeLessThan(160);
  });
  it("prints what changed, but not what was there before", () => {
    const { talk, w, go } = alone();
    w.lines[0].have = 4;
    go(2);
    expect(talk.press).toHaveLength(0);
    w.lines = [{ name: "Story jobs", have: 5, of: 20 }];
    go(2);
    expect(talk.press[0].head).toBe(jobs[4].head);
    w.lines = [...w.lines, { name: "Sights on a photo", have: 1, of: 10 }];
    go(2);
    expect(talk.press[0].head).toBe("Picture of the day: the big wheel");
    expect(talk.press[0].line).not.toContain("{}");
  });
  it("reads each story once on the radio, and waits while it is off", () => {
    const { talk, go } = alone();
    talk.print(jobs[0]);
    go(60);
    expect(talk.air).toBeUndefined();
    go(5, true);
    expect(talk.air?.head).toBe(jobs[0].head);
    // Off in the middle, and on again.
    go(1);
    expect(talk.air).toBeUndefined();
    go(5, true);
    expect(talk.air?.head).toBe(jobs[0].head);
    go(20, true);
    expect(talk.air).toBeUndefined();
    for (let i = 0; i < 90 && !talk.air; i++) go(1, true);
    expect(filler.map((q) => q.head)).toContain(talk.air?.head);
  });
  it("keeps five stories and drops what is broken in a save", () => {
    const { talk } = alone({ press: [{ head: 4 }, null, jobs[1]] });
    expect(talk.press.map((q) => q.head)).toEqual([jobs[1].head]);
    jobs.forEach(talk.print);
    expect(talk.save().press).toHaveLength(5);
    expect(alone({ press: "no" }).talk.press).toEqual([]);
  });
});
describe("the description", () => {
  const hunted = () => {
    const all = alone();
    all.w.stars = 3;
    all.go(1);
    all.w.stars = 0;
    expect(all.talk.lost()).toContain("clothes");
    return all;
  };
  it("only follows a big chase, and fades", () => {
    const small = alone();
    small.w.stars = 2;
    small.go(1);
    small.w.stars = 0;
    expect(small.talk.lost()).toBe("They lost you.");
    expect(small.talk.wanted).toBeUndefined();
    const { talk, w, go } = hunted();
    go(memory - 5);
    expect(talk.wanted).toBeDefined();
    expect(w.searches).toBeGreaterThan(1);
    go(10);
    expect(talk.wanted).toBeUndefined();
  });
  it("brings the police back, unless the clothes changed", () => {
    const a = hunted();
    a.w.near = [{ x: 5, z: 5 }];
    a.go(1);
    expect(a.raised).toHaveLength(1);
    const b = hunted();
    b.w.clothes = 1;
    b.w.near = [{ x: 5, z: 5 }];
    b.go(1);
    expect(b.raised).toHaveLength(0);
    expect(b.talk.slipped).toBe(true);
  });
  it("tells cars apart by model and paint", () => {
    const red = { clothes: 0, outfit: "", car: "Zephyr wedge", paint: 1 };
    expect(matches(red, { ...red, clothes: 2 })).toBe(true);
    expect(matches(red, { ...red, paint: 2 })).toBe(false);
    expect(matches(red, { ...red, car: undefined })).toBe(false);
  });
});
describe("people", () => {
  it("say nothing to a stranger and stop for somebody known", () => {
    const a = alone();
    const walker = { x: 2, y: 0, z: 2, yaw: 0, role: "civil", state: "walk" };
    a.w.people = [walker];
    a.go(30);
    expect(a.said).toHaveLength(0);
    a.w.done = 30;
    a.go(30);
    expect(a.said.length).toBeGreaterThan(0);
    expect((walker as { awe?: number }).awe).toBeGreaterThan(0);
    expect([0, 10, 30, 80].map(renown)).toEqual([0, 1, 2, 3]);
  });
});
describe("in the city", () => {
  it("hangs the paper where people can stand and cars do not drive", () => {
    expect(columns.length).toBeGreaterThan(8);
    for (const c of columns) {
      // Itself is a block, so the free ring around it counts.
      const ring = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) =>
        free(
          c.x + 1.7 * Math.sin((i * Math.PI) / 4),
          c.z + 1.7 * Math.cos((i * Math.PI) / 4),
        ),
      );
      expect(ring.length, c.x + "," + c.z).toBeGreaterThan(4);
      const others = blocks.filter(
        (b) =>
          !(b.x === c.x && b.z === c.z) &&
          (b.base ?? 0) < 3 &&
          Math.abs(b.x - c.x) < b.w / 2 + 0.8 &&
          Math.abs(b.z - c.z) < b.d / 2 + 0.8,
      );
      expect(others, c.x + "," + c.z).toHaveLength(0);
      if (inland(c.x, c.z)) expect(hill(c.x, c.z)).toBeCloseTo(c.y);
      else
        for (const v of [c.x, c.z])
          expect(Math.abs(v - Math.round(v / 100) * 100)).toBeGreaterThan(8.6);
    }
  });
  it("opens the paper at a column and the wall at home", () => {
    const g = start({ estate: { owned: ["loft"], home: "loft" } });
    g.place(columns[0].x + 1.4, columns[0].z);
    run(g, 0.2);
    expect(g.action()?.label).toBe("Read the paper");
    g.action()!.run();
    expect(g.screen).toBe("paper");
    g.place(-488.5, -188.5);
    run(g, 0.2);
    expect(g.planning()?.map((r) => r.name)).toEqual([
      "Photo wall",
      "The paper",
      "Clothes",
    ]);
    g.choose(0);
    expect(g.screen).toBe("wall");
    g.choose(2);
    expect(g.outfit).toBe(1);
  });
  it("describes a chase, sends a patrol car, and comes back for a match", () => {
    const g = start();
    g.place(-88.5, -40);
    run(g, 1);
    g.law.raise(3, g.player.x, g.player.z);
    run(g, 0.2);
    g.cars.length = g.people.length = 0;
    g.law.unseen = 99;
    run(g, 0.1);
    expect(g.message).toContain("describes");
    expect(g.talk.wanted?.outfit).toBe("Traveller");
    expect(g.save().press?.[0].head).toBe("Lost at the next corner");
    expect(run(g, 60, {}, () => g.law.stars > 0)).toBe(true);
    // Nothing hangs in the air after a reload.
    expect(start(g.save()).talk.wanted).toBeUndefined();
  });
});
describe("photos", () => {
  it("keeps only pictures, and only as many as fit", () => {
    const one = { src: "data:image/jpeg;base64,AA", text: "Sea" };
    expect(tidy([one, { src: "http://x/y.jpg", text: "" }, 4, null])).toEqual([
      one,
    ]);
    expect(tidy(Array(20).fill(one))).toHaveLength(8);
    expect(tidy({})).toEqual([]);
  });
});
