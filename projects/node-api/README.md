# `@graphistry/node-api`

Upload Graphistry files and datasets from a trusted Node.js service. This package is not a browser client.

```sh
npm install @graphistry/node-api
npm install --save-dev @types/node
```

Upgrading from an earlier major release? The [upgrade guide](https://github.com/graphistry/graphistry-js/blob/master/CHANGELOG.md#breaking-changes-60) covers the Node.js 18+ requirement, `GraphistryHttpError` upload rejections, and `GraphistryAuthError` from `fetchToken()`.

## Upload a dataset with request controls

```ts
// docs-example: node-upload
import {
  Client, Dataset, EdgeFile, NodeFile,
  GraphistryAbortError, GraphistryTimeoutError,
} from '@graphistry/node-api';

async function uploadDataset() {
const controller = new AbortController();
process.once('SIGINT', () => controller.abort());
const client = new Client(
  process.env.GRAPHISTRY_USERNAME!,
  process.env.GRAPHISTRY_PASSWORD!,
  undefined, undefined, undefined, undefined, undefined,
  { timeoutMs: 30_000, signal: controller.signal },
);
const edges = new EdgeFile({ s: ['a', 'b'], d: ['b', 'c'] });
const nodes = new NodeFile({ node: ['a', 'b', 'c'] });
const dataset = new Dataset({
  node_encodings: { bindings: { node: 'node' } },
  edge_encodings: { bindings: { source: 's', destination: 'd' } },
  name: 'example',
}, edges, nodes);

try {
  await dataset.upload(client);
  await dataset.privacy(client, 'private');
  console.info('Uploaded ' + dataset.datasetID + ': ' + dataset.datasetURL);
} catch (error) {
  if (error instanceof GraphistryTimeoutError) console.error('Graphistry request timed out');
  else if (error instanceof GraphistryAbortError) console.error('Graphistry request was cancelled');
  else throw error;
}
}

void uploadDataset();
```

`timeoutMs` and `signal` apply to authentication and API fetches while waiting for response headers. Body parsing after headers is not covered. Constructor request options are defaults; operation-specific options can override them where the API accepts `RequestOptions`.

### Server-side Cypher queries

After uploading a dataset, use `Client.gfql()` or `ClientPKey.gfql()` to send a Cypher string to the dataset GFQL endpoint. The string is passed unchanged; the server parses and validates it. JSON is parsed; CSV and Parquet results are returned as archive bytes in an `ArrayBuffer`. The endpoint does not accept a separate `params` object.

```javascript
const result = await client.gfql(dataset.datasetID, 'MATCH (n) RETURN n');
```

See the [upload API query guide](https://github.com/graphistry/graphistry-js/blob/master/projects/js-upload-api/README.md#server-side-cypher-queries) for the request and response details.

`@graphistry/node-api` exports `GraphistryApiError`, `GraphistryHttpError`, `GraphistryNetworkError`, `GraphistryTimeoutError`, `GraphistryAbortError`, `GraphistryResponseError`, and `GraphistryAuthError`, plus the `GraphistryErrorKind` and `RequestOptions` types. See the [Node API reference](https://graphistry.github.io/graphistry-js/node-tsdocs/).

After upload, call `await dataset.privacy(client, 'private')` to explicitly make the dataset private; pass another supported mode only when that sharing scope is intended. See the [full Node API reference](https://github.com/graphistry/graphistry-js/blob/master/projects/node-api/REFERENCE.md) for self-hosted servers, organization login, Arrow and row JSON uploads, parser options, encodings, metadata, privacy, and REST links.

## Security

Use a secret manager or server process environment for credentials. Do not place these values in frontend variables, browser code, URLs, or bundles. `Client` and `ClientPKey` are server-side upload classes. See [Secure architecture](https://github.com/graphistry/graphistry-js/blob/master/docs/SECURE_ARCHITECTURE.md).
