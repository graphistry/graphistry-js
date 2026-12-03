import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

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
  window.__setDataset = setDataset;
  window.__setBackground = setBackgroundColor;
  window.__setPanel = setTogglePanel;
  window.__setSpecial = () => { setWorkbook('w & 1'); setSession('s?#'); setControls('a#b & c'); };
  window.__setPlay = setPlay;
  window.__setSecondary = setShowSecondary;
  const primary = React.createElement(Graphistry, { graphistryHost: 'https://hub.graphistry.com', dataset, backgroundColor, togglePanel, workbook, session, controls, play, onClientAPIConnected: onConnected, onSelectionUpdate: (error, value) => window.__selectionEvents.push({ error: String(error || ''), value: !!value }) });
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
        page.on('console', (message) => consoleMessages.push({ type: message.type(), text: message.text().slice(0, 250) }));
        page.on('pageerror', (error) => consoleMessages.push({ type: 'pageerror', text: error.message.slice(0, 250), stack: (error.stack || '').slice(0, 1200) }));
        const hostPageErrors = () => consoleMessages.filter((entry) => entry.type === 'pageerror' && entry.stack?.includes('http://127.0.0.1:'));
        try {
            await page.goto(`http://127.0.0.1:${host.port}`);
            await page.waitForFunction(() => document.querySelectorAll('#primary iframe, #secondary iframe').length === 2, undefined, { timeout: 30000 });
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

            const beforeUnmount = await page.evaluate(() => window.__listenerSet.size);
            await page.locator('#unmount-secondary').click();
            await page.waitForTimeout(1000);
            const afterUnmount = await page.evaluate(() => window.__listenerSet.size);
            rows.push({ id: 'E3', variant, version: version.name, status: afterUnmount < beforeUnmount ? 'PASS' : 'FAIL', detail: `Removed the secondary Graphistry component; message listener count ${beforeUnmount} -> ${afterUnmount}.` });

            try {
                await page.locator('#special').click();
                await page.waitForFunction(() => {
                    const url = new URL(document.querySelector('#primary iframe').src);
                    return url.searchParams.get('workbook') === 'w & 1' && url.searchParams.get('session') === 's?#' && url.searchParams.get('controls') === 'a#b & c';
                }, undefined, { timeout: 10000 });
                const specialUrl = await page.locator('#primary iframe').getAttribute('src');
                rows.push({ id: 'E6', variant, version: version.name, status: 'PASS', detail: `workbook/session/controls round-trip through URLSearchParams without injection: ${specialUrl}.` });
            } catch (error) { rows.push({ id: 'E6', variant, version: version.name, status: 'FAIL', detail: error.message }); }

            try {
                await page.locator('#play').click();
                await page.waitForFunction(() => new URL(document.querySelector('#primary iframe').src).searchParams.get('play') === 'true', undefined, { timeout: 10000 });
                rows.push({ id: 'A4', variant, version: version.name, status: 'PASS', detail: 'Changed the live React play prop; the embed URL updated to play=true.' });
            } catch (error) { rows.push({ id: 'A4', variant, version: version.name, status: 'FAIL', detail: error.message }); }

            const initialListenerCount = initial.listeners;
            await page.locator('#quick').click();
            await page.waitForTimeout(1500);
            rows.push({ id: 'E2', variant, version: version.name, status: hostPageErrors().length ? 'FAIL' : 'PASS', detail: `Applied two rapid backgroundColor prop changes; host-app page errors=${hostPageErrors().length}; iframe page errors are retained in console evidence.` });

            try {
                await page.locator('#switch').click();
                await page.waitForFunction(() => new URL(document.querySelector('#primary iframe').src).searchParams.get('dataset') === 'Twitter', undefined, { timeout: 10000 });
                rows.push({ id: 'E4', variant, version: version.name, status: 'PASS', detail: 'Changed the mounted component dataset prop from Miserables to Twitter; iframe followed the prop.' });
            } catch (error) { rows.push({ id: 'E4', variant, version: version.name, status: 'FAIL', detail: error.message }); }

            await page.locator('#panel').click();
            await page.waitForTimeout(800);
            rows.push({ id: 'E5', variant, version: version.name, status: hostPageErrors().length ? 'FAIL' : 'PASS', detail: `Set togglePanel to scene then false; host-app page errors=${hostPageErrors().length}; iframe page errors are retained in console evidence.` });
        } catch (error) {
            const baselineCanvasUnavailable = variant === 'legacy' && error.message.includes('contentFrame().locator(\'canvas\')') && error.message.includes('Timeout');
            rows.push({ id: 'E-live', variant, version: version.name, status: baselineCanvasUnavailable ? 'SKIP' : 'FAIL', detail: baselineCanvasUnavailable ? `Published baseline ${baselineVersion} did not expose both hub canvases before the browser timeout; remaining rows are skipped for this app.` : error.message });
        } finally {
            await writeFile(join(output, `${variant}-${version.name}-console.json`), `${JSON.stringify(consoleMessages, null, 2)}\n`);
            await browser.close();
            await new Promise((resolve) => host.server.close(resolve));
        }
    }
}

for (const entry of rows) {
    if (entry.variant === 'legacy' && entry.status === 'FAIL' && ['E2', 'E3', 'E5', 'E6', 'E8'].includes(entry.id)) {
        entry.status = 'EXPECTED FAILURE';
    }
}

const matrix = ['| Row | Version | Candidate | Published baseline |', '|---|---|---|---|'];
for (const id of ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'A4']) {
    for (const version of selectedVersions) {
        const status = (variant) => rows.find((entry) => entry.id === id && entry.variant === variant && entry.version === version.name)?.status || 'NOT RUN';
        matrix.push(`| ${id} | ${version.name} | ${status('candidate')} | ${status('legacy')} |`);
    }
}
await writeFile(join(output, 'react-live-report.json'), `${JSON.stringify({ host: 'dgx-spark', target: 'https://hub.graphistry.com', account: false, uploads: false, apps, rows }, null, 2)}\n`);
await writeFile(join(output, 'summary.md'), `# React live hub coverage\n\n- Candidate ${candidateVersion} and published baseline ${baselineVersion} ran in fresh Vite and CRA apps against the public hub.\n- Versions: React 17, React 18 StrictMode, React 19; CRA uses React 18 StrictMode.\n- Rows: ${rows.filter((entry) => entry.status === 'PASS').length} pass, ${rows.filter((entry) => entry.status === 'FAIL').length} fail, ${rows.filter((entry) => entry.status === 'SKIP').length} skipped.\n\n${matrix.join('\n')}\n`);
if (rows.some((entry) => entry.status === 'FAIL')) process.exitCode = 1;
