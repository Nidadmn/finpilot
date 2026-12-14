"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

/**
 * Native <dialog> opened with showModal(): the browser provides the focus
 * trap, the backdrop, Escape to close and inert background content.
 * Children mount only while open, so a form inside starts fresh each time.
 */
export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-6">
        <h2 id={titleId} className="mb-5 text-lg font-semibold tracking-tight">
          {title}
        </h2>
        {open && children}
      </div>
    </dialog>
  );
}
