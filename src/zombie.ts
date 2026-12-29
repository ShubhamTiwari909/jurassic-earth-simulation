import { keyed, prefs } from "./prefs";
import { Held } from "./held";
import { guard, steady, trouble } from "./steady";
import { tyreSmoke } from "./tyre-smoke";
import { chooser, type Blow } from "./blow";
import { falls, lifetime, standing, type Solid } from "./falls";
import { gore, levels, saveLevel, savedLevel } from "./gore";
import { nearestRigs, reactions } from "./crowd-detail";
import { nitroControl } from "./nitro";
import { settings, watch } from "./quality";
import { sky } from "./sky";
import { display } from "./display";
import { FrameBudget } from "./performance";
import { forecast } from "./weather";
import { journal } from "./journal";
import { build } from "./vehicles";
import { kerb } from "./climbs";
import { models } from "./driving";
import { survivalAudio } from "./survival-audio";
import * as T from "three";
import { touchControls } from "./controls";
import { gamepad, layouts } from "./gamepad";
import {
  winding,
  outbreak,
  type Infected,
  daylight,
  sunClock,
  weapons,
  strains,
  waveSize,
  builds,
  crossbow,
  flamer,
  grenade,
  stocked,
  itemName,
  type Impact,
} from "./outbreak";
import { arms } from "./arms";
import { material, model, type Rig } from "./arsenal";
import { debris } from "./debris";
import { clearing, jungle, outline, raptor } from "./jungle";
import { ruins, infected as undead } from "./ruins";
import { parts } from "./parts";
import { wildsView } from "./wilds-view";
import { depthsView } from "./depths-view";
import { havenView } from "./haven-view";
import { luresView } from "./lures-view";
import { extrasView, fitting } from "./extras-view";
import { perksView } from "./perks-view";
import { career, wages, type Fact } from "./career";
import { careerView } from "./career-view";
import { liveView } from "./live-view";
import { riftView } from "./rift-view";
import { best, score, today } from "./daily";
import { name as dogName } from "./hound";
import { radioCost, throwables } from "./senses";
import { inYard, yard } from "./haven";
import { dig, pits } from "./depths";
import { riverView } from "./river-view";
import { bed, onBridge, panels, quay, river, shore } from "./shore";
import { upstairs } from "./upstairs";
import { undead as risen } from "./undead";

export function mountZombie(host: HTMLDivElement, hunt = false) {
  // Dino Survival shares the rules and screens with its own arena and save.
  const saveKey = hunt ? "wb-hunt" : "wb-run",
    arena = hunt ? jungle() : undefined,
    pack = arena?.strains ?? strains,
    size = arena?.size ?? waveSize,
    infected = hunt ? raptor : undead;
  const get = (s: string) => host.querySelector<HTMLElement>(s)!;
  let audio: ReturnType<typeof survivalAudio> | undefined,
    sound = true;
  const fallen = falls();
  const fate = chooser(),
    struck = new WeakMap<object, Blow>();
  // Bodies that may lie around at once.
  const room = () =>
    Math.round(
      { low: 10, medium: 18, high: 28, ultra: 40 }[graphics.tier] *
        (budget.scale > 0.75 ? 1 : 0.5),
    );
  // Whatever a falling body can land on or hit.
  function around(x: number, y: number, z: number) {
    const list: Solid[] = game.world
        .around(x, z, 6)
        .filter((b) => (b.lo ?? 0) < y + 3 && b.h > y - 6),
      near = (b: Solid) =>
        Math.abs(b.x - x) < b.w / 2 + 9 && Math.abs(b.z - z) < b.d / 2 + 9;
    for (const b of game.towers)
      if (near({ ...b, w: 41, d: 41 }))
        list.push({ x: b.x, z: b.z, w: 41, d: 41, h: kerb });
    for (const b of game.defenses) if (!b.trap && near(b)) list.push(b);
    for (const a of game.cars) {
      if (a === game.car || Math.hypot(a.x - x, a.z - z) > 11) continue;
      const { w, d } = models[a.model];
      list.push(
        { x: a.x, z: a.z, yaw: a.yaw, w, d, lo: a.y, h: a.y + 0.85 },
        {
          x: a.x,
          z: a.z,
          yaw: a.yaw,
          w: w * 0.85,
          d: d * 0.5,
          lo: a.y,
          h: a.y + 1.35,
        },
      );
    }
    return list;
  }
  function strike(e: Infected, blow: Blow, killed = false) {
    if (hunt) return;
    struck.set(e, blow);
    if (sound && blow.zone === "head") audio?.play("head", p.gun);
    if (e.wet) return stream?.ripple(e.x, e.z, 1.4);
    if (!reduced.matches && blow.cause !== "blast")
      blood?.strike(blow, e.y ?? 0, killed);
  }
  function topple(e: Infected, blow: Blow) {
    strike(e, blow, true);
    if (hunt || Math.hypot(p.x - e.x, p.z - e.z) > 90) return;
    const boss = game.boss?.enemy === e ? game.boss.variant : undefined,
      { height, coat } = pack[e.kind],
      yaw = Math.atan2(p.x - e.x, p.z - e.z),
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      id = game.enemies.indexOf(e),
      scale = (height / 1.82) * (boss === undefined ? 1 : 2.2);
    const body = fallen.next(room());
    body.start(
      {
        // Without a pose on screen, fall from an ordinary standing one.
        ...(flesh?.launch(e) ?? {
          points: standing.map(
            (v) =>
              new T.Vector3(
                e.x + (v.x * c + v.z * s) * scale,
                (e.y ?? 0) + v.y * scale * (e.crawl ? 0.35 : 1),
                e.z + (v.z * c - v.x * s) * scale,
              ),
          ),
          rest: standing,
          scale,
          speed: pack[e.kind].speed,
        }),
        yaw,
        kind: e.kind,
        id,
        coat,
        boss,
        member: id >= game.hordeStart,
        spore: e.spore,
        solids: around(e.x, e.y ?? 0, e.z),
        bed: (x, z) =>
          deep && e.y! < -1.5 ? Math.max(-14, game.ground(x, z, e.y!)) : bed(x),
      },
      blow,
      fate(blow, e.crawl),
    );
    // Without motion, the body simply lies where it would have landed.
    if (reduced.matches) while (!body.asleep) body.step();
  }
  let shiver: ((strength: number) => void) | undefined;
  const game = outbreak(
      Math.random,
      (event, gun) => {
        if (sound) audio?.play(event, gun);
        if (event === "hurt") shiver?.(0.8);
        if (event === "stomp") shiver?.(0.5);
        if (event === "shot") fired(gun);
      },
      arena,
      strike,
      topple,
      impact,
    ),
    p = game.player;
  const log = journal(host);
  let restored: ReturnType<typeof game.resume> | undefined;
  try {
    restored = game.resume(localStorage.getItem(saveKey));
  } catch {}
  let graphics = settings(),
    low = graphics.low;
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const screen = display(renderer, () => graphics),
    budget = new FrameBudget(
      graphics.effects ? 60 : 30,
      new URLSearchParams(location.search).has("fixedQuality"),
    );
  const canvas = renderer.domElement;
  host.appendChild(canvas);
  const scene = new T.Scene(),
    smoke = tyreSmoke(scene),
    camera = new T.PerspectiveCamera(68, 1, 0.028, 220);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  scene.add(camera);
  const streets = new T.Group();
  scene.add(streets);
  if (hunt) clearing(scene, game.walls);
  else ruins(streets, game.walls);
  const above = hunt
    ? undefined
    : upstairs(
        streets,
        game.blocks.filter((b) => b.h > dig && !(b.ramp && (b.lo ?? 0) < -1)),
        game.ladders.filter((l) => !l.vine && l.lo > -1),
        game.zips,
      );
  const stream = hunt ? undefined : riverView(scene, !low);
  const forest = game.wild ? wildsView(scene, game.wild, !low) : undefined;
  const { deep } = game,
    cellar = deep ? depthsView(scene, deep, !low) : undefined,
    { home } = game,
    camp = home ? havenView(scene, home) : undefined,
    aimless = host.querySelector<HTMLElement>("#goal"),
    finale = host.querySelector<HTMLElement>("#ending");
  const { wits } = game,
    decoys = wits ? luresView(scene) : undefined,
    // Which way everyone looks, so that they turn and do not snap round.
    facing = new WeakMap<object, number>(),
    shocked = new WeakSet<object>();
  let escaped = home?.state.stage === "away";
  // The street stays out of sight deep underground, and the other way round.
  const layer = { high: true, low: false },
    shown = (y = 0) => (y < -1.5 ? layer.low : layer.high);
  let drip = 0;
  // The air gets thicker and greener under the trees.
  const haze = { haze: 0xe6c3a4, fog: 0.011 },
    leafy = new T.Color();
  let sway = 0,
    ripples = 0;
  // The same sky, sunlight and weather as exploration, on a two-minute day.
  const air = sky(scene, "city", hunt ? { haze: 0xa9ccb0, fog: 0.019 } : haze);
  const torch = new T.SpotLight(0xfff1d8, 0, 46, 0.46, 0.75, 1.2),
    muzzle = new T.PointLight(0xffb658, 0, 22, 1.6);
  torch.position.set(0, 0.05, -1.3);
  torch.target.position.set(0, -0.5, -12);
  muzzle.position.set(0.2, -0.1, -1.4);
  camera.add(torch, torch.target, muzzle);
  const moon = new T.Mesh(
    new T.SphereGeometry(8, 24, 16),
    new T.MeshBasicMaterial({ fog: false }),
  );
  scene.add(moon);
  const fort = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial(),
    24 * 6,
  );
  fort.frustumCulled = false;
  fort.castShadow = fort.receiveShadow = true;
  scene.add(fort);
  const rigs: ReturnType<typeof build>[][] = [[], []];
  // Rams, spikes and roof guns, made when a car first gets one.
  const steel = new Map<T.Object3D, ReturnType<typeof fitting>>();
  const extras = game.pal ? extrasView(scene, low) : undefined;
  // Guns and hands. Crates share one plain copy of the same surface.
  const held = arms(camera, renderer, !low),
    litter = debris(scene),
    plain = material(false);
  const spot = new T.Vector3(),
    speed = new T.Vector3();
  let recoil = 0,
    glare = 1;
  function impact(hit: Impact) {
    if (!hit.block && stream && river(hit.x) && hit.y < game.water) {
      // The shot met the water before the bed.
      const back = (game.water - hit.y) / Math.max(0.05, -hit.dy);
      stream.ripple(hit.x - hit.dx * back, hit.z - hit.dz * back, 0.7);
      return;
    }
    const kind = litter.hit(hit, p.gun === 3 || p.gun === 5, glare);
    if (p.gun === crossbow) extras?.stick(hit);
    if (sound && kind === "metal") audio?.play("ping", p.gun);
  }
  function fired(id: number) {
    held.fire();
    const { kick, pellets } = weapons[id];
    recoil += kick * (reduced.matches ? 0.4 : 1);
    pitch = Math.min(1.3, pitch + kick * (reduced.matches ? 0.4 : 1));
    yaw += (Math.random() - 0.5) * kick * 0.5;
    if (id === grenade) return;
    camera.updateMatrixWorld();
    if (id === flamer) {
      extras?.spray(camera.localToWorld(held.muzzle(spot)), yaw, pitch);
      return;
    }
    if (id === crossbow) return;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    camera.localToWorld(held.muzzle(spot));
    if (!reduced.matches)
      litter.puff(spot, speed.set(-s * 1.4, 0, -c * 1.4), kick * 14, glare);
    if (!pellets) return;
    camera.localToWorld(held.port(spot));
    const out = 1.5 + Math.random() * 0.7;
    litter.eject(
      spot,
      speed.set(
        c * out + s * 0.3,
        1.5 + Math.random() * 0.6,
        -s * out + c * 0.3,
      ),
      id,
    );
  }
  const effects = Array.from({ length: 8 }, () => {
    const mesh = new T.Mesh(
      new T.IcosahedronGeometry(1, 2),
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    );
    scene.add(mesh);
    return mesh;
  });
  const monsters: ReturnType<typeof infected>[] = [];
  const bar = get("#boss"),
    health = bar.querySelector("progress")!;
  const reaction = reactions();
  const actors: ReturnType<typeof infected>[] = [];
  // Only the closest attackers need full skeletons. The rest share a draw.
  const crowd = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial(),
    (size(10) + 215) * 7 + 40 * 10,
  );
  crowd.frustumCulled = false;
  crowd.castShadow = crowd.receiveShadow = true;
  scene.add(crowd);
  const blood = hunt ? undefined : gore(scene),
    pooled = new Set<object>();
  let bloody = savedLevel();
  blood?.set(bloody);
  const flesh = hunt ? undefined : risen(scene, size(10) + 215);
  const part = new T.Object3D(),
    tint = new T.Color();
  const caches = game.crates.map((c) => {
    const root = new T.Group();
    scene.add(root);
    root.position.set(c.x, c.y, c.z);
    const b = parts(root),
      light = parts(root, true);
    b.box(0, 0.25, 0, 1, 0.48, 0.58, 0x263731);
    b.box(0, 0.51, 0, 1.06, 0.09, 0.63, 0x576456);
    for (const s of [-1, 1])
      b.box(s * 0.35, 0.27, 0, 0.054, 0.54, 0.66, 0x1a2024);
    if (c.gun === -3) light.box(0, 0.48, 0, 1.1, 0.1, 0.68, 0xff3d1f);
    else if (c.gun === -2) light.box(0, 0.48, 0, 1.1, 0.15, 0.68, 0xffba22);
    else if (c.gun < 0) {
      light.box(0, 0.25, 0, 0.29, 0.09, 0.61, 0xff6052);
      light.box(0, 0.25, 0, 0.09, 0.29, 0.61, 0xff6052);
    } else light.box(0, 0.44, 0, 1.02, 0.05, 0.62, 0x96ffca);
    b.finish();
    light.finish();
    return { root, id: -2, item: undefined as Rig | undefined };
  });
  const abort = new AbortController(),
    { signal } = abort;
  const touch =
    matchMedia("(any-pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  const keys = new Held();
  const nitro = nitroControl(host, signal, touch, keys);
  let yaw = restored?.yaw ?? 0,
    pitch = restored?.pitch ?? 0,
    aiming = false,
    turned = 0,
    pace = 0,
    paused = true,
    clock = 0,
    // The view follows the feet and the stance with a little delay.
    feet = p.y,
    stance = 1.55,
    last = 0;
  const pad = get("#walk"),
    shoot = get("#shoot"),
    menu = get("main"),
    action = get("#ride"),
    status = get("#vitals"),
    start = get("#go");
  watch(signal, (next) => {
    graphics = next;
    low = next.low;
    held.detail(!low);
    budget.reset(next.effects ? 60 : 30);
    renderer.shadowMap.enabled = !low;
    screen.retry();
    resize();
  });
  function resize() {
    renderer.setPixelRatio(
      budget.ratio(graphics, touch, innerWidth, innerHeight, devicePixelRatio),
    );
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  function look(x: number, y: number) {
    if (paused) return;
    // Zoomed views turn more slowly.
    const { look, flip } = prefs(),
      rate = (0.003 * look * camera.fov) / 68;
    yaw -= x * rate;
    pitch = T.MathUtils.clamp(pitch - y * rate * (flip ? -1 : 1), -1.3, 1.3);
  }
  const stick = touchControls(pad, canvas, signal, look);
  // The directional pad takes a perk while cards are shown and builds otherwise.
  const pick = (card: string, other: string) => (down: boolean) =>
    down
      ? host.querySelector("#cards:not([hidden])")
        ? card
        : other
      : undefined;
  shiver = gamepad(
    host,
    signal,
    {
      ...layouts.fight,
      pedals: () => !!game.car,
      buttons: {
        ...layouts.fight.buttons,
        2: () => (action.hidden ? "KeyR" : "KeyE"),
        5: () => (game.car ? "KeyN" : "KeyV"),
        6: (down) => {
          aiming = down && !game.car;
        },
        7: () => (game.car ? undefined : "KeyF"),
        12: pick("Digit2", "KeyY"),
        14: pick("Digit1", "KeyB"),
        15: pick("Digit3", "KeyT"),
      },
    },
    stick.movement,
    look,
  ).rumble;
  const toggle = get("#survivalSound");
  toggle.removeAttribute("disabled");
  toggle.addEventListener(
    "click",
    () => {
      sound = !sound;
      toggle.textContent = sound ? "Sound on" : "Sound off";
      toggle.setAttribute("aria-pressed", String(sound));
    },
    { signal },
  );
  const vein = host.querySelector<HTMLElement>("#blood");
  function label() {
    if (vein) vein.textContent = "Blood: " + levels[bloody];
  }
  label();
  vein?.addEventListener(
    "click",
    () => {
      bloody = (bloody + 1) % levels.length;
      saveLevel(bloody);
      blood?.set(bloody);
      label();
      draw();
    },
    { signal },
  );
  let began = false,
    discard = false,
    saved = 0;
  // The type of run is chosen before it begins.
  const runs = host.querySelector<HTMLElement>("#runs"),
    choices = ["#runHorde", "#runSurvivor", "#runDaily"].map((s) =>
      host.querySelector<HTMLElement>(s),
    );
  // How the daily run stands, on the menu.
  const tally = host.querySelector<HTMLElement>("#daily");
  function rank() {
    if (!tally) return;
    tally.hidden = !game.daily;
    if (!game.daily) return;
    const now = score({
      points: game.rise.state.points,
      wave: p.wave,
      parts: home?.pieces.filter((f) => f.found).length ?? 0,
      saved: home?.folk.filter((f) => f.safe).length ?? 0,
      out: home?.state.stage === "away",
    });
    tally.textContent =
      "Daily run " +
      game.daily +
      (game.tough ? " · 60 harder zombies" : " · 240 zombies") +
      (began ? " · Score " + now : " · " + weapons[p.gun].name) +
      " · Your best " +
      best(game.daily, began ? now : 0);
  }
  // Tags, contracts and the locker. Only the city has them.
  const past = hunt ? undefined : career(today(), (text) => log.say(text));
  function dress() {
    if (!past) return;
    const items = past.items,
      has = (id: string) => items.some((i) => i.id === id);
    held.coat(items.find((i) => i.group === "finish")?.color);
    if (restored || began) return;
    game.outfit({
      scrap: has("scrap"),
      dog: has("dog"),
      car: has("car"),
      perk: has("perk"),
      gun: items.find((i) => i.group === "gun")?.gun,
    });
    rank();
  }
  const ledger = past && careerView(get("#career"), past, dress, signal);
  ledger?.draw();
  // How much of the run the contracts have already counted.
  const told = { kill: p.kills, ...game.feats };
  function tellContracts() {
    if (!past || paused) return;
    const { feats, rise } = game,
      now = { kill: p.kills, ...feats };
    for (const k of [
      "kill",
      "head",
      "blade",
      "car",
      "blast",
      "quiet",
      "boss",
      "built",
      "event",
      "rex",
    ] as const) {
      if (now[k] > told[k]) past.note(k, now[k] - told[k]);
      told[k] = now[k];
    }
    const best: [Fact, number][] = [
      ["chain", rise.state.chain],
      ["ride", Number(!!game.fauna?.riding)],
      ["wave", p.wave],
      ["night", daylight(p.elapsed).day],
      ["roof", game.body.grounded ? p.y : 0],
      ["jungle", Number(p.x > shore + 20 && p.y > -1)],
      ["mine", Number(p.x > shore && p.y < -4)],
      ["metro", Number(p.x < shore && p.y < -4 && !river(p.x))],
      ["part", Number(home?.pieces.some((f) => f.found) ?? false)],
      ["saved", Number(home?.folk.some((f) => f.safe) ?? false)],
      ["perk", rise.state.owned.reduce((a, b) => a + b, 0)],
    ];
    for (const [fact, n] of best) if (n) past.note(fact, n);
  }
  // Pays for the run so far. The end of a run also brings a report.
  function settleUp() {
    if (!past) return;
    const { state } = game.rise,
      out = home?.state.stage === "away",
      owed = wages({ points: state.points, wave: p.wave, out }),
      fresh = Math.max(0, owed - game.feats.paid);
    if (fresh) {
      past.pay(fresh);
      game.feats.paid = owed;
    }
    const ended = began && (!p.hp || escaped);
    if (ended) {
      const record = state.points > past.state.top;
      if (!p.hp) past.state.runs++;
      past.state.top = Math.max(past.state.top, state.points);
      ledger!.show({
        title: out
          ? "Escaped on day " + daylight(p.elapsed).day
          : `Fell in wave ${p.wave} on day ${daylight(p.elapsed).day}`,
        lines: [
          [
            "Points",
            state.points + (record && state.points ? " · Your best" : ""),
          ],
          ["Cleared", String(p.kills)],
          ["Headshots", String(game.feats.head)],
          ["Longest chain", String(state.best)],
          ["Tags earned", String(owed)],
        ],
      });
    } else ledger!.show(undefined);
    past.save();
  }
  function choose(pick: number) {
    const harder = pick === 1;
    game.choose(harder, pick === 2 ? today() : "");
    choices.forEach((b, i) =>
      b?.setAttribute("aria-pressed", String(i === pick)),
    );
    rank();
    if (pick === 2) return;
    try {
      localStorage.setItem("wb-run-type", harder ? "survivor" : "horde");
    } catch {}
  }
  if (runs && !restored) {
    runs.hidden = false;
    let last: string | null = null;
    try {
      last = localStorage.getItem("wb-run-type");
    } catch {}
    choose(last === "survivor" ? 1 : 0);
    choices.forEach((b, i) =>
      b?.addEventListener("click", () => choose(i), { signal }),
    );
  }
  dress();
  function saveRun() {
    if (!began || discard) return;
    try {
      if (p.hp) localStorage.setItem(saveKey, game.snapshot(yaw, pitch));
      else localStorage.removeItem(saveKey);
    } catch {}
  }
  window.addEventListener("pagehide", saveRun, { signal });
  get("#newRun").addEventListener(
    "click",
    () => {
      if (!confirm("Discard this run and start again?")) return;
      discard = true;
      try {
        localStorage.removeItem(saveKey);
      } catch {}
      location.reload();
    },
    { signal },
  );
  const touchKeys = ["#jump", "#duck", "#sights", "#reload", "#swing"];
  function pause(value: boolean) {
    if (!value && sound && !audio && window.AudioContext) {
      try {
        audio = survivalAudio();
      } catch {
        toggle.textContent = "Audio unavailable";
      }
    }
    audio?.pause(value || !sound);
    paused = value;
    if (!paused) {
      began = true;
      if (runs) runs.hidden = true;
    }
    if (paused) {
      settleUp();
      saveRun();
      rank();
    }
    const owned = get("#owned"),
      { points, best: chained } = game.rise.state;
    owned.hidden = !points;
    owned.textContent =
      points +
      " points · Longest chain " +
      chained +
      (growing.list() ? " · " + growing.list() : "");
    get("#newRun").hidden = !p.hp;
    log.draw("zombie", p, yaw, !paused, () => []);
    get("#workbench").hidden = value;
    if (paused) bar.hidden = true;
    keys.clear();
    nitro.show();
    aiming = false;
    stick.reset();
    menu.hidden = !paused;
    get("aside").hidden = get("#aim").hidden = paused;
    pad.hidden = shoot.hidden = paused || !touch;
    for (const id of touchKeys) get(id).hidden = paused || !touch;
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
    () => (p.hp && !broken ? pause(false) : location.reload()),
    { signal },
  );
  get("#menu").addEventListener("click", () => pause(true), { signal });
  get("#cycle").addEventListener("click", game.cycle, { signal });
  const growing = perksView(host, scene, game.rise, touch, signal);
  const happening =
    game.show && liveView(host, scene, game.show, () => game.fauna?.state.rex);
  const beasts = game.fauna && riftView(scene, game.fauna);
  let denied = 0;
  const where: Record<string, string> = {
    behind: "behind you",
    left: "on your left",
    right: "on your right",
  };
  function construct(trap: boolean) {
    if (!paused && !game.place(yaw, trap)) denied = clock + 1.3;
  }
  // Fingers need no key names.
  if (touch) {
    get("#wall").textContent = "Wall 2";
    get("#trap").textContent = "Trap 3";
  }
  const planner = host.querySelector<HTMLElement>("#plan");
  planner?.addEventListener("click", () => game.plan(), { signal });
  get("#wall").addEventListener("click", () => construct(false), { signal });
  get("#trap").addEventListener("click", () => construct(true), { signal });
  action.addEventListener("click", game.use, { signal });
  const flare = host.querySelector<HTMLElement>("#flare"),
    lampKey = host.querySelector<HTMLElement>("#lamp");
  flare?.addEventListener("click", () => game.flare(yaw, pitch), { signal });
  lampKey?.addEventListener("click", () => game.lamp(), { signal });
  host
    .querySelector("#swap")
    ?.addEventListener("click", () => game.swap(), { signal });
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.code === "KeyM" && paused) return;
      if (e.code === "Escape" || e.code === "KeyM") pause(true);
      if (paused) return;
      keys.add(e.code);
      if (!e.repeat && ["KeyB", "KeyT"].includes(e.code))
        construct(e.code === "KeyT");
      if (e.code === "KeyQ" && !e.repeat) game.cycle();
      if (e.code === "KeyE" && !e.repeat) game.use();
      if (e.code === "KeyC" && !e.repeat) game.crouch();
      if (e.code === "KeyR" && !e.repeat) game.reload();
      if (e.code === "KeyV" && !e.repeat) game.strike();
      if (deep && e.code === "KeyL" && !e.repeat) game.lamp();
      if (e.code === "KeyG" && !e.repeat) game.flare(yaw, pitch);
      if (deep && e.code === "KeyH" && !e.repeat) game.swap();
      if (planner && e.code === "KeyY" && !e.repeat) game.plan();
      if (/^Digit[1-3]$/.test(e.code) && !e.repeat)
        growing.pick(Number(e.code[5]) - 1);
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) leap();
      }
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
  shoot.addEventListener(
    "pointerdown",
    (e) => {
      if (paused || e.button !== 0) return;
      keys.add("Fire");
      shoot.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  for (const type of ["pointerup", "pointercancel"])
    shoot.addEventListener(type, () => keys.delete("Fire"), { signal });
  // Mouse events report each button, so aiming and firing can overlap.
  canvas.addEventListener(
    "mousedown",
    (e) => {
      if (paused) return;
      if (e.button === 0) keys.add("Fire");
      if (e.button === 2) aiming = true;
    },
    { signal },
  );
  window.addEventListener(
    "mouseup",
    (e) => {
      if (e.button === 0) keys.delete("Fire");
      if (e.button === 2) aiming = false;
    },
    { signal },
  );
  const axis = (pos: string, neg: string) =>
    Number(keys.has(pos)) - Number(keys.has(neg));
  // World speed asked for by the keys or the stick.
  function wanted() {
    const f = axis("KeyW", "KeyS") + stick.movement.forward,
      r = axis("KeyD", "KeyA") + stick.movement.right,
      v = (keys.has("ShiftLeft") ? 6 : 3.65) / Math.max(1, Math.hypot(f, r)),
      s = Math.sin(yaw),
      c = Math.cos(yaw);
    return { f, r, dx: v * (r * c - f * s), dz: v * (-r * s - f * c) };
  }
  function leap() {
    const { dx, dz } = wanted();
    game.hop(dx, dz, yaw);
  }
  get("#jump").addEventListener("click", leap, { signal });
  get("#duck").addEventListener("click", () => game.crouch(), { signal });
  get("#sights").addEventListener("click", () => (aiming = !aiming), {
    signal,
  });
  get("#reload").addEventListener("click", game.reload, { signal });
  get("#swing").addEventListener("click", game.strike, { signal });
  function update(dt: number) {
    yaw += axis("ArrowLeft", "ArrowRight") * dt * 1.8;
    look(0, axis("ArrowDown", "ArrowUp") * dt * 380);
    const { f, r, dx, dz } = wanted(),
      firing = keys.has("Fire") || keys.has("KeyF");
    if (game.car) {
      game.steer(dt, f, r, firing || keys.has("Space"), nitro.held());
      yaw = game.car.yaw;
      pitch = -0.08;
    }
    const { boat } = game,
      heading = boat?.yaw ?? 0;
    if (boat) game.helm(f, -r);
    game.aim(aiming);
    const { x: ox, z: oz } = p;
    game.level = prefs().level;
    game.step(dt, dx, dz, firing, yaw, pitch);
    // Look along with the boat as it turns.
    if (boat) yaw += boat.yaw - heading;
    pace += (Math.hypot(p.x - ox, p.z - oz) / dt - pace) * Math.min(1, dt * 10);
    // Most of the climb settles back by itself.
    const back = recoil * Math.min(1, dt * 7);
    recoil -= back;
    pitch -= back * 0.75;
    const off = p.y - feet;
    feet =
      Math.abs(off) > 1.2 || !game.body.grounded
        ? p.y
        : feet + off * Math.min(1, dt * 16);
    stance += (game.eye - p.y - stance) * Math.min(1, dt * 11);
    smoke.step(
      dt,
      game.car && game.car.y < 0.2 ? game.car : { x: 0, z: 0, yaw: 0 },
      game.car?.model,
      game.car && game.car.y > 0.2 ? 0 : game.engine.skid,
    );
    fallen.tick(dt);
    blood?.step(dt);
    for (const a of fallen.pool)
      if (a.asleep && !pooled.has(a) && a.age < lifetime) {
        pooled.add(a);
        const { x, y, z } = a.points[a.id % 2 ? 2 : 0];
        if (y > -0.3 || !river(x))
          blood?.settle(
            x,
            y < -1.5
              ? game.world.floor(x, z, y)
              : Math.max(0, y - 0.13 * a.scale),
            z,
            lifetime - a.age,
          );
      } else if (!a.asleep) pooled.delete(a);
    clock += dt;
    if (stream && clock > ripples) {
      // Rings around whatever is moving at the surface.
      ripples = clock + 0.32;
      if (game.body.swim) stream.ripple(p.x, p.z, 0.45);
      const b = game.boat;
      if (b && Math.abs(b.v) > 0.6)
        stream.ripple(
          b.x + Math.sin(b.yaw) * 2.6,
          b.z + Math.cos(b.yaw) * 2.6,
          1.5,
        );
      const near = game.enemies.filter(
        (e) => e.wet && e.hp > 0 && Math.hypot(e.x - p.x, e.z - p.z) < 32,
      );
      if (near.length) {
        const e = near[Math.floor(Math.random() * near.length)];
        stream.ripple(e.x, e.z, 0.9);
      }
    }
  }
  // `dt` is the time since the last frame, for arms and small effects.
  function draw(dt = 0) {
    const { flash, hit, hurt, marked } = game.effects();
    const now = daylight(p.elapsed),
      weather = forecast("zombie", p.elapsed, p.x, p.z);
    if (!paused && sound) audio?.storm(p.elapsed, weather.thunder, weather.pan);
    status.dataset.weather = weather.label;
    const woods = hunt
      ? 0
      : T.MathUtils.smoothstep(p.x, shore - 10, shore + 60);
    const murk = game.show?.fog ?? 0;
    haze.fog =
      0.011 +
      0.009 * woods * (p.y > 6 ? 0.4 : 1) +
      0.034 * murk * (p.y > 6 ? 0.5 : 1);
    air.update(sunClock(now.phase), p.x, p.z, low, reduced.matches, {
      weather,
      clock: p.elapsed,
      blood: now.blood ? 1 - now.light : 0,
    });
    if (woods && scene.fog)
      scene.fog.color.lerp(
        leafy.setRGB(0.27, 0.4, 0.24).multiplyScalar(0.08 + 0.92 * air.day),
        woods * (now.blood ? 0.25 : 0.72),
      );
    // Daylight fades on the way down.
    const buried =
        T.MathUtils.smoothstep(-p.y, 1.5, 7) * (deep && !river(p.x) ? 1 : 0),
      door = pits.some(
        (q) =>
          Math.hypot((q.x0 + q.x1) / 2 - p.x, (q.z0 + q.z1) / 2 - p.z) < 26,
      );
    layer.high = buried < 0.8 || door;
    layer.low = !!deep && (buried > 0 || door);
    if (buried) air.dim(buried);
    const dark = Math.max(buried, 1 - air.day),
      // Rooms are dim even by day.
      indoors = game.towers.some(
        (b) =>
          b.open &&
          p.y < b.h &&
          Math.abs(p.x - b.x) < 19 &&
          Math.abs(p.z - b.z) < 19,
      );
    torch.intensity =
      game.car || !game.headlamp
        ? 0
        : Math.max(110 * dark, indoors && !buried ? 34 : 0);
    // Tunnels need a wider beam than the open street.
    torch.angle = 0.46 + 0.3 * buried;
    above?.(p.x, p.z, game.body.zip ? camera.position : undefined);
    cellar?.update(p, clock, reduced.matches, layer.low);
    camp?.update(
      dt,
      p,
      clock,
      game.defenses.some((b) => b.gate),
      layer,
      reduced.matches,
    );
    guide();
    const yardLit = !!home && dark > 0.4 && p.y > -1 && inYard(p.x, p.z, 6);
    muzzle.intensity = reduced.matches ? 0 : Math.max(0, flash) * 900;
    muzzle.position.set(0.2, -0.1, -1.4);
    muzzle.color.setHex(0xffb658);
    const lamp:
      { x: number; y: number; z: number; d: number; hot: boolean } | undefined =
      cellar?.glow ??
      (yardLit
        ? { x: yard.x + 9, y: 3, z: yard.z - 6, d: 9, hot: false }
        : undefined);
    if (buried) torch.intensity *= lamp && lamp.d < 14 ? 0.4 : 0.75;
    if (lamp && !muzzle.intensity && (buried || lamp.hot || yardLit)) {
      // Between shots the same light stands in for the closest lamp or flare.
      camera.updateMatrixWorld();
      camera.worldToLocal(muzzle.position.set(lamp.x, lamp.y, lamp.z));
      muzzle.color.setHex(lamp.hot ? 0xff4422 : 0xffe2ad);
      muzzle.intensity = lamp.hot ? 26 : 34;
    }
    renderer.toneMappingExposure = 1.02 + 0.22 * dark;
    moon.visible = dark > 0.3;
    moon.material.color
      .setHex(now.blood ? 0xff3522 : 0xffedbd)
      .multiplyScalar(now.blood ? 2.2 : 1.5);
    moon.position.copy(air.sun).multiplyScalar(-150).add(camera.position);
    const usedCars = [0, 0];
    for (const a of game.cars) {
      if (!shown(a.y) || Math.hypot(a.x - p.x, a.z - p.z) > 115) continue;
      const pool = rigs[a.model],
        slot = usedCars[a.model]++;
      if (pool.length === slot) {
        pool.push(build(a.model));
        scene.add(pool[slot].root);
      }
      const rig = pool[slot];
      let kit = steel.get(rig.root);
      if (a.fit && !kit) {
        steel.set(rig.root, (kit = fitting(a.model)));
        rig.body.add(kit.root);
      }
      kit?.show(a.fit ?? 0, game.roof - a.yaw);
      rig.jet.visible = a === game.car && game.engine.boosting;
      rig.root.visible = true;
      rig.root.position.set(a.x, a.y, a.z);
      // Lean with the ramps of the bridge.
      const lean =
        a.y > 0.05 && onBridge(a.x, a.z)
          ? game.world.floor(a.x + 1, a.z, a.y + 0.4) -
            game.world.floor(a.x - 1, a.z, a.y + 0.4)
          : 0;
      rig.root.rotation.set(
        (-Math.sin(a.yaw) * -lean) / 2,
        a.yaw,
        (Math.cos(a.yaw) * lean) / 2,
        "YXZ",
      );
      rig.detail(
        Math.hypot(a.x - p.x, a.z - p.z),
        a === game.car && game.engine.speed * game.engine.acceleration < -2,
      );
      rig.body.rotation.x = a === game.car ? game.engine.pitch : 0;
      rig.body.rotation.z = a === game.car ? game.engine.lean : 0;
      for (const w of rig.wheels)
        w.rotation.x = a === game.car ? game.engine.spin : 0;
    }
    rigs.forEach((pool, i) => {
      for (let n = usedCars[i]; n < pool.length; n++)
        pool[n].root.visible = false;
    });
    nitro.show(!paused && game.car ? game.engine : undefined);
    shoot.textContent = game.car ? "Brake" : "Fire";
    camera.position.set(p.x, game.car ? game.car.y + 2.2 : feet + stance, p.z);
    // The deck moves in a storm, and small boats always do.
    const roll = reduced.matches
      ? 0
      : game.boat || game.body.swim
        ? 0.018 * Math.sin(clock * 1.4)
        : stream && p.y > 4 && onBridge(p.x, p.z)
          ? (0.002 + 0.012 * weather.storm) * Math.sin(clock * 1.3)
          : 0;
    sway += (roll - sway) * Math.min(1, dt * 4);
    // Heavy steps close by.
    if (beasts && beasts.shake > 0.01 && !reduced.matches)
      camera.position.y += Math.sin(clock * 42) * beasts.shake * 0.11;
    camera.rotation.set(pitch, yaw, sway, "YXZ");
    streets.visible = layer.high;
    forest?.update(
      layer.high ? p.x : -999,
      p.z,
      {
        clock,
        dark,
        storm: weather.storm,
        still: reduced.matches,
        far: p.x < shore ? 190 : p.y > 6 ? 165 : 112,
        low,
      },
      game.clouds,
    );
    stream?.update(dt, layer.high ? p.x : -999, {
      clock,
      level: game.water,
      storm: weather.storm,
      down: game.lift.down
        ? 1
        : game.lift.winch
          ? 1 - game.lift.winch / winding
          : 0,
      boats: game.boats,
      low,
      still: reduced.matches,
    });
    glare = 0.25 + 0.75 * air.day;
    if (!paused) {
      held.update(dt, {
        gun: p.gun,
        blade: p.blade,
        aspect: camera.aspect,
        loading: game.loading,
        swing: game.swing,
        aiming: aiming && game.aim(aiming),
        empty: !!weapons[p.gun].mag && !game.mags[p.gun],
        speed: game.car || !game.body.grounded ? 0 : pace,
        night: dark,
        turn: dt
          ? Math.atan2(Math.sin(yaw - turned), Math.cos(yaw - turned)) / dt / 4
          : 0,
        reduced: reduced.matches,
      });
      litter.tick(
        dt,
        (x, z, y) => game.world.floor(x, z, y),
        canvas.height * 0.75,
      );
    }
    turned = yaw;
    // Zoom in while aiming. The Marksman looks through its scope.
    const scoped = p.gun === 3 && held.aim > 0.9 && !game.car,
      zoom = [56, 48, 58, 15, 54, 54, 62, 48, 62, 38][p.gun],
      fov = game.car
        ? 68
        : scoped
          ? zoom
          : T.MathUtils.lerp(68, Math.max(40, zoom), held.aim);
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    get("#scope").hidden = paused || !scoped;
    get("#aim").style.opacity = held.aim > 0.6 ? "0" : "";
    const free = !game.car && !game.body.ladder && !game.body.vault;
    held.root.visible = free && !scoped;
    effects.forEach((mesh, i) => {
      const shot = game.shots[i],
        blast = game.blasts[i - game.shots.length],
        a = shot ?? blast;
      mesh.visible = !!a;
      if (!a) return;
      mesh.position.set(a.x, a.y, a.z);
      mesh.scale.setScalar(
        shot?.gun === grenade
          ? 0.16
          : shot
            ? 0.21
            : blast.radius * (1 - blast.life / 0.36),
      );
      mesh.material.color.setHex(
        shot?.gun === grenade ? 0xc7ff54 : shot ? 0xffef81 : 0xff7619,
      );
      mesh.material.opacity = shot ? 1 : blast.life * 1.8;
    });
    get("#cycle").hidden = !game.ammo.some((n) => n > 0);
    let horde = 0,
      alive = 0,
      hunting = 0,
      instances = 0,
      closest = Infinity,
      pan = 0;
    monsters.forEach((a) => (a.root.visible = false));
    const boss = game.boss;
    bar.hidden = paused || !boss || boss.enemy.hp <= 0;
    if (boss) {
      const { enemy, max, name, warning } = boss;
      health.max = max;
      health.value = enemy.hp;
      bar.querySelector("strong")!.textContent =
        name + "  /  " + enemy.hp + " HP" + (warning ? " • " + warning : "");
    }
    actors.forEach((actor) => (actor.root.visible = false));
    const real = flesh?.ready ? flesh : undefined;
    status.dataset.bodies = real ? "recorded" : "simple";
    status.dataset.fallen = String(
      fallen.pool.filter((a) => a.age < lifetime).length,
    );
    real?.begin(clock, dark, bloody);
    blood?.draw();
    // Bodies outside the view are skipped, except those casting shadows nearby.
    const wide =
        Math.atan(
          Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * camera.aspect,
        ) + 0.12,
      edge = Math.cos(
        Math.min(Math.PI, wide + Math.abs(pitch) * (p.y > 3 ? 1.3 : 0.6)),
      );
    const seen = (x: number, z: number, d: number) =>
      d < 16 ||
      (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw) > d * edge;
    heard.length = 0;
    const slots = real
      ? new Map<number, number>()
      : nearestRigs(game.enemies, p, game.hordeStart, pack.length, boss?.enemy);
    game.enemies.forEach((e, i) => {
      if (e.hp <= 0) return;
      alive++;
      if (!e.calm) hunting++;
      const member = i >= game.hordeStart;
      if (member) horde++;
      const dx = e.x - p.x,
        dz = e.z - p.z,
        d = Math.hypot(dx, dz, (e.y ?? 0) - p.y),
        rung = e.rung === undefined ? undefined : game.ladders[e.rung],
        hold = e.grip ?? rung,
        // Climbers face the wall. Everyone else faces the player, or the
        // place where they lost the player.
        lure = wits?.heed.get(e),
        look = hold
          ? Math.atan2(hold.nx, hold.nz)
          : lure
            ? Math.atan2(lure.x - e.x, lure.z - e.z)
            : e.calm
              ? wits!.drift(e, i, p.elapsed).a
              : game.hidden
                ? Math.atan2(game.trace.x - e.x, game.trace.z - e.z) +
                  0.6 * Math.sin(clock * 0.7 + i)
                : Math.atan2(-dx, -dz),
        shock = wits?.startled.get(e) ?? 0,
        angle = hunt || hold ? look : turning(e, look, dt),
        // Sample distant poses at 12 Hz, keeping one absolute phase across levels.
        time =
          d > 28 && boss?.enemy !== e ? Math.floor(clock * 12) / 12 : clock,
        t = time * (hunt ? 4 : 2.1 + pack[e.kind].speed * 2.2) + i * 3;
      if (shock && !shocked.has(e)) {
        shocked.add(e);
        if (!paused && sound && d < 45)
          audio?.from("notice", e.kind, 1 - d / 45, ...side(dx, dz, d));
      } else if (!shock) shocked.delete(e);
      if (wits && d < 26) heard.push({ e, d, dx, dz });
      const recoil = reaction(e, clock);
      if (d < closest) {
        closest = d;
        pan = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(0.01, d);
      }
      if (real) {
        const big = boss?.enemy === e;
        const { zone, side = 0 } = struck.get(e) ?? {},
          jolt = recoil * (big ? 0.3 : 1),
          to = side < 0 ? -1 : 1;
        real.add(e, {
          id: i,
          y: e.y ?? 0,
          climbing: !!hold,
          yaw: angle,
          distance: d,
          hit: recoil,
          // A shot head snaps back, a shot leg buckles, an arm turns the body.
          flinch:
            zone === "head"
              ? [-0.75 * jolt, 0.15 * to * jolt]
              : zone === "leg"
                ? [0.4 * jolt, 0.3 * to * jolt]
                : zone === "arm"
                  ? [-0.15 * jolt, 0.5 * to * jolt]
                  : [
                      -0.45 * jolt - 0.5 * Math.min(1, shock * 3),
                      0.2 * to * jolt,
                    ],
          biting: d < (big ? 2.6 : 1.8),
          low,
          visible: shown(e.y) && seen(e.x, e.z, d),
          member,
          spore: e.spore,
          boss: big ? boss.variant : undefined,
        });
        return;
      }
      if (boss?.enemy === e) {
        const k = boss.variant;
        if (!monsters[k]) {
          monsters[k] = infected(e.kind, false, k);
          scene.add(monsters[k].root);
        }
        const actor = monsters[k];
        actor.material.emissive.setHSL(
          (p.wave * 0.618) % 1,
          0.87,
          boss.warning ? 0.19 : 0.048,
        );
        actor.root.visible = true;
        actor.root.position.set(e.x, e.y ?? 0, e.z);
        actor.root.rotation.y = angle;
        actor.animate(
          t * (boss.speed > 4 ? 1.65 : 0.85),
          d < 2.6,
          recoil * 0.48,
        );
        return;
      }
      const id = slots.get(i);
      if (id !== undefined) {
        if (!actors[id]) {
          actors[id] = infected(e.kind, member);
          scene.add(actors[id].root);
        }
        const actor = actors[id];
        actor.root.visible = true;
        actor.root.position.set(e.x, e.y ?? 0, e.z);
        actor.root.rotation.y = angle;
        if (!hunt)
          actor.material.emissive.setHex(
            recoil > 0.38 ? 0x952e1a : d < 1.8 ? 0x440c04 : 0,
          );
        actor.animate(t, d < 1.8, recoil);
        return;
      }
      const { height, coat } = pack[e.kind],
        scale = height / 1.82,
        c = Math.cos(angle),
        s = Math.sin(angle);
      function limb(
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        depth: number,
        color: number,
        tilt = 0,
      ) {
        part.position.set(
          e.x + (x * c + z * s) * scale,
          (e.y ?? 0) + y * scale * (e.crawl ? 0.35 : 1),
          e.z + (z * c - x * s) * scale,
        );
        part.rotation.set(tilt, angle, 0, "YXZ");
        part.scale.set(w * scale, h * scale, depth * scale);
        part.updateMatrix();
        crowd.setMatrixAt(instances, part.matrix);
        crowd.setColorAt(instances++, tint.setHex(color));
      }
      if (hunt) {
        for (const a of outline(coat, t, member)) limb(...a);
        return;
      }
      limb(
        0,
        1.18,
        0.05,
        e.kind === 1 ? 0.43 : 0.33,
        0.5,
        0.22,
        recoil > 0.38 ? 0xff8051 : coat,
        0.24 - recoil * 0.5,
      );
      limb(0, 1.63, 0.2 - recoil * 0.29, 0.17, 0.2, 0.18, 0x848b68);
      for (const side of [-1, 1]) {
        limb(
          0.13 * side,
          0.46,
          0,
          0.12,
          0.52,
          0.14,
          0x2a3032,
          side * Math.sin(t) * 0.34,
        );
        limb(
          0.31 * side,
          1.19,
          0.29,
          0.095,
          0.42,
          0.11,
          member ? 0xcd4927 : coat,
          -1.15 + side * 0.22 * Math.sin(t),
        );
      }
    });
    if (real) {
      fallen.pool.forEach((a, i) => {
        const { x, z } = a.points[0],
          d = Math.hypot(x - p.x, z - p.z);
        real.fall(a, i, d, low, seen(x, z, d));
      });
      real.end();
    } else
      fallen.draw(part, (color) => {
        part.updateMatrix();
        crowd.setMatrixAt(instances, part.matrix);
        crowd.setColorAt(instances++, tint.setHex(color));
      });
    crowd.count = instances;
    crowd.instanceMatrix.needsUpdate = true;
    if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
    if (!paused && sound)
      audio?.rev(
        game.car && game.car.hull && game.car.fuel
          ? { model: game.car.model, v: game.engine }
          : undefined,
      );
    if (!paused && sound) {
      // Dead Streets places every voice. Elsewhere one stands for all.
      audio?.ambience(clock, wits ? 99 : closest, pan);
      if (wits) voices();
    }
    if (deep && !paused && sound) {
      if (buried > 0.8 && clock > drip) {
        drip = clock + 1.4 + Math.random() * 3.5;
        audio?.play("drip", 0);
      }
      const away = Math.min(
        ...deep.motors.map((m, i) =>
          deep.power[i] ? Math.hypot(m.x - p.x, m.z - p.z, m.y - p.y) : 99,
        ),
      );
      const rotor = camp?.noise ?? 0;
      if (rotor > 0.02) audio?.hum(27, 0.6 * rotor);
      else
        audio?.hum(
          deep.cart.aboard ? 40 + deep.cart.v * 9 : 58,
          deep.cart.aboard ? 0.16 : 0.2 * Math.max(0, 1 - away / 26) ** 2,
        );
    }
    game.crates.forEach((c, i) => {
      const a = caches[i];
      a.root.visible =
        !c.used && shown(c.y) && Math.hypot(c.x - p.x, c.z - p.z) < 60;
      if (!a.root.visible || c.gun < 0) return;
      if (a.id !== c.gun) {
        if (a.item) {
          a.root.remove(a.item);
          a.item.traverse((o) => o instanceof T.Mesh && o.geometry.dispose());
        }
        a.id = c.gun;
        a.item = model(a.id, plain);
        a.item.scale.setScalar(a.id === grenade ? 2.4 : 1.35);
        // Blades lie on their side.
        if (a.id >= weapons.length) a.item.rotation.z = 1.35;
        a.root.add(a.item);
      }
      a.item!.position.set(0.14, 0.96 + 0.06 * Math.sin(clock * 2), 0);
      a.item!.rotation.y =
        (a.id >= weapons.length ? 0 : 1.57) + Math.sin(clock) * 0.38;
    });
    get("#workbench").hidden = paused || !!game.car;
    get("#workbench span").textContent =
      denied > clock ? "Cannot place" : p.scrap + " scrap";
    if (flare)
      flare.textContent =
        (touch ? "" : keyed("G · ")) +
        throwables[p.hand] +
        " " +
        [p.flares, p.bottles, radioCost][p.hand];
    if (wits) decoys?.(wits.thrown, wits.lures, game.alarms, clock);
    extras?.update(
      paused ? 0 : dt,
      clock,
      canvas.height,
      p,
      game.pal!.dog,
      game.defenses,
      game.burning,
    );
    growing.update(dt, paused, game.arcs);
    happening?.update(dt, p, yaw, paused);
    beasts?.update(
      paused ? 0 : dt,
      p,
      game.show!.state.now === "rift" ? game.show!.state : undefined,
      low,
      (near) => sound && !paused && audio?.play("stomp", near),
    );
    if (planner) {
      const { name, cost } = builds[p.build];
      get("#trap").textContent =
        (touch ? "" : keyed("T · ")) + name + " " + cost;
    }
    if (lampKey) {
      lampKey.textContent = (touch ? "" : keyed("L · ")) + "Lamp";
      lampKey.style.opacity = game.headlamp ? "" : "0.5";
    }
    let count = 0;
    for (const b of game.defenses) {
      if (b.gate || b.kind) continue;
      for (let i = 0; i < 5; i++) {
        const post = i > 2;
        const along = b.w > b.d;
        const off = post ? (i === 3 ? -1.55 : 1.55) : 0;
        part.position.set(
          b.x + (along ? off : 0),
          (b.lo ?? 0) + (b.trap ? 0.1 : post ? 0.63 : 0.25 + i * 0.4),
          b.z + (along ? 0 : off),
        );
        part.scale.set(
          b.trap ? 2 : post ? 0.22 : b.w,
          b.trap ? 0.2 : post ? 1.34 : 0.3,
          b.trap ? 2 : post ? 0.22 : b.d,
        );
        part.rotation.set(0, 0, 0);
        part.updateMatrix();
        fort.setMatrixAt(count, part.matrix);
        fort.setColorAt(
          count++,
          tint.setHex(
            b.trap
              ? 0xf05c21
              : post
                ? 0x242422
                : b.hp < 40
                  ? 0x553421
                  : 0xb7864a,
          ),
        );
        if (b.trap) break;
      }
    }
    fort.count = count;
    fort.instanceMatrix.needsUpdate = true;
    if (fort.instanceColor) fort.instanceColor.needsUpdate = true;
    const near = game.nearby();
    action.hidden = paused || !near;
    if (near)
      action.textContent =
        (touch ? "" : keyed("E · ")) +
        (near.gun === -3
          ? "Take 3 flares"
          : near.gun === -2
            ? hunt
              ? "Supplies · scrap and first aid"
              : "Salvage + service nearest car"
            : near.gun < 0
              ? "Heal"
              : "Take " +
                itemName(near.gun) +
                (stocked(near.gun) ? " +5" : ""));
    const motor = game.motorAction();
    get("#duck").textContent = game.body.crouch ? "Stand" : "Crouch";
    for (const id of touchKeys)
      get(id).style.visibility = game.car ? "hidden" : "";
    get("#sights").classList.toggle("on", aiming);
    if (motor && !paused) {
      action.hidden = false;
      action.textContent = (touch ? "" : keyed("E · ")) + motor;
    }
    status.textContent = game.car
      ? Math.round(Math.abs(game.engine.speed) * 3.6) +
        " km/h · Fuel " +
        Math.ceil(game.car.fuel) +
        "% · Hull " +
        game.car.hull +
        "% · ♥ " +
        p.hp
      : (now.blood
          ? hunt
            ? "EMBER NIGHT "
            : "BLOOD MOON "
          : now.night
            ? "Night "
            : "Day ") +
        now.day +
        " · ♥ " +
        p.hp +
        "　 " +
        weapons[p.gun].name +
        (stocked(p.gun)
          ? " × " + game.ammo[p.gun]
          : game.loading !== undefined && p.gun !== 2
            ? " reloading"
            : " " + game.mags[p.gun] + " / ∞") +
        "　 Wave " +
        p.wave +
        "  /  " +
        p.kills +
        " kills · " +
        alive +
        " left" +
        (p.y > 2 ? " · " + Math.round(p.y) + " m up" : "") +
        (buried ? " · " + Math.round(-p.y) + " m below" : "") +
        (game.hidden ? " · HIDDEN" : "") +
        (wits ? " · " + hunting + " hunting" : "") +
        (game.body.swim ? " · Swimming, pistol only" : "") +
        (game.border ? " · End of the map, turn around" : "") +
        bridge() +
        (horde ? " · HORDE " + horde : "");
    if (game.pal && game.pal.dog.alert > 0)
      status.textContent +=
        " · " + dogName + " barks: danger " + where[game.pal.dog.side];
    if (game.rally > 0)
      status.textContent += hunt ? " · PACK CALL" : " · SIREN";
    get("#aim").textContent = hit > 0 ? "✕" : "+";
    // Gold marks a headshot.
    get("#aim").style.color = hit > 0 && marked ? "var(--gold)" : "";
    get("#aim").style.boxShadow = hurt > 0.67 ? "inset 0 0 100px #d32e19" : "";
    if (!paused) {
      if (p.kills >= 10) log.unlock(0);
      if (game.defenses.some((b) => !b.gate)) log.unlock(1);
      if (home?.state.stage === "away") log.unlock(20);
      if (home?.folk.every((f) => f.safe)) log.unlock(21);
      if (game.pal?.dog.tame) log.unlock(22);
      if (p.wave > 1) log.unlock(hunt ? 19 : 2);
      if (p.moons) log.unlock(3);
      if (game.feats.rex) log.unlock(23);
      if (game.fauna?.riding) log.unlock(24);
      tellContracts();
    }
    // Only what shares the player's level shows on the radar.
    const level = (y = 0) => p.y < -3 === y < -3;
    log.draw(
      "zombie",
      p,
      yaw,
      !paused,
      () => [
        ...game.enemies
          .filter((e) => e.hp > 0 && level(e.y))
          .map((e) => ({
            x: e.x,
            z: e.z,
            color: e.calm ? "#a8796f" : "#ff6154",
          })),
        ...game.crates
          .filter((c) => !c.used && level(c.y))
          .map((c) => ({
            x: c.x,
            z: c.z,
            color: c.gun < 0 ? "#ffdf9c" : "#82efa7",
          })),
        ...game.cars
          .filter(
            (c) =>
              c !== game.car &&
              level(c.y) &&
              Math.abs(c.x - p.x) < 60 &&
              Math.abs(c.z - p.z) < 60,
          )
          .map((c) => ({
            x: c.x,
            z: c.z,
            color: c.hull && c.fuel ? "#83dcff" : "#aaa",
            car: true,
          })),
        ...(deep ? pits : []).map((q) => ({
          x: (q.x0 + q.x1) / 2,
          z: (q.z0 + q.z1) / 2,
          color: "#5fd0c4",
        })),
        ...game.defenses.map((c) => ({ x: c.x, z: c.z, color: "#ffffff" })),
        ...(happening?.pins() ?? []),
        ...(home
          ? [
              ...home.folk
                .filter((f) => !f.safe && level(f.y))
                .map((f) => ({ x: f.x, z: f.z, color: "#ff9ae0" })),
              ...home.pieces
                .filter((f) => !f.found && level(f.y))
                .map((f) => ({ x: f.x, z: f.z, color: "#ffcf3f" })),
              { x: yard.x, z: yard.z, color: "#ffcf3f" },
              ...(game.pal && level(game.pal.dog.y)
                ? [{ x: game.pal.dog.x, z: game.pal.dog.z, color: "#c79bff" }]
                : []),
            ]
          : []),
        ...game.boats
          .filter((b) => b !== game.boat)
          .map((b) => ({ x: b.x, z: b.z, color: "#ffb14a" })),
      ],
      hunt ? undefined : [quay, shore],
      p.y < -3 && !river(p.x) ? deep?.rooms : undefined,
    );
    screen.render(scene, camera, low, budget.scale);
  }
  const heard: { e: Infected; d: number; dx: number; dz: number }[] = [];
  let growl = 0,
    tread = 0,
    beep = 0;
  const side = (dx: number, dz: number, d: number): [number, boolean] => [
    (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(0.5, d),
    dx * Math.sin(yaw) + dz * Math.cos(yaw) > d * 0.35,
  ];
  // Growls and steps come from whoever makes them.
  function voices() {
    if (!audio || !wits) return;
    if (heard.length && clock > growl) {
      growl =
        clock + 0.25 + Math.random() * (1.6 - Math.min(1.1, heard.length / 12));
      const { e, d, dx, dz } = heard[Math.floor(Math.random() * heard.length)];
      audio.from(
        "growl",
        e.kind,
        (1 - d / 26) * (e.calm ? 0.6 : 1),
        ...side(dx, dz, d),
      );
    }
    if (clock > tread) {
      tread = clock + 0.17;
      const close = heard
        .filter(({ e, d }) => !e.calm && d < (e.kind === 6 ? 24 : 12))
        .sort((a, b) => a.d - b.d)
        .slice(0, 4);
      if (close.length) {
        const { e, d, dx, dz } =
          close[Math.floor(Math.random() * close.length)];
        audio.from(
          "step",
          e.kind,
          1 - d / (e.kind === 6 ? 24 : 12),
          ...side(dx, dz, d),
        );
      }
    }
    if (clock > beep) {
      beep = clock + 0.32;
      for (const l of wits.lures) {
        if (l.kind !== "alarm" && l.kind !== "radio") continue;
        const dx = l.x - p.x,
          dz = l.z - p.z,
          d = Math.hypot(dx, dz);
        if (d < 70)
          audio.from(
            l.kind,
            Math.floor(clock * 3.1) * 3,
            1 - d / 70,
            ...side(dx, dz, d),
          );
      }
    }
  }
  function turning(e: object, to: number, dt: number) {
    const was = facing.get(e) ?? to,
      off = Math.atan2(Math.sin(to - was), Math.cos(to - was)),
      now = was + off * Math.min(1, dt * 7);
    facing.set(e, now);
    return now;
  }
  // The next objective, with an arrow and a distance.
  function guide() {
    if (!home || !aimless) return;
    const { text, at } = home.goal();
    aimless.hidden = paused || !text;
    if (!at || aimless.hidden) return;
    // Places underground are reached by the nearest way down.
    let to: { x: number; z: number } = at;
    if (at.y < -3 !== p.y < -3) {
      const from = at.y < -3 ? at : p;
      to = pits
        .map((q) => ({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 }))
        .reduce((a, b) =>
          Math.hypot(a.x - from.x, a.z - from.z) <
          Math.hypot(b.x - from.x, b.z - from.z)
            ? a
            : b,
        );
    }
    const dx = to.x - p.x,
      dz = to.z - p.z,
      line = text + " · " + Math.round(Math.hypot(dx, dz)) + " m",
      span = aimless.querySelector("span")!;
    if (span.textContent !== line) span.textContent = line;
    const ahead = -dx * Math.sin(yaw) - dz * Math.cos(yaw),
      right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    aimless.querySelector("i")!.style.transform =
      `rotate(${(Math.atan2(right, ahead) - Math.PI / 2).toFixed(2)}rad)`;
  }
  // The run is won. Play may go on from the same menu.
  function escape() {
    escaped = true;
    if (finale) {
      finale.hidden = false;
      finale.textContent =
        `You made it out on day ${daylight(p.elapsed).day}, with ${p.kills} cleared` +
        ` and ${home!.folk.filter((f) => f.safe).length} of ${home!.folk.length} survivors saved.`;
    }
    pause(true);
    start.textContent = "Keep surviving";
  }
  // What the lifting span is doing, for anyone near it.
  function bridge() {
    const { winch, fuse } = game.lift;
    if (hunt || Math.abs(p.x - panels[0].x) > 110) return "";
    if (fuse) return " · CHARGES " + Math.ceil(fuse);
    if (!winch) return "";
    return (
      " · " +
      (game.winding ? "Bridge lowering " : "Return to the winch ") +
      Math.ceil(winch) +
      " s"
    );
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
  function open() {
    if (signal.aborted) return;
    start.textContent = restored
      ? "Resume wave " + p.wave
      : hunt
        ? "Enter clearing"
        : "Enter district";
    get("#newRun").hidden = !restored;
    start.removeAttribute("disabled");
  }
  if (flesh)
    void flesh.loaded.then(() => {
      if (signal.aborted) return;
      draw();
      open();
    });
  else open();
  window.addEventListener(
    "resize",
    () => {
      resize();
      draw();
    },
    { signal },
  );
  // Pause with the run saved, and say why. The button then loads the page anew.
  let broken = false;
  function halt(text: string) {
    broken = true;
    trouble(host, text);
    pause(true);
    start.textContent = "Reload";
  }
  guard(canvas, signal, () =>
    halt("The graphics card dropped the game. Your run is saved."),
  );
  const beat = (now: number) => {
    if (paused) return;
    let dt = Math.min(0.12, (now - last) / 1000);
    const elapsed = dt;
    last = now;
    while (dt > 0) {
      const s = Math.min(dt, 1 / 50);
      update(s * growing.pace(s));
      keys.seen();
      dt -= s;
    }
    // Before drawing: a new size erases the picture.
    if (budget.sample(elapsed)) resize();
    draw(elapsed);
    if (clock - saved > 3) {
      saveRun();
      saved = clock;
    }
    if (!p.hp) pause(true);
    else if (!escaped && home?.state.stage === "away") escape();
  };
  renderer.setAnimationLoop(
    steady(beat, () => halt("Something went wrong. Your run is saved.")),
  );
  return () => {
    smoke.dispose();
    flesh?.dispose();
    held.dispose();
    beasts?.dispose();
    blood?.dispose();
    audio?.close();
    abort.abort();
    renderer.setAnimationLoop(null);
    scene.traverse((o) => {
      if (o instanceof T.Mesh) dispose(o);
    });
    air.dispose();
    screen.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
