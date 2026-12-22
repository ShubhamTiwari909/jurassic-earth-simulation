import type { Tower } from "./venues";
import { createStore } from "zustand/vanilla";
import type { Id } from "./types";
export const createUI = () =>
  createStore(() => ({
    id: "earth" as Id,
    started: false,
    touch: false,
    storage: true,
    playing: false,
    elevator: undefined as { tower: Tower; floor: number } | undefined,
    low: false,
    sound: false,
    reduced: false,
    ready: false,
    error: "",
    found: [] as number[],
  }));
