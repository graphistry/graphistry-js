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
import { classifyLiveStatusPair, groupCandidateOnlyPasses, missingCandidateRowFailures, validateDifferentialReport } from './differential-report.mjs';
import { hasCompletedReloadState } from './reload-evidence.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const apiPath = process.env.A5_CLIENT_API_IIFE || resolve(here, 'node_modules/@graphistry/client-api/dist/index.full.iife.js');
const browserName = process.env.A5_BROWSER || 'chromium';
const evidence = resolve(process.env.A5_EVIDENCE_DIR || join(here, 'evidence', new Date().toISOString().replaceAll(':', '-')));
await mkdir(evidence, { recursive: true });
let baselineVersion = 'unresolved';
let candidateVersion = 'unresolved';
let differentialReport;
let browserType;
const logs = [];
const serverObservations = [];
const rows = [];
let hostServer;
let hostPort;
let currentStage = 'bootstrap';

try {
    currentStage = 'resolve versions and browser';
    // Default to the newest pinned baseline (first baselineRuns key), never to npm latest.
    baselineVersion = process.env.BASELINE_VERSION || Object.keys(JSON.parse(await readFile(resolve(here, '../compat-tests/intended-diffs.json'), 'utf8')).baselineRuns)[0];
    candidateVersion = process.env.CANDIDATE_VERSION || JSON.parse(await readFile(resolve(here, 'node_modules/@graphistry/client-api/package.json'), 'utf8')).version;
    console.log(`Live baseline=${baselineVersion} candidate=${candidateVersion}`);
    browserType = { chromium, firefox, webkit }[browserName];
    assert.ok(browserType, `Unsupported browser: ${browserName}`);

    currentStage = 'validate packed differential report';
    const differentialPath = process.env.A5_DIFFERENTIAL_REPORT;
    if (process.env.A5_REQUIRE_DIFFERENTIAL_REPORT === '1') {
        assert.ok(differentialPath, 'release live jobs require the packed differential report');
    }
    differentialReport = differentialPath ? JSON.parse(await readFile(differentialPath, 'utf8')) : undefined;
    if (process.env.A5_REQUIRE_DIFFERENTIAL_REPORT === '1' || differentialPath) {
        differentialReport = validateDifferentialReport(differentialReport, { baselineVersion, candidateVersion });
    }

    currentStage = 'pack and extract published baseline';
    const legacyDir = mkdtempSync(join(tmpdir(), 'graphistry-live-baseline-'));
    execFileSync('npm', ['pack', `@graphistry/client-api@${baselineVersion}`, '--pack-destination', legacyDir], { stdio: 'ignore' });
    execFileSync('tar', ['-xzf', join(legacyDir, `graphistry-client-api-${baselineVersion}.tgz`), '--strip-components=1', '-C', legacyDir]);
    const legacyApiPath = join(legacyDir, 'dist/index.full.iife.js');
    currentStage = 'read candidate and baseline bundles';
    const candidateBytes = await readFile(apiPath);
    const legacyBytes = await readFile(legacyApiPath);

function row(id, status, detail) { rows.push({ id, status, detail }); }
function skip(id, reason) {
    if (rows.some((entry) => entry.id === id)) return;
    row(id, 'SKIP', reason);
}
function normalizeColor(value) {
    if (typeof value !== 'string') return value;
    const hex = value.match(/^#([\da-f]{6})$/i);
    if (hex) return `#${hex[1].toLowerCase()}`;
    const rgb = value.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
    if (!rgb) return value;
    const channels = rgb.slice(1).map(Number);
    if (channels.some((channel) => channel > 255)) return value;
    return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}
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

currentStage = 'start live comparison server';
hostServer = createServer(async (req, res) => {
    if (req.url?.startsWith('/client-api.js')) {
        const variant = new URL(req.url, 'http://localhost').searchParams.get('variant');
        res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
        res.end(variant === 'legacy' ? legacyBytes : candidateBytes);
        return;
    }
    if (req.url?.startsWith('/away.html')) {
        res.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' });
        res.end('<!doctype html><title>controlled away origin</title><p>local cross-origin navigation target</p>');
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
    let initial;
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
        initial = await page.evaluate(() => ({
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
            let subscription;
            const finish = (callback, value) => {
                if (finished) return;
                finished = true;
                clearTimeout(timer);
                subscription?.unsubscribe();
                callback(value);
            };
            const timer = setTimeout(() => finish(resolve, { ok: false, emissions, reason: 'timeout', index }), 15000);
            try {
                subscription = window.__sources[index].pipe(GraphistryModule[name](...args)).subscribe({
                    next: () => { emissions += 1; finish(resolve, { ok: true, emissions, index }); },
                    error: (error) => finish(reject, error)
                });
                if (finished) subscription.unsubscribe();
            } catch (error) { clearTimeout(timer); subscription?.unsubscribe(); reject(error); }
        }), { name, args, index });

        const attempt = async (name, args = [], index = 0) => {
            try { return await command(name, args, index); }
            catch (error) { return { ok: false, thrown: true, reason: error.message }; }
        };
        const seedSettingValues = ['#111111', '#222222', '#333333', '#444444'];
        const settingValues = ['#a50000', '#00a500', '#0000a5', '#a5a500'];
        const readSettingsOnce = () => page.evaluate(() => Promise.all(window.__graphs.map((states, index) => new Promise((resolve) => {
            let settled = false;
            let subscription;
            let timer;
            const finish = (result) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                subscription?.unsubscribe();
                resolve(result);
            };
            timer = setTimeout(() => finish({ error: `timeout reading embed ${index}` }), 15000);
            try {
                subscription = states.at(-1).view.get(['scene', 'renderer', 'background', 'color']).subscribe({
                    next: (value) => finish({ value: value.json?.scene?.renderer?.background?.color }),
                    error: (error) => finish({ error: String(error?.message || error) })
                });
                if (settled) subscription.unsubscribe();
            } catch (error) {
                finish({ error: String(error?.message || error) });
            }
        }))));
        const readSettings = async () => {
            let readbacks = [];
            for (let attemptIndex = 0; attemptIndex < 2; attemptIndex++) {
                readbacks = await readSettingsOnce();
                if (readbacks.length === 4 && readbacks.every((readback) => !readback.error)) break;
            }
            return readbacks;
        };
        const seedSettings = await Promise.all(seedSettingValues.map((value, index) => attempt('updateSetting', ['background', value], index)));
        const beforeSettings = await readSettings();
        const seededSettingsSucceeded = seedSettings.every((result, index) => result.ok && result.index === index)
            && beforeSettings.length === 4
            && beforeSettings.every((readback, index) => !readback.error && normalizeColor(readback.value) === normalizeColor(seedSettingValues[index]));
        const settings = [];
        const settingReadbacks = [];
        const expectedPerStep = [];
        let expectedSettings = beforeSettings.map((readback) => readback.error ? undefined : normalizeColor(readback.value));
        for (let index = 0; index < 4; index += 1) {
            settings.push(await attempt('updateSetting', ['background', settingValues[index]], index));
            expectedSettings = [...expectedSettings];
            expectedSettings[index] = settingValues[index];
            expectedPerStep.push([...expectedSettings]);
            settingReadbacks.push(await readSettings());
        }
        const onlyTargetChanged = settingReadbacks.every((readbacks, stepIndex) => readbacks.length === 4 && readbacks.every((readback, index) => !readback.error && normalizeColor(readback.value) === expectedPerStep[stepIndex][index]));
        const allSettingsSucceeded = seededSettingsSucceeded
            && settings.every((result, index) => result.ok && result.index === index)
            && settingReadbacks.every((readbacks, changedIndex) => normalizeColor(readbacks[changedIndex]?.value) === normalizeColor(settingValues[changedIndex]))
            && onlyTargetChanged;
        row(`${variant}.A2`, allSettingsSucceeded ? 'PASS' : variant === 'candidate' ? 'FAIL' : 'SKIP', allSettingsSucceeded ? `Seeded four distinct known background values, then sent four distinct indexed updates and read all four settings after every command; each step matched its exact expected vector. Seed commands=${JSON.stringify(seedSettings)}; seed readbacks=${JSON.stringify(beforeSettings)}; update readbacks=${JSON.stringify(settingReadbacks)}.` : `Per-embed update/readback isolation failed; seed commands=${JSON.stringify(seedSettings)}, seed readbacks=${JSON.stringify(beforeSettings)}, update commands=${JSON.stringify(settings)}, readbacks=${JSON.stringify(settingReadbacks)}.`);
        await writeFile(join(evidence, `${variant}-${browserName}-a2-checkpoint.json`), `${JSON.stringify(rows.filter((entry) => entry.id === `${variant}.A2`), null, 2)}\n`);
        const defaultSize = await attempt('encodeDefaultPointSize', []);
        if (defaultSize.ok) row(`${variant}.D1`, 'PASS', 'encodeDefaultPointSize completed against the live graph.');
        else if (variant === 'legacy' && defaultSize.thrown) row(`${variant}.D1`, 'EXPECTED FAILURE', 'the baseline throws synchronously for the default-size setter; #208 makes it emit the expected Falcor write.');
        else if (variant === 'legacy') row(`${variant}.D1`, 'SKIP', `The published baseline did not produce the known synchronous throw (${defaultSize.reason}); this is inconclusive, not an expected failure.`);
        else row(`${variant}.D1`, defaultSize.thrown && variant === 'candidate' ? 'FAIL' : 'SKIP', `Hub did not acknowledge the default-size command (${defaultSize.reason}).`);
        const defaultColor = await attempt('encodeDefaultPointColor', [['degree', 'categorical', { 1: '#336699', 2: '#cc6633' }]]);
        row(`${variant}.D2`, defaultColor.ok ? 'PASS' : variant === 'legacy' && defaultColor.thrown ? 'EXPECTED FAILURE' : defaultColor.thrown && variant === 'candidate' ? 'FAIL' : 'SKIP', defaultColor.ok ? 'Default point color mapping command completed against the live graph.' : `Hub did not acknowledge the default-color command (${defaultColor.reason}).`);
        const neighborhood = await attempt('updateSetting', ['neighborhoodHighlight', true]);
        row(`${variant}.D3`, neighborhood.ok ? 'PASS' : variant === 'legacy' && neighborhood.thrown ? 'EXPECTED FAILURE' : neighborhood.thrown && variant === 'candidate' ? 'FAIL' : 'SKIP', neighborhood.ok ? 'neighborhoodHighlight command completed against the live graph.' : `Hub did not acknowledge the neighborhood setting (${neighborhood.reason}).`);
        const reset = await attempt('resetColor', []);
        row(`${variant}.D5`, reset.ok ? 'PASS' : variant === 'legacy' && reset.thrown ? 'EXPECTED FAILURE' : reset.thrown && variant === 'candidate' ? 'FAIL' : 'SKIP', reset.ok ? 'resetColor without an explicit graph type completed.' : `Hub did not acknowledge resetColor (${reset.reason}).`);
        const falcorTargets = initial.configuredTargetOrigins;
        if (falcorTargets.length === 4 && falcorTargets.every((target) => target === 'https://hub.graphistry.com')) {
            row(`${variant}.C1`, 'PASS', 'Four cross-origin handshakes completed; each GraphistryState pins outbound Falcor traffic to the hub origin.');
        } else if (variant === 'legacy' && falcorTargets.length === 4 && falcorTargets.every((target) => target === '*')) {
            row(`${variant}.C1`, 'EXPECTED FAILURE', 'the baseline uses targetOrigin "*" for Falcor traffic; #208 pins it to the hub origin.');
        } else {
            row(`${variant}.C1`, variant === 'candidate' ? 'FAIL' : 'SKIP', `Falcor target origins observed: ${JSON.stringify(falcorTargets)}.`);
        }

        const beforeReload = await page.evaluate(() => window.__graphs[0].length);
        const beforeReloadLoadEvents = await page.evaluate(() => window.__viz0ReloadLoadEvents || 0);
        await page.locator('#viz0').evaluate((frame) => {
            window.__viz0ReloadLoadEvents = window.__viz0ReloadLoadEvents || 0;
            frame.addEventListener('load', () => {
                window.__viz0ReloadGraphStatesAtLoad = window.__graphs[0].length;
                window.__viz0ReloadLoadEvents += 1;
            }, { once: true });
            frame.src = frame.src;
        });
        try {
            await page.waitForFunction((loadEvents) => (window.__viz0ReloadLoadEvents || 0) > loadEvents, beforeReloadLoadEvents, { timeout: 60000 });
        } catch {}
        let reloadEvidence = await page.evaluate(({ count, loadEvents }) => ({
            graphStates: window.__graphs[0].length,
            graphStatesAtLoad: window.__viz0ReloadGraphStatesAtLoad,
            loadEvents: window.__viz0ReloadLoadEvents || 0,
            stateAdvanced: window.__graphs[0].length > count,
            reloadCompleted: (window.__viz0ReloadLoadEvents || 0) > loadEvents,
        }), { count: beforeReload, loadEvents: beforeReloadLoadEvents });
        if (reloadEvidence.reloadCompleted && !hasCompletedReloadState(reloadEvidence)) {
            try {
                await page.waitForFunction((graphStatesAtLoad) => window.__graphs[0].length > graphStatesAtLoad, reloadEvidence.graphStatesAtLoad, { timeout: 120000 });
            } catch {}
            reloadEvidence = await page.evaluate(({ count, loadEvents }) => ({
                graphStates: window.__graphs[0].length,
                graphStatesAtLoad: window.__viz0ReloadGraphStatesAtLoad,
                loadEvents: window.__viz0ReloadLoadEvents || 0,
                stateAdvanced: window.__graphs[0].length > count,
                reloadCompleted: (window.__viz0ReloadLoadEvents || 0) > loadEvents,
            }), { count: beforeReload, loadEvents: beforeReloadLoadEvents });
        }
        if (hasCompletedReloadState(reloadEvidence)) row(`${variant}.B1`, 'PASS', `Iframe reload completed and graph-state count advanced: ${JSON.stringify(reloadEvidence)}.`);
        else if (reloadEvidence.reloadCompleted && variant === 'legacy') row(`${variant}.B1`, 'EXPECTED FAILURE', `The baseline iframe reload completed, but ${baselineVersion} did not re-establish graph state; #208 resubscribes after frame reloads: ${JSON.stringify(reloadEvidence)}.`);
        else if (variant === 'legacy') row(`${variant}.B1`, 'SKIP', `The public baseline iframe reload did not complete, so state re-establishment is inconclusive: ${JSON.stringify(reloadEvidence)}.`);
        else row(`${variant}.B1`, 'FAIL', `Candidate iframe reload did not re-establish graph state: ${JSON.stringify(reloadEvidence)}.`);
        const beforeNavigate = await page.evaluate(() => window.__graphs[0].length);
        await page.locator('#viz0').evaluate((frame) => { frame.src = 'https://hub.graphistry.com/graph/graph.html?dataset=Twitter&splashAfter=false&play=false'; });
        await page.waitForFunction((count) => window.__graphs[0].length > count, beforeNavigate, { timeout: 60000 });
        row(`${variant}.B2`, 'PASS', 'Changed iframe dataset URL and observed replacement graph state.');
        row(`${variant}.B3`, 'PASS (closest public analog)', 'The public hub exposes public datasets but no stable public view IDs; switched the same embed from Miserables to Twitter and observed replacement state.');

        await page.waitForTimeout(5000);
        const targetCanvas = page.frameLocator('#viz1').locator('canvas').first();
        const canvasCount = await page.frameLocator('#viz1').locator('canvas').count().catch(() => 0);
        let selection;
        if (canvasCount) {
            const before = await page.evaluate(() => window.__graphs.map((states) => states.length));
            await targetCanvas.evaluate((canvas) => {
                const box = canvas.getBoundingClientRect();
                const event = { bubbles: true, cancelable: true, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
                canvas.dispatchEvent(new PointerEvent('pointermove', event));
                canvas.dispatchEvent(new PointerEvent('pointerdown', event));
                canvas.dispatchEvent(new PointerEvent('pointerup', event));
                canvas.dispatchEvent(new MouseEvent('click', event));
            });
            await page.waitForTimeout(3000);
            const after = await page.evaluate(() => window.__graphs.map((states) => states.length));
            selection = { method: 'single center-canvas click after 5s layout pause', canvasCount, deltas: after.map((value, index) => value - before[index]) };
        } else selection = { method: 'canvas unavailable', canvasCount, deltas: [] };
        row(`${variant}.A3`, selection.deltas[1] > 0 && selection.deltas.every((delta, index) => index === 1 || delta === 0) ? 'PASS' : 'SKIP', `Attempted one target-only canvas click after layout; ${JSON.stringify(selection)}. No state emission means this click target could not be validated as a node.`);

        const play = await page.evaluate(() => {
            try {
                const state = window.__graphs[2][0];
                state.updateSetting('play', true);
                return { attempted: true, observable: false, reason: 'updateSetting(play) returned without a synchronous error; no documented play control exists on the anonymous public embed.' };
            } catch (error) { return { attempted: true, observable: false, reason: `updateSetting(play) threw synchronously: ${String(error)}` }; }
        });
        row(`${variant}.A4`, 'SKIP', `Tried the documented client API setting path once; ${JSON.stringify(play)}.`);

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
        else if (variant === 'legacy') row(`${variant}.C3`, 'EXPECTED FAILURE', 'the baseline accepts init from an unexpected origin; #208 rejects it.');
        else row(`${variant}.C3`, 'FAIL', `Mismatched expectedOrigin emitted ${wrongOriginCount} state(s).`);

        const navigation = await page.evaluate(async () => {
            const frame = document.querySelector('#viz3');
            const source = window.__sources[3];
            let states = 0;
            const sub = source.subscribe(() => { states += 1; });
            const before = states;
            frame.src = `http://127.0.0.1:${location.port}/away.html`;
            await new Promise((resolve) => setTimeout(resolve, 5000));
            const after = states;
            sub.unsubscribe();
            return { before, after, assignedAwayOrigin: new URL(frame.src).origin };
        });
        row(`${variant}.C4`, navigation.after === navigation.before ? 'PASS' : 'FAIL', `Navigated the hub iframe to the controlled local origin; graph emissions ${navigation.before} -> ${navigation.after}.`);

        for (const sandboxTokens of ['allow-scripts', 'allow-scripts allow-same-origin']) {
            const sandbox = await page.evaluate(async (tokens) => {
                const frame = document.createElement('iframe');
                frame.setAttribute('sandbox', tokens);
                frame.src = 'https://hub.graphistry.com/graph/graph.html?dataset=Miserables&splashAfter=false&play=false';
                document.body.append(frame);
                let states = 0;
                const sub = GraphistryModule.graphistryJS(frame).subscribe(() => { states += 1; });
                await new Promise((resolve) => setTimeout(resolve, 20000));
                const result = { states, sandbox: frame.getAttribute('sandbox') };
                sub.unsubscribe(); frame.remove(); return result;
            }, sandboxTokens);
            const key = sandboxTokens.includes('allow-same-origin') ? 'allow-same-origin' : 'opaque';
            const status = sandbox.states > 0 ? 'PASS' : key === 'opaque' ? 'SKIP' : 'FAIL';
            row(`${variant}.C5.${key}`, status, `${sandbox.sandbox} hub embed emitted ${sandbox.states} graph state(s).`);
        }

        const twice = await page.evaluate(async () => {
            const source = window.__sources[1];
            let first = 0; let second = 0;
            const a = source.subscribe(() => { first += 1; });
            const b = source.subscribe(() => { second += 1; });
            await new Promise((resolve) => setTimeout(resolve, 1000));
            a.unsubscribe();
            const before = second;
            let setterSub;
            await new Promise((resolve) => {
                let settled = false;
                const finish = () => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    setterSub?.unsubscribe();
                    resolve();
                };
                const timer = setTimeout(finish, 3000);
                setterSub = source.pipe(GraphistryModule.updateSetting('background', '#ffffff')).subscribe({ next: finish, error: finish });
                if (settled) setterSub.unsubscribe();
            });
            b.unsubscribe();
            return { first, second, remainingSubscriberSawState: second > before };
        });
        row(`${variant}.B5`, twice.remainingSubscriberSawState ? 'PASS' : 'SKIP', twice.remainingSubscriberSawState ? 'Second subscriber stayed active after the first unsubscribed.' : 'No follow-up state was emitted by the public viz.');

        const teardown = await page.evaluate(async () => {
            const before = window.__listeners.size;
            const frame = document.createElement('iframe');
            frame.src = 'https://hub.graphistry.com/graph/graph.html?dataset=Miserables&splashAfter=false&play=false';
            document.body.append(frame);
            const sub = GraphistryModule.graphistryJS(frame).subscribe(() => {});
            await new Promise((resolve) => setTimeout(resolve, 10000));
            const attached = window.__listeners.size;
            sub.unsubscribe(); frame.remove();
            await new Promise((resolve) => setTimeout(resolve, 500));
            return { before, attached, after: window.__listeners.size };
        });
        const attachedListenerObserved = teardown.attached > teardown.before;
        const returnedToBaseline = attachedListenerObserved && teardown.after === teardown.before;
        const legacyListenerLeak = attachedListenerObserved && teardown.after > teardown.before;
        const b4Status = returnedToBaseline ? 'PASS'
            : variant === 'legacy' && legacyListenerLeak ? 'EXPECTED FAILURE'
                : variant === 'legacy' ? 'SKIP' : 'FAIL';
        row(`${variant}.B4`, b4Status,
            `Expected an attached listener and exact return to the pre-embed baseline after unsubscribe/removal; counts ${teardown.before} -> ${teardown.attached} -> ${teardown.after}.`);

        const errorPath = await page.evaluate(() => {
            const errors = [];
            const original = console.error;
            console.error = (...args) => { errors.push(args.map(String).join(' ').slice(0, 300)); original(...args); };
            let thrown = null;
            try { window.__graphs[0][0].updateSetting('notARealSetting', true); }
            catch (error) { thrown = String(error); }
            console.error = original;
            return { thrown, errors };
        });
        row(`${variant}.D6`, errorPath.thrown ? 'SKIP' : 'FAIL', `Invalid setting throws synchronously before an Observable command runs, so it does not exercise the #208 asynchronous no-callback logging path: ${JSON.stringify(errorPath)}.`);

        const h10 = await page.evaluate(async () => {
            const before = window.__graphs[0].length;
            const applied = await new Promise((resolve) => {
                let settled = false;
                let subscription;
                let timer;
                const finish = (value) => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    subscription?.unsubscribe();
                    resolve(value);
                };
                timer = setTimeout(() => finish(false), 15000);
                try {
                    subscription = window.__sources[0].pipe(GraphistryModule.encodePointColor(['degree', 'categorical', ['#335577', '#aa7744']])).subscribe({
                        next: () => finish(true), error: () => finish(false)
                    });
                    if (settled) subscription.unsubscribe();
                } catch { finish(false); }
            });
            const count = window.__graphs[0].length;
            document.querySelector('#viz0').src = document.querySelector('#viz0').src;
            await new Promise((resolve) => {
                const timer = setTimeout(resolve, 60000);
                const poll = setInterval(() => { if (window.__graphs[0].length > count) { clearInterval(poll); clearTimeout(timer); resolve(); } }, 100);
            });
            return { applied, before, afterReload: window.__graphs[0].length };
        });
        row(`${variant}.H10`, h10.applied && h10.afterReload > h10.before ? 'PASS' : 'FAIL', `Applied point color encoding, reloaded the public embed, and recorded state counts ${h10.before} -> ${h10.afterReload} (no saveWorkbook call).`);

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
        const result = { variant, screenshot: `${variant}-${browserName}.png`, screenshotSha256, initial, finalListeners, trafficCount: traffic.length, trafficSummary, consoleMessages };
        await writeFile(join(evidence, `${variant}-${browserName}-row-checkpoint.json`), `${JSON.stringify({ variant, complete: true, rows: rows.filter((entry) => entry.id.startsWith(`${variant}.`)) }, null, 2)}\n`);
        return result;
    } catch (error) {
        let traffic = [];
        try { traffic = await page.evaluate(() => window.__traffic || []); } catch {}
        const trafficSummary = traffic.reduce((summary, entry) => {
            const normalizedType = entry.type.replace(/^(falcor-operation)-.+$/, '$1-*');
            const key = `${entry.direction}:${normalizedType}:${entry.method}:${entry.targetOrigin || ''}`;
            summary[key] = (summary[key] || 0) + 1;
            return summary;
        }, {});
        if (!rows.some((entry) => entry.id === `${variant}.RUN`)) row(`${variant}.RUN`, variant === 'candidate' ? 'FAIL' : 'SKIP', `Live runner stopped before completing this variant: ${error.message}`);
        try {
            await page.screenshot({ path: join(evidence, `${variant}-${browserName}-failure.png`), fullPage: true });
            await writeFile(join(evidence, `${variant}-${browserName}-failure-traffic.json`), `${JSON.stringify(traffic, null, 2)}\n`);
        } catch {}
        await writeFile(join(evidence, `${variant}-${browserName}-failure-console.json`), `${JSON.stringify([...consoleMessages, { type: 'runner-error', text: error.message }], null, 2)}\n`);
        const result = { variant, initial, finalListeners: null, trafficCount: traffic.length, trafficSummary, consoleMessages, error: error.message };
        await writeFile(join(evidence, `${variant}-${browserName}-row-checkpoint.json`), `${JSON.stringify({ variant, complete: false, error: error.message, rows: rows.filter((entry) => entry.id.startsWith(`${variant}.`)) }, null, 2)}\n`);
        return result;
    } finally {
        await browser.close();
    }
}

    currentStage = 'candidate live run';
    const candidate = await runVariant('candidate');
    currentStage = 'published baseline live run';
    const baseline = await runVariant('legacy');
    currentStage = 'candidate/baseline comparison and summary';
    for (const id of ['C6', 'D4', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7']) {
        const reason = {
            C6: 'No older pre-graphistry#3830 server is available for this run.',
            D4: 'Not run: P0019 public-target policy prohibits mutations/persistence against shared public workbooks; saveWorkbook could persist server-side state.',
            E1: 'Packed React version fixtures ran, but no live React wrapper was mounted against the hub in this browser job.',
            E2: 'No live React wrapper mounted for prop-update coverage in this run.',
            E3: 'No live React wrapper mounted for React unmount coverage in this run.',
            E4: 'No live React wrapper mounted for dataset prop switching in this run.',
            E5: 'No live React wrapper mounted for togglePanel updates in this run.',
            E6: 'No live React wrapper mounted for special-character props in this run.',
            E7: 'No live React wrapper mounted for multi-component isolation in this run.'
        }[id];
        skip(`candidate.${id}`, reason);
        skip(`legacy.${id}`, reason);
    }
    for (const id of ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9']) {
        if (differentialReport) {
            row(`candidate.${id}`, 'PASS (offline differential)', 'Strict baseline comparison passed in this workflow run.');
            row(`legacy.${id}`, 'PASS (offline differential)', 'Strict baseline comparison passed in this workflow run.');
        } else {
            skip(`candidate.${id}`, 'Offline differential was not run in this workflow job.');
            skip(`legacy.${id}`, 'Offline differential was not run in this workflow job.');
        }
    }
    for (const id of ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7']) {
        skip(`candidate.${id}`, 'Live upload/login tests are intentionally disabled: no credentials and no uploads to shared production.');
        skip(`legacy.${id}`, 'Live upload/login tests are intentionally disabled: no credentials and no uploads to shared production.');
    }
    const verified = process.env.A5_CONSUMERS_VERIFIED === '1';
    row('candidate.G1', verified ? 'PASS (packed consumer job)' : 'SKIP', verified ? 'CJS/ESM/TS, React 17/18/19, CRA and Vite consumed the candidate package tarballs in this workflow.' : 'Packed consumer matrix was not run in this workflow.');
    skip('legacy.G1', 'The published baseline package was not separately run through the candidate packed-consumer matrix.');
    skip('candidate.G2', 'viz/nexus and Louie downstream repositories are outside this release stack.');
    skip('legacy.G2', 'viz/nexus and Louie downstream repositories are outside this release stack.');
    const expectedStatusDiffs = new Map([
        ['D1', '#208: default-size encoders now emit Falcor writes instead of throwing.'],
        ['D2', '#208: default color encoding accepts the colors-or-mapping shape.'],
        ['D3', '#208: correctly spelled neighborhood settings are supported.'],
        ['D5', '#208: no-graph-type reset semantics were corrected.'],
        ['B1', '#208: client resubscribes after iframe reloads.'],
        ['B4', '#208: unsubscribe now releases listeners and detached iframe state.'],
        ['C1', '#208: pin outbound Falcor traffic to the trusted visualization origin.'],
        ['C3', '#208: reject initialization from an unexpected origin.'],
    ]);
    for (const entry of rows) {
        const [variant, id] = entry.id.split('.');
        if (variant === 'legacy' && entry.status === 'FAIL' && expectedStatusDiffs.has(id)) entry.status = 'EXPECTED FAILURE';
    }
    const rowStatuses = (variant) => Object.fromEntries(rows.filter((entry) => entry.id.startsWith(`${variant}.`)).map((entry) => [entry.id.slice(variant.length + 1), entry.status]));
    const legacyRows = rowStatuses('legacy');
    const missingCandidateFailures = missingCandidateRowFailures(rowStatuses('candidate'), legacyRows);
    for (const failure of missingCandidateFailures) {
        row(`candidate.${failure.id}`, failure.status, failure.detail);
    }
    const candidateRows = rowStatuses('candidate');
    const candidateOnlyGroups = groupCandidateOnlyPasses(candidateRows, legacyRows);
    const rowMatrix = [...new Set([...Object.keys(candidateRows), ...Object.keys(legacyRows)])].sort().map((id) => ({
        id,
        candidate: candidateRows[id] || 'NOT RUN',
        legacy: legacyRows[id] || 'NOT RUN',
        candidateDetail: rows.find((entry) => entry.id === `candidate.${id}`)?.detail || '',
        legacyDetail: rows.find((entry) => entry.id === `legacy.${id}`)?.detail || '',
    }));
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
    for (const difference of statusDiffs) {
        const classification = classifyLiveStatusPair(difference.id, difference.candidate, difference.legacy, expectedStatusDiffs);
        difference.classification = classification.classification;
        difference.expectedFix = classification.expectedFix;
    }
    const inconclusiveBaseline = candidateOnlyGroups.candidateOnlyPasses.map((item) => ({
        ...item,
        reason: rows.find((entry) => entry.id === `legacy.${item.id}`)?.detail || 'No baseline result was recorded.',
    }));
    const candidateSkips = rows.filter((entry) => entry.id.startsWith('candidate.') && entry.status === 'SKIP').map((entry) => ({
        id: entry.id.slice('candidate.'.length),
        baseline: legacyRows[entry.id.slice('candidate.'.length)] || 'NOT RUN',
        reason: entry.detail,
        fails: classifyLiveStatusPair(entry.id.slice('candidate.'.length), 'SKIP', legacyRows[entry.id.slice('candidate.'.length)] || 'NOT RUN', expectedStatusDiffs).fails,
    }));
    const unapprovedLiveDiffs = statusDiffs.filter((item) => item.classification === 'regression').concat(trafficDiffs.filter((item) => !item.expectedFix));
    const liveDiff = {
        statusDiffs,
        trafficDiffs,
        inconclusiveBaseline,
        candidateOnlyPasses: candidateOnlyGroups.candidateOnlyPasses,
        missingBaselineRows: candidateOnlyGroups.missingBaselineRows,
        skippedBaselineRows: candidateOnlyGroups.skippedBaselineRows,
        candidateSkips,
        missingCandidateRows: missingCandidateFailures.map((failure) => failure.id),
        screenshotSha256: { candidate: candidate.screenshotSha256, legacy: baseline.screenshotSha256, byteEqual: candidate.screenshotSha256 && baseline.screenshotSha256 ? candidate.screenshotSha256 === baseline.screenshotSha256 : null },
        unapproved: unapprovedLiveDiffs,
    };
    currentStage = 'close live comparison server';
    await new Promise((resolve, reject) => hostServer.close((err) => err ? reject(err) : resolve()));
    const report = {
        baselineVersion, candidateVersion, host: 'DGX Spark or GitHub Actions runner', browser: browserName, target: process.env.A5_SERVER || 'https://hub.graphistry.com',
        datasetPolicy: ['Miserables', 'Twitter'], account: false, uploads: false, publish: false,
        serverObservations,
        serverVersion: serverObservations.length
            ? `HTTP Server header(s): ${[...new Set(serverObservations.map((item) => item.headers.server).filter(Boolean))].join(', ') || 'not returned'}; Graphistry application version header not exposed.`
            : 'not detectable from response headers',
        graphistry3830: 'not detectable from the public embed response',
        offlineDifferential: differentialReport || null,
        candidate, baseline, liveDiff, rows, rowMatrix
    };
    await writeFile(join(evidence, 'live-report.json'), `${JSON.stringify(report, null, 2)}\n`);
    const matrix = ['| Row | Candidate | Baseline | Candidate detail | Baseline detail |', '|---|---|---|---|---|', ...rowMatrix.map((item) => `| ${item.id} | ${item.candidate} | ${item.legacy} | ${(item.candidateDetail || '').replaceAll('|', '\\|')} | ${(item.legacyDetail || '').replaceAll('|', '\\|')} |`)].join('\n');
    const unapprovedSummary = unapprovedLiveDiffs.length
        ? `\`\`\`json\n${JSON.stringify(unapprovedLiveDiffs, null, 2)}\n\`\`\``
        : 'None.';
    const inconclusiveSummary = inconclusiveBaseline.length
        ? JSON.stringify(inconclusiveBaseline, null, 2)
        : 'None.';
    const candidateSkipSummary = candidateSkips.length
        ? JSON.stringify(candidateSkips, null, 2)
        : 'None.';
    const failedRows = rows.filter((entry) => entry.status === 'FAIL');
    const summary = `# A5 live smoke\n\n- Baseline: ${baselineVersion}\n- Candidate: ${candidateVersion}\n- Browser: ${browserName}\n- Target: ${report.target}\n- Candidate and published-baseline comparison: completed\n- Rows: ${rows.filter((entry) => entry.status.startsWith('PASS')).length} pass, ${failedRows.length} fail, ${rows.filter((entry) => entry.status === 'SKIP').length} skip\n- Server version: ${report.serverVersion}\n- graphistry#3830: ${report.graphistry3830}\n\n## Candidate / baseline row status\n\n${matrix}\n\n## Failed rows\n\n${failedRows.length ? JSON.stringify(failedRows, null, 2) : 'None.'}\n\n## Inconclusive baseline rows\n\n${inconclusiveSummary}\n\n## Candidate SKIPs\n\n${candidateSkipSummary}\n\n## Unapproved candidate/baseline regressions\n\n${unapprovedSummary}\n`;
    await writeFile(join(evidence, 'summary.md'), summary);
    if (failedRows.length || candidateSkips.some((entry) => entry.fails) || unapprovedLiveDiffs.length || candidate.error || baseline.error) process.exitCode = 1;
} catch (error) {
    const failure = {
        stage: currentStage,
        error: String(error?.stack || error),
        baselineVersion,
        candidateVersion,
        browser: browserName,
        target: process.env.A5_SERVER || 'https://hub.graphistry.com',
        evidenceDirectory: evidence,
    };
    const message = `# A5 live smoke failed\n\n- Stage: ${failure.stage}\n- Baseline: ${baselineVersion}\n- Candidate: ${candidateVersion}\n- Browser: ${browserName}\n- Target: ${failure.target}\n- Error: ${String(error?.message || error)}\n- Evidence directory: ${evidence}\n- Inspect the matching ` +
        'failure screenshot, traffic, console, and `failure-summary.json` files when present.\n';
    try {
        await writeFile(join(evidence, 'failure-summary.json'), `${JSON.stringify(failure, null, 2)}\n`);
        await writeFile(join(evidence, 'summary.md'), message);
    } catch (summaryError) {
        console.error('Could not write runner failure summary', summaryError);
    }
    throw error;
} finally {
    if (hostServer?.listening) {
        try { await new Promise((resolve, reject) => hostServer.close((err) => err ? reject(err) : resolve())); }
        catch (error) { console.error('Live comparison server cleanup failed', error); }
    }
}
