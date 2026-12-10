import { validatePredicate, type JsonObject, type PredicateType } from './validator.js';
export class GFQLPredicate<T extends PredicateType = PredicateType> {
    readonly type: T;
    private readonly fields: JsonObject;
    constructor(type: T, fields: JsonObject = {}) { this.type = type; this.fields = fields; }
    to_json(): JsonObject { const out = { type: this.type, ...this.fields }; validatePredicate(out); return out; }
    toJSON(): JsonObject { return this.to_json(); }
}
const pred = (type: PredicateType, fields: JsonObject = {}): GFQLPredicate => new GFQLPredicate(type, fields);
export const gt = (val: unknown) => pred('GT', { val }); export const lt = (val: unknown) => pred('LT', { val });
export const ge = (val: unknown) => pred('GE', { val }); export const le = (val: unknown) => pred('LE', { val });
export const eq = (val: unknown) => pred('EQ', { val }); export const ne = (val: unknown) => pred('NE', { val });
export const between = (lower: unknown, upper: unknown, options: { inclusive?: boolean } = {}) => pred('Between', { lower, upper, inclusive: options.inclusive ?? true });
export const is_in = (options: unknown[]) => pred('IsIn', { options });
export const duplicated = (keep: 'first' | 'last' | false = 'first') => pred('Duplicated', { keep });
export const isna = () => pred('IsNA'); export const notna = () => pred('NotNA');
export const contains = (pat: string, options: { case?: boolean; flags?: number; na?: unknown; regex?: boolean } = {}) => pred('Contains', { pat, case: options.case ?? true, flags: options.flags ?? 0, na: options.na ?? null, regex: options.regex ?? true });
export const startswith = (pat: string, options: { case?: boolean; na?: unknown } = {}) => pred('Startswith', { pat, case: options.case ?? true, na: options.na ?? null });
export const endswith = (pat: string, options: { case?: boolean; na?: unknown } = {}) => pred('Endswith', { pat, case: options.case ?? true, na: options.na ?? null });
export const match = (pat: string, options: { case?: boolean; flags?: number; na?: unknown } = {}) => pred('Match', { pat, case: options.case ?? true, flags: options.flags ?? 0, na: options.na ?? null });
export const fullmatch = (pat: string, options: { case?: boolean; flags?: number; na?: unknown } = {}) => pred('Fullmatch', { pat, case: options.case ?? true, flags: options.flags ?? 0, na: options.na ?? null });
export const isnumeric = () => pred('IsNumeric'); export const isalpha = () => pred('IsAlpha'); export const isdigit = () => pred('IsDigit');
export const islower = () => pred('IsLower'); export const isupper = () => pred('IsUpper'); export const isspace = () => pred('IsSpace');
export const isalnum = () => pred('IsAlnum'); export const isdecimal = () => pred('IsDecimal'); export const istitle = () => pred('IsTitle');
export const isnull = () => pred('IsNull'); export const notnull = () => pred('NotNull');
export const is_month_start = () => pred('IsMonthStart'); export const is_month_end = () => pred('IsMonthEnd');
export const is_quarter_start = () => pred('IsQuarterStart'); export const is_quarter_end = () => pred('IsQuarterEnd');
export const is_year_start = () => pred('IsYearStart'); export const is_year_end = () => pred('IsYearEnd'); export const is_leap_year = () => pred('IsLeapYear');
