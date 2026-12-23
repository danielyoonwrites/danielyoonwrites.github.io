# What can the kids watch? (the folder is still `streaming-calendar`, a working name)

One page for parents: movies and shows for kids that are leaving, just added or coming on the big streaming services, each with its official age rating. United States only. No sports. No AI. No accounts or server yet; notes that anyone can write come next.

- Read `SPEC.md` (what it does and the rules), `DECISIONS.md` (choices and reasons) and `PROGRESS.md` (where it stands).
- Plain files, no build step: `index.html`, `style.css`, `app.js` (the page), `scripts/update.mjs` (gets the lists and ratings), `data/` (the starting copy).
- `.github/workflows/publish.yml` runs `scripts/update.mjs` before each publish. Only the daily run and "Run workflow" ask for new lists; a merge carries over what's on the live site. Missing age ratings are asked for every time.
- Two GitHub repository secrets: `STREAMING_API_KEY` and `TMDB_READ_TOKEN` (TMDB's "API Read Access Token", not its shorter API key). Never in a file, a log or the page. Without the second one, the page has nothing to show.
- In Claude's cloud sessions a saved credential adds the first key by itself: run `NODE_USE_ENV_PROXY=1 STREAMING_API_KEY=proxy-injected node streaming-calendar/scripts/update.mjs`. That spends real requests (1,000 a month) and rewrites `data/`.
- **Never show a title without an official rating, and never guess one.** `tests/ages-preview.json` is only for the check and screenshots: 50 ratings from an old public movie list (npm `vega-datasets`) and Apple's store lookup.
- Don't commit TMDB's ratings: its terms allow keeping them six months at most, and a repository keeps everything. They're only on the live site, in `data/ages.json`, refreshed there. To see them here: `NODE_USE_ENV_PROXY=1 TMDB_READ_TOKEN=proxy-injected node streaming-calendar/scripts/update.mjs` (3 seconds, no streaming requests), then `git checkout streaming-calendar/data`.
- After changing `style.css` or `app.js`, raise the `?v=` numbers in `index.html`.
- The credits to Movie of the Night and TMDB in the footer have to stay, and so does TMDB's logo (`tmdb.svg`, the file Dan downloaded from its logo page on December 23, 2026). Never change its color or shape.
- Check: `node streaming-calendar/tests/check.mjs` (add a folder's path to save screenshots there). It asks nobody for anything. Success ends "70 passed, 0 failed." `AGES=<file>` runs it with other ratings, such as a real `ages.json`.
- Its own look, "Quiet" (`SPEC.md`), not Moon jar or Celadon night.
- Privacy: this repository is public. Never put the ages of Dan's kids in it.
