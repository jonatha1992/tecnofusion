import test from 'node:test';
import assert from 'node:assert/strict';
import { checkForUpdate } from '../src/services/appVersion.js';

const current = { version: '1.1.6', sha: 'abcdef1' };

test('compara versión y commit con el manifiesto remoto sin caché', async () => {
  const signal = new AbortController().signal;
  const check = (next) => checkForUpdate(current, { signal, fetchVersion: (path, options) => {
    assert.equal(path, '/version.json');
    assert.deepEqual(options, { cache: 'no-store', signal });
    return Response.json(next);
  } });
  assert.equal(await check(current), false);
  assert.equal(await check({ ...current, sha: 'abcdeff' }), true);
  assert.equal(await check({ ...current, version: '1.2.0' }), true);
  assert.equal(await check({ version: '1.2.0', sha: 'no válido' }), false);
});

test('no anuncia actualización si no hay build o si falla HTTP', async () => {
  assert.equal(await checkForUpdate({ ...current, sha: '' }, { fetchVersion: () => assert.fail('no debe pedir manifiesto') }), false);
  assert.equal(await checkForUpdate(current, { fetchVersion: () => new Response('', { status: 503 }) }), false);
});
