#!/usr/bin/env node
// matrix.mjs: writes the acceptance matrix as a scenarios file for scripts/check.mjs. It runs the gate suites
// (common.js, layout.js, contrast.js, provenance.js) at the window sizes the SPM1 project ended up checking, for each
// theme you ship, plus phones with touch, motion on, deep links and the data-against-scene checks.
//
//   node scripts/matrix.mjs [--quick] [--states "home;inspect:A.inspect('windows');apart:A.setApart(true)"]
//        [--links "#part=coils;#part=windows&apart=1"] [--themes drawing] > out/acceptance.json
//   node scripts/check.mjs <site> out/acceptance.json out/acceptance
//
// Where the suites are: in the skill, scripts/checks/. In a project, copy them and this file to <site>/checks/gate/
// (gate/ keeps them apart from the starter's own checks/common.js) and run node checks/gate/matrix.mjs. This file
// looks for the suites beside itself first, then in ./checks/ under its folder; --checks <dir> overrides.
// The suites are inlined into each step's js (the driver runs one js string per step), so the scenarios file can live
// anywhere. Each state is "name:js to reach it" (states separated by ";"; leave the js out for the start), or pass a
// states.json file instead; the js sees the test API as A. Each link is a hash loaded fresh, after storage is cleared.
// Defaults follow the starter's contract: test API window.__app, data window.MACHINE_DOCS, ready when __app.ready().
// Other options: --theme-key anatomy-theme (localStorage key) --text-key <key> (a text-size setting: 1x and 2x)
//   --view canvas --min-text 12 --min-view 0.45 --hook __app --docs MACHINE_DOCS --ready "<page expression>"
//   --drawn-elsewhere plasma,field-lines --numbered-ok (the machine numbers its pieces officially, e.g. ITER sectors)
//   --exempt <file.json> ([{ "check": "regex", "reason": "why it is intended" }]: a matching FAIL prints as WARN)
//   --sizes 1440x900,390x844
// Cost: on the starter a scenario takes a few seconds; on the SPM1 page about 15 s with a laptop GPU, so the full
// matrix for one theme (about 15 scenarios, 25 with a text-size setting) takes 4 to 8 minutes there, several times that
// on a software renderer. Every extra theme adds 10 to 20 scenarios. Use --quick while iterating. Run one matrix at a
// time: suites run in parallel produced 189 false failures in the example.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const argv = process.argv;
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i > 0 && argv[i + 1] != null && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = (k) => argv.includes('--' + k);
const here = path.dirname(fileURLToPath(import.meta.url));
const SUITES = ['common.js', 'layout.js', 'contrast.js', 'provenance.js'];
const dir = arg('checks', [here, path.join(here, 'checks')].find((d) => SUITES.every((f) => fs.existsSync(path.join(d, f)))));
if (!dir) { console.error(`matrix.mjs: no ${SUITES.join(', ')} beside this file or in ./checks; pass --checks <dir>`); process.exit(2); }
const quick = flag('quick');
const themes = arg('themes', 'drawing').split(',');
const themeKey = arg('theme-key', 'anatomy-theme');
const allSizes = '1920x1080,1440x900,1366x768,1366x700,1280x800,1280x660,1024x768,961x640,820x1180';
const sizes = arg('sizes', quick ? '1440x900,1366x768' : allSizes).split(',').map((s) => s.split('x').map(Number));
const textKey = arg('text-key', '');
// States: "name:js;name:js" on the command line, or a .json file { "name": "js", ... } when the js has its own ";".
const stArg = arg('states', 'home');
const states = stArg.endsWith('.json') ? Object.entries(JSON.parse(fs.readFileSync(stArg, 'utf8')))
  : stArg.split(';').map((s) => { const i = s.indexOf(':'); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; });
const links = arg('links', '').split(';').filter(Boolean);
const elsewhere = arg('drawn-elsewhere', '');
const exemptFile = arg('exempt', '');

const config = {
  hook: arg('hook', '__app'), docs: arg('docs', 'MACHINE_DOCS'), view: arg('view', 'canvas'),
  minTextPx: +arg('min-text', 12), minViewShare: +arg('min-view', 0.45),
  ...(flag('numbered-ok') ? { numberedNamesOk: true } : {}),
  ...(elsewhere ? { drawnElsewhere: elsewhere.split(',') } : {}),
  ...(exemptFile ? { exempt: JSON.parse(fs.readFileSync(exemptFile, 'utf8')) } : {}),
};
const lib = SUITES.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n;\n');
const step = (body) => ({ js: `window.__checkConfig = ${JSON.stringify(config)};\n${lib}\n;\n${body}\nreturn finish();` });
// States run in order in one step: each one's js starts from where the one before left the page.
const checkLook = theme => `ok('saved appearance is restored', document.documentElement.dataset.theme===${JSON.stringify(theme==='drawing'?'lab':theme)}, document.documentElement.dataset.theme);\n`;
const visual = states.map(([st, js]) =>
  `${js ? `${js};\n` : ''}await settled(); await checkLayout(${JSON.stringify(st)}); await checkContrast(${JSON.stringify(st)});`).join('\n');
const setup = (theme, t) => [
  `localStorage.setItem(${JSON.stringify(themeKey)}, ${JSON.stringify(theme)})`,
  ...(textKey ? [`localStorage.setItem(${JSON.stringify(textKey)}, '${t}')`] : []),
].join('; ');

const scen = [];
const texts = textKey && !quick ? [1, 2] : [1];
for (const theme of themes) for (const [w, h] of sizes) for (const t of texts) {
  const name = `${w}x${h}-${theme}${textKey ? `-${t}x` : ''}`;
  scen.push({ name, w, h, reduced: true, setup: setup(theme, t), steps: [step(checkLook(theme)+visual), { shot: name }] });
}
for (const theme of themes) scen.push({ name: `phone-${theme}`, w: 390, h: 844, dpr: 2, mobile: true, reduced: true, setup: setup(theme, 1), steps: [step(checkLook(theme)+visual), { shot: `phone-${theme}` }] });
if (!quick) {
  scen.push({ name: 'phone-small', w: 320, h: 640, dpr: 2, mobile: true, reduced: true, setup: setup(themes[0], 1), steps: [step(checkLook(themes[0])+visual), { shot: 'phone-small' }] });
  scen.push({ name: 'motion-on', w: 1280, h: 800, setup: setup(themes[0], 1), steps: [step(checkLook(themes[0])+visual)] });
  links.forEach((hash, i) => scen.push({ name: `link-${i + 1}`, w: 1440, h: 900, reduced: true, hash, setup: setup(themes[0], 1),
    steps: [step(`await settled(); ok(${JSON.stringify(`link ${hash}: the page's own link matches the address`)}, !A.linkOf || A.linkOf() === location.hash, A.linkOf ? A.linkOf() : ''); await checkLayout(${JSON.stringify('link ' + hash)});`), { shot: `link-${i + 1}` }] }));
}
scen.push({ name: 'data', w: 1280, h: 800, reduced: true, setup: setup(themes[0], 1), steps: [step('await settled(); checkProvenance(); checkGeometry();')] });

process.stdout.write(JSON.stringify({ ready: arg('ready', 'window.__app && window.__app.ready()'), scenarios: scen }, null, 1) + '\n');
