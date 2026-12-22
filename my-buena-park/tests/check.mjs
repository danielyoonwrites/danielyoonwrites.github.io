// Opens the app the way a phone would and checks that it tells the truth.
// Run from any folder: node my-buena-park/tests/check.mjs  (needs Playwright and Chromium)
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
let playwright;
try { playwright = createRequire(import.meta.url)("playwright"); }
catch { playwright = createRequire(process.cwd() + "/")("playwright"); }

const app = new URL("../", import.meta.url);
const server = createServer(async (q, r) => {
  const path = q.url.split("?")[0].slice(1) || "index.html"; // without the ?v= number
  const kind = { js: "text/javascript", webp: "image/webp" }[path.split(".").pop()] || "text/html";
  try { const b = await readFile(new URL(path, app)); r.writeHead(200, { "content-type": kind }).end(b); }
  catch { r.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const site = `http://localhost:${server.address().port}/`;
const browser = await playwright.chromium.launch();
let passed = 0, failed = 0;
const check = (name, ok, detail = "") => { ok ? passed++ : failed++; if (!ok || process.argv.includes("--all")) console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  " + detail}`); };
const same = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);

// Opens a screen on a phone-sized window, at a chosen Buena Park time, language, place, and kind of phone.
async function open(hash, use, { at = "2026-12-22T12:00", lang = "en", big = false, spot, zone = "America/Los_Angeles", width = 390, height = 844, dark = false, agent, setup, noData } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? "dark" : "light", timezoneId: zone, userAgent: agent, geolocation: spot, permissions: spot ? ["geolocation"] : [] });
  await ctx.route(u => u.hostname !== "localhost", r => r.abort()); // the app must work without the outside font
  if (noData) await ctx.route("**/*-bus.js?*", r => r.abort());
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", e => check(`no script errors on ${hash}`, false, e.message));
  await page.clock.setFixedTime(new Date(at + (at < "2027-03-14" || at > "2027-11-07" ? "-08:00" : "-07:00")));
  await page.addInitScript(([l, b]) => { localStorage.setItem("mbp-lang", l); localStorage.setItem("mbp-big", b ? "1" : "0"); }, [lang, big]);
  if (setup) await page.addInitScript(setup);
  await page.goto(site + hash);
  if (/^#(bus|stop)/.test(hash) && !noData) await page.waitForSelector("#view .from");
  try { return await use(page, ctx); } catch (e) { check(`${hash} ran to the end`, false, e.message.split("\n")[0]); } finally { await ctx.close(); }
}
const text = (page, where = "#view") => page.locator(where).innerText();
const title = page => page.locator("#title").textContent();
const jobs = [];
const job = f => jobs.push(f);
const LANGS = ["en", "es", "ko"];
const SCREENS = ["home", "numbers", "report", "groups", "events", "transit", "library", "services", "about", "bus", "bus/Beach", "bus/Beach%20%26%20La%20Palma", "stop/0784"];

// ---- The top of every screen: its name, "Unofficial," the way back, and 911 on the first screenful, alone in its red bar.
for (const lang of LANGS) for (const big of [false, true]) job(() => open("#home", async p => {
  const go = r => p.evaluate(r => new Promise(done => { if (location.hash === "#" + r) return done(); addEventListener("hashchange", () => done(), { once: true }); location.hash = "#" + r; }), r);
  const wrong = [], unofficial = { en: "Unofficial", es: "No oficial", ko: "비공식" }[lang], notCity = { en: "Not affiliated with the City of Buena Park", es: "No está afiliada con la Ciudad de Buena Park", ko: "부에나파크시와 관련이 없습니다" }[lang];
  for (const r of SCREENS) {
    await go(r);
    if (/^(bus|stop)/.test(r)) await p.waitForSelector("#view .from");
    const s = await p.evaluate(() => {
      const box = e => e.getBoundingClientRect(), sos = document.querySelector(".sos"), bar = box(document.querySelector(".tabs")), call = document.getElementById("sosCall"), red = getComputedStyle(sos).backgroundColor;
      return { names: document.querySelectorAll("h1").length, tab: document.title, top: scrollY, header: document.querySelector("header").innerText, foot: document.querySelector("footer").innerText,
        call: call.getAttribute("href"), seen: box(call).bottom <= bar.top && box(call).top >= 0, phones: sos.querySelectorAll("a").length, wide: document.documentElement.scrollWidth - innerWidth,
        red: [...document.querySelectorAll("body *")].filter(e => !e.closest(".sos, [data-sos]") && getComputedStyle(e).backgroundColor === red).length,
        back: document.getElementById("back").offsetParent !== null, now: [...document.querySelectorAll(".tabs a")].map(a => a.getAttribute("aria-current") ? 1 : 0).join("") };
    });
    const tab = { home: "1000", numbers: "0010", report: "0001", bus: "0100", stop: "0100" }[r.split("/")[0]] || "0000";
    if (s.names !== 1 || !s.tab.includes("My Buena Park") || s.top !== 0 || !s.header.includes(unofficial) || !s.foot.includes(notCity) || s.call !== "tel:911" || !s.seen || s.phones !== 1 || s.red || s.wide > 0 || s.back === (r === "home") || s.now !== tab) wrong.push([r, s]);
  }
  same(`the top of every screen in ${lang}${big ? ", larger text" : ""}`, wrong, []);
}, { lang, big, width: 360, height: 640 }));

// The same 911 button in a short window: a phone held sideways, and a low window on a computer.
for (const lang of LANGS) for (const big of [false, true]) job(() => open("#home", async p => {
  const hidden = [];
  for (const [width, height] of [[640, 280], [740, 320], [915, 340], [960, 485], [1280, 560]]) {
    await p.setViewportSize({ width, height });
    for (const r of ["#home", "#report", "#transit"]) {
      await p.evaluate(r => { location.hash = r; }, r); await p.waitForFunction(r => document.documentElement.dataset.screen === r.slice(1), r);
      const spare = await p.evaluate(() => { scrollTo(0, 0); return Math.floor(document.querySelector(".tabs").getBoundingClientRect().top - document.getElementById("sosCall").getBoundingClientRect().bottom); });
      if (spare < 0) hidden.push(`${width}x${height} ${r}: ${-spare}px hidden`);
    }
  }
  same(`911 is in view in a short window in ${lang}${big ? ", larger text" : ""}`, hidden, []);
}, { lang, big, width: 640, height: 280 }));

// ---- The skip link keeps you on the screen you're on, and moves focus to the main area.
for (const r of SCREENS) job(() => open("#" + r, async p => {
  const before = await title(p);
  await p.keyboard.press("Tab");
  const onSkip = await p.evaluate(() => document.activeElement.className);
  await p.keyboard.press("Enter");
  await p.waitForTimeout(100);
  same(`skip link on ${r}`, [onSkip, await title(p), ...await p.evaluate(() => [location.hash, document.activeElement.id])], ["skip", before, "#" + r, "main"]);
}));

// ---- The opening screen: the photos and their credits, the eight buttons, the cards, and the bar at the bottom.
for (const lang of LANGS) job(() => open("#home", async p => {
  await p.locator(".ride").scrollIntoViewIfNeeded();
  await p.waitForFunction(() => [...document.querySelectorAll("#pic, .ride img")].every(i => i.complete && i.naturalWidth > 400));
  const got = await p.evaluate(() => {
    const photos = Object.values(CITY_PACKS["buena-park"].photos), foot = document.querySelector("footer"), links = [...foot.querySelectorAll("a")].map(a => a.href);
    return { shown: ["#pic", ".ride img"].map(q => document.querySelector(q).getAttribute("src")), files: photos.map(f => f.file),
      described: ["#pic", ".ride img"].every(q => document.querySelector(q).alt.length > 10), credited: photos.every(f => foot.innerText.includes(f.by) && foot.innerText.includes(f.title) && foot.innerText.includes(f.license) && links.includes(f.url) && links.includes(f.licenseUrl)),
      tiles: [...document.querySelectorAll(".tile")].map(a => a.getAttribute("href")).join(" ") };
  });
  same(`photos and credits on Home in ${lang}`, [got.shown, got.described, got.credited], [got.files, true, true]);
  same(`eight buttons on Home in ${lang}`, got.tiles, "#numbers #report #transit #library #events #groups #services #about");
}, { lang }));
job(() => open("#about", async p => check("About credits both photos and says what was changed", await p.evaluate(() => Object.values(CITY_PACKS["buena-park"].photos).every(f => {
  const line = [...document.querySelectorAll("#view p")].find(x => x.innerText.includes(f.title));
  return line && [f.by, f.license, "It was cropped"].every(w => line.innerText.includes(w)) && [f.url, f.licenseUrl].every(u => [...line.querySelectorAll("a")].some(a => a.href === u));
})))));
for (const [lang, date] of [["en", "Tuesday, December 22"], ["es", "martes, 22 de diciembre"], ["ko", "12월 22일 화요일"]]) job(() => open("#home", async p => {
  same(`the date on Home in ${lang}`, await p.locator("#above").textContent(), date);
  // A phone can keep the app open overnight.
  await p.clock.setFixedTime(new Date("2026-12-28T08:00:00-08:00"));
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  check(`Home moves to the new day and week in ${lang}`, await p.locator("#above").textContent() !== date && /New Year's Day|Año Nuevo|새해 첫날/.test(await p.locator(".today .card .say").first().textContent()));
}, { lang }));
job(() => open("#home", async p => {
  await p.locator(".tabs a").nth(2).click(); await p.waitForFunction(() => location.hash === "#numbers");
  same("a new screen starts at its name", [await title(p), await p.evaluate(() => document.activeElement.id)], ["Phone numbers", "title"]);
  await p.evaluate(() => scrollTo(0, 500));
  await p.locator(".tabs a").nth(2).click(); await p.waitForTimeout(100);
  same("tapping the bar's open screen goes back to its top", await p.evaluate(() => scrollY), 0);
  await p.locator("#back").click(); await p.waitForSelector(".tiles");
  same("the way back opens Home", await title(p), "My Buena Park");
}));
// Nothing hides behind the bar: not the end of the page, and not a link reached with the keyboard.
for (const r of ["home", "numbers", "bus", "about"]) job(() => open("#" + r, async p => {
  const hidden = await p.evaluate(async () => {
    const bar = () => document.querySelector(".tabs").getBoundingClientRect().top, out = [];
    scrollTo(0, document.documentElement.scrollHeight); await new Promise(requestAnimationFrame);
    if (document.querySelector("footer .wrap").getBoundingClientRect().bottom > bar()) out.push("the end of the page");
    return out;
  });
  await p.evaluate(() => { scrollTo(0, 0); document.getElementById("main").focus({ preventScroll: true }); });
  for (let i = 0; i < 60; i++) {
    await p.keyboard.press("Tab");
    const at = await p.evaluate(() => { const e = document.activeElement, b = e.getBoundingClientRect(); return e.closest(".tabs") || e === document.body ? "" : b.bottom > document.querySelector(".tabs").getBoundingClientRect().top || b.top < 0 ? "hidden: " + e.innerText : "fine"; });
    if (!at) break;
    if (at !== "fine") hidden.push(at);
  }
  same(`nothing hides behind the bar on ${r}`, hidden, []);
}, { width: 360, height: 640 }));
// Typing opens the phone's keyboard, so results have to show in the upper part of the screen.
job(() => open("#home", async p => {
  await p.fill("#q", "water"); await p.waitForTimeout(100);
  same("results show above the keyboard", await p.evaluate(() => [document.querySelector("#sres b").getBoundingClientRect().bottom < 330, document.getElementById("q").getBoundingClientRect().top >= 0]), [true, true]);
}, { width: 360, height: 400 }));

// ---- Holiday trash delays show in the right week. City rule: a Sunday holiday delays the
// week that starts that day; a Saturday holiday delays nothing.
const SUN = "falls on a Sunday", SAT = "falls on a Saturday", DELAY = "Because of", NONE = "No holiday delay";
for (const [day, want, why] of [
  ["2027-06-28", NONE, "Monday before Sunday July 4"],
  ["2027-07-02", NONE, "Friday before Sunday July 4"],
  ["2027-07-03", SUN, "Saturday, looking ahead to next week"],
  ["2027-07-04", SUN, "Sunday July 4 itself"],
  ["2027-07-05", SUN, "Monday after Sunday July 4"],
  ["2027-07-09", SUN, "Friday after Sunday July 4"],
  ["2027-07-10", NONE, "Saturday, the delay is over"],
  ["2026-12-22", DELAY, "Christmas on a Friday"],
  ["2026-12-28", DELAY, "New Year's Day 2027, across the year change"],
  ["2027-05-31", DELAY, "Memorial Day"],
  ["2027-12-20", SAT, "Christmas on a Saturday"],
  ["2027-12-28", SAT, "New Year's Day 2028 on a Saturday"],
  ["2033-12-27", "Christmas Day " + SUN, "week after Sunday Christmas 2033"],
  ["2034-01-03", "New Year's Day " + SUN, "week after Sunday New Year's Day 2034"],
  ["2027-03-10", NONE, "ordinary week"],
]) job(() => open("#home", async p => {
  const msg = await p.locator(".today .card .say").first().textContent();
  check(`trash ${day}, ${why}`, msg.includes(want), msg);
}, { at: day + "T12:00" }));

for (const [lang, day, want] of [["en", "2026-12-22", "Because of Christmas Day, Friday pickups move one day later, to Saturday, December 26."], ["en", "2026-12-28", "Because of New Year's Day, Friday pickups move one day later, to Saturday, January 2."], ["es", "2026-12-22", "Por Navidad, la recolección del viernes se mueve un día, al sábado, 26 de diciembre."], ["ko", "2026-12-22", "크리스마스 때문에 금요일 수거가 하루 늦은 12월 26일 토요일로 미뤄집니다."]]) job(() => open("#home", async p => same(`a Friday trash holiday in ${lang} on ${day}`, await p.locator(".today .card .say").first().textContent(), want), { at: day + "T12:00", lang }));

// ---- The station: the overnight parking rule in each language, and the buses OCTA's schedule sends there.
for (const [lang, want] of [["en", /1 a\.m\. to 4 a\.m\./], ["es", /1 a\.m\. a 4 a\.m\./], ["ko", /오전 1시.*4시/]]) job(() => open("#transit", async p => {
  const t = await text(p);
  check(`parking rule in ${lang}`, want.test(t));
  check(`station buses in ${lang}`, t.includes("29, 29A, 123, 129") && !/\b25\b/.test(t), t);
}, { lang }));
job(() => open("#bus/Buena%20Park%20Metrolink%20Station", async p => {
  const [listed, inFile] = await p.evaluate(() => { const c = CITY_PACKS["buena-park"], s = c.transit.station;
    return [s.buses, [...new Set(CITY_BUS[c.id].stops.filter(x => x[1][0].startsWith(s.busStop)).flatMap(x => x[4].map(b => b[0])))]]; });
  same("station buses match the schedule file", [...listed].sort(), inFile.sort());
  same("the station has two bus stops", await p.locator("a.stop").count(), 2);
}));

// ---- Bus times match OCTA's printed Route 29/29A timetable (effective Nov 8, 2026), southbound at Knott's Berry Farm.
// https://www.octa.net/ebusbook/routepdf/route029.pdf, pages 2 and 4. The boxed trips on page 4 run on Saturday only.
const WEEKDAY = "4:55 5:25 5:52 6:22 6:52 7:18 7:48 8:19 8:49 9:19 9:49 10:19 10:49 11:19 11:49 12:19p 12:49p 1:18p 1:48p 2:18p 2:48p 3:18p 3:50p 4:20p 4:50p 5:20p 5:50p 6:20p 6:50p 7:20p 7:50p 8:20p 8:50p 9:20p 10:20p 11:20p 12:24next";
const SUNDAY = "4:45 5:27 6:07 6:44 7:19 7:49 8:19 8:46 9:16 9:38 9:58 10:18 10:38 10:58 11:18 11:38 11:58 12:17p 12:36p 12:57p 1:17p 1:37p 1:57p 2:18p 2:37p 2:58p 3:19p 3:39p 3:59p 4:20p 4:40p 5:00p 5:20p 5:40p 6:00p 6:20p 6:40p 7:00p 7:30p 8:00p 8:30p 9:02p 9:32p 10:02p 10:32p 11:02p 11:32p";
const SATURDAY = SUNDAY + " 12:05next 12:36next";
for (const zone of ["America/Los_Angeles", "Asia/Seoul"]) job(() => open("#stop/0784", async p => {
  await p.click("details summary");
  for (const [day, want, why] of [["2026-12-22", WEEKDAY, "a Tuesday"], ["2026-12-25", SUNDAY, "Christmas, on the Sunday schedule"], ["2026-12-26", SATURDAY, "a Saturday"], ["2026-12-27", SUNDAY, "a Sunday"], ["2027-01-01", SUNDAY, "New Year's Day"], ["2027-02-12", WEEKDAY, "the last Friday covered"]]) {
    await p.fill("#busday", day);
    const got = await p.evaluate(() => {
      const order = s => { const [, h, m, x] = /(\d+):(\d+)(.*)/.exec(s); return (h % 12) * 60 + +m + (x === "p" ? 720 : x === "next" ? 1440 : 0); };
      return [...document.querySelectorAll("#daytimes .bus")].filter(e => /^29A? toward Huntington Beach/.test(e.innerText)).flatMap(e => [...e.nextElementSibling.children].map(li =>
        li.innerText.replace(/\s+/g, " ").replace(" a.m. next day", "next").replace(" a.m.", "").replace(" p.m.", "p"))).sort((a, b) => order(a) - order(b)).join(" ");
    });
    same(`Route 29 on ${day}, ${why}, phone set to ${zone}`, got, want);
  }
}, { zone }));

// ---- The next buses, minute by minute. Rows are "route time wait".
const board = p => p.evaluate(() => [...document.querySelectorAll("#live li")].map(li => [li.querySelector(".route").innerText, li.querySelector(".when b").innerText, li.querySelector(".when span").innerText].join(" ").trim()));
const only29 = rows => rows.filter(r => /^29A? /.test(r));
for (const [at, want, why] of [
  ["2026-12-22T15:17", "29 3:18 p.m. in 1 min", "a minute before"],
  ["2026-12-22T15:18", "29 3:18 p.m. now", "right on time"],
  ["2026-12-22T15:19", "29 3:50 p.m. in 31 min", "a minute after"],
  ["2026-12-24T23:40", "29 12:24 a.m. in 44 min", "a bus after midnight"],
  ["2026-12-25T00:10", "29 12:24 a.m. in 14 min", "after midnight, still last night's bus"],
  ["2026-12-25T00:30", "29 4:45 a.m.", "Christmas morning, on the Sunday schedule"],
  ["2026-12-27T00:20", "29 12:36 a.m. in 16 min", "Saturday's last bus, early Sunday"],
  ["2026-12-28T00:20", "29 4:55 a.m.", "no late bus on a Sunday night"],
  ["2027-02-13T23:50", "29A 12:05 a.m. in 15 min", "the schedule's last night"],
]) for (const zone of ["America/Los_Angeles", "America/New_York"]) job(() => open("#stop/0784", async p => same(`next bus at ${at}, ${why}, phone set to ${zone}`, only29(await board(p))[0], want), { at, zone }));
job(() => open("#stop/0784", async p => {
  same("tomorrow's buses say so", only29(await board(p)).slice(0, 2), ["29 12:24 a.m. in 44 min", "29 4:45 a.m. Tomorrow"]);
  await p.clock.setFixedTime(new Date("2026-12-24T23:50:00-08:00"));
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  same("the wait stays right while the screen is open", only29(await board(p))[0], "29 12:24 a.m. in 34 min");
}, { at: "2026-12-24T23:40" }));
job(() => open("#stop/0784", async p => check("Christmas says it's a holiday schedule", (await text(p)).includes("Fri, Dec 25: buses run on the holiday schedule.")), { at: "2026-12-25T09:00" }));

// ---- After the schedule ends, no times at all: only where to get them.
for (const hash of ["#stop/0784", "#bus", "#bus/Beach%20%26%20La%20Palma"]) job(() => open(hash, async p => {
  const t = await text(p);
  check(`expired schedule on ${hash}`, t.includes("only has the bus schedule for Nov 8, 2026 to Feb 13, 2027") && !/\d:\d\d/.test(t) && t.includes("(714) 636-7433"), t);
}, { at: "2027-02-14T09:00" }));
job(() => open("#stop/0784", async p => {
  await p.click("details summary");
  await p.fill("#busday", "2027-02-20");
  check("a day outside the schedule isn't called a day with no buses", (await text(p, "#daytimes")).includes("only has the bus schedule"));
}));

// ---- Old news takes itself down: `until` is the last day the alert and each news item show, and lists skip what's past.
const cards = p => p.locator(".today .card").count();
for (const [day, want] of [["2027-01-31", 2], ["2027-02-01", 1]]) job(() => open("#home", async p => same(`the trash card, and the alert until its last day, on ${day}`, await cards(p), want), { at: day + "T12:00" }));
for (const [day, events, news] of [["2026-12-22", 5, 3], ["2026-12-31", 5, 3], ["2027-01-01", 5, 2], ["2027-01-06", 5, 1], ["2027-02-16", 1, 0], ["2027-02-17", 0, 0]]) job(() => open("#events", async p => {
  same(`library events and city news on ${day}`, await p.evaluate(() => { const lists = [...document.querySelectorAll("#view h2")].map(h => h.nextElementSibling.matches("ul") ? h.nextElementSibling.children.length : 0); return [lists[0], lists[2]]; }), [events, news]);
  same(`the library calendar, city calendar, and city news stay one tap away on ${day}`, await p.evaluate(() => ["buenaparklibrary.org/calendar", "buenapark.com/calendar.php", "buenapark.com/newslist.php"].map(u => !!document.querySelector(`#view a.go[href$="${u}"]`))), [true, true, true]);
}, { at: day + "T12:00" }));
for (const [day, first, count] of [["2026-12-26", "Thu, Dec 24 – Sat, Dec 26 Closed", 5], ["2026-12-27", "Mon, Dec 28 – Wed, Dec 30 Closes at 5 p.m.", 5], ["2027-12-31", "Fri, Dec 31 – Mon, Jan 3 Closed", 1], ["2028-01-04", undefined, 0]]) job(() => open("#library", async p => {
  const rows = await p.evaluate(() => [...document.querySelectorAll("#view .rows")][1].matches(".links") ? [] : [...[...document.querySelectorAll("#view .rows")][1].children].map(li => li.innerText.replace(/\s+/g, " ").trim()));
  same(`library closures on ${day}`, [rows[0], rows.length], [first, count]);
}, { at: day + "T12:00" }));
for (const [lang, want] of [["es", ["Lunes a jueves", "10:00 a.m. a 8:00 p.m.", "Cerrada"]], ["ko", ["월요일~목요일", "오전 10시~오후 8시", "휴관"]]]) job(() => open("#library", async p => { const t = await text(p); check(`library hours and closures in ${lang}`, want.every(w => t.includes(w)) && !/Monday|Closed|Closes/.test(t), t); }, { lang }));

// ---- The city pack makes sense, and nothing in it runs out quietly.
job(() => open("#home", async p => {
  const C = await p.evaluate(() => CITY_PACKS["buena-park"]);
  const real = s => /^\d{4}-\d\d-\d\d$/.test(s) && new Date(s).toISOString().startsWith(s);
  const inOrder = list => list.every((x, i) => !i || list[i - 1] <= x);
  const days = C.events.library.map(([page]) => page.slice(0, 10)), spans = C.library.changes.flatMap(c => [c.from, c.to]);
  same("every date is real and in order", [[...days, ...spans, C.checked, C.alert.until, ...C.news.flatMap(n => [n.date, n.until])].filter(d => !real(d)), inOrder(days), inOrder(spans)], [[], true, true]);
  same("every phone number to report a problem says where it came from", C.report.filter(r => r.phone && !r.emergency && !r.url && !r.source).map(r => r.key), []);
  const links = JSON.stringify(C).match(/https?:[^"\\]+/g);
  same("every link is secure", links.filter(u => !u.startsWith("https://")), []);
  for (const [what, end] of [["library events", days.at(-1)], ["library closures", spans.at(-1)], ["the city alert", C.alert.until], ["city news", C.news.map(n => n.until).sort().at(-1)]]) {
    const left = Math.round((new Date(end) - Date.now()) / 864e5);
    console.log(`${left < 0 ? "RAN OUT" : "Note"}: ${what}, shown through ${end} (${left} days from today). After that the app leaves them out.`);
  }
}));
job(() => open("#about", async p => {
  const words = await text(p);
  same("a mistake can be reported to the person who made the app", await p.locator('#view a[href^="mailto:"]').getAttribute("href"), "mailto:thingsdanwrites@gmail.com?subject=My%20Buena%20Park");
  check("About says it's unofficial, who made it, and that email doesn't reach the city", ["not affiliated with the City of Buena Park", "Made by Daniel Yoon", "This doesn't reach the city"].every(w => words.includes(w)), words);
}));

// ---- Finding stops by location. The app must not save or send where you are.
const KNOTTS = { latitude: 33.8462, longitude: -117.9981 }, FAR = { latitude: 34.0522, longitude: -118.2437 };
job(() => open("#bus", async (p, ctx) => {
  const sent = [];
  ctx.on("request", r => sent.push(r.url()));
  await p.click("#busnear");
  await p.waitForSelector("a.stop");
  const got = await p.evaluate(() => ({ hash: location.hash, names: [...document.querySelectorAll("a.stop b")].map(b => b.innerText), saved: Object.keys(localStorage).sort(), session: sessionStorage.length, cookie: document.cookie }));
  same("nearest stops first", [got.hash, got.names.length, ...got.names.slice(0, 4).map(n => n.split(" & ").sort().join())], ["#bus/near", 6, ..."1234"].map((x, i) => i < 2 ? x : "Beach,La Palma"));
  same("location isn't sent", sent, []);
  same("location isn't saved", [got.saved, got.session, got.cookie], [["mbp-big", "mbp-lang"], 0, ""]);
  await p.reload(); await p.waitForSelector("#busnear");
  same("location is forgotten when the app reloads", await title(p), "Bus times");
  await p.click("#busnear"); await p.waitForSelector("a.stop");
  same("finding stops works again after a reload", await title(p), "Stops near you");
}, { spot: KNOTTS }));
job(() => open("#bus", async p => { await p.click("#busnear"); await p.waitForFunction(() => /outside the Buena Park area/.test(document.getElementById("busnote").textContent)); check("outside the area", true); }, { spot: FAR }));
job(() => open("#bus", async p => {
  await p.click("#busnear"); await p.waitForFunction(() => /didn't share your location/.test(document.getElementById("busnote").textContent));
  check("location refused", true);
  await p.click("#back"); await p.waitForSelector(".tiles"); await p.goBack(); await p.waitForSelector("#busnote", { state: "attached" });
  same("an old message is gone next time", await p.locator("#busnote").textContent(), "");
}));
job(() => open("#bus", async p => { await p.click("#busnear"); await p.waitForFunction(() => /couldn't find your location/.test(document.getElementById("busnote").textContent)); check("location not found", true); },
  { setup: () => { navigator.geolocation.getCurrentPosition = (ok, no) => no({ code: 2 }); } }));
job(() => open("#bus", async p => { await p.click("#busnear"); await p.waitForSelector("a.stop"); check("a rough location says so", (await text(p)).includes("only a rough location")); }, { spot: { ...KNOTTS, accuracy: 2000 } }));
job(() => open("#bus", async p => {
  await p.click("#busnear"); await p.evaluate(() => { location.hash = "#numbers"; }); await p.waitForTimeout(700);
  same("a late answer doesn't pull you off another screen", await p.evaluate(() => location.hash), "#numbers");
}, { setup: () => { navigator.geolocation.getCurrentPosition = ok => setTimeout(() => ok({ coords: { latitude: 33.8462, longitude: -117.9981, accuracy: 20 } }), 300); } }));

// "Find stops near me" on Home does the same in one tap: it opens the bus screen, which starts looking.
job(() => open("#home", async p => {
  await p.click("#ride"); await p.waitForSelector("a.stop");
  same("the button on Home finds the stops nearby", [await title(p), await p.evaluate(() => location.hash), await p.locator("a.stop").count()], ["Stops near you", "#bus/near", 6]);
  await p.goBack(); await p.waitForSelector("#busnear"); await p.waitForTimeout(300);
  same("going back doesn't start another search", [await p.evaluate(() => location.hash), await p.locator("#busnote").textContent()], ["#bus", ""]);
  await p.goBack(); await p.waitForSelector(".tiles");
}, { spot: KNOTTS }));
job(() => open("#home", async p => {
  await p.click("#ride"); await p.waitForFunction(() => /didn't share your location/.test((document.getElementById("busnote") || {}).textContent));
  check("the button on Home says so when location is refused, and offers the streets", await p.locator("#live .chips a").count() > 15);
}));
job(() => open("#home", async p => {
  await p.click("#ride"); await p.evaluate(() => { location.hash = "#numbers"; }); await p.waitForTimeout(500);
  await p.evaluate(() => { location.hash = "#bus"; }); await p.waitForSelector("#busnear"); await p.waitForTimeout(200);
  same("leaving before the stops load cancels the search", [await p.evaluate(() => location.hash), await p.locator("#busnote").textContent()], ["#bus", ""]);
}, { spot: KNOTTS, setup: () => { const add = Element.prototype.append; Element.prototype.append = function (...x) { setTimeout(() => add.apply(this, x), x[0].src ? 250 : 0); }; } }));

// ---- Finding stops by typing.
job(() => open("#bus", async p => {
  const find = async q => { await p.fill("#busq", q); return p.evaluate(() => [...document.querySelectorAll("#live a.stop b")].map(b => b.innerText.split(" & ").sort().join())); };
  for (const q of ["beach la palma", "La Palma & Beach", "Beach Blvd and La Palma Ave", "beach y la palma"]) same(`search "${q}"`, await find(q), Array(4).fill("Beach,La Palma"));
  for (const q of ["784", "0784", "stop 784", "parada 784", "정류장 784", "knott's berry farm southbound".slice(0, 18)]) check(`search "${q}"`, (await find(q)).includes("Beach,Knott's Berry Farm"));
  same("a street name offers the street", [await find("beach"), await p.locator("#live .chips a").first().innerText()], [[], "Beach"]);
  await find("zzzz");
  check("no match says so and still offers streets", (await text(p, "#live")).includes("No stop matched") && await p.locator("#live .chips a").count() > 15);
  same("no match is read aloud", await p.locator("#busfound").textContent(), "No stop matched. Check the spelling, or pick a street.");
  await find("beach la palma"); await p.click("#live a.stop"); await p.waitForSelector(".when"); await p.click("#back"); await p.waitForSelector("#busq");
  same("going back keeps the search", [await p.inputValue("#busq"), await p.locator("#live a.stop").count()], ["beach la palma", 4]);
}));
job(() => open("#home", async p => { await p.fill("#q", "bus"); check("home search finds bus times", await p.locator('#sres a[href="#bus"]').count() === 1); }));

// ---- Every street and corner opens, and every stop can be reached by tapping.
job(() => open("#bus", async p => {
  const lost = await p.evaluate(async () => {
    const go = h => new Promise(done => { addEventListener("hashchange", () => done(), { once: true }); location.hash = h; });
    const links = kind => [...document.querySelectorAll(`#live a[href^="#${kind}/"], .chips a[href^="#${kind}/"]`)].map(a => a.getAttribute("href"));
    const reached = new Set(), wrong = [], corners = new Set(), note = () => links("stop").forEach(h => reached.add(h.slice(6)));
    for (const street of links("bus")) { await go(street); links("bus").forEach(h => corners.add(h)); note(); }
    for (const corner of corners) { await go(corner); note(); if (document.querySelector("#title").textContent !== decodeURIComponent(corner.slice(5)) || !links("stop").length) wrong.push(corner); }
    return { wrong, missed: CITY_BUS["buena-park"].stops.map(s => s[0]).filter(id => !reached.has(id)), corners: corners.size > 200 };
  });
  same("every stop can be reached by tapping", lost, { wrong: [], missed: [], corners: true });
}));

// ---- The schedule file makes sense.
job(() => open("#bus", async p => {
  const [d, area] = await p.evaluate(() => [CITY_BUS["buena-park"], CITY_PACKS["buena-park"].transit.bus.area]);
  const bad = [];
  for (const [id, , la, lo, buses] of d.stops) {
    if (la < area.south || la > area.north || lo < area.west || lo > area.east) bad.push(`${id} is outside the area`);
    for (const [route, sign, service, gaps] of buses) {
      const g = gaps.split(" ").map(Number), end = g.reduce((a, b) => a + b, 0);
      if (!d.signs[sign] || !d.services[service] || g.some(x => !(x >= 0)) || end >= 1800) bad.push(`${id} route ${route}`);
    }
  }
  same("schedule file problems", bad, []);
  // The app calls these dates holidays, so each one must be a holiday OCTA lists:
  // https://www.octa.net/getting-around/bus/oc-bus/routes-and-schedules/holiday-schedules
  const nth = (y, m, n) => { const x = new Date(Date.UTC(y, m, 1)); const thu = 1 + (11 - x.getUTCDay()) % 7; return thu + 7 * (n - 1); };
  const monday = (y, m, last) => { for (let i = last ? 31 : 1; ; last ? i-- : i++) { const x = new Date(Date.UTC(y, m, i)); if (x.getUTCMonth() === m && x.getUTCDay() === 1) return i; } };
  const holiday = day => { const [y, m, n] = day.split("-").map(Number); return ["1-1", "7-4", "12-25", `5-${monday(y, 4, true)}`, `9-${monday(y, 8)}`, `11-${nth(y, 10, 4)}`].includes(`${m}-${n}`); };
  same("dates with a different schedule are all holidays", Object.keys(d.changes).filter(x => !holiday(x)), []);
  const left = d.to;
  const days = Math.round((new Date(left) - Date.now()) / 864e5);
  console.log(`${days < 0 ? "REFRESH NOW" : "Note"}: the bus schedule ends ${left} (${days} days from today). See "Update the bus times" in the notes.`);
}));

// ---- Texting OCTA, and what happens when the schedule doesn't load.
for (const [phone, agent, want] of [["Android", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36", "sms:628246?body=784"], ["iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", "sms:628246&body=784"]])
  job(() => open("#stop/0784", async p => same(`text link on ${phone}`, await p.locator('a[href^="sms:"]').getAttribute("href"), want), { agent }));
job(() => open("#stop/0784", async (p, ctx) => {
  await p.waitForSelector("#busretry");
  check("a failed load says so and gives the phone number", (await text(p)).includes("didn't load") && (await text(p)).includes("(714) 636-7433"));
  await ctx.unroute("**/*-bus.js?*"); await p.click("#busretry"); await p.waitForSelector(".when");
  same("Try again opens the stop", await title(p), "Beach & Knott's Berry Farm");
}, { noData: true }));

// ---- Every screen in every language: nothing blank and nothing wider than a small phone. The top, the bar, the labels
// for screen readers, and the bus screens also have nothing left in English. (Other screens still have some: a known gap.)
const ENGLISH = /\b(toward|Next|Pick|Find|Stops?|Stop number|in \d+ min|Text \d|Back to|schedule for|checked|next day|Home|Phone|Report|Bus|Call|Unofficial|Main menu|Language|larger text|sign at|lake with)\b/;
for (const lang of LANGS) for (const hash of ["#home", "#numbers", "#report", "#groups", "#events", "#transit", "#library", "#services", "#about", "#bus", "#bus/Beach", "#bus/Beach%20%26%20La%20Palma", "#bus/Fullerton%20Park%20and%20Ride", "#stop/0784", "#stop/nope"]) job(() => open(hash, async p => {
  if (hash.startsWith("#stop/0")) await p.click("details summary");
  const all = await text(p, "body"), wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const mine = (await p.evaluate(bus => [...document.querySelectorAll(bus ? "body" : "header, .sos, .tabs")].map(e => e.innerText).concat([...document.querySelectorAll("header [aria-label], .sos, .tabs, #pic, .ride img")].map(e => e.getAttribute("aria-label") || e.alt)).join("\n"), /^#(bus|stop)/.test(hash)))
    .replace(/OC Bus/g, "");
  const left = lang === "en" ? null : mine.match(ENGLISH);
  check(`${hash} in ${lang}, small phone, larger text`, !/undefined|null|NaN|=>|Invalid/.test(all) && !left && wide <= 0, `${wide}px too wide; ${left ? left[0] : ""}`);
}, { lang, big: true, width: 320, at: "2026-12-24T21:00" }));

// ---- The hint inside each search box fits, with and without larger text.
for (const lang of LANGS) for (const big of [false, true]) for (const hash of ["#home", "#bus"]) job(() => open(hash, async p => {
  const [need, room] = await p.locator("input[type=search]").evaluate(i => {
    const s = getComputedStyle(i), pen = document.createElement("canvas").getContext("2d"); pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const button = getComputedStyle(i, "::-webkit-search-cancel-button").display === "none" ? 0 : parseFloat(s.fontSize);
    return [pen.measureText(i.placeholder).width, i.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - button].map(Math.round);
  });
  check(`the search hint fits on ${hash} in ${lang}${big ? ", larger text" : ""}`, need <= room, `needs ${need}px, has ${room}px`);
}, { lang, big, width: 360 }));

// ---- Browsers keep files for a while, so each file the page loads carries a version number to raise when it changes.
job(() => open("#bus", async p => same("every file has a version number", await p.evaluate(() => [...document.scripts].map(s => s.src).concat(Object.values(CITY_PACKS["buena-park"].photos).map(f => f.file)).filter(u => u && !/\?v=\d+$/.test(u))), [])));

// Six screens at a time, to keep this under a minute.
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close(); server.close();
console.log(failed ? `\n${failed} failed, ${passed} passed` : `\nAll ${passed} passed`);
process.exit(failed ? 1 : 0);
