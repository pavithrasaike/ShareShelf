import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import ListingForm from '../components/ListingForm.jsx';
import { itemApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';

export default function CreateListing() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (body) => {
    setSubmitting(true);
    try {
      const { item } = await itemApi.create(body);
      toast.success('Your listing is live!');
      navigate(`/items/${item._id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink">List an item</h1>
        <p className="mt-2 text-slate-600">Share something you own with people nearby. Clear photos and honest details get the most requests.</p>
      </header>
      <ListingForm
        submitLabel="Publish listing"
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => navigate(-1)}
      />
    </section>
  );
}
