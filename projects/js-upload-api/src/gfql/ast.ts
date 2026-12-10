import { validateAst, validateAstForWire, type JsonObject } from './validator.js';
export type Match = Record<string, unknown>;
export type NodeOptions = { name?: string; query?: string };
export type EdgeOptions = {
    hops?: number | null; min_hops?: number | null; max_hops?: number | null; output_min_hops?: number | null; output_max_hops?: number | null;
    label_node_hops?: string | null; label_edge_hops?: string | null; label_seeds?: boolean; to_fixed_point?: boolean;
    source_node_match?: Match | null; destination_node_match?: Match | null; source_node_query?: string | null; destination_node_query?: string | null;
    edge_query?: string | null; name?: string | null; include_zero_hop_seed?: boolean;
};
export type AstJson = JsonObject & { type: string };
export type TemporalWire =
    | { type: 'datetime'; value: string; timezone: string }
    | { type: 'date' | 'time'; value: string };

export class DateTimeValue {
    readonly type = 'datetime';
    readonly value: string;
    constructor(value: string | Date, readonly timezone = 'UTC') {
        if (value instanceof Date) {
            if (!Number.isFinite(value.getTime())) throw new TypeError('DateTimeValue requires a valid Date');
            this.value = value.toISOString().replace(/Z$/, '+00:00');
        } else this.value = value;
    }
    to_json(): TemporalWire { return { type: 'datetime', value: this.value, timezone: this.timezone }; }
    toJSON(): TemporalWire { return this.to_json(); }
}
export class DateValue {
    readonly type = 'date';
    constructor(readonly value: string) {}
    to_json(): TemporalWire { return { type: 'date', value: this.value }; }
    toJSON(): TemporalWire { return this.to_json(); }
}
export class TimeValue {
    readonly type = 'time';
    constructor(readonly value: string) {}
    to_json(): TemporalWire { return { type: 'time', value: this.value }; }
    toJSON(): TemporalWire { return this.to_json(); }
}

export class StepColumnRef {
    constructor(readonly alias: string, readonly column: string) {}
    to_json(): { alias: string; column: string } { return { alias: this.alias, column: this.column }; }
}
export type WhereOperator = '==' | '!=' | '<' | '<=' | '>' | '>=';
const whereOperatorNames: Record<WhereOperator, string> = { '==': 'eq', '!=': 'neq', '<': 'lt', '<=': 'le', '>': 'gt', '>=': 'ge' };
export class WhereComparison {
    constructor(readonly left: StepColumnRef, readonly op: WhereOperator, readonly right: StepColumnRef) {}
    to_json(): JsonObject {
        return { [whereOperatorNames[this.op]]: { left: `${this.left.alias}.${this.left.column}`, right: `${this.right.alias}.${this.right.column}` } };
    }
}
export type WhereClause = WhereComparison | JsonObject;
export const col = (alias: string, column: string): StepColumnRef => new StepColumnRef(alias, column);
export const compare = (left: StepColumnRef, op: WhereOperator, right: StepColumnRef): WhereComparison => new WhereComparison(left, op, right);

export function toWire(value: unknown): unknown {
    if (value instanceof Date) return new DateTimeValue(value).to_json();
    if (value && typeof value === 'object' && 'to_json' in value && typeof (value as { to_json?: unknown }).to_json === 'function') {
        return toWire((value as { to_json: () => unknown }).to_json());
    }
    if (Array.isArray(value)) return value.map(toWire);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined).map(([key, item]) => [key, toWire(item)]));
    }
    return value;
}
function filterDictToWire(value: Match | null | undefined): Match {
    if (value === null || value === undefined) return {};
    return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== null && item !== undefined).map(([key, item]) => [key, toWire(item)]));
}
function cleanOptions(options: EdgeOptions): JsonObject {
    const nullAsMissing = new Set(['min_hops', 'max_hops', 'output_min_hops', 'output_max_hops', 'label_node_hops', 'label_edge_hops', 'source_node_match', 'destination_node_match', 'source_node_query', 'destination_node_query', 'edge_query', 'name']);
    return Object.fromEntries(Object.entries(options)
        .filter(([key, value]) => value !== undefined && !(value === null && nullAsMissing.has(key)))
        .map(([key, value]) => [key, key.endsWith('_match') ? filterDictToWire(value as Match | null) : toWire(value)]));
}
export class GFQLNode {
    readonly type = 'Node';
    constructor(readonly filter_dict: Match | null = {}, readonly name?: string | null, readonly query?: string | null) {}
    to_json(): AstJson {
        const out: JsonObject = { type: this.type, filter_dict: filterDictToWire(this.filter_dict) };
        if (this.name !== undefined && this.name !== null) out.name = this.name;
        if (this.query !== undefined && this.query !== null) out.query = this.query;
        validateAstForWire(out); return out as AstJson;
    }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLEdge {
    readonly type = 'Edge';
    constructor(readonly direction: 'forward' | 'reverse' | 'undirected', readonly edge_match: Match | null = {}, readonly options: EdgeOptions = {}) {}
    to_json(): AstJson {
        const { hops = 1, to_fixed_point = false, ...rest } = this.options;
        const options = cleanOptions(rest);
        const ranged = ['min_hops', 'max_hops', 'output_min_hops', 'output_max_hops'].some((key) => options[key] !== undefined) || to_fixed_point;
        const serializedHops = hops === 1 && ranged ? null : hops;
        const out: JsonObject = { type: this.type, hops: serializedHops, to_fixed_point, direction: this.direction };
        if (this.edge_match !== null && Object.keys(filterDictToWire(this.edge_match)).length) out.edge_match = filterDictToWire(this.edge_match);
        Object.assign(out, options); validateAstForWire(out); return out as AstJson;
    }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLChain {
    readonly type = 'Chain';
    constructor(readonly chain: unknown[], readonly where?: WhereClause[] | null) { validateAstForWire({ type: this.type, chain: this.chain.map(toWire) }); }
    to_json(): AstJson {
        const out: JsonObject = { type: this.type, chain: this.chain.map(toWire) };
        const where = this.where == null ? [] : this.where;
        if (where.length) out.where = toWire(where);
        validateAstForWire(out); return out as AstJson;
    }
    toJSON(): AstJson { return this.to_json(); }
}
export type Chain = GFQLChain;
export interface ChainBuilder { (ops: unknown[], where?: WhereClause[] | null): GFQLChain; new (ops: unknown[], where?: WhereClause[] | null): GFQLChain; }
function buildChain(ops: unknown[], where?: WhereClause[] | null): GFQLChain { return new GFQLChain(ops, where); }
buildChain.prototype = GFQLChain.prototype;
export const chain = buildChain as ChainBuilder;
export const Chain = chain;
export class GFQLLet {
    readonly type = 'Let';
    constructor(readonly bindings: Record<string, unknown>) {}
    to_json(): AstJson { const out: JsonObject = { type: this.type, bindings: toWire(this.bindings) as JsonObject }; validateAstForWire(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLRef {
    readonly type = 'Ref';
    constructor(readonly ref: string, readonly chain: unknown[] = []) { validateAstForWire({ type: this.type, ref, chain: this.chain.map(toWire) }); }
    to_json(): AstJson { const out: JsonObject = { type: this.type, ref: this.ref, chain: this.chain.map(toWire) }; validateAstForWire(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLCall {
    readonly type = 'Call';
    constructor(readonly function_name: string, readonly params: Record<string, unknown> = {}) {}
    to_json(): AstJson { const out: JsonObject = { type: this.type, function: this.function_name, params: toWire(this.params) }; validateAstForWire(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLRemote {
    readonly type = 'RemoteGraph';
    constructor(readonly dataset_id: string) {}
    to_json(): AstJson { const out: JsonObject = { type: this.type, dataset_id: this.dataset_id }; validateAstForWire(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export type GFQLOperation = GFQLNode | GFQLEdge | GFQLChain | GFQLLet | GFQLRef | GFQLCall | GFQLRemote | AstJson;
export function n(filter_dict: Match | null = {}, nameOrOptions: string | NodeOptions = {}, query?: string): GFQLNode {
    const name = typeof nameOrOptions === 'string' ? nameOrOptions : nameOrOptions.name;
    const resolvedQuery = typeof nameOrOptions === 'string' ? query : nameOrOptions.query;
    return new GFQLNode(filter_dict, name, resolvedQuery);
}
export function edge(direction: GFQLEdge['direction'], edge_match: Match | null = {}, options: EdgeOptions = {}): GFQLEdge { return new GFQLEdge(direction, edge_match, options); }
export const e_forward = (edge_match: Match | null = {}, options: EdgeOptions = {}): GFQLEdge => edge('forward', edge_match, options);
export const e_reverse = (edge_match: Match | null = {}, options: EdgeOptions = {}): GFQLEdge => edge('reverse', edge_match, options);
export const e_undirected = (edge_match: Match | null = {}, options: EdgeOptions = {}): GFQLEdge => edge('undirected', edge_match, options);
export const e = e_undirected;
export const let_ = (bindings: Record<string, unknown>): GFQLLet => new GFQLLet(bindings);
export { let_ as let };
export const ref = (name: string, ops: unknown[] = []): GFQLRef => new GFQLRef(name, ops);
export const call = (function_name: string, params: Record<string, unknown> = {}): GFQLCall => new GFQLCall(function_name, params);
export const remote = (dataset_id: string): GFQLRemote => new GFQLRemote(dataset_id);
export function toJSON(value: unknown): unknown { return toWire(value); }
export function fromJSON(value: unknown): AstJson { validateAst(value); return structuredClone(value) as AstJson; }
