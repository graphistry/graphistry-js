const assert = require('node:assert/strict');

const expectedDefaults = {
  graphistryHost: 'https://hub.graphistry.com',
  containerClassName: 'graphistry-container',
  containerStyle: {},
  containerProps: {},
  iframeClassName: 'graphistry-iframe',
  iframeStyle: {},
  iframeProps: {},
  allowFullScreen: true,
  play: 5,
  showInfo: true,
  showMenu: true,
  showToolbar: true,
  showSplashScreen: false,
  showLoadingIndicator: true,
  loadingMessage: 'Herding stray GPUs',
  tolerateLoadErrors: true
};

async function assertDefaultsOnly({ React, jsx, Graphistry, render, strict, settle, waitForIdle, rootNode, calls, isInitialSetPending }) {
  const renderMaybeStrict = (value) => render(strict ? React.createElement(React.StrictMode, null, value) : value);
  // The runner mounts and completes an ETLUploader iframe before this isolated settings case.
  // Ignore that earlier iframe's operations when checking this case's initial SETs.
  calls.length = 0;
  renderMaybeStrict(jsx(Graphistry, {
    dataset: 'Miserables',
    onClientAPIConnected: () => {
      if (isInitialSetPending()) calls.push({ type: 'test-ready-before-initial-set-complete' });
    }
  }));
  const root = rootNode.firstElementChild;
  const iframe = rootNode.querySelector('iframe');
  assert.ok(iframe, 'defaults-only mount renders an iframe');
  const url = new URL(iframe.src, 'https://host.test');

  assert.deepEqual({
    origin: url.origin,
    pathname: url.pathname,
    play: url.searchParams.get('play'),
    info: url.searchParams.get('info'),
    menu: url.searchParams.get('menu'),
    splashAfter: url.searchParams.get('splashAfter'),
    containerClassName: root.className,
    containerStyle: root.style.cssText,
    iframeClassName: iframe.className,
    iframeStyle: iframe.style.cssText,
    allowFullScreen: iframe.allowFullscreen,
    loadingNav: !!root.querySelector('.graphistry-loading-placeholder-nav'),
    loadingSpinner: !!root.querySelector('.graphistry-loading-placeholder-spinner')
  }, {
    origin: 'https://hub.graphistry.com',
    pathname: '/graph/graph.html',
    play: '5000',
    info: 'true',
    menu: 'true',
    splashAfter: 'false',
    containerClassName: 'graphistry-container',
    containerStyle: '',
    iframeClassName: 'graphistry-iframe',
    iframeStyle: '',
    allowFullScreen: true,
    loadingNav: true,
    loadingSpinner: true
  }, 'omitted props preserve the documented React 17/18 rendering defaults');

  assert.deepEqual(Graphistry.defaultProps, expectedDefaults, 'the framework-level defaults remain defined');
  await settle();
  await waitForIdle();
  if (React.version.startsWith('19.')) {
    assert.equal(calls.filter((message) => message.type === 'test-same-model-get-response').length, 1,
      'the fixture delivered a second GET result for the same Model while its initial SET was pending');
    assert.equal(calls.filter((message) => message.type === 'test-ready-before-initial-set-complete').length, 0,
      'client-ready waits until the shared initial settings pass completes');
  }

  const initialIframe = iframe;
  const readyBeforeInlineProps = calls.filter((message) => message.type === 'ready').length;
  renderMaybeStrict(jsx(Graphistry, {
    dataset: 'Miserables', iframeStyle: {}, iframeProps: { title: 'inline-props' }
  }));
  await settle();
  await waitForIdle();
  assert.strictEqual(rootNode.querySelector('iframe'), initialIframe,
    'fresh style/iframe props objects do not replace the iframe');
  assert.equal(calls.filter((message) => message.type === 'ready').length, readyBeforeInlineProps,
    'fresh style/iframe props objects do not restart the ready/init handshake');

  const initialSetCommands = calls.filter((message) =>
    message.type === 'falcor-operation' && message.method === 'set');
  const commandSnapshot = initialSetCommands.map(({ jsonGraphEnvelope }) => {
    const path = jsonGraphEnvelope.paths[0];
    const value = path.reduce((node, part) => node && node[part], jsonGraphEnvelope.jsonGraph);
    return { path: path.slice(4).join('.'), value: value.value };
  }).sort((a, b) => a.path.localeCompare(b.path));
  assert.deepEqual(commandSnapshot, [
    { path: 'toolbar.visible', value: true }
  ], 'omitting backgroundColor sends no default-only SET and repeated same-Model results do not duplicate initial settings');
  const initialSnapshot = {
    src: url.origin + url.pathname + '?' + [...url.searchParams].filter(([key]) => key !== 'session')
      .map(([key, value]) => key + '=' + value).join('&'),
    containerClassName: root.className,
    containerStyle: root.style.cssText,
    iframeClassName: iframe.className,
    iframeStyle: iframe.style.cssText,
    allowFullScreen: iframe.allowFullscreen,
    commands: commandSnapshot
  };
  process.stdout.write('[defaults-only] ' + React.version + ' ' + JSON.stringify(initialSnapshot) + '\n');

  for (const [label, backgroundColor] of [['null', null], ['false', false], ['empty', '']]) {
    calls.length = 0;
    renderMaybeStrict(jsx(Graphistry, {
      dataset: 'Miserables', session: `background-${label}`, backgroundColor, showLoadingIndicator: false
    }));
    await settle();
    await waitForIdle();
    const backgroundSets = calls.filter((message) => message.type === 'falcor-operation' && message.method === 'set')
      .filter(({ jsonGraphEnvelope }) => (jsonGraphEnvelope.paths || []).some((path) => path.slice(4).join('.') === 'scene.renderer.background.color'));
    assert.equal(backgroundSets.length, 0, `${label} backgroundColor does not write a scene background`);
  }

  for (const [play, expectedPlay] of [[2.5, '2500'], [0.4, '400']]) {
    renderMaybeStrict(jsx(Graphistry, { dataset: 'Miserables', play }));
    const playIframe = rootNode.querySelector('iframe');
    assert.equal(new URL(playIframe.src, 'https://host.test').searchParams.get('play'), expectedPlay,
      'fractional play seconds convert to rounded milliseconds');
  }

  renderMaybeStrict(null);
  await settle();
  calls.length = 0;
}

module.exports = { assertDefaultsOnly };
