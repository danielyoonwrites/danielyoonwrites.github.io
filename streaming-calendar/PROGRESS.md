# Streaming calendar: progress (updated December 23, 2026)

Once merged: https://danielyoonwrites.github.io/streaming-calendar. A hidden page: not linked from the website, not listed in search engines.

## Where it stands
- Built and tested in Chromium at phone and computer sizes, light and dark (`tests/check.mjs`), with real lists from December 23.
- Not seen: the real posters (their address is blocked from Claude's session; the page shows a letter if one doesn't load), a real phone, Safari, the daily run on GitHub.

- Changing direction since then: a site for parents, with notes that anyone can write (`DECISIONS.md`, December 23). The page here is still the first version. No pull request is open, so nothing is live.

## Waiting on Dan
1. Which look: Korean patchwork or Quiet (mock-ups shown in the chat).
2. After that: who reads the notes before they show, whether people sign in to write one, the name.

## Next step
Rebuild the page in the look he picks, with kids' titles only and an age for each. Then the server for notes. The daily updater stays (its GitHub secret, `STREAMING_API_KEY`, is still to be added).
