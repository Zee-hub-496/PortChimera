# Maritime intelligence data sources

Checked on 2026-11-28 by web search only. The agent sandbox cannot call these services, so **no response below has been fetched live**. Each item says what was found and what still has to be verified from the owner's machine or from Render. Content here is paraphrased from the cited pages.

## GDELT DOC 2.0 (news discovery)

- Free, no API key. Endpoint `https://api.gdeltproject.org/api/v2/doc/doc`. Article list mode returns JSON with an `articles` array. Sources: [GDELT DOC 2.0 introduction](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/), [a third-party summary of verified parameters](https://apify.com/vhsgreed/news-monitor-gdelt-fresh), [a client library README](https://github.com/alex9smith/gdelt-doc-api/blob/main/README.md).
- Parameters to use: `query`, `mode=ArtList`, `format=json`, `sort=DateDesc`, `maxrecords`, `timespan`. One third-party page reports a cap of 75 records per request and another mentions 250; we use **at most 75** to be safe.
- Article fields reported: `url`, `title`, `seendate`, `domain`, `language`, `sourcecountry`, `socialimage`. There is **no summary field**, so the event summary stays empty and the interface says "no summary provided by the source". Any AI summary must be labeled as AI-generated and is never shown as official.
- The search window covers about the most recent three months.
- **Measured on 2026-11-28 from the owner's Windows machine (Node 24):** answers took 12 to 15 seconds each, even when GDELT only refused the request with a plain-text "Please limit requests to one every 5 seconds" page. Requests spaced 5.3 seconds apart were still refused about half the time. Some connections hit Node's 10-second connect limit (`UND_ERR_CONNECT_TIMEOUT`). Plain `curl` connected in 0.3 to 1 second, so the delay is GDELT's response time, not the owner's network. One of three searches returned 75 articles (37 KB). Consequence: the API never makes a visitor wait for GDELT when it has a cache or a saved snapshot, uses 40 second timeouts and 10 second gaps, and refreshes in the background.
- Not yet verified live from Render: whether GDELT behaves better from there.
- Earlier note, rate limits (none documented that we found; keep the 15-minute cache and one request per topic), the exact `seendate` format (expected `YYYYMMDDTHHMMSSZ`, the parser also rejects anything else), and occasional non-JSON error bodies (the client must treat them as a failure).

### Saved snapshot (fallback)

`apps/api/data/news-snapshot.json` holds a real GDELT result saved by `npm run snapshot:news`. It is shown only when no live cache exists, always labelled "Showing a saved snapshot" with its date, and is replaced as soon as a live search succeeds. The file is validated like any input (bad items dropped, text cleaned, source class recomputed from the URL). It contains only headlines, links, dates and source names. Without the file the page simply has no fallback.

### How the news stays current

1. **On visits (about every 15 minutes at most).** When a signed-in user opens World Monitor or Shipment Exposure and the cached list is older than 15 minutes, the API refreshes from GDELT in the background and answers at once with what it has. The free Render service sleeps and has no background worker, so there is no timer: freshness depends on use.
2. **Daily snapshot.** `.github/workflows/news-snapshot.yml` runs `npm run snapshot:news` every day at 05:30 UTC and commits `apps/api/data/news-snapshot.json` when it changed, which redeploys the API. It runs from the default branch, so it starts after the merge to `main`. It can also be started by hand from the GitHub Actions tab. Status: written, NOT TESTED (GitHub Actions cannot run from a feature branch).
3. **By hand.** `npm run snapshot:news`, then commit the file. Do this on Dec 3 before the demo so the saved date is recent.

If GDELT gives nothing usable, the job fails and the old snapshot stays. The page always shows the date of the data and says when it is a saved snapshot.

## UKMTO (official maritime security reports)

- The site publishes recent incidents as a web page at https://www.ukmto.org/recent-incidents. We found **no official RSS feed or API**; a third-party feed builder says the same ([Feeder](https://feeder.co/discover/74a4414022/ukmto-org-recent-incidents)).
- Decision: **do not scrape**. World Monitor shows UKMTO as a linked official source panel. A UKMTO page can still appear as an `OFFICIAL_SOURCE` event when GDELT returns an article on `ukmto.org`.
- To check later: whether UKMTO publishes machine-readable data on request or a documented endpoint.

## MARAD U.S. Maritime Advisories

- Advisories are on https://www.maritime.dot.gov/msci-advisories and alerts on https://www.maritime.dot.gov/msci-alerts. Distribution is by email subscription ([subscription page](https://www.maritime.dot.gov/msci/us-maritime-alerts-and-advisories-subscriptions)). We found **no JSON API**. They are U.S. government products published through MARAD ([MARAD overview](https://www.maritime.dot.gov/msci/2019-009-global-overview-us-maritime-advisory-system)).
- Decision: same as UKMTO. Linked official panel, no scraping.
- To check later: whether the advisories page exposes an RSS link in its HTML head.

## IMO

- https://www.imo.org/ is on the official-domain list for classification only. No feed integration is planned.

## EIA Open Data (Brent crude)

- API v2. Brent spot is series `RBRTE` under route `petroleum/pri/spt`; request `https://api.eia.gov/v2/petroleum/pri/spt/data/` with `frequency=daily`, `data[]=value`, `facets[series][]=RBRTE`, sorted by period descending, plus `api_key`. A v1 id such as `PET.RBRTE.D` is reported to resolve at `/v2/seriesid/PET.RBRTE.D`. Sources: [EIA API documentation](https://www.eia.gov/opendata/documentation.php), [a worked example](https://www.oilpriceapi.com/blog/eia-api-python), [EIA Brent table](https://eia.gov/dnav/pet/hist/rbrteD.htm).
- Rows are reported with `period` (date), `series`, `value` (a string) and `units`. The parser accepts strings and numbers and drops anything else.
- Needs a free key from https://www.eia.gov/opendata/, stored only as `EIA_API_KEY` on Render.
- **2026-11-28:** the first run with a real key showed Energy Watch as "not available" (HTTP status not logged at the time). The request now uses the documented `data[0]=value` form, and `npm run probe:eia` prints what EIA answers without showing the key. Result of the probe: see `docs/V2_PLAN.md` session log.
- **Verified live 2026-11-28 (owner, `npm run probe:eia`):** HTTP 200 for both `data[0]=value` and `data[]=value`; rows carry `period` (date), `value` (a string, for example "91.8"), `series` (`RBRTE`), `units` (`$/BBL`) and descriptive fields. The newest row was dated 2026-11-24, so EIA runs several days behind; the stale limit is 10 days. Requests answered in about 0.4 to 2 seconds. The API key arrives in a second email after the verification link, and the verification link's own `activation=` code is NOT the key.
- Not yet verified live: the weekly publishing pattern of the daily series. The first live call must be made with the real key from Render or the owner's machine, and this file updated with what came back.

## What this means for the product

- The only fully automatic news source is GDELT, so every automatic event is a `MEDIA_REPORT` unless its link is on an official domain.
- Official sources are shown as links the user can open. The interface must not suggest UKMTO or MARAD data is being read in real time.
- Because GDELT titles are untrusted text, they are stored and displayed as plain text and never passed to a model as instructions.
