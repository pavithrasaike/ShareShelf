import { useState } from 'react';
import toast from 'react-hot-toast';
import { borrowApi } from '../api/services.js';
import { getErrorMessage } from '../api/client.js';
import ConfirmationModal from '../components/ConfirmationModal.jsx';

/** Copy and API call for each request action. Destructive actions ask first. */
const ACTIONS = {
  approve: {
    api: borrowApi.approve,
    success: 'Request approved. Arrange the handover with the borrower.',
    confirm: false,
  },
  reject: {
    api: borrowApi.reject,
    success: 'Request rejected',
    confirm: true,
    title: 'Reject this request?',
    message: 'The borrower will be notified that this request was not approved.',
    confirmLabel: 'Reject request',
    tone: 'danger',
  },
  cancel: {
    api: borrowApi.cancel,
    success: 'Request cancelled',
    confirm: true,
    title: 'Cancel your request?',
    message: 'The owner will be notified. You can send a new request later if the item is still free.',
    confirmLabel: 'Cancel request',
    tone: 'danger',
  },
  return: {
    api: borrowApi.markReturned,
    success: 'Item marked as returned',
    confirm: true,
    title: 'Mark as returned?',
    message: 'Confirm the item is back with you. The listing becomes available again if no other loan is active.',
    confirmLabel: 'Mark returned',
    tone: 'primary',
  },
};

/**
 * Runs request actions and renders the matching confirmation modal.
 * Render `modal` once in the page; call `run(type, request)` from buttons.
 */
export function useRequestActions(onDone) {
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  const execute = async (type, request) => {
    setBusy(true);
    try {
      await ACTIONS[type].api(request._id);
      toast.success(ACTIONS[type].success);
      setPending(null);
      onDone?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const run = (type, request) => {
    if (ACTIONS[type].confirm) setPending({ type, request });
    else execute(type, request);
  };

  const current = pending ? ACTIONS[pending.type] : null;
  const modal = current ? (
    <ConfirmationModal
      open
      title={current.title}
      message={current.message}
      confirmLabel={current.confirmLabel}
      tone={current.tone}
      loading={busy}
      onConfirm={() => execute(pending.type, pending.request)}
      onCancel={() => !busy && setPending(null)}
    />
  ) : null;

  return { run, busy, modal };
}
