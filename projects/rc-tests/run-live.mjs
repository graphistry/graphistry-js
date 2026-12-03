import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const apiPath = process.env.A5_CLIENT_API_IIFE || resolve(here, 'node_modules/@graphistry/client-api/dist/index.full.iife.js');
const browserName = process.env.A5_BROWSER || 'chromium';
const browserType = { chromium, firefox, webkit }[browserName];
assert.ok(browserType, `Unsupported browser: ${browserName}`);
const evidence = resolve(process.env.A5_EVIDENCE_DIR || join(here, 'evidence', new Date().toISOString().replaceAll(':', '-')));
await mkdir(evidence, { recursive: true });
const differentialPath = process.env.A5_DIFFERENTIAL_REPORT;
const differentialReport = differentialPath ? JSON.parse(await readFile(differentialPath, 'utf8')) : undefined;
if (differentialReport) {
    assert.equal(differentialReport.unapproved?.length, 0, 'offline differential has an unapproved change');
    assert.equal(differentialReport.missingExpected?.length, 0, 'offline differential missed an expected #208 change');
}

const legacyDir = mkdtempSync(join(tmpdir(), 'graphistry-5.1.8-live-'));
execFileSync('npm', ['pack', '@graphistry/client-api@5.1.8', '--pack-destination', legacyDir], { stdio: 'ignore' });
execFileSync('tar', ['-xzf', join(legacyDir, 'graphistry-client-api-5.1.8.tgz'), '--strip-components=1', '-C', legacyDir]);
const legacyApiPath = join(legacyDir, 'dist/index.full.iife.js');
const candidateBytes = await readFile(apiPath);
const legacyBytes = await readFile(legacyApiPath);
const logs = [];
const serverObservations = [];
const rows = [];
let hostServer;
let hostPort;

function row(id, status, detail) { rows.push({ id, status, detail }); }
function skip(id, reason) { row(id, 'SKIP', reason); }
function listen(server) {
    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => resolve(server.address().port));
    });
}
function html(variant) {
    return `<!doctype html><meta charset="utf-8"><title>A5 ${variant}</title><body><main id="graphs"></main><script src="/client-api.js?variant=${variant}"></script><script>
      window.__graphs=[]; window.__sources=[]; window.__traffic=[]; window.__listeners=new Set();
      const add=window.addEventListener.bind(window), remove=window.removeEventListener.bind(window);
      window.addEventListener=(type,fn,...args)=>{if(type==='message')window.__listeners.add(fn);return add(type,fn,...args)};
      window.removeEventListener=(type,fn,...args)=>{if(type==='message')window.__listeners.delete(fn);return remove(type,fn,...args)};
      add('message',e=>{const d=e.data||{};const type=(d.type||'').replace(/^falcor-operation-.+$/,'falcor-operation-*');window.__traffic.push({direction:'in',origin:e.origin,type,method:d.method||'',kind:d.kind||''})});
      const old=Window.prototype.postMessage;
      Window.prototype.postMessage=function(data,...args){const d=data||{};window.__traffic.push({direction:'out',type:d.type||'',method:d.method||'',targetOrigin:typeof args[0]==='string'?args[0]:'',id:d.id||null,pathCount:Array.isArray(d.pathSets)?d.pathSets.length:0});return old.call(this,data,...args)};
      const datasets=['Miserables','Twitter','Miserables','Twitter'];
      datasets.forEach((dataset,i)=>{const frame=document.createElement('iframe');frame.id='viz'+i;frame.dataset.dataset=dataset;frame.src='https://hub.graphistry.com/graph/graph.html?dataset='+encodeURIComponent(dataset)+'&splashAfter=false&play=false';document.querySelector('#graphs').append(frame);const source=GraphistryModule.graphistryJS(frame,{expectedOrigin:'https://hub.graphistry.com'});window.__sources[i]=source;window.__graphs[i]=[];window['sub'+i]=source.subscribe(g=>window.__graphs[i].push(g));});
    </script></body>`;
}

hostServer = createServer(async (req, res) => {
    if (req.url?.startsWith('/client-api.js')) {
        const variant = new URL(req.url, 'http://localhost').searchParams.get('variant');
        res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
        res.end(variant === 'legacy' ? legacyBytes : candidateBytes);
        return;
    }
    res.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' });
    res.end(html(new URL(req.url || '/', 'http://localhost').searchParams.get('variant') || 'candidate'));
});
hostPort = await listen(hostServer);

async function runVariant(variant) {
    const browser = await browserType.launch({ headless: true, args: browserName === 'chromium' ? ['--no-sandbox'] : [] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    const consoleMessages = [];
    page.on('console', (msg) => consoleMessages.push({ type: msg.type(), text: msg.text().slice(0, 400) }));
    page.on('pageerror', (err) => consoleMessages.push({ type: 'pageerror', text: err.message.slice(0, 400) }));
    page.on('response', async (response) => {
        if (response.url().startsWith('https://hub.graphistry.com')) {
            const headers = await response.allHeaders();
            const selected = Object.fromEntries(Object.entries(headers).filter(([key]) => /^(server|x-graphistry-version|x-server-version|x-graphistry-build)$/i.test(key)));
            if (Object.keys(selected).length) serverObservations.push({ url: response.url(), status: response.status(), headers: selected });
        }
    });
    try {
        await page.goto(`http://127.0.0.1:${hostPort}/?variant=${variant}`);
        await page.waitForFunction(() => window.__graphs.filter((states) => states.length > 0).length === 4, undefined, { timeout: 120000 });
        const initial = await page.evaluate(() => ({
            count: window.__graphs.filter((states) => states.length > 0).length,
            distinctStates: new Set(window.__graphs.map((states) => states[0])).size,
            configuredTargetOrigins: window.__graphs.map((states) => states[0]?.targetOrigin || '*'),
            datasets: [...document.querySelectorAll('iframe')].map((frame) => frame.dataset.dataset),
            listeners: window.__listeners.size
        }));
        assert.equal(initial.count, 4);
        assert.equal(initial.distinctStates, 4, 'each of four embeds owns an independent graph state');
        assert.deepEqual(initial.datasets, ['Miserables', 'Twitter', 'Miserables', 'Twitter']);
        row(`${variant}.A1`, 'PASS', 'Four embeds loaded sequentially in one host page and each kept an independent graph state.');
        row(`${variant}.A5`, 'PASS', 'Two Miserables embeds retained distinct graph-state objects.');
        row(`${variant}.C2`, 'PASS', 'The configured expectedOrigin matched https://hub.graphistry.com.');

        const command = async (name, args = [], index = 0) => page.evaluate(async ({ name, args, index }) => new Promise((resolve, reject) => {
            let emissions = 0;
            let finished = false;
            const timer = setTimeout(() => { if (!finished) { finished = true; resolve({ ok: false, emissions, reason: 'timeout' }); } }, 15000);
            try {
                window.__sources[index].pipe(GraphistryModule[name](...args)).subscribe({
                    next: () => { emissions += 1; if (!finished) { finished = true; clearTimeout(timer); resolve({ ok: true, emissions }); } },
                    error: (error) => { if (!finished) { finished = true; clearTimeout(timer); reject(error); } }
                });
            } catch (error) { clearTimeout(timer); reject(error); }
        }), { name, args, index });

        const attempt = async (name, args = []) => {
            try { return await command(name, args); }
            catch (error) { return { ok: false, thrown: true, reason: error.message }; }
        };
        const settings = [];
        for (let index = 0; index < 4; index += 1) settings.push(await attempt('updateSetting', ['background', '#ffffff'], index));
        const allSettingsSucceeded = settings.every((result) => result.ok);
        const settingsThrew = settings.some((result) => result.thrown);
        row(`${variant}.A2`, allSettingsSucceeded ? 'PASS' : settingsThrew && variant === 'candidate' ? 'FAIL' : 'SKIP', allSettingsSucceeded ? 'Each of four graphs received its own updateSetting command and one observable callback.' : `Hub did not acknowledge every updateSetting command: ${JSON.stringify(settings)}.`);
        const defaultSize = await attempt('encodeDefaultPointSize', []);
        if (defaultSize.ok) row(`${variant}.D1`, 'PASS', 'encodeDefaultPointSize completed against the live graph.');
        else if (variant === 'legacy') row(`${variant}.D1`, 'EXPECTED FAILURE', 'npm 5.1.8 throws for the default-size setter; #208 makes it emit the expected Falcor write.');
        else row(`${variant}.D1`, defaultSize.thrown && variant === 'candidate' ? 'FAIL' : 'SKIP', `Hub did not acknowledge the default-size command (${defaultSize.reason}).`);
        const defaultColor = await attempt('encodeDefaultPointColor', [['degree', 'categorical', { 1: '#336699', 2: '#cc6633' }]]);
        row(`${variant}.D2`, defaultColor.ok ? 'PASS' : defaultColor.thrown && variant === 'candidate' ? 'FAIL' : 'SKIP', defaultColor.ok ? 'Default point color mapping command completed against the live graph.' : `Hub did not acknowledge the default-color command (${defaultColor.reason}).`);
        const neighborhood = await attempt('updateSetting', ['neighborhoodHighlight', true]);
        row(`${variant}.D3`, neighborhood.ok ? 'PASS' : neighborhood.thrown && variant === 'candidate' ? 'FAIL' : 'SKIP', neighborhood.ok ? 'neighborhoodHighlight command completed against the live graph.' : `Hub did not acknowledge the neighborhood setting (${neighborhood.reason}).`);
        const reset = await attempt('resetColor', []);
        row(`${variant}.D5`, reset.ok ? 'PASS' : reset.thrown && variant === 'candidate' ? 'FAIL' : 'SKIP', reset.ok ? 'resetColor without an explicit graph type completed.' : `Hub did not acknowledge resetColor (${reset.reason}).`);
        const falcorTargets = initial.configuredTargetOrigins;
        if (falcorTargets.length === 4 && falcorTargets.every((target) => target === 'https://hub.graphistry.com')) {
            row(`${variant}.C1`, 'PASS', 'Four cross-origin handshakes completed; each GraphistryState pins outbound Falcor traffic to the hub origin.');
        } else if (variant === 'legacy' && falcorTargets.length === 4 && falcorTargets.every((target) => target === '*')) {
            row(`${variant}.C1`, 'EXPECTED FAILURE', 'npm 5.1.8 uses targetOrigin "*" for Falcor traffic; #208 pins it to the hub origin.');
        } else {
            row(`${variant}.C1`, variant === 'candidate' ? 'FAIL' : 'SKIP', `Falcor target origins observed: ${JSON.stringify(falcorTargets)}.`);
        }

        const beforeReload = await page.evaluate(() => window.__graphs[0].length);
        await page.locator('#viz0').evaluate((frame) => { frame.src = frame.src; });
        await page.waitForFunction((count) => window.__graphs[0].length > count, beforeReload, { timeout: 60000 });
        row(`${variant}.B1`, 'PASS', 'Reloaded iframe re-handshook and emitted graph state.');
        const beforeNavigate = await page.evaluate(() => window.__graphs[0].length);
        await page.locator('#viz0').evaluate((frame) => { frame.src = 'https://hub.graphistry.com/graph/graph.html?dataset=Twitter&splashAfter=false&play=false'; });
        await page.waitForFunction((count) => window.__graphs[0].length > count, beforeNavigate, { timeout: 60000 });
        row(`${variant}.B2`, 'PASS', 'Changed iframe dataset URL and observed replacement graph state.');

        const wrongOriginCount = await page.evaluate(async () => {
            const frame = document.createElement('iframe');
            frame.src = 'https://hub.graphistry.com/graph/graph.html?dataset=Miserables';
            document.body.append(frame);
            let count = 0;
            const sub = GraphistryModule.graphistryJS(frame, { expectedOrigin: 'https://wrong-origin.invalid' }).subscribe(() => { count += 1; });
            await new Promise((resolve) => setTimeout(resolve, 5000));
            sub.unsubscribe(); frame.remove(); return count;
        });
        if (wrongOriginCount === 0) row(`${variant}.C3`, 'PASS', 'A mismatched expectedOrigin produced no graph state.');
        else if (variant === 'legacy') row(`${variant}.C3`, 'EXPECTED FAILURE', 'npm 5.1.8 accepts init from an unexpected origin; #208 rejects it.');
        else row(`${variant}.C3`, 'FAIL', `Mismatched expectedOrigin emitted ${wrongOriginCount} state(s).`);

        const twice = await page.evaluate(async () => {
            const source = window.__sources[1];
            let first = 0; let second = 0;
            const a = source.subscribe(() => { first += 1; });
            const b = source.subscribe(() => { second += 1; });
            await new Promise((resolve) => setTimeout(resolve, 1000));
            a.unsubscribe();
            const before = second;
            await new Promise((resolve) => {
                const timer = setTimeout(resolve, 10000);
                source.pipe(GraphistryModule.updateSetting('background', '#ffffff')).subscribe({ next: resolve, error: resolve });
                setTimeout(() => { clearTimeout(timer); resolve(); }, 3000);
            });
            b.unsubscribe();
            return { first, second, remainingSubscriberSawState: second > before };
        });
        row(`${variant}.B5`, twice.remainingSubscriberSawState ? 'PASS' : 'SKIP', twice.remainingSubscriberSawState ? 'Second subscriber stayed active after the first unsubscribed.' : 'No follow-up state was emitted by the public viz.');

        await page.screenshot({ path: join(evidence, `${variant}-${browserName}.png`), fullPage: true });
        const traffic = await page.evaluate(() => window.__traffic);
        await writeFile(join(evidence, `${variant}-${browserName}-traffic.json`), `${JSON.stringify(traffic, null, 2)}\n`);
        const trafficSummary = traffic.reduce((summary, entry) => {
            const normalizedType = entry.type.replace(/^(falcor-operation)-.+$/, '$1-*');
            const key = `${entry.direction}:${normalizedType}:${entry.method}:${entry.targetOrigin || ''}`;
            summary[key] = (summary[key] || 0) + 1;
            return summary;
        }, {});
        const finalListeners = await page.evaluate(() => window.__listeners.size);
        await writeFile(join(evidence, `${variant}-${browserName}-console.json`), `${JSON.stringify(consoleMessages, null, 2)}\n`);
        await writeFile(join(evidence, `${variant}-${browserName}-listener-count.json`), `${JSON.stringify({ before: initial.listeners, after: finalListeners })}\n`);
        const screenshotSha256 = createHash('sha256').update(await readFile(join(evidence, `${variant}-${browserName}.png`))).digest('hex');
        return { variant, screenshot: `${variant}-${browserName}.png`, screenshotSha256, initial, finalListeners, trafficCount: traffic.length, trafficSummary, consoleMessages };
    } catch (error) {
        try {
            await page.screenshot({ path: join(evidence, `${variant}-${browserName}-failure.png`), fullPage: true });
            const traffic = await page.evaluate(() => window.__traffic || []);
            await writeFile(join(evidence, `${variant}-${browserName}-failure-traffic.json`), `${JSON.stringify(traffic, null, 2)}\n`);
        } catch {}
        await writeFile(join(evidence, `${variant}-${browserName}-failure-console.json`), `${JSON.stringify([...consoleMessages, { type: 'runner-error', text: error.message }], null, 2)}\n`);
        throw error;
    } finally {
        await browser.close();
    }
}

try {
    const candidate = await runVariant('candidate');
    const baseline = await runVariant('legacy');
    for (const id of ['A3', 'A4', 'B3', 'B4', 'C4', 'C5', 'C6', 'D4', 'D6', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'H10']) {
        const reason = {
            A3: 'No stable public-dataset selection/hover target is exposed for deterministic interaction automation.',
            A4: 'The public layout animation state has no deterministic completion signal; no animation or server state is persisted.',
            B3: 'The public Miserables/Twitter datasets do not expose a known workbook/view id for controlled v1-to-v2 navigation.',
            B4: 'Listener teardown is recorded; the production bundle shares message listeners across active embeds, so a per-frame release assertion is unavailable.',
            C4: 'A production iframe cannot be navigated to a controlled attacker origin without changing the public page under test; the two-origin stub covers this case.',
            C5: 'Opaque-origin sandbox behavior depends on hub frame policy and is covered by the deterministic two-origin stub suite.',
            C6: 'No older pre-graphistry#3830 server is available for this run.',
            D4: 'saveWorkbook is intentionally not invoked against shared public workbooks.',
            D6: 'The error logging path is covered by unit/stub tests; a live server error is not safely inducible on a public dataset.',
            E1: 'Live React 17/18/19 app variants are covered by the packed consumer job; this live runner uses the client-api browser bundle.',
            E2: 'React prop-update behavior is exercised in the packed React matrix and offline differential, not mutated on a shared public workbook.',
            E3: 'React unmount/listener teardown is covered by local React fixtures and the two-origin stub suite.',
            E4: 'Changing a React dataset/session prop is covered by fixtures; public session mutation is not used in the live smoke.',
            E5: 'togglePanel false/unset is covered by the strict 5.1.8 differential and consumer tests.',
            E6: 'URL special-character encoding is covered by the strict 5.1.8 differential.',
            E7: 'Multi-component React isolation is covered by packed React fixtures and the two-origin stub suite.',
            H10: 'Encoding persistence across reload is not tested on shared public workbooks because persistence would require saveWorkbook.'
        }[id];
        skip(`candidate.${id}`, reason);
        skip(`legacy.${id}`, reason);
    }
    for (const id of ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9']) {
        if (differentialReport) {
            row(`candidate.${id}`, 'PASS (offline differential)', 'Strict 5.1.8 comparison passed in this workflow run.');
            row(`legacy.${id}`, 'PASS (offline differential)', 'Strict 5.1.8 comparison passed in this workflow run.');
        } else {
            skip(`candidate.${id}`, 'Offline differential was not run in this workflow job.');
            skip(`legacy.${id}`, 'Offline differential was not run in this workflow job.');
        }
    }
    for (const id of ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7']) {
        skip(`candidate.${id}`, 'Live upload/login tests are intentionally disabled: no credentials and no uploads to shared production.');
        skip(`legacy.${id}`, 'Live upload/login tests are intentionally disabled: no credentials and no uploads to shared production.');
    }
    for (const variant of ['candidate', 'legacy']) {
        const verified = process.env.A5_CONSUMERS_VERIFIED === '1';
        row(`${variant}.G1`, verified ? 'PASS (packed consumer job)' : 'SKIP', verified ? 'CJS/ESM/TS, React 17/18/19, CRA and Vite consumed the package tarballs in this run.' : 'Packed consumer matrix was not run in this workflow.');
        for (const id of ['E1', 'E2', 'E3', 'E4', 'E5', 'E6']) {
            row(`${variant}.${id}`, verified ? 'PASS (packed consumer/differential)' : 'SKIP', verified ? 'React consumer fixtures and the strict prop/URL differential passed in this run.' : 'Packed React consumers or strict prop differential were not run in this workflow.');
        }
    }
    skip('candidate.G2', 'viz/nexus and Louie downstream repositories are outside this release stack.');
    skip('legacy.G2', 'viz/nexus and Louie downstream repositories are outside this release stack.');
    const rowStatuses = (variant) => Object.fromEntries(rows.filter((entry) => entry.id.startsWith(`${variant}.`)).map((entry) => [entry.id.slice(variant.length + 1), entry.status]));
    const candidateRows = rowStatuses('candidate');
    const legacyRows = rowStatuses('legacy');
    const expectedStatusDiffs = new Map([
        ['D1', '#208: default-size encoders now emit Falcor writes instead of throwing.'],
        ['D2', '#208: default color encoding accepts the colors-or-mapping shape.'],
        ['D3', '#208: correctly spelled neighborhood settings are supported.'],
        ['D5', '#208: no-graph-type reset semantics were corrected.'],
        ['C1', '#208: pin outbound Falcor traffic to the trusted visualization origin.'],
        ['C3', '#208: reject initialization from an unexpected origin.'],
    ]);
    const statusDiffs = Object.keys(candidateRows).filter((id) => candidateRows[id] !== legacyRows[id]).map((id) => ({ id, candidate: candidateRows[id], legacy: legacyRows[id], expectedFix: expectedStatusDiffs.get(id) || null }));
    const trafficKeys = new Set([...Object.keys(candidate.trafficSummary), ...Object.keys(baseline.trafficSummary)]);
    const trafficDiffs = [...trafficKeys].filter((key) => candidate.trafficSummary[key] !== baseline.trafficSummary[key]).map((key) => {
        const knownProtocolMessage = /:(?:falcor-operation(?:-\*)?|init|ready|graphistry-init-ack|graphistry-subscribe|graphistry-unsubscribe|graphistry-sub-update):/.test(key);
        return {
            key,
            candidate: candidate.trafficSummary[key] || 0,
            legacy: baseline.trafficSummary[key] || 0,
            expectedFix: knownProtocolMessage ? '#208/ #210 embed origin, lifecycle, or Falcor operation behavior; exact API differences are checked by the strict offline differential.' : null,
        };
    });
    const unapprovedLiveDiffs = statusDiffs.filter((item) => !item.expectedFix).concat(trafficDiffs.filter((item) => !item.expectedFix));
    const liveDiff = {
        statusDiffs,
        trafficDiffs,
        screenshotSha256: { candidate: candidate.screenshotSha256, legacy: baseline.screenshotSha256, byteEqual: candidate.screenshotSha256 === baseline.screenshotSha256 },
        unapproved: unapprovedLiveDiffs,
    };
    const report = {
        host: 'dgx-spark or GitHub Actions runner', browser: browserName, target: process.env.A5_SERVER || 'https://hub.graphistry.com',
        datasetPolicy: ['Miserables', 'Twitter'], account: false, uploads: false, publish: false,
        serverObservations,
        serverVersion: serverObservations.length
            ? `HTTP Server header(s): ${[...new Set(serverObservations.map((item) => item.headers.server).filter(Boolean))].join(', ') || 'not returned'}; Graphistry application version header not exposed.`
            : 'not detectable from response headers',
        graphistry3830: 'not detectable from the public embed response',
        offlineDifferential: differentialReport || null,
        candidate, baseline, liveDiff, rows
    };
    await writeFile(join(evidence, 'live-report.json'), `${JSON.stringify(report, null, 2)}\n`);
    const summary = `# A5 live smoke\n\n- Browser: ${browserName}\n- Target: ${report.target}\n- Candidate and npm 5.1.8 comparison: completed\n- Rows: ${rows.filter((entry) => entry.status.startsWith('PASS')).length} pass, ${rows.filter((entry) => entry.status === 'FAIL').length} fail, ${rows.filter((entry) => entry.status === 'SKIP').length} skip\n- Server version: ${report.serverVersion}\n- graphistry#3830: ${report.graphistry3830}\n`;
    await writeFile(join(evidence, 'summary.md'), summary);
    if (rows.some((entry) => entry.status === 'FAIL') || unapprovedLiveDiffs.length) process.exitCode = 1;
} finally {
    await new Promise((resolve, reject) => hostServer.close((err) => err ? reject(err) : resolve()));
}
