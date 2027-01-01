import { logRequestFailure } from './logger.js';

const logCancelFailure = (error) => logRequestFailure('README: cancelar lectura', error);

export const README_MAX_BYTES = 128 * 1024;
export const README_AI_MAX_CHARS = 16_000;
export const README_LIMIT_MESSAGE = 'El README supera el máximo de 128 KiB.';

export class ReadmeTooLargeError extends Error {
  constructor() {
    super(README_LIMIT_MESSAGE);
  }
}

export function assertReadmeFileSize(file) {
  if (file.size > README_MAX_BYTES) throw new ReadmeTooLargeError();
}

export function assertReadmeTextSize(text) {
  if (text.length > README_MAX_BYTES || new TextEncoder().encode(text).byteLength > README_MAX_BYTES) {
    throw new ReadmeTooLargeError();
  }
}

export async function readBoundedText(response, { maxBytes = README_MAX_BYTES, signal } = {}) {
  if (!response.ok || !response.body) throw new Error('No se pudo cargar el README.');
  const reader = response.body.getReader();
  const abort = () => { void reader.cancel(signal.reason).catch(logCancelFailure); };
  let complete = false;
  signal?.addEventListener('abort', abort, { once: true });
  try {
    signal?.throwIfAborted();
    if (Number(response.headers.get('content-length')) > maxBytes) throw new ReadmeTooLargeError();
    const decoder = new TextDecoder();
    const parts = [];
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      signal?.throwIfAborted();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new ReadmeTooLargeError();
      parts.push(decoder.decode(value, { stream: true }));
    }
    complete = true;
    parts.push(decoder.decode());
    return parts.join('');
  } finally {
    signal?.removeEventListener('abort', abort);
    if (!complete) await reader.cancel().catch(logCancelFailure);
    reader.releaseLock();
  }
}

export async function readGithubReadme(response) {
  // El JSON incluye base64, saltos de línea escapados y metadatos.
  const data = JSON.parse(await readBoundedText(response, { maxBytes: README_MAX_BYTES * 2 }));
  if (!Number.isSafeInteger(data.size) || data.size < 0 || data.encoding !== 'base64' || typeof data.content !== 'string') {
    throw new Error('GitHub no devolvió un README en un formato compatible.');
  }
  if (data.size > README_MAX_BYTES) throw new ReadmeTooLargeError();
  const bytes = Uint8Array.from(atob(data.content), (char) => char.charCodeAt(0));
  if (bytes.length > README_MAX_BYTES) throw new ReadmeTooLargeError();
  return { text: new TextDecoder().decode(bytes), downloadUrl: data.download_url };
}
