# Traffic test results

Written every morning by the "Search data from Google Search Console" job, so edits here are overwritten. What each test changes, why, and what counts as success is in `ops/traffic-tests.md`. The groups come from `src/data/tests.mjs`.

Google data from Dec 22, 2026 through Dec 29, 2026. Generated 2027-01-01.

Clicks are visits from Google Search. "Per day" is impressions per day, so periods of different length can be compared. Position is the average rank (1 is the top result).

## T1: Farm pages that say what the farm sells

Live since Dec 29, 2026. Decide from Feb 1, 2027.

**Reading:** Too early: 1 of at least 21 days.

| Group | Period | Pages shown in Google | Clicks | Impressions | Per day | CTR | Avg position |
|---|---|---|---|---|---|---|---|
| New farm page | Before | 105 | 6 | 543 | 77.6 | 1.1% | 10.2 |
| New farm page | After | 47 | 0 | 114 | 114.0 | 0.0% | 12.7 |
| Old farm page | Before | 116 | 7 | 515 | 73.6 | 1.4% | 10.1 |
| Old farm page | After | 45 | 1 | 78 | 78.0 | 1.3% | 13.3 |
| Farms with a widely shared name (new page) | Before | 2 | 0 | 147 | 21.0 | 0.0% | 8.5 |
| Farms with a widely shared name (new page) | After | 2 | 0 | 11 | 11.0 | 0.0% | 11.6 |

## T2: Posted share prices on the Florida and Texas bulk beef pages

Live since Dec 29, 2026. Decide from Feb 8, 2027.

**Reading:** Too early: 1 of at least 21 days.

| Group | Period | Pages shown in Google | Clicks | Impressions | Per day | CTR | Avg position |
|---|---|---|---|---|---|---|---|
| Florida, with prices | Before | 1 | 0 | 11 | 1.6 | 0.0% | 58.4 |
| Florida, with prices | After | 0 | 0 | 0 | 0.0 | n/a | n/a |
| Texas, with prices | Before | 1 | 0 | 25 | 3.6 | 0.0% | 40.8 |
| Texas, with prices | After | 0 | 0 | 0 | 0.0 | n/a | n/a |
| Other states, no prices | Before | 6 | 2 | 33 | 4.7 | 6.1% | 24.8 |
| Other states, no prices | After | 3 | 1 | 4 | 4.0 | 25.0% | 32.8 |

## T4: A raw milk answer page for each of eight states

Live since Dec 30, 2026. Decide from Feb 15, 2027.

**Reading:** Not started: Google's data reaches Dec 29 and the change went live on Dec 30.

| Group | Period | Pages shown in Google | Clicks | Impressions | Per day | CTR | Avg position |
|---|---|---|---|---|---|---|---|
| Raw milk state pages | Before | 2 | 0 | 2 | 0.3 | 0.0% | 47.5 |
| Raw milk state pages | After | 0 | n/a | n/a | n/a | n/a | n/a |
| The 50-state raw milk guide | Before | 1 | 2 | 140 | 17.5 | 1.4% | 44.6 |
| The 50-state raw milk guide | After | 0 | n/a | n/a | n/a | n/a | n/a |
