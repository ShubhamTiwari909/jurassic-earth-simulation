// Sample several windows before increasing resolution to avoid oscillating.
export class FrameBudget {
  scale = 1;
  fps = 0;
  private elapsed = 0;
  private count = 0;
  private fast = 0;
  private slow = 0;
  constructor(
    private target = 0,
    private locked = false,
  ) {}
  reset(target: number) {
    this.target = target;
    this.scale = 1;
    this.fast = this.slow = this.elapsed = this.count = 0;
  }
  sample(dt: number) {
    if (dt <= 0 || dt >= 5) return false;
    this.count++;
    this.elapsed += dt;
    if (this.elapsed < 1) return false;
    this.fps = Math.round((10 * this.count) / this.elapsed) / 10;
    this.elapsed = this.count = 0;
    const before = this.scale;
    if (this.locked) return false;
    if (this.target) {
      this.slow = this.fps < this.target * 0.84 ? this.slow + 1 : 0;
      this.fast = this.fps >= this.target * 0.97 ? this.fast + 1 : 0;
      if (this.slow >= 2) {
        this.scale = Math.max(0.65, this.scale - 0.1);
        this.slow = 0;
      }
      if (this.fast >= 10) {
        this.scale = Math.min(1, this.scale + 0.05);
        this.fast = 0;
      }
      return this.scale !== before;
    }
    this.fast = this.fps >= 50 ? this.fast + 1 : 0;
    if (this.fps < 26) this.scale = Math.max(0.65, this.scale - 0.1);
    if (this.fast >= 3) {
      this.scale = Math.min(1, this.scale + 0.05);
      this.fast = 0;
    }
    return before !== this.scale;
  }
}
