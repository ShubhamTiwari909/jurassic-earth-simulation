import { afterEach, beforeAll, expect, it } from "vitest";
import { capers } from "./capers";
import { ours } from "./gangs";
import { heat } from "./heat";
import { dice, lay, run, start, type Game } from "./heat.kit";
import { contacts, corners, districts } from "./hoods";
import { answer, full } from "./turf";

beforeAll(lay, 60000);
afterEach(() => new Promise<void>((done) => setTimeout(done, 5)));
// Beats everybody who fights, once a second.
function sweep(g: Game, seconds: number, until: () => boolean) {
  for (let i = 0; i < seconds; i++) {
    for (const q of g.people.slice())
      if (q.gang !== undefined && q.gang !== ours && q.state === "fight")
        g.blast(q.x, q.y + 1, q.z, 200, 2, true);
    if (run(g, 1, {}, () => ((g.player.hp = 100), until()))) return true;
  }
  return false;
}
const owned = (...list: number[]) => ({
  owner: [0, 1, 2, 3].map((i) => (list.includes(i) ? ours : i)),
  till: [0, 0, 0, 0],
});

it("turns four knocked-out members into a war and three waves into a hood", () => {
  const g = start();
  g.place(-250, -147);
  run(g, 1.5);
  expect(g.turf.war).toBeUndefined();
  const ring = g.people.filter((q) => q.corner === 0);
  for (let n = 1; n <= 4; n++) {
    const q = ring[n - 1] ?? g.person("gang", -250, -160, { gang: 0 });
    g.player.hp = 100;
    g.blast(q.x, q.y + 1, q.z, 300, 0.6, true);
    expect(!!g.turf.war).toBe(n >= 4);
  }
  expect(g.turf.order!.text).toContain("Wave 1 of 3");
  const cash = g.player.cash;
  let waves = 0;
  expect(
    sweep(g, 120, () => {
      waves = Math.max(waves, g.turf.war?.wave ?? 0);
      return !g.turf.war;
    }),
  ).toBe(true);
  expect(waves).toBe(3);
  expect(g.turf.owner).toEqual([ours, 1, 2, 3]);
  expect(g.player.cash - cash).toBeGreaterThanOrEqual(600);
  // The police stayed out of it.
  expect(g.law.stars).toBeLessThan(3);
  // The own people move in after a while.
  g.place(0, 90);
  run(g, 2);
  g.place(-250, -112);
  run(g, 3);
  const crew = g.people.filter((q) => q.corner === 0);
  expect(crew.length).toBeGreaterThan(0);
  expect(crew.every((q) => q.gang === ours)).toBe(true);
  // Shooting one of them is a mistake, not a war.
  g.blast(crew[0].x, 1, crew[0].z, 300, 0.6, true);
  run(g, 1);
  expect(g.turf.war).toBeUndefined();
  expect(g.people.some((q) => q.gang === ours && q.mad)).toBe(false);
}, 30000);

it("pays at the ring, up to a limit, and keeps it in the save", () => {
  const g = start({ turf: owned(1), cash: 0 });
  g.place(contacts[1].x, contacts[1].z);
  run(g, 20);
  const act = g.action()!;
  expect(act.label).toMatch(/Collect (19|20) credits/);
  act.run();
  expect(g.player.cash).toBeGreaterThanOrEqual(19);
  expect(g.turf.till[1]).toBe(0);
  g.turf.till[1] = full - 1;
  run(g, 5);
  expect(g.turf.till[1]).toBe(full);
  const again = heat(dice(), JSON.parse(JSON.stringify(g.save())));
  expect(again.turf.owner).toEqual([0, ours, 2, 3]);
  expect(again.turf.till[1]).toBe(full);
  // Older and broken saves start with the four gangs at home.
  for (const turf of [undefined, {}, { owner: [9, "x", -1, 2.5], till: [NaN] }])
    expect(heat(dice(), { turf } as never).turf.owner).toEqual([0, 1, 2, 3]);
});

it("ends a war for whoever leaves or falls", () => {
  const g = start();
  g.place(-250, -147);
  g.turf.start(0, 0, false);
  run(g, 2);
  g.place(0, 90);
  run(g, 10);
  expect(g.turf.war).toBeDefined();
  run(g, 6);
  expect(g.turf.war).toBeUndefined();
  expect(g.turf.owner[0]).toBe(0);
  const h = start({ turf: owned(2) });
  h.place(contacts[2].x, contacts[2].z);
  h.turf.start(2, 0, true);
  h.blast(h.player.x, 1, h.player.z, 900, 5, false);
  run(h, 0.2);
  expect(h.down).toBeDefined();
  expect(h.turf.war).toBeUndefined();
  // The attackers have it now.
  expect(h.turf.owner[2]).toBe(0);
}, 30000);

it("calls for help, and gives the hood away when nobody comes", () => {
  const g = start({ turf: owned(3) });
  g.place(0, 90);
  g.turf.provoke();
  run(g, 1);
  expect(g.turf.call).toMatchObject({ i: 3 });
  expect(g.turf.order!.text).toBe("Defend Belmira Heights");
  expect(g.goal()).toMatchObject(contacts[3]);
  run(g, 20);
  g.place(contacts[3].x, contacts[3].z);
  run(g, 0.5);
  expect(g.turf.war).toMatchObject({ i: 3, hold: true });
  expect(sweep(g, 90, () => !g.turf.war)).toBe(true);
  expect(g.turf.owner[3]).toBe(ours);
  const h = start({ turf: owned(3) });
  h.place(0, 90);
  h.turf.provoke();
  run(h, answer + 2);
  expect(h.turf.owner[3]).not.toBe(ours);
  expect(h.turf.call).toBeUndefined();
}, 30000);

it("keeps wars and jobs apart", () => {
  const g = start({ turf: owned(0) });
  const { at } = capers[0];
  g.place(at.x, at.z);
  run(g, 0.2);
  g.action()!.run();
  expect(g.job).toBeDefined();
  g.turf.provoke();
  run(g, 3);
  expect(g.turf.call).toBeUndefined();
  g.abandon();
  g.place(at.x, at.z);
  g.turf.start(0, 0, false);
  expect(g.action()?.label ?? "").not.toContain("Start");
});

it.each(districts.map((d, i) => [d.name, i] as const))(
  "brings every fighter to the player in %s",
  async (_, i) => {
    for (const c of corners.filter((c) => c.gang === i)) {
      // Lets the runner breathe.
      await new Promise((done) => setTimeout(done, 5));
      const g = start();
      // From above, onto a terrace or the pier.
      g.place(c.x, c.z, 4);
      run(g, 1.5);
      g.turf.start(i, i, false);
      run(g, 3.5);
      let hits = 0;
      const met = new Set<number>();
      run(g, 45, {}, () => {
        if (g.player.hp < 100) hits++;
        g.player.hp = 100;
        for (const q of g.people)
          if (q.mad && q.state === "fight" && q.aim > 0.9) met.add(q.id);
        return false;
      });
      const all = g.people.filter((q) => q.mad && q.state === "fight");
      expect(all.length).toBeGreaterThan(2);
      expect([c, all.filter((q) => !met.has(q.id)).length]).toEqual([c, 0]);
      expect(hits).toBeGreaterThan(3);
    }
  },
  60000,
);
