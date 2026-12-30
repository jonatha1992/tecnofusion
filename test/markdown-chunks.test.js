import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'vite';

const modulePath = (id) => id?.replaceAll('\\', '/') || '';

test('el build carga los modales y el lector Markdown solo bajo demanda', async (t) => {
  const { output } = await build({ logLevel: 'silent', build: { write: false, copyPublicDir: false } });
  const chunks = new Map(output.filter(({ type }) => type === 'chunk').map((chunk) => [chunk.fileName, chunk]));
  const find = (file) => [...chunks.values()].find(({ facadeModuleId }) => modulePath(facadeModuleId).endsWith(`/${file}`));
  const catalog = find('Projects.jsx');
  const readme = find('ReadmeModal.jsx');
  const details = find('ProjectDetailsModal.jsx');
  assert.ok(catalog && readme && details, 'Cada modal debe tener un punto de entrada propio');
  assert.ok(catalog.dynamicImports.includes(readme.fileName));
  assert.ok(catalog.dynamicImports.includes(details.fileName));

  function staticChunks(entries) {
    const seen = new Set();
    function visit(chunk) {
      if (!chunk || seen.has(chunk)) return;
      seen.add(chunk);
      chunk.imports.forEach((fileName) => visit(chunks.get(fileName)));
    }
    entries.forEach(visit);
    return [...seen];
  }
  const initial = staticChunks([...chunks.values()].filter(({ isEntry }) => isEntry));
  const home = staticChunks([...initial, catalog, ...['Contact.jsx', 'Servicios.jsx', 'CustomerAssistant.jsx'].map(find)]);
  const packages = (list) => list.flatMap(({ modules }) => Object.keys(modules).map(modulePath));
  for (const dependency of ['react-markdown', 'remark-gfm']) {
    const match = (id) => id.includes(`/node_modules/${dependency}/`);
    assert.ok(!packages(home).some(match), `${dependency} no pertenece al JS de portada`);
    assert.ok(!packages(staticChunks([details])).some(match), `${dependency} tampoco pertenece a la ficha`);
    assert.ok(packages(staticChunks([readme])).some(match), `${dependency} debe incluirse al cargar README`);
  }
  const bytes = (list) => list.reduce((total, { code }) => total + Buffer.byteLength(code), 0);
  t.diagnostic(`JS inicial: ${bytes(initial)} bytes sin comprimir; portada con catálogo y demás secciones: ${bytes(home)} bytes`);
});
