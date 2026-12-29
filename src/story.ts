// The second half of the story: three chapters about Kestrel, who used to
// drive with Vega and now drives for the other side. Choices are remembered
// and change what happens later.
import type { Caper, Step } from "./capers";
import { lot, roadPath, workshop, type Spot } from "./crosstown";
import { counters } from "./rooms";
import type { Actor, Scene, Shot } from "./scenes";

export type Paths = Record<string, number>;
// What a choice becomes when nobody was asked.
export const chose = (paths: Paths, id: string) => paths[id] ?? 0;
export const goes = (s: Step, paths: Paths) =>
  !s.when || chose(paths, s.when[0]) === s.when[1];
export const cast = ["Vega", "Moss", "Ruby", "Kestrel", "Ines", "Vane"];
// Two people talk where they stand, seen over a shoulder.
const chat = (at: Spot, a: string, b: string, lines: string[]): Scene => {
  const actors: Actor[] = [
    { who: a, x: at.x - 0.9, z: at.z, yaw: -Math.PI / 2 },
    { who: b, x: at.x + 0.9, z: at.z, yaw: Math.PI / 2 },
  ];
  return {
    cast: actors,
    shots: lines.map((text, i): Shot => {
      const s = i % 2 ? 1 : -1;
      return {
        who: i % 2 ? b : a,
        text,
        from: [at.x - s * 1.9, 1.85, at.z + 2.1],
        to: [at.x - s * 1.6, 1.75, at.z + 1.9],
        look: [at.x + s * 0.9, 1.45, at.z],
      };
    }),
  };
};
const g = (x: number, z: number): Spot => ({ x: x * 100, z: z * 100 });
const kerb = { x: -702.4, z: -130 };
export const tale: Caper[] = [
  // --- one: Smoke ---
  {
    name: "Smoke Signal",
    from: "Vega",
    brief:
      "Somebody set fire to my workshop. The fire engine stands right here.",
    at: { x: -188.5, z: 11.5 },
    pay: 1500,
    steps: [
      {
        text: "Take the fire engine",
        take: "engine",
        cars: [{ tag: "engine", livery: "fire", x: -195.4, z: 40, yaw: 0 }],
        scene: chat({ x: -186, z: 14 }, "Vega", "Moss", [
          "Eight years in that workshop. Now it burns.",
          "Workshops do not burn on their own. Go. I will find out who it was.",
        ]),
      },
      {
        text: "Put out the fires at the workshop",
        douse: [
          { x: -141, z: 91 },
          { x: -136, z: 91.5 },
          { x: -130, z: 91.5 },
          { x: -125, z: 91 },
        ],
        limit: 110,
        say: "Vega: Hold Fire for the water, and look at the flames!",
      },
      {
        text: "Stop the car that watches from the corner",
        save: true,
        wreck: "match",
        cars: [
          {
            tag: "match",
            model: 1,
            x: 4.6,
            z: 140,
            yaw: Math.PI,
            flees: true,
            waits: true,
          },
        ],
        say: "Moss: A grey SUV two streets east. It has been there the whole time. Take something fast.",
      },
      {
        text: "Tell Vega who it was",
        go: { x: -188.5, z: 11.5 },
        r: 6,
        say: "Driver: It was a job! Kestrel paid me. Kestrel!",
      },
    ],
  },
  {
    name: "Paper Trail",
    from: "Moss",
    brief: "A clerk pays Kestrel’s people. Follow the car and take a picture.",
    at: { x: 88.5, z: -11.5 },
    pay: 1800,
    steps: [
      {
        text: "Drive a car to the library corner",
        bring: { x: 104.6, z: -80 },
        r: 16,
        cars: [
          {
            tag: "clerk",
            model: 1,
            x: 95.4,
            z: -140,
            waits: true,
            pace: 13,
            way: [
              g(1, -2),
              g(-1, -2),
              g(-1, -3),
              g(-3, -3),
              g(-3, -1),
              g(-5, -1),
            ],
          },
        ],
        scene: chat({ x: 86, z: -14 }, "Moss", "Vega", [
          "Kestrel. That is a name I have not heard for a while.",
          "We drove together for six years. Then somebody offered Kestrel more.",
          "The same somebody who runs the base. Let us see who carries the money.",
        ]),
      },
      {
        text: "Follow the clerk, not too close",
        trail: "clerk",
        say: "Moss: Stay back. Somebody who looks in the mirror should see an empty street.",
      },
      {
        text: "Aim at the people by the shed to take a picture",
        save: true,
        snap: { x: -537.8, z: -111 },
        r: 48,
        people: [
          { tag: "deal", role: "crew", x: -539, z: -111 },
          { tag: "deal", role: "crew", x: -536.6, z: -111 },
        ],
        quiet: "deal",
        say: "Moss: From across the street is close enough. Hold the picture steady.",
      },
      {
        text: "Get away from the docks",
        go: { x: -411.5, z: -88.5 },
        r: 12,
        say: "Moss: That tall one is Vane, head of security. And the other one is Kestrel.",
      },
    ],
  },
  {
    name: "Loose Containers",
    from: "Ruby",
    brief: "Vane keeps a case between the containers. Take it without noise.",
    at: { x: -488.5, z: -88.5 },
    pay: 2000,
    steps: [
      {
        text: "Take the case by the quay without being seen",
        grab: [{ x: -686, z: -150 }],
        quiet: "quay",
        people: [
          {
            tag: "quay",
            role: "crew",
            x: -648,
            z: -205,
            to: { x: -648, z: -165 },
          },
          { tag: "quay", role: "crew", x: -684, z: -172 },
          {
            tag: "quay",
            role: "crew",
            x: -675,
            z: -110,
            to: { x: -675, z: -145 },
          },
        ],
        scene: chat({ x: -486, z: -86 }, "Ruby", "Moss", [
          "Three guards, and they walk in circles. People who walk in circles look at their feet.",
          "Crouch, wait, go. If one of them shouts, run.",
        ]),
      },
      {
        text: "Leave the docks",
        go: { x: -600, z: -200 },
        r: 14,
        quiet: "quay",
      },
      {
        text: "Bring the case to Ruby",
        go: { x: -488.5, z: -88.5 },
        r: 5,
        say: "Ruby: You have it? Then come back, and act bored.",
      },
    ],
  },
  {
    name: "Two Lights",
    from: "Vega",
    brief: "Kestrel wants the case back. We race for it, like we used to.",
    at: { x: -288.5, z: 88.5 },
    pay: 2600,
    steps: [
      {
        text: "Bring a fast car to the line",
        bring: { x: -300, z: 120 },
        r: 12,
        cars: [
          {
            tag: "kestrel",
            model: 6,
            paint: 0x1f2f3a,
            x: -304.6,
            z: 108,
            waits: true,
            pace: 23,
            way: [
              g(-3, -1),
              g(-1, -1),
              g(-1, -3),
              g(1, -3),
              g(1, 0),
              g(3, 0),
              g(3, 2),
            ],
          },
        ],
        scene: chat({ x: -286, z: 91 }, "Vega", "Kestrel", [
          "You burnt my workshop.",
          "I burnt a building. You can have it back for the case. First one at the south-east lights.",
        ]),
      },
      ...[
        g(-3, -1),
        g(-1, -1),
        g(-1, -3),
        g(1, -3),
        g(1, 0),
        g(3, 0),
        g(3, 2),
      ].map((go, i, all): Step => ({
        text:
          i === all.length - 1
            ? "Last lights: be there before Kestrel"
            : "Lights " + (i + 1) + " of " + all.length,
        go,
        r: 16,
        beat: "kestrel",
        say: i ? undefined : "Kestrel: Same rules as always. There are none.",
      })),
      {
        text: "Kestrel’s engine is dead, and sirens come closer",
        choose: {
          id: "kestrel",
          ask: "Kestrel stands in the road. What do you do?",
          options: [
            {
              name: "Give Kestrel a lift",
              line: "Nobody who drives like that belongs in a cell.",
            },
            {
              name: "Drive away",
              line: "A workshop is a workshop.",
            },
          ],
        },
        scene: chat({ x: 288.5, z: 188.5 }, "Kestrel", "Vega", [
          "That is it, then. The Zephyr is finished, and so am I.",
          "It is your call. I am too angry to say something clever.",
        ]),
      },
      {
        when: ["kestrel", 0],
        text: "Pick up Kestrel",
        pick: { tag: "lift", x: 288.5, z: 188.5 },
        stars: 2,
        say: "Kestrel: Really? Then drive. Drive!",
      },
      {
        text: "Lose the police",
        lose: true,
        stars: 2,
      },
      {
        when: ["kestrel", 0],
        text: "Drop Kestrel at the hospital",
        bring: { x: 194, z: -180 },
        r: 14,
        alight: true,
        say: "Kestrel: Vane does not forgive. I owe you one, and I pay.",
      },
      {
        when: ["kestrel", 1],
        text: "Tell Vega it is over",
        go: { x: -288.5, z: 88.5 },
        r: 6,
        say: "Vega: They have Kestrel. I thought I would feel better.",
      },
    ],
  },
  // --- two: The Auction ---
  {
    name: "Guest List",
    from: "Ruby",
    brief:
      "Vane sells the plans of the prototype tonight. We need two invitations.",
    at: { x: 11.5, z: -388.5 },
    pay: 2200,
    steps: [
      {
        text: "Get something elegant at Second Skin",
        go: counters.threads,
        r: 3,
        scene: chat({ x: 14, z: -386 }, "Ruby", "Moss", [
          "An auction at sea. Champagne, a string quartet, stolen plans.",
          "Two invitations lie behind the terraces on the hill, for guests who did not come.",
        ]),
      },
      {
        text: "Take two invitations behind the terraces, unseen",
        grab: [
          { x: 137, z: -584 },
          { x: 168, z: -584 },
        ],
        quiet: "hill",
        people: [
          {
            tag: "hill",
            role: "crew",
            x: 128,
            z: -586,
            to: { x: 152, z: -586 },
          },
          { tag: "hill", role: "crew", x: 180, z: -585 },
        ],
        say: "Ruby: Good evening to nobody. They must not see you.",
      },
      {
        text: "Bring them to Ruby",
        go: { x: 11.5, z: -388.5 },
        r: 5,
      },
    ],
  },
  {
    name: "High Water",
    from: "Vega",
    brief: "The auction ship drops three floats. Fish them out before they do.",
    at: { x: -488.5, z: -288.5 },
    pay: 2600,
    steps: [
      {
        text: "Take the speedboat at the quay",
        take: "tide",
        cars: [
          { tag: "tide", kind: "boat", craft: "speeder", ...kerb, yaw: 0 },
        ],
        scene: chat({ x: -486, z: -286 }, "Vega", "Ruby", [
          "They do not carry the plans on board. They tow them, in floats.",
          "Then we do not even need the dress? I like the dress.",
        ]),
      },
      ...[
        { x: -860, z: -60 },
        { x: -1010, z: 90 },
        { x: -880, z: 230 },
      ].map((bring, i): Step => ({
        text: "Stop beside float " + (i + 1) + " of 3",
        bring,
        r: 13,
        car: "tide",
        stars: i === 2 ? 2 : undefined,
        say:
          i === 1
            ? "Vega: One more after this. They have seen you."
            : undefined,
      })),
      {
        text: "Lose the police",
        lose: true,
      },
      {
        text: "Bring the floats to the quay",
        bring: kerb,
        r: 16,
        car: "tide",
      },
    ],
  },
  {
    name: "Cold Room",
    from: "Moss",
    brief: "The floats need a key. It is computed in a shed at the docks.",
    at: { x: -511.5, z: -288.5 },
    pay: 3000,
    steps: [
      {
        text: "Go to the lane behind the sheds",
        go: { x: -540, z: -200 },
        r: 12,
        people: [
          { tag: "cold", role: "crew", x: -548, z: -194 },
          { tag: "cold", role: "crew", x: -532, z: -194 },
          { tag: "cold", role: "crew", x: -540, z: -186 },
        ],
      },
      { text: "Knock out the watch", fight: "cold" },
      {
        text: "Stay at the shed until Moss has the key",
        save: true,
        hold: 40,
        near: { x: -553, z: -183 },
        r: 9,
        wave: {
          tag: "cold",
          at: [
            { x: -505, z: -200 },
            { x: -598, z: -200 },
            { x: -505, z: -110 },
          ],
          every: 8,
          most: 4,
        },
        say: "Moss: Forty seconds. Do not let anybody pull a plug!",
      },
      {
        text: "Lose the police",
        lose: true,
        stars: 2,
        say: "Moss: Got it! And they got us. Go!",
      },
    ],
  },
  {
    name: "The Ledger",
    from: "Ruby",
    brief: "Who paid, how much, and for what. Somebody drives it out of town.",
    at: { x: -388.5, z: 211.5 },
    pay: 3200,
    steps: [
      {
        text: "Stop the car with the ledger",
        wreck: "book",
        cars: [
          {
            tag: "book",
            model: 5,
            x: -395.4,
            z: 260,
            yaw: Math.PI,
            flees: true,
            waits: true,
          },
        ],
        scene: chat({ x: -386, z: 214 }, "Ruby", "Vega", [
          "Every name is in that book. The police chief is on page one.",
          "Then it is worth more than all the cars I ever took.",
        ]),
      },
      {
        text: "What happens to the ledger?",
        save: true,
        choose: {
          id: "ledger",
          ask: "Every name is in this book. Who gets it?",
          options: [
            {
              name: "Give it to Ines, who writes",
              line: "Tomorrow the whole city reads it.",
            },
            {
              name: "Sell it back to Vane",
              line: "Vane pays well, and will know your face.",
              pay: 3000,
            },
          ],
        },
      },
      {
        when: ["ledger", 0],
        text: "Meet Ines at the noodle bar",
        go: counters.noodles,
        r: 3.4,
        say: "Ines: I have waited nine years for a book like that. Come quickly.",
      },
      {
        when: ["ledger", 1],
        text: "Leave it at the corner by the bank",
        go: { x: 88.5, z: -111.5 },
        r: 4,
        say: "Vane: How sensible. Put it down and walk away.",
      },
      {
        when: ["ledger", 1],
        text: "Lose the police",
        lose: true,
        stars: 3,
        say: "Moss: Vane called them the moment you put it down. Of course.",
      },
    ],
  },
  // --- three: Low Tide ---
  {
    name: "House Call",
    from: "Moss",
    brief: "Vane knows where we live. They are on the way.",
    at: { x: -111.5, z: -11.5 },
    pay: 3400,
    steps: [
      {
        text: "Get to the safe house",
        go: { x: -88.5, z: 111.5 },
        r: 7,
        limit: 60,
      },
      ...[0, 1].map((kind): Step => ({
        when: ["kestrel", kind],
        text: "Hold the safe house",
        hold: kind ? 60 : 45,
        near: { x: -88.5, z: 111.5 },
        r: 22,
        own: true,
        wave: {
          tag: "vane",
          at: [
            { x: -88.5, z: 160 },
            { x: -40, z: 111.5 },
            { x: -60, z: 88.5 },
          ],
          every: kind ? 5.5 : 7.5,
          most: kind ? 10 : 5,
        },
        say: kind
          ? "Moss: So many of them! Stay near the door."
          : "Kestrel: I am outside with the engine running. Half of them follow me!",
      })),
      { text: "Knock out the last of them", fight: "vane", own: true },
    ],
  },
  {
    name: "Dead Air",
    from: "Moss",
    brief: "Two vans at the docks listen to every phone in town. Break them.",
    at: { x: 188.5, z: -11.5 },
    pay: 3600,
    steps: [
      {
        text: "Destroy the first van",
        wreck: "ear1",
        cars: [
          { tag: "ear1", van: true, model: 1, x: -660, z: -200, yaw: 1.2 },
        ],
        people: [
          { tag: "ears", role: "crew", x: -652, z: -205, elite: true },
          { tag: "ears", role: "crew", x: -665, z: -196 },
        ],
        say: "Moss: Sticky bombs, rockets, a truck. I am not picky.",
      },
      {
        text: "Destroy the second van",
        save: true,
        wreck: "ear2",
        cars: [
          { tag: "ear2", van: true, model: 1, x: -520, z: -196, yaw: 0.4 },
        ],
        people: [
          { tag: "ears", role: "crew", x: -512, z: -203, elite: true },
          { tag: "ears", role: "crew", x: -527, z: -192 },
        ],
        stars: 2,
      },
      {
        when: ["ledger", 0],
        text: "Lose the police",
        lose: true,
        say: "Ines: It is printed! Half the police stay at home today.",
      },
      {
        when: ["ledger", 1],
        text: "Lose the police",
        lose: true,
        stars: 4,
        say: "Moss: Vane pays them all now. With our ledger. Run!",
      },
    ],
  },
  {
    name: "Slow Freight",
    from: "Vega",
    brief:
      "The proof stands on Gull Island, in a van, and I have a helicopter.",
    at: { x: -411.5, z: 111.5 },
    pay: 4000,
    steps: [
      {
        text: "Get into the Mule on the empty lot",
        take: "mule",
        cars: [
          {
            tag: "mule",
            kind: "heli",
            craft: "cargo",
            ...lot,
            yaw: Math.PI / 2,
          },
          { tag: "proof", van: true, model: 1, x: -1414, z: -80 },
        ],
        scene: chat({ x: -409, z: 114 }, "Vega", "Ruby", [
          "One van with everything in it: plans, names, the fire at my workshop.",
          "And you want to steal it by air. I missed this.",
        ]),
      },
      {
        text: "Hover above the van on Gull Island and hook it with G",
        hook: "proof",
        car: "mule",
      },
      {
        text: "Fly it to the docks and set it down on the empty lot",
        drop: { tag: "proof", at: lot, r: 26 },
        stars: 2,
        say: "Vega: Gently. That van is the only one we have.",
      },
      { text: "Lose the police", lose: true },
    ],
  },
  {
    name: "Low Tide",
    from: "Vega",
    brief: "Vane leaves the city tonight. This is the last one.",
    at: { x: -388.5, z: -11.5 },
    pay: 8000,
    steps: [
      {
        text: "Go to the quay at Nine Docks",
        go: { x: -648, z: -150 },
        r: 24,
        people: [
          { tag: "last", role: "crew", x: -642, z: -145, elite: true },
          { tag: "last", role: "crew", x: -655, z: -160, elite: true },
          { tag: "last", role: "crew", x: -684, z: -145 },
          { tag: "last", role: "crew", x: -676, z: -160, elite: true },
          { tag: "last", role: "crew", x: -684, z: -172 },
        ],
        scene: chat({ x: -386, z: -9 }, "Vega", "Moss", [
          "The water is low, so the boat waits at the far end. Vane has to walk past us.",
          "Past you. I am in the van. With the heating on.",
        ]),
      },
      { text: "Knock out Vane’s guards", fight: "last" },
      {
        text: "Stop Vane’s car",
        save: true,
        wreck: "vane",
        cars: [
          {
            tag: "vane",
            model: 0,
            paint: 0x111317,
            x: -495.4,
            z: -140,
            yaw: Math.PI,
            flees: true,
            waits: true,
          },
        ],
        say: "Moss: Vane is not at the boat. Black Solstice, on the street behind you!",
      },
      {
        text: "Vane has nowhere to go",
        choose: {
          id: "vane",
          ask: "Vane has nowhere to go. How does it end?",
          options: [
            {
              name: "Hand Vane over",
              line: "With the van, that is enough for a very long trial.",
            },
            {
              name: "Take the money, let Vane go",
              line: "All of it, for a promise never to come back.",
              pay: 5000,
            },
          ],
        },
        scene: chat({ x: -488.5, z: -88.5 }, "Vane", "Ruby", [
          "Everybody has a price. Tell me yours, and I am gone by the morning.",
          "They always say that. Your call.",
        ]),
      },
      ...[0, 1].map((kind): Step => ({
        when: ["vane", kind],
        text: "Drive to the workshop",
        go: workshop,
        r: 9,
        say: kind
          ? "Vane: A pleasure. You will not hear from me again."
          : "Ines: I am at the station. Smile, you are on the front page. From behind.",
      })),
      ...[0, 1].map((kind): Step => ({
        when: ["kestrel", kind],
        text: "Take a moment",
        hold: 1,
        scene: chat(
          { x: -133, z: 92 },
          "Vega",
          kind ? "Moss" : "Kestrel",
          kind
            ? [
                "New roof, new lift. It even smells of oil again.",
                "And Kestrel?",
                "Sent a postcard from prison. It says: nice racing.",
              ]
            : [
                "You painted my workshop. Without asking.",
                "I burnt it. It seemed fair. Is the second lift free?",
                "It is now. Bring your own tools.",
              ],
        ),
      })),
    ],
  },
];
// How it all ends, in one line.
export const ending = (paths: Paths) =>
  (chose(paths, "kestrel")
    ? "Kestrel writes postcards."
    : "Kestrel works at Vega’s now.") +
  " " +
  (chose(paths, "vane")
    ? "Vane is gone, and the money is here."
    : chose(paths, "ledger")
      ? "Vane is in court, and so is half your ledger money."
      : "Vane is in court, and Ines has a prize on her wall.");
export const chapters = [
  { name: "Old Friends", line: "How Vega, Moss and Ruby found you." },
  { name: "The Prototype", line: "In and out of the military base." },
  { name: "Smoke", line: "Somebody from before is back." },
  { name: "The Auction", line: "What the plans are worth, and to whom." },
  { name: "Low Tide", line: "The way out leads past you." },
];
// --- medals ---
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z),
  long = (a: Spot, b: Spot) => {
    if (Math.min(a.x, b.x) < -620) return far(a, b);
    const path = roadPath(a, b);
    let l = 0;
    for (let i = 1; i < path.length; i++) l += far(path[i - 1], path[i]);
    return Math.max(l, far(a, b));
  };
export const medals = ["", "Bronze", "Silver", "Gold"] as const;
// Seconds for gold: the way at town speed, and time for whatever waits there.
export function par(c: Caper, paths: Paths = {}) {
  let at = c.at,
    t = 0;
  const cars = c.steps.flatMap((s) => s.cars ?? []),
    to = (q: Spot | undefined, more = 0) => {
      if (q) {
        t += long(at, q) / 14 + 4;
        at = q;
      }
      t += more;
    };
  for (const s of c.steps) {
    if (!goes(s, paths)) continue;
    if (s.trail) {
      const car = cars.find((q) => q.tag === s.trail)!;
      for (const q of car.way!) to(q);
      continue;
    }
    const thing = cars.find(
      (q) => q.tag === (s.take ?? s.wreck ?? s.hook) && s.take !== "tank",
    );
    to(thing, s.wreck ? 40 : 0);
    if (s.take && !thing) to({ x: 450, z: 450 }, 25);
    for (const q of s.grab ?? []) to(q, s.quiet ? 18 : 2);
    to(s.go ?? s.bring ?? s.near ?? s.pick ?? s.drop?.at ?? s.snap);
    to(s.douse?.[0], (s.douse?.length ?? 0) * 3);
    t += s.hold ?? 0;
    if (s.fight)
      t +=
        9 *
        Math.max(
          3,
          c.steps
            .flatMap((q) => q.people ?? [])
            .filter((q) => q.tag === s.fight).length,
        );
    if (s.lose) t += 45;
  }
  return Math.round(t / 5) * 5;
}
export const grade = (t: number, gold: number) =>
  t <= gold ? 3 : t <= gold * 1.6 ? 2 : 1;
