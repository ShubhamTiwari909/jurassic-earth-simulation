import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const {
  outputFiles: [bundle],
} = await build({
  stdin: {
    contents: `import {createRoot} from 'react-dom/client'
 import Explorer from './src/Explorer'
 createRoot(document.querySelector('#app')).render(<Explorer/>)`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  define: { "process.env.NODE_ENV": '"production"' },
  jsx: "automatic",
  bundle: true,
  write: false,
  minify: true,
  legalComments: "inline",
});
const css = readFileSync("src/style.css", "utf8");
const credits = [
  "cannon-es",
  "three",
  "react",
  "react-dom",
  "scheduler",
  "zustand",
]
  .map((name) => readFileSync("node_modules/" + name + "/LICENSE", "utf8"))
  .concat(readFileSync("node_modules/planck/LICENSE.txt", "utf8"))
  .join("\n");
mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/Worlds-Beyond.html",
  `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Worlds Beyond</title><link rel="icon" href="data:,"><style>${css}</style>
</head><body><div id="app"></div>
<script>${bundle.text.replaceAll("</script", "<\\/script")}</script>
<!-- ${credits} --></body></html>`,
);
