import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

export function getBuildVersion() {
  let sha;
  try {
    sha = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], {
      cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    }).trim().slice(0, 7);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.status !== 128) throw error;
    sha = (process.env.GIT_SHA || process.env.VITE_GIT_COMMIT || '').slice(0, 7);
  }
  if (!/^[a-f0-9]{7}$/i.test(sha)) throw new Error('El build requiere un SHA Git válido o GIT_SHA/VITE_GIT_COMMIT.');
  return { version, sha };
}
