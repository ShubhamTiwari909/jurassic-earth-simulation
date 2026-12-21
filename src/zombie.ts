import * as T from "three";
import { touchControls } from "./controls";
import { outbreak, weapons } from "./outbreak";
import { ruins, infected, weapon } from "./ruins";
import { parts } from "./parts";

export function mountZombie(host: HTMLDivElement) {
  const get = (s: string) => host.querySelector<HTMLElement>(s)!;
  const game = outbreak(),
    p = game.player;
  const renderer = new T.WebGLRenderer({ antialias: true });
  const canvas = renderer.domElement;
  host.appendChild(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.028, 220);
  scene.add(camera);
  ruins(scene, game.walls);
  const gun = new T.Group();
  camera.add(gun);
  const guns = weapons.map((_, i) => weapon(gun, i));
  const hand = parts(gun);
  hand.box(0, -0.15, 0.09, 0.125, 0.142, 0.13, 0x383a36);
  hand.box(0.04, -0.2, 0.23, 0.144, 0.16, 0.26, 0x555544, 0.36);
  hand.finish();
  const flare = parts(gun, true);
  flare.box(0, 0, 0, 0.112, 0.18, 0.14, 0xffd96e, 0, 0.6);
  const spark = flare.finish();
  const actors: ReturnType<typeof infected>[] = [];
  const caches = game.crates.map((c) => {
    const root = new T.Group();
    scene.add(root);
    root.position.set(c.x, 0, c.z);
    const b = parts(root),
      light = parts(root, true);
    b.box(0, 0.25, 0, 1, 0.48, 0.58, 0x263731);
    b.box(0, 0.51, 0, 1.06, 0.09, 0.63, 0x576456);
    for (const s of [-1, 1])
      b.box(s * 0.35, 0.27, 0, 0.054, 0.54, 0.66, 0x1a2024);
    if (c.gun < 0) {
      light.box(0, 0.25, 0, 0.29, 0.09, 0.61, 0xff6052);
      light.box(0, 0.25, 0, 0.09, 0.29, 0.61, 0xff6052);
    } else light.box(0, 0.44, 0, 1.02, 0.05, 0.62, 0x96ffca);
    b.finish();
    light.finish();
    return { root, id: -2, item: undefined as T.InstancedMesh | undefined };
  });
  const abort = new AbortController(),
    { signal } = abort;
  const touch =
    matchMedia("(any-pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  const keys = new Set<string>();
  let yaw = 0,
    pitch = 0,
    fire = false,
    paused = true,
    clock = 0,
    last = 0;
  const pad = get("#walk"),
    shoot = get("#shoot"),
    menu = get("main"),
    action = get("#ride"),
    status = get("#vitals"),
    start = get("#go");
  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  function look(x: number, y: number) {
    if (paused) return;
    yaw -= x * 0.003;
    pitch = T.MathUtils.clamp(pitch - y * 0.003, -1.3, 1.3);
  }
  const stick = touchControls(pad, canvas, signal, look);
  function pause(value: boolean) {
    paused = value;
    keys.clear();
    fire = false;
    stick.reset();
    menu.hidden = !paused;
    get("aside").hidden = get("#aim").hidden = paused;
    pad.hidden = shoot.hidden = paused || !touch;
    action.hidden = true;
    if (paused) {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      start.textContent = p.hp ? "Resume" : "Try again";
      get("small").textContent =
        "WAVE " + p.wave + "  /  " + p.kills + " CLEARED";
    } else if (!touch) canvas.requestPointerLock?.()?.catch(() => {});
    last = performance.now();
  }
  start.addEventListener(
    "click",
    () => (p.hp ? pause(false) : location.reload()),
    { signal },
  );
  get("#menu").addEventListener("click", () => pause(true), { signal });
  action.addEventListener("click", game.use, { signal });
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.code === "Escape" || e.code === "KeyM") pause(true);
      if (paused) return;
      keys.add(e.code);
      if (e.code === "KeyE" && !e.repeat) game.use();
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  window.addEventListener(
    "blur",
    () => {
      if (!paused) pause(true);
    },
    { signal },
  );
  document.addEventListener(
    "pointerlockchange",
    () => {
      if (!document.pointerLockElement && !paused) pause(true);
    },
    { signal },
  );
  document.addEventListener(
    "mousemove",
    (e) => {
      if (document.pointerLockElement === canvas || e.buttons === 2)
        look(e.movementX, e.movementY);
    },
    { signal },
  );
  canvas.oncontextmenu = (e) => e.preventDefault();
  for (const node of [shoot, canvas]) {
    node.addEventListener(
      "pointerdown",
      (e) => {
        if (
          paused ||
          e.button !== 0 ||
          (node === canvas && e.pointerType !== "mouse")
        )
          return;
        fire = true;
        if (node === shoot) node.setPointerCapture(e.pointerId);
      },
      { signal },
    );
  }
  for (const type of ["pointerup", "pointercancel"])
    window.addEventListener(
      type,
      (e) => {
        if (e.target === shoot || (e as PointerEvent).pointerType === "mouse")
          fire = false;
      },
      { signal },
    );
  const axis = (pos: string, neg: string) =>
    Number(keys.has(pos)) - Number(keys.has(neg));
  function update(dt: number) {
    yaw += axis("ArrowLeft", "ArrowRight") * dt * 1.8;
    look(0, axis("ArrowDown", "ArrowUp") * dt * 380);
    const f = axis("KeyW", "KeyS") + stick.movement.forward,
      r = axis("KeyD", "KeyA") + stick.movement.right;
    const v =
        (keys.has("ShiftLeft") ? 6 : 3.65) / Math.max(1, Math.hypot(f, r)),
      s = Math.sin(yaw),
      c = Math.cos(yaw);
    game.step(
      dt,
      v * (r * c - f * s),
      v * (-r * s - f * c),
      fire || keys.has("Space"),
      yaw,
      pitch,
    );
    clock += dt;
  }
  function draw() {
    const { flash, hit, hurt } = game.effects();
    camera.position.set(p.x, 1.55, p.z);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    gun.position.set(
      Math.min(0.18, camera.aspect * 0.2),
      -0.167,
      -0.44 + Math.max(0, flash),
    );
    gun.rotation.set(0.045 + Math.max(0, flash) * 1.4, 0.126, 0);
    guns.forEach((g, i) => (g.visible = p.gun === i));
    spark.visible = flash > 0;
    spark.position.set(0, 0.03, -[0.38, 0.64, 0.76, 0.88][p.gun]);
    let horde = 0;
    actors.forEach((actor) => (actor.root.visible = false));
    game.enemies.forEach((e, i) => {
      if (e.hp <= 0) return;
      const member = i >= game.hordeStart;
      if (member) horde++;
      if (actors[i] && actors[i].member !== member) {
        actors[i].root.removeFromParent();
        actors[i].root.traverse((o) => {
          if (o instanceof T.Mesh) dispose(o);
        });
        delete actors[i];
      }
      if (!actors[i]) {
        actors[i] = infected(e.kind, member);
        scene.add(actors[i].root);
      }
      const { root, animate } = actors[i],
        t = clock * 4 + i * 3;
      root.visible = e.hp > 0;
      root.position.set(e.x, 0, e.z);
      root.rotation.y = Math.atan2(p.x - e.x, p.z - e.z);
      animate(t, Math.hypot(p.x - e.x, p.z - e.z) < 1.8);
    });
    game.crates.forEach((c, i) => {
      const a = caches[i];
      a.root.visible = !c.used && Math.hypot(c.x - p.x, c.z - p.z) < 60;
      if (!a.root.visible || c.gun < 0) return;
      if (a.id !== c.gun) {
        if (a.item) {
          a.root.remove(a.item);
          dispose(a.item);
        }
        a.id = c.gun;
        a.item = weapon(a.root, a.id);
        a.item.scale.setScalar(1.35);
      }
      a.item!.position.set(0.14, 0.96 + 0.06 * Math.sin(clock * 2), 0);
      a.item!.rotation.y = 1.57 + Math.sin(clock) * 0.38;
    });
    const near = game.nearby();
    action.hidden = paused || !near;
    if (near)
      action.textContent =
        (touch ? "" : "E · ") +
        (near.gun < 0 ? "Heal" : "Take " + weapons[near.gun].name);
    status.textContent =
      "♥ " +
      p.hp +
      "　 " +
      weapons[p.gun].name +
      "  ∞　 Wave " +
      p.wave +
      "  /  " +
      p.kills +
      " kills" +
      (horde ? " · HORDE " + horde : "");
    get("#aim").textContent = hit > 0 ? "✕" : "+";
    get("#aim").style.boxShadow = hurt > 0.67 ? "inset 0 0 100px #d32e19" : "";
    renderer.render(scene, camera);
  }
  function dispose(mesh: T.Mesh) {
    mesh.geometry.dispose();
    if (mesh instanceof T.InstancedMesh) mesh.dispose();
    const m = mesh.material as T.MeshBasicMaterial;
    m.map?.dispose();
    m.dispose();
  }
  resize();
  draw();
  start.textContent = "Enter district";
  start.removeAttribute("disabled");
  window.addEventListener(
    "resize",
    () => {
      resize();
      draw();
    },
    { signal },
  );
  renderer.setAnimationLoop((now) => {
    if (paused) return;
    let dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    while (dt > 0) {
      const s = Math.min(dt, 1 / 50);
      update(s);
      dt -= s;
    }
    draw();
    if (!p.hp) pause(true);
  });
  return () => {
    abort.abort();
    renderer.setAnimationLoop(null);
    scene.traverse((o) => {
      if (o instanceof T.Mesh) dispose(o);
    });
    renderer.dispose();
    canvas.remove();
  };
}
