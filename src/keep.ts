// A copy of the game on the device, so that it starts without a connection.
// Only after the player asked for it, because it is several megabytes.
export type Files = { version: string; bytes: number; files: string[] };
export const possible = () =>
  typeof navigator !== "undefined" &&
  "serviceWorker" in navigator &&
  isSecureContext;
export async function list(): Promise<Files | undefined> {
  try {
    const answer = await fetch("/offline.json", { cache: "no-store" });
    if (!answer.ok) return;
    const q = await answer.json();
    if (typeof q.version === "string" && Array.isArray(q.files)) return q;
  } catch {}
}
const own = (name: string) => name.startsWith("worlds-beyond-");
export async function kept() {
  if (!possible()) return;
  const name = (await caches.keys()).filter(own).at(-1);
  return name?.slice("worlds-beyond-".length);
}
// Loads every file into a new store, and only then lets go of the old one.
export async function keep(progress: (part: number) => void = () => {}) {
  const all = await list();
  if (!all) throw new Error("no list");
  const name = "worlds-beyond-" + all.version,
    // A good copy of this version stays, whatever happens now.
    good = (await kept()) === all.version,
    store = await caches.open(name);
  try {
    let done = 0;
    const queue = ["/", ...all.files];
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let url = queue.shift(); url; url = queue.shift()) {
          const answer = await fetch(url, {
            cache: url === "/" ? "no-store" : "default",
          });
          if (!answer.ok) throw new Error(url);
          await store.put(url, answer);
          progress(++done / (all.files.length + 1));
        }
      }),
    );
  } catch (e) {
    if (!good) await caches.delete(name);
    throw e;
  }
  for (const other of await caches.keys())
    if (own(other) && other !== name) await caches.delete(other);
  await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
}
export async function forget() {
  for (const r of await navigator.serviceWorker.getRegistrations())
    await r.unregister();
  for (const name of await caches.keys())
    if (own(name)) await caches.delete(name);
}
// A kept copy follows new versions by itself, quietly.
export async function follow() {
  const have = await kept().catch(() => undefined);
  if (!have || !navigator.onLine) return;
  const all = await list();
  if (all && all.version !== have) await keep().catch(() => {});
}
