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
