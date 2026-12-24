// Races through rings: three rounds, in the air and on the water, against the
// clock. They start by passing the first ring in the right machine.
import type { Kind } from "./heat";

export type Ring = { x: number; y: number; z: number };
export type Course = {
  name: string;
  kind: Kind;
  gates: Ring[];
  // Radius of a ring, seconds for the medal and what it pays.
  r: number;
  gold: number;
  pay: number;
};
const at = (x: number, y: number, z: number): Ring => ({ x, y, z });
export const courses: Course[] = [
  {
    name: "Island circuit",
    kind: "plane",
    r: 13,
    gold: 54,
    pay: 600,
    gates: [
      at(-1450, 34, -420),
      at(-1330, 48, -560),
      at(-1130, 62, -470),
      at(-1040, 52, -250),
      at(-1080, 40, -20),
      at(-1190, 34, 190),
      at(-1400, 46, 270),
      at(-1580, 60, 130),
      at(-1620, 50, -120),
      at(-1560, 36, -340),
    ],
  },
  {
    name: "Bay dash",
    kind: "boat",
    r: 8,
    gold: 72,
    pay: 450,
    gates: [
      at(-850, -1.5, 160),
      at(-960, -1.5, 60),
      at(-900, -1.5, -110),
      at(-790, -1.5, -250),
      at(-850, -1.5, -430),
      at(-1010, -1.5, -470),
      at(-1120, -1.5, -330),
      at(-1080, -1.5, -150),
      at(-1010, -1.5, 40),
      at(-880, -1.5, 190),
    ],
  },
  {
    name: "Skyline slalom",
    kind: "heli",
    r: 11,
    gold: 88,
    pay: 700,
    gates: [
      // Down the streets between the towers.
      at(-560, 42, 0),
      at(-420, 52, 0),
      at(-300, 60, 0),
      at(-300, 46, 200),
      at(-100, 40, 200),
      at(-100, 62, 0),
      at(0, 70, 0),
      at(0, 50, -100),
      at(-200, 38, -100),
      at(-200, 54, 100),
      at(-480, 44, 100),
    ],
  },
];
export function racing(best: (number | undefined)[]) {
  let run: { i: number; next: number; t: number; idle: number } | undefined;
  return {
    best,
    get run() {
      return run;
    },
    // The rings to show: the next two of a race, or the starts.
    shown(kind?: Kind): (Ring & { r: number; first: boolean })[] {
      if (run) {
        const { gates, r } = courses[run.i];
        return gates
          .slice(run.next, run.next + 2)
          .map((g, i) => ({ ...g, r, first: !i }));
      }
      return courses
        .filter((c) => c.kind === kind)
        .map((c) => ({ ...c.gates[0], r: c.r, first: true }));
    },
    quit() {
      run = undefined;
    },
    // Tells what happened: a start, a ring, or the end with its time.
    step(
      dt: number,
      p: Ring,
      was: Ring,
      kind?: Kind,
    ):
      | { type: "start" | "ring" | "lost" | "done"; i: number; t: number }
      | undefined {
      const through = (g: Ring, r: number) => {
        // The closest point of this step to the middle of the ring.
        const dx = p.x - was.x,
          dy = p.y - was.y,
          dz = p.z - was.z,
          l = dx * dx + dy * dy + dz * dz,
          k = l
            ? Math.max(
                0,
                Math.min(
                  1,
                  ((g.x - was.x) * dx +
                    (g.y - was.y) * dy +
                    (g.z - was.z) * dz) /
                    l,
                ),
              )
            : 1;
        return (
          Math.hypot(
            was.x + dx * k - g.x,
            was.y + dy * k - g.y,
            was.z + dz * k - g.z,
          ) < r
        );
      };
      if (!run) {
        const i = courses.findIndex(
          (c) => c.kind === kind && through(c.gates[0], c.r),
        );
        if (i < 0) return;
        run = { i, next: 1, t: 0, idle: 0 };
        return { type: "start", i, t: 0 };
      }
      const { i } = run,
        c = courses[i];
      run.t += dt;
      run.idle += dt;
      if (kind !== c.kind || run.idle > 40) {
        const { t } = run;
        run = undefined;
        return { type: "lost", i, t };
      }
      if (!through(c.gates[run.next], c.r)) return;
      run.idle = 0;
      if (++run.next < c.gates.length) return { type: "ring", i, t: run.t };
      const { t } = run;
      run = undefined;
      return { type: "done", i, t };
    },
  };
}
