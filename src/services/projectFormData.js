import { assertReadmeTextSize } from './readmeLimits.js';

const displayTechnologies = (value) => Array.isArray(value) ? value.join(', ') : value || '';

export function getProjectFormValues(project) {
  return {
    title: project.title,
    description: project.description,
    githubLink: project.githubLink,
    previewLink: project.previewLink || '',
    isDeployed: project.isDeployed ?? true,
    technologies: displayTechnologies(project.technologies),
    status: project.status || 'Desarrollo',
  };
}

export function prepareProjectSave(values, { importMethod, readmeFile, readmeText, githubReadmeUrl }) {
  const projectData = {
    ...values,
    technologies: typeof values.technologies === 'string'
      ? values.technologies.split(',').map((tech) => tech.trim()).filter(Boolean)
      : values.technologies,
  };
  if (importMethod === 'github' && githubReadmeUrl) {
    return { projectData: { ...projectData, readmeUrl: githubReadmeUrl }, readmeUpload: null };
  }
  if (importMethod === 'file' && !readmeFile && readmeText.trim()) {
    assertReadmeTextSize(readmeText);
    return { projectData, readmeUpload: new File([readmeText], 'README.md', { type: 'text/markdown' }) };
  }
  return { projectData, readmeUpload: readmeFile };
}
