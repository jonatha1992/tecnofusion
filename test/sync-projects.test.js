import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { syncProjects } from '../scripts/sync-projects.mjs';

const project = { id: 'app-1', titulo: 'Aplicación', descripcion_corta: 'Resumen', descripcion_larga: 'Detalle', tecnologias: ['React'], url_publica: 'https://example.com', url_repo: '', capturas: [], categoria: 'web-ecommerce', rol: '', cliente: '', anio: 2026, destacado: false, orden: 0 };
const page = (idioma, projects = [project], offset = 0, total = projects.length) => ({ version: 1, destino: 'tecnofusion', idioma, total, limit: 50, offset, projects });

test('sincroniza todas las páginas ES/EN antes de reemplazar el snapshot', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'projects-sync-'));
  const file = join(dir, 'projects.json');
  await writeFile(file, JSON.stringify({ presentation: { 'app-0': { status: 'Producción' } } }));
  const calls = [];
  try {
    const updated = await syncProjects({ baseUrl: 'https://control.example', destino: 'tecnofusion', idiomas: ['es', 'en'], file, fetchImpl: async (url, { signal }) => {
      calls.push(url.href);
      assert.equal(signal.aborted, false);
      const idioma = url.searchParams.get('idioma');
      const offset = Number(url.searchParams.get('offset'));
      const projects = offset === 0 ? Array.from({ length: 50 }, (_, i) => ({ ...project, id: `app-${i}`, orden: i })) : [{ ...project, id: 'last', orden: 50 }];
      return Response.json(page(idioma, projects, offset, 51));
    } });
    assert.equal(updated, true);
    const result = JSON.parse(await readFile(file, 'utf8'));
    assert.equal(result.presentation['app-0'].status, 'Producción');
    assert.equal(result.projects.es.length, 51);
    assert.equal(result.projects.en.at(-1).id, 'last');
    assert.equal(calls.length, 4);
    assert.match(calls[1], /offset=50/);
  } finally { await rm(dir, { recursive: true }); }
});

for (const [name, change] of Object.entries({
  version: value => ({ ...value, version: 2 }),
  destino: value => ({ ...value, destino: 'cv' }),
  idioma: value => ({ ...value, idioma: 'en' }),
  empty: value => ({ ...value, total: 0, projects: [] }),
  incomplete: value => ({ ...value, total: 2 }),
  offset: value => ({ ...value, offset: 1 }),
  duplicates: value => ({ ...value, total: 2, projects: [project, project] }),
  schema: value => ({ ...value, projects: [{ ...project, tecnologias: 'React' }] }),
  unsafeUrl: value => ({ ...value, projects: [{ ...project, url_publica: 'javascript:alert(1)' }] }),
  credentials: value => ({ ...value, projects: [{ ...project, url_repo: 'https://user:pass@example.com' }] }),
  fields: value => ({ ...value, projects: [{ ...project, privateNotes: 'secret' }] }),
  invalidJson: () => null,
})) {
  test(`respuesta ${name}: conserva el archivo íntegro`, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'projects-sync-'));
    const file = join(dir, 'projects.json');
    await writeFile(file, 'anterior\n');
    const warnings = [];
    try {
      assert.equal(await syncProjects({ baseUrl: 'https://control.example', destino: 'tecnofusion', idiomas: ['es'], file, warn: text => warnings.push(text), fetchImpl: async () => Response.json(change(page('es'))) }), false);
      assert.equal(await readFile(file, 'utf8'), 'anterior\n');
      assert.equal(warnings.length, 1);
    } finally { await rm(dir, { recursive: true }); }
  });
}

test('fallo EN después de ES no publica un snapshot parcial', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'projects-sync-'));
  const file = join(dir, 'projects.json');
  await writeFile(file, 'anterior');
  try {
    const updated = await syncProjects({ baseUrl: 'https://control.example', destino: 'tecnofusion', idiomas: ['es', 'en'], file, warn: () => {}, fetchImpl: async url => url.searchParams.get('idioma') === 'es' ? Response.json(page('es')) : new Response('', { status: 503 }) });
    assert.equal(updated, false);
    assert.equal(await readFile(file, 'utf8'), 'anterior');
  } finally { await rm(dir, { recursive: true }); }
});

test('la sincronización no vuelve a guardar enlaces rotos', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'projects-sync-'));
  const file = join(dir, 'projects.json');
  await writeFile(file, '{}');
  try {
    const broken = { ...project, url_publica: 'https://spinpredictor.site/', url_repo: 'https://github.com/jonatha1992/spinpredictor2' };
    assert.equal(await syncProjects({ baseUrl: 'https://control.example', file, fetchImpl: async () => Response.json(page('es', [broken])) }), true);
    const [saved] = JSON.parse(await readFile(file, 'utf8')).projects.es;
    assert.deepEqual([saved.url_publica, saved.url_repo], ['', '']);
  } finally { await rm(dir, { recursive: true }); }
});

test('sin URL conserva exactamente el snapshot y avisa', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'projects-sync-'));
  const file = join(dir, 'projects.json');
  await writeFile(file, 'snapshot existente\n');
  const warnings = [];
  try {
    const updated = await syncProjects({ baseUrl: '', destino: 'tecnofusion', idiomas: ['es', 'en'], file, warn: message => warnings.push(message) });
    assert.equal(updated, false);
    assert.equal(await readFile(file, 'utf8'), 'snapshot existente\n');
    assert.match(warnings[0], /snapshot/);
  } finally { await rm(dir, { recursive: true }); }
});

for (const failure of ['network', 'timeout', 'http', 'json']) {
  test(`${failure}: avisa y conserva los bytes del snapshot`, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'projects-sync-'));
    const file = join(dir, 'projects.json');
    await writeFile(file, 'respaldo\n');
    const warnings = [];
    try {
      const updated = await syncProjects({ baseUrl: 'https://control.example', file, timeout: 10, warn: text => warnings.push(text), fetchImpl: async (_url, { signal }) => {
        if (failure === 'network') throw new TypeError('fetch failed');
        if (failure === 'http') return new Response('', { status: 503 });
        if (failure === 'json') return new Response('{invalid');
        await new Promise(resolve => setTimeout(resolve, 20));
        signal.throwIfAborted();
      } });
      assert.equal(updated, false);
      assert.equal(await readFile(file, 'utf8'), 'respaldo\n');
      assert.equal(warnings.length, 1);
    } finally { await rm(dir, { recursive: true }); }
  });
}
