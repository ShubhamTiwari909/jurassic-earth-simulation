// Train Surfer. Distance runs along a three-track viaduct through the city.
export const spacing = 3.7,
  roof = 3.3,
  car = 12,
  finish = 9300;
export type Item = {
  kind: "train" | "low" | "high" | "ramp" | "coin";
  lane: number;
  at: number;
  len: number;
  // Metres an oncoming train covers for each metre the runner covers.
  k: number;
  y: number;
  taken?: boolean;
};
export const front = (a: Item, d: number) =>
  a.at + (a.k ? (a.at - d) * a.k : 0);
export const paceAt = (d: number) => 15 + Math.min(14, d / 230);

// Every row leaves one lane open. The open lane only moves while both the
// old and the new lane are clear, so a run is always possible.
export function line(random: () => number) {
  const items: Item[] = [],
    path = [{ from: -Infinity, lane: 0 }];
  const until = [0, 0, 0],
    parked = [0, 0, 0];
  let s = 26,
    lane = 0;
  function row() {
    const gap = 27 + paceAt(s) * 0.62,
      old = lane;
    s += gap;
    const open = [lane - 1, lane, lane + 1].filter(
      (l) => Math.abs(l) < 2 && until[l + 1] <= s - 12,
    );
    lane = open[Math.floor(random() * open.length)] ?? lane;
    path.push({ from: s - 11, lane });
    for (const l of [-1, 0, 1]) {
      if (l === lane) continue;
      const a = s + 3 + random() * 4;
      if (until[l + 1] > (l === old ? s : a - 9)) continue;
      const u = random();
      if (u < 0.68) {
        const cars = 2 + Math.floor(random() * 4),
          len = cars * car,
          moving = random() < 0.42 || parked[l + 1] > a;
        const k = moving ? 0.55 : 0;
        items.push({ kind: "train", lane: l, at: a, len, k, y: 0 });
        until[l + 1] = a + len / (1 + k) + 3;
        if (moving) parked[l + 1] = a + len + 110;
        else if (random() < 0.6 && l !== old) {
          items.push({ kind: "ramp", lane: l, at: a - 7, len: 7, k: 0, y: 0 });
          for (let i = 0; i < cars * 3; i++) coin(l, a + 3 + i * 4, roof + 0.7);
        }
      } else if (u < 0.86 && parked[l + 1] <= a) {
        barrier(l, a);
        until[l + 1] = a + 4;
      }
    }
    const at = s + 13;
    const blocked =
      parked[lane + 1] <= at && random() < 0.34 + Math.min(0.34, s / 9000);
    if (blocked) barrier(lane, at);
    const last = items[items.length - 1];
    for (let i = 0; i < 5; i++) {
      const x = s + 4 + i * 4.5;
      const lift =
        blocked && last.kind === "low"
          ? Math.max(0, 1.5 - Math.abs(x - at) * 0.16)
          : 0;
      if (random() < 0.9) coin(lane, x, 0.7 + lift);
    }
    until[lane + 1] = Math.max(until[lane + 1], s);
  }
  const barrier = (l: number, at: number) =>
    items.push({
      kind: random() < 0.55 ? "low" : "high",
      lane: l,
      at,
      len: 0.5,
      k: 0,
      y: 0,
    });
  const coin = (l: number, at: number, y: number) =>
    items.push({ kind: "coin", lane: l, at, len: 0, k: 0, y });
  return {
    items,
    extend(d: number) {
      while (s < d) row();
      // Forget everything well behind the runner.
      let n = 0;
      while (n < items.length && items[n].at + items[n].len < d - 320) n++;
      if (n > 40) items.splice(0, n);
    },
    open(d: number) {
      let l = 0;
      for (const q of path) if (q.from <= d) l = q.lane;
      return l;
    },
  };
}
export function surf(
  random = Math.random,
  cue: (e: string) => void = () => {},
) {
  const rail = line(random);
  const s = {
    d: 0,
    lane: 0,
    side: 0,
    y: 0,
    vy: 0,
    duck: 0,
    speed: paceAt(0),
    lives: 3,
    safe: 0,
    tumble: 0,
    coins: 0,
    roofs: 0,
    grounded: true,
    done: false,
    won: false,
  };
  let previous = 0;
  rail.extend(240);
  function press(key: string) {
    if (s.done || s.tumble > 0) return;
    if (key === "left" || key === "right") {
      const l = Math.max(-1, Math.min(1, s.lane + (key === "left" ? -1 : 1)));
      if (l !== s.lane) {
        previous = s.lane;
        s.lane = l;
      }
    } else if (key === "up" && s.grounded) {
      s.vy = 8.8;
      s.duck = 0;
      s.grounded = false;
      cue("jump");
    } else if (key === "down") {
      s.duck = 0.7;
      if (!s.grounded) s.vy = -17;
    }
  }
  function hit(solid: boolean) {
    if (s.safe > 0) return;
    s.lives--;
    s.safe = 2.4;
    s.tumble = 0.75;
    s.speed *= 0.55;
    cue("hurt");
    if (s.lives <= 0) s.done = true;
    // Roll into the open lane instead of through the train.
    if (solid) s.lane = previous = rail.open(s.d + 4);
  }
  function advance(dt: number) {
    const before = s.d;
    s.d += s.speed * dt;
    const goal = s.lane * spacing,
      move = goal - s.side;
    s.side += Math.sign(move) * Math.min(Math.abs(move), dt * 19);
    s.vy -= 25 * dt;
    s.y += s.vy * dt;
    let floor = 0;
    const tall = s.duck > 0 ? 0.95 : 1.72;
    for (const a of rail.items) {
      if (a.at > s.d + 200) break;
      const f = front(a, s.d);
      if (f > s.d + 2 || f + a.len < s.d - 2) continue;
      const off = Math.abs(s.side - a.lane * spacing);
      if (a.kind === "coin") {
        if (
          !a.taken &&
          Math.abs(a.at - s.d) < 1 &&
          off < 1.3 &&
          Math.abs(s.y + 0.8 - a.y) < 1.4
        ) {
          a.taken = true;
          s.coins++;
          cue("coin");
        }
        continue;
      }
      if (off > 1.5) continue;
      const inside = s.d > f - 0.35 && s.d < f + a.len;
      if (!inside) continue;
      if (a.kind === "ramp") {
        floor = Math.max(floor, (roof * (s.d - f)) / a.len);
      } else if (a.kind === "train") {
        if (s.y > roof - 0.6) floor = Math.max(floor, roof);
        else if (s.safe <= 0) {
          const head = before <= front(a, before) - 0.3;
          if (head || off < 0.8) hit(true);
          else {
            // Brushed the side while changing lanes.
            s.lane = previous;
            s.speed *= 0.86;
            cue("scrape");
          }
        } else if (s.lane === a.lane) s.lane = previous = rail.open(s.d + 4);
      } else if (a.kind === "low" ? s.y < 0.85 : s.y < 2.6 && s.y + tall > 1.2)
        hit(false);
    }
    if (s.y <= floor) {
      s.y = floor;
      s.vy = 0;
      s.grounded = true;
      if (floor === roof) s.roofs += s.speed * dt;
    } else if (s.y > floor + 0.05) s.grounded = false;
  }
  return {
    state: s,
    rail,
    press,
    step(dt: number) {
      if (s.done) return;
      rail.extend(s.d + 240);
      const n = Math.max(1, Math.ceil((s.speed * dt) / 0.3));
      for (let i = 0; i < n && !s.done; i++) advance(dt / n);
      s.duck = Math.max(0, s.duck - dt);
      s.safe = Math.max(0, s.safe - dt);
      s.tumble = Math.max(0, s.tumble - dt);
      s.speed += (paceAt(s.d) - s.speed) * Math.min(1, dt * 0.9);
      if (s.d >= finish) s.done = s.won = true;
    },
    get score() {
      return Math.floor(s.d) + s.coins * 10 + (s.won ? 2000 : 0);
    },
  };
}
