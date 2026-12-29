"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as backup from "./backup";
import { go } from "./bench";
import { follow, forget, keep, kept, list, possible } from "./keep";
import {
  actions,
  begin,
  change,
  grab,
  levels,
  movable,
  plain,
  prefs,
  sizes,
  swap,
  type Prefs,
} from "./prefs";
import { settings } from "./quality";

const about = {
  easy: "Hits hurt half as much, and jobs give more time.",
  normal: "The way the game was made.",
  hard: "Hits hurt more, and time is short.",
};
export default function Settings() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    begin();
    void follow();
  }, []);
  return (
    <>
      <button className="options" onClick={() => setOpen(true)}>
        Settings
      </button>
      {open &&
        createPortal(<Panel close={() => setOpen(false)} />, document.body)}
    </>
  );
}
function Panel({ close }: { close: () => void }) {
  const [now, setNow] = useState<Prefs>(prefs),
    [asked, setAsked] = useState<string>(),
    [note, setNote] = useState(""),
    [found, setFound] = useState<backup.Backup>(),
    [undo] = useState(backup.earlier),
    box = useRef<HTMLDivElement>(null),
    from = useRef<HTMLElement | null>(null);
  const set = (next: Partial<Prefs>) => {
    change(next);
    setNow(prefs());
  };
  useEffect(() => {
    from.current = document.activeElement as HTMLElement;
    box.current?.querySelector<HTMLElement>("button")?.focus();
    return () => {
      grab();
      from.current?.focus?.();
    };
  }, []);
  function ask(code: string) {
    setAsked(code);
    setNote("");
    grab((e) => {
      grab();
      setAsked(undefined);
      if (e.code === "Escape") return;
      if (!movable(e.code))
        return setNote("That key has a fixed job. Please choose another one.");
      const label = [...e.key].length === 1 && e.key.trim() ? e.key : "";
      set({
        keys: swap(
          prefs().keys,
          code,
          e.code,
          label.toUpperCase() || plain(e.code),
        ),
      });
    });
  }
  async function read(file?: File) {
    setNote("");
    setFound(undefined);
    if (!file) return;
    if (file.size > backup.most) return setNote("This file is too large.");
    const b = backup.open(await file.text());
    if (typeof b === "string") setNote(b);
    else setFound(b);
  }
  const put = (b: backup.Backup) =>
    backup.restore(b) || setNote("The browser has no room for these saves.");
  const day = (at: string) =>
    at
      ? new Date(at).toLocaleString([], {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "an unknown day";
  return (
    <div
      id="options"
      data-modal=""
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      ref={box}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
        if (e.key !== "Tab") return;
        // Stay in the panel.
        const all = [
            ...box.current!.querySelectorAll<HTMLElement>(
              "button:not(:disabled), input",
            ),
          ].filter((q) => q.getClientRects().length),
          end = e.shiftKey ? all[0] : all.at(-1);
        if (document.activeElement !== end) return;
        e.preventDefault();
        (e.shiftKey ? all.at(-1) : all[0])?.focus();
      }}
    >
      <div>
        <button className="done" onClick={close}>
          Done
        </button>
        <h2>Settings</h2>
        <h3>Difficulty</h3>
        <div className="row" role="group" aria-label="Difficulty">
          {levels.map((l) => (
            <button
              key={l}
              aria-pressed={now.level === l}
              onClick={() => set({ level: l })}
            >
              {l[0].toUpperCase() + l.slice(1)}
            </button>
          ))}
        </div>
        <p>
          {about[now.level]} For Crosstown Heat, Dead Streets and Dino Survival.
          The daily run is the same for everyone.
        </p>
        <h3>View</h3>
        <label>
          Look speed <output>{Math.round(now.look * 100)}%</output>
          <input
            type="range"
            min="0.3"
            max="2.5"
            step="0.1"
            value={now.look}
            onChange={(e) => set({ look: Number(e.target.value) })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={now.flip}
            onChange={(e) => set({ flip: e.target.checked })}
          />
          Turn up and down around
        </label>
        <div className="row" role="group" aria-label="Text size">
          {sizes.map((n, i) => (
            <button
              key={n}
              aria-pressed={now.text === n}
              onClick={() => set({ text: n })}
            >
              {["Normal text", "Larger", "Largest"][i]}
            </button>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={now.rate}
            onChange={(e) => set({ rate: e.target.checked })}
          />
          Show pictures per second
        </label>
        <h3>Speed test</h3>
        <p>
          Four scenes, less than a minute. Afterwards you see how well the game
          runs on this device. Your game is saved first and not touched.
        </p>
        <button id="speed" onClick={() => go(settings().tier)}>
          Start the speed test
        </button>
        <h3>Your saves</h3>
        <p>
          Saves live in this browser only. Keep a file somewhere safe, or take
          it to another device.
        </p>
        <div className="row">
          <button
            onClick={() => {
              backup.download(backup.pack(localStorage));
              setNote("The file is in your downloads.");
            }}
          >
            Save to a file
          </button>
          <label className="file">
            Load from a file
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                void read(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {undo && !found && (
            <button onClick={() => setFound(undo)}>
              Bring back the old ones
            </button>
          )}
        </div>
        {found && (
          <div className="sure" role="alert">
            <p>
              Saves from {day(found.at)}
              {backup.inside(found.data).length > 0 &&
                ": " + backup.inside(found.data).join(", ")}
              . They replace everything saved in this browser now.
            </p>
            <button onClick={() => put(found)}>Replace my saves</button>
            <button onClick={() => setFound(undefined)}>
              Keep what I have
            </button>
          </div>
        )}
        <p className="note" role="status">
          {note}
        </p>
        <Offline />
        <h3>Keys</h3>
        <p>
          Press a row, then the new key. If it was in use, the two change
          places. Numbers, arrows, M and Escape stay. The guides in the menus
          name the standard keys.
        </p>
        <ul>
          {actions.map(([code, name]) => (
            <li key={code}>
              <button data-key={code} onClick={() => ask(code)}>
                <span>{name}</span>
                <b>
                  {asked === code
                    ? "Press a key…"
                    : (now.keys[code]?.label ?? plain(code))}
                </b>
              </button>
            </li>
          ))}
        </ul>
        {Object.keys(now.keys).length > 0 && (
          <button onClick={() => set({ keys: {} })}>Standard keys</button>
        )}
      </div>
    </div>
  );
}
function Offline() {
  const [state, setState] = useState<"unknown" | "no" | "off" | "on">(
      "unknown",
    ),
    [size, setSize] = useState(0),
    [part, setPart] = useState<number>(),
    [bad, setBad] = useState("");
  useEffect(() => {
    if (!possible()) return setState("no");
    void Promise.all([kept(), list()]).then(
      ([have, all]) => {
        setSize(all?.bytes ?? 0);
        setState(have ? "on" : all ? "off" : "no");
      },
      () => setState("no"),
    );
  }, []);
  if (state === "unknown" || state === "no") return null;
  async function load() {
    setBad("");
    setPart(0);
    try {
      await keep(setPart);
      setState("on");
    } catch {
      setBad("That did not work. Check the connection and the free space.");
    }
    setPart(undefined);
  }
  return (
    <>
      <h3>Without a connection</h3>
      <p>
        {state === "on"
          ? "The game is on this device and starts without a connection. It keeps itself up to date."
          : "Keep the game on this device and play it on a train or a plane. The menu of your browser can also add it to the home screen."}
      </p>
      {state === "on" ? (
        <button onClick={() => void forget().then(() => setState("off"))}>
          Remove it from this device
        </button>
      ) : (
        <button id="keep" disabled={part !== undefined} onClick={load}>
          {part === undefined
            ? "Keep it on this device · " + (size / 1e6).toFixed(0) + " MB"
            : "Loading… " + Math.round(part * 100) + "%"}
        </button>
      )}
      {bad && <p className="note">{bad}</p>}
    </>
  );
}
