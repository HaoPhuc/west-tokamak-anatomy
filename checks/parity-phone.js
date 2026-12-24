// parity-phone.js: the shared feature set on a 390 px phone. Runs after common.js; names no machine.
const by = (id) => document.getElementById(id);
const vis = (e) => { if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
await settle();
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
return out;
