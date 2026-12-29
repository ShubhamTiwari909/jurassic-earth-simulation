// The other side of the law: ranks for work on patrol, calls that are more than
// a chase, and six short cases with clues, a question and an arrest.
import type { Caper, Step } from "./capers";
import { coast } from "./hoods";
import type { Car, Person } from "./heat";
import type { Spot } from "./crosstown";
import type { Row } from "./phone";
import { tell } from "./strangers";

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const desk: Spot = { x: -211.5, z: -76 };
export const clerk = "Sorrel";
// What every rank needs, and what it brings.
export const ranks = [
  { name: "Cadet", need: 0, perk: "One roadblock for every chase" },
  { name: "Officer", need: 4, perk: "Better pay on patrol" },
  { name: "Sergeant", need: 12, perk: "Two roadblocks for every chase" },
  { name: "Detective", need: 24, perk: "Searches for you end sooner" },
  { name: "Captain", need: 40, perk: "Three roadblocks and a faster car" },
];
export const rankOf = (points: number) =>
  ranks.reduce((n, r, i) => (points >= r.need ? i : n), 0);
const blocks = [1, 1, 2, 2, 3];

// --- calls on patrol ---
// The first call is a car that runs. Then somebody on foot, somebody who
// drives too fast, and a car whose driver does not give up.
export type Beat = "car" | "thief" | "speeder" | "getaway" | "brawl";
export const beats: Beat[] = ["car", "thief", "speeder", "brawl", "getaway"];
const loot = [
  "a purse",
  "a very small dog",
  "somebody’s lunch",
  "a trumpet",
  "the money of a flower stall",
];
const corner = (x: number, z: number, e: 1 | -1, s: 1 | -1): Spot => ({
  x: x * 100 + e * 11.5,
  z: z * 100 + s * 11.5,
});
const signs = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
// Crossings where a chase on foot has room: not the square in the middle, not
// the shore and not the base.
export const open = (i: number, j: number) =>
  i > -5 && i < 4 && j > -6 && j < 5 && (Math.abs(i) > 1 || Math.abs(j) > 1);
export function call(
  kind: Beat,
  q: Spot,
  from: Spot,
  long: number,
  random: () => number,
  n: number,
): { pay: number; steps: Step[] } {
  const pay = 130 + Math.min(n, 8) * 20,
    reach = Math.ceil(45 + long / 7),
    suspect = (model = [0, 1, 5, 6][Math.floor(random() * 4)]) => ({
      tag: "suspect",
      model,
      x: q.x - 11.3,
      z: q.z,
      flees: true,
    }),
    // The nearest crossing with room around it.
    [ci, cj] = near(q, from);
  if (kind === "thief" || kind === "brawl") {
    const at = corner(ci, cj, 1, 1);
    if (kind === "brawl")
      return {
        pay: pay + 40,
        steps: [
          {
            text: "Drive to the fight",
            go: at,
            r: 34,
            limit: reach,
            people: signs.slice(0, 3).map(([e, s]) => ({
              tag: "brawl",
              role: "crew",
              ...corner(ci, cj, e, s),
            })),
          },
          { text: "End the fight", fight: "brawl" },
        ],
      };
    return {
      pay: pay + 40,
      steps: [
        {
          text: "Find the thief",
          go: at,
          r: 38,
          limit: reach,
          people: [{ tag: "thief", role: "civil", ...at }],
          say:
            "Radio: Somebody ran off with " +
            loot[Math.floor(random() * loot.length)] +
            ".",
        },
        {
          text: "Get out and catch the thief",
          cuff: "thief",
          say: "There they go! Catch up and press E.",
        },
      ],
    };
  }
  if (kind === "speeder") {
    // Ten crossings through the city, never straight back.
    const way: Spot[] = [];
    let [i, j] = [ci, cj],
      [di, dj] = [0, -1];
    for (let k = 0; k < 14; k++) {
      const next = signs
        .flatMap(([a, b]) => (a > 0 ? [[0, b]] : [[b, 0]]))
        .filter(
          ([a, b]) =>
            (a !== -di || b !== -dj) && open(i + a, j + b) && (a || b),
        );
      if (!next.length) break;
      [di, dj] = k
        ? next[Math.floor(random() * next.length)]
        : (next.find(([a]) => !a) ?? next[0]);
      i += di;
      j += dj;
      way.push({ x: i * 100, z: j * 100 });
    }
    const up = way[0].z < cj * 100 || way[0].x !== ci * 100;
    return {
      pay: pay + 20,
      steps: [
        {
          text: "Stay close behind the fast car until it stops",
          pull: "speeder",
          limit: 150,
          cars: [
            {
              tag: "speeder",
              model: [0, 5, 6][Math.floor(random() * 3)],
              x: ci * 100 + (up ? 2.3 : -2.3),
              z: cj * 100 + (up ? -26 : 26),
              yaw: up ? 0 : Math.PI,
              pace: 15 + Math.min(n, 6) * 0.5,
              way,
            },
          ],
        },
      ],
    };
  }
  const chase: Step = {
    text: "Stop the reported car",
    wreck: "suspect",
    limit: 130,
    cars: [suspect()],
  };
  if (kind === "car") return { pay, steps: [chase] };
  return {
    pay: pay + 90,
    steps: [
      { ...chase, bails: "driver" },
      {
        text: "Get out and catch the driver",
        cuff: "driver",
        say: "The driver runs! Get out, catch up and press E.",
      },
    ],
  };
}
function near(q: Spot, from: Spot) {
  let best = [-2, -2],
    d = Infinity;
  for (let i = -4; i < 4; i++)
    for (let j = -5; j < 5; j++) {
      const at = { x: i * 100, z: j * 100 },
        l = far(at, q) + (far(at, from) < 70 ? 200 : 0);
      if (open(i, j) && l < d) [best, d] = [[i, j], l];
    }
  return best;
}

// --- cases ---
type Clue = Spot & { text: string };
type File = Omit<Caper, "from" | "at"> & { need: number };
const file = (
  name: string,
  brief: string,
  pay: number,
  need: number,
  o: {
    talk: string[];
    scene: Spot;
    clues: Clue[];
    ask: string;
    who: { name: string; line: string }[];
    right: number;
    // Where the right one is found, and whether by car.
    hide: Spot;
    wheels?: number;
    done: string;
  },
): File => {
  const who = o.who[o.right].name;
  return {
    name,
    brief,
    pay,
    need,
    steps: [
      {
        text: "Go to the scene",
        go: o.scene,
        r: 26,
        scene: tell(desk, clerk, o.talk),
      },
      {
        text: "Look at the clues",
        clues: o.clues,
        say: "Blue lights mark what does not belong here.",
      },
      {
        text: "Say who it was",
        accuse: { ask: o.ask, right: o.right, options: o.who },
      },
      ...(o.wheels === undefined
        ? [
            {
              text: "Find " + who,
              go: o.hide,
              r: 30,
              people: [{ tag: "culprit", role: "civil" as const, ...o.hide }],
            },
          ]
        : [
            {
              text: "Stop the car of " + who,
              wreck: "getaway",
              bails: "culprit",
              cars: [
                {
                  tag: "getaway",
                  model: o.wheels,
                  ...o.hide,
                  flees: true,
                  waits: true,
                },
              ],
              say: clerk + ": They sit in their car, and the engine runs.",
            },
          ]),
      {
        text: "Arrest " + who,
        cuff: "culprit",
        say: who + " runs! Catch up and press E.",
      },
      { text: "Report to " + clerk, go: desk, r: 4, say: o.done },
    ],
  };
};
export const files: File[] = [
  file(
    "The Cake Affair",
    "A wedding cake with five floors is gone. The wedding is at six.",
    500,
    0,
    {
      talk: [
        "Good, somebody with legs. A cake is missing. Five floors, sugar swans.",
        "Look for things that do not belong there. Then tell me who it was.",
      ],
      scene: { x: -311.5, z: 111.5 },
      clues: [
        {
          x: -311.5,
          z: 111.5,
          text: "Sugar on the ground, and tiny shoe prints.",
        },
        {
          x: -311.5,
          z: 122,
          text: "A ticket for the ferry, from this morning.",
        },
        { x: -322, z: 111.5, text: "Green wool, caught on the door." },
      ],
      ask: "Small shoes, this morning’s ferry, green wool. Who has the cake?",
      who: [
        {
          name: "Ottoline",
          line: "Small feet, green scarf, sleeps until noon",
        },
        { name: "Bram", line: "Big boots, green jumper, came by ferry" },
        { name: "Pim", line: "Small feet, green cap, came by ferry" },
      ],
      right: 2,
      hide: { x: -188.5, z: 211.5 },
      done: "Sorrel: Two floors are left. The wedding goes on. Well done.",
    },
  ),
  file(
    "Eleven Umbrellas",
    "Eleven umbrellas vanished in one dry week. Now it rains.",
    700,
    2,
    {
      talk: [
        "Eleven people came in soaked. Every umbrella gone, every one black.",
        "The last one disappeared an hour ago. The place is still warm. And wet.",
      ],
      scene: { x: 211.5, z: 311.5 },
      clues: [
        { x: 211.5, z: 311.5, text: "Oil. Somebody works with engines." },
        {
          x: 211.5,
          z: 324,
          text: "A bus card. It was used every day this week.",
        },
        { x: 224, z: 311.5, text: "A note: “Seat 12 leaks. So does seat 13.”" },
      ],
      ask: "Oil, a bus every day, seats that leak. Who needs eleven umbrellas?",
      who: [
        { name: "Hedda", line: "Repairs buses and rides them all day" },
        { name: "Casimir", line: "Repairs boats and never leaves the quay" },
        { name: "Lou", line: "Sells umbrellas and takes the bus" },
      ],
      right: 0,
      hide: { x: 111.5, z: 388.5 },
      done: "Sorrel: The bus is dry now. I almost want to let them go.",
    },
  ),
  file(
    "The Silent Alarm",
    "The jeweller’s alarm did not ring. Somebody asked it nicely.",
    900,
    5,
    {
      talk: [
        "A door without a scratch, an alarm without a sound. I hate clean work.",
        "Three people know the code. One of them has a bad conscience. Find out who.",
      ],
      scene: { x: 188.5, z: -211.5 },
      clues: [
        { x: 188.5, z: -211.5, text: "The code was typed by a left hand." },
        {
          x: 188.5,
          z: -224,
          text: "A match from the club. It closed at four.",
        },
        { x: 176, z: -211.5, text: "Dog hair. White and very long." },
      ],
      ask: "Left hand, a night at the club, a white dog. Who knew the code?",
      who: [
        { name: "Isolde", line: "Left hand, a white dog, in bed by nine" },
        { name: "Marek", line: "Left hand, a white dog, dances every night" },
        { name: "Fenna", line: "Right hand, a white dog, dances every night" },
      ],
      right: 1,
      hide: { x: 304.6, z: -260 },
      wheels: 6,
      done: "Sorrel: The rings were in the dog’s basket. The dog knew nothing.",
    },
  ),
  file(
    "Somebody Washed the Bus",
    "Bus nine was stolen at night and came back clean. Too clean.",
    1100,
    9,
    {
      talk: [
        "Stolen at two, back at five, washed and polished. Who does that?",
        "Somebody who wants to hide something. Look around the stop.",
      ],
      scene: { x: -388.5, z: -311.5 },
      clues: [
        { x: -388.5, z: -311.5, text: "Fish scales. A whole bucket of them." },
        { x: -388.5, z: -324, text: "A tall person moved the mirror up." },
        {
          x: -376,
          z: -311.5,
          text: "Soap that smells of lemons, half a bottle.",
        },
      ],
      ask: "Fish, a tall driver, lemon soap. Who borrowed bus nine?",
      who: [
        { name: "Gudrun", line: "Tall, sells fish, washes with lemon soap" },
        { name: "Tibor", line: "Tall, sells soap, never eats fish" },
        { name: "Nell", line: "Short, sells fish, smells of lemons" },
      ],
      right: 0,
      hide: { x: -311.5, z: -211.5 },
      done: "Sorrel: Two tons of herring, by bus. The passengers never noticed.",
    },
  ),
  file(
    "The Man Who Was Not There",
    "Three witnesses saw nobody. All three describe their hat.",
    1400,
    14,
    {
      talk: [
        "A safe is empty, and three witnesses saw nobody. In the same words.",
        "Somebody paid them. Somebody with money and bad manners.",
      ],
      scene: { x: 311.5, z: -111.5 },
      clues: [
        {
          x: 311.5,
          z: -111.5,
          text: "Three envelopes, all with the same red wax.",
        },
        { x: 311.5, z: -124, text: "A cane left round marks in the dust." },
        {
          x: 324,
          z: -111.5,
          text: "A receipt: petrol for a very thirsty car.",
        },
      ],
      ask: "Red wax, a cane, a thirsty car. Whom did nobody see?",
      who: [
        { name: "Lady Amaranth", line: "Red wax, a cane, always walks" },
        { name: "Mr Quist", line: "Blue wax, a cane, drives a big car" },
        { name: "The Notary", line: "Red wax, a cane, drives a big car" },
      ],
      right: 2,
      hide: { x: 204.6, z: -60 },
      wheels: 5,
      done: "Sorrel: The Notary signed the confession. Twice, with wax.",
    },
  ),
  file(
    "The Captain’s Chair",
    "Somebody stole the captain’s chair. Out of this very station.",
    2000,
    20,
    {
      talk: [
        "This stays between us. The captain’s chair is gone. From in here.",
        "It was one of ours. Look around outside, and do not talk to anybody.",
      ],
      scene: { x: -188.5, z: -111.5 },
      clues: [
        {
          x: -188.5,
          z: -111.5,
          text: "Marks of small wheels. The chair rolled.",
        },
        { x: -188.5, z: -124, text: "Half a biscuit with ginger in it." },
        {
          x: -176,
          z: -111.5,
          text: "A page of the duty list: the night shift.",
        },
      ],
      ask: "The night shift, ginger biscuits, a bad back. Who sits well now?",
      who: [
        {
          name: "Sergeant Pell",
          line: "Night shift, ginger biscuits, a bad back",
        },
        { name: "Officer Wick", line: "Night shift, a bad back, hates ginger" },
        {
          name: "Doctor Amsel",
          line: "Ginger biscuits, a bad back, works days",
        },
      ],
      right: 0,
      hide: { x: -288.5, z: -388.5 },
      done: "Sorrel: The chair is back. Pell gets a cushion. You get a medal.",
    },
  ),
];

// --- somebody who runs away on foot ---
export const sprint = 5.8;
export function dash(q: Person, p: Spot, dt: number, random: () => number) {
  const r = (q.runs ??= {}),
    d = far(q, p);
  if (!r.off) {
    if (d > 13) return { go: undefined, want: 0 };
    r.off = true;
  }
  // Out of breath now and then.
  r.t = (r.t ?? 0) + dt;
  if (r.t % 23 > 20.6) return { go: undefined, want: 0 };
  if (!r.to || far(q, r.to) < 1.6 || (r.stuck ?? 0) > 1.2) {
    const i = Math.round(q.x / 100),
      j = Math.round(q.z / 100),
      list: Spot[] = [];
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        if (!(a && b) && open(i + a, j + b))
          for (const [e, s] of signs) list.push(corner(i + a, j + b, e, s));
    // Along one side of a street, away from whoever follows.
    const free = list.filter(
        (c) =>
          far(c, q) > 5 &&
          c.x > coast + 6 &&
          (Math.abs(c.x - q.x) < 4 || Math.abs(c.z - q.z) < 4) &&
          (!r.last || far(c, r.last) > 3),
      ),
      score = new Map(
        (free.length ? free : list).map((c) => {
          const l = far(c, q) || 1,
            to = (c.x - q.x) * (p.x - q.x) + (c.z - q.z) * (p.z - q.z);
          return [
            c,
            -to / (l * Math.max(1, d)) + Math.min(l, 80) / 160 + random() * 0.5,
          ];
        }),
      );
    r.last = r.to;
    r.to = [...score].sort((a, b) => b[1] - a[1])[0]?.[0];
    r.stuck = 0;
  }
  r.stuck = q.speed < 1.5 ? (r.stuck ?? 0) + dt : 0;
  return { go: r.to, want: sprint - Math.min(0.9, r.t * 0.02) };
}

// --- the desk and the career ---
export type Duty = { points: number; closed: number[] };
type World = {
  p: Spot & { y: number; cash: number };
  quiet: () => boolean;
  car: () => Car | undefined;
  begin: (c: Caper, i: number) => void;
  wear: () => void;
  worn: () => boolean;
  say: (text: string, seconds?: number) => void;
  sound: (name: string) => void;
  shout: (title: string, line: string) => void;
};
export function precinct(t: World, saved?: { duty?: Partial<Duty> }) {
  const n = Number(saved?.duty?.points);
  let points = Number.isFinite(n)
      ? Math.max(0, Math.min(9999, Math.floor(n)))
      : 0,
    dirty = false,
    away = true;
  const closed = new Set(
    (Array.isArray(saved?.duty?.closed) ? saved.duty.closed : []).filter(
      (i) => files[i],
    ),
  );
  const rank = () => rankOf(points);
  function earn(n: number) {
    const was = rank();
    points += n;
    dirty = true;
    if (rank() === was) return;
    t.sound("win");
    t.shout("Promoted: " + ranks[rank()].name, ranks[rank()].perk + ".");
  }
  return {
    closed,
    get points() {
      return points;
    },
    get rank() {
      return rank();
    },
    earn,
    // Calls for one chase.
    get calls() {
      return blocks[rank()];
    },
    bonus: () => 1 + rank() * 0.15,
    // Pay for a closed case. Every wrong guess costs a quarter, a second time
    // it is a quarter of all.
    close(i: number, wrong: number) {
      const f = files[i],
        first = !closed.has(i),
        pay = Math.round(
          f.pay * Math.max(0.5, 1 - wrong / 4) * (first ? 1 : 0.25),
        );
      closed.add(i);
      t.p.cash += pay;
      t.shout(
        "Case closed",
        "+" +
          pay.toLocaleString("en-US") +
          " credits" +
          (wrong ? "" : " · Right at the first try"),
      );
      earn(first ? 4 : 1);
    },
    step() {
      // The files open for whoever walks up, not for somebody just let out.
      if (far(t.p, desk) > 4) away = true;
    },
    leave: () => (away = false),
    rows(): Row[] | undefined {
      if (!away || !t.quiet() || t.car() || t.p.y > 1 || far(t.p, desk) > 2.4)
        return;
      const next = ranks[rank() + 1];
      return [
        ...files.map((f, i) => {
          const ready = points >= f.need || closed.has(i);
          return {
            name: ready ? f.name : "Sealed file",
            note: closed.has(i)
              ? "Closed"
              : ready
                ? f.pay.toLocaleString("en-US")
                : "After " + (f.need - points) + " arrests",
            on: closed.has(i),
            line: ready ? f.brief : "Arrests on patrol open this file.",
            run() {
              if (!ready)
                return t.say(
                  clerk +
                    ": Arrest " +
                    (f.need - points) +
                    " more on patrol, then we talk.",
                  4,
                );
              t.begin({ ...f, from: clerk, at: desk }, i);
            },
          };
        }),
        {
          name: t.worn() ? "Take off the uniform" : "Wear the uniform",
          note: ranks[rank()].name,
          on: false,
          line: next
            ? next.name + " after " + (next.need - points) + " more arrests."
            : "The highest rank there is.",
          run: () => t.wear(),
        },
      ];
    },
    get changed() {
      const was = dirty;
      dirty = false;
      return was;
    },
    save: () => ({ duty: { points, closed: [...closed] } }),
  };
}
