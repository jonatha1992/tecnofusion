const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const root = __dirname;
const config = JSON.parse(readFileSync(path.join(root, 'firebase.json'), 'utf8'));
const hosting = Array.isArray(config.hosting) ? config.hosting : [config.hosting];
const target = hosting[0];

test('el build publica el contrato único con SHA real y fecha ISO', () => {
  const data = JSON.parse(readFileSync(path.join(root, target.public, 'version.json'), 'utf8'));
  const version = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  const sha = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  assert.deepEqual(Object.keys(data).sort(), ['builtAt', 'commit', 'fecha', 'sha', 'version']);
  assert.equal(data.version, version);
  assert.equal(data.sha, sha);
  assert.equal(data.commit, sha);
  assert.equal(data.builtAt, data.fecha);
  assert.equal(new Date(data.fecha).toISOString(), data.fecha);
});

test('Firebase sirve version.json como JSON sin caché antes del fallback SPA', () => {
  for (const site of hosting.filter(site => site.public === target.public)) {
    const rule = site.headers.find(rule => rule.source === '/version.json');
    assert.ok(rule);
    assert.ok(rule.headers.some(header => header.key === 'Cache-Control' && header.value === 'no-store'));
    assert.ok(rule.headers.some(header => header.key === 'Content-Type' && header.value === 'application/json'));
    assert.ok(!site.ignore.includes('version.json'));
  }
});

test('sin .git usa GIT_SHA o VITE_GIT_COMMIT y rechaza un SHA ausente', () => {
  const { spawnSync } = require('node:child_process');
  const { writeFileSync } = require('node:fs');
  const output = path.join(root, "dist", 'version.json');
  const original = readFileSync(output);
  const env = { ...process.env, GIT_DIR: path.join(root, '.git-inexistente'), VUE_APP_GIT_SHA: '', GIT_SHA: '', VITE_GIT_COMMIT: '' };
  try {
    for (const key of ['GIT_SHA', 'VITE_GIT_COMMIT']) {
      const result = spawnSync(process.execPath, ["scripts/write-version.mjs"], {
        cwd: root, env: { ...env, [key]: 'a1b2c3d4567890' }, encoding: 'utf8',
      });
      assert.equal(result.status, 0, result.stderr);
      const data = JSON.parse(readFileSync(output, 'utf8'));
      assert.equal(data.sha, 'a1b2c3d');
      assert.equal(data.commit, data.sha);
      assert.equal(data.fecha, data.builtAt);
    }
    const result = spawnSync(process.execPath, ["scripts/write-version.mjs"], { cwd: root, env, encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /El build requiere un SHA Git válido/);
  } finally {
    writeFileSync(output, original);
  }
});
