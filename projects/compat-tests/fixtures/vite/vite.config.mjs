import { writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [{
    name: 'assert-one-client-api-copy',
    generateBundle() {
      const ids = [...this.getModuleIds()];
      const rootEntries = ids.filter((id) => id.includes('@graphistry/client-api-react/dist/index.mjs'));
      const hookEntries = ids.filter((id) => id.includes('@graphistry/client-api-react/dist/hooks.mjs'));
      const standaloneClientApi = ids.filter((id) => id.includes('@graphistry/client-api/dist/'));
      if (rootEntries.length !== 1 || hookEntries.length !== 1 || standaloneClientApi.length !== 0) {
        throw new Error(`Expected hooks and root to share one embedded client-api copy; root=${rootEntries.length}, hooks=${hookEntries.length}, standalone=${standaloneClientApi.length}`);
      }
      writeFileSync('client-api-copy-audit.json', `${JSON.stringify({ copyCount: 1, rootEntries, hookEntries, standaloneClientApi }, null, 2)}\n`);
    }
  }]
});
