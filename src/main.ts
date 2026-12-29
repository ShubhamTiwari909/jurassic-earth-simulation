import { keyed, prefs } from "./prefs";
import { Held } from "./held";
import { nitroControl } from "./nitro";
import { settings, watch } from "./quality";
import { Spar } from "./spar";
import { display } from "./display";
import { cabStatus, cabView, driveTrain, toggleCab } from "./cab";
import { service, onboard, localLine } from "./rail-clock";
import { activity, exposure } from "./eruption";
import { frost, ventDistance } from "./geo";
import { explorer } from "./avatar";
import { FrameBudget } from "./performance";
import { soar } from "./soaring";
import { journal } from "./journal";
import { dive, swim } from "./lagoon";
import { toggleMount, mountLabel, landingClear } from "./mounts";
import { befriend, follow, homes, resident, rider, radius, pace } from "./bond";
import { railAction, regionalTrain, lines } from "./regional";
import { expressStops } from "./metro";
import {
  altitude,
  moveLookout,
  lookoutAction,
  roof,
  towerX,
  towerZ,
} from "./lookout";
import { cameraDistance, models } from "./driving";
import { level } from "./storey";
import { feedAction, muzzle, yieldToVisitor } from "./wildlife";
import { aim, glide, swing, unfold, type Glide, type Line } from "./aerial";
import { aerialView } from "./aerial-view";
import { framed, photoMode } from "./photo";
import { loadGuide, saveGuide, species } from "./guide";
import { advance, begin, record, rings, type Run } from "./rings";
import { onTracks, struck, trackAction, type Launch } from "./tracks";
import { moveDeck, platformHeight, transitAction } from "./journey";
import { lastVisit, persist } from "./progress";
import { touchControls } from "./controls";
import { gamepad, layouts } from "./gamepad";
import type { createUI } from "./ui";
import * as T from "three";
import { runtime } from "./runtime";
import { height } from "./geo";
import { initial, restore, move, worlds, type Pose } from "./navigation";
import type { Id } from "./types";
import { ambience } from "./audio";

// Landmark cameras use pitch and yaw in radians. Unlisted stops face north.
const views: Record<string, [number, number]> = {
  "Ice Age valley": [0.06, 0],
  "Ember Peak": [0.44, Math.PI / 2],
  "Ember summit": [-0.2, Math.PI / 2],
  "Planet avenue": [0.43, 0],
  "Transit exchange": [0.58, 0],
  "East bus crossing": [-0.05, Math.PI],
  "City library": [0.27, 0],
  "Sol Café": [0.27, 0],
  "Tide Gallery": [0.27, 0],
  "Sol stairs": [0.34, 0],
  "Tide stairs": [0.34, 0],
  "Reading room": [0.15, 0],
  "North Terminal": [0, Math.PI],
  "Blue Reach": [-0.27, -Math.PI / 2],
  "Mist gorge": [0.16, -Math.PI / 2],
  "River crossing": [0, -Math.PI / 2],
  "River watch": [0.04, 0.05],
  "Skyline Tower": [0.48, Math.PI],
  "Herd meadow": [0.18, -0.74],
  "Amber prairie": [-0.28, -Math.PI / 2],
};

import { jobs } from "./jobs";
import { steady } from "./steady";
import { outing } from "./outing";
import { wheels } from "./wheels";
import { freestyle } from "./freestyle";
export function mount(host: HTMLElement, ui: ReturnType<typeof createUI>) {
  const log = journal(host);
  const touch =
    matchMedia("(any-pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  const board = jobs(host, touch);
  const events = new AbortController();
  const { signal } = events;
  const msg = host.querySelector("output")!,
    veil = host.querySelector<HTMLElement>("#veil")!,
    clock = host.querySelector("aside span")!;
  const ride = host.querySelector<HTMLButtonElement>("#ride")!;
  const mountButton = host.querySelector<HTMLButtonElement>("#mount")!;
  const jump = host.querySelector<HTMLButtonElement>("#jump")!;
  const gauge = host.querySelector<HTMLElement>("#gauge")!;
  const stuntButton = host.querySelector<HTMLButtonElement>("#stunt")!,
    hookButton = host.querySelector<HTMLButtonElement>("#hook")!;
  const aerials = aerialView();
  // Flight and falling are never saved. A reload resumes as a plain fall.
  let wing: Glide | undefined,
    line: Line | undefined,
    target: Line | undefined,
    course: Run | undefined,
    spin = 0,
    scanned = 0,
    notice = "",
    noticeUntil = 0;
  let handBrake = false;
  const params = new URLSearchParams(location.search);
  const avatar = explorer(),
    viewButton = host.querySelector<HTMLButtonElement>("#perspective")!,
    crouchButton = host.querySelector<HTMLButtonElement>("#crouch")!;
  let third = params.get("view") === "third",
    crouch = false;
  let seated = false;
  function switchView() {
    if (p.cab || p.vehicle !== undefined) {
      seated = !seated;
      return;
    }
    third = !third;
  }
  function duck() {
    crouch = !crouch;
    crouchButton.textContent = crouch ? "Stand" : "Crouch";
  }
  viewButton.addEventListener("click", switchView, { signal });
  crouchButton.addEventListener("click", duck, { signal });
  let graphics = settings();
  const lowStart = graphics.low;
  const visit = lastVisit(
    params.get("world"),
    (
      performance.getEntriesByType("navigation")[0] as
        PerformanceNavigationTiming | undefined
    )?.type === "reload",
  );
  ui.setState({ touch });
  const renderer = new T.WebGLRenderer({
    antialias: !lowStart,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = !lowStart;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const canvas = renderer.domElement,
    screen = display(renderer, () => graphics);
  host.append(canvas);
  const camera = new T.PerspectiveCamera(67, 1, 0.18, 2500);
  let id: Id = visit.id,
    playing = visit.playing,
    started = visit.started,
    busy = false,
    low = lowStart,
    reduced = matchMedia("(prefers-reduced-motion:reduce)").matches,
    sound = false;
  let audio: ReturnType<typeof ambience> | undefined;
  let spar = new Spar();
  let p: Pose = initial(),
    env: ReturnType<typeof runtime>,
    y = 0,
    vy = 0,
    speed = 0,
    phase = 0,
    preview = 0;
  let lost = false,
    revision = 0,
    dirty = true,
    rendered = 0;
  const keys = new Held();
  const nitro = nitroControl(host, signal, touch, keys);
  const look = (dx: number, dy: number) => {
    if (photo.active) return photo.look(dx * 0.005, dy * 0.005);
    if (city.open) return city.spin(dx);
    if (!playing || busy || p.vehicle !== undefined) return;
    turn(dx * 0.005, dy * 0.005);
  };
  const controls = touchControls(
    host.querySelector<HTMLElement>("#walk")!,
    canvas,
    signal,
    look,
  );
  // Gym, club, shops, arcade and range.
  const city = outing(host, {
    renderer,
    camera,
    signal,
    touch,
    stick: controls.movement,
    sound: () => sound,
    low: () => low,
    reduced: () => reduced,
    cash: () => board.cash,
    pay: board.pay,
    say,
    unlock: (i) => log.unlock(i),
    wear: avatar.wear,
    halt() {
      release();
      speed = 0;
    },
    resume() {
      release();
      if (playing) lock();
    },
  });
  // Radio, hydraulics and the tune bay.
  const rides = wheels({
    signal,
    touch,
    desk: city.desk,
    sound: () => sound,
    cash: () => board.cash,
    pay: board.pay,
    say,
    unlock: (i) => log.unlock(i),
    tray: host.querySelector<HTMLElement>("#stunts")!,
    dress: (kits, springs) => env?.motors?.dress(kits, springs),
    exit: () =>
      p.vehicle === undefined
        ? undefined
        : () => {
            env.motors?.action(p, env.blocks)?.run();
            save();
            refreshRide();
          },
  });
  board.hooks.noise = city.desk.noise;
  board.hooks.unlock = (i) => log.unlock(i);
  // BMX, jetpack and parachute jumps.
  const air = freestyle({
    touch,
    sound: () => sound,
    say,
    noise: (event) => city.desk.noise(event),
    pay: board.pay,
    unlock: (i) => log.unlock(i),
    toss,
    free() {
      release();
      wing = line = undefined;
      crouch = false;
      refreshRide();
    },
  });
  // The directional pad rides the lift one floor at a time.
  const floor = (by: number) => (down: boolean) => {
    if (!down) return;
    const list = [
      ...host.querySelectorAll<HTMLButtonElement>("#elevator button"),
    ];
    list[list.findIndex((b) => b.ariaCurrent === "step") + by]?.click();
  };
  gamepad(
    host,
    signal,
    {
      ...layouts.explore,
      buttons: { ...layouts.explore.buttons, 12: floor(1), 13: floor(-1) },
    },
    controls.movement,
    look,
  );
  const found = loadGuide();
  ui.setState({ found: [...found] });
  const photo = photoMode(
    host,
    () => {
      // One sharper frame for the saved picture, then back to normal.
      const ratio = renderer.getPixelRatio();
      renderer.setPixelRatio(Math.max(ratio, Math.min(2, devicePixelRatio)));
      renderer.setSize(innerWidth, innerHeight);
      draw();
      const fresh = env.wild
        ? [
            ...framed(camera, env.wild.subjects(p), (x, z) =>
              height("earth", x, z),
            ),
          ].filter((i) => !found.has(i))
        : [];
      fresh.forEach((i) => found.add(i));
      if (fresh.length) {
        saveGuide(found);
        ui.setState({ found: [...found] });
        if (found.size === species.length) log.unlock(13);
      }
      photo.status.textContent = fresh.length
        ? "New in the field guide: " +
          fresh.map((i) => species[i][0]).join(", ") +
          " · " +
          found.size +
          " / " +
          species.length
        : "Photo saved";
      const canvas = document.createElement("canvas");
      canvas.width = renderer.domElement.width;
      canvas.height = renderer.domElement.height;
      canvas.getContext("2d")!.drawImage(renderer.domElement, 0, 0);
      renderer.setPixelRatio(ratio);
      renderer.setSize(innerWidth, innerHeight);
      dirty = true;
      return canvas;
    },
    () => togglePhoto(),
  );
  function togglePhoto() {
    if (photo.active) {
      photo.close();
      camera.fov = 67;
      camera.updateProjectionMatrix();
      lock();
    } else {
      if (!playing || busy || lost || env.physics?.interior || city.open)
        return;
      release();
      photo.open(canvas, camera);
      document.exitPointerLock?.();
    }
    dirty = true;
  }
  function release() {
    env?.physics?.stop();
    handBrake = false;
    keys.clear();
    nitro.show();
    controls.reset();
  }
  let arrived = false,
    stageFailed = false;
  let staging: ReturnType<typeof runtime> | undefined;
  function cancelStage() {
    staging?.dispose();
    staging = undefined;
  }
  function prepare(distance: number) {
    if (distance > 12) arrived = stageFailed = false;
    if (distance > 15) cancelStage();
    if (arrived) return;
    if (distance >= 11 || staging || stageFailed) return;
    try {
      staging = runtime(worlds[id].exit);
      staging.stream(0, -27, low);
    } catch {
      cancelStage();
      stageFailed = true;
    } // The crossing can still retry synchronously.
  }
  const budget = new FrameBudget(
    graphics.effects ? 60 : 30,
    new URLSearchParams(location.search).has("fixedQuality"),
  );
  const meter = document.createElement("div");
  meter.style.cssText =
    "position:fixed;left:12px;top:72px;z-index:8;pointer-events:none;color:white;background:#071721cf;padding:6px;font:12px monospace";
  if (params.has("stats")) host.append(meter);
  watch(signal, (next) => {
    graphics = next;
    low = next.low;
    budget.reset(next.effects ? 60 : 30);
    renderer.shadowMap.enabled = !low;
    screen.retry();
    resize();
  });
  function resize() {
    dirty = true;
    renderer.setPixelRatio(
      budget.ratio(graphics, touch, innerWidth, innerHeight, devicePixelRatio),
    );
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize, { signal });
  function save() {
    if (!started) return;
    const available = persist(id, p, playing);
    if (available !== ui.getState().storage)
      ui.setState({ storage: available });
  }
  function read(i: Id): Pose {
    try {
      return restore(i, localStorage.getItem("wb-" + i));
    } catch {
      return initial();
    }
  }
  function draw() {
    const time = p.time + (started ? 0 : preview);
    env.scene.userData.carSpeed =
      p.vehicle === undefined ? 0 : env.motors?.v.speed;
    env.scene.userData.carYaw = p.yaw;
    env.scene.userData.offsets = p.offsets;
    env.update(
      time,
      p.x,
      p.z,
      low,
      p.delays,
      p.meal,
      altitude(p.express),
      reduced,
      Math.max(altitude(p.express), wing?.y ?? p.streetY ?? 0),
    );
    if (spar.active) {
      const foe = resident(p, spar.foe);
      p.yaw = Math.atan2(p.x - foe.x, p.z - foe.z);
    }
    env.wild?.friend(p, spar);
    env.pool?.update(p);
    if (p.rail !== undefined) y = lines[p.rail].y;
    if (p.express) y = altitude(p.express);
    camera.position.set(
      p.x,
      y + 1.68 + (reduced ? 0 : 0.024 * speed * Math.sin(phase)),
      p.z,
    );
    camera.rotation.set(
      p.pitch,
      p.yaw + (!started && id === "earth" && p.time === 0 ? 0.33 : 0),
      0,
      "YXZ",
    );
    if (p.vehicle !== undefined) {
      const desired =
        p.vehicle === 4 ? 13 : p.vehicle === 2 || p.vehicle === 3 ? 5.4 : 7.5;
      const back = cameraDistance(p, desired, env.blocks);
      camera.position.set(
        p.x + Math.sin(p.yaw) * back,
        p.vehicle === 4
          ? 5.65
          : p.vehicle === 2 || p.vehicle === 3
            ? 2.7
            : 3.55,
        p.z + Math.cos(p.yaw) * back,
      );
      camera.rotation.set(-0.26 - (1 - back / desired) * 0.68, p.yaw, 0, "YXZ");
    }
    if (p.cab) {
      const front = cabView(p),
        back = seated ? 45 : 0;
      camera.position.set(
        front.x + Math.sin(front.yaw) * back,
        y + (seated ? 10 : 2.25),
        front.z + Math.cos(front.yaw) * back,
      );
      camera.rotation.set(seated ? -0.28 : -0.13, front.yaw, 0, "YXZ");
    }
    if (p.depth !== undefined) camera.position.y = -p.depth;
    if (p.mount) {
      const sky = p.mount === "sky",
        a = p.air;
      const yaw = a?.heading ?? p.yaw;
      const back = sky
        ? 10 + (a?.speed ?? 0) * 0.1
        : homes[rider(p)].kind === 2
          ? 8
          : 6;
      const x = p.x + Math.sin(yaw) * back,
        z = p.z + Math.cos(yaw) * back;
      const feet = height("earth", p.x, p.z);
      const level = sky
        ? (a?.y ?? feet + 45) + back * 0.37
        : feet + back * 0.61;
      camera.position.set(x, Math.max(level, height("earth", x, z) + 1.5), z);
      camera.rotation.set(
        sky ? -0.34 + (p.pitch + 0.17) * 0.29 : p.pitch - 0.17,
        yaw,
        reduced ? 0 : (a?.bank ?? 0) * 0.14,
        "YXZ",
      );
      if (spar.active) {
        const foe = resident(p, spar.foe);
        const mx = (p.x + foe.x) / 2,
          mz = (p.z + foe.z) / 2;
        const distance = Math.max(9, 8 / camera.aspect);
        const angle = yaw + 1.18;
        const sx = mx + Math.sin(angle) * distance,
          sz = mz + Math.cos(angle) * distance;
        camera.position.set(
          sx,
          Math.max(feet + 4, height("earth", sx, sz) + 1.5),
          sz,
        );
        camera.lookAt(mx, feet + 1.2, mz);
      }
    }
    if (playing) {
      if (p.bond?.trust === 3) log.unlock(4);
      if (rider(p) >= 0) log.unlock(5);
      if (p.mount === "sky") log.unlock(6);
      if (p.depth) log.unlock(7);
      if (p.vehicle !== undefined) log.unlock(8);
      if (p.rail !== undefined || p.deck === "train") log.unlock(9);
    }
    board.update(
      playing && id === "city" && !city.open,
      p,
      env.motors?.parking,
      env.scene,
      env.motors && {
        speed: env.motors.v.speed,
        impact: env.motors.jolt,
        find: env.motors.find,
      },
    );
    log.draw(id, p, p.air?.heading ?? p.yaw, playing, () => [
      ...Object.values(worlds[id].places).map(([x, z]) => ({
        x,
        z,
        color: "#ffdf9c",
      })),
      ...(id === "earth"
        ? homes
            .map((h, i) => {
              const a = resident(p, i);
              return {
                x: a.x,
                z: a.z,
                dino: true,
                color: a.trust === 3 ? "#ffd573" : "#84efaa",
              };
            })
            .filter((_, i) => i !== rider(p))
        : []),
      ...(env.motors?.buses ?? []).map((b) => ({
        x: b.x,
        z: b.z,
        color: "#7ac9ff",
      })),
      ...(id === "city" ? board.pins : []),
    ]);
    const walking =
      playing &&
      !city.open &&
      !p.mount &&
      !air.active &&
      p.depth === undefined &&
      p.vehicle === undefined &&
      !p.deck &&
      !p.express &&
      p.rail === undefined;
    viewButton.hidden =
      !touch || (!walking && !(playing && (p.cab || p.vehicle !== undefined)));
    crouchButton.hidden = !touch || !walking;
    env.motors?.driverView(camera, seated ? p.vehicle : undefined);
    const rolling = env.physics?.tumbling ?? 0;
    aerials.update(env.scene, p, y, p.time, wing, line, reduced);
    if (walking && crouch) camera.position.y -= 0.44;
    avatar.update(
      env.scene,
      p,
      camera,
      env.blocks,
      y,
      phase,
      speed,
      ((third && !city.armed) ||
        photo.active ||
        !!p.mount ||
        !!wing ||
        !!line ||
        air.active ||
        !!city.pose ||
        rolling > 0) &&
        started,
      crouch,
      env.physics?.airborne ?? vy !== 0,
      env.wild?.seat,
      wing || line
        ? { roll: 0, hang: aerials.hang }
        : rolling > 0
          ? { roll: reduced ? 0.4 : spin }
          : (air.pose ?? city.pose),
      id === "earth" ? (x, z) => height("earth", x, z) : undefined,
    );
    if (!photo.active) air.film(camera, p, env.blocks);
    air.draw(id === "city" ? env.scene : undefined, p, avatar.body);
    city.film(camera);
    // Beside the car while its card is open.
    if (city.open && p.vehicle !== undefined) {
      const a = p.yaw + 2.15,
        far = camera.aspect < 0.8 ? 9 : 6.6;
      camera.position.set(
        p.x + Math.sin(a) * far,
        1.75,
        p.z + Math.cos(a) * far,
      );
      camera.lookAt(p.x, camera.aspect < 0.8 ? -0.6 : 0.6, p.z);
      // Make room for the card on the right.
      if (camera.aspect >= 0.8) camera.rotateY(-0.3);
    }
    city.draw((p.time - drawn) % 1, p.time);
    drawn = p.time;
    // Lean a little with the wing.
    if (wing && !reduced && !photo.active) camera.rotation.z = wing.bank * 0.22;
    env.wild?.course.update(course, time);
    if (photo.active) {
      camera.position.set(photo.x, photo.y, photo.z);
      // Opened from the player's own eyes, the head would fill the frame.
      if (Math.hypot(photo.x - p.x, photo.y - y - 1.2, photo.z - p.z) < 1.4)
        avatar.body.visible = false;
      camera.rotation.set(photo.pitch, photo.yaw, 0, "YXZ");
      camera.fov = photo.fov;
      camera.updateProjectionMatrix();
    }
    renderer.toneMappingExposure = low ? 1 : 0.94 + 0.1 * env.rain;
    // A struggling device drops the effects before it drops much sharpness.
    screen.render(
      env.scene,
      camera,
      low,
      budget.scale,
      env.water(camera.position),
    );
    dirty = false;
    rendered++;
  }
  let drawn = 0;
  function change(i: Id, target: Pose) {
    if (lost) return false;
    city.leave();
    const old = { env, id, p, y };
    try {
      if (!env || id !== i) {
        env = staging ?? runtime(i);
        staging = undefined;
      } else cancelStage();
      id = i;
      p = target;
      spar = new Spar();
      wing = line = course = undefined;
      air.reset(id !== old.id);
      env.motors?.dress(rides.kits, rides.springs);
      env.land(p, low);
      y =
        p.deck === undefined
          ? (p.elevation ?? p.streetY ?? height(id, p.x, p.z))
          : platformHeight;
      vy = speed = 0;
      release();
      draw();
      if (old.env !== env) old.env?.dispose();
      menu();
      save();
      return true;
    } catch (e) {
      console.error(e);
      if (env !== old.env) env?.dispose();
      env = old.env;
      id = old.id;
      p = old.p;
      y = old.y;
      if (env) env.stream(p.x, p.z, low);
      msg.textContent = "Landing unavailable. Choose another location.";
      return false;
    }
  }
  function menu() {
    refreshRide();
    ui.setState({ id, started, playing, sound, reduced, low, ready: !lost });
  }
  function pause() {
    if (busy) return;
    if (photo.active) togglePhoto();
    playing = false;
    city.shut();
    city.hush();
    rides.hush();
    air.hush();
    ride.hidden = true;
    locked = false;
    release();
    document.exitPointerLock?.();

    dirty = true;
    msg.textContent = "";
    save();
    menu();
  }
  function lock() {
    if (touch) return;
    try {
      canvas.requestPointerLock?.()?.catch(() => {});
    } catch {}
  }
  function play() {
    if (lost) return;
    if (!started) {
      p.time += preview;
      env.physics?.reset(p, env.blocks);
    }
    preview = 0;
    started = playing = true;
    city.wake();
    last = performance.now();
    elapsed = 0;
    menu();
    msg.textContent = "";
    save();
    lock();
  }
  const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
  async function cross() {
    const ticket = ++revision;
    busy = true;
    release();
    const next = worlds[id].exit;
    save();
    veil.style.opacity = reduced ? "0" : "1";
    if (!reduced) await delay(270);
    if (signal.aborted || ticket !== revision) return;
    const destination = read(next);
    const ok = change(next, {
      ...initial(),
      time: destination.time,
      delays: destination.delays,
      items: destination.items,
      z: -27,
      yaw: Math.PI,
    });
    arrived = ok;
    veil.style.opacity = "0";
    busy = false;
    if (!ok) {
      // Return outside the trigger even when localStorage is unavailable.
      p.x = 0;
      p.z = -27;
      p.yaw = 0;
      p.pitch = 0;
      y =
        p.deck === undefined
          ? (p.elevation ?? p.streetY ?? height(id, p.x, p.z))
          : platformHeight;
      speed = vy = 0;
      pause();
      msg.textContent =
        "Crossing interrupted. Resume and walk forward to retry.";
    }
  }
  function cityAction() {
    if (city.open) return;
    if (air.active) return air.action(p, y);
    if (p.cab && !cabStatus(p).docked) return;
    if (p.express) return lookoutAction(p);
    const regional = railAction(p);
    if (regional) return regional;
    return (
      lookoutAction(p) ??
      env.physics?.interior?.action(p) ??
      (p.vehicle === undefined && p.deck === undefined && y < 1
        ? city.action(p)
        : undefined) ??
      (p.vehicle === undefined && p.deck === undefined
        ? air.action(p, y)
        : undefined) ??
      rides.action(p, env.motors?.v.speed ?? 0) ??
      env.motors?.action(p, env.blocks) ??
      transitAction(p)
    );
  }
  function interact() {
    if (!playing || busy || lost) return;
    if (id === "earth") {
      if (p.mount) {
        spar.action(p)?.run();
        refreshRide();
        return;
      }
      if (dive(p)) {
        dive(p)!.run();
        y = height(id, p.x, p.z);
        refreshRide();
        save();
        return;
      }
      (feedAction(p) ?? befriend(p))?.run();
      refreshRide();
      save();
      return;
    }
    const action = cityAction();
    if (!action) return;
    if (action.label.startsWith("Drive ")) avatar.board(p);
    action.run();
    if ("here" in action) {
      save();
      refreshRide();
      return;
    }
    if (p.cab && !onboard(p)) {
      delete p.cab;
      seated = false;
    }
    if (p.express) {
      release();
      save();
      refreshRide();
      return;
    }
    if (env.physics?.interior) {
      refreshRide();
      return;
    }
    release();
    y = p.deck === undefined ? 0 : platformHeight;
    vy = speed = 0;
    env.stream(p.x, p.z, low);
    env.physics?.reset(p, env.blocks);
    save();
    refreshRide();
  }
  function say(text: string, seconds = 3) {
    notice = text;
    noticeUntil = performance.now() + seconds * 1000;
  }
  // Leave any other way of travelling and hand the body to the solver.
  function toss(l: Launch) {
    release();
    wing = line = undefined;
    air.reset();
    if (l.y > 0) p.streetY = l.y;
    else delete p.streetY;
    env.stream(p.x, p.z, low);
    env.physics!.reset(p, env.blocks);
    if (l.y > 0) env.physics!.launch(l);
    y = l.y;
    vy = speed = spin = 0;
    seated = false;
    refreshRide();
    save();
  }
  function fly() {
    const yaw = p.yaw;
    if (p.express) {
      // Clear the glass rail before opening the wing.
      const s = Math.sin(yaw),
        c = Math.cos(yaw),
        out = 15.4 / Math.max(Math.abs(s), Math.abs(c));
      delete p.express;
      p.x = towerX - s * out;
      p.z = towerZ - c * out;
      y = roof;
    }
    line = undefined;
    const v = env.physics?.velocity,
      pace = Math.max(speed * 2, v ? Math.hypot(v.x, v.z) : 0);
    wing = unfold(
      yaw,
      y + 1.4,
      Math.max(11, Math.min(26, pace)),
      vy < 0 ? 0 : 4.5,
    );
    p.streetY = wing.y;
    p.pitch = -0.1;
    if (wing.y > 100) log.unlock(12);
    say(
      touch
        ? "Stick up to dive, down to flare, sides to turn"
        : keyed("W · Dive   S · Flare   A / D · Turn   F · Drop"),
      6,
    );
  }
  // F: everything that is not a door, a pedal or a passenger seat.
  function stuntAction(): { label: string; run: () => void } | undefined {
    if (!playing || busy || lost || env.physics?.interior || city.open) return;
    if (id === "earth") {
      if (course)
        return {
          label: "Leave ring run",
          run() {
            course = undefined;
          },
        };
      const a = rings[0],
        [x, z] = worlds.earth.places["Mist gorge"];
      const near =
        Math.hypot(p.x - x, p.z - z) < 32 ||
        (p.mount === "sky" && Math.hypot(p.x - a.x, p.z - a.z) < 160);
      return near && p.depth === undefined
        ? {
            label: "Gorge ring run",
            run() {
              // Leave a ridden dinosaur where it stands.
              if (rider(p) >= 0) toggleMount(p, env.blocks);
              course = begin(p);
              env.stream(p.x, p.z, low);
              y = height(id, p.x, p.z);
              say("Fly through the gold rings", 4);
            },
          }
        : undefined;
    }
    if (air.active) return air.stunt();
    if (wing)
      return {
        label: "Drop",
        run() {
          const g = wing!;
          toss({
            y: g.y,
            vx: -Math.sin(g.heading) * g.speed * 0.8,
            vy: Math.min(0, g.rise),
            vz: -Math.cos(g.heading) * g.speed * 0.8,
            tumble: 0,
          });
        },
      };
    if (line) return;
    if (p.vehicle !== undefined) {
      const out = env.motors?.leap(p, env.blocks);
      return (
        out && {
          label: out.label,
          run() {
            toss(out.run());
            log.unlock(10);
          },
        }
      );
    }
    if (p.express)
      return p.express.direction === 0
        ? { label: "Glide off the tower", run: fly }
        : undefined;
    const track = trackAction(p);
    if (track)
      return {
        label: track.label,
        run() {
          const moving = onboard(p),
            out = track.run();
          if (out) toss(out);
          else {
            release();
            y = platformHeight;
            env.physics!.reset(p, env.blocks);
            refreshRide();
            save();
          }
          if (moving && out?.tumble) log.unlock(10);
        },
      };
    if (p.deck === undefined && y > 12)
      return { label: "Open glider", run: fly };
    if (p.deck === undefined) return air.stunt();
  }
  // Leave the rope with whatever speed the swing has built up.
  function letGo() {
    const { v, phase } = line!,
      still = phase === "vault";
    toss({
      y,
      vx: still ? 0 : v.x,
      vy: still ? 0 : v.y,
      vz: still ? 0 : v.z,
      tumble: 0,
    });
  }
  function hook() {
    if (!playing || busy || lost || id !== "city" || air.active) return;
    if (line) {
      letGo();
      return;
    }
    if (!target) return;
    const v = wing
      ? {
          x: -Math.sin(wing.heading) * wing.speed,
          y: wing.rise,
          z: -Math.cos(wing.heading) * wing.speed,
        }
      : env.physics?.velocity;
    line = aim(p, wing?.y ?? y, env.blocks);
    if (!line) return;
    Object.assign(line.v, v);
    release();
    wing = undefined;
    refreshRide();
    say(
      touch
        ? "Stick up to reel in, down to hang, sides to swing"
        : keyed("W · Reel in   S · Hang   A / D · Swing   Space · Let go"),
      5,
    );
  }
  function scan() {
    const free =
      playing &&
      id === "city" &&
      !line &&
      !air.active &&
      p.vehicle === undefined &&
      p.deck === undefined &&
      p.rail === undefined &&
      !p.express &&
      !city.open &&
      !env.physics?.interior;
    if (!free) target = undefined;
    else if (performance.now() - scanned > 150) {
      scanned = performance.now();
      target = aim(p, wing?.y ?? y, env.blocks);
    }
    hookButton.hidden = !target && !line;
    hookButton.textContent =
      (touch ? "" : keyed("G · ")) + (line ? "Let go" : "Grapple");
  }
  function chooseFloor(n: number) {
    const lift = env?.physics?.interior?.lift;
    if (!playing || busy || lost || !lift?.canChoose) return;
    lift.choose(n);
    refreshRide();
    save();
  }
  function refreshRide() {
    const elevator = env?.physics?.interior?.lift;
    const panel = ui.getState().elevator;
    if (playing && elevator?.canChoose) {
      if (panel?.tower !== elevator.tower || panel.floor !== elevator.floor)
        ui.setState({
          elevator: { tower: elevator.tower, floor: elevator.floor },
        });
    } else if (panel) ui.setState({ elevator: undefined });
    const action =
      playing && id === "earth"
        ? p.mount
          ? spar.action(p)
          : (dive(p) ?? feedAction(p) ?? befriend(p))
        : playing && id === "city"
          ? cityAction()
          : undefined;
    const labelMount =
      playing && onboard(p)
        ? p.cab
          ? "Passenger mode"
          : "Drive train"
        : playing && id === "earth"
          ? mountLabel(p, env.blocks)
          : "";
    msg.classList.toggle("bout", playing && spar.active);
    mountButton.classList.toggle("boutExit", playing && spar.active);
    if (spar.active) {
      msg.style.setProperty("--you", spar.stamina + "%");
      msg.style.setProperty("--foe", spar.rival + "%");
    }
    const stunt = stuntAction();
    stuntButton.hidden = !stunt;
    if (stunt) {
      const text = (touch ? "" : keyed("F · ")) + stunt.label;
      if (stuntButton.textContent !== text) stuntButton.textContent = text;
    }
    scan();
    mountButton.hidden = !labelMount;
    mountButton.textContent = (touch ? "" : keyed("R · ")) + labelMount;
    jump.hidden =
      !touch ||
      !playing ||
      (id !== "city" && !spar.active) ||
      !!env?.physics?.interior ||
      city.open ||
      !!p.express ||
      !!wing ||
      !!line ||
      air.falling ||
      (!p.cab && onboard(p));
    const driving = p.vehicle !== undefined || !!p.cab;
    gauge.hidden = !playing || !driving || city.open;
    nitro.show(
      playing && !city.open && p.vehicle !== undefined && p.vehicle !== 4
        ? env.motors!.v
        : undefined,
    );
    if (playing && p.vehicle !== undefined) {
      const velocity = env.motors!.v.speed;
      gauge.querySelector("strong")!.textContent = String(
        Math.round(Math.abs(velocity) * 3.6),
      );
      gauge.querySelector("span")!.textContent =
        " km/h  ·  " + (velocity < -0.01 ? "R" : velocity > 0.01 ? "D" : "P");
      gauge.querySelector("small")!.textContent =
        models[p.vehicle].name + (env.motors!.v.skid > 0.04 ? " · Drift" : "");
    }
    if (playing && p.cab) {
      const a = cabStatus(p);
      gauge.querySelector("strong")!.textContent = String(
        Math.round(p.cab.speed * 3.6),
      );
      gauge.querySelector("span")!.textContent = " km/h";
      gauge.querySelector("small")!.textContent =
        a.next + " · " + a.remaining + " m";
    }
    mountButton.classList.toggle("railSwitch", !!p.cab);
    jump.textContent = spar.active
      ? "Block"
      : !driving && air.button && id === "city"
        ? air.button
        : driving
          ? p.vehicle !== undefined && env.motors!.v.skid > 0.04
            ? "Drift"
            : "Brake"
          : "Jump";
    ride.hidden = !action;
    const label = action ? (touch ? "" : keyed("E · ")) + action.label : "";
    if (ride.textContent !== label) ride.textContent = label;
  }
  function hop() {
    if (line && playing && !busy && !lost) return letGo();
    if (wing || line) return;
    if (
      playing &&
      !busy &&
      !lost &&
      !city.open &&
      id === "city" &&
      p.vehicle === undefined &&
      p.deck === undefined &&
      p.rail === undefined &&
      !p.express &&
      !env.physics?.interior &&
      air.hop(y)
    )
      return;
    if (playing && !busy && !lost && !p.express && p.vehicle === undefined) {
      if (spar.active) {
        spar.block(p.time);
        return;
      }
      if (p.mount || p.depth !== undefined || p.rail !== undefined) return;
      if (env.physics) {
        const climb = env.blocks.some(
          (b) =>
            b.h &&
            b.h > 0.55 &&
            b.h <= 1.14 &&
            Math.abs(p.x - Math.sin(p.yaw) - b.x) < b.w / 2 + 0.25 &&
            Math.abs(p.z - Math.cos(p.yaw) - b.z) < b.d / 2 + 0.25,
        );
        env.physics.jump(climb);
      } else if (vy === 0) vy = 3.85;
    }
  }
  jump.addEventListener(
    "pointerdown",
    (e) => {
      if (p.vehicle !== undefined || p.cab || air.lifting) {
        jump.setPointerCapture(e.pointerId);
        if (air.lifting && !air.active) hop();
        handBrake = true;
      }
    },
    { signal },
  );
  jump.addEventListener("lostpointercapture", () => (handBrake = false), {
    signal,
  });
  jump.addEventListener("click", hop, { signal });
  function toggleRide() {
    if (playing && !busy && onboard(p)) {
      toggleCab(p);
      seated = false;
      release();
      refreshRide();
      save();
      return;
    }
    if (playing && id === "earth" && !busy) {
      toggleMount(p, env.blocks);
      spar = new Spar();
      refreshRide();
      save();
    }
  }
  mountButton.addEventListener("click", toggleRide, { signal });
  stuntButton.addEventListener("click", () => stuntAction()?.run(), { signal });
  hookButton.addEventListener("click", hook, { signal });
  ride.addEventListener("click", interact, { signal });
  canvas.onclick = () => {
    if (!photo.active) lock();
  };
  let locked = false;
  document.addEventListener(
    "pointerlockchange",
    () => {
      const was = locked;
      locked = !!document.pointerLockElement;
      if (
        was &&
        !locked &&
        playing &&
        !busy &&
        !photo.active &&
        !city.open &&
        board.panel.hidden
      )
        pause();
    },
    { signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (!e.repeat && /^(Digit|Numpad)[1-6]$/.test(e.code) && playing) {
        chooseFloor(Number(e.code.slice(-1)) - 1);
        return;
      }
      if (playing && id === "city" && !e.repeat && e.code === "KeyJ")
        board.toggle.click();
      if (playing && !e.repeat && e.code === "KeyP") {
        togglePhoto();
        return;
      }
      if (photo.active) {
        if (e.code === "Escape" || e.code === "KeyM") togglePhoto();
        else keys.add(e.code);
        if (e.code === "Space") e.preventDefault();
        return;
      }
      if (playing && !e.repeat && e.code === "KeyV") switchView();
      if (playing && !e.repeat && e.code === "KeyC" && !air.active) duck();
      if (e.code === "Space" && playing) {
        e.preventDefault();
        if (p.vehicle === undefined && !p.cab && !e.repeat) hop();
        // Taking off lets go of every key, so this one is held afterwards.
        if (p.vehicle !== undefined || p.cab || air.lifting) keys.add(e.code);
        return;
      }
      if (e.code === "KeyR" && !e.repeat) toggleRide();
      if (e.code === "KeyF" && !e.repeat) stuntAction()?.run();
      if (e.code === "KeyG" && !e.repeat) hook();
      if (e.code === "KeyE" && !e.repeat) {
        interact();
        return;
      }
      if ((e.code === "Escape" || e.code === "KeyM") && playing) pause();
      else if (playing && !busy) keys.add(e.code);
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  window.addEventListener(
    "blur",
    () => {
      release();
      save();
    },
    { signal },
  );
  window.addEventListener("pagehide", save, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        release();
        save();
        audio?.suspend();
        city.hush();
        rides.hush();
        air.hush();
      } else {
        city.wake();
        last = performance.now();
        elapsed = 0;
        dirty = true;
        if (sound && !lost) audio?.resume();
      }
    },
    { signal },
  );
  const clamp = (n: number) => Math.max(-1.48, Math.min(1.48, n));
  // At the speed that the player likes.
  function turn(x: number, y: number) {
    const { look, flip } = prefs();
    p.yaw -= x * look;
    p.pitch = clamp(p.pitch - y * look * (flip ? -1 : 1));
  }
  window.addEventListener(
    "mousemove",
    (e) => {
      if (photo.active) {
        if (e.buttons === 1 && e.target === canvas)
          photo.look(e.movementX * 0.003, e.movementY * 0.003);
        return;
      }
      if (city.open && e.buttons === 1 && e.target === canvas) {
        city.spin(e.movementX);
        return;
      }
      if (
        playing &&
        !busy &&
        !city.open &&
        p.vehicle === undefined &&
        (document.pointerLockElement || e.buttons === 1)
      ) {
        turn(e.movementX * 0.002, e.movementY * 0.002);
      }
    },
    { signal },
  );
  const key = (s: string) => Number(keys.has(s));
  let burning = false,
    rescuedUntil = -1;
  function step(dt: number) {
    if (id === "earth") yieldToVisitor(p, dt, radius(rider(p)) - 0.35);
    p.time += dt;
    if (id === "earth") {
      follow(p, dt, env.wild?.roaming);
      spar.tick(p);
    }
    if (env.motors) {
      env.motors.step(
        p,
        dt,
        city.open ? 0 : key("KeyW") - key("KeyS") + controls.movement.forward,
        city.open ? 0 : key("KeyD") - key("KeyA") + controls.movement.right,
        city.open || handBrake || keys.has("Space"),
        env.weather.wet,
        env.blocks,
        nitro.held(),
      );
      if (p.vehicle !== undefined) return;
      env.physics?.trackBuses(p, env.motors.buses);
    }
    p.yaw += (key("ArrowLeft") - key("ArrowRight")) * dt * 1.6;
    p.pitch = clamp(p.pitch + (key("ArrowUp") - key("ArrowDown")) * dt);
    const free = Number(!city.open);
    const f = free * (key("KeyW") - key("KeyS") + controls.movement.forward),
      r = free * (key("KeyD") - key("KeyA") + controls.movement.right),
      len = Math.hypot(f, r);
    const analog = Math.hypot(
      controls.movement.forward,
      controls.movement.right,
    );
    speed = !len
      ? 0
      : analog > 0
        ? analog * (analog > 0.88 ? 3.8 : 1.7)
        : key("ShiftLeft") || key("ShiftRight")
          ? 3.8
          : 1.5;
    speed *= city.boost;
    if (p.mount === "sky") {
      burning = exposure(p, y, y, dt);
      const from = { x: p.x, z: p.z };
      soar(p, dt, f, r, () => landingClear(p, env.blocks));
      if (course && p.mount !== "sky") course = undefined;
      if (course) {
        const result = advance(course, from, p, dt);
        if (result === "miss") say("Missed · +4 s", 1.5);
        if (result === "done") {
          const time = course.time,
            best = record(time);
          say(
            "Gorge run " +
              time.toFixed(1) +
              " s · " +
              (best === time ? "New best" : "Best " + best.toFixed(1) + " s"),
            8,
          );
          if (!course.missed) log.unlock(14);
          course = undefined;
        }
      }
      y = height("earth", p.x, p.z);
      speed = 0;
      vy = 0;
      return;
    }
    if (air.active) {
      const from = y;
      y = air.step(
        dt,
        p,
        {
          forward: f,
          right: r,
          lift:
            Number(handBrake || keys.has("Space")) -
            Number(keys.has("KeyC") || keys.has("KeyQ")),
        },
        env.blocks,
        env.motors?.buses,
      );
      speed = 0;
      vy = (y - from) / dt;
      return;
    }
    if (wing) {
      const state = glide(
        wing,
        p,
        dt,
        f * 0.9 - (p.pitch + 0.1) * 1.3,
        r,
        env.blocks,
      );
      const g = wing;
      p.streetY = y = g.y;
      speed = 0;
      vy = g.rise;
      if (state === "flying") return;
      const s = Math.sin(g.heading),
        c = Math.cos(g.heading),
        crash = state === "crashed",
        hard = crash || g.rise < -6 || g.speed > 20,
        v = crash ? -4 : g.speed * 0.6;
      // Touching down on the lookout hands back to the lift.
      if (
        !crash &&
        Math.abs(g.y - roof) < 0.5 &&
        Math.max(Math.abs(p.x - towerX), Math.abs(p.z - towerZ)) < 14
      ) {
        wing = undefined;
        delete p.streetY;
        const clamp = (n: number) => Math.max(-13.4, Math.min(13.4, n));
        p.x = towerX + clamp(p.x - towerX);
        p.z = towerZ + clamp(p.z - towerZ);
        p.express = { progress: 1, direction: 0 };
        return;
      }
      toss({
        y: g.y + 0.05,
        vx: -s * v,
        vy: hard && !crash ? 1.5 : 0,
        vz: -c * v,
        tumble: hard ? 1.4 : 0,
      });
      if (crash) say("Hit the wall · Falling");
      return;
    }
    if (line) {
      // Forward winds in, back hangs on, and any direction leans the swing.
      const s = Math.sin(p.yaw),
        c = Math.cos(p.yaw),
        k = 1 / Math.max(1, len);
      const at = swing(
        line,
        p,
        y,
        dt,
        { x: (r * c - f * s) * k, z: (-r * s - f * c) * k },
        f,
        env.blocks,
      );
      p.streetY = y = at.y;
      speed = 0;
      vy = line.v.y;
      if (at.state === "standing")
        toss({ y: at.y + 0.05, vx: 0, vy: 0, vz: 0, tumble: 0 });
      if (at.state === "slipped") {
        letGo();
        say("The hook slipped");
      }
      return;
    }
    if (crouch && !p.mount) speed *= 0.45;
    if (p.mount && len) speed = pace[homes[rider(p)].kind];
    const d = (dt * speed) / (len || 1),
      c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    const x = p.x,
      z = p.z,
      dx = d * (r * c - f * s),
      dz = d * (-r * s - f * c);
    if (p.depth !== undefined) {
      swim(p, dx * 1.8, dz * 1.8, dt);
      return;
    }
    if (p.express) {
      moveLookout(p, dt, dx, dz, reduced);
      y = altitude(p.express);
      if (!p.express) env.physics?.reset(p, env.blocks);
      return;
    }
    if (p.cab) {
      driveTrain(p, dt, f, handBrake || keys.has("Space"));
      speed = 0;
      return;
    }
    if (p.rail !== undefined) {
      const q = regionalTrain(p.rail, service(p, p.rail, p.time));
      p.x = q.x;
      p.z = q.z;
      y = lines[p.rail].y;
      speed = 0;
      return;
    }
    if (p.deck === "train") {
      moveDeck(p, 0, 0, dt);
      speed = 0;
      return;
    }
    if (env.physics) env.physics.step(p, dx, dz, dt, env.blocks);
    else move(id, p, dx, dz, env.blocks, env.wild?.roaming);
    speed = Math.hypot(p.x - x, p.z - z) / dt;
    phase += speed * dt * 4;
    if (env.physics) {
      y = p.elevation ?? env.physics.feet;
      vy = env.physics.fall;
      if (env.physics.tumbling > 0) spin += dt * 9;
      else spin = 0;
      const landed = env.physics.takeLanding();
      if (landed)
        say(landed > 25 ? "Rolled out of a long fall" : "Rolled with it");
      if (y > 8 && onTracks(p)) {
        if (speed > 3) log.unlock(11);
        const hit = struck(p, y);
        if (hit) {
          toss(hit);
          say("Clipped by the train");
          return;
        }
      }
      if (p.deck !== undefined || env.physics.interior) return;
    } else {
      vy -= 9.81 * dt;
      y += vy * dt;
      const floor = height(id, p.x, p.z);
      if (y <= floor) {
        y = floor;
        vy = 0;
      }
    }
    if (id === "earth") {
      burning = exposure(p, y, height("earth", p.x, p.z), dt);
      if (p.health === 0) {
        const [x, z] = worlds.earth.places["Ember Peak"];
        burning = false;
        rescuedUntil = p.time + 4;
        change("earth", {
          ...initial(),
          time: p.time,
          x,
          z,
          pitch: 0.44,
          yaw: Math.PI / 2,
          bond: p.bond,
          friends: p.friends,
          perch: p.perch,
        });
        return;
      }
    }
    if (
      Math.abs(p.x) < 1.9 &&
      Math.abs(p.z + 32) < 0.65 &&
      (p.streetY ?? 0) < 3
    )
      void cross();
  }
  let last = performance.now(),
    elapsed = 0,
    saved = 0;
  const frames: number[] = [];
  function frame(now: number) {
    // An unchanged menu needs no scene updates, streaming or GPU work.
    if (lost || document.hidden) return;
    if (!playing && !dirty && (started || reduced || now - last < 33)) return;
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (busy) return;
    if (playing) {
      if (budget.sample(dt)) resize();
      if (meter.isConnected)
        meter.textContent =
          budget.fps +
          " fps · " +
          renderer.info.render.calls +
          " draws · " +
          env.cells +
          " cells · " +
          env.pending +
          " queued · " +
          Math.round(renderer.getPixelRatio() * 100) +
          "%";
      frames.push(dt * 1000);
      if (frames.length > 240) frames.shift();
      if (photo.active) {
        photo.look(
          (key("ArrowRight") - key("ArrowLeft")) * dt * 1.4,
          (key("ArrowDown") - key("ArrowUp")) * dt,
        );
        photo.move(
          Math.min(0.1, dt),
          key("KeyW") - key("KeyS") + controls.movement.forward,
          key("KeyD") - key("KeyA") + controls.movement.right,
          key("KeyE") - key("KeyQ"),
          keys.has("ShiftLeft"),
          { x: p.x, y: (p.air?.y ?? wing?.y ?? y) + 1.5, z: p.z },
          (a, b) => height(id, a, b),
        );
        keys.seen();
        elapsed = 0;
        draw();
        return;
      }
      city.update(
        Math.min(0.1, dt),
        p,
        id === "city" && p.vehicle === undefined ? env.scene : undefined,
        true,
        p.time,
        speed,
      );
      rides.update(dt, p, id === "city");
      air.breathe();
      elapsed += Math.min(0.18, dt);
      while (elapsed >= 1 / 60 && !busy) {
        step(1 / 60);
        keys.seen();
        elapsed -= 1 / 60;
      }
      if (busy) return;
      if (now - saved > 1500) {
        save();
        saved = now;
      }
      const dest = worlds[id].exit;
      const distance = Math.hypot(p.x, p.z + 32);
      prepare(distance);
      msg.textContent =
        distance < 10
          ? "Through the arch · " +
            worlds[dest].name +
            " · " +
            (dest === "city" ? "Future" : "Late Jurassic")
          : "";
      refreshRide();
      if (p.air)
        msg.textContent =
          (p.air.landing
            ? "Landing"
            : p.air.effort > 0.4
              ? "Flying"
              : "Gliding") +
          " · " +
          Math.round(p.air.speed * 3.6) +
          " km/h · " +
          Math.round(p.air.y - y) +
          " m";
      if (course)
        msg.textContent =
          "Ring " +
          (course.next + 1) +
          " / " +
          rings.length +
          " · " +
          course.time.toFixed(1) +
          " s";
      if (p.depth)
        msg.textContent =
          "Blue Reach · " + p.depth.toFixed(1) + " m · Look up or down to swim";
      if (id === "earth" && p.meal)
        msg.textContent =
          p.time - p.meal.start < 3.6
            ? "Offering fern shoots…"
            : "The dinosaur ate your offering";
      if (
        p.vehicle !== undefined &&
        !city.open &&
        Math.abs(env.motors!.v.speed) < 0.35
      )
        msg.textContent = touch
          ? "Brake to stop · Steer and accelerate with Brake to drift"
          : "W / S · Accelerate / reverse    A / D · Steer    Space · Brake / drift";
      if (p.express)
        msg.textContent = p.express.direction
          ? "Skyline Tower · " + Math.round(y) + " m"
          : "260 m · " +
            ["N", "NW", "W", "SW", "S", "SE", "E", "NE"][
              ((Math.round((p.yaw * 4) / Math.PI) % 8) + 8) % 8
            ] +
            " · Lift on north edge";
      if (p.rail !== undefined) {
        const t = regionalTrain(p.rail, service(p, p.rail, p.time));
        msg.textContent =
          lines[p.rail].name + " · Next stop " + (t.from + t.dir + 1);
      }
      if (p.deck === 0 || p.deck === 1)
        msg.textContent =
          Math.abs(p.x - (p.deck === 0 ? 0 : 500)) >= 9
            ? "Walk to the center to board"
            : "Walk to either end for the street lift";
      if (p.cab)
        msg.textContent =
          p.cab.hold > 0
            ? "Station stop · " + Math.ceil(p.cab.hold) + " s"
            : touch
              ? "Stick to accelerate · Brake to slow"
              : keyed("W · Power   S / Space · Brake   V · View");
      if (wing)
        msg.textContent =
          Math.round(wing.speed * 3.6) + " km/h · " + Math.round(wing.y) + " m";
      if (air.active) msg.textContent = air.text() ?? "";
      if (env.wild?.stampede && Math.hypot(p.x + 2200, p.z) < 120)
        log.unlock(15);
      const room = env.physics?.interior;
      if (room && p.elevation !== undefined) {
        if (room.lift) {
          const lift = room.lift;
          const index = Math.round(p.elevation / level);
          const atLanding = Math.abs(p.elevation - index * level) < 0.15;
          if (lift.status) msg.textContent = lift.status;
          else if (!lift.inside && atLanding) {
            if (index === 0 && p.z > room.venue.z + 2)
              msg.textContent = "Lift straight ahead · stairs on the right";
            else if (index > 0)
              msg.textContent = index + 1 + "F · " + lift.tower.floors[index];
          }
        } else if (
          p.elevation < 0.15 &&
          p.z > room.venue.z + 7 &&
          Math.abs(p.x - room.venue.x) < 3
        )
          msg.textContent = "Upper floor · stairs on the right";
        else if (
          p.elevation > 5 &&
          p.x - room.venue.x > 8 &&
          p.z < room.venue.z - 4
        )
          msg.textContent =
            ("upper" in room.venue ? room.venue.upper : "Landing") +
            " · turn left";
      }
      if (env.physics && !msg.textContent && p.vehicle === undefined) {
        const local = env.physics
          .snapshot()
          .find((a) => a.activity && Math.hypot(a.x - p.x, a.z - p.z) < 5);
        if (local)
          msg.textContent =
            ["Kai", "Mira", "Alex"][local.id - 100] + " · " + local.activity;
      }
      if (id === "earth" && !p.air) {
        if (p.time < rescuedUntil && rescuedUntil - p.time <= 4)
          msg.textContent = "Rescued · Back at Ember Peak";
        else if (burning)
          msg.textContent = "Lava burns · Get off the glowing rock!";
        else if (spar.status(p.time, touch))
          msg.textContent = spar.status(p.time, touch);
        else if (ventDistance(p.x, p.z) < 2000) {
          const e = activity(p.time);
          msg.textContent =
            e.warning > 0
              ? "Tremors · Eruption imminent"
              : env.wild?.stampede && Math.abs(p.x + 2200) < 150
                ? "Stampede! The herd will split around you"
                : e.power > 0
                  ? "Ember Peak erupting · Avoid lava"
                  : e.surge > 0
                    ? "Lava cooling · Keep clear"
                    : "Ember Peak · Follow the tan trail east to descend";
        }
      }
      if (now < noticeUntil) msg.textContent = notice;
      const minutes = (480 + Math.floor(p.time * 1.2)) % 1440;
      clock.textContent =
        worlds[id].name +
        "　" +
        String(Math.floor(minutes / 60)).padStart(2, "0") +
        ":" +
        String(minutes % 60).padStart(2, "0") +
        (id === "earth" && frost(p.x, p.z) > 0.5
          ? " · Ice Age valley ❄"
          : env.weather.label === "Clear"
            ? ""
            : " · " + env.weather.label) +
        (id === "earth" &&
        (p.health !== undefined || ventDistance(p.x, p.z) < 2000)
          ? " · ♥ " + Math.ceil(p.health ?? 100)
          : "");
    } else if (!started && !reduced) preview += dt;
    env.stream(p.x, p.z, low);
    draw();
    audio?.update(
      id,
      p.x,
      p.z,
      p.yaw,
      sound && playing,
      env.weather,
      p.time,
      p.cab?.speed,
      service(p, localLine, p.time),
      env.wild ? () => env.wild!.voices(p) : undefined,
      p.vehicle === undefined
        ? undefined
        : { model: p.vehicle, v: env.motors!.v },
    );
  }
  Object.assign(window, {
    diagnostics: () => ({
      id,
      ...p,
      playing,
      busy,
      lost,
      rendered,
      weather: env.weather,
      spar: spar.active ? spar : undefined,
      volcano: id === "earth" ? activity(p.time) : undefined,
      burning,
      third,
      seated,
      crouch,
      rigged: env.scene.userData.rigged,
      avatarVisible: avatar.body.visible,
      cells: env.cells,
      fps: budget.fps,
      pending: env.pending,
      pixelRatio: renderer.getPixelRatio(),
      graphics,
      scale: budget.scale,
      buffer: [canvas.width, canvas.height],
      effects: screen.effects,
      streamMs: env.streamMs,
      feet: y,
      velocity: env.motors?.v.speed,
      nitro: env.motors?.v.nitro,
      boosting: env.motors?.v.boosting,
      skid: env.motors?.v.skid,
      gliding: !!wing,
      grappling: !!line,
      airborne: !!env.physics?.airborne,
      hook: !!target,
      framing: photo.active,
      course,
      stampede: env.wild?.stampede,
      tumbling: env.physics?.tumbling ?? 0,
      city: city.state,
      sport: air.state,
      radio: rides.playing ? rides.station : undefined,
      hop: rides.springs.lift,
      kits: rides.kits,
      shift: board.shift,
      pedestrians: env.physics?.snapshot(),
      guests: env.physics?.guests,
      ...renderer.info.memory,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      frames,
    }),
  });
  if (change(id, read(id)) || change(id, initial()))
    renderer.setAnimationLoop(
      steady(frame, () => {
        busy = false;
        pause();
        ui.setState({
          error: "Something went wrong. Your place is saved. Resume or reload.",
        });
      }),
    );
  else
    ui.setState({ error: "This scene could not load. Reload to try again." });
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      lost = true;
      ++revision;
      if (busy) {
        p.x = 0;
        p.z = -27;
        p.yaw = 0;
        p.pitch = 0;
        y = height(id, 0, -27);
        speed = vy = 0;
      }
      busy = false;
      veil.style.opacity = "0";
      cancelStage();
      audio?.suspend();
      pause();
      ui.setState({
        error: "Graphics interrupted. Waiting for WebGL to recover…",
      });
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      // Three rebuilds its renderer before this handler. Re-upload from CPU assets.
      lost = false;
      try {
        resize();
        draw();
        ui.setState({ error: "" });
        menu();
        msg.textContent = "Graphics restored. Resume when ready.";
        if (sound && !document.hidden) audio?.resume();
      } catch {
        lost = true;
        ui.setState({
          error:
            "Graphics could not restart. Reload to recover your last saved position.",
        });
      }
    },
    { signal },
  );
  return {
    play,
    pause,
    chooseFloor,
    photo() {
      play();
      if (!photo.active) togglePhoto();
    },
    select(i: Id) {
      if (i !== id) {
        save();
        change(i, read(i));
      }
    },
    travel(name: string, x: number, z: number) {
      env.motors?.recall(name);
      const express = expressStops.find((q) => q.name === name);
      const view =
        views[name] ??
        (express ? [-0.18, express.yaw] : undefined) ??
        (models.some((m) => m.name === name) ? [-0.18, 0.74] : undefined);
      if (name === "Feeding bank") {
        const target = muzzle(0, p);
        x = target.x;
        z = Math.max(-9, target.z + 5.5);
      }
      if (
        change(id, {
          ...initial(),
          time: p.time,
          health: p.health,
          burnTime: p.burnTime,
          delays: p.delays,
          bond: p.bond,
          friends: p.friends,
          items: p.items,
          x,
          z,
          pitch: view?.[0] ?? 0,
          yaw: view?.[1] ?? 0,
        })
      )
        play();
    },
    resetPosition() {
      change(id, {
        ...initial(),
        time: p.time,
        delays: p.delays,
        bond: p.bond,
        friends: p.friends,
        items: p.items,
      });
    },
    reset() {
      change(id, initial());
      save();
    },
    motion() {
      dirty = true;
      reduced = !reduced;
      menu();
    },
    toggleAudio() {
      audio ??= ambience();
      dirty = true;
      sound = !sound;
      menu();
    },
    dispose() {
      save();
      board.dispose();
      city.dispose();
      rides.dispose();
      air.dispose();
      events.abort();
      renderer.setAnimationLoop(null);
      cancelStage();
      env?.dispose();
      audio?.dispose();
      screen.dispose();
      renderer.dispose();
      avatar.dispose();
      aerials.dispose();
      photo.dispose();
      meter.remove();
      canvas.remove();
      Reflect.deleteProperty(window, "diagnostics");
    },
  };
}
