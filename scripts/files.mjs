// Lists every file that the game needs without a connection. Runs after a
// build, for the folder of files (out) and for the Next.js server (public).
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? walk(dir + "/" + f.name) : [dir + "/" + f.name],
  );
const exported = process.argv[2] === "out",
  from = exported ? "out/_next/static" : ".next/static",
  hash = createHash("sha256");
let bytes = 0;
const files = [
  ...walk(from).map((f) => [f, "/_next/static" + f.slice(from.length)]),
  ...walk("public/models").map((f) => [f, f.slice("public".length)]),
]
  .filter(([f]) => !/\.map$|_buildManifest|_ssgManifest/.test(f))
  .sort(([, a], [, b]) => (a < b ? -1 : 1))
  .map(([f, url]) => {
    const data = readFileSync(f);
    bytes += data.length;
    hash.update(url).update(data);
    return url;
  });
const text = JSON.stringify({
  version: hash.digest("hex").slice(0, 12),
  bytes,
  files,
});
writeFileSync((exported ? "out" : "public") + "/offline.json", text);
if (exported && !existsSync("out/sw.js"))
  throw new Error("out/sw.js is missing");
console.log(files.length + " files, " + (bytes / 1e6).toFixed(1) + " MB");
