import { SlidersHorizontal, X } from 'lucide-react';
import { AVAILABILITY, CATEGORIES, CONDITIONS } from '../utils/constants.js';

/**
 * Filters are passed in as values and emitted as changes. The Explore page keeps
 * them in the URL, so a filtered view can be shared or bookmarked.
 */
export default function FilterSidebar({ filters, onChange, onClear, className = '' }) {
  const set = (key) => (event) => onChange({ [key]: event.target.value });
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <aside className={`card h-fit space-y-5 p-5 ${className}`} aria-label="Filter listings">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold text-ink">
          <SlidersHorizontal size={18} className="text-forest" aria-hidden="true" />
          Filters
        </h2>
        {hasFilters && (
          <button type="button" onClick={onClear} className="flex items-center gap-1 text-sm font-medium text-forest hover:underline">
            <X size={14} aria-hidden="true" /> Clear
          </button>
        )}
      </div>

      <div>
        <label htmlFor="f-category" className="label">Category</label>
        <select id="f-category" className="input" value={filters.category || ''} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div>
        <label htmlFor="f-condition" className="label">Condition</label>
        <select id="f-condition" className="input" value={filters.condition || ''} onChange={set('condition')}>
          <option value="">Any condition</option>
          {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div>
        <label htmlFor="f-availability" className="label">Availability</label>
        <select id="f-availability" className="input" value={filters.availability || ''} onChange={set('availability')}>
          <option value="">Any status</option>
          {AVAILABILITY.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      <div>
        <label htmlFor="f-city" className="label">City</label>
        <input id="f-city" className="input" placeholder="e.g. Coimbatore" maxLength={100} value={filters.city || ''} onChange={set('city')} />
      </div>
    </aside>
  );
}
