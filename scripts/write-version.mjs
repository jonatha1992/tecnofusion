import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { getBuildVersion } from './build-version.mjs';

const { version, sha } = getBuildVersion();
const fecha = new Date().toISOString();
const output = new URL('../dist/', import.meta.url);
await mkdir(output, { recursive: true });
await writeFile(new URL('version.json', output), `${JSON.stringify({ version, sha, fecha, commit: sha, builtAt: fecha }, null, 2)}\n`);

const pdfTool = new URL('tools/pdf-adjuntos/index.html', output);
try {
  const html = await readFile(pdfTool, 'utf8');
  const stamped = html
    .replaceAll('__TF_BUILD_VERSION__', version)
    .replaceAll('__TF_BUILD_SHA__', sha);
  if (stamped !== html) await writeFile(pdfTool, stamped);
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}
