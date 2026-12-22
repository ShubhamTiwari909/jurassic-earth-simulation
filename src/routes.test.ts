import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it, vi, afterEach } from "vitest";
import { initial, move, worlds, cell, safe } from "./navigation";
import { runtime } from "./runtime";
import type { Id, Block } from "./types";

type Point = readonly [number, number];

// Node has no canvas. Skip only leaf texture painting, leaving the scenery
// builders, streaming, collision geometry and walk solver intact.
function skipLeafPainting() {
  const noop = () => {};
  const context = {
    fillRect: noop,
    beginPath: noop,
    moveTo: noop,
    quadraticCurveTo: noop,
    fill: noop,
    lineTo: noop,
    stroke: noop,
  };
  vi.stubGlobal("document", {
    createElement(name: string) {
      if (name !== "canvas") throw Error(name);
      return { getContext: () => context };
    },
  });
}
afterEach(() => vi.unstubAllGlobals());

function walk(id: Id, start: Point, route: Point[]) {
  if (id === "earth") skipLeafPainting();
  const env = runtime(id);
  const p = { ...initial(), x: start[0], z: start[1] };
  const step = 1.5 / 60; // main.ts, walking speed at one fixed update
  const visited = new Set<string>();
  try {
    env.stream(p.x, p.z);
    expect(env.blocks.length).toBeGreaterThan(2); // more than the gate posts
    expect(safe(id, p.x, p.z, env.blocks)).toBe(true);
    let loaded: Block[] = [],
      nearby: Block[] = [];
    let refresh = 0,
      peak = 0;
    for (const [x, z] of route) {
      const dx = x - p.x,
        dz = z - p.z,
        length = Math.hypot(dx, dz);
      for (let i = 0; i < Math.ceil(length / step); i++) {
        env.stream(p.x, p.z);
        peak = Math.max(peak, env.cells);
        visited.add([cell(id, p.x), cell(id, p.z, "z")].join());
        // Refresh on every streaming change or after at most 3 m of travel.
        // A 4 m margin covers the full sweep including the 0.35 m radius.
        if (loaded !== env.blocks || refresh === 0) {
          loaded = env.blocks;
          nearby = loaded.filter(
            (b) =>
              Math.abs(b.x - p.x) <= 4 + b.w / 2 &&
              Math.abs(b.z - p.z) <= 4 + b.d / 2,
          );
          refresh = 120;
        }
        refresh--;
        const fraction = Math.min(step, length - i * step) / length;
        const target = { x: p.x + dx * fraction, z: p.z + dz * fraction };
        move(id, p, dx * fraction, dz * fraction, nearby);
        const portal = Math.abs(p.x) < 1.9 && Math.abs(p.z + 32) < 0.65;
        if (portal || p.x !== target.x || p.z !== target.z) {
          const failure = JSON.stringify({
            id,
            target,
            actual: [p.x, p.z],
            waypoint: [x, z],
            portal,
          });
          mkdirSync("test-results", { recursive: true });
          writeFileSync(`test-results/${id}-blocked.json`, failure);
          throw Error("First unreachable step " + failure);
        }
      }
      expect(p.x).toBeCloseTo(x, 6);
      expect(p.z).toBeCloseTo(z, 6);
    }
    expect(peak).toBeLessThanOrEqual(49);
    expect(visited.size).toBeGreaterThan(1);
  } finally {
    env.dispose();
  }
}

it("walks from River bend over the gravel ford to Floodplain and back", () => {
  const places = worlds.earth.places;
  // Fixed waypoints keep procedural regressions reproducible. The eastward
  // leg along z=60 spans both banks without jumping or changing heading.
  const route: Point[] = [
    [13, 38],
    [12, 58],
    places["River crossing"],
    [40, 60],
    [58, -18],
    [135, 3],
    [159, -73],
    [156, -153],
    [216, -151],
    [273, -169],
    [271, -249],
    [305, -269],
    [336, -320],
    [378, -363],
    [387, -402],
    [446, -392],
    [465, -399],
    [489, -454],
    [526, -439],
    [586, -437],
    [588, -442],
    [623, -462],
    [637, -499],
    [705, -541],
    [773, -498],
    [852, -508],
    [863, -524],
    [876, -539],
    [874, -559],
    [927, -587],
    [928, -607],
    [961, -630],
    places.Floodplain,
  ];
  walk("earth", places["River bend"], [
    ...route,
    ...route.slice(0, -1).reverse(),
    places["River bend"],
  ]);
}, 20000);

it("walks from Conservatory around Garden passage to Transit exchange", () => {
  const places = worlds.city.places;
  walk("city", places.Conservatory, [
    [5, -25],
    [5, -39],
    places["Transit exchange"],
  ]);
}, 10000);
it("walks from the conservatory through the public library doors and returns", () => {
  const places = worlds.city.places;
  walk("city", places.Conservatory, [
    [33, 0],
    places["City library"],
    places["Reading room"],
    [33, -40],
    [33, 0],
    places.Conservatory,
  ]);
});

it("reclaims the outer ring on low quality and keeps collision coverage", () => {
  const env = runtime("city");
  try {
    const load = (low: boolean) => {
      for (let i = 0; i < 50; i++) env.stream(0, 0, low);
      return env.cells;
    };
    expect(load(false)).toBe(49);
    const blocks = env.blocks;
    expect(load(true)).toBe(25);
    expect(env.blocks).toEqual(blocks);
    expect(load(false)).toBe(49);
    expect(env.blocks).toEqual(blocks);
  } finally {
    env.dispose();
  }
});

it("walks three kilometres along the city avenue", () => {
  walk(
    "city",
    [0, 0],
    [
      [750, 0],
      [-750, 0],
      [0, 0],
    ],
  );
}, 20000);

it.each(["Sol Café", "Tide Gallery"] as const)(
  "walks from the conservatory through %s and back",
  (name) => {
    const [x, z] = worlds.city.places[name];
    walk(
      "city",
      [0, 0],
      [
        [x, 0],
        [x, z],
        [x, -33],
        [x - 8, -33],
        [x + 8, -33],
        [x, -33],
        [x, 0],
        [0, 0],
      ],
    );
    const env = runtime("city");
    try {
      env.stream(x, -33);
      for (const [dx, dz] of [
        [5.5, 4],
        [4, 10],
        [11, 1],
        [0, -10],
      ])
        expect(safe("city", x + dx, -33 + dz, env.blocks)).toBe(false);
      expect(safe("city", x, -23, env.blocks)).toBe(true);
    } finally {
      env.dispose();
    }
  },
);

it("stops a long motion at glazing, passes the open doors and stops at furniture", () => {
  const env = runtime("city");
  try {
    env.stream(-33, -22);
    for (const x of [-33, -67, 33]) {
      const p = { ...initial(), x: x + 5, z: -17 };
      move("city", p, 0, -13, env.blocks);
      expect(p.z).toBeGreaterThan(x === 33 ? -22 : -23);
      expect(p.z).toBeLessThan(-21);
      Object.assign(p, { x, z: -17 });
      move("city", p, 0, -14, env.blocks);
      expect(p.z).toBeCloseTo(-31);
      if (x !== 33) {
        move("city", p, 0, 2, env.blocks);
        move("city", p, 10, 0, env.blocks);
        expect(p.x - x).toBeGreaterThan(2);
        expect(p.x - x).toBeLessThan(4.5);
      }
    }
  } finally {
    env.dispose();
  }
});

it("streams the ten-kilometre expressway without retaining the whole map", async () => {
  const { obstructed } = await import("./driving");
  const env = runtime("city");
  try {
    for (let x = -4950; x < 5000; x += 25) {
      env.stream(x, 1603, true);
      expect(env.cells).toBeLessThanOrEqual(25);
      expect(obstructed({ x, z: 1603, yaw: -Math.PI / 2 }, 0, env.blocks)).toBe(
        false,
      );
    }
    expect(env.blocks.some((b) => b.x > 4900)).toBe(true);
    expect(env.blocks.some((b) => b.x < -1000)).toBe(false);
  } finally {
    env.dispose();
  }
}, 30000);

it("walks from River bend through Ember Peak to the summit and back", () => {
  const places = worlds.earth.places;
  walk("earth", places["River bend"], [
    places["Ember Peak"],
    places["Ember summit"],
    places["Ember Peak"],
    places["River bend"],
  ]);
}, 120000);

it("walks east to the Ice Age valley and across the frozen lake", () => {
  walk("earth", worlds.earth.places.Floodplain, [
    worlds.earth.places["Ice Age valley"],
    [1850, -715],
  ]);
}, 30000);
