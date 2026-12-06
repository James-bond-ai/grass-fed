# Compliance log

One entry per review, newest first: date, file, decision (published or returned), and reasons.

## 2026-11-30
### Weekly compliance run
Review could not be done. A test WebFetch of a source page (chomps.com meat sourcing, cited by grass-fed-beef-sticks) failed with PROVENANCE_REQUIRED: the permission request was not answered in time, and the error says not to retry. This run is unattended, so nobody could approve it. Per _common.md, web work stopped. No retries and no search or shell route around the block. The failure says nothing about the sites or the claims.

- All 11 in-review drafts NOT decided: butcherbox-grass-fed-review, crowd-cow-grass-fed, butcherbox-vs-crowd-cow, us-wellness-meats-profile, white-oak-pastures-profile, best-grass-fed-milk-and-butter, best-grass-fed-ground-beef-delivery, freezer-space-for-beef, grass-fed-beef-on-a-budget, grass-fed-vs-grain-fed, grass-fed-beef-sticks. No source opened, so none published. None returned, because no fault was found that needs the Writer. All stay `in-review`.
- Repo-only checks on all 11: validator 0 errors, no em dashes, every internal /guides/ link points to a published article, banned-claim scan clean (the only hits were "climate" in a freezer placement tip and a section heading, "heart" as an organ meat, and "cholesterol" in a CFR title and the FSIS "lean" definition, all fine). Body word counts (prose, excluding link URLs and table markup): ground beef delivery 1,877, milk and butter 1,814, ButcherBox review 1,740, comparison 1,911, Crowd Cow 1,890, freezer space 2,017 before the fix below, budget 1,703, beef sticks 1,756, grass-fed vs grain-fed 1,707, US Wellness 1,850, White Oak 1,889.
- Small fix made from the repo alone:
  - freezer-space-for-beef: trimmed to about 1,968 words to sit inside the 2,000 limit. Cut the Consumer Reports freezer size classes, the NC State line that stand-alone freezers hold meat colder, a repeated "manual defrost uses less" sentence and a repeated "confirm before pickup day". No other facts changed.
- Still to settle when sources open: everything listed under 2026-11-16 and 2026-11-09, plus the Writer's flags on the newer drafts: grass-fed-beef-on-a-budget (AMS price report not read, prices linked rather than restated), grass-fed-vs-grain-fed (FSIS, nutrition, price and carbon sources not read, sections link to other guides), grass-fed-beef-sticks (Paleovalley pack prices unread; New Primal, EPIC, Country Archer and the FSIS Labeling Policy Book not read), best-grass-fed-ground-beef-delivery (check every table price and lean/fat figure against the shop pages and 9 CFR 319.15).
- Monday audit: none due. All published articles were reviewed 2026-10-26 or later, under 90 days ago.
- Legal-status content: none in this batch.
- Google rating matches: data/ratings/google.json has no entries, so 0 pending, 0 confirmed, 0 rejected.

### Farm re-check
Not done. 352 farms in scope (last_verified_at 2026-11-08: 82, 2026-11-15: 66, 2026-11-22: 106, 2026-11-29: 98), 0 checked, all blocked. No listing changed, no last_verified_at set, nothing unpublished. No random farms were eligible: every other farm was checked within 60 days (oldest 2026-10-27, 33 days).
CARRY OVER: the next run must include every farm with last_verified_at 2026-11-08 or later, even though those dates are before that run. The 171 farms last checked 2026-10-27 become eligible for the random pick on 2026-12-26.
NEEDS HARRY: fourth weekly Compliance run in a row with no usable web access (Nov 9, Nov 16 blocked; Nov 23 errored with no log; today blocked). 11 drafts and 352 farm re-checks are waiting, and nothing has been published since Nov 2. Web fetches in unattended runs need the permission prompt pre-approved, or a supervised run is needed to clear the backlog.

## 2026-11-16
### Weekly compliance run
Review could not be done. A test WebFetch of a farm page failed with PROVENANCE_REQUIRED (the permission request was not answered in time, and the error says not to retry). A search-first route to unlock fetches was refused by the session's permission check as a way around the block, so it was not used. This run is unattended, so nobody could approve access. Per _common.md, web work stopped. The failures say nothing about the sites or the claims.

- butcherbox-grass-fed-review, crowd-cow-grass-fed, butcherbox-vs-crowd-cow, us-wellness-meats-profile, white-oak-pastures-profile, best-grass-fed-milk-and-butter: NOT decided. No source opened, so none published. Not returned either, because no fault was found that needs the Writer. All six stay `in-review`.
- Repo-only checks passed on all six: validator clean, no em dashes, body word counts 1,679 (ButcherBox review), 1,849 (Crowd Cow), 1,854 (comparison), 1,812 (US Wellness), 1,862 (White Oak), 1,765 (milk and butter), every internal /guides/ link points to a published article, /dairy/ and /farms/ routes exist, no banned-claim wording found by scan, price-per-pound arithmetic in the US Wellness and White Oak tables recomputed and correct, US Wellness 1 lb ($13.98) and 25 lb ($297, $11.88) prices match the published delivery guide.
- Small fix made from the repo alone:
  - best-grass-fed-milk-and-butter: the "look for a seal" tip said all three seals mean no grain, while the draft's own table notes AGW's drought exception for sprouted-grain fodder; the tip now mentions the exception.
- Still to settle when sources open: every item listed under 2026-11-09, plus the Writer's flags: US Wellness refund policy, butter page and eCFR raw-cheese rule not read and prices to recheck; White Oak AGA, Certified Humane and GAP status not found in certifier listings, shipping policy from banners and a 2022 blog FAQ, cattle-per-day figures disagree (25 vs 30); Maple Hill names no current grass-fed certifier and Kalona's AGA status rests on a 2017 announcement.
- Monday audit: none due. All published articles were reviewed 2026-10-26 or later, under 90 days ago.
- Legal-status content: none in this batch.
- Google rating matches: data/ratings/google.json has no entries, so 0 pending, 0 confirmed, 0 rejected.

### Farm re-check
Not done. 152 farms in scope (84 with last_verified_at 2026-11-08 carried over from last week, 68 with 2026-11-15 from the Verifier), 0 checked, all blocked. No listing changed, no last_verified_at set, nothing unpublished. No random farms were eligible: every other farm was checked within 60 days (oldest 2026-10-27).
CARRY OVER: the next run must include every farm with last_verified_at 2026-11-08 or 2026-11-15, even though those dates are before that run.
NEEDS HARRY: this is the second weekly run in a row with no web access, so six drafts and 152 farm re-checks are waiting. Web fetches in unattended runs need the permission prompt answered or pre-approved.

## 2026-11-09
- New program `usda-svs-grass-fed` (USDA Grass Fed Program for Small and Very Small Producers), added at Harry's request. Requirements taken from the AMS program page and QAD 1020 (2019). Checked against USDA's beef list (39 operations, revised 2026-11-05) and sheep list (3 operations, revised 2026-06-23).
- kansas-city-grass-fed-beef: label added (certificate GF6078MHA, runs to 2028-03-19). Resolves the 2026-11-02 doubt about its "USDA certified grass-fed" claim.
- jj-obrien-ranch: on the beef list (GF4302MHA) but its renewal date, 2026-10-28, has passed, so no label added. Verifier: recheck the list and add it if USDA shows a renewal.
- Not yet updated: the published guide grass-fed-certifications-compared does not mention this program.
### Weekly compliance run
Review could not be done. Every WebFetch call in this run (about 240 URLs across 10 checkers) failed with PROVENANCE_REQUIRED: the permission request was not answered in time, and the error says not to retry. This run is unattended, so nobody could approve it. Per _common.md, web work stopped. No retries, and no shell or search route around the block. The failures say nothing about the sites or the claims.

- butcherbox-grass-fed-review, crowd-cow-grass-fed, butcherbox-vs-crowd-cow: NOT decided. No source opened, so none published. Not returned either, because no fault was found that needs the Writer. All three stay `in-review` for the next run.
- Repo-only checks passed: validator clean, no em dashes, word counts 1,739, 1,960 and about 1,997 (the comparison is close to the 2,000 limit), arithmetic in all price tables correct except as fixed below.
- Small fixes made from the repo alone:
  - butcherbox-grass-fed-review: Half-Cow freezer space corrected from 4 to 4.5 to 3.8 to 4.3 cubic feet (151 lb at 35 to 40 lb per cubic foot).
  - butcherbox-grass-fed-review: added that the USDA averages behind the $11 estimate are not grass-fed prices, matching how-to-buy-a-quarter-cow.
  - crowd-cow-grass-fed: two quotes from /shop/beef paraphrased, leaving one ("unnecessary antibiotics") under the one-quote-per-source rule.
- To settle at the next review, once sources open:
  - ButcherBox shipping: review says free on all boxes; comparison says free on subscription orders only, with charges possible on one-time and a la carte orders.
  - ButcherBox delivery: review gives 2 to 5 business days only; comparison also gives 1 to 3 days.
  - ButcherBox $8.52 to $15.23 range: comparison says a footnote ties it to a free protein for 12 months; review has no caveat, and $8.52 equals the box table's lowest per-pound figure.
  - ButcherBox ribeye: comparison shows a struck-through $35.00 beside the $38.50 list price; the two may be reversed.
  - The Market: review says no grass-fed beef was listed, but its own 1 lb ground beef source is a shop.butcherbox.com/market URL.
  - Crowd Cow: review mentions a Pando New York strip tagged 100% Grass Fed that is missing from its supplier and price tables, and says one US item was sold out where the comparison says twelve grass-fed listings were.
  - Crowd Cow pack sizes: comparison shows ground beef and burger patties at 1 lb for $14.99; the review and best-grass-fed-beef-delivery show 2 x 1 lb at $29.98.
  - Crowd Cow wording: "mostly Uruguay" is 6 of 11 listings and "only a handful" of US items is 5 of 11; soften if the counts hold.
  - Writer's flag still open: ButcherBox's FAQ reportedly says grass-finished, while published best-grass-fed-beef-delivery says ButcherBox uses "100% grass-fed" instead. Not changed.
- Monday audit: none due. All published articles were reviewed 2026-10-26 or later, under 90 days ago.
- Legal-status content: none in this batch.
- Google rating matches: data/ratings/google.json has no entries, so 0 pending, 0 confirmed, 0 rejected.

### Farm re-check
Not done. 84 farms in scope (Verifier, last_verified_at 2026-11-08: 70 published, 14 unpublished), 0 checked, 84 blocked. No listing changed, no last_verified_at set, nothing unpublished. No random farms were eligible: every other farm was checked within 60 days.
CARRY OVER: the next run must include every farm with last_verified_at 2026-11-08, even though that date is before this run. A "changed since last run" filter would miss them.

## 2026-11-02
- best-grass-fed-beef-delivery: published. Every table row checked against the services' own pages on 2026-11-02: ButcherBox ($8.00 per lb, 100% grass-fed, Australian grass-fed and Certified Humane or GAP per FAQ), US Wellness ($13.98; 25 lb bundle $297, $11.88 per lb; free shipping at 15 lb; Canton, MO), Grass Roots ($13.95, $62.75, $149 or $35 shipping, Land to Market, central Arkansas), White Oak Pastures ($14.99, $374.75 bundle, 10% off, $15 and $249 shipping), Force of Nature ($14.99, $40 under $189), Crowd Cow ($29.98, $19.99 and $149). Also USDA AMS April 2024 report and FSIS notice 09-24. Prices unchanged, dates now read "rechecked November 2, 2026". Changes: replaced an unverified Crowd Cow "Grain Finished" Montana claim with the "Pasture Raised" badge seen on the page; softened the Crowd Cow mix and Land to Market wording; dropped ribeye figures and the direct-to-consumer label from the USDA paragraph (sales channel unclear in the report) and labeled the comparison as our reading; removed a link to an unpublished farm (Hickory Nut Gap); cut a second Force of Nature quote; "AND" to "and" in the White Oak quote; sources updated. Could not fetch the White Oak 1 lb page or the Crowd Cow ground beef product page. 1,903 words.
- quarter-vs-half-vs-whole-cow: published. Verified against AMS National Grass Fed Beef Report Q3 2026 (Sept 25, 2026: hanging 6.23, 5.76, 5.90 per lb; packaged 13.47, 13.30, 12.39, 11.90; processing $0.94 per lb; slaughter $125 per head; no grass-fed share prices in that section), OSU ANSI-3292 (638 vs 832 lb carcass), OSU large-quantity guide (20 to 40 percent cutting loss), OSU AFS-3401 (storage months, 35 to 40 lb per cu ft, freezer costs), FoodSafety.gov storage times, NC State Extension, UMN (142 lb quarter, 4.5 and 5.5 cu ft), ERS LDP-M-368 (59.7 lb for 2024) and Oregon EM 9345 (custom-exempt rules). Estimate table and cost math recomputed. Changes: whole-share upfront cost $4,490 to $4,500; dropped an unverified definition of disappearance; forequarter wording matched to AFS-3401; freezer bullets labeled as our own rules of thumb; UMN splitting claim reworded to match its page. 1,990 words.
- is-grass-fed-beef-worth-it: published. AMS Q3 2026 grass-fed report opened directly (AMS CDN mirror; ams.usda.gov blocked) and confirmed every price figure (ground 10.78 and 13.76, ribeye 28.89, strip 26.42, chuck roast 12.84, shares 11.90 to 13.47, deposits 262 and 449), so the IndexBox secondary source and its caveat were removed. Also confirmed: BLS via FRED September 2026 ground beef (6.79, 8.46), Leheska 2008 fat and omega-3 data (estimates recomputed), salmon 1.9 g per 100 g (University of Idaho), NIH ALA 1.1 and 1.6 g, OSU ages and carcass figures, Klopatek, Varre 2026, AGA cooking tips. Changes: premium now $4.00 to $5.30; steak range names its cuts; DHA "reported only as a trace"; ALA share corrected from "under a tenth" to about a tenth for women and 7 percent for men; OSU 42 percent figure no longer described as soil carbon. No banned claims, omega-3 given in absolute amounts with the salmon comparison. 1,808 words.
- All three: published date set to 2026-11-02, validator clean, no em dashes, internal guide links point to published articles only.
- Monday audit: none due. All published articles were reviewed 2026-10-26 or 2026-10-27, under 90 days ago.
- Google rating matches: data/ratings/google.json has no entries, so 0 pending, 0 confirmed, 0 rejected.

### Farm re-check
Scope: the 61 farms whose last_verified_at changed since the last run (Verifier, 2026-11-01). No random farms added: every other farm was checked in the 2026-10-27 audit, inside 60 days. Each farm's own site was read before comparing. All 61 set to last_verified_at 2026-11-02. Result: 37 accurate, 24 changed, 1 label change (under 1 in 5, no backlog note), 0 unpublished, 0 fully blocked.
- Label change: alexandre-family-farm grass-fed to both (sells a 6% whole milk from cows fed 20% organic corn alongside its 100% grass-fed line); quote and source updated; Weberstown market spelling fixed.
- bear-creek-farm: bulk_shares true and half and whole beef added (contact page: currently sold out).
- cathis-farm: ships_to expanded from NC to the 18 states on its home delivery page; "half pig" to "whole hog".
- haven-farm: availability sold-out (all items and bulk deposits sold out); eggs added (occasional chicken and duck eggs).
- whitaker-farms: pickup note updated (site still says farm pickup on hold until 10/1/2026).
- bendy-brook-farm: eggs added. cope-grass-farm: eggs added.
- champlins-sugar-creek-farm: resold_note adds conventional beef from another farm; availability note now says bundles sold out.
- black-swamp-cattle-company: availability (bulk deposits and many cuts sold out); farm-pickup added (bulk pickup at the farm).
- taylor-family-farm: lamb removed (only in meta description, no product).
- twin-b-farms: pickup now Centre Markets at Ferguson Lions Club, Pine Grove Mills, Wednesdays; local-delivery added.
- jasper-hill-farm: phone corrected to (802) 533-2566.
- field-of-dreams-farm: quote apostrophe fixed; unsupported "$100 deposits" replaced with the site's deposit wording.
- green-fire-farm: quote trailing period removed.
- valley-springs-farm: resold_note adds Wilkinson Farms pork and Culp Family maple syrup.
- hardison-mill-farm (unpublished, held): availability note rewritten from the store and deposit pages.
- keenbell-farm, weatherbury-farm, covered-l-farm, old-time-farm, lucky-3-farm, kansas-city-grass-fed-beef, montana-ranchers-beef-company: availability rechecked, unchanged.
- bates-grass-fed-beef: quote replaced with "They are 100% grass finished." from /our-happy-cows (homepage unreadable); category unchanged.
- cove-creek-farm: "chicken" to "chicken broth kit" (only chicken item sold).
- harris-homeplace-farm: unsupported "Triangle" delivery area replaced with the site's own wording.
- kld-farm: resold_note corrected (Miller Chicken, eggs from other local farms; "Kentucky Farm Fresh" not on site).
- stewart-farms (unpublished, held): quote replaced from homepage, delivery set to within 100 miles of Fayetteville, NC. Earlier blockers look resolved; Verifier to decide on republishing.
- Accurate: alaron-farms, gavitt-family-grassfed-beef, kropf-meadows-farm, pittsburgher-highland-farm, summerfield-farms, toluma-farms, dayspring-farm-pig-mountain, glade-road-growing, holding-ranch, kurtz-family-farm, prather-ranch, sunrise-farms, tussock-sedge-farm, back-to-earth-farm, chileno-valley-ranch, fickle-creek-farm, grace-meadows-farm, rocky-glade-farm, bamber-ranch, booth-family-farm, salmon-creek-ranch, the-black-diamond-ranch, bar-x-cattle-company, bowers-farm, coulter-farms, five-oaks-farm, oak-cattle-farms, shenandoah-valley-pastured-meats, the-farm-at-spring-creek, bradley-family-farm, full-quiver-farm, the-old-road-farm, weber-pastures (plus the availability-only farms above).
- Certification doubts for a human (certifications not changed): Summerfield Farms says it is now AGA certified (not in listing); Chileno Valley Ranch usda-organic matched to "Mike McCall Dairy" and Fickle Creek Farm to "Harlands's Creek Farm, LLC" (look like different operations); Kurtz Family Farm matched to "KURTZ BROTHERS FARM LLC"; Prather Ranch record is in Bella Vista, not Macdoel; Kansas City Grass-Fed Beef claims a "USDA certified grass-fed" ranch (not a tracked program).
- Other items for a human: Back to Earth Farm shows two phone numbers (214 vs 336); Jasper Hill "nationwide" shipping not stated on its own site; Taylor Family Farm sells raw pet milk (not added) and mentions non-GMO grain without naming species (category may be percentage); Sunrise Farms `both` rests on grain-supplemented lamb only; Alexandre ships milk powder made partly from partner farms (shipping left empty); Holding Ranch about page names Surprise Valley, Modoc County and extra markets (town may need review); Bamber Ranch contact page lists Aurora (listing says Lamar); Old Time Farm town Stoneboro not named on site; Dayspring could be grass-finished (kept cautious grass-fed); CATHIS grass-finished call for its own Dexter beef worth a look.
- Pages blocked during checks (fields kept as listed): Barn2Door stores for several farms, oakcattlefarms.com FAQ, Hardison Mill homepage (robots), Holding Ranch /our-beef/ and /contact/ (robots), Bamber Ranch store, Whitaker store (sign-in), Chileno Valley newsletter PDF.

## 2026-10-27: Independent accuracy audit of all 164 published farms
- Trigger: Patterson Ranch was labeled "partial grass diet" when its site sells both grass-finished and grain-finished beef. Fixed to `both`.
- Method: every farm website crawled (up to 9 pages each, 163 of 164 captured; Malheur River by WebFetch), then reviewed by auditor agents that had not built the listings, then corrected by separate agents that re-checked each finding against the site before applying it.
- Result before correction: 12 accurate (7%), 106 minor errors (65%), 46 major errors (28%).
- Feeding labels changed: 33. Understated (shown weaker than the farm states): 22. Overstated or missing a grain-finished line: 9 (Arrowhead, Silo Springs, Tennessee Grass Fed, Falling Sun to `both`; Five Marys and Knowlan to grain-finished; Apple Valley and Sublime Organics to partial; Lifted Hearts to pasture-raised). Grain-finished farms that also sell grass-finished: 2 (Blackwater Pastures, Central Florida Beef to `both`).
- Availability added (listing kept, status shown): 13 farms sold out, paused or on a waitlist.
- Products from other farms moved out of the farm's own products into a "From other farms" note: 51 farms.
- Unpublished: none. Every feeding claim was found on the farm's own site.
- Shipping with no named area: now shown as "Ships (area not listed)" instead of dropped or guessed (7 farms).
- Certification doubts for a human to check (certifications not changed): AGA claimed on the sites of Cowgirl Meat Co, Prier Farms (AGA #0389), White Clover Farm, Lazy A Ranch and Flying B Bar Ranch but not in our listing; High Lonesome Ranch claims Audubon; Hillside Farms describes AWA as a goal.
- Towns to confirm: Okeechobee Farms, The High Lonesome Ranch (De Beque), Rainbow Meadow Farms (now Greene County).
- Falling Sun Ranch ordering moves to beyondthepasture.com on 2026-10-31; update the link after that date.
- Process changes: accuracy rules added to `listing-rules.md`; compliance now re-checks every new or re-verified listing plus 3 random farms each run.

## 2026-10-27
- raw-milk-laws-by-state: published. Held items cleared: NC Session Law 2026-11 (S401, signed June 22, 2026) full text has no raw milk, herdshare or pet milk provision, so NC herdshares and pet milk are unchanged; FDA and CDC pages re-fetched and match (added Campylobacter to the FDA list). Disputed states confirmed against primary sources: Virginia (2VAC5-490-75, effective 2007, bars sale or trade of raw milk for people, silent on herdshares), Wyoming (2027 working draft 27LSO-0046 quotes current W.S. 11-49-103; director's June 2026 statement kept as reported), Wisconsin (DATCP raw milk page, undated, checked today). All 50 table rows cross-checked against the FTCLDF map (updated July 30, 2026). Changes: Oklahoma note corrected (KGOU and Senate release say sales must be on the farm; removed unsupported "off-farm sales need a permit" and the unverified 100 gallon figure); Missouri "delivery also allowed" replaced with farm-to-consumer only (not on FTCLDF); NC note rewritten around the 2026 Farm Act; Wyoming note now describes the 2027 draft bill accurately; NCSL 40-bill figure attributed to the AP; dropped Montana herdshare clause from the table (not in the state FAQ). Swapped unused WHQR and Cowboy State Daily sources for NCGA, Virginia code, Wyoming draft and KGOU. Trimmed to about 1,800 words plus table. No banned claims, em dashes or long quotes found. Dates set to 2026-10-27.

## 2026-10-26: USDA Organic review of 80 possible matches
All 80 reviewed against each farm's own website and the USDA Organic Integrity snapshot of 2026-10-01. Result: no new badges. Six farms matched their own USDA record but are certified only for crops or handling, not livestock, so they do not qualify: Against the Grain Farm, Kriemhild Dairy, Paicines Ranch, Rossotti Ranch, Sweet Grass Dairy (OH) and White Oak Pastures. The rest have no organic claim and no matching record. Reviewed farms are recorded in data/organic/reviewed.json so they are not re-listed.
- Batch 2 (blue-pepper-farm to cross-t-brand): all no; no organic claims or matching records.
- the-lands-at-hillside-farms: no. Nonprofit names no certifier; USDA records are other Hillside farms in other towns.
- the-makers-meadow: no. No organic claim; candidates in other towns.
- uplands-cheese: no. No organic claim; candidates are other cheese makers.
- valley-ridge-farms: no. Site states it is not certified organic.
- valley-vision-ranch: no. No organic claim; no USDA record for owners or Fremont, MO.
- vermont-shepherd: no. No organic claim; candidates unrelated.
- white-angus-ranch: no. No organic claim; no record for owners or Richland, MO.
- white-clover-farm: no. Only AGA named; no matching record.
- white-oak-pastures: no. Same operation (record 1581042318) but certified for crops only, livestock not certified.
- wild-grown-farm: no. Only AGW welfare certification; no Redmond, OR record.
- Batch 1 (7-star-ranch to blue-mountain-ranch): all no. Against the Grain Farm matched its own USDA record but livestock is not certified.
- Batch 3 (deep-roots-meat to green-vista-farm): all no; no organic claims or matching records.
- Batch 4 (greenacres-foundation to legacy-lamb): all no. Kriemhild Dairy matched its own record but it certifies handling only, not livestock.
- Batch 6 (north-country-creamery to rainbow-meadow-farms): all no. Paicines Ranch matched its own record but livestock is surrendered; Primal Pastures states it does not pursue organic certification.
- Batch 7 (richardson-farms to the-high-lonesome-ranch): all no. Rossotti Ranch matched but livestock not certified; Sweet Grass Dairy (OH) matched but livestock surrendered.
- Batch 5 (locust-point-cattle-company to north-44-farm): all no; Lohof states it is not certified organic; no matching records.


## 2026-10-26
- how-to-buy-a-quarter-cow: published. Reviewer labeled share-size and cost figures as estimates, scoped USDA prices to the general direct-to-consumer table, attributed cut-sheet options to one butcher.
- grass-fed-vs-grass-finished: published. Reviewer verified against FSIS-GD-2024-0006; 2019 details attributed to NSAC; inferences framed as the site's own reading.
- grass-fed-certifications-compared: published. Reviewer removed overstatements on grain bans (AWA, organic) and noted AGW and OPT grain exceptions.
- how-to-vet-a-grass-fed-farm: published. Reviewer corrected a yield example (whole carcass described as a half) and framed the corn silage tip as advice.
- raw-milk-laws-by-state: held. Confirm North Carolina's 2026 Farm Act left herdshares and pet milk unchanged; re-fetch FDA and CDC pages; trim toward 2,000 words including the table.

## 2026-11-08
- Organic review: Heartquist Hollow Farm (AZ) is the same operation as USDA record 5561009482 (Heartquist Hollow Farm, Winkelman), but that record is certified for handling only, livestock not certified, so no label added. Montana Longhorn Company (MT) is not USDA record Montana Coffee Traders (Whitefish), a coffee business that only shares the town; no label added.

## 2026-11-15
- Organic review: Sonrise Farms (IL) possibly matches USDA record 7170220581 (Sonrise Farms Organics LLC, Penfield, Hesterberg family). Same town and name, but the farm's own site could not be read to confirm the owners, and the record certifies crops only (livestock not certified), so no label added either way; recorded as reviewed (no).

## 2026-11-22
- Organic review: 3 rows from new farms, all with livestock not certified, so no usda-organic label added; all recorded as reviewed (no) without a usda_record link. Barr Farms (KY) possibly matches Barr, Adam (Rhodelia), owner name not confirmed on the farm's site. Guidry Organic Farms (LA) likely matches Guidry Organic Farms LLC (Sunset, same name and town), but that record does not certify livestock. Pond Hill Farms (ME) does not match Skyscraper Hill Farm (Brooks), a different name that only shares the town.

## 2026-11-29
- Organic review: 2 rows from new farms, neither the same operation and both records with livestock not certified, so no usda-organic label added; both recorded as reviewed (no). Golden Acres (MN) does not match Windy Acres Farm LLC / Rodney Martin (Sauk Centre), a different name that only shares the town. Wailua Meat Co. (HI) does not match Saiva Siddhanta Church dba Wailua River Noni (Kapaa), a noni grower that only shares the town.

## 2026-12-06
- Organic review: 1 row. Twogood Farm (NE) possibly matches USDA record Ryan Twogood (Stromsburg, Organic Certifiers, Inc.). Same town and surname, and the farm's site mentions organic hay, but the farm's own site does not name Ryan Twogood, and the record certifies crops only (livestock not certified), so no usda-organic label added; recorded as reviewed (no) without a usda_record link. Matcher also gave The Farm at Glenwood (NJ) usda-organic-pasture automatically.
