// Smoke, parachutes, rings and the banner of live events.
import * as T from "three";
import {
  crater,
  descent,
  holding,
  ring,
  script,
  type Kind,
  type live,
} from "./live";

type Show = ReturnType<typeof live>;
const tint: Record<Kind, number> = {
  drop: 0x4fb4ff,
  fog: 0xc9d6d2,
  hold: 0x59f0a4,
  gold: 0xffc23d,
  strike: 0xff4a32,
  rift: 0x7dff9a,
};
export function liveView(
  host: HTMLElement,
  scene: T.Scene,
  show: Show,
  beast: () => { x: number; z: number; hp: number; max: number } | undefined,
) {
  const banner = document.createElement("div");
  banner.id = "live";
  banner.hidden = true;
  banner.setAttribute("role", "status");
  banner.innerHTML = "<strong></strong><span></span><i></i>";
  host.appendChild(banner);
  const [title, text, fuse] = [...banner.children] as HTMLElement[];
  const root = new T.Group();
  root.visible = false;
  scene.add(root);
  const glow = (color: number, opacity: number) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    });
  // A column of light that shows over the houses.
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.25, 0.55, 70, 14, 1, true).translate(0, 35, 0),
    glow(0xffffff, 0.2),
  );
  const circle = new T.Mesh(
    new T.RingGeometry(0.965, 1, 64).rotateX(-Math.PI / 2),
    glow(0xffffff, 0.85),
  );
  circle.position.y = 0.09;
  const inner = new T.Mesh(
    new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
    glow(0xffffff, 0.1),
  );
  inner.position.y = 0.07;
  // The shine around the golden zombie.
  const shine = new T.Mesh(
    new T.CapsuleGeometry(0.42, 1.15, 4, 14).translate(0, 0.98, 0),
    glow(tint.gold, 0.42),
  );
  // The crate and its parachute.
  const plain = (color: number, metalness = 0) =>
      new T.MeshStandardMaterial({ color, roughness: 0.75, metalness }),
    crate = new T.Group(),
    box = new T.Mesh(new T.BoxGeometry(1.3, 0.95, 1.1), plain(0x3f6a4d));
  box.position.y = 0.48;
  box.castShadow = true;
  crate.add(box);
  for (const x of [-0.4, 0.4]) {
    const strap = new T.Mesh(
      new T.BoxGeometry(0.09, 0.99, 1.14),
      plain(0xd9c79a),
    );
    strap.position.set(x, 0.48, 0);
    crate.add(strap);
  }
  const chute = new T.Group(),
    dome = new T.Mesh(
      new T.SphereGeometry(2.7, 16, 7, 0, Math.PI * 2, 0, Math.PI * 0.42),
      new T.MeshStandardMaterial({
        color: 0xe0763a,
        roughness: 0.9,
        side: T.DoubleSide,
        flatShading: true,
      }),
    );
  dome.position.y = 3.6;
  chute.add(dome);
  const cords: number[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    cords.push(0, 0.95, 0, Math.sin(a) * 2.6, 4.25, Math.cos(a) * 2.6);
  }
  chute.add(
    new T.LineSegments(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(cords, 3),
      ),
      new T.LineBasicMaterial({ color: 0xd8d2c4 }),
    ),
  );
  crate.add(chute);
  // The beacon stands on three legs.
  const mast = new T.Group();
  for (let i = 0; i < 3; i++) {
    const leg = new T.Mesh(
      new T.CylinderGeometry(0.03, 0.04, 1.25, 6),
      plain(0x39403f, 0.6),
    );
    const a = (i * Math.PI * 2) / 3;
    leg.position.set(Math.sin(a) * 0.26, 0.58, Math.cos(a) * 0.26);
    leg.rotation.set(-Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
    mast.add(leg);
  }
  const lamp = new T.Mesh(
    new T.SphereGeometry(0.17, 14, 10),
    new T.MeshBasicMaterial({ color: 0x9dffd0, fog: false }),
  );
  lamp.position.y = 1.28;
  mast.add(lamp);
  // A cargo plane, seen from below.
  const plane = new T.Group(),
    grey = plain(0x59615f, 0.4);
  const part = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), grey);
    m.position.set(x, y, z);
    plane.add(m);
  };
  const hull = new T.Mesh(new T.CapsuleGeometry(1.7, 15, 5, 12), grey);
  hull.rotation.x = Math.PI / 2;
  plane.add(hull);
  part(27, 0.35, 3, 0, 1.3, 1);
  part(9.5, 0.25, 2, 0, 1.6, -8.4);
  part(0.3, 3.6, 2.4, 0, 3, -8.4);
  for (const x of [-8, -4.2, 4.2, 8]) {
    const pod = new T.Mesh(new T.CapsuleGeometry(0.5, 1.9, 3, 8), grey);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(x, 0.9, 2.4);
    plane.add(pod);
  }
  // Puffs of coloured smoke.
  const n = 34,
    puffs = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 1),
      new T.MeshStandardMaterial({
        transparent: true,
        opacity: 0.32,
        roughness: 1,
        depthWrite: false,
      }),
      n,
    );
  puffs.frustumCulled = false;
  root.add(beam, shine, circle, inner, crate, mast, plane, puffs);
  const at = new T.Matrix4(),
    spin = new T.Quaternion(),
    where = new T.Vector3(),
    size = new T.Vector3();
  let course = 0,
    shown = "",
    clock = 0;
  return {
    // How the event is shown on the radar.
    pins: () => {
      const s = show.state;
      if (!s.now || s.now === "fog") return [];
      const p = s.prey ?? (s.now === "rift" ? beast() : undefined) ?? s;
      return [{ x: p.x, z: p.z, color: "#" + tint[s.now].toString(16) }];
    },
    update(
      dt: number,
      p: { x: number; y: number; z: number },
      yaw: number,
      paused: boolean,
    ) {
      const s = show.state,
        kind = s.now;
      clock += dt;
      banner.hidden = paused || (!kind && s.noted > 3);
      if (kind) {
        const rex = kind === "rift" ? beast() : undefined,
          spot = s.prey ?? rex ?? s,
          far = Math.round(Math.hypot(spot.x - p.x, spot.z - p.z)),
          { title: name, text: line, time } = script[kind],
          inside = kind === "hold" && s.held > 0 && far < ring;
        title.textContent =
          name + " · " + Math.max(0, Math.ceil(s.left)) + " s";
        text.textContent =
          (inside ? "Hold on: " + Math.ceil(holding - s.held) + " s" : line) +
          (kind === "fog" ? "" : " · " + far + " m");
        fuse.style.transform = `scaleX(${
          kind === "hold"
            ? s.held / holding
            : rex
              ? rex.hp / rex.max
              : Math.max(0, s.left / time)
        })`;
        banner.style.setProperty(
          "--live",
          "#" + tint[kind].toString(16).padStart(6, "0"),
        );
      } else if (!banner.hidden) {
        title.textContent = s.note;
        text.textContent = "";
        fuse.style.transform = "scaleX(0)";
      }
      root.visible = !!kind && kind !== "fog" && kind !== "rift";
      if (!kind || !root.visible) {
        shown = "";
        return;
      }
      if (shown !== kind) {
        shown = kind;
        course = Math.atan2(s.x - p.x, s.z - p.z) + 1.2;
      }
      const color = tint[kind],
        spot = s.prey ?? s;
      root.position.set(spot.x, spot.y ?? 0, spot.z);
      for (const m of [beam, circle, inner])
        (m.material as T.MeshBasicMaterial).color.setHex(color);
      const pulse = 0.5 + 0.5 * Math.sin(clock * (kind === "strike" ? 9 : 3));
      (beam.material as T.MeshBasicMaterial).opacity = 0.13 + 0.09 * pulse;
      const wide = kind === "hold" ? ring : kind === "strike" ? crater : 1.4;
      circle.scale.setScalar(wide);
      inner.scale.setScalar(wide);
      (inner.material as T.MeshBasicMaterial).opacity =
        kind === "strike" ? 0.08 + 0.14 * pulse : 0.09;
      shine.visible = kind === "gold";
      mast.visible = kind === "hold";
      crate.visible = kind === "drop";
      if (kind === "drop") {
        const fall = Math.max(0, 1 - s.age / descent);
        crate.position.y = fall * 52;
        crate.rotation.set(
          Math.sin(clock * 1.3) * 0.12 * Math.min(1, fall * 5),
          0.6,
          Math.cos(clock * 1.1) * 0.12 * Math.min(1, fall * 5),
        );
        // The parachute sinks to one side after landing.
        const sunk = Math.min(1, Math.max(0, s.age - descent) / 1.6);
        chute.rotation.z = sunk * 1.5;
        chute.scale.set(1, 1 - sunk * 0.75, 1);
      }
      // The plane passes over as the crate leaves it, or just before bombs.
      const t = kind === "drop" ? s.age - 0.6 : 1.2 - s.left;
      plane.visible = (kind === "drop" || kind === "strike") && Math.abs(t) < 6;
      if (plane.visible) {
        plane.position.set(
          Math.sin(course) * t * 58,
          58,
          Math.cos(course) * t * 58,
        );
        plane.rotation.y = course;
      }
      const smoke = kind === "drop" ? s.age > descent - 3 : kind === "strike";
      puffs.visible = smoke;
      if (smoke) {
        (puffs.material as T.MeshStandardMaterial).color.setHex(color);
        for (let i = 0; i < n; i++) {
          const life = (clock * 0.16 + i / n) % 1,
            a = i * 2.4;
          where.set(
            Math.sin(a) * 0.4 + life * life * 5,
            0.4 + life * 11,
            Math.cos(a) * 0.4 + life * 1.8 * Math.sin(a * 3),
          );
          size.setScalar((0.35 + life * 1.9) * Math.min(1, (1 - life) * 3));
          puffs.setMatrixAt(i, at.compose(where, spin, size));
        }
        puffs.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
