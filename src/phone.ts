// The phone: map, camera, people to call, and work nearby.
import { desk } from "./badge";
import { duties, sprints } from "./calls";
import type { Spot } from "./crosstown";
import { capers } from "./capers";
import { best, type practice, skills } from "./skills";
import { chapters, medals, par } from "./story";
import { told } from "./strangers";
import type { Ghosts } from "./ghost";
import type { Storm } from "./storm";
import type { Road } from "./track";
import type { weekly } from "./weekly";

export type Row = {
  name: string;
  note: string;
  on: boolean;
  line: string;
  run: () => void;
};
type World = {
  p: Spot & { cash: number };
  skill: ReturnType<typeof practice>;
  // The jobs of the story, their medals, and playing one of them again.
  story: { done: number; medals: number[]; play: (i: number) => void };
  // Nobody comes while a job, a war or the police keep the player busy.
  busy: () => boolean;
  stars: () => number;
  mark: () => Spot | undefined;
  aim: (at: Spot, name: string) => void;
  home: () => { at: Spot; name: string };
  carry: (to: Spot) => void;
  fetch: () => boolean;
  soothe: () => void;
  crew: () => number;
  gather: () => void;
  screen: (name: "map" | "camera") => void;
  // The page about odd people, treasure, sights and legends.
  odd: { count: number; rows: (back: Row) => Row[] };
  // The challenges of the week, and the best runs of the races.
  week: ReturnType<typeof weekly>;
  shade: Ghosts;
  // Tracks that the player builds.
  road: Pick<Road, "rows" | "list" | "run" | "own">;
  // A storm that the player asks for.
  storm: Pick<Storm, "stage" | "invite" | "stats">;
  say: (text: string, seconds?: number) => void;
  sound: (name: string) => void;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const fees = { cab: 40, car: 60, calm: 300 };

export function phone(t: World) {
  const { p } = t;
  let page:
    | "main"
    | "people"
    | "work"
    | "races"
    | "week"
    | "tracks"
    | "skills"
    | "story"
    | "odd"
    | number
    | undefined;
  const pay = (n: number) => {
    if (p.cash < n) {
      t.say("That costs " + n + " credits.", 3);
      return false;
    }
    p.cash -= n;
    return true;
  };
  const shut = () => (page = undefined);
  // Calls that need a quiet moment.
  const quiet = () => {
    if (!t.busy() && !t.stars()) return true;
    t.say("“Not now. Call again when it is quiet.”", 3);
    return false;
  };
  const row = (
    name: string,
    note: string,
    line: string,
    run: () => void,
    on = false,
  ): Row => ({ name, note, on, line, run });
  return {
    get open() {
      return page !== undefined;
    },
    // Closes, and marks the way to somebody.
    lead(at: Spot, name: string) {
      shut();
      t.aim(at, name);
    },
    // Opens at once where a track is built or driven.
    toggle(on = page === undefined, at?: "tracks") {
      page = on ? (at ?? (t.road.run ? "tracks" : "main")) : undefined;
      if (on) t.sound("loaded");
    },
    rows(): Row[] | undefined {
      if (page === undefined) return;
      const back = row("Back", "", "", () => (page = "main"));
      if (page === "people") {
        const mark = t.mark(),
          home = t.home(),
          to = mark ?? home.at;
        return [
          row(
            "Odile · cab",
            (mark ? "To your mark · " : home.name + " · ") + fees.cab,
            "A cab takes you there at once.",
            () => {
              if (!quiet() || !pay(fees.cab)) return;
              shut();
              t.carry(to);
            },
          ),
          row(
            "Lantern · car",
            "Brings one · " + fees.car,
            "One of the cars you keep, or any car if you keep none.",
            () => {
              if (!quiet() || p.cash < fees.car) return void pay(fees.car);
              if (!t.fetch())
                return t.say("“There is no road where you are.”", 3);
              pay(fees.car);
              shut();
              t.say("“Your car is at the kerb.”", 4);
            },
          ),
          row(
            "Moss · favour",
            "One star less · " + fees.calm,
            "Moss knows somebody at the station.",
            () => {
              if (!t.stars()) return t.say("“Nobody is looking for you.”", 3);
              if (!pay(fees.calm)) return;
              t.soothe();
              t.say("“They look the other way. A little.”", 4);
            },
          ),
          row(
            "Your crew",
            t.crew() ? t.crew() + " with you" : "Nobody yet",
            "Calls everybody to your side.",
            () => {
              if (!t.crew())
                return t.say("Finish jobs first. Respect brings people.", 4);
              shut();
              t.gather();
            },
          ),
          back,
        ];
      }
      if (page === "story")
        return [
          ...chapters.map((c, i) => {
            const n = Math.max(0, Math.min(4, t.story.done - i * 4));
            return row(
              c.name,
              n ? n + " of 4" : "Later",
              c.line,
              () => {
                if (n) page = i;
              },
              n === 4,
            );
          }),
          back,
        ];
      if (typeof page === "number") {
        const from = page * 4;
        return [
          ...capers.slice(from, from + 4).map((c, i) =>
            from + i < t.story.done
              ? row(
                  c.name,
                  (medals[t.story.medals[from + i] ?? 1] || "Skipped") +
                    " · gold: " +
                    Math.floor(par(c) / 60) +
                    ":" +
                    String(par(c) % 60).padStart(2, "0"),
                  "Play it again for a quarter of the pay.",
                  () => {
                    shut();
                    t.story.play(from + i);
                  },
                  t.story.medals[from + i] === 3,
                )
              : row("Not yet", "", "", () => {}),
          ),
          row("Back", "", "", () => (page = "story")),
        ];
      }
      if (page === "odd") return t.odd.rows(back);
      if (page === "skills")
        return [
          ...skills.map((s, i) => {
            const l = t.skill.levels[i];
            return row(
              s.name,
              l === best
                ? "Level " + l + " · full"
                : "Level " +
                    l +
                    " · " +
                    Math.floor(t.skill.part(i) * 100) +
                    " %",
              s.how + " " + s.perk,
              () => t.say(s.how + " " + s.perk, 6),
              l === best,
            );
          }),
          back,
        ];
      if (page === "week")
        return t.week.rows(row("Back", "", "", () => (page = "work")));
      if (page === "tracks")
        return t.road.rows(
          row("Back", "", "", () => (page = "races")),
          shut,
        );
      if (page === "races")
        return [
          ...sprints.map((s, i) => {
            const best = t.shade.best.get("race" + i);
            return row(
              s.name,
              Math.round(far(s.at, p)) +
                " m" +
                (best ? " · best " + best.time.toFixed(1) + " s" : ""),
              s.line,
              () => {
                shut();
                t.aim(s.at, s.name);
              },
            );
          }),
          row(
            "Your ghost",
            t.shade.on ? "Drives along" : "Stays away",
            "Your best run, next to you in every race against the clock.",
            () => (t.shade.on = !t.shade.on),
            t.shade.on,
          ),
          row(
            "Your own tracks",
            t.road.own.length ? t.road.own.length + " built" : "Build one",
            "Gates, ramps, boost strips and barrels, and a link for friends.",
            () => {
              t.road.list();
              page = "tracks";
            },
          ),
          row("Back", "", "", () => (page = "work")),
        ];
      if (page === "work")
        return [
          row(
            "This week",
            t.week.note,
            "Five challenges, new every Monday.",
            () => (page = "week"),
          ),
          row(
            "Street races",
            "Three, and your ghost",
            "Against three others, and against yourself.",
            () => (page = "races"),
          ),
          ...duties.map((d) =>
            row(d.name, Math.round(far(d.at, p)) + " m", d.line, () => {
              shut();
              t.aim(d.at, d.name);
            }),
          ),
          row(
            "Police desk",
            "Cases · " + Math.round(far(desk, p)) + " m",
            "Cases with clues, for whoever works on patrol.",
            () => {
              shut();
              t.aim(desk, "The police desk");
            },
          ),
          row(
            "Storm watch",
            t.storm.stage === "none"
              ? t.storm.stats.saved + " people helped"
              : "It is out there",
            "Four minutes of storm tonight. The city needs hands.",
            () => {
              if (t.storm.stage !== "none")
                return t.say("Look out of the window.", 3);
              if (t.busy())
                return t.say("Not now. Finish what you are doing.", 3);
              shut();
              t.storm.invite();
            },
          ),
          back,
        ];
      return [
        row(
          "Map",
          "Set a mark",
          "The whole city, and how much is done.",
          () => {
            shut();
            t.screen("map");
          },
        ),
        row("Camera", "Photo", "Stops the world for a picture.", () => {
          shut();
          t.screen("camera");
        }),
        row("Call somebody", "4 people", "", () => (page = "people")),
        row(
          "Work",
          "This week: " + t.week.note,
          "Challenges, races and calls.",
          () => (page = "work"),
        ),
        row(
          "Skills",
          "Level " + t.skill.sum + " of " + skills.length * best,
          "Five things that get better the more you do them.",
          () => (page = "skills"),
        ),
        row(
          "Story",
          t.story.done + " of " + capers.length,
          "Every job so far, its medal, and another try.",
          () => (page = "story"),
        ),
        row(
          "Strangers",
          t.odd.count + " of " + told,
          "Odd people, a treasure map, sights and legends.",
          () => (page = "odd"),
        ),
        row("Put it away", "", "", shut),
      ];
    },
  };
}
