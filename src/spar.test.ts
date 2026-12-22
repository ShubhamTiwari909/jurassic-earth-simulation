import { expect, it } from "vitest";
import { initial, move, type Pose } from "./navigation";
import { Spar } from "./spar";
function ride(): Pose {
  return {
    ...initial(),
    x: 1850,
    z: -650,
    mount: 15,
    friends: { 15: { trust: 3, x: 1850, z: -650, stay: false, fed: 0 } },
  };
}
it("stops a mounted raptor at Tundra and lets it reverse", () => {
  const p = ride();
  move("earth", p, 0, -30, []);
  expect(p.z).toBeCloseTo(-659.6, 0);
  move("earth", p, 0, 3, []);
  expect(p.z).toBeGreaterThan(-657);
});
it("stops at roaming animals without trapping an overlapping rider", () => {
  const p = ride(),
    pack = [{ x: p.x, z: -655, radius: 1.2 }];
  move("earth", p, 0, -10, [], pack);
  expect(p.z).toBeCloseTo(-652.35, 0);
  p.z = -654;
  move("earth", p, 0, 2, [], pack);
  expect(p.z).toBeCloseTo(-652);
});
it("requires a challenge, respects cooldowns and timed blocks, then ends without injury", () => {
  const p = ride(),
    s = new Spar();
  expect(s.action(p)).toBeUndefined();
  p.z = -659;
  s.tick(p);
  expect(s.active).toBe(false);
  s.action(p)!.run();
  s.action(p)!.run();
  s.action(p)!.run();
  expect(s.rival).toBe(80);
  s.block(1.6);
  p.time = 1.95;
  s.tick(p);
  expect(s.stamina).toBe(100);
  for (let i = 0; i < 4; i++) {
    p.time += 0.8;
    s.tick(p);
    s.action(p)!.run();
  }
  expect(s.result).toContain("You win");
  expect(p.health).toBeUndefined();
  expect(p.friends![15].trust).toBe(3);
});
it("allows defeat or withdrawal", () => {
  const p = ride(),
    s = new Spar();
  p.z = -659;
  s.action(p)!.run();
  for (let i = 0; i < 3; i++) {
    p.time += 2;
    s.tick(p);
  }
  expect(s.result).toContain("Tundra wins");
  p.time += 4;
  s.action(p)!.run();
  p.z = -650;
  s.tick(p);
  expect(s.active).toBe(false);
});
