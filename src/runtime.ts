import { contacts } from "./lighting";
import { lagoon } from "./lagoon";
import { ecology } from "./ecology";
import { regional } from "./regional";
import { towerX, carZ, roof } from "./lookout";
import { motorPool } from "./vehicles";
import { CityPhysics } from "./physics";
import { clearOfHerd } from "./wildlife";
import * as T from "three";
import { create as forest } from "./earth";
import { create as herd } from "./herd";
import { create as city } from "./city";
import { create as transit } from "./transit";
import { ground } from "./ground";
import { sky } from "./sky";
import { height, river } from "./geo";
import type { forecast } from "./weather";
import { nightLights, type Beam, type Lamp } from "./night";
import type { Water } from "./display";
import { cell, worlds, safe, type Pose } from "./navigation";
import type { Block, Tile, Id } from "./types";

// Quiet worlds keep the scenery and drop traffic, crowds and wildlife.
export function runtime(
  id: Id,
  quiet = false,
  // City cells that a mode fills with its own scenery.
  own?: {
    cleared: (x: number, z: number) => boolean;
    // Cells that keep only their roads.
    bare?: (x: number, z: number) => boolean;
    // Where the elevated railway stops.
    away?: (x: number, z: number) => boolean;
    blocks: Block[];
    lamps: Lamp[];
    // Where the flat ground is cut away, in shader terms of `at`.
    pit?: string;
  },
) {
  const scene = new T.Scene(),
    land = ground(id),
    air = sky(scene, id);
  scene.add(land.group);
  if (own?.pit) land.cut?.(own.pit);
  const ao = id === "city" ? contacts(scene) : undefined;
  const pool = id === "earth" ? lagoon(scene) : undefined;
  const wild = id === "earth" && !quiet ? ecology(scene) : undefined;
  const motors = id === "city" && !quiet ? motorPool(scene) : undefined;
  const physics = id === "city" && !quiet ? new CityPhysics(scene) : undefined;
  const night = id === "city" ? nightLights(scene) : undefined;
  let lamps: Lamp[] = own?.lamps ?? [],
    headlights: Beam[] | undefined;
  const layers = [
    land,
    ...(id === "earth"
      ? [forest(scene), ...(quiet ? [] : [herd(scene)])]
      : [
          city(scene, own?.cleared, own?.bare),
          ...(quiet ? [] : [transit(scene, physics)]),
          regional(scene, own?.away),
        ]),
  ];
  const water = layers.flatMap((l) => ("water" in l && l.water) || []);
  const platform = motors
    ? new T.Mesh(
        new T.BoxGeometry(4.1, 0.21, 3.7),
        new T.MeshStandardMaterial({ color: 0x344651 }),
      )
    : undefined;
  if (platform) {
    scene.add(platform);
    platform.position.set(towerX, -0.09, carZ);
  }
  const gate = new T.Group(),
    stone = new T.MeshStandardMaterial({
      color: id === "earth" ? 0x645e50 : 0xbfcfcf,
      metalness: id === "earth" ? 0 : 0.55,
    });
  const rim = new T.MeshBasicMaterial({ color: 0xffebaa });
  const fixed: Block[] = [...(own?.blocks ?? [])];
  const arch = new T.InstancedMesh(
    id === "earth"
      ? new T.DodecahedronGeometry(0.92)
      : new T.BoxGeometry(0.55, 0.52, 0.85),
    stone,
    17,
  );
  const stonePose = new T.Object3D();
  for (let i = 0; i < 17; i++) {
    const angle = (i * Math.PI) / 16;
    stonePose.position.set(
      Math.cos(angle) * 2.8,
      0.25 + Math.sin(angle) * 3.5,
      0,
    );
    stonePose.rotation.z = angle;
    stonePose.updateMatrix();
    arch.setMatrixAt(i, stonePose.matrix);
  }
  arch.castShadow = true;
  gate.add(arch);
  for (const x of [-2.8, 2.8]) fixed.push({ x, z: -32, w: 1.5, d: 2 });
  const ring = new T.Mesh(
    new T.TorusGeometry(2.15, 0.037, 6, 64, Math.PI),
    rim,
  );
  ring.scale.y = 1.44;
  gate.add(ring);
  gate.position.set(0, height(id, 0, -32), -32);
  scene.add(gate);
  const loaded = new Map<
    string,
    { x: number; z: number; near: boolean; tiles: Tile[] }
  >();
  function retire(tiles: Tile[]) {
    for (const tile of tiles) {
      scene.remove(tile.group);
      tile.dispose();
    }
  }
  let blocks = fixed,
    last = "",
    pending: { key: string; x: number; z: number; near: boolean }[] = [];
  let gale: ReturnType<typeof forecast> | undefined,
    cut: {
      key: number;
      dead?: (x: number, z: number) => boolean;
      from?: Lamp[];
      list: Lamp[];
    } = { key: 0, list: [] };
  const shining = () => {
    if (!cut.key) return lamps;
    if (cut.from !== lamps) {
      cut.from = lamps;
      cut.list = lamps.filter((q) => !cut.dead!(q.x, q.z));
    }
    return cut.list;
  };
  let idle: number | undefined,
    streamMs = 0;
  function stream(
    x: number,
    z: number,
    low = false,
    background = false,
    // Where a second player is.
    also?: { x: number; z: number },
  ) {
    const start = performance.now();
    // Low draws centers within 185 m. A third ring starts at 250 m.
    const radius = low ? 2 : 3;
    const i = cell(id, x),
      j = cell(id, z, "z"),
      i2 = also ? cell(id, also.x) : i,
      j2 = also ? cell(id, also.z, "z") : j,
      reach = (a: number, b: number) =>
        Math.min(
          Math.max(Math.abs(a - i), Math.abs(b - j)),
          Math.max(Math.abs(a - i2), Math.abs(b - j2)),
        ),
      gap = (q: { x: number; z: number }) =>
        Math.min(
          Math.hypot(q.x - x, q.z - z),
          also ? Math.hypot(q.x - also.x, q.z - also.z) : Infinity,
        ),
      address = [i, j, i2, j2, radius].join();
    let dirty = false;
    if (address !== last) {
      last = address;
      const want = new Set<string>();
      pending = [];
      for (let a = Math.min(i, i2) - radius; a <= Math.max(i, i2) + radius; a++)
        for (
          let b = Math.min(j, j2) - radius;
          b <= Math.max(j, j2) + radius;
          b++
        ) {
          if (reach(a, b) > radius) continue;
          const X = a * 100 + 50,
            Z = b * 100 + 50;
          if (
            Math.abs(X) > worlds[id].extent.x ||
            Math.abs(Z) > worlds[id].extent.z
          )
            continue;
          const near = reach(a, b) <= 1,
            key = [a, b].join();
          want.add(key);
          if (loaded.get(key)?.near !== near)
            pending.push({ key, x: X, z: Z, near });
        }
      for (const [k, chunk] of loaded)
        if (!want.has(k)) {
          retire(chunk.tiles);
          dirty ||= chunk.near;
          loaded.delete(k);
        }
      pending.sort((a, b) => gap(a) - gap(b));
    }
    // Collision-critical tiles always have priority. Idle work reads the current queue.
    while (pending.length) {
      if (
        !pending[0].near &&
        !background &&
        typeof requestIdleCallback === "function"
      ) {
        if (idle === undefined)
          idle = requestIdleCallback(
            () => {
              idle = undefined;
              if (address === last) stream(x, z, low, true, also);
            },
            { timeout: 100 },
          );
        break;
      }
      const t = pending.shift()!;
      const tiles = layers.map((l) => l.tile(t.x, t.z, t.near));
      for (const tile of tiles) scene.add(tile.group);
      const previous = loaded.get(t.key);
      // Keep the old level visible until the replacement is ready.
      if (previous) retire(previous.tiles);
      dirty ||= t.near || !!previous?.near;
      loaded.set(t.key, { ...t, tiles });
      if (!pending.length || gap(pending[0]) >= 115) break;
    }
    streamMs = performance.now() - start;
    if (dirty) {
      blocks = fixed.slice();
      for (const chunk of loaded.values())
        if (chunk.near)
          for (const tile of chunk.tiles) blocks.push(...tile.blocks);
      lamps = [...loaded.values()].flatMap((chunk) =>
        chunk.near ? chunk.tiles.flatMap((tile) => tile.lamps ?? []) : [],
      );
      // Only so many pools of light are painted, so far lamps stay out.
      if (own)
        lamps = lamps.concat(
          own.lamps.filter((l) => Math.hypot(l.x - x, l.z - z) < 210),
        );
    }
  }
  let parked: Block[] | undefined,
    source: Block[] | undefined,
    combined: Block[] = [];
  function obstacles() {
    if (!motors) return blocks;
    if (source !== blocks || parked !== motors.parking) {
      parked = motors.parking;
      source = blocks;
      combined = blocks.concat(parked);
    }
    return combined;
  }
  return {
    scene,
    motors,
    wild,
    pool,
    physics,
    stream,
    get blocks() {
      return obstacles();
    },
    get weather() {
      return air.weather;
    },
    get rain() {
      return air.rain;
    },
    get pending() {
      return pending.length;
    },
    // Vehicles drawn by a game mode instead of the traffic.
    set headlights(list: Beam[]) {
      headlights = list;
    },
    // Still water near the camera, for the mirrored picture.
    water({ x, z }: { x: number; z: number }): Water {
      let away = Math.max(0, Math.abs(z) - 20, Math.abs(x) - 14) + 40;
      if (id === "earth") {
        away = Infinity;
        for (let i = -60; i <= 60; i += 20)
          away = Math.min(away, Math.hypot(x - river(z + i), i));
      }
      return {
        level: id === "earth" ? 0 : 0.335,
        power: Math.min(1, Math.max(0, (95 - away) / 25)),
        materials: water,
      };
    },
    get streamMs() {
      return streamMs;
    },
    get cells() {
      return loaded.size;
    },
    land(p: Pose, low = false) {
      motors?.sync(p);
      stream(p.x, p.z, low);
      if (p.mount === "sky" || p.depth !== undefined) return;
      if (
        p.rail !== undefined ||
        p.express ||
        p.deck !== undefined ||
        p.elevation !== undefined
      )
        return physics?.reset(p, obstacles());
      for (let r = 0; r < 14; r++)
        for (let a = 0; a < 12; a++) {
          const x = p.x + r * Math.cos(a * 0.524),
            z = p.z + r * Math.sin(a * 0.524);
          if (
            // Saved roof heights carry a little solver penetration.
            safe(
              id,
              x,
              z,
              obstacles(),
              (p.streetY ?? 0) > 4 ? p.streetY! + 0.4 : p.streetY,
            ) &&
            (id !== "earth" || clearOfHerd(p, x, z))
          ) {
            p.x = x;
            p.z = z;
            stream(x, z, low);
            physics?.reset(p, obstacles());
            return;
          }
        }
      throw Error("No clear landing");
    },
    // Weather that a mode makes itself, or that of the calendar.
    weathers(w?: ReturnType<typeof forecast>) {
      gale = w;
    },
    // Lamps without power. The key changes whenever the answer does.
    unplug(key: number, dead: (x: number, z: number) => boolean) {
      if (key === cut.key) return;
      cut = { key, dead, from: undefined, list: [] };
    },
    update(
      t: number,
      x: number,
      z: number,
      low: boolean,
      delays?: number[],
      meal?: import("./wildlife").Meal,
      altitude = 0,
      reduced = false,
      elevated = altitude,
    ) {
      const high = elevated > 25;
      for (const l of layers)
        l.overview?.(high, cell(id, x) * 100 + 50, cell(id, z, "z") * 100 + 50);
      for (const { x: a, z: b, near, tiles } of loaded.values()) {
        const visible = high ? near : !low || Math.hypot(a - x, b - z) < 185;
        for (const tile of tiles) {
          tile.group.visible = visible;
          tile.setLow?.(low);
        }
      }
      wild?.update(t, x, z);
      motors?.update(x, z, t);
      ao?.update(blocks);
      air.update(
        t,
        x,
        z,
        low,
        reduced,
        gale && { weather: gale, clock: t, blood: 0 },
      );
      const dark = 1 - air.day;
      night?.update(
        dark,
        x,
        z,
        shining(),
        headlights ?? (dark > 0.02 ? motors?.beams(x, z) : undefined) ?? [],
        low,
      );
      // Lamps outshine the picture only where bloom can carry it.
      scene.userData.dark = dark;
      scene.userData.glow = low ? 0 : 1.6 * dark;
      scene.userData.wet = air.weather.wet;
      land.wet(air.weather.wet);
      scene.userData.low = low;
      scene.userData.rain = air.rain;
      scene.userData.gust = reduced ? 0 : air.weather.gust;
      if (elevated > 0 && scene.fog instanceof T.FogExp2)
        // Far above the roofs, haze hides the edge of the drawn city.
        scene.fog.density *=
          1 -
          0.825 * Math.min(1, elevated / 155) +
          0.12 * Math.max(0, Math.min(1, (elevated - 290) / 330));
      if (platform) {
        platform.visible = altitude < roof - 0.1;
        platform.position.y = altitude - 0.09;
      }
      for (const l of layers) l.update(t, x, z, delays, meal);
    },
    dispose() {
      if (idle !== undefined) cancelIdleCallback(idle);
      platform?.geometry.dispose();
      platform?.material.dispose();
      pool?.dispose();
      wild?.dispose();
      motors?.dispose();
      physics?.dispose();
      for (const { tiles } of loaded.values())
        for (const tile of tiles) tile.dispose();
      for (const l of layers) l.dispose();
      ao?.dispose();
      night?.dispose();
      air.dispose();
      arch.dispose();
      gate.children.forEach((c) => (c as T.Mesh).geometry.dispose());
      stone.dispose();
      rim.dispose();
      scene.clear();
    },
  };
}
