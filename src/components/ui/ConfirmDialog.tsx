import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from './index';

interface ConfirmDialogProps {
  title: string;
  description: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function ConfirmDialog({
  title,
  description,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function confirm() {
    setPending(true);
    setError(null);

    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete deletion.');
      setPending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="ui-confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
    >
      <Trash2 size={26} className="text-error" aria-hidden="true" />
      <h2 id="confirm-dialog-title">{title}</h2>
      <p className="text-muted">{description}</p>

      {error && (
        <p className="text-error" role="alert">
          {error}
        </p>
      )}

      <div className="ui-confirm-actions">
        <Button variant="secondary" onClick={onClose} disabled={pending} autoFocus>
          Cancel
        </Button>

        <Button variant="danger" onClick={() => void confirm()} disabled={pending}>
          {pending ? 'Deleting...' : 'Delete'}
        </Button>
      </div>
    </dialog>
  );
}
