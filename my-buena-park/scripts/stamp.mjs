// Puts a stamp after the name of every file that the app names: "?v=" and 8 letters and numbers, worked out from what's in
// that file. A file that changes gets a new stamp, so a phone that keeps a copy of the app asks for it again, and can tell
// whether it got the right one (sw.js).
//
//   node my-buena-park/scripts/stamp.mjs     run it after changing any file of the app
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const app = new URL("../", import.meta.url), read = file => readFileSync(new URL(file, app));
const stampOf = file => createHash("sha256").update(file).digest("hex").slice(0, 8);
// The files that name others. index.html comes last: it names the rest, so its stamps depend on what's in them.
const cities = readdirSync(new URL("cities/", app)).filter(file => /^(?!.*-bus\.js$).*\.js$/.test(file)).map(file => "cities/" + file);
const NAMERS = ["manifest.webmanifest", ...cities, "index.html"];

// Those files, with the right stamp after every name. `edits` holds files that are different from the saved ones (the checks use it).
export function stamped(edits = {}) {
  const files = { ...edits }, now = file => files[file] ?? read(file);
  for (const namer of NAMERS) files[namer] = String(now(namer)).replace(/([\w./-]+)\?v=\w*/g, (all, name) => {
    try { return `${name}?v=${stampOf(now(name))}`; } catch { return all; } // not one of the app's files
  });
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const changed = Object.entries(stamped()).filter(([file, text]) => text !== String(read(file)));
  for (const [file, text] of changed) writeFileSync(new URL(file, app), text);
  console.log(changed.length ? `New stamps in ${changed.map(([file]) => file).join(", ")}` : "Every stamp was right already");
}
