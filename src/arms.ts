import * as T from "three";
import {
  arm,
  hand,
  material,
  model,
  muzzles,
  studio,
  type Rig,
} from "./arsenal";
import { crossbow, grenade, rocket, shotgun, weapons } from "./outbreak";

const ease = (u: number) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};
// Rises from 0 at `a` to 1 at `b`, and back to 0 from `c` to `d`.
const pulse = (u: number, a: number, b: number, c: number, d: number) =>
  ease((u - a) / (b - a)) * (1 - ease((u - c) / (d - c)));
type Pose = [number, number, number, number, number, number];
// How each gun is held: hip and sight positions of the grip as seen by the
// eye, the left hand on the gun, and where the magazine goes when it drops.
const holds: {
  hip: [number, number, number];
  sight: [number, number, number];
  left: Pose;
  drop: [number, number, number];
}[] = [
  {
    hip: [0.095, -0.135, -0.33],
    sight: [0, -0.0885, -0.34],
    left: [-0.002, -0.022, -0.006, 0, 0.12, 0],
    drop: [0, -0.3, 0.06],
  },
  {
    hip: [0.11, -0.17, -0.25],
    sight: [0, -0.127, -0.17],
    left: [0, 0.048, -0.31, -1.571, 0, 1.25],
    drop: [0, -0.3, 0],
  },
  {
    hip: [0.115, -0.16, -0.25],
    sight: [0, -0.104, -0.2],
    left: [0, 0.03, -0.3, -1.571, 0, 1.25],
    drop: [-0.06, -0.2, 0.05],
  },
  {
    hip: [0.115, -0.17, -0.24],
    sight: [0, -0.122, -0.16],
    left: [0, 0.03, -0.3, -1.571, 0, 1.25],
    drop: [0, -0.3, 0],
  },
  {
    hip: [0.1, -0.165, -0.3],
    sight: [0, -0.112, -0.24],
    left: [0, 0.042, -0.15, -1.571, 0, 1.25],
    drop: [0, -0.32, 0.06],
  },
  {
    hip: [0.13, -0.2, -0.24],
    sight: [0, -0.165, -0.24],
    left: [0, 0.045, -0.36, -1.571, 0, 1.25],
    drop: [-0.05, -0.34, 0],
  },
  {
    hip: [0.13, -0.12, -0.33],
    sight: [0.1, -0.12, -0.42],
    left: [-0.2, -0.25, 0.1, -0.4, 0, 0],
    drop: [0, 0, 0],
  },
  {
    hip: [0.18, -0.18, -0.32],
    sight: [0.02, -0.175, -0.25],
    left: [0, -0.005, -0.206, 0, 0.1, 0],
    drop: [-0.12, -0.3, -0.35],
  },
  {
    hip: [0.13, -0.18, -0.34],
    sight: [0.02, -0.17, -0.26],
    left: [0, 0.03, -0.33, -1.571, 0, 1.25],
    drop: [-0.05, -0.34, 0],
  },
  {
    hip: [0.115, -0.165, -0.33],
    sight: [0, -0.1, -0.2],
    left: [0, 0.02, -0.26, -1.571, 0, 1.25],
    drop: [-0.08, -0.26, 0.1],
  },
];
export type View = {
  gun: number;
  blade: number;
  aspect: number;
  // Share of a reload or a swing done so far.
  loading?: number;
  swing?: number;
  aiming: boolean;
  empty: boolean;
  // Metres a second over the ground.
  speed: number;
  night: number;
  turn: number;
  reduced: boolean;
};

export function arms(
  parent: T.Object3D,
  renderer: T.WebGLRenderer,
  fine: boolean,
) {
  const skin = material(fine),
    light = studio(renderer);
  skin.envMap = light.texture;
  const root = new T.Group();
  parent.add(root);
  const guns = weapons.map((_, i) => model(i, skin)),
    clubs = [0, 1, 2].map((i) => model(weapons.length + i, skin));
  const club = new T.Group();
  parent.add(club);
  root.add(...guns);
  club.add(...clubs);
  const right = hand(skin, 0.021, true),
    left = hand(skin, 0.029, false);
  left.scale.x = -1;
  const sleeves = [arm(skin), arm(skin)];
  root.add(right, left, ...sleeves);
  const clubHand = hand(skin, 0.0165, false),
    clubSleeve = arm(skin);
  club.add(clubHand, clubSleeve);
  // Red dot, seen only through the Carbine's sight.
  const dot = new T.Mesh(
    new T.CircleGeometry(0.0014, 10),
    new T.MeshBasicMaterial({
      color: 0xff2a1c,
      toneMapped: false,
      transparent: true,
      depthTest: false,
    }),
  );
  dot.position.set(0, 0.127, -0.035);
  dot.renderOrder = 9;
  root.add(dot);
  const flare = new T.Group(),
    fire = new T.MeshBasicMaterial({
      map: burst(),
      color: 0xffc46a,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    });
  for (let i = 0; i < 3; i++) {
    const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), fire);
    if (i) {
      mesh.rotation.set(0, Math.PI / 2, 0);
      mesh.rotation.x = i === 2 ? Math.PI / 2 : 0;
      mesh.scale.set(1.7, 0.6, 1);
      mesh.position.z = -0.35;
    }
    flare.add(mesh);
  }
  root.add(flare);

  let shown = 0,
    swap = 1,
    aim = 0,
    age = 9,
    shook = 0,
    climb = 0,
    stride = 0,
    sway = 0,
    drum = 0;
  const place = new T.Vector3(),
    elbow = new T.Vector3(),
    wrist = new T.Vector3(),
    spin = new T.Quaternion(),
    turned = new T.Quaternion(),
    e = new T.Euler();
  // Join the wrist of a hand to an elbow out of view.
  function sleeve(
    mesh: T.Mesh,
    palm: T.Mesh,
    side: number,
    x: number,
    y: number,
    z: number,
  ) {
    wrist
      .set(0.022, -0.042, 0.046)
      .multiply(palm.scale)
      .applyQuaternion(palm.quaternion)
      .add(palm.position);
    mesh.position.copy(wrist);
    elbow.set(x, y, z).sub(wrist);
    mesh.quaternion.setFromUnitVectors(ahead, elbow.normalize());
    mesh.visible = palm.visible;
    mesh.scale.x = side;
  }
  const ahead = new T.Vector3(0, 0, 1);
  function pose(mesh: T.Mesh, p: Pose) {
    mesh.position.set(p[0], p[1], p[2]);
    // Turn around the grip first, then lay the hand along the gun.
    turned.setFromEuler(e.set(0, p[5], 0));
    mesh.quaternion.setFromEuler(e.set(p[3], p[4], 0)).multiply(turned);
  }

  return {
    root,
    // A finish from the locker, or plain metal.
    coat(color?: number) {
      const c = new T.Color(color ?? 0);
      (skin.userData.paint as T.Vector4).set(
        c.r,
        c.g,
        c.b,
        color === undefined ? 0 : 0.85,
      );
    },
    detail(on: boolean) {
      if (skin.defines.FINE === Number(on)) return;
      skin.defines.FINE = Number(on);
      skin.needsUpdate = true;
    },
    // Muzzle in the space of the camera.
    muzzle(out: T.Vector3) {
      const [z, y] = muzzles[shown];
      return out
        .set(0, y, -z)
        .applyQuaternion(root.quaternion)
        .add(root.position);
    },
    // The opening that throws out empty cases.
    port(out: T.Vector3) {
      return out
        .set(0.02, 0.065, -0.03)
        .applyQuaternion(root.quaternion)
        .add(root.position);
    },
    get aim() {
      return aim;
    },
    fire() {
      age = 0;
      shook = 1;
      climb = Math.min(1.6, climb + 1);
      flare.rotation.z = Math.random() * 6;
    },
    update(dt: number, v: View) {
      if (v.gun !== shown) {
        // Lower one gun, then raise the next.
        swap = Math.max(0, swap - dt * 7);
        if (swap === 0) {
          shown = v.gun;
          age = 9;
          aim = 0;
        }
      } else swap = Math.min(1, swap + dt * 5);
      const i = shown,
        hold = holds[i],
        gun = weapons[i],
        rig: Rig = guns[i],
        { body, slide, mag, extra } = rig.parts;
      age += dt;
      const slow = v.loading !== undefined || v.swing !== undefined;
      const want = v.aiming && !slow && swap > 0.9 ? 1 : 0;
      aim += Math.max(-dt * 6, Math.min(dt * 6, want - aim));
      shook = Math.max(
        0,
        shook - dt * (i === rocket || i === shotgun ? 4.5 : 8),
      );
      climb += -climb * Math.min(1, dt * 9);
      stride += v.speed * dt * 1.75;
      sway += (T.MathUtils.clamp(v.turn, -1, 1) - sway) * Math.min(1, dt * 9);
      const a = ease(aim),
        steady = v.reduced ? 0 : (1 - a * 0.85) * Math.min(1, v.speed / 3.5),
        // Loose arms weave a little even at rest.
        still = v.reduced ? 0 : 1 - a * 0.75,
        time = performance.now() / 1000,
        hurried = Math.max(0, v.speed - 4.4) / 1.6;
      guns.forEach((g, n) => (g.visible = n === i));
      const narrow = Math.min(1, v.aspect * 1.15);
      place.set(
        T.MathUtils.lerp(hold.hip[0] * narrow, hold.sight[0], a),
        T.MathUtils.lerp(hold.hip[1], hold.sight[1], a),
        T.MathUtils.lerp(hold.hip[2], hold.sight[2], a),
      );
      const u = v.loading,
        shell = i === shotgun,
        // Tilt the gun so that the magazine well shows.
        tilt = u === undefined ? 0 : shell ? 1 : pulse(u, 0, 0.14, 0.84, 1),
        kick = shook * shook * (gun.kick * 1.1 + 0.012),
        thrown = i === grenade ? pulse(age, 0, 0.1, 0.16, 0.4) : 0;
      root.position.set(
        place.x +
          Math.sin(stride) * 0.011 * steady +
          Math.sin(time * 0.9) * 0.0016 * still -
          sway * 0.012 -
          tilt * 0.035,
        place.y -
          Math.abs(Math.cos(stride)) * 0.012 * steady +
          Math.sin(time * 1.4) * 0.002 * still -
          (1 - ease(swap)) * 0.3 -
          hurried * 0.05 * (1 - a) +
          tilt * 0.035 +
          thrown * 0.16 -
          (v.swing === undefined ? 0 : 0.14 * pulse(v.swing, 0, 0.2, 0.75, 1)),
        // Upright phones see a narrow strip, so hold the gun further away.
        place.z -
          Math.max(0, 1 - v.aspect) * 0.16 * (1 - a) +
          kick * (1.3 - a * 0.4) +
          tilt * 0.03 -
          thrown * 0.22,
      );
      root.rotation.set(
        climb * gun.kick * (1.5 - a) +
          tilt * 0.22 -
          (1 - ease(swap)) * 0.8 -
          hurried * 0.18 * (1 - a),
        T.MathUtils.lerp(0.05, 0, a) +
          sway * 0.05 +
          tilt * 0.12 +
          hurried * 0.35 * (1 - a),
        -tilt * (shell ? 0.5 : 0.42) + sway * 0.04 - (1 - a) * 0.03,
      );

      // Moving parts return with a snap.
      const since = age / gun.interval;
      let bolt = 0,
        travel = 0;
      if (slide) {
        slide.position.set(0, 0, 0);
        slide.rotation.set(0, 0, 0);
        slide.visible = true;
        const rack = u === undefined ? 0 : pulse(u, 0.7, 0.78, 0.81, 0.85);
        if (i === shotgun) {
          travel = pulse(since, 0.22, 0.42, 0.48, 0.7);
          slide.position.z = travel * 0.095;
        } else if (i === 3) {
          bolt = Math.max(pulse(since, 0.18, 0.36, 0.62, 0.84), rack);
          slide.rotation.z = Math.min(1, bolt * 2.4) * 0.9;
          slide.position.set(
            Math.sin(slide.rotation.z) * 0.066,
            (1 - Math.cos(slide.rotation.z)) * 0.066,
            Math.max(0, bolt * 1.7 - 0.7) * 0.085,
          );
        } else if (i !== grenade && i !== crossbow) {
          const long = [0.034, 0.05, 0, 0, 0.05, 0.08][i] ?? 0,
            back = pulse(age, -0.01, 0.018, 0.022, 0.06);
          travel = Math.max(
            rack,
            back,
            i === 0 && v.empty && u === undefined ? 1 : 0,
          );
          slide.position.z = travel * long;
        }
      }
      // The magazine leaves with the left hand and a full one comes back.
      let carry = 0;
      if (mag) {
        mag.visible = true;
        mag.position.set(0, 0, 0);
        mag.rotation.set(0, 0, 0);
        if (i === rocket) {
          carry = 1 - ease((since - 0.35) / 0.5);
          if (age > 5) carry = 0;
          mag.visible = age > 0.3 || age > 5;
        } else if (shell) {
          mag.visible = u !== undefined;
          carry = u === undefined ? 0 : 1 - ease(u / 0.62);
          if (u !== undefined && u > 0.62) mag.position.z = -(u - 0.62) * 0.12;
          if (u !== undefined && u > 0.92) mag.visible = false;
        } else if (u !== undefined) carry = pulse(u, 0.16, 0.36, 0.42, 0.62);
        if (i === crossbow) {
          // Draw the string first, then lay on a new bolt.
          mag.visible = !v.empty || (u !== undefined && u > 0.4);
          slide!.visible = !v.empty || (u !== undefined && u > 0.18);
          extra!.visible = !slide!.visible;
        }
        mag.position.x += hold.drop[0] * carry;
        mag.position.y += hold.drop[1] * carry;
        mag.position.z += hold.drop[2] * carry;
        if (i === 5) {
          // The belt feeds in small steps.
          drum += dt * (since < 1.2 ? 1 : 0);
          mag.position.y += Math.sin(drum * 90) * 0.0012;
        }
      }
      if (body && i === grenade) {
        // The next grenade comes up from the belt.
        body.visible = slide!.visible = age < 0.08 || age > 0.42;
        root.position.y -= 0.3 * pulse(age, 0.3, 0.42, 0.45, 0.8);
      }

      pose(right, [0, 0, 0, 0.17, 0, 0]);
      right.visible = true;
      if (i === rocket) right.position.y = -0.004;
      if (i === grenade) pose(right, [0.004, 0.012, 0.004, 0, 0.5, 0]);
      if (bolt) {
        // Reach up for the bolt handle.
        right.position.lerp(
          place.set(0.05, 0.075, 0.055 + slide!.position.z),
          Math.min(1, bolt * 3),
        );
      }
      const l: Pose = [...hold.left];
      if (i === shotgun) l[2] += travel * 0.095;
      pose(left, l);
      if (u !== undefined && mag) {
        // Magazine, then the slide, then back to the gun.
        const at = [
          [0, -0.06, 0.02],
          [0, -0.09, -0.1],
          [-0.012, 0.0, -0.085],
          [0, -0.02, -0.1],
          [0, -0.13, 0.04],
          [0, -0.08, -0.13],
          [0, 0, 0],
          [0, 0, 0],
          [0, -0.12, -0.13],
          [0, 0.06, -0.12],
        ][i] as [number, number, number];
        const reach = shell
          ? pulse(u, -0.3, 0, 0.9, 1.4)
          : pulse(u, 0.02, 0.15, 0.64, 0.72);
        spin.setFromEuler(e.set(0, 0.5, 0));
        left.position.lerp(
          place.set(
            at[0] + mag.position.x,
            at[1] + mag.position.y,
            at[2] + mag.position.z,
          ),
          reach,
        );
        left.quaternion.slerp(spin, reach);
        if (!shell && i !== 3 && i !== crossbow) {
          const pull = pulse(u, 0.66, 0.73, 0.84, 0.92);
          left.position.lerp(
            place.set(
              i === 0 ? 0 : -0.02,
              i === 5 ? 0.09 : i === 4 ? 0.12 : 0.085,
              (i === 0 ? 0.03 : i === 1 ? 0.08 : -0.03) +
                (slide?.position.z ?? 0),
            ),
            pull,
          );
        }
      } else if (i === rocket && carry > 0 && age > 0.3) {
        left.position.lerp(
          place.set(-0.12, -0.2, -0.45),
          pulse(since, 0.2, 0.32, 0.8, 0.98),
        );
      }
      left.visible = i !== grenade && v.swing === undefined;
      sleeve(sleeves[0], right, 1, 0.16, -0.24, 0.4);
      sleeve(
        sleeves[1],
        left,
        -1,
        -0.24 * narrow,
        -0.32,
        i === 0 ? 0.36 : 0.12,
      );

      dot.visible = i === 1 && a > 0.4;
      const f = Math.max(0, 1 - age / 0.05);
      flare.visible = f > 0 && i !== grenade && i !== crossbow;
      const [z, y] = muzzles[i];
      flare.position.set(0, y, -z - 0.02);
      flare.scale.setScalar(
        [0.2, 0.2, 0.42, 0.36, 0.17, 0.3, 0, 0.6, 0, 0][i] * (0.75 + f * 0.4),
      );
      fire.opacity = f;
      skin.envMapIntensity = 0.95 - 0.8 * v.night;

      // The blade sweeps across from the right.
      club.visible = v.swing !== undefined;
      if (v.swing !== undefined) {
        const s = v.swing,
          wind = pulse(s, 0, 0.16, 0.2, 0.42),
          sweep = ease((s - 0.18) / 0.3),
          away = ease((s - 0.62) / 0.38);
        clubs.forEach((c, n) => (c.visible = n === v.blade));
        club.position.set(
          T.MathUtils.lerp(0.3, -0.24, sweep) * narrow,
          -0.16 + wind * 0.12 - sweep * 0.05 - away * 0.35,
          -0.42 - Math.sin(sweep * Math.PI) * 0.16,
        );
        club.rotation.set(
          -0.35 + wind * 0.5 - sweep * 0.9,
          T.MathUtils.lerp(-0.5, 0.7, sweep),
          T.MathUtils.lerp(-0.6 - wind * 0.35, 1.45, sweep),
          "YXZ",
        );
        clubHand.position.set(0, 0.01, 0);
        // The elbow stays by the body while the blade turns.
        place
          .set(0.3 * narrow, -0.5, 0.05)
          .sub(club.position)
          .applyQuaternion(spin.copy(club.quaternion).invert());
        sleeve(clubSleeve, clubHand, 1, place.x, place.y, place.z);
      }
    },
    dispose() {
      light.dispose();
      fire.map?.dispose();
    },
  };
}
// A soft star for the muzzle flash.
function burst() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.translate(32, 32);
  for (let i = 0; i < 7; i++) {
    const long = i % 2 ? 17 : 31;
    const fade = g.createRadialGradient(0, 0, 1, 0, 0, long);
    fade.addColorStop(0, "#fffbe8");
    fade.addColorStop(0.35, "#ffd98acc");
    fade.addColorStop(1, "#ff8a2000");
    g.fillStyle = fade;
    g.beginPath();
    g.moveTo(0, long);
    g.lineTo(5, 0);
    g.lineTo(0, -5);
    g.lineTo(-5, 0);
    g.fill();
    g.rotate((Math.PI * 2) / 7);
  }
  return new T.CanvasTexture(c);
}
