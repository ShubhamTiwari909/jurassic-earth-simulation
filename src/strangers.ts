// Ten odd people with small stories, a chain of treasure maps, sights for the
// camera, and five legends that nobody believes without a picture.
import type { Caper } from "./capers";
import type { Spot } from "./crosstown";
import type { Row } from "./phone";
import type { Scene } from "./scenes";

export type Stranger = {
  name: string;
  line: string;
  bye: string;
  at: Spot;
  stories: Caper[];
};
// One of them talks to the player, seen from two sides in turn.
export const tell = (at: Spot, who: string, lines: string[]): Scene => ({
  cast: [{ who, x: at.x, z: at.z, yaw: Math.PI }],
  shots: lines.map((text, i) => {
    const s = i % 2 ? 1 : -1;
    return {
      who,
      text,
      from: [at.x + s * 1.3, 1.6, at.z + 2.3],
      to: [at.x + s * 1, 1.6, at.z + 2.1],
      look: [at.x, 1.5, at.z],
    };
  }),
});
type Plan = Omit<Caper, "from" | "at"> & { talk: string[] };
const meet = (
  name: string,
  line: string,
  at: Spot,
  bye: string,
  plans: Plan[],
): Stranger => ({
  name,
  line,
  bye,
  at,
  stories: plans.map(({ talk, steps: [one, ...rest], ...c }) => ({
    ...c,
    from: name,
    at,
    steps: [{ ...one, scene: tell(at, name, talk) }, ...rest],
  })),
});
const g = (x: number, z: number): Spot => ({ x: x * 100, z: z * 100 });
// The corner of the pavement by a crossing.
const by = (x: number, z: number, e: 1 | -1 = 1, s: 1 | -1 = 1): Spot => ({
  x: x * 100 + e * 11.5,
  z: z * 100 + s * 11.5,
});
const quill = by(-2, 3, -1, -1),
  tilda = by(1, 2),
  oak = { x: -589, z: 30 },
  mirko = by(3, -1),
  dash = by(-1, -2, 1, -1),
  lumme = { x: -589, z: -88 },
  bice = by(0, 2, 1, 1),
  purcell = by(2, 0),
  juno = by(-4, 0, -1, 1),
  ambrose = by(1, 3, -1, 1);
const crew = "crew" as const;
export const strangers: Stranger[] = [
  meet(
    "Quill",
    "counts parrots",
    quill,
    "Two hundred and eleven. Two hundred and twelve. Hello again.",
    [
      {
        name: "Five Green Feathers",
        brief: "Parrots lose a feather when they are happy. I need five.",
        pay: 350,
        talk: [
          "I count the parrots of this city. All of them. Please do not wave.",
          "Five feathers lie on the pavements south of here. I cannot leave my post.",
        ],
        steps: [
          {
            text: "Find the five green feathers",
            grab: [
              by(-3, 3),
              by(-3, 4, 1, -1),
              by(-2, 4, -1, 1),
              by(-1, 4),
              by(-1, 3, -1, 1),
            ],
          },
          { text: "Bring them to Quill", go: quill, r: 4 },
        ],
      },
      {
        name: "The Bird Seller",
        brief: "Somebody sells my parrots from a car. I want to know where.",
        pay: 600,
        talk: [
          "Six are missing. And a grey car smells of sunflower seeds.",
          "Follow it. Not too close, please, the birds get nervous.",
        ],
        steps: [
          {
            text: "Drive a car to the next crossing",
            bring: { x: -204.6, z: 340 },
            r: 16,
            cars: [
              {
                tag: "birds",
                model: 1,
                x: -195.4,
                z: 280,
                waits: true,
                pace: 13,
                way: [g(-2, 2), g(-4, 2), g(-4, 1), g(-5, 1)],
              },
            ],
          },
          { text: "Follow the bird seller", trail: "birds" },
          {
            text: "Talk sense into the bird sellers",
            fight: "sellers",
            people: [
              { tag: "sellers", role: crew, ...by(-5, 1, 1, 1) },
              { tag: "sellers", role: crew, ...by(-5, 1, 1, -1) },
            ],
            say: "Quill: Open every cage! Six, seven … there were seven!",
          },
        ],
      },
    ],
  ),
  meet(
    "Tilda",
    "does magic, sometimes",
    tilda,
    "Pick a card. No, not that one.",
    [
      {
        name: "Where Is the Van",
        brief: "I made my van disappear. Now I need it back.",
        pay: 400,
        talk: [
          "The trick worked. That has never happened before.",
          "My van is gone, with eleven rabbits. It must be somewhere up north.",
        ],
        steps: [
          {
            text: "Find Tilda’s van",
            take: "rabbits",
            cars: [
              {
                tag: "rabbits",
                van: true,
                model: 1,
                x: 204.6,
                z: -240,
                yaw: 0,
              },
            ],
          },
          {
            text: "Bring it back before the rabbits get hungry",
            bring: { x: 104.6, z: 180 },
            r: 14,
            car: "rabbits",
            limit: 120,
            say: "Tilda: Drive as if the back was full of rabbits. It is.",
          },
        ],
      },
      {
        name: "The Copycat",
        brief: "Two people steal my tricks. I want a picture of their faces.",
        pay: 450,
        talk: [
          "Somebody does my card trick. Badly! It hurts the whole trade.",
          "They practise two streets north. Take a picture, then I send them a very rude letter.",
        ],
        steps: [
          {
            text: "Aim at the copycats from across the street to take a picture",
            snap: { x: 110.7, z: 11.5 },
            r: 40,
            quiet: "cats",
            people: [
              { tag: "cats", role: crew, x: 109.8, z: 11.5 },
              { tag: "cats", role: crew, x: 111.6, z: 11.5 },
            ],
          },
          { text: "Show Tilda the picture", go: tilda, r: 4 },
        ],
      },
    ],
  ),
  meet(
    "Oak",
    "waits for the great wave",
    oak,
    "Not today. Tomorrow, perhaps. Bring shoes.",
    [
      {
        name: "Three Bad Signs",
        brief:
          "Three signs mark where the water will stop. Are they still there?",
        pay: 400,
        talk: [
          "The sea will come. I have it in writing. I wrote it.",
          "Touch my three signs along the shore, quickly. The tide does not wait, and I do not either.",
        ],
        steps: [
          {
            text: "First sign, by the pier",
            go: { x: -640, z: 158 },
            r: 5,
            limit: 90,
          },
          {
            text: "Second sign, at the far end of the beach",
            go: { x: -640, z: 280 },
            r: 5,
            limit: 70,
          },
          {
            text: "Third sign, up on the street",
            go: by(-5, 3),
            r: 5,
            limit: 70,
            say: "Oak: Dry? All of them? Suspicious.",
          },
        ],
      },
      {
        name: "Beach Fires",
        brief: "Somebody lit fires to call the wave. Put them out!",
        pay: 550,
        talk: [
          "Fires on the beach! That is how you invite it!",
          "There is a fire engine on the coast road. I did not ask whose.",
        ],
        steps: [
          {
            text: "Take the fire engine",
            take: "oakfire",
            cars: [
              { tag: "oakfire", livery: "fire", x: -604.6, z: 60, yaw: 0 },
            ],
          },
          {
            text: "Put out the fires by the beach",
            limit: 120,
            douse: [
              { x: -619, z: 90 },
              { x: -619, z: 180 },
              { x: -619, z: 240 },
            ],
          },
        ],
      },
    ],
  ),
  meet(
    "Mirko",
    "won everything, once",
    mirko,
    "You brake too early. Everybody brakes too early.",
    [
      {
        name: "Five Lights",
        brief: "Five crossings, one minute. I did it in fifty. With a trailer.",
        pay: 450,
        talk: [
          "I had eleven cups. My sister has them now. Long story.",
          "Five crossings in a row, and the clock runs. Show me your hands. Good. Go!",
        ],
        steps: [
          {
            text: "Take a car to the first crossing",
            bring: { x: 304.6, z: -130 },
            r: 20,
          },
          ...[g(3, -2), g(2, -2), g(2, -3), g(1, -3), g(1, -1)].map(
            (go, i) => ({
              text: "Crossing " + (i + 1) + " of 5",
              go,
              r: 16,
              limit: i ? 16 : 14,
            }),
          ),
        ],
      },
      {
        name: "The Nephew",
        brief: "My nephew says I am too old. Beat them for me.",
        pay: 700,
        talk: [
          "My sister’s child drives now. Fast, loud and wrong.",
          "First one at the crossing by the river street. No touching. A little touching.",
        ],
        steps: [
          {
            text: "Bring a car to the line",
            bring: { x: 300, z: -80 },
            r: 12,
            cars: [
              {
                tag: "nephew",
                model: 5,
                x: 295.4,
                z: -92,
                waits: true,
                pace: 20,
                way: [g(3, -3), g(1, -3), g(1, -1), g(2, -1), g(2, 1)],
              },
            ],
          },
          ...[g(3, -3), g(1, -3), g(1, -1), g(2, -1), g(2, 1)].map((go, i) => ({
            text: "Crossing " + (i + 1) + " of 5, before the nephew",
            go,
            r: 16,
            beat: "nephew",
          })),
        ],
      },
      {
        name: "Old Red",
        brief: "They took my car years ago. I know where it is now.",
        pay: 800,
        talk: [
          "Old Red. I won everything with that car.",
          "Four people sit around it and eat sandwiches on the bonnet. On the bonnet!",
        ],
        steps: [
          {
            text: "Take Old Red away from them",
            take: "red",
            cars: [
              {
                tag: "red",
                model: 0,
                paint: 0xb3121d,
                x: 295.4,
                z: 140,
                yaw: 0,
              },
            ],
            people: [
              { tag: "bread", role: crew, ...by(3, 1, -1, 1) },
              { tag: "bread", role: crew, x: 288.5, z: 136 },
              { tag: "bread", role: crew, x: 288.5, z: 146 },
            ],
          },
          {
            text: "Bring Old Red home to Mirko",
            bring: { x: 304.6, z: -88 },
            r: 14,
            car: "red",
            say: "Mirko: I hear it! I hear it from here!",
          },
        ],
      },
    ],
  ),
  meet(
    "Dash",
    "listens to the radio between the stations",
    dash,
    "Shh. There it was again.",
    [
      {
        name: "Between the Stations",
        brief: "Stand in three places and listen. I hear something on 98.7.",
        pay: 400,
        talk: [
          "Between Pulsar and the weather there is a voice. It counts. Backwards.",
          "Take this receiver to three places and stand still. I do the rest.",
        ],
        steps: [by(-2, -2, -1, 1), by(0, -3, 1, 1), by(-1, -4, -1, 1)].map(
          (near, i) => ({
            text: "Stand still and listen, place " + (i + 1) + " of 3",
            hold: 6,
            near,
            r: 4,
            say:
              ["", "Dash: Warmer!", "Dash: It says … forty. Forty what?"][i] ||
              undefined,
          }),
        ),
      },
      {
        name: "Forty",
        brief: "The voice is in a car. It drives around the block. Follow it.",
        pay: 650,
        talk: [
          "The voice moves! It is in a car, and it is coming down this street.",
          "Stay behind it. If it stops, we know where they live.",
        ],
        steps: [
          {
            text: "Drive a car to the next crossing",
            bring: { x: -104.6, z: -160 },
            r: 16,
            cars: [
              {
                tag: "voice",
                model: 7,
                x: -95.4,
                z: -220,
                waits: true,
                pace: 14,
                way: [g(-1, -4), g(1, -4), g(1, -2), g(2, -2)],
              },
            ],
          },
          { text: "Follow the cab with the voice", trail: "voice" },
          {
            text: "Listen at the cab",
            hold: 3,
            near: by(2, -2, -1, 1),
            r: 6,
            say: "Dash: It is a lottery show. It is a RADIO SHOW. … I was so close.",
          },
        ],
      },
    ],
  ),
  meet("Lumme", "a captain without a ship", lumme, "Fair winds. Well. Winds.", [
    {
      name: "Any Ship Will Do",
      brief: "I need to feel the sea once more. Bring me a boat to the quay.",
      pay: 500,
      talk: [
        "Forty years at sea. Then I sold the ship. Then I sold the uniform. Not this one, this one I sewed.",
        "Take the speedboat out to the buoy and back. I will watch and shout.",
      ],
      steps: [
        {
          text: "Take the speedboat at the quay",
          take: "lumme",
          cars: [
            {
              tag: "lumme",
              kind: "boat",
              craft: "speeder",
              x: -702.4,
              z: -130,
              yaw: 0,
            },
          ],
        },
        {
          text: "Round the first buoy",
          go: { x: -830, z: -40 },
          r: 16,
          say: "Lumme: Port! No, the other port!",
        },
        {
          text: "Back to the quay",
          bring: { x: -702.4, z: -130 },
          r: 16,
          car: "lumme",
        },
      ],
    },
    {
      name: "Bottle Post",
      brief: "I send letters by bottle. Three came back. Unopened.",
      pay: 650,
      talk: [
        "Three bottles out there. The waves return them. That is an insult.",
        "Fish them out before somebody reads them. They are about my sister-in-law.",
      ],
      steps: [
        {
          text: "Take the speedboat at the quay",
          take: "post",
          cars: [
            {
              tag: "post",
              kind: "boat",
              craft: "speeder",
              x: -702.4,
              z: -130,
              yaw: 0,
            },
          ],
        },
        ...[
          { x: -790, z: -30 },
          { x: -920, z: -90 },
          { x: -860, z: -200 },
        ].map((bring, i) => ({
          text: "Stop beside bottle " + (i + 1) + " of 3",
          bring,
          r: 13,
          car: "post",
        })),
      ],
    },
    {
      name: "Gull Island, One Way",
      brief: "Take me to Gull Island. I want to retire. Properly.",
      pay: 900,
      talk: [
        "The lighthouse needs a keeper. They said yes. They said it very quickly.",
        "Bring the boat across. I follow with the ferry, I get seasick in small ones.",
      ],
      steps: [
        {
          text: "Take the speedboat at the quay",
          take: "isle",
          cars: [
            {
              tag: "isle",
              kind: "boat",
              craft: "speeder",
              x: -702.4,
              z: -130,
              yaw: 0,
            },
          ],
        },
        {
          text: "Bring it to the jetty of Gull Island",
          bring: { x: -1196, z: -112 },
          r: 20,
          car: "isle",
          say: "Lumme: Look west. There she is.",
        },
      ],
    },
  ]),
  meet(
    "Bice",
    "cooks without tasting",
    bice,
    "You are too thin. Everybody is too thin.",
    [
      {
        name: "Hot, Not Warm",
        brief: "Three soups, three doors. They must arrive hot.",
        pay: 400,
        talk: [
          "My driver ran away. With my cook. With my other cook as well.",
          "Three soups. If they are cold when you arrive, you eat them.",
        ],
        steps: [by(-1, 2, -1, 1), by(-1, 4, 1, -1), by(1, 4, 1, -1)].map(
          (go, i) => ({
            text: "Deliver soup " + (i + 1) + " of 3",
            go,
            r: 5,
            limit: [60, 50, 50][i],
          }),
        ),
      },
      {
        name: "The Ninth Spice",
        brief: "The other kitchen has my recipe. Get it back without a scene.",
        pay: 700,
        talk: [
          "Eight spices, everybody knows. The ninth is in a book. My book!",
          "They keep it behind the terraces on the hill. Go softly.",
        ],
        steps: [
          {
            text: "Take the cook book without being seen",
            grab: [{ x: 160, z: -584 }],
            quiet: "cooks",
            people: [
              {
                tag: "cooks",
                role: crew,
                x: 120,
                z: -586,
                to: { x: 145, z: -586 },
              },
              { tag: "cooks", role: crew, x: 184, z: -585 },
            ],
          },
          {
            text: "Bring it to Bice",
            go: bice,
            r: 4,
            say: "Bice: The ninth spice is … salt. I wrote “salt”. Tell nobody.",
          },
        ],
      },
    ],
  ),
  meet(
    "Purcell",
    "solves crimes nobody reported",
    purcell,
    "I know where you were on Tuesday.",
    [
      {
        name: "The Case of the Gnomes",
        brief: "Four garden gnomes are missing. The trail is cold and small.",
        pay: 450,
        talk: [
          "Inspector Purcell. The badge is in the wash.",
          "Four gnomes, one night. They were seen on corners. Bring them in alive.",
        ],
        steps: [
          {
            text: "Find the four gnomes",
            grab: [
              by(2, 1, -1, 1),
              by(3, 1, -1, -1),
              by(4, 1, -1, -1),
              by(4, 0, 1, 1),
            ],
          },
          { text: "Bring them to Purcell", go: purcell, r: 4 },
        ],
      },
      {
        name: "The Case of the Buyer",
        brief: "Somebody buys gnomes. I need a face.",
        pay: 550,
        talk: [
          "The gnomes talked. Two people pay ten credits each. For gnomes!",
          "They meet by the crossing in the east. A picture, taken from far away. Be a lamp post.",
        ],
        steps: [
          {
            text: "Aim at the buyers from across the street to take a picture",
            snap: { x: 511.5, z: -11.5 },
            r: 40,
            quiet: "buyers",
            people: [
              { tag: "buyers", role: crew, x: 510.6, z: -11.5 },
              { tag: "buyers", role: crew, x: 512.4, z: -11.5 },
            ],
          },
          { text: "Show Purcell the picture", go: purcell, r: 4 },
        ],
      },
      {
        name: "The Case Is Closed",
        brief: "The buyer runs. Stop that car, detective.",
        pay: 800,
        talk: [
          "It is the mayor’s gardener. It was always the gardener.",
          "They leave town now, with sixty gnomes in the boot. Stop them, detective. Yes. Detective.",
        ],
        steps: [
          {
            text: "Stop the gardener’s car",
            wreck: "gnomes",
            cars: [
              {
                tag: "gnomes",
                model: 1,
                x: 195.4,
                z: 60,
                yaw: Math.PI,
                flees: true,
                waits: true,
              },
            ],
          },
          { text: "Tell Purcell", go: purcell, r: 4 },
        ],
      },
    ],
  ),
  meet(
    "Juno",
    "doubles for film stars who do not exist",
    juno,
    "We do it again. The light was wrong.",
    [
      {
        name: "Take One",
        brief: "A fight scene. The extras have not read the script.",
        pay: 550,
        talk: [
          "I double for a star. The star does not know yet.",
          "Four people attack you. It looks real because I told them it is.",
        ],
        steps: [
          {
            text: "Knock out the extras",
            fight: "extras",
            people: [
              by(-4, 0, 1, 1),
              by(-4, 0, 1, -1),
              by(-4, 0, -1, -1),
              by(-5, 0, 1, 1),
            ].map((q) => ({ tag: "extras", role: crew, ...q })),
            say: "Juno: And … action!",
          },
        ],
      },
      {
        name: "Take Two",
        brief: "A chase scene with a bus. The bus has a schedule.",
        pay: 700,
        talk: [
          "Every film needs a bus. This one belongs to the city, so be quick.",
          "Bring it to the big crossing in the south before anybody asks.",
        ],
        steps: [
          {
            text: "Take the bus",
            take: "film",
            cars: [{ tag: "film", model: 4, x: -395.4, z: 60, yaw: Math.PI }],
          },
          {
            text: "Bring it to the southern crossing",
            bring: { x: -395.4, z: 385 },
            r: 18,
            car: "film",
            limit: 80,
            stars: 1,
            say: "Juno: Faster! Buses cannot do that? This one can!",
          },
          { text: "Lose the police", lose: true, say: "Juno: Keep rolling!" },
        ],
      },
    ],
  ),
  meet(
    "Ambrose",
    "has looked for one treasure all their life",
    ambrose,
    "Did you look at the map on your phone? I sent it. I think I sent it.",
    [
      {
        name: "The Wrong Shovel",
        brief: "Three people took my shovel. A good shovel.",
        pay: 450,
        talk: [
          "Six maps, one treasure. The first map is on your phone. I am too old to bend down.",
          "But first my shovel. They stand one street east, and they lean on it!",
        ],
        steps: [
          {
            text: "Get the shovel back",
            fight: "dig",
            people: [
              { tag: "dig", role: crew, ...by(2, 3, -1, 1) },
              { tag: "dig", role: crew, x: 188.5, z: 316 },
              { tag: "dig", role: crew, x: 188.5, z: 322 },
            ],
          },
          { text: "Bring it to Ambrose", go: ambrose, r: 4 },
        ],
      },
      {
        name: "A Hole in the Story",
        brief: "Somebody digs in my places. Take a picture of them.",
        pay: 600,
        talk: [
          "Holes! Everywhere I want to dig, somebody was there before.",
          "They are down by the southern street now. Take a picture. I want to know if it is my brother.",
        ],
        steps: [
          {
            text: "Aim at the diggers from across the street to take a picture",
            snap: { x: 11.5, z: 511.5 },
            r: 40,
            quiet: "holes",
            people: [
              { tag: "holes", role: crew, x: 10.6, z: 511.5 },
              { tag: "holes", role: crew, x: 12.4, z: 511.5 },
            ],
          },
          {
            text: "Show Ambrose the picture",
            go: ambrose,
            r: 4,
            say: "Ambrose: That is my brother. … He looks well.",
          },
        ],
      },
    ],
  ),
];
export const told = strangers.reduce((n, s) => n + s.stories.length, 0);

// --- treasure: every find holds the next map ---
export type Treasure = Spot & { clue: string; pay: number; find: string };
export const treasures: Treasure[] = [
  {
    x: -650,
    z: 62,
    clue: "Sand under your feet, the pier in the south.",
    pay: 400,
    find: "A tin with old coins, and a second map",
  },
  {
    x: -604,
    z: -232,
    clue: "Where goods wait for ships. A long lane between two sheds.",
    pay: 600,
    find: "A sailor’s chest, and a third map",
  },
  {
    x: 88.5,
    z: -588.5,
    clue: "On the hill, by the northernmost street.",
    pay: 800,
    find: "Silver spoons, and a fourth map",
  },
  {
    x: 611.5,
    z: 288.5,
    clue: "Soldiers sleep close by, behind their fence.",
    pay: 1000,
    find: "A box of medals, and a fifth map",
  },
  {
    x: -411.5,
    z: 488.5,
    clue: "South west. Two streets meet, and nobody ever comes here.",
    pay: 1500,
    find: "A strongbox, and the last map",
  },
  {
    x: -1392,
    z: -330,
    clue: "Not in this city at all. A light turns above it.",
    pay: 5000,
    find: "The treasure. Ambrose was right all along",
  },
];

// --- sights for the camera ---
export type Sight = Spot & {
  y: number;
  size: number;
  name: string;
  hint: string;
};
export const sights: Sight[] = [
  {
    name: "The big wheel",
    hint: "It turns all day and gets nowhere.",
    x: -784,
    y: 17.5,
    z: 150,
    size: 30,
  },
  {
    name: "A crane of Nine Docks",
    hint: "Yellow, very tall, and it only lifts.",
    x: -702,
    y: 25,
    z: -182,
    size: 40,
  },
  {
    name: "The freighter",
    hint: "It has not left the quay for years.",
    x: -722,
    y: 6,
    z: -250,
    size: 40,
  },
  {
    name: "The lighthouse",
    hint: "On Gull Island, far out in the west.",
    x: -1392,
    y: 12,
    z: -352,
    size: 22,
  },
  {
    name: "The terraces",
    hint: "The best address in Belmira Heights.",
    x: 150,
    y: 7,
    z: -548,
    size: 40,
  },
  {
    name: "Quick coat",
    hint: "Where cars get a new face.",
    x: -133,
    y: 3,
    z: 68,
    size: 14,
  },
  {
    name: "The conservatory",
    hint: "A house of glass in the middle of everything.",
    x: 0,
    y: 9,
    z: -4,
    size: 32,
  },
  {
    name: "The hangars",
    hint: "Two big doors, two tanks. Mind the fence.",
    x: 370,
    y: 6,
    z: 500,
    size: 40,
  },
  {
    name: "A watchtower",
    hint: "It looks at you while you look at it.",
    x: 326,
    y: 8,
    z: 326,
    size: 11,
  },
  {
    name: "The control tower",
    hint: "It speaks with every plane on Gull Island.",
    x: -1396,
    y: 11,
    z: -96,
    size: 17,
  },
];
// --- legends: only there now and then, and gone when somebody comes close ---
export type Legend = Sight & {
  look: "keeper" | "lights" | "nessa" | "cab" | "kite";
  when: "night" | "rain" | "day";
};
export const legends: Legend[] = [
  {
    look: "keeper",
    when: "night",
    name: "The keeper of the pier",
    hint: "At night somebody stands at the end of the pier with a lamp. Nobody works there.",
    x: -791,
    y: 1.2,
    z: 166,
    size: 2.4,
  },
  {
    look: "lights",
    when: "night",
    name: "The three lights",
    hint: "On some nights three lights dance above Nine Docks. The airport says no.",
    x: -570,
    y: 52,
    z: -340,
    size: 16,
  },
  {
    look: "nessa",
    when: "rain",
    name: "Old Nessa",
    hint: "When it rains, something comes up in the water off Palmera Beach.",
    x: -742,
    y: -0.6,
    z: 56,
    size: 13,
  },
  {
    look: "cab",
    when: "night",
    name: "The thirteenth cab",
    hint: "Odile has twelve cabs. At night a thirteenth waits on the quay between the docks and the beach.",
    x: -622,
    y: 0.8,
    z: -50,
    size: 5,
  },
  {
    look: "kite",
    when: "day",
    name: "The grey kite",
    hint: "On dry days a kite flies over Belmira Heights. Nobody holds the string.",
    x: 60,
    y: 44,
    z: -470,
    size: 8,
  },
];
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export type Told = {
  met: number[];
  dug: number;
  seen: number[];
  proof: number[];
};
const whole = (n: unknown, top: number) =>
  Math.max(0, Math.min(top, Math.floor(Number(n)) || 0));
const picks = (list: unknown, n: number) =>
  new Set(
    (Array.isArray(list) ? list : []).filter(
      (i): i is number => Number.isInteger(i) && i >= 0 && i < n,
    ),
  );
type World = {
  p: Spot & { y: number; cash: number };
  busy: () => boolean;
  car: () => unknown;
  dark: () => number;
  rain: () => number;
  // Is anything between here and there?
  sight: (a: Spot & { y: number }, b: Spot & { y: number }) => boolean;
  begin: (c: Caper, i: number) => void;
  aim: (at: Spot, name: string) => void;
  screen: () => void;
  say: (text: string, seconds?: number) => void;
  sound: (name: string) => void;
  shout: (title: string, line: string) => void;
};
export function company(
  t: World,
  saved?: Partial<Record<keyof Told, unknown>>,
) {
  const { p } = t;
  const met = strangers.map((s, i) =>
      whole(Array.isArray(saved?.met) ? saved.met[i] : 0, s.stories.length),
    ),
    seen = picks(saved?.seen, sights.length),
    proof = picks(saved?.proof, legends.length),
    // Whoever scared a legend away has to leave first.
    shy = legends.map(() => false);
  let dug = whole(saved?.dug, treasures.length),
    digging = 0,
    at: Spot = p,
    changed = false;
  const out = (l: Legend) =>
    l.when === "night"
      ? t.dark() > 0.5
      : l.when === "rain"
        ? t.rain() > 0.3
        : t.dark() < 0.3 && t.rain() < 0.1;
  const about = () => legends.filter((l, i) => out(l) && !shy[i]);
  function pay(n: number) {
    p.cash += n;
    changed = true;
    t.sound("win");
  }
  return {
    met,
    seen,
    proof,
    about,
    get dug() {
      return dug;
    },
    get digging() {
      return digging;
    },
    get count() {
      return met.reduce((a, b) => a + b, 0);
    },
    // What a picture shows, and what it is worth.
    snapped(ids: Iterable<number>, eye: Spot & { y: number }) {
      const news: string[] = [];
      for (const id of ids) {
        const q = id < 100 ? sights[id] : legends[id - 100],
          l = Math.hypot(q.x - eye.x, q.y - eye.y, q.z - eye.z),
          near = Math.max(0, 1 - (q.size * 0.6 + 1.5) / l);
        if (
          l > Math.min(190, q.size * 9 + 25) ||
          !t.sight(eye, {
            x: eye.x + (q.x - eye.x) * near,
            y: eye.y + (q.y - eye.y) * near,
            z: eye.z + (q.z - eye.z) * near,
          })
        )
          continue;
        if (id < 100) {
          if (seen.has(id)) continue;
          seen.add(id);
          const all = seen.size === sights.length;
          pay(all ? 2150 : 150);
          news.push(q.name + " · +" + (all ? "2,150" : "150"));
        } else {
          if (proof.has(id - 100) || !about().includes(q as Legend)) continue;
          proof.add(id - 100);
          const all = proof.size === legends.length;
          pay(all ? 5500 : 500);
          news.push("Proof! " + q.name + " · +" + (all ? "5,500" : "500"));
        }
      }
      return news.join(", ");
    },
    action() {
      if (t.busy() || t.car() || p.y > 1.5) return;
      const x = treasures[dug];
      if (x && far(p, x) < 3 && !digging)
        return {
          label: "Dig here",
          run() {
            digging = 3;
            at = { x: p.x, z: p.z };
            t.say("Digging …", 3);
          },
        };
      const i = strangers.findIndex((s) => far(p, s.at) < 2.8);
      if (i < 0) return;
      const s = strangers[i],
        next = s.stories[met[i]];
      return {
        label: "Talk to " + s.name,
        run() {
          if (next) t.begin(next, i);
          else t.say(s.name + ": " + s.bye, 5);
        },
      };
    },
    // A story is over.
    finish(i: number) {
      const s = strangers[i],
        c = s.stories[met[i]];
      met[i]++;
      pay(c.pay);
      t.shout(
        c.name,
        "+" +
          c.pay +
          " credits · " +
          (met[i] < s.stories.length
            ? s.name + " has another story."
            : s.name + " will remember you."),
      );
    },
    step(dt: number) {
      legends.forEach((l, i) => {
        const d = Math.hypot(l.x - p.x, l.z - p.z, l.y - p.y);
        if (d < 14) shy[i] = true;
        else if (d > 75 || !out(l)) shy[i] = false;
      });
      if (!digging) return;
      if (far(at, p) > 1.2 || t.car()) {
        digging = 0;
        return t.say("Stay where you are to dig.", 3);
      }
      if ((digging -= dt) > 0) return;
      digging = 0;
      const x = treasures[dug++];
      pay(x.pay);
      t.shout(
        dug === treasures.length ? "The treasure" : "Something is here!",
        x.find + ". +" + x.pay.toLocaleString("en-US") + " credits.",
      );
    },
    rows(back: Row): Row[] {
      const row = (
          name: string,
          have: number,
          of: number,
          line: string,
          run: () => void,
        ): Row => ({
          name,
          note: have + " of " + of,
          line,
          run,
          on: have === of,
        }),
        open = strangers
          .filter((s, i) => met[i] < s.stories.length)
          .sort((a, b) => far(a.at, p) - far(b.at, p))[0],
        sight = sights.find((_, i) => !seen.has(i)),
        legend = legends.find((_, i) => !proof.has(i));
      return [
        row(
          "Stories",
          this.count,
          told,
          "Shows the way to the next odd person.",
          () => {
            if (open) t.aim(open.at, open.name + ", who " + open.line);
            else t.say("You know everybody’s story.", 4);
          },
        ),
        row(
          "Treasure map",
          dug,
          treasures.length,
          "Look at the map, find the place, dig.",
          () => {
            if (dug < treasures.length) t.screen();
            else t.say("There is no other treasure. Probably.", 4);
          },
        ),
        row(
          "Photo hunt",
          seen.size,
          sights.length,
          "Ten sights for your camera.",
          () =>
            t.say(
              sight
                ? "Take a photo: “" + sight.hint + "”"
                : "You have a picture of everything.",
              8,
            ),
        ),
        row(
          "Legends",
          proof.size,
          legends.length,
          "Things that people say. Only a photo proves them.",
          () =>
            t.say(
              legend ? "“" + legend.hint + "”" : "They believe you now.",
              9,
            ),
        ),
        back,
      ];
    },
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
    save: (): Told => ({
      met: [...met],
      dug,
      seen: [...seen],
      proof: [...proof],
    }),
  };
}
