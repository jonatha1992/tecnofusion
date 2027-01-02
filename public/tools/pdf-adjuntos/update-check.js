const SHA_RE = /^[a-f0-9]{7}$/i;
const VERSION_URL = '/version.json';
const POLL_MS = 5 * 60 * 1000;

export function parseBuildVersion(doc = document) {
  const version = doc.querySelector('meta[name="tf-version"]')?.getAttribute('content')?.trim() || '';
  const sha = doc.querySelector('meta[name="tf-sha"]')?.getAttribute('content')?.trim() || '';
  if (!version || version.startsWith('__TF_') || !SHA_RE.test(sha)) {
    return { version: '', sha: '' };
  }
  return { version, sha };
}

export function isValidManifest(data) {
  return typeof data?.version === 'string' && data.version.length > 0 && SHA_RE.test(data?.sha || '');
}

export function hasNewVersion(current, next) {
  if (!isValidManifest(current) || !isValidManifest(next)) return false;
  return current.version !== next.version || current.sha.toLowerCase() !== next.sha.toLowerCase();
}

export async function fetchManifest({ signal, fetchVersion = fetch, url = VERSION_URL } = {}) {
  const response = await fetchVersion(url, { cache: 'no-store', signal });
  if (!response.ok) return null;
  const data = await response.json();
  return isValidManifest(data) ? { version: data.version, sha: data.sha } : null;
}

export function mountUpdatePrompt({
  doc = document,
  win = window,
  fetchVersion = fetch,
  reload = () => win.location.reload(),
  hasLoadedFiles = () => doc.querySelectorAll('#out .pdf').length > 0,
  pollMs = POLL_MS,
} = {}) {
  const banner = doc.getElementById('update-prompt');
  const msgEl = doc.getElementById('update-msg');
  const updateBtn = doc.getElementById('update-now');
  const laterBtn = doc.getElementById('update-later');
  const versionEl = doc.getElementById('tf-version');
  const confirmDlg = doc.getElementById('update-confirm');
  const confirmGo = doc.getElementById('update-confirm-go');
  const confirmNo = doc.getElementById('update-confirm-no');
  if (!banner || !updateBtn) return { check: async () => false, stop: () => {} };

  let current = parseBuildVersion(doc);
  let dismissedSha = '';
  let controller = null;

  function renderVersion(v) {
    if (versionEl && isValidManifest(v)) {
      versionEl.textContent = `v${v.version} · ${v.sha}`;
    }
  }
  renderVersion(current);

  function showBanner(next) {
    if (dismissedSha === next.sha) return;
    banner.dataset.pendingSha = next.sha;
    if (msgEl) {
      msgEl.textContent = `Hay una versión nueva disponible (v${next.version}).`;
    }
    banner.hidden = false;
  }

  async function check() {
    controller?.abort();
    controller = typeof AbortController === 'function' ? new AbortController() : null;
    const signal = controller?.signal;
    try {
      const next = await fetchManifest({ signal, fetchVersion });
      if (signal?.aborted || !next) return false;
      if (!isValidManifest(current)) {
        current = next;
        renderVersion(current);
        return false;
      }
      if (hasNewVersion(current, next)) {
        showBanner(next);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  function requestUpdate() {
    if (hasLoadedFiles() && confirmDlg && typeof confirmDlg.showModal === 'function') {
      confirmDlg.showModal();
      return;
    }
    reload();
  }

  const onLater = () => {
    banner.hidden = true;
    dismissedSha = banner.dataset.pendingSha || 'dismissed';
  };
  const onConfirmNo = () => confirmDlg?.close();
  const onConfirmGo = () => {
    confirmDlg?.close();
    reload();
  };
  const onFocus = () => { void check(); };
  const onVisibility = () => {
    if (doc.visibilityState === 'visible') void check();
  };

  updateBtn.addEventListener('click', requestUpdate);
  laterBtn?.addEventListener('click', onLater);
  confirmNo?.addEventListener('click', onConfirmNo);
  confirmGo?.addEventListener('click', onConfirmGo);
  win.addEventListener('focus', onFocus);
  doc.addEventListener('visibilitychange', onVisibility);

  const timer = pollMs > 0 ? win.setInterval(() => { void check(); }, pollMs) : null;
  void check();

  return {
    check,
    stop() {
      controller?.abort();
      if (timer != null) win.clearInterval(timer);
      updateBtn.removeEventListener('click', requestUpdate);
      laterBtn?.removeEventListener('click', onLater);
      confirmNo?.removeEventListener('click', onConfirmNo);
      confirmGo?.removeEventListener('click', onConfirmGo);
      win.removeEventListener('focus', onFocus);
      doc.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.getElementById('update-prompt')) {
  mountUpdatePrompt();
}
