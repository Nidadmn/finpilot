"use client";

import { useI18n } from "@/i18n/i18n-provider";
import { Button } from "./button";
import { Modal } from "./modal";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-sm text-ink-2">{description}</p>
      <div className="mt-6 flex justify-end gap-2">
        {/* Cancel first and focused by default: the safe choice is the easy one. */}
        <Button variant="ghost" onClick={onCancel} autoFocus>
          {t.common.cancel}
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
