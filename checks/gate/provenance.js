// provenance.js: what only the live page can check about the documentation, after common.js.
// The data file on its own (tags on every row, sources cited, dates, the release gate for `verify`) is checked by
// scripts/check-data.mjs; these two functions check the documentation against what is actually drawn.
//   checkProvenance()  every part drawn or listed as not drawn; every drawn part documented; take-apart orders name
//                      drawn sub-parts and every moving sub-part; SUBMAP keys name drawn sub-parts; verify count.
//   checkGeometry()    the meshes: finite vertices, no collinear triangles, sub-part names, pieces named by place.
// Data contract: window.MACHINE_DOCS as in assets/starter/data.js. Test API: window.__app with piecesOf (Map part id
// -> piece Groups; piece userData.label; mesh userData.sub and userData.ex) and boxOfPart(id).
// Config: docs ('MACHINE_DOCS'), drawnElsewhere (part ids drawn outside piecesOf), numberedNamesOk (the machine's own
// convention numbers its pieces, e.g. ITER sectors).
function checkProvenance(o = {}) {
  const cfg = { docs: 'MACHINE_DOCS', ...C, ...o };
  const D = window[cfg.docs] || A?.docs;
  if (!D) { ok(`the documentation object window.${cfg.docs} exists`, false); return; }
  if (!A?.piecesOf) { ok('the test API exposes piecesOf', false); return; }
  const parts = D.PARTS || [];
  const subsOf = (id) => {
    const all = new Set(), moving = new Set();
    for (const pc of A.piecesOf.get(id) || []) pc.traverse((m) => {
      if (!m.isMesh || !m.userData.sub) return;
      all.add(m.userData.sub);
      if (m.userData.ex && m.userData.ex.lengthSq() > 1e-9) moving.add(m.userData.sub);
    });
    return { all, moving };
  };

  // A part drawn outside the pieces map (a plasma glow, a field-line overlay) counts if boxOfPart gives it a box.
  const notDrawn = new Set([...(D.NOT_DRAWN || []).map((n) => n[0]), ...(cfg.drawnElsewhere || [])]);
  const boxed = (id) => { try { const b = A.boxOfPart?.(id); return !!b && typeof b.isEmpty === 'function' && !b.isEmpty(); } catch { return false; } };
  const missing = parts.filter((p) => !(A.piecesOf.get(p.id) || []).length && !notDrawn.has(p.id) && !notDrawn.has(p.name) && !boxed(p.id)).map((p) => p.id);
  ok('every documented part is drawn, or listed as not drawn', !missing.length, missing.join(', '));
  const ids = new Set(parts.map((p) => p.id));
  const undocumented = [...A.piecesOf.keys()].filter((k) => !ids.has(k));
  ok('every drawn part has a record', !undocumented.length, undocumented.join(', '));

  // The take-apart order: { part: { tag, steps: [{ subs, say }] } }. Each step names sub-parts that are drawn on that
  // part, no sub-part comes off twice, every sub-part that moves is in some step, and the order carries its own tag.
  const badOrder = [];
  for (const [part, ord] of Object.entries(D.ORDER || {})) {
    const { all, moving } = subsOf(part);
    if (!ord || !Array.isArray(ord.steps)) { badOrder.push(`${part}: not { tag, steps }`); continue; }
    if (!ord.tag) badOrder.push(`${part}: the order has no tag (most are 'assumed')`);
    const seen = new Set();
    ord.steps.forEach((st, i) => {
      if (!st.say) badOrder.push(`${part} step ${i + 1}: no sentence`);
      for (const s of st.subs || []) {
        if (!all.has(s)) badOrder.push(`${part} step ${i + 1}: "${s}" is not a drawn sub-part`);
        if (seen.has(s)) badOrder.push(`${part}: "${s}" comes off twice`);
        seen.add(s);
      }
    });
    const left = [...moving].filter((s) => !seen.has(s));
    if (left.length) badOrder.push(`${part}: ${left.join(', ')} move(s) but are in no step`);
  }
  ok('every take-apart order is tagged and names drawn sub-parts, each once, moving ones all included', !badOrder.length, badOrder.slice(0, 6).join('; '));

  // SUBMAP keys: 'part|sub' must be a sub-part drawn on that part; '*|sub' must be drawn somewhere.
  const drawnAnywhere = new Set();
  for (const id of A.piecesOf.keys()) for (const s of subsOf(id).all) drawnAnywhere.add(s);
  const deadKeys = Object.keys(D.SUBMAP || {}).filter((k) => {
    const [part, sub] = k.split('|');
    return part === '*' ? !drawnAnywhere.has(sub) : !subsOf(part).all.has(sub);
  });
  ok('every SUBMAP key names a drawn sub-part', !deadKeys.length, deadKeys.join(', '));

  // Rows still tagged verify are drafted values not yet read at their source: fine while building, not for release.
  const rows = [
    ...parts.flatMap((p) => [...(p.specs || []), ...Object.values(p.pieces || {}).flat()]),
    ...Object.values(D.SUBDOCS || {}).flatMap((d) => d.rows || []),
    ...(D.NOT_DRAWN || []),
  ];
  const tagsOf = (t) => (Array.isArray(t) ? t : [t]).filter(Boolean);
  const verify = rows.filter((r) => tagsOf(r[2]).includes('verify')).length + (D.JOINS || []).filter((j) => tagsOf(j[3]).includes('verify')).length;
  const awaiting = rows.filter((r) => tagsOf(r[2]).includes('awaiting')).length;
  if (verify) out.push(`WARN ${verify} value(s) tagged verify: read each at its source (check-data.mjs --release fails on them)`);
  info(`note ${awaiting} value(s) awaiting owner data`);
}

function checkGeometry(o = {}) {
  const cfg = { numberedNamesOk: false, ...C, ...o };
  const pieces = A?.piecesOf ? [...A.piecesOf.values()].flat() : [];
  if (!pieces.length) { ok('the test API exposes piecesOf with pieces', false); return; }
  let meshes = 0, flat = 0;
  const nan = [], noSub = [];
  for (const r of pieces) r.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position) return;
    meshes++;
    const p = m.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) { nan.push(m.userData.sub || m.name || m.uuid.slice(0, 6)); break; }
    if (!m.userData.sub && !m.userData.noSub) noSub.push(`${m.parent?.userData?.label || '?'} ${m.name || m.uuid.slice(0, 6)}`);
    // Collinear corners (a lathe closing on its axis, a ring meeting itself), tested independent of scale: tiny but
    // proper triangles at a bolt hole's edge are fine; three corners in a line make a grazing ray throw in three.js.
    const idx = m.geometry.index?.array, tri = idx ? idx.length / 3 : p.length / 9;
    for (let t = 0; t < Math.min(tri, 200000); t++) {
      const [a, b, c] = idx ? [idx[3 * t], idx[3 * t + 1], idx[3 * t + 2]] : [3 * t, 3 * t + 1, 3 * t + 2];
      const ux = p[3 * b] - p[3 * a], uy = p[3 * b + 1] - p[3 * a + 1], uz = p[3 * b + 2] - p[3 * a + 2];
      const vx = p[3 * c] - p[3 * a], vy = p[3 * c + 1] - p[3 * a + 1], vz = p[3 * c + 2] - p[3 * a + 2];
      const d00 = vx * vx + vy * vy + vz * vz, d11 = ux * ux + uy * uy + uz * uz, d01 = vx * ux + vy * uy + vz * uz;
      if (!(d00 * d11 - d01 * d01 > d00 * d11 * 1e-9)) flat++;
    }
  });
  ok(`no mesh has a non-finite vertex (${meshes} meshes)`, !nan.length, nan.slice(0, 6).join(', '));
  // In the SPM1 they made the r160 raycast throw on a grazing ray (a nut's extrusion); in the starter's extrusions a
  // sweep of 80,000 picks did not. So: a warning with the count. Drop them at load, or show picking never throws.
  if (flat) out.push(`WARN ${flat} triangles with collinear corners: drop them at load (they once made three.js picking throw)`);
  else ok('no triangles with collinear corners', true);
  ok('every mesh of a piece names its sub-part (userData.sub)', !noSub.length, noSub.slice(0, 6).join('; '));
  const multi = [...A.piecesOf.entries()].filter(([, list]) => list.length > 1).flatMap(([, list]) => list);
  const unnamed = multi.filter((pc) => !pc.userData.label).length;
  ok('every piece of a multi-piece part has a label', !unnamed, `${unnamed} unlabelled`);
  if (!cfg.numberedNamesOk) {
    const numbered = multi.map((pc) => pc.userData.label || '').filter((l) => /(^|\s)(no\.?\s*)?\d+$/i.test(l));
    ok('pieces are named by place, not numbered', !numbered.length, numbered.slice(0, 6).join(', '));
  }
}
