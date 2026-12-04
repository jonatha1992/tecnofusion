import { resolveProjectImage } from '../data/projectCovers.js';

export const mapPublicProjects = (snapshot) => snapshot.projects.es.map((project) => ({
  id: project.id,
  title: project.titulo,
  description: project.descripcion_corta,
  longDescription: project.descripcion_larga,
  technologies: project.tecnologias,
  previewLink: project.url_publica,
  githubLink: project.url_repo,
  image: resolveProjectImage(project.titulo, project.capturas[0]),
  status: snapshot.presentation[project.id]?.status || '',
  readmeUrl: snapshot.presentation[project.id]?.readmeUrl || '',
}));
