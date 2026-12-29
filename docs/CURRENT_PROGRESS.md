Foundation — Node 24 and npm dependencies installed. Registry, terrain addressing, visitor snapshots and collision helpers in src. Browser integration pending. Run npm run dev after assembly.

First integrated checkpoint — both streamed scenes, inhabitants, passage, audio, snapshots and controls assembled. npm run build passed (large JS chunk warning), npm test passed 9 checks. Chromium software WebGL rendered both worlds. Hardware performance, round trips and landing validation pending.

Navigation checkpoint — fixed city pavement clipping and pointer-lock loss during menu jumps. Added crossing preparation and retreat cleanup, direct URL entry, low-detail culling and scripted Playwright verification. One return trip passed before staging changes. Running the 20-trip stress check.

Packaging checkpoint — 20 return trips passed on 4837187. Added waterfall spray, segmented walkway inlays, title framing, standalone HTML packaging and a software profile. All landmarks opened in the standalone document served over HTTP. Low profile now reduces leaf geometry without removing trunk collisions. See PERFORMANCE_REPORT.md.

## Original packaging checkpoint

| Area | Status |
|---|---|
| Extents | 900 Jurassic cells and 400 city cells addressed, 100 m per side |
| Navigation | Direct entry, look, walking, brisk movement, footprint sliding, slope and water guards, recovery menu, two-way arch and per-world saves implemented |
| Jurassic | River, ford, falls, seeded forest and four animated procedural sauropods on a 96-second behavior cycle |
| City | Enterable conservatory, plaza, tower families, planted terraces, 172-second train loop and scheduled pedestrians |
| Presentation | Sky, solar cycle, fog, wind, shadows, shaders, spray, stereo synthesis, motion and quality controls |
| Tests | Clean Git archive of 7fdd75f installed with npm ci. TypeScript, 9 unit tests, production and offline builds and 1 Playwright smoke test passed. Earlier 20-return stress test passed. Both spawns and 11 additional landmark jumps verified in Chromium over HTTP. See views for screenshots. |
| Remaining | See KNOWN_ISSUES.md for placeholders, untested hardware performance and deferred work. See NEXT_TASK.md for the next route check. |

Start with npm run dev from the root. README.md covers controls and packaging.

## Next.js migration

Next.js 16 App Router, React 19 and Zustand now host the TypeScript simulation. Start with npm run dev on port 3000. Production uses npm run build and npm start. The offline command separately packages the same explorer. Nine unit tests passed and the Playwright journey passed on Next.js dev and production servers. Both production worlds and the offline Earth view each rendered one canvas in Chromium. The original 20-trip test and timing data predate this migration. No changes to world dimensions, procedural assets or save format.

## Architecture and ecosystems

Added stepped towers, an enterable library, a rebuilt rail exchange, crowd spacing, a reactive herd, stratified gorge walls, waterfall sheets, changing skies and rain. Chromium rendered both worlds, station, city street, library, gorge and shower. First screenshots exposed a canopy/sign overlap and flat reading-room lighting. Type checking and 13 tests passed, including three obstacle-aware route tests in src/routes.test.ts. Next work covers visual fixes, saving and touch controls.

## Local progress and mobile controls

Added browser-session metadata to the existing per-world saves, automatic active refresh, reset position, a storage warning, and independent walk/look touch gestures. Playwright exercised both worlds, multi-touch, rotation and reset. Rechecked the landscape frame after waiting for resize. The library now has warm shelf lighting, oak flooring and an unobstructed sign. Day/night stills verified in Chromium. Real phone testing pending.

## Runtime improvements

Replaced 17 individual arch draws with a shared instance batch. Keep outgoing terrain detail while replacements load and reject distant collision boxes before checking corners. Audio now follows scheduled train positions and rain. Type checks, 15 unit and route tests and both production journeys passed. Added safe retreat when a destination fails and a dedicated fault-injection test for the next full run.

## Release verification

A fresh Git archive of 0eacccb passed npm ci, type checking, 15 tests, Next.js production build, standalone packaging and three Playwright browser journeys on an alternate test port. The journeys cover desktop exploration, phone gestures and rotation, both worlds after reload, reset, and a simulated texture failure followed by safe retry. A separate 20-round-trip production run passed before the recovery adjustment. Standalone HTML was exercised over HTTP. See PERFORMANCE_REPORT.md for measured software performance and NEXT_TASK.md for physical device testing. No public deployment.

## Rendering lifecycle

Low quality retains up to 25 tiles. Quiescent menus stop redrawing, hidden tabs suspend audio and simulation, and WebGL loss cancels in-flight travel. The restored renderer redraws the saved pose before enabling resume. Type checks, 16 unit tests, production build and the existing three browser journeys passed. The new context-loss test passed after narrowing its alert query to exclude the Next.js announcer.

## Elevated rail and recovery

Both Future Civilization stations now support instant lifts, walking along the platform, timed boarding, first-person rides, arrival, fast-forward and reload aboard. See [boarding](views/platform.jpg) and [carriage](views/car.jpg). The train position follows the same schedule as the exterior model. Low quality limits streaming to 25 cells. Idle menus stop drawing, hidden tabs suspend audio and a restored graphics context returns to a paused visit.

TypeScript, 19 Vitest checks, the Next.js production build, standalone packaging and five production Chromium scenarios passed. The standalone file served over HTTP passed the rail scenario as well. The extended routes are accelerated collision checks. Physical phone, hardware frame timing, listening and sustained memory checks remain open.

## West plaza

[Two tower bases](views/west.jpg) open onto the avenue. Walk forward from [Sol Café](views/sol.jpg) to visit the [coffee bar](views/cafe.jpg), or choose [Tide Gallery](views/tide.jpg) for the sculpture hall. Type checking and 22 tests passed, including visits from the conservatory and a long-step collision test for both storefronts and the library. Inspected Chromium renders of the standalone build. Added relief panels after the first review. Upper stories remain exterior models.

## Wildlife and visitor collisions

[Herd meadow](views/bend.jpg) and [River watch](views/pass.jpg) are new landing points. The four sauropods slow for visitors and react to nearby herd members. Their delays persist with the world clock. A [drinking animal](views/bank.jpg) creates spreading rings on the river. Two long-tailed pterosaurs bank, glide and climb over the channel. Torso and leg footprints block walking. Tails, necks, fliers and crowds have no rigid-body contacts.

The first gallery browser route stopped at a street planter before reaching the window. The revised test verifies the planter, sidesteps and checks the glass. It also walks into the café, stops at the counter, reloads, walks out and visits both Jurassic viewpoints.

Type checking, 26 unit and route checks, the Next.js production build, standalone packaging and all six production Chromium tests passed. The standalone file served locally over HTTP also passed the new doorway journey. Mobile checks use Chromium emulation.

## Pedestrian contacts and city movement

Planck.js now resolves nearby body contacts in the [conservatory](views/walkers.jpg), streets and [station queues](views/queue.jpg). Visitors accelerate, brake and slide along walls. The camera stride follows distance traveled. Waiting pedestrians hold their places. Moving pedestrians turn with their actual travel and return toward their scheduled routes after contact. Queue changes retain traveler identity, with separate physics on each walking level.

The first café check found that the solver settled by about 1.4 nanometers during sustained input. The test now compares positions to seven decimal places and lets the visitor brake before turning. The platform scenario attempts to walk through a waiting traveler, measures the separation, reloads, boards and checks arrival at North Terminal.

TypeScript, 34 Vitest checks, the production Next.js build, standalone packaging and all six production Chromium scenarios passed. The standalone file served over HTTP also passed the queue and train test. Physical mobile hardware remains unverified.

## Two floors in the west plaza

Take the [illuminated stairs](views/stairs.jpg) from Sol Café to [Sol Lounge](views/lounge.jpg), or climb from Tide Gallery to [Tide Studio](views/studio.jpg). Each flight rises 5.1 m over 30 steps. You can pause halfway up, reload and continue walking. During testing we adjusted the transition to the landing, moved a plinth out of the path and corrected the lounge floor shading.

Cannon-es simulates the visitor and [loose objects](views/objects.jpg) inside these two buildings. Walk into the ball, [carry a crate](views/carrying.jpg) or drop an object down the stairs. Each tread supports objects. The visitor follows the slope of the staircase for a steady camera. Browser saves retain the floor and object positions and orientations. Leaving the building pauses the objects and releases anything held.

[Nearby pedestrians](views/pedestrians.jpg) have more varied hairstyles, clothing and backpacks. Elbows bend as the arms swing and the body moves slightly at rest. The extra facial and clothing details appear within 16 m.

TypeScript, all 42 Vitest checks, the Next.js production build and seven production Chromium scenarios passed. The standalone build served over HTTP also passed the new stair, reload and carrying scenario. Physical phones remain untested.

## Citywide 3D contact and five more buildings

The [landmark menu](views/city-map.jpg) now identifies seven two-storey destinations. Folio Books has a [bookshop](views/folio.jpg) and reading loft. Cedar House opens onto [guest suites](views/cedar.jpg). Climb through [Fern Market](views/fern.jpg) to a [nursery](views/fern2.jpg), visit the [model workshop](views/atlas.jpg) at [Atlas Works](views/atlasDoor.jpg) or explore [Echo Records](views/echo.jpg) and its [listening room](views/echo2.jpg). Each location has a distinct mural, furniture, signs and separately saved props. They share the same footprint, window bays and stairs. The upper floors above level two remain closed.

Cannon-es now resolves city walking, jumping and pedestrian contacts in three dimensions. Space or [Jump](views/touch-jump.jpg) is available outside the seven two-storey buildings and off the train. The street solver retains momentum through an airborne entrance. A reload restores height and resumes gravity. The train uses its timetable. Lifts still transfer the visitor immediately.

At 9be950a, type checking, all 53 Vitest checks, the Next.js production build, standalone build and seven production Chromium scenarios passed. The standalone build served over HTTP also passed the multi-floor and touch scenarios. A clean archive installed with npm ci from the local cache, passed type checking and built both formats. The standalone output matched byte for byte. Physical phone testing is pending.

## Five elevator towers

Five formerly closed lots now contain 24 accessible floors across [Prism Centre](views/prism.jpg), Juniper Lodge, [Aurora Hall](views/aurora.jpg), Canopy House and North Exchange. Together with the seven earlier two-storey buildings the city now has twelve multi-floor landmarks. Each new building has a [walk-in elevator](views/lift.jpg), a continuous route via successive stairs, a crate and ball on each level and a labeled [floor selector](views/lift-phone.jpg). See the [atrium](views/atrium.jpg), [reading room](views/prism-books.jpg), [sky garden](views/garden.jpg) and [lookout](views/lookout.jpg).

The first lift test revealed that friction on the moving platform slowed walking at the sill. The platform now uses an explicit frictionless contact material. The stair route also exposed a tight aisle beside the display furniture. The right-hand furnishings were moved inward. The final route climbs all five flights at Aurora Hall, reloads mid-flight, calls the elevator to floor six and returns to the foyer. Other tests cover every landing, closed shafts, interrupted rides and invalid saved trips. The standalone browser test taps floor six, reloads mid-ride, steps off at 25.5 m, returns by keyboard and walks outside.

TypeScript, 66 Vitest checks, the Next.js production build, all eight production Chromium scenarios, the standalone build and the standalone lift journey passed at 5d82819. Touch verification used Chromium emulation. Physical phone testing is pending.

## Museum, aquarium and workshop visits

Four former exterior lots now have three accessible storeys each. Lumen Observatory has a planet hall, lunar landers and a telescope deck. Coral Aquarium has reef, kelp and moon jelly displays. Ochre Ceramics shows vessels, pottery wheels and kilns. Switchback Cycles has a showroom, wheel workshop and repair stands. The city now has 16 multi-floor buildings with 50 accessible floors between them, including nine elevator towers. The original library and conservatory remain open.

A pair of pedestrians visits the nearby building. Guests walk in through the front doors, stop to browse and return to the pavement. A passenger in each active tower also calls the lift, boards, rides, visits successive upper floors and returns downstairs. The lift holds for players near the doors. A player can share the cabin, choose a destination while a pedestrian crosses and resume after a refresh. The pedestrian routes are local and scripted. They can wait behind a stationary player. They use the lifts and have no stair routes yet.

The first shared-ride checks found that a guest could recall the lift immediately after the player stepped out. An eight-second reservation fixed the quick return journey. Static renders also exposed the lower half of a roof dome inside the top floor and kelp extending beyond the aquarium glass. Both were corrected. See [the visitors](views/reef-visit.jpg), [boarding](views/boarding.jpg) and the rendering measurements in PERFORMANCE_REPORT.md.

TypeScript, the Next.js production build, standalone packaging and all 97 Vitest checks passed. The 16 cases in src/clearance.test.ts follow complete trips and compare both pedestrian paths with the fixed footprints on every visited level. The aquarium route passed in a high-detail standalone Chromium session served over HTTP, including player priority and a mid-ride refresh. All nine production Playwright scenarios passed, including the lower-detail aquarium journey in tests/guests.pw.ts, a touch elevator trip, mobile controls, graphics recovery and train travel. Phone coverage uses Chromium emulation. Physical handset tests remain open.

## Pedestrian pathfinding and stair use

The city now uses local A* detours for nearby street walkers and building visitors. A visitor in each of the 16 multi-floor buildings climbs stairs, looks around, descends and returns outside. Another can use the elevator in the nine towers. Different walking speeds, slower turns, short glances and variable browsing times make the two itineraries visually distinct. The [ascent](views/stairwalk.jpg) and [descent](views/returnwalk.jpg) use tread-based foot placement. The active visit resumes after refresh.

All 106 Vitest checks passed. The tests cover all 50 floors, a stationary player, a moved crate, an outdoor barricade, a sealed route, clearance on corners, yielding on a narrow flight, passing beside a rail and reloading partway up and down. TypeScript checking, the Next.js production build and standalone packaging passed. Two Chromium journeys verified the staircase and shared elevator in the standalone build. See KNOWN_ISSUES.md for the limits of local navigation and timetable-based transit.

All 10 Playwright scenarios passed against the Next.js production server in Chromium, including staircase reload, shared elevators, emulated mobile controls, graphics recovery, the two-way passage and train travel. Physical device performance is unverified.

## Dead Streets

Use Zombie mode in the menu or `?world=zombie`. This independent 672 m square district resets on reload and leaves exploration saves alone. Three slow variants share a street navigation field. Survive escalating waves with a pistol, scattergun, carbine or marksman weapon, all with unlimited ammunition. Use E near a green case to swap or near a red cross to heal. Hold click or Space to shoot. Touch uses stick, swipe and Fire.

Original procedural Three.js scenery, characters and props. No new dependencies or external assets. Simplified ray and obstacle bounds, exterior streets only, no persistent score or multiplayer. Checked TypeScript, production and offline builds, unit coverage of pursuit, cover and weapon swapping, and Chromium shooting and pause. Inspected the street and weapon view at 900 × 500.

## Jurassic feeding

Travel to Feeding bank to land south of the first animal, or approach a muzzle within 12 m. Tap Feed dinosaur or use E. A five-second offering animates the shoots, neck and jaw and holds just that animal's route. The meal clock survives browser saves. Amber prairie, Sunlit basin and High fern downs are open fern clearings in the existing terrain. The clearings remove trees and blocking rocks, retaining the natural grades.

Original procedural meshes and animation, no third-party assets added. Checked 12 navigation and wildlife tests, production build, offline bundle and the Chromium feeding scenario. Inspected the bite and the view across Amber prairie. Feeding is repeatable with no inventory requirements. Only the river herd accepts food.

## Motor streets

The city menu recalls Solstice GT, Atlas SUV, Volt sport bike and Coast cruiser to their bays. Use E to drive and to leave once stopped. Use W/S for power and reverse, A/D to steer and Space to brake. Touch controls reuse the stick with a separate brake button. Refresh restores an occupied vehicle at rest. Parked locations are session-only. Eight ambient buses cross two east–west streets.

The fixed-step bicycle model includes wheelbase, limited steering rate, power, drag, rolling resistance, wet grip, braking and lateral acceleration. Oriented vehicle bounds use substeps and refine contacts against nearby blocks. The model is road-bound, with no suspension, crash damage or rollovers. Buses use simple lane following. Original Three.js models, existing Three.js and cannon-es dependencies, no new assets. Checked production and offline builds, TypeScript, 13 driving and navigation tests and a Chromium drive, brake, exit and motorcycle switch. Inspected four rendered street views. The thin-wall test exposed a residual speed after impact. Refining the final contact resolved it.

## Skyline Tower and expansion checks

Select Skyline Tower in the city, then tap the express lift or press E. The north platform climbs to 260 m in eleven simulation seconds, or 2.4 seconds with reduced motion. The 28 m square roof supports walking to all four railings. A compass points out the north landing for the trip down. The saved pose includes travel direction and lift progress.

At altitude, the nearest nine cells keep their street models. The other 391 use instanced architecture generated from the same lot seeds, with simpler profiles, rooftop planting and solar panels. Original procedural geometry, existing Three.js materials and no new external assets or license requirements. See the README for rendered views.

Verified TypeScript and 116 unit tests. A separate clean install from the staged files passed the production build and reproduced the offline HTML byte for byte. Checked the offline lift, rooftop reload and return in Chromium. Mobile Chromium emulation at 390 × 844 also verified firing, driving the SUV, braking, exiting and riding the tower both ways. Physical iOS and Android performance is still unverified.

All 14 production Chromium scenarios passed in 6.6 minutes. The clean build also passed the driving and lookout scenarios after the final panorama and landmark ordering changes.

## Horde encounters
Each wave gains one compact group of 8 to 15 infected after three kills or 18 seconds. Red armbands mark members with 60% extra health. The HUD counts survivors. Original articulated Three.js models use rounded body volumes, facial features and a reaching gait. They remain stylized. Three outbreak tests, production build and Chromium firing scenario passed. Inspected the updated street view.

## Open city driving
Cars and bikes can leave roads on flat city ground. The city limits, pedestrian portal, buildings and obstacles still block them. The chase camera retracts near walls. The original four vehicles are joined by 380 pairs around town and one pair beside the conservatory. Only nearby models are drawn and reused. Saved rides retain the occupied bay ID. No new assets or dependencies.

123 unit tests passed, including checks of all 766 spawn positions against generated city and transit geometry. TypeScript, production and offline builds passed. Chromium verified driving, switching to a motorcycle, world travel, and taking a new GT across the plaza and reloading. Inspected the paired vehicles and plaza view.

## Dead Streets sound and crowd expansion
Waves start at 240 active pursuers and increase by 60 to 600 plus the red-armband pack. Local neighbor lists limit separation checks. A shared instanced mesh handles distant figures and full rigs are pooled near the player. The start and pause menus have a sound switch. Original Web Audio synthesis covers directional growls, ambience, pickups, hits, shots, injury and reinforcement warnings. No new downloads. Production build, four simulation tests and Chromium toggle, fire and pause checks passed. Inspected the opening street view. Listening quality and phone performance need device testing.

## 80 km² streamed city

The outer limits are now ±5,000 m east–west and ±4,000 m north–south. The city streams up to 25 local cells on Low or 49 on High with separate distant silhouettes. Four expressway starts offer cars and motorcycles, and outer districts add paired parking, parks and regional tower profiles. The old downtown coordinates and bay indices remain intact. The original train loop and bus routes stay downtown. The new scenery uses original procedural geometry with existing materials and dependencies.

Inspected the east and west express stops and north motorcycle view. TypeScript, production and offline builds passed. Chromium covered cars, motorcycles, off-road travel, reloading beyond the old limits and the observation deck. The runtime route test sampled 9.9 km of the east–west expressway every 25 m. A separate Chromium Web Audio meter detected output during survival play and a suspended context on pause.

All 125 tests passed cleanly with one Vitest worker after a parallel run reported a worker timeout.

## Regional transit
Crosstown and Meridian run on separate elevated tracks across the 10 × 8 km city. Each train shuttles every kilometre, dwelling eight seconds per stop. Use West, East, North or South rail or Central interchange from the map. Press E at the street lift to fast-forward and board, then exit at a stop or skip while moving. Transfers at Central require walking between the two lift entrances. The original downtown train remains available. NPC buses run in both directions on corridors across the city. Models are pooled by proximity. Original procedural assets, no new dependencies. Production build and 15 targeted tests passed.

### Street traffic
Cars, motorcycles with riders and buses stream around the player on straight, two-way routes across the grid. The central plaza axes stay clear. Traffic observes timed lights and brakes for nearby obstacles, pedestrians, crossings and queues. These drivers do not turn or plan detours around prolonged obstructions. Collision avoidance cannot guarantee against sudden player maneuvers.

### Dead Streets arsenal
Eight weapons include a rapid SMG, heavy repeater, timed bouncing grenades and impact rockets. Explosive crates restock after 15 seconds. Separate reserves stack in lots of five. Q or Cycle switches to available reserves and empty weapons return to the held firearm. Blasts check walls and distance and only damage infected.

### Wave bosses
The final kill in each reinforced wave summons a boss. Iron Maw charges, Spore Queen pulses after a warning and Ravager speeds up as it loses health. Their base rigs and attack types rotate every three waves. Later encounters vary in tint, timing and rank, gaining 200 HP per wave. A health meter and warning text remain visible during the fight. Killing the boss unlocks the next wave.

All 134 Vitest checks passed. The Next.js production and offline builds passed. Chromium covered regional transit, driving, shooting, explosive pickups and switching. A separate test scene skipped to the first boss for visual inspection.

### Junctions, lane changes and local detours
Cars and motorcycles choose straight, left or right at junctions. They slow for curved exits, signal and yield to conflicting traffic. Buses normally follow their corridors but can divert around closures. Vehicles use oriented Cannon boxes near walkers. Expressway cars and bikes check both ends of the adjacent lane before merging over 18 m. Ordinary roads retain one lane per direction.

Drivers check exits for nearby fixed obstacles, parked vehicles, walkers, the player and stopped queues. If the through road is blocked they try a parallel street and recheck each turn on the way back. Drivers wait when every exit is blocked. This is local planning within streamed streets. Drivers already trapped mid-block on a narrow street wait for clearance. There is no global route planner or guaranteed collision prevention against abrupt incursions.

Three 180-second simulations at 20 Hz near (200, 200), (2400, 1600) and (-700, -400) with a stationary vehicle recorded 481 turn starts and 42 distinct merging vehicles. No NPC pairs overlapped by more than 1 cm on both horizontal axes in those samples. Inspected a rendered right turn in Chromium. The indicators use original procedural geometry. No third-party assets or dependencies added.

All 141 Vitest tests passed, along with type checking, production and offline builds, and four production Chromium driving and regional rail checks.

### Introduce the seventh-night Blood Moon in Dead Streets
Two-minute cycles with faster night pursuit, invasion siren, 180 attackers and a midnight Titan. Dawn restores health and awards five rockets. Tested cycle transitions.

### Bring drivable vehicles to Dead Streets
Seven vehicles with fuel, damage and ramming. E beside the car behind the starting position. WASD and Space to brake. Tested collisions and exit.

### Open abandoned supply depots for scavenging
Gold-striped warehouses have two entrances, shelving and caches. Gold cases grant scrap and service the nearest car. Tested entrances and loot.

### Build destructible barricades and proximity traps
B spends two scrap on a barricade. T spends three on a trap. Tested solid placement and trap kills. Infected wear down walls.

### Add Sirens, Pouncers, Blisters and boss reinforcements
Pink Sirens rally nearby attackers. Cyan Pouncers sprint. Lime Blisters burst at close range. Wounded bosses summon four Pouncers. Tested rally and burst.

### Simulate predator pursuit and herd flight in Jurassic clearings
Three local groups graze, scatter, regroup and repopulate. Predators rest after a catch. New original procedural rigs. Hunt test passed.

### Befriend Fern at Amber prairie
Offer shoots three times at three-second intervals to earn trust. E toggles stay and follow. Tested save restoration and following. Companion follows directly without pathfinding.

### Ride Fern and fly a pterosaur from High fern downs
R or touch to mount and dismount. Flight tracks terrain at 45 m. Landing checks for clear ground. Reuses the procedural flier. Mount tests passed.

### Dive into Blue Reach with swimming reptiles and fish
E enters the 102 m submerged river reach and returns to shore. Look up or down to control depth. Original animated marine rigs, submerged vegetation and water fog. Tested swimming and saved dives.

### Progress, achievements and minimaps
Living runs save locally every three simulation seconds, on pause and on page exit. Ten achievements persist across worlds and new runs. A north-up minimap shows nearby threats, vehicles, supplies, defenses and exploration landmarks. Updated the center cache placement after browser testing found that its position could overlap the first wall.

152 unit tests passed. Six production Chromium checks passed covering taming, riding, flight, diving and underwater reload, survival saves, feeding, shooting, rockets and emulated mobile navigation. Type checking, the Next.js build and offline bundling passed. Inspected rendered views of Fern, the pterosaur, Blue Reach and Dead Streets. Physical mobile hardware and extended play balancing remain unverified. All additions are procedural, with no new dependencies.

### Dead Streets vehicle coverage
New runs have 170 cars, covering all 169 intersections within 12 m. Seven-car saves retain the active vehicle and skip occupied new bays. Models are pooled within 115 m. Original canvas car icons use blue for available vehicles and gray for empty or disabled ones. Markers near the center and rim are offset slightly for readability. No new assets or dependencies.

All 154 unit tests passed, along with type checking and both production and offline builds. Inspected the minimap and entered the new car at (-4, -10) in Chromium. The sound toggle check failed during concurrent browser testing. All three targeted browser checks passed on an isolated rerun.

### Jurassic companions and assisted flight

Fifteen named animals across four ground mount types have independent saved trust, positions and follow settings. Legacy Fern saves keep their original identifier. Nearby green and gold dinosaur icons indicate tameable and trusted animals respectively. The pterosaur now accelerates, banks, glides and flares for touchdown. Its speed and height appear during flight. A landed pterosaur remains available locally until a landmark jump or reset. Wing clearance near trees and direct companion movement remain approximate.

The new Three.js models, animation and canvas silhouettes are original procedural artwork. No new assets, licenses or dependencies. TypeScript, all 156 unit tests, the Next.js production build and offline packaging passed. Inspected River bend, Sunlit basin and flight in Chromium with software WebGL. Physical mobile hardware remains untested.

Three targeted Chromium checks passed covering Fern, flight, diving, herd feeding and the new Stegosaurus ride. The Ember check passed on rerun after removing an extra Resume click because reload already restores active play.

### Dead Streets vehicle collisions

A boss now takes up to 150 damage per ram and needs over 3 m separation before a second hit. Fuel tracks actual distance. A stopped car consumes no fuel and a single obstacle strike costs at most 25 hull points. Walking and eight potential exit locations use the same rotated car footprint. If every exit is obstructed, the prompt reports a blocked exit.

All 161 unit tests passed, including prolonged boss contact, a 60 m/s collision with sustained throttle and exits at three angles. Three production Chromium tests passed, including exiting an angled wreck and walking beyond interaction range with the D key. TypeScript and production and offline builds passed. Inspected the district on foot in software WebGL. No new artwork or dependencies. The reported instant loss of fuel was not reproduced independently of hull damage.

### Milestone 1 — streaming and profiling
Kept the existing instanced scenery and two geometric detail tiers. Nearby terrain and collision data have priority over idle-time distant generation. Browsers without idle callbacks keep incremental loading. A bounded cache holds up to 12 retired terrain meshes per world. The optional stats display and adaptive resolution apply to both exploration modes. No new artwork or dependencies. Idle work still uses the main thread. Software WebGL timings do not predict device frame rates.

Type checks, production and offline builds, 162 tests and Chromium walking passed. The software renderer measured 5 fps with 111 draws and 15 loaded cells during the city sample.

### Milestone 2 — shared GLB pipeline
Blue Reach uses Microsoft's CC0 BarramundiFish as an artistic stand-in for small schooling fish. The original procedural fish remain the error fallback. The loader caches promises, shares geometry and PBR textures, clones skeletons per instance and supports Meshopt. The standalone exporter embeds local models. Textures use JPEG compression for transfer, so decoded GPU memory still matters. Cache lifetime is the page lifetime and is intended for the current small catalog.

Type checks, 162 tests and both builds passed. Chromium downloaded the 320 KiB GLB on demand and rendered the school at 4 m depth.

### Milestone 3 — explorer
Added a CC0 Quaternius Adventurer with procedural joint animation, a retractable chase camera, lower crouch view and slower movement, jump pose, assisted jumps at low city obstacles and a reach-and-lower vehicle entry. Entry is a visual transition, doors remain static. Crouch retains the standing collider and ledges use the existing rigid-body contacts. There is no free climbing or motion capture. First person stays the default. The survival camera is unchanged.

Type checks, 162 unit tests and both builds passed. In Chromium the V and C toggles and forward movement worked with the rig visible in the city.

### Milestone 4 — light and atmosphere
The High preset uses a generated half-float sky with an HDR sun patch for roughness-dependent environment reflections. Sky lighting responds to storms and daylight. Shadow targeting is quantized to texel-sized steps, with softer PCF shadows and warm ground bounce. A single instanced pass approximates occlusion around ground-level city footprints. Rain lowers paving roughness. The Low preset skips HDR reflections and directional shadow maps. Reflections approximate the horizon and do not show moving traffic. No new external assets.

The first High preset Chromium sample produced 130 draw calls and 399,018 triangles. SwiftShader frames sometimes exceeded one second, revealing a sampling problem. The budget now measures sub-1 FPS rendering and still rejects long pauses of five seconds or more.

Rerun passed 163 tests, type checks and both builds. High-quality Chromium exploration rendered without shader errors and scaled to 65 percent at 1.2 fps on software WebGL.

### Milestone 5 — downtown
The central 500 m square receives street lamps, slatted benches, curb joints, tactile strips, drains and stop bars on ordinary roads. Four lots have distinctive signs, balcony or ventilation treatments and enterable ground floors. Furniture and walls feed existing collision blocks. The district is procedural, with no new third-party assets. No purchasing or tenancy system. Upper floors of these four addresses are exterior shells. Existing detailed venues continue to handle multilevel exploration.

The new approach tests caught two addresses misaligned with the lot grid by one metre. Corrected both and checked each approach in quarter-metre increments, including SUV clearance at Canal Parking.

Passed type checks, 167 tests, production and offline builds. Chromium walked 10.7 m through Orchard Grocer from the map stop with all 25 low-detail cells loaded.

### Milestone 6 — animated residents
Two CC0 Quaternius pedestrian models share source geometry and use per-instance clothing colors and skeletal poses. Nearby commuters and visitors use a distance-sorted pool (four visible in Low, eight in High). Fallback instances remain while loading and during stair traversal. Motion comes from actual walker phase and speed. Paired residents in the Conservatory and outside Orchard take turns gesturing. They react to passing visitors and rain. The exchanges are silent and scripted. Physical mobile performance and crowd transitions at the detail boundary still need device testing.

Corrected a regression test that assumed a fixed first speaker. A browser check also found a startup race with the Dead Streets sound control. The button now waits until its listener is ready. Tested the standalone document over local HTTP with touch emulation because Chromium blocked file URLs.

All 168 unit tests, type checks and both builds passed. Production Chromium passed touch navigation, survival and crowd tests. The standalone touch test also loaded the player and nearby rigs.

### Milestone 7 — Model chassis springs, weight transfer and sliding impacts
Shared city and survival physics use damped pitch and roll, a load-sensitive slip angle and swept glancing contacts. Planar motion remains an approximation without independent wheel travel or rollover. No new assets. Type checks, both builds, 36 driving and survival tests and Chromium driving, braking and exit passed.

### Milestone 8 — Build car interiors and first-person bike and car controls
Split vehicle shells, translucent glass, custom lighting details and procedural instruments reuse Three.js. The city cockpit displays actual speed, estimated gear and simulated revs. Mirrors remain decorative. Type checks, both builds, 25 tests and Chromium GT and Volt cabin checks passed.

### Milestone 9 — Synchronize storm lighting, wet roads and spatial weather audio
Seeded gusts, mist, lightning, delayed thunder and surface drying follow world time. The weather and vehicle audio is synthesized. Reduced motion disables lightning. Type checks, both builds, 18 tests and the sound-enabled Chromium storm check passed. Audio quality needs listening on hardware.

### Milestone 10 — Give downtown residents schedules and traffic-aware reactions
Three named residents follow repeating 20-minute days including errands, shopping and work. Scheduled activity text represents intent. Gestures and collision avoidance use nearby vehicle motion. Other citizens retain the existing timetable. No new assets. Type checks, both builds, 25 tests and the Chromium delivery-route check passed.

### Milestone 11 — Add city jobs, credits and property deeds
Three optional checkpoint routes include a vehicle-only taxi run. Two deeds provide rental income per job. Ownership is economic only. Fast travel is allowed and the career is stored locally, separate from position resets. Type checks, production and offline builds, 19 tests and a Chromium delivery, purchase and refresh passed.

### Milestone 12 — Animate Jurassic riders and bring storms to Dead Streets
Mounted explorers follow animated trunks and bank in flight. Dead Streets shares rain, fog, reduced-motion lightning, delayed thunder and wet tyre response. Type checks, both builds, 181 unit tests and 3 Chromium checks passed including mounted travel and a seeded storm. Rider poses are procedural and may clip on wide backs.

### City traffic takeover
Use E or tap Drive near an NPC car, motorcycle or city bus. The vehicle keeps its heading and speed. Stop before leaving it. Parked transfers remain in the active city session. Refresh restores the currently occupied vehicle at rest. Bus driving uses a 6.1 m wheelbase, a taller clearance envelope and a separate cab viewpoint. East bus crossing is a convenient place to try it. Traffic arrival times vary.

TypeScript, production and offline builds, 189 unit tests and four production Chromium driving tests passed. A separate 700 × 410 Chromium run verified the map shortcut, speedometer placement and cab view. No physical phone test.

### Ember Peak and night skies
Ember Peak uses the Jurassic terrain height function, glowing channels, a drifting ash plume and periodic ejecta. Eruptions are visual and cause no damage. The procedural Milky Way and three fictional city planets share the sky cloud texture. No new assets or licenses. Brighter moonlight and ambient illumination preserve the existing clock. Dead Streets also has brighter night fog and directional lighting.

TypeScript, 193 unit tests across 25 files, the production build and the standalone build passed. Chromium at 700 × 410 on low quality rendered Ember Peak and Planet avenue in daylight and darkness, River bend and Orchard Grocer at night, and a nighttime storm in Dead Streets without browser errors. Physical phone performance remains unmeasured.

### Ember Peak eruptions and escape
A browser-local random seed and the saved world clock determine the timing, duration and strength of each eruption. A warning precedes each blast. The ground shader and contact checks use the same winding channels. The molten core drains health, while the surrounding glow, ash and airborne rocks are visual. The 100-point health pool regenerates after four seconds out of lava. At zero the visitor is moved to the lookout. The ridge herd follows staggered escape paths and returns as the flows cool. Nearby following companions retreat, while mounted animals stay under player control. Distance and direction shape the delayed Web Audio blast, rumble and roar. No new assets or licenses.

TypeScript, production and standalone builds passed. All 197 unit tests passed, then 14 focused tests passed again after tuning the escape timing and plume. Two sound-enabled production Chromium scenarios at 780 × 440 verified the warning, eruption, lava injury, rescue and retained trust. Sound levels on physical devices remain unverified.

### Ember summit and valley trail
Ember Peak moved west to keep the original valley intact. The streamed bounds are now 12.8 × 5 km. A graded 3.76 km walking trail links River bend to the rim via the lookout. The 1,260 m rim and 4.7 km footprint are ten times the original. The dry trail and rim are excluded from lava damage. The old volcano coordinates are now ordinary terrain. Other off-trail slopes may still be too steep.

TypeScript, both builds and 201 tests passed, including 360 outward departure checks, a high-altitude flight with reload, and the 7.52 km round trip with streamed collisions. Chromium passed two eruption tests plus a summit movement and refresh check. Procedural geometry and materials only.

### Manual train operation
Passengers can take over the central loop, Meridian and Crosstown. The service clock for the driven line follows throttle and braking. Trains stay on their existing tracks, stop automatically at stations and reverse at regional terminals. The driver can return to passenger mode. The current cab, service offsets and speed survive refresh. The forward view is a nose camera. Traffic signals and free steering do not apply to trains.

TypeScript, production and offline builds and all 204 unit tests passed. Two Chromium checks passed, covering regional takeover and refresh in motion, braking and passenger handoff, and a central loop takeover with emulated touch at 800 × 480. No physical phone tests or new art assets.

## Conservatory and city ground repairs

Junction signals now skip the central crossing, where the conservatory stands and no traffic runs. src/signals.test.ts covers the crossing and its neighbours. The city floor is one plane in place of a base plane plus a quad for every 100 m lot. SwiftShader in Chromium 159 drew those quads over nearby objects when they crossed the camera plane. A bare Three.js scene with a floor and a box shows the same fault, so hardware renderers are probably unaffected, though that has not been checked. Long road slabs can still cover their lane markings in software renders.

Three browser tests chose landmarks by menu position and had failed since the volcano landmarks were added. They now select by name.

## Stunts, wildlife and photography

- **Leaving vehicles and trains.** F jumps out of any moving vehicle, which rolls on and parks itself, or out of a train at any point on the line. Falls and jumps end in a roll, never in death. Runaway speed is capped at 20 m/s for the thrown player.
- **Railway running.** src/tracks.ts describes the loop and both regional decks as solid surfaces. Stairs at regional stops and the two loop platforms lead onto them. A train that catches a runner throws them clear.
- **Glider and grapple.** src/aerial.ts holds both. The glider opens from the tower, a roof or a fall. G runs a line up to 130 m to the roof edge of the building in view. Upper storeys now have collision, matching the drawn tiers. The skyline overview follows the player above 25 m instead of only existing around Skyline Tower.
- **Wildlife.** Five nests hold hatchlings that greet a calm visitor and hide during a tremor. Packs circle their clearings and nine animals run the lava-free lane at the Ember Peak lookout during an eruption. Calls are synthesized and positioned. Runner and grazer parts are merged per joint, from about forty draw calls an animal to seven.
- **Gorge ring run.** Thirteen rings above the river at Mist gorge, flown on the pterosaur. A miss adds four seconds. The best time is stored in this browser.
- **Photo mode and field guide.** P freezes the world and frees the camera within 45 m. Five looks apply to the view and to the saved JPEG. Ten guide entries are filled by photographing the subject.

Checked by src/stunts.test.ts, src/adventure.test.ts and tests/stunts.pw.ts. Glide performance and the gorge times come from simulated flights, not from play on a phone.

## Game modes

[Street Racing](views/mode-race.jpg), Train Surfer (since removed), [Eruption Escape](views/mode-escape.jpg) and [Dino Survival](views/mode-hunt.jpg) start from the menu. Exploration still has no combat or progression. The first three share one shell for menus, controls, pause, results and records (`src/arcade.ts`). Their rules are plain modules without rendering (`race.ts`, `surf.ts`, `escape.ts`), so tests can drive them. They reuse the streamed worlds with wildlife, traffic and transit switched off. Dino Survival passes its own map, pack and save key to the Dead Streets rules.

Scripted drivers finish all three circuits, the train line can be completed from many random starts, and each mount can outrun the lava. Tests also check that the viaduct and the circuits are clear of buildings, that a raptor pack reaches the player through the trees and that every supply crate stands on open ground. Cooled crust now breaks up the lava on Ember Peak in exploration too.

Reviewing renders exposed raptors walking backwards, crates inside trunks, faint road arrows and a Start button below the fold on short phone screens. All four are fixed. Type checking, 243 unit tests, the production build and all 39 production Chromium tests passed. Rendering used software WebGL, so frame rates on real devices are not measured.

## Graphics pass

- **Dead Streets and Dino Survival** now use the exploration sky, sun, moon, clouds and rain (`src/sky.ts`) with ACES tone mapping and shadows. `sunClock` maps their two-minute day onto the world clock. A torch comes on after dark and each shot lights the street. Both accept `?quality=low` and start on Low on touch devices.
- **High quality effects** (`src/display.ts`). The scene is drawn into a half-float target, then contact shading from the depth buffer, bloom and tone mapping follow. Lava, lamps, lit windows and the moon glow. If a device cannot hold its frame rate the effects switch off until quality is chosen again. `?quality=high` keeps them on.
- **Night lighting** (`src/night.ts`). Street lamps now line both street directions. Every lamp and headlight near the visitor paints a pool of light on the ground, on Low too. On High the six closest lamps and the first two vehicles also light walls, people and cars.
- **Water** (`src/mirror.ts`). The river and the conservatory pools mirror their surroundings on High within about 90 m. The picture is half size and refreshed every other frame.
- **Shadows** (`src/shade.ts`). A second, coarser shadow map continues past the sharp 35 m area to 150 m. It is redrawn every 12 frames. This edits a Three.js shader chunk, and a unit test fails if a future version no longer matches.
- **Dinosaur skin** (`src/hide.ts`). Rideable and grazing dinosaurs share the herd's scale texture, sized in metres, with mottled coats and darker backs.

Views: [night street](views/night-street.jpg), [river reflection](views/river-mirror.jpg), [Dead Streets after dark](views/dead-streets-night.jpg), [raptor skin](views/raptor-skin.jpg). No new assets or licences.

Reviewing renders exposed a torch that lit the gun, lamp halls that washed out, reflections hidden by haze and striped contact shading on flat ground. All are fixed. Type checking, 249 unit tests, the production build and all 45 production Chromium tests passed, including one High quality run of each world and mode with no shader errors. Frame rates on real devices are not measured.

## Icon

Browser tabs, bookmarks and phone home screens show the menu's orbit and star emblem. `src/app/icon.svg` is the source. `favicon.ico` (16, 32 and 48 px) and `apple-icon.png` (180 px) are rendered from it and need to be exported again if it changes. Original artwork, no new licences.

### Ice Age valley and dinosaur encounters

The frozen lake lies 900 m east of Floodplain in Jurassic Earth. Frost and Tundra use the existing companion save format. Ground mounts stop against other dinosaurs using torso footprints. Heads and tails may visually overlap. Sparring with named animals is voluntary, uses independent stamina and ends on withdrawal or reload. The snow, ice cliffs and dinosaurs use procedural geometry and existing materials. No new assets, dependencies or licenses.

TypeScript, production and offline builds passed. All 210 unit tests passed, including both Floodplain routes, river herd clearance, strike timing, blocking and withdrawal. Two selected Chromium production tests passed in 48.4 s, covering Ember's save and reload and a Frost vs Tundra encounter with emulated touch. Inspected the lake and side camera on software WebGL. The standalone build reached Frost over local HTTP. The managed browser blocks direct file URLs. Physical mobile devices remain untested.

## Rope, hang glider and racing rivals

- **Grapple** (`src/aerial.ts`). The hook takes time to fly, then the rope acts as a length limit under gravity, so the climber lifts off, swings, meets the wall feet first, runs up it and climbs over the edge. The winch eases off in open air to leave room for the swing, and carries part of the weight while the rope is too long to clear the street. Forward reels in, back hangs, and the sides pump the swing. Speed carries into the swing from a glide or a fall, and out of it on release.
- **Hang glider** (`src/aerial-view.ts`). A 9 m sail with battens, airframe, wires and control bar replaces the flat triangles. It unfolds on opening, bends under load and ripples with speed. The pilot hangs prone in a harness, shifts their weight into turns, pulls the bar in to dive, pushes it out to flare and lowers their legs to land. Arms are bent by a small two-bone solver in `src/avatar.ts`, so hands stay on the bar, the rope and the roof edge.
- **Racing rivals** (`src/rivals.ts`). Three drivers start ahead of the player and use the player's own car physics along an outside-apex-outside line, with braking points worked out from grip. They overtake, avoid and collide with other cars. Easy, Medium and Hard change how much grip, power and braking they use. The display shows the running order, the radar shows their colours and the results list the gaps.

Views: [hang glider](views/glider.jpg), [grapple](views/grapple.jpg), [racing rivals](views/race-rivals.jpg). No new assets, dependencies or licences.

Simulated races covered every circuit, vehicle and level. All rivals finished without hitting a wall or needing a reset. A careful scripted driver beat Easy, fought closely with Medium and usually finished behind Hard. Simulated grapples in the city centre took a median of 6.4 s, or 4.9 s when reeling in. Type checking, 262 unit tests, the production build and all 48 production Chromium tests passed. Rendering used software WebGL, so frame rates and handling on real devices are not measured.

### Black boxes on High quality

A player's screenshot showed large black rectangles over the evening city. A graphics card can leave a pixel without a valid value, and bloom spread such a pixel into blocks. Highlights measured up to 24,224 in the half-float picture, which overflows at 65,504, and the headlight beams took a power of a negative number just past their edge. `src/display.ts` now mends invalid pixels from their neighbours and caps brightness before bloom, and the beam formula is corrected. tests/glow.pw.ts plants invalid pixels in the scene. The old code turned 97% of that picture black, and the new code draws it normally. The software renderer never produced such pixels by itself, so the original device still has to confirm the fix. Type checking, 266 unit tests, the production build and all 51 Chromium tests passed together with the presets, terrain and light shaft updates.

## Cloudflare deployment

`wrangler.jsonc` serves a static export of the site from Cloudflare Workers. Every page is prerendered, so no server code, storage or adapter is involved. Wrangler runs `npm run build:cloudflare` itself, so the default dashboard commands work. The first version used the OpenNext adapter. It failed in Cloudflare because the default deploy command does not run that adapter's build. `STATIC_EXPORT` switches on the export, and Vercel and `npm start` still run Next.js. Server features such as API routes would need the adapter again. New development package: `wrangler`, which never reaches the browser.

### Share graphics presets and adaptive resolution across game modes

Added persistent Auto through Ultra choices and fixedQuality profiling. Ten changes and reload passed in Chromium. Short baseline on SwiftShader at 832 × 468 had six measured intervals per scene, median 333 ms city and 417 ms Earth. No device tier is certified. Effects currently adapt as a group.

Tests 10 passed (10). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. No hardware performance claims or new third-party assets.

### Add relief, wet asphalt and biome-specific terrain materials

Introduced packed linear height, roughness and porosity maps, slope and ice shading, and rain-sensitive wheel tracks. Both city and Earth rendered on Low. Generated materials avoid runtime downloads. KTX2 distribution and device memory profiling remain open.

Tests 18 passed (18). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. No hardware performance claims or new third-party assets.

### Stabilize sun shadows and add atmospheric light shafts

Snap both shadow maps in light space, adjust bias across the day, light cloud edges and add Ultra depth-aware sun shafts. Odd plaza subdivisions and removing the paving bump fixed the observed Low start view. Inspected Low and Ultra in Chromium. Full volumetric clouds and hardware profiling remain open.

Tests 12 passed (12). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. No hardware performance claims or new third-party assets.

### Add wind-driven canopies, lake fractures and shoreline foam

Layer snow and wind across instanced plants, align flowing water with the channel and skip sky-only reflections. Verified Ice Age valley on Low and River bend on High. Water uses shader motion and the original traversal surface.

Tests 19 passed (19). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. No hardware performance claims or new third-party assets.

### Sculpt dinosaur profiles and animate feeding, bites and mounted strides

Original ring meshes and fused articulated parts add head, foot and torso detail. Gait follows mount travel and wing tips fold in landing. Touch sparring passed in production Chromium. Rigs remain procedural with no external animation clips or terrain IK.

Tests 36 passed (36). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. No hardware performance claims or new third-party assets.

### Detail city facades, shopfronts and interior fittings

Added brick and limestone piers, glazing silhouettes, striped shades, library lamps, lift lobby slats and Skyline Tower bracing. Inspected Sol Café and the reading room. Existing cell streaming and collision layouts retained.

Tests 44 passed (44). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. No hardware performance claims or new third-party assets.

### Ground vehicle axles and improve cockpit detail and braking cues

Added distance-limited cabin trim, mirrors, wheel rims and brake lamps for city traffic and driving. Matched wheel travel to tire radius. Checked GT cockpit and chase cameras and corrected short desktop HUD overlap. Production browser driving and bike swap passed. Door poses and cosmetic crash damage remain follow-ups.

Tests 69 passed (69). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. No hardware performance claims or new third-party assets.

### Prioritize nearby threats and animate pedestrian strides and zombie reactions

Updated gait and pedestrian proportions, throttled distant poses and reserved detailed rigs for the nearest enemies in each group. Added attack and damage reactions independent of simulation state. Tested priority with 1,200 targets. Four browser tests passed for shooting, rockets, wreck exit and the explorer camera. Static export and localhost standalone city smoke passed. No ragdolls or new motion capture.

Tests 275 passed (275). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. No hardware performance claims or new third-party assets.

### Motion data attribution

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
[CMU use terms and Bruce Hahne conversion](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt) permit research and commercial use. Walk 008/08_01.bvh and run 009/09_01.bvh from the same archive, data folder. Project upper and lower leg and arm segments onto the sagittal plane using the hip axis. Sample 32 phases starting at zero-based motion samples 50 and 51 after removing the T pose, spanning 120 and 89 frames respectively. Store angles in hundredths of radians, left then right. No root motion or raw recordings are bundled.

### Retarget CMU walk and run captures to the shared character rig

Blend two recorded gait cycles by speed and sample by travel phase. Preserve airborne, seated and gesture overrides. Verified loops and inspected third-person walking in the city. Other actions still use procedural poses.

Tests 22 passed (22). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Fit the explorer stride to uneven Jurassic terrain

Use two-link leg IK and bounded toe pitch from the terrain height field. Checked ankle reach, slope direction and a third-person walk. Only applies to the grounded explorer, with no collider changes or prop sampling.

Tests 24 passed (24). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Ray march sunlit cloud volumes on Ultra

Integrate a ten-sample cloud layer with wind, shadowing and storm coverage. Keep cheaper skies in reflections, under adaptive load and below Ultra. Inspected the Ultra skyline with effects active. No ground cloud shadows.

Tests 18 passed (18). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Simulate bounded jointed falls for nearby zombies

Six pooled Verlet ragdolls share the crowd draw for two seconds. Ground contact only, no gameplay collisions. Skip bosses, Dino Survival, Low, reduced motion and adaptive pressure. Verified a Medium street kill and tested settling and expiry.

Tests 25 passed (25). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Bound touch display render targets and react sooner to overload

Apply per-tier pixel limits across modes and reduce resolution sooner under severe load. Verified Medium stays within 1.1 million pixels on a simulated 1366 × 1024 tablet at DPR 2. Mobile interactions, presets, avatar and tablet browser tests passed. Static export and standalone localhost smoke passed. Physical phone thermal and frame-time checks remain open.

Tests 282 passed (282). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Sculpt vehicle bodywork and map tire tread and enamel

Original procedural radial tire meshes, shared tread relief and enamel maps across cars, bikes and buses. Reshaped car hoods, glass, roof pillars and wheel arches. Inspected the GT in the city. Existing physics and rig controls retained. No external assets.

Tests 39 passed (39). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Carve shopfront piers and texture tower stonework and awnings

Original fluted piers, travertine masonry with metre-scaled joints and relief, brass bands and woven scalloped valances. Uses streamed near geometry with existing far silhouettes. Verified Sol Café frontage and interior routes. No imported assets.

Tests 56 passed (56). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Model flared trunks and texture palms, conifers and fern fronds

Original bark atlas and tapered tree bases in Jurassic, swept leaf edges, ringed city palm stems and cutout fronds. Kept existing wind, snow and distant geometry paths. Checked city and Jurassic renders plus volcano and Ice Age routes. No external assets.

Tests 35 passed (35). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Shape stegosaur plates and runner tails and refine dinosaur scales

Original ridged plates, layered grazer eyes, tapered runner tail and patterned skin with shared roughness. Fixed UV projection across triangles. Inspected Jurassic start and passed mounted touch sparring. Existing skeletal animation and collision shapes retained.

Tests 28 passed (28). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Driving comparison

Flat, dry simulation starting at 20 m/s with 60 fixed steps per second. Measure coasting at full steering input until heading changes by 90 degrees, then separately apply the brake from the same starting speed to rest. The reference uses the original steering and tyre limits retained by the AI.

| Model | 90° reference | 90° arcade | Stop reference | Stop arcade |
| --- | ---: | ---: | ---: | ---: |
| Solstice GT | 3.32 s | 1.23 s | 22.1 m | 12.4 m |
| Atlas SUV | 3.33 s | 1.23 s | 22.2 m | 12.5 m |
| Volt sport bike | 2.98 s | 1.07 s | 20.0 m | 11.3 m |
| Coast cruiser | 3.00 s | 1.07 s | 20.1 m | 11.3 m |

### Tighten car and bike handling and add rechargeable nitro

Added faster steering, stronger brakes, cornering grip under braking and three-second boost with exhaust jets and a charge indicator in city, racing and Dead Streets. Verified keyboard and touch boost, braking and exit in production Chromium. Kept buses and AI on their previous handling limits. No external assets.

Tests 296 passed (296). TypeScript, Next production build and standalone bundle passed. Chromium SwiftShader render at 700 × 410 CSS pixels with no console or page errors. Hardware performance remains unverified.

### Powered drifts, tyre smoke and vehicle audio

The city, Street Racing and Dead Streets now share rear-wheel slip, countersteering and world-space smoke for the player. Bikes allow less slip. One 128-instance batch fades over one second, with reduced opacity in rain. Original Web Audio synthesis covers firing harmonics, intake, shifting, tyre squeal and boost onset, whistle and release. No external recordings or art. These are approximations of engine behaviour.

303 unit tests and five production Chromium checks passed, including keyboard and emulated touch nitro, powered drift and recovery, race restart and wreck exit. TypeScript, Next production and standalone builds passed. Inspected the 700 × 410 drift capture at 64 km/h. Six-second 44.1 kHz offline Chromium renders for GT and Volt peaked at 0.291 and 0.271 respectively and returned to silence. Physical speakers and mobile hardware remain unverified.

### Remove Train Surfer

Removed the mode, its menu button, swipe input, tests and screenshot, plus eleven screenshots that no page linked to. Its achievement keeps an empty slot because medals are saved by position. Old links open exploration. Running on the city railway is unchanged. On short phone screens the Street Racing options pushed Start out of view, so Start now comes first there. 299 unit tests, the production build and all 54 Chromium tests passed. The next steps are in NEXT_FEATURES_PLAN.md.

### Real zombies in Dead Streets

The infected are now skinned people built from the two CC0 pedestrian models, with ten looks: two Drifters, Warden, Hazmat, Siren, Pouncer, Blister and the three bosses. A shader paints pale skin, veins, dried wounds, torn and dirty clothes, eyes and teeth, with colours, height and build varied per zombie. Bright coats are gone. Types differ by shape, and horde members keep their red armband. No new models were downloaded.

Movement comes from CMU recordings 104_41, 104_42 (zombie walks), 20_08 (zombie march), 91_24 (hurt leg), 91_25 (dragged leg) and 09_01 (run), under the terms in "Motion data attribution". `scripts/undead-motion.mjs` finds the cleanest loop in each file and writes 32 poses to `src/undead-motion.json` (50 kB). The attack is animated in code. Raw recordings are not kept.

Every pose is baked into one texture, so a whole crowd of one kind draws in one call. Four versions per body, from about 6,000 triangles down to 600 to 1,100, take over at 14, 34 and 62 m (5, 15 and 34 m on Low). Zombies outside the view are skipped beyond 16 m. Steps advance with distance covered, and the planted foot drives the body. Measured slip of the planted foot over a walk cycle fell from up to 47% of the distance to 6% or less in 14 of 15 body and walk pairs, and 17% in the last. Feet stay within 4 mm of the ground. Shot zombies fall as whole bodies.

Start waits for the bodies, at most ten seconds. Blocking the model files brings back the earlier bodies, which a browser test covers. Dino Survival is unchanged. Rules, damage and numbers are unchanged.

303 unit tests, the production and offline builds and all 55 Chromium tests passed. Inspected all ten bodies, walk cycles from the side, 60 zombies by day and night, the bosses and a fall. In software rendering at 640 × 360 on Low, a full first wave took 133 to 150 ms per frame against 133 ms with the old bodies. On High with 60 zombies ahead, before the simplest version was added, it was 517 against 400 ms. Real phones and graphics cards remain unmeasured.

### Hits and deaths in Dead Streets

Shots now land on the head, body, arm or leg. The head takes 2.5 times the damage, arms 0.6 and legs 0.7. Bosses take 1.5 times from headshots. When leg damage reaches 45% of a zombie's starting health, it drops and crawls at 45% speed with a weaker bite. Crawlers are saved with the run, and older saves still load. The crawl is animated in code, with each hand planted for half the cycle. Living zombies flinch by the part that was hit.

There are ten falls: crumple, knees, back, forward, spin, thrown, flung, tumble, and two for crawlers. The cause picks a group of two to four, and the same fall never comes twice in a row. A fall starts from the pose on screen and runs on 13 linked points with knees that bend one way. Bodies land on the road, pavements, cars, barricades and walls. They rest for 20 seconds, then sink. The limit is 10 bodies on Low, 18 on Medium, 28 on High and 40 on Ultra, halved when the game lowers its own resolution. With reduced motion, a body appears already lying down and there is no spray.

The Blood setting offers Off, Mild and Full, starts at Mild and is stored in the browser. Off replaces the spray with dust and turns stains brown. No new models, recordings or other assets were added.

Also fixed: since the real zombies were added, Dead Streets bosses were drawn at about half their intended height. They are back to 2.2 times the size of a normal zombie, which matches where shots hit them.

320 unit tests, the production and offline builds and all 57 Chromium tests passed. Over 4,000 simulated falls, no head rose more than 0.3 m after landing. Inspected every fall and the crawl as frame sequences, plus kills on Low and High, a rocket hitting seven zombies, all three blood settings and the three bosses. In software rendering at 640 × 360, `main` and this version measured the same within noise: 167 to 183 against 183 to 200 ms per frame on Low with a large crowd, and 633 against 550 ms on High. Forty bodies falling at once took 0.3 ms per physics step. Sound, real phones and graphics cards remain unchecked.

### Climbing in Dead Streets

The player and the zombies now have a height. Space jumps and vaults onto anything up to chest height, including cars. C crouches. Firing moved to click or F. Falls above about 4.5 m hurt. Touch screens have Jump and Crouch buttons.

Towers up to 24 m have fire escapes with four-metre flights and a loose yellow ladder at the bottom. Eight buildings are open, with doors, rooms, stairs, windows and supply crates on every other floor. Two gangways and four zip lines join roofs. `src/heights.ts` holds blocks, floors and routes. `src/climbs.ts` lays out the buildings, and `src/upstairs.ts` draws them in 56 m batches.

Zombies search one route map that joins the street grid to floors, roofs, ladders and drops. They queue on ladders, climb hand over hand, use the stairs and drop after the player. Pouncers and bosses scale walls. A long fall leaves them crawling or dead. The player can kick a loose ladder away while zombies are on it, set it up again, or block a doorway or stairwell with a barricade. Shots, blasts, falling bodies and blood stop at floors and walls.

Saves are now version 3. Runs from versions 1 and 2 still open. They gain the new crates, and a player caught inside a new wall is moved to the street.

331 unit tests passed. One checks that every crate, ladder and zip line can be reached from the street, and one plays the whole route from street to ladder, roof, gangway, roof, zip line and down again. In the full Chromium run 57 of 58 tests passed. The new climbing test let go of the key too early, and it passed after that was corrected, together with the other six Dead Streets tests. The production build passed. The rules take 0.5 to 0.6 ms per step against 0.2 to 0.4 ms before, and a new run is set up in about 0.2 s. In software rendering at 640 × 360, a crowd took 150 ms per frame on Low before and after, and 517 against 483 ms on High. A fresh start on Low took 167 against 133 ms. Inspected the doors, rooms, fire escapes, roofs, zip line, climbing pose and both phone layouts. Real phones, graphics cards and sound remain unchecked.

### Weapons in Dead Streets

All eight weapons are new models built in code from rounded and turned shapes: a pistol with wooden grips, a carbine with a red dot sight, a pump shotgun, a bolt-action rifle with a scope, a compact SMG with a wire stock, a drum-fed heavy gun, a grenade and a rocket launcher. A shader adds wear, wood grain and scratches, except on Low. Crates show the same models. No assets were downloaded. The code is in `src/arsenal.ts` (models), `src/arms.ts` (hands and movement) and `src/debris.ts` (marks and particles).

Two gloved hands hold each gun. Slides, bolts, the pump and the drum move, magazines drop out and are replaced, empty cases bounce on the ground, and each gun has its own climb, flash, smoke and sound. Dino Survival uses the same weapons.

Guns now have magazines and reload times with unlimited spare rounds. Hip fire scatters slightly and aiming tightens it to 6% of that. The nailed bat, machete and fire axe hit up to two or three zombies in front without a shot. Bullets leave marks and dust on road, stone and wood, and sparks on metal. Saves keep rounds and the carried blade, and saves without them start full with the bat.

346 unit tests, the production build and all 59 Chromium tests passed. The plain surface for Low came after that run. The build, the eight Dead Streets tests and the four mode tests passed again with it. In software rendering at 640 × 360, a crowd took 183 ms per frame on Low against 150 ms before, and 517 ms on High as before. A fresh start on Low took 133 ms. Inspected every gun held, aimed and reloading, the three swings, shots at stone and metal, night, and both phone layouts. Real phones, graphics cards and sound remain unchecked.

### River and Halden Bridge in Dead Streets

The east wall is gone. A 246 m wide river lies beyond a quay with bollards, lamps and four slipways. A suspension bridge crosses it with 6.2 m of clearance, two 44 m towers, sagging cables with hangers, ten wrecks, one stretch where most of the deck has fallen in, and a lifting span in the middle. It is one map with no loading screen. The layout and rules are in `src/shore.ts` and `src/outbreak.ts`, the drawing in `src/river-view.ts`.

- **Crossing.** The span starts raised. Lowering it takes 40 seconds beside the winch and calls the horde. Cars, zombies and the player then cross. Charges raise it again and drop whoever stands on it into the river.
- **Cars** now follow ramps and decks, and sink if they leave the quay.
- **Water.** Swimming has a current and allows only the pistol. Falls into water do no harm. The level rises by up to 0.75 m in storms.
- **Boats.** Five, with a motor, simple collision and shooting on board.
- **The drowned.** Some of the horde comes up out of the river near the player and climbs the quay or the beach.
- **Saves** keep boats, the span and the height of cars. Older runs open and gain the river.

The larger route grid first made a rule step slower, 0.8 ms against 0.5 ms. Clearing only the cells that were used brought it back to 0.5 ms.

358 unit tests, the production build and all 60 Chromium tests passed. In software rendering at 640 × 360 on Low, a crowd took 167 ms per frame, a fresh start 150 ms, the bridge 50 ms and the quay 67 ms. The quay on High took 217 ms. Inspected the quay, ramp, raised and lowered span, collapsed part, tower top, swimming, a boat, the far bank and the bridge at night. Real phones, graphics cards and sound remain unchecked.

### Jungle on the far shore of Dead Streets

The far bank is a 300 × 670 m jungle with 632 giant trees, five flat-topped hills, boulders, fallen logs, a waterfall with a pool, and a research camp with two cabins, tents, a mast and a lookout. Fourteen tree platforms have vines up and ropes down. A rope bridge crosses the ravine between the two northern hills. The rules are in `src/wilds.ts`, the drawing in `src/wilds-view.ts`, and plants are shared with Dino Survival through `src/plants.ts`.

- **Hiding.** Tall grass hides a crouched, quiet player. The horde searches the last place it saw them. A shot, a swing or a zombie within a few metres ends it.
- **Fungal infected** have 40% more health, their own look and a spore cloud that lasts five seconds.
- **Short sight lines.** A line of sight between trunks averages under 55 m before grass and haze, which is thicker and greener here.

364 unit tests, the production build and all 61 Chromium tests passed. Hiding distant trees and simpler crowns on Low came after that run. The ten Dead Streets tests passed again with them. In software rendering at 640 × 360 the camp took 100 ms per frame on Low and 467 ms on High. Inspected the track, waterfall, rope bridge, camp, a tree platform, a rope, tall grass, the fungal infected and the jungle at night. Real phones and graphics cards remain unchecked.

### Metro and mine under Dead Streets

A real level about 9 m below the map, cut from a list of rooms in `src/depths.ts`. Walls, ceilings, stairs and walking routes follow from that list. What changes during a run is in `src/below.ts` and the drawing is in `src/depths-view.ts`.

- **Metro.** Four stations (Westgate, Mercy Cross, Harbour Row and Southfield) on a flooded line with dead trains, platforms and generator rooms.
- **Mine.** An incline and a shaft with a ladder and a lift, a large chamber, a cart ride, four gas pockets and two galleries that fall in. With both closed, every crate and both exits can still be reached.
- **Light and noise.** Headlamp, flares and five generators. A player who crouches in the dark with the lamp off is hidden, and the horde walks to a burning flare. Starting a generator calls the horde.
- **Drawing.** The street is hidden deep underground, and the tunnels are hidden from the street away from the stairs.
- Building the walking routes was made faster to pay for the larger map.

373 unit tests, the production build and all 62 Chromium tests passed. In software rendering at 640 × 360 a lit platform took 67 ms per frame on Low and 233 ms on High, against 183 ms on Low for a street crowd. Inspected a station on both quality levels, stairs, a train, the line, a generator room, a flare, the mine entrance, gallery, chamber, shaft and rubble, and the phone layout in both orientations. Real phones, graphics cards and sound remain unchecked.

### Safe house, survivors and a way out of Dead Streets

A run now has a goal and an ending. The rules are in `src/haven.ts` and the drawing in `src/haven-view.ts`.

- **Goal.** Four radio parts, one in each region, then power at Mercy Cross, a call from the safe house, 90 seconds until the helicopter arrives and 60 seconds holding the landing site against the horde. Time only counts inside the circle. Boarding shows an ending with the day, kills and survivors, and play can go on.
- **Safe house.** A walled yard near the start with a gate that zombies attack and break. It can be repaired, rebuilt and strengthened three times. Nothing spawns inside.
- **Workbench and chest.** Every gun has three upgrades to damage, magazine and reload. The chest keeps up to five spare guns.
- **Survivors.** A mechanic, a trader and a guard. Each is rescued once no zombie is within nine metres.
- **Scrap.** Every fifth kill adds one, so upgrades do not depend on depots alone.
- **Saves** keep all of it, and older runs open with the goal at the start.

379 unit tests and the production build passed. 62 of 63 Chromium tests passed in the full run. The other, the jungle vine climb, waited for one exact height that the readout skipped. It now accepts any height from 5 m, and all twelve Dead Streets tests passed after that change. In software rendering at 640 × 360 on Low the safe house took 117 ms per frame and a street crowd 200 ms. Inspected the yard from outside and inside, by day and night, the gate, a survivor, two radio parts, the helicopter in the air and landed, the ending and both phone layouts. Real phones, graphics cards and sound remain unchecked.

### Smarter horde in Dead Streets

Zombies now have to notice the player. Hearing, sight and lures are in `src/senses.ts`, thrown objects in `src/lures-view.ts`.

- **Calm zombies.** Five in six start unaware and drift about. They wake when they see the player, are hurt or hear a sound. Each gun has its own range, from 30 m for the pistol to 72 m for the rifle. Every five seconds one nearby picks up the trail, so a run never stalls. A zombie that notices stops, jerks back and growls before it hunts.
- **Lures.** Flares, bottles, radios and car alarms draw everyone in range who is not already close to the player.
- **New kinds.** The Brute breaks a wall in about two seconds. The riot officer and the miner have armour that takes 85% of the damage to one part of the body until it breaks. Officers also walk the metro and miners the mine.
- **Run types.** Horde keeps 240 zombies. Survivor starts with 60 that have 30% more health, move 12% faster, bite 60% harder and give more scrap.
- **Sound.** Growls, footsteps, alarms and radios come from their place, and are duller from behind.
- Body poses moved to a layered texture, because three more bodies would have passed the height some phones allow.

All 389 unit tests, the production build and all 64 Chromium tests passed. A small trim to the riot officer's shin guards came after the browser run. The body tests, the build and the thirteen Dead Streets browser tests passed with it. In software rendering at 640 × 360 on Low a street crowd took 183 ms per frame and a fresh start 167 ms. A rule step takes 0.4 to 0.5 ms. Inspected the three new kinds by day and night, a calm street, a thrown radio, the run choice on a phone and both phone layouts. Real phones, graphics cards and sound remain unchecked.

### Dog, new weapons, armoured cars and a daily run in Dead Streets

The dog is in `src/hound.ts`, the daily run in `src/daily.ts` and the drawing in `src/extras-view.ts`. All models are made in code.

- **Dog.** Follows in a straight line or in the player's steps, warns of hunting zombies out of view within 20 m, and fetches from depots and health crates within 45 m that it can walk to.
- **Weapons.** The flamethrower hits a cone of 9 m, ignores armour, sets zombies alight for three seconds, clears spores and lights mine gas. The crossbow deals 210 damage and is heard from 5 m. Both can be stored and upgraded.
- **Builds.** Nail boards cut walking speed by 70% and turn walkers into crawlers. A turret reaches 22 m and is used up after 160 rounds.
- **Cars.** A ram takes a third of the damage from zombies, half from walls, and hits bosses twice as hard. Spikes hurt whoever claws at the car. The roof gun reaches 30 m.
- **Daily run.** The date seeds the run type, gun, scrap, street supplies and first wave. Best scores of the last seven days stay in local storage.
- **Saves** keep all of it. Runs from before the two new guns still open.

All 401 unit tests, all 65 Chromium tests and the production, offline and Cloudflare builds passed. In software rendering at 640 × 360 on Low a street crowd and a fresh start took 167 ms per frame each, and a street with the dog, a turret and nail boards 117 ms. A rule step takes about 0.4 ms. Inspected both guns, fire on three zombies, the dog, a turret, nail boards, fittings on both car models, the daily run menu and both phone layouts. Real phones, graphics cards and sound remain unchecked.

### Combos and perks

The rules are in `src/perks.ts` and the display in `src/perks-view.ts`. Dead Streets and Dino Survival share them.

- Kills within four seconds of each other form a chain. The multiplier rises every four kills up to ×5. Kills by turrets, fire and the dog count for less.
- Points fill a level bar. A level offers three perks and slows time to a fifth for up to six seconds. A perk can be taken one to three times.
- Points now also make up most of the daily score.
- Chains end when a run is saved and opened again. Points, levels, perks and open cards are kept, and older runs start at level one.

Checked on December 23, 2026: all 409 unit tests and 66 Chromium tests pass, and the production, offline and Cloudflare builds succeed. A fresh start at Low quality took 133 ms per frame in software rendering at 640 × 360. The cards, counter and level bar were inspected at desktop size and at two phone sizes. Real phones, graphics cards and the new sounds were not checked.

### Contracts, a locker and run reports

The rules are in `src/career.ts` and the panel in `src/career-view.ts`. Only Dead Streets uses them.

- The date picks three of twenty contracts, always about different things. Each pays 15 to 30 tags once a day, and all three pay 25 more.
- A run pays a tag for every 200 points, 10 for each wave cleared and 40 for escaping. It is paid whenever the game is paused, so a run given up still counts.
- Eleven locker items: four starting guns, extra scrap, the dog, a ram car, a free perk and three gun finishes. Daily runs ignore all but the finish.
- Ranks follow the tags ever earned, so spending never lowers them.
- The report offers a share button. Text leaves the device only through the share sheet or clipboard, when pressed.
- `wb-career` in local storage holds all of it. Broken data starts afresh.

Checked on December 23, 2026: all 416 unit tests and 67 Chromium tests pass, and the production, offline and Cloudflare builds succeed. A fresh start at Low quality took 167 ms per frame in software rendering at 640 × 360. The panel was inspected at desktop size and two phone sizes. The share sheet was not tried on a real phone.

### Live events

The rules are in `src/live.ts` and the display in `src/live-view.ts`. Only Dead Streets has them.

- The first event comes after 45 seconds outdoors, the next ones 50 to 95 seconds after the last. The same kind never comes twice in a row. Nothing starts on roofs, below ground or on the river.
- Spots are open to the sky and reachable on foot. If there is no fitting spot, another kind is tried.
- Supply drop: 4 rockets, 4 grenades, 4 scrap, a flare and 40 health. It draws zombies when it lands.
- Dead fog: 60 seconds. Beacon: 20 seconds inside a 9 m ring for a perk. Golden zombie: 260 health, 45 seconds, 6 scrap and points. Air strike: 20 seconds, seven bombs in a 13 m circle that hurt the player too.
- The daily dice also draw the events. A running event is part of a saved run.
- Two contracts ask for won events.

Checked on December 23, 2026: all 424 unit tests and 68 Chromium tests pass, and the production, offline and Cloudflare builds succeed. A fresh start at Low quality took 167 ms per frame in software rendering at 640 × 360. All five events were inspected at desktop size, and the banner at two phone sizes. Sounds and real devices were not checked.

### Dinosaurs in the dead city

The rules are in `src/rift.ts`, the T. rex model in `src/rex.ts` and the display in `src/rift-view.ts`.

- A sixth live event, from 110 seconds into a run. The rift stays open for 90 seconds.
- The T. rex has 1300 health and 250 more for each wave. It goes for the closest zombie in sight or the player, walks round buildings on the zombies' own routes, and turns on whoever hurts it. It roars at half health.
- Bullets meet eight spheres along its body. The head takes 1.4 times as much. Blasts, fire, blades and cars hurt it as well.
- A kill pays 500 points before the chain, 10 scrap and a perk. Zombies it eats count for the wave.
- The raptor walks 2.1 times as fast as the player and has 150 health of its own. It follows on foot and catches up out of sight. It cannot climb, swim or go below ground, and gets left where the rider leaves it.
- The T. rex is modelled in code, with no downloaded files. Two achievements and two contracts belong to it.

Checks: types, 431 unit tests, 69 Chromium tests and the production, offline and Cloudflare builds passed. One of three unit runs reported an error outside any test while all tests passed. It did not return in the next two runs and its text was not kept. Low quality took 217 ms a frame on a fresh run and 183 ms with the T. rex close by, on a software renderer that varies between runs. The T. rex, rift, raptor and rider view were inspected at High quality. Sounds, real phones and graphics cards were not checked.

### Racing nights

Rules are in `src/race.ts`, the display is in `src/race-view.ts` and the tests are in `src/race-events.test.ts`.

- **Event** chooses Race, Knockout or Drift. Race is unchanged, and so are the saved best laps.
- **Knockout** lasts three laps with three rivals. The last car over the line leaves after each lap. Solo becomes Medium, because an empty street has nobody to beat.
- **Drift** lasts 90 seconds without rivals. A chain counts up to five times over, one step for every 120 points. Bronze is 1200, silver 3000 and gold 6000. A simulated driver that weaves with the handbrake on open ground scored 7536, and one that never slides scored 15.
- **Paint** has nine colours, shown as swatches and kept with the other choices. Rivals keep their own colours.
- Two achievements: "Last car standing" and "Sideways" for a gold.
- Start now stands above the choices on every screen. With six rows it had dropped below the edge of a phone.

Checks: types, 436 unit tests and the production, offline and Cloudflare builds passed. The full Chromium run passed 69 of 70 tests. The other failed because its search for the "Night" button also matched the new "Midnight" paint. The search is now exact and that file passed on a second run. Menus were inspected at desktop, phone and landscape sizes. Real phones and graphics cards were not checked.

### Bridge sound

A player reported that the bridge in Dead Streets was loud and distorted and then went silent.

- **Cause of the noise:** the open deck lets a whole crowd see the player at once, and each zombie screamed on its own. In the real page the first second started 83 sounds, 65 of them together, and the output peaked at 1.45 times full volume. Every zombie that fell into the river also splashed at full level, however far away, about five times a second.
- **Fix:** a crowd now shouts one after another and at most 12 of its sounds overlap. Falls are heard within 40 m and fade with distance. A limiter holds loud moments below full volume. The same second now starts 9 sounds and peaks at 0.07.
- **Silence:** this was not reproduced. The likely reasons are an overloaded mixer or a phone that stopped the output. Finished sounds now leave the mixer at once, and the game asks for the output again when it stops or at the next touch or key.

Checks: types, 440 unit tests, 70 Chromium tests and the production, offline and Cloudflare builds passed. Levels were measured in Chromium. Nobody has listened to the result, and no phone was tried.

### Front door and controllers

- The [first page](views/front-door.jpg) shows a picture card for both worlds and all four modes, from `src/front.ts`. A card also shows a run to continue, the events won or the best escape. The pictures are renders of this game, 26 to 44 KB each, and the offline file embeds them.
- The card of a world selects it, and **Enter world** starts it. The other cards open their mode at once. The menu during a visit is unchanged.
- Dead Streets and Dino Survival fold their long instructions into **How to play**.
- `src/gamepad.ts` supports controllers with the standard layout in every mode. Buttons press the keyboard's keys, so there is one set of rules. The sticks move and look with their full range, the triggers work as pedals in vehicles, and the directional pad moves through menus. The controller shakes on hits where the browser allows it. Each menu lists the buttons once a controller is connected.
- Unplugging the controller pauses the game.
- Browsers may keep the sound off until the first key, click or touch, because a controller button does not count as one.

Checks: types, 443 unit tests and the production, offline and Cloudflare builds passed. The full Chromium run passed 71 of 72 tests. The remaining one is new and expected a wider window than the suite uses. It passed twice in a row once it set its own size. The controller was simulated in the browser. No real controller, phone or graphics card was used. Front page renders were inspected at four sizes.

### Play-through of the whole game

A robot played every mode with random but sensible input, and a separate simulation ran the rules of Dead Streets and Street Racing without graphics.

Covered: both worlds with sound on, including all 64 places on their maps; all four modes; phone layouts with touch input; the rift, the raptor, bosses, jungle, metro, mine, roofs, safe house and river in Dead Streets; about 1,600 simulated races; and several hours of simulated Dead Streets play with saves in between.

Found and fixed:

- **Letting go of a ladder below a landing** left the player inside the landing, and from there it was possible to walk into the building. The same happened when a shoulder clipped an edge in a fall. 447 of 780 tested drops ended inside something solid before, none after. A fall now begins where there is room for the head, and a player who only touches an edge can no longer push further in.
- **Continuing a run saved while crouched** under a low ceiling moved the player several metres to the nearest open street. The player now stays there, still crouched.
- **The paused menu of Dead Streets** was covered by the mission, the live event and the level bar, which hid the title and the quality setting. They now wait behind the menu.
- **The J key for city jobs** was not mentioned anywhere in the game. The button now reads "J · Jobs" on a keyboard, and the controls and the city guide list it.
- **City jobs did not say what to do.** The list now explains each job. During a job a card names the step, such as "Go to Orchard Grocer to collect the groceries", with an arrow that turns with the view, the distance and the pay. A pink light stands at the place itself. The taxi job first leads to the nearest parked vehicle. Finished steps and the pay are announced.

The bridge was also played for nine minutes without a break. The output peaked between 0.22 and 0.36 of full volume in every minute, never stayed silent, and memory stayed at 123 MB. So the reported silence did not come back in Chromium.

Checks: types and the production, offline and Cloudflare builds passed. Unit tests: 446 of 447 passed in the full run, which shared the machine with the long bridge session. One route test ran out of time there and passed on its own. The full Chromium run passed 72 of 73 tests. The other is new and wrongly expected a start button after a reload. It passed once corrected. The offline file was opened from disk in four modes. Real phones, controllers, graphics cards and audible sound were not checked.

### New bodies for every vehicle

- All cars and motorcycles were [remodelled](views/vehicles.jpg). `src/bodywork.ts` lofts a smooth shell with real wheel arches, and `src/garage.ts` and `src/bikes.ts` add lamps, grilles, bumpers, mirrors, glass, seats, wheels and exhausts. Each borrows the general manner of a well-known kind of car: a rear-engined coupe, a boxy off-roader, a sixties muscle car, an eighties wedge and a plain sedan as cab and patrol car. Every design and name is original, with no logos. They are made in code, so there are no licences to track.
- **Ridgeback V8**, **Zephyr wedge**, **City cab** and **Patrol car** are new. Each has its own weight, power, top speed and engine note. They are parked along the avenue west of the conservatory, stand on the map, drive in traffic and can race. Old parking places, saves and lap times keep their numbers.
- Stop lamps and indicators follow the curve of each body. The patrol car flashes red and blue while the player drives it. The bus keeps its body.
- Driver view shows each car's own dashboard. The driver sits further back where the windscreen does, and looks through clear glass.
- Vehicles of one model and colour share their shapes. Building one more takes 0.3 ms instead of about 30 ms. A vehicle has 15 to 20 draw calls and 15,000 to 22,000 triangles nearby, fewer beyond 32 m when the small parts disappear.
- The first version stopped a race at the countdown, because the new cars had no engine note. A unit test now covers every model's sound, and a browser test races the Zephyr wedge.

Checks: types, 475 unit tests, 73 Chromium tests and the production, offline and Cloudflare builds passed. About 2,000 simulated races with the new cars ran without an error. Renders were inspected for every model, the driver's view, Street Racing, Dead Streets, night and Low quality, all on a software renderer. No phone or graphics card was used and nobody has listened to the new engine notes.

### The end of the map in Dead Streets

A player reported that the game froze at the end of the map. No crash was found: 133 simulated minutes at every border, on foot and by car, raised no error, and neither did browser play at 11 border places on Low and four on High. The far eastern border was only checked by eye. Two things that look like a freeze were found and fixed:

- **The border wall was one flat colour.** Close up it filled the whole picture and did not change while walking. It is now a [concrete wall](views/map-end.jpg) with panels, cracks, a striped band, wire and signs, and the status line says "End of the map, turn around". Dino Survival has a rock face instead. Measured contrast of the close view rose from 0.4 to between 12 and 21.
- **A lost graphics card or an error in one frame left the last picture standing** in Dead Streets, Dino Survival and the other modes. The game now pauses, saves the run, says what happened and offers to reload. It reloads on its own when the graphics return. A single bad frame no longer ends the game.

Also fixed: **Dead Streets and the city jobs saved under the same name** and overwrote each other, which could lose tags or job money. Jobs now have their own save. What survived under the old name goes to the right place. Anything already overwritten cannot be restored.

Checks: types and the production, offline and Cloudflare builds passed. All 478 unit tests passed, though the test runner itself reported one message timeout. The full Chromium run passed 75 of 76 tests. The remaining one is new and measured the wall in an unreliable way. It passed eight times in a row once corrected. The lost graphics card was simulated. Whether either cause is the freeze that the player saw is not confirmed. No phone or graphics card was used.

### Six places to go in the city

- [Gym, club, supermarket, mall, arcade and shooting range](views/places.jpg) stand on the grid along z = 67 and are open to walk in. `src/places.ts` holds the halls, `src/pastimes.ts` the rules of nine small games, `src/outing.ts` the controls and cards, `src/places-view.ts` the people, lights and targets.
- `src/life.ts` keeps the look, the build, bought goods and best scores under `wb-life`. All of it is cosmetic. It never changes speed or strength and unlocks no places, so exploration stays free of combat and progression.
- Guns at the range hit paper targets only. They fire only from a lane, and are handed back at the door. The city has no shot that can reach a person.
- Credits come only from city jobs, the trolley dash and range rounds. Nothing can be bought with real money.
- `src/music.ts` plays five original tunes made in code. There are no recordings and no licences to track.
- Four new achievements bring the total to thirty.
- People indoors cast no shadows, since the roof hides the sun. That halved the club from 629 to 318 draw calls on Medium at night, and the market from 514 to 272. A plain street draws 255. On Low every place stays between 183 and 229.

Checks: types, 498 unit tests, 83 Chromium tests and the production, offline and Cloudflare builds passed. Renders were inspected for every hall, front and game, by day and at night, and on a simulated phone in portrait. No phone, controller or graphics card was used and nobody has listened to the music.

### Radio, tuning and shifts

- **Shifts** (`src/shifts.ts`): taxi fares in a City cab and courier rounds on a motorcycle go on until the player is late. Stops are 80 kerbs around the centre. A unit test checks that each one is free pavement. The rider waits, waves and gets in or out.
- **Tune bay** in Canal Parking (`src/tuning.ts`, `src/wheels.ts`): nine paints, four underglow colours and [hydraulics](views/wheels.jpg) for the seven cars. A kit belongs to a model and is kept under `wb-tuning`. It changes looks only, not speed or grip. Hops in time with the landing go higher, up to a limit.
- **Bounce contest**: the steps of the dance game, performed by the car.
- **Radio**: the five tunes made in code play in every vehicle while sound is on. The station is remembered.
- Two new achievements bring the total to thirty-two. Controllers use the directional pad for the radio and the hop.

Checks: types, 505 unit tests, 88 Chromium tests and the production, offline and Cloudflare builds passed. Renders of the bay, the hops, the underglow by day and night, the card and the waiting rider were inspected. The flying parcel was tested but not seen in a picture. No phone, controller or graphics card was used and nobody has listened to the radio in the car.

### BMX, jetpack and skydiving

- **Freestyle Park** and the **Sky Club** fill the two empty squares beside the conservatory. Ramps and counters are solid for walkers and cars. Both are destinations in Explore.
- **BMX** (`src/sports.ts`): pedalling, slopes, hops, flips and spins follow one small set of rules at 60 steps a second. A key held at take-off keeps pedalling; only a new press starts a trick. A bad landing or a fast hit throws the rider off, and the bike stays where it fell.
- **Jetpack**: up to 320 m, no fuel. Letting go sinks at 2.4 m/s. The pack stays on after a landing.
- **Skydive**: five rings, a parachute that opens by itself at 125 m, and pay by distance from the middle of the target.
- [Bodies](views/air.jpg) reach for the bars, pedals, controls and brake handles. Haze above 290 m hides the edge of the drawn city.
- Three new achievements bring the total to thirty-five.

Checks: types, 512 unit tests, 92 Chromium tests and the production, offline and Cloudflare builds passed. The jet and wind sounds came after the full browser run; the 16 city tests were repeated with them and passed. On Medium, draw calls at the start went from 314 to 323. Riding, a backflip, the jetpack, the fall and the parachute were inspected in renders. No phone, controller or graphics card was used.

### Crosstown Heat, an open-city action mode

- **A separate mode** at `?world=heat` with its own save, `wb-heat`. `src/crosstown.ts` holds the map, `src/law.ts` the wanted level, `src/capers.ts` the eight jobs and `src/heat.ts` the simulation without any drawing. `src/heat-view.ts`, `src/heat-cast.ts`, `src/base-view.ts` and `src/army.ts` draw it. See the [chase](views/heat.jpg).
- **The base** takes nine blocks out of the streamed city in this mode only. `create()` in `src/city.ts` leaves a hole where the mode asks for one; exploration passes nothing and is unchanged.
- **People and machines** reuse the licensed character models with new uniforms, and tanks, jeeps and helicopters are built in code. All eight stories, names and places are original.
- Five new achievements bring the total to forty.
- **Played through by a bot** that walks, drives, shoots and flies without shortcuts. It finished all eight jobs. That run found and fixed: a crash when a shot ended a job, helicopters colliding with cars and people far below them, job vehicles lost to stray fire, crashes that took a third of a car at once, and routes that led through the fence of the base.

Checks: types, 529 unit tests, 99 Chromium tests and the production, offline and Cloudflare builds passed. The armoury came after the full browser run; the seven tests that draw this mode were repeated with it and passed. Draw calls lie between 91 and 186 on Low and were measured up to 538 on Medium at the start. Renders were inspected for the streets, the base, a chase, the tank, the helicopter, the parachute, the shop, night, and a simulated phone in both directions. No phone, controller or graphics card was used and nobody has listened to the sirens and shots.

### Crosstown Heat G1: hoods and gangs

- **Four districts** (`src/hoods.ts`, `src/hood-view.ts`) replace city blocks in this mode only: brick flats and a ball court on Rust Street, hotels, a pier and a wheel at Palmera Beach, cranes, sheds and a freighter at Nine Docks, villas on terraces in Belmira Heights. See [Rust Street](views/gangs.jpg).
- **Four gangs** (`src/gangs.ts`, `src/gang-life.ts`) with their own clothes, hats and cars stand at 20 corners. Each keeps a score of the player from hostile to friendly, saved with the game; older saves load. Harming one pleases its rival. Rivals drive in, get out and fight; a hostile gang also sends a car after the player.
- **A shore** ends the land at x = −600. Beach and quay lead into the sea; the player swims, cars sink, and traffic turns round before the coast.
- **Found and fixed on the way:** police and gang cars skipped a first junction although they had to turn there, and drove into the block instead. They also drove in the middle of the road into oncoming traffic. Both now keep right and turn at the junction.
- **Fairer jobs.** The bot played all jobs again on the new map. It showed that “Loud Neighbours” had been won once in 60 tries, which the notes for the first version did not say. Every shot counted as a crime, so a street fight alone brought four stars; noise now earns one star at most. Crews and gangs also take turns to fire. The courier in “Tail Lights” got stuck in a block because of the same junction mistake. In “Lights Out” any way out of the base counts, and the last chase starts at one star.
- **Messages in every mode** wait for their turn. A finished contract used to replace a new achievement before anybody could read it.
- One new achievement brings the total to forty-one.

Checks: types, 543 unit tests, 100 Chromium tests and the production, offline and Cloudflare builds passed. Draw calls in the districts lie between 87 and 201 on Low and up to 390 on Medium, about the same as at the start. Renders were inspected for all four districts by day and night, the gangs, swimming and a simulated phone in both directions. The bot played jobs one to eight on the new map, not in one unbroken run. No phone, controller or graphics card was used.

### Crosstown Heat G2: turf wars

- **Wars** (`src/turf.ts`): four members knocked out within 75 seconds start one. Three waves of four, five and six follow, two when defending. Leaving for 14 seconds or falling ends it. The police and their stars stay out.
- **Owning a district** raises a flag, recolours the map and fills the corners and parking bays with the player's own people and cars. A ring gathers one credit a second, 600 at most, only while playing. See [Rust Street under a new flag](views/turf.jpg).
- **Attacks** come every four to seven minutes of play on one of the player's districts, never during a job. Nobody there after 150 seconds means it is lost.
- **Ways on foot** (`src/field.ts`): attackers used to stop at fences, stairs, piers and parked cars. A map of the ground around the player now spreads a few hundred cells at a time, knows steps, terraces and parked cars, and leads everybody round corners. Tests put the player at all 20 corners and expect every attacker to reach them.
- **Measured with a bot** that stands in the open and shoots. It took Rust Street, Palmera Beach and Nine Docks in every try, and Belmira Heights in three of five without armour and in every try with it. Attacks lasted 48 to 105 seconds.
- **Black flashes fixed** in Dead Streets, the race modes and this one. When the frame rate is low, the game lowers its resolution, which erases the canvas. These modes did so after drawing, so one empty frame reached the screen each time. They now do it before. A new browser test counts empty frames; it failed in all three modes on the old code.
- **Quick taps count** (`src/held.ts`). A key or button pressed and released between two slow frames was never seen, so a single shot could get lost. It now counts for one frame, in every mode.
- Two new achievements bring the total to forty-three. Owners and money are saved; older saves load.

Checks: types, 553 unit tests, 105 Chromium tests and the production, offline and Cloudflare builds passed. Draw calls were measured at the start and in three districts on Medium, between 283 and 306, and once on High with 402. Renders were inspected for wars, owned districts by day and night, a call for help and a simulated phone in both directions. No phone, controller or graphics card was used, and nobody has listened to the new calls.

### Crosstown Heat G3: your own crew

- **Up to three people** (`src/squad.ts`) join for 50 credits each, at the safe house or in an owned district. Respect opens the places at 10, 35 and 75 points; a job brings 10, a won war 15, a defence 8. Older saves get the respect that their jobs and districts are worth.
- **They follow** round corners with the map of the ground from G2, run to the car, take its seats and lean out to shoot. Whoever falls far behind comes round a corner nearby. See [the crew](views/crew.jpg).
- **Three orders** on X, the crew button and the upper D-pad: follow, hold, attack. An attack ends by itself when nobody is left.
- **They can fall.** Help within 30 seconds puts them back on their feet, otherwise the place is free again. The player cannot hurt them. In a war every member brings one more enemy per wave. Hired guns also shoot at them, and what they do never raises the wanted level.
- One new achievement brings the total to forty-four. Respect and names are saved.

Checks: types, 560 unit tests and the production, offline and Cloudflare builds passed. In the full Chromium run 105 of 106 tests passed; the new crew test clicked a button that a captured mouse cannot reach, was corrected and passed twice on its own. A simulated player who stands in the open won every one of eight attacks with one or three members before the waves were made larger for a crew, and all eight afterwards in Belmira Heights. Renders were inspected for the crew on foot, in a fight, in a car, at the safe house and on a simulated phone in both directions. No phone, controller or graphics card was used.

### Crosstown Heat G4: weapons and fighting

- **New weapons** (`src/gear.ts`): fists, nailed bat, knife, twin pistols, minigun with barrels that turn first, flamethrower, and sticky bombs that ride along on cars until they are set off. Models are built in `src/arsenal.ts`, the poses in `src/heat-arms.ts`.
- **Close combat** (`src/brawl.ts`): three blows in a row, a dive with a pause before the next one, quiet takedowns from behind, and cover behind walls and cars that only helps against shots from the other side.
- **Quiet work:** a takedown or a silenced shot that ends it is no crime and rings no alarm, unless somebody armed looks on.
- **Fire** (`src/blaze.ts`) goes on burning for a few seconds and can jump to whoever stands very close.
- **Extras:** a silencer, magazines with half as much again and a laser sight with a visible point. They are saved, older saves load without them.
- **The scope** of the Marksman fills the view, sways a little and has two steps.
- Two new achievements bring the total to forty-six. See [fighting](views/fight.jpg).

Checks: types, 571 unit tests, 107 Chromium tests and the production, offline and Cloudflare builds passed. Renders were inspected for every weapon and pose, the roll, flames, the scope, the shop and a simulated phone in both directions. No phone, controller or graphics card was used, and nobody has listened to the new sounds.

### Crosstown Heat G5: smarter police

- **The hunt** (`src/chase.ts`): from two stars cars take places beside and in front of a fleeing car and slow it down. From three, two cars and spikes block a straight road ahead. From four, vans bring four people in heavy armour. See [the hunt](views/hunt.jpg).
- **At night** a helicopter only finds what its light falls on, and the light moves slower than somebody who runs or drives.
- **Ways out:** eight badges on the map take a star away and come back after four minutes. Another car, taken unseen, shortens the search. Clothes take three stars away; six outfits are for sale or in the safe house, and are saved.
- **Damage shows** in three steps: dents, a dark bent front, then smoke. Burst tyres shrink, pull to one side and limit the speed.
- **The player's car** now takes 40 percent less damage, because a chase in which cars box somebody in would otherwise end too soon.
- **Jobs.** A bot that drives and shoots without any stealth played three of them on the old and the new version. “Tail Lights” went the same, two wins in eleven or twelve tries. “Getaway” was won in two of five tries before; now it was won once in four, and twice the bot was still driving when its four minutes were over. “Lights Out” was won once in eight tries before and once in eight now, although guards who are not close by lose the player when the lights go out, and the jammed radio shakes off far cars. Because these jobs can stop somebody for good, any job can now be skipped after three failed tries.
- **Fixed in the city as well:** the wardrobe only coloured the patches of the trousers. It now colours the trousers.
- Two new achievements bring the total to forty-eight.

Checks: types, 581 unit tests, 108 Chromium tests and the production, offline and Cloudflare builds passed. Renders were inspected for the road block, the van and its team, the searchlight by day and night, damage, badges, every outfit, the clothes shop, and the game and its menu on a simulated phone in both directions. No phone, controller or graphics card was used, and nobody has listened to the new sound of a bursting tyre.

### Crosstown Heat G6: air and sea

- **Gull Island** (`src/isle.ts`, `src/isle-view.ts`) lies in the bay, 1,400 m west of the middle of the city. It has a beach, a runway of 440 m, two open hangars, a tower, a lighthouse, huts with first aid, and a jetty. See [the island from the air](views/crosstown-air.jpg).
- **Six new machines** (`src/craft.ts`, `src/craft-model.ts`): a small plane, an army jet, a transport helicopter with two rotors, a speedboat, a jet ski and a patrol boat. They wait at the pier, the quay, the jetty, the airfield and at the end of the runway in the military base. All names and shapes are our own.
- **Flying:** speed carries a plane, the nose follows the view, and it levels out by itself. The jet lifts off from the runway of the base, and a test does that every time.
- **The hook** under the transport helicopter lifts an empty car or boat and sets it down elsewhere.
- **Air fights** (`src/air.ts`): from four stars on army jets come in from behind, fire a missile that follows, break away and return. Flares or a hard turn shake a missile off. The player's jet locks on to what flies or drives ahead.
- **Patrol boats** come from two stars on, keep to deep water and shoot from beside the player.
- **Ring races** (`src/course.ts`): one for planes, one for boats, one for helicopters between the towers. A simulated pilot needed 42, 58 and 72 seconds; the prizes are for 54, 72 and 88. Best times are saved.
- **Building the city in time:** a detailed tile takes 0.4 ms in the median and 4.8 ms at the 95th percentile, and the jet crosses one in about a second. The frame rate on a real graphics card has not been measured.
- The number of draw calls on the island is 45, 68 and 84 on Low, Medium and High, against 218, 369 and 414 at the start of the game.
- The rail around the head of the pier now has openings where the boats lie. White streaks no longer cross the open sea.
- Three new achievements bring the total to fifty-one.

Checks: types; 597 unit tests; production, offline and Cloudflare builds; and 108 of 109 Chromium tests. The one failure, the eruption notice in `tests/ember.pw.ts`, passed in all four repeats: a stampede that falls into the same seconds hides that notice, and this phase does not touch Earth. Renders were inspected, including a simulated phone in both directions. A real phone, a controller and a graphics card have not been tried, and nobody has listened to the engines.

### Crosstown Heat G7: heists

- **Three heists** (`src/heists.ts`): the Harbour Mutual bank, the Golden Comet casino and a freighter whose armoured van leaves by helicopter. Each has two preparations, a quiet and a loud plan, and three helpers who each take a share. A repeat pays half.
- **Two buildings to walk through** (`src/plots.ts`, `src/plot-view.ts`), with doors that swing, a vault that has to be drilled and a door that has to be blown. Rain stops at their roofs. See [the bank](views/crosstown-heist.jpg).
- **Story scenes** (`src/scenes.ts`) with fixed cameras and subtitles. The world waits meanwhile. **E** or a tap shows the next line, **Enter** or the button skips the rest.
- **Quiet work:** a guard needs longer to notice somebody during a quiet plan and only sees a takedown within 14 m. A test takes every guard of all three quiet plans unseen. Once anybody notices, the plan turns loud.
- **Police:** a heist never brings more stars than its plan names.
- **A simulated player** on foot, with armour, a pistol and an SMG, played only the part from the arrival to the getaway vehicle. Bank and freighter were won in all ten loud and ten quiet tries each; the quiet casino in twelve of twelve, the loud one in six of twelve. It stayed unseen at the bank in seven of ten tries, and never at the casino or on the freighter, because it follows patrols into their turn. A last change to the freighter's quiet rules was followed by eleven wins in twelve. The way there and the escape were not part of this.
- **Draw calls:** the bank needs 161 to 164 on Low and up to 298 on High, the casino up to 156 and 343.
- Three new achievements bring the total to fifty-four.

Checks: types, 611 unit tests, 110 Chromium tests and the production, offline and Cloudflare builds passed. Random play through all heists found no broken number. Renders were inspected for both buildings by day and night, every scene, the planning table, and a simulated phone in both directions. No phone, controller or graphics card was used, and nobody has listened to the drill and the alarm.

### Crosstown Heat G8: properties and business

- **Seven places to buy** (`src/estate.ts`): two flats, Villa Ondine, Lantern Lock-up and three firms, for 1,200 to 9,000 credits of the game. No real money is involved anywhere.
- **Nine buildings to walk into** (`src/rooms.ts`, `src/rooms-view.ts`) on four blocks that were empty: a gun shop, a clothes shop and a noodle bar on a square with a fountain, the club, the cab office, the lock-up, the car yard, and the villa with its garage. A test walks from the street to every counter, desk and parking place, and another keeps every drive wide enough for a car. See [the club](views/crosstown-property.jpg).
- **Garages** keep up to six cars with their paint, also after a reload.
- **Firms** (`src/firms.ts`) earn only while the game runs and hold ten minutes of income at most. Three jobs each raise it. New in the jobs: passengers who walk to a waiting car, get in, and get out at the end.
- **Cab shifts** go on until the player stops. A test checks 300 rides: no ride needs an average above 47 km/h as the crow flies.
- **The car yard** asks for three models at a time and pays four times the price for them.
- **The club** has guests who dance to the beat, moving lights and music that is muffled outside. With reduced motion the floor changes four times slower. Guests run when shots fall.
- **A simulated player**, with a pistol and an SMG, played every job of the firms from outside the building, four times each with different seeds. Each of the nine jobs was won at least once. “Missing Headliner” sometimes ran out of time, “Dry Night” was lost once in four, and the second car of “Bad Neighbours” was caught within its four minutes in two of four tries.
- **Fixed on the way:** passers-by who were knocked down stayed on the ground for good; a car that starts far away no longer counts as escaped before the player was near it, and fleeing cars stay in the city; on a phone the Nitro button covered Slide and Reload.
- **Draw calls** in and around the new buildings are 156 to 249 on Low, 189 to 492 on Medium and 176 to 550 on High. The club is the most expensive.
- Four new achievements bring the total to fifty-eight.

Checks: types, 628 unit tests, 111 Chromium tests and the production, offline and Cloudflare builds passed. Random play with buying, selling and driving found no broken number, and every state it saved loaded again unchanged. Renders were inspected for all new buildings, the club and the yard also by night, and the panels on a simulated phone in both directions. No phone, controller or graphics card was used, and nobody has listened to the music in the club.

### Crosstown Heat G9: a living city

- **Side work without an end** (`src/calls.ts`): ambulance, fire engine and patrol car wait at their places. Patients walk to the ambulance and get out at the hospital, crates burn until the hose on the roof puts them out, and reported cars flee. Later calls bring more patients, more fires and more pay. During a patrol bumps and stray hits on cars do not count as crimes; hurting people does. See [city life](views/crosstown-life.jpg).
- **Three street races** (`src/derby.ts`) against three drivers. In a simulation the others finished in 118 to 142 seconds.
- **Ten stunt ramps** (`src/ramps.ts`). A test drives over each one and lands; another keeps the way there and the landing free. People can walk up, and cars stop at the back and the sides.
- **Street events** (`src/happenings.ts`): six kinds, with a green dot on the radar.
- **The phone** (`src/phone.ts`, `src/city-map.ts`) has a map with a mark, the camera from the photo mode of the other worlds, three friends to call, and a list of work with distances. The game stands still while the map or the camera is open.
- **Eleven lists** add up to a percentage. A hundred percent brings 20,000 credits and a golden car.
- **Day and night:** twelve guests in the club after dark, six by day.
- **Controllers** can go through the rows of every panel in this mode with the D-pad and X.
- **A simulated player** answered ten to thirteen fire calls in seven minutes, five ambulance calls in the same time in three of four tries, and two or three arrests before it was caught or knocked out in three of four patrols. It won “Four Corners” and lost the two longer races, where it got stuck on corners or came second or third.
- **Found by playing:** patients waited for an ambulance that had stopped 11.1 m away because the limit was 11 (now 14, and a test checks every kerb); the ambulance's time was too short; the ramps were drawn the wrong way round; the button beside the fire engine named another car; and a shift that ended with an arrest told the player to go back to a marker that does not exist.
- **Draw calls** near the new places are 123 to 210 on Low, 185 to 453 on Medium and 269 to 495 on High.
- Five new achievements bring the total to sixty-three.

Checks: types, 652 unit tests, 114 Chromium tests and the production, offline and Cloudflare builds passed. Random play with calls, races, ramps, events and the phone found no broken number. Renders were inspected for both vehicles, ramps, races, events, flames and water, the map and the camera, some of them by night, and the phone on a simulated touch screen in both directions. No real phone, controller or graphics card was used, and nobody has listened to the street music.

### Crosstown Heat: check and polish

- **Rain in the city was broken.** Buildings west or north of the centre wrote `x--50.` into the rain shader, which then failed as a whole. No rain fell in Future Civilization and Crosstown Heat. The browser tests only listened for page errors; those of Crosstown Heat now also fail on a shader error, in rain and at night.
- **Speckled walls:** a rounding error between the corners of a wall mixed two building styles pixel by pixel. The style is now the same across a wall.
- **Checkpoints** in “Loud Neighbours”, “Tail Lights” and “Last Flight”, which are also saved. After a failed story job **E** leads straight back to its start for about twenty seconds, and friends bring a vest.
- **“Tail Lights”:** the courier used to drive off at once, before the player had a car. It now waits until somebody comes close.
- **Car radio** with the five stations of the exploration worlds, on **B**, a button and the D-pad.
- **People in cars:** drivers, officers, the crew and guests sit behind the glass (`src/sitters.ts`). All of them together take two draw calls.
- **Gang members** walk around their group now and then.
- **Small screens:** messages no longer cover the lower part of a low window, with or without touch.

Every world and mode was opened to look for graphics errors, the two exploration worlds and Crosstown Heat also in rain, the first two also at night; none was left. Three trips across the city showed no growing memory. A simulated player won “Loud Neighbours” on its second try with both seeds, and “Tail Lights” on its first with the one seed that finished. “Lights Out” and “Heavy Metal” stay hard: it did not finish them.

Checks: types, 662 unit tests, 116 Chromium tests and the production, offline and Cloudflare builds passed. The two shader tests fail on the old code. The long random play is now split over two files, so that both halves can run at once. Renders were inspected for cars with people, the walls, rain, and the radio button at phone size in both directions. No phone, controller or graphics card was used, and nobody has listened to the car radio.

### Crosstown Heat S1: skills that grow

- **Five skills** (`src/skills.ts`) with five levels each: driving, shooting, stamina, stealth and flying. They grow by use, never shrink, and are saved. Older saves start at zero.
- **Small effects** that nothing depends on: at the highest level crashes and rough flights cost 40 % less, aim spreads 40 % less, a reload takes a quarter less time, a run is 11 % faster, health recovers to 75 instead of 50, and guards need about half as long again to notice somebody.
- Only opponents count for shooting, never passers-by.
- **A gym on Palmera Beach** with a bar and two benches. A round of squats takes seven seconds and needs a break afterwards.
- The phone lists the skills with their progress, the map has a twelfth line, and two new achievements bring the total to sixty-five.

Checks: types clean, 670 unit tests, offline, Cloudflare and production builds. Of 117 Chromium tests 114 passed in the full run; the other three (two counted the lines of the phone, one clicked while the mouse was captured) were corrected and passed in a second run. The gym, the phone page and the level message were looked at in rendered pictures.

### Crosstown Heat S2: your car

- **A workshop** (`src/mods.ts`) for every ordinary car, at Quick coat and in the player's own garages: stop, and a list offers engine, brakes, tyres and armour in three steps, seven colours, neon and six number plates. Cars parked in a garage keep all of it, also in the save. Motorcycles take parts but keep their looks. Buses, vans and service vehicles take nothing.
- **How parts work:** `drive()` in `src/driving.ts` takes four factors, and without them it behaves exactly as before. Measured on an empty road over 402 metres: Solstice GT 12.6 s stock and 11.0 s with everything, Zephyr 11.0 s and 9.6 s.
- **Drag races** (`src/meets.ts`): three opponents in turn on one straight street. No nitro, no traffic, and gas before green makes the wheels spin for almost a second. In simulated races a stock sports car beats the first, one step of parts the second, and only a fully built Zephyr the third.
- **Drift meets:** three places, one minute, points for sliding. A chain counts up to five times and breaks at a wall, and circles on one spot stop counting after two rounds. A simulated driver who only slides through corners gets about 650 points, one who swings from side to side about 13,000; the goals are 1,500, 3,500 and 7,000.
- A thirteenth line on the map's list and three achievements, sixty-eight in all.
- A rival only drives straight on: it does not react to a car in its lane.

Checks: types clean, 678 unit tests, 118 Chromium tests, offline, Cloudflare and production builds. Neon, plates, the workshop list and the start line were looked at in rendered pictures. Not tried by a person at the wheel.

### Crosstown Heat S3: a real story

- **Twelve new jobs in three chapters** (`src/story.ts`), after the eight that were there: a fire at the workshop, a clerk to follow, a race, an auction at sea, a ledger full of names, a siege, listening vans, a van stolen by air and a last evening at the docks. The rival is Kestrel, the one behind it all is Vane. Saves that had finished the old story go on with job nine.
- **Three decisions** with a panel of their own. The first decides how many people attack the safe house, the second how many police follow later, all three together the last scene and the closing line.
- **New kinds of steps:** follow a car without coming too close or losing it, take a picture by aiming, and race a car that drives itself along the streets. In the simulation Kestrel needs 75 seconds for the course of about 1,300 metres.
- **Medals and replays:** gold, silver and bronze by time, listed on the phone under Story by chapter. A finished job can be played again from there for a quarter of the pay. Jobs finished before this version count as bronze, skipped ones have no medal, and a job that goes on from a checkpoint gives bronze.
- **Found on the way and corrected:** the "empty lot" where the freighter heist parks its helicopter was inside the wall of a shed. It is a really empty lot now.
- Two achievements, seventy in all.
- A computer player finished five of the jobs with fighting and driving. "Cold Room" beat it three times in a row and was made easier. The times for gold are calculated from the distance, not measured with people.

Checks: types clean, 685 unit tests, offline, Cloudflare and production builds. Of 119 Chromium tests 118 passed in the full run; the other one still expected eight jobs in the menu, was corrected and passed in a second run. A test plays all twelve jobs with either answer to every question and from every checkpoint. The fire, the pursuit, the race, the decision and the phone pages were looked at in rendered pictures.

### Crosstown Heat S4: strangers

- **Ten odd people with twenty-three stories** (`src/strangers.ts`): lilac rings, a short scene, then a small job. They use the steps of the story jobs, among them following, photographing and racing.
- **Six treasure maps in a row.** The phone shows a map drawn as old paper, without names and with a cross that is not in the middle, and a clue. Whoever stands there digs for three seconds. Every find holds the next map; the last one is on Gull Island.
- **Ten sights for the phone camera.** A sight counts when it is in the picture, near enough and not hidden behind a wall close to the camera. The page gives a hint for the next one.
- **Five legends** (`src/legends-view.ts`) that only appear at night, in the rain or on dry days, and fade when somebody comes within 14 metres. A photo proves them.
- Four more lines on the list of the map, seventeen in all, and three achievements, seventy-three in all. The phone has eight lines now, which is as many as fit.
- Old saves start with no stories told. Whoever already had a hundred percent keeps it.

Checks: types clean, 692 unit tests, 120 Chromium tests, offline, Cloudflare and production builds. A test plays all twenty-three stories and digs up all six treasures. The phone page, the old maps and all five legends were looked at in rendered pictures. Not played by a person.

### Crosstown Heat S5: wear the badge

- **Five kinds of calls** for the patrol car (`src/badge.ts`): a car that runs, a thief on foot, a speeder, a fight, and a car whose driver gets out and runs on. The first call of a shift stays the simple one.
- **Roads closed on request.** The roadblocks of the police (`src/chase.ts`) now also work for the player. The fleeing car squeezes past over the spikes, and on a burst tyre it gives up when the patrol car stays close. Colleagues and cars disappear with the call. The own spikes spare the own car.
- **Chases on foot.** Somebody who runs keeps to the corners of the pavement, away from the player, and stops for breath now and then. In a test with five different runs a steady runner needed about 20 seconds.
- **Five ranks**, from Cadet to Captain. They are never lost.
- **Six cases** at a desk beside the station, each with three clues, one question with three names, and an arrest. A wrong answer costs a quarter of the pay and nothing else.
- Work for the police draws no stars for shots or bumps, but still does for hurt people.
- One more line on the map's list, eighteen in all, and two achievements, seventy-five in all.

Checks: types clean, 700 unit tests, offline, Cloudflare and production builds passed. 120 of 121 Chromium tests passed in the full run; the new test of this step looked for the message in the wrong element, was corrected and then passed on its own.

### Crosstown Heat S6: beyond the city

- **Two square kilometres of country** east of the last street (`src/country.ts`): hills from one height grid of ten metres, two asphalt roads that join the city, three dirt tracks, a forest, a lake, a farm, and Ember, a small town. Feet, wheels, bullets, sight lines, police and lamps all use the same heights. The elevated railway of the city ends before the hills in this mode; exploration keeps it.
- **Fishing** from the jetty: seven kinds and a boot. The fish fights and rests in turns, and the line snaps when somebody pulls three times while it fights. Some kinds prefer the night or the rain.
- **Three timed runs.** The simulation reaches the gold times of about 76 to 109 seconds with a normal car.
- **A freight train** that comes out of one tunnel, halts in Ember and leaves through the other. People can ride on it, crates on it can be opened, and it neither brakes for people nor for cars. Barriers close before it, and other drivers wait.
- Also a diner, a workshop, the Summit, drivers on the road and people on the main street.
- **The map has two pages**, and opens the one where the player is. Two more lines on its list, twenty in all, and three achievements.
- **Drawing cost**, counted in the running game. Low quality: 187 draw calls and 449,000 triangles in the city centre, 137 and 173,000 in Ember, 168 and 383,000 on the Summit. Medium: 400 and 1,052,000 in the centre, 276 and 302,000 in Ember. So the country costs less than the city. Frame rates on a real phone were not measured.
- The slowest unit test file was split into three that run side by side, and random play in the country was added.

Checks: types clean, 716 unit tests, offline, Cloudflare and production builds passed. 121 of 122 Chromium tests passed in the full run; the new test of this step stood too far from a car and expected a wrong number of gates, was corrected and then passed on its own. The town, the lake, the train, the farm, the forest, the Summit, night driving and both map pages were looked at in rendered pictures. Not played by a person, and not tried on a phone.

### Crosstown Heat S7: the city talks

- **News about the player** (`src/gossip.ts`). It compares the list of the map every second and writes a story about whatever grew: one for each of the twenty story jobs, others for heists, races, homes, cases, photos, fish and more. Five stories are saved.
- **Three ways to read it:** the car radio reads each story once and lowers the music, thirteen advertising columns show it as four posters, and **E** at a column or a row at home opens the paper.
- **A voice:** where the browser has an English voice on the device itself, it reads the news. Voices that work over the network are not used.
- **People recognise the player**, more often the more is done. They stop, turn, wave and say something about clothes, neon, a service car, a tank or the golden Zephyr.
- **A description after a chase** of three stars or more lasts 150 seconds. A patrol car drives past to look; other clothes, another car or paint end it. It costs nothing but another star, and it is not saved.
- **A photo wall** at every home with the last eight pictures of the phone camera, small copies in this browser, and six real frames in Villa Ondine. Clothes can be changed at home at any time.
- Three achievements, and dots for the columns on the map.

Checks: types clean, 728 unit tests, offline, Cloudflare and production builds passed. 122 of 123 Chromium tests passed in the full run; the new test of this step expected the wrong caption under a photo, was corrected and then passed on its own. The columns by day and night, the paper, the photo wall, the frames in the villa and the news line were looked at in rendered pictures. The voice and the sounds were not heard, and nobody has played it yet.

### Crosstown Heat S8: challenges and replay

- **Five challenges a week** (`src/weekly.ts`), one from each of five groups: distance, races, work, daring and quiet things. The Monday of the player's own calendar is the only input, so nothing is fetched. This week and the three before can be chosen; only the chosen one counts. No streaks and no loss for a missed week. 250 to 500 credits each, 1,500 more for all five.
- **Ghosts** (`src/ghost.ts`, `src/ghost-view.ts`) for ring races, the timed runs outside the city and street races. A pose every fifth of a second, stored as small differences under `wb-ghosts`; the clock of a street race starts with the green light.
- **Replay** (`src/tape.ts`, `src/clips.ts`): ten times a second the game notes where the player, people and vehicles are. The replay puts them back there, shows it from four cameras, and then returns everybody to where the game stopped. Nothing of it reaches the save.
- **Clips** are filmed from the canvas while the replay runs, as MP4 or WebM, whichever the browser can write. They are downloaded and never uploaded.
- The Work page of the phone has the week and the races on pages of their own. Three achievements.

Checks: types, 741 of 741 unit tests, the offline and Cloudflare checks and the production build passed. All 124 Chromium tests passed in one run. The week page, the replay from three cameras and the ghost by day and by night were looked at in rendered pictures. Clips were saved in Chromium only, and nothing was tried on a real phone.

### Crosstown Heat S9: two players on one screen

- **Joining:** with one controller Player 1 keeps the keyboard and mouse, and the menu has a Player 2 button. With two controllers Player 2 presses Start. Leaving works the same way and leaves nothing behind. A loose cable pauses the game.
- **Player 2** (`src/guest.ts`) walks, jumps, aims, takes and drives cars, rides along with Player 1, and uses the short and long guns that Player 1 owns, with endless rounds. Crews, gangs, police and soldiers shoot back. Player 1 helps them up, or they get up after 14 seconds. More than 185 m apart, or in deep water, they are brought back.
- **Shared:** purse, guns, stars, and the prize of a street race, whichever of the two wins it. Player 2 has a place on the starting grid. The save holds nothing about them.
- **The screen** (`src/duo.ts`) is split into two pictures with a camera each. Scenes, photos and replays use all of it. Buildings with collisions load around both players.
- Playing over the internet is not part of this. It needs a server, and so a decision on cost. One achievement.

Checks: types, 755 of 755 unit tests, the offline and Cloudflare checks and the production build passed. The Chromium run passed 124 of 125. The one failure was the older police patrol test, which only worked when the fleeing car happened to start within 260 m. The test now places that car; it and the new test for two players then passed eight times out of eight. The full Chromium run was not repeated after this change to a test. The split screen was looked at on foot, driving, by night and 135 m apart. The controller in all of this was simulated.

### T1: solid ground, for every mode

- **One settings panel** (`src/Settings.tsx`) in the header of every menu, also with a controller. It holds everything below.
- **Difficulty** (`src/prefs.ts`): a hit costs 55, 100 or 140 percent, and a job in Crosstown Heat gives 140, 100 or 88 percent of its time. The daily run of Dead Streets ignores it.
- **Key changes** happen before any mode sees a key, so no mode had to change. Two actions swap keys, so none is ever left without one. A test of 400 random swaps checks this.
- **Backup** (`src/backup.ts`): all keys of the game in one JSON file. A file is checked for its size, its format and the names in it, and pictures in it may only be pictures. Nothing is replaced without a question, the old saves come back if the browser runs out of room, and otherwise stay at hand until the tab is closed.
- **Without a connection** (`src/keep.ts`, `public/sw.js`, `scripts/files.mjs`): only after the player asks for it. 6.3 MB. Pages still come from the network first, so a new version always shows.
- **Speed test** (`src/bench.ts`): a street by day and by night, a square in the rain and a roof, in a game of its own that never touches the save.
- **A first split of `src/heat.ts`:** its types are in `src/heat-types.ts`. The rules themselves are still one function of about 5,600 lines. Its parts share too many variables to be moved safely in the same step, so that part of the plan is still open.

Checks: types, 767 of 767 unit tests, the offline and Cloudflare checks and the production build passed. All 129 Chromium tests passed in one run. The panel on a phone and a desktop, larger text and the four scenes of the speed test were looked at in rendered pictures. The speed test gave 6 to 9 frames a second here, on a machine without a graphics card, so that number says nothing about a real device. Installing the game and playing without a connection were tried in Chromium only, not on a phone.

### T2: build your own track

- **Building** (`src/track.ts`): the phone has a page with gates, ramps, boost strips and barrels. Each goes in front of the player, the way they look, with a yellow arrow that shows the place. One way, or one to five laps. Up to 30 gates, 12 ramps, 16 strips and 20 rows of barrels, and five tracks in the save under `wb-tracks`.
- **Driving:** three seconds, then the clock runs. The next gate is green on the road and on the map, the one after it blue. **R** goes back to the last gate. Without a car the game lends one. The best run of each track drives along as a ghost.
- **Links:** the track and the ghost are packed into the part of the address after `#`, which browsers do not send to a server. A short track takes under 80 characters, one with a ghost of half a minute under 1,500, and 12,000 is the limit. Every number of a link is checked, there is no text in it, and a test feeds the reader 2,500 damaged links with a correct check sum.
- **Two mistakes that the tests found before the merge:** a car stopped dead at the foot of an own ramp, because its nose met the solid side of the ramp first. And a ghost from a link could jump up to 2.7 m at the finish.
- **Street Racing** has a link to the builder. Two achievements. No credits, because a track could be made as easy as one likes.

Checks: types, 776 of 776 unit tests, the offline and Cloudflare checks and the production build passed. The Chromium run passed 129 of 130. The one failure was the new test itself: it clicked the rows of the phone while the game holds the mouse. The test now uses the number keys as a player does, and then passed eight times out of eight; the full run was not repeated after this change to a test. The gates, the ramp, the strip and the link button were looked at in rendered pictures by day, and the start also by night. Links were opened in Chromium only.

### T3: jailbreak

- **Cormorant Rock** (`src/rock.ts`, `src/rock-view.ts`): an island of 150 by 124 m in the sea south-west of the city, with eight cells, a yard, a laundry, two towers and a pier. The island is always there and can be visited by boat.
- **Who goes there:** whoever is arrested with four stars or more. The arrest itself costs nothing then, and guns and rounds are kept. **H** ends it at any time for the price of a hospital visit (a fifth of the cash, 250 at most).
- **Four ways out** (`src/jail.ts`): a spoon and a tunnel, a bag and the laundry van, a riot of three people who agree, and a rope and a boat at night. The bunk moves the clock to the night. Being seen leads back to the cell and nowhere else.
- **Wardens** see up to 17 m ahead, 9 m when the player crouches, and walls hide. At night two lights wander over the yard, and only the own cell is safe.
- Every way pays 750 credits once. Two achievements.

Checks: types, 788 of 788 unit tests, the offline and Cloudflare checks, the production build and 131 of 131 Chromium tests passed. The yard, a cell, the laundry, the van, the rope, the boat at night and the whole island were looked at in rendered pictures. The tests found one mistake: the boat lay too far from the pier to step across. Nothing was tried on a real phone, and nobody has listened to the new sounds.

### T4: storm night

- **When** (`src/storm.ts`): on every third night, never during a job, a chase or time in prison, and at any time from the phone. 35 seconds of warning on the radio, then four minutes.
- **What it does** (`src/storm-view.ts`): rain, wind and lightning take over the sky; nine low streets fill with up to 42 cm of water that slows cars and walkers; signs come loose above people on foot, with a creak and a ring on the ground 1.7 seconds before they land.
- **Power cuts** (`src/mains.ts`): four quarters go dark one after the other: windows, signs, street lamps. A fuse box in each brings the light back.
- **Six people wait for help:** two in the street, two on rafts, two on roofs. Rescued people from the sea and the roofs go to the hospital or the harbour. 150 or 250 credits each, 150 for each fuse box.
- **Dark shops** have no alarm. A watchman walks past with a torch, and only the watchman can call the police.
- Nothing of the player's is ever damaged. Flashes, the flicker of lamps and the swinging follow the reduced motion setting. Two achievements.

Checks: types, 802 of 802 unit tests, the offline and Cloudflare checks and the production build passed. The Chromium run passed 131 of 132. The one failure was an older test that counted seven rows on the Work page, which now has eight; with the new number it passed eight times out of eight, and the full run was not repeated after this change to a test. The flood, the dark quarters, a raft, both roofs, the falling sign, a fuse box and the watchman were looked at in rendered pictures. They showed two mistakes that the tests had missed: the water was invisible, and people on roofs stood inside the drawn roof. Nothing was tried on a real phone, and nobody has listened to the storm.
