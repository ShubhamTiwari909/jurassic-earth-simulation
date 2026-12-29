// How much the police want the player, in one to five stars.
export const steps = [0, 10, 40, 95, 170, 280];
export const starsOf = (heat: number) =>
  steps.reduce((n, need, i) => (i && heat >= need ? i : n), 0);
// Seconds out of sight until a search ends.
export const patience = (stars: number) => 7 + stars * 5;
export class Law {
  heat = 0;
  // Searches end sooner for somebody with friends at the station.
  short = 1;
  // Seconds since anybody in uniform saw the player.
  unseen = 0;
  // Where the search goes on.
  last = { x: 0, z: 0 };
  get stars() {
    return starsOf(this.heat);
  }
  // One deed never adds more than two stars.
  crime(points: number, x: number, z: number) {
    const most = steps[Math.min(5, this.stars + 2)];
    this.heat = Math.min(steps[5] + 40, Math.min(this.heat + points, most));
    this.unseen = 0;
    this.last = { x, z };
  }
  // Gunfire draws the police, but noise alone earns a single star. At
  // that point officers come to talk, not to shoot.
  noise(x: number, z: number) {
    if (this.heat < steps[2] - 2) this.heat += 2;
    this.unseen = 0;
    this.last = { x, z };
  }
  // At least this many stars, for alarms.
  raise(stars: number, x: number, z: number) {
    this.heat = Math.max(this.heat, steps[stars]);
    this.unseen = 0;
    this.last = { x, z };
  }
  // Fewer stars, for bribes and new clothes. The search goes on for the rest.
  soften(n: number) {
    const left = this.stars - n;
    if (left <= 0) this.clear();
    else this.heat = steps[left];
  }
  // At most this many stars.
  ease(stars: number) {
    this.heat = Math.min(this.heat, steps[stars + 1] - 1);
  }
  // Tells when a search ends.
  update(dt: number, seen: boolean, x: number, z: number) {
    if (!this.stars) {
      // Small offences are forgotten.
      this.heat = Math.max(0, this.heat - dt * 0.4);
      return false;
    }
    if (seen) {
      this.unseen = 0;
      this.last = { x, z };
      return false;
    }
    this.unseen += dt;
    if (this.unseen < patience(this.stars) * this.short) return false;
    this.clear();
    return true;
  }
  clear() {
    this.heat = this.unseen = 0;
  }
}
