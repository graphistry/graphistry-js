import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repoRoot = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const docsRoot = resolve(repoRoot, 'docs-build');
const evidenceDir = process.env.DOCS_AIRGAP_EVIDENCE_DIR || '/tmp/docs-airgap-evidence';
const mount = '/tenant/static/js-docs/';
const graphStub = '/tenant/graph/graph.html';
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
const foreignRequests = [];
const requestLog = [];
const responseLog = [];
const failedResponses = [];
const pageErrors = [];
const consoleErrors = [];
let browser;

function assertBrowserClean(label) {
  assert.deepEqual(foreignRequests, [], label + ' foreign-origin requests:\n' + foreignRequests.join('\n'));
  assert.deepEqual(failedResponses, [], label + ' same-origin HTTP failures:\n' + failedResponses.join('\n'));
  assert.deepEqual(pageErrors, [], label + ' page errors:\n' + pageErrors.join('\n'));
  assert.deepEqual(consoleErrors, [], label + ' console errors:\n' + consoleErrors.join('\n'));
}

try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  page.on('response', response => {
    responseLog.push({ url: response.url(), status: response.status() });
    if (response.status() >= 400) failedResponses.push(response.status() + ' ' + response.url());
  });
  page.on('pageerror', error => pageErrors.push(page.url() + ': ' + String(error)));
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(page.url() + ': ' + message.text());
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

  async function openAndAssert(url, label) {
    const response = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    assert(response, label + ': no navigation response');
    assert(response.status() >= 200 && response.status() < 400, label + ': HTTP ' + response.status());
  }
  await openAndAssert(base, 'storybook root');
  const index = JSON.parse(await readFile(resolve(docsRoot, 'index.json'), 'utf8'));
  const entries = Object.values(index.entries);
  assert(entries.length > 0, 'Storybook index has no entries');

  async function assertGraphStubLoaded(label) {
    const stub = page.frameLocator('#viz').locator('#graph-stub');
    await stub.waitFor({ state: 'visible', timeout: 10000 });
    assert.equal((await stub.textContent()).trim(), 'LOCAL_GRAPH_STUB', label + ' lacks the local graph sentinel');
  }

  const docsScreenshotEntry = entries.find(entry => entry.id === 'introduction--docs') || entries.find(entry => entry.type === 'docs');
  assert(docsScreenshotEntry, 'index.json has no docs entry for screenshot');
  for (const entry of entries) {
    const routeName = entry.type === 'docs' ? 'docs' : 'story';
    const target = base + '?path=/' + routeName + '/' + encodeURIComponent(entry.id);
    await openAndAssert(target, 'storybook ' + routeName + ' ' + entry.id);
    await page.locator('[data-item-id]').first().waitFor({ state: 'visible', timeout: 10000 });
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
    assert(!clicked.startsWith('missing'), 'Could not click Storybook sidebar entry ' + entry.id + ': ' + clicked);
    const previewFrame = page.frameLocator('#storybook-preview-iframe');
    await previewFrame.locator('#storybook-root > *, #storybook-docs > *').first().waitFor({ state: 'visible', timeout: 10000 });
    const storyGraphIframes = previewFrame.locator('iframe[src*="/graph/graph.html"]');
    const storyGraphCount = await storyGraphIframes.count();
    for (let i = 0; i < storyGraphCount; i++) {
      const iframeSrc = await storyGraphIframes.nth(i).getAttribute('src') || '';
      assert(iframeSrc.startsWith(origin + graphStub), 'storybook ' + entry.id + ' iframe src did not target prefixed local stub: ' + iframeSrc);
      const stub = previewFrame.frameLocator('iframe[src*="/graph/graph.html"]').nth(i).locator('#graph-stub');
      await stub.waitFor({ state: 'visible', timeout: 10000 });
      assert.equal((await stub.textContent()).trim(), 'LOCAL_GRAPH_STUB', 'storybook ' + entry.id + ' lacks the local graph sentinel');
    }
  }

  const managerRoute = entries.find(entry => entry.type === 'story') || entries[0];
  await openAndAssert(base + '?path=/story/' + encodeURIComponent(managerRoute.id), 'storybook manager interaction');
  const groupId = managerRoute.id.split('--')[0];
  const docsEntry = entries.find(entry => entry.type === 'docs' && entry.id.startsWith(groupId + '--'));
  assert(docsEntry, 'No Docs entry paired with story ' + managerRoute.id);
  await page.locator('[data-item-id]').first().waitFor({ state: 'visible', timeout: 10000 });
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
    const rel = file.slice(resolve(docsRoot, 'examples').length + 1).split(sep).join('/');
    await openAndAssert(base + 'examples/' + rel, 'example ' + rel);
    if (await page.locator('iframe#viz').count() > 0) {
      await assertGraphStubLoaded('example ' + rel);
    }
  }
  await openAndAssert(base + 'jsdocs/', 'JSDoc index');
  assert((await page.locator('body').innerText()).trim().length > 0, 'JSDoc index rendered empty body');
  await openAndAssert(base + 'node-tsdocs/', 'Node TypeDoc index');
  assert((await page.locator('body').innerText()).trim().length > 0, 'Node TypeDoc index rendered empty body');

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
  await assertGraphStubLoaded('toggles button sweep');
  assertBrowserClean('before screenshot capture');
  await openAndAssert(base + '?path=/docs/' + encodeURIComponent(docsScreenshotEntry.id), 'docs screenshot route');
  const docsHeading = page.frameLocator('#storybook-preview-iframe').locator('h1').filter({ hasText: /Welcome to Graphistry's JavaScript clients/ }).first();
  await docsHeading.waitFor({ state: 'visible', timeout: 10000 });
  assert.match(await docsHeading.innerText(), /Welcome to Graphistry's JavaScript clients/, 'Storybook docs screenshot is missing its expected content sentinel');
  assertBrowserClean('Storybook docs screenshot');
  await page.screenshot({ path: resolve(evidenceDir, 'storybook-docs.png'), fullPage: true });
  async function captureStoryScreenshot(storyId, filename, label) {
    assert(entries.some(entry => entry.id === storyId && entry.type === 'story'), 'index.json missing story ' + storyId);
    await openAndAssert(base + '?path=/story/' + encodeURIComponent(storyId), label + ' route');
    const previewFrame = page.frameLocator('#storybook-preview-iframe');
    const graphIframe = previewFrame.locator('iframe[src*="/graph/graph.html"]').first();
    await graphIframe.waitFor({ state: 'visible', timeout: 10000 });
    const iframeSrc = await graphIframe.getAttribute('src') || '';
    assert(iframeSrc.startsWith(origin + graphStub), label + ' iframe src did not target prefixed local stub: ' + iframeSrc);
    const nestedStub = previewFrame.frameLocator('iframe[src*="/graph/graph.html"]').first().locator('#graph-stub');
    await nestedStub.waitFor({ state: 'visible', timeout: 10000 });
    assert.equal((await nestedStub.textContent()).trim(), 'LOCAL_GRAPH_STUB', label + ' lacks the local graph sentinel');
    assertBrowserClean(label);
    await page.screenshot({ path: resolve(evidenceDir, filename), fullPage: true });
  }

  await captureStoryScreenshot('graphistry-react-style--no-splash-screen', 'storybook-react-story.png', 'Storybook React story screenshot');
  await captureStoryScreenshot('graphistry-vanilla-js--instantiate-graphistry-js', 'storybook-vanilla-js-story.png', 'Storybook Vanilla JS story screenshot');
  await openAndAssert(base + 'examples/toggles.html', 'toggles screenshot route');
  await assertGraphStubLoaded('toggles screenshot');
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
  try {
    await writeFile(resolve(evidenceDir, 'network-log.json'), JSON.stringify({ requests: requestLog, responses: responseLog, foreignRequests, failedResponses, pageErrors, consoleErrors }, null, 2));
  } catch (error) {
    console.error('Failed to write network-log.json:', error);
  }
  if (browser) {
    try {
      await browser.close();
    } catch (error) {
      console.error('Failed to close browser:', error);
    }
  }
  try {
    server.closeAllConnections?.();
    await new Promise(resolveClose => server.close(resolveClose));
  } catch (error) {
    console.error('Failed to close server:', error);
  }
}

