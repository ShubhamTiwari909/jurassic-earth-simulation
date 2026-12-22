export const choices = ["auto", "low", "medium", "high", "ultra"] as const;
export type Quality = (typeof choices)[number];
const key = "wb-graphics-v1";
export function resolve(
  query: string | null,
  saved: string | null,
  touch: boolean,
) {
  const choice =
    choices.find((x) => query === x) ??
    choices.find((x) => saved === x) ??
    "auto";
  const tier = choice === "auto" ? (touch ? "low" : "medium") : choice;
  return {
    choice,
    tier,
    low: tier === "low",
    effects: tier === "high" || tier === "ultra",
    ratio: { low: 0.65, medium: 1, high: 1.5, ultra: 2 }[tier],
  };
}
export function settings() {
  let saved = null;
  try {
    saved = localStorage.getItem(key);
  } catch {}
  return resolve(
    new URLSearchParams(location.search).get("quality"),
    saved,
    matchMedia("(any-pointer: coarse)").matches || navigator.maxTouchPoints > 0,
  );
}
export function choose(value: Quality) {
  try {
    localStorage.setItem(key, value);
  } catch {}
  const url = new URL(location.href);
  url.searchParams.delete("quality");
  try {
    history.replaceState(history.state, "", url);
  } catch {}
  window.dispatchEvent(new CustomEvent("wb-quality", { detail: value }));
}
export function watch(
  signal: AbortSignal,
  apply: (s: ReturnType<typeof resolve>) => void,
) {
  window.addEventListener(
    "wb-quality",
    (event) =>
      apply(
        resolve(
          (event as CustomEvent).detail,
          null,
          matchMedia("(any-pointer: coarse)").matches ||
            navigator.maxTouchPoints > 0,
        ),
      ),
    { signal },
  );
}
