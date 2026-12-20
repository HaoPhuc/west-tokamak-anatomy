// smoke.js: the starter's core promises, one PASS or FAIL line each. Grow this file with the page.
const D = A.docs;

// Data. Every part on the list is drawn, and values still to verify are counted out loud, never hidden.
const rows = [...document.querySelectorAll('#list [data-part]')].map((b) => b.dataset.part);
ok(rows.length === D.PARTS.length, `parts list has a row for each of ${D.PARTS.length} parts (${rows.length})`);
ok(D.PARTS.every((p) => A.piecesOf.get(p.id)?.length), 'every documented part is drawn');
if (A.toVerify) {
  warn(`values still tagged verify: ${A.toVerify}`);
  ok(!document.getElementById('banner').hidden && document.getElementById('banner').textContent.includes(String(A.toVerify)), `the banner counts the ${A.toVerify} values to verify`);
} else ok(document.getElementById('banner').hidden, 'no values to verify, and no banner');

// Home. The whole machine is inside the view.
await settle();
const all = D.PARTS.map((p) => A.screenRectOf(p.id)).reduce((a, r) => ({ left: Math.min(a.left, r.left), right: Math.max(a.right, r.right), top: Math.min(a.top, r.top), bottom: Math.max(a.bottom, r.bottom) }));
ok(inside(all, freeRect()), `home frames the whole machine ${fmt(all)} in ${fmt(freeRect())}`);

A.setMode('cut');await settle();
// Picking. Sweep the view: every part can be picked from home (the smallest needs near-miss picking).
const c = document.querySelector('canvas').getBoundingClientRect(), seen = new Set();
for (let y = c.top + 4; y < c.bottom; y += 6) for (let x = c.left + 4; x < c.right; x += 6) { const h = A.pickAt(x, y); if (h) seen.add(h.part); }
ok(seen.has('lower')&&seen.has('plasma')&&seen.has('coils'), 'key systems picked in cutaway: '+[...seen].join(', '));
for(const part of D.PARTS.filter(p=>!seen.has(p.id))){
  A.inspect(part.id); await settle();
  for(let y=c.top+4;y<c.bottom&&!seen.has(part.id);y+=5)for(let x=c.left+4;x<c.right;x+=5){
    if(A.pickAt(x,y)?.part===part.id){seen.add(part.id);break}
  }
  A.endInspect();await settle();
}
ok(seen.size===D.PARTS.length,'all systems can be picked, including obscured parts in inspection ('+seen.size+')');

// Select writes the record and the address.
A.select('coils'); await settle();
ok(document.querySelector('#record h2')?.textContent.includes(D.PARTS.find((p) => p.id === 'coils').name), 'select shows the part record');
ok(/select=coils/.test(location.hash), `select is in the address (${location.hash})`);
// A value no source gives shows "Awaiting owner data" and no number.
const wait = [...document.querySelectorAll('#record td.num')].find((td) => td.querySelector('.chip.awaiting'));
ok(wait && wait.textContent.trim() === 'Awaiting owner data', `an awaiting row reads "Awaiting owner data" (${wait ? wait.textContent.trim() : 'none'})`);

// Inspect: the part alone, framed in the free rect below the bar, the rest a ghost.
A.inspect('ports'); await settle();
ok(A.iso.part === 'ports' && !document.getElementById('isobar').hidden, 'inspect opens the isolation bar');
ok(inside(A.screenRectOf('ports'), freeRect()), `inspect frames every port ${fmt(A.screenRectOf('ports'))} in ${fmt(freeRect())}`);

// Take apart: one piece at a time, the nearest; steps come from ORDER and carry its tag.
A.setApart(true); await settle();
ok(A.iso.apart && A.iso.focus, `take apart picks one piece (${A.iso.focus?.userData.label})`);
const N = D.ORDER.ports.steps.length;
A.setStep(2); await settle();
const cap = document.getElementById('stepCap');
ok(!cap.hidden && cap.textContent.startsWith(`Step 2 of ${N}`), `step caption reads "${cap.textContent.slice(0, 40)}"`);
ok(/Assumed/.test(cap.textContent), 'an assumed order says so');
A.keep('12 bolts'); await settle();
const ln = document.getElementById('leader');
ok(ln.getAttribute('visibility') === 'visible', 'a kept sheet gets one leader line once the view is still');
const end = [+ln.getAttribute('x2'), +ln.getAttribute('y2')], hit = A.pickAt(end[0], end[1]);
ok(hit && hit.sub === '12 bolts', `the leader ends on the sub-part itself (${hit ? hit.sub : 'nothing'})`);
// The record's title and the kept sheet's header are both in view after the panel scrolled to the sheet.
const pr = document.getElementById('inspBody').getBoundingClientRect(), vis = { left: pr.left, right: pr.right, top: Math.max(pr.top, 0), bottom: Math.min(pr.bottom, innerHeight) };
const h2 = document.querySelector('#record h2').getBoundingClientRect(), sh = document.querySelector('.sheet header').getBoundingClientRect();
ok(inside(h2, vis, 1) && inside(sh, vis, 1) && sh.top >= h2.bottom, `the title ${fmt(h2)} and the sheet's header ${fmt(sh)} are in view, not under each other`);
// Sheets come from SUBMAP; '*|Gasket' serves any part with a gasket.
ok(A.sheetKey('ports', 'Gasket') === 'gasket' && !!A.sheetKey('ports', '12 nuts'), 'sub-parts find their sheets through SUBMAP');
const rec = document.getElementById('record').textContent;
ok(/Good to know/.test(rec) && /Illustrative flat seal/.test(rec), 'the record shows the illustrative joint type and limitations');

// Links: the address holds the state; applying it again gives the same state.
const link = location.hash;
ok(/part=ports/.test(link) && /apart=1/.test(link) && /step=2/.test(link) && /sheets=12-bolts/.test(link), `address carries part, apart, step, sheets (${link})`);
A.endInspect(); await settle();
A.applyLink(link); await settle();
ok(A.iso.part === 'ports' && A.iso.apart && A.iso.step === 2 && A.iso.pins.includes('12 bolts'), 'the link restores the same state');

// Themes: the first build ships one. A theme that is not shipped cannot be reached by a link and offers no choice.
ok(A.shipped.length === 1 ? document.getElementById('themeWrap').hidden : !document.getElementById('themeWrap').hidden, `the theme choice shows only with more than one shipped theme (${A.shipped.join(', ')})`);
A.applyLink(location.hash.replace(/theme=\w+/, 'theme=blueprint')); await settle(); // the same view, another theme
ok(A.shipped.includes('blueprint') || document.documentElement.classList.contains('t-drawing'), 'a link cannot open a theme the build does not ship');
A.setTheme(A.shipped[0]);
ok(localStorage.getItem('anatomy-theme') === A.shipped[0], 'the shipped theme is remembered');
return out;


