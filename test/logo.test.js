import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

test('small brand mark is vector, lighter than the former header raster and shared with PDF tools', () => {
  const header = readFileSync(new URL('../src/components/Header.jsx', import.meta.url), 'utf8');
  assert.match(header, /src="\/tecnofusion-mark\.svg"/);
  const mark = new URL('../public/tecnofusion-mark.svg', import.meta.url);
  const svg = readFileSync(mark, 'utf8');
  assert.match(svg, /viewBox="0 0 520 520"/);
  assert.match(svg, /fill="#009aff"/);
  assert.match(svg, /fill="#fff"/);
  assert.match(svg, /fill="#1c1c1c"/);
  assert.ok(statSync(mark).size < 3667);
  assert.equal(readFileSync(new URL('../public/tools/pdf-adjuntos/tecnofusion-mark.svg', import.meta.url), 'utf8'), svg);
  assert.doesNotMatch(svg, /<image|<script|https?:\/\/(?!www\.w3\.org)/);
});
