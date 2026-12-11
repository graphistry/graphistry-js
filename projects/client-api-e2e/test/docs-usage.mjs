// Docs usage network policy: the built docs, loaded AND used, request nothing except the docs origin
// and the configured visualization server, in every frame (top page, Storybook preview iframe, the viz
// iframe and anything it loads). Every request is recorded with the frame that initiated it.
//
//   node test/docs-usage.mjs --mode=pr --host=pages      GitHub Pages: docs at https://graphistry.github.io/graphistry-js/,
//                                                        viz = https://hub.graphistry.com served by the offline viz stub
//                                                        (a second local server on its own port)
//   node test/docs-usage.mjs --mode=pr --host=selfhost   self-hosted under /tenant/static/js-docs/, viz = the serving origin
//   node test/docs-usage.mjs --mode=nightly              GitHub Pages docs with the real https://hub.graphistry.com
//
// PR mode needs no network: the Pages hostnames are answered by local servers through request
// interception, so the stories run their real hostname-based viz selection. Every entry is used:
// splash clicked, connection awaited, story buttons pressed, one Controls arg changed per React story,
// upload stories run against the stub upload endpoint, and every examples/*.html button pressed.
// Nightly mode skips the upload stories (no credentials) and reports viz-initiated requests separately.
//
// Env: DOCS_USAGE_EVIDENCE_DIR (default /tmp/docs-usage-evidence), DOCS_USAGE_ONLY (comma list of
// entry ids or example file names, for debugging), DOCS_BUILD_DIR (default <repo>/docs-build).
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { createVizStub } from './support/viz-stub.mjs';
import { classifyHubVizSignature, classifyKnownHubIssue, classifyHubVizError, isReportOnlyHubVizAbort, isReportOnlyHubErrorTelemetry } from './docs-usage-policy.mjs';

const { values: cli } = parseArgs({ options: { mode: { type: 'string' }, host: { type: 'string' } } });
const mode = cli.mode || process.env.DOCS_USAGE_MODE || 'pr';
const hostMode = cli.host || process.env.DOCS_USAGE_HOST || 'pages';
if (!['pr', 'nightly'].includes(mode)) throw new Error('--mode must be pr or nightly');
if (!['pages', 'selfhost'].includes(hostMode)) throw new Error('--host must be pages or selfhost');
if (mode === 'nightly' && hostMode !== 'pages') throw new Error('nightly mode runs the GitHub Pages host only');

const repoRoot = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const docsRoot = resolve(process.env.DOCS_BUILD_DIR || resolve(repoRoot, 'docs-build'));
const label = mode + '-' + hostMode;
const evidenceDir = resolve(process.env.DOCS_USAGE_EVIDENCE_DIR || '/tmp/docs-usage-evidence', label);
const only = new Set((process.env.DOCS_USAGE_ONLY || '').split(',').map((s) => s.trim()).filter(Boolean));
const networkProbe = process.env.DOCS_USAGE_NETWORK_PROBE;
await mkdir(evidenceDir, { recursive: true });

const PAGES_ORIGIN = 'https://graphistry.github.io';
const PAGES_MOUNT = '/graphistry-js/';
const HUB = 'https://hub.graphistry.com';
const SELFHOST_MOUNT = '/tenant/static/js-docs/';
const SELFHOST_PREFIX = '/tenant';
const ACK_TIMEOUT = mode === 'nightly' ? 90000 : 15000;
const CONTROL_COLOR = '#123456';
// Stories that embed the viz without calling client-api, so no connection is expected.
const NO_CLIENT_API = new Map([
  ['graphistry-vanilla-js--predefined-dataset', 'plain iframe embed; the story does not call graphistryJS'],
]);
const UPLOAD_TITLE = 'Graphistry: React upload';
const isUploadStory = (entry) => entry.title === UPLOAD_TITLE && /--upload/.test(entry.id);
const SCREENSHOT_IDS = new Set((process.env.DOCS_USAGE_SCREENSHOTS
  || 'graphistry-vanilla-js--set-settings,graphistry-react-style--on-client-api-connected').split(','));

const mime = {
  '.css': 'text/css', '.html': 'text/html', '.ico': 'image/x-icon', '.js': 'text/javascript', '.json': 'application/json',
  '.map': 'application/json', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.less': 'text/plain', '.txt': 'text/plain', '.md': 'text/plain',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function walk(dir) {
  const files = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, item.name);
    if (item.isDirectory()) files.push(...await walk(path));
    else if (item.isFile()) files.push(path);
  }
  return files;
}

// ---- servers -------------------------------------------------------------------------------------
const mount = hostMode === 'pages' ? PAGES_MOUNT : SELFHOST_MOUNT;
let docsOrigin; // origin the browser sees for the docs
let vizHost; // graphistryHost the stories should pick: origin plus optional path prefix
const stub = createVizStub({
  prefix: hostMode === 'selfhost' ? SELFHOST_PREFIX : '',
  allowedCorsOrigins: [PAGES_ORIGIN],
});

async function serveDocs(req, res) {
  if (hostMode === 'selfhost' && await stub.handle(req, res)) return;
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  if (mode === 'pr' && pathname === mount + '__network-policy/redirect') {
    res.writeHead(302, { location: 'https://third-party.invalid/network-policy-probe' });
    res.end();
    return;
  }
  if (!pathname.startsWith(mount)) { res.writeHead(404); res.end('Outside docs mount'); return; }
  let relativePath;
  try { relativePath = decodeURIComponent(pathname.slice(mount.length)); } catch { res.writeHead(400); res.end('Bad path'); return; }
  if (!relativePath || relativePath.endsWith('/')) relativePath += 'index.html';
  const filePath = resolve(docsRoot, relativePath);
  if (filePath !== docsRoot && !filePath.startsWith(docsRoot + sep)) { res.writeHead(403); res.end('Denied'); return; }
  try {
    const body = await readFile(filePath);
    res.writeHead(200, { 'content-type': (mime[extname(filePath).toLowerCase()] || 'application/octet-stream') + '; charset=utf-8' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('Not found: ' + relativePath);
  }
}

const listen = (handler) => new Promise((resolveListen, reject) => {
  const server = createServer((req, res) => {
    Promise.resolve(handler(req, res)).catch((error) => { res.writeHead(500); res.end(String(error)); });
  });
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => resolveListen(server));
});
const servers = [];
const docsServer = await listen(serveDocs);
servers.push(docsServer);
const docsLocal = 'http://127.0.0.1:' + docsServer.address().port;
let vizLocal = null;
if (hostMode === 'pages') {
  docsOrigin = PAGES_ORIGIN;
  vizHost = HUB;
  if (mode === 'pr') {
    const vizServer = await listen(async (req, res) => {
      if (!await stub.handle(req, res)) { res.writeHead(404); res.end('Not a viz stub path'); }
    });
    servers.push(vizServer);
    vizLocal = 'http://127.0.0.1:' + vizServer.address().port;
  }
} else {
  docsOrigin = docsLocal;
  vizHost = docsLocal + SELFHOST_PREFIX;
}
const vizOrigin = new URL(vizHost).origin;
const vizPagePrefix = vizHost + '/graph/';
const base = docsOrigin + mount;
const allowedOrigins = new Set([docsOrigin, vizOrigin]);

// ---- recording -----------------------------------------------------------------------------------
let step = 'startup';
const requests = [];
const thirdParty = [];
const blockedThirdRequests = [];
const httpFailures = [];
const requestFailures = [];
const pageErrors = [];
const consoleErrors = [];
const usage = [];
const frameStateTimeouts = new Set();
const usageFailures = [];
const skipped = [];
const routeChecks = [];
const screenshots = [];
const storyRetries = [];
const retried = [];
const vizHttp = []; // nightly: Hub-origin browser errors, classified separately
const hubVizAborts = []; // nightly: viz-origin Hub transport abort telemetry
const hubErrorTelemetry = []; // nightly: failed viz-origin Hub /error POSTs, still signature-classified

const isVizUrl = (url) => typeof url === 'string' && url.startsWith(vizPagePrefix);
function classify(url) {
  let parsed;
  try { parsed = new URL(url); } catch { return 'invalid'; }
  if (!/^(https?|wss?):$/.test(parsed.protocol)) return 'local';
  const origin = parsed.origin.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
  const href = parsed.href.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
  // Self-hosted docs share the viz origin: viz paths are those under the viz host prefix, outside the docs mount.
  if (origin === vizOrigin && (origin !== docsOrigin || (href.startsWith(vizHost + '/') && !href.startsWith(docsOrigin + mount)))) return 'viz';
  if (origin === docsOrigin) return 'docs';
  return 'third';
}
function frameRole(frame) {
  for (let f = frame; f; f = f.parentFrame()) {
    if (isVizUrl(f.url())) return 'viz';
  }
  if (!frame.parentFrame()) return 'top';
  if (/\/iframe\.html(\?|$)/.test(frame.url())) return 'storybook-preview';
  return 'frame';
}
function initiator(request) {
  let frame;
  try { frame = request.frame(); } catch { return { initiatorFrame: '(no frame)', role: 'worker', frameChain: [] }; }
  const chain = [];
  for (let f = frame; f; f = f.parentFrame()) chain.push(f.url());
  // A frame's own navigation is initiated by its parent document.
  const source = request.isNavigationRequest() && frame.parentFrame() ? frame.parentFrame() : frame;
  return { initiatorFrame: source.url(), role: frameRole(source), frameChain: chain };
}

const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
const workerInitiators = new Map();
await context.exposeBinding('__docsUsageRegisterWorker', (source, url) => {
  const ownerFrame = source.frame;
  workerInitiators.set(String(url), {
    initiatorFrame: 'dedicated worker created by ' + ownerFrame.url(),
    role: 'worker',
    frameChain: [ownerFrame.url()],
  });
});
const requestRecords = new WeakMap();
const activeRequestsByPage = new Map();
const intentionalAborts = new WeakSet();
const intentionalAbortReasons = new WeakMap();
const testCausedAborts = [];
const pagesBeingIntentionallyNavigated = new WeakSet();
function pageForRequest(request) {
  try { return request.frame().page(); } catch { return null; }
}
function markIntentionalAbort(request, reason) {
  if (intentionalAborts.has(request)) return;
  intentionalAborts.add(request);
  intentionalAbortReasons.set(request, reason);
}
function recordRequest(request) {
  const existing = requestRecords.get(request);
  if (existing) return existing;
  const url = request.url();
  const kind = classify(url);
  const parent = request.redirectedFrom();
  const workerSource = workerInitiators.get(url);
  const record = {
    step, kind, method: request.method(), resourceType: request.resourceType(), url,
    redirectedFrom: parent ? parent.url() : null,
    ...(workerSource || initiator(request)),
  };
  if (workerSource) workerInitiators.delete(url);
  requests.push(record);
  requestRecords.set(request, record);
  if (kind === 'third' || kind === 'invalid') {
    record.policyViolation = 'third-origin request forbidden';
    thirdParty.push(record);
  }
  const ownerPage = pageForRequest(request);
  if (ownerPage) {
    if (pagesBeingIntentionallyNavigated.has(ownerPage)) markIntentionalAbort(request, 'request started during page navigation');
    const active = activeRequestsByPage.get(ownerPage) || new Set();
    active.add(request);
    activeRequestsByPage.set(ownerPage, active);
  }
  return record;
}
function finishRequest(request) {
  const ownerPage = pageForRequest(request);
  if (ownerPage) activeRequestsByPage.get(ownerPage)?.delete(request);
}
context.on('request', recordRequest);
context.on('requestfinished', finishRequest);
await context.route('**/*', async (route) => {
  const request = route.request();
  const record = requestRecords.get(request) || recordRequest(request);
  const url = request.url();
  const kind = record.kind;
  if (kind === 'third' || kind === 'invalid') {
    blockedThirdRequests.push({ ...record, policy: 'blocked by request route' });
    await route.abort('blockedbyclient');
    return;
  }
  const parsed = new URL(url);
  try {
    if (hostMode === 'pages' && parsed.origin === PAGES_ORIGIN) {
      await route.fulfill({ response: await route.fetch({ url: docsLocal + parsed.pathname + parsed.search, maxRedirects: 0 }) });
    } else if (hostMode === 'pages' && kind === 'viz' && vizLocal) {
      await route.fulfill({ response: await route.fetch({ url: vizLocal + parsed.pathname + parsed.search, maxRedirects: 0 }) });
    } else {
      await route.continue();
    }
  } catch (error) {
    const errorText = String(error && error.message || error);
    if (/ERR_ABORTED/.test(errorText) && intentionalAborts.has(request)) {
      testCausedAborts.push({ ...record, error: errorText, reason: intentionalAbortReasons.get(request) || 'page navigation/teardown' });
    } else {
      requestFailures.push({ ...record, error: errorText });
    }
    await route.abort().catch(() => {});
  }
});
// Route every socket so allowed sockets are visible and PR mode can never reach real Hub.
await context.routeWebSocket(() => true, async (ws) => {
  const url = ws.url();
  const kind = classify(url);
  const realHubInPr = mode === 'pr' && new URL(url).hostname === new URL(HUB).hostname;
  let source;
  for (let attempt = 0; attempt < 25 && !source; attempt++) {
    for (const page of context.pages()) {
      for (const frame of page.frames()) {
        let initiated = false;
        try {
          initiated = await frame.evaluate((targetUrl) => {
            const calls = window.__docsUsageWebSocketCalls;
            const index = Array.isArray(calls) ? calls.indexOf(targetUrl) : -1;
            if (index < 0) return false;
            calls.splice(index, 1);
            return true;
          }, url);
        } catch {}
        if (initiated) {
          const frameChain = [];
          for (let current = frame; current; current = current.parentFrame()) frameChain.push(current.url());
          source = { initiatorFrame: frame.url(), role: frameRole(frame), frameChain };
          break;
        }
      }
      if (source) break;
    }
    if (!source) await sleep(20);
  }
  source = source || { initiatorFrame: '(unattributed websocket)', role: 'unknown', frameChain: [] };
  const record = {
    step, kind, method: 'WEBSOCKET', resourceType: 'websocket', url,
    ...source,
  };
  requests.push(record);
  if (kind === 'third' || kind === 'invalid' || realHubInPr) {
    thirdParty.push({ ...record, policyViolation: realHubInPr ? 'real Hub WebSocket forbidden in PR mode' : 'third-origin WebSocket' });
    ws.close();
  } else {
    ws.connectToServer();
  }
});
await context.addInitScript(() => {
  const NativeWebSocket = window.WebSocket;
  const calls = [];
  Object.defineProperty(window, '__docsUsageWebSocketCalls', { configurable: true, value: calls });
  const TrackedWebSocket = new Proxy(NativeWebSocket, {
    construct(target, args, newTarget) {
      calls.push(String(args[0]));
      return Reflect.construct(target, args, newTarget);
    }
  });
  Object.defineProperty(window, 'WebSocket', { configurable: true, writable: true, value: TrackedWebSocket });
});
// Record the iframe protocol in every frame: the viz frame sees the ack, Falcor ops and subscriptions.
await context.addInitScript(() => {
  const s = window.__docsUsage = { acks: 0, inits: 0, ops: [], subs: [] };
  addEventListener('message', (event) => {
    const d = event.data;
    if (!d || typeof d.type !== 'string') return;
    if (d.type === 'graphistry-init-ack') s.acks += 1;
    else if (d.type === 'init') s.inits += 1;
    else if (d.type === 'graphistry-subscribe') s.subs.push(d.path);
    else if (d.type === 'falcor-operation') {
      let detail = '';
      try { detail = JSON.stringify(d.jsonGraphEnvelope || d.callPath || d.pathSets || null); } catch { detail = '?'; }
      s.ops.push({ method: d.method, detail: String(detail).slice(0, 2000) });
    }
  }, true);
});

const redirectResponses = [];
context.on('response', (response) => {
  const status = response.status();
  const record = { step, status, url: response.url(), ...initiator(response.request()) };
  if (status >= 300 && status < 400) redirectResponses.push(record);
  if (status < 400) return;
  const kind = classify(response.url());
  const source = initiator(response.request());
  if (isReportOnlyHubErrorTelemetry({ mode, kind, role: source.role, method: response.request().method(), url: response.url(), status })) {
    hubErrorTelemetry.push({ ...record, ...source, method: response.request().method(), path: new URL(response.url()).pathname, error: 'HTTP ' + status });
  } else if (mode === 'nightly' && kind === 'viz') vizHttp.push(record);
  else httpFailures.push(record);
});
context.on('requestfailed', (request) => {
  const failure = request.failure();
  const text = failure ? failure.errorText : 'failed';
  if (/ERR_BLOCKED_BY_CLIENT/.test(text) && classify(request.url()) === 'third') return;
  const ownerPage = pageForRequest(request);
  if (/ERR_ABORTED/.test(text) && pagesBeingIntentionallyNavigated.has(ownerPage)) {
    markIntentionalAbort(request, 'request failed during page navigation/teardown');
  }
  if (/ERR_ABORTED/.test(text) && intentionalAborts.has(request)) {
    testCausedAborts.push({ ...(requestRecords.get(request) || recordRequest(request)), error: text, reason: intentionalAbortReasons.get(request) || 'page navigation/teardown' });
    finishRequest(request);
    return;
  }
  const failedRecord = { ...(requestRecords.get(request) || recordRequest(request)), error: text, ...initiator(request) };
  if (isReportOnlyHubErrorTelemetry({ mode, kind: classify(request.url()), role: failedRecord.role, method: request.method(), url: request.url() })) {
    hubErrorTelemetry.push({ ...failedRecord, path: new URL(request.url()).pathname });
  } else if (isReportOnlyHubVizAbort({ mode, kind: classify(request.url()), role: failedRecord.role, error: text })) {
    hubVizAborts.push({ ...failedRecord, path: new URL(request.url()).pathname });
  } else {
    requestFailures.push(failedRecord);
  }
  finishRequest(request);
});

function attachPage(page) {
  page.on('pageerror', (error) => {
    const record = { step, page: page.url(), error: String(error && error.stack || error) };
    const isVizError = record.error.includes(vizPagePrefix);
    if ((mode === 'nightly' || networkProbe === 'unknown-hub-error') && isVizError) {
      vizHttp.push({ ...record, text: record.error.slice(0, 1000), frameRole: 'viz', pageError: true });
    } else pageErrors.push(record);
  });
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const location = message.location() || {};
    const where = location.url || '';
    const frameRole = classify(where) === 'viz' ? 'viz' : 'unknown';
    const record = { step, text: message.text().slice(0, 1000), location: where, frameRole };
    if ((mode === 'nightly' || networkProbe === 'unknown-hub-error') && frameRole === 'viz') vizHttp.push({ ...record, console: true });
    else consoleErrors.push(record);
  });
  page.on('dialog', (dialog) => { usageFailures.push({ step, problem: 'unexpected dialog: ' + dialog.message() }); dialog.dismiss().catch(() => {}); });
}
context.on('page', attachPage);
let page = await context.newPage();
// A new tab per entry in nightly mode (a heavy real-Hub frame can wedge its tab), and after any entry
// failure in either mode, so one stuck entry cannot fail the ones after it.
async function freshPage(force = false) {
  if (!force && mode !== 'nightly') return;
  const old = page;
  pagesBeingIntentionallyNavigated.add(old);
  const active = activeRequestsByPage.get(old);
  if (active) for (const request of active) markIntentionalAbort(request, 'fresh-tab teardown');
  page = await context.newPage();
  await Promise.race([old.close({ runBeforeUnload: false }).catch(() => {}), sleep(10000)]);
}

// ---- helpers -------------------------------------------------------------------------------------
async function goto(url) {
  // Unload the previous entry first (its viz frames and pending navigations) so entries stay independent.
  const active = activeRequestsByPage.get(page);
  if (active) for (const request of active) markIntentionalAbort(request, 'navigation to about:blank');
  pagesBeingIntentionallyNavigated.add(page);
  await page.goto('about:blank', { timeout: 30000 }).catch(() => {});
  pagesBeingIntentionallyNavigated.delete(page);
  const activeBeforeNavigation = activeRequestsByPage.get(page);
  if (activeBeforeNavigation) for (const request of activeBeforeNavigation) markIntentionalAbort(request, 'navigation to new entry');
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (!response || response.status() >= 400) throw new Error('HTTP ' + (response && response.status()) + ' for ' + url);
  return response;
}
async function previewFrame() {
  const handle = await page.waitForSelector('#storybook-preview-iframe', { timeout: 20000 });
  const frame = await handle.contentFrame();
  await frame.waitForLoadState('domcontentloaded');
  return frame;
}
function vizFrames(parent) {
  return page.frames().filter((f) => isVizUrl(f.url()) && (!parent || f.parentFrame() === parent));
}
async function frameState(frame) {
  let timer;
  try {
    const state = await Promise.race([
      frame.evaluate(() => {
        const s = window.__docsUsage || { acks: 0, ops: [], subs: [] };
        return { acks: s.acks, ops: s.ops.length, subs: s.subs.length, details: s.ops.map((o) => o.method + ' ' + o.detail) };
      }),
      new Promise((resolveTimeout) => { timer = setTimeout(() => resolveTimeout({ timedOut: true }), 5000); })
    ]);
    if (state.timedOut) {
      if (!frameStateTimeouts.has(frame)) {
        frameStateTimeouts.add(frame);
        fail('frameState evaluate timed out', { frame: frame.url() });
      }
      return { acks: 0, ops: 0, subs: 0, details: [], timedOut: true };
    }
    return state;
  } catch { return { acks: 0, ops: 0, subs: 0, details: [], detached: true }; }
  finally { clearTimeout(timer); }
}
async function totals(frames) {
  const states = await Promise.all(frames.map(frameState));
  return {
    acks: states.reduce((a, s) => a + s.acks, 0),
    ops: states.reduce((a, s) => a + s.ops, 0),
    subs: states.reduce((a, s) => a + s.subs, 0),
    details: states.flatMap((s) => s.details),
  };
}
async function waitFor(fn, timeout, interval = 200) {
  const start = Date.now();
  for (;;) {
    const value = await fn();
    if (value) return value;
    if (Date.now() - start > timeout) return null;
    await sleep(interval);
  }
}
async function waitVizFrames(parent, expected, timeout = 15000) {
  return await waitFor(async () => {
    const frames = vizFrames(parent);
    return frames.length >= expected ? frames : null;
  }, timeout) || vizFrames(parent);
}
// Click the splash ("start the session"), then wait for the client-api connection ack.
async function startSession(frame) {
  if (mode === 'pr') {
    await frame.waitForFunction(() => window.__vizStub && (window.__vizStub.booted || document.getElementById('stub-splash')), null, { timeout: 15000 });
    const splash = frame.locator('#stub-splash');
    if (await splash.count()) await splash.click({ timeout: 10000 });
  } else {
    const element = await frame.frameElement();
    await element.scrollIntoViewIfNeeded().catch(() => {});
    await frame.waitForLoadState('load', { timeout: 60000 }).catch(() => {});
    await sleep(3000);
    const box = await element.boundingBox();
    if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }
  return Boolean(await waitFor(async () => (await frameState(frame)).acks > 0, ACK_TIMEOUT, 250));
}
async function waitQuiet(frames, quietMs = 3500, maxMs = 16000) {
  const start = Date.now();
  let last = -1;
  let changed = Date.now();
  for (;;) {
    const t = await totals(frames);
    const n = t.ops + t.subs;
    if (n !== last) { last = n; changed = Date.now(); }
    if (Date.now() - changed >= quietMs || Date.now() - start >= maxMs) return t;
    await sleep(250);
  }
}
async function waitForUploadQuiet(previousCount, quietMs = 750, maxMs = 5000) {
  const start = Date.now();
  let count = stub.uploads.length;
  let changed = Date.now();
  while (Date.now() - changed < quietMs && Date.now() - start < maxMs) {
    await sleep(100);
    if (stub.uploads.length !== count) {
      count = stub.uploads.length;
      changed = Date.now();
    }
  }
  return { settled: Date.now() - changed >= quietMs, newUploads: stub.uploads.slice(previousCount) };
}
// Start the session again in viz frames that (re)loaded without a connection, e.g. after a re-upload.
async function reconnect(parent) {
  for (const frame of vizFrames(parent)) {
    if ((await frameState(frame)).acks === 0) await startSession(frame).catch(() => false);
  }
}
function fail(problem, extra = {}) {
  usageFailures.push({ step, problem, ...extra });
}

function expectedButtonOperation(text, handler = '') {
  const label = text.trim().toLowerCase();
  if (/add 2 filters/.test(label)) return { method: 'call', tokens: ['filters', 'add'] };
  if (/add 1 exclusion/.test(label)) return { method: 'call', tokens: ['exclusions', 'add'] };
  const settingPaths = {
    showToolbar: ['toolbar', 'visible'], pruneOrphans: ['pruneOrphans'],
    showArrows: ['scene', 'renderer', 'showArrows'], background: ['scene', 'renderer', 'background', 'color'],
    edgeOpacity: ['scene', 'renderer', 'edges', 'opacity'], edgeSize: ['scene', 'renderer', 'edges', 'scaling'],
    edgeCurvature: ['scene', 'renderer', 'edges', 'curvature'],
    pointOpacity: ['scene', 'renderer', 'points', 'opacity'], pointSize: ['scene', 'renderer', 'points', 'scaling'],
    neighborhoodHighlight: ['scene', 'renderer', 'points', 'neighborhoodHighlight'],
    neighborhoodHighlightHops: ['scene', 'renderer', 'points', 'neighborhoodHighlightHops'],
    zoom: ['camera', 'zoom'], center: ['camera', 'center'],
    labelOpacity: ['labels', 'opacity'], labelEnabled: ['labels', 'enabled'],
    labelPropertiesEnabled: ['labels', 'propertiesEnabled'], labelInspectorEnabled: ['labels', 'inspectorEnabled'],
    labelShowActions: ['labels', 'showActions'], labelPOI: ['labels', 'poiEnabled'],
    labelLabelPOI: ['labels', 'poiLabelEnabled'], labelPOIMax: ['labels', 'poiMax'],
    labelHighlightEnabled: ['labels', 'highlightEnabled'], labelColor: ['labels', 'foreground', 'color'],
    labelBackground: ['labels', 'background', 'color'],
    precisionVsSpeed: ['layout', 'options', 'forceatlas2barnes', '0', 'value'],
    gravity: ['layout', 'options', 'forceatlas2barnes', '1', 'value'],
    scalingRatio: ['layout', 'options', 'forceatlas2barnes', '2', 'value'],
    edgeInfluence: ['layout', 'options', 'forceatlas2barnes', '3', 'value'],
    strongGravity: ['layout', 'options', 'forceatlas2barnes', '4', 'value'],
    dissuadeHubs: ['layout', 'options', 'forceatlas2barnes', '5', 'value'],
    linLog: ['layout', 'options', 'forceatlas2barnes', '6', 'value'],
    lockedX: ['layout', 'options', 'forceatlas2barnes', '7', 'value'],
    lockedY: ['layout', 'options', 'forceatlas2barnes', '8', 'value'],
    lockedR: ['layout', 'options', 'forceatlas2barnes', '9', 'value'],
  };
  const settings = [...handler.matchAll(/updateSetting\s*\(\s*['"]([^'"]+)['"]/g)].map((match) => match[1]);
  if (settings.length) return { method: 'set', tokens: settingPaths[settings[0]] || [settings[0]] };
  if (/addFilter\s*\(/.test(handler) || /filter:/.test(label)) return { method: 'call', tokens: ['filters', 'add'] };
  if (/addExclusion\s*\(/.test(handler) || /exclude:/.test(label)) return { method: 'call', tokens: ['exclusions', 'add'] };
  const tickCall = handler.match(/\btickClustering\s*\(\s*([^)]*)\)/);
  if (tickCall) {
    const argument = tickCall[1].trim();
    // tickClustering only runs for a numeric duration; missing, boolean and callback args are no-ops.
    if (/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(argument)) {
      return { method: 'set', tokens: ['scene', 'simulating'] };
    }
    return null;
  }
  if (/^Run .+ ticks$/i.test(label) || /toggleClustering(?:CB)?\s*\(/.test(handler)) {
    return { method: 'set', tokens: ['scene', 'simulating'] };
  }
  if (/toggleToolbar\s*\(/.test(handler) || /hide toolbar|show toolbar/.test(label)) return { method: 'set', tokens: ['toolbar', 'visible'] };
  if (/togglePanel\s*\(/.test(handler) || /show (filters|exclusions|labels|scene|layout)|hide (filters|exclusions|labels|scene|layout)/.test(label)) {
    return { method: 'set', tokens: ['panels'] };
  }
  if (/toggleInspector\s*\(/.test(handler)) return { method: 'set', tokens: ['inspector'] };
  if (/toggleHistograms\s*\(/.test(handler)) return { method: 'set', tokens: ['histograms'] };
  const encodingCall = handler.match(/\b(encode|reset)(Color|Size|Icons?)\s*\(\s*(?:['"]?(point|edge)['"]?)?/);
  if (encodingCall) {
    const graphType = encodingCall[3] || 'point';
    const encoding = /color/i.test(encodingCall[2]) ? 'color' : /size/i.test(encodingCall[2]) ? 'size' : 'icon';
    return { method: 'set', tokens: ['encodings', graphType, encoding] };
  }
  if (/resetFilters\s*\(/.test(handler)) return { method: 'call', tokens: ['filters', 'reset'] };
  if (/resetExclusions\s*\(/.test(handler)) return { method: 'call', tokens: ['exclusions', 'reset'] };
  if (/updateEncoding\s*\(/.test(handler)) return { method: 'set', tokens: ['encodings'] };
  if (/overlay\s*\(/.test(handler)) return { method: 'set', tokens: ['labels'] };
  return null;
}

function buttonOperationReached(after, before, expected) {
  if (!expected) return after.ops + after.subs > before.ops + before.subs;
  return after.details.slice(before.details.length).some((detail) =>
    detail.startsWith(expected.method + ' ') && (expected.tokens || []).every((token) => detail.includes(token)));
}

// Change one Controls arg in the manager's Controls panel (the backgroundColor color control).
async function changeControl() {
  const tab = page.getByRole('tab', { name: /^Controls/ });
  if (await tab.count()) await tab.first().click().catch(() => {});
  const input = page.locator('#control-backgroundColor');
  if (!await input.count()) {
    const set = page.locator('tr', { hasText: 'backgroundColor' }).getByRole('button', { name: /^Set /i });
    if (await set.count()) await set.first().click();
  }
  await input.waitFor({ state: 'visible', timeout: 10000 });
  await input.fill(CONTROL_COLOR);
  await input.press('Enter');
  return await waitFor(async () => {
    const args = new URL(page.url()).searchParams.get('args') || '';
    return args.includes('backgroundColor') ? args : null;
  }, 8000);
}

// ---- entries -------------------------------------------------------------------------------------
async function useDocs(entry) {
  await goto(base + '?path=/docs/' + encodeURIComponent(entry.id));
  const preview = await previewFrame();
  await preview.waitForFunction(() => {
    const docs = document.querySelector('#storybook-docs');
    return docs && docs.textContent.trim().length > 0;
  }, null, { timeout: 30000 });
  // Scroll through the page so every inline story renders.
  await preview.evaluate(async () => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
  });
  const iframeCount = await preview.locator('iframe[src*="/graph/graph.html"]').count();
  const shouldHaveViz = entry.title.startsWith('Graphistry:') && entry.name !== 'Empty';
  if (shouldHaveViz && iframeCount === 0) fail('docs page expected viz iframe(s) but rendered none');
  const frames = await waitVizFrames(preview, iframeCount);
  const result = { id: entry.id, type: 'docs', vizFrames: frames.length };
  if (shouldHaveViz && !frames.length) fail('docs page viz iframe did not load');
  if (frames.length) {
    // Use the first inline stories until one connects (some inline stories embed without client-api).
    result.connected = false;
    for (const frame of frames.slice(0, 3)) {
      if (await startSession(frame).catch(() => false)) { result.connected = true; break; }
    }
    if (!result.connected) fail('no inline story connected after the splash click');
  }
  await sleep(mode === 'nightly' ? 3000 : 800);
  usage.push(result);
}

async function useStory(entry) {
  const uploadsBefore = stub.uploads.length;
  await goto(base + '?path=/story/' + encodeURIComponent(entry.id));
  const preview = await previewFrame();
  await preview.waitForFunction(() => {
    const root = document.querySelector('#storybook-root');
    return root && root.childElementCount > 0;
  }, null, { timeout: 30000 });
  const result = { id: entry.id, type: 'story' };
  const upload = isUploadStory(entry);
  if (upload && mode === 'pr') {
    const uploaded = await waitFor(async () => stub.uploads.length > uploadsBefore, 15000);
    if (!uploaded) fail('upload story made no upload request to the viz origin');
    else {
      const settled = await waitForUploadQuiet(uploadsBefore);
      result.upload = settled.newUploads.at(-1) || null;
      if (!settled.settled) fail('upload story kept issuing uploads without settling', { uploads: settled.newUploads });
      if (!result.upload?.valid) fail('upload request rejected by the stub', { upload: result.upload });
      const dataset = result.upload && result.upload.dataset;
      if (dataset && !await waitFor(async () => vizFrames(preview).some((f) => f.url().includes('dataset=' + dataset)), 15000)) {
        fail('viz iframe did not load the final uploaded dataset ' + dataset);
      }
    }
  }
  const iframeCount = await preview.locator('iframe[src*="/graph/graph.html"]').count();
  let frames = await waitVizFrames(preview, iframeCount);
  if (upload && result.upload) frames = frames.filter((f) => f.url().includes('dataset=' + result.upload.dataset));
  result.vizFrames = frames.length;
  const isGraphistryStory = entry.title.startsWith('Graphistry:');
  if (isGraphistryStory && !frames.length && entry.name !== 'Empty') fail('story rendered no viz iframe');
  if (frames.length) {
    result.connected = await startSession(frames[0]);
    if (!result.connected && !NO_CLIENT_API.has(entry.id)) fail('client-api did not connect after the splash click');
  }
  await waitQuiet(frames);
  const before = await totals(frames);
  // Run the story's own actions (buttons outside the viz iframe).
  const buttons = preview.locator('#storybook-root button');
  const buttonCount = await buttons.count();
  result.buttons = [];
  for (let i = 0; i < buttonCount; i++) {
    await waitQuiet(frames);
    const pre = await totals(frames);
    const button = buttons.nth(i);
    const text = (await button.textContent()).trim();
    const expectation = expectedButtonOperation(text, await button.getAttribute('onclick') || '');
    await button.click({ timeout: 5000 });
    const reached = await waitFor(async () => buttonOperationReached(await totals(frames), pre, expectation), 8000);
    const afterControl = await totals(vizFrames(preview));
    result.buttons.push({ text, expected: expectation, reachedViz: Boolean(reached), observed: afterControl.details.slice(pre.details.length).slice(-8) });
    if (!reached) fail('story button did not reach expected viz operation: ' + text, { expected: expectation });
  }
  const settled = await waitQuiet(frames);
  result.ops = settled.ops - before.ops;
  if (entry.title === 'Graphistry: Vanilla JS' && result.connected && !NO_CLIENT_API.has(entry.id)
      && entry.id !== 'graphistry-vanilla-js--instantiate-graphistry-js' && settled.ops === 0) {
    fail('vanilla story sent no client-api operations to the viz');
  }
  // React stories: change one Controls arg and check that it reaches the viz.
  if (entry.title.startsWith('Graphistry: React')) {
    try {
      const controlFrames = vizFrames(preview);
      await waitQuiet(controlFrames);
      const controlBefore = await totals(controlFrames);
      result.controlArgs = await changeControl();
      if (!result.controlArgs) fail('Controls change did not update the story args');
      else if (frames.length && result.connected) {
        let polls = 0;
        const backgroundPath = ['scene', 'renderer', 'background', 'color'];
        const reached = await waitFor(async () => {
          // A prop that changes the embed URL (or a re-upload) reloads the viz: start its session again.
          if (++polls % 8 === 0) await reconnect(preview);
          const t = await totals(vizFrames(preview));
          return t.details.slice(controlBefore.details.length).some((detail) =>
            detail.startsWith('set ') && backgroundPath.every((token) => detail.includes(token)));
        }, 10000);
        const controlAfter = await totals(vizFrames(preview));
        result.controlOps = controlAfter.details.slice(controlBefore.details.length).slice(-10);
        result.controlReachedViz = Boolean(reached);
        if (!reached) fail('Controls backgroundColor change did not reach the viz', {
          expected: { method: 'set', path: backgroundPath }, observed: result.controlOps,
        });
      }
    } catch (error) {
      fail('Controls change failed: ' + String(error && error.message || error).split('\n')[0]);
    }
  }
  if (SCREENSHOT_IDS.has(entry.id)) {
    if (mode === 'nightly') await sleep(12000);
    const path = resolve(evidenceDir, entry.id + '.png');
    await page.screenshot({ path });
    screenshots.push(path);
  }
  usage.push(result);
}

async function useStoryWithFreshTabRetry(entry) {
  const tracked = [pageErrors, consoleErrors, usageFailures, usage];
  const before = tracked.map((records) => records.length);
  const vizBefore = vizHttp.length;
  try {
    await useStory(entry);
  } catch (firstError) {
    await freshPage(true);
    const afterFirst = tracked.map((records) => records.length);
    const firstAttempt = {
      id: entry.id,
      reason: String(firstError && firstError.message || firstError).split('\n')[0],
      page: pageErrors.slice(before[0], afterFirst[0]),
      console: consoleErrors.slice(before[1], afterFirst[1]),
      viz: vizHttp.slice(vizBefore),
      usage: usageFailures.slice(before[2], afterFirst[2]),
    };
    retried.push(firstAttempt);
    let retryError;
    try {
      await useStory(entry);
    } catch (error) {
      retryError = error;
      const retryReason = String(error && error.message || error).split('\n')[0];
      throw new Error('story failed after one fresh-tab retry (first: ' + firstAttempt.reason + '; retry: ' + retryReason + ')');
    } finally {
      // A successful retry replaces transient page/console/usage failures, while Hub policy events
      // remain in vizHttp and third-origin requests remain in thirdParty for fatal classification.
      tracked.forEach((records, index) => records.splice(before[index], afterFirst[index] - before[index]));
      if (retryError) storyRetries.push({ id: entry.id, reason: firstAttempt.reason, retryFailed: true });
      else storyRetries.push({ id: entry.id, reason: firstAttempt.reason });
    }
  }
}

async function useExample(relativePath) {
  await goto(base + 'examples/' + relativePath);
  const result = { id: 'examples/' + relativePath, type: 'example' };
  await sleep(300);
  const iframes = await page.locator('iframe').count();
  let frames = [];
  if (iframes) {
    frames = await waitVizFrames(page.mainFrame(), 1);
    result.vizFrames = frames.length;
    if (!frames.length) fail('example iframe did not load the viz');
    else {
      result.connected = await startSession(frames[0]);
      if (!result.connected) fail('example did not connect after the splash click');
    }
  }
  if (relativePath === 'example.html' && result.connected) {
    const updated = await waitFor(async () => (await page.locator('#selection-output').textContent()).includes('point'), 10000);
    result.selectionShown = Boolean(updated);
    if (!updated) fail('example.html did not show the selection update');
  }
  // The toggles pages enable their controls (opacity 1) once their client-api pipeline has the session.
  if (result.connected && await page.locator('#controls').count()) {
    await page.waitForFunction(() => document.getElementById('controls').style.opacity === '1', null, { timeout: 30000 })
      .catch(() => fail('example controls were not enabled after the connection'));
  }
  const buttons = page.locator('button');
  await waitFor(async () => (await buttons.count()) > 0 || !result.connected, 5000);
  const buttonCount = await buttons.count();
  result.buttons = buttonCount;
  result.buttonsReachingViz = 0;
  result.buttonOperations = [];
  for (let i = 0; i < buttonCount; i++) {
    await waitQuiet(frames);
    const pre = await totals(frames);
    const button = buttons.nth(i);
    const text = (await button.textContent()).trim();
    const expectation = expectedButtonOperation(text, await button.getAttribute('onclick') || '');
    await button.click({ timeout: 5000 });
    const reached = await waitFor(async () => buttonOperationReached(await totals(frames), pre, expectation), 4000, 100);
    const after = await totals(frames);
    const observed = after.details.slice(pre.details.length).slice(-8);
    result.buttonOperations.push({ text, handler: (await button.getAttribute('onclick')) || '', expected: expectation, reachedViz: Boolean(reached), observed });
    if (reached) result.buttonsReachingViz += 1;
    else fail('example button did not reach expected viz operation: ' + text, { expected: expectation, observed });
  }
  await sleep(500);
  usage.push(result);
}

// Nexus links these routes: each must answer 200 and resolve to a Storybook entry or file.
async function checkRoutes(entries) {
  const ids = new Set(entries.map((e) => e.id));
  const storybookRoutes = [
    ['/docs/graphistry-react-style--docs', ['graphistry-react-style--docs']],
    ['/docs/graphistry-react-style--empty', ['graphistry-react-style--empty', 'graphistry-react-style--docs']],
    ['/story/graphistry-vanilla-js--instantiate-graphistry-js', ['graphistry-vanilla-js--instantiate-graphistry-js']],
  ];
  for (const [path, accepted] of storybookRoutes) {
    step = 'route ?path=' + path;
    const record = { route: '?path=' + path };
    try {
      record.status = (await goto(base + '?path=' + path)).status();
      const preview = await previewFrame();
      await preview.waitForFunction(() => {
        const root = document.querySelector('#storybook-root');
        const docs = document.querySelector('#storybook-docs');
        return (root && root.childElementCount > 0) || (docs && docs.textContent.trim().length > 0);
      }, null, { timeout: 30000 });
      const src = await page.locator('#storybook-preview-iframe').getAttribute('src');
      record.previewId = new URL(src, base).searchParams.get('id');
      record.viewMode = new URL(src, base).searchParams.get('viewMode');
      record.finalPath = new URL(page.url()).searchParams.get('path');
      const text = await preview.locator('body').innerText();
      record.ok = accepted.includes(record.previewId) && ids.has(record.previewId) && !/Couldn.t find story|No Preview/i.test(text);
    } catch (error) {
      record.ok = false;
      record.error = String(error && error.message || error).split('\n')[0];
    }
    routeChecks.push(record);
    if (!record.ok) fail('Nexus route did not resolve: ' + record.route, record);
  }
  for (const [path, marker] of [['jsdocs/index.html', /client-api|Graphistry/i], ['node-tsdocs/index.html', /node-api|Graphistry/i], ['examples/toggles.html', /Vanilla JS Client API Example/]]) {
    step = 'route ' + path;
    const record = { route: path };
    try {
      record.status = (await goto(base + path)).status();
      record.ok = record.status === 200 && marker.test(await page.content());
    } catch (error) {
      record.ok = false;
      record.error = String(error && error.message || error).split('\n')[0];
    }
    routeChecks.push(record);
    if (!record.ok) fail('Nexus route did not resolve: ' + path, record);
  }
}

// ---- run -----------------------------------------------------------------------------------------
const started = Date.now();
let fatal = null;
let progressTimer = null;
async function writeProgress() {
  const progress = {
    mode, host: hostMode, status: 'RUNNING', updatedAt: new Date().toISOString(),
    currentStep: step, elapsedSeconds: Math.round((Date.now() - started) / 1000),
    entriesCompleted: usage.length, skipped: skipped.length, requestsRecorded: requests.length,
    failures: usageFailures
  };
  await writeFile(resolve(evidenceDir, 'docs-usage-progress.json'), JSON.stringify(progress, null, 2));
  const lines = [
    '# Docs usage network check: ' + label + ' - RUNNING',
    '',
    'Current step: \`' + step + '\`; elapsed: ' + progress.elapsedSeconds + 's.',
    'Completed entries: ' + usage.length + '; skipped: ' + skipped.length + '; requests recorded: ' + requests.length + '.',
    '',
    '## Completed entries',
    ...usage.map((item) => '- \`' + item.id + '\` (' + item.type + ')'),
    '',
    '## Failures observed so far',
    ...usageFailures.map((item) => '- \`' + item.step + '\`: ' + item.problem)
  ];
  await writeFile(resolve(evidenceDir, 'summary.md'), lines.join('\n') + '\n');
}
try {
  const index = JSON.parse(await readFile(resolve(docsRoot, 'index.json'), 'utf8'));
  const entries = Object.values(index.entries);
  if (!entries.length) throw new Error('Storybook index has no entries');
  step = 'storybook root';
  await writeProgress();
  progressTimer = setInterval(() => { void writeProgress().catch(() => {}); }, 10000);
  await goto(base);
  await previewFrame();
  if (networkProbe) {
    if (mode !== 'pr' || hostMode !== 'pages') throw new Error('network policy probes require PR Pages mode');
    if (networkProbe === 'redirect') {
      step = 'network-policy/redirect';
      await goto(base + '__network-policy/redirect').catch(() => {});
      // Playwright routes the initiating URL, not a redirected hop. The reserved .invalid target
      // cannot resolve, while the request event records the hop and causes the policy run to fail.
      const thirdHop = await waitFor(() => thirdParty.find((record) =>
        record.step === step && record.kind === 'third' && record.url.includes('third-party.invalid')), 5000);
      if (!thirdHop) fail('redirect probe did not record its third-origin hop', { expectedStory: step, expectedFrameRole: 'top' });
      else if (thirdHop.role !== 'top') fail('redirect probe has incorrect frame attribution', { expectedStory: step, expectedFrameRole: 'top', actualRole: thirdHop.role });
      else if (!thirdHop.redirectedFrom?.includes('/__network-policy/redirect')) {
        fail('redirect probe lost its allowed-origin redirect parent', { expectedStory: step, redirectedFrom: thirdHop.redirectedFrom });
      }
    } else if (networkProbe === 'hub-wss') {
      step = 'network-policy/hub-wss';
      await page.evaluate((src) => {
        const frame = document.createElement('iframe');
        frame.src = src;
        document.body.appendChild(frame);
      }, HUB + '/graph/graph.html?networkPolicyWss=1');
      const blockedSocket = await waitFor(() => thirdParty.find((record) =>
        record.step === step && record.method === 'WEBSOCKET' && record.policyViolation === 'real Hub WebSocket forbidden in PR mode'), 5000);
      if (!blockedSocket) fail('real Hub WebSocket probe was not blocked and recorded', { expectedStory: step, expectedFrameRole: 'viz' });
      else if (blockedSocket.role !== 'viz') fail('real Hub WebSocket probe has incorrect frame attribution', { expectedStory: step, expectedFrameRole: 'viz', actualRole: blockedSocket.role });
    } else if (networkProbe === 'worker') {
      step = 'network-policy/worker';
      await page.evaluate(async (url) => {
        const workerSource = 'self.onmessage = ({ data }) => { if (data.type === "fetch") fetch(data.url).catch(() => {}); }; self.postMessage({ type: "ready" });';
        const blob = new Blob([workerSource], { type: 'text/javascript' });
        const worker = new Worker(URL.createObjectURL(blob));
        await new Promise((resolve, reject) => {
          worker.addEventListener('message', async (event) => {
            if (event.data?.type !== 'ready') return;
            try {
              await window.__docsUsageRegisterWorker(url);
              worker.postMessage({ type: 'fetch', url });
              resolve();
            } catch (error) { reject(error); }
          }, { once: true });
        });
        await new Promise((resolve) => setTimeout(resolve, 500));
        worker.terminate();
      }, 'https://third-party.invalid/worker-probe');
      const workerRequest = await waitFor(() => blockedThirdRequests.find((record) =>
        record.step === step && record.resourceType === 'fetch' && record.url.includes('/worker-probe')), 5000);
      if (!workerRequest) fail('dedicated worker request bypassed the third-origin recorder/blocker', { expectedStory: step });
    } else if (networkProbe === 'unknown-hub-error') {
      step = 'network-policy/unknown-hub-error';
      await page.evaluate((src) => {
        const frame = document.createElement('iframe');
        frame.src = src;
        document.body.appendChild(frame);
      }, HUB + '/graph/graph.html?unknownHubError=1');
      const planted = await waitFor(() => vizHttp.find((record) =>
        record.step === step && record.frameRole === 'viz' && record.text.includes('P0120 planted unknown Hub-viz error')), 5000);
      if (!planted) fail('unknown Hub probe did not capture the viz frame console error', { expectedStory: step, expectedFrameRole: 'viz' });
    } else {
      throw new Error('unknown DOCS_USAGE_NETWORK_PROBE: ' + networkProbe);
    }
  }
  for (const entry of entries) {
    if (only.size && !only.has(entry.id)) continue;
    step = entry.id;
    await writeProgress();
    if (mode === 'nightly' && (isUploadStory(entry) || (entry.title === UPLOAD_TITLE && entry.type === 'docs'))) {
      skipped.push({ id: entry.id, reason: 'upload story: needs Hub credentials' });
      await writeProgress();
      continue;
    }
    try {
      await freshPage();
      if (entry.type === 'docs') await useDocs(entry);
      else await useStoryWithFreshTabRetry(entry);
      await writeProgress();
    } catch (error) {
      fail('entry failed: ' + String(error && error.message || error).split('\n')[0]);
      await freshPage(true);
      await writeProgress();
    }
  }
  const exampleRoot = resolve(docsRoot, 'examples');
  for (const file of (await walk(exampleRoot)).filter((p) => p.endsWith('.html')).sort()) {
    const relativePath = file.slice(exampleRoot.length + 1).split(sep).join('/');
    if (only.size && !only.has(relativePath)) continue;
    step = 'examples/' + relativePath;
    await writeProgress();
    try {
      await freshPage();
      await useExample(relativePath);
      await writeProgress();
    } catch (error) {
      fail('example failed: ' + String(error && error.message || error).split('\n')[0]);
      await freshPage(true);
      await writeProgress();
    }
  }
  if (!only.size || only.has('routes')) {
    await freshPage();
    await checkRoutes(entries);
  }
} catch (error) {
  fatal = String(error && error.stack || error);
} finally {
  if (progressTimer) clearInterval(progressTimer);
  const activeAtShutdown = activeRequestsByPage.get(page);
  if (activeAtShutdown) for (const request of activeAtShutdown) markIntentionalAbort(request, 'browser teardown');
  pagesBeingIntentionallyNavigated.add(page);
  step = 'shutdown';
  await browser.close().catch(() => {});
  await Promise.all(servers.map((s) => new Promise((r) => s.close(r))));
}

// ---- report --------------------------------------------------------------------------------------
const vizInitiatedThirdParty = thirdParty.filter((r) => r.role === 'viz');
const docsInitiatedThirdParty = thirdParty.filter((r) => r.role !== 'viz');
const countBy = (items, key) => items.reduce((acc, item) => { acc[item[key]] = (acc[item[key]] || 0) + 1; return acc; }, {});
const knownHubIssues = [];
const expiredHubIssues = [];
const knownHubSignatures = [];
const newHubSignatures = [];
const knownHubAborts = [];
if (mode === 'nightly' || networkProbe === 'unknown-hub-error') {
  const today = new Date().toISOString().slice(0, 10);
  for (const record of vizHttp) {
    const disposition = classifyHubVizError(record, today);
    if (disposition.policy === 'fail' && disposition.reviewBy) {
      expiredHubIssues.push({ ...record, ...disposition, label: 'expired Hub issue', expired: true });
      continue;
    }
    if (disposition.policy === 'known') {
      knownHubIssues.push({ ...record, ...disposition, issueClass: disposition.signatureClass, label: 'known Hub issue' });
      continue;
    }
    if (disposition.policy === 'report-only') {
      knownHubSignatures.push({ ...record, ...disposition, signatureClass: disposition.signatureClass, label: 'report-only Hub signature' });
      continue;
    }
    newHubSignatures.push({ ...record, ...disposition, label: 'new Hub signature', signatureClass: 'new Hub signature' });
  }
  for (const record of hubVizAborts) knownHubAborts.push({ ...record, issueClass: 'Hub viz ERR_ABORTED', label: 'report-only Hub transport telemetry', reviewBy: null });
}
const hubSignatureCounts = countBy([...knownHubSignatures, ...newHubSignatures], 'signatureClass');
const hubAbortCountsByPath = countBy(knownHubAborts, 'path');
const hubErrorTelemetryByStory = Object.entries(countBy(hubErrorTelemetry, 'step')).map(([story, count]) => ({ story, count, policy: 'report-only Hub /error telemetry', reviewBy: 'none (telemetry; payload signatures remain classified)' }));
const hubPolicySummary = [
  ...Object.entries(countBy(knownHubIssues, 'issueClass')).map(([name, count]) => ({ name, count, policy: 'known Hub issue', reviewBy: '2027-03-01' })),
  ...Object.entries(countBy(knownHubSignatures, 'signatureClass')).map(([name, count]) => ({ name, count, policy: 'report-only documented class', reviewBy: 'none (documented Hub baseline)' })),
  ...Object.entries(countBy(newHubSignatures, 'signatureClass')).map(([name, count]) => ({ name, count, policy: 'FAIL: unknown Hub signature', reviewBy: 'none' })),
  ...Object.entries(hubAbortCountsByPath).map(([path, count]) => ({ name: 'Hub viz ERR_ABORTED ' + path, count, policy: 'report-only Hub transport telemetry', reviewBy: 'none (telemetry)' })),
];
const knownHubIssueConsequences = [];
for (const issue of knownHubIssues.filter((record) => record.issueClass === 'selection subscription refusal')) {
  const index = usageFailures.findIndex((failure) => failure.step === issue.step
    && failure.problem === 'example.html did not show the selection update');
  if (index >= 0) {
    const [failure] = usageFailures.splice(index, 1);
    knownHubIssueConsequences.push({ ...failure, label: 'known Hub issue consequence', reviewBy: issue.reviewBy, frameRole: issue.frameRole });
  }
}
const report = {
  mode, host: hostMode, docsOrigin, vizHost, allowedOrigins: [...allowedOrigins], seconds: Math.round((Date.now() - started) / 1000),
  entriesUsed: usage.length, skipped, uploads: stub.uploads,
  requestTotals: { total: requests.length, byKind: countBy(requests, 'kind'), byRole: countBy(requests, 'role') },
  thirdParty: { docsInitiated: docsInitiatedThirdParty, vizInitiated: vizInitiatedThirdParty }, blockedThirdRequests, redirectResponses,
  httpFailures, requestFailures, testCausedAborts, pageErrors, consoleErrors, usageFailures, routeChecks, vizReported: vizHttp, retried, hubErrorTelemetry, hubErrorTelemetryByStory,
  knownHubIssues, knownHubIssueConsequences, expiredHubIssues, knownHubSignatures, newHubSignatures, hubSignatureCounts, hubVizAborts: knownHubAborts, hubAbortCountsByPath, hubPolicySummary, storyRetries, screenshots, fatal,
  usage,
};
const failed = Boolean(fatal) || thirdParty.length > 0 || httpFailures.length > 0 || pageErrors.length > 0
  || consoleErrors.length > 0 || usageFailures.length > 0 || requestFailures.length > 0
  || expiredHubIssues.length > 0 || newHubSignatures.length > 0;
report.result = failed ? 'FAIL' : 'PASS';
await writeFile(resolve(evidenceDir, 'docs-usage.json'), JSON.stringify(report, null, 2));
await writeFile(resolve(evidenceDir, 'requests.json'), JSON.stringify(requests, null, 2));

const line = (r) => '- `' + r.url + '` (' + (r.resourceType || '') + ') from ' + r.role + ' frame `' + r.initiatorFrame + '` during `' + r.step + '`';
const uniq = (items, key) => [...new Map(items.map((i) => [key(i), i])).values()];
const md = [
  '# Docs usage network check: ' + label + ' — ' + report.result,
  '',
  'Docs origin `' + docsOrigin + '`; viz `' + vizHost + '`; allowed origins: ' + [...allowedOrigins].map((o) => '`' + o + '`').join(', ') + '.',
  'Entries used: ' + usage.length + '; skipped: ' + skipped.length + '; uploads served: ' + stub.uploads.length + '; requests: ' + requests.length
    + ' (' + Object.entries(report.requestTotals.byKind).map(([k, v]) => k + ' ' + v).join(', ') + '); by initiating frame: '
    + Object.entries(report.requestTotals.byRole).map(([k, v]) => k + ' ' + v).join(', ') + '.',
  '',
  '## Third-origin requests from docs/Storybook frames (' + docsInitiatedThirdParty.length + ')',
  ...uniq(docsInitiatedThirdParty, (r) => r.url + r.step).map(line),
  '',
  '## Third-origin requests initiated by the viz frame (' + vizInitiatedThirdParty.length + ')',
  ...uniq(vizInitiatedThirdParty, (r) => r.url).map(line),
  '',
  '## Allowed-origin HTTP failures (' + httpFailures.length + ')',
  ...httpFailures.map((r) => '- ' + r.status + ' `' + r.url + '` from ' + r.role + ' during `' + r.step + '`'),
  '',
  '## Request failures (' + requestFailures.length + ')',
  ...requestFailures.map((r) => '- `' + r.url + '`: ' + r.error + ' during `' + r.step + '`'),
  '',
  '## Test-caused ERR_ABORTED suppressions (' + testCausedAborts.length + ')',
  ...testCausedAborts.map((r) => '- `' + r.url + '` during `' + r.step + '` (' + r.reason + ')'),
  '',
  '## Page errors (' + pageErrors.length + ')',
  ...pageErrors.map((r) => '- `' + r.step + '`: ' + r.error.split('\n')[0]),
  '',
  '## Console errors (' + consoleErrors.length + ')',
  ...consoleErrors.map((r) => '- `' + r.step + '`: ' + r.text.split('\n')[0] + (r.location ? ' (' + r.location + ')' : '')),
  '',
  '## Usage failures (' + usageFailures.length + ')',
  ...usageFailures.map((r) => '- `' + r.step + '`: ' + r.problem),
  '',
  '## Nexus routes',
  ...routeChecks.map((r) => '- ' + (r.ok ? 'OK' : 'FAIL') + ' `' + r.route + '`' + (r.previewId ? ' -> ' + r.viewMode + ' `' + r.previewId + '`' : '') + (r.status ? ' HTTP ' + r.status : '') + (r.error ? ' ' + r.error : '')),
  ...(storyRetries.length ? ['', '## Stories retried in a fresh tab (' + storyRetries.length + ')', ...storyRetries.map((r) => '- `' + r.id + '`: first tab failed (' + r.reason + '); fresh-tab retry passed')] : []),
  ...(mode === 'nightly' ? [
    '', '## Known Hub issues (' + knownHubIssues.length + ')',
    ...knownHubIssues.map((r) => '- known Hub issue: `' + r.step + '` from `' + r.frameRole + '` frame; review-by `' + r.reviewBy + '`: ' + r.text.split('\n')[0]),
    '', '## Known Hub issue consequences (' + knownHubIssueConsequences.length + ')',
    ...knownHubIssueConsequences.map((r) => '- known Hub issue consequence: `' + r.step + '` from `' + r.frameRole + '` frame; review-by `' + r.reviewBy + '`: ' + r.problem),
    '', '## Expired Hub issues (' + expiredHubIssues.length + ')',
    ...expiredHubIssues.map((r) => '- FAIL: `' + r.step + '` from `' + r.frameRole + '` frame; review-by `' + r.reviewBy + '` has passed: ' + r.text.split('\n')[0]),
    '', '## Hub-viz policy by class',
    ...hubPolicySummary.map((r) => '- ' + r.name + ': ' + r.count + '; ' + r.policy + '; expiry/review-by: ' + r.reviewBy),
    '', '## Viz-origin Hub /error failure telemetry by story',
    ...hubErrorTelemetryByStory.map((r) => '- `' + r.story + '`: ' + r.count + '; report-only request telemetry; payload signature classification still applies; expiry: none'),
    '', '## Viz-origin Hub ERR_ABORTED counts by path',
    ...Object.entries(hubAbortCountsByPath).map(([path, count]) => '- ' + path + ': ' + count + '; report-only Hub transport telemetry; expiry: none'),
    '', '## New Hub signatures (fail nightly) (' + newHubSignatures.length + ')',
    ...newHubSignatures.map((r) => '- new Hub signature: `' + r.step + '` from `' + (r.frameRole || r.role || 'unknown') + '` frame: ' + (r.text || r.error || r.url || 'no signature text').split('\n')[0]),
  ] : []),
  '',
  fatal ? '## Fatal\n\n```\n' + fatal + '\n```' : '',
].join('\n');
await writeFile(resolve(evidenceDir, 'summary.md'), md + '\n');
console.log(md);
console.log('Evidence: ' + evidenceDir);
process.exit(failed ? 1 : 0);
