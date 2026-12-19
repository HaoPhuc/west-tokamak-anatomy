#!/usr/bin/env node
// Data check for a fusion-machine anatomy page. It loads the page's data.js (and joints.js, if the page has the
// Install add-on) in Node, with no browser and no packages, and checks the data contract in references/data-model.md.
//
//   node scripts/check-data.mjs <site>/data.js [<site>/joints.js] [--inventory inv.json] [--cite-file f] [--release] [--legacy] [--quiet]
//
// - The files run in one sandbox where `window` is the sandbox itself, as in the page. The data is
//   window.MACHINE_DOCS; the Install data, if loaded, is the global that holds an array JOINTS.
// - --inventory: a JSON export of what is drawn, { partId: { pieces: [labels], subs: [sub-part names] } }
//   (data-model.md section 13); with it, names in the data are checked against the drawing.
// - --cite-file: another file that cites sources outside data.js; a quoted id in it ('S3' or "S3") counts as a
//   citation. Repeat the flag for several files.
// - --release: also fail on any 'verify' left from drafting, on a public source without a url, and on an
//   encyclopaedia cited as a source.
// - --legacy: read the SPM1 reference repository's older shape (window.SPM1_DOCS in parts.js, ORDER as plain lists
//   of sub-part names, a null tag read as Derived) and warn on those instead of failing.
// Prints PASS / WARN / FAIL lines and a summary; exits 1 if anything FAILs, 2 on bad usage.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const args = process.argv.slice(2);
const flag = (f) => { const i = args.indexOf(f); if (i < 0) return false; args.splice(i, 1); return true; };
const opt = (f) => { const i = args.indexOf(f); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const RELEASE = flag('--release');
const LEGACY = flag('--legacy');
const QUIET = flag('--quiet');
const invPath = opt('--inventory');
const citeFiles = [];
for (let f = opt('--cite-file'); f; f = opt('--cite-file')) citeFiles.push(f);
const files = args.filter((a) => a.endsWith('.js'));
const USAGE = 'usage: node scripts/check-data.mjs <site>/data.js [<site>/joints.js] [--inventory inv.json] [--cite-file f] [--release] [--legacy] [--quiet]';
if (!files.length || args.some((a) => a.startsWith('--'))) { console.error(USAGE); process.exit(2); }

// ---------- load ----------
const ctx = vm.createContext({ console });
ctx.window = ctx;
ctx.globalThis = ctx;
for (const f of files) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: path.basename(f) });
const globals = Object.keys(ctx).map((k) => [k, ctx[k]]).filter(([, v]) => v && typeof v === 'object');
const isDocs = ([, v]) => Array.isArray(v.PARTS) && Array.isArray(v.SOURCES);
let docsEntry = ctx.MACHINE_DOCS && isDocs(['MACHINE_DOCS', ctx.MACHINE_DOCS]) ? ['MACHINE_DOCS', ctx.MACHINE_DOCS] : null;
if (!docsEntry) {
  const other = globals.find(isDocs);
  if (other && LEGACY) docsEntry = other;
  else {
    console.error(`FAIL  ${files.join(', ')} must set window.MACHINE_DOCS with PARTS and SOURCES arrays`
      + (other ? ` (found window.${other[0]}; pass --legacy to read the SPM1 reference's older shape)` : ''));
    process.exit(1);
  }
}
const [docsName, DOCS] = docsEntry;
const jointsEntry = globals.find(([, v]) => Array.isArray(v.JOINTS));
const JOINTSDATA = jointsEntry ? jointsEntry[1] : null;
const INV = invPath ? JSON.parse(fs.readFileSync(invPath, 'utf8')) : null;

// ---------- report ----------
const results = { PASS: 0, WARN: 0, FAIL: 0 };
const problems = [];
function section(name, fn) {
  const before = problems.length;
  fn();
  const mine = problems.slice(before);
  if (!mine.length) { results.PASS++; if (!QUIET) console.log(`PASS  ${name}`); return; }
  for (const p of mine) { results[p.level]++; console.log(`${p.level}  ${name}: ${p.msg}`); }
}
const fail = (msg) => problems.push({ level: 'FAIL', msg });
const warn = (msg) => problems.push({ level: 'WARN', msg });
const failOrWarn = (strict, msg) => (strict ? fail : warn)(msg);
const isRegExp = (x) => Object.prototype.toString.call(x) === '[object RegExp]';
const str = (x) => typeof x === 'string' && x.trim().length > 0;
const isEmpty = (v) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

// ---------- vocabularies ----------
// A tag is a source id from SOURCES, one of these words, or a list of them (['S7', 'verify'] while drafting).
const EVIDENCE = ['std', 'measured', 'photo', 'derived', 'assumed', 'awaiting', 'verify'];
const RETIRED = {
  placeholder: "there is no 'placeholder' tag: tag the starter's demonstration values 'verify'",
  owner: "there is no 'owner' tag: cite the owner's material by its own source id (owner-data.md)",
  standard: "write 'std'",
  null: "write 'derived' (or another tag) explicitly",
};
// A part's basis: how far to trust its drawn shape and place. 'verify' is allowed only while drafting.
const BASIS = ['spec', 'photo', 'assumed'];
const SOURCES = DOCS.SOURCES;
const srcIds = new Set(SOURCES.map((s) => s.id));
const partById = new Map((DOCS.PARTS || []).map((p) => [p.id, p]));
const cited = new Map(SOURCES.map((s) => [s.id, 0]));
const mix = Object.fromEntries([...EVIDENCE.filter((t) => t !== 'verify'), 'published', 'verify only', 'legacy null'].map((k) => [k, 0]));
let verifyLeft = 0;
let legacyNull = 0;

function checkTag(tag, where) {
  if (tag === null || tag === undefined || tag === '' || (Array.isArray(tag) && !tag.length)) {
    if (LEGACY && tag === null) { legacyNull++; mix['legacy null']++; } else fail(`${where}: no tag (every row needs one; a row with no tag is a failure)`);
    return [];
  }
  const list = Array.isArray(tag) ? tag : [tag];
  for (const t of list) {
    if (srcIds.has(t)) { cited.set(t, cited.get(t) + 1); continue; }
    if (EVIDENCE.includes(t)) { if (t === 'verify') verifyLeft++; continue; }
    fail(`${where}: unknown tag "${t}"` + (RETIRED[t] ? `: ${RETIRED[t]}` : ` (not a source id or one of ${EVIDENCE.join(', ')})`));
  }
  // The evidence mix counts each row once, by its strongest tag.
  if (list.some((t) => srcIds.has(t))) mix.published++;
  else { const t = list.find((x) => x !== 'verify' && EVIDENCE.includes(x)); if (t) mix[t]++; else if (list.includes('verify')) mix['verify only']++; }
  return list;
}
// An 'awaiting' row shows no value: leave it empty, or write text that starts with "Awaiting" ("Awaiting a source").
function checkRow(row, where) {
  if (!Array.isArray(row) || row.length < 3) { fail(`${where}: a row must be [label, value, tag]`); return; }
  const [label, value, tag] = row;
  if (!str(label)) fail(`${where}: empty label`);
  const list = checkTag(tag, `${where} "${label}"`);
  const awaiting = list.includes('awaiting');
  if (awaiting && !isEmpty(value) && !/^\s*awaiting\b/i.test(String(value))) {
    fail(`${where} "${label}": tagged awaiting but shows "${value}"; an awaiting row shows no value`);
  } else if (!awaiting && isEmpty(value)) fail(`${where} "${label}": no value; tag it 'awaiting' if no source gives it`);
  else if (!awaiting && typeof value !== 'string' && typeof value !== 'number') fail(`${where} "${label}": the value must be text or a number`);
}
const checkRows = (rows, where) => {
  if (!Array.isArray(rows)) { fail(`${where}: rows must be an array`); return; }
  rows.forEach((r, i) => checkRow(r, `${where} row ${i + 1}`));
};
// A part's or sheet's own `sources` list counts as citing those sources.
const checkIdList = (ids, where) => (ids || []).forEach((id) => {
  if (!srcIds.has(id)) fail(`${where}: unknown source "${id}"`);
  else cited.set(id, cited.get(id) + 1);
});
// The sub-part names an ORDER entry takes off, in either shape.
const orderSubs = (o) => (Array.isArray(o) ? o.flat() : (o?.steps || []).flatMap((s) => s?.subs || []));

// ---------- checks ----------
section(`${docsName}.SOURCES`, () => {
  const seen = new Set();
  let undated = 0;
  let unread = 0;
  for (const s of SOURCES) {
    if (!str(s.id)) { fail('a source without an id'); continue; }
    if (seen.has(s.id)) fail(`duplicate id ${s.id}`);
    seen.add(s.id);
    if (EVIDENCE.includes(s.id)) fail(`${s.id}: a source id must not be an evidence word`);
    if (!str(s.title) || !str(s.who)) fail(`${s.id}: needs a title and who published it`);
    if (!str(s.gives)) fail(`${s.id}: no "gives": say what the page takes from it, with the page, slide or table`);
    if (!s.owner) {
      if (!str(s.url)) failOrWarn(RELEASE, `${s.id}: no url, so a reader cannot open it (the owner's own material is marked owner: true)`);
      else if (!/^https?:\/\//.test(s.url)) fail(`${s.id}: url must start with http:// or https://`);
      else if (RELEASE && /^https?:\/\/(www\.)?example\.(org|com)\b/i.test(s.url)) fail(`${s.id}: the url is the starter's example; give the real one`);
      else if (/wikipedia\.org/i.test(s.url)) failOrWarn(RELEASE, `${s.id}: an encyclopaedia is a lead, not a source; cite the primary source it points to`);
    }
    if (!str(s.date)) undated++;
    if (!str(s.accessed)) unread++;
  }
  if (undated) warn(`${undated} of ${SOURCES.length} sources have no date (designs change: give the version or publication date)`);
  if (unread) warn(`${unread} of ${SOURCES.length} sources have no "accessed" date (when you read it)`);
});

section(`${docsName}.GROUPS and PARTS`, () => {
  const groups = DOCS.GROUPS;
  if (!Array.isArray(groups)) { if (!LEGACY) fail('GROUPS must be an array of { id, name }'); }
  else for (const g of groups) if (!str(g.id) || !str(g.name)) fail(`group ${g.id || '?'}: needs id and name`);
  const groupIds = new Set((groups || []).map((g) => g.id));
  const seen = new Set();
  for (const p of DOCS.PARTS) {
    const w = `part ${p.id}`;
    if (!str(p.id)) { fail('a part without an id'); continue; }
    if (seen.has(p.id)) fail(`duplicate part id ${p.id}`);
    seen.add(p.id);
    if (!str(p.name)) fail(`${w}: no name`);
    if (groupIds.size && !groupIds.has(p.group)) fail(`${w}: unknown group "${p.group}"`);
    if (p.basis === 'verify') verifyLeft++;
    else if (!BASIS.includes(p.basis)) fail(`${w}: basis "${p.basis}" must be one of ${BASIS.join(', ')} ('verify' while drafting)`);
    if (p.count !== undefined && (!Number.isInteger(p.count) || p.count < 1)) fail(`${w}: count must be a positive integer`);
    if (p.countNote !== undefined && !str(p.countNote)) fail(`${w}: countNote must be text`);
    if (!str(p.what)) fail(`${w}: no "what"`);
    if (!Array.isArray(p.specs)) fail(`${w}: specs must be an array of rows`);
    checkRows(p.specs || [], `${w} specs`);
    if (p.pieces !== undefined && (typeof p.pieces !== 'object' || Array.isArray(p.pieces))) fail(`${w}: pieces must be { pieceLabel: rows }`);
    for (const [piece, rows] of Object.entries(p.pieces || {})) checkRows(rows, `${w} piece "${piece}"`);
    if (!Array.isArray(p.connects)) { if (!LEGACY) fail(`${w}: connects must be an array (empty if it attaches to nothing drawn)`); }
    for (const q of p.connects || []) {
      if (q === p.id) fail(`${w}: connects to itself`);
      else if (!partById.has(q)) fail(`${w}: connects to unknown part "${q}"`);
    }
    checkIdList(p.sources, `${w} sources`);
  }
});

section(`${docsName}.JOINS against connects`, () => {
  const key = (a, b) => [a, b].sort().join('|');
  const pairs = new Set(DOCS.PARTS.flatMap((p) => (p.connects || []).filter((q) => partById.has(q) && q !== p.id).map((q) => key(p.id, q))));
  const joins = new Map();
  for (const [i, j] of (DOCS.JOINS || []).entries()) {
    if (!Array.isArray(j) || j.length < 4) { fail(`join ${i + 1}: must be [partA, partB, sentence, tags]`); continue; }
    const [a, b, text, tags] = j;
    const w = `join ${i + 1} (${a}–${b})`;
    if (!partById.has(a) || !partById.has(b)) { fail(`${w}: unknown part`); continue; }
    if (!str(text)) fail(`${w}: no sentence`);
    checkTag(tags === null ? undefined : tags, w);
    const k = key(a, b);
    if (joins.has(k)) fail(`${w}: a second join for the same pair`);
    joins.set(k, j);
  }
  for (const k of pairs) if (!joins.has(k)) fail(`missing join: ${k} connect, but no sentence says how they attach`);
  for (const k of joins.keys()) if (!pairs.has(k)) fail(`stray join: ${k} is not a pair in any part's connects`);
});

section(`${docsName}.NOT_DRAWN, HEADLINE and RUN`, () => {
  for (const [i, r] of (DOCS.NOT_DRAWN || []).entries()) {
    if (!Array.isArray(r) || !str(r[0]) || !str(r[1])) { fail(`NOT_DRAWN ${i + 1}: must be [name, why, tag]`); continue; }
    checkTag(r[2], `NOT_DRAWN "${r[0]}"`);
  }
  // Optional sections the SPM1 grew; checked when present.
  for (const [i, r] of (DOCS.HEADLINE || []).entries()) {
    checkRow(r, `HEADLINE row ${i + 1}`);
    if (Array.isArray(r) && ![].concat(r[2]).some((t) => srcIds.has(t))) fail(`HEADLINE "${r[0]}": a headline number needs a published source`);
  }
  for (const [i, s] of (DOCS.RUN || []).entries()) {
    const w = `RUN step ${i + 1}`;
    if (!str(s.title) || !str(s.text)) fail(`${w}: needs title and text`);
    for (const q of s.parts || []) if (!partById.has(q)) fail(`${w}: unknown part "${q}"`);
    checkTag(s.tags === null ? undefined : s.tags, w);
  }
});

section(`${docsName}.GLOSSARY`, () => {
  const seen = new Set();
  for (const g of DOCS.GLOSSARY || []) {
    if (seen.has(g.id)) fail(`duplicate term id ${g.id}`);
    seen.add(g.id);
    if (!str(g.term) || !str(g.def)) fail(`${g.id}: needs term and def`);
    if (!isRegExp(g.match)) { fail(`${g.id}: match must be a RegExp`); continue; }
    g.match.lastIndex = 0;
    // The SPM1's terms were written before this rule, so --legacy skips it.
    if (!LEGACY && str(g.term) && !g.match.test(g.term)) fail(`${g.id}: match does not find its own term "${g.term}"`);
    g.match.lastIndex = 0;
    if (g.src != null) { if (!srcIds.has(g.src)) fail(`${g.id}: unknown src "${g.src}"`); else cited.set(g.src, cited.get(g.src) + 1); }
  }
});

const SUBDOCS = DOCS.SUBDOCS || {};
const SUBMAP = DOCS.SUBMAP || {};
section(`${docsName}.SUBDOCS and SUBMAP`, () => {
  for (const [k, d] of Object.entries(SUBDOCS)) {
    if (!str(d.title)) fail(`sheet ${k}: no title`);
    checkRows(d.rows || [], `sheet ${k}`);
    checkIdList(d.sources, `sheet ${k} sources`);
  }
  const used = new Set();
  for (const [k, v] of Object.entries(SUBMAP)) {
    const [part, sub] = k.split('|');
    if (!sub) fail(`SUBMAP key "${k}" must be "part|sub-part" or "*|sub-part"`);
    if (part !== '*' && !partById.has(part)) fail(`SUBMAP "${k}": unknown part`);
    if (!SUBDOCS[v]) fail(`SUBMAP "${k}": no sheet "${v}" in SUBDOCS`);
    used.add(v);
  }
  // A sheet keyed 'part|sub' is found without SUBMAP; sheets reached only through the Install kit count as used.
  for (const k of Object.keys(SUBDOCS)) if (k.includes('|')) used.add(k);
  for (const j of JOINTSDATA?.JOINTS || []) for (const it of j.kit || []) used.add(it.doc);
  const unused = Object.keys(SUBDOCS).filter((k) => !used.has(k));
  if (unused.length) warn(`${unused.length} sheet(s) nothing points at: ${unused.join(', ')}`);
});

section(`${docsName}.ORDER`, () => {
  let lists = 0;
  for (const [part, o] of Object.entries(DOCS.ORDER || {})) {
    const w = `ORDER.${part}`;
    if (!partById.has(part)) { fail(`ORDER for unknown part "${part}"`); continue; }
    if (Array.isArray(o)) {
      if (!LEGACY) { fail(`${w}: must be { tag, steps: [{ subs: [names], say }] }, not a plain list`); continue; }
      lists++;
      if (o.some((s) => !Array.isArray(s) || !s.length || !s.every(str))) fail(`${w}: each step is a list of sub-part names`);
    } else {
      if (!o || typeof o !== 'object') { fail(`${w}: must be { tag, steps }`); continue; }
      checkTag(o.tag, `${w} tag`);
      if (!Array.isArray(o.steps) || !o.steps.length) { fail(`${w}: steps must be a non-empty array`); continue; }
      o.steps.forEach((s, i) => {
        if (!s || !Array.isArray(s.subs) || !s.subs.length || !s.subs.every(str)) fail(`${w} step ${i + 1}: subs must list the sub-part names that come off together`);
        if (!str(s?.say)) fail(`${w} step ${i + 1}: needs "say", the step in words`);
      });
    }
    const subs = orderSubs(o);
    const twice = subs.filter((s, i) => subs.indexOf(s) !== i);
    if (twice.length) fail(`${w}: "${[...new Set(twice)].join('", "')}" comes off in more than one step`);
  }
  if (lists) warn(`${lists} ORDER entr${lists === 1 ? 'y is' : 'ies are'} untagged lists (the SPM1 shape); a new page tags each order`);
});

if (INV) {
  section('inventory (drawn model) against the data', () => {
    for (const p of DOCS.PARTS) {
      const inv = INV[p.id];
      if (!inv) { fail(`part ${p.id} is documented but not drawn`); continue; }
      const drawn = (inv.pieces || []).length;
      if (p.count !== undefined && drawn !== p.count && !p.countNote) fail(`part ${p.id}: count ${p.count}, but ${drawn} pieces are drawn and no countNote says why`);
      for (const piece of Object.keys(p.pieces || {})) if (!(inv.pieces || []).includes(piece)) fail(`part ${p.id}: pieces row "${piece}" names no drawn piece`);
    }
    for (const id of Object.keys(INV)) if (!partById.has(id)) fail(`drawn part "${id}" has no entry in PARTS`);
    const allSubs = new Set(Object.values(INV).flatMap((x) => x.subs || []));
    for (const k of Object.keys(SUBMAP)) {
      const [part, sub] = k.split('|');
      if (part === '*') { if (!allSubs.has(sub)) warn(`SUBMAP "${k}": no drawn sub-part has that name`); }
      else if (INV[part] && !(INV[part].subs || []).includes(sub)) fail(`SUBMAP "${k}": ${part} draws no sub-part "${sub}"`);
    }
    for (const [part, o] of Object.entries(DOCS.ORDER || {})) {
      for (const s of orderSubs(o)) if (INV[part] && !(INV[part].subs || []).includes(s)) fail(`ORDER.${part}: "${s}" is not a drawn sub-part`);
    }
    let noSheet = 0;
    for (const [part, x] of Object.entries(INV)) for (const s of x.subs || []) if (!SUBMAP[`${part}|${s}`] && !SUBMAP[`*|${s}`] && !SUBDOCS[`${part}|${s}`]) noSheet++;
    const total = Object.values(INV).reduce((n, x) => n + (x.subs || []).length, 0);
    if (noSheet) warn(`${noSheet} of ${total} drawn sub-parts have no sheet (they show the fallback text)`);
  });
}

if (JOINTSDATA) {
  section('install kit (joints)', () => {
    const R = JOINTSDATA.RELEASE || {};
    if (!/reference only/i.test(R.status || '')) fail('RELEASE.status must say "Reference only"');
    if (!str(R.rev) || !str(R.date)) fail('RELEASE needs rev and date');
    const groups = new Set((JOINTSDATA.GROUPS || []).map((g) => g.id));
    const seen = new Set();
    const share = new Map();
    for (const j of JOINTSDATA.JOINTS) {
      const w = `joint ${j.id}`;
      if (seen.has(j.id)) fail(`duplicate joint id ${j.id}`);
      seen.add(j.id);
      if (groups.size && !groups.has(j.group)) fail(`${w}: unknown group "${j.group}"`);
      if (!Array.isArray(j.ends) || j.ends.length !== 2) fail(`${w}: needs two ends`);
      checkTag(j.tags === null ? undefined : j.tags, w);
      for (const [part, piece] of j.pieces || []) {
        if (!partById.has(part)) fail(`${w}: unknown part "${part}"`);
        else if (INV && !INV[part]?.pieces.includes(piece)) fail(`${w}: ${part} draws no piece "${piece}"`);
      }
      for (const it of j.kit || []) {
        const doc = SUBDOCS[it.doc];
        if (!doc) { fail(`${w}: kit sheet "${it.doc}" is not in SUBDOCS`); continue; }
        if (!Number.isInteger(it.qty) || it.qty < 1) fail(`${w}: ${it.doc} quantity must be a positive integer`);
        if (!['fitted', 'single-use'].includes(it.kind)) fail(`${w}: ${it.doc} kind must be fitted or single-use`);
        for (const r of it.rows || []) if (!(doc.rows || []).some((x) => x[0] === r)) fail(`${w}: sheet ${it.doc} has no row "${r}"`);
        const [part, piece, sub] = it.from || [];
        if (!partById.has(part)) fail(`${w}: ${it.doc} is counted from unknown part "${part}"`);
        else if (INV && !(INV[part]?.pieces.includes(piece) && INV[part]?.subs.includes(sub))) fail(`${w}: ${it.doc} is counted from "${part} / ${piece} / ${sub}", which is not drawn`);
        const k = `${part}|${piece}|${sub}`;
        share.set(k, (share.get(k) || 0) + it.qty);
      }
    }
    // A drawn set named "N things" must be shared out exactly: the joints that count from it take N in all.
    for (const [k, total] of share) {
      const n = Number((String(k.split('|')[2]).match(/^(\d+)\s/) || [])[1]);
      if (n && n !== total) fail(`"${k.replace(/\|/g, ' / ')}" draws ${n}, but the joints counted from it take ${total}`);
    }
  });
}

section('citations', () => {
  for (const f of citeFiles) {
    const text = fs.readFileSync(f, 'utf8');
    for (const s of SOURCES) {
      const n = (text.match(new RegExp(`['"]${s.id}['"]`, 'g')) || []).length;
      if (n) cited.set(s.id, cited.get(s.id) + n);
    }
  }
  for (const s of SOURCES) if (cited.get(s.id) === 0 && !s.background) failOrWarn(!LEGACY, `${s.id} is cited by nothing: cite it, or mark it background: true`);
});

section('drafting tags', () => {
  if (legacyNull) warn(`${legacyNull} row(s) have a null tag, which the SPM1 page reads as Derived; a new page writes 'derived'`);
  if (verifyLeft) failOrWarn(RELEASE, `${verifyLeft} value(s) still tagged 'verify'${RELEASE ? '' : ' (fails with --release)'}: open the cited page, then retag each`);
});

// ---------- summary ----------
const counts = Object.entries(mix).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(', ');
console.log(`\nEvidence mix (rows by strongest tag): ${counts || 'none'}`);
console.log('Citations per source: ' + SOURCES.map((s) => `${s.id} ${cited.get(s.id)}`).join(', '));
console.log(`\n${results.PASS} sections passed, ${results.WARN} warnings, ${results.FAIL} failures (${docsName}${JOINTSDATA ? ' + ' + jointsEntry[0] : ''}${LEGACY ? ', legacy shape' : ''}${RELEASE ? ', release' : ''}).`);
process.exit(results.FAIL ? 1 : 0);
