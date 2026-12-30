export async function checkForUpdate(current, { signal, fetchVersion = fetch } = {}) {
  if (!current.sha) return false;
  const response = await fetchVersion('/version.json', { cache: 'no-store', signal });
  if (!response.ok) return false;
  const next = await response.json();
  return typeof next?.version === 'string' && next.version.length > 0 && /^[a-f0-9]{7}$/i.test(next.sha)
    && (current.version !== next.version || current.sha !== next.sha);
}
