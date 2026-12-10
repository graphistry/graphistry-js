import { writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const marker = 'selectionUpdates is not available the currently embedded graphistry viz.';
function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}

export default defineConfig({
  plugins: [{
    name: 'assert-one-client-api-copy',
    generateBundle(_options, bundle) {
      const ids = [...this.getModuleIds()];
      const rootEntries = ids.filter((id) => id.includes('@graphistry/client-api-react/dist/index.mjs'));
      const hookEntries = ids.filter((id) => id.includes('@graphistry/client-api-react/dist/hooks.mjs'));
      const standaloneClientApi = ids.filter((id) => id.includes('@graphistry/client-api/dist/'));
      const chunks = Object.values(bundle).filter((entry) => entry.type === 'chunk');
      const markerCount = chunks.reduce((total, chunk) => total + countOccurrences(chunk.code, marker), 0);
      if (rootEntries.length !== 1 || hookEntries.length !== 1 || standaloneClientApi.length !== 0 || markerCount !== 1) {
        throw new Error(`Expected one embedded client-api implementation; root=${rootEntries.length}, hooks=${hookEntries.length}, standalone=${standaloneClientApi.length}, marker=${markerCount}`);
      }
      writeFileSync('client-api-copy-audit.json', `${JSON.stringify({ marker, markerCount, rootEntries, hookEntries, standaloneClientApi }, null, 2)}\n`);
    }
  }]
});
