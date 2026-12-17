import { useCallback, useEffect, useMemo, useState } from 'react';
import { Inbox } from 'lucide-react';
import toast from 'react-hot-toast';
import { borrowApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import RequestCard from '../components/RequestCard.jsx';
import Tabs from '../components/Tabs.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { useRequestActions } from '../hooks/useRequestActions.jsx';

const TABS = [
  { key: 'Pending', label: 'Awaiting decision', match: ['Pending'] },
  { key: 'Active', label: 'On loan', match: ['Approved', 'Active', 'Overdue'] },
  { key: 'Done', label: 'Past', match: ['Returned', 'Rejected', 'Cancelled'] },
];

export default function IncomingRequests() {
  const [requests, setRequests] = useState(null);
  const [tab, setTab] = useState('Pending');

  const load = useCallback(() => {
    borrowApi
      .received()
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

  if (!requests) return <LoadingSpinner label="Loading requests…" />;

  const visible = requests.filter((r) => TABS.find((t) => t.key === tab).match.includes(r.status));

  return (
    <section className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-ink">Incoming requests</h1>
        <p className="mt-2 text-slate-600">Approve requests for your items, and mark them returned when they come back.</p>
      </header>

      <Tabs
        label="Request status"
        active={tab}
        onChange={setTab}
        tabs={TABS.map((t) => ({ key: t.key, label: t.label, count: counts[t.key] }))}
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={tab === 'Pending' ? 'No requests waiting for you' : 'Nothing here yet'}
          message={tab === 'Pending' ? 'When someone asks to borrow your item, it will show up here.' : undefined}
        />
      ) : (
        <div className="space-y-4">
          {visible.map((r) => (
            <RequestCard key={r._id} request={r} role="incoming" busy={busy} onAction={run} />
          ))}
        </div>
      )}

      {modal}
    </section>
  );
}
