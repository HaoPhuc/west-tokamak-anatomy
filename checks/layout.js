// layout.js: what every window size must keep. Run in each layout scenario, in every theme the build ships.
await settle();
const vw = innerWidth, vh = innerHeight, cv = document.querySelector('canvas').getBoundingClientRect(), fr = freeRect();
ok(document.documentElement.scrollWidth <= vw, `no sideways scroll at ${vw}×${vh}`);
// Give the machine the screen: the view, and the part of it nothing covers, keep most of the window on any size.
ok(cv.width * cv.height >= 0.45 * vw * vh, `the view keeps ${Math.round((100 * cv.width * cv.height) / (vw * vh))}% of the window`);
// A sheet the reader keeps stands over the view and may take a little more of it.
ok((fr.right - fr.left) * (fr.bottom - fr.top) >= (A.iso.pins.length ? 0.33 : 0.4) * vw * vh, `the free view keeps ${Math.round((100 * (fr.right - fr.left) * (fr.bottom - fr.top)) / (vw * vh))}% of the window`);
const controls = [...document.querySelectorAll('button, select, input, a[href]')].filter((e) => e.offsetParent && shown(e) && !e.closest('.skip'));
if (matchMedia('(pointer: coarse)').matches) {
  const small = controls.filter((e) => e.getBoundingClientRect().height < 44);
  ok(!small.length, `touch targets are 44 px or more (${small.length} smaller${small.length ? `: ${small.map((e) => e.id || e.textContent.trim() || e.tagName).join(', ')}` : ''})`);
}
// A control is either fully reachable or scrolled away inside a strip or panel that can bring it back; never cut by the
// window, and never covered by something else at its centre (a bar under a bottom sheet would be).
const clipper = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowX + s.overflowY)) return p; } return null; };
const cut = [], covered = [];
for (const e of controls) {
  const r = e.getBoundingClientRect(), box = clipper(e), b = box ? box.getBoundingClientRect() : { left: 0, top: 0, right: vw, bottom: vh };
  const vis = { left: Math.max(b.left, 0), top: Math.max(b.top, 0), right: Math.min(b.right, vw), bottom: Math.min(b.bottom, vh) };
  if (!meets(r, vis)) { if (!box && !(r.top >= vh && document.documentElement.scrollHeight > vh)) cut.push(e); continue; } // scrolled away inside its box: reachable by scrolling
  if (!box && !inside(r, vis, 1) && !(document.documentElement.scrollHeight > vh && r.top >= 0 && r.left >= 0 && r.right <= vw && r.bottom <= document.documentElement.scrollHeight)) { cut.push(e); continue; }
  const x = Math.min(Math.max((r.left + r.right) / 2, vis.left + 1), vis.right - 1), y = Math.min(Math.max((r.top + r.bottom) / 2, vis.top + 1), vis.bottom - 1);
  const top = document.elementFromPoint(x, y);
  if (top && !e.contains(top) && !top.contains(e) && !top.closest('.rhead, .handle')) covered.push(e);
}
const names = (l) => l.slice(0, 5).map((e) => e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20) || e.tagName).join(', ');
ok(!cut.length, `no control is cut by the window (${cut.length}${cut.length ? `: ${names(cut)}` : ''})`);
ok(!covered.length, `no control is covered by another element (${covered.length}${covered.length ? `: ${names(covered)}` : ''})`);
// Legibility: a 12 px floor for every visible text.
const tiny = [];
const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
for (let n = walk.nextNode(); n; n = walk.nextNode()) {
  const e = n.parentElement;
  if (!n.textContent.trim() || !e || e.closest('.sr-only, .skip, script, style, [hidden]') || !shown(e)) continue;
  if (parseFloat(getComputedStyle(e).fontSize) < 12) tiny.push(`${n.textContent.trim().slice(0, 16)} ${getComputedStyle(e).fontSize}`);
}
ok(!tiny.length, `no text under 12 px (${tiny.length}${tiny.length ? `: ${tiny.slice(0, 4).join('; ')}` : ''})`);
const unnamed = [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !(b.textContent.trim() || b.getAttribute('aria-label')));
ok(!unnamed.length, `every visible button has a name (${unnamed.length} without)`);
ok(document.getElementById('status').getAttribute('aria-live') === 'polite', 'actions are announced in a live region');
// The record's title is in view whenever a part is selected.
const h2 = document.querySelector('#record h2'), pr = document.getElementById('inspBody').getBoundingClientRect();
if (h2) { const r = h2.getBoundingClientRect(); ok(inside(r, { left: pr.left, right: pr.right, top: Math.max(pr.top, 0), bottom: Math.min(pr.bottom, vh) }, 1), `the record's title is in view ${fmt(r)}`); }
return out;
