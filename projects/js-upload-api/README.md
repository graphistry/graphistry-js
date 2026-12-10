# Graphistry JavaScript upload API

Environment-neutral core library used by the browser and Node clients. For direct use, see `@graphistry/client-api` (browser embed), `@graphistry/client-api-react` (React), and `@graphistry/node-api` (Node uploads).

## GFQL

Import the client-side GFQL builders and strict validator from `@graphistry/js-upload-api/gfql`:

```js
import { chain, n, e_forward, gt, fromJSON } from '@graphistry/js-upload-api/gfql';

const query = chain([n({ age: gt(21) }), e_forward(), n()]);
const wireQuery = query.to_json();
const validated = fromJSON(wireQuery);
```

`fromJSON` checks ASTs against the behavior recorded for the pinned PyGraphistry decoder. The builder wire format and decoder have a known upstream mismatch for string values across all six comparison predicates (`GT`, `LT`, `GE`, `LE`, `EQ`, and `NE`): the Python decoder constructs numeric comparison classes and rejects those values. The `edge_rich` fixture demonstrates this with a nested string `EQ`; the JavaScript builder preserves its wire output, while strict `fromJSON` rejects it.

Tagged datetime, date, and time values are supported only as direct `IsIn.options` values. A JavaScript `Date` is normalized to a datetime tag with millisecond precision and `timezone: 'UTC'`; for example, `2024-01-02T03:04:05.000Z` becomes `{ type: 'datetime', value: '2024-01-02T03:04:05.000+00:00', timezone: 'UTC' }`. Temporal tags are rejected in numeric comparisons and `Between`, matching the pinned Python decoder. The committed oracle fixtures record each verified case.

`Call` validation in the JavaScript client checks AST structure and JSON-serializable parameters. PyGraphistry's decoder applies the function safelist and per-function parameter validation; its checks remain authoritative.
