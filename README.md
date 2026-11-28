# The World in One Day — Friday 27 November 2026

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Stories: 47](https://img.shields.io/badge/Stories-47-blue.svg)](./SOURCES.md)
[![Regions: 11](https://img.shields.io/badge/Regions-11-green.svg)](./SOURCES.md)

One image that sums up the world's news of **Friday 27 November 2026**: 47 stories
across 11 regions, in a single newspaper front page — 13 hero cards with
illustrations, a 34-story "Also On" list, a world map with numbered pins, a
UTC timeline, the day in numbers, and a date check that separates 27 November
from what happened before it and what was still to come.

## The image

`entry.png` — 1024×1024, 329,592 bytes. Every story is a real event of
27 November 2026, verified against a named news source that day; the full
source list per story and the regional breakdown are in [SOURCES.md](./SOURCES.md).

Headlines of the day: the US disables an Iranian blockade runner in the Gulf
of Oman, China's stocks jump 4.2%, New Zealand's coalition falls one seat
short, Russia fires 155 drones at Ukraine, Germany passes a €556bn budget,
a Kenyan cult leader is convicted of 123 counts of manslaughter, Canada's top
court upholds Bill 21, a cyber incident hits UK benefits, India backs a 50%
bigger parliament, Ilia Malinin smashes the short-programme world record,
Mexico protests a US tip line, hunger grips 16 hotspots, and Indonesia ends
the search for its trapped gold miners.

## How it is built

- `src/data.json` — all 47 stories (headline, deck, why-it-matters, source,
  region, city, UTC time) plus the map pins and the date check.
- `src/build.mjs` — validates `src/data.json` (47 stories, 13 cards,
  34 list items, regions summing to 47, headlines of at most 6 words),
  cross-checks every headline and deck against `render.html`, then
  screenshots `render.html` at 1024×1024 into `entry.png` with a local
  headless Chromium (no network, no downloads). It never regenerates
  `render.html`: the page is authored by hand, so the build cannot drift
  from what was written.
- `render.html` — the page itself: hand-drawn flat SVG scenes per card,
  a simplified world map with numbered pins, date-check box, how-sure legend.
- `main.ts` — the entrypoint. It copies the shipped `entry.png` to the
  output directory (re-rendering it first when a local Chromium is present,
  and using the render only when byte-identical). Run it with
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](./LICENSE).
