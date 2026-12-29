// What the city says about the player: news for the radio and the paper,
// people who recognise clothes and cars, and the description of the police.
import type { Spot } from "./crosstown";
import type { Line } from "./tally";

export type Tone = "good" | "bad" | "odd";
export type Story = { head: string; line: string; tone: Tone };
export const paper = "The Crosstown Wire",
  host = "Nell Harrow";
type Walker = Spot & {
  y: number;
  yaw: number;
  role: string;
  state: string;
  calm?: boolean;
  runs?: unknown;
  awe?: number;
};
// How the player looks right now, for whoever remembers it.
export type Guise = {
  clothes: number;
  outfit: string;
  // Only at the wheel.
  car?: string;
  paint?: number;
  special?: "neon" | "service" | "tank" | "gold" | "sky";
};
type Host = {
  p: Spot & { y: number; speed: number };
  people: () => Walker[];
  lines: () => Line[];
  // The name of the newest thing on a line of the list.
  latest: (line: string) => string;
  guise: () => Guise;
  stars: () => number;
  // What the person beside the player can be told about: the police close by.
  officers: () => Spot[];
  clear: (from: Spot, to: Spot) => boolean;
  // Whether something else is on the screen or being said.
  busy: () => boolean;
  say: (text: string, seconds?: number) => void;
  raise: () => void;
  // Totals that only grow.
  tolls: () => { heists: number; ghosts: number };
  // Sends a patrol car down the street, while the description is fresh.
  search: () => void;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

// --- what the paper writes ---
const s = (head: string, line: string, tone: Tone = "odd"): Story => ({
  head,
  line,
  tone,
});
// One for every job of the story, in their order.
export const jobs: Story[] = [
  s(
    "Yellow Zephyr gone",
    "A yellow Zephyr vanished outside the library. The owner asks for it back, and for the umbrella on the back seat.",
    "bad",
  ),
  s(
    "Who drops data sticks?",
    "Three data sticks lay about downtown for days. Now they are gone, and nobody admits to having lost them.",
  ),
  s(
    "Noise on Rust Street",
    "Residents of Rust Street heard shouting, then running, then nothing. They liked the nothing best.",
    "bad",
  ),
  s(
    "Courier stopped",
    "Somebody ran a courier off the road. The company will not say what was in the car, which says a lot.",
    "bad",
  ),
  s(
    "Friend walks out",
    "A guest of the police station left early yesterday, in a very fast car, without signing the book.",
    "bad",
  ),
  s(
    "Base goes dark",
    "The military base had no power for a while. A speaker calls it an exercise. Nobody had told the guards.",
  ),
  s(
    "Tank takes the ring road",
    "A tank drove through the city and even stopped at a light. The army counts its tanks again.",
    "bad",
  ),
  s(
    "Something flew off",
    "A machine nobody has a name for left the base by air. The army says it was a balloon.",
  ),
  s(
    "Workshop burns, stranger helps",
    "Fire at a car workshop by the park. Somebody arrived with the fire engine before the firefighters did.",
    "good",
  ),
  s(
    "Clerk feels followed",
    "A clerk with a briefcase told us of a car that was always there. We told the clerk it is called traffic.",
  ),
  s(
    "Quay loses a case",
    "Three guards, one case, no case. The harbour looks into how it walked out.",
    "bad",
  ),
  s(
    "Night race at the lights",
    "Two cars raced through the south-east. One of them is still there, in parts.",
    "bad",
  ),
  s(
    "Auction list too short",
    "Two guests of a private auction never got their invitations. They were told it is a compliment.",
  ),
  s(
    "Floats missing at sea",
    "A yacht lost three floats and is very upset for a yacht that lost three floats.",
  ),
  s(
    "Quiet shed was not empty",
    "Neighbours had wondered about a shed with a lock worth more than the shed. The lock is gone now.",
  ),
  s(
    "A book with many names",
    "A ledger changed hands. People in good suits left the city for the weekend, on a Tuesday.",
    "good",
  ),
  s(
    "Siege on a side street",
    "A house was attacked, and the house won. The neighbours ask who pays for the hedge.",
  ),
  s(
    "Two vans off the air",
    "Two vans without a company name burnt out. Several phones in the area sound much better.",
  ),
  s(
    "Van seen in the sky",
    "Bathers saw a van cross the bay without touching it. The ferry denies any part in this.",
  ),
  s(
    "Vane is finished",
    "The man behind the smoke, the auction and the vans has left the stage. The city breathes out.",
    "good",
  ),
];
// For everything else on the list of the map. {} is the name of it.
const items: Record<string, Story[]> = {
  Districts: [
    s(
      "{} has a new name on the walls",
      "{} changed hands last night. The bakery opens as always.",
      "bad",
    ),
  ],
  "Homes, garage and firms": [
    s(
      "Sold: {}",
      "{} has a new owner, who paid at once and did not ask about the neighbours.",
      "good",
    ),
  ],
  "Jobs for your firms": [
    s(
      "Small firm, big week",
      "People in the trade speak of {}. The others in the trade speak of it less kindly.",
      "good",
    ),
  ],
  "Hidden cases": [
    s(
      "Finder keeps quiet",
      "Another of those dark cases was found. If it is yours, you know better than to call us.",
    ),
  ],
  "Stunt jumps": [
    s(
      "That car was in the air",
      "Several callers saw a car fly. We asked how far. They said: yes.",
      "good",
    ),
  ],
  "Street races": [
    s(
      "Race through the city",
      "{} was won last night by somebody who does not brake. The police would like a word, but slower.",
      "bad",
    ),
  ],
  "Ring races with a prize": [
    s(
      "New name on the ring",
      "The course called {} has a new best time. The old champion says it was windy.",
      "good",
    ),
  ],
  "Five calls or rides in one shift": [
    s(
      "Best shift of the month",
      "Five in one shift, and nobody complained. The dispatcher asked for the name twice.",
      "good",
    ),
  ],
  "Drag races and drift meets": [
    s(
      "Smoke over the car park",
      "It was tyres, not fire. The people who called us were told by the people who were cheering.",
      "good",
    ),
  ],
  "People helped in the street": [
    s(
      "Passer-by helps",
      "Somebody stopped, helped, and drove on before anybody could say thank you. So: thank you.",
      "good",
    ),
  ],
  "Stories of strangers": [
    s(
      "{} speaks of a friend",
      "{} told us a long story about somebody helpful. We believe about half of it.",
    ),
  ],
  "Cases closed": [
    s(
      "Case closed: {}",
      "The police solved “{}”. Sorrel says it was teamwork, and looked at somebody else while saying it.",
      "good",
    ),
  ],
  Treasures: [
    s(
      "Another hole in the ground",
      "Somebody digs. The holes are neat, and what was in them is gone. Please fill them in.",
    ),
  ],
  "Sights on a photo": [
    s(
      "Picture of the day: {}",
      "A reader sent us a photo of {}. We are printing it, although the reader’s thumb is in it.",
      "good",
    ),
  ],
  "Legends proved": [
    s(
      "Is this {}?",
      "We have a photo. It is dark and it is blurred, but it is there. Our expert has gone home early.",
    ),
  ],
  "Timed runs outside the city": [
    s(
      "Dust over Ember",
      "{} was driven faster than anybody in Ember thought wise. The diner clapped.",
      "good",
    ),
  ],
  "Kinds of fish": [
    s(
      "Something bites in Lake Ember",
      "{} was pulled out of the lake, and shown to everybody, twice.",
      "good",
    ),
  ],
  Summit: [
    s(
      "Somebody on the Summit",
      "Hikers met a visitor beside the mast. The visitor said: worth it.",
      "good",
    ),
  ],
};
export const robberies: Record<string, Story> = {
  loud: s(
    "Robbery in broad noise",
    "{} was robbed, and the whole street heard it. The police have a list of songs the alarm interrupted.",
    "bad",
  ),
  quiet: s(
    "{} counts again",
    "Something is missing at {}. Nobody saw or heard anything, which the insurance finds rude.",
    "bad",
  ),
};
// Nothing about the player: for a quiet day.
export const filler: Story[] = [
  s(
    "Parrot still missing",
    "Quill is still short of one parrot. It answers to Admiral and to nothing else.",
  ),
  s(
    "Fountain works again",
    "The fountain by the park works again. It now runs in the other direction.",
    "good",
  ),
  s(
    "Noodle prices stay",
    "A bowl of noodles still costs fifteen. The cook says ask again next year.",
    "good",
  ),
  s(
    "Ferry on time",
    "The ferry arrived on time. The captain apologised, and it will not happen again.",
  ),
  s(
    "Lift stuck, party goes on",
    "Nine people were stuck in a lift for two hours. Two of them are engaged now.",
    "good",
  ),
  s(
    "New bench on the promenade",
    "There is a new bench on the promenade. The old one was moved so that people can look at it.",
  ),
];
const fill = (q: Story, name: string): Story => {
  const cap = name.charAt(0).toUpperCase() + name.slice(1);
  return {
    ...q,
    head: q.head.startsWith("{}")
      ? q.head.replace("{}", cap)
      : q.head.replace("{}", name),
    line: q.line
      .replace(/(^|[.:] )\{\}/g, (_, a) => a + cap)
      .replaceAll("{}", name),
  };
};
export function chase(stars: number, car: string | undefined): Story {
  const what = car ? "a " + car : "somebody on foot";
  return stars > 3
    ? s(
        "Half the police, no arrest",
        "The police followed " +
          what +
          " through the whole city and came back alone. A helicopter was involved. It is fine.",
        "bad",
      )
    : s(
        "Lost at the next corner",
        "The police lost " +
          what +
          " last night. They ask everybody to look at everybody.",
        "bad",
      );
}

// --- people who know the player ---
export const ranks = ["", "Known", "Famous", "A legend"];
// From the share of everything that is done.
export const renown = (percent: number) =>
  percent < 4 ? 0 : percent < 25 ? 1 : percent < 60 ? 2 : 3;
const looks = [
  "“That backpack again. You must live out of it.”",
  "“Nice shirt. Is it always holiday where you are?”",
  "“Dressed for the night, I see.”",
];
const general = [
  ["“Do I know you from somewhere?”", "“You look like somebody in the paper.”"],
  [
    "“It is you! My sister will not believe me.”",
    "“I read about you. Is half of it true?”",
    "“Keep walking, I will tell nobody.”",
  ],
  [
    "“There goes the one the whole city talks about.”",
    "“Could you sign my shopping list?”",
    "“I moved here because of the stories about you.”",
  ],
];
const rides: Record<NonNullable<Guise["special"]>, string> = {
  neon: "“Look at those lights! Drive past again!”",
  service: "“They let you drive that?”",
  tank: "“That is a tank. Is anybody else seeing the tank?”",
  gold: "“A golden Zephyr. Then the stories are true.”",
  sky: "",
};
export type Wanted = Guise & { left: number };
// How long the police remember a description, in seconds.
export const memory = 150;
export function matches(a: Guise, b: Guise) {
  return a.car
    ? a.car === b.car && a.paint === b.paint
    : !b.car && a.clothes === b.clothes;
}

export function gossip(t: Host, saved?: { press?: unknown }) {
  const { p } = t;
  // Its own dice, so that talk never changes what else happens.
  let seed = 11;
  const roll = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const press: Story[] = (Array.isArray(saved?.press) ? saved.press : [])
    .filter(
      (q): q is Story =>
        !!q &&
        typeof q.head === "string" &&
        typeof q.line === "string" &&
        ["good", "bad", "odd"].includes(q.tone),
    )
    .slice(0, 5)
    .map(({ head, line, tone }) => ({
      head: head.slice(0, 80),
      line: line.slice(0, 240),
      tone,
    }));
  // Stories that the radio still has to read.
  let waiting: Story[] = [],
    air: { story: Story; left: number } | undefined,
    pause = 20,
    dull = 0,
    counts: Map<string, number> | undefined,
    peak = false,
    check = 0,
    talk = 6,
    top = 0,
    last: Guise | undefined,
    wanted: Wanted | undefined,
    changed = false,
    edition = 0,
    hunt = 0,
    slipped = false,
    tolls = t.tolls();
  function print(story: Story) {
    // The same headline twice in a row is no news.
    if (press[0]?.head === story.head) return;
    press.unshift(story);
    press.length = Math.min(5, press.length);
    waiting = [...waiting.slice(-2), story];
    edition++;
    changed = true;
  }
  function read(summit: boolean) {
    const now = new Map(t.lines().map((l) => [l.name, l.have]));
    if (summit) now.set("Summit", 1);
    const was = counts;
    counts = now;
    if (!was) return;
    const sums = t.tolls();
    if (sums.heists > tolls.heists)
      print(
        fill(
          robberies[sums.ghosts > tolls.ghosts ? "quiet" : "loud"],
          t.latest("Heists"),
        ),
      );
    tolls = sums;
    for (const [name, have] of now) {
      if (have <= (was.get(name) ?? 0)) continue;
      if (name === "Story jobs") {
        if (jobs[have - 1]) print(jobs[have - 1]);
      } else if (items[name]) {
        const list = items[name];
        print(fill(list[have % list.length], t.latest(name)));
      }
    }
  }
  function remark() {
    const you = t.guise(),
      rank = renown(share);
    const one = t
      .people()
      .filter(
        (q) =>
          q.role === "civil" &&
          q.state === "walk" &&
          !q.calm &&
          !q.runs &&
          Math.abs(q.y - p.y) < 1.5 &&
          far(q, p) < 5.5,
      )
      .sort((a, b) => far(a, p) - far(b, p))[0];
    if (!one || !t.clear(one, p)) return;
    let text = "";
    if (you.special && rides[you.special]) text = rides[you.special];
    else if (you.car) return;
    else if (!rank) return;
    else if (roll() < 0.35 && looks[you.clothes]) text = looks[you.clothes];
    else {
      const list = general[rank - 1];
      text = list[Math.floor(roll() * list.length)];
    }
    // The person stops and looks.
    one.awe = 3.2;
    talk = 28 + roll() * 25;
    t.say(text, 3.5);
  }
  let share = 0;
  return {
    press,
    // Goes up with every story, for whoever draws the posters.
    get edition() {
      return edition;
    },
    get rank() {
      return renown(share);
    },
    // Whether other clothes or another car ended a description.
    get slipped() {
      return slipped;
    },
    get wanted() {
      return wanted;
    },
    // What the radio reads out right now.
    get air() {
      return air?.story;
    },
    print,
    // A chase that ended because nobody saw the player any more.
    lost() {
      const you = last ?? t.guise();
      if (top >= 2) print(chase(top, you.car));
      if (top >= 3) {
        wanted = { ...you, left: memory };
        hunt = 18;
        edition++;
      }
      const was = top;
      top = 0;
      return was >= 3
        ? "They lost you. The radio describes " +
            (you.car
              ? "the " + you.car + ". Take another car, or paint it."
              : "your clothes. Put on something else.")
        : "They lost you.";
    },
    caught() {
      if (top >= 3)
        print(
          s(
            "Caught, and out again",
            "The police caught somebody after a long chase. The station has a revolving door, and it was busy.",
            "good",
          ),
        );
      top = 0;
      wanted = undefined;
    },
    // `share` is how much of everything is done, `on` whether a radio plays.
    step(dt: number, on: boolean, summit: boolean, done: () => number) {
      const stars = t.stars();
      if (stars) {
        top = Math.max(top, stars);
        last = t.guise();
      } else top = 0;
      if ((check -= dt) <= 0) {
        check = 1;
        share = done();
        read(summit && !peak ? (peak = counts !== undefined) : false);
        if (summit) peak = true;
      }
      // --- the radio ---
      if (air) {
        if (!on) {
          // Switched off in the middle: it comes again later.
          waiting.unshift(air.story);
          air = undefined;
          pause = 6;
        } else if ((air.left -= dt) <= 0) {
          air = undefined;
          pause = waiting.length ? 1.5 : 75;
        }
      } else if (on && (pause -= dt * (waiting.length ? 6 : 1)) <= 0) {
        const story = waiting.shift() ?? filler[dull++ % filler.length];
        air = { story, left: 4 + story.line.length * 0.062 };
      }
      // --- the description ---
      if (wanted) {
        const you = t.guise();
        if (!stars && (hunt -= dt) <= 0) {
          hunt = 40;
          t.search();
        }
        if ((wanted.left -= dt) <= 0) wanted = undefined;
        else if (!matches(wanted, you)) {
          wanted = undefined;
          slipped = true;
          if (!stars) t.say("Nobody is looking for you like this.", 3);
        } else if (
          !stars &&
          t.officers().some((q) => far(q, p) < 11 && t.clear(q, p))
        ) {
          wanted = undefined;
          t.raise();
          t.say("“That is the one from the radio!”", 4);
        }
      }
      // --- passers-by ---
      if ((talk -= dt) <= 0 && !stars && p.speed < 5 && !t.busy()) {
        talk = 0.4;
        remark();
      }
    },
    save: () => ({ press: press.map((q) => ({ ...q })) }),
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
  };
}
