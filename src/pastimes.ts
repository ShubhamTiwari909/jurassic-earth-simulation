// The small games of the city. Each one is a plain set of rules with a clock,
// key presses and a drawing on a flat canvas.
export type Key = "left" | "right" | "up" | "down" | "go";
export type Pen = CanvasRenderingContext2D;
export type Game = {
  size: [number, number];
  // Buttons for touch screens, in order.
  pads: Key[];
  over: boolean;
  score: number;
  press(key: Key): void;
  // Keys that are held down right now.
  step(dt: number, held: Set<Key>): void;
  draw(c: Pen): void;
  // Something happened that deserves a sound.
  events: string[];
};
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const signs: Record<Key, string> = {
  left: "◀",
  right: "▶",
  up: "▲",
  down: "▼",
  go: "●",
};
export const sign = (k: Key) => signs[k];
const text = (
  c: Pen,
  s: string,
  x: number,
  y: number,
  size: number,
  color = "#fff",
  align: CanvasTextAlign = "center",
) => {
  c.font = "700 " + size + "px system-ui, Arial";
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(s, x, y);
};
const slab = (
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  r = 6,
) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};

// Bench press: push when the marker is inside the green zone.
export class Press implements Game {
  size: [number, number] = [520, 120];
  pads: Key[] = ["go"];
  over = false;
  events: string[] = [];
  reps = 0;
  perfect = 0;
  misses = 0;
  time = 0;
  // Height of the bar for the body, 0 on the chest and 1 at the top.
  lift = 0;
  private push = 0;
  private at = 0;
  private middle = 0.5;
  constructor(private random = Math.random) {}
  get score() {
    return this.reps * 10 + this.perfect * 5;
  }
  get width() {
    return 0.3 - this.reps * 0.016;
  }
  // Swings from end to end, faster with every repetition.
  get marker() {
    return 0.5 - 0.5 * Math.cos(this.at);
  }
  press(key: Key) {
    if (key !== "go" || this.over || this.push > 0) return;
    const off = Math.abs(this.marker - this.middle);
    if (off > this.width / 2) {
      this.misses++;
      this.events.push("miss");
      if (this.misses >= 3) this.over = true;
      return;
    }
    this.reps++;
    if (off < this.width / 6) this.perfect++;
    this.events.push(off < this.width / 6 ? "perfect" : "good");
    this.push = 1;
    this.middle = 0.25 + this.random() * 0.5;
    if (this.reps >= 10) this.over = true;
  }
  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    this.at += dt * (2.3 + this.reps * 0.24);
    this.push = Math.max(0, this.push - dt * 1.5);
    this.lift = Math.sin(this.push * Math.PI);
  }
  draw(c: Pen) {
    const [w] = this.size;
    slab(c, 20, 56, w - 40, 30, "#ffffff22", 15);
    const span = w - 40;
    slab(
      c,
      20 + (this.middle - this.width / 2) * span,
      56,
      this.width * span,
      30,
      "#39c46e",
      12,
    );
    slab(
      c,
      20 + (this.middle - this.width / 6) * span,
      56,
      (this.width / 3) * span,
      30,
      "#b9ffcf",
      8,
    );
    slab(c, 17 + this.marker * span, 48, 6, 46, "#fff", 3);
    text(c, this.reps + " / 10", 24, 26, 24, "#fff", "left");
    text(
      c,
      "✕".repeat(this.misses) + "·".repeat(Math.max(0, 3 - this.misses)),
      w - 24,
      26,
      24,
      "#ff8b7a",
      "right",
    );
  }
}

// Treadmill: left and right in turn keep the pace inside a wandering band.
export class Sprint implements Game {
  size: [number, number] = [520, 120];
  pads: Key[] = ["left", "right"];
  over = false;
  events: string[] = [];
  time = 0;
  pace = 0.2;
  metres = 0;
  private good = 0;
  private last?: Key;
  static long = 25;
  get band() {
    return 0.5 + 0.2 * Math.sin(this.time * 0.5 - 0.6) + this.time * 0.006;
  }
  get inside() {
    return Math.abs(this.pace - this.band) < 0.13;
  }
  get score() {
    return Math.round((100 * this.good) / Sprint.long);
  }
  press(key: Key) {
    if (this.over || (key !== "left" && key !== "right")) return;
    // Two steps with the same foot trip you up.
    if (key === this.last) this.pace = Math.max(0, this.pace - 0.05);
    else {
      this.pace = Math.min(1, this.pace + 0.085);
      this.events.push("step");
    }
    this.last = key;
  }
  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    this.pace = Math.max(0, this.pace - dt * (0.16 + this.pace * 0.42));
    this.metres += dt * this.pace * 6;
    if (this.inside) this.good += dt;
    if (this.time >= Sprint.long) this.over = true;
  }
  draw(c: Pen) {
    const [w] = this.size,
      span = w - 40;
    slab(c, 20, 56, span, 30, "#ffffff22", 15);
    slab(
      c,
      20 + (this.band - 0.13) * span,
      56,
      0.26 * span,
      30,
      this.inside ? "#39c46e" : "#2a7d4c",
      12,
    );
    slab(c, 16 + this.pace * span, 48, 8, 46, "#fff", 4);
    text(c, Math.round(this.metres) + " m", 24, 26, 24, "#fff", "left");
    text(
      c,
      Math.ceil(Sprint.long - this.time) + " s",
      w - 24,
      26,
      24,
      "#ffd27a",
      "right",
    );
    text(
      c,
      this.last === "left" ? "▶" : "◀",
      w / 2,
      26,
      28,
      this.pace < this.band ? "#fff" : "#ffffff55",
    );
  }
}

// Punch bag: hit the side that lights up before it fades.
const sides: Key[] = ["left", "right", "up", "down"];
export class Bag implements Game {
  size: [number, number] = [520, 150];
  pads: Key[] = ["left", "up", "down", "right"];
  over = false;
  events: string[] = [];
  time = 0;
  score = 0;
  combo = 0;
  want: Key = "left";
  left = 1.5;
  // Seconds since the last punch, and its side, for the body.
  since = 9;
  hit: Key = "left";
  static long = 30;
  constructor(private random = Math.random) {
    this.next();
  }
  private get limit() {
    return Math.max(0.62, 1.5 - this.time * 0.032);
  }
  private next() {
    const rest = sides.filter((s) => s !== this.want);
    this.want = rest[Math.floor(this.random() * rest.length)];
    this.left = this.limit;
  }
  press(key: Key) {
    if (this.over || key === "go") return;
    this.since = 0;
    this.hit = key;
    if (key === this.want) {
      this.combo++;
      this.score += 5 + Math.min(10, this.combo);
      this.events.push("punch");
      this.next();
    } else {
      this.combo = 0;
      this.events.push("miss");
    }
  }
  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    this.since += dt;
    this.left -= dt;
    if (this.left <= 0) {
      this.combo = 0;
      this.next();
    }
    if (this.time >= Bag.long) this.over = true;
  }
  draw(c: Pen) {
    const [w] = this.size;
    const spots: [Key, number][] = [
      ["left", 0.5 - 0.27],
      ["up", 0.5 - 0.09],
      ["down", 0.5 + 0.09],
      ["right", 0.5 + 0.27],
    ];
    for (const [k, u] of spots) {
      const on = k === this.want;
      slab(c, u * w - 36, 56, 72, 72, on ? "#ff5b3a" : "#ffffff1c", 16);
      if (on)
        slab(
          c,
          u * w - 30,
          118,
          60 * clamp(this.left / this.limit),
          5,
          "#fff",
          2,
        );
      text(c, signs[k], u * w, 90, 34, on ? "#fff" : "#ffffff66");
    }
    text(c, String(this.score), 24, 26, 26, "#fff", "left");
    if (this.combo > 2) text(c, "× " + this.combo, w / 2, 26, 24, "#ffd27a");
    text(
      c,
      Math.ceil(Bag.long - this.time) + " s",
      w - 24,
      26,
      24,
      "#ffd27a",
      "right",
    );
  }
}

// Dance: arrows rise to a line on the beat of the music.
export const lanes: Key[] = ["left", "down", "up", "right"];
export type Note = { beat: number; lane: number; hit?: boolean };
export function chart(random: () => number, beats = 72) {
  const notes: Note[] = [];
  let was = -1;
  for (let b = 4; b < beats; b++) {
    const busy = b < 16 ? 0 : b < 40 ? 0.3 : 0.5;
    const pick = () => {
      let lane = Math.floor(random() * 4);
      if (lane === was) lane = (lane + 1 + Math.floor(random() * 3)) % 4;
      return (was = lane);
    };
    if (b < 12 && b % 2) continue;
    notes.push({ beat: b, lane: pick() });
    if (b % 8 !== 7 && random() < busy)
      notes.push({ beat: b + 0.5, lane: pick() });
  }
  return notes;
}
export class Dance implements Game {
  size: [number, number] = [340, 300];
  pads: Key[] = [...lanes];
  over = false;
  events: string[] = [];
  score = 0;
  combo = 0;
  longest = 0;
  hits = 0;
  time = 0;
  notes: Note[];
  private word = "";
  private wordAt = -9;
  private flash = [-9, -9, -9, -9];
  static bpm = 122;
  constructor(random = Math.random) {
    this.notes = chart(random);
  }
  get beat() {
    return (this.time * Dance.bpm) / 60;
  }
  // The share of notes that were hit.
  get grade() {
    return this.hits / this.notes.length;
  }
  press(key: Key) {
    const lane = lanes.indexOf(key);
    if (lane < 0 || this.over) return;
    this.flash[lane] = this.time;
    const near = this.notes
      .filter((n) => n.lane === lane && n.hit === undefined)
      .find((n) => Math.abs(n.beat - this.beat) * (60 / Dance.bpm) < 0.17);
    if (!near) return;
    const off = Math.abs(near.beat - this.beat) * (60 / Dance.bpm);
    near.hit = true;
    this.hits++;
    this.combo++;
    this.longest = Math.max(this.longest, this.combo);
    this.score += (off < 0.07 ? 100 : 60) + Math.min(50, this.combo * 2);
    this.say(off < 0.07 ? "Perfect" : "Good");
    this.events.push(off < 0.07 ? "perfect" : "good");
  }
  private say(s: string) {
    this.word = s;
    this.wordAt = this.time;
  }
  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    for (const n of this.notes)
      if (
        n.hit === undefined &&
        (this.beat - n.beat) * (60 / Dance.bpm) > 0.17
      ) {
        n.hit = false;
        this.combo = 0;
        this.say("Missed");
      }
    if (this.beat > this.notes.at(-1)!.beat + 3) this.over = true;
  }
  draw(c: Pen) {
    const [w, h] = this.size,
      line = 58,
      colors = ["#ff5fa2", "#54e0d8", "#ffd34d", "#a58bff"];
    const x = (i: number) => w / 2 + (i - 1.5) * 72;
    for (let i = 0; i < 4; i++) {
      const lit = this.time - this.flash[i] < 0.12;
      slab(c, x(i) - 32, 0, 64, h, "#ffffff0c", 8);
      slab(c, x(i) - 29, line - 29, 58, 58, lit ? colors[i] : "#ffffff26", 14);
      text(c, signs[lanes[i]], x(i), line + 2, 32, lit ? "#111" : "#ffffffaa");
    }
    for (const n of this.notes) {
      if (n.hit !== undefined) continue;
      const y = line + (n.beat - this.beat) * 78;
      if (y > h + 30 || y < -30) continue;
      slab(c, x(n.lane) - 27, y - 27, 54, 54, colors[n.lane], 14);
      text(c, signs[lanes[n.lane]], x(n.lane), y + 2, 30, "#14101f");
    }
    if (this.time - this.wordAt < 0.5)
      text(
        c,
        this.word,
        w / 2,
        h * 0.55,
        34,
        this.word === "Missed" ? "#ff8b7a" : "#fff",
      );
    text(c, String(this.score), 10, h - 18, 20, "#fff", "left");
    if (this.combo > 3)
      text(c, "× " + this.combo, w - 10, h - 18, 20, "#ffd27a", "right");
  }
}

// Star Swarm: a ship at the bottom, drifting rows above.
type Dot = { x: number; y: number };
export class Swarm implements Game {
  size: [number, number] = [320, 360];
  pads: Key[] = ["left", "right", "go"];
  over = false;
  events: string[] = [];
  score = 0;
  lives = 3;
  wave = 0;
  x = 160;
  foes: (Dot & { kind: number })[] = [];
  shots: Dot[] = [];
  bombs: Dot[] = [];
  time = 0;
  private way = 1;
  private loaded = 0;
  private safe = 0;
  constructor(private random = Math.random) {
    this.fill();
  }
  private fill() {
    this.wave++;
    this.way = 1;
    this.foes = Array.from({ length: 32 }, (_, i) => ({
      x: 46 + (i % 8) * 30,
      y: 44 + Math.floor(i / 8) * 26 + Math.min(4, this.wave - 1) * 10,
      kind: Math.floor(i / 8),
    }));
  }
  press(key: Key) {
    if (key === "go") this.fire();
  }
  private fire() {
    if (this.over || this.loaded > 0 || this.shots.length > 2) return;
    this.loaded = 0.24;
    this.shots.push({ x: this.x, y: 322 });
    this.events.push("blip");
  }
  step(dt: number, held: Set<Key>) {
    if (this.over) return;
    this.time += dt;
    this.loaded -= dt;
    this.safe -= dt;
    this.x = clamp(
      this.x +
        (Number(held.has("right")) - Number(held.has("left"))) * 190 * dt,
      16,
      304,
    );
    if (held.has("go")) this.fire();
    const quick = 14 + this.wave * 5 + (32 - this.foes.length) * 2.1;
    let turn = false;
    for (const f of this.foes) {
      f.x += this.way * quick * dt;
      if (f.x < 16 || f.x > 304) turn = true;
      if (f.y > 304) this.over = true;
    }
    if (turn) {
      this.way = -this.way;
      for (const f of this.foes) {
        f.y += 9;
        f.x = clamp(f.x, 17, 303);
      }
    }
    if (this.foes.length && this.random() < dt * (0.55 + this.wave * 0.25)) {
      const f = this.foes[Math.floor(this.random() * this.foes.length)];
      this.bombs.push({ x: f.x, y: f.y + 8 });
    }
    for (const s of this.shots) s.y -= 330 * dt;
    for (const b of this.bombs) b.y += (110 + this.wave * 12) * dt;
    this.shots = this.shots.filter((s) => {
      const i = this.foes.findIndex(
        (f) => Math.abs(f.x - s.x) < 12 && Math.abs(f.y - s.y) < 10,
      );
      if (i < 0) return s.y > -8;
      this.score += (4 - this.foes[i].kind) * 10;
      this.foes.splice(i, 1);
      this.events.push("pop");
      return false;
    });
    this.bombs = this.bombs.filter((b) => {
      if (
        this.safe <= 0 &&
        Math.abs(b.x - this.x) < 13 &&
        Math.abs(b.y - 332) < 9
      ) {
        this.lives--;
        this.safe = 1.4;
        this.events.push("crash");
        if (this.lives <= 0) this.over = true;
        return false;
      }
      return b.y < 366;
    });
    if (!this.foes.length) {
      this.score += 100;
      this.bombs = [];
      this.fill();
      this.events.push("win");
    }
  }
  draw(c: Pen) {
    for (let i = 0; i < 40; i++) {
      c.fillStyle = i % 3 ? "#ffffff44" : "#8fc7ff88";
      c.fillRect(
        (i * 97) % 320,
        (i * 61 + this.time * (8 + (i % 4) * 9)) % 360,
        2,
        2,
      );
    }
    const shape = [
      ["..#..#..", ".######.", "##.##.##", "########", "#.#..#.#", "..#..#.."],
      ["#..##..#", "########", "#.####.#", "########", "..#..#..", ".#....#."],
      [".#....#.", "..####..", ".##..##.", "########", "#.####.#", "#......#"],
      ["...##...", "..####..", ".######.", "##.##.##", "########", ".#.##.#."],
    ];
    const beat = Math.floor(this.time * 2) % 2;
    for (const f of this.foes) {
      c.fillStyle = ["#ff5fa2", "#ffd34d", "#62ffd9", "#8fb4ff"][f.kind];
      shape[f.kind].forEach((row, j) =>
        [...row].forEach((s, i) => {
          if (s === "#")
            c.fillRect(
              f.x - 10 + i * 2.5,
              f.y - 8 + j * 2.6 + (j === 5 ? beat : 0),
              2.6,
              2.6,
            );
        }),
      );
    }
    c.fillStyle = "#fff";
    for (const s of this.shots) c.fillRect(s.x - 1.5, s.y - 6, 3, 10);
    c.fillStyle = "#ff8b5a";
    for (const b of this.bombs) c.fillRect(b.x - 2, b.y - 5, 4, 9);
    if (this.safe <= 0 || Math.floor(this.safe * 10) % 2) {
      c.fillStyle = "#62ffd9";
      c.beginPath();
      c.moveTo(this.x, 320);
      c.lineTo(this.x + 13, 340);
      c.lineTo(this.x, 335);
      c.lineTo(this.x - 13, 340);
      c.fill();
    }
    text(c, String(this.score), 10, 14, 15, "#fff", "left");
    text(c, "WAVE " + this.wave, 160, 14, 13, "#8fc7ff");
    text(c, "▲".repeat(this.lives), 310, 14, 14, "#62ffd9", "right");
  }
}

// Brick Lane: keep the ball in play and clear the wall.
export class Bricks implements Game {
  size: [number, number] = [320, 360];
  pads: Key[] = ["left", "right", "go"];
  over = false;
  events: string[] = [];
  score = 0;
  lives = 3;
  level = 1;
  x = 160;
  ball = { x: 160, y: 318, vx: 0, vy: 0 };
  bricks: (Dot & { row: number })[] = [];
  constructor(private random = Math.random) {
    this.build();
  }
  private build() {
    this.bricks = Array.from({ length: 48 }, (_, i) => ({
      x: 26 + (i % 8) * 38.4,
      y: 48 + Math.floor(i / 8) * 17,
      row: Math.floor(i / 8),
    }));
    this.serve();
  }
  private serve() {
    this.ball = { x: this.x, y: 318, vx: 0, vy: 0 };
  }
  get waiting() {
    return !this.ball.vy;
  }
  press(key: Key) {
    if (key !== "go" || !this.waiting || this.over) return;
    const v = 200 + this.level * 25;
    this.ball.vx = v * (this.random() < 0.5 ? -0.42 : 0.42);
    this.ball.vy = -v * 0.9;
    this.events.push("blip");
  }
  step(dt: number, held: Set<Key>) {
    if (this.over) return;
    this.x = clamp(
      this.x +
        (Number(held.has("right")) - Number(held.has("left"))) * 300 * dt,
      32,
      288,
    );
    const b = this.ball;
    if (this.waiting) {
      b.x = this.x;
      return;
    }
    // Small steps, so that a fast ball never skips a brick.
    const n = Math.ceil((dt * Math.hypot(b.vx, b.vy)) / 4);
    for (let i = 0; i < n; i++) {
      b.x += (b.vx * dt) / n;
      b.y += (b.vy * dt) / n;
      if ((b.x < 6 && b.vx < 0) || (b.x > 314 && b.vx > 0)) {
        b.vx = -b.vx;
        this.events.push("tock");
      }
      if (b.y < 30 && b.vy < 0) b.vy = -b.vy;
      if (b.vy > 0 && Math.abs(b.y - 326) < 5 && Math.abs(b.x - this.x) < 34) {
        const v = Math.min(420, Math.hypot(b.vx, b.vy) * 1.02),
          a = ((b.x - this.x) / 34) * 1.05;
        b.vx = v * Math.sin(a);
        b.vy = -v * Math.cos(a);
        this.events.push("tock");
      }
      const at = this.bricks.findIndex(
        (k) => Math.abs(k.x - b.x) < 22 && Math.abs(k.y - b.y) < 11,
      );
      if (at >= 0) {
        const k = this.bricks[at];
        if (Math.abs(k.x - b.x) / 18 > Math.abs(k.y - b.y) / 7)
          b.vx = Math.abs(b.vx) * Math.sign(b.x - k.x || 1);
        else b.vy = Math.abs(b.vy) * Math.sign(b.y - k.y || 1);
        this.bricks.splice(at, 1);
        this.score += (6 - k.row) * 10;
        this.events.push("pop");
      }
      if (b.y > 366) {
        this.lives--;
        this.events.push("crash");
        if (this.lives <= 0) this.over = true;
        else this.serve();
        return;
      }
    }
    if (!this.bricks.length) {
      this.level++;
      this.score += 200;
      this.build();
      this.events.push("win");
    }
  }
  draw(c: Pen) {
    const colors = [
      "#ff5f6d",
      "#ff9a4d",
      "#ffd34d",
      "#6be38a",
      "#54c7ff",
      "#a58bff",
    ];
    for (const k of this.bricks)
      slab(c, k.x - 17.5, k.y - 7, 35, 14, colors[k.row], 3);
    slab(c, this.x - 30, 322, 60, 9, "#fff", 4);
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(this.ball.x, this.ball.y, 5, 0, 7);
    c.fill();
    text(c, String(this.score), 10, 14, 15, "#fff", "left");
    text(c, "LEVEL " + this.level, 160, 14, 13, "#8fc7ff");
    text(c, "●".repeat(this.lives), 310, 14, 14, "#ffd34d", "right");
    if (this.waiting && !this.over)
      text(c, "● to serve", 160, 230, 20, "#ffffffaa");
  }
}

// Neon Snake on a grid of 20 by 20.
export class Snake implements Game {
  size: [number, number] = [320, 344];
  pads: Key[] = ["left", "up", "down", "right"];
  over = false;
  events: string[] = [];
  body: Dot[] = [
    { x: 8, y: 10 },
    { x: 7, y: 10 },
    { x: 6, y: 10 },
  ];
  food: Dot = { x: 14, y: 10 };
  private way: Dot = { x: 1, y: 0 };
  private turns: Dot[] = [];
  private wait = 0;
  constructor(private random = Math.random) {}
  get score() {
    return (this.body.length - 3) * 10;
  }
  press(key: Key) {
    const to = {
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      go: undefined,
    }[key];
    const from = this.turns.at(-1) ?? this.way;
    // A snake cannot turn back into itself.
    if (!to || this.turns.length > 1 || to.x === -from.x || to.y === -from.y)
      return;
    this.turns.push(to);
  }
  step(dt: number) {
    if (this.over) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait += Math.max(0.065, 0.15 - this.body.length * 0.002);
    this.way = this.turns.shift() ?? this.way;
    const head = {
      x: this.body[0].x + this.way.x,
      y: this.body[0].y + this.way.y,
    };
    const eats = head.x === this.food.x && head.y === this.food.y,
      rest = eats ? this.body : this.body.slice(0, -1);
    if (
      head.x < 0 ||
      head.y < 0 ||
      head.x > 19 ||
      head.y > 19 ||
      rest.some((b) => b.x === head.x && b.y === head.y)
    ) {
      this.over = true;
      this.events.push("crash");
      return;
    }
    this.body = [head, ...rest];
    if (!eats) return;
    this.events.push("pop");
    const free: Dot[] = [];
    for (let i = 0; i < 400; i++) {
      const d = { x: i % 20, y: Math.floor(i / 20) };
      if (!this.body.some((b) => b.x === d.x && b.y === d.y)) free.push(d);
    }
    if (!free.length) this.over = true;
    else this.food = free[Math.floor(this.random() * free.length)];
  }
  draw(c: Pen) {
    c.strokeStyle = "#ffffff0d";
    c.lineWidth = 1;
    for (let i = 0; i <= 20; i++) {
      c.beginPath();
      c.moveTo(i * 16, 24);
      c.lineTo(i * 16, 344);
      c.moveTo(0, 24 + i * 16);
      c.lineTo(320, 24 + i * 16);
      c.stroke();
    }
    this.body.forEach((b, i) =>
      slab(
        c,
        b.x * 16 + 1,
        b.y * 16 + 25,
        14,
        14,
        i ? "hsl(" + (160 + i * 4) + " 90% 60%)" : "#fff",
        4,
      ),
    );
    slab(c, this.food.x * 16 + 2, this.food.y * 16 + 26, 12, 12, "#ff5fa2", 6);
    text(c, String(this.score), 10, 13, 15, "#fff", "left");
  }
}

// Trolley dash: find the goods on the list, then come back to the till.
export class Dash {
  left = 70;
  over = false;
  won = false;
  got: boolean[];
  constructor(
    public list: { name: string; u: number; v: number }[],
    private till: { u: number; v: number },
  ) {
    this.got = list.map(() => false);
  }
  get done() {
    return this.got.every(Boolean);
  }
  get score() {
    return this.won ? 100 + Math.ceil(this.left) * 5 : 0;
  }
  // Returns the name of whatever was just picked up.
  step(dt: number, u: number, v: number) {
    if (this.over) return;
    this.left = Math.max(0, this.left - dt);
    if (!this.left) {
      this.over = true;
      return;
    }
    const i = this.list.findIndex(
      (g, k) => !this.got[k] && Math.hypot(g.u - u, g.v - v) < 1.6,
    );
    if (i >= 0) {
      this.got[i] = true;
      return this.list[i].name;
    }
    if (this.done && Math.hypot(this.till.u - u, this.till.v - v) < 1.9)
      this.over = this.won = true;
  }
}
export function pick<T>(from: readonly T[], n: number, random = Math.random) {
  const rest = [...from],
    out: T[] = [];
  while (out.length < n && rest.length)
    out.push(rest.splice(Math.floor(random() * rest.length), 1)[0]);
  return out;
}

// The target range. Boards stand up in the lanes, some of them slide.
export type Board = {
  u: number;
  v: number;
  y: number;
  // Radius of the outer ring.
  r: number;
  slide: number;
  born: number;
  life: number;
  down?: number;
};
export const rings = [10, 8, 6, 4];
export class Gallery {
  time = 0;
  left = 30;
  over = false;
  score = 0;
  shots = 0;
  hits = 0;
  bulls = 0;
  boards: Board[] = [];
  private wait = 0;
  constructor(private random = Math.random) {}
  where(b: Board) {
    return b.u + (b.slide ? Math.sin((this.time - b.born) * 1.5) * b.slide : 0);
  }
  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    this.left = Math.max(0, this.left - dt);
    this.boards = this.boards.filter((b) =>
      b.down === undefined
        ? this.time - b.born < b.life
        : this.time - b.down < 0.35,
    );
    this.wait -= dt;
    if (this.wait <= 0 && this.boards.length < 4) {
      const far = Math.floor(this.random() * 3),
        lane = Math.floor(this.random() * 4);
      if (
        !this.boards.some(
          (b) =>
            Math.abs(b.u - (lane * 5.37 - 8.05)) < 2 && b.v === -5 - far * 5,
        )
      ) {
        this.boards.push({
          u: lane * 5.37 - 8.05 + (this.random() - 0.5) * 1.4,
          v: -5 - far * 5,
          y: 1.35 + this.random() * 0.6,
          r: 0.42 + far * 0.06,
          slide: this.time > 8 && this.random() < 0.45 ? 1.1 : 0,
          born: this.time,
          life: 4 - Math.min(1.6, this.time * 0.05),
        });
        this.wait = Math.max(0.35, 1 - this.time * 0.02);
      }
    }
    if (!this.left) this.over = true;
  }
  // One pellet along a line. Returns the points and where it went in.
  shoot(
    from: { u: number; v: number; y: number },
    to: { u: number; v: number; y: number },
  ) {
    let best:
      | { board: Board; u: number; y: number; v: number; points: number }
      | undefined;
    if (to.v >= -0.02) return;
    for (const b of this.boards) {
      if (b.down !== undefined) continue;
      const k = (b.v - from.v) / to.v;
      if (k < 0) continue;
      const u = from.u + to.u * k,
        y = from.y + to.y * k,
        off = Math.hypot(u - this.where(b), y - b.y) / b.r;
      if (off > 1 || (best && best.v > b.v)) continue;
      best = {
        board: b,
        u,
        y,
        v: b.v,
        points: rings[Math.min(3, Math.floor(off * 4))],
      };
    }
    return best;
  }
  // Take a board down after all pellets of one shot are counted.
  count(hits: { board: Board; points: number }[]) {
    this.shots++;
    const by = new Map<Board, number>();
    for (const h of hits)
      by.set(h.board, Math.max(by.get(h.board) ?? 0, h.points));
    for (const [b, points] of by) {
      b.down = this.time;
      this.hits++;
      if (points === 10) this.bulls++;
      this.score += points * (b.slide ? 2 : 1) + Math.round(-b.v / 5);
    }
    return by.size;
  }
}
