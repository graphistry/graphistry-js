# Node API reference

For a first upload, see the [package README](https://github.com/graphistry/graphistry-js/blob/master/projects/node-api/README.md). API docs: [Node TypeDoc](https://graphistry.github.io/graphistry-js/node-tsdocs/). Payload details: [Graphistry REST API](https://hub.graphistry.com/docs/api/). Upgrading from an earlier major release: see the [upgrade guide](https://github.com/graphistry/graphistry-js/blob/master/CHANGELOG.md#breaking-changes-60) for typed upload and `fetchToken()` rejections and the Node.js 18+ requirement.

## Server, organization, and token

`Client` accepts username, password, optional organization, upload protocol, upload host, browser-facing protocol hostname, version, and request options. Defaults target HTTPS and Hub. Configure upload protocol/host and browser URL hostname separately for self-hosted deployments. Pass an organization as the third constructor argument to log into it. If a trusted service already has a JWT, create a client and call `setToken('Bearer …')`. Keep credentials in a secret manager or server environment.

`timeoutMs` and `signal` apply while waiting for response headers; body parsing after headers is not covered. Constructor request options are defaults; operation options override them where supported.

## Files and formats

Columnar JSON (one array per column) is convenient. Node files are optional and often hold node properties. Files can be reused across datasets; if only metadata or visualization settings change, create another dataset over existing file IDs.

Apache Arrow is recommended for many larger uploads:

```ts
import { tableFromArrays, tableToIPC } from 'apache-arrow';
import { EdgeFile } from '@graphistry/node-api';
const table = tableFromArrays({ s: ['a', 'b'], d: ['b', 'c'] });
const edges = new EdgeFile(tableToIPC(table, 'file'), 'arrow');
```

Row-oriented JSON uses parser options on the fourth file constructor argument:

```ts
const rows = [{ s: 'a', d: 'b' }, { s: 'b', d: 'c' }];
const edges = new EdgeFile(rows, 'json', 'edges', { parser_options: { orient: 'records' } });
```

The default JSON shape is column-oriented. See [file upload](https://hub.graphistry.com/docs/api/2/rest/files/) and [JSON upload](https://hub.graphistry.com/docs/api/2/rest/upload/data/#uploadjson2).

## Dataset configuration and privacy

Dataset configuration includes `node_encodings`, `edge_encodings`, `metadata`, and `name`. Bind node IDs and edge source/destination columns with `bindings`. Encodings support color, size, icon, badge, title, and axis, including categorical and continuous mappings. Metadata can set branding such as background, logo, and page metadata. URL options control behavior such as gravity and edge curvature.

A minimal bindings/encoding definition and URL options use separate arguments: `new Dataset(bindings, edgeFiles, nodeFiles, urlOptions)`. For example:

```ts
const dataset = new Dataset({
  node_encodings: {
    bindings: { node: 'node' },
    complex: { default: { pointColorEncoding: {
      graphType: 'point', encodingType: 'color', attribute: 'score',
      variation: 'continuous', colors: ['blue', 'yellow', 'red'],
    } } },
  },
  edge_encodings: { bindings: { source: 's', destination: 'd' } },
  name: 'example',
}, edges, nodes, { strongGravity: true, edgeCurvature: 0.5 });
```

Set privacy/visibility explicitly using options supported by the target server. Treat a private dataset ID or URL as a secret. See [colors and encodings](https://hub.graphistry.com/docs/api/2/rest/upload/colors), [complex encodings](https://hub.graphistry.com/docs/api/2/rest/upload/complex/), [metadata](https://hub.graphistry.com/docs/api/2/rest/upload/metadata/), [URL options](https://hub.graphistry.com/docs/api/1/rest/url/#urloptions), and [sharing guidance](https://github.com/graphistry/graphistry-js/blob/master/docs/ARCHITECTURE.md#sharing-and-privacy).

After upload, inspect `dataset.datasetID` and `dataset.datasetURL`. `NodeFile` and `EdgeFile` also expose uploaded file IDs.
