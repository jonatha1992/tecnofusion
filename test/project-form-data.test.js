import assert from 'node:assert/strict';
import test from 'node:test';
import { getProjectFormValues, prepareProjectSave } from '../src/services/projectFormData.js';
import { README_MAX_BYTES, ReadmeTooLargeError } from '../src/services/readmeLimits.js';

const values = { title: 'Proyecto', technologies: 'React, , Firebase ' };

test('prepara texto pegado como archivo README y normaliza tecnologías sin mutar el formulario', async () => {
  const { projectData, readmeUpload } = prepareProjectSave(values, {
    importMethod: 'file', readmeText: '# Proyecto', readmeFile: null,
  });
  assert.deepEqual(projectData.technologies, ['React', 'Firebase']);
  assert.equal(values.technologies, 'React, , Firebase ');
  assert.equal(readmeUpload.name, 'README.md');
  assert.equal(await readmeUpload.text(), '# Proyecto');
  assert.throws(() => prepareProjectSave(values, {
    importMethod: 'file', readmeText: 'á'.repeat(README_MAX_BYTES / 2 + 1),
  }), ReadmeTooLargeError);
});

test('una URL de README de GitHub reemplaza cualquier archivo seleccionado', () => {
  const githubReadmeUrl = 'https://raw.githubusercontent.com/example/project/main/README.md';
  const { projectData, readmeUpload } = prepareProjectSave(values, {
    importMethod: 'github', githubReadmeUrl, readmeFile: new File(['local'], 'README.md'),
  });
  assert.equal(projectData.readmeUrl, githubReadmeUrl);
  assert.equal(readmeUpload, null);
});

test('la ficha no desplegada conserva ese estado al editarla', () => {
  const form = getProjectFormValues({ title: 'Proyecto', isDeployed: false, technologies: ['React', 'Firebase'] });
  assert.equal(form.isDeployed, false);
  assert.equal(form.previewLink, '');
  assert.equal(form.status, 'Desarrollo');
  assert.equal(form.technologies, 'React, Firebase');
});