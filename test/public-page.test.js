import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path, encoding = 'utf8') => readFile(new URL(`../${path}`, import.meta.url), encoding);

test('el diagnóstico de proyectos queda detrás del ingreso de administración', async () => {
  const app = await read('src/App.jsx');
  assert.match(app, /path="\/debug\/projects"\s+element=\{\s*<PrivateRoute>\s*<ProjectsDebug \/>/);
});

test('la portada declara una imagen de 1200x630 que existe', async () => {
  assert.match(await read('index.html'), /property="og:image" content="https:\/\/tecnofusion\.dev\/og-image\.png"/);
  const png = await read('public/og-image.png', null);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});
