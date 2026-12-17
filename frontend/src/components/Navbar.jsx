import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, Library } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationBell from './NotificationBell.jsx';
import { getErrorMessage } from '../api/client.js';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-mint text-forest' : 'text-ink/80 hover:bg-mint/60 hover:text-forest'}`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const links = user
    ? [
        { to: '/explore', label: 'Explore' },
        { to: '/listings/new', label: 'List an item' },
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/requests/incoming', label: 'Requests' },
        { to: '/borrowing', label: 'Borrowing' },
        ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
      ]
    : [{ to: '/explore', label: 'Explore' }];

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('You have been logged out');
      setOpen(false);
      navigate('/');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8" aria-label="Main">
        <Link to="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-white">
            <Library size={20} aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold text-forest">ShareShelf</span>
            <span className="hidden text-[11px] text-slate-500 sm:block">Share more. Own less.</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>{l.label}</NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <NotificationBell />
              <Link to="/profile" className="hidden items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-mint/60 md:flex">
                {user.profileImage?.url ? (
                  <img src={user.profileImage.url} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-ink">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[120px] truncate text-sm font-medium">{user.name}</span>
              </Link>
              <button type="button" onClick={handleLogout} className="btn-ghost hidden !px-3 lg:inline-flex">
                <LogOut size={16} aria-hidden="true" /> Logout
              </button>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-ghost">Log in</Link>
              <Link to="/register" className="btn-primary">Join free</Link>
            </div>
          )}

          <button
            type="button"
            className="rounded-xl p-2 text-ink hover:bg-mint lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-slate-200/70 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass} onClick={() => setOpen(false)}>{l.label}</NavLink>
            ))}
            {user ? (
              <>
                <NavLink to="/profile" className={linkClass} onClick={() => setOpen(false)}>My profile</NavLink>
                <button type="button" onClick={handleLogout} className="rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50">
                  Log out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-secondary" onClick={() => setOpen(false)}>Log in</Link>
                <Link to="/register" className="btn-primary" onClick={() => setOpen(false)}>Join free</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
