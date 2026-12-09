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
    /** Abort in-flight authentication and API fetches made by this client. */
    signal?: AbortSignal;
    /** Per-fetch timeout in milliseconds; omitted means no timeout. */
    timeoutMs?: number;
}
