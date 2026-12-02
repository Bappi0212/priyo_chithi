"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, type ButtonProps } from "./button";

export interface CopyButtonProps
  extends Omit<ButtonProps, "onClick" | "children" | "value" | "leftIcon" | "rightIcon" | "loading"> {
  /** Text to copy — or a function that produces it at click time. */
  value: string | (() => string);
  label?: ReactNode;
  copiedLabel?: ReactNode;
  /** How long the "copied" state stays, in ms. */
  resetAfter?: number;
  onCopied?: (text: string) => void;
  onCopyFailed?: () => void;
}

/** Copies text, with a textarea fallback for in-app browsers that lack the Clipboard API. */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or insecure context — try the legacy path.
  }

  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.cssText =
    "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px";
  const active = document.activeElement;
  document.body.appendChild(area);
  try {
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
    if (active instanceof HTMLElement) active.focus({ preventScroll: true });
  }
}

export function CopyButton({
  value,
  label = "কপি করুন",
  copiedLabel = "কপি হয়েছে",
  resetAfter = 2200,
  onCopied,
  onCopyFailed,
  variant = "secondary",
  size = "sm",
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const handleClick = async () => {
    const text = typeof value === "function" ? value() : value;
    const ok = await copyText(text);
    if (!ok) {
      onCopyFailed?.();
      return;
    }
    setCopied(true);
    onCopied?.(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), resetAfter);
  };

  return (
    <Button
      variant={variant}
      size={size}
      leftIcon={copied ? <Check /> : <Copy />}
      onClick={handleClick}
      {...props}
    >
      {copied ? copiedLabel : label}
    </Button>
  );
}
