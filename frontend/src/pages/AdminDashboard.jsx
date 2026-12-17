import { useCallback, useEffect, useState } from 'react';
import { Users, Boxes, Handshake, Activity, AlertTriangle, Clock, Ban, RotateCcw, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import Tabs from '../components/Tabs.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatDate, timeAgo } from '../utils/format.js';
import { REQUEST_STATUSES } from '../utils/constants.js';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'users', label: 'Users' },
  { key: 'listings', label: 'Listings' },
  { key: 'requests', label: 'Borrow requests' },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');

  return (
    <section className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-forest">Administration</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">Admin dashboard</h1>
        <p className="mt-2 text-slate-600">Keep ShareShelf safe, fair and welcoming for everyone.</p>
      </header>

      <Tabs label="Admin sections" active={tab} onChange={setTab} tabs={TABS} />

      {tab === 'overview' && <Overview />}
      {tab === 'users' && <UsersPanel />}
      {tab === 'listings' && <ListingsPanel />}
      {tab === 'requests' && <RequestsPanel />}
    </section>
  );
}

/* ---------- Shared helpers ---------- */

function StatTile({ icon: Icon, label, value, tone = 'default' }) {
  const tones = {
    default: 'bg-mint text-forest',
    warn: 'bg-accent/30 text-amber-900',
    danger: 'bg-red-100 text-red-700',
  };
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={22} aria-hidden="true" />
      </span>
      <div>
        <p className="text-2xl font-bold text-ink">{value}</p>
        <p className="text-sm text-slate-600">{label}</p>
      </div>
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative max-w-sm flex-1">
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input type="search" className="input pl-10" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-label={placeholder} />
    </div>
  );
}

/* ---------- Overview ---------- */

function Overview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .stats()
      .then(setStats)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <EmptyState icon={AlertTriangle} title="Could not load statistics" message={error} />;
  if (!stats) return <LoadingSpinner label="Loading platform statistics…" />;

  return (
    <div className="space-y-8">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile icon={Users} label="Total members" value={stats.totals.users} />
        <StatTile icon={Boxes} label="Total listings" value={stats.totals.listings} />
        <StatTile icon={Handshake} label="Borrow requests" value={stats.totals.borrowRequests} />
        <StatTile icon={Clock} label="Active loans" value={stats.active} />
        <StatTile icon={AlertTriangle} label="Overdue returns" value={stats.overdue} tone={stats.overdue > 0 ? 'danger' : 'default'} />
      </div>

      <section className="card p-6">
        <h2 className="flex items-center gap-2 section-title !text-lg"><Activity size={18} className="text-forest" aria-hidden="true" />Recent platform activity</h2>
        {stats.recentActivity.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">No activity yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {stats.recentActivity.map((a, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span className="text-ink">{a.text}</span>
                <span className="flex items-center gap-3">
                  {a.status && <StatusBadge status={a.status} />}
                  <span className="text-xs text-slate-500">{timeAgo(a.at)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ---------- Users ---------- */

function UsersPanel() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    adminApi
      .users({ q: q.trim(), page, limit: 15 })
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [q, page]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const confirm = async () => {
    setBusy(true);
    try {
      await adminApi.setUserStatus(target.user._id, target.nextActive);
      toast.success(target.nextActive ? 'Member reactivated' : 'Member suspended');
      setTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by name or email" />
      {!data ? (
        <LoadingSpinner />
      ) : data.users.length === 0 ? (
        <EmptyState icon={Users} title="No members found" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-canvas text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.users.map((u) => (
                <tr key={u._id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3"><p className="font-medium text-ink">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></td>
                  <td className="px-4 py-3 text-slate-700">{u.city}</td>
                  <td className="px-4 py-3 capitalize text-slate-700">{u.role}</td>
                  <td className="px-4 py-3 text-slate-700">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.isActive ? 'Available' : 'Rejected'} className={u.isActive ? '' : '!bg-red-100 !text-red-700'} />
                    <span className="ml-2 text-xs text-slate-500">{u.isActive ? 'Active' : 'Suspended'}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role === 'admin' ? (
                      <span className="text-xs text-slate-400">Protected</span>
                    ) : u.isActive ? (
                      <button type="button" className="btn-danger !px-3 !py-1.5 text-xs" onClick={() => setTarget({ user: u, nextActive: false })}>
                        <Ban size={14} aria-hidden="true" /> Suspend
                      </button>
                    ) : (
                      <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => setTarget({ user: u, nextActive: true })}>
                        <RotateCcw size={14} aria-hidden="true" /> Reactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={data.pagination.page} pages={data.pagination.pages} onPageChange={setPage} />}

      <ConfirmationModal
        open={!!target}
        title={target?.nextActive ? `Reactivate ${target?.user.name}?` : `Suspend ${target?.user.name}?`}
        message={target?.nextActive
          ? 'They will be able to log in and use ShareShelf again.'
          : 'They will be signed out and cannot log in or use ShareShelf until reactivated. Their listings stay visible.'}
        confirmLabel={target?.nextActive ? 'Reactivate' : 'Suspend member'}
        tone={target?.nextActive ? 'primary' : 'danger'}
        loading={busy}
        onConfirm={confirm}
        onCancel={() => !busy && setTarget(null)}
      />
    </div>
  );
}

/* ---------- Listings ---------- */

function ListingsPanel() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [target, setTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    adminApi
      .items({ q: q.trim(), page, limit: 15 })
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [q, page]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const remove = async () => {
    setBusy(true);
    try {
      await adminApi.removeItem(target._id, reason.trim());
      toast.success('Listing removed and the owner notified');
      setTarget(null);
      setReason('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by title or city" />
      {!data ? (
        <LoadingSpinner />
      ) : data.items.length === 0 ? (
        <EmptyState icon={Boxes} title="No listings found" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-canvas text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((it) => (
                <tr key={it._id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3"><p className="font-medium text-ink">{it.title}</p><p className="text-xs text-slate-500">{it.category}</p></td>
                  <td className="px-4 py-3 text-slate-700">{it.owner?.name || '—'}</td>
                  <td className="px-4 py-3 text-slate-700">{it.city}</td>
                  <td className="px-4 py-3"><StatusBadge status={it.availability} /></td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" className="btn-danger !px-3 !py-1.5 text-xs" onClick={() => setTarget(it)}>
                      <Trash2 size={14} aria-hidden="true" /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={data.pagination.page} pages={data.pagination.pages} onPageChange={setPage} />}

      <ConfirmationModal
        open={!!target}
        title="Remove this listing?"
        message="The listing and its photos will be deleted and the owner will be notified. Pending requests are cancelled. Listings with approved or active loans cannot be removed."
        confirmLabel="Remove listing"
        loading={busy}
        onConfirm={remove}
        onCancel={() => !busy && setTarget(null)}
      >
        <label htmlFor="mod-reason" className="label">Reason for the owner (optional)</label>
        <input id="mod-reason" className="input" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Listing contained inappropriate content" />
      </ConfirmationModal>
    </div>
  );
}

/* ---------- Requests ---------- */

function RequestsPanel() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  useEffect(() => {
    adminApi
      .requests({ status: status || undefined, page, limit: 15 })
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [status, page]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="status-filter" className="text-sm font-medium text-ink">Status</label>
        <select id="status-filter" className="input max-w-[200px]" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {!data ? (
        <LoadingSpinner />
      ) : data.requests.length === 0 ? (
        <EmptyState icon={Handshake} title="No borrow requests match this filter" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-canvas text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Borrower</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.requests.map((r) => (
                <tr key={r._id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3 font-medium text-ink">{r.item?.title || 'Removed listing'}</td>
                  <td className="px-4 py-3 text-slate-700">{r.borrower?.name || '—'}</td>
                  <td className="px-4 py-3 text-slate-700">{r.owner?.name || '—'}</td>
                  <td className="px-4 py-3 text-slate-700">{formatDate(r.startDate)} – {formatDate(r.returnDate)}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={data.pagination.page} pages={data.pagination.pages} onPageChange={setPage} />}
    </div>
  );
}
