// Keep the walking and looking fingers independent, including after cancellation.
export function touchControls(
  pad: HTMLElement,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  look: (dx: number, dy: number) => void,
) {
  const movement = { forward: 0, right: 0 };
  const knob = pad.firstElementChild as HTMLElement;
  let stick: number | undefined,
    view: number | undefined,
    x = 0,
    y = 0;
  function reset() {
    stick = view = undefined;
    movement.forward = movement.right = 0;
    knob.style.transform = "";
  }
  function steer(e: PointerEvent) {
    if (e.pointerId !== stick) return;
    const box = pad.getBoundingClientRect(),
      r = box.width * 0.32;
    const dx = e.clientX - box.left - box.width / 2,
      dy = e.clientY - box.top - box.height / 2;
    const length = Math.hypot(dx, dy),
      scale = Math.max(r, length, 1);
    movement.forward = length > 5 ? -dy / scale : 0;
    movement.right = length > 5 ? dx / scale : 0;
    knob.style.transform =
      "translate(" + (r * dx) / scale + "px," + (r * dy) / scale + "px)";
  }
  pad.addEventListener(
    "pointerdown",
    (e) => {
      if (stick !== undefined) return;
      pad.setPointerCapture(e.pointerId);
      stick = e.pointerId;
      steer(e);
    },
    { signal },
  );
  pad.addEventListener("pointermove", steer, { signal });
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "mouse" || view !== undefined) return;
      canvas.setPointerCapture(e.pointerId);
      view = e.pointerId;
      x = e.clientX;
      y = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId !== view) return;
      look(e.clientX - x, e.clientY - y);
      x = e.clientX;
      y = e.clientY;
    },
    { signal },
  );
  for (const node of [canvas, pad])
    for (const event of [
      "pointercancel",
      "pointerup",
      "lostpointercapture",
    ] as const) {
      node.addEventListener(
        event,
        (e) => {
          if (e.pointerId === stick) {
            stick = undefined;
            movement.forward = movement.right = 0;
            knob.style.transform = "";
          }
          if (e.pointerId === view) view = undefined;
        },
        { signal },
      );
    }
  return { movement, reset };
}
