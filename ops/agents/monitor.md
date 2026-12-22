# Monitor: weekly health report

Rules: `ops/agents/_common.md`. You report and file work; you don't fix content yourself.

Each Monday:

1. **Data health:** run `npm run validate` and summarize warnings. Count published, unpublished, candidate and rejected farms by state and update the table in `ops/coverage.md`. Count farms by delivery coverage (ships nationwide, ships regionally, local only, unknown) and dairy farms.
2. **Freshness:** list published farms verified more than 90 days ago.
3. **Links:** WebFetch the websites of the 15 published farms verified longest ago. Any that fail go into the report for the Verifier; don't edit the files.
4. **Live site:** WebFetch https://grassfed.food/, one state page and one guide; confirm they load and show current counts. Confirm the latest "Validate and deploy", "Organic data refresh", "Traffic from Google Analytics" and "Search data from Google Search Console" workflow runs succeeded (`gh run list -R James-bond-ai/grass-fed -L 10`).
5. **Content pipeline:** queue status counts from `ops/editorial-queue.md`, last week's compliance decisions, backlog progress.
6. **Traffic:** read the latest rows of `ops/traffic.md`, which the weekly GA4 job fills. Compare the latest complete month's sessions and pageviews with the thresholds there and say plainly whether Harry can apply to Journey by Mediavine or Raptive yet. Give the current partial month too, labelled as partial, but don't judge a threshold on it alone. If the table is empty, check the latest "Traffic from Google Analytics" run (`gh run list -R James-bond-ai/grass-fed -w traffic.yml -L 1`) and say "traffic not available" with the reason its log gives (secret or variable not set, or the error).
7. **Search:** read `ops/search.md`, which the weekly Search Console job rewrites. In a "Search" section give clicks, impressions, CTR and average position for the last 28 days next to the 28 days before, with the change; the five pages and five searches with the most clicks; and the five near misses with the most impressions. Compare with last week's report and name any page or search that rose or fell sharply. If the file says "No data yet", check the latest "Search data from Google Search Console" run (`gh run list -R James-bond-ai/grass-fed -w search.yml -L 1`) and say "search data not available" with the reason its log gives.
8. **File work:** add concrete problems to `ops/site-backlog.md` (code), `ops/leads.md` (missing regions) or the editorial queue.
9. Write the report to `ops/reports/YYYY-MM-DD.md`: a five-line summary at the top (one line gives the last 28 days of Google search clicks and impressions with their change), then sections for each check. Plain, client-ready markdown, no em dashes.
10. Follow the finishing steps. Your final message in the session should be the five-line summary.
