#!/usr/bin/env node
import assert from 'node:assert/strict';
import { existsSync, readFileSync, realpathSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createFakeWindow, FakeFrame, FakeIframe } from '../client-api/test/support/FakeFrame.mjs';

const requiredPaths = [
    'A5_LEGACY_API',
    'A5_CANDIDATE_API',
    'A5_LEGACY_REACT',
    'A5_CANDIDATE_REACT',
    'A5_REACT_NODE_MODULES',
];
for (const key of requiredPaths) {
    if (!process.env[key]) throw new Error(`Set ${key} to the extracted baseline or candidate build path.`);
}

const discover = process.env.A5_DISCOVER === '1';
if (process.env.A5_REQUIRE_STRICT_REPORT === '1') {
    assert.equal(discover, false, 'release differential producer cannot run in discovery mode');
}
const baselineVersion = process.env.BASELINE_VERSION;
const candidateVersion = process.env.CANDIDATE_VERSION || 'unknown';
if (!baselineVersion) throw new Error('Set BASELINE_VERSION to the resolved published baseline.');
const allowlistPath = resolve(dirname(fileURLToPath(import.meta.url)), 'intended-diffs.json');
const allowlist = JSON.parse(readFileSync(allowlistPath, 'utf8'));
const baselineAllowlist = allowlist.baselines?.[baselineVersion]
    || (allowlist.baseline === baselineVersion ? allowlist : undefined);
const expectedFixes = Object.fromEntries((baselineAllowlist?.entries || []).map(({ id, reason }) => [id, reason]));
console.log(`Differential baseline=${baselineVersion} candidate=${candidateVersion} allowlist=${baselineAllowlist ? 'matched' : 'empty (baseline changed)'}`);

function sorted(value) {
    if (value === undefined) return { __a5Undefined: true };
    if (value === null || typeof value !== 'object') {
        if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
        return value;
    }
    if (Array.isArray(value)) return value.map(sorted);
    if (value instanceof Date) return value.toISOString();
    const result = {};
    for (const key of Object.keys(value).sort()) {
        if (typeof value[key] !== 'function') result[key] = sorted(value[key]);
    }
    return result;
}

function same(left, right) {
    return JSON.stringify(sorted(left)) === JSON.stringify(sorted(right));
}

const temporaryFiles = [];
const createdLinks = [];

async function importAsMjs(sourcePath, suffix, exports = '') {
    const source = readFileSync(sourcePath, 'utf8');
    const instrumentedPath = `${sourcePath}.${suffix}.mjs`;
    writeFileSync(instrumentedPath, `${source}\n${exports}\n`);
    temporaryFiles.push(instrumentedPath);
    return import(`${pathToFileURL(instrumentedPath).href}?a5=${Date.now()}-${Math.random()}`);
}

async function instrumentReact(sourcePath, includeGraphURL) {
    const packageDir = dirname(dirname(sourcePath));
    const nodeModules = resolve(process.env.A5_REACT_NODE_MODULES);
    const packageNodeModules = resolve(packageDir, 'node_modules');
    if (!existsSync(packageNodeModules)) {
        symlinkSync(nodeModules, packageNodeModules, 'dir');
        createdLinks.push(packageNodeModules);
    }
    const exports = includeGraphURL
        ? 'export { propsToCommands, bindings, panelNames, Graphistry as A5Graphistry };'
        : 'export { propsToCommands, bindings, panelNames };';
    // React 17 has no package exports map, while React 18 exports the extensionless subpath.
    // Resolve both supported layouts explicitly so the same comparison works across consumer versions.
    const reactManifest = JSON.parse(readFileSync(resolve(nodeModules, 'react/package.json'), 'utf8'));
    const sourceText = readFileSync(sourcePath, 'utf8');
    const source = reactManifest.exports?.['./jsx-runtime'] ? sourceText : sourceText.replaceAll("'react/jsx-runtime'", "'react/jsx-runtime.js'").replaceAll('"react/jsx-runtime"', '"react/jsx-runtime.js"');
    assert.match(source, /function propsToCommands\s*\(/, `propsToCommands missing in ${sourcePath}`);
    assert.match(source, /\bbindings\b/, `bindings missing in ${sourcePath}`);
    if (includeGraphURL) assert.match(source, /export \{[^}]*\bGraphistry\b/, `Graphistry component export missing in ${sourcePath}`);
    const instrumentedPath = `${sourcePath}.a5-instrumented.mjs`;
    writeFileSync(instrumentedPath, `${source}\n${exports}\n`);
    temporaryFiles.push(instrumentedPath);
    return import(`${pathToFileURL(instrumentedPath).href}?a5=${Date.now()}-${Math.random()}`);
}

function renderedGraphURL(module, props) {
    const nodeModules = resolve(process.env.A5_REACT_NODE_MODULES);
    const requireFromReact = createRequire(resolve(nodeModules, 'react/package.json'));
    const React = requireFromReact('react');
    const { renderToStaticMarkup } = requireFromReact('react-dom/server');
    const markup = renderToStaticMarkup(React.createElement(module.A5Graphistry, props));
    const match = markup.match(/<iframe\b[^>]*\bsrc="([^"]+)"/);
    assert.ok(match, 'Published baseline/candidate component did not render an iframe');
    return match[1].replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#x27;', "'");
}

function setClock(fn) {
    const oldNow = Date.now;
    const oldRandom = Math.random;
    Date.now = () => 1700000000123;
    Math.random = () => 0.125;
    try {
        return fn();
    } finally {
        Date.now = oldNow;
        Math.random = oldRandom;
    }
}

function recordingObservable(value) {
    return {
        subscribe(next, error, complete) {
            const observer = typeof next === 'object' && next !== null
                ? next
                : { next, error, complete };
            observer.next?.(value);
            observer.complete?.();
            return { unsubscribe() {} };
        },
    };
}

function makeFakeGraph(calls) {
    const model = (name) => ({
        _path: [name, 'workbook-a', 'view-a'],
        set(...values) {
            calls.push({ method: 'set', model: name, values: sorted(values) });
            return recordingObservable({ json: { toJSON: () => ({}) } });
        },
        call(...args) {
            calls.push({ method: 'call', model: name, args: sorted(args) });
            return recordingObservable({ json: { toJSON: () => ({}) } });
        },
        get(...args) {
            calls.push({ method: 'get', model: name, args: sorted(args) });
            return recordingObservable({ json: { toJSON: () => ({}) } });
        },
    });
    return {
        models: { view: model('view'), workbook: model('workbook') },
        updateStateWithResult: (result) => ({ result }),
    };
}

function quietConsole(fn) {
    const warnings = [];
    const errors = [];
    const original = { debug: console.debug, warn: console.warn, error: console.error };
    console.debug = () => {};
    console.warn = (...args) => warnings.push(args.map(sorted));
    console.error = (...args) => errors.push(args.map(sorted));
    try {
        return { result: fn(), warnings, errors };
    } finally {
        Object.assign(console, original);
    }
}

function errorValue(error) {
    if (!error) return null;
    const message = error.message.replace(/^(Property "[^"]+" is not a valid setting), available are:.*$/, '$1');
    return { name: error.name, message };
}

function runApiCase(api, name, args) {
    const calls = [];
    let thrown = null;
    let observableError = null;
    const observed = quietConsole(() => setClock(() => {
        try {
            const operation = api[name](...args);
            api.of(makeFakeGraph(calls)).pipe(operation).subscribe({ error: (e) => { observableError = e; } });
        } catch (e) {
            thrown = e;
        }
    }));
    return sorted({
        calls,
        thrown: errorValue(thrown),
        observableError: errorValue(observableError),
        warnings: observed.warnings,
        errors: observed.errors,
    });
}

const apiCases = {
    encodeColor: [['point', 'kind', 'categorical', ['red', 'blue']], ['edge', 'kind', 'continuous', { red: '#f00' }]],
    resetColor: [[], ['point'], ['edge']],
    encodePointColor: [['kind'], [['kind', 'categorical', ['red', 'blue']]], [['kind', 'continuous', { red: '#f00' }]]],
    resetPointColor: [[]],
    encodeEdgeColor: [['kind'], [['kind', 'categorical', ['red', 'blue']]], [['kind', 'continuous', { red: '#f00' }]]],
    resetEdgeColor: [[]],
    encodeAxis: [[{ x: 'degree', y: 'pagerank', z: 'betweenness' }]],
    encodeIcons: [['point', 'kind', { categorical: { fixed: { a: 'circle' } } }], ['edge', 'kind', { categorical: { fixed: { a: 'arrow' } } }]],
    resetIcons: [[], ['point'], ['edge']],
    encodePointIcons: [['kind'], [['kind', { categorical: { fixed: { a: 'circle' } } }]], [['kind', 'categorical', { fixed: { a: 'circle' } }]]],
    resetPointIcons: [[]],
    encodeEdgeIcons: [['kind'], [['kind', { categorical: { fixed: { a: 'arrow' } } }]], [['kind', 'categorical', { fixed: { a: 'arrow' } }]]],
    resetEdgeIcons: [[]],
    encodeSize: [['point', 'degree', { categorical: { fixed: { 1: 2 } } }], ['edge', 'weight', { continuous: { min: 1, max: 4 } }]],
    resetSize: [[], ['point'], ['edge']],
    encodePointSize: [['degree'], [['degree', { min: 1, max: 8 }]]],
    resetPointSize: [[]],
    togglePanel: ['filters', 'exclusions', 'scene', 'labels', 'layout'].flatMap((panel) => [[[panel, true]], [[panel, false]]]),
    toggleClustering: [[true], [false]],
    encodeDefaultIcons: [['point', 'kind', { categorical: { fixed: { a: 'circle' } } }], ['edge', 'kind', { categorical: { fixed: { a: 'arrow' } } }]],
    encodeDefaultPointIcons: [['kind'], [['kind', { categorical: { fixed: { a: 'circle' } } }]]],
    encodeDefaultEdgeIcons: [['kind'], [['kind', { categorical: { fixed: { a: 'arrow' } } }]]],
    encodeDefaultSize: [['point', 'degree', { min: 1, max: 8 }], ['edge', 'weight', { min: 1, max: 8 }]],
    encodeDefaultPointSize: [['degree'], [['degree', { min: 1, max: 8 }]]],
    encodeDefaultEdgeSize: [['weight'], [['weight', { min: 1, max: 8 }]]],
    encodeDefaultColor: [['point', 'kind', 'categorical', ['red', 'blue']], ['edge', 'kind', 'continuous', { red: '#f00' }]],
    encodeDefaultPointColor: [['kind'], [['kind', 'categorical', ['red', 'blue']]], [['kind', 'continuous', { red: '#f00' }]]],
    encodeDefaultEdgeColor: [['kind'], [['kind', 'categorical', ['red', 'blue']]], [['kind', 'continuous', { red: '#f00' }]]],
    toggleInspector: [[true], [false]],
    toggleTimebars: [[true], [false]],
    toggleHistograms: [[true], [false]],
    toggleToolbar: [[true], [false]],
    resetFilters: [[]],
    resetExclusions: [[]],
    updateSetting: [['background', '#112233'], ['pointSize', 3], ['neighborhoodHighlight', 'incoming'], ['neighborhoodHighlightHops', 2], ['neighbhorhoodHighlight', 'both'], ['neighbhorhoodHighlightHops', 4]],
    updateZoom: [[1.75]],
};

function compare(id, before, after, differences) {
    if (same(before, after)) return;
    const expectedFix = expectedFixes[id] || null;
    differences.push({ id, expectedFix, before: sorted(before), after: sorted(after) });
}

function propValue(binding) {
    const { name, jsCommand } = binding;
    if (jsCommand === 'togglePanel') return ['filters', true];
    if (jsCommand === 'tickClustering') return 25;
    if (jsCommand === 'addFilters') return ['point:degree > 0'];
    if (jsCommand === 'addFilter') return 'point:degree > 0';
    if (jsCommand === 'addExclusions') return ['point:degree = 0'];
    if (jsCommand === 'addExclusion') return 'point:degree = 0';
    if (jsCommand === 'toggleInspector' || jsCommand === 'toggleTimebars' || jsCommand === 'toggleHistograms') return true;
    if (name === 'encodeAxis') return { x: 'degree', y: 'pagerank' };
    if (name === 'encodePointSize') return ['degree', { min: 1, max: 8 }];
    if (name === 'encodePointColor' || name === 'encodeEdgeColor') return ['kind', 'categorical', ['red', 'blue']];
    if (name === 'encodePointIcons' || name === 'encodePointIcon') return ['kind', { categorical: { fixed: { a: 'circle' } } }];
    if (name === 'encodeEdgeIcons' || name === 'encodeEdgeIcon') return ['kind', { categorical: { fixed: { a: 'arrow' } } }];
    if (name === 'filters') return ['point:degree > 0'];
    if (name === 'exclusions') return ['point:degree = 0'];
    if (name === 'filter') return 'point:degree > 0';
    if (name === 'exclusion') return 'point:degree = 0';
    if (name === 'neighborhoodHighlight') return 'incoming';
    if (name === 'backgroundColor' || name === 'labelColor' || name === 'labelBackground') return '#123456';
    if (/^(show|prune|linLog|locked|strong|dissuade)/.test(name)) return true;
    if (name === 'setTogglePanel') return ['filters', true];
    if (name.endsWith('Opacity')) return 0.65;
    if (name === 'neighborhoodHighlightHops' || name === 'pointsOfInterestMax') return 3;
    return 4;
}

function changedValue(value) {
    if (typeof value === 'boolean') return !value;
    if (typeof value === 'number') return value + 1;
    if (typeof value === 'string') return `${value}-changed`;
    if (Array.isArray(value)) return [...value, 'changed'];
    return { ...value, changed: true };
}

function runProps(react, props, prevState) {
    const calls = [];
    let thrown = null;
    let observableError = null;
    let commandKeys = [];
    const observed = quietConsole(() => setClock(() => {
        try {
            const commands = react.propsToCommands({
                g: makeFakeGraph(calls),
                props,
                prevState,
                axesMap: new Map(),
                tolerateLoadErrors: false,
            });
            commandKeys = Object.keys(commands).sort();
            // tickClustering intentionally delays its second Falcor write. Its public
            // operator is covered by the client API fixture; here compare the React
            // prop-to-command mapping without introducing wall-clock scheduling.
            for (const key of commandKeys) {
                if (key !== 'ticks') commands[key].subscribe({ error: (e) => { observableError = e; } });
            }
        } catch (e) {
            thrown = e;
        }
    }));
    return sorted({ commandKeys, calls, thrown: errorValue(thrown), observableError: errorValue(observableError), warnings: observed.warnings, errors: observed.errors });
}

function wireMessages(frame, start = 0) {
    return frame.received.slice(start).map(({ data, targetOrigin }) => ({
        type: data.type,
        path: data.path ?? null,
        options: sorted(data.options ?? null),
        targetOrigin,
    }));
}

async function waitFor(predicate, label) {
    const deadline = Date.now() + 2000;
    while (!predicate()) {
        if (Date.now() > deadline) throw new Error(`wire trace timed out waiting for ${label}`);
        await new Promise((resolve) => setTimeout(resolve, 2));
    }
}

async function runWireTrace(api) {
    const saved = { debug: console.debug, info: console.info, log: console.log };
    console.debug = () => {};
    console.info = () => {};
    console.log = () => {};
    try {
        globalThis.window = createFakeWindow().window;
        const frame = new FakeFrame({ workbook: 'w-wire-trace', view: 'v-wire-trace' });
        const iframe = new FakeIframe(frame);
        const states = [];
        const graphSubscription = api.graphistryJS(iframe).subscribe({
            next: (state) => states.push(state),
            error: (error) => { throw error; },
        });
        await waitFor(() => states.length > 0, 'init');
        const graph = states.at(-1);
        const sessionMessages = wireMessages(frame);

        const selectionStart = frame.received.length;
        const selectionValues = [];
        const basic = api.selectionUpdates(graph, { withColumns: false, pageSize: 2 })
            .subscribe((value) => selectionValues.push({ subscriber: 'basic', value: sorted(value) }));
        await waitFor(() => frame.subscriptions['.selection.labels'] === 1, 'basic selection subscription');
        const detailed = api.selectionUpdates(graph.clone(), { withColumns: true, pageSize: 5 })
            .subscribe((value) => selectionValues.push({ subscriber: 'detailed', value: sorted(value) }));
        await waitFor(() => frame.countForOptions('subscribe', '.selection.labels', { pageSize: 5, withColumns: true }) > 0,
            'selection option update');
        frame.selection([1, 2, 3, 4, 5, 6], ['e1', 'e2', 'e3'], { point: ['name'] });
        await waitFor(() => selectionValues.length >= 2, 'selection values');
        basic.unsubscribe();
        detailed.unsubscribe();
        const selectionMessages = wireMessages(frame, selectionStart);

        const labelsStart = frame.received.length;
        const labelValues = [];
        const labelSubscription = api.labelUpdates(graph).subscribe((events) => {
            events.subscribe((event) => labelValues.push(sorted(event)));
        });
        const playValues = [];
        const playSubscription = api.playUpdates(graph.clone()).subscribe((value) => playValues.push(sorted(value)));
        await waitFor(() => frame.subscriptions['.labels'] > 0, 'labels/play subscription');
        frame.labels([{ id: 'label-a', tag: 'start' }], true);
        frame.labels([{ id: 'label-a', tag: 'finish' }], false);
        await waitFor(() => labelValues.length > 0 && playValues.length > 0, 'labels and play values');
        labelSubscription.unsubscribe();
        playSubscription.unsubscribe();
        const labelsPlayMessages = wireMessages(frame, labelsStart);
        graphSubscription.unsubscribe();
        return sorted({
            session: { messages: sessionMessages, stateCount: states.length },
            selection: { messages: selectionMessages, values: selectionValues },
            labelsPlay: { messages: labelsPlayMessages, labels: labelValues, play: playValues },
        });
    } finally {
        Object.assign(console, saved);
    }
}

async function main() {
    const legacyApiPath = resolve(process.env.A5_LEGACY_API);
    const candidateApiPath = resolve(process.env.A5_CANDIDATE_API);
    const legacyReactPath = resolve(process.env.A5_LEGACY_REACT);
    const candidateReactPath = resolve(process.env.A5_CANDIDATE_REACT);
    const [legacyApi, candidateApi] = await Promise.all([
        importAsMjs(legacyApiPath, 'a5'),
        importAsMjs(candidateApiPath, 'a5'),
    ]);
    const [legacyReact, candidateReact] = await Promise.all([
        instrumentReact(legacyReactPath, true),
        instrumentReact(candidateReactPath, true),
    ]);
    const differences = [];

    const legacyWire = await runWireTrace(legacyApi);
    const candidateWire = await runWireTrace(candidateApi);
    const wireComparisonIds = {
        session: 'wire.session-target-origin',
        selection: 'wire.selection-options-merge',
        labelsPlay: 'wire.labels-play-shared-subscription',
    };
    for (const [scenario, id] of Object.entries(wireComparisonIds)) {
        compare(id, legacyWire[scenario], candidateWire[scenario], differences);
    }

    const operationNames = (api) => Object.keys(api)
        .filter((name) => /^(encode|reset|toggle)/.test(name) || name === 'updateSetting' || name === 'updateZoom')
        .sort();
    const legacyOperations = operationNames(legacyApi);
    const candidateOperations = operationNames(candidateApi);
    compare('api.operation-inventory', legacyOperations, candidateOperations, differences);
    assert.deepEqual(Object.keys(apiCases).sort(), candidateOperations, 'Every encode/reset/toggle/updateSetting/updateZoom export must have an explicit fixture.');
    assert.deepEqual(Object.keys(apiCases).sort(), legacyOperations, 'The baseline API inventory must have an explicit fixture.');
    for (const name of candidateOperations) {
        for (let i = 0; i < apiCases[name].length; i++) {
            const id = `api.${name}.${i + 1}`;
            compare(id, runApiCase(legacyApi, name, apiCases[name][i]), runApiCase(candidateApi, name, apiCases[name][i]), differences);
        }
    }

    const signature = (react) => react.bindings.map(({ name, nameDefault, jsName, jsCommand }) => ({ name, nameDefault, jsName, jsCommand }));
    compare('react.binding-inventory', signature(legacyReact), signature(candidateReact), differences);
    const legacyReactBindingNames = signature(legacyReact).map((x) => x.name);
    const candidateReactBindingNames = signature(candidateReact).map((x) => x.name);
    const deprecatedNeighborhoodAliases = ['neighbhorhoodHighlight', 'neighbhorhoodHighlightHops'];
    const requiredLegacyBindingNames = legacyReactBindingNames.filter((name) => !deprecatedNeighborhoodAliases.includes(name));
    for (const name of requiredLegacyBindingNames) {
        assert.ok(candidateReactBindingNames.includes(name), `Baseline binding ${name} must remain supported.`);
    }
    for (const [singular, plural] of [['encodePointIcon', 'encodePointIcons'], ['encodeEdgeIcon', 'encodeEdgeIcons']]) {
        assert.deepEqual(runProps(candidateReact, { [singular]: ['kind'] }, {}).commandKeys, [singular], `${singular} prop maps to a command`);
        assert.deepEqual(runProps(candidateReact, { [plural]: ['kind'] }, {}).commandKeys, [plural], `${plural} prop maps to a command`);
        assert.deepEqual(runProps(candidateReact, { [singular]: ['canonical'], [plural]: ['alias'] }, {}).commandKeys, [singular], `${singular} takes precedence when both aliases are present`);
    }
    for (const binding of candidateReact.bindings) {
        const value = propValue(binding);
        const first = {
            mount: runProps(legacyReact, { [binding.name]: value }, {}),
            update: runProps(legacyReact, { [binding.name]: changedValue(value) }, { [binding.name]: value }),
        };
        const second = {
            mount: runProps(candidateReact, { [binding.name]: value }, {}),
            update: runProps(candidateReact, { [binding.name]: changedValue(value) }, { [binding.name]: value }),
        };
        compare(`react.binding.${binding.name}`, first, second, differences);
    }

    const panelNames = ['filters', 'exclusions', 'scene', 'labels', 'layout'];
    const panelTransitions = [];
    for (const previous of [undefined, ...panelNames]) {
        for (const next of [undefined, false, ...panelNames, 'unknown']) {
            panelTransitions.push([previous, next]);
        }
    }
    for (const [previous, next] of panelTransitions) {
        const before = runProps(legacyReact, { togglePanel: next }, { togglePanel: previous });
        const after = runProps(candidateReact, { togglePanel: next }, { togglePanel: previous });
        compare(`react.togglePanel.${String(previous)}-to-${String(next)}`, before, after, differences);
    }

    const urlCases = {
        plain: {
            graphistryHost: 'https://hub.graphistry.com', play: 3, showInfo: true, showMenu: false,
            showSplashScreen: true, dataset: 'Miserables', type: 'vgraph', controls: 'abc',
            session: 's1', workbook: 'w1', queryParamExtra: { bg: 'white', maxZoom: 10 },
        },
        omitted: {
            graphistryHost: 'https://hub.graphistry.com', play: false, showInfo: false, showMenu: true,
            showSplashScreen: false, dataset: 'Twitter',
        },
        special: {
            graphistryHost: 'https://hub.graphistry.com', play: 1, showInfo: true, showMenu: true,
            showSplashScreen: false, dataset: 'Miserables & friends', type: 'vgraph&play=0',
            controls: 'a#b', session: 's&x=1', workbook: 'w 1', queryParamExtra: { 'x y': 'a&b', quote: '"' },
        },
        unusualPlay: {
            graphistryHost: '', play: undefined, showInfo: undefined, showMenu: true,
            showSplashScreen: undefined, dataset: 'a/b', type: '', controls: '', session: '', workbook: '',
        },
    };
    for (const [name, props] of Object.entries(urlCases)) {
        const oldUrl = renderedGraphURL(legacyReact, props);
        const newUrl = renderedGraphURL(candidateReact, props);
        compare(`react.graphURL.${name}`, oldUrl, newUrl, differences);
        if (name !== 'special') assert.equal(oldUrl, newUrl, `Plain URL changed for ${name}.`);
    }

    const unapproved = differences.filter((difference) => !difference.expectedFix);
    const missingExpected = Object.keys(expectedFixes).filter((id) => !differences.some((d) => d.id === id));
    const report = {
        baselineVersion, candidateVersion,
        mode: discover ? 'discover' : 'strict',
        source: {
            legacyClientApi: legacyApiPath,
            candidateClientApi: candidateApiPath,
            legacyReact: legacyReactPath,
            candidateReact: candidateReactPath,
        },
        coverage: {
            clientApiOperations: candidateOperations,
            reactBindings: candidateReact.bindings.map((b) => b.name),
        panelTransitions: panelTransitions.map(([a, b]) => `${String(a)}->${String(b)}`),
            graphURLCases: Object.keys(urlCases),
            wireScenarios: ['session', 'selection', 'labelsPlay'],
        },
        differences,
        unapproved,
        missingExpected,
    };
    const serializedReport = `${JSON.stringify(report, null, 2)}\n`;
    console.log(serializedReport);
    if (process.env.A5_REPORT_PATH) writeFileSync(process.env.A5_REPORT_PATH, serializedReport);
    if (!discover) {
        assert.equal(unapproved.length, 0, `Unmapped baseline→candidate differences: ${unapproved.map((d) => d.id).join(', ')}`);
        assert.equal(missingExpected.length, 0, `Expected baseline-specific differences not observed: ${missingExpected.join(', ')}`);
    }
}

try {
    await main();
} finally {
    for (const file of temporaryFiles) {
        try { unlinkSync(file); } catch {}
    }
    for (const link of createdLinks) {
        try { unlinkSync(link); } catch {}
    }
}
