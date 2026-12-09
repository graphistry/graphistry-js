import { Client, Dataset, EdgeFile, File, GraphistryJS, encodeAxis, encodePointColor, graphistryJS } from '@graphistry/client-api';
import type { GraphistryJSOptions, GraphistryState, GraphistryStream } from '@graphistry/client-api';
import type { Subscription } from 'rxjs';

declare const frame: HTMLIFrameElement;
const options: GraphistryJSOptions = { expectedOrigin: 'https://hub.graphistry.com' };
const stream: GraphistryStream = graphistryJS(frame, options);
const alias: GraphistryStream = GraphistryJS(frame);
const state: GraphistryState = null as unknown as GraphistryState;
const chained: Subscription = state.encodePointColor('degree');
const operator = encodeAxis([{ attr: 'degree', axis: 'x' }]);
const streamResult = stream.pipe(operator, encodePointColor('degree'));
const client = new Client('user', 'password');
const dataset = new Dataset();
const edgeFile = new EdgeFile();
const file = new File();
void [alias, chained, streamResult, client, dataset, edgeFile, file];
