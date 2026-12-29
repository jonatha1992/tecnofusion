export default function LoadingSkeleton({ label, rows = 3, className = '' }) {
  return (
    <div role="status" className={`space-y-3 ${className}`}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="tf-skeleton h-9 rounded-md last:w-3/4" />
        ))}
      </div>
    </div>
  );
}