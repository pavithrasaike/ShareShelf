import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Camera, MapPin, Phone, Save, Boxes } from 'lucide-react';
import { itemApi, userApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ItemCard from '../components/ItemCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [listings, setListings] = useState(null);

  useEffect(() => {
    if (user) {
      setForm({ name: user.name || '', phone: user.phone || '', city: user.city || '', area: user.area || '' });
    }
    itemApi.mine().then((d) => setListings(d.items)).catch(() => setListings([]));
  }, [user]);

  if (!user || !form) return <LoadingSpinner label="Loading your profile…" />;

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Full name must be at least 2 characters';
    if (!form.city.trim()) next.city = 'City is required';
    if (form.phone && !/^\+?[\d\s()-]{6,20}$/.test(form.phone.trim())) next.phone = 'Enter a valid phone number';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const data = await userApi.updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        area: form.area.trim(),
      });
      setUser(data.user);
      toast.success('Profile saved');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return toast.error('Only JPG, PNG or WEBP images are allowed');
    if (file.size > MAX_IMAGE_BYTES) return toast.error('Image must be 5MB or smaller');

    const body = new FormData();
    body.append('profileImage', file);
    setUploading(true);
    try {
      const data = await userApi.updateProfileImage(body);
      setUser(data.user);
      toast.success('Profile photo updated');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-ink">My profile</h1>
        <p className="mt-2 text-slate-600">Member since {formatDate(user.createdAt)}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
        {/* Identity card */}
        <aside className="card h-fit space-y-5 p-6 text-center">
          <div className="relative mx-auto h-28 w-28">
            {user.profileImage?.url ? (
              <img src={user.profileImage.url} alt="Your profile" className="h-full w-full rounded-full object-cover ring-4 ring-mint" />
            ) : (
              <span className="flex h-full w-full items-center justify-center rounded-full bg-accent text-4xl font-bold text-ink ring-4 ring-mint">
                {user.name.charAt(0).toUpperCase()}
              </span>
            )}
            <label htmlFor="avatar" className={`absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-forest text-white shadow-lg transition hover:bg-forest/90 ${uploading ? 'opacity-60' : ''}`} aria-label="Change profile photo">
              <Camera size={16} aria-hidden="true" />
            </label>
            <input id="avatar" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handlePhoto} disabled={uploading} />
          </div>
          <div>
            <p className="text-lg font-semibold text-ink">{user.name}</p>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
          <div className="space-y-2 text-left text-sm text-slate-700">
            <p className="flex items-center gap-2"><MapPin size={15} className="text-forest" aria-hidden="true" />{[user.area, user.city].filter(Boolean).join(', ') || 'Location not set'}</p>
            <p className="flex items-center gap-2"><Phone size={15} className="text-forest" aria-hidden="true" />{user.phone || 'No phone added'}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link to="/requests/incoming" className="btn-secondary !px-3 !py-2 text-xs">Incoming</Link>
            <Link to="/borrowing" className="btn-secondary !px-3 !py-2 text-xs">Borrowing</Link>
          </div>
        </aside>

        {/* Edit form */}
        <form onSubmit={handleSave} noValidate className="card space-y-6 p-6 sm:p-8">
          <div>
            <h2 className="section-title !text-lg">Edit details</h2>
            <p className="text-sm text-slate-600">Your city and area help neighbours find what you share.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="pname" className="label">Full name</label>
              <input id="pname" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={update('name')} maxLength={80} />
              {errors.name && <p className="mt-1.5 text-sm text-red-600">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="pphone" className="label">Phone number</label>
              <input id="pphone" type="tel" className={`input ${errors.phone ? 'input-error' : ''}`} value={form.phone} onChange={update('phone')} placeholder="+91 98765 43210" />
              {errors.phone && <p className="mt-1.5 text-sm text-red-600">{errors.phone}</p>}
            </div>
            <div>
              <label htmlFor="pcity" className="label">City</label>
              <input id="pcity" className={`input ${errors.city ? 'input-error' : ''}`} value={form.city} onChange={update('city')} maxLength={100} />
              {errors.city && <p className="mt-1.5 text-sm text-red-600">{errors.city}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="parea" className="label">Local area</label>
              <input id="parea" className="input" value={form.area} onChange={update('area')} maxLength={100} />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save size={16} aria-hidden="true" /> {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="section-title">My listed resources</h2>
            <p className="text-sm text-slate-600">Everything you are currently sharing.</p>
          </div>
          <Link to="/listings/new" className="btn-secondary">+ New listing</Link>
        </div>
        {listings === null ? (
          <LoadingSpinner label="Loading your listings…" />
        ) : listings.length === 0 ? (
          <EmptyState icon={Boxes} title="No listings yet" message="List something you own and it will appear on your profile." actionLabel="List an item" actionTo="/listings/new" />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {listings.map((item) => <ItemCard key={item._id} item={{ ...item, owner: user }} />)}
          </div>
        )}
      </section>
    </section>
  );
}
