export default function ProjectPagination({ label, page, hasNext, disabled, onPrevious, onNext }) {
  if (page === 1 && !hasNext) return null;
  const buttonClass = "min-h-10 px-3 rounded-sm border border-current text-xs font-medium disabled:opacity-40 hover:enabled:underline";

  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-2 py-2">
      <button type="button" className={buttonClass} disabled={disabled || page === 1} onClick={onPrevious}>Anterior</button>
      <span role="status" className="text-xs">Página {page}</span>
      <button type="button" className={buttonClass} disabled={disabled || !hasNext} onClick={onNext}>Siguiente</button>
    </nav>
  );
}
