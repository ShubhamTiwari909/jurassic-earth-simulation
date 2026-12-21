# Worlds Beyond development

Read docs/MASTER_PLAN.md, CURRENT_PROGRESS.md, NEXT_TASK.md and KNOWN_ISSUES.md in docs before changes. Retain exactly two worlds and their full dimensions. Keep exploration free of combat and progression. Preserve deterministic terrain and safe walking routes around both arches. Support WebGL 2, one meter per unit, north along negative Z. Do not publish, push, or incur costs without explicit approval.

Use the existing checkout. See README.md for installation, controls and checks. Run type checks, unit tests, production build and browser tests after changes. Inspect real rendered views. Record measured results, procedural placeholders, licenses and remaining work in docs with each milestone. Make focused local commits.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
