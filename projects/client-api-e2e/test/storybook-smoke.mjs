import { createServer } from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createVizStub } from './support/viz-stub.mjs';
import { assertGraphLoaded, assertNoRouteErrors, captureAndFinalizeOutcome, storybookGateExitCode } from './support/storybook-assertions.mjs';
import { checkoutIdentity, requireTrustedIdentity, verifyMarker, waitForMatchingMarker } from './storybook-artifact.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const artifactDir = path.resolve(process.env.STORYBOOK_ARTIFACT_DIR || path.join(repo, 'docs-build'));
const resultsDir = path.resolve(process.env.STORYBOOK_RESULTS_DIR || path.join(repo, 'storybook-gate-results'));
const mode = process.env.STORYBOOK_SMOKE_MODE || 'predeploy';
const publicBase = process.env.STORYBOOK_BASE_URL || 'https://graphistry.github.io/graphistry-js/';
const expectedCommit = process.env.EXPECTED_SOURCE_COMMIT || process.env.EXPECTED_STORYBOOK_COMMIT;
const expectedTree = process.env.EXPECTED_SOURCE_TREE;
const expectedSha256 = process.env.EXPECTED_ARTIFACT_SHA256;
const staticPrefix = '/static/js-docs';
const expectedRouteInventory = JSON.parse(await fs.readFile(path.join(here, 'fixtures/storybook-expected-routes.json'), 'utf8'));
const publicRouteSpecs = [
  { id: 'graphistry-react-style--predefined-dataset', kind: 'react' },
  { id: 'graphistry-react-style--docs', kind: 'docs-react' },
  { id: 'graphistry-vanilla-js--instantiate-graphistry-js', kind: 'vanilla' },
];
const requiredRouteIds = [
  'graphistry-react-style--predefined-dataset',
  'graphistry-react-style--docs',
  'graphistry-vanilla-js--instantiate-graphistry-js',
  'graphistry-react-upload--upload-edges',
  'graphistry-react-upload--upload-edges-and-nodes',
  'graphistry-react-upload--predefined-dataset',
];
const screenshotIds = new Set(requiredRouteIds.concat([
  'graphistry-react-style--predefined-dataset',
  'graphistry-react-style--docs',
  'graphistry-vanilla-js--instantiate-graphistry-js',
]));


await fs.mkdir(resultsDir, { recursive: true });
let server;
let pagesFixtureServer;
let pagesFixtureMarkerUrl;
let baseUrl = publicBase;
let stub;
let marker;
let identity;
let artifactSha256 = null;
const report = {
  schemaVersion: 1,
  mode,
  startedAt: new Date().toISOString(),
  vizStub: 'projects/client-api-e2e/test/support/viz-stub.mjs served locally; no Hub visualization requests or credentials',
  uploadCoverage: 'Both public upload stories show sample previews and JSON input; no default ETL request is allowed',
  routes: [],
};

async function serveStatic(request, response) {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (stub && await stub.handle(request, response)) return;
  let relative;
  if (url.pathname === staticPrefix || url.pathname === staticPrefix + '/') {
    relative = 'index.html';
  } else if (url.pathname.startsWith(staticPrefix + '/')) {
    relative = decodeURIComponent(url.pathname.slice(staticPrefix.length + 1));
  } else {
    response.writeHead(404).end('not found');
    return;
  }
  const full = path.resolve(artifactDir, relative);
  if (!full.startsWith(artifactDir + path.sep) && full !== path.join(artifactDir, 'index.html')) {
    response.writeHead(400).end('bad path');
    return;
  }
  try {
    const bytes = await fs.readFile(full);
    const ext = path.extname(full).toLowerCase();
    const types = {
      '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
      '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
      '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
      '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2',
      '.ttf': 'font/ttf', '.map': 'application/json', '.xml': 'application/xml',
    };
    response.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': 'no-store' });
    response.end(bytes);
  } catch {
    response.writeHead(404).end('not found');
  }
}

async function startPagesFixture() {
  const prefix = '/graphistry-js/';
  pagesFixtureServer = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    if (!url.pathname.startsWith(prefix)) {
      response.writeHead(404).end('not found');
      return;
    }
    const relative = url.pathname.slice(prefix.length) || 'index.html';
    const mappedRequest = Object.create(request);
    mappedRequest.url = staticPrefix + '/' + relative;
    await serveStatic(mappedRequest, response);
  });
  await new Promise((resolve) => pagesFixtureServer.listen(0, '127.0.0.1', resolve));
  const port = pagesFixtureServer.address().port;
  const localOrigin = 'http://127.0.0.1:' + port;
  pagesFixtureMarkerUrl = localOrigin + prefix + 'storybook-build-marker.json';
  return 'http://graphistry.github.io:' + port + prefix;
}

async function startLocalServer({ staticFiles }) {
  const originForStub = [];
  stub = createVizStub({ allowedCorsOrigins: originForStub });
  server = createServer(async (request, response) => {
    if (staticFiles) return serveStatic(request, response);
    if (stub && await stub.handle(request, response)) return;
    response.writeHead(404).end('not found');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  originForStub.push(origin, new URL(publicBase).origin);
  return origin;
}

function staticAssetPath(url) {
  if (url.hostname !== 'hub.graphistry.com' || !url.pathname.startsWith('/static/assets/images/logo/')) return null;
  const name = path.basename(url.pathname);
  const candidate = path.join(artifactDir, name);
  return candidate;
}

async function installBrowserNetworkPolicy(page, pageOrigin, localStubOrigin, outcome) {
  await page.route('**/*', async (requestRoute) => {
    const request = requestRoute.request();
    const url = new URL(request.url());
    if (url.pathname.split('/').some((segment) => segment.toLowerCase() === 'etl')) {
      outcome.errors.push('unexpected ETL request: ' + request.method() + ' ' + request.url());
      outcome.externalBlocked.push(request.url());
      return requestRoute.abort();
    }
    if (url.origin === pageOrigin) {
      if (url.pathname.startsWith('/graph/') || url.pathname === '/etl') {
        outcome.vizStubbed = true;
        outcome.stubbedRequestCount += 1;
        if (outcome.stubbedRequests.length < 10) outcome.stubbedRequests.push(request.method() + ' local-stub ' + url.pathname);
      }
      return requestRoute.continue();
    }
    if (url.hostname === 'hub.graphistry.com' && url.pathname.startsWith('/graph/')) {
      outcome.vizStubbed = true;
      outcome.stubbedRequestCount += 1;
      if (outcome.stubbedRequests.length < 10) outcome.stubbedRequests.push(request.method() + ' ' + url.hostname + url.pathname);
      if (request.method() !== 'GET') {
        outcome.errors.push('unexpected non-GET visualization request: ' + request.method() + ' ' + request.url());
        outcome.externalBlocked.push(request.url());
        return requestRoute.abort();
      }
      const response = await page.request.get(localStubOrigin + url.pathname + url.search);
      return requestRoute.fulfill({ response });
    }
    if (url.hostname === 'hub.graphistry.com' && url.pathname === '/etl') {
      outcome.errors.push('unexpected public ETL request: ' + request.method() + ' ' + request.url());
      outcome.externalBlocked.push(request.url());
      return requestRoute.abort();
    }
    const logo = staticAssetPath(url);
    if (logo) {
      try {
        outcome.stubbedRequests.push('GET local brand asset ' + path.basename(logo));
        return requestRoute.fulfill({ status: 200, path: logo });
      } catch {
        // A missing local copy is reported as a failed asset by the route assertion below.
      }
    }
    outcome.externalBlocked.push(request.url());
    return requestRoute.abort('blockedbyclient');
  });
}

function assertRouteInventory(entries) {
  const actual = entries.map(({ id, type }) => ({ id, type })).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const expected = [...expectedRouteInventory].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    const expectedIds = new Set(expected.map(({ id }) => id));
    const actualIds = new Set(actual.map(({ id }) => id));
    const missing = expected.filter(({ id }) => !actualIds.has(id)).map(({ id }) => id);
    const unexpected = actual.filter(({ id }) => !expectedIds.has(id)).map(({ id }) => id);
    const wrongTypes = actual.filter(({ id, type }) => expected.find((entry) => entry.id === id)?.type !== type)
      .map(({ id, type }) => id + ':' + type);
    throw new Error('Storybook route inventory differs from independent baseline: ' +
      JSON.stringify({ missing, unexpected, wrongTypes }));
  }
}

async function runRoute(browser, route, pageOrigin, localStubOrigin, identitySha) {
  const uploadsBefore = stub ? stub.uploads.length : 0;
  const outcome = {
    id: route.id,
    type: route.type || 'public',
    url: new URL(route.path, baseUrl).href,
    status: null,
    screenshot: null,
    errors: [],
    externalBlocked: [],
    stubbedRequests: [],
    stubbedRequestCount: 0,
    vizStubbed: false,
    uploadRequests: 0,
    passed: false,
  };
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  page.on('pageerror', (error) => outcome.errors.push('pageerror: ' + error.message));
  page.on('console', (message) => { if (message.type() === 'error') outcome.errors.push('console: ' + message.text()); });
  page.on('requestfailed', (request) => outcome.errors.push('requestfailed: ' + request.url() + ' (' + (request.failure()?.errorText || 'unknown') + ')'));
  page.on('response', (response) => { if (response.status() >= 400) outcome.errors.push('HTTP ' + response.status() + ': ' + response.url()); });
  await installBrowserNetworkPolicy(page, pageOrigin, localStubOrigin, outcome);

  try {
    const response = await page.goto(outcome.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    outcome.status = response?.status() ?? null;
    if (!response?.ok()) throw new Error('route response was HTTP ' + outcome.status);

    if (route.kind === 'index') {
      const tree = page.locator('#storybook-explorer-tree');
      await tree.waitFor({ state: 'visible', timeout: 20000 });
      const index = JSON.parse(await fs.readFile(path.join(artifactDir, 'index.json'), 'utf8'));
      const entries = Object.values(index.entries).filter((entry) => entry.type === 'story' || entry.type === 'docs');
      outcome.indexedRouteCount = entries.length;
      if (entries.length !== 60) throw new Error('Expected 60 Storybook story/docs entries, got ' + entries.length);
      assertRouteInventory(entries);
      const ids = new Set(entries.map((entry) => entry.id));
      const missing = requiredRouteIds.filter((id) => !ids.has(id));
      if (missing.length) throw new Error('Missing required indexed routes: ' + missing.join(', '));
      const sideBarText = await tree.innerText();
      if (!sideBarText.includes('Graphistry: React style') || !sideBarText.includes('Graphistry: React upload')) {
        throw new Error('Storybook index omitted required sidebar groups');
      }
    } else {
      const preview = page.frameLocator('#storybook-preview-iframe');
      await page.locator('#storybook-preview-iframe').waitFor({ state: 'visible', timeout: 20000 });
      if (route.kind === 'docs') {
        const body = preview.locator('#storybook-docs');
        await body.waitFor({ state: 'visible', timeout: 30000 });
        const text = await body.innerText();
        if (text.trim().length < 40) throw new Error('Docs route is blank or incomplete');
        outcome.activeGraphFrames = await preview.locator('iframe[src*="graph.html"]').count();
      } else {
        const root = preview.locator('#storybook-root');
        await root.waitFor({ state: 'visible', timeout: 30000 });
        const children = await root.evaluate((element) => element.childElementCount);
        const intentionallyEmpty = route.id === 'graphistry-react-style--empty' || route.id === 'graphistry-react-upload--empty';
        if (intentionallyEmpty) {
          const containers = await root.locator('.graphistry-container').count();
          if (containers !== 1) throw new Error('Intentional Empty story must mount one graph container; found ' + containers);
        } else if (route.id === 'introduction-graphistry-javascript-apis--some-story') {
          const content = await root.innerText();
          if (!content.includes('Story content')) throw new Error('Introduction story content sentinel missing');
        } else if (children === 0) throw new Error('Story rendered a blank preview root');
        outcome.previewChildren = children;
      }

      const graphFrames = preview.locator('iframe[src*="graph.html"]');
      const graphCount = await graphFrames.count();
      outcome.graphFrames = graphCount;
      const intentionallyEmpty = route.id === 'graphistry-react-style--empty' || route.id === 'graphistry-react-upload--empty';
      const introStory = route.id === 'introduction-graphistry-javascript-apis--some-story';
      if (intentionallyEmpty && graphCount !== 0) throw new Error('Intentional Empty story unexpectedly rendered a graph iframe');
      if (route.kind === 'story' && !intentionallyEmpty && !introStory && graphCount < 1) {
        throw new Error('Nonempty graph story has no visualization iframe');
      }
      let loadedGraphFrames = 0;
      let noSplashFrameCount = 0;
      const splashModes = { true: 0, false: 0, omitted: 0 };
      for (let i = 0; i < graphCount; i += 1) {
        const iframe = graphFrames.nth(i);
        const src = await iframe.getAttribute('src');
        const params = new URL(src, baseUrl).searchParams;
        const actualSplash = params.has('splashAfter') ? params.get('splashAfter') : 'omitted';
        splashModes[actualSplash] = (splashModes[actualSplash] || 0) + 1;
        let expectedSplash;
        if (route.id.startsWith('graphistry-vanilla-js--')) {
          if (route.id === 'graphistry-vanilla-js--docs') {
            if (actualSplash === 'true') throw new Error('Vanilla Docs changed its measured splash defaults');
            expectedSplash = actualSplash;
          } else if (route.id === 'graphistry-vanilla-js--predefined-dataset') {
            expectedSplash = 'omitted';
          } else {
            expectedSplash = 'false';
          }
        } else if (route.id === 'graphistry-react-style--docs' && actualSplash === 'false') {
          expectedSplash = 'false';
          noSplashFrameCount += 1;
        } else if (route.id === 'graphistry-react-style--no-splash-screen') {
          expectedSplash = 'false';
        } else {
          expectedSplash = 'true';
        }
        if (actualSplash !== expectedSplash) {
          throw new Error('Unexpected splashAfter=' + actualSplash + ' for ' + route.id + '; expected ' + expectedSplash);
        }
        const frame = iframe.contentFrame();
        await frame.locator('#graph-stub').waitFor({ state: 'visible', timeout: 15000 });
        if (actualSplash === 'false') {
          await frame.locator('#stub-status').filter({ hasText: /connected/ }).waitFor({ state: 'visible', timeout: 15000 });
        } else {
          await frame.locator('#stub-splash').waitFor({ state: 'visible', timeout: 10000 });
        }
        loadedGraphFrames += 1;
      }

      if (route.id === 'graphistry-react-style--predefined-dataset') {
        const frame = graphFrames.first();
        if (!(await frame.getAttribute('src')).includes('dataset=Miserables')) throw new Error('React predefined dataset iframe sentinel missing');
        if (await preview.locator('.graphistry-loading-placeholder:visible').count()) throw new Error('React predefined dataset remained in a loading state');
      } else if (route.id === 'graphistry-react-style--docs') {
        const text = await preview.locator('#storybook-docs').innerText();
        if (!text.includes('Graphistry: React style')) throw new Error('React Docs title/sentinel missing');

      } else if (route.id === 'graphistry-vanilla-js--instantiate-graphistry-js') {
        await preview.getByText(/graphistryJS instantiated:/).waitFor({ state: 'visible', timeout: 30000 });
      } else if (route.id === 'graphistry-react-upload--predefined-dataset') {
        if (graphCount !== 1 || !(await graphFrames.first().getAttribute('src')).includes('dataset=Miserables')) {
          throw new Error('Credential-free React upload-group preview missing');
        }
      } else if (route.id === 'graphistry-react-upload--upload-edges' || route.id === 'graphistry-react-upload--upload-edges-and-nodes') {
        await preview.getByTestId('graphistry-upload-example').waitFor({ state: 'visible', timeout: 15000 });
        const sample = await preview.getByTestId('graphistry-upload-example').innerText();
        if (!sample.includes('server') || !sample.includes('edges') || !sample.includes('separate preloaded Les Mis') || graphCount !== 1) {
          throw new Error('Safe upload story is missing server guidance, example input, or separately labeled sample preview');
        }
        if (new URL(await graphFrames.first().getAttribute('src'), baseUrl).searchParams.get('splashAfter') !== 'true') {
          throw new Error('Safe upload sample preview did not retain splashAfter=true');
        }
        if (stub.uploads.length !== uploadsBefore) throw new Error('Public upload story issued a default ETL POST');
        outcome.uploadRequests = stub.uploads.length - uploadsBefore;
      }
      if (route.id === 'graphistry-react-upload--docs'
          && (stub.uploads.length !== uploadsBefore || graphCount !== 4
            || splashModes.true !== 4 || splashModes.false !== 0 || splashModes.omitted !== 0)) {
        throw new Error('React upload Docs graph or ETL expectations changed: ' + JSON.stringify({ graphCount, splashModes }));
      }
      if (route.id === 'graphistry-react-upload--docs' && graphCount > 0) {
        for (let i = 0; i < graphCount; i += 1) {
          if (new URL(await graphFrames.nth(i).getAttribute('src'), baseUrl).searchParams.get('splashAfter') !== 'true') {
            const title = await graphFrames.nth(i).getAttribute('title');
            if (!/No Splash Screen/i.test(title || '')) throw new Error('Upload Docs graph omitted splashAfter=true outside the explicit No Splash Screen example');
          }
        }
      }
      if (route.kind === 'story' && !intentionallyEmpty && !introStory) {
        assertGraphLoaded({ id: route.id, graphFrameCount: graphCount, loadedFrameCount: loadedGraphFrames });
      }
      if (route.id === 'graphistry-react-style--docs'
          && (noSplashFrameCount !== 1 || splashModes.true !== 39 || splashModes.false !== 1)) {
        throw new Error('React Docs splash expectations changed: ' + JSON.stringify(splashModes));
      }
      if (route.id === 'graphistry-vanilla-js--docs'
          && (splashModes.omitted !== 2 || splashModes.false !== 9 || splashModes.true !== 0)) {
        throw new Error('Vanilla Docs splash expectations changed: ' + JSON.stringify(splashModes));
      }
      if (route.kind === 'docs' && stub.uploads.length !== uploadsBefore) {
        throw new Error('Docs route issued an ETL request');
      }
      if (route.kind !== 'index' && /Minified React error|The above error occurred|Something went wrong|error boundary/i.test(await page.locator('body').innerText())) {
        throw new Error('React error panel or error-boundary text visible');
      }
      if (route.kind !== 'index' && await page.locator('.sb-errordisplay:visible, [data-testid="error"]:visible').count()) {
        throw new Error('Storybook error panel visible');
      }
    }
    assertNoRouteErrors(outcome);
    if (route.kind === 'index' && outcome.indexedRouteCount !== 60) {
      throw new Error('Storybook index route inventory sentinel missing');
    }
    if (stub && stub.uploads.length !== uploadsBefore && !route.id.startsWith('graphistry-react-upload--')) {
      throw new Error('Unexpected ETL request outside React upload stories');
    }
    if (route.kind !== 'index' && outcome.graphFrames > 0 && !outcome.vizStubbed) throw new Error('expected local visualization stub was not used');
  } catch (error) {
    outcome.errors.push(error.message);
  } finally {
    outcome.uploadRequests = stub ? stub.uploads.length - uploadsBefore : 0;
    await captureAndFinalizeOutcome(outcome, async () => {
      if (screenshotIds.has(route.id)) {
        const file = identitySha.slice(0, 12) + '-' + route.id.replace(/[^a-zA-Z0-9_-]/g, '-') + '.png';
        outcome.screenshot = file;
        await page.screenshot({ path: path.join(resultsDir, file), fullPage: true, animations: 'disabled' });
      }
    });
    report.routes.push(outcome);
    await page.close();
  }
  return outcome;
}

async function runDocsNavigation(browser, pageOrigin, localStubOrigin) {
  const result = { from: 'graphistry-react-style--docs', to: 'graphistry-react-style--predefined-dataset', passed: false, errors: [], externalBlocked: [], stubbedRequests: [], stubbedRequestCount: 0, vizStubbed: false };
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  page.on('pageerror', (error) => result.errors.push('pageerror: ' + error.message));
  page.on('console', (message) => { if (message.type() === 'error') result.errors.push('console: ' + message.text()); });
  page.on('requestfailed', (request) => result.errors.push('requestfailed: ' + request.url()));
  await installBrowserNetworkPolicy(page, pageOrigin, localStubOrigin, result);
  try {
    await page.goto(new URL('?path=/docs/graphistry-react-style--docs', baseUrl).href, { waitUntil: 'domcontentloaded', timeout: 45000 });
    const tree = page.locator('#storybook-explorer-tree');
    const preview = page.frameLocator('#storybook-preview-iframe');
    const docs = preview.locator('#storybook-docs');
    await docs.waitFor({ state: 'visible', timeout: 30000 });
    if (!(await docs.innerText()).includes('Graphistry: React style')) throw new Error('React Docs heading missing before navigation');
    const docGraphs = docs.locator('iframe[src*="graph.html"]');
    if (await docGraphs.count() < 1) throw new Error('React Docs rendered no graph frames before navigation');
    const docGraph = docGraphs.first();
    await docGraph.waitFor({ state: 'visible', timeout: 15000 });
    await docGraph.contentFrame().locator('#stub-splash').waitFor({ state: 'visible', timeout: 15000 });
    await tree.getByText('Predefined Dataset', { exact: true }).first().click();
    await page.waitForURL(/path=\/story\/graphistry-react-style--predefined-dataset/, { timeout: 15000 });
    await docs.waitFor({ state: 'hidden', timeout: 15000 });
    const targetGraph = preview.locator('#storybook-root iframe.graphistry-iframe');
    await targetGraph.waitFor({ state: 'visible', timeout: 15000 });
    if (!(await targetGraph.getAttribute('src')).includes('dataset=Miserables')) {
      throw new Error('React Docs navigation did not render the Miserables target graph');
    }
    await targetGraph.contentFrame().locator('#stub-splash').waitFor({ state: 'visible', timeout: 15000 });
  } catch (error) {
    result.errors.push(error.message);
  } finally {
    await captureAndFinalizeOutcome(result, async () => {});
    await page.close();
  }
  report.navigation = result;
  return result;
}

try {
  if (mode === 'predeploy') {
    identity = checkoutIdentity(repo);
    marker = await verifyMarker(artifactDir, {
      expectedSha256,
      expectedCommit: expectedCommit || identity.sourceCommit,
      expectedTree: expectedTree || identity.sourceTree,
    });
    artifactSha256 = marker.artifactSha256;
    report.runnerSourceCommit = identity.sourceCommit;
    report.runnerSourceTree = identity.sourceTree;
    const origin = await startLocalServer({ staticFiles: true });
    baseUrl = origin + staticPrefix + '/';
    report.sourceCommit = marker.sourceCommit;
    report.sourceTree = marker.sourceTree;
    report.eventSha = identity.eventSha || marker.eventSha || marker.sourceCommit;
    report.pullRequestHeadSha = identity.pullRequestHeadSha;
    report.artifactSha256 = artifactSha256;
    report.artifactDigestExcludes = marker.artifactDigestExcludes;
    report.hiddenFiles = marker.hiddenFiles;
    report.indexedRouteCount = Object.values(JSON.parse(await fs.readFile(path.join(artifactDir, 'index.json'), 'utf8')).entries)
      .filter((entry) => entry.type === 'story' || entry.type === 'docs').length;
  } else if (mode === 'postdeploy') {
    if (!expectedCommit || !expectedTree || !expectedSha256) {
      throw new Error('Trusted source commit, source tree, and artifact digest outputs are required in postdeploy mode');
    }
    identity = { sourceCommit: expectedCommit, sourceTree: expectedTree };
    if (process.env.STORYBOOK_POSTDEPLOY_FIXTURE === '1') {
      baseUrl = await startPagesFixture();
      report.pagesFixture = true;
    }
    const origin = await startLocalServer({ staticFiles: false });
    const markerUrl = new URL(pagesFixtureMarkerUrl || new URL('storybook-build-marker.json', baseUrl).href);
    markerUrl.searchParams.set('expectedCommit', expectedCommit);
    markerUrl.searchParams.set('expectedTree', expectedTree);
    markerUrl.searchParams.set('expectedSha256', expectedSha256);
    const matched = await waitForMatchingMarker({
      markerUrl: markerUrl.href,
      expectedCommit,
      expectedTree,
      expectedSha256,
    });
    marker = matched.marker;
    artifactSha256 = marker.artifactSha256;
    report.markerAttempts = matched.attempts;
    report.sourceCommit = marker.sourceCommit;
    report.sourceTree = marker.sourceTree;
    report.eventSha = marker.eventSha;
    report.pullRequestHeadSha = marker.pullRequestHeadSha;
    report.artifactSha256 = artifactSha256;
    report.hiddenFiles = marker.hiddenFiles;
    report.baseUrl = publicBase;
    report.localVizStubOrigin = origin;
  } else if (mode === 'legacy') {
    identity = { sourceCommit: 'e9a5927f', sourceTree: 'unavailable-legacy-unmarked' };
    const origin = await startLocalServer({ staticFiles: false });
    report.publicRevisionHint = 'e9a5927f (planner-reported deployed docs revision; legacy deployment has no build marker)';
    report.expectedRegressionControl = 'This read-only run should fail on the reported React #321 defect.';
    report.sourceCommit = identity.sourceCommit;
    report.sourceTree = identity.sourceTree;
    report.artifactSha256 = 'unavailable-legacy-deployment-has-no-marker';
    report.baseUrl = publicBase;
    report.localVizStubOrigin = origin;
  } else {
    throw new Error('Unknown STORYBOOK_SMOKE_MODE: ' + mode);
  }

  const pageOrigin = new URL(baseUrl).origin;
  const localStubOrigin = 'http://127.0.0.1:' + server.address().port;
  report.baseUrl = baseUrl;
  const browser = await chromium.launch({
    headless: true,
    args: process.env.STORYBOOK_POSTDEPLOY_FIXTURE === '1'
      ? ['--host-resolver-rules=MAP graphistry.github.io 127.0.0.1']
      : [],
  });
  try {
    let routes;
    if (mode === 'predeploy') {
      const index = JSON.parse(await fs.readFile(path.join(artifactDir, 'index.json'), 'utf8'));
      const entries = Object.values(index.entries)
        .filter((entry) => entry.type === 'story' || entry.type === 'docs')
        .sort((a, b) => a.id.localeCompare(b.id));
      if (entries.length !== 60) throw new Error('Expected 60 Storybook story/docs entries, got ' + entries.length);
      assertRouteInventory(entries);
      const missing = requiredRouteIds.filter((id) => !index.entries[id]);
      if (missing.length) throw new Error('Missing required indexed routes: ' + missing.join(', '));
      routes = [{ id: 'index', path: '', kind: 'index' }, ...entries.map((entry) => ({
        id: entry.id,
        type: entry.type,
        path: entry.type === 'docs' ? '?path=/docs/' + entry.id : '?path=/story/' + entry.id,
        kind: entry.type === 'docs' ? 'docs' : 'story',
      }))];
      report.requiredRouteIds = requiredRouteIds;
      report.indexedRouteCount = entries.length;
    } else {
      routes = publicRouteSpecs.map((spec) => ({
        ...spec,
        type: 'public',
        path: '?path=/story/' + spec.id,
        kind: spec.kind,
      }));
      routes.find((route) => route.id === 'graphistry-react-style--docs').kind = 'docs';
      routes.find((route) => route.id === 'graphistry-react-style--docs').path = '?path=/docs/graphistry-react-style--docs';
    }

    for (const route of routes) {
      await runRoute(browser, route, pageOrigin, localStubOrigin, marker?.sourceCommit || identity.sourceCommit);
    }
    if (mode === 'predeploy') await runDocsNavigation(browser, pageOrigin, localStubOrigin);
  } finally {
    await browser.close();
  }
} catch (error) {
  report.fatalError = error.stack || error.message;
} finally {
  report.finishedAt = new Date().toISOString();
  report.passed = !report.fatalError
    && report.routes.length > 0
    && report.routes.every((route) => route.passed)
    && (mode !== 'predeploy' || (report.routes.length === report.indexedRouteCount + 1 && report.navigation?.passed))
    && !(stub && stub.uploads.length > 0);
  report.stubbedUploads = stub ? stub.uploads : [];
  report.failureCount = report.routes.filter((route) => !route.passed).length +
    (report.navigation?.passed === false ? 1 : 0) + (report.stubbedUploads.length > 0 ? 1 : 0);
  await fs.writeFile(path.join(resultsDir, 'storybook-smoke.json'), JSON.stringify(report, null, 2) + '\n');
  if (server) await new Promise((resolve) => server.close(resolve));
  if (pagesFixtureServer) await new Promise((resolve) => pagesFixtureServer.close(resolve));
}

if (!report.passed) {
  console.error(JSON.stringify(report, null, 2));
  process.exitCode = storybookGateExitCode(report);
} else {
  console.log(JSON.stringify(report, null, 2));
}
