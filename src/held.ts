// The keys and buttons that are down. A tap that is shorter than a frame still
// counts for one frame, so that a slow device does not swallow it.
export class Held extends Set<string> {
  private fresh = new Set<string>();
  private gone = new Set<string>();
  add(key: string) {
    if (!this.has(key)) this.fresh.add(key);
    this.gone.delete(key);
    return super.add(key);
  }
  delete(key: string) {
    if (!this.fresh.has(key)) return super.delete(key);
    this.gone.add(key);
    return true;
  }
  clear() {
    this.fresh.clear();
    this.gone.clear();
    super.clear();
  }
  // The game has looked at the keys.
  seen() {
    this.fresh.clear();
    for (const key of this.gone) super.delete(key);
    this.gone.clear();
  }
}
