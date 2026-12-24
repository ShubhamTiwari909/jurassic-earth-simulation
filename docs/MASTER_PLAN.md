# Worlds Beyond — Two-world cloud implementation plan

**December 21–27, 2026 • Standalone handoff**

Only planning is complete. This document replaces the Rome-first roadmap for this sprint. No earlier chat, source files or assets are required. The goal is a desktop browser simulation where a visitor can walk through a Jurassic valley, observe animals approaching water, cross into a future conservatory and follow a transit line through a living city. Offer direct entry to either place and unrestricted return. Exclude missions, combat, scoring and progression.

## Scope and scale

| World | Full footprint | X and Z bounds in meters | 100 m cells | First detailed area |
|---|---|---|---|---|
| Jurassic Earth | 3 × 3 km, 9 km² | −1500 to +1500 | 30 × 30 | 300 × 300 m river bend |
| Future Civilization | 2 × 2 km, 4 km² | −1000 to +1000 | 20 × 20 | 150 × 150 m conservatory plaza |

Preserve all **13 km²** from the first terrain build. The smaller detailed areas sit inside continuous landscapes. Report reachable routes separately from total footprint because water, slopes and structures occupy land. At 1.5 m/s a straight side crossing takes about 33 or 22 minutes. Provide optional map travel to verified landing points for shorter visits.

## Cloud setup

1. Read repository instructions and inspect existing files, git status, runtime, package manager and browser support. Preserve unrelated work. In a shared repository isolate the app under worlds-beyond/.
2. For a fresh project use a compatible Node LTS, TypeScript, Vite and Three.js with WebGL2. Use React for menus if helpful. Keep the simulation independent of UI rendering. Pin dependencies with one lockfile.
3. Add scripts for development, type checking, unit tests, browser smoke tests, production build and preview. Document exact commands and cloud preview setup. Keep the preview private unless publication is requested.
4. Start with deterministic procedural assets. Track author, source, license, attribution, units and texture budgets for external models. Avoid runtime dependencies on paid services or local Blender installations.
5. After each runnable milestone record commands, outcomes, screenshots where possible, known limitations and the next task. Verify a clean checkout before handoff.

## Geography and art direction

Use meters, Y up and north along negative Z. These proposed X/Z anchors can move to suit the terrain.

| Jurassic Earth | Anchor | Design |
|---|---|---|
| River bend | 0, 0 | Dry elevated spawn overlooking water, fern understory, a distant escarpment and a grazing herd |
| Conifer uplands | −950, −850 | Mature trunks, fallen wood, dappled shade and a winding climb |
| Floodplain | 950, −650 | Open mud flats, tracks and a shallow crossing |
| Basalt overlook | 850, 950 | Gradual ridge path with a view across the canopy |
| Mist gorge | −900, 800 | Cascade, sheltered banks and localized mist |
| Fern passage | 100, −85 | Overgrown opening leading to the future conservatory |

Carve a connected river into a seeded height field. Place vegetation by slope, moisture, altitude and distance from paths. Vary canopy shape, age and orientation. Align collisions with trunks. Keep one dry route to every anchor. Label the landscape interpretive until a locality and period are selected and species coexistence is verified.

| Future Civilization | Anchor | Design |
|---|---|---|
| Conservatory | 0, 0 | Walkable ribbed glasshouse with layered planting, water and skyline views |
| Transit exchange | 650, −600 | Elevated rail, waiting areas and pedestrian exits |
| Residential terraces | −650, −600 | Stepped housing, shaded balconies and planted roofs |
| Energy waterfront | 700, 650 | Reflecting pools, service paths and kinetic sun shades |
| Civic gardens | −700, 650 | Public pavilion, gathering areas and district views |
| Garden passage | −45, 40 | Match the fern passage opening, path width and eye line |

Lay out streets, bridges, transit and plazas before subdividing lots. Generate distinct building families from podiums, structural bays, floor plates, recessed entrances and service cores. Use physically based ceramic, stone, metal and selective glass. Add handrails, drainage, benches and human-scale doors. Keep the conservatory enterable. Use simplified shells elsewhere. Check headroom, stairs, contact shadows, light leakage and skyline repetition at eye level.

## Runtime design

- **Engine.** One renderer, input owner, audio listener and fixed simulation clock. Cap catch-up after tab suspension. Explicitly pause, resume and dispose each world.
- **Registry.** Validate world ID, seed, content version, bounds, spawn, landmarks, environment and exit links. Reject missing destinations and unsafe landing points.
- **Movement.** Provide WASD, mouse look, keyboard turning, brisk walking, capsule collision, slope limits, stairs, pause and recovery to a safe location. Escape releases pointer lock.
- **Streaming.** Start with a 3 × 3 high-detail cell neighborhood, medium detail out to 7 × 7 and coarse terrain or skyline beyond. Use global samples at shared edges. Clamp positive bounds to the final cell. Prioritize collision ahead of movement and cancel stale requests after jumps.
- **Rendering.** Instance trees and repeated architecture by material and cell. Share resources and release unused buffers. Use mipmaps, limited shadow distance and adjustable resolution. Move generation to workers if traces show stalls.
- **Atmosphere.** Use directional sunlight, sky, fog, moving water and a shared wind field. Start audio after user input. Blend river noise into forest ambience and transit sounds into interior acoustics. Include mute and reduced motion.
- **Persistence.** Save a versioned local snapshot of each world's time, visitor position, heading and agent state. Recover invalid saves at a safe spawn. Support per-world reset.

## Living simulation

**Jurassic pilot.** Start with three to six herd animals. Implement grazing, movement, drinking and resting with seeded timers. Avoid deep water and steep terrain. Match stride to speed and feet to ground height. Use articulated placeholders until suitable licensed rigs are available. Identify placeholders in the handoff.

**City pilot.** Start with 12–24 pedestrians moving between homes, gardens and a station. Simulate walking, waiting, boarding and gathering. Run a train on a loop with station dwell times. Synchronize queues and doors. Represent distant agents with lightweight trip records. Retain one identity per agent when switching detail levels.

## Two-way journey

Direct selection remains available independently of the fictional crossing.

1. On approach, show destination and period. Preload landing collision, low-detail surroundings and audio. Cancel on retreat.
2. Save the source position outside the trigger. Pause its clock. Use a short fade or reduced-motion cut without forced camera movement.
3. Align heading with the exit, reset velocity and switch input, clock and audio ownership together. Verify safe footing and one rendered frame before disposing outgoing resources.
4. Block immediate retriggering until the visitor leaves the exit zone. Restore the source on failure and offer retry. Test both directions, interrupted loading and repeated returns.

## Five-day sprint with optional sixth day

Treat days as priorities. Model quotas and throughput are unknown. Finish each session with a runnable checkpoint.

| Day | Work | Exit check |
|---|---|---|
| 1 | Full-size terrain layouts, movement, direct entry and diagnostics | Walk in both worlds. Verify bounds, cell counts and safe spawns |
| 2 | River bend, forest, water, geological landmarks and herd | Follow a dry route through multiple cells and observe a behavior cycle |
| 3 | Street network, conservatory, towers, transit and pedestrians | Enter the glasshouse, visit a second district and observe a train stop |
| 4 | Two-way passage, map travel, saves, audio and settings | Return through the passage, reload and recover a failed transition |
| 5 | Route checks, profiling, visual review, clean build and handoff | Capture both start views, distant views, test results and remaining limitations |
| 6 | Optional refinement | Fix visible defects before adding rain, time acceleration or richer animation |

If time runs short, preserve both footprints, reliable walking, one polished location and one observable process per world, direct switching and a working build. Reduce distant detail, crowds, extra interiors and cinematic effects first. Defer planetary expansion, other eras and full economic models.

## Verification and delivery

- Unit-test all 900 Jurassic and 400 city cell addresses, deterministic generation, shared terrain edges, negative coordinates, safe landing selection, route connectivity and save recovery.
- Run browser tests for entry, movement, pause, reload, map travel, asset failure and 20 round trips. Check console errors, duplicate input, stale sounds and resource growth. If WebGL is unavailable, run geometry and simulation tests separately and record the gap.
- Target 30 FPS at 720p on low and 60 FPS at 1080p on a capable desktop. Measure p95 frame time against 33.3 and 16.7 ms respectively. Record hardware, browser, first walkable time, download size, draw calls and retained resources. Cloud software rendering cannot establish hardware performance.
- Walk a five-minute route in each world and repeat traversal for 30 minutes when hardware permits. Verify landmark access before claiming coverage. Deliver source, lockfile, setup guide, credits, screenshots and a status table separating tested features, placeholders and deferred work.

## Starter prompt for the cloud coding session

> Read Worlds-Beyond-Cloud-Plan.md as the current project scope. Inspect the repository and implement Day 1 first. Produce a runnable browser simulation with both full-size worlds, direct entry, first-person movement and deterministic terrain. Test the bounds and capture previews where supported. Continue in sprint order while capacity permits. Keep the build working at each checkpoint and record evidence, limitations and the next task. Keep the project limited to Jurassic Earth and Future Civilization.

## Requested expansion

Keep both exploration worlds and the arch routes intact. A separate third mode, Dead Streets, adds combat only in its own quarantine district. The requested follow-up work adds feeding and clearings, city driving and a panoramic lookout.

## City expansion amendment

The requested twentyfold increase supersedes the original 2 × 2 km city limit. The 10 × 8 km city has 8,000 streamable cells, keeping downtown at the original coordinates. Jurassic Earth remains 3 × 3 km. The survival district runs separately.

## Dead Streets expansion amendment

The requested survival work extends the Dead Streets map east from 336 m to 900 m, for a river, a long bridge and a far shore. All of it stays inside that separate mode. Exploration keeps its two worlds, their full dimensions and the arch routes, and stays free of combat and progression.

The requested city places add six walk-in buildings to Future Civilization. The shooting range has paper targets only, its guns stay inside, and what visitors buy or train is cosmetic. Exploration stays free of combat and progression.

## Crosstown Heat amendment

The requested open-city action game is a third separate mode, Crosstown Heat. It borrows the streets of downtown and cuts a military base into nine of its blocks. The base, guns aimed at people, police, wanted level, theft and jobs exist only there, with their own save. Future Civilization keeps those nine blocks as city, its full dimensions and its peace: nothing earned in Crosstown Heat changes exploration, and exploration stays free of combat and progression. Names, map, characters and jobs are original. There are no payments.

The gang round (phases G1 to G9 in `docs/NEXT_FEATURES_PLAN.md`) extends this mode only. It gives four districts of the same streamed streets their own buildings and ends the land in the west with a shore and a sea. Future Civilization keeps the original blocks there as well.
