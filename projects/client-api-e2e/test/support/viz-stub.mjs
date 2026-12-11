// Offline stand-in for a Graphistry visualization server, used by the docs usage test.
//
// It serves the graph page (`<prefix>/graph/graph.html`), one same-origin script it loads, and the
// legacy upload endpoint (`<prefix>/etl`) that the React upload stories call. The page speaks enough
// of the iframe protocol for client-api calls to complete (the same messages as the multi-origin
// test and the unit-test FakeFrame): a splash screen unless `splashAfter=false`, `init` after the
// splash click, Falcor get/set/call replies, and one update per selection/labels subscription.

const graphPage = `<!doctype html>
<html><head><meta charset="utf-8"><title>Graphistry viz stub</title>
<style>html,body{margin:0;height:100%;font:14px sans-serif;background:#333339;color:#eee}
#stub-splash{position:absolute;inset:0;width:100%;height:100%;border:0;background:#222;color:#fff;font-size:18px;cursor:pointer}
#stub-status{padding:8px}</style>
<script src="stub.js"></script></head>
<body><main id="graph-stub">VIZ_STUB</main><div id="stub-status">booting</div></body></html>`;

const stubScript = `(() => {
  const params = new URLSearchParams(location.search);
  const dataset = params.get('dataset') || 'none';
  const workbook = params.get('workbook') || 'wb-' + dataset;
  const view = 'v1';
  const splash = !/^(false|0)$/i.test(params.get('splashAfter') || '');
  const state = window.__vizStub = { booted: false, acked: 0, ops: [], subscriptions: {}, dataset, splash };
  const cache = () => ({
    workbooks: { open: { $type: 'ref', value: ['workbooksById', workbook] } },
    workbooksById: { [workbook]: { id: workbook, title: dataset,
      views: { current: { $type: 'ref', value: ['workbooksById', workbook, 'viewsById', view] } },
      viewsById: { [view]: { id: view } } } }
  });
  const send = (data) => parent.postMessage(data, '*');
  const status = (text) => { const el = document.getElementById('stub-status'); if (el) el.textContent = text; };
  const init = () => send({ type: 'init', agent: 'graphistryjs', cache: cache(), subscriptionAPIVersion: 1 });
  const boot = () => { state.booted = true; status('running ' + dataset); init(); };
  addEventListener('message', (event) => {
    if (event.source !== parent) return;
    const d = event.data || {};
    if (d.type === 'ready') { if (state.booted) init(); return; }
    if (d.type === 'graphistry-init-ack') { state.acked += 1; status('connected ' + dataset); return; }
    if (d.type === 'graphistry-subscribe') {
      state.subscriptions[d.path] = (state.subscriptions[d.path] || 0) + 1;
      if (d.path === '.selection.labels') {
        const data = { point: [0, 1], edge: [0] };
        if (d.options && d.options.withColumns) data.columns = { point: [], edge: [] };
        send({ type: 'graphistry-sub-update', agent: 'graphistryjs', path: d.path, data });
      } else if (d.path === '.labels') {
        send({ type: 'graphistry-sub-update', agent: 'graphistryjs', path: d.path, data: { labels: [], simulating: true } });
        send({ type: 'graphistry-sub-update', agent: 'graphistryjs', path: d.path, data: { labels: [], simulating: false } });
      }
      return;
    }
    if (d.type === 'graphistry-unsubscribe') {
      state.subscriptions[d.path] = Math.max(0, (state.subscriptions[d.path] || 0) - 1);
      return;
    }
    if (d.type !== 'falcor-operation') return;
    state.ops.push(d.method);
    const reply = (message) => send({ type: 'falcor-operation-' + d.id, ...message });
    if (d.method === 'get') {
      reply({ kind: 'N', value: { jsonGraph: cache(), paths: d.pathSets || [] } });
    } else if (d.method === 'call') {
      if (!JSON.stringify(d.callPath || '').includes('"save"')) {
        reply({ kind: 'N', value: { jsonGraph: { workbooksById: { [workbook]: { id: workbook } } }, paths: [['workbooksById', workbook, 'id']] } });
      }
    } else {
      const envelope = d.jsonGraphEnvelope || {};
      reply({ kind: 'N', value: { jsonGraph: envelope.jsonGraph || {}, paths: envelope.paths || [] } });
    }
    reply({ kind: 'C' });
  });
  addEventListener('DOMContentLoaded', () => {
    if (!splash) { boot(); return; }
    status('splash');
    const button = document.createElement('button');
    button.id = 'stub-splash';
    button.textContent = 'Click to start ' + dataset;
    button.addEventListener('click', () => { button.remove(); boot(); });
    document.body.append(button);
  });
})();`;

function send(res, status, type, body, headers = {}) {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', ...headers });
  res.end(body);
}

/**
 * Request handler for the viz stub mounted at `prefix` ('' or e.g. '/tenant').
 * Returns false for paths it does not own. `uploads` records each POST to the upload endpoint.
 */
export function createVizStub({ prefix = '', allowedCorsOrigins = [] } = {}) {
  const uploads = [];
  const handle = async (req, res) => {
    const url = new URL(req.url || '/', 'http://stub.invalid');
    if (url.pathname === prefix + '/graph/graph.html') {
      if (url.searchParams.get('networkPolicyWss') === '1') {
        send(res, 200, 'text/html; charset=utf-8', '<!doctype html><script>(async()=>{const url="wss://hub.graphistry.com/graph/network-policy-probe";if(typeof window.__docsUsageRecordWebSocket!=="function")throw new Error("WebSocket initiator binding unavailable");await window.__docsUsageRecordWebSocket(url);new WebSocket(url)})()</script>');
      } else if (url.searchParams.get('unknownHubError') === '1') {
        send(res, 200, 'text/html; charset=utf-8', '<!doctype html><script>console.error("P0120 planted unknown Hub-viz error")</script>');
      } else {
        send(res, 200, 'text/html; charset=utf-8', graphPage);
      }
      return true;
    }
    if (url.pathname === prefix + '/graph/stub.js') {
      send(res, 200, 'text/javascript; charset=utf-8', stubScript);
      return true;
    }
    if (url.pathname === prefix + '/etl') {
      const origin = req.headers.origin;
      const cors = origin && allowedCorsOrigins.includes(origin)
        ? { 'access-control-allow-origin': origin, vary: 'Origin' }
        : {};
      if (req.method === 'OPTIONS') {
        send(res, 204, 'text/plain', '', { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type' });
        return true;
      }
      if (req.method !== 'POST') {
        send(res, 405, 'text/plain', 'POST only', cors);
        return true;
      }
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { body = null; }
      const valid = Boolean(url.searchParams.get('key')) && body && body.type === 'edgelist'
        && Array.isArray(body.graph) && body.graph.length > 0 && body.bindings;
      const dataset = 'StubUpload' + (uploads.length + 1);
      uploads.push({ path: url.pathname, apiversion: url.searchParams.get('apiversion'), valid: Boolean(valid),
        edges: body && Array.isArray(body.graph) ? body.graph.length : 0,
        nodes: body && Array.isArray(body.labels) ? body.labels.length : 0, dataset });
      if (!valid) {
        send(res, 400, 'application/json', JSON.stringify({ success: false, msg: 'invalid upload' }), cors);
        return true;
      }
      send(res, 200, 'application/json', JSON.stringify({ success: true, dataset }), cors);
      return true;
    }
    return false;
  };
  return { handle, uploads };
}
