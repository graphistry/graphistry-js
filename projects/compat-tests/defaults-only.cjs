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

async function assertDefaultsOnly({ React, Graphistry, render, settle, waitForIdle, rootNode, calls }) {
  render(React.createElement(Graphistry, { dataset: 'Miserables' }));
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
  const commandText = JSON.stringify(initialSetCommands);
  assert.equal(initialSetCommands.length, 2, 'default background and toolbar settings produce two initial commands');
  assert.ok(commandText.includes('#333339'), 'the default background color is sent in an initial command');
  assert.ok(commandText.toLowerCase().includes('showtoolbar'), 'the default toolbar setting is sent in an initial command');

  const initialSnapshot = {
    src: url.origin + url.pathname + '?' + [...url.searchParams].filter(([key]) => key !== 'session')
      .map(([key, value]) => key + '=' + value).join('&'),
    containerClassName: root.className,
    containerStyle: root.style.cssText,
    iframeClassName: iframe.className,
    iframeStyle: iframe.style.cssText,
    allowFullScreen: iframe.allowFullscreen,
    commands: initialSetCommands.map(({ jsonGraphEnvelope }) => jsonGraphEnvelope)
  };
  process.stdout.write('[defaults-only] ' + React.version + ' ' + JSON.stringify(initialSnapshot) + '\n');

  render(null);
  await settle();
  calls.length = 0;
}

module.exports = { assertDefaultsOnly };
