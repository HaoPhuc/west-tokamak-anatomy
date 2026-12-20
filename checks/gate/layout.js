// Layout checks for one state of the page: run after common.js, e.g.
//   "js": "await settled(); await checkLayout('home'); A.inspect('tf'); await settled(); await checkLayout('inspect tf'); return finish();"
// It changes nothing on the page (no scrolling), so a screenshot taken after it shows the same state.
// Config (window.__checkConfig): controls (selector), view (selector of the 3D view's box), minTextPx (12),
// smallTextOk (selector allowed under it), overlapOk (selector allowed to overlap), parkedOk (selector of drawers
// or peeking sheets whose controls may sit partly off the window), minViewShare (desktop share of the window the
// view should get, e.g. 0.5).
function clipOf(e) {
  // The part of the window an element can show in: the window, cut by every ancestor that clips.
  let box = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }, scroller = document.documentElement.scrollHeight > innerHeight && R(e).bottom > innerHeight && R(e).right <= innerWidth;
  for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
    const r = R(p);
    box = { left: Math.max(box.left, r.left), top: Math.max(box.top, r.top), right: Math.min(box.right, r.right), bottom: Math.min(box.bottom, r.bottom) };
    if (/auto|scroll/.test(cs.overflowX + cs.overflowY)) scroller = true;
  }
  return { box, scroller };
}
const turned = (e) => {
  // SVG shapes and rotated or 3D-transformed controls (a view cube, a dial) overlap by bounding box without
  // overlapping in fact; the pointer test still covers them.
  if (e instanceof SVGElement) return true;
  for (let p = e; p; p = p.parentElement) {
    const t = getComputedStyle(p).transform;
    if (t.startsWith('matrix3d')) return true;
    const m = t.match(/^matrix\(([^)]+)\)/);
    if (m) { const [, b, c] = m[1].split(',').map(Number); if (Math.abs(b) > 1e-3 || Math.abs(c) > 1e-3) return true; }
  }
  return false;
};
const meets = (r, box) => r.right > box.left && r.left < box.right && r.bottom > box.top && r.top < box.bottom;

async function checkLayout(state, o = {}) {
  const cfg = { controls: 'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="menuitem"]', minTextPx: 12, ...C, ...o };
  const W = innerWidth, H = innerHeight;
  ok(`${state}: no sideways page scroll`, document.documentElement.scrollWidth <= W + 1, `${document.documentElement.scrollWidth}/${W}`);

  let nSkipped = 0;
  const controls = $$(cfg.controls).filter((e) => shown(e) && !e.closest('[aria-hidden="true"], [inert]') && !(skipped(e) && ++nSkipped));
  const clipped = [], cutByBox = [], blocked = [], overlaps = [], cut = [], visible = [];
  let parked = 0;
  for (const e of controls) {
    const r = R(e);
    if (r.width < 1 || r.height < 1) continue;
    const { box, scroller } = clipOf(e);
    // Wholly out of sight: a skip link, a closed drawer, a row scrolled out of its list. Reachable another way.
    if (!meets(r, box)) { parked++; continue; }
    const inWindow = r.left >= -0.5 && r.top >= -0.5 && r.right <= W + 0.5 && r.bottom <= H + 0.5;
    const isParked = cfg.parkedOk && e.closest(cfg.parkedOk);
    if (!inWindow && !scroller && !isParked) clipped.push(nameOf(e));
    else if (inWindow && !inside(r, box) && !scroller && !isParked) cutByBox.push(nameOf(e));
    // A label that does not fit its own box (drawn past it or hidden by overflow) reads as a bug to the owner.
    if (getComputedStyle(e).display !== 'inline' && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1) cut.push(nameOf(e));
    const cx = (Math.max(r.left, box.left) + Math.min(r.right, box.right)) / 2, cy = (Math.max(r.top, box.top) + Math.min(r.bottom, box.bottom)) / 2;
    const hit = document.elementFromPoint(cx, cy);
    if (!hit || !(hit === e || e.contains(hit) || hit.contains(e))) blocked.push(`${nameOf(e)} under ${hit ? nameOf(hit) : 'nothing'}`);
    // Compare the on-screen portion. The rest of a scrolled row is clipped by its parent.
    visible.push([e, {left: Math.max(r.left,box.left),right: Math.min(r.right,box.right),
      top: Math.max(r.top,box.top),bottom: Math.min(r.bottom,box.bottom)}]);
  }
  for (let i = 0; i < visible.length; i++) for (let j = i + 1; j < visible.length; j++) {
    const [a, ra] = visible[i], [b, rb] = visible[j];
    if (a.contains(b) || b.contains(a) || turned(a) || turned(b)) continue;
    if (cfg.overlapOk && (a.matches(cfg.overlapOk) || b.matches(cfg.overlapOk))) continue;
    if (!clear(ra, rb)) overlaps.push(`${nameOf(a)} / ${nameOf(b)}`);
  }
  ok(`${state}: every control lies inside the window`, !clipped.length, clipped.slice(0, 8).join(', '));
  ok(`${state}: no control is cut by the panel it sits in`, !cutByBox.length, cutByBox.slice(0, 8).join(', '));
  ok(`${state}: no control's label overflows it`, !cut.length, cut.slice(0, 8).join(', '));
  ok(`${state}: controls do not overlap`, !overlaps.length, overlaps.slice(0, 8).join(', '));
  ok(`${state}: every control takes the pointer`, !blocked.length, blocked.slice(0, 8).join(', '));
  if (parked) info(`note ${state}: ${parked} controls are out of sight (closed drawers, scrolled lists, skip links)`);

  // A text floor: the owner reads on a laptop and a beamer. Only text actually in sight is measured.
  const small = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const e = n.parentElement;
    if (!e || !shown(e) || e.closest('svg, [aria-hidden="true"], .sr-only, .visually-hidden')) continue;
    if (cfg.smallTextOk && e.closest(cfg.smallTextOk)) continue;
    if (skipped(e)) { nSkipped++; continue; }
    if (!meets(R(e), clipOf(e).box)) continue;
    let zoom = 1;
    for (let p = e; p; p = p.parentElement) zoom *= parseFloat(getComputedStyle(p).zoom) || 1;
    const px = parseFloat(getComputedStyle(e).fontSize) * zoom;
    if (px < cfg.minTextPx - 0.05) small.push(`${nameOf(e)} ${px.toFixed(1)}px`);
  }
  ok(`${state}: no text under ${cfg.minTextPx} px`, !small.length, [...new Set(small)].slice(0, 8).join(', '));
  skipNote(`${state} layout`, nSkipped);

  if (cfg.view) {
    const v = $(cfg.view);
    ok(`${state}: the 3D view is drawn`, !!v && shown(v) && R(v).width > 50 && R(v).height > 50);
    if (v && cfg.minViewShare && W > 960) {
      const share = (R(v).width * R(v).height) / (W * H);
      ok(`${state}: the view gets at least ${Math.round(cfg.minViewShare * 100)}% of the window`, share >= cfg.minViewShare, `${Math.round(share * 100)}%`);
    }
  }
}

// The machine's drawn box against the free room: pass a function that returns the machine's screen rectangle
// ({left, top, right, bottom}) and the selectors of everything floating over the view. The machine should sit
// clear of all of them and not shrink below a share of the view (the owner noticed every lost pixel).
function checkFraming(state, machineRect, overSelectors = [], minShare = 0.35) {
  const m = machineRect();
  if (!m) { ok(`${state}: the machine's screen box is known`, false); return; }
  const covered = overSelectors.flatMap((s) => $$(s)).filter(shown).filter((e) => !clear(m, R(e))).map(nameOf);
  ok(`${state}: nothing floats over the machine`, !covered.length, covered.slice(0, 6).join(', '));
  const v = C.view ? R($(C.view)) : { width: innerWidth, height: innerHeight };
  const share = Math.max((m.right - m.left) / v.width, (m.bottom - m.top) / v.height);
  ok(`${state}: the machine fills the view (${Math.round(share * 100)}% of its larger side)`, share >= minShare);
  return share;
}
