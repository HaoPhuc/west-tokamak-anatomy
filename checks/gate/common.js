// common.js: helpers for the generic suites (layout.js, contrast.js, provenance.js), run by scripts/check.mjs.
// scripts/matrix.mjs inlines this file, the suites and the call that runs them into each step's `js`, after a line
// that sets window.__checkConfig from the matrix options, so every step is self-contained. To use the suites by
// hand, do the same: set __checkConfig, then these files, then e.g. `await settled(); await checkLayout('home');
// return finish();`. They are separate from the starter's own checks/common.js (different helpers, same driver).
const C = window.__checkConfig || {};
const A = window[C.hook || '__app'];
const out = [];
const $ = (sel) => document.getElementById(sel) || document.querySelector(sel);   // an id or a CSS selector
const $$ = (sel) => [...document.querySelectorAll(sel)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Exemptions, config `exempt`, each with the reason the behaviour is intended:
//   { skip: 'css selector', reason }  leaves matching elements out of the layout and contrast checks (a skip link,
//                                     superscript source chips); a WARN line per state says how many were left out.
//   { check: 'regex', reason }        a failing check line that matches prints as WARN with the reason.
// An exemption without a reason is itself a FAIL in every step: an unexplained exemption is a hidden failure.
const EXEMPT = (C.exempt || []).map((x) => ({ ...x, re: x.check ? new RegExp(x.check, 'i') : null, reason: (x.reason || '').trim() }));
const SKIPS = EXEMPT.filter((x) => x.skip);
const skipped = (e) => SKIPS.find((x) => e.closest(x.skip));
const skipNote = (state, n) => { if (n) out.push(`WARN exempt: ${state}: ${n} elements left out (${SKIPS.map((x) => `${x.skip} [${x.reason || 'no reason'}]`).join('; ')})`); };
const ok = (name, cond, detail = '') => {
  const line = name + (detail !== '' && detail != null ? ` (${detail})` : '');
  if (cond) return out.push('PASS ' + line);
  const x = EXEMPT.find((e) => e.re && e.re.test(line));
  return out.push(x && x.reason ? `WARN exempt: ${line} [${x.reason}]` : 'FAIL ' + line);
};
const info = (line) => out.push(line);
const shown = (e) => !!e && !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity !== 0;
const R = (e) => e.getBoundingClientRect();
const inside = (a, b, eps = 1) => a.left >= b.left - eps && a.right <= b.right + eps && a.top >= b.top - eps && a.bottom <= b.bottom + eps;
const clear = (a, b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5;
const until = async (fn, ms = 9000) => { const t = performance.now(); while (!fn() && performance.now() - t < ms) await sleep(50); return !!fn(); };
const nameOf = (e) => e.id ? '#' + e.id : (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);

// Wait until the page is still: fonts loaded, the hook's own settled() or hasDrawn() if it has one, then layout
// unchanged over several frames (no running glide, no reflow). Measuring mid-glide gives false overlaps.
// Config settleMs raises the limit (the software renderer, CHECK_GPU=soft, can need several times longer).
async function settled(ms = C.settleMs || 30000) {
  const t0 = performance.now();
  await document.fonts?.ready;
  // The starter's test API says when it is still (no glide, overlay laid out, address up to date): wait for that over
  // three frames. Older pages expose settled() or hasDrawn() instead.
  if (typeof A?.still === 'function') {
    let calm = 0;
    while (calm < 3 && performance.now() - t0 < ms) { await new Promise((r) => requestAnimationFrame(r)); calm = A.still() ? calm + 1 : 0; }
  } else if (typeof A?.settled === 'function') { await A.settled(); }
  else if (typeof A?.hasDrawn === 'function') await until(() => A.hasDrawn(), ms);
  const watch = () => $$(C.settleWatch || 'canvas, button, [role="dialog"], aside, nav, header')
    .filter(shown).slice(0, 200).map((e) => { const r = R(e); return `${r.x | 0},${r.y | 0},${r.width | 0},${r.height | 0}`; }).join(';');
  let last = watch(), still = 0;
  while (still < 4 && performance.now() - t0 < ms) {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const now = watch();
    still = now === last ? still + 1 : 0;
    last = now;
  }
  if (still < 4) ok('the page settled within ' + ms / 1000 + ' s', false, 'something keeps moving, or raise settleMs on a slow renderer');
}

// Console errors and exceptions after this file loads; check.mjs also reports the ones from before.
if (!window.__checkErrors) {
  window.__checkErrors = [];
  addEventListener('error', (e) => __checkErrors.push(e.message));
  addEventListener('unhandledrejection', (e) => __checkErrors.push(String(e.reason)));
  const error = console.error;
  console.error = (...args) => { __checkErrors.push(args.map(String).join(' ')); error.apply(console, args); };
}
const finish = () => {
  ok('no console errors during the checks', !__checkErrors.length, __checkErrors.slice(0, 3).join('; '));
  for (const x of EXEMPT) if (!x.reason) out.push(`FAIL the exemption "${x.check || x.skip}" gives no reason`);
  return out;
};
