import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path, encoding = 'utf8') => readFile(new URL(`../${path}`, import.meta.url), encoding);

test('el diagnóstico de proyectos no es una ruta ni un componente de la app', async () => {
  const app = await read('src/App.jsx');
  assert.doesNotMatch(app, /\/debug\/projects|ProjectsDebug/);
  await assert.rejects(read('src/components/ProjectsDebug.jsx'), { code: 'ENOENT' });
});

test('la portada declara una imagen de 1200x630 que existe', async () => {
  assert.match(await read('index.html'), /property="og:image" content="https:\/\/tecnofusion\.dev\/og-image\.png"/);
  const png = await read('public/og-image.png', null);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test('el extractor de PDF declara su propia vista previa de 1200x630', async () => {
  const html = await read('public/tools/pdf-adjuntos/index.html');
  for (const nombre of ['title', 'description', 'image', 'url', 'type', 'site_name', 'locale']) assert.ok(html.includes(`property="og:${nombre}" content="`), nombre);
  assert.match(html, /property="og:image" content="https:\/\/tecnofusion\.dev\/tools\/pdf-adjuntos\/og-image\.png"/);
  const png = await read('public/tools/pdf-adjuntos/og-image.png', null);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});
