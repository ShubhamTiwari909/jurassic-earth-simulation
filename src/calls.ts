// Work that never ends: ambulance, fire engine and patrol car, and the street
// races against three others.
import type { Caper, Step } from "./capers";
import { places, roadPath, type Spot } from "./crosstown";
import { curbs } from "./firms";

export type Livery = "medic" | "fire";
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const long = (a: Spot, b: Spot) => {
  const path = roadPath(a, b);
  let l = 0;
  for (let i = 1; i < path.length; i++) l += far(path[i - 1], path[i]);
  return Math.max(l, far(a, b));
};
// Where the vehicles wait.
export const bays = {
  medic: { x: 219, z: -166, yaw: 0 },
  fire: { x: 247, z: -166, yaw: 0 },
  patrol: { x: -219, z: -122, yaw: 0 },
};
export const duties = [
  {
    id: "medic",
    name: "Ambulance calls",
    title: "On call",
    line: "Bring people to the hospital before their time runs out.",
    at: bays.medic,
    unit: ["call", "calls"],
  },
  {
    id: "fire",
    name: "Fire calls",
    title: "Fire watch",
    line: "Hold Fire to spray water, and look at the flames.",
    at: bays.fire,
    unit: ["fire", "fires"],
  },
  {
    id: "patrol",
    name: "Patrol calls",
    title: "On patrol",
    line: "Stop the reported car by ramming it or shooting at it.",
    at: bays.patrol,
    unit: ["arrest", "arrests"],
  },
] as const;
export type Round = { pay: number; steps: Step[] };
const hurt = [
  "a cyclist who hit a kiosk",
  "somebody who fell off a ladder",
  "a chef with a burnt hand",
  "a dancer with a bad ankle",
  "a skater",
  "a juggler who missed",
];
export function round(
  duty: number,
  from: Spot,
  random: () => number,
  n: number,
): Round {
  const all = curbs(),
    choose = (at: Spot, lo: number, hi: number, not: Spot[] = []) => {
      const list = all.filter(
        (q) => far(q, at) > lo && far(q, at) < hi && !not.includes(q),
      );
      return (
        list[Math.floor(random() * list.length)] ??
        all.reduce((a, b) => (far(b, at) < far(a, at) ? b : a))
      );
    };
  if (duty === 0) {
    // One patient at first, later up to three on one trip.
    const count = Math.min(3, 1 + (n >> 1)),
      steps: Step[] = [],
      seen: Spot[] = [];
    let at = from,
      way = 0;
    for (let i = 0; i < count; i++) {
      const q = choose(at, 50, i ? 230 : 330, seen),
        l = long(at, q);
      seen.push(q);
      steps.push({
        text: "Pick up " + hurt[Math.floor(random() * hurt.length)],
        pick: { tag: "patient" + i, ...q },
        limit: Math.ceil(42 + l / 7),
      });
      way += l;
      at = q;
    }
    const home = { x: 194, z: places.hospital.z + 8 },
      back = long(at, home);
    steps.push({
      text: "Bring them to the hospital",
      bring: home,
      r: 14,
      limit: Math.ceil(38 + back / 7),
      alight: true,
    });
    return {
      steps,
      pay: Math.round((50 + (way + back) * 0.12 + count * 30) / 5) * 5,
    };
  }
  const q = choose(from, 110, 330),
    l = long(from, q);
  if (duty === 1) {
    const count = Math.min(6, 2 + (n >> 1)),
      // They burn on the pavement around the spot.
      douse = Array.from({ length: count }, (_, i) => ({
        x: q.x + (i % 2) * 2.4 - 1,
        z: q.z + (i - (count - 1) / 2) * 3.4,
      }));
    return {
      pay: Math.round((60 + l * 0.12 + count * 20) / 5) * 5,
      steps: [
        {
          text: "Put out the fire",
          douse,
          limit: Math.ceil(42 + l / 7 + count * 5),
        },
      ],
    };
  }
  return {
    pay: 130 + Math.min(n, 8) * 20,
    steps: [
      {
        text: "Stop the reported car",
        wreck: "suspect",
        limit: 130,
        cars: [
          {
            tag: "suspect",
            model: [0, 1, 5, 6][Math.floor(random() * 4)],
            x: q.x - 11.3,
            z: q.z,
            flees: true,
          },
        ],
      },
    ],
  };
}

// --- street races ---
export type Sprint = {
  name: string;
  line: string;
  at: Spot;
  gates: Spot[];
  // How fast the others drive, and what the winner gets.
  pace: number;
  stake: number;
  pay: number;
};
const g = (x: number, z: number): Spot => ({ x: x * 100, z: z * 100 });
export const sprints: Sprint[] = [
  {
    name: "Four Corners",
    line: "Once around the middle of the city.",
    at: { x: -300, z: 160 },
    gates: [g(-3, 3), g(1, 3), g(1, 1), g(3, 1), g(3, -2), g(-3, -2), g(-3, 1)],
    pace: 19,
    stake: 50,
    pay: 300,
  },
  {
    name: "Sea Wind",
    line: "Along the shore, where nobody brakes.",
    at: { x: -500, z: -360 },
    gates: [
      g(-5, -1),
      g(-5, 3),
      g(-3, 3),
      g(-3, 5),
      g(-5, 5),
      g(-5, 2),
      g(-4, 2),
      g(-4, -2),
    ],
    pace: 22,
    stake: 100,
    pay: 600,
  },
  {
    name: "Heights and Harbour",
    line: "From the hills to the docks. Bring something fast.",
    at: { x: 200, z: -560 },
    gates: [
      g(2, -3),
      g(4, -3),
      g(4, -1),
      g(1, -1),
      g(1, -4),
      g(-2, -4),
      g(-2, -2),
      g(-5, -2),
      g(-5, 0),
    ],
    pace: 25,
    stake: 200,
    pay: 1200,
  },
];
export const racers = [6, 0, 5];
export const raced = (s: Sprint): Caper => ({
  name: s.name,
  from: "Pilar",
  brief: "First one through the last gate takes it all.",
  at: s.at,
  pay: s.pay,
  steps: s.gates.map((go, i) => ({
    text:
      i === s.gates.length - 1
        ? "Last gate"
        : "Gate " + (i + 1) + " of " + s.gates.length,
    go,
    r: 15,
  })),
});
