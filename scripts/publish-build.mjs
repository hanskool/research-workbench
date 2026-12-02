import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
await copyFile(new URL('hero-ui/dist/index.html', root), new URL('Literaturdatenbank.html', root));
console.log(`Built ${fileURLToPath(new URL('Literaturdatenbank.html', root))}`);
