import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { liveLink } from '../src/data/brokenLinks.js';
import { mapPublicProjects } from '../src/services/publicProjects.js';
import { resolveProjectImage } from '../src/data/projectCovers.js';

const snapshot = JSON.parse(await readFile(new URL('../src/data/projects.json', import.meta.url), 'utf8'));
const publicProjects = mapPublicProjects(snapshot);

test('el catálogo público conserva las 28 fichas y su orden histórico', () => {
  assert.equal(snapshot.destino, 'tecnofusion');
  assert.equal(publicProjects.length, 28);
  assert.equal(new Set(publicProjects.map(project => project.id)).size, 28);
  assert.deepEqual(publicProjects.map(project => project.title), snapshot.projects.es.map(project => project.titulo));
  assert.deepEqual(snapshot.projects.es.map(project => project.orden), Array.from({ length: 28 }, (_, i) => i));
});

test('todas las fichas usan textos, tecnologías y enlaces del snapshot', () => {
  for (const [index, project] of publicProjects.entries()) {
    const source = snapshot.projects.es[index];
    assert.equal(project.description, source.descripcion_corta);
    assert.equal(project.longDescription, source.descripcion_larga);
    assert.deepEqual(project.technologies, source.tecnologias);
    assert.equal(project.githubLink, liveLink(source.url_repo));
    assert.equal(project.previewLink, liveLink(source.url_publica));
    for (const url of [project.githubLink, project.previewLink]) {
      if (url) assert.ok(['https:', 'http:'].includes(new URL(url).protocol));
    }
    assert.equal(project.image, resolveProjectImage(source.titulo, source.capturas[0]));
    assert.equal(project.status, snapshot.presentation[source.id].status);
    assert.equal(project.readmeUrl, liveLink(snapshot.presentation[source.id].readmeUrl));
  }
});
