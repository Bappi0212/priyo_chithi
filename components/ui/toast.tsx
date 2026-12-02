"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { cn, createId } from "@/lib/utils";
import { IconButton } from "./icon-button";
import { copyInvTheme } from "./theme-bridge";
import { toneLine, toneSurface, toneText, type Tone } from "./tone";

export type ToastKind = "success" | "error" | "info";

export interface ToastOptions {
  title: ReactNode;
  description?: ReactNode;
  /** Milliseconds before the toast closes itself. `0` keeps it until dismissed. */
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
  kind: ToastKind;
}

export interface ToastApi {
  success: (title: ReactNode | ToastOptions, description?: ReactNode) => string;
  error: (title: ReactNode | ToastOptions, description?: ReactNode) => string;
  info: (title: ReactNode | ToastOptions, description?: ReactNode) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const MAX_VISIBLE = 4;
const DEFAULT_DURATION: Record<ToastKind, number> = {
  success: 4000,
  info: 5000,
  error: 7000,
};

const ICONS: Record<ToastKind, ReactNode> = {
  success: <CircleCheck />,
  error: <CircleAlert />,
  info: <Info />,
};

const ICON_COLOR: Record<ToastKind, Record<Tone, string>> = {
  success: toneText.success,
  error: toneText.danger,
  info: toneText.accent,
};

function isOptions(value: ReactNode | ToastOptions): value is ToastOptions {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "title" in value
  );
}

/** The `useToast()` handle. Throws when rendered outside `ToastProvider`. */
export function useToast(): ToastApi {
  const api = use(ToastContext);
  if (!api) {
    throw new Error("useToast() must be used inside <ToastProvider>.");
  }
  return api;
}

interface ToastCardProps {
  item: ToastItem;
  tone: Tone;
  onDismiss: (id: string) => void;
}

function ToastCard({ item, tone, onDismiss }: ToastCardProps) {
  const reduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const remaining = useRef(item.duration ?? DEFAULT_DURATION[item.kind]);

  useEffect(() => {
    if (paused || remaining.current <= 0) return;
    const startedAt = performance.now();
    const timer = setTimeout(() => onDismiss(item.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= performance.now() - startedAt;
    };
  }, [paused, item.id, onDismiss]);

  return (
    <motion.li
      layout={!reduceMotion}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      transition={{ duration: reduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
      drag={reduceMotion ? false : "x"}
      dragSnapToOrigin
      dragElastic={0.5}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 500) {
          onDismiss(item.id);
        }
      }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        "pointer-events-auto flex w-full touch-pan-y items-start gap-3 rounded-2xl border p-3.5 ps-4 shadow-luxe",
        toneSurface[tone],
        toneLine[tone],
      )}
    >
      <span
        aria-hidden="true"
        className={cn("mt-0.5 shrink-0 [&>svg]:size-6", ICON_COLOR[item.kind][tone])}
      >
        {ICONS[item.kind]}
      </span>
      <div className="min-w-0 flex-1 py-0.5">
        <p
          className={cn(
            "text-base leading-[1.6] font-semibold",
            toneText.strong[tone],
          )}
        >
          {item.title}
        </p>
        {item.description ? (
          <p
            className={cn(
              "mt-0.5 text-[15px] leading-[1.65]",
              toneText.muted[tone],
            )}
          >
            {item.description}
          </p>
        ) : null}
      </div>
      <IconButton
        aria-label="বার্তাটি সরান"
        icon={<X />}
        size="sm"
        tone={tone}
        className="-my-0.5 -me-1"
        onClick={() => onDismiss(item.id)}
      />
    </motion.li>
  );
}

export interface ToastProviderProps {
  children: ReactNode;
  /** `"inv"` skins toasts with invitation tokens read from this provider's position in the tree. */
  tone?: Tone;
}

/**
 * Mount once near the root. Toasts stack bottom-centre on phones and
 * bottom-right on larger screens, announce politely, pause while hovered or
 * focused, and can be swiped away.
 */
export function ToastProvider({ children, tone = "brand" }: ToastProviderProps) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const hydrated = useHydrated();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (tone === "inv" && anchorRef.current && regionRef.current) {
      copyInvTheme(anchorRef.current, regionRef.current);
    }
  }, [tone, hydrated]);

  const dismiss = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const api = useMemo<ToastApi>(() => {
    const push =
      (kind: ToastKind) =>
      (title: ReactNode | ToastOptions, description?: ReactNode) => {
        const id = createId("toast");
        const options: ToastOptions = isOptions(title)
          ? title
          : { title, description };
        setItems((current) =>
          [...current, { ...options, id, kind }].slice(-MAX_VISIBLE),
        );
        return id;
      };
    return {
      success: push("success"),
      error: push("error"),
      info: push("info"),
      dismiss,
    };
  }, [dismiss]);

  return (
    <ToastContext value={api}>
      {children}
      <span ref={anchorRef} hidden />
      {hydrated
        ? createPortal(
            <div
              ref={regionRef}
              data-toast-region=""
              role="region"
              aria-label="বিজ্ঞপ্তি"
              aria-live="polite"
              className="pointer-events-none fixed inset-x-0 bottom-0 z-[110] flex justify-center px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:inset-x-auto sm:end-0 sm:justify-end sm:p-6"
            >
              <ol className="flex w-full max-w-md flex-col gap-2.5 sm:w-[24rem]">
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <ToastCard
                      key={item.id}
                      item={item}
                      tone={tone}
                      onDismiss={dismiss}
                    />
                  ))}
                </AnimatePresence>
              </ol>
            </div>,
            document.body,
          )
        : null}
    </ToastContext>
  );
}
