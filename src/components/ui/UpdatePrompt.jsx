import { useEffect, useState } from 'react';
import { checkForUpdate } from '../../services/appVersion';
import { logRequestFailure } from '../../services/logger';

const current = __TF_BUILD_VERSION__;

export default function UpdatePrompt() {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let controller;
    async function check() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        const next = await checkForUpdate(current, { signal });
        if (!signal.aborted) setAvailable(next);
      } catch (error) {
        if (!signal.aborted) logRequestFailure('Versión del sitio', error);
      }
    }
    void check();
    window.addEventListener('focus', check);
    return () => {
      controller?.abort();
      window.removeEventListener('focus', check);
    };
  }, [current]);

  if (!available) return null;
  return (
    <aside className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-[6px] border border-[#1C1C1C]/20 bg-[#F2EFE9] p-3 text-sm text-[#1C1C1C] sm:left-4 sm:right-auto">
      <p role="status">Hay una versión nueva disponible.</p>
      <button className="min-h-10 shrink-0 rounded-[6px] bg-[#1C1C1C] px-3 font-medium text-[#F2EFE9]" type="button" onClick={() => window.location.reload()}>
        Actualizar
      </button>
    </aside>
  );
}
