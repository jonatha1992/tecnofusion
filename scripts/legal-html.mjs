import { legalPages } from '../src/data/legalPages.js';

const site = 'https://tecnofusion.dev';
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (text) => text.replace(/[&<>"]/g, (char) => entities[char]);

export function legalHtml() {
  return {
    name: 'tecnofusion-legal-html',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const entry = bundle['index.html'];
        if (entry?.type !== 'asset' || typeof entry.source !== 'string') {
          throw new Error('No se generó la plantilla HTML de portada.');
        }

        for (const { path, title, description } of Object.values(legalPages)) {
          const url = `${site}${path}`;
          const pageTitle = escapeHtml(`${title} | TecnoFusion`);
          const summary = escapeHtml(description);
          const html = entry.source
            .replace(/<title>[^<]*<\/title>/, `<title>${pageTitle}</title>`)
            .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*(")/g, `$1${summary}$2`)
            .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${pageTitle}$2`)
            .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
            .replace('</head>', [
              `  <link rel="canonical" href="${url}" />`,
              `  <meta name="twitter:title" content="${pageTitle}" />`,
              `  <meta name="twitter:description" content="${summary}" />`,
              `  <meta name="twitter:image" content="${site}/og-image.png" />`,
              '</head>',
            ].join('\n'));

          this.emitFile({ type: 'asset', fileName: `${path.slice(1)}/index.html`, source: html });
        }
      },
    },
  };
}