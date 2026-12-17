export function validateResponseID(value: unknown, label: string): string {
    if (typeof value !== 'string' || value.length === 0) {
        throw new Error(`Invalid ${label} response`);
    }
    return value;
}
