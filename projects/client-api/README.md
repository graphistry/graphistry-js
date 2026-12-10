# Graphistry's JavaScript Client API

## Graphistry's client-side interactions API makes it easy for developers to interact with embedded graph visualizations.

### Installation

The JS package supports commonjs, esm, and iffe formats. See [package.json](package.json) for `dist/` folder contents.

The `rxjs` version is an unpinned peer dependency:
- The bundled versions `dist/index.{cjs,esm,iife}.min.js` keep `rxjs` as an external package
- The bundled versions `dist/index.full.{cjs,esm,iife}.min.js` include it
- Use `dist/index.full.iife.min.js` for `<script src="..."/>` tags

## Docs

selectionUpdates requires the server feature flag flag_unsafe_jsapi_export_row; without it, the server rejects the subscription and no updates arrive. All subscribers for one iframe selection path share one upstream protocol subscription, including cloned GraphistryState values. The protocol carries no options on filter or unsubscribe, so live subscriber options merge: withColumns is enabled if any subscriber requests it, and upstream pageSize is the maximum requested. Wire options use pageSize followed by withColumns; a single subscriber preserves null or zero pageSize exactly. Each subscriber receives its own page-size slice and a deep-copied columns object; subscribers that did not request columns have that property removed. A pageSize of null or 0 passes all rows through. When merged options change, the old upstream is unsubscribed before the replacement subscribe; an identical snapshot from that replacement is suppressed for existing subscribers. A newly widened subscriber may first receive the cached snapshot in its previous shape, then the replacement payload. While connected, late selection subscribers receive the current snapshot. Label protocol subscribers also share one upstream; late label subscribers receive the current labels snapshot. Play completion stays non-replaying. Registry entries are released after the last subscriber leaves, so a reused iframe can connect to a new origin; simultaneous conflicting origins are rejected.

1. To use this interactions API, call GraphistryJS with an IFrame containing a graphistry vizualization
1. See [client-api](projects/client-api/README.md) ([interactive storybook docs](https://graphistry.github.io/graphistry-js/?path=/story/graphistry-vanilla-js))
1. Refer to the Graphistry class for a list of the methods currently supported. More on the way!
1. Refer to example in GraphistryJS

`playUpdates` subscribers share the iframe's labels protocol stream. A new subscriber waits for the next simulation completion; it does not receive a completion that happened before it subscribed.

See also the [@graphistry/client-api-react React docs](../client-api-react)

## Import

The CommonJS `require` and ESM `import` conditions load separate bundles. Avoid mixing both module systems for this package in one process when class or singleton identity matters.

Depending on the module format, you may use `import`, `require`, and `window.GraphistryModule`:

```javascript
const G = GraphistryModule;
const g = G.graphistryJS(elt);
```

```javascript
import { graphistryJS } from '@graphistry/client-api';
const g = graphistryJS(elt);
```

Pass `expectedOrigin` to require the exact visualization origin. When omitted, the origin from the
first accepted iframe `init` is learned and pinned across reloads and later inits; a redirect on the
initial load is therefore trusted at its final origin, while a later navigation to another origin is
rejected. Recreate the connection when intentionally changing the iframe host. Sandboxed frames
with the opaque origin `null` use `'*'` for outbound `postMessage` targeting while validating
incoming events against `null`.

During same-origin navigation, a message queued by the previous document may be attributed to the
new document. A follow-up protocol change will add per-load correlation.

```javascript
const g = graphistryJS(elt, { expectedOrigin: 'https://hub.graphistry.com' });
```

```javascript
const G = require('@graphistry/client-api');
const g = G.graphistryJS(elt);
```

### Neighborhood settings

Use the correctly spelled `neighborhoodHighlight` and `neighborhoodHighlightHops` names with `updateSetting`. The historical `neighbhorhoodHighlight` and `neighbhorhoodHighlightHops` misspellings remain supported with a deprecation warning.

### Runtime input notes

`graphistryJS` throws when passed `null`; check that `document.getElementById()` found the iframe
before connecting. `setHighlightExternal` currently ignores `darken`; omit it and pass only the
point and edge IDs.

## Dual usage modes

The library exposes two calling conventions to choose from.

#### RxJS orchestrations

```javascript
const G = GraphistryModule;
document.addEventListener("DOMContentLoaded", function () {

    var g = G.graphistryJS(document.getElementById('viz'));
    var sub = g.pipe(
            G.tap(() => console.log('GraphistryJS ready instance as window.g')),
            G.delay(5000),
            G.addFilter('point:degree > 1'),
            G.updateSetting('background', '#FF0000')
        )
        .subscribe(
            function () {},
            function (err) { console.error('exn on setup', err); },
            function () { console.log('finished setup'); });

    //Optional: sub.unsubscribe() to cancel

});
```

#### Async commands

```javascript
const G = GraphistryModule;
document.addEventListener("DOMContentLoaded", function () {

    var g = G.graphistryJS(document.getElementById('viz'));
    g.pipe(
        G.tap(() => {

            //non-rxjs on ready g
            console.log('GraphistryJS ready instance as window.g');
            setTimeout(
                () => {
                    g.addFilter();
                    g.updateSetting('background', '#FF0000');
                },
                5000);

        }))
        .subscribe();

});
```

## Axis encoding

`encodeAxis` accepts an array of axis rows or an object with a `rows` array. It still accepts the legacy `{ x, y, z }` object for compatibility, but emits a deprecation warning; migrate to an array or `{ rows: [...] }`. Pass `undefined` or `null` to reset the axis encoding; unsupported shapes throw an actionable `TypeError`.

## Uploads

You can also use the library to configure & upload visualization data, and get back dataset IDs to embed as a live visualization:

```javascript
import { Client, Dataset, File, EdgeFile, NodeFile } from '@graphistry/client-api';

//defaults: 'https', 'hub.graphistry.com', 'https://hub.graphistry.com'
const client = new Client('my_username', 'my_password');

//columnar data is fastest; column per attribute; reuse across datasets
const edgesFile = new EdgeFile({'s': ['a1', 'b2'], 'd': ['b2', 'c3']});
const nodesFile = new NodeFile({'n': ['a1', 'b2', 'c3'], 'a1': ['x', 'y', 'z']});

const dataset = new Dataset({
    node_encodings: { bindings: { node: 'n' } },
    edge_encodings: { bindings: { source: 's', destination: 'd' } },
    metadata: {},
    name: 'testdata',
}, edgesFile, nodesFile);

await dataset.upload();
console.info(`View at ${dataset.datasetID} at ${dataset.datasetURL}`);
```

See additional examples in the `@graphistry/node-api` docs or API references here


## TypeScript default imports

The package provides a namespace default at runtime. The ESM declaration exposes it directly for modern ESM resolution. Legacy TypeScript `moduleResolution: node` uses the CommonJS declaration; use named imports (or `import * as Graphistry`) there, or enable `esModuleInterop` / `allowSyntheticDefaultImports` when writing a default import.
