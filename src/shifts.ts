// Open-ended work: taxi fares and parcel rounds. A shift is never saved.
export type Kind = "taxi" | "courier";
export type Spot = { x: number; z: number };
export type Rider = Spot & {
  vehicle?: number;
  speed?: number;
  impact?: number;
};
export const cab = 7;
const bikes = [2, 3];
export const fits = (kind: Kind, vehicle?: number) =>
  kind === "taxi"
    ? vehicle === cab
    : vehicle !== undefined && bikes.includes(vehicle);
// Pavement beside the streets around the middle of the city.
export const kerbs: Spot[] = [];
for (const road of [-200, -100, 100, 200])
  for (const side of [-9.4, 9.4])
    for (const along of [-233, -167, -133, -67, -33, 33, 67, 133, 167, 233]) {
      kerbs.push({ x: along, z: road + side });
      kerbs.push({ x: road + side, z: along });
    }
// Streets run along a grid, so the way is the sum of both distances.
export const way = (a: Spot, b: Spot) =>
  Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
const away = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const near = 13;
type News = "in" | "paid" | "late" | "dropped" | "bump" | "out" | undefined;
export class Shift {
  phase: "seek" | "carry" = "seek";
  goal: Spot;
  left: number | undefined;
  limit = 1;
  done = 0;
  earned = 0;
  // Pay of the last fare or parcel.
  pay = 0;
  tip = 1;
  over = false;
  private halt = 0;
  private fare = 0;
  constructor(
    readonly kind: Kind,
    at: Spot,
    private random: () => number = Math.random,
  ) {
    this.goal = this.pick(at, kind === "taxi" ? 40 : 90, 260);
  }
  private pick(from: Spot, least: number, most: number) {
    const list = kerbs.filter((k) => {
      const d = way(from, k);
      return d >= least && d <= most;
    });
    // Far outside the centre, work starts at its closest edge.
    if (!list.length)
      return kerbs.reduce((a, b) => (away(b, from) < away(a, from) ? b : a));
    return list[Math.floor(this.random() * list.length)];
  }
  // Later fares leave a little less time.
  private get slack() {
    return Math.max(0.74, 1 - this.done * 0.03);
  }
  step(dt: number, p: Rider): News {
    if (this.over) return;
    if (this.left !== undefined) {
      this.left -= dt;
      if (this.left <= 0) {
        this.over = true;
        return this.kind === "taxi" ? "late" : "out";
      }
    }
    if (!fits(this.kind, p.vehicle)) {
      this.halt = 0;
      return;
    }
    let news: News;
    if (
      this.kind === "taxi" &&
      this.phase === "carry" &&
      (p.impact ?? 0) > 3 &&
      this.tip > 0
    ) {
      this.tip = Math.max(0, this.tip - 0.34);
      news = "bump";
    }
    const reach = away(p, this.goal);
    if (this.kind === "courier") {
      // Parcels are thrown from the saddle.
      if (reach > near) return news;
      const from = { ...this.goal };
      this.done++;
      this.pay = 10 + Math.min(20, this.done * 2);
      this.earned += this.pay;
      this.goal = this.pick(from, 90, 260);
      this.left =
        (this.left ?? 20) + (way(from, this.goal) / 13 + 6) * this.slack;
      this.limit = this.left;
      return "dropped";
    }
    // A rider needs a moment to get in or out.
    this.halt =
      reach < near && Math.abs(p.speed ?? 0) < 1.2 ? this.halt + dt : 0;
    if (this.halt < 1) return news;
    this.halt = 0;
    if (this.phase === "seek") {
      this.phase = "carry";
      this.tip = 1;
      const from = this.goal;
      this.goal = this.pick(from, 150, 460);
      const d = way(from, this.goal);
      this.fare = 12 + d * 0.07;
      this.limit = this.left = (d / 10.5 + 12) * this.slack;
      return "in";
    }
    const spare = this.left! / this.limit;
    this.done++;
    this.pay = Math.round(
      (this.fare + 24 * spare * this.tip) *
        (1 + 0.1 * Math.min(5, this.done - 1)),
    );
    this.earned += this.pay;
    this.phase = "seek";
    this.left = undefined;
    this.goal = this.pick(this.goal, 40, 220);
    return "paid";
  }
  text(p: Rider, touch = false) {
    if (!fits(this.kind, p.vehicle)) {
      const what = this.kind === "taxi" ? "a City cab" : "a motorcycle";
      return (
        "You need " +
        what +
        ". Walk up to one and " +
        (touch ? "tap Drive." : "press E.")
      );
    }
    if (this.kind === "courier")
      return "Ride past the pink light. The parcel flies on its own.";
    return this.phase === "seek"
      ? "A rider is waving. Stop next to them."
      : "Take your rider to the pink light and stop. Bumps cost the tip.";
  }
}
