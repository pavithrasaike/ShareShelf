import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, SlidersHorizontal } from 'lucide-react';
import ItemCard from '../components/ItemCard.jsx';
import ItemCardSkeleton from '../components/ItemCardSkeleton.jsx';
import FilterSidebar from '../components/FilterSidebar.jsx';
import SearchBar from '../components/SearchBar.jsx';
import Pagination from '../components/Pagination.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { itemApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import toast from 'react-hot-toast';

const FILTER_KEYS = ['q', 'category', 'condition', 'availability', 'city'];
const PAGE_SIZE = 12;

/**
 * Filters live in the URL, so a search or filtered view can be shared or bookmarked.
 * The server does all filtering, sorting and pagination.
 */
export default function Explore() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ items: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) || '']));
  const page = Math.max(parseInt(params.get('page'), 10) || 1, 1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const query = { ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), page, limit: PAGE_SIZE };
    itemApi
      .list(query)
      .then((result) => !cancelled && setData(result))
      .catch((error) => !cancelled && toast.error(getErrorMessage(error)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString()]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    next.delete('page'); // any filter change starts again from page one
    setParams(next);
  };

  const goToPage = (n) => {
    const next = new URLSearchParams(params);
    next.set('page', String(n));
    setParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearAll = () => setParams(new URLSearchParams());
  const { items, pagination } = data;
  const hasAnyFilter = Object.values(filters).some(Boolean);

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink">Explore resources</h1>
        <p className="mt-2 text-slate-600">Find something to borrow from people near you.</p>
        <div className="mt-6 max-w-2xl">
          <SearchBar value={filters.q} onSubmit={(q) => update({ q })} />
        </div>
      </header>

      <div className="mb-6 flex items-center justify-between gap-4 lg:hidden">
        <button type="button" className="btn-secondary" onClick={() => setMobileFiltersOpen((v) => !v)} aria-expanded={mobileFiltersOpen}>
          <SlidersHorizontal size={16} aria-hidden="true" /> Filters
        </button>
        {pagination && <p className="text-sm text-slate-500">{pagination.total} results</p>}
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <div className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block lg:sticky lg:top-24 lg:self-start`}>
          <FilterSidebar filters={filters} onChange={update} onClear={clearAll} />
        </div>

        <div>
          {pagination && !loading && (
            <p className="mb-5 hidden text-sm text-slate-500 lg:block">
              Showing <span className="font-semibold text-ink">{items.length}</span> of {pagination.total} listings
              {filters.q && <> for “{filters.q}”</>}
            </p>
          )}

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <ItemCardSkeleton key={i} />)}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No resources match your search"
              message={hasAnyFilter ? 'Try a different keyword or remove a filter.' : 'Nothing has been listed yet. Be the first to share!'}
              actionLabel={hasAnyFilter ? 'Clear filters' : undefined}
              onAction={hasAnyFilter ? clearAll : undefined}
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => <ItemCard key={item._id} item={item} />)}
              </div>
              <Pagination page={page} pages={pagination?.pages} onPageChange={goToPage} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
