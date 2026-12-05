import { Client } from "./Client.js";
import { ClientPKey } from "./ClientPKey.js";

/**
 * ## ClientType
 * 
 * A client using password or personal key authentication.
 * 
 */
export type ClientType = Client | ClientPKey;
