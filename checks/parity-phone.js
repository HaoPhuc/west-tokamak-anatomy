// parity-phone.js: the shared feature set on a 390 px phone. Runs after common.js; names no machine.
const by = (id) => document.getElementById(id);
const vis = (e) => { if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
await settle();
const opening = A.linkOf(); // a machine with several views goes back to the one it opens in
ok(document.documentElement.scrollWidth <= innerWidth + 1, 'parity phone: no sideways scroll');
for (const id of ['tsInstall', 'tsDocs', 'bVoice', 'bHand', 'tChart']) ok(!!by(id), `parity phone: #${id} exists`);
by('tChart')?.click(); await settle();
ok([...document.querySelectorAll('svg.lawson')].some(vis), 'parity phone: the chart is drawn');
by('tMachine')?.click(); await settle();
const subsIn = (part) => { const n = new Set(); for (const pc of A.piecesOf.get(part) || []) pc.traverse((m) => { if (m.isMesh && m.userData.sub) n.add(m.userData.sub); }); return [...n]; };
const part = A.docs.PARTS.map((p) => p.id).find((id) => (A.docs.ORDER?.[id]?.steps || []).length && subsIn(id).length > 1);
if (ok(!!part, 'parity phone: a part comes apart in steps')) {
  A.inspect(part); A.setApart(true); await settle();
  ok(vis(by('bMore')), 'parity phone: More is on the compact bar'); by('bMore')?.click(); await frames(3);
  ok(vis(by('isoMore')), 'parity phone: More opens its menu'); by('bMore')?.click();
  for (const s of subsIn(part).slice(0, 2)) A.keep(s); await settle();
  ok(A.iso.pins.length === 2, 'parity phone: two sheets are kept');
  ok(vis(by('bSheetUp')) && vis(by('bCardNext')), 'parity phone: the sheet drawer has pull-up and next-card controls');
  const l = by('cardLabel')?.textContent; by('bCardNext')?.click(); await settle();
  ok(!!l && by('cardLabel').textContent !== l, 'parity phone: Next card changes the card');
}
const tiny = (root) => { const s = new Set(); for (const e of root.querySelectorAll('*')) if (!e.closest('svg,.sr-only,.skip,[hidden],script,style') && e.getClientRects().length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12) s.add(e.textContent.trim().slice(0, 20)); return [...s].slice(0, 4).join(', '); };
// Explode: the slider and the axis marker are there, and nothing lies over a button.
A.endInspect(); by('tMachine')?.click(); A.applyLink(opening); await settle(); A.setMode('explode'); await settle();
const slider = by('sSpread');
ok(vis(slider) && vis(by('triad')), 'parity phone: Explode shows the Spread slider and the axis marker');
const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
const hit = [...document.querySelectorAll('#toolbar button')].filter((b) => vis(b) && (over(b.getBoundingClientRect(), slider.getBoundingClientRect()) || over(b.getBoundingClientRect(), by('triad').getBoundingClientRect()))).map((b) => b.id);
ok(!hit.length, 'parity phone: the slider and the marker cover no button' + (hit.length ? ': ' + hit.join(', ') : ''));
ok(!tiny(by('toolbar')), 'parity phone: no toolbar text under 12 px' + (tiny(by('toolbar')) && ': ' + tiny(by('toolbar'))));
A.setMode('full'); await settle();
A.openInstall?.(); if (!vis(by('install'))) by('tsInstall').click(); await settle();
ok(!tiny(by('install')), 'parity phone: no Install text under 12 px' + (tiny(by('install')) && ': ' + tiny(by('install'))));
A.closeInstall?.(); await settle();
// Every part, framed on its own, keeps clear of the axis marker.
const under = [];
for (const p of A.docs.PARTS) {
  A.inspect(p.id); await settle(); const k = by('triad'), q = k.getBoundingClientRect(); if (!vis(k) || !A.pickAt) break;
  k.style.visibility = 'hidden';
  for (let a = 0; a < 12 && !under.includes(p.id); a++) for (const f of [0.3, 0.7, 1]) if (A.pickAt(q.left + q.width / 2 * (1 + Math.cos(a * Math.PI / 6) * f), q.top + q.height / 2 * (1 + Math.sin(a * Math.PI / 6) * f))?.part === p.id && !under.includes(p.id)) under.push(p.id);
  k.style.visibility = '';
}
A.endInspect(); await settle();
ok(!under.length, 'parity phone: no part lies under the axis marker' + (under.length ? ': ' + under.join(', ') : ''));
return out;
