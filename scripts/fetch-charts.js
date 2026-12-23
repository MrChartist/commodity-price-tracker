// node scripts/fetch-charts.js [outDir]  ->  <outDir>/charts/<SYMBOL>.json and <outDir>/sparks.json
const fs = require('fs');
const path = require('path');
const { buildChart } = require('./build-charts');
const { loadSymbols } = require('./symbols');
const { summarise } = require('../history');

(async () => {
  const out = path.resolve(process.argv[2] || 'data', 'charts');
  fs.mkdirSync(out, { recursive: true });
  // USDINR=X is kept: rupee charts use each day's own exchange rate. Gauges (^VIX and so on) have no chart.
  const symbols = loadSymbols().filter(s => !/^\^|^DX-Y/.test(s));
  const items = {};
  let ok = 0;
  for (const sym of symbols) {
    try {
      const body = await buildChart(sym);
      fs.writeFileSync(path.join(out, `${sym}.json`), JSON.stringify(body));
      const s = summarise(body);
      if (s) items[sym] = s;
      ok++;
    }
    catch (e) { console.warn('skip', sym, e.message); }
  }
  if (ok) fs.writeFileSync(path.join(out, '..', 'sparks.json'), JSON.stringify({ ts: Date.now(), items }));
  console.log(`charts ${ok}/${symbols.length}`);
  if (ok < Math.ceil(symbols.length * 0.7)) process.exit(1);
})();
