# Next task

Make walking-route validation reproducible with generated collision blocks. Start at River bend, route through the gravel ford at z=60 to Floodplain, then repeat from Conservatory to Transit exchange. Use near-tile geometry, the same 0.35 m radius, height function and movement increments as navigation.ts. Check across cell boundaries and save the first unreachable coordinate. Add regression tests for both routes and fix any blocked crossings without changing world bounds.

Then benchmark sustained walking on a desktop GPU, profile main-thread generation and move terrain sampling into a worker if stalls persist. Upgrade waterfall surfaces, limbs, gait and crowd avoidance before expanding interiors.
