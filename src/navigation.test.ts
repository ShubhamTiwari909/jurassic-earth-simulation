import { expect, it } from "vitest";
import { worlds, initial, cell, safe, move, restore } from "./navigation";
import { height, river } from "./geo";
import { ground } from "./ground";
import { Mesh } from "three";
for (const id of ["earth", "city"] as const) {
  const w = worlds[id],
    n = w.extent.x,
    m = w.extent.z;
  it(id + " covers every address including the upper edge", () => {
    const cells = new Set();
    for (let x = -n; x <= n; x += 100)
      for (let z = -m; z <= m; z += 100) {
        const a = cell(id, x),
          b = cell(id, z, "z");
        expect(a).toBeLessThan(n / 100);
        expect(b).toBeGreaterThanOrEqual(-m / 100);
        cells.add(a + "," + b);
        expect(height(id, x, z)).toBe(height(id, x, z));
      }
    expect(cells.size).toBe(id === "earth" ? 6400 : 8000);
    expect(cell(id, -0.001)).toBe(-1);
    expect(worlds[w.exit].exit).toBe(id);
  });
  it(id + " has dry landmark coordinates and a clear grade to passage", () => {
    for (const [x, z] of Object.values(w.places))
      expect(safe(id, x, z, [])).toBe(true);
    const p = initial();
    for (let i = 0; i < 640; i++) move(id, p, 0, -0.05, []);
    expect(p.z).toBeCloseTo(-32);
  });
  it(id + " blocks walls, slides and rejects invalid snapshots", () => {
    const p = initial();
    move(id, p, 0.05, -0.05, [{ x: 0, z: -0.87, w: 1, d: 1 }]);
    expect(p.z).toBe(0);
    expect(p.x).toBe(0.05);
    expect(restore(id, "{")).toEqual(initial());
    expect(restore(id, JSON.stringify({ version: 1, p }))).toEqual(p);
    expect(
      restore(id, JSON.stringify({ version: 1, p: { ...p, x: n + 1 } })),
    ).toEqual(initial());
  });
}
it("matches mixed resolution edges and allows dry crossing", () => {
  const g = ground("earth"),
    a = g.tile(-50, -50, true),
    b = g.tile(50, -50, false);
  const attr = (t: typeof a) =>
    (t.group.children[0] as Mesh).geometry.attributes.position;
  for (let j = 0; j <= 40; j++)
    expect(attr(a).getY(j * 162 + 80)).toBeCloseTo(attr(b).getY(j * 41), 5);
  a.dispose();
  b.dispose();
  g.dispose();
  expect(safe("earth", river(0), 0, [])).toBe(false);
  for (let x = 0; x < 50; x += 0.1) expect(safe("earth", x, 60, [])).toBe(true);
});
