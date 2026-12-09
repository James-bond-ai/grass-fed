# Site backlog

The Builder agent takes the first item marked `todo`, completes it, and marks it `done` with the date. Monitor adds items at the bottom. Builder never edits farm data or article text.

| # | Item | Status |
|---|---|---|
| 1 | Bulk beef state pages at /bulk-beef/{state}/ listing farms with bulk_shares, indexed only at 5 or more such farms, linking to the quarter cow guide | done 2026-10-28 |
| 2 | Certification pages at /certifications/{program}/ listing farms holding that certification, including USDA Organic | done 2026-10-30 |
| 3 | Show farm count per species on state pages and link species filters from guides | done 2026-10-30 |
| 4 | Add raw milk legal status to /dairy/{state}/ pages from a dated, cited data file, once the raw milk guide is published | done 2026-11-04 |
| 5 | ZIP or city search on the home page using farm lat/lng where available | done 2026-11-06 |
| 6 | Open Graph image for sharing, generated at build time | done 2026-10-30 |
| 7 | Farm matcher in the home page hero: three questions (state, product, how to buy) rank farms in the browser from /match.json and show the best four with a link to order from each farm. Built from `src/components/Hero.astro` and `src/data/match.mjs`; GA4 events farm_match, farm_match_submit, farm_match_order_click, farm_match_details_click | done 2026-10-30 |
| 8 | Organic data refresh workflow (`.github/workflows/organic-data.yml`): both runs so far (2026-10-26, push-triggered setup runs) ended in failure, and run 2 force-pushed `node_modules/`, `out/` and a 74.9 MB `snapshot-click.xlsx` to the `organic-data` branch. First scheduled run is 2026-11-03 14:17 UTC. Check that run; if it fails, fix the workflow and keep `node_modules` and the raw xlsx out of the data branch. Agents may not edit `.github/`, so this needs Harry or a manual session. (Monitor 2026-11-02) Update: the 2026-11-03 scheduled run passed and committed its snapshot to main, so the workflow is fixed; see #9 for the leftover branch. | done 2026-11-09 |
| 9 | Delete the stale `organic-data` branch. Its last commit is 2026-10-26, the current workflow no longer writes to it, and it still holds `node_modules/`, `out/` and a 78.5 MB `snapshot-click.xlsx`. Agents do not delete branches, so this needs Harry or a manual session. Low priority. (Monitor 2026-11-09) | needs Harry |
| 10 | Give the home page a descriptive `<title>` and `og:title`. Both are just "grassfed.food" today, while state pages use "Grass-fed farms in Texas \| grassfed.food". Google still shows the home page under an old title ("Premium Grass Fed Beef for a Healthier Lifestyle") five weeks after launch. Suggested: "Grass-fed beef and dairy farms near you, verified \| grassfed.food", keeping the existing meta description. No farm counts in the title so it does not go stale. (Monitor 2026-11-23) | done 2026-11-24 |
| 11 | Duplicate-website check in `scripts/validate.mjs` compares bare hostnames, so two unrelated farms on a shared host (`sites.google.com`: Brookstone Terrace Farm IN and Old Oak Farm NH) count as duplicates. For shared hosts (sites.google.com, and similar such as wixsite.com, square.site, weebly.com, godaddysites.com) compare host plus first path segments instead. Old Oak Farm waits in data/candidates/ until this is fixed. (Verifier 2026-12-06) | done 2026-12-08 |

- TABLED (2026-10-27, Harry): Google ratings and the top 10 highest-rated page. Code is built and dormant: `scripts/ratings/google.mjs`, `.github/workflows/ratings.yml` (schedule off), `src/data/ratings.mjs`, `src/pages/top-rated.astro`. Needs a Google Places API key with billing on file, which Harry chose not to set up for now. Agents: do not work on this.
