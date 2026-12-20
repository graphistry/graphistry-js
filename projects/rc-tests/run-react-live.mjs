import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { assertInstalledCandidate, assertLocalProvenance } from '../compat-tests/lock-provenance.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const packDir = resolve(process.env.A5_PACK_DIR || join(here, 'node_modules'));
const output = resolve(process.env.A5_REACT_EVIDENCE_DIR || join(here, 'react-live-evidence'));
await mkdir(output, { recursive: true });

const candidate = {};
const packageNames = ['client-api', 'client-api-react', 'js-upload-api', 'node-api'];
for (const name of packageNames) {
    const slug = `graphistry-${name}`;
    const files = await readdir(packDir);
    const file = files.find((entry) => entry.startsWith(`${slug}-`) && /^\d/.test(entry.slice(slug.length + 1)) && entry.endsWith('.tgz'));
    assert.ok(file, `No exact ${name} candidate tarball found in ${packDir}`);
    candidate[name] = join(packDir, file);
}
const baselineVersion = process.env.BASELINE_VERSION || execFileSync('npm', ['view', '@graphistry/client-api', 'version'], { encoding: 'utf8' }).trim();
const candidateVersion = JSON.parse(execFileSync('tar', ['-xOf', candidate['client-api'], 'package/package.json'], { encoding: 'utf8' })).version;
const intendedDiffs = JSON.parse(await readFile(resolve(here, '../compat-tests/intended-diffs.json'), 'utf8'));
const baselineAllowlist = intendedDiffs.baselines?.[baselineVersion];
const rawHubErrorSignatures = baselineAllowlist?.hubErrorSignatures
    ?? (intendedDiffs.baseline === baselineVersion || baselineAllowlist ? intendedDiffs.hubErrorSignatures : []);
const hubErrorSignatureList = (rawHubErrorSignatures || []).map((entry) => typeof entry === 'string' ? entry : entry.signature);
const intendedHubErrorSignatures = new Set(hubErrorSignatureList);
const expectedSelectionGateSignature = hubErrorSignatureList.find((signature) => signature.includes("path: '.selection.labels'") && signature.includes('graphistry-subscribe'));
console.log(`React live baseline=${baselineVersion} candidate=${candidateVersion}`);
const baselineDir = await mkdtemp(join(tmpdir(), 'graphistry-react-baseline-'));
for (const name of packageNames) {
    execFileSync('npm', ['pack', `@graphistry/${name}@${baselineVersion}`, '--pack-destination', baselineDir], { stdio: 'ignore' });
}
const legacy = Object.fromEntries(packageNames.map((name) => [name, join(baselineDir, `graphistry-${name}-${baselineVersion}.tgz`)]));

const versions = [
    { name: 'react17', react: '17.0.2', strict: false },
    { name: 'react18-strict', react: '18.3.1', strict: true },
    { name: 'react19', react: '19.2.4', strict: false },
    { name: 'react18-strict-cra', react: '18.3.1', strict: true, framework: 'cra' },
];
const selectedVersions = process.env.A5_REACT_ONLY ? versions.filter((version) => version.name === process.env.A5_REACT_ONLY) : versions;
const rows = [];
const apps = [];
const hubErrorReports = [];
const e10Reports = [];

function hubErrorSignature(entry) {
    const location = (entry.location || '').replace(/-[A-Za-z0-9_-]{8,}\.js(?=[:?#]|$)/g, '-<bundle>.js').replace(/:\d+:\d+$/, '');
    const message = entry.text.replace(/https?:\/\/127\.0\.0\.1:\d+/g, '<host-origin>').replace(/userAgent: [\s\S]*?, params:/, 'userAgent: <browser>, params:').replace(/\b[0-9a-f]{8,}\b/gi, '<hex>').replace(/:\d{4,}\b/g, ':<n>').replace(/\s+/g, ' ').trim();
    return `${entry.type}|${location}|${message}`;
}

function run(command, args, cwd) {
    execFileSync(command, args, { cwd, stdio: 'pipe' });
}

function appSource(version) {
    const reactDomImport = version.react.startsWith('17.') ? "import ReactDOM from 'react-dom';" : "import { createRoot } from 'react-dom/client';";
    const mountCode = version.react.startsWith('17.')
        ? "ReactDOM.render(content, document.getElementById('root'));"
        : "window.__root = createRoot(document.getElementById('root')); window.__root.render(content);";
    return `import React, { useState, useCallback } from 'react';
${reactDomImport}
import { Graphistry } from '@graphistry/client-api-react';

const listenerSet = new Set();
const add = window.addEventListener.bind(window);
const remove = window.removeEventListener.bind(window);
window.__listenerSet = listenerSet;
window.__connections = [];
window.__selectionValues = [];
window.__selectionErrors = [];
window.__bridgeMessages = [];
add('message', (event) => {
  if (event.data?.agent === 'graphistryjs' || String(event.data?.type || '').startsWith('graphistry-')) {
    window.__bridgeMessages.push({ origin: event.origin, data: event.data });
  }
});
window.addEventListener = (type, fn, ...args) => { if (type === 'message') listenerSet.add(fn); return add(type, fn, ...args); };
window.removeEventListener = (type, fn, ...args) => { if (type === 'message') listenerSet.delete(fn); return remove(type, fn, ...args); };

function App() {
  const [dataset, setDataset] = useState('Miserables');
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');
  const [togglePanel, setTogglePanel] = useState(false);
  const [workbook, setWorkbook] = useState(undefined);
  const [session, setSession] = useState(undefined);
  const [controls, setControls] = useState(undefined);
  const [play, setPlay] = useState(false);
  const [showSecondary, setShowSecondary] = useState(true);
  const onConnected = useCallback((g) => { window.__connections.push({ target: g?.targetOrigin || '', time: Date.now() }); }, []);
  const onSelectionUpdate = useCallback((error, value) => {
    if (error) window.__selectionErrors.push(error.message || String(error));
    if (value !== undefined) window.__selectionValues.push(value);
  }, []);
  window.__setDataset = setDataset;
  window.__setBackground = setBackgroundColor;
  window.__setPanel = setTogglePanel;
  window.__setSpecial = () => { setWorkbook('w & 1'); setSession('s?#'); setControls('a#b & c'); };
  window.__setPlay = setPlay;
  window.__setSecondary = setShowSecondary;
  const primary = React.createElement(Graphistry, { graphistryHost: 'https://hub.graphistry.com', dataset, backgroundColor, togglePanel, workbook, session, controls, play, onClientAPIConnected: onConnected, onSelectionUpdate });
  const secondary = React.createElement(Graphistry, { graphistryHost: 'https://hub.graphistry.com', dataset: 'Twitter', backgroundColor: '#eeeeee', play: false, onClientAPIConnected: onConnected });
  const defaultsOnly = ${version.react.startsWith('19.') ? 'true' : 'false'}
    ? React.createElement(Graphistry, { dataset: 'Miserables' })
    : null;
  return React.createElement(React.Fragment, null,
    React.createElement('button', { id: 'quick', onClick: () => { setBackgroundColor('#123456'); setTimeout(() => setBackgroundColor('#654321'), 20); } }, 'quick props'),
    React.createElement('button', { id: 'switch', onClick: () => setDataset('Twitter') }, 'switch dataset'),
    React.createElement('button', { id: 'panel', onClick: () => { setTogglePanel('scene'); setTimeout(() => setTogglePanel(false), 100); } }, 'toggle panel'),
    React.createElement('button', { id: 'special', onClick: () => window.__setSpecial() }, 'special props'),
    React.createElement('button', { id: 'play', onClick: () => setPlay((value) => !value) }, 'play prop'),
    React.createElement('button', { id: 'unmount-secondary', onClick: () => setShowSecondary(false) }, 'unmount secondary'),
    React.createElement('div', { id: 'primary' }, primary),
    showSecondary ? React.createElement('div', { id: 'secondary' }, secondary) : null,
    defaultsOnly ? React.createElement('div', { id: 'defaults-only' }, defaultsOnly) : null);
}
window.__selectionEvents = [];
const content = ${version.strict ? 'React.createElement(React.StrictMode, null, React.createElement(App))' : 'React.createElement(App)'};
${mountCode}
`;
}

async function buildApp(variant, version) {
    const packages = variant === 'candidate' ? candidate : legacy;
    const app = await mkdtemp(join(tmpdir(), `graphistry-${variant}-${version.name}-`));
    await mkdir(join(app, 'src'));
    const cra = version.framework === 'cra';
    await writeFile(join(app, 'package.json'), JSON.stringify({
        name: `graphistry-${variant}-${version.name}-live`, version: '0.0.0', private: true, type: 'module',
        scripts: { build: cra ? 'react-scripts build' : 'vite build' },
        dependencies: {
            '@graphistry/client-api': `file:${packages['client-api']}`,
            '@graphistry/client-api-react': `file:${packages['client-api-react']}`,
            '@graphistry/js-upload-api': `file:${packages['js-upload-api']}`,
            '@graphistry/node-api': `file:${packages['node-api']}`,
            react: version.react,
            'react-dom': version.react,
            ...(cra ? { 'react-scripts': '5.0.1' } : { vite: '6.4.1' }),
        },
    }, null, 2));
    if (cra) {
        await mkdir(join(app, 'public'));
        await writeFile(join(app, 'public/index.html'), '<!doctype html><html><head><meta charset="utf-8"><title>Graphistry CRA live</title></head><body><div id="root"></div></body></html>');
        await writeFile(join(app, 'src/index.js'), appSource(version));
    } else {
        await writeFile(join(app, 'index.html'), '<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>');
        await writeFile(join(app, 'src/main.jsx'), appSource(version));
    }
    run('npm', ['install', '--no-audit', '--no-fund'], app);
    // Candidate apps only: the baseline variant intentionally installs the published tarballs.
    if (variant === 'candidate') {
        assertLocalProvenance({ cwd: app, packDir, expected: packageNames, label: `candidate ${version.name} app` });
        assertInstalledCandidate({ cwd: app, packDir, expected: packageNames, label: `candidate ${version.name} app` });
    }
    run('npm', ['run', 'build'], app);
    apps.push({ variant, version: version.name, framework: cra ? 'CRA' : 'Vite', directory: app });
    return join(app, cra ? 'build' : 'dist');
}

async function serve(root) {
    const server = createServer(async (req, res) => {
        const requestPath = new URL(req.url || '/', 'http://localhost').pathname;
        const file = resolve(root, `.${requestPath === '/' ? '/index.html' : requestPath}`);
        try {
            const bytes = await readFile(file);
            const type = extname(file) === '.js' ? 'text/javascript' : extname(file) === '.css' ? 'text/css' : 'text/html';
            res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
            res.end(bytes);
        } catch { res.writeHead(404); res.end('not found'); }
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    return { server, port: server.address().port };
}

for (const version of selectedVersions) {
    for (const variant of ['candidate', 'legacy']) {
        const root = await buildApp(variant, version);
        const host = await serve(root);
        const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
        const page = await browser.newPage();
        const consoleMessages = [];
        let scenario = 'E9-selection-update';
        page.on('console', (message) => {
            const location = message.location().url || '';
            const text = message.text();
            const frame = location.includes('hub.graphistry.com') || text.includes('origin: https://hub.graphistry.com') ? 'hub' : location.includes('127.0.0.1:') ? 'host' : 'other';
            consoleMessages.push({ type: message.type(), frame, scenario, location, text });
        });
        page.on('pageerror', (error) => {
            const stack = error.stack || '';
            const frame = stack.includes('https://hub.graphistry.com/') ? 'hub' : stack.includes('http://127.0.0.1:') ? 'host' : 'other';
            const location = stack.split('\n').find((line) => line.includes('https://hub.graphistry.com/') || line.includes('http://127.0.0.1:'))?.trim() || '';
            consoleMessages.push({ type: 'pageerror', frame, scenario, location, text: error.message.slice(0, 250), stack });
        });
        const hostPageErrors = () => consoleMessages.filter((entry) => entry.type === 'pageerror' && entry.frame === 'host');
        try {
            await page.goto(`http://127.0.0.1:${host.port}`);
            await page.waitForFunction(() => document.querySelectorAll('#primary iframe, #secondary iframe').length === 2, undefined, { timeout: 30000 });
            const selectionGateError = () => consoleMessages.some((entry) => entry.frame === 'hub' && entry.type === 'error' && entry.text.includes('Unavailable subscription path requested') && entry.text.includes('graphistry-subscribe') && entry.text.includes('.selection.labels') && entry.scenario === 'E9-selection-update');
            const gateDeadline = Date.now() + 60000;
            while (!selectionGateError() && Date.now() < gateDeadline) await page.waitForTimeout(250);
            const selectionState = await page.evaluate(() => ({ values: window.__selectionValues.length, errors: window.__selectionErrors.length, connections: window.__connections.length }));
            const selectionGateCount = consoleMessages.filter((entry) => entry.frame === 'hub' && entry.type === 'error' && entry.text.includes('Unavailable subscription path requested') && entry.text.includes('graphistry-subscribe') && entry.text.includes('.selection.labels') && entry.scenario === 'E9-selection-update').length;
            const e9Pass = selectionGateCount > 0 && selectionState.values === 0 && selectionState.errors === 0 && hostPageErrors().length === 0;
            rows.push({ id: 'E9', variant, version: version.name, status: e9Pass ? 'PASS' : 'FAIL', detail: 'The public hub rejected the .selection.labels subscription as expected; gate logs=' + selectionGateCount + ', connected frames=' + selectionState.connections + ', selection values=' + selectionState.values + ', callback errors=' + selectionState.errors + ', host page errors=' + hostPageErrors().length + '.' });
            scenario = 'mount';
            let e10Record;
            try {
                const canvas = page.frameLocator('#primary iframe').locator('canvas').first();
                await canvas.waitFor({ state: 'visible', timeout: 30000 });
                await page.waitForTimeout(5000);
                const iframe = await page.locator('#primary iframe').evaluate((frame) => ({ src: frame.src, width: frame.clientWidth, height: frame.clientHeight }));
                const click = { x: 160, y: 120, button: 'left', waitAfterMs: 1500, coordinateBasis: 'same fixed point as the original React19 TypeError trial' };
                const consoleStart = consoleMessages.length;
                const bridgeStart = await page.evaluate(() => window.__bridgeMessages.length);
                scenario = 'E10-selection-click';
                await canvas.click({ position: { x: click.x, y: click.y }, force: true, timeout: 10000 });
                await page.waitForTimeout(click.waitAfterMs);
                const bridgeMessages = await page.evaluate((start) => window.__bridgeMessages.slice(start), bridgeStart);
                const errors = consoleMessages.slice(consoleStart).filter((entry) => entry.type === 'error' || entry.type === 'pageerror');
                const unapproved = errors.filter((entry) => !intendedHubErrorSignatures.has(hubErrorSignature(entry)));
                e10Record = { variant, version: version.name, framework: version.framework || 'Vite', clickAttempted: true, click, iframe, bridgeMessages, errors, unapprovedSignatures: unapproved.map(hubErrorSignature) };
                e10Reports.push(e10Record);
                rows.push({ id: 'E10', variant, version: version.name, status: unapproved.length ? 'FAIL' : 'PASS', detail: JSON.stringify({ click, iframe, bridgeMessages, errors, unapprovedSignatures: e10Record.unapprovedSignatures }) });
            } catch (error) {
                e10Record = { variant, version: version.name, framework: version.framework || 'Vite', clickAttempted: false, reason: error.message, errors: consoleMessages.filter((entry) => entry.scenario === 'E10-selection-click' && (entry.type === 'error' || entry.type === 'pageerror')) };
                e10Reports.push(e10Record);
                rows.push({ id: 'E10', variant, version: version.name, status: 'SKIP', detail: 'Primary canvas not ready for the same E10 click: ' + error.message + '; frame errors=' + JSON.stringify(e10Record.errors) });
            }
            scenario = 'mount';
            await page.frameLocator('#primary iframe').locator('canvas').first().waitFor({ state: 'visible', timeout: 120000 });
            await page.frameLocator('#secondary iframe').locator('canvas').first().waitFor({ state: 'visible', timeout: 120000 });
            if (version.react.startsWith('19.')) {
                await page.locator('#defaults-only iframe').waitFor({ state: 'attached', timeout: 30000 });
                if (variant === 'candidate') {
                    await page.frameLocator('#defaults-only iframe').locator('canvas').first().waitFor({ state: 'visible', timeout: 120000 });
                }
            }
            const initial = await page.evaluate(() => ({
                frames: [...document.querySelectorAll('#primary iframe, #secondary iframe')].map((frame) => frame.src),
                listeners: window.__listenerSet.size,
                connections: window.__connections.length,
            }));
            assert.equal(initial.frames.length, 2);
            if (version.react.startsWith('19.')) {
                const defaults = await page.evaluate(() => {
                    const frame = document.querySelector('#defaults-only iframe');
                    const container = document.querySelector('#defaults-only .graphistry-container');
                    const url = new URL(frame.src, window.location.href);
                    return {
                        origin: url.origin,
                        pathname: url.pathname,
                        play: url.searchParams.get('play'),
                        info: url.searchParams.get('info'),
                        menu: url.searchParams.get('menu'),
                        splashAfter: url.searchParams.get('splashAfter'),
                        containerClass: container.className,
                        iframeClass: frame.className,
                        allowFullScreen: frame.allowFullscreen,
                    };
                });
                const expectedDefaults = {
                    origin: 'https://hub.graphistry.com',
                    pathname: '/graph/graph.html',
                    play: '5000',
                    info: 'true',
                    menu: 'true',
                    splashAfter: 'false',
                    containerClass: 'graphistry-container',
                    iframeClass: 'graphistry-iframe',
                    allowFullScreen: true,
                };
                const matched = JSON.stringify(defaults) === JSON.stringify(expectedDefaults);
                rows.push({
                    id: 'E8', variant, version: version.name, status: matched ? 'PASS' : 'FAIL',
                    detail: `Omitted-prop React 19 live defaults ${matched ? 'match' : 'differ'}: ${JSON.stringify(defaults)}.`,
                });
            }
            rows.push({ id: 'E1', variant, version: version.name, status: 'PASS', detail: `Mounted two live <Graphistry> instances; connected=${initial.connections}; URLs=${JSON.stringify(initial.frames)}.` });
            rows.push({ id: 'E7', variant, version: version.name, status: initial.frames[0].includes('Miserables') && initial.frames[1].includes('Twitter') ? 'PASS' : 'FAIL', detail: `Two distinct live frames loaded on one React page: ${JSON.stringify(initial.frames)}.` });

            scenario = 'E3-unmount';
            const beforeUnmount = await page.evaluate(() => window.__listenerSet.size);
            await page.locator('#unmount-secondary').click();
            await page.waitForTimeout(1000);
            const afterUnmount = await page.evaluate(() => window.__listenerSet.size);
            rows.push({ id: 'E3', variant, version: version.name, status: afterUnmount < beforeUnmount ? 'PASS' : 'FAIL', detail: `Removed the secondary Graphistry component; message listener count ${beforeUnmount} -> ${afterUnmount}.` });

            scenario = 'E6-special-props';
            try {
                await page.locator('#special').click();
                await page.waitForFunction(() => {
                    const url = new URL(document.querySelector('#primary iframe').src);
                    return url.searchParams.get('workbook') === 'w & 1' && url.searchParams.get('session') === 's?#' && url.searchParams.get('controls') === 'a#b & c';
                }, undefined, { timeout: 10000 });
                const specialUrl = await page.locator('#primary iframe').getAttribute('src');
                rows.push({ id: 'E6', variant, version: version.name, status: 'PASS', detail: `workbook/session/controls round-trip through URLSearchParams without injection: ${specialUrl}.` });
            } catch (error) { rows.push({ id: 'E6', variant, version: version.name, status: 'FAIL', detail: error.message }); }

            scenario = 'A4-play-prop';
            try {
                await page.locator('#play').click();
                await page.waitForFunction(() => new URL(document.querySelector('#primary iframe').src).searchParams.get('play') === 'true', undefined, { timeout: 10000 });
                rows.push({ id: 'A4', variant, version: version.name, status: 'PASS', detail: 'Changed the live React play prop; the embed URL updated to play=true.' });
            } catch (error) { rows.push({ id: 'A4', variant, version: version.name, status: 'FAIL', detail: error.message }); }

            scenario = 'E2-rapid-background';
            const initialListenerCount = initial.listeners;
            await page.locator('#quick').click();
            await page.waitForTimeout(1500);
            rows.push({ id: 'E2', variant, version: version.name, status: hostPageErrors().length ? 'FAIL' : 'PASS', detail: `Applied two rapid backgroundColor prop changes; host-app page errors=${hostPageErrors().length}; iframe page errors are retained in console evidence.` });

            scenario = 'E4-dataset-switch';
            try {
                await page.locator('#switch').click();
                await page.waitForFunction(() => new URL(document.querySelector('#primary iframe').src).searchParams.get('dataset') === 'Twitter', undefined, { timeout: 10000 });
                rows.push({ id: 'E4', variant, version: version.name, status: 'PASS', detail: 'Changed the mounted component dataset prop from Miserables to Twitter; iframe followed the prop.' });
            } catch (error) { rows.push({ id: 'E4', variant, version: version.name, status: 'FAIL', detail: error.message }); }

            scenario = 'E5-toggle-panel';
            await page.locator('#panel').click();
            await page.waitForTimeout(800);
            rows.push({ id: 'E5', variant, version: version.name, status: hostPageErrors().length ? 'FAIL' : 'PASS', detail: `Set togglePanel to scene then false; host-app page errors=${hostPageErrors().length}; iframe page errors are retained in console evidence.` });
        } catch (error) {
            const baselineCanvasUnavailable = variant === 'legacy' && error.message.includes('contentFrame().locator(\'canvas\')') && error.message.includes('Timeout');
            rows.push({ id: 'E-live', variant, version: version.name, status: baselineCanvasUnavailable ? 'SKIP' : 'FAIL', detail: baselineCanvasUnavailable ? `Published baseline ${baselineVersion} did not expose both hub canvases before the browser timeout; remaining rows are skipped for this app.` : error.message });
        } finally {
            await writeFile(join(output, `${variant}-${version.name}-console.json`), `${JSON.stringify(consoleMessages, null, 2)}\n`);
            const groupedHubErrors = {};
            for (const entry of consoleMessages.filter((item) => item.frame === 'hub' && (item.type === 'error' || item.type === 'pageerror'))) {
                groupedHubErrors[entry.scenario] ||= {};
                const signature = hubErrorSignature(entry);
                groupedHubErrors[entry.scenario][signature] = (groupedHubErrors[entry.scenario][signature] || 0) + 1;
            }
            const appReady = rows.some((entry) => entry.id === 'E1' && entry.variant === variant && entry.version === version.name && entry.status === 'PASS');
            hubErrorReports.push({ variant, version: version.name, framework: version.framework || 'Vite', appReady, scenarios: groupedHubErrors });
            await browser.close();
            await new Promise((resolve) => host.server.close(resolve));
        }
    }
}

const hubErrorComparisons = [];
for (const version of selectedVersions) {
    const candidateReport = hubErrorReports.find((report) => report.variant === 'candidate' && report.version === version.name);
    const baselineReport = hubErrorReports.find((report) => report.variant === 'legacy' && report.version === version.name);
    for (const scenario of ['E9-selection-update', 'E10-selection-click', 'mount', 'E3-unmount', 'E6-special-props', 'A4-play-prop', 'E2-rapid-background', 'E4-dataset-switch', 'E5-toggle-panel']) {
        const candidateCounts = candidateReport?.scenarios[scenario] || {};
        const baselineCounts = baselineReport?.scenarios[scenario] || {};
        const candidateEvents = Object.values(candidateCounts).reduce((sum, count) => sum + count, 0);
        const baselineEvents = Object.values(baselineCounts).reduce((sum, count) => sum + count, 0);
        const selectionGateComparable = scenario === 'E9-selection-update' && expectedSelectionGateSignature
            && candidateCounts[expectedSelectionGateSignature] > 0 && baselineCounts[expectedSelectionGateSignature] > 0;
        const comparable = scenario === 'E9-selection-update' ? Boolean(selectionGateComparable) : candidateReport?.appReady && baselineReport?.appReady;
        const candidateOnly = comparable ? Object.entries(candidateCounts).flatMap(([signature, count]) => {
            const additional = Math.max(0, count - (baselineCounts[signature] || 0));
            return additional > 0 && !intendedHubErrorSignatures.has(signature) ? [{ signature, count: additional }] : [];
        }) : [];
        const status = scenario === 'E9-selection-update' ? (comparable && candidateOnly.length === 0 ? 'PASS' : 'FAIL') : scenario === 'E10-selection-click' ? (!comparable ? 'SKIP' : candidateOnly.length ? 'FAIL' : 'PASS') : !comparable ? 'SKIP' : candidateOnly.length ? 'FAIL' : 'PASS';
        const detail = `Hub-frame errors by scenario ${scenario}: candidate ${candidateEvents} events/${Object.keys(candidateCounts).length} signatures; baseline ${baselineEvents} events/${Object.keys(baselineCounts).length} signatures; unapproved candidate-only signatures=${candidateOnly.length}${candidateOnly.length ? ` (${JSON.stringify(candidateOnly).slice(0, 700)})` : ''}.`;
        hubErrorComparisons.push({ version: version.name, framework: version.framework || 'Vite', scenario, status, candidateEvents, candidateSignatures: Object.keys(candidateCounts).length, baselineEvents, baselineSignatures: Object.keys(baselineCounts).length, candidateOnly, comparable });
        rows.push({ id: `hub-errors.${version.name}.${scenario}`, variant: 'comparison', version: version.name, status, detail });
    }
}

for (const version of selectedVersions) {
    const candidateClick = e10Reports.find((report) => report.variant === 'candidate' && report.version === version.name);
    const baselineClick = e10Reports.find((report) => report.variant === 'legacy' && report.version === version.name);
    const comparable = candidateClick?.clickAttempted && baselineClick?.clickAttempted;
    const baselineSignatures = baselineClick?.unapprovedSignatures || [];
    const candidateOnly = comparable ? (candidateClick?.unapprovedSignatures || []).filter((signature) => !baselineSignatures.includes(signature)) : [];
    const status = !comparable ? 'SKIP' : candidateOnly.length ? 'FAIL' : 'PASS';
    rows.push({ id: 'E10.compare.' + version.name, variant: 'comparison', version: version.name, status, detail: !comparable
        ? 'Same-click comparison unavailable: candidate=' + (candidateClick?.clickAttempted ? 'clicked' : candidateClick?.reason || 'missing') + '; ' + baselineVersion + '=' + (baselineClick?.clickAttempted ? 'clicked' : baselineClick?.reason || 'missing') + '.'
        : 'Same fixed canvas point (160,120) compared candidate and ' + baselineVersion + '; unapproved candidate-only error signatures=' + candidateOnly.length + '; candidate errors=' + candidateClick.errors.length + '; baseline errors=' + baselineClick.errors.length + '.' });
}
const candidate17Click = e10Reports.find((report) => report.variant === 'candidate' && report.version === 'react17');
const candidate18Click = e10Reports.find((report) => report.variant === 'candidate' && report.version === 'react18-strict');
const candidate19Click = e10Reports.find((report) => report.variant === 'candidate' && report.version === 'react19');
const candidateReferenceReady = candidate17Click?.clickAttempted && candidate18Click?.clickAttempted;
const candidateReferenceSignatures = [...(candidate17Click?.unapprovedSignatures || []), ...(candidate18Click?.unapprovedSignatures || [])];
const candidate19Only = candidate19Click?.clickAttempted && candidateReferenceReady
    ? (candidate19Click.unapprovedSignatures || []).filter((signature) => !candidateReferenceSignatures.includes(signature))
    : [];
const candidate19ComparisonStatus = !candidate19Click?.clickAttempted || !candidateReferenceReady ? 'SKIP' : candidate19Only.length ? 'FAIL' : 'PASS';
rows.push({ id: 'E10.candidate-react19-vs-17-18', variant: 'comparison', version: 'react19', status: candidate19ComparisonStatus, detail: !candidate19Click?.clickAttempted || !candidateReferenceReady
    ? 'Candidate React19 and candidate React17/18 did not all reach the same click; readiness is recorded in the E10 rows.'
    : 'Candidate React19 compared with candidate React17/18 using the same fixed canvas point (160,120); React19-only unapproved signatures=' + candidate19Only.length + '; React17/18 signatures=' + candidateReferenceSignatures.length + '.' });

for (const entry of rows) {
    if (entry.variant === 'legacy' && entry.status === 'FAIL' && ['E2', 'E3', 'E5', 'E6', 'E8'].includes(entry.id)) {
        entry.status = 'EXPECTED FAILURE';
    }
    if (entry.variant === 'candidate' && entry.status === 'SKIP' && /^E(?:[1-9]|10)$/.test(entry.id)) {
        entry.status = 'FAIL';
        entry.detail = `Candidate ${entry.id} is required in the React live matrix but was skipped. ${entry.detail}`;
    }
}

const matrix = ['| Row | Version | Candidate | Published baseline |', '|---|---|---|---|'];
for (const id of ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10', 'A4']) {
    for (const version of selectedVersions) {
        const status = (variant) => rows.find((entry) => entry.id === id && entry.variant === variant && entry.version === version.name)?.status || 'NOT RUN';
        matrix.push(`| ${id} | ${version.name} | ${status('candidate')} | ${status('legacy')} |`);
    }
}
const hubErrorMatrix = ['| Version | Scenario | Candidate events / signatures | Baseline events / signatures | Candidate-only | Status |', '|---|---|---:|---:|---:|---|', ...hubErrorComparisons.map((entry) => `| ${entry.version} (${entry.framework}) | ${entry.scenario} | ${entry.candidateEvents} / ${entry.candidateSignatures} | ${entry.baselineEvents} / ${entry.baselineSignatures} | ${entry.candidateOnly.length} | ${entry.status} |`)];
await writeFile(join(output, 'react-live-report.json'), `${JSON.stringify({ host: 'dgx-spark', target: 'https://hub.graphistry.com', account: false, uploads: false, apps, hubErrorReports, hubErrorComparisons, e10Reports, rows }, null, 2)}\n`);
await writeFile(join(output, 'summary.md'), `# React live hub coverage\n\n- Candidate ${candidateVersion} and published baseline ${baselineVersion} ran in fresh Vite and CRA apps against the public hub.\n- Versions: React 17, React 18 StrictMode, React 19; CRA uses React 18 StrictMode.\n- Rows: ${rows.filter((entry) => entry.status === 'PASS').length} pass, ${rows.filter((entry) => entry.status === 'FAIL').length} fail, ${rows.filter((entry) => entry.status === 'SKIP').length} skipped.\n\n## Hub-frame error comparison\n\nCandidate-only error signatures fail unless listed in the baseline-keyed hubErrorSignatures allowlist.\n\n${hubErrorMatrix.join('\n')}\n\n## React behavior matrix\n\n${matrix.join('\n')}\n`);
if (rows.some((entry) => entry.status === 'FAIL')) process.exitCode = 1;
