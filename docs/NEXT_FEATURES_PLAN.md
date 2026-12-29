# Next features plan

Written December 23, 2026 against `main` at `79bd3c9` (pull request 48). Nothing here is built yet. Sizes compare the pieces with each other: S is a small change, M is one normal pull request, L is a large one.

## 1. State of main

| Check                           | Result                                            |
| ------------------------------- | ------------------------------------------------- |
| Type check and production build | Pass                                              |
| Unit tests                      | 303 of 303 pass                                   |
| Browser tests                   | 55 of 55 pass                                     |
| Real phones and graphics cards  | Never measured. All checks use software rendering |

What the review of Dead Streets found:

| Finding                                                                                        | Where                                  | Effect                                                         |
| ---------------------------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------- |
| The map is flat. Players, zombies and shots start at ground level                              | `src/outbreak.ts`                      | No climbing, tunnels, bridges or jumping until height is added |
| Zombies wear solid pink, lime, cyan and yellow, and swing arms and legs on one simple wave     | `src/ruins.ts`                         | They look like toys                                            |
| Only the nearest few zombies of each kind have a full body. The rest are built from six blocks | `src/crowd-detail.ts`, `src/zombie.ts` | Hordes look blocky                                             |
| Falling bodies are limited to six, within 18 m, for two seconds, and are off on Low            | `src/falls.ts`                         | Phones start on Low, so zombies there vanish when killed       |
| Every hit does the same damage. There are no headshots                                         | `src/outbreak.ts`                      | Aiming well gains nothing                                      |
| Guns are plain boxes sharing one shape. No reload, no sights, no moving parts, no arms         | `src/ruins.ts`                         | Guns look and feel alike                                       |
| The horde simulation takes 0.3 to 0.4 ms a step with 240 to 600 zombies on the test machine    | measured                               | There is room for smarter zombies                              |

## 2. What to remove

| Item                                                 | Recommendation                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Train Surfer**                                     | Remove it: two source files (515 lines), its menu button, tests, README row, screenshot and swipe input. Keep running on the railway in the city, which is separate code. Keep its achievement number reserved, because saved achievements are stored by position. Old links open exploration instead |
| 11 screenshots in `docs/views` that no page links to | Remove                                                                                                                                                                                                                                                                                                |
| Second Vercel project                                | Both Vercel projects hit the rate limit on December 22. Disconnect one if it is not needed. Owner's decision                                                                                                                                                                                          |
| Dino Survival, Eruption Escape, Street Racing        | Keep. Dino Survival shares the Dead Streets rules, so better weapons, headshots and objectives can reach it too                                                                                                                                                                                       |

Every source file is in use, so there is no dead code to clear out.

## 3. Dead Streets rebuild

### Z1. Real zombies (L)

Built. See CURRENT_PROGRESS.md. A reaction when a zombie first notices the player moved to Z9, because every zombie already hunts from the start. The blood setting comes with Z2. The phone speed test is still open.

- Replace the toy bodies with skinned human models. The two pedestrian models already in the game are CC0 and have full skeletons, so no download is needed. Add grey, wounded skin, torn and dirty clothing, and different builds, hair and heights.
- Use recorded movement. The CMU archive already used for the explorer contains zombie walks (104_41 to 104_43 and 20_08), a dragged leg (91_25) and a hurt leg (91_24). It is free for commercial use with the credit already in the project. These recordings were downloaded and opened successfully.
- Give each zombie its own walk, speed and lean. Tie steps to distance travelled so feet do not slide. Add idle swaying, noticing the player, a lunge and a run for Blood Moon nights.
- Draw the crowd from the same models with animation stored in a texture, so distant zombies are people instead of blocks.
- Tell special types apart by shape and small details, not bright coats: a swollen Blister, a long-limbed Pouncer, a Siren with a torn jaw.

**Done when** 60 visible zombies show no blocks beyond 12 m, feet stay planted in a side view, and each special type is recognisable at night.

### Z2. Hits and deaths (M)

Built. See CURRENT_PROGRESS.md. Low uses the same falling bodies as the other levels, because they cost too little to need a recorded fall. Dead Streets has no stairs yet, so landing on them comes with Z4. The phone speed test is still open.

- Separate head, body, arm and leg hits. Headshots do much more damage. A leg hit can turn a zombie into a crawler.
- Match the death to the cause: a crumple, a spin from a side hit, thrown back by the scattergun, flung by a blast, a slow drop to the knees.
- Drive the real body with the existing falling physics, so it lands on kerbs, cars and stairs. Leave bodies for about 20 seconds, with a limit for each quality level.
- Give Low a cheap recorded fall so phones see deaths as well.
- Add a blood setting with Off, Mild and Full. Default to Mild.

**Done when** a kill is visible on every quality level and no death repeats the same motion three times in a row.

### Z3. Weapons (L)

Built. See CURRENT_PROGRESS.md. The hands are modelled in code, because the explorer model has no separate fingers to close around a grip.

- Model eight distinct weapons with real proportions, rounded metal, wood and polymer, scratches and worn edges.
- Show arms and hands holding each one, using the explorer's model.
- Move the parts: slide, bolt, pump, drum. Eject shells, and add muzzle flash, smoke and a kick that settles.
- Aim down sights with the right mouse button or a touch button. Give the Marksman a working scope.
- Add magazines and reloading. Keep spare ammunition unlimited for basic guns, as now.
- Add melee: machete, bat and fire axe. Add bullet marks, sparks and dust that match the surface.

**Done when** each weapon is recognisable from its outline alone and has its own reload, kick and sound.

### Z4. Height, jumping and climbing (L)

Built. See CURRENT_PROGRESS.md. The climb is animated in code instead of using recording 13_33, which only covers a short ladder.

This is the foundation for Z5 to Z7. It must come first.

- Give the player and zombies a height. Store walkable layers (street, roof, tunnel, bridge) joined by links such as ladders, stairs and holes. Zombies find routes across layers.
- Add jump, crouch and vaulting over cars and low walls.
- Climb ladders and fire escapes. The archive has ladder recordings (13_33). Open some buildings up to several floors, with planks and zip lines between roofs. Tower heights run from 12 to 56 m, so there is a natural range from easy to risky.
- Keep roofs from being a safe spot. Zombies climb fire escapes slowly and Pouncers climb walls. The player can kick a ladder away or barricade a hatch.
- Upgrade old saves instead of discarding them.

**Done when** a player can go street, ladder, roof, plank, roof, street with zombies following, and an old saved run still opens.

### Z5. River and the long bridge (L)

Built. See CURRENT_PROGRESS.md.

- Open the east wall onto a 240 m wide river and a ruined suspension bridge, wide enough for cars. Wrecks force the player to weave, one section has collapsed, and the wind sways the cables.
- Make the crossing an event: lower the lifting section, hold out while it moves, then drive across. The player can blow up a span to cut off the horde.
- Make the river usable: swim with a current, take a boat, or cross by rope. Only the pistol works while swimming. The water rises in storms.
- Add drowned zombies that climb out near the banks.
- Keep one continuous map with no loading screen. The larger map needs about 12 MB for its route grid.

**Done when** the river can be crossed on foot, by car and by boat, and zombies follow over the bridge.

### Z6. Jungle on the far shore (M)

Built. See CURRENT_PROGRESS.md.

- Build an overgrown region with giant trees, vines to climb, tall grass, waterfalls, a rope bridge and an abandoned research camp. Reuse the plants from Dino Survival.
- Tall grass hides crawling zombies and also hides the player when crouched.
- Give the region its own infected, with fungus growing on them, and better supplies than the city.

**Done when** the jungle plays differently from the streets, with short sight lines and more than one way through.

### Z7. Metro tunnels and the mine (L)

- Run a flooded metro line under the city with station entrances, dead trains and side rooms. Use it as a risky shortcut away from the street horde.
- Add a mine in the jungle hills: timber supports, a shaft lift, a mine cart ride, gas pockets that burn when shot and tunnels that collapse behind the player.
- Rely on a headlamp and flares. Restart generators to turn lights on. Zombies react to light and noise.
- Draw underground areas only while inside, which keeps them cheap.

Built. See CURRENT_PROGRESS.md.

**Done when** the metro connects at least three parts of the city and the mine has two separate exits.

### Z8. A reason to survive (M, suggestion)

Built. See CURRENT_PROGRESS.md.

- Give each run a goal and an ending: restore power, find radio parts across the four regions, call a helicopter and hold the landing site.
- Add a safe house that can be fortified, with storage and weapon upgrades paid for in scrap.
- Rescue survivors who then trade, repair cars or guard a wall.

### Z9. Smarter horde (M, suggestion)

Built. See CURRENT_PROGRESS.md.

- Make noise matter. Gunfire and car alarms draw zombies. Bottles, flares and radios distract them. Crouching avoids attention.
- Add a Brute that breaks walls, a Crawler, an armoured riot officer and a miner with a helmet that stops headshots.
- Offer two run types. Survivor starts with about 60 zombies that hit harder. Horde keeps the current 240.
- Place growls and footsteps in space so danger can be heard.

### Z10. Extras (S each, suggestions)

Built. See CURRENT_PROGRESS.md.

- A dog that warns of danger and fetches supplies.
- Flamethrower, crossbow, turret and nail-board traps.
- Armoured car upgrades: ram, spikes and roof gun.
- Daily run with the same map for everyone and a local best score.

## 4. The rest of the game

Ordered by value for effort.

| #   | Idea                                                                   | Size | Why                                                                                                            |
| --- | ---------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------- |
| 1   | Speed test on real phones and laptops, with a small frame rate display | S    | All graphics work since pull request 29 is unmeasured on real devices                                          |
| 2   | Picture cards for each mode on the main menu                           | S    | Modes are plain text buttons today                                                                             |
| 3   | Game controller support                                                | S    | None exists, and driving, gliding and shooting all suit it                                                     |
| 4   | Raise a dinosaur from an egg                                           | M    | Nests, chicks, trust and riding already exist                                                                  |
| 5   | Raft ride from River bend to Mist gorge                                | M    | Swimming is limited to Blue Reach today                                                                        |
| 6   | Glowing plants and night animals in Jurassic Earth                     | M    | Small glowing insects are there already. Nights could have much more                                           |
| 7   | Drift event and knockout races                                         | M    | Builds on the new drift and nitro handling                                                                     |
| 8   | City parkour: vault, slide and wall run                                | M    | Joins up the grapple, glider and roofs. Can share the climbing from Z4                                         |
| 9   | Paint and keep your own car                                            | M    | Gives city job money a use                                                                                     |
| 10  | Save a short video clip from photo mode                                | S    | Easy sharing                                                                                                   |
| 11  | Two-player co-op in Dead Streets                                       | L    | The biggest possible change to how the mode feels, but it needs a server with running costs. Decide separately |

## 5. Order of work

One pull request each, tested and merged before the next begins.

1. Remove Train Surfer and unused screenshots
2. Z1 Real zombies
3. Z2 Hits and deaths
4. Z3 Weapons
5. Z4 Height and climbing
6. Z5 River and bridge
7. Z6 Jungle
8. Z7 Metro and mine
9. Z8 Goal and safe house, then Z9 Smarter horde

Items 2 to 4 change what players see most and do not depend on the map. The real-device speed test should happen before item 5, because the later work adds the most to draw.

## 5b. Second round: reasons to come back

Written on December 23, 2026, after Z1 to Z10 landed. The city now has plenty to do, but every run starts the same and nothing carries over. Each phase is one pull request, tested and merged before the next begins.

| Phase                                 | What                                                                                                                      | Why it brings players back                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| H1 Combos and perks (built)           | Chain kills for a multiplier, level up during a run and pick one of three perk cards. Fifteen perks that stack            | Every run grows into a different character               |
| H2 Contracts and a locker (built)     | Three contracts a day, tags for playing well, and lasting unlocks such as a starting gun. A report at the end of each run | A short session still earns something                    |
| H3 Live events (built)                | Supply drops, fog, a beacon to hold, a golden zombie and an air strike, at random moments                                 | No two runs play out alike                               |
| H4 Dinosaurs in the dead city (built) | A rift opens. A T. rex hunts zombies and players alike, and a raptor can be ridden                                        | Joins the two halves of the game, which nothing else has |
| H5 Racing nights (built)              | Knockout races, a drift event and paint for the cars                                                                      | Gives Street Racing more than lap times                  |
| H6 Front door (built)                 | Picture cards for every mode and game controller support                                                                  | New players see what is there                            |

Rules for all phases: no payments, no penalty for missing a day, nothing leaves the device, and exploration stays free of combat and progression.

## 5c. Third round: a city worth living in

Written on December 23, 2026. The owner asked for better vehicles, more places in the city and ideas in the spirit of classic open-city games. All designs, names, maps and jobs are original. Real cars and other games are never copied.

| Phase                  | What                                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| V1 Vehicles (built)    | New bodies for every car and motorcycle, four new cars, a mixed traffic and more choice in Street Racing |
| V2 Places (built)      | Gym, club, supermarket, mall with clothes and haircuts, arcade, and a weapon shop with an indoor range   |
| V3a On wheels (built)  | Tune bay with paint, underglow and hydraulics, car radio, taxi shifts and courier rounds                 |
| V3b In the air (built) | BMX, jetpack and parachute jumps                                                                         |
| V4 Action mode (built) | A separate open-city mode with a guarded military base, police, a wanted level and missions              |

Exploration stays free of combat and progression. Everything with weapons aimed at people belongs to V4, which needs an amendment to `docs/MASTER_PLAN.md` like Dead Streets did.

## 5d. Fourth round: gangs and turf

Written on December 24, 2026. The owner asked for gangs, hoods, weapons, police chases and helicopters in the spirit of classic open-city games. Everything stays inside Crosstown Heat, and every name, place and story is original.

| Phase                              | What                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| G1 Hoods and gangs (built)         | Four districts with their own look, four gangs that judge the player and fight each other, a sea shore |
| G2 Turf wars (built)               | Take a hood in three waves, earn from it, and defend it when rivals come back                          |
| G3 Your own crew (built)           | Up to three members who follow, ride along and shoot, with orders and growing respect                  |
| G4 Weapons and fighting (built)    | Fists, blades, new guns, upgrades, cover, rolls and quiet takedowns                                    |
| G5 Smarter police (built)          | Roadblocks, spike strips, special units, searchlight, disguises and visible damage                     |
| G6 Air and sea (built)             | Planes, a jet, a transport helicopter, boats, an airfield on an island, ring races and missiles        |
| G7 Heists (built)                  | Bank, casino and cargo ship, quiet or loud, with a crew                                                |
| G8 Properties and business (built) | Safe houses, garages, a club and other firms with missions and income in game money                    |
| G9 A living city (built)           | Side jobs, a phone, street events, day and night life and a completion list                            |

## 5e. Fifth round: reasons to come back

Written on December 25, 2026, as a proposal. On December 29 the owner asked for S1 to S4, and later the same day for S5 to S9. The owner asked what else open-world games offer that keeps people playing. Every name, place and story stays original, and everything stays inside Crosstown Heat unless it says otherwise.

| Phase                     | What                                                                                                                                    |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| S1 Skills (built)         | Driving, shooting, stamina, stealth and flying get better by doing them, with small visible perks; the gym trains stamina               |
| S2 Your car (built)       | Engine, brakes, tyres, armour, paint, neon and plates for every car in a garage of the player, drag races and drift meets to use them   |
| S3 A real story (built)   | Three chapters with a rival, about twelve new jobs, choices that change the end, medals and a replay list                               |
| S4 Strangers (built)      | Ten odd characters with two or three short stories each, treasure maps, photo hunts and city legends                                    |
| S5 Wear the badge (built) | The other side: patrols, chases with roadblocks of your own, and short cases with clues to find                                         |
| S6 Beyond the city (built)| A highway to a small town with hills, a forest, a lake with fishing, dirt tracks and a freight train                                    |
| S7 The city talks (built) | Radio news about what the player just did, posters, people who recognise the outfit or the car, and a photo wall at home                |
| S8 Challenges and replay (built) | A new set of challenges every week that works offline and never punishes a missed one, races against your own ghost, and saved clips    |
| S9 Two players (built)    | Two controllers on one screen for races, turf wars and free roaming. Playing over the internet needs a server and so a decision on cost |

Suggested order: S1, S2, S3, S4. They use what is already there and give every session something that lasts. S6 is the largest and the riskiest for speed on phones, so it starts with a small test piece.

## 5f. Sixth round: deeper, not only bigger

Written on December 29, 2026, as a proposal. The owner asked for T1 to T4 the same day. The city now has a story, gangs, heists, firms, police work, a country and two players. More of the same would add less than before, so this round first makes the game safer and easier to get into, then gives players ways to make their own fun, and only then adds land. Every name, place and story stays original.

| Phase | Size | Where | What | Why |
| --- | --- | --- | --- | --- |
| T1 Solid ground (built) | M | All modes | Easy, normal and hard. Look speed, key changes and larger text. One file to back up and restore every save. Installs like an app and starts without a connection. A one-minute speed test with a result to read out | Saves live in one browser only and can be lost. Speed on real phones and graphics cards was never measured. Some jobs are hard, and there is no easier setting |
| T2 Build your own track (built) | M | Crosstown Heat, Street Racing | Place gates, ramps, boost strips and barrels in the city, drive the result, and share it as a link. Your ghost travels in the link | Players make new content themselves, and a friend can race it without any server |
| T3 Jailbreak (built) | M | Crosstown Heat | An arrest at four stars or more leads to a small island prison. Four ways out: a tunnel, the laundry van, a riot, or a boat at night. Waiting it out stays possible with one key | Getting caught becomes a story, not only a fee |
| T4 Storm night (built) | M | Crosstown Heat | A warning on the radio, then a storm: flooded low streets, falling signs, a power cut by district, rescues by boat and helicopter, and dark shops for whoever dares | The whole known city plays differently for ten minutes |
| T5 Sharper picture | M | All modes | Reflections on wet streets, better smoke and explosions, shadows from the player's headlights, more faces and clothes | The largest visible change for old and new players. Needs the numbers from T1 |
| T6 Parkour and pastimes | M | Crosstown Heat, Future Civilization | Vault, slide and wall run, a skateboard and a skate park, bowling, basketball and pool, also against Player 2 | Something to do between jobs, and good moments for two |
| T7 Two players, all the way | L | Crosstown Heat, Dead Streets | Player 2 swims, throws, flies, uses shops and has a map. Six jobs made for two. Dead Streets on one screen | Closes the gaps of S9 and brings two players to the zombie mode |
| T8 Run the city | M | Crosstown Heat | Smuggling by sea and air, a headquarters that grows, lieutenants with their own ideas, and one last war for the whole city | A goal for those who finished the story and own the districts |
| T9 Hold the fort | L | Dead Streets | Choose a building, board it up, place traps, lamps and turrets by day, and hold it for seven nights. Rescued people do jobs | A long run with a plan, beside the waves |
| T10 Wild things | L | Jurassic Earth | Hatch and raise a dinosaur, a raft ride from River bend to Mist gorge, and nights with glowing plants and other animals | The oldest world has had the least new for a long time. No fighting and no levels, as the rules ask |
| T11 Frostpeak | L | Crosstown Heat | A snow mountain north of the city: a cable car, skis, snowmobiles, avalanches, a village, and a hidden base with a three-part story | New ground with its own way of moving. The largest and the riskiest for phones, so it comes last |

### Order

1. **T1 to T4.** T1 protects what players already have, and its speed test decides how much T5 and T11 may draw. T2 to T4 use the city that is there.
2. **T5 to T8.** Better picture, more to do with a friend, and a goal for the end of the game.
3. **T9 to T11.** Large pieces for the other modes, and new land last.

One pull request each, tested and merged before the next begins.

### Notes for building

- **T1:** `src/heat.ts` has about 6,000 lines. Move jobs, cars and people into files of their own first, without a change in behaviour. The backup file covers every `wb-` key; check it on reading, and never overwrite a save without asking.
- **T2:** a track in a link comes from a stranger. Limit its length, check every number, and show no free text from it. Tracks stay in the address after `#`, which is not sent to the server.
- **T3:** one key always leaves the prison at once, for the same price as a hospital visit today.
- **T4:** flashes follow the reduced motion setting, and the storm never destroys anything the player owns.
- **T7:** two pictures already cost about twice as much to draw. Dead Streets needs a smaller horde for two.
- **T11:** build a test piece of one slope first and measure it.

### What only the owner can do

- Run the speed test from T1 on a real phone and, if possible, a laptop with a graphics card.
- Play ten minutes with sound on, since no one has checked the sounds by ear.
- Try the split screen with a real controller.
- Decide about playing over the internet. It needs a server with monthly costs, so it is not in any phase above.

## 6. Rules and risks

- **Project rules.** The larger map stays inside Dead Streets, the separate survival mode. Exploration keeps its two worlds and stays free of combat. `docs/MASTER_PLAN.md` needs a short amendment before Z5.
- **Speed.** Skinned crowds are the main risk. Test Z1 on a phone before merging and keep the current crowd as a fallback.
- **Realism.** Models generated in code will look clearly better, not photographic. Reaching that level needs artist-made models. Quaternius offers a free zombie kit, but its site could not be opened from the build environment, so its licence is unconfirmed.
- **Saves.** Z4 changes the save format. Convert existing runs and test with an old one.
- **Phones.** Aim, reload, jump, crouch and climb add buttons. Use one context button for climb, vault and pick up.
