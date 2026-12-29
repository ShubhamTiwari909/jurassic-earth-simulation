import { keyed } from "./prefs";
import { homes, rider, resident, radius } from "./bond";
import type { Pose } from "./navigation";

function gap(p: Pose, i: number) {
  const a = resident(p, i);
  return Math.hypot(p.x - a.x, p.z - a.z) - radius(i) - radius(rider(p));
}

// A practice bout lives only for this ride. No damage to health or trust.
export class Spar {
  foe = -1;
  stamina = 100;
  rival = 100;
  counter = 0;
  strike = -Infinity;
  guard = -Infinity;
  hit = -Infinity;
  result = "";
  until = 0;
  get active() {
    return this.foe >= 0;
  }
  action(p: Pose) {
    const self = rider(p);
    if (self < 0 || p.time < this.until) return;
    if (this.active)
      return {
        label:
          p.time - this.guard < 0.65
            ? "Blocking"
            : p.time - this.strike < 0.75
              ? "Recovering"
              : "Strike",
        run: () => {
          if (
            p.time - this.strike < 0.75 ||
            p.time - this.guard < 0.65 ||
            gap(p, this.foe) > 2.3
          )
            return;
          this.strike = p.time;
          this.rival -= 20;
          if (this.rival <= 0) this.finish(p, "You win!");
        },
      };
    let target = -1,
      best = 2.25;
    homes.forEach((_, i) => {
      if (i === self) return;
      const d = gap(p, i);
      if (d < best) {
        target = i;
        best = d;
      }
    });
    if (target < 0) return;
    return {
      label: "Spar with " + homes[target].name,
      run: () => {
        this.foe = target;
        this.counter = p.time + 1.9;
        this.stamina = this.rival = 100;
        this.strike = this.guard = this.hit = -Infinity;
        this.result = "";
      },
    };
  }
  block(t: number) {
    if (this.active && t - this.guard > 1.1 && t - this.strike > 0.28)
      this.guard = t;
  }
  private finish(p: Pose, text: string) {
    this.result = text;
    this.until = p.time + 3;
    this.foe = -1;
  }
  tick(p: Pose) {
    if (!this.active) return;
    if (rider(p) < 0 || gap(p, this.foe) > 2.3)
      return this.finish(p, "Spar ended");
    if (p.time < this.counter) return;
    this.counter = p.time + 1.9;
    this.hit = p.time;
    if (p.time - this.guard > 0.65)
      this.stamina = Math.max(0, this.stamina - 34);
    if (!this.stamina) this.finish(p, homes[this.foe].name + " wins");
  }
  status(t: number, touch: boolean) {
    if (!this.active) return t < this.until ? this.result : "";
    const cue =
      t - this.guard < 0.65
        ? "Blocking"
        : this.counter - t < 0.6
          ? touch
            ? "Block now!"
            : keyed("Space · Block now!")
          : "Sparring";
    return (
      "You " +
      this.stamina +
      " · " +
      homes[this.foe].name +
      " " +
      this.rival +
      " · " +
      cue
    );
  }
}
