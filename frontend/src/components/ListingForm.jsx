import { useEffect, useMemo, useState } from 'react';
import { ImagePlus, X, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { AVAILABILITY, ALLOWED_IMAGE_TYPES, CATEGORIES, CONDITIONS, MAX_IMAGE_BYTES, MAX_IMAGES } from '../utils/constants.js';

const DEFAULTS = {
  title: '',
  description: '',
  category: '',
  condition: '',
  city: '',
  area: '',
  maxBorrowDays: 14,
  lendingInstructions: '',
  availability: 'Available',
};

/**
 * Shared by Create and Edit. It builds the multipart body the API expects and
 * checks the common rules on the client. The server still validates everything.
 */
export default function ListingForm({ initial, isEdit = false, submitLabel, submitting, onSubmit, onCancel }) {
  const [form, setForm] = useState({ ...DEFAULTS, ...pick(initial) });
  const [newFiles, setNewFiles] = useState([]);
  const [removedIds, setRemovedIds] = useState([]);
  const [errors, setErrors] = useState({});

  const existing = useMemo(() => (initial?.images || []).filter((img) => !removedIds.includes(img.publicId)), [initial, removedIds]);
  const totalPhotos = existing.length + newFiles.length;

  const previews = useMemo(() => newFiles.map((file) => ({ file, url: URL.createObjectURL(file) })), [newFiles]);
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews]);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const addFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    const accepted = [];
    for (const file of picked) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG or WEBP images are allowed`);
      } else if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name}: must be 5MB or smaller`);
      } else {
        accepted.push(file);
      }
    }
    const room = MAX_IMAGES - totalPhotos;
    if (accepted.length > room) toast.error(`You can add ${Math.max(room, 0)} more photo${room === 1 ? '' : 's'} (max ${MAX_IMAGES})`);
    setNewFiles((current) => [...current, ...accepted.slice(0, Math.max(room, 0))]);
  };

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 3) next.title = 'Item name must be at least 3 characters';
    if (form.description.trim().length < 10) next.description = 'Description must be at least 10 characters';
    if (!form.category) next.category = 'Choose a category';
    if (!form.condition) next.condition = 'Choose a condition';
    if (!form.city.trim()) next.city = 'City is required';
    const days = Number(form.maxBorrowDays);
    if (!Number.isInteger(days) || days < 1 || days > 90) next.maxBorrowDays = 'Enter a whole number from 1 to 90';
    if (totalPhotos === 0) next.photos = 'Add at least one photo';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const body = new FormData();
    body.append('title', form.title.trim());
    body.append('description', form.description.trim());
    body.append('category', form.category);
    body.append('condition', form.condition);
    body.append('city', form.city.trim());
    body.append('area', form.area.trim());
    body.append('maxBorrowDays', String(Number(form.maxBorrowDays)));
    body.append('lendingInstructions', form.lendingInstructions.trim());
    if (isEdit) {
      // Only Available/Unavailable can be chosen; "Currently Borrowed" is set by the system.
      if (form.availability !== initial?.availability) body.append('availability', form.availability);
      body.append('removeImages', JSON.stringify(removedIds));
    }
    newFiles.forEach((file) => body.append('images', file));
    onSubmit(body);
  };

  const locked = isEdit && initial?.availability === 'Currently Borrowed';
  const field = (id, label, children, error, span = '') => (
    <div className={span}>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="card space-y-8 p-6 sm:p-8">
      {/* Photos */}
      <fieldset>
        <legend className="section-title !text-lg">Photos</legend>
        <p className="mt-1 text-sm text-slate-600">Up to {MAX_IMAGES} photos · JPG, PNG or WEBP · 5MB each. The first photo is the cover.</p>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {existing.map((img) => (
            <div key={img.publicId} className="group relative aspect-square overflow-hidden rounded-xl bg-mint/50">
              <img src={img.url} alt="Existing listing photo" className="h-full w-full object-cover" />
              <button type="button" onClick={() => setRemovedIds((r) => [...r, img.publicId])} className="absolute right-2 top-2 rounded-full bg-white/95 p-1.5 text-red-600 shadow hover:bg-red-50" aria-label="Remove photo">
                <X size={16} />
              </button>
            </div>
          ))}
          {previews.map(({ file, url }, i) => (
            <div key={`${file.name}-${i}`} className="group relative aspect-square overflow-hidden rounded-xl bg-mint/50 ring-2 ring-accent/60">
              <img src={url} alt={`New photo ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" onClick={() => setNewFiles((f) => f.filter((_, idx) => idx !== i))} className="absolute right-2 top-2 rounded-full bg-white/95 p-1.5 text-red-600 shadow hover:bg-red-50" aria-label="Remove new photo">
                <X size={16} />
              </button>
            </div>
          ))}
          {totalPhotos < MAX_IMAGES && (
            <label htmlFor="photos" className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-forest/30 bg-white text-forest transition hover:border-forest hover:bg-mint/40">
              <ImagePlus size={24} aria-hidden="true" />
              <span className="text-xs font-semibold">Add photos</span>
            </label>
          )}
        </div>
        <input id="photos" type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={addFiles} />
        {errors.photos && <p className="mt-2 text-sm text-red-600">{errors.photos}</p>}
        {removedIds.length > 0 && (
          <button type="button" className="btn-ghost mt-3 !px-2 !py-1 text-sm" onClick={() => setRemovedIds([])}>
            <RotateCcw size={14} aria-hidden="true" /> Undo photo removal
          </button>
        )}
      </fieldset>

      {/* Details */}
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="section-title !text-lg sm:col-span-2">Item details</legend>
        {field('title', 'Item name', <input id="title" className={`input ${errors.title ? 'input-error' : ''}`} maxLength={120} value={form.title} onChange={update('title')} placeholder="e.g. Cordless power drill" />, errors.title, 'sm:col-span-2')}
        {field('category', 'Category', <select id="category" className={`input ${errors.category ? 'input-error' : ''}`} value={form.category} onChange={update('category')}><option value="">Select a category</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>, errors.category)}
        {field('condition', 'Condition', <select id="condition" className={`input ${errors.condition ? 'input-error' : ''}`} value={form.condition} onChange={update('condition')}><option value="">Select condition</option>{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select>, errors.condition)}
        {field('description', 'Description', <textarea id="description" rows={4} maxLength={2000} className={`input ${errors.description ? 'input-error' : ''}`} value={form.description} onChange={update('description')} placeholder="Describe the item, what is included, and any wear." />, errors.description, 'sm:col-span-2')}
      </fieldset>

      {/* Location & lending */}
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="section-title !text-lg sm:col-span-2">Where and how to lend</legend>
        {field('city', 'City', <input id="city" className={`input ${errors.city ? 'input-error' : ''}`} maxLength={100} value={form.city} onChange={update('city')} placeholder="e.g. Coimbatore" />, errors.city)}
        {field('area', 'Local area', <input id="area" className="input" maxLength={100} value={form.area} onChange={update('area')} placeholder="e.g. RS Puram" />)}
        {field('maxBorrowDays', 'Maximum borrowing days', <input id="maxBorrowDays" type="number" min={1} max={90} className={`input ${errors.maxBorrowDays ? 'input-error' : ''}`} value={form.maxBorrowDays} onChange={update('maxBorrowDays')} />, errors.maxBorrowDays)}
        {isEdit && field('availability', 'Availability',
          <select id="availability" className="input" value={form.availability} onChange={update('availability')} disabled={locked}>
            {AVAILABILITY.filter((a) => a !== 'Currently Borrowed' || form.availability === a).map((a) => <option key={a} value={a} disabled={a === 'Currently Borrowed'}>{a}</option>)}
          </select>,
          locked ? 'This item is on loan, so its availability is managed automatically.' : null
        )}
        {field('lendingInstructions', 'Lending instructions (optional)', <textarea id="lendingInstructions" rows={3} maxLength={1000} className="input" value={form.lendingInstructions} onChange={update('lendingInstructions')} placeholder="Pickup spot, handling tips, what to return with the item…" />, null, 'sm:col-span-2')}
      </fieldset>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={submitting}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  );
}

function pick(item) {
  if (!item) return {};
  const keys = Object.keys(DEFAULTS);
  return Object.fromEntries(keys.filter((k) => item[k] !== undefined && item[k] !== null).map((k) => [k, item[k]]));
}
