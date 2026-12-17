import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationApi } from '../api/services.js';

const POLL_MS = 60000;

/** Shows the unread count and refreshes it periodically and on route changes. */
export default function NotificationBell() {
  const [unread, setUnread] = useState(0);
  const location = useLocation();

  useEffect(() => {
    let active = true;
    const refresh = () =>
      notificationApi
        .list()
        .then((data) => active && setUnread(data.unreadCount))
        .catch(() => {});

    refresh();
    const timer = setInterval(refresh, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [location.pathname]);

  return (
    <Link
      to="/notifications"
      className="relative rounded-xl p-2 text-ink transition hover:bg-mint"
      aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
    >
      <Bell size={20} aria-hidden="true" />
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-ink">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  );
}
