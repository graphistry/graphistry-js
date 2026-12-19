# React getting started and compatibility guide

## Canonical React 18/19 mount

Use a named root import, `createRoot`, `StrictMode`, CSS, and a sized container:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Graphistry } from '@graphistry/client-api-react';
import '@graphistry/client-api-react/assets/index.css';

const container = document.getElementById('graphistry-root');
if (!container) throw new Error('Missing #graphistry-root mount');

createRoot(container).render(
  <StrictMode>
    <Graphistry
      dataset="Miserables"
      graphistryHost="https://hub.graphistry.com"
      containerStyle={{ width: '100%', height: 640 }}
    />
  </StrictMode>
);
```

Add the matching HTML mount:

```html
<div id="graphistry-root"></div>
```

The same JSX is valid JavaScript when compiled with a JSX transform; remove only TypeScript-only syntax if you use a `.jsx` file. Classic JSX is an internal compilation detail that becomes `React.createElement`; application code does not need a runtime alias. The container height provides a usable embedded viewport.

## Legacy React 16.14/17 mount

```jsx
import React from 'react';
import ReactDOM from 'react-dom';
import { Graphistry } from '@graphistry/client-api-react';
import '@graphistry/client-api-react/assets/index.css';

const container = document.getElementById('graphistry-root');
if (!container) throw new Error('Missing #graphistry-root mount');

ReactDOM.render(
  <Graphistry
    dataset="Miserables"
    graphistryHost="https://hub.graphistry.com"
    containerStyle={{ width: '100%', height: 640 }}
  />,
  container
);
```

The peer floor is React 16.8.6. CI tests 16.14, 17, 18 StrictMode, and 19 StrictMode. Do not generalize a Node import result to a browser result.

## Node ESM and CJS package probes

Run these checks from the root of the application that installed the package. They import/require the React package itself, assert `Graphistry`, and check namespace/default identity. They do not use credentials, upload data, or exercise SSR.

ESM:

```bash
node --input-type=module <<'NODE'
import ReactDefault, { Graphistry } from '@graphistry/client-api-react';
if (typeof Graphistry !== 'object' || !Graphistry) throw new Error('Missing Graphistry export');
if (ReactDefault.Graphistry !== Graphistry) throw new Error('Default/named Graphistry identity mismatch');
console.log({ graphistry: typeof Graphistry, keys: Object.keys(ReactDefault).sort() });
NODE
```

CJS:

```bash
node --input-type=commonjs <<'NODE'
const ReactPackage = require('@graphistry/client-api-react');
if (typeof ReactPackage.Graphistry !== 'object' || !ReactPackage.Graphistry) throw new Error('Missing Graphistry export');
if (ReactPackage.default?.Graphistry !== ReactPackage.Graphistry) throw new Error('Default/named Graphistry identity mismatch');
console.log({ graphistry: typeof ReactPackage.Graphistry, keys: Object.keys(ReactPackage).sort() });
NODE
```

Node import probes verify package resolution and public surface only. They do not prove rendering, iframe messaging, or SSR/browser behavior.

## TypeScript and module conditions

The package ships `dist/index.d.mts` for ESM `import` conditions and `dist/index.d.ts` for CommonJS `require`/legacy Node resolution. Named imports work across supported resolutions. If a legacy resolver does not accept the namespace default, use the named root import. Packed declarations are tested with TypeScript 4.6.4 and 5.9.3.

## Deep, extensionless, and standalone files

Use the package root first. Durable paths include `dist/index.cjs.min.js`, extensionless `dist/index.cjs.min`, `dist/index.esm.js`/`.esm`, IIFE/UMD files, and `dist/index.full.*` standalone bundles. `README.md`, `LICENSE`, and `package.json` are exported too.

Regular bundles use React as a peer dependency. Full bundles inline package dependencies; avoid loading regular and full bundles in the same application because doing so can duplicate dependencies. Keep one React version and check `npm ls react --all` if React warns about multiple instances. Do not map this package or provide a runtime JSX alias; let JSX compile normally.

## Browser and Node test boundaries

Browser tests mount the component and inspect the embedded iframe. Node package probes inspect module resolution and exports only. An SSR or Node test is not a substitute for a browser lifecycle test.
