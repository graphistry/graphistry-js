# Graphistry JavaScript upload API

Environment-neutral core library used by the browser and Node clients. For direct use, see `@graphistry/client-api` (browser embed), `@graphistry/client-api-react` (React), and `@graphistry/node-api` (Node uploads).

## Server-side Cypher queries

Use either authenticated client to send a Cypher string to the dataset GFQL endpoint. The string is sent unchanged; parsing and validation happen on the server.

```js
import { Client } from '@graphistry/js-upload-api';

const client = new Client('username', 'password');
const result = await client.gfql('dataset-id', 'MATCH (n) RETURN n');
```

The optional `format` accepts `json` (default), `csv`, or `parquet`. JSON results are parsed; CSV and Parquet results are returned as the server's archive bytes in an `ArrayBuffer`. `requestOptions` supports the same abort signal and timeout controls as other client requests. The endpoint does not currently accept a separate Cypher `params` field.
