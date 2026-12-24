// The three firms that can be bought, and the jobs that come with them.
import type { Caper, Step } from "./capers";
import { open, roadPath, type Spot } from "./crosstown";
import { bare } from "./hoods";
import { club, works } from "./rooms";

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export type Firm = {
  name: string;
  line: string;
  // Credits a second to begin with. Every finished job adds half of it.
  rate: number;
  jobs: Caper[];
};
const stage = { x: -150, z: 223 };
const crowd = (tag: string, spots: [number, number][], elite = false) =>
  spots.map(([x, z]) => ({ tag, role: "crew" as const, x, z, elite }));

export const firms: Record<"cabs" | "yard" | "club", Firm> = {
  cabs: {
    name: "Magpie Cabs",
    line: "Three cabs, one phone, and nobody who answers it.",
    rate: 0.6,
    jobs: [
      {
        name: "Late for Life",
        from: "Odile",
        brief: "A bride, a church, and very little time.",
        at: works.cabs,
        pay: 350,
        steps: [
          { text: "Take one of the cabs", model: 7 },
          {
            text: "Pick up the bride",
            pick: { tag: "bride", x: 109, z: 250 },
            limit: 75,
          },
          {
            text: "Bring the bride to the garden by the sea",
            bring: { x: -497.7, z: 230 },
            r: 11,
            limit: 95,
            alight: true,
            say: "“Never mind the lights. Drive!”",
          },
        ],
      },
      {
        name: "Bad Neighbours",
        from: "Odile",
        brief: "Rooster Cars smash our cabs at night. Return the favour.",
        at: works.cabs,
        pay: 550,
        steps: [
          {
            text: "Wreck the first Rooster car",
            wreck: "rooster",
            cars: [{ tag: "rooster", model: 1, x: 297.7, z: 60, flees: true }],
            say: "Odile: The green one, right around the corner!",
          },
          {
            text: "Wreck the second Rooster car",
            wreck: "rooster2",
            cars: [
              { tag: "rooster2", model: 0, x: 202.3, z: 240, flees: true },
            ],
            say: "Odile: And there goes the boss. Do not lose him!",
          },
        ],
      },
      {
        name: "The Quiet Passenger",
        from: "Odile",
        brief: "Somebody saw too much and needs a cab to the pier.",
        at: works.cabs,
        pay: 800,
        steps: [
          { text: "Take one of the cabs", model: 7 },
          {
            text: "Pick up the witness",
            pick: { tag: "witness", x: 191, z: -250 },
            limit: 100,
          },
          {
            text: "They found you. Shake them off",
            lose: true,
            stars: 2,
            say: "“Those are no real officers. Go, go!”",
          },
          {
            text: "Bring the witness to the pier",
            bring: { x: -597.7, z: 160 },
            r: 11,
            alight: true,
          },
        ],
      },
    ],
  },
  yard: {
    name: "Second Spring",
    line: "Used cars, honest prices, most of the time.",
    rate: 0.8,
    jobs: [
      {
        name: "Overdue",
        from: "Marlow",
        brief: "Somebody forgot to pay for a Ridgeback. For a year.",
        at: works.yard,
        pay: 450,
        steps: [
          {
            text: "Get into the unpaid Ridgeback",
            take: "due",
            cars: [{ tag: "due", model: 5, x: 405.6, z: -350, yaw: 0 }],
            people: crowd("owner", [
              [409, -345],
              [409, -355],
              [410, -351],
            ]),
          },
          {
            text: "Bring it back to the yard",
            bring: works.sale,
            car: "due",
            r: 6,
            stars: 2,
          },
        ],
      },
      {
        name: "Test Drive",
        from: "Marlow",
        brief: "The buyer sits beside you and wants to feel something.",
        at: works.yard,
        pay: 600,
        steps: [
          {
            text: "Get into the silver Zephyr",
            take: "demo",
            cars: [{ tag: "demo", model: 6, ...works.sale, yaw: 0 }],
          },
          {
            text: "Show what it can do: north",
            go: { x: 300, z: -100 },
            r: 14,
            car: "demo",
            limit: 34,
            say: "“Is that all?”",
          },
          {
            text: "Now west",
            go: { x: -200, z: -100 },
            r: 14,
            car: "demo",
            limit: 42,
            say: "“Oh. Oh no. Oh yes!”",
          },
          {
            text: "South, and do not brake",
            go: { x: -200, z: 300 },
            r: 14,
            car: "demo",
            limit: 38,
          },
          {
            text: "Back to the yard in one piece",
            bring: works.sale,
            car: "demo",
            r: 6,
            limit: 75,
            say: "“I take it. I take two!”",
          },
        ],
      },
      {
        name: "Hail Damage",
        from: "Marlow",
        brief: "Rooster’s friends want to break every window we have.",
        at: works.yard,
        pay: 900,
        steps: [
          {
            text: "Defend the yard",
            hold: 60,
            own: true,
            near: { x: 258, z: 150 },
            r: 32,
            wave: {
              tag: "wreckers",
              at: [
                { x: 211, z: 150 },
                { x: 250, z: 111 },
                { x: 289, z: 140 },
              ],
              every: 6,
              most: 9,
            },
            say: "Marlow: Here they come. Not the windows!",
          },
          { text: "Knock out whoever is left", fight: "wreckers", own: true },
        ],
      },
    ],
  },
  club: {
    name: "Blue Hour",
    line: "The best dance floor in town, with the worst books.",
    rate: 1.2,
    jobs: [
      {
        name: "House Rules",
        from: "Ines",
        brief: "Six people on the floor think the drinks are free.",
        at: club.desk,
        pay: 500,
        steps: [
          {
            text: "Throw out the troublemakers",
            fight: "rowdy",
            own: true,
            people: crowd("rowdy", [
              [-160, 247],
              [-157, 254],
              [-150, 248],
              [-141, 243],
              [-141, 251],
              [-163, 242],
            ]),
          },
          { text: "Tell Ines that it is quiet", go: club.desk, r: 3 },
        ],
      },
      {
        name: "Missing Headliner",
        from: "Ines",
        brief: "DJ Kite is still at the beach. The show starts in minutes.",
        at: club.desk,
        pay: 700,
        steps: [
          {
            text: "Fetch DJ Kite with any car",
            pick: { tag: "kite", x: -491, z: 50 },
            limit: 130,
          },
          {
            text: "Bring DJ Kite to the club",
            bring: stage,
            r: 10,
            limit: 80,
            alight: true,
            say: "“I fell asleep! Do they still play my song?”",
          },
        ],
      },
      {
        name: "Dry Night",
        from: "Ines",
        brief: "Rust Street kept our van, with every bottle in it.",
        at: club.desk,
        pay: 1000,
        steps: [
          {
            text: "Take the van with the drinks",
            take: "drinks",
            cars: [{ tag: "drinks", van: true, x: -405.6, z: -250, yaw: 0 }],
            people: crowd(
              "keepers",
              [
                [-409, -243],
                [-409, -257],
                [-410, -250],
                [-408.6, -236],
              ],
              true,
            ),
          },
          {
            text: "Bring the van to the club, bottles and all",
            bring: stage,
            car: "drinks",
            r: 10,
            stars: 2,
          },
        ],
      },
    ],
  },
};

// --- a shift with the cab ---
// Where a cab can stop and somebody can stand: halfway along a street.
export function curbs(): Spot[] {
  const list: Spot[] = [];
  for (let a = -5; a <= 5; a++)
    for (let b = -6; b <= 5; b++) {
      const x = a * 100,
        z = b * 100 + 50;
      if (
        x > -590 &&
        open(x, z - 50, x, z + 50) &&
        Math.hypot(x, z) > 130 &&
        !bare(x + 20, z)
      )
        list.push({ x: x + 9, z });
    }
  return list;
}
const names = [
  "a chef with six cakes",
  "a tired nurse",
  "somebody in a dinosaur costume",
  "two arguing brothers",
  "a singer who hums",
  "a professor",
  "a man with a cello",
  "somebody with a parrot",
  "a very quiet twin",
  "a goalkeeper",
];
// One ride: to the passenger, then to where they want to go.
export function ride(
  from: Spot,
  random: () => number,
  n: number,
): { steps: Step[]; pay: number; end: Spot } {
  const all = curbs(),
    choose = (at: Spot, lo: number, hi: number) => {
      const list = all.filter((q) => far(q, at) > lo && far(q, at) < hi);
      return list[Math.floor(random() * list.length)] ?? all[0];
    },
    // Both ways are at least a few seconds long and never across the map.
    start = choose(from, 60, 320),
    end = choose(start, 220, 650),
    long = (a: Spot, b: Spot) => {
      const path = roadPath(a, b);
      let l = 0;
      for (let i = 1; i < path.length; i++) l += far(path[i - 1], path[i]);
      return Math.max(l, far(a, b));
    },
    way = long(start, end),
    who = names[Math.floor(random() * names.length)];
  return {
    end,
    pay: Math.round((40 + way * 0.17 + Math.min(n, 8) * 8) / 5) * 5,
    steps: [
      {
        text: "Pick up " + who,
        pick: { tag: "fare", ...start },
        limit: Math.ceil(35 + long(from, start) / 7),
      },
      {
        text: "Bring " + who + " to the marker",
        bring: { x: end.x - 6.7, z: end.z },
        r: 10,
        limit: Math.ceil(24 + way / 9.5),
        alight: true,
      },
    ],
  };
}
