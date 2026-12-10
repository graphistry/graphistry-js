import { Client, Dataset, EdgeFile, File, GraphistryJS, addExclusions, addFilter, addFilters, autocenter, delay, encodeAxis, encodeDefaultEdgeSize, encodeDefaultPointSize, encodeIcons, encodePointColor, encodePointIcons, encodePointSize, getCurrentWorkbook, graphistryJS, labelUpdates, makeSetterWithModel, playUpdates, saveWorkbook, selectionUpdates, setHighlightExternal, setSelectionExternal, subscribeLabels, subscribeSelections, togglePanel, updateSetting, updateZoom } from '@graphistry/client-api';
import type { GraphistryJSOptions, GraphistryState, GraphistryStateData, GraphistryStream, SizeMapping } from '@graphistry/client-api';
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
const categoricalColor = encodePointColor(['kind', 'categorical', { categorical: { fixed: { a: 'red' }, other: 'blue' } }]);
const nestedIcons = encodeIcons('point', 'kind', { categorical: { fixed: { a: 'circle' }, other: 'square' } });
const sizeMap: SizeMapping = { categorical: { fixed: { 1: 2 }, other: 3 } };
const pointSize = encodePointSize(['degree', sizeMap]);
const defaultPointSize = encodeDefaultPointSize(['degree', { min: 1, max: 8 }]);
const defaultEdgeSize = encodeDefaultEdgeSize(['weight', { continuous: { min: 1, max: 8 } }]);
addFilters('point:degree > 0');
addFilters(['point:degree > 0', 'edge:weight > 1'] as const);
addExclusions('point:degree < 0');
addExclusions(['point:degree < 0', 'edge:weight < 0'] as const);
const selected = selectionUpdates(cloned, { pageSize: null });
subscribeSelections({ g: cloned, onChange: () => {} });
subscribeSelections({ g: cloned, onChange: (receivedSelection) => setSelectionExternal(receivedSelection), onError: (error: unknown) => console.error(error) });
// @ts-expect-error onError must accept any unknown error
subscribeSelections({ g: cloned, onChange: () => {}, onError: (error: string) => console.error(error) });
labelUpdates(cloned);
subscribeLabels({ g: cloned, onError: (error) => console.error(error) });
playUpdates(cloned);
state.playUpdates(cloned);
state.labelUpdates(cloned);
state.subscribeLabels({ g: cloned });
setSelectionExternal({ point: [1, 'node-id'], edge: [2] });
// @ts-expect-error darken is currently ignored by the runtime
setHighlightExternal({ point: [1], darken: true });
updateSetting('background', '#fff');
updateSetting('neighbhorhoodHighlight', 'both');
state.updateSetting('zoom', 2);
state.addFilters('point:degree > 0');
// @ts-expect-error chain methods use the same setting key union
state.updateSetting('invalid', true);
// @ts-expect-error unknown setting names are rejected
updateSetting('not-a-setting', true);
makeSetterWithModel('view', (model) => [['scene.renderer.background.color', model]]);
// @ts-expect-error valuesFromModel must return model.set arguments
makeSetterWithModel('view', {});
// null is accepted to preserve getElementById ergonomics; graphistryJS(null) throws at runtime.
graphistryJS(null);
stream.pipe(operator, encodePointColor('degree'));
stream.pipe(addFilter('point:degree > 0'), addFilter('edge:weight > 1'));
stream.pipe(updateZoom(2), delay(2000), updateZoom(0.5));
const client = new Client('user', 'password');
const dataset = new Dataset();
const edgeFile = new EdgeFile();
const file = new File();
void [lookedUp, alias, chained, cloned, updated, panelArray, center, workbook, save, legacyDo, streamResult, categoricalColor, nestedIcons, pointSize, defaultPointSize, defaultEdgeSize, selected, client, dataset, edgeFile, file];
