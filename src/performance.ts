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
  // Limit full-resolution render targets on high-DPI touch displays. Keep
  // fixedQuality runs reproducible and apply feedback after the pixel cap.
  ratio(
    profile: ReturnType<typeof import("./quality").settings>,
    touch: boolean,
    width: number,
    height: number,
    dpr: number,
  ) {
    const requested =
      profile.tier === "ultra"
        ? Math.max(1.25, Math.min(2, dpr))
        : Math.min(profile.ratio, dpr);
    const pixels = {
      low: 650000,
      medium: 1100000,
      high: 1500000,
      ultra: 2100000,
    }[profile.tier];
    const base =
      touch && !this.locked
        ? Math.min(requested, Math.sqrt(pixels / Math.max(1, width * height)))
        : requested;
    return Math.max(Math.min(base, 0.5), base * this.scale);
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
      if (this.fps < this.target * 0.45) {
        this.scale = Math.max(0.65, this.scale - 0.2);
        this.slow = 0;
      } else if (this.slow >= 2) {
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
