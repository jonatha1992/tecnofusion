import assert from 'node:assert/strict';
import test from 'node:test';
import { clearProjectDraft, readProjectDraft, writeProjectDraft } from '../src/services/projectDraft.js';

const defaults = { title: '', description: '', githubLink: '', previewLink: '', isDeployed: true, technologies: '', status: 'Desarrollo' };
const KEY = 'project-form-new';

function memoryStorage() {
  const items = new Map();
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), removeItem: (key) => items.delete(key) };
}

test('recupera, actualiza y limpia el borrador usando la clave existente', () => {
  const storage = memoryStorage();
  storage.setItem(KEY, JSON.stringify({ values: { title: 'Anterior', isDeployed: false, ignored: 'no copiar' } }));
  assert.deepEqual(readProjectDraft(storage, defaults), { ...defaults, title: 'Anterior', isDeployed: false });
  writeProjectDraft(storage, { ...defaults, title: 'Nuevo' });
  assert.equal(readProjectDraft(storage, defaults).title, 'Nuevo');
  clearProjectDraft(storage);
  writeProjectDraft(storage, defaults);
  assert.equal(readProjectDraft(storage, defaults), null);
});

test('rechaza datos rotos y no oculta errores del navegador', () => {
  const storage = memoryStorage();
  storage.setItem(KEY, '{sin cerrar');
  assert.throws(() => readProjectDraft(storage, defaults), SyntaxError);
  storage.setItem(KEY, JSON.stringify({ values: [] }));
  assert.throws(() => readProjectDraft(storage, defaults), /borrador de proyecto inválido/i);
  const denied = () => { throw new Error('Storage bloqueado'); };
  assert.throws(() => readProjectDraft({ getItem: denied }, defaults), /Storage bloqueado/);
  assert.throws(() => writeProjectDraft({ setItem: denied }, { ...defaults, title: 'Nuevo' }), /Storage bloqueado/);
  assert.throws(() => clearProjectDraft({ removeItem: denied }), /Storage bloqueado/);
});
