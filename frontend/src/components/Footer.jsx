import { Link } from 'react-router-dom';
import { Library } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-20 bg-forest text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <Library size={20} aria-hidden="true" />
            </span>
            <span className="text-lg font-bold">ShareShelf</span>
          </div>
          <p className="mt-4 max-w-xs text-sm text-white/75">
            A neighbourhood resource-sharing platform. Lend what sits idle, borrow what you need, and buy less.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-accent">Explore</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/80">
            <li><Link to="/explore" className="hover:text-white">Browse resources</Link></li>
            <li><Link to="/register" className="hover:text-white">Start lending</Link></li>
            <li><Link to="/login" className="hover:text-white">Log in</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-accent">Community</h3>
          <p className="mt-4 text-sm text-white/80">
            Be respectful, return items on time, and look after what you borrow.
          </p>
          <p className="mt-6 text-xs text-white/50">© {new Date().getFullYear()} ShareShelf. Built as a community project.</p>
        </div>
      </div>
    </footer>
  );
}
