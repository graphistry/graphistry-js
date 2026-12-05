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
  backgroundColor: '#333339',
  play: 5,
  showInfo: true,
  showMenu: true,
  showToolbar: true,
  showSplashScreen: false,
  showLoadingIndicator: true,
  loadingMessage: 'Herding stray GPUs',
  tolerateLoadErrors: true
};

async function assertDefaultsOnly({ React, jsx, Graphistry, render, strict, settle, waitForIdle, rootNode, calls }) {
  const renderMaybeStrict = (value) => render(strict ? React.createElement(React.StrictMode, null, value) : value);
  renderMaybeStrict(jsx(Graphistry, { dataset: 'Miserables' }));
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

  assert.deepEqual(Graphistry.defaultProps, expectedDefaults, 'the complete documented defaults set remains defined');
  await settle();
  await waitForIdle();

  const initialSetCommands = calls.filter((message) =>
    message.type === 'falcor-operation' && message.method === 'set');
  const commandSnapshot = [...new Map(initialSetCommands.map(({ jsonGraphEnvelope }) => {
    const path = jsonGraphEnvelope.paths[0];
    const value = path.reduce((node, part) => node && node[part], jsonGraphEnvelope.jsonGraph);
    const command = { path: path.slice(4).join('.'), value: value.value };
    return [JSON.stringify(command), command];
  })).values()].sort((a, b) => a.path.localeCompare(b.path));
  assert.deepEqual(commandSnapshot, [
    { path: 'scene.renderer.background.color', value: '#333339' },
    { path: 'toolbar.visible', value: true }
  ], 'the same default background and toolbar commands are sent on every React version');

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
