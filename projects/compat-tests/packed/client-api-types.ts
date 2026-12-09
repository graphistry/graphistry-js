import { Client, Dataset, EdgeFile, File, GraphistryJS, autocenter, encodeAxis, encodePointColor, getCurrentWorkbook, graphistryJS, saveWorkbook, togglePanel } from '@graphistry/client-api';
import type { GraphistryJSOptions, GraphistryState, GraphistryStateData, GraphistryStream } from '@graphistry/client-api';
import type { Subscription } from 'rxjs';

declare const frame: HTMLIFrameElement;
const options: GraphistryJSOptions = { expectedOrigin: 'https://hub.graphistry.com' };
const stream: GraphistryStream = graphistryJS(frame, options);
const alias: GraphistryStream = GraphistryJS(frame);
const lookedUp: GraphistryStream = graphistryJS(document.getElementById('viz'));
const state: GraphistryState = null as unknown as GraphistryState;
const chained: Subscription = state.encodePointColor('degree');
const cloned: GraphistryStateData = state.clone();
const updated: GraphistryStateData = state.updateStateWithResult({});
const panelArray = togglePanel(['filters', true]);
const center = autocenter(0.9);
const workbook = getCurrentWorkbook();
const save = saveWorkbook();
const legacyDo = stream.do((value) => value);
// @ts-expect-error clone returns a plain state without chain helpers
cloned.encodePointColor('degree');
// @ts-expect-error updateStateWithResult returns a plain state without chain helpers
updated.encodePointColor('degree');
// @ts-expect-error subscribeSelections is a top-level helper, not an emitted-state method
state.subscribeSelections({ g: state, onChange: () => {} });
// @ts-expect-error autocenter does not accept a callback argument
autocenter(0.9, () => {});
// @ts-expect-error getCurrentWorkbook does not accept a callback argument
getCurrentWorkbook(() => {});
// @ts-expect-error saveWorkbook does not accept a callback argument
saveWorkbook(() => {});
// @ts-expect-error do returns an Observable with legacy operators, not state helpers
legacyDo.encodePointColor('degree');
const operator = encodeAxis([{ attr: 'degree', axis: 'x' }]);
const streamResult = stream.pipe(operator);
// @ts-expect-error operators emit plain state data without Graphistry chain helpers
stream.pipe(operator, encodePointColor('degree'));
const client = new Client('user', 'password');
const dataset = new Dataset();
const edgeFile = new EdgeFile();
const file = new File();
void [lookedUp, alias, chained, cloned, updated, panelArray, center, workbook, save, legacyDo, streamResult, client, dataset, edgeFile, file];
