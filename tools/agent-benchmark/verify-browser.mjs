import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [out, vanillaPort, reactPort] = process.argv.slice(2);
const { chromium } = await import(pathToFileURL(path.join(process.env.PLAYWRIGHT_PACKAGE, 'index.mjs')));
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'] });
const results = {};
try {
  for (const [name, port] of [['vanilla-embed', vanillaPort], ['react-dashboard', reactPort]]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    const failedRequests = [];
    page.on('pageerror', (error) => errors.push({ message: error.message, stack: error.stack }));
    page.on('requestfailed', (request) => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
    await page.goto(`http://127.0.0.1:${port}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const graphFrame = page.frames().find((frame) => /graph\.html.*Miserables/.test(frame.url()));
    if (!graphFrame) throw new Error(`${name}: no Hub Miserables iframe found`);
    await graphFrame.locator('canvas').first().waitFor({ state: 'visible', timeout: 120000 });
    const canvasCount = await graphFrame.locator('canvas').count();
    if (canvasCount < 1) throw new Error(`${name}: Hub canvas did not render`);
    await graphFrame.waitForFunction(() => /NODES\s*[\d,]+/.test(document.body.innerText()) && /EDGES\s*[\d,]+/.test(document.body.innerText()), { timeout: 120000 });
    const hubText = await graphFrame.locator('body').innerText();
    const nodes = hubText.match(/NODES\s*([\d,]+)/);
    const edges = hubText.match(/EDGES\s*([\d,]+)/);
    if (!nodes || !edges || Number(nodes[1].replaceAll(',', '')) !== 77 || Number(edges[1].replaceAll(',', '')) !== 254) {
      throw new Error(`${name}: expected Miserables sentinel 77/254, saw nodes=${nodes?.[1] ?? 'missing'} edges=${edges?.[1] ?? 'missing'}`);
    }
    if (name === 'react-dashboard') {
      const table = page.getByTestId('selection-table');
      await table.waitFor({ state: 'visible', timeout: 10000 });
    }
    const screenshot = path.join(out, name, 'screenshot.png');
    await page.screenshot({ path: screenshot, fullPage: true });
    results[name] = {
      url: page.url(),
      graphFrameUrl: graphFrame.url(),
      hubCanvasCount: canvasCount,
      nodes: nodes[1],
      edges: edges[1],
      selectionTableVisible: name === 'react-dashboard',
      pageErrors: errors,
      failedRequests,
      screenshot: path.basename(screenshot),
    };
    await page.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(out, 'browser-results.json'), `${JSON.stringify(results, null, 2)}\n`);
