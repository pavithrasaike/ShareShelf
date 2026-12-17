import { Link } from 'react-router-dom';
import { MapPin, ImageOff, UserRound } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';

export default function ItemCard({ item }) {
  const cover = item.images?.[0]?.url;
  const ownerName = item.owner?.name || 'Community member';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link to={`/items/${item._id}`} className="relative block aspect-[4/3] overflow-hidden bg-mint/60">
        {cover ? (
          <img src={cover} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-forest/60">
            <ImageOff size={28} aria-hidden="true" />
            <span className="text-xs font-medium">No photo yet</span>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-forest shadow-sm">
          {item.category}
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-ink">
            <Link to={`/items/${item._id}`} className="hover:text-forest">{item.title}</Link>
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          <StatusBadge status={item.condition} />
          <StatusBadge status={item.availability} />
        </div>

        <div className="mt-auto space-y-1.5 text-sm text-slate-600">
          <p className="flex items-center gap-1.5">
            <MapPin size={15} className="shrink-0 text-forest" aria-hidden="true" />
            <span className="truncate">{[item.area, item.city].filter(Boolean).join(', ')}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <UserRound size={15} className="shrink-0 text-forest" aria-hidden="true" />
            <span className="truncate">{ownerName}</span>
          </p>
        </div>

        <Link to={`/items/${item._id}`} className="btn-secondary mt-1 w-full">
          View details
        </Link>
      </div>
    </article>
  );
}
