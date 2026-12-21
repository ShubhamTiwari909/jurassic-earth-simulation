import { createStore } from "zustand/vanilla";
import type { Id } from "./types";
export const createUI = () =>
  createStore(() => ({
    id: "earth" as Id,
    started: false,
    touch: false,
    storage: true,
    playing: false,
    low: false,
    sound: false,
    reduced: false,
    ready: false,
    error: "",
  }));
