# Worlds Beyond

Explore two interpretive environments in a desktop WebGL 2 browser. No server-side data, accounts, external assets or API keys are required.

![Jurassic Earth](docs/views/river-bend.jpg)
![Future Civilization](docs/views/conservatory.jpg)

## Run

Use Node 24 and npm. From the repository root run the following.

```sh
npm ci --cache /tmp/npm-cache --no-audit --no-fund
npm run dev
```

Use the address Vite prints (port 5173 by default). In Cloud, request a private preview of port 5173 at the root. Append `?quality=low` for fewer triangles, reduced resolution and disabled shadows, or `?world=city` to start at the conservatory. Hardware acceleration is strongly recommended.

## Visit

Select a world and press **Enter world**. Walk with WASD, hold Shift for a brisk walk and look with the mouse or arrow keys. Click to recapture the mouse, or drag if capture is unavailable. Escape or M opens the menu. Sound starts muted. Turn it on from the menu.

Start at River bend or Conservatory and walk straight ahead about 32 m through the arch. Turn around at the other end to come back. For a shortcut, press M and choose Fern passage or Garden passage. The menu offers direct world selection and landmark jumps. River crossing is a shallow gravel ford. Each world's position and clock save locally. Reset world returns only the selected world to morning at its starting point.

## Verify and package

```sh
npm run check
npm test
npm run smoke
TRIPS=20 npm run smoke
npm run offline
npm run preview
```

Playwright uses system Chromium on this Cloud machine. Elsewhere install Chromium with `npx playwright install chromium` if needed. Tests use port 5182. Production builds use `npm run build` and serve the contents of dist at a site's root. The offline command also bundles scripts, CSS and the Three.js license into dist/Worlds-Beyond.html. Open the HTML in a WebGL 2 desktop browser. If local files are blocked, serve dist with the preview command. Browser storage for local files varies.

Read [current status](docs/CURRENT_PROGRESS.md), [limitations](docs/KNOWN_ISSUES.md) and [handoff](docs/SESSION_HANDOFF.md).
