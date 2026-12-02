"use client";

import {
  AnimatePresence,
  motion,
  useDragControls,
  useIsPresent,
  useReducedMotion,
} from "framer-motion";
import { X } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type RefObject,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { IconButton } from "./icon-button";
import { copyInvTheme } from "./theme-bridge";
import { toneLine, toneSurface, toneText, type Tone } from "./tone";

export type DialogSize = "sm" | "md" | "lg" | "xl";

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Always required: it names the dialog for assistive technology. */
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Action row pinned under the content. */
  footer?: ReactNode;
  size?: DialogSize;
  tone?: Tone;
  /** `"alertdialog"` for confirmations that interrupt the user. */
  role?: "dialog" | "alertdialog";
  /** `false` blocks Escape, backdrop clicks, swiping down and the close button. */
  dismissible?: boolean;
  className?: string;
  bodyClassName?: string;
}

const SIZES: Record<DialogSize, string> = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-md",
  lg: "sm:max-w-xl",
  xl: "sm:max-w-3xl",
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), summary';

/* ---- shared modal plumbing ------------------------------------------ */

const openDialogs: string[] = [];
let scrollLocks = 0;
let savedBody = { overflow: "", paddingRight: "" };
let lastTrigger: HTMLElement | null = null;
let tracking = false;

/** Remember what the user last pressed, for browsers (Safari) that do not focus buttons on click. */
function trackTriggers() {
  if (tracking) return;
  tracking = true;
  document.addEventListener(
    "pointerdown",
    (event) => {
      const target = event.target;
      if (target instanceof Element) {
        const hit = target.closest<HTMLElement>(FOCUSABLE);
        if (hit) lastTrigger = hit;
      }
    },
    true,
  );
}

function lockScroll(): () => void {
  const body = document.body;
  if (scrollLocks++ === 0) {
    savedBody = {
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
    };
    const scrollbar =
      window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
  }
  return () => {
    if (--scrollLocks === 0) {
      body.style.overflow = savedBody.overflow;
      body.style.paddingRight = savedBody.paddingRight;
    }
  };
}

/** Make everything except the modal (and the toast region) inert. */
function inertBackground(keep: HTMLElement): () => void {
  const changed: HTMLElement[] = [];
  for (const child of Array.from(document.body.children)) {
    if (
      !(child instanceof HTMLElement) ||
      child === keep ||
      child.inert ||
      child.hasAttribute("data-toast-region") ||
      child.tagName === "SCRIPT"
    ) {
      continue;
    }
    child.inert = true;
    changed.push(child);
  }
  return () => {
    for (const el of changed) el.inert = false;
  };
}

function visibleFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getClientRects().length > 0,
  );
}

/* ---- the surface (mounted only while open) -------------------------- */

interface SurfaceProps extends Omit<DialogProps, "open" | "onOpenChange"> {
  onClose: () => void;
  anchor: RefObject<HTMLElement | null>;
}

function DialogSurface({
  title,
  description,
  children,
  footer,
  size = "md",
  tone = "brand",
  role = "dialog",
  dismissible = true,
  className,
  bodyClassName,
  onClose,
  anchor,
}: SurfaceProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const isPresent = useIsPresent();
  const reduceMotion = useReducedMotion();
  const isSheet = !useMediaQuery("(min-width: 640px)");
  const dragControls = useDragControls();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  const requestClose = () => {
    if (dismissible) onClose();
  };
  const closeRef = useRef(requestClose);
  useEffect(() => {
    closeRef.current = requestClose;
  });

  useLayoutEffect(() => {
    if (tone === "inv" && anchor.current && rootRef.current) {
      copyInvTheme(anchor.current, rootRef.current);
    }
  }, [tone, anchor]);

  useEffect(() => {
    const root = rootRef.current;
    const panel = panelRef.current;
    if (!isPresent || !root || !panel) return;

    const active = document.activeElement;
    const opener =
      active instanceof HTMLElement && active !== document.body
        ? active
        : lastTrigger;
    openDialogs.push(uid);
    const unlock = lockScroll();
    const restoreBackground = inertBackground(root);

    // On phones, focusing a text field would pop the keyboard over the sheet.
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const initial =
      panel.querySelector<HTMLElement>("[data-autofocus]") ??
      (!touch && bodyRef.current ? visibleFocusables(bodyRef.current)[0] : undefined) ??
      panel;
    initial.focus({ preventScroll: true });

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && openDialogs.at(-1) === uid) {
        event.stopPropagation();
        closeRef.current();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      restoreBackground();
      unlock();
      const index = openDialogs.indexOf(uid);
      if (index !== -1) openDialogs.splice(index, 1);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [isPresent, uid]);

  const trapFocus = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = visibleFocusables(panelRef.current);
    if (items.length === 0) {
      event.preventDefault();
      panelRef.current.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (event.shiftKey && (current === first || current === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && current === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const ease = [0.22, 1, 0.36, 1] as const;
  const hidden = reduceMotion
    ? { opacity: 0 }
    : isSheet
      ? { y: "100%" }
      : { opacity: 0, y: 18, scale: 0.97 };
  const shown = reduceMotion
    ? { opacity: 1 }
    : isSheet
      ? { y: 0 }
      : { opacity: 1, y: 0, scale: 1 };

  const hasFooter = footer !== undefined && footer !== null;

  return (
    <div
      ref={rootRef}
      onKeyDown={trapFocus}
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6"
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-maroon-950/60 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.3, ease }}
        onPointerDown={(event) => {
          pressedBackdrop.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          if (pressedBackdrop.current && event.target === event.currentTarget) {
            requestClose();
          }
          pressedBackdrop.current = false;
        }}
      />
      <motion.div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        initial={hidden}
        animate={shown}
        exit={hidden}
        transition={{ duration: reduceMotion ? 0 : 0.42, ease }}
        drag={isSheet && dismissible && !reduceMotion ? "y" : false}
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 700) requestClose();
        }}
        className={cn(
          "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-b-0 shadow-luxe outline-hidden sm:max-h-[88dvh] sm:rounded-3xl sm:border-b",
          SIZES[size],
          toneSurface[tone],
          toneLine[tone],
          className,
        )}
      >
        {isSheet && dismissible ? (
          <div
            onPointerDown={(event) => dragControls.start(event)}
            className="flex h-6 shrink-0 cursor-grab touch-none items-center justify-center"
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-1 w-10 rounded-full",
                tone === "inv" ? "bg-inv-line" : "bg-ivory-400",
              )}
            />
          </div>
        ) : null}

        <div
          className={cn(
            "flex shrink-0 items-start justify-between gap-4 px-5 sm:px-7",
            isSheet && dismissible ? "pt-1" : "pt-5 sm:pt-6",
          )}
        >
          <div className="min-w-0 pb-2">
            <h2
              id={titleId}
              className={cn(
                "font-serif text-xl leading-[1.5] font-semibold sm:text-2xl",
                toneText.heading[tone],
              )}
            >
              {title}
            </h2>
            {description ? (
              <p
                id={descId}
                className={cn(
                  "mt-1 text-base leading-[1.75]",
                  toneText.muted[tone],
                )}
              >
                {description}
              </p>
            ) : null}
          </div>
          {dismissible ? (
            <IconButton
              aria-label="বন্ধ করুন"
              icon={<X />}
              tone={tone}
              size="md"
              className="-me-2 -mt-1"
              onClick={onClose}
            />
          ) : null}
        </div>

        <div
          ref={bodyRef}
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 sm:px-7",
            hasFooter ? "pb-4" : "pb-safe sm:pb-7",
            bodyClassName,
          )}
        >
          {children}
        </div>

        {hasFooter ? (
          <div
            className={cn(
              "pb-safe flex shrink-0 flex-col-reverse gap-2.5 border-t px-5 pt-4 sm:flex-row sm:justify-end sm:px-7 sm:pb-6 [&>*]:sm:min-w-28",
              toneLine[tone],
            )}
          >
            {footer}
          </div>
        ) : null}
      </motion.div>
    </div>
  );
}

/**
 * Modal dialog. A centred card on tablets and desktops, a bottom sheet (with
 * a swipe-down handle) on phones.
 *
 * Focus moves into the dialog (to `[data-autofocus]`, else the first control
 * in the content), is trapped there, and returns to the trigger on close. The
 * page behind is `inert` and scroll-locked; Escape and a backdrop click close
 * it unless `dismissible={false}`.
 */
export function Dialog({ open, onOpenChange, tone = "brand", ...rest }: DialogProps) {
  const hydrated = useHydrated();
  const anchorRef = useRef<HTMLSpanElement>(null);

  useEffect(trackTriggers, []);

  return (
    <>
      <span ref={anchorRef} hidden />
      {hydrated
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <DialogSurface
                  key="dialog"
                  tone={tone}
                  anchor={anchorRef}
                  onClose={() => onOpenChange(false)}
                  {...rest}
                />
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
