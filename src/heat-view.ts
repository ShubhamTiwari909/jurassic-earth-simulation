// Crosstown Heat on screen: camera, controls, effects and panels.
import { cap, keyed, prefs } from "./prefs";
import { bench } from "./bench";
import { Held } from "./held";
import * as T from "three";
import { material, model as gunModel, spare } from "./arsenal";
import { baseView, lamps } from "./base-view";
import { capers, first } from "./capers";
import { touchControls } from "./controls";
import {
  armoury,
  bare,
  cases,
  cleared,
  extra,
  fence,
  inBase,
  places,
  wayTo,
  tills,
  type Spot,
} from "./crosstown";
import { debris } from "./debris";
import { display } from "./display";
import { duo } from "./duo";
import { gamepad, layouts } from "./gamepad";
import { factions, gangs } from "./gangs";
import { names, orders, vigour } from "./squad";
import * as hoods from "./hoods";
import { hoodView } from "./hood-view";
import {
  heat,
  order,
  slab,
  stock,
  type Person,
  type Point,
  type Save,
  type Screen,
} from "./heat";
import { cast, hero, motors } from "./heat-cast";
import { journal, type Zone } from "./journal";
import { nitroControl } from "./nitro";
import {
  extras,
  grenade,
  minigun,
  page,
  rocket,
  sticky,
  strikes,
  twins,
  weapons,
} from "./gear";
import { flames } from "./extras-view";
import { parts } from "./parts";
import { FrameBudget } from "./performance";
import { settings, watch } from "./quality";
import { runtime } from "./runtime";
import { signals } from "./signals";
import { guard, steady, trouble } from "./steady";
import { survivalAudio } from "./survival-audio";
import { airborne } from "./air";
import { courses } from "./course";
import { crafts, moorings } from "./craft";
import { trails } from "./craft-view";
import * as country from "./country";
import { countryView } from "./country-view";
import { album, sheets } from "./album";
import { clips } from "./clips";
import { ghostView } from "./ghost-view";
import { paper, type Story } from "./gossip";
import { gossipView } from "./gossip-view";
import { outfits } from "./chase-map";
import { isleView } from "./isle-view";
import { ways } from "./jail";
import { rock } from "./rock";
import { rockView } from "./rock-view";
import { stormView } from "./storm-view";
import { partAt } from "./storm";
import { isle, refuge, strip } from "./isle";
import { tyreSmoke } from "./tyre-smoke";
import { hunt } from "./chase-view";
import { bribes } from "./chase-map";
import { count, heists, stageOf, table } from "./heists";
import { plotView } from "./plot-view";
import { holdings } from "./estate";
import { music, tunes } from "./music";
import { drags, drifts } from "./meets";
import { clerk, desk, files, ranks as grades } from "./badge";
import { legendary } from "./legends-view";
import { framed, photoMode } from "./photo";
import { cast as known } from "./story";
import {
  legends,
  sights as famous,
  strangers,
  told,
  treasures,
} from "./strangers";
import { tuned } from "./mods";
import { gym } from "./skills";
import { club } from "./rooms";
import { roomsView } from "./rooms-view";
import { bays as ranks, sprints } from "./calls";
import { cityMap } from "./city-map";
import { streetView } from "./street-view";
import { trackView } from "./track-view";
import { plots, within } from "./plots";
import type { Block } from "./types";

const { sin, cos, min, max, hypot, abs } = Math;
const saveKey = "wb-heat";
const wrap = (a: number) => Math.atan2(sin(a), cos(a));
const credits = (n: number) => n.toLocaleString("en-US");

// A name that floats over a door.
function label(text: string, color: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 96;
  const g = c.getContext("2d")!;
  g.font = "700 46px Arial";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineWidth = 10;
  g.strokeStyle = "#0a1216d0";
  g.strokeText(text, 256, 48);
  g.fillStyle = color;
  g.fillText(text, 256, 48);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(
    new T.SpriteMaterial({ map, depthWrite: false, fog: false }),
  );
  s.scale.set(5.4, 1.02, 1);
  return s;
}
// Rings on the ground and the column of light over the current goal.
// Everything that offers something, wherever it stands.
const spots = [
  ...Object.values(places),
  refuge,
  { ...armoury, name: "Armoury", color: "#c9d27a" },
  { ...gym, name: "Beach gym", color: "#ff9a6b" },
];
// The radar shows the sea, the base and whose streets are whose.
const water = { fill: "#1d5563", line: "#1d5563" },
  zones: Zone[] = [
    { x0: -3000, x1: hoods.quay, z0: -4000, z1: 0, ...water },
    { x0: -3000, x1: hoods.sand - 47, z0: 0, z1: 300, ...water },
    { x0: -3000, x1: hoods.quay, z0: 300, z1: 4000, ...water },
    { ...fence, fill: "#4d4030", line: "#d98a4a" },
    {
      x0: isle.x - isle.w / 2 + 14,
      x1: isle.x + isle.w / 2 - 14,
      z0: isle.z - isle.d / 2 + 14,
      z1: isle.z + isle.d / 2 - 14,
      fill: "#5b7a45",
      line: "#e6d3a2",
    },
    {
      x0: rock.x - rock.w / 2 + 6,
      x1: rock.x + rock.w / 2 - 6,
      z0: rock.z - rock.d / 2 + 6,
      z1: rock.z + rock.d / 2 - 6,
      fill: "#77746b",
      line: "#c9c4b4",
    },
    {
      x0: strip.x - strip.w / 2,
      x1: strip.x + strip.w / 2,
      z0: strip.z - strip.d / 2,
      z1: strip.z + strip.d / 2,
      fill: "#3a3f42",
      line: "#e8ebe6",
    },
  ],
  // Every district in the colour of its owner.
  realms = (owner: number[]): Zone[] =>
    hoods.districts.map((d, i) => ({
      ...d,
      x0: Math.max(d.x0, i === 2 ? hoods.dock : hoods.sand - 47),
      fill: factions[owner[i]].color + "30",
      line: factions[owner[i]].color + "a0",
    }));
// The jackets on a description. The first one is the plain green of a traveller.
const tones = outfits.map(({ look }) =>
  look.jacket < 0 ? 0x4c6b3c : look.jacket,
);
const flatland = { x: 0, z: 0 },
  soilAt = (q: Spot) => (q.x > country.edge ? country.hill(q.x, q.z) : 0);
function markers(scene: T.Scene) {
  const flat = new T.RingGeometry(0.82, 1, 44).rotateX(-Math.PI / 2),
    rings = Array.from({ length: 12 }, () => {
      const m = new T.Mesh(
        flat,
        new T.MeshBasicMaterial({
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
          toneMapped: false,
          // Floors of rooms lie in front of the paving, and rings on both.
          polygonOffset: true,
          polygonOffsetFactor: -8,
          polygonOffsetUnits: -8,
        }),
      );
      m.visible = false;
      scene.add(m);
      return m;
    });
  const column = new T.Mesh(
    new T.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0),
    new T.ShaderMaterial({
      uniforms: {
        tint: { value: new T.Color(0xffc845) },
        t: { value: 0 },
        power: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying float up;void main(){up=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float up;uniform vec3 tint;uniform float t,power;
void main(){float a=.2*power*pow(1.-up,1.7)*(.82+.18*sin(up*40.-t*5.));gl_FragColor=vec4(tint*a,1.);
#include <colorspace_fragment>
}`,
    }),
  );
  column.visible = false;
  scene.add(column);
  // The armoury has a sign on its wall.
  const signs = [
    ...Object.values(places).map((q) => ({
      x: q.x as number,
      z: q.z as number,
      s: label(q.name, q.color),
    })),
    ...tills.map((q) => ({ x: q.x, z: q.z, s: label(q.name, "#f4e9c8") })),
  ];
  for (const { x, z, s } of signs) {
    s.position.set(x, 3.7, z);
    scene.add(s);
  }
  // A flag at the ring of every district shows who owns it.
  const pole = new T.CylinderGeometry(0.05, 0.07, 6.4, 10).translate(0, 3.2, 0),
    cloth = new T.PlaneGeometry(1.9, 1.15, 12, 1).translate(0.97, 5.7, 0),
    metal = new T.MeshStandardMaterial({
      color: 0xb9c0c2,
      roughness: 0.4,
      metalness: 0.7,
    }),
    flags = hoods.contacts.map((q) => {
      const tint = new T.MeshStandardMaterial({
          side: T.DoubleSide,
          roughness: 0.9,
        }),
        sheet = new T.Mesh(cloth.clone(), tint),
        group = new T.Group();
      group.add(new T.Mesh(pole, metal), sheet);
      group.position.set(q.x + 2.1, 0, q.z);
      group.traverse((m) => (m.castShadow = true));
      scene.add(group);
      return {
        q,
        group,
        sheet,
        tint,
        owner: -1,
        sign: undefined as T.Sprite | undefined,
      };
    });
  function hoist(owner: number[], p: Spot, t: number) {
    flags.forEach((f, i) => {
      const d = hypot(f.q.x - p.x, f.q.z - p.z);
      f.group.visible = d < 260;
      if (f.owner !== owner[i]) {
        f.owner = owner[i];
        const { name, color } = factions[owner[i]];
        f.tint.color.set(color);
        if (f.sign) {
          f.sign.material.map?.dispose();
          f.sign.material.dispose();
          scene.remove(f.sign);
        }
        f.sign = label(name, color);
        f.sign.position.set(f.q.x, 3.3, f.q.z);
        scene.add(f.sign);
      }
      f.sign!.visible = d < 70 && d > 5;
      if (d > 90) return;
      const at = f.sheet.geometry.attributes.position;
      for (let k = 0; k < at.count; k++) {
        const x = at.getX(k);
        at.setZ(k, sin(x * 3.4 - t * 5 + i) * 0.13 * x);
      }
      at.needsUpdate = true;
    });
  }
  return {
    hoist,
    draw(
      list: (Spot & { r: number; color: string })[],
      goal: (Spot & { r: number }) | undefined,
      p: Spot,
      t: number,
    ) {
      rings.forEach((m, i) => {
        const q = list[i];
        m.visible = !!q;
        if (!q) return;
        const l = q.x > country.edge ? country.lean(q.x, q.z, q.r) : flatland;
        m.position.set(q.x, soilAt(q) + 0.06, q.z);
        m.rotation.set(Math.atan(l.z), 0, -Math.atan(l.x));
        m.scale.setScalar(q.r * (1 + 0.04 * sin(t * 3 + i)));
        m.material.color.set(q.color);
      });
      column.visible = !!goal;
      if (goal) {
        const d = hypot(goal.x - p.x, goal.z - p.z);
        column.position.set(goal.x, soilAt(goal), goal.z);
        // Taller and wider from afar, so that it shows over the roofs.
        column.scale.set(
          min(goal.r, 2.4) * (0.6 + d / 200),
          14 + d * 0.32,
          min(goal.r, 2.4) * (0.6 + d / 200),
        );
        column.material.uniforms.t.value = t;
        // Close by, the ring on the ground is enough.
        column.material.uniforms.power.value = min(1, max(0.12, (d - 4) / 40));
      }
      // A sign right overhead would only fill the view.
      for (const { x, z, s } of signs) {
        const d = hypot(x - p.x, z - p.z);
        s.visible = d < 70 && d > 5;
      }
    },
  };
}
export function mountHeat(host: HTMLElement) {
  const get = <E extends HTMLElement = HTMLElement>(s: string) =>
    host.querySelector<E>(s)!;
  let graphics = settings(),
    low = graphics.low;
  const touch =
      matchMedia("(any-pointer: coarse)").matches ||
      navigator.maxTouchPoints > 0,
    reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new T.WebGLRenderer({
    antialias: !low,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = low ? 1 : 0.94;
  const canvas = renderer.domElement,
    screen = display(renderer, () => graphics),
    budget = new FrameBudget(
      graphics.effects ? 60 : 30,
      new URLSearchParams(location.search).has("fixedQuality"),
    ),
    camera = new T.PerspectiveCamera(66, 1, 0.12, 2500);
  host.append(canvas);
  const log = journal(host);
  let saved: Partial<Save> | undefined;
  try {
    saved = JSON.parse(localStorage.getItem(saveKey) ?? "null") ?? undefined;
  } catch {}
  const trial =
    new URLSearchParams(location.search).get("test") === "speed"
      ? bench(host, renderer.getContext(), graphics.tier)
      : undefined;
  if (trial) saved = undefined;
  let game = heat(Math.random, saved, low);
  // Best runs stay, even for somebody who starts from the beginning.
  const haunt = () => {
    try {
      game.shade.load(JSON.parse(localStorage.getItem("wb-ghosts") ?? "null"));
    } catch {}
    try {
      game.road.load(JSON.parse(localStorage.getItem("wb-tracks") ?? "null"));
    } catch {}
    game.road.send = (code) => void forward(code);
  };
  // A link to a track. The part after the # never leaves the browser.
  async function forward(code: string) {
    const url =
      location.origin + location.pathname + "?world=heat#track=" + code;
    try {
      if (touch && navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        game.tell("The link is copied. Paste it wherever you like.", 5);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        prompt("Copy this link to the track:", url);
    }
  }
  haunt();
  const env = runtime("city", true, {
      cleared,
      bare,
      away: country.cleared,
      blocks: extra,
      lamps: [...lamps, ...hoods.lamps, ...country.lamps],
      pit: hoods.pit + "||" + country.pit,
    }),
    { scene } = env;
  const fort = baseView(scene),
    quarters = hoodView(scene, low),
    lights = signals(
      scene,
      (x, z) => x < hoods.coast || inBase(x, z, 1) || country.cleared(x, z),
    ),
    plain = material(false),
    folk = cast(scene, plain),
    tales = legendary(scene),
    me = hero(scene, plain),
    garage = motors(scene),
    litter = debris(scene),
    smoke = tyreSmoke(scene),
    pursuit = hunt(scene),
    island = isleView(scene, low),
    gaol = rockView(scene, low),
    gale = stormView(scene, low),
    outside = countryView(scene, low),
    photos = album(),
    posters = gossipView(scene, low, photos),
    rival = ghostView(scene),
    built = trackView(scene),
    halls = plotView(scene),
    rooms = roomsView(scene),
    streets = streetView(scene, low),
    rainfall = scene.getObjectByName("rain"),
    wakes = trails(scene),
    fire = flames(scene, low ? 90 : 200),
    marks = markers(scene);
  // Tracers, blasts and the flash of a shot.
  const beam = new T.InstancedMesh(
      new T.BoxGeometry(0.014, 0.014, 1),
      new T.MeshBasicMaterial({
        color: 0xffe2a0,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
      40,
    ),
    tracers: { from: T.Vector3; to: T.Vector3; age: number }[] = [];
  beam.frustumCulled = false;
  beam.count = 0;
  scene.add(beam);
  const balls = Array.from({ length: 8 }, () => {
    const mesh = new T.Mesh(
      new T.IcosahedronGeometry(1, 3),
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    );
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, age: 9, size: 1 };
  });
  let nextBall = 0;
  const flash = new T.PointLight(0xffb658, 0, 26, 1.6);
  scene.add(flash);
  // The red point of the laser sight.
  const point = new T.Mesh(
    new T.SphereGeometry(1, 10, 8),
    new T.MeshBasicMaterial({ color: 0xff2a1c, toneMapped: false }),
  );
  point.visible = false;
  scene.add(point);
  const packs = Array.from({ length: 6 }, () => {
    const m = gunModel(spare.bomb, plain);
    m.visible = false;
    scene.add(m);
    return m;
  });
  const shells = Array.from({ length: 8 }, () => {
    const g = new T.Group(),
      { box, finish } = parts(g);
    box(0, 0, 0, 0.1, 0.1, 0.34, 0x3c4433);
    box(0, 0, 0.2, 0.05, 0.05, 0.12, 0xffb13d);
    finish();
    g.visible = false;
    scene.add(g);
    return g;
  });
  // Cash, rounds, sticks and hidden cases on the ground.
  const loot = Array.from({ length: 14 }, () => {
    const m = new T.Mesh(
      new T.BoxGeometry(0.42, 0.26, 0.16),
      new T.MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.5 }),
    );
    m.castShadow = true;
    m.visible = false;
    scene.add(m);
    return m;
  });

  const abort = new AbortController(),
    { signal } = abort;
  const menu = get("main"),
    go = get<HTMLButtonElement>("#go"),
    fresh = get("#newRun"),
    abandon = get("#abandon"),
    pass = get("#skip"),
    record = get("#record"),
    status = get("#vitals"),
    message = get("output"),
    meters = get("#meters"),
    crew = get("#crew"),
    stars = get("#stars"),
    headline = get("#headline"),
    shop = get("#shop"),
    scope = get("#scope"),
    lockBox = get("#lock"),
    dive = get("#roll"),
    trigger = get("#trigger"),
    serve = get("#serve"),
    goalLine = get("#goal"),
    quarter = get("#hood"),
    stageBox = get("#scene"),
    veil = get("#blackout"),
    pad = get("#walk"),
    shoot = get("#shoot"),
    jump = get("#jump"),
    duck = get("#duck"),
    sights = get("#sights"),
    action = get("#ride"),
    toggle = get("#survivalSound");
  const keys = new Held(),
    nitro = nitroControl(host, signal, touch, keys),
    firing = () => keys.has("Fire") || keys.has("KeyF");
  // The club plays its own music, which the walls dampen.
  let band: ReturnType<typeof music> | undefined;
  // The car radio. One past the last station is silence.
  const dial = get("#dial"),
    wire = get("#wire");
  // The browser reads the news out loud where it has a voice of its own.
  // Voices from the network are left alone.
  let onAir: Story | undefined;
  const hush = () => {
    onAir = undefined;
    window.speechSynthesis?.cancel();
  };
  function speak() {
    const { air } = game.talk;
    if (air === onAir) return;
    if (!air) return hush();
    onAir = air;
    audio?.play("call", 0);
    const voice = window.speechSynthesis
      ?.getVoices()
      .find((v) => v.localService && v.lang.startsWith("en"));
    if (!voice) return;
    const words = new SpeechSynthesisUtterance(air.line);
    words.voice = voice;
    words.lang = voice.lang;
    words.rate = 1.08;
    words.volume = 0.8;
    window.speechSynthesis.speak(words);
  }
  let station = 0;
  try {
    const n = Number(localStorage.getItem("wb-radio"));
    if (Number.isInteger(n) && n >= 0 && n <= tunes.length) station = n;
  } catch {}
  const listening = () =>
    !!game.car && /car|jeep/.test(game.car.kind) && !game.car.dead;
  function tune() {
    if (!listening()) return;
    if (!sound)
      return game.say("Switch on Sound in the menu to hear the radio.", 4);
    station = (station + 1) % (tunes.length + 1);
    try {
      localStorage.setItem("wb-radio", String(station));
    } catch {}
  }
  let audio: ReturnType<typeof survivalAudio> | undefined,
    sound = true,
    paused = true,
    began = false,
    ready = false,
    broken = false,
    dirty = true,
    last = performance.now(),
    yaw = 0,
    pitch = -0.08,
    aiming = false,
    // The second step of the scope.
    closer = false,
    crouched = false,
    lifting = false,
    sinking = false,
    recoil = 0,
    rest = 0,
    clock = 40,
    back = 3,
    side = 0.55,
    // Seconds since the player last moved the view.
    still = 9,
    shake = 0,
    hurt = 0,
    peak = 0,
    wail = 0,
    fainted = false,
    glow = 0,
    turned = 0;
  const was = { x: game.player.x, z: game.player.z };
  const way = { x: 0, z: 0 };
  const friend: Person = {
    id: 0,
    role: "civil",
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    hp: 1,
    speed: 0,
    phase: 0,
    state: "post",
    age: 0,
    cool: 0,
    aim: 0,
    leg: 0,
    notice: 0,
  };

  function look(x: number, y: number) {
    if (photo.active) {
      photo.look(x * 0.003, y * 0.003);
      return;
    }
    if (paused || chart.open || sheet.open) return;
    const { look, flip } = prefs(),
      rate = (0.0029 * look * camera.fov) / 66;
    yaw -= x * rate;
    pitch = T.MathUtils.clamp(pitch - y * rate * (flip ? -1 : 1), -1.25, 1.1);
    still = 0;
  }
  // What a photo can prove. Legends move a little, so they count as larger.
  const worthy = [
      ...famous.map((q, id) => ({ ...q, id, range: 190 })),
      ...legends.map((q, i) => ({ ...q, id: 100 + i, range: 190 })),
    ],
    roles = [...known, ...strangers.map((s) => s.name), clerk];
  // Two screens of the phone hold the game: the map and the camera.
  const chart = cityMap(host, signal, () => screenOff()),
    photo = photoMode(
      host,
      () => {
        // One sharper frame for the saved picture, then back to normal.
        const ratio = renderer.getPixelRatio();
        renderer.setPixelRatio(max(ratio, min(2, devicePixelRatio)));
        renderer.setSize(innerWidth, innerHeight);
        draw(0);
        const copy = document.createElement("canvas");
        copy.width = canvas.width;
        copy.height = canvas.height;
        copy.getContext("2d")!.drawImage(canvas, 0, 0);
        // Sights and legends in the picture.
        const news = game.odd.snapped(
          framed(camera, worthy, () => -99),
          camera.position,
        );
        photo.status.textContent = news || "Photo saved · It hangs at home";
        proof = news;
        renderer.setPixelRatio(ratio);
        renderer.setSize(innerWidth, innerHeight);
        return copy;
      },
      () => screenOff(),
      (picture) => {
        photos.add(picture, caption());
        game.week.add("photo");
      },
      () => rewind(),
    ),
    replay = clips(host, canvas, {
      close: () => rewind(false),
      again() {
        game.reel.again();
        reeled = 0;
      },
      saved: () => log.unlock(84),
    }),
    sheet = sheets(host, signal, photos, () => screenOff()),
    held = () => photo.active || chart.open || sheet.open;
  // The last seconds again. The city waits, and goes on where it stopped.
  let reeled = 0;
  function rewind(on = true) {
    if (on === replay.open) return;
    if (on && !game.reel.start()) {
      photo.status.textContent = "Play for a moment first.";
      return;
    }
    reeled = 0;
    photo.hide(on);
    if (on) replay.show();
    else {
      replay.hide();
      game.reel.stop();
    }
    canvas.style.filter = "";
  }
  // What a picture shows, or at least where it was taken.
  let proof = "";
  function caption() {
    if (proof) return proof.split(/[:·.]/)[0].trim();
    const { x, z } = game.player,
      hood = hoods.districts.find(
        (d) => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1,
      );
    return x > country.edge
      ? hypot(x - country.lake.x, z - country.lake.z) < 210
        ? "Lake Ember"
        : z < -350
          ? "The forest"
          : hypot(x - country.spots.summit.x, z - country.spots.summit.z) < 60
            ? "The Summit"
            : "Near Ember"
      : inBase(x, z)
        ? "Behind the fence"
        : x < hoods.sand
          ? "By the sea"
          : (hood?.name ?? "Downtown");
  }
  function screenOn(name: Screen) {
    hush();
    keys.clear();
    stick.reset();
    aiming = lifting = sinking = false;
    host.classList.add("held");
    if (name === "paper" || name === "wall") sheet.show(game, name);
    else if (name !== "camera") chart.show(game, name === "treasure");
    else photo.open(canvas, camera);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    audio?.pause(true);
    band?.level(0);
  }
  function screenOff(resume = true) {
    if (!held()) return;
    rewind(false);
    chart.hide();
    sheet.hide();
    photo.close();
    host.classList.remove("held");
    camera.fov = 66;
    camera.updateProjectionMatrix();
    keys.clear();
    stick.reset();
    last = performance.now();
    if (!resume) return;
    audio?.pause(!sound);
    if (!touch) canvas.requestPointerLock?.()?.catch(() => {});
  }
  // The row that a controller points at.
  let cursor = 0,
    browsing = false;
  const offers = () => wares.filter((b) => !b.hidden),
    browse = (by: number) => {
      const n = offers().length;
      if (n) cursor = (cursor + by + n) % n;
    };
  const stick = touchControls(pad, canvas, signal, look);
  let handheld = touch;
  const pads = gamepad(
    host,
    signal,
    {
      ...layouts.fight,
      help: "Left stick to move, right stick to aim · RT fire, or throttle · LT sights, or brake · LB fire from a car · A jump, climb or handbrake · B crouch or sink · X use, or reload · Y next weapon · RB nitro · D-pad up for the crew, down to roll, left to set off bombs, or for the car radio · In a panel, D-pad and X choose · Back for the phone · Start for menu",
      pedals: () => !!game.car && !airborne(game.car),
      buttons: {
        0: "Space",
        1: "KeyC",
        2: (down: boolean) => {
          if (!shop.hidden && browsing) {
            if (down) offers()[cursor]?.click();
            return;
          }
          return action.hidden ? "KeyR" : "KeyE";
        },
        8: "KeyT",
        3: "KeyQ",
        4: () => (game.car ? "KeyF" : "KeyQ"),
        5: "KeyN",
        6: (down: boolean) => {
          handheld = true;
          aiming = down && !game.car;
        },
        7: () => (game.car && !airborne(game.car) ? undefined : "KeyF"),
        10: "ShiftLeft",
        11: "KeyR",
        // Up and down go through the rows of an open panel.
        12: (down: boolean) => {
          if (shop.hidden) return "KeyX";
          if (down) browse(browsing ? -1 : 0);
          browsing = true;
        },
        13: (down: boolean) => {
          if (shop.hidden) return "KeyV";
          if (down) browse(browsing ? 1 : 0);
          browsing = true;
        },
        14: () => (listening() && !game.roads ? "KeyB" : "KeyG"),
        15: () => void (closer = !closer),
      },
    },
    stick.movement,
    look,
    () => pair.pad,
  );
  // Whether the screen shows two pictures, one above the other.
  let split = false;
  const pair = duo({
    host,
    game: () => game,
    blocks: () => env.blocks,
    clear,
    floor: (x, z) => (x > country.edge ? country.hill(x, z) : -9),
    first: () => pads.id,
    pause: () => paused || pause(true),
    changed() {
      if (pair.on) log.unlock(85);
      invite();
    },
  });
  // Somebody sent a track, or wants to build one.
  const drive = get<HTMLButtonElement>("#invited"),
    sent = location.hash.match(/^#track=([\w-]*)$/)?.[1];
  let wanted = location.hash === "#tracks";
  if (sent !== undefined) {
    const q = game.road.invite(sent);
    drive.hidden = false;
    drive.disabled = !q;
    drive.textContent = q
      ? "Drive the track from the link · " +
        q.gates +
        " gates · " +
        (q.metres / 1000).toFixed(1) +
        " km" +
        (q.time ? " · to beat: " + q.time.toFixed(1) + " s" : "")
      : "The track in this link is damaged";
    drive.addEventListener(
      "click",
      () => {
        if (!ready) return;
        pause(false);
        while (game.film.now) game.film.next(true);
        game.road.go();
      },
      { signal },
    );
  }
  const both = get("#together");
  function invite() {
    both.textContent = pair.on
      ? "Player 2: leave the game"
      : pair.ready
        ? "Player 2: join with a controller"
        : "Player 2: connect a controller first";
    (both as HTMLButtonElement).disabled = !pair.on && !pair.ready;
  }
  both.onclick = () => {
    if (pair.on) pair.stop();
    else pair.start();
    dirty = true;
  };
  for (const e of ["gamepadconnected", "gamepaddisconnected"])
    window.addEventListener(e, invite, { signal });
  invite();
  // One picture or two. Scenes, photos and replays fill the screen.
  function divide() {
    const two =
      pair.on && !!game.friend.body && !game.film.now && !photo.active;
    if (two === split) return;
    split = two;
    host.classList.toggle("duo", split);
    resize();
  }
  watch(signal, (next) => {
    graphics = next;
    low = next.low;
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
    camera.aspect = innerWidth / (split ? innerHeight / 2 : innerHeight);
    camera.updateProjectionMatrix();
    dirty = true;
  }
  function store() {
    // A replay shows the past. Only the present is worth saving.
    // The speed test plays a game of its own.
    if (replay.open || trial) return;
    try {
      localStorage.setItem(saveKey, JSON.stringify(game.save()));
      if (game.road.changed)
        localStorage.setItem("wb-tracks", JSON.stringify(game.road.save()));
      if (game.shade.changed)
        localStorage.setItem("wb-ghosts", JSON.stringify(game.shade.save()));
    } catch {}
  }
  window.addEventListener("pagehide", () => began && store(), { signal });
  function mark() {
    go.disabled = !ready;
    go.textContent = broken
      ? "Reload"
      : !ready
        ? "Preparing city…"
        : began
          ? "Resume"
          : saved
            ? "Continue"
            : "Enter Crosstown";
    abandon.hidden = !game.job;
    pass.hidden = !game.stuck;
    fresh.hidden = !saved && !began;
    record.textContent =
      "Jobs " +
      game.progress +
      " / " +
      capers.length +
      " · Heists " +
      Math.floor(game.heists / 3) +
      " / " +
      heists.length +
      " · Hidden cases " +
      game.found.size +
      " / " +
      cases.length +
      " · " +
      credits(game.player.cash) +
      " credits";
  }
  // Green once it is the player’s.
  const tint = (id: string) =>
    game.estate.owned.has(id as never) ? "#7fe08a" : "#ffffff";
  const touchKeys = [pad, shoot, jump, duck, sights, get("#reload")];
  function pause(value: boolean) {
    if (!value && (!ready || broken)) return;
    screenOff(false);
    if (!value && sound && !audio && window.AudioContext) {
      try {
        audio = survivalAudio();
        band = music();
      } catch {
        toggle.textContent = "Audio unavailable";
      }
    }
    audio?.pause(value || !sound);
    if (value) hush();
    if (value || !sound) band?.level(0);
    paused = value;
    if (!paused) {
      began = true;
      if (wanted && !game.film.now) {
        wanted = false;
        game.phone.toggle(true, "tracks");
      }
    } else if (began) store();
    keys.clear();
    nitro.show();
    aiming = lifting = sinking = false;
    stick.reset();
    menu.hidden = !paused;
    get("aside").hidden =
      meters.hidden =
      stars.hidden =
      message.hidden =
      get("#aim").hidden =
        paused;
    for (const e of touchKeys) e.hidden = paused || !touch;
    if (paused) {
      for (const e of [
        action,
        shop,
        headline,
        goalLine,
        quarter,
        stageBox,
        scope,
        dive,
        trigger,
      ])
        e.hidden = true;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    } else if (!touch) canvas.requestPointerLock?.()?.catch(() => {});
    log.draw("city", game.player, yaw, false, () => []);
    mark();
    last = performance.now();
    dirty = true;
  }
  go.addEventListener(
    "click",
    () => (broken ? location.reload() : pause(false)),
    { signal },
  );
  get("#menu").addEventListener("click", () => pause(true), { signal });
  // One tap for the next line, the button for all of them.
  stageBox.addEventListener("click", () => game.film.next(), { signal });
  if (!touch) stageBox.querySelector("button")!.textContent = "Enter · Skip";
  stageBox.querySelector("button")!.addEventListener(
    "click",
    (e) => {
      e.stopPropagation();
      game.film.next(true);
    },
    { signal },
  );
  pass.addEventListener(
    "click",
    () => {
      game.skip();
      mark();
    },
    { signal },
  );
  abandon.addEventListener(
    "click",
    () => {
      game.abandon();
      pause(false);
    },
    { signal },
  );
  fresh.addEventListener(
    "click",
    () => {
      if (!confirm("Discard your money, guns and jobs and start again?"))
        return;
      try {
        localStorage.removeItem(saveKey);
      } catch {}
      saved = undefined;
      began = false;
      game = heat(Math.random, undefined, low);
      haunt();
      Object.assign(was, { x: game.player.x, z: game.player.z });
      yaw = 0;
      pitch = -0.08;
      ready = false;
      mark();
      dirty = true;
    },
    { signal },
  );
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
  const use = () => game.action()?.run(),
    ring = () =>
      game.jail.on
        ? game.tell("They kept your phone. " + serving(), 4)
        : game.phone.toggle(),
    serving = () =>
      (touch ? "Serve the rest" : cap("H") + " serves the rest") +
      " at once, for the price of a night in hospital.";
  get("#phone").addEventListener("click", ring, { signal });
  if (!touch) get("#phone").textContent = keyed("T · Phone");
  action.addEventListener("click", use, { signal });
  dial.addEventListener("click", tune, { signal });
  crew.addEventListener("click", () => game.squad.command(), { signal });
  get("#cycle").addEventListener("click", () => game.cycle(), { signal });
  get("#reload").addEventListener("click", () => game.reload(), { signal });
  sights.addEventListener("click", () => (aiming = !aiming), { signal });
  dive.addEventListener("click", () => tap("KeyV"), { signal });
  trigger.addEventListener("click", () => tap("KeyG"), { signal });
  serve.addEventListener("click", () => game.jail.serve(), { signal });
  // A short press of a key that has no finger on it.
  function tap(key: string) {
    keys.add(key);
    keys.delete(key);
  }
  window.addEventListener(
    "wheel",
    (e) => {
      if (paused || !e.deltaY) return;
      if (!scope.hidden) closer = e.deltaY < 0;
      else if (!game.car && performance.now() - turned > 160) {
        turned = performance.now();
        game.cycle(Math.sign(e.deltaY));
      }
    },
    { signal, passive: true },
  );
  // Up and down are held in the air. On foot, crouching switches.
  for (const [button, down] of [
    [jump, () => (lifting = true)],
    [
      duck,
      () => {
        if (game.car) sinking = true;
        else crouched = !crouched;
      },
    ],
    [shoot, () => keys.add("Fire")],
  ] as const)
    button.addEventListener(
      "pointerdown",
      (e) => {
        if (paused) return;
        down();
        button.setPointerCapture(e.pointerId);
      },
      { signal },
    );
  for (const type of ["pointerup", "pointercancel"]) {
    jump.addEventListener(type, () => (lifting = false), { signal });
    duck.addEventListener(type, () => (sinking = false), { signal });
    shoot.addEventListener(type, () => keys.delete("Fire"), { signal });
  }
  // One page of the counter at a time, and a button for the next.
  let shelf = 0;
  const pages = Math.ceil(stock.length / page),
    wares = Array.from({ length: page + 1 }, (_, i) => {
      const b = document.createElement("button"),
        name = document.createElement("b"),
        cost = document.createElement("span");
      b.append(name, cost);
      b.addEventListener(
        "click",
        () =>
          game.planning()
            ? game.choose(i)
            : i === page
              ? turnPage()
              : game.buy(shelf * page + i),
        { signal },
      );
      shop.append(b);
      return b;
    });
  function turnPage() {
    shelf = (shelf + 1) % pages;
  }
  // The plan of a heist uses the same buttons as the counter of the shop.
  function board(rows: NonNullable<ReturnType<typeof game.planning>>) {
    wares.forEach((b, i) => {
      const q = rows[i],
        [name, note] = [...b.children] as HTMLElement[];
      b.hidden = !q;
      if (!q) return;
      set(name, (touch ? "" : i + 1 + " · ") + q.name);
      // A decision says what it means.
      set(
        note,
        shop.classList.contains("ask")
          ? q.line + (q.note ? " " + q.note + " credits." : "")
          : q.note,
      );
      b.title = q.line;
      b.classList.toggle("picked", q.on);
      b.classList.remove("dear");
    });
  }
  function counter() {
    wares.forEach((b, i) => {
      const s = i === page ? undefined : stock[shelf * page + i],
        [name, cost] = [...b.children] as HTMLElement[],
        key = touch ? "" : i + 1 + " · ",
        had = s?.extra !== undefined && game.kit.has(s.extra);
      b.hidden = !s && i !== page;
      set(name, key + (s ? s.name : "More"));
      set(
        cost,
        s ? (had ? "Yours" : credits(s.price)) : `${shelf + 1} / ${pages}`,
      );
      b.title = s?.extra === undefined ? "" : extras[s.extra].line;
      b.classList.remove("picked");
      b.classList.toggle("dear", !!s && (had || s.price > game.player.cash));
    });
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (paused) {
        if (e.code === "Enter" && e.target === document.body) go.click();
        return;
      }
      if (held()) {
        if (/^(Escape|KeyT|KeyM)$/.test(e.code)) {
          e.preventDefault();
          if (replay.open) rewind(false);
          else screenOff();
        } else if (photo.active) keys.add(e.code);
        return;
      }
      if (e.code === "Escape" || e.code === "KeyM") return pause(true);
      if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
      keys.add(e.code);
      if (e.repeat) return;
      if (game.film.now) {
        // The mouse is captured, so a key skips the rest as well.
        if (e.code === "Enter") game.film.next(true);
        else if (/^(KeyE|Space)$/.test(e.code)) game.film.next();
        return keys.clear();
      }
      if (e.code === "KeyE") use();
      if (e.code === "KeyT") ring();
      if (e.code === "KeyB") tune();
      if (e.code === "KeyH") game.jail.serve();
      if (e.code === "KeyQ") game.cycle();
      if (e.code === "KeyR") game.reload();
      if (e.code === "KeyX") game.squad.command();
      if (e.code === "KeyC" && !game.car) crouched = !crouched;
      if (/^Digit[1-8]$/.test(e.code)) {
        const n = Number(e.code[5]) - 1;
        if (game.planning()) game.choose(n);
        else if (!game.shopping()) game.pick(n);
        else if (n === page) turnPage();
        else game.buy(shelf * page + n);
      }
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  window.addEventListener("blur", () => paused || pause(true), { signal });
  document.addEventListener(
    "pointerlockchange",
    () => {
      if (!document.pointerLockElement && !paused && !held()) pause(true);
    },
    { signal },
  );
  document.addEventListener(
    "mousemove",
    (e) => {
      if (
        document.pointerLockElement === canvas ||
        e.buttons === 2 ||
        (photo.active && e.buttons && e.target === canvas)
      )
        look(e.movementX, e.movementY);
    },
    { signal },
  );
  canvas.addEventListener(
    "mousedown",
    (e) => {
      if (paused || held()) return;
      if (game.film.now) return game.film.next();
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
  canvas.oncontextmenu = shoot.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener("resize", resize, { signal });

  const axis = (a: string, b: string) =>
      Number(keys.has(a)) - Number(keys.has(b)),
    unit = (n: number) => max(-1, min(1, n));
  const dir = new T.Vector3(),
    spot = new T.Vector3(),
    o = new T.Object3D();
  // Fingers and thumbs get a little help with a raised gun.
  function assist(dt: number) {
    if (!handheld || game.car || !(aiming || firing())) return;
    let best = 0.13,
      to: { yaw: number; pitch: number } | undefined;
    for (const q of game.people) {
      if (q.role === "civil" || q.state === "down") continue;
      // Not at a gang that means no harm.
      if (q.gang !== undefined && !q.mad) continue;
      const dx = q.x - camera.position.x,
        dy = q.y + 1.25 - camera.position.y,
        dz = q.z - camera.position.z,
        d = hypot(dx, dz);
      if (d > 48 || d < 2) continue;
      const a = wrap(Math.atan2(-dx, -dz) - yaw),
        b = Math.atan2(dy, d) - pitch,
        off = hypot(a, b);
      if (off < best) {
        best = off;
        to = { yaw: a, pitch: b };
      }
    }
    if (!to) return;
    yaw += to.yaw * min(1, dt * 7);
    pitch += to.pitch * min(1, dt * 7);
  }
  function update(dt: number) {
    const { car } = game,
      flies = airborne(car),
      held = keys.has("Space") || lifting;
    yaw += axis("ArrowLeft", "ArrowRight") * dt * (car ? 0 : 1.9);
    if (!car) look(0, axis("ArrowDown", "ArrowUp") * dt * 380);
    // The view comes round behind a moving car by itself.
    still += dt;
    if (
      car &&
      !flies &&
      still > 1.1 &&
      abs(car.v.speed) > 2 &&
      !keys.has("Fire")
    ) {
      yaw += wrap(car.yaw - yaw) * min(1, dt * 3.2);
      pitch += (-0.13 - pitch) * min(1, dt * 2);
    }
    // In a plane the way leads where one looks, so its rudder turns the view.
    if (car?.kind === "plane")
      yaw -= unit(axis("KeyD", "KeyA") + stick.movement.right) * dt * 0.8;
    const settle = recoil * min(1, dt * 7);
    recoil -= settle;
    pitch -= settle * 0.75;
    assist(dt);
    if (car) crouched = false;
    camera.getWorldDirection(dir);
    game.aimAt(camera.position, dir);
    const { x, z } = game.player;
    game.level = prefs().level;
    const auto = trial?.steer(dt);
    if (auto) yaw = auto.yaw;
    game.step(
      dt,
      {
        forward: unit(
          (auto?.forward ?? 0) +
            axis("KeyW", "KeyS") +
            (car ? axis("ArrowUp", "ArrowDown") : 0) +
            stick.movement.forward,
        ),
        right: unit(
          axis("KeyD", "KeyA") +
            (car ? axis("ArrowRight", "ArrowLeft") : 0) +
            stick.movement.right,
        ),
        up: held,
        roll: keys.has("KeyV"),
        trigger: keys.has("KeyG"),
        down: car ? keys.has("KeyC") || sinking : crouched,
        run:
          keys.has("ShiftLeft") ||
          keys.has("ShiftRight") ||
          (touch && hypot(stick.movement.forward, stick.movement.right) > 0.92),
        fire: firing(),
        aim: aiming,
        boost: nitro.held(),
        yaw,
        pitch,
      },
      {
        blocks: env.blocks,
        rain: env.weather.wet,
        dark: scene.userData.dark ?? 0,
        radio: sound && listening() && station < tunes.length,
        second: pair.read(dt),
      },
    );
    speak();
    way.x = game.player.x - x;
    way.z = game.player.z - z;
    clock += dt;
    // Somebody sleeps until it is dark.
    if (game.jail.night || game.storm.evening) clock = 530;
    const c = game.car;
    smoke.step(
      dt,
      c && c.kind === "car" ? c : { x: 0, z: 0, yaw: 0 },
      c?.kind === "car" ? c.model : undefined,
      c?.v.skid ?? 0,
    );
  }
  const place = (x: number, z: number, reach: number) => {
    const dx = x - camera.position.x,
      dz = z - camera.position.z,
      d = hypot(dx, dz);
    return [
      1 - d / reach,
      max(-1, min(1, (dx * cos(yaw) - dz * sin(yaw)) / max(0.5, d))),
      dx * sin(yaw) + dz * cos(yaw) > d * 0.35,
    ] as [number, number, boolean];
  };
  function effects() {
    const p = game.player;
    for (const e of game.events()) {
      if (e.type === "sound") {
        if (!sound || !audio) continue;
        const d = hypot(e.x - p.x, e.z - p.z);
        if (d < 4 || (e.name === "blast" && d < 45)) audio.play(e.name, e.gun);
        else if (e.name === "shot")
          audio.from("gunfire", e.gun, ...place(e.x, e.z, 110));
        else if (e.name === "horn")
          audio.from("horn", 0, ...place(e.x, e.z, 420));
        else if (e.name === "blast")
          audio.from("boom", 0, ...place(e.x, e.z, 260));
        else if (d < 40) audio.play(e.name, e.gun);
      } else if (e.type === "trace") {
        const from = new T.Vector3(e.from.x, e.from.y, e.from.z);
        // Draw from the muzzle that the player sees.
        if (e.mine) me.muzzle(game.armed(), from, game.left);
        else {
          const q = game.people.find(
            (q) => abs(q.x - e.from.x) < 0.01 && abs(q.z - e.from.z) < 0.01,
          );
          if (q) folk.muzzle(q, from);
        }
        if (tracers.length < 40)
          tracers.push({
            from,
            to: new T.Vector3(e.to.x, e.to.y, e.to.z),
            age: 0,
          });
        if (!reduced) {
          flash.position.copy(from);
          glow = max(glow, e.mine ? 1 : 0.5);
        }
      } else if (e.type === "flame") {
        me.muzzle(p.gun, spot.set(e.from.x, e.from.y, e.from.z));
        for (let i = 0; i < (low ? 2 : 4); i++) {
          const v = 15 + Math.random() * 8,
            off = () => (Math.random() - 0.5) * 0.2;
          fire.add(
            spot.x,
            spot.y,
            spot.z,
            (e.dir.x + off()) * v,
            (e.dir.y + off() * 0.7) * v,
            (e.dir.z + off()) * v,
            0.5 + Math.random() * 0.35,
          );
        }
        if (!reduced) {
          flash.position.copy(spot);
          glow = max(glow, 0.8);
        }
      } else if (e.type === "water") {
        streets.spray(e.from, e.to);
        if (Math.random() < 0.5)
          litter.puff(
            spot.set(e.to.x, 0.2, e.to.z),
            dir.set(0, 0.6, 0),
            0.5,
            0.7,
          );
      } else if (e.type === "spark") {
        const { at, dir: d, block: b } = e;
        if (e.soft)
          litter.puff(spot.set(at.x, at.y, at.z), dir.set(0, 0, 0), 0.4, 0.6);
        else if (b)
          litter.hit(
            {
              x: at.x,
              y: at.y,
              z: at.z,
              dx: d.x,
              dy: d.y,
              dz: d.z,
              block: {
                x: b.x,
                z: b.z,
                w: b.w,
                d: b.d,
                lo: b.base ?? 0,
                h: (b.base ?? 0) + (b.h ?? 5.1),
              },
            },
            false,
            1,
          );
        else if (
          at.y < 0.1 ||
          (at.x > country.edge && at.y < country.hill(at.x, at.z) + 0.15)
        )
          litter.hit({ x: at.x, y: at.y, z: at.z, dx: d.x, dy: d.y, dz: d.z });
        else litter.spark(at.x, at.y, at.z, d.x, d.y, d.z);
      } else if (e.type === "blast") {
        const b = balls[nextBall++ % balls.length];
        b.age = 0;
        b.size = e.size;
        b.mesh.position.set(e.at.x, e.at.y, e.at.z);
        for (let i = 0; i < 14; i++)
          litter.burn(e.at.x, e.at.y + 0.3, e.at.z, 1.4, 1);
        const d = hypot(e.at.x - p.x, e.at.z - p.z);
        shake = max(shake, 1 - d / 45);
        if (d < 40) pads.rumble(0.9, 260);
        if (!reduced) {
          flash.position.set(e.at.x, e.at.y + 1.5, e.at.z);
          glow = max(glow, 5);
        }
      } else if (e.type === "kick") {
        const k = weapons[e.gun].kick * (reduced ? 0.3 : 0.75);
        recoil += k;
        pitch = min(1.1, pitch + k);
        me.fired(0.7);
      } else if (e.type === "hurt") {
        hurt = 1;
        pads.rumble(0.6);
      }
    }
  }
  const gradient = [
    new T.Color(0xfff0b8),
    new T.Color(0xff8a24),
    new T.Color(0x3a2418),
  ];
  function drawEffects(dt: number) {
    let n = 0;
    for (let i = tracers.length - 1; i >= 0; i--) {
      const s = tracers[i];
      s.age += dt;
      const long = s.from.distanceTo(s.to),
        head = min(long, s.age * 420),
        tail = max(0, head - 9);
      if (tail >= long || s.age > 0.6) {
        tracers.splice(i, 1);
        continue;
      }
      if (long < 0.4) continue;
      o.position.lerpVectors(s.from, s.to, (head + tail) / 2 / long);
      o.lookAt(s.to);
      o.scale.set(1, 1, max(0.05, head - tail));
      o.updateMatrix();
      beam.setMatrixAt(n++, o.matrix);
    }
    beam.count = n;
    beam.instanceMatrix.needsUpdate = true;
    for (const b of balls) {
      b.age += dt;
      const u = b.age / 0.6;
      b.mesh.visible = u < 1;
      if (u >= 1) continue;
      b.mesh.scale.setScalar(b.size * 0.62 * (0.25 + 0.75 * Math.sqrt(u)));
      const [a, m, c] = gradient;
      b.mesh.material.color.lerpColors(
        u < 0.35 ? a : m,
        u < 0.35 ? m : c,
        u < 0.35 ? u / 0.35 : (u - 0.35) / 0.65,
      );
      b.mesh.material.opacity = 0.75 * (1 - u) ** 1.5;
    }
    glow = max(0, glow - dt * 14 * max(1, glow * 0.4));
    flash.intensity = glow * 220;
    for (const q of game.fire.burning.keys())
      if (dt && Math.random() < dt * 40)
        fire.add(
          q.x + (Math.random() - 0.5) * 0.4,
          q.y + 0.4 + Math.random() * 1.1,
          q.z + (Math.random() - 0.5) * 0.4,
          0,
          0.9,
          0,
          0.35 + Math.random() * 0.25,
        );
    // Burning flares fall away behind.
    if (dt && game.sky.glare && game.car && Math.random() < dt * 45) {
      const { x, y, z, yaw: a } = game.car,
        out = (Math.random() - 0.5) * 7;
      litter.burn(
        x + sin(a) * 9 + cos(a) * out,
        y - Math.random() * 4,
        z + cos(a) * 9 - sin(a) * out,
        0.7,
        1.2,
      );
    }
    fire.update(dt, canvas.height * 0.75);
    const bombs = game.shells.filter((s) => s.kind === "sticky"),
      flying = game.shells.filter((s) => s.kind !== "sticky");
    packs.forEach((m, i) => {
      const s = bombs[i];
      m.visible = !!s;
      if (!s) return;
      m.position.set(s.x, s.y, s.z);
      if (!s.stuck) m.rotation.set(clock * 7, clock * 3, 0);
      else if (s.on && "yaw" in s.on) m.rotation.set(0, Number(s.on.yaw), 0);
    });
    const spotted = aiming || firing() ? game.dot : undefined;
    point.visible = !!spotted;
    if (spotted) {
      point.position.set(spotted.x, spotted.y, spotted.z);
      point.scale.setScalar(
        0.004 * max(2, camera.position.distanceTo(point.position)),
      );
    }
    shells.forEach((g, i) => {
      const s = flying[i];
      g.visible = !!s;
      if (!s) return;
      g.position.set(s.x, s.y, s.z);
      g.rotation.set(
        Math.atan2(s.vy, hypot(s.vx, s.vz)),
        Math.atan2(-s.vx, -s.vz),
        0,
        "YXZ",
      );
      if (s.kind === "rocket" && dt)
        litter.puff(g.position, dir.set(0, 0, 0), 2.4, 1);
    });
    // Fire on cars that are about to go, and on fresh wrecks.
    if (dt)
      for (const c of game.cars) {
        const hot = c.burning !== undefined && !c.dead,
          worn = !c.dead && c.hp < 115;
        if (!hot && !worn && !(c.dead && c.idle < 25)) continue;
        if (hypot(c.x - camera.position.x, c.z - camera.position.z) > 90)
          continue;
        const rate = hot ? 34 : c.dead ? 16 : 7;
        if (Math.random() > rate * dt) continue;
        const s = sin(c.yaw),
          k = cos(c.yaw);
        if (worn && !hot)
          litter.puff(
            spot.set(c.x - s * 1.5, c.y + 1, c.z - k * 1.5),
            dir.set(0, 1, 0),
            4,
            0.6,
          );
        else litter.burn(c.x - s, c.y + 0.9, c.z - k, hot ? 1 : 0.8, 0.8);
      }
    litter.tick(
      dt,
      (x, z, y) => (y > 254 ? 260 : x > country.edge ? country.hill(x, z) : 0),
      canvas.height * 0.75,
    );
  }
  // Nearest wall between two points, as a share of the way.
  function clear(from: Point, to: Point, near: Block[]) {
    const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    let best = 1;
    for (const b of near) {
      const t = slab(from, d, b, best, 0.18);
      if (t !== undefined && t < best) best = t;
    }
    return best;
  }
  function film(dt: number, snap: boolean) {
    const p = game.player,
      { car } = game,
      blend = (rate: number) => (snap || !dt ? 1 : min(1, dt * rate));
    const zoom = aiming && !car,
      long = p.gun === 3 && zoom,
      want = long
        ? 0.06
        : car
          ? car.craft
            ? { cargo: 19, prop: 11, jet: 17, speeder: 10, ski: 6, patrol: 11 }[
                car.craft
              ]
            : car.kind === "tank"
              ? 10
              : car.kind === "heli"
                ? 13
                : car.kind === "jeep"
                  ? 6.8
                  : car.livery
                    ? 8.6
                    : car.model === 4
                      ? 13
                      : 6.4
          : p.canopy
            ? 8.5
            : zoom
              ? 1.55
              : 3.1,
      high = car
        ? car.craft
          ? {
              cargo: 5,
              prop: 2.9,
              jet: 3.6,
              speeder: 2.7,
              ski: 1.9,
              patrol: 3,
            }[car.craft]
          : car.kind === "tank"
            ? 3
            : car.kind === "heli"
              ? 3.4
              : car.kind === "jeep"
                ? 2
                : car.livery
                  ? 3.2
                  : car.model === 4
                    ? 3.6
                    : 1.75
        : p.canopy
          ? 2.6
          : p.swim
            ? 2.15
            : p.crouch
              ? 1.12
              : 1.56;
    const near = env.blocks.filter(
      (b) => abs(b.x - p.x) < b.w / 2 + 16 && abs(b.z - p.z) < b.d / 2 + 16,
    );
    const from = { x: p.x, y: p.y + high, z: p.z },
      s = sin(yaw),
      c = cos(yaw),
      over = car || p.canopy || long ? 0 : zoom ? 0.5 : 0.58,
      flank = { x: from.x + c * over, y: from.y, z: from.z - s * over };
    side += (over * max(0, clear(from, flank, near) - 0.1) - side) * blend(14);
    const pivot = { x: from.x + c * side, y: from.y, z: from.z - s * side },
      flat = cos(pitch),
      eye = {
        x: pivot.x + s * flat * want,
        y: max(p.y + 0.25, pivot.y - sin(pitch) * want),
        z: pivot.z + c * flat * want,
      },
      room = want * clear(pivot, eye, near);
    // Come closer at once, move away slowly.
    back =
      room < back || snap ? room : back + (room - back) * blend(car ? 5 : 8);
    const k = back / want;
    camera.position.set(
      pivot.x + (eye.x - pivot.x) * k,
      pivot.y + (eye.y - pivot.y) * k,
      pivot.z + (eye.z - pivot.z) * k,
    );
    // Never inside a hill.
    if (camera.position.x > country.edge)
      camera.position.y = max(
        camera.position.y,
        country.hill(camera.position.x, camera.position.z) + 0.45,
      );
    shake = max(0, shake - dt * 1.8);
    if (shake && !reduced) {
      const j = shake * shake * 0.28;
      camera.position.x += j * sin(clock * 61);
      camera.position.y += j * sin(clock * 47 + 2);
    }
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    me.body.userData.close = !car && back < 0.62;
    // Breathing moves a scope, less so when crouching.
    if (long && !reduced) {
      const sway = (p.crouch ? 0.0007 : 0.0018) * (game.kit.has(2) ? 0.6 : 1);
      camera.rotation.x += sway * sin(clock * 1.7);
      camera.rotation.y += sway * sin(clock * 1.1 + 1);
    }
    scope.hidden = !long || back > 0.6 || paused;
    const speed = car ? abs(car.v.speed) : 0,
      fov = long
        ? closer
          ? 9
          : 21
        : (zoom
            ? 50
            : 66 +
              (reduced || car?.kind === "heli"
                ? 0
                : min(car?.kind === "plane" ? 12 : 16, speed * 0.3))) *
          // Half a screen is very wide.
          (split ? 0.74 : 1);
    if (abs(fov - camera.fov) > 0.05) {
      camera.fov += (fov - camera.fov) * blend(9);
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }
  // The camera of a story scene moves on its own, slowly at both ends.
  function direct() {
    const { shot, part } = game.film.now!,
      k = part * part * (3 - 2 * part),
      to = shot.to ?? shot.from;
    camera.position.set(
      shot.from[0] + (to[0] - shot.from[0]) * k,
      shot.from[1] + (to[1] - shot.from[1]) * k,
      shot.from[2] + (to[2] - shot.from[2]) * k,
    );
    if (abs(camera.fov - 48) > 0.05) {
      camera.fov = 48;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(...shot.look);
    camera.updateMatrixWorld();
    scope.hidden = true;
  }
  let route: Spot[] = [],
    planned = 0;
  // The way to the goal along the streets, as dots on the map.
  function plan(goal?: Spot) {
    if (clock < planned && goal) return;
    planned = clock + 1.2;
    route = [];
    const p = game.player;
    if (!goal || hypot(goal.x - p.x, goal.z - p.z) < 45) return;
    const kind = game.car?.kind,
      path =
        kind === "heli" || kind === "plane" || kind === "boat"
          ? [{ x: p.x, z: p.z }, goal]
          : wayTo(p, goal, kind && kind !== "car" ? "gate" : "gap");
    for (let i = 1; i < path.length && route.length < 40; i++) {
      const a = path[i - 1],
        b = path[i],
        n = Math.ceil(hypot(b.x - a.x, b.z - a.z) / 14);
      for (let k = 1; k <= n && route.length < 40; k++)
        route.push({
          x: a.x + ((b.x - a.x) * k) / n,
          z: a.z + ((b.z - a.z) * k) / n,
        });
    }
  }
  function draw(dt: number) {
    const p = game.player,
      { car } = game,
      snap = hypot(p.x - was.x, p.z - was.z) > 40;
    // Wake up with the back to the building.
    if (fainted && !game.down) me.turn((yaw = p.z < 0 ? 0 : Math.PI));
    fainted = !!game.down;
    Object.assign(was, { x: p.x, z: p.z });
    divide();
    env.stream(p.x, p.z, low, false, game.friend.body);
    if (split) pair.film(dt, camera.aspect);
    const take = game.film.now;
    if (take) direct();
    else film(dt, snap);
    if (replay.open) {
      const c = game.car,
        near = env.blocks.filter(
          (b) => abs(b.x - p.x) < b.w / 2 + 48 && abs(b.z - p.z) < b.d / 2 + 48,
        );
      replay.aim(
        camera,
        reeled,
        game.reel.part,
        { x: p.x, y: p.y, z: p.z, yaw: c?.yaw ?? p.yaw, speed: abs(p.speed) },
        !!c,
        (a, b) => clear(a, b, near),
      );
      scope.hidden = true;
      me.body.userData.close = false;
    } else if (photo.active) {
      camera.position.set(photo.x, photo.y, photo.z);
      camera.rotation.set(photo.pitch, photo.yaw, 0, "YXZ");
      camera.fov = photo.fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      scope.hidden = true;
      // Opened from close behind, the head would fill the frame.
      me.body.userData.close =
        hypot(photo.x - p.x, photo.y - p.y - 1.4, photo.z - p.z) < 0.9;
    }
    env.headlights = game.cars
      .filter(
        (c) =>
          !c.dead &&
          !airborne(c) &&
          c.kind !== "boat" &&
          (c === car || c === game.friend.car || c.driver) &&
          hypot(c.x - p.x, c.z - p.z) < 90,
      )
      .slice(0, 8)
      .map(({ x, y, z, yaw, tilt }) => ({
        x,
        z,
        yaw,
        d: 13,
        ...(x > country.edge ? { y, tilt } : {}),
      }));
    scene.userData.floor = country.hill(p.x, p.z);
    env.weathers(game.storm.weather(clock));
    env.unplug(game.storm.mask, (x, z) => !game.storm.lit(partAt(x, z)));
    env.update(clock, p.x, p.z, low, undefined, undefined, 0, reduced, p.y);
    gale.update(
      game.storm,
      clock,
      scene.userData.dark ?? 0,
      reduced ? 0 : env.weather.flash,
      reduced,
    );
    // No rain falls below the roofs of the bank and the casino.
    if (rainfall && camera.position.y < 8)
      rainfall.visible &&= within(camera.position.x, camera.position.z) < 0;
    const dark = scene.userData.glow ?? 0;
    fort.update(p.x, p.z, game.gate, game.broken, dt, dark);
    quarters.update(p.x, p.z, p.y, clock, scene.userData.dark ?? 0);
    gaol.update(
      game.jail,
      camera.position,
      clock,
      scene.userData.dark ?? 0,
      (scene.userData.dark ?? 0) > 0.5,
    );
    island.update(
      camera.position,
      clock,
      dark,
      game.land.run
        ? game.land.gates()
        : game.job || game.law.stars
          ? []
          : game.rings.shown(car?.kind),
    );
    rival.update(game.shade, p);
    built.update(game.road, p);
    posters.update(
      camera.position,
      {
        talk: game.talk,
        jacket: game.talk.wanted ? tones[game.talk.wanted.clothes] : 0x4c6b3c,
        owned: game.estate.owned,
      },
      dark,
    );
    outside.update(
      camera.position,
      clock,
      dark,
      game.land.train,
      game.land.boxes().map((b) => b.full),
      (z) => country.closing(z, game.land.clock),
      dt,
      game.land.line && {
        x: p.x,
        y: p.y,
        z: p.z,
        pull: { wait: 0, bite: 1, reel: 0.6 }[game.land.line.at],
      },
    );
    wakes.draw(game.cars, clock, scene.userData.dark ?? 0);
    const now = game.stage();
    // Dancers follow the club’s own track, not the car radio.
    const beat =
      (((band?.tune === tunes[0] ? band.time : undefined) ?? clock) * 122) / 60;
    rooms.update(
      p,
      clock,
      scene.userData.dark ?? 0,
      game.estate.owned,
      beat,
      reduced,
    );
    halls.update(
      p,
      clock,
      dt,
      scene.userData.dark ?? 0,
      game.opened,
      now?.door === "vault" && !!now.hold,
      now?.worth ? now.grab!.filter((_, i) => !game.job!.got.has(i)) : [],
    );
    lights.update(p.x, p.z, game.time);
    const street = game.street.now,
      blazes = now?.douse ?? [];
    streets.update(
      p,
      dt,
      blazes,
      street?.kind === "party" ? street.at : undefined,
    );
    blazes.forEach((q, i) => {
      const h = game.job!.heat![i];
      if (!dt || h <= 0 || hypot(q.x - p.x, q.z - p.z) > 170) return;
      // As many as the time asks for, also at a low frame rate.
      let n = dt * (low ? 14 : 34) * (0.35 + h) + Math.random();
      while (--n > 0)
        fire.add(
          q.x + (Math.random() - 0.5) * 1.1,
          0.5 + Math.random() * 0.6,
          q.z + (Math.random() - 0.5) * 1.1,
          (Math.random() - 0.5) * 0.4,
          1.6 + h * 1.4,
          (Math.random() - 0.5) * 0.4,
          0.45 + Math.random() * 0.45 * (0.4 + h),
        );
    });
    // Whoever offers the next job waits beside the marker.
    const next = game.job ? undefined : capers[game.progress],
      host = next && {
        ...friend,
        id: 900000 + roles.indexOf(next.from) * 3,
        x: next.at.x + 1.5,
        z: next.at.z,
        yaw: Math.atan2(next.at.x + 1.5 - p.x, next.at.z - p.z),
      };
    // Everybody in a scene, and the three at the table with the plans.
    const waiting =
        !take &&
        !game.job &&
        game.invited &&
        game.heists < count &&
        hypot(table.x - p.x, table.z - p.z) < 60,
      players = [
        ...(take?.cast ?? []),
        ...(waiting
          ? [{ who: "Moss", x: table.x + 0.7, z: 114.7, yaw: 0 }]
          : []),
      ].map((q) => ({
        ...friend,
        ...q,
        id: 900000 + roles.indexOf(q.who) * 3,
      }));
    // Odd people wait at their corners.
    const lonely = [
      ...strangers,
      // At the desk of the police station, a step behind it.
      { name: clerk, at: { x: desk.x - 1.3, z: desk.z } },
    ].flatMap((s, i) =>
      hypot(s.at.x - p.x, s.at.z - p.z) > 70 ||
      take?.cast?.some((q) => q.who === s.name)
        ? []
        : [
            {
              ...friend,
              ...s.at,
              yaw:
                hypot(s.at.x - p.x, s.at.z - p.z) < 9
                  ? Math.atan2(s.at.x - p.x, s.at.z - p.z)
                  : Math.PI,
              id: 900000 + (known.length + i) * 3,
            },
          ],
    );
    // Passengers are only seen when they lean out to shoot.
    const seen = game.people.flatMap((q) =>
      q.seat === undefined
        ? [q]
        : q.aim > 0.05
          ? [{ ...q, y: q.y - 0.5 + 0.35 * q.aim, speed: 0 }]
          : [],
    );
    folk.draw(
      [...seen, ...players, ...(host ? [host] : []), ...lonely],
      take ? camera.position : { x: p.x, y: p.y, z: p.z },
      clock,
      dt,
      low,
      beat,
      take ? undefined : game.friend.body,
    );
    me.draw(game, clock, dt, way, firing());
    // Do not look through the back of the own head.
    if (me.body.userData.close) me.body.visible = false;
    tales.draw(game.odd.about(), p, clock, dt);
    garage.draw(game, clock, dt, low, p.y > 25 ? 260 : low ? 120 : 190);
    pursuit.draw(game, clock, scene.userData.dark ?? 0);
    drawEffects(dt);
    const goal = game.goal();
    plan(goal);
    marks.hoist(game.turf.owner, p, clock);
    marks.draw(
      take
        ? []
        : [
            ...(goal && !goal.plain ? [{ ...goal, color: "#ffcf4a" }] : []),
            ...spots.map((q) => ({ ...q, r: 1.7 })),
            ...(game.job || game.land.run
              ? []
              : country.trials.map((q) => ({
                  ...q.at,
                  r: 4,
                  color: "#ffb13d",
                }))),
            { ...country.spots.diner, r: 1.4 },
            { ...country.spots.garage, r: 2.4 },
            ...(game.invited ? [{ ...table, r: 1.7, color: "#9fd0ff" }] : []),
            ...(game.job ? [] : [{ ...desk, r: 1.4, color: "#6fa8ff" }]),
            ...holdings
              .filter(({ at }) => hypot(at.x - p.x, at.z - p.z) < 70)
              .map((h) => ({ ...h.at, r: 1.4, color: tint(h.id) })),
            ...tills.map((q) => ({ x: q.x, z: q.z, r: 1.4, color: "#f4e9c8" })),
            ...(game.job
              ? []
              : [...sprints, drags[0], ...drifts].map((s) => ({
                  ...s.at,
                  r: 4,
                  color: "#ff9de0",
                }))),
            ...(game.job
              ? []
              : strangers
                  .filter((s, i) => game.odd.met[i] < s.stories.length)
                  .map((s) => ({ ...s.at, r: 1.5, color: "#c9a0ff" }))),
            ...hoods.contacts.map((q, i) => ({
              ...q,
              r: 1.6,
              color: factions[game.turf.owner[i]].color,
            })),
          ]
            .filter((q) => hypot(q.x - p.x, q.z - p.z) < 130)
            .slice(0, 12),
      take ? undefined : goal,
      p,
      clock,
    );
    const things: { x: number; y: number; z: number; color: number }[] = [];
    for (const d of game.drops)
      things.push({
        x: d.x,
        y: d.y + 0.45,
        z: d.z,
        color: d.kind === "cash" ? 0x54c46a : 0xd9a441,
      });
    cases.forEach((q, i) => {
      if (!game.found.has(i) && hypot(q.x - p.x, q.z - p.z) < 60)
        things.push({ x: q.x, y: 0.5, z: q.z, color: 0xffc93a });
    });
    const s = game.stage();
    if (s?.grab && !s.worth)
      s.grab.forEach((q, i) => {
        if (!game.job!.got.has(i))
          things.push({ x: q.x, y: 0.75, z: q.z, color: 0x4fd6ff });
      });
    s?.clues?.forEach((q, i) => {
      if (!game.job!.got.has(i))
        things.push({ x: q.x, y: 0.4, z: q.z, color: 0x6fa8ff });
    });
    loot.forEach((m, i) => {
      const q = things[i];
      m.visible = !!q;
      if (!q) return;
      m.position.set(q.x, q.y + 0.06 * sin(clock * 2.4 + i), q.z);
      m.rotation.y = clock * 1.4 + i;
      m.material.color.setHex(q.color);
      m.material.emissive.setHex(q.color);
    });
    if (!split) screen.render(scene, camera, low, budget.scale);
    else {
      const w = innerWidth,
        h = Math.floor(innerHeight / 2),
        { shadowMap } = renderer;
      screen.render(scene, camera, low, budget.scale, undefined, {
        x: 0,
        y: innerHeight - h,
        w,
        h,
      });
      // The other one sees a player who is too close for their own camera.
      if (me.body.userData.close && !car) me.body.visible = true;
      shadowMap.autoUpdate = false;
      screen.render(scene, pair.camera, low, budget.scale, undefined, {
        x: 0,
        y: 0,
        w,
        h,
      });
      shadowMap.autoUpdate = true;
    }
    pair.show(split && !paused);
    return goal;
  }
  const set = (e: HTMLElement, text: string) => {
    if (e.textContent !== text) e.textContent = text;
  };
  const bars = new Map<string, HTMLLabelElement>();
  function bar(name: string, value: number | undefined) {
    let row = bars.get(name);
    if (!row) {
      if (value === undefined) return;
      row = document.createElement("label");
      row.append(name, document.createElement("progress"));
      meters.insertBefore(row, crew);
      row.classList.toggle("mate", names.includes(name));
      bars.set(name, row);
    }
    row.hidden = value === undefined;
    if (value !== undefined)
      (row.lastChild as HTMLProgressElement).value = max(0, min(1, value));
  }
  function panels(goal: Spot | undefined, dt: number) {
    const p = game.player,
      { car, law, down } = game;
    const id = game.armed(),
      gun = weapons[id],
      ammo =
        car?.kind === "tank"
          ? "Cannon"
          : car && airborne(car)
            ? (car.craft === "jet"
                ? game.sky.lock
                  ? "Missiles · locked"
                  : "Missiles"
                : car.craft === "cargo"
                  ? car.load
                    ? "Hook · loaded"
                    : "Hook · empty"
                  : "Machine gun") +
              (law.stars ? " · " + game.sky.flares + " flares" : "") +
              " · " +
              Math.round(max(0, car.y)) +
              " m up"
            : strikes[id]
              ? gun.name
              : id === grenade || id === rocket || id === sticky
                ? gun.name + " " + game.reserve[id]
                : gun.name +
                  " " +
                  game.mag[id] +
                  " / " +
                  (id ? game.reserve[id] : "∞") +
                  (game.loading === undefined ? "" : " · Reloading");
    set(
      status,
      (game.ring.cover ? "In cover · " : "") +
        ammo +
        (car && airborne(car) && law.stars
          ? ""
          : " · " + credits(p.cash) + " credits"),
    );
    // Planes bring their own weapons.
    get("#cycle").hidden = game.owned.size < 2 || airborne(car);
    bar("Health", p.hp / 100);
    bar("Armour", p.armour ? p.armour / 100 : undefined);
    bar(
      "Vehicle",
      car
        ? car.hp /
            (car.craft
              ? crafts[car.craft].hp
              : car.kind === "tank"
                ? 900
                : car.kind === "heli"
                  ? 320
                  : 220)
        : undefined,
    );
    const { mates, respect } = game.squad;
    for (const n of names) {
      const q = mates.find((q) => q.mate === n);
      bar(n, q && (q.state === "down" ? 0 : q.hp / vigour));
    }
    crew.hidden = !mates.length;
    set(
      crew,
      (touch ? "Crew " + mates.length : keyed("X · Crew")) +
        " · " +
        orders[game.squad.order],
    );
    crew.title = respect + " respect";
    dial.hidden = !listening();
    const { air } = game.talk;
    wire.hidden = !air;
    if (air) {
      set(wire.querySelector("b")!, paper);
      set(wire.querySelector("span")!, air.line);
    }
    set(
      dial,
      (touch ? "" : keyed("B · ")) +
        "Radio: " +
        (sound && station < tunes.length ? tunes[station].name : "off"),
    );
    bar("Bag", game.robbing ? 1 - game.robbing.left / 5 : undefined);
    bar("Arrest", game.caught ? game.caught / (car ? 2.6 : 1.6) : undefined);
    const lit = "★".repeat(law.stars) + "☆".repeat(5 - law.stars);
    set(stars.querySelector("b")!, law.stars ? lit : "");
    // Stars blink while nobody sees the player.
    stars.classList.toggle("lost", !!law.stars && !game.seen);
    stars.style.setProperty("--hidden", String(game.hiding));
    stars.setAttribute(
      "aria-label",
      law.stars ? "Wanted level " + law.stars + " of 5" : "Not wanted",
    );
    // Fingers have buttons with names, not keys.
    set(
      message,
      down
        ? ""
        : touch
          ? game.message
              .replace(
                "Space climbs, C sinks, W and S move.",
                "Up and Down change height, the stick moves.",
              )
              .replace(
                "W for speed, then Space lifts off. C sinks, S slows down.",
                "Push the stick for speed, then hold Up. Down sinks.",
              )
              .replace(
                "W, then Space to lift off. Fire sends missiles, G drops flares.",
                "Push the stick, then hold Up. Fire sends missiles.",
              )
              .replace(
                "W and S move, A and D steer.",
                "The stick moves and steers.",
              )
              .replace("G hooks it, and G again lets go", "Hook takes it")
          : game.message,
    );
    const take = game.film.now;
    if (stageBox.hidden === !!take) {
      stageBox.hidden = !take;
      host.classList.toggle("staged", !!take);
    }
    if (take) {
      set(stageBox.querySelector("b")!, take.shot.who);
      set(stageBox.querySelector("span")!, take.shot.text);
    }
    const { banner } = game;
    headline.hidden = !banner && !down;
    log.hold(!headline.hidden);
    if (down) {
      set(
        headline.querySelector("strong")!,
        down.kind === "out" ? "Knocked out" : "Arrested",
      );
      set(
        headline.querySelector("span")!,
        down.kind === "out"
          ? "The hospital patches you up."
          : "The station keeps half of your rounds.",
      );
    } else if (banner) {
      set(headline.querySelector("strong")!, banner.title);
      set(headline.querySelector("span")!, banner.line);
    }
    headline.classList.toggle("bad", !!down || !!banner?.bad);
    veil.style.opacity = String(
      down ? min(1, max(0, 1.1 - down.left) * 1.2) : 0,
    );
    const step = game.stage(),
      order = step ? undefined : game.turf.order,
      race = game.rings.run,
      text =
        game.jail.text ??
        game.road.text ??
        game.land.text ??
        (race &&
          courses[race.i].name +
            " · ring " +
            race.next +
            " of " +
            (courses[race.i].gates.length - 1) +
            " · " +
            race.t.toFixed(1) +
            " s of " +
            courses[race.i].gold) ??
        (step && game.derby.now
          ? "Place " + game.derby.place(game.job!.step) + " of 4 · " + step.text
          : (game.meet.text() ?? step?.text)) ??
        order?.text ??
        game.storm.text ??
        (!goal
          ? undefined
          : game.mark
            ? "Your mark"
            : game.progress < capers.length
              ? "Next job: " + capers[game.progress].name
              : "Next heist: " + heists[stageOf(game.heists).heist].name);
    goalLine.hidden = !text || !!down;
    if (text) {
      const left = step ? game.job?.left : order?.left,
        held = step?.hold ? step.hold - game.job!.held : undefined,
        d =
          goal && !race && !game.road.run && !game.land.line
            ? hypot(goal.x - p.x, goal.z - p.z)
            : undefined;
      set(
        goalLine.querySelector("span")!,
        text +
          (d === undefined ? "" : " · " + Math.round(d) + " m") +
          (left === undefined ? "" : " · " + Math.ceil(left) + " s left") +
          (held === undefined ? "" : " · hold " + Math.ceil(held) + " s") +
          (!step?.trail || !d
            ? ""
            : d < 24
              ? " · too close"
              : d > 110
                ? " · losing them"
                : " · good distance") +
          (step?.snap && game.job!.held ? " · hold still" : ""),
      );
      const arrow = goalLine.querySelector("i")!;
      const to = race ? courses[race.i].gates[race.next] : goal;
      arrow.hidden = !to;
      if (to) {
        const dx = to.x - p.x,
          dz = to.z - p.z,
          ahead = -dx * sin(yaw) - dz * cos(yaw),
          right = dx * cos(yaw) - dz * sin(yaw);
        arrow.style.transform = `rotate(${(Math.atan2(right, ahead) - Math.PI / 2).toFixed(2)}rad)`;
      }
    }
    // Getting out goes without saying on the move. Fingers need the button.
    const swift = !touch && car && abs(car.v.speed) > 3,
      act = swift ? undefined : game.action();
    action.hidden = !act;
    if (act) set(action, (touch ? "" : keyed("E · ")) + act.label);
    // Whose streets these are, and what they think.
    const { hood } = game;
    quarter.hidden = !hood || !!down;
    if (hood) {
      set(quarter.querySelector("b")!, hoods.districts[hood.i].name);
      set(
        quarter.querySelector("span")!,
        factions[hood.lord].name +
          (hood.mood === "yours" && game.turf.war?.i !== hood.i
            ? " · " + Math.floor(game.turf.till[hood.i]) + " to collect"
            : " · " + (game.turf.war?.i === hood.i ? "at war" : hood.mood)),
      );
      quarter.style.setProperty("--gang", factions[hood.lord].color);
      quarter.dataset.mood = hood.mood;
    }
    const asked = game.screen;
    if (asked) screenOn(asked);
    const rows = game.planning(),
      open = game.shopping() || !!rows;
    if (shop.hidden === open) shop.hidden = !open;
    const question = rows && (game.stage()?.choose ?? game.stage()?.accuse);
    shop.classList.toggle("ask", !!question);
    if (question) shop.dataset.ask = question.ask;
    shop.classList.toggle("phone", game.phone.open && !question);
    if (!open) {
      browsing = false;
      cursor = 0;
    }
    if (rows) board(rows);
    else if (open) counter();
    else shelf = 0;
    offers().forEach((b, i) =>
      b.classList.toggle("aimed", browsing && i === cursor),
    );
    serve.hidden = !game.jail.on || !!down;
    set(serve, (touch ? "" : keyed("H · ")) + "Serve the rest");
    trigger.hidden =
      !(touch && airborne(car)) &&
      !(touch && game.roads) &&
      !game.shells.some((s) => s.kind === "sticky" && s.stuck);
    if (touch)
      set(
        trigger,
        !airborne(car)
          ? game.roads
            ? "Close road"
            : "Set off"
          : car!.craft === "cargo" && !(game.sky.threat < 200)
            ? car!.load
              ? "Let go"
              : "Hook"
            : "Flares",
      );
    aimed();
    dive.hidden = !touch || !!car || open;
    if (touch) {
      const heli = airborne(car);
      get("#reload").hidden = heli;
      host.classList.toggle("flying", heli);
      set(jump, heli ? "Up" : car ? "Slide" : "Jump");
      set(duck, heli ? "Down" : "Crouch");
      duck.hidden = !!car && !heli;
      sights.hidden = !!car;
      sights.classList.toggle("on", aiming);
      jump.hidden = car?.kind === "tank" || car?.kind === "boat";
    }
    nitro.show(
      car && (car.kind === "car" || car.kind === "jeep") ? car.v : undefined,
    );
    get("#aim").classList.toggle("hit", game.struck);
    get("#aim").style.opacity = car?.kind === "car" && !firing() ? "0.35" : "";
    hurt = max(0, hurt - dt * 1.8);
    host.style.setProperty(
      "--flash",
      String(reduced ? hurt * 0.3 : max(hurt * 0.8, p.hp < 25 ? 0.45 : 0)),
    );
    log.draw(
      "city",
      p,
      yaw,
      true,
      () => [
        ...route.map((q) => ({ ...q, color: "#ffd873", dot: 2.4 })),
        ...spots.map(({ x, z, color }) => ({ x, z, color })),
        ...(game.invited ? [{ ...table, color: "#9fd0ff" }] : []),
        ...holdings.map((h) => ({ ...h.at, color: tint(h.id), dot: 5 })),
        ...tills.map(({ x, z }) => ({ x, z, color: "#f4e9c8", dot: 3 })),
        ...moorings.map(({ x, z }) => ({ x, z, color: "#8fe3ff", dot: 4 })),
        ...strangers
          .filter((s, i) => game.odd.met[i] < s.stories.length)
          .map((s) => ({ ...s.at, color: "#c9a0ff", dot: 5 })),
        ...[...sprints, drags[0], ...drifts].map((s) => ({
          ...s.at,
          color: "#ff9de0",
          dot: 5,
        })),
        { ...ranks.medic, color: "#ffffff", dot: 4 },
        { ...ranks.fire, color: "#ff6a55", dot: 4 },
        { ...ranks.patrol, color: "#7fb2ff", dot: 4 },
        ...(game.street.now && game.street.now.kind !== "spill"
          ? [{ ...game.street.now.at, color: "#8fe9a8", dot: 6 }]
          : []),
        ...(
          game.derby.now?.list ??
          (game.meet.now?.rival ? [{ car: game.meet.now.rival }] : [])
        ).map(({ car: c }) => ({
          x: c.x,
          z: c.z,
          color: "#ff9de0",
          dot: 5,
        })),
        ...(p.x > country.edge - 200
          ? [
              ...country.trials.map((q) => ({
                ...q.at,
                color: "#ffb13d",
                dot: 5,
              })),
              { ...country.spots.diner, dot: 5 },
              { ...country.spots.garage, dot: 5 },
              { ...country.spots.jetty, dot: 5 },
              ...game.land.gates().map((q, i) => ({
                x: q.x,
                z: q.z,
                color: i ? "#6fd6ff" : "#ffc93a",
                dot: 6,
              })),
              ...game.land.train
                .filter((w) => w.z > -1e4)
                .map((w) => ({ x: w.x, z: w.z, color: "#c8452f", dot: 5 })),
            ]
          : []),
        ...game.storm.pins.map((q) => ({ ...q, dot: 5 })),
        ...game.jail.pins.map((q) => ({ ...q, color: "#ffb13d", dot: 5 })),
        ...(game.road.plan?.pieces ?? [])
          .filter((q) => !q.k)
          .map((q) => ({
            x: q.x,
            z: q.z,
            color: q === game.road.next() ? "#3ddc84" : "#e9f6ff",
            dot: q === game.road.next() ? 6 : 3,
          })),
        ...game.rings.shown(car?.kind).map(({ x, z }, i) => ({
          x,
          z,
          color: i && game.rings.run ? "#6fd6ff" : "#ffc93a",
          dot: 6,
        })),
        ...game.people
          .filter((q) => q.role !== "civil" && q.state !== "down")
          .map((q) => ({
            x: q.x,
            z: q.z,
            color:
              q.gang === undefined || q.mad
                ? "#ff6154"
                : factions[q.gang].color,
            dot: 3,
          })),
        ...hoods.contacts.map((q, i) => ({
          ...q,
          color: factions[game.turf.owner[i]].color,
        })),
        ...game.cars
          .filter((c) => c.driver === "police" || c.driver === "army")
          .map((c) => ({ x: c.x, z: c.z, color: "#5b9dff", dot: 5 })),
        // Badges that take a star away, while somebody is looking.
        ...(game.law.stars
          ? bribes
              .filter((_, i) => game.hunters.back[i] <= game.time)
              .map((q) => ({ ...q, color: "#9fd0ff", dot: 4 }))
          : []),
        ...(goal ? [{ x: goal.x, z: goal.z, color: "#ffcf4a", dot: 7 }] : []),
      ],
      undefined,
      undefined,
      [...zones, ...realms(game.turf.owner)].filter(
        (z) =>
          p.x > z.x0 - 150 &&
          p.x < z.x1 + 150 &&
          p.z > z.z0 - 150 &&
          p.z < z.z1 + 150,
      ),
      p.x > country.edge - 150 && abs(p.z) < 1150 ? terrain : undefined,
    );
  }
  // The country on the small map: roads, rails and the lake.
  function terrain(c: CanvasRenderingContext2D) {
    const { land, lake, rail } = country;
    c.fillStyle = "#1c3322";
    c.fillRect(808, land.z0, land.x1 - 808, land.z1 - land.z0);
    c.fillStyle = "#2f6377";
    c.beginPath();
    c.ellipse(lake.x, lake.z, lake.a, lake.b, 0, 0, 7);
    c.fill();
    const { x, z } = game.player;
    for (const r of country.roads) {
      c.strokeStyle = r.dirt ? "#7d6747" : "#5f6d6d";
      c.lineWidth = r.dirt ? 9 : 14;
      c.beginPath();
      let on = false;
      for (const q of r.at) {
        const near = abs(q.x - x) < 170 && abs(q.z - z) < 170;
        if (near && on) c.lineTo(q.x, q.z);
        else if (near) c.moveTo(q.x, q.z);
        on = near;
      }
      c.stroke();
    }
    c.fillStyle = "#0d1414";
    for (let u = z - 160 - ((z - 160) % 12); u < z + 160; u += 12)
      if (abs(u) < 760) c.fillRect(rail.x - 3, u, 6, 8);
  }
  // A frame around what a missile will follow, red once one follows us.
  const ahead3 = new T.Vector3();
  function aimed() {
    const { lock, threat } = game.sky;
    let shown = false;
    if (lock) {
      ahead3.set(lock.x, lock.y + 1, lock.z).project(camera);
      shown = ahead3.z < 1 && abs(ahead3.x) < 1 && abs(ahead3.y) < 1;
      if (shown) {
        lockBox.style.left = ((ahead3.x + 1) * 50).toFixed(2) + "%";
        lockBox.style.top =
          ((1 - ahead3.y) * (split ? 25 : 50)).toFixed(2) + "%";
      }
    }
    lockBox.hidden = !shown;
    host.classList.toggle("chased", threat < 160);
  }
  function medals() {
    const { law, car, down } = game;
    peak = down ? 0 : max(peak, law.stars);
    if (!law.stars) {
      if (peak >= 3) log.unlock(37);
      if (peak >= 5) log.unlock(48);
      peak = 0;
    }
    if (game.progress > 0) log.unlock(36);
    if (car?.kind === "tank" && !inBase(car.x, car.z)) log.unlock(38);
    if (game.found.size === cases.length) log.unlock(39);
    if (game.progress >= first) log.unlock(40);
    if (game.progress === capers.length) log.unlock(69);
    if (game.medals.filter((n) => n === 3).length >= 10) log.unlock(70);
    if (game.station.closed.size === files.length) log.unlock(74);
    if (game.station.rank === grades.length - 1) log.unlock(75);
    if (game.land.peak) log.unlock(76);
    if (game.land.medals === country.trials.length) log.unlock(77);
    if (game.land.count === country.fishes.length - 1) log.unlock(78);
    if (game.talk.press.length >= 5) log.unlock(79);
    if (game.talk.slipped) log.unlock(80);
    if (game.talk.rank === 3) log.unlock(81);
    if (game.beaten) log.unlock(82);
    if (game.road.stats.built) log.unlock(86);
    if (game.road.stats.passed) log.unlock(87);
    if (game.storm.stats.saved >= 6) log.unlock(90);
    if (game.storm.repaired === 4) log.unlock(91);
    if (game.broke.size) log.unlock(88);
    if (game.broke.size === ways.length) log.unlock(89);
    if (game.week.sets) log.unlock(83);
    if (game.odd.count === told) log.unlock(71);
    if (game.odd.dug === treasures.length) log.unlock(72);
    if (game.odd.proof.size === legends.length) log.unlock(73);
    if (gangs.some((_, i) => game.life.standing.mood(i) === "friendly"))
      log.unlock(41);
    if (game.turf.mine) log.unlock(42);
    if (game.turf.mine === gangs.length) log.unlock(43);
    if (game.squad.mates.length === 3) log.unlock(44);
    if (game.stats.silent >= 3) log.unlock(45);
    if (game.stats.chain >= 4) log.unlock(46);
    if (game.hunters.broken) log.unlock(47);
    if (car?.kind === "plane" && car.y > 30) log.unlock(49);
    if (courses.every((c, i) => (game.rings.best[i] ?? 999) <= c.gold))
      log.unlock(50);
    if (game.stats.aces) log.unlock(51);
    if (game.heists >= 3) log.unlock(52);
    if (game.stats.ghosts) log.unlock(53);
    if (game.heists === count) log.unlock(54);
    const { owned, done, rides } = game.estate;
    if (game.estate.home) log.unlock(55);
    if (owned.size === holdings.length) log.unlock(56);
    if (done.every((n) => n === 3)) log.unlock(57);
    if (rides >= 5) log.unlock(58);
    if (game.calls.every((n) => n >= 5)) log.unlock(59);
    if (game.won.size === sprints.length) log.unlock(60);
    if (game.leaps.done.size === 10) log.unlock(61);
    if (game.street.count >= 10) log.unlock(62);
    if (game.finished) log.unlock(63);
    if (game.skill.levels.some((l) => l >= 3)) log.unlock(64);
    if (game.skill.levels.every((l) => l === 5)) log.unlock(65);
    if (car && tuned(car.mods)) log.unlock(66);
    if (game.dragged === drags.length) log.unlock(67);
    if (drifts.every((m, i) => game.slides[i] >= m.points!)) log.unlock(68);
  }
  function hear() {
    if (!sound || !audio) return;
    if (game.storm.stage !== "none") {
      const { rain, gust, thunder, pan } = env.weather;
      audio.shower(rain, game.storm.power * gust);
      audio.storm(Math.floor(clock / 9) * 16, thunder, pan);
    } else audio.shower(0, 0);
    const { car } = game;
    audio.rev(
      car && !airborne(car) && !car.dead
        ? {
            // A heavy engine for tanks and boats, a bike for the jet ski.
            model:
              car.craft === "ski"
                ? 2
                : car.kind === "tank" || car.craft
                  ? 4
                  : car.model,
            v: car.v,
          }
        : undefined,
    );
    // One rotor is enough: the own one, or the closest.
    let near = 0,
      pitch = 26;
    for (const c of game.cars) {
      if (!airborne(c) || c.dead || !(c === car || c.driver)) continue;
      const n =
        c === car
          ? 1
          : 1 - hypot(c.x - camera.position.x, c.z - camera.position.z) / 150;
      if (n <= near) continue;
      near = n;
      pitch =
        c.craft === "cargo"
          ? 19
          : c.craft === "prop"
            ? 44 + c.v.speed * 0.5
            : c.craft === "jet"
              ? 70 + c.v.speed * 0.8
              : 26;
    }
    audio.hum(pitch + 3 * sin(clock * 9), near * 0.5);
    // Music from the club: clear inside, a dull beat out in the street.
    if (band) {
      const p = game.player,
        inside = plots[within(p.x, p.z)]?.name === "Blue Hour",
        d = hypot(p.x - club.floor.x, p.z - club.floor.z),
        loud = inside ? 0.55 : 0.34 * max(0, 1 - (d - 18) / 60),
        party = game.street.now?.kind === "party" ? game.street.now.at : null,
        near = party
          ? 0.4 * max(0, 1 - hypot(p.x - party.x, p.z - party.z) / 55)
          : 0,
        blue = d < 78 ? loud : 0;
      const radio = listening() && station < tunes.length,
        track = tunes[radio ? station : 0];
      if ((radio || blue > 0 || near > 0) && band.tune !== track)
        band.start(radio ? station : 0);
      // A speaker in the street sounds clearer than a wall with a club.
      // The music steps back for the news.
      if (radio) band.level(game.talk.air ? 0.07 : 0.3);
      else band.level(max(blue, near), inside || near > blue ? 0 : 0.72);
    }
    if (clock > wail) {
      wail = clock + 0.62;
      const unit = game.cars
        .filter((c) => c.driver === "police" && c.kind === "car" && c.crew)
        .map((c) => ({ c, heard: place(c.x, c.z, 130) }))
        .sort((a, b) => b.heard[0] - a.heard[0])[0];
      if (unit) audio.from("siren", Math.round(clock / 0.62), ...unit.heard);
    }
  }
  // One picture of the speed test.
  function test(ms: number) {
    if (trial!.done) return pause(true);
    if (trial!.fresh) {
      const s = trial!.scene;
      game.film.next(true);
      game.leave();
      clock = s.clock;
      game.place(s.x, s.z, "y" in s ? s.y : undefined);
      if ("drive" in s) {
        game.make({ x: s.x, z: s.z - 3.2, model: 0 });
        setTimeout(use, 300);
      }
      pitch = "y" in s ? -0.2 : -0.08;
    }
    // The roof may still be loading, so nobody falls off it.
    const at = trial!.scene;
    if ("y" in at)
      Object.assign(game.player, { x: at.x, z: at.z, y: at.y, vy: 0 });
    trial!.tick(ms, env.pending > 0);
  }
  let shown = 0;
  function frame(now: number) {
    const past = now - last,
      dt = min(0.12, past / 1000);
    last = now;
    if (!ready) {
      env.stream(game.player.x, game.player.z, low, true);
      ready = env.pending === 0;
      if (ready) {
        me.turn(yaw);
        mark();
        dirty = true;
        if (trial) pause(false);
      } else if (now - shown > 700) dirty = true;
    }
    if (held() && !paused) {
      if (!photo.active) return;
      const p = game.player;
      if (replay.open) {
        // A slow device shows all of it, only slower.
        const step = min(dt, 0.05);
        if (!game.reel.play(step)) {
          replay.ended();
          game.reel.again();
          reeled = 0;
        } else reeled += step;
        draw(step);
        return;
      }
      photo.move(
        dt,
        unit(axis("KeyW", "KeyS") + stick.movement.forward),
        unit(axis("KeyD", "KeyA") + stick.movement.right),
        axis("Space", "KeyC"),
        keys.has("ShiftLeft"),
        { x: p.x, y: p.y + 1.2, z: p.z },
        () => 0,
      );
      draw(0);
      return;
    }
    if (paused) {
      // The body may arrive after the scenery.
      if (me.ready && !me.body.visible && !game.car && ready) dirty = true;
      if (!dirty) return;
      dirty = false;
      shown = now;
      draw(0);
      return;
    }
    if (trial) test(past);
    pair.listen(pads.id);
    rest = min(0.12, rest + dt);
    while (rest >= 1 / 60) {
      update(1 / 60);
      keys.seen();
      rest -= 1 / 60;
    }
    effects();
    // Before drawing: a new size erases the picture.
    if (budget.sample(dt)) resize();
    const goal = draw(dt);
    panels(goal, dt);
    if (!trial) medals();
    hear();
    if (game.changed()) store();
  }
  resize();
  mark();
  function halt(text: string) {
    broken = true;
    trouble(host, text);
    pause(true);
  }
  guard(canvas, signal, () =>
    halt("The graphics card dropped the game. Your progress is saved."),
  );
  renderer.setAnimationLoop(
    steady(frame, () => halt("Something went wrong. Your progress is saved.")),
  );
  // For tests and pictures.
  Object.assign(window, {
    heat: {
      get game() {
        return game;
      },
      pair,
      view(y: number, p = pitch) {
        yaw = y;
        pitch = p;
        still = 0;
        me.turn(y);
      },
      get clock() {
        return clock;
      },
      set clock(t: number) {
        clock = t;
      },
      info: () => ({
        ready,
        paused,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        ...renderer.info.memory,
        bodies: folk.ready,
        yaw,
        pitch,
        camera: camera.position.toArray(),
      }),
    },
  });
  return () => {
    renderer.setAnimationLoop(null);
    if (began) store();
    abort.abort();
    audio?.close();
    band?.dispose();
    folk.dispose();
    me.dispose();
    smoke.dispose();
    fort.dispose();
    quarters.dispose();
    island.dispose();
    gaol.dispose();
    gale.dispose();
    outside.dispose();
    posters.dispose();
    rival.dispose();
    replay.dispose();
    hush();
    halls.dispose();
    rooms.dispose();
    chart.dispose();
    photo.dispose();
    wakes.dispose();
    env.dispose();
    screen.dispose();
    renderer.dispose();
    canvas.remove();
    shop.replaceChildren();
    meters.replaceChildren();
  };
}
