import { Client } from "./Client.js";
import { ClientPKey } from "./ClientPKey.js";

/**
 * ## ClientType
 * 
 * A client using password or personal key authentication.
 * 
 */
export type ClientType = Client | ClientPKey;

/** Request controls shared by js-upload-api and node-api clients. No timeout is applied unless configured. */
export interface RequestOptions {
    /** Abort an authentication or API fetch while waiting for response headers. Body parsing after headers is not covered. */
    signal?: AbortSignal;
    /** Per-fetch timeout in milliseconds until response headers arrive; JSON body parsing is not timed. Omitted means no timeout. */
    timeoutMs?: number;
}


/** Options for a server-side Cypher query on an uploaded dataset. */
export interface GfqlOptions {
    /** Response format supported by the dataset GFQL endpoint. */
    format?: 'json' | 'csv' | 'parquet';
    /** Fetch controls applied to this request only. */
    requestOptions?: RequestOptions;
}
