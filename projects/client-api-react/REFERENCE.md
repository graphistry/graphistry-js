# React package reference

See the [package README](https://github.com/graphistry/graphistry-js/blob/master/projects/client-api-react/README.md) and [Storybook](https://graphistry.github.io/graphistry-js/).

## Disconnect callback and hooks

`<Graphistry>` and `GraphistryProvider` accept `onClientAPIDisconnected`. It runs for iframe detach, URL replacement, or unmount. It may run before `onClientAPIConnected` and may run twice during a detach sequence, so callbacks should be repeat-safe. Initialization-operation errors are not disconnects. Hook context is cleared before the callback.

`useGraphistry()` returns `null` until the iframe connects and immediately when its URL changes. `useFilters()` always returns its bound filter/exclusion methods. Before connection, calling one of those methods returns `undefined`; after connection, it forwards the command to the client. `useSelection()`, `useLabels()`, and `usePlayComplete()` track the connected graph and release subscriptions when it changes or the component unmounts.

Keep one live `useSelection()` per frame. Selection updates require feature flag `flag_unsafe_jsapi_export_row`. Root callbacks and hooks share one upstream subscription. Options merge: `withColumns` is true if any subscriber asks for it, and upstream `pageSize` is the maximum; each subscriber gets its own slice and requested columns. Late label subscribers receive the current snapshot. `usePlayComplete` shares the labels stream and reports only later completions.

## Settings, aliases, and bundles

`REACT_SETTING_NAMES` and `URL_PARAM_NAMES` are frozen exports. The settings list includes singular and plural point/edge icon encoders; when both an icon prop and alias are present, the singular spelling takes precedence. URL names list fixed supported Hub options, not arbitrary `queryParamExtra` keys.

Use `neighborhoodHighlight` and `neighborhoodHighlightHops`; historical misspellings remain supported with warnings. The `apiKey` prop is deprecated. The package provides `dist/index.{esm,cjs,iife}.js` and standalone `dist/index.full.{esm,cjs,iife}.js` builds with React inlined. Legacy apps can import `@graphistry/client-api-react/assets/index.less`.

Keep React and `@graphistry/client-api` versions aligned. React 16.8.6+ is supported; CI covers 16.14, 17, 18 StrictMode, and 19 StrictMode. React 19 does not apply function component `defaultProps`, so defaults are resolved inside the component. See [CHANGELOG.md](https://github.com/graphistry/graphistry-js/blob/master/CHANGELOG.md) for the first release that includes the `/hooks` subpath. Use `node16`, `nodenext`, or `bundler` resolution.

References: [React story source](https://github.com/graphistry/graphistry-js/blob/master/projects/client-api-react/src/stories/Graphistry.stories.jsx), [compatibility fixtures](https://github.com/graphistry/graphistry-js/blob/master/projects/compat-tests/README.md), [JS TypeDoc](https://graphistry.github.io/graphistry-js/jsdocs/).
