import { toWire } from './ast.js';
import { validatePredicateForWire, type JsonObject, type PredicateType } from './validator.js';
function containsTemporal(value: unknown): boolean {
    if (value instanceof Date) return true;
    if (Array.isArray(value)) return value.some(containsTemporal);
    if (value && typeof value === 'object') {
        if ('type' in value && ['datetime', 'date', 'time'].includes(String((value as { type?: unknown }).type))) return true;
        return Object.values(value).some(containsTemporal);
    }
    return false;
}

export class GFQLPredicate<T extends PredicateType = PredicateType> {
    readonly type: T;
    private readonly fields: JsonObject;
    constructor(type: T, fields: JsonObject = {}) { this.type = type; this.fields = fields; }
    to_json(): JsonObject {
        if (['GT', 'LT', 'GE', 'LE', 'EQ', 'NE'].includes(this.type) && containsTemporal(this.fields.val)) {
            throw new TypeError(`temporal values are not supported in ${this.type} by the GFQL wire format at PyGraphistry 0.57`);
        }
        if (this.type === 'Between' && (containsTemporal(this.fields.lower) || containsTemporal(this.fields.upper))) {
            throw new TypeError(`temporal values are not supported in ${this.type} by the GFQL wire format at PyGraphistry 0.57`);
        }
        const out = toWire({ type: this.type, ...this.fields }) as JsonObject;
        validatePredicateForWire(out); return out;
    }
    toJSON(): JsonObject { return this.to_json(); }
}
const pred = (type: PredicateType, fields: JsonObject = {}): GFQLPredicate => new GFQLPredicate(type, fields);
export const gt = (val: unknown) => pred('GT', { val }); export const lt = (val: unknown) => pred('LT', { val });
export const ge = (val: unknown) => pred('GE', { val }); export const le = (val: unknown) => pred('LE', { val });
export const eq = (val: unknown) => pred('EQ', { val }); export const ne = (val: unknown) => pred('NE', { val });
export const between = (lower: unknown, upper: unknown, options: { inclusive?: boolean } = {}) => pred('Between', { lower, upper, inclusive: options.inclusive === undefined ? true : options.inclusive });
export const is_in = (options: unknown[]) => pred('IsIn', { options });
export const duplicated = (keep: 'first' | 'last' | false = 'first') => pred('Duplicated', { keep });
export const all_of = (...predicates: GFQLPredicate[]) => pred('AllOf', { predicates });
export const isna = () => pred('IsNA'); export const notna = () => pred('NotNA');
export const contains = (pat: string, options: { case?: boolean; flags?: number; na?: boolean | null; regex?: boolean } = {}) => pred('Contains', {
    pat, case: options.case === undefined ? true : options.case, flags: options.flags === undefined ? 0 : options.flags,
    na: options.na === undefined ? null : options.na, regex: options.regex === undefined ? true : options.regex
});
export const startswith = (pat: string | string[], options: { case?: boolean; na?: boolean | null } = {}) => pred('Startswith', {
    pat, case: options.case === undefined ? true : options.case, na: options.na === undefined ? null : options.na
});
export const endswith = (pat: string | string[], options: { case?: boolean; na?: boolean | null } = {}) => pred('Endswith', {
    pat, case: options.case === undefined ? true : options.case, na: options.na === undefined ? null : options.na
});
export const match = (pat: string, options: { case?: boolean; flags?: number; na?: boolean | null } = {}) => pred('Match', {
    pat, case: options.case === undefined ? true : options.case, flags: options.flags === undefined ? 0 : options.flags,
    na: options.na === undefined ? null : options.na
});
export const fullmatch = (pat: string, options: { case?: boolean; flags?: number; na?: boolean | null } = {}) => pred('Fullmatch', {
    pat, case: options.case === undefined ? true : options.case, flags: options.flags === undefined ? 0 : options.flags,
    na: options.na === undefined ? null : options.na
});
export const isnumeric = () => pred('IsNumeric'); export const isalpha = () => pred('IsAlpha'); export const isdigit = () => pred('IsDigit');
export const islower = () => pred('IsLower'); export const isupper = () => pred('IsUpper'); export const isspace = () => pred('IsSpace');
export const isalnum = () => pred('IsAlnum'); export const isdecimal = () => pred('IsDecimal'); export const istitle = () => pred('IsTitle');
export const isnull = () => pred('IsNull'); export const notnull = () => pred('NotNull');
export const is_month_start = () => pred('IsMonthStart'); export const is_month_end = () => pred('IsMonthEnd');
export const is_quarter_start = () => pred('IsQuarterStart'); export const is_quarter_end = () => pred('IsQuarterEnd');
export const is_year_start = () => pred('IsYearStart'); export const is_year_end = () => pred('IsYearEnd'); export const is_leap_year = () => pred('IsLeapYear');
