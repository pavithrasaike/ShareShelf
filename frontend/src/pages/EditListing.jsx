import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ImageOff, LockKeyhole } from 'lucide-react';
import ListingForm from '../components/ListingForm.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { itemApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function EditListing() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    itemApi
      .get(id)
      .then(setItem)
      .catch((err) => setError(err.response?.status === 404 ? 'notfound' : getErrorMessage(err)));
  }, [id]);

  if (error === 'notfound') {
    return <EmptyState icon={ImageOff} title="Listing not found" message="It may have been removed." actionLabel="Back to explore" actionTo="/explore" />;
  }
  if (error) return <EmptyState title="Something went wrong" message={error} />;
  if (!item) return <LoadingSpinner label="Loading listing…" />;

  if (item.owner?._id !== user?._id) {
    return (
      <EmptyState
        icon={LockKeyhole}
        title="You can only edit your own listings"
        message="Only the owner of this item can change its details."
        actionLabel="View listing"
        actionTo={`/items/${id}`}
      />
    );
  }

  const handleSubmit = async (body) => {
    setSubmitting(true);
    try {
      await itemApi.update(id, body);
      toast.success('Listing updated');
      navigate(`/items/${id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <Link to={`/items/${id}`} className="text-sm font-medium text-forest hover:underline">← Back to listing</Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink">Edit listing</h1>
        <p className="mt-2 text-slate-600">Changes appear on your listing straight away.</p>
      </header>
      <ListingForm
        initial={item}
        isEdit
        submitLabel="Save changes"
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/items/${id}`)}
      />
    </section>
  );
}
