# Traffic test results

Written every morning by the "Search data from Google Search Console" job, so edits here are overwritten. What each test changes, why, and what counts as success is in `ops/traffic-tests.md`. The groups come from `src/data/tests.mjs`.

Google data from Dec 22, 2026 through Dec 25, 2026. Generated 2026-12-28.

Clicks are visits from Google Search. "Per day" is impressions per day, so periods of different length can be compared. Position is the average rank (1 is the top result).

## T1: Farm pages that say what the farm sells

Live since Dec 29, 2026. Decide from Feb 1, 2027.

**Reading:** Not started: Google's data reaches Dec 25 and the change went live on Dec 29.

| Group | Period | Pages shown in Google | Clicks | Impressions | Per day | CTR | Avg position |
|---|---|---|---|---|---|---|---|
| New farm page | Before | 85 | 3 | 255 | 63.8 | 1.2% | 9.5 |
| New farm page | After | 0 | n/a | n/a | n/a | n/a | n/a |
| Old farm page | Before | 85 | 4 | 268 | 67.0 | 1.5% | 9.4 |
| Old farm page | After | 0 | n/a | n/a | n/a | n/a | n/a |
| Farms with a widely shared name (new page) | Before | 2 | 0 | 101 | 25.3 | 0.0% | 8.4 |
| Farms with a widely shared name (new page) | After | 0 | n/a | n/a | n/a | n/a | n/a |

## T2: Posted share prices on the Florida and Texas bulk beef pages

Live since Dec 29, 2026. Decide from Feb 8, 2027.

**Reading:** Not started: Google's data reaches Dec 25 and the change went live on Dec 29.

| Group | Period | Pages shown in Google | Clicks | Impressions | Per day | CTR | Avg position |
|---|---|---|---|---|---|---|---|
| Florida, with prices | Before | 1 | 0 | 10 | 2.5 | 0.0% | 55.5 |
| Florida, with prices | After | 0 | n/a | n/a | n/a | n/a | n/a |
| Texas, with prices | Before | 1 | 0 | 12 | 3.0 | 0.0% | 41.1 |
| Texas, with prices | After | 0 | n/a | n/a | n/a | n/a | n/a |
| Other states, no prices | Before | 6 | 2 | 13 | 3.3 | 15.4% | 20.0 |
| Other states, no prices | After | 0 | n/a | n/a | n/a | n/a | n/a |
