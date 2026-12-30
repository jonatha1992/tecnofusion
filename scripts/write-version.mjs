import { mkdir, writeFile } from 'node:fs/promises';
import { getBuildVersion } from './build-version.mjs';

const { version, sha } = getBuildVersion();
const fecha = new Date().toISOString();
const output = new URL('../dist/', import.meta.url);
await mkdir(output, { recursive: true });
await writeFile(new URL('version.json', output), `${JSON.stringify({ version, sha, fecha, commit: sha, builtAt: fecha }, null, 2)}\n`);
