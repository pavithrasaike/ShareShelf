import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ListPlus, Handshake, RefreshCcw, Leaf, Wallet, Users, BookOpen, Laptop, Wrench, Dumbbell, CookingPot, Sprout, Music, Package } from 'lucide-react';
import SearchBar from '../components/SearchBar.jsx';
import CategoryCard from '../components/CategoryCard.jsx';
import ItemCard from '../components/ItemCard.jsx';
import ItemCardSkeleton from '../components/ItemCardSkeleton.jsx';
import { itemApi } from '../api/services.js';
import { useAuth } from '../context/AuthContext.jsx';

const CATEGORY_ICONS = [
  ['Books & Education', BookOpen],
  ['Electronics', Laptop],
  ['Tools & Equipment', Wrench],
  ['Sports & Fitness', Dumbbell],
  ['Home & Kitchen', CookingPot],
  ['Gardening', Sprout],
  ['Musical Instruments', Music],
  ['Other', Package],
];

const STEPS = [
  { icon: ListPlus, title: 'List what you own', text: 'Add a photo, the condition, and how long you are happy to lend it for.' },
  { icon: Search, title: 'Discover what you need', text: 'Search resources shared by neighbours close to you.' },
  { icon: Handshake, title: 'Request and collect', text: 'Pick dates, send a request, and arrange a handover once it is approved.' },
  { icon: RefreshCcw, title: 'Return and repeat', text: 'Mark it returned when it is back on the shelf. Everyone keeps sharing.' },
];

const BENEFITS = [
  { icon: Wallet, title: 'Save money', text: 'Borrow the once-a-year tool instead of buying it.' },
  { icon: Leaf, title: 'Reduce waste', text: 'Give idle items a second life and cut down on clutter.' },
  { icon: Users, title: 'Build trust', text: 'Get to know the people in your area through everyday sharing.' },
];

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [recent, setRecent] = useState(null);

  useEffect(() => {
    itemApi
      .list({ limit: 4 })
      .then((data) => setRecent(data.items))
      .catch(() => setRecent([]));
  }, []);

  const handleSearch = (term) => navigate(term ? `/explore?q=${encodeURIComponent(term)}` : '/explore');

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-forest via-forest to-[#0f3728] text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-mint/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div>
            <span className="inline-block rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-accent">Community resource sharing</span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Share more. <span className="text-accent">Own less.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/80">
              ShareShelf connects people in your neighbourhood so you can lend what sits idle and borrow what you only need for a while. Fewer purchases, less waste, stronger communities.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/explore" className="btn-accent !px-6 !py-3.5">Explore resources</Link>
              {user ? (
                <Link to="/listings/new" className="btn !border !border-white/30 !px-6 !py-3.5 text-white hover:bg-white/10">List an item</Link>
              ) : (
                <Link to="/register" className="btn !border !border-white/30 !px-6 !py-3.5 text-white hover:bg-white/10">Join ShareShelf</Link>
              )}
            </div>
          </div>

          <div className="rounded-3xl bg-white/5 p-6 ring-1 ring-white/10 backdrop-blur sm:p-8">
            <p className="mb-4 text-sm font-medium text-white/70">What are you looking for today?</p>
            <SearchBar onSubmit={handleSearch} size="lg" placeholder="A calculator, a ladder, a yoga mat…" />
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              {['Calculator', 'Ladder', 'Pressure cooker', 'Camera'].map((term) => (
                <button key={term} type="button" onClick={() => handleSearch(term)} className="rounded-full bg-white/10 px-3 py-1.5 text-white/90 transition hover:bg-white/20">
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8" aria-labelledby="how-heading">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="how-heading" className="text-3xl font-bold tracking-tight text-ink">How ShareShelf works</h2>
          <p className="mt-3 text-slate-600">Four simple steps from a forgotten item to a happy borrower.</p>
        </div>
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="card relative p-6 transition hover:-translate-y-1 hover:shadow-lift">
              <span className="absolute right-5 top-5 text-3xl font-black text-mint">{i + 1}</span>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-mint text-forest">
                <Icon size={22} aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-semibold text-ink">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Categories */}
      <section className="bg-mint/40 py-20" aria-labelledby="categories-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="categories-heading" className="text-3xl font-bold tracking-tight text-ink">Popular categories</h2>
              <p className="mt-2 text-slate-600">Jump straight to what you are after.</p>
            </div>
            <Link to="/explore" className="font-semibold text-forest hover:underline">See everything →</Link>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_ICONS.map(([name, icon]) => (
              <CategoryCard key={name} name={name} icon={icon} />
            ))}
          </div>
        </div>
      </section>

      {/* Recently added */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8" aria-labelledby="recent-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="recent-heading" className="text-3xl font-bold tracking-tight text-ink">Recently added</h2>
            <p className="mt-2 text-slate-600">Fresh listings from your community.</p>
          </div>
          <Link to="/explore" className="font-semibold text-forest hover:underline">Browse all →</Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {recent === null
            ? Array.from({ length: 4 }, (_, i) => <ItemCardSkeleton key={i} />)
            : recent.map((item) => <ItemCard key={item._id} item={item} />)}
        </div>
        {recent?.length === 0 && (
          <p className="mt-6 text-center text-slate-500">No listings yet. Be the first to share something!</p>
        )}
      </section>

      {/* Benefits */}
      <section className="bg-white py-20" aria-labelledby="benefits-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="benefits-heading" className="text-center text-3xl font-bold tracking-tight text-ink">Why communities love sharing</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl bg-canvas p-8 text-center ring-1 ring-slate-200/70">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/30 text-forest">
                  <Icon size={26} aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-forest px-8 py-16 text-center text-white sm:px-16">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(244,201,93,0.25),transparent_60%)]" aria-hidden="true" />
          <h2 className="relative text-3xl font-bold tracking-tight sm:text-4xl">Got something gathering dust?</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-white/80">
            List it in a few minutes and let a neighbour put it to good use.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link to={user ? '/listings/new' : '/register'} className="btn-accent !px-6 !py-3.5">
              {user ? 'List an item' : 'Create your free account'}
            </Link>
            <Link to="/explore" className="btn !border !border-white/30 !px-6 !py-3.5 text-white hover:bg-white/10">Browse first</Link>
          </div>
        </div>
      </section>
    </>
  );
}
