import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function CategoryCard({ name, icon: Icon, count }) {
  return (
    <Link
      to={`/explore?category=${encodeURIComponent(name)}`}
      className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-lift"
    >
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-mint text-forest transition group-hover:bg-forest group-hover:text-white">
          <Icon size={22} aria-hidden="true" />
        </span>
        <div>
          <p className="font-semibold text-ink">{name}</p>
          {typeof count === 'number' && <p className="text-xs text-slate-500">{count} listed</p>}
        </div>
      </div>
      <ArrowUpRight size={18} className="text-slate-400 transition group-hover:text-forest" aria-hidden="true" />
    </Link>
  );
}
