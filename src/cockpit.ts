import { sit } from "./garage";
import * as T from "three";
import { parts } from "./parts";
import type { motion } from "./driving";
export function instruments(speed: number, bike: boolean) {
  const kmh = Math.round(Math.abs(speed) * 3.6);
  const gear = Math.min(6, 1 + Math.floor(kmh / (bike ? 41 : 34)));
  return {
    kmh,
    gear: speed < -0.1 ? "R" : kmh === 0 ? "N" : String(gear),
    rpm: Math.round(Math.min(1, 0.12 + kmh / (gear * (bike ? 55 : 48))) * 100),
  };
}
// One set of instruments per active driver, shared across vehicle swaps.
export function cockpit() {
  const root = new T.Group();
  const rim = new T.Mesh(
    new T.TorusGeometry(0.15, 0.017, 10, 40),
    new T.MeshStandardMaterial({ color: 0x2b3038 }),
  );
  root.add(rim);
  const hub = parts(rim);
  hub.box(0, 0, 0, 0.29, 0.031, 0.023, 0x65707a);
  hub.box(0, -0.07, 0, 0.04, 0.14, 0.026, 0x65707a);
  hub.box(0, 0, 0.01, 0.127, 0.091, 0.047, 0x212730);
  hub.box(0, 0, 0.036, 0.052, 0.018, 0.005, 0x93dfd7);
  hub.finish();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 208;
  const ctx = canvas.getContext("2d")!;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  root.add(panel);
  let last = "";
  return {
    root,
    update(
      body: T.Group,
      index: number,
      v: ReturnType<typeof motion>,
      cam: T.PerspectiveCamera,
    ) {
      const bike = index === 2 || index === 3,
        bus = index === 4;
      root.position.z = bus ? -4.08 : 0;
      body.add(root);
      const eye = bus
        ? 2.15
        : bike
          ? 1.58
          : index === 1
            ? 1.52
            : index === 6
              ? 1.02
              : 1.255;
      const x = bus ? -0.61 : bike ? 0 : -0.4;
      cam.position.set(x, eye, bus ? -3.93 : bike ? 0.19 : 0.15 + sit(index));
      body.localToWorld(cam.position);
      body.getWorldQuaternion(cam.quaternion);
      cam.rotateX(bike ? -0.31 : -0.19);
      rim.visible = !bike;
      rim.position.set(x, eye - 0.344, -0.456 + sit(index));
      rim.rotation.set(-0.22, 0, v.steer * 2.8);
      panel.position.set(
        x,
        eye - (bike ? 0.39 : 0.18),
        bike ? -0.6 : -0.775 + sit(index),
      );
      panel.scale.setScalar(bike ? 0.25 : 0.34);
      panel.scale.y *= 0.40625;
      panel.rotation.x = bike ? -0.56 : -0.16;
      const { kmh, gear, rpm } = instruments(v.speed, bike);
      const key = kmh + gear + rpm;
      if (last === key) return;
      last = key;
      ctx.fillStyle = "#0b1421";
      ctx.fillRect(0, 0, 512, 208);
      ctx.fillStyle = "#edf8ff";
      ctx.font = "bold 118px monospace";
      ctx.textAlign = "right";
      ctx.fillText(String(kmh), 265, 132);
      ctx.font = "34px monospace";
      ctx.fillText("km/h", 364, 130);
      ctx.fillStyle = "#73fdd9";
      ctx.font = "bold 74px monospace";
      ctx.fillText(gear, 471, 124);
      for (let i = 0; i < 30; i++) {
        ctx.fillStyle =
          (i * 100) / 30 > rpm ? "#273542" : i > 24 ? "#ff6046" : "#5cfdd9";
        ctx.fillRect(30 + 15 * i, 159, 11, 19);
      }
      map.needsUpdate = true;
    },
    dispose() {
      root.removeFromParent();
      map.dispose();
      root.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          m.material.dispose();
          if (m instanceof T.InstancedMesh) m.dispose();
        }
      });
    },
  };
}
