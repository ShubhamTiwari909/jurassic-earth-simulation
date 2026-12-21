# Session handoff

Local Git branch work started from an empty repository. Read README.md and docs/CURRENT_PROGRESS.md. The source of truth for scope is docs/MASTER_PLAN.md. Use the current Git history for the Next.js migration. The original source archive predates this change.

1. Install with `npm ci --cache /tmp/npm-cache --no-audit --no-fund`. Run `npm run dev` on port 3000. Use Node 24. Require WebGL 2. No secrets or runtime network services.
2. Visit both spawns, open M, choose Fern passage and walk through. Turn back through the arch. Check Mist gorge, River crossing, Transit exchange and City library. Walk into the reading room, refresh and try Reset position in the pause menu. At Transit exchange use E to ride to North Terminal. Reload on board, then check the lift at the end of the destination platform. Use the screenshots in docs/views as visual references.
3. Run `npm run check`, `npm test`, `npm run smoke`, `npm run build`, `PRODUCTION=1 npm run smoke` and `npm run offline`. For stress testing use `TRIPS=20 npm run smoke`. See PERFORMANCE_REPORT.md for software timing.
4. Continue with NEXT_TASK.md. Record changes, limitations, test outcomes and any new assets. Preserve the two full world sizes.

Cloud install and startup instructions were saved as an unpublished draft. A fresh published Cloud instance has not been tested. The server process is ephemeral.

For the west plaza, walk into Sol Café and try to walk through the counter. At Tide Gallery check the planter and adjacent glass before using the open center bay. In Jurassic Earth watch the two river fliers from River watch, then visit Herd meadow. Check that waiting on a herd route delays the approaching animal. See tests/doors.pw.ts and src/wildlife.test.ts.

For city contacts, walk along the conservatory pool edge and then use the lift at Transit exchange. Back diagonally left toward the waiting passenger before boarding starts. Verify the stop, reload and try walking around them. tests/train.pw.ts covers contact and reload. src/physics.test.ts covers both platforms, ground separation, braking, sliding, crowds and 3 km of streaming with Cannon-es.

Choose Sol stairs, walk forward and refresh midway. Finish the climb, turn left and enter the lounge. Try pushing a ball and picking up and dropping a crate with E or the on-screen control. Repeat at Tide stairs and return to street level. See tests/floors.pw.ts and src/interior.test.ts for the automated journeys.

Check all seven 2F destinations in the landmark menu. At Fern Market, press Space or tap Jump outside, enter and take the right-hand stairs to the nursery. Reload and look back toward the street. Walk back down and outside. Test a bench jump near a residential avenue. Run src/physics.test.ts for all 400 bench landings and src/interior.test.ts for each building and the airborne entrance case. The train still uses its scripted ride and the visitor cannot carry items between buildings.

For the lift route, select Aurora Hall, walk straight into the cabin and select 6. Reload above the first floor. Exit the cabin at the lookout, explore, then return to 1. Use the right-hand stairs to reach floor 2 and call the cabin with E. Check that you cannot cross the landing doors before the car stops. src/elevator.test.ts exercises all nine towers, and tests/lift.pw.ts combines touch selection, mid-trip reload, stepping off and keyboard return. Compare docs/views/lift-phone.jpg with the mobile control panel.

Start at Coral Aquarium. Follow the backpacked guest, watch the held-door cue, step back and refresh during their ascent. Try boarding together and selecting 3 while the guest crosses the threshold. See src/visits.test.ts for trip, priority, contact and save coverage and tests/guests.pw.ts for the browser route. Compare the display islands in the four new 3F venues with the images in README.md.

Choose Sol stairs and move left of the flight. Watch the visitor climb, reload halfway and follow them upstairs. For a passing check, stand against the right rail halfway up. Compare with a player standing in the center. See src/visits.test.ts for yielding, crate avoidance and mid-flight saves. src/clearance.test.ts covers both visitors through repeated visits to all accessible floors. src/pathfinding.test.ts covers detours, corner clipping, blocked routes and foot contacts. tests/guests.pw.ts checks the café stairs and aquarium lift in Chromium.
