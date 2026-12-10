import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [out, vanillaPort, reactPort] = process.argv.slice(2);
const { chromium } = await import(pathToFileURL(path.join(process.env.PLAYWRIGHT_PACKAGE, 'index.mjs')));
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-webgl', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const results = {};
const allowlistedHubError = (error) => {
  const signature = String(error.stack || error.message || '');
  return /https:\/\/hub\.graphistry\.com\/graph\/static\/viz\/index-[^\s:]+\.js/.test(signature)
    && /reverseIndexIncomingEdges/.test(signature) && /renderSlowEffects/.test(signature)
    && /Cannot read properties of undefined \(reading 'length'\)/.test(error.message);
};
try {
  for (const [name, port] of [['vanilla-embed', vanillaPort], ['react-dashboard', reactPort]]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [], failedRequests = [];
    page.on('pageerror', (error) => errors.push({ message: error.message, stack: error.stack }));
    page.on('requestfailed', (request) => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
    const result = results[name] = { pageErrors: errors, allowlistedHubPageErrors: [], failedRequests };
    try {
      await page.goto(`http://127.0.0.1:${port}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction(() => [...document.querySelectorAll('iframe')].some((iframe) => {
        try { return /graph\.html/.test(new URL(iframe.src).pathname) && /Miserables/.test(iframe.src); } catch { return false; }
      }), { timeout: 120000 });
      let graphFrame;
      const frameDeadline = Date.now() + 120000;
      while (!graphFrame && Date.now() < frameDeadline) {
        graphFrame = page.frames().find((frame) => {
          try {
            const url = new URL(frame.url());
            return url.origin === 'https://hub.graphistry.com'
              && url.pathname === '/graph/graph.html'
              && url.searchParams.get('dataset') === 'Miserables';
          } catch { return false; }
        });
        if (!graphFrame) await page.waitForTimeout(100);
      }
      if (!graphFrame) throw new Error(`${name}: no committed Hub Miserables iframe URL found`);
      const splash = graphFrame.locator('a.splash');
      await splash.waitFor({ state: 'visible', timeout: 120000 });
      await splash.click({ timeout: 15000 });
      let canvasCount = 0, hubText = '', nodes = null, edges = null;
      const renderDeadline = Date.now() + 150000;
      while (Date.now() < renderDeadline) {
        const sessionFrame = page.frames().find((frame) => {
          try {
            const url = new URL(frame.url());
            return url.origin === 'https://hub.graphistry.com'
              && url.pathname === '/graph/graph.html'
              && url.searchParams.get('dataset') === 'Miserables'
              && url.searchParams.has('session');
          } catch { return false; }
        });
        if (sessionFrame) {
          try {
            const candidateText = await sessionFrame.locator('body').innerText({ timeout: 2500 });
            const candidateNodes = candidateText.match(/NODES\s*([\d,]+)/);
            const candidateEdges = candidateText.match(/EDGES\s*([\d,]+)/);
            const canvases = sessionFrame.locator('canvas');
            const candidateCanvasCount = await canvases.count();
            const visibleCanvas = candidateCanvasCount > 0 && await canvases.first().isVisible();
            graphFrame = sessionFrame;
            hubText = candidateText;
            nodes = candidateNodes;
            edges = candidateEdges;
            canvasCount = candidateCanvasCount;
            if (visibleCanvas && nodes && edges
              && Number(nodes[1].replaceAll(',', '')) === 77
              && Number(edges[1].replaceAll(',', '')) === 254) break;
          } catch { /* Hub may still be committing its session document. */ }
        }
        await page.waitForTimeout(500);
      }
      Object.assign(result, { observedCanvasCount: canvasCount, observedNodes: nodes?.[1] ?? null, observedEdges: edges?.[1] ?? null, hubText: hubText.slice(0, 2000) });
      if (!graphFrame || canvasCount < 1 || !nodes || !edges
        || Number(nodes[1].replaceAll(',', '')) !== 77 || Number(edges[1].replaceAll(',', '')) !== 254)
        throw new Error(`${name}: expected visible canvas and Miserables 77/254 sentinels (canvas=${canvasCount}, nodes=${nodes?.[1]}, edges=${edges?.[1]}, body=${JSON.stringify(hubText.slice(0, 1000))})`);
      if (name === 'react-dashboard') await page.getByTestId('selection-table').waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForTimeout(15000);
      result.allowlistedHubPageErrors = errors.filter(allowlistedHubError);
      const unexpected = errors.filter((error) => !allowlistedHubError(error));
      if (unexpected.length) throw new Error(`${name}: unexpected pageerror: ${unexpected.map((e) => e.message).join('; ')}`);
      const screenshot = path.join(out, name, 'screenshot.png');
      await page.screenshot({ path: screenshot, fullPage: true });
      Object.assign(result, { status: 'pass', url: page.url(), graphFrameUrl: graphFrame.url(), hubCanvasCount: canvasCount,
        nodes: nodes[1], edges: edges[1], selectionTableVisible: name === 'react-dashboard', screenshot: path.basename(screenshot) });
    } catch (error) {
      result.allowlistedHubPageErrors = errors.filter(allowlistedHubError);
      result.status = 'fail'; result.failure = { message: error.message, stack: error.stack }; throw error;
    } finally { await page.close(); }
  }
} catch (error) { results.failure = { message: error.message, stack: error.stack }; throw error; }
finally {
  fs.writeFileSync(path.join(out, 'browser-results.json'), `${JSON.stringify(results, null, 2)}\n`);
  await browser.close();
}
