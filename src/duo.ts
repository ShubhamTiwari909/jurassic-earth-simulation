// The lower half of the screen: the controller, the camera and the display of
// the second player.
import * as T from "three";
import { eased } from "./gamepad";
import { prefs } from "./prefs";
import { still, sturdy, type Turn } from "./guest";
import { weapons } from "./gear";
import type { heat, Point } from "./heat";
import type { Block } from "./types";

type Game = ReturnType<typeof heat>;
type Pad = {
  axes: readonly number[];
  buttons: readonly { pressed: boolean; value: number }[];
};
// Buttons and sticks as things to do. The triggers are pedals in a car.
export function reads(
  pad: Pad,
  driving: boolean,
): Omit<Turn, "yaw" | "pitch"> & { look: [number, number]; pause: boolean } {
  const value = (n: number) => pad.buttons[n]?.value ?? 0,
    on = (n: number) => !!pad.buttons[n]?.pressed || value(n) > 0.45,
    [x, y] = eased(pad.axes[0] ?? 0, pad.axes[1] ?? 0),
    [u, v] = eased(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
  return {
    forward: Math.max(-1, Math.min(1, (driving ? value(7) - value(6) : 0) - y)),
    right: x,
    up: on(0),
    down: on(1),
    use: on(2),
    next: on(3),
    boost: on(5),
    run: on(10) || Math.hypot(x, y) > 0.97,
    aim: !driving && on(6),
    fire: driving ? on(4) : on(7),
    look: [u, v],
    pause: on(9),
  };
}
// Which controller belongs to whom. With one controller the first player has
// the keyboard, with two the first one plugged in is theirs.
export function second(indices: number[], first = indices[0]) {
  return indices.length < 2
    ? indices[0]
    : (indices.find((i) => i !== first) ?? indices[1]);
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function duo(t: {
  host: HTMLElement;
  game: () => Game;
  blocks: () => Block[];
  // Nearest wall between two points, as a share of the way.
  clear: (from: Point, to: Point, near: Block[]) => number;
  floor: (x: number, z: number) => number;
  // The controller of the first player, if there is one.
  first: () => number;
  pause: () => void;
  changed: () => void;
}) {
  const panel = t.host.querySelector<HTMLElement>("#second")!,
    [name, bar, gun, prompt, news, cross, way] = [
      "b",
      "progress",
      ".gun",
      ".do",
      ".say",
      ".cross",
      ".way",
    ].map((s) => panel.querySelector<HTMLElement>(s)!),
    camera = new T.PerspectiveCamera(50, 3, 0.12, 2500),
    dir = new T.Vector3();
  let mine: number | undefined,
    yaw = 0,
    pitch = -0.08,
    idle = 9,
    back = 3,
    side = 0.58,
    held = false,
    lost = false,
    turn: Turn = still;
  const connected = () =>
    [...(navigator.getGamepads?.() ?? [])].flatMap((p) =>
      p?.connected ? [p.index] : [],
    );
  const set = (e: HTMLElement, text: string) => {
    if (e.textContent !== text) e.textContent = text;
    e.hidden = !text;
  };
  function start(
    index = second(connected(), t.first() < 0 ? undefined : t.first()),
  ) {
    if (index === undefined) return false;
    mine = index;
    lost = false;
    held = true;
    yaw = t.game().player.yaw;
    t.game().friend.start();
    t.changed();
    return true;
  }
  function stop() {
    mine = undefined;
    turn = still;
    t.game().friend.end();
    panel.hidden = true;
    t.changed();
  }
  // A thumb gets a little help with a raised gun.
  function assist(dt: number) {
    const q = t.game().friend.body!;
    let best = 0.15,
      to: [number, number] | undefined;
    for (const o of t.game().people) {
      if (o.role === "civil" || o.state === "down" || o.mate) continue;
      if (o.gang !== undefined && !o.mad) continue;
      const dx = o.x - camera.position.x,
        dz = o.z - camera.position.z,
        d = Math.hypot(dx, dz);
      if (d > 48 || d < 2 || Math.abs(o.y - q.y) > 20) continue;
      const a = wrap(Math.atan2(-dx, -dz) - yaw),
        b = Math.atan2(o.y + 1.25 - camera.position.y, d) - pitch,
        off = Math.hypot(a, b);
      if (off < best) {
        best = off;
        to = [a, b];
      }
    }
    if (!to) return;
    yaw += to[0] * Math.min(1, dt * 7);
    pitch += to[1] * Math.min(1, dt * 7);
  }
  return {
    camera,
    get on() {
      return mine !== undefined;
    },
    // The controller that is not the first player's.
    get pad() {
      return mine;
    },
    get ready() {
      return connected().length > 0;
    },
    start,
    stop,
    // For tests and pictures.
    view(y: number, p = pitch) {
      yaw = y;
      pitch = p;
      idle = 0;
    },
    // Start on a second controller lets somebody in. `first` is the one that
    // the first player holds.
    listen(first: number) {
      if (mine !== undefined) return;
      for (const p of navigator.getGamepads?.() ?? [])
        if (p?.connected && first >= 0 && p.index !== first)
          if (p.buttons[9]?.pressed) return start(p.index);
    },
    read(dt: number): Turn {
      if (mine === undefined) return still;
      const pad = navigator.getGamepads?.()[mine],
        { friend } = t.game();
      // Somebody may have started the city over.
      if (!friend.body) friend.start();
      const q = friend.body;
      if (!pad?.connected || !q) {
        // Pause once, so that a loose cable costs nothing.
        if (!lost && !pad?.connected) t.pause();
        lost = true;
        return (turn = { ...still, yaw, pitch });
      }
      lost = false;
      const { car } = friend,
        r = reads(pad, !!car),
        [u, v] = r.look,
        rate =
          2.4 *
          dt *
          (0.35 + 0.65 * Math.hypot(u, v)) *
          (r.aim ? 0.6 : 1) *
          prefs().look;
      if (r.pause && !held) t.pause();
      held = r.pause;
      yaw -= u * rate;
      pitch = Math.max(
        -1.2,
        Math.min(1.1, pitch - v * rate * 0.75 * (prefs().flip ? -1 : 1)),
      );
      idle = u || v || r.fire ? 0 : idle + dt;
      const ride = car ?? (friend.riding ? t.game().car : undefined);
      // The view comes round behind a moving car by itself.
      if (ride && idle > 1.1 && Math.abs(ride.v.speed) > 2) {
        yaw += wrap(ride.yaw - yaw) * Math.min(1, dt * 3.2);
        pitch += (-0.13 - pitch) * Math.min(1, dt * 2);
      }
      if (!ride && (r.aim || r.fire)) assist(dt);
      camera.getWorldDirection(dir);
      return (turn = {
        ...r,
        yaw,
        pitch,
        line: {
          from: {
            x: camera.position.x,
            y: camera.position.y,
            z: camera.position.z,
          },
          dir: { x: dir.x, y: dir.y, z: dir.z },
        },
      });
    },
    film(dt: number, aspect: number) {
      const { friend, car: theirs } = t.game(),
        q = friend.body;
      if (!q) return;
      const ride = friend.car ?? (friend.riding ? theirs : undefined),
        zoom = turn.aim && !ride,
        want = ride ? (ride.kind === "car" ? 6.4 : 9) : zoom ? 1.55 : 3.1,
        high = ride ? 1.9 : 1.56,
        over = ride ? 0 : zoom ? 0.5 : 0.58,
        s = Math.sin(yaw),
        c = Math.cos(yaw),
        at = ride ?? q,
        near = t
          .blocks()
          .filter(
            (b) =>
              Math.abs(b.x - at.x) < b.w / 2 + 14 &&
              Math.abs(b.z - at.z) < b.d / 2 + 14,
          ),
        from = { x: at.x, y: at.y + high, z: at.z },
        flank = { x: from.x + c * over, y: from.y, z: from.z - s * over },
        blend = (rate: number) => (dt ? Math.min(1, dt * rate) : 1);
      side +=
        (over * Math.max(0, t.clear(from, flank, near) - 0.1) - side) *
        blend(14);
      const pivot = { x: from.x + c * side, y: from.y, z: from.z - s * side },
        flat = Math.cos(pitch),
        eye = {
          x: pivot.x + s * flat * want,
          y: Math.max(at.y + 0.25, pivot.y - Math.sin(pitch) * want),
          z: pivot.z + c * flat * want,
        },
        room = want * t.clear(pivot, eye, near);
      // Come closer at once, move away slowly.
      back = room < back ? room : back + (room - back) * blend(6);
      const k = back / want;
      camera.position.set(
        pivot.x + (eye.x - pivot.x) * k,
        pivot.y + (eye.y - pivot.y) * k,
        pivot.z + (eye.z - pivot.z) * k,
      );
      camera.position.y = Math.max(
        camera.position.y,
        t.floor(camera.position.x, camera.position.z) + 0.45,
      );
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      const fov =
        (zoom ? 38 : 49) +
        (ride ? Math.min(10, Math.abs(ride.v.speed) * 0.2) : 0);
      if (Math.abs(fov - camera.fov) > 0.05 || camera.aspect !== aspect) {
        camera.fov += (fov - camera.fov) * blend(9);
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      }
      camera.updateMatrixWorld();
    },
    show(visible: boolean) {
      const { friend, player: p } = t.game(),
        q = friend.body;
      panel.hidden = !visible || !q;
      if (!q || panel.hidden) return;
      const down = q.state === "down",
        { label, rounds } = friend,
        dx = p.x - q.x,
        dz = p.z - q.z,
        d = Math.hypot(dx, dz);
      set(name, "Player 2");
      (bar as HTMLProgressElement).value = Math.max(0, q.hp / sturdy);
      set(
        gun,
        weapons[friend.gun].name + " " + (rounds ?? "reloading") + " / ∞",
      );
      set(prompt, down ? "" : label ? "X · " + label : "");
      set(
        news,
        down
          ? "Down. Player 1 can help you up, or wait a moment."
          : lost
            ? "Controller is gone"
            : friend.text,
      );
      cross.hidden = down || (!!friend.car && !turn.fire);
      cross.classList.toggle("aiming", turn.aim);
      // Where the other one is, once they are out of reach.
      way.hidden = d < 35;
      if (!way.hidden) {
        const a = wrap(Math.atan2(-dx, -dz) - yaw);
        way.querySelector("i")!.style.transform =
          "rotate(" + (-a - Math.PI / 2).toFixed(2) + "rad)";
        const text = "Player 1 · " + Math.round(d) + " m",
          label = way.querySelector("span")!;
        if (label.textContent !== text) label.textContent = text;
      }
    },
  };
}
