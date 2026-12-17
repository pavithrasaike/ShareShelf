import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pages, onPageChange }) {
  if (!pages || pages <= 1) return null;

  // Show at most five page buttons around the current page.
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);

  return (
    <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
      <button type="button" className="btn-secondary !px-3" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <ChevronLeft size={18} />
      </button>
      {numbers.map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onPageChange(n)}
          aria-current={n === page ? 'page' : undefined}
          className={`h-10 w-10 rounded-xl text-sm font-semibold transition ${n === page ? 'bg-forest text-white' : 'bg-white text-ink hover:bg-mint'}`}
        >
          {n}
        </button>
      ))}
      <button type="button" className="btn-secondary !px-3" onClick={() => onPageChange(page + 1)} disabled={page >= pages} aria-label="Next page">
        <ChevronRight size={18} />
      </button>
    </nav>
  );
}
