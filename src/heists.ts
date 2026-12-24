// Three big jobs. Each has two preparations and then the heist itself, which
// goes quietly or loudly, with people from a crew who want their share.
import { workshop, type Caper, type Cast, type Step } from "./capers";
import type { Spot } from "./crosstown";
import { ship } from "./hoods";
import { strip } from "./isle";
import { bank, casino } from "./plots";
import type { Shot } from "./scenes";

// Where the plans lie on the table.
export const table = { x: -111.5, z: 111.5, name: "Planning table" } as const;
export const helpers = [
  {
    name: "Tomas",
    role: "Driver",
    cut: 0.1,
    line: "A fast car waits outside, and he knows how to lose people.",
  },
  {
    name: "Wren",
    role: "Locks",
    cut: 0.15,
    line: "Every lock opens in half the time.",
  },
  {
    name: "Boone",
    role: "Muscle",
    cut: 0.15,
    line: "Fewer guards, a vest and rounds for you.",
  },
] as const;
export type Plan = { quiet: boolean; crew: number[] };
export type Heist = {
  name: string;
  line: string;
  // What lies there before everybody gets a share.
  loot: number;
  prep: [Caper, Caper];
  steps: (plan: Plan) => Step[];
};
const talk = (
  who: string,
  text: string,
  from: Shot["from"],
  look: Shot["look"],
  to?: Shot["to"],
): Shot => ({ who, text, from, look, to });
const guards = (tag: string, posts: Spot[][], { crew }: Plan, y = 0): Cast[] =>
  posts
    // Boone deals with one of them before it starts.
    .slice(crew.includes(2) ? 1 : 0)
    .map(([a, to]) => ({ tag, role: "crew", ...a, to, y }));
const secs = (n: number, { crew }: Plan) =>
  crew.includes(1) ? Math.round(n / 2) : n;
// What the plan sounds like before it starts.
export const brief = ({ quiet, crew }: Plan) =>
  (quiet ? "Quiet all the way. " : "Loud and fast. ") +
  (crew.length
    ? crew
        .map((i) => helpers[i].name)
        .join(", ")
        .replace(/, (\w+)$/, " and $1") +
      (crew.length > 1 ? " are" : " is") +
      " in."
    : "Good luck.");
const arrive = (text: string, go: Spot): Step => ({ text, go, r: 16 });
// The end is the same everywhere: shake them off and bring it home.
const home = (stars: number, plan: Plan, ride?: Spot & { yaw: number }) => {
  const driver = plan.crew.includes(0),
    n = Math.max(1, stars - (driver ? 1 : 0));
  return [
    ...(driver && ride
      ? [
          {
            text: "Get into Tomas’s car",
            take: "ride",
            cars: [{ tag: "ride", model: 0, ...ride }],
            stars: n,
            say: "Tomas: Engine is running. Here!",
          },
        ]
      : []),
    {
      text: "Lose the police",
      lose: true,
      stars: n,
      say: driver ? "Tomas: Left, then left again. Trust me." : undefined,
    },
    {
      text: "Bring the bags to the workshop",
      go: workshop,
      r: 9,
    },
  ] as Step[];
};
export const heists: Heist[] = [
  {
    name: "Harbour Mutual",
    line: "A bank with an old vault, in the middle of downtown.",
    loot: 5000,
    prep: [
      {
        name: "Just Looking",
        from: "Moss",
        brief: "Walk into the bank like a customer. Look at three things.",
        at: table,
        pay: 200,
        steps: [
          {
            text: "Go to Harbour Mutual",
            go: bank.front,
            r: 5,
            scene: {
              cast: [
                { who: "Moss", x: -110.8, z: 114.7, yaw: 0 },
                { who: "Vega", x: -112.4, z: 114.7, yaw: 0 },
              ],
              shots: [
                talk(
                  "Moss",
                  "The company that built the prototype keeps its cash in one place.",
                  [-114.6, 1.9, 110.4],
                  [-111.5, 1.3, 112.5],
                  [-113.8, 1.8, 110.9],
                ),
                talk(
                  "Vega",
                  "A bank? We steal cars. Banks shoot back.",
                  [-116.4, 1.8, 109.6],
                  [-112.4, 1.4, 112.8],
                ),
              ],
            },
          },
          {
            text: "Look at the counter, the vault wall and the back door",
            grab: [
              { x: 50, z: -143.8 },
              { x: 66, z: -148 },
              { x: 34.2, z: -170 },
            ],
            r: 3,
            say: "Moss: Nice and slow. Guns away.",
            scene: {
              shots: [
                talk(
                  "Moss",
                  "There it is. If they never notice us, nobody shoots. Have a look around.",
                  [24, 11, -104],
                  [50, 4, -140],
                  [36, 7, -110],
                ),
              ],
            },
          },
          { text: "Tell Moss what you saw", go: table, r: 5 },
        ],
      },
      {
        name: "Heavy Drill",
        from: "Vega",
        brief: "A mining drill waits at the docks, in a van that is not ours.",
        at: table,
        pay: 300,
        steps: [
          {
            text: "Take the van with the drill from Nine Docks",
            take: "drill",
            cars: [
              { tag: "drill", model: 1, x: -594.4, z: -300, yaw: Math.PI },
            ],
            people: [
              { tag: "watch", role: "crew", x: -590, z: -306 },
              { tag: "watch", role: "crew", x: -588.5, z: -295 },
              {
                tag: "watch",
                role: "crew",
                x: -590.5,
                z: -280,
                to: { x: -590.5, z: -262 },
              },
            ],
          },
          {
            text: "Drive the van to the workshop",
            bring: workshop,
            car: "drill",
            r: 9,
            stars: 2,
            say: "Vega: They noticed. Do not scratch the drill.",
          },
        ],
      },
    ],
    steps: (plan) => {
      const { quiet } = plan,
        people = guards("bank", bank.posts, plan);
      return [
        arrive("Drive to Harbour Mutual", { x: 50, z: -117 }),
        {
          text: quiet
            ? "Slip in through the back door"
            : "Walk in through the front door",
          go: quiet ? { x: 34.2, z: -164.5 } : { x: 50, z: -138 },
          r: 2.6,
          quiet: "bank",
          people,
          scene: {
            shots: [
              talk(
                "Moss",
                quiet
                  ? "The back door is open for five minutes. Stay low and keep behind them."
                  : "No tricks today. In at the front, and loud.",
                quiet ? [22, 6, -182] : [66, 5, -110],
                quiet ? [34, 1.5, -167] : [50, 3, -133],
                quiet ? [26, 3.4, -176] : [56, 3, -116],
              ),
              talk(
                "Vega",
                "Five bags. Leave the coins, they rattle.",
                [66.5, 3.4, -152.5],
                [58, 0.6, -163],
                [64.5, 2.8, -154],
              ),
            ],
          },
        },
        quiet
          ? {
              text: "Cut the alarm in the office",
              hold: secs(6, plan),
              near: bank.alarm,
              r: 2.2,
              quiet: "bank",
              say: "Moss: The box hangs on the west wall. Crouch.",
            }
          : {
              text: "Knock out the guards",
              fight: "bank",
              stars: 2,
              say: "Vega: Everybody down! This is not your money.",
            },
        {
          text: "Stay beside the drill at the vault door",
          hold: secs(quiet ? 18 : 34, plan),
          near: bank.drill,
          r: 4.5,
          quiet: "bank",
          door: "vault",
          stars: quiet ? 0 : 3,
          wave: quiet
            ? undefined
            : {
                tag: "bank",
                at: [
                  { x: 50, z: -127 },
                  { x: 34.2, z: -170 },
                ],
                every: 4.5,
                most: 7,
              },
          say: quiet
            ? "Moss: It hums a little. Nobody looks at a humming wall."
            : "Moss: This takes a while. They come in through both doors!",
        },
        {
          text: "Take the five bags",
          grab: bank.bags,
          r: 1.7,
          quiet: "bank",
          worth: 1000,
          say: "Vega: Look at that. All of it!",
        },
        {
          text: "Get out of the bank",
          go: quiet ? bank.back : bank.front,
          r: 4,
          quiet: "bank",
        },
        ...home(
          quiet ? 2 : 4,
          plan,
          quiet
            ? { x: 30, z: -193.6, yaw: Math.PI / 2 }
            : { x: 62, z: -106.4, yaw: -Math.PI / 2 },
        ),
      ];
    },
  },
  {
    name: "Golden Comet",
    line: "A casino on the beach road. The count room holds a weekend.",
    loot: 8000,
    prep: [
      {
        name: "House Rules",
        from: "Ruby",
        brief:
          "The pit boss drives home at noon. Get the key card in that car.",
        at: table,
        pay: 300,
        steps: [
          {
            text: "Stop the pit boss’s car",
            wreck: "boss",
            cars: [{ tag: "boss", model: 0, x: -397.7, z: 260, flees: true }],
            say: "Ruby: A blue Solstice near the beach. Stop it, gently.",
            scene: {
              cast: [
                { who: "Ruby", x: -110.8, z: 114.7, yaw: 0 },
                { who: "Moss", x: -112.4, z: 114.7, yaw: 0 },
              ],
              shots: [
                talk(
                  "Ruby",
                  "The Golden Comet. I danced there for a year. They still owe me two months.",
                  [-113.7, 1.75, 112.1],
                  [-110.9, 1.5, 114.7],
                ),
                talk(
                  "Moss",
                  "How much is in the count room?",
                  [-114.6, 1.9, 110.4],
                  [-111.5, 1.3, 112.5],
                ),
                talk(
                  "Ruby",
                  "On a Sunday night? Enough to stop counting.",
                  [-113.3, 1.7, 112.5],
                  [-110.9, 1.5, 114.7],
                ),
              ],
            },
          },
          { text: "Lose the police", lose: true, stars: 2 },
        ],
      },
      {
        name: "Wet Exit",
        from: "Vega",
        brief: "Put a speedboat behind the casino, in case the road is full.",
        at: table,
        pay: 300,
        steps: [
          {
            text: "Take the speedboat at the quay",
            take: "exit",
            cars: [
              {
                tag: "exit",
                kind: "boat",
                craft: "speeder",
                x: -702.4,
                z: -330,
                yaw: 0,
              },
            ],
          },
          {
            text: "Leave the boat at the quay behind the casino",
            bring: { x: -643.4, z: 352 },
            car: "exit",
            r: 9,
          },
        ],
      },
    ],
    steps: (plan) => {
      const { quiet } = plan,
        people = guards("comet", casino.posts, plan);
      return [
        arrive("Drive to the Golden Comet", { x: -550, z: 309 }),
        {
          text: quiet
            ? "Enter by the staff door in the south"
            : "Enter through the front of the casino",
          go: quiet ? { x: -534.8, z: 371.5 } : { x: -550, z: 326 },
          r: 2.6,
          quiet: "comet",
          people,
          scene: {
            shots: [
              talk(
                "Ruby",
                quiet
                  ? "Staff come in from the south. Nobody looks at staff."
                  : "Front door, chandelier, screaming. The classic.",
                quiet ? [-520, 7, 392] : [-536, 5, 300],
                quiet ? [-535, 1.5, 374] : [-550, 4, 322],
                quiet ? [-527, 3.6, 384] : [-545, 3.4, 306],
              ),
              talk(
                "Ruby",
                "The count room lies behind the red wall. Five boxes.",
                [-558, 3.8, 353],
                [-568, 0.8, 366],
                [-559.5, 3.2, 356],
              ),
            ],
          },
        },
        quiet
          ? {
              text: "Open the lock of the count room",
              hold: secs(12, plan),
              near: casino.lock,
              r: 2.2,
              quiet: "comet",
              door: "count",
              say: "Ruby: Use the key card. The light turns green when it is done.",
            }
          : {
              text: "Knock out the guards",
              fight: "comet",
              stars: 2,
              door: "staff",
              say: "Ruby: The staff door opens once they are all asleep.",
            },
        quiet
          ? {
              text: "Wait for the second lock",
              hold: secs(8, plan),
              near: { x: -567, z: 361 },
              r: 7,
              quiet: "comet",
            }
          : {
              text: "Blow the door of the count room",
              blow: casino.lock,
              r: 6,
              door: "count",
              stars: 3,
              say: "Vega: A sticky bomb or a grenade. Then stand back!",
            },
        {
          text: "Take the five boxes",
          grab: casino.bags,
          r: 1.7,
          quiet: "comet",
          worth: 1600,
        },
        {
          text: "Get out of the casino",
          go: quiet ? casino.back : { x: -550, z: 312 },
          r: 5,
          quiet: "comet",
        },
        ...home(
          quiet ? 2 : 4,
          plan,
          quiet
            ? { x: -530, z: 393.6, yaw: Math.PI / 2 }
            : { x: -540, z: 306.4, yaw: -Math.PI / 2 },
        ),
      ];
    },
  },
  {
    name: "Nine Docks",
    line: "Gold on a freighter. The way out goes straight up.",
    loot: 16000,
    prep: [
      {
        name: "Paper Trail",
        from: "Moss",
        brief: "The harbour office knows what is on that ship. So will we.",
        at: table,
        pay: 400,
        steps: [
          {
            text: "Copy the three lists at the docks",
            grab: [
              { x: -628, z: -300 },
              { x: -648, z: -240 },
              { x: -628, z: -156 },
            ],
            people: [
              { tag: "clerk", role: "crew", x: -632, z: -296 },
              { tag: "clerk", role: "crew", x: -652, z: -236 },
              { tag: "clerk", role: "crew", x: -644, z: -246 },
              { tag: "clerk", role: "crew", x: -624, z: -160 },
            ],
            scene: {
              cast: [
                { who: "Vega", x: -110.8, z: 114.7, yaw: 0 },
                { who: "Moss", x: -112.4, z: 114.7, yaw: 0 },
              ],
              shots: [
                talk(
                  "Moss",
                  "The company is packing. Everything goes on that freighter.",
                  [-113.7, 1.75, 112.1],
                  [-111.6, 1.4, 114.7],
                  [-113.3, 1.7, 112.5],
                ),
                talk(
                  "Vega",
                  "Then we unpack it. How heavy can gold be?",
                  [-114.6, 1.9, 110.4],
                  [-111.5, 1.3, 112.5],
                ),
                talk(
                  "Moss",
                  "Heavy enough that we need something with two rotors.",
                  [-116.4, 1.8, 109.6],
                  [-112.4, 1.4, 112.8],
                ),
              ],
            },
          },
          { text: "Bring the lists to Moss", go: table, r: 5 },
        ],
      },
      {
        name: "Borrowed Mule",
        from: "Vega",
        brief:
          "A transport helicopter stands on Gull Island. Fly it to the docks.",
        at: table,
        pay: 500,
        steps: [
          {
            text: "Take the transport helicopter on Gull Island",
            take: "mule",
            cars: [
              {
                tag: "mule",
                kind: "heli",
                craft: "cargo",
                x: -1416,
                z: -62,
                yaw: Math.PI / 2,
              },
            ],
            say: "Vega: Take a boat from the quay or the pier. It is out west.",
          },
          {
            text: "Land it on the empty lot at the docks",
            bring: { x: -540, z: -276 },
            car: "mule",
            r: 14,
            stars: 2,
          },
        ],
      },
    ],
    steps: (plan) => {
      const { quiet } = plan,
        { x, z, deck } = ship,
        people = guards(
          "ship",
          [
            [{ x: x + 2, z: z + 14 }],
            [
              { x: x - 9, z: z - 34 },
              { x: x - 9, z: z + 36 },
            ],
            [
              { x: x + 1, z: z - 20 },
              { x: x + 1, z: z - 50 },
            ],
            [{ x: x - 1, z: z - 4 }],
            [
              { x: x + 8.6, z: z + 18 },
              { x: x + 8.6, z: z + 38 },
            ],
          ],
          plan,
          deck,
        );
      // A loud visit meets the second watch as well.
      if (!quiet)
        for (const dz of [33, -7, -37])
          people.push({
            tag: "ship",
            role: "crew",
            x: x + 1,
            z: z + dz,
            y: deck,
            elite: true,
          });
      return [
        arrive("Drive to Nine Docks", { x: -668, z: -250 }),
        {
          text: quiet
            ? "Go aboard without being seen"
            : "Storm the freighter over the gangway",
          go: { x: x + 7.6, z: z + 0.2 },
          r: 3.4,
          deck,
          quiet: "ship",
          people,
          cars: [
            {
              tag: "gold",
              model: 1,
              van: true,
              x: x - 0.5,
              z: z + 5,
              y: deck,
              yaw: 0,
            },
            {
              tag: "mule",
              kind: "heli",
              craft: "cargo",
              x: -540,
              z: -276,
              yaw: Math.PI / 2,
            },
          ],
          scene: {
            shots: [
              talk(
                "Moss",
                "The gold sits in an armoured van on deck. We lift the whole van.",
                [-690, 24, -196],
                [-722, 2, -246],
                [-702, 14, -224],
              ),
              talk(
                "Vega",
                quiet
                  ? "Put the guards to sleep first. One by one, from behind."
                  : "Clear the deck, then fetch the Mule from the empty lot.",
                [-700, 7, -262],
                [-722, 3, -244],
              ),
            ],
          },
        },
        quiet
          ? {
              text: "Knock out the guards, quietly",
              fight: "ship",
              quiet: "ship",
              say: "Moss: E behind their backs. No shots.",
            }
          : {
              text: "Knock out the guards",
              fight: "ship",
              stars: 2,
              say: "Vega: The van must not burn. Watch where you shoot.",
            },
        {
          text: "Get into the Mule on the empty lot",
          take: "mule",
          stars: quiet ? 0 : 3,
          limit: 240,
        },
        {
          text: "Hover above the van and hook it with G",
          hook: "gold",
          car: "mule",
          say: "Vega: Straight above it. Slowly, slowly!",
        },
        {
          text: "Fly the van to Gull Island and set it down on the apron",
          drop: { tag: "gold", at: { x: strip.x + 36, z: -80 }, r: 45 },
          stars: Math.max(1, (quiet ? 3 : 4) - (plan.crew.includes(0) ? 1 : 0)),
          say: plan.crew.includes(0)
            ? "Tomas: I lead some of them the wrong way. Go west!"
            : "Moss: Every siren in town. Go west, low over the water!",
        },
        {
          text: "Lose the police",
          lose: true,
        },
      ];
    },
  },
];
// Two preparations and the heist itself, three times.
export const count = heists.length * 3;
export const stageOf = (n: number) => ({
  heist: Math.min(heists.length - 1, Math.floor(n / 3)),
  part: n % 3,
});
export const share = (loot: number, crew: number[]) =>
  Math.round(loot * (1 - crew.reduce((n, i) => n + helpers[i].cut, 0)));
