import { Link } from 'react-router-dom';
import { CalendarRange, MessageSquareText } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { daysBetween, formatDate, timeAgo } from '../utils/format.js';

/**
 * One borrow request. `role` decides the perspective: incoming shows the borrower,
 * outgoing shows the owner. Action buttons are shown only when the status allows them.
 */
export default function RequestCard({ request, role, busy, onAction }) {
  const other = role === 'incoming' ? request.borrower : request.owner;
  const itemTitle = request.item?.title || 'A removed listing';
  const days = daysBetween(request.startDate, request.returnDate);
  const status = request.status;

  const actions = [];
  if (role === 'incoming') {
    if (status === 'Pending') {
      actions.push({ key: 'approve', label: 'Approve', cls: 'btn-primary' }, { key: 'reject', label: 'Reject', cls: 'btn-secondary' });
    }
    if (status === 'Active' || status === 'Overdue') {
      actions.push({ key: 'return', label: 'Mark as returned', cls: 'btn-accent' });
    }
  } else if (status === 'Pending' || status === 'Approved') {
    actions.push({ key: 'cancel', label: 'Cancel request', cls: 'btn-secondary' });
  }

  return (
    <article className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={status} />
          <span className="text-xs text-slate-500">{timeAgo(request.createdAt)}</span>
        </div>

        <h3 className="truncate text-base font-semibold text-ink">
          {request.item ? <Link to={`/items/${request.item._id}`} className="hover:text-forest">{itemTitle}</Link> : itemTitle}
        </h3>

        <p className="text-sm text-slate-600">
          {role === 'incoming' ? 'Requested by' : 'Owner'}{' '}
          <span className="font-medium text-ink">{other?.name || 'a member'}</span>
          {other?.city && <span className="text-slate-500"> · {other.city}</span>}
        </p>

        <p className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
          <CalendarRange size={16} className="text-forest" aria-hidden="true" />
          {formatDate(request.startDate)} → {formatDate(request.returnDate)}
          <span className="text-slate-500">({days} day{days === 1 ? '' : 's'})</span>
        </p>

        {request.message && (
          <p className="flex items-start gap-2 rounded-xl bg-canvas p-3 text-sm text-slate-700">
            <MessageSquareText size={16} className="mt-0.5 shrink-0 text-forest" aria-hidden="true" />
            <span className="whitespace-pre-line">{request.message}</span>
          </p>
        )}
      </div>

      {actions.length > 0 && (
        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
          {actions.map((a) => (
            <button key={a.key} type="button" className={`${a.cls} !py-2`} disabled={busy} onClick={() => onAction(a.key, request)}>
              {a.label}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
