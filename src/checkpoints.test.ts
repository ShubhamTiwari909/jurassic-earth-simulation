import { beforeAll, expect, it } from "vitest";
import * as T from "three";
import { capers } from "./capers";
import { facade } from "./facade";
import { corners } from "./hoods";
import { lay, run, start } from "./heat.kit";
import { rainfall } from "./sky";
import { seat } from "./sitters";

beforeAll(lay);
const said = (g: ReturnType<typeof start>) => g.action()?.label;

it("goes on from the last checkpoint after a new visit", () => {
  const g = start({ done: 2, step: 2 });
  g.place(capers[2].at.x, capers[2].at.z);
  expect(said(g)).toBe("Start “Loud Neighbours”");
  g.action()!.run();
  expect(g.stage()!.text).toBe("Pick up the flight case");
  // The beaten crew does not come back.
  expect(g.people.some((q) => q.tag === "rust")).toBe(false);
  expect(g.save().step).toBe(2);
});
it("ignores checkpoints that do not exist", () => {
  for (const step of [1, 4, 99, -1, NaN, "x", null]) {
    const g = start({ done: 2, step });
    g.place(capers[2].at.x, capers[2].at.z);
    g.action()!.run();
    expect(g.job!.step).toBe(0);
  }
  expect(start({ done: capers.length, step: 2 }).save().step).toBeUndefined();
});
it("saves a checkpoint, and forgets it once the job is done", () => {
  const g = start({ done: 2, cash: 0 });
  g.begin();
  const job = g.job!;
  g.place(-300, -200);
  run(g, 2, {}, () => job.step > 0);
  expect(g.save().step).toBeUndefined();
  for (const q of g.people) if (q.tag === "rust") q.state = "down";
  run(g, 1, {}, () => job.step > 1);
  expect(g.changed()).toBe(true);
  expect(g.save().step).toBe(2);
  g.place(-311.5, -211.5);
  run(g, 2, {}, () => job.step > 2);
  g.law.clear();
  run(g, 1, {}, () => job.step > 3);
  g.place(capers[2].at.x, capers[2].at.z);
  run(g, 1, {}, () => !g.job);
  expect(g.progress).toBe(3);
  expect(g.save().step).toBeUndefined();
});
it("brings the player straight back to a failed job, with a vest", () => {
  const g = start({ done: 0 });
  g.begin();
  g.player.hp = 0.1;
  g.place(300, -300);
  g.abandon();
  expect(g.job).toBeUndefined();
  expect(said(g)).toBe("Try “Fresh Paint” again");
  g.action()!.run();
  expect(g.job?.c.name).toBe("Fresh Paint");
  expect(
    Math.hypot(g.player.x - capers[0].at.x, g.player.z - capers[0].at.z),
  ).toBeLessThan(1);
  expect(g.player.hp).toBe(100);
  expect(g.player.armour).toBeGreaterThanOrEqual(50);
});
it("offers another try only for a while, and never with police around", () => {
  const g = start({ done: 0 });
  g.begin();
  g.place(300, -300);
  g.abandon();
  g.law.raise(2, 300, -300);
  expect(said(g) ?? "").not.toContain("Try");
  g.law.clear();
  g.place(300, -300);
  run(g, 26);
  expect(said(g) ?? "").not.toContain("Try");
});
it("lets the courier wait until the player comes close", () => {
  const g = start({ done: 3 });
  g.place(capers[3].at.x, capers[3].at.z);
  g.action()!.run();
  const c = g.cars.find((c) => c.tag === "courier")!,
    from = { x: c.x, z: c.z };
  run(g, 45);
  expect(g.job).toBeDefined();
  expect(Math.hypot(c.x - from.x, c.z - from.z)).toBeLessThan(1);
  g.place(c.x - 12, c.z);
  run(g, 5);
  expect(Math.hypot(c.x - from.x, c.z - from.z)).toBeGreaterThan(15);
});
it("lets gang members walk over to each other", () => {
  const c = corners[0],
    g = start({ done: 1 });
  g.place(c.x + 34, c.z + 34);
  run(g, 1);
  const own = g.people.filter((q) => q.corner === 0),
    from = own.map((q) => ({ q, x: q.x, z: q.z }));
  expect(own.length).toBeGreaterThan(1);
  const moved = new Set<number>();
  run(g, 40, {}, () => {
    for (const { q, x, z } of from) {
      const d = Math.hypot(q.x - x, q.z - z);
      if (d > 1.4) moved.add(q.id);
      // Nobody leaves the corner.
      if (q.state === "post") expect(d).toBeLessThan(4.5);
    }
    return false;
  });
  expect(moved.size).toBeGreaterThan(0);
});
it("writes a rain shader without broken numbers", () => {
  const { vertexShader } = rainfall(true, { value: 0 }, { value: 1 })
    .material as T.ShaderMaterial;
  expect(vertexShader).toContain("world.x-(");
  expect(vertexShader).not.toMatch(/--|NaN|undefined/);
});
it("keeps the building style the same across a wall", () => {
  const shader = {
    uniforms: {},
    vertexShader: "#include <common>",
    fragmentShader: "#include <common>",
  };
  facade().onBeforeCompile(shader as never, undefined as never);
  expect(shader.vertexShader).toContain("flat varying vec2 facadeSeed");
  expect(shader.fragmentShader).toContain("flat varying vec2 facadeSeed");
});
it("has seats only in cars with a cabin", () => {
  expect(seat(0, 0)!.x).toBeLessThan(0);
  expect(seat(0, 1)!.x).toBeGreaterThan(0);
  expect(seat(0, 2)).toBeUndefined();
  expect(seat(7, 3)!.z).toBeGreaterThan(seat(7, 0)!.z);
  for (const bike of [2, 3, 4]) expect(seat(bike, 0)).toBeUndefined();
});
