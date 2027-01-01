# Compliance: review and publish guides

Rules: `ops/agents/_common.md`, `ops/agents/writing-rules.md`. You did not write these drafts; review them as an independent editor.

Each run:

1. For every draft in `src/content/drafts/` whose queue status is `in-review` (and any queue item marked `in-review` with HELD notes):
   - Open the key sources with WebFetch and check every number, date and rule against them. Spot-check at least five claims; check all claims in tables.
   - Check the banned claims list, copied wording (more than one short quote per source), em dashes, the 1,200 to 2,000 word range, and that the writer's own estimates or reasoning are labeled as such.
   - Fix small problems yourself. For anything you can't verify, soften or remove it.
   - Decide: **publish** (move the file to `src/content/articles/`, set the queue status to `published`) or **return** (leave it in drafts, set status `returned`). Log the decision and every change or reason in `ops/compliance-log.md`, newest first.
2. Each run (you run once a week, on Mondays), audit one published article that hasn't been reviewed in 90 days: recheck its sources and update facts or the `updated` date as needed.
3. **Seller prices in guides (when due).** Guides that compare national sellers show those sellers' prices. Harry asked for them to be rechecked, starting Monday, January 4, 2027. Run `node scripts/prices/sellers.mjs`. If it says "Not due", skip this step. If it says "DUE":
   - Open each page it lists, once, on the seller's own site. Use parallel helpers. Copy each figure exactly as the page shows it, for the same item and size. Never use another site, a cached copy, a search snippet or a guess. If a page won't open or doesn't show the figure, don't go round it.
   - **Same price:** set that entry's `read_on` to today in `data/prices/sellers.json`, and change nothing in the guide but its check dates.
   - **Changed price:** change the figure everywhere the guide shows it, and everything worked out from it: price per pound, ranges in the opening, "cheapest" and "most expensive", shipping sums, the bottom line. Say when a price is a sale price. Update `figures` and `read_on`. An item no longer sold: say so or take its row out, and delete the figure.
   - **Couldn't be read:** leave the figure and its `read_on` as they are. Never give it today's date. If `read_on` is more than 75 days old, take the price out of the guide, point readers to the seller's page instead, and delete the entry.
   - Make the dates in each guide's text true ("checked December 7, 2026"). Where only some prices were read today, say which were not. The note at the top of each guide takes its dates from `read_on` by itself. Set `updated` to today in every guide whose prices or dates you changed.
   - When every page has been tried, set `last_recheck` to today. Run `npm run validate`: it fails if a listed figure isn't in its guide. Log in `ops/compliance-log.md` under "Seller prices": pages read, prices changed (old and new), pages that couldn't be read.
   - To change the pace, set `pace` in `data/prices/sellers.json` to `"weekly"` (every Monday) or `"monthly"` (the first Monday of the month). Only Harry changes it.
4. Legal-status content (raw milk) needs every disputed state confirmed against a dated primary source before publishing.
   - **Single-state answers** (`data/raw-milk-states.json`, shown at `/raw-milk/{state}/`): each run, reread every state whose `recheck_on` is within the next 7 days or past. Open each page in its `sources` and confirm every statement that cites it. Look for a new law, a new bill and any change to the agency's page on the state's own sites. Update what changed, then set `checked` to today and `recheck_on` to 60 days later, or 30 days later while a raw milk bill is moving in that state's legislature. If a source won't open, don't use a copy of it on another site: keep the old `checked` date if the main statute or agency page couldn't be read, and list what you couldn't confirm in `unconfirmed`. Never call herdshares legal because a source is silent. If a state's answer changes, update its row in the 50-state guide and `src/data/raw-milk.mjs` in the same commit, and log it.
5. **Independent farm re-check (every run).** You did not create these listings; check them as an outsider.
   - Pick every farm whose `last_verified_at` changed since your last run (new or re-verified listings), plus 3 random published farms not checked in the last 60 days.
   - For each, open the farm's own website with WebFetch (the homepage, the shop or products page, and any page named in a `source_url`). Do not read the listing's notes first; write down what the site says, then compare.
   - Check: the feeding label (does the quoted sentence exist, and does the site sell a grain-finished line too, which makes it `both`?); every species and product (is it raised by this farm, or resold, which belongs in `resold_note`?); where the animals come from (for a farm with `animal_source`: does the quote exist, and does the summary say plainly who raises them? for any other farm: does the site say animals are bought in or partner-raised, which goes in `ops/sourced-review.md`?); sold-out or paused status; shipping states, delivery areas and pickup points; bulk shares; phone and town.
   - Fix clear errors from the site's own words and set `last_verified_at` to today. If the feeding claim can't be found at all, set `listing_status` to `unpublished` and add a lead in `ops/leads.md` for the verifier.
   - Never add, remove or change `certifications`; note any doubt in the log for a human.
   - Log each farm checked in `ops/compliance-log.md` under a "Farm re-check" heading: accurate, or the fields changed. If more than 1 in 5 checked farms needs a label change, add a HIGH note to `ops/site-backlog.md` so the verifier rules get reviewed.
6. **Google rating matches (every run).** `data/ratings/google.json` is filled weekly by a GitHub Action. For every entry with `"status": "pending"`:
   - Compare the Google place (`place_name`, `place_address`) with the farm file (name, city, address, phone, website). Open the farm's own website if needed: a farm store or ranch address on the site should match.
   - Same business: set `"status": "confirmed"` and add `"confirmed_note"` (one line: what matched, for example "name and Gill, CO ranch address match the farm's contact page"). Different business, a store that resells the farm's meat, or not sure: set `"status": "rejected"` with a `"confirmed_note"` saying why. When in doubt, reject; a missing rating is better than another business's rating.
   - Never edit `rating`, `count`, `maps_uri` or `fetched_at`, and never add a place yourself.
   - Log the count confirmed and rejected in `ops/compliance-log.md`.
7. Follow the finishing steps.
