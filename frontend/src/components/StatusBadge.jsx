const STYLES = {
  Available: 'bg-mint text-forest',
  'Currently Borrowed': 'bg-accent/30 text-amber-900',
  Unavailable: 'bg-slate-200 text-slate-700',
  Pending: 'bg-accent/30 text-amber-900',
  Approved: 'bg-emerald-100 text-emerald-800',
  Active: 'bg-sky-100 text-sky-800',
  Overdue: 'bg-red-100 text-red-700',
  Returned: 'bg-slate-200 text-slate-700',
  Rejected: 'bg-red-50 text-red-700',
  Cancelled: 'bg-slate-100 text-slate-600',
  'Brand New': 'bg-mint text-forest',
  'Like New': 'bg-mint text-forest',
  Good: 'bg-slate-100 text-slate-700',
  Fair: 'bg-orange-50 text-orange-800',
};

/** Coloured pill for any listing availability, request status or condition. */
export default function StatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        STYLES[status] || 'bg-slate-100 text-slate-700'
      } ${className}`}
    >
      {status}
    </span>
  );
}
