// All saves of this browser in one file, and back again. The file stays with
// the player. Nothing is uploaded.
import { doors } from "./front";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key"> & {
  readonly length: number;
};
export type Backup = {
  app: "worlds-beyond";
  version: 1;
  at: string;
  data: Record<string, string>;
};
export const most = 12_000_000;
const ours = /^wb-[\w.:-]{1,70}$/;
const names = (store: Store) =>
  Array.from({ length: store.length }, (_, i) => store.key(i)).filter(
    (k): k is string => !!k && ours.test(k),
  );
export function pack(store: Store, now = new Date()): Backup {
  return {
    app: "worlds-beyond",
    version: 1,
    at: now.toISOString(),
    data: Object.fromEntries(names(store).map((k) => [k, store.getItem(k)!])),
  };
}
// Checks a file from anywhere. Says why, if it is no use.
export function open(text: string): Backup | string {
  if (text.length > most) return "This file is too large.";
  let q: Partial<Backup>;
  try {
    q = JSON.parse(text);
  } catch {
    return "This is not a save file.";
  }
  if (q?.app !== "worlds-beyond" || typeof q.data !== "object" || !q.data)
    return "This is not a save file of Worlds Beyond.";
  if (q.version !== 1) return "This file is from a newer version of the game.";
  const list = Object.entries(q.data);
  if (!list.length) return "There are no saves in this file.";
  if (list.length > 400) return "This file is damaged.";
  for (const [k, v] of list)
    if (!ours.test(k) || typeof v !== "string") return "This file is damaged.";
  // Pictures of the wall are only ever pictures.
  const wall = q.data["wb-wall"];
  if (wall !== undefined && /"(?!data:image\/)[a-z]+:/i.test(wall))
    return "This file is damaged.";
  const at = new Date(q.at ?? "");
  return {
    app: "worlds-beyond",
    version: 1,
    at: Number.isNaN(at.getTime()) ? "" : at.toISOString(),
    data: q.data,
  };
}
const modes: Record<string, string[]> = {
  heat: ["wb-heat"],
  zombie: ["wb-run", "wb-career"],
  hunt: ["wb-hunt"],
  earth: ["wb-earth", "wb-guide"],
  city: ["wb-city", "wb-jobs"],
};
// The modes with something saved, for a question before anything is replaced.
export const inside = (data: Record<string, string>) =>
  doors
    .filter(
      ({ key }) =>
        modes[key]?.some((k) => k in data) ||
        (key === "race" &&
          Object.keys(data).some((k) => /^wb-(best|race|knock)-/.test(k))),
    )
    .map((d) => d.name);
// Everything goes, then everything comes. If the browser runs out of room,
// the old saves come back.
export function replace(store: Store, data: Record<string, string>) {
  const old = pack(store).data,
    fill = (from: Record<string, string>) => {
      for (const k of names(store)) store.removeItem(k);
      for (const [k, v] of Object.entries(from)) store.setItem(k, v);
    };
  try {
    fill(data);
    return true;
  } catch {
    fill(old);
    return false;
  }
}
const waiting = "restore",
  before = "restored-over";
// A running game would save over it on the way out, so a new page does the
// work before any game starts.
export function restore(b: Backup) {
  try {
    sessionStorage.setItem(waiting, JSON.stringify(b));
  } catch {
    return false;
  }
  location.reload();
  return true;
}
function arrive() {
  if (typeof window === "undefined") return;
  try {
    const text = sessionStorage.getItem(waiting);
    if (!text) return;
    sessionStorage.removeItem(waiting);
    const b = open(text);
    if (typeof b === "string") return;
    const old = pack(localStorage);
    if (!replace(localStorage, b.data)) return;
    try {
      sessionStorage.setItem(before, JSON.stringify(old));
    } catch {}
  } catch {}
}
arrive();
// The saves from before, as long as this tab is open.
export function earlier(): Backup | undefined {
  try {
    const b = open(sessionStorage.getItem(before) ?? "");
    return typeof b === "string" ? undefined : b;
  } catch {}
}
export function download(b: Backup) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob([JSON.stringify(b)], { type: "application/json" }),
    );
  a.href = url;
  a.download = "worlds-beyond-saves-" + b.at.slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
