import * as T from "three";
import type { Subject } from "./guide";

type Effect = [
  "grayscale" | "sepia" | "saturate" | "contrast" | "brightness",
  number,
];
export const filters: { name: string; effects: Effect[] }[] = [
  { name: "Natural", effects: [] },
  {
    name: "Golden",
    effects: [
      ["sepia", 0.35],
      ["saturate", 1.4],
      ["contrast", 1.06],
    ],
  },
  {
    name: "Vivid",
    effects: [
      ["saturate", 1.6],
      ["contrast", 1.1],
    ],
  },
  {
    name: "Film",
    effects: [
      ["sepia", 0.5],
      ["contrast", 0.92],
      ["brightness", 1.06],
    ],
  },
  {
    name: "Noir",
    effects: [
      ["grayscale", 1],
      ["contrast", 1.3],
    ],
  },
];
export const css = (effects: Effect[]) =>
  effects.map(([k, v]) => `${k}(${v})`).join(" ") || "none";
// The same operations as the CSS filters. Not every phone browser can apply
// a filter while drawing to a canvas, so saved pictures use this instead.
export function matrix([kind, v]: Effect) {
  if (kind === "brightness") return [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0];
  if (kind === "contrast") {
    const o = (0.5 - 0.5 * v) * 255;
    return [v, 0, 0, o, 0, v, 0, o, 0, 0, v, o];
  }
  const blend = (full: number[], a: number) =>
    full.map((n, i) => (i % 5 === 0 ? 1 : 0) * (1 - a) + n * a);
  const grey = [0.2126, 0.7152, 0.0722, 0];
  if (kind === "grayscale") return blend([...grey, ...grey, ...grey], v);
  if (kind === "saturate") return blend([...grey, ...grey, ...grey], 1 - v);
  return blend(
    [0.393, 0.769, 0.189, 0, 0.349, 0.686, 0.168, 0, 0.272, 0.534, 0.131, 0],
    v,
  );
}
export function develop(data: Uint8ClampedArray, effects: Effect[]) {
  for (const m of effects.map(matrix))
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      data[i] = m[0] * r + m[1] * g + m[2] * b + m[3];
      data[i + 1] = m[4] * r + m[5] * g + m[6] * b + m[7];
      data[i + 2] = m[8] * r + m[9] * g + m[10] * b + m[11];
    }
}
// Which subjects are framed, large enough and not behind a hill.
export function framed(
  camera: T.PerspectiveCamera,
  subjects: Subject[],
  ground: (x: number, z: number) => number,
) {
  camera.updateMatrixWorld();
  const found = new Set<number>(),
    v = new T.Vector3();
  for (const s of subjects) {
    const distance = camera.position.distanceTo(v.set(s.x, s.y, s.z));
    if (distance > (s.range ?? 90)) continue;
    const height =
      s.size / (2 * distance * Math.tan((camera.fov * Math.PI) / 360));
    v.project(camera);
    if (
      v.z > 1 ||
      Math.abs(v.x) > 0.95 ||
      Math.abs(v.y) > 0.95 ||
      height < 0.035
    )
      continue;
    let hidden = false;
    if (!s.range)
      for (let k = 1; k < 12 && !hidden; k++) {
        const u = k / 12,
          x = T.MathUtils.lerp(camera.position.x, s.x, u),
          y = T.MathUtils.lerp(camera.position.y, s.y, u),
          z = T.MathUtils.lerp(camera.position.z, s.z, u);
        hidden = ground(x, z) > y + 0.2;
      }
    if (!hidden) found.add(s.id);
  }
  return found;
}

export function photoMode(
  host: HTMLElement,
  shoot: () => HTMLCanvasElement,
  close: () => void,
  // Whoever wants a copy of the finished picture.
  keep?: (picture: HTMLCanvasElement) => void,
  // Looks at the last seconds again.
  replay?: () => void,
) {
  const panel = document.createElement("div");
  panel.id = "photo";
  panel.hidden = true;
  const row = document.createElement("div"),
    zoom = document.createElement("input"),
    label = document.createElement("label"),
    take = document.createElement("button"),
    exit = document.createElement("button"),
    status = document.createElement("span");
  status.setAttribute("role", "status");
  label.textContent = "Zoom ";
  zoom.type = "range";
  zoom.min = "14";
  zoom.max = "90";
  zoom.value = "67";
  zoom.style.direction = "rtl";
  label.append(zoom);
  take.textContent = "Take photo";
  take.id = "shutter";
  exit.textContent = "Close";
  exit.onclick = close;
  let filter = 0;
  const picks = filters.map((f, i) => {
    const b = document.createElement("button");
    b.textContent = f.name;
    b.onclick = () => choose(i);
    row.append(b);
    return b;
  });
  const film = document.createElement("button");
  film.textContent = "Replay";
  film.onclick = () => replay?.();
  panel.append(status, row, label, take, ...(replay ? [film] : []), exit);
  host.append(panel);
  let canvas: HTMLCanvasElement | undefined;
  function choose(i: number) {
    filter = i;
    picks.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    if (canvas) canvas.style.filter = css(filters[i].effects);
  }
  take.onclick = () => {
    const source = shoot(),
      copy = document.createElement("canvas");
    copy.width = source.width;
    copy.height = source.height;
    const ctx = copy.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(source, 0, 0);
    if (filters[filter].effects.length) {
      const image = ctx.getImageData(0, 0, copy.width, copy.height);
      develop(image.data, filters[filter].effects);
      ctx.putImageData(image, 0, 0);
    }
    keep?.(copy);
    copy.toBlob(
      (blob) => {
        if (!blob) return;
        const link = document.createElement("a"),
          url = URL.createObjectURL(blob);
        link.href = url;
        link.download = "worlds-beyond-" + Date.now() + ".jpg";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      },
      "image/jpeg",
      0.93,
    );
  };
  const state = {
    active: false,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    status,
    get fov() {
      return Number(zoom.value);
    },
    open(target: HTMLCanvasElement, camera: T.PerspectiveCamera) {
      canvas = target;
      const e = new T.Euler().setFromQuaternion(camera.quaternion, "YXZ");
      Object.assign(state, {
        active: true,
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
        yaw: e.y,
        pitch: e.x,
      });
      zoom.value = "67";
      status.textContent = "";
      panel.hidden = false;
      host.classList.add("framing");
      choose(filter);
    },
    close() {
      state.active = false;
      panel.hidden = true;
      host.classList.remove("framing");
      if (canvas) canvas.style.filter = "";
    },
    look(dx: number, dy: number) {
      const k = state.fov / 67;
      state.yaw -= dx * k;
      state.pitch = Math.max(-1.5, Math.min(1.5, state.pitch - dy * k));
    },
    move(
      dt: number,
      forward: number,
      right: number,
      up: number,
      fast: boolean,
      center: { x: number; y: number; z: number },
      ground: (x: number, z: number) => number,
    ) {
      const v = (fast ? 14 : 4.5) * dt,
        s = Math.sin(state.yaw),
        c = Math.cos(state.yaw),
        flat = Math.cos(state.pitch);
      const x = state.x + v * (right * c - forward * s * flat) - center.x,
        z = state.z + v * (-right * s - forward * c * flat) - center.z,
        h = state.y + v * (forward * Math.sin(state.pitch) + up) - center.y;
      const k = Math.min(1, 45 / (Math.hypot(x, h, z) || 1));
      state.x = center.x + x * k;
      state.z = center.z + z * k;
      state.y = Math.max(ground(state.x, state.z) + 0.35, center.y + h * k);
    },
    // Out of the way while something else uses the screen.
    hide(on: boolean) {
      panel.hidden = on;
    },
    dispose() {
      panel.remove();
    },
  };
  return state;
}
