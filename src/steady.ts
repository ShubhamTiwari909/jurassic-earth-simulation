// Keeps a game alive through trouble. Without this, one error inside a frame
// ends the animation loop for good, and a lost graphics context leaves the last
// picture standing. Both look like a frozen game.
export function steady(
  frame: (now: number) => void,
  stop: () => void,
  report: (e: unknown) => void = (e) =>
    typeof reportError === "function" ? reportError(e) : console.error(e),
) {
  let row = 0;
  return (now: number) => {
    try {
      frame(now);
      row = 0;
    } catch (e) {
      // One bad frame may pass. A second in a row will not get better.
      if (!row) report(e);
      if (++row === 2)
        try {
          stop();
        } catch (e) {
          report(e);
        }
    }
  };
}
// Watches the graphics card. `lost` should pause and save.
export function guard(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  lost: () => void,
  back: () => void = () => location.reload(),
) {
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      // Allows the browser to hand the graphics back.
      e.preventDefault();
      lost();
    },
    { signal },
  );
  canvas.addEventListener("webglcontextrestored", back, { signal });
}
// A line above the start button that says what happened.
export function trouble(host: HTMLElement, text: string) {
  const go = host.querySelector("#go")!;
  let note = host.querySelector<HTMLElement>(".trouble");
  if (!note) {
    note = document.createElement("p");
    note.className = "trouble";
    note.setAttribute("role", "alert");
    go.before(note);
  }
  note.textContent = text;
}
