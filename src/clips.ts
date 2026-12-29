// Shows the last seconds again from cameras along the way, and saves them as
// a film. Nothing leaves the device.
import type * as T from "three";

const kinds = [
  "video/mp4;codecs=avc1",
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
];
export const kind = () =>
  typeof MediaRecorder === "undefined" ||
  !HTMLCanvasElement.prototype.captureStream
    ? undefined
    : kinds.find((k) => MediaRecorder.isTypeSupported(k));
type P = { x: number; y: number; z: number };
export const cut = 3.75;
// Four ways to look at it, one after the other.
export function angle(
  shot: number,
  t: number,
  p: P & { yaw: number; speed: number },
  big: boolean,
): P {
  const s = Math.sin(p.yaw),
    c = Math.cos(p.yaw),
    k = big ? 1 : 0.5,
    at = (ahead: number, side: number, up: number) => ({
      x: p.x - s * ahead * k + c * side * k,
      y: p.y + up,
      z: p.z - c * ahead * k - s * side * k,
    });
  // In front and to the side, close to the ground.
  if (shot % 4 === 0) return at(8 - t * 1.2, 4.5, 0.9);
  // Turns around.
  if (shot % 4 === 2) {
    const a = t * 0.5 + 0.7;
    return at(Math.cos(a) * 9, Math.sin(a) * 9, 2.6);
  }
  // From above and behind.
  if (shot % 4 === 3) return at(-11, -2 + t, 5.5);
  // Stands by the road while everything drives past.
  const ahead = Math.min(45, Math.max(4, p.speed * cut * 0.5));
  return {
    x: p.x - s * ahead + c * 5 * k,
    y: p.y + 1.3,
    z: p.z - c * ahead - s * 5 * k,
  };
}
export function clips(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  t: { close: () => void; again: () => void; saved: () => void },
) {
  const panel = document.createElement("div"),
    status = document.createElement("span"),
    bar = document.createElement("progress"),
    button = (text: string, run: () => void) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.onclick = run;
      return b;
    };
  panel.id = "replay";
  panel.hidden = true;
  status.setAttribute("role", "status");
  bar.max = 1;
  bar.setAttribute("aria-label", "Replay");
  const keep = button("Save clip", () => record());
  panel.append(
    status,
    bar,
    button("Again", t.again),
    keep,
    button("Back", t.close),
  );
  host.append(panel);
  let film: MediaRecorder | undefined,
    shot = -1,
    still: P | undefined,
    said = "";
  function record() {
    const type = kind();
    if (!type || film) return;
    const stream = canvas.captureStream(30),
      parts: Blob[] = [];
    try {
      film = new MediaRecorder(stream, {
        mimeType: type,
        videoBitsPerSecond: 8e6,
      });
    } catch {
      said = "This browser cannot save films.";
      return;
    }
    const mine = film;
    mine.ondataavailable = (e) => e.data.size && parts.push(e.data);
    mine.onstop = () => {
      for (const track of stream.getTracks()) track.stop();
      // Closed in the middle: nothing worth keeping.
      if (film !== mine) return;
      film = undefined;
      keep.disabled = false;
      const url = URL.createObjectURL(new Blob(parts, { type })),
        link = document.createElement("a");
      link.href = url;
      link.download =
        "worlds-beyond-clip-" +
        Date.now() +
        (type.includes("mp4") ? ".mp4" : ".webm");
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      said = "Clip saved";
      t.saved();
    };
    keep.disabled = true;
    said = "";
    t.again();
    shot = -1;
    mine.start(1000);
  }
  return {
    get open() {
      return !panel.hidden;
    },
    get filming() {
      return !!film;
    },
    show() {
      said = "";
      shot = -1;
      keep.hidden = !kind();
      keep.disabled = false;
      panel.hidden = false;
    },
    hide() {
      const f = film;
      film = undefined;
      if (f && f.state !== "inactive") f.stop();
      panel.hidden = true;
    },
    // The tape has come to its end.
    ended() {
      if (film && film.state !== "inactive") film.stop();
      shot = -1;
    },
    // Where the camera stands, and what it looks at.
    aim(
      camera: T.PerspectiveCamera,
      time: number,
      part: number,
      p: P & { yaw: number; speed: number },
      big: boolean,
      // The free share of the way between two points.
      free: (from: P, to: P) => number,
    ) {
      bar.value = part;
      const text = film ? "Filming…" : said || "Replay";
      if (status.textContent !== text) status.textContent = text;
      const n = Math.floor(time / cut),
        fresh = n !== shot;
      shot = n;
      let eye = angle(n, time - n * cut, p, big);
      if (n % 4 === 1) {
        if (fresh || !still) still = eye;
        eye = still;
      }
      const goal = { x: p.x, y: p.y + (big ? 1 : 1.2), z: p.z },
        k = Math.max(0.12, free(goal, eye) - 0.05);
      camera.position.set(
        goal.x + (eye.x - goal.x) * k,
        goal.y + (eye.y - goal.y) * k,
        goal.z + (eye.z - goal.z) * k,
      );
      camera.lookAt(goal.x, goal.y, goal.z);
      camera.fov = n % 4 === 1 ? 46 : 58;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    },
    dispose() {
      this.hide();
      panel.remove();
    },
  };
}
