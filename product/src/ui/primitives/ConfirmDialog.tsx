"use client";

import { useAction } from "../hooks/useAction";
import { Dialog } from "./Dialog";

/** "Are you sure?" for anything that cannot be undone. */
export function ConfirmDialog({
  open,
  onClose,
  title,
  body,
  confirmLabel,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}) {
  const action = useAction(onConfirm);

  const confirm = async () => {
    const result = await action.run();
    if (result.ok) onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      eyebrow="Cannot be undone"
      title={title}
      width={480}
      footer={
        <>
          <button type="button" className="btn btn--quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--danger" onClick={confirm} disabled={action.pending}>
            {action.pending ? "Deleting…" : confirmLabel}
          </button>
        </>
      }
    >
      <p className="body muted">{body}</p>
      {action.error && <p className="error-text">{action.error}</p>}
    </Dialog>
  );
}
