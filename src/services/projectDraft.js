const DRAFT_KEY = 'project-form-new';

const strings = ['title', 'description', 'githubLink', 'previewLink', 'technologies', 'status'];

export function readProjectDraft(storage, defaults) {
  const stored = storage.getItem(DRAFT_KEY);
  if (stored === null) return null;
  const values = JSON.parse(stored)?.values;
  if (!values || typeof values !== 'object' || Array.isArray(values)) throw new Error('Borrador de proyecto inválido.');
  const draft = { ...defaults };
  for (const field of strings) {
    if (typeof values[field] === 'string') draft[field] = values[field];
  }
  if (typeof values.isDeployed === 'boolean') draft.isDeployed = values.isDeployed;
  return draft;
}

export function writeProjectDraft(storage, values) {
  if (values.title || values.description || values.githubLink || values.previewLink) {
    storage.setItem(DRAFT_KEY, JSON.stringify({ values }));
  }
}

export function clearProjectDraft(storage) {
  storage.removeItem(DRAFT_KEY);
}
