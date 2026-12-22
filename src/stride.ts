import clips from "./strides.json";
// CMU 08_01 and 09_01. Phase is driven by distance, never by root translation.
export function captured(phase: number, run: number, right: boolean) {
  const frame = (phase * 32) / (2 * Math.PI),
    base = Math.floor(frame),
    fraction = frame - base;
  function read(j: number) {
    const col = j + (right ? 4 : 0);
    function sample(c: number) {
      const clip = clips[c];
      return (
        clip[base & 31][col] * (1 - fraction) +
        clip[(base + 1) & 31][col] * fraction
      );
    }
    return (sample(0) * (1 - run) + sample(1) * run) / 100;
  }
  return { hip: read(0), knee: read(1), shoulder: read(2), elbow: -read(3) };
}
