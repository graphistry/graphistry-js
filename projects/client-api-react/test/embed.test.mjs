// Unit tests for the <Graphistry> embed URL and panel toggle helpers. Run with `npm run test:unit`
// (bundles with esbuild, then runs in plain Node with assert; no test framework).
import assert from 'assert';
import PropTypes from 'prop-types';
import { graphURL, panelToggle, createGraphName, cancelReplacedClientSubscriptions, URL_PARAM_NAMES } from '../src/embed.js';
import { bindings, isFallbackAliasActive, isShadowedAlias, isShadowedIconAlias, REACT_SETTING_NAMES } from '../src/bindings.js';
import { caughtCommand } from '../src/command-error.js';
import { forkJoin, map, of } from '@graphistry/client-api';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

const base = {
    graphistryHost: 'https://hub.example', play: 5, showInfo: true, showMenu: false,
    showSplashScreen: false, dataset: 'my dataset'
};

test('plain values give the same URL as before, so iframe keys and sessions do not change', () => {
    const props = { ...base, type: 'arrow', controls: 'abc', session: 's1', workbook: 'w1', queryParamExtra: { bg: '#fff' } };
    // the URL the component built before the values were encoded
    const before = `${props.graphistryHost}/graph/graph.html?play=5000&info=true&menu=false&splashAfter=false`
        + `&dataset=${encodeURIComponent(props.dataset)}&type=arrow&controls=abc&session=s1&workbook=w1&bg=%23fff`;
    assert.strictEqual(graphURL(props), before);
});

test('a value cannot add or override query parameters', () => {
    const url = new URL(graphURL({ ...base, workbook: 'w1&session=other&cloneSession=x', controls: 'a#b', type: 'vgraph&play=0' }));
    assert.deepStrictEqual(url.searchParams.getAll('session'), []);
    assert.deepStrictEqual(url.searchParams.getAll('cloneSession'), []);
    assert.deepStrictEqual(url.searchParams.getAll('play'), ['5000']);
    assert.strictEqual(url.searchParams.get('workbook'), 'w1&session=other&cloneSession=x');
    assert.strictEqual(url.searchParams.get('controls'), 'a#b');
    assert.strictEqual(url.hash, '');
});

test('unset optional values are left out', () => {
    const url = new URL(graphURL(base));
    for (const key of ['type', 'controls', 'session', 'workbook']) {
        assert.strictEqual(url.searchParams.has(key), false, key);
    }
});

test('cancelReplacedClientSubscriptions releases work owned by a replaced client', () => {
    const oldClient = {};
    const newClient = {};
    const inFlight = new Map();
    let oldUnsubscribed = 0;
    let newUnsubscribed = 0;
    const oldSubscription = { unsubscribe() { oldUnsubscribed++; inFlight.delete(oldSubscription); } };
    const newSubscription = { unsubscribe() { newUnsubscribed++; inFlight.delete(newSubscription); } };
    inFlight.set(oldSubscription, oldClient);
    inFlight.set(newSubscription, newClient);

    cancelReplacedClientSubscriptions(inFlight, newClient);

    assert.equal(oldUnsubscribed, 1);
    assert.equal(newUnsubscribed, 0);
    assert.deepEqual([...inFlight.keys()], [newSubscription]);
});

test('graph names are unique UUID v4 IDs', () => {
    const names = Array.from({ length: 512 }, () => createGraphName());
    assert.strictEqual(new Set(names).size, names.length);
    assert.ok(names.every((name) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(name)));
});

test('togglePanel opens a named panel and closes the open one when it becomes false or unset', () => {
    const panels = ['filters', 'exclusions', 'scene', 'labels', 'layout'];
    assert.deepStrictEqual(panelToggle(undefined, 'filters', panels), { panelName: 'filters', isEnabling: true });
    assert.deepStrictEqual(panelToggle('filters', false, panels), { panelName: 'filters', isEnabling: false });
    assert.deepStrictEqual(panelToggle('filters', 'false', panels), { panelName: 'filters', isEnabling: false });
    assert.deepStrictEqual(panelToggle('filters', undefined, panels), { panelName: 'filters', isEnabling: false });
    assert.strictEqual(panelToggle(undefined, false, panels), null);
    assert.strictEqual(panelToggle('filters', 'filters', panels), null);
    const warn = console.warn;
    console.warn = () => {};
    try {
        assert.strictEqual(panelToggle(undefined, 'nope', panels), null);
    } finally {
        console.warn = warn;
    }
});

test('public React setting and URL parameter name lists are frozen and match their source tables', () => {
    assert.ok(Object.isFrozen(REACT_SETTING_NAMES));
    assert.ok(Object.isFrozen(URL_PARAM_NAMES));
    assert.equal(new Set(REACT_SETTING_NAMES).size, REACT_SETTING_NAMES.length, 'React setting names have no duplicates');
    assert.deepStrictEqual(REACT_SETTING_NAMES, bindings.map(({ name }) => name), 'React setting names match the binding source table 1-to-1');
    assert.equal(new Set(URL_PARAM_NAMES).size, URL_PARAM_NAMES.length, 'URL parameter names have no duplicates');
    for (const name of ['backgroundColor', 'encodePointIcon', 'encodePointIcons', 'encodeEdgeIcon', 'encodeEdgeIcons']) {
        assert.ok(REACT_SETTING_NAMES.includes(name), `${name} is public`);
    }
    for (const name of ['neighbhorhoodHighlight', 'neighbhorhoodHighlightHops']) {
        assert.ok(REACT_SETTING_NAMES.includes(name), `${name} remains available as a deprecated alias`);
        const binding = bindings.find((candidate) => candidate.name === name);
        assert.equal(binding?.jsName, name, `${name} routes through the warning-producing client-api alias`);
    }
    for (const internal of ['dataset', 'apiKey', 'onSelectionUpdate', 'defaultBackgroundColor']) {
        assert.ok(!REACT_SETTING_NAMES.includes(internal), `${internal} is excluded`);
    }
    assert.deepStrictEqual(URL_PARAM_NAMES, ['play', 'info', 'menu', 'splashAfter', 'dataset', 'type', 'controls', 'session', 'workbook']);
});

test('encodeAxis React prop validation accepts arrays, rows objects, and legacy x/y/z objects', () => {
    const validator = bindings.find((binding) => binding.name === 'encodeAxis')?.reactType;
    assert.ok(validator);
    const errors = [];
    const originalError = console.error;
    console.error = (message) => errors.push(message);
    try {
        for (const value of [
            undefined, null, [], [{ x: 'degree' }], { rows: [{ x: 'degree' }] },
            { x: 1 }, { y: 1 }, { z: 1 }, { x: 'degree', y: 'pagerank', z: 'betweenness' }
        ]) {
            PropTypes.resetWarningCache();
            PropTypes.checkPropTypes({ encodeAxis: validator }, { encodeAxis: value }, 'prop', 'Graphistry');
            assert.deepStrictEqual(errors, [], `accepted axis input ${String(value)}`);
        }
        for (const value of [{}, { axis: 'degree' }]) {
            PropTypes.resetWarningCache();
            PropTypes.checkPropTypes({ encodeAxis: validator }, { encodeAxis: value }, 'prop', 'Graphistry');
            assert.equal(errors.length, 1);
            assert.match(errors[0], /Failed prop type/);
            errors.length = 0;
        }
    } finally {
        console.error = originalError;
    }
});

test('singular and plural icon props map to the same Graphistry operators with singular precedence', () => {
    for (const [singular, plural, operator] of [
        ['encodePointIcon', 'encodePointIcons', 'encodePointIcons'],
        ['encodeEdgeIcon', 'encodeEdgeIcons', 'encodeEdgeIcons']
    ]) {
        for (const name of [singular, plural]) {
            assert.equal(bindings.find((binding) => binding.name === name)?.jsCommand, operator, `${name} maps to ${operator}`);
        }
        assert.equal(isShadowedIconAlias(plural, { [singular]: ['kind'], [plural]: ['other'] }), true,
            `${singular} wins when both names are supplied`);
        assert.equal(isShadowedIconAlias(plural, { [plural]: ['kind'] }), false,
            `${plural} remains usable on its own`);
        assert.equal(isFallbackAliasActive(singular, { [plural]: ['kind'] }), true,
            `${singular} defers reset when ${plural} remains active`);
    }
    for (const [canonical, deprecated] of [
        ['neighborhoodHighlight', 'neighbhorhoodHighlight'],
        ['neighborhoodHighlightHops', 'neighbhorhoodHighlightHops']
    ]) {
        assert.equal(isShadowedAlias(deprecated, { [canonical]: 'outgoing', [deprecated]: 'none' }), true,
            `${canonical} wins over deprecated ${deprecated}`);
        assert.equal(isShadowedAlias(deprecated, { [deprecated]: 'none' }), false,
            `deprecated ${deprecated} remains usable on its own`);
        assert.equal(isFallbackAliasActive(canonical, { [deprecated]: 'none' }), true,
            `${canonical} defers reset when deprecated ${deprecated} remains active`);
    }
});


test('synchronous operator creation errors are tolerated without dropping sibling commands', async () => {
    const logged = [];
    const originalError = console.error;
    console.error = (...args) => logged.push(args);
    let siblingApplied = false;
    const g = { updateStateWithResult: (value) => ({ ...value, tolerated: true }) };
    const result = await new Promise((resolve, reject) => forkJoin({
        invalid: caughtCommand({
            g,
            createOperator: () => { throw new TypeError('invalid axis shape'); },
            tolerateLoadErrors: true,
            msg: 'Error running GraphistryJS command',
            payload: { name: 'axes' }
        }),
        sibling: of(g).pipe(map(() => { siblingApplied = true; return 'background-applied'; }))
    }).subscribe({ next: resolve, error: reject }));
    console.error = originalError;
    assert.equal(siblingApplied, true);
    assert.equal(result.invalid.tolerated, true);
    assert.equal(result.sibling, 'background-applied');
    assert.equal(logged.length, 1);
    assert.equal(logged[0][0], 'Error running GraphistryJS command');
});

let failed = 0;
for (const { name, fn } of tests) {
    try {
        await fn();
        console.log(`ok - ${name}`);
    } catch (e) {
        failed++;
        console.log(`not ok - ${name}\n  ${(e && e.stack) || e}`);
    }
}
console.log(`# pass ${tests.length - failed}\n# fail ${failed}`);
process.exitCode = failed ? 1 : 0;
