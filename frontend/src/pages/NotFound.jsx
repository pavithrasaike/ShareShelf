import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-mint text-forest">
        <Compass size={30} aria-hidden="true" />
      </span>
      <p className="mt-6 text-sm font-bold uppercase tracking-widest text-forest">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">We couldn’t find that page</h1>
      <p className="mt-3 text-slate-600">The link may be broken, or the page may have moved.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">Go to home</Link>
        <Link to="/explore" className="btn-secondary">Browse resources</Link>
      </div>
    </section>
  );
}
