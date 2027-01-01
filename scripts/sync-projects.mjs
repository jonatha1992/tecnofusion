import process from 'node:process';
import { writeFile, readFile, rename, rm } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { liveLink } from '../src/data/brokenLinks.js';

const CATEGORIES = ['web-ecommerce', 'datos-ml', 'automatizacion', 'seguridad-forense', 'infraestructura', 'movil-escritorio'];
const FIELDS = ['id', 'titulo', 'descripcion_corta', 'descripcion_larga', 'tecnologias', 'url_publica', 'url_repo', 'capturas', 'categoria', 'rol', 'cliente', 'anio', 'destacado', 'orden'];

function validUrl(value) {
  if (typeof value !== 'string' || value.length > 2000) return false;
  if (!value) return true;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}

function validProject(project) {
  if (!project || Object.keys(project).length !== FIELDS.length || FIELDS.some(key => !Object.hasOwn(project, key))) return false;
  if (!['id', 'titulo'].every(key => typeof project[key] === 'string' && project[key].trim())) return false;
  if (!['descripcion_corta', 'descripcion_larga', 'rol', 'cliente'].every(key => typeof project[key] === 'string')) return false;
  if (!CATEGORIES.includes(project.categoria) || typeof project.destacado !== 'boolean') return false;
  if (!Number.isInteger(project.orden) || Math.abs(project.orden) > 1000000) return false;
  if (project.anio !== null && (!Number.isInteger(project.anio) || project.anio < 1970 || project.anio > 2100)) return false;
  if (!['url_publica', 'url_repo'].every(key => validUrl(project[key]))) return false;
  if (!Array.isArray(project.tecnologias) || project.tecnologias.length > 50 || !project.tecnologias.every(value => typeof value === 'string' && value.trim() && value.length <= 100)) return false;
  return Array.isArray(project.capturas) && project.capturas.length <= 20 && project.capturas.every(value => value && validUrl(value));
}

export async function syncProjects({ baseUrl = process.env.CONTROL_APPS_PUBLIC_URL, destino = 'tecnofusion', idiomas = ['es'], file = fileURLToPath(new URL('../src/data/projects.json', import.meta.url)), fetchImpl = fetch, warn = console.warn, timeout = 5000 } = {}) {
  if (!baseUrl) {
    warn('[proyectos] CONTROL_APPS_PUBLIC_URL ausente; se conserva el snapshot commiteado.');
    return false;
  }
  const temporary = `${file}.tmp`;
  try {
    const signal = AbortSignal.timeout(timeout);
    const projects = {};
    for (const idioma of idiomas) {
      const items = [];
      let total;
      do {
        const url = new URL('/v1/projects', baseUrl);
        url.search = new URLSearchParams({ destino, idioma, limit: '50', offset: String(items.length) }).toString();
        const response = await fetchImpl(url, { signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const page = await response.json();
        if (!page || page.version !== 1 || page.destino !== destino || page.idioma !== idioma || page.limit !== 50 || page.offset !== items.length || !Number.isSafeInteger(page.total) || page.total <= 0 || (total !== undefined && total !== page.total)) throw new Error('Contrato o paginación inválidos');
        total ??= page.total;
        if (!Array.isArray(page.projects) || page.projects.length !== Math.min(50, total - items.length) || !page.projects.every(validProject)) throw new Error('Proyectos vacíos, incompletos o inválidos');
        items.push(...page.projects);
        if (new Set(items.map(item => item.id)).size !== items.length) throw new Error('Identificadores duplicados');
      } while (items.length < total);
      projects[idioma] = items;
    }
    const { presentation = {} } = JSON.parse(await readFile(file, 'utf8'));
    for (const item of Object.values(projects).flat()) {
      item.url_publica = liveLink(item.url_publica);
      item.url_repo = liveLink(item.url_repo);
    }
    await writeFile(temporary, `${JSON.stringify({ version: 1, destino, presentation, projects })}\n`);
    await rename(temporary, file);
    return true;
  } catch (error) {
    await rm(temporary, { force: true });
    warn(`[proyectos] ${error.message}; se conserva el snapshot commiteado.`);
    return false;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await syncProjects();

