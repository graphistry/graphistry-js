import { createRequire } from 'module';

// Resolve the package manifest from this emitted module, not the consumer's
// working directory. ESM and CJS builds put this file at different depths.
const version = (() => {
    try {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore -- the CJS post-build step rewrites import.meta.url to __filename.
        const nodeRequire = createRequire(import.meta.url);
        for (const manifestPath of ['../package.json', '../../package.json']) {
            try {
                const manifest = nodeRequire(manifestPath) as { name?: string; version?: string };
                if (manifest.name === '@graphistry/node-api' && manifest.version) {
                    return manifest.version;
                }
            } catch {
                // Try the next package-relative location for the other build format.
            }
        }
    } catch {
        // Preserve importability if package metadata is unavailable.
    }
    return 'unknown';
})();

/** The version of @graphistry/node-api installed by this consumer. */
export { version };
