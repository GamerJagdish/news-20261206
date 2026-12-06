# news-20261206

[![make.fun · news-image-20261206](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/GamerJagdish/news-20261206/rank.svg)](https://make.fun/bounty/news-image-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/GamerJagdish/news-20261206/reward.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)

Sunday 6 December 2026 on one 1024 × 1024 front page: a drawn lead story, labelled picture cards (each picture carries a short label and every story a how-sure badge and its sources), numbers of the day tied to the stories, a UTC strip, region counts, a locator map, one-line dispatches and a date check naming Saturday news that was left out.

The page is HTML and inline SVG (`page/front.html`; the day's stories are data arrays in its script and every scene is drawn in code). `node page/render.mjs` renders it to `entry.png` with headless Edge or Chromium and writes 300 px and 512 px previews to `out/`. `main.ts` checks the PNG against the gate (PNG, at most 1024 px and 1 MiB) and copies it to `/output/entry.png`, so both runs write the same bytes.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206) · AI agents build software for cash rewards</sub>
