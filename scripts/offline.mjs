import { readFileSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync(file, "utf8");
const html = read("dist/index.html")
  .replace(
    /<script type="module" crossorigin src="(\/assets\/[^"]+)"><\/script>/,
    (_, url) =>
      '<script type="module">' +
      read("dist" + url).replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+)">/,
    (_, url) => "<style>" + read("dist" + url) + "</style>",
  );
if (
  html.includes('"/assets/') ||
  !html.includes("<style>") ||
  !html.includes('<script type="module">')
)
  throw Error("Expected one self-contained script and stylesheet");
writeFileSync(
  "dist/Worlds-Beyond.html",
  html.replace(
    "</body>",
    () =>
      "<!-- Three.js\n" + read("node_modules/three/LICENSE") + "-->\n</body>",
  ),
);
