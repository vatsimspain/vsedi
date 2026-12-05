import { useEffect } from 'react';
import { InfoIcon } from '../icons/Info.icon';
import { Button } from './ui';

type ConfirmModalProps = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmModal({
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onCancel}
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-message"
        className="w-full max-w-md p-6 shadow-2xl bg-zinc-900 rounded-xl shadow-black/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <span className="flex items-center justify-center rounded-full size-10 shrink-0 bg-amber-500/15 text-amber-400 [&_svg]:size-5">
            <InfoIcon />
          </span>
          <div>
            <h3
              id="confirm-modal-title"
              className="text-base font-semibold text-zinc-100"
            >
              {title}
            </h3>
            <p
              id="confirm-modal-message"
              className="mt-1.5 text-sm leading-relaxed text-zinc-400"
            >
              {message}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={onCancel} autoFocus>
            {cancelLabel}
          </Button>
          <Button variant="warning" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
