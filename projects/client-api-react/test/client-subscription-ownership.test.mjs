import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

globalThis.window = new EventTarget();
const { Graphistry } = await import('../src/index.js?client-subscription-ownership');

const cache = {
  workbooks: { open: { $type: 'ref', value: ['workbooksById', 'w1'] } },
  workbooksById: {
    w1: {
      id: 'w1',
      views: { current: { $type: 'ref', value: ['workbooksById', 'w1', 'viewsById', 'v1'] } },
      viewsById: { v1: { id: 'v1' } },
    },
  },
};
const frames = [];
const connected = [];
const callbackErrors = [];
const selectionEvents = [];
const labelEvents = [];
const playEvents = [];
const exposedClosedSubscriptions = [];
const observableSubscriptionUpdates = [];
const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

function postToParent(contentWindow, data) {
  const event = new Event('message');
  Object.defineProperties(event, {
    source: { value: contentWindow },
    origin: { value: 'https://hub.example' },
    data: { value: JSON.parse(JSON.stringify(data)) },
  });
  setTimeout(() => window.dispatchEvent(event), 0);
}

function sendLabelState(contentWindow, simulating) {
  postToParent(contentWindow, {
    type: 'graphistry-sub-update',
    path: '.labels',
    data: {
      labels: [{ id: 'B-label', x: 10, y: 20, text: 'from B' }],
      simulating,
      semanticZoomLevel: 0,
    },
  });
}

function createNodeMock(element) {
  if (element.type !== 'iframe') return {};
  const dataset = new URL(element.props.src).searchParams.get('dataset');
  const contentWindow = {
    detached: false,
    postMessage(message) {
      if (this.detached && message.type === 'graphistry-subscribe') {
        throw new TypeError("Cannot read properties of null (reading 'postMessage')");
      }
      if (message.type === 'ready') {
        postToParent(this, {
          type: 'init',
          agent: 'graphistryjs',
          subscriptionAPIVersion: 1,
          cache,
        });
      } else if (message.type === 'falcor-operation') {
        postToParent(this, {
          type: 'falcor-operation-' + message.id,
          kind: 'N',
          value: { jsonGraph: cache, paths: message.pathSets || [] },
        });
        postToParent(this, { type: 'falcor-operation-' + message.id, kind: 'C' });
      } else if (message.type === 'graphistry-subscribe' && dataset === 'B') {
        if (message.path === '.selection.labels') {
          postToParent(this, {
            type: 'graphistry-sub-update',
            path: '.selection.labels',
            data: { point: ['B-point'], edge: [] },
          });
        } else if (message.path === '.labels') {
          sendLabelState(this, true);
          sendLabelState(this, false);
        }
      }
    },
  };
  const iframe = {
    addEventListener() {},
    removeEventListener() {},
    contentWindow,
  };
  frames.push({ dataset, contentWindow });
  return iframe;
}

function captureObservableUpdate(dataset) {
  return (error, value) => {
    if (!value?.subscription) return;
    const closed = value.subscription.closed;
    observableSubscriptionUpdates.push({ dataset, closed });
    if (closed) exposedClosedSubscriptions.push(value.subscription);
  };
}

const observableCallbacks = {
  A: captureObservableUpdate('A'),
  B: captureObservableUpdate('B'),
};

const callbacks = {
  onSelectionUpdate(error, value) {
    if (error) callbackErrors.push(['selection', error.message]);
    else selectionEvents.push(value);
  },
  onLabelsUpdate(error, value) {
    if (error) callbackErrors.push(['labels', error.message]);
    else labelEvents.push(value);
  },
  onPlayComplete(error, value) {
    if (error) callbackErrors.push(['play', error.message]);
    else playEvents.push(value);
  },
};

function Harness({ dataset }) {
  React.useLayoutEffect(() => {
    if (dataset === 'B' && frames[0]) frames[0].contentWindow.detached = true;
  }, [dataset]);
  return React.createElement(Graphistry, {
    dataset,
    graphistryHost: 'https://hub.example',
    showSplashScreen: false,
    showLoadingIndicator: false,
    onClientAPIConnected: () => connected.push(dataset),
    onUpdateObservableG: observableCallbacks[dataset],
    ...(dataset === 'B' ? {
      onSelectionUpdate: callbacks.onSelectionUpdate,
      onLabelsUpdate: callbacks.onLabelsUpdate,
      onPlayComplete: callbacks.onPlayComplete,
    } : {}),
  });
}

let renderer;
async function waitFor(predicate, message) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (predicate()) return;
    await wait(10);
  }
  throw new Error(message);
}

try {
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(Harness, { dataset: 'A' }), { createNodeMock });
    await waitFor(() => connected.includes('A'), 'dataset A connected');
  });
  assert.equal(frames.length, 1, 'A created one client frame');

  await act(async () => {
    renderer.update(React.createElement(Harness, { dataset: 'B' }));
    await waitFor(() => connected.includes('B'), 'dataset B connected');
    await wait(50);
  });

  assert.deepEqual(callbackErrors, [], 'B callbacks never receive errors from detached client A');
  assert.deepEqual(exposedClosedSubscriptions, [], 'closed client subscriptions are never exposed to callers');
  assert.notEqual(observableCallbacks.A, observableCallbacks.B, 'A and B use distinct stable observable callbacks');
  assert.ok(observableSubscriptionUpdates.some(({ dataset, closed }) => dataset === 'B' && !closed),
    'B observable callback receives a live subscription');
  assert.ok(selectionEvents.some((value) => value?.point?.includes('B-point')),
    'the active B selection callback receives B events');
  assert.ok(labelEvents.some((value) => value?.change?.id === 'B-label'),
    'the active B labels callback receives B events');
  assert.ok(playEvents.length > 0, 'the active B play-complete callback receives B events');

  await act(async () => renderer.unmount());
  console.log('active client subscription ownership on explicit dataset switch PASS');
} finally {
  if (renderer) await act(async () => renderer.unmount());
}
