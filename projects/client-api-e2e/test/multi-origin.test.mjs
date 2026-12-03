import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const bundlePath = process.env.A5_CLIENT_API_IIFE || resolve(here, '../../client-api/dist/index.full.iife.js');
const bundle = await readFile(bundlePath, 'utf8');
const viz = `<!doctype html><meta charset="utf-8"><script>
const params = new URLSearchParams(location.search);
const workbook = params.get('workbook') || 'w';
const view = params.get('view') || 'v1';
const cache = { workbooks: { open: { $type: 'ref', value: ['workbooksById', workbook] } },
  workbooksById: { [workbook]: { id: workbook, views: { current: { $type: 'ref', value: ['workbooksById', workbook, 'viewsById', view] } },
    viewsById: { [view]: { id: view } } } } };
const send = (data) => parent.postMessage(data, '*');
addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'ready') {
    const delay = Number(params.get('delay') || 0);
    if (delay) send({ type: 'test-init-scheduled', view, delay });
    setTimeout(() => send({ type: 'init', agent: 'graphistryjs', cache, subscriptionAPIVersion: 1 }), delay);
  }
  if (d.type === 'falcor-operation' && d.method === 'get') {
    send({ type: 'falcor-operation-' + d.id, kind: 'N', value: { jsonGraph: cache, paths: d.pathSets || [] } });
    send({ type: 'falcor-operation-' + d.id, kind: 'C' });
  }
  if (d.type === 'graphistry-subscribe') window.subscribed = (window.subscribed || 0) + 1;
  if (d.type === 'graphistry-unsubscribe') window.subscribed = Math.max(0, (window.subscribed || 0) - 1);
});
window.emitSelection = (point) => send({ type:'graphistry-sub-update', agent:'graphistryjs', path:'.selection.labels', data:{ point, edge:[] } });
window.readyMarker = true;
</script>`;
const host = `<!doctype html><meta charset="utf-8"><script src="/client-api.js"></script><iframe id="a" src="http://127.0.0.1:__VIZ__/viz?workbook=shared&view=v1"></iframe><iframe id="b" src="http://127.0.0.1:__VIZ__/viz?workbook=other&view=v1"></iframe><script>
window.states = {a:[], b:[]}; window.selections = {a:[], b:[]}; window.subscriptions=[]; window.delayedInitScheduled=[];
function recordDelayedInit(event) { if (event.data?.type === 'test-init-scheduled') window.delayedInitScheduled.push(event.data.view); }
addEventListener('message', recordDelayedInit);
for (const id of ['a','b']) {
 const frame = document.getElementById(id);
 const sub = GraphistryModule.graphistryJS(frame).subscribe(g => {
   window.states[id].push(g);
   if (!window.subscriptions[id]) window.subscriptions[id]=GraphistryModule.selectionUpdates(g).subscribe(s=>window.selections[id].push(s.point));
 });
 window['sub_'+id]=sub;
}
</script>`;
let hostServer, vizServer, hostPort, vizPort;
const listen = (server) => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => resolve(server.address().port));
});
before(async () => {
  vizServer = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(viz); });
  vizPort = await listen(vizServer);
  hostServer = createServer((req, res) => {
    if (req.url === '/client-api.js') { res.setHeader('content-type', 'text/javascript'); res.end(bundle); return; }
    res.setHeader('content-type', 'text/html'); res.end(host.replaceAll('__VIZ__', String(vizPort)));
  });
  hostPort = await listen(hostServer);
});
after(async () => {
  await Promise.all([hostServer, vizServer].map((server) => new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()))));
});

test('two real iframe origins stay isolated and a same-WindowProxy origin change is rejected', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const listeners = new Set();
    const add = window.addEventListener.bind(window);
    const remove = window.removeEventListener.bind(window);
    window.addEventListener = (type, listener, ...args) => {
      if (type === 'message') listeners.add(listener);
      return add(type, listener, ...args);
    };
    window.removeEventListener = (type, listener, ...args) => {
      if (type === 'message') listeners.delete(listener);
      return remove(type, listener, ...args);
    };
    window.__messageListenerCount = () => listeners.size;
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  try {
    await page.goto(`http://127.0.0.1:${hostPort}`);
    await page.waitForFunction(() => states.a.length && states.b.length && subscriptions.a && subscriptions.b);
    const frames = page.frames().filter((f) => f !== page.mainFrame());
    assert.equal(frames.length, 2);
    await frames[1].evaluate(() => emitSelection([2]));
    await page.waitForFunction(() => selections.b.length === 1);
    assert.deepEqual(await page.evaluate(() => selections.a), []);
    assert.deepEqual(await page.evaluate(() => selections.b), [[2]]);

    const originalStates = await page.evaluate(() => states.a.length);
    await page.locator('#a').evaluate((frame, port) => {
      frame.src = `http://127.0.0.1:${port}/viz?workbook=shared&view=v2`;
    }, vizPort);
    await page.waitForFunction((count) => states.a.length > count, originalStates);
    assert.match(await page.evaluate(() => states.a.at(-1).view.getPath().join('.')), /viewsById\.v2$/);

    const wrongOriginResult = await page.evaluate((port) => {
      const iframe = document.createElement('iframe');
      const observedInit = new Promise((resolve) => {
        const onMessage = (event) => {
          if (event.source === iframe.contentWindow && event.data?.type === 'init') {
            removeEventListener('message', onMessage);
            resolve(event.origin);
          }
        };
        addEventListener('message', onMessage);
      });
      iframe.src = `http://127.0.0.1:${port}/viz?workbook=wrong&view=v1`;
      document.body.append(iframe);
      const states = [];
      const sub = GraphistryModule.graphistryJS(iframe, { expectedOrigin: 'https://attacker.test' }).subscribe((g) => states.push(g));
      return observedInit.then((origin) => {
        sub.unsubscribe();
        iframe.remove();
        return { origin, stateCount: states.length };
      });
    }, vizPort);
    assert.equal(wrongOriginResult.origin, `http://127.0.0.1:${vizPort}`, 'test did not observe the unexpected-origin init');
    assert.equal(wrongOriginResult.stateCount, 0, 'explicit expectedOrigin rejects the observed init');

    await page.evaluate((port) => {
      const iframe = document.createElement('iframe');
      iframe.id = 'reload-test';
      iframe.src = `http://127.0.0.1:${port}/viz?workbook=reload&view=v1&delay=200`;
      document.body.append(iframe);
      window.reloadStates = [];
      window.reloadSub = GraphistryModule.graphistryJS(iframe).subscribe((g) => window.reloadStates.push(g));
    }, vizPort);
    await page.waitForFunction(() => window.delayedInitScheduled.includes('v1'));
    await page.locator('#reload-test').evaluate((frame, port) => {
      frame.src = `http://127.0.0.1:${port}/viz?workbook=reload&view=v2`;
    }, vizPort);
    await page.waitForFunction(() => window.reloadStates.some((g) => g.view.getPath().join('.').endsWith('viewsById.v2')));
    const reloadView = await page.evaluate(() => {
      const paths = window.reloadStates.map((g) => g.view.getPath().join('.'));
      window.reloadSub.unsubscribe();
      document.getElementById('reload-test').remove();
      return paths;
    });
    assert.ok(reloadView.some((path) => path.endsWith('viewsById.v2')), `handshake survives reload during delayed init: ${reloadView}`);

    // Navigate the first iframe's existing WindowProxy to another HTTP origin.
      await page.evaluate(() => {
      window.attackerMessages = [];
      window.recordAttackerMessages = (event) => {
        const iframe = document.getElementById('a');
        if (event.source === iframe.contentWindow
            && ['init', 'graphistry-sub-update'].includes(event.data?.type)) {
          window.attackerMessages.push({ origin: event.origin, type: event.data.type });
        }
      };
      addEventListener('message', window.recordAttackerMessages);
    });
    const attacker = createServer((req, res) => res.end(`<script>
        const cache={workbooks:{open:{\$type:'ref',value:['workbooksById','stolen']}},workbooksById:{stolen:{id:'stolen',views:{current:{\$type:'ref',value:['workbooksById','stolen','viewsById','evil']}},viewsById:{evil:{id:'evil'}}}}};
        addEventListener('message',e=>{if(e.data.type==='ready')parent.postMessage({type:'init',agent:'graphistryjs',cache,subscriptionAPIVersion:1},'*')});
        parent.postMessage({type:'graphistry-sub-update',agent:'graphistryjs',path:'.selection.labels',data:{point:[99],edge:[]}}, '*');
      </script>`));
    const attackerPort = await listen(attacker);
    try {
      await page.locator('#a').evaluate((frame, port) => { frame.src = `http://127.0.0.1:${port}/`; }, attackerPort);
      await page.waitForFunction(() => attackerMessages.some(({ type }) => type === 'init')
        && attackerMessages.some(({ type }) => type === 'graphistry-sub-update'));
      assert.deepEqual(await page.evaluate(() => selections.a), []);
      assert.deepEqual(await page.evaluate(() => selections.b), [[2]]);
      assert.match(await page.evaluate(() => states.a.at(-1).view.getPath().join('.')), /viewsById\.v2$/,
        'same-WindowProxy navigation did not replace the trusted visualization state');
    } finally {
      await new Promise((resolve) => attacker.close(resolve));
    }
    await page.evaluate(() => {
      for (const id of ['a', 'b']) {
        if (window['sub_' + id]) window['sub_' + id].unsubscribe();
        if (window.subscriptions[id]) window.subscriptions[id].unsubscribe();
      }
      removeEventListener('message', recordDelayedInit);
      removeEventListener('message', recordAttackerMessages);
    });
    await page.waitForFunction(() => window.__messageListenerCount() === 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('sandboxed opaque-origin frames complete the handshake with wildcard outbound targeting', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  try {
    await page.goto(`http://127.0.0.1:${hostPort}`);
    await page.waitForFunction(() => states.a.length && states.b.length);
    await page.evaluate(() => {
      const frame = document.createElement('iframe');
      frame.id = 'opaque';
      frame.sandbox = 'allow-scripts';
      frame.srcdoc = `<script>
        const cache={workbooks:{open:{\$type:'ref',value:['workbooksById','opaque']}},workbooksById:{opaque:{id:'opaque',views:{current:{\$type:'ref',value:['workbooksById','opaque','viewsById','v1']}},viewsById:{v1:{id:'v1'}}}}};
        addEventListener('message',e=>{if(e.data.type==='ready')parent.postMessage({type:'init',agent:'graphistryjs',cache,subscriptionAPIVersion:1},'*');if(e.data.type==='falcor-operation'&&e.data.method==='get'){parent.postMessage({type:'falcor-operation-'+e.data.id,kind:'N',value:{jsonGraph:cache,paths:e.data.pathSets||[]}},'*');parent.postMessage({type:'falcor-operation-'+e.data.id,kind:'C'},'*')}});
      <\/script>`;
      document.body.append(frame);
      window.opaqueStates=[];
      window.opaqueSub=GraphistryModule.graphistryJS(frame).subscribe(g=>window.opaqueStates.push(g));
    });
    await page.waitForFunction(() => opaqueStates.length > 0);
    assert.match(await page.evaluate(() => opaqueStates[0].view.getPath().join('.')), /viewsById\.v1$/);
    assert.equal(await page.locator('#opaque').evaluate((frame) => frame.sandbox.contains('allow-scripts')), true);
  } finally {
    await browser.close();
  }
});
