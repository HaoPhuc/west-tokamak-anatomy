// parity.js: does this machine offer the shared feature set? Runs after common.js. It names no machine, so the same
// file runs unchanged on every site. See references/shared-features.md for what each item must do.
const el$ = (id) => document.getElementById(id);
const seen = (id) => { const e = el$(id); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
const has = (id, what) => ok(!!el$(id), `parity: ${what} (#${id})`);
const press = async (id) => { const e = el$(id); if (!e) return false; e.click(); await settle(); return true; };
const shut = async () => { if (el$('dialog')?.open) el$('closeDialog')?.click(); await frames(2); };
await settle();
const opening = A.linkOf(); // a machine with several views goes back to the one it opens in

// 1. Top bar and panel tabs
for (const [id, w] of [['tsExplore', 'Study'], ['tsInstall', 'Install'], ['tsDocs', 'Documentation'], ['bVoice', 'Voice control'], ['bHand', 'Hand control'], ['bLook', 'Theme menu'], ['bSettings', 'Settings'], ['bHelp', 'Help'], ['bLinkHere', 'Copy link']])
  ok(seen(id), `parity: ${w} is visible in the top bar (#${id})`);
ok(seen('tMachine'), 'parity: Components tab is visible');
const guide = ['tRun', 'tStory'].find(seen);
ok(!!guide, 'parity: Run guide or Story tab is visible (#tRun or #tStory)');
if (guide) { await press(guide); ok(el$('inspBody').textContent.trim().length > 200, 'parity: the guide has content'); }

// 2. Lawson chart: a real chart, with this machine's point or a plain statement that none is published
ok(seen('tChart'), 'parity: Lawson chart tab is visible (#tChart)');
if (await press('tChart')) {
  const svg = [...document.querySelectorAll('svg.lawson')].find((e) => e.getBoundingClientRect().width > 100);
  ok(!!svg, 'parity: the chart is drawn (svg.lawson)');
  const own = svg?.querySelector('.own'), none = [...document.querySelectorAll('[data-lawson="none"]')].some((e) => e.textContent.trim().length > 20);
  ok(!!own !== none, 'parity: the chart marks this machine (.own) or says why it has no point ([data-lawson=none]), not both');
}
if (el$('tMachine')) await press('tMachine');

// 3. Voice and hand control open without touching the hardware
for (const id of ['bVoice', 'bHand']) { if (await press(id)) ok(el$('dialog')?.open && el$('dialog').textContent.trim().length > 40, `parity: ${id} opens its panel`); await shut(); }

// 4. Themes
for (const t of ['greyscale', 'blueprint', 'dark', 'lab']) {
  await press('bLook'); document.querySelector(`#looks button[data-look="${t}"]`)?.click(); await settle();
  ok(document.documentElement.dataset.theme === t, `parity: theme ${t}`);
}

// 5. Inspecting: every control of the inspection bar and the sheets
for (const [id, w] of [['bGhost', 'Ghost'], ['bSheets', 'Sheets'], ['bMore', 'More'], ['bLink', 'Copy link to this part'], ['bBack', 'Back to the previous part'], ['bSteps', 'Step through'], ['bTurn', 'Turn toward you'], ['toRecord', 'To the record'], ['bFoldAll', 'Fold all'], ['bTidy', 'Tidy'], ['bCloseAll', 'Close all'], ['bSheetUp', 'Pull the sheet up'], ['bCardPrev', 'Previous card'], ['bCardNext', 'Next card']]) has(id, w);
const subsIn = (part) => { const n = new Set(); for (const pc of A.piecesOf.get(part) || []) pc.traverse((m) => { if (m.isMesh && m.userData.sub) n.add(m.userData.sub); }); return [...n]; };
const cand = A.docs.PARTS.map((p) => p.id).find((id) => (A.docs.ORDER?.[id]?.steps || []).length && subsIn(id).length > 1);
if (cand) { A.inspect(cand); A.setApart(true); }
ok(!!cand, 'parity: at least one part comes apart in documented steps');
if (cand) {
  await settle();
  await press('bSteps'); ok(A.iso.step === 1, 'parity: Step through starts at step 1');
  await press('bSteps'); ok(A.iso.step == null, 'parity: Step through ends');
  const subs = subsIn(cand);
  for (const s of subs) { if (A.iso.pins.length > 1) break; A.keep(s); }
  await settle();
  if (ok(A.iso.pins.length >= 1, 'parity: a sheet can be kept')) {
    const sheet = () => [...document.querySelectorAll('.sheet')].filter((e) => e.getBoundingClientRect().width > 0);
    ok(sheet().length >= 1, 'parity: kept sheets are on screen');
    const h0 = sheet()[0]?.getBoundingClientRect().height; await press('bFoldAll');
    ok((sheet()[0]?.getBoundingClientRect().height ?? 0) < h0, 'parity: Fold all folds the sheets'); await press('bFoldAll');
    await press('bCloseAll'); ok(A.iso.pins.length === 0, 'parity: Close all closes them');
  }
  A.endInspect(); A.inspect(cand); await settle();
  const g0 = A.iso.context; await press('bGhost'); ok(A.iso.context !== g0, 'parity: Ghost switches the rest of the machine'); await press('bGhost');
  A.endInspect(); await settle();
}

// 6. Install: a kit view with selection, print and CSV
if (await press('tsInstall')) {
  ok(seen('install'), 'parity: Install opens in the study area (#install), not in a dialog');
  for (const [id, w] of [['instKit', 'Kit for the selected'], ['instAll', 'Select all'], ['instNone', 'Clear'], ['instPrint', 'Print or save PDF'], ['instCsv', 'Download CSV']]) ok(seen(id), `parity: Install has ${w} (#${id})`);
  const J = A.install?.pick;
  if (ok(!!J && typeof A.csvOf === 'function', 'parity: Install exposes install.pick and csvOf')) {
    el$('instAll').click(); const n = A.install.pick.size; ok(n >= 1, 'parity: Install lists at least one drawn interface');
    ok(/Reference only/i.test(el$('install').textContent), 'parity: Install says Reference only');
    ok(A.csvOf([...A.install.pick]).split('\n').length > n, 'parity: the CSV has a line for every selected interface');
    el$('instNone').click(); ok(A.install.pick.size === 0, 'parity: Clear empties the kit');
  }
  A.closeInstall?.(); await settle(); ok(!seen('install'), 'parity: leaving Install returns to the model');
}
// The vessel button: every machine that draws an enclosing shell has it. VESSEL_VIEW: null says that none is drawn.
A.endInspect(); A.applyLink(opening); await settle();
const shell = A.vesselIds || [];
ok(shell.length ? seen('bOuterVessel') : A.docs.VESSEL_VIEW === null && !seen('bOuterVessel'), 'parity: the vessel button matches the drawn shell');
if (shell.length) {
  const press = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true })), hides = () => shell.every((id) => (new URLSearchParams(A.linkOf().slice(1)).get('hide') || '').split(',').includes(id));
  A.endInspect(); await settle(); press(); await settle(); ok(hides(), 'parity: H hides the vessel'); press(); await settle(); ok(!hides(), 'parity: H brings it back');
}
return out;
