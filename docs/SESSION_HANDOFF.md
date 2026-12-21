# Session handoff

Local Git branch work started from an empty repository. Read README.md and docs/CURRENT_PROGRESS.md. The source of truth for scope is docs/MASTER_PLAN.md. No GitHub push or external deployment occurred. Preserve local history or use the source archive if starting on an empty remote.

1. Install with `npm ci --cache /tmp/npm-cache --no-audit --no-fund`. Run `npm run dev`. Use Node 24. Require WebGL 2. No secrets or runtime network services.
2. Visit both spawns, open M, choose Fern passage and walk through. Turn back through the arch. Check Mist gorge, River crossing and Transit exchange. Use the screenshots in docs/views as visual references.
3. Run `npm run check`, `npm test`, `npm run smoke` and `npm run offline`. For stress testing use `TRIPS=20 npm run smoke`. See PERFORMANCE_REPORT.md for software timing.
4. Continue with NEXT_TASK.md. Record changes, limitations, test outcomes and any new assets. Preserve the two full world sizes.

Cloud install and startup instructions were saved as an unpublished draft. A fresh published Cloud instance has not been tested. The server process is ephemeral.
