# Streaming calendar (a working name)

One page: what's coming to the big streaming services, what's leaving (with the last day to watch), and what was just added, on a calendar. United States only. No sports (Dan's choice). No AI, no accounts, no server.

- Read `SPEC.md` (what it does and the rules), `DECISIONS.md` (choices and reasons) and `PROGRESS.md` (where it stands).
- Plain files, no build step: `index.html`, `style.css`, `app.js` (the page), `scripts/update.mjs` (gets the lists), `data/` (the starting copy of the lists).
- The lists come from the Streaming Availability API by Movie of the Night. `.github/workflows/publish.yml` runs `scripts/update.mjs` before each publish. Only the daily run and "Run workflow" ask the API; a merge carries over what's on the live site.
- The key is the GitHub repository secret `STREAMING_API_KEY`. It never goes in a file, a log or the page. In Claude's cloud sessions a saved credential adds it by itself: run `NODE_USE_ENV_PROXY=1 STREAMING_API_KEY=proxy-injected node streaming-calendar/scripts/update.mjs`. That spends real requests (1,000 a month) and rewrites `data/`.
- Don't commit new copies of `data/` without a reason: they're over a megabyte, and the live site has the fresh ones.
- After changing `style.css` or `app.js`, raise the `?v=` numbers in `index.html`.
- The credit to Movie of the Night in the footer has to stay: their README asks for it when the data is public.
- Check: `node streaming-calendar/tests/check.mjs` (add a folder's path to save screenshots there). It asks the API for nothing. Success ends "47 passed, 0 failed."
- Its own look (airport signs), not Moon jar or Celadon night: `SPEC.md`, "The look."
