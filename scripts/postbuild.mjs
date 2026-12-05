import { copyFile } from 'node:fs/promises';
import { join } from 'node:path';

// GitHub Pages serves 404.html for unknown paths. Using the built app shell
// there keeps deep links such as /sard/files working without a server rewrite.
const dist = join(process.cwd(), 'dist');
await copyFile(join(dist, 'index.html'), join(dist, '404.html'));
console.log('Created dist/404.html for GitHub Pages deep links.');
