# Assets and credits

All scene geometry, image maps, shader effects, sounds, icon and interface are original procedural project work created in this checkout. Units are meters. No downloaded art, proprietary characters, external fonts, paid services or audio samples. No separate license has been assigned to the project source.

| Source | Content | Current fidelity |
|---|---|---|
| ground.ts, geo.ts | Height fields and 512² RGBA tile maps | Interpretive terrain |
| earth.ts, sky.ts | Procedural leaf atlas, rocks, water, spray and 256² cloud noise | Repeated plant families and stylized cascades |
| herd.ts | Four deforming sauropods, 256² skin | Placeholder anatomy and poses |
| city.ts, architecture.ts, facade.ts, transit.ts | Glasshouse, towers, vegetation, rail cars with seats and poles, platform rails, people, library furnishings and canvas signs | Simulated reflections and interior depth, modeled library and placeholder figures |
| audio.ts | Six-second noise buffer and oscillators | Synthetic ambience |

Three.js 0.180.0 from npm is MIT licensed. Its license is included in the standalone HTML and in THIRD_PARTY_NOTICES.txt. Tool dependencies and integrity hashes are pinned in package-lock.json. Future models need source, author, redistribution terms, attribution, units, polygon and texture budgets here before inclusion. Screenshots under views are direct Chromium renders.

west.ts generates the original café and gallery fixtures, wall reliefs and two 1536 × 512 panoramic murals. City signs use 1024 × 128 canvas textures. Sculptures use Three.js torus knot geometry. No downloaded art.

flight.ts builds two original stylized pterosaurs with animated membrane geometry. herd.ts also generates expanding water rings. These are interpretive procedural animals without an assigned species or external assets.

Cannon-es 0.20.0 from npm is MIT licensed. The standalone file and THIRD_PARTY_NOTICES.txt include its license. storey.ts and interior.ts generate original stairs, railings, lounge and gallery furnishings, crates and balls in meters. transit.ts uses instanced geometry for pedestrian clothing, hair, facial features and hands. Close detail is limited to 16 m. The figures remain stylized.

The city now uses Cannon-es outdoors and on platforms as well. Planck.js and its peer dependency have been removed. The five additional two-storey venues use original procedural geometry in furnish.ts with shared Three.js primitives. The seven 1536 × 512 wall illustrations and canvas signs are generated locally. Contact shading under the new furnishings uses one transparent instanced batch per occupied tile. No external models, images or paid services.

highrise.ts generates five original tower bases and upper floors, including glazing, stairs, furniture, signs, light fittings, rooftop panels and planting. elevator.ts builds the car, door leaves and rails from instanced boxes in meters. Three.js materials and locally painted textures continue to supply signs and murals. No additional downloads or third-party licenses.

The four three-floor landmarks use original procedural geometry from exhibit.ts and highrise.ts. Spheres, domes, tori, flat rings, blades and box instances form the astronomy, aquarium, ceramics and cycling displays. Fish and jellyfish are static models. The guests reuse the existing transit.ts procedural pedestrian bodies and walking animation. Character contacts and lift platforms continue to use Cannon-es. No new dependencies, external assets, services or license terms were introduced.

Pedestrian stair motion, turning, gaze and pacing use original procedural code in gait.ts, visits.ts and transit.ts. The route planner is implemented in TypeScript. The two Sol Café stair views come from the running WebGL scene. No new art downloads, third-party libraries or license changes.
