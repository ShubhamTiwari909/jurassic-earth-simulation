# Rendering measurements

Historical Vite measurements below predate the Next.js migration. Rerun scripts/profile.mjs with the Next.js server on port 3000 before comparing timing or bundle sizes.
Cloud Linux, Chromium 156, ANGLE Vulkan SwiftShader software rasterizer. Node 24.22.3 and Vite 7.3.8. With npm run dev running, execute `SAMPLES=22 node scripts/profile.mjs`. The 1280 × 720 CSS viewport uses an 832 × 468 low-mode drawing buffer. This short start-view sample drops two initial frames, then measures 20 intervals while streaming. Timing varies with CPU contention. Startup is elapsed browser time through scripted Enter world, including JS initialization and render submission, before GPU presentation.

| Scene | Entry ms | Median ms | p95 ms | Draw calls | Triangles | Resident cells |
|---|---:|---:|---:|---:|---:|---:|
| City | 2018 | 217 | 233 | 89 | 194136 | 30 |
| Earth | 3385 | 467 | 500 | 87 | 293226 | 30 |

Before low-detail leaf meshes, city and Earth p95 were 317 and 667 ms with 264414 and 541925 triangles. Neither software sample meets 33.3 or 16.7 ms. Test hardware acceleration at native 720p and 1080p before making desktop performance claims. Repeat with fully loaded tiles and sustained motion.

During 20 round trips on commit 4837187, repeated city landings retained 13 geometries and 2 textures, Earth 19 and 4. These Three.js counters cover rendered resources at arrival. They do not measure heap leaks or VRAM. A final clean one-trip smoke test reproduced those counts. No 30-minute soak.

Production JS 544.41 kB (145.68 kB gzip), CSS 2.31 kB (1.06 kB gzip), HTML 1.70 kB (0.80 kB gzip). The standalone build requested only the HTML in the local server log.

## Next.js architecture and mobile checkpoint

Sampled production Next.js on port 3000 via SAMPLES=22 node scripts/profile.mjs. Chromium SwiftShader, 1280 × 720 viewport, low mode 832 × 468 drawing buffer. Each scene had 27 cells when the sample ended. Figures include startup streaming.

| Scene | Entry ms | Median ms | p95 ms | Draw calls | Triangles |
|---|---:|---:|---:|---:|---:|
| City | 1684 | 333 | 383 | 67 | 228064 |
| Earth | 1880 | 567 | 583 | 101 | 318288 |

Software rendering still misses the targets, and these results cannot establish phone or GPU speed. A separate production 20-round-trip run took 1.5 minutes using controlled frame stepping. Every city arrival showed 13 rendered geometries and 2 textures. Jurassic arrivals showed 23 and 5 respectively. This is a resource-count check, not a heap or VRAM measurement. The final clean build repeated a single round trip and separately exercised failure recovery. Touch tests emulated 390 × 844 and 844 × 390 in Chromium.

## Extended navigation checks

Vitest walked the River bend to Floodplain route in both directions in 2.30 seconds and a 3 km city avenue route in 0.46 seconds. Each step covers at most 0.025 m. The city route represents 33 minutes and 20 seconds at 1.5 m/s. Both stayed within 49 streamed cells. These accelerated checks exercise world generation and walking collisions. They do not measure GPU performance or long-term memory retention. Low quality now uses up to 25 cells per world. The browser suite also checks idle rendering and simulated WebGL context loss.

## Tower interiors and river wildlife

Chromium software WebGL, 1024 × 600 high detail, first static frames from the standalone build. Sol Café entrance recorded 52 draws and 312,912 triangles, inside the café 42 draws and 245,836 triangles, and Tide Gallery 35 draws and 195,296 triangles. River watch recorded 83 draws and 535,089 triangles at 7.46 seconds. These are camera-specific snapshots before the full outer ring finishes streaming. They do not establish hardware frame rates.

## City physics

Vitest streamed 3 km of city streets using the live Planck.js world at a simulated 3.8 m/s. The test took 1.67 seconds and stayed within 49 cells. A separate 172-second simulated station cycle checked contact spacing, queue counts and a stationary camera. Neither is a real-time GPU benchmark. The standalone HTML with Planck and notices is 1,058,199 bytes. Software WebGL screenshots at 1024 × 600 recorded 38 draws and 245,474 triangles on the platform, and 57 draws and 301,338 triangles in the conservatory, before the full outer ring streamed in.

## Walkable upper floors and pedestrian detail

Standalone HTML served over HTTP, Chromium software WebGL, 1024 × 600, high detail. These are individual frames before all surrounding cells finished streaming. The counts depend on the viewpoint. Hardware frame rates and physical phone performance remain unmeasured.

| View | Draw calls | Triangles |
|---|---:|---:|
| Foot of Sol stairs | 47 | 242,046 |
| Sol Lounge | 58 | 238,266 |
| Tide Studio | 61 | 277,200 |
| Conservatory promenade | 61 | 365,658 |

The standalone file including Cannon-es and license notices measures 1,156,702 bytes. One building at a time runs the interior physics simulation at 120 Hz. Extra pedestrian detail is limited to visitors within 16 m of the camera.

## Citywide Cannon-es checkpoint

The 3 km simulated city walk took 2.29 seconds in Vitest and stayed within 49 streamed cells. The full 172-second station cycle took 1.56 seconds. A separate test generated each of the 400 city cells in turn and jumped onto a 0.585 m bench in each one in 1.10 seconds total. That test samples one landing per cell. It does not traverse every street or measure frame rate.

Chromium software WebGL, standalone HTML over HTTP, 1024 × 600, high detail. These individual views were captured before all surrounding cells loaded.

| View | Draw calls | Triangles |
|---|---:|---:|
| Atlas Works entrance | 46 | 195,934 |
| Model workshop | 59 | 165,418 |
| Folio Books | 51 | 201,762 |
| Guest suites | 36 | 95,908 |
| Plant nursery | 52 | 168,370 |
| Listening room | 43 | 167,486 |

The standalone file is 953,951 bytes with the Cannon-es license included. Timing on phone and desktop GPUs remains unmeasured.

## Elevator tower checkpoint

Chromium software WebGL at 1024 × 600, high detail, standalone file served over HTTP. Static views at 12 seconds of city time were captured before the outer cells finished loading. Grouping the animated car and all door leaves into two instanced batches reduced draw calls in the same Prism Centre lobby view from 120 to 47. The entrance paving was also raised slightly to remove flicker.

| View | Draw calls | Triangles |
|---|---:|---:|
| Prism Centre entrance | 50 | 236,450 |
| Atrium | 47 | 160,178 |
| Open lift doors | 35 | 146,236 |
| Prism Centre cabin | 40 | 193,058 |
| Prism Centre sky garden | 93 | 229,836 |
| Aurora Hall cabin at floor 6 | 44 | 176,982 |
| Aurora Hall lookout | 54 | 183,330 |

The standalone build is 967,438 bytes. A clean archive of 5d82819 installed from the npm cache, passed TypeScript checking and produced both the Next.js build and an identical standalone file. The 390 × 844 touch scenario uses Chromium emulation. Physical phone and GPU timings remain unmeasured.

## Building visitors and exhibits

Chromium with SwiftShader, 1024 × 600, high quality, standalone HTML over HTTP. Each static view starts at 12 seconds of city time before outer tiles finish streaming. Counts are rendered work for that viewpoint. They do not predict device frame rates. Small aquarium models use lower polygon counts than large planets, and flat rings replace three-dimensional torus meshes on the western wall. The same aquarium lobby view went from 314,990 to 207,662 triangles at 45 draw calls.

| View | Draw calls | Triangles |
|---|---:|---:|
| Aquarium entrance | 55 | 328,304 |
| Coral reef | 45 | 207,662 |
| Moon jellies | 43 | 207,648 |
| Planet hall, west exhibits | 56 | 205,760 |
| Telescope deck | 60 | 206,542 |
| Vessel gallery | 57 | 245,276 |
| Bicycle showroom | 43 | 140,280 |
| Repair stands | 41 | 140,256 |

The 980,615-byte standalone HTML reproduced exactly after installing dependencies from the npm cache in an archive of 0d34e78. That checkout also passed TypeScript checking and the Next.js production build. Hardware GPU and physical phone measurements remain open.

## Pedestrian routing and stair animation

Chromium with SwiftShader, standalone HTML over HTTP, 1024 × 600 at high detail. Restored the same café visit at two points on a complete stair round trip. The camera remained at the foot of the stairs. The counts describe static views before outer streaming completed.

| View | Draw calls | Triangles |
|---|---:|---:|
| Sol Café ascent | 41 | 278,562 |
| Sol Café descent | 40 | 276,978 |

The standalone document is 987,835 bytes, an increase of 7,220 bytes over the previous build. The route search runs on the CPU and adds no render batches. These counts do not measure sustained frame rate or pathfinding cost on a physical phone.

A clean archive of 1f55422 installed with the cached npm dependencies and passed TypeScript checking and the production build. Its standalone HTML matched the workspace build byte for byte.
