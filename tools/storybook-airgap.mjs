import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const docsRoot = path.resolve(process.env.DOCS_ROOT || 'docs-build');
const outputDir = path.resolve(process.env.OUTPUT_DIR || '/tmp/storybook-airgap');
const prefix = '/static/js-docs/';
const port = Number(process.env.PORT || 4178);
const mimeTypes = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

if (!fs.existsSync(path.join(docsRoot, 'index.html'))) throw new Error(`No Storybook index.html under ${docsRoot}`);
fs.mkdirSync(outputDir, { recursive: true });
const server = http.createServer((request, response) => {
  const url = new URL(request.url || '/', `http://127.0.0.1:${port}`);
  const pathname = url.pathname === '/favicon.ico' ? `${prefix}favicon.ico` : url.pathname;
  if (!pathname.startsWith(prefix)) {
    response.writeHead(404).end('Not Found');
    return;
  }
  const relative = decodeURIComponent(pathname.slice(prefix.length));
  let file = path.resolve(docsRoot, relative || 'index.html');
  if (!file.startsWith(`${docsRoot}${path.sep}`) && file !== path.join(docsRoot, 'index.html')) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404).end('Not Found');
    return;
  }
  response.writeHead(200, { 'content-type': mimeTypes[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(response);
});
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(port, '127.0.0.1', resolve);
});

const { chromium } = await import(pathToFileURL(path.join(process.env.PLAYWRIGHT_PACKAGE, 'index.mjs')));
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const localOrigin = `http://127.0.0.1:${port}`;
const externalRequests = [];
const pageErrors = [];
const responses = [];
page.on('request', request => {
  const url = new URL(request.url());
  if ((url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== localOrigin) externalRequests.push(request.url());
});
page.on('response', response => responses.push({ url: response.url(), status: response.status() }));
page.on('pageerror', error => pageErrors.push({ message: error.message, stack: error.stack }));
let receipt;
try {
  const response = await page.goto(`${localOrigin}${prefix}?path=/docs/introduction--docs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (!response || !response.ok()) throw new Error(`Introduction response was ${response?.status() ?? 'missing'}`);
  let docsFrame;
  const frameDeadline = Date.now() + 30000;
  while (!docsFrame && Date.now() < frameDeadline) {
    docsFrame = page.frames().find(frame => {
      try { return new URL(frame.url()).searchParams.get('id') === 'introduction--docs'; } catch { return false; }
    });
    if (!docsFrame) await page.waitForTimeout(100);
  }
  if (!docsFrame) throw new Error(`No Storybook preview frame for introduction--docs; frames=${JSON.stringify(page.frames().map(frame => frame.url()))}`);
  await docsFrame.getByText('Graphistry JavaScript clients', { exact: true }).waitFor({ state: 'visible', timeout: 30000 });
  await docsFrame.getByText('GraphistryJS.stories', { exact: true }).waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(2000);
  const body = `${await page.locator('body').innerText()}\n${await docsFrame.locator('body').innerText()}`;
  if (/404 Not Found|Storybook encountered an error|No story found/i.test(body)) throw new Error('Storybook error marker found');
  if (/Learn what.s new|What.s new/i.test(body)) throw new Error('Storybook What’s New toast is visible');
  if (externalRequests.length) throw new Error(`Unexpected outbound requests: ${externalRequests.join(', ')}`);
  if (pageErrors.length) throw new Error(`Unexpected page errors: ${pageErrors.map(error => error.message).join('; ')}`);
  const screenshotPath = path.join(outputDir, 'storybook-introduction-airgap.png');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: screenshotPath, fullPage: true });
  receipt = {
    status: 'pass', route: `${prefix}?path=/docs/introduction--docs`,
    responseStatus: response.status(), responses, previewFrameUrl: docsFrame.url(),
    titleSentinels: ['Graphistry JavaScript clients', 'GraphistryJS.stories'],
    whatsNewVisible: false, outboundRequests: externalRequests, pageErrors,
    screenshot: path.basename(screenshotPath),
    screenshotSha256: crypto.createHash('sha256').update(fs.readFileSync(screenshotPath)).digest('hex'),
  };
} catch (error) {
  receipt = { status: 'fail', externalRequests, pageErrors, responses,
    frameUrls: page.frames().map(frame => frame.url()),
    body: await page.locator('body').innerText().catch(() => ''),
    failure: { message: error.message, stack: error.stack } };
  const failureScreenshot = path.join(outputDir, 'storybook-introduction-airgap-failure.png');
  await page.screenshot({ path: failureScreenshot, fullPage: true }).catch(() => {});
  receipt.screenshot = path.basename(failureScreenshot);
  throw error;
} finally {
  fs.writeFileSync(path.join(outputDir, 'storybook-airgap-results.json'), `${JSON.stringify(receipt, null, 2)}\n`);
  await page.close();
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify(receipt, null, 2));
