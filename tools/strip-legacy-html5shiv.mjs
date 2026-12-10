import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';

async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) await visit(path);
    else if (entry.isFile() && extname(path).toLowerCase() === '.html') {
      const source = await readFile(path, 'utf8');
      const output = source.replace(/<!--\[if lt IE 9\]>[\s\S]*?<!\[endif\]-->/g, '');
      if (output !== source) await writeFile(path, output);
    }
  }
}
await visit(process.argv[2] || 'docs-build/jsdocs');
