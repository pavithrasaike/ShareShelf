import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, CalendarDays, Clock, ImageOff, MapPin, Pencil, Trash2, UserRound, ScrollText } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { itemApi, borrowApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { dateInputToIso, daysBetween, formatDate, todayInputValue } from '../utils/format.js';

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [item, setItem] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [form, setForm] = useState({ startDate: '', returnDate: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const today = todayInputValue();
  const isOwner = user && item && item.owner?._id === user._id;

  useEffect(() => {
    setItem(null);
    setNotFound(false);
    itemApi
      .get(id)
      .then(setItem)
      .catch((error) => (error.response?.status === 404 ? setNotFound(true) : toast.error(getErrorMessage(error))));
  }, [id]);

  const duration = useMemo(() => {
    if (!form.startDate || !form.returnDate) return null;
    return daysBetween(form.startDate, form.returnDate);
  }, [form.startDate, form.returnDate]);

  const dateProblem = useMemo(() => {
    if (!form.startDate || !form.returnDate) return null;
    if (form.returnDate <= form.startDate) return 'Return date must be after the start date.';
    if (item && duration > item.maxBorrowDays) return `The owner allows up to ${item.maxBorrowDays} days for this item.`;
    return null;
  }, [form.startDate, form.returnDate, duration, item]);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleBorrow = async (e) => {
    e.preventDefault();
    if (!form.startDate || !form.returnDate) return toast.error('Please choose both dates');
    if (dateProblem) return toast.error(dateProblem);
    setSubmitting(true);
    try {
      await borrowApi.create({
        itemId: item._id,
        startDate: dateInputToIso(form.startDate),
        returnDate: dateInputToIso(form.returnDate),
        message: form.message.trim(),
      });
      toast.success('Request sent! The owner will get back to you.');
      navigate('/borrowing');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await itemApi.remove(item._id);
      toast.success('Listing deleted');
      navigate('/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error));
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  if (notFound) {
    return (
      <EmptyState
        icon={ImageOff}
        title="This listing could not be found"
        message="It may have been removed or the link is incorrect."
        actionLabel="Back to explore"
        actionTo="/explore"
      />
    );
  }
  if (!item) return <LoadingSpinner label="Loading listing…" />;

  const images = item.images || [];
  const isUnavailable = item.availability === 'Unavailable';
  const ownerName = item.owner?.name || 'Community member';

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to={location.state?.from || '/explore'} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-forest hover:underline">
        <ArrowLeft size={16} aria-hidden="true" /> Back to resources
      </Link>

      <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        {/* Gallery */}
        <div>
          <div className="aspect-[4/3] overflow-hidden rounded-3xl bg-mint/60 shadow-sm">
            {images[activeImage] ? (
              <img src={images[activeImage].url} alt={`${item.title} – photo ${activeImage + 1}`} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-forest/60">
                <ImageOff size={40} aria-hidden="true" />
                <span className="text-sm font-medium">No photo provided</span>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1" role="group" aria-label="Photos">
              {images.map((img, i) => (
                <button key={img.publicId || i} type="button" onClick={() => setActiveImage(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === activeImage}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl ring-2 transition ${i === activeImage ? 'ring-forest' : 'ring-transparent hover:ring-mint'}`}>
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-forest">{item.category}</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">{item.title}</h1>
            <div className="mt-4 flex flex-wrap gap-2">
              <StatusBadge status={item.condition} />
              <StatusBadge status={item.availability} />
            </div>
          </div>

          <div className="grid gap-3 rounded-2xl bg-white p-5 text-sm text-slate-700 ring-1 ring-slate-200/70 sm:grid-cols-2">
            <p className="flex items-center gap-2"><MapPin size={16} className="text-forest" aria-hidden="true" />{[item.area, item.city].filter(Boolean).join(', ')}</p>
            <p className="flex items-center gap-2"><UserRound size={16} className="text-forest" aria-hidden="true" />Listed by {ownerName}</p>
            <p className="flex items-center gap-2"><Clock size={16} className="text-forest" aria-hidden="true" />Lend up to {item.maxBorrowDays} days</p>
            <p className="flex items-center gap-2"><CalendarDays size={16} className="text-forest" aria-hidden="true" />Listed {formatDate(item.createdAt)}</p>
          </div>

          <div>
            <h2 className="section-title !text-lg">About this item</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-700">{item.description}</p>
          </div>

          {item.lendingInstructions && (
            <div className="rounded-2xl bg-accent/15 p-5">
              <h2 className="flex items-center gap-2 font-semibold text-ink"><ScrollText size={18} aria-hidden="true" />Lending instructions</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{item.lendingInstructions}</p>
            </div>
          )}

          {/* Action panel */}
          {isOwner ? (
            <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
              <div>
                <p className="font-semibold text-ink">This is your listing</p>
                <p className="text-sm text-slate-600">Edit the details or manage requests from your dashboard.</p>
              </div>
              <div className="flex gap-3">
                <Link to={`/listings/${item._id}/edit`} className="btn-secondary"><Pencil size={16} aria-hidden="true" /> Edit</Link>
                <button type="button" className="btn-danger" onClick={() => setConfirmDelete(true)}><Trash2 size={16} aria-hidden="true" /> Delete</button>
              </div>
            </div>
          ) : user ? (
            <form onSubmit={handleBorrow} noValidate className="card space-y-5 p-6">
              <div>
                <h2 className="text-lg font-semibold text-ink">Request to borrow</h2>
                <p className="text-sm text-slate-600">Choose your dates. The owner will approve or decline your request.</p>
              </div>

              {isUnavailable ? (
                <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">The owner has marked this item as unavailable right now.</p>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="startDate" className="label">Start date</label>
                      <input id="startDate" type="date" min={today} className="input" value={form.startDate} onChange={update('startDate')} required />
                    </div>
                    <div>
                      <label htmlFor="returnDate" className="label">Expected return</label>
                      <input id="returnDate" type="date" min={form.startDate || today} className="input" value={form.returnDate} onChange={update('returnDate')} required />
                    </div>
                  </div>
                  {duration > 0 && !dateProblem && (
                    <p className="text-sm text-forest">That’s {duration} day{duration === 1 ? '' : 's'}.</p>
                  )}
                  {dateProblem && <p role="alert" className="text-sm text-red-600">{dateProblem}</p>}

                  <div>
                    <label htmlFor="message" className="label">Message to owner <span className="font-normal text-slate-500">(optional)</span></label>
                    <textarea id="message" rows={3} maxLength={500} className="input" placeholder="Introduce yourself and what you need it for." value={form.message} onChange={update('message')} />
                  </div>

                  <button type="submit" className="btn-primary w-full" disabled={submitting || !!dateProblem}>
                    {submitting ? 'Sending request…' : 'Send borrow request'}
                  </button>
                </>
              )}
            </form>
          ) : (
            <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
              <div>
                <p className="font-semibold text-ink">Want to borrow this?</p>
                <p className="text-sm text-slate-600">Log in to send a request to the owner.</p>
              </div>
              <Link to="/login" state={{ from: location.pathname }} className="btn-primary">Log in to request</Link>
            </div>
          )}
        </div>
      </div>

      <ConfirmationModal
        open={confirmDelete}
        title="Delete this listing?"
        message="This removes the listing and its photos. Pending requests will be cancelled. This can’t be undone."
        confirmLabel="Delete listing"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </section>
  );
}
