import { keyed } from "./prefs";
import { tyreSmoke } from "./tyre-smoke";
import * as T from "three";
import { record, type Setup, type Stage } from "./arcade";
import { cameraDistance, models } from "./driving";
import {
  circuits,
  drifting,
  events,
  flair,
  ghostAt,
  medalOf,
  medals,
  race,
  readBest,
} from "./race";
import { drivers, levels } from "./rivals";
import { runtime } from "./runtime";
import { build } from "./vehicles";

const clock = (t: number) =>
  Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0");
const starts = [110, 478, 726];
// Colours for the player's own car. The first keeps the factory paint.
export const coats: [string, number | undefined][] = [
  ["Factory", undefined],
  ["Crimson", 0xb3122a],
  ["Sunburst", 0xff8a1f],
  ["Lime", 0x9be22d],
  ["Ice", 0xa9e4ff],
  ["Midnight", 0x16224f],
  ["Hot pink", 0xff3f9f],
  ["Pearl", 0xf2eee4],
  ["Stealth", 0x17191c],
];
const place = (n: number) => n + (["st", "nd", "rd"][n - 1] ?? "th");
const css = (n: number) => "#" + n.toString(16).padStart(6, "0");
// Everything but the bus. The first four keep their places in old saves.
export const racers = models.map((_, i) => i).filter((i) => i !== 4);
export function raceStage({ low, reduced, cue }: Setup): Stage {
  const env = runtime("city", true),
    { scene } = env;
  const smoke = tyreSmoke(scene);
  let game = race(0, 0),
    time = starts[0],
    pick = [0, 0, 0, 0, 0, 0],
    saved = "",
    heading = 0,
    lost = 0;
  // The player's car, one for each model and colour that was tried.
  const cars = new Map<string, ReturnType<typeof build>>();
  function own() {
    const key = pick[1] + "-" + pick[5];
    let made = cars.get(key);
    if (!made) {
      made = build(pick[1], coats[pick[5]]?.[1]);
      if (made.rider) made.rider.visible = true;
      scene.add(made.root);
      cars.set(key, made);
    }
    return made;
  }
  // Rivals race the player's own model in their own colours.
  const grid = new Map<string, ReturnType<typeof build>>();
  function opponent(id: number) {
    const key = pick[1] + "-" + id;
    let made = grid.get(key);
    if (!made) {
      made = build(pick[1], drivers[id].paint);
      if (made.rider) made.rider.visible = true;
      scene.add(made.root);
      grid.set(key, made);
    }
    return made;
  }
  const film = new T.MeshBasicMaterial({
    color: 0x7fe9ff,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  const ghosts = models.map((_, i) => {
    let made: T.Group | undefined;
    return () => {
      if (!made) {
        made = build(i).root;
        made.traverse((o) => {
          if (!(o instanceof T.Mesh)) return;
          o.material = film;
          o.castShadow = false;
          if (o instanceof T.InstancedMesh) o.instanceColor = null;
        });
        scene.add(made);
      }
      return made;
    };
  });
  const glow = [0xffcf5c, 0x7fe9ff].map(
    (color) => new T.MeshBasicMaterial({ color, transparent: true }),
  );
  glow[1].opacity = 0.4;
  const post = new T.CylinderGeometry(0.26, 0.26, 7, 8).translate(0, 3.5, 0),
    beam = new T.BoxGeometry(17, 0.9, 0.4).translate(0, 7, 0);
  // A tall shaft of light marks the next corner from streets away.
  const column = new T.CylinderGeometry(0.7, 0.7, 70, 12, 1, true).translate(
      0,
      42,
      0,
    ),
    haze = glow.map((m, i) => {
      const c = m.clone();
      c.opacity = i ? 0.1 : 0.3;
      c.depthWrite = false;
      return c;
    });
  const portals = Array.from({ length: 2 }, (_, i) => {
    const g = new T.Group();
    for (const s of [-1, 1]) {
      const m = new T.Mesh(post, glow[i]);
      m.position.x = s * 8.4;
      g.add(m);
    }
    g.add(new T.Mesh(beam, glow[i]), new T.Mesh(column, haze[i]));
    scene.add(g);
    return g;
  });
  // Painted chevrons lead through each corner.
  const shape = new T.Shape();
  for (const [x, y] of [
    [0, 2.6],
    [2.3, -0.2],
    [2.3, -2.2],
    [0, 0.7],
    [-2.3, -2.2],
    [-2.3, -0.2],
  ])
    shape.lineTo(x, y);
  const chevron = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const paint = new T.MeshBasicMaterial({
    color: 0xff7a12,
    transparent: true,
    opacity: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const arrows = new T.InstancedMesh(chevron, paint, 400),
    o = new T.Object3D();
  arrows.frustumCulled = false;
  scene.add(arrows);
  function lay() {
    let n = 0;
    const { nodes } = game.track;
    nodes.forEach((a, i) => {
      const b = nodes[(i + 1) % nodes.length],
        d = Math.hypot(b.x - a.x, b.z - a.z);
      for (let s = 16; s < d - 12 && n < 400; s += 14) {
        o.position.set(
          a.x + ((b.x - a.x) * s) / d,
          0.32,
          a.z + ((b.z - a.z) * s) / d,
        );
        o.rotation.y = Math.atan2(a.x - b.x, a.z - b.z);
        o.updateMatrix();
        arrows.setMatrixAt(n++, o.matrix);
      }
    });
    arrows.count = n;
    arrows.instanceMatrix.needsUpdate = true;
  }
  const key = () => "wb-race-" + circuits[pick[0]].key + "-" + pick[1];
  function fresh(choice: number[]) {
    pick = [...choice];
    pick[1] = racers[choice[1]];
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key());
    } catch {}
    saved = raw ?? "";
    game = race(
      pick[0],
      pick[1],
      readBest(raw),
      cue,
      levels[pick[3]] ? pick[3] : undefined,
      pick[4],
    );
    time = starts[pick[2]];
    heading = game.state.yaw;
    lay();
  }
  return {
    scene,
    options: [
      { name: "Circuit", values: circuits.map((c) => c.name) },
      { name: "Vehicle", values: racers.map((i) => models[i].name) },
      { name: "Time", values: ["Day", "Sunset", "Night"] },
      { name: "Rivals", values: [...levels.map((l) => l.name), "Solo"] },
      { name: "Event", values: [...events] },
      {
        name: "Paint",
        values: coats.map(([name]) => name),
        colors: coats.map(([, c]) =>
          c === undefined
            ? "conic-gradient(#e8a020, #c1d4d9, #2b6cb0, #e8a020)"
            : css(c),
        ),
      },
    ],
    prepare(choice) {
      fresh(choice);
      env.stream(game.state.x, game.state.z, low, true);
      return env.pending === 0;
    },
    start: fresh,
    press(k) {
      if (k === "reset") game.recover();
    },
    step(dt, input) {
      time += dt;
      const s = game.state;
      game.step(
        dt,
        input.forward,
        input.right,
        input.hold,
        env.blocks,
        env.weather.wet,
        input.boost,
      );
      smoke.step(dt, s, pick[1], s.v.skid);
      // Offer a reset when the car sits still against something.
      lost =
        s.count <= 0 && !s.done && Math.abs(s.v.speed) < 1.5 ? lost + dt : 0;
      if (s.fresh) {
        s.fresh = false;
        saved = JSON.stringify(s.best);
        try {
          localStorage.setItem(key(), saved);
        } catch {}
      }
    },
    draw(camera, dt, playing) {
      const s = game.state;
      env.stream(s.x, s.z, low);
      const others = [...(game.rivals?.cars ?? [])].sort(
        (a, b) =>
          Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z),
      );
      env.headlights = [s, ...others].map(({ x, z, yaw }) => ({
        x,
        z,
        yaw,
        d: models[pick[1]].d,
      }));
      env.update(time, s.x, s.z, low, undefined, undefined, 0, reduced);
      const mine = own();
      for (const a of cars.values()) a.root.visible = a === mine;
      mine.root.position.set(s.x, 0, s.z);
      mine.root.rotation.y = s.yaw;
      mine.jet.visible = s.v.boosting;
      mine.body.rotation.set(s.v.pitch, 0, s.v.lean);
      for (const w of mine.wheels) w.rotation.x = s.v.spin;
      for (const a of grid.values()) a.root.visible = false;
      for (const r of others) {
        const a = opponent(r.id);
        a.root.visible = Math.hypot(r.x - s.x, r.z - s.z) < (low ? 260 : 420);
        a.root.position.set(r.x, 0, r.z);
        a.root.rotation.y = r.yaw;
        a.body.rotation.set(r.v.pitch, 0, r.v.lean);
        for (const w of a.wheels) w.rotation.x = r.v.spin;
      }
      // The ghost of the best lap keeps solo drivers company.
      const chase =
        !game.rivals && pick[4] !== 2 && s.best && s.count <= 0 && !s.done;
      ghosts.forEach((get, i) => {
        if (i !== pick[1] || !chase) {
          if (scene.userData["ghost" + i]) get().visible = false;
          return;
        }
        scene.userData["ghost" + i] = true;
        const q = ghostAt(s.best!.trace, s.time),
          g = get();
        g.visible = Math.hypot(q.x - s.x, q.z - s.z) > 3;
        g.position.set(q.x, 0, q.z);
        g.rotation.y = q.yaw;
      });
      portals.forEach((g, i) => {
        const q = game.track.gates[(s.gate + i) % game.track.gates.length];
        g.visible = !s.done;
        g.position.set(q.x, 0, q.z);
        g.rotation.y = q.face;
      });
      const turn = s.yaw - s.v.slip * 0.6 - heading;
      heading += playing
        ? Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6)
        : turn;
      const back = Math.max(
        3.4,
        cameraDistance(
          { x: s.x, z: s.z, yaw: heading },
          pick[1] === 2 || pick[1] === 3 ? 5.6 : 7.4,
          env.blocks,
        ),
      );
      camera.position.set(
        s.x + Math.sin(heading) * back,
        2.7,
        s.z + Math.cos(heading) * back,
      );
      camera.rotation.set(-0.13, heading, 0, "YXZ");
      const fov = reduced ? 67 : 64 + Math.abs(s.v.speed) * 0.24;
      if (Math.abs(fov - camera.fov) > 0.05) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    },
    hud() {
      const s = game.state;
      const cars = game.rivals?.cars.length;
      if (pick[4] === 2) {
        const now = Math.round(s.drift),
          next = [...medals].reverse().find(([n]) => n > now);
        return {
          nitro: !s.done ? s.v : undefined,
          left:
            now +
            " points · " +
            Math.max(0, Math.ceil(drifting - s.total)) +
            " s · " +
            (next ? next[1] + " at " + next[0] : "Gold secured") +
            " · " +
            Math.round(Math.abs(s.v.speed) * 3.6) +
            " km/h",
          message:
            s.count > 0
              ? String(Math.ceil(s.count))
              : s.done
                ? "Time"
                : s.chain > 15
                  ? "Drift " +
                    Math.round(s.chain) +
                    (flair(s.chain) > 1 ? " ×" + flair(s.chain) : "")
                  : lost > 3
                    ? keyed("R · Return to the last gate")
                    : "",
        };
      }
      return {
        nitro: !s.done ? s.v : undefined,
        left:
          (cars
            ? place(game.order().indexOf(undefined) + 1) +
              " of " +
              (cars + 1) +
              " · "
            : "") +
          Math.round(Math.abs(s.v.speed) * 3.6) +
          " km/h · Lap " +
          Math.min(game.laps, s.lap + 1) +
          " / " +
          game.laps +
          " · " +
          clock(s.time) +
          (s.best && !cars ? " · Best " + clock(s.best.lap) : "") +
          " · Drift " +
          s.drift,
        message:
          s.count > 0
            ? String(Math.ceil(s.count))
            : s.done
              ? s.knocked
                ? "Knocked out"
                : "Finish"
              : s.outAge < 2.6 && s.outs.length
                ? s.outs.at(-1) + " is out"
                : s.chain > 15
                  ? "Drift " + Math.round(s.chain)
                  : lost > 3
                    ? keyed("R · Return to the last gate")
                    : s.lap && s.time < 2.5
                      ? "Lap " + clock(s.laps[s.lap - 1])
                      : "",
      };
    },
    motor() {
      return { model: pick[1], v: game.state.v };
    },
    radar() {
      const s = game.state,
        q = game.track.gates[s.gate];
      return {
        id: "city",
        p: s,
        yaw: s.yaw,
        pins: [
          { x: q.x, z: q.z, color: "#ffcf5c" },
          ...(game.rivals?.cars ?? []).map((r) => ({
            x: r.x,
            z: r.z,
            color: css(r.paint),
          })),
        ],
      };
    },
    result() {
      const s = game.state;
      if (!s.done) return;
      if (pick[4] === 2) {
        const top = record(key() + "-event", s.drift),
          medal = medalOf(s.drift);
        return {
          title: s.drift + " points" + (medal ? " · " + medal : ""),
          lines: [
            "Longest chain " + s.longest + " · Your best " + top.best,
            medals.map(([n, name]) => name + " " + n).join(" · "),
          ],
          medal: medal === "Gold" ? 26 : undefined,
        };
      }
      if (pick[4] === 1) {
        const left = game.rivals!.cars.length + 1,
          top = record(
            "wb-knock-" +
              circuits[pick[0]].key +
              "-" +
              (levels[pick[3]] ?? levels[1]).name,
            left,
            true,
          );
        return {
          title: s.knocked
            ? "Knocked out · " + place(left) + " place"
            : "Last car standing",
          lines: [
            s.outs.length
              ? "Out: " +
                s.outs.map((n, i) => n + " in lap " + (i + 1)).join(" · ")
              : "Nobody left before you",
            "Best finish " + place(top.best),
          ],
          medal: s.knocked ? undefined : 25,
        };
      }
      const run = record(key() + "-total", s.total, true),
        style = record(key() + "-drift", s.drift);
      const order = game.rivals && game.order(),
        spot = order ? order.indexOf(undefined) + 1 : 0,
        rank =
          order && record(key() + "-place-" + levels[pick[3]].name, spot, true);
      return {
        title:
          (order
            ? spot === 1
              ? "You won in "
              : place(spot) + " place in "
            : "Finished in ") + clock(s.total),
        lines: [
          ...(order && rank
            ? [
                game.standings(),
                levels[pick[3]].name +
                  " rivals · Best finish " +
                  place(rank.best),
              ]
            : []),
          "Laps " + s.laps.map(clock).join(" · "),
          "Best race " + clock(run.best) + " · Best lap " + clock(s.best!.lap),
          "Drift " +
            s.drift +
            " points · longest " +
            s.longest +
            " · record " +
            style.best,
        ],
        medal: 16,
      };
    },
    info: () => ({
      x: game.state.x,
      z: game.state.z,
      yaw: game.state.yaw,
      speed: game.state.v.speed,
      gate: game.state.gate,
      lap: game.state.lap,
      drift: game.state.drift,
      count: game.state.count,
      place: game.order().indexOf(undefined) + 1,
      rivals: (game.rivals?.cars ?? []).map(({ name, x, z, lap, v }) => ({
        name,
        x,
        z,
        lap,
        speed: v.speed,
      })),
    }),
    dispose() {
      smoke.dispose();
      env.dispose();
      for (const g of [post, beam, column, chevron]) g.dispose();
      for (const m of [film, paint, ...glow, ...haze]) m.dispose();
      arrows.dispose();
    },
  };
}
