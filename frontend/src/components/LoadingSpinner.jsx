export default function LoadingSpinner({ label = 'Loading…', className = '' }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-3 py-12 text-slate-500 ${className}`}>
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-mint border-t-forest" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
