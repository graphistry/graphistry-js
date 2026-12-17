import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import DefaultGraphistry, * as GraphistryNamespace from '@graphistry/client-api';
import { graphistryJS, encodeAxis, GraphistryJS } from '@graphistry/client-api';
import DefaultGraphistryReact, {
    Graphistry,
    ETLUploader,
    REACT_SETTING_NAMES,
    URL_PARAM_NAMES,
    selectionUpdates,
    subscribeLabels,
    playUpdates
} from '@graphistry/client-api-react';
import { Client } from '@graphistry/js-upload-api';
import { Client as NodeClient, GraphistryTimeoutError } from '@graphistry/node-api';
import { GraphistryApiError, GraphistryHttpError } from '@graphistry/js-upload-api';
const require = createRequire(import.meta.url);
assert.equal(typeof graphistryJS, 'function');
assert.equal(DefaultGraphistry.graphistryJS, graphistryJS);
assert.deepEqual(Object.keys(DefaultGraphistry).sort(), Object.keys(GraphistryNamespace).filter((name) => name !== 'default').sort());
assert.equal(GraphistryJS, graphistryJS);
assert.equal(typeof encodeAxis, 'function');
assert.equal(typeof Graphistry, 'object');
assert.equal(DefaultGraphistryReact.Graphistry, Graphistry);
assert.deepEqual(Object.keys(DefaultGraphistryReact).sort(), [
    'Client', 'ClientPKey', 'ETLUploader', 'Graphistry', 'REACT_SETTING_NAMES',
    'URL_PARAM_NAMES', 'playUpdates', 'selectionUpdates', 'subscribeLabels'
].sort());
assert.ok(Object.isFrozen(REACT_SETTING_NAMES));
assert.ok(REACT_SETTING_NAMES.includes('encodePointIcon'));
assert.ok(REACT_SETTING_NAMES.includes('encodePointIcons'));
assert.ok(REACT_SETTING_NAMES.includes('encodeEdgeIcon'));
assert.ok(REACT_SETTING_NAMES.includes('encodeEdgeIcons'));
assert.ok(!REACT_SETTING_NAMES.includes('apiKey'));
assert.ok(Object.isFrozen(URL_PARAM_NAMES));
assert.deepEqual(URL_PARAM_NAMES, ['play', 'info', 'menu', 'splashAfter', 'dataset', 'type', 'controls', 'session', 'workbook']);
assert.equal(typeof Client, 'function');
assert.equal(typeof NodeClient, 'function');
assert.equal(typeof GraphistryApiError, 'function');
assert.equal(typeof GraphistryHttpError, 'function');
assert.equal(typeof GraphistryTimeoutError, 'function');
assert.equal(new NodeClient('', '').version, require('@graphistry/node-api/package.json').version);
const client = await import('@graphistry/client-api/dist/index.full.esm.min.js');
assert.equal(typeof client.encodeAxis, 'function');
const deepClient = await import('@graphistry/client-api/dist/index.full.esm');
assert.equal(typeof deepClient.encodeAxis, 'function');
console.log('packed ESM imports PASS');
