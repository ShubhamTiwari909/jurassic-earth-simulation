"use client";
// First, so that saves from a file are in place before anything looks for its own.
import "./backup";
import { settings, choices, choose, type Quality as Tier } from "./quality";
import { useEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import { createUI } from "./ui";
import { venues, floorCount } from "./venues";
import { worlds } from "./navigation";
import type { mount } from "./main";
import { species } from "./guide";
import { arcade, modeLinks, modeOf, type ModeKey } from "./modes";
import { doors, note } from "./front";
import Settings from "./Settings";

function Presets() {
  return (
    <>
      <Quality />
      <Settings />
    </>
  );
}
function Quality() {
  const [setting, setSetting] = useState<ReturnType<typeof settings>>();
  useEffect(() => setSetting(settings()), []);
  return (
    <label className="presets" title="Rendering quality">
      <span id="quality">
        {setting?.tier.replace(/^./, (c) => c.toUpperCase())}
      </span>{" "}
      ▾
      <select
        aria-label="Graphics quality"
        value={setting?.choice ?? "auto"}
        onChange={(e) => {
          const value = e.target.value as Tier;
          choose(value);
          setSetting({
            ...settings(),
            choice: value,
            tier: value === "auto" ? settings().tier : value,
          });
        }}
      >
        {choices.map((name, i) => (
          <option key={name} value={name}>
            {
              [
                "Auto · Device default",
                "Low · Battery saver",
                "Medium · Shadows",
                "High · Reflections and glow",
                "Ultra · Sharpest detail",
              ][i]
            }
          </option>
        ))}
      </select>
    </label>
  );
}
export default function Explorer() {
  const [mode, setMode] = useState<ReturnType<typeof modeOf>>();
  useEffect(() => setMode(modeOf(location.search)), []);
  if (mode === "zombie" || mode === "hunt")
    return <Zombie hunt={mode === "hunt"} />;
  if (mode === "heat") return <Heat />;
  return mode ? <Arcade mode={mode} /> : <Expedition />;
}
function Arcade({ mode }: { mode: ModeKey }) {
  const host = useRef<HTMLDivElement>(null);
  const { title, tag, about, keys, touch, button } = arcade[mode];
  useEffect(() => {
    let cancelled = false,
      dispose: (() => void) | undefined;
    import("./arcade")
      .then(({ mountArcade }) => mountArcade(host.current!, mode))
      .then((stop) => {
        if (cancelled) stop();
        else dispose = stop;
      })
      .catch(() => {
        if (!cancelled)
          host.current!.querySelector("#go")!.textContent =
            "WebGL 2 unavailable";
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [mode]);
  return (
    <div id="arcade" className={mode} ref={host}>
      <main>
        <div className="awards" />
        <header>
          WORLDS BEYOND　 /　 MODES
          <Presets />{" "}
          <button id="survivalSound" aria-pressed="true" disabled>
            Sound on
          </button>
        </header>
        <section>
          <small>{tag}</small>
          <h1>
            {title[0]}
            <br />
            <i>{title[1]}</i>
          </h1>
          <div id="results" role="status" />
          <p>{about}</p>
          <p className="keys">{keys}</p>
          <p className="swipes">{touch}</p>
          <p className="pads" hidden />
          <div className="side">
            <button id="go" disabled>
              Preparing…
            </button>
            <button id="newRun" hidden>
              Restart
            </button>
            <button
              className="leave"
              onClick={() => (location.search = "?world=earth")}
            >
              Back to exploration
            </button>
            <div id="choices" />
            {mode === "race" && (
              <a className="build" href="?world=heat#tracks">
                Build your own track in Crosstown Heat
              </a>
            )}
          </div>
        </section>
      </main>
      <div className="radar" hidden />
      <div className="unlock" hidden />
      <aside hidden>
        <button id="menu" aria-label="Pause">
          ☰
        </button>
        <span id="vitals" />
      </aside>
      <div id="meters" hidden />
      <output hidden />
      <div id="walk" hidden>
        <div />
      </div>
      <button id="shoot" hidden>
        {button}
      </button>
      <div id="flash" />
    </div>
  );
}
function Heat() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false,
      dispose: (() => void) | undefined;
    import("./heat-view")
      .then(({ mountHeat }) => {
        if (!cancelled) dispose = mountHeat(host.current!);
      })
      .catch(() => {
        if (!cancelled)
          host.current!.querySelector("#go")!.textContent =
            "WebGL 2 unavailable";
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);
  return (
    <div id="outbreak" className="heat" ref={host}>
      <main>
        <div className="awards" />
        <header>
          WORLDS BEYOND　 /　 ACTION
          <Presets />{" "}
          <button id="survivalSound" aria-pressed="true" disabled>
            Sound on
          </button>
        </header>
        <section>
          <small>DOWNTOWN　 AFTER HOURS</small>
          <h1>
            Crosstown
            <br />
            <i>Heat</i>
          </h1>
          <p>
            Vega, Moss and Ruby want a stolen prototype back from the company
            that runs the military base. Follow the gold light to the next job,
            or roam: take any car, rob a till, outrun the police.
          </p>
          <p id="record" />
          <details className="how">
            <summary>How to play</summary>
            <p>
              WASD to move or drive · Mouse to look · Click or F to shoot ·
              Right click to aim · E to take a car, start a job or use a door ·
              Shift to run or for nitro · Space to jump or for the handbrake · C
              to crouch · R to reload · Q for the next gun · Esc for menu
            </p>
            <p>
              On touch, push the stick all the way to run, swipe to look and
              hold Fire. Buttons appear for what you can do.
            </p>
            <p>
              Crimes earn stars. Get out of sight until they stop blinking, or
              drive into Quick coat for new paint. Longshot arms sells guns and
              armour, and the safe house heals you. The military base lies in
              the south east: the gate opens for army jeeps, and a gap in the
              east fence lets a walker in. Inside wait tanks and a helicopter.
              In the air, Space climbs and C sinks. Jump again while you fall to
              open a parachute. Ten golden cases are hidden around the city.
            </p>
            <p>
              Boats lie at the pier, at the quay and at Gull Island, far out in
              the bay. The island has an airfield with small planes and a
              transport helicopter whose hook lifts cars: G hooks them and lets
              go. A jet waits at the end of the runway in the military base.
              Push forward for speed, then hold Space to take off. Fly through a
              golden ring to start a race. From four stars on, army jets fire
              missiles at you in the air: G drops flares, and a hard turn helps.
            </p>
            <p>
              After three jobs Moss waits at the <b>planning table</b>, across
              the street from the safe house. Three big heists start there: a
              bank, a casino and a freighter. Each needs two preparations first.
              Then choose quiet or loud and who comes along; everybody takes a
              share. On the quiet way crouch, stay behind the guards and use{" "}
              <b>E</b> on them. Once somebody notices you, it is loud. E or a
              tap turns the page in the story scenes.
            </p>
            <p>
              White dots on the map are for sale: two flats and a villa, a
              lock-up, and the firms Magpie Cabs, Second Spring and Blue Hour.
              You wake up in the home where you rested last. A car parked in
              your lock-up or at the villa stays there. A firm earns while you
              play, up to ten minutes of income at a time. At its desk, collect
              with <b>E</b>, or start one of its three jobs, which raise the
              income. The cab firm has shifts with one passenger after another,
              and the car yard pays well for three models it is looking for:
              park one between the yellow lines and use the stand. The shops on
              the square east of the start sell guns, clothes and noodles.
            </p>
            <p>
              Four gangs run a district each, marked in their colours on the
              map. Leave them alone and they leave you alone. Hurt one or take
              their car and they all remember it, while their rivals like you
              better. Pay respect at their ring to become a friend. The sea in
              the west is for swimming, not for cars.
            </p>
            <p>
              Any district can be yours. Knock out four members there within a
              short time and it is war: survive three waves without leaving and
              your flag goes up. Your own people move in, and money gathers at
              the ring for you to collect. Now and then somebody wants a
              district back. You get a call and two and a half minutes to be
              there. The police stay out of these wars.
            </p>
            <p>
              Jobs and wars earn respect, and respect lets people join you: one
              at 10 points, two at 35, three at 75. Ask at the safe house or in
              a district of your own. Your crew follows you, rides along and
              shoots back. <b>X</b> changes the order: follow, hold or attack.
              Help a fallen friend up within half a minute.
            </p>
            <p>
              Number keys pick a kind of weapon, and again the next of its kind:
              hands, pistols, SMG, scattergun, rifles, heavy guns, bombs.{" "}
              <b>V</b> rolls out of the way. Crouch beside a wall or a car and
              shots from the other side hardly reach you. Behind somebody who
              has not noticed you, <b>E</b> takes them down without a sound.
              Sticky bombs wait until you press <b>G</b>.
            </p>
            <p>
              From two stars police cars try to box you in. From three they
              block the road ahead and put spikes in the gap, from four a van
              brings a special unit. At night only the light of the helicopter
              finds you. Badges on the map take one star away. Out of sight,
              another car or other clothes help: Second Skin sells them, and you
              can change at the safe house. A burst tyre makes a car slow until
              Quick coat repairs it.
            </p>
            <p>
              <b>T</b> takes out your phone: a map where you set a mark, a
              camera, friends who send a cab or a car, and work nearby. Get into
              the ambulance or the fire engine by the hospital, or into a patrol
              car, stop, and the first row starts the calls. Three street races
              wait at the pink dots. Ten hidden ramps want a jump of 20 metres.
              Now and then somebody in the street needs you. The map also counts
              how much of the city is done.
            </p>
            <p>
              <b>B</b> changes the station of the car radio. If a job goes
              wrong, <b>E</b> takes you straight back to its start for a while,
              and your friends bring a vest. Some jobs go on from a checkpoint,
              also after you close the game.
            </p>
            <p>
              Five skills grow by doing: driving, shooting, stamina, stealth and
              flying. Each level helps a little. Your phone shows them, and the
              gym on Palmera Beach trains stamina.
            </p>
            <p>
              Stop your car at Quick coat or in your own garage for better
              parts, paint, neon and plates. Pink dots on the map are street
              races, the drag strip and drift meets.
            </p>
            <p>
              The story has twenty jobs. Sometimes you decide how it goes on.
              Every job gives a medal for its time, and your phone starts any of
              them again under Story.
            </p>
            <p>
              Ten odd people wait at lilac rings with short stories. Under
              Strangers your phone also has an old treasure map, hints for ten
              sights to photograph, and five legends that need proof.
            </p>
            <p>
              On patrol, <b>G</b> closes the road ahead of a car that runs, and{" "}
              <b>E</b> arrests somebody on foot. Every arrest counts for your
              rank and opens cases at the desk beside the police station: find
              three clues, say who it was, and bring them in.
            </p>
            <p>
              Two roads lead east out of the city to Ember, a small town by a
              lake. Cast a line at the end of the jetty and pull when it bites,
              drive the timed runs at the orange rings, jump on the freight
              train, or climb the Summit. The map has a page for the country.
            </p>
            <p>
              The radio, and the round columns on the pavement, tell what you
              did last. After a big chase they also describe you: change your
              clothes, or the car, before a patrol car finds you. Pictures of
              your phone hang at home.
            </p>
            <p>
              On the phone, Work has five challenges a week. Races keep your
              best run as a ghost that drives beside you. The camera of the
              phone can also show the last seconds again and save them as a
              clip.
            </p>
            <p>
              Two can play on one screen. With one controller, Player 1 keeps
              the keyboard: choose <b>Player 2</b> below. With two controllers,
              Player 2 presses Start. <b>X</b> gets in and out of cars, <b>Y</b>{" "}
              changes the gun, and the triggers aim and fire, or drive. You
              share the purse and the stars.
            </p>
            <p>
              Build your own track: phone, Work, Street races, Your own tracks.
              Drive to a place, open the phone and put down a gate, a ramp, a
              boost strip or barrels. <b>R</b> goes back to the last gate. Share
              it, and the link holds the track and your ghost.
            </p>
            <p>
              An arrest with four stars or more ends on Cormorant Rock, a small
              prison in the sea. Talk to people in the yard: they know four ways
              out. <b>H</b> or the button on the left serves the rest at once.
              Your guns wait for you either way.
            </p>
            <p>
              Every third night a storm comes, or tonight if you choose Storm
              watch on the phone, under Work. Orange dots wait for help: on
              foot, by boat, or by helicopter. Yellow dots are fuse boxes that
              bring the light back. It never damages anything you own.
            </p>
            <p className="pads" hidden />
          </details>
          <button id="invited" hidden />
          <button id="together" disabled>
            Player 2: connect a controller first
          </button>
          <button id="newRun" hidden>
            Start over
          </button>
          <button id="skip" hidden>
            Skip this job, without pay
          </button>
          <button id="abandon" hidden>
            Give up this job
          </button>
          <button id="go" disabled>
            Preparing city…
          </button>
          <button
            className="leave"
            onClick={() => (location.search = "?world=earth")}
          >
            Back to exploration
          </button>
        </section>
      </main>
      <div id="scope" hidden />
      <div id="second" hidden>
        <p>
          <b />
          <progress max={1} value={1} aria-label="Health of Player 2" />
          <span className="gun" />
        </p>
        <div className="cross">+</div>
        <div className="way" hidden>
          <i aria-hidden="true">➤</i>
          <span />
        </div>
        <span className="say" role="status" hidden />
        <span className="do" hidden />
      </div>
      <div id="lock" hidden />
      <div className="radar" hidden />
      <div className="unlock" hidden />
      <aside hidden>
        <button id="menu" aria-label="Pause">
          ☰
        </button>
        <span id="vitals" />
        <button id="cycle" hidden>
          Cycle
        </button>
        <button id="phone">Phone</button>
      </aside>
      <div id="meters" hidden>
        <button id="crew" hidden />
        <button id="dial" hidden />
        <button id="serve" hidden />
        <p id="wire" hidden>
          <b />
          <span />
        </p>
      </div>
      <div id="stars" role="img" hidden>
        <b />
        <i />
      </div>
      <div id="goal" hidden>
        <i aria-hidden="true">➤</i>
        <span />
      </div>
      <div id="headline" role="status" hidden>
        <strong />
        <span />
      </div>
      <div id="hood" hidden>
        <b />
        <span />
      </div>
      <div id="shop" aria-label="Longshot arms" hidden />
      <div id="scene" role="status" hidden>
        <p>
          <b />
          <span />
        </p>
        <button>Skip</button>
      </div>
      <output hidden />
      <div id="aim" hidden>
        +
      </div>
      <div id="walk" hidden>
        <div />
      </div>
      <button id="ride" hidden />
      <button id="shoot" hidden>
        Fire
      </button>
      <button id="jump" hidden>
        Jump
      </button>
      <button id="duck" hidden>
        Crouch
      </button>
      <button id="sights" hidden>
        Aim
      </button>
      <button id="roll" hidden>
        Roll
      </button>
      <button id="trigger" hidden>
        Set off
      </button>
      <button id="reload" hidden>
        Reload
      </button>
      <div id="flash" />
      <div id="blackout" />
    </div>
  );
}
function Zombie({ hunt }: { hunt: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false,
      dispose: (() => void) | undefined;
    import("./zombie")
      .then(({ mountZombie }) => {
        if (!cancelled) dispose = mountZombie(host.current!, hunt);
      })
      .catch(() => {
        if (!cancelled)
          host.current!.querySelector("small")!.textContent =
            "WebGL 2 unavailable";
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [hunt]);
  return (
    <div id="outbreak" className={hunt ? "hunt" : ""} ref={host}>
      <main>
        <div className="awards" />
        <header>
          WORLDS BEYOND　 /　 SURVIVAL
          <Presets />{" "}
          <button id="survivalSound" aria-pressed="true" disabled>
            Sound on
          </button>
          {!hunt && <button id="blood">Blood: Mild</button>}
        </header>
        <section>
          <small>
            {hunt
              ? "JURASSIC EARTH　 LOST CLEARING"
              : "QUARANTINE DISTRICT　 07"}
          </small>
          <h1>
            {hunt ? "Dino" : "Dead"}
            <br />
            <i>{hunt ? "Survival" : "Streets"}</i>
          </h1>
          {!hunt && <p id="ending" hidden />}
          <p>
            Defeat each wave’s boss to advance. Find weapons on green crates and
            health at red crosses. Each grenade or rocket pickup adds five
            shots.
          </p>
          <details className="how">
            <summary>How to play</summary>
            <p>
              WASD to move · Mouse or arrows to aim · Click or F to shoot ·
              Right click to look down the sights · R to reload · V to swing ·
              Space to jump and climb over things · C to crouch · E to pick up,
              climb and ride · Q or tap Cycle to switch · Esc for menu
            </p>
            <p>
              On touch, use the stick, swipe to aim and hold Fire. Aim, Reload,
              Swing, Jump and Crouch have buttons.
            </p>
            <p>
              {hunt
                ? "Raptor packs hunt in the open and call for help. Fight from the trees. Gold crates supply scrap. B builds a wall, T sets a trap. Every seventh night is an Ember Night."
                : "Find four radio parts, call a helicopter from the safe house and hold the landing site to escape. Yellow ladders lead to roofs, gangways and zip lines, and some buildings are open. Zombies climb too. Most have not noticed you yet: crouch, stay out of sight and keep quiet, or lead them away with a bottle, a radio or a car alarm. Gold depots supply scrap. B builds a wall, T builds a trap, nail boards or a turret, and Y changes which. G throws and H changes what you throw. From the second day a rift can bring a T. rex, and a raptor to ride. A dog waits south of the start, and the safe house can fit a car with a ram, spikes and a roof gun. Follow car icons on the minimap. Every seventh night brings a Blood Moon."}
            </p>
            <p className="pads" hidden />
          </details>
          <button id="newRun" hidden>
            New run
          </button>
          {!hunt && (
            <div id="runs" hidden>
              <button id="runHorde">Horde · 240 zombies</button>
              <button id="runSurvivor">Survivor · 60 harder zombies</button>
              <button id="runDaily">Daily · same start for everyone</button>
            </div>
          )}
          {!hunt && <p id="daily" hidden />}
          <p id="owned" hidden />
          <button id="go" disabled>
            {hunt ? "Preparing clearing…" : "Preparing district…"}
          </button>
          <button
            className="leave"
            onClick={() => (location.search = "?world=earth")}
          >
            Back to exploration
          </button>
          {!hunt && <div id="career" />}
        </section>
      </main>
      <div className="radar" hidden />
      <div className="unlock" hidden />
      <aside hidden>
        <button id="menu" aria-label="Pause survival">
          ☰
        </button>
        <span id="vitals" />
        <button id="cycle" hidden>
          Cycle
        </button>
      </aside>
      <div id="boss" hidden>
        <strong />
        <progress aria-label="Boss health" />
      </div>
      <div id="workbench">
        <span />
        <button id="wall">B · Wall 2</button>
        <button id="trap">T · Trap 3</button>
        {!hunt && (
          <button id="plan" aria-label="Change what to build">
            ⇄
          </button>
        )}
        {!hunt && <button id="lamp">L · Lamp</button>}
        {!hunt && <button id="flare">G · Flare 2</button>}
        {!hunt && (
          <button id="swap" aria-label="Change what to throw">
            ⇄
          </button>
        )}
      </div>
      {!hunt && (
        <div id="goal" hidden>
          <i aria-hidden="true">➤</i>
          <span />
        </div>
      )}
      <div id="aim" hidden />
      <div id="walk" hidden>
        <div />
      </div>
      <button id="ride" hidden />
      <button id="shoot" hidden>
        Fire
      </button>
      <button id="jump" hidden>
        Jump
      </button>
      <button id="duck" hidden>
        Crouch
      </button>
      <button id="sights" hidden>
        Aim
      </button>
      <button id="reload" hidden>
        Reload
      </button>
      <button id="swing" hidden>
        Swing
      </button>
      <div id="scope" hidden />
    </div>
  );
}
function Expedition() {
  const [store] = useState(createUI);
  const {
    id,
    started,
    elevator,
    playing,
    reduced,
    sound,
    ready,
    error,
    touch,
    storage,
    found,
  } = useStore(store);
  // Read after the first render, which has to match the server.
  const [notes, setNotes] = useState<Record<string, string>>({});
  useEffect(
    () =>
      setNotes(
        Object.fromEntries(
          doors.map(({ key }) => [key, note(key, localStorage)]),
        ),
      ),
    [],
  );
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof mount> | null>(null);
  useEffect(() => {
    if (modeOf(location.search)) return;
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
      <main hidden={playing} className={started ? "paused" : "front"}>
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
          WORLDS BEYOND <Settings />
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
          {!started && (
            <div id="worlds">
              {doors.map(({ key, name, hook, picture }) => {
                const world = key === "earth" || key === "city",
                  mine = notes[key];
                return (
                  <button
                    key={key}
                    id={world || key === "zombie" ? key : undefined}
                    data-mode={world || key === "zombie" ? undefined : key}
                    disabled={world && !ready}
                    aria-pressed={world ? key === id : undefined}
                    className={key === id ? "active" : ""}
                    style={{ backgroundImage: "url(" + picture + ")" }}
                    onClick={() =>
                      world
                        ? engine.current?.select(key)
                        : (location.search = "?world=" + key)
                    }
                  >
                    {mine && <em>{mine}</em>}
                    <b>{name}</b>
                    <span>{hook}</span>
                  </button>
                );
              })}
            </div>
          )}
          {started && (
            <>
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
                <button
                  id="zombie"
                  onClick={() => (location.search = "?world=zombie")}
                >
                  Zombie mode
                </button>
              </div>
              <div id="modes" aria-label="More modes">
                {modeLinks.map(([key, name]) => (
                  <button
                    key={key}
                    data-mode={key}
                    onClick={() => (location.search = "?world=" + key)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </>
          )}
          {started && ready && id === "earth" && (
            <p className="fieldGuide">
              Look for green dinosaur icons. Feed three times to ride. Fly from
              High fern downs · Dive at Blue Reach · Ring run at Mist gorge
            </p>
          )}
          {started && ready && id === "earth" && (
            <details id="guide">
              <summary>
                Field guide {found.length} / {species.length}
              </summary>
              <ul>
                {species.map(([name, where, fact], i) => (
                  <li key={name} className={found.includes(i) ? "found" : ""}>
                    <b>{name}</b> {found.includes(i) ? fact : where}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {started && ready && id === "city" && (
            <p className="fieldGuide">
              Leave trains and moving vehicles anywhere. Glide from Skyline
              Tower. Look at a building to grapple to its roof.{" "}
              {touch ? "Tap Jobs" : "Press J"} for paid deliveries.
            </p>
          )}
          {started && ready && (
            <div id="map">
              {Object.entries(worlds[id].places).map(([name, [x, z]]) => {
                const venue = venues.find((v) => v.name === name);
                return (
                  <button
                    key={name}
                    data-place={name}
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
          {started && ready && !error && (
            <button
              id="photoMode"
              title="Free camera with filters"
              onClick={() => engine.current?.photo()}
            >
              Photo mode
            </button>
          )}
        </section>
        <div className="awards" />
        <p className="pads" hidden />
        <footer>
          {touch ? (
            <span>
              Left stick to walk · Push fully to hurry · Swipe to look
            </span>
          ) : (
            <span>
              W A S D &nbsp; Move　 /　 Mouse or arrows &nbsp; Look　 /　 Shift
              &nbsp; Brisk walk{" "}
              {id === "city" &&
                " / Space · Jump / G · Grapple / J · Jobs / B · Car radio / H · Hop "}
              　 /　 Esc &nbsp; Menu　 /　 P &nbsp; Photo
            </span>
          )}
          <Quality />
          <button
            id="motion"
            disabled={!ready}
            onClick={() => engine.current?.motion()}
          >
            {reduced ? "Reduced motion" : "Full motion"}
          </button>
        </footer>
      </main>
      <div className="radar" hidden />
      <div className="unlock" hidden />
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
      <button id="perspective" hidden>
        View
      </button>
      <button id="crouch" hidden>
        Crouch
      </button>
      <button id="mount" hidden />
      <div id="stunts">
        <button id="stunt" hidden />
        <button id="hook" hidden />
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
      <div id="gauge" hidden>
        <strong />
        <span />
        <small />
      </div>
      <output />
      <div id="veil" />
    </div>
  );
}
