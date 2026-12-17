import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { borrowApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import RequestCard from '../components/RequestCard.jsx';
import Tabs from '../components/Tabs.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { useRequestActions } from '../hooks/useRequestActions.jsx';

const TABS = [
  { key: 'Open', label: 'Open', match: ['Pending', 'Approved'] },
  { key: 'Active', label: 'Borrowing now', match: ['Active', 'Overdue'] },
  { key: 'History', label: 'History', match: ['Returned', 'Rejected', 'Cancelled'] },
];

export default function MyBorrowing() {
  const [requests, setRequests] = useState(null);
  const [tab, setTab] = useState('Open');

  const load = useCallback(() => {
    borrowApi
      .sent()
      .then((data) => setRequests(data.requests))
      .catch((error) => toast.error(getErrorMessage(error)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { run, busy, modal } = useRequestActions(load);

  const counts = useMemo(() => {
    const list = requests || [];
    return Object.fromEntries(TABS.map((t) => [t.key, list.filter((r) => t.match.includes(r.status)).length]));
  }, [requests]);

  if (!requests) return <LoadingSpinner label="Loading your borrowing activity…" />;

  const visible = requests.filter((r) => TABS.find((t) => t.key === tab).match.includes(r.status));

  return (
    <section className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">My borrowing activity</h1>
          <p className="mt-2 text-slate-600">Track the requests you have sent and the items you are borrowing.</p>
        </div>
        <Link to="/explore" className="btn-secondary"><Search size={16} aria-hidden="true" /> Find something to borrow</Link>
      </header>

      <Tabs
        label="Borrowing status"
        active={tab}
        onChange={setTab}
        tabs={TABS.map((t) => ({ key: t.key, label: t.label, count: counts[t.key] }))}
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={Send}
          title={tab === 'Open' ? 'No open requests' : 'Nothing in this list yet'}
          message={tab === 'Open' ? 'Requests you send to other members will appear here.' : undefined}
          actionLabel={tab === 'Open' ? 'Browse resources' : undefined}
          actionTo={tab === 'Open' ? '/explore' : undefined}
        />
      ) : (
        <div className="space-y-4">
          {visible.map((r) => (
            <RequestCard key={r._id} request={r} role="outgoing" busy={busy} onAction={run} />
          ))}
        </div>
      )}

      {modal}
    </section>
  );
}
