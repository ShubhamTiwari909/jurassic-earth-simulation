import { createStore } from "zustand/vanilla";
import type { Id } from "./types";
export const createUI = () =>
  createStore(() => ({
    id: "earth" as Id,
    started: false,
    playing: false,
    low: false,
    sound: false,
    reduced: false,
    ready: false,
    error: "",
  }));
