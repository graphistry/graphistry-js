import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createVizStub } from './support/viz-stub.mjs';

const repoRoot = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const docsRoot = resolve(repoRoot, 'docs-build');
const evidenceDir = process.env.DOCS_AIRGAP_EVIDENCE_DIR || '/tmp/docs-airgap-evidence';
const mount = '/tenant/static/js-docs/';
const graphStub = '/tenant/graph/graph.html';
// The React upload stories post to the self-hosted viz server's upload endpoint.
const uploadStub = createVizStub({ prefix: '/tenant' });
await mkdir(evidenceDir, { recursive: true });
const mime = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.map': 'application/json',
  '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

async function walk(dir) {
  const files = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, item.name);
    if (item.isDirectory()) files.push(...await walk(path));
    else if (item.isFile()) files.push(path);
  }
  return files;
}

const server = createServer(async (req, res) => {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  if (pathname === '/tenant/etl' && await uploadStub.handle(req, res)) return;
  if (pathname === graphStub) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><title>Local graph iframe stub</title><main id=graph-stub>LOCAL_GRAPH_STUB</main>');
    return;
  }
  if (pathname === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }
  if (!pathname.startsWith(mount)) {
    res.writeHead(404);
    res.end('Outside docs mount');
    return;
  }
  let relativePath;
  try {
    relativePath = decodeURIComponent(pathname.slice(mount.length));
  } catch {
    res.writeHead(400);
    res.end('Bad path encoding');
    return;
  }
  if (!relativePath || relativePath.endsWith('/')) relativePath += 'index.html';
  const filePath = resolve(docsRoot, relativePath);
  if (filePath !== docsRoot && !filePath.startsWith(docsRoot + sep)) {
    res.writeHead(403);
    res.end('Path traversal denied');
    return;
  }
  try {
    const body = await readFile(filePath);
    res.writeHead(200, { 'content-type': (mime[extname(filePath).toLowerCase()] || 'application/octet-stream') + '; charset=utf-8' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Not found: ' + relativePath);
  }
});

await new Promise((resolveListen, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolveListen);
});
const address = server.address();
assert(address && typeof address === 'object');
const origin = 'http://127.0.0.1:' + address.port;
const base = origin + mount;
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const foreignRequests = [];
const requestLog = [];
const responseLog = [];
const failedResponses = [];
const pageErrors = [];
const consoleErrors = [];
page.on('response', response => {
  responseLog.push({ url: response.url(), status: response.status() });
  if (response.status() >= 400) failedResponses.push(response.status() + ' ' + response.url());
});
page.on('pageerror', error => pageErrors.push(String(error)));
page.on('console', message => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
await page.route('**/*', async route => {
  const requested = new URL(route.request().url());
  if (requested.origin !== origin) {
    requestLog.push({ url: requested.href, origin: requested.origin, action: 'abort' });
    foreignRequests.push(requested.href);
    await route.abort();
    return;
  }
  requestLog.push({ url: requested.href, origin: requested.origin, action: 'continue' });
  await route.continue();
});

function assertBrowserClean(label) {
  assert.deepEqual(foreignRequests, [], label + ' foreign-origin requests:\n' + foreignRequests.join('\n'));
  assert.deepEqual(failedResponses, [], label + ' same-origin HTTP failures:\n' + failedResponses.join('\n'));
  assert.deepEqual(pageErrors, [], label + ' page errors:\n' + pageErrors.join('\n'));
  assert.deepEqual(consoleErrors, [], label + ' console errors:\n' + consoleErrors.join('\n'));
}

async function openAndAssert(url, label) {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  assert(response, label + ': no navigation response');
  assert(response.status() >= 200 && response.status() < 400, label + ': HTTP ' + response.status());
  await page.waitForTimeout(150);
}

try {
  await openAndAssert(base, 'storybook root');
  const index = JSON.parse(await readFile(resolve(docsRoot, 'index.json'), 'utf8'));
  const entries = Object.values(index.entries);
  assert(entries.length > 0, 'Storybook index has no entries');

  for (const entry of entries) {
    const routeName = entry.type === 'docs' ? 'docs' : 'story';
    const target = base + '?path=/' + routeName + '/' + encodeURIComponent(entry.id);
    await openAndAssert(target, 'storybook ' + routeName + ' ' + entry.id);
    const clicked = await page.evaluate(id => {
      const keyed = Array.from(document.querySelectorAll('[data-item-id]')).find(item => item.getAttribute('data-item-id') === id);
      if (keyed) { (keyed.closest('a,button') || keyed).click(); return 'data-item-id'; }
      const anchor = Array.from(document.querySelectorAll('a')).find(item => {
        const href = item.getAttribute('href') || '';
        try { return decodeURIComponent(href).includes(id); } catch { return href.includes(id); }
      });
      if (anchor) { anchor.click(); return 'href:' + anchor.getAttribute('href'); }
      return 'missing; keyed=' + JSON.stringify(Array.from(document.querySelectorAll('[data-item-id]')).map(item => item.getAttribute('data-item-id')).slice(0, 30)) + '; links=' + JSON.stringify(Array.from(document.querySelectorAll('a')).map(item => item.getAttribute('href')).filter(Boolean).slice(0, 30));
    }, entry.id);
    assert.notEqual(clicked, 'missing', 'Could not click Storybook sidebar entry ' + entry.id + ': ' + clicked);
    await page.waitForTimeout(50);
  }

  const managerRoute = entries.find(entry => entry.type === 'story') || entries[0];
  await openAndAssert(base + '?path=/story/' + encodeURIComponent(managerRoute.id), 'storybook manager interaction');
  const groupId = managerRoute.id.split('--')[0];
  const docsEntry = entries.find(entry => entry.type === 'docs' && entry.id.startsWith(groupId + '--'));
  assert(docsEntry, 'No Docs entry paired with story ' + managerRoute.id);
  const docsClicked = await page.locator('a').evaluateAll((anchors, id) => {
    const target = anchors.find(anchor => (anchor.getAttribute('href') || '').includes('/docs/' + id));
    if (!target) return false;
    target.click();
    return true;
  }, docsEntry.id);
  assert(docsClicked, 'Could not click the story Docs link for ' + docsEntry.id);
  await page.waitForFunction(id => new URL(location.href).searchParams.get('path') === '/docs/' + id, docsEntry.id);
  const canvasClicked = await page.locator('a').evaluateAll((anchors, id) => {
    const target = anchors.find(anchor => {
      try { return new URL(anchor.href, location.href).searchParams.get('path') === '/story/' + id; }
      catch { return false; }
    });
    if (!target) return false;
    target.click();
    return true;
  }, managerRoute.id);
  assert(canvasClicked, 'Could not click the Canvas story route for ' + managerRoute.id);
  await page.waitForFunction(id => new URL(location.href).searchParams.get('path') === '/story/' + id, managerRoute.id);
  const hideAddons = page.locator('button[title^="Hide addons"]');
  const showAddons = page.locator('button[title^="Show addons"]');
  await page.locator('button[title^="Hide addons"], button[title^="Show addons"]').first().waitFor({ state: 'visible', timeout: 10000 });
  if (await hideAddons.isVisible()) await hideAddons.click();
  await showAddons.waitFor({ state: 'visible', timeout: 10000 });
  await showAddons.click();
  await hideAddons.waitFor({ state: 'visible', timeout: 10000 });
  await hideAddons.click();
  await showAddons.waitFor({ state: 'visible', timeout: 10000 });
  const exampleFiles = (await walk(resolve(docsRoot, 'examples'))).filter(path => path.endsWith('.html'));
  assert(exampleFiles.length > 0, 'No examples HTML files found');
  for (const file of exampleFiles) {
    await openAndAssert(base + 'examples/' + file.slice(resolve(docsRoot, 'examples').length + 1).split(sep).join('/'), 'example ' + file);
  }
  await openAndAssert(base + 'jsdocs/', 'JSDoc index');
  await openAndAssert(base + 'node-tsdocs/', 'Node TypeDoc index');

  await openAndAssert(base + 'examples/toggles.html', 'toggles example');
  await page.locator('#settings button').first().waitFor({ state: 'visible', timeout: 10000 });
  const buttons = page.locator('button');
  const buttonCount = await buttons.count();
  assert(buttonCount > 0, 'toggles example has no buttons');
  for (let i = 0; i < buttonCount; i++) {
    await buttons.nth(i).click({ timeout: 3000 }).catch(error => {
      throw new Error('toggles button ' + i + ' failed: ' + error.message);
    });
  }
  const graphStubFrame = page.frameLocator('#viz').locator('#graph-stub');
  await graphStubFrame.waitFor({ state: 'visible', timeout: 10000 });
  assert.equal((await graphStubFrame.textContent()).trim(), 'LOCAL_GRAPH_STUB', 'toggles screenshot lacks the local graph sentinel');
  assertBrowserClean('before screenshot capture');
  const introduction = entries.find(entry => entry.type === 'docs' && entry.id === 'introduction--docs');
  assert(introduction, 'Storybook index has no Introduction docs entry');
  await openAndAssert(base + '?path=/docs/' + encodeURIComponent(introduction.id), 'Storybook Introduction air-gap route');
  const introductionFrame = page.frameLocator('#storybook-preview-iframe');
  await introductionFrame.getByText('Graphistry JavaScript clients', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
  await introductionFrame.getByText('GraphistryJS.stories', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
  const introductionText = `${await page.locator('body').innerText()}\n${await introductionFrame.locator('body').innerText()}`;
  assert.doesNotMatch(introductionText, /Learn what.s new|What.s new/i, 'Storybook What’s New toast appeared in the static Introduction build');
  assertBrowserClean('Storybook Introduction air-gap screenshot');
  await page.screenshot({ path: resolve(evidenceDir, 'storybook-introduction-airgap.png'), fullPage: true });
  await openAndAssert(base + 'examples/toggles.html', 'toggles screenshot route');
  const screenshotStub = page.frameLocator('#viz').locator('#graph-stub');
  await screenshotStub.waitFor({ state: 'visible', timeout: 10000 });
  assert.equal((await screenshotStub.textContent()).trim(), 'LOCAL_GRAPH_STUB', 'toggles screenshot lacks the local graph sentinel');
  assertBrowserClean('toggles screenshot');
  await page.screenshot({ path: resolve(evidenceDir, 'toggles.png'), fullPage: true });
  assertBrowserClean('after screenshot capture');
  console.log(JSON.stringify({
    result: 'PASS',
    docsEntries: entries.length,
    examples: exampleFiles.length,
    togglesButtons: buttonCount,
    requestPolicy: 'all non-same-origin requests aborted and recorded',
    graphIframe: 'local stub at ' + graphStub,
    foreignRequests,
    failedResponses,
    pageErrors,
    consoleErrors,
  }, null, 2));
} finally {
  await writeFile(resolve(evidenceDir, 'network-log.json'), JSON.stringify({ requests: requestLog, responses: responseLog, foreignRequests, failedResponses, pageErrors, consoleErrors }, null, 2));
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}

