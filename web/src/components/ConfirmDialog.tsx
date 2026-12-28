import { type ReactNode, useState } from 'react';
import { toApiError } from '../api/errors';
import { Button } from './Button';
import { TextArea } from './fields';
import { Modal } from './Modal';
import { Alert } from './states';

/** Asks before an action, stays open on failure, and can collect a reason. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  danger = false,
  reasonLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  reasonLabel?: string;
  onConfirm: (reason: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const confirm = async () => {
    if (reasonLabel && !reason.trim()) {
      setError('Enter a reason');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm(reason.trim());
      onClose();
    } catch (failure) {
      setError(toApiError(failure).message);
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-4">
        <div>{children}</div>
        {reasonLabel && (
          <TextArea label={reasonLabel} value={reason} onChange={setReason} rows={3} />
        )}
        {error && <Alert>{error}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            busy={busy}
            onClick={() => void confirm()}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
