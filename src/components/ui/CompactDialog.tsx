import { X } from 'lucide-react';
import React, { useEffect, useRef } from 'react';

export function CompactDialog({ title, onClose, children }: {
  title: string; onClose: () => void; children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog className="prayer-dialog worship-dialog" ref={dialog} aria-label={title}
      onCancel={onClose} onClick={event => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}>
      <div className="prayer-dialog-title">
        <h2>{title}</h2>
        <button type="button" aria-label="إغلاق" onClick={onClose}><X size={20} /></button>
      </div>
      {children}
    </dialog>
  );
}
