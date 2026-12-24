<p align="center">
  <img src="brand/mrchartist-symbol.svg" alt="Mr. Chartist symbol" width="72" height="72">
</p>

<h1 align="center">India Commodity Price Tracker</h1>

<p align="center">
  <b>What does it actually cost to bring it into India?</b><br>
  Live import landed prices in rupees for 40 commodities, calculated from international benchmarks,<br>
  the live USD/INR rate and Indian customs duty. Free, open source, no login, no tracking.
</p>

<p align="center">
  <a href="https://commodity.mrchartist.com/"><img src="https://img.shields.io/badge/Live-commodity.mrchartist.com-007AFF?style=flat-square" alt="Live dashboard"></a>
  <img src="https://img.shields.io/badge/Commodities-40-30D158?style=flat-square" alt="40 commodities">
  <img src="https://img.shields.io/badge/Dependencies-0-8E8E93?style=flat-square" alt="Zero dependencies">
  <img src="https://img.shields.io/badge/Hosting-GitHub_Pages-8E8E93?style=flat-square" alt="GitHub Pages">
  <img src="https://img.shields.io/badge/PWA-offline_ready-0A84FF?style=flat-square" alt="PWA">
  <img src="https://img.shields.io/badge/License-MIT-30D158?style=flat-square" alt="MIT licence">
</p>

<p align="center">
  <img src="assets/screenshots/dashboard-dark.png" alt="Dashboard in dark theme with the landed cost calculator, market summary and filters" width="100%">
</p>

<p align="center">
  <img src="assets/screenshots/demo.gif" alt="Short clip: opening gold, then switching to Renko, area, landed rupees, drawing a trend line and comparing with silver" width="100%">
  <br><sub>Fourteen seconds with gold: candles, Renko, landed rupees, a trend line, then a comparison with silver.</sub>
</p>

**Contents:** [What it does](#what-it-does) · [Feature tour](#feature-tour) · [How to use](#how-to-use) · [Commodities](#the-40-commodities) · [Worked example](#worked-example) · [Shortcuts and links](#keyboard-shortcuts-and-links) · [Data](#how-the-data-stays-live) · [Run it locally](#run-it-locally) · [Fork it](#fork-it-and-run-your-own) · [Risks and limits](#risks-and-limits)

---

## What it does

International prices are quoted in dollars, per ounce, barrel or bushel. Indian buyers think in rupees, per gram, kilogram or quintal, after duty. This tracker does that conversion in the open:

```
India landed price = (international price ÷ unit conversion) × USD/INR × (1 + duty) + fixed levy per unit
```

The fixed levy applies only to petrol and diesel. Each card shows one headline rupee price. Open a card for the full breakdown (each step of the calculation, purities, per-kg and per-10g values, contract-lot equivalents), the chart, the duty applied and the data source.

| | |
|---|---|
| **40 commodities** | Precious metals, industrial and battery metals, energy, agri and fertiliser: gold, silver, copper, steel, crude oil, LNG, European gas, petrol, diesel, coal, uranium, wheat, palm oil, urea and more |
| **Geopolitics view** | Groups the 19 commodities that react to wars, sanctions, shipping routes and export limits, with a short note on why each is watched. The dollar index, US 10-year yield and VIX sit beside the FX rates |
| **Landed cost calculator** | Any quantity of any commodity, with sliders to test other USD/INR rates, duties and extra costs |
| **Indian units** | Gold in ₹/g and ₹/10g (24K, 22K, 18K), grains in ₹/quintal, oils and softs in ₹/kg, lumber in ₹/cu ft |
| **Duty aware** | BCD, AIDC and SWS per commodity, including date-based changes (for example cotton) |
| **Volume and open interest** | Latest and previous session volume, weekly open interest with week-on-week change, and managed-money net positioning (CFTC), with a volume histogram on every chart |
| **Honest status** | Every price is labelled Live, Cached, Stale or Indicative, with its real age |
| **Charts** | Eleven styles from candles to Renko and Kagi, from 1 month to the full available range, in dollars or landed rupees, with a log scale, drawing tools, an expanded view and a second commodity to compare |
| **Three layouts** | Cards with 3-month lines, a sortable table with 52-week ranges, and a heat map by day, week, month or year |
| **Watchlist, alerts and export** | Star commodities, set a landed-price alert (checked while the page is open), download CSV, save a price as an image, link straight to any view |
| **Works offline** | Installable as an app; shows the last known prices when you are offline |
| **Clean by design** | Light and dark themes, keyboard friendly (`/` to search, `Esc` to close), accessible, fast on a phone |

## Feature tour

The screenshots use prices fetched on 23 December 2026. They are not current prices, and they are not NSE or MCX data.

### Landed cost calculator

Choose a quantity, unit and commodity. The bar splits the result into goods at world price, customs duty and your own extra costs. The sliders let you test another USD/INR rate, another duty rate, or a percentage for freight, GST or margin. The screenshot shows 100 kg of copper with all three sliders changed, so it is a what-if figure, not the current landed price.

<img src="assets/screenshots/calculator.png" alt="Calculator showing 100 kg of copper with USD/INR 95, duty 7.5% and 18% extra costs" width="100%">

### Cards, table and heat map

The same list has three layouts. Cards carry a 3-month line. The table sorts by any column and shows 52-week ranges. The heat map colours the change over a day, week, month, 3 months or year.

<img src="assets/screenshots/table.png" alt="Table layout with landed price, international price, changes, 52-week range and duty" width="100%">

<img src="assets/screenshots/heatmap.png" alt="Heat map of one-year changes for the commodities in the Geopolitics view" width="100%">

### Commodity page and charts

Opening a commodity shows the chart beside the calculation, performance, volume and open interest, price alerts and sharing.

<img src="assets/screenshots/chart.png" alt="Brent crude candle chart with the price breakdown beside it" width="100%">

Charts use [Chartist Lite](https://github.com/MrChartist/Lite_Charts), Mr. Chartist's own open-source library. Choose **Draw** for trend lines, levels, channels, Fibonacci levels, a ruler and notes. Drawings stay on your device, separately for the dollar and rupee chart.

<img src="assets/screenshots/chart-draw.png" alt="Brent crude chart with a trend line, a marked range and the drawing tools" width="100%">

Renko, line break, Kagi and point and figure charts follow price moves instead of days, so their time axis is not even.

<img src="assets/screenshots/chart-renko.png" alt="Gold as a Renko chart, one brick for every fixed price move" width="100%">

Charts can be drawn in landed rupees. Each day uses its own USD/INR rate and today's duty.

<img src="assets/screenshots/chart-rupee.png" alt="Gold line chart in landed rupees per gram" width="100%">

Compare draws a second commodity as a percentage change from the same start date.

<img src="assets/screenshots/chart-compare.png" alt="Gold and silver compared as percentage change over one year" width="100%">

### On a phone

<table>
  <tr>
    <td width="25%"><img src="assets/screenshots/mobile.png" alt="Dashboard on a phone with the calculator and market summary"></td>
    <td width="25%"><img src="assets/screenshots/mobile-commodity.png" alt="Gold on a phone with its landed price, chart controls and candles"></td>
    <td width="25%"><img src="assets/screenshots/mobile-draw.png" alt="Expanded Brent crude chart in rupees with a trend line and drawing tools"></td>
    <td width="25%"><img src="assets/screenshots/mobile-heatmap.png" alt="Geopolitics heat map of one-year changes on a phone"></td>
  </tr>
  <tr>
    <td align="center"><b>Calculate</b><br>Any quantity, in rupees</td>
    <td align="center"><b>Read</b><br>Landed price first, then the chart</td>
    <td align="center"><b>Draw</b><br>Expanded, with trend lines</td>
    <td align="center"><b>Scan</b><br>Geopolitics heat map</td>
  </tr>
</table>

Tap the chart to read any day. Turn the phone sideways and choose Expand for the widest view. Phones start with 6 months so that candles stay readable. Your range and chart style are remembered.

### Light theme

<img src="assets/screenshots/dashboard-light.png" alt="Dashboard in light theme" width="100%">

### Documentation page

[docs.html](docs.html) has the methodology, the duty matrix, unit conversions and a searchable glossary.

<img src="assets/screenshots/docs.png" alt="Documentation page showing the duty rate matrix" width="100%">

## How to use

1. **Work out a cost.** At the top of the dashboard, type a quantity and pick a unit and commodity. On a phone, press **Change the rate, duty or extra costs** to see the sliders.
2. **Test a what-if.** Move a slider. **Reset to live values** restores the current rate and duty; **Copy result** copies the figure with its break-up.
3. **Find a commodity.** Use the category tabs or the search box, and choose a sort order.
4. **Change the layout.** Pick Cards, Table or Heat map. On wider screens, **Download CSV** saves the current list.
5. **Open a commodity.** Press its card, row or tile. Pick a time range, candles or line, dollars or rupees, and a second commodity to compare.
6. **Keep a watchlist.** Press the star. The list is saved in your browser only.
7. **Set an alert.** On the commodity page, enter a landed price. It is checked at each refresh while the page is open.
8. **Share.** Use **Share price** or **Save as image** on the commodity page.
9. **Install.** Use your browser's install or "Add to Home Screen" option. Offline, the last saved prices are shown and marked as such.

## The 40 commodities

† Indicative level, typed in by hand with its own date. No live price and no chart. **Needs verification.**
‡ No landed price: uranium is imported only by the government, and live cattle import is prohibited.

| Category | Commodities |
|---|---|
| **Precious metals** (4) | Gold, Silver, Platinum, Palladium |
| **Industrial and battery metals** (10) | Copper, Aluminium, Zinc †, Nickel †, Lead †, Tin †, Steel (HRC), Iron Ore, Lithium (Carbonate) †, Cobalt † |
| **Energy** (9) | Crude Oil (WTI), Brent Crude, Natural Gas, LNG (Asia, JKM), Natural Gas (Europe, TTF), Petrol (RBOB), Diesel (ULSD), Thermal Coal (Newcastle) †, Uranium (U3O8) † ‡ |
| **Agri and fertiliser** (17) | Wheat, Corn (Maize), Soybean, Soybean Oil, Sugar, Cotton, Coffee, Cocoa, Rice (Rough), Soybean Meal, Orange Juice, Lumber, Canola Oil †, Palm Oil (CPO), Lean Hogs (Pork), Urea (Fertiliser), Live Cattle ‡ |

## Worked example

Figures as fetched on 23 December 2026 (16:57 UTC), with the duty rates configured in `app.js` on that date. They will differ today. Duty rates **need verification**.

**Gold, 10 g** (spot USD 3,588.71 per troy ounce, USD/INR 92.835, duty 15%):

| Step | Value per gram |
|---|---|
| 3,588.71 ÷ 31.1035 | USD 115.38 |
| × 92.835 | ₹10,711.27 |
| + duty at 15% | ₹1,606.69 |
| Landed | ₹12,317.96 |

For 10 g this is **₹1,23,180**.

**Petrol, 1 litre** (RBOB USD 2.4772 per US gallon, USD/INR 92.835, duty 2.75% plus ₹11.90 per litre):

| Step | Value per litre |
|---|---|
| 2.4772 ÷ 3.785412 | USD 0.6544 |
| × 92.835 | ₹60.75 |
| + duty at 2.75% | ₹1.67 |
| + fixed levy | ₹11.90 |
| Landed | **₹74.32** |

This is a US wholesale benchmark with import duty. It is not the pump price, which includes dealer commission and state VAT.

## Keyboard shortcuts and links

| Key | Action |
|---|---|
| `/` | Go to the search box |
| `Enter` | Open the focused commodity |
| `←` `→` | Previous or next commodity, on the commodity page |
| `Esc` | Close the commodity page; on the dashboard, clear the search |

The address bar keeps your view, so any view can be bookmarked or shared. Parameters go after `#` and are joined with `&`.

| Parameter | Values |
|---|---|
| `cat` | `geo`, `energy`, `precious`, `industrial`, `agri`, `watchlist` (leave out for all) |
| `q` | Search text |
| `sort` | `az`, `gainers`, `losers`, `week`, `month`, `year`, `duty` |
| `view` | `cards`, `table`, `map` |
| `chart` | A commodity key from `app.js`, for example `gold`, `brentcrude`, `lng`, `ttfgas` |

Examples: [`#cat=energy&sort=gainers&view=table`](https://commodity.mrchartist.com/#cat=energy&sort=gainers&view=table) · [`#cat=geo&view=map`](https://commodity.mrchartist.com/#cat=geo&view=map) · [`#chart=gold`](https://commodity.mrchartist.com/#chart=gold)

A watchlist is stored on each device, so a `cat=watchlist` link shows the reader's own list.

## How the data stays live

Yahoo Finance does not allow direct requests from a browser, so a scheduled GitHub Action fetches it and publishes a small static file. Gold, silver, platinum and palladium spot prices are read directly by the browser.

```mermaid
flowchart LR
  A[GitHub Action<br/>scheduled every 5 min] -->|Yahoo Finance, FX| B[(data branch<br/>prices.json)]
  C[GitHub Action<br/>every 6 h] -->|chart history| B
  B -->|raw.githubusercontent.com| D[Your browser]
  E[gold-api.com spot] -->|every 60 s| D
  D --> F[Landed price in ₹<br/>calculated on your device]
```

| Data | Source | How fresh |
|---|---|---|
| Gold, silver, platinum, palladium | gold-api.com spot, read by the browser | About every minute |
| Futures, USD/INR, FX strip | Yahoo Finance via the `data` branch | Scheduled every 5 minutes, but GitHub often runs schedules much less often (hours, on new or quiet repositories). The app shows the real age and flags it Stale after 20 minutes |
| Chart history and volume bars | Yahoo Finance via the `data` branch | Refreshed every 6 hours |
| Open interest, managed-money net | CFTC Commitments of Traders via the `data` branch | Weekly (as of Tuesday, published Friday) |
| LNG (JKM), iron ore, palm oil, urea | Yahoo Finance via the `data` branch | Last daily settlement, shown with its date |
| Nine commodities with no free live feed | Typed-in indicative levels in `app.js` | Each shows its own date (17 to 23 December 2026; canola oil 2026-06-12). **Needs verification** |

The nine indicative commodities (zinc, nickel, lead, tin, lithium, cobalt, thermal coal, uranium, canola oil) are always badged **Indicative**. Their feeds are not freely available, and a stale feed shown as live would be worse than an honest label.

Notes on freshness: GitHub can delay scheduled runs at busy times and on new or quiet repositories (a first measurement here was one run in 13 hours). To keep data fresh, trigger **Update prices** from an external scheduler or press **Run workflow**. Also, GitHub pauses schedules in a repository with no activity for 60 days. The app flags any price older than 20 minutes as Stale.

## Run it locally

Needs Node.js 18 or later. No packages to install.

```bash
git clone https://github.com/MrChartist/commodity-price-tracker.git
cd commodity-price-tracker
npm run dev
```

Open <http://localhost:3000>. The local server generates the same live data files the GitHub Action publishes, so it works without any setup.

## Fork it and run your own

1. **Fork** this repository.
2. In **Settings → Actions → General**, allow workflows to run, with read and write permission.
3. In **Actions**, run **Update prices** and **Update chart history and open interest** once (they also run on a schedule). This creates the `data` branch.
4. In **Settings → Pages**, set the source to **GitHub Actions**, then run **Deploy site**.
5. Edit `config.js` and point `dataBase` at your fork:
   ```js
   window.CPT_CONFIG = {
     dataBase: 'https://raw.githubusercontent.com/<you>/commodity-price-tracker/data',
   };
   ```
6. If you host the data anywhere other than `raw.githubusercontent.com`, also add that host to the `connect-src` list in the Content Security Policy `<meta>` tag of `index.html`.
7. Optional: change the `CNAME` file to your own domain, or delete it to use `<you>.github.io/commodity-price-tracker`.

## Project structure

```
index.html · docs.html · about.html · 404.html   Pages
app.js            Commodity table, duty rules, data fetching, pricing engine
ui.js             Cards, table, heat map, calculator, charts, alerts
history.js        Summarises price history (shared by the browser and the scripts)
motion.js         Animation helpers; all of it respects reduced motion
pages.js          Theme, contents, duty filter and glossary search on the docs, about and 404 pages
style.css         Design system (light and dark), shared by all pages
config.js         Where live data is read from
sw.js             Offline support
vendor/           Chartist Lite (charts), self-hosted with its licence and notice
scripts/          Data fetchers, publisher and local dev server (Node, no packages)
.github/workflows Price updates, chart updates, site deploy
assets/ · brand/ · icons/   Screenshots, Mr. Chartist logo, app icons
```

## Risks and limits

Read this before you use a number from the tracker for a real decision.

| Risk | What it means | What to do |
|---|---|---|
| **Not an Indian market price** | Prices are derived from international benchmarks. This is **not** NSE or MCX data, and Indian prices will differ | Check the exchange or your supplier |
| **Duty can change overnight** | Rates and dates are entered by hand from public notifications. **Needs verification** | Check the latest CBIC notification. Found a wrong rate? Open a [data correction](../../issues/new?template=data_correction.yml) |
| **Landed is not the full cost** | Freight, insurance, GST, port charges and margin are not included | Add them with the extra costs slider |
| **Prices can be late** | Scheduled updates can be delayed, and each price shows its real age | Look for the Live, Cached, Stale or Indicative label |
| **Typed-in levels** | Nine commodities have no free live feed | Treat Indicative prices as a rough guide only |
| **Futures contracts roll** | A day change can look odd when the front month changes | Compare a longer range |
| **Rupee history uses today's duty** | Past duty changes are not shown in rupee charts | Use the dollar chart for long comparisons |
| **Some chart styles are not traded prices** | Heikin Ashi candles are averages. Renko, line break, Kagi and point and figure do not have an even time axis | Switch to candles for actual prices |
| **Alerts need an open page** | They are checked only while the tracker is open | Do not rely on them for time-critical decisions |

For information and education only. Not financial or trading advice.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to run, test and propose changes, and [SECURITY.md](SECURITY.md) to report a security problem. Release notes are in [CHANGELOG.md](CHANGELOG.md).

Good first contributions: a corrected duty rate with its source, a free live feed for any indicative commodity, translations, and accessibility fixes.

## Credits

Data: [CFTC](https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm), [Yahoo Finance](https://finance.yahoo.com), [gold-api.com](https://gold-api.com), [ExchangeRate-API](https://www.exchangerate-api.com). Charts: [Chartist Lite](https://github.com/MrChartist/Lite_Charts) (Apache-2.0), self-hosted in `vendor/`.

Built by [**@MrChartist**](https://mrchartist.com) · [Twitter](https://twitter.com/mr_chartist) · [GitHub](https://github.com/MrChartist) · [Buy me a coffee](https://buymeacoffee.com/mrchartist)

Released under the [MIT License](LICENSE).
