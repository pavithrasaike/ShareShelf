import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { notificationApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import EmptyState from '../components/EmptyState.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { timeAgo } from '../utils/format.js';

export default function Notifications() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    notificationApi
      .list()
      .then(setData)
      .catch((error) => toast.error(getErrorMessage(error)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await notificationApi.markRead(id);
      setData((d) => ({
        ...d,
        unreadCount: Math.max(0, d.unreadCount - 1),
        notifications: d.notifications.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
      }));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const markAll = async () => {
    setBusy(true);
    try {
      await notificationApi.markAllRead();
      toast.success('All notifications marked as read');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <LoadingSpinner label="Loading notifications…" />;

  return (
    <section className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">Notifications</h1>
          <p className="mt-2 text-slate-600">
            {data.unreadCount > 0 ? `You have ${data.unreadCount} unread` : 'You are all caught up'}
          </p>
        </div>
        {data.unreadCount > 0 && (
          <button type="button" className="btn-secondary" onClick={markAll} disabled={busy}>
            <CheckCheck size={16} aria-hidden="true" /> Mark all as read
          </button>
        )}
      </header>

      {data.notifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet" message="Requests, approvals and returns will show up here." />
      ) : (
        <ul className="card divide-y divide-slate-100 overflow-hidden">
          {data.notifications.map((n) => (
            <li key={n._id} className={`flex gap-4 p-5 transition ${n.isRead ? 'bg-white' : 'bg-mint/40'}`}>
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-accent'}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`font-semibold ${n.isRead ? 'text-ink' : 'text-forest'}`}>{n.title}</p>
                  <span className="text-xs text-slate-500">{timeAgo(n.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{n.message}</p>
                {!n.isRead && (
                  <button type="button" onClick={() => markRead(n._id)} className="mt-2 text-sm font-semibold text-forest hover:underline">
                    Mark as read
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
