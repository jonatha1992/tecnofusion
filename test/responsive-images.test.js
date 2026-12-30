import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { coverImageProps, projectScreens } from '../src/data/projectCovers.js';

const read = (path) => readFileSync(path, 'utf8');

test('cada captura local ofrece dos AVIF reales y conserva el fallback WebP', () => {
  for (const slug of projectScreens) {
    const base = `/assets/projects/screens/${slug}`;
    const props = coverImageProps(`${base}.webp`);
    assert.equal(props.avifSrcSet, `${base}-480.avif 480w, ${base}-1200.avif 1200w`);
    assert.equal(props.srcSet, `${base}-600.webp 600w, ${base}.webp 1200w`);
    for (const [width, height] of [[480, 300], [1200, 750]]) {
      const image = readFileSync(`public${base}-${width}.avif`);
      assert.equal(image.toString('ascii', 4, 12), 'ftypavif');
      const ispe = image.indexOf('ispe');
      assert.ok(ispe > 0, slug);
      assert.equal(image.readUInt32BE(ispe + 8), width, slug);
      assert.equal(image.readUInt32BE(ispe + 12), height, slug);
      const fallback = width === 480 ? `${base}-600.webp` : `${base}.webp`;
      assert.ok(image.length < statSync(`public${fallback}`).size, slug);
    }
  }
  assert.equal(coverImageProps('/assets/projects/tecnofusion.svg').avifSrcSet, undefined);
  assert.equal(coverImageProps('https://example.org/screens/tecnofusion.webp').avifSrcSet, undefined);
});

test('portada y ficha eligen formato responsive sin diferir la imagen prioritaria', () => {
  const picture = read('src/components/common/ProjectImage.jsx');
  assert.match(picture, /<picture>\s*<source type="image\/avif" srcSet=\{avifSrcSet\} sizes=\{sizes\} \/>\s*\{image\}/);
  assert.match(read('src/components/Projects.jsx'), /<ProjectImage[^>]+sizes="[^"\n]+"[^>]+loading="lazy"/);
  assert.match(read('src/components/modals/ProjectDetailsModal.jsx'), /<ProjectImage[^>]+sizes="[^"\n]+"/);
  const hero = read('src/components/Hero.jsx');
  assert.match(hero, /<img[^>]+alt="PayAlert SaaS"[^>]+fetchpriority="high"[^>]+loading="eager"/);
  assert.match(hero, /<img[^>]+alt="Sentinel Compliance Engine"[^>]+loading="lazy"/);
});
