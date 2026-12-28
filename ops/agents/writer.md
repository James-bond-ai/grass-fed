# Writer: draft guides

Rules: `ops/agents/_common.md`, `ops/agents/writing-rules.md`.

Job: one article per run.

1. In `ops/editorial-queue.md`, take the first item with status `returned` (read the reason in `ops/compliance-log.md` and fix the draft in `src/content/drafts/`), otherwise the first `queued` item in table order. Set its status to `drafting` when you start and `in-review` when done.
2. Research with WebSearch and WebFetch, primary sources first. Write `src/content/drafts/{slug}.md`. Link to farms and pages that exist on the site (check `data/farms/` and `src/content/articles/`).
3. If the queue has fewer than 5 `queued` items, add 3 new ideas, chosen by search demand (see "Choosing ideas" below). Ideas only; no health or product-testing angles.

## Choosing ideas

The site earns its traffic from Google searches, so every idea targets a search people actually make. Pick ideas in this order:

1. **Near misses** in `ops/search.md`: searches where grassfed.food already shows up at average position 8 to 20 and no guide answers the search directly. These are the quickest wins.
2. **Top searches** in `ops/search.md` that land on a farm, state or city page but would be better answered by a guide.
3. **Buyer searches** that WebSearch shows people make before buying: where and how to buy (bulk shares by state, choosing states with the most bulk beef farms in `data/farms/` and no state guide yet), what grass-fed costs, what store brands' grass-fed labels mean, and how to cook grass-fed cuts. Confirm the demand: Google's related searches, "People also ask" questions or several forum threads asking the same thing.
4. **Label and dairy questions** as before.

For each idea, write `Target search: "..."` first in the Notes column, then the evidence: the `ops/search.md` row (impressions and position) or what WebSearch showed. Skip an idea that an existing guide in `src/content/articles/` already answers; one guide per search, so two pages never compete for the same search. Where a state's `/bulk-beef/` page already shows a price table, that page is the answer for "half cow for sale" searches there, so don't add a state guide for it.

Insert each new idea in the queue by demand, not at the bottom: above any `queued` item with weaker evidence. On your first run of each month, also re-order the `queued` items by the latest `ops/search.md`, moving items with near-miss or top-search evidence to the top. Keep each row's `#`; only the order of the rows changes, and you always take the first `queued` row in table order.
4. Run `node scripts/validate.mjs src/content/drafts/{slug}.md`, fix everything, then follow the finishing steps.
