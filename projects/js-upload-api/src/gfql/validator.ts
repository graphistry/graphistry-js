/** Decoder shape rules follow pinned PyGraphistry compute/ast.py, compute/chain.py, predicates/from_json.py, and gfql/same_path_types.py. */
export type JsonObject = Record<string, unknown>;
export type PredicateType =
    | 'GT' | 'LT' | 'GE' | 'LE' | 'EQ' | 'NE' | 'Between' | 'IsIn' | 'IsNA' | 'NotNA' | 'Duplicated'
    | 'Contains' | 'Startswith' | 'Endswith' | 'Match' | 'Fullmatch' | 'IsNumeric' | 'IsAlpha' | 'IsDigit'
    | 'IsLower' | 'IsUpper' | 'IsSpace' | 'IsAlnum' | 'IsDecimal' | 'IsTitle' | 'IsNull' | 'NotNull'
    | 'IsMonthStart' | 'IsMonthEnd' | 'IsQuarterStart' | 'IsQuarterEnd' | 'IsYearStart' | 'IsYearEnd' | 'IsLeapYear'
    | 'AllOf';
const object = (v: unknown): v is JsonObject => !!v && typeof v === 'object' && !Array.isArray(v);
const fail = (path: string, message: string): never => { throw new TypeError(`Invalid GFQL ${path}: ${message}`); };
const string = (v: unknown, path: string): void => { if (typeof v !== 'string') fail(path, 'expected string'); };
const optionalString = (v: JsonObject, key: string, path: string): void => { if (key in v && v[key] !== null) string(v[key], `${path}.${key}`); };
const bool = (v: unknown, path: string): void => { if (typeof v !== 'boolean') fail(path, 'expected boolean'); };
const integer = (v: unknown, path: string, minimum?: number): void => {
    if (typeof v !== 'number' || !Number.isInteger(v) || (minimum !== undefined && v < minimum)) fail(path, `expected integer${minimum === undefined ? '' : ` >= ${minimum}`}`);
};
const required = (o: JsonObject, keys: string[], path: string): void => { for (const key of keys) if (!(key in o)) fail(path, `missing '${key}'`); };
function map(v: unknown, path: string): asserts v is JsonObject { if (!object(v)) fail(path, 'expected object'); }
const jsonValue = (v: unknown, path: string, seen = new Set<object>()): void => {
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return;
    if (typeof v === 'number' && Number.isFinite(v)) return;
    if (Array.isArray(v)) { if (seen.has(v)) fail(path, 'cyclic value is not JSON serializable'); seen.add(v); v.forEach((item, i) => jsonValue(item, `${path}[${i}]`, seen)); seen.delete(v); return; }
    if (object(v)) { if (seen.has(v)) fail(path, 'cyclic value is not JSON serializable'); seen.add(v); for (const [key, item] of Object.entries(v)) jsonValue(item, `${path}.${key}`, seen); seen.delete(v); return; }
    fail(path, 'expected JSON-serializable value');
};
const noArgPredicates = new Set<PredicateType>([
    'IsNA', 'NotNA', 'IsNumeric', 'IsAlpha', 'IsDigit', 'IsLower', 'IsUpper', 'IsSpace', 'IsAlnum', 'IsDecimal', 'IsTitle',
    'IsNull', 'NotNull', 'IsMonthStart', 'IsMonthEnd', 'IsQuarterStart', 'IsQuarterEnd', 'IsYearStart', 'IsYearEnd', 'IsLeapYear'
]);
const predicateKeys: Record<string, string[]> = {
    GT: ['val'], LT: ['val'], GE: ['val'], LE: ['val'], EQ: ['val'], NE: ['val'],
    Between: ['lower', 'upper', 'inclusive'], IsIn: ['options'], Duplicated: ['keep'],
    Contains: ['pat', 'case', 'flags', 'na', 'regex'], Match: ['pat', 'case', 'flags', 'na'], Fullmatch: ['pat', 'case', 'flags', 'na'],
    Startswith: ['pat', 'case', 'na'], Endswith: ['pat', 'case', 'na'],
};
const predicateTypes = new Set<string>([...Array.from(noArgPredicates), ...Object.keys(predicateKeys), 'AllOf']);
function rejectExtraKeys(value: JsonObject, allowed: string[], path: string): void {
    for (const key of Object.keys(value)) if (!allowed.includes(key)) fail(`${path}.${key}`, 'unexpected field');
}
function validCalendarDate(year: number, month: number, day: number): boolean {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return year > 0 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
}
function validIsoDate(value: string): boolean {
    let match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
    if (match) return validCalendarDate(Number(match[1]), Number(match[2] ?? 1), Number(match[3] ?? 1));
    match = /^(\d{4})(\d{2})(\d{2})?$/.exec(value);
    if (match) return validCalendarDate(Number(match[1]), Number(match[2]), Number(match[3] ?? 1));
    match = /^(\d{4})-?(\d{3})$/.exec(value);
    if (match) {
        const year = Number(match[1]), ordinal = Number(match[2]);
        const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
        return year > 0 && ordinal >= 1 && ordinal <= (leap ? 366 : 365);
    }
    match = /^(\d{4})-?W(\d{2})(?:-?([1-7]))?$/i.exec(value);
    if (match) {
        const year = Number(match[1]), week = Number(match[2]), day = Number(match[3] ?? 1);
        const jan4 = new Date(0);
        jan4.setUTCFullYear(year, 0, 4);
        jan4.setUTCHours(0, 0, 0, 0);
        const weekOneMonday = jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 86400000;
        const actual = new Date(weekOneMonday + ((week - 1) * 7 + day - 1) * 86400000);
        return year > 0 && week >= 1 && week <= 53 && actual.getUTCFullYear() === year;
    }
    return false;
}
function validIsoTime(value: string, allowTimezone: boolean): boolean {
    const match = /^(\d{2})(?::?(\d{2}))?(?::?(\d{2})(?:[.,](\d+))?)?(Z|[+-]\d{2}(?::?\d{2})?)?$/i.exec(value);
    if (!match || (!allowTimezone && match[5])) return false;
    const hour = Number(match[1]), minute = Number(match[2] ?? 0), second = Number(match[3] ?? 0);
    const fraction = match[4];
    const offset = match[5];
    const offsetMatch = offset && /^[+-](\d{2})(?::?(\d{2}))?$/.exec(offset);
    if (hour > 24 || minute > 59 || second > 59) return false;
    if (hour === 24 && (minute !== 0 || second !== 0 || (fraction !== undefined && /[1-9]/.test(fraction)))) return false;
    return !offsetMatch || (Number(offsetMatch[1]) <= 23 && Number(offsetMatch[2] ?? 0) <= 59);
}
function validIsoDateTime(value: string): boolean {
    const separator = value.search(/[Tt ]/);
    const date = separator < 0 ? value : value.slice(0, separator);
    const time = separator < 0 ? undefined : value.slice(separator + 1);
    return validIsoDate(date) && (time === undefined || (time.length > 0 && validIsoTime(time, true)));
}
function validTemporalString(type: 'datetime' | 'date' | 'time', value: string): boolean {
    if (type === 'datetime' || type === 'date') return validIsoDateTime(value);
    if (/[Tt ]/.test(value)) return validIsoDateTime(value);
    // PyGraphistry parses a bare TimeValue with strptime('%H:%M:%S').
    const match = /^(\d{2}):(\d{2}):(\d{2})$/.exec(value);
    return !!match && Number(match[1]) < 24 && Number(match[2]) < 60 && Number(match[3]) < 60;
}
function temporalValue(value: unknown, path: string): boolean {
    if (!object(value) || !['datetime', 'date', 'time'].includes(String(value.type))) return false;
    const type = value.type as 'datetime' | 'date' | 'time';
    const keys = type === 'datetime' ? ['type', 'value', 'timezone'] : ['type', 'value'];
    rejectExtraKeys(value, keys, path);
    required(value, ['type', 'value'], path);
    string(value.value, `${path}.value`);
    if (!validTemporalString(type, value.value as string)) fail(`${path}.value`, `expected valid ISO ${type}`);
    if (type === 'datetime' && 'timezone' in value) string(value.timezone, `${path}.timezone`);
    return true;
}
function comparisonValue(value: unknown, path: string, allowBuilderExtensions: boolean): void {
    if ((allowBuilderExtensions && typeof value === 'string') || (typeof value === 'number' && Number.isFinite(value)) || typeof value === 'boolean') return;
    return fail(path, 'expected a number');
}
function betweenValue(value: unknown, path: string): 'number' {
    if ((typeof value === 'number' && Number.isFinite(value)) || typeof value === 'boolean') return 'number';
    return fail(path, 'expected a number');
}
function rejectTemporalOutsideIsInOptions(value: unknown, path: string): void {
    if (temporalValue(value, path)) return fail(path, 'tagged temporal values are only supported as direct IsIn options');
    if (Array.isArray(value)) { value.forEach((item, i) => rejectTemporalOutsideIsInOptions(item, `${path}[${i}]`)); return; }
    if (object(value)) {
        for (const [key, item] of Object.entries(value)) {
            if (value.type === 'IsIn' && key === 'options' && Array.isArray(item)) {
                item.forEach((option, i) => { if (!temporalValue(option, `${path}.${key}[${i}]`)) rejectTemporalOutsideIsInOptions(option, `${path}.${key}[${i}]`); });
            } else rejectTemporalOutsideIsInOptions(item, `${path}.${key}`);
        }
    }
}
function stringOrStringList(v: unknown, path: string): void {
    if (typeof v === 'string') return;
    if (Array.isArray(v) && v.every((item) => typeof item === 'string')) return;
    fail(path, 'expected a string or list of strings');
}
function validatePredicateInternal(value: unknown, path: string, allowStringComparison: boolean): asserts value is JsonObject {
    map(value, path);
    const type = value.type;
    if (typeof type !== 'string') return fail(`${path}.type`, `unsupported predicate type '${String(type)}'`);
    if (!predicateTypes.has(type)) return fail(`${path}.type`, `unsupported predicate type '${type}'`);
    if (noArgPredicates.has(type as PredicateType)) { rejectExtraKeys(value, ['type'], path); return; }
    if (type === 'AllOf') {
        required(value, ['predicates'], path);
        if (!Array.isArray(value.predicates) || value.predicates.length < 1) fail(`${path}.predicates`, 'expected a non-empty array');
        const predicates = value.predicates as unknown[];
        predicates.forEach((predicate, i) => validatePredicateInternal(predicate, `${path}.predicates[${i}]`, allowStringComparison));
        return;
    }
    rejectExtraKeys(value, ['type', ...(predicateKeys[type] ?? [])], path);
    switch (type) {
        case 'GT': case 'LT': case 'GE': case 'LE': case 'EQ': case 'NE':
            required(value, ['val'], path); comparisonValue(value.val, `${path}.val`, allowStringComparison); return;
        case 'Between': {
            required(value, ['lower', 'upper'], path);
            const lower = betweenValue(value.lower, `${path}.lower`);
            const upper = betweenValue(value.upper, `${path}.upper`);
            if (lower !== upper) fail(path, 'Between bounds must both be numeric or both be temporal');
            if ('inclusive' in value) bool(value.inclusive, `${path}.inclusive`);
            return;
        }
        case 'IsIn': {
            required(value, ['options'], path);
            if (!Array.isArray(value.options)) fail(`${path}.options`, 'expected array');
            const options = value.options as unknown[];
            const temporal = options.some((option, i) => temporalValue(option, `${path}.options[${i}]`));
            const numeric = options.some((option) => typeof option === 'number' || typeof option === 'boolean');
            if (temporal && numeric) fail(`${path}.options`, 'cannot mix temporal and numeric values in IsIn');
            rejectTemporalOutsideIsInOptions(value, path);
            jsonValue(value.options, `${path}.options`);
            return;
        }
        case 'Duplicated': if ('keep' in value && value.keep !== false && value.keep !== 0 && value.keep !== 'first' && value.keep !== 'last') fail(`${path}.keep`, "expected 'first', 'last', or false"); return;
        case 'Contains': case 'Match': case 'Fullmatch':
            required(value, ['pat'], path); string(value.pat, `${path}.pat`);
            if ('case' in value) bool(value.case, `${path}.case`);
            if ('flags' in value) integer(value.flags, `${path}.flags`);
            if ('na' in value && value.na !== null) bool(value.na, `${path}.na`);
            if ('regex' in value) bool(value.regex, `${path}.regex`);
            return;
        case 'Startswith': case 'Endswith':
            required(value, ['pat'], path); stringOrStringList(value.pat, `${path}.pat`);
            if ('case' in value) bool(value.case, `${path}.case`);
            if ('na' in value && value.na !== null) bool(value.na, `${path}.na`);
            return;
        default: fail(path, `unsupported predicate type '${type}'`);
    }
}
export function validatePredicate(value: unknown, path = 'predicate'): asserts value is JsonObject {
    validatePredicateInternal(value, path, false);
}
/** Builder validation follows PyGraphistry to_json; Python from_json has a known EQ(string) divergence. */
export function validatePredicateForWire(value: unknown, path = 'predicate'): asserts value is JsonObject {
    validatePredicateInternal(value, path, true);
}
function internalColumn(name: string): boolean {
    const prefix = '__gfql_'; const suffix = '__';
    return name.startsWith(prefix) && name.endsWith(suffix) && name.length > prefix.length + suffix.length;
}
function validateMatch(value: unknown, path: string, wire: boolean): void {
    map(value, path);
    for (const [key, item] of Object.entries(value)) {
        if (internalColumn(key)) fail(`${path}.${key}`, 'reserved internal GFQL column');
        if (item === null) continue; // PyGraphistry drops null filter entries on serialization.
        if (object(item)) validatePredicateInternal(item, `${path}.${key}`, wire); // PyGraphistry parses every dict value as predicate JSON.
        else jsonValue(item, `${path}.${key}`);
    }
}
function validateColumnReference(value: unknown, path: string): void {
    string(value, path);
    const dot = (value as string).indexOf('.');
    if (dot <= 0 || dot === (value as string).length - 1) fail(path, 'expected alias.column');
}
const whereOps = new Set(['eq', 'neq', 'gt', 'lt', 'ge', 'le']);
function validateWhere(value: unknown, path: string): void {
    if (value === null) return;
    if (!Array.isArray(value)) fail(path, 'expected an array');
    const entries = value as unknown[];
    entries.forEach((entry, i) => {
        const clausePath = `${path}[${i}]`;
        map(entry, clausePath);
        const keys = Object.keys(entry);
        if (keys.length !== 1 || !whereOps.has(keys[0])) fail(clausePath, 'expected one supported comparison operator');
        const payload = entry[keys[0]];
        map(payload, `${clausePath}.${keys[0]}`);
        required(payload, ['left', 'right'], `${clausePath}.${keys[0]}`);
        validateColumnReference(payload.left, `${clausePath}.${keys[0]}.left`);
        validateColumnReference(payload.right, `${clausePath}.${keys[0]}.right`);
    });
}
function validateAstInternal(value: unknown, path: string, wire: boolean): asserts value is JsonObject {
    map(value, path);
    const type = value.type;
    if (typeof type !== 'string') return fail(`${path}.type`, 'expected string');
    switch (type) {
        case 'Node':
            if (value.filter_dict !== undefined && value.filter_dict !== null) validateMatch(value.filter_dict, `${path}.filter_dict`, wire);
            optionalString(value, 'name', path); optionalString(value, 'query', path); return;
        case 'Edge':
            required(value, ['direction'], path);
            if (value.hops !== undefined && value.hops !== null) integer(value.hops, `${path}.hops`, 1);
            if (value.to_fixed_point !== undefined) bool(value.to_fixed_point, `${path}.to_fixed_point`);
            if (!['forward', 'reverse', 'undirected'].includes(value.direction as string)) fail(`${path}.direction`, 'expected forward, reverse, or undirected');
            for (const key of ['edge_match', 'source_node_match', 'destination_node_match']) if (key in value && value[key] !== null) validateMatch(value[key], `${path}.${key}`, wire);
            for (const key of ['edge_query', 'source_node_query', 'destination_node_query', 'name', 'label_node_hops', 'label_edge_hops']) optionalString(value, key, path);
            for (const key of ['min_hops', 'max_hops', 'output_min_hops', 'output_max_hops']) if (key in value && value[key] !== null) integer(value[key], `${path}.${key}`, 0);
            if (typeof value.min_hops === 'number' && typeof value.max_hops === 'number' && value.min_hops > value.max_hops) fail(path, 'min_hops cannot exceed max_hops');
            if (typeof value.output_min_hops === 'number' && typeof value.output_max_hops === 'number' && value.output_min_hops > value.output_max_hops) fail(path, 'output_min_hops cannot exceed output_max_hops');
            if (typeof value.output_min_hops === 'number' && typeof value.max_hops === 'number' && value.output_min_hops > value.max_hops) fail(path, 'output_min_hops cannot exceed max_hops');
            if (typeof value.output_max_hops === 'number' && typeof value.min_hops === 'number' && value.output_max_hops < value.min_hops) fail(path, 'output_max_hops cannot be below min_hops');
            for (const key of ['label_seeds', 'include_zero_hop_seed']) if (key in value) bool(value[key], `${path}.${key}`); return;
        case 'Chain':
            required(value, ['chain'], path);
            if (!Array.isArray(value.chain)) fail(`${path}.chain`, 'expected array');
            const astChain = value.chain as unknown[];
            astChain.forEach((op, i) => {
                if (object(op) && op.type === 'Chain') fail(`${path}.chain[${i}]`, 'nested Chain is not a supported AST operation');
                validateAstInternal(op, `${path}.chain[${i}]`, wire);
            });
            if ('where' in value) validateWhere(value.where, `${path}.where`); return;
        case 'Let': case 'QueryDAG':
            required(value, ['bindings'], path); map(value.bindings, `${path}.bindings`);
            for (const [key, op] of Object.entries(value.bindings)) validateAstInternal(op, `${path}.bindings.${key}`, wire); return;
        case 'Ref':
            required(value, ['ref', 'chain'], path); string(value.ref, `${path}.ref`);
            if (!(value.ref as string).length) fail(`${path}.ref`, 'must not be empty');
            if (!Array.isArray(value.chain)) fail(`${path}.chain`, 'expected array');
            const refChain = value.chain as unknown[];
            refChain.forEach((op, i) => {
                if (object(op) && op.type === 'Chain') fail(`${path}.chain[${i}]`, 'nested Chain is not a supported AST operation');
                validateAstInternal(op, `${path}.chain[${i}]`, wire);
            }); return;
        case 'RemoteGraph': required(value, ['dataset_id'], path); string(value.dataset_id, `${path}.dataset_id`); if (!(value.dataset_id as string).length) fail(`${path}.dataset_id`, 'must not be empty'); return;
        case 'Call':
            required(value, ['function'], path); string(value.function, `${path}.function`);
            if (!(value.function as string).length) fail(`${path}.function`, 'must not be empty');
            if (value.params === undefined) return; // PyGraphistry defaults omitted params to {}.
            map(value.params, `${path}.params`); rejectTemporalOutsideIsInOptions(value.params, `${path}.params`); jsonValue(value.params, `${path}.params`);
            // Function safelist and per-function params are validated server-side; porting the full Python table is intentionally deferred.
            return;
        default: fail(`${path}.type`, `unsupported AST type '${type}'`);
    }
}
export function validateAst(value: unknown, path = 'root'): asserts value is JsonObject {
    validateAstInternal(value, path, false);
}
/** Builder validation follows PyGraphistry to_json; see the EQ(string) decoder divergence. */
export function validateAstForWire(value: unknown, path = 'root'): asserts value is JsonObject {
    validateAstInternal(value, path, true);
}
export function validateAstArray(ops: unknown, path = 'ops'): asserts ops is JsonObject[] {
    if (!Array.isArray(ops)) fail(path, 'expected array');
    const values = ops as unknown[];
    values.forEach((op, i) => validateAstInternal(op, `${path}[${i}]`, false));
}
