import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ImagePlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/client.js';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from '../utils/constants.js';

const EMPTY = { name: '', email: '', password: '', confirmPassword: '', phone: '', city: '', area: '' };

const validate = (form) => {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Full name must be at least 2 characters';
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = 'Enter a valid email address';
  if (form.password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (form.confirmPassword !== form.password) errors.confirmPassword = 'Passwords do not match';
  if (form.phone && !/^\+?[\d\s()-]{6,20}$/.test(form.phone.trim())) errors.phone = 'Enter a valid phone number';
  if (!form.city.trim()) errors.city = 'City is required';
  return errors;
};

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!photo) return undefined;
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return setPhoto(null);
    const problem = !ALLOWED_IMAGE_TYPES.includes(file.type)
      ? 'Only JPG, PNG or WEBP images are allowed'
      : file.size > MAX_IMAGE_BYTES
        ? 'Image must be 5MB or smaller'
        : null;
    if (problem) {
      toast.error(problem);
      e.target.value = '';
      return;
    }
    setPhoto(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    // Multipart so the optional profile photo can be sent in the same request.
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value.trim ? value.trim() : value));
    if (photo) body.append('profileImage', photo);

    setSubmitting(true);
    try {
      await register(body);
      toast.success('Welcome to ShareShelf!');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const field = (id, label, props = {}, hint) => (
    <div>
      <label htmlFor={id} className="label">{label}{props.required && <span className="text-red-500"> *</span>}</label>
      <input id={id} className={`input ${errors[id] ? 'input-error' : ''}`} value={form[id]} onChange={update(id)} aria-invalid={!!errors[id]} {...props} />
      {hint && !errors[id] && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {errors[id] && <p className="mt-1.5 text-sm text-red-600">{errors[id]}</p>}
    </div>
  );

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="card p-6 sm:p-10">
        <h1 className="text-2xl font-bold text-ink">Create your account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Already a member? <Link to="/login" className="font-semibold text-forest hover:underline">Log in</Link>
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2 flex items-center gap-5">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-mint text-forest">
              {preview ? <img src={preview} alt="Profile preview" className="h-full w-full object-cover" /> : <ImagePlus size={26} aria-hidden="true" />}
            </span>
            <div>
              <label htmlFor="profileImage" className="btn-secondary cursor-pointer">Add profile photo</label>
              <input id="profileImage" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handlePhoto} />
              <p className="mt-1.5 text-xs text-slate-500">Optional · JPG, PNG or WEBP, up to 5MB</p>
            </div>
          </div>

          <div className="sm:col-span-2">{field('name', 'Full name', { required: true, autoComplete: 'name' })}</div>
          <div className="sm:col-span-2">{field('email', 'Email', { type: 'email', required: true, autoComplete: 'email' })}</div>
          {field('password', 'Password', { type: 'password', required: true, autoComplete: 'new-password' }, 'At least 8 characters')}
          {field('confirmPassword', 'Confirm password', { type: 'password', required: true, autoComplete: 'new-password' })}
          {field('city', 'City', { required: true, placeholder: 'e.g. Coimbatore' })}
          {field('area', 'Local area', { placeholder: 'e.g. RS Puram' })}
          <div className="sm:col-span-2">{field('phone', 'Phone number', { type: 'tel', placeholder: '+91 98765 43210' }, 'Optional.')}</div>

          <div className="sm:col-span-2 pt-2">
            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? 'Creating your account…' : 'Create account'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
