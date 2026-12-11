# `@graphistry/client-api`

Control a Graphistry visualization embedded in an iframe from browser JavaScript or TypeScript. This package handles visualization interactions; uploads that require Graphistry credentials belong in a trusted Node.js service.

```sh
npm install @graphistry/client-api
```

Upgrading from an earlier major release? The [upgrade guide](https://github.com/graphistry/graphistry-js/blob/master/CHANGELOG.md#breaking-changes-60) covers the package `exports` map, deep-import paths, and shared selection, label, and play subscriptions.

## Embed and interact

```html
<iframe id="graph" title="Graphistry visualization"
  src="https://hub.graphistry.com/graph/graph.html?dataset=Miserables"></iframe>
```

```ts
// docs-example: client-api-browser
import { graphistryJS } from '@graphistry/client-api';

const frame = document.querySelector<HTMLIFrameElement>('#graph');
if (!frame) throw new Error('Graph iframe is missing');
const graph = graphistryJS(frame, { expectedOrigin: 'https://hub.graphistry.com' });
graph.addFilter('degree > 1');
```

Set `expectedOrigin` to the exact origin you trust. The client pins the accepted iframe origin and rejects later cross-origin navigation. The `graphistryJS` call returns a `GraphistryStream`; use its connected `GraphistryState` value and observables for interactions; see the [Vanilla JS Storybook](https://graphistry.github.io/graphistry-js/?path=/story/graphistry-vanilla-js) and API docs linked from the project site.

See the [client API reference](https://github.com/graphistry/graphistry-js/blob/master/projects/client-api/REFERENCE.md) for bundle formats, RxJS and async usage, subscription semantics, opaque sandbox origins, same-origin navigation behavior, and TypeScript import guidance. The package also retains Client and ClientPKey exports for compatibility; never use these credentialed upload classes in browser code.

## Security

Never put Graphistry credentials in browser code, HTML, build-time public environment variables, or browser bundles. This package is for controlling an embedded visualization, not credentialed uploads. See [Secure architecture](https://github.com/graphistry/graphistry-js/blob/master/docs/SECURE_ARCHITECTURE.md).

## Deprecated names

Use `encodeAxis` with an array of axis rows or `{ rows: [...] }`; the legacy `{ x, y, z }` object is temporarily supported with a deprecation warning. Use `neighborhoodHighlight` and `neighborhoodHighlightHops`; the historical `neighbhorhoodHighlight` spellings remain supported with warnings.

### Runtime input notes

`graphistryJS` throws when passed `null`; check that `document.getElementById()` found the iframe before connecting. `setHighlightExternal` currently ignores `darken`; omit it and pass only the point and edge IDs.
