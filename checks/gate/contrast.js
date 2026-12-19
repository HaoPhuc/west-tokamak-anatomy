// Text contrast for one state, after common.js: `await checkContrast('home hologram');`
// It measures each visible text element's colour against the solid backgrounds behind it (WCAG 2: 4.5:1, or 3:1 for
// text of 24 px, or 18.7 px bold). Text over a gradient, an image, a backdrop filter or the WebGL canvas cannot be
// measured this way: it is counted as unmeasured and listed, so you look at those in a screenshot instead.
// Config: contrastSkip (selector to leave out), contrastMin (4.5).
const __px = (() => { const c = document.createElement('canvas'); c.width = c.height = 1; return c.getContext('2d', { willReadFrequently: true }); })();
function rgba(str) {
  // Let the browser convert any CSS colour (rgb, hex, oklch, color-mix…) to 8-bit sRGB.
  __px.clearRect(0, 0, 1, 1);
  __px.fillStyle = '#000'; __px.fillStyle = str;
  __px.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = __px.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const over = (top, under) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1); };

function backdropOf(e) {
  // Collect backgrounds from the element up; stop at the first opaque one. null = not measurable.
  const layers = [];
  for (let p = e; p; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.backgroundImage !== 'none' || (cs.backdropFilter && cs.backdropFilter !== 'none')) return null;
    if (p.tagName === 'CANVAS') return null;
    const c = rgba(cs.backgroundColor);
    if (c[3] > 0) { layers.push(c); if (c[3] >= 0.999) break; }
    if (!p.parentElement) layers.push([255, 255, 255, 1]);
  }
  // Text that floats over the 3D view has the canvas behind it, whatever its own boxes say.
  return layers.reverse().reduce((acc, c) => (acc ? over(c, acc) : c), null);
}

async function checkContrast(state, o = {}) {
  const cfg = { contrastMin: 4.5, ...C, ...o };
  const canvases = $$('canvas').filter(shown).map(R);
  const low = [], unmeasured = [];
  let measured = 0, nSkipped = 0;
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const e = n.parentElement;
    if (!e || seen.has(e) || !shown(e) || e.closest('svg, [aria-hidden="true"], .sr-only, .visually-hidden')) continue;
    if (cfg.contrastSkip && e.closest(cfg.contrastSkip)) continue;
    seen.add(e);
    if (skipped(e)) { nSkipped++; continue; }
    const r = R(e);
    if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight) continue;
    const cs = getComputedStyle(e);
    let bg = backdropOf(e);
    // Text lying on the 3D view whose nearest opaque box is the page behind the canvas (not a panel over it) has
    // the drawing behind it: unmeasured.
    if (bg && canvases.some((c) => !clear(c, r))) {
      let panel = e;
      while (panel && rgba(getComputedStyle(panel).backgroundColor)[3] < 0.999) panel = panel.parentElement;
      if (!panel || $$('canvas').some((cv) => panel.contains(cv))) bg = null;
    }
    if (!bg) { unmeasured.push(nameOf(e)); continue; }
    const fg = over(rgba(cs.color), bg);
    const px = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
    const need = px >= 24 || (bold && px >= 18.66) ? 3 : cfg.contrastMin;
    measured++;
    const k = ratio(fg, bg);
    if (k < need - 0.005) low.push(`${nameOf(e)} ${k.toFixed(2)}:1`);
  }
  ok(`${state}: text contrast meets WCAG AA (${measured} measured)`, !low.length, low.slice(0, 8).join(', '));
  skipNote(`${state} contrast`, nSkipped);
  if (unmeasured.length) info(`note ${state}: ${unmeasured.length} text elements over gradients, glass or the 3D view were not measured; check them in a screenshot (${[...new Set(unmeasured)].slice(0, 6).join(', ')})`);
}
