import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, HandHeart, Inbox, Send, Plus, Pencil, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { borrowApi, itemApi, userApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import RequestCard from '../components/RequestCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { useRequestActions } from '../hooks/useRequestActions.jsx';
import { formatDate } from '../utils/format.js';

const HISTORY = ['Returned', 'Rejected', 'Cancelled'];
const IN_PROGRESS = ['Approved', 'Active', 'Overdue'];

function StatCard({ icon: Icon, label, value, to }) {
  return (
    <Link to={to} className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-mint text-forest transition group-hover:bg-forest group-hover:text-white">
        <Icon size={22} aria-hidden="true" />
      </span>
      <div>
        <p className="text-2xl font-bold text-ink">{value}</p>
        <p className="text-sm text-slate-600">{label}</p>
      </div>
    </Link>
  );
}

function Section({ title, subtitle, action, children }) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="section-title">{title}</h2>
          {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    return Promise.all([userApi.dashboard(), itemApi.mine(), borrowApi.received(), borrowApi.sent()])
      .then(([stats, mine, received, sent]) => setData({ stats: stats.stats, mine: mine.items, received: received.requests, sent: sent.requests }))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { run, modal } = useRequestActions(load);

  if (loading || !data) return <LoadingSpinner label="Loading your dashboard…" />;

  const { stats, mine, received, sent } = data;
  const incomingPending = received.filter((r) => r.status === 'Pending');
  const approved = sent.filter((r) => IN_PROGRESS.includes(r.status));
  const history = sent.filter((r) => HISTORY.includes(r.status));

  return (
    <section className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-forest">Hello, {user.name.split(' ')[0]} 👋</p>
          <h1 className="text-3xl font-bold tracking-tight text-ink">Your dashboard</h1>
        </div>
        <Link to="/listings/new" className="btn-primary"><Plus size={18} aria-hidden="true" /> List an item</Link>
      </header>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Boxes} label="My listed items" value={stats.myListedItems} to="#my-listings" />
        <StatCard icon={HandHeart} label="Items currently borrowed" value={stats.currentlyBorrowed} to="#my-listings" />
        <StatCard icon={Inbox} label="Incoming requests" value={stats.incomingRequests} to="/requests/incoming" />
        <StatCard icon={Send} label="Outgoing requests" value={stats.outgoingRequests} to="/borrowing" />
      </div>

      <Section id="my-listings" title="My listings" subtitle="Items you are sharing with the community."
        action={<Link to="/profile" className="text-sm font-semibold text-forest hover:underline">View profile</Link>}>
        {mine.length === 0 ? (
          <EmptyState icon={Boxes} title="You have not listed anything yet" message="Share something you own and it will appear here." actionLabel="List your first item" actionTo="/listings/new" />
        ) : (
          <div className="card divide-y divide-slate-100 overflow-hidden">
            {mine.slice(0, 6).map((item) => (
              <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-mint/60">
                    {item.images?.[0] && <img src={item.images[0].url} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0">
                    <Link to={`/items/${item._id}`} className="block truncate font-semibold text-ink hover:text-forest">{item.title}</Link>
                    <p className="text-xs text-slate-500">{item.category} · listed {formatDate(item.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={item.availability} />
                  <Link to={`/listings/${item._id}/edit`} className="btn-ghost !px-3 !py-2" aria-label={`Edit ${item.title}`}>
                    <Pencil size={16} aria-hidden="true" /> Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Incoming borrow requests" subtitle="Requests waiting for your decision."
        action={<Link to="/requests/incoming" className="flex items-center gap-1 text-sm font-semibold text-forest hover:underline">All requests <ArrowRight size={14} /></Link>}>
        {incomingPending.length === 0 ? (
          <p className="card p-6 text-center text-sm text-slate-600">No pending requests right now.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {incomingPending.slice(0, 4).map((r) => (
              <RequestCard key={r._id} request={r} role="incoming" busy={false} onAction={run} />
            ))}
          </div>
        )}
      </Section>

      <Section title="Approved requests" subtitle="Loans you are borrowing or lending right now."
        action={<Link to="/borrowing" className="flex items-center gap-1 text-sm font-semibold text-forest hover:underline">My borrowing <ArrowRight size={14} /></Link>}>
        {approved.length === 0 ? (
          <p className="card p-6 text-center text-sm text-slate-600">No approved loans at the moment.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {approved.map((r) => <RequestCard key={r._id} request={r} role="outgoing" busy={false} onAction={run} />)}
          </div>
        )}
      </Section>

      <Section title="Borrowing history" subtitle="Past requests you have made.">
        {history.length === 0 ? (
          <p className="card p-6 text-center text-sm text-slate-600">Your completed borrowing history will appear here.</p>
        ) : (
          <ul className="card divide-y divide-slate-100">
            {history.slice(0, 8).map((r) => (
              <li key={r._id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <span className="font-medium text-ink">{r.item?.title || 'A removed listing'}</span>
                <span className="text-slate-500">{formatDate(r.startDate)} – {formatDate(r.returnDate)}</span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      {modal}
    </section>
  );
}
