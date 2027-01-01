# Traffic watch

The site runs no ads until traffic qualifies for a premium ad network. The GA4 job records traffic here daily, and Monitor flags in its report when a threshold is crossed. Harry applies; agents never apply to ad networks or change `src/data/site.mjs`.

## Thresholds (as researched October 26, 2026; recheck before applying)

| Network | Reported requirement | Source |
|---|---|---|
| Journey by Mediavine | 1,000 to 10,000 monthly sessions (sources disagree) | https://www.jupiter.co/blog/mediavine-requirements-2026-how-to-qualify , https://newormedia.com/blog/?p=1430 |
| Raptive | 25,000 monthly pageviews; at least 50% from US, UK, CA, AU, NZ below 100,000 | https://www.searchenginejournal.com/raptive-drops-traffic-requirement-by-75-to-25000-views/558780/ |
| Mediavine (main) | Revenue based, about $5,000 a year in ad revenue | https://www.jupiter.co/blog/mediavine-requirements-2026-how-to-qualify |

Both Mediavine and Raptive require Google Analytics and a privacy policy.

## Data source

Google Analytics 4, read by the daily "Traffic from Google Analytics" job (`.github/workflows/traffic.yml`, set for 12:41 am Pacific; GitHub has been starting it about six hours late) through a read-only service account. It rewrites its own rows (Entered by "GA4 job") for the last 13 months each run. The current month is partial and labelled with the last day it covers. Share is the percentage of sessions from the US, UK, Canada, Australia and New Zealand. A row Harry enters by hand is never changed, and the job skips any month that already has one. If the table is empty, the job's GA4_CREDENTIALS secret or GA4_PROPERTY_ID variable is not set yet, or the last run failed.

| Month | Sessions | Pageviews | Share from US/UK/CA/AU/NZ | Entered by |
|---|---|---|---|---|
| 2026-01 | 8 | 8 | 88% | GA4 job |
| 2026-03 | 3 | 4 | 100% | GA4 job |
| 2026-04 | 2 | 2 | 100% | GA4 job |
| 2026-05 | 2 | 2 | 100% | GA4 job |
| 2026-06 | 4 | 4 | 100% | GA4 job |
| 2026-07 | 3 | 4 | 100% | GA4 job |
| 2026-08 | 5 | 5 | 60% | GA4 job |
| 2026-09 | 5 | 7 | 100% | GA4 job |
| 2026-10 | 45 | 164 | 93% | GA4 job |
| 2026-11 | 258 | 428 | 75% | GA4 job |
| 2026-12 | 474 | 631 | 61% | GA4 job |

<!-- recent:start (written by the GA4 job, edits are overwritten) -->
## Last 7 days

Data through Dec 31, 2026. Google Analytics can take a day or two to finish counting, so the newest days may still rise a little.

| Measure | Dec 25 to Dec 31 | Dec 18 to Dec 24 | Change |
|---|---|---|---|
| Sessions | 110 | 91 | +21% |
| Pageviews | 151 | 122 | +24% |
| Sessions from search engines (unpaid) | 29 | 27 | +7% |
| Sessions from US/UK/CA/AU/NZ | 81 | 66 | +23% |

### By day, last 14 days

| Day | Sessions | Pageviews | From search engines | From US/UK/CA/AU/NZ |
|---|---|---|---|---|
| Dec 31 | 22 | 25 | 5 | 18 |
| Dec 30 | 17 | 32 | 3 | 11 |
| Dec 29 | 10 | 20 | 4 | 5 |
| Dec 28 | 13 | 19 | 2 | 10 |
| Dec 27 | 22 | 27 | 7 | 17 |
| Dec 26 | 12 | 12 | 3 | 9 |
| Dec 25 | 14 | 16 | 5 | 11 |
| Dec 24 | 3 | 8 | 1 | 2 |
| Dec 23 | 11 | 14 | 6 | 10 |
| Dec 22 | 18 | 26 | 6 | 12 |
| Dec 21 | 22 | 34 | 8 | 15 |
| Dec 20 | 9 | 10 | 1 | 5 |
| Dec 19 | 15 | 16 | 3 | 11 |
| Dec 18 | 13 | 14 | 2 | 11 |

### Where visits came from

Google Analytics' own channel names. Direct means no source was recorded, which covers typed addresses, some apps and automated visits.

| Channel | Dec 25 to Dec 31 | Dec 18 to Dec 24 | Last 28 days |
|---|---|---|---|
| Direct | 77 | 64 | 287 |
| Organic Search | 29 | 27 | 103 |
| AI Assistant | 3 | 0 | 32 |
| Unassigned | 1 | 0 | 4 |

### Search visits by search engine

Unpaid search visits only. Bing has been told about changed pages since test T5 went live (`ops/traffic-tests.md`).

| Search engine | Dec 25 to Dec 31 | Dec 18 to Dec 24 | Last 28 days |
|---|---|---|---|
| google | 17 | 20 | 65 |
| duckduckgo | 5 | 3 | 19 |
| bing | 2 | 2 | 10 |
| yahoo | 1 | 2 | 5 |
| ecosia.org | 4 | 0 | 4 |
<!-- recent:end -->
