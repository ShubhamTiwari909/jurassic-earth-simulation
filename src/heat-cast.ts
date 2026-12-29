// People and vehicles of Crosstown Heat. Pools follow the lists of the rules.
import * as T from "three";
import { dance } from "./moves";
import { rescue } from "./rescue";
import { sitters } from "./sitters";
import { craftModel } from "./craft-model";
import { helicopter, jeep, tank, van, type Machine } from "./army";
import { model as gunModel, muzzles } from "./arsenal";
import { model } from "./assets";
import { rig, type Rig } from "./avatar";
import { batter } from "./chase-view";
import { outfits } from "./chase-map";
import { dresser } from "./outfit";
import { mesher, satin } from "./bodywork";
import { models as sizes, wheelRadius } from "./driving";
import type { RoadUser } from "./fleet";
import { bat, fists, grenade, knife, minigun, sticky, twins } from "./gear";
import { factions } from "./gangs";
import { carried, moves, muzzle } from "./heat-arms";
import type { Car, Game, Person, Role } from "./heat";
import { heading } from "./maneuvers";
import { parachute } from "./sports-view";
import { build, underglow } from "./vehicles";
import { plates } from "./mods";
import { glows } from "./tuning";

const { PI, sin, cos, min, max } = Math;
const ease = (t: number) => {
  t = min(1, max(0, t));
  return t * t * (3 - 2 * t);
};
const wrap = (a: number) => Math.atan2(sin(a), cos(a));
// Clothes by material name. Uniforms are the same for everyone in them.
const uniforms: Record<
  Exclude<Role, "civil" | "gang">,
  Record<string, number>
> = {
  police: { Purple: 0x1b2a4c, White: 0x2f4a80, LightBlue: 0x121a2b },
  army: {
    Green: 0x4d5836,
    LightGreen: 0x626d47,
    Brown: 0x4b4c33,
    Brown2: 0x35321f,
    Gold: 0x2c2c22,
  },
  crew: { Purple: 0x5e1c25, White: 0x222226, LightBlue: 0x1a1a1d },
};
// Black gear of a special unit.
const special = { Purple: 0x15181d, White: 0x23282f, LightBlue: 0x101216 };
const plainly = { police: 0x24386a, army: 0x55603c, crew: 0x5e1c25 };
// Gangs wear their colours over two different figures.
const colours = factions.map(({ clothes: [top, extra, legs] }) => ({
  commuter: { Purple: top, White: extra, LightBlue: legs },
  local: { White: top, Orange: extra, Grey: legs, Brown: 0x26211d },
}));
// The second player is easy to find in a crowd.
const second = {
  Purple: 0xe07b1a,
  White: 0xf2eee4,
  LightBlue: 0x27323f,
  Orange: 0xe07b1a,
  Grey: 0x27323f,
  Brown: 0x26211d,
};
const inmate = {
  Purple: 0xd9682a,
  White: 0xe07a38,
  LightBlue: 0xc95a20,
  Orange: 0xd9682a,
  Grey: 0xc95a20,
  Brown: 0x26211d,
};
function dress(q: Person, name: string): Record<string, number> | undefined {
  // Orange, for those who live on Cormorant Rock.
  if (q.role === "civil") return q.tag === "rock" ? inmate : undefined;
  if (q.guest) return second;
  if (q.elite) return special;
  if (q.role !== "gang") return uniforms[q.role];
  return colours[q.gang ?? 0][name === "local" ? "local" : "commuter"];
}
const shirts = [
  0x2f6f8f, 0xb8553a, 0x4f7a4a, 0xc9a24a, 0x6b4f86, 0xd8d3c6, 0x35404a,
  0xa83f5c,
];
const skins = [0xb57550, 0xf5b68b, 0x89523c, 0xe5a17a];

// Puts both hands on a gun and places it in front of the chest.
function holder() {
  const at = new T.Vector3(),
    grip = new T.Vector3(),
    fore = new T.Vector3(),
    elbow = new T.Vector3();
  return (
    a: Rig,
    gun: T.Object3D,
    id: number,
    o: { x: number; y: number; z: number; yaw: number },
    // How far the gun is up, from 0 at rest to 1 along the sights.
    raise: number,
    pitch: number,
    kick = 0,
  ) => {
    const s = sin(o.yaw),
      c = cos(o.yaw),
      small = id === 0 || id === grenade || id === sticky,
      tube = id === 7,
      ahead = (small ? 0.24 + 0.24 * raise : 0.16 + 0.1 * raise) - kick * 0.05,
      side = tube ? 0.17 : 0.13 - 0.05 * raise,
      high = tube ? 1.42 : 1.02 + 0.36 * raise;
    at.set(
      o.x - s * ahead + c * side,
      o.y + high + sin(pitch) * ahead * raise,
      o.z - c * ahead - s * side,
    );
    gun.position.copy(at);
    gun.rotation.set(
      tube ? pitch : pitch * raise - (1 - raise) * 0.62 + kick * 0.1,
      o.yaw + (1 - raise) * (small ? 0 : 0.5),
      0,
      "YXZ",
    );
    gun.updateMatrixWorld(true);
    grip.set(0, -0.03, 0.02).applyMatrix4(gun.matrixWorld);
    a.hold(1, grip, elbow.set(c * 0.6 + s * 0.2, -1, -s * 0.6 + c * 0.2));
    if (id === grenade || id === sticky) return;
    fore
      .set(small ? -0.03 : 0, small ? -0.05 : -0.01, small ? 0.02 : -0.3)
      .applyMatrix4(gun.matrixWorld);
    a.hold(0, fore, elbow.set(-c * 0.6 + s * 0.2, -1, s * 0.6 + c * 0.2));
  };
}
function hats() {
  const cap = mesher(),
    helmet = mesher(),
    beanie = mesher(),
    scarf = mesher(),
    visor = mesher(),
    knit = mesher(),
    felt = mesher(),
    own = mesher();
  // One hat for every gang: a headscarf, a sun visor, a docker's cap, felt.
  const tone = factions.map((g) => g.hat);
  scarf.add(
    new T.SphereGeometry(0.123, 18, 10, 0, PI * 2, 0, PI * 0.5),
    tone[0],
    [0, -0.045, 0],
  );
  scarf.box(0, -0.05, -0.135, 0.07, 0.05, 0.06, tone[0], 0.4);
  scarf.box(0.02, -0.11, -0.15, 0.035, 0.12, 0.02, tone[0], 0.3);
  visor.add(
    new T.CylinderGeometry(0.124, 0.12, 0.045, 18, 1, true),
    tone[1],
    [0, -0.045, 0],
  );
  visor.box(0, -0.055, 0.15, 0.2, 0.012, 0.12, 0xf0e2b8, 0.16);
  knit.add(
    new T.SphereGeometry(0.124, 18, 10, 0, PI * 2, 0, PI * 0.52),
    tone[2],
    [0, -0.04, 0],
  );
  knit.add(
    new T.CylinderGeometry(0.129, 0.126, 0.05, 18, 1, true),
    0x9c6c12,
    [0, -0.055, 0],
  );
  felt.add(new T.CylinderGeometry(0.1, 0.122, 0.12, 20), tone[3], [0, 0.01, 0]);
  felt.add(
    new T.CylinderGeometry(0.2, 0.2, 0.014, 26),
    tone[3],
    [0, -0.052, 0],
  );
  felt.add(
    new T.CylinderGeometry(0.1235, 0.1245, 0.03, 20, 1, true),
    0xd9c07a,
    [0, -0.034, 0],
  );
  cap.add(new T.CylinderGeometry(0.128, 0.112, 0.075, 18), 0x15203a, [0, 0, 0]);
  cap.add(
    new T.CylinderGeometry(0.114, 0.114, 0.03, 18),
    0x0b0f18,
    [0, -0.045, 0],
  );
  cap.box(0, -0.052, 0.125, 0.17, 0.014, 0.095, 0x0b0f18, 0.2);
  cap.box(0, 0.0, 0.119, 0.045, 0.045, 0.012, 0xd9c46a);
  helmet.add(
    new T.SphereGeometry(0.142, 20, 12, 0, PI * 2, 0, PI * 0.56),
    0x4b5536,
    [0, -0.055, 0],
    [0, 0, 0],
    [1, 1.02, 1.13],
  );
  helmet.add(
    new T.CylinderGeometry(0.15, 0.156, 0.02, 20),
    0x3a4229,
    [0, -0.075, 0.004],
  );
  beanie.add(
    new T.SphereGeometry(0.121, 18, 10, 0, PI * 2, 0, PI * 0.55),
    0x18181b,
    [0, -0.05, 0],
  );
  const skin = satin();
  // The player's own people wear a flat cap.
  own.add(
    new T.SphereGeometry(0.128, 18, 10, 0, PI * 2, 0, PI * 0.42),
    tone[4],
    [0, -0.04, 0.012],
  );
  own.box(0, -0.03, 0.13, 0.17, 0.016, 0.09, tone[4], 0.24);
  return [cap, helmet, beanie, scarf, visor, knit, felt, own].map((m) =>
    m.finish(skin),
  );
}
export function cast(scene: T.Scene, plain: T.Material) {
  type Actor = {
    root: T.Object3D;
    animate: Rig;
    name: string;
    fabric: T.MeshStandardMaterial[];
    nextPose: number;
    who?: number;
    hats: T.Object3D[];
    guns: T.Object3D[];
    lie: number;
  };
  const pool: Actor[] = [],
    molds = hats(),
    aim = holder(),
    most = 12,
    asked: Record<string, number> = { commuter: 0, local: 0, explorer: 0 };
  let closed = false,
    loading = 0;
  function request(name: string) {
    // One at a time. Most crowds are of one kind.
    if (loading > 2 || asked[name] >= (name === "local" ? 5 : 9)) return;
    asked[name]++;
    loading++;
    model(name)
      .then(({ root }) => {
        loading--;
        if (closed) return;
        const fabric: T.MeshStandardMaterial[] = [];
        root.traverse((m) => {
          if (!(m instanceof T.Mesh)) return;
          if (/^(Eye|Hair|Eyebrows)/.test(m.material.name)) return;
          m.material = m.material.clone();
          m.material.userData.own = m.material.color.getHex();
          m.material.userData.leg = /Legs/.test(m.parent!.name + m.name);
          fabric.push(m.material);
        });
        const a: Actor = {
          root,
          animate: rig(root),
          name,
          fabric,
          nextPose: 0,
          hats: molds.map((m) => m.clone()),
          guns: [0, 1].map((i) => gunModel(i, plain)),
          lie: 0,
        };
        // Hats stay with the head bone from here on.
        const head = root.getObjectByName("Head");
        root.updateMatrixWorld(true);
        if (head) {
          const top = new T.Vector3().setFromMatrixPosition(head.matrixWorld);
          for (const h of a.hats) {
            h.position.set(top.x, top.y + 0.2, top.z + 0.01);
            h.updateMatrixWorld(true);
            head.attach(h);
          }
        }
        for (const o of [...a.hats, ...a.guns]) o.visible = false;
        scene.add(root, ...a.guns);
        root.visible = false;
        pool.push(a);
      })
      .catch(() => loading--);
  }
  const look = (q: Person) =>
    q.role === "army"
      ? "explorer"
      : (q.role === "civil" || q.role === "gang") && q.id % 2
        ? "local"
        : "commuter";
  // Everyone else shares one simple figure.
  const figure = mesher();
  figure.add(new T.CapsuleGeometry(0.19, 0.42, 4, 10), 0xffffff, [0, 1.17, 0]);
  for (const s of [-1, 1]) {
    figure.add(new T.CapsuleGeometry(0.085, 0.66, 3, 8), 0x555a63, [
      s * 0.1,
      0.44,
      0,
    ]);
    figure.add(new T.CapsuleGeometry(0.055, 0.5, 3, 8), 0xe8e8e8, [
      s * 0.26,
      1.12,
      0,
    ]);
  }
  figure.add(new T.SphereGeometry(0.115, 12, 10), 0xd59b76, [0, 1.64, 0]);
  const shape = figure.finish(satin()),
    crowd = new T.InstancedMesh(shape.geometry, shape.material, 64),
    o = new T.Object3D(),
    ink = new T.Color();
  crowd.frustumCulled = false;
  crowd.castShadow = true;
  crowd.count = 0;
  scene.add(crowd);
  function simple(q: Person) {
    if (crowd.count >= 64) return;
    const lie = q.state === "down" ? ease(q.age / 0.5) : 0;
    o.position.set(q.x, q.y + lie * 0.16, q.z);
    o.rotation.set((-lie * PI) / 2, q.yaw + PI, 0, "YXZ");
    o.updateMatrix();
    crowd.setMatrixAt(crowd.count, o.matrix);
    crowd.setColorAt(
      crowd.count++,
      ink.setHex(
        q.role === "civil"
          ? shirts[q.id % shirts.length]
          : q.role === "gang"
            ? factions[q.gang ?? 0].clothes[0]
            : plainly[q.role],
      ),
    );
  }
  return {
    get ready() {
      return pool.length;
    },
    muzzle(q: Person, out: T.Vector3) {
      const a = pool.find((a) => a.who === q.id),
        rifle = q.role === "army" || q.elite ? 1 : 0,
        gun = a?.guns[rifle];
      if (!gun?.visible) return false;
      const [z, y] = muzzles[rifle];
      out.set(0, y, -z).applyMatrix4(gun.matrixWorld);
      return true;
    },
    draw(
      list: Person[],
      p: { x: number; y: number; z: number },
      t: number,
      dt: number,
      low: boolean,
      // Beats of the music, for those who dance.
      beat = t * 2,
      // Where a second player looks from.
      also?: { x: number; z: number },
    ) {
      const limit = low ? 6 : most;
      const near = list
        .map((q) => ({
          q,
          d: Math.min(
            Math.hypot(q.x - p.x, q.z - p.z),
            also ? Math.hypot(q.x - also.x, q.z - also.z) : Infinity,
          ),
        }))
        .filter(({ d }) => d < (low ? 80 : 130))
        .sort((a, b) => a.d - b.d);
      const rich = new Set(
          near
            .filter(({ d }) => d < 55)
            .slice(0, limit)
            .map(({ q }) => q.id),
        ),
        free: Actor[] = [];
      for (const a of pool)
        if (a.who === undefined || !rich.has(a.who)) {
          a.who = undefined;
          a.root.visible = false;
          for (const g of a.guns) g.visible = false;
          free.push(a);
        }
      crowd.count = 0;
      for (const { q, d } of near) {
        const name = look(q),
          uniform = dress(q, name);
        let a = rich.has(q.id) ? pool.find((a) => a.who === q.id) : undefined;
        if (!a && rich.has(q.id)) {
          const i = free.findIndex((a) => a.name === name);
          if (i < 0) request(name);
          else [a] = free.splice(i, 1);
          if (!a) {
            simple(q);
            continue;
          }
          a.who = q.id;
          a.lie = q.state === "down" || q.act === "lie" ? 1 : 0;
          a.fabric.forEach((m, i) => {
            const tone = uniform
              ? uniform[m.name]
              : ["Purple", "LightBlue", "Orange", "Grey"].includes(m.name)
                ? shirts[(q.id + i * 3) % shirts.length]
                : undefined;
            m.color.setHex(
              m.name === "Skin"
                ? // Long trousers for people on duty.
                  uniform && m.userData.leg
                  ? (uniform.LightBlue ?? uniform.Grey ?? skins[0])
                  : skins[(q.id >> 1) % 4]
                : (tone ?? m.userData.own),
            );
          });
          const hat = {
            civil: -1,
            police: q.elite ? 1 : 0,
            army: 1,
            crew: 2,
            gang: q.guest ? -1 : 3 + (q.gang ?? 0),
          }[q.role];
          a.hats.forEach((h, i) => (h.visible = i === hat));
          a.root.scale.setScalar(0.95 + (q.id % 7) * 0.012);
        }
        if (!a) {
          simple(q);
          continue;
        }
        const { root, animate, guns } = a;
        root.visible = true;
        // Falls take half a second. Getting up takes a little longer.
        const down = q.state === "down" || q.act === "lie";
        a.lie = down ? min(1, a.lie + dt * 2.2) : max(0, a.lie - dt * 1.3);
        const lie = ease(a.lie),
          onBack = q.id % 3 > 0;
        root.position.set(q.x, q.y + lie * 0.13, q.z);
        root.rotation.set(
          (((onBack ? -1 : 1) * lie * PI) / 2) * 0.98,
          q.yaw + PI,
          0,
          "YXZ",
        );
        const armed = uniform && !down && a.lie < 0.1,
          id = q.role === "army" || q.long ? 1 : 0,
          shown = armed && (id === 1 || q.aim > 0.05);
        guns.forEach((g, i) => (g.visible = !!shown && i === id));
        // Joints of distant people move at a lower rate.
        if (d > 14 && !shown && t < a.nextPose && a.nextPose - t < 0.1)
          continue;
        a.nextPose = t + (d > 14 ? 1 / 20 : 0);
        if (q.act === "dance" && !down && q.speed < 0.2 && lie < 0.05) {
          a.root.position.y = q.y;
          dance(animate, a.root, beat, q.id);
          continue;
        }
        animate(q.phase, q.speed, 0, lie > 0.05, t + q.id, down ? 0.2 : 0);
        // One arm up, for a cab or anybody else with a seat.
        if ((q.act === "wave" || (q.awe ?? 0) > 0) && !down) {
          animate.set("UpperArmL", 0, 0, -2.5 + 0.28 * Math.sin(t * 7 + q.id));
          animate.set("LowerArmL", 0, 0, -0.3 + 0.35 * Math.sin(t * 7 + 1));
        }
        if (down) {
          for (const s of [-1, 1]) {
            const side = s > 0 ? "L" : "R";
            animate.set(
              "UpperArm" + side,
              -0.2,
              0,
              -s * (0.55 + (q.id % 5) * 0.1),
            );
            animate.set(
              "UpperLeg" + side,
              -0.12 - (s > 0 ? 0.35 : 0),
              0,
              s * 0.12,
            );
            animate.set("LowerLeg" + side, s > 0 ? 0.7 : 0.15, 0, 0);
          }
        }
        if (shown) {
          root.updateMatrixWorld(true);
          const high = q.y + 1.35;
          aim(
            animate,
            guns[id],
            id,
            { x: q.x, y: q.y, z: q.z, yaw: q.yaw },
            ease(q.aim),
            (q.look ?? Math.atan2(p.y + 1.2 - high, max(2, d))) * q.aim,
          );
        }
      }
      crowd.instanceMatrix.needsUpdate = true;
      if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
    },
    dispose() {
      closed = true;
      for (const a of pool)
        a.root.traverse((m) => {
          if (m instanceof T.SkinnedMesh) m.skeleton.dispose();
        });
      crowd.dispose();
    },
  };
}
// The player's own body.
export function hero(scene: T.Scene, plain: T.Material) {
  const body = new T.Group(),
    aim = holder(),
    guns = carried(scene, plain),
    move = moves();
  scene.add(body);
  let a: Rig | undefined,
    cloth: ReturnType<typeof dresser> | undefined,
    worn = -1,
    closed = false,
    wing: ReturnType<typeof parachute> | undefined,
    face = 0,
    up = 0,
    open = 0,
    lie = 0,
    kick = 0,
    hot = 0;
  void model("explorer")
    .then(({ root }) => {
      if (closed) return;
      cloth = dresser(root);
      a = rig(root);
      body.add(root);
    })
    .catch(() => {});
  return {
    body,
    get ready() {
      return !!a;
    },
    // Snaps to a direction after a jump to another place.
    turn(yaw: number) {
      face = yaw;
    },
    fired(k: number) {
      kick = min(1, kick + k);
      hot = 1.6;
    },
    muzzle(id: number, out: T.Vector3, left = false) {
      const g = guns.shown(id, id === twins && left);
      if (!g || !body.visible) return false;
      const [z, y] = muzzle(id);
      out.set(0, y, -z).applyMatrix4(g.matrixWorld);
      return true;
    },
    draw(
      game: Game,
      t: number,
      dt: number,
      way: { x: number; z: number },
      firing: boolean,
    ) {
      const p = game.player;
      if (cloth && worn !== game.outfit)
        cloth.wear(outfits[(worn = game.outfit)].look);
      body.visible = !!a && !game.car;
      guns.hide();
      kick = max(0, kick - dt * 7);
      hot = firing ? 1.6 : max(0, hot - dt);
      const { swing, grab, roll } = game.ring,
        armed =
          !p.canopy &&
          !game.down &&
          !roll &&
          (p.aiming || hot > 0 || !!grab || !!swing);
      // Walk where the feet go. Turn to the view with a raised gun.
      const to = armed || p.canopy ? p.yaw : Math.atan2(-way.x, -way.z);
      if (armed || p.canopy || p.speed > 0.4)
        face += wrap(to - face) * min(1, dt * (armed ? 16 : 9));
      up += ((armed ? 1 : 0) - up) * min(1, dt * 13);
      lie = game.down?.kind === "out" ? min(1, lie + dt * 2) : 0;
      if (wing) wing.root.visible = false;
      if (!a || !body.visible) return;
      const crouch = p.crouch ? 1 : 0,
        air = Math.abs(p.vy) > 1.5;
      body.position.set(p.x, p.y - crouch * 0.24 + ease(lie) * 0.13, p.z);
      body.rotation.set((-ease(lie) * PI) / 2, face + PI, 0, "YXZ");
      a(
        p.phase,
        p.speed,
        crouch,
        air,
        t,
        p.canopy ? 2.5 : game.down?.kind === "caught" ? 2.3 : 0,
      );
      if (p.swim) {
        // Face down at the surface, one arm after the other.
        body.position.y = p.y + 1.02 + 0.04 * sin(t * 2);
        body.rotation.set(1.36, face + PI, 0.12 * sin(p.phase), "YXZ");
        for (const s of [0, 1]) {
          const turn = p.phase + s * PI,
            side = s ? "R" : "L";
          a.set(
            "UpperArm" + side,
            -PI + 1.5 * sin(turn),
            0,
            0.2 * (s ? 1 : -1),
          );
          a.set("LowerArm" + side, -0.5 - 0.5 * cos(turn), 0, 0);
          a.set("UpperLeg" + side, 0.24 * sin(t * 7 + s * PI), 0, 0);
          a.set("LowerLeg" + side, 0.25, 0, 0);
        }
        return;
      }
      if (roll) {
        const way = Math.atan2(-roll.x, -roll.z);
        face = way;
        move.tumble(body, { x: p.x, y: p.y, z: p.z, yaw: way }, roll.age);
        for (const s of ["L", "R"]) {
          a.set("UpperLeg" + s, -1.9, 0, 0);
          a.set("LowerLeg" + s, 2.1, 0, 0);
        }
        move.tuck(a, body);
        return;
      }
      body.updateMatrixWorld(true);
      if (p.canopy) {
        open = min(1, open + dt * 1.4);
        wing ??= parachute();
        if (!wing.root.parent) scene.add(wing.root);
        wing.root.visible = true;
        wing.root.position.set(p.x, p.y + 1.45, p.z);
        wing.root.rotation.set(0, face, 0);
        wing.shape(ease(open), 0.1, t);
        return;
      }
      open = 0;
      if (game.down || air) return;
      const id = p.gun,
        stand = { x: p.x, y: p.y - crouch * 0.42, z: p.z, yaw: face };
      if (grab) return move.seize(a, stand, grab.q, grab.age);
      if (id === fists)
        return move.melee(a, undefined, id, stand, swing, ease(up));
      // A small gun stays in its holster until it is needed.
      if ([0, grenade, sticky, twins].includes(id) && up < 0.06) return;
      const gun = guns.get(id, game.kit);
      gun.visible = true;
      if (id === bat || id === knife)
        return move.melee(a, gun, id, stand, swing, ease(up));
      if (id === minigun)
        return move.heavy(a, gun, stand, p.pitch, game.spin, dt);
      if (id === twins) {
        const other = guns.get(id, game.kit, true);
        other.visible = true;
        return move.pair(
          a,
          [other, gun],
          stand,
          ease(up),
          p.pitch,
          kick,
          game.left,
        );
      }
      aim(a, gun, id, stand, ease(up), p.pitch, kick);
    },
    dispose() {
      closed = true;
      body.traverse((m) => {
        if (m instanceof T.SkinnedMesh) m.skeleton.dispose();
      });
    },
  };
}
// A number plate of one's own, at the tail and at the nose.
const pressed = new Map<number, T.Material>();
function nameplate(model: number, plate: number) {
  let paint = pressed.get(plate);
  if (!paint) {
    const c = document.createElement("canvas"),
      q = c.getContext("2d")!;
    [c.width, c.height] = [256, 72];
    q.fillStyle = "#f3f0df";
    q.fillRect(0, 0, 256, 72);
    q.strokeStyle = q.fillStyle = "#1d3f6e";
    q.lineWidth = 6;
    q.strokeRect(5, 5, 246, 62);
    q.font = "800 46px system-ui, sans-serif";
    q.textAlign = "center";
    q.fillText(plates[plate], 128, 53, 226);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    pressed.set(
      plate,
      (paint = new T.MeshStandardMaterial({ map, roughness: 0.55 })),
    );
  }
  const root = new T.Group();
  for (const end of [1, -1]) {
    const m = new T.Mesh(sign, paint);
    m.position.set(0, end > 0 ? 0.56 : 0.4, end * (sizes[model].d / 2 + 0.02));
    if (end < 0) m.rotation.y = PI;
    root.add(m);
  }
  return root;
}
const sign = new T.PlaneGeometry(0.56, 0.158);
export function motors(scene: T.Scene) {
  type Built = ReturnType<typeof build>;
  const cars = new Map<string, { rig: Built; used: boolean }[]>(),
    army = new Map<string, { rig: Machine; used: boolean }[]>(),
    inside = sitters(scene);
  function borrow<R extends { root: T.Object3D }>(
    pools: Map<string, { rig: R; used: boolean }[]>,
    key: string,
    make: () => R,
  ) {
    let pool = pools.get(key);
    if (!pool) pools.set(key, (pool = []));
    let slot = pool.find((s) => !s.used);
    if (!slot) {
      slot = { rig: make(), used: false };
      scene.add(slot.rig.root);
      pool.push(slot);
    }
    slot.used = slot.rig.root.visible = true;
    return slot.rig;
  }
  // How far away people in cars still show, and who rides with the player.
  let sharp = 45,
    along: number[] = [];
  const drivers = new WeakMap<object, number>();
  function wheeled(c: Car | RoadUser, d: number, mine: boolean, t: number) {
    const own = "kind" in c,
      wreck = own && c.dead,
      paint = wreck ? 0x151311 : own ? c.paint : undefined,
      // Fresh, dented, battered, or nearly gone.
      worse =
        !own || c.model === 2 || c.model === 3
          ? 0
          : wreck
            ? 3
            : c.hp < 60
              ? 3
              : c.hp < 115
                ? 2
                : c.hp < 175
                  ? 1
                  : 0,
      glow = (own && !wreck && c.mods?.glow) || 0,
      plate = (own && !wreck && c.mods?.plate) || 0,
      key = [c.model, paint ?? "", worse, glow, plate].join(":"),
      rig = borrow(cars, key, () => {
        const rig = build(c.model, paint);
        if (glow) rig.root.add(underglow(c.model, glows[glow].color));
        if (plate) rig.body.add(nameplate(c.model, plate));
        if (worse) batter(rig.body, worse, sizes[c.model].w, sizes[c.model].d);
        return rig;
      }),
      { root, body, wheels } = rig;
    root.position.set(c.x, own ? c.y : 0, c.z);
    root.rotation.set(
      own ? (c.tilt ?? 0) : 0,
      own ? c.yaw : (c.yaw ?? heading(c)),
      own ? (c.roll ?? 0) : 0,
      "YXZ",
    );
    const v = own ? c.v : undefined;
    rig.detail(
      d,
      own ? v!.speed * v!.acceleration < -2 : !!(c as RoadUser).braking,
    );
    rig.jet.visible = mine && !!v?.boosting;
    if (rig.rider) rig.rider.visible = own ? mine || c.crew > 0 : true;
    const lit =
      own &&
      ((c.driver === "police" && (c.crew > 0 || c.hold)) || c.tag === "duty");
    rig.beacons.forEach(
      (m, i) => (m.visible = !!lit && (t * 2.6 + i * 0.5) % 1 < 0.5),
    );
    // A car with a burst tyre hangs to that side.
    const flat = (own && c.flat) || 0;
    body.rotation.set(v?.pitch ?? 0, 0, (v?.lean ?? 0) - flat * 0.035);
    body.position.y = wreck ? -0.09 : flat ? -0.03 : 0;
    if (wheels.length === 4)
      wheels.forEach((w) =>
        w.scale.setScalar(
          flat && w.position.z < 0 && Math.sign(w.position.x) === flat
            ? 0.86
            : 1,
        ),
      );
    if (!wreck && d < sharp) {
      let id = own ? c.id : drivers.get(c);
      if (id === undefined) drivers.set(c, (id = Math.floor(c.x * 7 + c.z)));
      if (!own || mine || c.crew > 0) inside.add(body, c.model, 0, id);
      for (const n of own ? (mine ? along : c.crew > 1 ? [1] : []) : [])
        inside.add(body, c.model, n, id + n * 5);
    }
    const roll = v
      ? v.spin
      : -(((c as RoadUser).vertical ? c.z : c.x) / wheelRadius(c.model));
    for (const w of wheels) w.rotation.x = roll;
  }
  function machine(c: Car, mine: boolean, t: number, dt: number) {
    const police = c.driver === "police",
      rig = borrow(
        army,
        (c.craft ?? c.livery ?? (c.van ? "van" : c.kind)) + (police ? "p" : ""),
        () =>
          c.craft
            ? craftModel(c.craft)
            : c.livery
              ? rescue(c.livery)
              : c.van
                ? van()
                : c.kind === "tank"
                  ? tank()
                  : c.kind === "jeep"
                    ? jeep()
                    : helicopter(police),
      ),
      { root, body, top } = rig;
    root.position.set(c.x, c.y, c.z);
    root.rotation.set(c.tilt ?? 0, c.yaw, c.roll ?? 0, "YXZ");
    body.rotation.set(c.v.pitch, 0, c.v.lean);
    if (rig.rider) rig.rider.visible = !c.dead && (mine || c.crew > 0);
    if (c.craft === "patrol")
      top.children.forEach(
        (m, i) =>
          (m.visible = !c.dead && c.crew > 0 && (t * 2.6 + i * 0.5) % 1 < 0.5),
      );
    if (c.kind === "plane") {
      const running = !c.dead && (mine || c.crew > 0 || c.v.speed > 1);
      root.children[0].visible = c.y < 0.3;
      if (c.craft === "prop") {
        top.getObjectByName("blur")!.visible = running;
        if (running) top.rotation.z += dt * 31;
      } else {
        rig.wheels[0].visible = c.y < 7 || c.v.speed < 30;
        // The flames grow with the speed.
        top.visible = running && c.v.speed > 4;
        top.scale.set(
          1,
          1,
          0.3 + c.v.speed / 90 + 0.12 * Math.sin(t * 50 + c.id),
        );
      }
    }
    if (c.kind === "tank") top.rotation.y = c.turret - c.yaw;
    if (c.kind === "jeep" || c.van || c.livery)
      for (const w of rig.wheels) w.rotation.x = c.v.spin;
    if (c.van || c.livery)
      top.children.forEach(
        (m, i) =>
          (m.visible =
            !c.dead &&
            // Quiet while it waits at its place.
            (!!c.van || c.tag === "duty") &&
            (t * 2.6 + i * 0.5) % 1 < 0.5),
      );
    if (c.kind === "heli") {
      const turning = !c.dead && (mine || !!c.driver || c.y > 0.6);
      // The dark patch belongs to the ground, not to the sky.
      root.children[0].visible = c.y < 0.3;
      top.getObjectByName("blur")!.visible = turning;
      if (turning) {
        top.rotation.y = (t * 23) % (PI * 2);
        if (c.craft) rig.tail!.rotation.y = -top.rotation.y;
        else rig.tail!.rotation.x += dt * 38;
      }
    }
  }
  return {
    draw(
      game: Game,
      t: number,
      dt: number,
      low: boolean,
      // How far away vehicles still show.
      reach: number,
    ) {
      sharp = low ? 22 : 45;
      inside.clear();
      // The crew sits still until somebody leans out, a guest sits behind.
      along = game.people
        // The driver of another car has seat 0.
        .filter((q) => q.seat && q.aim <= 0.05)
        .map((q) => q.seat!);
      if (game.stage()?.alight && !along.includes(3)) along.push(3);
      for (const pools of [cars, army])
        for (const pool of pools.values())
          for (const s of pool as { used: boolean }[]) s.used = false;
      const p = game.player,
        also = game.friend.body ?? p,
        list = [...game.cars, ...game.traffic]
          .map((c) => ({
            c,
            d: Math.min(
              Math.hypot(c.x - p.x, c.z - p.z),
              Math.hypot(c.x - also.x, c.z - also.z),
            ),
          }))
          .filter(({ c, d }) => c === game.car || d < reach)
          .sort((a, b) => a.d - b.d)
          .slice(0, low ? 16 : 34);
      for (const { c, d } of list) {
        const mine = c === game.car;
        if ("kind" in c && (c.kind !== "car" || c.van || c.livery))
          machine(c, mine, t, dt);
        else wheeled(c, d, mine, t);
      }
      for (const pools of [cars, army])
        for (const pool of pools.values())
          for (const s of pool) if (!s.used) s.rig.root.visible = false;
      inside.show();
    },
  };
}
