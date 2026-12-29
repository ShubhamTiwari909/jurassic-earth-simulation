import type { Craft } from "./craft";
import type { Door } from "./plots";
import type { Scene } from "./scenes";
import type { Livery } from "./calls";
import { armoury, helipad, powerBoxes, workshop, type Spot } from "./crosstown";
import { tale } from "./story";

export { workshop };

// The story of three friends who take a stolen prototype back from the
// company that runs the base. Every job is a list of steps.
export type Wheels = {
  tag: string;
  kind?: "jeep" | "tank" | "heli" | "boat";
  craft?: Craft;
  van?: boolean;
  y?: number;
  model?: number;
  x: number;
  z: number;
  yaw?: number;
  // Drives away from the player, but only once the player is close by.
  flees?: boolean;
  waits?: boolean;
  // Drives along these crossings by itself, at this speed.
  way?: Spot[];
  pace?: number;
  paint?: number;
  livery?: Livery;
};
export type Cast = {
  tag: string;
  x: number;
  z: number;
  role: "crew" | "army" | "civil";
  // Further points of a patrol, the height of a deck, and a better vest.
  to?: Spot;
  y?: number;
  elite?: boolean;
};
export type Step = {
  text: string;
  // Whoever fails later starts again from here.
  save?: boolean;
  // Exactly one of these ends the step.
  go?: Spot;
  take?: string;
  bring?: Spot;
  grab?: Spot[];
  fight?: string;
  wreck?: string;
  lose?: boolean;
  hold?: number;
  // How close counts, in metres.
  r?: number;
  // The vehicle that has to come along.
  car?: string;
  // What happens as the step begins.
  cars?: Wheels[];
  people?: Cast[];
  stars?: number;
  // A friend calls some of them off: at most this many stars.
  jam?: number;
  say?: string;
  // Seconds for this step.
  limit?: number;
  // Also done as soon as the player is out of the base, whatever the way.
  out?: boolean;
  // Guards notice less while the power is off.
  dark?: boolean;
  // Holding only counts this close to a spot.
  near?: Spot;
  // Nobody with this tag may notice anything, or the plan changes.
  quiet?: string;
  // A door that opens once the step is done.
  door?: Door;
  // What every thing picked up is worth.
  worth?: number;
  // The car with this tag has to stand here, brought under a helicopter.
  // The height of the deck to stand on.
  deck?: number;
  // Only a landing up on the tower counts.
  high?: boolean;
  drop?: { tag: string; at: Spot; r: number };
  // Picked up by somebody with this tag close to it.
  hook?: string;
  // Blow something up here.
  blow?: Spot;
  // More people arrive while the step lasts: seconds between them.
  wave?: { tag: string; at: Spot[]; every: number; most: number };
  scene?: Scene;
  // Any car of this model will do.
  model?: number;
  // Somebody waits here for a car that stops beside them.
  pick?: Spot & { tag: string };
  // The passenger gets out once the step is done.
  alight?: boolean;
  // Fires to put out with the fire engine.
  douse?: Spot[];
  // Follow the car with this tag to where it is going, unnoticed.
  trail?: string;
  // Aim at this spot for a moment to take a picture.
  snap?: Spot;
  // The car with this tag must not reach the end of its way first.
  beat?: string;
  // The player decides. Later steps and jobs ask what it was.
  choose?: {
    id: string;
    ask: string;
    options: { name: string; line: string; pay?: number }[];
  };
  // Things to look at closely, one after the other.
  clues?: (Spot & { text: string })[];
  // Who was it? A wrong answer costs a part of the pay.
  accuse?: {
    ask: string;
    right: number;
    options: { name: string; line: string }[];
  };
  // Somebody with this tag runs away on foot and has to be caught.
  cuff?: string;
  // The driver of the stopped car runs on with this tag.
  bails?: string;
  // Stay close behind the car with this tag until it stops.
  pull?: string;
  // Only happens after this choice.
  when?: [id: string, option: number];
  // Trouble on the player’s own ground. Nobody calls the police.
  own?: boolean;
};
export type Caper = {
  name: string;
  from: string;
  brief: string;
  at: Spot;
  pay: number;
  steps: Step[];
};
// The first eight end with the prototype.
export const first = 8;
export const capers: Caper[] = [
  {
    name: "Fresh Paint",
    from: "Vega",
    brief: "A yellow wedge stands by the library. Bring it to me in one piece.",
    at: { x: -111.5, z: 88.5 },
    pay: 400,
    steps: [
      {
        text: "Take the yellow Zephyr",
        take: "wedge",
        cars: [{ tag: "wedge", model: 6, x: 95.4, z: -60, yaw: 0 }],
      },
      {
        text: "Drive the Zephyr to Vega’s workshop",
        bring: workshop,
        car: "wedge",
        r: 9,
        limit: 100,
        stars: 1,
        say: "Vega: The owner called it in. Keep moving!",
      },
    ],
  },
  {
    name: "Night Deposit",
    from: "Moss",
    brief: "Three data sticks lie around downtown. Get them before the rain.",
    at: { x: 188.5, z: 111.5 },
    pay: 600,
    steps: [
      {
        text: "Collect the three data sticks",
        grab: [
          { x: 88.5, z: -188.5 },
          { x: -88.5, z: -211.5 },
          { x: -188.5, z: 11.5 },
        ],
        limit: 170,
      },
      {
        text: "Take the sticks to Moss",
        go: { x: 188.5, z: 111.5 },
        r: 5,
        limit: 90,
      },
    ],
  },
  {
    name: "Loud Neighbours",
    from: "Ruby",
    brief: "The Rust Street crew took my flight case. Take it back.",
    at: { x: -88.5, z: -88.5 },
    pay: 900,
    steps: [
      {
        text: "Go to the crew’s corner",
        go: { x: -300, z: -200 },
        r: 42,
        people: [
          { tag: "rust", role: "crew", x: -311, z: -211 },
          { tag: "rust", role: "crew", x: -289, z: -211 },
          { tag: "rust", role: "crew", x: -311, z: -189 },
          { tag: "rust", role: "crew", x: -288, z: -188 },
          { tag: "rust", role: "crew", x: -312, z: -226 },
        ],
      },
      { text: "Knock out the Rust Street crew", fight: "rust" },
      {
        text: "Pick up the flight case",
        save: true,
        grab: [{ x: -311.5, z: -211.5 }],
      },
      {
        text: "Lose the police",
        lose: true,
        stars: 2,
        say: "Ruby: Somebody called the police. Get out of sight!",
      },
      { text: "Bring the case to Ruby", go: { x: -88.5, z: -88.5 }, r: 5 },
    ],
  },
  {
    name: "Tail Lights",
    from: "Moss",
    brief: "A courier carries the base plans. Stop that car.",
    at: { x: 111.5, z: -111.5 },
    pay: 1200,
    steps: [
      {
        text: "Stop the courier’s car",
        wreck: "courier",
        cars: [
          {
            tag: "courier",
            model: 5,
            x: 197.7,
            z: -160,
            flees: true,
            waits: true,
          },
        ],
        say: "Moss: Green muscle car. Get a fast car first, it leaves when it sees you.",
      },
      {
        text: "Lose the police",
        save: true,
        lose: true,
        stars: 2,
      },
    ],
  },
  {
    name: "Getaway",
    from: "Vega",
    brief:
      "Wait outside the station for a friend, then drive like I taught you.",
    at: { x: -188.5, z: -111.5 },
    pay: 1600,
    steps: [
      {
        text: "Get into the Solstice",
        take: "ride",
        cars: [{ tag: "ride", model: 0, x: -195.4, z: -130, yaw: Math.PI }],
      },
      {
        text: "Wait in the car",
        hold: 6,
        car: "ride",
        say: "Vega: Engine on. Any second now.",
      },
      {
        text: "Lose the police",
        lose: true,
        stars: 3,
        say: "Friend: Go, go, go!",
      },
      {
        text: "Drop your friend at the workshop",
        bring: workshop,
        r: 9,
      },
    ],
  },
  {
    name: "Lights Out",
    from: "Moss",
    brief:
      "Three power boxes feed the base radar. Slip in through the gap on the east side. A stolen army jeep also passes the gate.",
    at: { x: 288.5, z: 288.5 },
    pay: 2200,
    steps: [
      {
        text: "Switch off the three power boxes in the base",
        grab: powerBoxes.map((p) => ({ x: p.x, z: p.z + 1.6 })),
        r: 2.6,
        say: "Moss: Crouch behind their backs and nobody has to know.",
      },
      {
        text: "Leave the base by the gap, or drive out through the gate",
        go: { x: 600, z: 536 },
        r: 9,
        out: true,
        dark: true,
        say: "Moss: Lights out! They are blind for a moment. Get away from there!",
      },
      {
        text: "Lose the police",
        lose: true,
        jam: 1,
        say: "Moss: Their radar is dark and I jammed the radios. Lose the rest!",
      },
    ],
  },
  {
    name: "Heavy Metal",
    from: "Vega",
    brief: "The prototype’s engine sits in one of their tanks. Bring the tank.",
    at: { x: 188.5, z: 211.5 },
    pay: 3500,
    steps: [
      {
        text: "Take a tank from a hangar. They open to the south",
        take: "tank",
        say: "Vega: The armoury door is next to the yard, if you need more than words.",
      },
      {
        text: "Drive the tank to the workshop",
        bring: workshop,
        car: "tank",
        r: 11,
        stars: 5,
      },
    ],
  },
  {
    name: "Last Flight",
    from: "Ruby",
    brief:
      "The prototype itself stands on the helipad. Fly it to the roof of the tower and we are done.",
    at: { x: 288.5, z: 311.5 },
    pay: 6000,
    steps: [
      {
        text: "Pick up the start codes at the armoury",
        go: armoury,
        r: 4,
      },
      {
        text: "Take the helicopter",
        save: true,
        take: "heli",
        stars: 5,
        say: "Ruby: The pad is in the south-east corner. Run!",
      },
      {
        text: "Fly over the runway and out of the base",
        go: { x: helipad.x + 110, z: helipad.z },
        r: 40,
        car: "heli",
      },
      {
        text: "Land on the roof with the green light",
        high: true,
        bring: { x: 133, z: 133 },
        car: "heli",
        r: 13,
      },
    ],
  },
  ...tale,
];
