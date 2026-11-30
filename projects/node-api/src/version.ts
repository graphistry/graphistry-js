import { createRequire } from 'module';

// Use a package-scoped require so the same version lookup works in emitted ESM
// and CommonJS builds. The package explicitly exports its package.json.
const nodeRequire = createRequire(`${process.cwd()}/package.json`);
const packageManifest = nodeRequire('@graphistry/node-api/package.json') as { version: string };

/** The version of @graphistry/node-api installed by this consumer. */
export const version = packageManifest.version;
