// Builds the live price snapshot: { ts, quotes, spot, fxRates }.
// Used by scripts/fetch-prices.js (GitHub Actions) and the local dev server.
const { yahooChart, getJson } = require('./yahoo');
const { loadSymbols } = require('./symbols');

const SPOT = ['XAU', 'XAG', 'XPT', 'XPD'];
// Only the currencies the app uses (FX strip + non-USD contracts), keeps the snapshot small.
const FX_KEEP = ['INR', 'EUR', 'GBP', 'JPY', 'CNY', 'AED', 'CAD', 'AUD', 'CHF', 'SGD', 'MYR', 'BRL'];
const pickFx = r => (r ? Object.fromEntries(FX_KEEP.filter(k => typeof r[k] === 'number').map(k => [k, r[k]])) : null);

// Some contracts (JKM LNG, iron ore, palm oil, urea) have current daily settlements but a missing or years-old
// live quote. For those, use the last two settlements and say so (`eod`). Settlements older than a week are dropped.
function settlementQuote(r) {
  const m = r.meta || {};
  const ts = r.timestamp || [], closes = r.indicators?.quote?.[0]?.close || [];
  const bars = ts.map((t, i) => [t, closes[i]]).filter(b => typeof b[1] === 'number');
  const last = bars[bars.length - 1];
  if (!last) return null;
  const quoteIsCurrent = typeof m.regularMarketPrice === 'number' && m.regularMarketPrice > 0 && m.regularMarketTime && m.regularMarketTime > last[0] - 5 * 86400;
  if (quoteIsCurrent || Date.now() / 1000 - last[0] > 7 * 86400) return null;
  const prev = bars.length > 1 ? bars[bars.length - 2][1] : null;
  return { price: last[1], prev, currency: m.currency || 'USD', marketTime: last[0], volume: null, prevVolume: null, roll: false, eod: true };
}

async function quote(sym) {
  try {
    const r = await yahooChart(sym, 'interval=1d&range=5d');
    const m = r.meta || {};
    const settled = settlementQuote(r);
    if (settled) return [sym, settled];
    if (typeof m.regularMarketPrice !== 'number') return [sym, null];
    if (m.regularMarketTime && Date.now() / 1000 - m.regularMarketTime > 10 * 86400) return [sym, null];
    // Previous session close. The last daily bar is today's session only when its date
    // (in the exchange timezone) equals the latest market-time date.
    const ts = r.timestamp || [];
    const closes = r.indicators?.quote?.[0]?.close || [];
    const day = t => Math.floor((t + (m.gmtoffset || 0)) / 86400);
    const vols = r.indicators?.quote?.[0]?.volume || [];
    let prev = m.chartPreviousClose ?? m.previousClose ?? null;
    let prevVolume = null;
    let price = m.regularMarketPrice;
    // Contract rolls can make the live quote and the daily bars describe different contracts.
    // If the quote disagrees with today's own bar by more than 5%, trust the bar series (it is
    // what the chart shows) so the day change is not an artefact.
    for (let i = ts.length - 1; i >= 0; i--) {
      if (typeof closes[i] !== 'number') continue;
      if (m.regularMarketTime && day(ts[i]) === day(m.regularMarketTime) && Math.abs(price / closes[i] - 1) > 0.05) price = closes[i];
      break;
    }
    for (let i = ts.length - 1; i >= 0; i--) {
      if (typeof closes[i] !== 'number') continue;
      if (m.regularMarketTime && day(ts[i]) === day(m.regularMarketTime)) continue;
      prev = closes[i];
      prevVolume = typeof vols[i] === 'number' && vols[i] > 0 ? vols[i] : null;
      break;
    }
    const v = m.regularMarketVolume;
    // Front-month roll: the continuous series jumps to the next contract, so a big gap on a volume
    // spike is a contract change, not a market move. The client hides the day change for these.
    // The same applies when a thin contract gaps with no recorded volume in the previous session (seen on aluminium).
    const gap = typeof prev === 'number' && prev > 0 ? Math.abs(price / prev - 1) : 0;
    const roll = typeof v === 'number' && (prevVolume ? gap >= 0.08 && v >= 1.8 * prevVolume : gap >= 0.06);
    return [sym, { price, prev, currency: m.currency || 'USD', marketTime: m.regularMarketTime || null, volume: typeof v === 'number' && v > 0 ? v : null, prevVolume, roll }];
  } catch (e) { return [sym, null]; }
}

async function buildPrices() {
  const symbols = loadSymbols();
  const [quoteEntries, spotEntries, fxRates] = await Promise.all([
    Promise.all(symbols.map(quote)),
    Promise.all(SPOT.map(async s => {
      try { const d = await getJson(`https://api.gold-api.com/price/${s}`); return [s, typeof d.price === 'number' ? { price: d.price, updatedAt: d.updatedAt || null } : null]; }
      catch (e) { return [s, null]; }
    })),
    getJson('https://open.er-api.com/v6/latest/USD').then(d => pickFx(d.rates)).catch(() => null),
  ]);
  const quotes = Object.fromEntries(quoteEntries.filter(([, v]) => v));
  const spot = Object.fromEntries(spotEntries.filter(([, v]) => v));
  return { symbols, snapshot: { ts: Date.now(), quotes, spot, fxRates } };
}

module.exports = { buildPrices };
