import { afterEach, describe, expect, it } from "vitest";
import { inside, open, pack, replace } from "./backup";
import { scenes, sum, verdict } from "./bench";
import { lay, run, start } from "./heat.kit";
import { outbreak } from "./outbreak";
import {
  actions,
  change,
  keyed,
  leisure,
  meant,
  movable,
  pain,
  read,
  swap,
} from "./prefs";

const shelf = (from: Record<string, string> = {}, room = Infinity) => {
  const m = new Map(Object.entries(from));
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    removeItem: (k: string) => void m.delete(k),
    setItem(k: string, v: string) {
      if ([...m.values()].join("").length + v.length > room)
        throw new Error("full");
      m.set(k, v);
    },
    all: () => Object.fromEntries(m),
  };
};
describe("the settings", () => {
  it("fall back to the standard for anything strange", () => {
    const plain = read(null);
    for (const bad of ["", "{", "7", '"x"', "[]", '{"look":"fast"}'])
      expect(read(bad)).toEqual(plain);
    expect(read('{"level":"brutal","look":99,"text":4}')).toMatchObject({
      level: "normal",
      look: 2.5,
      text: 1,
    });
    // Two actions on one key would leave one without any.
    expect(
      read('{"keys":{"KeyW":{"code":"KeyZ"},"KeyS":{"code":"KeyZ"}}}').keys,
    ).toEqual({});
    expect(read('{"keys":{"KeyW":{"code":"Escape"}}}').keys).toEqual({});
  });
  it("never lose a key, however often they change places", () => {
    let keys = {};
    const codes = [...actions.map(([c]) => c), "KeyZ", "Comma", "KeyU"];
    let seed = 5;
    const dice = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let i = 0; i < 400; i++) {
      keys = swap(
        keys,
        actions[dice(actions.length)][0],
        codes[dice(codes.length)],
      );
      expect(new Set(codes.map((c) => meant(keys, c))).size).toBe(codes.length);
      expect(read(JSON.stringify({ keys })).keys).toEqual(keys);
    }
  });
  it("keep the menu, numbers and arrows where they are", () => {
    for (const code of ["Escape", "KeyM", "Enter", "Digit1", "ArrowUp", "F5"])
      expect(movable(code)).toBe(false);
    for (const [code] of actions) expect(movable(code)).toBe(true);
  });
});
describe("the names of keys on the screen", () => {
  afterEach(() => change({ keys: {} }));
  it("follow the player's own keys", () => {
    const text = "W · Power   S / Space · Brake   V · View";
    expect(keyed(text)).toBe(text);
    change({ keys: swap(swap({}, "KeyS", "KeyK"), "KeyE", "Comma") });
    expect(keyed(text)).toBe("W · Power   K / Space · Brake   V · View");
    expect(keyed("E · ") + "E for everyone").toBe(", · E for everyone");
  });
});
describe("the file with the saves", () => {
  const mine = { "wb-heat": '{"cash":5}', "wb-run": "{}", other: "stays" };
  it("holds every save and nothing else, and comes back whole", () => {
    const b = pack(shelf(mine), new Date("2026-12-29T10:00:00Z")),
      again = open(JSON.stringify(b));
    expect(b.data).toEqual({ "wb-heat": '{"cash":5}', "wb-run": "{}" });
    expect(again).toEqual(b);
    expect(inside(b.data)).toEqual(["Dead Streets", "Crosstown Heat"]);
    const to = shelf({ "wb-old": "1", other: "stays" });
    expect(replace(to, b.data)).toBe(true);
    expect(to.all()).toEqual(mine);
  });
  it("is refused when it is something else", () => {
    const wrap = (data: unknown, more = {}) =>
      JSON.stringify({ app: "worlds-beyond", version: 1, data, ...more });
    for (const bad of [
      "",
      "null",
      "[]",
      "{}",
      wrap({}),
      wrap({ "wb-a": 5 }),
      wrap({ password: "x" }),
      wrap({ "wb-a": "1" }, { version: 2 }),
      wrap({ "wb-wall": '["https://elsewhere.example/x.png"]' }),
    ])
      expect(typeof open(bad), bad).toBe("string");
    expect(
      typeof open(wrap({ "wb-wall": '["data:image/jpeg;base64,AA"]' })),
    ).toBe("object");
  });
  it("changes nothing when the browser is full", () => {
    const from = { "wb-heat": "12345", "wb-run": "678" },
      small = shelf(from, 20);
    expect(replace(small, { "wb-a": "x".repeat(50) })).toBe(false);
    expect(small.all()).toEqual(from);
  });
});
describe("the speed test", () => {
  it("counts by time and finds the slow pictures", () => {
    const even = Array(100).fill(10);
    expect(sum("a", even)).toEqual({
      name: "a",
      mean: 100,
      low: 100,
      worst: 10,
    });
    expect(sum("a", [...even.slice(1), 210])).toMatchObject({
      mean: 83,
      low: 5,
      worst: 210,
    });
    expect(sum("a", [])).toMatchObject({ mean: 0 });
    expect(scenes).toHaveLength(4);
  });
  it("suggests a quality that fits", () => {
    const at = (mean: number, low = mean) => [
      { name: "", mean, low, worst: 0 },
    ];
    expect(verdict(at(60), "medium")[1]).toBe("high");
    expect(verdict(at(60), "ultra")[1]).toBe("ultra");
    expect(verdict(at(60, 20), "medium")[1]).toBe("medium");
    expect(verdict(at(30), "medium")[1]).toBe("low");
    expect(verdict(at(9), "low")[1]).toBe("low");
  });
});
describe("the difficulty", () => {
  it("changes how much a hit hurts and how long a job may take", () => {
    expect(pain("easy")).toBeLessThan(1);
    expect(pain("normal")).toBe(1);
    expect(pain("hard")).toBeGreaterThan(1);
    expect(leisure("easy")).toBeGreaterThan(leisure("hard"));
  });
  it("counts in Crosstown Heat", () => {
    lay();
    const cost = (level: "easy" | "normal" | "hard") => {
      const g = start();
      g.level = level;
      run(g, 0.2);
      const hp = g.player.hp;
      g.blast(g.player.x + 3, 0.6, g.player.z, 60, 7, false);
      return hp - g.player.hp;
    };
    const [easy, normal, hard] = (["easy", "normal", "hard"] as const).map(
      cost,
    );
    expect(normal).toBeGreaterThan(0);
    expect(easy).toBeCloseTo(normal * pain("easy"), 5);
    expect(hard).toBeCloseTo(normal * pain("hard"), 5);
  }, 60000);
  it("counts in Dead Streets", () => {
    const left = (level: "easy" | "normal" | "hard") => {
      let seed = 3;
      const g = outbreak(
        () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      );
      g.level = level;
      // They come on their own to somebody who stands still.
      for (let i = 0; i < 60 * 240 && g.player.hp === 100; i++)
        g.step(1 / 60, 0, 0, false, 0, 0);
      return 100 - g.player.hp;
    };
    const normal = left("normal");
    expect(normal).toBeGreaterThan(0);
    expect(left("easy")).toBeLessThan(normal);
    expect(left("hard")).toBeGreaterThan(normal);
  }, 60000);
});
