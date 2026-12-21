"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import { createUI } from "./ui";
import { venues, floorCount } from "./venues";
import { worlds } from "./navigation";
import type { mount } from "./main";

export default function Explorer() {
  const [store] = useState(createUI);
  const {
    id,
    started,
    elevator,
    playing,
    low,
    reduced,
    sound,
    ready,
    error,
    touch,
    storage,
  } = useStore(store);
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof mount> | null>(null);
  useEffect(() => {
    let cancelled = false;
    import("./main")
      .then(({ mount }) => {
        if (!cancelled) engine.current = mount(host.current!, store);
      })
      .catch((e) => {
        if (!cancelled) store.setState({ error: String(e) });
      });
    return () => {
      cancelled = true;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [store]);
  return (
    <div ref={host}>
      <main hidden={playing} className={started ? "paused" : ""}>
        <header>
          <svg viewBox="0 0 48 48" width="43" fill="none" stroke="currentColor">
            <circle cx="24" cy="24" r="18" />
            <ellipse
              cx="24"
              cy="24"
              rx="25"
              ry="7"
              transform="rotate(-33 24 24)"
            />
            <path
              d="M24 0L26 22L32 24L26 26L24 48L22 26L16 24L22 22Z"
              fill="currentColor"
            />
          </svg>
          WORLDS BEYOND{" "}
          <button
            id="audio"
            disabled={!ready}
            onClick={() => engine.current?.toggleAudio()}
          >
            Sound {sound ? "on" : "off"}
          </button>
        </header>
        <section>
          <small id="tag">
            {started ? "TRAVEL TO A LANDMARK" : "A JOURNEY THROUGH TIME"}
          </small>
          <h1>
            {started ? (
              "Explore"
            ) : (
              <>
                Worlds
                <br />
                <i>Beyond</i>
              </>
            )}
          </h1>
          <div id="tabs">
            {(["earth", "city"] as const).map((i) => (
              <button
                key={i}
                id={i}
                disabled={!ready}
                className={i === id ? "active" : ""}
                onClick={() => engine.current?.select(i)}
              >
                {worlds[i].name}
              </button>
            ))}
          </div>
          {started && ready && (
            <div id="map">
              {Object.entries(worlds[id].places).map(([name, [x, z]]) => {
                const venue = venues.find((v) => v.name === name);
                return (
                  <button
                    key={name}
                    title={
                      venue &&
                      ("floors" in venue
                        ? "Elevator · " + venue.floors.join(" · ")
                        : "Upstairs · " + venue.upper)
                    }
                    onClick={() => engine.current?.travel(name, x, z)}
                  >
                    {name}
                    {venue && (
                      <span className="floors" aria-hidden="true">
                        {floorCount(venue)}F
                      </span>
                    )}
                  </button>
                );
              })}
              <div id="progress">
                <span role="status">
                  {storage
                    ? "Autosaved in this browser"
                    : "Storage unavailable · session only"}
                </span>
                <button
                  id="reset-position"
                  onClick={() => engine.current?.resetPosition()}
                >
                  Reset position
                </button>
                <button onClick={() => engine.current?.reset()}>
                  Reset world
                </button>
              </div>
            </div>
          )}
          {error ? (
            <p role="alert">{error}</p>
          ) : (
            <button
              id="go"
              disabled={!ready}
              onClick={() => engine.current?.play()}
            >
              {!ready ? "Preparing world…" : started ? "Resume" : "Enter world"}
            </button>
          )}
        </section>
        <footer>
          {touch ? (
            <span>
              Left stick to walk · Push fully to hurry · Swipe to look
            </span>
          ) : (
            <span>
              W A S D &nbsp; Move　 /　 Mouse or arrows &nbsp; Look　 /　 Shift
              &nbsp; Brisk walk {id === "city" && " / Space · Jump "}　 /　 Esc
              &nbsp; Menu
            </span>
          )}
          <button
            id="quality"
            disabled={!ready}
            onClick={() => engine.current?.quality()}
          >
            {low ? "Low" : "High"}
          </button>
          <button
            id="motion"
            disabled={!ready}
            onClick={() => engine.current?.motion()}
          >
            {reduced ? "Reduced motion" : "Full motion"}
          </button>
        </footer>
      </main>
      <aside hidden={!playing}>
        <button
          aria-label="Open exploration menu"
          id="menu"
          onClick={() => engine.current?.pause()}
        >
          ☰
        </button>{" "}
        <span />
      </aside>
      <div id="walk" aria-label="Walk" hidden={!playing || !touch}>
        <div />
      </div>
      <button id="jump" hidden>
        Jump
      </button>
      {playing && elevator && (
        <section id="elevator" aria-label="Elevator controls">
          <strong>{elevator.tower.name}</strong>
          <span>{touch ? "Tap a floor" : "Press a floor number"}</span>
          <div>
            {elevator.tower.floors.map((name, i) => (
              <button
                key={name}
                aria-current={i === elevator.floor ? "step" : undefined}
                disabled={i === elevator.floor}
                onClick={() => engine.current?.chooseFloor(i)}
              >
                <b>{i + 1}</b> {name}
              </button>
            ))}
          </div>
          <span>{touch ? "Walk back to exit" : "S · Back out of lift"}</span>
        </section>
      )}
      <button id="ride" hidden />
      <output />
      <div id="veil" />
    </div>
  );
}
