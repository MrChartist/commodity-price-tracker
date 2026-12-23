/* Turns one chart file ({ currency, daily, weekly, monthly }, rows [t,o,h,l,c,v]) into the small summary behind
 * sparklines and period changes. Used by the browser and by scripts/fetch-charts.js, so both agree. */
(function (root) {
  const DAY = 86400;
  const PERIODS = { w: 7, m: 30, q: 91, y: 365 };

  function summarise(body) {
    const daily = (body && body.daily) || [];
    // Some contracts (cocoa) come back with almost no daily bars. Without them there is no honest trend to draw.
    if (daily.length < 20) return null;
    const last = daily[daily.length - 1];
    const ref = {};
    for (const [k, days] of Object.entries(PERIODS)) {
      const target = last[0] - days * DAY;
      let hit = null;
      for (let i = daily.length - 1; i >= 0; i--) if (daily[i][0] <= target) { hit = daily[i]; break; }
      ref[k] = hit ? hit[4] : null;
    }
    const year = daily.filter(r => r[0] >= last[0] - 365 * DAY);
    return {
      cur: body.currency || 'USD',
      t: last[0],
      last: last[4],
      c: daily.filter(r => r[0] >= last[0] - PERIODS.q * DAY).map(r => +r[4].toPrecision(6)),
      ref,
      hi: Math.max(...year.map(r => Math.max(r[2], r[4]))),
      lo: Math.min(...year.map(r => Math.min(r[3], r[4]))),
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { summarise };
  else root.summariseHistory = summarise;
})(typeof self !== 'undefined' ? self : this);
