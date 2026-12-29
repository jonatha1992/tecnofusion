import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import postcss from 'postcss';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { transformWithOxc } from 'vite';

async function renderUI(name, props) {
  const filename = `src/components/ui/${name}.jsx`;
  const source = await readFile(new URL(`../${filename}`, import.meta.url), 'utf8');
  const { code } = await transformWithOxc(source, filename, { jsx: { runtime: 'automatic' } });
  const resolved = code.replace(/from ["'](react(?:\/jsx-runtime)?)["']/g, (_, id) => `from "${import.meta.resolve(id)}"`);
  const { default: Component } = await import(`data:text/javascript;base64,${Buffer.from(resolved).toString('base64')}`);
  return renderToStaticMarkup(createElement(Component, props));
}

test('el skeleton anuncia la carga y solo anima si no se solicitó movimiento reducido', async () => {
  const html = await renderUI('LoadingSkeleton', { label: 'Cargando proyectos', rows: 4 });
  assert.match(html, /role="status"[^>]*><span[^>]*>Cargando proyectos<\/span><div aria-hidden="true"/);
  assert.equal([...html.matchAll(/class="tf-skeleton\b/g)].length, 4);

  const styles = postcss.parse(await readFile(new URL('../src/index.css', import.meta.url), 'utf8'));
  const animationContexts = [];
  styles.walkRules('.tf-skeleton::after', (rule) => {
    rule.walkDecls('animation', (declaration) => {
      assert.match(declaration.value, /^shimmer\b/);
      animationContexts.push([rule.parent.name, rule.parent.params]);
    });
  });
  assert.deepEqual(animationContexts, [['media', '(prefers-reduced-motion: no-preference)']]);
});

test('la confirmación usa diálogo nativo, ofrece Cancelar primero y bloquea ambas acciones al guardar', async () => {
  const props = { title: 'Confirmar eliminación', children: 'Esta acción no se puede deshacer.' };
  const open = await renderUI('ConfirmDialog', { ...props, busy: false });
  const labelledBy = open.match(/<dialog[^>]*aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelledBy);
  assert.ok(open.includes(`id="${labelledBy}"`));
  assert.match(open, /<button[^>]*autofocus=""[^>]*>Cancelar<\/button>.*<button[^>]*>Eliminar<\/button>/);
  assert.doesNotMatch(open, /<button[^>]*\sdisabled=""/);

  const pending = await renderUI('ConfirmDialog', { ...props, busy: true });
  assert.match(pending, /<dialog[^>]*aria-busy="true"/);
  assert.equal([...pending.matchAll(/<button[^>]*\sdisabled=""/g)].length, 2);
  assert.match(pending, /Eliminando…/);
});
