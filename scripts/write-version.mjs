import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
let sha;
try {
  sha = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
} catch (error) {
  if (error.code !== 'ENOENT' && error.status !== 128) throw error;
  sha = (process.env.GIT_SHA || process.env.VITE_GIT_COMMIT || '').slice(0, 7);
}
if (!/^[a-f0-9]{7}$/i.test(sha)) throw new Error('El build requiere un SHA Git válido o GIT_SHA/VITE_GIT_COMMIT.');
const fecha = new Date().toISOString();
const output = path.join(root, 'dist');
await mkdir(output, { recursive: true });
await writeFile(path.join(output, 'version.json'), `${JSON.stringify({ version, sha, fecha, commit: sha, builtAt: fecha }, null, 2)}\n`);
