"use client";

import { TriangleAlert } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { toneText, type Tone } from "./tone";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button (default). Pass `false` for a non-destructive confirmation. */
  danger?: boolean;
  tone?: Tone;
  /**
   * Runs when the user confirms. The dialog shows a busy state while a
   * returned promise is pending and closes when it resolves; if it throws,
   * the dialog stays open and shows the error message.
   */
  onConfirm: () => void | Promise<void>;
}

/** Confirmation prompt for destructive or irreversible actions. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "নিশ্চিত করুন",
  cancelLabel = "বাতিল",
  danger = true,
  tone = "brand",
  onConfirm,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (busy) return;
    if (!next) setError(null);
    onOpenChange(next);
  };

  const handleConfirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : "কাজটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      description={description}
      size="sm"
      tone={tone}
      role="alertdialog"
      dismissible={!busy}
      footer={
        <>
          <Button
            variant="secondary"
            tone={tone}
            disabled={busy}
            data-autofocus
            onClick={() => handleOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            tone={tone}
            loading={busy}
            leftIcon={danger ? <TriangleAlert /> : undefined}
            onClick={handleConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div aria-live="assertive">
        {error ? (
          <p
            role="alert"
            className={`text-base leading-[1.75] font-medium ${toneText.danger[tone]}`}
          >
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
