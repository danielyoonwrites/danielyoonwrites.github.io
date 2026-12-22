# My Buena Park

An unofficial guide to Buena Park, California, on one page: phone numbers, who to contact about a problem, bus times, trash days, the library, civic groups, events, and an A to Z list of city services, in English, Spanish, and Korean.

- Read `SPEC.md` (what it does, the rules, and how to keep it current), `DECISIONS.md` (choices and reasons), and `PROGRESS.md` (where it stands).
- Plain HTML, CSS, and JavaScript. No server, no AI, no accounts. The facts are in `cities/buena-park.js`, and the bus times in `cities/buena-park-bus.js`, which a script makes (never edit it by hand).
- Its own look (the blue and gold of the city's website, Figtree, 18-pixel text), not Moon jar or Celadon night. Red is only for 911.
- Accuracy comes first. Every fact comes from an official city, library, school, or agency page that was opened, with its link. Never add a phone number, address, hour, or link from memory or from a search result.
- Never write, here or anywhere in this repository, where the owner lives.
- Use Oxford commas in everything written for this app (Dan's rule).
- After any change, run `node my-buena-park/tests/check.mjs` (about 10 seconds; it needs Playwright and Chromium), and raise the `?v=` number of each file that changed.
