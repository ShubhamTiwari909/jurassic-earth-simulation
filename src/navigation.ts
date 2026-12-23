import { validCab } from "./rail-clock";
import { destinations } from "./downtown";
import { addresses } from "./places";
import { type Air, validAir } from "./soaring";
import {
  type Bond,
  validBond,
  homes,
  rider,
  radius,
  blockedByAnimal,
  type Footprint,
} from "./bond";
import { regionalPlaces, validRail } from "./regional";
import { cityBounds, expressPlaces } from "./metro";
import type { VisitState } from "./visits";
import { validExpress, type Express } from "./lookout";
import { bays, garages, obstructed, models } from "./driving";
import { validLift, type LiftState } from "./lift-state";
import { venues, type Venue } from "./venues";
import { validItems, type Items } from "./storey";
import { clearOfHerd, herd } from "./wildlife";
import { validDeck, type Deck } from "./journey";
import { caldera, earthBounds, clearings, height, river } from "./geo";
import type { Id, Block } from "./types";
export const worlds = {
  earth: {
    name: "Jurassic Earth",
    extent: earthBounds,
    exit: "city",
    places: {
      "Ember Peak": [caldera.x + caldera.lookout, caldera.z],
      "Ember summit": [caldera.x + caldera.lip, caldera.z],
      "River bend": [0, 0],
      "Fern passage": [0, -25],
      "Conifer uplands": [-950, -850],
      Floodplain: [950, -650],
      "Ice Age valley": [1850, -650],
      "Basalt overlook": [850, 950],
      "Mist gorge": [river(800) - 14, 800],
      "River crossing": [river(60) - 9, 60],
      "Blue Reach": [river(-300) - 13, -300],
      "River watch": [10, -5],
      "Herd meadow": [-16, -5],
      "Feeding bank": [-2, -8.5],
      ...clearings,
    },
  },
  city: {
    name: "Future Civilization",
    extent: cityBounds,
    exit: "earth",
    places: {
      Conservatory: [0, 0],
      "Planet avenue": [102, 48],
      "Garden passage": [0, -25],
      "Transit exchange": [0, -89],
      "East bus crossing": [502.25, 15],
      "Skyline Tower": [133, 118],
      ...destinations,
      ...addresses,
      "Freestyle Park": [38, 25],
      "Sky Club": [-72, 34],
      ...garages,
      ...expressPlaces,
      ...regionalPlaces,
      "Residential terraces": [-600, -600],
      "Energy waterfront": [700, 650],
      "Civic gardens": [-700, 650],
      "City library": [33, -12],
      "Reading room": [33, -24],
      "North Terminal": [500, -611],
      ...(Object.fromEntries(
        venues.map((v) => [v.name, [v.x, v.z + 21] as const]),
      ) as Record<Venue["name"], readonly [number, number]>),
      "Sol stairs": [-23.58, -24.8],
      "Tide stairs": [-57.58, -24.8],
    },
  },
} as const;
export function cell(id: Id, x: number, axis: "x" | "z" = "x") {
  const end = worlds[id].extent[axis] / 100;
  return Math.min(end - 1, Math.max(-end, Math.floor(x / 100)));
}
export const initial = () => ({ x: 0, z: 0, yaw: 0, pitch: 0, time: 0 });
export type Pose = ReturnType<typeof initial> & {
  cab?: { speed: number; hold: number };
  offsets?: number[];
  air?: Air;
  perch?: { x: number; z: number };
  depth?: number;
  bond?: Bond;
  friends?: Record<number, Bond>;
  health?: number;
  burnTime?: number;
  mount?: "sky" | "fern" | number;
  deck?: Deck;
  rail?: number;
  elevation?: number;
  streetY?: number;
  lift?: LiftState;
  visit?: VisitState;
  items?: Items;
  vehicle?: number;
  vehicleBay?: number;
  trafficVehicle?: true;
  express?: Express;
  delays?: number[];
  meal?: import("./wildlife").Meal;
};
export function restore(id: Id, data: string | null): Pose {
  try {
    const { version, p } = JSON.parse(data || "{}");
    if (
      version === 1 &&
      (p.health === undefined ||
        (id === "earth" &&
          Number.isFinite(p.health) &&
          p.health > 0 &&
          p.health <= 100)) &&
      (p.burnTime === undefined ||
        (Number.isFinite(p.burnTime) &&
          p.burnTime >= 0 &&
          p.burnTime <= p.time)) &&
      (p.perch === undefined ||
        (id === "earth" &&
          p.perch &&
          Math.abs(p.perch.x) < earthBounds.x + 10 &&
          Math.abs(p.perch.z) < earthBounds.z + 10 &&
          Number.isFinite(p.perch.x) &&
          Number.isFinite(p.perch.z))) &&
      (p.air === undefined || (p.mount === "sky" && validAir(p.air))) &&
      (p.depth === undefined ||
        (id === "earth" &&
          !p.mount &&
          Number.isFinite(p.depth) &&
          p.depth >= 1 &&
          p.depth <= 12 &&
          Math.abs(p.z + 300) <= 51 &&
          Math.abs(p.x - river(p.z)) <= 4.01)) &&
      (p.friends === undefined ||
        (id === "earth" &&
          p.friends &&
          typeof p.friends === "object" &&
          Object.keys(p.friends).every(
            (k) =>
              Number.isInteger(+k) &&
              +k > 0 &&
              +k < homes.length &&
              validBond(p.friends[k], p.time),
          ))) &&
      (p.mount === undefined ||
        (id === "earth" &&
          (p.mount === "sky" ||
            (Number.isInteger(p.mount) &&
              p.mount > 0 &&
              p.mount < homes.length &&
              p.friends?.[p.mount]?.trust === 3) ||
            (p.mount === "fern" && p.bond?.trust === 3)))) &&
      (p.bond === undefined || (id === "earth" && validBond(p.bond, p.time))) &&
      Object.keys(initial()).every((k) => Number.isFinite(p[k])) &&
      Math.abs(p.pitch) <= 1.5 &&
      p.time >= 0 &&
      p.time < 1e9 &&
      ((p.cab === undefined && p.offsets === undefined) ||
        (id === "city" && validCab(p))) &&
      (p.rail === undefined || (id === "city" && validRail(p))) &&
      (p.express === undefined || (id === "city" && validExpress(p))) &&
      (p.trafficVehicle === undefined ||
        (p.trafficVehicle === true &&
          p.vehicle !== undefined &&
          p.vehicleBay === undefined)) &&
      (p.vehicleBay === undefined ||
        (Number.isInteger(p.vehicleBay) &&
          p.vehicle !== undefined &&
          bays[p.vehicleBay]?.model === p.vehicle)) &&
      (p.vehicle === undefined ||
        (id === "city" &&
          Number.isInteger(p.vehicle) &&
          models[p.vehicle] &&
          p.deck === undefined &&
          p.elevation === undefined &&
          p.streetY === undefined &&
          !obstructed(p, p.vehicle, []))) &&
      (p.meal === undefined ||
        (id === "earth" &&
          Number.isInteger(p.meal?.animal) &&
          herd[p.meal.animal] &&
          Number.isFinite(p.meal.start) &&
          p.meal.start >= 0 &&
          p.meal.start <= p.time &&
          p.time - p.meal.start < 5.1 &&
          [p.meal.x, p.meal.z].every(
            (v: number) => Number.isFinite(v) && Math.abs(v) <= 1500,
          ))) &&
      (p.delays === undefined ||
        (id === "earth" &&
          Array.isArray(p.delays) &&
          p.delays.length === herd.length &&
          p.delays.every(
            (v: number) => Number.isFinite(v) && v >= 0 && v <= p.time,
          ))) &&
      (p.streetY === undefined ||
        (id === "city" &&
          p.deck === undefined &&
          p.elevation === undefined &&
          Number.isFinite(p.streetY) &&
          p.streetY >= 0 &&
          p.streetY < 320)) &&
      (p.elevation !== undefined || p.lift === undefined) &&
      (p.elevation === undefined ||
        (id === "city" &&
          p.deck === undefined &&
          Number.isFinite(p.elevation) &&
          validLift(p))) &&
      (p.items === undefined || (id === "city" && validItems(p.items))) &&
      (p.depth !== undefined ||
        (p.mount === "sky" &&
          Math.abs(p.x) <= earthBounds.x - 1 &&
          Math.abs(p.z) <= earthBounds.z - 1) ||
        safe(id, p.x, p.z, [])) &&
      (p.deck === undefined || (id === "city" && validDeck(p))) &&
      Math.hypot(p.x, p.z + 32) > 3
    )
      return p;
  } catch {}
  return initial();
}
export function safe(id: Id, x: number, z: number, blocks: Block[], feet = 0) {
  if (
    Math.abs(x) > worlds[id].extent.x - 0.36 ||
    Math.abs(z) > worlds[id].extent.z - 0.36 ||
    (height(id, x, z) < 0.04 && id === "earth")
  )
    return false;
  for (const b of blocks) {
    if (
      (b.base ?? 0) > feet + 1.8 ||
      (b.base ?? 0) + (b.h ?? 5.1) <= feet + 0.002
    )
      continue;
    const dx = Math.abs(x - b.x) - b.w / 2;
    if (dx >= 0.35) continue;
    const dz = Math.abs(z - b.z) - b.d / 2;
    if (dz >= 0.35) continue;
    if (dx <= 0 || dz <= 0 || dx * dx + dz * dz < 0.35 * 0.35) return false;
  }
  return true;
}
export function move(
  id: Id,
  p: Pose,
  dx: number,
  dz: number,
  blocks: Block[],
  wild: Footprint[] = [],
) {
  const mount = rider(p);
  // Keep the swept distance well inside the body radius, even on a long
  // input step. Resolve axes independently to preserve sliding along walls.
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.1);
  for (let i = 0; i < steps; i++)
    for (const k of ["x", "z"] as const) {
      const step = (k === "x" ? dx : dz) / steps;
      if (!step) continue;
      const x = p.x + (k === "x" ? step : 0),
        z = p.z + (k === "z" ? step : 0);
      if (
        safe(id, x, z, blocks) &&
        (id !== "earth" || clearOfHerd(p, x, z, radius(mount) - 0.35, p)) &&
        (mount < 0 || !blockedByAnimal(p, mount, p, x, z, wild)) &&
        Math.abs(height(id, x, z) - height(id, p.x, p.z)) <
          Math.abs(step) * 1.15 + 0.003
      )
        p[k] += step;
    }
}
