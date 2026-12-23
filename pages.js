/* Docs, about and 404 pages: theme toggle, table of contents, duty filter and glossary search.
 * Loaded in <head> so the saved theme applies before the first paint. */
(function () {
  var root = document.documentElement;
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>';
  var light = window.matchMedia('(prefers-color-scheme: light)');
  function saved() { try { return localStorage.getItem('commodity-theme'); } catch (e) { return null; } }
  function apply(theme) {
    root.setAttribute('data-theme', theme);
    var meta = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < meta.length; i++) meta[i].setAttribute('content', theme === 'dark' ? '#000000' : '#F2F2F7');
    var b = document.getElementById('theme-toggle');
    if (!b) return;
    b.firstElementChild.innerHTML = theme === 'dark' ? SUN : MOON;
    b.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  apply(saved() || (light.matches ? 'light' : 'dark'));

  document.addEventListener('DOMContentLoaded', function () {
    var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
    apply(root.getAttribute('data-theme'));
    light.addEventListener('change', function () { if (!saved()) apply(light.matches ? 'light' : 'dark'); });
    var toggle = document.getElementById('theme-toggle');
    if (toggle) toggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('commodity-theme', next); } catch (e) { /* storage blocked */ }
      apply(next);
    });

    // Table of contents: always open on a wide screen, collapsed on a phone; marks the section in view.
    var box = document.getElementById('toc-box');
    if (box) {
      var wide = window.matchMedia('(min-width: 1024px)');
      var sync = function () { box.open = wide.matches; };
      sync(); wide.addEventListener('change', sync);
      all('#toc-box a').forEach(function (a) { a.addEventListener('click', function () { if (!wide.matches) box.open = false; }); });
      var links = all('[data-spy]'), secs = all('.dx-sec');
      var spy = function () {
        var cur = secs[0];
        secs.forEach(function (s) { if (s.getBoundingClientRect().top <= 120) cur = s; });
        if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = secs[secs.length - 1];
        links.forEach(function (a) {
          var on = a.dataset.spy === cur.id;
          a.classList.toggle('active', on);
          if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
        });
      };
      window.addEventListener('scroll', spy, { passive: true }); spy();
    }

    var top = document.getElementById('to-top');
    if (top) {
      var show = function () { top.classList.toggle('show', window.scrollY > 600); };
      window.addEventListener('scroll', show, { passive: true }); show();
      top.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
    }

    var seg = document.getElementById('duty-seg');
    if (seg) seg.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      all('#duty-seg button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); x.classList.toggle('active', x === b); });
      all('.dg').forEach(function (g) { g.hidden = b.dataset.f !== 'all' && g.dataset.cat !== b.dataset.f; });
    });

    var q = document.getElementById('gl-q');
    if (q) q.addEventListener('input', function () {
      var v = q.value.trim().toLowerCase(), n = 0;
      all('.gl-card').forEach(function (c) { var hit = !v || c.dataset.term.indexOf(v) > -1; c.hidden = !hit; if (hit) n++; });
      document.getElementById('gl-count').textContent = n + (n === 1 ? ' term' : ' terms');
      document.getElementById('gl-empty').hidden = n > 0;
    });
  });
})();
