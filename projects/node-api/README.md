# `@graphistry/node-api`

Upload Graphistry files and datasets from a trusted Node.js service. This package is not a browser client.

```sh
npm install @graphistry/node-api
```

## Upload a dataset with request controls

```ts
// docs-example: node-upload
import {
  Client, Dataset, EdgeFile, NodeFile,
  GraphistryAbortError, GraphistryTimeoutError,
} from '@graphistry/node-api';

async function uploadDataset() {
const nodeRuntime = globalThis as typeof globalThis & {
  process: {
    env: Record<string, string | undefined>;
    once(event: string, listener: () => void): void;
  };
};
const controller = new AbortController();
nodeRuntime.process.once('SIGINT', () => controller.abort());
const client = new Client(
  nodeRuntime.process.env.GRAPHISTRY_USERNAME!,
  nodeRuntime.process.env.GRAPHISTRY_PASSWORD!,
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
} catch (error) {
  if (error instanceof GraphistryTimeoutError) console.error('Graphistry request timed out');
  else if (error instanceof GraphistryAbortError) console.error('Graphistry request was cancelled');
  else throw error;
}
}

void uploadDataset();
```

`timeoutMs` and `signal` apply to authentication and API fetches while waiting for response headers. Body parsing after headers is not covered. Constructor request options are defaults; operation-specific options can override them where the API accepts `RequestOptions`.

`@graphistry/node-api` exports `GraphistryApiError`, `GraphistryHttpError`, `GraphistryNetworkError`, `GraphistryTimeoutError`, `GraphistryAbortError`, `GraphistryResponseError`, and `GraphistryAuthError`, plus the `GraphistryErrorKind` and `RequestOptions` types. See the [Node API reference](https://graphistry.github.io/graphistry-js/node-tsdocs/).

## Security

Use a secret manager or server process environment for credentials. Do not place these values in frontend variables, browser code, URLs, or bundles. `Client` and `ClientPKey` are server-side upload classes. See [Secure architecture](https://github.com/graphistry/graphistry-js/blob/master/docs/SECURE_ARCHITECTURE.md).
