import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'vite';

const site = 'https://tecnofusion.dev';
const routes = [
  ['/privacidad', 'Política de Privacidad', /acceso con Google/],
  ['/terminos', 'Condiciones del Servicio', /acceder a sus servicios/],
];

function meta(html, name) {
  const values = [...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"\s*\/?>/g)]
    .filter(([, key]) => key === name).map(([, , value]) => value);
  assert.equal(values.length, 1, `Se esperaba una etiqueta ${name}`);
  return values[0];
}

test('Vite genera las páginas legales con metadata propia y assets funcionales', async () => {
  const { output } = await build({ logLevel: 'silent', build: { write: false, copyPublicDir: false } });
  const assets = new Map(output.map((entry) => [entry.fileName, entry]));
  const home = assets.get('index.html').source;
  assert.equal(meta(home, 'og:url'), `${site}/`);
  const entry = home.match(/<script\b[^>]*\bsrc="\/(assets\/[^"\s]+\.js)"/)[1];
  assert.ok(assets.has(entry));

  for (const [path, title, descriptionPattern] of routes) {
    const { source: html } = assets.get(`${path.slice(1)}/index.html`);
    const description = meta(html, 'description');
    assert.match(description, descriptionPattern);
    assert.match(html, new RegExp(`<title>${title} \\| TecnoFusion</title>`));
    assert.ok(html.includes(`<link rel="canonical" href="${site}${path}"`));
    assert.ok(html.includes(`src="/${entry}"`));
    for (const [name, value] of Object.entries({
      'og:title': `${title} | TecnoFusion`,
      'og:description': description,
      'og:url': `${site}${path}`,
      'og:type': 'website',
      'og:site_name': 'tecnofusion.dev',
      'og:locale': 'es_AR',
      'og:image': `${site}/og-image.png`,
      'og:image:width': '1200',
      'og:image:height': '630',
      'twitter:card': 'summary_large_image',
      'twitter:title': `${title} | TecnoFusion`,
      'twitter:description': description,
      'twitter:image': `${site}/og-image.png`,
    })) assert.equal(meta(html, name), value);
  }
});

test('Firebase enruta las URLs legales antes del fallback de la SPA', async () => {
  const { hosting } = JSON.parse(await readFile(new URL('../firebase.json', import.meta.url), 'utf8'));
  const { rewrites, trailingSlash } = hosting.find(({ site }) => site === 'tecnofusion-dev');
  assert.equal(trailingSlash, false);
  for (const [path] of routes) {
    assert.deepEqual(rewrites.find(({ source }) => source === path || source === '**'), {
      source: path, destination: `${path}/index.html`,
    });
  }
});