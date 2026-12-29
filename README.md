# Worlds Beyond

Explore two landscapes or play five separate game modes in a WebGL 2 browser. No server-side data, accounts, external assets or API keys are required.

![Jurassic Earth](docs/views/river-bend.jpg)
![Future Civilization](docs/views/conservatory.jpg)

![Arc City Library](docs/views/library.jpg)

## Run

Use Node 24 and npm. From the repository root run the following.

```sh
npm ci --cache /tmp/npm-cache --no-audit --no-fund
npm run dev
```

Use the address Next.js prints (port 3000 by default). In Cloud, request a private preview of port 3000 at the root. Append `?quality=low` for fewer triangles, reduced resolution and disabled shadows, or `?world=city` to start at the conservatory. Hardware acceleration is strongly recommended.

## Deploy to Cloudflare

Connect the repository under **Settings → Builds** of the `jurassic-earth-simulation` Worker, with production branch `main` and the default deploy command `npx wrangler deploy`. Each push to `main` then goes live. No build command is needed. Run `npm run preview:cloudflare` to try the same build locally.

## Visit

Select a world and press **Enter world**. Walk with WASD, hold Shift for a brisk walk and look with the mouse or arrow keys. Click to recapture the mouse, or drag if capture is unavailable. Escape or M opens the menu. Sound starts muted. Turn it on from the menu.

On touch devices, use the lower-left joystick to walk. Push it fully to hurry and drag elsewhere to look, including while moving. Tap ☰ to pause. Touch devices start on Low graphics. Test on your target phone before relying on frame rate or memory usage.

Start at River bend or Conservatory and walk straight ahead about 32 m through the arch. Turn around at the other end to come back. For a shortcut, press M and choose Fern passage or Garden passage. The menu offers direct world selection and landmark jumps. River crossing is a shallow gravel ford. In Future Civilization, select City library and walk forward beneath the sign. The reading room is open at ground level.

## City expressways and survival audio

Future Civilization spans 10 km east to west and 8 km north to south. Open the travel menu and pick **West express · GT**, **East express · SUV**, **North express · Volt** or **South express · Cruiser**. Press E or tap Drive. The vehicle faces inward along a four-lane route. Intersections remain open. Parks, lower western blocks, eastern glass towers and the southern skyline surround the original downtown.

### Jurassic field guide

Open the map with **M** or **☰** after entering the world. Tap the on-screen actions or use the keys below.

- **Ride a dinosaur** • Green dinosaur icons show nearby animals you can tame. Gold icons mark trusted animals. Meet Ember the Stegosaurus at **River bend**, Fern the runner at **Amber prairie**, Willow the Camarasaurus at **Sunlit basin** or Flint the raptor at **Floodplain**. There are 17 named animals across the valley. Approach one and press **E** or tap **Offer shoots** three times, waiting three seconds between offerings. Once trusted, **R** mounts or dismounts and **E** switches between follow and stay. Only one companion follows at a time. Each animal’s trust saves separately in this browser.
- **Ice Age valley** • Choose it on the Jurassic Earth map or travel 900 meters east from Floodplain. Meet Frost the raptor and Tundra the Stegosaurus on the south shore of the frozen lake.
- **Sparring** • Ride a ground dinosaur up to another named dinosaur. Press **E** or tap **Spar** to start a friendly fight. Press **E** to strike again after recovery. Press **Space** or tap **Block** when the warning appears. Back away or dismount with **R** to stop. Bouts affect only the two stamina bars. Trust and player health are safe.
- **High fern downs** • Press **R** near the pterosaur to take off. It flies forward automatically. Use **W/S** to speed up or slow down and **A/D** to bank, or use the stick. Look up or down to adjust cruising height. Press **R** over clear ground to start landing and again to cancel. You can fly again from the landing site. A landmark jump returns the pterosaur to High fern downs.
- **Blue Reach** • Press **E** to dive. Swim with the movement controls, look up or down to change depth, then press **E** to return to the bank.

### Dead Streets survival guide

- Each cycle lasts two minutes of simulation time. Nightfall speeds up the infected. Every seventh night brings a Blood Moon. Survive the invasion and midnight Titan until dawn for full health and five rockets.
- Pink Sirens rally nearby enemies, cyan Pouncers sprint and lime Blisters explode. Wounded bosses can summon reinforcements.
- Follow the blue car icons. At spawn, one car is 10 m ahead and 4 m left. Another is 9 m behind and 5 m left. Fresh runs have 170 vehicles, with one within 12 m of every street intersection. Use **E** to enter or exit when stopped, WASD or the stick to drive, and Space or Brake to stop. Fuel use depends on distance traveled. An obstacle impact costs up to 25 hull points. A ram deals up to 150 damage to a boss. Pull more than 3 m away before another hit can register.
- Enter gold-striped warehouses from the north or south. Gold crates give eight scrap, restore up to 25 health and service the closest vehicle. They refill after 90 seconds. Side aisles have explosives.
- Aim toward clear ground. **B** spends two scrap on a barricade. **T** spends three on a single-use proximity trap. Infected can break barricades. Build up to 24 defenses at a time.
- **Space** jumps, and climbs onto cars, walls and anything up to chest height. **C** crouches. **Click** or **F** fires. Touch has Jump, Crouch and Fire buttons.
- Guns have magazines: Pistol 12, Carbine 30, Scattergun 6, Marksman 5, SMG 40, Heavy repeater 100. Spare rounds are unlimited. **R** reloads early. The Scattergun loads shell by shell and can fire part way.
- Hold the **right mouse button** to look down the sights. Shots spread less, you walk slower, and the Marksman uses its scope. **V** swings your bat. Open buildings hold a machete or a fire axe to swap it for. Touch has Aim, Reload and Swing buttons.
- The district now opens east onto a river. **Halden Bridge** starts at the end of the middle street, about 290 m east of the start. Its lift span is raised: press **E** at a yellow control post and hold out for 40 seconds within about 45 m of it. The winch stops while you are away and the noise draws the horde. Later the same post blows the span up for 6 scrap, with 8 seconds to get clear.
- Cars, zombies and people all cross the lowered bridge. Weave between wrecks and keep north past the collapsed section. A ladder in the first tower leads to a zip line that reaches the far bank.
- You can swim, but only with the pistol, and the current carries you south. Climb out with **Space** at the quay, or walk up the slipways and the far beach. Boats lie along both banks: **E** to board, W and S for the motor, A and D to steer. You can shoot from a boat. Storms raise the water, and the drowned come up near the banks.
- Beyond the river lies a **jungle**. Follow the dirt track to an abandoned research camp with the best supplies, or climb vines up the hills and into tree platforms. A rope bridge joins two hills, and ropes lead down from the platforms.
- Crouch in tall grass and stay quiet to become **hidden**. The horde then searches where it last saw you. Shooting, swinging or letting a zombie come within a few metres gives you away. Crawlers use the grass too.
- Many infected over there are overgrown with fungus. They take more hits and burst into a cloud of spores, so keep your distance for five seconds.
- Lit **METRO** arches mark stairs to a flooded line that joins four stations. It is dark, but it runs under the horde. Walk through the dead trains to stay out of the water.
- The **Halden Mine** in the jungle has two ways out: the incline and a shaft with a ladder and a lift. Start the generator near the foot of the incline to run the lift. A mine cart crosses the main gallery and runs over whatever stands on the rails.
- `L` turns the headlamp on and off and `G` throws a flare. Crouch in the dark with the lamp off to become **hidden**. The horde then walks to your flare instead. Generators bring light, but the noise brings zombies.
- Yellow-green gas in the mine makes you cough and burns when shot, and flares set it off too. Two galleries creak and fall in a moment after you enter. A grenade clears the rubble.
- To get out, find four **radio parts** (a tall city roof, Harbour Row station, the research camp and the mine), start the Mercy Cross generator and call the helicopter from the radio in the **safe house**. Then hold the marked landing site for a minute and board. The line under the status bar shows the next goal, its direction and its distance.
- The safe house is the walled yard east of the start. `E` closes, repairs and rebuilds its gate, upgrades guns at the workbench, and stores spare guns in the chest, all for scrap from depots and fallen zombies.
- Three survivors wait in the city, the metro and the jungle. Clear the area to send them to the safe house. Mara repairs cars and the gate and lowers prices, Idris trades and Wren shoots from the lookout.
- Most zombies have not noticed you when a run starts. They see a standing player from about 19 m and a crouched one from 8 m, and hear running, engines and above all gunfire. The status bar shows how many are hunting you, and calm ones are paler on the radar.
- `H` changes what `G` throws: a flare, a bottle or a radio for 2 scrap. All three lead zombies away from you. A shot at a parked car sets off its alarm, which draws the whole street.
- **Brutes** tear through walls and the gate. **Riot officers** need head shots or blasts until their armour breaks, **miners** wear a helmet and need body shots. Before a run, choose **Horde** with 240 zombies or **Survivor** with 60 that hit harder and give more scrap.
- A shepherd dog, **Biscuit**, waits about 34 m south of the start, at the purple dot on the radar. Press **E** beside it. It follows on foot, barks when a hunting zombie comes from behind or the side, and fetches scrap, bottles or first aid when nobody is near.
- `Y` changes what `T` builds: a **trap** for 3 scrap, **nail boards** for 2 that slow and cripple, or a **turret** for 9 with 160 rounds. On touch, tap the first ⇄.
- The **flamethrower** burns everyone within 9 m in front of you, armour or not. The **crossbow** is almost silent and holds one bolt. One crossbow lies in the safe house yard. The others are further away.
- Park within 17 m of the red cabinet inside the safe house gate to fit a **ram** (6 scrap), **spikes** (6) and a **roof gun** (12) that fires by itself while you drive. Each part also repairs the hull.
- **Chain kills** within four seconds of each other to raise the multiplier up to ×5. Points fill the bar at the top. Each level slows time for a moment and offers three **perks**: press `1`, `2` or `3`, or tap a card. The cards wait if you ignore them. Fifteen perks stack during a run, from faster reloads to a second wind ([picture](docs/views/zombie-perks.jpg)), and Dino Survival has eleven of them.
- **Live events** start at random moments: a supply drop, a dead fog that halves how far zombies see and doubles points, a beacon to hold for a free perk, a golden zombie to chase, and an air strike to lure a crowd into. The banner on the left tells what to do. See a [supply drop](docs/views/zombie-events.jpg).
- **A rift** can open from the second day. A [T. rex](docs/views/zombie-rex.jpg) comes through and hunts zombies and the player alike. Aim for the head, use rockets or a car, or let it clear the street for you. When the rift closes a raptor stays behind: press `E` beside it to ride. It is twice as fast, jumps higher, bites whatever is ahead and takes part of each blow.
- **Contracts, tags and the locker** are on the Dead Streets menu. Three contracts a day, points, waves and an escape pay tags. Tags buy things for the locker: starting guns, a dog, a car with a ram, a free perk and gun finishes. Every run that ends brings a report that can be shared. See the [locker](docs/views/zombie-locker.jpg). Everything stays on the device and a missed day costs nothing.
- **Daily** starts everyone with the same run type, gun, scrap, street supplies and first wave, which change at midnight UTC. The pause menu shows the score and your best on this device.
- Yellow ladders lead up fire escapes. Press **E** to climb, then W and S to move. Buildings with doors have rooms, stairs and extra supplies inside. Gangways and zip lines join some roofs. Falls of more than about 4.5 m hurt.
- Roofs are not safe. Zombies queue up ladders and stairs, and Pouncers and bosses scale the walls. Press **E** at the top of a yellow ladder with zombies on it to kick it away, or **B** to block a doorway or stairwell. Zombies that fall a long way end up crawling or dead.
- The north-up minimap marks enemies red, weapons green, supplies gold, cars with blue icons and defenses white. Gray car icons need fuel or repairs. In exploration, look for gold landmarks, the green companion and blue traffic.
- **Controllers** with the standard layout work in every world and mode. Connect one and press a button, and the menu lists what each button does. The [first page](docs/views/front-door.jpg) has a picture card for each world and mode.
- The pause menu tracks seventy-three achievements across all modes. Dead Streets saves a living run to local browser storage every three seconds and on pause or page exit. Death ends the run. Achievements survive death and new runs. In-flight projectiles, short effects and vehicle velocity reset on resume.

The infected are people now: they shamble, limp, drag a leg and run on recorded human movement. Learn their shapes. A **Warden** is broad and wears riot armour, a **Hazmat** wears a torn yellow suit, a **Siren** has long black hair and a raw glowing throat, a **Pouncer** is thin with long arms, and a **Blister** has a swollen belly with glowing sores.

Where you hit matters. A headshot deals 2.5 times the damage and turns the crosshair marker gold, so one pistol shot to the head drops a Drifter. Arms and legs take less. Enough leg damage leaves a **crawler**: slow, low and still dangerous, so aim down. Bosses take 1.5 times the damage from headshots and never crawl. Bodies fall to suit the hit and stay for about 20 seconds. The **Blood** button on the start and pause menu switches between Off, Mild (the default) and Full, and remembers your choice.

Dead Streets starts with 240 zombies and adds 60 each wave up to 600, plus the tougher pack. The remaining count is shown beside kills. Toggle **Sound** on the start or pause menu. Headphones help locate nearby growls.

## New places and controls

| Mode | Where to go | What to try |
|---|---|---|
| Zombie mode | Choose **Zombie mode** or open `?world=zombie` | Click or hold Space to fire. Aim with the mouse or arrows. Press E near green cases to swap weapons and at red crosses to heal. On touch, swipe to aim and hold Fire. Regular guns have unlimited ammunition, including the SMG and heavy repeater. Grenades are left of spawn and rockets are right. Each pickup adds five uses and restocks after 15 seconds. Press Q or tap Cycle to switch. Watch for tougher hordes with red armbands after three kills or 18 seconds per wave. Defeat the boss to unlock the next wave. Dodge Iron Maw’s charge, retreat beyond the Spore Queen’s pulse and keep your distance from a wounded Ravager. Reload offers Resume. Choose New run from the pause menu to start over. |
| Jurassic Earth | **Feeding bank** | Face the river herd and press E or tap Feed dinosaur. Explore **Amber prairie**, **Sunlit basin** and **High fern downs** from the menu. |
| Future Civilization | **Solstice GT**, **Atlas SUV**, **Volt sport bike**, **Coast cruiser**, **Ridgeback V8**, **Zephyr wedge**, **City cab** or **Patrol car** | Use E or tap Drive near any NPC car, bike or bus to take control. Try **East bus crossing** on the map. V switches views. Stop and press E or tap Exit to get out. W accelerates, S brakes then reverses, A/D steer and Space brakes. On touch, steer and accelerate with the stick and hold Brake to stop. NPC cars, bikes and buses share the streets. Signals cycle through green, amber and red. Watch for flashing amber indicators. Drivers yield on turns, check gaps before changing lanes on expressways and take local detours around blocked streets. Drive on any clear flat ground. The patrol car flashes its lights while you drive it. A GT and a bike are parked just east and west of the conservatory, with more pairs throughout the city. |
| Future Civilization | **Skyline Tower** | Press E or tap the express lift to reach the 260 m observation deck. Walk around the rooftop. Return to the dark landing on its north edge to ride down. |

[Dead Streets](docs/views/dead-streets.jpg) · [Dog, turret and crossbow](docs/views/dead-streets-extras.jpg) · [Crawlers and fallen bodies](docs/views/dead-streets-hits.jpg) · [Fire escapes and open buildings](docs/views/dead-streets-climb.jpg) · [Weapons](docs/views/dead-streets-weapons.jpg) · [Halden Bridge](docs/views/dead-streets-bridge.jpg) · [Jungle](docs/views/dead-streets-jungle.jpg) · [Metro](docs/views/dead-streets-metro-flare.jpg) · [Mine](docs/views/dead-streets-mine.jpg) · [Safe house](docs/views/dead-streets-safe-house.jpg) · [Helicopter](docs/views/dead-streets-helicopter.jpg) · [Brute, riot officer and miner](docs/views/dead-streets-armoured.jpg) · [Feeding bank](docs/views/feeding-bank.jpg) · [Solstice GT](docs/views/solstice.jpg) · [Volt](docs/views/volt.jpg) · [Skyline Tower by day](docs/views/skyline.jpg) · [At night](docs/views/skyline-night.jpg) · [Mobile view](docs/views/skyline-mobile.jpg)

## Game modes

Open the menu in either world and pick a mode. Each has its own records in this browser and leaves your exploration saves alone.

| Mode | Goal | Controls |
| --- | --- | --- |
| [Street Racing](docs/views/mode-race.jpg) `?world=race` | Three city circuits, [eight vehicles](docs/views/vehicles.jpg), day, sunset or night. Race three computer drivers on Easy, Medium or Hard, or choose Solo to chase the ghost of your best lap. In a **Knockout** the last car leaves after every lap. A **Drift** event gives you 90 seconds to score, and [nine paints](docs/views/race-paint.jpg) colour your car. Hold a slide to build a drift chain and straighten up to bank it. | Drive with WASD or the stick. **Space** or **Drift** is the handbrake. **R** returns to the last gate. |
| [Eruption Escape](docs/views/mode-escape.jpg) `?world=escape` | Ride a raptor, a runner or a Stegosaurus from the rim of Ember Peak to safety ahead of the lava. | **W** sprints, **A/D** steer, **S** slows, **Space** or **Jump** jumps, **R** looks back. |
| [Dino Survival](docs/views/mode-hunt.jpg) `?world=hunt` | Raptor waves in a jungle clearing, using the Dead Streets weapons, walls and traps. There are no vehicles. | Same as Dead Streets. |
| Dead Streets `?world=zombie` | Zombie waves in a ruined district. | See the survival guide above. |
| [Crosstown Heat](docs/views/heat.jpg) `?world=heat` | A story of twenty jobs in five chapters, a police force with five wanted stars and a guarded military base downtown. | See the guide below. |

### Crosstown Heat guide

- **Jobs** start at the gold light. The line at the top left says what to do, its arrow points at the goal, and the radar draws the way there along the streets. After a failed job **E** takes you straight back to its marker for a while, and your friends bring a vest. “Loud Neighbours”, “Tail Lights” and “Last Flight” go on from a checkpoint, also after you close the game.
- **Get around:** press **E** beside any car, motorcycle, tank or helicopter to take it, and again to get out. Drive with **WASD**, hold **Space** to slide and **N** for nitro. **B**, the radio button or the left side of the D-pad changes the station of the car radio. In the helicopter **Space** climbs, **C** sinks and the nose follows your view. Jumping from high up opens a parachute with **Space**.
- **Guns:** left mouse or **F** fires, right mouse aims, **Q** or **1** to **7** changes the gun, **R** reloads and **C** crouches. Longshot arms sells more of them. Touch buttons and controllers work as well.
- **Wanted stars** rise with every offence. Gunfire alone brings one star at most. Stay out of sight until the bar under the stars runs out, or get a respray at Quick coat for 150 credits. At three stars officers shoot from their cars, at four a helicopter joins, at five the army.
- **The hunt** gets smarter with the stars. From two, cars drive up beside you and brake in front. From three, two cars block the road ahead, with spikes in the gap: they burst tyres, which pull to one side and slow you down until Quick coat repairs them. From four, a van brings a special unit. At night the helicopter only finds what its light falls on. Blue badges on the map take one star away. Out of sight, another car shortens the search, and other clothes take three stars away: change at the safe house, or buy some at Second Skin. ([The hunt](docs/views/hunt.jpg))
- **Stuck?** After three failed tries the menu lets you skip a job, without pay.
- **The base** fills nine blocks in the south east. On foot, slip through the gap in the east fence. An army jeep passes the gate in the north while nobody is looking for you, and a tank needs no gate at all. Two tanks stand in the hangars, a helicopter on the pad, and a carbine, rockets and a vest in the armoury.
- **Gangs:** Rust Street lies west of the start, the docks and the beach on the western shore, and Belmira Heights in the north. Each belongs to a gang with its own colours and cars. The label under the radar shows whose streets you are on and what they think: friendly, neutral, wary or hostile. Hurting members or taking their car costs you, and pleases their rivals. Grudges fade slowly. At the coloured ring of a gang you can pay 250 credits for respect, or 600 for peace. Rivals drive in now and then and shoot it out. ([Rust Street](docs/views/gangs.jpg))
- **Turf wars:** knock out four members of a gang on their own streets within a short time and it is war. Survive three waves without leaving the district and your flag goes up at the ring. Your own people move in, and one credit a second gathers there, up to 600, for you to collect with **E**. Now and then somebody attacks a district of yours. You have two and a half minutes to get there and beat two waves, or it is gone. The police stay out of a war, and jobs wait until it is over. ([Your streets](docs/views/turf.jpg))
- **Your crew:** finished jobs and won wars earn respect. At 10 points one person joins you, at 35 a second, at 75 a third. Ask with **E** at the safe house or in a district of yours, for 50 credits. They follow, ride along, shoot out of the car and fight beside you. **X**, the crew button or the upper D-pad changes the order: follow, hold or attack. Somebody who falls can be helped up within half a minute. ([The crew](docs/views/crew.jpg))
- **Weapons:** the number keys pick a kind, and again the next of its kind: hands, pistols, SMG, scattergun, rifles, heavy guns, bombs. The counter of Longshot arms has three pages (**8** turns them) with a bat, knife, twin pistols, sticky bombs, flamethrower and minigun, and with a silencer, bigger magazines and a laser sight that fit all matching guns.
- **Fighting:** three blows in a row end with a hard one. **V** rolls out of the way. Crouch beside a wall or a car for cover. Behind somebody who has not noticed you, **E** is a quiet takedown. The Marksman has a scope, with a second step on the mouse wheel. Sticky bombs hold on to walls, cars and people until **G**. ([Fighting](docs/views/fight.jpg))
- **The sea:** wade in from the beach or drop off a quay to swim. Guns stay silent in the water, and a car that rolls in is lost.
- **Boats and planes:** speedboats and jet skis lie at the pier and the quay. Gull Island, far out in the west, has an airfield with small planes and a transport helicopter, and a jet stands at the end of the runway in the base. In a plane push **W** for speed, then hold **Space** to take off; **C** sinks, **S** slows down and the nose follows your view. Under the transport helicopter **G** hooks an empty car and lets it go again. ([In the air](docs/views/crosstown-air.jpg))
- **Air fights and races:** the jet fires missiles at whatever the red frame holds. From four stars on, army jets fire back: **G** drops flares, and a hard turn helps. On the water patrol boats come from two stars on. A golden ring starts a race against the clock, one each for planes, boats and helicopters.
- **Heists:** finish three jobs and Moss waits at a table beside the start, under a green lamp. There are three: a bank, a casino and a freighter full of gold. Each takes two small preparations first. Then choose at the table with **1** to **4**: quiet or loud, and who comes along for a share. Tomas the driver keeps the police down and waits with a car, Wren halves the time at locks, and Boone deals with a guard and brings ammunition. Both buildings can be walked through. Quiet means crouching, staying out of sight and **E** behind a guard whom nobody else is watching; once somebody notices you, the plan turns loud. In a talk **E** shows the next line and **Enter** skips the rest. A finished heist can be repeated for half the pay. ([A heist](docs/views/crosstown-heist.jpg))
- **Your own places:** white dots on the map are for sale, green ones are yours. Two flats and Villa Ondine are homes: rest and change there, and wake up in the one where you rested last. Lantern Lock-up has room for four cars and the villa for two; whatever you park there stays, with its paint.
- **Your own firms:** Magpie Cabs, the car yard Second Spring and the club Blue Hour earn while you play, up to ten minutes of income at a time. At the desk press **E** or **1** to collect and **2** for the next job. Each firm has three jobs, and each one done raises the income by half of what it was at first. A cab shift brings one passenger after another until you stop it in the menu. The yard looks for three models at a time: park one between the yellow lines and sell it at the stand. All of it costs and earns credits of the game only.
- **Side work:** an ambulance and a fire engine wait outside the hospital, a patrol car outside the station. Get in, stop, and choose the first row or press **1**. Bring people to the hospital, spray burning crates with **F**, or stop reported cars. Calls go on, and get harder, until you stop the shift in the menu or run out of time.
- **Street races:** drive a car to one of the three pink rings and press **E**. The first of four through the last gate gets the prize, and later wins pay less. Ten hidden wooden ramps count a jump of 20 metres or more. ([City life](docs/views/crosstown-life.jpg))
- **Your phone:** **T**, the Phone button or Back on a controller. The map shows every place and lets you set a mark. The camera flies freely and saves pictures. Odile sends a cab that brings you to your mark or home, Lantern brings a car, and Moss talks a star away. With a controller the map can be opened and closed, but not marked.
- **On the street:** every minute or two something happens nearby: a thief runs off with a bag, somebody needs a hand or a lift, a crate spills credits, a car rolls away without its driver, or a party starts. A green dot shows where.
- **A hundred percent:** the map lists twenty kinds of things to do. Finish them all for 20,000 credits and a golden Zephyr.
- **Your car:** drive into Quick coat, or a garage of yours, and stop: a list offers engine, brakes, tyres and armour in three steps each, seven colours, neon and number plates. A car keeps its parts when you park it in one of your garages. ([Neon at night](docs/views/crosstown-neon.jpg))
- **The story** goes on after the prototype with three more chapters about Kestrel, who used to drive with Vega. Follow a car without being noticed, take a picture by aiming at people for a moment, fly a van off an island. Three times you [decide](docs/views/crosstown-choice.jpg), and it changes later jobs and the end. ([The fire](docs/views/crosstown-story.jpg))
- **Medals:** every story job gives bronze, silver or gold for its time. Phone, then Story, lists them with the time for gold and starts any finished job again for a quarter of the pay. You may decide differently there.
- **Strangers:** ten odd people wait at the lilac rings, each with two or three short stories: Quill counts parrots, Purcell solves crimes nobody reported, Lumme is a captain without a ship. Phone, then Strangers, shows the way to the next one.
- **Wear the badge:** calls in the patrol car now change: a car that runs, a thief on foot, a speeder to follow until it stops, a fight, and a driver who gets out and runs. **G** (or **Close road** on touch) has the road ahead of the car closed; the spikes burst its tyres. Whoever runs on foot is caught with **E**. Arrests bring you from Cadet to Captain, with more closed roads, better pay and a faster car. [A closed road](docs/views/crosstown-roadblock.jpg)
- **Cases:** walk up to Sorrel at the blue ring beside the police station. Six cases open one after the other: look at the blue lights, say who it was, and make the arrest. A wrong name costs a quarter of the pay. The uniform hangs there as well. [The question](docs/views/crosstown-case.jpg)
- **Beyond the city:** two roads lead east through the hills to **Ember**, a small town by a lake. Drive the dirt tracks and three timed runs at the orange rings, eat the stew at the diner, or walk up to the [Summit](docs/views/crosstown-summit.jpg). At the end of the [jetty](docs/views/crosstown-jetty.jpg), **E** casts a line: pull when it bites, and then only while the fish rests. Some of the seven kinds prefer the night or the rain. The [freight train](docs/views/crosstown-train.jpg) stops at Ember Halt and carries crates; jump on, but do not stand in front of it. The phone map has its own page for the country.
- **The city talks:** [round columns](docs/views/crosstown-paper.jpg) on the pavement carry The Crosstown Wire, which writes about what you did last; **E** opens it. The car radio reads the same news between songs, out loud where the browser has an English voice of its own. The more of the map is done, the more people stop, wave and say something about you, your clothes or your car.
- **Your description:** whoever escapes with three stars or more is [described](docs/views/crosstown-wanted.jpg) on the radio for two and a half minutes. A patrol car comes looking. Other clothes, or another car or paint, and they drive past.
- **Photo wall:** the last eight pictures of the phone camera hang at every home of yours, and as [real frames](docs/views/crosstown-photo-wall.jpg) in Villa Ondine. They stay in this browser.
- **This week:** [five challenges](docs/views/crosstown-week.jpg) on the phone (**T**, Work, This week), new every Monday and the same for everyone. They come from the date alone, so they work offline. The three weeks before stay open, and leaving one out costs nothing.
- **Your ghost:** every race against the clock (rings, timed runs, street races) keeps your best run. Next time it [drives beside you](docs/views/crosstown-ghost.jpg), and every gate tells how far ahead you are. Phone, Work, Street races switches it off.
- **Replay and clips:** the camera of the phone has a Replay button. It shows the last fifteen seconds [from other cameras](docs/views/crosstown-replay.jpg), and Save clip downloads them as a film without sound.
- **Your own tracks:** phone (**T**), Work, Street races, Your own tracks. Drive somewhere, open the phone and [put down gates, ramps, boost strips and barrels](docs/views/crosstown-track.jpg). Drive it against the clock and your own ghost, then share it: the link holds the track and your best run, and works without any server. **R** goes back to the last gate.
- **Jailbreak:** an arrest with four stars or more ends on [Cormorant Rock](docs/views/crosstown-rock.jpg), a small prison in the sea. Four people in the yard know a way out: a tunnel behind a poster, the laundry van, a riot, and a boat at night. Whoever is seen starts again in the cell. **H** serves the rest at once for the price of a night in hospital. Guns and rounds are kept safe either way, and the first time each way works it pays 750 credits.
- **Storm night:** every third night, or when you pick Storm watch on the phone (**T**, Work). A warning on the radio, then four minutes of [rain, flooded streets and falling signs](docs/views/crosstown-storm.jpg), and one quarter after the other loses its power. Orange dots wait for help: in the street on foot, on rafts by boat, on roofs by helicopter. Yellow dots are fuse boxes. Dark shops have no alarm, only a watchman with a torch. The storm never damages anything you own, and flashes follow the reduced motion setting.
- **Two players:** [on one screen](docs/views/crosstown-duo.jpg), one above the other. With one controller, Player 1 keeps the keyboard and mouse: pause and choose Player 2. With two controllers, Player 2 presses Start. Player 2 walks, drives, rides along, shoots, helps in turf wars and lines up in street races. The purse, the guns and the stars belong to both.
- **Treasure, sights and legends:** the same page opens an [old map](docs/views/crosstown-treasure.jpg). Find the place, stand on the cross and dig, and the next map lies in the hole. Ten sights want a photo with the phone camera. Five legends only show at night, in the rain or on dry days, and leave when you come too close. ([Who is that?](docs/views/crosstown-legend.jpg))
- **Drag races and drift meets:** the drag strip starts at a pink ring south-west of the safe house: three opponents, no nitro, and wheels spin if you hold the gas before green. Three drift meets give a minute to slide for points: long chains multiply, walls break them. All are pink dots on the map. ([The strip](docs/views/crosstown-drag.jpg))
- **Skills:** driving, shooting, stamina, stealth and flying each have five levels and grow by doing them. Every level helps a little: softer crashes and faster nitro, steadier aim, quicker legs and more recovery, guards who notice you later, tougher aircraft. The phone shows them. At the gym on Palmera Beach **E** starts a round of squats. ([The gym](docs/views/crosstown-skills.jpg))
- **Shops to walk into:** the square east of the start has guns, clothes and noodles, which heal.
- **Around town:** four tills to rob, ten hidden cases, a hospital and a station where a bad day ends. The safe house heals. The game saves by itself in this browser.

## Stunts, photos and the field guide

| Action | How |
| --- | --- |
| Jump out of a moving vehicle or train | **F** or the orange button. From a train you land on the track behind it. |
| Run on the railway | Leave a train, step off a loop platform, or press **F** at a regional stop for the stairs. Trains knock you clear. |
| Glide | **F** on the Skyline Tower lookout, on any roof or while falling. **W** dives, **S** flares, **A/D** turn. |
| Grapple | Look at a building within 130 m and press **G** or tap Grapple. On the rope **W** reels in, **S** hangs on, **A/D** swing. **G** or **Space** lets go and keeps your speed. |
| Gorge ring run | Travel to **Mist gorge** and press **F**. |
| Photo mode | **P**, or Photo mode in the menu. WASD, **E** and **Q** move the camera. |

Photographs of wildlife fill the field guide in the Jurassic Earth menu. Wait at **Ember Peak** for an eruption to see the stampede.

## Ride the elevated train

In Future Civilization, choose **Transit exchange** or **North Terminal** from the menu. Press **E** or tap the action button to take the lift. Stay near the platform center to wait or fast-forward to boarding. Board when the doors open. Look around during the ride, then exit when the doors open at the next stop. You can also skip the trip after departure. Fast-forward and skip advance the city clock. Walk toward either end of the platform to take the street lift. Refreshing remembers your platform or carriage.

### Drive a train

Choose **West rail** for Crosstown, **North rail** for Meridian or **Transit exchange** for the central loop. Board with **E** or the action button. Once aboard, press **R** or tap **Drive train**. Hold **W** or push the stick forward for power. **S** slows the train and **Space** or **Brake** applies stronger braking. **V** or **View** switches between the front and chase cameras. The display shows speed and distance to the next station. Trains follow the tracks and brake automatically for each stop. Allow three seconds at a station before departing. **E** exits at a station. **R** restores passenger mode at any time.

## Settings, backup and playing without a connection

**Settings** is a button at the top of every menu.

- **Difficulty:** easy, normal or hard, for Crosstown Heat, Dead Streets and Dino Survival. It changes how much a hit hurts and how much time jobs in Crosstown Heat give. The daily run is the same for everyone.
- **View:** the speed of the view, up and down turned around, larger text, and a counter for pictures per second.
- **Keys:** pick an action, then press the new key. If the key was in use, the two change places. Prompts on the screen show your own keys; the written guides name the standard ones.
- **Your saves:** one file holds the saves of all modes. Loading a file asks first, and the old saves can be brought back until the tab is closed. The file stays with you.
- **Without a connection:** keeps the game on the device, about 6 MB, and updates itself. This works on the published site, not in the single HTML file. The menu of the browser can add the game to the home screen.
- **Speed test:** four scenes in just under a minute, then a result that can be copied, and a suggestion for the quality.

![The settings](docs/views/settings.jpg)

## Saved visits

Your browser saves the active world, coordinates, viewing direction and clock automatically every 1.5 seconds while playing and on travel, pause, backgrounding or exit. Refresh resumes an active walk. Click the scene to capture the mouse again. A paused visit stays paused. Reopening the site offers Resume. Each world keeps its own save. The arch has a small safety zone where saves move to the path outside the trigger.

Open the menu with M, Escape or ☰. **Reset position** restores the starting view in the selected world and keeps its clock. **Reset world** also returns that world to morning. Neither resets the other world.

Saves live in localStorage for the current browser profile and site address. Changing the host, port, device or browser can make a different save appear. Clearing site data removes saves. If storage is blocked, the menu indicates session-only play.

## Verify and package

```sh
npm run check
npm test
npm run smoke
TRIPS=20 npm run smoke
npm run build
PRODUCTION=1 npm run smoke
npm run offline
npm start
```

Playwright uses system Chromium on this Cloud machine. Elsewhere install Chromium with `npx playwright install chromium` if needed. Tests use port 5182. Build the Next.js App Router site with `npm run build` and serve it with `npm start`. The optional `npm run offline` command bundles the same React explorer and Three.js engine separately into `dist/Worlds-Beyond.html`. If local files are blocked, serve the file with `python3 -m http.server 4191 --directory dist`. Browser storage for local files varies. Saves stay with the original browser origin, including its port.

Read [current status](docs/CURRENT_PROGRESS.md), [limitations](docs/KNOWN_ISSUES.md) and [handoff](docs/SESSION_HANDOFF.md).

## Ride a glass elevator

Open **Future Civilization**, press **M** or tap **☰** and choose a landmark marked **3F**, **4F**, **5F** or **6F**. For the longest ride, choose **Aurora Hall**. Walk through the main entrance and straight into the lift at the back. If the doors are closed, approach them and press **E** or tap **Call elevator**. Wait for both doors to open.

Inside, press a number key or tap a destination on the panel. The current floor is highlighted. You can turn and look around during the ride. Once the doors open, back out with **S** or the joystick, or turn around and walk forward. If you refresh mid-ride, the lift resumes from the saved height. Loose objects stay outside the cabin.

| Landmark | Floors | Places to explore |
|---|---:|---|
| [Prism Centre](docs/views/prism.jpg) | 5 | Atrium, design lab, reading room, sky garden, panorama |
| Juniper Lodge | 4 | Reception, library, guest rooms, garden room |
| [Aurora Hall](docs/views/aurora.jpg) | 6 | Foyer, record shop, sound studio, sky café, winter garden, lookout |
| Canopy House | 5 | Plant market, nursery, research lab, reading room, palm court |
| North Exchange | 4 | Concourse, bookshop, workroom, city lounge |
| [Lumen Observatory](docs/views/planet.jpg) | 3 | Planet hall, lunar mission, telescope deck |
| [Coral Aquarium](docs/views/reefHall.jpg) | 3 | Coral reef, kelp forest, moon jellies |
| [Ochre Ceramics](docs/views/clay.jpg) | 3 | Vessel gallery, pottery wheels, kiln workshop |
| [Switchback Cycles](docs/views/bikes.jpg) | 3 | Showroom, wheel building, repair stands |

All nine towers have stairs on the right as you enter. At each upper landing, turn left, then follow the glass partition back toward the front windows to start the next flight. To descend, approach the stairs from the back of the building.

## Follow a visitor

Choose [**Coral Aquarium**](docs/views/reef-visit.jpg). Follow the visitor with the round backpack through the front door. Stop by the first tank to watch them board the lift at the back. They visit an upper floor, browse and take the lift back to the street. A second visitor browses the lobby, takes the stairs and comes back down.

If the message **Lift held** appears, step inside to choose a floor or back away to let the passenger depart. When you travel together, your floor choice takes priority. The car waits for a pedestrian to clear the doorway. After a trip you requested, the lift stays available to you for eight seconds before it accepts another pedestrian request. Refreshing preserves the active visit.

![A visitor boarding the aquarium lift](docs/views/boarding.jpg)

## Watch pedestrians find their way

Choose **Sol stairs** and step to the left of the staircase. Look toward the illuminated steps. One café visitor will walk over from the seating area, climb to the lounge and [come back downstairs](docs/views/returnwalk.jpg). You can refresh midway through the climb. Stand by one rail to let the visitor pass, or stand in the middle to see them give way. Leave room at both ends of the flight.

![A pedestrian walking up to Sol Lounge](docs/views/stairwalk.jpg)

Try dropping a crate across an open aisle. People look for a path around it. If every route is blocked they wait and try again. Visitors choose different viewing spots near displays and vary their pace and pauses. On the street, nearby walkers also take detours and rejoin their usual circuits.

## Two-storey buildings

In Future Civilization press **M** or tap **☰**. A gold **2F** marks buildings with two accessible floors. Select one, walk straight through the central doorway and turn right just inside. Follow the stair lights and turn left at the top. Return by the same flight. **Sol stairs** and **Tide stairs** also take you directly to the foot of a staircase.

| Landmark | Area | Upstairs |
|---|---|---|
| Sol Café | West plaza | [Sol Lounge](docs/views/lounge.jpg) |
| Tide Gallery | West plaza | [Tide Studio](docs/views/studio.jpg) |
| [Folio Books](docs/views/folio.jpg) | East of the library | Reading loft |
| Cedar House | Residential terraces | [Guest suites](docs/views/cedar.jpg) |
| [Fern Market](docs/views/fern.jpg) | North of Civic gardens | [Plant nursery](docs/views/fern2.jpg) |
| [Atlas Works](docs/views/atlasDoor.jpg) | North of Energy waterfront | [Model workshop](docs/views/atlas.jpg) |
| [Echo Records](docs/views/echo.jpg) | Near North Terminal | [Listening room](docs/views/echo2.jpg) |

Each floor has a striped crate and a ball. Walk into them to push them or face one from about two meters away and press **E** or tap **Pick up**. Press the same control to drop it. The objects stay in the building. Refresh remembers your floor and the objects’ positions. Held objects are released on reload. **Reset position** keeps your arrangement. **Reset world** clears it.

## Watch the wildlife

In Jurassic Earth, choose **Herd meadow** for a broad view or **River watch** for the drinking site. Watch for two long-tailed pterosaurs over the river. Stand back to see the herd drink. Approaching a sauropod can interrupt feeding and slow its walk. Reset position keeps individual delays and Reset world clears them.

## City walking physics

Walk beside the conservatory pools or use the lift at **Transit exchange**. Nearby people now have solid bodies. You can stop at a queue, slide around someone or wait for them to move. Pressing into a counter stops your stride. Leave a little room to brake when hurrying. Pedestrians on the elevated platform do not block people below.

Press **Space** or tap **Jump** on city streets and station platforms. Try landing on a low bench, then walking off the edge. Jumping is disabled in the sixteen multi-floor buildings and on board the train.

Cannon-es 0.20.0 handles city movement and collisions with two 3D physics steps per 60 Hz simulation tick. The city streams nearby physical objects as you walk. Most towers remain exterior shells. Jurassic Earth retains its terrain and herd solver. Reload restores your location and clock. Nearby people resume from their schedules with room for the visitor.

### Performance tools
Open either exploration world with `?stats=1` (or append `&stats=1`) to see sampled FPS, draw calls, loaded cells, queued cells and drawing-buffer scale. In the console, `window.diagnostics()` also reports the latest streaming time in milliseconds and up to 240 frame times. Both graphics presets adapt resolution under sustained load. The simulation still advances in fixed steps.

### Adding GLB assets
Place self-contained GLBs in `public/models` and record provenance and redistribution terms in THIRD_PARTY_NOTICES.txt. Call `model("reef")` for a fresh instance with shared materials and geometry. Clone materials before editing them. Repack the [CC0 source](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BarramundiFish/glTF-Binary) with `python3 scripts/pack-fish.py BarramundiFish.glb` (Pillow). The offline build embeds these models.

### Explorer controls
On foot in Jurassic Earth or Future Civilization press **V** to toggle third person and **C** to crouch or stand. Touch players can use View and Crouch. Hold Shift to run, press Space to jump and move forward while jumping toward low city ledges to scramble up. Use E beside a vehicle. Third person returns to an eye-level view in tight spaces. Start directly with `?world=city&view=third`.

High quality adds HDR environment reflections and filtered sunlight shadows. Wet paving darkens during storms. Ground contact shading is available in both city presets. It also adds glow around lava, lamps and lit windows, mirrored water, shadows out to 150 m and lamps and headlights that light nearby walls. If your device struggles these effects switch off on their own. Switch quality in the menu to try again, or add `?quality=high` to keep them.

### Downtown
From the city menu, visit **Orchard Grocer**, **Cobalt Records**, **Harbor Apartments** or **Canal Parking**. Walk straight ahead from each landmark to enter. The garage faces the street to its south and has a wide central drive aisle. These are open ground floors with fixed exhibits. Upper apartments and parking decks are decorative.

### Street life
Look beside the Conservatory pools or outside Orchard Grocer for people chatting. Nearby street walkers and building visitors use animated human rigs. They turn toward passing visitors and raise an arm in heavy rain. Conversations are silent. On stairs the dedicated foot-placement system takes over.

**Vehicle dynamics** • Use Space while turning to slide the rear of a car. Release the brake and ease the steering to regain grip. Wet pavement increases stopping distance.

**Driver view** • Press V or tap View in a city car or motorcycle to switch cameras. The instrument cluster shows road speed, estimated gear and a simulated rev bar.

**Weather** • Watch the clock for local conditions. Switch on Sound in the menu for gusts, thunder, and vehicle engine tones. Pavement stays slippery after showers. Reduced motion disables flashes.

**Daily routines** • Meet Kai outside Orchard Grocer around 08:45, Mira at Cobalt Records and Alex at Harbor Apartments. Approach on foot to see their activity. Rain can delay the afternoon delivery.

**City jobs** • Press J or tap Jobs to start or cancel a route. A card says what to do at each step, with an arrow, the distance and the pay. A pink light marks the place. Spend 120 credits per property for 25 extra credits per job. Deeds and progress stay in this browser.

**Freestyle Park** • East of the start. Take a free **BMX** from the rack: W pedals, Space hops, and in the air [W or S flips and A or D spins](docs/views/air.jpg). Press E in the park for a scored 60 second run.

**Sky Club** • West of the start. Put on the **jetpack** and hold Space to climb, or **skydive** from 800 m: fall through the five rings, open the parachute with F and brake with S to land on the target.

**Shifts** • The Jobs list also starts open-ended work. On a **taxi shift** you drive a City cab, stop next to the waving rider and take them to the pink light before the clock runs out. Smooth driving earns a tip. On a **courier round** you ride a motorcycle past the doors, and every parcel adds time.

**Tune bay** • Drive any car into **Canal Parking** and stop in the lit frame for [paint, underglow and hydraulics](docs/views/wheels.jpg). With hydraulics, **H** hops, the arrow keys lift one end or side, and the bay holds a bounce contest.

**Car radio** • With sound on, press **B** or tap Radio in any vehicle to change between five stations or switch it off.

**City places** • [Six places](docs/views/places.jpg) on the avenue south of the conservatory are open to walk in. Pick them on the map and press E or tap the button inside. Prices use the credits from city jobs.

- **Ironworks Gym**: bench press, treadmill and heavy bag. Training slowly changes your build, for looks only.
- **Club Pulsar**: dance to the beat on a lit floor. The bar serves drinks without alcohol.
- **Halo Market**: a timed trolley dash through the aisles.
- **Meridian Mall**: clothes, haircuts, hats, shoes and a food hall. Trying on is free.
- **Pixel Palace**: the arcade games Star Swarm, Brick Lane and Neon Snake.
- **Longshot Range**: borrow or buy a gun and shoot paper targets, freely or in a 30 second round. Guns fire only from a lane and stay in the building.

**Across worlds** • Your explorer rides along on dinosaurs and pterosaurs. In Dead Streets, storms reduce visibility and traction. Allow extra braking distance after rain.

**Skywatching** • Open the map with M or ☰. In Jurassic Earth, choose **Ember Peak** for the active crater or **River bend** to see the Milky Way after dark. In Future Civilization, **Planet avenue** faces a ringed giant, an icy blue planet and a red planet. Visibility changes with clouds. Nights are brighter in both worlds and Dead Streets.

**Ember Peak eruptions** • Turn Sound on and visit Ember Peak from the Jurassic map. The lookout is safe. Listen for tremors and watch the herd scatter. Eruptions last 8–14 seconds and push lava farther downhill. The bright channels can burn you even between eruptions. Leave the lava for four seconds to start healing. If health reaches zero, you return to the lookout with your dinosaur bonds intact.

**Walk to Ember summit** • From River bend, follow the tan trail due west for 2.20 km to Ember Peak lookout, then another 1.56 km up to the crater. The trail circles the rim. Return east along the same path. Both stops are on the map. The peak reaches 1,260 m and the volcanic terrain spans 4.7 km, west of the original valley.

### Graphics presets

Use the graphics dropdown in the menu to switch modes. Auto starts on Low for touch devices and Medium otherwise. Medium adds shadows, High enables post-processing and water reflections, and Ultra increases rendering resolution. Preferences are shared between modes. Add `?quality=ultra&fixedQuality` for a fixed-resolution comparison. On a production server at port 3000 run `QUALITY=medium WALK=1 SAMPLES=60 node scripts/profile.mjs` to collect JSON measurements.

### Arcade handling and nitro

Cars and bikes in Future Civilization, Street Racing and Dead Streets turn faster and retain cornering grip while braking. Use **W/S** for throttle and brake/reverse, **A/D** to steer and **Space** to stop in free driving or drift in a race. On touchscreens use the steering stick and Brake or Drift.

Hold **N**, **Shift** or the **Nitro** button for a forward burst. The meter supplies three seconds of boost. Release to recharge after a 1.5 second delay, with a full refill taking nine more seconds. Braking, drifting or reversing interrupts boost. Buses and trains have no boost.

### Drifting and audio

In the city, Street Racing or Dead Streets, build speed above 22 km/h. Hold throttle, turn and hold **Space** to slide the rear wheels. On touch, push the stick diagonally forward while holding **Brake** or the race **Drift** button. Ease off the handbrake and steer into the slide to straighten up. Bikes have less slip than cars. Nitro cuts out during a drift.

Enable **Sound** in the menu to hear the engine under load, gear changes, tyre squeal and the nitro rush and release. These sounds are synthesized locally.
