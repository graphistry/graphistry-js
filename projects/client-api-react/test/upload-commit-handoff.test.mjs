import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

globalThis.window = new EventTarget();
const { ETLUploader } = await import('../src/index.js?browser-commit-handoff');

const requests = [];
class FakeXHR extends EventTarget {
  constructor() {
    super();
    this.upload = new EventTarget();
    this.status = 0;
    this.readyState = 0;
    this.response = null;
    this.aborted = false;
    requests.push(this);
  }
  open(method, url) { this.method = method; this.url = url; this.readyState = 1; }
  setRequestHeader() {}
  send(body) { this.body = body; }
  abort() { this.aborted = true; }
  getAllResponseHeaders() { return 'content-type: application/json'; }
  respond(response) {
    this.status = 200;
    this.readyState = 4;
    this.response = response;
    this.dispatchEvent(new Event('load'));
  }
}

const savedXHR = globalThis.XMLHttpRequest;
globalThis.XMLHttpRequest = FakeXHR;
const writes = [];
const bindings = { sourceField: 's', destinationField: 'd' };
const setters = (owner) => ({
  setLoading: (value) => writes.push([owner, 'loading', value]),
  setDataset: (value) => writes.push([owner, 'dataset', value]),
  setLoadingMessage: (value) => writes.push([owner, 'message', value]),
});
let renderer;
function Owner({ graph }) {
  React.useLayoutEffect(() => {
    if (graph === 'B' && requests[0]) {
      requests[0].respond({ success: true, dataset: 'A-result' });
    }
  }, [graph]);
  return React.createElement(ETLUploader, {
    graphistryHost: 'https://hub.example',
    apiKey: 'synthetic',
    bindings,
    edges: [{ s: graph, d: 'target' }],
    ...setters(graph),
  });
}
try {
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(Owner, { graph: 'A' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  assert.equal(requests.length, 1, 'graph A starts one request');
  await act(async () => {
    renderer.update(React.createElement(Owner, { graph: 'B' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  assert.equal(writes.some(([owner, kind, value]) => owner === 'B' && kind === 'dataset' && value === 'A-result'), false,
    'A completion during B commit cannot write its result through B setters');
  assert.equal(requests.length, 2, 'graph B starts its request after retiring A');
  assert.equal(requests[0].aborted, true, 'A request is cancelled at commit');
  await act(async () => renderer.unmount());
  console.log('browser commit-time ETLUploader retirement PASS');
} finally {
  globalThis.XMLHttpRequest = savedXHR;
}
