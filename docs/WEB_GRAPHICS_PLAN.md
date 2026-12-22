# Worlds Beyond · Web graphics plan

**Decision proposed** · Keep Next.js, Three.js and WebGL 2 as the production platform. Start with one measurable comparison at River bend and the Conservatory. Improve the surfaces, light and silhouettes players see up close before increasing how much of the world the browser draws.

**Planning baseline** · GitHub main at `52f3ba7`, including the Ice Age valley, new game modes and Cloudflare static export. This document proposes eight sequential pull requests. Costs, device targets and schedules are estimates. No new assets have been acquired.

### What players should notice

- **Jurassic Earth.** At the water’s edge, pebbles give way to damp soil. The river reflects the bank. A dinosaur plants its feet on a slope, turns to eat and carries the rider without sliding through the saddle.
- **City.** A wet road catches headlight reflections. From Skyline Tower, neighborhoods have distinct silhouettes. At street level, the doors, curbs and stairs match where people can walk.
- **Dead Streets and challenges.** The nearest attacker reacts clearly to a hit. Distant crowds remain readable in fog. Rain, reflections and camera effects leave checkpoint gates, boss warnings and hazards visible.

### Delivery map

| Order | Player-facing result | Key dependency | Person-weeks |
|---|---|---|---|
| 1 | Four presets, stable frame pacing | Reproducible device captures | 1–2 |
| 2 | Believable ground, roads and surfaces | Quality settings and asset limits | 2–3 |
| 3 | Sunlight, night lighting and atmospheric depth | Calibrated materials | 2–4 |
| 4 | Living forests, water and ice | Light and reflection budgets | 2–4 |
| 5 | Animated dinosaurs and flying reptiles | Rig and motion tests | 4–8 |
| 6 | Detailed city blocks and interiors | Shared architectural kits | 3–5 |
| 7 | Detailed vehicles and cabins | Street lighting and wheel anchors | 3–5 |
| 8 | Animated people, zombies and bosses | Shared rigs and crowd limits | 4–7 |

**Scope boundary.** The estimate covers representative asset families and reuse across the game. It excludes an entirely bespoke art library, gameplay redesign, Electron packaging and a production WebGPU port. Keep every existing mode, saved position, world extent and traversal route usable across quality settings.

## 01 · Performance and graphics presets

The current Low/High choice appears in `main.ts`, `arcade.ts` and `zombie.ts`. Low starts at a different pixel ratio in Dead Streets. `FrameBudget` adjusts scale from 0.65 to 1.0. In `display.ts`, reaching 0.75 can disable expensive effects until reset unless High was forced. Measure these paths before changing them.

### Proposed starting limits

| Setting | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Primary test device | Phone | Integrated GPU | Gaming laptop | Desktop GPU |
| Test viewport | 800 × 450 | 1280 × 720 | 1920 × 1080 | 1920 × 1080 |
| Target fps | 30 | 30 | 60 | 60 |
| p95 frame interval | ≤40 ms | ≤40 ms | ≤20 ms | ≤20 ms |
| Typical texture edge | 512 px | 1,024 px | 2,048 px | 2,048 px |
| Shadow proposal | Contact patches | 1 × 1K | 1 × 2K | 2 × 2K cascades |
| Decorative foliage | 25% | 50% | 80% | 100% |
| Detailed scenery radius | 50 m | 80 m | 120 m | 160 m |
| Ambient occlusion | Off | Off | Half size | Higher samples |
| Reflection source | Sky tint | Environment map | Planar, capped | Planar + local probes |
| Anti-aliasing trial | Native or off | FXAA | SMAA | SMAA |
| Texture and target estimate | 96 MiB | 192 MiB | 384 MiB | 640 MiB |

Viewport sizes are CSS pixels. Log actual drawing-buffer size and pixel ratio separately. The scenery radius controls decorative detail only. Keep distant terrain, skyline and hazards visible. Ultra permits individual 4K textures only where a matched capture shows a benefit. The memory row is an application estimate for resident textures and render targets, not a browser VRAM reading.

### Rules for automatic adjustment

1. Start unknown touch devices on Low and other devices on Medium. Keep explicit Low and High URLs for compatibility. Separate a player's preferred preset from the effective quality shown in diagnostics.
2. After warm-up, reduce scale by 0.1 after two consecutive one-second windows above the frame budget. At the floor, reduce reflection updates, occlusion samples, shadow range and cosmetic density in that order.
3. Recover one step after ten stable seconds below 90% of budget. Ignore hidden tabs, loading and pauses. Log each transition and its reason. Prevent automatic upgrades beyond the chosen preset.
4. Keep a diagnostic lock for fixed-quality comparisons. If a buffer fails to allocate, release it and resume through the direct renderer. Preserve controls, simulation frequency, accessible cues and user preferences.

## 02 · Asset production and delivery

### What already exists

`src/assets.ts` caches GLTFLoader promises, uses MeshoptDecoder and supports skeleton cloning and embedded models. The four GLBs under `public/models` are explorer, commuter, local and reef. Audit these and their credits before adding other art. The opening text in `docs/ASSET_REGISTRY.md` describes an earlier procedural baseline.

### Intake checklist

1. **Source.** Prefer original or verified CC0 assets. Investigate Poly Haven and ambientCG for surfaces, and Kenney or Quaternius for prototypes. For Sketchfab, OpenGameArt, BlenderKit and Mixamo, check the exact item and terms. A free download alone does not establish web or offline redistribution rights.
2. **Record.** Enter source URL, creator, license version and evidence, modification rights, required attribution, original hash, export settings and reviewer in the registry. Add required credits to the game, offline bundle and notices. Reject unclear rights or unsupported redistribution.
3. **Prepare.** In Blender, apply transforms in meters, document forward axes, place pivots and name attachment nodes. Export GLB with clips, bounded skeletons and consistent material slots. Keep editable originals outside the runtime bundle.
4. **Optimize.** Validate glTF, generate distance variants and test Meshopt decoding. Trial KTX2/Basis with locally shipped transcoder files. Tag color textures as sRGB and keep normal, roughness, metalness and occlusion data linear. Check normal orientation, seams and mipmaps on real devices.
5. **Verify.** Capture neutral lighting, noon and night. Reject missing clips, inverted faces, floating feet, black materials and assets that shift collision anchors. Measure compressed transfer and decompressed GPU cost separately.

### Proposed per-asset review limits

| Family | Near / middle / far triangles | Near materials | Compressed near download |
|---|---|---|---|
| Hero dinosaur | 45k / 12k / 2k | 3 | 4 MiB |
| Human or zombie | 18k / 5k / 800 | 2 | 2 MiB |
| Vehicle with cabin | 35k / 9k / 1.5k | 4 | 3 MiB |
| Tree family | 5k / 900 / 8 | 2 | 1 MiB |

**Streaming contract.** Show a procedural fallback immediately. Request nearby detail with a two-download queue on Low. Share immutable meshes and textures, clone poses per actor, cancel stale placements and discard late results after travel. Evict unreferenced detail first. Never dispose shared resources while another cell uses them. A failed download must leave the game playable and allow a later retry.

## 03 · Establish the baseline and surfaces

### PR 1 · Graphics settings and frame pacing

**Build first.** Extend `scripts/profile.mjs` beyond its current Low city and Earth start views. Add repeatable routes, warm-up, device metadata, cold-load timing, frame percentiles and JSON output. Save matching reference images before altering the renderer.

- Introduce one typed settings resolver shared by the three game entry points. Put Low, Medium, High, Ultra and Auto in the settings menu with a short description and a reset action. Show effective resolution and any downgraded effects.
- Store a versioned preference separately from world saves. Resolve URL override, saved preference and Auto in descending priority. Treat corrupted storage as Auto. Rebuild only affected render targets on resize or preset change.
- Extend `performance.ts` and `display.ts` with the recovery rules on page 2. Apply frustum culling to cosmetic meshes, batch repeated props and measure shader warm-up. Keep city physics and wildlife simulation independent of visual detail.

**Accept when** changing settings ten times, rotating a phone, restoring WebGL context and reloading preserve the player position and controls. Confirm all three entry points use the same preference. Compare fixed and adaptive runs. Reject repeated quality reversals during a stationary 60-second capture.

**Fallback** · Retain the existing two-level renderer behind a temporary switch until the settings migration passes recovery and mobile tests.

### PR 2 · Terrain and physically based materials

**First comparison.** Use the gravel ford, a rainy city intersection and the Ice Age shoreline. Match camera, exposure, clock and weather. Check that each surface reads correctly at walking height and from a mount.

- In `ground.ts` and `earth.ts`, blend gravel, mud, moss, basalt, snow and ice by height, slope, river distance and frost. Use world coordinates to keep texture scale consistent across cell borders. Suppress normal detail in the distance.
- Build a small reusable set for asphalt, painted markings, concrete, brick, glazing and metal. Add wear near curbs and vary roughness with rain. Keep road markings and pooled water clear of depth conflicts.
- Use the asset checklist to ship one compressed material set and a small fallback. Count texture samplers before adding extra layers. Restrict the first playable view to 1 MiB of additional critical downloads above the measured baseline. Stream the rest later.

**Accept when** the ford, original arches and frozen lake routes pass unchanged, no obvious seams appear at mixed detail levels, and the city floor leaves legs and pool edges visible. Disable compressed texture support in a test and verify fallback on the static and offline builds.

**Fallback** · Restore the original generated tile maps per surface family. Keep the underlying height field and saved coordinates unchanged.

## 04 · Light, atmosphere and landscape

### PR 3 · Lighting and cinematic effects

The current High renderer already applies depth-based occlusion, bloom and water reflections. Improve exposure and shadow stability first. Compare alternatives against this existing treatment with one change enabled per capture.

- **Sun and shade.** Review `sky.ts`, `shade.ts`, `lighting.ts` and `display.ts`. Stabilize the near shadow map around the moving camera. Test two sun cascades on Ultra, snap to texel increments and tune slope bias on stairs, rooftops and dinosaur feet.
- **Night.** Reuse a bounded pool of nearby light sources, with distance hysteresis to stop lights flickering as traffic passes. Reserve slots for player headlights. Use emissive windows, traffic lenses and lava at range. Protect the brighter night visibility already requested.
- **Atmosphere.** Start with height fog and cloud shading. Trial half-resolution sun shafts and a small volumetric cloud sample count on Ultra. Compare current occlusion with GTAO at matched cost. Apply tone mapping once and test color grading in the photo capture path.
- **Comfort.** Keep depth of field optional in photo mode. Leave motion blur off by default. Respect reduced motion and avoid flash-heavy storms. Keep HUD text outside post-processing.

**Accept when** fixed dawn, noon, sunset, storm and midnight captures show clear steps, pedestrians, sparring prompts and road signals. Reject light leaks in interiors, shadow swimming or clipped highlights that hide lava boundaries. Drop any optional pass that breaks the frame limit.

**Fallback** · Bypass each new pass independently. Preserve the current direct rendering path and release all unused targets.

### PR 4 · Vegetation, water and natural environments

- Replace the nearest repeated plants with layered fern, conifer and palm families. Use instanced meshes, shared wind parameters and stable per-cell seeds. Transition to simple billboards at distance. Keep trunks and path clearance identical.
- In `mirror.ts`, update a single prioritized visible water plane at reduced resolution. Skip offscreen reflections. Omit the water itself from its reflection pass. Use flow normals, depth tint and shoreline foam for River bend, spray at waterfalls and underwater haze at Blue Reach.
- Add fractured ice, snow-dusted rocks and ridged glacier faces at the lake. Keep the eastern walking corridor clear. Trial distant wave shading only on visible open water. Preserve the safe swimming and frozen traversal surfaces.

**Accept when** a continuous flight across forest cells shows no density jumps, swimming never renders a mirrored sky underwater and passing the lake in both directions leaves no retained reflection targets. Compare the river, conservatory pools and glacier on Low and High.

**Fallback** · Disable reflection updates and extra wind layers first. Keep static water tint and the existing vegetation atlas available.

## 05 · Wildlife and city architecture

### PR 5 · Animated dinosaurs and flying reptiles

**First playable sample.** Start with Frost and Tundra at the lake. They exercise different body shapes, feeding, rider seats, sparring and close-up photography. Approve that pair before exporting the other families.

- Map the existing species and resident IDs to optional rigs in `ecology.ts`, `grazers.ts`, `herd.ts` and `flight.ts`. Cover the runner, raptor, Stegosaurus, Camarasaurus, river sauropod and pterosaur. Reuse scaled and proportion-adjusted juvenile rigs where appropriate.
- Author idle, turn, walk, run, feed, strike, recoil and guard clips where applicable. Give flying reptiles launch, powered flap, bank, glide and landing states. Blend by simulation speed and phase. Match stride length to distance traveled and adjust foot placement on slopes.
- Attach rider, muzzle and camera anchors to named bones. Preserve the game’s existing torso and herd collision footprints. Drive damage and feeding from simulation events. Animation playback cannot trigger duplicate attacks or alter trust.
- Cap active mixers by tier. Reduce update frequency at range and use the current procedural rigs for missing variants. Preserve silhouette and movement phase during swaps. Check the field guide, nests, stampedes, ring courses, Eruption Escape and Dino Survival.

**Accept when** every rideable family can be fed, mounted, saved, reloaded and dismounted. Review slow-motion footage for saddle drift, sliding feet and wing discontinuities. Verify the river herd still yields, the lookout herd still flees, and sparring outcomes match across tiers.

**Fallback** · Select the procedural rig by species or clip failure. Never migrate existing bond IDs to an asset filename.

### PR 6 · City architecture and interiors

- Create three reusable architectural kits for storefronts, residential blocks and civic towers. Give each a distinct entrance rhythm, glazing depth, balcony profile, signage and roofline. Start at Sol Café, the library and Skyline Tower.
- In `architecture.ts`, `facade.ts`, `highrise.ts` and `furnish.ts`, align modules to existing doorways and floors. Keep visual detail separate from physics shapes. Use material atlases, instanced furniture and simplified distant windows. Avoid rendering every floor behind opaque walls.
- Stream the current room, visible neighboring rooms and lift destination ahead of arrival. Preserve solidity during unloading. Check the street from above during gliding and the skyline from street level.

**Accept when** a pedestrian and the player can enter, use stairs and elevators, reach the roof and return. Verify clear doorways, unobstructed conservatory paths, visible feet and pools, correct lift alignment and no signs floating across windows.

**Fallback** · Switch an affected building family back to its current facade and retain its collision, navigation and interior data.

## 06 · Vehicles, people and the undead

### PR 7 · Vehicles and cabins

**First sample.** Compare the same parked car, moving bike and bus at street level, from the driver’s seat and in the rear-view chase camera. Test at night and in rain before converting the remaining vehicle families.

- Map body variants in `vehicles.ts`, `fleet.ts`, `driving.ts` and `cockpit.ts`. Define wheel centers, axle distances, steering pivots, seat position, sight lines, door hinges, mirrors and headlight origins in meters.
- Animate wheel roll from distance and tire radius. Feed steering and suspension from existing vehicle state. Set up brake lights, indicators, dashboard instruments, entry and exit poses. Hide invisible cabin geometry for distant traffic.
- Keep NPC takeover, speedometers, terrain driving, traffic avoidance, zombie fuel use, race checkpoints and ghost timing unchanged. When race opponents are available, share their visual vehicle pool. Keep collision hulls independent of body detail.
- Trial cosmetic scratches and broken light covers using existing impact events. Defer deformable crashes, tire failure and new repair mechanics to a separate gameplay proposal.

**Accept when** switching between driver and chase views at speed causes no missing road, floating wheels or opaque windshield. Repeat takeover and exit after a crash. Verify a vehicle impact respects boss health and that normal movement resumes after exiting.

**Fallback** · Restore the existing body per model. Disable cabin components and extra lights independently while keeping driving state intact.

### PR 8 · Humans, zombies and crowd animation

- Extend the current explorer, commuter and local assets through `avatar.ts`, `runner-rig.ts`, `gait.ts`, `street-life.ts` and `zombie.ts`. Build reusable skeletons with clothing, stature and palette variation. Keep recognizable silhouettes for runners, heavy enemies and bosses.
- Retarget licensed or original walk, sprint, stop, stair, seated, riding, swimming and hit-reaction clips. Align hands to controls and feet to steps. Blend into grapple and glider poses using the current movement state. Preserve work on those mechanics from parallel development.
- Reserve the nearest animation slots for threats and the player. Update middle-distance actors less frequently. Use instanced low-detail bodies at range. Match animation time when crossing levels. Prototype a small pool of short-lived ragdolls only if profiling permits.
- Ensure cues for attacks, stagger and boss phases remain distinct in low light. Do not change population, target selection, damage or pathfinding when reducing visual cost.

**Accept when** crowded lift boarding, stair use, a boss wave and a dense horde run without disappearing actors or late hit feedback. Check race spectators where present, Train Surfer poses and the player’s shadow in both camera views.

**Fallback** · Keep existing figures for unsupported rigs. Disable ragdolls before reducing nearby animation quality.

## 07 · Verification and release evidence

### Repeatable route set

| Route | Test sequence | Inspect and record |
|---|---|---|
| River and glacier | River bend → ford → Floodplain → lake → spar → reload | Terrain seams, scale, reflections, collision and saddle |
| Volcano and flight | Lookout → eruption → escape → Mist Gorge rings | Fog, lava contrast, stampede, wing pose and distant detail |
| City core | Conservatory → library → stairs → elevator → roof | Pool edges, legs, signals, shadow bias and room streaming |
| Moving city | Rain at night → take over bus → race → glider descent | Headlights, tire contact, skyline and streaming stalls |
| Dead Streets | Drive → exit → dense wave → boss → restart | Input, crowd load, hit cues, fog and resource cleanup |
| Challenges | One complete run or deterministic replay per challenge | Gate visibility, ghost timing, obstacles, lava and raptor silhouettes |

### Device and measurement protocol

1. Capture production builds on a physical Android phone with Chrome, iPhone with Safari, integrated Windows laptop with Chrome or Edge, Apple Silicon Mac with Safari and discrete GPU desktop with Chrome. Include Firefox for WebGL compatibility. Record device, GPU, OS, browser, battery mode, viewport, pixel ratio and actual buffer.
2. Compare base and branch using the same saved pose, simulation time, weather, input recording and camera. Use fixed seeds or a recorded scenario where randomness matters. Capture Low and High everywhere, then the highest supported tier. Run once cold and three times warm. Exclude 15 seconds of warm-up from each 60-second timing run.
3. Store median, p95 and p99 frame intervals, stalls above 100 ms, draw calls, triangles, active mixers, loaded cells, estimated resident bytes, transfer size and time to first controllable frame. Use GPU timers only where supported and discard disjoint samples. Report the worst route as well as medians.
4. Run a 30-minute phone soak and 20 portal round trips. Compare resource counts after identical settled returns. Investigate monotonic growth, context loss, visible thermal slowdown and any input freeze. Software Chromium is useful for correctness and image inspection. It cannot establish hardware fps.

### Merge criteria

- Pass type checks, unit tests, production build, relevant browser tests, static export and offline smoke checks. Keep baseline and candidate captures in the PR. Label unavailable hardware checks explicitly.
- Block on lost saves, inaccessible routes, broken mobile controls, missing content, crashes, unlicensed assets or visual changes that conceal gameplay cues. Review any p95 regression above 10% on the same tier or startup regression above 500 ms under matched conditions.
- If a baseline already misses its target, preserve its existing default until measured improvement. Keep expensive additions opt-in where evidence is missing. Do not claim a tier is supported until it passes the physical device checks.

## 08 · Delivery, ownership and follow-up

### Execution order and staffing

The eight estimates total **21–38 person-weeks** for one experienced graphics generalist using available assets. Re-estimate after the first hardware profile and the first animated pair. Custom modeling, motion capture, licensing delays and hardware procurement can extend that range.

| Review point | Accountable role | Evidence and decision |
|---|---|---|
| After PR 1 | Rendering engineer | Agree on device baselines and supported defaults |
| After PR 2 | Technical artist | Approve material scale, rights and compression workflow |
| After PR 4 | Graphics lead | Keep or remove expensive effects using matched captures |
| After PR 5 | Animation lead | Approve shared rig, seat and fallback conventions |
| After PR 8 | Release owner | Sign off on every mode, packaging and device limitations |

One person can cover multiple roles. Art research may run ahead while implementation proceeds in order. Split a large PR into reviewable slices if required. Merge shared renderer changes before dependent asset work. Recheck main before each branch, especially for other sessions changing stunts, gliding, racing, wildlife and graphics settings.

### Validation commands and rollout

Run from a clean checkout using the project’s Node version and locked dependencies. Build the standard Next.js version before Playwright. The Cloudflare export changes build output, so use a separate job or run it last.

```sh
npm ci
npm run check
npm test
npm run build
PRODUCTION=1 npm run smoke -- effects.pw.ts graphics.pw.ts mobile.pw.ts recovery.pw.ts
npm run offline
npm run build:cloudflare
```

Add PR-specific suites such as `spar.pw.ts`, `stunts.pw.ts`, `modes.pw.ts`, `drive.pw.ts` and `outbreak.pw.ts`. Run the full browser suite at release checkpoints. Serve the standalone HTML locally with outside requests blocked. Check models, textures, decoder files and credits in both the standalone file and Cloudflare’s `out` directory. Test missing assets and stale cached files.

**Release record.** Give each PR a base SHA, changed modes, art attribution, paired screenshots, profile results, test output, remaining risks and rollback switch. Keep immutable asset URLs across releases. Verify deployment status separately for each host. On regression, disable the affected effect or asset family, then revert the isolated PR if needed. Preserve save data.

### Later renderer decision

After PR 8, profile a dense forest and a large horde. If GPU work dominates, prototype a browser WebGPU path on one scene, including shader migration cost, startup and fallback. If animation, physics or streaming dominates, optimize those first. Consider Electron separately for installers and local asset packs. Neither is a dependency for this plan.
