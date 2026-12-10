# Browser Client API reference

See the [package README](https://github.com/graphistry/graphistry-js/blob/master/projects/client-api/README.md) for a minimal embed and the [Vanilla JS Storybook](https://graphistry.github.io/graphistry-js/?path=/story/graphistry-vanilla-js) for examples.

## Bundles and import

The package provides CommonJS, ESM, and IIFE builds under `dist/`. `dist/index.{cjs,esm,iife}.min.js` keeps RxJS external; `dist/index.full.{cjs,esm,iife}.min.js` includes it. RxJS is an unpinned peer dependency. For script tags, use the full IIFE bundle and `window.GraphistryModule`:

```html
<script src="https://unpkg.com/@graphistry/client-api/dist/index.full.iife.min.js"></script>
<script>const graph = window.GraphistryModule.graphistryJS(document.querySelector('iframe'));</script>
```

The package still exports `Client` and `ClientPKey` for compatibility. They are credentialed upload classes and must never be used in browsers; use `@graphistry/node-api` on a trusted server.

ESM and CommonJS resolve separate bundles. Avoid mixing both in one application when class or singleton identity matters. Modern ESM TypeScript may use the default import. With legacy `moduleResolution: node`, use named imports or `import * as Graphistry`, or enable `esModuleInterop` / `allowSyntheticDefaultImports`.

## RxJS and async styles

The client convenience methods such as `graph.addFilter(...)` start an operation and return an RxJS `Subscription`; do not `await` that subscription. For promise-style code, use the pipeable operator with `firstValueFrom`:

```ts
import { firstValueFrom } from 'rxjs';
import * as G from '@graphistry/client-api';

const frame = document.querySelector<HTMLIFrameElement>('#graph');
if (!frame) throw new Error('Graph iframe is missing');
const graph = G.graphistryJS(frame, { expectedOrigin: 'https://hub.graphistry.com' });
await firstValueFrom(graph.pipe(G.addFilter('point:degree > 1')));
```

For a continuing RxJS workflow, compose `G.addFilter` inside `pipe` and keep the returned subscription for cleanup:

```ts
const subscription = graph.pipe(G.addFilter('edge:weight > 0')).subscribe();
// When this workflow is no longer needed:
subscription.unsubscribe();
```

`rxjs` is a peer dependency for the package's RxJS APIs.

## Selection, labels, and play subscriptions

Selection updates require server feature flag `flag_unsafe_jsapi_export_row`. Subscribers for one iframe selection path share one upstream protocol subscription, including cloned `GraphistryState` values. Since the protocol carries no options on filter/unsubscribe, live options merge: `withColumns` is enabled if any subscriber requests it and upstream `pageSize` is the maximum. Each subscriber gets its own page slice and requested columns. Changed merged options replace the subscription; identical replacement snapshots are suppressed for existing subscribers. Late selection and label subscribers receive the current snapshot. Play completion is non-replaying: new subscribers only see later completions, including after frame reload.

## Origins and navigation

Pass `expectedOrigin` to pin the iframe origin. If omitted, the first accepted iframe `init` teaches the origin, then it is pinned across reloads; an initial redirect is trusted at its final origin, but later cross-origin navigation is rejected. Recreate the client when intentionally changing hosts. Sandboxed frames with opaque origin `null` use `*` for outbound `postMessage` while incoming events are checked against `null`. During same-origin navigation, a queued message from the old document may be attributed to the new document; per-load correlation is not yet available.

References: [Vanilla Storybook](https://graphistry.github.io/graphistry-js/?path=/story/graphistry-vanilla-js), [JS TypeDoc](https://graphistry.github.io/graphistry-js/jsdocs/), [RxJS guide](https://rxjs.dev/guide/overview). For authenticated uploads, see [Node API](https://github.com/graphistry/graphistry-js/blob/master/projects/node-api/README.md).
