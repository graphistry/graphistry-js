import { graphistryJS, type GraphistryState } from '@graphistry/client-api';

const iframe = document.querySelector<HTMLIFrameElement>('#graph');
const status = document.querySelector<HTMLParagraphElement>('#status');
const filter = document.querySelector<HTMLButtonElement>('#filter');
if (!iframe || !status || !filter) throw new Error('The Graphistry example elements are missing.');

const graphURL = new URL('https://hub.graphistry.com/graph/graph.html');
graphURL.searchParams.set('dataset', 'Miserables');
iframe.src = graphURL.href;
let connectedGraph: GraphistryState | null = null;
let filterApplied = false;

const connection = graphistryJS(iframe, { expectedOrigin: graphURL.origin }).subscribe({
    next(graph) {
        connectedGraph = graph;
        status.textContent = 'Connected to Graphistry';
        filter.disabled = filterApplied;
    },
    error(error: unknown) {
        status.textContent = `Connection failed: ${String(error)}`;
    }
});

filter.addEventListener('click', () => {
    if (!connectedGraph || filterApplied) return;
    connectedGraph.addFilter('point:degree > 1');
    filterApplied = true;
    filter.disabled = true;
});

window.addEventListener('pagehide', () => connection.unsubscribe(), { once: true });
