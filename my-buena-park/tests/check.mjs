// Opens the app the way a phone would and checks that it tells the truth.
// Run from any folder: node my-buena-park/tests/check.mjs  (needs Playwright and Chromium)
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { stamped } from "../scripts/stamp.mjs";
let playwright;
try { playwright = createRequire(import.meta.url)("playwright"); }
catch { playwright = createRequire(process.cwd() + "/")("playwright"); }

const app = new URL("../", import.meta.url), read = file => readFile(new URL(file, app), "utf8");
const servers = [];
// Like GitHub Pages, it ignores the ?v= after a file's name and lets a browser keep the page for 10 minutes. (GitHub allows
// that for every file; here the others are asked for each time, as they are after those 10 minutes.) `net` can change files,
// slow one down (in milliseconds), break one, or take the whole website away.
async function website(net = {}) {
  const server = createServer(async (q, r) => {
    const path = q.url.split("?")[0].slice(1) || "index.html";
    const kind = { js: "text/javascript", webp: "image/webp", png: "image/png", webmanifest: "application/manifest+json" }[path.split(".").pop()] || "text/html";
    if (net.slow?.[path]) await new Promise(done => setTimeout(done, net.slow[path]));
    if (net.down || net.broken === path) return q.socket.destroy();
    try { const body = net.files?.[path] ?? await readFile(new URL(path, app)); r.writeHead(200, { "content-type": kind, "cache-control": path === "index.html" ? "max-age=600" : "no-store" }).end(body); }
    catch { r.writeHead(404).end(); }
  });
  servers.push(server);
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  return `http://localhost:${server.address().port}/`;
}
const site = await website();
const browser = await playwright.chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"] }); // no internet: the app must work without the outside font
let passed = 0, failed = 0;
const check = (name, ok, detail = "") => { ok ? passed++ : failed++; if (!ok || process.argv.includes("--all")) console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  " + detail}`); };
const same = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);

const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const COMPUTER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
// Stands in for the National Weather Service, in the form of its real answers from December 22, 2026. `sky` holds the warnings it
// has (`here` is false for the ones it doesn't list for the middle of the city), what it was asked, and how it fails, if it does.
const FEED = "https://api.weather.gov/alerts/active?";
async function weatherService(r, sky, page) {
  const url = r.request().url(), all = sky.list || [], how = sky.fails, now = await page.evaluate(() => Date.now());
  (sky.asked ||= []).push(url.replace(FEED, ""));
  if (how === "silent") return;
  if (how === "gone") return r.abort();
  const answer = { type: "FeatureCollection", features: url.includes("point=") ? all.filter(f => f.here) : all, updated: new Date(now - (how === "frozen" ? 2 : 0) * 36e5).toISOString() };
  await r.fulfill({ status: how === "error" ? 500 : 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/geo+json", body: how === "nonsense" ? "<html>" : JSON.stringify(how === "empty" ? {} : answer) });
}
// Opens a screen on a phone-sized window, at a chosen Buena Park time, language, place, and kind of phone.
async function open(hash, use, { at = "2026-12-22T12:00", lang = "en", big = false, spot, zone = "America/Los_Angeles", width = 390, height = 844, dark = false, agent = ANDROID, setup, noData, from = site, helper = false, sky = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? "dark" : "light", timezoneId: zone, userAgent: agent, geolocation: spot, permissions: spot ? ["geolocation"] : [], serviceWorkers: helper ? "allow" : "block" });
  if (noData) await ctx.route("**/*-bus.js?*", r => r.abort());
  const page = await ctx.newPage();
  if (!helper) {
    await ctx.route(FEED + "**", r => weatherService(r, sky, page).catch(() => {})); // the page may be gone by then
    await ctx.addInitScript(() => { // keeps every answer the page is waiting for, so a check can wait for it too
      const ask = window.fetch, read = Response.prototype.json, keep = p => (window.asking.push(p.catch(() => {})), p);
      window.asking = []; window.fetch = (...a) => keep(ask(...a)); Response.prototype.json = function () { return keep(read.call(this)); };
    });
  }
  page.setDefaultTimeout(5000);
  page.sky = sky;
  page.on("pageerror", e => check(`no script errors on ${hash}`, false, e.message));
  await page.clock.setFixedTime(new Date(at + (at < "2027-03-14" || at > "2027-11-07" ? "-08:00" : "-07:00")));
  await page.addInitScript(([l, b]) => { if (location.protocol === "about:") return; localStorage.setItem("mbp-lang", l); localStorage.setItem("mbp-big", b ? "1" : "0"); }, [lang, big]);
  if (setup) await page.addInitScript(setup);
  await page.goto(from + hash);
  if (/^#(bus|stop)/.test(hash) && !noData) await page.waitForSelector("#view .from");
  try { return await use(page, ctx); } catch (e) { check(`${hash} ran to the end`, false, e.message.split("\n")[0]); } finally { await ctx.close(); }
}
const text = (page, where = "#view") => page.locator(where).innerText();
const title = page => page.locator("#title").textContent();
const jobs = [];
const job = f => jobs.push(f), slowJob = f => jobs.unshift(f); // the ones that wait on purpose start first
const LANGS = ["en", "es", "ko"];
const SCREENS = ["home", "numbers", "report", "groups", "events", "transit", "library", "services", "about", "add", "bus", "bus/Beach", "bus/Beach%20%26%20La%20Palma", "stop/0784"];

// ---- The top of every screen: its name, "Unofficial," the way back, and 911 on the first screenful, alone in its red bar.
for (const lang of LANGS) for (const big of [false, true]) job(() => open("#home", async p => {
  const go = r => p.evaluate(r => new Promise(done => { if (location.hash === "#" + r) return done(); addEventListener("hashchange", () => done(), { once: true }); location.hash = "#" + r; }), r);
  const wrong = [], unofficial = { en: "Unofficial", es: "No oficial", ko: "비공식" }[lang], notCity = { en: "Not affiliated with the City of Buena Park", es: "No tiene ninguna relación oficial con la Ciudad de Buena Park", ko: "부에나파크시와 관련이 없습니다" }[lang];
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
// The rest of About is in English, so what matters most is there in the reader's own language: no warnings are sent, and no native reader has checked the words.
for (const [lang, says] of Object.entries({ en: ["The app can't send them to your phone", "need review by a native speaker"], es: ["La app no puede enviarlas a su teléfono", "no la ha revisado una persona cuya lengua materna sea el español"], ko: ["휴대폰으로 알림이 가지 않으니", "모국어인 사람의 검토를 받지 않았습니다"] })) job(() => open("#about", async p => { const all = await text(p); same(`About says what not to count on, in ${lang}`, says.filter(x => !all.includes(x)), []); }, { lang }));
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

for (const [lang, day, want] of [["en", "2026-12-22", "Because of Christmas Day, Friday pickups move one day later, to Saturday, December 26."], ["en", "2026-12-28", "Because of New Year's Day, Friday pickups move one day later, to Saturday, January 2."], ["es", "2026-12-22", "Por Navidad, la recolección del viernes se pasa al sábado 26 de diciembre."], ["ko", "2026-12-22", "크리스마스 휴일이라 금요일 수거가 하루 늦은 12월 26일 토요일로 미뤄집니다."]]) job(() => open("#home", async p => same(`a Friday trash holiday in ${lang} on ${day}`, await p.locator(".today .card .say").first().textContent(), want), { at: day + "T12:00", lang }));

// ---- The station: the overnight parking rule in each language, and the buses OCTA's schedule sends there.
for (const [lang, want] of [["en", /1 a\.m\. to 4 a\.m\./], ["es", /1 a\.m\. a 4 a\.m\./], ["ko", /새벽 1시.*4시/]]) job(() => open("#transit", async p => {
  const t = await text(p);
  check(`parking rule in ${lang}`, want.test(t));
  check(`station buses in ${lang}`, t.includes("29, 29A, 123, 129") && !/\b25\b/.test(t), t);
}, { lang }));
job(() => open("#bus/Buena%20Park%20Metrolink%20Station", async p => {
  const [listed, inFile] = await p.evaluate(() => { const c = CITY_PACKS["buena-park"], s = c.transit.station;
    return [s.buses, [...new Set(CITY_BUS[c.id].stops.filter(x => x[1][0].startsWith(s.busStop)).flatMap(x => x[4].map(b => b[0])))]]; });
  same("station buses match the schedule file", [...listed].sort(), inFile.sort());
  same("the bus numbers that search knows are the ones in the schedule file", await p.evaluate(() => { const c = CITY_PACKS["buena-park"], inFile = new Set(CITY_BUS[c.id].stops.flatMap(x => x[4].map(b => b[0]))); return [c.transit.bus.routes.filter(r => !inFile.has(r)), [...inFile].filter(r => !c.transit.bus.routes.includes(r))]; }), [[], []]);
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

// ---- Old news takes itself down: `until` is the last day each news item shows, and lists skip what's past.
for (const [day, events, news] of [["2026-12-22", 5, 3], ["2026-12-31", 5, 3], ["2027-01-01", 5, 2], ["2027-01-06", 5, 1], ["2027-02-16", 1, 0], ["2027-02-17", 0, 0]]) job(() => open("#events", async p => {
  same(`library events and city news on ${day}`, await p.evaluate(() => { const lists = [...document.querySelectorAll("#view h2")].map(h => h.nextElementSibling.matches("ul") ? h.nextElementSibling.children.length : 0); return [lists[0], lists[2]]; }), [events, news]);
  same(`the library calendar, city calendar, and city news stay one tap away on ${day}`, await p.evaluate(() => ["buenaparklibrary.org/calendar", "buenapark.com/calendar.php", "buenapark.com/newslist.php"].map(u => !!document.querySelector(`#view a.go[href$="${u}"]`))), [true, true, true]);
}, { at: day + "T12:00" }));
for (const [day, first, count] of [["2026-12-26", "Thu, Dec 24 – Sat, Dec 26 Closed", 5], ["2026-12-27", "Mon, Dec 28 – Wed, Dec 30 Closes at 5 p.m.", 5], ["2027-12-31", "Fri, Dec 31 – Mon, Jan 3 Closed", 1], ["2028-01-04", undefined, 0]]) job(() => open("#library", async p => {
  const rows = await p.evaluate(() => [...document.querySelectorAll("#view .rows")][1].matches(".links") ? [] : [...[...document.querySelectorAll("#view .rows")][1].children].map(li => li.innerText.replace(/\s+/g, " ").trim()));
  same(`library closures on ${day}`, [rows[0], rows.length], [first, count]);
}, { at: day + "T12:00" }));
for (const [lang, want] of [["es", ["Lunes a jueves", "10:00 a.m. a 8:00 p.m.", "Cerrada"]], ["ko", ["월요일~목요일", "오전 10시~오후 8시", "휴관"]]]) job(() => open("#library", async p => { const t = await text(p); check(`library hours and closures in ${lang}`, want.every(w => t.includes(w)) && !/Monday|Closed|Closes/.test(t), t); }, { lang }));

// ---- Weather warnings, live from the National Weather Service.
const TRASH = "Because of Christmas Day, Friday pickups move one day later, to Saturday, December 26.", CALM = "No weather alerts for Buena Park right now.", MISSED = "Couldn't check for weather alerts.", ASKING = "Checking for weather alerts…";
const day = (n, time) => `2026-12-${n}T${time}:00-08:00`;
// One warning, as the feed sends it. Unless it says otherwise, it's on from 10 a.m. to 6 p.m. and covers the whole city.
const warn = (event, { id = event, here = true, shape, from = day(22, "10:00"), to = day(22, "18:00"), runsOut = day(22, "13:00"), code = true, head = "HEADLINE UNTIL NOON", words = "* WHAT...Words from the\nWeather Service.\n\n* WHERE...Places.", todo = "Stay\ninside.", ...more } = {}) =>
  ({ here, id, type: "Feature", geometry: shape ? { type: "Polygon", coordinates: [shape] } : null, properties: { event, status: "Actual", messageType: "Alert", urgency: "Expected", sent: day(22, "09:30"), onset: from, effective: from, ends: to, expires: runsOut, description: words, instruction: todo, parameters: { NWSheadline: [head], ...code && { VTEC: ["/O.NEW.KSGX.WI.Y.0001.261222T1800Z-261223T0200Z/"] } }, ...more } });
const block = (west, south, east, north) => [[west, south], [east, south], [east, north], [west, north], [west, south]];
const told = p => p.evaluate(() => ["wxtop", "today"].map(id => [...document.querySelectorAll(`#${id} .card .say`)].map(e => e.textContent))); // what's under the 911 bar, and what's in "This week"
const settled = async p => { await p.waitForFunction(() => document.querySelector("#wxtop .card, #today .asof, #today .go")); return told(p); };
// Sets the clock, brings the app back into view, and waits for the feed's answer (unless there won't be one).
const later = async (p, time) => {
  await p.clock.setFixedTime(new Date(time.length > 5 ? time : day(22, time)));
  await p.evaluate(async wait => {
    document.dispatchEvent(new Event("visibilitychange"));
    for (let n = -1; wait && n !== asking.length;) { n = asking.length; await Promise.all(asking); await new Promise(done => setTimeout(done)); }
  }, p.sky.fails !== "silent");
  return told(p);
};
const cardOf = (p, name) => p.locator(".card", { has: p.locator(".say", { hasText: name }) });

{
  const sky = {};
  job(() => open("#home", async p => {
    same("a calm day", await settled(p), [[], [TRASH, CALM]]);
    check("and when that was checked", (await text(p, "#today")).replace(/\s/g, " ").includes("From: forecast.weather.gov, checked 12:00 noon"), await text(p, "#today"));
    same("it asks only about the city", sky.asked, ["point=33.8675,-117.9981", "zone=CAC059"]);
    await later(p, "12:04"); same("it doesn't ask again right away", sky.asked.length, 2);
    await later(p, "12:05"); same("it asks again after five minutes", sky.asked.length, 4);
    check("and the time moves", (await text(p, "#today")).replace(/\s/g, " ").includes("checked 12:05 p.m."));
    await p.evaluate(() => { location.hash = "#numbers"; }); await p.waitForSelector(".rows"); await later(p, "12:20");
    same("it doesn't ask from another screen", sky.asked.length, 4);
    await p.evaluate(() => { location.hash = "#home"; }); await p.waitForSelector(".tiles"); await settled(p);
    same("it asks when Home opens again", sky.asked.length, 6);
    await p.evaluate(() => { Object.defineProperty(document, "hidden", { get: () => true, configurable: true }); }); await later(p, "12:40");
    same("it doesn't ask while the phone is asleep", sky.asked.length, 6);
    await p.evaluate(() => { delete document.hidden; }); await later(p, "12:41");
    same("it asks when the phone wakes up", sky.asked.length, 8);
    await later(p, "09:00"); same("it asks even if the phone's clock was set back", sky.asked.length, 10);
    sky.fails = "silent"; same("an old answer isn't called \"right now\"", await later(p, "09:11"), [[], [TRASH, ASKING]]);
  }, { sky }));
}
{
  const sky = { list: [] };
  job(() => open("#home", async p => {
    await settled(p);
    const place = () => p.evaluate(() => { const y = q => { const b = document.querySelector(q).getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; }; return { call: y("#sosCall"), bar: y(".sos"), top: y("#wxtop"), tiles: y(".tiles"), says: document.getElementById("wxsay").textContent }; });
    const before = await place();
    sky.list = [warn("Special Weather Statement"), warn("Wind Advisory"), warn("Flood Watch"), warn("Air Quality Alert"), warn("Flash Flood Warning")];
    same("a warning goes under the 911 bar, and the rest go first in \"This week,\" most serious first", await later(p, "12:06"), [["Flash Flood Warning"], ["Flood Watch", "Wind Advisory", "Special Weather Statement", "Air Quality Alert", TRASH]]);
    const after = await place();
    same("911 stays exactly where it was", after.call, before.call);
    check("the warning is right under the 911 bar, and above the buttons", after.top[0] - after.bar[1] < 20 && after.top[0] > after.bar[1] && after.top[1] > after.top[0] + 100 && after.tiles[0] >= after.top[1], JSON.stringify(after));
    same("a screen reader hears about it", [before.says, after.says], ["", "Flash Flood Warning. Until 6:00\u00a0p.m. Flood Watch. Until 6:00\u00a0p.m. Wind Advisory. Until 6:00\u00a0p.m. Special Weather Statement. Until 6:00\u00a0p.m. Air Quality Alert. Until 6:00\u00a0p.m."]);
    const parts = c => c.evaluate(e => [...e.querySelectorAll(":scope > p:not(.from), summary")].map(x => x.textContent.trim()));
    same("what a warning says", await parts(cardOf(p, "Flash Flood Warning")), ["Flash Flood Warning", "Until 6:00\u00a0p.m.", "Words from the Weather Service.", "It's happening now, or expected soon. Take action to stay safe.", "What to do, and the full text"]);
    same("what a watch says", (await parts(cardOf(p, "Flood Watch")))[3], "It's possible, but not certain. Be prepared.");
    same("what an advisory says", (await parts(cardOf(p, "Wind Advisory")))[3], "It's less serious than a warning, but it can be dangerous if you aren't careful.");
    same("a statement doesn't guess how serious it is", await parts(cardOf(p, "Special Weather Statement")), ["Special Weather Statement", "Until 6:00\u00a0p.m.", "Words from the Weather Service.", "What to do, and the full text"]);
    // A fold-out that's open, and in use, stays that way when something else changes. Nothing is redrawn when nothing changed.
    await cardOf(p, "Wind Advisory").locator("summary").click();
    same("the fold-out has the official words, what to do first", (await cardOf(p, "Wind Advisory").locator(".full div p").allTextContents()), ["Stay inside.", "* WHAT...Words from the Weather Service.", "* WHERE...Places."]);
    await cardOf(p, "Wind Advisory").evaluate(e => { e.mark = 1; }); await later(p, "12:12");
    same("nothing is redrawn when nothing changed", await cardOf(p, "Wind Advisory").evaluate(e => e.mark), 1);
    sky.list = sky.list.slice(0, 2);
    same("a warning that's over goes away", await later(p, "12:18"), [[], ["Wind Advisory", "Special Weather Statement", TRASH]]);
    same("the open fold-out stays open, and in use", await cardOf(p, "Wind Advisory").evaluate(e => [e.mark, e.querySelector("details").open, document.activeElement === e.querySelector("summary")]), [null, true, true].map(x => x ?? undefined));
    sky.fails = "silent"; same("each one goes away when it ends, even without a new answer", await later(p, "18:00"), [[], [TRASH, ASKING]]);
  }, { sky }));
}
// Two nights of the same warning are two cards with one name. The one that was open stays open, and only that one.
{
  const nights = [23, 24].map(d => warn("Freeze Warning", { id: "night " + d, from: day(d, "00:00"), to: day(d, "09:00") })), sky = { list: nights };
  job(() => open("#home", async p => {
    await settled(p); await p.locator("#wxtop summary").nth(1).click();
    sky.list = [...nights, warn("Wind Advisory")]; await later(p, "12:06");
    same("two alerts with the same name", await p.locator("#wxtop .card").evaluateAll(all => all.map(c => [c.querySelector(".span").textContent.replace(/\u00a0/g, " "), c.querySelector("details").open, c.contains(document.activeElement)])), [["Wed, Dec 23, 12:00 a.m. – 9:00 a.m.", false, false], ["Thu, Dec 24, 12:00 a.m. – 9:00 a.m.", true, true]]);
  }, { sky }));
}
// What the feed still lists, but isn't on, or isn't for this city
job(() => open("#home", async p => same("tests, and what's canceled, replaced, over, only an outlook, or only for the coast, are left out", await settled(p), [[], [TRASH, CALM]]), { sky: { list: [
  warn("Tornado Warning", { id: 1, status: "Test" }), warn("Flood Watch", { id: 2, messageType: "Cancel" }), warn("Flood Watch", { id: 3, urgency: "Past" }), warn("Wind Advisory", { id: 4, to: day(22, "11:59") }), warn("Test Message"), warn("Administrative Message"),
  warn("Hazardous Weather Outlook"), warn("Hydrologic Outlook"), warn("Short Term Forecast"), warn("Coastal Flood Warning", { here: false }) ] } }));
// A storm's shape counts if it touches the city anywhere, even if the middle of the city isn't in it.
for (const [why, shape, want] of [
  ["only the south end", block(-118.05, 33.80, -118.0, 33.825), "part"], ["only the northeast corner", block(-117.985, 33.89, -117.9, 33.95), "part"], ["the north half and the middle", block(-118.1, 33.86, -117.9, 33.95), "part"],
  ["a few streets", block(-118.012, 33.842, -118.0, 33.85), "part"], ["a narrow strip across the city, with no corner of either inside the other", block(-118.1, 33.8605, -117.9, 33.8645), "part"], ["the whole city", block(-118.2, 33.7, -117.8, 34), "all"],
  ["the next city east", block(-117.95, 33.8, -117.8, 33.95), "none"], ["a corner of the map that's near the city, but not in it", block(-118.036, 33.883, -118.012, 33.895), "none"] ])
  job(() => open("#home", async p => {
    const [top] = await settled(p), words = await text(p, "#wxtop");
    same(`a storm over ${why}`, [top.length, !words ? "none" : words.includes("It covers only part of Buena Park.") ? "part" : "all", words.includes("60 mph wind gusts and hail.")], [want === "none" ? 0 : 1, want, want !== "none"]);
  }, { sky: { list: [warn("Severe Thunderstorm Warning", { here: shape[0][0] < -117.9981 && shape[2][0] > -117.9981 && shape[0][1] < 33.8675 && shape[2][1] > 33.8675, shape, words: "HAZARD...60 mph wind\ngusts and hail.\n\nSOURCE...Radar indicated." })] } }));
job(() => open("#home", async p => same("a storm drawn as two shapes", await settled(p), [["Tornado Warning"], [TRASH]]),
  { sky: { list: [{ ...warn("Tornado Warning", { here: false }), geometry: { type: "MultiPolygon", coordinates: [[block(-117.5, 33.5, -117.4, 33.6)], [block(-118.05, 33.80, -118.0, 33.825)]] } }] } }));
// When it starts and ends, in the city's time wherever the phone is. With no end and no code, it says when it was issued, as the
// Weather Service does: `expires` is only when the message itself runs out, often not the time its words give.
const WHEN = [ // each alert, and what its card says in English, Spanish, and Korean
  [{}, "Until 6:00 p.m.", "Vigente hasta: 6:00 p.m.", "오후 6:00까지"],
  [{ to: day(25, "15:00") }, "Until Fri, Dec 25, 3:00 p.m.", "Vigente hasta: vie, 25 de dic, 3:00 p.m.", "12월 25일 (금) 오후 3:00까지"],
  [{ from: day(22, "16:00"), to: day(22, "22:00") }, "4:00 p.m. – 10:00 p.m.", "4:00 p.m. – 10:00 p.m.", "오후 4:00~오후 10:00"],
  [{ from: day(24, "04:00"), to: day(24, "15:00") }, "Thu, Dec 24, 4:00 a.m. – 3:00 p.m.", "jue, 24 de dic, 4:00 a.m. – 3:00 p.m.", "12월 24일 (목) 오전 4:00~오후 3:00"],
  [{ from: day(24, "04:00"), to: day(25, "15:00") }, "Thu, Dec 24, 4:00 a.m. – Fri, Dec 25, 3:00 p.m.", "jue, 24 de dic, 4:00 a.m. – vie, 25 de dic, 3:00 p.m.", "12월 24일 (목) 오전 4:00~12월 25일 (금) 오후 3:00"],
  [{ to: null }, "until further notice", "sin hora de fin anunciada", "별도 안내가 있을 때까지"],
  [{ from: day(24, "04:00"), to: null }, "Thu, Dec 24, 4:00 a.m. – until further notice", "jue, 24 de dic, 4:00 a.m. – sin hora de fin anunciada", "12월 24일 (목) 오전 4:00~별도 안내가 있을 때까지"],
  [{ to: null, code: false }, "Issued 9:30 a.m.", "Se emitió: 9:30 a.m.", "오전 9:30 발표"],
  [{ to: null, code: false, sent: day(21, "09:30") }, "Issued Mon, Dec 21, 9:30 a.m.", "Se emitió: lun, 21 de dic, 9:30 a.m.", "12월 21일 (월) 오전 9:30 발표"],
  // noon and midnight, which are easy to mix up
  [{ from: day(24, "00:00"), to: day(24, "12:00") }, "Thu, Dec 24, 12:00 a.m. – 12:00 noon", "jue, 24 de dic, 12:00 a.m. – 12:00 del mediodía", "12월 24일 (목) 오전 0:00~낮 12:00"],
  [{ to: day(23, "00:00") }, "Until 11:59 p.m.", "Vigente hasta: 11:59 p.m.", "오후 11:59까지"],
  [{ from: day(24, "09:00"), to: day(25, "00:00") }, "Thu, Dec 24, 9:00 a.m. – 11:59 p.m.", "jue, 24 de dic, 9:00 a.m. – 11:59 p.m.", "12월 24일 (목) 오전 9:00~오후 11:59"],
];
for (const [zone, lang] of [["America/Los_Angeles", "en"], ["Asia/Seoul", "en"], ["America/Los_Angeles", "es"], ["America/Los_Angeles", "ko"]])
  job(() => open("#home", async p => {
    await settled(p);
    const got = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".span")].map(e => [e.closest(".card").querySelector(".full div").textContent.trim(), e.textContent.replace(/\u00a0/g, " ")])));
    same(`when each one starts and ends, in ${lang}, phone set to ${zone}`, WHEN.map((w, i) => got[i]), WHEN.map(w => w[1 + LANGS.indexOf(lang)]));
  }, { zone, lang, sky: { list: WHEN.map(([alert], i) => warn("Wind Advisory", { ...alert, id: i, words: "", todo: String(i) })) } }));
// If it can't tell, it says so. It never says there are no warnings, and it keeps the ones it knows until they end.
for (const fails of ["gone", "error", "nonsense", "empty", "frozen", "silent", "a date that isn't one", "a shape it can't read"]) {
  const list = { "a date that isn't one": [warn("Flood Watch", { to: "soon" })], "a shape it can't read": [{ ...warn("Flood Watch", { here: false }), geometry: { type: "GeometryCollection", geometries: [] } }] }[fails], sky = { fails, list };
  job(() => open("#home", async p => {
    same(`the weather feed fails: ${fails}`, [await settled(p), await p.locator("#today .go").getAttribute("href")], [[[], [TRASH, MISSED]], "https://forecast.weather.gov/MapClick.php?lat=33.8675&lon=-117.9981"]);
    const asked = sky.asked.length; sky.fails = ""; sky.list = [];
    await later(p, "12:00"); same(`it waits a minute after ${fails}`, sky.asked.length, asked);
    same(`and tries again after ${fails}`, await later(p, "12:01"), [[], [TRASH, CALM]]);
  }, { sky, setup: fails === "silent" && (() => { const real = AbortSignal.timeout.bind(AbortSignal); AbortSignal.timeout = ms => real(ms / 10); }) })); // 2 seconds instead of 20
}
{
  const sky = { list: [warn("Flash Flood Warning")] };
  job(() => open("#home", async p => {
    await settled(p); sky.fails = "gone";
    same("a warning stays when the feed stops answering, next to the news that it did", await later(p, "12:30"), [["Flash Flood Warning"], [TRASH, MISSED]]);
    check("with the time it was last checked", (await text(p, "#wxtop")).replace(/\s/g, " ").includes("checked 12:00 noon"));
    same("and goes when it ends", await later(p, "18:00"), [[], [TRASH, MISSED]]);
  }, { sky }));
}
// What it says when the Weather Service gave no end, or nothing to do. When the message runs out, it goes away.
job(() => open("#home", async p => {
  await settled(p);
  const parts = await p.evaluate(() => [...document.querySelectorAll("#today .card:has(.span)")].map(c => [...c.querySelectorAll(":scope > p:not(.from), summary, .full p")].map(x => x.textContent.trim())).slice(1));
  same("no end is made up, and the official headline shows instead", parts, [["Special Weather Statement", "Issued 9:30\u00a0a.m.", "GUSTY WINDS UNTIL NOON", "What to do, and the full text", "Stay inside.", "HAZARD...Gusts of 45 mph."], ["Air Quality Alert", "Issued 9:30\u00a0a.m.", "The full text", "Smoke in the air."]]);
  same("a fold-out with nothing in it is left out", await cardOf(p, "Cold Weather Advisory").evaluate(c => [...c.querySelectorAll(":scope > *")].map(x => x.className || x.textContent)), ["National Weather Service", "say", "span", "It's less serious than a warning, but it can be dangerous if you aren't careful.", "from"]);
  same("fire weather, which has no WHAT line, says its impacts", await cardOf(p, "Red Flag Warning").locator(":scope > p:not(.from)").nth(2).textContent(), "Any fires that develop will spread rapidly.");
  same("and each one goes away when its message runs out", await later(p, "13:00"), [[], [TRASH, CALM]]);
}, { sky: { list: [warn("Special Weather Statement", { to: null, code: false, head: "GUSTY WINDS UNTIL NOON", words: "HAZARD...Gusts of 45 mph." }), warn("Air Quality Alert", { to: null, code: false, words: "Smoke in the air.", todo: null, parameters: {} }), warn("Cold Weather Advisory", { to: day(22, "12:45"), words: null, todo: null }), warn("Red Flag Warning", { to: day(22, "12:45"), words: "* WINDS...Northeast 25 mph.\n\n* IMPACTS...Any fires that develop will\nspread rapidly." })] } }));
// A kind the app doesn't know goes on top, with its official name and words. Nothing in the feed can act as code.
for (const lang of LANGS) job(() => open("#home", async p => {
  const [top] = await settled(p);
  same(`a kind it doesn't know, in ${lang}`, [top, await p.locator("#wxtop details").evaluate(d => d.open), await p.locator("#wxtop .say [lang=en]").count()], [["911 Telephone Outage"], true, 1]);
}, { lang, sky: { list: [warn("911 Telephone Outage")] } }));
job(() => open("#home", async p => {
  const [top] = await settled(p); await p.waitForTimeout(200);
  same("words in the feed stay words", [top, await p.locator("#wxtop :is(img, script)").count(), await p.evaluate(() => window.hurt)], [['<img src=x onerror="hurt=1"> Warning'], 0, null].map(x => x ?? undefined));
}, { sky: { list: [warn('<img src=x onerror="hurt=1"> Warning', { words: '* WHAT...<img src=x onerror="hurt=1">\n\n<script>hurt=1</script>', todo: '<img src=x onerror="hurt=1">' })] } }));
// In Spanish and Korean, everything is in that language, and what stays in English is marked as English for a screen reader.
for (const [lang, name, level, from] of [["es", "Aviso de Inundaciones Repentinas (Flash Flood Warning)", "Está ocurriendo o se espera pronto. Tome medidas para protegerse.", "Fuente: forecast.weather.gov, consultado: 12:00 del mediodía"], ["ko", "돌발 홍수 (Flash Flood Warning)", "현재 발생하고 있거나 곧 발생할 것으로 예상됩니다. 지금 바로 안전 조치를 취하세요.", "출처: forecast.weather.gov, 낮 12:00 확인"]]) job(() => open("#home", async p => {
  const [top] = await settled(p);
  const mine = await p.evaluate(() => [...document.querySelectorAll("#wxtop .card, #today .card")].map(c => { const d = c.cloneNode(true); d.querySelectorAll("[lang=en], .from a").forEach(e => e.remove()); return d.textContent; }).join("\n"));
  same(`a warning in ${lang}`, [top, mine.includes(level), (await p.locator("#wxtop .from").textContent()).replace(/\u00a0/g, " ")], [[name], true, from]);
  same(`no English left in it, in ${lang}`, mine.replace(lang === "ko" ? /NWS|\(Warning\)/g : /\(Warning\)/g, "").match(lang === "ko" ? /[A-Za-z]{2,}/g : /\b(the|and|Until|Warning|Watch|Advisory|Weather|checked|It)\b/g), null);
}, { lang, sky: { list: [warn("Flash Flood Warning", { here: false, shape: block(-118.05, 33.80, -118.0, 33.825) }), warn("Flood Watch"), warn("Wind Advisory")] } }));
for (const lang of LANGS) job(() => open("#home", async p => {
  await settled(p); await p.evaluate(() => document.querySelectorAll(".full").forEach(d => { d.open = true; }));
  const all = await text(p, "body"), wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check(`warnings on a small phone with larger text, in ${lang}`, wide <= 0 && !/undefined|null|NaN|Infinity|Invalid/.test(all), `${wide}px too wide`);
}, { lang, big: true, width: 320, sky: { list: ["Severe Thunderstorm Warning", "Flood Watch", "Special Weather Statement"].map(n => warn(n)) } }));
// The Spanish names, word for word from the Weather Service's own pages, opened on December 22, 2026. All but one: no page has "Severe
// Thunderstorm Watch" by itself, so it joins "Vigilancia de" and the official name of the storm.
job(async () => {
  const NAMES = new Function("return " + /const NAMES=(\{[^]*?\});/.exec(await read("index.html"))[1])();
  const official = {
    // https://www.weather.gov/mfl/EngSpaDict
    "Tornado Warning": "Aviso de Tornado", "Severe Thunderstorm Warning": "Aviso de Tormentas Eléctricas Severas", "Flash Flood Warning": "Aviso de Inundaciones Repentinas", "Flash Flood Watch": "Vigilancia de Inundaciones Repentinas", "Flood Warning": "Aviso de Inundaciones", "Flood Watch": "Vigilancia de Inundaciones", "Flood Advisory": "Advertencia de Inundaciones", "High Wind Warning": "Aviso de Vientos Fuertes", "Wind Advisory": "Advertencia de Viento", "Heat Advisory": "Advertencia de Calor", "Frost Advisory": "Advertencia de Escarcha", "Cold Weather Advisory": "Advertencia de Tiempo Frío", "Red Flag Warning": "Aviso de Bandera Roja", "Dense Fog Advisory": "Advertencia de Niebla Densa", "Dust Storm Warning": "Aviso de Tormenta de Polvo", "Air Quality Alert": "Aviso de Calidad del Aire",
    // https://www.weather.gov/media/hazardsimplification/HazSimp%201-Pager%20NPW%20Spanish.pdf
    "Freeze Warning": "Aviso de Helada", "Freeze Watch": "Vigilancia de Helada", "High Wind Watch": "Vigilancia de Vientos Fuertes", "Extreme Cold Warning": "Aviso de Frío Extremo", "Extreme Cold Watch": "Vigilancia de Frío Extremo", "Blowing Dust Advisory": "Advertencia de Levantamiento de Polvo",
    // https://www.weather.gov/wrn/tornado-espanol-sm, heat-espanol-sm, and hurricane-espanol-sm
    "Tornado Watch": "Vigilancia de Tornado", "Extreme Heat Warning": "Aviso de Calor Extremo", "Extreme Heat Watch": "Vigilancia de Calor Extremo", "Tropical Storm Warning": "Aviso de Tormenta Tropical", "Tropical Storm Watch": "Vigilancia de Tormenta Tropical",
    // https://www.weather.gov/translate/ and https://www.weather.gov/mob/translation
    "Fire Weather Watch": "Vigilancia de Riesgos por Incendios", "Special Weather Statement": "Comunicado Especial sobre las Condiciones del Tiempo",
    "Severe Thunderstorm Watch": "Vigilancia de Tormentas Eléctricas Severas",
  };
  // A name can go on after a comma, to say what it's about: "Aviso de Bandera Roja, por peligro de incendios."
  same("the official Spanish names", [...new Set([...Object.keys(NAMES), ...Object.keys(official)])].filter(k => NAMES[k]?.[0].split(",")[0] !== official[k]), []);
  same("every name has a Korean one", Object.entries(NAMES).filter(([, [, ko]]) => !/^[가-힣 ]+$/.test(ko)).map(([k]) => k), []);
});

// ---- The city pack makes sense, and nothing in it runs out quietly.
job(() => open("#home", async p => {
  const C = await p.evaluate(() => CITY_PACKS["buena-park"]);
  const real = s => /^\d{4}-\d\d-\d\d$/.test(s) && new Date(s).toISOString().startsWith(s);
  const inOrder = list => list.every((x, i) => !i || list[i - 1] <= x);
  const days = C.events.library.map(([page]) => page.slice(0, 10)), spans = C.library.changes.flatMap(c => [c.from, c.to]);
  const closed = C.cityHall.closed.flatMap(c => [c.from, c.opens]);
  same("every date is real and in order", [[...days, ...spans, C.checked, C.cityHall.checked, ...C.news.flatMap(n => [n.date, n.until]), ...closed].filter(d => !real(d)), inOrder(days), inOrder(spans), inOrder(closed)], [[], true, true, true]);
  same("every phone number to report a problem says where it came from", C.report.filter(r => r.phone && !r.emergency && !r.url && !r.source).map(r => r.key), []);
  same("the city's name in each language", Object.keys(C.name), LANGS);
  const w = C.weather, [lat, lon] = w.spot.split(","), odd = ([x, y]) => w.edge.filter(([x2, y2], i) => { const [x1, y1] = w.edge.at(i - 1); return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1; }).length % 2 === 1;
  same("the weather is for a spot inside the city, and the public page is for the same spot", [odd([+lon, +lat]), w.page.endsWith(`?lat=${lat}&lon=${lon}`), /^CAC\d{3}$/.test(w.county), w.edge.length > 20], [true, true, true, true]);
  const links = JSON.stringify(C).match(/https?:[^"\\]+/g);
  same("every link is secure", links.filter(u => !u.startsWith("https://")), []);
  for (const [what, end] of [["library events", days.at(-1)], ["library closures", spans.at(-1)], ["city news", C.news.map(n => n.until).sort().at(-1)], ["City Hall's holiday closure", new Date(new Date(closed.at(-1)) - 864e5).toISOString().slice(0, 10)]]) {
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

// ---- Search on Home. `found` types something and gives back what shows, in order: by its English name in the city pack, or by
// where it leads for the app's own screens.
const foundAll = (p, list) => p.evaluate(list => {
  const c = CITY_PACKS["buena-park"], box = document.getElementById("q"), names = {}, pages = { [c.trash.source]: "trash pickup", [c.weather.page]: "weather" };
  for (const x of [...c.services, ...c.report, ...c.groups, ...c.numbers, c.transit.station]) for (const n of [x.name || x.label]) for (const shown of typeof n === "string" ? [n] : Object.values(n)) names[shown] = n.en || n;
  return list.map(typed => {
    box.value = typed; box.dispatchEvent(new Event("input", { bubbles: true }));
    return [...document.querySelectorAll("#sres .entry")].map(e => { const go = e.querySelector("a.go")?.getAttribute("href"); return names[e.querySelector("b").textContent] || pages[go] || go; });
  });
}, list), found = async (p, typed) => (await foundAll(p, [typed]))[0];
const BIG = "Large items to throw away", RUBBISH = "Trash and recycling", WATER = "Water bill", STREETS = "Street, sidewalk, or daytime water problem", LIBRARY = "Buena Park Library", TOXIC = "Household hazardous waste hotline (county)", DANGER = "Someone is in danger, or there is a fire or crime happening now",
  LEAK = "Water leak or main break after hours", OVER = "Suspicious activity or a crime that is over", HELP = "Friendly Center", SHELTER = "Buena Park Navigation Center", PROPERTY = "Property problem, such as junk, overgrowth, or a code violation";
for (const [lang, words] of Object.entries({
  en: { "water bill": WATER, couch: BIG, "How do I get rid of an old mattress?": BIG, "trash day": "trash pickup", pothole: STREETS, passports: "Passport services", inspectors: "Building inspection", libary: LIBRARY, "libr": LIBRARY, recyling: RUBBISH,
    "when is the next bus": "#bus", "christmas tree": RUBBISH, "christmas": "#events", "how much is a passport for a baby": "Passport services", "city hall phone number": "City Hall", "computer": LIBRARY, "throw away computer": TOXIC, "leak": LEAK, "no car": "#bus", "rain": "weather", "town hall": "City Hall", "쓰레기": RUBBISH, "basura": RUBBISH,
    "29": "#bus", "flooding": "weather", "my house is flooding": LEAK, "my tree is dying": STREETS, "it's not an emergency": "Police", "helping the homeless": SHELTER, "help with rent": HELP, "threatened": OVER },
  es: { "pagar el agua": WATER, "sofá viejo": BIG, "sofa": BIG, basura: RUBBISH, "pagar la basura": RUBBISH, bache: STREETS, pasaporte: "Passport services", biblioteka: LIBRARY, autobuses: "#bus", policia: "Police", "¿Dónde está el ayuntamiento?": "City Hall", "water bill": WATER, "수도 요금": WATER, "computadora": LIBRARY, "tirar computadora": TOXIC, "robo": OVER, "con quién me quejo": "Request city services",
    "línea 29": "#bus", "adulto mayor": "Senior transportation", "no tengo casa": SHELTER, "me corrieron de mi casa": SHELTER, "policía no emergencia": "Police", "violación de código": PROPERTY, "partido de fútbol": "Classes and recreation sign-up", "pagando el agua": WATER, "bache en la carretera": STREETS, "estoy atrasado con la renta": HELP, "ayudarme con la comida": HELP, "me robaron la cartera": OVER, "pintaron mi barda": "Graffiti", "se inundó mi casa": LEAK },
  ko: { "수도 요금": WATER, "수도요금납부": WATER, "소파 버리기": BIG, "쓰레기를": RUBBISH, "쓰레기 고지서": RUBBISH, "쓰렉": RUBBISH, "포트홀": STREETS, "여권 신청": "Passport services", "쓰래기": RUBBISH, "버스 시간표": "#bus", "비": "weather", "시청 전화번호": "City Hall", "bus": "#bus", "basura": RUBBISH, "컴퓨터": LIBRARY, "컴퓨터 버리기": TOXIC, "TV를 버려요": BIG, "갈 만한 곳": "#events", "쓰러진 나무": STREETS, "메트리스 버리는 곳": BIG, "부부상당": HELP, "먹고살기 힘들어요": HELP, "비오는날": "weather",
    "29번": "#bus", "월세 도와주세요": HELP, "지갑을 도둑맞았어요": OVER, "나무가 넘어졌어요": STREETS, "집에 물이 넘쳐요": LEAK }
})) job(() => open("#home", async p => { for (const [typed, want] of Object.entries(words)) same(`"${typed}" finds the right thing first in ${lang}`, (await found(p, typed))[0], want); }, { lang }));
// Someone in trouble sees 911 first, in red, and nothing else is red.
for (const [lang, words] of Object.entries({ en: ["fire", "my house is on fire", "heart attack", "gun", "chocking", "he bleeds a lot", "call 911", "he hits me", "my son is missing", "she can't breathe", "power line down", "fire in the recycling bin", "a tree fell on my house", "I can't find my son at the library", "he passed out", "my son ate pills", "someone hit by a car", "call the police"], es: ["incendio", "ataque al corazón", "auxilio", "me están robando", "nesesito alluda", "me quieren asaltar", "accidente de carro", "me pega", "mi hijo está perdido", "no está respirando", "se quemó mi casa", "me quiere matar", "cable caído", "fuego en el bote de basura", "se cayó mi esposo"], ko: ["화재", "불이 났어요", "심장마비", "구급차", "살려주세요", "911에 전화", "119", "아버지가 쓰러지셨어요", "아이가 없어졌어요", "숨쉬기 힘들어요", "도움이 필요해요", "남편이 때려요", "할머니가 넘어졌어요", "전선이 끊어졌어요", "아이가 안 보여요", "우리딸이 없어졌어요"] })) for (const dark of [false, true]) job(() => open("#home", async p => {
  for (const typed of words) {
    const all = await found(p, typed), red = await p.evaluate(() => { const color = e => getComputedStyle(e).backgroundColor, red = color(document.querySelector(".sos")); return [...document.querySelectorAll("#sres *")].filter(e => color(e) === red).map(e => e.getAttribute("href")); });
    same(`"${typed}" puts 911 first in ${lang}${dark ? ", dark" : ""}`, [all[0], red], [DANGER, ["tel:911"]]);
  }
}, { lang, dark }));
// Someone who may be thinking of suicide sees the crisis line first, and it's on top of the phone numbers.
const CRISIS = "988 Suicide and Crisis Lifeline";
for (const [lang, words] of Object.entries({ en: ["suicide", "I want to die", "I want to kill myself", "my friend is suicidal", "depressed", "mental health", "988", "take my own life", "thinking about killing myself", "my daughter is cutting herself", "he doesn't want to live"], es: ["suicidio", "quiero morir", "mi amigo quiere matarse", "depresión", "salud mental", "me quiero quitar la vida", "mi hijo se quiere matar"], ko: ["자살", "죽고 싶어요", "죽고싶다", "우울증", "정신건강", "요즘 힘들어요", "아들이 힘들어해요"] })) job(() => open("#home", async p => {
  if (lang === "en") same("\"I can't go on\" keeps 988 first, whatever else is typed", await found(p, "I can't go on with these bills"), [CRISIS, WATER]);
  for (const typed of words) same(`"${typed}" puts 988 first in ${lang}, and nobody is sent to City Hall`, [(await found(p, typed))[0], await p.locator("#sres .call").evaluateAll(all => all.map(a => a.getAttribute("href")))], [CRISIS, ["tel:988"]]);
  same(`988 comes before other kinds of help in ${lang}`, await found(p, { en: "suicide counseling", es: "consejería depresión", ko: "자살 상담" }[lang]), [CRISIS, HELP]);
  same(`everyday trouble doesn't lead to 988 in ${lang}`, (await found(p, { en: "stressed about my water bill", es: "no puedo pagar el agua", ko: "생활이 힘들어요" }[lang])).includes(CRISIS), false);
  await p.evaluate(() => { location.hash = "#numbers"; }); await p.waitForSelector(".rows a[href='tel:988']");
  same(`988 is the first phone number in ${lang}, and says when to call 911 instead`, await p.locator(".rows li").first().evaluate(li => [li.querySelector(".call").getAttribute("href"), li.querySelector("p").textContent.includes("911"), li.querySelector(".from a").hostname]), ["tel:988", true, "www.usa.gov"]);
}, { lang }));
// A smell of gas leads to the gas company alone, with 911 for someone in danger.
for (const [lang, words] of Object.entries({ en: ["I smell gas", "gas leak", "gas is leaking", "rotten egg smell", "gas pipe broke"], es: ["huele a gas", "fuga de gas", "olor a gas", "huele a huevo podrido", "se rompió el tubo de gas"], ko: ["가스 냄새", "가스가 새요", "개스 냄새", "계란 썩은 냄새"] })) job(() => open("#home", async p => {
  for (const typed of words) same(`"${typed}" leads to the gas company in ${lang}`, [(await found(p, typed))[0], await p.locator("#sres .call").evaluateAll(all => all.map(a => a.getAttribute("href"))), (await p.locator("#sres .entry p").first().textContent()).includes("911")], ["Smell of gas", ["tel:8004272200"], true]);
}, { lang }));
// A break-in may be going on or over, so both numbers show, 911 first. And some words look like an emergency but aren't one.
for (const [lang, [both, neither]] of Object.entries({ en: [["somebody broke into my house", "someone hit my car"], ["rat trap", "I fell behind on rent", "my son lost his library card", "how to fight a parking ticket", "is trash going out on labor day", "got a flu shot", "I want to live near a park"]], es: [["alguien entró a mi casa", "me chocaron el carro"], ["partida de nacimiento", "atrasado", "se metió el agua a mi casa", "se quemó el foco", "copia de un reporte de accidente"]], ko: [["집에 도둑이 들었어요", "누가 내 차를 박았어요"], ["주사 맞았어요", "아이 여권을 잃어버렸어요", "시의회 화상 회의", "교통사고 리포트 사본"]] })) job(() => open("#home", async p => {
  for (const typed of both) same(`"${typed}" shows 911, then the police's everyday number, in ${lang}`, await found(p, typed), [DANGER, OVER]);
  for (const typed of neither) same(`"${typed}" isn't an emergency in ${lang}`, (await found(p, typed)).includes(DANGER), false);
}, { lang }));
// The shelter takes nobody who walks in, so the app gives the number for a referral, and no address.
for (const lang of LANGS) job(() => open("#home", async p => {
  await found(p, { en: "I need a place to sleep", es: "no tengo donde dormir", ko: "잘 곳이 없어요" }[lang]); const card = p.locator("#sres .entry").first();
  same(`the shelter's referral line in ${lang}`, [await card.locator(".call").getAttribute("href"), await card.locator(".call").getAttribute("aria-label").then(says => says.includes("Homeless Outreach Team")), await card.locator("a.go").getAttribute("href"), /Caballero/.test(await card.innerText())], ["tel:7142363877", true, "https://www.buenapark.com/residents/navigation_center.php", false]);
}, { lang }));
// What the app doesn't have: it says so, gives 911 and 988, because no list has every way to say that something is wrong, and then
// offers City Hall and the city's own search. That search finds next to nothing in Spanish or Korean, so only English words go along.
// For the rest, its search box opens empty.
const CITY_SEARCH = "https://www.buenapark.com/search.php?q=", cityLink = p => p.locator("#sres .card a.go").getAttribute("href");
for (const [lang, words] of Object.entries({ en: ["dog license", "marriage license", "voting", "airport ride", "flu shot", "the 91", "xyz"], es: ["licencia de perro", "acta de matrimonio", "votar", "viaje al aeropuerto", "se fue la luz"], ko: ["강아지 등록", "혼인 신고", "투표", "운전면허", "병원비"] })) job(() => open("#home", async p => {
  const none = { en: "Nothing in this app matches that.", es: "No hay resultados en esta app.", ko: "찾으시는 내용이 이 앱에 없습니다." }[lang];
  for (const typed of words) {
    same(`"${typed}" isn't here in ${lang}`, await found(p, typed), []);
    same(`and the app says where to ask about "${typed}"`, await p.evaluate(() => [document.querySelector("#sres .say").textContent, document.getElementById("found").textContent, ...[...document.querySelectorAll("#sres a")].map(a => a.getAttribute("href"))]),
      [none, none, "tel:911", "tel:988", "tel:7145623500", CITY_SEARCH + (lang === "en" ? encodeURIComponent(typed) : "")]);
  }
}, { lang }));
// City Hall's hours are there too, and on the Phone screen. On days it's closed, both say which day it opens again.
const HALL = { en: ["City Hall is open Monday to Thursday, 7:00 a.m. to 6:00 p.m., except on holidays.", "City Hall is closed. It opens again on Monday, January 4."], es: ["El Ayuntamiento abre de lunes a jueves, de 7:00 a.m. a 6:00 p.m., excepto los días festivos.", "El Ayuntamiento está cerrado. Vuelve a abrir el lunes 4 de enero."], ko: ["시청은 공휴일을 제외하고 월요일부터 목요일까지 오전 7시부터 오후 6시까지 문을 엽니다.", "시청은 지금 휴무이며, 1월 4일 월요일에 다시 엽니다."] };
for (const [lang, [hours, closed]] of Object.entries(HALL)) for (const [day, want] of [["2026-12-22", hours], ["2026-12-23", closed], ["2027-01-03", closed], ["2027-01-04", hours]]) job(() => open("#home", async p => {
  const last = async typed => { await found(p, typed); return (await p.locator("#sres .card p").last().textContent()).endsWith(want); };
  same(`City Hall on ${day} in ${lang}`, [await last("xyz"), await last("911"), (await p.fill("#q", { en: "city hall", es: "ayuntamiento", ko: "시청" }[lang]), await p.locator("#sres .entry p").first().textContent())], [true, true, `6650 Beach Blvd., Buena Park, CA 90621. ${want}`]);
  await p.evaluate(() => { location.hash = "#numbers"; }); await p.waitForSelector(".rows a[href='tel:7145623500']");
  const row = p.locator(".rows li").filter({ has: p.locator("a[href='tel:7145623500']") });
  same(`and on the Phone screen on ${day} in ${lang}`, [await row.locator("p").first().textContent(), (await row.locator(".from a").getAttribute("href")).split("/").at(-1)], [want, want === hours ? "contact_city_hall.php" : "access_to_public_records.php"]);
}, { lang, at: day + "T12:00" }));
// A phone in Seoul is a day ahead for most of the day, but the app goes by the city's date.
job(() => open("#home", async p => {
  await found(p, "xyz");
  same("the date is the city's, wherever the phone is", [await p.locator("#above").textContent(), (await p.locator("#sres .card p").last().textContent()).endsWith(HALL.ko[0])], ["12월 22일 화요일", true]);
}, { lang: "ko", zone: "Asia/Seoul", at: "2026-12-22T19:00" }));
job(() => open("#home", async p => { await found(p, "투표"); same("Korean words don't go to the city's search", await cityLink(p), CITY_SEARCH); }));
job(() => open("#home", async p => { await found(p, " dog license "); same("English words do, even when the app is in Korean", await cityLink(p), CITY_SEARCH + "dog%20license"); }, { lang: "ko" }));
job(() => open("#home", async p => {
  const box = () => p.inputValue("#q"), count = () => p.locator("#found").textContent(), said = { en: "Results: 2", es: "Resultados: 2", ko: "검색 결과: 2개" };
  const quiet = []; for (const typed of ["", "  ", "t", "how", "how ", "how do I", "where is the ", "my uncle"]) { await found(p, typed); quiet.push(await p.locator("#sres").innerHTML()); }
  same("nothing shows before a word is typed, or for the start of a question", quiet, Array(8).fill(""));
  same("\"help me\" is 911, and nothing else", await found(p, "help me"), [DANGER]);
  same("a word the app doesn't know changes nothing", await found(p, "is the library open on sunday"), [LIBRARY]);
  const nasty = `<img src=x onerror="document.title='broken'">&"'`;
  await found(p, nasty); const sent = await cityLink(p); await p.locator('[data-lang="es"]').click(); await p.waitForTimeout(100); // the new language draws the box again
  same("typed code stays plain text", [await p.locator("#find img, #sres img").count(), await title(p), await box(), sent], [0, "My Buena Park", nasty, CITY_SEARCH + encodeURIComponent(nasty)]);
  // The words stay after changing the language and after going back from a result. Tapping Home clears them.
  await p.fill("#q", "trash day");
  for (const lang of ["es", "ko", "en"]) { await p.locator(`[data-lang="${lang}"]`).click(); same(`the typed words stay in ${lang}, and the count is read aloud`, [await box(), await count()], ["trash day", said[lang]]); }
  await p.fill("#q", "bus stop"); await p.click('#sres a[href="#bus"]'); await p.waitForSelector("#busq"); await p.click("#back"); await p.waitForSelector("#q");
  same("going back keeps the search on Home", [await box(), await p.locator('#sres a[href="#bus"]').count()], ["bus stop", 1]);
  await p.evaluate(() => { window.samePage = true; }); await p.focus("#q"); await p.keyboard.press("Enter"); await p.waitForTimeout(200);
  same("the keyboard's search key puts the keyboard away, and that's all", await p.evaluate(() => [document.activeElement.id, window.samePage, document.getElementById("q").value]), ["", true, "bus stop"]);
  await p.locator(".tabs a").first().click();
  same("tapping Home clears the search", [await box(), await p.locator("#sres").innerHTML(), await count()], ["", "", ""]);
}));
// Every word in the lists finds what it's listed for. Something with no words of its own has a twin that has them. The words for 911,
// 988, and a smell of gas work inside a sentence too, except a few that say too little there, like "gas" and "help." In a phrase, WHO
// stands for "mom," "he," "somebody," and so on: a different one is tried each time, and all of them with one phrase.
const AROUND = { en: ["% in my house", "my neighbor %", "% what do I do"], es: ["% en mi casa", "mi vecino %", "% qué hago"], ko: ["집에서 %", "이웃이 %", "% 어떡해요"] }, ALONE = ["help", "help+now", "gun", "gas", "cant+go+on", "ayuda", "ayude", "ayúdame", "ayúdeme", "ayúdenme", "가스", "힘들", "도움", "도와줘", "도와줘요", "도와주세요", "화상", "estrés", "스트레스"];
for (const lang of LANGS) job(async () => {
  const own = [...(await read("index.html")).matchAll(/\{label:(?:said|number)\("(\w+)"\)[^\n]*?(?:to:"(#\w+)"[^\n]*?)?find:\{en:"([^"]*)",es:"([^"]*)",ko:"([^"]*)"\}/g)].map(([, key, to, ...words]) => ({ id: { library: LIBRARY, cityHall: "City Hall", trash: "trash pickup", weather: "weather" }[key] || to, words: words[LANGS.indexOf(lang)] }));
  const who = (await read("index.html")).match(/const WHO=\{[^}]*\}/)[0].match(new RegExp(lang + ":`([^`]*)`"))[1].split(/\s+/);
  await open("#home", async p => {
    const pack = await p.evaluate(lang => { const c = CITY_PACKS["buena-park"]; return [...c.services, ...c.report, ...c.groups, ...c.numbers, c.transit.station].filter(x => x.find).map(x => ({ id: (x.name || x.label).en || x.name, words: x.find[lang] })); }, lang), lost = [], twice = [], missed = [], SAFETY = [DANGER, CRISIS, "Smell of gas"]; let turn = 0; const say = w => w.replace("WHO", () => who[turn++ % who.length]).replace(/[+>]/g, " ");
    for (const { id, words } of [...own, ...pack]) {
      const list = words.split(",").map(w => w.trim());
      if (new Set(list).size < list.length || list.some(w => !w)) twice.push(id);
      for (const w of list) if (!(await found(p, say(w) + " ")).includes(id)) lost.push(`${w} > ${id}`);
      if (SAFETY.includes(id)) for (const w of list) if (!ALONE.includes(w)) for (const around of AROUND[lang]) { const typed = around.replace("%", say(w)); if (!SAFETY.includes((await found(p, typed))[0])) missed.push(typed); }
    }
    same(`every word finds its thing in ${lang}`, [own.length, lost, twice], [12, [], []]); same(`every safety word works in a sentence in ${lang}`, missed, []);
    const nobody = []; for (const one of who) if ((await found(p, { en: `${one} fell`, es: `se cayó ${one}`, ko: `${one} 없어졌어요` }[lang]))[0] !== DANGER) nobody.push(one);
    same(`anyone can be the one in trouble in ${lang}`, nobody, []);
  }, { lang });
});
job(() => open("#home", async p => same("nothing is left out of search", await p.evaluate(() => {
  const c = CITY_PACKS["buena-park"], all = [...c.services, ...c.report, ...c.groups, ...c.numbers], known = new Set([c.library.phone, c.trash.source, c.trash.hauler.phone, c.cityHall.phone, c.transit.bus.phone, ...all.filter(x => x.find).flatMap(x => [x.phone, x.url])]);
  return all.filter(x => !x.find && !known.has(x.phone) && !known.has(x.url)).map(x => (x.name || x.label).en || x.name);
}), [])));
// About 1,000 sentences the search has to keep getting right, written by Claude and two AI helpers who tried to fool it. One from
// somebody in trouble leads to 911, the crisis line, or the gas company first. An everyday one shows neither 911 nor the crisis line.
const SENTENCES = JSON.parse(await read("tests/searches.json"));
for (const lang of LANGS) job(() => open("#home", async p => {
  const calls = list => p.evaluate(list => { const box = document.getElementById("q"); return list.map(typed => { box.value = typed; box.dispatchEvent(new Event("input", { bubbles: true })); return [...document.querySelectorAll("#sres .entry .call")].map(a => a.getAttribute("href")); }); }, list);
  const { trouble, everyday, first: right } = SENTENCES[lang], first = await calls(trouble), shown = await calls(everyday);
  same(`every sentence from someone in trouble leads to help in ${lang}`, trouble.filter((_, i) => !["tel:911", "tel:988", "tel:8004272200"].includes(first[i][0])), []);
  same(`no everyday sentence leads to 911 or 988 in ${lang}`, everyday.filter((_, i) => shown[i].some(to => to === "tel:911" || to === "tel:988")), []);
  const asked = Object.entries(right).flatMap(([thing, list]) => list.map(typed => [typed, thing])), got = await foundAll(p, asked.map(([typed]) => typed)); // "" is for things that the app doesn't have
  same(`every realistic search finds the right thing first in ${lang}`, asked.flatMap(([typed, thing], i) => (got[i][0] || "") === thing ? [] : [`${typed} > ${got[i][0]}`]), []);
}, { lang }));
// An older iPhone can't read a page's code at all if it has a "lookbehind" in it, and the app would stay blank.
job(async () => { for (const file of ["index.html", "sw.js", "cities/buena-park.js"]) check(`${file} has no lookbehind`, !/\(\?<[=!]/.test(await read(file))); });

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
for (const lang of LANGS) for (const hash of ["#home", "#numbers", "#report", "#groups", "#events", "#transit", "#library", "#services", "#about", "#add", "#bus", "#bus/Beach", "#bus/Beach%20%26%20La%20Palma", "#bus/Fullerton%20Park%20and%20Ride", "#stop/0784", "#stop/nope"]) job(() => open(hash, async p => {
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

// ---- The icon on a home screen: the facts a phone reads before it adds the app, and the pictures.
job(async () => {
  const facts = JSON.parse(await readFile(new URL("manifest.webmanifest", app), "utf8"));
  same("what a phone reads about the app", [facts.name, facts.short_name, facts.id, facts.start_url, facts.scope, facts.display, /unofficial/.test(facts.description)], ["My Buena Park", "My Buena Park", "/my-buena-park/", "./", "./", "standalone", true]);
  same("a picture for each use", facts.icons.map(i => `${i.sizes} ${i.purpose}`), ["192x192 any", "512x512 any", "512x512 maskable"]);
  // Each picture is the size it says, and solid: a phone can show black where a picture is see-through.
  for (const [file, size] of [["icons/icon-180.png", "180x180"], ...facts.icons.map(i => [i.src.split("?")[0], i.sizes])]) {
    const b = await readFile(new URL(file, app));
    same(`${file} for ${size}`, [`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, b[25] === 2 ? "solid" : "see-through"], [size, "solid"]);
  }
});
job(() => open("#home", async (p, ctx) => {
  const chrome = await ctx.newCDPSession(p), { errors } = await chrome.send("Page.getAppManifest"), { installabilityErrors } = await chrome.send("Page.getInstallabilityErrors");
  same("Chrome finds nothing wrong with adding the app to a phone", [errors, installabilityErrors.map(e => e.errorId).filter(e => e !== "in-incognito")], [[], []]); // a test browser is always private
}));

// The card on Home, and the steps. A test browser never offers to add an app, so this stands in for Chrome's offer.
const offer = p => p.evaluate(() => { const e = new Event("beforeinstallprompt", { cancelable: true }); e.prompt = async () => { window.asked = (window.asked || 0) + 1; }; dispatchEvent(e); return e.defaultPrevented; });
const where = p => p.evaluate(() => location.hash + (window.asked ? `, Chrome's window opened ${window.asked} time${window.asked > 1 ? "s" : ""}` : ""));
const names = p => p.evaluate(() => [...document.querySelectorAll(".steps")].map(e => [...e.querySelectorAll("b")].map(b => b.textContent).join(" > ")));
const seen = (p, id) => p.locator("#" + id).isVisible();
job(() => open("#home", async p => {
  check("Home ends with the card for a phone's home screen", await p.evaluate(() => document.getElementById("view").lastElementChild.id === "keep" && document.querySelector("#keep img").naturalWidth === 192));
  await p.click("#add"); await p.waitForSelector(".steps");
  same("without Chrome's offer, the button opens the steps", [await where(p), await title(p), await seen(p, "addnow")], ["#add", "Add to home screen", false]);
  await offer(p);
  same("the button joins the steps when the offer comes", await seen(p, "addnow"), true);
  await p.click("#addnow");
  same("and it opens Chrome's window", [await where(p), await seen(p, "addnow")], ["#add, Chrome's window opened 1 time", false]);
  await p.evaluate(() => dispatchEvent(new Event("appinstalled"))); await p.waitForSelector(".tiles");
  same("once the app is on the phone, Home shows without the card", [await where(p), await seen(p, "keep")], ["#home, Chrome's window opened 1 time", false]);
}));
job(() => open("#home", async p => {
  check("Chrome's own banner stays away", await offer(p));
  await p.click("#add");
  same("with the offer, one tap opens Chrome's window", await where(p), "#home, Chrome's window opened 1 time");
  await p.click("#add"); await p.waitForSelector(".steps");
  same("after a no, the next tap opens the steps", await where(p), "#add, Chrome's window opened 1 time");
}));
job(() => open("#home", async p => {
  await p.evaluate(() => dispatchEvent(new Event("appinstalled")));
  await p.reload(); await p.waitForSelector(".tiles");
  same("the card stays away the next time", await seen(p, "keep"), false);
  await p.evaluate(() => { location.hash = "#about"; }); await p.waitForSelector(".first");
  same("and About leaves it out", await p.locator('a[href="#add"]').count(), 0);
  await p.evaluate(() => { location.hash = "#home"; }); await p.waitForSelector(".tiles"); await offer(p);
  same("the card is back once the app is off the phone", await seen(p, "keep"), true);
}));
for (const [kind, agent, setup] of [["an iPhone", IPHONE, () => { navigator.standalone = true; }], ["an Android phone", ANDROID, () => { const real = window.matchMedia; window.matchMedia = q => q.includes("standalone") ? { matches: true } : real(q); }]])
  job(() => open("#home", async p => same(`opened from its icon on ${kind}, there's no card`, await seen(p, "keep"), false), { agent, setup }));
job(() => open("#home", async p => {
  same("a computer has no card, and keeps Chrome's own offer", [await p.locator("#keep").count(), await offer(p)], [0, false]);
  await p.evaluate(() => { location.hash = "#about"; }); await p.click('a[href="#add"]'); await p.waitForSelector(".steps");
  same("About opens the steps for both phones on a computer", (await names(p)).map(n => n.split(" > ")[0]), ["Safari", "Chrome"]);
}, { agent: COMPUTER, width: 1280, height: 800 }));
// The buttons, word for word from Apple's and Google's own instructions in each language, opened on December 22, 2026.
for (const [lang, iphone, apple, android, google] of [
  ["en", "Safari > Share > Page Menu > Add to Home Screen > Open as Web App > Add", "https://support.apple.com/guide/iphone/iphea86e5236/ios", "Chrome > More > Install and create shortcut > Install", "hl=en&"],
  ["es", "Safari > Compartir > Menú de página > Agregar a Inicio > Abrir como app web > Agregar", "https://support.apple.com/es-lamr/guide/iphone/iphea86e5236/ios", "Chrome > Más > Instalar y crear acceso directo > Instalar", "hl=es-419&"],
  ["ko", "Safari > 공유 > 페이지 메뉴 > 홈 화면에 추가 > 웹 앱으로 열기 > 추가", "https://support.apple.com/ko-kr/guide/iphone/iphea86e5236/ios", "Chrome > 더보기 > 설치 및 바로가기 만들기 > 설치", "hl=ko&"],
]) for (const [kind, agent, want, page] of [["iPhone", IPHONE, iphone, apple], ["Android", ANDROID, android, google]]) job(() => open("#add", async p => {
  same(`the ${kind} steps in ${lang}`, await names(p), [want]);
  check(`the ${kind} steps in ${lang} link to where they come from`, (await p.locator(".steps + .from a").getAttribute("href")).includes(page));
}, { lang, agent }));

// ---- Without internet (sw.js). Each check has a website of its own, which can change, slow down, or go away.
const until = async (what, f) => { for (let i = 0; i < 100; i++) { if (await f()) return; await new Promise(done => setTimeout(done, 100)); } throw new Error(`waited 10 seconds until ${what}`); };
const boxes = p => p.evaluate(() => caches.keys());
const box = p => p.evaluate(async () => (await (await caches.open("my-buena-park-1")).keys()).map(r => r.url.replace(location.origin + "/", "")).sort());
const own = names => names.filter(name => !name.startsWith("https://fonts."));
const savedPage = p => p.evaluate(async () => { const box = await caches.open("my-buena-park-1"), last = (await box.keys()).map(r => r.url).filter(url => url.includes("?saved=")).sort().pop(); return last ? (await box.match(last)).text() : ""; });
const saved = p => until("the copy is saved", async () => await p.evaluate(() => !!navigator.serviceWorker.controller) && await savedPage(p));
const isNew = p => until("the update is saved", async () => (await savedPage(p)).includes("NEW PAGE"));
const reopen = async p => { const address = p.url().split("#")[0]; await p.goto("about:blank"); await p.goto(address); await p.waitForSelector(".tiles"); };
// No internet, and more than 10 minutes later: the browser's own copies have run out, so only the app's copy can help.
const cut = async (p, net) => {
  const phone = await p.context().newCDPSession(p); net.down = true;
  await phone.send("Network.enable"); await phone.send("Network.setBlockedURLs", { urls: [FEED + "*"] }); await phone.send("Network.clearBrowserCache");
};
const go = async (p, r) => { await p.evaluate(r => { location.hash = r; }, r); await p.waitForFunction(r => document.documentElement.dataset.screen === r.slice(1).split("/")[0], r); };
// An update: Home's line of credits, the first phone number, and the name of a bus stop all change. It also names a page on
// another website that has a stamp like ours, which the copy must leave alone.
const NEW_PAGE = { "index.html": (await read("index.html")).replace("<body", "<!-- https://example.com/watch?v=0123abcd --><body").replace("photos:(", 'photos:(...a)=>"NEW PAGE "+T.en.oldPhotos(...a),oldPhotos:(') };
const UPDATE = stamped({
  ...NEW_PAGE,
  "cities/buena-park.js": (await read("cities/buena-park.js")).replace("(714) 562-3500", "(714) 000-0000"),
  "cities/buena-park-bus.js": (await read("cities/buena-park-bus.js")).replaceAll("Knott's Berry Farm", "NEW STOP"),
});
const OLD = "old page, old city file, old buses", NEW = "new page, new city file, new buses";
const version = async p => {
  const page = (await text(p, "#foot")).includes("NEW PAGE") ? "new" : "old", city = await p.evaluate(() => CITY_PACKS["buena-park"].cityHall.phone.includes("000-0000") ? "new" : "old");
  await go(p, "#stop/0784"); await p.waitForSelector("#view .from");
  return `${page} page, ${city} city file, ${(await title(p)).includes("NEW STOP") ? "new" : "old"} buses`;
};
const offline = async (net, use, options = {}) => { const from = await website(net); slowJob(() => open("#home", async (p, ctx) => { await use(p, ctx, from); }, { from, helper: true, ...options })); };
{
  const net = {};
  await offline(net, async (p, ctx, from) => {
    await saved(p);
    same("the copy is this whole app and nothing else", own(await box(p)).map(name => name.replace(/\?saved=\d+$|\?v=[\da-f]{8}$/, found => found[1] === "s" ? "the page" : "")), ["the page", "cities/buena-park-bus.js", "cities/buena-park-lake.webp", "cities/buena-park-station.webp", "cities/buena-park.js", "icons/icon-180.png", "icons/icon-192.png", "manifest.webmanifest"]);
    await cut(p, net);
    for (const address of ["", "index.html", "?fbclid=1"]) { await p.goto(from + address); check(`without internet, /${address} opens`, await p.locator(".tile").count() === 8); }
    await p.locator("#keep").scrollIntoViewIfNeeded();
    await p.waitForFunction(() => [...document.images].every(i => i.complete)).catch(() => {});
    same("and its pictures show", await p.evaluate(() => [...document.images].map(i => i.naturalWidth > 0)), [true, true, true]);
    await p.waitForSelector("#today .go"); same("and it says that it couldn't check the weather", await told(p), [[], [TRASH, MISSED]]);
    await go(p, "#stop/0784"); await p.waitForSelector("#view .next");
    check("and so do the bus times", await p.locator("#view .next").count() > 0);
    const whole = own(await box(p)); net.down = false;
    await p.evaluate(async () => { const box = await caches.open("my-buena-park-1"); for (const r of await box.keys()) if (r.url.includes("-bus.js")) await box.delete(r); });
    await reopen(p); same("a file that goes missing from the copy comes back", own(await box(p)), whole);
  });
}
{
  const net = {};
  await offline(net, async p => {
    await saved(p); await until("the old copy is gone", async () => !(await boxes(p)).includes("my-buena-park-0"));
    same("only this app's own old copy is thrown away", await boxes(p), ["living-in-the-word-1", "my-buena-park-1"]);
    net.files = UPDATE; await reopen(p);
    same("a correction shows the next time the app opens", await version(p), NEW);
    await isNew(p); await cut(p, net);
    await reopen(p); same("and then without internet, too", await version(p), NEW);
    check("the last page isn't kept", own(await box(p)).filter(name => name.includes("?saved=")).length === 1);
  }, { setup: () => { // copies that were there before the app's helper started
    if (location.protocol === "about:") return;
    const real = navigator.serviceWorker.register.bind(navigator.serviceWorker);
    navigator.serviceWorker.register = async (...x) => { if (!await caches.has("my-buena-park-1")) for (const name of ["my-buena-park-0", "living-in-the-word-1"]) await caches.open(name); return real(...x); };
  } });
}
{
  const net = {};
  await offline(net, async p => {
    await saved(p);
    net.files = UPDATE; net.slow = { "cities/buena-park-bus.js": 6000 };
    const start = Date.now(); await reopen(p); const waited = Date.now() - start;
    check("an update on a slow connection gets 4 seconds, and then the copy opens", waited > 3500 && waited < 5800, `${waited} ms`);
    await isNew(p);
    same("an old page keeps its own old files, even after the new ones arrive", await version(p), OLD);
    net.slow = {}; await reopen(p); same("and the next time, everything is new", await version(p), NEW);
  });
}
{
  const net = {};
  await offline(net, async p => {
    await saved(p); const before = await box(p);
    net.files = UPDATE; net.broken = "cities/buena-park-bus.js"; await reopen(p);
    same("when part of an update doesn't arrive, the last whole version opens", await version(p), OLD);
    net.broken = ""; net.files = { "index.html": UPDATE["index.html"] }; await reopen(p);
    same("and when old files still arrive with the new page", await version(p), OLD);
    same("the copy stays as it was", await box(p), before);
    await cut(p, net); await reopen(p);
    same("without internet, too", await version(p), OLD);
    net.down = false; net.files = UPDATE; await reopen(p);
    same("and once all of it arrives, the new one opens", await version(p), NEW);
  });
}
// A phone in trouble. While a box named "full" is there, nothing more fits on the phone. (Chrome throws the old file away before
// it finds that there's no room for the new one, so this does too.) With "unreadable," nothing can be read. With "two," the
// saving of a page waits for another one, before and after, so two updates are always at it at the same moment. (No two get the
// same time, because pages saved in the same thousandth of a second share a name, and then there's only one to count.)
const TROUBLE = `const { put, match } = Cache.prototype, line = [], clock = Date.now; let last = 0;
Date.now = () => last = Math.max(clock(), last + 1);
const meet = () => new Promise(done => { line.push(done); if (line.length === 2) line.splice(0).forEach(go => go()); });
Cache.prototype.put = async function (url, file) {
  if (await caches.has("full")) { await this.delete(url); throw new Error("no room"); }
  const two = String(url).includes("?saved=") && await caches.has("two");
  if (two) await meet();
  await put.call(this, url, file);
  if (two) await meet();
};
Cache.prototype.match = async function (...x) { if (!await caches.has("unreadable")) return match.apply(this, x); throw new Error("can't read"); };\n`;
{
  const helper = { "sw.js": TROUBLE + await read("sw.js") }, net = { files: helper };
  await offline(net, async p => {
    await saved(p); const before = await box(p);
    await p.evaluate(() => caches.open("full"));
    for (const [files, shows] of [[NEW_PAGE, "new page, old city file, old buses"], [UPDATE, NEW]]) {
      net.down = false; net.files = { ...files, ...helper }; await reopen(p);
      same("on a full phone, a correction still shows", await version(p), shows);
      await cut(p, net); await reopen(p);
      same("and the last whole copy still opens without internet", [await version(p), await box(p)], [OLD, before]);
    }
    net.down = false; await p.evaluate(() => caches.delete("full")); await reopen(p); await isNew(p);
    await p.evaluate(() => caches.open("unreadable")); await reopen(p);
    same("when the copy can't be read, the app opens from the internet", await version(p), NEW);
  });
  const twice = { files: helper };
  await offline(twice, async (p, ctx, from) => {
    await saved(p); await p.evaluate(() => caches.open("two")); twice.files = { ...UPDATE, ...helper };
    const tabs = [await ctx.newPage(), await ctx.newPage()]; await Promise.all(tabs.map(tab => tab.goto(from)));
    same("two updates at the same moment don't throw away each other's page", own(await box(p)).filter(name => name.includes("?saved=")).length, 2);
  });
}
// The lettering comes from Google. This stands in for its instructions, which name one file for each alphabet.
{
  const LINK = "https://fonts.gstatic.com/s/figtree/v9/", asked = [];
  const css = [["latin-ext", "U+0100-02BA"], ["latin", "U+0000-00FF"]].map(([a, letters]) => `/* ${a} */\n@font-face { font-family: 'Figtree'; src: url(${LINK}${a}.woff2) format('woff2'); unicode-range: ${letters}; }`).join("\n");
  await offline({}, async (p, ctx) => {
    await saved(p);
    let slow = false; // then the helper never gets an answer, but the page does
    await ctx.route("https://fonts.googleapis.com/**", r => { if (slow && r.request().serviceWorker()) return; asked.push("instructions"); r.fulfill({ contentType: "text/css", headers: { "access-control-allow-origin": "*" }, body: css }); });
    await ctx.route(LINK + "*", r => { asked.push(r.request().url().replace(LINK, "")); r.fulfill({ contentType: "font/woff2", headers: { "access-control-allow-origin": "*" }, body: "stand-in" }); });
    await reopen(p); await until("the lettering is saved", async () => (await box(p)).some(name => name.includes("fonts.googleapis.com")));
    same("the lettering is saved on a later try, for the Latin alphabet only", (await box(p)).filter(name => name.includes("gstatic")), [LINK + "latin.woff2"]);
    asked.length = 0; await reopen(p); await p.waitForTimeout(400);
    same("and isn't asked for again", asked, []);
    await p.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).unregister(); await caches.delete("my-buena-park-1"); });
    slow = true; await reopen(p); const start = Date.now();
    await saved(p); const waited = Date.now() - start;
    check("lettering that never comes doesn't hold up the copy for long", waited < 7000, `${waited} ms`);
  });
}

// ---- Stamps: a phone that keeps a copy asks for a file again only when its stamp has changed.
job(async () => {
  const right = stamped();
  for (const [file, now] of Object.entries(right)) check(`the stamps in ${file} are right`, now === await read(file), "run this: node my-buena-park/scripts/stamp.mjs");
  same("every file that the app names has a stamp", Object.values(right).join("\n").match(/["'](\.\/)?((cities|icons)\/[\w.-]+|manifest\.webmanifest)["']/g), null);
});

// Six screens at a time, to keep this under a minute.
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close(); servers.forEach(s => s.close());
console.log(failed ? `\n${failed} failed, ${passed} passed` : `\nAll ${passed} passed`);
process.exit(failed ? 1 : 0);
