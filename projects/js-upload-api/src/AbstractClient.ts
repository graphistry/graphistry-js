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
    ) {
        this.org = org;
        this.protocol = protocol;
        this.host = host;
        this.fetch = fetchFn;
        this.version = version;
        this.agent = agent;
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
    public async post(uri: string, payload: any, baseHeaders: any = undefined) { // eslint-disable-line @typescript-eslint/no-explicit-any -- preserve existing TypeScript API signature until next major
        // Requests, headers and payloads are never logged: they carry passwords, personal key
        // secrets, JWTs and user data, and console output is stdout in Node.
        const headers = await this.getSecureHeaders(baseHeaders);
        const sentAuthorization = headers.Authorization;
        let response = await this.postToApi(uri, payload, headers);
        // An expired or revoked token: log in again once with the stored credentials and retry. Only
        // a request that sent the current token starts the login; concurrent ones reuse it.
        if (response.status === 401 && this.isServerConfigured()) {
            if (sentAuthorization === `Bearer ${this._token}`) {
                this._token = undefined;
                this._getAuthTokenPromise = undefined;
                this.startLogin();
            }
            response = await this.postToApi(uri, payload, await this.getSecureHeaders(baseHeaders));
        }
        return await this.readJson(response, uri);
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
        try {
            return await response.json();
        } catch (e) {
            throw new Error(`Unexpected non-JSON response from ${uri} (HTTP ${response && response.status})`);
        }
    }

    public static isConfigurationValid(userId: string, secret: string, host: string) {
        return (userId || '') !== '' && (secret || '') !== '' && (host || '') !== '';
    }

    protected async getToApi(url: string, headers: any, baseUrl?: string) { // eslint-disable-line @typescript-eslint/no-explicit-any -- preserve existing TypeScript API signature until next major
        const resolvedFetch = this.fetch;
        const response = await resolvedFetch((baseUrl ?? this.getBaseUrl()) + url, {
            method: 'GET',
            headers,
        });
        return response;
    }

    protected async postToApi(url: string, data: any, headers: any, baseUrl?: string) { // eslint-disable-line @typescript-eslint/no-explicit-any -- preserve existing TypeScript API signature until next major
        const resolvedFetch = this.fetch;
        const response = await resolvedFetch((baseUrl ?? this.getBaseUrl()) + url, { // change this
            method: 'POST',
            headers,
            body:
                // binary data (ArrayBuffer, typed array, DataView) is sent as is; anything else as JSON
                data instanceof ArrayBuffer || ArrayBuffer.isView(data) ? data
                : JSON.stringify(data),
        })
        return response;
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