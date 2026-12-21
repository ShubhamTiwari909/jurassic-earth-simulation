import { test, expect, vi, afterEach } from "vitest";
import { persist, lastVisit } from "./progress";
import { initial, restore } from "./navigation";
afterEach(() => vi.unstubAllGlobals());
test("reload wins over a stale URL, explicit navigation can still switch worlds", () => {
  const data = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k),
    setItem: (k: string, s: string) => data.set(k, s),
  });
  persist("earth", { ...initial(), x: -4, time: 45 }, true);
  persist("city", { ...initial(), x: 33, z: -24 }, true);
  expect(lastVisit("earth", true)).toEqual({
    id: "city",
    started: true,
    playing: true,
  });
  expect(lastVisit("earth", false).id).toBe("earth");
  persist("city", initial(), false);
  expect(restore("earth", data.get("wb-earth")).x).toBe(-4);
  expect(lastVisit(null, true).playing).toBe(false);
  persist("city", { ...initial(), z: -32 }, true);
  expect(restore("city", data.get("wb-city")).z).toBe(-27);
});
test("unavailable browser storage does not prevent exploration", () => {
  const fail = () => {
    throw Error("storage denied");
  };
  vi.stubGlobal("localStorage", { getItem: fail, setItem: fail });
  expect(lastVisit("city", true)).toEqual({
    id: "city",
    started: false,
    playing: false,
  });
  expect(persist("city", initial(), true)).toBe(false);
});
