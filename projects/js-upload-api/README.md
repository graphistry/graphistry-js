# Graphistry JavaScript upload API

Environment-neutral core library used by Graphistry's Node and browser packages. For application code, see `@graphistry/client-api` (browser embeds), `@graphistry/client-api-react` (React), and `@graphistry/node-api` (trusted Node uploads).

Upgrading from an earlier major release? The [upgrade guide](https://github.com/graphistry/graphistry-js/blob/master/CHANGELOG.md#breaking-changes-60) covers `GraphistryHttpError` upload rejections and `GraphistryAuthError` from `fetchToken()`.

## Server-side Cypher queries

Use either authenticated client to send a Cypher string to the dataset GFQL endpoint. The string is sent unchanged; parsing and validation happen on the server.

```js
// docs-example: gfql-cypher
import { Client } from '@graphistry/js-upload-api';

async function queryDataset() {
  const client = new Client('username', 'password');
  return await client.gfql('dataset-id', 'MATCH (n) RETURN n', { format: 'json' });
}
void queryDataset;
```

The optional `format` accepts `json` (default), `csv`, or `parquet`. JSON results are parsed; CSV and Parquet results are returned as the server's archive bytes in an `ArrayBuffer`. `requestOptions` supports the same abort signal and timeout controls as other client requests. The endpoint does not currently accept a separate Cypher `params` field.

## Security

Server-side GFQL queries use the authenticated Node clients and the server validates each query; this does not authorize access to datasets beyond the user’s server permissions. Never put Graphistry credentials in browser code. Use `@graphistry/node-api` from a trusted server for credentialed uploads. See [Secure architecture](https://github.com/graphistry/graphistry-js/blob/master/docs/SECURE_ARCHITECTURE.md).
