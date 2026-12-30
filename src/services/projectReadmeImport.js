import { assertReadmeFileSize, assertReadmeTextSize, readGithubReadme } from './readmeLimits.js';

const OWNER = /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i;
const REPO = /^(?!\.{1,2}$)[a-z\d_.-]+$/i;

export class ReadmeInputError extends Error {}

const GITHUB_PREFIX = /^(?:https?:\/\/)?(?:www\.)?github\.com\//i;

function getGithubRepo(link) {
  const value = link?.trim();
  if (!value) throw new ReadmeInputError('Ingresá el enlace de GitHub.');
  const isGithubLink = GITHUB_PREFIX.test(value);
  const [owner, rawRepo, ...path] = value.replace(GITHUB_PREFIX, '').split(/[?#]/, 1)[0].split('/');
  const repo = rawRepo?.replace(/\.git$/i, '');
  if (!OWNER.test(owner) || !repo || !REPO.test(repo) || (!isGithubLink && path.some(Boolean))) {
    throw new ReadmeInputError('Ingresá un enlace de GitHub válido o usuario/repositorio.');
  }
  return `${owner}/${repo}`;
}

export async function importProjectReadme({ method, githubLink, file, text }, { fetchReadme, analyze, onGithubRepo }) {
  let content;
  let downloadUrl;
  if (method === 'github') {
    const repo = getGithubRepo(githubLink);
    onGithubRepo(repo);
    const response = await fetchReadme(`https://api.github.com/repos/${repo}/readme`);
    if (!response.ok) throw new Error('No se encontró README en el repositorio (o límite de API excedido).');
    ({ text: content, downloadUrl } = await readGithubReadme(response));
  } else if (file) {
    assertReadmeFileSize(file);
    content = await file.text();
  } else {
    assertReadmeTextSize(text);
    content = text;
  }
  if (!content.trim()) throw new ReadmeInputError('Subí un archivo o pegá el contenido del README.');
  const result = await analyze(content);
  return {
    fields: {
      title: result.title || '',
      description: result.description || '',
      technologies: Array.isArray(result.technologies) ? result.technologies.join(', ') : result.technologies || '',
    },
    downloadUrl,
  };
}
