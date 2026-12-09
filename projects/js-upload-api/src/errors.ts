export type GraphistryErrorKind = 'http' | 'network' | 'timeout' | 'abort' | 'response' | 'auth';

export interface GraphistryApiErrorOptions {
    kind: GraphistryErrorKind;
    url?: string;
    status?: number;
    response?: unknown;
    cause?: unknown;
    timeoutMs?: number;
}

/** Base class for typed Graphistry request failures. */
export class GraphistryApiError extends Error {
    public readonly kind: GraphistryErrorKind;
    public readonly url?: string;
    public readonly status?: number;
    /** Parsed response body, when the server returned one. */
    public readonly response?: unknown;
    public readonly cause?: unknown;
    public readonly timeoutMs?: number;

    constructor(message: string, options: GraphistryApiErrorOptions) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = 'GraphistryApiError';
        this.kind = options.kind;
        this.url = options.url;
        this.status = options.status;
        this.response = options.response;
        this.cause = options.cause;
        this.timeoutMs = options.timeoutMs;
    }
}

/** An HTTP response with a non-success status. */
export class GraphistryHttpError extends GraphistryApiError {
    constructor(message: string, options: Omit<GraphistryApiErrorOptions, 'kind'>) {
        super(message, { ...options, kind: 'http' });
        this.name = 'GraphistryHttpError';
    }
}

/** The fetch implementation rejected before an HTTP response arrived. */
export class GraphistryNetworkError extends GraphistryApiError {
    constructor(url: string, cause: unknown) {
        super(`Graphistry request failed before receiving a response (${url})`, { kind: 'network', url, cause });
        this.name = 'GraphistryNetworkError';
    }
}

/** A request exceeded its configured timeout. */
export class GraphistryTimeoutError extends GraphistryApiError {
    constructor(url: string, timeoutMs: number) {
        super(`Graphistry request timed out after ${timeoutMs} ms (${url})`, { kind: 'timeout', url, timeoutMs });
        this.name = 'GraphistryTimeoutError';
    }
}

/** A request was cancelled through its AbortSignal. */
export class GraphistryAbortError extends GraphistryApiError {
    constructor(url: string, cause?: unknown) {
        super(`Graphistry request was aborted (${url})`, { kind: 'abort', url, cause });
        this.name = 'GraphistryAbortError';
    }
}

/** A success-status response could not be decoded as JSON. */
export class GraphistryResponseError extends GraphistryApiError {
    constructor(url: string, status: number | undefined, cause: unknown) {
        super(`Unexpected non-JSON response from ${url} (HTTP ${status})`, { kind: 'response', url, status, cause });
        this.name = 'GraphistryResponseError';
    }
}

/** The authentication endpoint rejected credentials or returned no token. */
export class GraphistryAuthError extends GraphistryApiError {
    constructor(message: string, options: Omit<GraphistryApiErrorOptions, 'kind'>) {
        super(message, { ...options, kind: 'auth' });
        this.name = 'GraphistryAuthError';
    }
}
