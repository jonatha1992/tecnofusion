import test from 'node:test';
import assert from 'node:assert/strict';
import { liveLink } from '../src/data/brokenLinks.js';
import { mapPublicProjects } from '../src/services/publicProjects.js';

test('descarta los enlaces rotos aunque cambie la forma de escribirlos', () => {
  for (const url of [
    'https://github.com/jonatha1992/voxnote-ai',
    'http://www.github.com/Jonatha1992/GestorCOC/',
    'https://github.com/jonatha1992/spinpredictor2.git',
    'https://github.com/jonatha1992/aesfron/tree/main?tab=readme#top',
    'https://github.com/jonatha1992/vue_aplicacion_expenses ',
    'https://raw.githubusercontent.com/jonatha1992/gestorcoc/main/README.md',
    'https://spinpredictor.site/',
    'http://WWW.AESFRON.COM/login',
    'https://drive.google.com/drive/folders/1xQjfPNuMF6r0xZRcek96iU9X9TViqP21?usp=sharing',
    'https://firebasestorage.googleapis.com/v0/b/tecnofuision-it.firebasestorage.app/o/projects%2Fa%2FREADME.md?alt=media',
  ]) assert.equal(liveLink(url), '', url);
});

test('conserva los enlaces sanos, incluidos los de nombre parecido', () => {
  for (const url of [
    'https://github.com/jonatha1992/spinpredictor',
    'https://github.com/jonatha1992/aesfron-docs',
    'https://github.com/otro/gestorcoc',
    'https://aesfron.com.ar',
    'https://drive.google.com/drive/folders/otra',
    'https://matchanalyzer.com.ar',
    '',
    'no es una URL',
  ]) assert.equal(liveLink(url), url);
});

test('el catálogo no ofrece botones hacia destinos rotos', () => {
  const [project] = mapPublicProjects({
    presentation: { a: { readmeUrl: 'https://raw.githubusercontent.com/jonatha1992/aesfron/main/README.md' } },
    projects: { es: [{ id: 'a', titulo: 'A', tecnologias: [], capturas: [], url_publica: 'https://aesfron.com/', url_repo: 'https://github.com/jonatha1992/aesfron' }] },
  });
  assert.deepEqual([project.previewLink, project.githubLink, project.readmeUrl], ['', '', '']);
});
