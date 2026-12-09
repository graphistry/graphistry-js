import type { Observable as RxObservable, OperatorFunction, Subscription } from 'rxjs';

export type GraphType = 'point' | 'edge';
export type Variation = 'categorical' | 'continuous';
export type GraphistryOperator = OperatorFunction<GraphistryState, GraphistryStateData>;
export type ColorMapping = readonly string[] | Readonly<Record<string, string>>;
export type EncodingOption = string | readonly [string, Variation?, ColorMapping?];
export type IconOption = string | readonly [string, Readonly<Record<string, string>>];
export type AxisRow = Readonly<Record<string, unknown>>;
export type AxisConfiguration = readonly AxisRow[] | { rows?: readonly AxisRow[]; x?: unknown; y?: unknown; z?: unknown };
export type PanelName = 'filters' | 'exclusions' | 'scene' | 'labels' | 'layout' | 'none';
export type SelectionUpdate = { point: readonly unknown[]; edge: readonly unknown[]; [key: string]: unknown };
export type LabelEvent = { id?: string | number; tag?: string; pageX?: number; pageY?: number; [key: string]: unknown };
export type GraphistryCallback<T = unknown> = (error: Error | null, result?: T) => void;

export interface GraphistryJSOptions {
  /** Exact origin required for init messages; omitted to learn and pin the first accepted origin. */
  expectedOrigin?: string;
}

export interface GraphistryModels {
  model: unknown;
  view: unknown;
  workbook: unknown;
}

type ChainMethodName =
  | 'encodeColor' | 'resetColor' | 'encodePointColor' | 'resetPointColor' | 'encodeEdgeColor' | 'resetEdgeColor'
  | 'encodeAxis' | 'encodeIcons' | 'resetIcons' | 'encodePointIcons' | 'encodeEdgeIcons' | 'resetEdgeIcons'
  | 'encodeSize' | 'resetSize' | 'encodePointSize' | 'resetPointSize' | 'togglePanel' | 'toggleClustering'
  | 'encodeDefaultIcons' | 'encodeDefaultPointIcons' | 'encodeDefaultEdgeIcons' | 'encodeDefaultSize'
  | 'encodeDefaultPointSize' | 'encodeDefaultEdgeSize' | 'encodeDefaultColor' | 'encodeDefaultPointColor'
  | 'encodeDefaultEdgeColor' | 'toggleInspector' | 'toggleTimebars' | 'toggleHistograms' | 'tickClustering'
  | 'autocenter' | 'getCurrentWorkbook' | 'saveWorkbook' | 'toggleToolbar' | 'addFilter' | 'addFilters'
  | 'resetFilters' | 'addExclusion' | 'addExclusions' | 'resetExclusions' | 'setSelectionExternal'
  | 'setHighlightExternal' | 'updateSetting' | 'updateZoom';

/** Observable-chain methods added by graphistryJS to each stream and emitted state. */
export type GraphistryStateChain =
  { [K in ChainMethodName]: (...args: any[]) => Subscription }
  & { [K in `${ChainMethodName}CB`]: (...args: any[]) => Subscription }
  & {
    labelUpdates(g?: GraphistryState): RxObservable<RxObservable<LabelEvent>>;
    subscribeLabels(options: { g: GraphistryState; onChange?: (event: LabelEvent) => void; onExit?: (event: LabelEvent) => void; onError?: (error: unknown) => void }): Subscription;
    selectionUpdates(g: GraphistryState, options?: { withColumns?: boolean; pageSize?: number }): RxObservable<SelectionUpdate>;
    playUpdates(g: GraphistryState): RxObservable<unknown>;
  };

export interface GraphistryStateData {
  subscriptionAPIVersion: number;
  iFrame: HTMLIFrameElement;
  models: GraphistryModels;
  result: unknown;
  targetOrigin: string;
  expectedOrigin?: string;
  workbook: unknown;
  view: unknown;
  clone(): GraphistryStateData;
  updateStateWithResult(result: unknown): GraphistryStateData;
}

export interface GraphistryState extends GraphistryStateData, GraphistryStateChain {}

export interface GraphistryLegacyObservable<T> extends RxObservable<T> {
  do(effect: (value: T) => unknown): GraphistryLegacyObservable<T>;
  map<R>(project: (value: T, index: number) => R): GraphistryLegacyObservable<R>;
  switchMap<R>(project: (value: T, index: number) => RxObservable<R>): GraphistryLegacyObservable<R>;
}

export interface GraphistryStream extends RxObservable<GraphistryState>, GraphistryStateChain {
  do(effect: (value: GraphistryState) => unknown): GraphistryLegacyObservable<GraphistryState>;
  map<T>(project: (value: GraphistryState, index: number) => T): RxObservable<T>;
  switchMap<T>(project: (value: GraphistryState, index: number) => RxObservable<T>): RxObservable<T>;
}

export declare class Dataset { constructor(...args: any[]); [key: string]: any; }
export declare class File { constructor(...args: any[]); [key: string]: any; }
export declare class EdgeFile { constructor(...args: any[]); [key: string]: any; }
export declare class NodeFile { constructor(...args: any[]); [key: string]: any; }
export declare class Client {
  constructor(username: string, password: string, org?: string, protocol?: string, host?: string, clientProtocolHostname?: string, version?: string);
  version: string;
  [key: string]: any;
}
export declare class ClientPKey {
  constructor(personalKeyId: string, personalKeySecret: string, org?: string, protocol?: string, host?: string, clientProtocolHostname?: string, version?: string);
  version: string;
  [key: string]: any;
}

export declare function makeCaller(modelName: 'view' | 'workbook', ...args: any[]): GraphistryOperator;
export declare function makeCallerJSON(modelName: 'view' | 'workbook', ...args: any[]): GraphistryOperator;
export declare function makeGetter(modelName: 'view' | 'workbook', ...args: any[]): GraphistryOperator;
export declare function makeGetterJSON(modelName: 'view' | 'workbook', ...args: any[]): GraphistryOperator;
export declare function makeSetterWithModel(modelName: 'view' | 'workbook', valuesFromModel: unknown): GraphistryOperator;
export declare function makeSetter(modelName: 'view' | 'workbook', ...values: unknown[]): GraphistryOperator;
export declare function encodeColor(graphType?: GraphType, attribute?: string | null, variation?: Variation, colorsOrMapping?: ColorMapping): GraphistryOperator;
export declare function resetColor(graphType?: GraphType): GraphistryOperator;
export declare function encodePointColor(options?: EncodingOption): GraphistryOperator;
export declare function resetPointColor(): GraphistryOperator;
export declare function encodeEdgeColor(options?: EncodingOption): GraphistryOperator;
export declare function resetEdgeColor(): GraphistryOperator;
export declare function encodeAxis(axis?: AxisConfiguration | null): GraphistryOperator;
export declare function encodeIcons(graphType?: GraphType, attribute?: string, mapping?: unknown): GraphistryOperator;
export declare function resetIcons(graphType?: GraphType): GraphistryOperator;
export declare function encodePointIcons(options?: IconOption): GraphistryOperator;
export declare function resetPointIcons(): GraphistryOperator;
export declare function encodeEdgeIcons(options?: IconOption): GraphistryOperator;
export declare function resetEdgeIcons(): GraphistryOperator;
export declare function encodeSize(graphType?: GraphType, attribute?: string, mapping?: unknown): GraphistryOperator;
export declare function resetSize(graphType?: GraphType): GraphistryOperator;
export declare function encodePointSize(options?: EncodingOption): GraphistryOperator;
export declare function resetPointSize(): GraphistryOperator;
export declare function togglePanel(panel?: PanelName | readonly [PanelName, boolean?], turnOn?: boolean): GraphistryOperator;
export declare function toggleClustering(selected?: boolean): GraphistryOperator;
export declare function encodeDefaultIcons(graphType?: GraphType, attribute?: string, mapping?: unknown): GraphistryOperator;
export declare function encodeDefaultPointIcons(options?: IconOption): GraphistryOperator;
export declare function encodeDefaultEdgeIcons(options?: IconOption): GraphistryOperator;
export declare function encodeDefaultSize(graphType?: GraphType, attribute?: string, mapping?: unknown): GraphistryOperator;
export declare function encodeDefaultPointSize(options?: EncodingOption): GraphistryOperator;
export declare function encodeDefaultEdgeSize(options?: EncodingOption): GraphistryOperator;
export declare function encodeDefaultColor(graphType?: GraphType, attribute?: string | null, variation?: Variation, colorsOrMapping?: ColorMapping): GraphistryOperator;
export declare function encodeDefaultPointColor(options?: EncodingOption): GraphistryOperator;
export declare function encodeDefaultEdgeColor(options?: EncodingOption): GraphistryOperator;
export declare function toggleInspector(turnOn?: boolean): GraphistryOperator;
export declare function toggleTimebars(turnOn?: boolean): GraphistryOperator;
export declare function toggleHistograms(turnOn?: boolean): GraphistryOperator;
export declare function tickClustering(ticks?: number): GraphistryOperator;
export declare function autocenter(percentile?: number): GraphistryOperator;
export declare function getCurrentWorkbook(): GraphistryOperator;
export declare function saveWorkbook(): GraphistryOperator;
export declare function toggleToolbar(show?: boolean): GraphistryOperator;
export declare function addFilter(expression: string): GraphistryOperator;
export declare function addFilters(expressions: readonly string[]): GraphistryOperator;
export declare function resetFilters(): GraphistryOperator;
export declare function addExclusion(expression: string): GraphistryOperator;
export declare function addExclusions(expressions: readonly string[]): GraphistryOperator;
export declare function resetExclusions(): GraphistryOperator;
export declare function setSelectionExternal(selection?: { point?: readonly unknown[]; edge?: readonly unknown[] }): GraphistryOperator;
export declare function setHighlightExternal(selection?: { point?: readonly unknown[]; edge?: readonly unknown[]; darken?: boolean }): GraphistryOperator;
export declare function updateSetting(name: string, value: unknown): GraphistryOperator;
export declare function updateZoom(level: number): GraphistryOperator;
export declare function selectionUpdates(g: GraphistryState, options?: { withColumns?: boolean; pageSize?: number }): RxObservable<SelectionUpdate>;
export declare function subscribeSelections(options: { onChange: (selection: SelectionUpdate) => void; g: GraphistryState }): Subscription;
export declare function labelUpdates(g?: GraphistryState): RxObservable<RxObservable<LabelEvent>>;
export declare function subscribeLabels(options: { onChange?: (event: LabelEvent) => void; onExit?: (event: LabelEvent) => void; onError?: (error: unknown) => void; g: GraphistryState }): Subscription;
export declare function playUpdates(g: GraphistryState): RxObservable<unknown>;
export declare function graphistryJS(iFrame: HTMLElement | null, options?: GraphistryJSOptions): GraphistryStream;
export declare const GraphistryJS: typeof graphistryJS;

export { ajax } from 'rxjs/ajax';
export { catchError, concatMap, delay, filter, first, isEmpty, last, map, mergeMap, mergeAll, scan, share, shareReplay, startWith, switchMap, take, takeLast, tap } from 'rxjs/operators';
export { forkJoin, fromEvent, Observable, of, pipe, ReplaySubject, Subject, timer } from 'rxjs';

declare const Graphistry: typeof import('./index.js');
export default Graphistry;
