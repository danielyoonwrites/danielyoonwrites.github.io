// Makes the bus times file for a city from its transit agency's public schedule file (GTFS, a zip of tables).
//
//   node my-buena-park/scripts/build-bus.mjs buena-park              downloads the file, then builds
//   node my-buena-park/scripts/build-bus.mjs buena-park file.zip     builds from a copy already downloaded
//
// It reads the city pack (cities/<city>.js, under transit.bus) for the download link and the area to keep,
// and writes cities/<city>-bus.js. No packages needed. If anything looks wrong it stops and writes nothing.
import { readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

const [city = "buena-park", local] = process.argv.slice(2);
const folder = new URL("../cities/", import.meta.url);
const stop = why => { console.error("Stopped, nothing written: " + why); process.exit(1); };

// ---- The city pack
globalThis.window = {};
await import(new URL(`${city}.js`, folder)).catch(() => stop(`couldn't read cities/${city}.js`));
const bus = window.CITY_PACKS?.[city]?.transit?.bus ?? stop(`cities/${city}.js has no transit.bus section`);
const { south, west, north, east } = bus.area;

// ---- The zip
let zip;
if (local) zip = readFileSync(local);
else {
  const answer = await fetch(bus.file).catch(e => stop(`couldn't download ${bus.file} (${e.cause?.code ?? e.message}). Download it another way and pass the file's path.`));
  if (!answer.ok) stop(`${bus.file} answered ${answer.status}`);
  zip = Buffer.from(await answer.arrayBuffer());
}
const files = new Map();
{
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) stop("that isn't a zip file");
  let at = zip.readUInt32LE(end + 16);
  for (let n = zip.readUInt16LE(end + 10); n > 0; n--) {
    const nameLength = zip.readUInt16LE(at + 28);
    files.set(zip.toString("utf8", at + 46, at + 46 + nameLength), {
      method: zip.readUInt16LE(at + 10), size: zip.readUInt32LE(at + 20), date: zip.readUInt16LE(at + 14), at: zip.readUInt32LE(at + 42) });
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
}
function table(name, needed = true) {
  const f = files.get(name);
  if (!f) return needed ? stop(`${name} is missing from the schedule file`) : [];
  const start = f.at + 30 + zip.readUInt16LE(f.at + 26) + zip.readUInt16LE(f.at + 28);
  const raw = zip.subarray(start, start + f.size);
  const text = (f.method === 8 ? inflateRawSync(raw) : raw).toString("utf8").replace(/^\uFEFF/, "");
  const [head, ...rows] = text.split(/\r?\n/).filter(Boolean).map(cells);
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}
function cells(line) {
  if (!line.includes('"')) return line.split(",");
  const out = []; let cell = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) { if (c !== '"') cell += c; else if (line[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ",") { out.push(cell); cell = ""; }
    else cell += c;
  }
  return [...out, cell];
}

// ---- Wording: the agency writes names in capitals, like "LA PALMA-MCNEIL"
const SMALL = new Set(["and", "at", "of", "the"]), KEEP = new Set(["PCH"]);
const words = s => s.replace(/([A-Z])(\d+)$/, "$1 $2").split(/\s+/).filter(Boolean).map((w, i) => {
  if (KEEP.has(w)) return w;
  const low = w.toLowerCase();
  if (i && SMALL.has(low)) return low;
  if (low === "transp") return "Transportation";
  return low.replace(/^mc([a-z])/, (_, c) => "mc" + c.toUpperCase()).replace(/^(\W*)([a-z])/, (_, a, c) => a + c.toUpperCase());
}).join(" ");
const nicer = s => bus.names?.[s] ?? s;
const stopName = s => { const i = s.indexOf("-"); return (i < 0 ? [s] : [s.slice(0, i), s.slice(i + 1)]).map(p => nicer(words(p))); };
const signName = s => s.split(/\s+-\s+/).map(p => nicer(words(p))).join(", ");

// ---- Read the tables
if (table("frequencies.txt", false).length) stop("this file has frequencies.txt, which this script doesn't handle yet");
const iso = d => /^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : stop(`odd date: ${d}`);
const routes = new Map(table("routes.txt").map(r => [r.route_id, r]));
const trips = new Map(table("trips.txt").map(t => [t.trip_id, t]));
const stops = new Map(table("stops.txt").map(s => [s.stop_id, s]));
const inArea = s => +s.stop_lat >= south && +s.stop_lat <= north && +s.stop_lon >= west && +s.stop_lon <= east;

const byTrip = new Map();
for (const r of table("stop_times.txt")) {
  if (!byTrip.has(r.trip_id)) byTrip.set(r.trip_id, []);
  byTrip.get(r.trip_id).push(r);
}
const found = new Map(); // stop -> "route|sign|service" -> times
for (const [id, rows] of byTrip) {
  const trip = trips.get(id) ?? stop(`trip ${id} isn't in trips.txt`);
  rows.sort((a, b) => a.stop_sequence - b.stop_sequence);
  rows.forEach((r, i) => {
    if (i === rows.length - 1 || r.pickup_type === "1") return; // the last stop, or drop-off only: nobody can board
    const s = stops.get(r.stop_id) ?? stop(`stop ${r.stop_id} isn't in stops.txt`);
    if (!inArea(s)) return;
    const time = /^(\d{1,2}):(\d{2}):\d{2}$/.exec(r.departure_time) ?? stop(`trip ${id} has no time at stop ${r.stop_id}`);
    const sign = r.stop_headsign || trip.trip_headsign || stop(`trip ${id} has no destination sign`);
    const key = [routes.get(trip.route_id).route_short_name, sign, trip.service_id].join("|");
    if (!found.has(r.stop_id)) found.set(r.stop_id, new Map());
    const groups = found.get(r.stop_id);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(+time[1] * 60 + +time[2]); // minutes after midnight, rounded down; past 1440 is after midnight
  });
}
if (!found.size) stop("no stops in the area. Check transit.bus.area in the city pack");

// ---- The days each service runs, and the dates that differ (holidays)
const used = new Set([...found.values()].flatMap(g => [...g.keys()].map(k => k.split("|")[2])));
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const services = {};
for (const c of table("calendar.txt")) if (used.has(c.service_id)) services[c.service_id] = [DAYS.map(d => c[d]).join(""), iso(c.start_date), iso(c.end_date)];
const missing = [...used].filter(s => !services[s]);
if (missing.length) stop(`no days listed for ${missing}`);
const changes = {};
for (const c of table("calendar_dates.txt", false)) if (used.has(c.service_id))
  ((changes[iso(c.date)] ??= { on: [], off: [] })[c.exception_type === "1" ? "on" : "off"]).push(c.service_id);

// ---- Write it
const signs = [...new Set([...found.values()].flatMap(g => [...g.keys()].map(k => signName(k.split("|")[1]))))].sort();
const gaps = t => t.sort((a, b) => a - b).map((m, i) => i ? m - t[i - 1] : m).join(" ");
const list = [...found].map(([id, groups]) => {
  const s = stops.get(id);
  return [s.stop_code || id, stopName(s.stop_name), +(+s.stop_lat).toFixed(5), +(+s.stop_lon).toFixed(5),
    [...groups].map(([k, g]) => { const [route, sign, service] = k.split("|"); return [route, signs.indexOf(signName(sign)), service, gaps(g)]; })
      .sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true }) || a[1] - b[1] || a[2].localeCompare(b[2]))];
}).sort((a, b) => a[1].join().localeCompare(b[1].join()) || a[0].localeCompare(b[0]));

if (new Set(list.map(s => s[0])).size !== list.length) stop("two stops share a stop number");
const zipDate = files.get("stop_times.txt").date;
const posted = `${1980 + (zipDate >> 9)}-${String(zipDate >> 5 & 15).padStart(2, "0")}-${String(zipDate & 31).padStart(2, "0")}`;
const from = Object.values(services).map(s => s[1]).sort()[0], to = Object.values(services).map(s => s[2]).sort().at(-1);
const out = `// Bus times for ${city}, made by scripts/build-bus.mjs. Don't edit by hand: run the script again.
// From ${bus.agency}'s public schedule file, ${bus.file}
// The file was made on ${posted}. ${bus.agency} owns this data and gives no warranty. See ${bus.source}
// services: which weekdays (Monday first), first date, last date. changes: dates when other services run, such as holidays.
// Each stop: number, [street, cross street], latitude, longitude, then its buses.
// Each bus: route, sign (its place in the signs list, starting at 0), service, then times: the first in minutes
// after midnight, and the rest as minutes after the one before. Past 1440 is after midnight, on the same day's service.
window.CITY_BUS = window.CITY_BUS || {};
window.CITY_BUS[${JSON.stringify(city)}] = {
from: "${from}", to: "${to}",
services: ${JSON.stringify(services)},
changes: ${JSON.stringify(changes)},
signs: ${JSON.stringify(signs, null, 1)},
stops: [
${list.map(s => JSON.stringify(s)).join(",\n")}
]};
`;
writeFileSync(new URL(`${city}-bus.js`, folder), out);
const count = list.reduce((n, s) => n + s[4].reduce((m, g) => m + g[3].split(" ").length, 0), 0);
console.log(`cities/${city}-bus.js: ${list.length} stops, ${count} times, routes ${[...new Set(list.flatMap(s => s[4].map(g => g[0])))].sort((a, b) => a.localeCompare(b, "en", { numeric: true })).join(", ")}`);
console.log(`Covers ${from} to ${to}. ${bus.agency} made its file on ${posted}. ${Math.round(out.length / 1024)} KB.`);
console.log(`Different schedule on: ${Object.keys(changes).sort().join(", ") || "no dates"}. The app calls these holidays, so check that they are.`);
