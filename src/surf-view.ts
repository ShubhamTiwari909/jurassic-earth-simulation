import * as T from "three";
import { record, type Setup, type Stage } from "./arcade";
import { parts } from "./parts";
import { person } from "./runner-rig";
import { runtime } from "./runtime";
import { finish, front, roof, spacing, surf, car } from "./surf";

const axis = 1200,
  origin = -4650,
  deck = 7.2;
const starts = [110, 478, 726];
export function surfStage({ low, reduced, cue }: Setup): Stage {
  const env = runtime("city", true),
    { scene } = env;
  let game = surf(),
    time = starts[0],
    pick = [0],
    phase = 0;
  const player = person(scene);
  // Repeating hundred-metre lengths of viaduct.
  const spans = Array.from({ length: 6 }, () => {
    const g = new T.Group(),
      b = parts(g);
    b.box(0, deck - 0.62, 0, 100, 0.7, 13.6, 0x59646b);
    b.box(0, deck - 1.4, 0, 100, 0.9, 6, 0x3b464d);
    for (const s of [-1, 1]) {
      b.box(0, deck - 0.05, s * 6.7, 100, 0.55, 0.3, 0xd6cfc1);
      b.box(0, deck + 0.3, s * 6.7, 100, 0.08, 0.36, 0xf5b044);
    }
    for (const l of [-1, 0, 1]) {
      for (const s of [-1, 1])
        b.box(0, deck - 0.2, l * spacing + s * 0.74, 100, 0.13, 0.09, 0xa9b4ba);
      for (let x = -49; x < 50; x += 2)
        b.box(x, deck - 0.26, l * spacing, 0.36, 0.08, 2.3, 0x4a3b30);
    }
    for (const x of [-25, 25]) {
      b.box(x, (deck - 1.6) / 2, 0, 1.6, deck - 1.6, 2.6, 0xc8c3b6);
      b.box(x, deck - 1.75, 0, 1.8, 0.6, 9, 0xb7b2a5);
      for (const s of [-1, 1])
        b.box(x, deck + 2.6, s * 7.2, 0.24, 6.2, 0.24, 0x33434d);
      b.box(x, deck + 5.6, 0, 0.22, 0.24, 14.6, 0x33434d);
    }
    const m = b.finish();
    m.receiveShadow = true;
    m.castShadow = true;
    m.frustumCulled = false;
    scene.add(g);
    return g;
  });
  type Kit = { root: T.Group };
  const pools: Record<string, Kit[]> = {};
  function kit(
    name: string,
    draw: (b: ReturnType<typeof parts>, l: ReturnType<typeof parts>) => void,
  ) {
    const list = (pools[name] = [] as Kit[]);
    let used = 0;
    return {
      reset() {
        for (let i = used; i < list.length; i++) list[i].root.visible = false;
        used = 0;
      },
      place(x: number, y: number, z: number) {
        if (!list[used]) {
          const root = new T.Group(),
            b = parts(root),
            l = parts(root, true);
          draw(b, l);
          const m = b.finish();
          m.castShadow = m.receiveShadow = true;
          l.finish();
          scene.add(root);
          list[used] = { root };
        }
        const { root } = list[used++];
        root.visible = true;
        root.position.set(x, y, z);
        return root;
      },
    };
  }
  const liveries = [0x078a9d, 0xd9543a, 0xe8b23c];
  const coaches = liveries.map((color, i) =>
    kit("coach" + i, (b, l) => {
      const n = car / 2;
      b.box(n, 1.75, 0, car - 0.3, 2.5, 2.7, 0xe7e6de);
      b.box(n, 0.72, 0, car - 0.3, 0.6, 2.76, color);
      b.box(n, 3.06, 0, car - 0.3, 0.26, 2.5, color);
      b.box(n, 3.22, 0, car - 0.8, 0.12, 1.5, 0x3b464d);
      b.box(n, 0.28, 0, car - 1.6, 0.4, 1.9, 0x22282d);
      for (let k = 0; k < 5; k++)
        for (const s of [-1, 1])
          b.box(1.5 + k * 2.25, 2.05, s * 1.36, 1.6, 0.95, 0.04, 0x20343f);
      for (const x of [0.13, car - 0.13])
        b.box(x, 1.75, 0, 0.08, 2.1, 2.2, 0x2a353c);
      b.box(0.1, 2.15, 0, 0.1, 0.8, 1.9, 0x1a2a34);
      for (const s of [-1, 1])
        l.box(0.05, 0.95, s * 0.95, 0.1, 0.24, 0.34, 0xfff3c4);
    }),
  );
  const low1 = kit("low", (b, l) => {
    for (const s of [-1, 1])
      b.box(0, 0.45, s * 1.35, 0.16, 0.9, 0.16, 0x2e363b);
    for (let i = -3; i <= 3; i++)
      b.box(0, 0.66, i * 0.4, 0.14, 0.42, 0.4, i % 2 ? 0xf4f0e2 : 0xd8432b);
    l.box(-0.06, 0.96, 0, 0.12, 0.09, 2.6, 0xffb02e);
  });
  const high1 = kit("high", (b, l) => {
    for (const s of [-1, 1]) b.box(0, 1.6, s * 1.5, 0.2, 3.2, 0.2, 0x2e363b);
    b.box(0, 2.05, 0, 0.3, 1.5, 3, 0x26455a);
    for (let i = -3; i <= 3; i++)
      b.box(
        -0.17,
        1.42,
        i * 0.42,
        0.05,
        0.22,
        0.24,
        i % 2 ? 0x1b1d1f : 0xf6c33b,
      );
    l.box(-0.17, 2.2, 0, 0.05, 0.3, 2.2, 0x7fe9ff);
  });
  const slope = kit("ramp", (b) => {
    const a = Math.atan(roof / 7),
      n = Math.hypot(roof, 7);
    b.box(3.5, roof / 2 - 0.1, 0, n, 0.16, 2.6, 0xe8b23c, 0, a);
    for (const s of [-1, 1])
      b.box(5.8, roof * 0.38, s * 1.1, 0.2, roof * 0.76, 0.2, 0x33434d);
  });
  const kits = [...coaches, low1, high1, slope];
  const disc = new T.CylinderGeometry(0.34, 0.34, 0.09, 14).rotateZ(
      Math.PI / 2,
    ),
    gold = new T.MeshStandardMaterial({
      color: 0xffc93a,
      emissive: 0xb36a00,
      metalness: 0.5,
      roughness: 0.3,
    }),
    coins = new T.InstancedMesh(disc, gold, 160),
    o = new T.Object3D();
  coins.frustumCulled = false;
  scene.add(coins);
  function fresh(choice: number[]) {
    pick = [...choice];
    time = starts[pick[0]];
    game = surf(Math.random, cue);
  }
  return {
    scene,
    options: [{ name: "Time", values: ["Day", "Sunset", "Night"] }],
    prepare(choice) {
      fresh(choice);
      env.stream(origin, axis, low, true);
      return env.pending === 0 && player.ready;
    },
    start: fresh,
    press: (k) => game.press(k),
    step(dt) {
      time += dt;
      game.step(dt);
      phase += dt * game.state.speed * 0.72;
    },
    draw(camera, dt, playing) {
      const s = game.state,
        x = origin + s.d,
        z = axis + s.side,
        y = deck - 0.14 + s.y;
      env.stream(x, z, low);
      env.update(time, x + 12, axis, low, undefined, undefined, 0, reduced);
      spans.forEach((g, i) =>
        g.position.set((Math.floor(x / 100) - 1 + i) * 100 + 50, 0, axis),
      );
      let n = 0;
      for (const a of game.rail.items) {
        const f = front(a, s.d);
        if (a.at > s.d + 185 || f + a.len < s.d - 14 || f > s.d + 230) continue;
        const px = origin + f,
          pz = axis + a.lane * spacing,
          py = deck - 0.14;
        if (a.kind === "coin") {
          if (a.taken || n >= 160 || a.at > s.d + 110) continue;
          o.position.set(px, py + a.y, pz);
          o.rotation.y = time * 3 + a.at * 0.2;
          o.updateMatrix();
          coins.setMatrixAt(n++, o.matrix);
        } else if (a.kind === "train") {
          const c = coaches[Math.abs(Math.round(a.at)) % coaches.length];
          for (let k = 0; k < a.len / car; k++) c.place(px + k * car, py, pz);
        } else
          (a.kind === "low" ? low1 : a.kind === "high" ? high1 : slope).place(
            px,
            py,
            pz,
          );
      }
      for (const k of kits) k.reset();
      coins.count = n;
      coins.instanceMatrix.needsUpdate = true;
      const b = player.body;
      b.position.set(x, y, z);
      const lean = (s.lane * spacing - s.side) * 0.12;
      b.rotation.set(0, Math.PI / 2 - lean, 0, "YXZ");
      if (s.tumble > 0 && !reduced) {
        b.rotation.x = (1 - s.tumble / 0.75) * Math.PI * 2;
        b.translateY(-0.8 * Math.sin((s.tumble / 0.75) * Math.PI));
        b.position.y += 0.5;
      } else if (s.duck > 0) {
        b.rotation.x = -0.95;
        b.position.y += 0.1;
      }
      // Blink while protected after a hit.
      b.visible =
        reduced || s.safe <= 0 || s.tumble > 0 || Math.sin(s.safe * 26) > -0.4;
      player.pose(
        playing || s.d ? phase : 0,
        s.done ? 0 : 4.4,
        s.duck > 0 ? 0.9 : 0,
        !s.grounded,
        time,
      );
      camera.position.set(
        x - 6.4,
        deck + 3.5 + s.y * 0.72,
        axis + s.side * 0.72,
      );
      camera.rotation.set(-0.24, -Math.PI / 2, 0, "YXZ");
      const fov = reduced ? 67 : 62 + s.speed * 0.45;
      if (Math.abs(fov - camera.fov) > 0.05) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    },
    hud() {
      const s = game.state;
      return {
        left:
          "♥".repeat(Math.max(0, s.lives)) +
          " · " +
          Math.floor(s.d) +
          " m · " +
          s.coins +
          " coins · " +
          game.score,
        message: s.won
          ? "End of the line"
          : s.done
            ? "Out of lives"
            : s.d < 24
              ? "Run"
              : "",
        bars: [{ name: "Line", value: s.d / finish }],
        flash: s.tumble > 0 ? 0.6 : 0,
      };
    },
    hum: () => [38 + game.state.speed, 0.07],
    result() {
      const s = game.state;
      if (!s.done) return;
      const r = record("surf", game.score);
      return {
        title: s.won ? "You reached the terminal" : Math.floor(s.d) + " metres",
        lines: [
          "Score " + game.score + " · Best " + r.best,
          s.coins + " coins · " + Math.round(s.roofs) + " m on carriage roofs",
        ],
        medal: s.d >= 1500 ? 17 : undefined,
      };
    },
    info: () => ({
      d: game.state.d,
      lane: game.state.lane,
      lives: game.state.lives,
      coins: game.state.coins,
      height: game.state.y,
      open: game.rail.open(game.state.d + 1),
    }),
    dispose() {
      player.dispose();
      env.dispose();
      disc.dispose();
      gold.dispose();
      coins.dispose();
    },
  };
}
