# Traffic tests

Every change made to win visits is logged here as a test: what changed, on which pages, where things stood before, what counts as success and the day to decide. The goal is Harry's, December 28, 2026: maximize traffic, and keep testing strategies.

- **Live results:** `ops/traffic-tests-results.md`, rewritten every morning by the Search Console job.
- **Which page is in which group:** `src/data/tests.mjs`. The site and the results read the same file.
- **Who decides:** Monitor proposes a decision in its Monday report. Harry approves anything that changes the site.

Harry's limit: no contact with farms, and no suggestion of it, until traffic is much higher.

## Where things stood on December 28, 2026

| Measure | Figure | Source |
|---|---|---|
| Visits, last 7 days (Dec 21 to 27) | 102, against 81 the week before | Google Analytics |
| Visits from search engines, same 7 days | 36, against 18 | Google Analytics |
| Visits from AI assistants, last 28 days | 46 | Google Analytics |
| Google clicks, Dec 22 to 25 | 13 | Search Console |
| Google impressions, Dec 22 to 25 | 979, about 245 a day | Search Console |
| Pages Google showed at least once | 212 of about 970 | Search Console |
| Average position | 16.0 | Search Console |

Google's records for the site start on December 22, 2026, so every "before" figure below rests on four days. Treat them as a rough starting point.

## How to judge a test

- **Never before its decision date,** and never on fewer than 21 days of data.
- **Click rate:** each group needs about 25 clicks, and the gap has to be bigger than luck would explain (1.64 standard errors). The results file works this out.
- **Position:** each group needs at least 100 impressions.
- **Not enough data on the day:** extend once by four weeks. If it still can't be judged, say so and decide on usefulness to readers, not on the numbers.
- **One change per page at a time.** Don't edit the title, description or opening of a page in a running test. Fixing a factual error is always allowed; note it under the test.
- **Won:** roll the change out to the comparison pages and log it as its own row. **Lost:** put the old version back.

## Running

### T1: Farm pages that say what the farm sells

| | |
|---|---|
| Pages | Half of the farm pages, picked by a fixed rule from each page's address. The other half keep the old version. |
| Change | The title adds what the farm sells ("Bartl Farms, Robertsdale, AL: beef and bulk shares"). The description leads with products and how to buy. A short opening paragraph and an "Is this farm grass-fed?" heading answer the common questions first. |
| Why | Farm pages bring about two thirds of Google impressions and already sit near the bottom of page one, but few people click. |
| Before (Dec 22 to 25) | New version: 85 pages shown, 255 impressions, 3 clicks, position 9.5. Old version: 85 pages shown, 268 impressions, 4 clicks, position 9.4. |
| Success | The new version's click rate is higher by more than luck would explain. |
| Decide | Monday, February 1, 2027 |

**What this can and can't show.** At today's volume each half would get about 2,100 impressions and 25 to 30 clicks by the decision date. That is enough to spot a click rate about one and a half times higher, and too little to spot a small gain.

**Counted apart:** Freedom Farm SC and Hidden Creek Farm. Many unrelated farms share those names, so most of their 101 impressions come from people looking for a different farm, and no title can win those. They have the new version but stay out of both groups. Farms in the "Sourced from other farms" category are not in the test.

### T2: Average share prices on the Florida and Texas bulk beef pages

| | |
|---|---|
| Pages | `/bulk-beef/florida/` and `/bulk-beef/texas/`. The other states' bulk beef pages are the comparison. |
| Change | The state's average quarter, half and whole cow price beside the national average, with how many farms each rests on and the month it covers. The title and opening use the words people search ("half cow for sale"). Notes on how shares work in each state. |
| Why | On December 28, two pages that came up for these searches led with prices. Ours had none. |
| Restarted January 1, 2027 | From December 28 to January 1 the pages showed each farm's own price. Harry asked for neutral averages that can't go out of date when a farm changes its site, so the test starts again on January 2 and the four days before count as neither version. |
| Before (Dec 22 to 25) | Florida: 10 impressions, position 55.5. Texas: 12 impressions, position 41.1. No clicks. Other states together: 13 impressions, 2 clicks, position 20.0. |
| Success | Each page averages position 30 or better on at least 100 impressions, or the two together bring 5 clicks in 28 days, while the other states don't rise by as much. |
| Decide | Monday, February 15, 2027 |

**What this can and can't show.** Ten or twelve impressions is too small a base to trust, so judge the "after" figures against the goal more than against "before". Title, table and notes changed together, so the test shows whether the whole package works, not which part did. Texas also has its own guide; Florida doesn't.

**Upkeep:** see T6. With fewer than four priced farms for a half in the state, the page goes back to its old form by itself.

### T3: Guide order

| | |
|---|---|
| Pages | Guides published from December 28, 2026, in the order set in `ops/editorial-queue.md`. |
| Change | Guides are now picked by evidence from Search Console first. See "Why the guide order changed" below. |
| Before (Dec 22 to 25) | Five label and rules guides: 157 impressions, positions 10 to 43. Five state bulk beef guides: 3 impressions between them. |
| Success | A new guide reaches 50 impressions within 28 days of publishing. |
| Decide | First Monday at least 35 days after each guide goes live. |

Guides published at different times can't be compared fairly on totals, so count each one's first 28 days.

### T4: A raw milk answer page for each of eight states

| | |
|---|---|
| Pages | `/raw-milk/{state}/` for California, Colorado, Connecticut, Illinois, North Carolina, Ohio, Oregon and Wisconsin. New pages. The 50-state guide links to all eight and is the comparison. |
| Change | One page per state that answers "is raw milk legal in {state}?" in the first line, then covers stores, farms, markets, delivery and herdshares. Every statement cites the state's own law or agency page. It lists what couldn't be confirmed, and any farm in the directory there with raw milk. |
| Why | The 50-state guide is the page Google shows most, but at position 43. At least 9 of the searches name one state, and one long page can't answer each of them well. |
| Before | No page. The guide: 67 impressions, 2 clicks, position 43.3 (Dec 22 to 25). |
| Success | Together the eight pages average position 30 or better on at least 100 impressions, or bring 5 clicks in 28 days, and the guide doesn't lose more clicks than they gain. |
| Decide | Monday, February 15, 2027 |

**What this can and can't show.** New pages take weeks to settle, so an early position says little. If some of the guide's state searches move to these pages, that is the point, so judge the two rows together.

**If it works:** add the next states by the searches in `ops/search.md`, and only after reading each state's own law or agency page. **Upkeep:** the Compliance agent rereads each state's sources by its `recheck_on` date in `data/raw-milk-states.json`, 60 days at most. After 120 days without a check, the page tells readers it is due.

### T5: Bing hears about page changes the same day

| | |
|---|---|
| Pages | Every page in the sitemap. |
| Change | After each deploy the site sends Bing the addresses of pages that are new, changed or gone, through IndexNow. It is free, needs no account and sends public page addresses only. IndexNow passes each notice on to the other search engines that take part, such as Yandex, Naver, Seznam and Yep. |
| Why | In the 28 days to December 28, 39 of 108 search visits (36%) came from engines other than Google. Bing otherwise finds a change only when it next visits. |
| Before | December 1 to 28, 2026, from Google Analytics: 108 search visits, of which Google 69, DuckDuckGo 17, Bing 14, Yahoo 5 and Ecosia 3. So Bing, DuckDuckGo and Yahoo together: 36. Current figures: "Search visits by search engine" in `ops/traffic.md`. |
| Success | More visits from Bing and the engines that use its results (such as DuckDuckGo and Yahoo) in the 28 days before the decision than in the 28 days before the start, by at least half (36 to 54). There is no comparison group, so a rise that Google shows too doesn't count as a win. |
| Start | December 30, 2026 |
| Decide | Monday, February 15, 2027 |

**How it works:** `scripts/indexnow/indexnow.mjs`, run by the "tell-bing" job in "Validate and deploy". It compares the words on each page with the record from the last accepted notice, so menu and style edits don't count. A page missed one day goes out after the next deploy. The job's log lists every address sent and Bing's answer: 200 means accepted. 202 means received while the key file is still being checked, so those pages go out once more after the next deploy.

**What it can't do:** a notice doesn't promise that Bing lists a page or ranks it higher, and it doesn't reach Google.

### T6: One page of average grass-fed prices

| | |
|---|---|
| Page | `/grass-fed-beef-prices/`. The two guides on share sizes are the comparison. |
| Change | A new page that answers "how much does half a cow cost" and gives average prices for beef by the cut, lamb, chicken, pork, eggs and raw milk. It takes over the half cow guide (queue #40), which was never published. |
| Why | Searches such as "how much is a side of beef" and "how much is a cow in florida" found the site at 59 to 96 (December 22 to 25), and the pages that rank answer with prices. |
| Before | No page. |
| Success | Position 30 or better on at least 150 impressions, or 5 clicks in 28 days. |
| Start | January 2, 2027 |
| Decide | Monday, February 22, 2027 |

**Rules for prices (Harry, January 1, 2027).** Show averages "based on our review", for a stated month, never one farm's price. Never label a month that wasn't read.

**How it stays true.** "Average prices" (`.github/workflows/prices.yml`) runs on the 2nd of each month. It reads farms' online shops, following each site's robots.txt, and checks whether each hand-read price in `data/prices/posted.json` is still on the farm's page. It writes `data/prices/YYYY-MM.json`, and the next deploy shows that month. A price that changed or can't be found is left out and listed under `reread` for the Verifier. If too little could be read, the run fails and the page keeps showing the last month that was read, under that month's name.

**The line chart (Harry, January 1, 2027).** "It would be cool to have a line chart that shows the average over a period of time as we grab it." Every month's file is kept, with a copy of the hand-read prices it counted, so an old month never changes. The chart appears by itself when a second month has been read. It draws only months that were read: a missed month is a gap. One month is never drawn as a line, and nothing is backfilled.

**What counts.** A product needs 8 farms nationwide, and a share needs 4 in a state. The rules for sorting shop items are in `scripts/prices/classify.mjs`, with tests.

## Next, in order of expected gain

1. **Average share prices on more states' bulk beef pages, if T2 works.** Georgia, Oklahoma, Nebraska, Mississippi, Kansas and Missouri have 13 to 17 bulk beef farms each. A state needs four farms with a full half cow price first.

Not recommended now: head terms such as "grass-fed", "grass fed vs grass finished" and "how to cook grass fed steak". The site sits at position 67 and 71 for the first two, and large publishers and national meat brands fill the third.

## Why the guide order changed

Search data (Dec 22 to 25) argues against moving every buying guide ahead of every label guide. Narrow label questions already sit near page one: "Product of USA" 32 impressions at 11.4, "Natural and no added hormones" 23 at 11.7, "Certifications compared" 19 at 10.2. Four of the five state bulk beef guides had no impressions; Pennsylvania had 3 at 9.0. Two of those five were published on December 28, so they have had no chance yet.

| New order | Guide | Reason |
|---|---|---|
| 1 | Bone broth and collagen labels (new) | The best near miss on record: one question seen 5 times at 11.4, plus a collagen question at 9.0, and no guide answers either. |
| 2 | What half a cow costs (new) | Searches for "how much is a side of beef", "how much is a cow in Florida" and "NC grass fed beef prices" find the site at 59 to 96. Rivals answer them with prices. Became the average price page (T6) on January 1. |
| 3 | Georgia bulk beef | 14 bulk beef farms, the most of any state without a guide apart from Nebraska and Mississippi, which tie. Only one state guide until T2 shows whether prices on the state page work better. |
| 4 | Organic vs grass-fed milk | A narrow label question, the kind that already ranks. |
| 5 | USDA grades and grass-fed beef | Same. |
| 6 | USDA Process Verified | Same, with less sign of demand. |
| 7 | New York bulk beef | Moved down: only 3 New York farms in the directory sell bulk beef, and the state page is hidden from Google for being too thin. |
| 8 | How to cook grass-fed beef | Moved down: high interest, but strong sites hold the results, and the site can't say it cooked anything. |
| 9, 10 | Goat and sheep milk; ghee labels | No search evidence yet. |

## Finished

None yet.

## Log

- 2026-12-28: log opened; T1, T2 and T3 set up. If a test's pull request merges after December 28, set its `start` in `src/data/tests.mjs` to the day after it goes live.
- 2026-12-28: daily numbers (pull request 26), this log and the new guide order (27), T1 (28) and T2 (29) all merged on Harry's word. A T1 farm page and the T2 Florida and Texas pages were checked live the same day. Both tests count from December 29.
- 2026-12-28: starting rankings, Google data for December 22 to 25. T1 new pages: 255 impressions, 3 clicks, position 9.5. T1 old pages: 268 impressions, 4 clicks, position 9.4. T1 shared names: 101 impressions, 0 clicks, position 8.4. T2 Florida: 10 impressions, position 55.5. T2 Texas: 12 impressions, position 41.1. T2 other states: 13 impressions, 2 clicks, position 20.0.
- 2026-12-29: Harry approved T4 ("Build raw milk pages"). Eight states built from their own law and agency pages. Not confirmed, and said on the pages: the text of California's code (the state site refused; the page rests on agency summaries), Ohio's agriculture department's view of herdshares, and whether an older Colorado rule on shares is still in force. Five of the eight states have no raw milk farm in the directory yet; leads added.
- 2026-12-29: the daily numbers had not started by 8:43 am Pacific, because GitHub runs scheduled jobs here about six hours late. Run by hand, and moved four hours earlier (pull request 30).
- 2026-12-29: T4 merged (pull request 31) and live the same day. All eight pages opened live on desktop, Illinois and Connecticut at phone width too, and the links from the Ohio dairy page and the 50-state guide work. The test counts from December 30. The law recheck dates are in `data/raw-milk-states.json`: Ohio January 4, Illinois January 18, the other six February 22.
- 2026-12-29: Harry approved T5 ("Yes, tell Bing"). The first notice holds the eight raw milk pages; later ones hold whatever changed.
- 2026-12-29: T5 live (pull requests 32 and 33). Bing answered 202 (received, key still to be checked) to the eight raw milk pages at 10:54 am Pacific and 200 (accepted) when they went out again at 11:06 am. The test counts from December 30.
- 2026-12-29: guides with the same date swapped places between builds, so the home page and the guides list were sent to Bing without a real change. Fixed the order (pull request 34).
- 2027-01-01: Harry asked for neutral averages in place of farms' own prices ("You make the right decision and implement it"). One price page (T6) built from the half cow guide, and the Florida and Texas pages switched to averages, so T2 starts again.
- 2027-01-01: T6 and the new T2 pages live (pull request 35), checked live on desktop and at phone width, and accepted by Bing the same day. January's averages rest on 124 farms in 45 states. In testing, some shops answered in the currency of the computer's country, so the reader now asks as a US visitor and skips any shop that answers in another currency. The first scheduled run is January 2; it adds to January's figures.
- 2027-01-01: Harry: "Recheck them Monday, but make sure readers know this is just guidance and they should visit the sellers page for any updates." Every page that shows a price now says so near the top, with the day sellers' prices were last read. The T2 and T6 pages got the note before those tests began on January 2. The Compliance agent rechecks 42 seller pages on the first Monday of each month, from January 4. The T6 page gains its chart when February is read; note that date here.
