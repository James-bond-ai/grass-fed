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

Google Analytics 4, read by the daily "Traffic from Google Analytics" job (`.github/workflows/traffic.yml`, about 4:41 am Pacific) through a read-only service account. It rewrites its own rows (Entered by "GA4 job") for the last 13 months each run. The current month is partial and labelled with the last day it covers. Share is the percentage of sessions from the US, UK, Canada, Australia and New Zealand. A row Harry enters by hand is never changed, and the job skips any month that already has one. If the table is empty, the job's GA4_CREDENTIALS secret or GA4_PROPERTY_ID variable is not set yet, or the last run failed.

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
| 2026-12 (through Dec 26) | 392 | 508 | 58% | GA4 job |
