// How much of Crosstown is done. Every line counts the same, so that nobody
// has to finish the long lists to see the number move.
export type Line = { name: string; have: number; of: number };
export const share = (list: Line[]) =>
  Math.floor(
    (list.reduce((n, q) => n + Math.min(1, q.have / q.of), 0) / list.length) *
      100 +
      1e-9,
  );
