import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium } from 'playwright';

const apiPath = process.env.A5_CLIENT_API_IIFE;
if (!apiPath) throw new Error('Set A5_CLIENT_API_IIFE to the packed client-api IIFE bundle.');
const api = await readFile(apiPath, 'utf8');
const cache = {
    workbooks: { open: { $type: 'ref', value: ['workbooksById', 'same-workbook'] } },
    workbooksById: { 'same-workbook': {
        id: 'same-workbook',
        views: { current: { $type: 'ref', value: ['workbooksById', 'same-workbook', 'viewsById', 'same-view'] } },
        viewsById: { 'same-view': { id: 'same-view' } },
    } },
};
const cacheJson = JSON.stringify(cache);
const server = createServer((req, res) => {
    if (req.url === '/client-api.js') {
        res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
        res.end(api);
    } else if (req.url === '/viz.html') {
        res.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' });
        res.end(`<!doctype html><script>const cache=${cacheJson};addEventListener('message',e=>{if(e.data?.type==='ready')e.source.postMessage({type:'init',agent:'graphistryjs',cache,subscriptionAPIVersion:1},location.origin)})</script>`);
    } else {
        res.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' });
        res.end(`<!doctype html><script src="/client-api.js"></script><iframe id="viz" src="/viz.html"></iframe><script>window.__graphs=[];window.__loads=0;const f=document.querySelector('#viz');f.addEventListener('load',()=>window.__loads++);GraphistryModule.graphistryJS(f,{expectedOrigin:location.origin}).subscribe(g=>window.__graphs.push(g))</script>`);
    }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.__graphs?.length >= 1, undefined, { timeout: 10000 });
    const before = await page.evaluate(() => ({ states: window.__graphs.length, loads: window.__loads, url: document.querySelector('#viz').src }));
    await page.locator('#viz').evaluate((frame) => { frame.src = frame.src; });
    await page.waitForFunction((count) => window.__loads > count, before.loads, { timeout: 10000 });
    let postReload = await page.evaluate(({ before }) => ({
        states: window.__graphs.length,
        loads: window.__loads,
        stateAdvanced: window.__graphs.length > before.states,
    }), { before });
    if (!postReload.stateAdvanced) {
        await page.waitForFunction((count) => window.__graphs.length > count, before.states, { timeout: 5000 }).catch(() => {});
        postReload = await page.evaluate(({ before }) => ({
            states: window.__graphs.length,
            loads: window.__loads,
            stateAdvanced: window.__graphs.length > before.states,
        }), { before });
    }
    const result = { before, after: postReload, status: postReload.stateAdvanced ? 'PASS' : 'FAIL' };
    console.log(JSON.stringify(result));
    assert.equal(result.status, 'PASS', 'same-view/same-cache iframe reload must emit new graph state');
} finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
}
