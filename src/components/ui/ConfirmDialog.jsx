import { useEffect, useId, useRef } from 'react';

export default function ConfirmDialog({ title, children, onCancel, onConfirm, busy }) {
  const ref = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-lg bg-white p-0 text-gray-900 backdrop:bg-black/50"
    >
      <section>
        <h3 id={titleId} className="border-b border-gray-200 px-4 py-3 text-sm font-bold">{title}</h3>
        <p id={descriptionId} className="px-4 py-3 text-sm text-gray-600">{children}</p>
        <div className="flex justify-end gap-2 bg-gray-50 px-4 py-3">
          <button type="button" autoFocus disabled={busy} onClick={onCancel} className="min-h-10 rounded-sm border border-gray-300 bg-white px-3 text-sm font-medium disabled:opacity-60">
            Cancelar
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-red-700 px-3 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60">
            {busy && <span aria-hidden="true" className="size-3 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />}
            {busy ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </section>
    </dialog>
  );
}