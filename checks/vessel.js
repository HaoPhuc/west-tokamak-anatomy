// Run from the assembled view. Compare the rendered parts, not just the toggle label.
await settle();
const b = document.getElementById('bOuterVessel'), all = A.vesselIds;
const key = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true }));
const pressed = () => b.getAttribute('aria-pressed');
const view = A.linkOf();
if (!all.length) {
  ok(!A.docs.VESSEL_VIEW, 'no configured vessel refers to missing geometry');
  key(); await settle();
  ok(b.hidden && !b.offsetWidth && A.linkOf() === view, 'without a vessel the control and shortcut are inactive');
  return out;
}
const rect = b.getBoundingClientRect();
ok(b.contains(document.elementFromPoint(rect.left + rect.width/2, rect.top + rect.height/2)), 'vessel control is reachable');
const meshes = id => A.piecesOf.get(id).flatMap(pc => pc.children.filter(m => m.isMesh));
const drawn = id => meshes(id).some(m => m.visible);
// A machine with several scale views may draw some of its vessel parts in another view.
const ids = all.filter(drawn);
const hidden = () => ids.every(id => !drawn(id));
const others = [...A.piecesOf.keys()].filter(id => !all.includes(id) && drawn(id));
const camera = JSON.stringify(A.goal);
ok(ids.length > 0 && pressed() === 'true', 'configured vessel parts start visible');
b.click(); await settle();
const link = A.linkOf(), mask = (new URLSearchParams(link.slice(1)).get('hide') || '').split(',');
ok(pressed() === 'false' && hidden() && all.every(id => mask.includes(id)), 'hiding the enclosure updates the model and link');
ok(others.every(drawn) && JSON.stringify(A.goal) === camera, 'other parts and camera remain in place');
const row = () => [...document.querySelectorAll('#list [data-part]')].find(e => e.dataset.part === ids[0]);
ok(row().classList.contains('muted-row'), 'component list reflects the hidden state');
row().querySelector('.eye').click(); await settle();
ok(drawn(ids[0]) && pressed() === (all.length > 1 ? 'mixed' : 'true'), 'list visibility updates the toolbar');
A.applyLink(link); await settle();
ok(hidden() && pressed() === 'false', 'copied links restore visibility');
for (const mode of ['cut', 'explode', 'full']) {
  A.setMode(mode); await settle();
  ok(hidden(), mode + ' preserves hidden vessel parts');
}
const other = others.find(id => id !== 'plasma');
if (other) {
  A.inspect(other); A.setGhost(true); await settle();
  ok(hidden(), 'ghost context excludes the hidden vessel');
  A.endInspect(); A.select(null); await settle();
}
key(); await settle();
ok(ids.every(drawn) && pressed() === 'true', 'H restores the whole vessel');
A.select(ids[0]); b.click(); await settle();
ok(!A.state.select && hidden(), 'hiding the selected vessel clears selection');
A.select(ids[0]); await settle();
ok(drawn(ids[0]) && pressed() !== 'false', 'selecting the vessel reveals it');
A.applyLink(link); await settle();
return out;
