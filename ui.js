/* ═══ COMMODITY PRICE TRACKER: interface ═══
 * Rendering and interaction. Prices, duties and formulas live in app.js; animation helpers in motion.js. */

const VIEW_KEY = 'cpt_view_v1';
const CALC_KEY = 'cpt_calc_v1';
const ALERT_KEY = 'cpt_alerts_v1';
const ICON_STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const KEYS = Object.keys(COMMODITIES);
const CATEGORY_NAMES = { energy: 'Energy', precious: 'Precious metals', industrial: 'Industrial and battery metals', agri: 'Agri and fertiliser' };

const signed = (n, d = 2) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(d)}`;
const pctText = n => (isNum(n) ? `${signed(n)}%` : '—');
const dirClass = n => (!isNum(n) || Math.abs(n) < 0.005 ? 'flat' : n > 0 ? 'up' : 'down');
// Rupee amounts keep paise until they are large enough for paise to be noise.
const inr = v => fmtINR(v, Math.abs(v) >= 100000 ? 0 : 2);

// ── HISTORY (sparklines and period changes) ──
// sparks.json holds a summary for every contract. If it is missing (older data branch), each summary is worked
// out from the full chart file, and only for commodities that are on screen.
const history_ = {};        // symbol -> summary, or null when there is no usable history
const chartFiles = new Map(); // symbol -> Promise<chart file | null>
let sparksReady = false;

async function fetchFirst(path, timeout = 12000) {
  if (!/^https?:$/.test(location.protocol)) return null;
  for (const base of dataSources()) {
    try {
      const r = await fetch(`${base}/${path}?t=${Math.floor(Date.now() / 3600000)}`, { signal: AbortSignal.timeout(timeout) });
      if (r.ok) return await r.json();
    } catch (e) { /* try next source */ }
  }
  return null;
}

function chartFile(symbol) {
  if (!chartFiles.has(symbol)) {
    const p = fetchFirst(`charts/${encodeURIComponent(symbol)}.json`).then(body => {
      if (!body || !Array.isArray(body.daily)) { chartFiles.delete(symbol); return null; }
      return body;
    });
    chartFiles.set(symbol, p);
  }
  return chartFiles.get(symbol);
}

async function loadSparks() {
  const body = await fetchFirst('sparks.json');
  if (body && body.items) Object.assign(history_, body.items);
  sparksReady = true;
  paintHistory(true);
}

const sparkObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    sparkObserver.unobserve(e.target);
    ensureHistory(e.target.dataset.spark);
  }
}, { rootMargin: '200px' }) : null;

async function ensureHistory(key) {
  const sym = COMMODITIES[key].yahooSymbol;
  if (!sym || sym in history_) return;
  const body = await chartFile(sym);
  if (!body) return;
  history_[sym] = summariseHistory(body);
  paintSpark(key, true); updateTickLabels();
  if (state.view !== 'cards') renderBoard(false);
}

const histOf = key => history_[COMMODITIES[key].yahooSymbol] || null;
function periodPct(key, period) {
  if (period === 'd') return hasChange(state.prices[key]) ? state.prices[key].changePct : null;
  const h = histOf(key);
  return h && h.ref[period] ? (h.last / h.ref[period] - 1) * 100 : null;
}

function paintSpark(key, animate) {
  const el = document.querySelector(`[data-spark="${key}"]`);
  if (!el) return;
  const sym = COMMODITIES[key].yahooSymbol;
  const h = histOf(key);
  if (h && h.c.length > 1) {
    el.innerHTML = sparkSvg(h.c, animate && !reduceMotion());
    const q = periodPct(key, 'q');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `3-month trend${isNum(q) ? `, ${pctText(q)}` : ''}`);
  } else if (!sym || h === null && sym in history_) {
    el.innerHTML = `<span class="spark-none">${sym ? 'No daily history from this feed' : 'No free price history'}</span>`;
  } else if (sparksReady && sparkObserver) sparkObserver.observe(el);
}
function paintHistory(animate) {
  if (state.view === 'map') { renderBoard(false); return; }
  if (state.view === 'table' || ['week', 'month', 'year'].includes(state.sortBy)) renderBoard(false);
  getVisibleKeys().forEach(k => paintSpark(k, animate));
  updateTickLabels();
}

// ── SHARED PIECES ──
const isWatched = key => state.watchlist.includes(key);

function headline(key) {
  const config = COMMODITIES[key];
  if (config.noLanded) return { value: null, text: config.noLanded.text };
  const landed = calcIndiaLanded(key);
  if (!landed) return { value: null, text: '—' };
  const purity = config.showPurity ? (config.purityLabels ? config.purityLabels[0].label : '24K') : '';
  return { value: landed.perUnit, text: inr(landed.perUnit), unit: `/${config.indiaUnit}`, purity };
}

function changeHtml(key) {
  const p = state.prices[key];
  if (p && p.isApprox) return '<span class="chg flat">Indicative</span>';
  if (p && p.roll) return '<span class="chg flat" title="This looks like a change of futures contract, not a market move, so no day change is shown">Contract change</span>';
  if (!hasChange(p)) return '<span class="chg flat" title="Daily change is not available from this source">—</span>';
  return `<span class="chg ${dirClass(p.changePct)}"><span class="sr-only">Day change </span>${pctText(p.changePct)}</span>`;
}

function starButton(key) {
  return `<button type="button" class="star" data-action="watch" data-key="${key}" aria-pressed="${isWatched(key)}" aria-label="Watchlist: ${escapeHtml(COMMODITIES[key].name)}">${ICON_STAR}</button>`;
}

function dutyShort(key) {
  const d = getDuty(COMMODITIES[key]);
  if (COMMODITIES[key].noLanded) return COMMODITIES[key].noLanded.tag;
  const parts = costParts(key);
  // With a fixed levy per unit a bare percentage would understate the duty, so show the amount.
  return d.specific && parts ? `${inr(parts.duty)}/${COMMODITIES[key].indiaUnit}` : `${+(d.rate * 100).toFixed(2)}%`;
}
const dutyShare = key => { const c = costParts(key); return c && c.total ? c.duty / c.total : 0; };

// Card corner: say so when a price is not live, otherwise put a number on the trend line above it.
function cardTick(key) {
  const p = state.prices[key], t = tickInfo(p), q = periodPct(key, 'q');
  if (!p) return '';
  if (t.flag) return `<span class="flag">${t.text}</span>`;
  if (p.isApprox) return `Level of ${fmtDate(indicativeAsOf(COMMODITIES[key])).replace(/ \d{4}$/, '')}`;
  if (p.settled) return t.text;
  return isNum(q) ? `3 months ${pctText(q)}` : t.text;
}

// ── CARDS ──
function cardHtml(key) {
  const c = COMMODITIES[key], p = state.prices[key], h = headline(key);
  const geo = state.activeCategory === 'geo' && c.geo;
  return `<article class="card" data-commodity="${key}" style="--mat:${c.accentColor}">
    <div class="card-top">
      <span class="glyph" aria-hidden="true">${c.icon}</span>
      <h2><button type="button" class="card-open" data-action="open" data-key="${key}">${escapeHtml(c.name)}</button></h2>
      ${starButton(key)}
    </div>
    <p class="card-price ${h.value == null ? 'is-text' : ''}"><span class="num" id="n-landed-${key}" data-v="${escapeHtml(h.text)}">${escapeHtml(h.text)}</span>${h.unit ? `<small>${escapeHtml(h.unit)}${h.purity ? ` ${escapeHtml(h.purity)}` : ''}</small>` : ''}</p>
    <p class="card-intl"><span class="num" id="n-intl-${key}" data-v="${p ? fmtUSD(p.price) : '—'}">${p ? fmtUSD(p.price) : '—'}</span> <span>per ${escapeHtml(c.intlUnit === 'MMBtu' || c.intlUnit === 'MWh' || c.intlUnit === 'US gallon' ? c.intlUnit : c.intlUnit.toLowerCase())}</span> <span id="chg-${key}">${changeHtml(key)}</span></p>
    ${geo ? `<p class="card-geo">${escapeHtml(geo)}</p>` : ''}
    <div class="spark" data-spark="${key}"></div>
    <div class="card-foot"><span class="split" aria-hidden="true"><i id="split-${key}" style="transform:scaleX(${dutyShare(key).toFixed(4)})"></i></span><span>${c.noLanded ? escapeHtml(c.noLanded.tag) : `Duty ${escapeHtml(dutyShort(key))}`}</span><span class="tick" id="tick-${key}">${cardTick(key)}</span></div>
  </article>`;
}

// ── TABLE ──
const TABLE_COLS = [
  { id: 'name', label: 'Commodity', sort: ['az'] },
  { id: 'landed', label: 'India landed' },
  { id: 'intl', label: 'International' },
  { id: 'd', label: 'Day', sort: ['gainers', 'losers'] },
  { id: 'w', label: '1W', sort: ['week'] },
  { id: 'm', label: '1M', sort: ['month'] },
  { id: 'y', label: '1Y', sort: ['year'] },
  { id: 'range', label: '52-week range' },
  { id: 'duty', label: 'Duty', sort: ['duty'] },
  { id: 'star', label: 'Watch' },
];

function rangeHtml(key) {
  const h = histOf(key);
  if (!h || !(h.hi > h.lo)) return '<span class="flat">—</span>';
  const pos = Math.min(1, Math.max(0, (h.last - h.lo) / (h.hi - h.lo)));
  const usd = v => fmtUSD(toUsd(v, h.cur));
  return `<span class="range" role="img" aria-label="Low ${usd(h.lo)}, high ${usd(h.hi)}, now at ${Math.round(pos * 100)}% of the range"><i style="left:${(pos * 100).toFixed(1)}%"></i></span>`;
}

function tableHtml(keys) {
  const head = TABLE_COLS.map(c => {
    if (!c.sort) return `<th scope="col" class="c-${c.id}">${c.label}</th>`;
    const i = c.sort.indexOf(state.sortBy);
    const next = c.sort[(i + 1) % c.sort.length];
    const aria = i < 0 ? 'none' : state.sortBy === 'losers' || state.sortBy === 'az' ? 'ascending' : 'descending';
    return `<th scope="col" class="c-${c.id}" aria-sort="${aria}"><button type="button" data-action="sort" data-sort="${next}">${c.label}</button></th>`;
  }).join('');
  const pct = (key, per) => { const v = periodPct(key, per); return `<td class="c-${per} num"><span class="chg ${dirClass(v)}">${pctText(v)}</span></td>`; };
  const rows = keys.map(key => {
    const c = COMMODITIES[key], p = state.prices[key], h = headline(key);
    return `<tr data-commodity="${key}" data-action="open" data-key="${key}" style="--mat:${c.accentColor}">
      <th scope="row" class="c-name"><span><span class="glyph" aria-hidden="true">${c.icon}</span><button type="button" class="row-open" data-action="open" data-key="${key}">${escapeHtml(c.name)}</button></span></th>
      <td class="c-landed num"><b id="n-landed-${key}" data-v="${escapeHtml(h.text)}">${escapeHtml(h.text)}</b>${h.unit ? `<small>${escapeHtml(h.unit)}</small>` : ''}</td>
      <td class="c-intl num" id="n-intl-${key}" data-v="${p ? fmtUSD(p.price) : '—'}">${p ? fmtUSD(p.price) : '—'}</td>
      <td class="c-d num" id="chg-${key}">${changeHtml(key)}</td>
      ${pct(key, 'w')}${pct(key, 'm')}${pct(key, 'y')}
      <td class="c-range">${rangeHtml(key)}</td>
      <td class="c-duty num">${escapeHtml(dutyShort(key))}</td>
      <td class="c-star">${starButton(key)}</td></tr>`;
  }).join('');
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="Commodity table"><table class="dt"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

// ── HEAT MAP ──
const MAP_CAP = { d: 4, w: 8, m: 15, q: 25, y: 50 }; // change at which the colour is at full strength
let mapPeriod = 'd';

function mapHtml(keys) {
  const groups = Object.keys(CATEGORY_NAMES).map(cat => [cat, keys.filter(k => COMMODITIES[k].category === cat)]).filter(g => g[1].length);
  const cap = MAP_CAP[mapPeriod];
  return groups.map(([cat, list]) => {
    const sorted = list.slice().sort((a, b) => (periodPct(b, mapPeriod) ?? -1e9) - (periodPct(a, mapPeriod) ?? -1e9));
    return `<section class="map-group"><h2>${CATEGORY_NAMES[cat]}</h2><div class="map-tiles">${sorted.map(key => {
      const v = periodPct(key, mapPeriod);
      const heat = isNum(v) ? Math.round(Math.min(1, Math.abs(v) / cap) * 100) : 0;
      return `<button type="button" class="tile ${dirClass(v)}" data-commodity="${key}" data-action="open" data-key="${key}" style="--heat:${heat}%"><span>${escapeHtml(COMMODITIES[key].name)}</span><b>${pctText(v)}</b></button>`;
    }).join('')}</div></section>`;
  }).join('') + `<p class="map-key"><span>−${cap}% or more</span><i aria-hidden="true"></i><span>+${cap}% or more</span><span class="map-note">A dash means no reliable change is available for that commodity.</span></p>`;
}

// ── VISIBLE KEYS ──
function getVisibleKeys() {
  const q = (state.searchQuery || '').trim().toLowerCase();
  const keys = KEYS.filter(key => {
    const c = COMMODITIES[key];
    if (state.activeCategory === 'watchlist') { if (!isWatched(key)) return false; }
    else if (state.activeCategory === 'geo') { if (!c.geo) return false; }
    else if (state.activeCategory !== 'all' && c.category !== state.activeCategory) return false;
    // The generic word "Commodity" is left out so "co" or "com" does not match every agri entry.
    return !q || `${c.name} ${c.symbol} ${key} ${c.category} ${c.keywords || ''} ${String(c.categoryLabel).replace(/commodity/i, '')}`.toLowerCase().includes(q);
  });
  const by = (value, dir) => keys.sort((a, b) => {
    const x = value(a), y = value(b);
    if (x == null || y == null) return (x == null) - (y == null); // no value always sorts last
    return dir * (x - y);
  });
  switch (state.sortBy) {
    case 'az': return keys.sort((a, b) => COMMODITIES[a].name.localeCompare(COMMODITIES[b].name, 'en'));
    case 'gainers': return by(k => periodPct(k, 'd'), -1);
    case 'losers': return by(k => periodPct(k, 'd'), 1);
    case 'week': return by(k => periodPct(k, 'w'), -1);
    case 'month': return by(k => periodPct(k, 'm'), -1);
    case 'year': return by(k => periodPct(k, 'y'), -1);
    case 'duty': return by(k => (COMMODITIES[k].noLanded ? null : dutyShare(k)), -1);
    default: return keys;
  }
}

function viewSignature(keys) {
  return keys.map(k => { const p = state.prices[k]; return `${k}:${p ? (p.isApprox ? 'a' : 'l') : 'n'}`; }).join(',') + `|${isNum(state.usdInr)}`;
}

// ── BOARD ──
let renderedSig = '';
let firstPaint = true;

function renderBoard(animate = true) {
  const grid = $('commodity-grid');
  const keys = getVisibleKeys();
  renderedSig = viewSignature(keys);
  const ae = document.activeElement;
  const focusSel = ae && grid.contains(ae) && ae.dataset.action ? `[data-action="${ae.dataset.action}"]${ae.dataset.key ? `[data-key="${ae.dataset.key}"]` : ''}` : null;

  const paint = () => {
    grid.className = `board view-${state.view}`;
    if (!keys.length) {
      const q = escapeHtml(state.searchQuery.trim());
      grid.innerHTML = `<div class="empty-state">${state.activeCategory === 'watchlist' && !q
        ? '<h2>Your watchlist is empty</h2><p>Press the star on any commodity to keep it here. The list is saved on this device.</p><button type="button" class="pill-btn" data-action="show-all">Browse all commodities</button>'
        : `<h2>No matches</h2><p>Nothing matches “<strong>${q}</strong>”${state.activeCategory !== 'all' ? ' in this category' : ''}.</p><button type="button" class="pill-btn" data-action="clear-search">Clear search</button>`}</div>`;
      return;
    }
    grid.innerHTML = state.view === 'table' ? tableHtml(keys) : state.view === 'map' ? mapHtml(keys) : keys.map(cardHtml).join('');
  };
  if (animate) flipRender(grid, paint); else paint();
  $('result-count').textContent = keys.length ? `${keys.length} ${keys.length === 1 ? 'commodity' : 'commodities'} shown` : 'No commodities found';
  if (state.view !== 'map') keys.forEach(k => paintSpark(k, firstPaint));
  if (keys.length && Object.keys(history_).length) firstPaint = false;
  if (state.view !== 'cards' && sparksReady) keys.forEach(k => { if (!(COMMODITIES[k].yahooSymbol in history_)) ensureHistory(k); });
  if (focusSel) grid.querySelector(focusSel)?.focus({ preventScroll: true });
}

// New prices on the same board: change only the figures, so digits roll and nothing jumps.
function updateBoard() {
  if (state.view === 'map') { renderBoard(false); return; }
  for (const key of getVisibleKeys()) {
    const landedEl = $(`n-landed-${key}`);
    if (!landedEl) continue;
    const p = state.prices[key], h = headline(key);
    const dir = toNumber(h.text) >= toNumber(landedEl.dataset.v) ? 1 : -1;
    rollNumber(landedEl, h.text, dir);
    if (p) {
      const intl = $(`n-intl-${key}`), text = fmtUSD(p.price);
      rollNumber(intl, text, toNumber(text) >= toNumber(intl.dataset.v) ? 1 : -1);
    }
    $(`chg-${key}`).innerHTML = changeHtml(key);
    const split = $(`split-${key}`); if (split) split.style.transform = `scaleX(${dutyShare(key).toFixed(4)})`;
  }
  updateTickLabels();
}
const toNumber = t => parseFloat(String(t || '').replace(/[^\d.-]/g, '')) || 0;

function updateTickLabels() {
  for (const key of KEYS) {
    const el = $(`tick-${key}`);
    if (!el) continue;
    el.innerHTML = cardTick(key);
  }
}

// ── MARKET PULSE + RATES ──
function renderSummary() {
  const live = KEYS.filter(k => hasChange(state.prices[k])).sort((a, b) => state.prices[b].changePct - state.prices[a].changePct);
  const up = live.filter(k => state.prices[k].changePct > 0), down = live.filter(k => state.prices[k].changePct < 0);
  const list = (title, keys, none) => `<div class="movers"><h2>${title}</h2>${keys.length ? `<ol>${keys.map(k => `<li><button type="button" data-action="open" data-key="${k}"><span>${escapeHtml(COMMODITIES[k].name)}</span><b class="${dirClass(state.prices[k].changePct)}">${pctText(state.prices[k].changePct)}</b></button></li>`).join('')}</ol>` : `<p class="fine">${none}</p>`}</div>`;
  const share = live.length ? up.length / (up.length + down.length || 1) : 0.5;
  $('market-summary').innerHTML = `<div class="breadth"><h2>Today</h2>
      <p><b class="up">${live.length ? up.length : '—'}</b> up <b class="down">${live.length ? down.length : '—'}</b> down</p>
      <div class="breadth-bar${live.length ? '' : ' empty'}" aria-hidden="true"><i style="transform:scaleX(${share.toFixed(3)})"></i></div>
      <p class="fine">${live.length ? `Of ${live.length} commodities with a day change` : 'Waiting for prices'}</p></div>
    ${list('Top gainers', up.slice(0, 3), live.length ? 'Nothing is up today' : 'Waiting for prices')}
    ${list('Top losers', down.slice(-3).reverse(), live.length ? 'Nothing is down today' : 'Waiting for prices')}`;
}

const FX_TICKER_PAIRS = ['EUR', 'GBP', 'JPY', 'CNY', 'AED'];
function renderRates() {
  const item = (label, value, pct) => `<span class="rate"><span>${label}</span> <b>${value}</b>${isNum(pct) ? ` <em class="${dirClass(pct)}">${pctText(pct)}</em>` : ''}</span>`;
  let html = item('USD/INR', isNum(state.usdInr) ? `₹${state.usdInr.toFixed(2)}` : '—', state.usdInrChangePct);
  for (const g of GAUGES) {
    const q = state.gauges[g.yahooSymbol];
    if (q && isNum(q.price)) html += item(g.label, q.price.toFixed(g.decimals) + (g.suffix || ''), q.changePct);
  }
  for (const cur of FX_TICKER_PAIRS) {
    const r = state.fxRates && state.fxRates[cur];
    if (isNum(r)) html += item(`USD/${cur}`, r.toFixed(cur === 'JPY' ? 2 : 3));
  }
  $('currency-rates').innerHTML = html;
}

// ── CALCULATOR ──
const UNITS = {
  g: [['g', 1], ['tola', 11.6638], ['kg', 1000]],
  kg: [['kg', 1], ['quintal', 100], ['tonne', 1000]],
  quintal: [['kg', 0.01], ['quintal', 1], ['tonne', 10]],
  tonne: [['kg', 0.001], ['tonne', 1]],
  litre: [['litre', 1], ['kilolitre', 1000]],
};
const calc = { key: 'gold', unit: 'g', qty: 10, fx: null, duty: null, extra: 0 }; // fx/duty null = follow the live value
const unitsFor = key => UNITS[COMMODITIES[key].indiaUnit] || [[COMMODITIES[key].indiaUnit, 1]];

function initCalc() {
  const groups = Object.entries(CATEGORY_NAMES).map(([cat, name]) => `<optgroup label="${name}">${KEYS.filter(k => COMMODITIES[k].category === cat && !COMMODITIES[k].noLanded).map(k => `<option value="${k}">${escapeHtml(COMMODITIES[k].name)}</option>`).join('')}</optgroup>`);
  $('calc-key').innerHTML = groups.join('');
  try {
    const s = JSON.parse(store.get(CALC_KEY) || 'null');
    if (s && COMMODITIES[s.key] && !COMMODITIES[s.key].noLanded && isNum(s.qty) && s.qty >= 0) Object.assign(calc, { key: s.key, qty: s.qty, unit: s.unit });
  } catch (e) { /* start with the default */ }
  $('calc-qty').value = calc.qty;
  syncCalcUnits();
  $('calc-key').addEventListener('change', e => setCalcKey(e.target.value));
  $('calc-unit').addEventListener('change', e => { calc.unit = e.target.value; renderCalc(true); });
  $('calc-qty').addEventListener('input', e => { calc.qty = Math.max(0, parseFloat(e.target.value) || 0); renderCalc(); });
  $('calc-fx').addEventListener('input', e => { calc.fx = +e.target.value; renderCalc(); });
  $('calc-duty').addEventListener('input', e => { calc.duty = +e.target.value / 100; renderCalc(); });
  $('calc-extra').addEventListener('input', e => { calc.extra = +e.target.value / 100; renderCalc(); });
  $('calc-reset').addEventListener('click', () => { calc.fx = calc.duty = null; calc.extra = 0; renderCalc(true); $('calc-copy').focus(); });
  $('calc-copy').addEventListener('click', copyCalc);
  $('calc-more').addEventListener('click', e => { const open = $('calc').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', String(open)); });
}

function syncCalcUnits() {
  const units = unitsFor(calc.key);
  if (!units.some(u => u[0] === calc.unit)) calc.unit = COMMODITIES[calc.key].indiaUnit;
  $('calc-key').value = calc.key;
  $('calc-unit').innerHTML = units.map(u => `<option ${u[0] === calc.unit ? 'selected' : ''}>${u[0]}</option>`).join('');
}

function setCalcKey(key) {
  if (!COMMODITIES[key] || COMMODITIES[key].noLanded) return;
  calc.key = key; calc.duty = null;
  calc.unit = COMMODITIES[key].indiaUnit;
  calc.qty = calc.unit === 'g' ? 10 : 1;
  $('calc-qty').value = calc.qty;
  syncCalcUnits(); renderCalc(true);
}

function calcResult() {
  const c = costParts(calc.key, { fx: calc.fx, rate: calc.duty });
  if (!c) return null;
  const n = calc.qty * (unitsFor(calc.key).find(u => u[0] === calc.unit) || [0, 1])[1];
  const goods = c.goods * n, duty = c.duty * n, extra = (goods + duty) * calc.extra;
  return { ...c, n, goods, duty, extra, total: goods + duty + extra, perRupee: c.usd * n * (1 + c.rate) * (1 + calc.extra) };
}

function renderCalc(roll = false) {
  const el = $('calc');
  el.style.setProperty('--mat', COMMODITIES[calc.key].accentColor);
  const r = calcResult();
  const total = $('calc-total');
  if (!r) { total.textContent = total.dataset.v = '—'; return; }
  const text = inr(r.total);
  if (roll) rollNumber(total, text, toNumber(text) >= toNumber(total.dataset.v) ? 1 : -1);
  else if (total.dataset.v !== text) { clearTimeout(total._roll); total.textContent = total.dataset.v = text; }
  total.classList.toggle('long', text.length > 13);

  const [g, d, x] = $('calc-stack').children;
  const sum = r.total || 1;
  g.style.flexGrow = r.goods / sum; d.style.flexGrow = r.duty / sum; x.style.flexGrow = r.extra / sum;
  d.hidden = !r.duty; x.hidden = !r.extra; // an empty segment would still leave its gap at the end of the bar
  $('calc-legend').innerHTML = `<div class="k-goods"><dt>Goods at world price</dt><dd>${inr(r.goods)}</dd></div><div class="k-duty"><dt>Customs duty</dt><dd>${inr(r.duty)}</dd></div>${r.extra ? `<div class="k-extra"><dt>Your extra costs</dt><dd>${inr(r.extra)}</dd></div>` : ''}`;

  const live = getDuty(COMMODITIES[calc.key]);
  const fx = $('calc-fx');
  if (calc.fx == null && isNum(state.usdInr)) { fx.min = Math.floor(state.usdInr * 0.85); fx.max = Math.ceil(state.usdInr * 1.15); fx.value = state.usdInr; }
  if (calc.duty == null) $('calc-duty').value = live.rate * 100;
  $('calc-extra').value = calc.extra * 100;
  $('calc-fx-out').textContent = `₹${r.fx.toFixed(2)}`;
  $('calc-duty-out').textContent = `${+(r.rate * 100).toFixed(2)}%${r.specific ? ` + ₹${r.specific.toFixed(2)}/${COMMODITIES[calc.key].indiaUnit}` : ''}`;
  $('calc-extra-out').textContent = `${+(calc.extra * 100).toFixed(1)}%`;
  document.querySelectorAll('.knob input').forEach(i => i.style.setProperty('--fill-to', `${((i.value - i.min) / (i.max - i.min)) * 100}%`));
  const p = state.prices[calc.key];
  $('calc-hint').textContent = `Each ₹1 move in USD/INR changes this by ${inr(r.perRupee)}. ${calc.duty == null ? `Duty applied: ${live.label}.` : `Duty is your own figure; the current rate is ${+(live.rate * 100).toFixed(2)}%.`}${p && p.isApprox ? ` Price is an indicative level from ${fmtDate(indicativeAsOf(COMMODITIES[calc.key]))}.` : ''}`;
  $('calc-reset').disabled = calc.fx == null && calc.duty == null && !calc.extra;
  store.set(CALC_KEY, JSON.stringify({ key: calc.key, qty: calc.qty, unit: calc.unit }));
}

const fmtDate = iso => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

async function copyCalc() {
  const r = calcResult();
  if (!r) { showToast('Prices have not loaded yet'); return; }
  const lines = [`${calc.qty} ${calc.unit} of ${COMMODITIES[calc.key].name}: ${inr(r.total)} landed in India`,
    `Goods ${inr(r.goods)} + customs duty ${inr(r.duty)}${r.extra ? ` + extra costs ${inr(r.extra)}` : ''}`,
    `USD/INR ${r.fx.toFixed(2)}${calc.fx != null || calc.duty != null ? ' (what-if values, not live)' : ''}`,
    'Illustrative only. Not NSE/MCX data.', SITE_URL];
  showToast(await copyText(lines.join('\n')) ? 'Result copied' : 'Unable to copy. Please copy manually.');
}

// ── WATCHLIST ──
function loadWatchlist() {
  try {
    const arr = JSON.parse(store.get(WATCH_KEY) || '[]');
    state.watchlist = Array.isArray(arr) ? arr.filter(k => COMMODITIES[k]) : [];
  } catch (e) { state.watchlist = []; }
}
function updateWatchCount() {
  document.querySelectorAll('[data-watch-count]').forEach(el => {
    el.textContent = state.watchlist.length;
    el.classList.toggle('zero', !state.watchlist.length);
  });
}
function toggleWatch(key) {
  if (!COMMODITIES[key]) return;
  const on = !isWatched(key);
  state.watchlist = on ? [...state.watchlist, key] : state.watchlist.filter(k => k !== key);
  store.set(WATCH_KEY, JSON.stringify(state.watchlist));
  updateWatchCount();
  document.querySelectorAll(`[data-action="watch"][data-key="${key}"]`).forEach(b => {
    b.setAttribute('aria-pressed', String(on));
    if (on && !reduceMotion()) b.firstElementChild.animate([{ transform: 'scale(0.6) rotate(-30deg)' }, { transform: 'scale(1.25) rotate(8deg)', offset: 0.6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  });
  if (!on && state.activeCategory === 'watchlist') renderBoard();
  showToast(on ? `${COMMODITIES[key].name} added to your watchlist` : `${COMMODITIES[key].name} removed from your watchlist`);
}

// ── PRICE ALERTS ──
let alerts = [];
function loadAlerts() {
  try { alerts = (JSON.parse(store.get(ALERT_KEY) || '[]') || []).filter(a => a && COMMODITIES[a.key] && isNum(a.level) && (a.dir === 1 || a.dir === -1)); }
  catch (e) { alerts = []; }
}
const saveAlerts = () => store.set(ALERT_KEY, JSON.stringify(alerts));

function addAlert(key, level) {
  const now = calcIndiaLanded(key)?.perUnit;
  if (!isNum(now) || !(level > 0) || level === now) return false;
  alerts.push({ id: Date.now().toString(36), key, level, dir: level > now ? 1 : -1 });
  saveAlerts();
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
  return true;
}

function checkAlerts() {
  if (state.fromCache || !alerts.length) return;
  const hit = alerts.filter(a => {
    const p = state.prices[a.key], v = calcIndiaLanded(a.key)?.perUnit;
    return p && !isPriceStale(p) && isNum(v) && (a.dir > 0 ? v >= a.level : v <= a.level);
  });
  if (!hit.length) return;
  alerts = alerts.filter(a => !hit.includes(a));
  saveAlerts();
  const text = hit.map(a => `${COMMODITIES[a.key].name} ${a.dir > 0 ? 'rose to' : 'fell to'} ${inr(calcIndiaLanded(a.key).perUnit)}/${COMMODITIES[a.key].indiaUnit}`).join(', ');
  showToast(`Alert: ${text}`, 9000);
  if ('Notification' in window && Notification.permission === 'granted') {
    const opts = { body: text, icon: 'icons/icon-192.png', tag: 'cpt-alert' };
    // Android only allows notifications through the service worker.
    const direct = () => { try { new Notification('Price alert', opts); } catch (e) { /* the toast has already shown it */ } };
    if (navigator.serviceWorker?.controller) navigator.serviceWorker.ready.then(r => r.showNotification('Price alert', opts)).catch(direct); else direct();
  }
  if (sheetKey) renderAlerts();
}

function renderAlerts() {
  const c = COMMODITIES[sheetKey], p = state.prices[sheetKey];
  const usable = !c.noLanded && p && !p.isApprox;
  $('alert-sec').hidden = !usable;
  if (!usable) return;
  $('alert-label').textContent = `Tell me when the landed price reaches (₹ per ${c.indiaUnit})`;
  const now = calcIndiaLanded(sheetKey)?.perUnit;
  $('alert-level').placeholder = isNum(now) ? now.toFixed(2) : '';
  $('alert-list').innerHTML = alerts.filter(a => a.key === sheetKey).map(a => `<li><span>${a.dir > 0 ? 'Rises to' : 'Falls to'} <b>${inr(a.level)}</b></span><button type="button" class="text-btn" data-action="alert-del" data-id="${a.id}" aria-label="Remove alert at ${inr(a.level)}">Remove</button></li>`).join('');
}

// ── COMMODITY SHEET ──
let sheetKey = null;
let sheetOrigin = null;   // element to return focus to
let closeTimer = null;
const isSheetOpen = () => $('chart-modal').classList.contains('open');

// The formula, worked through with this commodity's own numbers.
function ledgerHtml(key) {
  const c = COMMODITIES[key], p = state.prices[key];
  if (!p) return '<p class="fine">Price unavailable right now. It will be retried automatically.</p>';
  const intl = `<div><dt>World price</dt><dd>${fmtUSD(p.price)} <small>per ${escapeHtml(c.intlUnit)}</small></dd></div>`;
  if (c.noLanded) return `<dl class="ledger">${intl}<div class="total"><dt>${escapeHtml(c.noLanded.text)}</dt><dd>${escapeHtml(c.noLanded.tag)}</dd></div></dl>`;
  const r = costParts(key);
  if (!r) return `<dl class="ledger">${intl}</dl>`;
  const d = getDuty(c);
  return `<dl class="ledger">${intl}
    ${c.conversionDivisor !== 1 ? `<div><dt>÷ ${+c.conversionDivisor.toFixed(4)} for one ${escapeHtml(c.indiaUnit)}</dt><dd>${fmtUSD(r.usd, r.usd < 1 ? 4 : 2)}</dd></div>` : ''}
    <div><dt>× USD/INR ${r.fx.toFixed(2)}</dt><dd>${inr(r.goods)}</dd></div>
    <div><dt>+ Duty <small>${escapeHtml(d.label)}</small></dt><dd>${inr(r.duty)}</dd></div>
    <div class="total"><dt>Landed <small>per ${escapeHtml(c.indiaUnit)}</small></dt><dd>${inr(r.total)}</dd></div></dl>`;
}

function unitRowsHtml(key) {
  const c = COMMODITIES[key], l = calcIndiaLanded(key);
  if (!l) return '';
  const rows = [], add = (label, v) => rows.push(`<tr><th scope="row">${escapeHtml(label)}</th><td>${inr(v)}</td></tr>`);
  if (c.purityLabels) {
    c.purityLabels.forEach(p => add(`${p.label}, per gram`, l.perUnit * p.ratio));
    c.purityLabels.forEach(p => add(`${p.label}, per kg`, l.perUnit * p.ratio * 1000));
  } else if (c.showPurity) {
    add('24K, 10 g', l.per10g); add('22K, per gram', l.k22); add('22K, 10 g', l.per10g_22k); add('18K, per gram', l.k18); add('24K, per kg', l.perKg);
  } else {
    if (c.show10g) add('10 g', l.per10g);
    if (c.secondaryUnit) add(c.secondaryUnit.label, l.perUnit * c.secondaryUnit.multiplier);
  }
  (l.minis || []).forEach(m => add(`${m.name} (${m.lot})`, m.price));
  return rows.length ? `<details class="rail-sec more" ${unitsOpen ? 'open' : ''}><summary>Other units and contract sizes</summary><table class="mini"><tbody>${rows.join('')}</tbody></table></details>` : '';
}
let unitsOpen = false;

function performanceHtml(key) {
  const h = histOf(key);
  if (!h) return '';
  const cells = [['1W', 'w'], ['1M', 'm'], ['3M', 'q'], ['1Y', 'y']].map(([l, k]) => { const v = periodPct(key, k); return `<div><dt>${l}</dt><dd class="${dirClass(v)}">${pctText(v)}</dd></div>`; }).join('');
  const usd = v => fmtUSD(toUsd(v, h.cur));
  return `<section class="rail-sec"><h3>Performance</h3><dl class="perf">${cells}</dl>
    <div class="range-row"><span>${usd(h.lo)}</span>${rangeHtml(key)}<span>${usd(h.hi)}</span></div>
    <p class="fine">52-week low and high. Front-month futures, not adjusted for contract changes.</p></section>`;
}

function activityHtml(key) {
  const c = COMMODITIES[key], p = state.prices[key], o = state.oi && c.yahooSymbol ? state.oi.items[c.yahooSymbol] : null;
  const rows = [], add = (l, v) => rows.push(`<tr><th scope="row">${l}</th><td>${v}</td></tr>`);
  if (p && isNum(p.volume)) add('Volume, latest session', fmtInt(p.volume));
  if (p && isNum(p.prevVolume)) add('Volume, previous session', fmtInt(p.prevVolume));
  if (o) {
    const pct = isNum(o.prevOi) && o.prevOi > 0 ? (o.oi / o.prevOi - 1) * 100 : null;
    add('Open interest', `${fmtInt(o.oi)}${isNum(pct) ? ` <small>${pctText(pct)} on the week</small>` : ''}`);
    if (isNum(o.mmNet)) add('Managed money', `${fmtInt(Math.abs(o.mmNet))} <small>net ${o.mmNet >= 0 ? 'long' : 'short'}</small>`);
  }
  return rows.length ? `<section class="rail-sec"><h3>Trading activity</h3><table class="mini"><tbody>${rows.join('')}</tbody></table>${o ? `<p class="fine">Open interest and positions: CFTC, as of ${fmtDate(o.date)}. Weekly, not live.</p>` : ''}</section>` : '';
}

function sourceLine(key) {
  const c = COMMODITIES[key], p = state.prices[key];
  if (p && p.isApprox) return `Indicative level from ${fmtDate(indicativeAsOf(c))}${c.indicativeSource ? `. Source: ${c.indicativeSource}` : ''}. Not live.`;
  if (p && (p.isSpot || p.isSpotBackup)) return 'Spot price from gold-api.com. Day change from futures.';
  if (p && p.settled) return `Yahoo Finance ${c.yahooSymbol}, daily settlement. This contract has no free intraday price.`;
  return `Yahoo Finance ${c.yahooSymbol}`;
}

function renderSheetLive() {
  if (!sheetKey) return;
  const c = COMMODITIES[sheetKey], l = c.noLanded ? null : calcIndiaLanded(sheetKey), p = state.prices[sheetKey];
  // On a phone the chart comes before the breakdown, so the headline price sits in the header.
  $('sheet-price').innerHTML = l ? `<b>${inr(l.perUnit)}</b> <small>/${escapeHtml(c.indiaUnit)}</small>` : p ? `<b>${fmtUSD(p.price)}</b> <small>/${escapeHtml(c.intlUnit)}</small>` : '';
  $('sheet-live').innerHTML = `<section class="rail-sec first"><h3>How the price is built <span>${changeHtml(sheetKey)}</span></h3>${ledgerHtml(sheetKey)}
      <p class="fine">${escapeHtml(sourceLine(sheetKey))}</p>${c.note ? `<p class="fine">${escapeHtml(c.note)}</p>` : ''}</section>
    ${unitRowsHtml(sheetKey)}
    ${c.geo ? `<section class="rail-sec"><h3>Why it is watched</h3><p class="geo-text">${escapeHtml(c.geo)}</p></section>` : ''}
    ${performanceHtml(sheetKey)}${activityHtml(sheetKey)}`;
  const d = $('sheet-live').querySelector('details');
  if (d) d.addEventListener('toggle', () => { unitsOpen = d.open; });
  document.querySelector('.rail-share [data-action="calc"]').hidden = !!c.noLanded;
}

function fillSheet(key) {
  const c = COMMODITIES[key];
  sheetKey = key;
  $('chart-sheet').style.setProperty('--mat', c.accentColor);
  $('chart-title').textContent = c.name;
  $('chart-sub').textContent = [c.symbol, c.exchange ? `${c.exchange} futures` : null].filter(Boolean).join(' · ');
  const star = $('sheet-star');
  star.dataset.key = key; star.innerHTML = `<span class="icon star-icon">${ICON_STAR}</span>`;
  star.setAttribute('aria-pressed', String(isWatched(key)));
  star.setAttribute('aria-label', `Watchlist: ${c.name}`);
  $('alert-form').reset();
  renderSheetLive(); renderAlerts();
  ensureHistory(key).then(() => { if (sheetKey === key) renderSheetLive(); });
  $('sheet-chart').hidden = !c.yahooSymbol;
  $('chart-sheet').classList.toggle('no-chart', !c.yahooSymbol);
  $('chart-compare').innerHTML = `<option value="">Compare…</option>${KEYS.filter(k => k !== key && COMMODITIES[k].yahooSymbol).map(k => `<option value="${k}">${escapeHtml(COMMODITIES[k].name)}</option>`).join('')}`;
  if (chart.compare === key) chart.compare = '';
  $('chart-compare').value = chart.compare;
  if (chart.compare && !$('chart-compare').value) chart.compare = '';
  if (c.noLanded) chart.ccy = 'usd';
  syncChartControls();
}

function lockScroll(lock) {
  document.body.style.paddingRight = lock ? Math.max(0, innerWidth - document.documentElement.clientWidth) + 'px' : '';
  document.body.classList.toggle('modal-open', lock);
  $('app').toggleAttribute('inert', lock);
}

let sheetPushed = false;
function openSheet(key, opts = {}) {
  if (!COMMODITIES[key]) return;
  const modal = $('chart-modal'), sheet = $('chart-sheet');
  const wasOpen = isSheetOpen();
  clearTimeout(closeTimer);
  if (!wasOpen) { sheetOrigin = opts.trigger || document.activeElement; chart.compare = ''; }
  modal.hidden = false;
  fillSheet(key);
  $('sheet-body').scrollTop = 0;
  if (!wasOpen) {
    void modal.offsetWidth;
    modal.classList.add('open');
    expandFrom(sheet, opts.trigger && opts.trigger.closest('[data-commodity]'));
    lockScroll(true);
    sheet.focus({ preventScroll: true });
  }
  if (!opts.fromUrl) { if (wasOpen) urlWrite('replace'); else { urlWrite('push'); sheetPushed = true; } }
  layoutAllSegmented();
  if (COMMODITIES[key].yahooSymbol) renderChart(); else destroyChart();
}

function closeSheet(opts = {}) {
  const modal = $('chart-modal');
  if (!isSheetOpen()) return;
  chart.token++;
  modal.classList.remove('open');
  setExpanded(false); chart.draw = false;
  lockScroll(false);
  $('chart-sheet').style.transform = '';
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => { if (!isSheetOpen()) { modal.hidden = true; destroyChart(); } }, reduceMotion() ? 0 : 320);
  const key = sheetKey;
  sheetKey = null;
  if (!opts.fromPop) { if (sheetPushed) history.back(); else urlWrite('replace'); }
  sheetPushed = false;
  // The card may have been re-rendered, or the arrows may have moved to another one.
  const back = (sheetOrigin && document.contains(sheetOrigin) && sheetOrigin.dataset.key === key && sheetOrigin.tagName === 'BUTTON' ? sheetOrigin : null)
    || document.querySelector(`#commodity-grid button[data-action="open"][data-key="${key}"]`) || sheetOrigin;
  if (back && document.contains(back) && back.focus) back.focus({ preventScroll: true });
  sheetOrigin = null;
}

function stepSheet(delta) {
  let keys = getVisibleKeys();
  if (!keys.includes(sheetKey)) keys = KEYS;
  const next = keys[(keys.indexOf(sheetKey) + delta + keys.length) % keys.length];
  openSheet(next);
  if (!reduceMotion()) $('sheet-body').animate([{ opacity: 0, transform: `translateX(${delta * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: EASE_OUT });
}

// Drag the bottom sheet down to close it (phones)
function initSheetDrag() {
  const grab = $('sheet-grabber'), sheet = $('chart-sheet');
  let startY = null, dy = 0, t0 = 0;
  grab.addEventListener('pointerdown', e => { startY = e.clientY; dy = 0; t0 = Date.now(); grab.setPointerCapture(e.pointerId); sheet.classList.add('dragging'); });
  grab.addEventListener('pointermove', e => { if (startY == null) return; dy = Math.max(0, e.clientY - startY); sheet.style.transform = `translateY(${dy}px)`; });
  const end = () => {
    if (startY == null) return;
    const velocity = dy / Math.max(1, Date.now() - t0);
    startY = null; sheet.classList.remove('dragging');
    if (dy > 110 || velocity > 0.6) closeSheet(); else sheet.style.transform = '';
  };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
}

// ── CHART (Chartist Lite, self-hosted in vendor/) ──
const chart = { api: null, main: null, tools: null, token: 0, range: '', type: store.get('cpt_chart_type') || 'candles', ccy: 'usd', compare: '', log: false, draw: false, flat: false };
// A phone has room for about six months of readable candles; wider screens start with a year.
chart.range = document.querySelector(`#chart-timeframes [data-range="${CSS.escape(store.get('cpt_chart_range') || '')}"]`)?.dataset.range || (matchMedia('(max-width: 520px)').matches ? '6mo' : '1y');
if (![...$('chart-type').options].some(o => o.value === chart.type)) chart.type = 'candles';

// The library is fetched when a chart is first opened, so the dashboard itself stays light.
const vendorLoads = {};
function vendor(name) {
  return vendorLoads[name] ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `vendor/${name}.iife.min.js`;
    s.onload = resolve;
    s.onerror = () => { delete vendorLoads[name]; s.remove(); reject(new Error(`${name} did not load`)); };
    document.head.appendChild(s);
  });
}
const RANGE_DAYS = { '1mo': 31, '3mo': 92, '6mo': 183, '1y': 366, '5y': 1827, '10y': 3653, max: 36500 };
const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
// The charting library needs plain rgb(); the browser resolves hsl() and custom properties for us.
function resolveColor(color, alpha) {
  const probe = document.createElement('i'); probe.style.color = color; document.body.appendChild(probe);
  const [r, g, b, a = 1] = getComputedStyle(probe).color.match(/[\d.]+/g); probe.remove();
  return `rgba(${r}, ${g}, ${b}, ${alpha ?? a})`;
}

function chartOptions(ariaLabel, priceFormatter) {
  const c = v => resolveColor(`var(--${v})`), dark = currentTheme() === 'dark';
  return {
    theme: dark ? 'dark' : 'light', ariaLabel, fontFamily: cssVar('--font-body'), fontSize: 12,
    colors: {
      background: c('surface'), text: c('t4'), mutedText: c('t4'), grid: c('grid'), crosshair: resolveColor('var(--t4)', 0.7),
      tagBackground: c('chip'), tagText: '#FFFFFF', up: c('up'), down: c('down'), upText: c('green-t'), downText: c('red-t'), line: c('accent'), focusRing: c('accent'),
    },
    legend: { visible: false }, // the page has its own readout above the chart
    localization: { priceFormatter },
    rightPriceScale: { scaleMargins: { top: 0.08, bottom: 0.2 }, mode: chart.log && !chart.compare ? 'log' : 'linear' },
    timeScale: { rightOffset: 2 },
  };
}

function destroyChart() {
  if (chart.tools) { chart.tools.destroy(); chart.tools = null; }
  if (chart.api) { chart.api.remove(); chart.api = null; }
  chart.main = null;
}

// The last few opened charts are kept on the device so they still open offline.
async function chartBody(symbol) {
  const id = `cpt_chart3_${symbol}`;
  const body = await chartFile(symbol);
  if (body) {
    try {
      const saved = JSON.parse(store.get('cpt_chart3_index') || '[]').filter(s => s !== symbol);
      saved.unshift(symbol);
      saved.splice(8).forEach(s => localStorage.removeItem(`cpt_chart3_${s}`));
      store.set('cpt_chart3_index', JSON.stringify(saved));
      store.set(id, JSON.stringify(body));
    } catch (e) { /* storage is optional */ }
    return { body, stale: false };
  }
  try { return { body: JSON.parse(store.get(id) || 'null'), stale: true }; } catch (e) { return { body: null, stale: false }; }
}

const DAY_S = 86400;
function barsFor(body, range) {
  const order = range === 'max' ? ['monthly', 'weekly'] : ['5y', '10y'].includes(range) ? ['weekly', 'monthly'] : ['daily', 'weekly', 'monthly'];
  const cutoff = Date.now() / 1000 - RANGE_DAYS[range] * DAY_S;
  let best = [];
  for (const k of order) { // some contracts have no daily or weekly bars, so fall back to coarser ones
    const rows = (body[k] || []).filter(r => r[0] >= cutoff);
    if (rows.length > best.length) best = rows;
    if (best.length >= 10) break;
  }
  const byDay = new Map(); // one bar per calendar day, last one wins
  best.forEach(r => byDay.set(Math.floor(r[0] / DAY_S) * DAY_S, r));
  return [...byDay].map(([time, r]) => ({ time, open: toUsd(r[1], body.currency), high: toUsd(r[2], body.currency), low: toUsd(r[3], body.currency), close: toUsd(r[4], body.currency), volume: r[5] || 0 })).filter(b => isNum(b.close));
}

// Rupee view: each bar uses the exchange rate of its own day when that history is available, and today's duty.
async function toRupees(key, bars) {
  const fx = await chartFile('USDINR=X');
  const series = fx ? [...fx.monthly, ...fx.weekly, ...fx.daily].sort((a, b) => a[0] - b[0]) : null;
  const c = COMMODITIES[key], d = getDuty(c);
  let i = 0;
  const converted = bars.filter(b => !series || b.time + DAY_S >= series[0][0]).map(b => {
    if (series) while (i < series.length - 1 && series[i + 1][0] < b.time + DAY_S) i++;
    const rate = series ? series[i][4] : state.usdInr;
    const f = v => v / c.conversionDivisor * rate * (1 + d.rate) + d.specific;
    return { ...b, open: f(b.open), high: f(b.high), low: f(b.low), close: f(b.close) };
  });
  return { bars: converted, ownFx: !!series };
}

const precisionFor = v => (Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 2 ? 2 : 4);

// Contracts with one settlement a day have no open, high or low to draw.
const NEEDS_OHLC = new Set(['candles', 'hollow', 'bars', 'heikinAshi']);
const shownType = () => (chart.flat && NEEDS_OHLC.has(chart.type) ? 'area' : chart.type);

function syncChartControls() {
  const set = (id, attr, value, disabled) => document.querySelectorAll(`#${id} .seg-btn`).forEach(b => {
    const on = b.dataset[attr] === value;
    b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); b.disabled = !!disabled;
  });
  set('chart-timeframes', 'range', chart.range);
  const type = $('chart-type');
  type.disabled = !!chart.compare;
  [...type.options].forEach(o => { o.disabled = chart.flat && NEEDS_OHLC.has(o.value); });
  type.value = shownType();
  set('chart-ccy', 'ccy', chart.ccy, chart.compare || (sheetKey && COMMODITIES[sheetKey].noLanded));
  const press = (id, on, off) => { $(id).setAttribute('aria-pressed', String(on)); $(id).disabled = !!off; };
  press('chart-log', chart.log && !chart.compare, chart.compare);
  press('chart-draw', chart.draw && !chart.compare, chart.compare);
  ['chart-timeframes', 'chart-ccy'].forEach(id => layoutSegmented($(id)));
}

async function renderChart() {
  const key = sheetKey, token = ++chart.token;
  const box = $('chart-container'), readout = $('chart-readout');
  const say = msg => { destroyChart(); box.innerHTML = `<div class="chart-loading" role="status">${msg}</div>`; readout.textContent = ''; $('chart-data-range').textContent = ''; $('chart-source').textContent = ''; };
  if (!chart.api) say('Loading chart…');
  try { await Promise.all([vendor('chartist-lite'), vendor('chartist-lite-transforms')]); }
  catch (e) { if (token === chart.token) say('The charting library could not be loaded. Check your connection, then pick a range to try again.'); return; }
  if (token !== chart.token || sheetKey !== key) return;

  const other = chart.compare || null;
  const [a, b] = await Promise.all([chartBody(COMMODITIES[key].yahooSymbol), other ? chartBody(COMMODITIES[other].yahooSymbol) : null]);
  if (token !== chart.token || sheetKey !== key) return;
  let bars = a.body ? barsFor(a.body, chart.range) : [];
  if (bars.length < 2) { say(a.body ? 'There is not enough history for this range. Try a longer one.' : 'The chart could not be loaded. Check your connection, then pick a range to try again.'); return; }

  let note = '';
  const rupees = chart.ccy === 'inr' && !other && !COMMODITIES[key].noLanded;
  if (rupees) {
    const r = await toRupees(key, bars);
    if (token !== chart.token) return;
    bars = r.bars;
    note = r.ownFx ? 'Landed price at each day’s USD/INR and today’s duty.' : 'Landed price at today’s USD/INR and today’s duty.';
  }

  let second = null;
  if (other) {
    second = b.body ? barsFor(b.body, chart.range) : [];
    const start = second.length ? Math.max(bars[0].time, second[0].time) : 0;
    bars = bars.filter(x => x.time >= start); second = second.filter(x => x.time >= start);
    if (bars.length < 2 || second.length < 2) { say(`${escapeHtml(COMMODITIES[other].name)} has no history to compare for this range.`); return; }
  }
  chart.flat = !other && bars.filter(x => x.high === x.low).length > bars.length / 2;
  syncChartControls();

  destroyChart();
  box.innerHTML = '';
  $('chart-rail').hidden = !chart.draw || !!other; // settle the width before the chart fits itself to it
  const name = COMMODITIES[key].name;
  const line = resolveColor(COMMODITIES[key].accentColor);
  const p = precisionFor(bars[bars.length - 1].close);
  const money = v => (rupees ? fmtINR(v, Math.min(p, 2)) : fmtUSD(v, p || 2));
  const day = t => new Date(t * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const iso = t => new Date(t * 1000).toISOString().slice(0, 10); // bars are dates, not instants
  const axisText = other ? v => `${signed(v, 1)}%` : v => v.toLocaleString(rupees ? 'en-IN' : 'en-US', { minimumFractionDigits: p, maximumFractionDigits: p });
  const label = other ? `${name} and ${COMMODITIES[other].name}, percentage change` : `${name}, ${rupees ? 'landed price in rupees' : 'international price in dollars'}`;
  const api = chart.api = ChartistLite.createChart(box, chartOptions(label, axisText));
  const priceFormat = other ? { precision: 1, minMove: 0.1 } : { precision: p, minMove: 10 ** -p };
  let show;

  if (other) {
    const pct = list => list.map(x => ({ time: iso(x.time), value: (x.close / list[0].close - 1) * 100 }));
    const da = pct(bars), db = pct(second);
    const alt = api.addSeries(ChartistLite.LineSeries, { color: resolveColor('var(--t3)'), lineWidth: 2, priceFormat, priceLineVisible: false, title: COMMODITIES[other].name });
    chart.main = api.addSeries(ChartistLite.LineSeries, { color: line, lineWidth: 2, priceFormat, priceLineVisible: false, title: name });
    alt.setData(db); chart.main.setData(da);
    ChartistLite.createPriceLine(chart.main, { price: 0, color: resolveColor('var(--t4)', 0.7), lineStyle: 'dashed', axisLabelVisible: false });
    show = param => {
      const x = param?.seriesData?.get(chart.main)?.value ?? da[da.length - 1].value, y = param?.seriesData?.get(alt)?.value ?? db[db.length - 1].value;
      readout.innerHTML = `<span class="ro-pair"><i style="background:${line}"></i>${escapeHtml(name)} <b>${pctText(x)}</b></span><span class="ro-pair"><i style="background:var(--t3)"></i>${escapeHtml(COMMODITIES[other].name)} <b>${pctText(y)}</b></span>`;
    };
    note = 'Change from the first date, in dollars.';
  } else {
    const type = shownType();
    const look = {
      line: { color: line, lineWidth: 2 },
      area: { lineColor: line, lineWidth: 2, topColor: resolveColor(COMMODITIES[key].accentColor, 0.28), bottomColor: resolveColor(COMMODITIES[key].accentColor, 0) },
      baseline: { lineWidth: 2 },
    }[type];
    const made = ChartistLiteTransforms.applyChartType(type, bars.map(x => ({ ...x, time: iso(x.time) })), { series: { ...look, title: name, priceFormat } });
    const byPrice = !!ChartistLiteTransforms.chartType(type).irregularTime;
    if (made.data.length < 2) { say('The price has not moved enough in this range for this chart style. Try a longer range or another style.'); return; }
    // Volume goes in first so that prices are drawn over it. Bricks and boxes span several days, so they have none.
    if (!byPrice && bars.some(x => x.volume > 0)) {
      const vu = resolveColor('var(--up)', 0.3), vd = resolveColor('var(--down)', 0.3);
      const vol = api.addSeries(ChartistLite.HistogramSeries, { priceScaleId: 'volume', lastValueVisible: false, priceLineVisible: false });
      vol.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
      vol.setData(bars.map(x => ({ time: iso(x.time), value: x.volume, color: x.close >= x.open ? vu : vd })));
    }
    chart.main = api.addSeries(made.definition, made.options);
    chart.main.setData(made.data);
    const at = new Map(bars.map((x, i) => [iso(x.time), i]));
    show = param => {
      const i = param && at.has(param.time) ? at.get(param.time) : bars.length - 1;
      const x = bars[i], move = i ? (x.close / bars[i - 1].close - 1) * 100 : null;
      const ohlc = chart.flat ? '' : `<span>O <b>${money(x.open)}</b></span><span>H <b>${money(x.high)}</b></span><span>L <b>${money(x.low)}</b></span>`;
      readout.innerHTML = `<div class="ro-main"><b>${money(x.close)}</b><span class="${dirClass(move)}">${pctText(move)}</span></div><div class="ro-sub"><span>${day(x.time)}${chart.flat ? ', settled' : ''}</span>${ohlc}</div>`;
    };
    const size = made.info?.brick ?? made.info?.box;
    const about = {
      baseline: 'Green is above the first price in this range and red is below it.',
      heikinAshi: 'Heikin Ashi candles are averages, not traded prices.',
      renko: `Each brick is a move of ${isNum(size) ? money(size) : 'a fixed size'}. Time is not evenly spaced.`,
      lineBreak: 'A new line forms only when the close passes the last three lines. Time is not evenly spaced.',
      kagi: 'The line turns after a 4% reversal. Time is not evenly spaced.',
      pointFigure: `Each box is ${isNum(size) ? money(size) : 'a fixed move'}, with a 3-box reversal. Time is not evenly spaced.`,
    }[type];
    if (about) note = `${about}${note ? ' ' + note : ''}`;
  }
  show();
  api.subscribeCrosshairMove(show);
  api.timeScale().fitContent();
  if (!reduceMotion()) box.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 700, easing: EASE_OUT });

  const venue = COMMODITIES[key].exchange && !rupees && !other ? `${COMMODITIES[key].exchange} futures. ` : '';
  $('chart-data-range').textContent = `${venue}${note ? note + ' ' : ''}${day(bars[0].time)} to ${day(bars[bars.length - 1].time)}${a.stale ? ', saved copy' : ''}.`;
  $('chart-source').textContent = 'Data: Yahoo Finance. Chart: Chartist Lite.';
  attachDrawings();
}

// ── DRAWINGS (saved on this device, separately for dollars and rupees) ──
async function attachDrawings() {
  const rail = $('chart-rail'), api = chart.api, id = `cpt_draw_${sheetKey}_${chart.ccy}`;
  const on = chart.draw && !chart.compare;
  if (chart.tools) { chart.tools.destroy(); chart.tools = null; }
  rail.replaceChildren(); rail.hidden = !on;
  if (!api || chart.compare || !(on || store.get(id))) return;
  try { await vendor('chartist-lite-drawings'); }
  catch (e) { chart.draw = false; rail.hidden = true; syncChartControls(); showToast('The drawing tools could not be loaded'); return; }
  if (chart.api !== api || on !== (chart.draw && !chart.compare)) return; // the chart changed while the tools were loading
  const row = matchMedia('(max-width: 1023px)').matches;
  chart.tools = ChartistLiteDrawings.createDrawingTools(api, chart.main, {
    toolbar: on ? { container: rail, variant: row ? 'bar' : 'rail' } : false,
    tools: ChartistLiteDrawings.BASIC_TOOLS.filter(t => t.group !== 'positions'),
    shortcuts: on,
    persist: { key: id, storage: { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) } },
  });
}

// The plot changes size with the rail and in the expanded view: if every bar was in view, keep it so.
function keepFitted(change) {
  const api = chart.api, view = api && api.timeScale().getVisibleLogicalRange();
  change();
  if (view && view.from <= 1) requestAnimationFrame(() => requestAnimationFrame(() => { if (chart.api === api) api.timeScale().fitContent(); }));
}

function setExpanded(on) {
  if (on === $('chart-sheet').classList.contains('expanded')) return;
  keepFitted(() => $('chart-sheet').classList.toggle('expanded', on));
  const b = $('chart-expand');
  b.setAttribute('aria-pressed', String(on));
}

// ── THEME ──
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  syncThemeColor(theme);
  updateThemeButton(theme);
  if (sheetKey && chart.api) renderChart();
}
function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  store.set(THEME_KEY, next);
  revealTheme($('theme-toggle'), () => applyTheme(next));
}
function updateThemeButton(theme) {
  $('theme-icon').innerHTML = theme === 'dark' ? SVG_ICONS.sun : SVG_ICONS.moon;
  $('theme-toggle').setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
}

// ── STATUS (honest about CACHED / STALE) ──
// Indicative levels are always present, so only count real quotes (live or cached).
const hasLivePrices = () => Object.values(state.prices).some(p => p && !p.isApprox);

function statusModel() {
  const age = state.lastSuccess ? Date.now() - state.lastSuccess : Infinity;
  const partial = state.notRefreshed.length + (state.fxFresh || state.fromCache ? 0 : 1);
  if (!hasLivePrices()) return state.isLoading ? { k: 'LOADING', cls: 'warn' } : { k: 'OFFLINE', cls: 'bad' };
  if (navigator.onLine === false) return { k: 'OFFLINE', cls: 'bad' };
  if (state.fromCache) return { k: 'CACHED', cls: 'warn' };
  if (age > PRICE_STALE_MS) return { k: 'STALE', cls: 'warn' };
  if (partial > 0) return { k: `PARTIAL · ${partial}`, cls: 'warn' };
  return { k: 'LIVE', cls: '' };
}

function updateStatus() {
  const pill = $('status-pill'), text = $('status-text'), m = statusModel();
  pill.className = `status-pill ${m.cls}`;
  if (text.textContent !== m.k) text.textContent = m.k;
  const tips = {
    LIVE: 'Prices refreshed within the last 20 minutes (spot metals about every minute)',
    CACHED: 'Showing prices saved in your browser; a live refresh has not succeeded yet',
    STALE: 'The price data is more than 20 minutes old',
    OFFLINE: 'No network connection or no data available',
    LOADING: 'Loading prices',
  };
  pill.title = tips[m.k] || 'Some commodities could not be refreshed in the latest cycle';
}

function updateStatusLine() {
  const el = $('status-line'), m = statusModel();
  const next = state.nextPollAt ? Math.max(0, Math.ceil((state.nextPollAt - Date.now()) / 1000)) : null;
  const countdown = state.refreshing ? 'Refreshing now…' : next != null ? `Next refresh in ${next}s` : 'Auto-refresh is paused while this tab is hidden';
  const when = state.lastUpdate ? `${fmtTime(state.lastUpdate)} (${fmtAge(Date.now() - state.lastUpdate.getTime())})` : '';
  let msg, cls = '';
  if (!hasLivePrices()) {
    msg = state.isLoading ? 'Fetching live prices…' : `Cannot reach the price feeds. Check your connection. ${countdown}`;
    cls = state.isLoading ? '' : 'bad';
  } else if (m.k === 'OFFLINE') { msg = `You appear to be offline. Showing saved prices from ${when}.`; cls = 'bad'; }
  else if (state.fromCache) { msg = `Showing saved prices from ${when}. ${state.refreshing ? 'Fetching live data…' : 'Live refresh has not succeeded yet. ' + countdown}`; cls = 'warn'; }
  else if (m.k === 'STALE') { msg = `Prices are stale. Last update ${when}. ${countdown}`; cls = 'warn'; }
  else if (m.k.startsWith('PARTIAL') && state.noSnapshot) { msg = `The price snapshot is not reachable. Spot metals are live; other prices return when the feed is back. ${countdown}`; cls = 'warn'; }
  else if (m.k.startsWith('PARTIAL')) { msg = `Updated ${when}. ${state.notRefreshed.length ? state.notRefreshed.length + ' commodities could not refresh' : 'USD/INR is a saved value'}. ${countdown}`; cls = 'warn'; }
  else msg = `Updated ${when}. ${countdown}`;
  if (el.textContent !== msg) el.textContent = msg;
  el.className = `status-line ${cls}`;
}

// ── CONTROLS ──
function layoutSegmented(seg) {
  const act = seg.querySelector('.seg-btn.active'), thumb = seg.querySelector('.seg-thumb');
  if (!act || !act.offsetWidth) { seg.classList.remove('has-thumb'); return; }
  thumb.style.width = act.offsetWidth + 'px';
  thumb.style.transform = `translateX(${act.offsetLeft}px)`;
  seg.classList.add('has-thumb');
  if (!seg.classList.contains('seg-ready')) requestAnimationFrame(() => requestAnimationFrame(() => seg.classList.add('seg-ready')));
  if (seg.scrollWidth > seg.clientWidth + 1) seg.scrollTo({ left: act.offsetLeft - (seg.clientWidth - act.offsetWidth) / 2, behavior: reduceMotion() ? 'auto' : 'smooth' });
}
function layoutAllSegmented() { document.querySelectorAll('.segmented').forEach(layoutSegmented); }

function syncControls() {
  const press = (sel, on) => document.querySelectorAll(sel).forEach(b => { const v = on(b); b.classList.toggle('active', v); b.setAttribute('aria-pressed', String(v)); });
  press('#category-tabs .seg-btn', b => b.dataset.cat === state.activeCategory);
  press('#view-seg .seg-btn', b => b.dataset.view === state.view);
  $('sort-select').value = state.sortBy;
  $('sort-wrap').hidden = state.view === 'map';
  $('period-wrap').hidden = state.view !== 'map';
  const input = $('commodity-search');
  if (input.value !== state.searchQuery) input.value = state.searchQuery;
  $('search-clear').hidden = !state.searchQuery;
  $('search-field').classList.toggle('has-value', !!state.searchQuery);
  updateWatchCount();
  layoutSegmented($('category-tabs')); layoutSegmented($('view-seg'));
}

function setView(patch) { Object.assign(state, patch); syncControls(); renderBoard(); urlWrite('replace'); }
const filterCategory = cat => setView({ activeCategory: CATEGORIES.includes(cat) ? cat : 'all' });
const setSortBy = v => setView({ sortBy: SORTS.includes(v) ? v : 'default' });
function setLayout(v) { store.set(VIEW_KEY, v); setView({ view: VIEWS.includes(v) ? v : 'cards' }); }
let searchUrlTimer = null;
function filterSearch(value) {
  state.searchQuery = value || '';
  syncControls(); renderBoard();
  clearTimeout(searchUrlTimer);
  searchUrlTimer = setTimeout(() => urlWrite('replace'), 300);
}
function clearSearch(focus) { setView({ searchQuery: '' }); if (focus) $('commodity-search').focus(); }

// ── DEEP LINKS (#cat=energy&q=oil&sort=gainers&view=table&chart=gold) ──
function parseUrl(hashText = location.hash) {
  const hash = new URLSearchParams(hashText.replace(/^#/, ''));
  const cat = hash.get('cat') || new URLSearchParams(location.search).get('cat'); // ?cat= is a legacy docs link
  const sort = hash.get('sort'), key = hash.get('chart'), view = hash.get('view');
  return {
    cat: CATEGORIES.includes(cat) ? cat : 'all',
    q: (hash.get('q') || '').slice(0, 80),
    sort: SORTS.includes(sort) ? sort : 'default',
    view: VIEWS.includes(view) ? view : null,
    chart: key && COMMODITIES[key] ? key : null,
  };
}
function buildUrl() {
  const p = new URLSearchParams();
  if (state.activeCategory !== 'all') p.set('cat', state.activeCategory);
  if (state.searchQuery.trim()) p.set('q', state.searchQuery.trim());
  if (state.sortBy !== 'default') p.set('sort', state.sortBy);
  if (state.view !== 'cards') p.set('view', state.view);
  if (sheetKey) p.set('chart', sheetKey);
  const search = new URLSearchParams(location.search); search.delete('cat');
  return location.pathname + (search.toString() ? `?${search}` : '') + (p.toString() ? `#${p}` : '');
}
let lastAppliedSig = '';
function urlWrite(mode) {
  try {
    const url = buildUrl();
    if (mode === 'push') history.pushState({ cpt: 1 }, '', url); else history.replaceState(history.state, '', url);
    lastAppliedSig = JSON.stringify(parseUrl(url.split('#')[1] || ''));
  } catch (e) { /* file:// or sandboxed */ }
}
function applyUrlState() {
  const u = parseUrl(), sig = JSON.stringify(u);
  if (sig === lastAppliedSig) return;
  lastAppliedSig = sig;
  const next = { activeCategory: u.cat, searchQuery: u.q, sortBy: u.sort, view: u.view || 'cards' };
  if (Object.keys(next).some(k => state[k] !== next[k])) { Object.assign(state, next); syncControls(); renderBoard(); }
  if (u.chart) { if (sheetKey !== u.chart) openSheet(u.chart, { fromUrl: true }); } else closeSheet({ fromPop: true });
}

// ── TOAST, SHARE, EXPORT ──
let toastTimer = null;
function showToast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

function buildShare(key) {
  const c = COMMODITIES[key], p = state.prices[key], lines = [];
  if (!p || !isNum(p.price)) lines.push(`${c.name}: price currently unavailable`);
  else {
    lines.push(`${c.name}${c.exchange ? ` (${c.exchange})` : ''}: ${fmtUSD(p.price)} per ${c.intlUnit}${hasChange(p) ? ` (${pctText(p.changePct)})` : ''}`);
    const l = calcIndiaLanded(key);
    if (c.noLanded) lines.push(`${c.noLanded.text} (${c.noLanded.tag}).`);
    else if (l) lines.push(`India landed: ${c.show10g ? `${fmtINR(l.per10g, 0)}/10g` : `${inr(l.perUnit)}/${c.indiaUnit}`} including duty (${getDuty(c).label})`);
    if (p.isApprox) lines.push(`Indicative level as of ${indicativeAsOf(c)}.`);
    else if (p.settled) lines.push(`Settlement of ${fmtTime(new Date(p.settled)).split(',')[0]}.`);
    else if (state.fromCache || isPriceStale(p)) lines.push(`Saved price from ${fmtTime(new Date(p.ts || Date.now()))}, not live.`);
  }
  lines.push('For illustrative purposes only. Not NSE/MCX data.', 'via @MrChartist');
  return { title: `${c.name} price, Commodity Price Tracker`, text: lines.join('\n'), url: `${SITE_URL}#chart=${key}` };
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall through */ }
  }
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { /* unsupported */ }
  ta.remove();
  return ok;
}

async function shareCommodity(key) {
  const d = buildShare(key);
  if (navigator.share) {
    try { await navigator.share(d); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  showToast(await copyText(`${d.text}\n${d.url}`) ? 'Price copied to clipboard' : 'Unable to copy. Please copy manually.');
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

// A 1080 × 1080 picture of the price, drawn on the device.
async function saveImage(key) {
  const c = COMMODITIES[key], p = state.prices[key], h = headline(key);
  if (!p) { showToast('Prices have not loaded yet'); return; }
  try { await Promise.all(['800 90px "Plus Jakarta Sans"', '500 30px Inter'].map(f => document.fonts.load(f))); } catch (e) { /* system fonts */ }
  const S = 1080, M = 84, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d'), display = '"Plus Jakarta Sans", system-ui, sans-serif', body = 'Inter, system-ui, sans-serif', mat = resolveColor(c.accentColor);
  const text = (t, px, py, font, color, align = 'left') => { x.font = font; x.fillStyle = color; x.textAlign = align; x.fillText(t, px, py); return x.measureText(t).width; };
  const fit = (t, weight, size, max, fam) => { do { x.font = `${weight} ${size}px ${fam}`; size -= 2; } while (x.measureText(t).width > max && size > 24); return `${weight} ${size + 2}px ${fam}`; };
  x.fillStyle = '#0B0B0E'; x.fillRect(0, 0, S, S);
  // Brand symbol, from the same paths as the page
  x.save(); x.translate(M - 8, 64); x.scale(84 / 1024, 84 / 1024); x.translate(512, 512); x.scale(0.9053, 0.9053); x.translate(-598.5, -627); x.fillStyle = '#fff';
  document.querySelectorAll('#mc-symbol path').forEach(n => x.fill(new Path2D(n.getAttribute('d')))); x.restore();
  text('Commodity Price Tracker', M + 96, 118, `700 32px ${display}`, '#fff');
  text(new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), S - M, 118, `500 26px ${body}`, '#A1A1AA', 'right');
  text(c.name, M, 268, fit(c.name, 700, 58, S - 2 * M, display), '#fff');
  text(h.value == null ? 'World price' : `Landed in India${h.purity ? `, ${h.purity}` : ''}`, M, 326, `500 30px ${body}`, '#A1A1AA');
  const big = h.value == null ? fmtUSD(p.price) : h.text;
  const unit = h.value == null ? `per ${c.intlUnit}` : h.unit;
  const w = text(big, M, 462, fit(big, 800, 128, S - 2 * M - 200, display), '#fff');
  text(unit, M + w + 16, 462, `600 34px ${body}`, '#A1A1AA');
  const hist = histOf(key);
  if (hist) {
    const lo = Math.min(...hist.c), hi = Math.max(...hist.c), W = S - 2 * M, top = 530, H = 210;
    const pts = hist.c.map((v, i) => [M + i / (hist.c.length - 1) * W, top + H - (v - lo) / (hi - lo || 1) * H]);
    x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
    x.strokeStyle = mat; x.lineWidth = 6; x.lineJoin = x.lineCap = 'round'; x.stroke();
    x.beginPath(); x.arc(...pts[pts.length - 1], 11, 0, 7); x.fillStyle = '#fff'; x.fill();
    text(`3 months ${pctText(periodPct(key, 'q'))}`, S - M, 326, `600 30px ${body}`, '#fff', 'right');
  }
  const r = costParts(key);
  if (r) {
    const W = S - 2 * M, cut = W * (r.goods / r.total);
    x.fillStyle = mat; x.fillRect(M, 800, Math.max(0, cut - 3), 28);
    x.fillStyle = '#fff'; if (r.duty > 0) x.fillRect(M + cut + 3, 800, W - cut - 3, 28);
    text(`Goods ${inr(r.goods)}`, M, 876, `600 30px ${body}`, '#fff');
    text(`Duty ${inr(r.duty)}`, S - M, 876, `600 30px ${body}`, '#fff', 'right');
  }
  const status = p.isApprox ? `Indicative level, ${fmtDate(indicativeAsOf(c))}` : tickInfo(p).text;
  text(`World price ${fmtUSD(p.price)} per ${c.intlUnit}${hasChange(p) ? `, ${pctText(p.changePct)} today` : ''}`, M, 944, `500 26px ${body}`, '#A1A1AA');
  text(`${status}. Not NSE or MCX data. Illustrative only.`, M, 984, `500 24px ${body}`, '#8E8E96');
  text('commodity.mrchartist.com  |  @MrChartist', M, 1024, `600 24px ${body}`, '#fff');
  const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
  const file = new File([blob], `${key}-landed-price.png`, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: c.name }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  download(blob, file.name);
  showToast('Image saved');
}

function downloadCsv() {
  const cell = v => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const n = (v, d = 4) => (isNum(v) ? +v.toFixed(d) : '');
  const rows = [['Commodity', 'Symbol', 'Category', 'International price (USD)', 'International unit', 'Landed price (INR)', 'Landed unit', 'Duty rate %', 'Duty per unit (INR)', 'Day %', '1 week %', '1 month %', '1 year %', 'USD/INR', 'Price status']];
  for (const k of getVisibleKeys()) {
    const c = COMMODITIES[k], p = state.prices[k], r = costParts(k);
    rows.push([c.name, c.symbol, c.categoryLabel, n(p && p.price), c.intlUnit, n(r && r.total, 2), c.indiaUnit, c.noLanded ? '' : n(getDuty(c).rate * 100, 2), n(r && r.duty, 2), ...['d', 'w', 'm', 'y'].map(x => n(periodPct(k, x), 2)), n(state.usdInr), p ? (p.isApprox ? `Indicative ${indicativeAsOf(c)}` : tickInfo(p).text) : 'Unavailable']);
  }
  download(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }), `commodity-landed-prices-${new Date().toISOString().slice(0, 10)}.csv`);
  showToast(`${rows.length - 1} rows saved`);
}

// ── REFRESH + POLLING ──
let inflight = null, pollTimer = null;

function setRefreshUi(busy) { const b = $('refresh-btn'); b.disabled = busy; b.setAttribute('aria-busy', String(busy)); }

let calcPainted = false;
function onDataChanged() {
  if (viewSignature(getVisibleKeys()) !== renderedSig) renderBoard(); else updateBoard();
  renderRates(); renderSummary(); renderCalc(calcPainted); calcPainted = true;
  renderSheetLive();
  if (sheetKey && $('alert-sec').hidden) renderAlerts(); // a deep link can open the sheet before prices arrive
  updateStatus(); updateStatusLine();
  checkAlerts();
}

function scheduleNextPoll() {
  clearTimeout(pollTimer);
  if (document.hidden) { state.nextPollAt = null; return; }
  const ms = state.failedCycles > 0 ? POLL_RETRY_MS : POLL_INTERVAL_MS;
  state.nextPollAt = Date.now() + ms;
  pollTimer = setTimeout(refreshPrices, ms);
}

function refreshPrices() {
  if (inflight) return inflight;
  clearTimeout(pollTimer);
  state.refreshing = true; state.nextPollAt = null;
  setRefreshUi(true); updateStatusLine();
  inflight = (async () => {
    try {
      // Open interest is weekly: load once, then at most hourly. Never blocks prices.
      if (!state.oi || Date.now() - (state.oiAt || 0) > 3600000) fetchOi().then(() => { state.oiAt = Date.now(); renderSheetLive(); });
      await fetchAllPrices();
    } catch (e) { console.warn('Refresh failed:', e && e.message); state.failedCycles++; state.isLoading = false; }
    finally { state.refreshing = false; inflight = null; setRefreshUi(false); onDataChanged(); scheduleNextPoll(); }
  })();
  return inflight;
}

// ── KEYBOARD ──
document.addEventListener('keydown', e => {
  const t = e.target, editing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (isSheetOpen()) {
    const inChart = t && t.closest && t.closest('#chart-stage'); // the chart has its own arrow and Escape keys
    if (e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); if ($('chart-sheet').classList.contains('expanded')) setExpanded(false); else closeSheet(); }
    else if (!editing && !inChart && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); stepSheet(e.key === 'ArrowLeft' ? -1 : 1); }
    else if (e.key === 'Tab') {
      const f = [...$('chart-sheet').querySelectorAll('button, [href], input, select, summary, [tabindex="0"]')].filter(el => !el.disabled && el.offsetParent !== null);
      const edge = e.shiftKey ? f[0] : f[f.length - 1];
      if (document.activeElement === edge || document.activeElement === $('chart-sheet') || !$('chart-sheet').contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
    }
    return;
  }
  if (e.key === '/' && !editing) { e.preventDefault(); $('commodity-search').focus(); $('commodity-search').select(); }
  else if (e.key === 'Escape') { if (state.searchQuery) clearSearch(false); else if (t && t.id === 'commodity-search') t.blur(); }
});

// ── PULL TO REFRESH (touch devices; installed apps have no browser refresh) ──
function initPullToRefresh() {
  if (!matchMedia('(pointer: coarse)').matches) return;
  const el = document.createElement('div');
  el.className = 'ptr'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>';
  document.body.appendChild(el);
  const THRESHOLD = 76;
  let startY = null, pull = 0;
  const reset = () => { el.style.transform = ''; el.classList.remove('pulling', 'ready'); pull = 0; startY = null; };
  addEventListener('touchstart', e => { startY = scrollY > 0 || isSheetOpen() || e.touches.length !== 1 || e.target.closest('input[type="range"]') ? null : e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => {
    if (startY == null) return;
    const dy = e.touches[0].clientY - startY;
    if (dy <= 0 || scrollY > 0) { if (pull) reset(); return; }
    pull = Math.min(dy * 0.5, THRESHOLD + 24);
    el.classList.add('pulling'); el.classList.toggle('ready', pull >= THRESHOLD);
    el.style.transform = `translate(-50%, ${pull - 44}px) rotate(${pull * 4}deg)`;
  }, { passive: true });
  addEventListener('touchend', () => {
    if (startY == null) return;
    const go = pull >= THRESHOLD;
    reset();
    if (go) { refreshPrices(); if (navigator.vibrate) navigator.vibrate(8); }
  }, { passive: true });
  addEventListener('touchcancel', reset, { passive: true });
}

// ── EVENTS ──
function bindEvents() {
  initPullToRefresh(); initSheetDrag();
  const on = (id, type, fn) => $(id).addEventListener(type, fn);
  const segment = (id, attr, fn) => on(id, 'click', e => { const b = e.target.closest('.seg-btn'); if (b && !b.disabled) fn(b.dataset[attr]); });
  on('theme-toggle', 'click', toggleTheme);
  on('refresh-btn', 'click', () => refreshPrices());
  segment('category-tabs', 'cat', filterCategory);
  segment('view-seg', 'view', setLayout);
  on('sort-select', 'change', e => setSortBy(e.target.value));
  on('map-period', 'change', e => { mapPeriod = e.target.value; renderBoard(); });
  on('commodity-search', 'input', e => filterSearch(e.target.value));
  on('search-clear', 'click', () => clearSearch(true));
  on('csv-btn', 'click', downloadCsv);

  on('chart-close', 'click', () => closeSheet());
  on('sheet-prev', 'click', () => stepSheet(-1));
  on('sheet-next', 'click', () => stepSheet(1));
  on('chart-modal', 'click', e => { if (e.target === e.currentTarget) closeSheet(); });
  const redraw = patch => { Object.assign(chart, patch); syncChartControls(); renderChart(); };
  segment('chart-timeframes', 'range', range => { store.set('cpt_chart_range', range); redraw({ range }); });
  on('chart-type', 'change', e => { store.set('cpt_chart_type', e.target.value); redraw({ type: e.target.value }); });
  on('chart-log', 'click', () => redraw({ log: !chart.log }));
  on('chart-draw', 'click', () => { chart.draw = !chart.draw; syncChartControls(); keepFitted(attachDrawings); });
  on('chart-expand', 'click', () => setExpanded(!$('chart-sheet').classList.contains('expanded')));
  segment('chart-ccy', 'ccy', ccy => redraw({ ccy }));
  on('chart-compare', 'change', e => redraw({ compare: e.target.value }));
  on('alert-form', 'submit', e => {
    e.preventDefault();
    if (addAlert(sheetKey, parseFloat($('alert-level').value))) { e.target.reset(); renderAlerts(); showToast('Alert set'); }
    else showToast('Enter a price that is different from the current one');
  });

  // Fetch the chart library as soon as a finger or pointer lands on a card, a moment before the click.
  $('commodity-grid').addEventListener('pointerover', e => {
    const b = e.target.closest('[data-action="open"]');
    if (b && COMMODITIES[b.dataset.key]?.yahooSymbol) { vendor('chartist-lite').catch(() => {}); vendor('chartist-lite-transforms').catch(() => {}); }
  }, { passive: true });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const key = b.dataset.key || sheetKey;
    switch (b.dataset.action) {
      case 'open': openSheet(key, { trigger: b }); break;
      case 'watch': toggleWatch(key); break;
      case 'share': shareCommodity(key); break;
      case 'image': saveImage(key); break;
      case 'calc': closeSheet(); setCalcKey(key); $('calc').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' }); $('calc-qty').focus({ preventScroll: true }); break;
      case 'sort': setSortBy(b.dataset.sort); break;
      case 'alert-del': alerts = alerts.filter(a => a.id !== b.dataset.id); saveAlerts(); renderAlerts(); $('alert-level').focus(); break;
      case 'clear-search': clearSearch(true); break;
      case 'show-all': filterCategory('all'); break;
    }
  });

  addEventListener('popstate', applyUrlState);
  addEventListener('hashchange', applyUrlState);
  addEventListener('storage', e => {
    if (e.key === WATCH_KEY) { loadWatchlist(); updateWatchCount(); renderBoard(); }
    if (e.key === ALERT_KEY) { loadAlerts(); if (sheetKey) renderAlerts(); }
  });
  addEventListener('online', () => refreshPrices());
  addEventListener('offline', () => { updateStatus(); updateStatusLine(); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layoutAllSegmented, 120); });
  const onScroll = () => document.body.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Follow system theme changes until the user picks one
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (!store.get(THEME_KEY)) applyTheme(systemTheme()); });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearTimeout(pollTimer); state.nextPollAt = null; return; }
    if (!state.lastSuccess || Date.now() - state.lastSuccess > 15000) refreshPrices(); else scheduleNextPoll();
    updateStatus(); updateStatusLine();
  });

  // 1 s heartbeat for the countdown; cheaper housekeeping every 30 s
  let beat = 0;
  setInterval(() => {
    if (document.hidden) return;
    updateStatusLine();
    if (++beat % 30 === 0) { updateStatus(); updateTickLabels(); }
  }, 1000);
}

function init() {
  updateThemeButton(currentTheme());
  loadWatchlist(); loadAlerts();
  // Older versions kept one chart copy per range; free that space.
  try { Object.keys(localStorage).filter(k => k.startsWith('cpt_chart2_')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* storage blocked */ }
  const u = parseUrl(), saved = store.get(VIEW_KEY);
  state.activeCategory = u.cat; state.searchQuery = u.q; state.sortBy = u.sort;
  state.view = u.view || (VIEWS.includes(saved) ? saved : 'cards');
  lastAppliedSig = JSON.stringify(u);

  hydrateFromCache();
  initCalc();
  bindEvents();
  syncControls();
  renderBoard(false);
  onDataChanged();
  if (u.chart) openSheet(u.chart, { fromUrl: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutAllSegmented);
  requestAnimationFrame(layoutAllSegmented);
  refreshPrices();
  loadSparks();
}
init();
