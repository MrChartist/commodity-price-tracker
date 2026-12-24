# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Added
- Seven commodities: LNG (Asia, JKM), European natural gas (TTF), petrol, diesel, thermal coal, uranium and urea. The total is now 40.
- A Geopolitics view of 19 commodities with a note on why each is watched, and the dollar index, US 10-year yield and VIX beside the FX rates.
- Landed cost calculator with sliders for USD/INR, duty and extra costs.
- Table and heat map layouts, 3-month lines on cards, 52-week ranges, and week, month, 3-month and year changes.
- Charts in landed rupees (each day at its own USD/INR rate) and comparison of two commodities.
- Eleven chart styles, a log scale, drawing tools saved on the device, and an expanded chart view.
- A demo clip, a phone gallery and a table of risks and limits in the README.
- Keyboard use of the chart: arrows pan, plus and minus zoom, Enter reads bars one at a time.
- Price alerts stored on the device and checked while the page is open, CSV download, share as image, and links that keep the view, sort and chart.
- `sparks.json` on the `data` branch, a small summary of chart history for the dashboard.
- A longer README with a feature tour, how-to, commodity list, worked example, keyboard shortcuts and link parameters.

### Changed
- Commodity page: price and chart tools share one row, so the chart starts higher. Phones show the landed price in the header, start at 6 months, and have a landscape layout for the expanded chart. The range is remembered.
- Faster on phones: cards off screen are not drawn until needed, the live indicator stops pulsing after a few beats, and the chart library starts loading when a card is touched.
- Charts now use Chartist Lite instead of TradingView Lightweight Charts. It loads only when a chart is opened.
- New dashboard design with motion for number changes, re-sorting, opening a commodity and switching theme. All of it is off when the system asks for reduced motion.
- The docs, about and 404 pages now use the dashboard's header, footer, surfaces and type, with each commodity's colour in the docs tables.
- On phones, gainers and losers sit side by side, and the calculator sentence wraps as "commodity lands at".
- `app.js` is split: the interface is in `ui.js`, history in `history.js`, animation in `motion.js`.
- Iron ore and palm oil now use daily futures settlements instead of typed-in levels.
- Indicative levels for zinc, nickel, lead, tin, lithium and cobalt refreshed, each with its own date and source. Canola oil is unchanged from 2026-06-12.
- Petrol and diesel duty includes a fixed levy per litre.

### Fixed
- On phones the table no longer cuts off the day change.
- The calculator's cost bar is rounded at both ends.
- Lists in the docs and about pages show their bullets.
- Cotton duty exemption extended to 31 December 2026 (Notification 35/2026-Customs).
- Crude palm oil and soybean oil duty reduced from 16.5% to 11%, effective 24 September 2026.
- Charts of contracts quoted in US cents (grains, softs, livestock) showed cents labelled as dollars.
- More contract changes are detected, so a jump between contract months is not shown as a day change.
- A link to a chart could fail with "charting library could not be loaded" because scripts ran out of order.

### Fixed (full project check)
- Accessibility: axe-core reports no violations on any page, in light and dark, at phone and desktop sizes. Fixed AA colour contrast (muted text, links, the LIVE pill, the duty badge, active buttons), accessible names that did not match visible text, skipped heading levels, an unnamed navigation landmark, a keyboard-unreachable FX strip, an unnamed logo link on small screens, and links that relied on colour alone.
- Futures contract rolls: a front-month roll (large gap on a volume spike, seen on Lean Hogs at -10.8%) no longer shows as a day change or as "Top loser". The price is kept and the change is explained in a tooltip.
- Search no longer matches the generic word "Commodity" in category labels, so "co" or "com" does not return every agri card.
- Small screens: the docs and About header fits at 320px, and its buttons meet the 44px touch size on touch devices.
- Raw `&` in the page title is encoded; dead code removed; `security.txt` policy link points to the `master` branch.

### Fixed (final review)
- Opening docs or About no longer overwrites your theme with dark. They follow the system theme and only save a choice you make.
- The service worker serves the app shell network-first, so HTML, JS and CSS from different releases are never mixed. Local data files are never cached.
- The charting library is self-hosted in `vendor/` (Apache-2.0, licence and notice included). The page no longer loads script from a third-party CDN, and charts work offline.
- A contract-roll mismatch between Yahoo's quote and its daily bars (seen on Lean Hogs, showing a false -9.6%) is detected, and the bar series is used.
- One failing data source (CFTC or Yahoo) no longer blocks the other from publishing.
- Clear status when there is no data: OFFLINE with an explanation, and a specific message when the price snapshot is unreachable. Indicative levels no longer count as live prices.
- Unknown quote currencies are treated as unavailable instead of being shown unconverted.
- Local dev server binds to localhost only and serves site files only.

### Mobile (iOS)
- Native SF Pro font on Apple devices, Inter elsewhere.
- Touch targets and the 16px search field now follow the input type (`pointer: coarse`), so landscape phones and iPads get 44px targets and no focus zoom.
- Pull to refresh on touch devices; the bottom chart sheet drags closed.
- Phone-number auto-linking disabled so prices are not turned into links; no tap flash; no double-tap zoom delay.
- `theme-color` follows the chosen theme, not only the system theme. In the installed app with the light theme, the status bar sits on a dark strip so its text stays legible (needs checking on a real device).

### Added
- Volume (latest and previous session) in each card's Details, and a volume histogram under every chart.
- Weekly open interest with week-on-week change and managed-money net positioning from the CFTC Commitments of Traders report, for the 23 commodities whose CFTC contract matches the instrument priced. Always dated and labelled weekly. Refreshed by the chart workflow.

### Changed
- Moved hosting from Vercel to GitHub Pages. The site is now fully static and the project is open source for anyone to fork.
- New data pipeline: a GitHub Actions workflow runs about every 5 minutes, fetches Yahoo Finance, gold-api.com spot and FX on the runner, and force-pushes `prices.json` to an orphan `data` branch. A workflow that runs every 6 hours publishes chart history under `charts/` on the same branch. The browser reads `raw.githubusercontent.com` (location set in `config.js`) and reads gold, silver, platinum and palladium spot directly from gold-api.com every 60 seconds. The `/api` endpoints are removed.
- Freshness wording corrected: precious metals spot is about a minute old; everything else and USD/INR can be up to about 5 minutes old, and more when GitHub delays or pauses scheduled runs.
- All URLs, the service worker, the manifest and `404.html` are now relative, so the site works at the root of a domain or at a sub-path such as `owner.github.io/repo/`.
- Screenshots moved from `docs/screenshots` to `assets/screenshots`, so `docs/` no longer clashes with `docs.html` on GitHub Pages.
- Canonical URLs, sitemap and links use `docs.html` and `about.html`.

### Security
- Content Security Policy and referrer policy added as `<meta>` tags, replacing the Vercel headers. `frame-ancestors` cannot be set with a meta tag and is no longer enforced.
- Added `SECURITY.md` and updated `.well-known/security.txt`.

### Added
- `CNAME`, `.nojekyll` and a Dependabot configuration for GitHub Actions.
- README guide: fork and run your own copy.

### Removed
- `vercel.json`.

### Changed (earlier, same release)
- Minimal cards: one headline India landed price, with the full breakdown, notes and source behind a "Details" toggle.
- Removed the duplicate bottom tab bar, the long methodology block, the keyboard legend and the long footer text. Methodology lives in the docs.
- README screenshots retaken from the new design with live data.

### Fixed
- Live data: the public CORS proxies the app depended on had stopped working (403/503/522), so most commodities fell back to stale values. Prices and chart history now come through our own `/api/quotes` and `/api/chart` endpoints, edge-cached for about 15 seconds.
- USD/INR now uses the live Yahoo Finance rate. The previous source updates only once a day.
- Gold, silver, platinum and palladium are priced from live spot (the basis for Indian bullion prices), with the daily change taken from futures. Previously the futures price was used, about 0.8% above spot for gold.
- Day change uses the previous session close, chosen by bar date.
- The service worker no longer caches `/api/` responses.

## [1.1.0]

### Added
- Mr. Chartist branding: official symbol, app-icon tile, favicon and social preview image.
- Progressive Web App support: web manifest, service worker, app icons and offline use.
- SEO and discoverability: meta tags, Open Graph and Twitter cards, `robots.txt`, `sitemap.xml`, `llms.txt`, `humans.txt` and a `404.html` page.
- Watchlist, market summary strip, deep links and share links, and keyboard shortcuts on the dashboard.
- New `about.html` page.
- Project files: `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE`, issue templates and a pull request template.

### Changed
- `docs.html` rewritten. Duty, unit and source tables are now checked against the commodity configuration in `app.js`.
- Docs now include "Data freshness and limitations" and "Disclaimer" sections and a searchable glossary of 34 terms.
- `README.md` refreshed with the current commodity count (33), features and project structure.
- Visual redesign in an Apple-style design language.

### Fixed
- Docs no longer mention the retired Metals.live source.
- Docs now state the real refresh interval (about 60 seconds) and the real USD/INR source (ExchangeRate API with Yahoo Finance fallback).

### Security
- Security headers added in `vercel.json`.

## [1.0.0]

- First release: live import landed prices for precious metals, energy, industrial metals and agri commodities, charts, glossary and documentation hub.
