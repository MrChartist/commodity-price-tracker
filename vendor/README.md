# Vendored files

Chartist Lite 0.1.0, built from https://github.com/MrChartist/Lite_Charts at commit `19791a1f2b05f27a36513dc697f56fc0aa4249ed` with `npm ci && npm run build`. The only change is that the source map comment is removed.

| File | Used for |
|---|---|
| `chartist-lite.iife.min.js` | The chart |
| `chartist-lite-transforms.iife.min.js` | Chart types such as Heikin Ashi, Renko and Kagi |
| `chartist-lite-drawings.iife.min.js` | Drawing tools, loaded only when they are used |

To update, build the library again, copy these three files from `dist/`, update the commit above, and bump `VERSION` in `sw.js`.
