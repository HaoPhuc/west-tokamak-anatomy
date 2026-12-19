#!/usr/bin/env node
// check.mjs: serve a static site, drive it in headless Chrome and collect PASS / FAIL / WARN lines.
// No dependencies: Node 18 or later and an installed Chrome, Chromium or Edge. It talks to the browser over
// --remote-debugging-pipe, so it needs no free port and no WebSocket library.
//
//   node check.mjs <siteRoot> <scenarios.json> [outDir]
//
// scenarios.json is an array of scenarios, or { "entry": "index.html", "ready": "<page expression>", "scenarios": [] }.
// `ready` defaults to `window.__app && window.__app.ready()`: the page's own "first complete draw" flag.
// Each scenario gets a fresh tab: storage cleared, `setup` run, then the page loaded again, and waits for `ready`.
//
//   { "name": "phone-inspect", "w": 390, "h": 844, "dpr": 2, "mobile": true,  // mobile: touch + coarse pointer
//     "dark": false, "reduced": true,                                       // prefers-color-scheme / reduced motion
//     "hash": "#part=coils", "setup": "localStorage.setItem('theme','blueprint')",
//     "allowConsole": ["favicon"],                                          // regexes for console errors to ignore
//     "steps": [
//       { "js": "return __app.inspect('coils')" },          // body of an async function; see "Results" below
//       { "jsFile": ["common.js", "inspect.js"] },          // files beside scenarios.json, joined, run the same way
//       { "wait": 800 }, { "keys": ["Tab", "Enter", "Shift+Tab", "Escape", "e"] },
//       { "move": [x, y] }, { "click": [x, y] }, { "dblclick": [x, y] }, { "rclick": [x, y] },
//       { "click": "__app.screenPointOf('coils')" },        // a string is a page expression that returns [x, y]
//       { "wheel": [x, y, dy] }, { "drag": [x1, y1, x2, y2] }, { "tap": [x, y] },
//       { "shot": "name", "clip": { "x": 0, "y": 0, "width": 400, "height": 300 } },
//       { "media": "print" }, { "pdf": "name", "paper": "A4", "pages": [1, 30] } ] }
//
// Results: a js step may return a string or an array of strings. Lines that start with PASS, FAIL or WARN are counted.
// A thrown error, a console error, an uncaught exception, a failed request and a page that never becomes ready are
// FAILs. The exit code is 1 if anything failed.
//
// Environment: CHROME_PATH (browser binary), CHECK_FLAGS (extra browser flags, e.g. "--use-angle=d3d11" or
// "--no-sandbox"), CHECK_VENDOR (a folder that answers requests to other hosts from disk, laid out as
// <folder>/<host>/<path>; for sandboxes without network, e.g. a cached three.js).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const [rootArg, scenArg, outArg] = process.argv.slice(2);
if (!rootArg || !scenArg) { console.log('usage: node check.mjs <siteRoot> <scenarios.json> [outDir]'); process.exit(2); }
const root = path.resolve(rootArg);
const raw = JSON.parse(fs.readFileSync(scenArg, 'utf8'));
const cfg = Array.isArray(raw) ? { scenarios: raw } : raw;
const entry = cfg.entry || 'index.html';
const readyExpr = cfg.ready || 'window.__app && window.__app.ready()';
const outDir = path.resolve(outArg || path.join(os.tmpdir(), 'check-out'));
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const tally = { PASS: 0, FAIL: 0, WARN: 0 };
function report(line) {
  const kind = /^(PASS|FAIL|WARN)\b/.exec(line)?.[1];
  if (kind) tally[kind]++;
  console.log(`  ${line}`);
}

// ---------- A static server for the site, never outside its root ----------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.pdf': 'application/pdf' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // An empty page on the same origin: storage is cleared and set up there, so the site itself loads only once.
  if (rel === '/__check_blank') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><link rel="icon" href="data:,"><title>blank</title>'); return; }
  let file = path.resolve(root, `.${rel}`);
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  if (rel.endsWith('/')) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/${entry}`;

// ---------- The browser, over a pipe ----------
function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const pf = process.env.PROGRAMFILES, pf86 = process.env['PROGRAMFILES(X86)'], local = process.env.LOCALAPPDATA;
  const list = {
    win32: [`${pf}\\Google\\Chrome\\Application\\chrome.exe`, `${pf86}\\Google\\Chrome\\Application\\chrome.exe`, `${local}\\Google\\Chrome\\Application\\chrome.exe`,
      `${pf86}\\Microsoft\\Edge\\Application\\msedge.exe`, `${pf}\\Microsoft\\Edge\\Application\\msedge.exe`],
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
  }[process.platform] || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge'];
  return list.find((p) => p && fs.existsSync(p));
}
const exe = findBrowser();
if (!exe) { console.log('No Chrome, Chromium or Edge found: set CHROME_PATH.'); process.exit(2); }
// Each run gets its own profile in the OS temp folder, so runs never share storage or leave folders in the repo.
// No crash reporter and no background downloads: their helper processes outlive the browser and keep the profile
// locked on Windows.
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'check-prof-'));
const flags = ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
  '--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
  '--disable-breakpad', '--disable-crash-reporter', '--disable-background-networking', '--disable-component-update', '--disable-sync',
  '--disable-features=OptimizationGuideModelDownloading,OptimizationHints,OptimizationTargetPrediction,MediaRouter',
  ...(process.env.CHECK_FLAGS || '').split(/\s+/).filter(Boolean), 'about:blank'];
const browser = spawn(exe, flags, { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
let stderrTail = '', browserGone = false;
const browserExit = new Promise((r) => browser.once('exit', () => { browserGone = true; r(); }));
// Last resort if the driver itself crashes: never leave a headless browser running.
process.on('exit', () => { if (!browserGone) try { browser.kill(); } catch { /* gone */ } });
browser.stderr.on('data', (d) => { stderrTail = (stderrTail + d).slice(-2000); });
browser.on('exit', (code) => { if (!finished) { console.log(`Browser exited early (${code}). ${stderrTail}`); process.exit(2); } });
let finished = false, nextId = 0, pending = Buffer.alloc(0);
const waiting = new Map(), listeners = [];
browser.stdio[4].on('data', (chunk) => {
  pending = Buffer.concat([pending, chunk]);
  let end;
  while ((end = pending.indexOf(0)) >= 0) {
    const msg = JSON.parse(pending.subarray(0, end).toString('utf8'));
    pending = pending.subarray(end + 1);
    if (msg.id && waiting.has(msg.id)) { const w = waiting.get(msg.id); waiting.delete(msg.id); msg.error ? w.reject(new Error(msg.error.message)) : w.resolve(msg.result); }
    else for (const l of listeners) l(msg);
  }
});
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++nextId;
  waiting.set(id, { resolve, reject });
  browser.stdio[3].write(`${JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })}\0`);
});

// ---------- One tab per scenario ----------
const vendor = process.env.CHECK_VENDOR && path.resolve(process.env.CHECK_VENDOR);
async function openTab(s, problems) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const tab = (method, params) => send(method, params, sessionId);
  const allowed = (text) => (s.allowConsole || []).some((r) => new RegExp(r, 'i').test(text));
  const onMsg = (m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') { const t = m.params.exceptionDetails; const text = `${t.text} ${t.exception?.description || ''}`.trim(); if (!allowed(text)) problems.push(`uncaught: ${text.slice(0, 300)}`); }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') { const text = m.params.args.map((a) => a.value ?? a.description ?? '').join(' '); if (!allowed(text)) problems.push(`console.error: ${text.slice(0, 300)}`); }
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') { const e = m.params.entry; const text = `${e.text} ${e.url || ''}`; if (!allowed(text)) problems.push(`log: ${text.slice(0, 300)}`); }
    if (m.method === 'Fetch.requestPaused') {
      const u = new URL(m.params.request.url), file = path.join(vendor, u.host, decodeURIComponent(u.pathname));
      if (fs.existsSync(file) && fs.statSync(file).isFile()) {
        tab('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, body: fs.readFileSync(file).toString('base64'),
          responseHeaders: [{ name: 'content-type', value: TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' }, { name: 'access-control-allow-origin', value: '*' }] }).catch(() => {});
      } else tab('Fetch.continueRequest', { requestId: m.params.requestId }).catch(() => {});
    }
  };
  listeners.push(onMsg);
  await tab('Page.enable'); await tab('Runtime.enable'); await tab('Log.enable');
  if (vendor) await tab('Fetch.enable', { patterns: [{ urlPattern: 'http*://*' }] }).then(() => {});
  const w = s.w || 1440, h = s.h || 900;
  await tab('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: s.dpr || (s.mobile ? 2 : 1), mobile: !!s.mobile });
  await tab('Emulation.setTouchEmulationEnabled', s.mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  const features = [{ name: 'prefers-color-scheme', value: s.dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: s.reduced ? 'reduce' : 'no-preference' }];
  await tab('Emulation.setEmulatedMedia', { features });
  return { tab, features, close: async () => { listeners.splice(listeners.indexOf(onMsg), 1); await send('Target.closeTarget', { targetId }).catch(() => {}); } };
}
const KEYS = { Tab: 9, Enter: 13, Escape: 27, ' ': 32, Space: 32, Backspace: 8, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35, Delete: 46, PageUp: 33, PageDown: 34 };
const MODS = { Alt: 1, Control: 2, Meta: 4, Shift: 8 };

async function run(s) {
  const problems = [];
  let opened;
  try { opened = await openTab(s, problems); } catch (e) { console.log('[' + s.name + ']'); report('FAIL could not open a tab: ' + e.message); return; }
  const { tab, features, close } = opened;
  const evaluate = async (expression) => {
    const r = await tab('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'error').split('\n')[0]);
    return r.result?.value;
  };
  const go = async (url) => { await tab('Page.navigate', { url }); for (let i = 0; i < 100; i++) { await sleep(100); if (await evaluate('document.readyState').catch(() => '') === 'complete') return; } };
  const mouse = (type, x, y, o = {}) => tab('Input.dispatchMouseEvent', { type, x, y, button: 'none', ...o });
  const click = async (x, y, button = 'left', count = 1) => {
    await mouse('mouseMoved', x, y);
    for (let c = 1; c <= count; c++) { await mouse('mousePressed', x, y, { button, clickCount: c, buttons: button === 'left' ? 1 : 2 }); await mouse('mouseReleased', x, y, { button, clickCount: c }); }
  };
  const key = async (combo) => {
    const parts = combo.split('+'), k = parts.pop() || '+', modifiers = parts.reduce((m, p) => m | (MODS[p] || 0), 0);
    const code = k === ' ' ? 'Space' : k.length === 1 ? (/[a-z]/i.test(k) ? `Key${k.toUpperCase()}` : /\d/.test(k) ? `Digit${k}` : '') : k;
    const text = k === 'Enter' ? '\r' : k.length === 1 && !(modifiers & 6) ? k : undefined;
    const vk = KEYS[k] ?? k.toUpperCase().charCodeAt(0);
    await tab('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, modifiers, windowsVirtualKeyCode: vk, ...(text ? { text } : {}) });
    await tab('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, modifiers, windowsVirtualKeyCode: vk });
    await sleep(100);
  };
  const point = async (p) => (typeof p === 'string' ? evaluate(p) : p);

  console.log(`[${s.name}]`);
  try {
    await go(new URL('/__check_blank', base).href); // not the site: a hash change alone would not reload it
    await evaluate(`try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} ${s.setup || ''}; true`);
    const url = cfg.localFile ? pathToFileURL(path.resolve(root,entry)).href : base;
    await go(url + (s.hash || ''));
    let ready = false;
    for (let i = 0; i < (s.readyTimeout || 30000) / 100 && !ready; i++) { ready = !!(await evaluate(`!!(${readyExpr})`).catch(() => false)); if (!ready) await sleep(100); }
    if (!ready) report(`FAIL page ready (${readyExpr}) within ${(s.readyTimeout || 30000) / 1000} s`);
    else for (const st of s.steps || []) {
      const js = st.js ?? (st.jsFile && [].concat(st.jsFile).map((f) => fs.readFileSync(path.resolve(path.dirname(scenArg), f), 'utf8')).join('\n;\n'));
      if (js) {
        try {
          const v = await evaluate(`(async () => { ${js}\n })()`);
          for (const line of [].concat(v ?? [])) report(typeof line === 'string' ? line : JSON.stringify(line));
        } catch (e) { report(`FAIL step threw: ${e.message}`); }
      }
      if (st.wait) await sleep(st.wait);
      for (const k of st.keys || []) await key(k);
      for (const k of ['move', 'click', 'rclick', 'dblclick', 'tap', 'wheel', 'drag']) if (typeof st[k] === 'string') st[k] = await point(st[k]);
      if (st.move) { await mouse('mouseMoved', ...st.move); await sleep(60); }
      if (st.click) { await click(...st.click); await sleep(120); }
      if (st.rclick) { await click(st.rclick[0], st.rclick[1], 'right'); await sleep(120); }
      if (st.dblclick) { await click(st.dblclick[0], st.dblclick[1], 'left', 2); await sleep(120); }
      if (st.wheel) { const [x, y, dy] = st.wheel; await tab('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy }); await sleep(80); }
      if (st.drag) {
        const [x1, y1, x2, y2] = st.drag;
        await mouse('mouseMoved', x1, y1);
        await mouse('mousePressed', x1, y1, { button: 'left', clickCount: 1, buttons: 1 });
        for (let i = 1; i <= 12; i++) { await mouse('mouseMoved', x1 + ((x2 - x1) * i) / 12, y1 + ((y2 - y1) * i) / 12, { buttons: 1 }); await sleep(16); }
        await mouse('mouseReleased', x2, y2, { button: 'left', clickCount: 1 });
        await sleep(120);
      }
      if (st.tap) {
        const [x, y] = st.tap;
        await tab('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await tab('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await sleep(150);
      }
      if (st.media) { await tab('Emulation.setEmulatedMedia', { media: st.media === 'screen' ? '' : st.media, features }); await sleep(150); }
      if (st.pdf) {
        const [pw, ph] = { A4: [8.27, 11.69], Letter: [8.5, 11] }[st.paper || 'A4'];
        const r = await tab('Page.printToPDF', { paperWidth: pw, paperHeight: ph, printBackground: true, preferCSSPageSize: true });
        const buf = Buffer.from(r.data, 'base64');
        fs.writeFileSync(path.join(outDir, `${st.pdf}.pdf`), buf);
        const n = (buf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length, [lo, hi] = st.pages || [1, Infinity];
        report(`${n >= lo && n <= hi ? 'PASS' : 'FAIL'} ${st.pdf}: ${st.paper || 'A4'} PDF has ${n} pages (want ${lo}-${hi})`);
      }
      if (st.shot) {
        const r = await tab('Page.captureScreenshot', { format: 'png', ...(st.clip ? { clip: { ...st.clip, scale: st.scale || 1 } } : {}) });
        fs.writeFileSync(path.join(outDir, `${st.shot}.png`), Buffer.from(r.data, 'base64'));
        console.log(`  shot ${path.join(outDir, `${st.shot}.png`)}`);
      }
    }
  } catch (e) { report(`FAIL scenario broke: ${e.message}`); }
  await sleep(50);
  for (const p of problems) report(`FAIL ${p}`);
  await close();
}

try { for (const s of cfg.scenarios) await run(s); }
finally {
  finished = true;
  console.log(`== ${tally.PASS} PASS, ${tally.FAIL} FAIL, ${tally.WARN} WARN in ${cfg.scenarios.length} scenario(s), ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  server.close();
  // Close the browser politely, wait until it has really gone, then remove its profile. On Windows the files stay
  // locked for a moment after the process ends (often a virus scanner reading them), so removal is retried.
  browser.stdio[3].on('error', () => {}); // the pipe may close under the last write
  send('Browser.close').catch(() => {});
  await Promise.race([browserExit, sleep(5000)]);
  if (!browserGone) { try { browser.kill(); } catch { /* gone */ } await Promise.race([browserExit, sleep(3000)]); }
  let removed = false, why = '';
  for (let i = 0; i < 40 && !removed; i++) {
    try { fs.rmSync(profile, { recursive: true, force: true }); removed = !fs.existsSync(profile); } catch (e) { why = e.code || e.message; }
    if (!removed) await sleep(250);
  }
  if (!removed) {
    // Still locked: hand the folder to a small detached process that keeps trying for two minutes after this exits.
    const sweep = 'const fs=require("fs");const p=process.argv[1];let n=0;const t=setInterval(()=>{try{fs.rmSync(p,{recursive:true,force:true})}catch{}if(!fs.existsSync(p)||++n>120)clearInterval(t)},1000);';
    spawn(process.execPath, ['-e', sweep, profile], { detached: true, stdio: 'ignore' }).unref();
    console.log(`(the browser profile was still locked (${why}); a background sweep removes ${profile} within two minutes)`);
  }
  process.exit(tally.FAIL ? 1 : 0);
}
