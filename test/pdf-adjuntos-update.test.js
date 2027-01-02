import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasNewVersion, mountUpdatePrompt, parseBuildVersion } from '../public/tools/pdf-adjuntos/update-check.js';

function makeFakeDom({ version = '1.1.8', sha = '0f40e32', loadedFiles = 0 } = {}) {
  const listeners = new Map();
  const makeEl = (id) => ({
    id,
    hidden: id === 'update-prompt',
    textContent: '',
    dataset: {},
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    addEventListener(type, fn) {
      const list = listeners.get(`${id}:${type}`) || [];
      list.push(fn);
      listeners.set(`${id}:${type}`, list);
    },
    removeEventListener(type, fn) {
      const list = listeners.get(`${id}:${type}`) || [];
      listeners.set(`${id}:${type}`, list.filter((f) => f !== fn));
    },
    click() {
      for (const fn of listeners.get(`${id}:click`) || []) fn();
    },
  });
  const els = Object.fromEntries([
    'update-prompt', 'update-msg', 'update-now', 'update-later',
    'tf-version', 'update-confirm', 'update-confirm-go', 'update-confirm-no',
  ].map((id) => [id, makeEl(id)]));
  const doc = {
    visibilityState: 'visible',
    getElementById: (id) => els[id] || null,
    querySelector: (sel) => {
      if (sel === 'meta[name="tf-version"]') return { getAttribute: () => version };
      if (sel === 'meta[name="tf-sha"]') return { getAttribute: () => sha };
      return null;
    },
    querySelectorAll: (sel) => (sel === '#out .pdf' ? Array.from({ length: loadedFiles }) : []),
    addEventListener() {},
    removeEventListener() {},
  };
  const win = {
    location: { reload() {} },
    addEventListener() {},
    removeEventListener() {},
    setInterval: () => 1,
    clearInterval() {},
  };
  return { doc, win, els };
}

test('parseBuildVersion descarta placeholders sin estampar', () => {
  const { doc } = makeFakeDom({ version: '__TF_BUILD_VERSION__', sha: '__TF_BUILD_SHA__' });
  assert.deepEqual(parseBuildVersion(doc), { version: '', sha: '' });
});

test('hasNewVersion detecta cambio de version o sha', () => {
  assert.equal(hasNewVersion({ version: '1.1.8', sha: '0f40e32' }, { version: '1.1.8', sha: '0f40e32' }), false);
  assert.equal(hasNewVersion({ version: '1.1.8', sha: '0f40e32' }, { version: '1.1.9', sha: '0f40e32' }), true);
  assert.equal(hasNewVersion({ version: '1.1.8', sha: '0f40e32' }, { version: '1.1.8', sha: 'abcdef1' }), true);
});

test('mountUpdatePrompt muestra aviso sin recargar solo y protege PDFs cargados', async () => {
  const { doc, win, els } = makeFakeDom({ loadedFiles: 1 });
  let reloads = 0;
  const ctrl = mountUpdatePrompt({
    doc,
    win,
    pollMs: 0,
    reload: () => { reloads += 1; },
    fetchVersion: async () => ({ ok: true, json: async () => ({ version: '1.1.9', sha: 'abcdef1' }) }),
  });
  const found = await ctrl.check();
  assert.equal(found, true);
  assert.equal(els['update-prompt'].hidden, false);
  assert.equal(reloads, 0);

  els['update-now'].click();
  assert.equal(reloads, 0);
  assert.equal(els['update-confirm'].open, true);

  els['update-confirm-no'].click();
  assert.equal(els['update-confirm'].open, false);
  assert.equal(reloads, 0);

  els['update-now'].click();
  els['update-confirm-go'].click();
  assert.equal(reloads, 1);
  ctrl.stop();
});

test('mountUpdatePrompt recarga directo si no hay PDFs cargados y permite posponer', async () => {
  const { doc, win, els } = makeFakeDom({ loadedFiles: 0 });
  let reloads = 0;
  const ctrl = mountUpdatePrompt({
    doc,
    win,
    pollMs: 0,
    reload: () => { reloads += 1; },
    fetchVersion: async () => ({ ok: true, json: async () => ({ version: '1.1.9', sha: 'abcdef1' }) }),
  });
  await ctrl.check();
  assert.equal(els['update-prompt'].hidden, false);
  els['update-later'].click();
  assert.equal(els['update-prompt'].hidden, true);
  await ctrl.check();
  assert.equal(els['update-prompt'].hidden, true);

  els['update-now'].click();
  assert.equal(reloads, 1);
  ctrl.stop();
});

test('pdf-adjuntos/index.html incluye el aviso de actualizacion y el modulo update-check.js', () => {
  const html = readFileSync(new URL('../public/tools/pdf-adjuntos/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="update-prompt"/);
  assert.match(html, /id="update-now"[^>]*>Actualizar</);
  assert.match(html, /src="update-check\.js"/);
});

test('pdf-adjuntos funciona con la seguridad y las URLs del sitio principal (#42537)', () => {
  const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
  const html = leer('public/tools/pdf-adjuntos/index.html');
  assert.doesNotMatch(html, /<script>/, 'la CSP bloquea los scripts escritos en la página');
  assert.match(html, /<script src="app\.js"><\/script>/);
  assert.ok(html.includes('<meta charset="utf-8">'), 'la compilación agrega la base después de esta etiqueta');
  assert.match(leer('scripts/write-version.mjs'), /<base href="\/tools\/pdf-adjuntos\/">/);
  const { headers } = JSON.parse(leer('firebase.json')).hosting.find(({ site }) => site === 'tecnofusion-dev');
  const csp = headers.find(({ source }) => source.startsWith('/tools/pdf-adjuntos'))?.headers[0].value ?? '';
  assert.match(csp, /frame-src 'self' blob:/, 'la vista previa del PDF usa blob:');
  assert.match(csp, /script-src 'self';/);
});
