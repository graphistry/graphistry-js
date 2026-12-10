import type { GfqlOptions, RequestOptions } from './types.js';
import { GraphistryAbortError, GraphistryApiError, GraphistryAuthError, GraphistryHttpError, GraphistryNetworkError, GraphistryResponseError, GraphistryTimeoutError } from './errors.js';

export abstract class AbstractClient {
    public readonly protocol: string;
    public readonly host: string;
    public readonly clientProtocolHostname: string;
    public readonly agent: string;
    public readonly version?: string;
    public readonly org?: string;


    protected _getAuthTokenPromise?: Promise<string>;  // undefined if not configured

    protected _token?: string;

    protected fetch: any;  // eslint-disable-line @typescript-eslint/no-explicit-any
    protected readonly requestOptions: RequestOptions;

    /**
     * @param org The organization to use (optional)
     * @param protocol The protocol to use for the server during uploads: 'http' or 'https'.
     * @param host The hostname of the server during uploads: defaults to 'hub.graphistry.com'
     * @param clientProtocolHostname Base path to use inside the browser and when sharing public URLs: defaults to '{protocol}://{host}'
     * @param fetch The fetch implementation to use: defaults to JavaScript fetch function
     * @param version The version of the client library
     * @param agent The agent name to use when communicating with the server
     */
    constructor (
        org?: string,
        protocol = 'https', host = 'hub.graphistry.com',
        clientProtocolHostname?: string,
        fetchFn: any = fetch, // eslint-disable-line @typescript-eslint/no-explicit-any -- preserve existing TypeScript API signature until next major
        version?: string,
        agent = '@graphistry/js-upload-api',
        requestOptions: RequestOptions = {},
    ) {
        this.org = org;
        this.protocol = protocol;
        this.host = host;
        this.fetch = fetchFn;
        this.version = version;
        this.agent = agent;
        this.requestOptions = requestOptions;
        this.clientProtocolHostname = clientProtocolHostname || `${protocol}://${host}`;
    }

    /**
     * 
     * See examples at top of file
     * 
     * Set JWT token if already known
     * 
     * @param token The token to use for authentication.
     * @returns The client instance.
     */
    public setToken(token: string) {
        this._token = token;
        return this;
    }

    /**
     * 
     * @returns Whether the current token is valid
     * 
     */
    public authTokenValid() {
        return Boolean(this._token);
    }

    /**
     * @internal
     * Internal helper
     * @param uri The URI to upload to.
     * @param payload The payload to upload. 
     * @param baseHeaders Optionally override base header object to mix with auth header for the upload.
     * @returns The response from the server.
     */
    public async post(uri: string, payload: any, baseHeaders: any = undefined, requestOptions?: RequestOptions) { // eslint-disable-line @typescript-eslint/no-explicit-any -- preserve existing TypeScript API signature until next major
        // Requests, headers and payloads are never logged: they carry passwords, personal key
        // secrets, JWTs and user data, and console output is stdout in Node.
        const options = this.mergeRequestOptions(requestOptions);
        const headers = await this.getSecureHeaders(baseHeaders);
        const sentAuthorization = headers.Authorization;
        let response = await this.postToApi(uri, payload, headers, undefined, options);
        // An expired or revoked token: log in again once with the stored credentials and retry. Only
        // a request that sent the current token starts the login; concurrent ones reuse it.
        if (response.status === 401 && this.isServerConfigured()) {
            if (sentAuthorization === `Bearer ${this._token}`) {
                this._token = undefined;
                this._getAuthTokenPromise = undefined;
                this.startLogin();
            }
            response = await this.postToApi(uri, payload, await this.getSecureHeaders(baseHeaders), undefined, options);
        }
        return await this.readJson(response, uri);
    }

    /**
     * Execute a Cypher query against an uploaded dataset using the server's GFQL endpoint.
     * The server is responsible for parsing and validating the query.
     *
     * @param datasetId Dataset identifier to query.
     * @param cypher Cypher query string, sent unchanged as `gfql_operations`.
     * @param options Response format and per-request fetch controls.
     * @returns The parsed JSON response or archive bytes from the server.
     */
    public gfql(datasetId: string, cypher: string, options?: GfqlOptions & { format?: 'json' }): Promise<unknown>;
    public gfql(datasetId: string, cypher: string, options: GfqlOptions & { format: 'csv' | 'parquet' }): Promise<ArrayBuffer>;
    public gfql(datasetId: string, cypher: string, options: GfqlOptions): Promise<unknown | ArrayBuffer>;
    public async gfql(datasetId: string, cypher: string, options: GfqlOptions = {}): Promise<unknown | ArrayBuffer> {
        const uri = `api/v2/etl/datasets/${encodeURIComponent(datasetId)}/gfql/all`;
        const payload = {
            gfql_operations: cypher,
            format: options.format ?? 'json',
        };
        if (options.format === 'csv' || options.format === 'parquet') {
            return await this.postBinary(uri, payload, options.requestOptions);
        }
        return await this.post(uri, payload, undefined, options.requestOptions);
    }

    /** @internal */
    protected async postBinary(uri: string, payload: unknown, requestOptions?: RequestOptions): Promise<ArrayBuffer> {
        const options = this.mergeRequestOptions(requestOptions);
        const headers = await this.getSecureHeaders();
        const sentAuthorization = headers.Authorization;
        let response = await this.postToApi(uri, payload, headers, undefined, options);
        if (response.status === 401 && this.isServerConfigured()) {
            if (sentAuthorization === `Bearer ${this._token}`) {
                this._token = undefined;
                this._getAuthTokenPromise = undefined;
                this.startLogin();
            }
            response = await this.postToApi(uri, payload, await this.getSecureHeaders(), undefined, options);
        }
        if (response && response.ok === false) {
            await this.readJson(response, uri);
        }
        try {
            return await response.arrayBuffer();
        } catch (error) {
            throw new GraphistryResponseError(uri, response && response.status, error);
        }
    }

    protected asAuthError(error: unknown): unknown {
        if (error instanceof GraphistryHttpError) {
            return new GraphistryAuthError('Auth token failure', {
                url: error.url, status: error.status, response: error.response, cause: error
            });
        }
        return error;
    }

    /**
     * @internal
     * Start a login and share it with concurrent requests. A failed login is cleared instead of
     * cached, so the next request logs in again, and it never surfaces as an unhandled rejection.
     */
    protected startLogin(): Promise<string> {
        const pending = this.getAuthToken();
        this._getAuthTokenPromise = pending;
        pending.catch(() => {
            if (this._getAuthTokenPromise === pending) {
                this._getAuthTokenPromise = undefined;
            }
        });
        return pending;
    }

    /**
     * @internal
     * Parse a JSON response body. A non-JSON body (a proxy error page, an HTML login page) becomes
     * an error naming the HTTP status instead of a JSON SyntaxError.
     */
    protected async readJson(response: any, uri: string) {  // eslint-disable-line @typescript-eslint/no-explicit-any -- preserve existing TypeScript API signature until next major
        let body: any; // eslint-disable-line @typescript-eslint/no-explicit-any -- retain the server's JSON response shape
        try {
            body = await response.json();
        } catch (error) {
            throw new GraphistryResponseError(uri, response && response.status, error);
        }
        if (response && response.ok === false) {
            throw new GraphistryHttpError(`Graphistry request failed with HTTP ${response.status} (${uri})`, {
                url: (response.url || uri), status: response.status, response: body
            });
        }
        return body;
    }

    public static isConfigurationValid(userId: string, secret: string, host: string) {
        return (userId || '') !== '' && (secret || '') !== '' && (host || '') !== '';
    }

    protected async getToApi(url: string, headers: any, baseUrl?: string, requestOptions?: RequestOptions) { // eslint-disable-line @typescript-eslint/no-explicit-any -- preserve existing TypeScript API signature until next major
        const response = await this.executeFetch((baseUrl ?? this.getBaseUrl()) + url, {
            method: 'GET',
            headers,
        }, requestOptions);
        return response;
    }

    protected async postToApi(url: string, data: any, headers: any, baseUrl?: string, requestOptions?: RequestOptions) { // eslint-disable-line @typescript-eslint/no-explicit-any -- preserve existing TypeScript API signature until next major
        const response = await this.executeFetch((baseUrl ?? this.getBaseUrl()) + url, {
            method: 'POST',
            headers,
            body:
                // binary data (ArrayBuffer, typed array, DataView) is sent as is; anything else as JSON
                data instanceof ArrayBuffer || ArrayBuffer.isView(data) ? data
                : JSON.stringify(data),
        }, requestOptions);
        return response;
    }

    private mergeRequestOptions(requestOptions?: RequestOptions): RequestOptions {
        return { ...this.requestOptions, ...requestOptions };
    }

    private async executeFetch(url: string, init: any, requestOptions?: RequestOptions): Promise<any> { // eslint-disable-line @typescript-eslint/no-explicit-any -- fetch injection preserves the public compatibility seam
        const options = this.mergeRequestOptions(requestOptions);
        if (options.timeoutMs !== undefined && (!Number.isFinite(options.timeoutMs) || options.timeoutMs <= 0)) {
            throw new RangeError('timeoutMs must be a positive finite number');
        }

        const controller = new AbortController();
        let rejectAbort: (error: Error) => void;
        let timedOut = false;
        let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
        const abortPromise = new Promise<never>((_resolve, reject) => { rejectAbort = reject; });
        const onAbort = () => {
            const error = timedOut
                ? new GraphistryTimeoutError(url, options.timeoutMs as number)
                : new GraphistryAbortError(url);
            controller.abort();
            rejectAbort(error);
        };

        if (options.signal) {
            if (options.signal.aborted) onAbort();
            else options.signal.addEventListener('abort', onAbort, { once: true });
        }
        if (options.timeoutMs !== undefined) {
            timeoutHandle = setTimeout(() => { timedOut = true; onAbort(); }, options.timeoutMs);
        }

        try {
            const fetchImpl = this.fetch;
            const request = Promise.resolve().then(() => fetchImpl(url, { ...init, signal: controller.signal }));
            return await Promise.race([request, abortPromise]);
        } catch (error) {
            if (error instanceof GraphistryApiError) throw error;
            if (timedOut && options.timeoutMs !== undefined) throw new GraphistryTimeoutError(url, options.timeoutMs);
            if (options.signal && options.signal.aborted) throw new GraphistryAbortError(url, error);
            throw new GraphistryNetworkError(url, error);
        } finally {
            if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
            if (options.signal) options.signal.removeEventListener('abort', onAbort);
        }
    }

    protected getBaseHeaders() {
        return ({
            'Accept': 'application/json',
            'Content-Type': 'application/json',
        });
    }

    protected getBaseUrl() {
        return `${this.protocol}://${this.host}/`;
    }

    private async getSecureHeaders(baseHeaders?: any) { // eslint-disable-line @typescript-eslint/no-explicit-any -- preserve existing TypeScript API signature until next major
        const headers = baseHeaders || this.getBaseHeaders();
        // Without a valid token, concurrent requests (one per file in a dataset upload) share one login.
        const tok = await (this.authTokenValid() || !this.isServerConfigured()
            ? this.getAuthToken()
            : (this._getAuthTokenPromise || this.startLogin()));
        headers.Authorization = `Bearer ${tok}`;
        return headers;
    }

    public abstract isServerConfigured(): boolean;

    public abstract checkStale(
        username: string, password: string, protocol: string, host: string, clientProtocolHostname?: string
    ): boolean;

    /**
     * Get the authentication token for the current user.
     * By default, reuses current token if available.
     * 
     * @param force If true, forces a new token to be generated; defaults to false
     * 
     * @returns The authentication token
     * 
     */
    protected abstract getAuthToken(): Promise<string>;

    /**
     * 
     * @param userId
     * @param secret 
     * @param org 
     * @param protocol 
     * @param host 
     * @returns Promise for the authentication token
     * 
     * Helper to fetch a token for a given user
     * 
     */
    public abstract fetchToken(
        userId: string, secret: string, org?: string, protocol?: string, host?: string
    ): Promise<string>
}