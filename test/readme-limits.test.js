import test from 'node:test';
import assert from 'node:assert/strict';
import { README_MAX_BYTES, ReadmeTooLargeError, assertReadmeFileSize, assertReadmeTextSize, readBoundedText, readGithubReadme } from '../src/services/readmeLimits.js';

test('el límite local usa bytes UTF-8 y acepta exactamente 128 KiB', () => {
  const text = 'á'.repeat(README_MAX_BYTES / 2);
  assert.doesNotThrow(() => assertReadmeTextSize(text));
  assert.throws(() => assertReadmeTextSize(`${text}a`), ReadmeTooLargeError);
  assert.doesNotThrow(() => assertReadmeFileSize(new Blob([text])));
  assert.throws(() => assertReadmeFileSize(new Blob([text, 'x'])), ReadmeTooLargeError);
});

test('no lee el stream si Content-Length ya supera el límite', async () => {
  let reads = 0;
  let cancelled = false;
  const stream = new ReadableStream({ pull() { reads++; }, cancel() { cancelled = true; } }, { highWaterMark: 0 });
  await assert.rejects(readBoundedText(new Response(stream, { headers: { 'content-length': 9 } }), { maxBytes: 8 }), ReadmeTooLargeError);
  assert.equal(reads, 0);
  assert.equal(cancelled, true);
});

test('corta la descarga sin Content-Length y aborta un stream pendiente al cerrar', async () => {
  let cancelled = false;
  const long = new ReadableStream({ start(c) { c.enqueue(new Uint8Array(9)); }, cancel() { cancelled = true; } });
  await assert.rejects(readBoundedText(new Response(long), { maxBytes: 8 }), ReadmeTooLargeError);
  assert.equal(cancelled, true);
  const controller = new AbortController();
  let closed = false;
  const pending = new ReadableStream({ cancel() { closed = true; } });
  const reading = readBoundedText(new Response(pending), { signal: controller.signal });
  controller.abort();
  await assert.rejects(reading, { name: 'AbortError' });
  assert.equal(closed, true);
});

test('GitHub conserva UTF-8 y valida los bytes reales además del tamaño anunciado', async () => {
  const body = (bytes, size) => new Response(JSON.stringify({ content: bytes.toString('base64'), size, encoding: 'base64', download_url: 'https://example.com/README.md' }));
  assert.deepEqual(await readGithubReadme(body(Buffer.from('Información'), 12)), { text: 'Información', downloadUrl: 'https://example.com/README.md' });
  await assert.rejects(readGithubReadme(body(Buffer.alloc(README_MAX_BYTES + 1), 1)), ReadmeTooLargeError);
  await assert.rejects(readGithubReadme(body(Buffer.from('x'), README_MAX_BYTES + 1)), ReadmeTooLargeError);
});
