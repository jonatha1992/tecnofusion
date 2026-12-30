import assert from 'node:assert/strict';
import test from 'node:test';
import { importProjectReadme, ReadmeInputError } from '../src/services/projectReadmeImport.js';
import { README_MAX_BYTES, ReadmeTooLargeError } from '../src/services/readmeLimits.js';

const readmeUrl = 'https://raw.githubusercontent.com/owner/my-project/main/README.md';

function githubResponse(text) {
  const bytes = Buffer.from(text);
  return Response.json({ size: bytes.length, content: bytes.toString('base64'), encoding: 'base64', download_url: readmeUrl });
}

test('importa el README de GitHub con clientes inyectados', async () => {
  const calls = [];
  const result = await importProjectReadme({ method: 'github', githubLink: 'https://github.com/owner/my-project.git' }, {
    onGithubRepo: (repo) => calls.push(repo),
    fetchReadme: (url) => { calls.push(url); return githubResponse('# Proyecto á'); },
    analyze: (text) => { calls.push(text); return { title: 'Proyecto', technologies: ['React', 'Vite'] }; },
  });
  assert.deepEqual(calls, ['owner/my-project', 'https://api.github.com/repos/owner/my-project/readme', '# Proyecto á']);
  assert.deepEqual(result, { fields: { title: 'Proyecto', description: '', technologies: 'React, Vite' }, downloadUrl: readmeUrl });
});

test('no usa red ni IA para una entrada inválida o demasiado grande', async () => {
  const unexpected = () => assert.fail('No corresponde invocar al cliente');
  const clients = { fetchReadme: unexpected, analyze: unexpected, onGithubRepo: unexpected };
  await assert.rejects(importProjectReadme({ method: 'github', githubLink: 'https://otro.example/github.com/owner/repo' }, clients), ReadmeInputError);
  await assert.rejects(importProjectReadme({ method: 'file', text: '  ' }, clients), ReadmeInputError);
  await assert.rejects(importProjectReadme({ method: 'file', file: { size: README_MAX_BYTES + 1, text: unexpected } }, clients), ReadmeTooLargeError);
});

test('prefiere el archivo frente al texto pegado y no consulta GitHub', async () => {
  const result = await importProjectReadme({ method: 'file', file: new File(['documento'], 'README.md'), text: 'otro' }, {
    fetchReadme: () => assert.fail('No corresponde consultar GitHub'),
    analyze: (text) => { assert.equal(text, 'documento'); return { description: text, technologies: 'Vite' }; },
  });
  assert.deepEqual(result.fields, { title: '', description: 'documento', technologies: 'Vite' });
  assert.equal(result.downloadUrl, undefined);
});
